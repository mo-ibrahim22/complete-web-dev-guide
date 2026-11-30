import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الأداء والـ Deployment', 'Performance & Deployment');

const performance: Lesson = {
  id: 'laravel-performance',
  title: t('أداء Laravel: من الـ queries لحد Octane', 'Laravel Performance: From Queries to Octane'),
  summary: t(
    'منهج عملي لتسريع app Laravel: قياس بـ Telescope/Debugbar، تحسين Eloquent (eager loading، select، chunking، indexes)، caching ذكي، نقل الشغل للـ queues، الـ config/route/view/event caching، OPcache، و Octane.',
    'A practical method to speed up a Laravel app: measure with Telescope/Debugbar, optimize Eloquent (eager loading, select, chunking, indexes), smart caching, offloading to queues, config/route/view/event caching, OPcache, and Octane.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: G,
  prerequisites: ['laravel-eloquent-performance', 'laravel-cache-redis-broadcasting', 'laravel-queues-jobs'],
  objectives: [
    t('تقيس قبل ما تحسن وتلاقي الـ bottleneck', 'Measure before optimizing and locate the bottleneck'),
    t('تمنع N+1 تلقائيا بـ `Model::preventLazyLoading()`', 'Prevent N+1 automatically with `Model::preventLazyLoading()`'),
    t('تستخدم `Cache::remember` و `Cache::flexible` و cache invalidation صح', 'Use `Cache::remember`, `Cache::flexible` and correct invalidation'),
    t('تطبق الـ production optimizations (`php artisan optimize`، OPcache) وتفهم Octane', 'Apply production optimizations (`php artisan optimize`, OPcache) and understand Octane'),
  ],
  sections: [
    sec('measure', t('قيس الأول', 'Measure first'), [
      p(
        "أول قاعدة: مفيش تحسين من غير رقم. في Laravel الوقت غالبا بيروح في: queries كتير أو بطيئة، HTTP calls خارجية sync، serialization لـ collections ضخمة، و bootstrap لو OPcache مش مظبوط. نفس المبادئ اللي في [[php|PHP module]] بس بأدوات Laravel.",
        'Rule one: no optimization without a number. In Laravel time usually goes to many or slow queries, synchronous external HTTP calls, serializing huge collections, and bootstrap when OPcache is misconfigured. The same principles as in the [[php|PHP module]], with Laravel tooling.',
      ),
      table(
        [t('الأداة', 'Tool'), t('بتوريك', 'Shows you'), t('البيئة', 'Environment')],
        ['Laravel Debugbar', t('عدد الـ queries ووقتها والـ duplicates لكل صفحة', 'Query count, timing and duplicates per page'), 'local'],
        ['Laravel Telescope', t('requests، queries، jobs، cache، exceptions', 'Requests, queries, jobs, cache, exceptions'), 'local / staging'],
        ['Laravel Pulse', t('أبطأ endpoints و queries و jobs، cache hit rate', 'Slowest endpoints, queries, jobs, cache hit rate'), 'production'],
        ['Blackfire / Tideways', t('profiling على مستوى الـ function', 'Function-level profiling'), 'staging / production'],
        ['`DB::listen` / slow query log', t('queries أبطأ من حد معين', 'Queries over a threshold'), t('أي بيئة', 'Any')],
      ),
      code('php', `
        <?php
        // app/Providers/AppServiceProvider.php
        use Illuminate\\Database\\Eloquent\\Model;
        use Illuminate\\Support\\Facades\\DB;
        use Illuminate\\Support\\Facades\\Log;

        public function boot(): void
        {
            Model::preventLazyLoading(! app()->isProduction());
            Model::preventSilentlyDiscardingAttributes(! app()->isProduction());

            DB::whenQueryingForLongerThan(500, function ($connection, $event) {
                Log::warning('Slow request queries', ['ms' => 500, 'url' => request()->fullUrl()]);
            });

            DB::listen(function ($query) {
                if ($query->time > 100) {
                    Log::warning('Slow query', ['sql' => $query->sql, 'ms' => $query->time]);
                }
            });
        }
      `, {
        notes: [
          [9, 'أي lazy loading في local/testing يرمي exception — الـ N+1 بيتكشف وقت التطوير.', 'Any lazy load in local/testing throws — N+1 is caught during development.'],
          [12, 'لو مجموع وقت الـ queries في request عدى 500ms يتسجل.', 'Logs when total query time in one request exceeds 500ms.'],
          [16, 'query لوحدها أبطأ من 100ms.', 'A single query slower than 100ms.'],
        ],
      }),
    ]),
    sec('eloquent', t('تحسين Eloquent والـ DB', 'Optimizing Eloquent and the database'), [
      code('php', `
        <?php
        // 1) eager load + select only needed columns + count without loading
        $posts = Post::query()
            ->select(['id', 'user_id', 'title', 'published_at'])
            ->with(['author:id,name', 'tags:id,name'])
            ->withCount('comments')
            ->latest('published_at')
            ->paginate(20);

        // 2) aggregate in SQL, not in PHP
        $revenue = Order::where('status', 'paid')->sum('total');        // good
        // $revenue = Order::all()->where('status', 'paid')->sum('total'); // loads every order!

        // 3) large datasets: lazy/chunk instead of get()
        User::where('active', true)->lazyById(1000)->each(function (User $u) {
            SendDigest::dispatch($u->id);
        });

        // 4) bulk writes in one query
        Product::whereIn('id', $ids)->update(['featured' => true]);
        Price::upsert($rows, uniqueBy: ['product_id', 'currency'], update: ['amount']);

        // 5) existence checks
        if (Order::where('user_id', $id)->exists()) { /* ... */ }
      `, {
        notes: [
          [4, 'الـ columns المحددة لازم تشمل الـ keys اللي الـ relations محتاجاها (`id`، `user_id`).', 'Selected columns must include keys the relations need (`id`, `user_id`).'],
          [5, '`author:id,name` = eager load بـ columns محددة.', '`author:id,name` eager-loads only those columns.'],
          [6, '`withCount` بيعمل subquery بدل ما يحمّل كل الـ comments.', '`withCount` uses a subquery instead of loading every comment.'],
          [15, '`lazyById` بيجيب 1000 في المرة بـ keyset — memory ثابتة ومفيش مشكلة لو الصفوف اتعدلت.', '`lazyById` fetches 1000 at a time via keyset — flat memory and safe if rows change.'],
          [21, '`upsert` = INSERT ... ON DUPLICATE KEY UPDATE في query واحدة.', '`upsert` is a single INSERT ... ON DUPLICATE KEY UPDATE.'],
          [24, '`exists()` بيوقف عند أول صف؛ `count() > 0` بيعد كله.', '`exists()` stops at the first row; `count() > 0` counts them all.'],
        ],
      }),
      code('php', `
        <?php
        // migration: index the columns you filter and sort by
        Schema::table('orders', function (Blueprint $table) {
            $table->index(['user_id', 'created_at']);
            $table->index(['status', 'created_at']);
        });
      `),
      tip(
        "الـ `->toRawSql()` (Laravel 10.15+) بيطبع الـ query بالقيم عشان تعملها `EXPLAIN` في MySQL مباشرة. مراجعة الـ indexes بالتفصيل في [[db-design|Database Design module]].",
        '`->toRawSql()` (Laravel 10.15+) prints the query with bindings so you can `EXPLAIN` it directly in MySQL. Index design in depth lives in the [[db-design|Database Design module]].',
      ),
    ]),
    sec('caching', t('الـ Caching الذكي', 'Smart caching'), [
      p(
        "الـ cache بيوفر الشغل الغالي اللي نتيجته بتتكرر. السؤال الصعب مش \"إزاي أعمل cache\" — السؤال \"إمتى الـ cache يبقى غلط وإزاي أمسحه\".",
        'Caching saves expensive work whose result repeats. The hard question is not "how do I cache" but "when does the cache become wrong and how do I invalidate it".',
      ),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\Cache;

        // classic: compute on miss, keep 10 minutes
        $stats = Cache::remember('dashboard:stats', now()->addMinutes(10), fn () => [
            'orders_today' => Order::whereDate('created_at', today())->count(),
            'revenue_today' => Order::whereDate('created_at', today())->where('status', 'paid')->sum('total'),
        ]);

        // stale-while-revalidate: fresh 5 min, may serve stale up to 15 min while refreshing in background
        $top = Cache::flexible('products:top', [300, 900], fn () => Product::topSelling()->take(10)->get());

        // event-based invalidation
        class Product extends Model
        {
            protected static function booted(): void
            {
                static::saved(fn () => Cache::forget('products:top'));
                static::deleted(fn () => Cache::forget('products:top'));
            }
        }

        // stampede protection: only one process recomputes
        $report = Cache::lock('report:build', 30)->block(5, fn () =>
            Cache::remember('report', 3600, fn () => Report::build())
        );
      `, {
        notes: [
          [5, 'الـ key فيه namespace (`dashboard:`) عشان يبقى واضح ويتمسح بسهولة.', 'Namespaced keys (`dashboard:`) stay readable and easy to clear.'],
          [11, '`Cache::flexible` (Laravel 11.23+): المستخدم مايستناش الـ recompute.', '`Cache::flexible` (Laravel 11.23+): users never wait for recomputation.'],
          [18, 'امسح الـ cache لما الداتا تتغير — مش بس تستنى الـ TTL.', 'Clear the cache when data changes — do not just wait for the TTL.'],
          [24, 'atomic lock: لو 100 request جم والـ cache فاضي، واحد بس يبني والباقي يستنى.', 'Atomic lock: if 100 requests arrive on an empty cache, one builds while the rest wait.'],
        ],
      }),
      table(
        [t('نوع الـ cache', 'Cache type'), t('مثال', 'Example')],
        [t('Data cache', 'Data cache'), '`Cache::remember`'],
        [t('HTTP cache', 'HTTP cache'), t('`Cache-Control`، ETag، CDN للـ public pages', '`Cache-Control`, ETag, CDN for public pages')],
        [t('Framework cache', 'Framework cache'), '`config:cache`, `route:cache`, `view:cache`, `event:cache`'],
        [t('Opcode cache', 'Opcode cache'), 'OPcache'],
        [t('Per-request memo', 'Per-request memo'), '`once(fn () => ...)` (Laravel 11+)'],
      ),
      warn(
        "متعملش cache لداتا خاصة بيوزر في key مشترك (`'profile'` بدل `\"profile:{$id}\"`). ده بيسرب بيانات يوزر لتاني.",
        "Never cache user-specific data under a shared key (`'profile'` instead of `\"profile:{$id}\"`). It leaks one user's data to another.",
      ),
    ]),
    sec('offload', t('انقل الشغل البطيء للـ queue', 'Offload slow work to queues'), [
      p(
        "أي حاجة المستخدم مش محتاج نتيجتها في الرد نفسه (إيميل، PDF، resize صور، webhooks، sync مع CRM) تتعمل dispatch لـ queue. الـ response time بيقع من ثواني لـ milliseconds. التفاصيل في [[laravel-queues-jobs]].",
        'Anything whose result the user does not need in the response itself (email, PDF, image resizing, webhooks, CRM sync) is dispatched to a queue. Response time drops from seconds to milliseconds. Details in [[laravel-queues-jobs]].',
      ),
      diagram(`
        flowchart LR
          subgraph Before["Before: 2.4s"]
            A1["Save order 40ms"] --> A2["Send email 900ms"] --> A3["PDF invoice 1.2s"] --> A4["Webhook 260ms"]
          end
          subgraph After["After: 60ms"]
            B1["Save order 40ms"] --> B2["dispatch jobs 20ms"]
            B2 -.-> Q["Queue workers in background"]
          end
      `),
      code('php', `
        <?php
        // send the response, then run small work after it (no queue worker needed)
        defer(fn () => Metrics::increment('orders.placed'));

        // heavy work: queue it after the DB transaction commits
        DB::transaction(function () use ($order) {
            $order->save();
            GenerateInvoicePdf::dispatch($order)->afterCommit();
        });
      `, {
        notes: [
          [3, '`defer()` (Laravel 11.23+) بينفذ بعد ما الـ response يتبعت.', '`defer()` (Laravel 11.23+) runs after the response is sent.'],
          [8, '`afterCommit` يمنع الـ job تشتغل على order لسه ماتحفظش أو اتعمله rollback.', '`afterCommit` prevents the job running against an uncommitted or rolled-back order.'],
        ],
      }),
    ]),
    sec('framework', t('Framework optimizations و Octane', 'Framework optimizations and Octane'), [
      code('bash', `
        composer install --no-dev --optimize-autoloader --classmap-authoritative
        php artisan optimize        # config:cache + route:cache + view:cache + event:cache
        php artisan optimize:clear  # undo all of them
      `),
      table(
        [t('الأمر', 'Command'), t('بيوفر', 'Saves'), t('خلي بالك', 'Watch out')],
        ['`config:cache`', t('قراية عشرات ملفات config و `.env`', 'Reading dozens of config files and `.env`'), t('`env()` بترجع `null` بره ملفات config', '`env()` returns `null` outside config files')],
        ['`route:cache`', t('تسجيل مئات الـ routes', 'Registering hundreds of routes'), t('لازم تعيده بعد أي تعديل routes', 'Rebuild after any route change')],
        ['`view:cache`', t('compile للـ Blade', 'Compiling Blade'), '—'],
        ['`event:cache`', t('event discovery', 'Event discovery'), '—'],
      ),
      mistake(
        "استخدام `env('STRIPE_KEY')` في controller أو service. بعد `config:cache` هترجع `null` في production. اقرا من `config('services.stripe.key')` بس.",
        "Calling `env('STRIPE_KEY')` in a controller or service. After `config:cache` it returns `null` in production. Read `config('services.stripe.key')` only.",
      ),
      p(
        "**Laravel Octane** بيشغل الـ app كـ long-running process (FrankenPHP أو Swoole أو RoadRunner): الـ framework بيعمل boot مرة واحدة، وكل request بيتخدم من الـ memory. ده ممكن يدي 2-5x throughput، بس بيكسر افتراض الـ shared-nothing.",
        '**Laravel Octane** runs the app as a long-running process (FrankenPHP, Swoole or RoadRunner): the framework boots once and each request is served from memory. This can yield 2–5x throughput but breaks the shared-nothing assumption.',
      ),
      code('php', `
        <?php
        // DANGEROUS under Octane: state leaks between requests
        class CartService
        {
            private static array $items = [];          // survives across requests!
        }

        $this->app->singleton(ReportService::class, fn ($app) =>
            new ReportService($app['request'])           // captures the FIRST request forever
        );

        // SAFE: resolve request-scoped data when needed
        $this->app->scoped(ReportService::class, fn ($app) => new ReportService());
        // inside ReportService: request()->user() at call time
      `, {
        notes: [
          [5, 'static property عايشة طول عمر الـ worker — يوزر يشوف cart يوزر تاني.', 'A static property lives for the worker\'s lifetime — one user sees another\'s cart.'],
          [9, 'singleton بيحتفظ بأول request.', 'The singleton holds onto the first request.'],
          [13, '`scoped` بيتعمل reset بعد كل request في Octane.', '`scoped` bindings are reset after each request under Octane.'],
        ],
      }),
      version(
        "Laravel 11+: `once()` و `Cache::flexible` و `defer()` (11.23+). Octane بيدعم FrankenPHP من Laravel 10.",
        'Laravel 11+: `once()`, `Cache::flexible` and `defer()` (11.23+). Octane has supported FrankenPHP since Laravel 10.',
      ),
      best(
        "الترتيب: قياس → N+1 و indexes → caching → queues → `optimize` + OPcache → Octane أو horizontal scaling. أغلب الـ apps مش محتاجة توصل لـ Octane.",
        'Order: measure → N+1 and indexes → caching → queues → `optimize` + OPcache → Octane or horizontal scaling. Most apps never need Octane.',
      ),
      info(
        "إعدادات OPcache و PHP-FPM اللي في [[php-runtime-performance]] بتنطبق على Laravel بالظبط.",
        'The OPcache and PHP-FPM settings in [[php-runtime-performance]] apply to Laravel exactly.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('بعد `php artisan config:cache`، `env(\'APP_KEY\')` في controller بترجع...', 'After `php artisan config:cache`, `env(\'APP_KEY\')` in a controller returns...'),
      options: [t('القيمة عادي', 'The value as usual'), '`null`', t('exception', 'An exception')],
      answer: 1,
      explanation: t('`.env` مش بيتقري بعد الـ config caching؛ استخدم `config()`.', '`.env` is not loaded once config is cached; use `config()`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي أحسن لحساب إيرادات مليون order؟', 'Which is best for summing revenue over a million orders?'),
      options: ['`Order::all()->sum(\'total\')`', '`Order::sum(\'total\')`', '`Order::get()->pluck(\'total\')->sum()`'],
      answer: 1,
      explanation: t('الـ aggregation بيحصل في SQL من غير ما يحمّل models.', 'Aggregation happens in SQL without hydrating models.'),
      difficulty: 'beginner',
    },
    {
      q: t('تحت Octane، إيه اللي ممكن يسرب data بين الـ requests؟', 'Under Octane, what can leak data between requests?'),
      options: [t('static properties و singletons ماسكين الـ request', 'Static properties and singletons holding the request'), t('local variables', 'Local variables'), t('`scoped` bindings', '`scoped` bindings')],
      answer: 0,
      explanation: t('الـ worker عايش بين الـ requests فأي state global بيفضل.', 'The worker persists between requests, so any global state survives.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('سرّع صفحة dashboard بطيئة', 'Speed up a slow dashboard'),
      difficulty: 'advanced',
      requirements: [
        t('الصفحة بتعرض آخر 50 order مع اسم العميل وعدد الـ items، وإجمالي مبيعات اليوم', 'The page shows the latest 50 orders with customer name and item count, plus today\'s sales total'),
        t('الكود الحالي: `Order::latest()->take(50)->get()` وفي Blade `$order->customer->name` و `$order->items->count()`', 'Current code: `Order::latest()->take(50)->get()` with `$order->customer->name` and `$order->items->count()` in Blade'),
        t('قلل الـ queries لـ 3 أو أقل واعمل cache للإجمالي دقيقة', 'Reduce to 3 queries or fewer and cache the total for one minute'),
      ],
      solution: {
        lang: 'php',
        code: `<?php
public function index()
{
    $orders = Order::query()
        ->select(['id', 'customer_id', 'total', 'created_at'])
        ->with('customer:id,name')
        ->withCount('items')
        ->latest()
        ->take(50)
        ->get();

    $todayTotal = Cache::remember('dashboard:today-total', 60, fn () =>
        Order::whereDate('created_at', today())->where('status', 'paid')->sum('total')
    );

    return view('dashboard', compact('orders', 'todayTotal'));
}

// Blade: {{ $order->customer->name }} and {{ $order->items_count }}
// Queries: orders (with items_count subquery) + customers + (cached) sum = 3 max`,
      },
      explanation: t('101 query بقوا 2-3: الـ `with` شالت N+1 الـ customers، والـ `withCount` شالت N+1 الـ items، والـ cache شالت الـ sum من أغلب الـ requests.', '101 queries became 2–3: `with` removed the customer N+1, `withCount` removed the items N+1, and caching removed the sum from most requests.'),
    },
  ],
  interview: [
    {
      q: t('الـ API بقى بطيء بعد ما الداتا كبرت. إيه خطواتك في Laravel؟', 'An API slowed down as data grew. What are your steps in Laravel?'),
      a: t(
        "أقيس بـ Telescope/Pulse أو APM عشان أعرف الـ endpoint والـ queries. أدور على N+1 (أشغل `preventLazyLoading`)، أشوف الـ slow queries بـ `EXPLAIN` وأضيف composite indexes، أقلل الـ columns والـ eager loads، أحوّل الـ offset pagination لـ cursor لو الصفحات عميقة، أعمل cache للحاجات الغالية مع invalidation، وأنقل أي شغل مش لازم للـ queue. وبعدين أقيس تاني.",
        'Measure with Telescope/Pulse or APM to find the endpoint and queries. Hunt N+1 (enable `preventLazyLoading`), `EXPLAIN` slow queries and add composite indexes, trim columns and eager loads, switch deep offset pagination to cursor, cache expensive work with invalidation, and move non-essential work to queues. Then measure again.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إيه المخاطر لما تنقل app لـ Octane؟', 'What are the risks of moving an app to Octane?'),
      a: t(
        "الـ app بيعمل boot مرة واحدة، فأي state بيتحفظ بين الـ requests: static properties، singletons اتحقن فيهم `Request` أو config أو اليوزر، arrays بتكبر في memory (leaks). لازم تراجع الـ service providers، تستخدم `scoped` بدل `singleton` للحاجات request-specific، وتراقب الـ memory وتعمل `--max-requests` للـ workers.",
        'The app boots once, so state persists across requests: static properties, singletons injected with the `Request`, config or user, and ever-growing arrays (leaks). Review service providers, use `scoped` instead of `singleton` for request-specific services, monitor memory and set `--max-requests` on workers.',
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['laravel-eloquent-performance', 'laravel-cache-redis-broadcasting', 'laravel-queues-jobs', 'laravel-deployment', 'php-runtime-performance'],
  realWorld: [
    t('Laravel Forge و Vapor بيشغلوا `php artisan optimize` أوتوماتيك في الـ deploy script.', 'Laravel Forge and Vapor run `php artisan optimize` automatically in deploy scripts.'),
    t('متاجر كبيرة على Laravel بتستخدم Redis cache + Horizon queues + Octane للـ API.', 'Large Laravel stores combine Redis cache, Horizon queues and Octane for their APIs.'),
  ],
};

const lessons: Lesson[] = [performance];
export default lessons;
