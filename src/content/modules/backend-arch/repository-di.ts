import { t, p, h, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'backend-arch-repository-di',
  title: t('الـ Repository Pattern والـ Dependency Injection', 'The Repository Pattern and Dependency Injection'),
  summary: t(
    'إزاي تعزل الـ data access ورا interface، وإزاي الـ DI container بيوصّل الـ implementation الصح من غير ما الكود يعمل `new` بنفسه.',
    'How to hide data access behind an interface, and how a DI container wires the right implementation without code calling `new` itself.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  prerequisites: ['backend-arch-layered-mvc', 'php-oop'],
  objectives: [
    t('تفهم الـ Repository بيحل مشكلة إيه وإمتى يبقى مجرد طبقة زيادة', 'Understand what problem a Repository solves and when it is just an extra layer'),
    t('تفرق بين Dependency Injection و Dependency Inversion و Service Locator', 'Distinguish Dependency Injection, Dependency Inversion and Service Locator'),
    t('تربط interface بـ implementation في Laravel container و NestJS/Node', 'Bind an interface to an implementation in the Laravel container and in NestJS/Node'),
    t('تكتب unit test بـ in-memory repository بدل الـ database', 'Write a unit test with an in-memory repository instead of the database'),
  ],
  sections: [
    sec('what', t('الـ Repository: collection في الذاكرة… ظاهرياً', 'Repository: an in-memory collection… seemingly'), [
      p(
        "بص، الـ Repository بيقدّم للـ domain واجهة شبه الـ collection: `findById`، `save`، `findActiveByCustomer`. الـ service مش عارف ولا عايز يعرف الداتا جاية من PostgreSQL ولا MongoDB ولا HTTP API ولا Array في الذاكرة. زي الكاشير في البنك: بتقوله \"عايز رصيد الحساب ده\" ومبتسألوش الخزنة في أنهي دور.",
        "A Repository gives the domain a collection-like interface: `findById`, `save`, `findActiveByCustomer`. The service neither knows nor cares whether data comes from PostgreSQL, MongoDB, an HTTP API or an in-memory array. Like a bank teller: you ask for an account balance without asking which floor the vault is on.",
      ),
      diagram(`
        flowchart LR
          S["OrderService"] -->|"depends on"| I["OrderRepository interface"]
          P["PrismaOrderRepository"] -.->|implements| I
          E["EloquentOrderRepository"] -.->|implements| I
          M["InMemoryOrderRepository - tests"] -.->|implements| I
          P --> DB[("PostgreSQL")]
          E --> DB
      `),
      p(
        "المهم هنا إن الـ interface بيتعرّف **بلغة الـ domain** مش بلغة الـ SQL. `findOverdueInvoices(today)` أحسن بكتير من `findWhere(['status' => 'open', 'due_at <' => ...])`، لأن الأولى بتوصف نية business والتانية بتسرّب الـ query للـ service.",
        "The key point is that the interface is defined **in domain language, not SQL language**. `findOverdueInvoices(today)` is far better than `findWhere(['status' => 'open', 'due_at <' => ...])`: the former expresses business intent, the latter leaks the query into the service.",
      ),
    ]),
    sec('di', t('الـ Dependency Injection والـ Inversion', 'Dependency Injection and Inversion'), [
      p(
        "الـ **Dependency Injection** معناها إن الـ class ما بيعملش `new` للحاجات اللي محتاجها؛ حد تاني بيديهاله (غالباً في الـ constructor). الـ **Dependency Inversion** (حرف D في SOLID) معناها إن الـ high-level code يعتمد على abstraction، والـ low-level code هو اللي يطبّقها. الـ DI هي الأداة، والـ DIP هو المبدأ. والـ **DI container** مجرد مصنع ذكي بيبني شجرة الـ objects أوتوماتيك.",
        "**Dependency Injection** means a class does not `new` its collaborators; something else hands them over (usually via the constructor). **Dependency Inversion** (the D in SOLID) means high-level code depends on an abstraction that low-level code implements. DI is the technique, DIP is the principle. A **DI container** is just a smart factory that builds the object graph automatically.",
      ),
      code('typescript', `
        // بدون DI: مربوط بـ Postgres ومش قابل للاختبار
        class OrderServiceBad {
          private repo = new PgOrderRepository(new Pool());
        }

        // مع DI: بيعتمد على interface
        interface OrderRepository {
          findById(id: string): Promise<Order | null>;
          save(order: Order): Promise<void>;
        }

        class OrderService {
          constructor(private readonly orders: OrderRepository, private readonly clock: () => Date) {}

          async cancel(id: string) {
            const order = await this.orders.findById(id);
            if (!order) throw new Error('ORDER_NOT_FOUND');
            order.cancel(this.clock());
            await this.orders.save(order);
          }
        }

        // Composition root: المكان الوحيد اللي بيعرف الـ implementations
        const service = new OrderService(new PgOrderRepository(pool), () => new Date());
      `, {
        notes: [
          [3, 'الـ `new` جوه الـ class بيقفل الاختيار ويخلي الـ test محتاج database حقيقية.', 'Calling `new` inside the class locks the choice and forces tests to need a real database.'],
          ['13', 'حتى الوقت بيتحقن كـ dependency عشان الـ tests تبقى deterministic.', 'Even time is injected so tests are deterministic.'],
          ['23', 'الـ composition root في `main.ts` أو الـ container هو اللي يربط كل حاجة.', 'The composition root in `main.ts` or the container wires everything.'],
        ],
      }),
      table(
        [t('المفهوم', 'Concept'), t('يعني إيه', 'Meaning'), t('مثال', 'Example')],
        ['Dependency Injection', t('الـ dependencies بتتسلم من بره', 'Dependencies are passed in from outside'), 'constructor(private repo: OrderRepository)'],
        ['Dependency Inversion', t('الاعتماد على abstraction مش تفاصيل', 'Depend on abstractions, not details'), t('الـ service يعرف الـ interface بس', 'The service knows only the interface')],
        ['IoC Container', t('أداة بتبني الـ graph أوتوماتيك', 'A tool that builds the graph automatically'), 'Laravel app(), NestJS @Injectable, tsyringe'],
        ['Service Locator', t('الـ class بيطلب dependency من registry عام — anti-pattern غالباً', 'The class pulls from a global registry — usually an anti-pattern'), "app(OrderRepository::class) inside a method"],
      ),
      warn(
        "الـ Service Locator (زي إنك تنادي `app(Foo::class)` أو `resolve()` جوه الـ method) بيخبّي الـ dependencies: من الـ constructor مش هتعرف الـ class محتاج إيه، والـ test لازم يجهز container كامل. استخدم constructor injection.",
        "A Service Locator (calling `app(Foo::class)` or `resolve()` inside a method) hides dependencies: the constructor no longer tells you what the class needs, and tests must set up a whole container. Prefer constructor injection.",
      ),
    ]),
    sec('laravel', t('في Laravel: الـ Service Container', 'In Laravel: the service container'), [
      p(
        "Laravel container بيعمل **auto-wiring**: لو الـ constructor طالب class حقيقي، بيبنيه لوحده بالـ reflection. لكن لو طالب interface، لازم تقوله تربطه بإيه في Service Provider.",
        "Laravel's container performs **auto-wiring**: if a constructor asks for a concrete class it builds it via reflection. If it asks for an interface, you must tell it which implementation to bind in a service provider.",
      ),
      code('php', `
        namespace App\\Domain\\Orders;

        interface OrderRepository
        {
            public function find(int $id): ?Order;
            public function save(Order $order): void;
            /** @return Order[] */
            public function unpaidOlderThan(\\DateTimeImmutable $cutoff): array;
        }

        // app/Infrastructure/EloquentOrderRepository.php
        final class EloquentOrderRepository implements OrderRepository
        {
            public function find(int $id): ?Order
            {
                return Order::query()->with('items')->find($id);
            }

            public function save(Order $order): void
            {
                $order->push();
            }

            public function unpaidOlderThan(\\DateTimeImmutable $cutoff): array
            {
                return Order::query()
                    ->where('status', 'pending_payment')
                    ->where('created_at', '<', $cutoff)
                    ->get()->all();
            }
        }

        // app/Providers/AppServiceProvider.php
        public function register(): void
        {
            $this->app->bind(OrderRepository::class, EloquentOrderRepository::class);
            // singleton لو الـ object stateless ومكلف في البناء
            $this->app->singleton(PaymentGateway::class, fn () => new StripeGateway(config('services.stripe.secret')));
        }

        // أي controller أو job بياخده في الـ constructor
        final class CancelStaleOrders
        {
            public function __construct(private OrderRepository $orders) {}
        }
      `, {
        notes: [
          ['8', 'الـ method اسمها بلغة الـ business، مش `where` عام.', 'The method is named in business language, not a generic `where`.'],
          ['37', '`bind` بيعمل instance جديد كل مرة، `singleton` بيعمل واحد طول الـ request/worker.', '`bind` builds a new instance each time; `singleton` builds one for the request/worker lifetime.'],
          ['39', 'خلي بالك: في Octane أو queue worker الـ singleton بيعيش بين requests — متخزنش فيه state خاص بـ user.', 'Careful: under Octane or a queue worker a singleton survives across requests — never store per-user state in it.'],
        ],
      }),
      tip(
        "في Laravel، كتير من الفرق بتكتفي بـ Eloquent جوه Action classes من غير repository لأن Eloquent نفسه Active Record. الـ repository يستاهل لما يبقى عندك queries domain معقدة، أو أكتر من مصدر داتا، أو عايز domain مستقل زي في [[backend-arch-clean-hexagonal]].",
        "In Laravel many teams use Eloquent directly inside Action classes with no repository, since Eloquent is already Active Record. A repository earns its place when you have complex domain queries, multiple data sources, or want an independent domain as in [[backend-arch-clean-hexagonal]].",
      ),
    ]),
    sec('nest', t('في Node.js و NestJS', 'In Node.js and NestJS'), [
      p(
        "TypeScript interfaces بتختفي وقت الـ runtime، فمينفعش تستخدمها كـ token. في NestJS بنستخدم **injection token** (string أو Symbol) أو abstract class.",
        "TypeScript interfaces vanish at runtime, so they cannot be used as tokens. In NestJS we use an **injection token** (string or Symbol) or an abstract class.",
      ),
      code('typescript', `
        export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');

        @Injectable()
        export class CancelOrderHandler {
          constructor(@Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository) {}
        }

        @Module({
          providers: [
            CancelOrderHandler,
            { provide: ORDER_REPOSITORY, useClass: PrismaOrderRepository },
          ],
        })
        export class OrdersModule {}

        // في الـ test
        const moduleRef = await Test.createTestingModule({
          providers: [CancelOrderHandler, { provide: ORDER_REPOSITORY, useValue: new InMemoryOrderRepository() }],
        }).compile();
      `, {
        notes: [
          [1, 'الـ Symbol هو المفتاح اللي الـ container بيدور بيه لأن الـ interface مش موجود في الـ JS الناتج.', 'The Symbol is the key the container looks up since the interface does not exist in emitted JS.'],
          [11, '`useClass` في الإنتاج…', '`useClass` in production…'],
          [18, '…و`useValue` بـ fake في الـ test، من غير ما نلمس الـ handler.', '…and `useValue` with a fake in tests, without touching the handler.'],
        ],
      }),
      h('In-memory repository للاختبار', 'An in-memory repository for testing'),
      code('typescript', `
        export class InMemoryOrderRepository implements OrderRepository {
          private rows = new Map<string, Order>();
          async findById(id: string) { return this.rows.get(id) ?? null; }
          async save(order: Order) { this.rows.set(order.id, structuredClone(order)); }
        }

        it('cancels a pending order', async () => {
          const repo = new InMemoryOrderRepository();
          await repo.save(Order.pending('o1'));
          await new OrderService(repo, () => new Date('2026-01-01')).cancel('o1');
          expect((await repo.findById('o1'))?.status).toBe('cancelled');
        });
      `, { output: '✓ cancels a pending order (2 ms)' }),
    ]),
    sec('when', t('إمتى تستخدمه وإمتى لأ', 'When to use it and when not to'), [
      table(
        [t('الموقف', 'Situation'), t('Repository؟', 'Repository?'), t('ليه', 'Why')],
        [t('CRUD بسيط في Laravel', 'Simple CRUD in Laravel'), t('غالباً لأ', 'Usually no'), t('Eloquent كفاية، والـ repository هيبقى pass-through', 'Eloquent is enough; a repository would be a pass-through')],
        [t('Domain معقد بقواعد كتير', 'Complex domain with many rules'), t('أيوه', 'Yes'), t('بيفصل الـ rules عن الـ persistence ويخلي الـ tests سريعة', 'Separates rules from persistence and keeps tests fast')],
        [t('الداتا من أكتر من مصدر (DB + API خارجي)', 'Data from several sources (DB + external API)'), t('أيوه', 'Yes'), t('الـ repository بيخبي التجميع', 'The repository hides the aggregation')],
        [t('تقارير وقراءات معقدة', 'Complex reports and reads'), t('Query service منفصل', 'A separate query service'), t('الـ repository للـ aggregates، والقراءات ليها read model — شوف [[backend-arch-cqrs]]', 'Repositories serve aggregates; reads get a read model — see [[backend-arch-cqrs]]')],
      ),
      mistake(
        "Generic repository فيه `findWhere(array $criteria)` و `paginate()` و `with()`… ده مجرد ORM تاني فوق الـ ORM، بيسرّب تفاصيل الـ query للـ service ومبيكسبكش أي عزل.",
        "A generic repository exposing `findWhere(array $criteria)`, `paginate()` and `with()` is just another ORM on top of the ORM: it leaks query details into the service and buys no isolation.",
      ),
      mistake(
        "إن الـ repository يعمل commit للـ transaction جوه `save()`. الـ transaction ملك الـ use case اللي ممكن يحفظ أكتر من aggregate؛ استخدم Unit of Work أو `DB::transaction` في الـ application layer.",
        "Committing a transaction inside `save()`. The transaction belongs to the use case, which may save several aggregates; use a Unit of Work or `DB::transaction` in the application layer.",
      ),
      best(
        "repository واحد لكل aggregate root (مش لكل table)، methods بأسماء business، والـ binding في مكان واحد (Service Provider أو Module). اختبر الـ use cases بـ in-memory fake، واختبر الـ implementation الحقيقي بـ integration test على DB حقيقية.",
        "One repository per aggregate root (not per table), business-named methods, and binding in one place (service provider or module). Test use cases with an in-memory fake and test the real implementation with an integration test against a real DB.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الفرق بين Dependency Injection و Dependency Inversion؟', 'What is the difference between Dependency Injection and Dependency Inversion?'),
      options: [
        t('مفيش فرق', 'There is none'),
        t('الـ DI تقنية تسليم الـ dependencies من بره، والـ DIP مبدأ إن الكود يعتمد على abstractions', 'DI is the technique of supplying dependencies from outside; DIP is the principle of depending on abstractions'),
        t('الـ DIP خاص بـ PHP بس', 'DIP is PHP-only'),
        t('الـ DI لازم container', 'DI requires a container'),
      ],
      answer: 1,
      explanation: t('ممكن تعمل DI يدوي من غير container، وممكن تحقن concrete class من غير DIP.', 'You can do DI manually without a container, and inject a concrete class without applying DIP.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه NestJS محتاج injection token لما الـ dependency يبقى TypeScript interface؟', 'Why does NestJS need an injection token when the dependency is a TypeScript interface?'),
      options: [t('عشان الأداء', 'For performance'), t('لأن الـ interfaces بتتمسح في الـ compile ومش موجودة runtime', 'Because interfaces are erased at compile time and do not exist at runtime'), t('لأن Symbol أسرع', 'Because Symbols are faster'), t('مش محتاج', 'It does not')],
      answer: 1,
      explanation: t('الـ container بيشتغل runtime ومحتاج قيمة حقيقية يدور بيها.', 'The container works at runtime and needs a real value to look up.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي واحدة علامة إن الـ repository بقى طبقة بلا قيمة؟', 'Which is a sign a repository adds no value?'),
      options: [t('فيه methods بأسماء business', 'It has business-named methods'), t('كل method فيه سطر واحد بينادي Eloquent بنفس الـ parameters', 'Every method is a one-line pass-through to Eloquent with the same parameters'), t('ليه in-memory fake', 'It has an in-memory fake'), t('بيرجع domain objects', 'It returns domain objects')],
      answer: 1,
      explanation: t('الـ pass-through بيضيف indirection من غير عزل حقيقي.', 'A pass-through adds indirection without real isolation.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('حوّل service مربوط بـ Prisma لـ repository قابل للاختبار', 'Turn a Prisma-coupled service into a testable repository'),
      difficulty: 'intermediate',
      requirements: [
        t('عندك `SubscriptionService.renewDue()` بينادي `prisma.subscription.findMany` مباشرة', '`SubscriptionService.renewDue()` calls `prisma.subscription.findMany` directly'),
        t('اعمل interface `SubscriptionRepository` بـ method `dueForRenewal(now)` و `save`', 'Create a `SubscriptionRepository` interface with `dueForRenewal(now)` and `save`'),
        t('اكتب Prisma implementation و in-memory implementation و test', 'Write a Prisma implementation, an in-memory one, and a test'),
      ],
      hints: [t('الـ `now` يتحقن عشان الـ test', 'Inject `now` for testability')],
      solution: {
        lang: 'typescript',
        code: `export interface SubscriptionRepository {
  dueForRenewal(now: Date): Promise<Subscription[]>;
  save(s: Subscription): Promise<void>;
}

export class PrismaSubscriptionRepository implements SubscriptionRepository {
  constructor(private db: PrismaClient) {}
  async dueForRenewal(now: Date) {
    const rows = await this.db.subscription.findMany({ where: { status: 'active', renewsAt: { lte: now } } });
    return rows.map(Subscription.fromRow);
  }
  async save(s: Subscription) {
    await this.db.subscription.update({ where: { id: s.id }, data: s.toRow() });
  }
}

export class InMemorySubscriptionRepository implements SubscriptionRepository {
  constructor(public items: Subscription[] = []) {}
  async dueForRenewal(now: Date) { return this.items.filter(s => s.status === 'active' && s.renewsAt <= now); }
  async save(s: Subscription) { this.items = this.items.map(x => (x.id === s.id ? s : x)); }
}

export class SubscriptionService {
  constructor(private repo: SubscriptionRepository, private now: () => Date) {}
  async renewDue() {
    for (const s of await this.repo.dueForRenewal(this.now())) {
      s.renew();
      await this.repo.save(s);
    }
  }
}`,
      },
      explanation: t('الـ service بقى بيتكلم لغة الـ business، والـ test بيشتغل في ميلي ثانية من غير database.', 'The service now speaks business language and the test runs in milliseconds without a database.'),
    },
  ],
  interview: [
    {
      q: t('هل لازم تستخدم Repository pattern مع Eloquent أو Prisma؟', 'Must you use the Repository pattern with Eloquent or Prisma?'),
      a: t("لأ. الـ ORM نفسه abstraction فوق الـ SQL. الـ repository يستاهل لما تبقى عايز domain مستقل عن الـ persistence، أو queries بلغة business متجمعة في مكان واحد، أو مصادر داتا متعددة، أو tests سريعة للـ use cases. في CRUD بسيط هيبقى boilerplate.", "No. The ORM is already an abstraction over SQL. A repository earns its place when you want a persistence-independent domain, business-named queries in one place, multiple data sources, or fast use-case tests. For simple CRUD it is boilerplate."),
      level: 'mid',
      kind: 'concept',
      followUps: [t('الـ repository يرجّع Eloquent model ولا domain object؟', 'Should a repository return an Eloquent model or a domain object?')],
    },
    {
      q: t('إيه مشكلة الـ singleton في الـ container مع Laravel Octane؟', 'What is the problem with container singletons under Laravel Octane?'),
      a: t("Octane بيخلي الـ app في الذاكرة بين الـ requests، فالـ singleton اللي فيه state (زي الـ current user أو الـ tenant) هيتسرب من request للتاني. الحل: خلي الـ singletons stateless، أو استخدم `scoped` اللي بيتعمل reset كل request.", "Octane keeps the application in memory across requests, so a singleton holding state (current user, tenant) leaks between requests. Fix: keep singletons stateless or use `scoped` bindings, which reset per request."),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['backend-arch-clean-hexagonal', 'backend-arch-ddd', 'backend-arch-cqrs', 'patterns', 'testing', 'nestjs'],
  realWorld: [
    t('أنظمة البنوك والتأمين بتستخدم repositories عشان الـ domain rules تتختبر بآلاف الـ unit tests من غير DB.', 'Banking and insurance systems use repositories so domain rules are covered by thousands of DB-free unit tests.'),
    t('NestJS و Laravel و Spring كلهم مبنيين على IoC container بيعمل constructor injection.', 'NestJS, Laravel and Spring are all built on an IoC container doing constructor injection.'),
  ],
};

export default lesson;
