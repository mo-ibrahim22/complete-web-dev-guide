import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'scalability-webhooks',
  title: t('الـ Webhooks: الـ Signing والـ Retries والاستقبال الآمن', 'Webhooks: Signing, Retries and Safe Receiving'),
  summary: t(
    'الـ webhook يعني إيه ومقارنته بالـ polling، إزاي تبعت webhooks بشكل موثوق (queue، retries بـ backoff، dead letters)، إزاي توقّعها بـ HMAC وتمنع الـ replay، وإزاي تستقبلها صح: verify، ack بسرعة، process async، و dedupe.',
    'What a webhook is versus polling, how to send webhooks reliably (queue, backoff retries, dead letters), how to sign them with HMAC and prevent replays, and how to receive them correctly: verify, ack fast, process async, dedupe.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('تصميم الـ APIs على نطاق واسع', 'APIs at scale'),
  prerequisites: ['scalability-idempotency'],
  objectives: [
    t('تقارن الـ webhooks بالـ polling والـ WebSockets', 'Compare webhooks with polling and WebSockets'),
    t('تصمم نظام إرسال webhooks موثوق', 'Design a reliable webhook delivery system'),
    t('توقّع وتتحقق من الـ webhooks بـ HMAC مع timestamp', 'Sign and verify webhooks with HMAC plus a timestamp'),
    t('تكتب receiver سريع و idempotent', 'Write a fast, idempotent receiver'),
  ],
  sections: [
    sec('what', t('الـ Webhook يعني إيه؟', 'What is a webhook?'), [
      p(
        "الـ **webhook** هو \"ماتتصلش بينا، إحنا هنتصل بيك\". بدل ما متجرك يسأل بوابة الدفع كل 5 ثواني \"الدفعة دي اتدفعت؟\" (polling)، بتسجل URL عندهم، ولما الدفعة تخلص هم يعملوا `POST` على الـ URL بتاعك بالـ event. زي الدليفري لما يكلمك \"أنا تحت البيت\" بدل ما إنت تبص من الشباك كل دقيقة.",
        "A **webhook** is \"do not call us, we will call you\". Instead of your store asking the payment gateway every 5 seconds \"is this payment done?\" (polling), you register a URL with them, and when the payment completes they `POST` the event to it. Like the delivery driver calling \"I am downstairs\" instead of you checking the window every minute.",
      ),
      table(
        [t('الأسلوب', 'Approach'), t('مين بيبدأ', 'Who initiates'), t('مناسب لـ', 'Good for'), t('العيب', 'Drawback')],
        ['Polling', t('العميل', 'Client'), t('مفيش endpoint عام عند العميل', 'Client has no public endpoint'), t('requests ضايعة + تأخير', 'Wasted requests + latency')],
        ['Webhook', t('الـ provider (server → server)', 'Provider (server → server)'), t('Events بين أنظمة (دفع، شحن، Git push)', 'Cross-system events (payments, shipping, Git push)'), t('محتاج endpoint عام وأمان وretries', 'Needs a public endpoint, security, retries')],
        ['WebSocket / SSE', t('connection مفتوح', 'Open connection'), t('Real-time للـ browser', 'Real-time to browsers'), t('Stateful، مش للـ server-to-server غالباً', 'Stateful; rarely server-to-server')],
      ),
    ]),
    sec('sending', t('إرسال Webhooks بشكل موثوق', 'Sending webhooks reliably'), [
      p(
        "أكبر غلطة: تبعت الـ webhook جوه الـ request الأصلي (`await fetch(customerUrl)`). لو الـ endpoint بتاع العميل بطيء أو واقع، الـ API بتاعتك هتبطأ أو تفشل. الصح: سجل الـ event في **outbox** في نفس الـ transaction، و workers بتبعته async مع retries.",
        "The biggest mistake: sending the webhook inside the original request (`await fetch(customerUrl)`). If the customer’s endpoint is slow or down, your API slows or fails. Instead: record the event in an **outbox** in the same transaction, and workers deliver it asynchronously with retries.",
      ),
      diagram(`
        flowchart LR
          A["Payment service"] -->|"same DB tx"| O[("webhook_deliveries / outbox")]
          O --> W["Delivery workers"]
          W -->|"POST signed"| C["Customer endpoint"]
          C -->|"2xx"| D["mark delivered"]
          C -->|"timeout / 5xx"| R["retry with backoff: 1m, 5m, 30m, 2h ... 3 days"]
          R --> W
          R -->|"exhausted"| DLQ["failed + alert + dashboard replay"]
      `),
      code('typescript', `
        import { createHmac } from 'node:crypto';

        const BACKOFF_MIN = [1, 5, 30, 120, 360, 720, 1440];       // ~3 days total

        async function deliver(d: Delivery) {
          const body = JSON.stringify({ id: d.eventId, type: d.type, created: d.createdAt, data: d.payload });
          const ts = Math.floor(Date.now() / 1000);
          const sig = createHmac('sha256', d.endpointSecret).update(\`\${ts}.\${body}\`).digest('hex');

          let ok = false;
          try {
            const res = await fetch(d.url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Webhook-Id': d.eventId, 'Webhook-Signature': \`t=\${ts},v1=\${sig}\` },
              body,
              redirect: 'manual',
              signal: AbortSignal.timeout(10_000),
            });
            ok = res.status >= 200 && res.status < 300;
          } catch { /* timeout / DNS / connection refused */ }

          if (ok) return markDelivered(d.id);
          if (d.attempt >= BACKOFF_MIN.length) return markFailed(d.id);   // notify customer, allow manual replay
          const delayMin = BACKOFF_MIN[d.attempt] * (0.8 + Math.random() * 0.4);
          await scheduleRetry(d.id, d.attempt + 1, delayMin * 60_000);
        }
      `, {
        title: t('Worker بيبعت webhook موقّع مع retries', 'A worker delivering a signed webhook with retries'),
        notes: [
          [6, 'الـ event فيه `id` ثابت — نفس الـ id في كل retry عشان العميل يعمل dedupe.', 'The event has a stable `id` — the same on every retry so the receiver can dedupe.'],
          [8, 'بنوقّع `timestamp.body` مش الـ body بس، عشان الـ timestamp مايتغيرش من غير ما الـ signature تبوظ.', 'Sign `timestamp.body`, not just the body, so the timestamp cannot be altered without breaking the signature.'],
          [16, 'ماتتبعش redirects — ممكن تتوجه لـ internal IP (SSRF).', 'Do not follow redirects — they could point at an internal IP (SSRF).'],
          [17, 'Timeout قصير: العميل المفروض يرد بسرعة.', 'Short timeout: the receiver is supposed to answer quickly.'],
          [24, 'Jitter ±20% عشان لو endpoint رجع بعد outage مايتضربش بكل الـ retries في نفس اللحظة.', '±20% jitter so an endpoint recovering from an outage is not hit by every retry at once.'],
        ],
      }),
      warn(
        "الـ webhook URL جاي من العميل = **SSRF risk**. ممكن يسجل `http://169.254.169.254/` (cloud metadata) أو `http://localhost:6379`. اعمل resolve للـ DNS وارفض الـ private/link-local IPs، وابعت من egress proxy معزول.",
        "A webhook URL comes from the customer = **SSRF risk**. They might register `http://169.254.169.254/` (cloud metadata) or `http://localhost:6379`. Resolve DNS and reject private/link-local IPs, and send through an isolated egress proxy.",
      ),
    ]),
    sec('receiving', t('استقبال Webhooks صح', 'Receiving webhooks correctly'), [
      ul(
        ["**Verify**: اتحقق من الـ signature على الـ **raw body** (قبل `JSON.parse`) بمقارنة constant-time.", "**Verify**: check the signature over the **raw body** (before `JSON.parse`) with a constant-time comparison."],
        ["**Replay protection**: ارفض أي timestamp أقدم من 5 دقايق.", "**Replay protection**: reject timestamps older than 5 minutes."],
        ["**Ack fast**: سجل الـ event وارجع 200 في أقل من ثانية؛ الشغل التقيل في background job.", "**Ack fast**: store the event and return 200 in under a second; heavy work goes to a background job."],
        ["**Dedupe**: نفس الـ event ممكن يوصل أكتر من مرة (at-least-once) — استخدم الـ event id.", "**Dedupe**: the same event may arrive more than once (at-least-once) — use the event id."],
        ["**Ordering**: ماتعتمدش على الترتيب. `payment.refunded` ممكن يوصل قبل `payment.succeeded`. لو محتاج الحالة الأكيدة، اعمل fetch للـ resource من الـ API.", "**Ordering**: do not rely on order. `payment.refunded` may arrive before `payment.succeeded`. If you need the true state, fetch the resource from the API."],
      ),
      code('typescript', `
        import express from 'express';
        import { createHmac, timingSafeEqual } from 'node:crypto';

        app.post('/webhooks/payments', express.raw({ type: 'application/json' }), async (req, res) => {
          const header = String(req.header('Webhook-Signature') ?? '');
          const parts = Object.fromEntries(header.split(',').map(kv => kv.split('=') as [string, string]));
          const ts = Number(parts.t);
          if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) return res.sendStatus(400);

          const expected = createHmac('sha256', process.env.WEBHOOK_SECRET!).update(\`\${ts}.\${req.body}\`).digest();
          const given = Buffer.from(parts.v1 ?? '', 'hex');
          if (given.length !== expected.length || !timingSafeEqual(given, expected)) return res.sendStatus(401);

          const event = JSON.parse(req.body.toString('utf8'));
          const inserted = await db.query(
            'INSERT INTO inbound_events (id, type, payload) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING',
            [event.id, event.type, event],
          );
          if (inserted.rowCount === 1) await queue.add('process-payment-event', { eventId: event.id });
          res.sendStatus(200);
        });
      `, {
        title: t('Receiver: verify → dedupe → enqueue → 200', 'Receiver: verify → dedupe → enqueue → 200'),
        notes: [
          [4, '`express.raw` — لازم الـ bytes الأصلية؛ لو عملت parse وبعدين stringify الـ signature هتفشل (ترتيب الـ keys والمسافات).', '`express.raw` — you need the original bytes; parsing then re-stringifying breaks the signature (key order, whitespace).'],
          [8, 'نافذة 5 دقايق ضد الـ replay attacks.', 'A 5-minute window against replay attacks.'],
          [12, '`timingSafeEqual` بيمنع timing attacks — `===` بيقف عند أول حرف مختلف.', '`timingSafeEqual` prevents timing attacks — `===` stops at the first differing byte.'],
          [15, 'الـ `ON CONFLICT DO NOTHING` = dedupe بالـ event id.', '`ON CONFLICT DO NOTHING` = dedupe by event id.'],
          [19, 'نرجع 200 حتى للـ duplicates — وإلا الـ sender هيفضل يعمل retry.', 'Return 200 even for duplicates — otherwise the sender keeps retrying.'],
        ],
      }),
      tip(
        "فيه spec مفتوح اسمه **Standard Webhooks** (من Svix) بيوحد الـ headers (`webhook-id`، `webhook-timestamp`، `webhook-signature`) وطريقة التوقيع، وليه libraries جاهزة. أحسن من اختراع format خاص.",
        "There is an open spec, **Standard Webhooks** (from Svix), standardising headers (`webhook-id`, `webhook-timestamp`, `webhook-signature`) and the signing scheme, with ready libraries. Better than inventing your own format.",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "الـ receiver بيعمل الشغل كله (يبعت إيميل، يحدث المخزون، ينادي ERP) قبل ما يرد. لو أخد 15 ثانية، الـ sender يعمل timeout ويبعت تاني → الشغل يتكرر.",
        "The receiver does all the work (sends email, updates stock, calls the ERP) before responding. If that takes 15 s, the sender times out and resends → duplicated work.",
      ),
      mistake(
        "تثق في الـ payload مباشرة (\"الـ webhook قال paid يبقى نشحن\") من غير verify للـ signature. أي حد يعرف الـ URL يقدر يبعت `paid`.",
        "Trusting the payload directly (\"the webhook says paid, so ship\") without verifying the signature. Anyone who knows the URL can post `paid`.",
      ),
      best(
        "كـ provider: ادّي العملاء dashboard فيه كل محاولة (status، response، latency) وزرار replay، اسمح بـ secret rotation (توقيعين في نفس الوقت أثناء التبديل)، وعطّل الـ endpoints اللي بتفشل أيام مع إيميل تحذير.",
        "As a provider: give customers a dashboard showing every attempt (status, response, latency) with a replay button, support secret rotation (two signatures during the switch), and disable endpoints failing for days with a warning email.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه بنتحقق من الـ signature على الـ raw body؟', 'Why verify the signature over the raw body?'),
      options: [t('أسرع', 'It is faster'), t('لأن الـ parse ثم stringify ممكن يغير الـ bytes فالـ HMAC يختلف', 'Parsing then stringifying can change the bytes, so the HMAC differs'), t('عشان CORS', 'For CORS'), t('مش مهم', 'It does not matter')],
      answer: 1,
      explanation: t('الـ HMAC على bytes بالظبط؛ أي مسافة أو ترتيب مختلف يبوظه.', 'HMAC covers exact bytes; any whitespace or key-order change breaks it.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ timestamp في التوقيع بيحمي من إيه؟', 'What does the signed timestamp protect against?'),
      options: [t('الـ SSRF', 'SSRF'), t('الـ Replay attacks', 'Replay attacks'), t('الـ DDoS', 'DDoS'), t('الـ SQL injection', 'SQL injection')],
      answer: 1,
      explanation: t('حد مسك request قديم صحيح مايقدرش يعيد بعته بعد 5 دقايق.', 'A captured valid request cannot be replayed after 5 minutes.'),
      difficulty: 'beginner',
    },
    {
      q: t('وصلك نفس الـ event id للمرة التانية. ترد بإيه؟', 'You receive the same event id a second time. Respond with?'),
      options: ['200', '409', '400', '500'],
      answer: 0,
      explanation: t('اتعالج قبل كده — 200 عشان الـ sender يبطل retry، من غير ما تعيد المعالجة.', 'It was already handled — 200 so the sender stops retrying, without reprocessing.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Secret rotation من غير downtime', 'Zero-downtime secret rotation'),
      difficulty: 'advanced',
      requirements: [
        t('العميل عايز يغير الـ webhook secret من غير ما أي webhook يترفض', 'A customer wants to rotate the webhook secret without any webhook being rejected'),
        t('صمم الـ header format وسلوك الـ sender والـ receiver', 'Design the header format and the sender/receiver behaviour'),
      ],
      solution: {
        lang: 'text',
        code: `Sender: endpoint has secrets [old, new] during a 24h overlap.
  Header: Webhook-Signature: t=1717000000,v1=<hmac_old>,v1=<hmac_new>
Receiver: configured with [new] (or both during deploy);
  accept if ANY v1 matches ANY configured secret (constant-time compare each).
After 24h: provider drops old secret; receiver removes old.`,
      },
      explanation: t('زي Stripe: أكتر من signature في نفس الـ header فترة الانتقال، والـ receiver يقبل أي واحد صح.', 'Like Stripe: multiple signatures in the header during the transition, and the receiver accepts any valid one.'),
    },
  ],
  interview: [
    {
      q: t('صمم نظام webhooks لـ SaaS بيبعت ملايين events يومياً.', 'Design a webhook system for a SaaS sending millions of events per day.'),
      a: t("الـ events تتكتب في outbox في نفس transaction الـ business، relay ينقلها لـ queue (Kafka/SQS) مقسمة بالـ endpoint. Workers بتبعت HTTP بـ timeout قصير، HMAC signature مع timestamp، و event id ثابت. Retries بـ exponential backoff + jitter لحد ~3 أيام، وبعدها failed + إشعار + replay يدوي. Per-endpoint concurrency limit و circuit breaker عشان endpoint واقع مايعطلش الباقي (isolation). حماية SSRF بـ egress proxy. Dashboard للـ attempts. وتوثيق إن الـ delivery at-least-once ومن غير ترتيب مضمون.", "Events are written to an outbox in the business transaction; a relay moves them to a queue (Kafka/SQS) partitioned by endpoint. Workers send HTTP with short timeouts, an HMAC signature with timestamp, and a stable event id. Retries use exponential backoff + jitter for ~3 days, then fail with notification and manual replay. Per-endpoint concurrency limits and circuit breakers keep one dead endpoint from affecting others (isolation). SSRF protection through an egress proxy. A dashboard of attempts. Document that delivery is at-least-once without ordering guarantees."),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('إزاي تأمن endpoint بيستقبل webhooks من بوابة دفع؟', 'How do you secure an endpoint receiving payment-gateway webhooks?'),
      a: t("Verify الـ HMAC على الـ raw body بـ constant-time compare، ارفض الـ timestamps القديمة، HTTPS بس، dedupe بالـ event id، وماتعتمدش على الـ payload للقرارات الحساسة — اعمل fetch للـ payment من الـ API بتاع البوابة تتأكد من الـ status والمبلغ قبل ما تشحن.", "Verify the HMAC over the raw body with constant-time comparison, reject stale timestamps, HTTPS only, dedupe by event id, and do not rely on the payload for sensitive decisions — fetch the payment from the gateway API to confirm status and amount before shipping."),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['scalability-idempotency', 'scalability-service-communication', 'caching-messaging-reliable-messaging', 'caching-messaging-background-jobs', 'security'],
  realWorld: [
    t('Stripe بيعمل retry للـ webhooks لحد 3 أيام بـ exponential backoff وبيوقّع بـ `Stripe-Signature: t=...,v1=...`.', 'Stripe retries webhooks for up to 3 days with exponential backoff and signs with `Stripe-Signature: t=...,v1=...`.'),
    t('GitHub بيوقّع بـ `X-Hub-Signature-256` (HMAC-SHA256) وبيدي redelivery من الـ UI.', 'GitHub signs with `X-Hub-Signature-256` (HMAC-SHA256) and offers redelivery from the UI.'),
    t('Shopify بيعمل retry لعدد محدود من المرات وبعدها بيشيل الـ webhook subscription اللي فضلت تفشل.', 'Shopify retries a limited number of times and then removes webhook subscriptions that keep failing.'),
  ],
};

export default lesson;
