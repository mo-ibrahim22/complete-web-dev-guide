import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('المكونات الأساسية', 'Core Building Blocks');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────── 1
  {
    id: 'nestjs-modules-controllers-providers',
    title: t('Modules و Controllers و Providers: إزاي بيشتغلوا مع بعض', 'Modules, Controllers, and Providers Working Together'),
    summary: t(
      'الثلاثي الأساسي في أي تطبيق Nest: الـ module بيحدد الحدود، الـ controller بيستقبل HTTP، والـ provider/service فيه الـ logic — وإزاي الـ imports/exports بتربطهم.',
      'The core trio of every Nest app: the module draws boundaries, the controller receives HTTP, the provider/service holds logic — and how imports/exports connect them.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    group: G,
    prerequisites: ['nestjs-introduction'],
    objectives: [
      t('تكتب module كامل بـ controllers و providers و exports', 'Write a complete module with controllers, providers, and exports'),
      t('تفهم الـ encapsulation: ليه الـ provider مش متاح بره الـ module بتاعه', 'Understand encapsulation: why a provider is not visible outside its module'),
      t('تفرق بين provider و service', 'Distinguish a provider from a service'),
      t('تبني تطبيق صغير من 3 modules بتتكلم مع بعض', 'Build a small three-module app whose modules communicate'),
    ],
    sections: [
      sec('module', t('الـ Module: حدود الـ feature', 'The Module: a feature boundary'), [
        p(
          'الـ `@Module()` decorator بياخد object فيه 4 خصائص. الأهم إنك تفهم إن الـ module **encapsulated**: أي provider جوه مش شايفه حد بره إلا لو عملته `export`. ده بالظبط زي `private` و `public` بس على مستوى الـ feature كلها.',
          'The `@Module()` decorator takes an object with four properties. The key thing is that a module is **encapsulated**: no provider inside is visible outside unless you `export` it. It is exactly `private` versus `public`, but for an entire feature.',
        ),
        table(
          [t('الخاصية', 'Property'), t('معناها', 'Meaning')],
          ['providers', t('الـ classes/values اللي الـ container هينشئها جوه الـ module ده', 'Classes/values the container instantiates inside this module')],
          ['controllers', t('الـ controllers اللي هيتسجلوا كـ routes', 'Controllers to register as routes')],
          ['imports', t('modules تانية محتاج الـ exports بتاعتها', 'Other modules whose exports this module needs')],
          ['exports', t('الـ subset من الـ providers (أو modules) اللي مسموح للـ importers يستخدموه', 'The subset of providers (or modules) importers may use')],
        ),
        code('typescript', `
          // users/users.module.ts
          @Module({
            imports: [DatabaseModule],
            controllers: [UsersController],
            providers: [UsersService, UsersRepository, PasswordHasher],
            exports: [UsersService],
          })
          export class UsersModule {}
        `, {
          notes: [
            [3, 'محتاج الـ `DataSource` اللي `DatabaseModule` عامله export.', 'Needs the `DataSource` that `DatabaseModule` exports.'],
            [5, '`UsersRepository` و `PasswordHasher` private — تفاصيل داخلية.', '`UsersRepository` and `PasswordHasher` are private — internal details.'],
            [6, 'الـ public API بتاع الـ module ده هو `UsersService` بس.', 'This module\'s public API is `UsersService` only.'],
          ],
        }),
        info(
          'الـ modules في Nest **singletons**: لو `UsersModule` اتعمله import في 5 modules، هو instance واحد والـ `UsersService` instance واحد مشترك. ده مختلف عن Angular lazy modules.',
          'Modules in Nest are **singletons**: if `UsersModule` is imported by five modules, there is one module instance and one shared `UsersService` instance. This differs from Angular lazy modules.',
        ),
      ]),
      sec('controller-provider', t('الـ Controller والـ Provider والـ Service', 'Controller, provider, and service'), [
        p(
          'الـ **provider** هو أي حاجة الـ container يقدر يحقنها: class، قيمة، factory، أو alias. الـ **service** هو مجرد نوع شائع من الـ providers: class عليه `@Injectable()` وفيه business logic. يعني كل service هو provider، بس مش كل provider service (مثلًا config object أو DB connection).',
          'A **provider** is anything the container can inject: a class, a value, a factory, or an alias. A **service** is just a common kind of provider: an `@Injectable()` class holding business logic. Every service is a provider, but not every provider is a service (e.g. a config object or a DB connection).',
        ),
        code('typescript', `
          @Injectable()
          export class UsersService {
            constructor(
              private readonly repo: UsersRepository,
              private readonly hasher: PasswordHasher,
            ) {}

            async register(email: string, password: string) {
              if (await this.repo.findByEmail(email)) {
                throw new ConflictException('Email already registered');
              }
              const hash = await this.hasher.hash(password);
              return this.repo.create({ email, passwordHash: hash });
            }
          }

          @Controller('users')
          export class UsersController {
            constructor(private readonly users: UsersService) {}

            @Post()
            register(@Body() dto: CreateUserDto) {
              return this.users.register(dto.email, dto.password);
            }
          }
        `, {
          notes: [
            [10, 'الـ service بيرمي HTTP exception جاهز — Nest بيحوله 409 تلقائيًا.', 'The service throws a built-in HTTP exception — Nest turns it into a 409 automatically.'],
            [19, 'الـ controller رفيع: يستقبل، يفوض، يرجع. مفيش SQL ولا hashing هنا.', 'The controller is thin: receive, delegate, return. No SQL or hashing here.'],
          ],
          output: `
            POST /users {"email":"a@b.com","password":"secret123"}
            201 Created {"id":1,"email":"a@b.com"}
            POST /users (same email again)
            409 Conflict {"statusCode":409,"message":"Email already registered","error":"Conflict"}
          `,
        }),
        tip(
          'سؤال للتصميم: لو الـ endpoint ده اتنادى من CLI command أو queue job بدل HTTP، هل الكود هيشتغل من غير تعديل؟ لو آه، الـ logic في المكان الصح (الـ service).',
          'Design check: if this endpoint were invoked from a CLI command or queue job instead of HTTP, would the code work unchanged? If yes, the logic is in the right place (the service).',
        ),
      ]),
      sec('together', t('إزاي بيشتغلوا مع بعض في تطبيق حقيقي', 'How they work together in a real app'), [
        diagram(`
          flowchart LR
            subgraph AppModule
              direction LR
              subgraph OrdersModule
                OC["OrdersController"] --> OS["OrdersService"]
              end
              subgraph UsersModule
                US["UsersService"]:::exp
                UR["UsersRepository"]
                US --> UR
              end
              subgraph PaymentsModule
                PS["PaymentsService"]:::exp
                SG["StripeGateway"]
                PS --> SG
              end
            end
            OS -->|"allowed: exported"| US
            OS -->|"allowed: exported"| PS
            OS -.->|"NOT allowed: private"| UR
            classDef exp stroke-width:3px
        `, t('OrdersModule بيعمل import لـ UsersModule و PaymentsModule ويستخدم اللي exported بس.', 'OrdersModule imports UsersModule and PaymentsModule and uses only what they export.')),
        code('typescript', `
          @Module({
            imports: [UsersModule, PaymentsModule],
            controllers: [OrdersController],
            providers: [OrdersService],
          })
          export class OrdersModule {}

          @Injectable()
          export class OrdersService {
            constructor(
              private readonly users: UsersService,
              private readonly payments: PaymentsService,
            ) {}

            async checkout(userId: number, cart: CartItem[]) {
              const user = await this.users.findById(userId);
              const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
              const charge = await this.payments.charge(user.stripeCustomerId, total);
              return { orderId: charge.id, total };
            }
          }

          @Module({ imports: [UsersModule, PaymentsModule, OrdersModule] })
          export class AppModule {}
        `, {
          notes: [
            [2, 'من غير الـ import ده، الـ container مش هيلاقي `UsersService` وهيرمي error وقت الـ bootstrap.', 'Without this import the container cannot find `UsersService` and throws at bootstrap.'],
            [23, 'الـ AppModule بيجمع الـ features بس — مفيش logic.', 'AppModule only composes features — no logic.'],
          ],
        }),
        code('text', `
          Error: Nest can't resolve dependencies of the OrdersService (?, PaymentsService).
          Please make sure that the argument UsersService at index [0] is available in the OrdersModule context.

          Potential solutions:
          - Is OrdersModule a valid NestJS module?
          - If UsersService is a provider, is it part of the current OrdersModule?
          - If UsersService is exported from a separate @Module, is that module imported within OrdersModule?
        `, { title: t('أشهر error في Nest — اقراه كويس', 'The most common Nest error — read it carefully') }),
        p(
          'الـ `?` في الـ error بيقولك بالظبط أنهي parameter (index 0) مش لاقيه. 90% من المرات الحل: إما نسيت `exports` في الـ module الأصلي، أو نسيت `imports` في الـ module اللي بيستخدمه.',
          'The `?` in the message tells you exactly which parameter (index 0) is missing. 90% of the time the fix is either a missing `exports` in the source module or a missing `imports` in the consuming module.',
        ),
      ]),
      sec('comparison', t('مقارنة بـ Express و Laravel و Angular', 'Comparison with Express, Laravel, and Angular'), [
        table(
          [t('المفهوم', 'Concept'), 'Nest', 'Express', 'Laravel', 'Angular'],
          [t('حدود الـ feature', 'Feature boundary'), '@Module', t('folder + `express.Router()`', 'Folder + `express.Router()`'), 'Service Provider', 'NgModule / standalone'],
          [t('إخفاء التفاصيل', 'Hiding details'), 'exports', t('مفيش (أي ملف يعمل import لأي ملف)', 'None (any file can import any file)'), t('مفيش على مستوى الـ container', 'None at container level'), 'exports'],
          [t('الـ wiring', 'Wiring'), t('container تلقائي', 'Automatic container'), t('بإيدك', 'Manual'), t('auto-wiring بالـ type-hints', 'Auto-wiring via type hints'), t('container تلقائي', 'Automatic container')],
        ),
        mistake(
          'إنك تحط نفس الـ service في `providers` بتاع module تاني بدل ما تعمل import للـ module بتاعه. ده بيعمل **instance تاني** مستقل — لو فيه state أو cache هيبقوا متفرقين.',
          'Listing the same service in another module\'s `providers` instead of importing its module. That creates a **second, independent instance** — any state or cache diverges.',
        ),
        best(
          'export أقل حاجة ممكنة. لو module بيعمل export لـ 10 providers غالبًا محتاج يتقسم أو يتعمله facade service.',
          'Export as little as possible. A module exporting ten providers probably needs splitting or a facade service.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('provider موجود في `providers` بتاع `UsersModule` بس مش في `exports`. `OrdersModule` عامل import لـ `UsersModule`. ينفع يحقنه؟', 'A provider is in `UsersModule.providers` but not in `exports`. `OrdersModule` imports `UsersModule`. Can it inject the provider?'),
        options: [t('آه', 'Yes'), t('لأ، هيطلع error وقت الـ bootstrap', 'No, bootstrap fails with an error'), t('آه بس instance جديد', 'Yes, but a new instance'), t('في الـ runtime بس', 'Only at runtime')],
        answer: 1,
        explanation: t('الـ providers private افتراضيًا؛ الـ exports هي الـ public API.', 'Providers are private by default; exports are the public API.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه اللي يحصل لو حطيت `UsersService` في providers بتاع module تاني كمان؟', 'What happens if you also list `UsersService` in another module\'s providers?'),
        options: [t('error', 'An error'), t('instance تاني مستقل', 'A second independent instance'), t('نفس الـ instance', 'The same instance'), t('Nest بيتجاهله', 'Nest ignores it')],
        answer: 1,
        explanation: t('كل module بينشئ الـ providers اللي في الـ `providers` array بتاعته.', 'Each module instantiates the providers in its own `providers` array.'),
        difficulty: 'intermediate',
      },
      {
        q: t('فين المكان الصح لـ logic بيتحقق إن الإيميل مش متكرر؟', 'Where should the "email not already taken" logic live?'),
        options: [t('الـ controller', 'The controller'), t('الـ service', 'The service'), t('الـ module', 'The module'), t('main.ts', 'main.ts')],
        answer: 1,
        explanation: t('business rule، فمكانها الـ service عشان تتعاد من أي entry point.', 'It is a business rule, so it belongs in the service for reuse from any entry point.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('3 modules بيتكلموا', 'Three communicating modules'),
        difficulty: 'intermediate',
        requirements: [
          t('`CatalogModule` فيه `ProductsService.findById(id)` ومعمول export', '`CatalogModule` exports `ProductsService.findById(id)`'),
          t('`CartModule` بيستخدمه عشان يحسب الـ total', '`CartModule` uses it to compute the total'),
          t('`POST /cart/total` بياخد `[{productId, qty}]` ويرجع `{ total }`', '`POST /cart/total` takes `[{productId, qty}]` and returns `{ total }`'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Injectable()
export class ProductsService {
  private items = new Map([[1, { id: 1, price: 100 }], [2, { id: 2, price: 50 }]]);
  findById(id: number) {
    const p = this.items.get(id);
    if (!p) throw new NotFoundException('Product ' + id + ' not found');
    return p;
  }
}
@Module({ providers: [ProductsService], exports: [ProductsService] })
export class CatalogModule {}

@Injectable()
export class CartService {
  constructor(private readonly products: ProductsService) {}
  total(lines: { productId: number; qty: number }[]) {
    return { total: lines.reduce((s, l) => s + this.products.findById(l.productId).price * l.qty, 0) };
  }
}
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}
  @Post('total') total(@Body() lines: { productId: number; qty: number }[]) { return this.cart.total(lines); }
}
@Module({ imports: [CatalogModule], controllers: [CartController], providers: [CartService] })
export class CartModule {}`,
        },
        explanation: t('`CartModule` عارف `ProductsService` بس عن طريق الـ import والـ export — لو شلت أي واحد منهم الـ bootstrap هيفشل برسالة واضحة.', '`CartModule` sees `ProductsService` only through import + export — remove either and bootstrap fails with a clear message.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين provider و service في Nest؟', 'What is the difference between a provider and a service in Nest?'),
        a: t('الـ provider مفهوم الـ container: أي token ليه recipe (class/value/factory/alias). الـ service convention: class `@Injectable()` فيه business logic. كل service provider.', 'Provider is the container concept: any token with a recipe (class/value/factory/alias). Service is a convention: an `@Injectable()` class with business logic. Every service is a provider.'),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('الـ module encapsulation بيساعد إزاي في scaling الفريق؟', 'How does module encapsulation help a team scale?'),
        a: t('كل فريق يملك module بـ public API صغيرة (exports). يقدر يغير الـ internals (repository، caching) من غير ما يكسر حد، والـ dependencies بين الـ features ظاهرة في `imports` فتقدر تشوف الـ coupling وتمنع الـ cycles. وده بيسهل بعدين فصل module لـ microservice.', 'Each team owns a module with a small public API (exports). Internals (repository, caching) can change without breaking anyone, and cross-feature dependencies are explicit in `imports`, so coupling is visible and cycles preventable. It also eases later extraction into a microservice.'),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-dependency-injection', 'nestjs-dynamic-modules-circular-deps', 'nestjs-controllers-routing'],
    realWorld: [
      t('في monolith كبير، كل bounded context (billing، catalog، identity) module مستقل بـ owner واضح.', 'In a large monolith, each bounded context (billing, catalog, identity) is a module with a clear owner.'),
      t('أدوات زي `madge` أو `nestjs-spelunker` بترسم graph الـ modules عشان تكتشف coupling زيادة.', 'Tools like `madge` or `nestjs-spelunker` graph modules to detect excess coupling.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 2
  {
    id: 'nestjs-dependency-injection',
    title: t('Dependency Injection والـ IoC Container', 'Dependency Injection and the IoC Container'),
    summary: t(
      'يعني إيه Inversion of Control، إزاي الـ container بيحل الـ dependencies خطوة بخطوة، والـ constructor injection بيشتغل إزاي بالـ reflect-metadata.',
      'What Inversion of Control means, how the container resolves dependencies step by step, and how constructor injection works via reflect-metadata.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: G,
    prerequisites: ['nestjs-modules-controllers-providers'],
    objectives: [
      t('تشرح DI و IoC بمثال قبل/بعد', 'Explain DI and IoC with a before/after example'),
      t('تتبع خطوات الـ resolution في الـ container', 'Trace the container\'s resolution steps'),
      t('تفهم الـ tokens وليه الـ class هو token', 'Understand tokens and why a class is a token'),
      t('تقارن بـ Laravel Service Container و Angular injector', 'Compare with Laravel\'s Service Container and Angular\'s injector'),
    ],
    sections: [
      sec('what', t('DI و IoC يعني إيه؟', 'What are DI and IoC?'), [
        p(
          'تخيل مطعم: الشيف مش بيروح السوق يشتري الطماطم بنفسه — حد تاني بيجيبهاله على الترابيزة. ده **Inversion of Control**: الـ class مش بيتحكم في إنشاء الحاجات اللي محتاجها؛ حد تاني (الـ container) بيعملها ويديهاله. والـ **Dependency Injection** هو الأسلوب: بتديله الـ dependencies من بره، غالبًا في الـ constructor.',
          'Picture a restaurant: the chef does not go to the market for tomatoes — someone places them on the counter. That is **Inversion of Control**: a class does not control the creation of what it needs; someone else (the container) creates it and hands it over. **Dependency Injection** is the technique: dependencies are supplied from outside, usually through the constructor.',
        ),
        code('typescript', `
          // ❌ Without DI: tight coupling
          class OrdersService {
            private payments = new StripePaymentsService(process.env.STRIPE_KEY!);
            private mailer = new SmtpMailer('smtp.example.com');
          }

          // ✅ With DI: dependencies come from outside
          @Injectable()
          class OrdersService {
            constructor(
              private readonly payments: PaymentsService,
              private readonly mailer: Mailer,
            ) {}
          }
        `, {
          notes: [
            [3, 'الـ class عارف الـ implementation بالظبط ومحتاج الـ secret — مستحيل تختبره من غير Stripe حقيقي.', 'The class knows the exact implementation and needs the secret — impossible to test without real Stripe.'],
            [11, 'الـ class بيعلن **محتاج إيه** بس. مين اللي يوفره وإزاي ده شغل الـ container.', 'The class only declares **what it needs**. Who provides it and how is the container\'s job.'],
          ],
        }),
        ul(
          ['**Testability:** في الـ test بتدي fake بدل الحقيقي.', '**Testability:** pass a fake instead of the real thing in tests.'],
          ['**Swap implementations:** Stripe ← Paymob بتغيير سطر في الـ module.', '**Swap implementations:** Stripe → Paymob by changing one line in the module.'],
          ['**Lifetime management:** الـ container بيقرر singleton ولا per-request.', '**Lifetime management:** the container decides singleton or per-request.'],
          ['**Single place for wiring:** الـ module هو الـ composition root.', '**Single place for wiring:** the module is the composition root.'],
        ),
      ]),
      sec('resolution', t('الـ container بيحل الـ dependencies إزاي', 'How the container resolves dependencies'), [
        p(
          'الـ container عبارة عن `Map` لكل module: **token ← InstanceWrapper** (فيه الـ recipe والـ instance لما يتعمل). لما يحتاج يعمل `OrdersController`:',
          'The container is a `Map` per module: **token → InstanceWrapper** (holding the recipe and, once built, the instance). To build `OrdersController`:',
        ),
        diagram(`
          sequenceDiagram
            participant IL as InstanceLoader
            participant INJ as Injector
            participant M as OrdersModule providers
            participant X as Imported module exports
            IL->>INJ: loadController OrdersController
            INJ->>INJ: Reflect.getMetadata design:paramtypes = [OrdersService]
            INJ->>M: lookup token OrdersService
            M-->>INJ: found, not yet instantiated
            INJ->>INJ: paramtypes of OrdersService = [UsersService]
            INJ->>M: lookup UsersService
            M-->>INJ: not found
            INJ->>X: lookup in exports of UsersModule
            X-->>INJ: UsersService instance, singleton cached
            INJ->>INJ: new OrdersService with UsersService
            INJ->>INJ: new OrdersController with OrdersService
            INJ-->>IL: done, cached in InstanceWrapper
        `, t('الـ resolution depth-first: الـ dependencies بتتعمل الأول، وكل singleton بيتعمل مرة واحدة ويتخزن.', 'Resolution is depth-first: dependencies are built first, and each singleton is built once and cached.')),
        ol(
          ['يقرا `design:paramtypes` (أو `self:paramtypes` لو استخدمت `@Inject(TOKEN)`).', 'Read `design:paramtypes` (or `self:paramtypes` when `@Inject(TOKEN)` is used).'],
          ['لكل token: يدور في providers الـ module الحالي.', 'For each token: search the current module\'s providers.'],
          ['لو مش موجود: يدور في الـ exports بتاعة كل imported module (وفي الـ global modules).', 'If absent: search the exports of each imported module (and global modules).'],
          ['لو لقاه ومش متعمل: يعمله recursively بنفس الخطوات.', 'If found but not built: build it recursively with the same steps.'],
          ['لو ملقاهوش: يرمي `UnknownDependenciesException` (الـ error اللي فيه `?`).', 'If not found: throw `UnknownDependenciesException` (the error with the `?`).'],
        ),
      ]),
      sec('tokens', t('الـ Tokens والـ @Inject والـ @Optional', 'Tokens, @Inject, and @Optional'), [
        p(
          'الـ token هو "المفتاح" اللي بيتخزن بيه الـ provider. لما تكتب `providers: [UsersService]` ده اختصار لـ `{ provide: UsersService, useClass: UsersService }`. الـ token ممكن يكون class أو string أو Symbol أو `InjectionToken`. لو مش class، لازم `@Inject(token)` لأن الـ type metadata مش هتنفع.',
          'A token is the "key" a provider is stored under. `providers: [UsersService]` is shorthand for `{ provide: UsersService, useClass: UsersService }`. A token can be a class, string, Symbol, or abstract class. If it is not a class, you need `@Inject(token)` because type metadata will not help.',
        ),
        code('typescript', `
          export const CLOCK = Symbol('CLOCK');
          export interface Clock { now(): Date }

          @Module({
            providers: [{ provide: CLOCK, useValue: { now: () => new Date() } satisfies Clock }],
            exports: [CLOCK],
          })
          export class ClockModule {}

          @Injectable()
          export class InvoiceService {
            constructor(
              @Inject(CLOCK) private readonly clock: Clock,
              @Optional() private readonly audit?: AuditService,
            ) {}

            issue() {
              this.audit?.record('invoice.issued');
              return { issuedAt: this.clock.now().toISOString() };
            }
          }
        `, {
          notes: [
            [1, 'Symbol مضمون إنه فريد — أحسن من string اللي ممكن يتصادم.', 'A Symbol is guaranteed unique — better than a string that might collide.'],
            [13, 'الـ interface `Clock` اتمسح في الـ compile، فلازم نقول للـ container الـ token صراحة.', 'The `Clock` interface is erased at compile time, so the token must be stated explicitly.'],
            [14, '`@Optional()`: لو مفيش provider بيحقن `undefined` بدل ما يرمي error.', '`@Optional()`: injects `undefined` instead of throwing if no provider exists.'],
          ],
          output: '{"issuedAt":"2026-11-29T10:00:00.000Z"}',
        }),
        tip(
          'Pattern شائع: استخدم **abstract class** كـ token بدل interface + Symbol. الـ abstract class موجود في الـ runtime فمش محتاج `@Inject`: `{ provide: PaymentGateway, useClass: StripeGateway }` وبعدين `constructor(private gw: PaymentGateway)`.',
          'Common pattern: use an **abstract class** as the token instead of interface + Symbol. Abstract classes exist at runtime, so no `@Inject` is needed: `{ provide: PaymentGateway, useClass: StripeGateway }` then `constructor(private gw: PaymentGateway)`.',
        ),
        p(
          'وفيه كمان **property injection** (`@Inject(TOKEN) private readonly x: X` على property)، بس استخدمه بس في base classes اللي مش عايز تجبر الـ subclasses تمرر params لـ `super()`. الـ constructor injection أوضح وأسهل في الـ testing.',
          'There is also **property injection** (`@Inject(TOKEN) private readonly x: X` on a property), but reserve it for base classes where you do not want subclasses passing params to `super()`. Constructor injection is clearer and easier to test.',
        ),
      ]),
      sec('compare', t('مقارنة بـ Laravel و Angular', 'Comparison with Laravel and Angular'), [
        table(
          [t('الجانب', 'Aspect'), 'Nest', 'Laravel Service Container', 'Angular'],
          [t('مصدر الـ type', 'Type source'), t('`design:paramtypes` من tsc', '`design:paramtypes` from tsc'), t('PHP Reflection على الـ type-hints', 'PHP Reflection on type hints'), t('`inject()` أو constructor metadata', '`inject()` or constructor metadata')],
          [t('الـ default lifetime', 'Default lifetime'), 'singleton', t('transient (`bind`) إلا لو `singleton`', 'Transient (`bind`) unless `singleton`'), t('singleton لكل injector', 'Singleton per injector')],
          [t('التسجيل', 'Registration'), t('`providers` في module', '`providers` in a module'), t('`$this->app->bind()` في Service Provider', '`$this->app->bind()` in a Service Provider'), t('`providers` أو `providedIn`', '`providers` or `providedIn`')],
          [t('الـ scoping', 'Scoping'), t('module encapsulation', 'Module encapsulation'), t('global container واحد', 'One global container'), t('injector hierarchy', 'Injector hierarchy')],
          [t('امتى بيحل', 'When resolved'), t('كله وقت الـ bootstrap (eager)', 'All at bootstrap (eager)'), t('lazy وقت الطلب', 'Lazily on demand'), t('lazy', 'Lazy')],
        ),
        info(
          'الـ eager resolution في Nest ميزة: أي dependency ناقصة بتكتشفها **وقت التشغيل** مش وقت ما user يضرب endpoint معين الساعة 3 الفجر.',
          'Nest\'s eager resolution is a feature: any missing dependency is found **at startup**, not when a user hits a particular endpoint at 3 a.m.',
        ),
        mistake(
          'إنك تعمل `import { usersService } from \'./users.service\'` كـ module-level singleton بطريقة Express جوه مشروع Nest. كده بتهرب من الـ container ومش هتقدر تعمله override في الـ tests.',
          'Importing a module-level singleton Express-style (`import { usersService } from \'./users.service\'`) in a Nest project. You bypass the container and cannot override it in tests.',
        ),
        best(
          'اعتمد على abstractions في الحدود الخارجية (payment، email، storage) وعلى concrete classes جوه الـ feature. مش كل class محتاج interface.',
          'Depend on abstractions at external boundaries (payments, email, storage) and on concrete classes inside a feature. Not every class needs an interface.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`providers: [UsersService]` اختصار لإيه؟', 'What is `providers: [UsersService]` shorthand for?'),
        options: [t('`{ provide: UsersService, useValue: UsersService }`', '`{ provide: UsersService, useValue: UsersService }`'), t('`{ provide: UsersService, useClass: UsersService }`', '`{ provide: UsersService, useClass: UsersService }`'), t('`{ provide: \'UsersService\', useFactory: ... }`', '`{ provide: \'UsersService\', useFactory: ... }`'), t('مش اختصار لحاجة', 'Nothing')],
        answer: 1,
        explanation: t('الـ class نفسه هو الـ token والـ recipe.', 'The class is both the token and the recipe.'),
        difficulty: 'beginner',
      },
      {
        q: t('محتاج تحقن Symbol token. تعمل إيه؟', 'You need to inject a Symbol token. What do you do?'),
        options: [t('تكتب الـ type بس', 'Write the type only'), t('تستخدم `@Inject(TOKEN)` على الـ parameter', 'Use `@Inject(TOKEN)` on the parameter'), t('تستخدم `@Optional()`', 'Use `@Optional()`'), t('مستحيل', 'Impossible')],
        answer: 1,
        explanation: t('الـ type metadata مش هيكون فيه الـ Symbol، فلازم تحدده صراحة.', 'The type metadata cannot carry the Symbol, so you must specify it.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه Nest بيحل كل الـ dependencies وقت الـ bootstrap؟', 'Why does Nest resolve all dependencies at bootstrap?'),
        options: [t('عشان يوفر memory', 'To save memory'), t('عشان الأخطاء تظهر بدري والـ singletons تبقى جاهزة', 'So errors surface early and singletons are ready'), t('عشان Express بيطلب كده', 'Because Express requires it'), t('مش بيعمل كده', 'It does not')],
        answer: 1,
        explanation: t('fail-fast + مفيش تكلفة إنشاء أثناء الـ requests.', 'Fail fast, and no construction cost during requests.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('بدّل الـ payment gateway', 'Swap the payment gateway'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل abstract class `PaymentGateway` فيه `charge(amount: number): Promise<string>`', 'Create abstract class `PaymentGateway` with `charge(amount: number): Promise<string>`'),
          t('اعمل `StripeGateway` و `FakeGateway`', 'Create `StripeGateway` and `FakeGateway`'),
          t('الـ module يختار `FakeGateway` لو `NODE_ENV === \'test\'`', 'The module picks `FakeGateway` when `NODE_ENV === \'test\'`'),
        ],
        solution: {
          lang: 'typescript',
          code: `export abstract class PaymentGateway {
  abstract charge(amount: number): Promise<string>;
}
@Injectable() export class StripeGateway extends PaymentGateway {
  async charge(amount: number) { return 'ch_live_' + amount; }
}
@Injectable() export class FakeGateway extends PaymentGateway {
  async charge(amount: number) { return 'ch_fake_' + amount; }
}
@Module({
  providers: [{
    provide: PaymentGateway,
    useClass: process.env.NODE_ENV === 'test' ? FakeGateway : StripeGateway,
  }],
  exports: [PaymentGateway],
})
export class PaymentsModule {}

@Injectable()
export class CheckoutService {
  constructor(private readonly gateway: PaymentGateway) {}
  pay(total: number) { return this.gateway.charge(total); }
}`,
        },
        explanation: t('`CheckoutService` مش عارف أنهي implementation بيستخدم — الـ module هو الـ composition root الوحيد اللي بيقرر.', '`CheckoutService` does not know which implementation it uses — the module is the only composition root that decides.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين DI و IoC.', 'Explain the difference between DI and IoC.'),
        a: t('IoC مبدأ عام: الـ framework بيتحكم في الـ flow والإنشاء بدل كودك ("don\'t call us, we\'ll call you"). DI تطبيق محدد للمبدأ ده على الـ dependencies: الـ class بياخدها من بره. Nest بيطبق IoC في الاتنين: بينادي الـ handlers بتاعتك، وبيحقن الـ dependencies.', 'IoC is a general principle: the framework controls flow and creation instead of your code ("don\'t call us, we\'ll call you"). DI is a specific application of it to dependencies: a class receives them from outside. Nest applies IoC in both ways: it calls your handlers and injects your dependencies.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه ماينفعش تحقن interface في Nest مباشرة؟ وإيه البدائل؟', 'Why can you not inject an interface directly in Nest, and what are the alternatives?'),
        a: t('TypeScript بيمسح الـ interfaces، فالـ `design:paramtypes` بيكتب `Object`. البدائل: Symbol/string token مع `@Inject(TOKEN)`، أو abstract class كـ token لأنه موجود في الـ runtime.', 'TypeScript erases interfaces, so `design:paramtypes` records `Object`. Alternatives: a Symbol/string token with `@Inject(TOKEN)`, or an abstract class as the token since it exists at runtime.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `{ provide: PaymentGateway, useClass: StripeGateway } // abstract class token
constructor(private readonly gw: PaymentGateway) {}` },
      },
      {
        q: t('قارن Nest DI بـ Laravel Service Container.', 'Compare Nest DI with Laravel\'s Service Container.'),
        a: t('الاتنين بيعملوا auto-wiring بالـ types. Laravel container واحد global، lazy، والـ default transient. Nest عنده containers per module بـ encapsulation، eager resolution وقت الـ bootstrap، والـ default singleton. في Laravel بتسجل في Service Provider بـ `bind/singleton`، وفي Nest في `providers`.', 'Both auto-wire by type. Laravel has one global, lazy container with transient defaults. Nest has per-module containers with encapsulation, eager resolution at bootstrap, and singleton defaults. Laravel registers via `bind/singleton` in a Service Provider; Nest via `providers`.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-custom-providers-scopes', 'nestjs-decorators-metadata', 'nestjs-internals-lifecycle', 'laravel', 'angular', 'se-principles'],
    realWorld: [
      t('تبديل S3 بـ local disk storage في الـ development بـ `useClass` واحد.', 'Swapping S3 for local-disk storage in development with a single `useClass`.'),
      t('في الـ tests بتستخدم `overrideProvider(PaymentGateway).useValue(fake)` من غير ما تلمس الكود.', 'In tests, `overrideProvider(PaymentGateway).useValue(fake)` without touching production code.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 3
  {
    id: 'nestjs-decorators-metadata',
    title: t('الـ Decorators والـ Metadata والـ Reflection والـ Custom Decorators', 'Decorators, Metadata, Reflection, and Custom Decorators'),
    summary: t(
      'الـ decorator في Nest مش سحر: هو function بتكتب metadata على class أو method، والـ framework بيقراها بعدين بالـ Reflector. هتعمل param decorators و metadata decorators و composed decorators.',
      'A Nest decorator is not magic: it is a function that writes metadata onto a class or method, which the framework later reads via the Reflector. You will build param, metadata, and composed decorators.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: G,
    prerequisites: ['nestjs-dependency-injection'],
    objectives: [
      t('تفهم أنواع الـ decorators (class، method، property، parameter)', 'Understand the decorator kinds (class, method, property, parameter)'),
      t('تقرا وتكتب metadata بـ `Reflect` و `Reflector`', 'Read and write metadata with `Reflect` and `Reflector`'),
      t('تعمل `@CurrentUser()` بـ `createParamDecorator`', 'Build `@CurrentUser()` with `createParamDecorator`'),
      t('تعمل composed decorators بـ `applyDecorators`', 'Build composed decorators with `applyDecorators`'),
    ],
    sections: [
      sec('what', t('الـ decorator بيعمل إيه فعلًا؟', 'What does a decorator actually do?'), [
        p(
          'الـ decorator في TypeScript (الـ legacy version اللي Nest بيستخدمها) هو function بتتنادى **مرة واحدة وقت تعريف الـ class**، مش وقت كل request. معظم decorators في Nest مش بتغير سلوك الكود — بتلزق **metadata** بس. `@Get(\':id\')` مثلًا بيكتب `path = \':id\'` و `method = GET` على الـ method، وبعدين الـ `RouterExplorer` بيقراهم.',
          'A TypeScript decorator (the legacy flavor Nest uses) is a function invoked **once at class-definition time**, not on every request. Most Nest decorators do not change behavior — they only attach **metadata**. `@Get(\':id\')`, for example, writes `path = \':id\'` and `method = GET` onto the method, and the `RouterExplorer` reads them later.',
        ),
        code('typescript', `
          import 'reflect-metadata';

          // A hand-written equivalent of @Get(path)
          function MyGet(path: string): MethodDecorator {
            return (target, key, descriptor) => {
              Reflect.defineMetadata('path', path, descriptor.value!);
              Reflect.defineMetadata('method', 'GET', descriptor.value!);
            };
          }

          class CatsController {
            @MyGet(':id')
            findOne() {}
          }

          const handler = CatsController.prototype.findOne;
          console.log(Reflect.getMetadata('path', handler), Reflect.getMetadata('method', handler));
        `, {
          notes: [
            [4, 'decorator factory: function بترجع الـ decorator الحقيقي — عشان كده بتكتب `@Get()` بأقواس.', 'Decorator factory: a function returning the real decorator — that is why you write `@Get()` with parentheses.'],
            [6, 'الـ metadata بتتخزن على الـ function object نفسه في WeakMap داخلي بتاع reflect-metadata.', 'Metadata is stored against the function object in reflect-metadata\'s internal WeakMap.'],
          ],
          output: ':id GET',
        }),
        table(
          [t('النوع', 'Kind'), t('أمثلة في Nest', 'Nest examples'), t('بيستقبل', 'Receives')],
          ['Class', '@Module, @Controller, @Injectable, @Catch', 'constructor'],
          ['Method', '@Get, @Post, @UseGuards, @HttpCode, @SetMetadata', 'target, key, descriptor'],
          ['Parameter', '@Body, @Param, @Query, @Inject, @Optional', 'target, key, index'],
          ['Property', '@Inject (property injection), @Prop (Mongoose)', 'target, key'],
        ),
      ]),
      sec('reflector', t('الـ Reflector و SetMetadata', 'The Reflector and SetMetadata'), [
        p(
          'Nest بيديك طريقة نظيفة تلزق metadata (`Reflector.createDecorator` أو `SetMetadata`) وتقراها في guard أو interceptor بالـ `Reflector` service. ده أساس أي feature زي `@Roles()` أو `@Public()`.',
          'Nest gives you a clean way to attach metadata (`Reflector.createDecorator` or `SetMetadata`) and read it in a guard or interceptor via the `Reflector` service. This underpins features like `@Roles()` or `@Public()`.',
        ),
        code('typescript', `
          import { Reflector } from '@nestjs/core';
          import { SetMetadata } from '@nestjs/common';

          // Option A — strongly typed (recommended)
          export const Roles = Reflector.createDecorator<Role[]>();

          // Option B — classic key/value
          export const IS_PUBLIC = 'isPublic';
          export const Public = () => SetMetadata(IS_PUBLIC, true);

          @Injectable()
          export class AuthGuard implements CanActivate {
            constructor(private readonly reflector: Reflector) {}

            canActivate(ctx: ExecutionContext) {
              const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
                ctx.getHandler(),
                ctx.getClass(),
              ]);
              if (isPublic) return true;
              const roles = this.reflector.get(Roles, ctx.getHandler());
              // ... check user + roles
              return true;
            }
          }
        `, {
          notes: [
            [5, '`createDecorator` بيرجع decorator والـ key في نفس الوقت، مع type للـ value.', '`createDecorator` returns both the decorator and its key, with a typed value.'],
            [16, '`getAllAndOverride`: يدور على الـ method الأول، ولو مفيش يرجع للـ class. الـ method بيكسب.', '`getAllAndOverride`: checks the method first, falls back to the class. Method wins.'],
            [20, '`get(Roles, handler)` بيرجع `Role[] | undefined` بالـ type الصح من غير generic.', '`get(Roles, handler)` returns `Role[] | undefined` with the correct type, no generic needed.'],
          ],
        }),
        table(
          [t('Method في Reflector', 'Reflector method'), t('بيعمل إيه', 'Behavior')],
          ['get(key, target)', t('من target واحد', 'From a single target')],
          ['getAllAndOverride(key, [handler, class])', t('أول قيمة موجودة (الـ handler بيغلب)', 'First defined value (handler overrides)')],
          ['getAllAndMerge(key, [handler, class])', t('يدمج arrays/objects من الاتنين', 'Merges arrays/objects from both')],
        ),
      ]),
      sec('param-decorators', t('Custom param decorators', 'Custom param decorators'), [
        code('typescript', `
          import { createParamDecorator, ExecutionContext } from '@nestjs/common';

          export interface JwtUser { sub: number; email: string; roles: Role[] }

          export const CurrentUser = createParamDecorator(
            (field: keyof JwtUser | undefined, ctx: ExecutionContext) => {
              const request = ctx.switchToHttp().getRequest<{ user?: JwtUser }>();
              const user = request.user;
              return field ? user?.[field] : user;
            },
          );

          @Controller('me')
          export class ProfileController {
            @Get()
            profile(@CurrentUser() user: JwtUser) {
              return user;
            }

            @Get('id')
            myId(@CurrentUser('sub') id: number) {
              return { id };
            }
          }
        `, {
          notes: [
            [6, 'الـ `field` هو الـ argument اللي بتكتبه جوه `@CurrentUser(\'sub\')`.', '`field` is the argument passed as in `@CurrentUser(\'sub\')`.'],
            [7, '`switchToHttp()` عشان نفس الـ decorator ممكن يشتغل في WebSockets أو RPC بـ `switchToWs()`.', '`switchToHttp()` because the same decorator could run in WebSockets or RPC via `switchToWs()`.'],
          ],
          output: `
            GET /me    → {"sub":7,"email":"sara@shop.io","roles":["admin"]}
            GET /me/id → {"id":7}
          `,
        }),
        tip(
          'تقدر تمرر pipes للـ custom param decorator: `@CurrentUser(\'sub\', ParseIntPipe) id: number` — نفس `@Param`. لو عايز الـ `ValidationPipe` يشتغل عليه لازم تحط `validateCustomDecorators: true`.',
          'You can pass pipes to a custom param decorator: `@CurrentUser(\'sub\', ParseIntPipe) id: number` — just like `@Param`. For the global `ValidationPipe` to apply, set `validateCustomDecorators: true`.',
        ),
      ]),
      sec('compose', t('Composed decorators بـ applyDecorators', 'Composed decorators with applyDecorators'), [
        p(
          'لما تلاقي نفسك بتكتب نفس 4 decorators فوق كل endpoint محمي، اجمعهم في واحد.',
          'When you find yourself stacking the same four decorators on every protected endpoint, compose them into one.',
        ),
        code('typescript', `
          import { applyDecorators, UseGuards } from '@nestjs/common';
          import { ApiBearerAuth, ApiForbiddenResponse } from '@nestjs/swagger';

          export function Auth(...roles: Role[]) {
            return applyDecorators(
              Roles(roles),
              UseGuards(JwtAuthGuard, RolesGuard),
              ApiBearerAuth(),
              ApiForbiddenResponse({ description: 'Insufficient role' }),
            );
          }

          @Controller('admin/users')
          export class AdminUsersController {
            @Auth(Role.Admin)
            @Delete(':id')
            remove(@Param('id', ParseIntPipe) id: number) {}
          }
        `, {
          notes: [
            [5, '`applyDecorators` بينفذهم بالترتيب على نفس الـ target.', '`applyDecorators` applies them in order to the same target.'],
            [15, 'سطر واحد بدل أربعة، ومستحيل حد ينسى الـ RolesGuard.', 'One line instead of four, and nobody can forget the RolesGuard.'],
          ],
        }),
        mistake(
          'إنك تحط logic تقيل أو side effects جوه الـ decorator نفسه (زي DB call). الـ decorator بيتنفذ وقت تحميل الملف، قبل ما الـ container يبقى موجود.',
          'Putting heavy logic or side effects (like a DB call) inside the decorator itself. The decorator runs at file-load time, before the container even exists.',
        ),
        best(
          'الـ decorator = declaration (metadata). الـ guard/interceptor = behavior اللي بيقرا الـ metadata. فصل الاتنين بيخلي الكود declarative ومتختبر.',
          'Decorator = declaration (metadata). Guard/interceptor = behavior that reads it. Separating the two keeps code declarative and testable.',
        ),
        version('`Reflector.createDecorator` متاح من Nest 10.2+، وهو الأسلوب المفضل في Nest 11 بدل `SetMetadata` مع string keys.', '`Reflector.createDecorator` is available since Nest 10.2 and is the preferred style in Nest 11 over `SetMetadata` with string keys.'),
      ]),
    ],
    quiz: [
      {
        q: t('الـ method decorator زي `@Get()` بيتنفذ امتى؟', 'When does a method decorator like `@Get()` execute?'),
        options: [t('مع كل request', 'On every request'), t('مرة واحدة وقت تعريف الـ class', 'Once, when the class is defined'), t('وقت `app.listen()`', 'At `app.listen()`'), t('مش بيتنفذ', 'Never')],
        answer: 1,
        explanation: t('الـ decorators بتشتغل وقت تحميل الـ module وبتكتب metadata.', 'Decorators run at module load time and write metadata.'),
        difficulty: 'intermediate',
      },
      {
        q: t('عايز `@Public()` على الـ class يتعمله override بـ metadata على الـ method. تستخدم إيه؟', 'You want method-level metadata to override class-level `@Public()`. Which do you use?'),
        options: ['reflector.get', 'reflector.getAllAndOverride', 'reflector.getAllAndMerge', 'Reflect.hasMetadata'],
        answer: 1,
        explanation: t('بيرجع أول قيمة موجودة بالترتيب اللي بتديهوله (handler ثم class).', 'It returns the first defined value in the order given (handler then class).'),
        difficulty: 'intermediate',
      },
      {
        q: t('`createParamDecorator` بيستقبل إيه كـ argument تاني؟', 'What is the second argument of a `createParamDecorator` factory?'),
        options: [t('الـ request', 'The request'), t('`ExecutionContext`', '`ExecutionContext`'), t('الـ response', 'The response'), t('الـ module', 'The module')],
        answer: 1,
        explanation: t('من الـ context بتجيب الـ request بـ `switchToHttp().getRequest()`.', 'From the context you get the request via `switchToHttp().getRequest()`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('@ClientIp() decorator', '@ClientIp() decorator'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل param decorator يرجع IP العميل', 'Build a param decorator returning the client IP'),
          t('يفضّل أول قيمة في `x-forwarded-for` لو موجودة، وإلا `request.ip`', 'Prefer the first `x-forwarded-for` value if present, else `request.ip`'),
        ],
        solution: {
          lang: 'typescript',
          code: `export const ClientIp = createParamDecorator((_: unknown, ctx: ExecutionContext) => {
  const req = ctx.switchToHttp().getRequest<Request>();
  const fwd = req.headers['x-forwarded-for'];
  const first = Array.isArray(fwd) ? fwd[0] : fwd?.split(',')[0];
  return first?.trim() || req.ip;
});

@Get('whoami') whoami(@ClientIp() ip: string) { return { ip }; }`,
        },
        explanation: t('في production الأفضل تعتمد على `app.set(\'trust proxy\', 1)` و `req.ip` بس، عشان `x-forwarded-for` ممكن العميل يزوّره لو مفيش proxy موثوق.', 'In production prefer `app.set(\'trust proxy\', 1)` with `req.ip`, because clients can spoof `x-forwarded-for` without a trusted proxy.'),
      },
    ],
    interview: [
      {
        q: t('إزاي `@Roles(\'admin\')` بيوصل للـ RolesGuard؟', 'How does `@Roles(\'admin\')` reach the RolesGuard?'),
        a: t('الـ decorator بيكتب metadata على الـ handler function وقت تعريف الـ class. الـ guard بياخد `Reflector` بالـ DI، ووقت الـ request بيعمل `reflector.getAllAndOverride(ROLES, [ctx.getHandler(), ctx.getClass()])` عشان يقرا الأدوار المطلوبة ويقارنها بـ `request.user.roles`.', 'The decorator writes metadata onto the handler function at class-definition time. The guard receives `Reflector` via DI and, at request time, calls `reflector.getAllAndOverride(ROLES, [ctx.getHandler(), ctx.getClass()])` to read required roles and compare them with `request.user.roles`.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إمتى تعمل composed decorator؟', 'When would you create a composed decorator?'),
        a: t('لما مجموعة decorators بتتكرر مع بعض دايمًا (auth + roles + swagger docs). بيقلل الـ duplication ويمنع حد ينسى جزء منها — زي ما تنسى الـ RolesGuard وتسيب endpoint مفتوح.', 'When a group of decorators always appears together (auth + roles + Swagger docs). It removes duplication and prevents forgetting one piece — like omitting RolesGuard and leaving an endpoint open.'),
        level: 'junior',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-guards', 'nestjs-auth-rbac', 'nestjs-dependency-injection', 'typescript'],
    realWorld: [
      t('`@CurrentUser()` و `@Public()` و `@Roles()` موجودين تقريبًا في كل Nest API في الـ production.', '`@CurrentUser()`, `@Public()`, and `@Roles()` exist in nearly every production Nest API.'),
      t('`@nestjs/swagger` بيبني الـ OpenAPI spec كلها من الـ metadata اللي الـ decorators كتبتها.', '`@nestjs/swagger` builds the entire OpenAPI spec from metadata written by decorators.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 4
  {
    id: 'nestjs-custom-providers-scopes',
    title: t('Custom Providers والـ Provider Scopes', 'Custom Providers and Provider Scopes'),
    summary: t(
      'الأربع recipes: `useClass` و `useValue` و `useFactory` و `useExisting` — وامتى تستخدم كل واحد — وبعدين الـ scopes: DEFAULT و REQUEST و TRANSIENT وتأثيرهم على الأداء.',
      'The four recipes — `useClass`, `useValue`, `useFactory`, `useExisting` — and when to use each, followed by the DEFAULT, REQUEST, and TRANSIENT scopes and their performance impact.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: G,
    prerequisites: ['nestjs-dependency-injection'],
    objectives: [
      t('تستخدم كل نوع من الـ custom providers في سيناريو حقيقي', 'Use each custom provider type in a real scenario'),
      t('تعمل async factory provider لـ connection', 'Write an async factory provider for a connection'),
      t('تفهم الـ scope bubbling وتكلفة REQUEST scope', 'Understand scope bubbling and the cost of REQUEST scope'),
    ],
    sections: [
      sec('recipes', t('الأربع recipes', 'The four recipes'), [
        table(
          ['Recipe', t('بيعمل إيه', 'What it does'), t('مثال حقيقي', 'Real example')],
          ['useClass', t('الـ container يعمل `new` لـ class (ممكن غير الـ token)', 'Container instantiates a class (possibly different from the token)'), t('Stripe vs Fake gateway حسب الـ env', 'Stripe vs fake gateway by env')],
          ['useValue', t('قيمة جاهزة زي ما هي', 'A ready-made value as-is'), t('config object، mock في الـ tests', 'Config object, test mock')],
          ['useFactory', t('function (ممكن async) بترجع القيمة، وتقدر تحقن فيها', 'A (possibly async) function returning the value, with injection'), t('DB/Redis connection من الـ config', 'DB/Redis connection from config')],
          ['useExisting', t('alias لـ provider موجود (نفس الـ instance)', 'Alias to an existing provider (same instance)'), t('token قديم بيشاور على implementation جديدة', 'Legacy token pointing to a new implementation')],
        ),
        code('typescript', `
          export const REDIS = Symbol('REDIS');
          export const APP_INFO = 'APP_INFO';

          @Module({
            imports: [ConfigModule],
            providers: [
              { provide: APP_INFO, useValue: { name: 'shop-api', build: process.env.GIT_SHA } },
              {
                provide: REDIS,
                inject: [ConfigService],
                useFactory: async (config: ConfigService) => {
                  const client = new Redis(config.getOrThrow<string>('REDIS_URL'), { lazyConnect: true });
                  await client.connect();
                  return client;
                },
              },
              { provide: CacheStore, useClass: RedisCacheStore },
              { provide: 'LEGACY_CACHE', useExisting: CacheStore },
            ],
            exports: [REDIS, CacheStore, 'LEGACY_CACHE'],
          })
          export class InfraModule {}
        `, {
          notes: [
            [10, '`inject` بيحدد dependencies الـ factory بالترتيب — هتوصل كـ arguments.', '`inject` lists the factory\'s dependencies in order — they arrive as arguments.'],
            [11, 'factory async: الـ bootstrap بيستنى الـ Promise. لو الـ Redis مش شغال، التطبيق مش هيقوم (fail fast).', 'Async factory: bootstrap awaits the Promise. If Redis is down, the app will not start (fail fast).'],
            [18, '`useExisting` مش بيعمل instance جديد — `LEGACY_CACHE` و `CacheStore` نفس الـ object.', '`useExisting` does not create a new instance — `LEGACY_CACHE` and `CacheStore` are the same object.'],
          ],
        }),
        p(
          'الـ `useFactory` هو الأقوى: ده اللي بتبني بيه أي client لمكتبة خارجية مش معمولة لـ Nest (S3 client، Kafka producer، OpenAI SDK). الـ factory بتقدر تحقن config، وترجع object جاهز، وأي حد يحقنه بالـ token.',
          '`useFactory` is the most powerful: it is how you wrap any third-party client not built for Nest (S3 client, Kafka producer, SDKs). The factory can inject config and return a ready object that anyone injects by token.',
        ),
        tip(
          'لو الـ factory بيرجع client محتاج يتقفل، اعمل wrapper class بـ `onApplicationShutdown` أو استخدم `useFactory` + provider تاني بيقفله. الـ plain objects مش بتاخد lifecycle hooks.',
          'If a factory returns a client that must be closed, wrap it in a class with `onApplicationShutdown`, since plain objects do not receive lifecycle hooks.',
        ),
      ]),
      sec('scopes', t('الـ Provider Scopes', 'Provider scopes'), [
        table(
          ['Scope', t('عدد الـ instances', 'Instances'), t('امتى', 'When')],
          ['DEFAULT', t('واحد للتطبيق كله (singleton)', 'One for the whole app (singleton)'), t('99% من الحالات', '99% of cases')],
          ['REQUEST', t('instance جديد لكل request', 'A new instance per request'), t('multi-tenancy بـ connection per tenant، request-level caching', 'Multi-tenancy with per-tenant connections, request-level caching')],
          ['TRANSIENT', t('instance جديد لكل consumer', 'A new instance per consumer'), t('logger بـ context مختلف لكل class', 'A logger with a different context per class')],
        ),
        code('typescript', `
          import { Injectable, Scope, Inject } from '@nestjs/common';
          import { REQUEST } from '@nestjs/core';
          import type { Request } from 'express';

          @Injectable({ scope: Scope.REQUEST })
          export class TenantContext {
            constructor(@Inject(REQUEST) private readonly req: Request) {}
            get tenantId(): string {
              return String(this.req.headers['x-tenant-id'] ?? 'public');
            }
          }

          @Injectable() // becomes request-scoped implicitly!
          export class InvoicesService {
            constructor(private readonly tenant: TenantContext) {}
            list() { return 'invoices of ' + this.tenant.tenantId; }
          }
        `, {
          notes: [
            [5, 'instance جديد بيتعمل مع كل HTTP request ويترمي بعده.', 'A new instance is created with each HTTP request and discarded after.'],
            [7, 'الـ `REQUEST` token متاح بس في request-scoped providers.', 'The `REQUEST` token is available only in request-scoped providers.'],
            [14, '**Scope bubbling:** أي حد بيعتمد على request-scoped provider بيبقى request-scoped هو كمان — لحد الـ controller.', '**Scope bubbling:** anything depending on a request-scoped provider becomes request-scoped too — up to the controller.'],
          ],
        }),
        diagram(`
          flowchart BT
            TC["TenantContext: REQUEST"] --> IS["InvoicesService: becomes REQUEST"]
            IS --> IC["InvoicesController: becomes REQUEST"]
            LOG["Logger: DEFAULT"] --> IS
            LOG -.->|"stays singleton"| LOG
        `, t('الـ scope بيطلع لفوق في الـ dependency chain، مش لتحت.', 'Scope bubbles up the dependency chain, not down.')),
        warn(
          'REQUEST scope بيعمل كل الـ chain من جديد مع كل request: allocations أكتر، GC أكتر، وممكن latency تزيد بشكل ملحوظ تحت load. استخدمه بس لما مفيش بديل. البدائل: تمرير `tenantId` كـ argument، أو `AsyncLocalStorage` (عن طريق `nestjs-cls`).',
          'REQUEST scope rebuilds the entire chain per request: more allocations, more GC, and noticeably higher latency under load. Use it only when there is no alternative. Alternatives: pass `tenantId` as an argument, or use `AsyncLocalStorage` (via `nestjs-cls`).',
        ),
        info(
          'فيه كمان **durable providers** (`durable: true` مع `ContextIdStrategy`) — بتعمل DI sub-tree لكل tenant بدل لكل request، فتوفر كتير في الـ multi-tenant apps.',
          'There are also **durable providers** (`durable: true` with a `ContextIdStrategy`) — they create a DI sub-tree per tenant instead of per request, saving a lot in multi-tenant apps.',
        ),
      ]),
      sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          'تخزين state خاص بالـ user في property على singleton service (`this.currentUser = ...`). الـ requests المتزامنة هتكتب فوق بعض وuser هيشوف بيانات user تاني.',
          'Storing user-specific state on a singleton service property (`this.currentUser = ...`). Concurrent requests overwrite each other and one user sees another\'s data.',
        ),
        mistake(
          'استخدام `useValue` مع class instance اتعمل بـ `new` بره الـ container: مش هيتحقن فيه حاجة ومش هياخد lifecycle hooks.',
          'Using `useValue` with a class instance built via `new` outside the container: nothing gets injected into it and it receives no lifecycle hooks.',
        ),
        best(
          'استخدم Symbols أو abstract classes كـ tokens، و `useFactory` لأي external client، وخلي الـ default scope singleton وstateless.',
          'Use Symbols or abstract classes as tokens, `useFactory` for any external client, and keep providers singleton and stateless by default.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('محتاج Redis client بيتعمل من `REDIS_URL` في الـ config. أنهي recipe؟', 'You need a Redis client built from `REDIS_URL` in config. Which recipe?'),
        options: ['useValue', 'useClass', 'useFactory', 'useExisting'],
        answer: 2,
        explanation: t('factory بتحقن `ConfigService` وترجع client (ممكن async).', 'A factory injects `ConfigService` and returns a (possibly async) client.'),
        difficulty: 'beginner',
      },
      {
        q: t('Service singleton بيعتمد على provider REQUEST-scoped. الـ service هيبقى إيه؟', 'A singleton service depends on a REQUEST-scoped provider. What does the service become?'),
        options: [t('singleton', 'Singleton'), t('request-scoped', 'Request-scoped'), t('transient', 'Transient'), t('error', 'An error')],
        answer: 1,
        explanation: t('Scope bubbling: الـ scope بيطلع لكل الـ consumers.', 'Scope bubbling: the scope propagates to all consumers.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الفرق بين `useExisting` و `useClass` بنفس الـ class؟', 'Difference between `useExisting` and `useClass` with the same class?'),
        options: [t('مفيش', 'None'), t('`useExisting` بيشاور على نفس الـ instance، `useClass` بيعمل instance جديد', '`useExisting` points to the same instance; `useClass` creates a new one'), t('العكس', 'The opposite'), t('`useExisting` للـ values بس', '`useExisting` is for values only')],
        answer: 1,
        explanation: t('`useExisting` = alias.', '`useExisting` = alias.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('S3 client provider', 'S3 client provider'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل token `S3` و async factory بتقرا `AWS_REGION` من `ConfigService`', 'Create an `S3` token and an async factory reading `AWS_REGION` from `ConfigService`'),
          t('اعمل `StorageService` بيحقنه وفيه `upload(key, body)`', 'Create `StorageService` injecting it with `upload(key, body)`'),
        ],
        solution: {
          lang: 'typescript',
          code: `export const S3 = Symbol('S3');

@Module({
  providers: [
    {
      provide: S3,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new S3Client({ region: config.getOrThrow<string>('AWS_REGION') }),
    },
    StorageService,
  ],
  exports: [StorageService],
})
export class StorageModule {}

@Injectable()
export class StorageService {
  constructor(@Inject(S3) private readonly s3: S3Client, private readonly config: ConfigService) {}
  upload(key: string, body: Buffer) {
    return this.s3.send(new PutObjectCommand({ Bucket: this.config.getOrThrow('S3_BUCKET'), Key: key, Body: body }));
  }
}`,
        },
        explanation: t('الـ S3 client مش exported — الـ module بيكشف `StorageService` بس، فتقدر بعدين تبدل S3 بـ GCS من غير ما حد يحس.', 'The S3 client is not exported — the module exposes only `StorageService`, so you can later swap S3 for GCS unnoticed.'),
      },
    ],
    interview: [
      {
        q: t('إيه مشاكل REQUEST scope وإيه البدائل؟', 'What are the problems with REQUEST scope and the alternatives?'),
        a: t('بيعمل الـ dependency chain كلها مع كل request بسبب الـ scope bubbling — overhead في الـ CPU والـ memory، والـ lifecycle hooks مش بتشتغل، وبيأثر على providers تانية من غير ما تاخد بالك. البدائل: تمرير الـ context كـ argument، `AsyncLocalStorage` (nestjs-cls)، أو durable providers per tenant.', 'It rebuilds the whole dependency chain per request due to scope bubbling — CPU and memory overhead, no lifecycle hooks, and it silently affects other providers. Alternatives: pass context as arguments, `AsyncLocalStorage` (nestjs-cls), or durable providers per tenant.'),
        level: 'advanced',
        kind: 'concept',
      },
      {
        q: t('امتى تستخدم `useFactory` بدل `useClass`؟', 'When do you use `useFactory` instead of `useClass`?'),
        a: t('لما القيمة محتاجة logic عشان تتعمل (قراءة config، await connection)، أو لما هي object من مكتبة خارجية مش `@Injectable`، أو لما الاختيار بين implementations بيعتمد على dependency تانية.', 'When creation needs logic (reading config, awaiting a connection), when it is a third-party object that is not `@Injectable`, or when choosing between implementations depends on another dependency.'),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['nestjs-dependency-injection', 'nestjs-dynamic-modules-circular-deps', 'nestjs-config-module'],
    realWorld: [
      t('Multi-tenant SaaS بيستخدم durable providers عشان كل tenant ليه DB connection.', 'Multi-tenant SaaS apps use durable providers so each tenant gets its own DB connection.'),
      t('`useFactory` هو اللي بيستخدمه `TypeOrmModule.forRootAsync` و `JwtModule.registerAsync` من جوه.', '`useFactory` is what `TypeOrmModule.forRootAsync` and `JwtModule.registerAsync` use internally.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────── 5
  {
    id: 'nestjs-dynamic-modules-circular-deps',
    title: t('Dynamic Modules و Global Modules و Circular Dependencies', 'Dynamic Modules, Global Modules, and Circular Dependencies'),
    summary: t(
      'إزاي تبني module قابل لإعادة الاستخدام بـ `forRoot`/`forRootAsync` (وبـ `ConfigurableModuleBuilder`)، امتى تستخدم `@Global`، وإزاي تحل الـ circular dependencies بـ `forwardRef` — أو الأحسن تتجنبها.',
      'How to build a reusable module with `forRoot`/`forRootAsync` (and `ConfigurableModuleBuilder`), when to use `@Global`, and how to resolve circular dependencies with `forwardRef` — or better, avoid them.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-custom-providers-scopes'],
    objectives: [
      t('تكتب dynamic module بـ `register` و `forRootAsync`', 'Write a dynamic module with `register` and `forRootAsync`'),
      t('تستخدم `ConfigurableModuleBuilder` لتقليل الـ boilerplate', 'Use `ConfigurableModuleBuilder` to cut boilerplate'),
      t('تعرف امتى `@Global()` مناسب وامتى خطر', 'Know when `@Global()` is appropriate and when it is dangerous'),
      t('تكتشف وتحل circular dependencies', 'Detect and resolve circular dependencies'),
    ],
    sections: [
      sec('dynamic', t('Dynamic modules', 'Dynamic modules'), [
        p(
          'الـ module العادي static: نفس الـ providers دايمًا. الـ **dynamic module** هو static method بترجع `DynamicModule` object — يعني module + providers إضافية بتتبني حسب الـ options. ده اللي بتشوفه في `TypeOrmModule.forRoot()` و `JwtModule.register()`. زي Laravel package بيعمل `publish` لـ config.',
          'A regular module is static: always the same providers. A **dynamic module** is a static method returning a `DynamicModule` object — a module plus extra providers built from options. That is what you see in `TypeOrmModule.forRoot()` and `JwtModule.register()`. Think of a Laravel package publishing its config.',
        ),
        code('typescript', `
          export interface MailerOptions { from: string; transport: 'smtp' | 'ses'; host?: string }
          export const MAILER_OPTIONS = Symbol('MAILER_OPTIONS');

          @Module({})
          export class MailerModule {
            static register(options: MailerOptions): DynamicModule {
              return {
                module: MailerModule,
                providers: [{ provide: MAILER_OPTIONS, useValue: options }, MailerService],
                exports: [MailerService],
              };
            }

            static registerAsync(opts: {
              imports?: any[];
              inject?: any[];
              useFactory: (...args: any[]) => MailerOptions | Promise<MailerOptions>;
            }): DynamicModule {
              return {
                module: MailerModule,
                imports: opts.imports ?? [],
                providers: [
                  { provide: MAILER_OPTIONS, inject: opts.inject ?? [], useFactory: opts.useFactory },
                  MailerService,
                ],
                exports: [MailerService],
              };
            }
          }

          // usage
          MailerModule.registerAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (c: ConfigService) => ({ from: c.getOrThrow('MAIL_FROM'), transport: 'ses' }),
          });
        `, {
          notes: [
            [8, '`module` لازم يشاور على نفس الـ class.', '`module` must reference the class itself.'],
            [9, 'الـ options نفسها بقت provider — `MailerService` يحقنها بـ `@Inject(MAILER_OPTIONS)`.', 'The options become a provider — `MailerService` injects them with `@Inject(MAILER_OPTIONS)`.'],
            [24, 'نسخة async: الـ options بتيجي من factory تقدر تحقن فيها `ConfigService`.', 'Async version: options come from a factory that can inject `ConfigService`.'],
          ],
        }),
        table(
          [t('الاسم (convention)', 'Name (convention)'), t('المعنى', 'Meaning')],
          ['forRoot / forRootAsync', t('تتعمل مرة في الـ AppModule، الـ config مشترك (DB connection)', 'Configured once in AppModule, shared config (DB connection)')],
          ['register / registerAsync', t('كل import له config خاص بيه (HTTP client لـ API معين)', 'Each import has its own config (HTTP client for a specific API)')],
          ['forFeature', t('بيضيف حاجات لـ config الـ forRoot (repositories لـ entities معينة)', 'Adds to the forRoot config (repositories for given entities)')],
        ),
      ]),
      sec('builder', t('ConfigurableModuleBuilder', 'ConfigurableModuleBuilder'), [
        code('typescript', `
          // mailer.module-definition.ts
          export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE, ASYNC_OPTIONS_TYPE } =
            new ConfigurableModuleBuilder<MailerOptions>()
              .setClassMethodName('forRoot')
              .setExtras({ isGlobal: false }, (def, extras) => ({ ...def, global: extras.isGlobal }))
              .build();

          // mailer.module.ts
          @Module({ providers: [MailerService], exports: [MailerService] })
          export class MailerModule extends ConfigurableModuleClass {}

          @Injectable()
          export class MailerService {
            constructor(@Inject(MODULE_OPTIONS_TOKEN) private readonly opts: MailerOptions) {}
          }
        `, {
          notes: [
            [3, 'بيولد `forRoot` و `forRootAsync` (بـ useFactory/useClass/useExisting) تلقائيًا.', 'Generates `forRoot` and `forRootAsync` (with useFactory/useClass/useExisting) automatically.'],
            [5, '`setExtras` بيضيف options مش جزء من الـ config نفسه، زي `isGlobal`.', '`setExtras` adds options that are not part of the config itself, like `isGlobal`.'],
          ],
        }),
        best('استخدم `ConfigurableModuleBuilder` لأي shared module جديد — بيوفر 40 سطر boilerplate وبيدعم كل أشكال الـ async.', 'Use `ConfigurableModuleBuilder` for any new shared module — it saves ~40 lines of boilerplate and supports every async form.'),
      ]),
      sec('global', t('Global modules', 'Global modules'), [
        p(
          '`@Global()` بيخلي الـ exports بتاعة الـ module متاحة في كل modules التطبيق من غير import. مفيد لحاجات infrastructure بجد مشتركة (config، logger، Prisma). بس لو استخدمته لـ features إنت كده رجعت لفكرة "global container" وضيعت الـ explicit dependencies.',
          '`@Global()` makes a module\'s exports available to every module without importing. Useful for truly shared infrastructure (config, logger, Prisma). Use it for features and you are back to a "global container" with hidden dependencies.',
        ),
        code('typescript', `
          @Global()
          @Module({ providers: [PrismaService], exports: [PrismaService] })
          export class PrismaModule {}

          // AppModule imports it ONCE; every feature module can now inject PrismaService.
          @Module({ imports: [PrismaModule, UsersModule, OrdersModule] })
          export class AppModule {}
        `, {
          notes: [[1, 'لازم يتعمل import مرة واحدة على الأقل (عادةً في AppModule).', 'It must still be imported once (usually in AppModule).']],
        }),
        mistake('تعمل `@Global()` لـ `UsersModule` عشان تريح نفسك من الـ imports. كده الـ coupling بقى مخفي ومحدش يعرف مين بيعتمد على مين.', 'Making `UsersModule` `@Global()` to skip imports. Coupling becomes invisible and nobody knows who depends on whom.'),
      ]),
      sec('circular', t('Circular dependencies و forwardRef', 'Circular dependencies and forwardRef'), [
        p(
          'الـ circular dependency: A محتاج B و B محتاج A. الـ container مش هيعرف يعمل مين الأول. ليها نوعين: **بين providers** و**بين modules** (أو حتى بين **ملفات** بسبب الـ barrel imports، وساعتها الـ class بيبقى `undefined` وقت الـ decorator).',
          'A circular dependency: A needs B and B needs A. The container cannot decide which to build first. There are two kinds: **between providers** and **between modules** (or even between **files** via barrel imports, where a class is `undefined` when the decorator runs).',
        ),
        code('typescript', `
          // Module-level cycle
          @Module({ imports: [forwardRef(() => OrdersModule)], providers: [UsersService], exports: [UsersService] })
          export class UsersModule {}

          @Module({ imports: [forwardRef(() => UsersModule)], providers: [OrdersService], exports: [OrdersService] })
          export class OrdersModule {}

          // Provider-level cycle
          @Injectable()
          export class UsersService {
            constructor(@Inject(forwardRef(() => OrdersService)) private readonly orders: OrdersService) {}
          }

          @Injectable()
          export class OrdersService {
            constructor(@Inject(forwardRef(() => UsersService)) private readonly users: UsersService) {}
          }
        `, {
          notes: [
            [2, '`forwardRef` بيأجل قراءة الـ reference لحد ما الـ class يتعرف فعلًا.', '`forwardRef` defers reading the reference until the class is actually defined.'],
            [10, 'لازم الطرفين يستخدموا `forwardRef` في الـ provider cycle.', 'Both sides must use `forwardRef` in a provider cycle.'],
          ],
          output: `
            Without forwardRef:
            Error: Nest cannot create the UsersModule instance.
            The module at index [0] of the UsersModule "imports" array is undefined.
            Potential causes: A circular dependency between modules. Use forwardRef() to avoid it.
          `,
        }),
        diagram(`
          flowchart LR
            subgraph Before["Cycle"]
              U1["UsersService"] <--> O1["OrdersService"]
            end
            subgraph After["Fix: extract or use events"]
              U2["UsersService"] --> S["UserStatsService"]
              O2["OrdersService"] --> S
              O2 -.->|"emit order.created"| EV["EventEmitter"]
              EV -.-> U2
            end
        `, t('الحل الحقيقي: استخرج الجزء المشترك في provider تالت أو استخدم events.', 'The real fix: extract the shared part into a third provider or use events.')),
        ol(
          ['**استخرج** الـ logic المشترك لـ service تالت الاتنين يعتمدوا عليه.', '**Extract** the shared logic into a third service both depend on.'],
          ['**استخدم events** (`@nestjs/event-emitter`): Orders يعمل emit لـ `order.created`، و Users يسمع — مفيش import في اتجاه.', '**Use events** (`@nestjs/event-emitter`): Orders emits `order.created`, Users listens — no import in one direction.'],
          ['**`ModuleRef.get()`** وقت الـ runtime بدل constructor injection (حل مؤقت).', '**`ModuleRef.get()`** at runtime instead of constructor injection (a stopgap).'],
          ['`forwardRef` آخر حل، مش أول حل.', '`forwardRef` is the last resort, not the first.'],
        ),
        warn('مع `forwardRef` ترتيب الإنشاء مش مضمون — ماتستخدمش الـ dependency جوه الـ constructor، استخدمها في methods أو `onModuleInit`.', 'With `forwardRef` instantiation order is not guaranteed — do not use the dependency inside the constructor; use it in methods or `onModuleInit`.'),
        best('الـ cycle غالبًا علامة إن حدود الـ modules غلط. ارسم الـ dependency graph — لازم يبقى DAG.', 'A cycle usually signals wrong module boundaries. Draw the dependency graph — it must be a DAG.'),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي convention مناسب لـ HTTP client module بيتعمل import كذا مرة بـ base URLs مختلفة؟', 'Which convention fits an HTTP client module imported several times with different base URLs?'),
        options: ['forRoot', 'register', 'forFeature', '@Global'],
        answer: 1,
        explanation: t('`register` = config مختلف مع كل import.', '`register` = different config per import.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه أحسن حل لـ circular dependency بين `UsersService` و `OrdersService`؟', 'What is the best fix for a circular dependency between `UsersService` and `OrdersService`?'),
        options: [t('`forwardRef` في الاتنين دايمًا', 'Always `forwardRef` on both'), t('استخراج الجزء المشترك أو استخدام events', 'Extract the shared part or use events'), t('`@Global()`', '`@Global()`'), t('REQUEST scope', 'REQUEST scope')],
        answer: 1,
        explanation: t('إعادة التصميم بتشيل السبب؛ `forwardRef` بيداري العرض بس.', 'Redesign removes the cause; `forwardRef` only hides the symptom.'),
        difficulty: 'advanced',
      },
      {
        q: t('`@Global()` module لسه محتاج يتعمله import؟', 'Does a `@Global()` module still need importing?'),
        options: [t('لأ خالص', 'Never'), t('مرة واحدة (عادةً في الـ root)', 'Once (usually in the root)'), t('في كل module', 'In every module'), t('بس في الـ tests', 'Only in tests')],
        answer: 1,
        explanation: t('لازم يدخل الـ graph مرة عشان الـ scanner يشوفه.', 'It must enter the graph once for the scanner to see it.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('HttpClientModule.register', 'HttpClientModule.register'),
        difficulty: 'advanced',
        requirements: [
          t('اعمل `ApiClientModule.register({ baseUrl, token })` بـ `ConfigurableModuleBuilder`', 'Build `ApiClientModule.register({ baseUrl, token })` with `ConfigurableModuleBuilder`'),
          t('`ApiClient.get(path)` يعمل `fetch` على `baseUrl + path` بـ Bearer token', '`ApiClient.get(path)` fetches `baseUrl + path` with a Bearer token'),
        ],
        solution: {
          lang: 'typescript',
          code: `interface ApiClientOptions { baseUrl: string; token: string }
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN } =
  new ConfigurableModuleBuilder<ApiClientOptions>().build(); // generates register/registerAsync

@Injectable()
export class ApiClient {
  constructor(@Inject(MODULE_OPTIONS_TOKEN) private readonly o: ApiClientOptions) {}
  async get<T>(path: string): Promise<T> {
    const res = await fetch(this.o.baseUrl + path, { headers: { Authorization: 'Bearer ' + this.o.token } });
    if (!res.ok) throw new BadGatewayException('Upstream ' + res.status);
    return res.json() as Promise<T>;
  }
}
@Module({ providers: [ApiClient], exports: [ApiClient] })
export class ApiClientModule extends ConfigurableModuleClass {}

// usage: ApiClientModule.registerAsync({ inject: [ConfigService], useFactory: (c) => ({ baseUrl: c.get('CRM_URL'), token: c.get('CRM_TOKEN') }) })`,
        },
        explanation: t('الـ builder الافتراضي بيستخدم `register`، وكل import بياخد options و `ApiClient` instance مستقلين.', 'The builder defaults to `register`, and each import gets its own options and `ApiClient` instance.'),
      },
    ],
    interview: [
      {
        q: t('إيه الـ dynamic module وإزاي بيشتغل من جوه؟', 'What is a dynamic module and how does it work internally?'),
        a: t('static method بترجع `{ module, providers, imports, exports, global }`. الـ scanner بيتعامل معاه كأنه module عادي بس بيدمج الـ metadata دي مع الـ `@Module()` metadata. الـ options عادةً بتتحط كـ provider بـ token، والـ services تحقنها.', 'A static method returning `{ module, providers, imports, exports, global }`. The scanner treats it like a normal module but merges this metadata with the `@Module()` metadata. Options are typically registered as a provider under a token that services inject.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('قابلت error "module at index [0] is undefined". إيه السبب وإزاي تحله؟', 'You hit "module at index [0] is undefined". What is the cause and fix?'),
        a: t('circular import بين ملفات أو modules: وقت تنفيذ الـ `@Module()` decorator الـ class التاني لسه ماتعرفش. أتأكد من barrel files (`index.ts`) اللي بتعمل cycles، وأعيد تصميم الحدود؛ لو لازم أستخدم `forwardRef(() => X)`.', 'A circular import between files or modules: when the `@Module()` decorator runs, the other class is not yet defined. Check for barrel files (`index.ts`) creating cycles and redesign boundaries; if unavoidable, use `forwardRef(() => X)`.'),
        level: 'advanced',
        kind: 'debugging',
      },
    ],
    related: ['nestjs-custom-providers-scopes', 'nestjs-config-module', 'nestjs-modules-controllers-providers'],
    realWorld: [
      t('كل مكتبات Nest الرسمية (TypeORM، JWT، Bull، Config) dynamic modules بـ `forRootAsync`.', 'Every official Nest library (TypeORM, JWT, Bull, Config) is a dynamic module with `forRootAsync`.'),
      t('Internal platform teams بيعملوا shared modules (logging، tracing) بـ `ConfigurableModuleBuilder` وينشروها كـ npm packages.', 'Internal platform teams publish shared modules (logging, tracing) built with `ConfigurableModuleBuilder` as npm packages.'),
    ],
  },
];

export default lessons;
