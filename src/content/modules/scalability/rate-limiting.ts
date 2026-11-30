import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'scalability-rate-limiting',
  title: t('الـ Rate Limiting: Token Bucket و Sliding Window', 'Rate Limiting: Token Bucket and Sliding Window'),
  summary: t(
    'ليه بنحدد عدد الـ requests، مقارنة بين fixed window و sliding window و token bucket و leaky bucket، تطبيق token bucket بنفسك، وإزاي تعمله distributed على Redis بـ Lua script atomic، وترجع 429 بالـ headers الصح.',
    'Why we limit request rates, fixed window vs sliding window vs token bucket vs leaky bucket, implementing a token bucket yourself, making it distributed on Redis with an atomic Lua script, and returning 429 with the right headers.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('تصميم الـ APIs على نطاق واسع', 'APIs at scale'),
  prerequisites: ['scalability-api-gateway'],
  objectives: [
    t('تشرح أهداف الـ rate limiting (حماية، عدالة، تكلفة)', 'Explain the goals of rate limiting (protection, fairness, cost)'),
    t('تقارن الـ algorithms الأربعة ومشاكل كل واحد', 'Compare the four algorithms and their weaknesses'),
    t('تكتب token bucket in-memory و distributed على Redis', 'Implement an in-memory and a Redis-backed distributed token bucket'),
    t('ترجع 429 مع `Retry-After` و `RateLimit` headers', 'Return 429 with `Retry-After` and `RateLimit` headers'),
  ],
  sections: [
    sec('why', t('ليه Rate Limiting؟', 'Why rate limit?'), [
      p(
        "تخيل فرن عيش بيطلع 1000 رغيف في الساعة. لو واحد جه وطلب 900، الطابور كله هيقف. الـ **rate limiting** هو إنك تقول \"كل واحد له 20 رغيف بس\". في الـ APIs بنحمي من: **abuse** (brute-force على الـ login، scraping)، **noisy neighbor** (عميل واحد بـ script غلط ياكل الـ capacity)، **تكلفة** (كل call لـ LLM أو SMS بفلوس)، و**cascading overload** لما الـ backend يبطأ.",
        "Picture a bakery that makes 1000 loaves an hour. If one person orders 900, the whole queue stalls. **Rate limiting** says \"20 loaves per person\". For APIs it protects against **abuse** (login brute force, scraping), **noisy neighbours** (one client with a buggy script eating capacity), **cost** (each LLM or SMS call costs money), and **cascading overload** when the backend slows down.",
      ),
      ul(
        ["**الـ key**: بتحدد على إيه؟ user ID، API key، IP، أو combination زي `ip + /login`.", "**The key**: what do you limit by? User ID, API key, IP, or a combination like `ip + /login`."],
        ["**الـ limit**: عدد في فترة (100/دقيقة) + **burst** مسموح.", "**The limit**: a count per period (100/minute) plus an allowed **burst**."],
        ["**المكان**: الـ gateway/edge (يمنع الحمل بدري) أو جوه الـ service (limits حسب الـ business زي عدد الـ exports في اليوم).", "**The location**: gateway/edge (stops load early) or inside the service (business limits such as exports per day)."],
      ),
    ]),
    sec('algorithms', t('الـ Algorithms', 'The algorithms'), [
      table(
        [t('الـ Algorithm', 'Algorithm'), t('الفكرة', 'Idea'), t('الذاكرة', 'Memory'), t('المشكلة', 'Weakness')],
        ['Fixed window', t('counter لكل دقيقة: `key:12:01`', 'One counter per minute: `key:12:01`'), 'O(1)', t('burst مضاعف على حدود الـ window: 100 في 12:00:59 و 100 في 12:01:00', 'Double burst at window edges: 100 at 12:00:59 and 100 at 12:01:00')],
        ['Sliding window log', t('تخزن timestamp كل request وتعد آخر 60 ثانية', 'Store every request timestamp and count the last 60 s'), t('O(n) لكل key', 'O(n) per key'), t('ذاكرة كتير مع limits عالية', 'Heavy memory with high limits')],
        ['Sliding window counter', t('window حالي + نسبة من اللي قبله', 'Current window + weighted share of the previous'), 'O(1)', t('تقريبي (بس دقيق كفاية عملياً)', 'Approximate (accurate enough in practice)')],
        ['Token bucket', t('جردل فيه tokens بتتملى بمعدل ثابت؛ كل request ياخد token', 'A bucket refilled at a steady rate; each request takes a token'), 'O(1)', t('محتاج تظبط capacity و refill', 'Needs capacity and refill tuning')],
        ['Leaky bucket', t('queue بتخرج بمعدل ثابت', 'A queue drained at a constant rate'), t('O(queue)', 'O(queue)'), t('بيضيف latency؛ مناسب للـ traffic shaping', 'Adds latency; suited to traffic shaping')],
      ),
      p(
        "الـ **sliding window counter** بيحسب: `estimate = current + previous × (1 − elapsed/window)`. لو في الدقيقة اللي فاتت 80 request، وعدى 15 ثانية من الدقيقة الحالية وفيها 30: `30 + 80 × 0.75 = 90`. Cloudflare قاسوا الخطأ ده ولقوه أقل من 0.003% من الـ requests.",
        "The **sliding window counter** computes `estimate = current + previous × (1 − elapsed/window)`. With 80 requests last minute and 30 so far, 15 s into this minute: `30 + 80 × 0.75 = 90`. Cloudflare measured its error at under 0.003% of requests.",
      ),
      diagram(`
        flowchart LR
          R["Refill: 10 tokens/s"] --> B[("Bucket capacity 20")]
          Q["Request"] --> D{"tokens >= 1?"}
          B --- D
          D -->|"yes: take 1"| OK["Forward 200"]
          D -->|"no"| L["429 + Retry-After"]
      `, t('الـ token bucket: الـ capacity = أكبر burst، والـ refill rate = المعدل المستدام.', 'Token bucket: capacity = max burst, refill rate = sustained rate.')),
    ]),
    sec('token-bucket', t('Token Bucket بالكود', 'Token bucket in code'), [
      p(
        "الحيلة: مش محتاج timer يملى الجردل كل ثانية. بتخزن `tokens` و `lastRefill`، ولما ييجي request تحسب كام token اتضاف من آخر مرة (**lazy refill**). كده الـ memory والـ CPU ثابتين مهما كان عدد الـ keys.",
        "The trick: no timer refills the bucket every second. Store `tokens` and `lastRefill`, and on each request compute how many tokens accrued since then (**lazy refill**). Memory and CPU stay constant regardless of the number of keys.",
      ),
      code('typescript', `
        class TokenBucket {
          private tokens: number;
          private last: number;

          constructor(private capacity: number, private refillPerSec: number, private now = () => Date.now()) {
            this.tokens = capacity;
            this.last = this.now();
          }

          take(cost = 1): { allowed: boolean; retryAfterMs: number; remaining: number } {
            const now = this.now();
            const elapsed = (now - this.last) / 1000;
            this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.refillPerSec);
            this.last = now;

            if (this.tokens >= cost) {
              this.tokens -= cost;
              return { allowed: true, retryAfterMs: 0, remaining: Math.floor(this.tokens) };
            }
            const missing = cost - this.tokens;
            return { allowed: false, retryAfterMs: Math.ceil((missing / this.refillPerSec) * 1000), remaining: 0 };
          }
        }

        let fakeTime = 0;
        const bucket = new TokenBucket(3, 1, () => fakeTime);    // burst 3, 1 req/s
        for (let i = 0; i < 4; i++) console.log(bucket.take());
        fakeTime = 1500;
        console.log(bucket.take());
      `, {
        notes: [
          [5, 'الـ `now` injectable عشان نقدر نختبر من غير ما نستنى وقت حقيقي.', '`now` is injectable so we can test without waiting real time.'],
          [13, 'الـ lazy refill — `Math.min` عشان الجردل مايعديش الـ capacity.', 'Lazy refill — `Math.min` keeps the bucket from exceeding capacity.'],
          [20, 'بنحسب امتى هيبقى فيه token كفاية → قيمة `Retry-After` مضبوطة.', 'Compute when enough tokens will exist → an accurate `Retry-After`.'],
          [10, 'الـ `cost` بيخلي endpoint تقيل (export) ياخد 10 tokens مثلاً.', '`cost` lets a heavy endpoint (export) consume, say, 10 tokens.'],
        ],
        output: `{ allowed: true, retryAfterMs: 0, remaining: 2 }
{ allowed: true, retryAfterMs: 0, remaining: 1 }
{ allowed: true, retryAfterMs: 0, remaining: 0 }
{ allowed: false, retryAfterMs: 1000, remaining: 0 }
{ allowed: true, retryAfterMs: 0, remaining: 0 }`,
      }),
      warn(
        "الكلاس ده in-memory: لو عندك 5 instances ورا LB، كل واحد عنده جردله، فالعميل فعلياً ياخد 5× الـ limit. للـ limits الحقيقية محتاج state مشترك (Redis).",
        "This class is in-memory: with 5 instances behind an LB, each has its own bucket, so a client effectively gets 5× the limit. Real limits need shared state (Redis).",
      ),
    ]),
    sec('distributed', t('Distributed Rate Limiting على Redis', 'Distributed rate limiting on Redis'), [
      p(
        "لو عملت `GET` وبعدين `SET` من الـ app، اتنين requests في نفس اللحظة هيقروا نفس القيمة والاتنين هيعدوا (**race condition**). الحل: **Lua script** — Redis بينفذه atomic، ومفيش أمر تاني يدخل في النص.",
        "If the app does `GET` then `SET`, two simultaneous requests read the same value and both pass (a **race condition**). The fix: a **Lua script** — Redis runs it atomically with no command interleaved.",
      ),
      code('typescript', `
        import Redis from 'ioredis';
        const redis = new Redis(process.env.REDIS_URL!);

        const TOKEN_BUCKET_LUA = \`
          local key = KEYS[1]
          local capacity = tonumber(ARGV[1])
          local rate = tonumber(ARGV[2])
          local cost = tonumber(ARGV[3])
          local t = redis.call('TIME')
          local now = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)
          local data = redis.call('HMGET', key, 'tokens', 'ts')
          local tokens = tonumber(data[1]) or capacity
          local ts = tonumber(data[2]) or now
          tokens = math.min(capacity, tokens + (now - ts) / 1000 * rate)
          local allowed = 0
          if tokens >= cost then tokens = tokens - cost; allowed = 1 end
          redis.call('HSET', key, 'tokens', tokens, 'ts', now)
          redis.call('PEXPIRE', key, math.ceil(capacity / rate * 1000) + 1000)
          return { allowed, math.floor(tokens) }
        \`;

        export function rateLimit(capacity: number, perSec: number, keyOf: (req: any) => string) {
          return async (req: any, res: any, next: any) => {
            const key = \`rl:\${keyOf(req)}\`;
            let allowed = 1, remaining = capacity;
            try {
              [allowed, remaining] = (await redis.eval(TOKEN_BUCKET_LUA, 1, key, capacity, perSec, 1)) as [number, number];
            } catch {
              return next();                                   // fail open if Redis is down
            }
            res.setHeader('RateLimit-Policy', \`\${capacity};w=\${Math.round(capacity / perSec)}\`);
            res.setHeader('RateLimit', \`limit=\${capacity}, remaining=\${remaining}\`);
            if (!allowed) {
              res.setHeader('Retry-After', String(Math.ceil(1 / perSec)));
              return res.status(429).json({ error: 'rate_limited' });
            }
            next();
          };
        }

        app.post('/login', rateLimit(5, 5 / 60, req => \`login:\${req.ip}\`), loginHandler);
        app.use('/api', rateLimit(100, 10, req => \`user:\${req.user.id}\`));
      `, {
        title: t('Token bucket atomic في Redis + Express middleware', 'Atomic Redis token bucket + Express middleware'),
        notes: [
          [9, 'بنستخدم ساعة Redis مش ساعة الـ app — الـ instances ساعاتها ممكن تختلف (clock skew).', 'Use Redis’s clock, not the app’s — instances can disagree (clock skew).'],
          [18, 'الـ key يختفي لوحده لما الجردل يتملى تاني — مفيش garbage.', 'The key expires once the bucket would be full again — no garbage.'],
          [29, '**Fail open**: لو Redis وقع نسيب الـ traffic يعدي بدل ما نوقع الـ API كلها. للـ login ممكن تختار fail closed.', '**Fail open**: if Redis is down, let traffic through rather than take the API down. For login you may choose fail closed.'],
          [31, 'الـ `RateLimit` headers من IETF draft؛ كتير من الـ APIs لسه بتستخدم `X-RateLimit-*`.', '`RateLimit` headers come from an IETF draft; many APIs still use `X-RateLimit-*`.'],
          [41, 'الـ login: 5 محاولات في الدقيقة لكل IP — ضد الـ brute force.', 'Login: 5 attempts per minute per IP — against brute force.'],
        ],
      }),
      tip(
        "مع Redis Cluster، الـ script لازم يلمس key واحد (أو keys في نفس الـ hash slot بـ `{user:42}`). ولو الـ latency لـ Redis مشكلة، فيه أسلوب hybrid: كل instance عنده local bucket وبيعمل sync كل 100ms — أقل دقة بس أسرع.",
        "With Redis Cluster, the script must touch one key (or keys in the same hash slot via `{user:42}`). If Redis latency matters, a hybrid works: each instance keeps a local bucket synced every 100 ms — less precise, faster.",
      ),
    ]),
    sec('practice', t('في الإنتاج', 'In production'), [
      code('nginx', `
        limit_req_zone $binary_remote_addr zone=perip:10m rate=10r/s;
        server {
          location /api/ {
            limit_req zone=perip burst=20 nodelay;
            limit_req_status 429;
            proxy_pass http://api;
          }
        }
      `, {
        title: t('Rate limit على مستوى Nginx', 'Rate limiting at the Nginx layer'),
        notes: [
          [1, '10MB zone تكفي ~160 ألف IP. الـ algorithm هنا leaky bucket.', 'A 10 MB zone holds ~160k IPs. The algorithm here is a leaky bucket.'],
          [4, '`burst=20 nodelay`: يسمح بـ burst لحد 20 فوراً بدل ما يأخرهم.', '`burst=20 nodelay`: allows a burst of up to 20 immediately instead of delaying them.'],
        ],
      }),
      mistake(
        "تعمل limit بالـ IP على API بيستخدمها شركات: موظفين كتير ورا NAT واحد بيطلعوا بنفس الـ IP فكلهم يتمنعوا. للـ authenticated traffic استخدم user ID أو API key، والـ IP للـ anonymous endpoints بس.",
        "Limiting by IP on an API used by companies: many employees behind one NAT share an IP and all get blocked. Use user ID or API key for authenticated traffic and IP only for anonymous endpoints.",
      ),
      mistake(
        "الـ client بيعمل retry فوراً لما ياخد 429، فيزود الحمل. الـ clients لازم تحترم `Retry-After` وتعمل exponential backoff مع jitter.",
        "Clients retry immediately on 429, adding load. Clients must honour `Retry-After` and use exponential backoff with jitter.",
      ),
      best(
        "اعمل limits على طبقات: per-IP على الـ edge، per-user/API key في الـ gateway، وconcurrency limit (عدد الـ requests الشغالة في نفس الوقت) للـ endpoints التقيلة. وخلي الـ tiers (free/pro) config مش code.",
        "Layer your limits: per-IP at the edge, per-user/API key in the gateway, and a concurrency limit (in-flight requests) on heavy endpoints. Keep tiers (free/pro) in config, not code.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Limit 100/دقيقة بـ fixed window. أقصى عدد ممكن يعدي في ثانيتين؟', 'Limit 100/minute with a fixed window. Max that can pass within two seconds?'),
      options: ['100', '200', '50', '101'],
      answer: 1,
      explanation: t('100 في آخر ثانية من window و 100 في أول ثانية من اللي بعده.', '100 in the last second of one window and 100 in the first second of the next.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في token bucket، الـ capacity بتتحكم في…', 'In a token bucket, capacity controls…'),
      options: [t('المعدل المستدام', 'The sustained rate'), t('أكبر burst مسموح', 'The maximum allowed burst'), t('عدد الـ users', 'The number of users'), t('الـ TTL', 'The TTL')],
      answer: 1,
      explanation: t('الـ refill rate = المعدل المستدام؛ الـ capacity = قد إيه تقدر تصرف مرة واحدة.', 'Refill rate = sustained rate; capacity = how much can be spent at once.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه Lua script بدل `GET` ثم `SET`؟', 'Why a Lua script instead of `GET` then `SET`?'),
      options: [t('أسرع في الكتابة', 'Faster to write'), t('عشان التنفيذ atomic ويمنع الـ race condition', 'Atomic execution prevents the race condition'), t('عشان Redis مابيدعمش SET', 'Redis lacks SET'), t('عشان الـ TTL', 'For TTL')],
      answer: 1,
      explanation: t('Redis single-threaded وبينفذ الـ script كله من غير مقاطعة.', 'Redis is single-threaded and runs the whole script uninterrupted.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ status code الصح لما العميل يعدي الـ limit؟', 'Correct status when a client exceeds the limit?'),
      options: ['403', '429', '503', '400'],
      answer: 1,
      explanation: t('429 Too Many Requests، ومعاه `Retry-After`. الـ 503 لما الـ server نفسه overloaded.', '429 Too Many Requests, with `Retry-After`. 503 is for when the server itself is overloaded.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Sliding window counter على Redis', 'Sliding window counter on Redis'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب function `allow(key, limit, windowSec)` بالـ sliding window counter', 'Write `allow(key, limit, windowSec)` using the sliding window counter'),
        t('استخدم 2 keys: الـ window الحالي والسابق، مع TTL', 'Use two keys: current and previous window, with TTL'),
      ],
      hints: [t('الـ window index = `Math.floor(now / windowMs)`.', 'Window index = `Math.floor(now / windowMs)`.')],
      solution: {
        lang: 'typescript',
        code: `async function allow(key: string, limit: number, windowSec: number): Promise<boolean> {
  const windowMs = windowSec * 1000;
  const now = Date.now();
  const idx = Math.floor(now / windowMs);
  const curKey = \`\${key}:\${idx}\`;
  const prevKey = \`\${key}:\${idx - 1}\`;
  const [cur, prev] = (await redis.mget(curKey, prevKey)).map(v => Number(v ?? 0));
  const elapsedRatio = (now % windowMs) / windowMs;
  const estimate = cur + prev * (1 - elapsedRatio);
  if (estimate >= limit) return false;
  await redis.multi().incr(curKey).pexpire(curKey, windowMs * 2).exec();
  return true;
}`,
      },
      explanation: t('بنحتفظ بـ counter لكل window ونوزن اللي قبله بالنسبة اللي لسه داخلة في آخر 60 ثانية. (الـ read ثم الـ write مش atomic — في الإنتاج حطهم في Lua script.)', 'Keep one counter per window and weight the previous by how much of it still falls in the last 60 s. (Read-then-write is not atomic — in production move it into a Lua script.)'),
    },
  ],
  interview: [
    {
      q: t('صمم rate limiter لـ API عليها 50 ألف request/ثانية على 30 instance.', 'Design a rate limiter for an API at 50k requests/s across 30 instances.'),
      a: t("أبدأ بالـ requirements: الـ key (API key)، الـ limits لكل tier، دقة مطلوبة قد إيه، وسلوك لو الـ limiter وقع. التصميم: middleware في الـ gateway بينادي Redis Cluster بـ Lua token bucket (O(1) memory لكل key، atomic). الـ keys بتتوزع على الـ shards بالـ hash. لو latency Redis (~0.5ms) كتير، local buckets بتعمل sync دوري وتقبل خطأ بسيط. Fail open مع alert، والـ limits config في DB متكاشة. أرجع 429 + `Retry-After` + `RateLimit` headers، وأعمل metrics للـ rejections لكل key عشان أكشف الـ abuse.", "Start with requirements: the key (API key), per-tier limits, required precision, and behaviour if the limiter fails. Design: gateway middleware calling Redis Cluster with a Lua token bucket (O(1) memory per key, atomic). Keys hash across shards. If Redis latency (~0.5 ms) matters, use local buckets with periodic sync, accepting slight error. Fail open with an alert; limits live in a cached config DB. Return 429 + `Retry-After` + `RateLimit` headers, and emit rejection metrics per key to spot abuse."),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('إزاي تعمل global limit على أكتر من region؟', 'How would you enforce a global limit across regions?')],
    },
    {
      q: t('Token bucket ولا leaky bucket؟', 'Token bucket or leaky bucket?'),
      a: t("Token bucket بيسمح بـ bursts لحد الـ capacity وبيرفض الزيادة فوراً — مناسب للـ APIs. Leaky bucket بيحط الـ requests في queue ويخرجهم بمعدل ثابت — output ناعم بس بيضيف latency، مناسب للـ traffic shaping أو لما بتكلم third-party بـ limit صارم (زي SMS provider).", "Token bucket allows bursts up to capacity and rejects excess immediately — suited to APIs. Leaky bucket queues requests and drains them at a constant rate — smooth output but added latency, suited to traffic shaping or calling a third party with a strict limit (such as an SMS provider)."),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['scalability-api-gateway', 'scalability-idempotency', 'caching-messaging-redis', 'security', 'api-design'],
  realWorld: [
    t('Stripe بيستخدم token buckets على Redis وكمان concurrency limiter وload shedder بيرفض الـ traffic الأقل أهمية وقت الضغط.', 'Stripe uses Redis token buckets plus a concurrency limiter and a load shedder that drops less critical traffic under stress.'),
    t('GitHub API: 5000 request/ساعة للـ authenticated users مع headers `x-ratelimit-remaining`.', 'GitHub API: 5000 requests/hour for authenticated users with `x-ratelimit-remaining` headers.'),
    t('Cloudflare بيطبق الـ sliding window counter على الـ edge لملايين الـ zones.', 'Cloudflare applies the sliding window counter at the edge for millions of zones.'),
  ],
};

export default lesson;
