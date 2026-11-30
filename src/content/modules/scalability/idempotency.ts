import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'scalability-idempotency',
  title: t('الـ Idempotency و الـ Idempotency Keys', 'Idempotency and Idempotency Keys'),
  summary: t(
    'ليه الـ retries بتعمل charges مكررة، يعني إيه operation idempotent، إزاي تطبق `Idempotency-Key` header زي Stripe بجدول في Postgres مع الـ concurrency والـ request fingerprint، وإمتى تستخدم natural keys بدل كده.',
    'Why retries cause duplicate charges, what makes an operation idempotent, how to implement a Stripe-style `Idempotency-Key` header with a Postgres table handling concurrency and request fingerprints, and when natural keys work instead.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('تصميم الـ APIs على نطاق واسع', 'APIs at scale'),
  prerequisites: ['scalability-rate-limiting'],
  objectives: [
    t('تفهم ليه الشبكة بتخلي الـ duplicates حتمية', 'Understand why the network makes duplicates inevitable'),
    t('تفرق بين safe و idempotent methods في HTTP', 'Distinguish safe from idempotent HTTP methods'),
    t('تطبق idempotency keys بشكل صحيح تحت الـ concurrency', 'Implement idempotency keys correctly under concurrency'),
    t('تختار بين idempotency keys و natural keys و unique constraints', 'Choose between idempotency keys, natural keys and unique constraints'),
  ],
  sections: [
    sec('problem', t('المشكلة: الـ Timeout مش معناه فشل', 'The problem: a timeout is not a failure'), [
      p(
        "العميل دفع 500 جنيه من الموبايل. الـ request وصل، الـ server خصم الفلوس، وبعدين الـ response ضاع في الشبكة (الأسانسير قفل الإشارة). التطبيق شاف timeout فعمل retry → خصم تاني. المشكلة إن العميل **مايقدرش يعرف** الـ request الأول اتنفذ ولا لأ. الحل الوحيد: نخلي الـ retry **آمن** — يعني نفس الـ operation لو اتكررت N مرة النتيجة زي مرة واحدة. ده معنى **idempotent**.",
        "A customer pays 500 EGP from the mobile app. The request arrives, the server charges the card, then the response is lost (the lift killed the signal). The app sees a timeout and retries → a second charge. The client **cannot know** whether the first request ran. The only fix is making retries **safe** — running the operation N times has the same effect as once. That is what **idempotent** means.",
      ),
      diagram(`
        sequenceDiagram
          participant App
          participant API
          participant DB
          App->>API: POST /payments (key=abc)
          API->>DB: charge 500, store result under abc
          API--xApp: response lost (timeout)
          App->>API: retry POST /payments (key=abc)
          API->>DB: lookup abc
          DB-->>API: already completed: payment p_91
          API-->>App: 201 p_91 (same response, no second charge)
      `),
    ]),
    sec('http', t('الـ HTTP Methods: Safe و Idempotent', 'HTTP methods: safe and idempotent'), [
      table(
        [t('الـ Method', 'Method'), 'Safe', 'Idempotent', t('ملاحظة', 'Note')],
        ['GET / HEAD', t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('مايغيرش state', 'Does not change state')],
        ['PUT', t('لأ', 'No'), t('أيوه', 'Yes'), t('"خلي الـ resource بالشكل ده" — التكرار نفس النتيجة', '"Make the resource look like this" — repeats give the same result')],
        ['DELETE', t('لأ', 'No'), t('أيوه', 'Yes'), t('التانية ممكن ترجع 404 بس الـ state هو هو', 'The second may return 404 but state is the same')],
        ['POST', t('لأ', 'No'), t('**لأ**', '**No**'), t('"اعمل حاجة جديدة" — محتاج idempotency key', '"Create something new" — needs an idempotency key')],
        ['PATCH', t('لأ', 'No'), t('مش مضمون', 'Not guaranteed'), t('`{ \"balance\": +100 }` مش idempotent؛ `{ \"name\": \"Ali\" }` idempotent', '`{ \"balance\": +100 }` is not; `{ \"name\": \"Ali\" }` is')],
      ),
      tip(
        "الـ idempotency معناها **الـ state** يبقى زي ما هو، مش إن الـ response لازم يبقى نفسه بالظبط. بس عملياً مع الـ keys بنرجع نفس الـ response المتخزن عشان العميل يكمل طبيعي.",
        "Idempotency is about the resulting **state**, not identical responses. In practice, though, with keys we replay the stored response so the client proceeds normally.",
      ),
    ]),
    sec('keys', t('الـ Idempotency Keys: التصميم', 'Idempotency keys: the design'), [
      ol_steps(),
      code('sql', `
        CREATE TABLE idempotency_keys (
          user_id       bigint      NOT NULL,
          key           text        NOT NULL,
          request_hash  text        NOT NULL,
          status        text        NOT NULL DEFAULT 'started',   -- started | completed
          response_code int,
          response_body jsonb,
          locked_at     timestamptz,
          created_at    timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (user_id, key)
        );
        CREATE INDEX ON idempotency_keys (created_at);              -- for cleanup after 24h
      `, {
        notes: [
          [2, 'الـ key متخزن لكل user — مش global، عشان عميلين ممكن يولدوا نفس الـ string.', 'Keys are scoped per user — not global, since two clients might generate the same string.'],
          [4, 'Hash للـ body: لو نفس الـ key جه بـ body مختلف ده bug عند العميل → 422.', 'A body hash: the same key with a different body is a client bug → 422.'],
          [10, 'الـ primary key هو اللي بيضمن إن request واحد بس يكسب الـ race.', 'The primary key guarantees only one request wins the race.'],
        ],
      }),
    ]),
    sec('implementation', t('التطبيق في Express + Postgres', 'Implementation in Express + Postgres'), [
      code('typescript', `
        import { createHash } from 'node:crypto';

        export function idempotent(handler: (req: any) => Promise<{ status: number; body: unknown }>) {
          return async (req: any, res: any) => {
            const key = req.header('Idempotency-Key');
            if (!key) return res.status(400).json({ error: 'Idempotency-Key header required' });
            const userId = req.user.id;
            const hash = createHash('sha256').update(JSON.stringify(req.body)).digest('hex');

            const inserted = await db.query(
              \`INSERT INTO idempotency_keys (user_id, key, request_hash, locked_at)
               VALUES ($1, $2, $3, now())
               ON CONFLICT (user_id, key) DO NOTHING RETURNING key\`,
              [userId, key, hash],
            );

            if (inserted.rowCount === 0) {
              const { rows: [row] } = await db.query(
                'SELECT * FROM idempotency_keys WHERE user_id = $1 AND key = $2', [userId, key]);
              if (row.request_hash !== hash) return res.status(422).json({ error: 'key reused with different body' });
              if (row.status === 'completed') return res.status(row.response_code).json(row.response_body);
              return res.status(409).json({ error: 'request in progress, retry later' });
            }

            try {
              const result = await handler(req);
              await db.query(
                \`UPDATE idempotency_keys SET status = 'completed', response_code = $3, response_body = $4
                 WHERE user_id = $1 AND key = $2\`,
                [userId, key, result.status, result.body],
              );
              res.status(result.status).json(result.body);
            } catch (err) {
              await db.query('DELETE FROM idempotency_keys WHERE user_id = $1 AND key = $2', [userId, key]);
              throw err;
            }
          };
        }

        app.post('/payments', idempotent(async req => {
          const payment = await payments.charge(req.user.id, req.body.amount, req.body.currency);
          return { status: 201, body: payment };
        }));
      `, {
        title: t('Middleware للـ idempotency keys', 'An idempotency-key middleware'),
        notes: [
          ['10-15', 'الـ `INSERT ... ON CONFLICT DO NOTHING` atomic: لو requestين وصلوا مع بعض، واحد بس هيدخل.', '`INSERT ... ON CONFLICT DO NOTHING` is atomic: if two requests arrive together, only one gets in.'],
          [21, 'خلص قبل كده → نرجع نفس الـ response المتخزن (replay).', 'Already done → replay the stored response.'],
          [22, 'لسه شغال (retry سريع بالتوازي) → 409 والعميل يعيد بعد شوية.', 'Still running (a fast parallel retry) → 409 and the client retries shortly.'],
          [35, 'لو الـ handler فشل بـ error قبل ما يعمل side effect، نمسح الـ key عشان الـ retry يقدر يجرب تاني.', 'If the handler failed before any side effect, delete the key so a retry can try again.'],
        ],
      }),
      warn(
        "النقطة الأصعب: لو الـ process مات **بعد** ما الـ charge حصل و**قبل** الـ UPDATE، الـ key هيفضل `started` للأبد. الحل: (1) خلي الـ side effect نفسه idempotent — ابعت نفس الـ key للـ payment provider (Stripe بيقبل `Idempotency-Key`)، و(2) اعتبر الـ `started` اللي `locked_at` بتاعه قديم (مثلاً > 5 دقايق) مسموح ياخده request جديد ويكمل. وأحسن: لو الـ side effect في نفس الـ DB، اعمل الـ business write و الـ UPDATE في **transaction واحدة**.",
        "The hardest case: if the process dies **after** the charge and **before** the UPDATE, the key stays `started` forever. Fixes: (1) make the side effect itself idempotent — pass the same key to the payment provider (Stripe accepts `Idempotency-Key`), and (2) treat a `started` row with an old `locked_at` (say > 5 min) as reclaimable by a new request. Better still, if the side effect lives in the same DB, do the business write and the UPDATE in **one transaction**.",
      ),
    ]),
    sec('client', t('من ناحية العميل', 'The client side'), [
      code('typescript', `
        async function pay(amount: number) {
          const key = crypto.randomUUID();                       // generated ONCE per user intent
          for (let attempt = 0; attempt < 4; attempt++) {
            try {
              const res = await fetch('/payments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
                body: JSON.stringify({ amount, currency: 'EGP' }),
                signal: AbortSignal.timeout(10_000),
              });
              if (res.status !== 409 && res.status < 500) return res.json();
            } catch { /* network error or timeout: safe to retry with same key */ }
            await new Promise(r => setTimeout(r, 2 ** attempt * 300 + Math.random() * 300));
          }
          throw new Error('payment status unknown — check order history');
        }
      `, {
        notes: [
          [2, 'الـ key بيتولد مرة واحدة للضغطة دي — مش جوه الـ loop. لو اتولد جديد كل retry يبقى ملوش لازمة.', 'The key is generated once per click — not inside the loop. A new key per retry defeats the purpose.'],
          [13, 'Exponential backoff + jitter عشان الـ retries ماتتزامنش.', 'Exponential backoff + jitter so retries do not synchronise.'],
        ],
      }),
      mistake(
        "تولد الـ key من محتوى الـ request (hash للـ amount + user). لو العميل فعلاً عايز يدفع 500 مرتين (طلبين مختلفين)، التانية هتتعامل كـ duplicate. الـ key بيمثل **نية** واحدة من العميل، فيتولد عند العميل (UUID) أو يتربط بـ ID طبيعي زي `orderId`.",
        "Deriving the key from request content (hash of amount + user). If the customer genuinely pays 500 twice (two orders), the second is treated as a duplicate. A key represents one client **intent**, so it is generated client-side (UUID) or tied to a natural ID such as `orderId`.",
      ),
    ]),
    sec('alternatives', t('بدائل: Natural Keys و Unique Constraints', 'Alternatives: natural keys and unique constraints'), [
      ul(
        ["**Unique constraint على business ID**: `UNIQUE (order_id)` في جدول الـ payments — الدفعة التانية لنفس الأوردر تفشل في الـ DB. أبسط وأقوى حل لو فيه ID طبيعي.", "**Unique constraint on a business ID**: `UNIQUE (order_id)` on payments — a second payment for the same order fails at the DB. Simplest and strongest when a natural ID exists."],
        ["**PUT بـ ID من العميل**: `PUT /orders/{clientGeneratedUuid}` — الـ create بقى idempotent بطبيعته.", "**PUT with a client ID**: `PUT /orders/{clientGeneratedUuid}` — creation becomes naturally idempotent."],
        ["**Conditional updates**: `UPDATE orders SET status='paid' WHERE id=$1 AND status='pending'` — التكرار مابيعملش حاجة.", "**Conditional updates**: `UPDATE orders SET status='paid' WHERE id=$1 AND status='pending'` — a repeat does nothing."],
        ["**Consumers للـ messages**: نفس الفكرة بجدول `processed_messages` — شوف [[caching-messaging-reliable-messaging]].", "**Message consumers**: the same idea with a `processed_messages` table — see [[caching-messaging-reliable-messaging]]."],
      ),
      best(
        "امسح الـ keys بعد 24 ساعة (Stripe بيعمل كده)، ارجع header زي `Idempotent-Replayed: true` لما ترجع response متخزن عشان الـ debugging، واعتبر الـ idempotency إجباري في أي endpoint فيه فلوس أو إرسال رسائل.",
        "Expire keys after 24 hours (as Stripe does), return a header such as `Idempotent-Replayed: true` when replaying for easier debugging, and make idempotency mandatory on any endpoint that moves money or sends messages.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي method مش idempotent بطبيعته؟', 'Which method is not idempotent by nature?'),
      options: ['PUT', 'DELETE', 'POST', 'GET'],
      answer: 2,
      explanation: t('كل POST ممكن يعمل resource جديد.', 'Each POST may create a new resource.'),
      difficulty: 'beginner',
    },
    {
      q: t('نفس الـ Idempotency-Key وصل بـ body مختلف. ترد بإيه؟', 'The same Idempotency-Key arrives with a different body. Respond with?'),
      options: [t('تنفذ الجديد', 'Execute the new one'), t('ترجع الـ response القديم', 'Replay the old response'), t('422 — ده misuse للـ key', '422 — key misuse'), '500'],
      answer: 2,
      explanation: t('ده bug عند العميل؛ تنفيذه أو تجاهله الاتنين خطر.', 'It is a client bug; executing or silently ignoring it are both dangerous.'),
      difficulty: 'intermediate',
    },
    {
      q: t('العميل المفروض يولد الـ key إمتى؟', 'When should the client generate the key?'),
      options: [t('مع كل retry', 'On every retry'), t('مرة واحدة لكل نية/عملية، ويعيد استخدامه في الـ retries', 'Once per intent/operation, reused across retries'), t('مرة واحدة لكل user', 'Once per user'), t('الـ server يولده', 'The server generates it')],
      answer: 1,
      explanation: t('الـ key بيربط كل المحاولات بنفس العملية.', 'The key ties all attempts to the same operation.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('خلي endpoint التحويل بين المحافظ idempotent', 'Make a wallet-transfer endpoint idempotent'),
      difficulty: 'advanced',
      requirements: [
        t('`POST /transfers { from, to, amount }` بيخصم ويضيف في نفس الـ DB', '`POST /transfers { from, to, amount }` debits and credits in the same DB'),
        t('الـ retry بنفس الـ key مايعملش تحويل تاني حتى لو الـ process مات في النص', 'A retry with the same key must not transfer twice even if the process crashed midway'),
      ],
      hints: [t('حط تسجيل الـ key والتحويل في transaction واحدة.', 'Put key recording and the transfer in one transaction.')],
      solution: {
        lang: 'sql',
        code: `BEGIN;
-- fails with unique violation if this key was already used -> caller replays stored response
INSERT INTO idempotency_keys (user_id, key, request_hash, status)
VALUES (:user, :key, :hash, 'started');

UPDATE wallets SET balance = balance - :amount WHERE id = :from AND balance >= :amount;
-- check affected rows = 1 in app code, else ROLLBACK (insufficient funds)
UPDATE wallets SET balance = balance + :amount WHERE id = :to;
INSERT INTO transfers (id, from_id, to_id, amount) VALUES (:transferId, :from, :to, :amount);

UPDATE idempotency_keys
SET status = 'completed', response_code = 201, response_body = :responseJson
WHERE user_id = :user AND key = :key;
COMMIT;`,
      },
      explanation: t('كله في transaction واحدة: يا إما الـ key والتحويل اتسجلوا مع بعض، يا إما ولا حاجة. مفيش حالة \"اتخصم ومتسجلش\".', 'Everything is one transaction: either the key and the transfer commit together or nothing does. There is no "charged but not recorded" state.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تمنع الـ double charge لما الموبايل يعمل retry بعد timeout؟', 'How do you prevent double charges when the mobile app retries after a timeout?'),
      a: t("العميل يولد `Idempotency-Key` (UUID) مرة واحدة لكل عملية دفع ويبعته مع كل retry. الـ server يسجل الـ key في جدول بـ unique constraint (user_id, key) قبل التنفيذ: لو موجود وخلص يرجع نفس الـ response، لو لسه شغال يرجع 409، لو الـ body مختلف 422. نفس الـ key يتبعت للـ payment provider عشان الـ side effect الخارجي يبقى idempotent كمان. والـ keys تتمسح بعد 24 ساعة.", "The client generates an `Idempotency-Key` (UUID) once per payment and sends it with every retry. The server records the key in a table with a unique constraint (user_id, key) before executing: if present and complete, replay the response; if in progress, 409; if the body differs, 422. Pass the same key to the payment provider so the external side effect is idempotent too. Keys expire after 24 hours."),
      level: 'mid',
      kind: 'scenario',
      mistakes: [t('تقول \"هعمل check إن الدفعة موجودة قبل ما أدفع\" من غير ما تتعامل مع الـ race بين الـ check والـ insert.', 'Saying "I will check whether the payment exists first" without handling the race between check and insert.')],
    },
    {
      q: t('هل الـ idempotency بتحل مشكلة exactly-once؟', 'Does idempotency solve exactly-once delivery?'),
      a: t("الشبكة بتدي at-most-once أو at-least-once بس. الـ idempotency بتحول at-least-once (مع retries) لـ **effectively-once** في الـ effect: الرسالة ممكن توصل أكتر من مرة بس الأثر بيحصل مرة واحدة.", "Networks give only at-most-once or at-least-once. Idempotency turns at-least-once (with retries) into **effectively-once** in effect: a message may arrive several times but its effect happens once."),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['scalability-rate-limiting', 'scalability-webhooks', 'caching-messaging-reliable-messaging', 'distributed-resilience', 'api-design'],
  realWorld: [
    t('Stripe بيقبل `Idempotency-Key` على كل POST وبيحفظ النتيجة 24 ساعة.', 'Stripe accepts `Idempotency-Key` on every POST and stores the result for 24 hours.'),
    t('AWS APIs زي EC2 `RunInstances` بتقبل `ClientToken` بنفس الفكرة.', 'AWS APIs such as EC2 `RunInstances` accept a `ClientToken` for the same purpose.'),
    t('Paymob و Fawry بيستخدموا `merchant_order_id` كـ natural key يمنع تكرار نفس الأوردر.', 'Paymob and Fawry use `merchant_order_id` as a natural key preventing duplicate orders.'),
  ],
};

function ol_steps() {
  return ol(
    ["العميل يولد key فريد (UUID v4) لكل **عملية**، ويبعته في `Idempotency-Key` header.", "The client generates a unique key (UUID v4) per **operation** and sends it in the `Idempotency-Key` header."],
    ["الـ server يحاول **يحجز** الـ key atomic (insert مع unique constraint). اللي يكسب ينفذ.", "The server tries to **claim** the key atomically (insert with a unique constraint). The winner executes."],
    ["بعد التنفيذ يخزن الـ status code والـ body مع الـ key.", "After executing, it stores the status code and body with the key."],
    ["أي request تاني بنفس الـ key: لو خلص → replay، لو لسه → 409، لو body مختلف → 422.", "Any later request with the key: done → replay, in progress → 409, different body → 422."],
  );
}

export default lesson;
