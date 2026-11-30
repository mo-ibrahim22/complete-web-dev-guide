import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-reliable-messaging',
  title: t('Messaging موثوق: Delivery Guarantees و Idempotent Consumers و Outbox Pattern', 'Reliable Messaging: Delivery Guarantees, Idempotent Consumers and the Outbox Pattern'),
  summary: t(
    'في أي نظام رسائل حقيقي هتلاقي duplicates، رسائل جاية بترتيب غلط، ورسائل ممكن تضيع بين الـ DB والـ broker. هنحل التلاتة: idempotent consumers، ordering per key، والـ transactional outbox — ونتعامل مع الـ eventual consistency.',
    'Every real messaging system sees duplicates, out-of-order messages and messages lost between the DB and the broker. We solve all three: idempotent consumers, per-key ordering and the transactional outbox — and live with eventual consistency.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('الـ Messaging', 'Messaging'),
  prerequisites: ['caching-messaging-background-jobs'],
  objectives: [
    t('تفهم at-most-once و at-least-once و "exactly-once" الحقيقي', 'Understand at-most-once, at-least-once and what "exactly-once" really means'),
    t('تكتب idempotent consumer بـ processed-messages table', 'Write an idempotent consumer with a processed-messages table'),
    t('تتعامل مع الترتيب بالـ partition keys والـ versions', 'Handle ordering with partition keys and versions'),
    t('تطبق transactional outbox عشان تحل مشكلة الـ dual write', 'Implement the transactional outbox to solve the dual-write problem'),
  ],
  sections: [
    sec('guarantees', t('Delivery Guarantees', 'Delivery guarantees'), [
      table(
        [t('الضمان', 'Guarantee'), t('بيحصل إزاي', 'How it arises'), t('النتيجة', 'Consequence')],
        ['At-most-once', t('ack قبل المعالجة (أو fire-and-forget)', 'Ack before processing (or fire-and-forget)'), t('ممكن تضيع، عمرها ما تتكرر', 'May be lost, never duplicated')],
        ['At-least-once', t('ack بعد المعالجة + retries', 'Ack after processing + retries'), t('عمرها ما تضيع، ممكن تتكرر', 'Never lost, may be duplicated')],
        ['Exactly-once (effectively)', t('at-least-once + consumer idempotent', 'At-least-once + an idempotent consumer'), t('التأثير بيحصل مرة واحدة', 'The effect happens once')],
      ),
      p(
        'بص، الـ "exactly-once delivery" عبر الشبكة مستحيل عملياً: لو الـ worker خلص الشغل ومات قبل ما الـ ack يوصل، الـ broker مستحيل يعرف هل اتعملت ولا لأ — فهيبعتها تاني. اللي نقدر نوصله هو **exactly-once processing**: الرسالة ممكن توصل مرتين بس **التأثير** يحصل مرة واحدة. وده مسؤولية الـ consumer.',
        'True "exactly-once delivery" over a network is practically impossible: if the worker finishes and dies before its ack arrives, the broker cannot know whether the work happened — so it redelivers. What we can achieve is **exactly-once processing**: a message may arrive twice but its **effect** happens once. That is the consumer\'s job.',
      ),
      diagram(`
        sequenceDiagram
          participant B as Broker
          participant W as Worker
          participant DB as DB
          B->>W: deliver msg 17 (charge 100 EGP)
          W->>DB: charge customer
          DB-->>W: ok
          Note over W: crash before ack
          B->>W: redeliver msg 17
          W->>DB: charge again?! (double charge)
      `, t('من غير idempotency، الـ at-least-once = خصم مرتين.', 'Without idempotency, at-least-once = a double charge.')),
    ]),
    sec('idempotent', t('Idempotent Consumers', 'Idempotent consumers'), [
      p(
        'العملية الـ **idempotent** هي اللي تنفيذها مرة أو 10 مرات بيدي نفس النتيجة. بعض العمليات idempotent بطبيعتها (`SET status = \'shipped\'`)، وبعضها لأ (`balance = balance - 100`، "ابعت email"). للنوع التاني محتاجين نسجل إننا عالجنا الرسالة دي — **في نفس الـ transaction** مع التأثير.',
        'An **idempotent** operation gives the same result whether run once or ten times. Some are naturally idempotent (`SET status = \'shipped\'`); others are not (`balance = balance - 100`, "send an email"). For the latter we must record that we processed the message — **in the same transaction** as the effect.',
      ),
      code('sql', `
        CREATE TABLE processed_messages (
          consumer    text        NOT NULL,
          message_id  text        NOT NULL,
          processed_at timestamptz NOT NULL DEFAULT now(),
          PRIMARY KEY (consumer, message_id)
        );
      `, {
        notes: [[5, 'الـ primary key هو اللي بيمنع التكرار — حتى لو اتنين workers وصلتهم نفس الرسالة في نفس اللحظة.', 'The primary key prevents duplicates — even if two workers receive the same message simultaneously.']],
      }),
      code('typescript', `
        async function handlePaymentCaptured(msg: { id: string; orderId: number; amount: number }) {
          await db.transaction(async (tx) => {
            const inserted = await tx.query(
              \`INSERT INTO processed_messages (consumer, message_id)
               VALUES ('billing', $1) ON CONFLICT DO NOTHING RETURNING message_id\`,
              [msg.id],
            );
            if (inserted.rowCount === 0) return;

            await tx.query('UPDATE orders SET paid_amount = paid_amount + $1 WHERE id = $2', [msg.amount, msg.orderId]);
            await tx.query('INSERT INTO ledger (order_id, amount, source_msg) VALUES ($1, $2, $3)', [msg.orderId, msg.amount, msg.id]);
          });
        }
      `, {
        title: t('Consumer idempotent بـ Postgres', 'An idempotent consumer with Postgres'),
        notes: [
          ['3-7', 'نحاول نسجل الرسالة؛ لو موجودة قبل كده `ON CONFLICT` مش هيرجع rows.', 'Try to record the message; if it already exists, `ON CONFLICT` returns no rows.'],
          [8, 'duplicate؟ اطلع بهدوء — والـ caller يعمل ack عادي.', 'Duplicate? Exit quietly — the caller acks normally.'],
          ['10-11', 'التأثير والتسجيل في نفس الـ transaction: يا الاتنين يحصلوا يا ولا واحد.', 'Effect and record in the same transaction: both happen or neither.'],
        ],
      }),
      ul(
        ['لو التأثير خارجي (API لـ payment provider)، ابعت **idempotency key** مشتق من الـ message id — Stripe بيرجع نفس النتيجة لو الـ key اتكرر.', 'If the effect is external (a payment provider API), send an **idempotency key** derived from the message id — Stripe returns the same result for a repeated key.'],
        ['للـ emails: سجل `(campaign_id, user_id)` كـ unique قبل الإرسال؛ ممكن يحصل نادراً إرسال مرتين لو crash بين الإرسال والتسجيل — قبول ده أو استخدام provider بيدعم idempotency.', 'For emails: record `(campaign_id, user_id)` as unique before sending; a crash between send and record can rarely double-send — accept it or use a provider with idempotency support.'],
        ['نضف جدول الـ processed_messages دورياً (أقدم من فترة الـ retention بتاعة الـ broker).', 'Prune processed_messages periodically (older than the broker\'s retention window).'],
      ),
    ]),
    sec('ordering', t('الترتيب (Ordering)', 'Ordering'), [
      p(
        'الترتيب الكامل (global order) بيقتل التوازي. اللي محتاجينه غالباً **ترتيب per entity**: أحداث الطلب 42 تتعالج بالترتيب، بس الطلب 42 والطلب 43 يتعالجوا بالتوازي. Kafka بيدي ده بالـ message key (نفس الـ key = نفس الـ partition). في RabbitMQ/SQS، الـ competing consumers والـ retries ممكن يلخبطوا الترتيب (SQS FIFO بيدعم `MessageGroupId`).',
        'Total (global) ordering kills parallelism. What you usually need is **per-entity ordering**: order 42\'s events processed in order, while orders 42 and 43 proceed in parallel. Kafka provides this via the message key (same key = same partition). In RabbitMQ/SQS, competing consumers and retries can reorder messages (SQS FIFO supports `MessageGroupId`).',
      ),
      code('typescript', `
        // Defensive consumer: ignore events older than what we already applied
        async function onOrderStatusChanged(evt: { orderId: number; status: string; version: number }) {
          const res = await db.query(
            \`UPDATE order_view SET status = $1, version = $2
             WHERE order_id = $3 AND version < $2\`,
            [evt.status, evt.version, evt.orderId],
          );
          if (res.rowCount === 0) logger.info({ evt }, 'stale or duplicate event ignored');
        }
      `, {
        notes: [
          [5, 'الـ `version < $2` بيضمن إن حدث قديم وصل متأخر مايكتبش فوق حالة أحدث.', '`version < $2` ensures a late old event never overwrites a newer state.'],
          [8, 'الشرط ده بيحل الـ duplicates والـ out-of-order مع بعض.', 'This one condition handles duplicates and out-of-order delivery together.'],
        ],
      }),
      tip(
        'صمم الأحداث تحمل **الحالة** (state-carrying: `status=shipped, version=7`) مش بس **الفرق** (`increment by 1`) لما تقدر — أسهل بكتير في الـ idempotency والترتيب.',
        'Design events to carry **state** (`status=shipped, version=7`) rather than only a **delta** (`increment by 1`) when possible — far easier for idempotency and ordering.',
      ),
    ]),
    sec('outbox', t('مشكلة الـ Dual Write والـ Outbox Pattern', 'The dual-write problem and the outbox pattern'), [
      p(
        'الكود الساذج: احفظ الطلب في الـ DB وبعدين ابعت `OrderPlaced` للـ broker. لو الـ process ماتت بين الخطوتين: الطلب موجود والحدث ضاع — الـ email والمخزون مش هيعرفوا. ولو عكست: الحدث اتبعت والـ transaction عملت rollback — حدث عن طلب مش موجود. ده **dual write**: مفيش transaction واحدة بتغطي الـ DB والـ broker.',
        'Naive code: save the order in the DB, then publish `OrderPlaced` to the broker. If the process dies between the steps, the order exists and the event is lost — email and inventory never hear of it. Reverse it and the event goes out while the transaction rolls back — an event about a non-existent order. This is a **dual write**: no single transaction spans the DB and the broker.',
      ),
      p(
        'الـ **Transactional Outbox**: اكتب الحدث في جدول `outbox` **في نفس الـ DB transaction** مع الطلب. process منفصلة (relay) بتقرا الـ outbox وتنشر للـ broker، وتعلّم الصف إنه اتنشر. الـ relay ممكن ينشر مرتين (at-least-once) — ومش مشكلة لأن الـ consumers idempotent.',
        'The **transactional outbox**: write the event into an `outbox` table **in the same DB transaction** as the order. A separate relay process reads the outbox, publishes to the broker and marks rows as published. The relay may publish twice (at-least-once) — fine, because consumers are idempotent.',
      ),
      diagram(`
        flowchart LR
          API["Orders API"] -->|"one transaction"| DB[("orders + outbox")]
          R["Outbox relay / CDC"] -->|"poll or tail WAL"| DB
          R -->|"publish"| BR[("Kafka / RabbitMQ")]
          BR --> C1["Email - idempotent"]
          BR --> C2["Inventory - idempotent"]
      `, t('الحدث بيتحفظ ذرياً مع الداتا؛ النشر بيحصل بعدين بأمان.', 'The event is saved atomically with the data; publishing happens later, safely.')),
      code('typescript', `
        // 1) write side: one transaction
        await db.transaction(async (tx) => {
          const order = await tx.orders.insert(input);
          await tx.query(
            'INSERT INTO outbox (id, aggregate_id, type, payload) VALUES ($1, $2, $3, $4)',
            [randomUUID(), order.id, 'OrderPlaced', JSON.stringify(order)],
          );
        });

        // 2) relay: runs in a loop / separate process
        async function relayOnce() {
          await db.transaction(async (tx) => {
            const rows = await tx.query(
              \`SELECT * FROM outbox WHERE published_at IS NULL
               ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED\`,
            );
            for (const row of rows.rows) {
              await producer.send({ topic: 'orders', messages: [{ key: String(row.aggregate_id), value: row.payload, headers: { 'message-id': row.id } }] });
            }
            if (rows.rows.length) {
              await tx.query('UPDATE outbox SET published_at = now() WHERE id = ANY($1)', [rows.rows.map((r) => r.id)]);
            }
          });
        }
      `, {
        notes: [
          ['3-8', 'الطلب والحدث يا الاتنين يتحفظوا يا ولا واحد.', 'The order and the event are saved together or not at all.'],
          [15, '`FOR UPDATE SKIP LOCKED` بيسمح بأكتر من relay instance من غير ما ياخدوا نفس الصفوف.', '`FOR UPDATE SKIP LOCKED` allows several relay instances without grabbing the same rows.'],
          [18, 'الـ key = aggregate id عشان الترتيب per order، والـ message-id هو اللي الـ consumers بيعملوا بيه dedupe.', 'Key = aggregate id for per-order ordering, and message-id is what consumers dedupe on.'],
          [21, 'لو الـ relay مات بعد الـ send وقبل الـ update، هيعيد النشر — at-least-once.', 'If the relay dies after sending and before updating, it republishes — at-least-once.'],
        ],
      }),
      table(
        [t('طريقة الـ Relay', 'Relay method'), t('إزاي', 'How'), t('ملاحظات', 'Notes')],
        ['Polling publisher', t('query دورية على الـ outbox', 'Periodic query on the outbox'), t('بسيط؛ latency ثانية تقريباً', 'Simple; ~1s latency')],
        ['CDC (Debezium)', t('بيقرا الـ WAL/binlog ويبعت لـ Kafka', 'Reads the WAL/binlog into Kafka'), t('latency قليلة جداً، infrastructure أكتر', 'Very low latency, more infrastructure')],
      ),
      tip(
        'في Laravel، `dispatch()->afterCommit()` بيحل مشكلة "job قبل الـ commit"، بس **مش** outbox: لو الـ process ماتت بعد الـ commit وقبل الـ push لـ Redis، الـ job ضاعت. للأحداث الحرجة استخدم جدول outbox (أو `database` queue driver في نفس الـ DB — وده عملياً outbox).',
        'In Laravel, `dispatch()->afterCommit()` solves "job before commit" but is **not** an outbox: if the process dies after commit and before pushing to Redis, the job is lost. For critical events use an outbox table (or the `database` queue driver in the same DB — effectively an outbox).',
      ),
    ]),
    sec('eventual', t('العيش مع الـ Eventual Consistency', 'Living with eventual consistency'), [
      p(
        'مع الـ async messaging، الخدمات بتبقى متسقة **في الآخر** مش فوراً: الطلب اتعمل بس الـ inventory لسه ماخصمش، والـ "My orders" page (read model) متأخرة ثانية. ده مقبول لو الـ UX والـ business متصممين عليه. للتفاصيل النظرية شوف [[distributed-consistency-models]].',
        'With async messaging, services become consistent **eventually**, not immediately: the order exists but inventory has not yet decremented, and the "My orders" page (a read model) lags a second. That is acceptable when UX and business rules are designed for it. For theory see [[distributed-consistency-models]].',
      ),
      ul(
        ['**UX**: رجّع "طلبك قيد المعالجة" بدل ما توعد بحاجة لسه ماحصلتش؛ اعرض الحالة بـ polling أو WebSocket.', '**UX**: return "your order is being processed" rather than promising something not yet done; show status via polling or WebSocket.'],
        ['**Read-your-writes**: بعد ما المستخدم يعمل حاجة، اعرضله نسخته (من الـ response أو من الـ primary) لحد ما الـ read model يلحق.', '**Read-your-writes**: after a user acts, show them their own version (from the response or the primary) until the read model catches up.'],
        ['**Compensation**: لو الخطوة اللاحقة فشلت (مفيش مخزون)، ابعت حدث تعويضي (`OrderCancelled` + refund) — ده الـ Saga pattern في [[distributed]].', '**Compensation**: if a later step fails (out of stock), emit a compensating event (`OrderCancelled` + refund) — the Saga pattern in [[distributed]].'],
        ['**Reconciliation job**: job دورية بتقارن المصادر وتصلح أي فرق — شبكة أمان أخيرة.', '**Reconciliation job**: a periodic job compares sources and fixes drift — the final safety net.'],
      ),
      warn(
        'Kafka "exactly-once semantics" (transactions + idempotent producer) بتغطي read-process-write **جوه Kafka**. أول ما تكتب في DB خارجية أو تكلم API، رجعت لـ at-least-once ومحتاج idempotency بنفسك.',
        'Kafka "exactly-once semantics" (transactions + idempotent producer) covers read-process-write **within Kafka**. Once you write to an external DB or call an API, you are back to at-least-once and need your own idempotency.',
      ),
      mistake(
        'تفترض إن الـ broker بيضمن عدم التكرار فتكتب consumer بيعمل `balance - amount` مباشرة. أول rebalance أو redeploy = خصم مزدوج.',
        'Assuming the broker guarantees no duplicates and writing a consumer that does `balance - amount` directly. The first rebalance or redeploy = a double debit.',
      ),
      best(
        'المعادلة الذهبية: **Outbox (مفيش ضياع) + at-least-once delivery + idempotent consumers (مفيش تكرار في التأثير) + per-key ordering أو versions + DLQ + reconciliation**.',
        'The golden formula: **outbox (no loss) + at-least-once delivery + idempotent consumers (no duplicate effects) + per-key ordering or versions + DLQ + reconciliation**.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Worker عمل ack قبل ما يعالج الرسالة ثم crash. ده أنهي ضمان؟', 'A worker acks before processing and then crashes. Which guarantee is this?'),
      options: ['At-most-once', 'At-least-once', 'Exactly-once', t('مفيش', 'None')],
      answer: 0,
      explanation: t('الرسالة اتشالت من الـ broker والشغل ماحصلش — ضاعت.', 'The message left the broker and the work never happened — lost.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه المشكلة اللي الـ outbox pattern بيحلها؟', 'Which problem does the outbox pattern solve?'),
      options: [t('بطء الـ consumers', 'Slow consumers'), t('الـ dual write: تحديث الـ DB ونشر الحدث من غير transaction مشتركة', 'Dual write: updating the DB and publishing an event without a shared transaction'), t('الترتيب', 'Ordering'), t('حجم الرسائل', 'Message size')],
      answer: 1,
      explanation: t('الحدث بيتكتب ذرياً مع الداتا وبيتنشر بعدين.', 'The event is written atomically with the data and published later.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه تسجيل الـ message_id لازم يبقى في نفس الـ transaction مع التأثير؟', 'Why must the message_id record share a transaction with the effect?'),
      options: [t('للأداء', 'Performance'), t('عشان مايحصلش إن واحد يتسجل والتاني لأ بعد crash', 'So a crash cannot leave one recorded without the other'), t('Postgres بيطلب كده', 'Postgres requires it'), t('مش لازم', 'It need not')],
      answer: 1,
      explanation: t('لو اتسجل الـ id والتأثير فشل، الرسالة هتتعتبر duplicate وتضيع.', 'If the id is recorded but the effect fails, the message is treated as a duplicate and lost.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Idempotent consumer في Laravel', 'An idempotent consumer in Laravel'),
      difficulty: 'advanced',
      requirements: [
        t('job `ApplyPayment` بتستقبل `messageId` و `orderId` و `amount`', 'A job `ApplyPayment` receiving `messageId`, `orderId` and `amount`'),
        t('تضمن إن الدفعة تتطبق مرة واحدة حتى لو الـ job اتنفذت 3 مرات', 'Guarantee the payment applies once even if the job runs three times'),
      ],
      solution: {
        lang: 'php',
        code: `public function handle(): void
{
    DB::transaction(function () {
        $inserted = DB::table('processed_messages')->insertOrIgnore([
            'consumer' => 'billing',
            'message_id' => $this->messageId,
            'processed_at' => now(),
        ]);

        if ($inserted === 0) {
            return; // duplicate delivery
        }

        Order::whereKey($this->orderId)->increment('paid_amount', $this->amount);
        Ledger::create([
            'order_id' => $this->orderId,
            'amount' => $this->amount,
            'source_msg' => $this->messageId,
        ]);
    });
}`,
      },
      explanation: t('`insertOrIgnore` بيرجع عدد الصفوف اللي اتضافت؛ صفر = الرسالة اتعالجت قبل كده. الـ unique key على (consumer, message_id) هو الضمان الحقيقي حتى مع workers متوازية.', '`insertOrIgnore` returns the number of inserted rows; zero means already processed. The unique key on (consumer, message_id) is the real guarantee, even with parallel workers.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تضمن إن حدث `OrderPlaced` يتنشر لو وفقط لو الطلب اتحفظ؟', 'How do you guarantee `OrderPlaced` is published if and only if the order is saved?'),
      a: t(
        'Transactional outbox: الحدث بيتكتب في جدول outbox في نفس الـ transaction. relay (polling بـ `SKIP LOCKED` أو CDC بـ Debezium) بينشره ويعلّمه. النشر at-least-once، فالـ consumers لازم idempotent بـ message id. البديل event sourcing أو استخدام الـ DB كـ queue. 2PC بين الـ DB والـ broker نظرياً ممكن بس عملياً مش مدعوم كويس ومكلف.',
        'Transactional outbox: the event is written to an outbox table in the same transaction. A relay (polling with `SKIP LOCKED` or CDC via Debezium) publishes and marks it. Publishing is at-least-once, so consumers must be idempotent by message id. Alternatives: event sourcing, or using the DB as the queue. 2PC between DB and broker is theoretically possible but poorly supported and costly.',
      ),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('إيه عيوب الـ polling مقارنة بالـ CDC؟', 'Drawbacks of polling versus CDC?')],
    },
    {
      q: t('فيه "exactly-once delivery"؟', 'Does "exactly-once delivery" exist?'),
      a: t(
        'مش عبر حدود الأنظمة. الـ ack نفسه ممكن يضيع فالـ sender لازم يعيد. اللي بنبنيه "effectively once": at-least-once + dedupe/idempotency عند الـ consumer. Kafka EOS بيدي ده جوه Kafka بس.',
        'Not across system boundaries. The ack itself can be lost, so the sender must retry. We build "effectively once": at-least-once + dedupe/idempotency at the consumer. Kafka EOS provides it only within Kafka.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['caching-messaging-brokers', 'caching-messaging-background-jobs', 'distributed-consistency-models', 'distributed', 'db-design'],
  realWorld: [
    t('Debezium + Kafka هو الـ stack الأشهر لتطبيق الـ outbox بالـ CDC.', 'Debezium + Kafka is the most popular stack for CDC-based outboxes.'),
    t('Stripe و PayPal بيطلبوا idempotency keys على كل عملية مالية بالظبط عشان الـ retries.', 'Stripe and PayPal require idempotency keys on every financial operation precisely because of retries.'),
  ],
};
export default lesson;
