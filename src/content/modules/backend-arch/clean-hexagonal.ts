import { t, p, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'backend-arch-clean-hexagonal',
  title: t('Clean Architecture و Hexagonal (Ports & Adapters)', 'Clean Architecture and Hexagonal (Ports & Adapters)'),
  summary: t(
    'إزاي تخلي الـ business logic في قلب التطبيق ومستقلة تماماً عن الـ framework والـ database والـ HTTP، بقلب اتجاه الاعتماد.',
    'How to keep business logic at the core of the application, fully independent of framework, database and HTTP, by inverting the direction of dependencies.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  prerequisites: ['backend-arch-layered-mvc', 'se-principles'],
  objectives: [
    t('تفهم الـ Dependency Rule وإزاي Dependency Inversion بيطبقها', 'Understand the Dependency Rule and how Dependency Inversion implements it'),
    t('تفرق بين primary (driving) و secondary (driven) ports/adapters', 'Distinguish primary (driving) and secondary (driven) ports/adapters'),
    t('تبني use case بـ ports في TypeScript و PHP وتختبره من غير DB', 'Build a use case with ports in TypeScript and PHP and test it without a DB'),
    t('تعرف إمتى التعقيد ده يستاهل وإمتى overkill', 'Know when this complexity pays off and when it is overkill'),
  ],
  sections: [
    sec('problem', t('المشكلة: الـ layered التقليدي بيخلي الـ domain يعتمد على الـ DB', 'The problem: classic layering makes the domain depend on the DB'), [
      p(
        "في الـ layered الكلاسيك، الاعتماد بينزل لتحت: domain → data access → database. يعني قلب الـ business بتاعك بيعمل import للـ ORM. لو عايز تغير Prisma لـ Drizzle، أو تختبر قاعدة خصم من غير ما تشغل Postgres، أو تنادي نفس الـ logic من CLI — كل ده صعب لأن **أهم كود عندك معتمد على أقل كود أهمية** (تفاصيل تقنية).",
        "In classic layering dependencies flow downward: domain → data access → database. Your business core imports the ORM. Swapping Prisma for Drizzle, testing a discount rule without Postgres, or calling the logic from a CLI all become hard because **your most important code depends on your least important code** (technical details).",
      ),
      p(
        "الحل اللي Clean و Hexagonal بيقدموه واحد في الجوهر: **اقلب الاعتماد**. الـ domain بيعرّف الـ interfaces اللي محتاجها («أنا محتاج حد يحفظ Order»)، والـ infrastructure هي اللي بتعمل implement. ده الـ D في SOLID اللي اتشرح في [[se-principles|مبادئ هندسة البرمجيات]].",
        "Clean and Hexagonal share one core idea: **invert the dependency**. The domain defines the interfaces it needs (\"I need something that saves an Order\") and infrastructure implements them. This is the D in SOLID from [[se-principles|Software Engineering Principles]].",
      ),
    ]),
    sec('clean', t('Clean Architecture: الدواير والـ Dependency Rule', 'Clean Architecture: the circles and the Dependency Rule'), [
      p(
        "Robert C. Martin رسمها كدواير متداخلة. القاعدة الوحيدة: **الـ source code dependencies بتشاور لجوه بس**. الدايرة الداخلية متعرفش أي حاجة عن اللي براها — ولا اسم class، ولا function، ولا framework.",
        "Robert C. Martin drew concentric circles. The single rule: **source-code dependencies point inward only**. An inner circle knows nothing about outer ones — no class names, no functions, no frameworks.",
      ),
      diagram(t(`
        flowchart TB
          subgraph L4["Frameworks و Drivers: Express، Laravel، Postgres، Redis"]
            subgraph L3["Interface Adapters: Controllers، Presenters، Repositories impl"]
              subgraph L2["Use Cases: PlaceOrder، CancelOrder"]
                L1["Entities: Order، Money - قواعد الـ business"]
              end
            end
          end
          L4 -.->|"يعتمد على"| L3
          L3 -.->|"يعتمد على"| L2
          L2 -.->|"يعتمد على"| L1
      `, `
        flowchart TB
          subgraph L4["Frameworks and Drivers: Express, Laravel, Postgres, Redis"]
            subgraph L3["Interface Adapters: controllers, presenters, repository impls"]
              subgraph L2["Use Cases: PlaceOrder, CancelOrder"]
                L1["Entities: Order, Money - business rules"]
              end
            end
          end
          L4 -.->|"depends on"| L3
          L3 -.->|"depends on"| L2
          L2 -.->|"depends on"| L1
      `), t('كل الأسهم لجوه: الـ entities مبتعرفش الـ DB موجودة أصلاً', 'All arrows point inward: entities do not know a DB exists')),
      table(
        [t('الدايرة', 'Circle'), t('فيها إيه', 'Contains'), t('مثال', 'Example')],
        ['Entities', t('قواعد business عامة ومستقرة', 'Enterprise-wide, stable business rules'), '`Order.cancel()`, `Money.add()`'],
        ['Use Cases', t('قواعد خاصة بالتطبيق، تنسيق الـ entities، تعريف الـ ports', 'Application-specific rules, orchestration, port definitions'), '`PlaceOrder`, `OrderRepository` interface'],
        ['Interface Adapters', t('تحويل البيانات بين الـ use cases والعالم الخارجي', 'Convert data between use cases and the outside world'), '`OrdersController`, `PrismaOrderRepository`'],
        ['Frameworks & Drivers', t('الأدوات نفسها', 'The tools themselves'), 'Express, Laravel, Postgres, Stripe SDK'],
      ),
    ]),
    sec('hexagonal', t('Hexagonal: Ports & Adapters', 'Hexagonal: Ports & Adapters'), [
      p(
        "Alistair Cockburn قدّمها بشكل مختلف: التطبيق «hexagon» في النص، وحواليه **ports** (interfaces) و **adapters** (implementations). فيه نوعين: **Primary/Driving** — حاجات بتشغّل التطبيق (HTTP controller، CLI، queue consumer، test). و **Secondary/Driven** — حاجات التطبيق بيشغّلها (DB، payment gateway، email). الشكل السداسي مالوش معنى غير إن فيه جوانب كتير ممكن تركب عليها adapters.",
        "Alistair Cockburn framed it differently: the application is a \"hexagon\" in the middle, surrounded by **ports** (interfaces) and **adapters** (implementations). There are two kinds: **Primary/Driving** — things that drive the app (HTTP controller, CLI, queue consumer, tests). **Secondary/Driven** — things the app drives (DB, payment gateway, email). The hexagon shape just means many sides for adapters to plug into.",
      ),
      diagram(t(`
        flowchart LR
          HTTP["HTTP Controller"] --> IP1(["Port: PlaceOrderUseCase"])
          CLI["CLI Command"] --> IP1
          Q["Queue Consumer"] --> IP1
          subgraph Core["قلب التطبيق - Domain + Use Cases"]
            IP1
            OP1(["Port: OrderRepository"])
            OP2(["Port: PaymentGateway"])
            OP3(["Port: Notifier"])
          end
          OP1 --> PG["PostgresOrderRepository"]
          OP1 -.-> MEM["InMemoryOrderRepository للـ tests"]
          OP2 --> ST["StripePaymentGateway"]
          OP3 --> SES["SesEmailNotifier"]
      `, `
        flowchart LR
          HTTP["HTTP Controller"] --> IP1(["Port: PlaceOrderUseCase"])
          CLI["CLI Command"] --> IP1
          Q["Queue Consumer"] --> IP1
          subgraph Core["Application core - Domain + Use Cases"]
            IP1
            OP1(["Port: OrderRepository"])
            OP2(["Port: PaymentGateway"])
            OP3(["Port: Notifier"])
          end
          OP1 --> PG["PostgresOrderRepository"]
          OP1 -.-> MEM["InMemoryOrderRepository for tests"]
          OP2 --> ST["StripePaymentGateway"]
          OP3 --> SES["SesEmailNotifier"]
      `), t('Driving adapters على الشمال، driven adapters على اليمين', 'Driving adapters on the left, driven adapters on the right')),
      tip("Clean و Hexagonal و Onion كلهم نفس الفكرة بأسماء مختلفة: core مستقل + dependency inversion. متضيعش وقت في الجدال على الأسماء.", "Clean, Hexagonal and Onion are the same idea with different vocabulary: an independent core plus dependency inversion. Do not waste time arguing about names."),
    ]),
    sec('code-ts', t('التطبيق في TypeScript', 'Implementation in TypeScript'), [
      code('typescript', `
        // core/domain/order.ts — Entity (no imports from frameworks)
        export class Order {
          private constructor(
            readonly id: string,
            readonly customerId: string,
            private status: 'pending' | 'paid' | 'cancelled',
            readonly totalCents: number,
          ) {}
          static place(id: string, customerId: string, totalCents: number) {
            if (totalCents <= 0) throw new DomainError('Order total must be positive');
            return new Order(id, customerId, 'pending', totalCents);
          }
          markPaid() {
            if (this.status !== 'pending') throw new DomainError(\`Cannot pay a \${this.status} order\`);
            this.status = 'paid';
          }
          get currentStatus() { return this.status; }
        }

        // core/ports.ts — Driven ports, OWNED by the core
        export interface OrderRepository { save(order: Order): Promise<void>; }
        export interface PaymentGateway { charge(customerId: string, cents: number, idemKey: string): Promise<'ok' | 'declined'>; }
        export interface IdGenerator { next(): string; }
      `, {
        notes: [
          [1, 'مفيش ولا import من Express أو Prisma — الملف ده يتنقل لأي مشروع.', 'No Express or Prisma imports — this file is portable to any project.'],
          [9, 'Factory method بيحمي الـ invariant: مفيش order بقيمة صفر.', 'The factory method protects the invariant: no zero-value orders.'],
          [14, 'الـ state transitions متحكم فيها جوه الـ entity نفسه.', 'State transitions are controlled inside the entity itself.'],
          [21, 'الـ interfaces دي متعرّفة في الـ core، والـ infrastructure هي اللي تعتمد عليها — ده الـ inversion.', 'These interfaces are defined in the core and infrastructure depends on them — that is the inversion.'],
        ],
      }),
      code('typescript', `
        // core/use-cases/place-order.ts — Use case (driving port implementation)
        export class PlaceOrder {
          constructor(
            private readonly orders: OrderRepository,
            private readonly payments: PaymentGateway,
            private readonly ids: IdGenerator,
          ) {}

          async execute(input: { customerId: string; totalCents: number }) {
            const order = Order.place(this.ids.next(), input.customerId, input.totalCents);
            const result = await this.payments.charge(order.customerId, order.totalCents, order.id);
            if (result === 'declined') return { ok: false as const, reason: 'payment_declined' };
            order.markPaid();
            await this.orders.save(order);
            return { ok: true as const, orderId: order.id };
          }
        }

        // adapters/out/prisma-order.repository.ts — Driven adapter
        export class PrismaOrderRepository implements OrderRepository {
          constructor(private prisma: PrismaClient) {}
          async save(o: Order) {
            await this.prisma.order.upsert({
              where: { id: o.id },
              create: { id: o.id, customerId: o.customerId, status: o.currentStatus, totalCents: o.totalCents },
              update: { status: o.currentStatus },
            });
          }
        }

        // adapters/in/http.ts — Driving adapter
        router.post('/orders', async (req, res) => {
          const result = await placeOrder.execute({ customerId: req.user.id, totalCents: req.body.totalCents });
          result.ok ? res.status(201).json(result) : res.status(402).json(result);
        });
      `, {
        notes: [
          [11, 'الـ order id بيتبعت كـ idempotency key للـ payment — retry آمن.', 'The order id doubles as the payment idempotency key — safe retries.'],
          [12, 'الـ use case بيرجع result type بدل ما يرمي exception لحالة business متوقعة.', 'The use case returns a result type instead of throwing for an expected business outcome.'],
          [20, 'الـ adapter بيعمل mapping من الـ entity لـ Prisma model — الـ core ميعرفش Prisma.', 'The adapter maps entity to Prisma model — the core never sees Prisma.'],
          [32, 'الـ HTTP adapter بيترجم النتيجة لـ status codes (402 Payment Required).', 'The HTTP adapter translates results to status codes (402 Payment Required).'],
        ],
      }),
      code('typescript', `
        // test/place-order.test.ts — no DB, no Stripe, runs in milliseconds
        import { test, expect } from 'vitest';

        class InMemoryOrders implements OrderRepository {
          saved: Order[] = [];
          async save(o: Order) { this.saved.push(o); }
        }
        const decliningGateway: PaymentGateway = { charge: async () => 'declined' };

        test('declined payment does not persist an order', async () => {
          const orders = new InMemoryOrders();
          const uc = new PlaceOrder(orders, decliningGateway, { next: () => 'o-1' });
          const result = await uc.execute({ customerId: 'c-1', totalCents: 5000 });
          expect(result).toEqual({ ok: false, reason: 'payment_declined' });
          expect(orders.saved).toHaveLength(0);
        });
      `, {
        notes: [
          [4, 'Fake adapter بسيط بدل الـ DB — ده المكسب الأكبر للـ architecture دي.', 'A trivial fake adapter replaces the DB — the biggest payoff of this architecture.'],
          [8, 'تقدر تمثل أي سلوك للـ gateway (declined، timeout) بسطر واحد.', 'You can simulate any gateway behaviour (declined, timeout) in one line.'],
        ],
        output: `
          ✓ test/place-order.test.ts (1)
            ✓ declined payment does not persist an order 3ms
        `,
      }),
    ]),
    sec('code-php', t('نفس الفكرة في Laravel', 'The same in Laravel'), [
      code('php', `
        // src/Ordering/Domain/OrderRepository.php — port owned by the domain
        namespace Src\\Ordering\\Domain;

        interface OrderRepository
        {
            public function save(Order $order): void;
            public function find(OrderId $id): ?Order;
        }

        // src/Ordering/Infrastructure/EloquentOrderRepository.php — adapter
        namespace Src\\Ordering\\Infrastructure;

        final class EloquentOrderRepository implements OrderRepository
        {
            public function save(Order $order): void
            {
                OrderRecord::updateOrCreate(
                    ['id' => $order->id()->value],
                    ['status' => $order->status()->value, 'total_cents' => $order->total()->cents],
                );
            }

            public function find(OrderId $id): ?Order
            {
                $row = OrderRecord::find($id->value);
                return $row ? OrderMapper::toDomain($row) : null;
            }
        }

        // app/Providers/OrderingServiceProvider.php — wiring at the edge
        public function register(): void
        {
            $this->app->bind(OrderRepository::class, EloquentOrderRepository::class);
            $this->app->bind(PaymentGateway::class, StripePaymentGateway::class);
        }
      `, {
        notes: [
          [2, 'الـ domain في namespace منفصل خالص عن `App\\Models`.', 'The domain lives in a namespace fully separate from `App\\Models`.'],
          [17, 'الـ Eloquent model (`OrderRecord`) بقى مجرد persistence detail جوه الـ adapter.', 'The Eloquent model (`OrderRecord`) becomes a persistence detail inside the adapter.'],
          [26, 'Mapper بيحول الـ row لـ domain object نضيف.', 'A mapper converts the row into a clean domain object.'],
          [33, 'الـ Service Container بيربط الـ port بالـ adapter — ده الـ composition root.', 'The service container binds the port to the adapter — this is the composition root.'],
        ],
      }),
      tip("في Laravel، مش لازم تتخلى عن Eloquent كله. ممكن تطبق hexagonal على bounded context واحد معقد (billing مثلاً) وتسيب الباقي MVC عادي.", "In Laravel you need not abandon Eloquent everywhere. Apply hexagonal to one complex bounded context (e.g. billing) and keep the rest plain MVC."),
    ]),
    sec('when', t('إمتى تستخدمها وإمتى لأ', 'When to use it and when not'), [
      table(
        [t('استخدمها لما', 'Use when'), t('تجنبها لما', 'Avoid when')],
        [t('الـ business rules معقدة وبتتغير كتير', 'Business rules are complex and change often'), t('التطبيق CRUD فوق database', 'The app is CRUD over a database')],
        [t('التطبيق هيعيش سنين وهيغير infrastructure', 'The app will live for years and swap infrastructure'), t('prototype أو MVP هيتغير كله بعد شهرين', 'A prototype or MVP that will be rewritten in two months')],
        [t('محتاج entry points كتير (HTTP، gRPC، queues، CLI)', 'You need many entry points (HTTP, gRPC, queues, CLI)'), t('الفريق مش متفق على الـ conventions وهيكتب mappers من غير فايدة', 'The team lacks shared conventions and will write pointless mappers')],
      ),
      mistake("تعمل interface لكل class «احتياطي» حتى لو ليها implementation واحدة ومش هتتغير ومش محتاج تعمل لها fake. ده indirection من غير فايدة.", "Creating an interface for every class \"just in case\", even with a single implementation you never fake or swap. That is indirection without benefit."),
      mistake("الـ domain entity بتعمل import لـ `Illuminate\\Support\\Facades\\DB` أو لـ `PrismaClient`. كده الـ dependency rule اتكسرت.", "Domain entities importing `Illuminate\\Support\\Facades\\DB` or `PrismaClient`. The dependency rule is broken."),
      mistake("الـ use case بيرجع Eloquent model أو Prisma type للـ controller — الـ infrastructure بتسرب للـ presentation.", "Use cases returning Eloquent models or Prisma types to controllers — infrastructure leaks into presentation."),
      best("اعمل ports بس للحاجات اللي **خارج** التطبيق (DB، APIs خارجية، الوقت، random IDs). دي اللي محتاج تعملها fake في الـ tests.", "Create ports only for things **outside** the app (DB, external APIs, clock, random IDs). These are what you need to fake in tests."),
      best("افرض الـ dependency rule بأداة (dependency-cruiser في Node، Deptrac أو Pest arch في PHP).", "Enforce the dependency rule with a tool (dependency-cruiser in Node, Deptrac or Pest arch in PHP)."),
    ]),
  ],
  quiz: [
    {
      q: t('في Clean Architecture، مين بيعرّف الـ `OrderRepository` interface؟', 'In Clean Architecture, who defines the `OrderRepository` interface?'),
      options: [t('الـ infrastructure layer', 'The infrastructure layer'), t('الـ core (use cases/domain)', 'The core (use cases/domain)'), t('الـ ORM', 'The ORM'), t('الـ controller', 'The controller')],
      answer: 1,
      explanation: t('الـ core بيعرّف اللي محتاجه، والـ infrastructure بتنفذه — كده الاعتماد بيشاور لجوه.', 'The core defines what it needs and infrastructure implements it — dependencies point inward.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي واحد ده driving (primary) adapter؟', 'Which of these is a driving (primary) adapter?'),
      options: [t('StripePaymentGateway', 'StripePaymentGateway'), t('PostgresOrderRepository', 'PostgresOrderRepository'), t('Queue consumer بيستقبل messages ويشغل use case', 'A queue consumer that receives messages and runs a use case'), t('SES email sender', 'SES email sender')],
      answer: 2,
      explanation: t('الـ driving adapter هو اللي بيبدأ التفاعل مع التطبيق؛ الباقيين التطبيق هو اللي بيناديهم (driven).', 'A driving adapter initiates interaction with the app; the others are called by the app (driven).'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه أكبر مكسب عملي فوري من الـ hexagonal architecture؟', 'What is the biggest immediate practical win of hexagonal architecture?'),
      options: [t('الـ requests أسرع', 'Faster requests'), t('تختبر الـ business logic بسرعة من غير infrastructure حقيقية', 'Fast testing of business logic without real infrastructure'), t('كود أقل', 'Less code'), t('مش محتاج database', 'No database needed')],
      answer: 1,
      explanation: t('الـ ports بتخليك تحط fakes في الـ tests، فتختبر القواعد في milliseconds. هي فعلاً بتزود الكود شوية.', 'Ports let you plug fakes into tests so rules run in milliseconds. It actually adds some code.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('حوّل خدمة لـ ports & adapters', 'Convert a service to ports and adapters'),
      difficulty: 'advanced',
      requirements: [
        t('عندك `SubscriptionService.renew()` بتستخدم `new Date()` و `prisma` و `stripe` مباشرة', '`SubscriptionService.renew()` uses `new Date()`, `prisma` and `stripe` directly'),
        t('عرّف ports: `Clock`، `SubscriptionRepository`، `Billing`', 'Define ports `Clock`, `SubscriptionRepository`, `Billing`'),
        t('اكتب test بيثبت إن الـ subscription اللي انتهت من أكتر من 30 يوم مبتتجددش', 'Write a test proving subscriptions expired over 30 days ago are not renewed'),
      ],
      hints: [t('الوقت dependency خارجية — اعمله port', 'Time is an external dependency — make it a port')],
      expected: t('Test بيعدي من غير DB ولا شبكة، وبيتحكم في الوقت.', 'A test that passes without DB or network and controls time.'),
      solution: {
        lang: 'typescript',
        code: `export interface Clock { now(): Date; }
export interface SubscriptionRepository { find(id: string): Promise<Subscription | null>; save(s: Subscription): Promise<void>; }
export interface Billing { charge(customerId: string, cents: number, key: string): Promise<boolean>; }

const DAY = 86_400_000;

export class RenewSubscription {
  constructor(private subs: SubscriptionRepository, private billing: Billing, private clock: Clock) {}
  async execute(id: string) {
    const sub = await this.subs.find(id);
    if (!sub) return 'not_found';
    const expiredFor = this.clock.now().getTime() - sub.expiresAt.getTime();
    if (expiredFor > 30 * DAY) return 'too_late';
    const paid = await this.billing.charge(sub.customerId, sub.priceCents, \`renew-\${sub.id}-\${sub.expiresAt.toISOString()}\`);
    if (!paid) return 'payment_failed';
    sub.expiresAt = new Date(Math.max(sub.expiresAt.getTime(), this.clock.now().getTime()) + 30 * DAY);
    await this.subs.save(sub);
    return 'renewed';
  }
}

test('does not renew after 30 days', async () => {
  const sub = { id: 's1', customerId: 'c1', priceCents: 999, expiresAt: new Date('2026-01-01') };
  const repo = { find: async () => sub, save: async () => {} };
  const billing = { charge: vi.fn(async () => true) };
  const clock = { now: () => new Date('2026-02-15') };
  expect(await new RenewSubscription(repo, billing, clock).execute('s1')).toBe('too_late');
  expect(billing.charge).not.toHaveBeenCalled();
});`,
      },
      explanation: t('الـ Clock port بيخلي الـ test deterministic. الـ idempotency key مبني على فترة التجديد فالـ retry مش هيشحن مرتين.', 'The Clock port makes the test deterministic. The idempotency key is derived from the renewal period so retries never double-charge.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ Dependency Rule في Clean Architecture وإزاي بتطبقها عملياً.', 'Explain the Dependency Rule in Clean Architecture and how you apply it in practice.'),
      a: t("الـ source code dependencies بتشاور لجوه بس: entities ← use cases ← adapters ← frameworks. عملياً: الـ use case بيعرّف interface (port) لكل حاجة خارجية، الـ adapter في الـ infrastructure بينفذه، والـ wiring بيحصل في composition root (Laravel service provider أو main.ts). وبفرضها بـ dependency-cruiser/Deptrac في CI.", "Source dependencies point inward only: entities ← use cases ← adapters ← frameworks. In practice the use case declares an interface (port) for every external need, an infrastructure adapter implements it, and wiring happens in a composition root (Laravel service provider or main.ts). I enforce it with dependency-cruiser/Deptrac in CI."),
      level: 'mid',
      kind: 'concept',
      followUps: [t('الـ transactions مين يتحكم فيها لو الـ use case مبيعرفش الـ DB؟', 'Who controls transactions if the use case does not know the DB?')],
      mistakes: [t('الخلط بين الـ layered (اعتماد لتحت) والـ clean (اعتماد لجوه)', 'Confusing layered (downward) with clean (inward) dependencies')],
    },
    {
      q: t('فريقك عايز يطبق Clean Architecture على admin panel CRUD. رأيك؟', 'Your team wants Clean Architecture for a CRUD admin panel. Your opinion?'),
      a: t("غالباً overkill: مفيش business rules تستاهل الحماية، فهتكتب entities و mappers و repositories بتنقل نفس الحقول. أقترح MVC بسيط (Laravel resources أو Filament) وأحتفظ بالـ clean architecture للـ contexts اللي فيها logic حقيقي. الـ architecture لازم تتناسب مع التعقيد.", "Likely overkill: there are no business rules worth protecting, so you would write entities, mappers and repositories that shuttle identical fields. I would use plain MVC (Laravel resources or Filament) and reserve clean architecture for contexts with real logic. Architecture should match complexity."),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['backend-arch-layered-mvc', 'backend-arch-repository-di', 'backend-arch-ddd', 'testing', 'se-principles'],
  realWorld: [
    t('Netflix نشرت إزاي استخدمت hexagonal architecture عشان تبدل مصادر البيانات من غير ما تلمس الـ business logic.', 'Netflix described using hexagonal architecture to swap data sources without touching business logic.'),
    t('أنظمة الـ fintech والـ insurance بتستخدمها عشان قواعد الـ pricing والـ risk تتختبر بآلاف الـ unit tests السريعة.', 'Fintech and insurance systems use it so pricing and risk rules are covered by thousands of fast unit tests.'),
  ],
};

export default lesson;
