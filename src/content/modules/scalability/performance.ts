import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'scalability-performance',
  title: t('الـ Performance Profiling وأساسيات الـ CDN', 'Performance Profiling and CDN Basics'),
  summary: t(
    'إزاي تلاقي الـ bottleneck الحقيقي بدل التخمين: percentiles، load testing بـ k6، profiling لـ Node بـ flame graphs، الـ slow queries بـ EXPLAIN، وإزاي الـ CDN بيقرب المحتوى من المستخدم ويشيل الحمل عن الـ origin.',
    'How to find the real bottleneck instead of guessing: percentiles, load testing with k6, profiling Node with flame graphs, slow queries with EXPLAIN, and how a CDN brings content closer to users and offloads the origin.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الـ Performance', 'Performance'),
  prerequisites: ['scalability-service-communication'],
  objectives: [
    t('تقيس الـ latency بالـ percentiles مش بالمتوسط', 'Measure latency with percentiles, not averages'),
    t('تعمل load test وتفسر نتايجه', 'Run a load test and interpret its results'),
    t('تستخدم flame graphs و EXPLAIN ANALYZE تلاقي السبب', 'Use flame graphs and EXPLAIN ANALYZE to find the cause'),
    t('تشرح إزاي الـ CDN بيشتغل وتظبط الـ cache headers', 'Explain how a CDN works and set cache headers correctly'),
  ],
  sections: [
    sec('measure', t('قيس الأول: Percentiles', 'Measure first: percentiles'), [
      p(
        "\"الموقع بطيء\" مش معلومة. أول خطوة دايماً: **قيس**. والمتوسط بيكدب: لو 99 request أخدوا 50ms وواحد أخد 5 ثواني، المتوسط ~100ms وكله تمام — بس المستخدم ده زعلان. عشان كده بنبص على **p50** (الوسيط)، **p95**، و**p99**: 99% من الـ requests أسرع من الرقم ده. والمستخدم اللي بيفتح صفحة فيها 20 request هيقابل الـ p99 في أغلب الزيارات!",
        "\"The site is slow\" is not data. Step one is always to **measure**. Averages lie: if 99 requests take 50 ms and one takes 5 s, the average is ~100 ms and all looks fine — yet that user is unhappy. So we watch **p50** (median), **p95** and **p99**: 99% of requests are faster than that number. A page making 20 requests will hit the p99 on most visits!",
      ),
      ul(
        ["**Latency**: وقت الـ request الواحد (percentiles).", "**Latency**: time per request (percentiles)."],
        ["**Throughput**: requests في الثانية اللي النظام يقدر يخدمها.", "**Throughput**: requests per second the system can serve."],
        ["**Saturation**: قد إيه الـ resource مليان (CPU، connections pool، queue depth).", "**Saturation**: how full a resource is (CPU, connection pool, queue depth)."],
        ["**Errors**: نسبة الفشل — الأربعة دول هم الـ **golden signals** من Google SRE.", "**Errors**: failure rate — these four are Google SRE’s **golden signals**."],
      ),
      tip(
        "**قانون Little**: `concurrency = throughput × latency`. لو 200 req/s وكل واحد 0.5 ثانية، فيه 100 request شغالين في أي لحظة — يعني الـ DB pool بتاع 20 connection هيبقى هو الـ bottleneck لو كل request ماسك connection طول الوقت.",
        "**Little’s law**: `concurrency = throughput × latency`. At 200 req/s and 0.5 s each, 100 requests are in flight at any moment — so a 20-connection DB pool becomes the bottleneck if each request holds a connection throughout.",
      ),
    ]),
    sec('load-test', t('الـ Load Testing بـ k6', 'Load testing with k6'), [
      code('javascript', `
        import http from 'k6/http';
        import { check, sleep } from 'k6';

        export const options = {
          stages: [
            { duration: '2m', target: 100 },    // ramp up
            { duration: '5m', target: 100 },    // steady
            { duration: '2m', target: 400 },    // stress
            { duration: '1m', target: 0 },
          ],
          thresholds: {
            http_req_duration: ['p(95)<300', 'p(99)<800'],
            http_req_failed: ['rate<0.01'],
          },
        };

        export default function () {
          const res = http.get(\`\${__ENV.BASE_URL}/api/products?category=phones\`);
          check(res, { 'status 200': r => r.status === 200 });
          sleep(Math.random() * 2);              // think time like a real user
        }
      `, {
        title: t('سكريبت k6 بـ thresholds', 'A k6 script with thresholds'),
        notes: [
          [8, 'مرحلة الـ stress بتكشف نقطة الانكسار: الـ latency بتقفز فجأة لما resource يتشبع.', 'The stress stage reveals the breaking point: latency jumps abruptly when a resource saturates.'],
          [12, 'لو الـ thresholds اتكسرت k6 يطلع exit code غلط → ينفع في الـ CI.', 'Broken thresholds make k6 exit non-zero → usable in CI.'],
          [20, 'من غير think time بتختبر سيناريو مش واقعي.', 'Without think time you test an unrealistic scenario.'],
        ],
        output: `http_req_duration..: avg=142ms p(95)=286ms p(99)=1.9s
✗ p(99)<800
http_req_failed....: 0.42%`,
      }),
      p(
        "النتيجة دي بتقول: الـ p95 كويس بس الـ p99 وحش — غالباً فيه حاجة بتحصل أحياناً: GC pause، lock contention في الـ DB، cache miss، أو connection pool exhaustion. هنا ييجي دور الـ profiling.",
        "This result says p95 is fine but p99 is bad — usually something intermittent: a GC pause, DB lock contention, a cache miss, or connection-pool exhaustion. This is where profiling comes in.",
      ),
      warn(
        "ماتعملش load test على production من غير تنسيق، ومن نفس الـ region اللي فيه الـ servers بس — هتقيس سرعة الشبكة الداخلية مش تجربة المستخدم. وخلي الداتا في بيئة الاختبار بحجم قريب من الحقيقي، وإلا الـ queries هتبان سريعة.",
        "Never load-test production without coordination, and not only from the servers’ own region — you would measure the internal network, not user experience. Keep test data near production size, otherwise queries look deceptively fast.",
      ),
    ]),
    sec('profiling', t('الـ Profiling: Node و الـ Database', 'Profiling: Node and the database'), [
      ol(
        ["**Trace** الـ request البطيء (OpenTelemetry): الوقت راح فين؟ DB؟ HTTP call؟ ولا الكود نفسه؟", "**Trace** the slow request (OpenTelemetry): where did the time go — DB, an HTTP call, or the code itself?"],
        ["لو الكود: **CPU profile** → flame graph.", "If code: **CPU profile** → flame graph."],
        ["لو الـ DB: **slow query log** + `EXPLAIN ANALYZE`.", "If DB: **slow query log** + `EXPLAIN ANALYZE`."],
      ),
      code('bash', `
        # Flame graph of a running Node service under load
        npx clinic flame -- node dist/server.js
        # or the built-in V8 profiler
        node --cpu-prof --cpu-prof-dir=./profiles dist/server.js

        # Is the event loop blocked?
        node -e "const {monitorEventLoopDelay}=require('perf_hooks');const h=monitorEventLoopDelay();h.enable();setInterval(()=>console.log('p99 lag ms',h.percentile(99)/1e6),1000)"
      `, {
        notes: [
          [2, 'الـ flame graph: كل ما الـ bar أعرض كل ما الـ function أخدت CPU أكتر. دور على \"plateaus\" عريضة.', 'Flame graph: the wider the bar, the more CPU the function used. Look for wide plateaus.'],
          [4, 'الـ `.cpuprofile` يتفتح في Chrome DevTools → Performance.', 'The `.cpuprofile` opens in Chrome DevTools → Performance.'],
          [7, 'Event loop lag عالي = حاجة synchronous تقيلة (JSON.parse لملف ضخم، bcrypt sync، regex catastrophic).', 'High event-loop lag = heavy synchronous work (huge JSON.parse, sync bcrypt, catastrophic regex).'],
        ],
      }),
      code('sql', `
        EXPLAIN (ANALYZE, BUFFERS)
        SELECT * FROM orders WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 20;

        -- Before:  Seq Scan on orders (rows=4,812,330) ... Execution Time: 1840 ms
        CREATE INDEX CONCURRENTLY idx_orders_customer_created ON orders (customer_id, created_at DESC);
        -- After:   Index Scan using idx_orders_customer_created ... Execution Time: 0.21 ms
      `, {
        notes: [
          [4, '`Seq Scan` على جدول كبير في query بـ `WHERE` = غالباً index ناقص.', 'A `Seq Scan` on a big table with a `WHERE` usually means a missing index.'],
          [5, '`CONCURRENTLY` مابيقفلش الجدول للـ writes في Postgres.', '`CONCURRENTLY` does not block writes on the table in Postgres.'],
        ],
      }),
      table(
        [t('العَرَض', 'Symptom'), t('السبب المحتمل', 'Likely cause'), t('الأداة', 'Tool')],
        [t('CPU عالي، latency بيزيد مع الحمل', 'High CPU, latency rising with load'), t('كود تقيل، serialization', 'Heavy code, serialization'), 'Flame graph'],
        [t('CPU واطي بس latency عالي', 'Low CPU but high latency'), t('مستني I/O: DB، HTTP، pool exhausted', 'Waiting on I/O: DB, HTTP, exhausted pool'), t('Tracing، pool metrics', 'Tracing, pool metrics')],
        [t('Spikes دورية في الـ p99', 'Periodic p99 spikes'), t('GC، cron jobs، cache expiry جماعي', 'GC, cron jobs, mass cache expiry'), t('GC logs، `--trace-gc`', 'GC logs, `--trace-gc`')],
        [t('عدد الـ queries = عدد العناصر', 'Query count = item count'), 'N+1', t('ORM query log', 'ORM query log')],
      ),
    ]),
    sec('cdn', t('أساسيات الـ CDN', 'CDN basics'), [
      p(
        "الضوء بياخد ~70ms رايح جاي بين القاهرة وفرانكفورت، ومع TLS handshake بيبقى كام round trip. الـ **CDN** (Cloudflare، CloudFront، Fastly، Akamai) عنده مئات الـ **edge servers (PoPs)** حوالين العالم: المستخدم بيكلم أقرب واحد، ولو المحتوى عنده (**cache hit**) بيرد فوراً، ولو لأ (**miss**) بيجيبه من الـ **origin** ويخزنه للي بعده.",
        "Light takes ~70 ms round trip between Cairo and Frankfurt, and a TLS handshake costs several round trips. A **CDN** (Cloudflare, CloudFront, Fastly, Akamai) has hundreds of **edge servers (PoPs)** worldwide: users talk to the nearest one, which answers immediately on a **cache hit** or fetches from the **origin** on a **miss** and stores it for the next user.",
      ),
      diagram(`
        sequenceDiagram
          participant U as User in Cairo
          participant E as CDN edge - nearby PoP
          participant O as Origin in Frankfurt
          U->>E: GET /assets/app.3f9a.js
          alt cache hit
            E-->>U: 200 from edge, about 10 ms
          else cache miss
            E->>O: GET /assets/app.3f9a.js
            O-->>E: 200 Cache-Control: public, max-age=31536000, immutable
            E-->>U: 200, stored at edge
          end
      `),
      code('http', `
        # Fingerprinted static assets: cache forever
        Cache-Control: public, max-age=31536000, immutable

        # HTML: always revalidate so new deploys show up
        Cache-Control: no-cache

        # Public API listing: browser 60s, CDN 5 min, serve stale while refreshing
        Cache-Control: public, max-age=60, s-maxage=300, stale-while-revalidate=600

        # Per-user data: never in shared caches
        Cache-Control: private, no-store
      `, {
        notes: [
          [2, 'اسم الملف فيه hash المحتوى، فأي تغيير = URL جديد. مفيش invalidation محتاجه.', 'The filename contains a content hash, so any change = a new URL. No invalidation needed.'],
          [8, '`s-maxage` للـ shared caches (الـ CDN) بس؛ `stale-while-revalidate` يرجع النسخة القديمة فوراً ويحدث في الخلفية.', '`s-maxage` applies only to shared caches (the CDN); `stale-while-revalidate` serves the old copy instantly and refreshes in the background.'],
          [11, 'لو نسيت `private` على response فيه بيانات مستخدم، الـ CDN ممكن يعرضها لمستخدم تاني!', 'Forget `private` on a user-specific response and the CDN may serve it to another user!'],
        ],
      }),
      ul(
        ["**Cache hit ratio**: أهم رقم. 95% يعني الـ origin بيشوف 5% بس من الـ traffic.", "**Cache hit ratio**: the key metric. 95% means the origin sees only 5% of traffic."],
        ["**Cache key**: افتراضياً URL. الـ query params العشوائية (`?utm_source=`) بتعمل misses — اعمل normalize.", "**Cache key**: by default the URL. Random query params (`?utm_source=`) cause misses — normalise them."],
        ["**Origin shield**: طبقة cache وسطى عشان كل PoPs ماتضربش الـ origin على نفس الـ miss.", "**Origin shield**: a mid-tier cache so every PoP does not hit the origin for the same miss."],
        ["**مزايا تانية**: TLS قريب من المستخدم، HTTP/3، DDoS protection، WAF، image resizing.", "**Extra benefits**: TLS near the user, HTTP/3, DDoS protection, WAF, image resizing."],
      ),
      tip(
        "تفاصيل الـ HTTP caching والـ invalidation متغطية في [[caching-messaging-http-cdn]].",
        "HTTP caching and invalidation details are covered in [[caching-messaging-http-cdn]].",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "**Premature optimization**: تعيد كتابة الـ service بـ Go عشان \"Node بطيء\" والمشكلة الحقيقية query من غير index. دايماً profile الأول.",
        "**Premature optimisation**: rewriting a service in Go because \"Node is slow\" when the real issue is an unindexed query. Always profile first.",
      ),
      mistake(
        "تعمل benchmark على laptop بـ 100 صف في الـ DB وتستنتج إن الأداء تمام.",
        "Benchmarking on a laptop with 100 rows in the DB and concluding performance is fine.",
      ),
      best(
        "حدد **performance budget** (مثلاً p95 < 300ms للـ API، LCP < 2.5s للصفحة)، حطه في الـ CI بـ k6 thresholds و Lighthouse، وغيّر حاجة واحدة في كل مرة وقيس قبل وبعد.",
        "Set a **performance budget** (e.g. API p95 < 300 ms, page LCP < 2.5 s), enforce it in CI with k6 thresholds and Lighthouse, and change one thing at a time, measuring before and after.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه الـ p99 أهم من المتوسط؟', 'Why is p99 more important than the average?'),
      options: [t('أسهل في الحساب', 'Easier to compute'), t('بيكشف الـ tail latency اللي المستخدمين بيقابلوها فعلاً', 'It exposes tail latency users actually hit'), t('المتوسط دايماً أكبر', 'The average is always larger'), t('مش أهم', 'It is not')],
      answer: 1,
      explanation: t('المتوسط بيخبي القيم المتطرفة؛ صفحة فيها requests كتير بتقابل الـ tail كتير.', 'Averages hide outliers; pages with many requests hit the tail often.'),
      difficulty: 'beginner',
    },
    {
      q: t('CPU 15% بس الـ latency عالي جداً. أول شك؟', 'CPU at 15% yet latency is very high. First suspect?'),
      options: [t('كود تقيل', 'Heavy code'), t('انتظار I/O أو pool exhausted', 'I/O wait or an exhausted pool'), t('CDN', 'The CDN'), t('الـ RAM', 'RAM')],
      answer: 1,
      explanation: t('الـ process مش شغال، هو مستني حاجة.', 'The process is not working; it is waiting on something.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنسب header لـ `app.3f9a.js`؟', 'Best header for `app.3f9a.js`?'),
      options: ['no-store', 'private, max-age=60', 'public, max-age=31536000, immutable', 'no-cache'],
      answer: 2,
      explanation: t('الـ hash في الاسم بيخلي الملف مايتغيرش أبداً على نفس الـ URL.', 'The hash in the name means the file never changes at that URL.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('شخّص endpoint بطيء', 'Diagnose a slow endpoint'),
      difficulty: 'intermediate',
      requirements: [
        t('`GET /api/feed` الـ p99 بتاعه 2 ثانية تحت 300 req/s، والـ CPU 20%', '`GET /api/feed` has p99 of 2 s at 300 req/s with CPU at 20%'),
        t('اكتب خطوات التشخيص بالترتيب والأدوات وإيه اللي هتدور عليه', 'Write the diagnosis steps in order, the tools, and what you look for'),
      ],
      solution: {
        lang: 'text',
        code: `1. Traces of p99 requests: which span dominates? (DB / redis / HTTP)
2. DB pool metrics: waiting acquirers > 0? Little: 300 req/s * 0.2s = 60 in flight vs pool=10 -> queueing
3. Slow query log + EXPLAIN ANALYZE on the feed query: seq scan? missing composite index?
4. Count queries per request: N+1 on authors? -> batch / join / DataLoader
5. Cache: is the feed cacheable per user for 30s? hit ratio?
6. Fix one thing, rerun the same k6 scenario, compare p95/p99.`,
      },
      explanation: t('CPU واطي = انتظار. قانون Little بيكشف إن الـ pool صغير على الحمل، والـ tracing بيأكد.', 'Low CPU = waiting. Little’s law shows the pool is too small for the load, and tracing confirms it.'),
    },
  ],
  interview: [
    {
      q: t('الـ API بقت بطيئة فجأة بعد deploy. إزاي تتعامل؟', 'The API suddenly became slow after a deploy. How do you approach it?'),
      a: t("أولاً mitigate: rollback لو الـ deploy هو المشتبه الأول. بعدين أقارن الـ golden signals قبل وبعد، أبص على traces للـ requests البطيئة وأشوف الـ span الأكبر، أراجع الـ diff (query جديدة؟ ORM eager loading اتشال؟ index migration؟)، أعمل EXPLAIN للـ queries الجديدة، و flame graph لو الـ CPU عالي. بعد الإصلاح أضيف k6 threshold في الـ CI يمنع تكرارها.", "Mitigate first: roll back if the deploy is the prime suspect. Then compare golden signals before/after, inspect traces of slow requests for the dominant span, review the diff (new query? removed eager loading? index migration?), EXPLAIN new queries, and take a flame graph if CPU is high. After the fix, add a k6 threshold in CI to prevent recurrence."),
      level: 'mid',
      kind: 'debugging',
    },
    {
      q: t('إزاي الـ CDN بيحسن الأداء والـ scalability؟', 'How does a CDN improve performance and scalability?'),
      a: t("بيقلل الـ latency لأن المحتوى والـ TLS termination قريبين من المستخدم، وبيشيل الحمل عن الـ origin (hit ratio عالي = الـ origin يشوف جزء صغير)، وبيمتص الـ spikes والـ DDoS. شرطه cache headers صح: assets بـ hash تتكاش للأبد، HTML بـ revalidation، والبيانات الشخصية `private`.", "It cuts latency because content and TLS termination sit near users, offloads the origin (a high hit ratio means the origin sees a small fraction), and absorbs spikes and DDoS. It depends on correct cache headers: hashed assets cached forever, HTML revalidated, personal data `private`."),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['scalability-scaling', 'scalability-database-scaling', 'scalability-service-communication', 'caching-messaging-http-cdn', 'distributed-observability'],
  realWorld: [
    t('Amazon لقت إن كل 100ms latency زيادة بتقلل المبيعات بنسبة ملحوظة — عشان كده الـ p99 بيتراقب.', 'Amazon found that every extra 100 ms of latency measurably reduced sales — hence p99 monitoring.'),
    t('Netflix Open Connect بيحط caches جوه شبكات مزودي الإنترنت نفسهم.', 'Netflix Open Connect places caches inside ISPs’ own networks.'),
    t('Shopify بيعمل load tests ضخمة قبل Black Friday ويقيس على الـ p99.', 'Shopify runs massive load tests before Black Friday and measures against p99.'),
  ],
};

export default lesson;
