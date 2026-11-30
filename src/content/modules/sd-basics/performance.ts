import { t, p, h, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'sd-basics-performance',
  title: t('الـ Latency والـ Throughput والـ Bottlenecks والـ Scalability', 'Latency, Throughput, Bottlenecks and Scalability'),
  summary: t(
    'إزاي تقيس الأداء صح بالـ percentiles، العلاقة بين latency و throughput (Little\'s Law)، وإزاي تلاقي الـ bottleneck قبل ما تعمل scale.',
    'Measuring performance properly with percentiles, the latency–throughput relationship (Little\'s Law), and finding the bottleneck before scaling.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['sd-basics-availability'],
  objectives: [
    t('تفرق بين latency و throughput و bandwidth', 'Distinguish latency, throughput and bandwidth'),
    t('تقرا p50 و p95 و p99 وتعرف ليه المتوسط بيكدب', 'Read p50, p95 and p99 and know why averages lie'),
    t('تستخدم Little\'s Law لحساب الـ concurrency المطلوبة', "Use Little's Law to compute required concurrency"),
    t('تحفظ أرقام الـ latency الأساسية وتستخدمها في التصميم', 'Know the basic latency numbers and apply them in design'),
    t('تعرّف الـ scalability وتلاقي الـ bottleneck', 'Define scalability and locate the bottleneck'),
  ],
  sections: [
    sec('defs', t('التعريفات', 'Definitions'), [
      p(
        "الـ **Latency** = الوقت اللي request واحد بياخده من البداية للنهاية (ms). الـ **Throughput** = عدد الـ requests اللي النظام بيخلصها في الثانية (RPS/QPS). تخيل الطريق الدائري: الـ latency هو وقت رحلة عربية واحدة، والـ throughput عدد العربيات اللي بتعدي في الدقيقة. توسيع الطريق (حارات أكتر) بيزود الـ throughput بس مش بيخلي رحلتك أسرع.",
        "**Latency** is the time one request takes end to end (ms). **Throughput** is how many requests the system completes per second (RPS/QPS). Think of a ring road: latency is one car's trip time; throughput is cars passing per minute. Widening the road (more lanes) raises throughput but does not shorten your trip.",
      ),
      table(
        [t('المقياس', 'Metric'), t('الوحدة', 'Unit'), t('بيتحسن بـ', 'Improved by')],
        ['Latency', 'ms (p50/p95/p99)', t('caching، indexes، قرب جغرافي (CDN)، تقليل الـ round trips', 'Caching, indexes, geographic proximity (CDN), fewer round trips')],
        ['Throughput', 'req/s, msgs/s', t('scale أفقي، batching، async، connection pooling', 'Horizontal scaling, batching, async, connection pooling')],
        ['Bandwidth', 'Mbps / Gbps', t('ضغط، صيغ أصغر، CDN', 'Compression, smaller formats, CDN')],
      ),
    ]),
    sec('percentiles', t('ليه المتوسط بيكدب: الـ Percentiles', 'Why averages lie: percentiles'), [
      p(
        "لو 99 request خدوا 20ms وواحد خد 5 ثواني، المتوسط 70ms — رقم مش بيوصف أي حد حقيقي. الـ **p99 = 5000ms** يعني 1% من المستخدمين بيستنوا 5 ثواني. وفي صفحة بتعمل 50 API call، احتمال إن واحد منهم على الأقل يقع في الـ p99 = 1 − 0.99^50 ≈ 40%! عشان كده الـ tail latency مهم جداً.",
        "If 99 requests take 20 ms and one takes 5 seconds, the average is 70 ms — a number describing nobody. **p99 = 5000 ms** means 1% of users wait 5 seconds. On a page making 50 API calls, the chance at least one hits the p99 is 1 − 0.99^50 ≈ 40%! That is why tail latency matters so much.",
      ),
      code('javascript', `
        function percentile(samples, p) {
          const s = [...samples].sort((a, b) => a - b);
          const idx = Math.ceil((p / 100) * s.length) - 1;
          return s[Math.max(0, idx)];
        }
        const latencies = [...Array(99).fill(20), 5000];
        const avg = latencies.reduce((a, b) => a + b) / latencies.length;
        console.log({ avg, p50: percentile(latencies, 50), p99: percentile(latencies, 99), p100: percentile(latencies, 100) });
        console.log('P(at least one slow call in 50):', (1 - 0.99 ** 50).toFixed(2));
      `, {
        notes: [
          [3, 'nearest-rank method: بنرتب ونختار الترتيب المناسب.', 'Nearest-rank method: sort and pick the matching rank.'],
          [9, 'كل ما الـ fan-out يزيد، الـ tail latency بيأثر على مستخدمين أكتر.', 'The larger the fan-out, the more users the tail latency hits.'],
        ],
        output: `{ avg: 69.8, p50: 20, p99: 20, p100: 5000 }
P(at least one slow call in 50): 0.39`,
      }),
      tip(
        "في المثال الـ p99 طلع 20 لأن عندنا 100 sample بس والبطيء هو الـ 100%. في الـ production استخدم histograms (Prometheus) على آلاف الـ samples، وراقب p50 و p95 و p99 و max.",
        "In the example p99 is 20 because there are only 100 samples and the slow one is the max. In production use histograms (Prometheus) over thousands of samples and watch p50, p95, p99 and max.",
      ),
    ]),
    sec('numbers', t('أرقام لازم تحفظها', 'Numbers every engineer should know'), [
      table(
        [t('العملية', 'Operation'), t('الوقت التقريبي', 'Approx. time')],
        [t('قراءة من L1 cache', 'L1 cache reference'), '~1 ns'],
        [t('قراءة من الـ RAM', 'Main memory reference'), '~100 ns'],
        [t('قراءة 1MB متتالي من الـ RAM', 'Read 1 MB sequentially from RAM'), '~3–10 µs'],
        [t('Random read من NVMe SSD', 'NVMe SSD random read'), '~20–100 µs'],
        [t('Round trip جوه نفس الـ datacenter', 'Round trip within a datacenter'), '~0.5 ms'],
        [t('Redis GET عبر الشبكة', 'Redis GET over the network'), '~0.5–1 ms'],
        [t('Indexed query بسيط في Postgres', 'Simple indexed Postgres query'), '~1–5 ms'],
        [t('Round trip القاهرة ↔ فرانكفورت', 'Round trip Cairo ↔ Frankfurt'), '~50–70 ms'],
        [t('Round trip القاهرة ↔ US East', 'Round trip Cairo ↔ US East'), '~120–160 ms'],
        [t('TLS handshake جديد عبر قارات', 'New TLS handshake across continents'), t('2–3 round trips', '2–3 round trips')],
      ),
      p(
        "الأرقام دي بتخليك تحكم بسرعة: لو الـ endpoint بيعمل 30 query متتالية كل واحدة 3ms، يبقى 90ms في الـ DB بس — ده N+1. ولو المستخدمين في مصر والـ server في Virginia، أقل latency ممكنة ~150ms قبل ما الكود يشتغل؛ الحل CDN أو region أقرب.",
        "These numbers enable quick judgements: an endpoint making 30 sequential queries at 3 ms each spends 90 ms in the DB alone — an N+1. With users in Egypt and the server in Virginia, minimum latency is ~150 ms before any code runs; the fix is a CDN or a closer region.",
      ),
    ]),
    sec('little', t('Little\'s Law: العلاقة بين الاتنين', "Little's Law: linking the two"), [
      p(
        "**L = λ × W**: متوسط عدد الـ requests الشغالة في نفس الوقت (L) = معدل الوصول (λ, req/s) × متوسط الوقت في النظام (W, s). القانون ده بيقولك محتاج كام worker أو connection.",
        "**L = λ × W**: the average number of in-flight requests (L) equals the arrival rate (λ, req/s) times the average time in the system (W, s). It tells you how many workers or connections you need.",
      ),
      code('javascript', `
        // 2000 req/s, كل request بياخد 150ms
        const lambda = 2000, W = 0.150;
        const inFlight = lambda * W;
        console.log('Concurrent requests:', inFlight);

        // PHP-FPM: كل worker بيخدم request واحد في نفس الوقت
        const workersPerServer = 50;
        console.log('Servers needed (70% target utilisation):', Math.ceil(inFlight / (workersPerServer * 0.7)));

        // لو الـ latency زادت لـ 600ms بسبب DB بطيئة:
        console.log('Concurrent at 600ms:', lambda * 0.6);
      `, {
        notes: [
          [7, 'بنسيب 30% headroom عشان الـ spikes.', 'Leave 30% headroom for spikes.'],
          [10, 'الـ latency لما تزيد، الـ concurrency المطلوبة بتزيد بنفس النسبة — والـ workers بتخلص فيحصل queueing و timeouts.', 'When latency rises, required concurrency rises proportionally — workers run out, causing queueing and timeouts.'],
        ],
        output: `Concurrent requests: 300
Servers needed (70% target utilisation): 9
Concurrent at 600ms: 1200`,
      }),
      diagram(`
        xychart-beta
          title "Latency vs utilisation (M/M/1 queue)"
          x-axis "Utilisation %" [10, 30, 50, 70, 80, 90, 95]
          y-axis "Relative latency" 0 --> 20
          line [1.1, 1.4, 2, 3.3, 5, 10, 20]
      `, t('لما الـ utilisation تعدي 70–80%، الـ latency بتنفجر بسبب الـ queueing.', 'Past 70–80% utilisation, latency explodes due to queueing.')),
    ]),
    sec('bottlenecks', t('الـ Bottlenecks والـ Scalability', 'Bottlenecks and scalability'), [
      p(
        "الـ **Bottleneck** هو أضيق نقطة في السلسلة — الـ throughput الكلي مش ممكن يعدي أبطأ مرحلة. زي طابور البنك: لو عندك 10 موظفين استقبال وكاشير واحد، الطابور هيتقفل عند الكاشير. زود الاستقبال ومش هتكسب حاجة.",
        "The **bottleneck** is the narrowest point in the chain — overall throughput cannot exceed the slowest stage. Like a bank queue: ten receptionists and one cashier means the line jams at the cashier. Adding receptionists gains nothing.",
      ),
      p(
        "الـ **Scalability** = قدرة النظام إنه يزود الـ throughput بإضافة موارد بشكل **متناسب تقريباً**. لو ضاعفت الـ servers والـ throughput زاد 1.9x، ده scalable. لو زاد 1.1x، فيه bottleneck مشترك (غالباً الـ DB أو lock). التفاصيل العملية في [[scalability]].",
        "**Scalability** is the system's ability to increase throughput by adding resources **roughly proportionally**. Doubling servers for 1.9× throughput is scalable; 1.1× means a shared bottleneck (usually the DB or a lock). The practical details are in the scalability module.",
      ),
      table(
        [t('العَرَض', 'Symptom'), t('Bottleneck محتمل', 'Likely bottleneck'), t('بتتأكد إزاي', 'How to confirm')],
        [t('CPU 100% على الـ app servers', 'App servers at 100% CPU'), t('كود تقيل، serialization، regex', 'Heavy code, serialization, regex'), t('Profiler / flame graph', 'Profiler / flame graph')],
        [t('CPU قليل والـ latency عالية', 'Low CPU yet high latency'), t('I/O: DB أو API خارجي أو locks', 'I/O: DB, external API or locks'), t('Distributed tracing، slow query log', 'Distributed tracing, slow query log')],
        [t('DB CPU عالي وكتير من نفس الـ query', 'High DB CPU with a repeated query'), t('Missing index أو N+1', 'Missing index or N+1'), 'EXPLAIN ANALYZE, pg_stat_statements'],
        [t('Errors \"too many connections\"', '\"Too many connections\" errors'), t('الـ connection pool', 'Connection pool'), t('عدد الـ connections مقابل `max_connections`', 'Connections vs `max_connections`')],
        [t('الـ queue بيكبر باستمرار', 'Queue depth keeps growing'), t('Workers قليلين أو بطيئين', 'Too few or slow workers'), t('Queue depth + job duration metrics', 'Queue depth and job duration metrics')],
      ),
      h('Amdahl\'s Law باختصار', "Amdahl's Law in brief"),
      p(
        "لو 10% من الشغل serial (lock عام، write على primary واحد)، أقصى speedup ممكن = 10x مهما زودت servers. عشان كده بندور على الأجزاء الـ serial ونشيلها (sharding، partitioning، async).",
        "If 10% of the work is serial (a global lock, writes to one primary), the maximum speedup is 10× no matter how many servers you add. That is why we hunt down serial parts and remove them (sharding, partitioning, async).",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "إنك تراقب المتوسط بس. المتوسط بيخبي إن 5% من المستخدمين بيستنوا 4 ثواني.",
        "Monitoring only the average. It hides that 5% of users wait four seconds.",
      ),
      mistake(
        "إنك تعمل scale للـ app servers والـ bottleneck في الـ database. هتزود الـ connections على الـ DB وتخليها أسوأ.",
        "Scaling app servers when the bottleneck is the database. You add connections to the DB and make it worse.",
      ),
      best(
        "قِس الأول (load test بـ k6 أو Gatling)، لاقي الـ bottleneck بالـ tracing، حسّن، وبعدين قِس تاني. ماتعملش optimization بالتخمين.",
        "Measure first (load test with k6 or Gatling), find the bottleneck with tracing, improve, then measure again. Never optimise by guesswork.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Service بيستقبل 500 req/s وكل request بياخد 200ms. كام request شغالين في نفس الوقت في المتوسط؟', 'A service receives 500 req/s, each taking 200 ms. Average in-flight requests?'),
      options: ['2.5', '100', '500', '2500'],
      answer: 1,
      explanation: t('حسب Little\'s Law: 500 × 0.2 = 100.', "Little's Law: 500 × 0.2 = 100."),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه الـ p99 أهم من المتوسط في الـ SLOs؟', 'Why is p99 more important than the average in SLOs?'),
      options: [t('أسهل في الحساب', 'Easier to compute'), t('بيوصف تجربة أبطأ المستخدمين والمتوسط بيخبيها', 'It describes the slowest users\' experience, which the average hides'), t('أصغر دايماً', 'It is always smaller'), t('Prometheus مبيدعمش المتوسط', 'Prometheus lacks averages')],
      answer: 1,
      explanation: t('مع الـ fan-out، أغلب المستخدمين بيقابلوا الـ tail في كل صفحة.', 'With fan-out most users hit the tail on every page.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ضاعفت الـ app servers والـ throughput زاد 5% بس. الاستنتاج؟', 'You doubled app servers and throughput rose only 5%. Conclusion?'),
      options: [t('محتاج servers أكتر', 'Need more servers'), t('فيه bottleneck مشترك زي الـ DB أو lock', 'There is a shared bottleneck such as the DB or a lock'), t('الـ load balancer بايظ أكيد', 'The load balancer is certainly broken'), t('الكود سريع جداً', 'The code is very fast')],
      answer: 1,
      explanation: t('الـ throughput محدود بأضيق مرحلة.', 'Throughput is capped by the narrowest stage.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('احسب الـ worker pool لـ Laravel', 'Size a Laravel worker pool'),
      difficulty: 'intermediate',
      requirements: [
        t('Peak 1200 req/s، متوسط الـ request 80ms، كل PHP-FPM worker بياخد 60MB RAM', 'Peak 1200 req/s, average request 80 ms, each PHP-FPM worker uses 60 MB RAM'),
        t('الـ servers فيها 8GB RAM (سيب 2GB للنظام)، والـ utilisation المستهدفة 70%', 'Servers have 8 GB RAM (reserve 2 GB for the OS); target utilisation 70%'),
        t('احسب `pm.max_children` وعدد الـ servers', 'Compute `pm.max_children` and the number of servers'),
      ],
      solution: {
        lang: 'javascript',
        code: `const peakRps = 1200, latency = 0.080;
const inFlight = peakRps * latency;               // 96 concurrent requests
const needed = Math.ceil(inFlight / 0.7);          // 138 workers at 70% utilisation
const perServer = Math.floor((8 - 2) * 1024 / 60); // 102 -> pm.max_children = 100
const servers = Math.ceil(needed / 100) + 1;       // 2 + 1 for N+1 redundancy = 3
console.log({ inFlight, needed, perServer, servers });`,
      },
      expected: t('حوالي 96 concurrent، 138 worker، `pm.max_children = 100`، و 3 servers.', 'About 96 concurrent, 138 workers, `pm.max_children = 100`, and 3 servers.'),
      explanation: t('Little\'s Law بيدي الـ concurrency، والـ RAM بيحدد الـ workers لكل server، وبنضيف server للـ redundancy (N+1).', "Little's Law gives concurrency, RAM caps workers per server, and we add one server for N+1 redundancy."),
    },
  ],
  interview: [
    {
      q: t('الـ API بقى بطيء فجأة. هتعمل إيه خطوة بخطوة؟', 'The API suddenly became slow. What do you do step by step?'),
      a: t("أبص على الـ dashboards: هل الـ p99 بس ولا كله؟ كل الـ endpoints ولا واحد؟ أقارن بالـ deploys الأخيرة. أبص على saturation: CPU و memory و DB connections و queue depth. أفتح trace لـ request بطيء أشوف الوقت راح فين (DB، API خارجي، lock). لو DB: slow query log و EXPLAIN. أعمل mitigation الأول (rollback، scale، feature flag) وبعدين root cause.", "Check dashboards: only p99 or everything? All endpoints or one? Correlate with recent deploys. Check saturation: CPU, memory, DB connections, queue depth. Open a trace of a slow request to see where time goes (DB, external API, lock). If DB: slow query log and EXPLAIN. Mitigate first (rollback, scale, feature flag), then find the root cause."),
      level: 'mid',
      kind: 'debugging',
    },
    {
      q: t('Latency مقابل throughput: مثال إن تحسين واحد يضر التاني', 'Latency vs throughput: an example where improving one hurts the other'),
      a: t("الـ batching: لو الـ worker بيجمع 100 رسالة ويكتبهم في insert واحد، الـ throughput بيزيد جداً، بس أول رسالة في الـ batch بتستنى لحد ما الـ batch يتملا فالـ latency بتاعتها بتزيد. Kafka بيعمل ده بـ `linger.ms`. ونفس الفكرة في Nagle's algorithm في TCP.", "Batching: a worker that collects 100 messages into one insert greatly raises throughput, but the first message waits for the batch to fill, so its latency grows. Kafka exposes this via `linger.ms`; Nagle's algorithm in TCP is the same idea."),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['sd-basics-capacity-estimation', 'sd-basics-tradeoffs', 'scalability-scaling', 'scalability-performance', 'db-design'],
  realWorld: [
    t('Amazon قاست إن كل 100ms latency زيادة بتقلل المبيعات حوالي 1%.', 'Amazon measured that every additional 100 ms of latency cost roughly 1% in sales.'),
    t('Google بتراقب الـ tail latency وبتستخدم hedged requests (تبعت نفس الطلب لـ replica تانية لو اتأخر) لتقليل الـ p99.', 'Google watches tail latency and uses hedged requests (sending a duplicate to another replica if slow) to cut p99.'),
  ],
};

export default lesson;
