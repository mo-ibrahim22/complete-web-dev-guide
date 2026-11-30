import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-caching-fundamentals',
  title: t('أساسيات الـ Caching: ليه وفين وإمتى', 'Caching Fundamentals: Why, Where and When'),
  summary: t(
    'الـ cache يعني إيه، ليه بيفرق كده في الـ latency والتكلفة، طبقات الـ cache من الـ browser لحد الـ database، الـ hit ratio والـ TTL والـ eviction، وإمتى الـ cache بيبقى فكرة وحشة.',
    'What a cache is, why it changes latency and cost so dramatically, the cache layers from browser to database, hit ratio, TTL and eviction, and when caching is a bad idea.',
  ),
  difficulty: 'beginner',
  minutes: 16,
  group: t('الـ Caching', 'Caching'),
  prerequisites: ['scalability'],
  objectives: [
    t('تعرّف الـ cache وتشرح ليه بيقلل الـ latency والحمل', 'Define a cache and explain why it reduces latency and load'),
    t('ترسم طبقات الـ cache في web app حقيقي وتعرف كل طبقة بتخزن إيه', 'Map the cache layers of a real web app and what each stores'),
    t('تحسب الـ hit ratio وأثره على متوسط الـ latency', 'Compute hit ratio and its effect on average latency'),
    t('تفهم الـ TTL وسياسات الـ eviction (LRU و LFU)', 'Understand TTL and eviction policies (LRU and LFU)'),
    t('تقرر إمتى تـ cache وإمتى لأ', 'Decide when to cache and when not to'),
  ],
  sections: [
    sec('what', t('يعني إيه cache؟', 'What is a cache?'), [
      p(
        "بص، الـ **cache** هو نسخة من بيانات متخزنة في مكان **أسرع** أو **أقرب** من المصدر الأصلي (الـ source of truth)، عشان المرة الجاية اللي حد يطلبها ماتروحش للمصدر البطيء. زي الكاشير في محل الفول اللي حافظ أسعار الأطباق المشهورة في دماغه بدل ما يفتح الدفتر كل مرة — الدفتر هو الـ database، ودماغه هي الـ cache.",
        "A **cache** is a copy of data stored somewhere **faster** or **closer** than the original source of truth, so the next request does not have to go to the slow source. Think of a cashier who memorises the prices of popular dishes instead of opening the ledger every time — the ledger is the database, the cashier’s memory is the cache.",
      ),
      p(
        "الفكرة كلها مبنية على حاجتين: (1) **فرق السرعة** بين طبقات التخزين ضخم، و(2) **الـ locality** — الناس بتطلب نفس البيانات تاني وتالت (الـ homepage، المنتجات الـ trending، الـ profile بتاعك). لو كل request بيطلب حاجة مختلفة تماماً، الـ cache مش هيفيد.",
        "The whole idea rests on two facts: (1) the **speed gap** between storage tiers is enormous, and (2) **locality** — people request the same data again and again (the homepage, trending products, their own profile). If every request asked for something completely different, a cache would not help.",
      ),
      table(
        [t('المصدر', 'Source'), t('الـ latency التقريبي', 'Approx. latency'), t('مقارنة بشرية', 'Human-scale analogy')],
        [t('الـ RAM في نفس الـ process', 'RAM in the same process'), '~100 ns', t('ثانية', '1 second')],
        [t('Redis في نفس الـ data center', 'Redis in the same data center'), '~0.2–0.5 ms', t('نص ساعة تقريباً', 'about half an hour')],
        [t('Query بسيطة على PostgreSQL بـ index', 'Simple indexed PostgreSQL query'), '~1–5 ms', t('يوم أو اتنين', 'a day or two')],
        [t('Query تقيلة بـ joins و aggregation', 'Heavy query with joins and aggregation'), '~50–500 ms', t('شهور', 'months')],
        [t('API خارجي في قارة تانية', 'External API on another continent'), '~150–300 ms', t('شهور', 'months')],
      ),
      info(
        "الأرقام دي تقريبية وبتختلف حسب الـ hardware، بس الـ **نسب** بينهم هي المهمة: الـ cache في الـ memory أسرع من الـ query التقيلة بـ 100 لـ 1000 مرة.",
        "These numbers are approximate and depend on hardware, but the **ratios** are what matter: an in-memory cache is 100 to 1000 times faster than a heavy query.",
      ),
    ]),
    sec('why', t('ليه نعمل caching؟', 'Why cache?'), [
      ul(
        ["**Latency أقل**: الـ user بيستنى أقل، والـ p99 بيتحسن لأن أبطأ الـ queries بقت بتترد من الـ memory.", "**Lower latency**: users wait less, and p99 improves because the slowest queries are now served from memory."],
        ["**حمل أقل على الـ database**: لو الـ hit ratio 95%، الـ DB بتشوف 5% بس من الـ reads. ده غالباً أرخص من أي read replica.", "**Less database load**: at a 95% hit ratio the DB sees only 5% of reads. This is often cheaper than any read replica."],
        ["**تكلفة أقل**: أقل compute، أقل calls لـ APIs مدفوعة (زي خدمات الـ geocoding أو أسعار العملات).", "**Lower cost**: less compute and fewer calls to paid APIs (geocoding, currency rates and so on)."],
        ["**Resilience**: لو المصدر وقع مؤقتاً، ممكن تخدم بيانات قديمة شوية (stale) بدل error.", "**Resilience**: if the source is briefly down you can serve slightly stale data instead of an error."],
      ),
      p(
        "بس خلي بالك: الـ cache **بيبيع consistency عشان يشتري سرعة**. أول ما تعمل نسخة من البيانات، عندك احتمال إن النسخة تبقى قديمة. كل الدروس الجاية في الـ group ده هي في الحقيقة إجابات على سؤال واحد: إزاي نخلي النسخة دي صح بما فيه الكفاية؟",
        "But note: a cache **sells consistency to buy speed**. The moment you copy data, the copy can become stale. Every lesson in this group is really an answer to one question: how do we keep that copy correct enough?",
      ),
    ]),
    sec('layers', t('طبقات الـ cache في web app', 'Cache layers in a web app'), [
      p(
        "الـ request الواحد ممكن يعدي على 5 أو 6 caches قبل ما يوصل للـ database. كل طبقة أقرب للـ user = أسرع، بس أصعب في الـ invalidation وأقل تحكم.",
        "A single request may pass through five or six caches before reaching the database. Each layer closer to the user is faster but harder to invalidate and less under your control.",
      ),
      diagram(t(`
        flowchart LR
          U["المستخدم"] --> B["Browser cache"]
          B --> CDN["CDN edge"]
          CDN --> RP["Reverse proxy - Nginx/Varnish"]
          RP --> APP["App: in-process cache"]
          APP --> R["Redis/Memcached - مشترك"]
          R --> DB["Database + buffer pool"]
      `, `
        flowchart LR
          U["User"] --> B["Browser cache"]
          B --> CDN["CDN edge"]
          CDN --> RP["Reverse proxy - Nginx/Varnish"]
          RP --> APP["App: in-process cache"]
          APP --> R["Redis/Memcached - shared"]
          R --> DB["Database + buffer pool"]
      `), t('كل سهم ممكن يقف عنده الـ request لو لقى hit.', 'A request can stop at any arrow if it finds a hit.')),
      table(
        [t('الطبقة', 'Layer'), t('بتخزن إيه', 'Stores'), t('مين بيتحكم', 'Controlled by'), t('الـ invalidation', 'Invalidation')],
        [t('Browser', 'Browser'), t('JS/CSS/images، API responses بـ Cache-Control', 'JS/CSS/images, API responses with Cache-Control'), t('الـ headers اللي بتبعتها', 'The headers you send'), t('صعبة جداً — استخدم fingerprinted URLs', 'Very hard — use fingerprinted URLs')],
        ['CDN', t('Static assets، صفحات public', 'Static assets, public pages'), t('الـ headers + config الـ CDN', 'Headers + CDN config'), t('Purge API (ثواني)', 'Purge API (seconds)')],
        [t('Reverse proxy', 'Reverse proxy'), t('Responses كاملة', 'Whole responses'), t('أنت', 'You'), t('Purge/ban أو TTL', 'Purge/ban or TTL')],
        [t('In-process', 'In-process'), t('Config، lookups صغيرة', 'Config, small lookups'), t('أنت', 'You'), t('صعبة مع أكتر من instance', 'Hard with many instances')],
        ['Redis', t('Objects، query results، sessions', 'Objects, query results, sessions'), t('أنت', 'You'), t('`DEL` مباشر', 'Direct `DEL`')],
        [t('DB buffer pool', 'DB buffer pool'), t('Pages من الـ disk', 'Disk pages'), t('الـ DB نفسها', 'The DB itself'), t('أوتوماتيك', 'Automatic')],
      ),
      tip(
        "الـ **in-process cache** (زي `Map` في Node أو `lru-cache`) أسرع حاجة، بس لو عندك 10 instances يبقى عندك 10 نسخ مختلفة ممكن تختلف عن بعض. استخدمه للحاجات اللي نادراً ما بتتغير (feature flags بـ TTL قصير، قوائم الدول) — والباقي في Redis المشترك.",
        "An **in-process cache** (a `Map` in Node or `lru-cache`) is the fastest, but with 10 instances you have 10 copies that can disagree. Use it for rarely changing data (feature flags with a short TTL, country lists) and keep the rest in shared Redis.",
      ),
    ]),
    sec('hit-ratio', t('الـ Hit ratio والـ latency المتوسط', 'Hit ratio and average latency'), [
      p(
        "الـ **hit ratio** = عدد الـ hits ÷ إجمالي الطلبات. ده أهم رقم تراقبه في أي cache. ومتوسط الـ latency بيتحسب كده:",
        "**Hit ratio** = hits ÷ total lookups. It is the single most important cache metric. Average latency is:",
      ),
      code('text', `
        avg = hit_ratio * cache_latency + (1 - hit_ratio) * (cache_latency + source_latency)

        Example: cache = 0.5 ms, DB query = 40 ms
          hit 50%  -> 0.5 + 0.5 * 40 = 20.5 ms
          hit 90%  -> 0.5 + 0.1 * 40 =  4.5 ms
          hit 99%  -> 0.5 + 0.01 * 40 = 0.9 ms
      `, {
        notes: [
          [1, 'الـ miss بيدفع تمن الـ cache lookup والمصدر الاتنين.', 'A miss pays for the cache lookup and the source.'],
          ['4-6', 'لاحظ: من 90% لـ 99% الـ latency قلت 5 مرات. آخر كام في المية هما اللي بيفرقوا.', 'Note: going from 90% to 99% cuts latency five-fold. The last few percent matter most.'],
        ],
      }),
      p(
        "وكمان الحمل على الـ DB: لو عندك 10,000 read/s و hit ratio 99%، الـ DB بتشوف 100 بس. لو نزل لـ 90% فجأة (مثلاً بعد deploy غيّر شكل الـ keys)، الـ DB هتشوف 1,000 — **عشر أضعاف** — وده سيناريو كلاسيكي لوقوع الـ DB بعد deploy.",
        "And DB load: with 10,000 reads/s and 99% hits, the DB sees just 100. If it suddenly drops to 90% (for example a deploy changed the key format), the DB sees 1,000 — **ten times more** — a classic way to take a database down right after a deploy.",
      ),
      warn(
        "ماتعملش deploy بيغير شكل كل الـ cache keys مرة واحدة في وقت الذروة. ده بيعمل **cold cache** والـ DB بتاخد كل الحمل فجأة. اعمل warm-up أو غيّر الـ keys تدريجياً.",
        "Do not deploy a change to every cache key format at peak time. It creates a **cold cache** and the DB suddenly takes all the load. Warm up first or roll the key change gradually.",
      ),
    ]),
    sec('ttl-eviction', t('الـ TTL والـ Eviction', 'TTL and eviction'), [
      h('TTL (Time To Live)', 'TTL (Time To Live)'),
      p(
        "الـ **TTL** هو عمر الـ entry: بعده بيتمسح أوتوماتيك. هو شبكة الأمان بتاعتك — حتى لو نسيت تعمل invalidation، البيانات القديمة مش هتعيش للأبد. اختيار الـ TTL هو قرار business: \"أقصى قِدم مقبول للبيانات دي كام؟\"",
        "**TTL** is an entry’s lifetime; after it the entry is removed automatically. It is your safety net — even if you forget to invalidate, stale data will not live forever. Choosing a TTL is a business decision: \"what is the maximum acceptable staleness for this data?\"",
      ),
      table(
        [t('البيانات', 'Data'), t('TTL مقترح', 'Suggested TTL'), t('ليه', 'Why')],
        [t('قايمة الدول/المدن', 'Country/city list'), t('24 ساعة+', '24 h+'), t('نادراً ما بتتغير', 'Rarely changes')],
        [t('صفحة منتج', 'Product page'), t('5–15 دقيقة + invalidation', '5–15 min + invalidation'), t('بتتغير أحياناً', 'Changes occasionally')],
        [t('سعر العملة', 'Currency rate'), t('30–60 ثانية', '30–60 s'), t('بيتغير كتير بس تأخير بسيط مقبول', 'Changes often but small lag is fine')],
        [t('رصيد المحفظة', 'Wallet balance'), t('ماتعملوش cache', 'Do not cache'), t('أي staleness = فلوس غلط', 'Any staleness = wrong money')],
      ),
      h('الـ Eviction', 'Eviction'),
      p(
        "الـ memory محدودة. لما الـ cache يتملي، لازم يرمي حاجة. أشهر السياسات: **LRU** (Least Recently Used — ارمي اللي محدش لمسه من أطول وقت)، **LFU** (Least Frequently Used — ارمي الأقل استخداماً)، و**TTL-based** (ارمي اللي قرب يخلص). Redis بيدعم ده عن طريق `maxmemory-policy`.",
        "Memory is finite. When the cache is full it must drop something. Common policies: **LRU** (Least Recently Used — evict what has not been touched longest), **LFU** (Least Frequently Used — evict the least used) and **TTL-based** (evict what expires soonest). Redis exposes this via `maxmemory-policy`.",
      ),
      code('javascript', `
        // A tiny LRU cache using Map insertion order
        class LRU {
          constructor(max) { this.max = max; this.map = new Map(); }
          get(key) {
            if (!this.map.has(key)) return undefined;
            const v = this.map.get(key);
            this.map.delete(key);      // move to the "most recent" end
            this.map.set(key, v);
            return v;
          }
          set(key, v) {
            this.map.delete(key);
            this.map.set(key, v);
            if (this.map.size > this.max) {
              const oldest = this.map.keys().next().value; // first = least recent
              this.map.delete(oldest);
            }
          }
        }
        const c = new LRU(2);
        c.set('a', 1); c.set('b', 2); c.get('a'); c.set('c', 3);
        console.log([...c.map.keys()]);
      `, {
        notes: [
          [2, 'الـ `Map` في JavaScript بيحافظ على ترتيب الإدخال — ده اللي بنستغله.', 'A JavaScript `Map` preserves insertion order — that is what we exploit.'],
          ['7-8', 'لما نقرا key بنشيله ونرجعه عشان يروح آخر الطابور (الأحدث).', 'On read we delete and re-insert the key to move it to the newest end.'],
          [15, 'أول key في الـ Map هو الأقدم استخداماً، فبنرميه.', 'The first key in the Map is the least recently used, so it is evicted.'],
          [21, '`b` اترمى لأن `a` اتقرا بعده.', '`b` is evicted because `a` was read after it.'],
        ],
        output: `[ 'a', 'c' ]`,
      }),
      tip(
        "في الـ production ماتكتبش LRU بإيدك — استخدم `lru-cache` في Node، وفي Laravel الـ `array` driver للـ request الواحد أو Redis للمشترك.",
        "In production do not hand-roll an LRU — use `lru-cache` in Node, and in Laravel the `array` driver for a single request or Redis for shared caching.",
      ),
    ]),
    sec('when', t('إمتى تعمل cache وإمتى لأ', 'When to cache and when not to'), [
      table(
        [t('اعمل cache لما…', 'Cache when…'), t('ماتعملش cache لما…', 'Do not cache when…')],
        [t('القراءات أكتر بكتير من الكتابات (مثلاً 100:1)', 'Reads vastly outnumber writes (e.g. 100:1)'), t('البيانات بتتكتب أكتر ما بتتقري', 'Data is written more than read')],
        [t('الحساب أو الـ query غالي', 'Computation or query is expensive'), t('الـ query أصلاً 1ms بـ index كويس', 'The query is already 1 ms with a good index')],
        [t('شوية staleness مقبولة', 'Some staleness is acceptable'), t('لازم strong consistency (رصيد، مخزون وقت الدفع)', 'Strong consistency is required (balances, stock at checkout)')],
        [t('نفس البيانات بتتطلب كتير (hot keys)', 'The same data is requested often (hot keys)'), t('كل request فريد (long tail)', 'Every request is unique (long tail)')],
      ),
      mistake(
        "إنك تحط cache عشان تخبي query وحشة. الأول اعمل `EXPLAIN` وصلّح الـ index. الـ cache فوق query بطيئة بيخلي الـ miss كارثي ويخبّي المشكلة لحد ما الـ cache يفضى.",
        "Adding a cache to hide a bad query. First run `EXPLAIN` and fix the index. A cache over a slow query makes every miss catastrophic and hides the problem until the cache empties.",
      ),
      mistake(
        "تعمل cache لبيانات خاصة بالـ user تحت key مش فيه الـ user id (مثلاً `cart` بدل `cart:42`) — فيوزر يشوف بيانات يوزر تاني. ده security bug مش performance bug.",
        "Caching user-specific data under a key without the user id (e.g. `cart` instead of `cart:42`) — so one user sees another’s data. That is a security bug, not a performance bug.",
      ),
      best(
        "قيس قبل وبعد: الـ hit ratio، الـ p50/p99 latency، والحمل على الـ DB. Cache من غير metrics هو تخمين.",
        "Measure before and after: hit ratio, p50/p99 latency and DB load. A cache without metrics is a guess.",
      ),
      best(
        "اعتبر الـ cache **اختياري**: لو Redis وقع، الـ app لازم يكمل (أبطأ) من المصدر، مش يقع. اعمل timeout قصير على الـ cache calls.",
        "Treat the cache as **optional**: if Redis is down the app must keep working (slower) from the source, not crash. Put short timeouts on cache calls.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Cache latency = 1ms و DB = 50ms و hit ratio = 80%. المتوسط تقريباً؟', 'Cache = 1 ms, DB = 50 ms, hit ratio = 80%. Approximate average?'),
      options: ['1 ms', '11 ms', '40 ms', '51 ms'],
      answer: 1,
      explanation: t('1 + 0.2 × 50 = 11ms. كل الطلبات بتدفع الـ 1ms، والـ 20% misses بيدفعوا 50 زيادة.', '1 + 0.2 × 50 = 11 ms. Every lookup pays 1 ms; the 20% misses pay 50 more.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه أنسب حاجة متتعملش cache؟', 'Which is the worst candidate for caching?'),
      options: [t('قايمة التصنيفات', 'Category list'), t('رصيد المحفظة وقت الدفع', 'Wallet balance at payment time'), t('صفحة الـ homepage', 'Homepage'), t('سعر الدولار للعرض', 'USD rate for display')],
      answer: 1,
      explanation: t('أي staleness في الرصيد وقت الدفع ممكن تسمح بصرف فلوس مش موجودة.', 'Any staleness in the balance at payment time could allow spending money that does not exist.'),
      difficulty: 'beginner',
    },
    {
      q: t('عندك 8 instances كل واحد فيه in-process cache. إيه المشكلة الأساسية؟', 'You run 8 instances, each with an in-process cache. What is the main problem?'),
      options: [t('بطء', 'Slowness'), t('النسخ ممكن تختلف عن بعض وصعب تعملها invalidation', 'Copies can disagree and are hard to invalidate'), t('مش بيدعم TTL', 'No TTL support'), t('مفيش مشكلة', 'No problem')],
      answer: 1,
      explanation: t('كل instance عنده نسخته؛ الـ invalidation لازم توصل للكل (مثلاً عن طريق pub/sub) وإلا الـ users هيشوفوا نتايج مختلفة حسب الـ instance.', 'Each instance holds its own copy; invalidation must reach all of them (e.g. via pub/sub) or users see different results per instance.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ LRU بيرمي إيه لما الـ cache يتملي؟', 'What does LRU evict when full?'),
      options: [t('أقدم entry اتضاف', 'The oldest inserted entry'), t('الـ entry اللي محدش استخدمه من أطول وقت', 'The entry not accessed for the longest time'), t('الأقل استخداماً إجمالاً', 'The least frequently used overall'), t('الأكبر حجماً', 'The largest')],
      answer: 1,
      explanation: t('LRU بيعتمد على آخر وقت access، مش وقت الإضافة (ده FIFO) ولا عدد المرات (ده LFU).', 'LRU uses last access time, not insertion time (FIFO) or frequency (LFU).'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('LRU بـ TTL', 'An LRU with TTL'),
      difficulty: 'intermediate',
      requirements: [
        t('طوّر الـ LRU class عشان `set(key, value, ttlMs)` يخزن وقت الانتهاء', 'Extend the LRU class so `set(key, value, ttlMs)` stores an expiry time'),
        t('`get` يرجع `undefined` ويمسح الـ entry لو انتهت', '`get` returns `undefined` and deletes the entry if expired'),
        t('اعد الـ hits والـ misses واعمل method `stats()` يرجع الـ hit ratio', 'Count hits and misses and add `stats()` returning the hit ratio'),
      ],
      hints: [t('خزّن `{ v, exp }` بدل القيمة لوحدها.', 'Store `{ v, exp }` instead of the bare value.')],
      solution: {
        lang: 'javascript',
        code: `class TtlLru {
  constructor(max) { this.max = max; this.map = new Map(); this.hits = 0; this.misses = 0; }
  get(key) {
    const e = this.map.get(key);
    if (!e || e.exp < Date.now()) {
      if (e) this.map.delete(key);
      this.misses++;
      return undefined;
    }
    this.map.delete(key); this.map.set(key, e); // refresh recency
    this.hits++;
    return e.v;
  }
  set(key, v, ttlMs = 60_000) {
    this.map.delete(key);
    this.map.set(key, { v, exp: Date.now() + ttlMs });
    if (this.map.size > this.max) this.map.delete(this.map.keys().next().value);
  }
  stats() {
    const total = this.hits + this.misses;
    return { hits: this.hits, misses: this.misses, ratio: total ? this.hits / total : 0 };
  }
}`,
      },
      explanation: t('الـ expiry بيتشيك عليه وقت القراءة (lazy expiration) — نفس اللي Redis بيعمله جزئياً، بالإضافة لـ sampling دوري في الخلفية.', 'Expiry is checked lazily on read — partly what Redis does too, alongside periodic background sampling.'),
    },
  ],
  interview: [
    {
      q: t('اشرح طبقات الـ caching في web app من الـ browser للـ DB.', 'Walk through the caching layers of a web app from browser to DB.'),
      a: t("Browser cache (بالـ Cache-Control و ETag)، CDN على الـ edge للـ static والـ public pages، reverse proxy زي Nginx/Varnish للـ responses الكاملة، in-process cache في الـ app للحاجات الصغيرة الثابتة، distributed cache زي Redis للـ objects والـ query results المشتركة بين الـ instances، وأخيراً الـ buffer pool جوه الـ DB. كل ما تقرب للـ user أسرع بس أصعب في الـ invalidation.", "Browser cache (Cache-Control, ETag), CDN at the edge for static assets and public pages, a reverse proxy like Nginx/Varnish for whole responses, an in-process cache for small stable data, a distributed cache like Redis for objects and query results shared across instances, and finally the DB buffer pool. The closer to the user, the faster but the harder to invalidate."),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('بعد deploy، الـ DB CPU طلع من 30% لـ 95%. إيه أول حاجة تشك فيها متعلقة بالـ cache؟', 'After a deploy, DB CPU jumps from 30% to 95%. What cache-related cause do you suspect first?'),
      a: t("إن الـ hit ratio وقع: الـ deploy غيّر شكل الـ keys (prefix أو serialization) فكل الـ cache بقى cold، أو حد شال الـ TTL أو قلله جداً، أو الـ Redis نفسه اتعمله flush. أبص على metric الـ hit ratio والـ miss rate جنب وقت الـ deploy. الحل: rollback أو warm-up تدريجي، وبعد كده أضيف stampede protection.", "That the hit ratio collapsed: the deploy changed the key format (prefix or serialization) so the cache went cold, someone removed or shortened TTLs, or Redis was flushed. I check hit/miss metrics around the deploy time. Fix: roll back or warm up gradually, then add stampede protection."),
      level: 'mid',
      kind: 'debugging',
      followUps: [t('إزاي تمنع ده في المرة الجاية؟', 'How do you prevent it next time?')],
    },
    {
      q: t('ليه بيقولوا "There are only two hard things in CS: cache invalidation and naming things"؟', 'Why do people say cache invalidation is one of the two hard things in CS?'),
      a: t("لأن أول ما تعمل نسخة من البيانات، لازم تعرف **كل** الأماكن اللي بتغير المصدر وتحدث أو تمسح **كل** النسخ — في طبقات مختلفة وعلى machines مختلفة — مع race conditions بين القراية والكتابة. الـ TTL بيحد الضرر بس مش بيلغيه.", "Because once you copy data you must know **every** place that changes the source and update or delete **every** copy — across layers and machines — while racing concurrent reads and writes. TTL limits the damage but does not remove it."),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['caching-messaging-redis', 'caching-messaging-cache-aside', 'caching-messaging-http-cdn', 'scalability-database-scaling', 'http'],
  realWorld: [
    t('Facebook بيخدم مليارات القراءات في الثانية من Memcached قدام MySQL — ورقة "Scaling Memcache at Facebook" مرجع كلاسيكي.', 'Facebook serves billions of reads per second from Memcached in front of MySQL — the "Scaling Memcache at Facebook" paper is a classic reference.'),
    t('أي متجر e-commerce بيعمل cache لصفحات المنتجات والتصنيفات، لكن بيقرا المخزون والسعر النهائي من الـ DB وقت الـ checkout.', 'Every e-commerce store caches product and category pages but reads stock and final price from the DB at checkout.'),
  ],
};

export default lesson;
