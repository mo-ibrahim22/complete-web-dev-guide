import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * db-design module: connection pooling (app pools, PgBouncer) and
 * caching in front of the database (cache-aside, invalidation, stampede).
 */
const lesson: Lesson = {
  id: 'db-design-pooling-caching',
  title: t('الـ Connection pooling والـ Caching', 'Connection Pooling and Caching'),
  summary: t(
    'ليه فتح connection لكل request بيقتل الداتابيز، إزاي تظبط حجم الـ pool، PgBouncer و transaction pooling مع الـ serverless، وإزاي تحط cache قدام الداتابيز صح: cache-aside، الـ TTL، الـ invalidation، والـ cache stampede.',
    'Why opening a connection per request kills the database, how to size a pool, PgBouncer and transaction pooling with serverless, and how to put a cache in front of the database correctly: cache-aside, TTLs, invalidation, and cache stampedes.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الـ Connection Pooling والـ Caching', 'Connection Pooling and Caching'),
  prerequisites: ['db-design-query-optimization'],
  objectives: [
    t('تفهم تكلفة الـ connection في PostgreSQL', 'Understand what a PostgreSQL connection costs'),
    t('تظبط حجم الـ pool بناءً على عدد الـ instances', 'Size the pool based on the number of instances'),
    t('تستخدم PgBouncer وتعرف قيود الـ transaction mode', 'Use PgBouncer and know the limits of transaction mode'),
    t('تطبق cache-aside مع invalidation صح', 'Apply cache-aside with correct invalidation'),
    t('تمنع الـ cache stampede', 'Prevent cache stampedes'),
  ],
  sections: [
    sec('connections', t('الـ connection مش ببلاش', 'Connections are not free'), [
      p(
        "في PostgreSQL كل connection = **process** كامل على السيرفر بياخد حوالي 5-10MB RAM. وفتح connection جديد فيه TCP handshake و TLS و authentication، يعني ممكن ياخد 20-50ms، أطول من الـ query نفسها. ولو عندك 1000 connection شغالين مع بعض، الـ CPU بيضيع وقته في الـ context switching.",
        "In PostgreSQL each connection is a full server **process** using roughly 5-10MB of RAM. Opening one involves a TCP handshake, TLS and authentication, often 20-50ms, longer than the query itself. With 1,000 active connections, the CPU wastes its time context switching.",
      ),
      p(
        "الحل: **connection pool**. مجموعة connections مفتوحة جاهزة؛ الـ request بياخد واحدة، يستخدمها، ويرجعها. زي عربيات الأجرة واقفة في الموقف بدل ما تشتري عربية لكل مشوار.",
        "The fix: a **connection pool**. A set of open, ready connections; a request borrows one, uses it and returns it. Like taxis waiting at a rank instead of buying a car for every trip.",
      ),
      code('typescript', `
        import { Pool } from 'pg';

        export const pool = new Pool({
          connectionString: process.env.DATABASE_URL,
          max: 10,                       // per app instance
          idleTimeoutMillis: 30_000,
          connectionTimeoutMillis: 2_000,
          statement_timeout: 5_000,
        });

        export async function getUser(id: number) {
          const { rows } = await pool.query('SELECT id, name FROM users WHERE id = $1', [id]);
          return rows[0];
        }
      `, {
        notes: [
          [5, 'الـ `max` لكل instance. 12 instance × 10 = 120 connection على الداتابيز.', '`max` is per instance. 12 instances × 10 = 120 connections on the database.'],
          [7, 'لو مفيش connection فاضية خلال 2 ثانية ارمي error بدل ما الـ request يتعلق.', 'If no connection frees up within 2 seconds, throw instead of hanging the request.'],
          [12, '`pool.query` بياخد connection ويرجعها أوتوماتيك. للـ transactions استخدم `pool.connect()` و `release()` في `finally`.', '`pool.query` borrows and returns a connection automatically. For transactions use `pool.connect()` and `release()` in `finally`.'],
        ],
      }),
    ]),
    sec('sizing', t('حجم الـ pool', 'Pool sizing'), [
      p(
        "pool أكبر مش معناه أسرع. الداتابيز بتنفذ عدد محدود من الـ queries بالتوازي فعلاً (قريب من عدد الـ CPU cores مضروب في عامل صغير). نقطة بداية مشهورة: `connections ≈ (cores × 2) + effective_spindles`. لسيرفر 8 cores ده حوالي 20 connection **إجمالي**، مش لكل instance.",
        "A bigger pool is not faster. The database truly runs a limited number of queries in parallel (close to the CPU core count times a small factor). A well-known starting point: `connections ≈ (cores × 2) + effective_spindles`. For an 8-core server that is about 20 connections **in total**, not per instance.",
      ),
      table(
        [t('العَرَض', 'Symptom'), t('السبب', 'Cause'), t('الحل', 'Fix')],
        ['`FATAL: too many connections`', t('instances × max أكبر من `max_connections`', 'instances × max exceeds `max_connections`'), t('قلل max أو استخدم PgBouncer', 'Lower max or add PgBouncer')],
        [t('timeouts وقت الضغط والداتابيز CPU قليل', 'Timeouts under load while DB CPU is low'), t('الـ pool صغير أو connections محجوزة (leak)', 'Pool too small or connections leaked'), t('اتأكد من release، شوف الـ waiting count', 'Check release; inspect the waiting count')],
        [t('الداتابيز CPU 100% و latency عالية', 'DB at 100% CPU with high latency'), t('connections كتير بتتزاحم', 'Too many connections contending'), t('قلل الـ pool؛ الـ queue في الـ app أحسن', 'Shrink the pool; queuing in the app is better')],
        [t('`idle in transaction` كتير', 'Many `idle in transaction`'), t('transaction مفتوحة بتستنى HTTP call', 'Open transactions waiting on HTTP calls'), t('اقفل الـ transaction بدري و `idle_in_transaction_session_timeout`', 'Close transactions early; set `idle_in_transaction_session_timeout`')],
      ),
      mistake(
        "تنسى `client.release()` في مسار الـ error. كل exception بتسرب connection لحد ما الـ pool يخلص والسيرفر يقف.",
        "Forgetting `client.release()` on the error path. Every exception leaks a connection until the pool is exhausted and the server stalls.",
      ),
    ]),
    sec('pgbouncer', t('PgBouncer والـ serverless', 'PgBouncer and serverless'), [
      p(
        "مع 50 instance أو serverless functions (كل invocation ممكن يفتح connection)، الـ pools في الـ app مش كفاية. PgBouncer بيقف بين الـ app والداتابيز: يقبل آلاف الـ client connections الخفيفة ويوزعها على 20-50 connection حقيقية.",
        "With 50 instances or serverless functions (each invocation may open a connection), in-app pools are not enough. PgBouncer sits between the app and the database: it accepts thousands of lightweight client connections and multiplexes them over 20-50 real ones.",
      ),
      diagram(`
        flowchart LR
          F1["Lambda x 500"] --> B["PgBouncer: transaction mode"]
          N1["Node pods x 30"] --> B
          B -- "25 server connections" --> PG[("PostgreSQL")]
      `),
      table(
        ['Mode', t('الـ connection بتترجع إمتى', 'Connection returned when'), t('ملاحظات', 'Notes')],
        ['session', t('لما الـ client يقفل', 'When the client disconnects'), t('آمن تماماً، توفير قليل', 'Fully safe, little saving')],
        ['transaction', t('بعد كل COMMIT/ROLLBACK', 'After each COMMIT/ROLLBACK'), t('الأشهر؛ مفيش session state بين الـ transactions', 'Most common; no session state across transactions')],
        ['statement', t('بعد كل statement', 'After each statement'), t('مفيش multi-statement transactions', 'No multi-statement transactions')],
      ),
      warn(
        "في الـ transaction mode، أي حاجة session-level بتبوظ: `SET` من غير `LOCAL`، الـ advisory locks على مستوى الـ session، `LISTEN/NOTIFY`، والـ temp tables. الـ prepared statements مدعومة في PgBouncer 1.21+ بس لازم تفعلها (`max_prepared_statements`).",
        "In transaction mode anything session-scoped breaks: `SET` without `LOCAL`, session-level advisory locks, `LISTEN/NOTIFY`, and temp tables. Prepared statements are supported since PgBouncer 1.21 but must be enabled (`max_prepared_statements`).",
      ),
      tip(
        "المنصات زي Supabase و Neon بتديك connection string تاني للـ pooler (غالباً على port مختلف). استخدمه للـ serverless، واستخدم الـ direct connection للـ migrations.",
        "Platforms such as Supabase and Neon give you a second connection string for the pooler (often on a different port). Use it from serverless, and the direct connection for migrations.",
      ),
    ]),
    sec('caching', t('الـ Caching قدام الداتابيز', 'Caching in front of the database'), [
      p(
        "أسرع query هي اللي ماتتنفذتش. لو صفحة المنتج بتتقرا 5000 مرة في الدقيقة وبتتغير مرة في اليوم، مفيش داعي نسأل الداتابيز كل مرة. بس الـ cache بيضيف مشكلة جديدة: الداتا ممكن تبقى **قديمة (stale)**.",
        "The fastest query is the one never executed. If a product page is read 5,000 times a minute and changes once a day, there is no need to ask the database every time. But a cache introduces a new problem: data can be **stale**.",
      ),
      h('الـ Cache-aside (lazy loading)', 'Cache-aside (lazy loading)'),
      code('typescript', `
        async function getProduct(id: string) {
          const key = \`product:v2:\${id}\`;
          const hit = await redis.get(key);
          if (hit) return JSON.parse(hit);

          const product = await repo.findProduct(id);          // DB
          if (product) {
            const ttl = 300 + Math.floor(Math.random() * 60);   // jitter
            await redis.set(key, JSON.stringify(product), 'EX', ttl);
          }
          return product;
        }

        async function updateProduct(id: string, data: ProductPatch) {
          await repo.updateProduct(id, data);                   // 1. write DB
          await redis.del(\`product:v2:\${id}\`);                 // 2. invalidate
        }
      `, {
        notes: [
          [2, 'الـ `v2` في الـ key: لو شكل الـ object اتغير، غير الـ version والـ keys القديمة تموت لوحدها.', '`v2` in the key: when the object shape changes, bump the version and old keys expire on their own.'],
          [8, 'الـ jitter بيمنع إن آلاف الـ keys تنتهي في نفس الثانية.', 'Jitter prevents thousands of keys from expiring in the same second.'],
          ['15-16', 'اكتب في الداتابيز الأول وبعدين امسح الـ key (مش تحدّثه). المسح أأمن مع الـ concurrency.', 'Write to the database first, then delete the key (do not update it). Deleting is safer under concurrency.'],
        ],
      }),
      table(
        [t('الاستراتيجية', 'Strategy'), t('إزاي', 'How'), t('مناسبة لـ', 'Fits')],
        ['Cache-aside', t('الـ app يدور في الـ cache، ولو مش موجود يقرا DB ويحط', 'App checks cache, on miss reads DB and fills'), t('الـ default لأغلب الحالات', 'The default for most cases')],
        ['Write-through', t('كل write يكتب في الـ cache والـ DB', 'Every write goes to cache and DB'), t('داتا بتتقرا فوراً بعد الكتابة', 'Data read right after writing')],
        ['Write-behind', t('يكتب في الـ cache والـ DB بعدين async', 'Writes cache, DB later async'), t('counters عالية الكتابة؛ خطر فقد داتا', 'High-write counters; risk of data loss')],
        ['Read replicas / materialized views', t('cache جوه الداتابيز نفسها', 'Caching inside the database itself'), t('reports و aggregations', 'Reports and aggregations')],
      ),
    ]),
    sec('pitfalls', t('مشاكل الـ cache', 'Cache pitfalls'), [
      h('الـ Cache stampede (thundering herd)', 'Cache stampede (thundering herd)'),
      p(
        "key مشهور (الصفحة الرئيسية) انتهى. في نفس الـ 50ms جه 3000 request، كلهم لاقوا miss، وكلهم راحوا للداتابيز بنفس الـ query التقيلة. الداتابيز وقعت.",
        "A hot key (the home page) expires. Within the same 50ms, 3,000 requests arrive, all miss, and all hit the database with the same heavy query. The database falls over.",
      ),
      ul(
        ["**Lock / single-flight:** أول request ياخد lock (`SET key:lock NX EX 10`) ويحسب، والباقي يستنوا شوية أو ياخدوا القيمة القديمة.", "**Lock / single-flight:** the first request takes a lock (`SET key:lock NX EX 10`) and recomputes; the others wait briefly or serve the stale value."],
        ["**Stale-while-revalidate:** خزن القيمة بـ soft TTL؛ بعده رجّع القديم وحدّث في الخلفية.", "**Stale-while-revalidate:** store a soft TTL; after it, serve the old value and refresh in the background."],
        ["**TTL jitter:** عشوائية في وقت الانتهاء.", "**TTL jitter:** randomize expiry times."],
        ["**Pre-warming:** job بيحدث الـ keys المهمة قبل ما تنتهي.", "**Pre-warming:** a job refreshes key entries before they expire."],
      ),
      h('مشاكل تانية', 'Other problems'),
      ul(
        ["**Cache penetration:** طلبات لـ ids مش موجودة بتعدي الـ cache دايماً. خزّن \"not found\" لمدة قصيرة.", "**Cache penetration:** requests for non-existent ids always bypass the cache. Cache \"not found\" briefly."],
        ["**Race في الـ invalidation:** قارئ قرا القيمة القديمة من DB، الكاتب حدّث ومسح، القارئ حط القديم في الـ cache. الـ TTL هو شبكة الأمان؛ أو امسح مرتين (delayed double delete).", "**Invalidation race:** a reader loads the old value from the DB, the writer updates and deletes, then the reader stores the stale value. The TTL is the safety net; alternatively delete twice (delayed double delete)."],
        ["**Caching per-user data بـ key عام:** أخطر غلطة: مستخدم يشوف داتا مستخدم تاني. الـ key لازم يحتوي على كل اللي بيغير النتيجة (user، locale، permissions).", "**Caching per-user data under a shared key:** the most dangerous mistake: one user sees another's data. The key must include everything that changes the result (user, locale, permissions)."],
      ),
      best(
        "Cache بس اللي قسته وطلع محتاجه، دايماً بـ TTL، مع invalidation واضح عند الكتابة، وراقب الـ hit ratio. لو الـ hit ratio أقل من 80% غالباً الـ cache مش بيفيد.",
        "Cache only what you measured and found necessary, always with a TTL, with explicit invalidation on writes, and monitor the hit ratio. Below about 80% hit ratio the cache is usually not paying off.",
      ),
      info(
        "تفاصيل Redis وأنماط الـ caching الموزعة في [[caching-messaging|موديول Caching and Messaging]].",
        "Redis details and distributed caching patterns are covered in the [[caching-messaging|Caching and Messaging module]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('12 instance كل واحد pool max=20، و max_connections=100. إيه اللي هيحصل وقت الضغط؟', '12 instances each with pool max=20 and max_connections=100. What happens under load?'),
      options: [t('كله تمام', 'All fine'), t('`too many connections`', '`too many connections`'), t('الداتابيز تكبر لوحدها', 'The database auto-scales'), t('الـ pool يصغر لوحده', 'The pools shrink themselves')],
      answer: 1,
      explanation: t('240 connection محتملة أكبر من 100.', '240 potential connections exceed 100.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي حاجة بتبوظ مع PgBouncer transaction mode؟', 'What breaks with PgBouncer transaction mode?'),
      options: [t('SELECT عادي', 'A plain SELECT'), t('`SET search_path` على مستوى الـ session', 'Session-level `SET search_path`'), t('INSERT جوه transaction', 'INSERT inside a transaction'), 'COMMIT'],
      answer: 1,
      explanation: t('الـ connection بتتبدل بين الـ transactions فالـ session state بيضيع أو يتسرب لـ client تاني.', 'Connections are swapped between transactions, so session state is lost or leaks to another client.'),
      difficulty: 'intermediate',
    },
    {
      q: t('بعد ما تحدث المنتج في الداتابيز، الأفضل غالباً:', 'After updating a product in the database, it is usually best to:'),
      options: [t('تحدث القيمة في الـ cache', 'Update the cached value'), t('تمسح الـ key من الـ cache', 'Delete the cache key'), t('تستنى الـ TTL', 'Wait for the TTL'), t('تعمل flush للـ cache كله', 'Flush the whole cache')],
      answer: 1,
      explanation: t('المسح أبسط وأأمن من الـ race بين كاتبين؛ القراءة الجاية هتملا القيمة الجديدة.', 'Deleting is simpler and safer against races between writers; the next read fills the fresh value.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه الـ cache stampede؟', 'What is a cache stampede?'),
      options: [t('الـ cache امتلى', 'The cache is full'), t('requests كتير بتعمل miss مع بعض وتضرب الداتابيز', 'Many requests miss at once and hit the database'), t('Redis وقع', 'Redis crashed'), t('keys مكررة', 'Duplicate keys')],
      answer: 1,
      explanation: t('بيحصل لما key مشهور ينتهي؛ الحل lock أو stale-while-revalidate أو jitter.', 'It happens when a hot key expires; fix with a lock, stale-while-revalidate or jitter.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Cache بـ single-flight', 'A single-flight cache'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب `getOrCompute(key, ttl, compute)` باستخدام Redis.', 'Write `getOrCompute(key, ttl, compute)` using Redis.'),
        t('request واحد بس يحسب القيمة لما تكون مش موجودة، والباقي يستنوا ويعيدوا المحاولة.', 'Only one request computes on a miss; the others wait and retry.'),
        t('lock ليه expiry عشان لو الـ process مات.', 'The lock has an expiry in case the process dies.'),
      ],
      solution: {
        lang: 'typescript',
        code: `async function getOrCompute<T>(key: string, ttl: number, compute: () => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 50; attempt++) {
    const cached = await redis.get(key);
    if (cached) return JSON.parse(cached) as T;

    const gotLock = await redis.set(\`\${key}:lock\`, '1', 'EX', 10, 'NX');
    if (gotLock) {
      try {
        const value = await compute();
        const jitter = Math.floor(Math.random() * ttl * 0.1);
        await redis.set(key, JSON.stringify(value), 'EX', ttl + jitter);
        return value;
      } finally {
        await redis.del(\`\${key}:lock\`);
      }
    }
    await new Promise((r) => setTimeout(r, 50));   // someone else is computing
  }
  return compute();                                 // fallback after ~2.5s
}`,
      },
      explanation: t(
        '`SET NX EX` atomic: request واحد بس ياخد الـ lock. الباقي بيعيد قراءة الـ cache كل 50ms. الـ `finally` بيفك الـ lock حتى لو حصل error، والـ EX 10 بيحمي لو الـ process مات.',
        '`SET NX EX` is atomic: only one request gets the lock. The others re-read the cache every 50ms. `finally` releases the lock even on errors, and EX 10 protects against a dead process.',
      ),
    },
  ],
  interview: [
    {
      q: t('ليه pool أكبر ممكن يبطّأ النظام؟', 'Why can a bigger pool slow the system down?'),
      a: t(
        'الداتابيز عندها cores محدودة؛ connections أكتر من اللي تقدر تنفذه بالتوازي معناها context switching و lock contention وضغط على الـ memory. الأحسن pool صغير والـ requests تستنى في queue في الـ app بدل ما تتزاحم جوه الداتابيز.',
        'The database has limited cores; more connections than it can run in parallel means context switching, lock contention and memory pressure. A small pool with requests queuing in the app beats contention inside the database.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تتعامل مع الداتابيز من AWS Lambda؟', 'How do you connect to a relational database from AWS Lambda?'),
      a: t(
        'كل instance من الـ function ممكن يفتح connection، ومع الـ scale ممكن آلاف. بستخدم pooler خارجي (RDS Proxy أو PgBouncer أو pooler بتاع المنصة) في transaction mode، وأعمل الـ client خارج الـ handler عشان يتعاد استخدامه، و max صغير (1-2) لكل instance.',
        'Each function instance may open a connection, and at scale that means thousands. I use an external pooler (RDS Proxy, PgBouncer, or the platform pooler) in transaction mode, create the client outside the handler so it is reused, and keep max small (1-2) per instance.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
    {
      q: t('اشرح cache-aside ومشاكله.', 'Explain cache-aside and its problems.'),
      a: t(
        'الـ app يقرا من الـ cache، ولو miss يقرا DB ويملا الـ cache بـ TTL؛ في الكتابة يحدث DB ويمسح الـ key. مشاكله: stale data في فترة الـ TTL أو races، الـ stampede لما key مشهور ينتهي، والـ penetration بـ ids مش موجودة. الحلول: TTL + jitter، single-flight lock، تخزين الـ negative results.',
        'The app reads the cache, and on a miss reads the DB and fills the cache with a TTL; on writes it updates the DB and deletes the key. Problems: stale data within the TTL or from races, stampedes when hot keys expire, and penetration by non-existent ids. Fixes: TTL plus jitter, a single-flight lock, caching negative results.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['db-design-query-optimization', 'db-design-scaling', 'caching-messaging', 'node'],
  realWorld: [
    t('أغلب منصات PostgreSQL المُدارة (Supabase، Neon، Heroku) بتشغل PgBouncer أو pooler مشابه.', 'Most managed PostgreSQL platforms (Supabase, Neon, Heroku) run PgBouncer or a similar pooler.'),
    t('مواقع الـ e-commerce بتعمل cache لصفحات المنتجات والـ categories في Redis أو CDN.', 'E-commerce sites cache product and category pages in Redis or a CDN.'),
    t('Facebook وصفت مشكلة الـ thundering herd في Memcache وحلتها بـ leases.', 'Facebook described the thundering herd problem in Memcache and solved it with leases.'),
  ],
};

export default [lesson];
