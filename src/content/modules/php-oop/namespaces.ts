import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const features = t('مميزات اللغة', 'Language Features');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-oop-namespaces-autoloading
  {
    id: 'php-oop-namespaces-autoloading',
    title: t('الـ Namespaces والـ Autoloading', 'Namespaces and Autoloading'),
    summary: t(
      'إزاي تنظم الـ classes في namespaces من غير تصادم أسماء، وإزاي PHP بتحمّل الـ class file لوحدها أول ما تحتاجه بـ `spl_autoload_register` و PSR-4 و Composer.',
      'How to organize classes into namespaces without name collisions, and how PHP loads a class file on demand via `spl_autoload_register`, PSR-4 and Composer.',
    ),
    difficulty: 'intermediate',
    minutes: 16,
    group: features,
    prerequisites: ['php-oop-static-traits'],
    objectives: [
      t('تعرّف namespace وتستخدم `use` و aliases صح', 'Declare a namespace and use `use` statements and aliases correctly'),
      t('تفهم إزاي PHP بتحل اسم الـ class (qualified vs unqualified vs fully qualified)', 'Understand how PHP resolves class names (unqualified, qualified, fully qualified)'),
      t('تكتب autoloader بسيط بـ `spl_autoload_register`', 'Write a simple autoloader with `spl_autoload_register`'),
      t('تربط namespace بفولدر بـ PSR-4 في `composer.json`', 'Map a namespace to a directory with PSR-4 in `composer.json`'),
    ],
    sections: [
      sec('why', t('ليه محتاجين namespaces؟', 'Why do we need namespaces?'), [
        p(
          "تخيل إنك عندك class اسمها `User` في الكود بتاعك، ونزلت package برضه فيها class اسمها `User`. من غير namespaces الاتنين هيتخانقوا: `Cannot declare class User, because the name is already in use`. الـ namespace زي اسم العيلة: `App\\Models\\User` غير `Vendor\\Billing\\User`، زي ما \"أحمد محمد\" غير \"أحمد علي\".",
          'Imagine you have a `User` class, and you install a package that also ships a `User` class. Without namespaces they collide: `Cannot declare class User, because the name is already in use`. A namespace is like a family name: `App\\Models\\User` is different from `Vendor\\Billing\\User`.',
        ),
        code('php', `
          <?php
          // src/Models/User.php
          declare(strict_types=1);

          namespace App\\Models;

          final class User
          {
              public function __construct(public readonly string $email) {}
          }
        `, {
          notes: [
            [5, 'الـ `namespace` لازم تكون أول statement بعد `declare`. كل الـ classes في الملف بقت تحت `App\\Models`.', '`namespace` must be the first statement after `declare`. Every class in the file now lives under `App\\Models`.'],
            [7, 'الاسم الكامل (FQCN) دلوقتي `App\\Models\\User`.', 'The fully qualified class name (FQCN) is now `App\\Models\\User`.'],
          ],
        }),
        info(
          "الـ namespace مش فولدر. هو مجرد prefix للاسم. لكن الـ convention (PSR-4) بتخلي الـ namespace يطابق مسار الفولدر عشان الـ autoloader يلاقي الملف.",
          'A namespace is not a directory — it is just a name prefix. The convention (PSR-4) makes the namespace mirror the folder path so the autoloader can find the file.',
        ),
      ]),
      sec('resolution', t('إزاي PHP بتحل الأسماء', 'How PHP resolves names'), [
        p(
          "جوه ملف عنده `namespace App\\Http;`، لما تكتب اسم class، PHP بتحله بتلات طرق حسب شكل الاسم:",
          'Inside a file with `namespace App\\Http;`, PHP resolves a class name in three ways depending on its shape:',
        ),
        table(
          [t('الشكل', 'Form'), t('مثال', 'Example'), t('بيتحل لـ', 'Resolves to')],
          ['Unqualified', '`new Request()`', '`App\\Http\\Request` ' ],
          ['Qualified', '`new Middleware\\Auth()`', '`App\\Http\\Middleware\\Auth`'],
          ['Fully qualified', '`new \\DateTimeImmutable()`', '`DateTimeImmutable` (global)'],
          [t('بعد `use`', 'After `use`'), '`use App\\Models\\User;` → `new User()`', '`App\\Models\\User`'],
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          namespace App\\Http\\Controllers;

          use App\\Models\\User;
          use App\\Services\\Mailer as AppMailer;
          use function App\\Support\\money_format;
          use const App\\Support\\VAT_RATE;

          final class RegisterController
          {
              public function __invoke(string $email): string
              {
                  $user = new User($email);
                  $at = new \\DateTimeImmutable('2026-01-01');
                  (new AppMailer())->welcome($user);
                  return $user::class . ' @ ' . $at->format('Y') . ' vat=' . VAT_RATE;
              }
          }
        `, {
          notes: [
            [6, '`use` بيعمل alias قصير للاسم الكامل. مش بيحمّل أي ملف.', '`use` creates a short alias for the full name. It does not load any file.'],
            [7, '`as` بيحل التصادم لو عندك اتنين `Mailer`.', '`as` resolves collisions when you have two `Mailer` classes.'],
            [8, '`use function` و `use const` لاستيراد functions و constants من namespace.', '`use function` and `use const` import namespaced functions and constants.'],
            [16, 'الـ `\\` في الأول = global namespace. من غيرها PHP هتدور على `App\\Http\\Controllers\\DateTimeImmutable` وتفشل.', 'The leading `\\` means global namespace. Without it PHP would look for `App\\Http\\Controllers\\DateTimeImmutable` and fail.'],
            [18, '`$user::class` بيرجع الـ FQCN كـ string.', '`$user::class` returns the FQCN as a string.'],
          ],
        }),
        tip(
          "الـ functions والـ constants ليهم fallback: لو `strlen` مش موجودة في الـ namespace الحالي، PHP بترجع للـ global. الـ classes **مالهاش** fallback — عشان كده `new DateTime()` من غير `\\` أو `use` بتضرب error جوه namespace.",
          'Functions and constants have a fallback: if `strlen` is not in the current namespace, PHP falls back to the global one. Classes have **no** fallback — which is why `new DateTime()` without `\\` or `use` fails inside a namespace.',
        ),
      ]),
      sec('autoload', t('الـ Autoloading: من require لـ spl_autoload_register', 'Autoloading: from require to spl_autoload_register'), [
        p(
          "زمان كنا بنكتب `require 'User.php'; require 'Order.php'; ...` فوق كل ملف. ده بيتكسر بسرعة. الـ autoloader هو function بتسجلها عند PHP، وأول ما الكود يستخدم class مش متحملة، PHP بتناديها بالاسم الكامل عشان تـ `require` الملف الصح.",
          'We used to write `require \'User.php\'; require \'Order.php\'; ...` at the top of every file, which breaks quickly. An autoloader is a function you register with PHP; the first time code touches an unloaded class, PHP calls it with the full name so it can `require` the right file.',
        ),
        code('php', `
          <?php
          // a hand-written PSR-4 autoloader (what Composer generates for you)
          spl_autoload_register(function (string $class): void {
              $prefix = 'App\\\\';
              $baseDir = __DIR__ . '/src/';

              if (!str_starts_with($class, $prefix)) {
                  return; // not ours, let the next autoloader try
              }

              $relative = substr($class, strlen($prefix));
              $file = $baseDir . str_replace('\\\\', '/', $relative) . '.php';

              if (is_file($file)) {
                  require $file;
              }
          });

          $u = new App\\Models\\User('mona@example.com'); // triggers the autoloader
          echo $u->email;
        `, {
          notes: [
            [4, 'جوه string بـ single quotes، `\\\\` = backslash واحدة. الـ prefix هو `App\\`.', "Inside a single-quoted string `\\\\` is one backslash. The prefix is `App\\`."],
            [8, 'ممكن يبقى فيه أكتر من autoloader؛ كل واحد يتجاهل اللي مش بتاعه.', 'Several autoloaders can be registered; each ignores names it does not own.'],
            [12, 'يعني `App\\Models\\User` → `src/Models/User.php`.', '`App\\Models\\User` → `src/Models/User.php`.'],
            [19, 'هنا بس الملف بيتحمّل — lazy loading.', 'Only here is the file loaded — lazy loading.'],
          ],
          output: 'mona@example.com',
        }),
        diagram(`
          flowchart LR
            A["new App\\Models\\User"] --> B{"Class loaded?"}
            B -- yes --> E["Instantiate"]
            B -- no --> C["Call registered autoloaders"]
            C --> D["require src/Models/User.php"]
            D --> E
        `, t('PHP بتنادي الـ autoloader بس لما الـ class تتطلب لأول مرة.', 'PHP calls the autoloader only the first time a class is needed.')),
      ]),
      sec('composer', t('PSR-4 مع Composer (الطريقة الحقيقية)', 'PSR-4 with Composer (the real way)'), [
        p(
          "في أي مشروع حقيقي مش هتكتب autoloader بإيدك. بتقول لـ Composer \"الـ namespace ده يقابل الفولدر ده\"، وهو يولد `vendor/autoload.php`. التفاصيل الكاملة لـ Composer في [[php-composer-psr]].",
          'In any real project you do not hand-write the autoloader. You tell Composer "this namespace maps to this folder" and it generates `vendor/autoload.php`. Composer is covered fully in [[php-composer-psr]].',
        ),
        code('json', `
          {
            "autoload": {
              "psr-4": {
                "App\\\\": "src/"
              }
            },
            "autoload-dev": {
              "psr-4": {
                "Tests\\\\": "tests/"
              }
            }
          }
        `, {
          notes: [
            [4, 'في JSON الـ backslash بتتكتب `\\\\`. والـ prefix لازم ينتهي بـ `\\\\`.', 'In JSON a backslash is written `\\\\`, and the prefix must end with `\\\\`.'],
            [8, '`autoload-dev` للـ tests بس، مش بتتحمل في production مع `--no-dev`.', '`autoload-dev` is for tests only and is skipped in production with `--no-dev`.'],
          ],
        }),
        code('bash', `
          composer dump-autoload            # regenerate after editing composer.json
          composer dump-autoload -o         # optimized classmap for production
          php -r "require 'vendor/autoload.php'; var_dump(class_exists('App\\\\Models\\\\User'));"
        `, { output: 'bool(true)' }),
        table(
          [t('الملف', 'File'), t('الـ FQCN المتوقع', 'Expected FQCN')],
          ['`src/Models/User.php`', '`App\\Models\\User`'],
          ['`src/Http/Controllers/HomeController.php`', '`App\\Http\\Controllers\\HomeController`'],
          ['`tests/Unit/MoneyTest.php`', '`Tests\\Unit\\MoneyTest`'],
        ),
        version(
          "PSR-0 قديم (deprecated) وكان بيحوّل `_` لـ `/`. استخدم PSR-4 دايما.",
          'PSR-0 is deprecated (it also mapped `_` to `/`). Always use PSR-4.',
        ),
      ]),
      sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "اسم الملف مش مطابق لاسم الـ class بالظبط (case). على Mac/Windows الكود يشتغل، وعلى Linux في production يضرب `Class not found` لأن الـ filesystem case-sensitive.",
          'File name does not match the class name exactly (case). It works on Mac/Windows, then fails with `Class not found` on a case-sensitive Linux server in production.',
        ),
        mistake(
          "نسيان `\\` قبل built-in classes جوه namespace: `new Exception()` بتدور على `App\\Services\\Exception`.",
          'Forgetting `\\` before built-in classes inside a namespace: `new Exception()` looks for `App\\Services\\Exception`.',
        ),
        warn(
          "`use` بيتحل وقت الـ compile لكل ملف لوحده. `use` في ملف مش بيأثر على ملف تاني.",
          '`use` statements are resolved at compile time per file. A `use` in one file has no effect on another.',
        ),
        best(
          "class واحدة لكل ملف، الـ namespace يطابق الفولدر، و `declare(strict_types=1);` أول سطر بعد `<?php`.",
          'One class per file, namespace mirrors the folder, and `declare(strict_types=1);` right after `<?php`.',
        ),
        ul(
          ['استخدم `::class` بدل كتابة الاسم كـ string: `User::class` بيتشيك في الـ IDE والـ static analysis.', 'Use `::class` instead of hard-coded strings: `User::class` is checked by IDEs and static analysis.'],
          ['في production شغّل `composer dump-autoload -o` (أو `--classmap-authoritative`) عشان مفيش `is_file` على كل class.', 'In production run `composer dump-autoload -o` (or `--classmap-authoritative`) to avoid filesystem checks per class.'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('جوه `namespace App\\Services;` كتبت `new DateTime()` من غير `use`. إيه اللي يحصل؟', 'Inside `namespace App\\Services;` you write `new DateTime()` with no `use`. What happens?'),
        options: [
          t('PHP ترجع للـ global `DateTime` تلقائي', 'PHP falls back to the global `DateTime`'),
          t('Error: Class `App\\Services\\DateTime` not found', 'Error: Class `App\\Services\\DateTime` not found'),
          t('Warning بس والكود يكمل', 'Only a warning and the code continues'),
        ],
        answer: 1,
        explanation: t('الـ classes مالهاش global fallback، بعكس الـ functions والـ constants.', 'Classes have no global fallback, unlike functions and constants.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`use App\\Models\\User;` بيعمل إيه؟', 'What does `use App\\Models\\User;` do?'),
        options: [
          t('بيحمّل ملف User.php', 'Loads User.php'),
          t('بيعمل alias للاسم في الملف الحالي بس', 'Creates a name alias in the current file only'),
          t('بيسجل autoloader', 'Registers an autoloader'),
        ],
        answer: 1,
        explanation: t('`use` مجرد alias وقت الـ compile؛ التحميل بيحصل بالـ autoloader لما الـ class تتستخدم.', '`use` is only a compile-time alias; loading happens through the autoloader when the class is used.'),
        difficulty: 'beginner',
      },
      {
        q: t('مع `"App\\\\": "src/"` في PSR-4، الـ class `App\\Billing\\Invoice` مكانها فين؟', 'With `"App\\\\": "src/"` in PSR-4, where does `App\\Billing\\Invoice` live?'),
        options: ['`src/App/Billing/Invoice.php`', '`src/Billing/Invoice.php`', '`Billing/Invoice.php`'],
        answer: 1,
        explanation: t('الـ prefix `App\\` بيتشال ويتبدل بـ `src/`، والباقي يتحول لمسار.', 'The `App\\` prefix is replaced by `src/` and the rest becomes the path.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('نظّم مشروع صغير بـ PSR-4', 'Organize a small project with PSR-4'),
        difficulty: 'beginner',
        requirements: [
          t('اعمل `App\\Domain\\Product` و `App\\Services\\Cart` في `src/`', 'Create `App\\Domain\\Product` and `App\\Services\\Cart` under `src/`'),
          t('اربط `App\\` بـ `src/` في `composer.json`', 'Map `App\\` to `src/` in `composer.json`'),
          t('اكتب `index.php` بيستخدمهم من غير أي `require` غير `vendor/autoload.php`', 'Write `index.php` that uses them with no `require` except `vendor/autoload.php`'),
        ],
        hints: [t('متنساش `composer dump-autoload` بعد تعديل `composer.json`.', 'Remember `composer dump-autoload` after editing `composer.json`.')],
        expected: t('`php index.php` يطبع إجمالي السلة.', '`php index.php` prints the cart total.'),
        solution: {
          lang: 'php',
          code: `<?php
// src/Domain/Product.php
declare(strict_types=1);
namespace App\\Domain;

final class Product
{
    public function __construct(public readonly string $name, public readonly int $price) {}
}

// src/Services/Cart.php
declare(strict_types=1);
namespace App\\Services;

use App\\Domain\\Product;

final class Cart
{
    /** @var Product[] */
    private array $items = [];

    public function add(Product $p): void { $this->items[] = $p; }

    public function total(): int
    {
        return array_sum(array_map(fn (Product $p) => $p->price, $this->items));
    }
}

// index.php
require __DIR__ . '/vendor/autoload.php';

use App\\Domain\\Product;
use App\\Services\\Cart;

$cart = new Cart();
$cart->add(new Product('Koshary', 45));
$cart->add(new Product('Tea', 10));
echo $cart->total(); // 55`,
        },
        explanation: t('كل class في ملف لوحده ومساره يطابق الـ namespace؛ Composer بيحمّلهم lazily.', 'Each class lives in its own file whose path mirrors its namespace; Composer loads them lazily.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `use` و `require`؟', 'What is the difference between `use` and `require`?'),
        a: t(
          "`require` بينفذ ملف فعلا وقت الـ runtime. `use` مجرد alias لاسم وقت الـ compile ومش بيلمس الـ filesystem. الربط بينهم هو الـ autoloader: لما الاسم يتستخدم، الـ autoloader بيعمل `require` للملف.",
          '`require` actually executes a file at runtime. `use` is just a compile-time name alias and never touches the filesystem. The autoloader links them: when the name is used, the autoloader `require`s the file.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('الكود شغال على جهازك وبيضرب `Class not found` على السيرفر. تشك في إيه؟', 'Code works locally but throws `Class not found` on the server. What do you suspect?'),
        a: t(
          "أول حاجة case sensitivity في اسم الملف أو الفولدر (Linux). بعدين إن `composer dump-autoload` ماتعملش بعد إضافة namespace جديد، أو إن الـ class في `autoload-dev` والـ deploy بـ `--no-dev`، أو classmap authoritative قديم.",
          'First, case sensitivity of the file or folder name (Linux). Then: `composer dump-autoload` not run after adding a namespace mapping, the class living under `autoload-dev` while deploying with `--no-dev`, or a stale authoritative classmap.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['php-oop-classes-objects', 'php-composer-psr', 'php-oop-dependency-injection', 'laravel'],
    realWorld: [
      t('Laravel بيربط `App\\` بـ `app/` في `composer.json`، عشان كده `App\\Models\\User` موجودة في `app/Models/User.php`.', 'Laravel maps `App\\` to `app/` in `composer.json`, which is why `App\\Models\\User` lives in `app/Models/User.php`.'),
      t('كل package على Packagist بيعلن PSR-4 mapping خاص بيه، و Composer بيجمعهم في autoloader واحد.', 'Every Packagist package declares its own PSR-4 mapping and Composer merges them into one autoloader.'),
    ],
  },
];

export default lessons;
