import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-invalidation',
  title: t('Cache Invalidation والـ TTL والـ Consistency', 'Cache Invalidation, TTL and Consistency'),
  summary: t(
    '"There are only two hard things in Computer Science: cache invalidation and naming things." هنفهم ليه، وإزاي نختار TTL، ونعمل invalidation بالـ events والـ versioning والـ tags، ونتعامل مع الـ race conditions.',
    'Cache invalidation is famously one of the hard problems. Learn why, how to choose TTLs, how to invalidate with events, versioning and tags, and how to handle race conditions.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الـ Caching', 'Caching'),
  prerequisites: ['caching-messaging-write-strategies'],
  objectives: [
    t('تختار TTL مناسب حسب قد إيه الداتا ممكن تبقى قديمة', 'Choose a TTL based on how stale the data may be'),
    t('تطبق invalidation بالـ delete و versioned keys و tags', 'Apply invalidation by delete, versioned keys and tags'),
    t('تفهم الـ race بين القراية والكتابة وإزاي تقلله', 'Understand the read/write race and how to reduce it'),
    t('تعمل invalidation عبر instances كتير بالـ events', 'Invalidate across many instances with events'),
  ],
  sections: [
    sec('why-hard', t('ليه الـ Invalidation صعب؟', 'Why is invalidation hard?'), [
      p(
        'بص، أول ما تعمل cache بقى عندك **نسختين** من نفس الحقيقة: الـ DB والـ cache. أي كتابة لازم توصل للاتنين، ومفيش transaction بتجمعهم. لو حصل crash بين الخطوتين أو اتنين requests اتداخلوا، الـ cache هيفضل شايل قيمة غلط — ومحدش هيعرف.',
        'The moment you cache, you hold **two copies** of the same truth: the DB and the cache. Every write must reach both, and no transaction spans them. If a crash happens between the steps or two requests interleave, the cache keeps a wrong value — and nobody notices.',
      ),
      p(
        'السؤال الأهم مش "إزاي أخلي الـ cache دايماً صح" — ده مستحيل تقريباً من غير تكلفة. السؤال: **"قد إيه الداتا دي مسموح تبقى قديمة؟"**. سعر منتج: دقيقة مقبولة. رصيد محفظة: ولا ثانية — ماتعملوش cache أصلاً أو اقراه من الـ DB وقت الدفع.',
        'The key question is not "how do I keep the cache always correct" — that is nearly impossible without cost. It is **"how stale may this data be?"**. A product price: a minute is fine. A wallet balance: not a second — do not cache it, or read from the DB at payment time.',
      ),
      table(
        [t('الداتا', 'Data'), t('الـ staleness المقبولة', 'Acceptable staleness'), t('الاستراتيجية', 'Strategy')],
        [t('صفحة "عن الشركة"', '"About us" page'), t('ساعات', 'Hours'), t('TTL طويل + purge يدوي', 'Long TTL + manual purge')],
        [t('كتالوج المنتجات', 'Product catalogue'), t('ثواني لدقيقة', 'Seconds to a minute'), t('TTL قصير + delete عند التعديل', 'Short TTL + delete on update')],
        [t('بروفايل المستخدم', 'User profile'), t('صفر بعد ما هو نفسه يعدل', 'Zero after the user edits it'), t('delete عند الكتابة + read-your-writes', 'Delete on write + read-your-writes')],
        [t('المخزون وقت الـ checkout', 'Stock at checkout'), t('صفر', 'Zero'), t('اقرا من الـ DB بـ lock', 'Read from DB with a lock')],
      ),
    ]),
    sec('ttl', t('الـ TTL: شبكة الأمان', 'TTL: the safety net'), [
      p(
        'الـ **TTL** (Time To Live) بيضمن إن أي غلطة في الـ invalidation ليها عمر محدود. حتى لو عندك invalidation بالـ events، حط TTL دايماً. وضيف **jitter** (عشوائية صغيرة) عشان آلاف الـ keys اللي اتعملت مع بعض متنتهيش مع بعض.',
        'A **TTL** (time to live) guarantees any invalidation bug has a bounded lifetime. Even with event-based invalidation, always set a TTL. Add **jitter** (small randomness) so thousands of keys created together do not expire together.',
      ),
      code('typescript', `
        const BASE_TTL = 300; // 5 minutes

        function ttlWithJitter(base = BASE_TTL) {
          const jitter = Math.floor(base * 0.1 * Math.random());
          return base + jitter;
        }

        await redis.set(\`product:\${id}\`, JSON.stringify(product), 'EX', ttlWithJitter());
      `, {
        notes: [
          [4, 'لحد 10% زيادة عشوائية — الـ expiries بتتوزع على 30 ثانية بدل لحظة واحدة.', 'Up to 10% random extra — expiries spread over 30 seconds instead of one instant.'],
          [8, '`EX` بالثواني. الـ key والـ TTL في أمر واحد atomic.', '`EX` is in seconds. Key and TTL are set atomically in one command.'],
        ],
      }),
      tip(
        'TTL قصير جداً = hit ratio واطي والـ DB بتتعب. TTL طويل جداً = داتا قديمة. ابدأ بالسؤال: "لو المستخدم شاف القيمة القديمة لمدة X، هيحصل إيه؟".',
        'Too short a TTL = low hit ratio and a tired DB. Too long = stale data. Start with: "if a user sees the old value for X, what happens?".',
      ),
    ]),
    sec('techniques', t('تقنيات الـ Invalidation', 'Invalidation techniques'), [
      p(
        '**(1) Delete on write**: بعد الـ commit امسح الـ key، وأول read هيعيد ملأه. أبسط وأأمن من update الـ cache (لأن مفيش قيمتين بتتسابقوا على الكتابة).',
        '**(1) Delete on write**: after commit, delete the key and the next read refills it. Simpler and safer than updating the cache (no two values racing to be written).',
      ),
      code('typescript', `
        async function updateProduct(id: string, data: ProductPatch) {
          await db.transaction(async (tx) => {
            await tx.products.update(id, data);
          });
          await redis.del(\`product:\${id}\`, \`product:\${id}:card\`);
          await redis.incr('catalog:version');
        }
      `, {
        notes: [
          [5, 'امسح بعد الـ commit — مش قبله — وإلا read تاني ممكن يملأ الـ cache بالقديم قبل الـ commit.', 'Delete after commit — not before — or another read may refill the old value before commit.'],
          [6, 'versioning للـ lists: بدل ما تدور على كل keys الـ listing وتمسحها.', 'Versioning for lists: instead of hunting down every listing key to delete.'],
        ],
      }),
      p(
        '**(2) Versioned keys**: الـ lists والـ search results صعب تعرف أنهي key يتمسح. خلي الـ version جزء من الـ key: `catalog:v42:page:3`. أي تعديل يعمل `INCR` للـ version، والـ keys القديمة بتموت بالـ TTL لوحدها.',
        '**(2) Versioned keys**: lists and search results make it hard to know which keys to delete. Put a version in the key: `catalog:v42:page:3`. Any change `INCR`s the version, and old keys die by TTL on their own.',
      ),
      code('typescript', `
        async function listProducts(page: number) {
          const v = (await redis.get('catalog:version')) ?? '0';
          const key = \`catalog:v\${v}:page:\${page}\`;
          const hit = await redis.get(key);
          if (hit) return JSON.parse(hit);
          const rows = await db.products.list({ page });
          await redis.set(key, JSON.stringify(rows), 'EX', 600);
          return rows;
        }
      `, {
        notes: [[3, 'تغيير الـ version = كل الـ pages القديمة بقت unreachable فوراً.', 'Changing the version makes all old pages unreachable instantly.']],
      }),
      p(
        '**(3) Tags**: Laravel بيدعم cache tags مع Redis/Memcached — بتربط keys بـ tag وتمسحهم مع بعض.',
        '**(3) Tags**: Laravel supports cache tags with Redis/Memcached — group keys under a tag and flush them together.',
      ),
      code('php', `
        $products = Cache::tags(['catalog', "category:{$categoryId}"])
            ->remember("category:{$categoryId}:products", now()->addMinutes(10), fn () =>
                Product::where('category_id', $categoryId)->get()
            );

        // in ProductObserver::saved()
        Cache::tags(["category:{$product->category_id}"])->flush();
      `, {
        notes: [[7, 'بيمسح كل الـ keys المتعلقة بالـ category دي بس.', 'Flushes only the keys tied to that category.']],
      }),
      warn(
        'متستخدمش `KEYS product:*` في production عشان تمسح — بيعمل scan لكل الـ keys ويقفل Redis (single-threaded). لو لازم، `SCAN` بـ cursor، والأحسن versioning أو tags.',
        'Never use `KEYS product:*` in production to delete — it scans every key and blocks Redis (single-threaded). If you must, use cursor-based `SCAN`; better still, versioning or tags.',
      ),
    ]),
    sec('races', t('الـ Race condition الكلاسيكية', 'The classic race condition'), [
      p(
        'حتى مع delete-on-write فيه race: request A بيقرا من الـ DB القيمة القديمة (cache miss)، في نفس الوقت B بيكتب الجديدة ويمسح الـ cache، وبعدين A يكتب القديمة في الـ cache. النتيجة: قيمة قديمة لحد ما الـ TTL يخلص.',
        'Even with delete-on-write there is a race: request A reads the old value from the DB (cache miss), meanwhile B writes the new value and deletes the cache, then A writes the old value into the cache. Result: a stale value until the TTL expires.',
      ),
      diagram(`
        sequenceDiagram
          participant A as Reader A
          participant B as Writer B
          participant C as Cache
          participant D as DB
          A->>C: GET product:1 (miss)
          A->>D: SELECT -> price 100
          B->>D: UPDATE price = 120
          B->>C: DEL product:1
          A->>C: SET product:1 = 100 (stale!)
      `, t('الـ reader البطيء كتب قيمة قديمة بعد الـ delete.', 'The slow reader wrote a stale value after the delete.')),
      ul(
        ['**Delayed double delete**: امسح تاني بعد كام مئة millisecond (مثلاً job متأخرة) — بيقفل الشباك ده غالباً.', '**Delayed double delete**: delete again a few hundred milliseconds later (e.g. a delayed job) — usually closes this window.'],
        ['**Version check**: خزن `updated_at` أو version مع القيمة، ومتكتبش في الـ cache لو اللي معاك أقدم.', '**Version check**: store `updated_at` or a version with the value and refuse to cache anything older.'],
        ['**CDC** (Debezium يقرا الـ binlog/WAL) يمسح الـ cache بترتيب الـ commits الفعلي.', '**CDC** (Debezium reading the binlog/WAL) invalidates in actual commit order.'],
        ['ودايماً TTL كحد أقصى للضرر.', 'And always a TTL to cap the damage.'],
      ),
    ]),
    sec('distributed', t('Invalidation عبر instances كتير', 'Invalidation across many instances'), [
      p(
        'لو عندك **local in-memory cache** (LRU جوه كل process) مع Redis (two-level cache)، الـ delete من Redis مش كفاية — كل instance عندها نسخة. الحل: event broadcast. كل instance مشتركة في channel، ولما يحصل تعديل كلهم يمسحوا النسخة المحلية.',
        'With a **local in-memory cache** (an LRU inside each process) plus Redis (a two-level cache), deleting from Redis is not enough — each instance holds a copy. The fix: broadcast an event. Every instance subscribes to a channel and drops its local copy on change.',
      ),
      code('typescript', `
        import { LRUCache } from 'lru-cache';
        const local = new LRUCache<string, unknown>({ max: 5000, ttl: 30_000 });

        const sub = redis.duplicate();
        await sub.subscribe('cache-invalidate');
        sub.on('message', (_channel, key) => local.delete(key));

        export async function invalidate(key: string) {
          await redis.del(key);
          await redis.publish('cache-invalidate', key);
        }
      `, {
        notes: [
          [2, 'TTL محلي قصير (30 ثانية) كشبكة أمان لو رسالة Pub/Sub ضاعت.', 'A short local TTL (30s) as a safety net if a Pub/Sub message is lost.'],
          [4, 'الـ subscriber محتاج connection منفصلة.', 'The subscriber needs a dedicated connection.'],
          [10, 'Redis Pub/Sub fire-and-forget: instance مفصولة لحظتها مش هتستلم — عشان كده الـ TTL.', 'Redis Pub/Sub is fire-and-forget: a disconnected instance misses it — hence the TTL.'],
        ],
      }),
      mistake(
        'تعمل invalidation جوه الـ DB transaction قبل الـ commit. لو الـ transaction عملت rollback، مسحت cache على الفاضي؛ والأسوأ، read في النص يرجع يملا القيمة القديمة. استخدم `afterCommit` (Laravel: `DB::afterCommit` أو `$afterCommit = true` في الـ observers).',
        'Invalidating inside the DB transaction before commit. If it rolls back, you deleted for nothing; worse, a concurrent read refills the old value. Use after-commit hooks (Laravel: `DB::afterCommit` or `$afterCommit = true` on observers).',
      ),
      best(
        'رتب دفاعاتك: TTL مع jitter دايماً + delete بعد الـ commit + versioned keys للـ lists + broadcast للـ local caches + monitoring للـ hit ratio.',
        'Layer your defences: TTL with jitter always + delete after commit + versioned keys for lists + broadcast for local caches + monitor the hit ratio.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه delete-on-write أفضل غالباً من update-on-write؟', 'Why is delete-on-write usually better than update-on-write?'),
      options: [t('أسرع دايماً', 'Always faster'), t('بيتجنب اتنين writers يكتبوا قيم في الـ cache بترتيب غلط', 'It avoids two writers setting cache values in the wrong order'), t('مش محتاج DB', 'Needs no DB'), t('بيلغي الـ TTL', 'Removes the TTL')],
      answer: 1,
      explanation: t('مع update كل writer ممكن يكتب، والأبطأ يكسب ولو قيمته أقدم.', 'With updates every writer writes, and the slowest wins even if older.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه فايدة الـ jitter في الـ TTL؟', 'What does TTL jitter achieve?'),
      options: [t('أمان', 'Security'), t('يوزع الـ expiries فمايحصلش موجة misses مرة واحدة', 'Spreads expiries to avoid a synchronized wave of misses'), t('يقلل الذاكرة', 'Saves memory'), t('يخلي الـ keys أقصر', 'Shortens keys')],
      answer: 1,
      explanation: t('ده جزء من الحماية من الـ stampede — شوف [[caching-messaging-stampede]].', 'Part of stampede protection — see [[caching-messaging-stampede]].'),
      difficulty: 'beginner',
    },
    {
      q: t('عندك 2000 key لصفحات listing. أبسط طريقة تبطلهم كلهم؟', 'You have 2000 listing-page keys. Simplest way to invalidate them all?'),
      options: [t('`KEYS catalog:*` ثم DEL', '`KEYS catalog:*` then DEL'), t('INCR لـ version جزء من اسم الـ key', 'INCR a version embedded in the key name'), t('FLUSHALL', 'FLUSHALL'), t('restart لـ Redis', 'Restart Redis')],
      answer: 1,
      explanation: t('O(1) والـ keys القديمة بتموت بالـ TTL.', 'O(1), and old keys die by TTL.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Invalidation آمنة في Laravel', 'Safe invalidation in Laravel'),
      difficulty: 'intermediate',
      requirements: [
        t('Observer لـ Product يمسح `product:{id}` ويزود `catalog:version` بعد الـ commit بس', 'A Product observer that deletes `product:{id}` and bumps `catalog:version` only after commit'),
        t('delayed double delete بعد ثانية', 'A delayed double delete after one second'),
      ],
      solution: {
        lang: 'php',
        code: `<?php

namespace App\\Observers;

use App\\Jobs\\ForgetCacheKey;
use App\\Models\\Product;
use Illuminate\\Support\\Facades\\Cache;

class ProductObserver
{
    public bool $afterCommit = true;

    public function saved(Product $product): void
    {
        $key = "product:{$product->id}";
        Cache::forget($key);
        Cache::increment('catalog:version');
        ForgetCacheKey::dispatch($key)->delay(now()->addSecond());
    }
}`,
      },
      explanation: t('`$afterCommit` بيأجل الـ observer لحد بعد الـ commit. الـ job المتأخرة بتقفل شباك الـ race اللي reader بطيء يكتب فيه قيمة قديمة.', '`$afterCommit` defers the observer until after commit. The delayed job closes the race window in which a slow reader writes a stale value.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تضمن إن الـ cache ميرجعش داتا قديمة بعد update؟', 'How do you ensure the cache does not return stale data after an update?'),
      a: t(
        'مفيش ضمان 100% من غير تكلفة؛ بحدد الـ staleness المقبولة لكل داتا. الأدوات: delete بعد الـ commit، TTL مع jitter كسقف، versioned keys للـ lists، delayed double delete أو version check للـ race، CDC لو محتاج ترتيب دقيق، و broadcast للـ local caches. وللداتا الحساسة (فلوس، مخزون) أقرا من الـ DB مباشرة.',
        'There is no 100% guarantee without cost; I define acceptable staleness per data type. Tools: delete after commit, TTL with jitter as a ceiling, versioned keys for lists, delayed double delete or version checks for the race, CDC for strict ordering, and broadcasts for local caches. For sensitive data (money, stock) read from the DB directly.',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('اشرح الـ race بين reader و writer.', 'Explain the reader/writer race.')],
    },
    {
      q: t('المستخدم بيعدل اسمه وبيشوف القديم بعد الـ refresh. إيه الأسباب المحتملة؟', 'A user edits their name and sees the old one after refresh. Possible causes?'),
      a: t(
        '(1) الـ invalidation مش بتحصل أو على key غلط، (2) بتحصل قبل الـ commit، (3) local cache في instance تانية، (4) read replica متأخرة والـ cache اتملى منها، (5) HTTP/CDN cache على الـ response. أراجع الـ key names، وأضيف read-your-writes (اقرا من الـ primary بعد الكتابة لنفس المستخدم).',
        '(1) Invalidation not happening or using the wrong key, (2) it happens before commit, (3) a local cache on another instance, (4) a lagging read replica refilled the cache, (5) an HTTP/CDN cache on the response. Check key names and add read-your-writes (read from the primary after a write for the same user).',
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['caching-messaging-write-strategies', 'caching-messaging-stampede', 'caching-messaging-http-cdn', 'caching-messaging-redis', 'distributed'],
  realWorld: [
    t('Facebook نشروا ورقة "Scaling Memcache" اللي بتشرح الـ leases عشان يحلوا الـ stale sets والـ thundering herd.', 'Facebook\'s "Scaling Memcache" paper describes leases to solve stale sets and thundering herds.'),
    t('Shopify بتستخدم versioned/generational cache keys بشكل واسع في الـ storefront.', 'Shopify uses versioned/generational cache keys extensively in its storefront.'),
  ],
};
export default lesson;
