import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-php',
    title: t('أسئلة إنترفيو: PHP الحديثة', 'Interview Questions: Modern PHP'),
    summary: t(
      'الـ request lifecycle و PHP-FPM، الـ type system و strict_types، الـ == vs ===، الـ references، الـ OOP (interfaces، traits، abstract، static)، الـ enums والـ readonly، الـ Composer و PSRs، والأمان.',
      'The request lifecycle and PHP-FPM, the type system and strict_types, == vs ===, references, OOP (interfaces, traits, abstract, static), enums and readonly, Composer and PSRs, and security.',
    ),
    difficulty: 'intermediate',
    minutes: 26,
    group: t('اللغات', 'Languages'),
    prerequisites: ['php', 'php-oop'],
    objectives: [
      t('تشرح موديل التنفيذ في PHP (shared-nothing) وأثره على التصميم', 'Explain PHP\'s execution model (shared-nothing) and its design implications'),
      t('تستخدم مميزات PHP 8.x (enums، readonly، match، named args) وتعرف إمتى', 'Use PHP 8.x features (enums, readonly, match, named arguments) and know when'),
      t('تتجنب أشهر أفخاخ اللغة (type juggling، references في foreach)', 'Avoid the language\'s classic traps (type juggling, references in foreach)'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          "إنترفيوهات PHP بتشوف هل انت فاكر PHP بتاعة 2010 ولا PHP 8 الحديثة. ركّز على الـ types، الـ OOP، والـ ecosystem (Composer، PSR). راجع [[php]] و [[php-oop]] و [[interview-prep-laravel]].",
          'PHP interviews check whether you remember 2010 PHP or modern PHP 8. Focus on types, OOP and the ecosystem (Composer, PSRs). Review [[php]], [[php-oop]] and [[interview-prep-laravel]].',
        ),
        table(
          [t('الإصدار', 'Version'), t('أهم إضافة بتتسأل عنها', 'Most-asked addition')],
          ['PHP 7.4', 'Typed properties, arrow functions `fn()`'],
          ['PHP 8.0', 'Named args, `match`, nullsafe `?->`, constructor promotion, union types, JIT'],
          ['PHP 8.1', 'Enums, `readonly` properties, fibers, `never`, first-class callables'],
          ['PHP 8.2', '`readonly` classes, DNF types, deprecated dynamic properties'],
          ['PHP 8.3 / 8.4', 'Typed class constants, `#[\\Override]` / property hooks, asymmetric visibility'],
        ),
        tip(
          'لو اتسألت عن PHP قديمة (`mysql_*`، `register_globals`)، قول إنها اتشالت وإيه البديل الحديث. ده بيوري إنك متابع.',
          'If asked about old PHP (`mysql_*`, `register_globals`), say they were removed and name the modern replacement. It shows you keep up.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('إيه اللي بيحصل لما request يوصل لتطبيق PHP؟', 'What happens when a request reaches a PHP application?'),
        a: t(
          "Nginx بيستقبل الـ request ويمرره لـ **PHP-FPM** عبر FastCGI. FPM عنده pool من الـ worker processes؛ worker فاضي بياخد الـ request، يشغل `public/index.php` (front controller)، يعمل bootstrap للـ autoloader والـ framework، ينفذ، يرجع الـ response، و**يرمي كل الـ state** — ده موديل **shared-nothing**: مفيش memory مشتركة بين الـ requests. الميزة: مفيش memory leaks بتتراكم ومفيش state يتسرب بين اليوزرز، والـ crash بيأثر على request واحد. العيب: bootstrap في كل request ⇒ **OPcache** بيحتفظ بالـ bytecode المترجم في shared memory عشان مايعيدش parsing. وفيه runtimes زي **Laravel Octane / FrankenPHP / RoadRunner** بتخلي التطبيق في الـ memory بين الـ requests للسرعة، بس ساعتها لازم تاخد بالك من الـ static state.",
          'Nginx receives the request and passes it to **PHP-FPM** over FastCGI. FPM has a pool of worker processes; a free worker takes the request, runs `public/index.php` (the front controller), bootstraps the autoloader and framework, executes, returns the response, and **discards all state** — the **shared-nothing** model: no memory shared between requests. Benefit: no accumulating memory leaks, no state leaking between users, and a crash affects one request. Downside: bootstrap on every request => **OPcache** keeps compiled bytecode in shared memory to skip re-parsing. Runtimes like **Laravel Octane / FrankenPHP / RoadRunner** keep the app in memory between requests for speed, but then you must watch static state.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تظبط `pm.max_children`؟', 'How do you tune `pm.max_children`?')],
        mistakes: [t('تخزين بيانات يوزر في static property تحت Octane', 'Storing user data in a static property under Octane')],
      },
      {
        q: t('`==` vs `===` في PHP، وإيه اللي اتغير في PHP 8؟', '`==` vs `===` in PHP, and what changed in PHP 8?'),
        a: t(
          "`===` بيقارن القيمة **والنوع** من غير تحويل. `==` بيعمل **type juggling**. قبل PHP 8: `0 == 'abc'` كانت `true` (الـ string بيتحول لـ 0) — ثغرة مشهورة في مقارنة tokens. في **PHP 8** المقارنة بين رقم و string غير رقمي بتحول الرقم لـ string فبقت `false`. لسه فيه أفخاخ: `'1e3' == '1000'` true (numeric strings)، `null == false` true، `[] == false` true. القاعدة: استخدم `===` دايمًا، و `in_array($x, $arr, true)` (الـ strict flag)، و `hash_equals()` لمقارنة الـ secrets (constant-time ضد timing attacks).",
          '`===` compares value **and type** with no conversion. `==` performs **type juggling**. Before PHP 8: `0 == \'abc\'` was `true` (the string became 0) — a famous token-comparison vulnerability. In **PHP 8**, comparing a number with a non-numeric string casts the number to a string, so it is `false`. Traps remain: `\'1e3\' == \'1000\'` is true (numeric strings), `null == false` is true, `[] == false` is true. Rule: always use `===`, `in_array($x, $arr, true)` (the strict flag), and `hash_equals()` for comparing secrets (constant-time against timing attacks).',
        ),
        level: 'beginner',
        kind: 'concept',
        code: { lang: 'php', code: `<?php
var_dump(0 == 'abc');          // PHP 8: false (PHP 7: true)
var_dump('1e3' == '1000');     // true  - both numeric strings
var_dump(in_array('abc', [0]));        // PHP 8: false
var_dump(in_array('1', [1], true));    // false - strict
var_dump(hash_equals($expected, $given)); // timing-safe` },
        followUps: [t('`switch` بيستخدم `==` ولا `===`؟ و `match`؟', 'Does `switch` use `==` or `===`? And `match`?')],
        mistakes: [t('`if ($token == $_GET[\'token\'])` لمقارنة secrets', '`if ($token == $_GET[\'token\'])` for secret comparison')],
      },
      {
        q: t('إيه فايدة `declare(strict_types=1)`؟ وبيأثر على إيه بالظبط؟', 'What does `declare(strict_types=1)` do, and what exactly does it affect?'),
        a: t(
          "من غيره، PHP بتعمل coercion للـ scalar arguments: function بتاخد `int` وبعتلها `'5'` ⇒ بتتحول لـ 5 بهدوء. مع `strict_types=1` بيرمي `TypeError`. النقطة المهمة: بيتطبق على **الـ calls اللي في الملف اللي فيه الـ declare** (الـ caller)، مش على الملف اللي فيه تعريف الـ function. كمان بيأثر على الـ return types في الملف ده. مابيأثرش على الـ comparisons (`==`) ولا على الـ arithmetic. الـ best practice: حطه أول سطر في كل ملف، ومع static analysis (PHPStan/Psalm) بتقرب من type safety حقيقية.",
          'Without it, PHP coerces scalar arguments: a function taking `int` receiving `\'5\'` silently becomes 5. With `strict_types=1` it throws a `TypeError`. The key point: it applies to **calls made from the file containing the declare** (the caller), not to the file defining the function. It also affects return types in that file. It does not affect comparisons (`==`) or arithmetic. Best practice: put it on the first line of every file and pair it with static analysis (PHPStan/Psalm) to approach real type safety.',
        ),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'php', code: `<?php
declare(strict_types=1);

function addVat(int $piastres): int {
    return intdiv($piastres * 114, 100);
}

addVat(1000);    // 1140
addVat('1000');  // TypeError: must be of type int, string given` },
        followUps: [t('`int|string` union types و `mixed` إمتى تستخدمهم؟', 'When do you use `int|string` union types and `mixed`?')],
        mistakes: [t('الاعتقاد إن strict_types بيأثر على الكود اللي بينادي الـ function من ملف تاني', 'Believing strict_types affects callers in other files')],
      },
      {
        q: t('Interface vs abstract class vs trait؟', 'Interface vs abstract class vs trait?'),
        a: t(
          "**Interface**: contract بس (methods signatures و constants)، class تقدر تعمل implement لكتير منهم — للـ polymorphism و DI (`PaymentGateway`). **Abstract class**: implementation جزئي + state + abstract methods، وراثة واحدة بس — لما فيه سلوك مشترك حقيقي وعلاقة \"is-a\" (Template Method). **Trait**: copy-paste على مستوى اللغة — methods وproperties بتتحقن في الـ class (horizontal reuse)، مش type (مش ممكن تعمل type-hint بـ trait). Traits مفيدة لسلوك صغير مشترك (`HasUuid`, `SoftDeletes` في Laravel)، بس الإفراط فيها بيعمل hidden coupling وconflicts (بنحلها بـ `insteadof` و `as`).",
          '**Interface**: a contract only (method signatures and constants); a class can implement many — for polymorphism and DI (`PaymentGateway`). **Abstract class**: partial implementation + state + abstract methods, single inheritance only — when there is real shared behavior and an "is-a" relationship (Template Method). **Trait**: language-level copy-paste — methods and properties injected into the class (horizontal reuse), not a type (you cannot type-hint a trait). Traits suit small shared behaviors (`HasUuid`, `SoftDeletes` in Laravel), but overuse creates hidden coupling and conflicts (resolved with `insteadof` and `as`).',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي trait تفرض على الـ class إنها تعمل implement لـ method؟', 'How can a trait force the using class to implement a method?')],
        mistakes: [t('استخدام trait كبديل للـ dependency injection', 'Using a trait as a substitute for dependency injection')],
      },
      {
        q: t('اكتب value object لـ Money باستخدام مميزات PHP 8.1+.', 'Write a Money value object using PHP 8.1+ features.'),
        a: t(
          "Value object: immutable، متساوي بالقيمة، وvalid دايمًا. نستخدم **constructor promotion** و **`readonly`** (8.1، أو `readonly class` في 8.2) و **enum** للعملة و validation في الـ constructor. أي عملية بترجع instance جديدة (`with`-style). الفلوس integer بأصغر وحدة. ده بيمنع bugs زي جمع جنيه على دولار.",
          'A value object is immutable, equal by value, and always valid. We use **constructor promotion**, **`readonly`** (8.1, or `readonly class` in 8.2), an **enum** for currency, and validation in the constructor. Every operation returns a new instance (`with`-style). Money is an integer in minor units. This prevents bugs like adding EGP to USD.',
        ),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'php', code: `<?php
declare(strict_types=1);

enum Currency: string {
    case EGP = 'EGP';
    case USD = 'USD';
}

final readonly class Money {
    public function __construct(
        public int $amount,          // minor units (piastres)
        public Currency $currency,
    ) {
        if ($amount < 0) throw new InvalidArgumentException('Negative money');
    }

    public function add(Money $other): self {
        if ($other->currency !== $this->currency) {
            throw new LogicException('Currency mismatch');
        }
        return new self($this->amount + $other->amount, $this->currency);
    }

    public function equals(Money $o): bool {
        return $o->amount === $this->amount && $o->currency === $this->currency;
    }
}

$total = (new Money(1500, Currency::EGP))->add(new Money(250, Currency::EGP));
echo $total->amount; // 1750` },
        followUps: [t('الفرق بين pure enum و backed enum؟ و `Currency::from()` vs `tryFrom()`؟', 'Pure vs backed enums? `Currency::from()` vs `tryFrom()`?')],
        mistakes: [t('setters على value object', 'Setters on a value object')],
      },
      {
        q: t('إيه الـ output؟ `foreach` بـ reference وبعدين `foreach` عادي على نفس الـ array.', 'What is the output? A by-reference `foreach` followed by a normal `foreach` on the same array.'),
        a: t(
          "ده فخ كلاسيكي. بعد أول loop، `$v` لسه **reference لآخر عنصر**. التاني loop بيكتب كل قيمة في `$v` يعني في آخر عنصر، فآخر عنصر بيتغير مع كل iteration، وفي الآخر بياخد قيمة العنصر قبله. الحل: `unset($v)` بعد أي foreach بـ reference، أو الأحسن: متستخدمش references — استخدم `array_map` أو اكتب بالـ key `$arr[$k] = ...`.",
          'A classic trap. After the first loop, `$v` is still **a reference to the last element**. The second loop writes each value into `$v`, i.e. into the last element, so the last element changes on every iteration and finally takes the value of the one before it. Fix: `unset($v)` after any by-reference foreach, or better: avoid references — use `array_map` or assign by key `$arr[$k] = ...`.',
        ),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'php', code: `<?php
$arr = [1, 2, 3];
foreach ($arr as &$v) { $v *= 10; }   // [10, 20, 30], $v -> &$arr[2]
foreach ($arr as $v) {}               // writes into $arr[2] each step
print_r($arr);                        // [10, 20, 20]

// Fix
foreach ($arr as &$v) { $v *= 10; }
unset($v);` },
        followUps: [t('الـ objects بتتبعت by reference في PHP؟ (لأ: الـ handle بيتبعت by value)', 'Are objects passed by reference in PHP? (No: the handle is passed by value)')],
        mistakes: [t('القول إن الـ objects بتتبعت by reference زي `&`', 'Saying objects are passed by reference like `&`')],
      },
      {
        q: t('Composer: إيه دور `composer.lock` و الـ autoloading و PSR-4؟', 'Composer: what are `composer.lock`, autoloading and PSR-4 for?'),
        a: t(
          "`composer.json` فيه الـ constraints (`^10.2` يعني >=10.2 <11). `composer.lock` فيه **النسخ الدقيقة** اللي اتسطبت + hashes ⇒ لازم يتعمله commit في التطبيقات عشان كل البيئات تبقى متطابقة؛ `composer install` بيقرا الـ lock، `composer update` بيحدثه. **PSR-4** بيربط namespace بفولدر (`App\\` ⇒ `src/`) فالـ autoloader يلاقي `App\\Billing\\Invoice` في `src/Billing/Invoice.php` من غير `require`. في production: `composer install --no-dev --optimize-autoloader` (classmap). PSRs تانية مهمة: PSR-12 (style)، PSR-7/15 (HTTP messages/middleware)، PSR-3 (logger)، PSR-11 (container).",
          '`composer.json` holds constraints (`^10.2` means >=10.2 <11). `composer.lock` holds the **exact installed versions** + hashes => commit it for applications so every environment matches; `composer install` reads the lock, `composer update` changes it. **PSR-4** maps a namespace to a folder (`App\\\\` => `src/`) so the autoloader finds `App\\\\Billing\\\\Invoice` in `src/Billing/Invoice.php` without `require`. In production: `composer install --no-dev --optimize-autoloader` (classmap). Other key PSRs: PSR-12 (style), PSR-7/15 (HTTP messages/middleware), PSR-3 (logger), PSR-11 (container).',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه الـ libraries غالبًا مابتعملش commit للـ lock؟', 'Why do libraries usually not commit the lock file?')],
        mistakes: [t('تشغيل `composer update` على سيرفر الـ production', 'Running `composer update` on the production server')],
      },
      {
        q: t('إزاي تحمي تطبيق PHP من SQL injection و XSS و password leaks؟', 'How do you protect a PHP app from SQL injection, XSS and password leaks?'),
        a: t(
          "**SQL injection**: **prepared statements** دايمًا (PDO مع placeholders، و `PDO::ATTR_EMULATE_PREPARES => false`)؛ أسماء الأعمدة والـ ORDER BY مش ممكن تتعمل bind ⇒ whitelist. **XSS**: escape وقت الـ output حسب الـ context: `htmlspecialchars($s, ENT_QUOTES, 'UTF-8')` في HTML (Blade `{{ }}` بيعملها)، و CSP header كطبقة تانية. **Passwords**: `password_hash()` (bcrypt/argon2id) و `password_verify()`، و `password_needs_rehash()` لما تغير الـ cost — أبدًا md5/sha1. كمان: `session_regenerate_id(true)` بعد الـ login، و cookies بـ `HttpOnly; Secure; SameSite`، و CSRF tokens للـ forms.",
          '**SQL injection**: always **prepared statements** (PDO with placeholders, and `PDO::ATTR_EMULATE_PREPARES => false`); column names and ORDER BY cannot be bound => whitelist them. **XSS**: escape at output time per context: `htmlspecialchars($s, ENT_QUOTES, \'UTF-8\')` in HTML (Blade `{{ }}` does it), plus a CSP header as a second layer. **Passwords**: `password_hash()` (bcrypt/argon2id) and `password_verify()`, with `password_needs_rehash()` when changing cost — never md5/sha1. Also: `session_regenerate_id(true)` after login, cookies with `HttpOnly; Secure; SameSite`, and CSRF tokens on forms.',
        ),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'php', code: `<?php
$stmt = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = :email');
$stmt->execute(['email' => $email]);
$user = $stmt->fetch();

if ($user && password_verify($password, $user['password_hash'])) {
    session_regenerate_id(true);
    $_SESSION['uid'] = $user['id'];
}

$sort = in_array($_GET['sort'] ?? '', ['name', 'created_at'], true) ? $_GET['sort'] : 'id';` },
        followUps: [t('ليه `addslashes` مش حماية كافية؟', 'Why is `addslashes` not adequate protection?')],
        mistakes: [t('escape وقت الحفظ في الداتابيز بدل وقت العرض', 'Escaping when saving to the DB instead of at output')],
      },
      {
        q: t('`static` vs `self` في PHP؟ (late static binding)', '`static` vs `self` in PHP? (late static binding)'),
        a: t(
          "`self::` بيشاور على الـ class اللي **الكود مكتوب فيه** (compile-time). `static::` بيشاور على الـ class اللي **اتنادى** فعلا (runtime) — ده الـ late static binding. مهم في الـ factories والـ fluent APIs في الـ base classes: `return new static()` في parent بيرجع instance من الـ child. Laravel Eloquent بيعتمد عليه (`User::create()` و `Post::query()` من `Model`). وفي return types: `: static` معناها نفس الـ class اللي اتنادى.",
          '`self::` refers to the class **where the code is written** (compile time). `static::` refers to the class **actually called** (runtime) — late static binding. It matters in factories and fluent APIs on base classes: `return new static()` in a parent returns an instance of the child. Laravel Eloquent relies on it (`User::create()` and `Post::query()` from `Model`). In return types, `: static` means the same class that was called.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'php', code: `<?php
class Model {
    public static function make(): static { return new static(); }
    public static function makeSelf(): self { return new self(); }
}
class User extends Model {}

echo get_class(User::make());     // User
echo get_class(User::makeSelf()); // Model` },
        followUps: [t('ليه الـ static methods بتصعّب الـ testing؟', 'Why do static methods make testing harder?')],
        mistakes: [t('استخدام `self` في base class فالـ subclasses ترجع النوع الغلط', 'Using `self` in a base class so subclasses return the wrong type')],
      },
    ],
    related: ['php', 'php-oop', 'laravel', 'security', 'interview-prep-laravel'],
    realWorld: [
      t('أغلب تطبيقات PHP الحديثة شغالة على Nginx + PHP-FPM + OPcache، و Octane/FrankenPHP بيكتسبوا انتشار للـ APIs عالية الـ throughput.', 'Most modern PHP apps run on Nginx + PHP-FPM + OPcache, with Octane/FrankenPHP gaining ground for high-throughput APIs.'),
      t('PHPStan على level عالي في الـ CI بقى معيار في فرق PHP الجادة.', 'PHPStan at a high level in CI has become standard in serious PHP teams.'),
    ],
  },
];
export default lessons;
