import { t, p, ul, code, diagram, table, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-singleton',
  title: t('الـ Singleton Pattern', 'The Singleton Pattern'),
  summary: t(
    'instance واحدة بس من class معينة ونقطة وصول عامة ليها — وليه أغلب الوقت الـ DI container أو الـ ES module أحسن منه.',
    'Exactly one instance of a class with a global access point — and why a DI container or an ES module is usually the better choice.',
  ),
  difficulty: 'beginner',
  minutes: 14,
  group: t('Creational Patterns', 'Creational Patterns'),
  prerequisites: ['patterns-intro'],
  objectives: [
    t('تطبق Singleton كلاسيكي في TypeScript و PHP', 'Implement a classic Singleton in TypeScript and PHP'),
    t('تفهم إن الـ ES module نفسه singleton بسبب الـ module cache', 'Understand that an ES module is itself a singleton due to module caching'),
    t('تعرف مشاكل الـ Singleton: global state، صعوبة الـ testing، الـ hidden dependencies', 'Know Singleton problems: global state, hard testing, hidden dependencies'),
    t('تستخدم الـ DI container لإدارة الـ lifetime بدل الـ Singleton اليدوي', 'Use a DI container to manage lifetime instead of a hand-made Singleton'),
  ],
  sections: [
    sec('problem', t('المشكلة: مورد لازم يبقى واحد', 'The problem: a resource that must be unique'), [
      p(
        'فيه حاجات منطقي يبقى منها نسخة واحدة في الـ process: connection pool للـ database، الـ config المقروء من الـ env، logger، cache client. لو كل request عمل `new Pool()` هتفتح آلاف الـ connections والـ DB هتقع. الـ Singleton بيضمن **instance واحدة** و**نقطة وصول واحدة**.',
        'Some things logically exist once per process: a database connection pool, config read from env, a logger, a cache client. If every request did `new Pool()` you would open thousands of connections and the DB would fall over. Singleton guarantees **one instance** and **one access point**.',
      ),
      diagram(`
        classDiagram
          class Database {
            -instance: Database$
            -pool: Pool
            -Database()
            +getInstance() Database$
            +query(sql: string, params: unknown[]) Promise
          }
          Database --> Database : holds the only instance
      `, t('الـ constructor private، والـ static `getInstance` بيرجع نفس الـ instance دايماً.', 'The constructor is private and the static `getInstance` always returns the same instance.')),
    ]),
    sec('typescript', t('التطبيق في TypeScript', 'Implementation in TypeScript'), [
      code('typescript', `
        import { Pool } from 'pg';

        export class Database {
          static #instance: Database | null = null;
          private readonly pool: Pool;

          private constructor() {
            this.pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
          }

          static getInstance(): Database {
            if (!Database.#instance) Database.#instance = new Database();
            return Database.#instance;
          }

          query<T>(sql: string, params: unknown[] = []) {
            return this.pool.query<T>(sql, params);
          }
        }

        const a = Database.getInstance();
        const b = Database.getInstance();
        console.log(a === b);
        // new Database(); // TS error: constructor is private
      `, {
        notes: [
          [4, 'الـ `#instance` private field حقيقي (ES2022) — مش بس TypeScript check.', '`#instance` is a true private field (ES2022) — not just a TypeScript check.'],
          [7, 'الـ constructor private عشان محدش يعمل `new` من برا.', 'The private constructor prevents outside `new`.'],
          [12, 'Lazy initialization: الـ instance بتتعمل أول ما حد يطلبها.', 'Lazy initialization: the instance is created on first request.'],
        ],
        output: 'true',
      }),
      p(
        'لكن في Node الحقيقة أبسط: الـ module بيتنفذ **مرة واحدة** وبيتخزن في الـ module cache، فأي `export` من module هو singleton تلقائياً في الـ process.',
        'In Node, though, it is simpler: a module executes **once** and is cached, so anything exported from a module is automatically a singleton within the process.',
      ),
      code('typescript', `
        // db.ts — the idiomatic Node "singleton"
        import { Pool } from 'pg';
        export const db = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

        // users.repo.ts and orders.repo.ts both import { db } and share ONE pool
      `, {
        notes: [[3, 'الـ module cache بيضمن الـ pool ده يتعمل مرة واحدة مهما اتعمله import.', 'The module cache ensures this pool is created once no matter how often it is imported.']],
      }),
      warn(
        'في Next.js dev mode الـ hot reload بيعيد تنفيذ الـ modules، فـ Prisma مثلاً بيفتح connections جديدة كل save. الحل المشهور: `globalThis.prisma ??= new PrismaClient()` في الـ development بس.',
        'In Next.js dev mode, hot reload re-executes modules, so Prisma for example opens new connections on every save. The well-known fix: `globalThis.prisma ??= new PrismaClient()` in development only.',
      ),
    ]),
    sec('php', t('التطبيق في PHP و Laravel', 'Implementation in PHP and Laravel'), [
      code('php', `
        <?php
        final class AppConfig
        {
            private static ?self $instance = null;
            private array $values;

            private function __construct()
            {
                $this->values = parse_ini_file(__DIR__ . '/config.ini', true) ?: [];
            }

            private function __clone() {}

            public function __wakeup(): void
            {
                throw new LogicException('Cannot unserialize a singleton');
            }

            public static function instance(): self
            {
                return self::$instance ??= new self();
            }

            public function get(string $key, mixed $default = null): mixed
            {
                return $this->values[$key] ?? $default;
            }
        }

        echo AppConfig::instance() === AppConfig::instance() ? 'same' : 'different';
      `, {
        notes: [
          [2, '`final` عشان subclass ما يكسرش الضمان.', '`final` so a subclass cannot break the guarantee.'],
          ['13-18', 'بنمنع الـ clone والـ unserialize — طرق تانية لعمل نسخة.', 'Block cloning and unserialization — other ways to create copies.'],
          [22, '`??=` (PHP 7.4+) بيعمل الـ lazy init في سطر.', '`??=` (PHP 7.4+) does lazy init in one line.'],
        ],
        output: 'same',
      }),
      p(
        'مهم تفهم إن PHP-FPM بيبدأ كل request من الصفر، فالـ singleton في PHP عايش **طول الـ request بس** مش طول عمر السيرفر (إلا مع Laravel Octane أو Swoole اللي فيهم الـ process بيفضل عايش — وهنا الـ state المشترك بين requests بيبقى خطر).',
        'Note that PHP-FPM starts every request from scratch, so a PHP singleton lives **for the request only**, not the server lifetime (except under Laravel Octane or Swoole where the process persists — and shared state across requests becomes dangerous).',
      ),
      code('php', `
        <?php
        // Laravel: let the container own the lifetime instead
        // app/Providers/AppServiceProvider.php
        public function register(): void
        {
            $this->app->singleton(ExchangeRateClient::class, function ($app) {
                return new ExchangeRateClient(
                    apiKey: config('services.rates.key'),
                    http: $app->make(\\Illuminate\\Http\\Client\\Factory::class),
                );
            });
            // Octane-safe per-request instance:
            $this->app->scoped(CurrentTenant::class);
        }

        // Anywhere: injected, not fetched globally
        final class PriceController
        {
            public function __construct(private ExchangeRateClient $rates) {}
        }
      `, {
        notes: [
          [6, '`singleton()` = instance واحدة في الـ container، بس الـ class نفسه عادي وتقدر تعمل له fake في الـ tests.', '`singleton()` = one instance in the container, yet the class itself is ordinary and can be faked in tests.'],
          [13, '`scoped()` بيتعمل reset في أول كل request/job — مهم مع Octane.', '`scoped()` resets at the start of every request/job — important with Octane.'],
        ],
      }),
    ]),
    sec('problems', t('ليه الـ Singleton بيتسمى anti-pattern أحياناً', 'Why Singleton is sometimes called an anti-pattern'), [
      table(
        [t('المشكلة', 'Problem'), t('الشرح', 'Explanation')],
        [t('Hidden dependency', 'Hidden dependency'), t('`Database.getInstance()` جوه method مش باين من الـ constructor، فمحدش يعرف إن الـ class محتاجة DB.', '`Database.getInstance()` inside a method is invisible from the constructor, so nobody knows the class needs a DB.')],
        [t('صعوبة الـ testing', 'Hard to test'), t('مش سهل تبدله بـ fake، والـ state بيتسرب بين الـ tests.', 'Not easy to swap for a fake, and state leaks between tests.')],
        [t('Global mutable state', 'Global mutable state'), t('أي حتة تقدر تغير فيه → bugs صعب تتتبع.', 'Anything can mutate it → hard-to-trace bugs.')],
        [t('بيخالف SRP', 'Violates SRP'), t('الـ class بتدير شغلها **و** lifetime بتاعها.', 'The class manages its job **and** its own lifetime.')],
      ),
      code('typescript', `
        // ❌ Hidden, untestable
        class ReportService {
          async monthly() { return Database.getInstance().query('SELECT ...'); }
        }

        // ✅ Same single instance, but explicit and replaceable
        class ReportService {
          constructor(private db: Pick<Database, 'query'>) {}
          async monthly() { return this.db.query('SELECT ...'); }
        }
        new ReportService(Database.getInstance());             // production
        new ReportService({ query: async () => ({ rows: [] }) as any }); // test
      `, {
        notes: [[8, 'الـ "singleton-ness" بقت قرار الـ composition root، مش قرار الـ class.', '"Singleton-ness" becomes a composition-root decision, not the class\'s decision.']],
      }),
      mistake(
        'تخزين user data في singleton في Node server — كل الـ requests بتشارك نفس الـ process، فـ user ممكن يشوف data user تاني. أي state خاص بالـ request يتحط في `AsyncLocalStorage` أو يتمرر صراحة.',
        'Storing user data in a singleton on a Node server — all requests share the process, so one user may see another\'s data. Request-specific state belongs in `AsyncLocalStorage` or must be passed explicitly.',
      ),
      best(
        'استخدم "single instance" (عن طريق الـ container أو module export) بدل "Singleton pattern" (class بتمنع نفسها). Angular: `@Injectable({ providedIn: \'root\' })`، NestJS: الـ providers singleton by default، Laravel: `$this->app->singleton()`.',
        'Prefer "single instance" (via a container or module export) over the "Singleton pattern" (a class policing itself). Angular: `@Injectable({ providedIn: \'root\' })`, NestJS: providers are singletons by default, Laravel: `$this->app->singleton()`.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه أبسط singleton في Node.js؟', 'What is the simplest singleton in Node.js?'),
      options: [t('class بـ static getInstance', 'A class with static getInstance'), t('object متصدّر من ES module', 'An object exported from an ES module'), t('global variable', 'A global variable'), t('worker thread', 'A worker thread')],
      answer: 1,
      explanation: t('الـ module cache بيضمن التنفيذ مرة واحدة.', 'The module cache guarantees single execution.'),
      difficulty: 'beginner',
    },
    {
      q: t('في Laravel مع Octane، ليه `scoped()` أحسن من `singleton()` لـ `CurrentTenant`؟', 'In Laravel with Octane, why is `scoped()` better than `singleton()` for `CurrentTenant`?'),
      options: [t('أسرع', 'It is faster'), t('بيتعمل reset كل request فمفيش تسريب بين المستخدمين', 'It resets every request so nothing leaks between users'), t('بيشتغل من غير container', 'It works without the container'), t('مفيش فرق', 'No difference')],
      answer: 1,
      explanation: t('الـ worker بيخدم requests كتير؛ singleton هيحتفظ بالـ tenant الأولاني.', 'The worker serves many requests; a singleton would keep the first tenant.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أكبر عيب للـ `getInstance()` جوه business logic؟', 'The biggest drawback of calling `getInstance()` inside business logic?'),
      options: [t('بطيء', 'It is slow'), t('dependency مستخبية وصعبة الاختبار', 'A hidden, hard-to-test dependency'), t('بيستهلك memory', 'It uses memory'), t('مش بيشتغل في TypeScript', 'It does not work in TypeScript')],
      answer: 1,
      explanation: t('الـ constructor ما بيعلنش عن الاحتياج، ومش سهل تحقن fake.', 'The constructor does not declare the need, and injecting a fake is hard.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Feature-flags client مشترك قابل للاختبار', 'A shared, testable feature-flags client'),
      difficulty: 'intermediate',
      requirements: [
        t('اعمل `FeatureFlags` بيحمّل الـ flags من JSON مرة واحدة', 'Create `FeatureFlags` that loads flags from JSON once'),
        t('لازم يبقى instance واحدة في الـ app', 'There must be one instance in the app'),
        t('بس الـ `CheckoutService` لازم يتختبر بـ flags وهمية', 'Yet `CheckoutService` must be testable with fake flags'),
      ],
      solution: {
        lang: 'typescript',
        code: `// feature-flags.ts
export interface Flags { isOn(name: string): boolean }

export class JsonFeatureFlags implements Flags {
  constructor(private readonly values: Record<string, boolean>) {}
  isOn(name: string) { return this.values[name] ?? false; }
}

// the single shared instance (module cache)
import raw from './flags.json' with { type: 'json' };
export const featureFlags: Flags = new JsonFeatureFlags(raw);

// checkout.service.ts
export class CheckoutService {
  constructor(private flags: Flags) {}
  total(subtotal: number) {
    return this.flags.isOn('ramadan-discount') ? subtotal * 0.9 : subtotal;
  }
}

// test
const svc = new CheckoutService({ isOn: () => true });
// expect(svc.total(100)).toBe(90)`,
      },
      explanation: t(
        'الـ instance واحدة عن طريق الـ module export، بس الـ `CheckoutService` بياخد interface في الـ constructor — فالاختبار سهل والـ dependency واضحة.',
        'One instance through a module export, yet `CheckoutService` takes an interface via its constructor — easy to test with an explicit dependency.',
      ),
    },
  ],
  interview: [
    {
      q: t('إمتى تستخدم Singleton وإمتى لأ؟', 'When would you use a Singleton and when not?'),
      a: t(
        'لمورد مشترك stateless أو thread-safe ومكلف في الإنشاء: connection pool، logger، HTTP client. ما استخدمهوش لـ state خاص بـ user أو request، ولا كطريقة "أوصل لأي حاجة من أي حتة". وبفضّل الـ container يدير الـ lifetime بدل static `getInstance` عشان الـ testing.',
        'For a shared, stateless or thread-safe, expensive-to-create resource: a connection pool, logger, HTTP client. Not for user- or request-specific state, nor as a way to "reach anything from anywhere". I prefer letting a container manage lifetime rather than a static `getInstance`, for testability.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إزاي تعمل Singleton thread-safe في Java؟ وهل JS محتاجة ده؟', 'How do you make a thread-safe Singleton in Java? Does JS need that?')],
      mistakes: [t('إنك تقول إن Singleton دايماً وحش أو دايماً كويس.', 'Saying Singleton is always bad or always good.')],
    },
    {
      q: t('اتنين tests بيعدوا لوحدهم وبيقعوا لما يشتغلوا مع بعض. إيه السبب المحتمل؟', 'Two tests pass alone but fail together. A likely cause?'),
      a: t(
        'state مشترك في singleton أو module-level variable بيتسرب بين الـ tests. الحل: reset في `beforeEach`، أو الأحسن نحقن الـ dependency ونعمل instance جديدة لكل test. في Vitest ممكن `vi.resetModules()`.',
        'Shared state in a singleton or module-level variable leaking between tests. Fix: reset in `beforeEach`, or better, inject the dependency and create a fresh instance per test. In Vitest, `vi.resetModules()` can help.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['patterns-intro', 'patterns-factory', 'patterns-dependency-injection', 'node', 'laravel'],
  realWorld: [
    t('Prisma و Mongoose connections بتتصدّر من module واحد وتتشارك.', 'Prisma and Mongoose connections are exported from one module and shared.'),
    t('Angular services بـ `providedIn: \'root\'` singleton على مستوى الـ app.', 'Angular services with `providedIn: \'root\'` are app-wide singletons.'),
    t('Laravel بيسجل `cache` و `db` و `log` كـ singletons في الـ container.', 'Laravel registers `cache`, `db` and `log` as container singletons.'),
  ],
};
export default lesson;
