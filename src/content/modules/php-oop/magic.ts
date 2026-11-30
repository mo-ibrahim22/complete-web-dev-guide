import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const features = t('مميزات اللغة', 'Language Features');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-oop-magic-methods
  {
    id: 'php-oop-magic-methods',
    title: t('الـ Magic Methods', 'Magic Methods'),
    summary: t(
      'الـ methods اللي بتبدأ بـ `__` واللي PHP بتناديها لوحدها: `__get`/`__set`، `__call`/`__callStatic`، `__toString`، `__invoke`، `__clone`، والـ serialization hooks — وإمتى تستخدمها وإمتى تبعد عنها.',
      'The `__`-prefixed methods PHP calls automatically: `__get`/`__set`, `__call`/`__callStatic`, `__toString`, `__invoke`, `__clone`, and the serialization hooks — and when to use or avoid them.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: features,
    prerequisites: ['php-oop-static-traits'],
    objectives: [
      t('تعرف كل magic method بيتنادى إمتى بالظبط', 'Know exactly when each magic method is triggered'),
      t('تكتب proxy أو fluent API بـ `__call` و `__callStatic`', 'Build a proxy or fluent API with `__call` and `__callStatic`'),
      t('تعمل deep clone صح بـ `__clone`', 'Implement a correct deep clone with `__clone`'),
      t('تفهم تمن الـ magic على الـ IDE والـ static analysis والأداء', 'Understand the cost of magic for IDEs, static analysis and performance'),
    ],
    sections: [
      sec('what', t('يعني إيه magic method؟', 'What is a magic method?'), [
        p(
          "بص، الـ magic methods هي hooks. إنت مش بتناديها بإيدك؛ PHP بتناديها لما يحصل حدث معين: حد قرا property مش موجودة، نادى method مش موجودة، حوّل الـ object لـ string، عمل `clone`... الـ `__construct` اللي شفناه في [[php-oop-classes-objects]] هو أشهر واحد فيهم.",
          'Magic methods are hooks. You do not call them yourself; PHP calls them when a specific event happens: someone reads a missing property, calls a missing method, casts the object to string, runs `clone`... The `__construct` we saw in [[php-oop-classes-objects]] is the most famous one.',
        ),
        table(
          [t('الـ Method', 'Method'), t('بيتنادى لما', 'Triggered when')],
          ['`__construct` / `__destruct`', t('الـ object يتعمل / يتمسح', 'Object is created / destroyed')],
          ['`__get($name)` / `__set($name, $v)`', t('قراءة/كتابة property مش موجودة أو مش accessible', 'Reading/writing an inaccessible or missing property')],
          ['`__isset` / `__unset`', t('`isset()`/`empty()` أو `unset()` على property كده', '`isset()`/`empty()` or `unset()` on such a property')],
          ['`__call($m, $args)`', t('نداء method مش موجودة على object', 'Calling an inaccessible method on an object')],
          ['`__callStatic($m, $args)`', t('نداء static method مش موجودة', 'Calling an inaccessible static method')],
          ['`__toString()`', t('الـ object يتعامل كـ string', 'Object used as a string')],
          ['`__invoke(...)`', t('الـ object يتنادى كـ function: `$obj()`', 'Object called like a function: `$obj()`')],
          ['`__clone()`', t('بعد `clone $obj` على النسخة الجديدة', 'After `clone $obj`, on the new copy')],
          ['`__serialize` / `__unserialize`', t('`serialize()` / `unserialize()`', '`serialize()` / `unserialize()`')],
          ['`__debugInfo()`', t('`var_dump($obj)`', '`var_dump($obj)`')],
          ['`__set_state`', t('`var_export($obj)`', '`var_export($obj)`')],
        ),
      ]),
      sec('property-overloading', t('الـ Property overloading: __get و __set', 'Property overloading: __get and __set'), [
        p(
          "الـ `__get` و `__set` بيشتغلوا **بس** لو الـ property مش موجودة أو مش visible من المكان ده. لو الـ property public وموجودة، PHP بتوصلها مباشرة ومش بتنادي حاجة.",
          '`__get` and `__set` fire **only** when the property does not exist or is not visible from the calling scope. If the property is public and declared, PHP accesses it directly and calls nothing.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final class Settings
          {
              private array $data = [];

              public function __get(string $name): mixed
              {
                  if (!array_key_exists($name, $this->data)) {
                      throw new OutOfBoundsException("Unknown setting {$name}");
                  }
                  return $this->data[$name];
              }

              public function __set(string $name, mixed $value): void
              {
                  $this->data[$name] = $value;
              }

              public function __isset(string $name): bool
              {
                  return isset($this->data[$name]);
              }

              public function __unset(string $name): void
              {
                  unset($this->data[$name]);
              }
          }

          $s = new Settings();
          $s->theme = 'dark';
          var_dump(isset($s->theme), $s->theme);
          unset($s->theme);
          var_dump(isset($s->theme));
        `, {
          notes: [
            [6, 'الـ storage الحقيقي array private.', 'The real storage is a private array.'],
            [11, 'ارمي exception بدل ما ترجع `null` بصمت؛ ده بيكشف الـ typos.', 'Throw instead of silently returning `null`; it surfaces typos.'],
            [21, 'من غير `__isset`، `isset($s->theme)` هترجع `false` دايما لأن الـ property مش موجودة فعلا.', 'Without `__isset`, `isset($s->theme)` always returns `false` because the property does not really exist.'],
            [33, 'دي بتنادي `__set` لأن `theme` مش property معرّفة.', 'This calls `__set` because `theme` is not a declared property.'],
          ],
          output: `
            bool(true)
            string(4) "dark"
            bool(false)
          `,
        }),
        version(
          "PHP 8.2+: الـ dynamic properties (إنك تعمل `$obj->x = 1` على property مش متعرفة ومفيش `__set`) بقت deprecated. استخدم `#[\\AllowDynamicProperties]` لو مضطر، أو الأحسن عرّف الـ properties.",
          'PHP 8.2+: dynamic properties (assigning `$obj->x = 1` to an undeclared property without `__set`) are deprecated. Use `#[\\AllowDynamicProperties]` if you must, but better declare the properties.',
        ),
        info(
          "ده بالظبط اللي Eloquent بيعمله: `$user->email` مش property حقيقية؛ `Model::__get` بيدور في الـ `$attributes` array والـ relations والـ accessors.",
          'This is exactly what Eloquent does: `$user->email` is not a real property; `Model::__get` looks it up in the `$attributes` array, relations and accessors.',
        ),
      ]),
      sec('method-overloading', t('الـ Method overloading: __call و __callStatic', 'Method overloading: __call and __callStatic'), [
        p(
          "الـ `__call` بيتيح لك تعمل objects بتقبل أي اسم method. استخدامات حقيقية: proxies، decorators، dynamic finders، والـ facades في Laravel اللي بتستخدم `__callStatic` عشان تحوّل `Cache::get()` لـ instance method على object من الـ container.",
          '`__call` lets an object accept any method name. Real uses: proxies, decorators, dynamic finders, and Laravel facades which use `__callStatic` to turn `Cache::get()` into an instance call on an object resolved from the container.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final class TimingProxy
          {
              public function __construct(private object $inner) {}

              public function __call(string $method, array $args): mixed
              {
                  if (!method_exists($this->inner, $method)) {
                      throw new BadMethodCallException("No method {$method}");
                  }
                  $start = hrtime(true);
                  try {
                      return $this->inner->$method(...$args);
                  } finally {
                      $ms = (hrtime(true) - $start) / 1e6;
                      echo sprintf('%s took %.2fms', $method, $ms), PHP_EOL;
                  }
              }
          }

          final class Clock
          {
              private static ?self $instance = null;

              public static function __callStatic(string $method, array $args): mixed
              {
                  self::$instance ??= new self();
                  return self::$instance->$method(...$args);
              }

              private function now(): string { return '2026-11-30'; }
          }

          $repo = new TimingProxy(new ArrayObject([1, 2, 3]));
          echo $repo->count(), PHP_EOL;
          echo Clock::now(), PHP_EOL;
        `, {
          notes: [
            [8, '`$method` = اسم الـ method المطلوبة، `$args` = الـ arguments كـ array.', '`$method` is the requested name; `$args` is the argument list as an array.'],
            [15, 'بنفك الـ args بـ spread ونمررها للـ object الحقيقي.', 'Spread the args and forward to the real object.'],
            [16, '`finally` يضمن إن القياس يتطبع حتى لو حصل exception.', '`finally` guarantees timing is logged even if an exception is thrown.'],
            [27, 'facade صغير: النداء الـ static بيتحول لـ instance call. `now()` private، فـ `Clock::now()` من بره بيروح لـ `__callStatic`.', 'A mini facade: the static call becomes an instance call. `now()` is private, so `Clock::now()` from outside hits `__callStatic`.'],
          ],
          output: `
            count took 0.00ms
            3
            2026-11-30
          `,
        }),
        diagram(`
          sequenceDiagram
            participant C as Caller
            participant F as "Cache facade"
            participant A as "Container"
            participant R as "CacheManager"
            C->>F: Cache::get('k')
            F->>F: __callStatic('get', ['k'])
            F->>A: resolve('cache')
            A-->>F: CacheManager instance
            F->>R: get('k')
            R-->>C: value
        `, t('الـ Laravel facades مبنية على `__callStatic`.', 'Laravel facades are built on `__callStatic`.')),
      ]),
      sec('tostring-invoke-clone', t('__toString و __invoke و __clone', '__toString, __invoke and __clone'), [
        code('php', `
          <?php
          declare(strict_types=1);

          final class Address
          {
              public function __construct(public string $city) {}
          }

          final class Customer implements Stringable
          {
              public function __construct(
                  public string $name,
                  public Address $address,
              ) {}

              public function __toString(): string
              {
                  return "{$this->name} ({$this->address->city})";
              }

              public function __clone(): void
              {
                  $this->address = clone $this->address;
              }
          }

          final class IsAdult
          {
              public function __invoke(int $age): bool { return $age >= 18; }
          }

          $a = new Customer('Omar', new Address('Cairo'));
          $b = clone $a;
          $b->address->city = 'Alex';
          echo $a, ' | ', $b, PHP_EOL;

          print_r(array_filter([12, 20, 30, 15], new IsAdult()));
        `, {
          notes: [
            [9, 'أي class فيها `__toString` بتعمل implement لـ `Stringable` أوتوماتيك (PHP 8+)، بس كتابتها صريحة أوضح.', 'Any class with `__toString` implicitly implements `Stringable` (PHP 8+); writing it explicitly is clearer.'],
            [21, 'الـ `clone` الافتراضي shallow: الـ object الداخلي متشارك. هنا بنعمل deep clone للـ `Address`.', 'Default `clone` is shallow: nested objects are shared. Here we deep-clone `Address`.'],
            [27, '`__invoke` بيخلي الـ object callable — ينفع يتبعت لأي function بتستنى `callable`.', '`__invoke` makes the object callable, so it can be passed anywhere a `callable` is expected.'],
            [35, 'من غير `__clone`، `$a` كانت هتبقى Alex هي كمان.', 'Without `__clone`, `$a` would also show Alex.'],
          ],
          output: `
            Omar (Cairo) | Omar (Alex)
            Array
            (
                [1] => 20
                [2] => 30
            )
          `,
        }),
        tip(
          "الـ `__invoke` هو أساس الـ single-action controllers في Laravel (`Route::post('/orders', PlaceOrderController::class)`) والـ Action classes.",
          '`__invoke` powers single-action controllers in Laravel (`Route::post(\'/orders\', PlaceOrderController::class)`) and Action classes.',
        ),
      ]),
      sec('serialization', t('الـ Serialization hooks', 'Serialization hooks'), [
        p(
          "لما object يتعمله `serialize()` (مثلا Laravel وهو بيحط Job في الـ queue)، ممكن تتحكم في إيه اللي يتحفظ بـ `__serialize` وإزاي يرجع بـ `__unserialize`. دول بديل أحسن من `__sleep`/`__wakeup` القدام ومن الـ `Serializable` interface اللي بقى deprecated.",
          'When an object is `serialize()`d (e.g. Laravel pushing a Job onto a queue), you control what is stored with `__serialize` and how it is restored with `__unserialize`. They replace the older `__sleep`/`__wakeup` and the deprecated `Serializable` interface.',
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          final class ReportJob
          {
              private ?PDO $db = null;

              public function __construct(public int $userId) {}

              public function __serialize(): array
              {
                  return ['userId' => $this->userId];
              }

              public function __unserialize(array $data): void
              {
                  $this->userId = $data['userId'];
              }
          }

          $payload = serialize(new ReportJob(7));
          echo $payload, PHP_EOL;
          var_dump(unserialize($payload)->userId);
        `, {
          notes: [
            [6, 'الـ connection مينفعش تتعمل serialize — resource خارجي.', 'A connection cannot be serialized — it is an external resource.'],
            [12, 'بنحفظ الـ ID بس، مش الـ object كله. نفس فكرة `SerializesModels` في Laravel.', 'We store only the ID, not the whole object — the same idea as Laravel\'s `SerializesModels`.'],
          ],
          output: `
            O:9:"ReportJob":1:{s:6:"userId";i:7;}
            int(7)
          `,
        }),
        warn(
          "أبدا متعملش `unserialize()` على input جاي من المستخدم: ممكن يعمل object injection ويشغّل `__destruct`/`__wakeup` في classes تانية (POP chains). استخدم JSON، أو `unserialize($s, ['allowed_classes' => false])`.",
          'Never `unserialize()` user input: it enables object injection that triggers `__destruct`/`__wakeup` in other classes (POP chains). Use JSON, or `unserialize($s, [\'allowed_classes\' => false])`.',
        ),
      ]),
      sec('tradeoffs', t('التمن: إمتى تبعد عن الـ magic', 'The cost: when to avoid magic'), [
        ul(
          ['الـ IDE والـ PHPStan مش شايفين الـ properties/methods دي. الحل الجزئي: `@property` و `@method` في الـ docblock.', 'IDEs and PHPStan cannot see these properties/methods. Partial fix: `@property` and `@method` docblock tags.'],
          ['أبطأ من الوصول المباشر (نداء function زيادة في كل مرة).', 'Slower than direct access (an extra function call every time).'],
          ['الـ typos بتبقى runtime bugs بدل compile errors لو مارميتش exception.', 'Typos become runtime bugs instead of early errors unless you throw.'],
          ['الكود بيبقى صعب يتتبع: "الـ method دي جاية منين؟"', 'Code becomes hard to trace: "where is this method defined?"'],
        ),
        mistake(
          "إنك تستخدم `__get`/`__set` عشان تعمل getters/setters لكل property. في PHP 8.4 فيه property hooks، وقبلها `readonly` + methods صريحة أوضح بكتير (شوف [[php-oop-encapsulation]]).",
          'Using `__get`/`__set` to fake getters/setters for every property. PHP 8.4 has property hooks, and before that `readonly` plus explicit methods is far clearer (see [[php-oop-encapsulation]]).',
        ),
        mistake(
          "`__toString` بترمي exception أو بترجع non-string. من PHP 8 الـ exceptions مسموحة، بس الـ return type لازم يبقى `string`.",
          '`__toString` returning a non-string. Since PHP 8 exceptions are allowed inside it, but the return type must be `string`.',
        ),
        best(
          "استخدم الـ magic في الـ infrastructure (ORM، proxies، facades) مش في الـ domain code بتاعك. ووثّقها بـ `@property`/`@method` عشان الأدوات تفهمها.",
          'Use magic in infrastructure (ORMs, proxies, facades), not in your domain code — and document it with `@property`/`@method` so tooling understands it.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('عندك `public string $name;` معرّفة و `__get` موجودة. `$obj->name` هينادي `__get`؟', 'A class declares `public string $name;` and has `__get`. Does `$obj->name` call `__get`?'),
        options: [t('أيوه دايما', 'Yes, always'), t('لأ، الـ property accessible فبيتوصلها مباشرة', 'No, the property is accessible so it is read directly'), t('بس لو قيمتها null', 'Only if its value is null')],
        answer: 1,
        explanation: t('الـ `__get` بيشتغل بس للـ properties المش موجودة أو المش visible. (استثناء: property typed ومعمولها `unset` وهي uninitialized.)', '`__get` fires only for missing or inaccessible properties. (Edge case: a typed property that was explicitly `unset`.)'),
        difficulty: 'intermediate',
      },
      {
        q: t('`clone $order` و `$order` فيه `Customer` object. بعد الـ clone، الـ customer...', 'You `clone $order`, which holds a `Customer` object. After cloning, the customer is...'),
        options: [t('متشارك بين الاتنين إلا لو عملت `__clone`', 'Shared by both unless you implement `__clone`'), t('متنسخ deep أوتوماتيك', 'Automatically deep-copied'), t('بيبقى null', 'Set to null')],
        answer: 0,
        explanation: t('الـ clone الافتراضي shallow؛ الـ nested objects references.', 'Default cloning is shallow; nested objects are shared references.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي magic method بيخلي `array_map($obj, $list)` يشتغل؟', 'Which magic method lets `array_map($obj, $list)` work?'),
        options: ['`__call`', '`__invoke`', '`__toString`', '`__callStatic`'],
        answer: 1,
        explanation: t('`__invoke` بيخلي الـ object callable.', '`__invoke` makes the object callable.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `unserialize()` على cookie من المستخدم خطر؟', 'Why is `unserialize()` on a user cookie dangerous?'),
        options: [t('بطيء', 'It is slow'), t('ممكن يعمل objects من أي class ويشغل magic methods فيها', 'It can instantiate arbitrary classes and trigger their magic methods'), t('مش بيدعم UTF-8', 'It lacks UTF-8 support')],
        answer: 1,
        explanation: t('ده اسمه PHP Object Injection.', 'This is PHP Object Injection.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Query builder fluent بـ __call', 'A fluent query builder with __call'),
        difficulty: 'intermediate',
        requirements: [
          t('`$q->whereName(\'Ali\')->whereCity(\'Giza\')` يضيف شروط `name = ?` و `city = ?`', '`$q->whereName(\'Ali\')->whereCity(\'Giza\')` adds `name = ?` and `city = ?` conditions'),
          t('`toSql()` يرجع الـ SQL و `bindings()` يرجع القيم', '`toSql()` returns the SQL and `bindings()` the values'),
          t('أي method مش بتبدأ بـ `where` ترمي `BadMethodCallException`', 'Any method not starting with `where` throws `BadMethodCallException`'),
        ],
        hints: [t('حوّل `CityName` لـ `city_name` بـ `preg_replace`.', 'Convert `CityName` to `city_name` with `preg_replace`.')],
        expected: t('`select * from users where name = ? and city = ?` مع `[\'Ali\', \'Giza\']`', '`select * from users where name = ? and city = ?` with `[\'Ali\', \'Giza\']`'),
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

final class Query
{
    private array $wheres = [];
    private array $bindings = [];

    public function __construct(private string $table) {}

    public function __call(string $method, array $args): static
    {
        if (!str_starts_with($method, 'where') || count($args) !== 1) {
            throw new BadMethodCallException("Unknown method {$method}");
        }
        $column = strtolower(preg_replace('/(?<!^)[A-Z]/', '_$0', substr($method, 5)));
        $this->wheres[] = "{$column} = ?";
        $this->bindings[] = $args[0];
        return $this;
    }

    public function toSql(): string
    {
        $sql = "select * from {$this->table}";
        return $this->wheres ? $sql . ' where ' . implode(' and ', $this->wheres) : $sql;
    }

    public function bindings(): array { return $this->bindings; }
}

$q = (new Query('users'))->whereName('Ali')->whereCity('Giza');
echo $q->toSql(), PHP_EOL;
print_r($q->bindings());`,
        },
        explanation: t('`__call` بيلقط أي `whereX`، بيحول الاسم لـ column، وبيرجع `$this` للـ chaining. القيم بتتفصل عن الـ SQL عشان الـ prepared statements.', '`__call` catches any `whereX`, derives the column, and returns `$this` for chaining. Values stay separate from SQL for prepared statements.'),
      },
    ],
    interview: [
      {
        q: t('إزاي Laravel facades شغالة تحت الغطا؟', 'How do Laravel facades work under the hood?'),
        a: t(
          "الـ facade class فيها `getFacadeAccessor()` بترجع key في الـ container. لما تنادي `Cache::get()`، الـ static method مش موجودة فـ `__callStatic` بيشتغل، بيعمل resolve للـ object من الـ container (ويعمله cache)، وبينادي عليه `get()` كـ instance method. عشان كده الـ facades قابلة للـ mocking بـ `Cache::shouldReceive()`.",
          'A facade class defines `getFacadeAccessor()` returning a container key. Calling `Cache::get()` hits `__callStatic` because no such static method exists; it resolves (and caches) the underlying instance from the container and calls `get()` on it. That is why facades are mockable via `Cache::shouldReceive()`.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إيه الفرق بين shallow و deep clone، وإمتى تحتاج `__clone`؟', 'Shallow vs deep clone — when do you need `__clone`?'),
        a: t(
          "`clone` بينسخ الـ properties، بس الـ objects جواه بتتنسخ كـ handles، فالنسختين بيشاوروا على نفس الـ nested object. لو الـ object mutable ومحتاج نسخة مستقلة (مثلا `Order` فيه `Address`)، تعمل `__clone` وتعمل `clone` للـ nested objects. لو كل حاجة immutable مش محتاج.",
          '`clone` copies properties, but nested objects are copied as handles, so both copies point to the same nested object. If nested state is mutable and must be independent (e.g. an `Order` with an `Address`), implement `__clone` and clone the nested objects. With immutable objects you do not need it.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه ممكن تقول إن الـ magic methods "code smell" في الـ domain layer؟', 'Why might magic methods be a code smell in the domain layer?'),
        a: t(
          "لأنها بتخبي الـ API: الـ IDE والـ static analysis مش شايفينها، الـ typos بتبان runtime، والـ refactoring صعب. الـ domain محتاج API صريح وtype-safe. الـ magic مكانها الـ infrastructure زي ORM أو proxy.",
          'They hide the API: IDEs and static analysis cannot see it, typos surface at runtime, and refactoring is harder. The domain needs an explicit, type-safe API; magic belongs in infrastructure such as ORMs or proxies.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['php-oop-classes-objects', 'php-oop-encapsulation', 'php-oop-static-traits', 'php-oop-dependency-injection', 'laravel'],
    realWorld: [
      t('Eloquent: `$user->posts` و `User::whereEmail($e)` كلهم `__get` و `__call`/`__callStatic`.', 'Eloquent: `$user->posts` and `User::whereEmail($e)` are all `__get` and `__call`/`__callStatic`.'),
      t('Laravel facades (`Cache`, `DB`, `Route`) مبنية على `__callStatic`.', 'Laravel facades (`Cache`, `DB`, `Route`) are built on `__callStatic`.'),
      t('Doctrine بيعمل proxy classes للـ lazy loading بتستخدم magic methods.', 'Doctrine generates lazy-loading proxy classes that rely on magic methods.'),
    ],
  },
];

export default lessons;
