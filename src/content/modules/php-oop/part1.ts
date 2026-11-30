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
];

export default lessons;
