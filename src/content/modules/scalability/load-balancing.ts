import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'scalability-load-balancing',
  title: t('الـ Load Balancing: الـ Algorithms و L4 مقابل L7 والـ Health Checks', 'Load Balancing: Algorithms, L4 vs L7 and Health Checks'),
  summary: t(
    'الـ load balancer بيوزع الـ traffic إزاي، الفرق بين round robin و least connections و consistent hashing، الفرق بين L4 و L7، وإزاي تكتب health checks مابتوقعش النظام بدل ما تحميه.',
    'How a load balancer distributes traffic, round robin vs least connections vs consistent hashing, L4 vs L7, and how to write health checks that protect the system instead of taking it down.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('أساسيات الـ Scaling', 'Scaling fundamentals'),
  prerequisites: ['scalability-scaling'],
  objectives: [
    t('تشرح دور الـ load balancer في الـ scaling والـ availability', 'Explain the load balancer’s role in scaling and availability'),
    t('تختار algorithm مناسب لنوع الـ workload', 'Choose an algorithm appropriate to the workload'),
    t('تفرق بين L4 و L7 load balancing وإمكانيات كل واحد', 'Distinguish L4 from L7 load balancing and their capabilities'),
    t('تصمم liveness و readiness checks صح', 'Design correct liveness and readiness checks'),
  ],
  sections: [
    sec('what', t('الـ Load Balancer بيعمل إيه؟', 'What does a load balancer do?'), [
      p(
        "الـ **load balancer** واقف قدام مجموعة servers (اسمها **pool** أو **upstream** أو **target group**) وبيوزع الـ requests عليهم. زي موظف الاستقبال في مصلحة حكومية بيقولك \"روح شباك 3\" — بيشوف مين فاضي ومين مقفول. بيعمل 3 حاجات أساسية: **توزيع الحمل**، **شيل الـ servers العيانة** (health checks)، و**نقطة دخول واحدة** (IP/DNS واحد للعملاء).",
        "A **load balancer** sits in front of a group of servers (a **pool**, **upstream** or **target group**) and distributes requests across them. Like the receptionist at a government office saying \"go to window 3\" — they see who is free and who is closed. It does three core things: **distributes load**, **removes unhealthy servers** (health checks), and **provides one entry point** (a single IP/DNS for clients).",
      ),
      diagram(`
        sequenceDiagram
          participant C as Client
          participant LB as Load Balancer
          participant A as Server A
          participant B as Server B
          LB->>A: GET /healthz (every 5s)
          A-->>LB: 200 OK
          LB->>B: GET /healthz
          B-->>LB: 503
          Note over LB: B marked unhealthy, removed from pool
          C->>LB: GET /api/orders
          LB->>A: forward request
          A-->>LB: 200 + JSON
          LB-->>C: 200 + JSON
      `),
      p(
        "وعشان الـ LB نفسه مايبقاش SPOF ([[sd-basics-spof]])، بيتعمل منه أكتر من نسخة: الـ managed LBs (AWS ALB، GCP LB) redundant أصلاً، ولو بتشغل Nginx/HAProxy بنفسك بتحط اتنين بـ floating IP (keepalived) أو DNS بيشاور على الاتنين.",
        "So the LB itself is not a SPOF ([[sd-basics-spof]]), it runs redundantly: managed LBs (AWS ALB, GCP LB) are redundant by design, and if you run Nginx/HAProxy yourself you deploy two with a floating IP (keepalived) or DNS pointing at both.",
      ),
    ]),
    sec('algorithms', t('الـ Algorithms', 'Algorithms'), [
      table(
        [t('الـ Algorithm', 'Algorithm'), t('بيشتغل إزاي', 'How it works'), t('مناسب لـ', 'Good for'), t('العيب', 'Drawback')],
        ['Round robin', t('واحد ورا التاني بالدور', 'Each server in turn'), t('Requests متشابهة، servers متساوية', 'Similar requests, identical servers'), t('مابيعرفش إن server مشغول بـ request تقيل', 'Blind to a server busy with a heavy request')],
        ['Weighted round robin', t('server أقوى ياخد نصيب أكبر', 'Stronger servers get a larger share'), t('Servers بأحجام مختلفة، canary 5%', 'Mixed server sizes, 5% canary'), t('الأوزان ثابتة', 'Static weights')],
        ['Least connections', t('يبعت للي عنده أقل connections مفتوحة', 'Send to the server with fewest open connections'), t('Requests مدتها مختلفة جداً، WebSockets', 'Highly variable request durations, WebSockets'), t('محتاج يتابع الـ state', 'Must track state')],
        ['Least response time / EWMA', t('يبعت للأسرع حالياً', 'Send to the currently fastest'), t('Latency-sensitive APIs', 'Latency-sensitive APIs'), t('ممكن يغرق server لسه قايم وفاضي', 'Can flood a freshly started, idle server')],
        ['IP hash / consistent hashing', t('نفس الـ key → نفس الـ server', 'Same key → same server'), t('Caches محلية، sharded backends', 'Local caches, sharded backends'), t('توزيع غير متساوي لو keys قليلة', 'Uneven with few hot keys')],
        ['Power of two choices', t('اختار 2 عشوائي وخد الأقل حمل', 'Pick two at random, choose the less loaded'), t('Clusters كبيرة بـ LBs كتير', 'Large clusters with many LBs'), t('—', '—')],
      ),
      tip(
        "الـ **consistent hashing** مهم جداً لما الـ backend نفسه stateful (cache nodes، shards): لما تضيف أو تشيل node، أقل نسبة keys بتتنقل. هنشرحه بالتفصيل في [[distributed]].",
        "**Consistent hashing** matters most when the backend is stateful (cache nodes, shards): adding or removing a node moves the minimum share of keys. Covered in depth in [[distributed]].",
      ),
      code('nginx', `
        upstream api {
            least_conn;
            server 10.0.1.10:3000 max_fails=3 fail_timeout=10s;
            server 10.0.1.11:3000 max_fails=3 fail_timeout=10s;
            server 10.0.1.12:3000 weight=2;           # bigger instance
            server 10.0.1.13:3000 backup;             # only if others are down
            keepalive 64;
        }

        server {
            listen 443 ssl;
            server_name api.example.com;
            location / {
                proxy_pass http://api;
                proxy_http_version 1.1;
                proxy_set_header Connection "";
                proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
                proxy_set_header X-Forwarded-Proto $scheme;
                proxy_next_upstream error timeout http_502 http_503;
                proxy_next_upstream_tries 2;
            }
        }
      `, {
        title: t('Nginx كـ L7 load balancer', 'Nginx as an L7 load balancer'),
        notes: [
          [2, '`least_conn` بدل الـ round robin الافتراضي.', '`least_conn` instead of the default round robin.'],
          [3, 'Passive health check: 3 أخطاء خلال 10 ثواني → الـ server يتشال 10 ثواني.', 'Passive health check: 3 failures within 10 s → server removed for 10 s.'],
          [7, 'يعيد استخدام الـ TCP connections للـ backends بدل ما يفتح جديدة كل request.', 'Reuses TCP connections to backends instead of opening one per request.'],
          [17, 'الـ app يعرف الـ IP الحقيقي للعميل — لازم Express يعمل `app.set(\'trust proxy\', 1)`.', 'The app learns the real client IP — Express needs `app.set(\'trust proxy\', 1)`.'],
          [19, 'خلي بالك: retry على server تاني آمن بس للـ requests الـ idempotent.', 'Careful: retrying on another server is safe only for idempotent requests.'],
        ],
      }),
    ]),
    sec('l4-l7', t('L4 مقابل L7', 'L4 vs L7'), [
      p(
        "الـ **L4** (transport layer) بيشوف بس IP و port و TCP/UDP — مابيفتحش الـ request. سريع جداً ورخيص وبيعدي أي protocol. الـ **L7** (application layer) بيقرا الـ HTTP: الـ path والـ headers والـ cookies، فيقدر يعمل routing ذكي، TLS termination، retries، compression، rate limiting. (الـ layers دي اتشرحت في [[http]].)",
        "**L4** (transport layer) sees only IP, port and TCP/UDP — it never opens the request. Very fast, cheap, and passes any protocol. **L7** (application layer) reads HTTP: path, headers and cookies, enabling smart routing, TLS termination, retries, compression and rate limiting. (The layers are covered in [[http]].)",
      ),
      table(
        [t('الجانب', 'Aspect'), 'L4', 'L7'],
        [t('بيشوف', 'Sees'), 'IP, port, TCP/UDP', t('HTTP method، path، headers، cookies، body', 'HTTP method, path, headers, cookies, body')],
        [t('Routing', 'Routing'), t('حسب الـ port بس', 'By port only'), t('`/api/*` لـ service، `/images/*` لـ service تانية', '`/api/*` to one service, `/images/*` to another')],
        ['TLS', t('Passthrough غالباً', 'Usually passthrough'), t('Termination + إعادة تشفير اختيارية', 'Termination + optional re-encryption')],
        [t('الأداء', 'Performance'), t('ملايين connections، latency ميكروثواني', 'Millions of connections, microsecond latency'), t('أبطأ شوية، CPU أكتر', 'Slightly slower, more CPU')],
        [t('أمثلة', 'Examples'), 'AWS NLB, HAProxy (tcp mode), IPVS', 'AWS ALB, Nginx, Envoy, Traefik, HAProxy (http mode)'],
      ),
      diagram(`
        flowchart LR
          U["Clients"] --> NLB["L4 NLB - static IPs, TCP"]
          NLB --> E1["Envoy / Nginx L7"]
          NLB --> E2["Envoy / Nginx L7"]
          E1 -->|"/api/orders"| O["orders-service"]
          E1 -->|"/api/users"| US["users-service"]
          E2 -->|"/ws"| WS["realtime-service"]
      `, t('تصميم شائع: L4 بره (سرعة و IPs ثابتة) و L7 جوه (routing ذكي).', 'A common layout: L4 at the edge (speed, static IPs) and L7 inside (smart routing).')),
    ]),
    sec('health', t('الـ Health Checks صح', 'Health checks done right'), [
      p(
        "الـ health check هو اللي بيقرر الـ server ياخد traffic ولا لأ — ولو اتكتب غلط ممكن **يوقع النظام كله**. فيه نوعين: **active** (الـ LB بيبعت request كل كام ثانية) و**passive** (بيراقب الـ responses الحقيقية ويشيل اللي بيفشل). وفي Kubernetes بنفرق بين:",
        "The health check decides whether a server receives traffic — and when written badly it can **take the whole system down**. There are **active** checks (the LB probes every few seconds) and **passive** ones (it watches real responses and ejects failures). Kubernetes further distinguishes:",
      ),
      ul(
        ["**Liveness**: \"الـ process عايش ولا معلّق؟\" لو فشل → restart. لازم يبقى خفيف جداً ومايفحصش dependencies.", "**Liveness**: \"is the process alive or hung?\" Failure → restart. Must be very light and must not check dependencies."],
        ["**Readiness**: \"أقدر أستقبل traffic دلوقتي؟\" لو فشل → يتشال من الـ LB بس من غير restart. بيفحص الحاجات اللي من غيرها مايقدرش يشتغل خالص.", "**Readiness**: \"can I take traffic now?\" Failure → removed from the LB without restart. Checks only what it cannot work without."],
        ["**Startup**: بيدي وقت للـ apps البطيئة في القومة قبل ما الـ liveness يبدأ.", "**Startup**: gives slow-starting apps time before liveness kicks in."],
      ),
      code('typescript', `
        let shuttingDown = false;

        app.get('/livez', (_req, res) => res.sendStatus(200));   // event loop is responsive

        app.get('/readyz', async (_req, res) => {
          if (shuttingDown) return res.sendStatus(503);          // drain before exit
          try {
            await db.query('SELECT 1');                          // hard dependency only
            res.sendStatus(200);
          } catch {
            res.sendStatus(503);
          }
        });

        process.on('SIGTERM', () => {
          shuttingDown = true;                                   // LB stops sending new requests
          setTimeout(() => server.close(() => process.exit(0)), 10_000);
        });
      `, {
        notes: [
          [3, 'الـ liveness مابيلمسش الـ DB: لو الـ DB وقعت، الـ restart مش هيصلحها وهيعمل restart loop.', 'Liveness never touches the DB: if the DB is down, restarting will not help and causes restart loops.'],
          [8, 'Redis مش هنا لو الـ app يقدر يشتغل من غيره (cache) — وإلا Redis يقع = كل الـ pods تتشال.', 'Redis is not checked if the app can run without it (cache) — otherwise a Redis outage ejects every pod.'],
          ['15-18', 'Graceful drain: الـ readiness يفشل الأول، الـ LB يبطل يبعت، وبعدين نقفل.', 'Graceful drain: readiness fails first, the LB stops routing, then we close.'],
        ],
      }),
      warn(
        "لو الـ health check بيفحص dependency مشتركة (DB، Redis) وهي اتقطعت لحظياً، **كل** الـ instances هتفشل في نفس الوقت والـ LB هيشيلهم كلهم → outage كامل بدل degradation. الـ AWS ALB عنده \"fail open\": لو كل الـ targets unhealthy بيبعت لهم كلهم.",
        "If the health check probes a shared dependency (DB, Redis) and it blips, **every** instance fails at once and the LB ejects them all → a full outage instead of degradation. AWS ALB \"fails open\": if every target is unhealthy, it routes to all of them.",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "الـ app بيشوف IP الـ LB كـ IP العميل، فالـ rate limiting بيعمل block لكل الناس مرة واحدة. استخدم `X-Forwarded-For` مع `trust proxy` مظبوط على عدد الـ hops.",
        "The app sees the LB’s IP as the client IP, so rate limiting blocks everyone at once. Use `X-Forwarded-For` with `trust proxy` set to the correct number of hops.",
      ),
      mistake(
        "الـ `keepAliveTimeout` بتاع Node (5 ثواني default) أقل من idle timeout الـ LB (60 ثانية في ALB). Node بيقفل الـ connection والـ LB لسه فاكرها مفتوحة ويبعت عليها → 502 عشوائية. خلي `server.keepAliveTimeout` أكبر من idle timeout الـ LB (مثلاً 65 ثانية).",
        "Node’s `keepAliveTimeout` (5 s by default) is shorter than the LB idle timeout (60 s on ALB). Node closes the connection while the LB still considers it open and sends a request on it → random 502s. Set `server.keepAliveTimeout` above the LB idle timeout (e.g. 65 s).",
      ),
      best(
        "استخدم **connection draining** (deregistration delay) في كل deploy، و slow start للـ instances الجديدة عشان الـ caches بتاعتها تسخن قبل ما تاخد نصيبها كامل.",
        "Use **connection draining** (deregistration delay) on every deploy, and slow start for new instances so their caches warm up before they get a full share.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Requests مدتها بين 5ms و 30 ثانية (تقارير). أنسب algorithm؟', 'Requests range from 5 ms to 30 s (reports). Best algorithm?'),
      options: ['Round robin', 'Least connections', 'IP hash', 'Random'],
      answer: 1,
      explanation: t('Round robin هيكدّس requests تقيلة على server واحد؛ least connections بيراعي الشغل الحالي.', 'Round robin can stack heavy requests on one server; least connections accounts for current work.'),
      difficulty: 'intermediate',
    },
    {
      q: t('محتاج تبعت `/api/*` لـ service و `/static/*` لـ service تانية. محتاج…', 'You must route `/api/*` to one service and `/static/*` to another. You need…'),
      options: ['L4', 'L7', 'DNS round robin', t('أي واحد', 'Either')],
      answer: 1,
      explanation: t('الـ path جزء من الـ HTTP request؛ الـ L4 مابيشوفهوش.', 'The path is part of the HTTP request; L4 cannot see it.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه الـ liveness probe مايفحصش الـ database؟', 'Why should a liveness probe not check the database?'),
      options: [t('عشان بطيء', 'It is slow'), t('عشان وقوع الـ DB هيعمل restart لكل الـ pods من غير فايدة', 'A DB outage would restart every pod for no benefit'), t('عشان الـ DB مش مهمة', 'The DB is unimportant'), t('عشان security', 'Security')],
      answer: 1,
      explanation: t('الـ restart مش هيصلح الـ DB، وهيزود الحمل وقت القومة.', 'Restarting does not fix the DB and adds load during restarts.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اكتب config لـ HAProxy أو Nginx لـ API بـ canary', 'Write an HAProxy or Nginx config for an API with a canary'),
      difficulty: 'intermediate',
      requirements: [
        t('3 servers v1 ووحد v2 ياخد ~10% من الـ traffic', 'Three v1 servers and one v2 server taking ~10% of traffic'),
        t('Passive health checks، و retry على server تاني لـ GET بس', 'Passive health checks, and retry on another server for GET only'),
      ],
      solution: {
        lang: 'nginx',
        code: `upstream api {
    least_conn;
    server 10.0.1.10:3000 weight=3 max_fails=3 fail_timeout=10s;  # v1
    server 10.0.1.11:3000 weight=3 max_fails=3 fail_timeout=10s;  # v1
    server 10.0.1.12:3000 weight=3 max_fails=3 fail_timeout=10s;  # v1
    server 10.0.1.20:3000 weight=1 max_fails=3 fail_timeout=10s;  # v2 canary ~10%
    keepalive 32;
}

server {
    listen 443 ssl;
    location / {
        proxy_pass http://api;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        # Nginx never retries non-idempotent methods (POST, PATCH) by default
        proxy_next_upstream error timeout http_502 http_503;
        proxy_next_upstream_tries 2;
    }
}`,
      },
      explanation: t('الأوزان 3+3+3+1 = 10 فالـ canary ياخد ~10%. Nginx من 1.9.13 مابيعملش retry للـ POST/PATCH إلا لو ضفت `non_idempotent`.', 'Weights 3+3+3+1 = 10 so the canary gets ~10%. Since 1.9.13, Nginx does not retry POST/PATCH unless you add `non_idempotent`.'),
    },
  ],
  interview: [
    {
      q: t('الفرق بين L4 و L7 load balancer وإمتى تستخدم كل واحد؟', 'Difference between L4 and L7 load balancers and when to use each?'),
      a: t("L4 بيوزع على مستوى TCP/UDP من غير ما يفتح الـ request — سريع جداً، بيعدي أي protocol، مناسب للـ edge والـ static IPs وغير HTTP (databases، gRPC passthrough). L7 بيقرا HTTP فيقدر يعمل path/host routing، TLS termination، header-based canaries، retries، و auth. غالباً بنستخدم الاتنين: L4 قدام و L7 (Nginx/Envoy/ALB) وراه.", "L4 balances at TCP/UDP level without opening the request — very fast, protocol-agnostic, suited to the edge, static IPs and non-HTTP traffic (databases, gRPC passthrough). L7 reads HTTP and can do path/host routing, TLS termination, header-based canaries, retries and auth. Often both: L4 in front, L7 (Nginx/Envoy/ALB) behind it."),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('بعد deploy، كل الـ pods اتشالت من الـ LB والموقع وقع رغم إن الكود سليم. إيه الاحتمالات؟', 'After a deploy every pod was removed from the LB and the site went down although the code was fine. What could it be?'),
      a: t("أول شك: الـ readiness check بيفحص dependency مشتركة (Redis/DB/third-party) واللي اتقطعت أو اتغير الـ config بتاعها، فكل الـ pods فشلت مع بعض. أو الـ check path اتغير أو بقى محتاج auth. أو الـ timeout بتاع الـ check أقل من وقت الرد تحت الحمل. الحل: readiness يفحص الـ hard dependencies بس بـ timeout معقول، liveness خفيف، والـ LB يبقى fail-open، ونضيف alert على عدد الـ healthy targets.", "First suspect: the readiness check probes a shared dependency (Redis/DB/third party) that blipped or changed config, so every pod failed together. Or the check path changed or now requires auth, or the check timeout is shorter than response time under load. Fix: readiness checks only hard dependencies with sane timeouts, liveness stays light, the LB fails open, and alert on healthy-target count."),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['scalability-scaling', 'sd-basics-availability', 'http', 'infra', 'distributed'],
  realWorld: [
    t('AWS بيقدم ALB (L7) و NLB (L4) كخدمتين منفصلتين بالظبط عشان الفرق ده.', 'AWS offers ALB (L7) and NLB (L4) as separate services precisely because of this distinction.'),
    t('Envoy (اللي ورا Istio) بيستخدم least-request مع power of two choices كـ default.', 'Envoy (behind Istio) uses least-request with power-of-two-choices by default.'),
    t('Cloudflare و GitHub بيستخدموا L4 load balancers مبنية على eBPF/XDP لملايين الـ packets في الثانية.', 'Cloudflare and GitHub run eBPF/XDP-based L4 load balancers handling millions of packets per second.'),
  ],
};

export default lesson;
