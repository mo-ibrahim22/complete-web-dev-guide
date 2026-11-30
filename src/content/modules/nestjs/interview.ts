import { t, p, h, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('التحضير للـ Interview', 'Interview Preparation');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Core & DI
  {
    id: 'nestjs-interview-core',
    title: t('أسئلة Interview: الـ Architecture والـ Modules والـ DI', 'Interview Questions: Architecture, Modules and DI'),
    summary: t(
      'أهم أسئلة الـ interviews عن قلب Nest: الـ IoC container، الـ modules، الـ providers والـ scopes، الـ decorators والـ metadata، الـ ExecutionContext، والـ lifecycle — بإجابات نموذجية و follow-ups.',
      'The most common interview questions on Nest\'s core: the IoC container, modules, providers and scopes, decorators and metadata, ExecutionContext and the lifecycle — with model answers and follow-ups.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-dependency-injection', 'nestjs-internals-lifecycle', 'nestjs-custom-providers-scopes'],
    objectives: [
      t('تشرح إزاي Nest بيبني الـ dependency graph من الـ metadata', 'Explain how Nest builds the dependency graph from metadata'),
      t('تجاوب على أسئلة الـ scopes والـ circular dependencies بثقة', 'Answer scope and circular-dependency questions confidently'),
      t('تفرّق بين الـ junior answer والـ senior answer لنفس السؤال', 'Distinguish a junior answer from a senior answer to the same question'),
    ],
    sections: [
      sec('how-to-answer', t('إزاي تجاوب سؤال Nest صح', 'How to answer a Nest question well'), [
        p(
          "بص، الـ interviewer مش عايز تعريف محفوظ من الـ docs. عايز يعرف إنت فاهم **إيه اللي بيحصل جوه** و **إمتى تستخدم إيه**. القاعدة: تعريف في جملة ← إزاي بيشتغل internally ← مثال من مشروع ← trade-off أو غلطة شائعة.",
          "The interviewer does not want a definition memorized from the docs. They want to know whether you understand **what happens inside** and **when to use what**. The rule: one-sentence definition → how it works internally → an example from a project → a trade-off or common mistake.",
        ),
        table(
          [t('السؤال', 'Question'), t('إجابة junior', 'Junior answer'), t('إجابة senior', 'Senior answer')],
          [t('يعني إيه provider؟', 'What is a provider?'), t('class عليها `@Injectable`', 'A class with `@Injectable`'), t('أي حاجة الـ container يقدر يعملها resolve بـ token: class أو value أو factory أو alias؛ وبتعيش في module ولها scope', 'Anything the container can resolve by token: a class, value, factory or alias; it lives in a module and has a scope')],
          [t('ليه Nest بدل Express؟', 'Why Nest over Express?'), t('فيه structure', 'It has structure'), t('Opinionated architecture + DI بتسهّل الـ testing والـ team scaling، مع pipeline موحّد (guards/pipes/interceptors) و transports للـ microservices — والتمن overhead بسيط و learning curve', 'Opinionated architecture + DI that eases testing and team scaling, a uniform pipeline (guards/pipes/interceptors) and microservice transports — at the cost of a small overhead and a learning curve')],
        ),
      ]),
      sec('di-internals', t('الـ DI من جوه في دقيقة', 'DI internals in one minute'), [
        diagram(`
          flowchart LR
            A["NestFactory.create AppModule"] --> B["DependenciesScanner: walk @Module imports"]
            B --> C["read design:paramtypes via reflect-metadata"]
            C --> D["InstanceLoader: instantiate providers in dependency order"]
            D --> E["RoutesResolver: map controllers to routes"]
            E --> F["onModuleInit / onApplicationBootstrap hooks"]
            F --> G["listen"]
        `),
        code('typescript', `
          @Injectable()
          export class OrdersService {
            constructor(private readonly repo: OrdersRepository, @Inject(CLOCK) private readonly clock: Clock) {}
          }
          // TypeScript with emitDecoratorMetadata emits roughly:
          // Reflect.defineMetadata('design:paramtypes', [OrdersRepository, Object], OrdersService)
          // Interfaces erase to Object -> that is why @Inject(TOKEN) is required for CLOCK.
        `, {
          notes: [
            [3, 'الـ class token بيتقري تلقائياً من الـ metadata؛ الـ interface لأ — محتاج string/symbol token.', 'A class token is read automatically from metadata; an interface is not — it needs a string/symbol token.'],
            [7, 'ده بالظبط سبب "Nest can\'t resolve dependencies ... at index [1]" لما تنسى `@Inject`.', 'This is exactly why you get "Nest can\'t resolve dependencies ... at index [1]" when you forget `@Inject`.'],
          ],
        }),
        tip(
          "لو اتسألت \"Nest بيعرف الـ dependencies منين؟\" — قول `emitDecoratorMetadata` و `design:paramtypes` بالاسم. دي الجملة اللي بتفرق.",
          "When asked \"how does Nest know the dependencies?\" — say `emitDecoratorMetadata` and `design:paramtypes` by name. That is the sentence that makes the difference.",
        ),
      ]),
      sec('cheatsheet', t('Cheat sheet سريع', 'Quick cheat sheet'), [
        table(
          [t('المفهوم', 'Concept'), t('النقطة اللي لازم تقولها', 'The point you must make')],
          ['Module', t('وحدة encapsulation: الـ providers private إلا لو اتعملهم export', 'A unit of encapsulation: providers are private unless exported')],
          ['Global module', t('`@Global()` بيشيل الحاجة لـ import؛ استخدمه للـ infrastructure بس (config، logger)', '`@Global()` removes the need to import; use for infrastructure only (config, logger)')],
          ['Scopes', t('DEFAULT singleton؛ REQUEST بيتعمل لكل request وبيعدي (bubbles up) لكل اللي بيعتمد عليه؛ TRANSIENT instance لكل consumer', 'DEFAULT singleton; REQUEST per request and bubbles up the injection chain; TRANSIENT one instance per consumer')],
          ['Dynamic module', t('`forRoot/forRootAsync/forFeature` بترجع `DynamicModule` بـ providers متكوّنة من options', '`forRoot/forRootAsync/forFeature` return a `DynamicModule` with providers built from options')],
          ['ExecutionContext', t('بيوسّع ArgumentsHost: `getClass()` و `getHandler()` + `switchToHttp/Ws/Rpc`', 'Extends ArgumentsHost: `getClass()` and `getHandler()` + `switchToHttp/Ws/Rpc`')],
          ['forwardRef', t('حل مؤقت لـ circular dependency؛ الحل الحقيقي refactor أو events', 'A stopgap for circular dependencies; the real fix is a refactor or events')],
        ),
        mistake(
          "إنك تقول إن الـ request-scoped providers \"أحسن عشان كل user ليه instance\". هي أبطأ (instance graph كامل لكل request) وبتعدي لكل الـ chain. استخدم `AsyncLocalStorage` (nestjs-cls) لـ request context بدلها في أغلب الحالات.",
          "Claiming request-scoped providers are \"better because each user gets an instance\". They are slower (a whole instance graph per request) and propagate up the chain. Prefer `AsyncLocalStorage` (nestjs-cls) for request context in most cases.",
        ),
        best(
          "قبل أي interview افتح مشروع Nest بتاعك وارسم الـ module graph بإيدك. أسئلة \"إزاي نظمت المشروع\" بتيجي في كل interview تقريباً.",
          "Before any interview, open one of your Nest projects and sketch its module graph by hand. \"How did you structure the project\" comes up in almost every interview.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه لازم `@Inject(TOKEN)` لما الـ dependency type بتاعها interface؟', 'Why is `@Inject(TOKEN)` required when a dependency is typed as an interface?'),
        options: [t('عشان الـ interfaces بتتمسح وقت الـ compile والـ metadata بتبقى `Object`', 'Because interfaces are erased at compile time and metadata becomes `Object`'), t('عشان الأداء', 'Performance'), t('Nest مبيدعمش interfaces', 'Nest forbids interfaces'), t('مش لازم', 'It is not required')],
        answer: 0,
        explanation: t('الـ `design:paramtypes` محتاج قيمة runtime؛ الـ interface مالهاش وجود في JavaScript.', '`design:paramtypes` needs a runtime value; interfaces do not exist in JavaScript.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Service singleton بيعتمد على provider بـ `Scope.REQUEST`. إيه اللي يحصل؟', 'A singleton service depends on a `Scope.REQUEST` provider. What happens?'),
        options: [t('Error', 'An error'), t('الـ service نفسه بيبقى request-scoped', 'The service itself becomes request-scoped'), t('الـ provider بيبقى singleton', 'The provider becomes a singleton'), t('مفيش تأثير', 'No effect')],
        answer: 1,
        explanation: t('الـ scope بيـ bubble up لكل الـ consumers في الـ chain لحد الـ controller.', 'Scope bubbles up through every consumer in the chain up to the controller.'),
        difficulty: 'advanced',
      },
      {
        q: t('Provider في `FeatureModule` مش متعمله export. `OtherModule` عامل import لـ `FeatureModule`. يقدر يحقنه؟', 'A provider in `FeatureModule` is not exported. `OtherModule` imports `FeatureModule`. Can it inject the provider?'),
        options: [t('أيوه', 'Yes'), t('لأ — الـ providers private بالـ default', 'No — providers are private by default'), t('بس لو `@Global`', 'Only with `@Global`'), t('بس في الـ tests', 'Only in tests')],
        answer: 1,
        explanation: t('الـ import بيدّيك الـ exports بس.', 'An import only gives you the exports.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('اشرح الـ bug ده', 'Explain this bug'),
        difficulty: 'intermediate',
        requirements: [
          t('الـ app بيرمي: `Nest can\'t resolve dependencies of the PaymentsService (?). Please make sure that the argument PaymentGateway at index [0] is available in the OrdersModule context.`', 'The app throws: `Nest can\'t resolve dependencies of the PaymentsService (?). Please make sure that the argument PaymentGateway at index [0] is available in the OrdersModule context.`'),
          t('اكتب 3 أسباب محتملة والحل لكل واحد', 'Write 3 likely causes and the fix for each'),
        ],
        solution: {
          lang: 'typescript',
          code: `// 1) PaymentsService was added to OrdersModule.providers by mistake
//    (it should be imported via PaymentsModule, which exports it)
@Module({ imports: [PaymentsModule], providers: [OrdersService] })
export class OrdersModule {}

// 2) PaymentsModule does not export PaymentGateway / PaymentsService
@Module({ providers: [PaymentsService, PaymentGateway], exports: [PaymentsService] })
export class PaymentsModule {}

// 3) PaymentGateway is an interface/abstract type without a token
constructor(@Inject(PAYMENT_GATEWAY) private readonly gw: PaymentGateway) {}
// and: { provide: PAYMENT_GATEWAY, useClass: StripeGateway }`,
        },
        explanation: t('الرسالة بتقولك الـ context (OrdersModule) والـ index — دي أهم معلومتين للـ debugging.', 'The message tells you the context (OrdersModule) and the index — the two most useful debugging clues.'),
      },
    ],
    interview: [
      {
        q: t('إيه هو NestJS وليه تستخدمه بدل Express مباشرة؟', 'What is NestJS and why use it instead of plain Express?'),
        a: t('Framework لـ Node.js مبني بـ TypeScript فوق Express (أو Fastify) كـ HTTP adapter. بيدّيك architecture ثابتة (modules/controllers/providers)، IoC container للـ DI، و request pipeline موحّد. الفايدة الحقيقية في فرق كبيرة ومشاريع طويلة: testability بالـ DI، وكل developer عارف الحاجة مكانها فين. التمن: boilerplate أكتر و learning curve.', 'A Node.js framework written in TypeScript that runs on Express (or Fastify) as an HTTP adapter. It provides a fixed architecture (modules/controllers/providers), an IoC container for DI, and a uniform request pipeline. The real payoff is for larger teams and long-lived projects: testability through DI, and every developer knows where things live. The cost: more boilerplate and a learning curve.'),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('اشرح الـ IoC والـ DI في Nest.', 'Explain IoC and DI in Nest.'),
        a: t('Inversion of Control: الـ class مش بتعمل `new` للـ dependencies بتاعتها؛ الـ container هو اللي بيعمل كده ويحقنها في الـ constructor. Nest بيقرا الـ types من `design:paramtypes`، يبني graph، ويعمل instances بالترتيب، singleton بالـ default. النتيجة: loose coupling وسهولة استبدال أي dependency بـ mock.', 'Inversion of Control: a class does not `new` its dependencies; the container does and injects them via the constructor. Nest reads types from `design:paramtypes`, builds a graph and instantiates in order, singletons by default. The result: loose coupling and easy replacement of any dependency with a mock.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه الفرق بين `providers` و `exports` و `imports` في `@Module`؟', 'What is the difference between `providers`, `exports` and `imports` in `@Module`?'),
        a: t('`providers`: الحاجات اللي الـ module ده بيعملها instantiate. `exports`: subset منها (أو modules) متاحة لأي module يعمل import. `imports`: الـ modules اللي محتاج الـ exports بتاعتها. الـ provider مش متعمله export = private.', '`providers`: things this module instantiates. `exports`: a subset of them (or modules) available to any importer. `imports`: modules whose exports this one needs. An unexported provider is private.'),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('اشرح الـ custom providers الأربعة.', 'Explain the four kinds of custom providers.'),
        a: t('`useClass`: token ← class (مثلاً abstract `PaymentGateway` ← `StripeGateway` حسب البيئة). `useValue`: قيمة جاهزة (config object، mock). `useFactory`: function بترجع القيمة ومعاها `inject` — مناسبة للـ async init زي DB connection. `useExisting`: alias لـ provider موجود (نفس الـ instance بـ token تاني).', '`useClass`: token → class (e.g. abstract `PaymentGateway` → `StripeGateway` per environment). `useValue`: a ready value (config object, mock). `useFactory`: a function returning the value with `inject` — suits async init like a DB connection. `useExisting`: an alias to an existing provider (same instance under another token).'),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'typescript', code: `providers: [
  { provide: PaymentGateway, useClass: process.env.PAY === 'fake' ? FakeGateway : StripeGateway },
  { provide: 'APP_NAME', useValue: 'shop' },
  { provide: REDIS, useFactory: async (c: ConfigService) => { const r = new Redis(c.getOrThrow('REDIS_URL')); await r.ping(); return r; }, inject: [ConfigService] },
  { provide: 'LEGACY_LOGGER', useExisting: AppLogger },
]` },
      },
      {
        q: t('إيه الـ provider scopes وإمتى تستخدم كل واحد؟', 'What are provider scopes and when do you use each?'),
        a: t('DEFAULT: singleton لكل الـ app — الأسرع والمفروض يبقى 99% من الحالات. REQUEST: instance جديد لكل request — لو محتاج request data جوه الـ provider (tenant connection مثلاً)، بس بيأثر على الأداء وبيعدي للـ consumers. TRANSIENT: instance لكل consumer — زي logger فيه context اسم الـ class. البديل الأخف للـ REQUEST هو AsyncLocalStorage.', 'DEFAULT: an app-wide singleton — the fastest and should be 99% of cases. REQUEST: a new instance per request — when the provider needs request data (e.g. a tenant connection), but it costs performance and propagates to consumers. TRANSIENT: one instance per consumer — like a logger carrying the class name as context. The lighter alternative to REQUEST is AsyncLocalStorage.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تعمل multi-tenancy بـ DB لكل tenant من غير REQUEST scope؟', 'How would you do database-per-tenant multi-tenancy without REQUEST scope?')],
        mistakes: [t('إنك تخزن request state في field جوه singleton service — بيتشارك بين كل الـ requests المتزامنة.', 'Storing request state in a field of a singleton service — it is shared across all concurrent requests.')],
      },
      {
        q: t('إيه الـ dynamic modules وإمتى تكتب واحد؟', 'What are dynamic modules and when do you write one?'),
        a: t('Module بيرجع `DynamicModule` من static method (`forRoot`, `register`, `forFeature`) فيه providers متكوّنة حسب options. بتكتبه لما الـ module reusable ومحتاج configuration: client لـ API خارجي، أو library داخلية. `forRootAsync` مع `useFactory` + `inject` لما الـ options جاية من ConfigService. في Nest 9+ فيه `ConfigurableModuleBuilder` بيولّد الـ boilerplate.', 'A module returning a `DynamicModule` from a static method (`forRoot`, `register`, `forFeature`) with providers built from options. Write one when a module is reusable and needs configuration: an external API client or an internal library. Use `forRootAsync` with `useFactory` + `inject` when options come from ConfigService. Since Nest 9, `ConfigurableModuleBuilder` generates the boilerplate.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('عندك circular dependency بين `UsersService` و `AuthService`. هتعمل إيه؟', 'You have a circular dependency between `UsersService` and `AuthService`. What do you do?'),
        a: t('الأول أسأل ليه: غالباً مسؤولية في المكان الغلط. الحلول بالترتيب: (1) استخرج الجزء المشترك لـ service تالت (مثلاً `PasswordService`). (2) خلي واحد يتواصل بـ events (`@nestjs/event-emitter`) بدل استدعاء مباشر. (3) كحل أخير `forwardRef(() => X)` على الطرفين — بس الـ dependency بتبقى undefined في الـ constructor، فماتستخدمهاش هناك.', 'First ask why: usually a responsibility is in the wrong place. Fixes in order: (1) extract the shared part into a third service (e.g. `PasswordService`). (2) have one side communicate via events (`@nestjs/event-emitter`) instead of direct calls. (3) as a last resort, `forwardRef(() => X)` on both sides — but the dependency may be undefined inside the constructor, so do not use it there.'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('Nest بيستخدم الـ decorators إزاي؟ اكتب custom decorator.', 'How does Nest use decorators? Write a custom decorator.'),
        a: t('الـ decorators في Nest بتكتب metadata بـ `Reflect.defineMetadata` على الـ class أو الـ method أو الـ parameter؛ Nest والـ guards/interceptors بيقروها وقت الـ runtime بـ `Reflector`. فيه نوعين شائعين: metadata decorators (`SetMetadata` أو `Reflector.createDecorator` في Nest 10+) و param decorators (`createParamDecorator`). و `applyDecorators` بيجمع كذا decorator في واحد.', 'Nest decorators write metadata via `Reflect.defineMetadata` on the class, method or parameter; Nest and guards/interceptors read it at runtime via `Reflector`. Two common kinds: metadata decorators (`SetMetadata` or `Reflector.createDecorator` in Nest 10+) and param decorators (`createParamDecorator`). `applyDecorators` composes several into one.'),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'typescript', code: `export const Roles = Reflector.createDecorator<string[]>();

export const CurrentUser = createParamDecorator(
  (field: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const user = ctx.switchToHttp().getRequest().user as AuthUser;
    return field ? user?.[field] : user;
  },
);

// in a guard: const roles = this.reflector.get(Roles, ctx.getHandler());` },
      },
      {
        q: t('إيه الـ ExecutionContext وليه مهم؟', 'What is ExecutionContext and why does it matter?'),
        a: t('Object بيوصف الـ call الحالي بشكل مستقل عن الـ transport. بيوسّع `ArgumentsHost` (`switchToHttp/Ws/Rpc`, `getType()`) ويضيف `getClass()` و `getHandler()` — اللي بيخلوا الـ guard يقرا الـ metadata بتاعة الـ handler. بسببه نفس الـ guard ينفع لـ HTTP و WebSocket و microservices.', 'An object describing the current call independently of transport. It extends `ArgumentsHost` (`switchToHttp/Ws/Rpc`, `getType()`) and adds `getClass()` and `getHandler()` — which let a guard read handler metadata. Thanks to it, the same guard can serve HTTP, WebSockets and microservices.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('رتّب الـ lifecycle hooks واشرح `enableShutdownHooks`.', 'Order the lifecycle hooks and explain `enableShutdownHooks`.'),
        a: t('Startup: `onModuleInit` (لكل module بعد ما الـ providers بتوعه اتعملوا) ← `onApplicationBootstrap` (بعد كل الـ modules) ← listen. Shutdown: `onModuleDestroy` ← `beforeApplicationShutdown(signal)` ← الـ connections تتقفل ← `onApplicationShutdown(signal)`. الـ shutdown hooks مش بتشتغل على SIGTERM إلا لو عملت `app.enableShutdownHooks()` — ضروري في Kubernetes عشان تقفل الـ DB pool وتخلّص الـ jobs.', 'Startup: `onModuleInit` (per module once its providers exist) → `onApplicationBootstrap` (after all modules) → listen. Shutdown: `onModuleDestroy` → `beforeApplicationShutdown(signal)` → connections close → `onApplicationShutdown(signal)`. Shutdown hooks do not run on SIGTERM unless you call `app.enableShutdownHooks()` — essential in Kubernetes to close DB pools and finish jobs.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('Express adapter ولا Fastify adapter؟', 'Express adapter or Fastify adapter?'),
        a: t('Express الـ default (Express 5 في Nest 11)، أكبر ecosystem من الـ middleware. Fastify أسرع في الـ raw throughput (schema-based serialization، routing أسرع)، بس بعض الـ Express middleware مش هيشتغل و `req/res` مختلفين. الفرق بيبان في APIs بـ throughput عالي جداً و handlers خفيفة؛ لو الـ bottleneck في الـ DB مش هيفرق كتير.', 'Express is the default (Express 5 in Nest 11) with the biggest middleware ecosystem. Fastify is faster in raw throughput (schema-based serialization, faster routing), but some Express middleware will not work and `req/res` differ. The difference shows for very high-throughput APIs with light handlers; if the bottleneck is the DB, it barely matters.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل lazy loading لـ module ومتى ده مفيد؟', 'How do you lazy-load a module and when is that useful?'),
        a: t('`LazyModuleLoader.load(() => import(\'./reports/reports.module\').then(m => m.ReportsModule))` بيعمل instantiate للـ module عند أول استخدام. مفيد في serverless (cold start أقل) أو features تقيلة نادرة الاستخدام. الـ controllers والـ gateways مش بتتسجل في الـ lazy modules — للـ providers بس.', '`LazyModuleLoader.load(() => import(\'./reports/reports.module\').then(m => m.ReportsModule))` instantiates a module on first use. Useful in serverless (smaller cold starts) or heavy, rarely used features. Controllers and gateways are not registered in lazy modules — providers only.'),
        level: 'advanced',
        kind: 'concept',
      },
      {
        q: t('إيه اللي بيحصل من `NestFactory.create` لحد أول request؟', 'What happens from `NestFactory.create` to the first request?'),
        a: t('الـ scanner بيلف على الـ module tree من AppModule ويسجّل الـ providers/controllers/imports؛ بيقرا الـ metadata ويبني الـ graph؛ الـ InstanceLoader بيعمل instances بالترتيب (و async factories بتتعمل await)؛ الـ RoutesResolver والـ RouterExplorer بيقروا `@Controller/@Get` ويسجّلوا routes على الـ adapter مع الـ pipeline (guards/interceptors/pipes/filters) ملفوف حوالين كل handler؛ الـ hooks بتشتغل؛ وبعدين `listen`.', 'The scanner walks the module tree from AppModule, registering providers/controllers/imports; it reads metadata and builds the graph; the InstanceLoader instantiates in order (awaiting async factories); RoutesResolver and RouterExplorer read `@Controller/@Get` and register routes on the adapter with the pipeline (guards/interceptors/pipes/filters) wrapped around each handler; hooks run; then `listen`.'),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['nestjs-dependency-injection', 'nestjs-internals-lifecycle', 'nestjs-custom-providers-scopes', 'nestjs-dynamic-modules-circular-deps', 'interview-prep'],
    realWorld: [
      t('أسئلة الـ DI والـ scopes بتيجي في تقريباً كل interview لـ Node backend في الشركات اللي بتستخدم Nest.', 'DI and scope questions come up in almost every Node backend interview at companies using Nest.'),
      t('الـ live coding غالباً: اكتب guard أو custom decorator أو صلّح "can\'t resolve dependencies".', 'Live coding is often: write a guard or custom decorator, or fix a "can\'t resolve dependencies" error.'),
    ],
  },
  // ───────────────────────────────────────────────────────────── 2. Pipeline, validation, data
  {
    id: 'nestjs-interview-pipeline-data',
    title: t('أسئلة Interview: الـ Request Pipeline والـ Validation والـ Databases', 'Interview Questions: Request Pipeline, Validation and Databases'),
    summary: t(
      'Middleware vs guards vs interceptors vs pipes vs filters، ترتيب التنفيذ، DTOs و ValidationPipe، و TypeORM و Prisma و Mongoose — الأسئلة اللي بتتسأل فعلاً مع إجابات و code.',
      'Middleware vs guards vs interceptors vs pipes vs filters, execution order, DTOs and ValidationPipe, and TypeORM, Prisma and Mongoose — the questions actually asked, with answers and code.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-request-pipeline', 'nestjs-dtos-validationpipe', 'nestjs-typeorm'],
    objectives: [
      t('ترسم ترتيب الـ pipeline من الذاكرة وتبرر كل خطوة', 'Draw the pipeline order from memory and justify each step'),
      t('تختار الـ building block الصح لأي requirement', 'Pick the right building block for any requirement'),
      t('تجاوب على أسئلة الـ N+1 والـ transactions والـ ORM choice', 'Answer questions on N+1, transactions and ORM choice'),
    ],
    sections: [
      sec('order', t('الترتيب اللي لازم تحفظه', 'The order you must know by heart'), [
        diagram(`
          flowchart LR
            R["Request"] --> M["Middleware"]
            M --> G["Guards"]
            G --> I1["Interceptors before"]
            I1 --> P["Pipes"]
            P --> H["Handler"]
            H --> I2["Interceptors after"]
            I2 --> S["Response"]
            G -. "throw" .-> F["Exception filters"]
            P -. "throw" .-> F
            H -. "throw" .-> F
            F --> S
        `),
        p(
          "جوه كل نوع: global ← controller ← method. الـ interceptors بتلف زي البصلة: أول واحد يدخل هو آخر واحد يخرج. والـ filters عكس: الـ method-level filter بيتجرّب الأول.",
          "Within each kind: global → controller → method. Interceptors wrap like an onion: the first in is the last out. Filters are the reverse: the method-level filter is tried first.",
        ),
      ]),
      sec('which-one', t('أنهي واحد أستخدم؟', 'Which one do I use?'), [
        table(
          [t('Requirement', 'Requirement'), t('الأداة', 'Tool'), t('ليه', 'Why')],
          [t('Helmet، CORS، request id، raw body', 'Helmet, CORS, request id, raw body'), 'Middleware', t('قبل الـ routing ومش محتاج يعرف الـ handler', 'Before routing; does not need the handler')],
          [t('الـ user ده يدخل؟', 'May this user enter?'), 'Guard', t('عنده ExecutionContext ويقرا `@Roles` metadata', 'Has ExecutionContext and reads `@Roles` metadata')],
          [t('تحويل/تحقق من input', 'Transform/validate input'), 'Pipe', t('بيشتغل على argument واحد', 'Operates on a single argument')],
          [t('Logging للـ timing، تغليف الـ response، cache، timeout', 'Timing logs, response wrapping, cache, timeout'), 'Interceptor', t('قبل وبعد الـ handler عن طريق RxJS', 'Before and after the handler via RxJS')],
          [t('شكل موحد للـ errors', 'Uniform error shape'), 'Exception filter', t('بيمسك أي exception', 'Catches any exception')],
        ),
        code('typescript', `
          @Injectable()
          export class TimeoutInterceptor implements NestInterceptor {
            intercept(ctx: ExecutionContext, next: CallHandler) {
              const started = Date.now();
              return next.handle().pipe(
                timeout(5000),
                catchError((e) => throwError(() => (e instanceof TimeoutError ? new RequestTimeoutException() : e))),
                tap(() => this.log.debug(\`\${ctx.getClass().name}.\${ctx.getHandler().name} \${Date.now() - started}ms\`)),
              );
            }
            private readonly log = new Logger('Timing');
          }
        `, {
          notes: [
            [5, '`next.handle()` هو الـ handler كـ Observable — اللي قبله "before"، واللي في الـ pipe "after".', '`next.handle()` is the handler as an Observable — code before it is "before", operators in the pipe are "after".'],
          ],
        }),
        mistake(
          "إنك تعمل auth check في middleware. الـ middleware مايعرفش الـ handler فمايقدرش يقرا `@Public()` أو `@Roles()`، ومش بيشتغل في WebSockets و microservices.",
          "Doing auth checks in middleware. Middleware does not know the handler, so it cannot read `@Public()` or `@Roles()`, and it does not run for WebSockets and microservices.",
        ),
      ]),
      sec('data', t('نقاط الـ Data layer', 'Data-layer talking points'), [
        table(
          [t('', ''), 'TypeORM', 'Prisma', 'Mongoose'],
          [t('الـ Model', 'Model'), t('Entities بـ decorators', 'Decorated entities'), t('`schema.prisma` + generated client', '`schema.prisma` + generated client'), t('Schemas بـ `@Schema/@Prop`', 'Schemas with `@Schema/@Prop`')],
          [t('Type safety', 'Type safety'), t('متوسطة (relations ممكن تبقى undefined)', 'Medium (relations may be undefined)'), t('عالية جداً (types حسب الـ `select`/`include`)', 'Very high (types follow `select`/`include`)'), t('متوسطة', 'Medium')],
          [t('Transactions', 'Transactions'), t('`dataSource.transaction(em => ...)`', '`dataSource.transaction(em => ...)`'), t('`$transaction([...])` أو interactive', '`$transaction([...])` or interactive'), t('`session.withTransaction` (replica set)', '`session.withTransaction` (replica set)')],
          [t('Migrations', 'Migrations'), t('generate من الـ entities', 'Generated from entities'), t('`prisma migrate`', '`prisma migrate`'), t('مفيش schema migrations رسمية', 'No formal schema migrations')],
        ),
        best(
          "في أي سؤال DB قول كلمتين: **indexes** و **N+1**. والـ `synchronize: true` في production = red flag فوري.",
          "In any DB question, say two words: **indexes** and **N+1**. And `synchronize: true` in production is an instant red flag.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('Guard رجّع `false`. الـ response؟', 'A guard returns `false`. The response?'),
        options: ['401 Unauthorized', '403 Forbidden', '400 Bad Request', '404 Not Found'],
        answer: 1,
        explanation: t('`false` بيعمل `ForbiddenException` تلقائياً. لو عايز 401 ارمي `UnauthorizedException` بنفسك.', '`false` throws `ForbiddenException` automatically. For a 401, throw `UnauthorizedException` yourself.'),
        difficulty: 'beginner',
      },
      {
        q: t('`whitelist: true` في الـ ValidationPipe بيعمل إيه؟', 'What does `whitelist: true` in ValidationPipe do?'),
        options: [t('بيرفض الـ request لو فيه حقل زيادة', 'Rejects the request on extra fields'), t('بيشيل الحقول اللي مالهاش decorators', 'Strips properties without decorators'), t('بيحوّل الـ types', 'Converts types'), t('بيعمل cache', 'Caches')],
        answer: 1,
        explanation: t('الرفض هو `forbidNonWhitelisted: true`. التحويل `transform: true`.', 'Rejecting is `forbidNonWhitelisted: true`. Converting is `transform: true`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Interceptor متسجّل global و interceptor على الـ method. مين بيشوف الـ response الأخير؟', 'A global interceptor and a method interceptor. Which sees the response last?'),
        options: [t('الـ method', 'The method one'), t('الـ global', 'The global one'), t('مع بعض', 'Both at once'), t('حسب الـ adapter', 'Depends on the adapter')],
        answer: 1,
        explanation: t('الـ global دخل الأول فهو آخر واحد بيخرج (onion).', 'The global one entered first, so it exits last (onion).'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Response envelope interceptor', 'Response envelope interceptor'),
        difficulty: 'intermediate',
        requirements: [
          t('غلّف أي response في `{ data, meta: { requestId, durationMs } }`', 'Wrap every response in `{ data, meta: { requestId, durationMs } }`'),
          t('استثني الـ handlers اللي عليها `@RawResponse()`', 'Skip handlers marked with `@RawResponse()`'),
        ],
        solution: {
          lang: 'typescript',
          code: `export const RawResponse = Reflector.createDecorator<boolean>({ transform: () => true });

@Injectable()
export class EnvelopeInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}
  intercept(ctx: ExecutionContext, next: CallHandler) {
    if (this.reflector.get(RawResponse, ctx.getHandler())) return next.handle();
    const start = Date.now();
    const req = ctx.switchToHttp().getRequest();
    return next.handle().pipe(
      map((data) => ({ data, meta: { requestId: req.id, durationMs: Date.now() - start } })),
    );
  }
}`,
        },
        explanation: t('الـ metadata + Reflector هي الطريقة القياسية لـ opt-out من سلوك global.', 'Metadata + Reflector is the standard way to opt out of global behaviour.'),
      },
    ],
    interview: [
      {
        q: t('اشرح ترتيب تنفيذ الـ request pipeline في Nest.', 'Explain the execution order of the Nest request pipeline.'),
        a: t('Middleware ← Guards ← Interceptors (before) ← Pipes ← Handler ← Interceptors (after) ← Response. أي exception في أي مرحلة بعد الـ middleware بتروح للـ exception filters. جوه كل نوع: global ثم controller ثم method.', 'Middleware → Guards → Interceptors (before) → Pipes → Handler → Interceptors (after) → Response. Any exception after middleware goes to exception filters. Within each kind: global, then controller, then method.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('Middleware ولا Guard للـ authentication؟', 'Middleware or a guard for authentication?'),
        a: t('Guard. عنده `ExecutionContext` فيقدر يقرا metadata زي `@Public()`، وبيشتغل مع HTTP و WS و RPC. الـ middleware مناسب لحاجات generic قبل الـ routing (helmet، correlation id، body parsing).', 'A guard. It has `ExecutionContext` so it can read metadata like `@Public()`, and it works across HTTP, WS and RPC. Middleware suits generic pre-routing concerns (helmet, correlation id, body parsing).'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه الفرق بين Interceptor و Middleware؟', 'What is the difference between an interceptor and middleware?'),
        a: t('الـ middleware بيشتغل قبل الـ routing، مايعرفش الـ handler، ومايقدرش يشوف/يعدّل الـ return value. الـ interceptor بيلف الـ handler كـ Observable: يقدر يغيّر الـ response، يعمل cache، timeout، retry، ويعرف الـ class والـ method.', 'Middleware runs before routing, does not know the handler, and cannot see or change the return value. An interceptor wraps the handler as an Observable: it can transform the response, cache, time out, retry, and knows the class and method.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('اكتب custom pipe بيحوّل `:slug` لـ entity أو 404.', 'Write a custom pipe that turns `:slug` into an entity or 404.'),
        a: t('Pipe بـ `@Injectable` بيحقن الـ repository ويرجع الـ entity. لازم الـ pipe يتسجل بالـ class (مش instance) عشان الـ DI يشتغل.', 'An `@Injectable` pipe injects the repository and returns the entity. Register it by class (not an instance) so DI works.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `@Injectable()
export class ProductBySlugPipe implements PipeTransform<string, Promise<Product>> {
  constructor(@InjectRepository(Product) private readonly repo: Repository<Product>) {}
  async transform(slug: string) {
    const p = await this.repo.findOneBy({ slug });
    if (!p) throw new NotFoundException(\`Product "\${slug}" not found\`);
    return p;
  }
}

@Get(':slug')
get(@Param('slug', ProductBySlugPipe) product: Product) { return product; }` },
      },
      {
        q: t('إزاي تعمل error response موحّد لكل الـ API؟', 'How do you produce a uniform error response across the API?'),
        a: t('Global exception filter بـ `@Catch()` (من غير arguments يمسك كل حاجة): يحوّل `HttpException` للـ shape بتاعك، يحوّل أخطاء الـ DB المعروفة (unique violation ← 409)، ويرجع 500 generic لأي حاجة تانية مع log فيه الـ stack والـ request id. وتسجّله بـ `APP_FILTER` عشان ياخد DI.', 'A global exception filter with `@Catch()` (no args catches everything): map `HttpException` to your shape, translate known DB errors (unique violation → 409), and return a generic 500 for anything else while logging the stack and request id. Register it via `APP_FILTER` so it gets DI.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly log = new Logger('Errors');
  catch(e: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const req = host.switchToHttp().getRequest();
    if (e instanceof HttpException) {
      return res.status(e.getStatus()).json({ error: e.getResponse(), requestId: req.id });
    }
    if (e instanceof QueryFailedError && (e as any).code === '23505') {
      return res.status(409).json({ error: 'Duplicate value', requestId: req.id });
    }
    this.log.error(e, req.id);
    res.status(500).json({ error: 'Internal server error', requestId: req.id });
  }
}` },
      },
      {
        q: t('DTO vs Entity vs Interface — الفرق؟', 'DTO vs entity vs interface — the difference?'),
        a: t('الـ DTO class بتوصف شكل الـ input/output عند حدود الـ API وعليها validation decorators (لازم class عشان تعيش في الـ runtime). الـ Entity بتوصف الـ persistence (columns، relations). الـ Interface type في الـ compile time بس. ماترجعش الـ entity مباشرة للـ client: هتسرّب حقول زي `passwordHash`.', 'A DTO class describes the input/output shape at the API boundary and carries validation decorators (it must be a class to exist at runtime). An entity describes persistence (columns, relations). An interface is compile-time only. Do not return entities directly: you will leak fields like `passwordHash`.'),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('`CreateUserDto` و `UpdateUserDto` — إزاي تتجنب التكرار؟', '`CreateUserDto` and `UpdateUserDto` — how do you avoid duplication?'),
        a: t('`UpdateUserDto extends PartialType(OmitType(CreateUserDto, [\'email\'] as const))`. الـ mapped types من `@nestjs/mapped-types` (أو `@nestjs/swagger` عشان الـ docs) بتنسخ الـ validation metadata كمان. فيه كمان `PickType` و `IntersectionType`.', '`UpdateUserDto extends PartialType(OmitType(CreateUserDto, [\'email\'] as const))`. Mapped types from `@nestjs/mapped-types` (or `@nestjs/swagger` for docs) copy the validation metadata too. There are also `PickType` and `IntersectionType`.'),
        level: 'junior',
        kind: 'coding',
      },
      {
        q: t('إزاي تعمل validation لـ nested objects و arrays؟', 'How do you validate nested objects and arrays?'),
        a: t('`@ValidateNested({ each: true })` مع `@Type(() => ItemDto)` — من غير `@Type` الـ class-transformer مش هيعمل instance من الـ nested class فالـ validators مش هتشتغل. وضيف `@ArrayMinSize/@ArrayMaxSize` عشان تحمي من arrays ضخمة.', '`@ValidateNested({ each: true })` with `@Type(() => ItemDto)` — without `@Type`, class-transformer will not instantiate the nested class, so its validators never run. Add `@ArrayMinSize/@ArrayMaxSize` to guard against huge arrays.'),
        level: 'mid',
        kind: 'debugging',
      },
      {
        q: t('إيه مشكلة N+1 وإزاي تحلها في TypeORM؟', 'What is the N+1 problem and how do you solve it in TypeORM?'),
        a: t('Query واحدة تجيب N row وبعدين query لكل row عشان الـ relation = N+1 round trip. الحل: `relations`/`leftJoinAndSelect` لما محتاج الـ relation، أو batch بـ `In(ids)` (DataLoader في GraphQL). واكتشفها بـ query logging أو بعدّ الـ queries في الـ integration tests.', 'One query fetches N rows, then one query per row for a relation = N+1 round trips. Fix: `relations`/`leftJoinAndSelect` when the relation is needed, or batch with `In(ids)` (DataLoader in GraphQL). Detect it with query logging or by counting queries in integration tests.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل transaction بتلمس أكتر من repository؟', 'How do you run a transaction spanning several repositories?'),
        a: t('`dataSource.transaction(async (em) => { ... })` واستخدم `em` بس جوه — أي repository injected برّه مش هيبقى جزء من الـ transaction. لـ transactions عبر services بشكل نظيف: `nestjs-cls` + `@nestjs-cls/transactional` بـ `@Transactional()`. في Prisma: `prisma.$transaction(async (tx) => ...)`.', '`dataSource.transaction(async (em) => { ... })` and use only `em` inside — any repository injected outside is not part of the transaction. For clean cross-service transactions: `nestjs-cls` + `@nestjs-cls/transactional` with `@Transactional()`. In Prisma: `prisma.$transaction(async (tx) => ...)`.'),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('إنك تستخدم `this.repo.save()` جوه الـ callback بدل `em.save()`.', 'Using `this.repo.save()` inside the callback instead of `em.save()`.')],
      },
      {
        q: t('TypeORM ولا Prisma ولا Mongoose لمشروع جديد؟', 'TypeORM, Prisma or Mongoose for a new project?'),
        a: t('Mongoose لو الـ data document-shaped فعلاً و MongoDB قرار مدروس. بين الاتنين SQL: Prisma لـ type safety أعلى و DX ممتاز و migrations واضحة؛ TypeORM لو الفريق متعود على Active Record/Data Mapper بـ decorators أو محتاج query builder مرن. في الحالتين اعرف تنزل لـ raw SQL للـ queries المعقدة.', 'Mongoose when the data is genuinely document-shaped and MongoDB is a deliberate choice. Between the SQL options: Prisma for stronger type safety, excellent DX and clear migrations; TypeORM if the team prefers decorator-based Data Mapper/Active Record or needs a flexible query builder. Either way, know how to drop to raw SQL for complex queries.'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('ليه `synchronize: true` خطر في production؟', 'Why is `synchronize: true` dangerous in production?'),
        a: t('بيعدّل الـ schema تلقائياً من الـ entities وقت الـ boot: rename لـ column ممكن يتنفذ كـ drop + add فتضيع البيانات، ومفيش review ولا rollback. في production استخدم migrations متولّدة و reviewed وبتتشغل كـ step في الـ deploy.', 'It alters the schema automatically from entities at boot: a column rename can run as drop + add, losing data, with no review or rollback. In production use generated, reviewed migrations run as a deploy step.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('Mongoose: embed ولا reference؟', 'Mongoose: embed or reference?'),
        a: t('Embed لما البيانات بتتقري مع الـ parent دايماً، محدودة الحجم، ومش محتاجة تتعدّل لوحدها (عناوين الـ user). Reference لما الـ child بيكبر بلا حد، بيتشارك بين documents، أو بيتعدّل كتير (comments على post مشهور). خلي بالك من حد الـ 16MB للـ document.', 'Embed when data is always read with the parent, bounded in size, and not updated independently (a user\'s addresses). Reference when the child grows unbounded, is shared across documents, or changes often (comments on a popular post). Mind the 16MB document limit.'),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nestjs-request-pipeline', 'nestjs-interceptors', 'nestjs-pipes-exception-filters', 'nestjs-validation-advanced', 'nestjs-prisma', 'nestjs-mongoose'],
    realWorld: [
      t('سؤال "ارسم الـ pipeline" بيتسأل في أغلب interviews الـ Nest ومعاه "فين تحط الـ logging؟".', '"Draw the pipeline" is asked in most Nest interviews, followed by "where would you put logging?".'),
      t('Take-home assignments كتير بتتقيّم على: DTO validation، error filter موحد، وعدم إرجاع الـ entities مباشرة.', 'Many take-home assignments are graded on DTO validation, a uniform error filter, and not returning entities directly.'),
    ],
  },
];

export default lessons;
