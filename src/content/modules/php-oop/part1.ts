import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const basics = t('أساسيات الـ OOP', 'OOP Basics');
const pillars = t('أعمدة الـ OOP', 'OOP Pillars');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-oop-classes-objects
  {
    id: 'php-oop-classes-objects',
    title: t('الـ Classes والـ Objects والـ Constructors', 'Classes, Objects and Constructors'),
    summary: t(
      'يعني إيه class و object في PHP، الـ properties والـ methods و `$this`، الـ constructor promotion، الـ destructors، وإزاي الـ objects بتتنقل by handle.',
      'What classes and objects are in PHP: properties, methods and `$this`, constructor promotion, destructors, and how objects are passed by handle.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    group: basics,
    prerequisites: ['php'],
    objectives: [
      t('تفرق بين الـ class (القالب) والـ object (النسخة)', 'Distinguish a class (the blueprint) from an object (an instance)'),
      t('تكتب typed properties و methods وتستخدم `$this`', 'Write typed properties and methods and use `$this`'),
      t('تستخدم constructor property promotion (PHP 8.0+)', 'Use constructor property promotion (PHP 8.0+)'),
      t('تفهم إن الـ objects بتتنقل by handle، وإمتى تستخدم `clone`', 'Understand that objects are passed by handle, and when to use `clone`'),
      t('تعرف الـ destructor بيتنادى إمتى', 'Know when a destructor runs'),
    ],
    sections: [
      sec('why', t('ليه OOP أصلا؟', 'Why OOP at all?'), [
        p(
          "بص، في [[php]] كنا بنكتب functions بتاخد arrays وترجع arrays. ده شغال لحد ما المشروع يكبر: هتلاقي `$order['total']` متعدّل في 12 مكان، ومحدش عارف مين المسؤول إنه يفضل صح. الـ OOP بيقولك: **اربط الداتا بالـ behavior اللي بيحميها** في وحدة واحدة اسمها object.",
          'In [[php]] we wrote functions that take arrays and return arrays. That works until the project grows: you find `$order[\'total\']` modified in 12 places and nobody knows who is responsible for keeping it correct. OOP says: **bind the data to the behavior that protects it** in a single unit called an object.',
        ),
        p(
          "فكر في الـ class كأنها الـ \"استمارة\" اللي في البنك: بتحدد فيها خانات (properties) وقواعد (methods). كل عميل بيملا نسخة منها — دي الـ object. Laravel و Symfony وأي library على Packagist مبنيين كلهم على الفكرة دي.",
          'Think of a class as the bank form template: it defines fields (properties) and rules (methods). Every customer fills in a copy — that copy is an object. Laravel, Symfony and almost every library on Packagist are built on this idea.',
        ),
        table(
          ['', t('Procedural (arrays)', 'Procedural (arrays)'), 'OOP'],
          [t('الداتا', 'Data'), t('array مفتوح لأي حد يعدّله', 'An array anyone can modify'), t('properties محمية جوه الـ object', 'Properties protected inside the object')],
          [t('القواعد', 'Rules'), t('متفرقة في functions', 'Scattered across functions'), t('في methods جنب الداتا', 'In methods next to the data')],
          [t('الـ Types', 'Types'), t('`array` — مفيش شكل مضمون', '`array` — no guaranteed shape'), t('`Order` — الـ IDE والـ static analysis عارفين الشكل', '`Order` — the IDE and static analysis know the shape')],
          [t('الاستبدال', 'Substitution'), t('صعب', 'Hard'), t('interfaces و polymorphism', 'Interfaces and polymorphism')],
        ),
      ]),
      sec('first-class', t('أول class', 'A first class'), [
        code('php', `
          <?php
          declare(strict_types=1);

          class BankAccount
          {
              public string $owner;
              public int $balance = 0;      // in piasters, never float for money

              public function deposit(int $amount): void
              {
                  if ($amount <= 0) {
                      throw new InvalidArgumentException('Amount must be positive');
                  }
                  $this->balance += $amount;
              }

              public function describe(): string
              {
                  return "{$this->owner}: " . number_format($this->balance / 100, 2) . ' EGP';
              }
          }

          $acc = new BankAccount();
          $acc->owner = 'Mona';
          $acc->deposit(150_00);
          echo $acc->describe(), PHP_EOL;
          var_dump($acc instanceof BankAccount);
        `, {
          notes: [
            [4, 'اسم الـ class بـ PascalCase، وكل class في ملف لوحده (PSR-1/PSR-4).', 'Class names use PascalCase, one class per file (PSR-1/PSR-4).'],
            [6, 'typed property (PHP 7.4+): لو حطيت فيها حاجة غلط هيرمي `TypeError`.', 'A typed property (PHP 7.4+): assigning a wrong type throws `TypeError`.'],
            [7, 'الفلوس بالقروش كـ `int` — الـ float بيعمل rounding errors.', 'Money in piasters as `int` — floats cause rounding errors.'],
            [15, '`$this` هو الـ object الحالي اللي الـ method اتنادت عليه. والـ `->` للوصول للـ members.', '`$this` is the current object the method was called on; `->` accesses members.'],
            [20, 'الـ `{$this->owner}` interpolation جوه double quotes.', '`{$this->owner}` is interpolation inside double quotes.'],
            [24, '`new` بيعمل instance جديدة.', '`new` creates a fresh instance.'],
          ],
          output: `
            Mona: 150.00 EGP
            bool(true)
          `,
        }),
        warn(
          "typed property من غير default (زي `$owner` فوق) بتبقى **uninitialized** — مش `null`. لو قريتها قبل ما تديها قيمة: `Error: Typed property BankAccount::$owner must not be accessed before initialization`. عشان كده بنستخدم constructor.",
          'A typed property without a default (like `$owner` above) is **uninitialized** — not `null`. Reading it before assignment throws `Error: Typed property BankAccount::$owner must not be accessed before initialization`. That is why we use a constructor.',
        ),
      ]),
      sec('constructor', t('الـ Constructor والـ Promotion', 'The constructor and promotion'), [
        p(
          "الـ `__construct` بيتنادى أوتوماتيك مع `new`. وظيفته إنه يضمن إن الـ object يتولد **في حالة صحيحة** من أول لحظة — مفيش حساب بنك من غير صاحب.",
          '`__construct` runs automatically on `new`. Its job is to guarantee the object is born **in a valid state** — no bank account without an owner.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          // Classic style (before PHP 8.0)
          class ProductOld
          {
              private string $name;
              private int $price;

              public function __construct(string $name, int $price)
              {
                  $this->name = $name;
                  $this->price = $price;
              }
          }

          // Constructor property promotion (PHP 8.0+)
          class Product
          {
              public function __construct(
                  private string $name,
                  private int $price,
                  private array $tags = [],
              ) {
                  if ($price < 0) {
                      throw new InvalidArgumentException('Negative price');
                  }
              }

              public function name(): string { return $this->name; }
              public function price(): int { return $this->price; }
          }

          $p = new Product(name: 'Keyboard', price: 1200_00);
          echo $p->name(), ' ', $p->price(), PHP_EOL;
        `, {
          notes: [
            [5, 'الشكل القديم: تعلن الـ property، وتكررها في الـ parameters، وتكررها تالت مرة في الـ assignment.', 'The old style: declare the property, repeat it as a parameter, repeat it again in the assignment.'],
            ['21-23', 'الـ visibility قبل الـ parameter = property اتعلنت واتعملها assign أوتوماتيك.', 'A visibility modifier on a parameter declares the property and assigns it automatically.'],
            [23, 'الـ trailing comma مسموحة في الـ parameter lists (PHP 8.0+).', 'Trailing commas are allowed in parameter lists (PHP 8.0+).'],
            [25, 'الـ body لسه موجود للـ validation، وبيتنفذ **بعد** الـ assignment.', 'The body still exists for validation and runs **after** the promoted assignments.'],
            [34, 'named arguments (PHP 8.0+) بتخلي الاستدعاء مقروء.', 'Named arguments (PHP 8.0+) make the call readable.'],
          ],
          output: 'Keyboard 120000',
        }),
        version('PHP 8.0+: constructor property promotion و named arguments. PHP 8.1+: تقدر تستخدم `new` في الـ default values (`private Clock $clock = new SystemClock()`).', 'PHP 8.0+: constructor property promotion and named arguments. PHP 8.1+: `new` is allowed in default values (`private Clock $clock = new SystemClock()`).'),
        h('Static factory methods', 'Static factory methods'),
        p(
          "PHP مافيهاش constructor overloading. لو محتاج طرق مختلفة تبني بيها الـ object، استخدم **named constructors** (static methods بترجع `new static(...)`). هنشرح `static` بالتفصيل في [[php-oop-static-traits]].",
          'PHP has no constructor overloading. When you need several ways to build an object, use **named constructors** (static methods returning `new static(...)`). `static` is covered in detail in [[php-oop-static-traits]].',
        ),
        code('php', `
          <?php
          final class Money
          {
              private function __construct(private int $piasters) {}

              public static function fromPounds(float|string $pounds): self
              {
                  return new self((int) round(((float) $pounds) * 100));
              }

              public static function zero(): self
              {
                  return new self(0);
              }

              public function amount(): int { return $this->piasters; }
          }

          echo Money::fromPounds('19.99')->amount();
        `, {
          notes: [
            [4, 'constructor `private`: محدش برا يقدر يعمل `new Money(...)` — لازم يعدي على الـ factories.', 'A `private` constructor: nobody outside can call `new Money(...)` — they must use the factories.'],
            [6, '`self` كـ return type = نفس الـ class.', '`self` as a return type means the same class.'],
          ],
          output: '1999',
        }),
      ]),
      sec('handles', t('الـ Objects بتتنقل by handle', 'Objects are passed by handle'), [
        p(
          "دي أهم نقطة بتلخبط الناس جايين من الـ arrays: الـ **arrays** في PHP بتتنسخ (copy-on-write) لما تبعتها لـ function، لكن الـ **objects** لأ. المتغير شايل *handle* (زي رقم الكرسي في السينما)، فلو اتنين متغيرات شايلين نفس الـ handle، الاتنين بيشاوروا على نفس الـ object.",
          'This is the point that confuses people coming from arrays: **arrays** in PHP are copied (copy-on-write) when passed to a function, but **objects** are not. A variable holds a *handle* (like a seat number in a cinema), so two variables holding the same handle point at the same object.',
        ),
        code('php', `
          <?php
          class Counter { public int $n = 0; }

          function bump(Counter $c): void { $c->n++; }
          function bumpArray(array $a): void { $a['n']++; }

          $obj = new Counter();
          bump($obj);
          echo $obj->n, PHP_EOL;          // changed

          $arr = ['n' => 0];
          bumpArray($arr);
          echo $arr['n'], PHP_EOL;        // unchanged

          $a = new Counter();
          $b = $a;                        // same handle
          $c = clone $a;                  // new object, shallow copy
          $b->n = 5;
          echo $a->n, ' ', $c->n, PHP_EOL;
          var_dump($a === $b, $a === $c, $a == $c);
        `, {
          notes: [
            [8, 'الـ function استلمت نسخة من الـ handle — بس الـ handle بيشاور على نفس الـ object.', 'The function received a copy of the handle — but it points to the same object.'],
            [12, 'الـ array اتنسخ، فالتعديل جوه الـ function ماأثرش برا.', 'The array was copied, so the change inside did not leak out.'],
            [17, '`clone` بيعمل object جديد بنفس قيم الـ properties (shallow).', '`clone` creates a new object with the same property values (shallow).'],
            [20, '`===` على objects = نفس الـ instance. `==` = نفس الـ class ونفس القيم.', '`===` on objects means the same instance; `==` means same class and equal values.'],
          ],
          output: `
            1
            0
            5 0
            bool(true)
            bool(false)
            bool(false)
          `,
        }),
        diagram(`
          flowchart LR
            A["$a"] --> O1[("Counter #1, n=5")]
            B["$b"] --> O1
            C["$c"] --> O2[("Counter #2, n=0")]
        `, t('`$a` و `$b` نفس الـ handle؛ `$c` نسخة منفصلة', '`$a` and `$b` share a handle; `$c` is a separate copy')),
        mistake(
          "`clone` بيعمل **shallow copy**: لو الـ object جواه object تاني (مثلا `Order` جواه `DateTime`)، النسختين هيشاوروا على نفس الـ `DateTime`. الحل `__clone()` اللي بيعمل clone للـ nested objects — في [[php-oop-magic-methods]]. أو أحسن: استخدم `DateTimeImmutable`.",
          '`clone` is a **shallow copy**: if the object holds another object (say an `Order` holding a `DateTime`), both copies share that `DateTime`. The fix is `__clone()` cloning the nested objects — see [[php-oop-magic-methods]]. Better still: use `DateTimeImmutable`.',
        ),
      ]),
      sec('destructor', t('الـ Destructor ودورة حياة الـ object', 'Destructors and object lifetime'), [
        p(
          "PHP بتعد الـ references لكل object (reference counting). لما العدد يوصل صفر، الـ object بيتمسح فورا والـ `__destruct()` بيتنادى. وفي الآخر خالص، مع نهاية الـ request، كل حاجة بتتمسح. فيه كمان garbage collector للـ cycles (object A شايل B و B شايل A).",
          'PHP reference-counts every object. When the count hits zero the object is freed immediately and `__destruct()` runs. At the very end of the request everything is freed. A cycle collector also handles reference cycles (A holds B, B holds A).',
        ),
        code('php', `
          <?php
          class TempFile
          {
              private $handle;

              public function __construct(public readonly string $path)
              {
                  $this->handle = fopen($path, 'w');
                  echo "open {$path}\\n";
              }

              public function write(string $s): void { fwrite($this->handle, $s); }

              public function __destruct()
              {
                  fclose($this->handle);
                  unlink($this->path);
                  echo "cleaned {$this->path}\\n";
              }
          }

          function export(): void
          {
              $tmp = new TempFile('/tmp/report.csv');
              $tmp->write("id,total\\n");
              echo "exporting\\n";
          }   // $tmp goes out of scope here

          export();
          echo "done\\n";
        `, {
          notes: [
            [9, 'الـ `\\n` هنا newline حقيقي جوه double quotes.', '`\\n` here is a real newline inside double quotes.'],
            [14, 'الـ destructor مابياخدش parameters ومابيرجعش حاجة.', 'A destructor takes no parameters and returns nothing.'],
            [27, 'الـ refcount وصل صفر لما الـ function خلصت → الـ destructor اشتغل فورا.', 'The refcount reached zero when the function returned → the destructor ran immediately.'],
          ],
          output: `
            open /tmp/report.csv
            exporting
            cleaned /tmp/report.csv
            done
          `,
        }),
        tip(
          "الـ destructors مفيدة للـ cleanup (ملفات، locks)، بس ماتعتمدش عليها في business logic مهم: لو حصل fatal error أو `exit` في نص الـ request مش مضمون كل الـ destructors تشتغل بالترتيب اللي متخيله. الـ `try/finally` أوضح.",
          'Destructors are handy for cleanup (files, locks), but do not rely on them for important business logic: after a fatal error or `exit` mid-request, destructor ordering is not what you might assume. `try/finally` is clearer.',
        ),
      ]),
      sec('nullsafe', t('الـ Nullsafe operator والـ instanceof', 'The nullsafe operator and instanceof'), [
        code('php', `
          <?php
          class Address { public function __construct(public string $city) {} }
          class Customer { public function __construct(public ?Address $address = null) {} }

          $c1 = new Customer(new Address('Cairo'));
          $c2 = new Customer();

          echo $c1->address?->city ?? 'unknown', PHP_EOL;
          echo $c2->address?->city ?? 'unknown', PHP_EOL;

          $x = $c1->address;
          if ($x instanceof Address) {
              echo strtoupper($x->city), PHP_EOL;
          }
        `, {
          notes: [
            [8, '`?->` (PHP 8.0+): لو اللي قبله `null` السلسلة كلها بترجع `null` من غير error.', '`?->` (PHP 8.0+): if the left side is `null`, the whole chain short-circuits to `null` without an error.'],
            [12, '`instanceof` بيتأكد من الـ class أو أي parent/interface — وبيعمل type narrowing للـ static analyzers.', '`instanceof` checks the class or any parent/interface — and narrows the type for static analyzers.'],
          ],
          output: `
            Cairo
            unknown
            CAIRO
          `,
        }),
        best(
          "ابدأ كل ملف بـ `declare(strict_types=1);`، اعمل type لكل property و parameter و return، خلي الـ constructor يضمن object صحيح، واستخدم promotion عشان تقلل الـ boilerplate. الـ properties الـ `public` القابلة للتعديل استثناء مش القاعدة — هنشوف ليه في [[php-oop-encapsulation]].",
          'Start every file with `declare(strict_types=1);`, type every property, parameter and return, let the constructor guarantee a valid object, and use promotion to cut boilerplate. Mutable `public` properties are the exception, not the rule — see why in [[php-oop-encapsulation]].',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي هيطبع؟ `$a = new Counter(); $b = $a; $b->n = 3; echo $a->n;`', 'What prints? `$a = new Counter(); $b = $a; $b->n = 3; echo $a->n;`'),
        options: ['0', '3', t('Error', 'Error'), 'null'],
        answer: 1,
        explanation: t('`$b = $a` بينسخ الـ handle مش الـ object، فالاتنين نفس الـ instance.', '`$b = $a` copies the handle, not the object, so both are the same instance.'),
        difficulty: 'beginner',
      },
      {
        q: t('`public function __construct(private int $id) {}` بتعمل إيه؟', 'What does `public function __construct(private int $id) {}` do?'),
        options: [
          t('parameter بس', 'Only a parameter'),
          t('بتعلن private property اسمها `$id` وبتعملها assign', 'Declares a private `$id` property and assigns it'),
          t('syntax error', 'Syntax error'),
          t('static property', 'A static property'),
        ],
        answer: 1,
        explanation: t('ده constructor property promotion في PHP 8.0+.', 'That is constructor property promotion in PHP 8.0+.'),
        difficulty: 'beginner',
      },
      {
        q: t('typed property من غير default وماتعملهاش assign — قراءتها بترجع إيه؟', 'Reading a typed property with no default that was never assigned returns…'),
        options: ['null', t('string فاضي', 'An empty string'), t('Error: must not be accessed before initialization', 'Error: must not be accessed before initialization'), '0'],
        answer: 2,
        explanation: t('الـ typed properties بتبدأ uninitialized مش null.', 'Typed properties start uninitialized, not null.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`clone` بيعمل نوع copy إيه؟', 'What kind of copy does `clone` make?'),
        options: [t('Deep', 'Deep'), t('Shallow', 'Shallow'), t('مابينسخش', 'No copy'), t('بيعمل serialize', 'It serializes')],
        answer: 1,
        explanation: t('الـ nested objects بتفضل shared إلا لو عملتلهم clone في `__clone()`.', 'Nested objects stay shared unless you clone them in `__clone()`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Class لـ ShoppingCart', 'A ShoppingCart class'),
        difficulty: 'beginner',
        requirements: [
          t('`CartItem` بـ promoted properties: `sku` (string)، `unitPrice` (int قروش)، `qty` (int ≥ 1)', '`CartItem` with promoted properties: `sku` (string), `unitPrice` (int piasters), `qty` (int ≥ 1)'),
          t('`ShoppingCart` فيه `add(CartItem)`، `remove(string $sku)`، `total(): int`، `count(): int`', '`ShoppingCart` with `add(CartItem)`, `remove(string $sku)`, `total(): int`, `count(): int`'),
          t('إضافة نفس الـ sku تاني تزود الـ qty بدل ما تكرر السطر', 'Adding the same sku again increases qty instead of duplicating the line'),
        ],
        hints: [t('خزن الـ items في array مفتاحه الـ sku', 'Store items in an array keyed by sku')],
        expected: t('total = 2×350 + 1×25000 = 25700', 'total = 2×350 + 1×25000 = 25700'),
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

final class CartItem
{
    public function __construct(
        public readonly string $sku,
        public readonly int $unitPrice,
        private int $qty = 1,
    ) {
        if ($qty < 1 || $unitPrice < 0) {
            throw new InvalidArgumentException('Invalid item');
        }
    }

    public function qty(): int { return $this->qty; }
    public function increase(int $by): void { $this->qty += $by; }
    public function subtotal(): int { return $this->unitPrice * $this->qty; }
}

final class ShoppingCart
{
    /** @var array<string, CartItem> */
    private array $items = [];

    public function add(CartItem $item): void
    {
        if (isset($this->items[$item->sku])) {
            $this->items[$item->sku]->increase($item->qty());
            return;
        }
        $this->items[$item->sku] = $item;
    }

    public function remove(string $sku): void { unset($this->items[$sku]); }

    public function total(): int
    {
        return array_sum(array_map(fn(CartItem $i) => $i->subtotal(), $this->items));
    }

    public function count(): int { return count($this->items); }
}

$cart = new ShoppingCart();
$cart->add(new CartItem('MOU-01', 350));
$cart->add(new CartItem('MOU-01', 350));
$cart->add(new CartItem('LAP-15', 25000));
echo $cart->total(); // 25700`,
        },
        explanation: t(
          'الـ cart هو المسؤول الوحيد عن الـ items بتاعته — محدش برا يقدر يعدّل الـ array مباشرة لأنه `private`. والـ validation في constructor الـ `CartItem` بيضمن إن مفيش item بـ qty صفر يتولد أصلا.',
          'The cart is the sole owner of its items — nobody outside can touch the `private` array directly. Validation in the `CartItem` constructor guarantees an item with zero qty can never exist.',
        ),
      },
    ],
    interview: [
      {
        q: t('هل الـ objects في PHP بتتبعت by reference؟', 'Are objects in PHP passed by reference?'),
        a: t(
          'مش بالظبط. بتتبعت **by value**، بس القيمة نفسها *handle* (object identifier). عشان كده تعديل الـ properties جوه الـ function بيبان برا، لكن لو عملت `$obj = new X()` جوه الـ function ده مش هيغير المتغير اللي برا. الـ by-reference الحقيقي هو `&$obj`، وده نادرا ما تحتاجه.',
          'Not exactly. They are passed **by value**, but the value is a *handle* (object identifier). That is why modifying properties inside a function is visible outside, while reassigning `$obj = new X()` inside does not change the caller\'s variable. True by-reference is `&$obj`, rarely needed.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه الفرق بين `==` و `===` في الـ objects؟', 'What is the difference between `==` and `===` for objects?')],
      },
      {
        q: t('PHP مافيهاش constructor overloading. إزاي تدعم أكتر من طريقة لبناء object؟', 'PHP has no constructor overloading. How do you support several ways of building an object?'),
        a: t(
          'Named constructors: static factory methods زي `Money::fromPounds()` و `Money::zero()` و `User::fromArray()`، ومعاها private constructor لو عايز تجبر الكل يعدي عليهم. ممكن كمان optional parameters و named arguments للحالات البسيطة.',
          'Named constructors: static factory methods such as `Money::fromPounds()`, `Money::zero()`, `User::fromArray()`, optionally with a private constructor to force everyone through them. Optional parameters with named arguments cover simpler cases.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إمتى الـ `__destruct` بيتنادى؟', 'When is `__destruct` called?'),
        a: t(
          'لما الـ reference count بتاع الـ object يوصل صفر (آخر متغير راح من الـ scope أو اتعمله `unset`)، أو لما الـ cycle collector يلاقيه في cycle، أو في الـ shutdown بتاع الـ request. مش مضمون يشتغل بعد fatal error.',
          'When the object\'s reference count reaches zero (the last variable leaves scope or is `unset`), when the cycle collector finds it in a cycle, or at request shutdown. It is not guaranteed after a fatal error.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['php-oop-encapsulation', 'php-oop-static-traits', 'php-functions', 'typescript'],
    realWorld: [
      t('Laravel Eloquent models و DTOs كلها classes؛ والـ promoted constructors في كل service بيتعملها inject في Laravel 11+.', 'Laravel Eloquent models and DTOs are all classes; promoted constructors appear in every injected service in Laravel 11+.'),
      t('Carbon و `DateTimeImmutable` مثال على objects بتتنقل by handle — وده سبب إن `Carbon` المتغير (mutable) عمل bugs كتير.', 'Carbon and `DateTimeImmutable` illustrate handle semantics — which is why mutable `Carbon` caused many bugs.'),
    ],
  },

  // ─────────────────────────────────────────────── php-oop-encapsulation
  {
    id: 'php-oop-encapsulation',
    title: t('الـ Access Modifiers والـ Encapsulation والـ readonly', 'Access Modifiers, Encapsulation and readonly'),
    summary: t(
      'إزاي تحمي الـ state بتاع الـ object بـ `public`/`protected`/`private`، الـ readonly properties والـ classes، الـ immutable "withers"، والـ property hooks والـ asymmetric visibility في PHP 8.4.',
      'Protecting object state with `public`/`protected`/`private`, readonly properties and classes, immutable "withers", and PHP 8.4 property hooks and asymmetric visibility.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group: pillars,
    prerequisites: ['php-oop-classes-objects'],
    objectives: [
      t('تختار الـ visibility الصح لكل member', 'Pick the right visibility for each member'),
      t('تفهم الـ encapsulation كـ "حماية invariants" مش مجرد getters/setters', 'Understand encapsulation as "protecting invariants", not just getters/setters'),
      t('تستخدم `readonly` properties و classes وتبني immutable value objects', 'Use `readonly` properties and classes and build immutable value objects'),
      t('تعرف property hooks و asymmetric visibility في PHP 8.4', 'Know property hooks and asymmetric visibility in PHP 8.4'),
    ],
    sections: [
      sec('modifiers', t('الـ Access modifiers التلاتة', 'The three access modifiers'), [
        table(
          ['Modifier', t('مين يشوفه', 'Visible to'), t('استخدمه لـ', 'Use for')],
          ['`public`', t('أي حد', 'Everyone'), t('الـ API الرسمي للـ class', "The class's official API")],
          ['`protected`', t('الـ class نفسها والـ subclasses', 'The class and its subclasses'), t('extension points مقصودة للوراثة', 'Deliberate extension points for inheritance')],
          ['`private`', t('الـ class نفسها بس', 'Only the class itself'), t('كل تفاصيل التنفيذ — ده الـ default الصح', 'All implementation details — the right default')],
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          class Wallet
          {
              private int $balance = 0;
              protected array $history = [];

              public function topUp(int $amount): void
              {
                  $this->guardPositive($amount);
                  $this->balance += $amount;
                  $this->history[] = ['topup', $amount];
              }

              public function balance(): int
              {
                  return $this->balance;
              }

              private function guardPositive(int $amount): void
              {
                  if ($amount <= 0) {
                      throw new DomainException('Amount must be positive');
                  }
              }
          }

          $w = new Wallet();
          $w->topUp(500);
          echo $w->balance(), PHP_EOL;
          $w->balance = 1_000_000;
        `, {
          notes: [
            [6, 'محدش برا يقدر يغير الرصيد — لازم يعدي على `topUp`.', 'Nobody outside can change the balance — they must go through `topUp`.'],
            [7, 'الـ subclass (مثلا `LoyaltyWallet`) تقدر تقرا الـ history.', 'A subclass (say `LoyaltyWallet`) may read the history.'],
            [21, 'helper داخلي: لو غيرت اسمه بكرة مش هتكسر أي حد برا.', 'An internal helper: renaming it tomorrow breaks nobody outside.'],
            [32, 'محاولة الكتابة في private property من برا.', 'Attempting to write a private property from outside.'],
          ],
          output: `
            500
            PHP Fatal error:  Uncaught Error: Cannot access private property Wallet::$balance
          `,
        }),
        info(
          "الـ visibility في PHP على مستوى **الـ class** مش الـ object: method في `Wallet` تقدر تقرا `$other->balance` بتاع wallet تاني. ده مفيد في `equals()` و `compareTo()`.",
          'Visibility in PHP is **class-level**, not object-level: a method in `Wallet` may read `$other->balance` of another wallet. That is useful in `equals()` and `compareTo()`.',
        ),
      ]),
      sec('invariants', t('الـ Encapsulation = حماية الـ invariants', 'Encapsulation = protecting invariants'), [
        p(
          "غلطة شائعة: تعمل كل property `private` وبعدين تعمل لكل واحدة getter و setter. كده انت ماعملتش encapsulation — انت عملت public property بخطوات أكتر. الـ encapsulation الحقيقي إن الـ object **يرفض** أي حالة غلط. الـ invariant هو قاعدة لازم تفضل صح طول عمر الـ object: \"الرصيد عمره ما يبقى سالب\"، \"الأوردر المدفوع مايتعدلش\".",
          'A common mistake: make every property `private`, then add a getter and setter for each. That is not encapsulation — it is a public property with extra steps. Real encapsulation means the object **refuses** invalid states. An invariant is a rule that must hold for the object\'s whole life: "the balance is never negative", "a paid order cannot be edited".',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          enum OrderStatus: string { case Draft = 'draft'; case Paid = 'paid'; }

          final class Order
          {
              private OrderStatus $status = OrderStatus::Draft;
              /** @var array<string,int> sku => qty */
              private array $lines = [];

              public function addLine(string $sku, int $qty): void
              {
                  if ($this->status !== OrderStatus::Draft) {
                      throw new DomainException('Paid orders are locked');
                  }
                  if ($qty < 1) {
                      throw new DomainException('Qty must be >= 1');
                  }
                  $this->lines[$sku] = ($this->lines[$sku] ?? 0) + $qty;
              }

              public function markPaid(): void
              {
                  if ($this->lines === []) {
                      throw new DomainException('Cannot pay an empty order');
                  }
                  $this->status = OrderStatus::Paid;
              }

              public function lines(): array { return $this->lines; }
          }
        `, {
          notes: [
            [4, 'enum (PHP 8.1+) — هنشرحه بالتفصيل في [[php-oop-enums]].', 'An enum (PHP 8.1+) — covered in detail in [[php-oop-enums]].'],
            [12, 'مفيش `setLines()` — فيه **أفعال** من الـ domain: `addLine`، `markPaid`.', 'No `setLines()` — there are domain **verbs**: `addLine`, `markPaid`.'],
            [14, 'الـ invariant: الأوردر المدفوع مقفول.', 'The invariant: a paid order is locked.'],
            [31, 'الـ array بيرجع نسخة (copy-on-write) فمحدش يقدر يعدّل الـ lines الداخلية عن طريقه.', 'The array is returned as a copy (copy-on-write), so nobody can mutate the internal lines through it.'],
          ],
        }),
        mistake(
          "لو method بترجع **object** داخلي (مثلا `DateTime` أو collection object)، اللي برا يقدر يعدّله لأن الـ objects by handle. رجّع immutable object أو `clone`.",
          'If a method returns an internal **object** (a `DateTime` or a collection object), callers can mutate it, because objects travel by handle. Return an immutable object or a `clone`.',
        ),
        tip(
          "قاعدة \"Tell, don't ask\": بدل `if ($order->getStatus() === 'draft') $order->setTotal(...)`، قول للـ object يعمل الحاجة: `$order->addLine(...)` وهو يقرر.",
          'The "Tell, don\'t ask" rule: instead of `if ($order->getStatus() === \'draft\') $order->setTotal(...)`, tell the object what to do — `$order->addLine(...)` — and let it decide.',
        ),
      ]),
      sec('readonly', t('الـ readonly properties والـ classes', 'readonly properties and classes'), [
        p(
          "`readonly` (PHP 8.1+) معناها إن الـ property تتكتب **مرة واحدة بس** ومن جوه الـ class (عادة في الـ constructor). بعد كده أي كتابة بترمي `Error`. ده مثالي للـ value objects والـ DTOs. و PHP 8.2 جابت `readonly class` اللي بتخلي كل الـ properties readonly.",
          '`readonly` (PHP 8.1+) means a property is written **once only** and from inside the class (usually in the constructor). Any later write throws `Error`. Ideal for value objects and DTOs. PHP 8.2 added `readonly class`, which makes every property readonly.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final readonly class Email
          {
              public function __construct(public string $value)
              {
                  if (!filter_var($value, FILTER_VALIDATE_EMAIL)) {
                      throw new InvalidArgumentException("Invalid email: {$value}");
                  }
              }
          }

          final readonly class Money
          {
              public function __construct(public int $amount, public string $currency = 'EGP') {}

              public function add(Money $other): self
              {
                  if ($other->currency !== $this->currency) {
                      throw new LogicException('Currency mismatch');
                  }
                  return new self($this->amount + $other->amount, $this->currency);
              }

              public function withCurrency(string $currency): self
              {
                  return new self($this->amount, $currency);
              }
          }

          $a = new Money(100);
          $b = $a->add(new Money(50));
          echo $a->amount, ' ', $b->amount, PHP_EOL;
          $a->amount = 999;
        `, {
          notes: [
            [4, '`readonly class` (PHP 8.2+): كل الـ properties readonly ولازم تكون typed.', '`readonly class` (PHP 8.2+): every property is readonly and must be typed.'],
            [6, '`public` آمنة هنا لأنها readonly — تتقري بس.', '`public` is safe here because it is readonly — read-only access.'],
            [24, 'العمليات بترجع object **جديد** بدل ما تعدّل الحالي (immutability).', 'Operations return a **new** object instead of mutating the current one (immutability).'],
            [27, 'ده "wither": `withX()` بترجع نسخة بقيمة مختلفة.', 'This is a "wither": `withX()` returns a copy with one value changed.'],
            [35, 'الكتابة بعد الـ initialization بترمي Error.', 'Writing after initialization throws an Error.'],
          ],
          output: `
            100 150
            PHP Fatal error:  Uncaught Error: Cannot modify readonly property Money::$amount
          `,
        }),
        warn(
          "`readonly` سطحية (shallow): `public readonly array $items` مش هتقدر تعمل لها reassign، لكن لو property readonly شايلة **object** mutable، تقدر تعدّل جوه الـ object ده عادي.",
          '`readonly` is shallow: you cannot reassign `public readonly array $items`, but if a readonly property holds a mutable **object**, that object\'s internals can still change.',
        ),
        version(
          "PHP 8.1: readonly properties. PHP 8.2: readonly classes. PHP 8.3: تقدر تعدّل readonly properties جوه `__clone()` (عشان deep-clone). PHP 8.4: الـ readonly properties بقت `protected(set)` ضمنيا بدل `private(set)`.",
          'PHP 8.1: readonly properties. PHP 8.2: readonly classes. PHP 8.3: readonly properties may be reinitialized inside `__clone()` (for deep clones). PHP 8.4: readonly properties are implicitly `protected(set)` instead of `private(set)`.',
        ),
      ]),
      sec('php84', t('PHP 8.4: Property hooks و Asymmetric visibility', 'PHP 8.4: property hooks and asymmetric visibility'), [
        p(
          "قبل 8.4 كنت مضطر تعمل `private` property و getter عشان تمنع الكتابة من برا. دلوقتي فيه **asymmetric visibility**: visibility للقراءة غير visibility للكتابة. وفيه **property hooks**: logic بيتنفذ لما حد يقرا أو يكتب الـ property — زي getters/setters بس مدمجة في الـ property نفسها.",
          'Before 8.4 you needed a `private` property plus a getter to block outside writes. Now there is **asymmetric visibility**: one visibility for reading, another for writing. And **property hooks**: logic that runs when a property is read or written — getters/setters built into the property itself.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final class User
          {
              public private(set) int $loginCount = 0;

              public string $email {
                  set(string $value) {
                      $value = strtolower(trim($value));
                      if (!filter_var($value, FILTER_VALIDATE_EMAIL)) {
                          throw new InvalidArgumentException('Bad email');
                      }
                      $this->email = $value;
                  }
              }

              public string $displayName {
                  get => ucfirst(strstr($this->email, '@', true));
              }

              public function __construct(string $email) { $this->email = $email; }

              public function recordLogin(): void { $this->loginCount++; }
          }

          $u = new User('  Ahmed@Example.COM ');
          $u->recordLogin();
          echo $u->email, ' | ', $u->displayName, ' | ', $u->loginCount, PHP_EOL;
          $u->loginCount = 99;
        `, {
          notes: [
            [6, 'تقرا من أي مكان، تكتب من جوه الـ class بس.', 'Readable everywhere, writable only from inside the class.'],
            ['8-16', 'set hook: أي `$u->email = ...` بيعدي على الـ validation والـ normalization دي.', 'A set hook: every `$u->email = ...` goes through this validation and normalization.'],
            [19, 'virtual property: مالهاش storage، بتتحسب كل مرة من `get`.', 'A virtual property: no storage, computed on each read by `get`.'],
            [30, 'كتابة من برا على `private(set)`.', 'An outside write to a `private(set)` property.'],
          ],
          output: `
            ahmed@example.com | Ahmed | 1
            PHP Fatal error:  Uncaught Error: Cannot modify private(set) property User::$loginCount from global scope
          `,
        }),
        version(
          "Property hooks و asymmetric visibility محتاجين **PHP 8.4+**. لو الـ production لسه 8.2/8.3 استخدم private property + getter، أو readonly.",
          'Property hooks and asymmetric visibility require **PHP 8.4+**. If production is still on 8.2/8.3, use a private property with a getter, or readonly.',
        ),
      ]),
      sec('choose', t('تختار إيه إمتى؟', 'What to choose when'), [
        table(
          [t('الموقف', 'Situation'), t('الأداة', 'Tool')],
          [t('Value object (Money، Email، Coordinates)', 'Value object (Money, Email, Coordinates)'), '`final readonly class` + withers'],
          [t('DTO جاي من request أو رايح لـ response', 'DTO from a request or to a response'), '`readonly class` + promoted public properties'],
          [t('Entity ليها حالة بتتغير بقواعد (Order، Account)', 'Entity with rule-driven state changes (Order, Account)'), t('`private` state + domain methods', '`private` state + domain methods')],
          [t('قيمة الكل يقراها وانت بس تكتبها', 'Value everyone reads but only you write'), t('`public private(set)` (8.4) أو private + getter', '`public private(set)` (8.4) or private + getter')],
          [t('normalization/validation عند الكتابة', 'Normalize/validate on write'), t('set hook (8.4) أو method', 'A set hook (8.4) or a method')],
        ),
        best(
          "ابدأ بـ `private` لكل حاجة و `final` لكل class، ووسّع لما يبقى عندك سبب. اعمل الـ value objects immutable. واعتبر أي `public` member وعد (contract) قدام كل اللي بيستخدم الكود بتاعك — تغييره breaking change.",
          'Start with `private` for everything and `final` on every class, widening only with a reason. Make value objects immutable. Treat every `public` member as a contract with every caller — changing it is a breaking change.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`protected` method تقدر تتنادى من فين؟', 'Where can a `protected` method be called from?'),
        options: [t('أي مكان', 'Anywhere'), t('الـ class والـ subclasses', 'The class and its subclasses'), t('الـ class بس', 'The class only'), t('نفس الـ namespace', 'The same namespace')],
        answer: 1,
        explanation: t('PHP مافيهاش package/namespace visibility.', 'PHP has no package/namespace visibility.'),
        difficulty: 'beginner',
      },
      {
        q: t('`final readonly class Point { public function __construct(public array $tags) {} }` — ينفع `$p->tags[] = "x";`؟', '`final readonly class Point { public function __construct(public array $tags) {} }` — does `$p->tags[] = "x";` work?'),
        options: [t('أيوه', 'Yes'), t('لأ، Error: Cannot modify readonly property', 'No, Error: Cannot modify readonly property'), t('بيعمل نسخة', 'It makes a copy'), t('warning بس', 'Only a warning')],
        answer: 1,
        explanation: t('تعديل array readonly = كتابة في الـ property نفسها، فممنوع. (لكن object جوه readonly property ممكن يتعدل جواه.)', 'Modifying a readonly array is a write to the property itself, so it fails. (An object held by a readonly property can still be mutated internally.)'),
        difficulty: 'intermediate',
      },
      {
        q: t('`public private(set) int $count` معناها إيه؟', 'What does `public private(set) int $count` mean?'),
        options: [
          t('private تماما', 'Fully private'),
          t('يتقري من برا ويتكتب من جوه الـ class بس', 'Readable outside, writable only inside the class'),
          t('readonly', 'readonly'),
          t('static', 'static'),
        ],
        answer: 1,
        explanation: t('ده asymmetric visibility في PHP 8.4.', 'That is PHP 8.4 asymmetric visibility.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي ده encapsulation حقيقي؟', 'Which is real encapsulation?'),
        options: [
          t('`setBalance(int)` بتكتب أي رقم', '`setBalance(int)` writing any number'),
          t('`withdraw(int)` بترفض لو الرصيد هيبقى سالب', '`withdraw(int)` refusing if the balance would go negative'),
          t('public property', 'A public property'),
          t('getter لكل property', 'A getter for every property'),
        ],
        answer: 1,
        explanation: t('الـ object بيحمي الـ invariant بتاعه.', 'The object protects its own invariant.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Value object لـ DateRange', 'A DateRange value object'),
        difficulty: 'intermediate',
        requirements: [
          t('`final readonly class DateRange` فيها `start` و `end` من نوع `DateTimeImmutable`', '`final readonly class DateRange` with `start` and `end` of type `DateTimeImmutable`'),
          t('ترفض لو `end` قبل `start`', 'Reject when `end` is before `start`'),
          t('methods: `days(): int`، `contains(DateTimeImmutable)`، `overlaps(DateRange)`، `withEnd(DateTimeImmutable): self`', 'Methods: `days(): int`, `contains(DateTimeImmutable)`, `overlaps(DateRange)`, `withEnd(DateTimeImmutable): self`'),
        ],
        hints: [t('اتنين ranges بيتقاطعوا لو `a.start <= b.end && b.start <= a.end`', 'Two ranges overlap when `a.start <= b.end && b.start <= a.end`')],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

final readonly class DateRange
{
    public function __construct(
        public DateTimeImmutable $start,
        public DateTimeImmutable $end,
    ) {
        if ($end < $start) {
            throw new InvalidArgumentException('End must not be before start');
        }
    }

    public function days(): int
    {
        return (int) $this->start->diff($this->end)->days;
    }

    public function contains(DateTimeImmutable $d): bool
    {
        return $d >= $this->start && $d <= $this->end;
    }

    public function overlaps(DateRange $o): bool
    {
        return $this->start <= $o->end && $o->start <= $this->end;
    }

    public function withEnd(DateTimeImmutable $end): self
    {
        return new self($this->start, $end);
    }
}

$stay = new DateRange(new DateTimeImmutable('2026-07-01'), new DateTimeImmutable('2026-07-05'));
$other = new DateRange(new DateTimeImmutable('2026-07-04'), new DateTimeImmutable('2026-07-08'));
var_dump($stay->days(), $stay->overlaps($other)); // int(4) bool(true)`,
        },
        explanation: t(
          'لأن `DateTimeImmutable` نفسها immutable، الـ readonly هنا بقت deep فعليا. والـ `withEnd` بيعدي على الـ constructor تاني فالـ validation مضمونة حتى للنسخ الجديدة.',
          'Because `DateTimeImmutable` is itself immutable, readonly here is effectively deep. `withEnd` goes through the constructor again, so validation also holds for derived copies.',
        ),
      },
    ],
    interview: [
      {
        q: t('هل الـ getters والـ setters لكل property تعتبر encapsulation؟', 'Are getters and setters for every property encapsulation?'),
        a: t(
          'لأ في الغالب. الـ encapsulation معناه إخفاء التمثيل الداخلي وحماية الـ invariants. setter بيقبل أي قيمة بيكشف الـ state زي public property بالظبط. الأحسن methods بأسماء من الـ domain (`withdraw`، `markPaid`) بتتحقق من القواعد، و value objects immutable.',
          'Usually not. Encapsulation means hiding internal representation and protecting invariants. A setter that accepts any value exposes state exactly like a public property. Prefer domain-named methods (`withdraw`, `markPaid`) that enforce rules, plus immutable value objects.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى الـ public property تبقى مقبولة؟', 'When is a public property acceptable?')],
      },
      {
        q: t('إيه الفرق بين `readonly` و `const` و `private(set)`؟', 'What is the difference between `readonly`, `const` and `private(set)`?'),
        a: t(
          '`const` قيمة ثابتة على مستوى الـ class معروفة وقت الـ compile. `readonly` property قيمتها per-object وبتتكتب مرة واحدة (عادة في الـ constructor). `private(set)` (8.4) بتسمح للـ class تكتب أي عدد مرات بس بتمنع الكتابة من برا.',
          '`const` is a class-level value known at compile time. A `readonly` property is per-object and written exactly once (usually in the constructor). `private(set)` (8.4) lets the class write any number of times but blocks outside writes.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['php-oop-classes-objects', 'php-oop-inheritance-polymorphism', 'php-oop-enums', 'se-principles'],
    realWorld: [
      t('Laravel 11+ Data objects و `spatie/laravel-data` بيستخدموا readonly promoted properties للـ DTOs.', 'Laravel 11+ data objects and `spatie/laravel-data` use readonly promoted properties for DTOs.'),
      t('مكتبة `brick/money` كلها immutable value objects بنفس فكرة `Money` هنا.', 'The `brick/money` library is built entirely from immutable value objects like the `Money` here.'),
    ],
  },

  // ─────────────────────────────────────────────── php-oop-inheritance-polymorphism
  {
    id: 'php-oop-inheritance-polymorphism',
    title: t('الـ Inheritance والـ Polymorphism', 'Inheritance and Polymorphism'),
    summary: t(
      'إزاي class ترث من class تانية بـ `extends`، الـ overriding و `parent::` و `final` و `#[\\Override]`، قواعد الـ type variance، والـ polymorphism اللي بيخلي كود واحد يشتغل مع أنواع كتير.',
      'How a class extends another with `extends`, overriding, `parent::`, `final` and `#[\\Override]`, type-variance rules, and polymorphism that lets one piece of code work with many types.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: pillars,
    prerequisites: ['php-oop-encapsulation'],
    objectives: [
      t('تستخدم `extends` و `parent::__construct` و method overriding صح', 'Use `extends`, `parent::__construct` and method overriding correctly'),
      t('تفهم `final` و `#[\\Override]` وليه مهمين', 'Understand `final` and `#[\\Override]` and why they matter'),
      t('تفهم الـ covariance والـ contravariance في الـ signatures', 'Understand covariance and contravariance in signatures'),
      t('تكتب كود polymorphic بيعتمد على الـ abstraction مش على `if/instanceof`', 'Write polymorphic code that depends on abstractions rather than `if/instanceof` chains'),
      t('تعرف إمتى الـ composition أحسن من الـ inheritance', 'Know when composition beats inheritance'),
    ],
    sections: [
      sec('extends', t('الـ extends والـ parent', 'extends and parent'), [
        p(
          "الـ inheritance علاقة **\"is-a\"**: `SavingsAccount` *هو* `Account`. الـ child بيورث كل الـ `public` والـ `protected` members، ويقدر يضيف members جديدة أو يعمل **override** لـ methods موجودة. PHP بتدعم single inheritance بس (class واحدة تورث من parent واحد)، والـ traits بتسد جزء من الفجوة دي.",
          'Inheritance is an **"is-a"** relationship: a `SavingsAccount` *is an* `Account`. The child inherits every `public` and `protected` member, may add new members, and may **override** existing methods. PHP supports single inheritance only (one parent per class); traits fill part of that gap.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          class Account
          {
              public function __construct(
                  protected string $owner,
                  protected int $balance = 0,
              ) {}

              public function withdraw(int $amount): void
              {
                  if ($amount > $this->balance) {
                      throw new DomainException('Insufficient funds');
                  }
                  $this->balance -= $amount;
              }

              public function balance(): int { return $this->balance; }
          }

          class SavingsAccount extends Account
          {
              public function __construct(
                  string $owner,
                  int $balance,
                  private float $rate,
              ) {
                  parent::__construct($owner, $balance);
              }

              public function addInterest(): void
              {
                  $this->balance += (int) round($this->balance * $this->rate);
              }

              #[\\Override]
              public function withdraw(int $amount): void
              {
                  if ($amount > 5_000_00) {
                      throw new DomainException('Savings limit: 5000 EGP per withdrawal');
                  }
                  parent::withdraw($amount);
              }
          }

          $s = new SavingsAccount('Omar', 10_000_00, 0.02);
          $s->addInterest();
          $s->withdraw(1_000_00);
          echo $s->balance(), PHP_EOL;
          var_dump($s instanceof Account);
        `, {
          notes: [
            [7, '`protected` عشان الـ child يقدر يوصلها — ده قرار design مقصود.', '`protected` so the child can reach it — a deliberate design decision.'],
            [22, '`extends` = بيورث كل حاجة مش private.', '`extends` inherits everything that is not private.'],
            [29, 'الـ parent constructor **مابيتناداش أوتوماتيك** لو الـ child عنده constructor — لازم تناديه بنفسك.', 'The parent constructor is **not called automatically** when the child defines one — call it yourself.'],
            [37, '`#[\\Override]` (PHP 8.3+): لو الـ parent مافيهوش method بالاسم ده (typo أو اتمسحت)، PHP ترمي error.', '`#[\\Override]` (PHP 8.3+): if the parent has no such method (typo or removed), PHP raises an error.'],
            [43, 'بنضيف قاعدة وبعدين نرجع للـ behavior الأصلي بـ `parent::`.', 'We add a rule, then delegate to the original behavior via `parent::`.'],
          ],
          output: `
            920000
            bool(true)
          `,
        }),
        diagram(`
          classDiagram
            class Account {
              #string owner
              #int balance
              +withdraw(int amount) void
              +balance() int
            }
            class SavingsAccount {
              -float rate
              +addInterest() void
              +withdraw(int amount) void
            }
            Account <|-- SavingsAccount
        `, t('SavingsAccount بيورث من Account ويعمل override لـ withdraw', 'SavingsAccount extends Account and overrides withdraw')),
      ]),
      sec('final', t('الـ final ومنع الوراثة', 'final and preventing inheritance'), [
        p(
          "`final class` مايتورثش منها، و `final public function` مايتعملهاش override. ليه تمنع؟ لأن كل class قابلة للوراثة هي API إضافي لازم تحافظ عليه: أي حد عمل `extends` واعتمد على `protected` method هيتكسر لو غيرتها. معظم الـ libraries الحديثة بتخلي الـ classes `final` افتراضيا وتفتح extension عن طريق interfaces.",
          '`final class` cannot be extended and `final public function` cannot be overridden. Why forbid it? Every extensible class is extra API you must keep stable: anyone who extended it and relied on a `protected` method breaks when you change it. Most modern libraries make classes `final` by default and offer extension through interfaces.',
        ),
        code('php', `
          <?php
          class PaymentGateway
          {
              final public function charge(int $amount): string
              {
                  $this->validate($amount);
                  $id = $this->send($amount);
                  $this->log($id);
                  return $id;
              }

              protected function validate(int $amount): void
              {
                  if ($amount <= 0) throw new DomainException('Invalid amount');
              }

              protected function send(int $amount): string { return 'tx_' . bin2hex(random_bytes(4)); }
              private function log(string $id): void { error_log("charged {$id}"); }
          }

          final class FawryGateway extends PaymentGateway
          {
              protected function send(int $amount): string { return 'fawry_' . $amount; }
          }
        `, {
          notes: [
            [4, '`charge` final: الترتيب (validate → send → log) ثابت ومحدش يقدر يتخطى الـ validation. ده الـ Template Method pattern.', '`charge` is final: the sequence (validate → send → log) is fixed and nobody can skip validation. This is the Template Method pattern.'],
            [21, 'الـ subclass بتغير خطوة واحدة بس (`send`).', 'The subclass changes exactly one step (`send`).'],
          ],
        }),
      ]),
      sec('variance', t('قواعد الـ signature: LSP والـ variance', 'Signature rules: LSP and variance'), [
        p(
          "لما تعمل override، الـ child لازم يفضل **قابل للاستبدال** مكان الـ parent (Liskov Substitution Principle). PHP بتفرض جزء من ده على مستوى الـ types:",
          'When overriding, the child must stay **substitutable** for the parent (the Liskov Substitution Principle). PHP enforces part of that at the type level:',
        ),
        ul(
          ['**Return types covariant**: الـ child ممكن يرجع type أضيق (`Animal` → `Dog`).', '**Return types are covariant**: the child may return a narrower type (`Animal` → `Dog`).'],
          ['**Parameter types contravariant**: الـ child ممكن يقبل type أوسع (`Dog` → `Animal`)، بس مش أضيق.', '**Parameter types are contravariant**: the child may accept a wider type (`Dog` → `Animal`), never a narrower one.'],
          ['الـ visibility ممكن تتوسع (protected → public) بس ماتضيقش.', 'Visibility may widen (protected → public) but never narrow.'],
          ['ممكن تضيف parameters جديدة لو ليها default value.', 'You may add new parameters only if they have default values.'],
        ),
        code('php', `
          <?php
          interface Shape {}
          final class Circle implements Shape {}

          class ShapeFactory
          {
              public function make(string $kind): Shape { return new Circle(); }
          }

          class CircleFactory extends ShapeFactory
          {
              public function make(string|int $kind, array $opts = []): Circle
              {
                  return new Circle();
              }
          }

          class BrokenFactory extends ShapeFactory
          {
              public function make(int $kind): Shape { return new Circle(); }
          }
        `, {
          notes: [
            [12, 'مسموح: parameter أوسع (`string|int`)، parameter جديد بـ default، و return أضيق (`Circle`).', 'Allowed: a wider parameter (`string|int`), a new defaulted parameter, and a narrower return (`Circle`).'],
            [20, 'ممنوع: `int` أضيق من `string` (مش أوسع) → Fatal error وقت تحميل الـ class.', 'Forbidden: `int` is not wider than `string` → fatal error when the class is loaded.'],
          ],
          output: 'PHP Fatal error:  Declaration of BrokenFactory::make(int $kind): Shape must be compatible with ShapeFactory::make(string $kind): Shape',
        }),
        warn(
          "الـ type system مابيمسكش كل مخالفات LSP. مثال كلاسيكي: `Square extends Rectangle` و `setWidth()` بيغير الـ height كمان — الـ signatures سليمة بس أي كود متوقع rectangle هيتكسر. فكر في الـ **behavior** مش الـ types بس.",
          'The type system does not catch every LSP violation. Classic case: `Square extends Rectangle` whose `setWidth()` also changes the height — signatures are fine, but any code expecting a rectangle breaks. Think about **behavior**, not just types.',
        ),
      ]),
      sec('polymorphism', t('الـ Polymorphism', 'Polymorphism'), [
        p(
          "Polymorphism يعني \"أشكال كتير\": نفس الـ call (`$notifier->send()`) بيعمل حاجات مختلفة حسب نوع الـ object الحقيقي وقت التشغيل (dynamic dispatch). الكود اللي بينادي مش محتاج يعرف النوع — وده اللي بيخليك تضيف نوع جديد من غير ما تلمس الكود القديم (Open/Closed).",
          'Polymorphism means "many forms": the same call (`$notifier->send()`) does different things depending on the object\'s real type at runtime (dynamic dispatch). The caller does not need to know the type — which lets you add a new type without touching old code (Open/Closed).',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          // Without polymorphism: every new channel edits this function
          function notifyOld(string $channel, string $to, string $msg): void
          {
              if ($channel === 'sms') { /* call SMS API */ }
              elseif ($channel === 'email') { /* send mail */ }
              elseif ($channel === 'whatsapp') { /* ... */ }
          }

          // With polymorphism
          abstract class Notifier
          {
              abstract public function send(string $to, string $msg): void;

              public function sendMany(array $recipients, string $msg): int
              {
                  foreach ($recipients as $r) {
                      $this->send($r, $msg);
                  }
                  return count($recipients);
              }
          }

          final class SmsNotifier extends Notifier
          {
              public function send(string $to, string $msg): void { echo "SMS to {$to}: {$msg}\\n"; }
          }

          final class EmailNotifier extends Notifier
          {
              public function send(string $to, string $msg): void { echo "Email to {$to}: {$msg}\\n"; }
          }

          /** @param Notifier[] $channels */
          function broadcast(array $channels, string $msg): void
          {
              foreach ($channels as $ch) {
                  $ch->sendMany(['user-1'], $msg);
              }
          }

          broadcast([new SmsNotifier(), new EmailNotifier()], 'Your order shipped');
        `, {
          notes: [
            [7, 'كل channel جديد = تعديل هنا + خطر تكسر الباقي.', 'Every new channel = an edit here + risk of breaking the others.'],
            [15, 'abstract method: كل subclass لازم تنفذها (تفاصيل في [[php-oop-abstract-interfaces]]).', 'An abstract method: every subclass must implement it (details in [[php-oop-abstract-interfaces]]).'],
            [20, '`$this->send` بيروح للـ implementation بتاعة الـ object الحقيقي.', '`$this->send` dispatches to the real object\'s implementation.'],
            [41, '`broadcast` مايعرفش ولا يهمه النوع — WhatsApp بكرة = class جديدة بس.', '`broadcast` neither knows nor cares about the type — WhatsApp tomorrow is just a new class.'],
          ],
          output: `
            SMS to user-1: Your order shipped
            Email to user-1: Your order shipped
          `,
        }),
        tip(
          "لو لقيت نفسك بتكتب `if ($x instanceof A) ... elseif ($x instanceof B)` كتير، غالبا ده مكان polymorphism: انقل الـ behavior جوه الـ classes نفسها.",
          'If you keep writing `if ($x instanceof A) ... elseif ($x instanceof B)`, that is usually a spot for polymorphism: move the behavior into the classes themselves.',
        ),
      ]),
      sec('composition', t('Composition over inheritance', 'Composition over inheritance'), [
        p(
          "الـ inheritance أقوى ربط (coupling) ممكن بين classes: الـ child بيعتمد على تفاصيل الـ parent الداخلية. السلاسل العميقة (`A → B → C → D`) بتبقى هشة جدا (fragile base class). الـ composition (\"has-a\") غالبا أحسن: الـ object **عنده** dependency بيكلمها عن طريق interface.",
          'Inheritance is the strongest coupling between classes: the child depends on the parent\'s internals. Deep chains (`A → B → C → D`) become very fragile (the fragile base class problem). Composition ("has-a") is usually better: the object **has** a dependency it talks to through an interface.',
        ),
        code('php', `
          <?php
          // Inheritance for reuse (fragile)
          class CachedUserRepository extends MysqlUserRepository { /* overrides find() */ }

          // Composition (flexible): wraps ANY repository
          final class CachedUserRepository2 implements UserRepository
          {
              public function __construct(
                  private UserRepository $inner,
                  private CacheInterface $cache,
              ) {}

              public function find(int $id): ?User
              {
                  return $this->cache->remember("user:{$id}", 300, fn() => $this->inner->find($id));
              }
          }
        `, {
          notes: [
            [3, 'مربوط بـ MySQL للأبد — مش هتقدر تعمل cache لـ Postgres repository.', 'Tied to MySQL forever — you cannot cache a Postgres repository.'],
            [8, 'بياخد أي `UserRepository` — ده Decorator pattern.', 'Accepts any `UserRepository` — this is the Decorator pattern.'],
          ],
        }),
        table(
          ['', 'Inheritance', 'Composition'],
          [t('العلاقة', 'Relationship'), 'is-a', 'has-a'],
          [t('الربط', 'Coupling'), t('عالي — بتعتمد على الداخل', 'High — depends on internals'), t('قليل — عن طريق interface', 'Low — through an interface')],
          [t('التغيير وقت التشغيل', 'Change at runtime'), t('لأ', 'No'), t('أيوه (حط implementation تانية)', 'Yes (inject another implementation)')],
          [t('استخدمه لما', 'Use when'), t('علاقة is-a حقيقية وقليلة العمق', 'A true, shallow is-a relationship'), t('عايز تعيد استخدام behavior', 'You want to reuse behavior')],
        ),
        best(
          "خلي الـ hierarchies ضحلة (مستوى أو اتنين)، الـ classes `final` إلا لو مصممة للوراثة، استخدم `#[\\Override]` على كل override، وفضّل الـ composition + interfaces لإعادة الاستخدام.",
          'Keep hierarchies shallow (one or two levels), make classes `final` unless designed for extension, mark every override with `#[\\Override]`, and prefer composition plus interfaces for reuse.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('لو الـ child عنده `__construct`، الـ parent constructor بيتنادى إمتى؟', 'If the child defines `__construct`, when does the parent constructor run?'),
        options: [t('أوتوماتيك قبل الـ child', 'Automatically before the child'), t('أوتوماتيك بعد الـ child', 'Automatically after the child'), t('بس لو ناديت `parent::__construct()`', 'Only if you call `parent::__construct()`'), t('أبدا', 'Never')],
        answer: 2,
        explanation: t('PHP مابتناديش الـ parent constructor ضمنيا.', 'PHP never calls the parent constructor implicitly.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي override مسموح لـ `function find(int $id): ?User`؟', 'Which override of `function find(int $id): ?User` is allowed?'),
        options: [
          '`function find(int $id): User`',
          '`function find(string $id): ?User`',
          '`function find(int $id, bool $x): ?User`',
          '`protected function find(int $id): ?User`',
        ],
        answer: 0,
        explanation: t('الـ return type بقى أضيق (covariant) — مسموح. الباقي يضيق الـ parameter أو يضيف required parameter أو يضيق الـ visibility.', 'Narrowing the return type (covariance) is allowed. The others narrow the parameter, add a required parameter, or narrow visibility.'),
        difficulty: 'advanced',
      },
      {
        q: t('`#[\\Override]` بيعمل إيه؟', 'What does `#[\\Override]` do?'),
        options: [
          t('بيخلي الـ method final', 'Makes the method final'),
          t('error لو مفيش method في الـ parent بنفس الاسم', 'Errors if no parent method has that name'),
          t('بينادي الـ parent أوتوماتيك', 'Calls the parent automatically'),
          t('documentation بس', 'Documentation only'),
        ],
        answer: 1,
        explanation: t('PHP 8.3+ بتتحقق منه وقت تحميل الـ class.', 'PHP 8.3+ checks it when the class is loaded.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه أفضل علامة إنك محتاج polymorphism؟', 'What is the best sign you need polymorphism?'),
        options: [
          t('classes كتير', 'Many classes'),
          t('سلسلة `if/elseif` على النوع بتكبر مع كل feature', 'A type-based `if/elseif` chain that grows with every feature'),
          t('static methods', 'Static methods'),
          t('arrays كبيرة', 'Large arrays'),
        ],
        answer: 1,
        explanation: t('انقل كل فرع لـ class بتنفذ نفس الـ interface.', 'Move each branch into a class implementing the same interface.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('حساب الشحن بالـ polymorphism', 'Shipping cost with polymorphism'),
        difficulty: 'intermediate',
        requirements: [
          t('abstract class `ShippingMethod` فيها `abstract cost(int $weightGrams): int` و `final quote()` بترجع string منسقة', 'An abstract `ShippingMethod` with `abstract cost(int $weightGrams): int` and a `final quote()` returning a formatted string'),
          t('3 implementations: `Standard` (30 جنيه + 5 لكل كيلو)، `Express` (ضعف الـ Standard)، `Pickup` (مجاني)', 'Three implementations: `Standard` (30 EGP + 5 per kg), `Express` (double Standard), `Pickup` (free)'),
          t('`Express` يستخدم `parent::cost()` ويتعلم بـ `#[\\Override]`', '`Express` uses `parent::cost()` and is marked `#[\\Override]`'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

abstract class ShippingMethod
{
    abstract public function name(): string;
    abstract public function cost(int $weightGrams): int;

    final public function quote(int $weightGrams): string
    {
        return sprintf('%s: %d EGP', $this->name(), $this->cost($weightGrams));
    }
}

class Standard extends ShippingMethod
{
    public function name(): string { return 'Standard'; }
    public function cost(int $weightGrams): int
    {
        return 30 + 5 * (int) ceil($weightGrams / 1000);
    }
}

final class Express extends Standard
{
    #[\\Override]
    public function name(): string { return 'Express'; }

    #[\\Override]
    public function cost(int $weightGrams): int
    {
        return 2 * parent::cost($weightGrams);
    }
}

final class Pickup extends ShippingMethod
{
    public function name(): string { return 'Pickup'; }
    public function cost(int $weightGrams): int { return 0; }
}

foreach ([new Standard(), new Express(), new Pickup()] as $m) {
    echo $m->quote(2500), PHP_EOL;
}
// Standard: 45 EGP / Express: 90 EGP / Pickup: 0 EGP`,
        },
        explanation: t(
          'الـ `quote` final فالتنسيق موحد، وكل class مسؤولة عن الحساب بتاعها بس. إضافة طريقة شحن جديدة = class جديدة من غير ما تلمس الـ checkout.',
          '`quote` is final so formatting is uniform, and each class owns only its own calculation. A new shipping method is a new class, with no change to checkout.',
        ),
      },
    ],
    interview: [
      {
        q: t('ليه ناس كتير بتقول "favor composition over inheritance"؟', 'Why do many people say "favor composition over inheritance"?'),
        a: t(
          'الـ inheritance بيربط الـ child بتفاصيل الـ parent (fragile base class)، ثابت وقت الـ compile، و PHP بتسمح بـ parent واحد بس. الـ composition بيعتمد على interface، تقدر تبدّل الـ implementation (تمرر fake في الـ tests مثلا)، وتجمع behaviors كتير (Decorator، Strategy). الـ inheritance لسه مناسب للعلاقات is-a الحقيقية والضحلة، أو Template Method.',
          'Inheritance ties the child to the parent\'s internals (the fragile base class problem), is fixed at compile time, and PHP allows only one parent. Composition depends on an interface, lets you swap implementations (fakes in tests, for instance) and combine behaviors (Decorator, Strategy). Inheritance still fits genuine, shallow is-a relationships or Template Method.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('اديني مثال من Laravel على composition.', 'Give a Laravel example of composition.')],
      },
      {
        q: t('اشرح الـ covariance والـ contravariance في PHP بمثال.', 'Explain covariance and contravariance in PHP with an example.'),
        a: t(
          'الـ return types covariant: لو الـ parent بيرجع `Shape` الـ child ممكن يرجع `Circle`، لأن أي حد متوقع Shape هيتبسط بـ Circle. الـ parameters contravariant: لو الـ parent بيقبل `Circle` الـ child ممكن يقبل `Shape` (أوسع)، لأنه لازم يقبل كل اللي الـ parent بيقبله. العكس بيكسر الـ LSP و PHP بترمي fatal error.',
          'Return types are covariant: if the parent returns `Shape`, the child may return `Circle`, since anyone expecting a Shape is happy with a Circle. Parameters are contravariant: if the parent accepts `Circle`, the child may accept `Shape` (wider), because it must accept everything the parent did. The reverse breaks LSP and PHP throws a fatal error.',
        ),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['php-oop-abstract-interfaces', 'php-oop-solid', 'patterns', 'se-principles'],
    realWorld: [
      t('Laravel controllers بتعمل `extends Controller`، والـ Eloquent models بتعمل `extends Model` — inheritance من framework base class.', 'Laravel controllers `extend Controller` and Eloquent models `extend Model` — inheritance from a framework base class.'),
      t('الـ payment gateways في المتاجر المصرية (Paymob، Fawry، Kashier) بتتعمل غالبا كـ implementations لنفس الـ interface عشان الـ checkout يفضل واحد.', 'Payment gateways in Egyptian stores (Paymob, Fawry, Kashier) are typically implementations of one interface so checkout stays the same.'),
    ],
  },

  // ─────────────────────────────────────────────── php-oop-abstract-interfaces
  {
    id: 'php-oop-abstract-interfaces',
    title: t('الـ Abstraction: Abstract Classes والـ Interfaces', 'Abstraction: Abstract Classes and Interfaces'),
    summary: t(
      'إزاي تفصل الـ "إيه" عن الـ "إزاي": interfaces كعقود، abstract classes كهياكل جزئية، الفرق بينهم وإمتى تستخدم كل واحد، والـ built-in interfaces زي `Countable` و `IteratorAggregate` و `Stringable`.',
      'Separating the "what" from the "how": interfaces as contracts, abstract classes as partial skeletons, how they differ and when to use each, plus built-in interfaces such as `Countable`, `IteratorAggregate` and `Stringable`.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: pillars,
    prerequisites: ['php-oop-inheritance-polymorphism'],
    objectives: [
      t('تفهم الـ abstraction كإخفاء للتفاصيل ورا عقد', 'Understand abstraction as hiding details behind a contract'),
      t('تكتب interfaces وتنفذ أكتر من واحد في class واحدة', 'Write interfaces and implement several in one class'),
      t('تكتب abstract class فيها شغل مشترك و abstract methods', 'Write an abstract class with shared logic and abstract methods'),
      t('تختار بين interface و abstract class', 'Choose between an interface and an abstract class'),
      t('تستخدم built-in interfaces عشان objects بتاعتك تشتغل مع `count()` و `foreach`', 'Use built-in interfaces so your objects work with `count()` and `foreach`'),
    ],
    sections: [
      sec('idea', t('الـ Abstraction يعني إيه؟', 'What is abstraction?'), [
        p(
          "لما بتطلب أكل من تطبيق، انت بتتعامل مع \"زرار اطلب\" — مايهمكش المطعم بيطبخ إزاي ولا المندوب هياخد أنهي طريق. ده abstraction: **عقد واضح** (إيه اللي هيحصل) من غير تفاصيل التنفيذ. في الكود: الـ checkout بيكلم `PaymentGateway` ومايعرفش إذا كان Paymob ولا Stripe ولا fake في الـ test.",
          'When you order food through an app you deal with an "Order" button — you do not care how the restaurant cooks or which route the courier takes. That is abstraction: **a clear contract** (what will happen) without implementation details. In code, checkout talks to a `PaymentGateway` without knowing whether it is Paymob, Stripe or a test fake.',
        ),
        diagram(`
          classDiagram
            class PaymentGateway {
              <<interface>>
              +charge(Money amount, string token) PaymentResult
              +refund(string txId) void
            }
            class PaymobGateway
            class StripeGateway
            class FakeGateway
            PaymentGateway <|.. PaymobGateway
            PaymentGateway <|.. StripeGateway
            PaymentGateway <|.. FakeGateway
            CheckoutService --> PaymentGateway : depends on
        `, t('الـ CheckoutService بيعتمد على الـ interface بس', 'CheckoutService depends only on the interface')),
      ]),
      sec('interfaces', t('الـ Interfaces', 'Interfaces'), [
        p(
          "الـ interface قائمة methods `public` من غير body (وممكن constants). أي class بتعمل `implements` لازم تنفذهم كلهم بنفس الـ signatures (مع قواعد الـ variance اللي شفناها في [[php-oop-inheritance-polymorphism]]). الـ class تقدر تنفذ **أكتر من interface**، والـ interface تقدر تعمل `extends` لأكتر من interface.",
          'An interface is a list of `public` methods without bodies (plus optional constants). Any class that `implements` it must provide all of them with compatible signatures (under the variance rules from [[php-oop-inheritance-polymorphism]]). A class may implement **several interfaces**, and an interface may `extend` several interfaces.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          interface Cache
          {
              public const DEFAULT_TTL = 3600;

              public function get(string $key): mixed;
              public function set(string $key, mixed $value, int $ttl = self::DEFAULT_TTL): void;
              public function delete(string $key): void;
          }

          interface Clearable
          {
              public function clear(): void;
          }

          final class ArrayCache implements Cache, Clearable
          {
              /** @var array<string, array{0:mixed,1:int}> */
              private array $items = [];

              public function get(string $key): mixed
              {
                  [$value, $expires] = $this->items[$key] ?? [null, 0];
                  return $expires > time() ? $value : null;
              }

              public function set(string $key, mixed $value, int $ttl = self::DEFAULT_TTL): void
              {
                  $this->items[$key] = [$value, time() + $ttl];
              }

              public function delete(string $key): void { unset($this->items[$key]); }
              public function clear(): void { $this->items = []; }
          }

          function cachedRate(Cache $cache): float
          {
              $rate = $cache->get('usd_egp');
              if ($rate === null) {
                  $rate = 48.7;                      // pretend API call
                  $cache->set('usd_egp', $rate, 600);
              }
              return $rate;
          }

          $c = new ArrayCache();
          echo cachedRate($c), PHP_EOL;
          var_dump($c instanceof Cache, $c instanceof Clearable);
        `, {
          notes: [
            [6, 'الـ interfaces تقدر يكون فيها constants (ومن PHP 8.1 تقدر تبقى `final const`).', 'Interfaces may hold constants (and since PHP 8.1 they can be `final const`).'],
            [8, 'مفيش body — بس العقد.', 'No body — just the contract.'],
            [18, 'class واحدة بتنفذ interfaces متعددة.', 'One class implementing multiple interfaces.'],
            [38, 'الـ function بتطلب العقد مش الـ class: تقدر تديها `RedisCache` بكرة من غير تعديل.', 'The function asks for the contract, not the class: pass a `RedisCache` tomorrow without changes.'],
          ],
          output: `
            48.7
            bool(true)
            bool(true)
          `,
        }),
        version(
          "PHP 8.4: الـ interfaces بقت تقدر تعلن **properties** بـ hooks (مثلا `public string $name { get; }`)، فالـ class المنفذة لازم توفر property تتقري.",
          'PHP 8.4: interfaces can now declare **properties** with hooks (e.g. `public string $name { get; }`), so implementing classes must provide a readable property.',
        ),
        tip(
          "سمّي الـ interfaces بالـ capability أو الدور: `Cache`، `UserRepository`، `Clock`، `Arrayable`. لاحقة `Interface` (زي `CacheInterface`) عرف PSR و Symfony، والاتنين مقبولين — المهم الثبات في المشروع.",
          'Name interfaces after the capability or role: `Cache`, `UserRepository`, `Clock`, `Arrayable`. The `Interface` suffix (`CacheInterface`) is the PSR/Symfony convention; both are fine — consistency within the project is what matters.',
        ),
      ]),
      sec('abstract', t('الـ Abstract classes', 'Abstract classes'), [
        p(
          "الـ abstract class نص class: مايتعملهاش `new`، ممكن يكون فيها state (properties) وcode مشترك، وفيها `abstract` methods لازم الـ children تنفذها. استخدمها لما يكون فيه **implementation مشترك حقيقي** بين classes من نفس العيلة.",
          'An abstract class is a half-built class: it cannot be instantiated, may hold state (properties) and shared code, and declares `abstract` methods its children must implement. Use it when there is **real shared implementation** among classes of the same family.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          abstract class CsvImporter
          {
              private int $imported = 0;
              private array $errors = [];

              final public function import(string $path): array
              {
                  $fh = fopen($path, 'r');
                  $header = fgetcsv($fh);
                  $line = 1;
                  while (($row = fgetcsv($fh)) !== false) {
                      $line++;
                      $data = array_combine($header, $row);
                      try {
                          $this->validate($data);
                          $this->persist($data);
                          $this->imported++;
                      } catch (InvalidArgumentException $e) {
                          $this->errors[] = "line {$line}: " . $e->getMessage();
                      }
                  }
                  fclose($fh);
                  return ['imported' => $this->imported, 'errors' => $this->errors];
              }

              abstract protected function validate(array $row): void;
              abstract protected function persist(array $row): void;
          }

          final class ProductImporter extends CsvImporter
          {
              protected function validate(array $row): void
              {
                  if (!is_numeric($row['price'] ?? null)) {
                      throw new InvalidArgumentException('price must be numeric');
                  }
              }

              protected function persist(array $row): void
              {
                  // INSERT INTO products ... (see the PDO lesson)
              }
          }

          // new CsvImporter();   // Error: Cannot instantiate abstract class
          print_r((new ProductImporter())->import('products.csv'));
        `, {
          notes: [
            [4, '`abstract class`: قالب، مش حاجة تعملها instance.', '`abstract class`: a template, not something you instantiate.'],
            [9, 'الـ loop والـ error handling مشتركين ومكتوبين مرة واحدة.', 'The loop and error handling are shared and written once.'],
            ['29-30', 'الأجزاء اللي بتختلف — كل importer ينفذها.', 'The varying parts — each importer implements them.'],
            [48, 'محاولة `new` على abstract class = Error.', '`new` on an abstract class is an Error.'],
          ],
          output: `
            Array
            (
                [imported] => 2
                [errors] => Array
                    (
                        [0] => line 3: price must be numeric
                    )
            )
          `,
        }),
        info(
          "abstract class ممكن تنفذ interface من غير ما تنفذ كل الـ methods بتاعته — اللي ناقص بيبقى abstract ضمنيا والـ child الـ concrete هو اللي يكمله. ده pattern شائع: `interface Importer` + `abstract class BaseImporter implements Importer`.",
          'An abstract class may implement an interface without implementing all of its methods — the missing ones are implicitly abstract and the concrete child completes them. A common pattern: `interface Importer` + `abstract class BaseImporter implements Importer`.',
        ),
      ]),
      sec('compare', t('Interface ولا Abstract class؟', 'Interface or abstract class?'), [
        table(
          ['', 'Interface', 'Abstract class'],
          [t('بتعمل إيه', 'Purpose'), t('عقد (what)', 'A contract (what)'), t('هيكل جزئي (what + some how)', 'A partial skeleton (what + some how)')],
          [t('State (properties)', 'State (properties)'), t('لأ (بس property hooks في 8.4)', 'No (only hooked properties in 8.4)'), t('أيوه', 'Yes')],
          [t('Code', 'Code'), t('لأ', 'No'), t('أيوه', 'Yes')],
          [t('Constructor', 'Constructor'), t('لأ (عمليا)', 'No (in practice)'), t('أيوه', 'Yes')],
          [t('العدد لكل class', 'How many per class'), t('كتير', 'Many'), t('واحدة بس', 'Only one')],
          [t('Visibility', 'Visibility'), t('`public` بس', '`public` only'), t('أي visibility', 'Any visibility')],
          [t('الربط', 'Coupling'), t('ضعيف', 'Loose'), t('أقوى (inheritance)', 'Tighter (inheritance)')],
        ),
        p(
          "القاعدة العملية: **ابدأ بـ interface** لأي حاجة هتتحقن كـ dependency أو ليها أكتر من implementation. ضيف abstract class *جنب* الـ interface لو لقيت implementations كتير بتكرر نفس الكود. والكود اللي بيستخدمها يطلب الـ interface دايما، مش الـ abstract class.",
          'Practical rule: **start with an interface** for anything injected as a dependency or with multiple implementations. Add an abstract class *alongside* the interface if several implementations repeat the same code. Consumers should always type-hint the interface, not the abstract class.',
        ),
        mistake(
          "إنك تعمل interface لكل class \"عشان الـ best practice\" حتى لو مفيش غير implementation واحدة ومش هيبقى فيه تانية (مثلا `OrderTotalCalculatorInterface`). ده بيزود ملفات من غير فايدة. الـ interfaces مكانها الحدود: DB، APIs خارجية، الوقت، الـ mail، الـ cache.",
          'Creating an interface for every class "as best practice" even when there is and will be only one implementation (say `OrderTotalCalculatorInterface`). That adds files without benefit. Interfaces belong at boundaries: the DB, external APIs, time, mail, cache.',
        ),
      ]),
      sec('builtin', t('Built-in interfaces مهمة', 'Important built-in interfaces'), [
        p(
          "PHP عندها interfaces جاهزة لو نفذتها، الـ objects بتاعتك بتشتغل مع الـ language features زي `count()` و `foreach` و `json_encode` و `(string)`.",
          'PHP ships interfaces that, once implemented, let your objects work with language features such as `count()`, `foreach`, `json_encode` and `(string)` casts.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final class ProductCollection implements Countable, IteratorAggregate, JsonSerializable
          {
              /** @param list<array{name:string, price:int}> $items */
              public function __construct(private array $items = []) {}

              public function count(): int { return count($this->items); }

              public function getIterator(): Generator
              {
                  yield from $this->items;
              }

              public function jsonSerialize(): array
              {
                  return ['count' => $this->count(), 'data' => $this->items];
              }
          }

          $products = new ProductCollection([
              ['name' => 'Mouse', 'price' => 350],
              ['name' => 'Laptop', 'price' => 25000],
          ]);

          echo count($products), PHP_EOL;
          foreach ($products as $p) {
              echo $p['name'], PHP_EOL;
          }
          echo json_encode($products), PHP_EOL;
        `, {
          notes: [
            [9, '`Countable` → `count($obj)` يشتغل.', '`Countable` → `count($obj)` works.'],
            [11, '`IteratorAggregate` → `foreach` يشتغل. الـ Generator أسهل طريقة ترجع Iterator.', '`IteratorAggregate` → `foreach` works. A Generator is the easiest way to return an Iterator.'],
            [16, '`JsonSerializable` → بتتحكم في شكل الـ JSON.', '`JsonSerializable` → you control the JSON shape.'],
          ],
          output: `
            2
            Mouse
            Laptop
            {"count":2,"data":[{"name":"Mouse","price":350},{"name":"Laptop","price":25000}]}
          `,
        }),
        table(
          ['Interface', t('بيفعّل', 'Enables')],
          ['`Countable`', '`count($obj)`'],
          ['`IteratorAggregate` / `Iterator`', '`foreach ($obj as ...)`'],
          ['`ArrayAccess`', '`$obj[\'key\']`'],
          ['`JsonSerializable`', '`json_encode($obj)`'],
          ['`Stringable`', t('أي class فيها `__toString()` بتنفذه أوتوماتيك (PHP 8.0+)', 'Any class with `__toString()` implements it automatically (PHP 8.0+)')],
          ['`Throwable`', t('الأساس لـ `Exception` و `Error` (مش هتنفذه مباشرة)', 'The root of `Exception` and `Error` (never implemented directly)')],
        ),
        best(
          "اعتمد على abstractions في الـ constructors والـ parameters (`Cache` مش `RedisCache`)، خلي الـ interfaces صغيرة ومركزة (Interface Segregation — في [[php-oop-solid]])، واستخدم abstract classes بس لما يبقى فيه code مشترك فعلا.",
          'Depend on abstractions in constructors and parameters (`Cache`, not `RedisCache`), keep interfaces small and focused (Interface Segregation — see [[php-oop-solid]]), and use abstract classes only when there is real shared code.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('class تقدر تنفذ كام interface؟', 'How many interfaces can a class implement?'),
        options: [t('واحد', 'One'), t('اتنين', 'Two'), t('أي عدد', 'Any number'), t('صفر لو عندها parent', 'Zero if it has a parent')],
        answer: 2,
        explanation: t('`implements A, B, C` — بس `extends` واحد بس.', '`implements A, B, C` — but only one `extends`.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي واحدة ممكن يكون فيها properties عادية و constructor؟', 'Which can have regular properties and a constructor?'),
        options: [t('Interface', 'Interface'), t('Abstract class', 'Abstract class'), t('الاتنين', 'Both'), t('ولا واحدة', 'Neither')],
        answer: 1,
        explanation: t('الـ interface عقد بس، من غير state.', 'An interface is only a contract, without state.'),
        difficulty: 'beginner',
      },
      {
        q: t('عايز `foreach ($cart as $item)` يشتغل على object. تنفذ إيه؟', 'You want `foreach ($cart as $item)` to work on an object. What do you implement?'),
        options: ['`Countable`', '`IteratorAggregate`', '`JsonSerializable`', '`Stringable`'],
        answer: 1,
        explanation: t('`getIterator()` ترجع Iterator (أو Generator).', '`getIterator()` returns an Iterator (or a Generator).'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ `CheckoutService` المفروض يطلب إيه في الـ constructor؟', 'What should `CheckoutService` type-hint in its constructor?'),
        options: ['`PaymobGateway`', '`PaymentGateway` (interface)', '`AbstractGateway`', '`object`'],
        answer: 1,
        explanation: t('الاعتماد على الـ interface بيخلي التبديل والـ testing سهل.', 'Depending on the interface makes swapping and testing easy.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Storage abstraction للملفات', 'A storage abstraction for files'),
        difficulty: 'intermediate',
        requirements: [
          t('interface `FileStorage` فيه `put(string $path, string $contents): void`، `get(string $path): ?string`، `exists(string $path): bool`', 'An interface `FileStorage` with `put(string $path, string $contents): void`, `get(string $path): ?string`, `exists(string $path): bool`'),
          t('implementation `LocalStorage` بتكتب في folder، و `InMemoryStorage` للـ tests', 'Implementations `LocalStorage` writing to a folder, and `InMemoryStorage` for tests'),
          t('`AvatarService` بياخد `FileStorage` ويحفظ صورة باسم `avatars/{userId}.png`', '`AvatarService` takes a `FileStorage` and saves an image as `avatars/{userId}.png`'),
          t('امنع الـ path traversal (`..`) في `LocalStorage`', 'Block path traversal (`..`) in `LocalStorage`'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

interface FileStorage
{
    public function put(string $path, string $contents): void;
    public function get(string $path): ?string;
    public function exists(string $path): bool;
}

final class LocalStorage implements FileStorage
{
    public function __construct(private string $root) {}

    private function full(string $path): string
    {
        if (str_contains($path, '..')) {
            throw new InvalidArgumentException('Invalid path');
        }
        return rtrim($this->root, '/') . '/' . ltrim($path, '/');
    }

    public function put(string $path, string $contents): void
    {
        $full = $this->full($path);
        if (!is_dir(dirname($full))) {
            mkdir(dirname($full), 0755, true);
        }
        file_put_contents($full, $contents, LOCK_EX);
    }

    public function get(string $path): ?string
    {
        return $this->exists($path) ? file_get_contents($this->full($path)) : null;
    }

    public function exists(string $path): bool { return is_file($this->full($path)); }
}

final class InMemoryStorage implements FileStorage
{
    private array $files = [];
    public function put(string $path, string $contents): void { $this->files[$path] = $contents; }
    public function get(string $path): ?string { return $this->files[$path] ?? null; }
    public function exists(string $path): bool { return isset($this->files[$path]); }
}

final class AvatarService
{
    public function __construct(private FileStorage $storage) {}

    public function save(int $userId, string $png): string
    {
        $path = "avatars/{$userId}.png";
        $this->storage->put($path, $png);
        return $path;
    }
}

$svc = new AvatarService(new InMemoryStorage());
echo $svc->save(7, 'PNGDATA'); // avatars/7.png`,
        },
        explanation: t(
          '`AvatarService` مايعرفش الملفات بتتحفظ فين. في الـ production تديله `LocalStorage` أو S3 implementation، وفي الـ tests `InMemoryStorage` سريعة ومن غير disk. ده بالظبط اللي Laravel `Storage` facade و Flysystem بيعملوه.',
          '`AvatarService` does not know where files go. In production pass `LocalStorage` or an S3 implementation; in tests the fast, disk-free `InMemoryStorage`. This is exactly what Laravel\'s `Storage` facade and Flysystem do.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين interface و abstract class، وإمتى تختار كل واحد؟', 'What is the difference between an interface and an abstract class, and when do you choose each?'),
        a: t(
          'الـ interface عقد public بس من غير state ولا code (غير constants و hooked properties في 8.4)، والـ class تنفذ منه كتير. الـ abstract class ممكن يكون فيها state و code و constructor و protected members، والـ class ترث من واحدة بس. اختار interface للـ dependencies والحدود (Repository، Gateway، Cache). اختار abstract class لما implementations كتير بتشارك code حقيقي (Template Method)، وغالبا يبقى فيه interface فوقها.',
          'An interface is a public-only contract with no state or code (apart from constants and 8.4 hooked properties), and a class may implement many. An abstract class may hold state, code, a constructor and protected members, and a class can extend only one. Choose interfaces for dependencies and boundaries (Repository, Gateway, Cache). Choose an abstract class when implementations share real code (Template Method), usually with an interface above it.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ينفع abstract class من غير أي abstract method؟', 'Can an abstract class have no abstract methods?')],
      },
      {
        q: t('ليه الـ interfaces بتسهل الـ unit testing؟', 'Why do interfaces make unit testing easier?'),
        a: t(
          'لأن الـ class اللي بتختبرها بتعتمد على عقد مش على implementation حقيقي بيكلم DB أو API. في الـ test بتديها fake أو mock بينفذ نفس الـ interface، فالـ test سريع ومعزول ومش محتاج network.',
          'Because the class under test depends on a contract rather than a real implementation that hits a DB or API. In the test you pass a fake or mock implementing the same interface, so the test is fast, isolated and network-free.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['php-oop-inheritance-polymorphism', 'php-oop-dependency-injection', 'php-oop-solid', 'patterns'],
    realWorld: [
      t('PSR-3 (`LoggerInterface`) و PSR-16 (`CacheInterface`) و PSR-18 (HTTP client) interfaces بيخلوا أي library تشتغل مع أي implementation.', 'PSR-3 (`LoggerInterface`), PSR-16 (`CacheInterface`) and PSR-18 (HTTP client) interfaces let any library work with any implementation.'),
      t('Laravel contracts (`Illuminate\\Contracts\\...`) كلها interfaces والـ container بيربطها بالـ implementations.', 'Laravel contracts (`Illuminate\\Contracts\\...`) are all interfaces that the container binds to implementations.'),
    ],
  },
];

export default lessons;
