import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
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

const lessons: Lesson[] = [rateLimiter];
export default lessons;
