import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'backend-arch-cqrs',
  title: t('الـ CQRS والـ Event Sourcing', 'CQRS and Event Sourcing'),
  summary: t(
    'فصل الـ model اللي بيكتب عن الـ model اللي بيقرا، وإمتى تخزن الـ events نفسها بدل الـ state.',
    'Separating the model that writes from the model that reads, and when to store events themselves instead of state.',
  ),
  difficulty: 'advanced',
  minutes: 20,
  prerequisites: ['backend-arch-ddd', 'backend-arch-event-driven'],
  objectives: [
    t('تشرح CQS و CQRS والفرق بينهم', 'Explain CQS and CQRS and how they differ'),
    t('تبني command handler و query handler و projection لـ read model', 'Build a command handler, a query handler and a projection into a read model'),
    t('تفهم الـ Event Sourcing: الـ event store والـ replay والـ snapshots', 'Understand event sourcing: the event store, replay and snapshots'),
    t('تقرر إمتى CQRS يستاهل وإمتى يبقى تعقيد زيادة', 'Decide when CQRS pays off and when it is needless complexity'),
  ],
  sections: [
    sec('what', t('من CQS لـ CQRS', 'From CQS to CQRS'), [
      p(
        "الـ **CQS** (Bertrand Meyer) قاعدة على مستوى الـ method: الـ method يا إما **command** بيغير state ومابيرجعش داتا، يا إما **query** بيرجع داتا ومابيغيرش حاجة. الـ **CQRS** (Greg Young) بيطلع الفكرة دي لمستوى الـ architecture: **model منفصل للكتابة** (بيحمي الـ invariants، normalized) و**model منفصل للقراءة** (denormalized، شكله زي الشاشة بالظبط).",
        "**CQS** (Bertrand Meyer) is a method-level rule: a method is either a **command** that changes state and returns nothing, or a **query** that returns data and changes nothing. **CQRS** (Greg Young) lifts it to the architecture: a **separate write model** (protects invariants, normalized) and a **separate read model** (denormalized, shaped exactly like the screen).",
      ),
      p(
        "ليه؟ لأن في أغلب الأنظمة القراءة أكتر من الكتابة بـ 10 لـ 100 مرة، وشكلها مختلف تماماً. شاشة \"طلباتي\" محتاجة join على 6 tables، بينما الكتابة محتاجة aggregate واحد بقواعده. لما تحاول model واحد يخدم الاتنين، بيطلع وحش في الاتنين.",
        "Why? In most systems reads outnumber writes 10–100×, and they look completely different. A \"My orders\" screen needs a join across six tables, while a write needs one aggregate with its rules. One model serving both ends up bad at both.",
      ),
      diagram(`
        flowchart LR
          UI["Client"] -->|"POST /orders  - Command"| CH["Command Handler"]
          CH --> AGG["Order Aggregate"]
          AGG --> WDB[("Write DB - normalized")]
          AGG -->|"OrderPlaced"| PROJ["Projector"]
          PROJ --> RDB[("Read DB - order_summaries / Elasticsearch")]
          UI -->|"GET /orders - Query"| QH["Query Handler"]
          QH --> RDB
      `, t('الكتابة بتعدي على الـ aggregate، والقراءة من view جاهز اتبنى من الـ events.', 'Writes go through the aggregate; reads hit a pre-built view populated from events.')),
    ]),
    sec('levels', t('مستويات الـ CQRS', 'Levels of CQRS'), [
      table(
        [t('المستوى', 'Level'), t('الشكل', 'Shape'), t('الـ consistency', 'Consistency'), t('التعقيد', 'Complexity')],
        [t('1. فصل في الكود', '1. Code separation'), t('Commands و Queries classes منفصلة، نفس الـ DB', 'Separate command and query classes, same DB'), t('فورية', 'Immediate'), t('قليل', 'Low')],
        [t('2. Read tables منفصلة', '2. Separate read tables'), t('Projections لـ tables denormalized في نفس الـ DB', 'Projections into denormalized tables in the same DB'), t('فورية لو في نفس الـ transaction', 'Immediate if same transaction'), t('متوسط', 'Medium')],
        [t('3. Read store منفصل', '3. Separate read store'), t('Write في Postgres، Read في Elasticsearch/Redis/Mongo', 'Write to Postgres, read from Elasticsearch/Redis/Mongo'), t('Eventual', 'Eventual'), t('عالي', 'High')],
        [t('4. + Event Sourcing', '4. + Event Sourcing'), t('الـ write store هو event log', 'The write store is an event log'), t('Eventual', 'Eventual'), t('عالي جداً', 'Very high')],
      ),
      tip(
        "أغلب التطبيقات بتستفيد من المستوى 1 أو 2 بس. ابدأ بيهم وارتقي لما يبقى عندك سبب قابل للقياس (latency القراءة، search معقد، scale مختلف).",
        "Most applications benefit from level 1 or 2 alone. Start there and move up only for a measurable reason (read latency, complex search, different scaling needs).",
      ),
    ]),
    sec('code', t('تطبيق في TypeScript', 'Implementation in TypeScript'), [
      code('typescript', `
        // ---------- Write side ----------
        type PlaceOrder = { kind: 'PlaceOrder'; orderId: string; customerId: string; lines: Line[] };

        export class PlaceOrderHandler {
          constructor(private orders: OrderRepository, private outbox: Outbox, private tx: TxRunner) {}

          async handle(cmd: PlaceOrder): Promise<void> {
            await this.tx.run(async (trx) => {
              const order = Order.place(cmd.orderId, cmd.customerId, cmd.lines);
              await this.orders.save(order, trx);
              await this.outbox.add(order.pullEvents(), trx);
            });
          }
        }

        // ---------- Projection ----------
        export async function projectOrderPlaced(e: OrderPlacedEvent, db: Knex) {
          await db('order_summaries')
            .insert({
              order_id: e.orderId,
              customer_id: e.customerId,
              customer_name: e.customerName,
              item_count: e.lines.length,
              total_cents: e.totalCents,
              status: 'placed',
              placed_at: e.occurredAt,
            })
            .onConflict('order_id').ignore();
        }

        // ---------- Read side ----------
        export class ListMyOrdersQuery {
          constructor(private db: Knex) {}
          run(customerId: string, limit = 20) {
            return this.db('order_summaries')
              .where({ customer_id: customerId })
              .orderBy('placed_at', 'desc')
              .limit(limit);
          }
        }
      `, {
        notes: [
          ['5-14', 'الـ command handler مابيرجعش داتا (غير id أو ack)؛ بيحمي الـ invariants عن طريق الـ aggregate.', 'The command handler returns no data (beyond an id or ack); it enforces invariants via the aggregate.'],
          ['12', 'الـ events بتتحفظ في outbox في نفس الـ transaction — مفيش dual write.', 'Events go into an outbox in the same transaction — no dual write.'],
          ['28', '`onConflict().ignore()` بيخلي الـ projection idempotent لو الـ event اتسلم مرتين.', '`onConflict().ignore()` makes the projection idempotent if the event is delivered twice.'],
          ['32-40', 'الـ query بسيط جداً: table واحد شكله زي الشاشة، من غير joins.', 'The query is trivial: one table shaped like the screen, no joins.'],
        ],
      }),
      h('في Laravel', 'In Laravel'),
      code('php', `
        // Command side
        final class PlaceOrderAction
        {
            public function __invoke(PlaceOrderData $data): string
            {
                return DB::transaction(function () use ($data) {
                    $order = Order::place($data);
                    OrderPlaced::dispatch($order->id);
                    return $order->id;
                });
            }
        }

        // Projector (queued listener)
        final class UpdateOrderSummary implements ShouldQueue
        {
            public bool $afterCommit = true;
            public function handle(OrderPlaced $e): void
            {
                $o = Order::with('customer', 'lines')->findOrFail($e->orderId);
                OrderSummary::updateOrCreate(['order_id' => $o->id], [
                    'customer_name' => $o->customer->name,
                    'item_count' => $o->lines->count(),
                    'total_cents' => $o->total_cents,
                ]);
            }
        }

        // Query side
        final class MyOrdersQuery
        {
            public function __invoke(int $customerId): Collection
            {
                return OrderSummary::where('customer_id', $customerId)->latest('placed_at')->limit(20)->get();
            }
        }
      `),
    ]),
    sec('event-sourcing', t('الـ Event Sourcing', 'Event sourcing'), [
      p(
        "في الـ Event Sourcing مابتخزنش \"الرصيد = 700\"، بتخزن **كل حاجة حصلت**: اتفتح بـ 0، إيداع 1000، سحب 300. الـ state الحالي = تشغيل الـ events بالترتيب (fold). زي كشف حساب البنك بالظبط: البنك مش بيمسح سطر لما تسحب.",
        "With event sourcing you do not store \"balance = 700\"; you store **everything that happened**: opened at 0, deposited 1000, withdrew 300. Current state = replaying events in order (a fold). Exactly like a bank statement: the bank never erases a line when you withdraw.",
      ),
      code('typescript', `
        type AccountEvent =
          | { type: 'Opened'; at: string }
          | { type: 'Deposited'; cents: number }
          | { type: 'Withdrawn'; cents: number };

        function apply(state: { balance: number }, e: AccountEvent) {
          switch (e.type) {
            case 'Opened': return { balance: 0 };
            case 'Deposited': return { balance: state.balance + e.cents };
            case 'Withdrawn': return { balance: state.balance - e.cents };
          }
        }

        const stream: AccountEvent[] = [
          { type: 'Opened', at: '2026-01-01' },
          { type: 'Deposited', cents: 100_000 },
          { type: 'Withdrawn', cents: 30_000 },
        ];
        console.log(stream.reduce(apply, { balance: 0 }));

        // Append with optimistic concurrency
        // INSERT INTO events (stream_id, version, type, payload) VALUES ($1, $2, $3, $4)
        // UNIQUE (stream_id, version) يمنع اتنين يكتبوا نفس الـ version
      `, {
        output: `{ balance: 70000 }`,
        notes: [
          ['6-12', 'الـ apply pure function: نفس الـ events = نفس الـ state دايماً.', 'apply is a pure function: the same events always yield the same state.'],
          ['23', 'الـ unique constraint على (stream_id, version) هو الـ optimistic lock.', 'The unique constraint on (stream_id, version) is the optimistic lock.'],
        ],
      }),
      ul(
        ["**المكاسب**: audit trail كامل مجاناً، تقدر تبني read models جديدة بـ replay للتاريخ، debugging بـ \"time travel\".", "**Gains**: a complete audit trail for free, new read models built by replaying history, \"time travel\" debugging."],
        ["**التكاليف**: الـ events مش بتتعدل (لازم upcasting للـ schemas القديمة)، snapshots للـ streams الطويلة، GDPR (حذف داتا شخصية من log immutable — crypto-shredding)، ومنحنى تعلم عالي.", "**Costs**: events are immutable (old schemas need upcasting), snapshots for long streams, GDPR (deleting personal data from an immutable log — crypto-shredding), and a steep learning curve."],
      ),
      warn(
        "CQRS مش محتاج Event Sourcing، والعكس تقريباً صحيح (ES من غير CQRS بيخلي الـ queries مستحيلة). متربطش القرارين ببعض.",
        "CQRS does not require event sourcing, though the reverse is nearly true (ES without CQRS makes queries impractical). Do not couple the two decisions.",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "تطبيق CQRS على النظام كله. Martin Fowler بيحذر إنه مناسب لـ **أجزاء معينة** من النظام (bounded context واحد بـ reads تقيلة)، مش كـ architecture عامة.",
        "Applying CQRS to the whole system. Martin Fowler warns it suits **specific parts** (one bounded context with heavy reads), not the whole architecture.",
      ),
      mistake(
        "الـ UI يعمل redirect بعد الـ POST ويقرا من الـ read model فوراً فمايلاقيش الداتا (eventual consistency). الحل: ارجع الـ data من الـ command response، أو read-your-writes من الـ write DB، أو optimistic UI.",
        "The UI redirects after POST and reads the read model immediately, finding nothing (eventual consistency). Fix: return data in the command response, read-your-writes from the write DB, or an optimistic UI.",
      ),
      best(
        "الـ projections idempotent وتقدر تتبني من الصفر (rebuild)، تتابع الـ projection lag كـ metric، وتسجل آخر event اتعالج (checkpoint) لكل projector.",
        "Make projections idempotent and rebuildable from scratch, monitor projection lag as a metric, and store a checkpoint (last processed event) per projector.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('حسب الـ CQS، الـ method `incrementAndGet()` بيعمل إيه؟', 'Under CQS, what does `incrementAndGet()` do?'),
      options: [t('بيلتزم بالقاعدة', 'Follows the rule'), t('بيكسرها لأنه بيغير state وبيرجع قيمة', 'Breaks it by both changing state and returning a value'), t('Query بس', 'Only a query'), t('Command بس', 'Only a command')],
      answer: 1,
      explanation: t('الـ CQS بيقول الاتنين مايتجمعوش — مع إن فيه استثناءات عملية زي `pop()`.', 'CQS says the two must not be combined — though practical exceptions like `pop()` exist.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه أكبر تمن لما الـ read store يبقى منفصل؟', 'What is the main cost of a separate read store?'),
      options: [t('الـ writes بتبطأ', 'Writes slow down'), t('الـ eventual consistency بين الكتابة والقراءة', 'Eventual consistency between write and read'), t('مينفعش تعمل index', 'No indexing possible'), t('مفيش transactions', 'No transactions at all')],
      answer: 1,
      explanation: t('الـ projection بياخد وقت، فالمستخدم ممكن يشوف داتا قديمة لثواني.', 'Projection takes time, so users may see stale data for a few seconds.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنعمل snapshots في الـ Event Sourcing؟', 'Why take snapshots in event sourcing?'),
      options: [t('للأمان', 'For security'), t('عشان ماتعملش replay لآلاف الـ events كل ما تحمل aggregate', 'To avoid replaying thousands of events every time you load an aggregate'), t('عشان تمسح الـ events', 'To delete events'), t('بديل للـ backups', 'As a backup substitute')],
      answer: 1,
      explanation: t('بتحمل آخر snapshot وتعمل replay للـ events اللي بعده بس.', 'You load the latest snapshot and replay only the events after it.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Read model لـ dashboard المبيعات', 'A read model for a sales dashboard'),
      difficulty: 'advanced',
      requirements: [
        t('عندك events: `OrderPlaced {orderId, totalCents, placedAt}` و `OrderRefunded {orderId, amountCents}`', 'Events: `OrderPlaced {orderId, totalCents, placedAt}` and `OrderRefunded {orderId, amountCents}`'),
        t('ابني projection لـ table `daily_sales(day, gross_cents, refunds_cents, orders)`', 'Build a projection into `daily_sales(day, gross_cents, refunds_cents, orders)`'),
        t('لازم تبقى idempotent لو نفس الـ event اتسلم مرتين', 'It must be idempotent under duplicate delivery'),
      ],
      hints: [t('خزن الـ eventIds اللي اتعالجت في table في نفس الـ transaction', 'Store processed eventIds in a table within the same transaction')],
      solution: {
        lang: 'sql',
        code: `-- processed_events(event_id PRIMARY KEY)
BEGIN;
INSERT INTO processed_events(event_id) VALUES ($1)
ON CONFLICT DO NOTHING
RETURNING event_id;            -- if no row returned: duplicate, COMMIT and stop

-- OrderPlaced
INSERT INTO daily_sales(day, gross_cents, refunds_cents, orders)
VALUES (date($placedAt), $totalCents, 0, 1)
ON CONFLICT (day) DO UPDATE
SET gross_cents = daily_sales.gross_cents + EXCLUDED.gross_cents,
    orders      = daily_sales.orders + 1;

-- OrderRefunded (refund counted on the refund day)
INSERT INTO daily_sales(day, gross_cents, refunds_cents, orders)
VALUES (date($occurredAt), 0, $amountCents, 0)
ON CONFLICT (day) DO UPDATE
SET refunds_cents = daily_sales.refunds_cents + EXCLUDED.refunds_cents;
COMMIT;`,
      },
      explanation: t('الـ dedup table في نفس الـ transaction بيخلي الـ increment يحصل مرة واحدة بس حتى مع at-least-once delivery.', 'The dedup table in the same transaction ensures each increment happens exactly once even with at-least-once delivery.'),
    },
  ],
  interview: [
    {
      q: t('إمتى تستخدم CQRS؟', 'When would you use CQRS?'),
      a: t("لما الـ reads والـ writes مختلفين جداً في الشكل أو الحجم: dashboards و search و feeds بتحتاج denormalized views، أو الـ write side domain معقد محتاج aggregate نضيف. مش هستخدمه في CRUD بسيط. وهبدأ بفصل الكود والـ read tables في نفس الـ DB قبل ما أضيف store منفصل.", "When reads and writes differ greatly in shape or volume: dashboards, search and feeds need denormalized views, or the write side has a complex domain that deserves a clean aggregate. Not for simple CRUD. I would start with code separation and read tables in the same DB before adding a separate store."),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('إزاي تتعامل مع الـ projection lag في الـ UI؟', 'How do you handle projection lag in the UI?')],
    },
    {
      q: t('اشرح الـ Event Sourcing لحد مش تقني', 'Explain event sourcing to a non-technical person'),
      a: t("زي كشف حساب البنك: بدل ما نكتب الرصيد بس، بنسجل كل عملية حصلت. الرصيد بنحسبه بجمعها. لو حصل خطأ نقدر نشوف بالظبط إمتى وإزاي، ونقدر نحسب الرصيد في أي يوم في الماضي.", "Like a bank statement: instead of writing only the balance, we record every transaction. The balance is computed by summing them. If something goes wrong we see exactly when and how, and we can compute the balance on any past date."),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['backend-arch-event-driven', 'backend-arch-ddd', 'backend-arch-repository-di', 'db-design', 'caching-messaging'],
  realWorld: [
    t('أنظمة الـ banking والـ ledger بتستخدم event sourcing لأن الـ audit القانوني بيطلب تاريخ كامل غير قابل للتعديل.', 'Banking and ledger systems use event sourcing because regulatory audit demands complete, immutable history.'),
    t('مواقع الـ e-commerce بتكتب في Postgres وبتعمل projection لـ Elasticsearch عشان البحث والفلاتر.', 'E-commerce sites write to Postgres and project into Elasticsearch for search and filtering.'),
  ],
};

export default lesson;
