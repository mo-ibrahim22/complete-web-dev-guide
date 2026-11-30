import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Architecture وأفضل الممارسات', 'Architecture & Best Practices');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Structure
  {
    id: 'nestjs-architecture-structure',
    title: t('هيكلة مشروع Nest قابل للتوسع: Feature Modules و Layers و SOLID', 'Structuring a Scalable Nest Project: Feature Modules, Layers and SOLID'),
    summary: t(
      'إزاي تنظّم مشروع Nest بالـ features بدل الـ technical layers، تحط حدود واضحة بين الـ modules، تتجنب الـ fat controllers/services والـ circular dependencies، وتطبّق SOLID و DI صح.',
      'How to organise a Nest project by feature instead of technical layer, draw clear module boundaries, avoid fat controllers/services and circular dependencies, and apply SOLID and DI properly.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    group: G,
    prerequisites: ['nestjs-modules-controllers-providers', 'nestjs-dynamic-modules-circular-deps'],
    objectives: [
      t('تختار بين الـ feature-based و الـ layer-based structure', 'Choose between feature-based and layer-based structure'),
      t('تحدد مسؤولية كل layer: controller و service و repository و DTO', 'Define the responsibility of each layer: controller, service, repository, DTO'),
      t('تصمم public API لكل module وتمنع الـ circular dependencies', 'Design a public API for each module and prevent circular dependencies'),
      t('تطبّق SOLID و DI best practices في Nest', 'Apply SOLID and DI best practices in Nest'),
    ],
    sections: [
      sec('feature-vs-layer', t('Feature-based ولا Layer-based؟', 'Feature-based or layer-based?'), [
        p(
          "فيه طريقتين لتقسيم الفولدرات: **بالنوع التقني** (`controllers/`، `services/`، `entities/`) أو **بالـ feature** (`orders/`، `users/`، `billing/`). Nest مصمم للتانية: كل `@Module` بيمثل feature، وبيعلن صراحة هو محتاج إيه (`imports`) وبيدّي إيه (`exports`). في مشروع فيه 30 feature، الـ layer-based بيخليك تفتح 5 فولدرات عشان تعدل حاجة واحدة.",
          "There are two ways to split folders: **by technical type** (`controllers/`, `services/`, `entities/`) or **by feature** (`orders/`, `users/`, `billing/`). Nest is designed for the latter: each `@Module` represents a feature and declares explicitly what it needs (`imports`) and what it offers (`exports`). With 30 features, a layer-based layout makes you open five folders to change one thing.",
        ),
        code('text', `
          src/
          ├── main.ts
          ├── app.module.ts
          ├── config/                 # typed config namespaces (registerAs) + validation schema
          ├── common/                 # framework-level, feature-agnostic
          │   ├── filters/            # AllExceptionsFilter, DomainExceptionFilter
          │   ├── interceptors/       # logging, timeout, serialization
          │   ├── guards/             # JwtAuthGuard, RolesGuard
          │   ├── decorators/         # @CurrentUser, @Roles, @Public
          │   └── pipes/
          ├── infra/                  # database, redis, mail, storage adapters
          │   ├── database/database.module.ts
          │   └── mail/mail.module.ts
          └── modules/
              ├── users/
              │   ├── users.module.ts
              │   ├── users.controller.ts
              │   ├── users.service.ts
              │   ├── users.repository.ts
              │   ├── dto/ (create-user.dto.ts, user-response.dto.ts)
              │   ├── entities/user.entity.ts
              │   └── users.service.spec.ts
              ├── orders/
              │   ├── orders.module.ts
              │   ├── application/    # use cases: place-order.service.ts
              │   ├── domain/         # Order aggregate, rules, domain events
              │   ├── infrastructure/ # typeorm-order.repository.ts
              │   └── http/           # orders.controller.ts, dto/
              └── billing/
        `, {
          title: t('Structure مقترح', 'A suggested structure'),
          notes: [
            ['4', '`common/` مفيهوش أي business logic؛ لو حاجة فيه بتعرف «Order» يبقى مكانها غلط.', '`common/` holds no business logic; if something in it knows about "Order", it is in the wrong place.'],
            ['23', 'الـ modules البسيطة (CRUD) flat؛ المعقدة (orders) بتتقسم layers جواها — مش لازم كل الـ modules نفس العمق.', 'Simple (CRUD) modules stay flat; complex ones (orders) get inner layers — not every module needs the same depth.'],
          ],
        }),
        table(
          [t('المعيار', 'Criterion'), 'Layer-based', 'Feature-based'],
          [t('مكان التعديل', 'Change locality'), t('متوزع على فولدرات كتير', 'Spread over many folders'), t('فولدر واحد', 'One folder')],
          [t('الحدود', 'Boundaries'), t('مفيش — أي service تنادي أي repo', 'None — any service calls any repo'), t('`exports` بيحدد الـ public API', '`exports` defines the public API')],
          [t('الفصل لـ microservice', 'Extracting a microservice'), t('صعب', 'Hard'), t('الـ module بيتنقل تقريباً زي ما هو', 'The module moves almost as-is')],
          [t('ملكية الفرق', 'Team ownership'), t('مش واضحة', 'Unclear'), t('فريق لكل مجموعة features', 'A team per group of features')],
        ),
      ]),
      sec('layers', t('مسؤولية كل Layer', 'Responsibilities per layer'), [
        diagram(`
          flowchart TB
            C["Controller: HTTP in/out, DTOs, status codes"] --> S["Service / Use case: business rules, transactions"]
            S --> R["Repository: persistence queries"]
            S --> X["Other modules' exported services / events"]
            R --> DB[("Database")]
            E["Guards / Pipes / Interceptors / Filters"] -.cross-cutting.-> C
        `),
        table(
          [t('الـ Layer', 'Layer'), t('بيعمل', 'Does'), t('مابيعملش', 'Does not')],
          ['Controller', t('يقرا params/body/user، ينادي service واحدة، يرجّع response DTO', 'Read params/body/user, call one service, return a response DTO'), t('if/else business، queries، try/catch لكل حاجة', 'Business if/else, queries, try/catch everywhere')],
          ['Service', t('القواعد: «مفيش أوردر من غير stock»، transactions، events', 'Rules: "no order without stock", transactions, events'), t('يعرف `Request` أو `Response` أو HTTP status', 'Know about `Request`, `Response` or HTTP status')],
          ['Repository', t('queries ومعاملة الـ ORM', 'Queries and ORM handling'), t('قواعد business', 'Business rules')],
          ['DTO', t('شكل الـ input/output + validation', 'Input/output shape + validation'), t('يكون هو الـ entity', 'Be the entity')],
        ),
        code('typescript', `
          // ❌ Fat controller
          @Post()
          async create(@Body() body: any, @Req() req: Request) {
            const user = await this.dataSource.getRepository(User).findOneBy({ id: req['user'].sub });
            if (!user.isActive) throw new HttpException('inactive', 403);
            const product = await this.dataSource.getRepository(Product).findOneBy({ id: body.productId });
            if (product.stock < body.qty) return { error: 'no stock' };
            product.stock -= body.qty;
            await this.dataSource.getRepository(Product).save(product);
            return this.dataSource.getRepository(Order).save({ userId: user.id, ...body });
          }

          // ✅ Thin controller
          @Post()
          @HttpCode(201)
          create(@Body() dto: CreateOrderDto, @CurrentUser() user: AuthUser): Promise<OrderResponseDto> {
            return this.placeOrder.execute(user.id, dto);
          }
        `, {
          notes: [
            [3, '`body: any` = مفيش validation، و `req[\"user\"]` = مفيش type safety.', '`body: any` = no validation, and `req[\"user\"]` = no type safety.'],
            [8, 'race condition: طلبين في نفس الوقت يعدوا الـ check — المفروض update atomic جوه transaction في الـ service.', 'Race condition: two concurrent requests pass the check — this should be an atomic update in a transaction inside the service.'],
            [17, 'الـ controller ميعرفش أي حاجة عن الـ stock أو الـ DB.', 'The controller knows nothing about stock or the DB.'],
          ],
        }),
        mistake(
          "الـ **fat service**: `UsersService` فيها 60 method (auth و profile و billing و notifications). قسّمها حسب الـ use case: `RegisterUserService`، `UpdateProfileService`… أو على الأقل حسب الـ sub-domain.",
          "The **fat service**: a `UsersService` with 60 methods (auth, profile, billing, notifications). Split it by use case: `RegisterUserService`, `UpdateProfileService`… or at least by sub-domain.",
        ),
      ]),
      sec('boundaries', t('حدود الـ Modules ومنع الـ Circular Dependencies', 'Module boundaries and preventing circular dependencies'), [
        p(
          "الـ circular dependency (`OrdersModule` ↔ `UsersModule`) غالباً **عَرَض** لحدود غلط، و `forwardRef` مسكّن مش علاج. الحلول بالترتيب:",
          "A circular dependency (`OrdersModule` ↔ `UsersModule`) is usually a **symptom** of wrong boundaries, and `forwardRef` is a painkiller, not a cure. Fixes, in order:",
        ),
        ol(
          ["**انقل الحاجة المشتركة** لـ module تالت أقل مستوى (مثلاً `PricingModule`) والاتنين يعملوله import.", "**Move the shared piece** into a third, lower-level module (e.g. `PricingModule`) that both import."],
          ["**اقلب الاتجاه بـ events**: بدل ما `Users` تنادي `Orders.cancelAll()`، تعمل emit `user.deleted` و `Orders` تسمع.", "**Invert with events**: instead of `Users` calling `Orders.cancelAll()`, it emits `user.deleted` and `Orders` listens."],
          ["**Dependency Inversion**: الـ module الأعلى يعرّف interface (token)، والأقل يوفّر implementation.", "**Dependency inversion**: the higher-level module defines an interface (token) and the lower one provides the implementation."],
          ["`forwardRef` كحل أخير وبتعليق بيشرح ليه.", "`forwardRef` as a last resort, with a comment explaining why."],
        ),
        code('typescript', `
          // users/users.module.ts
          @Module({
            imports: [TypeOrmModule.forFeature([User])],
            providers: [UsersService, UsersRepository, PasswordHasher],
            exports: [UsersService], // public API — repository & hasher stay private
          })
          export class UsersModule {}

          // orders/listeners/user-deleted.listener.ts — direction inverted via events
          @Injectable()
          export class UserDeletedListener {
            constructor(private readonly orders: OrdersService) {}
            @OnEvent('user.deleted', { async: true })
            handle(evt: { userId: string }) { return this.orders.cancelOpenOrdersFor(evt.userId); }
          }
        `, {
          notes: [
            [5, 'لو module تاني محتاج الـ repository مباشرة، ده إنذار إن الحدود بتتكسر.', 'If another module needs the repository directly, that is a warning that boundaries are leaking.'],
            [13, '`UsersModule` مبقاش يعرف حاجة عن `OrdersModule` خالص.', '`UsersModule` no longer knows anything about `OrdersModule`.'],
          ],
        }),
        tip(
          "استخدم أداة زي `madge --circular src` أو `dependency-cruiser` في الـ CI عشان تمنع الـ cycles والـ imports الممنوعة (مثلاً `modules/*` ماينفعش يعمل import من `modules/*/infrastructure` بتاع module تاني).",
          "Use `madge --circular src` or `dependency-cruiser` in CI to block cycles and forbidden imports (e.g. `modules/*` must not import another module's `infrastructure`).",
        ),
      ]),
      sec('solid', t('SOLID و DI في Nest', 'SOLID and DI in Nest'), [
        table(
          [t('المبدأ', 'Principle'), t('في Nest', 'In Nest')],
          ['S — Single Responsibility', t('controller للـ HTTP، service لـ use case، guard للصلاحية', 'Controller for HTTP, service per use case, guard for authorisation')],
          ['O — Open/Closed', t('ضيف payment provider جديد كـ class جديدة تحت نفس الـ token من غير تعديل الـ checkout', 'Add a new payment provider as a new class under the same token without touching checkout')],
          ['L — Liskov', t('أي `StorageAdapter` (S3/Local) لازم يلتزم بنفس العقد والأخطاء', 'Any `StorageAdapter` (S3/Local) must honour the same contract and errors')],
          ['I — Interface Segregation', t('`FileReader` و `FileWriter` بدل `IStorage` فيه 20 method', '`FileReader` and `FileWriter` rather than an `IStorage` with 20 methods')],
          ['D — Dependency Inversion', t('الـ service تعتمد على token/abstract class مش على `S3Client` مباشرة', 'Services depend on a token/abstract class, not on `S3Client` directly')],
        ),
        code('typescript', `
          // storage/storage.port.ts — abstract class works as both type AND injection token
          export abstract class FileStorage {
            abstract put(key: string, body: Buffer, contentType: string): Promise<{ url: string }>;
            abstract delete(key: string): Promise<void>;
          }

          // storage/storage.module.ts
          @Module({
            providers: [{
              provide: FileStorage,
              inject: [ConfigService],
              useFactory: (cfg: ConfigService) =>
                cfg.get('STORAGE_DRIVER') === 's3' ? new S3FileStorage(cfg) : new LocalFileStorage(cfg),
            }],
            exports: [FileStorage],
          })
          export class StorageModule {}

          // avatars.service.ts
          constructor(private readonly storage: FileStorage) {}
        `, {
          notes: [
            [2, 'الـ interfaces بتختفي بعد الـ compile، فمينفعش تكون token. الـ abstract class بتفضل موجودة في الـ runtime.', 'Interfaces vanish after compilation so they cannot be tokens. An abstract class survives at runtime.'],
            [12, 'اختيار الـ implementation في مكان واحد؛ الـ tests بتعمل `overrideProvider(FileStorage)`.', 'Implementation chosen in one place; tests use `overrideProvider(FileStorage)`.'],
          ],
        }),
        best(
          "DI best practices: constructor injection بس (مش property injection)، `readonly` على الـ dependencies، تجنب `ModuleRef.get()` كـ service locator، وخلي الـ providers singleton إلا لو فيه سبب حقيقي لـ REQUEST scope (لأنه بينتشر لكل اللي بيعتمد عليه).",
          "DI best practices: constructor injection only (not property injection), `readonly` dependencies, avoid `ModuleRef.get()` as a service locator, and keep providers singleton unless there is a real reason for REQUEST scope (it bubbles up to everything depending on it).",
        ),
      ]),
      sec('dto-design', t('تصميم الـ DTOs', 'DTO design'), [
        ul(
          ["**Request DTO** لكل use case (`CreateOrderDto`، `UpdateOrderStatusDto`) — مش DTO واحد عملاق بـ optional fields.", "**A request DTO per use case** (`CreateOrderDto`, `UpdateOrderStatusDto`) — not one giant DTO full of optional fields."],
          ["**Response DTO** منفصل عن الـ entity: متسربش `passwordHash` ولا columns داخلية. استخدم `ClassSerializerInterceptor` + `@Exclude/@Expose` أو mapping صريح.", "**A response DTO** separate from the entity: never leak `passwordHash` or internal columns. Use `ClassSerializerInterceptor` + `@Exclude/@Expose` or explicit mapping."],
          ["استخدم mapped types (`PartialType`، `PickType`) من `@nestjs/swagger` عشان الـ docs تفضل صح.", "Use mapped types (`PartialType`, `PickType`) from `@nestjs/swagger` so docs stay correct."],
          ["الـ DTO مايعديش لـ layer الـ domain؛ الـ service بتحوله لـ command أو entity.", "DTOs do not cross into the domain layer; the service maps them to a command or entity."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي حاجة مكانها الـ service مش الـ controller؟', 'Which belongs in the service, not the controller?'),
        options: [t('قراءة `@Param`', 'Reading `@Param`'), t('قاعدة «مينفعش تلغي أوردر اتشحن»', 'The rule "a shipped order cannot be cancelled"'), t('`@HttpCode(201)`', '`@HttpCode(201)`'), t('`@UseGuards`', '`@UseGuards`')],
        answer: 1,
        explanation: t('الـ business rules في الـ service/domain.', 'Business rules live in the service/domain.'),
        difficulty: 'beginner',
      },
      {
        q: t('أفضل علاج لـ circular dependency بين Users و Orders؟', 'Best fix for a circular dependency between Users and Orders?'),
        options: [t('`forwardRef` في الاتنين', '`forwardRef` on both'), t('events أو module مشترك أقل مستوى', 'Events or a shared lower-level module'), t('`@Global()`', '`@Global()`'), t('دمج الـ modules', 'Merge the modules')],
        answer: 1,
        explanation: t('`forwardRef` بيخبي مشكلة التصميم.', '`forwardRef` hides the design problem.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه نستخدم abstract class كـ injection token بدل interface؟', 'Why use an abstract class as an injection token instead of an interface?'),
        options: [t('أسرع', 'Faster'), t('الـ interfaces مش موجودة في الـ runtime', 'Interfaces do not exist at runtime'), t('Nest مش بيدعم interfaces في TS', 'Nest lacks TS interface support'), t('عشان الـ inheritance', 'For inheritance')],
        answer: 1,
        explanation: t('الـ TS interfaces بتتمسح وقت الـ compile.', 'TS interfaces are erased at compile time.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('فكّ Cycle', 'Break a cycle'),
        difficulty: 'intermediate',
        requirements: [
          t('`NotificationsService` بتنادي `UsersService.findById`، و `UsersService` بتنادي `NotificationsService.sendWelcome`', '`NotificationsService` calls `UsersService.findById`, and `UsersService` calls `NotificationsService.sendWelcome`'),
          t('شيل الـ cycle من غير `forwardRef`', 'Remove the cycle without `forwardRef`'),
        ],
        solution: {
          lang: 'typescript',
          code: `// users.service.ts — Users no longer depends on Notifications
async register(dto: RegisterDto) {
  const user = await this.repo.save(this.repo.create(dto));
  this.events.emit('user.registered', { userId: user.id, email: user.email, name: user.name });
  return user;
}

// notifications/user-registered.listener.ts — Notifications depends on nothing from Users
@OnEvent('user.registered', { async: true })
async onRegistered(e: { userId: string; email: string; name: string }) {
  await this.notifications.sendWelcome(e.email, e.name); // payload carries what is needed
}`,
        },
        explanation: t('الاتجاه بقى واحد: Notifications بتسمع لـ Users، والـ event بيحمل الـ data المطلوبة فمفيش رجوع لـ UsersService.', 'Dependency now flows one way: Notifications listens to Users, and the event carries the needed data so there is no call back into UsersService.'),
      },
    ],
    interview: [
      {
        q: t('إزاي بتنظّم مشروع Nest كبير؟', 'How do you organise a large Nest project?'),
        a: t('Feature modules تحت `modules/`، كل module بيملك entities و DTOs و tests بتوعه وبيعمل export لـ public API صغير. `common/` للـ cross-cutting (guards، filters، interceptors) و `infra/` للـ adapters (DB، mail، storage). الـ modules المعقدة بتاخد layers داخلية (domain/application/infrastructure). القواعد بتتفرض بـ dependency-cruiser في الـ CI.', 'Feature modules under `modules/`, each owning its entities, DTOs and tests and exporting a small public API. `common/` for cross-cutting concerns (guards, filters, interceptors), `infra/` for adapters (DB, mail, storage). Complex modules get inner layers (domain/application/infrastructure). Rules are enforced with dependency-cruiser in CI.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إيه علامات الـ fat service وإزاي تعالجه؟', 'What are the signs of a fat service and how do you fix it?'),
        a: t('ملف ألف سطر، constructor فيه 8+ dependencies، methods ملهاش علاقة ببعض، tests محتاجة mocks كتير. العلاج: قسّم بالـ use case، انقل الـ domain rules للـ entities/value objects، واستخدم events للـ side effects (emails، analytics).', 'A thousand-line file, a constructor with 8+ dependencies, unrelated methods, tests needing many mocks. Fix: split by use case, move domain rules into entities/value objects, and use events for side effects (emails, analytics).'),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-architecture-clean-ddd', 'nestjs-architecture-cross-cutting', 'se-principles', 'backend-arch'],
    realWorld: [
      t('فرق كبيرة بتستخدم Nx أو Nest monorepo مع حدود بين الـ libs بتتفرض في الـ lint.', 'Large teams use Nx or a Nest monorepo with lint-enforced boundaries between libs.'),
      t('الـ feature modules بتسهّل إن feature تتحول لـ microservice بعدين.', 'Feature modules make it easy to extract a feature into a microservice later.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 2. Clean / Hexagonal / DDD
  {
    id: 'nestjs-architecture-clean-ddd',
    title: t('Clean و Hexagonal Architecture و DDD في Nest', 'Clean Architecture, Hexagonal and DDD in Nest'),
    summary: t(
      'إزاي تطبّق ports & adapters و clean architecture و أساسيات DDD (aggregates، value objects، domain events، repositories) في Nest من غير ما تغرق في الـ boilerplate.',
      'How to apply ports & adapters, clean architecture and DDD basics (aggregates, value objects, domain events, repositories) in Nest without drowning in boilerplate.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-architecture-structure'],
    objectives: [
      t('تفهم الـ dependency rule في Clean/Hexagonal', 'Understand the dependency rule in Clean/Hexagonal architecture'),
      t('تكتب domain entity و value object ملهمش علاقة بـ Nest أو TypeORM', 'Write a domain entity and value object independent of Nest and TypeORM'),
      t('تعرّف repository port وتعمل له adapter بـ TypeORM', 'Define a repository port and implement a TypeORM adapter'),
      t('تعرف إمتى الـ architecture دي تستاهل وإمتى overkill', 'Know when this architecture pays off and when it is overkill'),
    ],
    sections: [
      sec('rule', t('الـ Dependency Rule', 'The dependency rule'), [
        p(
          "الفكرة الأساسية في Clean و Hexagonal واحدة: **الـ business logic في النص وماتعتمدش على أي حاجة برا**. الـ HTTP والـ DB والـ queues مجرد تفاصيل (adapters) بتتوصل بالـ core عن طريق **ports** (interfaces). الـ dependencies دايماً بتشاور لجوه.",
          "Clean and Hexagonal share one core idea: **business logic sits in the centre and depends on nothing outside**. HTTP, DB and queues are details (adapters) plugged into the core via **ports** (interfaces). Dependencies always point inward.",
        ),
        diagram(`
          flowchart LR
            subgraph Adapters_In["Driving adapters"]
              HTTP["Nest Controller"]
              MQ["@EventPattern handler"]
              CRON["@Cron job"]
            end
            subgraph Core["Application + Domain - pure TS"]
              UC["Use case: PlaceOrder"]
              D["Order aggregate, Money VO"]
              P1(["Port: OrderRepository"])
              P2(["Port: PaymentGateway"])
            end
            subgraph Adapters_Out["Driven adapters"]
              DB["TypeOrmOrderRepository"]
              PAY["StripePaymentGateway"]
            end
            HTTP --> UC
            MQ --> UC
            CRON --> UC
            UC --> D
            UC --> P1
            UC --> P2
            DB -. implements .-> P1
            PAY -. implements .-> P2
        `),
        table(
          [t('الطبقة', 'Layer'), t('فيها', 'Contains'), t('تعتمد على', 'Depends on')],
          ['Domain', t('entities، value objects، domain events، rules', 'Entities, value objects, domain events, rules'), t('ولا حاجة', 'Nothing')],
          ['Application', t('use cases، ports، transactions orchestration', 'Use cases, ports, transaction orchestration'), 'Domain'],
          ['Infrastructure', t('TypeORM repos، HTTP clients، mail، Redis', 'TypeORM repos, HTTP clients, mail, Redis'), t('Application ports + libraries', 'Application ports + libraries')],
          ['Interface / Presentation', t('controllers، DTOs، gateways، consumers', 'Controllers, DTOs, gateways, consumers'), 'Application'],
        ),
      ]),
      sec('domain', t('الـ Domain: Entities و Value Objects', 'The domain: entities and value objects'), [
        code('typescript', `
          // orders/domain/money.ts — Value Object: immutable, compared by value
          export class Money {
            private constructor(readonly amount: number, readonly currency: 'EGP' | 'USD') {
              if (!Number.isInteger(amount) || amount < 0) throw new DomainError('Money must be a non-negative integer (minor units)');
            }
            static of(amount: number, currency: 'EGP' | 'USD') { return new Money(amount, currency); }
            add(o: Money) { this.assertSame(o); return new Money(this.amount + o.amount, this.currency); }
            multiply(n: number) { return new Money(this.amount * n, this.currency); }
            private assertSame(o: Money) { if (o.currency !== this.currency) throw new DomainError('Currency mismatch'); }
          }

          // orders/domain/order.ts — Aggregate root: guards its invariants
          export class Order {
            private events: DomainEvent[] = [];
            private constructor(
              readonly id: string,
              readonly customerId: string,
              private lines: OrderLine[],
              private status: 'PENDING' | 'PAID' | 'SHIPPED' | 'CANCELLED',
            ) {}

            static place(id: string, customerId: string, lines: OrderLine[]) {
              if (lines.length === 0) throw new DomainError('An order needs at least one line');
              const order = new Order(id, customerId, lines, 'PENDING');
              order.events.push(new OrderPlaced(id, customerId, order.total().amount));
              return order;
            }

            total(): Money {
              return this.lines.reduce((sum, l) => sum.add(l.price.multiply(l.qty)), Money.of(0, 'EGP'));
            }

            cancel() {
              if (this.status === 'SHIPPED') throw new DomainError('A shipped order cannot be cancelled');
              this.status = 'CANCELLED';
              this.events.push(new OrderCancelled(this.id));
            }

            pullEvents() { const e = this.events; this.events = []; return e; }
          }
        `, {
          notes: [
            [4, 'الـ invariant بيتفحص في الـ constructor: مستحيل يبقى عندك `Money` غلط.', 'The invariant is checked in the constructor: an invalid `Money` cannot exist.'],
            [13, 'مفيش `@Entity` ولا `@Injectable` — الـ domain pure TypeScript وسهل يتختبر من غير Nest.', 'No `@Entity` or `@Injectable` — the domain is pure TypeScript and trivially testable without Nest.'],
            [33, 'القاعدة جوه الـ aggregate نفسه؛ أي حد عايز يلغي لازم يعدي عليها.', 'The rule lives inside the aggregate itself; anyone cancelling must go through it.'],
          ],
        }),
        info(
          "**Aggregate** = مجموعة objects بتتعامل كوحدة واحدة للـ consistency، وليها root واحد (Order) هو الباب الوحيد للتعديل. القاعدة: transaction واحدة = aggregate واحد، والـ aggregates التانية بتتحدث بالـ domain events (eventual consistency).",
          "An **aggregate** is a cluster of objects treated as one consistency unit, with a single root (Order) as the only entry point for changes. Rule: one transaction = one aggregate; other aggregates update via domain events (eventual consistency).",
        ),
      ]),
      sec('ports', t('الـ Ports والـ Adapters في Nest', 'Ports and adapters in Nest'), [
        code('typescript', `
          // orders/application/ports/order.repository.ts
          export abstract class OrderRepository {
            abstract findById(id: string): Promise<Order | null>;
            abstract save(order: Order): Promise<void>;
          }

          // orders/application/place-order.use-case.ts
          @Injectable()
          export class PlaceOrderUseCase {
            constructor(
              private readonly orders: OrderRepository,
              private readonly catalog: CatalogPort,
              private readonly events: EventPublisher,
            ) {}

            async execute(cmd: { customerId: string; items: { sku: string; qty: number }[] }) {
              const prices = await this.catalog.pricesFor(cmd.items.map((i) => i.sku));
              const lines = cmd.items.map((i) => new OrderLine(i.sku, i.qty, prices.get(i.sku)!));
              const order = Order.place(randomUUID(), cmd.customerId, lines);
              await this.orders.save(order);
              await this.events.publishAll(order.pullEvents());
              return { id: order.id, total: order.total().amount };
            }
          }

          // orders/infrastructure/typeorm-order.repository.ts
          @Injectable()
          export class TypeOrmOrderRepository implements OrderRepository {
            constructor(@InjectRepository(OrderRecord) private readonly repo: Repository<OrderRecord>) {}
            async findById(id: string) {
              const row = await this.repo.findOne({ where: { id }, relations: { lines: true } });
              return row ? OrderMapper.toDomain(row) : null;
            }
            async save(order: Order) { await this.repo.save(OrderMapper.toRecord(order)); }
          }

          // orders/orders.module.ts — wiring happens only here
          @Module({
            imports: [TypeOrmModule.forFeature([OrderRecord, OrderLineRecord]), CatalogModule],
            controllers: [OrdersController],
            providers: [
              PlaceOrderUseCase,
              { provide: OrderRepository, useClass: TypeOrmOrderRepository },
              { provide: EventPublisher, useClass: OutboxEventPublisher },
            ],
          })
          export class OrdersModule {}
        `, {
          notes: [
            [2, 'الـ port معرّف في الـ application layer، بلغة الـ domain (`Order`) مش لغة الـ ORM.', 'The port is defined in the application layer, in domain language (`Order`), not ORM language.'],
            [28, 'الـ `OrderRecord` هو الـ TypeORM entity (persistence model) ومختلف عن الـ domain `Order`. الـ mapper بيترجم بينهم.', '`OrderRecord` is the TypeORM entity (persistence model), distinct from the domain `Order`. The mapper translates between them.'],
            [44, 'الـ module هو الـ composition root: تبدّل Postgres بـ Mongo بتغيير سطر واحد.', 'The module is the composition root: swapping Postgres for Mongo is a one-line change.'],
          ],
        }),
        tip(
          "مش لازم تفصل الـ domain model عن الـ ORM entity في كل module. لو الـ module CRUD بسيط، استخدم TypeORM entity مباشرة. الفصل بيستاهل لما الـ rules تكتر والـ schema يختلف عن الـ model.",
          "You do not need to separate the domain model from the ORM entity in every module. For a simple CRUD module use the TypeORM entity directly. Separation pays off when rules multiply and the schema diverges from the model.",
        ),
      ]),
      sec('ddd', t('أساسيات DDD المفيدة عملياً', 'Practically useful DDD basics'), [
        table(
          [t('المفهوم', 'Concept'), t('معناه', 'Meaning'), t('في Nest', 'In Nest')],
          ['Bounded Context', t('حدود فيها الكلمة ليها معنى واحد («Product» في الـ catalog غير الـ shipping)', 'A boundary within which a term has one meaning ("Product" in catalog differs from shipping)'), t('feature module أو microservice', 'A feature module or microservice')],
          ['Ubiquitous Language', t('نفس المصطلحات بين الـ business والكود', 'Same terms in business and code'), t('`order.cancel()` مش `order.setStatus(4)`', '`order.cancel()` not `order.setStatus(4)`')],
          ['Domain Event', t('حاجة مهمة حصلت', 'Something significant happened'), t('`OrderPlaced` → EventEmitter/outbox/broker', '`OrderPlaced` → EventEmitter/outbox/broker')],
          ['Repository', t('collection-like access للـ aggregates', 'Collection-like access to aggregates'), t('abstract class + TypeORM/Prisma adapter', 'Abstract class + TypeORM/Prisma adapter')],
          ['Application Service', t('use case: orchestration بس من غير rules', 'Use case: orchestration only, no rules'), t('`@Injectable()` use-case class', 'An `@Injectable()` use-case class')],
          ['CQRS', t('فصل الكتابة عن القراءة', 'Separating writes from reads'), t('`@nestjs/cqrs`: CommandBus و QueryBus و EventBus', '`@nestjs/cqrs`: CommandBus, QueryBus, EventBus')],
        ),
        code('typescript', `
          // @nestjs/cqrs flavour of the same use case
          export class PlaceOrderCommand { constructor(readonly customerId: string, readonly items: Item[]) {} }

          @CommandHandler(PlaceOrderCommand)
          export class PlaceOrderHandler implements ICommandHandler<PlaceOrderCommand> {
            constructor(private readonly orders: OrderRepository, private readonly publisher: EventPublisher) {}
            async execute(cmd: PlaceOrderCommand) { /* same body as PlaceOrderUseCase */ }
          }

          // controller
          @Post() create(@Body() dto: CreateOrderDto, @CurrentUser() u: AuthUser) {
            return this.commandBus.execute(new PlaceOrderCommand(u.id, dto.items));
          }
        `, {
          notes: [[4, 'الـ `CommandBus` بيلاقي الـ handler بالـ metadata — نفس فكرة الـ router في HTTP.', 'The `CommandBus` finds the handler via metadata — the same idea as the HTTP router.']],
        }),
      ]),
      sec('when', t('إمتى تستاهل وإمتى Overkill؟', 'When it pays off and when it is overkill'), [
        ul(
          ["**تستاهل**: domain معقد (pricing، insurance، logistics)، rules كتير بتتغير، عمر المشروع سنين، فرق كتير.", "**Worth it**: complex domains (pricing, insurance, logistics), many changing rules, a multi-year lifespan, several teams."],
          ["**Overkill**: CRUD admin panel، MVP، API بيعمل proxy لـ DB تقريباً. هتكتب mappers و ports ملهمش لازمة.", "**Overkill**: CRUD admin panels, MVPs, APIs that mostly proxy a DB. You will write pointless mappers and ports."],
          ["**الحل الوسط**: layered بسيط في أغلب الـ modules، و hexagonal كامل في الـ core domain بس (مثلاً الـ checkout).", "**Middle ground**: simple layering in most modules and full hexagonal only in the core domain (e.g. checkout)."],
        ),
        mistake(
          "**Anemic domain model**: entities كلها getters/setters والـ rules كلها في services. كده عندك layers كتير بس من غير فايدة الـ DDD.",
          "**Anemic domain model**: entities are all getters/setters and every rule lives in services. You get many layers without the benefit of DDD.",
        ),
        best(
          "اختبر الـ domain بـ unit tests عادية من غير `Test.createTestingModule` — لو محتاج Nest عشان تختبر قاعدة business، يبقى الـ domain متلوث بالـ framework.",
          "Test the domain with plain unit tests without `Test.createTestingModule` — if you need Nest to test a business rule, the domain is polluted by the framework.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في Hexagonal، الـ TypeORM repository بيبقى إيه؟', 'In hexagonal architecture, what is a TypeORM repository?'),
        options: [t('port', 'A port'), t('driven adapter', 'A driven adapter'), t('domain entity', 'A domain entity'), t('use case', 'A use case')],
        answer: 1,
        explanation: t('بيعمل implement للـ port اللي الـ application عرّفه.', 'It implements the port the application defined.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ Value Object بيتقارن إزاي؟', 'How are value objects compared?'),
        options: [t('بالـ ID', 'By ID'), t('بالقيمة', 'By value'), t('بالـ reference', 'By reference'), t('مابيتقارنش', 'They are not')],
        answer: 1,
        explanation: t('`Money(100, EGP)` يساوي أي `Money(100, EGP)` تاني.', '`Money(100, EGP)` equals any other `Money(100, EGP)`.'),
        difficulty: 'beginner',
      },
      {
        q: t('قاعدة الـ aggregate والـ transactions؟', 'Aggregate rule for transactions?'),
        options: [t('transaction لكل الـ aggregates', 'One transaction for all aggregates'), t('transaction واحدة تعدّل aggregate واحد', 'One transaction modifies one aggregate'), t('مفيش transactions', 'No transactions'), t('كل entity لوحده', 'Each entity separately')],
        answer: 1,
        explanation: t('والباقي بالـ domain events.', 'The rest happens via domain events.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Email Value Object', 'An Email value object'),
        difficulty: 'intermediate',
        requirements: [
          t('`Email.create(raw)` يعمل trim و lowercase ويرفض الصيغة الغلط بـ `DomainError`', '`Email.create(raw)` trims, lowercases and rejects invalid formats with `DomainError`'),
          t('`equals()` يقارن بالقيمة', '`equals()` compares by value'),
          t('unit tests من غير Nest', 'Unit tests without Nest'),
        ],
        solution: {
          lang: 'typescript',
          code: `export class Email {
  private constructor(readonly value: string) {}
  static create(raw: string): Email {
    const v = raw.trim().toLowerCase();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v)) throw new DomainError(\`Invalid email: \${raw}\`);
    return new Email(v);
  }
  equals(o: Email) { return this.value === o.value; }
}

describe('Email', () => {
  it('normalises', () => expect(Email.create('  A@X.com ').value).toBe('a@x.com'));
  it('compares by value', () => expect(Email.create('a@x.com').equals(Email.create('A@x.com'))).toBe(true));
  it('rejects junk', () => expect(() => Email.create('nope')).toThrow(DomainError));
});`,
        },
        explanation: t('الـ private constructor بيضمن إن كل `Email` موجود صالح.', 'The private constructor guarantees every existing `Email` is valid.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تطبّق Hexagonal Architecture في Nest؟', 'How do you implement hexagonal architecture in Nest?'),
        a: t('الـ ports كـ abstract classes في الـ application layer (لأنها بتشتغل كـ DI tokens)، الـ use cases `@Injectable` بتعتمد على الـ ports بس، الـ adapters (TypeORM، Stripe) في infrastructure بتعمل implement، والربط في الـ module بـ `{ provide: Port, useClass: Adapter }`. الـ controllers والـ message handlers driving adapters بينادوا الـ use cases.', 'Ports as abstract classes in the application layer (they double as DI tokens), `@Injectable` use cases depending only on ports, adapters (TypeORM, Stripe) in infrastructure implementing them, wired in the module with `{ provide: Port, useClass: Adapter }`. Controllers and message handlers are driving adapters that call use cases.'),
        level: 'advanced',
        kind: 'concept',
      },
      {
        q: t('Clean Architecture بتبطّأ الفريق. ترد تقول إيه؟', 'Clean architecture is slowing the team down. How do you respond?'),
        a: t('أشوف هي متطبقة فين. لو على CRUD modules، أشيلها وأخليها layered بسيط. أحتفظ بيها في الـ core domain اللي فيه rules معقدة بتتغير. الهدف قابلية التغيير والاختبار، مش عدد الـ layers.', 'I look at where it is applied. On CRUD modules I would remove it and keep simple layering. I keep it in the core domain where complex rules change often. The goal is changeability and testability, not the number of layers.'),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-architecture-structure', 'nestjs-architecture-cross-cutting', 'backend-arch', 'patterns'],
    realWorld: [
      t('أنظمة الـ fintech بتستخدم aggregates لضمان قواعد زي «الرصيد مايبقاش سالب».', 'Fintech systems use aggregates to enforce rules like "balance never goes negative".'),
      t('`@nestjs/cqrs` منتشر في الأنظمة اللي فيها event sourcing.', '`@nestjs/cqrs` is common in event-sourced systems.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 3. Cross-cutting
  {
    id: 'nestjs-architecture-cross-cutting',
    title: t('الـ Cross-Cutting Concerns: الأخطاء والـ Logging والأمان والأداء', 'Cross-Cutting Concerns: Errors, Logging, Security and Performance'),
    summary: t(
      'استراتيجية موحدة للأخطاء (domain errors → HTTP)، logging منظم بـ correlation IDs، checklist أمان لـ Nest، وأهم تحسينات الأداء.',
      'A unified error strategy (domain errors → HTTP), structured logging with correlation IDs, a Nest security checklist, and the most important performance improvements.',
    ),
    difficulty: 'advanced',
    minutes: 23,
    group: G,
    prerequisites: ['nestjs-architecture-structure', 'nestjs-advanced-logging-swagger'],
    objectives: [
      t('تصمم error-handling strategy بـ error codes ثابتة و filter واحد', 'Design an error-handling strategy with stable error codes and one filter'),
      t('تبني logging strategy: levels، structured fields، correlation ID، redaction', 'Build a logging strategy: levels, structured fields, correlation ID, redaction'),
      t('تطبّق security checklist لـ Nest API', 'Apply a security checklist to a Nest API'),
      t('تعرف أهم مصادر البطء وإزاي تعالجها', 'Know the main sources of slowness and how to fix them'),
    ],
    sections: [
      sec('errors', t('استراتيجية الأخطاء', 'Error-handling strategy'), [
        p(
          "الهدف: كل error يوصل للعميل بشكل **موحد**، بـ **code ثابت** يقدر الـ frontend يعتمد عليه، من غير تسريب تفاصيل داخلية — وفي نفس الوقت الـ logs فيها كل التفاصيل. الـ domain layer ماتعرفش HTTP، فبترمي domain errors، و filter واحد بيترجمها.",
          "Goal: every error reaches the client in a **uniform** shape with a **stable code** the frontend can rely on, without leaking internals — while logs contain full details. The domain layer does not know HTTP, so it throws domain errors and a single filter translates them.",
        ),
        code('typescript', `
          // common/errors/app-error.ts
          export abstract class AppError extends Error {
            abstract readonly code: string;     // stable, documented: ORDER_NOT_FOUND
            abstract readonly status: number;   // HTTP mapping lives with the error type
            constructor(message: string, readonly details?: Record<string, unknown>) { super(message); }
          }
          export class NotFoundError extends AppError { code = 'NOT_FOUND'; status = 404; }
          export class BusinessRuleError extends AppError { status = 422; constructor(readonly code: string, msg: string) { super(msg); } }

          // common/filters/all-exceptions.filter.ts
          @Catch()
          export class AllExceptionsFilter implements ExceptionFilter {
            constructor(private readonly logger: PinoLogger) {}

            catch(exception: unknown, host: ArgumentsHost) {
              const ctx = host.switchToHttp();
              const req = ctx.getRequest<Request>();
              const res = ctx.getResponse<Response>();

              let status = 500, code = 'INTERNAL_ERROR', message = 'Something went wrong', details: unknown;
              if (exception instanceof AppError) {
                ({ status, code, message, details } = exception);
              } else if (exception instanceof HttpException) {
                status = exception.getStatus();
                const body = exception.getResponse() as any;
                code = body?.code ?? HttpStatus[status];
                message = Array.isArray(body?.message) ? 'Validation failed' : body?.message ?? exception.message;
                details = Array.isArray(body?.message) ? body.message : undefined;
              }

              if (status >= 500) this.logger.error({ err: exception, path: req.url }, 'unhandled error');
              else this.logger.warn({ code, path: req.url }, message);

              res.status(status).json({ error: { code, message, details, requestId: req.id } });
            }
          }
        `, {
          notes: [
            [3, 'الـ code عقد مع الـ frontend؛ الـ message ممكن تتغير أو تتترجم.', 'The code is a contract with the frontend; the message may change or be translated.'],
            [21, 'الـ 500 ملهاش تفاصيل للعميل — الـ stack في الـ logs بس.', '500s carry no details to the client — the stack goes to logs only.'],
            [32, '`requestId` بيخلي الـ support يلاقي الـ log بالظبط من screenshot العميل.', '`requestId` lets support find the exact log from a customer screenshot.'],
          ],
          output: `HTTP/1.1 422
{"error":{"code":"ORDER_ALREADY_SHIPPED","message":"A shipped order cannot be cancelled","requestId":"c0a8..."}}`,
        }),
        table(
          [t('نوع الخطأ', 'Error kind'), t('Status', 'Status'), t('Log level', 'Log level'), t('مثال', 'Example')],
          [t('Validation', 'Validation'), '400', 'warn/info', t('email غلط', 'bad email')],
          [t('Authentication', 'Authentication'), '401', 'warn', t('token منتهي', 'expired token')],
          [t('Authorization', 'Authorization'), '403', 'warn', t('مش admin', 'not admin')],
          [t('Not found', 'Not found'), '404', 'info', t('order مش موجود', 'missing order')],
          [t('Conflict / business rule', 'Conflict / business rule'), '409 / 422', 'info', t('email مكرر، أوردر اتشحن', 'duplicate email, shipped order')],
          [t('Upstream failure', 'Upstream failure'), '502 / 503 / 504', 'error', t('payment gateway واقع', 'payment gateway down')],
          [t('Bug', 'Bug'), '500', 'error + alert', 'TypeError'],
        ),
        version("Nest 11 بيدعم `IntrinsicException`: exceptions مابتتسجلش أوتوماتيك في الـ logs من الـ framework — مفيد للأخطاء المتوقعة.", "Nest 11 adds `IntrinsicException`: exceptions the framework does not auto-log — useful for expected errors."),
      ]),
      sec('logging', t('استراتيجية الـ Logging', 'Logging strategy'), [
        ul(
          ["**Structured JSON** (pino عبر `nestjs-pino`) — الـ logs بتتقري بالـ machines (Loki، ELK، Datadog).", "**Structured JSON** (pino via `nestjs-pino`) — logs are read by machines (Loki, ELK, Datadog)."],
          ["**Correlation ID** في كل سطر: من `x-request-id` أو بيتولّد، وبيتنقل للـ jobs والـ messages.", "**Correlation ID** on every line: from `x-request-id` or generated, propagated into jobs and messages."],
          ["**Levels بمعنى**: `error` = حد لازم يتحرك، `warn` = غريب بس متعامل معاه، `info` = أحداث business، `debug` مقفول في production.", "**Meaningful levels**: `error` = someone must act, `warn` = odd but handled, `info` = business events, `debug` off in production."],
          ["**Redaction**: `authorization`، `cookie`، `password`، أرقام الكروت — مايتسجلوش أبداً.", "**Redaction**: `authorization`, `cookie`, `password`, card numbers — never logged."],
          ["**مفيش `console.log`** في الكود؛ inject الـ logger عشان الـ context والـ format.", "**No `console.log`** in code; inject the logger for context and format."],
        ),
        code('typescript', `
          LoggerModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (cfg: ConfigService) => ({
              pinoHttp: {
                level: cfg.get('LOG_LEVEL', 'info'),
                genReqId: (req, res) => {
                  const id = (req.headers['x-request-id'] as string) ?? randomUUID();
                  res.setHeader('x-request-id', id);
                  return id;
                },
                redact: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.cardNumber'],
                customProps: (req: any) => ({ userId: req.user?.id }),
                transport: cfg.get('NODE_ENV') === 'development' ? { target: 'pino-pretty' } : undefined,
              },
            }),
          })
        `, {
          notes: [
            [6, 'بنرجّع الـ ID في الـ response header عشان العميل والـ gateway يشوفوه.', 'We echo the ID in the response header so clients and gateways can see it.'],
            [11, '`redact` بيشتغل على مستوى pino قبل الكتابة — أأمن من إنك تفتكر تشيلها يدوي.', '`redact` works inside pino before writing — safer than remembering to strip manually.'],
            [13, '`pino-pretty` في الـ development بس؛ في production JSON خام (أسرع).', '`pino-pretty` only in development; raw JSON in production (faster).'],
          ],
        }),
      ]),
      sec('security', t('Security Checklist', 'Security checklist'), [
        table(
          [t('التهديد', 'Threat'), t('الحماية في Nest', 'Nest defence')],
          [t('Mass assignment', 'Mass assignment'), t('`ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`', '`ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`')],
          [t('Route من غير auth', 'Unprotected route'), t('JwtAuthGuard كـ `APP_GUARD` + `@Public()` decorator للاستثناءات (deny by default)', 'JwtAuthGuard as `APP_GUARD` + a `@Public()` decorator for exceptions (deny by default)')],
          ['IDOR', t('فحص الملكية في الـ service: `WHERE id = :id AND owner_id = :userId`', 'Ownership check in the service: `WHERE id = :id AND owner_id = :userId`')],
          ['Brute force / DoS', t('`@nestjs/throttler` + Redis storage، body size limit', '`@nestjs/throttler` + Redis storage, body size limit')],
          [t('Headers', 'Headers'), t('`helmet()`، CORS بـ allowlist مش `*` مع credentials', '`helmet()`, CORS allowlist rather than `*` with credentials')],
          ['SQL injection', t('parameters دايماً؛ ممنوع string concatenation في `query()`', 'Always parameters; no string concatenation in `query()`')],
          [t('تسريب بيانات', 'Data leakage'), t('response DTOs + `ClassSerializerInterceptor`؛ مفيش entity مباشرة', 'Response DTOs + `ClassSerializerInterceptor`; never return entities directly')],
          [t('Secrets', 'Secrets'), t('env vars متحققة بـ schema، secret manager في production، مفيش `.env` في Git', 'Schema-validated env vars, a secret manager in production, no `.env` in Git')],
          [t('Dependencies', 'Dependencies'), t('`npm audit` / Dependabot / Renovate في الـ CI', '`npm audit` / Dependabot / Renovate in CI')],
        ),
        code('typescript', `
          // deny-by-default: every route requires auth unless marked @Public()
          export const IS_PUBLIC = 'isPublic';
          export const Public = () => SetMetadata(IS_PUBLIC, true);

          @Injectable()
          export class JwtAuthGuard extends AuthGuard('jwt') {
            constructor(private readonly reflector: Reflector) { super(); }
            canActivate(ctx: ExecutionContext) {
              const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()]);
              return isPublic ? true : super.canActivate(ctx);
            }
          }
          // app.module.ts: providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }]
        `, {
          notes: [[13, 'الـ developer اللي بيضيف route جديد لازم **يقرر صراحة** إنه public — النسيان آمن.', 'A developer adding a route must **explicitly decide** it is public — forgetting is safe.']],
        }),
      ]),
      sec('performance', t('الأداء', 'Performance'), [
        ol(
          ["**قيس الأول**: p95 latency لكل route، و slow query log، و `clinic doctor` / `--cpu-prof`.", "**Measure first**: p95 latency per route, slow query log, and `clinic doctor` / `--cpu-prof`."],
          ["**الـ DB غالباً هي السبب**: N+1 queries، indexes ناقصة، `SELECT *` على جداول كبيرة، pagination بـ OFFSET كبير (استخدم keyset/cursor).", "**The DB is usually the culprit**: N+1 queries, missing indexes, `SELECT *` on large tables, large-OFFSET pagination (use keyset/cursor)."],
          ["**ماتبلوكش الـ event loop**: bcrypt sync، JSON ضخم، image processing → async APIs أو worker threads أو queue.", "**Do not block the event loop**: sync bcrypt, huge JSON, image processing → async APIs, worker threads or a queue."],
          ["**Caching**: cache-manager + Redis للـ reads الساخنة، مع invalidation واضح.", "**Caching**: cache-manager + Redis for hot reads, with clear invalidation."],
          ["**REQUEST scope بحذر**: بيعمل instance جديدة من الـ chain كله لكل request.", "**REQUEST scope sparingly**: it creates new instances of the whole chain per request."],
          ["**Fastify adapter** لو الـ throughput حرج (`@nestjs/platform-fastify`)، و compression على الـ reverse proxy مش في Node.", "**Fastify adapter** when throughput is critical (`@nestjs/platform-fastify`), and compression at the reverse proxy rather than in Node."],
        ),
        mistake(
          "إنك تعمل `await` جوه loop لـ requests مستقلة (`for (const id of ids) await fetch(id)`) — بيخلي الـ latency مجموع الكل. استخدم `Promise.all` (مع حد للتوازي زي `p-limit`).",
          "Awaiting inside a loop for independent requests (`for (const id of ids) await fetch(id)`) — latency becomes the sum of all. Use `Promise.all` (with a concurrency cap like `p-limit`).",
        ),
        best(
          "خلي الـ cross-cutting concerns في enhancers (filters، interceptors، guards) مسجلة globally، والـ business code نضيف منها — ده بالظبط الهدف من الـ request pipeline في Nest.",
          "Keep cross-cutting concerns in globally registered enhancers (filters, interceptors, guards), and keep business code free of them — that is exactly the point of Nest's request pipeline.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه الـ error response يحتوي `code` ثابت مع الـ message؟', 'Why include a stable `code` alongside the message in error responses?'),
        options: [t('للزينة', 'Decoration'), t('الـ frontend يعتمد عليه والـ message ممكن تتغير/تتترجم', 'The frontend can rely on it while messages change/translate'), t('للـ SEO', 'SEO'), t('Nest بيطلبه', 'Nest requires it')],
        answer: 1,
        explanation: t('الـ code عقد، الـ message للبشر.', 'The code is a contract; the message is for humans.'),
        difficulty: 'beginner',
      },
      {
        q: t('أحسن طريقة تمنع route جديد يتنسي من غير auth؟', 'Best way to prevent a new route from shipping without auth?'),
        options: [t('code review بس', 'Code review only'), t('global guard + `@Public()` للاستثناءات', 'A global guard + `@Public()` for exceptions'), t('Nginx', 'Nginx'), t('Swagger', 'Swagger')],
        answer: 1,
        explanation: t('deny by default.', 'Deny by default.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي سبب بطء الأكثر شيوعاً في APIs؟', 'Most common cause of slowness in APIs?'),
        options: [t('Nest نفسه', 'Nest itself'), t('الـ DB queries (N+1، indexes)', 'DB queries (N+1, indexes)'), t('TypeScript', 'TypeScript'), t('الـ decorators', 'Decorators')],
        answer: 1,
        explanation: t('الـ overhead بتاع الـ framework صغير جداً مقارنة بالـ I/O.', 'Framework overhead is tiny compared with I/O.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Timeout Interceptor عام', 'A global timeout interceptor'),
        difficulty: 'intermediate',
        requirements: [
          t('أي request ياخد أكتر من 5 ثواني يرجع 504 بـ code `REQUEST_TIMEOUT`', 'Any request over 5 seconds returns 504 with code `REQUEST_TIMEOUT`'),
          t('route تقدر تغيّر المدة بـ `@Timeout(30000)`', 'A route can override the duration with `@Timeout(30000)`'),
        ],
        solution: {
          lang: 'typescript',
          code: `export const Timeout = (ms: number) => SetMetadata('timeout', ms);

@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}
  intercept(ctx: ExecutionContext, next: CallHandler) {
    const ms = this.reflector.getAllAndOverride<number>('timeout', [ctx.getHandler(), ctx.getClass()]) ?? 5000;
    return next.handle().pipe(
      timeout(ms),
      catchError((err) => throwError(() =>
        err instanceof TimeoutError
          ? new GatewayTimeoutException({ code: 'REQUEST_TIMEOUT', message: \`Exceeded \${ms}ms\` })
          : err)),
    );
  }
}
// providers: [{ provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor }]`,
        },
        explanation: t('الـ interceptor بيلف الـ Observable بتاع الـ handler؛ الـ metadata بتسمح بـ override لكل route.', 'The interceptor wraps the handler Observable; metadata allows a per-route override.'),
      },
    ],
    interview: [
      {
        q: t('اوصف error-handling strategy لـ Nest API في production.', 'Describe an error-handling strategy for a production Nest API.'),
        a: t('Domain/application بترمي errors typed (AppError بـ code و status)، مفيش HttpException جوه الـ domain. Global `AllExceptionsFilter` بيحوّل أي حاجة لشكل موحد `{ error: { code, message, details, requestId } }`، بيخفي تفاصيل الـ 500، وبيعمل log بالـ level المناسب (4xx warn، 5xx error + alert). الـ validation errors بتتجمع في `details`. الـ codes متوثقة في Swagger.', 'Domain/application throw typed errors (AppError with code and status); no HttpException inside the domain. A global `AllExceptionsFilter` maps everything to a uniform `{ error: { code, message, details, requestId } }`, hides 500 details, and logs at the right level (4xx warn, 5xx error + alert). Validation errors are collected in `details`. Codes are documented in Swagger.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('API بطيء فجأة بعد release. خطواتك؟', 'An API suddenly got slow after a release. Your steps?'),
        a: t('أشوف الـ dashboards: أنهي routes و p95 من إمتى. أقارن بالـ release diff. أفحص slow query log و `EXPLAIN` للـ queries الجديدة (index ناقص، N+1 من relation جديدة). أشوف event loop lag (لو عالي = CPU blocking). لو محتاج، rollback الأول وبعدين التحقيق.', 'Check dashboards: which routes, p95, since when. Compare with the release diff. Inspect the slow query log and `EXPLAIN` new queries (missing index, N+1 from a new relation). Check event loop lag (high = CPU blocking). If needed, roll back first, investigate after.'),
        level: 'advanced',
        kind: 'debugging',
      },
    ],
    related: ['nestjs-architecture-structure', 'nestjs-advanced-logging-swagger', 'nestjs-deploy-observability', 'security'],
    realWorld: [
      t('الـ `requestId` في رسائل الخطأ بيقلل وقت حل تذاكر الـ support جداً.', '`requestId` in error messages drastically cuts support ticket resolution time.'),
      t('deny-by-default guards ممارسة قياسية في APIs البنوك.', 'Deny-by-default guards are standard practice in banking APIs.'),
    ],
  },
];

export default lessons;
