import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'distributed-transactions',
  title: t('الـ Distributed Transactions: الـ 2PC والـ Saga', 'Distributed Transactions: 2PC and Sagas'),
  summary: t(
    'لما العملية الواحدة تلمس أكتر من database أو service: ليه الـ ACID transaction العادي مابيكفيش، إزاي الـ Two-Phase Commit بيشتغل وليه بيـ block، والـ Saga pattern بنوعيه (choreography و orchestration) مع الـ compensations والـ state machine.',
    'When one operation spans several databases or services: why a normal ACID transaction is not enough, how Two-Phase Commit works and why it blocks, and the Saga pattern in both styles (choreography and orchestration) with compensations and a state machine.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('الـ Services الموزعة', 'Distributed Services'),
  prerequisites: ['distributed-resilience'],
  objectives: [
    t('تشرح ليه الـ transactions بين services مشكلة صعبة', 'Explain why cross-service transactions are hard'),
    t('تشرح مرحلتين الـ 2PC ونقطة الـ blocking فيه', 'Explain both phases of 2PC and its blocking point'),
    t('تصمم saga بـ compensations', 'Design a saga with compensating actions'),
    t('تختار بين choreography و orchestration', 'Choose between choreography and orchestration'),
  ],
  sections: [
    sec('problem', t('المشكلة', 'The problem'), [
      p(
        "في monolith بـ database واحدة، الأوردر بيتعمل كده: `BEGIN; خصم المخزون؛ إنشاء الأوردر؛ خصم المحفظة; COMMIT;` — يا كله يحصل يا ولا حاجة (atomicity). في microservices كل service ليها database خاصة بيها (database-per-service): المخزون في inventory-db، الأوردرات في orders-db، الفلوس عند payment provider خارجي. مفيش `BEGIN` واحد يغطي التلاتة. لو خصمنا المخزون وبعدين الدفع فشل، عندنا مخزون محجوز لأوردر مش موجود.",
        "In a monolith with one database, an order is: `BEGIN; decrement stock; create order; debit wallet; COMMIT;` — all or nothing (atomicity). In microservices each service owns its database (database-per-service): stock in inventory-db, orders in orders-db, money at an external payment provider. No single `BEGIN` covers all three. If we decrement stock and the payment then fails, stock is reserved for an order that does not exist.",
      ),
      table(
        [t('الأسلوب', 'Approach'), t('الـ Consistency', 'Consistency'), t('الـ Availability', 'Availability'), t('مناسب لـ', 'Fits')],
        [t('Transaction محلي (اعمل redesign)', 'Local transaction (redesign)'), 'Strong', t('عالية', 'High'), t('لو الداتا ممكن تتجمع في service واحدة — الأحسن دايماً', 'If the data can live in one service — always best')],
        ['2PC / XA', t('Atomic', 'Atomic'), t('واطية، blocking', 'Low, blocking'), t('databases متجانسة جوه data center واحد', 'Homogeneous databases in one data centre')],
        ['Saga', t('Eventual + compensations', 'Eventual + compensations'), t('عالية', 'High'), t('Microservices، third-party APIs', 'Microservices, third-party APIs')],
      ),
      tip(
        "أول سؤال قبل أي distributed transaction: **هل حدود الـ services صح؟** لو اتنين services لازم يتغيروا atomically دايماً، يمكن هم فعلاً service واحدة.",
        "First question before any distributed transaction: **are the service boundaries right?** If two services must always change atomically, they may really be one service.",
      ),
    ]),
    sec('2pc', t('الـ Two-Phase Commit', 'Two-Phase Commit'), [
      p(
        "فيه **coordinator** و **participants**. زي المأذون في كتب الكتاب: **المرحلة 1 (prepare)**: بيسأل كل طرف \"موافق؟\" وكل participant بيعمل كل الشغل، يكتبه في الـ log ويمسك الـ locks، ويرد **yes** (وده وعد إنه يقدر يعمل commit مهما حصل) أو **no**. **المرحلة 2 (commit)**: لو الكل قال yes، الـ coordinator بيكتب القرار في الـ log بتاعه ويقول للكل commit؛ لو أي حد قال no أو ماردش، abort للكل.",
        "There is a **coordinator** and **participants**. Like the officiant at a wedding: **phase 1 (prepare)**: it asks each party \"do you agree?\" Each participant does all the work, writes it to its log, holds its locks, and votes **yes** (a promise it can commit no matter what) or **no**. **Phase 2 (commit)**: if all voted yes, the coordinator logs the decision and tells everyone to commit; if anyone voted no or timed out, everyone aborts.",
      ),
      diagram(`
        sequenceDiagram
          participant C as Coordinator
          participant A as Orders DB
          participant B as Inventory DB
          C->>A: PREPARE
          C->>B: PREPARE
          A-->>C: YES, locks held
          B-->>C: YES, locks held
          Note over C: write COMMIT decision to log
          C->>A: COMMIT
          C->>B: COMMIT
          A-->>C: ack
          B-->>C: ack
      `),
      code('sql', `
        -- PostgreSQL participant side (requires max_prepared_transactions > 0)
        BEGIN;
        UPDATE stock SET reserved = reserved + 2 WHERE sku = 'PHONE-1' AND available - reserved >= 2;
        PREPARE TRANSACTION 'order-981';      -- phase 1: durable, locks kept, session can end

        -- later, from the coordinator:
        COMMIT PREPARED 'order-981';          -- phase 2
        -- or: ROLLBACK PREPARED 'order-981';

        SELECT gid, prepared FROM pg_prepared_xacts;   -- in-doubt transactions
      `, {
        notes: [
          [4, 'بعد الـ PREPARE، الـ transaction عايش حتى لو الـ DB عملت restart، والـ locks لسه ماسكة.', 'After PREPARE the transaction survives even a DB restart, and its locks remain held.'],
          [10, 'لو الـ coordinator مات، الـ transactions دي بتفضل **in-doubt** ماسكة locks لحد ما حد يقرر.', 'If the coordinator dies, these stay **in doubt**, holding locks until someone decides.'],
        ],
      }),
      warn(
        "**نقطة الضعف**: participant قال yes وبعدين الـ coordinator وقع قبل ما يبعت القرار. الـ participant **مايقدرش** يعمل commit (يمكن غيره قال no) ولا abort (يمكن الـ coordinator قرر commit). فبيفضل **blocked** ماسك الـ locks لحد ما الـ coordinator يرجع. ده بيخلي الـ 2PC: بطيء (round trips + fsync)، الـ availability بتاعته = أضعف participant، ومش مناسب عبر الشبكة أو مع third-party APIs (Stripe مابيدعمش PREPARE!).",
        "**The weakness**: a participant voted yes, then the coordinator crashed before sending the decision. The participant **cannot** commit (someone else may have voted no) nor abort (the coordinator may have decided commit). It stays **blocked**, holding locks until the coordinator returns. That makes 2PC slow (round trips + fsyncs), as available as its weakest participant, and unsuitable across WANs or with third-party APIs (Stripe has no PREPARE!).",
      ),
      p(
        "الأنظمة الحديثة زي **Spanner** و **CockroachDB** بتستخدم 2PC جوه، بس كل participant نفسه replicated بـ **Paxos/Raft**، فـ \"وقوع الـ coordinator\" مابقاش نهائي — ده اللي بيخلي الـ distributed SQL ممكن.",
        "Modern systems such as **Spanner** and **CockroachDB** use 2PC internally, but each participant is itself replicated with **Paxos/Raft**, so \"the coordinator crashed\" is no longer permanent — that is what makes distributed SQL practical.",
      ),
    ]),
    sec('saga', t('الـ Saga Pattern', 'The Saga pattern'), [
      p(
        "الـ **saga** بتقسم العملية الكبيرة لسلسلة **local transactions**، كل واحدة في service وبتعمل commit لوحدها. لو خطوة فشلت، بننفذ **compensating transactions** للخطوات اللي خلصت بالعكس. مفيش rollback حقيقي — فيه \"عملية عكسية\" على مستوى الـ business: الـ refund مش بيمسح الدفعة، هو عملية جديدة بتلغي أثرها.",
        "A **saga** splits the big operation into a series of **local transactions**, each in one service committing on its own. If a step fails, we run **compensating transactions** for completed steps in reverse. There is no true rollback — there is a business-level \"undo\": a refund does not erase the payment, it is a new operation cancelling its effect.",
      ),
      table(
        [t('الخطوة', 'Step'), t('الـ Action', 'Action'), t('الـ Compensation', 'Compensation')],
        ['1. Orders', t('إنشاء أوردر `pending`', 'Create order `pending`'), t('`cancelled`', '`cancelled`')],
        ['2. Inventory', t('حجز المخزون', 'Reserve stock'), t('فك الحجز', 'Release reservation')],
        ['3. Payment', t('Charge الكارت', 'Charge the card'), t('Refund', 'Refund')],
        ['4. Orders', t('`confirmed` (pivot — بعدها مفيش رجوع)', '`confirmed` (pivot — no going back)'), '—'],
        ['5. Shipping', t('إنشاء شحنة (retriable — لازم تنجح بالـ retries)', 'Create shipment (retriable — must succeed via retries)'), '—'],
      ),
      tip(
        "رتب الخطوات: اللي ممكن تتعوض الأول، بعدين **pivot step** (نقطة اللاعودة)، بعدين خطوات **retriable** بس (هتنجح في الآخر). وحط الخطوة اللي احتمال فشلها أكبر بدري عشان التعويضات تبقى أقل.",
        "Order steps as: compensatable first, then a **pivot step** (point of no return), then only **retriable** steps (they will eventually succeed). Place the most failure-prone step early to minimise compensations.",
      ),
      ul(
        ["**مفيش Isolation**: الخطوات بتعمل commit واحدة واحدة، فحد تاني ممكن يشوف أوردر `pending` أو مخزون محجوز. الحل: **semantic locks** (حالات زي `pending`) والـ UI يعرضها بأمانة.", "**No isolation**: steps commit one by one, so others may see a `pending` order or reserved stock. Fix: **semantic locks** (states like `pending`) and a UI that shows them honestly."],
        ["**الـ compensations لازم تبقى idempotent وretriable** — لازم تنجح في الآخر.", "**Compensations must be idempotent and retriable** — they must eventually succeed."],
        ["**الرسائل at-least-once** → كل step handler لازم يبقى idempotent (شوف [[scalability-idempotency]]).", "**Messages are at-least-once** → every step handler must be idempotent (see [[scalability-idempotency]])."],
      ),
    ]),
    sec('choreography-orchestration', t('Choreography مقابل Orchestration', 'Choreography vs orchestration'), [
      diagram(`
        flowchart LR
          subgraph CH["Choreography: services react to events"]
            O1["Orders"] -->|"OrderCreated"| I1["Inventory"]
            I1 -->|"StockReserved"| P1["Payment"]
            P1 -->|"PaymentFailed"| I1
            P1 -->|"PaymentSucceeded"| O1
          end
          subgraph OR["Orchestration: one coordinator sends commands"]
            SO["Order Saga Orchestrator"] -->|"ReserveStock"| I2["Inventory"]
            SO -->|"Charge"| P2["Payment"]
            SO -->|"ReleaseStock on failure"| I2
          end
      `),
      table(
        [t('الجانب', 'Aspect'), 'Choreography', 'Orchestration'],
        [t('مين بيعرف الـ flow', 'Who knows the flow'), t('موزع في كل الـ services', 'Spread across all services'), t('مكان واحد (الـ orchestrator)', 'One place (the orchestrator)')],
        [t('الـ Coupling', 'Coupling'), t('قليل في البداية، بس الـ events بتبقى contract ضمني', 'Low initially, but events become an implicit contract'), t('الـ orchestrator يعرف الـ services', 'The orchestrator knows the services')],
        [t('الـ Debugging', 'Debugging'), t('صعب: \"الأوردر ده واقف فين؟\"', 'Hard: \"where is this order stuck?\"'), t('سهل: الـ state متخزن', 'Easy: state is persisted')],
        [t('مناسب لـ', 'Fits'), t('2–4 خطوات بسيطة', '2–4 simple steps'), t('flows طويلة، timeouts، خطوات بشرية', 'Long flows, timeouts, human steps')],
        [t('أدوات', 'Tools'), 'Kafka / RabbitMQ events', t('Temporal، AWS Step Functions، Camunda، كود + DB', 'Temporal, AWS Step Functions, Camunda, code + DB')],
      ),
      code('typescript', `
        type SagaState = 'STARTED' | 'STOCK_RESERVED' | 'PAID' | 'CONFIRMED' | 'COMPENSATING' | 'FAILED';

        async function runOrderSaga(sagaId: string) {
          const saga = await sagas.load(sagaId);              // persisted: survives crashes
          let state: SagaState = saga.state;

          try {
            if (state === 'STARTED') {
              await inventory.reserve({ orderId: saga.orderId, items: saga.items, idempotencyKey: \`\${sagaId}:reserve\` });
              state = await sagas.transition(sagaId, 'STOCK_RESERVED');
            }
            if (state === 'STOCK_RESERVED') {
              await payments.charge({ orderId: saga.orderId, amount: saga.total, idempotencyKey: \`\${sagaId}:charge\` });
              await sagas.transition(sagaId, 'PAID');
            }
            await orders.confirm(saga.orderId);                // pivot
            await sagas.transition(sagaId, 'CONFIRMED');
            await outbox.publish('OrderConfirmed', { orderId: saga.orderId });   // shipping reacts, retriable
          } catch (err) {
            if (!isBusinessFailure(err)) throw err;            // transient: let the worker retry later
            await sagas.transition(sagaId, 'COMPENSATING');
            const current = (await sagas.load(sagaId)).history;
            if (current.includes('PAID')) await payments.refund({ orderId: saga.orderId, idempotencyKey: \`\${sagaId}:refund\` });
            if (current.includes('STOCK_RESERVED')) await inventory.release({ orderId: saga.orderId, idempotencyKey: \`\${sagaId}:release\` });
            await orders.cancel(saga.orderId, String(err));
            await sagas.transition(sagaId, 'FAILED');
          }
        }
      `, {
        title: t('Orchestrator مبسط بـ state متخزن', 'A minimal orchestrator with persisted state'),
        notes: [
          ['4-5', 'الـ state في DB: لو الـ worker مات، worker تاني يكمل من نفس الخطوة.', 'State lives in a DB: if the worker dies another resumes from the same step.'],
          [9, 'Idempotency key ثابت لكل خطوة → الـ resume بعد crash مايحجزش مرتين.', 'A stable idempotency key per step → resuming after a crash never reserves twice.'],
          [18, 'بعد الـ pivot، الخطوات retriable بس — الشحن بيتعمل بـ event عبر الـ outbox.', 'After the pivot, steps are retriable only — shipping is triggered by an event via the outbox.'],
          [20, 'فرق مهم: timeout مؤقت → retry؛ \"رصيد مش كفاية\" → compensate.', 'A key distinction: a transient timeout → retry; \"insufficient funds\" → compensate.'],
          ['23-24', 'التعويض بالعكس: refund الأول وبعدين فك الحجز.', 'Compensate in reverse: refund first, then release stock.'],
        ],
      }),
      best(
        "في الإنتاج، فكر في **durable execution engine** زي **Temporal**: بتكتب الـ saga كـ function عادية والـ engine بيحفظ كل خطوة ويعمل resume و retries و timers (\"لو الدفع ماخلصش في 15 دقيقة، الغي\") من غير ما تبني state machine بإيدك.",
        "In production, consider a **durable execution engine** such as **Temporal**: you write the saga as an ordinary function and the engine persists each step, handles resume, retries and timers (\"cancel if payment is not done in 15 minutes\") without a hand-built state machine.",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "**Dual write**: `await db.save(order); await kafka.publish('OrderCreated')` — لو الـ process مات بينهم، الأوردر اتحفظ والـ event ماتبعتش والـ saga ماتبدأش. استخدم **transactional outbox** (شوف [[caching-messaging-reliable-messaging]]).",
        "**Dual write**: `await db.save(order); await kafka.publish('OrderCreated')` — if the process dies between them, the order is saved but the event never sent and the saga never starts. Use the **transactional outbox** (see [[caching-messaging-reliable-messaging]]).",
      ),
      mistake(
        "Compensation ممكن يفشل لأسباب business (العميل قفل الكارت قبل الـ refund). لازم يبقى فيه مسار: retries، وبعدين manual intervention queue و alert — مش تتجاهله.",
        "A compensation may fail for business reasons (the customer closed the card before the refund). There must be a path: retries, then a manual-intervention queue and an alert — never ignore it.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه المشكلة الأساسية في الـ 2PC؟', 'What is the core problem with 2PC?'),
      options: [t('مش atomic', 'It is not atomic'), t('الـ participants ممكن يفضلوا blocked ماسكين locks لو الـ coordinator وقع بعد الـ prepare', 'Participants can stay blocked holding locks if the coordinator dies after prepare'), t('بيحتاج Kafka', 'It needs Kafka'), t('مش بيدعم SQL', 'It does not support SQL')],
      answer: 1,
      explanation: t('الـ participant مايقدرش يقرر لوحده بعد ما قال yes.', 'A participant cannot decide alone after voting yes.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ compensation لخطوة \"charge card\"؟', 'The compensation for a "charge card" step?'),
      options: [t('DELETE للـ payment row', 'DELETE the payment row'), t('Refund', 'A refund'), t('ROLLBACK', 'ROLLBACK'), t('مفيش', 'None')],
      answer: 1,
      explanation: t('الـ compensation عملية business جديدة بتلغي الأثر، مش مسح للتاريخ.', 'A compensation is a new business operation cancelling the effect, not erasing history.'),
      difficulty: 'beginner',
    },
    {
      q: t('إمتى orchestration أحسن من choreography؟', 'When is orchestration better than choreography?'),
      options: [t('خطوتين بسيطتين', 'Two simple steps'), t('Flow طويل فيه timeouts وتفرعات ومحتاج تعرف هو واقف فين', 'A long flow with timeouts and branches where you must know where it is stuck'), t('مفيش broker', 'There is no broker'), t('دايماً', 'Always')],
      answer: 1,
      explanation: t('الـ orchestrator بيخلي الـ flow والـ state في مكان واحد.', 'The orchestrator keeps flow and state in one place.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ saga بتضحي بأنهي حرف من ACID؟', 'Which ACID property does a saga sacrifice?'),
      options: ['Atomicity', 'Isolation', 'Durability', t('ولا واحد', 'None')],
      answer: 1,
      explanation: t('الخطوات الوسطية visible للباقيين؛ الـ atomicity بتتحقق في الآخر بالـ compensations.', 'Intermediate steps are visible to others; atomicity is eventually achieved via compensations.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Saga لحجز رحلة', 'A trip-booking saga'),
      difficulty: 'advanced',
      requirements: [
        t('حجز طيران + فندق + عربية من 3 providers خارجيين', 'Book a flight + hotel + car from three external providers'),
        t('حدد ترتيب الخطوات والـ compensation لكل واحدة والـ pivot', 'Define step order, each compensation, and the pivot'),
        t('إيه اللي يحصل لو إلغاء الفندق فشل؟', 'What happens if the hotel cancellation fails?'),
      ],
      solution: {
        lang: 'text',
        code: `1. Car hold        (free cancellation, rarely fails)   -> compensation: release hold
2. Hotel booking   (refundable rate)                   -> compensation: cancel booking
3. Flight ticketing (most likely to fail: seats/price; non-refundable) = PIVOT
4. Send itinerary email (retriable)

Better: put the most failure-prone REVERSIBLE step first; the irreversible flight goes last as pivot.
If hotel cancellation fails: retry with backoff (idempotent cancel key);
after N attempts -> saga state COMPENSATION_STUCK, alert ops, manual queue; customer told "being cancelled".`,
      },
      explanation: t('الـ ticket مش قابل للإلغاء فهو الـ pivot ويتعمل آخر حاجة؛ والـ compensations اللي بتفشل محتاجة مسار تدخل بشري.', 'The ticket is non-refundable, so it is the pivot and goes last; failing compensations need a human-intervention path.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تضمن consistency بين orders و payments و inventory في microservices؟', 'How do you keep orders, payments and inventory consistent across microservices?'),
      a: t("مش بـ 2PC — الـ payment provider مابيدعمهوش، وبيقلل الـ availability. بستخدم saga: orders تنشئ أوردر pending وتكتب event في outbox، inventory تحجز، payment تعمل charge بـ idempotency key، وبعدين confirm. أي فشل business بيشغل compensations بالعكس (refund، release، cancel). كل handler idempotent، الرسائل at-least-once، والـ UI بيعرض الحالة pending. لو الـ flow معقد بستخدم orchestrator بـ state متخزن (أو Temporal).", "Not with 2PC — the payment provider does not support it and it lowers availability. I use a saga: orders creates a pending order and writes an event to an outbox, inventory reserves, payment charges with an idempotency key, then confirm. Any business failure triggers reverse compensations (refund, release, cancel). Every handler is idempotent, messages are at-least-once, and the UI shows the pending state. For complex flows I use an orchestrator with persisted state (or Temporal)."),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('إزاي تمنع إن عميلين يحجزوا آخر قطعة؟', 'How do you stop two customers reserving the last unit?')],
    },
    {
      q: t('اشرح الـ 2PC في جملتين وليه نادراً بنستخدمه في microservices.', 'Explain 2PC in two sentences and why microservices rarely use it.'),
      a: t("Coordinator بيسأل كل participant يعمل prepare (يكتب ويمسك locks ويوعد)، ولو الكل وافق يقول commit وإلا abort. نادراً في microservices لأنه blocking لو الـ coordinator وقع، بيمسك locks عبر الشبكة، الـ availability = أضعف طرف، ومعظم الـ services والـ APIs الخارجية مابتدعموش.", "A coordinator asks each participant to prepare (write, hold locks, promise), and if all agree it commits, otherwise aborts. Microservices rarely use it because it blocks if the coordinator fails, holds locks across the network, has the availability of its weakest member, and most services and external APIs do not support it."),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['distributed-resilience', 'distributed-consistency-models', 'distributed-observability', 'scalability-idempotency', 'caching-messaging-reliable-messaging', 'case-studies'],
  realWorld: [
    t('Uber بنت Cadence (وبعدين اتحول لـ Temporal) عشان تدير workflows طويلة زي الرحلات والمدفوعات.', 'Uber built Cadence (later forked into Temporal) to run long workflows such as trips and payments.'),
    t('Google Spanner بيعمل 2PC فوق Paxos groups مع TrueTime عشان transactions عالمية.', 'Google Spanner runs 2PC over Paxos groups with TrueTime for global transactions.'),
    t('الـ saga اتوصفت أول مرة في ورقة Garcia-Molina و Salem سنة 1987 للـ long-lived transactions.', 'Sagas were first described by Garcia-Molina and Salem in 1987 for long-lived transactions.'),
  ],
};

export default lesson;
