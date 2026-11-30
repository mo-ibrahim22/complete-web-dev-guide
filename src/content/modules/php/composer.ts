import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const advanced = t('PHP المتقدم', 'Advanced PHP');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-composer-psr
  {
    id: 'php-composer-psr',
    title: t('Composer و PSR Standards و Environment Variables', 'Composer, PSR Standards and Environment Variables'),
    summary: t(
      'إدارة الـ dependencies بـ Composer (`composer.json` و `composer.lock` والـ version constraints)، الـ PSR standards المهمة (PSR-1/12، 3، 4، 7، 11، 15، 18)، وإزاي تفصل الـ config والـ secrets بـ env vars.',
      'Dependency management with Composer (`composer.json`, `composer.lock`, version constraints), the PSR standards that matter (PSR-1/12, 3, 4, 7, 11, 15, 18), and separating config and secrets with environment variables.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: advanced,
    prerequisites: ['php-errors-exceptions'],
    objectives: [
      t('تفهم الفرق بين `composer install` و `composer update` ودور الـ lock file', 'Understand `composer install` vs `composer update` and the lock file'),
      t('تقرا الـ version constraints (`^`, `~`, `*`)', 'Read version constraints (`^`, `~`, `*`)'),
      t('تعرف الـ PSRs الأساسية وليه الـ frameworks بتتبعها', 'Know the key PSRs and why frameworks follow them'),
      t('تحمّل config من env vars و `.env` من غير ما تكشف secrets', 'Load config from env vars and `.env` without leaking secrets'),
    ],
    sections: [
      sec('composer', t('Composer: الـ npm بتاع PHP', 'Composer: PHP\'s npm'), [
        p(
          "قبل Composer كنا بننزل libraries كـ zip ونرميها في فولدر. Composer بيقرا `composer.json` (اللي إنت عايزه)، يحل الـ dependency tree، ينزل الـ packages من Packagist في `vendor/`، ويكتب `composer.lock` (الـ versions بالظبط اللي اتنزلت)، ويولد autoloader واحد. فكرة الـ autoloading نفسها شرحناها في [[php-oop|OOP PHP]].",
          'Before Composer we downloaded zips and dropped them in a folder. Composer reads `composer.json` (what you want), resolves the dependency tree, downloads packages from Packagist into `vendor/`, writes `composer.lock` (the exact versions installed), and generates a single autoloader. Autoloading itself is explained in the [[php-oop|OOP PHP module]].',
        ),
        code('json', `
          {
            "name": "acme/shop-api",
            "type": "project",
            "require": {
              "php": "^8.3",
              "ext-pdo": "*",
              "vlucas/phpdotenv": "^5.6",
              "monolog/monolog": "^3.7",
              "guzzlehttp/guzzle": "^7.9"
            },
            "require-dev": {
              "phpunit/phpunit": "^11.4",
              "phpstan/phpstan": "^2.0"
            },
            "autoload": { "psr-4": { "App\\\\": "src/" } },
            "autoload-dev": { "psr-4": { "Tests\\\\": "tests/" } },
            "scripts": {
              "test": "phpunit",
              "analyse": "phpstan analyse src --level=8"
            },
            "config": { "sort-packages": true }
          }
        `, {
          notes: [
            [5, 'تقدر تشترط version الـ PHP نفسها والـ extensions.', 'You can require the PHP version itself and extensions.'],
            [11, '`require-dev`: أدوات التطوير بس، مش بتتنزل في production مع `--no-dev`.', '`require-dev`: development tools only, skipped in production with `--no-dev`.'],
            [17, '`composer test` بيشغل الـ script — زي `npm run`.', '`composer test` runs the script — like `npm run`.'],
          ],
        }),
        code('bash', `
          composer require monolog/monolog        # add + install + update lock
          composer require --dev phpunit/phpunit  # dev-only dependency
          composer install                        # install EXACT versions from composer.lock
          composer update monolog/monolog         # move one package to newest allowed version
          composer outdated --direct              # what can be upgraded
          composer audit                          # known security advisories
          composer install --no-dev --optimize-autoloader --classmap-authoritative  # production
        `),
        diagram(`
          flowchart LR
            J["composer.json - constraints"] -->|composer update| R["Resolver"]
            R --> L["composer.lock - exact versions"]
            L -->|composer install| V["vendor/ + autoload.php"]
        `, t('`update` بيكتب الـ lock، و `install` بيقراه.', '`update` writes the lock file; `install` reads it.')),
      ]),
      sec('versions', t('الـ Version constraints والـ lock file', 'Version constraints and the lock file'), [
        table(
          [t('Constraint', 'Constraint'), t('يعني', 'Means'), t('مثال', 'Example')],
          ['`^1.2.3`', t('أي حاجة متوافقة (نفس الـ major)', 'Anything compatible (same major)'), '`>=1.2.3 <2.0.0`'],
          ['`~1.2.3`', t('نفس الـ minor', 'Same minor'), '`>=1.2.3 <1.3.0`'],
          ['`~1.2`', t('نفس الـ major', 'Same major'), '`>=1.2 <2.0`'],
          ['`1.2.*`', t('أي patch', 'Any patch'), '`>=1.2.0 <1.3.0`'],
          ['`*`', t('أي version (خطر)', 'Any version (dangerous)'), '—'],
        ),
        p(
          "الـ `^` هو الـ default وبيعتمد على Semantic Versioning: الـ major بيكسر، الـ minor بيضيف، الـ patch بيصلّح. الـ lock file هو اللي بيضمن إن جهازك والـ CI والـ production كلهم عندهم **نفس** الكود بالظبط.",
          'The `^` operator is the default and relies on Semantic Versioning: major breaks, minor adds, patch fixes. The lock file guarantees your machine, CI and production run **exactly** the same code.',
        ),
        best(
          "اعمل commit لـ `composer.lock` في أي **project**. في **library** (package هتتنشر) الـ lock مش بيأثر على المستخدمين، وكتير بيتجاهلوه. ومتعملش commit لـ `vendor/` أبدا.",
          'Commit `composer.lock` for any **project**. For a **library** the lock file does not affect consumers and is often ignored. Never commit `vendor/`.',
        ),
        mistake(
          "تشغيل `composer update` على السيرفر في الـ deploy. ده ممكن ينزل versions جديدة ماتختبرتش. في الـ deploy دايما `composer install`.",
          'Running `composer update` on the server during deploy, which can pull untested versions. Deploys must always run `composer install`.',
        ),
      ]),
      sec('psr', t('الـ PSR Standards', 'PSR standards'), [
        p(
          "الـ PHP-FIG (Framework Interop Group) بتكتب PSRs: اتفاقيات بين الـ frameworks عشان الـ packages تشتغل مع بعض. يعني logger مكتوب لـ PSR-3 يشتغل في Laravel و Symfony و Slim من غير تعديل — ده DIP على مستوى الـ ecosystem.",
          'PHP-FIG (Framework Interop Group) publishes PSRs: agreements between frameworks so packages interoperate. A PSR-3 logger works in Laravel, Symfony and Slim unchanged — DIP at ecosystem level.',
        ),
        table(
          ['PSR', t('عن إيه', 'About'), t('هتشوفه فين', 'Where you see it')],
          ['PSR-1 / PSR-12 (→ PER-CS)', t('الـ coding style', 'Coding style'), t('PHP-CS-Fixer، Laravel Pint', 'PHP-CS-Fixer, Laravel Pint')],
          ['PSR-3', t('Logger interface', 'Logger interface'), 'Monolog, `Log::info()`'],
          ['PSR-4', t('Autoloading', 'Autoloading'), '`composer.json`'],
          ['PSR-6 / PSR-16', t('Cache interfaces', 'Cache interfaces'), 'Symfony Cache, Laravel cache'],
          ['PSR-7 / PSR-17', t('HTTP messages immutable + factories', 'Immutable HTTP messages + factories'), 'Slim, Guzzle'],
          ['PSR-11', t('Container interface', 'Container interface'), 'PHP-DI, Laravel container'],
          ['PSR-14', t('Event dispatcher', 'Event dispatcher'), 'Symfony EventDispatcher'],
          ['PSR-15', t('HTTP middleware/handlers', 'HTTP middleware/handlers'), 'Slim, Mezzio'],
          ['PSR-18', t('HTTP client', 'HTTP client'), 'Guzzle, Symfony HttpClient'],
          ['PSR-20', t('Clock', 'Clock'), t('الـ tests الـ deterministic', 'Deterministic tests')],
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          namespace App\\Services;

          use Psr\\Log\\LoggerInterface;

          final class OrderService
          {
              public function __construct(private LoggerInterface $logger) {}

              public function place(int $orderId): void
              {
                  $this->logger->info('Order placed', ['order_id' => $orderId]);
              }
          }

          // bootstrap: choose ANY PSR-3 implementation
          $logger = new \\Monolog\\Logger('app');
          $logger->pushHandler(new \\Monolog\\Handler\\StreamHandler('php://stderr'));
          (new OrderService($logger))->place(42);
        `, {
          notes: [
            [6, 'بنعتمد على الـ interface من `psr/log`، مش على Monolog.', 'We depend on the `psr/log` interface, not on Monolog.'],
            [14, 'الـ context array بدل string interpolation — الـ log aggregators بيفهموها كـ structured data.', 'A context array instead of interpolation — log aggregators parse it as structured data.'],
          ],
          output: '[2026-11-30T10:00:00+00:00] app.INFO: Order placed {"order_id":42} []',
        }),
      ]),
      sec('env', t('الـ Environment variables والـ .env', 'Environment variables and .env'), [
        p(
          "الـ Twelve-Factor App بتقول: الـ config اللي بيختلف بين البيئات (DB host، API keys، debug mode) يتحط في environment variables، مش في الكود. في التطوير بنستخدم `.env` file يتحمّل بـ `vlucas/phpdotenv`؛ في production الأحسن الـ env vars الحقيقية من الـ container أو الـ secrets manager.",
          'The Twelve-Factor App says config that varies between environments (DB host, API keys, debug flag) lives in environment variables, not code. In development a `.env` file is loaded with `vlucas/phpdotenv`; in production prefer real env vars from the container or a secrets manager.',
        ),
        code('ini', `
          # .env  (NEVER committed)
          APP_ENV=local
          APP_DEBUG=true
          DB_DSN="mysql:host=127.0.0.1;dbname=shop;charset=utf8mb4"
          DB_USER=shop
          DB_PASS=s3cret
          PAYMOB_API_KEY=
        `),
        code('php', `
          <?php
          declare(strict_types=1);

          require __DIR__ . '/vendor/autoload.php';

          $dotenv = Dotenv\\Dotenv::createImmutable(__DIR__);
          $dotenv->safeLoad();
          $dotenv->required(['DB_DSN', 'DB_USER'])->notEmpty();
          $dotenv->required('APP_DEBUG')->isBoolean();

          $config = [
              'debug' => filter_var($_ENV['APP_DEBUG'] ?? false, FILTER_VALIDATE_BOOL),
              'db' => [
                  'dsn' => $_ENV['DB_DSN'],
                  'user' => $_ENV['DB_USER'],
                  'pass' => $_ENV['DB_PASS'] ?? '',
              ],
          ];

          var_dump($config['debug']);
        `, {
          notes: [
            [6, '`createImmutable`: مش بيغير env vars موجودة فعلا (الـ server يكسب على الـ file).', '`createImmutable` never overrides real env vars (the server wins over the file).'],
            [7, '`safeLoad` مايرميش لو `.env` مش موجود — مناسب للـ production.', '`safeLoad` does not throw if `.env` is missing — suitable for production.'],
            [8, 'fail fast: لو config ناقص الـ app يقع وقت الـ boot مش في نص request.', 'Fail fast: missing config crashes at boot, not mid-request.'],
            [12, 'كل الـ env vars strings؛ `"false"` string = truthy! لازم تحولها.', 'All env values are strings; the string `"false"` is truthy! Convert explicitly.'],
          ],
          output: 'bool(true)',
        }),
        warn(
          "حط `.env` في `.gitignore` واعمل commit لـ `.env.example` بالـ keys من غير قيم. لو secret اتعمله push مرة، اعتبره مكشوف واعمله rotate — مسحه من الـ history مش كفاية.",
          'Add `.env` to `.gitignore` and commit an `.env.example` with keys but no values. If a secret is ever pushed, treat it as leaked and rotate it — rewriting history is not enough.',
        ),
        tip(
          "`getenv()` مش thread-safe وممكن مايشوفش القيم اللي phpdotenv حطها حسب الإعداد؛ استخدم `$_ENV`/`$_SERVER` أو config object واحد بتقراه مرة وتحقنه.",
          '`getenv()` is not thread-safe and may not see phpdotenv values depending on setup; use `$_ENV`/`$_SERVER` or a single config object read once and injected.',
        ),
      ]),
      sec('practices', t('أفضل ممارسات', 'Best practices'), [
        ul(
          ['شغّل `composer audit` في الـ CI عشان الـ vulnerabilities المعروفة.', 'Run `composer audit` in CI to catch known vulnerabilities.'],
          ['ثبّت الـ PHP version والـ extensions في `require` عشان الـ install يفشل بدري على بيئة غلط.', 'Pin the PHP version and extensions in `require` so installs fail early on a wrong environment.'],
          ['قلّل الـ dependencies: كل package = كود حد تاني بيتنفذ في الـ app بتاعك.', 'Minimize dependencies: every package is someone else\'s code running in your app.'],
          ['استخدم Pint أو PHP-CS-Fixer بـ PER-CS عشان الـ style يبقى أوتوماتيك مش نقاش في الـ code review.', 'Use Pint or PHP-CS-Fixer with PER-CS so style is automated rather than debated in code review.'],
        ),
        mistake(
          "`\"*\"` أو `\"dev-master\"` كـ constraint في project. أي update ممكن يجيب breaking change.",
          'Using `"*"` or `"dev-master"` as a constraint in a project. Any update can pull a breaking change.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في الـ deploy pipeline تشغل إيه؟', 'What should a deploy pipeline run?'),
        options: ['`composer update`', '`composer install --no-dev -o`', '`composer require`'],
        answer: 1,
        explanation: t('`install` بيستخدم الـ lock فبينزل نفس الـ versions اللي اختبرتها.', '`install` uses the lock file, installing exactly the tested versions.'),
        difficulty: 'beginner',
      },
      {
        q: t('`^2.4.1` بيسمح بـ...', '`^2.4.1` allows...'),
        options: ['`2.4.1` only', '`>=2.4.1 <3.0.0`', '`>=2.4.1 <2.5.0`'],
        answer: 1,
        explanation: t('الـ caret بيسمح بأي حاجة لحد الـ major الجاي.', 'Caret allows anything up to the next major.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي PSR بيعرّف الـ Logger interface؟', 'Which PSR defines the logger interface?'),
        options: ['PSR-3', 'PSR-4', 'PSR-7', 'PSR-11'],
        answer: 0,
        explanation: t('الـ PSR-3 هو `Psr\\Log\\LoggerInterface`.', 'PSR-3 is `Psr\\Log\\LoggerInterface`.'),
        difficulty: 'beginner',
      },
      {
        q: t('`APP_DEBUG=false` في `.env`. `if ($_ENV[\'APP_DEBUG\'])` هتبقى...', '`APP_DEBUG=false` in `.env`. `if ($_ENV[\'APP_DEBUG\'])` is...'),
        options: [t('false', 'false'), t('true لأن `"false"` string مش فاضي', 'true, because `"false"` is a non-empty string')],
        answer: 1,
        explanation: t('لازم `filter_var(..., FILTER_VALIDATE_BOOL)`. (phpdotenv في `$_ENV` بيسيبها string.)', 'Use `filter_var(..., FILTER_VALIDATE_BOOL)`; phpdotenv leaves it as a string in `$_ENV`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Config loader بيفشل بدري', 'A fail-fast config loader'),
        difficulty: 'intermediate',
        requirements: [
          t('class `Config` بـ `fromEnv(array $env): self`', 'A `Config` class with `fromEnv(array $env): self`'),
          t('يرمي exception لو `DB_DSN` ناقص، ويحوّل `APP_DEBUG` لـ bool و `CACHE_TTL` لـ int', 'Throw if `DB_DSN` is missing; convert `APP_DEBUG` to bool and `CACHE_TTL` to int'),
          t('الـ properties `readonly`', 'Properties are `readonly`'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

final class Config
{
    private function __construct(
        public readonly string $dbDsn,
        public readonly bool $debug,
        public readonly int $cacheTtl,
    ) {}

    public static function fromEnv(array $env): self
    {
        $dsn = $env['DB_DSN'] ?? '';
        if ($dsn === '') {
            throw new RuntimeException('DB_DSN is required');
        }
        $ttl = filter_var($env['CACHE_TTL'] ?? '60', FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
        if ($ttl === false) {
            throw new RuntimeException('CACHE_TTL must be a non-negative integer');
        }
        return new self(
            $dsn,
            filter_var($env['APP_DEBUG'] ?? 'false', FILTER_VALIDATE_BOOL),
            $ttl,
        );
    }
}

$config = Config::fromEnv($_ENV + $_SERVER);
var_dump($config->debug, $config->cacheTtl);`,
        },
        explanation: t('config واحد typed و immutable بيتحقن في الـ services بدل ما كل حتة تقرا `$_ENV`.', 'One typed, immutable config object is injected into services instead of reading `$_ENV` everywhere.'),
      },
    ],
    interview: [
      {
        q: t('إيه دور `composer.lock`؟ وليه بنعمله commit؟', 'What is `composer.lock` for, and why commit it?'),
        a: t(
          "بيسجل الـ version بالظبط (وhash) لكل package في الـ tree بعد الـ resolve. `composer install` بيقراه فكل البيئات بتنزل نفس الكود — reproducible builds. من غيره كل install ممكن يجيب versions مختلفة في حدود الـ constraints.",
          'It records the exact version (and hash) of every package in the resolved tree. `composer install` reads it so every environment gets identical code — reproducible builds. Without it, each install could pick different versions within the constraints.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه PSRs مهمة لو إنت شغال Laravel بس؟', 'Why do PSRs matter if you only use Laravel?'),
        a: t(
          "Laravel نفسه بيستخدمهم: الـ Log facade فوق Monolog (PSR-3)، الـ container بينفذ PSR-11، الـ autoload PSR-4، والـ cache PSR-16. ده اللي بيخليك تستخدم packages من بره الـ ecosystem، وتنقل كود بين frameworks، وتبدّل implementations.",
          'Laravel uses them itself: the Log facade sits on Monolog (PSR-3), the container implements PSR-11, autoloading is PSR-4, the cache supports PSR-16. That is what lets you use packages from outside the ecosystem, move code between frameworks and swap implementations.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['php-errors-exceptions', 'php-oop-namespaces-autoloading', 'php-oop-dependency-injection', 'php-runtime-performance', 'laravel'],
    realWorld: [
      t('Laravel و Symfony بيتنزلوا ويتحدثوا بالكامل بـ Composer.', 'Laravel and Symfony are installed and upgraded entirely through Composer.'),
      t('Dependabot و Renovate بيفتحوا PRs لتحديث `composer.lock`.', 'Dependabot and Renovate open PRs that update `composer.lock`.'),
      t('الـ secrets في production بتيجي من AWS Secrets Manager أو Kubernetes Secrets كـ env vars.', 'Production secrets arrive as env vars from AWS Secrets Manager or Kubernetes Secrets.'),
    ],
  },
];

export default lessons;
