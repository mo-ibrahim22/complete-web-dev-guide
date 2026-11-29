import { t, p, h, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Routing والـ Controllers', 'Routing & Controllers');

const routingBasics: Lesson = {
  id: 'laravel-routing-basics',
  title: t("الـ Routing في Laravel", "Routing in Laravel"),
  summary: t("إزاي تعرّف routes: الـ HTTP verbs، الـ parameters، الـ optional params، الـ named routes، الـ groups، الـ API routes والـ route caching.", "How to define routes: HTTP verbs, parameters, optional parameters, named routes, groups, API routes and route caching."),
  difficulty: 'beginner',
  minutes: 18,
  group: G,
  prerequisites: ['laravel-request-lifecycle', 'http'],
  objectives: [
    t("تكتب routes لكل الـ HTTP verbs وترجع منها responses مختلفة", "Write routes for every HTTP verb and return different response types"),
    t("تستخدم required و optional parameters مع constraints", "Use required and optional parameters with constraints"),
    t("تستخدم الـ named routes بدل الـ hard-coded URLs", "Use named routes instead of hard-coded URLs"),
    t("تنظم الـ routes بالـ groups (prefix, name, middleware, controller)", "Organise routes with groups (prefix, name, middleware, controller)"),
    t("تفهم الفرق بين web.php و api.php وتعمل route caching في production", "Understand web.php vs api.php and use route caching in production"),
  ],
  sections: [
    sec('what', t("الـ Route ده إيه؟", "What is a route?"), [
      p("بص، الـ route هو العقد اللي بيقول: \"لو جالي request بالـ method دي على الـ URL ده، شغّل الكود ده\". زي الـ reception في فندق: انت بتقول رقم الأوضة (الـ URL) ونوع الطلب (GET تشوف، POST تحجز)، والـ reception بيوديك للشخص الصح (الـ controller).",
        "A route is a contract that says: \"if a request with this method arrives at this URL, run this code\". It is like a hotel reception: you give the room number (the URL) and the kind of request (GET to look, POST to book), and reception sends you to the right person (the controller)."),
      p("زي ما شفنا في [[laravel-request-lifecycle]]، الـ Router بيشتغل بعد الـ global middleware: بيدور على أول route يطابق الـ method والـ URI، يعمل parameter binding، يشغّل الـ route middleware، وبعدين الـ action.",
        "As we saw in [[laravel-request-lifecycle]], the Router runs after global middleware: it finds the first route matching the method and URI, binds parameters, runs route middleware, then the action."),
      code('php', `
        <?php
        // routes/web.php
        use Illuminate\\Support\\Facades\\Route;

        Route::get('/', fn () => view('welcome'));
        Route::get('/hello', fn () => 'Hello Laravel');           // string → text/html
        Route::get('/data', fn () => ['ok' => true, 'v' => 12]);  // array → JSON
        Route::post('/contact', [ContactController::class, 'store']);
        Route::put('/profile', [ProfileController::class, 'update']);
        Route::patch('/profile/avatar', [ProfileController::class, 'avatar']);
        Route::delete('/sessions/{id}', [SessionController::class, 'destroy']);
        Route::match(['get', 'post'], '/search', SearchController::class);
        Route::any('/webhook', WebhookController::class);           // avoid unless needed
        Route::redirect('/old-blog', '/blog', 301);
        Route::view('/about', 'pages.about', ['team' => 'Cairo']);
      `, {
        notes: [
          [6, "لو رجعت string بيتحول لـ response بـ `Content-Type: text/html`.", "Returning a string produces a response with `Content-Type: text/html`."],
          [7, "لو رجعت array أو Eloquent model بيتحول أوتوماتيك لـ JSON.", "Returning an array or Eloquent model is converted to JSON automatically."],
          [8, "الـ action ممكن يكون `[Controller::class, 'method']` — ده الشكل الموصى بيه.", "The action can be `[Controller::class, 'method']` — the recommended form."],
          [12, "`match` لأكتر من verb، و controller لوحده معناه invokable controller.", "`match` for several verbs; a bare controller class means an invokable controller."],
          [14, "`Route::redirect` و `Route::view` shortcuts لحاجات بسيطة من غير controller.", "`Route::redirect` and `Route::view` are shortcuts for trivial routes without a controller."],
        ],
      }),
      info("الـ HTML forms بتدعم GET و POST بس. عشان تبعت PUT/PATCH/DELETE من form بتحط `@method('PUT')` جوه الـ form، وده بيبعت hidden field اسمه `_method` و Laravel بيعمل *method spoofing*.",
        "HTML forms only support GET and POST. To send PUT/PATCH/DELETE from a form, add `@method('PUT')` inside it; this sends a hidden `_method` field and Laravel performs *method spoofing*."),
    ]),
    sec('params', t("الـ Parameters: required و optional و constraints", "Parameters: required, optional and constraints"), [
      p("الـ parameter بيتكتب بين `{}` وبيتبعت للـ closure أو الـ controller **بالترتيب** (مش بالاسم). الـ optional بيتكتب `{name?}` ولازم يكون ليه default value في الـ function.",
        "A parameter is written in `{}` and passed to the closure or controller **by position** (not by name). An optional one is written `{name?}` and must have a default value in the function signature."),
      code('php', `
        <?php
        Route::get('/users/{id}', function (string $id) {
            return "User #$id";
        })->whereNumber('id');

        Route::get('/posts/{post}/comments/{comment}', function (string $postId, string $commentId) {
            return "Post $postId, comment $commentId";
        });

        Route::get('/greet/{name?}', fn (string $name = 'Guest') => "Hello $name");

        Route::get('/category/{slug}', [CategoryController::class, 'show'])
            ->where('slug', '[a-z0-9-]+');

        Route::get('/{locale}/docs', [DocsController::class, 'index'])
            ->whereIn('locale', ['ar', 'en']);
      `, {
        notes: [
          [5, "`whereNumber` بيرجّع 404 لو الـ id مش أرقام — قبل ما الكود بتاعك يشتغل أصلاً.", "`whereNumber` returns 404 if the id is not numeric — before your code even runs."],
          [11, "من غير default value هتاخد error `Too few arguments`.", "Without a default value you get a `Too few arguments` error."],
          [14, "`where` بياخد regex؛ في helpers جاهزة: `whereAlpha`, `whereUuid`, `whereUlid`.", "`where` takes a regex; helpers exist: `whereAlpha`, `whereUuid`, `whereUlid`."],
        ],
        output: `
          GET /users/7      → User #7
          GET /users/abc    → 404 Not Found
          GET /greet        → Hello Guest
          GET /fr/docs      → 404 Not Found
        `,
      }),
      tip("لو عايز constraint على كل route فيه `{id}`، حطه مرة واحدة في `AppServiceProvider::boot()`: `Route::pattern('id', '[0-9]+');`.",
        "To constrain every route that has `{id}`, set it once in `AppServiceProvider::boot()`: `Route::pattern('id', '[0-9]+');`."),
      mistake("ترتيب الـ routes مهم: لو كتبت `/posts/{post}` قبل `/posts/create`، كلمة `create` هتتعامل كـ `{post}`. حط الـ static routes الأول، أو استخدم constraints.",
        "Route order matters: if `/posts/{post}` is declared before `/posts/create`, the word `create` is captured as `{post}`. Declare static routes first or use constraints."),
    ]),
    sec('named', t("الـ Named Routes", "Named routes"), [
      p("بدل ما تكتب `/admin/users/5/edit` في 30 مكان، تدي الـ route اسم وتولد الـ URL بـ `route()`. لو غيّرت الـ URL بعدين، كل الروابط بتتظبط لوحدها.",
        "Instead of writing `/admin/users/5/edit` in 30 places, name the route and generate URLs with `route()`. If you change the URL later, every link updates automatically."),
      code('php', `
        <?php
        Route::get('/users/{user}/profile', [ProfileController::class, 'show'])
            ->name('users.profile');

        // generating URLs
        $url = route('users.profile', ['user' => 5]);            // http://app.test/users/5/profile
        $url = route('users.profile', ['user' => 5, 'tab' => 'posts']); // ...?tab=posts
        return redirect()->route('users.profile', $user);         // pass model → uses its key
        $request->routeIs('users.*');                             // true inside that route
      `, {
        notes: [
          [7, "أي key مش parameter في الـ route بيتحول لـ query string.", "Any key that is not a route parameter becomes a query string."],
          [8, "ممكن تبعت الـ model نفسه و Laravel ياخد `getRouteKey()` منه.", "You can pass the model itself and Laravel uses its `getRouteKey()`."],
        ],
      }),
      code('blade', `
        <a href="{{ route('users.profile', $user) }}">Profile</a>
        <a href="{{ route('users.profile', $user) }}" @class(['active' => request()->routeIs('users.profile')])>Me</a>
      `),
    ]),
    sec('groups', t("الـ Route Groups", "Route groups"), [
      p("الـ groups بتخليك تشارك attributes (prefix، name prefix، middleware، controller) بين routes كتير. ممكن تتداخل جوه بعض والـ attributes بتتجمع.",
        "Groups let many routes share attributes (prefix, name prefix, middleware, controller). They can nest and attributes are merged."),
      code('php', `
        <?php
        Route::middleware(['auth', 'verified'])
            ->prefix('admin')
            ->name('admin.')
            ->group(function () {
                Route::get('/dashboard', DashboardController::class)->name('dashboard'); // admin.dashboard → /admin/dashboard

                Route::controller(UserController::class)
                    ->prefix('users')
                    ->name('users.')
                    ->group(function () {
                        Route::get('/', 'index')->name('index');          // admin.users.index
                        Route::get('/{user}', 'show')->name('show');      // admin.users.show
                        Route::delete('/{user}', 'destroy')->name('destroy')->middleware('can:delete,user');
                    });
            });

        // subdomain routing
        Route::domain('{tenant}.myapp.com')->group(function () {
            Route::get('/', fn (string $tenant) => "Tenant: $tenant");
        });
      `, {
        notes: [
          [4, "لاحظ النقطة في آخر `admin.` — الأسماء بتتلزق ببعض كـ string عادي.", "Note the trailing dot in `admin.` — names are concatenated as plain strings."],
          [8, "`Route::controller` بيخليك تكتب اسم الـ method بس.", "`Route::controller` lets you write just the method name."],
          [14, "middleware إضافي على route واحد جوه الـ group.", "Extra middleware on a single route inside the group."],
          [19, "الـ subdomain parameter بيتبعت كأول argument.", "The subdomain parameter is passed as the first argument."],
        ],
      }),
      diagram(`
        flowchart TD
          G["Group: auth, verified / prefix admin / name admin."] --> D["GET /admin/dashboard  admin.dashboard"]
          G --> U["Group: controller UserController / prefix users / name users."]
          U --> I["GET /admin/users  admin.users.index"]
          U --> S["GET /admin/users/{user}  admin.users.show"]
          U --> X["DELETE /admin/users/{user}  + can:delete,user"]
      `, t("الـ attributes بتتجمع من الـ group الخارجي للداخلي", "Attributes accumulate from the outer group to the inner one")),
    ]),
    sec('web-vs-api', t("web.php ضد api.php", "web.php vs api.php"), [
      version("في **Laravel 11+** ملف `routes/api.php` مش موجود افتراضياً. بتعمله بـ `php artisan install:api` اللي بيسطّب Sanctum ويضيف `api:` في `withRouting()` جوه `bootstrap/app.php`.",
        "In **Laravel 11+** `routes/api.php` does not exist by default. Create it with `php artisan install:api`, which installs Sanctum and adds `api:` to `withRouting()` in `bootstrap/app.php`."),
      table(
        [t("الخاصية", "Aspect"), 'routes/web.php', 'routes/api.php'],
        [t("الـ middleware group", "Middleware group"), 'web', 'api'],
        [t("Session و cookies", "Session & cookies"), t("أيوه", "Yes"), t("لأ (stateless)", "No (stateless)")],
        [t("CSRF protection", "CSRF protection"), t("أيوه", "Yes"), t("لأ", "No")],
        [t("الـ URL prefix", "URL prefix"), t("مفيش", "None"), '/api'],
        [t("الاستخدام", "Use for"), t("صفحات Blade و Inertia/Livewire", "Blade pages, Inertia/Livewire"), t("JSON لموبايل أو SPA أو services", "JSON for mobile, SPAs or services")],
      ),
      code('php', `
        <?php
        // bootstrap/app.php
        return Application::configure(basePath: dirname(__DIR__))
            ->withRouting(
                web: __DIR__.'/../routes/web.php',
                api: __DIR__.'/../routes/api.php',
                apiPrefix: 'api/v1',
                commands: __DIR__.'/../routes/console.php',
                health: '/up',
            )
            ->create();
      `, { notes: [[7, "تقدر تغير الـ prefix، مثلاً `api/v1` للـ versioning.", "You can change the prefix, e.g. `api/v1` for versioning."]] }),
    ]),
    sec('caching', t("Fallback و route:list و Route Caching", "Fallback, route:list and route caching"), [
      code('bash', `
        php artisan route:list                 # every route, method, name, action, middleware
        php artisan route:list --path=admin -v # filter + show middleware
        php artisan route:cache                # compile routes into bootstrap/cache/routes-v7.php
        php artisan route:clear
      `),
      code('php', `
        <?php
        // must be the LAST route registered
        Route::fallback(fn () => response()->view('errors.404', [], 404));
      `),
      p("الـ `route:cache` بيحوّل كل الـ routes لـ array جاهز بيتحمل في ملف واحد، فبدل ما Laravel يقرا ويسجل مئات الـ routes في كل request، بيعمل `require` لملف واحد. في apps كبيرة الفرق ممكن يوصل لعشرات الـ milliseconds لكل request.",
        "`route:cache` compiles all routes into a ready-made array in one file, so instead of parsing and registering hundreds of routes per request, Laravel `require`s one file. In large apps this can save tens of milliseconds per request."),
      warn("بعد `route:cache` أي تعديل في `routes/*.php` مش هيبان لحد ما تعمل `route:clear` أو cache تاني. عشان كده بنعمله في الـ deploy script بس، مش في local.",
        "After `route:cache`, edits to `routes/*.php` are ignored until you run `route:clear` or re-cache. That is why it belongs in the deploy script only, not in local development."),
      best("استخدم named routes في كل حتة، controllers بدل closures (الـ closures كانت بتمنع الـ caching في الإصدارات القديمة وبتصعب القراءة)، وراجع `route:list` في الـ code review.",
        "Use named routes everywhere, controllers rather than closures (closures blocked caching in older versions and hurt readability), and review `route:list` during code review."),
    ]),
  ],
  quiz: [
    { q: t("إيه اللي بيحصل في `GET /users/abc` لو الـ route فيه `->whereNumber('id')`؟", "What happens on `GET /users/abc` if the route has `->whereNumber('id')`?"),
      options: [t("الـ closure بيستقبل abc", "The closure receives abc"), t("404 لأن مفيش route مطابق", "404 because no route matches"), t("500 error", "A 500 error"), t("422 validation error", "A 422 validation error")],
      answer: 1, explanation: t("الـ constraint جزء من الـ matching؛ لو فشل يبقى الـ route مش مطابق فبيرجع 404.", "The constraint is part of matching; if it fails the route does not match, so a 404 is returned."), difficulty: 'beginner' },
    { q: t("ليه نستخدم `route('posts.show', $post)` بدل `'/posts/'.$post->id`؟", "Why use `route('posts.show', $post)` instead of `'/posts/'.$post->id`?"),
      options: [t("أسرع في التنفيذ", "It executes faster"), t("لو الـ URL اتغير الروابط بتتحدث لوحدها", "If the URL changes, links update automatically"), t("إجباري في Laravel", "Laravel requires it"), t("بيعمل cache للـ route", "It caches the route")],
      answer: 1, explanation: t("الاسم ثابت والـ URL ممكن يتغير؛ ده بيقلل الأخطاء وقت الـ refactoring.", "The name is stable while the URL may change, reducing breakage during refactors."), difficulty: 'beginner' },
    { q: t("في Laravel 12 إزاي تضيف `routes/api.php`؟", "In Laravel 12, how do you add `routes/api.php`?"),
      options: [t("موجود افتراضياً", "It exists by default"), t("`php artisan install:api`", "`php artisan install:api`"), t("`php artisan make:api`", "`php artisan make:api`"), t("تعدل `RouteServiceProvider`", "Edit `RouteServiceProvider`")],
      answer: 1, explanation: t("من Laravel 11 الـ skeleton بقى slim و `RouteServiceProvider` اتشال؛ `install:api` بيعمل الملف ويسطب Sanctum.", "Since Laravel 11 the skeleton is slim and `RouteServiceProvider` is gone; `install:api` creates the file and installs Sanctum."), difficulty: 'intermediate' },
    { q: t("group بـ `name('admin.')` وجواه group بـ `name('users.')` وroute بـ `name('index')`. الاسم النهائي؟", "A group `name('admin.')` contains a group `name('users.')` with a route `name('index')`. Final name?"),
      options: [t('index', 'index'), t('users.index', 'users.index'), t('admin.users.index', 'admin.users.index'), t('admin.index', 'admin.index')],
      answer: 2, explanation: t("الأسماء بتتلزق من برا لجوا.", "Names are concatenated from outer to inner."), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t("routes لمدونة بسيطة", "Routes for a simple blog"), difficulty: 'beginner',
      requirements: [
        t("routes عامة: قائمة البوستات، عرض بوست بالـ slug (حروف صغيرة وأرقام وشرطة بس)، أرشيف `/archive/{year}/{month?}`", "Public routes: list posts, show a post by slug (lowercase letters, digits, dashes only), archive `/archive/{year}/{month?}`"),
        t("group للأدمن عليه `auth` و prefix `admin` و name `admin.`", "An admin group with `auth`, prefix `admin` and name `admin.`"),
        t("كل route ليه اسم", "Every route is named"),
      ],
      hints: [t("استخدم `whereNumber` للسنة والشهر و default للشهر", "Use `whereNumber` for year and month and a default month")],
      solution: { lang: 'php', code: `<?php
use App\\Http\\Controllers\\PostController;
use App\\Http\\Controllers\\ArchiveController;
use App\\Http\\Controllers\\Admin\\PostController as AdminPostController;
use Illuminate\\Support\\Facades\\Route;

Route::get('/posts', [PostController::class, 'index'])->name('posts.index');
Route::get('/posts/{slug}', [PostController::class, 'show'])
    ->where('slug', '[a-z0-9-]+')
    ->name('posts.show');

Route::get('/archive/{year}/{month?}', ArchiveController::class)
    ->whereNumber(['year', 'month'])
    ->name('archive');

Route::middleware('auth')->prefix('admin')->name('admin.')->group(function () {
    Route::controller(AdminPostController::class)->prefix('posts')->name('posts.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->name('store');
        Route::delete('/{id}', 'destroy')->whereNumber('id')->name('destroy');
    });
});

// ArchiveController::__invoke(string $year, ?string $month = null)` },
      explanation: t("الـ constraints بتحمي الـ controller من input غلط، والـ groups بتمنع التكرار، والأسماء بتخلي الـ Blade مستقل عن شكل الـ URL.", "Constraints shield the controller from bad input, groups prevent repetition and names decouple Blade from URL shape."),
    },
  ],
  interview: [
    { q: t("إيه فايدة `php artisan route:cache` وإمتى ممكن يعمل مشكلة؟", "What does `php artisan route:cache` do and when can it cause problems?"),
      a: t("بيحوّل الـ route definitions لملف PHP جاهز في `bootstrap/cache` فالتسجيل بيبقى `require` واحد بدل تنفيذ ملفات الـ routes. المشاكل: لو نسيت تعمل clear بعد تعديل في local الـ routes الجديدة مش هتظهر؛ والـ route names لازم تكون unique وإلا الـ cache يفشل.",
        "It compiles route definitions into a PHP file in `bootstrap/cache`, so registration becomes a single `require` instead of executing route files. Problems: forgetting to clear after edits in local hides new routes, and duplicate route names make caching fail."),
      level: 'junior', kind: 'concept' },
    { q: t("route `/posts/create` بيرجع 404 \"No query results for model\". ليه؟", "`/posts/create` returns 404 \"No query results for model\". Why?"),
      a: t("غالباً `/posts/{post}` متعرّف قبله فالـ router طابق `create` كـ `{post}` وحاول يجيب Post بـ id = create. الحل: رتب الـ static route الأول، أو استخدم `Route::resource` اللي بيرتبهم صح، أو حط constraint.",
        "Most likely `/posts/{post}` is declared first, so the router matched `create` as `{post}` and tried to load a Post with id `create`. Fix: declare the static route first, use `Route::resource` which orders them correctly, or add a constraint."),
      level: 'junior', kind: 'debugging' },
  ],
  related: ['laravel-controllers-middleware', 'laravel-request-lifecycle', 'laravel-blade-templates', 'http'],
  realWorld: [
    t("لوحة أدمن كلها تحت group واحد بـ auth و prefix", "An entire admin panel under one group with auth and a prefix"),
    t("SaaS multi-tenant بـ subdomain routing", "Multi-tenant SaaS with subdomain routing"),
    t("`route:cache` في كل deploy على production", "`route:cache` on every production deploy"),
  ],
};

const controllers: Lesson = {
  id: 'laravel-controllers-middleware',
  title: t("الـ Controllers والـ Middleware والـ Route Model Binding", "Controllers, Middleware and Route Model Binding"),
  summary: t("تنظيم الـ logic في controllers (عادية، resource، invokable)، وربط الـ models بالـ URL أوتوماتيك، وكتابة middleware وتسجيلها في Laravel 11+.", "Organising logic in controllers (plain, resource, invokable), binding models from the URL automatically, and writing and registering middleware in Laravel 11+."),
  difficulty: 'intermediate',
  minutes: 22,
  group: G,
  prerequisites: ['laravel-routing-basics', 'laravel-service-container'],
  objectives: [
    t("تعمل resource controller وتعرف الـ 7 actions والـ routes بتاعتهم", "Create a resource controller and know its 7 actions and routes"),
    t("تستخدم invokable controllers للـ single-action endpoints", "Use invokable controllers for single-action endpoints"),
    t("تستخدم implicit و explicit route model binding وتغير الـ key", "Use implicit and explicit route model binding and customise the key"),
    t("تكتب middleware بـ parameters وتسجلها global أو alias أو في group", "Write parameterised middleware and register it globally, as an alias or in a group"),
  ],
  sections: [
    sec('controllers', t("ليه Controllers؟", "Why controllers?"), [
      p("الـ closures في الـ routes حلوة للتجربة، بس لما الـ app يكبر `web.php` بيبقى 2000 سطر. الـ controller هو class بيجمع الـ actions المتعلقة ببعض، والـ container بيعمله resolve فتقدر تعمل inject لأي dependency في الـ constructor أو الـ method.",
        "Closures in routes are fine for experiments, but as the app grows `web.php` balloons to 2000 lines. A controller is a class grouping related actions; the container resolves it, so you can inject any dependency into its constructor or methods."),
      code('bash', `
        php artisan make:controller PostController                 # empty
        php artisan make:controller PostController --resource --model=Post
        php artisan make:controller Api/PostController --api --model=Post
        php artisan make:controller ShowDashboard --invokable
      `),
      code('php', `
        <?php
        namespace App\\Http\\Controllers;

        use App\\Models\\Post;
        use App\\Services\\PostStats;
        use Illuminate\\Http\\Request;

        class PostController extends Controller
        {
            public function __construct(private PostStats $stats) {}

            public function index(Request $request)
            {
                $posts = Post::latest()->paginate(15);
                return view('posts.index', ['posts' => $posts, 'total' => $this->stats->count()]);
            }

            public function show(Post $post)
            {
                return view('posts.show', compact('post'));
            }
        }
      `, {
        notes: [
          [10, "constructor injection بـ promoted property (PHP 8) — الـ container بيعمل `new PostStats` أوتوماتيك.", "Constructor injection with a promoted property (PHP 8) — the container builds `PostStats` automatically."],
          [12, "method injection: الـ `Request` بيتحقن في الـ method نفسها.", "Method injection: the `Request` is injected into the method itself."],
          [18, "الـ `Post $post` ده route model binding — هنشرحه تحت.", "`Post $post` is route model binding — explained below."],
        ],
      }),
    ]),
    sec('resource', t("الـ Resource Controllers", "Resource controllers"), [
      p("`Route::resource` سطر واحد بيعمل 7 routes بأسماء و methods ثابتة حسب الـ REST conventions. `Route::apiResource` بيعمل 5 بس (من غير `create` و `edit` لأن الـ API مالوش forms).",
        "`Route::resource` is one line that creates 7 routes with conventional names and methods. `Route::apiResource` creates only 5 (no `create`/`edit`, since an API has no forms)."),
      code('php', `
        <?php
        Route::resource('posts', PostController::class);
        Route::resource('posts', PostController::class)->only(['index', 'show']);
        Route::resource('posts', PostController::class)->except(['destroy']);
        Route::apiResource('posts', Api\\PostController::class);
        Route::resource('posts.comments', CommentController::class)->shallow();
      `, { notes: [[6, "nested resource؛ `shallow` بيخلي show/update/destroy على `/comments/{comment}` من غير الـ post.", "Nested resource; `shallow` puts show/update/destroy on `/comments/{comment}` without the post."]] }),
      table(
        ['Verb', 'URI', 'Action', 'Route name'],
        ['GET', '/posts', 'index', 'posts.index'],
        ['GET', '/posts/create', 'create', 'posts.create'],
        ['POST', '/posts', 'store', 'posts.store'],
        ['GET', '/posts/{post}', 'show', 'posts.show'],
        ['GET', '/posts/{post}/edit', 'edit', 'posts.edit'],
        ['PUT/PATCH', '/posts/{post}', 'update', 'posts.update'],
        ['DELETE', '/posts/{post}', 'destroy', 'posts.destroy'],
      ),
      h("Invokable controllers", "Invokable controllers"),
      p("لو الـ action مش بيدخل في CRUD (زي \"publish post\" أو \"export report\") اعمل controller فيه `__invoke` بس. ده بيخلي كل controller مسؤول عن حاجة واحدة (Single Responsibility).",
        "When an action does not fit CRUD (like \"publish post\" or \"export report\"), create a controller with only `__invoke`. Each controller then has a single responsibility."),
      code('php', `
        <?php
        class PublishPostController extends Controller
        {
            public function __invoke(Post $post)
            {
                $post->update(['published_at' => now()]);
                return back()->with('status', 'Published!');
            }
        }

        Route::post('/posts/{post}/publish', PublishPostController::class)->name('posts.publish');
      `),
    ]),
    sec('binding', t("الـ Route Model Binding", "Route model binding"), [
      p("لما تعمل type-hint لـ Eloquent model والـ parameter اسمه نفس اسم الـ segment، Laravel بيعمل `Post::findOrFail($value)` لوحده. لو مش موجود: 404 أوتوماتيك. ده بيوفر سطرين في كل action وبيوحد سلوك الـ 404.",
        "When you type-hint an Eloquent model and the variable name matches the route segment, Laravel runs `Post::findOrFail($value)` for you. Not found means an automatic 404. That saves two lines per action and unifies 404 behaviour."),
      code('php', `
        <?php
        // implicit binding by id
        Route::get('/posts/{post}', fn (Post $post) => $post);

        // bind by another column
        Route::get('/posts/{post:slug}', fn (Post $post) => $post);

        // scoped: the comment must belong to the post
        Route::get('/posts/{post}/comments/{comment:id}', fn (Post $post, Comment $comment) => $comment)
            ->scopeBindings();

        // include soft-deleted models
        Route::get('/trash/{post}', fn (Post $post) => $post)->withTrashed();

        // enum binding (PHP 8.1 backed enum)
        Route::get('/orders/status/{status}', fn (OrderStatus $status) => $status->value);

        // custom 404 behaviour
        Route::get('/u/{user}', fn (User $user) => $user)
            ->missing(fn () => redirect()->route('users.index'));
      `, {
        notes: [
          [6, "بيعمل `where slug = ?` بدل الـ primary key.", "Runs `where slug = ?` instead of the primary key."],
          [9, "بيعمل `$post->comments()->where('id', ...)` فمستحيل حد يجيب comment من بوست تاني.", "Runs `$post->comments()->where('id', ...)` so nobody can fetch a comment from a different post."],
          [15, "الـ enum binding بيرجع 404 لو القيمة مش من الـ cases.", "Enum binding returns 404 if the value is not a valid case."],
        ],
        output: `
          GET /posts/hello-world
          SQL: select * from posts where slug = 'hello-world' limit 1
        `,
      }),
      code('php', `
        <?php
        // app/Models/Post.php — make slug the default key everywhere
        public function getRouteKeyName(): string
        {
            return 'slug';
        }

        // explicit binding — AppServiceProvider::boot()
        Route::bind('user', fn (string $value) => User::where('username', $value)->firstOrFail());
      `),
      warn("الـ binding بيجيب الـ model بس، **مش** بيتأكد إن المستخدم مسموح له يشوفه. لازم authorization (policy) — وإلا هيبقى عندك IDOR vulnerability. شوف [[laravel-authorization]].",
        "Binding only loads the model; it does **not** check that the user may access it. You still need authorization (a policy), otherwise you have an IDOR vulnerability. See [[laravel-authorization]]."),
    ]),
    sec('middleware', t("الـ Middleware", "Middleware"), [
      p("الـ middleware طبقة بتلف الـ request زي البصلة (زي ما شفنا في الـ lifecycle). كل middleware بيقدر يوقف الـ request (يرجع response بدري)، يعدّل فيه، أو يعدّل الـ response وهو راجع. أمثلة جاهزة: `auth`, `guest`, `verified`, `throttle`, `can`, `signed`.",
        "Middleware wraps the request like onion layers (as in the lifecycle). Each one can stop the request (return an early response), modify it, or modify the response on its way back. Built-ins include `auth`, `guest`, `verified`, `throttle`, `can`, `signed`."),
      code('php', `
        <?php
        namespace App\\Http\\Middleware;

        use Closure;
        use Illuminate\\Http\\Request;
        use Symfony\\Component\\HttpFoundation\\Response;

        class EnsureUserHasRole
        {
            public function handle(Request $request, Closure $next, string ...$roles): Response
            {
                if (! $request->user() || ! in_array($request->user()->role, $roles, true)) {
                    abort(403, 'Insufficient role.');
                }

                return $next($request);
            }
        }
      `, {
        notes: [
          [10, "الـ parameters بعد `$next` بتيجي من `role:admin,editor` — variadic بيلم كل القيم.", "Parameters after `$next` come from `role:admin,editor` — the variadic collects them all."],
          [12, "قبل `$next` = before middleware؛ هنا بنوقف الـ request بـ 403.", "Before `$next` = before-middleware; here we stop the request with a 403."],
        ],
      }),
      version("في **Laravel 11+** مفيش `app/Http/Kernel.php`. التسجيل كله في `bootstrap/app.php` جوه `withMiddleware()`.",
        "In **Laravel 11+** there is no `app/Http/Kernel.php`. All registration lives in `bootstrap/app.php` inside `withMiddleware()`."),
      code('php', `
        <?php
        // bootstrap/app.php
        ->withMiddleware(function (Middleware $middleware) {
            $middleware->alias([
                'role' => \\App\\Http\\Middleware\\EnsureUserHasRole::class,
            ]);
            $middleware->append(\\App\\Http\\Middleware\\ResponseTime::class);   // global, last
            $middleware->web(append: [\\App\\Http\\Middleware\\SetLocale::class]); // web group only
            $middleware->api(prepend: [\\App\\Http\\Middleware\\ForceJson::class]);
            $middleware->validateCsrfTokens(except: ['stripe/*']);
            $middleware->redirectGuestsTo('/login');
        })

        // routes/web.php
        Route::middleware(['auth', 'role:admin,editor'])->group(function () { /* ... */ });
        Route::get('/public', PublicController::class)->withoutMiddleware('auth');
      `, {
        notes: [
          [4, "الـ alias اسم قصير تستخدمه في الـ routes.", "An alias is a short name used in routes."],
          [7, "`append` = global على كل request.", "`append` = global on every request."],
          [10, "استثناء الـ webhooks من الـ CSRF (هي جاية من سيرفر تاني مش من form).", "Exclude webhooks from CSRF (they come from another server, not a form)."],
        ],
      }),
      table(
        [t("النوع", "Kind"), t("بيتسجل إزاي", "Registered via"), t("بيشتغل على", "Runs on")],
        ['Global', '`$middleware->append()` / `prepend()`', t("كل request حتى الـ 404", "Every request, even 404s")],
        ['Group', '`$middleware->web()` / `api()` / `appendToGroup()`', t("الـ routes في الملف ده", "Routes in that file")],
        ['Route / alias', "`->middleware('role:admin')`", t("routes محددة", "Specific routes")],
        [t("Controller (HasMiddleware)", "Controller (HasMiddleware)"), '`public static function middleware()`', t("actions في الـ controller", "Actions in the controller")],
      ),
      code('php', `
        <?php
        use Illuminate\\Routing\\Controllers\\HasMiddleware;
        use Illuminate\\Routing\\Controllers\\Middleware;

        class InvoiceController extends Controller implements HasMiddleware
        {
            public static function middleware(): array
            {
                return [
                    'auth',
                    new Middleware('role:accountant', only: ['store', 'destroy']),
                ];
            }
        }
      `, { title: t("middleware على مستوى الـ controller (Laravel 11+)", "Controller-level middleware (Laravel 11+)") }),
      mistake("تحط business logic في middleware (زي حساب خصم للطلب). الـ middleware للحاجات الـ cross-cutting: auth، locale، logging، headers. الـ logic مكانه service.",
        "Putting business logic in middleware (like computing an order discount). Middleware is for cross-cutting concerns: auth, locale, logging, headers. Logic belongs in a service."),
      best("خلي الـ controller رفيع (thin): استقبل الـ request validated، نادي service أو action، ورجّع response. أي حاجة أكتر من كده انقلها برا.",
        "Keep controllers thin: receive a validated request, call a service or action, return a response. Move anything heavier out."),
    ]),
  ],
  quiz: [
    { q: t("`Route::apiResource('posts', ...)` بيعمل كام route؟", "How many routes does `Route::apiResource('posts', ...)` create?"),
      options: [t('4', '4'), t('5', '5'), t('7', '7'), t('8', '8')],
      answer: 1, explanation: t("index, store, show, update, destroy — من غير create و edit.", "index, store, show, update, destroy — without create and edit."), difficulty: 'beginner' },
    { q: t("route `/posts/{post:slug}` وفي الـ controller `Post $post`. لو الـ slug مش موجود؟", "Route `/posts/{post:slug}` with `Post $post` in the controller. If the slug does not exist?"),
      options: [t("`$post` بيبقى null", "`$post` is null"), t("404 أوتوماتيك", "Automatic 404"), t("500", "500"), t("بيعمل model جديد فاضي", "An empty new model is created")],
      answer: 1, explanation: t("الـ implicit binding بيستخدم firstOrFail فبيرمي ModelNotFoundException اللي بتتحول لـ 404.", "Implicit binding uses firstOrFail, throwing ModelNotFoundException which renders as 404."), difficulty: 'beginner' },
    { q: t("فين بتسجل middleware alias في Laravel 12؟", "Where do you register a middleware alias in Laravel 12?"),
      options: [t('app/Http/Kernel.php', 'app/Http/Kernel.php'), t('bootstrap/app.php', 'bootstrap/app.php'), t('config/app.php', 'config/app.php'), t('routes/web.php', 'routes/web.php')],
      answer: 1, explanation: t("الـ Kernel اتشال في Laravel 11؛ كل حاجة في `withMiddleware()`.", "The Kernel was removed in Laravel 11; everything lives in `withMiddleware()`."), difficulty: 'intermediate' },
    { q: t("إيه فايدة `scopeBindings()`؟", "What does `scopeBindings()` do?"),
      options: [t("بيعمل cache للـ models", "Caches the models"), t("بيتأكد إن الـ child model تابع للـ parent", "Ensures the child model belongs to the parent"), t("بيعمل eager loading", "Eager loads relations"), t("بيضيف authorization", "Adds authorization")],
      answer: 1, explanation: t("بيجيب الـ child عن طريق الـ relationship بتاع الـ parent، فلو مش تابع له بيرجع 404.", "It resolves the child through the parent relationship, returning 404 if it does not belong."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("middleware لصيانة جزئية", "A partial-maintenance middleware"), difficulty: 'intermediate',
      requirements: [
        t("اعمل middleware `feature:{name}` بيرجع 503 لو `config('features.{name}')` بـ false", "Create middleware `feature:{name}` returning 503 when `config('features.{name}')` is false"),
        t("سجله كـ alias وطبقه على group الـ checkout", "Register it as an alias and apply it to the checkout group"),
        t("رجّع JSON لو الـ request عايز JSON و view غير كده", "Return JSON if the request expects JSON, a view otherwise"),
      ],
      hints: [t("`$request->expectsJson()`", "`$request->expectsJson()`")],
      solution: { lang: 'php', code: `<?php
namespace App\\Http\\Middleware;

use Closure;
use Illuminate\\Http\\Request;
use Symfony\\Component\\HttpFoundation\\Response;

class FeatureEnabled
{
    public function handle(Request $request, Closure $next, string $feature): Response
    {
        if (! config("features.$feature", false)) {
            return $request->expectsJson()
                ? response()->json(['message' => "Feature [$feature] is temporarily disabled."], 503)
                : response()->view('errors.feature-off', ['feature' => $feature], 503);
        }

        return $next($request);
    }
}

// bootstrap/app.php
// $middleware->alias(['feature' => \\App\\Http\\Middleware\\FeatureEnabled::class]);

// routes/web.php
// Route::middleware(['auth', 'feature:checkout'])->prefix('checkout')->group(...);` },
      explanation: t("الـ parameter بييجي بعد الـ `:`؛ والـ early return قبل `$next` بيمنع الـ controller من التنفيذ خالص.", "The parameter comes after `:`; returning early before `$next` prevents the controller from running at all."),
    },
  ],
  interview: [
    { q: t("إيه الفرق بين implicit و explicit route model binding؟", "Implicit vs explicit route model binding?"),
      a: t("الـ implicit بيعتمد على convention: اسم الـ variable = اسم الـ segment والنوع Eloquent model، فبيعمل findOrFail بالـ route key (افتراضي id أو `getRouteKeyName` أو `{post:slug}`). الـ explicit بتسجل بنفسك `Route::bind` أو `Route::model` عشان logic مخصوص (مثلاً بحث بـ username أو includes بشروط).",
        "Implicit relies on convention: the variable name matches the segment and the type is an Eloquent model, so Laravel runs findOrFail on the route key (id by default, `getRouteKeyName`, or `{post:slug}`). Explicit means registering `Route::bind` or `Route::model` yourself for custom resolution logic (e.g. lookup by username or with conditions)."),
      level: 'junior', kind: 'concept' },
    { q: t("controller فيه 25 method. هتعمل إيه؟", "A controller has 25 methods. What do you do?"),
      a: t("أقسمه: CRUD في resource controller، وكل action خارج CRUD في invokable controller (PublishPost، ExportPosts)، والـ logic يتنقل لـ services/actions، والـ validation لـ Form Requests. القاعدة: لو محتاج تضيف verb جديد للـ URL فكّر فيه كـ resource جديد (مثلاً `POST /posts/{post}/publication`).",
        "Split it: CRUD in a resource controller, each non-CRUD action in an invokable controller (PublishPost, ExportPosts), move logic to services/actions and validation to Form Requests. Rule of thumb: if you need a new verb in the URL, model it as a new resource (e.g. `POST /posts/{post}/publication`)."),
      level: 'mid', kind: 'scenario' },
  ],
  related: ['laravel-routing-basics', 'laravel-request-lifecycle', 'laravel-validation', 'laravel-authorization', 'laravel-architecture-patterns'],
  realWorld: [
    t("تنظيم admin panel كـ resource controllers متداخلة", "Structuring an admin panel as nested resource controllers"),
    t("middleware بيضبط الـ locale من header أو URL", "Middleware setting the locale from a header or URL"),
    t("روابط مقروءة بالـ slug لـ SEO عن طريق `getRouteKeyName`", "SEO-friendly slug URLs via `getRouteKeyName`"),
  ],
};

const lessons: Lesson[] = [routingBasics, controllers];
export default lessons;
