import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const features = t('مميزات اللغة', 'Language Features');
const design = t('التصميم', 'Design');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-oop-static-traits
  {
    id: 'php-oop-static-traits',
    title: t('الـ Static members والـ Traits', 'Static Members and Traits'),
    summary: t(
      'الـ properties والـ methods اللي بتاعة الـ class نفسها مش الـ object، الفرق بين `self` و `static` (late static binding)، والـ Traits كطريقة لإعادة استخدام الكود من غير وراثة.',
      'Properties and methods that belong to the class rather than an object, the difference between `self` and `static` (late static binding), and traits as a way to reuse code without inheritance.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: features,
    prerequisites: ['php-oop-abstract-interfaces'],
    objectives: [
      t('تعرّف وتستخدم static properties و methods و class constants', 'Define and use static properties, methods and class constants'),
      t('تفرق بين `self::` و `static::` وتفهم late static binding', 'Distinguish `self::` from `static::` and understand late static binding'),
      t('تكتب named constructors (static factories)', 'Write named constructors (static factories)'),
      t('تستخدم الـ Traits وتحل التعارض بـ `insteadof` و `as`', 'Use traits and resolve conflicts with `insteadof` and `as`'),
      t('تعرف إمتى الـ static والـ traits بيبقوا design smell', 'Recognize when static and traits become a design smell'),
    ],
    sections: [
      sec('static-basics', t('يعني إيه static؟', 'What does static mean?'), [
        p(
          "لحد دلوقتي كل property كانت بتاعة **object**: كل `new User()` عنده `$name` بتاعه. الـ `static` معناها إن الـ member ده بتاع **الـ class نفسها** — نسخة واحدة بس متشاركة، وبتوصلها من غير ما تعمل object خالص، بـ `ClassName::` أو `self::` من جوه.",
          'So far every property belonged to an **object**: each `new User()` has its own `$name`. `static` means the member belongs to **the class itself** — a single shared copy you reach without creating any object, via `ClassName::` or `self::` from inside.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final class Order
          {
              public const STATUS_PENDING = 'pending';
              private static int $created = 0;

              public function __construct(public readonly string $id)
              {
                  self::$created++;
              }

              public static function createdCount(): int
              {
                  return self::$created;
              }
          }

          new Order('A1');
          new Order('A2');
          echo Order::createdCount(), PHP_EOL;
          echo Order::STATUS_PENDING, PHP_EOL;
        `, {
          notes: [
            [6, 'الـ `const` دايما static ومش بتتغير، وبتوصلها بـ `Order::STATUS_PENDING`.', 'A `const` is always static and immutable, accessed as `Order::STATUS_PENDING`.'],
            [7, 'نسخة واحدة من `$created` لكل الـ objects.', 'A single `$created` shared by all objects.'],
            [11, '`self::$created` — لاحظ علامة الـ `$` بعد الـ `::` في الـ static properties.', '`self::$created` — note the `$` after `::` for static properties.'],
            [14, 'static method مافيهاش `$this` لأن مفيش object.', 'A static method has no `$this` because there is no object.'],
          ],
          output: `
            2
            pending
          `,
        }),
        table(
          ['', t('Instance member', 'Instance member'), t('Static member', 'Static member')],
          [t('بتاع مين', 'Belongs to'), t('كل object لوحده', 'Each object'), t('الـ class (نسخة واحدة)', 'The class (one copy)')],
          [t('الوصول من بره', 'Outside access'), '`$obj->name`, `$obj->run()`', '`Cls::$count`, `Cls::run()`'],
          [t('الوصول من جوه', 'Inside access'), '`$this->name`', '`self::$count`, `static::$count`'],
          [t('فيه `$this`؟', 'Has `$this`?'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('عمره', 'Lifetime'), t('لحد ما الـ object يتمسح', 'Until the object is freed'), t('طول الـ request', 'The whole request')],
        ),
        info(
          "خلي بالك: في PHP الـ static property بتعيش **طول الـ request بس**، لأن كل request بيبدأ من الصفر (shared-nothing). يعني counter static مش هيعد الزيارات بين الـ requests — ده شغل DB أو Redis. (الاستثناء: runtimes زي Swoole أو FrankenPHP worker mode، وهناك الـ static بيعيش بين الـ requests وده مصدر bugs.)",
          'Note: in PHP a static property lives **for one request only**, because every request starts from scratch (shared-nothing). A static counter will not count visits across requests — that is a DB or Redis job. (Exception: runtimes like Swoole or FrankenPHP worker mode, where statics survive between requests — a common source of bugs.)',
        ),
        version(
          "PHP 8.1+: `final public const` بتمنع الـ child classes تعمل override للـ constant. PHP 8.3+: typed class constants زي `public const string PREFIX = 'ord_';`. PHP 8.3+ كمان بيسمح `Order::{$name}` للـ dynamic constant fetch.",
          "PHP 8.1+: `final public const` prevents child classes from overriding a constant. PHP 8.3+: typed class constants such as `public const string PREFIX = 'ord_';`. PHP 8.3+ also allows dynamic constant fetch with `Order::{$name}`.",
        ),
      ]),
      sec('factories', t('Named constructors (static factories)', 'Named constructors (static factories)'), [
        p(
          "أشهر استخدام **صحي** للـ static methods هو الـ named constructor: بدل constructor واحد بـ parameters مربكة، بتعمل static methods بأسماء واضحة بترجع object جاهز. الـ constructor نفسه ممكن يبقى `private` عشان تجبر الناس يعدوا من الـ factories.",
          'The most **healthy** use of static methods is the named constructor: instead of one constructor with confusing parameters, you write clearly named static methods that return a ready object. The constructor itself can be `private` to force callers through the factories.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final class Money
          {
              private function __construct(
                  public readonly int $amount,      // in piasters
                  public readonly string $currency,
              ) {
                  if ($amount < 0) {
                      throw new InvalidArgumentException('Negative money');
                  }
              }

              public static function egp(float $pounds): self
              {
                  return new self((int) round($pounds * 100), 'EGP');
              }

              public static function fromMinor(int $minor, string $currency): self
              {
                  return new self($minor, strtoupper($currency));
              }

              public function add(self $other): self
              {
                  if ($other->currency !== $this->currency) {
                      throw new LogicException('Currency mismatch');
                  }
                  return new self($this->amount + $other->amount, $this->currency);
              }
          }

          $total = Money::egp(150.5)->add(Money::fromMinor(2550, 'egp'));
          echo $total->amount, ' ', $total->currency;
        `, {
          notes: [
            [6, 'constructor `private`: محدش يقدر يعمل `new Money(...)` من بره.', '`private` constructor: nobody can call `new Money(...)` from outside.'],
            [15, 'اسم الـ method بيقول المعنى: "اعملي فلوس بالجنيه".', 'The method name states intent: "make money in pounds".'],
            [17, '`new self(...)` جوه الـ class مسموح رغم إن الـ constructor private.', '`new self(...)` inside the class is allowed even though the constructor is private.'],
            [25, 'الـ immutable value object بيرجع object جديد بدل ما يعدّل نفسه.', 'The immutable value object returns a new instance instead of mutating itself.'],
          ],
          output: '17600 EGP',
        }),
        tip(
          "هتلاقي الـ pattern ده في كل حتة: `DateTimeImmutable::createFromFormat()`، `Carbon::now()`، `Uuid::uuid7()`، و `Request::create()` في Laravel.",
          'You will see this pattern everywhere: `DateTimeImmutable::createFromFormat()`, `Carbon::now()`, `Uuid::uuid7()`, and `Request::create()` in Laravel.',
        ),
      ]),
      sec('late-static-binding', t('self مقابل static: الـ Late Static Binding', 'self vs static: late static binding'), [
        p(
          "`self` بيتحدد **وقت كتابة الكود** — بيشاور على الـ class اللي الكود مكتوب فيها. `static` بيتحدد **وقت التشغيل** — بيشاور على الـ class اللي فعلا اتنادت. الفرق بيبان مع الوراثة: لو parent فيها factory بترجع `new self()`، الـ child هيرجعله object من الـ parent مش منه.",
          '`self` is resolved **at write time** — it refers to the class where the code is written. `static` is resolved **at runtime** — it refers to the class that was actually called. The difference shows up with inheritance: if a parent factory returns `new self()`, a child gets a parent instance instead of its own.',
        ),
        code('php', `
          <?php
          abstract class Model
          {
              public static function makeWithSelf(): static
              {
                  return new self();   // Error: cannot instantiate abstract class
              }

              public static function make(): static
              {
                  return new static();
              }

              public static function table(): string
              {
                  return strtolower(static::class) . 's';
              }
          }

          final class Product extends Model {}
          final class Category extends Model {}

          var_dump(Product::make() instanceof Product);
          echo Product::table(), PHP_EOL;
          echo Category::table(), PHP_EOL;
        `, {
          notes: [
            [6, '`self` هنا = `Model` دايما، حتى لو اتنادت من `Product::`.', '`self` here is always `Model`, even when called as `Product::`.'],
            [11, '`new static()` بيعمل object من الـ class اللي اتنادت فعلا.', '`new static()` instantiates the class that was actually called.'],
            [9, 'الـ return type `static` (PHP 8.0+) بيقول "هرجع نفس نوع الـ caller".', 'The `static` return type (PHP 8.0+) says "I return the caller\'s type".'],
            [16, '`static::class` بيدي اسم الـ class الحقيقية وقت التشغيل.', '`static::class` gives the real class name at runtime.'],
          ],
          output: `
            bool(true)
            products
            categorys
          `,
        }),
        diagram(`
          flowchart LR
            C["Product::make()"] --> M["Model::make() body"]
            M -->|"self resolves at compile time"| S["Model"]
            M -->|"static resolves at call time"| P["Product"]
        `, t('self ثابت، static بيتبع الـ caller', 'self is fixed, static follows the caller')),
        p(
          "ده بالظبط اللي بيخلي `User::create([...])` في Eloquent ترجع `User` و `Post::find(1)` ترجع `Post` رغم إن الـ methods مكتوبة مرة واحدة في `Model`. (والـ `categorys` في الـ output ده سبب إن Laravel عنده `Str::plural()`.)",
          'This is exactly what lets `User::create([...])` in Eloquent return a `User` and `Post::find(1)` return a `Post`, although those methods are written once in `Model`. (And `categorys` in the output is why Laravel has `Str::plural()`.)',
        ),
        mistake(
          "استخدام `self` في method هتتورث وهي المفروض ترجع نوع الـ child. القاعدة: في factories و fluent methods جوه class قابلة للوراثة استخدم `static`؛ في `final` classes الاتنين واحد.",
          'Using `self` in an inherited method that should return the child type. Rule: in factories and fluent methods of an extensible class use `static`; in `final` classes they are equivalent.',
        ),
      ]),
      sec('static-dangers', t('إمتى الـ static يبقى مشكلة؟', 'When static becomes a problem'), [
        p(
          "الـ static method اللي بتعمل side effects (DB، HTTP، file) أو الـ static property اللي بتشيل state هي **global state متنكرة**. أي حتة في الكود تقدر تنادي `Db::query()`، فمش بتعرف الـ class بتعتمد على إيه من الـ constructor، ومش بتقدر تبدلها بـ fake في الـ tests.",
          'A static method with side effects (DB, HTTP, files) or a static property holding state is **global state in disguise**. Any code can call `Db::query()`, so a class no longer declares its dependencies in its constructor, and tests cannot swap them for fakes.',
        ),
        code('php', `
          <?php
          // Hard to test: hidden dependency on a static
          final class InvoiceService
          {
              public function total(int $orderId): int
              {
                  $rows = Db::select('SELECT price, qty FROM items WHERE order_id = ?', [$orderId]);
                  return array_sum(array_map(fn($r) => $r['price'] * $r['qty'], $rows));
              }
          }

          // Testable: dependency is visible and replaceable
          final class InvoiceService2
          {
              public function __construct(private ItemRepository $items) {}

              public function total(int $orderId): int
              {
                  $sum = 0;
                  foreach ($this->items->forOrder($orderId) as $item) {
                      $sum += $item->price * $item->qty;
                  }
                  return $sum;
              }
          }
        `, {
          notes: [
            [7, 'الـ test لازم يقوم DB حقيقية عشان الـ method دي تشتغل.', 'A test needs a real DB for this method to run.'],
            [15, 'الـ dependency ظاهرة في الـ constructor — في الـ test تديله fake. ده موضوع [[php-oop-dependency-injection]].', 'The dependency is visible in the constructor — tests pass a fake. See [[php-oop-dependency-injection]].'],
          ],
        }),
        table(
          [t('استخدام', 'Use'), t('مقبول؟', 'OK?'), t('ليه', 'Why')],
          [t('Named constructors', 'Named constructors'), t('أيوه', 'Yes'), t('pure، بترجع object', 'Pure; returns an object')],
          [t('Pure helpers (`Str::slug`)', 'Pure helpers (`Str::slug`)'), t('أيوه', 'Yes'), t('مفيش state ولا I/O', 'No state, no I/O')],
          [t('Constants', 'Constants'), t('أيوه', 'Yes'), t('مش بتتغير', 'Immutable')],
          [t('Cache داخلي (memoization)', 'Internal memoization cache'), t('بحذر', 'With care'), t('يتسرب بين الـ tests وفي worker mode', 'Leaks between tests and in worker mode')],
          [t('DB / HTTP / Mail', 'DB / HTTP / mail'), t('لأ', 'No'), t('hidden dependency وصعب تعمله mock', 'Hidden dependency, hard to mock')],
        ),
        info(
          "الـ Facades في Laravel (`Cache::get()`) شكلها static بس هي فعلا بتنادي object من الـ service container عن طريق `__callStatic` — ودي حاجة هنشوفها في [[php-oop-magic-methods]]. وعشان كده Laravel يقدر يعمل `Cache::fake()`.",
          'Laravel facades (`Cache::get()`) look static but actually forward to an object in the service container via `__callStatic` — covered in [[php-oop-magic-methods]]. That is why Laravel can offer `Cache::fake()`.',
        ),
      ]),
      sec('traits', t('الـ Traits', 'Traits'), [
        p(
          "PHP فيها single inheritance: الـ class تورث من parent واحدة بس. طب لو عندك `Post` و `Product` و `Comment` كلهم محتاجين نفس الـ `slug` logic بس مالهمش parent مشترك منطقي؟ الـ **Trait** عبارة عن حتة كود (methods و properties) بتتـ\"نسخ\" جوه الـ class وقت الـ compile بـ `use`. فكّر فيها كـ copy-paste بيعمله الـ compiler.",
          'PHP has single inheritance: a class extends one parent only. What if `Post`, `Product` and `Comment` all need the same slug logic without a sensible shared parent? A **trait** is a chunk of code (methods and properties) that is "copied" into a class at compile time with `use`. Think of it as compiler-assisted copy-paste.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          trait HasSlug
          {
              private ?string $slug = null;

              abstract protected function slugSource(): string;

              public function slug(): string
              {
                  return $this->slug ??= self::slugify($this->slugSource());
              }

              private static function slugify(string $text): string
              {
                  $text = strtolower(trim($text));
                  return trim(preg_replace('/[^a-z0-9]+/', '-', $text), '-');
              }
          }

          trait Timestamps
          {
              public ?DateTimeImmutable $createdAt = null;

              public function touch(): void
              {
                  $this->createdAt ??= new DateTimeImmutable();
              }
          }

          final class Post
          {
              use HasSlug, Timestamps;

              public function __construct(public string $title) {}

              protected function slugSource(): string
              {
                  return $this->title;
              }
          }

          $post = new Post('Hello PHP Traits!');
          echo $post->slug();
        `, {
          notes: [
            [6, 'الـ trait ممكن يكون فيه properties، وكل class بتستخدمه بتاخد نسخة منها.', 'A trait may declare properties; each using class gets its own copy.'],
            [8, '`abstract` method: الـ trait بيفرض على الـ class إنها توفر الـ source.', 'An `abstract` method: the trait forces the class to provide the source.'],
            [12, '`self` جوه الـ trait بيشاور على الـ class اللي استخدمته (`Post`).', '`self` inside a trait refers to the using class (`Post`).'],
            [34, 'ممكن تستخدم أكتر من trait في نفس السطر.', 'You can use several traits on one line.'],
          ],
          output: 'hello-php-traits',
        }),
        h('تعارض الأسماء: insteadof و as', 'Name conflicts: insteadof and as'),
        code('php', `
          <?php
          trait Logger    { public function log(string $m): void { echo "[file] $m\\n"; } }
          trait Audit     { public function log(string $m): void { echo "[audit] $m\\n"; } }

          final class PaymentService
          {
              use Logger, Audit {
                  Audit::log insteadof Logger;
                  Logger::log as protected fileLog;
              }

              public function pay(): void
              {
                  $this->log('paid');
                  $this->fileLog('paid');
              }
          }

          (new PaymentService())->pay();
        `, {
          notes: [
            [8, 'لو method بنفس الاسم في trait-ين، لازم تختار واحد بـ `insteadof` وإلا fatal error.', 'With the same method in two traits you must pick one via `insteadof`, or get a fatal error.'],
            [9, '`as` بيدي alias للتانية، وممكن يغير الـ visibility كمان.', '`as` aliases the other one and can change its visibility too.'],
          ],
          output: `
            [audit] paid
            [file] paid
          `,
        }),
        p(
          "ترتيب الأولوية: method في الـ class نفسها **بتغلب** الـ trait، والـ trait بيغلب الـ method الموروثة من الـ parent. ومن PHP 8.2 تقدر تحط `const` جوه الـ trait.",
          'Precedence: a method defined in the class **overrides** the trait, and the trait overrides an inherited parent method. Since PHP 8.2 traits can also declare constants.',
        ),
        diagram(`
          flowchart TB
            A["Method in the class itself"] -->|"wins over"| B["Method from a trait"]
            B -->|"wins over"| C["Method inherited from parent"]
        `, t('ترتيب الأولوية', 'Precedence order')),
      ]),
      sec('when-traits', t('Traits ولا Inheritance ولا Composition؟', 'Traits vs inheritance vs composition'), [
        table(
          ['', t('Inheritance', 'Inheritance'), t('Trait', 'Trait'), t('Composition', 'Composition')],
          [t('العلاقة', 'Relationship'), t('is-a', 'is-a'), t('can-do (قدرة أفقية)', 'can-do (horizontal capability)'), t('has-a', 'has-a')],
          [t('العدد', 'How many'), t('parent واحد', 'One parent'), t('كتير', 'Many'), t('كتير', 'Many')],
          [t('Type؟', 'Is a type?'), t('أيوه (`instanceof`)', 'Yes (`instanceof`)'), t('لأ — مش type', 'No — not a type'), t('عن طريق interface', 'Via an interface')],
          [t('تبديل وقت التشغيل', 'Swap at runtime'), t('لأ', 'No'), t('لأ', 'No'), t('أيوه', 'Yes')],
          [t('الـ testing', 'Testing'), t('متوسط', 'Medium'), t('صعب تعزله', 'Hard to isolate'), t('أسهل حاجة', 'Easiest')],
        ),
        ul(
          ['استخدم trait لـ behavior صغير، **مالوش dependencies**، بيتكرر في classes مالهاش علاقة ببعض: `HasSlug`، `SoftDeletes`، `Notifiable`.', 'Use a trait for small behaviour **without dependencies** repeated across unrelated classes: `HasSlug`, `SoftDeletes`, `Notifiable`.'],
          ['لو الـ trait محتاج DB أو HTTP client، غالبا هو service مستخبي — اعمله class واعمله inject.', 'If a trait needs a DB or HTTP client, it is probably a hidden service — make it a class and inject it.'],
          ['ادمج trait مع interface: `class Post implements Sluggable { use HasSlug; }` عشان يبقى عندك type تعمل بيه type-hint.', 'Pair a trait with an interface: `class Post implements Sluggable { use HasSlug; }` so you have a type to hint against.'],
        ),
        mistake(
          "\"God traits\": trait فيه 30 method وبيعتمد على properties لازم تبقى موجودة في الـ class. ده inheritance متنكر وأسوأ منه، لأن الـ dependencies مش ظاهرة. لو الـ trait بيستخدم `$this->db` من غير ما يعرّفها، ده red flag.",
          '"God traits": a trait with 30 methods that relies on properties the class must happen to have. That is disguised inheritance and worse, because the dependencies are invisible. A trait using `$this->db` without declaring it is a red flag.',
        ),
        best(
          "الـ static للـ factories والـ pure helpers والـ constants بس. الـ traits صغيرة، مركزة، ومعاها interface. وأي حاجة فيها I/O تبقى object بيتعمله inject.",
          'Use static only for factories, pure helpers and constants. Keep traits small and focused, paired with an interface. Anything doing I/O should be an injected object.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في parent class، `return new self();` لما تتنادى كـ `Child::make()` بترجع إيه؟', 'In a parent class, what does `return new self();` return when called as `Child::make()`?'),
        options: [t('object من `Child`', 'A `Child` instance'), t('object من الـ parent', 'A parent instance'), t('Error دايما', 'Always an error'), 'null'],
        answer: 1,
        explanation: t('`self` بيتحدد وقت الكتابة = الـ class اللي فيها الكود. عشان ترجع `Child` استخدم `new static()`.', '`self` resolves to the class where the code lives. Use `new static()` to get a `Child`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي بيحصل لـ static property counter بين request وrequest في PHP-FPM العادي؟', 'What happens to a static counter between requests under standard PHP-FPM?'),
        options: [t('بيفضل يزيد', 'It keeps increasing'), t('بيرجع لقيمته الابتدائية كل request', 'It resets to its initial value each request'), t('بيتخزن في الـ session', 'It is stored in the session'), t('بيتشارك بين كل السيرفرات', 'It is shared across servers')],
        answer: 1,
        explanation: t('موديل الـ shared-nothing: كل request بيبدأ state جديدة.', 'Shared-nothing model: every request starts with fresh state.'),
        difficulty: 'beginner',
      },
      {
        q: t('لو الـ class والـ trait والـ parent فيهم method بنفس الاسم، مين بيكسب؟', 'If the class, a trait and the parent all define the same method, which wins?'),
        options: [t('الـ parent', 'The parent'), t('الـ trait', 'The trait'), t('الـ class نفسها', 'The class itself'), t('Fatal error', 'Fatal error')],
        answer: 2,
        explanation: t('class > trait > parent.', 'class > trait > parent.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحدة **مش** صح عن الـ traits؟', 'Which is **not** true about traits?'),
        options: [
          t('ممكن يكون فيها abstract methods', 'They may contain abstract methods'),
          t('ممكن تعمل `instanceof HasSlug`', 'You can check `instanceof HasSlug`'),
          t('ممكن يكون فيها properties', 'They may contain properties'),
          t('class واحدة تقدر تستخدم كذا trait', 'One class can use several traits'),
        ],
        answer: 1,
        explanation: t('الـ trait مش type. عشان كده بنقرنه بـ interface.', 'A trait is not a type, which is why we pair it with an interface.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Base repository بـ late static binding', 'A base model with late static binding'),
        difficulty: 'intermediate',
        requirements: [
          t('`abstract class Entity` فيها `static function fromArray(array $data): static`', '`abstract class Entity` with `static function fromArray(array $data): static`'),
          t('كل child بتعرّف `protected const FIELDS = [...]` وبس', 'Each child only defines `protected const FIELDS = [...]`'),
          t('`fromArray` بتاخد الـ fields المسموحة بس وبتحطها في public properties', '`fromArray` takes only the allowed fields and assigns them to public properties'),
          t('trait `Jsonable` فيه `toJson()` بيستخدم `get_object_vars`', 'A `Jsonable` trait with `toJson()` built on `get_object_vars`'),
        ],
        hints: [
          t('استخدم `static::FIELDS` مش `self::FIELDS`', 'Use `static::FIELDS`, not `self::FIELDS`'),
          t('`new static()` محتاج constructor مالوش parameters إجبارية', '`new static()` needs a constructor with no required parameters'),
        ],
        expected: t('`User::fromArray([...])->toJson()` يرجع JSON فيه الـ fields المسموحة بس.', '`User::fromArray([...])->toJson()` returns JSON with only the allowed fields.'),
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

trait Jsonable
{
    public function toJson(): string
    {
        return json_encode(get_object_vars($this), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }
}

abstract class Entity
{
    use Jsonable;

    protected const FIELDS = [];

    final public function __construct() {}

    public static function fromArray(array $data): static
    {
        $entity = new static();
        foreach (static::FIELDS as $field) {
            if (array_key_exists($field, $data)) {
                $entity->{$field} = $data[$field];
            }
        }
        return $entity;
    }
}

final class User extends Entity
{
    protected const FIELDS = ['name', 'email'];
    public ?string $name = null;
    public ?string $email = null;
}

echo User::fromArray(['name' => 'Mona', 'email' => 'm@x.io', 'is_admin' => true])->toJson();
// {"name":"Mona","email":"m@x.io"}`,
        },
        explanation: t(
          '`static::FIELDS` بيقرا الـ constant من الـ child الحقيقية، و `new static()` بيعمل object منها. الـ `final` constructor بيضمن إن `new static()` عمره ما يكسر لو child غيرت الـ signature. و `is_admin` اتجاهلت لأنها مش في الـ whitelist — ده نفس فكرة الـ mass assignment protection.',
          '`static::FIELDS` reads the constant from the actual child, and `new static()` instantiates it. The `final` constructor guarantees `new static()` never breaks because a child changed the signature. `is_admin` is ignored since it is not whitelisted — the same idea as mass-assignment protection.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه هو الـ late static binding وليه Eloquent محتاجه؟', 'What is late static binding and why does Eloquent need it?'),
        a: t(
          '`static::` بيتحدد وقت التشغيل للـ class اللي اتنادت فعلا، بعكس `self::` اللي بيتحدد للـ class اللي فيها الكود. Eloquent بيكتب `find()` و `create()` و `query()` مرة واحدة في `Model`، وبفضل `new static` و `static::class` الـ `User::find(1)` بترجع `User` وبتعرف الـ table بتاعتها.',
          '`static::` resolves at runtime to the class actually called, unlike `self::`, which resolves to the class containing the code. Eloquent writes `find()`, `create()` and `query()` once in `Model`; thanks to `new static` and `static::class`, `User::find(1)` returns a `User` and knows its table.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('الـ return type `static` بيفرق إزاي عن `self`؟', 'How does the `static` return type differ from `self`?')],
      },
      {
        q: t('إمتى تستخدم trait وإمتى تستخدم composition؟', 'When would you use a trait versus composition?'),
        a: t(
          'Trait لـ behavior صغير ومستقل مالوش dependencies خارجية وبيتكرر في classes مش مرتبطة (slug، timestamps). Composition (object بيتعمله inject) لأي حاجة فيها I/O أو state أو محتاجة تتبدل في الـ tests، لأن الـ trait بيتنسخ وقت الـ compile ومش بتقدر تعمله mock لوحده.',
          'A trait for small, self-contained behaviour with no external dependencies repeated across unrelated classes (slugs, timestamps). Composition (an injected object) for anything with I/O, state, or that must be swapped in tests, because a trait is copied in at compile time and cannot be mocked on its own.',
        ),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('إنك تقول إن الـ traits "multiple inheritance" — هي مش بتعمل type ولا is-a.', 'Calling traits "multiple inheritance" — they create neither a type nor an is-a relation.')],
      },
      {
        q: t('ليه الـ static methods اللي بتكلم DB بتصعّب الـ testing؟', 'Why do static methods that hit the DB make testing hard?'),
        a: t(
          'لأنها hidden dependency: الـ class مش بتعلن في الـ constructor إنها محتاجة DB، ومفيش طريقة تبدلها بـ fake من غير tricks. الحل تحولها لـ object وتعمله inject عن طريق interface.',
          'Because they are hidden dependencies: the class does not declare in its constructor that it needs a DB, and there is no clean way to swap in a fake. The fix is to make it an object injected via an interface.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['php-oop-classes-objects', 'php-oop-inheritance-polymorphism', 'php-oop-magic-methods', 'php-oop-dependency-injection', 'laravel'],
    realWorld: [
      t('Eloquent: `User::query()`، `Post::create()` كلها late static binding. والـ `SoftDeletes` و `HasFactory` و `Notifiable` traits.', 'Eloquent: `User::query()` and `Post::create()` all rely on late static binding; `SoftDeletes`, `HasFactory` and `Notifiable` are traits.'),
      t('PHPUnit: `TestCase` بيستخدم static factory methods زي `self::assertSame()`.', 'PHPUnit: `TestCase` exposes static assertion methods such as `self::assertSame()`.'),
      t('Value objects زي `Money::egp()` و `Uuid::uuid7()` بتستخدم named constructors.', 'Value objects like `Money::egp()` and `Uuid::uuid7()` use named constructors.'),
    ],
  },
];

export default lessons;
