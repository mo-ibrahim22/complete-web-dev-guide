import { t, p, h, ul, code, diagram, table, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'backend-arch-event-driven',
  title: t('الـ Event-Driven Architecture والـ SOA', 'Event-Driven Architecture and SOA'),
  summary: t(
    'بدل ما الـ services تنادي بعض مباشرة، بتعلن عن حاجة حصلت والمهتمين يتفاعلوا — وإزاي ده بيختلف عن الـ SOA بالـ ESB.',
    'Instead of services calling each other directly, they announce that something happened and interested parties react — and how this differs from ESB-based SOA.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  prerequisites: ['backend-arch-monolith-microservices', 'backend-arch-ddd'],
  objectives: [
    t('تفرق بين command و event و event notification و event-carried state transfer', 'Distinguish commands, events, event notification and event-carried state transfer'),
    t('تفهم الـ pub/sub والـ broker وإزاي بيقللوا الـ coupling', 'Understand pub/sub and brokers and how they reduce coupling'),
    t('تبني events داخلية في Laravel و Node وتنقلها لـ broker', 'Build in-process events in Laravel and Node and move them to a broker'),
    t('تقارن الـ SOA الكلاسيكي بالـ event-driven microservices', 'Compare classic SOA with event-driven microservices'),
  ],
  sections: [
    sec('what', t('يعني إيه Event-Driven؟', 'What does event-driven mean?'), [
      p(
        "تخيل مطعم: الكاشير لما ياخد الأوردر مش بيروح بنفسه للمطبخ والـ delivery والحسابات. بيطبع **ticket** \"أوردر 42 اتطلب\" وكل قسم مهتم بياخده ويشتغل. ده بالظبط الـ event-driven: الـ producer بيعلن عن **حقيقة حصلت في الماضي** (`OrderPlaced`) ومش عارف مين هيسمع.",
        "Picture a restaurant: the cashier taking an order does not personally walk to the kitchen, the delivery desk and accounting. They print a **ticket** \"order 42 placed\" and every interested station picks it up. That is event-driven: the producer announces **a fact that already happened** (`OrderPlaced`) without knowing who listens.",
      ),
      diagram(`
        flowchart LR
          O["Order Service"] -->|"publish OrderPlaced"| B[("Event Broker")]
          B --> I["Inventory: reserve stock"]
          B --> N["Notifications: send email"]
          B --> A["Analytics: update dashboard"]
          B --> L["Loyalty: add points"]
      `),
      table(
        [t('الرسالة', 'Message'), t('صيغتها', 'Tense'), t('عدد المستقبلين', 'Receivers'), t('مثال', 'Example')],
        ['Command', t('أمر — مستقبل', 'Imperative — future'), t('واحد بالظبط', 'Exactly one'), 'ChargeCard, SendEmail'],
        ['Event', t('ماضي — حقيقة', 'Past tense — fact'), t('صفر أو أكتر', 'Zero or more'), 'OrderPlaced, PaymentFailed'],
        ['Query', t('سؤال', 'Question'), t('واحد ومستني رد', 'One, awaiting a reply'), 'GetOrderStatus'],
      ),
      info(
        "الـ producer مينفعش يرفض event — هو حصل خلاص. أما الـ command ممكن يترفض (رصيد مش كفاية).",
        "A consumer cannot reject an event — it already happened. A command can be rejected (insufficient balance).",
      ),
    ]),
    sec('styles', t('أنواع الـ events', 'Event styles'), [
      p(
        "Martin Fowler بيفرق بين أكتر من نوع، والاختيار بينهم بيأثر على الـ coupling وحجم الرسالة:",
        "Martin Fowler distinguishes several styles, and the choice affects coupling and message size:",
      ),
      code('json', `
        // 1) Event Notification: صغير، والمستهلك يرجع يسأل لو محتاج تفاصيل
        { "type": "OrderPlaced", "orderId": "o_91", "occurredAt": "2026-11-29T10:00:00Z" }

        // 2) Event-Carried State Transfer: بيحمل الداتا اللي المستهلكين محتاجينها
        {
          "type": "OrderPlaced",
          "eventId": "evt_7f3",
          "version": 2,
          "orderId": "o_91",
          "customer": { "id": "c_5", "email": "mona@example.com" },
          "lines": [{ "sku": "TSHIRT-M", "qty": 2, "unitPriceCents": 35000 }],
          "totalCents": 70000
        }
      `, {
        notes: [
          ['2', 'Notification بيخلي المستهلك يعمل call للـ producer — ده coupling وقت الـ runtime.', 'Notification forces the consumer to call the producer back — runtime coupling.'],
          ['6', '`eventId` فريد عشان المستهلك يعمل dedup (idempotency).', 'A unique `eventId` lets consumers deduplicate (idempotency).'],
          ['7', '`version` للـ schema evolution: ضيف fields بس، متشيلش.', '`version` supports schema evolution: add fields, never remove.'],
        ],
      }),
      ul(
        ["**Event Sourcing**: الـ events نفسها هي الـ source of truth، والـ state بيتحسب بإعادة تشغيلها. قوي للـ audit بس معقد — اتكلمنا عنه مع [[backend-arch-cqrs]].", "**Event Sourcing**: events themselves are the source of truth and state is derived by replaying them. Powerful for audit but complex — covered alongside [[backend-arch-cqrs]]."],
        ["**Domain events** جوه نفس الـ process (Laravel events) مقابل **integration events** بين services عن طريق broker.", "**Domain events** within one process (Laravel events) versus **integration events** between services via a broker."],
      ),
    ]),
    sec('in-process', t('من events داخلية لـ broker', 'From in-process events to a broker'), [
      h('Laravel: events و queued listeners', 'Laravel: events and queued listeners'),
      code('php', `
        // app/Events/OrderPlaced.php
        final class OrderPlaced
        {
            use Dispatchable, SerializesModels;
            public function __construct(public readonly Order $order) {}
        }

        // app/Listeners/ReserveStock.php
        final class ReserveStock implements ShouldQueue
        {
            public bool $afterCommit = true;
            public int $tries = 5;
            public array $backoff = [5, 30, 120];

            public function handle(OrderPlaced $event): void
            {
                app(InventoryService::class)->reserveFor($event->order);
            }
        }

        // في الـ use case
        DB::transaction(function () use ($order) {
            $order->save();
            OrderPlaced::dispatch($order);
        });
      `, {
        notes: [
          ['10', '`ShouldQueue` بيخلي الـ listener يشتغل في worker، فالـ request مايستناش.', '`ShouldQueue` runs the listener in a worker so the request does not wait.'],
          ['11', '`afterCommit` بيمنع إن الـ job يتبعت لو الـ transaction اتعملها rollback.', '`afterCommit` prevents dispatch if the transaction rolls back.'],
          ['13', 'retries مع backoff — تفاصيلها في [[caching-messaging]].', 'Retries with backoff — details in the caching-messaging module.'],
        ],
      }),
      h('Node.js: EventEmitter ثم broker', 'Node.js: EventEmitter then a broker'),
      code('typescript', `
        import { EventEmitter } from 'node:events';

        export const bus = new EventEmitter();
        bus.on('order.placed', async (e: { orderId: string }) => {
          await mailer.sendConfirmation(e.orderId);
        });

        // في الـ service
        await db.orders.insert(order);
        bus.emit('order.placed', { orderId: order.id });
      `, {
        notes: [
          [4, 'الـ listener بيشتغل في نفس الـ process: لو الـ process وقع، الـ event ضاع.', 'The listener runs in the same process: if it crashes, the event is lost.'],
          [10, 'الـ emit بعد الـ insert مش atomic معاه — ده بالظبط اللي الـ Outbox pattern بيحله.', 'Emitting after the insert is not atomic with it — exactly what the Outbox pattern solves.'],
        ],
      }),
      warn(
        "الـ dual-write problem: لو حفظت في الـ DB وبعدين بعت للـ broker، ممكن واحدة تنجح والتانية تفشل. الحل المعتمد هو الـ Transactional Outbox — مشروح بالتفصيل في [[caching-messaging]].",
        "The dual-write problem: saving to the DB and then publishing to the broker means one can succeed while the other fails. The standard fix is the Transactional Outbox — covered in depth in the caching-messaging module.",
      ),
    ]),
    sec('soa', t('الـ SOA مقابل الـ Event-Driven Microservices', 'SOA versus event-driven microservices'), [
      p(
        "الـ **SOA** (Service-Oriented Architecture) ظهر في الـ 2000s في الشركات الكبيرة: services كبيرة (Customer، Billing) بتتكلم عن طريق **ESB** (Enterprise Service Bus) زي MuleSoft أو IBM Integration Bus. الـ ESB كان \"ذكي\": بيعمل routing وتحويل XML/SOAP و orchestration. المشكلة إن الـ logic اتجمع في الـ bus وبقى bottleneck وفريق مركزي لازم يوافق على أي تغيير.",
        "**SOA** (Service-Oriented Architecture) emerged in 2000s enterprises: coarse services (Customer, Billing) talking through an **ESB** (Enterprise Service Bus) such as MuleSoft or IBM Integration Bus. The ESB was \"smart\": routing, XML/SOAP transformation and orchestration. The problem: logic accumulated in the bus, which became a bottleneck owned by a central team that had to approve every change.",
      ),
      diagram(`
        flowchart TB
          subgraph SOA["SOA - smart pipes"]
            S1["CRM Service"] --> ESB["ESB: routing + transform + orchestration"]
            S2["Billing Service"] --> ESB
            ESB --> S3["ERP"]
          end
          subgraph EDA["Microservices - smart endpoints, dumb pipes"]
            M1["Orders"] --> K[("Kafka / RabbitMQ")]
            K --> M2["Billing"]
            K --> M3["Shipping"]
          end
      `),
      table(
        [t('الجانب', 'Aspect'), 'SOA + ESB', t('Event-driven microservices', 'Event-driven microservices')],
        [t('حجم الـ service', 'Service size'), t('كبير، enterprise-wide', 'Large, enterprise-wide'), t('صغير، bounded context', 'Small, one bounded context')],
        [t('الذكاء فين', 'Where logic lives'), t('في الـ bus', 'In the bus'), t('في الـ services، والـ broker بس بينقل', 'In the services; the broker only transports')],
        [t('البروتوكول', 'Protocol'), 'SOAP/XML, WS-*', 'JSON/Avro/Protobuf over HTTP, AMQP, Kafka'],
        [t('الداتا', 'Data'), t('غالباً DB مشتركة', 'Often a shared DB'), t('DB لكل service', 'Database per service')],
        [t('الحوكمة', 'Governance'), t('مركزية', 'Centralised'), t('لا مركزية، الفريق يملك الـ service', 'Decentralised; teams own services')],
      ),
    ]),
    sec('tradeoffs', t('المميزات والتكلفة', 'Benefits and costs'), [
      table(
        [t('المكسب', 'Benefit'), t('التمن', 'Cost')],
        [t('Loose coupling: تضيف consumer جديد من غير ما تلمس الـ producer', 'Loose coupling: add consumers without touching the producer'), t('صعب تتبع \"مين بيعمل إيه لما X يحصل\"', 'Hard to trace \"who does what when X happens\"')],
        [t('Resilience: الـ broker بيحتفظ بالرسائل لو consumer واقع', 'Resilience: the broker buffers messages while a consumer is down'), t('Eventual consistency والـ UI لازم يتعامل معاها', 'Eventual consistency the UI must handle')],
        [t('Scalability: كل consumer يعمل scale لوحده', 'Scalability: each consumer scales independently'), t('Duplicates و ordering و DLQ لازم تتعامل معاهم', 'Duplicates, ordering and DLQs must be handled')],
      ),
      mistake(
        "إنك تستخدم events كـ commands مستخبية: `SendWelcomeEmailEvent`. لو الـ producer بيتوقع حد معين يعمل حاجة معينة، ده command — سميه كده وابعته لـ queue واحد.",
        "Using events as disguised commands: `SendWelcomeEmailEvent`. If the producer expects a specific party to do a specific thing, it is a command — name it so and send it to one queue.",
      ),
      mistake(
        "Event chains طويلة (A → B → C → D) من غير correlation id. لما حاجة تبوظ مفيش طريقة تعرف الرحلة كلها. حط `correlationId` في كل event واستخدم distributed tracing.",
        "Long event chains (A → B → C → D) with no correlation id. When something breaks you cannot reconstruct the journey. Put a `correlationId` on every event and use distributed tracing.",
      ),
      best(
        "Consumers لازم يبقوا idempotent (يتجاهلوا `eventId` اتعالج قبل كده)، والـ schemas versioned ومتوثقة (AsyncAPI أو schema registry)، والنشر عن طريق outbox.",
        "Consumers must be idempotent (ignore an `eventId` already processed), schemas must be versioned and documented (AsyncAPI or a schema registry), and publishing should go through an outbox.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي اسم مناسب لـ event؟', 'Which is a good event name?'),
      options: [t('SendInvoice', 'SendInvoice'), t('InvoiceIssued', 'InvoiceIssued'), t('ProcessPayment', 'ProcessPayment'), t('UpdateStock', 'UpdateStock')],
      answer: 1,
      explanation: t('الـ event حقيقة في الماضي؛ الباقي أوامر (commands).', 'An event is a past-tense fact; the others are commands.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه الفرق الجوهري بين SOA بـ ESB والـ microservices؟', 'What is the core difference between ESB-based SOA and microservices?'),
      options: [t('الـ SOA مبيستخدمش network', 'SOA uses no network'), t('في الـ SOA الـ logic بيتجمع في الـ bus، وفي الـ microservices الـ pipes غبية والـ endpoints ذكية', 'In SOA logic accumulates in the bus; in microservices pipes are dumb and endpoints are smart'), t('الـ microservices لازم Kafka', 'Microservices require Kafka'), t('مفيش فرق', 'No difference')],
      answer: 1,
      explanation: t('\"Smart endpoints and dumb pipes\" هو الشعار اللي ميّز الـ microservices عن الـ ESB.', '\"Smart endpoints and dumb pipes\" is the motto that set microservices apart from ESBs.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `$afterCommit = true` مهم في الـ queued listener؟', 'Why does `$afterCommit = true` matter on a queued listener?'),
      options: [t('بيسرّع الـ job', 'It speeds up the job'), t('بيضمن إن الـ job مايتبعتش لو الـ transaction اتلغت، وإن الـ worker يلاقي الداتا', 'It ensures the job is not dispatched if the transaction rolls back, and that the worker finds the data'), t('بيعمل retry', 'It retries'), t('بيشفر الـ payload', 'It encrypts the payload')],
      answer: 1,
      explanation: t('من غيره الـ worker ممكن يشتغل قبل الـ commit ومايلاقيش الـ order.', 'Without it the worker may run before commit and not find the order.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صمم events لنظام حجز تذاكر', 'Design events for a ticketing system'),
      difficulty: 'intermediate',
      requirements: [
        t('حدد 4 events على الأقل في رحلة الحجز بأسماء ماضي', 'Identify at least 4 past-tense events in the booking journey'),
        t('لكل event: مين الـ producer ومين الـ consumers', 'For each: who produces and who consumes it'),
        t('اكتب JSON schema لواحد منهم فيه eventId و version و correlationId', 'Write a JSON payload for one including eventId, version and correlationId'),
      ],
      solution: {
        lang: 'json',
        code: `{
  "events": [
    { "name": "SeatHeld", "producer": "Booking", "consumers": ["Pricing", "Expiry timer"] },
    { "name": "PaymentCaptured", "producer": "Payments", "consumers": ["Booking", "Accounting"] },
    { "name": "TicketIssued", "producer": "Booking", "consumers": ["Notifications", "Analytics"] },
    { "name": "SeatHoldExpired", "producer": "Booking", "consumers": ["Inventory", "Notifications"] }
  ],
  "example": {
    "type": "TicketIssued",
    "eventId": "01JDX5F7Q8Z1",
    "version": 1,
    "correlationId": "req_8c21",
    "occurredAt": "2026-11-29T18:00:00Z",
    "ticketId": "t_442",
    "eventName": "Cairo Jazz Night",
    "seat": "B12",
    "customerEmail": "omar@example.com"
  }
}`,
      },
      explanation: t('كل event حقيقة، فيه بيانات كفاية للمستهلكين (state transfer)، وفيه ids للـ dedup والـ tracing.', 'Each event is a fact carrying enough data for consumers (state transfer), plus ids for dedup and tracing.'),
    },
  ],
  interview: [
    {
      q: t('إمتى تختار event-driven بدل REST calls مباشرة بين الـ services؟', 'When do you choose event-driven over direct REST calls between services?'),
      a: t("لما الـ producer مش محتاج رد فوري، ولما فيه أكتر من consumer أو متوقع يزيدوا، ولما عايز الـ producer يفضل شغال حتى لو الـ consumers واقعين. لو محتاج رد عشان تكمل الـ request (زي التحقق من رصيد) استخدم sync call بـ timeout و circuit breaker.", "When the producer needs no immediate answer, when there are (or will be) several consumers, and when the producer must keep working while consumers are down. If you need an answer to complete the request (checking a balance), use a sync call with a timeout and circuit breaker."),
      level: 'mid',
      kind: 'system-design',
      followUps: [t('إزاي تعرض للمستخدم حالة order لسه بيتعالج async؟', 'How do you show the user an order that is still processing asynchronously?')],
    },
    {
      q: t('إيه المشاكل اللي بتظهر لما تنقل من Laravel events لـ Kafka بين services؟', 'What problems appear when moving from Laravel events to Kafka between services?'),
      a: t("الـ dual write (محتاج outbox)، الرسائل المكررة (محتاج idempotent consumers)، الـ ordering (key per aggregate)، schema evolution، الـ observability (correlation ids و tracing)، والـ eventual consistency في الـ UI والتقارير.", "Dual writes (need an outbox), duplicates (idempotent consumers), ordering (partition key per aggregate), schema evolution, observability (correlation ids and tracing), and eventual consistency in UI and reports."),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['backend-arch-cqrs', 'backend-arch-ddd', 'backend-arch-monolith-microservices', 'caching-messaging', 'distributed'],
  realWorld: [
    t('Uber و Netflix بيستخدموا Kafka كـ backbone للـ events بين مئات الـ services.', 'Uber and Netflix use Kafka as the event backbone between hundreds of services.'),
    t('Shopify webhooks مثال لـ event notification بين نظامين مختلفين.', 'Shopify webhooks are an example of event notification across organisations.'),
  ],
};

export default lesson;
