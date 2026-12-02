import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const group = t('الأمان والأداء', 'Security and Performance');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-runtime-performance
  {
    id: 'php-runtime-performance',
    title: t('PHP-FPM و php.ini و OPcache والأداء', 'PHP-FPM, php.ini, OPcache and Performance'),
    summary: t(
      'إزاي الـ request بيوصل من Nginx لـ PHP-FPM ويتنفذ، الإعدادات المهمة في `php.ini` للـ production، إزاي OPcache والـ JIT بيسرّعوا، وإزاي تقيس وتحسن الأداء.',
      'How a request travels from Nginx to PHP-FPM and executes, the `php.ini` settings that matter in production, how OPcache and JIT speed things up, and how to measure and improve performance.',
    ),
    difficulty: 'advanced',
    minutes: 20,
    group,
    prerequisites: ['php-intro', 'php-composer-psr'],
    objectives: [
      t('ترسم الـ PHP request lifecycle من Nginx لحد الـ response', 'Draw the PHP request lifecycle from Nginx to the response'),
      t('تظبط `pm.max_children` بناء على الـ memory', 'Size `pm.max_children` based on memory'),
      t('تفهم OPcache والـ preloading والـ JIT وإمتى يفرقوا', 'Understand OPcache, preloading and JIT and when they matter'),
      t('تعمل profiling وتلاقي الـ bottleneck الحقيقي', 'Profile and find the real bottleneck'),
    ],
    sections: [
      sec('lifecycle', t('الـ Request lifecycle', 'The request lifecycle'), [
        p(
          "PHP مبنية على موديل **shared-nothing**: كل request بيبدأ من الصفر — بيحمل الكود، ينفذه، يرجع الرد، ويرمي كل حاجة (variables، objects، connections). ده بيخلي PHP بسيطة وآمنة ضد memory leaks، بس معناه إن الـ bootstrap بيتكرر في كل request — وهنا OPcache بيفرق.",
          'PHP follows a **shared-nothing** model: each request starts from zero — load the code, execute it, return the response, and throw everything away (variables, objects, connections). This makes PHP simple and resilient to memory leaks, but bootstrapping repeats on every request — which is where OPcache helps.',
        ),
        diagram(`
          sequenceDiagram
            participant B as Browser
            participant N as Nginx
            participant F as "PHP-FPM master"
            participant W as "FPM worker"
            participant O as OPcache
            participant D as MySQL
            B->>N: GET /orders
            N->>N: static file? no
            N->>F: FastCGI via unix socket
            F->>W: assign idle worker
            W->>O: compiled opcodes for index.php?
            O-->>W: cached opcodes - skip parsing
            W->>D: queries via PDO
            D-->>W: rows
            W-->>N: headers + body
            N-->>B: HTTP response
            W->>W: free request memory, wait for next
        `, t('Nginx بيخدم الملفات الـ static بنفسه وبيبعت الـ PHP بس لـ FPM.', 'Nginx serves static files itself and forwards only PHP to FPM.')),
        code('nginx', `
          server {
              listen 443 ssl http2;
              server_name shop.example.com;
              root /var/www/shop/public;
              index index.php;

              location / {
                  try_files $uri $uri/ /index.php?$query_string;
              }

              location ~ \\.php$ {
                  include fastcgi_params;
                  fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
                  fastcgi_pass unix:/run/php/php8.4-fpm.sock;
                  fastcgi_read_timeout 30s;
              }

              location ~ /\\. { deny all; }
          }
        `, {
          notes: [
            [4, 'الـ root هو `public/` بس — الكود والـ `.env` و `vendor/` بره متناول الويب.', 'The root is only `public/` — code, `.env` and `vendor/` stay out of web reach.'],
            [8, 'front controller: أي URL مش ملف حقيقي يروح لـ `index.php` (زي Laravel).', 'Front controller: any URL that is not a real file goes to `index.php` (like Laravel).'],
            [14, 'Unix socket أسرع من TCP لما Nginx و FPM على نفس الجهاز.', 'A Unix socket is faster than TCP when Nginx and FPM share a host.'],
            [18, 'يمنع الوصول لـ `.env` و `.git`.', 'Blocks access to `.env` and `.git`.'],
          ],
        }),
      ]),
      sec('fpm', t('PHP-FPM: الـ process manager', 'PHP-FPM: the process manager'), [
        p(
          "FPM عنده master process بيدير pool من الـ workers. كل worker بيخدم request واحد في المرة. يعني عدد الـ requests المتزامنة = عدد الـ workers. لو كلهم مشغولين، الـ requests الجديدة بتستنى في الـ queue (والـ users يشوفوا بطء أو 502/504).",
          'FPM has a master process managing a pool of workers. Each worker serves one request at a time, so concurrent requests = number of workers. When all are busy, new requests queue up (users see slowness or 502/504).',
        ),
        code('ini', `
          ; /etc/php/8.4/fpm/pool.d/www.conf
          [www]
          listen = /run/php/php8.4-fpm.sock
          pm = dynamic
          pm.max_children = 40
          pm.start_servers = 10
          pm.min_spare_servers = 5
          pm.max_spare_servers = 15
          pm.max_requests = 1000
          request_terminate_timeout = 30s
          request_slowlog_timeout = 5s
          slowlog = /var/log/php-fpm/slow.log
          pm.status_path = /fpm-status
        `, {
          notes: [
            [4, '`dynamic` يزود ويقلل الـ workers؛ `static` عدد ثابت (أحسن للسيرفرات المخصصة)؛ `ondemand` للسيرفرات قليلة الترافيك.', '`dynamic` scales workers; `static` keeps a fixed count (best on dedicated servers); `ondemand` suits low-traffic hosts.'],
            [5, 'أهم رقم: الحد الأقصى للـ requests المتزامنة.', 'The most important number: maximum concurrent requests.'],
            [9, 'بيعيد تشغيل الـ worker بعد 1000 request — بيحمي من memory leaks في extensions.', 'Recycles a worker after 1000 requests — guards against leaky extensions.'],
            [11, 'أي request أبطأ من 5 ثواني يتسجل stack trace بتاعه — كنز للـ debugging.', 'Any request slower than 5s gets its stack trace logged — a debugging goldmine.'],
          ],
        }),
        table(
          [t('الحساب', 'Calculation'), t('مثال', 'Example')],
          [t('RAM متاحة لـ PHP', 'RAM available to PHP'), t('4GB من 8GB (الباقي MySQL/Redis/OS)', '4GB of 8GB (rest for MySQL/Redis/OS)')],
          [t('متوسط memory للـ worker', 'Average worker memory'), t('~60MB (قيسه بـ `ps`)', '~60MB (measure with `ps`)')],
          ['`pm.max_children`', '4096 / 60 ≈ 68 → 60'],
        ),
        warn(
          "`max_children` أكبر من اللي الـ RAM تستحمله = swap، والسيرفر كله يبطأ جدا أو الـ OOM killer يقتل processes. أقل من اللازم = requests مستنية والـ CPU فاضي.",
          'A `max_children` larger than RAM can hold means swapping and a crawling server, or the OOM killer. Too small means queued requests while CPU sits idle.',
        ),
      ]),
      sec('ini', t('إعدادات php.ini للـ production', 'php.ini settings for production'), [
        table(
          [t('الإعداد', 'Setting'), t('Production', 'Production'), t('ليه', 'Why')],
          ['`display_errors`', '`Off`', t('ماتكشفش paths و SQL للمستخدم', 'Never reveal paths or SQL to users')],
          ['`log_errors`', '`On`', t('الأخطاء تروح للـ log', 'Errors go to the log')],
          ['`error_reporting`', '`E_ALL`', t('سجّل كل حاجة، اعرض ولا حاجة', 'Log everything, show nothing')],
          ['`memory_limit`', '`256M`', t('حد لكل request، مش للسيرفر', 'Per-request cap, not per server')],
          ['`max_execution_time`', '`30`', t('CPU time للـ script (على Linux مش بيعد وقت الـ I/O)', 'Script CPU time (on Linux excludes I/O wait)')],
          ['`expose_php`', '`Off`', t('شيل header `X-Powered-By`', 'Removes the `X-Powered-By` header')],
          ['`session.cookie_secure`', '`1`', t('cookies على HTTPS بس', 'HTTPS-only cookies')],
          ['`realpath_cache_size`', '`4096K`', t('أقل `stat` calls على ملفات كتير', 'Fewer `stat` calls with many files')],
        ),
        code('bash', `
          php --ini                         # which php.ini files are loaded
          php -i | grep -E 'memory_limit|opcache.enable'
          php -m                            # loaded extensions
          sudo systemctl reload php8.4-fpm  # apply changes without dropping requests
        `),
        info(
          "الـ CLI والـ FPM ليهم `php.ini` منفصل (`/etc/php/8.4/cli/` و `/etc/php/8.4/fpm/`). تعديل واحد مش بيأثر على التاني — مصدر لخبطة شائع.",
          'CLI and FPM use separate `php.ini` files (`/etc/php/8.4/cli/` and `/etc/php/8.4/fpm/`). Editing one does not affect the other — a common source of confusion.',
        ),
      ]),
      sec('opcache', t('OPcache و Preloading و JIT', 'OPcache, preloading and JIT'), [
        p(
          "من غير OPcache، كل request بيعمل: قراية الملف → tokenize → parse لـ AST → compile لـ opcodes → تنفيذ. OPcache بيخزن الـ opcodes في shared memory بين كل الـ workers، فالخطوات الأولى بتتشال. في app زي Laravel ده ممكن يفرق 2-3x.",
          'Without OPcache, every request does: read file → tokenize → parse to AST → compile to opcodes → execute. OPcache stores opcodes in memory shared by all workers, eliminating the first steps. For an app like Laravel it can be a 2–3x difference.',
        ),
        diagram(`
          flowchart LR
            S["source .php"] --> L["Lexer"] --> P["Parser - AST"] --> C["Compiler"] --> O["Opcodes"]
            O --> VM["Zend VM executes"]
            O -. stored in .-> SHM["OPcache shared memory"]
            SHM -. next request .-> VM
            VM -. hot code, optional .-> JIT["JIT - machine code"]
        `),
        code('ini', `
          ; production opcache.ini
          opcache.enable=1
          opcache.memory_consumption=256
          opcache.interned_strings_buffer=32
          opcache.max_accelerated_files=50000
          opcache.validate_timestamps=0
          opcache.preload=/var/www/shop/preload.php
          opcache.preload_user=www-data
          opcache.jit=tracing
          opcache.jit_buffer_size=64M
        `, {
          notes: [
            [5, 'لازم يكون أكبر من عدد ملفات الـ PHP (vendor بيبقى فيه آلاف).', 'Must exceed your PHP file count (vendor alone has thousands).'],
            [6, '`0` = مش بيشيك إذا الملف اتغير → أسرع، بس لازم `reload` لـ FPM بعد كل deploy.', '`0` skips change checks → faster, but you must reload FPM after every deploy.'],
            [7, 'Preloading (PHP 7.4+): يحمّل classes في الذاكرة مرة واحدة وقت ما FPM يبدأ.', 'Preloading (PHP 7.4+) loads classes into memory once when FPM starts.'],
            [9, 'الـ JIT (PHP 8+) بيفرق في الـ CPU-heavy code (math، image processing)، تأثيره قليل على web apps اللي وقتها في I/O.', 'JIT (PHP 8+) helps CPU-heavy code (math, image processing); little effect on I/O-bound web apps.'],
          ],
        }),
        version(
          "PHP 8.4: إعداد الـ JIT الافتراضي اتغير لـ `opcache.jit=disable` مع `jit_buffer_size` افتراضي 64M، فلازم تفعله صراحة. الـ JIT متاح من PHP 8.0.",
          'PHP 8.4 changed JIT defaults to `opcache.jit=disable` with a 64M default `jit_buffer_size`, so enable it explicitly. JIT has been available since PHP 8.0.',
        ),
        mistake(
          "`validate_timestamps=0` من غير reload بعد الـ deploy: الكود الجديد اتنزل بس السيرفر لسه بينفذ القديم من الـ cache.",
          '`validate_timestamps=0` without reloading after deploy: the new code is on disk but the server keeps running the cached old code.',
        ),
      ]),
      sec('profiling', t('القياس قبل التحسين', 'Measure before optimizing'), [
        p(
          "في 90% من الـ web apps الوقت بيروح في الـ I/O: queries (N+1، indexes ناقصة)، HTTP calls خارجية، ملفات. نادرا ما تكون الـ PHP code نفسها. عشان كده قيس الأول.",
          'In about 90% of web apps time goes to I/O: queries (N+1, missing indexes), external HTTP calls, files. Rarely the PHP code itself. So measure first.',
        ),
        code('php', `
          <?php
          $t0 = hrtime(true);
          $m0 = memory_get_usage();

          $orders = $repo->latestByUser(42); // code under test

          printf(
              "time: %.1fms, memory: %.1fKB, peak: %.1fMB\\n",
              (hrtime(true) - $t0) / 1e6,
              (memory_get_usage() - $m0) / 1024,
              memory_get_peak_usage(true) / 1048576,
          );
        `, {
          notes: [[2, '`hrtime` = monotonic nanoseconds، أدق من `microtime`.', '`hrtime` gives monotonic nanoseconds, more precise than `microtime`.']],
          output: 'time: 3.4ms, memory: 12.5KB, peak: 4.0MB',
        }),
        table(
          [t('الأداة', 'Tool'), t('بتستخدمها لـ', 'Use it for')],
          ['Xdebug profiler + KCachegrind', t('profiling محلي تفصيلي (بطيء، مش لـ production)', 'Detailed local profiling (slow, not for production)')],
          ['Blackfire / Tideways / SPX', t('profiling في staging/production بـ overhead قليل', 'Low-overhead staging/production profiling')],
          ['FPM slowlog', t('stack trace للـ requests البطيئة', 'Stack traces of slow requests')],
          [t('MySQL slow query log', 'MySQL slow query log'), t('الـ queries البطيئة', 'Slow queries')],
          ['New Relic / Datadog APM', t('صورة كاملة: DB، HTTP، cache لكل endpoint', 'Full picture per endpoint: DB, HTTP, cache')],
        ),
        best(
          "ترتيب التحسين المعتاد: OPcache صح → شيل N+1 وضيف indexes → cache للحاجات الغالية (Redis) → انقل الشغل التقيل لـ queue → بعدين فكّر في Octane/FrankenPHP أو scaling.",
          'Typical optimization order: correct OPcache → remove N+1 and add indexes → cache expensive work (Redis) → move heavy work to a queue → then consider Octane/FrankenPHP or scaling out.',
        ),
        tip(
          "الـ persistent app servers (Laravel Octane مع Swoole/RoadRunner/FrankenPHP) بيشيلوا الـ bootstrap من كل request لأن الـ app بيفضل في الـ memory — بس ساعتها الـ shared-nothing مبقاش موجود، وأي static/singleton state ممكن يتسرب بين الـ requests.",
          'Persistent app servers (Laravel Octane with Swoole/RoadRunner/FrankenPHP) remove per-request bootstrap because the app stays in memory — but shared-nothing is gone, so static/singleton state can leak between requests.',
        ),
        ul(
          ['خلي `composer dump-autoload -o` في الـ deploy.', 'Run `composer dump-autoload -o` on deploy.'],
          ['شغّل أحدث PHP version: كل release بيجيب تحسينات أداء ببلاش.', 'Run the latest PHP version: each release brings free performance gains.'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('سيرفر فيه `pm.max_children = 20` و 20 request كل واحد مستني API بطيء. الـ request رقم 21؟', 'A server has `pm.max_children = 20` and 20 requests are all waiting on a slow API. Request #21?'),
        options: [t('يتنفذ عادي', 'Runs normally'), t('يستنى في الـ queue لحد ما worker يفضى (أو timeout)', 'Waits in the queue until a worker frees up (or times out)'), t('FPM يعمل worker جديد بلا حدود', 'FPM spawns unlimited new workers')],
        answer: 1,
        explanation: t('كل worker = request واحد في المرة.', 'Each worker handles one request at a time.'),
        difficulty: 'intermediate',
      },
      {
        q: t('OPcache بيخزن إيه؟', 'What does OPcache store?'),
        options: [t('الـ HTML الناتج', 'The rendered HTML'), t('الـ opcodes المترجمة في shared memory', 'Compiled opcodes in shared memory'), t('نتايج الـ queries', 'Query results')],
        answer: 1,
        explanation: t('مش cache للـ output، cache للكود المترجم.', 'Not an output cache — a cache of compiled code.'),
        difficulty: 'beginner',
      },
      {
        q: t('`opcache.validate_timestamps=0`. بعد الـ deploy لازم...', '`opcache.validate_timestamps=0`. After deploying you must...'),
        options: [t('ولا حاجة', 'Do nothing'), t('reload لـ PHP-FPM (أو `opcache_reset`)', 'Reload PHP-FPM (or `opcache_reset`)'), t('restart لـ MySQL', 'Restart MySQL')],
        answer: 1,
        explanation: t('وإلا الكود القديم يفضل شغال من الـ cache.', 'Otherwise old code keeps running from cache.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('احسب إعدادات FPM لسيرفر حقيقي', 'Size FPM for a real server'),
        difficulty: 'intermediate',
        requirements: [
          t('سيرفر 16GB، MySQL بياخد 6GB، Redis و OS 2GB', '16GB server; MySQL uses 6GB, Redis and OS 2GB'),
          t('متوسط الـ worker بـ `ps` طلع 75MB', '`ps` shows workers average 75MB'),
          t('اكتب الـ pool config واشرح الأرقام', 'Write the pool config and justify the numbers'),
        ],
        solution: {
          lang: 'ini',
          code: `; available for PHP: 16 - 6 - 2 = 8GB = 8192MB
; 8192 / 75 ≈ 109 -> keep ~15% headroom -> 90
[www]
pm = static
pm.max_children = 90
pm.max_requests = 1000
request_terminate_timeout = 30s
request_slowlog_timeout = 3s
slowlog = /var/log/php-fpm/slow.log

; measure worker memory:
; ps --no-headers -o rss -C php-fpm8.4 | awk '{s+=$1} END {print s/NR/1024 " MB"}'`,
        },
        explanation: t('سيرفر مخصص للـ app فـ `static` بيتجنب تكلفة إنشاء workers وقت الضغط. الـ headroom بيحمي من requests بتاكل memory أكتر من المتوسط.', 'A dedicated app server suits `static`, avoiding spawn costs under load. Headroom protects against requests using more than average memory.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ PHP request lifecycle مع Nginx و PHP-FPM.', 'Explain the PHP request lifecycle with Nginx and PHP-FPM.'),
        a: t(
          "Nginx بيستقبل الـ request؛ لو ملف static بيرجعه، غير كده بيبعته بـ FastCGI لـ FPM. الـ master بيدي الـ request لـ worker فاضي. الـ worker بيجيب الـ opcodes من OPcache (أو يعمل compile)، ينفذ الـ front controller، الـ autoloader يحمل الـ classes، الكود يكلم DB/cache، والـ output يرجع لـ Nginx ومنه للـ client. في الآخر كل state الـ request بيتمسح والـ worker يستنى الجاي.",
          'Nginx receives the request; static files are served directly, everything else goes via FastCGI to FPM. The master hands it to an idle worker, which gets opcodes from OPcache (or compiles), runs the front controller, autoloads classes, talks to DB/cache, and returns output to Nginx and the client. Finally all request state is freed and the worker waits for the next one.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('الموقع بيرجع 502 تحت الضغط. تدور فين؟', 'The site returns 502 under load. Where do you look?'),
        a: t(
          "502 غالبا يعني Nginx مش لاقي FPM أو الـ worker مات. أشوف FPM log لـ \"server reached pm.max_children\"، الـ OOM killer في `dmesg`، الـ slowlog عشان أعرف إيه اللي محجّز الـ workers (غالبا API خارجي من غير timeout أو query بطيئة)، و `/fpm-status` للـ listen queue. الحل حسب السبب: timeouts، تحسين الـ queries، أو ضبط `max_children` حسب الـ RAM.",
          '502 usually means Nginx cannot reach FPM or a worker died. Check the FPM log for "server reached pm.max_children", the OOM killer in `dmesg`, the slowlog to see what ties up workers (often an external API without timeouts or a slow query), and `/fpm-status` for the listen queue. Fix accordingly: timeouts, query tuning, or memory-based `max_children`.',
        ),
        level: 'advanced',
        kind: 'debugging',
      },
    ],
    related: ['php-intro', 'php-composer-psr', 'php-database-patterns', 'infra', 'laravel'],
    realWorld: [
      t('كل استضافات Laravel (Forge، Ploi) بتعمل Nginx + PHP-FPM + OPcache بالإعدادات دي.', 'Every Laravel host setup (Forge, Ploi) is Nginx + PHP-FPM + OPcache with these settings.'),
      t('الـ Docker images الرسمية `php:8.4-fpm` بتيجي من غير OPcache مفعّل — لازم تفعله.', 'Official `php:8.4-fpm` Docker images ship without OPcache enabled — you must enable it.'),
    ],
  },
];

export default lessons;
