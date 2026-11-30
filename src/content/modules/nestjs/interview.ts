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
];

export default lessons;
