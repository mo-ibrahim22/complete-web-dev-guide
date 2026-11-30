import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const rateLimiter: Lesson = {
  id: 'sd-interview-rate-limiter',
  title: t('تمرين: صمم Rate Limiter موزع', 'Practice: Design a Distributed Rate Limiter'),
  summary: t(
    'walk-through كامل بأسلوب الإنترفيو: الـ algorithms (token bucket، sliding window)، الـ atomicity في Redis، الـ placement، والـ failure modes.',
    'A full interview-style walk-through: algorithms (token bucket, sliding window), atomicity in Redis, placement, and failure modes.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('تمارين محلولة', 'Worked Exercises'),
  prerequisites: ['sd-interview-framework'],
  objectives: [
    t('تقارن fixed window و sliding log و sliding window counter و token bucket', 'Compare fixed window, sliding log, sliding window counter and token bucket'),
    t('تكتب token bucket atomic بـ Redis Lua script', 'Write an atomic token bucket as a Redis Lua script'),
    t('تقرر الـ limiter يتحط فين (gateway، middleware، sidecar)', 'Decide where the limiter lives (gateway, middleware, sidecar)'),
    t('تتعامل مع فشل Redis: fail-open أو fail-closed', 'Handle Redis failure: fail-open or fail-closed'),
  ],
  sections: [
    sec('requirements', t('Requirements و Estimation', 'Requirements and estimation'), [
      p(
        "الإنترفيور: \"صمم rate limiter لـ public API.\" أول حاجة نسأل: limit على إيه (user، API key، IP)؟ القواعد ثابتة ولا configurable؟ مسموح بـ bursts؟ دقيق 100% ولا تقريبي؟ الـ limiter نفسه مسموح يزود latency قد إيه؟",
        "Interviewer: \"Design a rate limiter for a public API.\" First we ask: limit by what (user, API key, IP)? Fixed or configurable rules? Are bursts allowed? Exact or approximate? How much latency may the limiter add?",
      ),
      code('text', `
        Functional
          - Limit requests per client key per rule, e.g. 100 req/min, 10 req/s burst
          - Rules configurable per endpoint and plan (free / pro)
          - Reject with 429 + Retry-After and X-RateLimit-* headers
        Non-functional
          - 1M req/s across ~50 API servers
          - Added latency < 2 ms p99
          - Approximate accuracy OK (a few % over limit acceptable)
          - Limiter outage must not take the API down
        Estimation
          - 10M active keys × ~50 bytes state ≈ 500 MB  -> fits in one Redis, shard for throughput
          - 1M checks/s / ~100K ops/s per Redis node ≈ 10+ shards (+ replicas)
      `, {
        notes: [
          [8, 'السطر ده بيسمحلنا نستخدم تقريبات أرخص.', 'This line licenses cheaper approximations.'],
          [9, 'ده بيقرر سلوك الـ fail-open.', 'This decides fail-open behavior.'],
          [12, 'الـ memory صغيرة؛ المشكلة في الـ ops/s.', 'Memory is small; the challenge is ops/s.'],
        ],
      }),
    ]),
    sec('algorithms', t('الـ Algorithms', 'Algorithms'), [
      table(
        [t('الـ Algorithm', 'Algorithm'), t('الفكرة', 'Idea'), t('الـ Memory', 'Memory'), t('العيب', 'Drawback')],
        ['Fixed window', t('counter لكل دقيقة: `key:12:05`', 'One counter per minute: `key:12:05`'), 'O(1)', t('burst ضعف الـ limit عند حدود الـ window', 'Up to 2× burst at window edges')],
        ['Sliding log', t('sorted set فيه timestamp كل request', 'A sorted set of every request timestamp'), 'O(limit)', t('memory كبيرة مع limits عالية', 'Large memory for high limits')],
        ['Sliding window counter', t('window حالي + نسبة من السابق', 'Current window + weighted previous'), 'O(1)', t('تقريبي (بيفترض توزيع منتظم)', 'Approximate (assumes uniform distribution)')],
        ['Token bucket', t('tokens بتتملي بمعدل ثابت، كل request بياخد token', 'Tokens refill at a fixed rate; each request takes one'), 'O(1)', t('محتاج read-modify-write atomic', 'Needs atomic read-modify-write')],
        ['Leaky bucket', t('queue بتخرج بمعدل ثابت', 'A queue drained at a fixed rate'), 'O(queue)', t('بيأخر بدل ما يرفض؛ مش مناسب لـ API sync', 'Delays rather than rejects; poor fit for sync APIs')],
      ),
      code('text', `
        Sliding window counter estimate at 12:05:15 (limit 100/min):
          prev window (12:04) count = 80, current (12:05) count = 30
          elapsed in current window = 15s / 60s = 25%
          estimated = 30 + 80 × (1 - 0.25) = 90  -> allowed (90 < 100)
      `, {
        title: t('حسبة الـ sliding window counter', 'Sliding window counter math'),
        notes: [[4, 'بنفترض إن الـ 80 كانوا موزعين بالتساوي على الدقيقة اللي فاتت.', 'Assumes the previous 80 were spread evenly across the last minute.']],
      }),
      info(
        "اختيارنا: token bucket. بيسمح بـ bursts محكومة (capacity) ومعدل ثابت (refill rate)، الـ state رقمين بس، وده اللي AWS API Gateway و Stripe بيستخدموه فعليًا.",
        "Our choice: token bucket. It allows controlled bursts (capacity) at a steady rate (refill rate), its state is just two numbers, and it is what AWS API Gateway and Stripe use in practice.",
      ),
    ]),
    sec('atomic', t('الـ Atomicity: Lua في Redis', 'Atomicity: Lua in Redis'), [
      p(
        "لو 50 سيرفر عملوا GET وبعدين SET للـ tokens، هيحصل race: اتنين يقروا 1 token ويسمحوا الاتنين. الحل إن الـ read-modify-write يتعمل جوه Redis في خطوة واحدة بـ Lua script (Redis بينفذ الـ script atomically).",
        "If 50 servers each GET then SET the token count, a race occurs: two read 1 token and both allow. The fix is doing the read-modify-write inside Redis in one step with a Lua script (Redis executes scripts atomically).",
      ),
      code('typescript', `
        const TOKEN_BUCKET = \`
          local key      = KEYS[1]
          local capacity = tonumber(ARGV[1])
          local rate     = tonumber(ARGV[2])   -- tokens per second
          local now      = tonumber(ARGV[3])   -- ms
          local s = redis.call('HMGET', key, 'tokens', 'ts')
          local tokens = tonumber(s[1]) or capacity
          local ts     = tonumber(s[2]) or now
          tokens = math.min(capacity, tokens + (now - ts) / 1000 * rate)
          local allowed = 0
          if tokens >= 1 then tokens = tokens - 1; allowed = 1 end
          redis.call('HSET', key, 'tokens', tokens, 'ts', now)
          redis.call('PEXPIRE', key, math.ceil(capacity / rate * 1000))
          return { allowed, math.floor(tokens) }
        \`;

        async function allow(redis: Redis, clientKey: string, capacity = 20, rate = 10) {
          const [allowed, remaining] = (await redis.eval(
            TOKEN_BUCKET, 1, \`rl:{\${clientKey}}\`, capacity, rate, Date.now(),
          )) as [number, number];
          return { allowed: allowed === 1, remaining };
        }
      `, {
        title: t('Token bucket atomic', 'Atomic token bucket'),
        notes: [
          [9, 'الـ refill بيتحسب lazily من الوقت اللي فات — مفيش cron بيملى الـ buckets.', 'Refill is computed lazily from elapsed time — no cron refills buckets.'],
          [13, 'الـ TTL بيمسح الـ buckets الخاملة فالـ memory متكبرش.', 'TTL evicts idle buckets so memory stays bounded.'],
          [20, 'الـ `{}` hash tag بيضمن إن الـ key في slot واحد في Redis Cluster.', 'The `{}` hash tag pins the key to one slot in Redis Cluster.'],
        ],
      }),
      warn(
        "الـ `Date.now()` جاي من سيرفرات مختلفة وممكن الساعات تختلف. يا إما تستخدم `redis.call('TIME')` جوه الـ script، يا إما تتأكد إن NTP مظبوط وتقبل فرق ميلي ثواني.",
        "`Date.now()` comes from different servers whose clocks may drift. Either use `redis.call('TIME')` inside the script or ensure NTP and accept millisecond skew.",
      ),
    ]),
    sec('architecture', t('الـ Architecture والـ Placement', 'Architecture and placement'), [
      diagram(`
        flowchart LR
          C["Clients"] --> GW["API Gateway / middleware"]
          GW -->|"EVAL token bucket"| RC[("Redis Cluster - sharded by key")]
          GW -->|"allowed"| S["Backend services"]
          GW -->|"429 + Retry-After"| C
          CFG["Rules service"] -->|"push / poll every 30s"| GW
      `),
      table(
        [t('المكان', 'Placement'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
        ['API Gateway (Kong, Envoy)', t('مركزي، قبل ما الـ traffic يوصل', 'Central, before traffic reaches services'), t('ميعرفش business context (plan، tenant)', 'Lacks business context (plan, tenant)')],
        [t('Middleware في الـ service', 'In-service middleware'), t('عنده context كامل', 'Full business context'), t('كل service لازم تطبقه', 'Every service must implement it')],
        [t('Local in-memory بس', 'Local in-memory only'), t('صفر network latency', 'Zero network latency'), t('الـ limit الفعلي = limit × عدد السيرفرات', 'Effective limit = limit × server count')],
      ),
      h('تقليل الـ latency', 'Reducing latency'),
      ul(
        ["**Local pre-check:** لو الـ client متعدي الـ limit بفرق كبير (cached denial لمدة ثانية) ارفض من غير Redis.", "**Local pre-check:** if a client is far over the limit (denial cached for a second), reject without hitting Redis."],
        ["**Batching/approximation:** كل سيرفر بياخد \"lease\" من 10 tokens مرة واحدة ويصرفهم محليًا — Redis calls أقل بـ 10× على حساب دقة أقل.", "**Batching/approximation:** each server leases 10 tokens at once and spends them locally — 10× fewer Redis calls at some accuracy cost."],
      ),
      code('http', `
        HTTP/1.1 429 Too Many Requests
        Retry-After: 3
        RateLimit-Limit: 100
        RateLimit-Remaining: 0
        RateLimit-Reset: 3
      `, { title: t('الـ Response للـ client', 'Response to the client') }),
    ]),
    sec('failures', t('الـ Failure modes والـ Follow-ups', 'Failure modes and follow-ups'), [
      table(
        [t('سؤال الـ follow-up', 'Follow-up'), t('إجابة قوية', 'Strong answer')],
        [t('Redis وقع؟', 'Redis is down?'), t('fail-open للـ API العادي (requirement قال الـ limiter ميوقعش الـ API) مع local limiter احتياطي؛ fail-closed لـ endpoints حساسة زي login', 'Fail-open for regular APIs (per the requirement) with a local fallback limiter; fail-closed for sensitive endpoints like login')],
        [t('Hot key (client واحد بيعمل 100K req/s)', 'Hot key (one client at 100K req/s)'), t('local deny cache + block على مستوى الـ gateway/WAF', 'Local deny cache + block at the gateway/WAF layer')],
        [t('Multi-region؟', 'Multi-region?'), t('limit لكل region (limit ÷ عدد الـ regions) أو sync async؛ global دقيق بيكلف latency cross-region', 'Per-region limits (limit ÷ regions) or async sync; exact global limits cost cross-region latency')],
        [t('تغيير القواعد من غير deploy؟', 'Change rules without deploy?'), t('rules service + cache في الـ gateway بيتحدث كل 30 ثانية', 'Rules service + gateway cache refreshed every 30 s')],
      ),
      mistake(
        "تعمل `INCR` وبعدين `EXPIRE` في أمرين منفصلين. لو السيرفر وقع بينهم، الـ key هيفضل من غير TTL للأبد والـ client هيتمنع للأبد. استخدم Lua أو `SET key 0 EX 60 NX` قبل الـ `INCR`.",
        "Running `INCR` then `EXPIRE` as two separate commands. If the server dies between them, the key never expires and the client is blocked forever. Use Lua or `SET key 0 EX 60 NX` before `INCR`.",
      ),
      best(
        "اذكر الـ observability: metric لعدد الـ 429 لكل rule، و alert لو نسبة الرفض اتغيرت فجأة — غالبًا ده bug في client أو هجوم.",
        "Mention observability: a metric of 429s per rule and an alert if the rejection rate jumps — usually a client bug or an attack.",
      ),
      tip(
        "الـ rate limiting لـ login بيتعمل بأكتر من key: per IP و per account، عشان تمنع brute force وفي نفس الوقت credential stuffing من IPs كتير.",
        "Rate-limit login on multiple keys: per IP and per account, to stop brute force and credential stuffing from many IPs.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي algorithm بيسمح بـ burst لحد 2× الـ limit عند حدود الدقيقة؟', 'Which algorithm allows up to 2× the limit at minute boundaries?'),
      options: ['Fixed window', 'Token bucket', 'Sliding log', 'Leaky bucket'],
      answer: 0,
      explanation: t('100 request في آخر ثانية من دقيقة و100 في أول ثانية من اللي بعدها.', '100 requests in the last second of one minute plus 100 in the first second of the next.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه Lua script في Redis؟', 'Why a Lua script in Redis?'),
      options: [t('أسرع في الكتابة', 'Faster to write'), t('عشان الـ read-modify-write يبقى atomic', 'To make read-modify-write atomic'), t('عشان Redis مش بيدعم HSET', 'Redis lacks HSET'), t('عشان الـ TTL', 'For TTL only')],
      answer: 1,
      explanation: t('Redis بينفذ الـ script كله من غير ما أي command تاني يدخل في النص.', 'Redis runs the whole script without interleaving other commands.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Token bucket بـ capacity 20 و rate 10/s. client خامل من 5 ثواني بعت 25 request مرة واحدة. كام هيتقبل؟', 'Token bucket with capacity 20, rate 10/s. A client idle for 5 s sends 25 requests at once. How many pass?'),
      options: ['10', '20', '25', '50'],
      answer: 1,
      explanation: t('الـ tokens بتتملي لحد الـ capacity بس (20) مهما طالت المدة.', 'Tokens refill only up to capacity (20) no matter how long the idle time.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ limiter في الـ memory المحلية لكل سيرفر من 10 سيرفرات بـ limit 100. الـ limit الفعلي؟', 'Local in-memory limiter on each of 10 servers with limit 100. Effective limit?'),
      options: ['10', '100', t('لحد 1000', 'Up to 1000'), t('غير محدود', 'Unlimited')],
      answer: 2,
      explanation: t('كل سيرفر بيعد لوحده؛ الـ LB بيوزع الـ requests.', 'Each server counts independently; the LB spreads requests.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Sliding window counter في الـ memory', 'In-memory sliding window counter'),
      difficulty: 'intermediate',
      requirements: [
        t('class `SlidingWindowLimiter(limit, windowMs)` فيها `allow(key, now)`', 'A `SlidingWindowLimiter(limit, windowMs)` class with `allow(key, now)`'),
        t('O(1) memory لكل key', 'O(1) memory per key'),
        t('استخدم حسبة الـ weighted previous window', 'Use the weighted previous-window formula'),
      ],
      hints: [t('خزّن windowStart و prev و curr لكل key', 'Store windowStart, prev and curr per key')],
      expected: t('limit 3 / 1000ms: 3 requests مقبولة، الرابع مرفوض، وبعد ثانيتين يتقبل تاني', 'Limit 3 / 1000 ms: three allowed, the fourth rejected, allowed again after two seconds'),
      solution: {
        lang: 'typescript',
        code: `class SlidingWindowLimiter {
  private state = new Map<string, { start: number; prev: number; curr: number }>();
  constructor(private limit: number, private windowMs: number) {}

  allow(key: string, now = Date.now()): boolean {
    const w = Math.floor(now / this.windowMs) * this.windowMs;
    let s = this.state.get(key);
    if (!s) { s = { start: w, prev: 0, curr: 0 }; this.state.set(key, s); }
    if (w !== s.start) {
      // moved forward: previous = current only if exactly one window passed
      s.prev = w - s.start === this.windowMs ? s.curr : 0;
      s.curr = 0;
      s.start = w;
    }
    const elapsed = (now - w) / this.windowMs;
    const estimate = s.curr + s.prev * (1 - elapsed);
    if (estimate >= this.limit) return false;
    s.curr++;
    return true;
  }
}

const rl = new SlidingWindowLimiter(3, 1000);
console.log([0, 10, 20, 30].map((t) => rl.allow('u1', t))); // [true,true,true,false]
console.log(rl.allow('u1', 2500)); // true`,
      },
      explanation: t(
        'Time O(1) و Space O(1) لكل key. لو فات أكتر من window، الـ prev بيبقى 0. في production هتحط الـ state ده في Redis (hash بـ TTL) عشان كل السيرفرات تشوفه.',
        'O(1) time and O(1) space per key. If more than one window passed, prev resets to 0. In production this state lives in Redis (a hash with TTL) so all servers share it.',
      ),
    },
  ],
  interview: [
    {
      q: t('صمم rate limiter لـ 1M req/s موزع على 50 سيرفر.', 'Design a rate limiter for 1M req/s across 50 servers.'),
      a: t(
        'Token bucket لكل client key في Redis Cluster مقسم بالـ key، كل check عبارة عن Lua script واحد (round trip ~0.5ms). 1M ops/s محتاجة ~10-15 shard. الـ limiter في الـ gateway middleware، بيرجع 429 و Retry-After. القواعد من rules service بتتعمل cache. لو Redis وقع: fail-open مع local limiter تقريبي. وللـ hot clients: local deny cache.',
        'A token bucket per client key in a Redis Cluster sharded by key; each check is one Lua script (~0.5 ms round trip). 1M ops/s needs ~10-15 shards. The limiter sits in gateway middleware and returns 429 with Retry-After. Rules come from a cached rules service. If Redis fails: fail-open with an approximate local limiter. For hot clients: a local deny cache.',
      ),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('إزاي تعمل limit global عبر 3 regions؟', 'How would you enforce a global limit across three regions?'), t('إزاي تختبره؟', 'How would you test it?')],
      mistakes: [t('GET ثم SET من غير atomicity', 'GET then SET without atomicity'), t('نسيان الـ TTL', 'Forgetting TTLs')],
    },
    {
      q: t('fail-open ولا fail-closed؟', 'Fail-open or fail-closed?'),
      a: t(
        'بيعتمد على الـ risk: للـ API العام fail-open لأن وقوع الـ limiter ميصحش يوقع المنتج، والـ backend عنده حماية تانية (autoscaling، circuit breakers). لـ login أو OTP أو endpoints بتكلف فلوس (SMS) fail-closed أو fallback محلي صارم، لأن الـ abuse أخطر من رفض مؤقت.',
        'It depends on risk: fail-open for the general API because a limiter outage must not take down the product, and the backend has other protection (autoscaling, circuit breakers). For login, OTP or cost-incurring endpoints (SMS), fail-closed or a strict local fallback, because abuse is worse than temporary rejection.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['sd-interview-framework', 'sd-interview-kv-store', 'scalability', 'caching-messaging'],
  realWorld: [
    t('GitHub و Stripe بيرجعوا headers زي `X-RateLimit-Remaining` بنفس الفكرة.', 'GitHub and Stripe return headers like `X-RateLimit-Remaining` on the same principle.'),
    t('Envoy و NGINX فيهم rate limiting مدمج (local و global عبر service خارجي).', 'Envoy and NGINX ship built-in rate limiting (local, and global via an external service).'),
  ],
};

const kvStore: Lesson = {
  id: 'sd-interview-kv-store',
  title: t('تمرين: صمم Distributed Key-Value Store', 'Practice: Design a Distributed Key-Value Store'),
  summary: t(
    'walk-through زي Dynamo: consistent hashing، replication، quorum (N/R/W)، conflict resolution، وإزاي الـ node بيكتب على الـ disk (LSM tree).',
    'A Dynamo-style walk-through: consistent hashing, replication, quorums (N/R/W), conflict resolution, and how a node writes to disk (LSM tree).',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('تمارين محلولة', 'Worked Exercises'),
  prerequisites: ['sd-interview-framework', 'sd-interview-rate-limiter'],
  objectives: [
    t('توزع الـ keys على nodes بـ consistent hashing و virtual nodes', 'Partition keys across nodes with consistent hashing and virtual nodes'),
    t('تختار N و R و W وتشرح تأثيرهم على الـ consistency والـ availability', 'Choose N, R and W and explain their effect on consistency and availability'),
    t('تحل الـ conflicts بـ last-write-wins أو vector clocks', 'Resolve conflicts with last-write-wins or vector clocks'),
    t('تشرح الـ write path والـ read path جوه node واحد (WAL، memtable، SSTable)', 'Explain the write and read paths inside a node (WAL, memtable, SSTable)'),
  ],
  sections: [
    sec('requirements', t('Requirements و Estimation', 'Requirements and estimation'), [
      p(
        "الإنترفيور: \"صمم key-value store موزع زي DynamoDB أو Cassandra.\" ده سؤال مختلف عن الـ product questions: مفيش UI ولا users، كله عن الـ data distribution والـ failure handling. أول حاجة نتفق على الـ API والـ guarantees.",
        "Interviewer: \"Design a distributed key-value store like DynamoDB or Cassandra.\" This differs from product questions: no UI or users, it is all about data distribution and failure handling. First, agree on the API and guarantees.",
      ),
      code('text', `
        API
          put(key, value)  -> ok          (value up to ~1 MB)
          get(key)         -> value | versions[]
          delete(key)      -> ok          (tombstone)
        Non-functional
          - Highly available for writes ("always writable" shopping-cart style)
          - Tunable consistency per request
          - Horizontal scale: add nodes without downtime
          - p99 latency < 10 ms within a region
        Estimation
          - 10 TB data × 3 replicas = 30 TB  -> ~30 nodes with 1 TB usable each
          - 200K ops/s, 80% reads           -> ~7K ops/s per node (easy for SSD)
      `, {
        notes: [
          [6, 'الجملة دي معناها إننا بنميل لـ AP في الـ CAP — هتأثر على كل قرار بعد كده.', 'This line means we lean AP in CAP — it drives every later decision.'],
          [11, 'الـ replication factor بيضرب الـ storage في 3.', 'The replication factor triples storage.'],
        ],
      }),
      tip(
        "قول بصوت عالي: \"هنفترض AP مع tunable consistency\". ده بيوري للإنترفيور إنك فاهم إن مفيش design واحد صح، وإنك بتربط الـ design بالـ requirement. شوف [[distributed]] للـ CAP و PACELC.",
        "Say out loud: \"We will assume AP with tunable consistency.\" It shows the interviewer you know there is no single right design and that you tie design to requirements. See [[distributed]] for CAP and PACELC.",
      ),
    ]),
    sec('partitioning', t('الـ Partitioning: Consistent Hashing', 'Partitioning: consistent hashing'), [
      p(
        "لو عملنا `hash(key) % N`، أي node يتضاف أو يقع هيخلي تقريبًا كل الـ keys تتنقل. الـ consistent hashing بيحط الـ nodes والـ keys على ring، وكل key بيروح لأول node clockwise. لما node يتضاف بيتنقل بس ~1/N من الـ keys.",
        "With `hash(key) % N`, adding or losing a node remaps almost every key. Consistent hashing places nodes and keys on a ring; each key goes to the first node clockwise. Adding a node moves only ~1/N of keys.",
      ),
      code('typescript', `
        import { createHash } from 'node:crypto';
        const h = (s: string) => createHash('md5').update(s).digest().readUInt32BE(0);

        class HashRing {
          private ring: { pos: number; node: string }[] = [];
          constructor(nodes: string[], private vnodes = 128) { nodes.forEach((n) => this.add(n)); }

          add(node: string) {
            for (let i = 0; i < this.vnodes; i++) this.ring.push({ pos: h(\`\${node}#\${i}\`), node });
            this.ring.sort((a, b) => a.pos - b.pos);
          }

          /** First N distinct physical nodes clockwise from the key = its preference list. */
          preferenceList(key: string, n = 3): string[] {
            const k = h(key);
            let i = this.ring.findIndex((e) => e.pos >= k);
            if (i === -1) i = 0;
            const out: string[] = [];
            for (let j = 0; out.length < n && j < this.ring.length; j++) {
              const node = this.ring[(i + j) % this.ring.length].node;
              if (!out.includes(node)) out.push(node);
            }
            return out;
          }
        }

        const ring = new HashRing(['A', 'B', 'C', 'D']);
        console.log(ring.preferenceList('user:42'));
      `, {
        notes: [
          [6, 'الـ virtual nodes بتوزع الحمل بالتساوي وبتخلي node جديد ياخد شوية من كل الـ nodes مش من جار واحد.', 'Virtual nodes even out load and let a new node take a little from every node, not from one neighbour.'],
          [17, 'في production استخدم binary search بدل `findIndex` — O(log V).', 'In production use binary search instead of `findIndex` — O(log V).'],
          [21, 'بنتخطى الـ vnodes اللي بتاعة نفس الـ physical node عشان الـ replicas تبقى على أجهزة مختلفة.', 'Skip vnodes of the same physical node so replicas land on different machines.'],
        ],
        output: "[ 'C', 'A', 'D' ]   // example; depends on hashes",
      }),
      diagram(`
        flowchart LR
          K["key user:42"] -->|"hash"| R(("Hash ring"))
          R --> P1["Coordinator: node C"]
          P1 -->|"replicate"| P2["node A"]
          P1 -->|"replicate"| P3["node D"]
      `, t('الـ key بيتكتب على أول 3 nodes مختلفين على الـ ring', 'A key is written to the first three distinct nodes on the ring')),
    ]),
    sec('quorum', t('الـ Replication والـ Quorum', 'Replication and quorums'), [
      p(
        "كل key بيتكتب على N replicas. الـ coordinator بيبعت للـ N، ويستنى W acknowledgements قبل ما يرد على الـ write، و R ردود قبل ما يرد على الـ read. لو `R + W > N` يبقى أي read quorum بيتقاطع مع آخر write quorum، فهتشوف آخر قيمة (في الظروف العادية).",
        "Each key is stored on N replicas. The coordinator sends to all N, waits for W acks before confirming a write and R replies before answering a read. If `R + W > N`, every read quorum overlaps the latest write quorum, so you see the latest value (under normal conditions).",
      ),
      table(
        [t('الإعداد', 'Setting'), t('السلوك', 'Behavior'), t('مناسب لـ', 'Good for')],
        ['N=3, W=2, R=2', t('توازن: يستحمل وقوع node واحد في القراءة والكتابة', 'Balanced: tolerates one node down for reads and writes'), t('الـ default المعقول', 'Sensible default')],
        ['N=3, W=1, R=1', t('أسرع وأعلى availability، بس ممكن تقرا قيمة قديمة', 'Fastest, most available, but reads may be stale'), t('sessions، counters تقريبية', 'Sessions, approximate counters')],
        ['N=3, W=3, R=1', t('قراءة سريعة، الكتابة بتفشل لو أي replica واقع', 'Fast reads; writes fail if any replica is down'), t('read-heavy، كتابة نادرة', 'Read-heavy, rare writes')],
        ['N=3, W=1, R=3', t('كتابة سريعة، القراءة بطيئة', 'Fast writes, slow reads'), t('logging/ingest', 'Logging/ingest')],
      ),
      h('لما replica يقع', 'When a replica is down'),
      ul(
        ["**Sloppy quorum + hinted handoff:** الكتابة بتروح لـ node تاني على الـ ring ومعاها \"hint\" إنها بتاعة node X؛ لما X يرجع، بتتسلمله. ده بيحافظ على \"always writable\".", "**Sloppy quorum + hinted handoff:** the write goes to another node on the ring with a \"hint\" that it belongs to node X; when X returns, it is handed back. This keeps the store \"always writable\"."],
        ["**Read repair:** لو الـ coordinator لقى replica عنده version قديم أثناء الـ read، بيصلحه في الخلفية.", "**Read repair:** if the coordinator sees a stale replica during a read, it fixes it in the background."],
        ["**Anti-entropy بـ Merkle trees:** process دوري بيقارن hash trees بين الـ replicas وينقل بس الـ ranges المختلفة.", "**Anti-entropy with Merkle trees:** a periodic process compares hash trees between replicas and transfers only differing ranges."],
        ["**Gossip protocol:** كل node بيكلم nodes عشوائية كل ثانية ويتبادلوا حالة الـ membership — مفيش master يقع.", "**Gossip protocol:** each node talks to random peers every second exchanging membership state — no master to fail."],
      ),
    ]),
    sec('conflicts', t('الـ Conflict Resolution', 'Conflict resolution'), [
      p(
        "مع W=1 أو sloppy quorum، اتنين clients ممكن يكتبوا نفس الـ key على replicas مختلفة في نفس الوقت. محتاجين نعرف: هل version منهم أحدث من التاني، ولا الاتنين concurrent؟",
        "With W=1 or sloppy quorums, two clients can write the same key on different replicas at the same time. We must decide: is one version newer, or are they concurrent?",
      ),
      table(
        [t('الطريقة', 'Approach'), t('إزاي', 'How'), t('العيب', 'Drawback')],
        ['Last-write-wins (LWW)', t('timestamp أكبر يكسب (Cassandra)', 'Highest timestamp wins (Cassandra)'), t('بيضيع writes بصمت مع clock skew', 'Silently loses writes under clock skew')],
        ['Vector clocks', t('counter لكل node؛ بنعرف مين قبل مين أو concurrent', 'A counter per node; detects happened-before vs concurrent'), t('الـ client لازم يعمل merge للـ siblings', 'Client must merge siblings')],
        ['CRDTs', t('data types بتعمل merge لوحدها (counters، sets)', 'Data types that merge automatically (counters, sets)'), t('مش كل data تنفع', 'Not every data shape fits')],
      ),
      code('typescript', `
        type VC = Record<string, number>;

        function compare(a: VC, b: VC): 'before' | 'after' | 'equal' | 'concurrent' {
          let aLess = false, bLess = false;
          for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) {
            if ((a[n] ?? 0) < (b[n] ?? 0)) aLess = true;
            if ((a[n] ?? 0) > (b[n] ?? 0)) bLess = true;
          }
          if (aLess && bLess) return 'concurrent';
          if (aLess) return 'before';
          if (bLess) return 'after';
          return 'equal';
        }

        console.log(compare({ A: 2, B: 1 }, { A: 2, B: 2 })); // before
        console.log(compare({ A: 3, B: 1 }, { A: 2, B: 2 })); // concurrent -> siblings
      `, {
        notes: [[9, 'لو كل واحد فيه counter أكبر من التاني في node ما، يبقى محدش شاف التاني → conflict حقيقي.', 'If each has a higher counter on some node, neither saw the other → a real conflict.']],
        output: 'before\nconcurrent',
      }),
      info(
        "Amazon Dynamo الأصلي رجّع الـ siblings للـ client: الـ shopping cart كان بيعمل union للـ items. DynamoDB الحالي بقى بيستخدم LWW وعنده strongly consistent reads اختيارية.",
        "The original Amazon Dynamo returned siblings to the client: the shopping cart merged them with a union of items. Today's DynamoDB uses LWW and offers optional strongly consistent reads.",
      ),
    ]),
    sec('storage-engine', t('جوه الـ Node: LSM Tree', 'Inside a node: the LSM tree'), [
      p(
        "الإنترفيور غالبًا هيسأل: \"والـ node نفسه بيخزن إزاي؟\" الإجابة المتوقعة لـ write-heavy store هي LSM tree (Cassandra، RocksDB، LevelDB): كل الكتابات sequential، ودي أسرع بكتير من random writes في B-tree.",
        "The interviewer will often ask: \"How does a single node store data?\" The expected answer for a write-heavy store is an LSM tree (Cassandra, RocksDB, LevelDB): all writes are sequential, much faster than a B-tree's random writes.",
      ),
      diagram(`
        flowchart TB
          W["put k,v"] --> WAL["Append to WAL on disk"]
          WAL --> MT["Memtable - sorted, in memory"]
          MT -->|"full ~64MB"| SST["Flush to immutable SSTable"]
          SST --> CMP["Background compaction merges SSTables"]
          RD["get k"] --> MT
          RD -->|"miss"| BF["Bloom filter per SSTable"]
          BF -->|"maybe present"| SST
      `),
      ol(
        ["**Write:** append للـ WAL (عشان الـ crash recovery) وبعدين insert في الـ memtable (sorted tree في الـ memory). خلاص — ack.", "**Write:** append to the WAL (for crash recovery), then insert into the memtable (a sorted in-memory tree). Done — ack."],
        ["**Flush:** لما الـ memtable يتملي، يتكتب كـ SSTable (sorted، immutable) على الـ disk.", "**Flush:** when the memtable fills, it is written as an SSTable (sorted, immutable) to disk."],
        ["**Read:** memtable الأول، بعدين الـ SSTables من الأحدث للأقدم. الـ Bloom filter بيقول \"أكيد مش هنا\" فبنتخطى الـ disk reads.", "**Read:** memtable first, then SSTables newest to oldest. A Bloom filter says \"definitely not here\" so we skip disk reads."],
        ["**Delete:** بنكتب tombstone؛ الـ compaction هو اللي بيشيل الـ data فعلًا بعد grace period.", "**Delete:** write a tombstone; compaction actually removes the data after a grace period."],
      ),
      mistake(
        "تمسح الـ tombstones فورًا. لو replica كان واقع وقت الـ delete ورجع بعد ما الـ tombstone اتمسح، الـ anti-entropy هيرجّع القيمة القديمة (\"zombie data\"). عشان كده Cassandra فيه `gc_grace_seconds`.",
        "Purging tombstones immediately. If a replica was down during the delete and returns after the tombstone is gone, anti-entropy resurrects the old value (\"zombie data\"). That is why Cassandra has `gc_grace_seconds`.",
      ),
      best(
        "اختم بملخص: consistent hashing للـ partitioning، N=3 مع quorum قابل للضبط، hinted handoff و Merkle trees للـ recovery، gossip للـ membership، و LSM tree للتخزين. وبعدين اسأل الإنترفيور يحب تتعمق في أنهي جزء.",
        "Close with a summary: consistent hashing for partitioning, N=3 with tunable quorums, hinted handoff and Merkle trees for recovery, gossip for membership, and an LSM tree for storage. Then ask which part the interviewer wants to go deeper on.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('N=3. أنهي إعداد بيضمن إن الـ read يشوف آخر write (من غير failures)؟', 'N=3. Which setting guarantees reads see the latest write (without failures)?'),
      options: ['W=1, R=1', 'W=2, R=2', 'W=1, R=2', 'W=2, R=1'],
      answer: 1,
      explanation: t('R + W = 4 > 3 فالـ quorums لازم يتقاطعوا.', 'R + W = 4 > 3, so the quorums must overlap.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه virtual nodes؟', 'Why virtual nodes?'),
      options: [t('عشان تقلل الـ replicas', 'To reduce replicas'), t('عشان توزيع الحمل يبقى متساوي ونقل الـ data يبقى من كل الـ nodes', 'For even load and to move data from all nodes when scaling'), t('عشان التشفير', 'For encryption'), t('عشان الـ LWW', 'For LWW')],
      answer: 1,
      explanation: t('node فيزيائي واحد بياخد مواقع كتير على الـ ring.', 'One physical node takes many positions on the ring.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Vector clocks {A:1,B:2} و {A:2,B:1}؟', 'Vector clocks {A:1,B:2} and {A:2,B:1}?'),
      options: [t('الأول أحدث', 'First is newer'), t('التاني أحدث', 'Second is newer'), t('concurrent', 'Concurrent'), t('متساويين', 'Equal')],
      answer: 2,
      explanation: t('كل واحد أكبر في node مختلف.', 'Each is greater on a different node.'),
      difficulty: 'advanced',
    },
    {
      q: t('وظيفة الـ Bloom filter في الـ LSM read path؟', 'Role of the Bloom filter in the LSM read path?'),
      options: [t('بيرجّع القيمة', 'Returns the value'), t('بيقول إن الـ key أكيد مش في الـ SSTable فنتخطاه', 'Says a key is definitely absent from an SSTable so we skip it'), t('بيعمل compaction', 'Performs compaction'), t('بيشفر الـ data', 'Encrypts data')],
      answer: 1,
      explanation: t('مفيش false negatives، فيه false positives قليلة.', 'No false negatives, a few false positives.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('قيس حركة الـ keys', 'Measure key movement'),
      difficulty: 'intermediate',
      requirements: [
        t('وزع 10,000 key على 4 nodes بـ `hash % N` وبعدين بـ 5 nodes، واحسب نسبة الـ keys اللي اتنقلت', 'Distribute 10,000 keys over 4 nodes with `hash % N`, then 5 nodes, and compute the share of keys that moved'),
        t('كرر نفس التجربة بـ HashRing', 'Repeat with the HashRing'),
      ],
      hints: [t('خزن mapping قبل وبعد وقارن', 'Store the mapping before and after and compare')],
      expected: t('modulo: ~80% اتنقلوا. Ring: ~20% (≈ 1/5).', 'Modulo: ~80% moved. Ring: ~20% (≈ 1/5).'),
      solution: {
        lang: 'typescript',
        code: `const keys = Array.from({ length: 10_000 }, (_, i) => 'k' + i);

const modOwner = (k: string, n: number) => 'N' + (h(k) % n);
const moved1 = keys.filter((k) => modOwner(k, 4) !== modOwner(k, 5)).length;

const r4 = new HashRing(['N0', 'N1', 'N2', 'N3']);
const before = keys.map((k) => r4.preferenceList(k, 1)[0]);
r4.add('N4');
const moved2 = keys.filter((k, i) => r4.preferenceList(k, 1)[0] !== before[i]).length;

console.log('modulo moved', moved1 / keys.length); // ~0.8
console.log('ring moved', moved2 / keys.length);   // ~0.2`,
      },
      explanation: t('مع modulo، key بيفضل مكانه بس لو `h % 4 == h % 5` (~20%). مع الـ ring، بس الـ keys اللي وقعت في ranges الـ node الجديد بتتنقل. Time O(K·log V) مع binary search.', 'With modulo, a key stays only if `h % 4 == h % 5` (~20%). With the ring, only keys falling into the new node\'s ranges move. Time O(K·log V) with binary search.'),
    },
  ],
  interview: [
    {
      q: t('صمم key-value store موزع highly available.', 'Design a highly available distributed key-value store.'),
      a: t(
        'API: get/put/delete. Partitioning بـ consistent hashing و vnodes. Replication N=3 على nodes في AZs مختلفة. Coordinator لكل request مع tunable R/W (default 2/2). Sloppy quorum و hinted handoff عشان always-writable، و read repair و Merkle-tree anti-entropy للتصليح. Gossip للـ membership و failure detection. Conflicts: LWW أو vector clocks حسب الـ use case. التخزين: LSM tree (WAL + memtable + SSTables + Bloom filters + compaction).',
        'API: get/put/delete. Partition with consistent hashing and vnodes. Replicate N=3 across AZs. A coordinator per request with tunable R/W (default 2/2). Sloppy quorums and hinted handoff for always-writable; read repair and Merkle-tree anti-entropy for convergence. Gossip for membership and failure detection. Conflicts: LWW or vector clocks per use case. Storage: an LSM tree (WAL + memtable + SSTables + Bloom filters + compaction).',
      ),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('إزاي تضيف node من غير downtime؟', 'How do you add a node without downtime?'), t('إزاي تعمل strongly consistent read؟', 'How do you offer a strongly consistent read?')],
      mistakes: [t('`hash % N` للـ partitioning', 'Using `hash % N` for partitioning'), t('تنسى الـ conflict resolution خالص', 'Ignoring conflict resolution entirely')],
    },
    {
      q: t('ليه LSM tree مش B-tree لـ store write-heavy؟', 'Why an LSM tree rather than a B-tree for a write-heavy store?'),
      a: t(
        'الـ LSM بيحول كل write لـ sequential append (WAL + flush)، فالـ write throughput عالي جدًا. التمن: read amplification (ممكن تدور في كذا SSTable، والـ Bloom filters بتخففها) و write amplification من الـ compaction. الـ B-tree أحسن لـ reads و range scans مع writes أقل.',
        'An LSM turns every write into a sequential append (WAL + flush), giving very high write throughput. The cost: read amplification (several SSTables, mitigated by Bloom filters) and write amplification from compaction. B-trees suit read-heavy workloads and range scans with fewer writes.',
      ),
      level: 'advanced',
      kind: 'concept',
    },
    {
      q: t('إيه هو الـ hinted handoff؟', 'What is hinted handoff?'),
      a: t(
        'لما replica مستهدف يكون واقع، الـ write بيتكتب مؤقتًا على node تاني مع hint بالـ owner الأصلي. لما الـ owner يرجع (الـ gossip بيعرف)، الـ node بيسلمه الـ writes ويمسحها عنده.',
        'When a target replica is down, the write is stored temporarily on another node with a hint naming the real owner. When the owner returns (detected via gossip), the node hands the writes over and deletes its copy.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['sd-interview-rate-limiter', 'sd-interview-framework', 'distributed', 'scalability', 'db-design'],
  realWorld: [
    t('Amazon Dynamo paper (2007) هو أساس Cassandra و Riak و DynamoDB.', 'The Amazon Dynamo paper (2007) underpins Cassandra, Riak and DynamoDB.'),
    t('RocksDB (LSM) بيستخدم كـ storage engine جوه CockroachDB و Kafka Streams و TiKV.', 'RocksDB (an LSM) is the storage engine inside CockroachDB, Kafka Streams and TiKV.'),
  ],
};

const lessons: Lesson[] = [rateLimiter, kvStore];
export default lessons;
