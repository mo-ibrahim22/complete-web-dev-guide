import { t, p, ul, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الأداء والـ Deployment', 'Performance & Deployment');

const deployment: Lesson = {
  id: 'laravel-deployment',
  title: t('نشر Laravel في Production: Nginx و PHP-FPM و Docker و Monitoring', 'Deploying Laravel to Production: Nginx, PHP-FPM, Docker and Monitoring'),
  summary: t(
    'من `git push` لـ app شغال: إعدادات `.env` للـ production، zero-downtime deploy script، Nginx و PHP-FPM، الـ queue workers بـ Supervisor/Horizon، الـ scheduler، Docker image متعدد المراحل، والـ logging والـ monitoring.',
    'From `git push` to a running app: production `.env` settings, a zero-downtime deploy script, Nginx and PHP-FPM, queue workers with Supervisor/Horizon, the scheduler, a multi-stage Docker image, and logging and monitoring.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: G,
  prerequisites: ['laravel-performance', 'laravel-queues-jobs'],
  objectives: [
    t('تظبط `.env` والـ config للـ production بأمان', 'Configure `.env` and config for production safely'),
    t('تكتب deploy script بـ zero downtime (releases + symlink)', 'Write a zero-downtime deploy script (releases + symlink)'),
    t('تشغل الـ queue workers والـ scheduler وتعيد تشغيلهم مع كل deploy', 'Run queue workers and the scheduler and restart them on each deploy'),
    t('تبني Docker image لـ Laravel وتراقب الـ app في production', 'Build a Laravel Docker image and monitor the app in production'),
  ],
  sections: [
    sec('architecture', t('شكل الـ production', 'Production architecture'), [
      diagram(`
        flowchart LR
          U["Users"] --> CDN["CDN / Cloudflare"]
          CDN --> LB["Load balancer - TLS"]
          LB --> W1["Web 1: Nginx + PHP-FPM"]
          LB --> W2["Web 2: Nginx + PHP-FPM"]
          W1 --> DB[("MySQL primary")]
          W2 --> DB
          W1 --> R[("Redis: cache, sessions, queues")]
          W2 --> R
          R --> Q["Worker server: Horizon"]
          Q --> DB
          S["Scheduler: one instance"] --> R
          W1 --> S3[("S3 storage")]
          Q --> S3
      `, t('الـ web servers stateless: الـ sessions والـ cache في Redis والملفات في S3.', 'Web servers are stateless: sessions and cache in Redis, files in S3.')),
      p(
        "عشان تقدر تزود servers، كل web server لازم يبقى **stateless**: مفيش sessions في files، مفيش uploads على الـ disk المحلي، مفيش cache محلي مهم. ده بيخلي أي server ينفع يخدم أي request.",
        'To add servers, each web server must be **stateless**: no file sessions, no uploads on local disk, no important local cache. Any server can then serve any request.',
      ),
    ]),
    sec('env', t('إعدادات الـ production', 'Production configuration'), [
      code('ini', `
        APP_ENV=production
        APP_DEBUG=false
        APP_URL=https://shop.example.com
        APP_KEY=base64:...            # php artisan key:generate --show, set once, never rotate casually

        LOG_CHANNEL=stack
        LOG_STACK=daily,stderr
        LOG_LEVEL=warning

        DB_CONNECTION=mysql
        DB_HOST=10.0.1.20
        CACHE_STORE=redis
        SESSION_DRIVER=redis
        SESSION_SECURE_COOKIE=true
        QUEUE_CONNECTION=redis
        FILESYSTEM_DISK=s3
      `, {
        notes: [
          [2, '`APP_DEBUG=true` في production بيكشف الـ env vars والـ stack traces — أخطر غلطة.', '`APP_DEBUG=true` in production exposes env vars and stack traces — the most dangerous mistake.'],
          [4, 'الـ `APP_KEY` بيشفر الـ cookies والـ encrypted casts؛ تغييره يبوظ الـ sessions والداتا المشفرة.', '`APP_KEY` encrypts cookies and encrypted casts; changing it breaks sessions and encrypted data.'],
          [8, '`warning` في production عشان الـ logs ماتغرقش.', '`warning` in production keeps logs from flooding.'],
          [12, 'Redis للـ cache والـ sessions والـ queues = web servers stateless.', 'Redis for cache, sessions and queues keeps web servers stateless.'],
        ],
      }),
      table(
        [t('افحص', 'Check'), t('ليه', 'Why')],
        ['`APP_DEBUG=false`', t('ماتكشفش أسرار', 'Never expose secrets')],
        [t('`.env` بره الـ git وصلاحياته 600', '`.env` outside git with mode 600'), t('الـ secrets', 'Secrets')],
        ['`php artisan optimize`', t('config/routes/views/events cached', 'Config/routes/views/events cached')],
        ['`storage/` و `bootstrap/cache` writable', t('logs والـ cache', 'Logs and cache')],
        [t('HTTPS + `TrustProxies`', 'HTTPS + `TrustProxies`'), t('عشان `url()` و `secure()` يشتغلوا ورا load balancer', 'So `url()` and secure cookies work behind a load balancer')],
        ['`php artisan about`', t('مراجعة سريعة للبيئة', 'Quick environment overview')],
      ),
    ]),
    sec('deploy', t('Zero-downtime deploy', 'Zero-downtime deploy'), [
      p(
        "الفكرة: كل deploy يتعمل في folder جديد (`releases/20261130120000`)، تتجهز فيه كل حاجة (composer، build، cache)، وفي الآخر `current` symlink يتحول ذريًا للـ release الجديد. لو حاجة فشلت قبل الـ switch، المستخدمين ماحسوش بحاجة؛ ولو بعده، الـ rollback = رجّع الـ symlink.",
        'The idea: each deploy goes into a new folder (`releases/20261130120000`) where everything is prepared (composer, build, caches), and finally the `current` symlink switches atomically to the new release. If something fails before the switch, users notice nothing; after it, rollback means pointing the symlink back.',
      ),
      code('bash', `
        #!/usr/bin/env bash
        set -euo pipefail

        APP=/var/www/shop
        RELEASE=$APP/releases/$(date +%Y%m%d%H%M%S)

        git clone --depth 1 --branch main git@github.com:acme/shop.git "$RELEASE"
        cd "$RELEASE"

        ln -s $APP/shared/.env .env
        rm -rf storage && ln -s $APP/shared/storage storage

        composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction
        npm ci && npm run build

        php artisan migrate --force
        php artisan optimize

        ln -sfn "$RELEASE" $APP/current
        sudo systemctl reload php8.4-fpm
        php artisan queue:restart      # or: php artisan horizon:terminate

        ls -1dt $APP/releases/* | tail -n +6 | xargs rm -rf
      `, {
        notes: [
          [2, '`set -e`: أي أمر يفشل يوقف الـ deploy قبل الـ switch.', '`set -e`: any failing command aborts before the switch.'],
          [10, '`.env` و `storage/` مشتركين بين الـ releases.', '`.env` and `storage/` are shared across releases.'],
          [16, '`--force` مطلوب في production. الـ migrations لازم تبقى backward-compatible لأن الكود القديم لسه شغال لحظتها.', '`--force` is required in production. Migrations must be backward-compatible because old code is still serving traffic.'],
          [19, '`ln -sfn` = تبديل ذري للـ symlink.', '`ln -sfn` swaps the symlink atomically.'],
          [20, 'reload عشان OPcache يشوف الكود الجديد (مع `validate_timestamps=0`).', 'Reload so OPcache picks up new code (with `validate_timestamps=0`).'],
          [21, 'الـ workers long-running وماسكين الكود القديم في الـ memory؛ لازم يتعملهم restart.', 'Workers are long-running and hold old code in memory; they must restart.'],
          [23, 'احتفظ بآخر 5 releases للـ rollback.', 'Keep the last five releases for rollback.'],
        ],
      }),
      warn(
        "الـ migrations اللي بتشيل أو تغير اسم column بتكسر الكود القديم اللي لسه شغال أثناء الـ deploy. اعملها على مرحلتين (expand/contract): deploy يضيف الجديد ويكتب في الاتنين، و deploy بعده يشيل القديم.",
        'Migrations that drop or rename columns break the old code still running mid-deploy. Do it in two phases (expand/contract): one deploy adds the new column and writes both, a later deploy removes the old one.',
      ),
      tip(
        "أدوات جاهزة بتعمل نفس الخطوات دي: Laravel Forge، Envoyer، Deployer، أو GitHub Actions بـ SSH. Laravel Cloud و Vapor لو عايز managed/serverless.",
        'Ready-made tools follow these same steps: Laravel Forge, Envoyer, Deployer, or GitHub Actions over SSH. Laravel Cloud and Vapor for managed/serverless.',
      ),
    ]),
    sec('workers', t('الـ Queue workers والـ Scheduler', 'Queue workers and the scheduler'), [
      code('ini', `
        ; /etc/supervisor/conf.d/shop-worker.conf
        [program:shop-worker]
        command=php /var/www/shop/current/artisan queue:work redis --queue=high,default --sleep=1 --tries=3 --max-time=3600 --memory=256
        process_name=%(program_name)s_%(process_num)02d
        numprocs=4
        user=www-data
        autostart=true
        autorestart=true
        stopwaitsecs=3600
        stdout_logfile=/var/log/shop-worker.log
      `, {
        notes: [
          [3, '`--queue=high,default`: الـ high الأول. `--max-time` و `--memory` بيعيدوا تشغيل الـ worker دوريا ضد الـ leaks.', '`--queue=high,default`: high first. `--max-time` and `--memory` recycle the worker periodically against leaks.'],
          [5, '4 processes بالتوازي.', 'Four processes in parallel.'],
          [9, '`stopwaitsecs` لازم يبقى أطول من أطول job عشان الـ job الحالية تخلص قبل الـ stop.', '`stopwaitsecs` must exceed your longest job so the current job finishes before stopping.'],
        ],
      }),
      code('bash', `
        # crontab -e  (ONE server only, or use ->onOneServer() with a shared cache lock)
        * * * * * cd /var/www/shop/current && php artisan schedule:run >> /dev/null 2>&1

        # or as a long-running process (Laravel 11+ friendly in containers):
        php artisan schedule:work
      `),
      code('php', `
        <?php
        // routes/console.php (Laravel 11+)
        use Illuminate\\Support\\Facades\\Schedule;

        Schedule::command('orders:cancel-unpaid')->everyFiveMinutes()->withoutOverlapping()->onOneServer();
        Schedule::command('reports:daily')->dailyAt('02:00')->timezone('Africa/Cairo');
        Schedule::command('horizon:snapshot')->everyFiveMinutes();
      `, {
        notes: [
          [5, '`onOneServer` بيمنع التشغيل المكرر لو الـ cron على أكتر من server (محتاج Redis/DB cache lock).', '`onOneServer` prevents duplicate runs when cron exists on several servers (requires a Redis/DB cache lock).'],
        ],
      }),
      version(
        "Laravel 11+: الـ scheduling بقى في `routes/console.php` بدل `app/Console/Kernel.php`، والـ middleware/exceptions في `bootstrap/app.php`.",
        'Laravel 11+: scheduling moved to `routes/console.php` instead of `app/Console/Kernel.php`, and middleware/exceptions to `bootstrap/app.php`.',
      ),
    ]),
    sec('docker', t('Docker', 'Docker'), [
      code('dockerfile', `
        # ---- build assets
        FROM node:22-alpine AS assets
        WORKDIR /app
        COPY package*.json vite.config.js ./
        RUN npm ci
        COPY resources ./resources
        RUN npm run build

        # ---- composer dependencies
        FROM composer:2 AS vendor
        WORKDIR /app
        COPY composer.json composer.lock ./
        RUN composer install --no-dev --no-scripts --prefer-dist --no-interaction

        # ---- runtime
        FROM php:8.4-fpm-alpine
        RUN apk add --no-cache icu-libs libzip \\
            && docker-php-ext-install pdo_mysql opcache intl bcmath \\
            && pecl install redis && docker-php-ext-enable redis
        COPY docker/php/opcache.ini /usr/local/etc/php/conf.d/opcache.ini
        WORKDIR /var/www/html
        COPY --chown=www-data:www-data . .
        COPY --from=vendor /app/vendor ./vendor
        COPY --from=assets /app/public/build ./public/build
        RUN composer dump-autoload --optimize --classmap-authoritative --no-dev \\
            && php artisan view:cache && php artisan event:cache
        USER www-data
        CMD ["php-fpm"]
      `, {
        notes: [
          [2, 'multi-stage: الـ Node والـ Composer مش موجودين في الـ image النهائية.', 'Multi-stage: Node and Composer never reach the final image.'],
          [12, 'نسخ `composer.json/lock` الأول = Docker layer cache: الـ dependencies مش بتتنزل تاني لو الكود بس اتغير.', 'Copying `composer.json/lock` first enables layer caching: dependencies are not reinstalled when only code changes.'],
          [18, 'الـ `php:fpm` image مافيهاش OPcache مفعل؛ لازم تفعله.', 'The `php:fpm` image does not enable OPcache by default; enable it.'],
          [25, '`config:cache` و `route:cache` وقت الـ startup مش الـ build، لأن الـ env vars بتيجي في الـ runtime.', '`config:cache` and `route:cache` run at startup, not build time, because env vars arrive at runtime.'],
          [26, 'ماتشغلش الـ container كـ root.', 'Do not run the container as root.'],
        ],
      }),
      p(
        "نفس الـ image بتشتغل بأدوار مختلفة: `php-fpm` للويب، `php artisan horizon` للـ workers، `php artisan schedule:work` للـ scheduler — بس بـ command مختلف في docker-compose أو Kubernetes. شوف [[infra|Infrastructure module]] للتفاصيل.",
        'The same image runs in different roles: `php-fpm` for web, `php artisan horizon` for workers, `php artisan schedule:work` for the scheduler — only the command differs in docker-compose or Kubernetes. See the [[infra|Infrastructure module]] for details.',
      ),
    ]),
    sec('monitoring', t('الـ Logging والـ Monitoring', 'Logging and monitoring'), [
      table(
        [t('محتاج تعرف', 'You need to know'), t('الأداة', 'Tool')],
        [t('الأخطاء لحظة حصولها', 'Errors as they happen'), 'Sentry / Flare / Bugsnag'],
        [t('أبطأ endpoints و jobs', 'Slowest endpoints and jobs'), 'Laravel Pulse, New Relic, Datadog'],
        [t('حالة الـ queues', 'Queue health'), t('Horizon dashboard + تنبيه على الـ wait time', 'Horizon dashboard + wait-time alerts')],
        [t('الـ app شغال أصلا؟', 'Is the app up at all?'), t('`/up` health route + uptime monitor', '`/up` health route + uptime monitor')],
        [t('الـ logs من كل الـ servers', 'Logs from every server'), t('stderr/JSON → CloudWatch، Loki، ELK', 'stderr/JSON → CloudWatch, Loki, ELK')],
      ),
      code('php', `
        <?php
        // bootstrap/app.php (Laravel 11+)
        return Application::configure(basePath: dirname(__DIR__))
            ->withRouting(
                web: __DIR__.'/../routes/web.php',
                api: __DIR__.'/../routes/api.php',
                health: '/up',
            )
            ->withExceptions(function (Exceptions $exceptions) {
                $exceptions->context(fn () => ['request_id' => request()->header('X-Request-Id')]);
            })
            ->create();
      `, {
        notes: [
          [7, 'health route جاهز للـ load balancer والـ uptime monitors.', 'A ready-made health route for load balancers and uptime monitors.'],
          [10, 'كل log فيه request id عشان تتبع request واحد عبر الـ services.', 'Every log carries a request id to trace one request across services.'],
        ],
      }),
      mistake(
        "إنك تنسى `queue:restart` بعد الـ deploy: الـ workers بيفضلوا شغالين بالكود القديم لحد ما حد يلاحظ bug غريب بعد أيام.",
        'Forgetting `queue:restart` after deploy: workers keep running old code until someone notices a strange bug days later.',
      ),
      mistake(
        "الـ cron شغال على كل الـ web servers من غير `onOneServer()`: الـ invoices بتتبعت 3 مرات.",
        'Running cron on every web server without `onOneServer()`: invoices go out three times.',
      ),
      best(
        "اعمل الـ deploy أوتوماتيك من الـ CI بعد ما الـ tests تعدي، مع rollback بأمر واحد، وتنبيهات على الأخطاء الجديدة بعد كل release.",
        'Automate deploys from CI after tests pass, with one-command rollback and alerts on new errors after each release.',
      ),
      ul(
        ['Backups للـ DB يومية + اختبار الـ restore فعلا.', 'Daily DB backups — and actually test restores.'],
        ['`php artisan down --secret=...` للصيانة الكبيرة مع وصول ليك إنت بس.', '`php artisan down --secret=...` for major maintenance while you keep access.'],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه لازم `php artisan queue:restart` في كل deploy؟', 'Why run `php artisan queue:restart` on every deploy?'),
      options: [t('عشان يمسح الـ jobs', 'To clear jobs'), t('الـ workers long-running وماسكين الكود القديم في الـ memory', 'Workers are long-running and hold old code in memory'), t('عشان الـ migrations', 'For migrations')],
      answer: 1,
      explanation: t('الـ restart بيخلي كل worker يخلص الـ job الحالية ويقفل، و Supervisor يشغله بالكود الجديد.', 'Restart makes each worker finish its current job and exit; Supervisor relaunches it with new code.'),
      difficulty: 'intermediate',
    },
    {
      q: t('عايز تغير اسم column في جدول عليه ترافيك من غير downtime. الأسلوب؟', 'You must rename a busy column without downtime. Approach?'),
      options: [t('`renameColumn` في migration واحدة', 'A single `renameColumn` migration'), t('expand/contract على أكتر من deploy', 'Expand/contract across several deploys'), t('وقف الموقع', 'Take the site down')],
      answer: 1,
      explanation: t('الكود القديم والجديد لازم يشتغلوا مع الـ schema في نفس الوقت أثناء الـ deploy.', 'Old and new code must both work with the schema during the deploy.'),
      difficulty: 'advanced',
    },
    {
      q: t('فين بيتشغل `config:cache` في Docker؟', 'Where should `config:cache` run with Docker?'),
      options: [t('في الـ build', 'At build time'), t('وقت الـ container startup', 'At container startup')],
      answer: 1,
      explanation: t('الـ env vars الحقيقية بتتحقن وقت التشغيل مش وقت الـ build.', 'Real env vars are injected at runtime, not build time.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('GitHub Actions pipeline للـ deploy', 'A GitHub Actions deploy pipeline'),
      difficulty: 'advanced',
      requirements: [
        t('يشغل `composer install` و Pint و PHPStan و `php artisan test` على كل push', 'Run `composer install`, Pint, PHPStan and `php artisan test` on every push'),
        t('على `main` بس، بعد نجاح الـ tests، يعمل SSH ويشغل `deploy.sh`', 'On `main` only, after tests pass, SSH in and run `deploy.sh`'),
      ],
      solution: {
        lang: 'yaml',
        code: `name: ci-cd
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      mysql:
        image: mysql:8.4
        env: { MYSQL_DATABASE: testing, MYSQL_ROOT_PASSWORD: root }
        ports: ['3306:3306']
        options: --health-cmd="mysqladmin ping" --health-interval=5s --health-retries=10
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with: { php-version: '8.4', extensions: 'pdo_mysql, redis', coverage: none }
      - run: composer install --no-interaction --prefer-dist
      - run: cp .env.example .env && php artisan key:generate
      - run: vendor/bin/pint --test
      - run: vendor/bin/phpstan analyse --memory-limit=1G
      - run: php artisan test --parallel
        env: { DB_CONNECTION: mysql, DB_HOST: 127.0.0.1, DB_DATABASE: testing, DB_USERNAME: root, DB_PASSWORD: root }

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: appleboy/ssh-action@v1
        with:
          host: \${{ secrets.DEPLOY_HOST }}
          username: deploy
          key: \${{ secrets.DEPLOY_KEY }}
          script: /var/www/shop/deploy.sh`,
      },
      explanation: t('الـ deploy مستني الـ test job (`needs`)، والـ secrets من GitHub Secrets مش في الـ repo.', 'Deploy waits for the test job (`needs`), and secrets come from GitHub Secrets, not the repo.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تعمل deploy لـ Laravel من غير downtime؟', 'How do you deploy Laravel with zero downtime?'),
      a: t(
        "release folders + atomic symlink: أجهز الـ release الجديد كامل (composer، assets، `optimize`)، أشغل migrations backward-compatible، أبدل الـ `current` symlink، أعمل reload لـ PHP-FPM عشان OPcache، و `queue:restart`. الـ rollback = أرجع الـ symlink للـ release اللي قبله. أدوات زي Envoyer و Deployer بتعمل كده.",
        'Release folders plus an atomic symlink: fully prepare the new release (composer, assets, `optimize`), run backward-compatible migrations, swap the `current` symlink, reload PHP-FPM for OPcache, and `queue:restart`. Rollback means pointing the symlink at the previous release. Envoyer and Deployer automate this.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إيه اللي لازم يتغير عشان تشغل Laravel على أكتر من server؟', 'What must change to run Laravel on several servers?'),
      a: t(
        "الـ sessions والـ cache والـ queues والـ locks في Redis (أو DB) مش files، الـ uploads في S3، الـ scheduler على server واحد أو `onOneServer()`، `TrustProxies` مظبوط ورا الـ load balancer، ونفس `APP_KEY` على كل السيرفرات.",
        'Sessions, cache, queues and locks in Redis (or DB) instead of files, uploads in S3, the scheduler on one server or with `onOneServer()`, `TrustProxies` configured behind the load balancer, and the same `APP_KEY` on every server.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['laravel-performance', 'laravel-queues-jobs', 'laravel-security', 'php-runtime-performance', 'infra'],
  realWorld: [
    t('Laravel Forge بيجهز Nginx و PHP-FPM و Supervisor و cron بنفس الإعدادات دي.', 'Laravel Forge provisions Nginx, PHP-FPM, Supervisor and cron with these same settings.'),
    t('فرق كتير بتشغل Laravel على Kubernetes بـ image واحدة و 3 deployments: web و worker و scheduler.', 'Many teams run Laravel on Kubernetes with one image and three deployments: web, worker and scheduler.'),
  ],
};

const lessons: Lesson[] = [deployment];
export default lessons;
