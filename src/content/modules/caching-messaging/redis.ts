import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-redis',
  title: t('Redis: الـ Data Structures واستخداماتها', 'Redis: Data Structures and Their Uses'),
  summary: t(
    'Redis مش مجرد key-value: strings و hashes و lists و sets و sorted sets و streams، كل واحدة بتحل مشكلة معينة (cache، counters، leaderboards، rate limits، queues)، مع الـ TTL والـ eviction والـ persistence والـ single-threaded model.',
    'Redis is more than key-value: strings, hashes, lists, sets, sorted sets and streams each solve a specific problem (caching, counters, leaderboards, rate limits, queues), plus TTL, eviction, persistence and the single-threaded model.',
  ),
  difficulty: 'beginner',
  minutes: 20,
  group: t('الـ Caching', 'Caching'),
  prerequisites: ['caching-messaging-caching-fundamentals'],
  objectives: [
    t('تفهم ليه Redis سريع (in-memory + single-threaded command execution)', 'Understand why Redis is fast (in-memory + single-threaded command execution)'),
    t('تختار الـ data structure الصح لكل use case', 'Choose the right data structure for each use case'),
    t('تستخدم الـ TTL والـ atomic commands والـ pipelines صح', 'Use TTL, atomic commands and pipelines correctly'),
    t('تضبط الـ eviction والـ persistence حسب استخدام Redis (cache ولا store)', 'Configure eviction and persistence according to Redis’s role (cache or store)'),
    t('تتعامل مع Redis من Node (ioredis) ومن Laravel', 'Use Redis from Node (ioredis) and from Laravel'),
  ],
  sections: [
    sec('what', t('Redis يعني إيه وليه سريع؟', 'What is Redis and why is it fast?'), [
      p(
        "**Redis** (REmote DIctionary Server) هو data structure server: كل البيانات في الـ RAM، وبتكلمه عن طريق TCP بـ commands بسيطة. الـ command الواحد بياخد microseconds، فالوقت كله تقريباً هو الـ network round trip (~0.2ms جوه نفس الـ data center).",
        "**Redis** (REmote DIctionary Server) is a data-structure server: all data lives in RAM and you talk to it over TCP with simple commands. A single command takes microseconds, so nearly all the time is the network round trip (~0.2 ms within one data center).",
      ),
      p(
        "الـ commands بتتنفذ على **thread واحد** واحد ورا التاني. ده معناه إن كل command **atomic** — مفيش اتنين `INCR` هيتداخلوا. وده كمان معناه إن command واحد بطيء (زي `KEYS *` على مليون key) بيوقف Redis كله لكل الـ clients.",
        "Commands execute on **one thread**, one after another. That makes every command **atomic** — two `INCR`s never interleave. It also means one slow command (like `KEYS *` over a million keys) blocks Redis for every client.",
      ),
      version(
        "Redis 6+ بيستخدم threads للـ network I/O بس، لكن تنفيذ الـ commands لسه single-threaded. في 2024 Redis غيّر الـ license، وظهر **Valkey** كـ fork مفتوح المصدر متوافق 100% — الـ commands في الدرس ده شغالة على الاتنين.",
        "Redis 6+ uses threads for network I/O only; command execution is still single-threaded. In 2024 Redis changed its licence and **Valkey** appeared as a fully compatible open-source fork — every command in this lesson works on both.",
      ),
      diagram(t(`
        flowchart LR
          A["Node instance 1"] -->|"GET / SET"| Q["طابور الـ commands"]
          B["Node instance 2"] --> Q
          C["Laravel worker"] --> Q
          Q --> E["Thread واحد بينفذ command ورا التاني"]
          E --> M[("RAM")]
          M -.->|"اختياري"| D[("RDB / AOF على الـ disk")]
      `, `
        flowchart LR
          A["Node instance 1"] -->|"GET / SET"| Q["Command queue"]
          B["Node instance 2"] --> Q
          C["Laravel worker"] --> Q
          Q --> E["One thread executes commands in order"]
          E --> M[("RAM")]
          M -.->|"optional"| D[("RDB / AOF on disk")]
      `)),
    ]),
    sec('structures', t('الـ Data Structures', 'The data structures'), [
      h('1. Strings', '1. Strings'),
      p(
        "أبسط نوع: key → value (لحد 512MB، بس خليها صغيرة). بتستخدم للـ cache (JSON متسلسل)، والـ counters (`INCR` atomic)، والـ locks (`SET NX`).",
        "The simplest type: key → value (up to 512 MB, but keep it small). Used for caching (serialised JSON), counters (atomic `INCR`) and locks (`SET NX`).",
      ),
      code('bash', `
        SET product:42 '{"id":42,"name":"Laptop","price":25000}' EX 600
        GET product:42
        TTL product:42
        INCR page:views:home
        INCRBY page:views:home 10
        SET lock:order:9 worker-7 NX PX 30000
        SET lock:order:9 worker-8 NX PX 30000
      `, {
        notes: [
          [1, '`EX 600` = TTL عشر دقايق في نفس الـ command (atomic) — أحسن من SET وبعدين EXPIRE.', '`EX 600` sets a 10-minute TTL in the same atomic command — better than SET then EXPIRE.'],
          [4, '`INCR` atomic: ألف request في نفس الوقت مش هيضيعوا ولا زيادة.', '`INCR` is atomic: a thousand concurrent requests lose no increment.'],
          ['6-7', '`NX` = اكتب بس لو مش موجود. التاني بيرجع nil — ده أساس الـ distributed lock.', '`NX` = set only if absent. The second returns nil — the basis of a distributed lock.'],
        ],
        output: `OK
"{\\"id\\":42,\\"name\\":\\"Laptop\\",\\"price\\":25000}"
(integer) 600
(integer) 1
(integer) 11
OK
(nil)`,
      }),
      h('2. Hashes', '2. Hashes'),
      p(
        "Object واحد بـ fields: `HSET user:42 name Ali plan pro`. مفيد لما عايز تعدل field واحد من غير ما تقرا وتكتب الـ JSON كله، وبيوفر memory للـ objects الصغيرة.",
        "One object with fields: `HSET user:42 name Ali plan pro`. Useful when you update one field without reading and rewriting the whole JSON, and memory-efficient for small objects.",
      ),
      code('bash', `
        HSET cart:42 sku:100 2 sku:205 1
        HINCRBY cart:42 sku:100 1
        HGETALL cart:42
        EXPIRE cart:42 604800
      `, {
        notes: [[2, 'زودنا كمية منتج واحد atomically من غير race بين tabs.', 'Increment one item quantity atomically with no race between tabs.']],
        output: `(integer) 2
(integer) 3
1) "sku:100"
2) "3"
3) "sku:205"
4) "1"
(integer) 1`,
      }),
      h('3. Lists', '3. Lists'),
      p(
        "Linked list بـ push/pop من الطرفين. `LPUSH` + `BRPOP` = queue بسيطة (القديمة في Laravel و Sidekiq كانت كده)، و`LPUSH` + `LTRIM` = \"آخر 100 حاجة\" (activity feed، آخر logins).",
        "A linked list with push/pop at both ends. `LPUSH` + `BRPOP` = a simple queue (how older Laravel queues and Sidekiq worked), and `LPUSH` + `LTRIM` = \"last 100 items\" (activity feeds, recent logins).",
      ),
      code('bash', `
        LPUSH feed:42 "post:9001" "post:9002"
        LTRIM feed:42 0 99
        LRANGE feed:42 0 9
      `, { notes: [[2, 'بنحافظ على آخر 100 بس — الـ list مش هتكبر للأبد.', 'Keep only the latest 100 — the list never grows unbounded.']] }),
      h('4. Sets', '4. Sets'),
      p(
        "مجموعة عناصر unique من غير ترتيب. `SADD`، `SISMEMBER` O(1)، و`SINTER` للتقاطع (أصحاب مشتركين، tags مشتركة). ومفيدة للـ dedup: \"الـ event ده اتعالج قبل كده؟\"",
        "An unordered collection of unique members. `SADD`, O(1) `SISMEMBER`, and `SINTER` for intersections (mutual friends, shared tags). Also handy for dedup: \"was this event processed already?\"",
      ),
      h('5. Sorted Sets (ZSET)', '5. Sorted sets (ZSET)'),
      p(
        "كل عنصر ليه **score**، والعناصر مترتبة بيه دايماً (skip list). ده الـ data structure الأقوى: leaderboards، الـ priority queues، الـ scheduled jobs (الـ score = timestamp)، والـ sliding-window rate limiting.",
        "Each member has a **score** and members stay ordered by it (a skip list). This is the most powerful structure: leaderboards, priority queues, scheduled jobs (score = timestamp) and sliding-window rate limiting.",
      ),
      code('bash', `
        ZADD leaderboard 1500 "ali" 2200 "mona" 1800 "omar"
        ZINCRBY leaderboard 500 "ali"
        ZREVRANGE leaderboard 0 2 WITHSCORES
        ZREVRANK leaderboard "omar"
      `, {
        notes: [
          [2, 'علي كسب 500 نقطة — الترتيب بيتحدث في O(log n).', 'Ali gains 500 points — ordering updates in O(log n).'],
          [3, 'أعلى 3 بالـ score من الكبير للصغير.', 'Top 3 by score, highest first.'],
          [4, 'ترتيب عمر (0 = الأول).', 'Omar’s rank (0 = first).'],
        ],
        output: `(integer) 3
"2000"
1) "mona"
2) "2200"
3) "ali"
4) "2000"
5) "omar"
6) "1800"
(integer) 2`,
      }),
      h('6. Streams وغيرها', '6. Streams and others'),
      p(
        "الـ **Streams** (`XADD` / `XREADGROUP`) هي append-only log بـ consumer groups و acknowledgements — زي Kafka مصغر، وهنتكلم عنها في [[caching-messaging-brokers]]. وفيه كمان **Pub/Sub** (رسائل fire-and-forget)، **HyperLogLog** (عدّ unique visitors تقريبي بـ 12KB)، **Bitmaps** (حضور يومي لملايين users)، و**Geo** (أقرب مطاعم ليك).",
        "**Streams** (`XADD` / `XREADGROUP`) are an append-only log with consumer groups and acknowledgements — a mini Kafka, covered in [[caching-messaging-brokers]]. There is also **Pub/Sub** (fire-and-forget messages), **HyperLogLog** (approximate unique counts in 12 KB), **Bitmaps** (daily activity for millions of users) and **Geo** (nearest restaurants).",
      ),
      table(
        [t('الـ Use case', 'Use case'), t('الـ Structure', 'Structure'), t('الـ Commands', 'Commands')],
        [t('Cache لـ object', 'Cache an object'), 'String / Hash', '`SET EX`, `GET`, `HGETALL`'],
        [t('عداد views / likes', 'View / like counter'), 'String', '`INCR`'],
        [t('Session', 'Session'), 'String / Hash + TTL', '`SET EX`'],
        [t('Leaderboard', 'Leaderboard'), 'Sorted set', '`ZADD`, `ZREVRANGE`'],
        [t('Rate limit (sliding window)', 'Rate limit (sliding window)'), 'Sorted set', '`ZADD`, `ZREMRANGEBYSCORE`, `ZCARD`'],
        [t('Unique visitors تقريبي', 'Approximate unique visitors'), 'HyperLogLog', '`PFADD`, `PFCOUNT`'],
        [t('Job queue بسيطة', 'Simple job queue'), 'List / Stream', '`LPUSH`/`BRPOP`, `XADD`/`XREADGROUP`'],
        [t('Distributed lock', 'Distributed lock'), 'String', '`SET NX PX`'],
      ),
    ]),
    sec('node-laravel', t('Redis من Node و Laravel', 'Redis from Node and Laravel'), [
      code('typescript', `
        import Redis from 'ioredis';
        const redis = new Redis(process.env.REDIS_URL!, { maxRetriesPerRequest: 2, commandTimeout: 200 });

        await redis.set('product:42', JSON.stringify({ id: 42, price: 25000 }), 'EX', 600);
        const raw = await redis.get('product:42');
        const product = raw ? JSON.parse(raw) : null;

        // Pipeline: many commands, ONE round trip
        const pipe = redis.pipeline();
        for (const id of [1, 2, 3]) pipe.get(\`product:\${id}\`);
        const results = await pipe.exec(); // [[err, val], [err, val], ...]

        // MULTI/EXEC: run atomically as a block
        await redis.multi().incr('stats:orders').expire('stats:orders', 86400).exec();
      `, {
        title: t('Node.js بـ ioredis', 'Node.js with ioredis'),
        notes: [
          [2, '`commandTimeout` مهم: لو Redis بطيء ماتعلقش الـ request — اعتبره miss.', '`commandTimeout` matters: if Redis is slow do not hang the request — treat it as a miss.'],
          ['9-11', 'الـ pipeline بيبعت 3 commands في round trip واحد بدل 3 — فرق ضخم مع 100 key.', 'A pipeline sends 3 commands in one round trip instead of 3 — huge with 100 keys.'],
          [14, '`MULTI` بيضمن إن الـ commands تتنفذ ورا بعض من غير ما حد يدخل في النص.', '`MULTI` guarantees the commands run back-to-back with nobody interleaving.'],
        ],
      }),
      code('php', `
        use Illuminate\\Support\\Facades\\Redis;
        use Illuminate\\Support\\Facades\\Cache;

        // Low-level Redis facade (config/database.php -> 'redis')
        Redis::set('product:42', json_encode($product), 'EX', 600);
        Redis::zincrby('leaderboard', 500, 'ali');
        $top = Redis::zrevrange('leaderboard', 0, 9, ['withscores' => true]);

        // High-level Cache facade (CACHE_STORE=redis)
        Cache::put('product:42', $product, now()->addMinutes(10));
        $p = Cache::get('product:42');
        Cache::increment('page:views:home');
      `, {
        title: t('Laravel: الـ Redis facade والـ Cache facade', 'Laravel: the Redis and Cache facades'),
        notes: [
          ['5-7', 'الـ `Redis` facade بيديك كل الـ commands بأسمائها.', 'The `Redis` facade exposes every command by name.'],
          ['10-12', 'الـ `Cache` facade abstraction — نفس الكود يشتغل مع redis أو memcached أو database.', 'The `Cache` facade is an abstraction — the same code works with redis, memcached or database stores.'],
        ],
      }),
      version(
        "في Laravel 11+ الـ env variable اسمه `CACHE_STORE` (كان `CACHE_DRIVER` في الإصدارات القديمة). ولازم تختار client: `phpredis` (extension، أسرع) أو `predis` (pure PHP).",
        "In Laravel 11+ the env variable is `CACHE_STORE` (it was `CACHE_DRIVER` in older versions). You also choose a client: `phpredis` (extension, faster) or `predis` (pure PHP).",
      ),
    ]),
    sec('memory', t('الـ Memory والـ Eviction والـ Persistence', 'Memory, eviction and persistence'), [
      p(
        "Redis عايش في الـ RAM، فلازم تحدد هو هيعمل إيه لما يتملي. `maxmemory` بيحدد الحد، و`maxmemory-policy` بيحدد يرمي إيه:",
        "Redis lives in RAM, so you must decide what happens when it fills up. `maxmemory` sets the limit and `maxmemory-policy` decides what to evict:",
      ),
      table(
        [t('الـ Policy', 'Policy'), t('بيعمل إيه', 'Behaviour'), t('مناسب لـ', 'Good for')],
        ['`noeviction`', t('يرفض الـ writes بـ error', 'Rejects writes with an error'), t('Redis كـ queue أو primary store', 'Redis as a queue or primary store')],
        ['`allkeys-lru`', t('يرمي الأقدم استخداماً من كل الـ keys', 'Evicts least recently used among all keys'), t('Cache بحت', 'A pure cache')],
        ['`allkeys-lfu`', t('يرمي الأقل استخداماً', 'Evicts least frequently used'), t('Cache فيه hot keys واضحة', 'A cache with clear hot keys')],
        ['`volatile-lru`', t('يرمي بس من الـ keys اللي ليها TTL', 'Evicts only keys that have a TTL'), t('Cache + بيانات مهمة في نفس الـ instance', 'Cache + important data in one instance')],
      ),
      code('ini', `
        # redis.conf for a pure cache
        maxmemory 2gb
        maxmemory-policy allkeys-lfu
        save ""            # no RDB snapshots: a cache can be rebuilt
        appendonly no
      `, { notes: [[4, 'Cache بحت ممكن يتبني تاني، فمش محتاج persistence ولا overhead بتاعها.', 'A pure cache can be rebuilt, so it needs no persistence or its overhead.']] }),
      p(
        "الـ **persistence**: الـ **RDB** snapshot كل فترة (سريع في الـ restore بس ممكن تخسر آخر دقايق)، والـ **AOF** بيسجل كل write (`appendfsync everysec` = تخسر ثانية بالكتير). لو Redis شايل queues أو sessions مهمة، شغل AOF.",
        "**Persistence**: **RDB** takes periodic snapshots (fast restore but you may lose the last minutes), **AOF** logs every write (`appendfsync everysec` = lose at most a second). If Redis holds queues or important sessions, enable AOF.",
      ),
      warn(
        "ماتحطش الـ cache والـ queues في نفس الـ Redis instance بـ `allkeys-lru`. لما الـ memory تتملي، Redis هيرمي jobs من الـ queue عشان يعمل مكان لـ cache entries! افصلهم: instance للـ cache (`allkeys-lfu`) و instance للـ queue (`noeviction` + AOF).",
        "Do not put cache and queues in the same Redis instance with `allkeys-lru`. When memory fills, Redis will evict queued jobs to make room for cache entries! Separate them: one instance for cache (`allkeys-lfu`) and one for queues (`noeviction` + AOF).",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "`KEYS *` في الـ production. ده O(n) بيوقف Redis كله. استخدم `SCAN` بـ cursor بيرجع batches صغيرة.",
        "`KEYS *` in production. It is O(n) and blocks all of Redis. Use cursor-based `SCAN`, which returns small batches.",
      ),
      mistake(
        "**Big keys**: hash فيه مليون field أو list فيها 10 مليون عنصر. مسحها بـ `DEL` بيوقف Redis — استخدم `UNLINK` (بيمسح في الخلفية) وقسّم البيانات.",
        "**Big keys**: a hash with a million fields or a list with 10 million items. Deleting with `DEL` blocks Redis — use `UNLINK` (background free) and split the data.",
      ),
      mistake(
        "`GET` وبعدين `SET` عشان تزود counter. ده race condition: اتنين requests يقروا 10 ويكتبوا 11. استخدم `INCR`.",
        "`GET` then `SET` to increment a counter. That is a race: two requests read 10 and both write 11. Use `INCR`.",
      ),
      best(
        "سمّي الـ keys بشكل ثابت بـ `:` كفاصل: `app:entity:id:field` (مثلاً `shop:product:42`). ده بيسهل الـ debugging والـ SCAN بـ pattern.",
        "Name keys consistently with `:` separators: `app:entity:id:field` (e.g. `shop:product:42`). It eases debugging and pattern SCANs.",
      ),
      best(
        "دايماً حط TTL على الـ cache keys، وراقب `used_memory`، `evicted_keys`، `keyspace_hits/misses` من `INFO`.",
        "Always set TTLs on cache keys, and monitor `used_memory`, `evicted_keys` and `keyspace_hits/misses` from `INFO`.",
      ),
      tip(
        "للـ high availability: **Redis Sentinel** (primary + replicas + automatic failover) أو **Redis Cluster** (sharding على 16384 hash slot). الـ managed services زي ElastiCache و Upstash بيعملوا ده ليك.",
        "For high availability: **Redis Sentinel** (primary + replicas + automatic failover) or **Redis Cluster** (sharding across 16,384 hash slots). Managed services such as ElastiCache and Upstash handle this for you.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('عايز leaderboard لأعلى 10 لاعبين بيتحدث لحظياً. أنسب structure؟', 'You need a live top-10 leaderboard. Best structure?'),
      options: ['List', 'Set', 'Sorted set', 'Hash'],
      answer: 2,
      explanation: t('الـ sorted set بيحافظ على الترتيب بالـ score، والـ update والـ range في O(log n).', 'A sorted set keeps members ordered by score with O(log n) updates and range queries.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `INCR` آمن مع 1000 request متزامن؟', 'Why is `INCR` safe under 1,000 concurrent requests?'),
      options: [t('Redis بيعمل lock على الـ key', 'Redis locks the key'), t('الـ commands بتتنفذ على thread واحد بالترتيب', 'Commands execute one at a time on a single thread'), t('الـ client بيعمل retry', 'The client retries'), t('مش آمن', 'It is not safe')],
      answer: 1,
      explanation: t('مفيش command بيتنفذ في نص command تاني، فكل `INCR` atomic من غير locks.', 'No command runs in the middle of another, so each `INCR` is atomic without locks.'),
      difficulty: 'beginner',
    },
    {
      q: t('Redis فيه cache و BullMQ queues مع `allkeys-lru`. إيه الخطر؟', 'Redis holds cache and BullMQ queues with `allkeys-lru`. What is the risk?'),
      options: [t('بطء', 'Slowness'), t('Jobs ممكن تتمسح لما الـ memory تتملي', 'Jobs can be evicted when memory is full'), t('الـ TTL مش هيشتغل', 'TTL stops working'), t('مفيش خطر', 'No risk')],
      answer: 1,
      explanation: t('الـ eviction مش بيفرق بين cache و queue. الـ queues محتاجة `noeviction`.', 'Eviction does not distinguish cache from queue data. Queues need `noeviction`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه البديل الآمن لـ `KEYS user:*` في الـ production؟', 'What is the safe alternative to `KEYS user:*` in production?'),
      options: ['`SCAN 0 MATCH user:* COUNT 100`', '`FLUSHDB`', '`GET user:*`', '`MULTI`'],
      answer: 0,
      explanation: t('`SCAN` incremental بيرجع batches من غير ما يوقف الـ server.', '`SCAN` is incremental and returns batches without blocking the server.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('عداد "شوهد مؤخراً" و unique visitors', 'A "recently viewed" list and unique visitors'),
      difficulty: 'intermediate',
      requirements: [
        t('function `trackView(userId, productId)` بتسجل آخر 20 منتج شافهم الـ user من غير تكرار', 'Write `trackView(userId, productId)` storing the user’s last 20 viewed products without duplicates'),
        t('وكمان تعد unique visitors للمنتج النهارده بـ HyperLogLog', 'Also count today’s unique visitors per product with HyperLogLog'),
        t('كل ده في round trip واحد', 'All in a single round trip'),
      ],
      hints: [t('`LREM` يشيل التكرار قبل `LPUSH`، و`pipeline` يجمعهم.', '`LREM` removes the duplicate before `LPUSH`; `pipeline` batches them.')],
      solution: {
        lang: 'typescript',
        code: `import Redis from 'ioredis';
const redis = new Redis();

export async function trackView(userId: number, productId: number) {
  const day = new Date().toISOString().slice(0, 10); // 2026-11-30
  const listKey = \`recent:\${userId}\`;
  const hllKey = \`uv:product:\${productId}:\${day}\`;
  await redis
    .multi()
    .lrem(listKey, 0, String(productId)) // remove old position
    .lpush(listKey, String(productId))   // put at the front
    .ltrim(listKey, 0, 19)               // keep 20
    .expire(listKey, 60 * 60 * 24 * 30)
    .pfadd(hllKey, String(userId))
    .expire(hllKey, 60 * 60 * 48)
    .exec();
}

export const uniqueVisitors = (productId: number, day: string) =>
  redis.pfcount(\`uv:product:\${productId}:\${day}\`);`,
      },
      explanation: t('`MULTI` بيبعت كل الـ commands مرة واحدة وبينفذهم ورا بعض atomically. الـ HyperLogLog بيعد ملايين visitors بخطأ ~0.81% في 12KB بس.', '`MULTI` sends all commands at once and executes them atomically. HyperLogLog counts millions of visitors with ~0.81% error in just 12 KB.'),
    },
  ],
  interview: [
    {
      q: t('Redis single-threaded، إزاي بيخدم 100 ألف request في الثانية؟', 'Redis is single-threaded; how does it serve 100k requests per second?'),
      a: t("لأن كل command بيشتغل على الـ RAM وبياخد microseconds، ومفيش locks ولا context switching. الـ I/O بيتعمل بـ event loop (epoll) وفي Redis 6+ بـ I/O threads. الـ bottleneck عادة الـ network مش الـ CPU. العيب: أي command O(n) بطيء بيوقف الكل.", "Each command works on RAM in microseconds with no locks or context switching. I/O is multiplexed with an event loop (epoll), plus I/O threads in Redis 6+. The bottleneck is usually the network, not CPU. The downside: any slow O(n) command blocks everyone."),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('صمم rate limiter: 100 request في الدقيقة لكل user باستخدام Redis.', 'Design a 100-requests-per-minute-per-user rate limiter with Redis.'),
      a: t("أبسط حل fixed window: `INCR rl:{user}:{minute}` و`EXPIRE` 60 لو القيمة 1، ولو > 100 ارفض بـ 429. عيبه burst عند حدود الدقيقة. أدق حل sliding window log بـ sorted set: `ZREMRANGEBYSCORE` للأقدم من 60 ثانية، `ZADD` الـ timestamp، `ZCARD` — جوه Lua script أو MULTI عشان يبقى atomic. التفاصيل والـ token bucket في [[scalability]].", "Simplest: fixed window — `INCR rl:{user}:{minute}`, `EXPIRE` 60 when the value is 1, reject with 429 if > 100. Weakness: bursts at window edges. More accurate: a sliding-window log in a sorted set — `ZREMRANGEBYSCORE` older than 60 s, `ZADD` the timestamp, `ZCARD` — inside a Lua script or MULTI for atomicity. Token bucket details are in [[scalability]]."),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('Redis كـ cache ولا كـ primary database؟', 'Redis as a cache or as a primary database?'),
      a: t("كـ cache: `allkeys-lfu`، من غير persistence، ولو وقع بنقرا من الـ DB. كـ primary store (sessions، queues، leaderboards): `noeviction`، AOF، replicas مع Sentinel أو managed service، وتقبل إن الـ dataset لازم يكفي في الـ RAM وإن الـ async replication ممكن تخسر آخر writes وقت الـ failover.", "As a cache: `allkeys-lfu`, no persistence, fall back to the DB if it dies. As a primary store (sessions, queues, leaderboards): `noeviction`, AOF, replicas with Sentinel or a managed service, accepting that the dataset must fit in RAM and async replication can lose the last writes on failover."),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['caching-messaging-caching-fundamentals', 'caching-messaging-cache-aside', 'caching-messaging-brokers', 'scalability-scaling', 'laravel', 'node'],
  realWorld: [
    t('Twitter استخدم Redis lists لتخزين الـ home timeline لكل user في الـ memory.', 'Twitter used Redis lists to keep every user’s home timeline in memory.'),
    t('GitHub و Stack Overflow بيستخدموا Redis للـ caching والـ rate limiting والـ background job queues.', 'GitHub and Stack Overflow use Redis for caching, rate limiting and background job queues.'),
    t('ألعاب الموبايل بتستخدم sorted sets للـ leaderboards العالمية بملايين اللاعبين.', 'Mobile games use sorted sets for global leaderboards with millions of players.'),
  ],
};

export default lesson;
