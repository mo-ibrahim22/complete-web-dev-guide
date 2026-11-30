import { t, p, ul, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-decorator-proxy',
  title: t('الـ Decorator والـ Proxy', 'Decorator and Proxy'),
  summary: t(
    'تلف object بـ object تاني بنفس الـ interface: الـ Decorator بيضيف behavior (caching, logging, retry) والـ Proxy بيتحكم في الوصول (lazy loading, auth, remote) — ومن غير ما تلمس الكلاس الأصلي.',
    'Wrap an object in another object with the same interface: a Decorator adds behavior (caching, logging, retry) and a Proxy controls access (lazy loading, auth, remote) — without touching the original class.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('Structural Patterns', 'Structural Patterns'),
  prerequisites: ['patterns-adapter-facade'],
  objectives: [
    t('تبني Decorators بتتركب فوق بعض (retry ← cache ← logging) بنفس الـ interface', 'Build stackable Decorators (retry ← cache ← logging) sharing one interface'),
    t('تفهم أنواع الـ Proxy: virtual, protection, remote, caching', 'Understand proxy kinds: virtual, protection, remote, caching'),
    t('تفرّق بين GoF Decorator و TypeScript `@decorators`', 'Distinguish the GoF Decorator from TypeScript `@decorators`'),
    t('تستخدم JavaScript `Proxy` و PHP `__call` بشكل مسؤول', 'Use JavaScript `Proxy` and PHP `__call` responsibly'),
  ],
  sections: [
    sec('problem', t('المشكلة: عايز behavior زيادة من غير ما تعدل الكلاس', 'The problem: you want extra behavior without editing the class'), [
      p(
        'عندك `ExchangeRateClient` بيجيب سعر الدولار من API خارجي. بعدين اتطلب: اعمل cache لمدة دقيقة، اعمل retry لو الـ API وقع، وسجّل الوقت اللي كل call بياخده. الحل الساذج: تحط الكل جوه نفس الكلاس، أو تعمل subclasses (`CachedRetryingLoggedClient`...) وده بيعمل **انفجار في عدد الـ classes** مع كل تركيبة.',
        'You have an `ExchangeRateClient` fetching the USD rate from an external API. Then requirements arrive: cache for a minute, retry if the API fails, and log how long each call takes. The naive fix: stuff it all into the same class, or create subclasses (`CachedRetryingLoggedClient`...), which causes a **class explosion** for every combination.',
      ),
      p(
        'الـ **Decorator** بيقول: اعمل كلاس صغير لكل behavior، يـ implement نفس الـ interface، ويلف object تاني من نفس النوع. تقدر تركبهم بأي ترتيب في الـ runtime زي طبقات البصلة. ده تطبيق مباشر لـ Open/Closed و Single Responsibility من [[se-principles|مبادئ الـ SE]].',
        'The **Decorator** says: write a small class per behavior that implements the same interface and wraps another object of that type. Compose them in any order at runtime, like onion layers. This is a direct application of Open/Closed and Single Responsibility from [[se-principles|SE principles]].',
      ),
      diagram(`
        classDiagram
          class RateSource {
            <<interface>>
            +getRate(from: string, to: string) Promise~number~
          }
          class HttpRateSource {
            +getRate(from, to) Promise~number~
          }
          class RateSourceDecorator {
            <<abstract>>
            #inner: RateSource
            +getRate(from, to) Promise~number~
          }
          class CachingRateSource {
            -cache: Map
            -ttlMs: number
            +getRate(from, to) Promise~number~
          }
          class RetryingRateSource {
            -attempts: number
            +getRate(from, to) Promise~number~
          }
          class LoggingRateSource {
            +getRate(from, to) Promise~number~
          }
          RateSource <|.. HttpRateSource
          RateSource <|.. RateSourceDecorator
          RateSourceDecorator o-- RateSource : wraps
          RateSourceDecorator <|-- CachingRateSource
          RateSourceDecorator <|-- RetryingRateSource
          RateSourceDecorator <|-- LoggingRateSource
      `, t('كل decorator هو `RateSource` وماسك `RateSource` — عشان كده يتركبوا فوق بعض.', 'Every decorator is a `RateSource` and holds a `RateSource` — which is why they stack.')),
    ]),
    sec('decorator-ts', t('Decorators بتتركب في TypeScript', 'Stackable decorators in TypeScript'), [
      code('typescript', `
        export interface RateSource {
          getRate(from: string, to: string): Promise<number>;
        }

        export class HttpRateSource implements RateSource {
          async getRate(from: string, to: string) {
            const res = await fetch(\`https://api.rates.example/latest?base=\${from}&symbols=\${to}\`);
            if (!res.ok) throw new Error(\`Rate API \${res.status}\`);
            const body = (await res.json()) as { rates: Record<string, number> };
            return body.rates[to];
          }
        }

        export class CachingRateSource implements RateSource {
          private cache = new Map<string, { value: number; expires: number }>();
          constructor(private inner: RateSource, private ttlMs = 60_000) {}

          async getRate(from: string, to: string) {
            const key = \`\${from}:\${to}\`;
            const hit = this.cache.get(key);
            if (hit && hit.expires > Date.now()) return hit.value;
            const value = await this.inner.getRate(from, to);
            this.cache.set(key, { value, expires: Date.now() + this.ttlMs });
            return value;
          }
        }

        export class RetryingRateSource implements RateSource {
          constructor(private inner: RateSource, private attempts = 3, private baseDelayMs = 200) {}

          async getRate(from: string, to: string) {
            for (let i = 1; ; i++) {
              try {
                return await this.inner.getRate(from, to);
              } catch (err) {
                if (i >= this.attempts) throw err;
                await new Promise((r) => setTimeout(r, this.baseDelayMs * 2 ** (i - 1)));
              }
            }
          }
        }

        export class LoggingRateSource implements RateSource {
          constructor(private inner: RateSource, private log = console) {}
          async getRate(from: string, to: string) {
            const start = performance.now();
            try { return await this.inner.getRate(from, to); }
            finally { this.log.info(\`getRate \${from}->\${to} took \${(performance.now() - start).toFixed(0)}ms\`); }
          }
        }

        // Composition: logging(cache(retry(http)))
        const rates: RateSource = new LoggingRateSource(
          new CachingRateSource(new RetryingRateSource(new HttpRateSource()), 60_000),
        );
        await rates.getRate('USD', 'EGP');   // network (with retries), logged
        await rates.getRate('USD', 'EGP');   // served from cache, still logged
      `, {
        notes: [
          [16, 'الـ decorator بياخد `RateSource` — مش `HttpRateSource`. ده اللي بيخليه يلف أي حاجة حتى decorator تاني.', 'The decorator takes a `RateSource` — not `HttpRateSource`. That lets it wrap anything, including another decorator.'],
          [37, 'Exponential backoff: 200ms ثم 400ms ثم 800ms.', 'Exponential backoff: 200ms, then 400ms, then 800ms.'],
          ['53-55', 'الترتيب مهم: الـ cache برة الـ retry، فلو فيه hit مفيش retry أصلاً. لو عكست، كل retry هيدوّر في الـ cache الأول.', 'Order matters: cache sits outside retry, so a hit skips retrying entirely. Reverse it and each retry would check the cache first.'],
        ],
        output: `getRate USD->EGP took 312ms
getRate USD->EGP took 0ms`,
      }),
      tip(
        'في الـ functional style، الـ decorator ممكن يبقى higher-order function: `const withRetry = (fn) => async (...args) => { ... }`. نفس الفكرة بالظبط — والـ middleware في Express و interceptors في Angular أمثلة عليها.',
        'In functional style, a decorator can be a higher-order function: `const withRetry = (fn) => async (...args) => { ... }`. Exactly the same idea — Express middleware and Angular interceptors are examples of it.',
      ),
    ]),
    sec('decorator-php', t('Decorator في PHP و Laravel', 'Decorator in PHP and Laravel'), [
      p(
        'في Laravel، الـ container عنده `extend()` اللي معمول مخصوص للـ Decorator: بتاخد الـ binding الأصلي وترجع نسخة ملفوفة، وكل الكود اللي بيطلب الـ interface ياخد النسخة الملفوفة من غير ما يعرف.',
        'In Laravel the container provides `extend()`, built precisely for the Decorator: you take the original binding and return a wrapped version, and all code requesting the interface receives the wrapped one unknowingly.',
      ),
      code('php', `
        <?php
        interface ProductRepository
        {
            public function find(int $id): ?Product;
        }

        final class CachedProductRepository implements ProductRepository
        {
            public function __construct(
                private readonly ProductRepository $inner,
                private readonly \\Illuminate\\Contracts\\Cache\\Repository $cache,
            ) {}

            public function find(int $id): ?Product
            {
                return $this->cache->remember("product:$id", now()->addMinutes(10),
                    fn () => $this->inner->find($id));
            }
        }

        // AppServiceProvider::register()
        $this->app->bind(ProductRepository::class, EloquentProductRepository::class);
        $this->app->extend(ProductRepository::class,
            fn (ProductRepository $repo, $app) => new CachedProductRepository($repo, $app['cache.store']));
      `, {
        notes: [
          [10, 'الـ inner من نوع الـ interface — نقدر نلف أي repository (حتى fake في الـ tests).', 'The inner is typed as the interface — we can wrap any repository (even a fake in tests).'],
          [23, '`extend()` بيستقبل الـ instance الأصلي ويرجع الـ decorated version.', '`extend()` receives the original instance and returns the decorated version.'],
        ],
      }),
      mistake(
        'إن الـ decorator يغيّر **معنى** الـ method (مثلاً `find` يرجع null بدل exception). الـ decorator لازم يحترم الـ contract بتاع الـ interface (Liskov) — يضيف حوالين السلوك مش يغيره.',
        'Letting a decorator change the **meaning** of the method (e.g. `find` returning null instead of throwing). A decorator must honor the interface contract (Liskov) — it adds around the behavior, it does not alter it.',
      ),
    ]),
    sec('ts-decorators', t('TypeScript `@decorators` مش نفس الحاجة', 'TypeScript `@decorators` are not the same thing'), [
      p(
        'الاسم متشابه بس المفهوم مختلف: `@Component` في Angular و `@Injectable` في NestJS هي **language feature** بتعمل metaprogramming على الـ class وقت التعريف (تضيف metadata أو تبدّل method). الـ GoF Decorator هو object بيلف object في الـ runtime. ممكن تستخدم الـ language feature عشان تطبق الـ pattern على مستوى method:',
        'The names are similar but the concepts differ: Angular\'s `@Component` and NestJS\'s `@Injectable` are a **language feature** doing metaprogramming on a class at definition time (adding metadata or replacing a method). The GoF Decorator is an object wrapping an object at runtime. You can use the language feature to apply the pattern at the method level:',
      ),
      version(
        'TypeScript 5.0+ بيدعم الـ TC39 standard decorators (من غير `experimentalDecorators`). Angular و NestJS لسه بيعتمدوا على الـ legacy `experimentalDecorators` + `emitDecoratorMetadata`.',
        'TypeScript 5.0+ supports TC39 standard decorators (no `experimentalDecorators`). Angular and NestJS still rely on legacy `experimentalDecorators` + `emitDecoratorMetadata`.',
      ),
      code('typescript', `
        // TC39 standard method decorator (TS 5.0+)
        function timed<This, Args extends unknown[], R>(
          target: (this: This, ...args: Args) => Promise<R>,
          context: ClassMethodDecoratorContext<This>,
        ) {
          return async function (this: This, ...args: Args): Promise<R> {
            const start = performance.now();
            try { return await target.apply(this, args); }
            finally { console.log(\`\${String(context.name)}: \${(performance.now() - start).toFixed(1)}ms\`); }
          };
        }

        class ReportService {
          @timed
          async monthlySales(month: string) { /* heavy query */ return 42_000; }
        }
      `, {
        notes: [
          [6, 'الـ decorator بيرجع function جديدة بتلف الأصلية — نفس روح الـ GoF pattern بس على مستوى method.', 'The decorator returns a new function wrapping the original — same spirit as the GoF pattern, at method level.'],
        ],
      }),
    ]),
    sec('proxy', t('الـ Proxy: التحكم في الوصول', 'Proxy: controlling access'), [
      p(
        'الـ **Proxy** شكله زي الـ Decorator بالظبط في الـ class diagram (نفس الـ interface + reference للـ real subject)، والفرق في **النية**: الـ Proxy بيقرر **هل وإمتى وإزاي** توصل للـ object الحقيقي، مش بيضيف feature. زي السكرتيرة قدام مكتب المدير: نفس "الـ interface" (توصّل رسالة)، بس هي اللي بتقرر تدخلك ولا لأ.',
        'A **Proxy** looks exactly like a Decorator in a class diagram (same interface + reference to the real subject); the difference is **intent**: a Proxy decides **whether, when and how** you reach the real object, rather than adding a feature. Like a secretary in front of a manager\'s office: same "interface" (deliver a message), but she decides whether you get in.',
      ),
      table(
        [t('نوع الـ Proxy', 'Proxy kind'), t('بيعمل إيه', 'What it does'), t('مثال حقيقي', 'Real example')],
        ['Virtual', t('بيأجل إنشاء object تقيل لحد أول استخدام', 'Defers creating a heavy object until first use'), t('Doctrine/Eloquent lazy relations، Angular lazy-loaded routes', 'Doctrine/Eloquent lazy relations, Angular lazy-loaded routes')],
        ['Protection', t('بيتأكد من الصلاحيات قبل ما يمرر الـ call', 'Checks permissions before forwarding the call'), t('Authorization layer حوالين service', 'An authorization layer around a service')],
        ['Remote', t('بيخلي object على سيرفر تاني يبان local', 'Makes an object on another server look local'), t('gRPC stubs، tRPC client', 'gRPC stubs, a tRPC client')],
        ['Caching / Smart', t('بيرجع نتيجة محفوظة أو بيعد الـ references', 'Returns cached results or counts references'), t('CDN قدام الـ origin، Vue/MobX reactivity', 'A CDN in front of the origin, Vue/MobX reactivity')],
      ),
      code('typescript', `
        // Protection proxy
        interface InvoiceService { refund(invoiceId: string, amount: number): Promise<void> }

        class InvoiceServiceAuthProxy implements InvoiceService {
          constructor(private real: InvoiceService, private currentUser: () => { role: string }) {}
          async refund(invoiceId: string, amount: number) {
            const { role } = this.currentUser();
            if (role !== 'finance' && role !== 'admin') throw new Error('403: refund not allowed');
            if (amount > 50_000_00 && role !== 'admin') throw new Error('403: large refunds need admin');
            return this.real.refund(invoiceId, amount);
          }
        }

        // Virtual proxy with JavaScript's built-in Proxy: load a heavy module lazily
        function lazy<T extends object>(load: () => T): T {
          let instance: T | undefined;
          return new Proxy({} as T, {
            get(_target, prop) {
              instance ??= load();
              const value = Reflect.get(instance, prop);
              return typeof value === 'function' ? value.bind(instance) : value;
            },
          });
        }
        const pdf = lazy(() => new PdfRenderer());   // nothing created yet
        pdf.render(invoice);                          // created on first access
      `, {
        notes: [
          ['8-9', 'الـ Proxy بيقرر يمرر الـ call ولا لأ — ده الفرق عن الـ Decorator.', 'The Proxy decides whether to forward the call — that is the difference from a Decorator.'],
          [17, 'JavaScript `Proxy` بيعترض أي property access؛ Vue 3 بيبني الـ reactivity كلها عليه.', 'JavaScript `Proxy` intercepts any property access; Vue 3 builds its entire reactivity on it.'],
          [19, '`??=` بيعمل الـ instance مرة واحدة بس عند أول استخدام.', '`??=` creates the instance exactly once on first use.'],
        ],
      }),
      code('php', `
        <?php
        // PHP: a generic logging proxy using __call
        final class TracingProxy
        {
            public function __construct(private object $real, private \\Psr\\Log\\LoggerInterface $log) {}

            public function __call(string $method, array $args): mixed
            {
                $this->log->debug('call ' . $this->real::class . "::$method");
                return $this->real->$method(...$args);
            }
        }
      `, {
        notes: [
          [7, '`__call` بيلتقط أي method مش موجودة — مرن بس بتخسر الـ type safety والـ IDE autocomplete.', '`__call` catches any undefined method — flexible, but you lose type safety and IDE autocomplete.'],
        ],
      }),
      warn(
        'الـ dynamic proxies (`Proxy` في JS و `__call` في PHP) بتكسر الـ static analysis وبتصعّب الـ debugging. استخدمها في الـ frameworks والـ infrastructure، وفي الـ business code فضّل proxy صريح بيـ implement الـ interface.',
        'Dynamic proxies (JS `Proxy` and PHP `__call`) break static analysis and complicate debugging. Use them in frameworks and infrastructure; in business code prefer an explicit proxy implementing the interface.',
      ),
    ]),
    sec('compare', t('Decorator ضد Proxy ضد Adapter', 'Decorator vs Proxy vs Adapter'), [
      table(
        ['', 'Decorator', 'Proxy', 'Adapter'],
        [t('الـ interface', 'Interface'), t('نفسها', 'Same'), t('نفسها', 'Same'), t('مختلفة (بيترجم)', 'Different (translates)')],
        [t('النية', 'Intent'), t('إضافة responsibilities', 'Add responsibilities'), t('التحكم في الوصول/دورة الحياة', 'Control access/lifecycle'), t('توافق', 'Compatibility')],
        [t('مين بيعمل الـ wrapped object؟', 'Who creates the wrapped object?'), t('الـ client غالباً (بيركب الطبقات)', 'Usually the client (stacks layers)'), t('الـ proxy نفسه غالباً (زي lazy)', 'Often the proxy itself (e.g. lazy)'), t('بيتحقن', 'Injected')],
        [t('بيتركب؟', 'Stackable?'), t('أيوه، ده الهدف', 'Yes, that is the point'), t('نادراً', 'Rarely'), t('لا', 'No')],
      ),
      ul(
        ['Express/NestJS **middleware** و **interceptors**: chain of decorators حوالين الـ handler.', 'Express/NestJS **middleware** and **interceptors**: a chain of decorators around the handler.'],
        ['Angular `HttpInterceptorFn`: كل interceptor بيلف الـ `next` handler (auth header، retry، loading).', 'Angular `HttpInterceptorFn`: each interceptor wraps the `next` handler (auth header, retry, loading).'],
        ['React **Higher-Order Components** (`withAuth(Component)`): decorator على مستوى الـ component — النهارده الـ hooks بتحل محلها غالباً.', 'React **Higher-Order Components** (`withAuth(Component)`): a component-level decorator — hooks mostly replace them today.'],
      ),
      best(
        'خلي كل decorator مسؤول عن حاجة واحدة، واعمل التركيب في مكان واحد (DI module / service provider) عشان الترتيب يبقى واضح ومتوثق.',
        'Give each decorator a single responsibility and do the composition in one place (DI module / service provider) so the order is explicit and documented.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الميزة الأساسية للـ Decorator مقارنة بالـ subclassing؟', 'What is the key advantage of Decorator over subclassing?'),
      options: [t('أسرع في التنفيذ', 'Faster execution'), t('تركيب behaviors في الـ runtime من غير انفجار classes', 'Composing behaviors at runtime without class explosion'), t('مش محتاج interface', 'No interface needed'), t('بيمنع الـ inheritance', 'Prevents inheritance')],
      answer: 1,
      explanation: t('N behaviors = N decorators، بدل 2^N subclass لكل تركيبة.', 'N behaviors = N decorators, instead of 2^N subclasses for every combination.'),
      difficulty: 'beginner',
    },
    {
      q: t('Lazy-loaded image placeholder بيحمّل الصورة الحقيقية لما تظهر في الشاشة. ده أنهي نوع؟', 'A lazy image placeholder loads the real image when it scrolls into view. Which kind is it?'),
      options: ['Protection proxy', 'Virtual proxy', 'Adapter', 'Remote proxy'],
      answer: 1,
      explanation: t('الـ Virtual proxy بيأجل إنشاء/تحميل الحاجة التقيلة لحد ما تتطلب.', 'A virtual proxy defers creating/loading the expensive thing until needed.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`new Logging(new Caching(new Http()))` — لو الـ cache فيه hit، إيه اللي يحصل؟', '`new Logging(new Caching(new Http()))` — on a cache hit, what happens?'),
      options: [t('الـ log بيتسجل والـ Http ما يتندهش', 'The log is written and Http is not called'), t('ولا log ولا Http', 'Neither log nor Http'), t('Http بيتنده والـ log لا', 'Http is called, no log'), t('error', 'An error')],
      answer: 0,
      explanation: t('Logging هو الطبقة الخارجية فبيشتغل دايماً؛ Caching بيرجع قبل ما يوصل لـ Http.', 'Logging is the outermost layer so it always runs; Caching returns before reaching Http.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`@Injectable()` في NestJS هو:', '`@Injectable()` in NestJS is:'),
      options: [t('GoF Decorator pattern', 'The GoF Decorator pattern'), t('language-level decorator بيضيف metadata للكلاس', 'A language-level decorator adding metadata to the class'), t('Proxy', 'A Proxy'), t('Adapter', 'An Adapter')],
      answer: 1,
      explanation: t('هو metadata للـ DI container، مش object بيلف object.', 'It is metadata for the DI container, not an object wrapping another.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Circuit breaker كـ decorator', 'A circuit breaker as a decorator'),
      difficulty: 'advanced',
      requirements: [
        t('`CircuitBreakerRateSource` بيلف أي `RateSource`', '`CircuitBreakerRateSource` wraps any `RateSource`'),
        t('بعد 3 failures متتالية يبقى "open" ويرمي `CircuitOpenError` فوراً لمدة 30 ثانية', 'After 3 consecutive failures it goes "open" and throws `CircuitOpenError` immediately for 30 seconds'),
        t('بعد الـ 30 ثانية يسمح بـ call واحدة (half-open): لو نجحت يرجع "closed"', 'After 30 seconds it allows one call (half-open): success closes it again'),
      ],
      hints: [t('خزّن `failures` و `openedAt`، وخلي الـ clock قابل للحقن عشان الـ tests.', 'Store `failures` and `openedAt`, and make the clock injectable for tests.')],
      solution: {
        lang: 'typescript',
        code: `export class CircuitOpenError extends Error {}

export class CircuitBreakerRateSource implements RateSource {
  private failures = 0;
  private openedAt: number | null = null;

  constructor(
    private inner: RateSource,
    private threshold = 3,
    private cooldownMs = 30_000,
    private now = () => Date.now(),
  ) {}

  async getRate(from: string, to: string): Promise<number> {
    if (this.openedAt !== null) {
      if (this.now() - this.openedAt < this.cooldownMs) {
        throw new CircuitOpenError('Rate API circuit is open');
      }
      // half-open: let this single call through
    }
    try {
      const value = await this.inner.getRate(from, to);
      this.failures = 0;
      this.openedAt = null;          // closed
      return value;
    } catch (err) {
      this.failures++;
      if (this.openedAt !== null || this.failures >= this.threshold) {
        this.openedAt = this.now();  // (re)open
      }
      throw err;
    }
  }
}

// const rates = new CachingRateSource(new CircuitBreakerRateSource(new HttpRateSource()));`,
      },
      explanation: t(
        'الـ circuit breaker مثال ممتاز للـ decorator: نفس الـ interface، behavior إضافي، ومن غير ما `HttpRateSource` يعرف. حط الـ cache برّاه عشان الـ hits تشتغل حتى والـ circuit مفتوح.',
        'A circuit breaker is a perfect decorator: same interface, added behavior, and `HttpRateSource` never knows. Place the cache outside it so hits still work while the circuit is open.',
      ),
    },
  ],
  interview: [
    {
      q: t('الفرق بين Decorator و Proxy إيه لو الاتنين ليهم نفس الـ structure؟', 'What separates Decorator and Proxy if both share the same structure?'),
      a: t(
        'النية. الـ Decorator بيضيف responsibilities والـ client هو اللي بيركب الطبقات وغالباً بيتركبوا فوق بعض. الـ Proxy بيتحكم في الوصول للـ real subject (lazy creation، صلاحيات، remote access) وغالباً بيدير دورة حياته بنفسه والـ client مش واخد باله إنه proxy.',
        'Intent. A Decorator adds responsibilities; the client composes the layers and they usually stack. A Proxy controls access to the real subject (lazy creation, permissions, remote access), often manages its lifecycle itself, and the client is typically unaware it is a proxy.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تضيف caching لـ repository في Laravel من غير ما تعدل الكلاس ولا أي controller؟', 'How do you add caching to a repository in Laravel without modifying the class or any controller?'),
      a: t(
        'أعمل `CachedProductRepository` بيـ implement نفس الـ interface وبيلف الـ inner، وأستخدم `$this->app->extend(ProductRepository::class, fn ($repo) => new CachedProductRepository($repo, cache()->store()))`. كل الـ consumers بيطلبوا الـ interface فبياخدوا النسخة الملفوفة تلقائياً. ولازم أعمل invalidation للـ cache في الـ write methods.',
        'Create `CachedProductRepository` implementing the same interface and wrapping the inner, then `$this->app->extend(ProductRepository::class, fn ($repo) => new CachedProductRepository($repo, cache()->store()))`. All consumers request the interface so they get the wrapped one automatically. Write methods must also invalidate the cache.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('Vue 3 reactivity مبنية على إيه؟', 'What is Vue 3 reactivity built on?'),
      a: t(
        'على JavaScript `Proxy`: الـ `get` trap بيسجّل الـ dependency (track) والـ `set` trap بيعمل trigger للـ effects. ده Proxy pattern على مستوى اللغة.',
        'On JavaScript `Proxy`: the `get` trap records the dependency (track) and the `set` trap triggers effects. It is the Proxy pattern at the language level.',
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['patterns-adapter-facade', 'patterns-repository', 'patterns-dependency-injection', 'nestjs', 'angular'],
  realWorld: [
    t('Express/NestJS middleware و Angular `HttpInterceptorFn` (decorator chains).', 'Express/NestJS middleware and Angular `HttpInterceptorFn` (decorator chains).'),
    t('Laravel `$app->extend()` لإضافة caching أو logging حوالين bindings.', 'Laravel `$app->extend()` for adding caching or logging around bindings.'),
    t('Vue 3 و MobX reactivity، و Eloquent lazy relations (proxies).', 'Vue 3 and MobX reactivity, and Eloquent lazy relations (proxies).'),
  ],
};
export default lesson;
