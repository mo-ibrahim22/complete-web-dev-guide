import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-http-cdn',
  title: t('Browser و HTTP و CDN Caching + معمارية caching عملية', 'Browser, HTTP and CDN Caching + Practical Caching Architecture'),
  summary: t(
    'أسرع request هو اللي مبيوصلش للسيرفر خالص. هنظبط `Cache-Control` و ETags، ونستخدم CDN للـ static والـ API، ونجمع كل طبقات الـ cache في معمارية واحدة لمتجر حقيقي.',
    'The fastest request never reaches your server. Configure `Cache-Control` and ETags, use a CDN for static assets and APIs, and combine every cache layer into one architecture for a real store.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الـ Caching', 'Caching'),
  prerequisites: ['caching-messaging-caching-fundamentals'],
  objectives: [
    t('تختار `Cache-Control` المناسب لكل نوع response', 'Pick the right `Cache-Control` for each response type'),
    t('تفهم الـ revalidation بـ ETag و 304', 'Understand revalidation with ETag and 304'),
    t('تفهم الـ CDN: edge، cache key، purge، origin shield', 'Understand CDNs: edge, cache key, purge, origin shield'),
    t('تصمم layered caching من الـ browser للـ DB', 'Design layered caching from browser to DB'),
  ],
  sections: [
    sec('layers', t('طبقات الـ Cache', 'The cache layers'), [
      p(
        'بص، الـ request بيعدي على طبقات كتير وكل واحدة ممكن تكاش: الـ browser cache، الـ CDN edge، الـ reverse proxy (Nginx)، الـ application cache (Redis)، وجوه الـ DB نفسها (buffer pool). كل ما الـ hit يحصل في طبقة أقرب للمستخدم، كل ما كان أسرع وأرخص.',
        'A request passes many layers and each may cache: the browser cache, the CDN edge, the reverse proxy (Nginx), the application cache (Redis), and inside the DB itself (buffer pool). The closer to the user a hit happens, the faster and cheaper it is.',
      ),
      diagram(`
        flowchart LR
          B["Browser cache ~0ms"] --> CDN["CDN edge ~10-30ms"]
          CDN --> RP["Nginx proxy_cache"]
          RP --> APP["App + Redis ~1ms"]
          APP --> DB[("DB buffer pool / disk")]
      `, t('كل طبقة بتحمي اللي وراها.', 'Each layer shields the one behind it.')),
      p(
        'الـ HTTP caching (browser و CDN) بيتحكم فيه بالـ **response headers** اللي السيرفر بيبعتها. ده موضح بالتفصيل في [[http]]، وهنا هنركز على القرارات العملية.',
        'HTTP caching (browser and CDN) is controlled by the **response headers** your server sends. The protocol details live in [[http]]; here we focus on practical decisions.',
      ),
    ]),
    sec('cache-control', t('Cache-Control عملياً', 'Cache-Control in practice'), [
      table(
        [t('الـ Response', 'Response'), 'Cache-Control', t('ليه', 'Why')],
        [t('JS/CSS باسم فيه hash (`app.3f9a1.js`)', 'Hashed JS/CSS (`app.3f9a1.js`)'), '`public, max-age=31536000, immutable`', t('الاسم بيتغير مع كل تعديل فالـ cache للأبد آمن', 'The name changes on every edit, so caching forever is safe')],
        ['`index.html`', '`no-cache`', t('يتخزن بس لازم revalidate كل مرة عشان الـ deploy الجديد يبان', 'Stored but revalidated every time so new deploys appear')],
        [t('API عامة (منتجات)', 'Public API (products)'), '`public, max-age=0, s-maxage=60, stale-while-revalidate=300`', t('الـ browser ميكاشش، الـ CDN يكاش دقيقة ويرجع القديم وهو بيجدد', 'Browser does not cache; CDN caches a minute and serves stale while refreshing')],
        [t('API بداتا المستخدم', 'User-specific API'), '`private, no-cache`', t('الـ CDN ممنوع يخزنها؛ الـ browser يعمل revalidate', 'CDN must not store it; the browser revalidates')],
        [t('داتا حساسة (بنك)', 'Sensitive data (banking)'), '`no-store`', t('متتخزنش في أي مكان', 'Never stored anywhere')],
      ),
      ul(
        ['`max-age` للـ browser وكل الـ caches؛ `s-maxage` للـ shared caches (CDN) بس وبيغلب `max-age` عندهم.', '`max-age` applies to the browser and all caches; `s-maxage` applies only to shared caches (CDNs) and overrides `max-age` there.'],
        ['`no-cache` **مش** معناها "متكاشش" — معناها "خزن بس اسألني قبل الاستخدام". اللي بيمنع التخزين هو `no-store`.', '`no-cache` does **not** mean "do not cache" — it means "store, but ask me before use". `no-store` is what forbids storage.'],
        ['`Vary: Accept-Encoding` (أو `Accept-Language`) بيخلي الـ cache يخزن نسخة لكل قيمة.', '`Vary: Accept-Encoding` (or `Accept-Language`) makes caches keep a copy per value.'],
      ),
    ]),
    sec('etag', t('الـ Revalidation بـ ETag', 'Revalidation with ETag'), [
      p(
        'لما الـ cache يبقى stale، بدل ما ينزل الـ response كله تاني، بيسأل السيرفر: "النسخة اللي معايا ETag بتاعها كذا، لسه صالحة؟". لو أيوه السيرفر يرد **304 Not Modified** من غير body — توفير bandwidth ضخم.',
        'When a cached copy is stale, instead of downloading everything again the client asks: "my copy has this ETag — still valid?". If so, the server replies **304 Not Modified** without a body — a huge bandwidth saving.',
      ),
      code('typescript', `
        import { createHash } from 'node:crypto';

        app.get('/api/products/:id', async (req, res) => {
          const product = await getProduct(req.params.id);
          const etag = '"' + createHash('sha1').update(product.updatedAt.toISOString() + product.id).digest('base64url') + '"';

          res.setHeader('ETag', etag);
          res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');

          if (req.headers['if-none-match'] === etag) {
            return res.status(304).end();
          }
          res.json(product);
        });
      `, {
        notes: [
          [5, 'الـ ETag من `updatedAt` — رخيص ومن غير ما نعمل serialize للـ body.', 'ETag from `updatedAt` — cheap and needs no body serialization.'],
          ['10-11', 'نفس النسخة؟ 304 من غير body.', 'Same version? 304 with no body.'],
        ],
        output: `GET /api/products/42  If-None-Match: "kq3...w"
HTTP/1.1 304 Not Modified`,
      }),
      tip(
        'Express بيولد weak ETag أوتوماتيك لكل `res.json` ويرد 304 لوحده — بس بعد ما يحسب الـ response كله. الـ ETag المبني على `updatedAt` بيوفر شغل الـ DB كمان لو جبت الـ version بس.',
        'Express auto-generates a weak ETag for every `res.json` and replies 304 itself — but only after building the whole response. An `updatedAt`-based ETag can also save DB work if you fetch only the version.',
      ),
    ]),
    sec('cdn', t('الـ CDN', 'CDNs'), [
      p(
        'الـ **CDN** (Cloudflare، CloudFront، Fastly، Akamai) شبكة سيرفرات (edges / PoPs) قريبة من المستخدمين. مستخدم في القاهرة بيتخدم من edge في القاهرة أو قريب منها بدل ما الـ request يروح لـ origin في فرانكفورت. الـ CDN كمان بيمتص الـ DDoS ويعمل TLS termination و compression.',
        'A **CDN** (Cloudflare, CloudFront, Fastly, Akamai) is a network of servers (edges / PoPs) close to users. A user in Cairo is served from a nearby edge instead of travelling to an origin in Frankfurt. CDNs also absorb DDoS, terminate TLS and compress.',
      ),
      diagram(`
        flowchart LR
          U1["User Cairo"] --> E1["Edge Cairo"]
          U2["User Riyadh"] --> E2["Edge Riyadh"]
          E1 -->|"miss"| SH["Origin shield Frankfurt"]
          E2 -->|"miss"| SH
          SH -->|"miss only"| O["Origin: Nginx + app"]
      `, t('الـ origin shield بيجمع الـ misses من كل الـ edges فالـ origin بيشوف request واحد.', 'The origin shield collects misses from all edges so the origin sees one request.')),
      table(
        [t('مفهوم', 'Concept'), t('المعنى', 'Meaning')],
        ['Cache key', t('اللي الـ CDN بيميز بيه النسخ: host + path + query (ممكن تستبعد `utm_*`)', 'What distinguishes copies: host + path + query (you may drop `utm_*`)')],
        ['Hit ratio', t('نسبة الطلبات اللي اتخدمت من الـ edge — هدف 90%+ للـ static', 'Share of requests served from the edge — aim for 90%+ on static')],
        ['Purge / invalidation', t('مسح URL أو tag من كل الـ edges (ثواني لدقايق)', 'Remove a URL or tag from every edge (seconds to minutes)')],
        ['Surrogate keys / cache tags', t('تربط responses بـ tag (`product-42`) وتمسحها مع بعض', 'Tag responses (`product-42`) and purge them together')],
        ['Origin shield', t('طبقة متوسطة تقلل الضغط على الـ origin', 'A middle tier reducing origin load')],
      ),
      code('php', `
        // Laravel: cache a public endpoint at the CDN and tag it for purging
        return response()->json($product)
            ->header('Cache-Control', 'public, max-age=0, s-maxage=300')
            ->header('Surrogate-Key', "product-{$product->id} catalog");

        // On update (e.g. in an observer, after commit):
        Http::withToken(config('services.fastly.token'))
            ->post("https://api.fastly.com/service/{$serviceId}/purge/product-{$product->id}");
      `, {
        notes: [
          [4, 'الـ header ده خاص بـ Fastly؛ Cloudflare بيستخدم `Cache-Tag` (Enterprise) و CloudFront بيستخدم invalidation paths.', 'This header is Fastly-specific; Cloudflare uses `Cache-Tag` (Enterprise) and CloudFront uses path invalidations.'],
          [7, 'purge بالـ tag: كل الصفحات اللي فيها المنتج ده بتتمسح.', 'Purge by tag: every page containing this product is removed.'],
        ],
      }),
      warn(
        'أخطر غلطة CDN: تكاش response فيه داتا مستخدم (أو `Set-Cookie`) كـ public. مستخدم تاني هيشوف بيانات الأول. أي response فيه session لازم `private` أو `no-store`، واتأكد إن الـ CDN مبيكاشش responses فيها `Set-Cookie`.',
        'The most dangerous CDN mistake: caching a response containing user data (or `Set-Cookie`) as public. Another user then sees the first user\'s data. Any session-bearing response must be `private` or `no-store`, and ensure the CDN never caches responses with `Set-Cookie`.',
      ),
    ]),
    sec('architecture', t('معمارية caching لمتجر إلكتروني', 'A caching architecture for an e-commerce store'), [
      table(
        [t('الصفحة / الداتا', 'Page / data'), t('الطبقة', 'Layer'), 'TTL', t('الـ Invalidation', 'Invalidation')],
        [t('صور و JS و CSS', 'Images, JS, CSS'), t('CDN + browser', 'CDN + browser'), t('سنة (immutable)', 'A year (immutable)'), t('اسم جديد مع كل build', 'New name per build')],
        [t('صفحة منتج (HTML/API)', 'Product page (HTML/API)'), t('CDN `s-maxage` + SWR', 'CDN `s-maxage` + SWR'), t('5 دقايق', '5 minutes'), t('purge بالـ tag عند التعديل', 'Purge by tag on update')],
        [t('سعر ومخزون في الصفحة', 'Price and stock on the page'), t('Redis (cache-aside)', 'Redis (cache-aside)'), t('30 ثانية', '30 seconds'), t('delete بعد الـ commit', 'Delete after commit')],
        [t('السلة', 'Cart'), t('Redis كـ primary store للـ session', 'Redis as the session primary store'), t('7 أيام', '7 days'), t('—', '—')],
        [t('الـ checkout والمخزون الفعلي', 'Checkout and real stock'), t('مفيش cache — DB بـ transaction', 'No cache — DB with a transaction'), '—', '—'],
        [t('الصفحة الرئيسية', 'Home page'), t('CDN + Redis + background refresh', 'CDN + Redis + background refresh'), t('دقيقة', 'A minute'), t('job كل دقيقة', 'A job every minute')],
      ),
      mistake(
        'تكاش في كل الطبقات بـ TTLs كبيرة من غير ما تحسب الـ staleness الكلية: browser 5 دقايق + CDN 5 دقايق + Redis 5 دقايق = المستخدم ممكن يشوف داتا عمرها 15 دقيقة.',
        'Caching at every layer with long TTLs without computing total staleness: browser 5 min + CDN 5 min + Redis 5 min = a user may see data 15 minutes old.',
      ),
      best(
        'اسأل لكل endpoint: عام ولا شخصي؟ قد إيه ممكن يبقى قديم؟ مين بيعمل invalidation؟ واعرض `X-Cache` / `Age` headers وراقب الـ hit ratio في كل طبقة.',
        'Ask for every endpoint: public or personal? How stale may it be? Who invalidates it? Expose `X-Cache` / `Age` headers and monitor the hit ratio of every layer.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`Cache-Control: no-cache` معناها إيه؟', 'What does `Cache-Control: no-cache` mean?'),
      options: [t('ممنوع التخزين', 'Storage forbidden'), t('مسموح التخزين بس لازم revalidate قبل كل استخدام', 'May be stored but must be revalidated before each use'), t('cache سنة', 'Cache for a year'), t('CDN بس', 'CDN only')],
      answer: 1,
      explanation: t('`no-store` هي اللي بتمنع التخزين.', '`no-store` is what forbids storage.'),
      difficulty: 'beginner',
    },
    {
      q: t('عايز الـ CDN يكاش 5 دقايق والـ browser ميكاشش. تستخدم إيه؟', 'You want the CDN to cache for 5 minutes but not the browser. Which header?'),
      options: ['`max-age=300`', '`public, max-age=0, s-maxage=300`', '`private, max-age=300`', '`no-store`'],
      answer: 1,
      explanation: t('`s-maxage` للـ shared caches بس.', '`s-maxage` applies only to shared caches.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه ملفات `app.3f9a1.js` تقدر تاخد `immutable` لسنة؟', 'Why can `app.3f9a1.js` be `immutable` for a year?'),
      options: [t('عشان صغيرة', 'They are small'), t('أي تعديل بيغير الـ hash فبيبقى URL جديد', 'Any change alters the hash, producing a new URL'), t('الـ browsers بتتجاهل الـ TTL', 'Browsers ignore TTL'), t('الـ CDN بيمسحها', 'The CDN purges them')],
      answer: 1,
      explanation: t('Cache busting بالاسم — مفيش invalidation محتاجة.', 'Cache busting by name — no invalidation needed.'),
      difficulty: 'beginner',
    },
    {
      q: t('مستخدمين شافوا بيانات حساب حد تاني بعد تفعيل CDN. السبب الأرجح؟', 'Users saw someone else\'s account data after enabling a CDN. Likely cause?'),
      options: [t('DNS', 'DNS'), t('response شخصي اتكاش public في الـ CDN', 'A personal response was cached publicly at the CDN'), t('ETag غلط', 'A wrong ETag'), t('TLS', 'TLS')],
      answer: 1,
      explanation: t('لازم `private`/`no-store` على أي response مرتبط بـ session.', 'Any session-bound response needs `private`/`no-store`.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Express middleware لسياسات الـ cache', 'An Express cache-policy middleware'),
      difficulty: 'intermediate',
      requirements: [
        t('دالة `cachePolicy(kind)` بأنواع: `immutable`، `public-api`، `private`، `sensitive`', 'A `cachePolicy(kind)` function with kinds `immutable`, `public-api`, `private`, `sensitive`'),
        t('`public-api` يضيف `Vary: Accept-Encoding`', '`public-api` adds `Vary: Accept-Encoding`'),
      ],
      solution: {
        lang: 'typescript',
        code: `import type { RequestHandler } from 'express';

type Kind = 'immutable' | 'public-api' | 'private' | 'sensitive';

const policies: Record<Kind, string> = {
  immutable: 'public, max-age=31536000, immutable',
  'public-api': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
  private: 'private, no-cache',
  sensitive: 'no-store',
};

export const cachePolicy = (kind: Kind): RequestHandler => (_req, res, next) => {
  res.setHeader('Cache-Control', policies[kind]);
  if (kind === 'public-api') res.vary('Accept-Encoding');
  next();
};

// app.get('/api/products', cachePolicy('public-api'), listProducts);
// app.get('/api/me', auth, cachePolicy('private'), me);`,
      },
      explanation: t('تجميع السياسات في مكان واحد بيمنع developer يكتب header غلط على endpoint حساس، وبيسهل الـ review.', 'Centralising policies prevents a developer writing a wrong header on a sensitive endpoint and simplifies review.'),
    },
  ],
  interview: [
    {
      q: t('صمم caching لـ API منتجات عليه 50 ألف request في الثانية.', 'Design caching for a product API receiving 50k requests per second.'),
      a: t(
        'الـ responses عامة فـ CDN بـ `s-maxage` قصير + `stale-while-revalidate` + origin shield + request collapsing — كده الـ origin بيشوف جزء صغير. ورا الـ CDN: Redis cache-aside مع single-flight و jitter. Invalidation: purge بالـ surrogate key + delete في Redis بعد الـ commit. السعر والمخزون الدقيق يتأكدوا في الـ checkout من الـ DB. أراقب الـ hit ratio لكل طبقة.',
        'Responses are public, so a CDN with short `s-maxage` + `stale-while-revalidate` + origin shield + request collapsing — the origin sees a small fraction. Behind it, Redis cache-aside with single-flight and jitter. Invalidation: purge by surrogate key + Redis delete after commit. Exact price and stock are confirmed from the DB at checkout. Monitor hit ratio per layer.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('الفرق بين `max-age` و ETag؟', 'Difference between `max-age` and ETag?'),
      a: t(
        '`max-age` = freshness: خلال المدة دي استخدم النسخة من غير ما تسأل (صفر requests). ETag = validation: بعد ما تبقى stale اسأل بـ `If-None-Match` والسيرفر يرد 304 لو مفيش تغيير (request صغير من غير body). بيستخدموا مع بعض.',
        '`max-age` = freshness: within it, use the copy without asking (zero requests). ETag = validation: once stale, ask with `If-None-Match` and the server returns 304 if unchanged (a small request without a body). They are used together.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['caching-messaging-caching-fundamentals', 'caching-messaging-invalidation', 'caching-messaging-stampede', 'http', 'infra-nginx-reverse-proxy'],
  realWorld: [
    t('Cloudflare بيخدم جزء ضخم من traffic الويب من الـ edge من غير ما يوصل للـ origin.', 'Cloudflare serves a huge share of web traffic from the edge without touching the origin.'),
    t('Fastly اشتهر بالـ instant purge بالـ surrogate keys — مواقع أخبار بتستخدمه عشان تحدث المقالات في ثواني.', 'Fastly is known for instant purge by surrogate key — news sites use it to update articles in seconds.'),
  ],
};
export default lesson;
