import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مميزات متقدمة', 'Advanced Features');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Lifecycle, scopes, lazy loading
  {
    id: 'nestjs-advanced-lifecycle-scopes',
    title: t('الـ Lifecycle Hooks والـ Scopes والـ Lazy Loading', 'Lifecycle Hooks, Provider Scopes & Lazy Loading'),
    summary: t(
      'إزاي Nest بيبني الـ app ويقفله بأمان، إمتى تستخدم request-scoped providers، وإزاي تحمّل modules وقت الحاجة بس.',
      'How Nest boots and tears down your app safely, when to use request-scoped providers, and how to load modules only when needed.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    group: G,
    objectives: [
      t('تعرف ترتيب الـ lifecycle hooks بالظبط وإمتى كل واحد بيتنده', 'Know the exact order of lifecycle hooks and when each one fires'),
      t('تفعّل الـ shutdown hooks وتقفل الـ connections صح لما الـ container يقف', 'Enable shutdown hooks and close connections correctly when the container stops'),
      t('تفهم الفرق بين DEFAULT و REQUEST و TRANSIENT scopes وتمن الأداء بتاع كل واحد', 'Understand DEFAULT vs REQUEST vs TRANSIENT scopes and the performance cost of each'),
      t('تستخدم الـ global providers (APP_GUARD وغيره) والـ LazyModuleLoader', 'Use global enhancer providers (APP_GUARD etc.) and the LazyModuleLoader'),
    ],
    sections: [
      sec('what', t('يعني إيه Lifecycle في Nest؟', 'What is the Nest application lifecycle?'), [
        p(
          "بص، لما بتعمل `NestFactory.create(AppModule)` الـ Nest بيعمل scan للـ module graph، ويبني instance من كل provider (الـ instance loader)، وبعدين يوصّل الـ routes. بعد كده بينده hooks معينة عشان تدّيك فرصة تعمل حاجة في لحظة محددة: تفتح connection، تعمل warm-up للـ cache، أو تقفل كل حاجة بنظافة وقت الـ shutdown.",
          "When you call `NestFactory.create(AppModule)`, Nest scans the module graph, instantiates every provider (the instance loader), and then wires the routes. Along the way it calls specific hooks so you can act at a precise moment: open a connection, warm a cache, or tear everything down cleanly at shutdown.",
        ),
        diagram(`
          flowchart TD
            A["NestFactory.create"] --> B["Scan modules + resolve DI graph"]
            B --> C["Instantiate providers and controllers"]
            C --> D["onModuleInit - per module, deps first"]
            D --> E["onApplicationBootstrap"]
            E --> F["app.listen - serving traffic"]
            F --> G["SIGTERM received"]
            G --> H["onModuleDestroy"]
            H --> I["beforeApplicationShutdown"]
            I --> J["HTTP server closes"]
            J --> K["onApplicationShutdown"]
        `, t('ترتيب الـ hooks من الـ boot للـ shutdown', 'Hook order from boot to shutdown')),
        table(
          [t('الـ Hook', 'Hook'), t('بيتنده إمتى', 'When it fires'), t('استخدام نموذجي', 'Typical use')],
          ['onModuleInit()', t('بعد ما dependencies الـ module تتحل', "After the host module's dependencies are resolved"), t('فتح connection، تحميل config', 'Open a connection, load config')],
          ['onApplicationBootstrap()', t('بعد ما كل الـ modules تعمل init، قبل الـ listen', 'After all modules initialised, before listening'), t('warm-up للـ cache، تسجيل في service discovery', 'Warm caches, register in service discovery')],
          ['onModuleDestroy()', t('أول ما الـ shutdown signal يوصل', 'First, after a shutdown signal'), t('توقف عن قبول jobs جديدة', 'Stop accepting new jobs')],
          ['beforeApplicationShutdown(signal)', t('بعد onModuleDestroy، قبل قفل الـ connections', 'After onModuleDestroy, before connections close'), t('استنى الـ in-flight work يخلص', 'Wait for in-flight work to finish')],
          ['onApplicationShutdown(signal)', t('بعد ما الـ HTTP server يقفل', 'After the HTTP server has closed'), t('قفل DB/Redis pools', 'Close DB/Redis pools')],
        ),
      ]),
      sec('hooks-code', t('الـ Hooks في الكود', 'Hooks in code'), [
        p(
          "هنعمل `RedisService` بيفتح connection في `onModuleInit` ويقفلها في `onApplicationShutdown`. خلي بالك إن الـ hooks ممكن تكون `async` والـ Nest هيستنى الـ Promise قبل ما يكمّل.",
          "Here is a `RedisService` that connects in `onModuleInit` and disconnects in `onApplicationShutdown`. Hooks may be `async`; Nest awaits the returned Promise before moving on.",
        ),
        code('typescript', `
          import { Injectable, Logger, OnModuleInit, OnApplicationShutdown } from '@nestjs/common';
          import { createClient, RedisClientType } from 'redis';

          @Injectable()
          export class RedisService implements OnModuleInit, OnApplicationShutdown {
            private readonly logger = new Logger(RedisService.name);
            client!: RedisClientType;

            async onModuleInit() {
              this.client = createClient({ url: process.env.REDIS_URL });
              await this.client.connect();
              this.logger.log('Redis connected');
            }

            async onApplicationShutdown(signal?: string) {
              this.logger.log(\`Closing Redis (signal: \${signal})\`);
              await this.client.quit();
            }
          }
        `, {
          notes: [
            [5, 'الـ interfaces اختيارية بس بتديك type safety وبتوضح النية.', 'The interfaces are optional but give type safety and document intent.'],
            [9, 'Nest بيعمل await للـ Promise، فالـ app مش هيبدأ يستقبل requests قبل ما Redis يتصل.', 'Nest awaits the Promise, so the app will not serve requests before Redis is connected.'],
            [15, 'الـ signal بيوصل بس لو فعّلت `enableShutdownHooks()`.', 'The signal is only passed if `enableShutdownHooks()` is enabled.'],
          ],
          output: `
            [Nest] LOG [RedisService] Redis connected
            ^C
            [Nest] LOG [RedisService] Closing Redis (signal: SIGINT)
          `,
        }),
        code('typescript', `
          // main.ts
          async function bootstrap() {
            const app = await NestFactory.create(AppModule);
            app.enableShutdownHooks(); // listen for SIGTERM / SIGINT
            await app.listen(process.env.PORT ?? 3000);
          }
          bootstrap();
        `, { notes: [[4, 'من غيرها الـ shutdown hooks مش هتتنده خالص لما Docker يبعت SIGTERM.', 'Without it, shutdown hooks never run when Docker sends SIGTERM.']] }),
        warn(
          "الـ `enableShutdownHooks()` بتضيف listeners على الـ process signals، وده بيستهلك memory شوية. في الـ tests اللي بتعمل apps كتير في نفس الـ process ممكن يطلعلك `MaxListenersExceededWarning` — فعّلها في `main.ts` بس.",
          "`enableShutdownHooks()` registers process signal listeners, which costs some memory. In test suites that spin up many apps in one process you may see `MaxListenersExceededWarning` — enable it only in `main.ts`.",
        ),
      ]),
      sec('scopes', t('الـ Provider Scopes: DEFAULT و REQUEST و TRANSIENT', 'Provider scopes: DEFAULT, REQUEST, TRANSIENT'), [
        p(
          "الـ default إن كل provider **singleton**: instance واحد للـ app كله، بيتعمل وقت الـ boot. ده أسرع حاجة لأن Node بيشتغل single-threaded فمفيش مشكلة concurrency في الـ state المشترك طالما الـ service stateless. بس أحياناً محتاج state خاص بالـ request (زي الـ tenant ID) — هنا ييجي `Scope.REQUEST`.",
          "By default every provider is a **singleton**: one instance for the whole app, created at boot. That is the fastest option and safe in single-threaded Node as long as the service is stateless. Sometimes you need per-request state (e.g. a tenant ID) — that is what `Scope.REQUEST` is for.",
        ),
        code('typescript', `
          import { Injectable, Scope, Inject } from '@nestjs/common';
          import { REQUEST } from '@nestjs/core';
          import type { Request } from 'express';

          @Injectable({ scope: Scope.REQUEST })
          export class TenantContext {
            constructor(@Inject(REQUEST) private readonly req: Request) {}

            get tenantId(): string {
              return this.req.headers['x-tenant-id'] as string;
            }
          }

          @Injectable()
          export class InvoicesService {
            // InvoicesService becomes request-scoped too (scope bubbles up)
            constructor(private readonly tenant: TenantContext) {}
            findAll() {
              return this.repo.find({ where: { tenantId: this.tenant.tenantId } });
            }
          }
        `, {
          notes: [
            [5, 'instance جديد لكل request، وبيتمسح بعد الـ response.', 'A new instance per request, garbage-collected after the response.'],
            [7, 'الـ `REQUEST` token بيدّيك الـ request object الحالي.', 'The `REQUEST` token injects the current request object.'],
            [16, 'أي حاجة بتعمل inject لـ request-scoped provider بتبقى request-scoped هي كمان — لحد الـ controller.', 'Anything injecting a request-scoped provider becomes request-scoped too — all the way up to the controller.'],
          ],
        }),
        table(
          [t('الـ Scope', 'Scope'), t('عدد الـ instances', 'Instances'), t('التكلفة', 'Cost'), t('إمتى', 'When')],
          ['DEFAULT', t('واحد للـ app', 'One per app'), t('صفر بعد الـ boot', 'Zero after boot'), t('99% من الحالات', '99% of cases')],
          ['REQUEST', t('واحد لكل request', 'One per request'), t('allocation لكل request + الـ chain كله', 'Allocation per request for the whole chain'), t('multi-tenancy، per-request cache', 'Multi-tenancy, per-request caching')],
          ['TRANSIENT', t('واحد لكل consumer', 'One per consumer'), t('allocation وقت الـ injection', 'Allocation at injection time'), t('logger فيه context خاص بكل class', 'A logger with per-class context')],
        ),
        tip(
          "لو محتاج request-scoped بس عايز تقلل التكلفة في multi-tenant app، استخدم **durable providers** مع `ContextIdStrategy`: بتعمل DI sub-tree واحد لكل tenant بدل لكل request.",
          "If you need request scope but want to cut the cost in a multi-tenant app, use **durable providers** with a `ContextIdStrategy`: one DI sub-tree per tenant instead of per request.",
        ),
        mistake(
          "غلطة مشهورة: تحط state (زي `this.currentUser`) في singleton service. ده هيتشارك بين كل الـ requests المتزامنة وهيسرب data user لـ user تاني. يا إما تمرر الـ user كـ argument، يا إما تستخدم REQUEST scope أو `AsyncLocalStorage` (nestjs-cls).",
          "A classic bug: storing state (e.g. `this.currentUser`) on a singleton service. It is shared between concurrent requests and leaks one user's data to another. Pass the user as an argument, or use REQUEST scope or `AsyncLocalStorage` (nestjs-cls).",
        ),
      ]),
      sec('global-providers', t('الـ Global Providers: APP_GUARD و APP_PIPE وأخواتهم', 'Global enhancer providers: APP_GUARD, APP_PIPE and friends'), [
        p(
          "لما تعمل `app.useGlobalGuards(new AuthGuard())` في `main.ts`، الـ guard ده بيتعمل **برّه** الـ DI container، فمش هيقدر يعمل inject لأي service. الحل إنك تسجله كـ provider بالـ token الخاص.",
          "`app.useGlobalGuards(new AuthGuard())` in `main.ts` creates the guard **outside** the DI container, so it cannot inject services. The fix is to register it as a provider under a special token.",
        ),
        code('typescript', `
          import { Module } from '@nestjs/common';
          import { APP_GUARD, APP_INTERCEPTOR, APP_PIPE, APP_FILTER } from '@nestjs/core';

          @Module({
            providers: [
              { provide: APP_GUARD, useClass: JwtAuthGuard },
              { provide: APP_GUARD, useClass: RolesGuard },        // runs after JwtAuthGuard
              { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
              { provide: APP_PIPE, useValue: new ValidationPipe({ whitelist: true, transform: true }) },
              { provide: APP_FILTER, useClass: AllExceptionsFilter },
            ],
          })
          export class CoreModule {}
        `, {
          notes: [
            [6, 'الـ guard ده global ومع ذلك جوه الـ DI، فيقدر يعمل inject لـ `Reflector` و `JwtService`.', 'Global yet inside DI, so it can inject `Reflector` and `JwtService`.'],
            [7, 'ممكن تسجل نفس الـ token أكتر من مرة؛ الترتيب = ترتيب التسجيل.', 'You can register the same token many times; order = registration order.'],
          ],
        }),
      ]),
      sec('lazy', t('الـ Lazy-loading Modules', 'Lazy-loading modules'), [
        p(
          "في serverless (Lambda) الـ cold start بيفرق جداً. بدل ما تحمّل module تقيل (زي PDF generator) مع كل boot، حمّله أول مرة حد يحتاجه بالـ `LazyModuleLoader`.",
          "In serverless (Lambda) cold starts matter a lot. Instead of loading a heavy module (e.g. a PDF generator) on every boot, load it the first time someone needs it with `LazyModuleLoader`.",
        ),
        code('typescript', `
          import { Injectable } from '@nestjs/common';
          import { LazyModuleLoader } from '@nestjs/core';

          @Injectable()
          export class InvoicesService {
            constructor(private readonly lazyLoader: LazyModuleLoader) {}

            async exportPdf(id: string) {
              const { PdfModule } = await import('../pdf/pdf.module');
              const moduleRef = await this.lazyLoader.load(() => PdfModule);
              const { PdfService } = await import('../pdf/pdf.service');
              const pdf = moduleRef.get(PdfService);
              return pdf.render(id);
            }
          }
        `, {
          notes: [
            [9, 'الـ dynamic import بيأجل تحميل الكود نفسه من الـ disk.', 'The dynamic import defers loading the code itself from disk.'],
            [10, 'Nest بيعمل cache للـ module بعد أول load، فالمرات الجاية سريعة.', 'Nest caches the module after the first load, so later calls are fast.'],
          ],
        }),
        warn(
          "الـ lazy modules مينفعش يبقى فيها controllers أو gateways أو resolvers — الـ routes لازم تتسجل وقت الـ boot. استخدمها للـ services بس.",
          "Lazy-loaded modules cannot register controllers, gateways or resolvers — routes must be registered at boot. Use them for services only.",
        ),
      ]),
      sec('practices', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes & best practices'), [
        mistake(
          "إنك تعمل `setInterval` في `onModuleInit` ومتعملوش `clearInterval` في `onModuleDestroy` — الـ process مش هيقفل والـ tests هتعلق بـ open handles.",
          "Starting a `setInterval` in `onModuleInit` without clearing it in `onModuleDestroy` — the process never exits and tests hang with open handles.",
        ),
        best(
          "خلي كل الـ resources (DB, Redis, queues) تتقفل في `onApplicationShutdown`، وخلي الـ `stop_grace_period` في Docker أطول من أطول request عندك.",
          "Close every resource (DB, Redis, queues) in `onApplicationShutdown`, and set Docker's `stop_grace_period` longer than your slowest request.",
        ),
        best(
          "قبل ما تستخدم REQUEST scope جرّب `nestjs-cls` (مبني على `AsyncLocalStorage`) — بيديك per-request context من غير ما يحوّل الـ DI tree كله لـ request-scoped.",
          "Before reaching for REQUEST scope, try `nestjs-cls` (built on `AsyncLocalStorage`) — it gives per-request context without turning the whole DI tree request-scoped.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي لازم تعمله عشان `onApplicationShutdown` يتنده لما Kubernetes يبعت SIGTERM؟', 'What must you do for `onApplicationShutdown` to run when Kubernetes sends SIGTERM?'),
        options: [t('ولا حاجة، بيشتغل لوحده', 'Nothing, it runs automatically'), t('`app.enableShutdownHooks()`', '`app.enableShutdownHooks()`'), t('`process.on(\"exit\")`', '`process.on(\"exit\")`'), t('تخلي الـ provider REQUEST scoped', 'Make the provider REQUEST scoped')],
        answer: 1,
        explanation: t('الـ shutdown hooks متقفلة by default لأنها بتضيف signal listeners.', 'Shutdown hooks are disabled by default because they add signal listeners.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Controller بيعمل inject لـ service بيعمل inject لـ provider عليه `Scope.REQUEST`. الـ controller scope هيبقى إيه؟', 'A controller injects a service that injects a `Scope.REQUEST` provider. What is the controller scope?'),
        options: [t('Singleton', 'Singleton'), t('Request-scoped', 'Request-scoped'), t('Transient', 'Transient'), t('Error وقت الـ boot', 'Boot-time error')],
        answer: 1,
        explanation: t('الـ scope بيطلع لفوق (bubbles up) في سلسلة الـ injection.', 'Scope bubbles up the injection chain.'),
        difficulty: 'advanced',
      },
      {
        q: t('ليه `APP_GUARD` أحسن من `app.useGlobalGuards(new Guard())`؟', 'Why is `APP_GUARD` better than `app.useGlobalGuards(new Guard())`?'),
        options: [t('أسرع', 'It is faster'), t('بيخلي الـ guard جوه الـ DI فيقدر يعمل inject', 'It keeps the guard inside DI so it can inject dependencies'), t('بيشتغل قبل الـ middleware', 'It runs before middleware'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('الـ instance اللي بتعمله بـ `new` برّه الـ container مالوش dependencies.', 'An instance created with `new` outside the container has no injected dependencies.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي مينفعش يكون جوه lazy-loaded module؟', 'What can a lazy-loaded module NOT contain?'),
        options: [t('Services', 'Services'), t('Controllers', 'Controllers'), t('Factories', 'Factories'), t('Exports', 'Exports')],
        answer: 1,
        explanation: t('الـ routes بتتسجل وقت الـ bootstrap بس.', 'Routes are registered only during bootstrap.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Graceful queue worker', 'Graceful queue worker'),
        difficulty: 'advanced',
        requirements: [
          t('اعمل `PollerService` بيعمل poll كل ثانيتين لجدول jobs', 'Create a `PollerService` that polls a jobs table every 2 seconds'),
          t('وقت الـ shutdown يبطّل يعمل poll ويستنى الـ job الحالي يخلص', 'On shutdown it stops polling and waits for the current job to finish'),
        ],
        hints: [t('استخدم `onModuleDestroy` و `beforeApplicationShutdown`', 'Use `onModuleDestroy` and `beforeApplicationShutdown`')],
        expected: t('الـ process يقفل نضيف من غير ما job يتقطع في النص.', 'The process exits cleanly without interrupting a job midway.'),
        solution: {
          lang: 'typescript',
          code: `@Injectable()
export class PollerService implements OnModuleInit, OnModuleDestroy, BeforeApplicationShutdown {
  private timer?: NodeJS.Timeout;
  private current: Promise<void> = Promise.resolve();

  onModuleInit() {
    this.timer = setInterval(() => {
      this.current = this.current.then(() => this.processNext());
    }, 2000);
  }

  onModuleDestroy() {
    clearInterval(this.timer); // stop taking new work
  }

  async beforeApplicationShutdown() {
    await this.current; // drain in-flight work
  }

  private async processNext() { /* fetch + handle one job */ }
}`,
        },
        explanation: t(
          'الـ onModuleDestroy بيوقف الـ intake، والـ beforeApplicationShutdown بيستنى الشغل الحالي قبل ما الـ connections تتقفل في onApplicationShutdown.',
          'onModuleDestroy stops intake, and beforeApplicationShutdown awaits current work before connections are closed in onApplicationShutdown.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح ترتيب الـ lifecycle hooks في Nest.', 'Explain the order of Nest lifecycle hooks.'),
        a: t(
          'وقت الـ boot: `onModuleInit` لكل module (الـ dependencies الأول) بعدين `onApplicationBootstrap`. وقت الـ shutdown (بعد `enableShutdownHooks`): `onModuleDestroy` ثم `beforeApplicationShutdown` ثم قفل الـ server ثم `onApplicationShutdown`. كلهم ممكن يكونوا async والـ Nest بيستناهم.',
          'At boot: `onModuleInit` per module (dependencies first), then `onApplicationBootstrap`. At shutdown (with `enableShutdownHooks`): `onModuleDestroy`, `beforeApplicationShutdown`, server close, then `onApplicationShutdown`. All may be async and Nest awaits them.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('الـ hooks بتتنده على request-scoped providers؟', 'Are hooks called on request-scoped providers?')],
        mistakes: [t('نسيان إن الـ shutdown hooks مقفولة by default', 'Forgetting shutdown hooks are off by default')],
      },
      {
        q: t('إمتى تستخدم REQUEST scope وإيه تمنه؟', 'When would you use REQUEST scope and what does it cost?'),
        a: t(
          'لما تحتاج state خاص بالـ request زي tenant أو correlation ID جوه الـ DI. التمن: instance جديد لكل request لكل الـ chain اللي فوقه، وده بيقلل الـ throughput. البدائل: تمرير الـ context كـ argument، `AsyncLocalStorage`، أو durable providers.',
          'When you need per-request state like tenant or correlation ID inside DI. Cost: a new instance per request for the whole dependent chain, reducing throughput. Alternatives: pass context as arguments, `AsyncLocalStorage`, or durable providers.',
        ),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['nestjs-advanced-dynamic-modules', 'nestjs-deploy-docker', 'node'],
    realWorld: [
      t('Kubernetes بيبعت SIGTERM وقت الـ rolling deploy — الـ shutdown hooks بتمنع إن requests تتقطع.', 'Kubernetes sends SIGTERM during rolling deploys — shutdown hooks prevent dropped requests.'),
      t('SaaS multi-tenant بيستخدم durable providers عشان كل tenant ليه DB connection خاص.', 'Multi-tenant SaaS apps use durable providers so each tenant gets its own DB connection.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2. Dynamic modules & custom decorators
  {
    id: 'nestjs-advanced-dynamic-modules',
    title: t('Dynamic Modules متقدمة و Custom Decorators و Custom Providers', 'Advanced Dynamic Modules, Custom Decorators & Providers'),
    summary: t(
      'ابني modules قابلة لإعادة الاستخدام بـ ConfigurableModuleBuilder، وركّب decorators بـ applyDecorators و Reflector.createDecorator.',
      'Build reusable modules with ConfigurableModuleBuilder and compose decorators with applyDecorators and Reflector.createDecorator.',
    ),
    difficulty: 'advanced',
    minutes: 20,
    group: G,
    prerequisites: ['nestjs-advanced-lifecycle-scopes'],
    objectives: [
      t('تبني dynamic module بـ `forRoot` / `forRootAsync` من غير boilerplate', 'Build a dynamic module with `forRoot` / `forRootAsync` without boilerplate'),
      t('تعمل custom param decorators و composed decorators', 'Write custom param decorators and composed decorators'),
      t('تستخدم async factory providers صح', 'Use async factory providers correctly'),
    ],
    sections: [
      sec('why', t('ليه dynamic modules؟', 'Why dynamic modules?'), [
        p(
          "الـ static module زي `@Module({ providers: [X] })` ثابت. بس لو بتعمل library (زي `MailModule`) كل app محتاج يديله config مختلف — SMTP host، API key. الـ dynamic module هو method static بترجع `DynamicModule` object فيه providers متبنية على الـ options. ده نفس اللي بيعمله `TypeOrmModule.forRoot()` و `ConfigModule.forRoot()`.",
          "A static module like `@Module({ providers: [X] })` is fixed. A reusable library (e.g. `MailModule`) needs different config per app — SMTP host, API key. A dynamic module is a static method returning a `DynamicModule` whose providers are built from options. That is exactly what `TypeOrmModule.forRoot()` and `ConfigModule.forRoot()` do.",
        ),
        table(
          [t('الـ Convention', 'Convention'), t('المعنى', 'Meaning')],
          ['forRoot / forRootAsync', t('تتعمل مرة واحدة في الـ AppModule، config global', 'Configured once in AppModule, global config')],
          ['register / registerAsync', t('config مختلف لكل module بيستورده', 'Different config per importing module')],
          ['forFeature', t('بيستخدم config الـ forRoot ويضيف حاجة خاصة بالـ feature (زي repositories)', "Reuses forRoot config and adds feature-specific bits (e.g. repositories)")],
        ),
      ]),
      sec('builder', t('ConfigurableModuleBuilder', 'ConfigurableModuleBuilder'), [
        code('typescript', `
          // mail.module-definition.ts
          import { ConfigurableModuleBuilder } from '@nestjs/common';

          export interface MailModuleOptions {
            host: string;
            port: number;
            from: string;
          }

          export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN, OPTIONS_TYPE, ASYNC_OPTIONS_TYPE } =
            new ConfigurableModuleBuilder<MailModuleOptions>()
              .setClassMethodName('forRoot')
              .setExtras({ isGlobal: true }, (def, extras) => ({ ...def, global: extras.isGlobal }))
              .build();
        `, {
          notes: [
            [10, 'بيولّد class فيها `forRoot` و `forRootAsync` جاهزين.', 'Generates a class with ready-made `forRoot` and `forRootAsync`.'],
            [13, 'الـ extras بتسمح بخيارات بتأثر على الـ module نفسه (زي global) مش على الـ options.', 'Extras let options affect the module definition itself (e.g. global) rather than the options object.'],
          ],
        }),
        code('typescript', `
          // mail.module.ts
          @Module({ providers: [MailService], exports: [MailService] })
          export class MailModule extends ConfigurableModuleClass {}

          // mail.service.ts
          @Injectable()
          export class MailService {
            constructor(@Inject(MODULE_OPTIONS_TOKEN) private readonly opts: MailModuleOptions) {}
          }

          // app.module.ts
          @Module({
            imports: [
              ConfigModule.forRoot({ isGlobal: true }),
              MailModule.forRootAsync({
                isGlobal: true,
                inject: [ConfigService],
                useFactory: (cfg: ConfigService) => ({
                  host: cfg.getOrThrow('SMTP_HOST'),
                  port: cfg.getOrThrow<number>('SMTP_PORT'),
                  from: 'no-reply@shop.com',
                }),
              }),
            ],
          })
          export class AppModule {}
        `, {
          notes: [
            [3, 'الـ module بيورث forRoot/forRootAsync من الـ generated class.', 'The module inherits forRoot/forRootAsync from the generated class.'],
            [15, 'الـ async version بتستنى الـ ConfigService قبل ما تبني الـ options.', 'The async version waits for ConfigService before building options.'],
          ],
        }),
        info(
          "قبل `ConfigurableModuleBuilder` كنت بتكتب `forRoot` و `forRootAsync` بإيدك وتدعم `useFactory` و `useClass` و `useExisting` — حوالي 60 سطر boilerplate. الـ builder بيعمل ده كله.",
          "Before `ConfigurableModuleBuilder` you hand-wrote `forRoot` and `forRootAsync` supporting `useFactory`, `useClass` and `useExisting` — about 60 lines of boilerplate. The builder generates all of it.",
        ),
      ]),
      sec('async-providers', t('Async Factory Providers', 'Async factory providers'), [
        p(
          "الـ `useFactory` ممكن ترجع Promise. Nest هيستنى الـ Promise قبل ما يعمل instantiate لأي حد بيعتمد على الـ token ده — يعني الـ app مش هيبدأ لو الـ DB مش متاحة.",
          "`useFactory` may return a Promise. Nest awaits it before instantiating anything that depends on that token — so the app will not start if the DB is unavailable.",
        ),
        code('typescript', `
          export const PG_POOL = Symbol('PG_POOL');

          export const pgPoolProvider: FactoryProvider = {
            provide: PG_POOL,
            inject: [ConfigService],
            useFactory: async (cfg: ConfigService) => {
              const pool = new Pool({ connectionString: cfg.getOrThrow('DATABASE_URL'), max: 20 });
              await pool.query('SELECT 1'); // fail fast on boot
              return pool;
            },
          };
        `, {
          notes: [
            [1, 'استخدم `Symbol` كـ token عشان تتجنب تصادم الأسماء.', 'Use a `Symbol` as token to avoid name collisions.'],
            [8, 'لو الـ query فشلت الـ bootstrap هيفشل بدل ما يشتغل نص شغل.', 'If the query fails, bootstrap fails instead of running half-broken.'],
          ],
        }),
      ]),
      sec('decorators', t('Custom Decorators متقدمة', 'Advanced custom decorators'), [
        h('Param decorator', 'Param decorator'),
        code('typescript', `
          import { createParamDecorator, ExecutionContext } from '@nestjs/common';

          export const CurrentUser = createParamDecorator(
            (field: keyof JwtUser | undefined, ctx: ExecutionContext) => {
              const user = ctx.switchToHttp().getRequest().user as JwtUser;
              return field ? user?.[field] : user;
            },
          );

          // usage
          @Get('me')
          me(@CurrentUser() user: JwtUser, @CurrentUser('id') id: string) {}
        `, { notes: [[4, 'الـ argument الأول هو اللي بتمرره للـ decorator (`id` هنا).', "The first argument is what you pass to the decorator (`id` here)."]] }),
        h('Reflector.createDecorator و applyDecorators', 'Reflector.createDecorator & applyDecorators'),
        code('typescript', `
          import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
          import { Reflector } from '@nestjs/core';
          import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';

          export const Roles = Reflector.createDecorator<Role[]>();

          export function Auth(...roles: Role[]) {
            return applyDecorators(
              Roles(roles),
              UseGuards(JwtAuthGuard, RolesGuard),
              ApiBearerAuth(),
              ApiUnauthorizedResponse({ description: 'Unauthorized' }),
            );
          }

          // in RolesGuard
          const required = this.reflector.getAllAndOverride(Roles, [ctx.getHandler(), ctx.getClass()]);

          // usage: one line instead of four
          @Auth(Role.Admin)
          @Delete(':id')
          remove(@Param('id') id: string) {}
        `, {
          notes: [
            [5, 'type-safe: الـ Reflector هيعرف إن الـ value نوعها `Role[]` من غير string key.', 'Type-safe: the Reflector knows the value is `Role[]` with no string key.'],
            [8, '`applyDecorators` بتجمع decorators كتير في واحد.', '`applyDecorators` composes many decorators into one.'],
            [17, '`getAllAndOverride` بيدّي أولوية للـ method على الـ class.', '`getAllAndOverride` gives the method priority over the class.'],
          ],
        }),
        best(
          "خلي الـ decorators بتاعتك صغيرة ومركبة (composable). decorator اسمه `@Auth(Role.Admin)` بيقرأ زي جملة وبيمنع إن حد ينسى guard.",
          "Keep decorators small and composable. `@Auth(Role.Admin)` reads like a sentence and prevents anyone from forgetting a guard.",
        ),
        mistake(
          "إنك تستخدم `SetMetadata('roles', ...)` بـ string key في مكان و`'role'` في مكان تاني — typo بيعدي من غير error والـ guard بيسمح للكل. `Reflector.createDecorator` بيحل المشكلة دي.",
          "Using `SetMetadata('roles', ...)` in one place and `'role'` in another — the typo compiles fine and the guard allows everyone. `Reflector.createDecorator` eliminates this.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الفرق بين `forRoot` و `forFeature`؟', 'What is the difference between `forRoot` and `forFeature`?'),
        options: [t('مفيش فرق', 'None'), t('forRoot للـ config العام مرة واحدة، forFeature بيضيف حاجات خاصة بالـ module', 'forRoot configures globally once; forFeature adds module-specific providers'), t('forFeature async بس', 'forFeature is async only'), t('forRoot للـ tests', 'forRoot is for tests')],
        answer: 1,
        explanation: t('زي `TypeOrmModule.forRoot()` للـ connection و`forFeature([User])` للـ repositories.', 'Like `TypeOrmModule.forRoot()` for the connection and `forFeature([User])` for repositories.'),
        difficulty: 'intermediate',
      },
      {
        q: t('لو `useFactory` رجعت Promise بيحصل إيه؟', 'What happens if `useFactory` returns a Promise?'),
        options: [t('Error', 'Error'), t('Nest بيستناها قبل ما يعمل inject', 'Nest awaits it before injecting'), t('بيتعمل inject الـ Promise نفسه', 'The Promise itself is injected'), t('بتتجاهل', 'It is ignored')],
        answer: 1,
        explanation: t('ده اسمه async provider.', 'This is called an async provider.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`applyDecorators` بتعمل إيه؟', 'What does `applyDecorators` do?'),
        options: [t('بتجمع decorators في decorator واحد', 'Composes decorators into one'), t('بتعمل metadata', 'Creates metadata'), t('بتعمل guard', 'Creates a guard'), t('بتشغل decorators وقت الـ runtime', 'Runs decorators at runtime')],
        answer: 0,
        explanation: t('مفيدة لـ `@Auth()` وما شابه.', 'Useful for `@Auth()` and similar.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('StorageModule قابل لإعادة الاستخدام', 'Reusable StorageModule'),
        difficulty: 'advanced',
        requirements: [
          t('اعمل `StorageModule.forRootAsync` بياخد `{ driver: \"s3\" | \"local\", bucket?: string }`', 'Create `StorageModule.forRootAsync` taking `{ driver: \"s3\" | \"local\", bucket?: string }`'),
          t('الـ `STORAGE` token يرجع implementation على حسب الـ driver', 'The `STORAGE` token resolves to an implementation based on driver'),
        ],
        hints: [t('استخدم ConfigurableModuleBuilder وprovider بـ useFactory بيعمل inject لـ MODULE_OPTIONS_TOKEN', 'Use ConfigurableModuleBuilder plus a useFactory provider injecting MODULE_OPTIONS_TOKEN')],
        solution: {
          lang: 'typescript',
          code: `export interface StorageOptions { driver: 's3' | 'local'; bucket?: string }
export const { ConfigurableModuleClass, MODULE_OPTIONS_TOKEN } =
  new ConfigurableModuleBuilder<StorageOptions>().setClassMethodName('forRoot').build();

export const STORAGE = Symbol('STORAGE');

@Module({
  providers: [{
    provide: STORAGE,
    inject: [MODULE_OPTIONS_TOKEN],
    useFactory: (o: StorageOptions) =>
      o.driver === 's3' ? new S3Storage(o.bucket!) : new LocalStorage('./uploads'),
  }],
  exports: [STORAGE],
})
export class StorageModule extends ConfigurableModuleClass {}`,
        },
        explanation: t('الـ services بتعمل inject لـ `STORAGE` ومش عارفة الـ driver — Strategy pattern عن طريق DI.', 'Services inject `STORAGE` without knowing the driver — the Strategy pattern via DI.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تبني dynamic module؟', 'How do you build a dynamic module?'),
        a: t(
          'static method بترجع `{ module, providers, exports, imports, global }`. الـ options بتتسجل كـ provider (`MODULE_OPTIONS_TOKEN`) والـ services بتعملها inject. في Nest الحديث استخدم `ConfigurableModuleBuilder` عشان يولّد `forRoot` و`forRootAsync`.',
          'A static method returning `{ module, providers, exports, imports, global }`. Options are registered as a provider (`MODULE_OPTIONS_TOKEN`) that services inject. In modern Nest use `ConfigurableModuleBuilder` to generate `forRoot` and `forRootAsync`.',
        ),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `static forRoot(opts: Opts): DynamicModule {
  return { module: MailModule, providers: [{ provide: OPTS, useValue: opts }, MailService], exports: [MailService] };
}` },
      },
      {
        q: t('إزاي تعمل decorator `@Auth()` بيجمع guards و metadata و Swagger؟', 'How do you build an `@Auth()` decorator combining guards, metadata and Swagger?'),
        a: t('بـ `applyDecorators(Roles(roles), UseGuards(...), ApiBearerAuth())`.', 'With `applyDecorators(Roles(roles), UseGuards(...), ApiBearerAuth())`.'),
        level: 'mid',
        kind: 'coding',
      },
    ],
    related: ['nestjs-advanced-lifecycle-scopes', 'nestjs-advanced-email-files', 'nestjs-architecture-structure'],
    realWorld: [
      t('مكتبات زي `@nestjs/typeorm` و `@nestjs/bullmq` كلها dynamic modules.', 'Libraries like `@nestjs/typeorm` and `@nestjs/bullmq` are all dynamic modules.'),
      t('شركات بتعمل internal packages (logging, auth) كـ dynamic modules مشتركة بين الـ services.', 'Companies ship internal packages (logging, auth) as shared dynamic modules across services.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 3. Health, scheduling, caching, throttling
  {
    id: 'nestjs-advanced-health-cache-schedule',
    title: t('Health Checks و Scheduling و Caching و Rate Limiting', 'Health Checks, Scheduling, Caching & Rate Limiting'),
    summary: t(
      'أربع features إنتاجية: Terminus للـ health، `@nestjs/schedule` للـ cron، cache-manager مع Redis، و `@nestjs/throttler`.',
      'Four production features: Terminus health checks, `@nestjs/schedule` cron jobs, cache-manager with Redis, and `@nestjs/throttler`.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    group: G,
    objectives: [
      t('تعمل liveness و readiness endpoints بـ Terminus', 'Expose liveness and readiness endpoints with Terminus'),
      t('تشغّل cron jobs وتديرها ديناميكياً', 'Run cron jobs and manage them dynamically'),
      t('تعمل caching بـ Redis وتعرف تعمل invalidation', 'Cache with Redis and invalidate correctly'),
      t('تحمي الـ API بـ rate limiting متعدد المستويات', 'Protect the API with multi-tier rate limiting'),
    ],
    sections: [
      sec('health', t('Health Checks بـ Terminus', 'Health checks with Terminus'), [
        p(
          "الـ orchestrator (Kubernetes أو load balancer) محتاج يسأل: «الـ app ده عايش؟ جاهز ياخد traffic؟». **liveness** = الـ process مش متعلّق، **readiness** = الـ dependencies (DB، Redis) شغالة. لو خلطتهم، Kubernetes هيعمل restart للـ pods كلها لما الـ DB تقع، وده هيعمل كارثة.",
          "Orchestrators (Kubernetes, load balancers) need to ask: \"is this app alive? is it ready for traffic?\". **Liveness** = the process is not stuck; **readiness** = dependencies (DB, Redis) are up. Mixing them makes Kubernetes restart every pod when the DB blips — a cascading outage.",
        ),
        code('typescript', `
          import { Controller, Get } from '@nestjs/common';
          import { HealthCheck, HealthCheckService, TypeOrmHealthIndicator, MemoryHealthIndicator } from '@nestjs/terminus';

          @Controller('health')
          export class HealthController {
            constructor(
              private health: HealthCheckService,
              private db: TypeOrmHealthIndicator,
              private memory: MemoryHealthIndicator,
              private redis: RedisHealthIndicator,
            ) {}

            @Get('live')
            @HealthCheck()
            live() {
              return this.health.check([() => this.memory.checkHeap('heap', 512 * 1024 * 1024)]);
            }

            @Get('ready')
            @HealthCheck()
            ready() {
              return this.health.check([
                () => this.db.pingCheck('database', { timeout: 1500 }),
                () => this.redis.isHealthy('redis'),
              ]);
            }
          }
        `, {
          notes: [
            [16, 'الـ liveness مايعتمدش على الـ DB — بيشيك على الـ process بس.', 'Liveness does not depend on the DB — it checks only the process.'],
            [23, 'لو أي check فشل، Terminus بيرجع 503 والـ LB بيشيل الـ pod من الـ rotation.', 'If any check fails, Terminus returns 503 and the LB removes the pod from rotation.'],
          ],
          output: `
            GET /health/ready → 200
            {"status":"ok","info":{"database":{"status":"up"},"redis":{"status":"up"}},"error":{},"details":{...}}
          `,
        }),
        code('typescript', `
          // custom indicator (Terminus 11 API)
          @Injectable()
          export class RedisHealthIndicator {
            constructor(
              private readonly indicator: HealthIndicatorService,
              private readonly redis: RedisService,
            ) {}

            async isHealthy(key: string) {
              const check = this.indicator.check(key);
              try {
                await this.redis.client.ping();
                return check.up();
              } catch (e) {
                return check.down({ message: (e as Error).message });
              }
            }
          }
        `, { notes: [[10, '`HealthIndicatorService` هو الـ API الجديد بدل ما تورث من `HealthIndicator` (deprecated).', '`HealthIndicatorService` is the new API replacing inheritance from the deprecated `HealthIndicator`.']] }),
        version('Terminus 11+: استخدم `HealthIndicatorService` للـ custom indicators.', 'Terminus 11+: use `HealthIndicatorService` for custom indicators.'),
      ]),
      sec('schedule', t('Scheduling و Cron بـ @nestjs/schedule', 'Scheduling & cron with @nestjs/schedule'), [
        code('typescript', `
          // app.module.ts → imports: [ScheduleModule.forRoot()]
          import { Cron, CronExpression, Interval, SchedulerRegistry } from '@nestjs/schedule';

          @Injectable()
          export class CleanupTasks {
            private readonly logger = new Logger(CleanupTasks.name);
            constructor(private registry: SchedulerRegistry, private sessions: SessionsRepo) {}

            @Cron(CronExpression.EVERY_DAY_AT_3AM, { name: 'purge-sessions', timeZone: 'Africa/Cairo' })
            async purgeExpired() {
              const n = await this.sessions.deleteExpired();
              this.logger.log(\`Purged \${n} sessions\`);
            }

            @Interval('metrics', 30_000)
            flushMetrics() { /* ... */ }

            pause() {
              this.registry.getCronJob('purge-sessions').stop();
            }
          }
        `, {
          notes: [
            [9, 'حدد الـ timeZone صراحة؛ السيرفرات غالباً UTC.', 'Set timeZone explicitly; servers usually run in UTC.'],
            [19, '`SchedulerRegistry` بيخليك تعمل stop/start/add للـ jobs وقت الـ runtime.', '`SchedulerRegistry` lets you stop/start/add jobs at runtime.'],
          ],
        }),
        warn(
          "لو عندك 4 replicas، الـ `@Cron` هيشتغل 4 مرات! `@nestjs/schedule` in-process ومش distributed. الحل: BullMQ job schedulers (job واحد في Redis) أو distributed lock (Redlock) — شوف [[nestjs-queues-reliability]].",
          "With 4 replicas, `@Cron` runs 4 times! `@nestjs/schedule` is in-process, not distributed. Fix: BullMQ job schedulers (a single job in Redis) or a distributed lock (Redlock) — see [[nestjs-queues-reliability]].",
        ),
      ]),
      sec('cache', t('Caching بـ cache-manager و Redis', 'Caching with cache-manager and Redis'), [
        p(
          "الـ `@nestjs/cache-manager` في الإصدارات الحديثة مبني على **Keyv**، فتقدر تحط Redis store بسهولة. الـ TTL بالـ **milliseconds**.",
          "Modern `@nestjs/cache-manager` is built on **Keyv**, so plugging in a Redis store is easy. TTL is in **milliseconds**.",
        ),
        code('typescript', `
          import { CacheModule, CacheInterceptor, CACHE_MANAGER, CacheTTL } from '@nestjs/cache-manager';
          import KeyvRedis from '@keyv/redis';
          import { Cache } from 'cache-manager';

          @Module({
            imports: [
              CacheModule.registerAsync({
                isGlobal: true,
                inject: [ConfigService],
                useFactory: (cfg: ConfigService) => ({
                  ttl: 60_000,
                  stores: [new KeyvRedis(cfg.getOrThrow('REDIS_URL'))],
                }),
              }),
            ],
          })
          export class AppModule {}

          @Injectable()
          export class ProductsService {
            constructor(@Inject(CACHE_MANAGER) private cache: Cache, private repo: ProductsRepo) {}

            async findOne(id: string) {
              const key = \`product:\${id}\`;
              const hit = await this.cache.get<Product>(key);
              if (hit) return hit;
              const product = await this.repo.findOneByOrFail({ id });
              await this.cache.set(key, product, 5 * 60_000);
              return product;
            }

            async update(id: string, dto: UpdateProductDto) {
              const p = await this.repo.save({ id, ...dto });
              await this.cache.del(\`product:\${id}\`);
              return p;
            }
          }
        `, {
          notes: [
            [12, '`stores` array — ممكن تحط memory store قبل Redis كـ L1/L2.', '`stores` array — you may put a memory store before Redis as L1/L2.'],
            [24, 'cache-aside pattern: اقرا من الـ cache الأول.', 'Cache-aside pattern: read from cache first.'],
            [34, 'الـ invalidation بعد الـ write — أصعب جزء في الـ caching.', 'Invalidation after write — the hardest part of caching.'],
          ],
        }),
        code('typescript', `
          @Controller('categories')
          @UseInterceptors(CacheInterceptor)
          export class CategoriesController {
            @Get()
            @CacheTTL(10 * 60_000)
            findAll() { return this.service.findAll(); }
          }
        `, { notes: [[2, 'الـ `CacheInterceptor` بيعمل cache لـ GET responses بالـ URL كـ key.', '`CacheInterceptor` caches GET responses keyed by URL.']] }),
        warn(
          "متستخدمش `CacheInterceptor` على endpoints بترجع data خاصة بالـ user (زي `/me`) — الـ key هو الـ URL بس، فـ user هيشوف data user تاني. اعمل override لـ `trackBy()` أو اعمل cache يدوي.",
          "Never use `CacheInterceptor` on user-specific endpoints (like `/me`) — the key is just the URL, so one user sees another's data. Override `trackBy()` or cache manually.",
        ),
        version('cache-manager v6 / @nestjs/cache-manager v3: Keyv stores والـ TTL بالـ ms.', 'cache-manager v6 / @nestjs/cache-manager v3: Keyv stores, TTL in ms.'),
      ]),
      sec('throttle', t('Rate Limiting بـ @nestjs/throttler', 'Rate limiting with @nestjs/throttler'), [
        code('typescript', `
          import { ThrottlerModule, ThrottlerGuard, Throttle, SkipThrottle } from '@nestjs/throttler';
          import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';

          @Module({
            imports: [
              ThrottlerModule.forRootAsync({
                inject: [ConfigService],
                useFactory: (cfg: ConfigService) => ({
                  throttlers: [
                    { name: 'short', ttl: 1_000, limit: 5 },
                    { name: 'long', ttl: 60_000, limit: 100 },
                  ],
                  storage: new ThrottlerStorageRedisService(cfg.getOrThrow('REDIS_URL')),
                }),
              }),
            ],
            providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
          })
          export class AppModule {}

          @Controller('auth')
          export class AuthController {
            @Throttle({ short: { limit: 1, ttl: 1_000 }, long: { limit: 5, ttl: 60_000 } })
            @Post('login')
            login(@Body() dto: LoginDto) {}

            @SkipThrottle()
            @Get('health')
            health() {}
          }
        `, {
          notes: [
            [10, 'أكتر من throttler: burst قصير و limit طويل.', 'Multiple throttlers: a short burst limit and a long window limit.'],
            [13, 'الـ storage الـ default في الـ memory — مع replicas كتير لازم Redis.', 'Default storage is in-memory — multiple replicas need Redis.'],
            [23, 'login أشد عشان يمنع brute force.', 'Login is stricter to prevent brute force.'],
          ],
          output: `
            HTTP/1.1 429 Too Many Requests
            Retry-After: 1
            {"statusCode":429,"message":"ThrottlerException: Too Many Requests"}
          `,
        }),
        tip(
          "لو الـ app ورا Nginx أو load balancer، الـ IP اللي هيوصل هو IP الـ proxy. فعّل `app.set('trust proxy', 1)` (Express) عشان الـ throttler يشوف IP العميل الحقيقي.",
          "Behind Nginx or a load balancer the visible IP is the proxy's. Enable `app.set('trust proxy', 1)` (Express) so the throttler sees the real client IP.",
        ),
      ]),
      sec('compare', t('مقارنة وأفضل ممارسات', 'Comparison & best practices'), [
        table(
          [t('الميزة', 'Feature'), t('الـ Package', 'Package'), t('Distributed؟', 'Distributed?'), t('ملاحظة', 'Note')],
          ['Health', '@nestjs/terminus', t('مش محتاج', 'N/A'), t('افصل live عن ready', 'Separate live from ready')],
          ['Cron', '@nestjs/schedule', t('لا — بيشتغل على كل replica', 'No — runs on every replica'), t('استخدم BullMQ لو عندك scale', 'Use BullMQ when scaled')],
          ['Cache', '@nestjs/cache-manager + Keyv', t('أيوه مع Redis', 'Yes with Redis'), t('TTL بالـ ms', 'TTL in ms')],
          ['Rate limit', '@nestjs/throttler', t('أيوه مع Redis storage', 'Yes with Redis storage'), t('trust proxy', 'trust proxy')],
        ),
        best(
          "اعمل cache للـ reads التقيلة اللي بتتغير قليل (catalog، settings) واعمل invalidation صريح؛ متعملش cache لكل حاجة عشان الـ stale data بتعمل bugs صعبة.",
          "Cache heavy, rarely changing reads (catalog, settings) with explicit invalidation; do not cache everything — stale data causes nasty bugs.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ readiness probe لازم يشيك على إيه؟', 'What should a readiness probe check?'),
        options: [t('الـ heap بس', 'Heap only'), t('الـ dependencies زي DB و Redis', 'Dependencies like DB and Redis'), t('ولا حاجة', 'Nothing'), t('الـ CPU', 'CPU')],
        answer: 1,
        explanation: t('readiness = جاهز ياخد traffic؛ liveness = الـ process عايش.', 'Readiness = able to take traffic; liveness = process alive.'),
        difficulty: 'intermediate',
      },
      {
        q: t('عندك 3 replicas وعليهم `@Cron` كل دقيقة. هيشتغل كام مرة في الدقيقة؟', 'You have 3 replicas with a per-minute `@Cron`. How many runs per minute?'),
        options: [t('مرة واحدة', 'Once'), t('3 مرات', '3 times'), t('ولا مرة', 'Never'), t('عشوائي', 'Random')],
        answer: 1,
        explanation: t('كل process بيشغل الـ scheduler بتاعه.', 'Each process runs its own scheduler.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ TTL في `@nestjs/cache-manager` v3 بوحدة إيه؟', 'In `@nestjs/cache-manager` v3, what unit is TTL?'),
        options: [t('ثواني', 'Seconds'), t('milliseconds', 'Milliseconds'), t('دقايق', 'Minutes'), t('ticks', 'Ticks')],
        answer: 1,
        explanation: t('من cache-manager v5 فما فوق بقت بالـ ms.', 'Since cache-manager v5 it is milliseconds.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Cache مع invalidation بالـ tags', 'Cache with tag-style invalidation'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل cache لـ `GET /products?category=x` لمدة 5 دقايق', 'Cache `GET /products?category=x` for 5 minutes'),
          t('لما أي product في الـ category يتعدل، امسح الـ cache بتاعها', 'When any product in the category changes, clear its cache'),
        ],
        solution: {
          lang: 'typescript',
          code: `async listByCategory(category: string) {
  const key = \`products:cat:\${category}\`;
  return (await this.cache.get(key)) ?? this.load(key, category);
}
private async load(key: string, category: string) {
  const items = await this.repo.find({ where: { category } });
  await this.cache.set(key, items, 300_000);
  return items;
}
async update(id: string, dto: UpdateProductDto) {
  const before = await this.repo.findOneByOrFail({ id });
  const saved = await this.repo.save({ ...before, ...dto });
  await Promise.all([
    this.cache.del(\`products:cat:\${before.category}\`),
    this.cache.del(\`products:cat:\${saved.category}\`),
  ]);
  return saved;
}`,
        },
        explanation: t('بنمسح الـ category القديمة والجديدة عشان لو الـ product اتنقل.', 'We clear both old and new categories in case the product moved.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تمنع cron job إنه يشتغل مرتين في cluster؟', 'How do you stop a cron job from running twice in a cluster?'),
        a: t(
          'يا إما تشغله في worker واحد مخصص، يا إما تستخدم BullMQ job scheduler (الـ job بيتخزن مرة في Redis وworker واحد بس ياخده)، يا إما distributed lock بـ `SET key NX PX`.',
          'Run it in a single dedicated worker, use a BullMQ job scheduler (stored once in Redis, consumed by one worker), or take a distributed lock with `SET key NX PX`.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('إيه الفرق بين liveness و readiness؟', 'What is the difference between liveness and readiness?'),
        a: t(
          'liveness فشلها = restart للـ container. readiness فشلها = شيل الـ pod من الـ load balancer مؤقتاً. عشان كده الـ DB تتشيك في readiness بس.',
          'A failing liveness probe restarts the container; a failing readiness probe temporarily removes the pod from load balancing. So check the DB only in readiness.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه الـ throttler بيعمل block لكل الـ users ورا الـ load balancer؟', 'Why does the throttler block all users behind the load balancer?'),
        a: t('لأنه شايف IP الـ proxy بس. الحل `trust proxy` وقراءة `X-Forwarded-For` بأمان.', 'It only sees the proxy IP. Fix with `trust proxy` and safe `X-Forwarded-For` handling.'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['nestjs-queues-reliability', 'nestjs-deploy-docker', 'caching-messaging'],
    realWorld: [
      t('Kubernetes readinessProbe بيشاور على `/health/ready`.', 'A Kubernetes readinessProbe points at `/health/ready`.'),
      t('APIs عامة زي GitHub بتطبق rate limit على الـ login أشد من الباقي.', 'Public APIs like GitHub apply stricter rate limits to login.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 4. Files, static assets, email
  {
    id: 'nestjs-advanced-email-files',
    title: t('رفع الملفات والـ Static Assets والإيميل', 'File Uploads, Static Assets & Email'),
    summary: t(
      'ارفع ملفات بأمان مع validation، قدّم static files، وابعت إيميلات بـ templates من غير ما تعطّل الـ request.',
      'Upload files safely with validation, serve static files, and send templated email without blocking the request.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: G,
    objectives: [
      t('تستخدم `FileInterceptor` و `ParseFilePipeBuilder`', 'Use `FileInterceptor` and `ParseFilePipeBuilder`'),
      t('تختار بين disk و memory storage و S3 presigned URLs', 'Choose between disk, memory storage and S3 presigned URLs'),
      t('تقدم static assets بـ `ServeStaticModule`', 'Serve static assets with `ServeStaticModule`'),
      t('تبني `MailService` بـ nodemailer و templates', 'Build a `MailService` with nodemailer and templates'),
    ],
    sections: [
      sec('upload', t('رفع الملفات بـ Multer', 'File uploads with Multer'), [
        p(
          "الـ Express adapter بيستخدم **Multer** تحت. `FileInterceptor('avatar')` بيقرا الـ field اسمه `avatar` من `multipart/form-data`. الـ validation بتتعمل بـ `ParseFilePipe` على حجم ونوع الملف.",
          "The Express adapter uses **Multer** under the hood. `FileInterceptor('avatar')` reads the `avatar` field from `multipart/form-data`. Validate size and type with `ParseFilePipe`.",
        ),
        code('typescript', `
          import { Controller, Post, UploadedFile, UseInterceptors, ParseFilePipeBuilder, HttpStatus } from '@nestjs/common';
          import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
          import { diskStorage } from 'multer';
          import { randomUUID } from 'node:crypto';
          import { extname } from 'node:path';

          @Controller('users')
          export class AvatarController {
            @Post('me/avatar')
            @UseInterceptors(FileInterceptor('avatar', {
              storage: diskStorage({
                destination: './uploads/avatars',
                filename: (_req, file, cb) => cb(null, randomUUID() + extname(file.originalname)),
              }),
              limits: { fileSize: 2 * 1024 * 1024 },
            }))
            upload(
              @UploadedFile(
                new ParseFilePipeBuilder()
                  .addFileTypeValidator({ fileType: /^image\\/(png|jpeg|webp)$/ })
                  .addMaxSizeValidator({ maxSize: 2 * 1024 * 1024 })
                  .build({ errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY }),
              )
              file: Express.Multer.File,
            ) {
              return { path: file.path, size: file.size };
            }

            @Post('me/documents')
            @UseInterceptors(FilesInterceptor('docs', 5))
            uploadMany(@UploadedFiles() files: Express.Multer.File[]) {
              return files.map((f) => f.originalname);
            }
          }
        `, {
          notes: [
            [13, 'متستخدمش `originalname` كاسم الملف — path traversal و تصادم أسماء.', 'Never use `originalname` as the stored name — path traversal and collisions.'],
            [15, '`limits` بيوقف الـ upload بدري قبل ما الملف كله يتقري.', '`limits` aborts early before the whole file is read.'],
            [20, 'في Nest 11 الـ `FileTypeValidator` بيشيك على الـ magic bytes مش الـ mimetype اللي العميل بعته بس.', 'In Nest 11 `FileTypeValidator` checks magic bytes, not just the client-sent mimetype.'],
            [30, '`FilesInterceptor` لملفات متعددة بحد أقصى 5.', '`FilesInterceptor` for multiple files, max 5.'],
          ],
        }),
        table(
          [t('الاستراتيجية', 'Strategy'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
          [t('Memory storage', 'Memory storage'), t('بسيط، كويس لملفات صغيرة تتعالج فوراً', 'Simple, fine for small files processed immediately'), t('ملف 500MB = RAM 500MB', 'A 500MB file = 500MB RAM')],
          [t('Disk storage', 'Disk storage'), t('مش بيستهلك RAM', 'No RAM pressure'), t('مش بيشتغل مع replicas كتير من غير shared volume', 'Breaks with multiple replicas without a shared volume')],
          [t('S3 presigned URL', 'S3 presigned URL'), t('الملف مش بيعدي على السيرفر خالص؛ scale ممتاز', 'File never touches your server; scales great'), t('تعقيد أكتر + لازم تأكد الرفع بعدها', 'More complexity, must confirm upload afterwards')],
        ),
        best(
          "في production: العميل يطلب presigned URL من الـ API، يرفع لـ S3 مباشرة، وبعدين الـ API يحط job في queue عشان يعالج الملف — شوف [[nestjs-queues-reliability]] و [[nestjs-project-file-processing]].",
          "In production: the client requests a presigned URL, uploads directly to S3, then the API enqueues a processing job — see [[nestjs-queues-reliability]] and [[nestjs-project-file-processing]].",
        ),
      ]),
      sec('static', t('الـ Static Assets', 'Static assets'), [
        code('typescript', `
          import { ServeStaticModule } from '@nestjs/serve-static';
          import { join } from 'node:path';

          @Module({
            imports: [
              ServeStaticModule.forRoot({
                rootPath: join(__dirname, '..', 'client', 'dist'),
                exclude: ['/api/{*path}'],
              }),
            ],
          })
          export class AppModule {}

          // or with the Express adapter directly
          const app = await NestFactory.create<NestExpressApplication>(AppModule);
          app.useStaticAssets(join(__dirname, '..', 'public'), { prefix: '/static', maxAge: '7d' });
        `, {
          notes: [
            [7, 'بيقدّم SPA (Angular/React build) من نفس السيرفر.', 'Serves an SPA (Angular/React build) from the same server.'],
            [8, 'Express 5 / path-to-regexp v8 بيستخدم `{*path}` بدل `*`.', 'Express 5 / path-to-regexp v8 uses `{*path}` instead of `*`.'],
          ],
        }),
        tip("في production خلي Nginx أو CDN يقدّم الـ static files — Node مش أحسن حاجة في ده.", "In production let Nginx or a CDN serve static files — Node is not the best tool for it."),
      ]),
      sec('email', t('إرسال الإيميلات', 'Sending email'), [
        p(
          "إرسال إيميل عن طريق SMTP ممكن ياخد ثانيتين أو يفشل. لو عملته جوه الـ request، الـ user هيستنى، ولو الـ SMTP وقع الـ registration هيفشل. عشان كده: `MailService` بسيط + بتنده من queue processor.",
          "Sending SMTP email can take seconds or fail. Doing it inside the request makes the user wait, and an SMTP outage breaks registration. So: a simple `MailService`, called from a queue processor.",
        ),
        code('typescript', `
          import { Injectable } from '@nestjs/common';
          import { createTransport, Transporter } from 'nodemailer';
          import Handlebars from 'handlebars';
          import { readFile } from 'node:fs/promises';

          @Injectable()
          export class MailService {
            private transporter: Transporter;
            private cache = new Map<string, HandlebarsTemplateDelegate>();

            constructor(@Inject(MODULE_OPTIONS_TOKEN) private opts: MailModuleOptions) {
              this.transporter = createTransport({ host: opts.host, port: opts.port, auth: opts.auth });
            }

            private async template(name: string) {
              if (!this.cache.has(name)) {
                const src = await readFile(\`templates/\${name}.hbs\`, 'utf8');
                this.cache.set(name, Handlebars.compile(src));
              }
              return this.cache.get(name)!;
            }

            async send(to: string, subject: string, template: string, ctx: object) {
              const html = (await this.template(template))(ctx);
              return this.transporter.sendMail({ from: this.opts.from, to, subject, html });
            }
          }
        `, {
          notes: [
            [12, 'الـ transporter بيعمل connection pool — اعمله مرة واحدة.', 'The transporter pools connections — create it once.'],
            [17, 'compile مرة واحدة وcache — الـ compile مكلف.', 'Compile once and cache — compilation is expensive.'],
          ],
        }),
        code('typescript', `
          // auth.service.ts — enqueue, don't send inline
          async register(dto: RegisterDto) {
            const user = await this.users.create(dto);
            await this.mailQueue.add('welcome', { userId: user.id }, { attempts: 5, backoff: { type: 'exponential', delay: 2000 } });
            return user;
          }
        `, { notes: [[4, 'الـ request يرجع فوراً والإيميل بيتبعت في الخلفية مع retries.', 'The request returns immediately; the email is sent in the background with retries.']] }),
        mistake(
          "إنك تعمل `await this.mail.send(...)` جوه `register()` — لو الـ SMTP بطيء، الـ registration endpoint بقى بطيء؛ لو وقع، الـ user اتعمل بس الـ response 500.",
          "Doing `await this.mail.send(...)` inside `register()` — slow SMTP makes registration slow; if SMTP is down the user is created but the response is a 500.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه متخزنش الملف بـ `file.originalname`؟', 'Why not store a file under `file.originalname`?'),
        options: [t('عشان الأداء', 'Performance'), t('path traversal وتصادم أسماء', 'Path traversal and name collisions'), t('Multer مش بيسمح', 'Multer forbids it'), t('مفيش مشكلة', 'No issue')],
        answer: 1,
        explanation: t('اسم زي `../../etc/passwd` أو ملفين بنفس الاسم.', 'Names like `../../etc/passwd` or two files with the same name.'),
        difficulty: 'beginner',
      },
      {
        q: t('أحسن طريقة لرفع ملفات كبيرة في app عليه replicas كتير؟', 'Best way to upload big files in an app with many replicas?'),
        options: [t('Memory storage', 'Memory storage'), t('Disk storage', 'Disk storage'), t('S3 presigned URL', 'S3 presigned URL'), t('Base64 في JSON', 'Base64 in JSON')],
        answer: 2,
        explanation: t('الملف بيروح لـ S3 مباشرة.', 'The file goes straight to S3.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه نبعت الإيميل من queue؟', 'Why send email from a queue?'),
        options: [t('عشان الـ request ميستناش والـ retries تكون تلقائية', 'So the request does not wait and retries are automatic'), t('SMTP بيطلب كده', 'SMTP requires it'), t('أرخص', 'Cheaper'), t('عشان الـ HTML', 'For HTML')],
        answer: 0,
        explanation: t('فصل الشغل البطيء وغير الموثوق عن الـ request path.', 'Decouples slow, unreliable work from the request path.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Avatar upload آمن', 'Secure avatar upload'),
        difficulty: 'intermediate',
        requirements: [
          t('اقبل png/jpeg/webp بس، أقصى 1MB', 'Accept only png/jpeg/webp, max 1MB'),
          t('رجّع 422 لو الملف مش مطابق', 'Return 422 for invalid files'),
          t('خزّن باسم UUID', 'Store under a UUID name'),
        ],
        solution: {
          lang: 'typescript',
          code: `@Post('avatar')
@UseInterceptors(FileInterceptor('avatar', { limits: { fileSize: 1_048_576 } }))
upload(
  @UploadedFile(new ParseFilePipeBuilder()
    .addFileTypeValidator({ fileType: /^image\\/(png|jpeg|webp)$/ })
    .addMaxSizeValidator({ maxSize: 1_048_576 })
    .build({ errorHttpStatusCode: 422 }))
  file: Express.Multer.File,
) {
  const name = randomUUID() + extname(file.originalname).toLowerCase();
  return this.storage.put(\`avatars/\${name}\`, file.buffer, file.mimetype);
}`,
        },
        explanation: t('الـ limits بتوقف الملفات الكبيرة بدري، والـ pipe بيتأكد من النوع الحقيقي.', 'limits stops large files early; the pipe verifies the real type.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تتعامل مع upload ملف 2GB؟', 'How would you handle a 2GB file upload?'),
        a: t(
          'مستحيل في memory. الأفضل presigned multipart upload لـ S3 مباشرة من العميل، بعدين event/queue job للمعالجة. لو لازم يعدي على السيرفر، استخدم streaming (busboy) لـ S3 من غير buffering.',
          'Never in memory. Prefer presigned multipart uploads directly to S3 from the client, then an event/queue job for processing. If it must pass through the server, stream it (busboy) to S3 without buffering.',
        ),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('إزاي تمنع حد يرفع ملف `.exe` متسمّي `.png`؟', 'How do you stop someone uploading an `.exe` renamed to `.png`?'),
        a: t('تشيك على الـ magic bytes (Nest 11 `FileTypeValidator` بيعمل كده) مش الـ extension ولا الـ mimetype اللي العميل بعته، وتعمل virus scan في الـ processing.', 'Check magic bytes (Nest 11 `FileTypeValidator` does this), not the extension or client mimetype, and virus-scan during processing.'),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['nestjs-queues-bullmq', 'nestjs-project-file-processing', 'security'],
    realWorld: [
      t('تطبيقات زي Slack بترفع الملفات بـ presigned URLs وبتعالجها في الخلفية.', 'Apps like Slack upload via presigned URLs and process files in the background.'),
      t('إيميلات الـ welcome و reset password دايماً من queue.', 'Welcome and password-reset emails always go through a queue.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 5. Logging, Swagger, versioning
  {
    id: 'nestjs-advanced-logging-swagger',
    title: t('Structured Logging و Swagger و API Versioning', 'Structured Logging, Swagger & API Versioning'),
    summary: t(
      'سجّل logs JSON قابلة للبحث بـ pino، اعمل docs تلقائية بـ OpenAPI، وطوّر الـ API من غير ما تكسر العملاء.',
      'Emit searchable JSON logs with pino, generate OpenAPI docs automatically, and evolve your API without breaking clients.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: G,
    objectives: [
      t('تبدّل الـ Nest logger بـ nestjs-pino مع correlation IDs و redaction', 'Replace the Nest logger with nestjs-pino including correlation IDs and redaction'),
      t('تعمل Swagger docs بالـ CLI plugin', 'Generate Swagger docs with the CLI plugin'),
      t('تفعّل URI و header versioning', 'Enable URI and header versioning'),
    ],
    sections: [
      sec('logging', t('Structured Logging بـ pino', 'Structured logging with pino'), [
        p(
          "الـ log زي `User 42 logged in` حلو للعين بس صعب تعمل عليه query في Loki أو Elasticsearch. الـ **structured log** = JSON فيه fields: `level`, `reqId`, `userId`, `msg`. **pino** من أسرع loggers في Node لأنه بيكتب JSON على stdout ويسيب الـ formatting لـ process تاني.",
          "A log like `User 42 logged in` is readable but hard to query in Loki or Elasticsearch. A **structured log** is JSON with fields: `level`, `reqId`, `userId`, `msg`. **pino** is among the fastest Node loggers because it writes JSON to stdout and leaves formatting to another process.",
        ),
        code('typescript', `
          import { LoggerModule } from 'nestjs-pino';
          import { randomUUID } from 'node:crypto';

          @Module({
            imports: [
              LoggerModule.forRoot({
                pinoHttp: {
                  level: process.env.LOG_LEVEL ?? 'info',
                  genReqId: (req, res) => {
                    const id = req.headers['x-request-id'] ?? randomUUID();
                    res.setHeader('x-request-id', id);
                    return id;
                  },
                  redact: ['req.headers.authorization', 'req.headers.cookie', '*.password'],
                  transport: process.env.NODE_ENV !== 'production' ? { target: 'pino-pretty' } : undefined,
                },
              }),
            ],
          })
          export class AppModule {}

          // main.ts
          const app = await NestFactory.create(AppModule, { bufferLogs: true });
          app.useLogger(app.get(Logger)); // Logger from nestjs-pino
        `, {
          notes: [
            [9, 'correlation ID: لو جالك من الـ gateway استخدمه، لو لأ اعمل واحد.', 'Correlation ID: reuse the one from the gateway, or create one.'],
            [14, '`redact` بيشيل الـ secrets قبل ما تتكتب — إلزامي.', '`redact` strips secrets before writing — mandatory.'],
            [15, 'pretty في الـ dev بس؛ في الـ prod JSON خام.', 'Pretty in dev only; raw JSON in prod.'],
            [22, '`bufferLogs` بيحفظ logs الـ bootstrap لحد ما pino يتوصل.', '`bufferLogs` holds bootstrap logs until pino is attached.'],
          ],
          output: `{"level":30,"time":1764400000000,"reqId":"9f1c...","req":{"method":"POST","url":"/orders"},"res":{"statusCode":201},"responseTime":42,"msg":"request completed"}`,
        }),
        code('typescript', `
          @Injectable()
          export class OrdersService {
            constructor(@InjectPinoLogger(OrdersService.name) private readonly logger: PinoLogger) {}

            async place(userId: string, dto: CreateOrderDto) {
              const order = await this.repo.create(userId, dto);
              this.logger.info({ orderId: order.id, total: order.total }, 'order placed');
              return order;
            }
          }
        `, { notes: [[7, 'الـ object الأول fields، والـ string الرسالة. الـ reqId بيتضاف تلقائي.', 'First arg is fields, second the message. reqId is added automatically.']] }),
        version("Nest 11: الـ `ConsoleLogger` الـ built-in بقى يدعم `json: true` لو مش عايز dependency إضافية.", "Nest 11: the built-in `ConsoleLogger` supports `json: true` if you want no extra dependency."),
      ]),
      sec('swagger', t('Swagger / OpenAPI', 'Swagger / OpenAPI'), [
        code('typescript', `
          import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

          const config = new DocumentBuilder()
            .setTitle('Shop API')
            .setVersion('1.0')
            .addBearerAuth()
            .build();
          const documentFactory = () => SwaggerModule.createDocument(app, config);
          SwaggerModule.setup('docs', app, documentFactory, { jsonDocumentUrl: 'docs/json' });
        `, { notes: [[8, 'factory function بتتنده lazy أول ما حد يفتح الـ docs.', 'A factory, invoked lazily when someone opens the docs.']] }),
        code('json', `
          {
            "compilerOptions": {
              "plugins": [{ "name": "@nestjs/swagger", "options": { "classValidatorShim": true, "introspectComments": true } }]
            }
          }
        `, { title: t('nest-cli.json', 'nest-cli.json'), notes: [[3, 'الـ plugin بيقرا الـ TS types والـ class-validator decorators ويولّد `@ApiProperty` لوحده.', 'The plugin reads TS types and class-validator decorators and generates `@ApiProperty` automatically.']] }),
        code('typescript', `
          export class CreateProductDto {
            /** Product display name */
            @IsString() @Length(2, 120)
            name: string;

            @IsInt() @Min(0)
            priceCents: number;
          }

          @ApiTags('products')
          @Controller('products')
          export class ProductsController {
            @Post()
            @ApiCreatedResponse({ type: ProductDto })
            @ApiConflictResponse({ description: 'SKU already exists' })
            create(@Body() dto: CreateProductDto) {}
          }
        `, { notes: [[2, 'مع `introspectComments` الـ JSDoc بيبقى description في الـ docs.', 'With `introspectComments` the JSDoc becomes the description.']] }),
        tip("ولّد TypeScript client للـ frontend من `docs/json` بـ `openapi-typescript` — كده الـ Angular/React بيتكلم مع API typed.", "Generate a TypeScript client for the frontend from `docs/json` with `openapi-typescript` — your Angular/React app gets a typed API."),
        warn("اقفل الـ `/docs` في production أو احميه بـ basic auth لو الـ API داخلي.", "Disable `/docs` in production or protect it with basic auth for internal APIs."),
      ]),
      sec('versioning', t('API Versioning', 'API versioning'), [
        code('typescript', `
          app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

          @Controller({ path: 'users', version: '1' })
          export class UsersV1Controller {
            @Get(':id') findOne() { /* returns { name } */ }
          }

          @Controller({ path: 'users', version: '2' })
          export class UsersV2Controller {
            @Get(':id') findOne() { /* returns { firstName, lastName } */ }
          }

          // method-level & multiple versions
          @Controller('orders')
          export class OrdersController {
            @Version(['1', '2']) @Get() list() {}
            @Version(VERSION_NEUTRAL) @Get('health') health() {}
          }
        `, {
          notes: [
            [1, 'الروابط بقت `/v1/users` و `/v2/users`.', 'Routes become `/v1/users` and `/v2/users`.'],
            [16, '`VERSION_NEUTRAL` بيشتغل مع أي version أو من غير.', '`VERSION_NEUTRAL` matches any or no version.'],
          ],
        }),
        table(
          [t('النوع', 'Type'), t('الشكل', 'Shape'), t('ملاحظة', 'Note')],
          ['URI', '/v2/users', t('الأوضح والأسهل في الـ caching', 'Clearest, cache-friendly')],
          ['Header', 'X-API-Version: 2', t('URL نضيف، أصعب في الـ debugging', 'Clean URLs, harder to debug')],
          ['Media type', 'Accept: application/json;v=2', t('REST purist', 'REST purist')],
          ['Custom', t('extractor function', 'extractor function'), t('لو عندك قواعد خاصة', 'For special rules')],
        ),
        best("اعمل version جديد بس للتغييرات الـ breaking. إضافة field اختياري مش breaking. وابعت `Deprecation` و `Sunset` headers على الـ version القديم.", "Bump versions only for breaking changes; adding an optional field is not breaking. Send `Deprecation` and `Sunset` headers on old versions."),
      ]),
    ],
    quiz: [
      {
        q: t('ليه pino أسرع من loggers تانية؟', 'Why is pino faster than other loggers?'),
        options: [t('بيكتب JSON على stdout ويسيب الـ formatting لـ process تاني', 'Writes JSON to stdout and offloads formatting'), t('بيستخدم C++', 'Uses C++'), t('مش بيكتب حاجة', 'Writes nothing'), t('بيضغط الـ logs', 'Compresses logs')],
        answer: 0,
        explanation: t('أقل شغل في الـ main thread.', 'Minimal work on the main thread.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ Swagger CLI plugin بيعمل إيه؟', 'What does the Swagger CLI plugin do?'),
        options: [t('بيولّد `@ApiProperty` من الـ types', 'Generates `@ApiProperty` from types'), t('بيعمل deploy للـ docs', 'Deploys docs'), t('بيعمل tests', 'Writes tests'), t('بيعمل validation', 'Validates')],
        answer: 0,
        explanation: t('بيقلل الـ decorators اليدوية.', 'Reduces manual decorators.'),
        difficulty: 'beginner',
      },
      {
        q: t('أي تغيير يستاهل version جديد؟', 'Which change warrants a new API version?'),
        options: [t('إضافة field اختياري', 'Adding an optional field'), t('تغيير اسم field موجود', 'Renaming an existing field'), t('إضافة endpoint جديد', 'Adding a new endpoint'), t('تحسين الأداء', 'Performance tuning')],
        answer: 1,
        explanation: t('ده breaking change للعملاء الحاليين.', 'It breaks existing clients.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Correlation ID من الأول للآخر', 'End-to-end correlation ID'),
        difficulty: 'intermediate',
        requirements: [
          t('كل request ياخد `x-request-id` (موجود أو جديد) ويرجع في الـ response', 'Every request gets an `x-request-id` (existing or new) echoed in the response'),
          t('الـ ID يتمرر في الـ BullMQ jobs ويظهر في logs الـ worker', 'Pass the ID into BullMQ jobs and log it in the worker'),
        ],
        solution: {
          lang: 'typescript',
          code: `// producer
await this.queue.add('welcome', { userId, reqId: this.cls.get('reqId') });

// processor
async process(job: Job<{ userId: string; reqId: string }>) {
  this.logger.assign({ reqId: job.data.reqId, jobId: job.id });
  this.logger.info('sending welcome email');
}`,
        },
        explanation: t('كده تقدر تتبع request واحد من الـ HTTP للـ worker في Loki بـ query واحدة.', 'You can trace one request from HTTP to worker in Loki with a single query.'),
      },
    ],
    interview: [
      {
        q: t('إيه اللي لازم يكون في كل log line في production؟', 'What must every production log line contain?'),
        a: t('timestamp، level، correlation/request ID، الـ service name، والـ context (userId, orderId) كـ fields مش جوه الرسالة — ومن غير secrets أو PII.', 'Timestamp, level, correlation/request ID, service name, and context (userId, orderId) as fields rather than inside the message — and no secrets or PII.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل deprecate لـ API v1؟', 'How do you deprecate API v1?'),
        a: t('تعلن، تبعت `Deprecation`/`Sunset` headers، تراقب الاستخدام بالـ logs، تكلم العملاء الكبار، وبعدين تشيله بعد الـ sunset date.', 'Announce it, send `Deprecation`/`Sunset` headers, monitor usage via logs, contact big consumers, then remove after the sunset date.'),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['nestjs-architecture-cross-cutting', 'nestjs-deploy-observability', 'api-design'],
    realWorld: [
      t('Stripe بيستخدم date-based API versions وبيحتفظ بالقديمة سنين.', 'Stripe uses date-based API versions and keeps old ones for years.'),
      t('الـ logs بتتجمع بـ Promtail/Fluent Bit لـ Loki أو Elasticsearch.', 'Logs are shipped by Promtail/Fluent Bit into Loki or Elasticsearch.'),
    ],
  },
];

export default lessons;
