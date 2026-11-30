import { t, p, h, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-write-strategies',
  title: t('استراتيجيات الكتابة: Read-Through و Write-Through و Write-Behind', 'Write Strategies: Read-Through, Write-Through and Write-Behind'),
  summary: t(
    'الـ cache-aside مش الطريقة الوحيدة. هنقارن read-through، write-through، write-behind (write-back)، write-around و refresh-ahead: مين بيكتب فين، إمتى، وإيه اللي ممكن يضيع.',
    'Cache-aside is not the only option. We compare read-through, write-through, write-behind (write-back), write-around and refresh-ahead: who writes where, when, and what can be lost.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الـ Caching', 'Caching'),
  prerequisites: ['caching-messaging-cache-aside'],
  objectives: [
    t('تفرق بين الـ caching patterns الخمسة حسب مسار القراءة والكتابة', 'Distinguish the five caching patterns by their read and write paths'),
    t('تبني read-through و write-through cache layer في TypeScript', 'Build read-through and write-through cache layers in TypeScript'),
    t('تطبق write-behind لعدادات عالية الكتابة مع flush دوري للـ DB', 'Apply write-behind to high-write counters with periodic DB flushes'),
    t('تختار الـ pattern المناسب حسب الـ consistency والـ durability المطلوبين', 'Choose a pattern based on the required consistency and durability'),
  ],
  sections: [
    sec('overview', t('الخريطة الكاملة', 'The full map'), [
      p(
        "بص، أي caching pattern بيجاوب على سؤالين: **مين بيملا الـ cache في القراءة؟** و **الكتابة بتروح فين الأول؟** في [[caching-messaging-cache-aside]] الـ app هو اللي بيعمل كل حاجة. هنا هنشوف البدائل اللي بتنقل المسؤولية دي لطبقة الـ cache نفسها أو بتغير ترتيب الكتابة.",
        "Every caching pattern answers two questions: **who fills the cache on reads?** and **where does a write go first?** In [[caching-messaging-cache-aside]] the app does everything. Here we look at alternatives that move that responsibility into the cache layer itself or change the write order.",
      ),
      table(
        [t('الـ Pattern', 'Pattern'), t('القراءة', 'Read path'), t('الكتابة', 'Write path'), t('أهم خطر', 'Main risk')],
        ['Cache-aside', t('الـ app يملا وقت الـ miss', 'App fills on miss'), t('DB ثم DEL', 'DB then DEL'), t('stale window قصير', 'Short stale window')],
        ['Read-through', t('الـ cache layer يجيب من الـ DB بنفسه', 'Cache layer loads from DB itself'), t('أي حاجة (غالباً مع write-through)', 'Any (often paired with write-through)'), t('loader واحد لكل نوع', 'One loader per type')],
        ['Write-through', t('من الـ cache', 'From cache'), t('cache + DB في نفس العملية (synchronous)', 'Cache + DB in the same operation (synchronous)'), t('latency أعلى للكتابة', 'Higher write latency')],
        ['Write-behind', t('من الـ cache', 'From cache'), t('cache الأول، الـ DB بعدين async', 'Cache first, DB later asynchronously'), t('ضياع data لو الـ cache وقع', 'Data loss if cache dies')],
        ['Write-around', t('cache-aside عادي', 'Normal cache-aside'), t('DB بس، الـ cache مايتلمسش', 'DB only, cache untouched'), t('أول قراءة بعد الكتابة miss', 'First read after write misses')],
        ['Refresh-ahead', t('الـ cache يجدد قبل الـ expiry', 'Cache refreshes before expiry'), '—', t('تجديد keys محدش هيطلبها', 'Refreshing keys nobody will read')],
      ),
      tip(
        "في الواقع أغلب الـ systems بتخلط: cache-aside للـ product pages، write-behind للـ view counters، و refresh-ahead للـ homepage. مفيش pattern واحد للـ app كله.",
        "In practice most systems mix them: cache-aside for product pages, write-behind for view counters, refresh-ahead for the homepage. There is no single pattern for the whole app.",
      ),
    ]),
    sec('read-through', t('Read-Through: الـ cache هو اللي بيجيب', 'Read-through: the cache does the loading'), [
      p(
        "في الـ **read-through** الـ app بيكلم الـ cache بس، ومابيعرفش حاجة عن الـ DB. الـ cache layer متسجل فيها **loader** لكل نوع بيانات، ولما يحصل miss هي اللي بتنادي الـ loader وتخزن النتيجة. الفرق عن cache-aside مش في الـ flow (هو نفسه تقريباً) لكن في **مكان الكود**: الـ logic اتجمعت في مكان واحد بدل ما تبقى متكررة في كل service.",
        "In **read-through** the app talks only to the cache and knows nothing about the DB. The cache layer has a **loader** registered per data type, and on a miss it calls the loader and stores the result. The difference from cache-aside is not the flow (nearly identical) but **where the code lives**: the logic is centralised instead of repeated in every service.",
      ),
      code('typescript', `
        type Loader<T> = (id: string) => Promise<T | null>;

        export class ReadThroughCache<T> {
          constructor(
            private redis: Redis,
            private prefix: string,
            private loader: Loader<T>,
            private ttlSec = 600,
          ) {}

          async get(id: string): Promise<T | null> {
            const key = \`\${this.prefix}:\${id}\`;
            const hit = await this.redis.get(key);
            if (hit !== null) return JSON.parse(hit) as T;

            const value = await this.loader(id);          // the cache owns the DB call
            if (value !== null) {
              await this.redis.set(key, JSON.stringify(value), 'EX', this.ttlSec);
            }
            return value;
          }
        }

        // Wiring happens once:
        export const products = new ReadThroughCache<Product>(
          redis, 'shop:v1:product',
          (id) => db.product.findUnique({ where: { id } }),
        );

        // Callers never see the database:
        const p = await products.get('42');
      `, {
        notes: [
          [14, 'الـ loader بيتنادى من جوه الـ cache، مش من الـ controller.', 'The loader is invoked from inside the cache, not from the controller.'],
          [22, 'التسجيل بيحصل مرة واحدة؛ أي service عايز منتج بيستخدم `products.get`.', 'Registration happens once; every service that needs a product calls `products.get`.'],
        ],
      }),
      p(
        "ده نفس اللي بيعمله `Cache::remember` في Laravel لما تلفه في repository، ونفس فكرة الـ `LoadingCache` في مكتبة Caffeine في Java. وفي المكتبات الجاهزة زي `cache-manager` في Node بتلاقي `wrap(key, fn, ttl)` بنفس المعنى.",
        "This is what `Cache::remember` does when you wrap it in a repository in Laravel, and the same idea as Caffeine's `LoadingCache` in Java. Libraries like `cache-manager` in Node offer `wrap(key, fn, ttl)` with the same meaning.",
      ),
    ]),
    sec('write-through', t('Write-Through: اكتب في الاتنين مع بعض', 'Write-through: write both together'), [
      p(
        "في الـ **write-through** كل كتابة بتعدي على الـ cache layer، وهي بتكتب في الـ DB **وفي** الـ cache قبل ما ترد على الـ caller. النتيجة: الـ cache دايماً سخن (warm) وفيه آخر قيمة، فالقراءة بعد الكتابة مباشرة hit. التمن: كل write بقى أبطأ لأنه بيستنى عمليتين.",
        "In **write-through** every write goes through the cache layer, which writes to the DB **and** the cache before responding. Result: the cache is always warm with the latest value, so a read right after a write is a hit. The price: every write is slower because it waits for two operations.",
      ),
      diagram(t(`
        sequenceDiagram
          participant A as App
          participant C as Cache layer
          participant D as Database
          A->>C: save product 42
          C->>D: UPDATE products ... (transaction)
          D-->>C: OK
          C->>C: SET product:42 القيمة الجديدة
          C-->>A: تمام
          A->>C: get product 42
          C-->>A: hit فوراً
      `, `
        sequenceDiagram
          participant A as App
          participant C as Cache layer
          participant D as Database
          A->>C: save product 42
          C->>D: UPDATE products ... (transaction)
          D-->>C: OK
          C->>C: SET product:42 new value
          C-->>A: done
          A->>C: get product 42
          C-->>A: immediate hit
      `)),
      code('typescript', `
        export class ProductStore {
          constructor(private redis: Redis, private db: PrismaClient) {}

          async save(id: string, patch: Partial<Product>): Promise<Product> {
            // 1) the database is the source of truth, so it goes first
            const saved = await this.db.product.update({ where: { id }, data: patch });

            // 2) then the cache, with the value the DB actually stored
            try {
              await this.redis.set(\`shop:v1:product:\${id}\`, JSON.stringify(saved), 'EX', 3600);
            } catch (err) {
              // the DB write succeeded; never fail the request because of the cache
              await this.redis.del(\`shop:v1:product:\${id}\`).catch(() => {});
              logger.warn({ err, id }, 'write-through cache update failed');
            }
            return saved;
          }
        }
      `, {
        notes: [
          [6, 'بنكتب في الـ DB الأول. لو عكسنا وفشلت الـ DB، الـ cache هيبقى فيه قيمة عمرها ما اتحفظت.', 'Write the DB first. If reversed and the DB fails, the cache would hold a value that was never persisted.'],
          [10, 'بنخزن الـ row اللي رجع من الـ DB (فيه `updatedAt` وأي default)، مش الـ patch.', 'Store the row returned by the DB (with `updatedAt` and defaults), not the patch.'],
          [13, 'لو الـ SET فشل نحاول نمسح عشان مانسيبش قيمة قديمة.', 'If SET fails we try to delete so no stale value remains.'],
        ],
      }),
      warn(
        "الـ write-through مع requests متزامنة ممكن يعمل نفس الـ race بتاع \"SET بعد الكتابة\": request A كتب 100 و request B كتب 120، بس الـ SET بتاع A وصل Redis متأخر فالـ cache فيه 100. الحل: version number في القيمة وتكتب بـ Lua script يرفض أي version أقدم، أو ترجع لـ DEL بدل SET.",
        "Write-through under concurrency can hit the same race as \"SET after write\": request A writes 100, request B writes 120, but A's SET reaches Redis last so the cache holds 100. Fix: store a version number and write via a Lua script that rejects older versions, or fall back to DEL instead of SET.",
      ),
      code('typescript', `
        // Only overwrite if the incoming version is newer (atomic in Redis)
        const SET_IF_NEWER = \`
          local cur = redis.call('HGET', KEYS[1], 'v')
          if cur and tonumber(cur) >= tonumber(ARGV[1]) then return 0 end
          redis.call('HSET', KEYS[1], 'v', ARGV[1], 'data', ARGV[2])
          redis.call('EXPIRE', KEYS[1], ARGV[3])
          return 1
        \`;
        await redis.eval(SET_IF_NEWER, 1, key, saved.version, JSON.stringify(saved), 3600);
      `, {
        notes: [[4, 'لو الـ version الموجود أحدث أو مساوي، نتجاهل الكتابة المتأخرة.', 'If the stored version is newer or equal, ignore the late write.']],
      }),
    ]),
    sec('write-behind', t('Write-Behind (Write-Back): الـ cache الأول والـ DB بعدين', 'Write-behind (write-back): cache now, DB later'), [
      p(
        "في الـ **write-behind** الكتابة بتروح للـ cache بس، والـ caller بياخد رد فوراً. بعدين process في الخلفية بيجمع التغييرات و**يعمل flush** للـ DB على دفعات. ده بيدي write throughput خرافي لأن الـ DB بتشوف UPDATE واحد كل 10 ثواني بدل 10,000 في الثانية. وكمان بيعمل **coalescing**: لو نفس الـ key اتغير 50 مرة، بنكتب آخر قيمة بس.",
        "In **write-behind** a write goes only to the cache and the caller gets an immediate response. A background process later collects changes and **flushes** them to the DB in batches. Write throughput becomes enormous because the DB sees one UPDATE every 10 seconds instead of 10,000 per second. It also **coalesces**: if one key changed 50 times, only the last value is written.",
      ),
      diagram(t(`
        flowchart LR
          U["Users: 10k views/sec"] --> A["API"]
          A -->|"HINCRBY views 42 1"| R[("Redis")]
          W["Flusher كل 10 ثواني"] -->|"GETDEL / RENAME"| R
          W -->|"UPDATE batch واحد"| D[("PostgreSQL")]
      `, `
        flowchart LR
          U["Users: 10k views/sec"] --> A["API"]
          A -->|"HINCRBY views 42 1"| R[("Redis")]
          W["Flusher every 10 s"] -->|"GETDEL / RENAME"| R
          W -->|"single batched UPDATE"| D[("PostgreSQL")]
      `)),
      h('مثال: عداد المشاهدات', 'Example: a view counter'),
      code('typescript', `
        // Hot path: O(1) in Redis, no DB touch
        export async function recordView(postId: string) {
          await redis.hincrby('views:pending', postId, 1);
        }

        // Background flusher (one instance, e.g. a BullMQ repeatable job)
        export async function flushViews() {
          const batchKey = \`views:flushing:\${Date.now()}\`;
          try {
            await redis.rename('views:pending', batchKey);   // atomic swap: new views go to a fresh hash
          } catch {
            return; // ERR no such key -> nothing to flush
          }
          const counts = await redis.hgetall(batchKey);     // { "42": "1830", "77": "12" }
          const ids = Object.keys(counts);
          if (ids.length === 0) return;

          await db.$executeRaw\`
            UPDATE posts AS p SET views = p.views + v.delta
            FROM (SELECT unnest(\${ids}::bigint[]) AS id, unnest(\${ids.map((i) => +counts[i])}::int[]) AS delta) v
            WHERE p.id = v.id\`;
          await redis.del(batchKey);                        // delete only after the DB commit
        }
      `, {
        notes: [
          [3, 'الـ request بيخلص في أقل من ميلي ثانية.', 'The request completes in under a millisecond.'],
          [10, '`RENAME` atomic: أي `HINCRBY` بعده بيروح hash جديد، فمفيش view بيضيع بين القراءة والمسح.', '`RENAME` is atomic: any `HINCRBY` after it lands in a new hash, so no view is lost between read and delete.'],
          [18, 'UPDATE واحد لكل الـ posts بدل آلاف.', 'One UPDATE for all posts instead of thousands.'],
          [22, 'لو الـ DB فشلت، الـ batch key لسه موجود ونقدر نعيد المحاولة.', 'If the DB fails, the batch key still exists and can be retried.'],
        ],
      }),
      p(
        "في Laravel نفس الفكرة: `Redis::hincrby` في الـ controller، و command بيتشغل من الـ scheduler كل دقيقة (`Schedule::command('views:flush')->everyMinute()->withoutOverlapping()`) يعمل `rename` ويحدث الـ DB.",
        "In Laravel it is the same idea: `Redis::hincrby` in the controller and a command run by the scheduler every minute (`Schedule::command('views:flush')->everyMinute()->withoutOverlapping()`) that does the `rename` and updates the DB.",
      ),
      warn(
        "الـ write-behind معناه إن الـ cache بقى **مصدر الحقيقة مؤقتاً**. لو Redis وقع قبل الـ flush، التغييرات دي راحت. عشان كده بنستخدمه بس للبيانات اللي ضياع ثواني منها مقبول (views، likes counters، last-seen) — **عمرك ما** تستخدمه لرصيد محفظة أو order. ولو لازم، فعّل AOF بـ `appendfsync everysec` واقبل إن ثانية ممكن تضيع.",
        "Write-behind means the cache is **temporarily the source of truth**. If Redis dies before the flush, those changes are gone. So use it only where losing a few seconds is acceptable (views, like counters, last-seen) — **never** for wallet balances or orders. If you must, enable AOF with `appendfsync everysec` and accept losing up to a second.",
      ),
    ]),
    sec('around-ahead', t('Write-Around و Refresh-Ahead', 'Write-around and refresh-ahead'), [
      p(
        "الـ **write-around**: الكتابة بتروح للـ DB بس، والـ cache مابيتلمسش خالص (ولا حتى DEL)، وبيعتمد على الـ TTL. مفيد للبيانات اللي بتتكتب كتير وبتتقرا نادراً بعد الكتابة — زي الـ logs أو الـ audit events — عشان ماتملاش الـ cache بحاجات محدش هيطلبها. لكن لو البيانات بتتقرا، الـ stale window = الـ TTL كله.",
        "**Write-around**: writes go only to the DB and the cache is not touched at all (not even DEL), relying on TTL. Useful for data written often but rarely read right after — logs or audit events — so the cache is not flooded with entries nobody requests. But if the data is read, the staleness window equals the whole TTL.",
      ),
      p(
        "الـ **refresh-ahead**: الـ cache بيجدد الـ key **قبل** ما ينتهي لو حد طلبه في آخر جزء من عمره. مثلاً TTL = 60 ثانية، ولو جالك request والـ TTL الباقي أقل من 10 ثواني، رجّع القيمة الحالية فوراً وشغّل refresh في الخلفية. النتيجة: الـ users الـ hot keys عمرهم ما بيشوفوا miss. ده قريب جداً من `stale-while-revalidate` في HTTP ([[caching-messaging-http-cdn]]) ومن الحماية من الـ stampede ([[caching-messaging-stampede]]).",
        "**Refresh-ahead**: the cache renews a key **before** it expires if it is requested late in its life. For example TTL = 60 s; if a request arrives with less than 10 s left, return the current value immediately and trigger a background refresh. Hot keys never show a miss to users. This is very close to HTTP `stale-while-revalidate` ([[caching-messaging-http-cdn]]) and to stampede protection ([[caching-messaging-stampede]]).",
      ),
      code('typescript', `
        export async function getWithRefreshAhead<T>(key: string, ttl: number, load: () => Promise<T>) {
          const [raw, remaining] = await redis.multi().get(key).ttl(key).exec().then((r) => r!.map(([, v]) => v));
          if (raw !== null) {
            if ((remaining as number) < ttl * 0.2) {
              // fire-and-forget refresh, guarded so only one caller does it
              void redis.set(\`\${key}:refreshing\`, '1', 'EX', 10, 'NX').then(async (ok) => {
                if (ok) await redis.set(key, JSON.stringify(await load()), 'EX', ttl);
              });
            }
            return JSON.parse(raw as string) as T;
          }
          const fresh = await load();
          await redis.set(key, JSON.stringify(fresh), 'EX', ttl);
          return fresh;
        }
      `, {
        notes: [
          [4, 'لو فاضل أقل من 20% من الـ TTL، نجدد في الخلفية.', 'With less than 20% of TTL left, refresh in the background.'],
          [6, '`NX` بيضمن إن instance واحد بس هو اللي يجدد.', '`NX` ensures only one instance performs the refresh.'],
          [10, 'الـ caller بياخد القيمة الحالية فوراً من غير ما يستنى.', 'The caller gets the current value immediately without waiting.'],
        ],
      }),
    ]),
    sec('choosing', t('تختار إزاي؟', 'How to choose'), [
      table(
        [t('السيناريو', 'Scenario'), t('الـ Pattern', 'Pattern'), t('ليه', 'Why')],
        [t('صفحة منتج، reads أكتر بكتير من writes', 'Product page, reads far exceed writes'), 'Cache-aside', t('بسيط ويستحمل وقوع Redis', 'Simple, survives Redis outages')],
        [t('Profile بيتعدل وبيتعرض فوراً للـ user', 'Profile edited and shown to the user immediately'), 'Write-through', t('read-your-writes من الـ cache', 'Read-your-writes from the cache')],
        [t('views / likes / online counters', 'Views / likes / online counters'), 'Write-behind', t('بيحمي الـ DB من آلاف الـ writes', 'Shields the DB from thousands of writes')],
        [t('Audit log أو events نادراً بتتقرا', 'Audit log or rarely-read events'), 'Write-around', t('مايلوثش الـ cache', 'Does not pollute the cache')],
        [t('Homepage أو config بيتطلب كل ثانية', 'Homepage or config requested every second'), 'Refresh-ahead', t('صفر misses للـ hot keys', 'Zero misses on hot keys')],
        [t('رصيد، دفع، مخزون', 'Balance, payments, inventory'), t('مفيش cache للكتابة؛ الـ DB هي الحكم', 'No write caching; the DB decides'), t('الـ correctness أهم من السرعة', 'Correctness beats speed')],
      ),
      ol(
        ["اسأل: **لو الـ cache اتمسح دلوقتي، هخسر data؟** لو آه، انت في write-behind ولازم تقبل ده صراحة.", "Ask: **if the cache were wiped right now, would I lose data?** If yes, you are in write-behind and must accept that explicitly."],
        ["اسأل: **الـ user لازم يشوف كتابته فوراً؟** لو آه، write-through أو DEL + قراءة من الـ primary.", "Ask: **must users see their own write immediately?** If yes, write-through or DEL + read from the primary."],
        ["اسأل: **نسبة القراءة للكتابة كام؟** لو قريبة من 1:1، الـ cache غالباً مش هيفيد أصلاً.", "Ask: **what is the read/write ratio?** If it is near 1:1, a cache probably will not help at all."],
      ),
      mistake(
        "تستخدم write-behind لـ stock المخزون عشان \"الـ DB مش مستحملة\". لما Redis يعمل failover لـ replica متأخرة، هتبيع منتجات مش موجودة. للمخزون استخدم `UPDATE ... SET qty = qty - 1 WHERE qty > 0` في الـ DB أو reservation system.",
        "Using write-behind for inventory stock because \"the DB can't cope\". When Redis fails over to a lagging replica you will sell items that do not exist. For stock use `UPDATE ... SET qty = qty - 1 WHERE qty > 0` in the DB or a reservation system.",
      ),
      mistake(
        "تكتب في الـ cache الأول وبعدين الـ DB في write-through. لو الـ DB رفضت (constraint violation)، الـ cache فيه قيمة غلط لحد ما الـ TTL يخلص.",
        "Writing the cache first and the DB second in write-through. If the DB rejects the write (constraint violation), the cache holds a wrong value until the TTL expires.",
      ),
      best(
        "حط TTL على كل key حتى في write-through. الـ TTL هو شبكة الأمان اللي بتصلح أي bug في الـ invalidation لوحدها ([[caching-messaging-invalidation]]).",
        "Put a TTL on every key even with write-through. TTL is the safety net that self-heals any invalidation bug ([[caching-messaging-invalidation]]).",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الفرق الأساسي بين cache-aside و read-through؟', 'What is the core difference between cache-aside and read-through?'),
      options: [t('read-through أسرع دايماً', 'Read-through is always faster'), t('في read-through الـ cache layer هي اللي بتنادي الـ DB مش الـ app', 'In read-through the cache layer calls the DB, not the app'), t('cache-aside مالوش TTL', 'Cache-aside has no TTL'), t('read-through بيكتب في الـ DB', 'Read-through writes to the DB')],
      answer: 1,
      explanation: t('الـ flow تقريباً واحد؛ الفرق إن الـ loading logic اتنقلت جوه الـ cache layer.', 'The flow is nearly the same; the loading logic moves inside the cache layer.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي pattern ممكن يضيّع بيانات لو Redis وقع؟', 'Which pattern can lose data if Redis crashes?'),
      options: ['Write-through', 'Write-around', 'Write-behind', 'Cache-aside'],
      answer: 2,
      explanation: t('في write-behind التغييرات بتكون في الـ cache بس لحد الـ flush الجاي.', 'In write-behind changes live only in the cache until the next flush.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنعمل `RENAME` للـ hash قبل ما نقراه في الـ flusher؟', 'Why does the flusher `RENAME` the hash before reading it?'),
      options: [t('عشان أسرع من HGETALL', 'It is faster than HGETALL'), t('عشان الـ increments الجديدة تروح hash جديد ومانضيعهاش وقت المسح', 'So new increments land in a fresh hash and are not lost on delete'), t('عشان نغير الـ TTL', 'To change the TTL'), t('Redis بيطلب كده', 'Redis requires it')],
      answer: 1,
      explanation: t('من غيره: HGETALL ثم DEL ممكن يمسح increments حصلت بينهم.', 'Without it, HGETALL followed by DEL can erase increments that happened in between.'),
      difficulty: 'advanced',
    },
    {
      q: t('الـ refresh-ahead أقرب لإيه في HTTP caching؟', 'Refresh-ahead is closest to which HTTP caching feature?'),
      options: ['no-store', 'stale-while-revalidate', 'ETag', 'Vary'],
      answer: 1,
      explanation: t('الاتنين بيرجعوا القيمة الحالية فوراً ويجددوا في الخلفية.', 'Both return the current value immediately and refresh in the background.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Write-behind لـ "last seen" في Laravel', 'Write-behind "last seen" in Laravel'),
      difficulty: 'intermediate',
      requirements: [
        t('Middleware يسجل `last_seen_at` لكل user في Redis hash من غير ما يلمس الـ DB', 'A middleware records each user’s `last_seen_at` in a Redis hash without touching the DB'),
        t('Command `presence:flush` يعمل swap atomic ويحدث الـ users في query واحدة لكل 500', 'A `presence:flush` command performs an atomic swap and updates users in one query per 500'),
        t('يتشغل كل دقيقة من غير overlap', 'Runs every minute without overlapping'),
      ],
      hints: [t('`Redis::rename` و `Redis::hgetall` و `DB::table()->upsert` أو CASE WHEN', '`Redis::rename`, `Redis::hgetall`, and `DB::table()->upsert` or CASE WHEN')],
      solution: {
        lang: 'php',
        code: `// app/Http/Middleware/TrackLastSeen.php
public function handle(Request $request, Closure $next): Response
{
    if ($id = $request->user()?->id) {
        Redis::hset('presence:pending', $id, now()->timestamp);  // last write wins = coalescing
    }
    return $next($request);
}

// app/Console/Commands/FlushPresence.php
public function handle(): void
{
    $batch = 'presence:flushing:'.now()->timestamp;
    try {
        Redis::rename('presence:pending', $batch);
    } catch (\\Throwable) {
        return; // nothing pending
    }

    collect(Redis::hgetall($batch))->chunk(500, true)->each(function ($chunk) {
        $cases = $chunk->map(fn ($ts, $id) => 'WHEN '.(int) $id.' THEN to_timestamp('.(int) $ts.')')->implode(' ');
        DB::update('UPDATE users SET last_seen_at = CASE id '.$cases.' END WHERE id IN ('.$chunk->keys()->map(fn ($i) => (int) $i)->implode(',').')');
    });

    Redis::del($batch);
}

// routes/console.php (Laravel 11+)
Schedule::command('presence:flush')->everyMinute()->withoutOverlapping();`,
      },
      explanation: t('الـ HSET بيعمل coalescing طبيعي: لو الـ user عمل 300 request في الدقيقة، بنكتب صف واحد. الـ casts لـ int بتمنع SQL injection في الـ raw query.', 'HSET coalesces naturally: 300 requests per minute from one user become one row update. The int casts prevent SQL injection in the raw query.'),
    },
  ],
  interview: [
    {
      q: t('قارن write-through و write-behind.', 'Compare write-through and write-behind.'),
      a: t("الاتنين بيخلوا الـ cache فيه آخر قيمة. write-through بيكتب في الـ DB والـ cache synchronously قبل الرد: durable وبسيط بس الكتابة أبطأ. write-behind بيكتب في الـ cache ويرد فوراً، والـ DB بتتحدث على دفعات async: throughput عالي جداً و coalescing، بس فيه خطر ضياع data لو الـ cache وقع قبل الـ flush، وفيه eventual consistency مع أي حد بيقرا من الـ DB مباشرة (reports مثلاً). بستخدم write-behind بس للبيانات اللي ضياعها مقبول.", "Both keep the cache holding the latest value. Write-through writes DB and cache synchronously before responding: durable and simple but slower writes. Write-behind writes the cache and responds immediately while the DB is updated asynchronously in batches: very high throughput and coalescing, but risk of data loss if the cache dies before flushing, and eventual consistency for anything reading the DB directly (reports). I use write-behind only for loss-tolerant data."),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي تقلل خطر الضياع في write-behind؟', 'How would you reduce loss risk in write-behind?')],
    },
    {
      q: t('عندك endpoint بيسجل 20 ألف "like" في الثانية والـ DB مش مستحملة. تصمم إيه؟', 'An endpoint records 20k likes per second and the DB cannot keep up. What do you design?'),
      a: t("أفصل حاجتين: **مين عمل like** (لازم يبقى durable و unique) و**العدد** (ممكن يبقى تقريبي لثواني). العدد: `HINCRBY` في Redis + flusher كل 5 ثواني يعمل batch UPDATE (write-behind). الـ likes نفسها: أبعتها لـ queue/Kafka وconsumer يعمل bulk insert بـ `ON CONFLICT DO NOTHING` على (user_id, post_id). وعشان الـ user يشوف الـ like بتاعه فوراً، أحفظه في Redis set `liked:{user}`. كده الـ DB بتشوف آلاف rows في batch واحد بدل 20 ألف transaction.", "Separate two things: **who liked** (must be durable and unique) and **the count** (may be approximate for seconds). Count: `HINCRBY` in Redis + a flusher every 5 s doing a batched UPDATE (write-behind). Likes themselves: send to a queue/Kafka and have a consumer bulk-insert with `ON CONFLICT DO NOTHING` on (user_id, post_id). So users see their own like instantly, keep a Redis set `liked:{user}`. The DB now sees thousands of rows per batch instead of 20k transactions."),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('في write-through، تكتب في الـ cache الأول ولا الـ DB الأول؟ ليه؟', 'In write-through, cache first or DB first? Why?'),
      a: t("الـ DB الأول لأنها مصدر الحقيقة. لو كتبت الـ cache الأول والـ DB رفضت أو الـ process مات، الـ cache هيعرض قيمة عمرها ما اتحفظت. ولو الـ DB نجحت والـ cache فشل، أعمل DEL أو أسيب الـ TTL يصلح، ومافشلش الـ request.", "DB first because it is the source of truth. If you write the cache first and the DB rejects it or the process dies, the cache shows a value that was never persisted. If the DB succeeds and the cache fails, DEL the key or let the TTL heal it, and do not fail the request."),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['caching-messaging-cache-aside', 'caching-messaging-invalidation', 'caching-messaging-stampede', 'caching-messaging-redis', 'laravel'],
  realWorld: [
    t('YouTube و Reddit بيعدوا الـ views والـ votes في memory ويعملوا flush على دفعات (write-behind)، وده سبب إن العدد بيتأخر شوية.', 'YouTube and Reddit count views and votes in memory and flush in batches (write-behind) — which is why counts lag slightly.'),
    t('الـ CPU caches وأنظمة الـ file systems (page cache) بتستخدم write-back أصلاً، ودي جذور الاسم.', 'CPU caches and file-system page caches use write-back natively — the origin of the term.'),
    t('Amazon DynamoDB Accelerator (DAX) بيقدم read-through و write-through جاهزين قدام DynamoDB.', 'Amazon DynamoDB Accelerator (DAX) offers read-through and write-through out of the box in front of DynamoDB.'),
  ],
};

export default lesson;
