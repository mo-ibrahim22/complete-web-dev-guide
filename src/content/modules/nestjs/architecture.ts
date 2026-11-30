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
];

export default lessons;
