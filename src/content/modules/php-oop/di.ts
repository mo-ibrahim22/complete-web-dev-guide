import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const design = t('التصميم', 'Design');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-oop-dependency-injection
  {
    id: 'php-oop-dependency-injection',
    title: t('الـ Dependency Injection والـ Containers', 'Dependency Injection and Containers'),
    summary: t(
      'ليه `new` جوه الـ class بيقفل التصميم، إزاي تحقن الـ dependencies من الـ constructor، وإزاي container بسيط بيستخدم Reflection عشان يبني الـ object graph أوتوماتيك — زي Laravel بالظبط.',
      'Why `new` inside a class locks the design, how to inject dependencies through the constructor, and how a small container uses Reflection to build the object graph automatically — just like Laravel.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    group: design,
    prerequisites: ['php-oop-solid'],
    objectives: [
      t('تفرق بين constructor و setter و method injection', 'Distinguish constructor, setter and method injection'),
      t('تكتب tests بـ fake dependencies بدل الـ DB والـ HTTP', 'Write tests using fake dependencies instead of DB and HTTP'),
      t('تبني DI container صغير بـ autowiring عن طريق Reflection', 'Build a tiny autowiring DI container using Reflection'),
      t('تفرق بين DI و Service Locator وتعرف ليه الـ locator anti-pattern', 'Tell DI from Service Locator and why the locator is an anti-pattern'),
    ],
    sections: [
      sec('problem', t('المشكلة: new في كل حتة', 'The problem: new everywhere'), [
        p(
          "لما class تعمل `new StripeClient()` جوه نفسها، هي بتختار الـ implementation، وبتقرا الـ config، ومش بتسمحلك تبدلها في الـ test. عايز تختبر `Checkout` من غير ما تدفع فلوس حقيقية؟ مستحيل. ده بالظبط اللي DIP في [[php-oop-solid]] بيحذر منه.",
          'When a class does `new StripeClient()` internally it chooses the implementation, reads config, and gives you no way to swap it in a test. Want to test `Checkout` without charging real money? Impossible. That is exactly what DIP in [[php-oop-solid]] warns about.',
        ),
        code('php', `
          <?php
          // BEFORE: hidden, hard-wired dependencies
          final class Checkout
          {
              public function pay(int $amount): string
              {
                  $client = new StripeClient(getenv('STRIPE_KEY'));
                  $logger = Logger::getInstance();
                  $logger->info("charging {$amount}");
                  return $client->charge($amount);
              }
          }
        `, {
          notes: [
            [7, 'dependency مخفية: من الـ signature مش باين إن الـ class محتاجة Stripe.', 'Hidden dependency: the signature does not reveal that the class needs Stripe.'],
            [8, 'Singleton = global state متخفي.', 'A singleton is disguised global state.'],
          ],
        }),
        p(
          "الـ Dependency Injection فكرتها بسيطة جدا: **اللي محتاجه، اطلبه، ماتعملوش.** الـ class بتعلن احتياجاتها في الـ constructor، وحد تاني (إنت، أو container) هو اللي يجمّع الـ objects.",
          'The idea is very simple: **ask for what you need; do not create it.** The class declares its needs in the constructor, and someone else (you, or a container) assembles the objects.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          interface PaymentGateway { public function charge(int $amount): string; }

          final class Checkout
          {
              public function __construct(
                  private PaymentGateway $gateway,
                  private Psr\\Log\\LoggerInterface $logger,
              ) {}

              public function pay(int $amount): string
              {
                  $this->logger->info('charging', ['amount' => $amount]);
                  return $this->gateway->charge($amount);
              }
          }
        `, {
          notes: [
            [9, 'الـ dependencies صريحة وبتعتمد على interfaces.', 'Dependencies are explicit and typed against interfaces.'],
            [10, 'PSR-3 logger: أي logger (Monolog مثلا) ينفع.', 'A PSR-3 logger: any implementation (e.g. Monolog) fits.'],
          ],
        }),
      ]),
      sec('kinds', t('أنواع الـ injection', 'Kinds of injection'), [
        table(
          [t('النوع', 'Kind'), t('شكله', 'Looks like'), t('إمتى', 'When')],
          ['Constructor', '`__construct(Mailer $m)`', t('الافتراضي: dependency لازمة طول عمر الـ object', 'Default: required for the object\'s lifetime')],
          ['Setter', '`setLogger(LoggerInterface $l)`', t('dependency اختيارية ليها default (مثلا `NullLogger`)', 'Optional dependency with a default (e.g. `NullLogger`)')],
          ['Method', '`handle(Request $r, Mailer $m)`', t('محتاجها في action واحدة بس (Laravel controllers، jobs)', 'Needed by a single action (Laravel controllers, jobs)')],
        ),
        tip(
          "constructor injection + `readonly` properties = object دايما valid وماحدش يقدر يبدل الـ dependency بعد الإنشاء.",
          'Constructor injection plus `readonly` properties means the object is always valid and nobody can swap a dependency afterwards.',
        ),
      ]),
      sec('testing', t('المكسب الأكبر: الـ testing', 'The big win: testing'), [
        p(
          "عشان `Checkout` بقت بتاخد interface، نقدر نديها fake في الـ test من غير network ولا فلوس حقيقية:",
          'Because `Checkout` now takes an interface, a test can hand it a fake — no network, no real money:',
        ),
        code('php', `
          <?php
          use PHPUnit\\Framework\\TestCase;
          use Psr\\Log\\NullLogger;

          final class FakeGateway implements PaymentGateway
          {
              public array $charged = [];

              public function charge(int $amount): string
              {
                  $this->charged[] = $amount;
                  return 'tx_fake_' . count($this->charged);
              }
          }

          final class CheckoutTest extends TestCase
          {
              public function test_it_charges_the_gateway(): void
              {
                  $gateway = new FakeGateway();
                  $checkout = new Checkout($gateway, new NullLogger());

                  $tx = $checkout->pay(15000);

                  self::assertSame('tx_fake_1', $tx);
                  self::assertSame([15000], $gateway->charged);
              }
          }
        `, {
          notes: [
            [5, 'fake مكتوب بإيدك — أبسط وأوضح من mock library في حالات كتير.', 'A hand-written fake — often simpler and clearer than a mocking library.'],
            [21, 'إحنا اللي بنجمّع الـ object graph في الـ test.', 'The test itself assembles the object graph.'],
          ],
          output: 'OK (1 test, 2 assertions)',
        }),
      ]),
      sec('container', t('الـ DI Container: تجميع أوتوماتيك', 'The DI container: automatic wiring'), [
        p(
          "في app حقيقي فيه مئات الـ classes، وتجميعهم بإيدك (`new A(new B(new C(...)))`) متعب. الـ container بيعمل حاجتين: **bindings** (\"لما حد يطلب `PaymentGateway` اديله `PaymobGateway`\") و **autowiring** (يقرا الـ constructor بـ Reflection ويبني الـ dependencies بشكل recursive).",
          'A real app has hundreds of classes; wiring them by hand (`new A(new B(new C(...)))`) is tedious. A container does two things: **bindings** ("when someone asks for `PaymentGateway`, give `PaymobGateway`") and **autowiring** (read constructors via Reflection and build dependencies recursively).',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final class Container
          {
              /** @var array<string, Closure> */
              private array $bindings = [];
              /** @var array<string, object> */
              private array $instances = [];

              public function bind(string $abstract, Closure|string $concrete): void
              {
                  $this->bindings[$abstract] = $concrete instanceof Closure
                      ? $concrete
                      : fn (self $c) => $c->make($concrete);
              }

              public function singleton(string $abstract, Closure|string $concrete): void
              {
                  $this->bind($abstract, $concrete);
                  $factory = $this->bindings[$abstract];
                  $this->bindings[$abstract] = fn (self $c) => $this->instances[$abstract] ??= $factory($c);
              }

              public function make(string $id): object
              {
                  if (isset($this->bindings[$id])) {
                      return ($this->bindings[$id])($this);
                  }
                  return $this->autowire($id);
              }

              private function autowire(string $class): object
              {
                  $ref = new ReflectionClass($class);
                  if (!$ref->isInstantiable()) {
                      throw new LogicException("Cannot instantiate {$class}; bind it first.");
                  }
                  $ctor = $ref->getConstructor();
                  if ($ctor === null) {
                      return new $class();
                  }
                  $args = [];
                  foreach ($ctor->getParameters() as $param) {
                      $type = $param->getType();
                      if ($type instanceof ReflectionNamedType && !$type->isBuiltin()) {
                          $args[] = $this->make($type->getName());
                      } elseif ($param->isDefaultValueAvailable()) {
                          $args[] = $param->getDefaultValue();
                      } else {
                          throw new LogicException("Unresolvable parameter {$param->getName()} in {$class}");
                      }
                  }
                  return $ref->newInstanceArgs($args);
              }
          }
        `, {
          notes: [
            [11, '`bind`: كل `make` بيرجع object جديد.', '`bind`: each `make` returns a fresh object.'],
            [18, '`singleton`: نفس الـ instance طول عمر الـ container (الـ request في PHP-FPM).', '`singleton`: the same instance for the container\'s lifetime (one request under PHP-FPM).'],
            [33, 'interfaces و abstract classes مينفعش تتعمل autowire — لازم binding.', 'Interfaces and abstract classes cannot be autowired; they need a binding.'],
            [43, 'لكل parameter عنده class type → نبنيه recursively.', 'For each class-typed parameter, resolve it recursively.'],
            [45, 'scalars زي `int $timeout = 30` بتاخد الـ default.', 'Scalars such as `int $timeout = 30` fall back to their defaults.'],
          ],
        }),
        code('php', `
          <?php
          final class PaymobGateway implements PaymentGateway
          {
              public function __construct(private int $timeout = 10) {}
              public function charge(int $amount): string { return "paymob_{$amount}"; }
          }

          $c = new Container();
          $c->bind(PaymentGateway::class, PaymobGateway::class);
          $c->singleton(Psr\\Log\\LoggerInterface::class, fn () => new Psr\\Log\\NullLogger());

          $checkout = $c->make(Checkout::class);
          echo $checkout->pay(9900), PHP_EOL;
          var_dump($c->make(Psr\\Log\\LoggerInterface::class) === $c->make(Psr\\Log\\LoggerInterface::class));
        `, {
          notes: [
            [9, 'ربط الـ interface بالـ implementation — ده المكان الوحيد اللي يعرف Paymob.', 'Bind the interface to its implementation — the only place that knows about Paymob.'],
            [12, '`Checkout` مش متسجلة أصلا؛ الـ container عمل autowire.', '`Checkout` was never registered; the container autowired it.'],
          ],
          output: `
            paymob_9900
            bool(true)
          `,
        }),
        diagram(`
          flowchart TD
            M["make Checkout"] --> R["Reflect constructor"]
            R --> P1["PaymentGateway"]
            R --> P2["LoggerInterface"]
            P1 --> B1{"binding?"}
            B1 -- yes --> PG["make PaymobGateway"]
            P2 --> B2{"binding?"}
            B2 -- singleton --> NL["cached NullLogger"]
            PG --> N["new Checkout with args"]
            NL --> N
        `, t('الـ container بيمشي على الـ constructor parameters recursively.', 'The container walks constructor parameters recursively.')),
        tip(
          "ده تقريبا نفس اللي `Illuminate\\Container\\Container` بيعمله، مع إضافات زي contextual binding وtags والـ method injection. شوف [[laravel|Laravel module]].",
          'This is essentially what `Illuminate\\Container\\Container` does, plus contextual binding, tags and method injection. See the [[laravel|Laravel module]].',
        ),
      ]),
      sec('locator', t('DI ضد Service Locator', 'DI vs Service Locator'), [
        p(
          "الـ Service Locator هو إنك تبعت الـ container نفسه للـ class، وهي تسحب منه اللي هي عايزاه: `$this->container->get('mailer')`. شكله مرن بس بيرجعنا لنفس المشكلة: الـ dependencies مخفية جوه الـ methods.",
          'A Service Locator passes the container itself into a class, which pulls what it wants: `$this->container->get(\'mailer\')`. It looks flexible but brings back the original problem: dependencies are hidden inside method bodies.',
        ),
        table(
          ['', 'Dependency Injection', 'Service Locator'],
          [t('الـ dependencies', 'Dependencies'), t('باينة في الـ constructor', 'Visible in the constructor'), t('مخفية جوه الكود', 'Hidden in the code')],
          [t('الـ testing', 'Testing'), t('مرر fakes مباشرة', 'Pass fakes directly'), t('لازم تجهز container كامل', 'Must configure a whole container')],
          [t('الاعتماد على الـ framework', 'Framework coupling'), t('مفيش', 'None'), t('الـ class مربوطة بالـ container', 'Class coupled to the container')],
          [t('الأخطاء', 'Errors'), t('بتبان وقت البناء', 'Surface at construction time'), t('بتبان وقت ما الـ method تتنادى', 'Surface when the method runs')],
        ),
        warn(
          "`app(Foo::class)` و `resolve()` جوه الـ domain classes في Laravel = service locator. استخدمهم في الـ glue code بس (routes، service providers)، وفي الباقي constructor injection.",
          '`app(Foo::class)` and `resolve()` inside domain classes in Laravel are service location. Keep them to glue code (routes, service providers) and use constructor injection elsewhere.',
        ),
      ]),
      sec('practices', t('أخطاء وأفضل ممارسات', 'Mistakes and best practices'), [
        mistake(
          "حقن الـ request-specific data (زي `$userId`) في singleton. في PHP-FPM ده بيعدي، بس في Octane/RoadRunner الـ singleton عايش بين الـ requests فالـ user الأول بيتسرب للتاني.",
          'Injecting request-specific data (like `$userId`) into a singleton. Under PHP-FPM it slips by, but under Octane/RoadRunner the singleton lives across requests and the first user leaks into the next.',
        ),
        mistake(
          "constructor بياخد 10 dependencies. ده مش مشكلة DI — ده الـ DI بيكشف SRP violation. قسّم الـ class.",
          'A constructor with 10 dependencies. That is not a DI problem — DI is exposing an SRP violation. Split the class.',
        ),
        best(
          "اعتمد على interfaces عند الـ boundaries (DB، HTTP، mail، clock)، وخلي الـ wiring في مكان واحد (composition root: service providers في Laravel).",
          'Depend on interfaces at boundaries (DB, HTTP, mail, clock) and keep wiring in one place — the composition root (service providers in Laravel).',
        ),
        ul(
          ['حتى الوقت dependency: احقن `ClockInterface` (PSR-20) بدل `new DateTimeImmutable()` عشان الـ tests تبقى deterministic.', 'Even time is a dependency: inject a `ClockInterface` (PSR-20) instead of `new DateTimeImmutable()` for deterministic tests.'],
          ['الـ value objects والـ entities مش بيتحقنوا؛ بتعملهم `new` عادي. الـ DI للـ services.', 'Value objects and entities are not injected; create them with `new`. DI is for services.'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي نوع injection الأنسب لـ dependency إجبارية؟', 'Which injection kind fits a required dependency?'),
        options: ['Constructor', 'Setter', t('Global variable', 'Global variable')],
        answer: 0,
        explanation: t('الـ constructor بيضمن إن الـ object مايتعملش من غيرها.', 'The constructor guarantees the object cannot exist without it.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ container بتاعنا هيعمل إيه لو اتطلب منه interface مش متربط؟', 'What does our container do when asked for an unbound interface?'),
        options: [t('يرجع null', 'Returns null'), t('يرمي exception لأن الـ interface مش instantiable', 'Throws because an interface is not instantiable'), t('يختار أول implementation', 'Picks the first implementation')],
        answer: 1,
        explanation: t('`isInstantiable()` بترجع false للـ interfaces.', '`isInstantiable()` returns false for interfaces.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`$this->container->get(Mailer::class)` جوه service class اسمه إيه؟', 'What is `$this->container->get(Mailer::class)` inside a service class called?'),
        options: ['Dependency Injection', 'Service Locator', 'Factory Method'],
        answer: 1,
        explanation: t('الـ class بتسحب dependencies من registry بدل ما تستقبلها.', 'The class pulls dependencies from a registry instead of receiving them.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('أضف contextual binding للـ container', 'Add contextual binding to the container'),
        difficulty: 'advanced',
        requirements: [
          t('اعمل API بالشكل ده: `$c->when(ReportService::class)->needs(Storage::class)->give(S3Storage::class)`', '`$c->when(ReportService::class)->needs(Storage::class)->give(S3Storage::class)`'),
          t('أي class تانية تطلب `Storage` تاخد الـ binding العادي', 'Any other class requesting `Storage` gets the normal binding'),
        ],
        hints: [t('خزّن `$contextual[$consumer][$abstract] = $concrete` وفي `autowire` شيك عليه قبل `make`.', 'Store `$contextual[$consumer][$abstract] = $concrete` and check it in `autowire` before `make`.')],
        solution: {
          lang: 'php',
          code: `<?php
// additions to Container
private array $contextual = [];

public function when(string $consumer): object
{
    return new class($this, $consumer) {
        private string $abstract;
        public function __construct(private Container $c, private string $consumer) {}
        public function needs(string $abstract): static { $this->abstract = $abstract; return $this; }
        public function give(string $concrete): void
        {
            $this->c->addContextual($this->consumer, $this->abstract, $concrete);
        }
    };
}

public function addContextual(string $consumer, string $abstract, string $concrete): void
{
    $this->contextual[$consumer][$abstract] = $concrete;
}

// inside autowire(), when resolving a class-typed parameter:
$name = $type->getName();
$args[] = isset($this->contextual[$class][$name])
    ? $this->make($this->contextual[$class][$name])
    : $this->make($name);`,
        },
        explanation: t('الـ autowire بيعرف مين الـ consumer (`$class`)، فيقدر يختار implementation مختلف لكل consumer — نفس فكرة Laravel.', 'Autowire knows the consumer (`$class`), so it can pick a different implementation per consumer — the same idea Laravel uses.'),
      },
    ],
    interview: [
      {
        q: t('إزاي الـ Laravel container بيعرف يبني controller من غير ما تسجله؟', 'How does the Laravel container build a controller you never registered?'),
        a: t(
          "Autowiring بالـ Reflection: بيقرا الـ constructor parameters، ولكل type-hinted class بيعمل resolve recursively. لو الـ type interface بيدور على binding. Scalars بتاخد defaults أو contextual primitives. الـ controller methods كمان بتتحقن بـ method injection (`Request`، FormRequests، route model binding).",
          'Autowiring via Reflection: it reads constructor parameters and recursively resolves each type-hinted class; interfaces require a binding; scalars use defaults or contextual primitives. Controller methods also get method injection (`Request`, FormRequests, route model binding).',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه الـ Singleton pattern (الـ `getInstance()`) بيعتبر مشكلة، وإيه الفرق بينه وبين singleton binding في container؟', 'Why is the classic Singleton pattern problematic, and how does a container singleton differ?'),
        a: t(
          "الـ `getInstance()` = global state، dependency مخفية، وصعب تبدله في الـ tests. الـ singleton binding في container معناه \"اعمل instance واحد واحقنه\" — الـ classes مش عارفة إنه singleton، بتستقبله في الـ constructor عادي، فتقدر تبدله بـ fake بسهولة.",
          '`getInstance()` is global state, a hidden dependency, and hard to replace in tests. A container singleton just means "create one instance and inject it" — consumers do not know it is shared; they receive it via the constructor, so it is easy to swap with a fake.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['php-oop-solid', 'php-oop-abstract-interfaces', 'php-oop-magic-methods', 'php-oop-namespaces-autoloading', 'laravel', 'testing'],
    realWorld: [
      t('Laravel و Symfony مبنيين بالكامل على DI containers؛ الـ service providers هي الـ composition root.', 'Laravel and Symfony are built entirely on DI containers; service providers are the composition root.'),
      t('PSR-11 (`ContainerInterface`) بيوحد الـ containers في PHP (PHP-DI، League Container).', 'PSR-11 (`ContainerInterface`) standardizes PHP containers (PHP-DI, League Container).'),
      t('في الـ tests بتبدل الـ payment gateway والـ mailer بـ fakes: `Mail::fake()` في Laravel هو container swap.', 'In tests you swap payment gateways and mailers for fakes: Laravel\'s `Mail::fake()` is a container swap.'),
    ],
  },
];

export default lessons;
