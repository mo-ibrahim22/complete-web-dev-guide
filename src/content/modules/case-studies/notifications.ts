import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-notifications',
    title: t('تصميم Notification System (push، SMS، email، in-app)', 'Designing a Notification System (push, SMS, email, in-app)'),
    summary: t(
      'تصميم خدمة إشعارات مركزية بتبعت مليار إشعار في اليوم على 4 قنوات: الـ templates، تفضيلات المستخدم، الـ priorities، الـ rate limiting، الـ retries، الـ dedupe، و tracking للـ delivery.',
      'A central notification service sending 1B notifications/day across four channels: templates, user preferences, priorities, rate limiting, retries, dedupe and delivery tracking.',
    ),
    difficulty: 'advanced',
    minutes: 28,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['caching-messaging', 'case-studies-url-shortener'],
    objectives: [
      t('تصمم pipeline إشعارات async بـ queues منفصلة لكل قناة وأولوية', 'Design an async notification pipeline with separate queues per channel and priority'),
      t('تطبق تفضيلات المستخدم والـ quiet hours والـ frequency caps', 'Apply user preferences, quiet hours and frequency caps'),
      t('تتعامل مع providers خارجيين بطيئين أو واقعين (APNs، FCM، SMS gateways)', 'Handle slow or failing third-party providers (APNs, FCM, SMS gateways)'),
      t('تمنع الإشعارات المكررة باستخدام idempotency keys', 'Prevent duplicate notifications with idempotency keys'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          "كل فريق في الشركة عايز يبعت إشعارات: فريق الطلبات (طلبك اتشحن)، فريق الأمان (OTP)، فريق الماركتنج (خصم 30% النهارده)، فريق الـ chat (رسالة جديدة). لو كل فريق كلم Firebase و Twilio و SendGrid بنفسه: المستخدم هيجيله 15 إشعار الصبح، والـ OTP هيتأخر ورا حملة ماركتنج بـ 5 مليون SMS، ومحدش يعرف الإشعار وصل ولا لأ.",
          "Every team wants to notify users: orders (your order shipped), security (OTP), marketing (30% off today), chat (new message). If each team calls Firebase, Twilio and SendGrid directly, users get 15 notifications in the morning, OTPs get stuck behind a 5M-SMS marketing blast, and nobody knows whether anything was delivered.",
        ),
        p(
          "الحل: **Notification Service** مركزي — الفرق بتقول «ابعت event من النوع ده للمستخدم ده» والخدمة تقرر إزاي وإمتى وعلى أنهي قناة.",
          "The fix: a central **Notification Service** — teams say “send this event type to this user” and the service decides how, when and on which channel.",
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ["قنوات: mobile push (APNs/FCM)، SMS، email، in-app inbox (الجرس 🔔 في التطبيق).", "Channels: mobile push (APNs/FCM), SMS, email, in-app inbox (the bell icon)."],
          ["Templates لكل نوع إشعار بلغات متعددة (عربي/إنجليزي) مع متغيرات.", "Per-type templates in multiple languages (Arabic/English) with variables."],
          ["تفضيلات المستخدم: يقفل الماركتنج، يختار القنوات لكل نوع، quiet hours.", "User preferences: opt out of marketing, choose channels per type, quiet hours."],
          ["Priorities: critical (OTP، تنبيه أمني) / transactional / marketing.", "Priorities: critical (OTP, security alert) / transactional / marketing."],
          ["Scheduled و bulk sends (حملة لـ 10 مليون مستخدم).", "Scheduled and bulk sends (a campaign to 10M users)."],
          ["Tracking: sent، delivered، opened، clicked، failed.", "Tracking: sent, delivered, opened, clicked, failed."],
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target'), t('ليه', 'Why')],
          [t('الحجم', 'Volume'), t('مليار إشعار/يوم', '1B notifications/day'), t('معظمهم push و in-app', 'Mostly push and in-app')],
          [t('Latency للـ critical', 'Critical latency'), 't < 5s end-to-end', t('OTP بعد دقيقة = مستخدم مش قادر يدخل', 'An OTP a minute late = a user locked out')],
          [t('Latency للماركتنج', 'Marketing latency'), t('خلال ساعة مقبول', 'Within an hour is fine'), t('مش مستعجل', 'Not urgent')],
          [t('Delivery', 'Delivery'), t('at-least-once مع dedupe', 'At-least-once with dedupe'), t('الضياع أوحش من التكرار، بس التكرار مزعج', 'Loss is worse than duplicates, but duplicates annoy')],
          [t('العزل', 'Isolation'), t('ماركتنج مايأثرش على OTP أبداً', 'Marketing never delays OTP'), t('noisy neighbor', 'Noisy neighbor')],
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          1B/day ≈ 11,600/s average; campaigns create bursts of 100k/s for minutes
          Channel mix: push 60% (7k/s), in-app 30% (3.5k/s), email 8% (930/s), SMS 2% (230/s)
          SMS cost: 230/s * 86,400 ≈ 20M SMS/day * $0.02 ≈ $400k/day  → SMS only when truly needed!
          Notification log: 1B * 500B = 500 GB/day → keep 30 days hot (15 TB) then archive to S3
          In-app inbox: 100M users * 200 recent items * 300B = 6 TB
          Device tokens: 100M users * 1.5 devices * 200B = 30 GB (fits in one DB + cache)
        `),
        tip(
          "رقم التكلفة بتاع الـ SMS هو اللي بيغير قرارات المنتج: «ابعت push الأول، ولو مااتفتحش في 10 دقائق ابعت SMS» بيوفر ملايين.",
          "The SMS cost number changes product decisions: “send push first; only if unopened after 10 minutes, send SMS” saves millions.",
        ),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart LR
            P1["Orders service"] --> API["Notification API"]
            P2["Auth service - OTP"] --> API
            P3["Campaign scheduler"] --> API
            API --> IDEM[("Redis - idempotency keys")]
            API --> K1[["Kafka: notif.critical"]]
            API --> K2[["Kafka: notif.transactional"]]
            API --> K3[["Kafka: notif.bulk"]]
            K1 --> ROUTER["Router workers - prefs, templates, caps"]
            K2 --> ROUTER
            K3 --> ROUTER
            ROUTER --> PREF[("Preferences + device tokens - Postgres + cache")]
            ROUTER --> Q1[["push queue"]]
            ROUTER --> Q2[["sms queue"]]
            ROUTER --> Q3[["email queue"]]
            ROUTER --> INBOX[("In-app inbox - Cassandra")]
            Q1 --> PW["Push senders"] --> FCM["APNs / FCM"]
            Q2 --> SW["SMS senders"] --> SMS["SMS providers A and B"]
            Q3 --> EW["Email senders"] --> SES["SES / SendGrid"]
            FCM -. "delivery callbacks" .-> CB["Webhook receiver"]
            SMS -. "DLR callbacks" .-> CB
            CB --> LOG[("Notification log - ClickHouse")]
        `, t('Topics منفصلة لكل priority، و queues منفصلة لكل قناة — عزل كامل.', 'Separate topics per priority and separate queues per channel — full isolation.')),
      ]),
      sec('components', t('مسؤوليات كل component', 'Component responsibilities'), [
        table(
          [t('Component', 'Component'), t('المسؤولية', 'Responsibility')],
          ['Notification API', t('validation، idempotency check، يكتب الـ event على الـ topic المناسب للـ priority ويرجع 202', 'Validates, checks idempotency, writes the event to the priority topic and returns 202')],
          ['Router workers', t('يجيبوا التفضيلات، يطبقوا الـ quiet hours و الـ caps، يختاروا القنوات، يعملوا render للـ template، يوزعوا على queues القنوات', 'Load preferences, apply quiet hours and caps, pick channels, render templates, dispatch to channel queues')],
          ['Channel senders', t('يكلموا الـ provider، retry بـ backoff، circuit breaker، يحترموا rate limits الـ provider', 'Call the provider, retry with backoff, circuit breaker, respect provider rate limits')],
          ['Webhook receiver', t('يستقبل delivery reports ويحدّث الحالة', 'Receives delivery reports and updates status')],
          ['In-app inbox', t('يخزن الإشعارات للعرض في التطبيق مع unread count', 'Stores notifications for in-app display with unread count')],
          ['Campaign scheduler', t('يقسم حملة 10M مستخدم لـ batches ويبعتها بمعدل محدد', 'Splits a 10M-user campaign into batches and releases them at a fixed rate')],
        ),
      ]),
      sec('schema', t('الـ Database schema', 'Database schema'), [
        diagram(`
          erDiagram
            USERS ||--o{ DEVICE_TOKENS : registers
            USERS ||--o{ PREFERENCES : sets
            NOTIFICATION_TYPES ||--o{ TEMPLATES : has
            NOTIFICATION_TYPES ||--o{ PREFERENCES : about
            USERS ||--o{ INBOX_ITEMS : receives
            DEVICE_TOKENS {
              string token PK
              bigint user_id FK
              string platform
              string app_version
              timestamptz last_seen_at
            }
            PREFERENCES {
              bigint user_id PK
              string type_key PK
              bool push
              bool email
              bool sms
            }
            TEMPLATES {
              string type_key PK
              string channel PK
              string locale PK
              text title
              text body
              int version
            }
            INBOX_ITEMS {
              bigint user_id PK
              timeuuid id PK
              string type_key
              json payload
              bool read
            }
        `),
        code('sql', `
          CREATE TABLE notification_types (
            key            text PRIMARY KEY,                 -- 'order.shipped', 'auth.otp', 'promo.weekly'
            priority       text NOT NULL CHECK (priority IN ('critical','transactional','bulk')),
            default_channels text[] NOT NULL,                -- '{push,inapp}'
            user_can_opt_out boolean NOT NULL DEFAULT true,  -- false for OTP & security alerts
            daily_cap      int                               -- e.g. max 2 promo pushes/day
          );

          CREATE TABLE user_settings (
            user_id      bigint PRIMARY KEY,
            locale       text NOT NULL DEFAULT 'ar-EG',
            timezone     text NOT NULL DEFAULT 'Africa/Cairo',
            quiet_start  time,                               -- 23:00
            quiet_end    time,                               -- 08:00
            marketing_opt_in boolean NOT NULL DEFAULT false
          );
        `, {
          notes: [
            [5, "الـ OTP والتنبيهات الأمنية مينفعش المستخدم يقفلها — ده قرار business وقانوني.", "OTP and security alerts cannot be disabled by users — a business and legal decision."],
            [6, "الـ caps لكل نوع بتحمي المستخدم من الإزعاج اللي بيخليه يعمل uninstall.", "Per-type caps protect users from the spam that drives uninstalls."],
            [11, "الـ timezone لازم عشان الـ quiet hours تبقى صح للمستخدم في دبي ونفس الحملة طالعة من القاهرة.", "The timezone is needed so quiet hours are correct for a user in Dubai receiving a campaign launched from Cairo."],
          ],
        }),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        code('http', `
          POST /v1/notifications
          Authorization: Bearer <service-token>
          Idempotency-Key: order-88231-shipped
          Content-Type: application/json

          {
            "type": "order.shipped",
            "userIds": [ 42 ],
            "data": { "orderId": 88231, "eta": "2026-11-30", "trackingUrl": "https://sho.rt/aZ3kP9q" },
            "channels": null,
            "sendAt": null
          }

          HTTP/1.1 202 Accepted
          { "notificationId": "ntf_01JDX7M2...", "status": "queued" }
        `),
        code('http', `
          GET /v1/users/me/inbox?cursor=eyJpZCI6...&limit=20
          HTTP/1.1 200 OK
          { "items": [ { "id": "...", "type": "order.shipped", "title": "طلبك اتشحن 🚚", "read": false } ],
            "unread": 3, "nextCursor": "..." }

          PUT /v1/users/me/preferences/promo.weekly
          { "push": false, "email": true, "sms": false }   → 204

          POST /v1/devices
          { "token": "fcm:dQw4w9WgXcQ...", "platform": "android", "appVersion": "5.12.0" }   → 201
        `),
        info(
          "الـ API بيرجع 202 Accepted مش 200 — الإشعار لسه هيتبعت. الـ caller مش المفروض يستنى الـ provider. الـ idempotency key جاي من الـ business (`order-88231-shipped`) عشان لو الـ Orders service بعت الـ event مرتين، المستخدم ياخد إشعار واحد.",
          "The API returns 202 Accepted, not 200 — the notification is not sent yet. Callers must not wait on providers. The idempotency key comes from the business (`order-88231-shipped`) so if the Orders service emits the event twice, the user gets one notification.",
        ),
      ]),
      sec('data-flow', t('مسار الإشعار', 'Notification data flow'), [
        diagram(`
          sequenceDiagram
            participant O as Orders service
            participant A as Notification API
            participant K as Kafka transactional
            participant R as Router
            participant C as Prefs cache
            participant Q as Push queue
            participant S as Push sender
            participant F as FCM
            O->>A: POST order.shipped, Idempotency-Key
            A->>A: SETNX idem key, 24h
            A->>K: produce
            A-->>O: 202 Accepted
            K->>R: consume
            R->>C: prefs, devices, settings for user 42
            R->>R: opted in? quiet hours? daily cap?
            R->>R: render template ar-EG
            R->>Q: enqueue push job per device
            R->>R: write inbox item
            Q->>S: dequeue
            S->>F: send
            F-->>S: 200 message id
            S->>S: log sent
            F-->>S: later: token unregistered, delete token
        `),
        ol(
          ["**Quiet hours**: لو الإشعار transactional أو bulk ووقت المستخدم 2 الفجر، بيتأجل لـ 8 الصبح (delayed queue). الـ critical بيعدي دايماً.", "**Quiet hours**: a transactional or bulk notification at 2 AM user-time is deferred to 8 AM (delayed queue). Critical always passes."],
          ["**Frequency cap**: `INCR cap:42:promo:2026-11-29` في Redis؛ لو عدى الـ cap يتعمل drop ويتسجل `suppressed`.", "**Frequency cap**: `INCR cap:42:promo:2026-11-29` in Redis; over the cap it is dropped and logged as `suppressed`."],
          ["**Channel fallback**: OTP → push للتطبيق؛ لو مفيش device token صالح → SMS.", "**Channel fallback**: OTP → app push; if no valid device token → SMS."],
          ["**Token cleanup**: FCM لو رد `UNREGISTERED` نمسح التوكن — توكنز ميتة بتضيع quota وفلوس.", "**Token cleanup**: if FCM replies `UNREGISTERED` we delete the token — dead tokens waste quota and money."],
        ),
      ]),
      sec('reliability', t('الـ Retries والـ dedupe والـ providers', 'Retries, dedupe and providers'), [
        code('typescript', `
          async function sendPush(job: PushJob) {
            const sentKey = 'sent:' + job.notificationId + ':' + job.deviceToken;
            if (!(await redis.set(sentKey, '1', 'EX', 86_400, 'NX'))) return; // already sent

            try {
              await breaker.fire(() => fcm.send(job.payload, { timeoutMs: 3_000 }));
              await log(job, 'sent');
            } catch (err) {
              await redis.del(sentKey);                          // allow the retry to send
              if (isPermanent(err)) {                            // INVALID_ARGUMENT, UNREGISTERED
                await log(job, 'failed', err.code);
                if (err.code === 'UNREGISTERED') await tokens.delete(job.deviceToken);
                return;
              }
              if (job.attempt >= 5) return deadLetter(job, err);
              const delayMs = Math.min(60_000, 2 ** job.attempt * 1_000) * (0.5 + Math.random());
              await retryQueue.add({ ...job, attempt: job.attempt + 1 }, { delay: delayMs });
            }
          }
        `, {
          notes: [
            [3, "dedupe على مستوى (إشعار، جهاز) — لو الـ worker اتعمله restart بعد الإرسال وقبل الـ commit، مانبعتش تاني.", "Dedupe at the (notification, device) level — if the worker restarts after sending but before committing, we do not resend."],
            [6, "circuit breaker: لو FCM بيفشل 50% في آخر 30 ثانية، نوقف نكلمه فترة بدل ما نكدّس timeouts.", "Circuit breaker: if FCM fails 50% over 30 seconds we stop calling it for a while instead of piling up timeouts."],
            [10, "التفرقة بين permanent و transient errors — مفيش فايدة من retry لتوكن ميت.", "Distinguish permanent from transient errors — retrying a dead token is pointless."],
            [16, "exponential backoff مع jitter عشان الـ retries ماتضربش الـ provider كلها في نفس اللحظة.", "Exponential backoff with jitter so retries do not hammer the provider simultaneously."],
          ],
        }),
        warn(
          "مفيش exactly-once مع provider خارجي. لو بعتنا لـ Twilio والـ connection قطع قبل الرد، مانعرفش الـ SMS اتبعت ولا لأ. قرار: للـ OTP نعيد (التكرار أهون من إن المستخدم مايدخلش)، للماركتنج مانعيدش.",
          "There is no exactly-once with an external provider. If we call Twilio and the connection drops before the response, we cannot know whether the SMS went out. Decision: retry OTPs (a duplicate beats a locked-out user), never retry marketing.",
        ),
        p(
          "**Multi-provider للـ SMS**: عندنا provider A و B. الـ router بيوزع بنسبة (مثلاً 80/20) وبيقيس الـ delivery rate لكل واحد لكل دولة. لو A الـ DLR success rate بتاعه في مصر نزل تحت 90% في آخر 5 دقائق، الـ traffic يتحول لـ B أوتوماتيك.",
          "**Multi-provider SMS**: we have providers A and B. The router splits traffic (e.g. 80/20) and measures delivery rate per provider per country. If A's DLR success rate in Egypt drops below 90% over 5 minutes, traffic shifts to B automatically.",
        ),
      ]),
      sec('auth', t('الـ Authentication', 'Authentication'), [
        ul(
          ["الـ API داخلي: الـ services بتكلمه بـ service tokens (mTLS أو OAuth client credentials) وكل service ليها scopes بأنواع الإشعارات اللي مسموحلها تبعتها (`notify:order.*`).", "The API is internal: services call it with service tokens (mTLS or OAuth client credentials), each scoped to the notification types it may send (`notify:order.*`)."],
          ["الـ inbox والـ preferences endpoints للمستخدم بالـ JWT العادي من [[case-studies-auth-system]].", "Inbox and preferences endpoints use the regular user JWT from [[case-studies-auth-system]]."],
          ["الـ webhooks من الـ providers: verify للـ signature (Twilio `X-Twilio-Signature`، SES عن طريق SNS signature).", "Provider webhooks: verify signatures (Twilio `X-Twilio-Signature`, SES via SNS signatures)."],
          ["Unsubscribe links في الإيميل: token موقّع (HMAC) فيه user_id و type عشان يشتغل من غير login، و `List-Unsubscribe` header.", "Email unsubscribe links: a signed (HMAC) token containing user_id and type so it works without login, plus a `List-Unsubscribe` header."],
        ),
      ]),
      sec('caching', t('الـ Caching', 'Caching'), [
        p(
          "الـ router بيقرا preferences و device tokens لكل إشعار — 11k/s. الـ cache في Redis (hash لكل مستخدم) بـ TTL ساعة و invalidate عند التعديل. الـ templates صغيرة وثابتة: in-memory في كل worker مع reload كل دقيقة. وفي الحملات الكبيرة الـ router بيعمل batch lookup (`MGET` لـ 500 مستخدم) بدل واحد واحد.",
          "The router reads preferences and device tokens for every notification — 11k/s. They are cached in Redis (one hash per user) with a one-hour TTL and invalidated on change. Templates are small and static: in-memory in each worker, reloaded every minute. For campaigns the router does batch lookups (`MGET` for 500 users) instead of one at a time.",
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ["كل مرحلة بتعمل scale لوحدها: routers على lag الـ Kafka، senders على طول الـ queue.", "Each stage scales independently: routers on Kafka lag, senders on queue depth."],
          ["الحملات: الـ scheduler بيكتب batches بمعدل ثابت (مثلاً 50k/s) — مش 10M دفعة واحدة. ده بيحمي الـ providers وبيحمي الـ backend من traffic المستخدمين اللي هيفتحوا التطبيق مع بعض.", "Campaigns: the scheduler releases batches at a fixed rate (e.g. 50k/s), not 10M at once. That protects providers and protects the backend from users all opening the app together."],
          ["الـ provider rate limits (APNs، SMS provider TPS) بتتطبق بـ token bucket مشترك في Redis.", "Provider rate limits (APNs, SMS TPS) are enforced with a shared token bucket in Redis."],
          ["الـ inbox في Cassandra partitioned بالـ user_id — read/write لمستخدم واحد = partition واحدة.", "The inbox in Cassandra is partitioned by user_id — one user's reads/writes hit one partition."],
        ),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ["FCM HTTP v1 بيدعم HTTP/2 multiplexing — connection واحدة تبعت آلاف الطلبات بالتوازي.", "FCM HTTP v1 supports HTTP/2 multiplexing — one connection carries thousands of concurrent requests."],
          ["للحملات: FCM topics أو batch APIs بدل طلب لكل جهاز.", "For campaigns: FCM topics or batch APIs instead of one request per device."],
          ["الـ critical workers عندهم pool منفصل ومحجوز (مش autoscale من صفر) عشان الـ OTP مايستناش cold start.", "Critical workers have a dedicated, pre-warmed pool (not scale-from-zero) so OTPs never wait on a cold start."],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        table(
          [t('Bottleneck', 'Bottleneck'), t('الحل', 'Mitigation')],
          [t('Provider TPS limits', 'Provider TPS limits'), t('token bucket + أكتر من provider + توزيع الحملات على وقت أطول', 'Token bucket + multiple providers + spread campaigns over time')],
          [t('Thundering herd بعد حملة push', 'Thundering herd after a push campaign'), t('معدل إرسال محدود + توزيع جغرافي + CDN للمحتوى اللي هيتفتح', 'Rate-limited sending + geographic staggering + CDN for the landing content')],
          [t('Hot user (جروب أو حساب رسمي بيبعت لملايين)', 'Hot sender (official account to millions)'), t('fan-out على batches في الـ scheduler مش في الـ API', 'Fan out in scheduler batches, not in the API')],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        ul(
          ["**FCM واقع**: الـ circuit breaker يفتح، الـ jobs تفضل في الـ queue (مش بتضيع)، والـ in-app inbox لسه بيتكتب. للـ critical: fallback لـ SMS.", "**FCM down**: the breaker opens, jobs stay queued (nothing lost), the in-app inbox is still written. For critical: fall back to SMS."],
          ["**Router بطيء والـ lag بيزيد**: الـ critical topic عنده consumers منفصلة فمش متأثر. الـ bulk ممكن يتأخر ساعة — مقبول.", "**Router slow, lag growing**: the critical topic has separate consumers so it is unaffected. Bulk may be an hour late — acceptable."],
          ["**Bug بعت نفس الحملة مرتين**: الـ idempotency key للحملة (`campaign-77:user-42`) بيمنعها. ولازم kill switch يوقف حملة شغالة فوراً.", "**A bug sends a campaign twice**: the campaign idempotency key (`campaign-77:user-42`) blocks it. A kill switch to stop a running campaign instantly is mandatory."],
          ["**Template فيه غلطة**: versioning للـ templates + preview + إرسال لـ 1% الأول (canary) قبل الحملة الكاملة.", "**Broken template**: template versioning + preview + send to 1% first (canary) before the full campaign."],
        ),
        mistake(
          "إنك تبعت الإشعار synchronously جوه الـ request بتاع إنشاء الطلب. لو FCM أخد 3 ثواني، الـ checkout كله أخد 3 ثواني، ولو FCM وقع الطلب نفسه فشل.",
          "Sending the notification synchronously inside the order-creation request. If FCM takes 3 seconds, checkout takes 3 seconds; if FCM is down, the order itself fails.",
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'Chosen'), t('البديل', 'Alternative'), t('ليه', 'Why')],
          [t('عزل الـ priorities', 'Priority isolation'), t('topics و workers منفصلة', 'Separate topics and workers'), t('queue واحدة بـ priority field', 'One queue with a priority field'), t('Kafka مالوش priority؛ topic واحد = OTP ورا 10M promo', 'Kafka has no priority; one topic = OTP behind 10M promos')],
          [t('Delivery semantics', 'Delivery semantics'), t('at-least-once + dedupe', 'At-least-once + dedupe'), 'at-most-once', t('ضياع إشعار شحن أوحش من تكراره', 'Losing a shipping notice is worse than duplicating it')],
          [t('Build vs buy', 'Build vs buy'), t('orchestration داخلي + providers خارجيين', 'In-house orchestration + external providers'), 'OneSignal / Braze', t('التحكم في الـ prefs والتكلفة؛ SaaS أسرع للبداية', 'Control over prefs and cost; SaaS is faster to start')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ["Send-time optimization: ML يختار أحسن وقت لكل مستخدم يفتح فيه الإشعار.", "Send-time optimization: ML picks each user's best open time."],
          ["Digest: تجميع 10 إشعارات likes في إشعار واحد «أحمد و9 غيره عملوا like».", "Digests: merge 10 like notifications into “Ahmed and 9 others liked your post”."],
          ["WhatsApp Business API كقناة جديدة (أرخص من SMS في المنطقة).", "WhatsApp Business API as a channel (cheaper than SMS in the region)."],
          ["A/B testing للـ templates مع قياس الـ click-through.", "A/B testing templates with click-through measurement."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t("ليه بنحط الإشعارات الـ critical في Kafka topic منفصل؟", "Why do critical notifications get a separate Kafka topic?"),
        options: [
          t("عشان Kafka مابيدعمش priority، فلو في نفس الـ topic هيستنوا ورا الحملات", "Kafka has no priorities, so in a shared topic they would wait behind campaigns"),
          t("عشان الـ security", "For security"),
          t("عشان الـ storage أقل", "To save storage"),
          t("مالهاش فايدة", "No benefit"),
        ],
        answer: 0,
        explanation: t("عزل الـ topics والـ consumers بيمنع الـ noisy neighbor.", "Isolating topics and consumers prevents the noisy-neighbor effect."),
        difficulty: 'intermediate',
      },
      {
        q: t("FCM رد بـ UNREGISTERED. تعمل إيه؟", "FCM replies UNREGISTERED. What do you do?"),
        options: [
          t("retry بعد دقيقة", "Retry after a minute"),
          t("نمسح الـ device token ومانعملش retry", "Delete the device token and do not retry"),
          t("نبعت SMS دايماً", "Always send an SMS"),
          t("نقفل حساب المستخدم", "Disable the user's account"),
        ],
        answer: 1,
        explanation: t("ده permanent error — التطبيق اتمسح أو التوكن اتغير.", "This is a permanent error — the app was uninstalled or the token rotated."),
        difficulty: 'beginner',
      },
      {
        q: t("ليه الـ API بيرجع 202 مش 200؟", "Why does the API return 202 instead of 200?"),
        options: [
          t("الطلب اتقبل وهيتنفذ async — لسه مااتبعتش", "The request was accepted for async processing — not sent yet"),
          t("عشان الـ caching", "For caching"),
          t("202 أسرع", "202 is faster"),
          t("عشان الـ CORS", "For CORS"),
        ],
        answer: 0,
        explanation: t("الـ caller مش لازم يستنى الـ provider.", "Callers should not wait on providers."),
        difficulty: 'beginner',
      },
      {
        q: t("حملة promo وصلت لمستخدم في دبي الساعة 2 الفجر بتوقيته. إيه اللي ناقص؟", "A promo reached a Dubai user at 2 AM local time. What is missing?"),
        options: [
          t("Rate limiting", "Rate limiting"),
          t("Quiet hours محسوبة بالـ timezone بتاع المستخدم", "Quiet hours computed in the user's timezone"),
          t("Retry", "Retry"),
          t("Circuit breaker", "A circuit breaker"),
        ],
        answer: 1,
        explanation: t("الـ quiet hours لازم تتحسب بتوقيت المستخدم مش السيرفر.", "Quiet hours must use the user's timezone, not the server's."),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('دالة الـ routing decision', 'The routing decision function'),
        difficulty: 'intermediate',
        requirements: [
          t("اكتب `decide(type, settings, prefs, now)` ترجع قايمة القنوات أو `defer until` أو `suppress`.", "Write `decide(type, settings, prefs, now)` returning channels, `defer until`, or `suppress`."),
          t("الـ critical يعدي quiet hours و opt-out.", "Critical bypasses quiet hours and opt-out."),
          t("bulk يتطلب marketing_opt_in.", "Bulk requires marketing_opt_in."),
        ],
        hints: [t("حوّل `now` لتوقيت المستخدم بـ `Intl.DateTimeFormat` مع timeZone.", "Convert `now` to user time with `Intl.DateTimeFormat` and timeZone.")],
        solution: {
          lang: 'typescript',
          code: `type Channel = 'push' | 'sms' | 'email' | 'inapp';
type Decision = { kind: 'send'; channels: Channel[] } | { kind: 'defer'; minutes: number } | { kind: 'suppress'; reason: string };

function localMinutes(now: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
  const hh = Number(parts.find((p) => p.type === 'hour')!.value);
  const mm = Number(parts.find((p) => p.type === 'minute')!.value);
  return hh * 60 + mm;
}

export function decide(
  type: { priority: 'critical' | 'transactional' | 'bulk'; defaultChannels: Channel[] },
  s: { timezone: string; quietStart?: number; quietEnd?: number; marketingOptIn: boolean },
  prefs: Partial<Record<Channel, boolean>>,
  now: Date,
): Decision {
  if (type.priority === 'critical') return { kind: 'send', channels: type.defaultChannels };
  if (type.priority === 'bulk' && !s.marketingOptIn) return { kind: 'suppress', reason: 'no_marketing_consent' };

  const channels = type.defaultChannels.filter((c) => prefs[c] !== false);
  if (!channels.length) return { kind: 'suppress', reason: 'user_disabled_all_channels' };

  if (s.quietStart != null && s.quietEnd != null) {
    const m = localMinutes(now, s.timezone);
    const inQuiet = s.quietStart > s.quietEnd ? m >= s.quietStart || m < s.quietEnd : m >= s.quietStart && m < s.quietEnd;
    if (inQuiet) {
      const wait = (s.quietEnd - m + 1440) % 1440;
      return { kind: 'defer', minutes: wait };
    }
  }
  return { kind: 'send', channels };
}`,
        },
        explanation: t(
          "الـ quiet hours ممكن تعدي نص الليل (23:00 → 08:00) فالشرط بيتعكس. الـ in-app ممكن تفضل مفعلة حتى في الـ quiet hours لأنها مش بتعمل صوت — ده تحسين ممكن تضيفه.",
          "Quiet hours can cross midnight (23:00 → 08:00), so the condition flips. In-app could stay enabled during quiet hours since it makes no sound — a possible enhancement.",
        ),
      },
    ],
    interview: [
      {
        q: t("صمم notification service لشركة توصيل أكل.", "Design a notification service for a food-delivery company."),
        a: t(
          "أبدأ بالقنوات والأنواع: OTP (critical)، حالة الطلب (transactional، لازم في ثواني)، عروض (bulk). API داخلي بيرجع 202 مع idempotency key. Kafka topics لكل priority. Router بيطبق preferences و quiet hours و caps ويعمل render للـ template بلغة المستخدم، وبيوزع على queues لكل قناة. Senders بـ retry و circuit breaker و multi-provider للـ SMS. Webhooks للـ delivery status في ClickHouse. والـ in-app inbox في Cassandra. أهم نقطتين: العزل بين الـ OTP والحملات، والـ dedupe لأن Kafka at-least-once.",
          "Start with channels and types: OTP (critical), order status (transactional, seconds), offers (bulk). An internal API returning 202 with an idempotency key. Kafka topics per priority. A router applies preferences, quiet hours and caps, renders the template in the user's language, and dispatches to per-channel queues. Senders with retries, circuit breakers and multi-provider SMS. Delivery webhooks into ClickHouse. The in-app inbox in Cassandra. Two key points: isolation between OTP and campaigns, and dedupe because Kafka is at-least-once.",
        ),
        level: 'mid',
        kind: 'system-design',
        followUps: [
          t("إزاي تبعت حملة لـ 10 مليون من غير ما تقع الـ backend؟", "How do you send a 10M campaign without crashing the backend?"),
          t("إزاي تعرف الإشعار اتفتح؟", "How do you know a notification was opened?"),
        ],
      },
      {
        q: t("المستخدمين بيشتكوا إن إشعار «طلبك وصل» بيجيلهم مرتين أحياناً. تدور فين؟", "Users complain the “order delivered” notification sometimes arrives twice. Where do you look?"),
        a: t(
          "مصادر التكرار المحتملة: (1) الـ producer بعت الـ event مرتين (retry بعد timeout) ومفيش idempotency key أو الـ key بيتولد random في كل retry. (2) الـ Kafka consumer اتعمله rebalance قبل commit الـ offset فرسالة اتعالجت مرتين. (3) الـ sender بعت لـ FCM وحصل timeout فعمل retry والأولى كانت وصلت. (4) المستخدم عنده توكنين لنفس الجهاز (reinstall). الحل: idempotency key مبني على الـ business (`order-ID-delivered`)، dedupe على (notification, device) قبل الإرسال، وdedupe للتوكنز بالـ installation id.",
          "Likely duplicate sources: (1) the producer emitted twice (retry after timeout) with no idempotency key, or a random key per retry. (2) A Kafka consumer rebalanced before committing its offset, so a message was processed twice. (3) The sender timed out on FCM and retried though the first send succeeded. (4) The user has two tokens for one device (reinstall). Fix: a business-derived idempotency key (`order-ID-delivered`), dedupe on (notification, device) before sending, and dedupe tokens by installation id.",
        ),
        level: 'advanced',
        kind: 'debugging',
      },
    ],
    related: ['case-studies-chat', 'case-studies-ecommerce', 'case-studies-food-delivery', 'case-studies-auth-system', 'sd-interview-chat', 'sd-interview-notifications', 'caching-messaging'],
    realWorld: [
      t("Uber و Airbnb بنوا notification platforms داخلية بنفس الفكرة: priorities، preferences، و multi-channel.", "Uber and Airbnb built in-house notification platforms on this pattern: priorities, preferences and multi-channel."),
      t("Firebase Cloud Messaging و APNs هم الطريق الوحيد للـ push على Android و iOS.", "Firebase Cloud Messaging and APNs are the only paths to push on Android and iOS."),
      t("البنوك بتبعت OTP بـ SMS مع fallback لـ voice call لو الـ SMS ماوصلش.", "Banks send OTP via SMS with a voice-call fallback when SMS fails."),
    ],
  },
];
export default lessons;
