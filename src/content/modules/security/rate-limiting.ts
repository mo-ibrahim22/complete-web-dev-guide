import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-rate-limiting',
  title: t('الـ Rate Limiting وحماية الـ Login من الـ Brute Force', 'Rate Limiting and Protecting Login from Brute Force'),
  summary: t(
    'ليه الـ rate limiting جزء من الأمان، الخوارزميات (fixed window و sliding window و token bucket)، تطبيقه بـ Redis في Express و Laravel، حماية الـ login من brute force و credential stuffing، والـ headers الصح.',
    'Why rate limiting is a security control, the algorithms (fixed window, sliding window, token bucket), implementing it with Redis in Express and Laravel, protecting login from brute force and credential stuffing, and the correct headers.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('تأمين الـ APIs', 'Securing APIs'),
  prerequisites: ['security-password-hashing'],
  objectives: [
    t('تعرف الهجمات اللي الـ rate limiting بيوقفها', 'Know which attacks rate limiting stops'),
    t('تقارن fixed window و sliding window و token bucket', 'Compare fixed window, sliding window and token bucket'),
    t('تطبق rate limiter موزع بـ Redis', 'Implement a distributed limiter with Redis'),
    t('تصمم حماية login متعددة المفاتيح من غير ما تعمل lockout DoS', 'Design multi-key login protection without enabling lockout DoS'),
  ],
  sections: [
    sec('why', t('ليه الـ Rate Limiting أمان مش performance بس؟', 'Why rate limiting is security, not just performance'), [
      ul(
        ["**Brute force**: تخمين password يوزر معين.", "**Brute force**: guessing one user's password."],
        ["**Credential stuffing**: تجربة ملايين email/password متسربين من مواقع تانية، كل واحد مرة واحدة، من آلاف الـ IPs.", "**Credential stuffing**: trying millions of email/password pairs leaked elsewhere, each once, from thousands of IPs."],
        ["**OTP brute force**: كود من 6 أرقام = مليون احتمال بس. من غير limit بيتكسر في دقايق.", "**OTP brute force**: a 6-digit code has only a million values. Unlimited, it falls within minutes."],
        ["**Scraping و enumeration**: تحميل كل الـ catalog أو اكتشاف الـ emails المسجلة.", "**Scraping and enumeration**: downloading the entire catalogue or discovering registered emails."],
        ["**Resource exhaustion**: endpoints تقيلة (export PDF، بحث، password hashing نفسه) تقع السيرفر. ده OWASP API4: Unrestricted Resource Consumption.", "**Resource exhaustion**: heavy endpoints (PDF export, search, password hashing itself) take the server down. This is OWASP API4: Unrestricted Resource Consumption."],
        ["**Cost abuse**: endpoint بيبعت SMS أو بيكلم LLM API — كل request بفلوس.", "**Cost abuse**: an endpoint that sends SMS or calls an LLM API — every request costs money."],
      ),
    ]),
    sec('algorithms', t('الخوارزميات', 'The algorithms'), [
      table(
        [t('الخوارزمية', 'Algorithm'), t('الفكرة', 'Idea'), t('المميزات', 'Pros'), t('العيوب', 'Cons')],
        ['Fixed window', t('عداد لكل دقيقة: `key:12:05`', 'A counter per minute: `key:12:05`'), t('بسيط جداً، INCR + EXPIRE', 'Very simple, INCR + EXPIRE'), t('burst مضاعف على حدود الـ window (100 في 12:04:59 و 100 في 12:05:00)', 'Double bursts at window edges (100 at 12:04:59 and 100 at 12:05:00)')],
        ['Sliding window log', t('بتخزن timestamp كل request في sorted set', 'Store every request timestamp in a sorted set'), t('دقيق', 'Exact'), t('ميموري كتير', 'Memory-heavy')],
        ['Sliding window counter', t('weighted average للـ window الحالي واللي قبله', 'Weighted average of current and previous windows'), t('دقيق كفاية ورخيص', 'Accurate enough and cheap'), t('تقريبي', 'Approximate')],
        ['Token bucket', t('bucket بيتملى بمعدل ثابت، كل request ياخد token', 'A bucket refills at a fixed rate; each request takes a token'), t('بيسمح بـ bursts محكومة', 'Allows controlled bursts'), t('محتاج state اتنين (tokens, last)', 'Needs two pieces of state (tokens, last)')],
      ),
      diagram(`
        flowchart LR
          R["Refill: 10 tokens per second"] --> B["Bucket capacity 20"]
          Q["Incoming request"] --> D{"tokens >= 1 ?"}
          B --> D
          D -- yes --> OK["take 1 token, 200 OK"]
          D -- no --> NO["429 Too Many Requests + Retry-After"]
      `, t('الـ token bucket: الـ capacity = أقصى burst، والـ refill rate = المعدل المستمر.', 'Token bucket: capacity = maximum burst, refill rate = sustained rate.')),
    ]),
    sec('redis', t('التطبيق بـ Redis في Node', 'Implementing with Redis in Node'), [
      p(
        "لو عندك أكتر من instance ورا load balancer، العداد في الـ memory مش هينفع — كل instance هيعد لوحده. لازم store مشترك: **Redis**. والعملية لازم تبقى atomic، فبنستخدم Lua script.",
        "With more than one instance behind a load balancer, in-memory counters fail — each instance counts separately. You need a shared store: **Redis**. And the operation must be atomic, so we use a Lua script.",
      ),
      code('typescript', `
        import Redis from 'ioredis';
        const redis = new Redis(process.env.REDIS_URL!);

        // Token bucket in one atomic Lua script
        const LUA = \`
          local key, cap, rate, now = KEYS[1], tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
          local s = redis.call('HMGET', key, 't', 'ts')
          local tokens = tonumber(s[1]) or cap
          local ts = tonumber(s[2]) or now
          tokens = math.min(cap, tokens + (now - ts) / 1000 * rate)
          local allowed = tokens >= 1
          if allowed then tokens = tokens - 1 end
          redis.call('HSET', key, 't', tokens, 'ts', now)
          redis.call('PEXPIRE', key, math.ceil(cap / rate * 1000))
          return { allowed and 1 or 0, math.floor(tokens) }
        \`;

        export function rateLimit(opts: { name: string; capacity: number; perSecond: number; key: (req) => string }) {
          return async (req, res, next) => {
            const k = \`rl:\${opts.name}:\${opts.key(req)}\`;
            const [ok, left] = (await redis.eval(LUA, 1, k, opts.capacity, opts.perSecond, Date.now())) as number[];
            res.set('RateLimit-Limit', String(opts.capacity));
            res.set('RateLimit-Remaining', String(left));
            if (!ok) {
              res.set('Retry-After', String(Math.ceil(1 / opts.perSecond)));
              return res.status(429).json({ type: 'about:blank', title: 'Too Many Requests', status: 429 });
            }
            next();
          };
        }

        app.use('/api', rateLimit({ name: 'api', capacity: 60, perSecond: 1, key: (r) => r.auth?.userId ?? r.ip }));
      `, {
        notes: [
          [10, 'بنضيف tokens على قد الوقت اللي عدى من آخر request.', 'Add tokens proportional to the time since the last request.'],
          [15, 'الـ key بيخلص لوحده لو مفيش traffic، فـ Redis مابيتمليش.', 'The key expires on its own when idle, so Redis does not fill up.'],
          [33, 'اللي logged in نعد عليه بالـ user id، والـ anonymous بالـ IP.', 'Authenticated users are keyed by user id, anonymous ones by IP.'],
        ],
      }),
      warn(
        "`req.ip` ورا proxy أو CDN هيبقى IP الـ proxy، فكل اليوزرز هيشاركوا نفس العداد. في Express اعمل `app.set('trust proxy', 1)` بعدد الـ hops الصح، **وماتثقش في `X-Forwarded-For` لو الـ request مش جاي من الـ proxy بتاعك** — أي حد يقدر يكتبه.",
        "Behind a proxy or CDN, `req.ip` is the proxy's IP, so all users share one counter. In Express set `app.set('trust proxy', 1)` with the correct hop count, **and never trust `X-Forwarded-For` unless the request came through your proxy** — anyone can write that header.",
      ),
    ]),
    sec('laravel', t('في Laravel', 'In Laravel'), [
      code('php', `
        // app/Providers/AppServiceProvider.php
        use Illuminate\\Cache\\RateLimiting\\Limit;
        use Illuminate\\Support\\Facades\\RateLimiter;

        public function boot(): void
        {
            RateLimiter::for('api', fn (Request $r) =>
                Limit::perMinute(60)->by($r->user()?->id ?: $r->ip())
            );

            RateLimiter::for('login', fn (Request $r) => [
                Limit::perMinute(5)->by(Str::lower($r->input('email')).'|'.$r->ip()),
                Limit::perMinute(100)->by($r->ip()),
            ]);

            RateLimiter::for('exports', fn (Request $r) =>
                $r->user()->isPremium() ? Limit::none() : Limit::perHour(10)->by($r->user()->id)
            );
        }

        // routes
        Route::post('/login', LoginController::class)->middleware('throttle:login');
        Route::middleware(['auth:sanctum', 'throttle:api'])->group(function () { /* ... */ });
      `, {
        notes: [
          [12, 'limits متعددة: 5 لكل (email+IP) ضد الـ brute force، و 100 لكل IP ضد الـ stuffing من IP واحد.', 'Multiple limits: 5 per (email+IP) against brute force, and 100 per IP against stuffing from one IP.'],
          [17, 'الـ limits ممكن تعتمد على plan اليوزر.', 'Limits can depend on the user\'s plan.'],
        ],
      }),
      tip(
        "الـ Laravel rate limiter بيستخدم الـ cache driver. في production خليه Redis (`CACHE_STORE=redis`)، مش `file` أو `database`.",
        "Laravel's limiter uses the cache driver. In production use Redis (`CACHE_STORE=redis`), not `file` or `database`.",
      ),
    ]),
    sec('login', t('تصميم حماية الـ Login', 'Designing login protection'), [
      p(
        "الـ lockout الساذج (\"5 محاولات غلط = الحساب يتقفل ساعة\") بيعمل ثغرة جديدة: أي حد يقدر يقفل حساب أي يوزر عن قصد (**lockout DoS**). وكمان مابيوقفش الـ credential stuffing لأن المهاجم بيجرب كل حساب مرة واحدة بس.",
        "Naive lockout (\"5 failures = account locked for an hour\") creates a new vulnerability: anyone can deliberately lock any user out (**lockout DoS**). It also fails against credential stuffing, where each account is tried only once.",
      ),
      table(
        [t('الـ Key', 'Key'), t('بيوقف إيه', 'Stops'), t('الحد', 'Limit')],
        [t('(account + IP)', '(account + IP)'), t('brute force على حساب من جهاز', 'Brute force on one account from one device'), t('5 / 15 دقيقة', '5 / 15 minutes')],
        [t('account (كل الـ IPs)', 'account (all IPs)'), t('distributed brute force على حساب', 'Distributed brute force on one account'), t('exponential backoff أو CAPTCHA بعد 20، مش قفل', 'Exponential backoff or CAPTCHA after 20, not a lock')],
        [t('IP', 'IP'), t('stuffing من IP واحد', 'Stuffing from one IP'), t('100 / ساعة', '100 / hour')],
        [t('Global failure rate', 'Global failure rate'), t('هجمة stuffing كبيرة موزعة', 'Large distributed stuffing campaigns'), t('alert + CAPTCHA للكل مؤقتاً', 'Alert + temporary CAPTCHA for everyone')],
      ),
      ul(
        ["عد **المحاولات الفاشلة** بس، وصفّر عداد (account + IP) بعد login ناجح.", "Count **failed attempts** only, and reset the (account + IP) counter after a successful login."],
        ["الـ OTP / reset codes: 5 محاولات لكل code وبعدها الكود يتلغي، ومدة قصيرة.", "OTP / reset codes: 5 attempts per code, then invalidate it, with a short lifetime."],
        ["افحص الـ passwords ضد HIBP، وفعّل MFA — ده أقوى من أي rate limit ضد الـ stuffing.", "Check passwords against HIBP and enable MFA — stronger than any rate limit against stuffing."],
        ["حط limit على الـ edge كمان (Cloudflare، AWS WAF، Nginx `limit_req`) عشان الـ traffic الكبير مايوصلش للـ app أصلاً.", "Add limits at the edge too (Cloudflare, AWS WAF, Nginx `limit_req`) so floods never reach the app."],
      ),
      code('nginx', `
        limit_req_zone $binary_remote_addr zone=login:10m rate=10r/m;
        server {
          location = /api/login {
            limit_req zone=login burst=5 nodelay;
            limit_req_status 429;
            proxy_pass http://app;
          }
        }
      `),
      mistake(
        "رسالة 429 مختلفة لو الـ email موجود ولو مش موجود. ده user enumeration تاني. الـ limiter لازم يتصرف نفس الشكل في الحالتين.",
        "A different 429 message depending on whether the email exists. That is enumeration again. The limiter must behave identically in both cases.",
      ),
      best(
        "رجّع `429` مع `Retry-After`، وفي الـ frontend اعرض \"حاول بعد X ثانية\" واعمل exponential backoff في الـ retries الأوتوماتيك. وسجّل الـ 429s كـ metric عشان تكتشف الهجمات.",
        "Return `429` with `Retry-After`; in the frontend show \"try again in X seconds\" and use exponential backoff for automatic retries. Record 429s as a metric to detect attacks.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('عيب الـ fixed window الأساسي؟', 'The main weakness of a fixed window?'),
      options: [t('بطيء', 'It is slow'), t('بيسمح بضعف الـ limit على حدود الـ window', 'It allows double the limit across window boundaries'), t('محتاج Lua', 'It needs Lua'), t('مابيشتغلش مع Redis', 'It does not work with Redis')],
      answer: 1,
      explanation: t('requests في آخر ثانية من window وأول ثانية من اللي بعده.', 'Requests in the last second of one window and the first second of the next.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه قفل الحساب بعد 5 محاولات فكرة وحشة؟', 'Why is locking an account after 5 failures a bad idea?'),
      options: [
        t('لأنه بيستهلك Redis', 'It uses Redis'),
        t('أي حد يقدر يقفل حساب أي يوزر (lockout DoS) ومابيوقفش الـ stuffing', 'Anyone can lock out any user (lockout DoS), and it does not stop stuffing'),
        t('لأنه ضد NIST', 'It violates NIST'),
        t('مفيش مشكلة', 'There is no problem'),
      ],
      answer: 1,
      explanation: t('الأفضل backoff و CAPTCHA ومفاتيح متعددة.', 'Prefer backoff, CAPTCHA and multiple keys.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ status code الصح لما الـ limit يخلص؟', 'The correct status when a limit is exceeded?'),
      options: ['403', '429 + Retry-After', '503', '400'],
      answer: 1,
      explanation: t('RFC 6585 عرّف 429 Too Many Requests.', 'RFC 6585 defines 429 Too Many Requests.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Sliding window counter بـ Redis', 'A sliding window counter with Redis'),
      difficulty: 'advanced',
      requirements: [
        t('function `allow(key, limit, windowSec)` بترجع `{ allowed, remaining }`.', 'A function `allow(key, limit, windowSec)` returning `{ allowed, remaining }`.'),
        t('استخدم عداد للـ window الحالي واللي قبله واحسب weighted count.', 'Use counters for the current and previous windows and compute a weighted count.'),
      ],
      hints: [t('weight = الجزء اللي لسه باقي من الـ window القديم: `1 - elapsed/window`.', 'weight = remaining fraction of the previous window: `1 - elapsed/window`.')],
      solution: {
        lang: 'typescript',
        code: `export async function allow(key: string, limit: number, windowSec: number) {
  const now = Date.now() / 1000;
  const current = Math.floor(now / windowSec);
  const elapsed = (now % windowSec) / windowSec;
  const curKey = \`sw:\${key}:\${current}\`;
  const prevKey = \`sw:\${key}:\${current - 1}\`;

  const [prev, cur] = (await redis.mget(prevKey, curKey)).map((v) => Number(v ?? 0));
  const estimated = prev * (1 - elapsed) + cur;
  if (estimated >= limit) return { allowed: false, remaining: 0 };

  await redis.multi().incr(curKey).expire(curKey, windowSec * 2).exec();
  return { allowed: true, remaining: Math.max(0, Math.floor(limit - estimated - 1)) };
}`,
      },
      explanation: t('بيقضي على مشكلة الـ boundary burst بتكلفة مفتاحين بس لكل يوزر. فيه race صغير بين القراية والـ INCR؛ لو محتاج دقة كاملة حوله لـ Lua.', 'It removes the boundary burst problem at the cost of two keys per user. There is a small race between read and INCR; move it into Lua for full accuracy.'),
    },
  ],
  interview: [
    {
      q: t('صمم rate limiting لـ public API فيها free و paid plans.', 'Design rate limiting for a public API with free and paid plans.'),
      a: t(
        "طبقات: (1) Edge (CDN/WAF) limit بالـ IP ضد الـ floods. (2) API gateway أو middleware بـ token bucket في Redis، الـ key = API key أو user id، والـ capacity والـ rate من الـ plan. (3) limits خاصة للـ endpoints التقيلة (cost-based: export = 10 tokens). (4) Headers: `RateLimit-*` و `Retry-After`. (5) Metrics و alerts. (6) Fail-open أو fail-closed لو Redis وقع — قرار بيزنس؛ غالباً fail-open مع local fallback limiter.",
        "Layers: (1) Edge (CDN/WAF) per-IP limits against floods. (2) A gateway or middleware token bucket in Redis keyed by API key or user id, with capacity and rate from the plan. (3) Special limits for heavy endpoints (cost-based: export = 10 tokens). (4) `RateLimit-*` and `Retry-After` headers. (5) Metrics and alerts. (6) Fail-open or fail-closed if Redis is down — a business decision; usually fail-open with a local fallback limiter.",
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('إزاي تحمي الـ login من credential stuffing؟', 'How do you protect login from credential stuffing?'),
      a: t(
        "الـ per-account limit لوحده مش كفاية لأن كل حساب بيتجرب مرة. محتاج: per-IP limits، مراقبة الـ global failure rate، CAPTCHA تكيفية، فحص الـ passwords ضد قوائم متسربة، MFA، device fingerprinting/bot detection، وإشعار اليوزر بـ login من جهاز جديد.",
        "Per-account limits alone fail because each account is tried once. You need per-IP limits, monitoring of the global failure rate, adaptive CAPTCHA, checking passwords against breach lists, MFA, device fingerprinting/bot detection, and notifying users of new-device logins.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['security-password-hashing', 'security-owasp-top10', 'security-authn-vs-authz', 'scalability', 'caching-messaging', 'laravel'],
  realWorld: [
    t('GitHub API: 5000 request في الساعة للـ authenticated، وبيرجع `x-ratelimit-remaining` في كل response.', 'The GitHub API: 5000 requests/hour when authenticated, returning `x-ratelimit-remaining` on every response.'),
    t('Stripe بيستخدم token buckets متعددة بما فيها concurrency limiter على الـ requests الشغالة في نفس الوقت.', 'Stripe uses multiple token buckets including a concurrency limiter on in-flight requests.'),
  ],
};
export default lesson;
