import { t, p, h, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-cache-aside',
  title: t('الـ Cache-Aside عملياً في Node.js و Laravel', 'Cache-Aside in Practice with Node.js and Laravel'),
  summary: t(
    'أشهر caching pattern: الـ app يدور في الـ cache الأول، ولو مالقاش يقرا من الـ DB ويخزن. هنبنيه صح في Express و Laravel مع تصميم الـ keys، الـ serialization، الـ negative caching، والتعامل مع وقوع Redis.',
    'The most common caching pattern: the app checks the cache first and, on a miss, reads the DB and stores the result. We build it properly in Express and Laravel with key design, serialisation, negative caching and Redis-failure handling.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('الـ Caching', 'Caching'),
  prerequisites: ['caching-messaging-redis'],
  objectives: [
    t('تشرح خطوات الـ cache-aside في القراءة والكتابة', 'Explain cache-aside steps for reads and writes'),
    t('تكتب helper `getOrSet` في TypeScript و تستخدم `Cache::remember` في Laravel', 'Write a TypeScript `getOrSet` helper and use Laravel’s `Cache::remember`'),
    t('تصمم cache keys آمنة وقابلة للـ versioning', 'Design safe, versionable cache keys'),
    t('تعمل negative caching وتتعامل مع وقوع الـ cache', 'Apply negative caching and survive cache outages'),
  ],
  sections: [
    sec('what', t('الـ Cache-Aside (Lazy Loading) يعني إيه؟', 'What is cache-aside (lazy loading)?'), [
      p(
        "في الـ **cache-aside**، الـ cache \"على جنب\": الـ database مش عارفة بوجوده، والـ **application** هي المسؤولة عن كل حاجة. في القراءة: دوّر في الـ cache → لو لقيت (hit) رجّع → لو مالقتش (miss) اقرا من الـ DB، خزّن في الـ cache بـ TTL، ورجّع. في الكتابة: اكتب في الـ DB وبعدين **امسح** الـ key من الـ cache.",
        "In **cache-aside** the cache sits \"to the side\": the database does not know it exists and the **application** does everything. On read: check the cache → on a hit return it → on a miss read the DB, store it with a TTL, and return. On write: write to the DB, then **delete** the cache key.",
      ),
      diagram(t(`
        sequenceDiagram
          participant A as App
          participant C as Redis
          participant D as Database
          A->>C: GET product:42
          alt hit
            C-->>A: JSON
          else miss
            C-->>A: nil
            A->>D: SELECT ... WHERE id=42
            D-->>A: row
            A->>C: SET product:42 JSON EX 600
          end
          Note over A,D: الكتابة
          A->>D: UPDATE products SET price=...
          A->>C: DEL product:42
      `, `
        sequenceDiagram
          participant A as App
          participant C as Redis
          participant D as Database
          A->>C: GET product:42
          alt hit
            C-->>A: JSON
          else miss
            C-->>A: nil
            A->>D: SELECT ... WHERE id=42
            D-->>A: row
            A->>C: SET product:42 JSON EX 600
          end
          Note over A,D: Write path
          A->>D: UPDATE products SET price=...
          A->>C: DEL product:42
      `)),
      ul(
        ["**Lazy**: بيتخزن بس اللي اتطلب فعلاً — مفيش memory بتضيع على بيانات محدش بيقراها.", "**Lazy**: only data actually requested is cached — no memory wasted on unread data."],
        ["**Resilient**: لو الـ cache وقع، الـ app يكمل من الـ DB (أبطأ بس شغال).", "**Resilient**: if the cache dies the app continues from the DB (slower but working)."],
        ["**العيب**: أول request بعد كل miss بطيء (3 رحلات)، وفيه نافذة صغيرة للـ stale data — هنحلها في [[caching-messaging-invalidation]].", "**Downside**: the first request after every miss is slow (three trips), and there is a small staleness window — solved in [[caching-messaging-invalidation]]."],
      ),
    ]),
    sec('node', t('التطبيق في Node.js', 'Implementation in Node.js'), [
      code('typescript', `
        // cache.ts
        import Redis from 'ioredis';
        export const redis = new Redis(process.env.REDIS_URL!, {
          commandTimeout: 100,          // a slow cache = a miss, not a hang
          maxRetriesPerRequest: 1,
          enableOfflineQueue: false,    // fail fast when disconnected
        });

        const NULL_MARKER = '__null__';

        export async function getOrSet<T>(
          key: string,
          ttlSec: number,
          loader: () => Promise<T | null>,
        ): Promise<T | null> {
          try {
            const cached = await redis.get(key);
            if (cached === NULL_MARKER) return null;            // negative hit
            if (cached !== null) return JSON.parse(cached) as T; // hit
          } catch (err) {
            console.warn('cache read failed, falling back to DB', key);
          }

          const value = await loader();                          // miss -> source of truth

          try {
            const jitter = Math.floor(Math.random() * ttlSec * 0.1);
            await redis.set(
              key,
              value === null ? NULL_MARKER : JSON.stringify(value),
              'EX',
              value === null ? 60 : ttlSec + jitter,
            );
          } catch { /* writing to cache is best-effort */ }
          return value;
        }
      `, {
        title: t('helper عام لـ cache-aside', 'A generic cache-aside helper'),
        notes: [
          ['4-6', 'لو Redis بطيء أو واقع، مانستناش — نعتبرها miss ونروح للـ DB.', 'If Redis is slow or down we do not wait — treat it as a miss and go to the DB.'],
          [9, 'علامة خاصة عشان نفرق بين \"مش في الـ cache\" و\"موجود في الـ cache وقيمته null\".', 'A sentinel to distinguish \"not cached\" from \"cached as null\".'],
          ['17-18', 'الـ negative caching: منتج مش موجود ماينفعش يضرب الـ DB مع كل request.', 'Negative caching: a non-existent product must not hit the DB on every request.'],
          [26, 'Jitter على الـ TTL عشان الـ keys اللي اتخزنت مع بعض ماتنتهيش مع بعض.', 'TTL jitter so keys cached together do not expire together.'],
          [31, 'الـ null بيتخزن مدة أقصر — لو المنتج اتضاف بعدين، مش هنستنى كتير.', 'Nulls get a shorter TTL — if the product is created later, we do not wait long.'],
        ],
      }),
      code('typescript', `
        // products.routes.ts
        import { Router } from 'express';
        import { getOrSet, redis } from './cache';
        import { db } from './db';

        const r = Router();
        const productKey = (id: number) => \`shop:v2:product:\${id}\`;

        r.get('/products/:id', async (req, res) => {
          const id = Number(req.params.id);
          const product = await getOrSet(productKey(id), 600, () =>
            db.product.findUnique({ where: { id }, include: { images: true } }),
          );
          if (!product) return res.status(404).json({ error: 'Not found' });
          res.json(product);
        });

        r.patch('/products/:id', async (req, res) => {
          const id = Number(req.params.id);
          const updated = await db.product.update({ where: { id }, data: req.body });
          await redis.del(productKey(id)).catch(() => {});  // invalidate AFTER commit
          res.json(updated);
        });
        export default r;
      `, {
        title: t('استخدامه في Express', 'Using it in Express'),
        notes: [
          [7, '`v2` في الـ key: لو غيرت شكل الـ JSON، غيّر الـ version فالـ entries القديمة تتجاهل أوتوماتيك.', '`v2` in the key: when the JSON shape changes, bump it and old entries are ignored automatically.'],
          [21, 'بنمسح مش بنحدّث — هنشرح ليه في درس الـ invalidation.', 'We delete rather than update — explained in the invalidation lesson.'],
        ],
        output: `GET /products/42   -> 38 ms (miss, DB)
GET /products/42   ->  2 ms (hit)
PATCH /products/42 -> DEL shop:v2:product:42
GET /products/42   -> 35 ms (miss, fresh data)`,
      }),
    ]),
    sec('laravel', t('التطبيق في Laravel', 'Implementation in Laravel'), [
      p(
        "Laravel بيديك cache-aside جاهز في سطر واحد: `Cache::remember`. هو بيعمل `get`، ولو null ينفذ الـ closure ويخزن النتيجة.",
        "Laravel gives you cache-aside in one line: `Cache::remember`. It does a `get` and, if missing, runs the closure and stores the result.",
      ),
      code('php', `
        // app/Http/Controllers/ProductController.php
        use Illuminate\\Support\\Facades\\Cache;

        public function show(int $id)
        {
            $product = Cache::remember(
                "shop:v2:product:{$id}",
                now()->addMinutes(10),
                fn () => Product::with('images')->find($id)
            );

            abort_if(! $product, 404);
            return new ProductResource($product);
        }

        public function update(UpdateProductRequest $request, Product $product)
        {
            $product->update($request->validated());
            Cache::forget("shop:v2:product:{$product->id}");
            return new ProductResource($product);
        }
      `, {
        notes: [
          ['6-10', '`remember` = cache-aside كامل. الـ closure بتتنفذ بس في الـ miss.', '`remember` is full cache-aside. The closure runs only on a miss.'],
          [19, '`forget` = `DEL`.', '`forget` is `DEL`.'],
        ],
      }),
      warn(
        "`Cache::remember` **مش** بيخزن `null`: لو `find` رجع null، المرة الجاية هيروح للـ DB تاني. للـ negative caching خزّن قيمة زي `false` أو array فاضي وافحصها، أو استخدم `Cache::rememberForever` بحذر.",
        "`Cache::remember` does **not** cache `null`: if `find` returns null, the next call hits the DB again. For negative caching store a value such as `false` or an empty array and check it.",
      ),
      code('php', `
        // Better: invalidate from a model observer so EVERY write path is covered
        class ProductObserver
        {
            public function saved(Product $product): void   { $this->flush($product); }
            public function deleted(Product $product): void { $this->flush($product); }

            private function flush(Product $product): void
            {
                // run after the DB transaction commits, not inside it
                DB::afterCommit(fn () => Cache::forget("shop:v2:product:{$product->id}"));
            }
        }
      `, {
        title: t('الـ invalidation من Observer', 'Invalidation from an observer'),
        notes: [
          [2, 'بدل ما تفتكر تمسح في كل controller و job و artisan command — الـ observer بيمسك كل الـ Eloquent writes.', 'Instead of remembering to delete in every controller, job and artisan command, an observer catches all Eloquent writes.'],
          [10, 'لو مسحت جوه الـ transaction وحد قرا قبل الـ commit، هيخزن القيمة القديمة تاني.', 'If you delete inside the transaction and someone reads before commit, they re-cache the old value.'],
        ],
      }),
      tip(
        "الـ observers مابتشتغلش مع الـ mass updates زي `Product::where(...)->update([...])` لأنها مش بتحمّل models. في الحالة دي امسح الـ keys يدوياً أو استخدم cache tags.",
        "Observers do not fire for mass updates such as `Product::where(...)->update([...])` because no models are loaded. In that case delete keys manually or use cache tags.",
      ),
    ]),
    sec('keys', t('تصميم الـ Cache keys', 'Designing cache keys'), [
      ol(
        ["**Namespace**: `app:entity` عشان تفرق بين المشاريع اللي على نفس Redis.", "**Namespace**: `app:entity` to separate projects sharing one Redis."],
        ["**Version**: `v2` — بتتغير مع شكل البيانات أو الـ serializer.", "**Version**: `v2` — bumped when the data shape or serializer changes."],
        ["**كل حاجة بتغير النتيجة لازم تبقى في الـ key**: الـ id، اللغة، العملة، الـ tenant، الـ user لو البيانات شخصية.", "**Everything that changes the result must be in the key**: id, locale, currency, tenant, and user if data is personal."],
        ["**Normalize** الـ query params: رتبهم وشيل الـ defaults عشان `?page=1&sort=price` و`?sort=price` يبقوا نفس الـ key.", "**Normalise** query params: sort them and drop defaults so `?page=1&sort=price` and `?sort=price` share a key."],
      ),
      code('typescript', `
        function listKey(tenant: string, q: Record<string, string>) {
          const defaults: Record<string, string> = { page: '1', sort: 'newest' };
          const norm = Object.keys(q)
            .filter((k) => q[k] !== '' && q[k] !== defaults[k])
            .sort()
            .map((k) => \`\${k}=\${q[k]}\`)
            .join('&');
          return \`shop:v2:\${tenant}:products:list:\${norm || 'all'}\`;
        }
        console.log(listKey('acme', { sort: 'price', page: '1', category: 'phones' }));
        console.log(listKey('acme', { category: 'phones', sort: 'price' }));
      `, {
        output: `shop:v2:acme:products:list:category=phones&sort=price
shop:v2:acme:products:list:category=phones&sort=price`,
      }),
      mistake(
        "تنسى الـ locale في الـ key: أول user عربي يخزن الصفحة بالعربي، وكل الـ users الإنجليز يشوفوها عربي لمدة 10 دقايق.",
        "Forgetting the locale in the key: the first Arabic user caches the page in Arabic and every English user sees Arabic for ten minutes.",
      ),
    ]),
    sec('what-to-cache', t('تخزن إيه بالظبط؟', 'What exactly should you cache?'), [
      table(
        [t('الخيار', 'Option'), t('المميزات', 'Pros'), t('العيوب', 'Cons')],
        [t('الـ row/entity الخام', 'Raw row/entity'), t('سهل في الـ invalidation (key لكل entity)', 'Easy to invalidate (one key per entity)'), t('لسه فيه شغل في الـ app (joins، formatting)', 'App still does joins and formatting')],
        [t('الـ query result (list)', 'Query result (list)'), t('بيوفر queries تقيلة', 'Saves heavy queries'), t('صعب تعرف أنهي lists تتمسح لما entity يتغير', 'Hard to know which lists to invalidate when an entity changes')],
        [t('الـ API response / HTML fragment', 'API response / HTML fragment'), t('أسرع حاجة — مفيش أي شغل', 'Fastest — zero work'), t('أي تغيير في أي جزء يبطل الكل', 'Any change anywhere invalidates the whole thing')],
      ),
      p(
        "نمط شائع وقوي: خزّن الـ **list كـ IDs بس** (`products:list:phones` → `[42, 17, 99]`) والـ **entities لوحدها** (`product:42`). لما المنتج يتغير بتمسح key واحد بس، والـ list فاضلة صحيحة. وبتجيب الـ entities بـ `MGET` في round trip واحد.",
        "A common, powerful pattern: cache **lists as IDs only** (`products:list:phones` → `[42, 17, 99]`) and **entities separately** (`product:42`). When a product changes you delete one key and the list stays valid. Fetch entities with one `MGET` round trip.",
      ),
      code('typescript', `
        async function getProducts(ids: number[]) {
          const keys = ids.map((id) => \`shop:v2:product:\${id}\`);
          const cached = await redis.mget(...keys);
          const missing = ids.filter((_, i) => cached[i] === null);
          const fromDb = missing.length
            ? await db.product.findMany({ where: { id: { in: missing } } })
            : [];
          if (fromDb.length) {
            const pipe = redis.pipeline();
            for (const p of fromDb) pipe.set(\`shop:v2:product:\${p.id}\`, JSON.stringify(p), 'EX', 600);
            await pipe.exec();
          }
          const byId = new Map(fromDb.map((p) => [p.id, p]));
          return ids.map((id, i) => (cached[i] ? JSON.parse(cached[i]!) : byId.get(id)));
        }
      `, {
        notes: [
          [3, 'Round trip واحد لكل الـ IDs.', 'One round trip for all IDs.'],
          [6, 'Query واحدة للـ misses بس — مش N queries.', 'One query for the misses only — not N queries.'],
          [14, 'بنحافظ على الترتيب الأصلي للـ list.', 'Preserve the original list order.'],
        ],
      }),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "تحدّث الـ cache بعد الكتابة (`SET` بالقيمة الجديدة) بدل ما تمسحه. مع requests متزامنة، ممكن قيمة قديمة توصل متأخر وتكتب فوق الجديدة. الـ `DEL` أأمن.",
        "Updating the cache after a write (`SET` the new value) instead of deleting it. With concurrent requests an older value can arrive late and overwrite the newer one. `DEL` is safer.",
      ),
      mistake(
        "تعمل cache لـ Eloquent model كامل بالـ relations والـ closures. الـ serialization بيكبر والـ unserialize بيكسر بعد deploy غيّر الـ class. خزّن arrays أو DTOs بسيطة.",
        "Caching a full Eloquent model with relations and closures. Serialisation grows and unserialize breaks after a deploy changes the class. Store plain arrays or DTOs.",
      ),
      best(
        "اعمل metrics للـ hits والـ misses لكل key prefix (مثلاً counter في Prometheus بـ label `prefix=product`) عشان تعرف أنهي cache بيشتغل فعلاً.",
        "Emit hit/miss metrics per key prefix (e.g. a Prometheus counter labelled `prefix=product`) so you know which caches actually work.",
      ),
      best(
        "اعمل feature flag يقفل الـ cache لـ prefix معين. لما يجيلك bug \"البيانات مش بتتحدث\"، أول اختبار: اقفل الـ cache وشوف.",
        "Add a feature flag to disable caching per prefix. When a \"data not updating\" bug arrives, the first test is: turn the cache off and see.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('في الـ cache-aside، مين اللي بيملا الـ cache؟', 'In cache-aside, who populates the cache?'),
      options: [t('الـ database أوتوماتيك', 'The database automatically'), t('الـ application وقت الـ miss', 'The application on a miss'), t('الـ cache بيقرا من الـ DB لوحده', 'The cache reads the DB itself'), t('cron job', 'A cron job')],
      answer: 1,
      explanation: t('الـ app هو اللي بيقرا من الـ DB ويكتب في الـ cache. لو الـ cache هو اللي بيجيب بنفسه يبقى read-through.', 'The app reads the DB and writes the cache. If the cache loads data itself, that is read-through.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه نخزن marker للـ null (negative caching)؟', 'Why store a null marker (negative caching)?'),
      options: [t('عشان نوفر memory', 'To save memory'), t('عشان requests لـ IDs مش موجودة ماتضربش الـ DB كل مرة', 'So requests for non-existent IDs do not hit the DB every time'), t('عشان الـ TTL', 'For TTL'), t('مالوش لازمة', 'It is pointless')],
      answer: 1,
      explanation: t('Bot بيلف على IDs عشوائية ممكن يعمل 100% misses ويوقع الـ DB — ده اسمه cache penetration.', 'A bot iterating random IDs can cause 100% misses and overload the DB — this is called cache penetration.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الصفحة بتتعرض بالعملة الغلط لبعض الـ users. السبب الأرجح؟', 'Some users see prices in the wrong currency. Most likely cause?'),
      options: [t('الـ TTL طويل', 'TTL too long'), t('العملة مش جزء من الـ cache key', 'Currency is not part of the cache key'), t('Redis واقع', 'Redis is down'), t('JSON.parse', 'JSON.parse')],
      answer: 1,
      explanation: t('أي حاجة بتغير الـ response لازم تبقى في الـ key.', 'Anything that changes the response must be in the key.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Cache لصفحة تصنيف في Laravel بـ IDs + entities', 'Cache a category page in Laravel using IDs + entities'),
      difficulty: 'intermediate',
      requirements: [
        t('`CategoryProducts::ids($categoryId, $page)` يخزن IDs بس لمدة 5 دقايق', '`CategoryProducts::ids($categoryId, $page)` caches only IDs for 5 minutes'),
        t('`ProductCache::many(array $ids)` يجيب المنتجات بـ `Cache::many` ويحمّل الناقص من الـ DB في query واحدة', '`ProductCache::many(array $ids)` fetches products with `Cache::many` and loads the missing ones in one query'),
        t('Observer يمسح `product:{id}` بعد الـ commit', 'An observer deletes `product:{id}` after commit'),
      ],
      solution: {
        lang: 'php',
        code: `final class ProductCache
{
    public static function key(int $id): string { return "shop:v2:product:{$id}"; }

    /** @param int[] $ids */
    public static function many(array $ids): array
    {
        $keys = array_map(self::key(...), $ids);
        $cached = Cache::many($keys);                       // one MGET
        $missing = array_values(array_filter($ids, fn ($id) => $cached[self::key($id)] === null));

        if ($missing) {
            $fresh = Product::whereIn('id', $missing)->get()->keyBy('id');
            Cache::putMany(
                $fresh->mapWithKeys(fn ($p) => [self::key($p->id) => $p->toArray()])->all(),
                now()->addMinutes(10)
            );
            foreach ($fresh as $id => $p) $cached[self::key($id)] = $p->toArray();
        }
        return array_values(array_filter(array_map(fn ($id) => $cached[self::key($id)] ?? null, $ids)));
    }
}

final class CategoryProducts
{
    public static function ids(int $categoryId, int $page): array
    {
        return Cache::remember("shop:v2:cat:{$categoryId}:p:{$page}", now()->addMinutes(5),
            fn () => Product::where('category_id', $categoryId)->latest()
                ->forPage($page, 24)->pluck('id')->all());
    }
}

// Observer
public function saved(Product $p): void
{
    DB::afterCommit(fn () => Cache::forget(ProductCache::key($p->id)));
}`,
      },
      explanation: t('تغيير سعر منتج بيمسح key واحد بس، والـ list بتفضل صالحة لأنها IDs. الـ lists نفسها بتتجدد كل 5 دقايق بالـ TTL.', 'Changing a product’s price deletes one key; lists stay valid because they hold IDs. Lists themselves refresh every 5 minutes via TTL.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ cache-aside وعيوبه.', 'Explain cache-aside and its drawbacks.'),
      a: t("الـ app بيقرا من الـ cache، ولو miss بيقرا من الـ DB ويخزن بـ TTL؛ وفي الكتابة بيكتب في الـ DB ويمسح الـ key. مميزاته: بسيط، lazy، والـ app يكمل لو الـ cache وقع. عيوبه: latency عالي في أول miss، نافذة stale data بين الكتابة والمسح أو بسبب races، والـ stampede لما key مشهور ينتهي. وكل write path لازم يفتكر يعمل invalidation.", "The app reads the cache; on a miss it reads the DB and stores with a TTL; on write it writes the DB and deletes the key. Pros: simple, lazy, survives cache outages. Cons: slow first miss, a staleness window between write and delete or due to races, stampedes when a hot key expires, and every write path must remember to invalidate."),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الـ cache hit ratio كويس بس الـ DB لسه عليها حمل عالي من endpoint البحث. ليه؟', 'The hit ratio looks good but the search endpoint still hammers the DB. Why?'),
      a: t("غالباً الـ keys فيها high cardinality: كل كلمة بحث + filters + page = key جديد، فأغلب الطلبات misses لـ long tail حتى لو الـ hit ratio الإجمالي كويس بسبب endpoints تانية. الحل: قيس hit ratio لكل prefix، normalize الـ params، cache بس الـ popular queries، أو استخدم search engine زي Elasticsearch/Meilisearch بدل الـ DB.", "Likely high-cardinality keys: every term + filters + page is a new key, so most search lookups miss on the long tail even if the global ratio looks good thanks to other endpoints. Fix: measure hit ratio per prefix, normalise params, cache only popular queries, or move search to Elasticsearch/Meilisearch."),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['caching-messaging-redis', 'caching-messaging-write-strategies', 'caching-messaging-invalidation', 'caching-messaging-stampede', 'laravel', 'express'],
  realWorld: [
    t('Shopify و GitHub بيستخدموا cache-aside بـ Memcached/Redis قدام MySQL لمعظم الـ reads.', 'Shopify and GitHub use cache-aside with Memcached/Redis in front of MySQL for most reads.'),
    t('تطبيقات Laravel بتعتمد على `Cache::remember` في كل حاجة من الـ settings للـ metrics.', 'Laravel apps lean on `Cache::remember` for everything from settings to dashboard metrics.'),
  ],
};

export default lesson;
