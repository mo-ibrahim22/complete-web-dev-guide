import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'infra-nginx-reverse-proxy',
  title: t('Nginx كـ Reverse Proxy و Load Balancer', 'Nginx as a Reverse Proxy and Load Balancer'),
  summary: t(
    'Nginx هو الباب الأمامي لأغلب تطبيقات الويب: بيستقبل HTTPS، بيقدم الـ static files، وبيوزع الـ requests على الـ backends. هنفهم الـ config سطر سطر.',
    'Nginx is the front door of most web apps: it terminates HTTPS, serves static files and distributes requests across backends. We will read its configuration line by line.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('السيرفرات والشبكة', 'Servers and Networking'),
  prerequisites: ['infra-servers-linux'],
  objectives: [
    t('تفرق بين forward proxy و reverse proxy و load balancer', 'Distinguish a forward proxy, a reverse proxy and a load balancer'),
    t('تكتب server block لتطبيق Node وتطبيق PHP-FPM', 'Write a server block for a Node app and for a PHP-FPM app'),
    t('تفعّل HTTPS بـ Let\'s Encrypt وتظبط الـ headers الصح للـ upstream', 'Enable HTTPS with Let\'s Encrypt and pass the right headers upstream'),
    t('توزع الحمل على أكتر من instance بـ upstream block', 'Spread load across several instances with an upstream block'),
  ],
  sections: [
    sec('what', t('يعني إيه Reverse Proxy؟', 'What is a reverse proxy?'), [
      p(
        'بص، الـ **forward proxy** بيقف قدام الـ clients (زي proxy الشركة اللي بيخرج بيه الموظفين على النت). الـ **reverse proxy** بيقف قدام الـ servers: الـ client فاكر إنه بيكلم سيرفر واحد، والحقيقة إن Nginx بيستلم الـ request ويوديه لتطبيق جوه (Node على 3000، PHP-FPM على socket، إلخ).',
        'A **forward proxy** sits in front of clients (like a corporate proxy employees use to reach the internet). A **reverse proxy** sits in front of servers: the client believes it talks to one server, while Nginx actually receives the request and forwards it to an internal app (Node on 3000, PHP-FPM on a socket, etc.).',
      ),
      diagram(`
        flowchart LR
          C["Clients"] -->|"HTTPS :443"| N["Nginx - TLS, gzip, static, rate limit"]
          N -->|"/api"| A1["node :3001"]
          N -->|"/api"| A2["node :3002"]
          N -->|"*.php"| F["php-fpm socket"]
          N -->|"/assets"| S["/var/www/public"]
      `, t('Nginx واحد قدام كذا backend.', 'One Nginx in front of several backends.')),
      p(
        'ليه نحطه؟ (1) **TLS termination** في مكان واحد، (2) static files أسرع بكتير من Node، (3) بيحمي التطبيق من الـ slow clients لأنه بيعمل buffering للـ request والـ response، (4) load balancing، (5) rate limiting و caching و gzip. Nginx مبني على event loop (زي Node) فبيمسك عشرات الآلاف من الـ connections بذاكرة قليلة.',
        'Why add it? (1) **TLS termination** in one place, (2) static files far faster than Node, (3) it shields the app from slow clients by buffering requests and responses, (4) load balancing, (5) rate limiting, caching and gzip. Nginx is event-loop based (like Node), so it holds tens of thousands of connections with little memory.',
      ),
      table(
        [t('المكوّن', 'Component'), t('بيقف قدام', 'Sits in front of'), t('مثال', 'Example')],
        ['Forward proxy', t('الـ clients', 'Clients'), 'Squid, corporate proxy'],
        ['Reverse proxy', t('الـ servers', 'Servers'), 'Nginx, Caddy, Traefik'],
        ['Load balancer', t('مجموعة servers متطابقة', 'A pool of identical servers'), 'Nginx upstream, HAProxy, AWS ALB'],
        ['API gateway', t('microservices + منطق API (auth، quotas)', 'Microservices plus API logic (auth, quotas)'), 'Kong, AWS API Gateway'],
      ),
    ]),
    sec('config-anatomy', t('تشريح الـ config', 'Anatomy of the config'), [
      p(
        'الـ config متقسم contexts: `http` جواه `server` (موقع/domain) جواه `location` (path). Nginx بيختار الـ `server` حسب `listen` و `server_name`، وبعدين أنسب `location`: الـ exact (`=`) الأول، بعدين أطول prefix، بس الـ regex (`~`) بيكسب على الـ prefix إلا لو استخدمت `^~`.',
        'Config is split into contexts: `http` contains `server` (a site/domain) which contains `location` (a path). Nginx picks the `server` by `listen` and `server_name`, then the best `location`: exact (`=`) first, then the longest prefix, but a regex (`~`) beats a prefix unless the prefix uses `^~`.',
      ),
      code('nginx', `
        # /etc/nginx/sites-available/shop.conf
        upstream shop_api {
            least_conn;
            server 127.0.0.1:3001 max_fails=3 fail_timeout=10s;
            server 127.0.0.1:3002 max_fails=3 fail_timeout=10s;
            keepalive 32;
        }

        server {
            listen 80;
            server_name shop.example.com;
            return 301 https://$host$request_uri;
        }

        server {
            listen 443 ssl;
            http2 on;
            server_name shop.example.com;

            ssl_certificate     /etc/letsencrypt/live/shop.example.com/fullchain.pem;
            ssl_certificate_key /etc/letsencrypt/live/shop.example.com/privkey.pem;

            client_max_body_size 10m;
            gzip on;
            gzip_types application/json text/css application/javascript;

            location /assets/ {
                root /var/www/shop/public;
                expires 1y;
                add_header Cache-Control "public, immutable";
            }

            location /api/ {
                proxy_pass http://shop_api;
                proxy_http_version 1.1;
                proxy_set_header Connection "";
                proxy_set_header Host $host;
                proxy_set_header X-Real-IP $remote_addr;
                proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
                proxy_set_header X-Forwarded-Proto $scheme;
                proxy_read_timeout 30s;
            }
        }
      `, {
        title: t('Reverse proxy + load balancing لتطبيق Node', 'Reverse proxy + load balancing for a Node app'),
        notes: [
          [3, '`least_conn` يبعت للـ instance اللي عندها أقل connections مفتوحة؛ الافتراضي round-robin.', '`least_conn` sends to the instance with the fewest open connections; the default is round-robin.'],
          [4, 'بعد 3 فشلات في 10 ثواني الـ server بيتشال من الدوران مؤقتاً (passive health check).', 'After 3 failures within 10s the server is temporarily removed (a passive health check).'],
          [6, '`keepalive` بيخلي connections مفتوحة للـ upstream بدل handshake جديد كل request.', '`keepalive` keeps upstream connections open instead of a new handshake per request.'],
          [12, 'أي HTTP بيتحول لـ HTTPS بـ 301.', 'Any HTTP request is redirected to HTTPS with a 301.'],
          [17, 'صيغة `http2 on;` جديدة من Nginx 1.25.1؛ القديمة كانت `listen 443 ssl http2`.', '`http2 on;` is the syntax since Nginx 1.25.1; the legacy form was `listen 443 ssl http2`.'],
          [29, '`immutable` مع اسم file فيه hash يعني الـ browser مش هيسأل تاني خالص.', '`immutable` with a hashed filename means the browser never revalidates.'],
          ['34-35', 'لازم الاتنين عشان الـ keepalive للـ upstream يشتغل.', 'Both lines are required for upstream keepalive to work.'],
          ['37-39', 'من غيرهم التطبيق هيشوف IP بتاع Nginx و http بدل https.', 'Without them the app sees Nginx\'s IP and http instead of https.'],
        ],
      }),
      warn(
        'لما التطبيق ورا proxy لازم تقوله يثق في `X-Forwarded-*`: في Express `app.set(\'trust proxy\', 1)`، في Laravel `TrustProxies` middleware. لو نسيت: الـ rate limiting هيشوف كل الناس IP واحد، والـ secure cookies والـ redirects هتبوظ.',
        'When the app sits behind a proxy you must tell it to trust `X-Forwarded-*`: in Express `app.set(\'trust proxy\', 1)`, in Laravel the `TrustProxies` middleware. Forget it and rate limiting sees everyone as one IP, while secure cookies and redirects break.',
      ),
    ]),
    sec('php-fpm', t('Nginx + PHP-FPM', 'Nginx + PHP-FPM'), [
      p(
        'PHP مش بيعمل listen على HTTP بنفسه في الـ production. Nginx بيكلم **PHP-FPM** (FastCGI Process Manager) — pool من PHP workers — عن طريق Unix socket. كل worker بيخدم request واحد في المرة، فعدد الـ workers (`pm.max_children`) هو سقف الـ concurrency بتاعك.',
        'PHP does not listen on HTTP itself in production. Nginx talks to **PHP-FPM** (FastCGI Process Manager) — a pool of PHP workers — over a Unix socket. Each worker serves one request at a time, so the worker count (`pm.max_children`) is your concurrency ceiling.',
      ),
      code('nginx', `
        server {
            listen 443 ssl;
            server_name app.example.com;
            root /var/www/app/current/public;
            index index.php;

            location / {
                try_files $uri $uri/ /index.php?$query_string;
            }

            location ~ \\.php$ {
                include fastcgi_params;
                fastcgi_pass unix:/run/php/php8.3-fpm.sock;
                fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
                fastcgi_param DOCUMENT_ROOT $realpath_root;
            }

            location ~ /\\.(?!well-known) { deny all; }
        }
      `, {
        title: t('Laravel خلف Nginx', 'Laravel behind Nginx'),
        notes: [
          [4, 'الـ root لازم يكون `public/` بس — عمرك ما تعرض `.env` أو `vendor/`.', 'The root must be `public/` only — never expose `.env` or `vendor/`.'],
          [8, 'لو الـ file مش موجود، ابعت كل حاجة للـ front controller `index.php`.', 'If no file matches, route everything to the `index.php` front controller.'],
          [15, '`$realpath_root` بيحل الـ symlink — مهم مع deploy بـ `current -> releases/xyz`.', '`$realpath_root` resolves symlinks — important with `current -> releases/xyz` deploys.'],
          [19, 'يمنع الوصول لأي dotfile زي `.env` و `.git`.', 'Blocks access to dotfiles such as `.env` and `.git`.'],
        ],
      }),
      tip(
        'حساب تقريبي: لو كل PHP worker بياخد 60MB وعندك 2GB فاضية للـ FPM، يبقى `pm.max_children` حوالي 30. أكتر من كده هتوصل للـ swap أو الـ OOM killer.',
        'Rule of thumb: if each PHP worker uses 60MB and you have 2GB free for FPM, `pm.max_children` is about 30. More than that pushes you into swap or the OOM killer.',
      ),
    ]),
    sec('tls-ops', t('HTTPS والتشغيل اليومي', 'HTTPS and daily operations'), [
      code('bash', `
        sudo apt install nginx certbot python3-certbot-nginx
        sudo ln -s /etc/nginx/sites-available/shop.conf /etc/nginx/sites-enabled/
        sudo nginx -t
        sudo systemctl reload nginx
        sudo certbot --nginx -d shop.example.com
        sudo certbot renew --dry-run
        sudo tail -f /var/log/nginx/error.log
      `, {
        title: t('الأوامر اللي هتستخدمها كل يوم', 'Commands you will use daily'),
        notes: [
          [3, 'دايماً `nginx -t` قبل الـ reload — بيتأكد إن الـ syntax سليم.', 'Always `nginx -t` before reloading — it validates the syntax.'],
          [4, '`reload` بيبدأ workers جديدة بالـ config الجديد ويخلي القديمة تخلص — من غير downtime.', '`reload` starts new workers with the new config and lets old ones finish — no downtime.'],
          [5, 'certbot بيجيب شهادة مجانية ويعدل الـ server block؛ الشهادة صالحة 90 يوم وفيه timer بيجددها.', 'certbot fetches a free certificate and edits the server block; certs last 90 days and a timer renews them.'],
        ],
        output: `nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful`,
      }),
      table(
        [t('الـ status', 'Status'), t('معناه من Nginx', 'Meaning from Nginx'), t('أول حاجة تبص عليها', 'First thing to check')],
        ['502 Bad Gateway', t('الـ upstream رافض الـ connection أو قفلها', 'Upstream refused or dropped the connection'), t('التطبيق شغال؟ الـ port صح؟', 'Is the app running? Correct port?')],
        ['504 Gateway Timeout', t('الـ upstream مردش في `proxy_read_timeout`', 'Upstream did not answer within `proxy_read_timeout`'), t('query بطيئة، worker pool مليان', 'Slow query, saturated worker pool')],
        ['413 Payload Too Large', t('الـ body أكبر من `client_max_body_size`', 'Body exceeds `client_max_body_size`'), t('زود الحد لـ upload endpoints بس', 'Raise the limit on upload endpoints only')],
      ),
      mistake(
        'إنك تحل 504 بإنك تزود `proxy_read_timeout` لـ 300 ثانية. كده بتخبي المشكلة وبتخلي الـ workers محجوزة. الحل: شغل طويل يروح background job ([[caching-messaging]]) والـ endpoint يرجع 202.',
        'Fixing a 504 by raising `proxy_read_timeout` to 300 seconds. That hides the problem and keeps workers busy. The fix: move long work to a background job ([[caching-messaging]]) and return 202.',
      ),
      best(
        'خلي الـ config في Git (أو Ansible/Docker image)، فعّل `server_tokens off;`، وحط `limit_req` على login و APIs الحساسة.',
        'Keep the config in Git (or Ansible/a Docker image), set `server_tokens off;`, and apply `limit_req` to login and sensitive APIs.',
      ),
    ]),
    sec('rate-limit-cache', t('Rate limiting و caching في Nginx', 'Rate limiting and caching in Nginx'), [
      code('nginx', `
        limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;
        proxy_cache_path /var/cache/nginx keys_zone=api_cache:50m max_size=1g inactive=10m;

        server {
            location = /api/login {
                limit_req zone=login burst=3 nodelay;
                proxy_pass http://shop_api;
            }
            location /api/products {
                proxy_cache api_cache;
                proxy_cache_valid 200 60s;
                proxy_cache_use_stale error timeout updating;
                add_header X-Cache $upstream_cache_status;
                proxy_pass http://shop_api;
            }
        }
      `, {
        notes: [
          [1, '5 طلبات في الدقيقة لكل IP، و 10MB ذاكرة تكفي حوالي 160 ألف IP.', '5 requests per minute per IP; 10MB of memory holds about 160k IPs.'],
          [6, '`burst=3` يسمح بدفعة صغيرة؛ الزيادة بترجع 503 (أو اللي تحدده بـ `limit_req_status`).', '`burst=3` allows a small spike; excess gets 503 (or whatever `limit_req_status` sets).'],
          [12, 'لو التطبيق واقع، رجّع نسخة قديمة من الـ cache بدل error.', 'If the app is down, serve a stale cached copy instead of an error.'],
          [13, 'header مفيد للـ debugging: HIT أو MISS أو STALE.', 'A handy debugging header: HIT, MISS or STALE.'],
        ],
      }),
      ul(
        ['الـ rate limiting المتوزع على كذا instance محتاج store مشترك زي Redis — شوف [[scalability]].', 'Distributed rate limiting across several instances needs a shared store such as Redis — see [[scalability]].'],
        ['الـ micro-caching (ثانية أو اتنين) على endpoints عامة ممكن يشيل 90% من الحمل وقت الـ spikes.', 'Micro-caching (one or two seconds) on public endpoints can absorb 90% of load during spikes.'],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الفرق الأساسي بين forward و reverse proxy؟', 'What is the core difference between a forward and a reverse proxy?'),
      options: [
        t('الـ forward بيمثل الـ clients، والـ reverse بيمثل الـ servers', 'Forward represents clients; reverse represents servers'),
        t('الـ reverse أسرع دايماً', 'Reverse is always faster'),
        t('الـ forward بيدعم HTTPS بس', 'Forward only supports HTTPS'),
        t('مفيش فرق', 'There is no difference'),
      ],
      answer: 0,
      explanation: t('الاتجاه هو الفرق: مين اللي مستخبي ورا الـ proxy.', 'Direction is the difference: who is hidden behind the proxy.'),
      difficulty: 'beginner',
    },
    {
      q: t('Nginx بيرجع 502 والتطبيق باين واقع. إيه أول خطوة؟', 'Nginx returns 502 and the app seems down. First step?'),
      options: [t('تزود proxy_read_timeout', 'Raise proxy_read_timeout'), t('تقرا error.log وتتأكد بـ `ss -tlnp` إن التطبيق بيسمع', 'Read error.log and check with `ss -tlnp` that the app listens'), t('تعمل restart للسيرفر', 'Reboot the server'), t('تمسح الـ cache', 'Clear the cache')],
      answer: 1,
      explanation: t('502 غالباً connection refused — يعني مفيش حد بيسمع على الـ port.', '502 is usually connection refused — nothing is listening on the port.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `X-Forwarded-Proto` مهم؟', 'Why does `X-Forwarded-Proto` matter?'),
      options: [t('بيسرّع الـ TLS', 'It speeds up TLS'), t('عشان التطبيق يعرف إن الـ request الأصلي كان HTTPS فيبني URLs وcookies صح', 'So the app knows the original request was HTTPS and builds URLs and cookies correctly'), t('بيعمل gzip', 'It enables gzip'), t('مطلوب للـ HTTP/2', 'Required for HTTP/2')],
      answer: 1,
      explanation: t('الـ TLS اتقفل عند Nginx، فالتطبيق بيشوف http إلا لو قلتله.', 'TLS ended at Nginx, so the app sees http unless told otherwise.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`nginx -s reload` بيعمل إيه للـ connections الحالية؟', 'What does a reload do to existing connections?'),
      options: [t('بيقطعها', 'Drops them'), t('بيخلي الـ workers القديمة تخلصها والجديدة تاخد الجديد', 'Old workers finish them while new workers take new ones'), t('بيعمل restart للـ OS', 'Restarts the OS'), t('مفيش تأثير وبيتجاهل الـ config', 'Nothing, the config is ignored')],
      answer: 1,
      explanation: t('graceful reload هو اللي بيخلي تعديل الـ config من غير downtime.', 'Graceful reload is what allows config changes without downtime.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Nginx قدام SPA و API', 'Nginx in front of an SPA and an API'),
      difficulty: 'intermediate',
      requirements: [
        t('الـ SPA (React/Angular build) في `/var/www/web/dist` وأي path مش موجود يرجع `index.html`', 'The SPA build lives in `/var/www/web/dist`; unknown paths fall back to `index.html`'),
        t('`/api/` يروح لـ 2 instances من Node على 4000 و 4001', '`/api/` goes to two Node instances on 4000 and 4001'),
        t('الـ assets المتسمّية بـ hash تتكاش سنة', 'Hashed assets are cached for a year'),
      ],
      hints: [t('`try_files $uri /index.php` بس بـ `index.html`.', 'Same `try_files` idea, but with `index.html`.')],
      solution: {
        lang: 'nginx',
        code: `upstream api { server 127.0.0.1:4000; server 127.0.0.1:4001; keepalive 16; }

server {
    listen 443 ssl;
    http2 on;
    server_name app.example.com;
    root /var/www/web/dist;

    location /api/ {
        proxy_pass http://api;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location / {
        try_files $uri /index.html;
        add_header Cache-Control "no-cache";
    }
}`,
      },
      explanation: t('`index.html` نفسه لازم `no-cache` عشان الـ deploy الجديد يبان فوراً، والـ assets immutable لأن اسمها بيتغير مع كل build.', '`index.html` itself must be `no-cache` so a new deploy shows immediately, while assets are immutable because their names change every build.'),
    },
  ],
  interview: [
    {
      q: t('ليه نحط Nginx قدام Node لو Node يقدر يعمل HTTPS لوحده؟', 'Why put Nginx in front of Node if Node can serve HTTPS itself?'),
      a: t(
        'Node يقدر، بس Nginx أكفأ في TLS والـ static files والـ gzip، وبيعمل buffering للـ slow clients فالـ event loop مش بيتحجز، وبيوزع على كذا process (Node single-threaded)، وبيدي rate limiting و caching و zero-downtime reload. كمان بيخلي التطبيق يشتغل كـ user عادي على port عالي.',
        'Node can, but Nginx is more efficient at TLS, static files and gzip, it buffers slow clients so the event loop is not held, it balances across several processes (Node is single-threaded), and it offers rate limiting, caching and zero-downtime reloads. It also lets the app run as an unprivileged user on a high port.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('في Kubernetes مين بيعمل الدور ده؟', 'Who plays this role in Kubernetes?')],
    },
    {
      q: t('المستخدمين بيشتكوا من 504 وقت الـ peak بس. حلل.', 'Users report 504s only at peak. Analyse.'),
      a: t(
        '504 يعني الـ upstream بطيء مش واقع. وقت الـ peak غالباً الـ worker pool (PHP-FPM `max_children` أو DB pool) مليان والـ requests مستنية في طابور. أبص على FPM status (`listen queue`)، الـ slow query log، و p99 latency. الحلول: queries أسرع، caching، تزويد instances، ونقل الشغل الطويل لـ queue — مش تزويد الـ timeout.',
        'A 504 means the upstream is slow, not down. At peak the worker pool (PHP-FPM `max_children` or DB pool) is usually saturated and requests wait in a queue. Check FPM status (`listen queue`), the slow query log and p99 latency. Fixes: faster queries, caching, more instances and moving long work to a queue — not raising the timeout.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['infra-servers-linux', 'infra-docker', 'infra-deploy-php-laravel', 'scalability-load-balancing', 'http'],
  realWorld: [
    t('Nginx بيخدم نسبة ضخمة من أكبر المواقع في العالم، وغالباً كـ reverse proxy قدام تطبيق.', 'Nginx serves a huge share of the busiest sites in the world, usually as a reverse proxy in front of an app.'),
    t('الـ Ingress Controller الأشهر في Kubernetes (ingress-nginx) هو Nginx مع config متولد أوتوماتيك.', 'The most common Kubernetes ingress controller (ingress-nginx) is Nginx with generated config.'),
    t('Laravel Forge و Ploi بيولدوا بالظبط server block زي اللي فوق لكل موقع.', 'Laravel Forge and Ploi generate essentially the server block above for each site.'),
  ],
};
export default lesson;
