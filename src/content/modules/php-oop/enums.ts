import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const features = t('مميزات اللغة', 'Language Features');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-oop-enums
  {
    id: 'php-oop-enums',
    title: t('الـ Enums في PHP 8.1+', 'Enums in PHP 8.1+'),
    summary: t(
      'إزاي تستبدل الـ string/int constants بـ enums حقيقية: pure و backed enums، الـ methods والـ interfaces جوه الـ enum، `from`/`tryFrom`، و state machines بسيطة.',
      'Replacing string/int constants with real enums: pure and backed enums, methods and interfaces on enums, `from`/`tryFrom`, and simple state machines.',
    ),
    difficulty: 'intermediate',
    minutes: 17,
    group: features,
    prerequisites: ['php-oop-abstract-interfaces'],
    objectives: [
      t('تفرق بين pure enum و backed enum', 'Distinguish pure enums from backed enums'),
      t('تحوّل قيم الـ DB/الـ request لـ enum بأمان بـ `tryFrom`', 'Safely convert DB/request values with `tryFrom`'),
      t('تضيف methods و constants و interfaces للـ enum', 'Add methods, constants and interfaces to an enum'),
      t('تبني state machine صغيرة بـ `match`', 'Build a small state machine with `match`'),
    ],
    sections: [
      sec('problem', t('المشكلة: magic strings', 'The problem: magic strings'), [
        p(
          "قبل PHP 8.1 كنا بنكتب `const STATUS_PAID = 'paid';` ونعمل الـ parameter `string $status`. المشكلة إن أي string ينفع: `'payed'` بـ typo هتعدي من الـ type system، والـ bug يبان في production. الـ enum بيقول: \"القيمة لازم تكون واحدة من دول بس\"، والـ type checker بيضمن ده.",
          "Before PHP 8.1 we wrote `const STATUS_PAID = 'paid';` with a `string $status` parameter. Any string is accepted: a typo like `'payed'` passes the type system and the bug appears in production. An enum says \"the value must be one of these\", and the type system enforces it.",
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          enum Suit
          {
              case Hearts;
              case Spades;
          }

          function color(Suit $s): string
          {
              return match ($s) {
                  Suit::Hearts => 'Red',
                  Suit::Spades => 'Black',
              };
          }

          echo color(Suit::Hearts), PHP_EOL;
          var_dump(Suit::Hearts === Suit::Hearts);
          var_dump(Suit::Hearts instanceof UnitEnum);
          // color('Hearts'); // TypeError
        `, {
          notes: [
            [4, 'pure enum: الـ cases مالهاش قيمة scalar.', 'A pure enum: cases have no scalar value.'],
            [10, 'الـ parameter type `Suit` — مفيش string يعدي.', 'The parameter is typed `Suit` — no string can sneak in.'],
            [12, '`match` exhaustive: لو نسيت case هيرمي `UnhandledMatchError`، و PHPStan هيحذرك قبلها.', '`match` is exhaustive: a missing case throws `UnhandledMatchError`, and PHPStan warns you first.'],
            [19, 'كل case هو singleton object، فالمقارنة بـ `===` آمنة.', 'Each case is a singleton object, so `===` comparison is safe.'],
          ],
          output: `
            Red
            bool(true)
            bool(true)
          `,
        }),
      ]),
      sec('backed', t('الـ Backed enums: لما تحتاج تخزن القيمة', 'Backed enums: when you need to store the value'), [
        p(
          "الـ DB والـ JSON مش بيفهموا objects. الـ backed enum بيربط كل case بقيمة `string` أو `int` ثابتة، وبيديك `from()` و `tryFrom()` عشان ترجع من القيمة للـ case.",
          'Databases and JSON do not understand objects. A backed enum binds each case to a fixed `string` or `int` value and gives you `from()` and `tryFrom()` to go back from value to case.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          enum OrderStatus: string
          {
              case Pending = 'pending';
              case Paid = 'paid';
              case Shipped = 'shipped';
              case Cancelled = 'cancelled';
          }

          $fromDb = OrderStatus::from('paid');
          echo $fromDb->name, ' / ', $fromDb->value, PHP_EOL;

          var_dump(OrderStatus::tryFrom('payed'));

          try {
              OrderStatus::from('payed');
          } catch (ValueError $e) {
              echo get_class($e), ': ', $e->getMessage(), PHP_EOL;
          }

          echo json_encode(['status' => OrderStatus::Shipped]), PHP_EOL;
          print_r(array_column(OrderStatus::cases(), 'value'));
        `, {
          notes: [
            [4, '`: string` = backing type. ينفع `int` بس، مش float ولا union.', '`: string` is the backing type. Only `string` or `int` are allowed.'],
            [12, '`from` بيرمي `ValueError` لو القيمة مش موجودة — للبيانات اللي المفروض تكون صح (من الـ DB).', '`from` throws `ValueError` on unknown values — use it for trusted data (from your DB).'],
            [15, '`tryFrom` بيرجع `null` — للـ input الخارجي (request).', '`tryFrom` returns `null` — use it for external input (requests).'],
            [23, 'الـ backed enum بيتحول في JSON لقيمته تلقائي.', 'Backed enums serialize to their value in JSON automatically.'],
            [24, '`cases()` بترجع كل الـ cases بالترتيب — مفيدة للـ dropdowns والـ validation.', '`cases()` returns all cases in order — handy for dropdowns and validation.'],
          ],
          output: `
            Paid / paid
            NULL
            ValueError: "payed" is not a valid backing value for enum OrderStatus
            {"status":"shipped"}
            Array
            (
                [0] => pending
                [1] => paid
                [2] => shipped
                [3] => cancelled
            )
          `,
        }),
        table(
          ['', t('Pure enum', 'Pure enum'), t('Backed enum', 'Backed enum')],
          [t('القيمة', 'Value'), t('مفيش، `->name` بس', 'None, only `->name`'), t('`->name` و `->value`', '`->name` and `->value`')],
          ['Interface', '`UnitEnum`', '`BackedEnum`'],
          [t('`from`/`tryFrom`', '`from`/`tryFrom`'), t('مش موجودين', 'Not available'), t('موجودين', 'Available')],
          [t('الاستخدام', 'Use'), t('حالات داخلية بس', 'In-memory states only'), t('DB، APIs، JSON، forms', 'DB, APIs, JSON, forms')],
        ),
      ]),
      sec('behavior', t('Methods و interfaces و constants جوه الـ enum', 'Methods, interfaces and constants in enums'), [
        p(
          "الـ enum في PHP مش مجرد list؛ ينفع يبقى فيه methods (instance و static)، constants، وينفذ interfaces، ويستخدم traits (من غير properties). ده بيخلي المنطق المتعلق بالحالة يعيش جنب الحالة نفسها بدل ما يتفرق `if`s في الكود كله.",
          'A PHP enum is more than a list; it can have instance and static methods, constants, implement interfaces, and use traits (without properties). Logic tied to a state then lives next to the state instead of being scattered as `if`s across the codebase.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          interface HasLabel
          {
              public function label(): string;
          }

          enum OrderStatus: string implements HasLabel
          {
              case Pending = 'pending';
              case Paid = 'paid';
              case Shipped = 'shipped';
              case Cancelled = 'cancelled';

              public const DEFAULT = self::Pending;

              public function label(): string
              {
                  return match ($this) {
                      self::Pending => 'في الانتظار',
                      self::Paid => 'مدفوع',
                      self::Shipped => 'اتشحن',
                      self::Cancelled => 'ملغي',
                  };
              }

              /** @return list<self> */
              public function allowedNext(): array
              {
                  return match ($this) {
                      self::Pending => [self::Paid, self::Cancelled],
                      self::Paid => [self::Shipped, self::Cancelled],
                      self::Shipped, self::Cancelled => [],
                  };
              }

              public function canTransitionTo(self $next): bool
              {
                  return in_array($next, $this->allowedNext(), true);
              }

              public static function open(): array
              {
                  return array_filter(self::cases(), fn (self $s) => $s->allowedNext() !== []);
              }
          }

          $s = OrderStatus::DEFAULT;
          echo $s->label(), PHP_EOL;
          var_dump($s->canTransitionTo(OrderStatus::Shipped));
          echo implode(',', array_map(fn ($c) => $c->value, OrderStatus::open())), PHP_EOL;
        `, {
          notes: [
            [9, 'الـ enum ينفذ interface عادي جدا.', 'An enum can implement an interface like any class.'],
            [16, 'constant ممكن يشاور على case.', 'A constant can reference a case.'],
            [20, '`$this` جوه الـ enum هو الـ case الحالي.', '`$this` inside an enum is the current case.'],
            [30, 'قواعد الـ transitions متجمعة في مكان واحد = state machine بسيطة.', 'Transition rules live in one place — a simple state machine.'],
            [34, 'ينفع تجمع أكتر من case في نفس الـ arm.', 'Several cases can share one arm.'],
          ],
          output: `
            في الانتظار
            bool(false)
            pending,paid
          `,
        }),
        diagram(`
          stateDiagram-v2
            [*] --> Pending
            Pending --> Paid
            Pending --> Cancelled
            Paid --> Shipped
            Paid --> Cancelled
            Shipped --> [*]
            Cancelled --> [*]
        `, t('الـ transitions اللي `allowedNext()` بتمثلها.', 'The transitions encoded by `allowedNext()`.')),
        warn(
          "الـ enums مالهاش properties (state)، ومينفعش تعمل `new OrderStatus`، ومينفعش تعمل `extends` لـ enum. كل case singleton ثابت.",
          'Enums cannot have properties (state), cannot be instantiated with `new`, and cannot be extended. Every case is a fixed singleton.',
        ),
      ]),
      sec('in-practice', t('الـ Enums في المشاريع الحقيقية', 'Enums in real projects'), [
        code('php', `
          <?php
          // Laravel: cast a column to an enum and validate input against it
          use Illuminate\\Validation\\Rule;

          final class Order extends \\Illuminate\\Database\\Eloquent\\Model
          {
              protected function casts(): array
              {
                  return ['status' => OrderStatus::class];
              }
          }

          $request->validate([
              'status' => ['required', Rule::enum(OrderStatus::class)],
          ]);

          $order->status = OrderStatus::Paid;   // stored as 'paid'
          $order->status->label();              // 'مدفوع'

          // Route: /orders/status/{status} binds to the enum automatically
          Route::get('/orders/status/{status}', fn (OrderStatus $status) => $status->label());
        `, {
          notes: [
            [9, 'الـ cast بيحول `\'paid\'` من الـ DB لـ `OrderStatus::Paid` والعكس.', "The cast converts `'paid'` from the DB to `OrderStatus::Paid` and back."],
            [14, '`Rule::enum` بيرفض أي قيمة مش من الـ backed values.', '`Rule::enum` rejects any value that is not a backing value.'],
            [21, 'Implicit enum binding: قيمة غلط في الـ URL = 404 تلقائي.', 'Implicit enum binding: an invalid URL value returns 404 automatically.'],
          ],
        }),
        tip(
          "في الـ DB خزّن الـ `value` في column من نوع `string`/`varchar` بدل MySQL `ENUM`؛ إضافة case جديد ساعتها مش محتاجة migration تعدّل الـ column.",
          'Store the `value` in a plain `string`/`varchar` column rather than a MySQL `ENUM`; adding a case then needs no column-altering migration.',
        ),
        version(
          "الـ Enums: PHP 8.1+. ومن PHP 8.2+ تقدر تقرا `->value`/`->name` بتاع الـ case جوه constant expressions، زي `const X = OrderStatus::Paid->value;`.",
          'Enums: PHP 8.1+. PHP 8.2+ allows fetching `->value`/`->name` of enum cases in constant expressions, e.g. `const X = OrderStatus::Paid->value;`.',
        ),
      ]),
      sec('mistakes', t('أخطاء شائعة', 'Common mistakes'), [
        mistake(
          "مقارنة الـ enum بـ string: `$order->status === 'paid'` دايما `false` لأن الـ status object. قارن بـ `=== OrderStatus::Paid`.",
          "Comparing an enum to a string: `$order->status === 'paid'` is always `false` because status is an object. Compare with `=== OrderStatus::Paid`.",
        ),
        mistake(
          "استخدام `from()` على input المستخدم: الـ `ValueError` هيطلع 500. استخدم `tryFrom()` أو validation الأول.",
          'Using `from()` on user input: the `ValueError` becomes a 500. Use `tryFrom()` or validate first.',
        ),
        mistake(
          "تغيير الـ backing value لـ case موجود (`'paid'` → `'PAID'`) بعد ما الداتا اتخزنت. ده breaking change محتاج data migration.",
          "Changing an existing case's backing value (`'paid'` → `'PAID'`) after data is stored. That is a breaking change requiring a data migration.",
        ),
        best(
          "خلّي الـ label والـ color والـ permissions اللي مرتبطة بالحالة methods على الـ enum، مش `switch` متكرر في الـ views والـ controllers.",
          'Put labels, colors and state-related rules as enum methods instead of repeated `switch` statements in views and controllers.',
        ),
        ul(
          ['استخدم `match` مع enums عشان تاخد exhaustiveness.', 'Use `match` with enums to get exhaustiveness.'],
          ['متحطش business logic تقيلة (DB، HTTP) جوه الـ enum؛ هو value type.', 'Keep heavy logic (DB, HTTP) out of enums; they are value types.'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي `OrderStatus::tryFrom(\'unknown\')` بيرجعه؟', 'What does `OrderStatus::tryFrom(\'unknown\')` return?'),
        options: ['`ValueError`', '`null`', '`false`', '`OrderStatus::Pending`'],
        answer: 1,
        explanation: t('`tryFrom` بيرجع `null`، و `from` هو اللي بيرمي `ValueError`.', '`tryFrom` returns `null`; `from` throws `ValueError`.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي من دول **مش** مسموح جوه enum؟', 'Which of these is **not** allowed inside an enum?'),
        options: [t('Methods', 'Methods'), t('Constants', 'Constants'), t('Properties عادية زي `private int $x`', 'Regular properties such as `private int $x`'), t('تنفيذ interface', 'Implementing an interface')],
        answer: 2,
        explanation: t('الـ enums stateless؛ مفيش properties.', 'Enums are stateless; properties are not allowed.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ينفع backed enum بنوع `float`؟', 'Can a backed enum use `float`?'),
        options: [t('أيوه', 'Yes'), t('لأ، `int` أو `string` بس', 'No, only `int` or `string`')],
        answer: 1,
        explanation: t('الـ backing type لازم يكون `int` أو `string`.', 'The backing type must be `int` or `string`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Enum لأدوار المستخدمين بصلاحيات', 'A user-role enum with permissions'),
        difficulty: 'intermediate',
        requirements: [
          t('`Role: string` فيه `Admin`, `Editor`, `Viewer`', '`Role: string` with `Admin`, `Editor`, `Viewer`'),
          t('method `can(string $ability): bool` (Admin كل حاجة، Editor: `posts.create`/`posts.update`، Viewer: `posts.view`)', 'A `can(string $ability): bool` method (Admin: everything, Editor: `posts.create`/`posts.update`, Viewer: `posts.view`)'),
          t('static `fromInput(?string $v): self` ترجع `Viewer` لو القيمة غلط', 'A static `fromInput(?string $v): self` that falls back to `Viewer` on invalid input'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

enum Role: string
{
    case Admin = 'admin';
    case Editor = 'editor';
    case Viewer = 'viewer';

    public function can(string $ability): bool
    {
        return match ($this) {
            self::Admin => true,
            self::Editor => in_array($ability, ['posts.view', 'posts.create', 'posts.update'], true),
            self::Viewer => $ability === 'posts.view',
        };
    }

    public static function fromInput(?string $value): self
    {
        return self::tryFrom((string) $value) ?? self::Viewer;
    }
}

var_dump(Role::fromInput('editor')->can('posts.update')); // true
var_dump(Role::fromInput('hacker')->can('posts.update')); // false`,
        },
        explanation: t('الـ `tryFrom` + `??` بيدي default آمن، والصلاحيات متجمعة في الـ enum.', '`tryFrom` with `??` provides a safe default, and permissions live in the enum.'),
      },
    ],
    interview: [
      {
        q: t('ليه تستخدم enum بدل class constants؟', 'Why use an enum instead of class constants?'),
        a: t(
          "الـ constants مجرد strings/ints، فالـ type بتاع الـ parameter بيبقى `string` وأي قيمة تعدي. الـ enum type حقيقي: `OrderStatus $s` مش هيقبل غير case صحيح، و `match` يبقى exhaustive، وتقدر تحط behavior (label, transitions) جوه الـ enum، و `cases()` بتديك القائمة كاملة.",
          'Constants are plain strings/ints, so parameters are typed `string` and any value passes. An enum is a real type: `OrderStatus $s` accepts only valid cases, `match` becomes exhaustive, behavior (labels, transitions) lives on the enum, and `cases()` lists all values.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('هتضيف status جديد `Refunded`. إيه اللي لازم تراجعه؟', 'You add a new `Refunded` status. What must you review?'),
        a: t(
          "كل `match` على الـ enum (PHPStan هيطلعهم)، الـ transitions، الـ validation والـ API docs، الـ frontend اللي بيعرض الـ labels، ولو الـ column MySQL `ENUM` محتاج migration. وتتأكد إن الـ consumers القدام للـ API بيتعاملوا مع قيمة مش معروفة.",
          'Every `match` on the enum (PHPStan will flag them), transition rules, validation and API docs, the frontend label mapping, and a migration if the column is a MySQL `ENUM`. Also ensure older API consumers tolerate an unknown value.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['php-oop-abstract-interfaces', 'php-oop-encapsulation', 'php-oop-solid', 'laravel'],
    realWorld: [
      t('حالات الطلبات والمدفوعات (`pending/paid/refunded`) في أي e-commerce.', 'Order and payment states (`pending/paid/refunded`) in any e-commerce system.'),
      t('Laravel بيدعم enum casts و `Rule::enum` و implicit route binding للـ enums.', 'Laravel supports enum casts, `Rule::enum` and implicit route binding for enums.'),
      t('الأدوار والصلاحيات البسيطة، وأنواع الإشعارات، والعملات.', 'Simple roles and permissions, notification types and currencies.'),
    ],
  },
];

export default lessons;
