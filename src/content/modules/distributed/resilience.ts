import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'distributed-resilience',
  title: t('الـ Resilience: Timeouts و Retries و Circuit Breakers و Bulkheads', 'Resilience: Timeouts, Retries, Circuit Breakers and Bulkheads'),
  summary: t(
    'إزاي تمنع service بطيئة إنها توقع النظام كله: timeouts و deadline propagation، retries بـ exponential backoff و jitter و retry budgets، الـ circuit breaker (closed/open/half-open) بالكود، الـ bulkheads، والـ fallbacks و graceful degradation.',
    'How to stop one slow service from taking down the whole system: timeouts and deadline propagation, retries with exponential backoff, jitter and retry budgets, the circuit breaker (closed/open/half-open) in code, bulkheads, and fallbacks with graceful degradation.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('الـ Services الموزعة', 'Distributed Services'),
  prerequisites: ['distributed-service-discovery'],
  objectives: [
    t('تشرح إزاي الـ cascading failures بتحصل', 'Explain how cascading failures happen'),
    t('تحط timeouts صح وتمرر الـ deadline بين الـ services', 'Set correct timeouts and propagate deadlines across services'),
    t('تعمل retries آمنة من غير retry storms', 'Retry safely without retry storms'),
    t('تكتب circuit breaker وتشرح حالاته', 'Implement a circuit breaker and explain its states'),
    t('تطبق bulkheads و fallbacks', 'Apply bulkheads and fallbacks'),
  ],
  sections: [
    sec('cascade', t('إزاي الـ Cascading Failure بيحصل', 'How cascading failures happen'), [
      p(
        "زي ما شفنا في [[distributed-fundamentals]]، الـ partial failure هو الطبيعي. السيناريو الكلاسيكي: الـ recommendations-service بقت بطيئة (10 ثواني بدل 50ms). الـ product-page بتناديها من غير timeout، فكل request ماسك thread/connection 10 ثواني. في ثواني الـ connection pool بيخلص، والـ product-page نفسها بطلت ترد — حتى للـ requests اللي مالهاش دعوة بالـ recommendations. الـ gateway يبدأ يعمل retries فيزود الحمل... والنظام كله يقع بسبب feature ثانوية. **البطء أخطر من الوقوع**: الـ service الواقعة بترد بـ error فوراً، البطيئة بتمسك الموارد.",
        "As seen in [[distributed-fundamentals]], partial failure is normal. The classic scenario: recommendations-service turns slow (10 s instead of 50 ms). product-page calls it without a timeout, so each request holds a thread/connection for 10 s. Within seconds the connection pool is exhausted and product-page stops answering — even requests unrelated to recommendations. The gateway starts retrying, adding load... and the whole system falls over because of a secondary feature. **Slow is worse than down**: a dead service errors immediately; a slow one holds resources.",
      ),
      diagram(`
        flowchart LR
          U["Users"] --> GW["Gateway: retries x3"]
          GW --> PP["product-page: pool 50 exhausted"]
          PP -->|"no timeout, 10s each"| REC["recommendations: slow"]
          PP --> INV["inventory: healthy but unreachable"]
          style REC fill:#f99
          style PP fill:#fc9
      `),
      table(
        [t('النمط', 'Pattern'), t('بيحمي من', 'Protects against'), t('الفكرة', 'Idea')],
        ['Timeout', t('مسك الموارد للأبد', 'Holding resources forever'), t('استنى لحد معين بس', 'Wait only so long')],
        ['Retry', t('أخطاء مؤقتة (transient)', 'Transient errors'), t('جرب تاني بعد شوية', 'Try again after a while')],
        ['Circuit breaker', t('ضرب service عيانة', 'Hammering a sick service'), t('بطّل تنادي فترة، افشل فوراً', 'Stop calling for a while, fail fast')],
        ['Bulkhead', t('dependency واحدة تاكل كل الموارد', 'One dependency eating all resources'), t('pool منفصل لكل dependency', 'A separate pool per dependency')],
        ['Fallback', t('تجربة مستخدم مكسورة', 'A broken user experience'), t('رد بديل معقول', 'A sensible substitute response')],
        ['Load shedding', t('Overload', 'Overload'), t('ارفض بدري بدل ما تبطأ للكل', 'Reject early instead of slowing for all')],
      ),
    ]),
    sec('timeouts', t('الـ Timeouts والـ Deadlines', 'Timeouts and deadlines'), [
      p(
        "**كل** call عبر الشبكة لازم يكون ليه timeout — الـ defaults غالباً لا نهائية أو دقايق. حدد الـ timeout من الـ **p99 بتاع الـ dependency** + هامش، مش رقم عشوائي. والأهم: الـ **deadline propagation** — لو الـ client هيستنى 2 ثانية بس، مالوش لازمة الـ service التالتة في السلسلة تشتغل 5 ثواني. ابعت الوقت المتبقي في header وكل hop يطرح اللي استهلكه.",
        "**Every** network call needs a timeout — defaults are often infinite or minutes. Derive it from the **dependency’s p99** plus margin, not a random number. More importantly, **deadline propagation**: if the client waits only 2 s, the third service in the chain should not work for 5 s. Send the remaining time in a header and each hop subtracts what it spent.",
      ),
      code('typescript', `
        const DEFAULT_BUDGET_MS = 2000;

        app.use((req, res, next) => {
          const incoming = Number(req.header('x-deadline-ms'));         // absolute epoch ms
          req.deadline = Number.isFinite(incoming) ? incoming : Date.now() + DEFAULT_BUDGET_MS;
          next();
        });

        async function callWithDeadline(req: any, url: string, maxMs: number) {
          const remaining = req.deadline - Date.now() - 50;              // keep 50ms to build our response
          if (remaining <= 0) throw new Error('deadline exceeded');      // do not even start
          const timeout = Math.min(maxMs, remaining);
          return fetch(url, {
            headers: { 'x-deadline-ms': String(req.deadline) },
            signal: AbortSignal.timeout(timeout),
          });
        }
      `, {
        notes: [
          [4, 'gRPC بيعمل ده built-in (`grpc-timeout`). في HTTP بنعمله بـ header.', 'gRPC does this natively (`grpc-timeout`). Over HTTP we use a header.'],
          [11, 'لو الوقت خلص مانبعتش أصلاً — بنوفر شغل على الـ downstream.', 'If time is up we do not send at all — saving downstream work.'],
          [12, 'الـ timeout = الأصغر بين حد الـ dependency والوقت المتبقي.', 'Timeout = the smaller of the dependency limit and remaining time.'],
        ],
      }),
      tip(
        "الـ absolute deadline بيفترض إن الساعات متزامنة تقريباً (NTP). لو مش ضامن، ابعت **المدة المتبقية** بدل الوقت المطلق (زي ما gRPC بيعمل).",
        "An absolute deadline assumes roughly synchronised clocks (NTP). If unsure, send the **remaining duration** instead of an absolute time (as gRPC does).",
      ),
    ]),
    sec('retries', t('الـ Retries الآمنة', 'Safe retries'), [
      ul(
        ["**اعمل retry بس للأخطاء المؤقتة**: timeouts، connection reset، 502/503/504، 429 (مع `Retry-After`). **مش** 400/401/404/422.", "**Retry only transient errors**: timeouts, connection resets, 502/503/504, 429 (honouring `Retry-After`). **Not** 400/401/404/422."],
        ["**بس للـ operations الـ idempotent** أو اللي معاها idempotency key — شوف [[scalability-idempotency]].", "**Only idempotent operations** or those carrying an idempotency key — see [[scalability-idempotency]]."],
        ["**Exponential backoff + jitter**: من غير jitter، 1000 client فشلوا مع بعض هيعملوا retry مع بعض بالظبط (thundering herd).", "**Exponential backoff + jitter**: without jitter, 1000 clients that failed together retry together exactly (thundering herd)."],
        ["**Retry في طبقة واحدة بس**: لو 3 طبقات كل واحدة بتعمل 3 retries، الـ service الأخيرة بتشوف `3³ = 27×` الحمل.", "**Retry at one layer only**: if three layers each retry 3 times, the last service sees `3³ = 27×` the load."],
        ["**Retry budget**: الـ retries ماتعديش 10% من الـ requests — لو عدت يبقى الـ dependency عيانة فعلاً والـ retry هيزود الطين بلة.", "**Retry budget**: retries must not exceed 10% of requests — beyond that the dependency is truly sick and retries make it worse."],
      ),
      code('typescript', `
        async function retry<T>(fn: () => Promise<T>, opts = { attempts: 3, baseMs: 100, capMs: 2000 }): Promise<T> {
          let lastErr: unknown;
          for (let i = 0; i < opts.attempts; i++) {
            try {
              return await fn();
            } catch (err: any) {
              lastErr = err;
              if (!isTransient(err) || i === opts.attempts - 1) break;
              const exp = Math.min(opts.capMs, opts.baseMs * 2 ** i);
              await sleep(Math.random() * exp);                          // "full jitter"
            }
          }
          throw lastErr;
        }

        const isTransient = (e: any) =>
          e.name === 'TimeoutError' || e.code === 'ECONNRESET' || [429, 502, 503, 504].includes(e.status);
        const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
      `, {
        notes: [
          [10, '**Full jitter** (من AWS Architecture Blog): وقت عشوائي بين 0 والـ exponential — أحسن توزيع للحمل.', '**Full jitter** (from the AWS Architecture Blog): a random wait between 0 and the exponential value — best load spreading.'],
          [17, 'الـ 4xx (غير 429) غلط من العميل؛ الـ retry مش هيغير النتيجة.', '4xx (except 429) is a client error; retrying will not change the outcome.'],
        ],
      }),
    ]),
    sec('circuit-breaker', t('الـ Circuit Breaker', 'The circuit breaker'), [
      p(
        "زي السكينة الكهربا في البيت: لو حصل ماس، بتفصل عشان ماتولعش البيت، وبعد ما تصلح ترفعها. الـ **circuit breaker** بيراقب الـ calls لـ dependency، ولو نسبة الفشل عدت حد معين **بيفتح**: كل الـ calls تفشل فوراً من غير ما تتبعت (fail fast) — كده بتحمي نفسك من الانتظار، وبتدي الـ dependency فرصة تتنفس. بعد فترة بيدخل **half-open** ويسمح بكام call تجريبي: لو نجحوا يقفل، لو فشلوا يفتح تاني.",
        "Like the circuit breaker in your home’s fuse box: on a short circuit it trips so the house does not burn, and you reset it after the fix. A software **circuit breaker** monitors calls to a dependency, and when the failure rate exceeds a threshold it **opens**: every call fails immediately without being sent (fail fast) — protecting you from waiting and giving the dependency room to recover. After a cool-down it goes **half-open** and lets a few trial calls through: success closes it, failure reopens it.",
      ),
      diagram(`
        stateDiagram-v2
          [*] --> Closed
          Closed --> Open: failure rate >= 50% over last 20 calls
          Open --> HalfOpen: after 30s cool-down
          HalfOpen --> Closed: trial calls succeed
          HalfOpen --> Open: a trial call fails
      `),
      code('typescript', `
        type State = 'closed' | 'open' | 'half-open';

        class CircuitBreaker {
          private state: State = 'closed';
          private results: boolean[] = [];                 // sliding window of outcomes
          private openedAt = 0;
          private trialInFlight = false;

          constructor(private opts = { window: 20, minCalls: 10, failureRate: 0.5, coolDownMs: 30_000 }) {}

          async exec<T>(fn: () => Promise<T>, fallback?: () => T): Promise<T> {
            if (this.state === 'open') {
              if (Date.now() - this.openedAt < this.opts.coolDownMs) return this.reject(fallback);
              this.state = 'half-open';
            }
            if (this.state === 'half-open') {
              if (this.trialInFlight) return this.reject(fallback);    // allow one probe at a time
              this.trialInFlight = true;
            }
            try {
              const value = await fn();
              this.record(true);
              return value;
            } catch (err) {
              this.record(false);
              if (fallback) return fallback();
              throw err;
            } finally {
              this.trialInFlight = false;
            }
          }

          private record(ok: boolean) {
            if (this.state === 'half-open') {
              ok ? this.reset() : this.trip();
              return;
            }
            this.results.push(ok);
            if (this.results.length > this.opts.window) this.results.shift();
            const failures = this.results.filter(r => !r).length;
            if (this.results.length >= this.opts.minCalls && failures / this.results.length >= this.opts.failureRate) this.trip();
          }

          private trip() { this.state = 'open'; this.openedAt = Date.now(); this.results = []; }
          private reset() { this.state = 'closed'; this.results = []; }
          private reject<T>(fallback?: () => T): T {
            if (fallback) return fallback();
            throw Object.assign(new Error('circuit open'), { code: 'CIRCUIT_OPEN' });
          }
        }

        const recsBreaker = new CircuitBreaker();
        const recs = await recsBreaker.exec(
          () => retry(() => callWithDeadline(req, 'http://recommendations/api/for/42', 300).then(r => r.json())),
          () => popularProductsFromCache(),                          // fallback
        );
      `, {
        title: t('Circuit breaker بـ sliding window', 'A circuit breaker with a sliding window'),
        notes: [
          [9, '`minCalls`: ماتفتحش بسبب فشل 1 من 2 calls — محتاج عينة كفاية.', '`minCalls`: do not trip on 1 failure in 2 calls — you need a big enough sample.'],
          [13, 'في الـ open: فشل فوري بـ fallback — من غير network call خالص.', 'While open: fail immediately with the fallback — no network call at all.'],
          [17, 'في الـ half-open بنسمح بـ probe واحد بس عشان مانغرقش service لسه بتقوم.', 'In half-open we allow a single probe so we do not flood a recovering service.'],
          ['52-56', 'الترتيب المهم: الـ breaker بره والـ retry جوه، والـ timeout جوه الاتنين. كده الـ retries الفاشلة بتتحسب في الـ breaker.', 'Order matters: breaker outside, retry inside, timeout innermost. Failed retries then count towards the breaker.'],
        ],
      }),
      tip(
        "في الإنتاج ماتكتبهاش بنفسك: Node فيها **opossum** و **cockatiel**، Java فيها **Resilience4j**، .NET فيها **Polly**، وفي الـ service mesh (Istio/Envoy) فيه outlier detection و circuit breaking من غير كود.",
        "In production do not hand-roll it: Node has **opossum** and **cockatiel**, Java has **Resilience4j**, .NET has **Polly**, and service meshes (Istio/Envoy) provide outlier detection and circuit breaking with no code.",
      ),
    ]),
    sec('bulkheads', t('الـ Bulkheads والـ Fallbacks', 'Bulkheads and fallbacks'), [
      p(
        "الـ **bulkhead** جاي من السفن: السفينة متقسمة compartments، لو واحد اتخرم المية ماتغرقش السفينة كلها. في الكود: حدد **عدد محدود من الـ concurrent calls** لكل dependency. لو الـ recommendations بطيئة، هتاكل الـ 10 slots بتوعها بس، والـ inventory هيفضل عنده slots.",
        "The **bulkhead** comes from ships: the hull is split into compartments so one breach does not sink the ship. In code: cap **concurrent calls** per dependency. If recommendations turn slow they exhaust only their own 10 slots, and inventory keeps its own.",
      ),
      code('typescript', `
        import pLimit from 'p-limit';

        const bulkheads = {
          recommendations: pLimit(10),
          inventory: pLimit(50),
        };

        async function guarded<T>(name: keyof typeof bulkheads, fn: () => Promise<T>, fallback: () => T) {
          const limit = bulkheads[name];
          if (limit.activeCount + limit.pendingCount >= 20) return fallback();   // queue full: shed
          return limit(fn);
        }
      `, {
        notes: [[10, 'لو الطابور مليان، ماتستناش — ارجع fallback فوراً (load shedding).', 'If the queue is full, do not wait — return the fallback immediately (load shedding).']],
      }),
      ul(
        ["**Fallback من cache**: آخر قيمة معروفة (أسعار، recommendations عامة).", "**Cached fallback**: the last known value (prices, generic recommendations)."],
        ["**Default معقول**: وقت توصيل تقديري \"30–45 دقيقة\" بدل الحساب الدقيق.", "**Sensible default**: an estimated \"30–45 minutes\" delivery time instead of the precise calculation."],
        ["**تشيل الـ feature**: تخفي قسم \"ناس اشترت كمان\" بدل ما الصفحة تقع.", "**Drop the feature**: hide \"customers also bought\" instead of failing the page."],
        ["**Fail closed للحاجات الحساسة**: لو الـ fraud check واقع، مش هتوافق على الدفعة — ترجع error أو تحطها في review.", "**Fail closed for critical checks**: if fraud checking is down, do not approve the payment — error out or queue it for review."],
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "Timeout الـ client أقصر من timeout الـ server: الـ client يفشل ويعمل retry، والـ server لسه شغال على الأول → الشغل يتعمل مرتين والحمل يتضاعف. الـ timeouts لازم تقل كل ما تدخل جوه السلسلة.",
        "A client timeout shorter than the server’s: the client gives up and retries while the server still works on the first → work done twice, load doubled. Timeouts must shrink as you go deeper in the chain.",
      ),
      mistake(
        "Circuit breaker واحد لكل الـ dependencies أو لكل الـ endpoints مع بعض: endpoint واحد بطيء يفتح الـ breaker على الكل. خليه لكل dependency (وأحياناً لكل endpoint مهم).",
        "One circuit breaker for all dependencies or endpoints: one slow endpoint trips it for everything. Use one per dependency (and sometimes per important endpoint).",
      ),
      best(
        "اختبر الـ resilience فعلاً: **chaos engineering** (Chaos Monkey، Toxiproxy، fault injection في Istio) — حقن latency و errors في staging وشوف هل الـ fallbacks شغالة. وراقب حالة الـ breakers كـ metric و alert.",
        "Actually test resilience: **chaos engineering** (Chaos Monkey, Toxiproxy, Istio fault injection) — inject latency and errors in staging and verify the fallbacks work. Expose breaker state as a metric with alerts.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه الـ service البطيئة أخطر من الواقعة؟', 'Why is a slow service more dangerous than a dead one?'),
      options: [t('مش أخطر', 'It is not'), t('بتمسك threads و connections عند المنادين لحد ما الـ pools تخلص', 'It holds callers’ threads and connections until pools run out'), t('بتمسح داتا', 'It deletes data'), t('بتغير الـ DNS', 'It changes DNS')],
      answer: 1,
      explanation: t('الواقعة بترد بـ error فوراً؛ البطيئة بتستهلك موارد المنادين.', 'A dead one errors at once; a slow one consumes callers’ resources.'),
      difficulty: 'intermediate',
    },
    {
      q: t('3 طبقات كل واحدة بتعمل 3 محاولات. الـ backend الأخير ممكن يشوف كام ضعف؟', 'Three layers each make 3 attempts. How much load can the last backend see?'),
      options: ['3×', '9×', '27×', '6×'],
      answer: 2,
      explanation: t('3 × 3 × 3 = 27 — عشان كده retry في طبقة واحدة.', '3 × 3 × 3 = 27 — hence retry at a single layer.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ circuit breaker في حالة open بيعمل إيه؟', 'What does an open circuit breaker do?'),
      options: [t('يعمل retry أكتر', 'Retries more'), t('يرفض الـ calls فوراً (أو fallback) من غير ما يبعتها', 'Rejects calls immediately (or falls back) without sending them'), t('يبعت لـ instance تانية', 'Sends to another instance'), t('يزود الـ timeout', 'Raises the timeout')],
      answer: 1,
      explanation: t('Fail fast لحد ما الـ cool-down يخلص ويجرب half-open.', 'Fail fast until the cool-down ends and it tries half-open.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه الـ jitter مهم في الـ backoff؟', 'Why does backoff need jitter?'),
      options: [t('أمان', 'Security'), t('يمنع الـ clients إنهم يعملوا retry في نفس اللحظة', 'It stops clients retrying at the same instant'), t('بيقلل الـ timeout', 'It lowers timeouts'), t('مش مهم', 'It does not')],
      answer: 1,
      explanation: t('من غيره الـ retries بتيجي موجات متزامنة (thundering herd).', 'Without it retries arrive in synchronised waves (thundering herd).'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Retry budget', 'A retry budget'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب class `RetryBudget` بيسمح بالـ retries طالما مايعدوش 10% من الـ requests في آخر 10 ثواني', 'Write a `RetryBudget` class permitting retries only while they stay under 10% of requests in the last 10 s'),
        t('ادمجه مع function الـ `retry`', 'Integrate it with the `retry` function'),
      ],
      solution: {
        lang: 'typescript',
        code: `class RetryBudget {
  private requests: number[] = [];
  private retries: number[] = [];
  constructor(private ratio = 0.1, private windowMs = 10_000, private minPerSec = 10) {}

  private prune(now: number) {
    const cut = now - this.windowMs;
    this.requests = this.requests.filter(t => t > cut);
    this.retries = this.retries.filter(t => t > cut);
  }
  onRequest() { this.requests.push(Date.now()); }
  canRetry(): boolean {
    const now = Date.now();
    this.prune(now);
    const allowance = this.requests.length * this.ratio + this.minPerSec * (this.windowMs / 1000) * this.ratio;
    if (this.retries.length >= allowance) return false;
    this.retries.push(now);
    return true;
  }
}

// inside retry(): call budget.onRequest() on the first attempt,
// and before sleeping: if (!budget.canRetry()) break;`,
      },
      explanation: t('زي Finagle و Envoy: الـ retries نسبة من الـ traffic الطبيعي + حد أدنى صغير، فوقت الـ outage الحمل الزيادة محدود بـ 10%.', 'Like Finagle and Envoy: retries are a share of normal traffic plus a small floor, so during an outage extra load is capped at 10%.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ circuit breaker وإمتى تستخدمه مع الـ retries.', 'Explain the circuit breaker and how it combines with retries.'),
      a: t("الـ breaker بيتابع نسبة الفشل لـ dependency في sliding window؛ لو عدت الحد يفتح ويفشّل الـ calls فوراً (أو fallback) لفترة، وبعدها half-open يسمح بـ probes. الـ retries بتحل الأخطاء المؤقتة، والـ breaker بيمنع الـ retries إنها تضرب service عيانة فعلاً. الترتيب: breaker بره، retry بـ backoff + jitter جوه، timeout لكل محاولة. والـ retry يبقى للـ idempotent operations بس.", "A breaker tracks a dependency’s failure rate over a sliding window; past the threshold it opens and fails calls immediately (or falls back) for a period, then half-opens to allow probes. Retries fix transient errors; the breaker stops retries hammering a truly sick service. Order: breaker outside, retry with backoff + jitter inside, a timeout per attempt. Retry only idempotent operations."),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('الـ recommendations-service وقعت والموقع كله وقع معاها. صمم الحل.', 'The recommendations service failed and took the whole site down. Design the fix.'),
      a: t("الأسباب: مفيش timeout، shared pool، retries في كل طبقة. الحل: timeout 300ms مشتق من الـ p99، deadline propagation، bulkhead (pool منفصل 10 slots)، circuit breaker per dependency مع fallback (popular products من cache)، retry في طبقة واحدة بـ budget، والصفحة تتعامل مع غياب القسم. بعدين chaos test بـ latency injection و dashboards لحالة الـ breakers.", "Causes: no timeout, a shared pool, retries at every layer. Fix: a 300 ms timeout derived from p99, deadline propagation, a bulkhead (a separate 10-slot pool), a per-dependency circuit breaker with a fallback (popular products from cache), retries at one layer with a budget, and a page that tolerates the missing section. Then chaos-test with latency injection and dashboard breaker states."),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['distributed-fundamentals', 'distributed-service-discovery', 'distributed-transactions', 'scalability-idempotency', 'scalability-service-communication'],
  realWorld: [
    t('Netflix Hystrix نشر الـ circuit breaker والـ bulkhead في الصناعة (دلوقتي في maintenance وبديله Resilience4j).', 'Netflix Hystrix popularised circuit breakers and bulkheads (now in maintenance; Resilience4j succeeded it).'),
    t('AWS SDKs بتستخدم exponential backoff مع jitter و retry quotas افتراضياً.', 'AWS SDKs use exponential backoff with jitter and retry quotas by default.'),
    t('Google SRE book بيوصي بـ retry budget وبـ deadline propagation في كل الـ RPCs.', 'The Google SRE book recommends retry budgets and deadline propagation on every RPC.'),
  ],
};

export default lesson;
