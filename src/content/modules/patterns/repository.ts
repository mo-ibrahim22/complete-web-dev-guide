import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-repository',
  title: t('الـ Repository Pattern', 'The Repository Pattern'),
  summary: t(
    'طبقة بتخلي الـ domain يتعامل مع البيانات كأنها collection في الذاكرة، وتخبي SQL و ORM ورا interface — إمتى بتفيد بجد، وإمتى بتبقى wrapper فاضي فوق Eloquent.',
    'A layer that lets the domain treat data like an in-memory collection, hiding SQL and the ORM behind an interface — when it truly helps, and when it is an empty wrapper over Eloquent.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('Architectural Patterns', 'Architectural Patterns'),
  prerequisites: ['patterns-adapter-facade', 'db-basics'],
  objectives: [
    t('تفهم الـ Repository كـ collection-like abstraction فوق الـ persistence', 'Understand Repository as a collection-like abstraction over persistence'),
    t('تكتب repository interface + implementation بـ Prisma/TypeORM و Eloquent', 'Write a repository interface + implementation with Prisma/TypeORM and Eloquent'),
    t('تستخدم in-memory repository في الـ unit tests', 'Use an in-memory repository in unit tests'),
    t('تقيّم الـ trade-offs: Active Record ضد Repository، و leaky abstractions', 'Evaluate trade-offs: Active Record vs Repository, and leaky abstractions'),
  ],
  sections: [
    sec('problem', t('المشكلة: الـ SQL متشتت في كل حتة', 'The problem: SQL scattered everywhere'), [
      p(
        'في مشاريع كتير هتلاقي `prisma.order.findMany({ where: { status: "paid", merchantId } })` مكتوبة في 6 controllers و 3 services و cron job. لما تقرر إن "الطلبات المدفوعة" معناها كمان `refundedAt: null`، لازم تدور على كل الأماكن. وكمان الـ business logic بقى مربوط بالـ ORM، فـ unit test بسيط محتاج database حقيقية.',
        'In many projects you will find `prisma.order.findMany({ where: { status: "paid", merchantId } })` written in six controllers, three services and a cron job. When you decide "paid orders" also means `refundedAt: null`, you have to hunt down every place. And business logic is now tied to the ORM, so a simple unit test needs a real database.',
      ),
      p(
        'الـ **Repository** (من كتاب Martin Fowler و DDD) بيقول: الـ domain يشوف البيانات كأنها **collection**: `orders.findById(id)`، `orders.save(order)`، `orders.paidFor(merchantId)`. إزاي ده بيتخزن (Postgres، Mongo، API، memory) مش شغله. الـ Repository هو **Adapter** بين الـ domain والـ persistence.',
        'The **Repository** (from Martin Fowler and DDD) says: the domain sees data as a **collection**: `orders.findById(id)`, `orders.save(order)`, `orders.paidFor(merchantId)`. How it is stored (Postgres, Mongo, an API, memory) is not its concern. The Repository is an **Adapter** between domain and persistence.',
      ),
      diagram(`
        classDiagram
          class OrderService {
            -orders: OrderRepository
            +refund(orderId: string) void
          }
          class OrderRepository {
            <<interface>>
            +findById(id: string) Order
            +paidFor(merchantId: string, page: Page) Order[]
            +save(order: Order) void
          }
          class PrismaOrderRepository {
            -prisma: PrismaClient
            +findById(id) Order
            +paidFor(merchantId, page) Order[]
            +save(order) void
          }
          class InMemoryOrderRepository {
            -rows: Map~string, Order~
            +findById(id) Order
            +paidFor(merchantId, page) Order[]
            +save(order) void
          }
          class Order {
            +id: string
            +status: OrderStatus
            +refund() void
          }
          OrderService --> OrderRepository
          OrderRepository <|.. PrismaOrderRepository
          OrderRepository <|.. InMemoryOrderRepository
          OrderRepository ..> Order : returns
      `, t('الـ service بيعتمد على الـ interface (Dependency Inversion)؛ الـ Prisma implementation للإنتاج والـ in-memory للـ tests.', 'The service depends on the interface (Dependency Inversion); the Prisma implementation for production, the in-memory one for tests.')),
    ]),
    sec('ts', t('Repository في TypeScript (Prisma)', 'A repository in TypeScript (Prisma)'), [
      code('typescript', `
        // domain/order.ts — no ORM imports here
        export type OrderStatus = 'pending' | 'paid' | 'refunded';
        export class Order {
          constructor(
            readonly id: string,
            readonly merchantId: string,
            readonly totalMinor: number,
            private _status: OrderStatus,
            private _refundedAt: Date | null = null,
          ) {}
          get status() { return this._status; }
          get refundedAt() { return this._refundedAt; }
          refund(now = new Date()) {
            if (this._status !== 'paid') throw new Error('Only paid orders can be refunded');
            this._status = 'refunded';
            this._refundedAt = now;
          }
        }

        // domain/order-repository.ts
        export interface Page { limit: number; cursor?: string }
        export interface OrderRepository {
          findById(id: string): Promise<Order | null>;
          paidFor(merchantId: string, page: Page): Promise<Order[]>;
          save(order: Order): Promise<void>;
        }
      `, {
        notes: [
          [1, 'الـ domain مش بيعمل import لـ Prisma خالص — ده الهدف.', 'The domain never imports Prisma — that is the goal.'],
          [13, 'الـ business rule عايش في الـ entity، مش في الـ repository.', 'The business rule lives in the entity, not in the repository.'],
          [24, 'اسم الـ method بلغة الـ business (`paidFor`) مش `findWhere(status, merchantId)`.', 'Method names use business language (`paidFor`), not `findWhere(status, merchantId)`.'],
        ],
      }),
      code('typescript', `
        // infrastructure/prisma-order-repository.ts
        import { PrismaClient, Order as OrderRow } from '@prisma/client';
        import { Order, OrderRepository, Page } from '../domain';

        export class PrismaOrderRepository implements OrderRepository {
          constructor(private prisma: PrismaClient) {}

          async findById(id: string) {
            const row = await this.prisma.order.findUnique({ where: { id } });
            return row ? this.toDomain(row) : null;
          }

          async paidFor(merchantId: string, { limit, cursor }: Page) {
            const rows = await this.prisma.order.findMany({
              where: { merchantId, status: 'paid', refundedAt: null },
              orderBy: { id: 'asc' },
              take: limit,
              ...(cursor && { cursor: { id: cursor }, skip: 1 }),
            });
            return rows.map((r) => this.toDomain(r));
          }

          async save(order: Order) {
            await this.prisma.order.upsert({
              where: { id: order.id },
              create: { id: order.id, merchantId: order.merchantId, totalMinor: order.totalMinor,
                        status: order.status, refundedAt: order.refundedAt },
              update: { status: order.status, refundedAt: order.refundedAt },
            });
          }

          private toDomain(r: OrderRow) {
            return new Order(r.id, r.merchantId, r.totalMinor, r.status as Order['status'], r.refundedAt);
          }
        }

        // application/order-service.ts
        export class OrderService {
          constructor(private orders: OrderRepository, private gateway: PaymentGateway) {}
          async refund(orderId: string) {
            const order = await this.orders.findById(orderId);
            if (!order) throw new NotFoundError('order', orderId);
            order.refund();
            await this.gateway.refund(order.id, order.totalMinor);
            await this.orders.save(order);
          }
        }
      `, {
        notes: [
          [16, 'تعريف "مدفوع" موجود في مكان واحد. تغييره = سطر واحد.', 'The definition of "paid" lives in one place. Changing it = one line.'],
          [19, 'Cursor pagination متخبية جوه الـ repository — شوف [[api-design-pagination-filtering]].', 'Cursor pagination is hidden inside the repository — see [[api-design-pagination-filtering]].'],
          [33, 'الـ mapper (`toDomain`) بيمنع الـ ORM types إنها تتسرب للـ domain.', 'The mapper (`toDomain`) prevents ORM types from leaking into the domain.'],
        ],
      }),
    ]),
    sec('testing', t('الـ in-memory repository في الـ tests', 'In-memory repositories in tests'), [
      p(
        'أكبر مكسب عملي: الـ service بيتختبر في milliseconds من غير database، بـ fake حقيقي مش mock هش. الـ fake بيتصرف زي الـ repository فعلاً (بيخزن وبيرجع)، فالـ tests بتختبر **behavior** مش **calls**.',
        'The biggest practical win: the service is tested in milliseconds with no database, using a real fake rather than a brittle mock. The fake behaves like a repository (stores and returns), so tests verify **behavior**, not **calls**.',
      ),
      code('typescript', `
        export class InMemoryOrderRepository implements OrderRepository {
          private rows = new Map<string, Order>();
          constructor(seed: Order[] = []) { seed.forEach((o) => this.rows.set(o.id, o)); }
          async findById(id: string) { return this.rows.get(id) ?? null; }
          async paidFor(merchantId: string, { limit, cursor }: Page) {
            const all = [...this.rows.values()]
              .filter((o) => o.merchantId === merchantId && o.status === 'paid')
              .sort((a, b) => a.id.localeCompare(b.id));
            const start = cursor ? all.findIndex((o) => o.id === cursor) + 1 : 0;
            return all.slice(start, start + limit);
          }
          async save(order: Order) { this.rows.set(order.id, order); }
        }

        // order-service.test.ts (Vitest)
        it('refunds a paid order and persists the new status', async () => {
          const repo = new InMemoryOrderRepository([new Order('o1', 'm1', 25000, 'paid')]);
          const gateway = { refund: vi.fn().mockResolvedValue(undefined) };
          await new OrderService(repo, gateway as any).refund('o1');

          expect((await repo.findById('o1'))?.status).toBe('refunded');
          expect(gateway.refund).toHaveBeenCalledWith('o1', 25000);
        });
      `, {
        notes: [
          [19, 'بنتأكد من الـ state النهائي في الـ repo، مش إن `save` اتنده بـ arguments معينة.', 'We assert the final state in the repo, not that `save` was called with specific arguments.'],
        ],
      }),
      warn(
        'الـ in-memory fake ممكن يختلف عن الـ DB الحقيقية (case sensitivity، ترتيب، constraints، transactions). عشان كده اكتب **contract tests** بتتشغل على الاتنين، وخلي فيه integration tests للـ Prisma repository على database حقيقية (Testcontainers). شوف [[testing]].',
        'An in-memory fake can diverge from the real DB (case sensitivity, ordering, constraints, transactions). Write **contract tests** that run against both, and keep integration tests for the Prisma repository on a real database (Testcontainers). See [[testing]].',
      ),
    ]),
    sec('laravel', t('Repository في Laravel: Eloquent و Active Record', 'Repository in Laravel: Eloquent and Active Record'), [
      p(
        'Eloquent هو **Active Record**: الـ model نفسه بيعرف يحفظ نفسه (`$order->save()`) ويعمل queries. ده بيخلي الـ Repository في Laravel موضوع جدلي. كتير بيعملوا repository بيعمل wrap 1:1 لـ Eloquent (`all()`, `find()`, `create()`) — وده بيضيف ملفات من غير فايدة ومش بيعزل حاجة لأنه بيرجع Eloquent models برضه.',
        'Eloquent is **Active Record**: the model knows how to save itself (`$order->save()`) and run queries. That makes repositories in Laravel controversial. Many teams write a repository that wraps Eloquent 1:1 (`all()`, `find()`, `create()`) — adding files with no benefit and isolating nothing, since it still returns Eloquent models.',
      ),
      code('php', `
        <?php
        // A repository that earns its place: business-named queries, one source of truth
        interface OrderRepository
        {
            public function findForMerchant(int $merchantId, int $orderId): ?Order;
            /** @return \\Illuminate\\Contracts\\Pagination\\CursorPaginator<Order> */
            public function paidFor(int $merchantId, int $perPage = 50): \\Illuminate\\Contracts\\Pagination\\CursorPaginator;
            public function save(Order $order): void;
        }

        final class EloquentOrderRepository implements OrderRepository
        {
            public function findForMerchant(int $merchantId, int $orderId): ?Order
            {
                return Order::query()->whereBelongsTo(Merchant::find($merchantId))->find($orderId);
            }

            public function paidFor(int $merchantId, int $perPage = 50): \\Illuminate\\Contracts\\Pagination\\CursorPaginator
            {
                return Order::query()
                    ->where('merchant_id', $merchantId)
                    ->where('status', OrderStatus::Paid)
                    ->whereNull('refunded_at')
                    ->with('customer:id,name')
                    ->orderBy('id')
                    ->cursorPaginate($perPage);
            }

            public function save(Order $order): void { $order->save(); }
        }

        // AppServiceProvider
        $this->app->bind(OrderRepository::class, EloquentOrderRepository::class);
      `, {
        notes: [
          [5, '`findForMerchant` بيفرض multi-tenancy: مستحيل تجيب order تاجر تاني بالغلط (IDOR).', '`findForMerchant` enforces multi-tenancy: you cannot accidentally load another merchant\'s order (IDOR).'],
          ['21-27', 'الـ eager loading والفلترة متجمعين في مكان واحد بدل ما كل controller يكرر.', 'Eager loading and filtering are centralized instead of repeated in every controller.'],
        ],
      }),
      table(
        [t('البديل', 'Alternative'), t('مناسب لـ', 'Good for'), t('العيب', 'Drawback')],
        [t('Eloquent مباشرة في الـ controller', 'Eloquent directly in the controller'), t('CRUD بسيط، prototypes', 'Simple CRUD, prototypes'), t('queries بتتكرر، صعب تختبر من غير DB', 'Duplicated queries, hard to test without a DB')],
        [t('Query scopes (`scopePaid`)', 'Query scopes (`scopePaid`)'), t('شروط بتتكرر على نفس الـ model', 'Reused conditions on one model'), t('لسه مربوط بـ Eloquent', 'Still tied to Eloquent')],
        [t('Action classes (`RefundOrder`)', 'Action classes (`RefundOrder`)'), t('use cases واضحة في Laravel', 'Clear use cases in Laravel'), t('مش بتعزل الـ persistence', 'Does not isolate persistence')],
        [t('Repository', 'Repository'), t('domain غني، أكتر من data source، tests سريعة', 'Rich domain, multiple data sources, fast tests'), t('boilerplate و mapping', 'Boilerplate and mapping')],
      ),
      tip(
        'حل وسط عملي في Laravel: استخدم query scopes و Eloquent عادي في أغلب الكود، واعمل repository بس للـ aggregates المهمة (Orders، Payments) أو لما الـ data جاية من مصدر غير الـ DB (API خارجي، Elasticsearch).',
        'A practical middle ground in Laravel: use query scopes and plain Eloquent for most code, and add repositories only for important aggregates (Orders, Payments) or when data comes from a non-DB source (external API, Elasticsearch).',
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
      mistake(
        'Generic repository (`Repository<T>` بـ `findAll`, `findWhere(criteria)`) — بيرجّع الـ ORM query language تاني من الشباك، وكل الـ consumers بيبنوا queries بنفسهم. الأحسن methods بأسماء الـ business.',
        'A generic repository (`Repository<T>` with `findAll`, `findWhere(criteria)`) — it smuggles the ORM query language back in, and every consumer builds queries itself. Prefer business-named methods.',
      ),
      mistake(
        'Repository بيرجّع `IQueryable` / Eloquent `Builder` عشان الـ caller "يكمل عليه". ده leaky abstraction: الـ consumer لسه بيكتب ORM code، والـ in-memory fake مستحيل.',
        'A repository returning `IQueryable` / an Eloquent `Builder` so callers can "keep chaining". That is a leaky abstraction: consumers still write ORM code and an in-memory fake becomes impossible.',
      ),
      mistake(
        'business logic جوه الـ repository (`refundOrder()` بيغير الـ status ويبعت إيميل). الـ repository بيخزن ويجيب بس؛ القواعد مكانها الـ entity أو الـ service.',
        'Business logic inside the repository (`refundOrder()` changing status and sending email). A repository only stores and retrieves; rules belong in the entity or service.',
      ),
      ul(
        ['repository واحد لكل **aggregate root** (Order مع OrderItems)، مش لكل table.', 'One repository per **aggregate root** (Order with its OrderItems), not per table.'],
        ['الـ transactions اللي بتشمل أكتر من repository تتدار برة (Unit of Work أو `DB::transaction` في الـ service).', 'Transactions spanning several repositories are managed outside (Unit of Work or `DB::transaction` in the service).'],
        ['للـ reads المعقدة (reports، dashboards) ممكن تتجاوز الـ repository وتستخدم query/read model مخصص — ده جوهر [[backend-arch|CQRS]].', 'For complex reads (reports, dashboards) you may bypass the repository with a dedicated query/read model — the essence of [[backend-arch|CQRS]].'],
      ),
      best(
        'اسأل: "هل الـ abstraction دي بتخبي قرار ممكن يتغير أو بتسهل الـ testing فعلاً؟" لو الإجابة لا، Eloquent/Prisma مباشرة مع scopes أو helper functions أبسط وأوضح.',
        'Ask: "Does this abstraction hide a decision that may change, or truly ease testing?" If not, using Eloquent/Prisma directly with scopes or helper functions is simpler and clearer.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ Repository بيقدم الـ data للـ domain على شكل إيه؟', 'How does a Repository present data to the domain?'),
      options: [t('SQL strings', 'SQL strings'), t('collection-like interface بـ methods بلغة الـ business', 'A collection-like interface with business-named methods'), t('HTTP endpoints', 'HTTP endpoints'), t('raw database rows', 'Raw database rows')],
      answer: 1,
      explanation: t('الـ domain بيتعامل معاه كأنه collection في الذاكرة.', 'The domain treats it like an in-memory collection.'),
      difficulty: 'beginner',
    },
    {
      q: t('Repository بيرجّع Eloquent `Builder` للـ caller. المشكلة؟', 'A repository returns an Eloquent `Builder` to callers. The problem?'),
      options: [t('بطيء', 'It is slow'), t('leaky abstraction — الـ caller لسه مربوط بالـ ORM', 'Leaky abstraction — callers are still coupled to the ORM'), t('مش هيشتغل', 'It will not work'), t('مفيش مشكلة', 'No problem')],
      answer: 1,
      explanation: t('الهدف إن الـ ORM ما يعديش حدود الـ repository.', 'The goal is that the ORM does not cross the repository boundary.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي pattern بيوصف Eloquent؟', 'Which pattern describes Eloquent?'),
      options: ['Data Mapper', 'Active Record', 'Repository', 'Unit of Work'],
      answer: 1,
      explanation: t('الـ model بيمثل row وبيعرف يحفظ نفسه. Doctrine و TypeORM (data-mapper mode) بيستخدموا Data Mapper.', 'The model represents a row and saves itself. Doctrine and TypeORM (data-mapper mode) use Data Mapper.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Contract test لكل implementations', 'A contract test for all implementations'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب function `orderRepositoryContract(name, makeRepo)` بتعرّف suite من الـ tests في Vitest', 'Write `orderRepositoryContract(name, makeRepo)` defining a Vitest test suite'),
        t('تختبر: save ثم findById، و `paidFor` بيستبعد الـ refunded، و الـ cursor pagination بيرجع الصفحة التانية صح', 'Test: save then findById, `paidFor` excludes refunded orders, and cursor pagination returns the second page correctly'),
        t('شغلها على `InMemoryOrderRepository` و `PrismaOrderRepository`', 'Run it against `InMemoryOrderRepository` and `PrismaOrderRepository`'),
      ],
      solution: {
        lang: 'typescript',
        code: `import { describe, it, expect, beforeEach } from 'vitest';

export function orderRepositoryContract(name: string, makeRepo: () => Promise<OrderRepository>) {
  describe(\`OrderRepository contract: \${name}\`, () => {
    let repo: OrderRepository;
    beforeEach(async () => { repo = await makeRepo(); });

    it('returns what was saved', async () => {
      await repo.save(new Order('o1', 'm1', 1000, 'paid'));
      expect((await repo.findById('o1'))?.totalMinor).toBe(1000);
      expect(await repo.findById('missing')).toBeNull();
    });

    it('paidFor excludes refunded and other merchants', async () => {
      const refunded = new Order('o2', 'm1', 500, 'paid'); refunded.refund();
      await Promise.all([
        repo.save(new Order('o1', 'm1', 1000, 'paid')), repo.save(refunded),
        repo.save(new Order('o3', 'm2', 700, 'paid')),
      ]);
      expect((await repo.paidFor('m1', { limit: 10 })).map((o) => o.id)).toEqual(['o1']);
    });

    it('paginates with a cursor', async () => {
      for (const id of ['a', 'b', 'c']) await repo.save(new Order(id, 'm1', 100, 'paid'));
      const first = await repo.paidFor('m1', { limit: 2 });
      const second = await repo.paidFor('m1', { limit: 2, cursor: first.at(-1)!.id });
      expect(first.map((o) => o.id)).toEqual(['a', 'b']);
      expect(second.map((o) => o.id)).toEqual(['c']);
    });
  });
}

orderRepositoryContract('in-memory', async () => new InMemoryOrderRepository());
orderRepositoryContract('prisma', async () => {
  await prisma.order.deleteMany();               // test DB (e.g. Testcontainers)
  return new PrismaOrderRepository(prisma);
});`,
      },
      explanation: t(
        'نفس الـ tests بتجري على الاتنين، فلو الـ fake اختلف عن الحقيقي هتعرف فوراً — وده بيخليك تثق في الـ unit tests اللي بتستخدم الـ fake.',
        'The same tests run on both, so if the fake drifts from the real one you know immediately — which makes unit tests using the fake trustworthy.',
      ),
    },
  ],
  interview: [
    {
      q: t('هل محتاج Repository pattern مع Eloquent أو Prisma؟', 'Do you need the Repository pattern with Eloquent or Prisma?'),
      a: t(
        'مش دايماً. الـ ORM نفسه abstraction فوق SQL. الـ Repository بيستاهل لما: queries مهمة بتتكرر وعايز مصدر واحد للحقيقة، أو domain model غني منفصل عن الـ ORM، أو مصادر data متعددة، أو unit tests سريعة من غير DB. في CRUD بسيط، wrapper 1:1 فوق Eloquent مجرد boilerplate.',
        'Not always. The ORM is already an abstraction over SQL. A repository pays off when important queries repeat and you want one source of truth, when you have a rich domain model separate from the ORM, multiple data sources, or fast DB-free unit tests. For simple CRUD, a 1:1 wrapper over Eloquent is just boilerplate.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إيه الفرق بين Repository و DAO؟', 'What is the difference between Repository and DAO?'),
      a: t(
        'الـ DAO أقرب للـ table: CRUD على row واحد (`insertOrder`، `updateOrderStatus`). الـ Repository أقرب للـ domain: بيتعامل مع aggregates كاملة كأنها collection، وأسماء الـ methods بلغة الـ business. Repository ممكن يستخدم كذا DAO جواه.',
        'A DAO is table-oriented: CRUD on single rows (`insertOrder`, `updateOrderStatus`). A Repository is domain-oriented: it handles whole aggregates as if they were a collection, with business-language method names. A repository may use several DAOs internally.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['patterns-dependency-injection', 'patterns-adapter-facade', 'patterns-decorator-proxy', 'backend-arch', 'laravel', 'testing'],
  realWorld: [
    t('NestJS + TypeORM `Repository<T>` (data mapper) و custom repositories.', 'NestJS + TypeORM `Repository<T>` (data mapper) and custom repositories.'),
    t('Clean/Hexagonal architecture: الـ repository interfaces = ports، والـ implementations = adapters.', 'Clean/Hexagonal architecture: repository interfaces = ports, implementations = adapters.'),
    t('Doctrine `EntityRepository` في Symfony.', 'Doctrine `EntityRepository` in Symfony.'),
  ],
};
export default lesson;
