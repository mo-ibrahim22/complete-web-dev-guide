import { t, p, ul, code, diagram, table, tip, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-dependency-injection',
  title: t('الـ Dependency Injection والـ IoC Containers', 'Dependency Injection and IoC Containers'),
  summary: t(
    'الـ object ما يعملش الـ dependencies بتاعته بنفسه، بياخدها من برة — من manual DI و composition root لحد Angular `inject()` و NestJS providers و Laravel service container.',
    'An object does not create its own dependencies; it receives them — from manual DI and the composition root to Angular `inject()`, NestJS providers and the Laravel service container.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('Architectural Patterns', 'Architectural Patterns'),
  prerequisites: ['patterns-repository', 'patterns-strategy'],
  objectives: [
    t('تفرّق بين DI (pattern) و DIP (مبدأ) و IoC container (أداة)', 'Distinguish DI (pattern), DIP (principle) and an IoC container (tool)'),
    t('تعمل manual DI بـ composition root من غير أي framework', 'Do manual DI with a composition root and no framework'),
    t('تفهم إزاي الـ containers في Angular و NestJS و Laravel بتعمل resolve، والـ lifetimes (singleton/scoped/transient)', 'Understand how Angular, NestJS and Laravel containers resolve, and lifetimes (singleton/scoped/transient)'),
    t('تتجنب Service Locator و captive dependencies و circular dependencies', 'Avoid Service Locator, captive dependencies and circular dependencies'),
  ],
  sections: [
    sec('problem', t('المشكلة: `new` جوه الكلاس', 'The problem: `new` inside the class'), [
      code('typescript', `
        // Hard-wired: the service chooses and builds its own collaborators
        class InvoiceService {
          private repo = new PrismaInvoiceRepository(new PrismaClient());
          private mailer = new SesMailer(process.env.AWS_REGION!);
          private clock = () => new Date();

          async sendOverdueReminders() {
            const overdue = await this.repo.overdueAt(this.clock());
            for (const inv of overdue) await this.mailer.send(inv.customerEmail, 'Payment reminder');
          }
        }
      `, {
        notes: [
          ['3-5', 'عشان تختبر الـ service ده محتاج Postgres و AWS حقيقيين، ومستحيل تتحكم في الوقت.', 'To test this service you need real Postgres and AWS, and you cannot control time.'],
        ],
      }),
      p(
        'الكلاس ده بيعمل حاجتين: الـ business logic **و** قرار "أنهي implementation وإزاي تتبني". الـ **Dependency Injection** بيفصلهم: الكلاس بيعلن هو محتاج إيه (غالباً في الـ constructor)، وحد تاني (إنت يدوي أو container) هو اللي بيبنيله ويديهوله. زي المطعم: الشيف مش بيزرع الطماطم، الطماطم بتوصله.',
        'This class does two things: business logic **and** deciding "which implementation, built how". **Dependency Injection** separates them: the class declares what it needs (usually in its constructor), and someone else (you, by hand, or a container) builds and hands it over. Like a restaurant: the chef does not grow tomatoes — tomatoes are delivered.',
      ),
      table(
        [t('المصطلح', 'Term'), t('نوعه', 'Kind'), t('معناه', 'Meaning')],
        ['DIP', t('مبدأ (SOLID)', 'Principle (SOLID)'), t('اعتمد على abstractions مش concretions — شوف [[se-principles-solid]]', 'Depend on abstractions, not concretions — see [[se-principles-solid]]')],
        ['DI', 'Pattern', t('الـ dependencies بتتبعت للـ object من برة', 'Dependencies are passed into the object from outside')],
        ['IoC', t('مبدأ عام', 'General principle'), t('الـ framework هو اللي بيندهلك (Hollywood principle: "don\'t call us")', 'The framework calls you (Hollywood principle: "don\'t call us")')],
        [t('IoC Container', 'IoC container'), t('أداة', 'Tool'), t('بيبني الـ object graph تلقائياً ويدير الـ lifetimes', 'Builds the object graph automatically and manages lifetimes')],
      ),
    ]),
    sec('manual', t('Manual DI و الـ Composition Root', 'Manual DI and the composition root'), [
      p(
        'DI مش محتاج framework. أبسط وأوضح شكل: **constructor injection** + مكان واحد في التطبيق (الـ **composition root**، غالباً `main.ts` أو `bootstrap`) بيبني كل حاجة. ده كفاية لأغلب تطبيقات Express الصغيرة والمتوسطة.',
        'DI needs no framework. The simplest, clearest form: **constructor injection** + one place in the app (the **composition root**, usually `main.ts` or `bootstrap`) that builds everything. That suffices for most small and medium Express apps.',
      ),
      code('typescript', `
        // invoice-service.ts — depends on abstractions only
        export interface InvoiceRepository { overdueAt(now: Date): Promise<Invoice[]> }
        export interface Mailer { send(to: string, subject: string): Promise<void> }
        export type Clock = () => Date;

        export class InvoiceService {
          constructor(
            private readonly repo: InvoiceRepository,
            private readonly mailer: Mailer,
            private readonly clock: Clock = () => new Date(),
          ) {}

          async sendOverdueReminders() {
            const overdue = await this.repo.overdueAt(this.clock());
            await Promise.all(overdue.map((inv) => this.mailer.send(inv.customerEmail, 'Payment reminder')));
            return overdue.length;
          }
        }

        // main.ts — the composition root: the ONLY place that knows concrete classes
        const prisma = new PrismaClient();
        const config = loadConfig();
        const invoiceService = new InvoiceService(
          new PrismaInvoiceRepository(prisma),
          config.env === 'production' ? new SesMailer(config.awsRegion) : new ConsoleMailer(),
        );
        const app = createApp({ invoiceService });
        app.listen(config.port);

        // invoice-service.test.ts — no mocking library needed
        it('emails every overdue invoice', async () => {
          const sent: string[] = [];
          const service = new InvoiceService(
            { overdueAt: async () => [{ customerEmail: 'a@x.com' }, { customerEmail: 'b@x.com' }] as Invoice[] },
            { send: async (to) => { sent.push(to); } },
            () => new Date('2026-11-30'),
          );
          expect(await service.sendOverdueReminders()).toBe(2);
          expect(sent).toEqual(['a@x.com', 'b@x.com']);
        });
      `, {
        notes: [
          ['7-11', 'Constructor injection: الـ dependencies واضحة، إجبارية، و`readonly`.', 'Constructor injection: dependencies are explicit, mandatory and `readonly`.'],
          ['21-26', 'الـ composition root هو المكان الوحيد اللي فيه `new` للـ infrastructure — وهو اللي بيختار الـ [[patterns-strategy|strategy]] حسب البيئة.', 'The composition root is the only place with `new` for infrastructure — and it picks the [[patterns-strategy|strategy]] per environment.'],
          ['31-35', 'الـ fakes هنا object literals — الـ structural typing في TypeScript بيسهل ده جداً.', 'The fakes here are object literals — TypeScript\'s structural typing makes this trivial.'],
        ],
      }),
      table(
        [t('نوع الـ injection', 'Injection type'), t('مثال', 'Example'), t('إمتى', 'When')],
        ['Constructor', '`constructor(private repo: Repo)`', t('الافتراضي — dependencies إجبارية', 'The default — mandatory dependencies')],
        ['Setter / property', '`service.logger = x`', t('dependencies اختيارية (نادراً)', 'Optional dependencies (rare)')],
        [t('Method / parameter', 'Method / parameter'), '`handle(OrderPaid $e, Mailer $m)`', t('محتاجها في method واحدة بس (Laravel jobs/controllers)', 'Needed by one method only (Laravel jobs/controllers)')],
        [t('Function (`inject()`)', 'Function (`inject()`)'), '`private http = inject(HttpClient)`', t('Angular 14+ — في injection context', 'Angular 14+ — inside an injection context')],
      ),
    ]),
    sec('containers', t('الـ IoC Containers: إزاي بتشتغل', 'IoC containers: how they work'), [
      p(
        'في تطبيق فيه 200 class، بناء الـ graph يدوي بيبقى ممل. الـ **container** عبارة عن registry من "token ← طريقة البناء + lifetime". لما تطلب token، بيشوف الـ dependencies بتاعته (من الـ type metadata أو reflection)، يبنيها recursively، ويخزن الـ singletons. ده مبسط جداً:',
        'In an app with 200 classes, building the graph by hand gets tedious. A **container** is a registry of "token → how to build + lifetime". When you request a token, it inspects its dependencies (from type metadata or reflection), builds them recursively, and caches singletons. A very simplified version:',
      ),
      code('typescript', `
        type Token<T> = abstract new (...args: any[]) => T | symbol;
        type Factory<T> = (c: Container) => T;
        type Lifetime = 'singleton' | 'transient';

        class Container {
          private registry = new Map<unknown, { factory: Factory<unknown>; lifetime: Lifetime }>();
          private singletons = new Map<unknown, unknown>();
          private resolving = new Set<unknown>();

          register<T>(token: unknown, factory: Factory<T>, lifetime: Lifetime = 'singleton') {
            this.registry.set(token, { factory, lifetime });
          }

          resolve<T>(token: unknown): T {
            if (this.singletons.has(token)) return this.singletons.get(token) as T;
            const entry = this.registry.get(token);
            if (!entry) throw new Error(\`No provider for \${String((token as any).name ?? token)}\`);
            if (this.resolving.has(token)) throw new Error('Circular dependency detected');
            this.resolving.add(token);
            try {
              const instance = entry.factory(this) as T;
              if (entry.lifetime === 'singleton') this.singletons.set(token, instance);
              return instance;
            } finally { this.resolving.delete(token); }
          }
        }

        const MAILER = Symbol('Mailer');
        const c = new Container();
        c.register(PrismaClient, () => new PrismaClient());
        c.register(MAILER, () => new SesMailer('eu-west-1'));
        c.register(InvoiceService, (c) => new InvoiceService(new PrismaInvoiceRepository(c.resolve(PrismaClient)), c.resolve(MAILER)));
        const svc = c.resolve<InvoiceService>(InvoiceService);
      `, {
        notes: [
          [27, 'interfaces مش موجودة في الـ runtime في TypeScript، فبنستخدم `Symbol` أو `InjectionToken` كـ token.', 'Interfaces do not exist at runtime in TypeScript, so we use a `Symbol` or `InjectionToken` as the token.'],
          [19, 'الـ containers الحقيقية بتكتشف الـ cycles وترمي error واضح زي ده.', 'Real containers detect cycles and throw a clear error like this.'],
        ],
      }),
      diagram(`
        flowchart TD
          R["resolve InvoiceService"] --> D{"in singleton cache?"}
          D -- yes --> RET["return cached instance"]
          D -- no --> F["run factory"]
          F --> P["resolve PrismaClient"]
          F --> M["resolve MAILER token"]
          P --> F2["build InvoiceService with deps"]
          M --> F2
          F2 --> S{"lifetime singleton?"}
          S -- yes --> C["store in cache"] --> RET2["return"]
          S -- no --> RET2
      `, t('الـ container بيبني الـ dependency graph recursively ويخزن الـ singletons.', 'The container builds the dependency graph recursively and caches singletons.')),
      table(
        ['Lifetime', t('المعنى', 'Meaning'), 'Angular', 'NestJS', 'Laravel'],
        ['Singleton', t('instance واحدة للتطبيق', 'One instance per app'), "`providedIn: 'root'`", t('الافتراضي', 'Default'), '`singleton()`'],
        [t('Scoped', 'Scoped'), t('instance لكل request/scope', 'One per request/scope'), t('component/route providers', 'Component/route providers'), '`Scope.REQUEST`', '`scoped()` (Octane-safe)'],
        ['Transient', t('instance جديدة كل مرة', 'New instance every time'), t('factory provider', 'Factory provider'), '`Scope.TRANSIENT`', '`bind()`'],
      ),
    ]),
    sec('frameworks', t('DI في Angular و NestJS و Laravel', 'DI in Angular, NestJS and Laravel'), [
      code('typescript', `
        // Angular: InjectionToken + multi providers + inject()
        import { InjectionToken, inject, Injectable } from '@angular/core';

        export interface PaymentMethod { id: string; label: string }
        export const PAYMENT_METHODS = new InjectionToken<PaymentMethod[]>('PAYMENT_METHODS');

        // app.config.ts
        export const appConfig = {
          providers: [
            { provide: PAYMENT_METHODS, useValue: { id: 'card', label: 'Card' }, multi: true },
            { provide: PAYMENT_METHODS, useValue: { id: 'fawry', label: 'Fawry' }, multi: true },
          ],
        };

        @Injectable({ providedIn: 'root' })
        export class CheckoutStore {
          private http = inject(HttpClient);
          readonly methods = inject(PAYMENT_METHODS);   // [card, fawry]
        }
      `, {
        notes: [
          [10, '`multi: true` بيجمّع كل الـ providers لنفس الـ token في array — registry للـ strategies.', '`multi: true` collects all providers for the token into an array — a strategy registry.'],
          [17, '`inject()` بديل الـ constructor injection في Angular الحديث، وبيشتغل كمان في functional guards و interceptors.', '`inject()` replaces constructor injection in modern Angular and also works in functional guards and interceptors.'],
        ],
      }),
      version(
        'Angular 14+ قدّم `inject()`، و Angular 15+ بيدعم functional guards/interceptors اللي بتعتمد عليه. في Angular الحديث (standalone) الـ providers بتتعرف في `app.config.ts` بدل الـ NgModules.',
        'Angular 14+ introduced `inject()`, and Angular 15+ supports functional guards/interceptors that rely on it. In modern (standalone) Angular, providers are declared in `app.config.ts` instead of NgModules.',
      ),
      code('typescript', `
        // NestJS: custom providers bind an interface token to an implementation
        export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');

        @Module({
          providers: [
            OrderService,
            { provide: ORDER_REPOSITORY, useClass: PrismaOrderRepository },
            { provide: 'CLOCK', useValue: () => new Date() },
          ],
        })
        export class OrdersModule {}

        @Injectable()
        export class OrderService {
          constructor(
            @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
            @Inject('CLOCK') private readonly clock: () => Date,
          ) {}
        }

        // test: swap the implementation
        const moduleRef = await Test.createTestingModule({ providers: [OrderService,
          { provide: ORDER_REPOSITORY, useValue: new InMemoryOrderRepository() },
          { provide: 'CLOCK', useValue: () => new Date('2026-01-01') }] }).compile();
      `, {
        notes: [
          [7, '`useClass` / `useValue` / `useFactory` — نفس فكرة الـ factories في الـ container المبسط.', '`useClass` / `useValue` / `useFactory` — the same idea as factories in our toy container.'],
          [15, '`@Inject(token)` لازم مع الـ interfaces لأنها مش موجودة في الـ runtime.', '`@Inject(token)` is required for interfaces since they vanish at runtime.'],
        ],
      }),
      code('php', `
        <?php
        // Laravel: auto-wiring via reflection + explicit bindings for interfaces
        final class InvoiceService
        {
            public function __construct(
                private readonly InvoiceRepository $repo,   // interface -> bound below
                private readonly Mailer $mailer,
                private readonly \\Psr\\Clock\\ClockInterface $clock,
            ) {}
        }

        // AppServiceProvider::register()
        $this->app->bind(InvoiceRepository::class, EloquentInvoiceRepository::class);
        $this->app->singleton(\\Psr\\Clock\\ClockInterface::class, SystemClock::class);
        $this->app->when(InvoiceService::class)
            ->needs(Mailer::class)
            ->give(fn () => new SesMailer(config('services.ses.region')));

        // Anywhere: the container auto-wires concrete classes with no registration
        Route::post('/invoices/remind', function (InvoiceService $service) {
            return ['sent' => $service->sendOverdueReminders()];
        });

        // Tests: swap a binding
        $this->app->instance(Mailer::class, $fake = new FakeMailer());
      `, {
        notes: [
          [6, 'الـ container بيقرا الـ type-hints بالـ Reflection ويعمل resolve تلقائي (auto-wiring).', 'The container reads type-hints via Reflection and resolves automatically (auto-wiring).'],
          ['15-17', 'Contextual binding: `InvoiceService` بس ياخد `SesMailer`؛ باقي التطبيق ياخد الـ default.', 'Contextual binding: only `InvoiceService` gets `SesMailer`; the rest of the app gets the default.'],
          [20, 'الـ route closure نفسه بياخد dependencies — method injection.', 'The route closure itself receives dependencies — method injection.'],
        ],
      }),
    ]),
    sec('pitfalls', t('Anti-patterns وأخطاء شائعة', 'Anti-patterns and common mistakes'), [
      mistake(
        '**Service Locator**: إنك تبعت الـ container نفسه للكلاس وهو يطلب اللي عايزه (`app(Mailer::class)` أو `container.get()` جوه الـ methods). الـ dependencies بقت مخفية — مش باينة في الـ constructor — والـ test لازم يعرف يجهز container كامل.',
        '**Service Locator**: passing the container into the class so it pulls what it wants (`app(Mailer::class)` or `container.get()` inside methods). Dependencies are hidden — invisible in the constructor — and tests must set up a whole container.',
      ),
      mistake(
        '**Captive dependency**: singleton بياخد dependency scoped (مثلاً `RequestContext` فيه الـ current user). الـ singleton بيتعمل مرة واحدة فبيمسك أول user للأبد — bug أمني خطير، خصوصاً مع Laravel Octane و NestJS. الـ lifetime لازم يكون أقصر أو مساوي في الاتجاه ده.',
        '**Captive dependency**: a singleton taking a scoped dependency (e.g. a `RequestContext` holding the current user). The singleton is built once, so it keeps the first user forever — a serious security bug, especially with Laravel Octane and NestJS. A dependency\'s lifetime must be at least as long as its consumer\'s.',
      ),
      mistake(
        'Constructor بـ 9 dependencies. ده مش مشكلة DI — ده الـ DI بيكشف إن الكلاس بيعمل حاجات كتير (SRP). قسّمه أو اعمل [[patterns-adapter-facade|Facade]].',
        'A constructor with nine dependencies. That is not a DI problem — DI is exposing that the class does too much (SRP). Split it or introduce a [[patterns-adapter-facade|Facade]].',
      ),
      ul(
        ['**Circular dependencies** (A محتاج B و B محتاج A): غالباً تصميم غلط. استخرج الجزء المشترك لـ C، أو استخدم events. `forwardRef()` في NestJS حل مؤقت مش علاج.', '**Circular dependencies** (A needs B and B needs A): usually a design flaw. Extract the shared part into C, or use events. NestJS `forwardRef()` is a band-aid, not a cure.'],
        ['ماتعملش interface لكل class "احتياطي". اعمل abstraction للحاجات اللي ليها أكتر من implementation أو بتلمس I/O (DB، HTTP، clock، random).', 'Do not create an interface for every class "just in case". Abstract things with multiple implementations or that touch I/O (DB, HTTP, clock, randomness).'],
        ['الـ [[patterns-singleton|Singleton]] الكلاسيكي (`getInstance()`) بيتحل محله singleton **lifetime** في الـ container — نفس النتيجة من غير global state.', 'The classic [[patterns-singleton|Singleton]] (`getInstance()`) is replaced by a singleton **lifetime** in the container — same result, no global state.'],
      ),
      best(
        'Constructor injection للـ dependencies الإجبارية، composition root واحد، tokens للـ interfaces، وخلي الـ domain code مش عارف إن فيه container أصلاً (مفيش `@Inject` ولا `app()` جوه الـ domain لو تقدر).',
        'Constructor injection for mandatory dependencies, one composition root, tokens for interfaces, and keep domain code unaware that a container exists (no `@Inject` or `app()` inside the domain if you can help it).',
      ),
      tip(
        'الـ time والـ randomness dependencies كمان! `Clock` و `IdGenerator` كـ dependencies بيخلوا الـ tests deterministic بدل `vi.useFakeTimers()` في كل مكان.',
        'Time and randomness are dependencies too! `Clock` and `IdGenerator` as dependencies make tests deterministic instead of sprinkling `vi.useFakeTimers()` everywhere.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الفرق بين DI و DIP؟', 'What is the difference between DI and DIP?'),
      options: [t('نفس الحاجة', 'They are the same'), t('DIP مبدأ (اعتمد على abstractions)، DI technique لتسليم الـ dependencies', 'DIP is a principle (depend on abstractions); DI is a technique for supplying dependencies'), t('DI خاص بـ Angular', 'DI is Angular-only'), t('DIP هو الـ container', 'DIP is the container')],
      answer: 1,
      explanation: t('ممكن تعمل DI بـ concrete classes (من غير DIP)، والأفضل تجمعهم.', 'You can inject concrete classes (DI without DIP); combining them is best.'),
      difficulty: 'intermediate',
    },
    {
      q: t('كلاس بيعمل `app(Mailer::class)` جوه method. ده:', 'A class calls `app(Mailer::class)` inside a method. That is:'),
      options: ['Constructor injection', 'Service Locator', 'Method injection', 'Auto-wiring'],
      answer: 1,
      explanation: t('بيسحب الـ dependency من global container — dependency مخفية.', 'It pulls the dependency from a global container — a hidden dependency.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه NestJS محتاج `@Inject(TOKEN)` لما الـ type يبقى interface؟', 'Why does NestJS need `@Inject(TOKEN)` when the type is an interface?'),
      options: [t('عشان الأداء', 'For performance'), t('الـ interfaces بتتمسح في الـ runtime فمفيش metadata يعمل بيها resolve', 'Interfaces are erased at runtime, so there is no metadata to resolve with'), t('قاعدة style', 'A style rule'), t('عشان الـ scopes', 'For scopes')],
      answer: 1,
      explanation: t('`emitDecoratorMetadata` بيسجل `Object` للـ interfaces.', '`emitDecoratorMetadata` records `Object` for interfaces.'),
      difficulty: 'intermediate',
    },
    {
      q: t('singleton service بياخد `CurrentUser` scoped per request. النتيجة؟', 'A singleton service receives a request-scoped `CurrentUser`. The result?'),
      options: [t('شغال تمام', 'Works fine'), t('captive dependency: الـ singleton ممكن يحتفظ بأول user لكل الـ requests', 'Captive dependency: the singleton may keep the first user for all requests'), t('compile error دايماً', 'Always a compile error'), t('أبطأ بس', 'Only slower')],
      answer: 1,
      explanation: t('في NestJS، الـ request scope بيتنقل لأعلى (الـ consumer بيبقى request-scoped)، بس في containers تانية ده bug صامت.', 'In NestJS the request scope bubbles up (the consumer becomes request-scoped), but in other containers it is a silent bug.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Refactor لـ DI', 'Refactor to DI'),
      difficulty: 'intermediate',
      requirements: [
        t('`OtpService.send(phone)` بيعمل `Math.random()` للكود، `new Date()` للـ expiry، و `new TwilioClient()` للإرسال، و `redis` global للتخزين', '`OtpService.send(phone)` uses `Math.random()` for the code, `new Date()` for expiry, `new TwilioClient()` to send, and a global `redis` for storage'),
        t('حوّله لـ constructor injection بـ interfaces: `CodeGenerator`، `Clock`، `SmsSender`، `OtpStore`', 'Refactor to constructor injection with interfaces: `CodeGenerator`, `Clock`, `SmsSender`, `OtpStore`'),
        t('اكتب test بيتأكد إن الكود "123456" اتخزن بـ expiry بعد 5 دقايق واتبعت', 'Write a test asserting code "123456" is stored with a 5-minute expiry and sent'),
      ],
      solution: {
        lang: 'typescript',
        code: `export interface CodeGenerator { next(): string }
export type Clock = () => Date;
export interface SmsSender { send(to: string, text: string): Promise<void> }
export interface OtpStore { put(phone: string, code: string, expiresAt: Date): Promise<void> }

export class OtpService {
  constructor(
    private codes: CodeGenerator,
    private clock: Clock,
    private sms: SmsSender,
    private store: OtpStore,
    private ttlMs = 5 * 60_000,
  ) {}

  async send(phone: string) {
    const code = this.codes.next();
    const expiresAt = new Date(this.clock().getTime() + this.ttlMs);
    await this.store.put(phone, code, expiresAt);
    await this.sms.send(phone, \`Your code is \${code}\`);
  }
}

// production wiring (composition root)
// new OtpService({ next: () => crypto.randomInt(0, 1e6).toString().padStart(6, '0') },
//   () => new Date(), new TwilioAdapter(twilio, FROM), new RedisOtpStore(redis));

it('stores and sends a 5-minute code', async () => {
  const stored: unknown[] = []; const sent: string[] = [];
  const svc = new OtpService(
    { next: () => '123456' },
    () => new Date('2026-11-30T10:00:00Z'),
    { send: async (_to, text) => { sent.push(text); } },
    { put: async (...args) => { stored.push(args); } },
  );
  await svc.send('+201001234567');
  expect(stored).toEqual([['+201001234567', '123456', new Date('2026-11-30T10:05:00Z')]]);
  expect(sent).toEqual(['Your code is 123456']);
});`,
      },
      explanation: t(
        'لاحظ إن الـ production code بيستخدم `crypto.randomInt` (آمن) بدل `Math.random()` — والتغيير ده بقى في الـ composition root بس. شوف [[security]].',
        'Note production uses `crypto.randomInt` (secure) instead of `Math.random()` — and that change lives only in the composition root. See [[security]].',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه فايدة الـ DI؟ ومحتاج container دايماً؟', 'What is DI good for, and do you always need a container?'),
      a: t(
        'بيفصل استخدام الـ dependency عن بنائها: testability (fakes)، تبديل implementations حسب البيئة، coupling أقل، والـ dependencies بتبقى واضحة في الـ constructor. مش محتاج container — manual DI في composition root كفاية لتطبيقات كتير؛ الـ container بيفيد لما الـ graph يكبر أو محتاج lifetimes و scopes.',
        'It separates using a dependency from building it: testability (fakes), swapping implementations per environment, lower coupling, and explicit dependencies in the constructor. A container is not required — manual DI in a composition root suffices for many apps; a container helps once the graph grows or you need lifetimes and scopes.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('إزاي Laravel container بيعرف يعمل resolve لكلاس مش متسجل؟', 'How does the Laravel container resolve a class that was never registered?'),
      a: t(
        'Auto-wiring بالـ Reflection: بيقرا الـ constructor parameters والـ type-hints بتاعتها، ولكل واحد بيعمل resolve recursively. لو الـ type concrete class بيبنيه؛ لو interface من غير binding بيرمي `BindingResolutionException`؛ لو scalar من غير default برضه بيفشل إلا لو فيه contextual binding (`needs("$param")->give(...)`).',
        'Auto-wiring via Reflection: it reads the constructor parameters and their type-hints and resolves each recursively. A concrete class is built; an interface without a binding throws `BindingResolutionException`; a scalar without a default also fails unless there is a contextual binding (`needs("$param")->give(...)`).',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Service Locator ليه بيتعتبر anti-pattern؟', 'Why is Service Locator considered an anti-pattern?'),
      a: t(
        'لأنه بيخبي الـ dependencies: مش باينة في الـ API بتاع الكلاس، فما تعرفش الكلاس محتاج إيه غير لما تقرا الكود أو يقع في الـ runtime. الـ tests محتاجة container متجهز، والكلاس بقى مربوط بالـ container نفسه. Laravel Facades و `app()` شكل منه — مقبولة في الـ glue code بس مش في الـ domain.',
        'Because it hides dependencies: they are not visible in the class\'s API, so you only discover them by reading code or failing at runtime. Tests need a configured container, and the class is coupled to the container itself. Laravel Facades and `app()` are forms of it — acceptable in glue code, not in the domain.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['patterns-repository', 'patterns-strategy', 'patterns-singleton', 'se-principles-solid', 'angular', 'nestjs', 'laravel'],
  realWorld: [
    t('Angular hierarchical injectors و `inject()` و `InjectionToken`.', 'Angular hierarchical injectors, `inject()` and `InjectionToken`.'),
    t('NestJS modules/providers و `Test.createTestingModule().overrideProvider()`.', 'NestJS modules/providers and `Test.createTestingModule().overrideProvider()`.'),
    t('Laravel service container: auto-wiring و contextual binding و `$this->app->instance()` في الـ tests.', 'Laravel service container: auto-wiring, contextual binding and `$this->app->instance()` in tests.'),
  ],
};
export default lesson;
