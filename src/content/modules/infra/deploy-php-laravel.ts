import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'infra-deploy-php-laravel',
  title: t('Production Deployment لـ PHP و Laravel', 'Production Deployment for PHP and Laravel'),
  summary: t(
    'تطبيق Laravel في production مش بس PHP-FPM + Nginx: فيه queue workers و scheduler و caches و migrations و OPcache. هنبني deploy كامل ونفهم كل جزء بيعمل إيه.',
    'A production Laravel app is more than PHP-FPM + Nginx: there are queue workers, the scheduler, caches, migrations and OPcache. Build a complete deploy and understand every part.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('الـ Deployment العملي', 'Practical Deployment'),
  prerequisites: ['infra-nginx-reverse-proxy', 'infra-deploy-node'],
  objectives: [
    t('تفهم الـ PHP request lifecycle مع FPM ودور OPcache', 'Understand the PHP request lifecycle with FPM and the role of OPcache'),
    t('تظبط FPM pool sizing بناءً على الذاكرة', 'Size an FPM pool from available memory'),
    t('تشغل queue workers و scheduler بشكل يعتمد عليه', 'Run queue workers and the scheduler reliably'),
    t('تكتب deploy script لـ Laravel بالترتيب الصح', 'Write a Laravel deploy script in the right order'),
  ],
  sections: [
    sec('architecture', t('شكل الـ Production', 'The production shape'), [
      p(
        'بعكس Node، PHP بيبدأ من الصفر مع كل request (shared-nothing): FPM worker ياخد الـ request، يشغل `public/index.php`، Laravel يعمل boot، يرد، وكل الـ state بيتمسح. ده بيخلي الـ memory leaks نادرة والـ scaling سهل — بس الـ boot لازم يبقى سريع، وده دور **OPcache** و **config/route/view cache**.',
        'Unlike Node, PHP starts fresh on every request (shared-nothing): an FPM worker takes the request, runs `public/index.php`, Laravel boots, responds, and all state is discarded. This makes memory leaks rare and scaling easy — but boot must be fast, which is the job of **OPcache** and the **config/route/view caches**.',
      ),
      diagram(`
        flowchart LR
          U["Users"] --> N["Nginx"]
          N -->|"FastCGI socket"| F["PHP-FPM pool - N workers"]
          F --> DB[("MySQL / Postgres")]
          F --> R[("Redis: cache, sessions, queues")]
          Q["queue:work x 3 - supervisor"] --> R
          Q --> DB
          S["cron: schedule:run every minute"] --> Q
      `, t('3 أنواع processes: web (FPM)، workers، scheduler — كلهم بنفس الكود.', 'Three process types: web (FPM), workers and the scheduler — all with the same code.')),
      table(
        [t('المكوّن', 'Component'), t('بيعمل إيه', 'What it does'), t('بيتشغل إزاي', 'How it runs')],
        ['PHP-FPM', t('بيخدم HTTP requests', 'Serves HTTP requests'), 'systemd `php8.3-fpm`'],
        ['queue:work', t('بينفذ jobs (emails، reports، webhooks)', 'Executes jobs (emails, reports, webhooks)'), 'Supervisor / systemd / Horizon'],
        ['scheduler', t('بيشغل المهام المجدولة في `routes/console.php`', 'Runs tasks scheduled in `routes/console.php`'), t('cron كل دقيقة', 'cron every minute')],
        ['OPcache', t('بيكاش الـ bytecode في الذاكرة', 'Caches compiled bytecode in memory'), t('PHP extension', 'A PHP extension')],
      ),
    ]),
    sec('fpm-opcache', t('ظبط FPM و OPcache', 'Tuning FPM and OPcache'), [
      code('ini', `
        ; /etc/php/8.3/fpm/pool.d/www.conf
        [www]
        user = www-data
        listen = /run/php/php8.3-fpm.sock
        pm = dynamic
        pm.max_children = 30
        pm.start_servers = 8
        pm.min_spare_servers = 4
        pm.max_spare_servers = 12
        pm.max_requests = 1000
        request_terminate_timeout = 60s
        pm.status_path = /fpm-status

        ; /etc/php/8.3/fpm/conf.d/10-opcache.ini
        opcache.enable=1
        opcache.memory_consumption=256
        opcache.max_accelerated_files=20000
        opcache.validate_timestamps=0
      `, {
        notes: [
          [6, 'أهم رقم: (RAM متاحة للـ PHP) ÷ (متوسط ذاكرة الـ worker). 2GB ÷ 64MB ≈ 30.', 'The key number: (RAM for PHP) ÷ (average worker memory). 2GB ÷ 64MB ≈ 30.'],
          [10, 'يعيد تشغيل الـ worker بعد 1000 request — حماية من leaks في extensions.', 'Recycle a worker after 1000 requests — protection from extension leaks.'],
          [12, 'يكشف `listen queue` — لو أكبر من صفر يبقى الـ workers مش كفاية.', 'Exposes `listen queue` — above zero means too few workers.'],
          [18, 'مش بيبص على الملفات اتغيرت ولا لأ — أسرع، بس لازم reload للـ FPM بعد كل deploy.', 'Never checks whether files changed — faster, but FPM must be reloaded after every deploy.'],
        ],
      }),
      warn(
        'مع `validate_timestamps=0` لو نسيت `systemctl reload php8.3-fpm` بعد الـ deploy، الكود القديم هيفضل شغال من الـ cache — وده أشهر "الـ deploy مش بيبان!".',
        'With `validate_timestamps=0`, forgetting `systemctl reload php8.3-fpm` after a deploy keeps serving old code from cache — the classic "my deploy is not showing up!".',
      ),
    ]),
    sec('workers', t('Queue workers والـ Scheduler', 'Queue workers and the scheduler'), [
      p(
        'الـ `queue:work` process طويلة العمر (عكس FPM): بتعمل boot لـ Laravel مرة وتفضل تسحب jobs. عشان كده (1) لازم supervisor يقومها لو وقعت، (2) لازم restart بعد كل deploy عشان تشوف الكود الجديد، (3) لازم حدود ذاكرة ووقت.',
        'A `queue:work` process is long-lived (unlike FPM): it boots Laravel once and keeps pulling jobs. So (1) a supervisor must restart it if it dies, (2) it must restart after every deploy to see new code, (3) it needs memory and time limits.',
      ),
      code('ini', `
        ; /etc/supervisor/conf.d/shop-worker.conf
        [program:shop-worker]
        command=php /var/www/shop/current/artisan queue:work redis --queue=high,default --sleep=1 --tries=3 --backoff=10 --max-time=3600 --memory=256
        process_name=%(program_name)s_%(process_num)02d
        numprocs=3
        user=www-data
        autostart=true
        autorestart=true
        stopwaitsecs=120
        stopasgroup=true
        redirect_stderr=true
        stdout_logfile=/var/log/shop-worker.log
      `, {
        notes: [
          [3, '`--queue=high,default` أولويات؛ `--tries` و `--backoff` للـ retries؛ `--max-time` يعيد تشغيل الـ worker كل ساعة.', '`--queue=high,default` sets priorities; `--tries` and `--backoff` handle retries; `--max-time` recycles hourly.'],
          [5, '3 processes متوازية.', 'Three parallel processes.'],
          [9, 'لازم أطول من أطول job، عشان الـ job اللي شغالة تخلص قبل الـ kill.', 'Must exceed the longest job so a running job finishes before the kill.'],
        ],
      }),
      code('bash', `
        # crontab -e -u www-data
        * * * * * cd /var/www/shop/current && php artisan schedule:run >> /dev/null 2>&1
      `, {
        notes: [[2, 'entry واحد بس؛ Laravel هو اللي بيقرر أنهي task عليها الدور.', 'A single entry; Laravel decides which tasks are due.']],
      }),
      code('php', `
        // routes/console.php (Laravel 11+)
        use Illuminate\\Support\\Facades\\Schedule;

        Schedule::command('reports:daily')->dailyAt('02:00')->onOneServer()->withoutOverlapping();
        Schedule::job(new PruneExpiredCarts)->hourly()->onOneServer();
      `, {
        notes: [[4, '`onOneServer()` (محتاج cache lock مشترك زي Redis) يمنع الـ task تتنفذ على كل سيرفر لو عندك أكتر من واحد.', '`onOneServer()` (needs a shared cache lock such as Redis) prevents the task running on every server when you have several.']],
      }),
      tip(
        'لو بتستخدم Redis queues، **Laravel Horizon** بيدير الـ workers بنفسه (auto-balancing) ويديك dashboard — بتشغل `php artisan horizon` تحت supervisor بدل `queue:work`.',
        'With Redis queues, **Laravel Horizon** manages workers itself (auto-balancing) and gives you a dashboard — run `php artisan horizon` under supervisor instead of `queue:work`.',
      ),
    ]),
    sec('deploy', t('الـ Deploy script', 'The deploy script'), [
      code('bash', `
        #!/usr/bin/env bash
        set -euo pipefail
        APP=/var/www/shop
        REL=$APP/releases/$(date +%Y%m%d%H%M%S)

        git clone --depth 1 git@github.com:acme/shop.git "$REL"
        cd "$REL"
        composer install --no-dev --optimize-autoloader --no-interaction
        npm ci && npm run build

        ln -sfn $APP/shared/.env "$REL/.env"
        rm -rf "$REL/storage" && ln -sfn $APP/shared/storage "$REL/storage"

        php artisan migrate --force
        php artisan optimize

        ln -sfn "$REL" $APP/current
        sudo systemctl reload php8.3-fpm
        php artisan queue:restart
      `, {
        notes: [
          [8, '`--optimize-autoloader` بيعمل classmap — autoload أسرع.', '`--optimize-autoloader` builds a classmap — faster autoloading.'],
          [12, 'الـ storage (logs، uploads محلية، cache files) متشارك بين الـ releases.', 'Storage (logs, local uploads, file cache) is shared across releases.'],
          [14, '`--force` لازم في production؛ والـ migration لازم تبقى backward-compatible.', '`--force` is required in production; the migration must stay backward-compatible.'],
          [15, 'الـ `optimize` بيعمل config:cache و route:cache و view:cache و event:cache مرة واحدة.', '`optimize` = config:cache + route:cache + view:cache + event:cache.'],
          [18, 'يمسح OPcache بـ graceful reload.', 'Clears OPcache via a graceful reload.'],
          [19, 'بيحط flag في الـ cache؛ كل worker يخلص الـ job الحالية ويخرج، وsupervisor يقومه بالكود الجديد.', 'Sets a cache flag; each worker finishes its current job and exits, and supervisor restarts it on new code.'],
        ],
      }),
      mistake(
        'تشغيل `php artisan config:cache` على جهازك وتعمل commit لـ `bootstrap/cache/config.php`. كده الـ config بتاع جهازك (بأسرارك المحلية) هو اللي بيشتغل في production. الـ caches بتتعمل على السيرفر وقت الـ deploy.',
        'Running `php artisan config:cache` locally and committing `bootstrap/cache/config.php`. Your local config (with local secrets) then runs in production. Caches are built on the server during deploy.',
      ),
      ul(
        ['**Cache driver**: Redis أو Memcached مش `file` لو عندك أكتر من سيرفر — وإلا كل سيرفر ليه cache منفصل.', '**Cache driver**: Redis or Memcached, not `file`, when you have several servers — otherwise each server has its own cache.'],
        ['**Sessions**: `redis` أو `database` للـ multi-server؛ **Uploads**: disk `s3`.', '**Sessions**: `redis` or `database` for multiple servers; **uploads**: the `s3` disk.'],
        ['`APP_DEBUG=false` دايماً في production — الـ debug page بتكشف الـ env.', '`APP_DEBUG=false` always in production — the debug page exposes env values.'],
        ['`php artisan down --secret=...` للـ maintenance الطويلة، و `up` بعدها.', '`php artisan down --secret=...` for long maintenance, then `up`.'],
      ),
      best(
        'استخدم أداة مجربة (Laravel Forge، Envoyer، Ploi، Deployer، أو Laravel Cloud) بدل ما تكتب كل ده يدوي — بس افهم الخطوات عشان تعرف تعمل debug.',
        'Use a proven tool (Laravel Forge, Envoyer, Ploi, Deployer or Laravel Cloud) rather than hand-rolling all of this — but understand the steps so you can debug them.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('بعد deploy الكود الجديد مش ظاهر، و `validate_timestamps=0`. الحل؟', 'After a deploy new code is not visible and `validate_timestamps=0`. Fix?'),
      options: [t('امسح الـ browser cache', 'Clear the browser cache'), t('`systemctl reload php8.3-fpm`', '`systemctl reload php8.3-fpm`'), t('`composer update`', '`composer update`'), t('reboot', 'Reboot')],
      answer: 1,
      explanation: t('OPcache لسه شايل الـ bytecode القديم.', 'OPcache still holds the old bytecode.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه لازم `queue:restart` بعد كل deploy؟', 'Why run `queue:restart` after each deploy?'),
      options: [t('عشان يمسح الـ jobs', 'To delete jobs'), t('الـ workers processes طويلة العمر وشايلة الكود القديم في الذاكرة', 'Workers are long-lived and hold old code in memory'), t('عشان Redis', 'For Redis'), t('مش لازم', 'Not needed')],
      answer: 1,
      explanation: t('بعكس FPM، الـ worker مش بيعمل boot مع كل job.', 'Unlike FPM, a worker does not boot per job.'),
      difficulty: 'intermediate',
    },
    {
      q: t('عندك 3 سيرفرات وكلهم عليهم cron للـ scheduler. التقرير اليومي اتبعت 3 مرات. الحل؟', 'Three servers all run the scheduler cron; the daily report went out three times. Fix?'),
      options: [t('امسح الـ cron من اتنين يدوي', 'Remove cron from two by hand'), t('`->onOneServer()` مع cache driver مشترك', '`->onOneServer()` with a shared cache driver'), t('`sleep` عشوائي', 'A random sleep'), t('مفيش حل', 'No fix')],
      answer: 1,
      explanation: t('بياخد atomic lock في Redis فسيرفر واحد بس ينفذ.', 'It takes an atomic lock in Redis so only one server runs it.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('احسب FPM pool', 'Size an FPM pool'),
      difficulty: 'intermediate',
      requirements: [
        t('سيرفر 4GB RAM؛ MySQL على سيرفر تاني؛ Nginx + OS + Redis ~ 1GB', 'A 4GB server; MySQL is elsewhere; Nginx + OS + Redis ≈ 1GB'),
        t('متوسط worker حسب `ps` = 70MB، و 3 queue workers كل واحد 120MB', 'Average worker per `ps` = 70MB, plus 3 queue workers at 120MB each'),
        t('احسب `pm.max_children` واشرح', 'Compute `pm.max_children` and explain'),
      ],
      solution: {
        lang: 'text',
        code: `Available  = 4096 - 1024 (OS/Nginx/Redis) - 3*120 (queue) = 2712 MB
Headroom   = 10% => ~2440 MB
max_children = 2440 / 70 ≈ 34  -> use 32

Measure: ps --no-headers -o rss -C php-fpm8.3 | awk '{s+=$1} END {print s/NR/1024 " MB"}'`,
      },
      explanation: t('سيب هامش عشان الـ spikes. لو `listen queue` في `/fpm-status` بيزيد باستمرار، المشكلة غالباً بطء (DB) مش عدد workers.', 'Leave headroom for spikes. If `listen queue` in `/fpm-status` keeps rising, the problem is usually slowness (DB), not worker count.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين الـ execution model بتاع PHP-FPM و Node.js وأثره على الـ deployment.', 'Contrast the PHP-FPM and Node.js execution models and their deployment impact.'),
      a: t(
        'PHP-FPM: process لكل request متزامن، shared-nothing، كل request بيعمل boot. الـ concurrency = عدد الـ workers، والـ leaks نادرة، والـ deploy محتاج OPcache reset. Node: process واحدة طويلة العمر بـ event loop بتخدم آلاف الـ connections؛ الـ concurrency عالية للـ I/O بس الـ CPU-bound بيوقف الكل، والـ state في الذاكرة لازم يتحرس منه (leaks)، والـ deploy = restart graceful. الاتنين محتاجين workers منفصلة للـ background jobs.',
        'PHP-FPM: one process per concurrent request, shared-nothing, boot per request. Concurrency equals worker count, leaks are rare, and deploys need an OPcache reset. Node: a long-lived process with an event loop serving thousands of connections; high I/O concurrency but CPU-bound work blocks everyone, in-memory state must be guarded (leaks), and deploys mean a graceful restart. Both need separate workers for background jobs.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تعمل scale لتطبيق Laravel من سيرفر واحد لـ 4؟', 'How do you scale a Laravel app from one server to four?'),
      a: t(
        'خليه stateless: sessions و cache و queues على Redis مشترك، uploads على S3، DB منفصلة (managed). load balancer قدامهم مع TrustProxies. الـ scheduler بـ `onOneServer()`، والـ workers ممكن على سيرفرات منفصلة. الـ deploy لكل السيرفرات بنفس الـ release، والـ migrations مرة واحدة بس.',
        'Make it stateless: sessions, cache and queues on shared Redis, uploads on S3, a separate (managed) DB. Put a load balancer in front with TrustProxies. Use `onOneServer()` for the scheduler; workers may live on separate servers. Deploy the same release everywhere and run migrations once.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['infra-nginx-reverse-proxy', 'infra-docker-compose', 'infra-deploy-node', 'laravel', 'php'],
  realWorld: [
    t('Laravel Forge بيظبط بالظبط Nginx + FPM + supervisor + cron بالشكل ده لكل سيرفر.', 'Laravel Forge provisions exactly this Nginx + FPM + supervisor + cron setup per server.'),
    t('Laravel Octane (Swoole/RoadRunner/FrankenPHP) بيخلي Laravel long-lived زي Node — أسرع، بس لازم تحذر من الـ state بين الـ requests.', 'Laravel Octane (Swoole/RoadRunner/FrankenPHP) makes Laravel long-lived like Node — faster, but you must beware of state leaking between requests.'),
  ],
};
export default lesson;
