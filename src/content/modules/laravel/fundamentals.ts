import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الأساسيات', 'Fundamentals');

const intro: Lesson = {
  id: 'laravel-intro',
  title: t('يعني إيه Laravel وليه نستخدمه؟', 'What Laravel Is and Why We Use It'),
  summary: t('Laravel framework مبني فوق PHP بيديك routing و ORM و validation و queues و auth جاهزين بدل ما تكتبهم من الصفر.', 'Laravel is a framework built on PHP that gives you routing, an ORM, validation, queues and auth out of the box instead of writing them from scratch.'),
  difficulty: 'beginner',
  minutes: 16,
  group: G,
  prerequisites: ['php', 'php-oop'],
  objectives: [
    t('تفهم Laravel بيبني إزاي فوق PHP و Composer و OOP', 'Understand how Laravel builds on PHP, Composer and OOP'),
    t('تقارن بين core PHP و Laravel في نفس الـ feature', 'Compare core PHP and Laravel implementing the same feature'),
    t('تقارن Laravel بـ Express من حيث الفلسفة والـ process model', 'Compare Laravel with Express in philosophy and process model'),
    t('تفهم الـ MVC وإزاي الـ request بيعدي على Route ثم Controller ثم Model ثم View', 'Understand MVC and how a request flows Route → Controller → Model → View'),
    t('تعرف أهم أدوات الـ ecosystem وإمتى تحتاجها', 'Know the key ecosystem tools and when you need them'),
  ],
  sections: [
    sec('what', t('Laravel ده إيه بالظبط؟', 'What exactly is Laravel?'), [
      p("بص، Laravel مش لغة جديدة — هو **PHP framework**، يعني مجموعة classes مكتوبة بـ PHP عادي جداً، متنظمة بحيث تحل المشاكل اللي بتقابلها في كل web app: الـ routing، الكلام مع الـ database، الـ validation، الـ sessions، الـ auth، الـ emails، الـ background jobs. بدل ما كل مشروع تعيد اختراع العجلة، Laravel بيديك عجلة متجربة على ملايين المشاريع.",
        "Laravel is not a new language — it is a **PHP framework**: a set of plain PHP classes organised to solve the problems every web app faces: routing, talking to the database, validation, sessions, authentication, email, background jobs. Instead of reinventing the wheel per project, Laravel gives you a wheel battle-tested by millions of applications."),
      p("الفلسفة بتاعته اسمها *batteries included* و *developer happiness*: الـ API بتاعه مقروء زي الجملة الإنجليزي (`User::where('active', true)->latest()->get()`)، وفيه conventions لو مشيت عليها مش هتكتب configuration تقريباً.",
        "Its philosophy is *batteries included* and *developer happiness*: the API reads like English (`User::where('active', true)->latest()->get()`), and it follows conventions so that if you respect them you write almost no configuration."),
      version("الكورس ده بيستهدف **Laravel 12** على **PHP 8.3+**. Laravel 12 (فبراير 2025) هو maintenance release فوق الـ *slim skeleton* اللي اتعمل في Laravel 11، فأي حاجة هتشوفها مكتوب عليها \"Laravel 11+\" شغالة في 12.",
        "This course targets **Laravel 12** on **PHP 8.3+**. Laravel 12 (February 2025) is a maintenance release on top of the *slim skeleton* introduced in Laravel 11, so anything marked \"Laravel 11+\" applies to 12."),
    ]),
    sec('builds-on-php', t('Laravel بيبني إزاي فوق PHP؟', 'How Laravel builds on PHP'), [
      p("كل حاجة اتعلمتها في [[php]] و [[php-oop]] لسه شغالة هنا. Laravel بيستخدم:",
        "Everything you learned in [[php]] and [[php-oop]] still applies. Laravel relies on:"),
      ul(
        ["**Composer + PSR-4 autoloading**: الـ namespace `App\\Models\\User` بيتحول تلقائي لملف `app/Models/User.php` من غير `require`.", "**Composer + PSR-4 autoloading**: the namespace `App\\Models\\User` maps automatically to `app/Models/User.php` with no `require` calls."],
        ["**OOP**: classes و interfaces و traits (زي `HasFactory`, `Notifiable`) و type-hints في كل حتة.", "**OOP**: classes, interfaces, traits (like `HasFactory`, `Notifiable`) and type-hints everywhere."],
        ["**Reflection**: الـ service container بيقرا الـ type-hints بتاعة الـ constructor عشان يعمل dependency injection أوتوماتيك.", "**Reflection**: the service container reads constructor type-hints to perform automatic dependency injection."],
        ["**Magic methods**: `__get` و `__call` و `__callStatic` هي اللي بتخلي `$user->name` و `User::where()` و الـ Facades يشتغلوا.", "**Magic methods**: `__get`, `__call` and `__callStatic` power `$user->name`, `User::where()` and Facades."],
        ["**نفس الـ request model**: تحت PHP-FPM، كل request بيبدأ process state جديد، Laravel بيعمل boot، يرد، والـ memory بتتمسح.", "**The same request model**: under PHP-FPM each request starts with fresh state; Laravel boots, responds, and memory is discarded."],
      ),
      code('json', `
        {
          "autoload": {
            "psr-4": {
              "App\\\\": "app/",
              "Database\\\\Factories\\\\": "database/factories/",
              "Database\\\\Seeders\\\\": "database/seeders/"
            }
          }
        }
      `, {
        title: t('جزء من composer.json', 'Excerpt from composer.json'),
        notes: [[4, 'أي class في namespace `App\\` بيتدور عليه جوه فولدر `app/`.', 'Any class under the `App\\` namespace is looked up inside `app/`.']],
      }),
    ]),
    sec('core-vs-laravel', t('Core PHP مقابل Laravel: نفس الـ feature', 'Core PHP vs Laravel: the same feature'), [
      p("خلينا نعمل endpoint بيرجع post بالـ id بتاعه كـ JSON. الأول بـ PHP خام:",
        "Let's build an endpoint that returns a post by id as JSON. First with raw PHP:"),
      code('php', `
        <?php
        // public/index.php — plain PHP
        $pdo = new PDO('mysql:host=127.0.0.1;dbname=blog', 'root', 'secret', [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        ]);

        $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

        if ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('#^/posts/(\\d+)$#', $path, $m)) {
            $stmt = $pdo->prepare('SELECT id, title, body FROM posts WHERE id = ?');
            $stmt->execute([$m[1]]);
            $post = $stmt->fetch(PDO::FETCH_ASSOC);

            header('Content-Type: application/json');
            if (! $post) {
                http_response_code(404);
                echo json_encode(['message' => 'Not found']);
                exit;
            }
            echo json_encode($post);
            exit;
        }
        http_response_code(404);
      `, {
        notes: [
          [3, 'الـ credentials مكتوبة في الكود — مفيش `.env`.', 'Credentials are hard-coded — there is no `.env`.'],
          [9, 'الـ routing معمول بـ regex يدوي؛ مع 50 route الملف ده هيبقى كابوس.', 'Routing is a hand-written regex; with 50 routes this file becomes a nightmare.'],
          ['15-19', 'الـ 404 والـ headers والـ JSON كلهم شغل يدوي.', '404 handling, headers and JSON encoding are all manual.'],
        ],
      }),
      p("ونفس الحاجة في Laravel:", "The same thing in Laravel:"),
      code('php', `
        <?php
        // routes/api.php
        use App\\Models\\Post;
        use Illuminate\\Support\\Facades\\Route;

        Route::get('/posts/{post}', fn (Post $post) => $post->only('id', 'title', 'body'));
      `, {
        notes: [
          [6, 'الـ `{post}` بيتحول لـ `Post` model عن طريق route model binding — لو مش موجود Laravel يرجع 404 JSON لوحده.', '`{post}` is resolved to a `Post` model via route model binding — if missing, Laravel returns a 404 JSON automatically.'],
          [6, 'الـ array اللي بترجع بيتحول لـ JSON response بـ header صح.', 'The returned array becomes a JSON response with the right header.'],
        ],
        output: `
          GET /api/posts/1
          {"id":1,"title":"Hello","body":"First post"}
        `,
      }),
      table(
        [t('المشكلة', 'Concern'), t('Core PHP', 'Core PHP'), t('Laravel', 'Laravel')],
        [t('الـ Routing', 'Routing'), t('regex و if يدوي', 'Manual regex and ifs'), t('`Route::get` + params + names + caching', '`Route::get` + params + names + caching')],
        [t('الـ Database', 'Database'), t('PDO و SQL يدوي', 'Raw PDO and SQL'), t('Eloquent ORM + migrations', 'Eloquent ORM + migrations')],
        [t('الـ Validation', 'Validation'), t('تكتب كل check بإيدك', 'Hand-written checks'), t('`$request->validate([...])` + 422 تلقائي', '`$request->validate([...])` + automatic 422')],
        [t('الأمان', 'Security'), t('CSRF و XSS على مسؤوليتك', 'CSRF and XSS are on you'), t('CSRF middleware و Blade escaping افتراضي', 'CSRF middleware and Blade escaping by default')],
        [t('الـ Config', 'Config'), t('hard-coded', 'Hard-coded'), t('`.env` + `config/*.php`', '`.env` + `config/*.php`')],
        [t('الشغل في الخلفية', 'Background work'), t('cron scripts', 'Cron scripts'), t('Queues + Scheduler', 'Queues + Scheduler')],
      ),
      tip("مش معنى كده إن core PHP وحش؛ لو بتعمل script صغير أو webhook واحد، framework كامل ممكن يبقى overkill. لكن أي app فيها users و DB و أكتر من كام route، Laravel بيوفر عليك أسابيع.",
        "This does not make core PHP bad; for a tiny script or a single webhook a full framework may be overkill. But for any app with users, a database and more than a handful of routes, Laravel saves you weeks."),
    ]),
    sec('vs-express', t('Laravel مقابل Express', 'Laravel vs Express'), [
      p("لو جاي من [[express]]: Express *minimal* — بيديك router و middleware وبس، وإنت بتختار ORM و validator و auth library. Laravel *full-stack opinionated* — كل ده جاي في الصندوق ومتكامل مع بعض.",
        "If you come from [[express]]: Express is *minimal* — it gives you a router and middleware, and you pick an ORM, a validator and an auth library. Laravel is *full-stack and opinionated* — all of that ships in the box and is integrated."),
      table(
        [t('النقطة', 'Aspect'), 'Express (Node.js)', 'Laravel (PHP)'],
        [t('الفلسفة', 'Philosophy'), t('minimal، اختار مكتباتك', 'Minimal, pick your libraries'), t('batteries included', 'Batteries included')],
        [t('الـ Process model', 'Process model'), t('process واحد عايش + event loop', 'One long-lived process + event loop'), t('boot لكل request تحت PHP-FPM (أو Octane عشان يفضل عايش)', 'Boots per request under PHP-FPM (or Octane to stay resident)')],
        ['ORM', t('Prisma / Sequelize / TypeORM (اختيارك)', 'Prisma / Sequelize / TypeORM (your choice)'), 'Eloquent (built-in)'],
        ['Validation', 'zod / joi / express-validator', t('Validator + Form Requests', 'Validator + Form Requests')],
        ['DI', t('مفيش container رسمي', 'No official container'), t('Service container أوتوماتيك', 'Automatic service container')],
        [t('Queues', 'Queues'), 'BullMQ', t('Queues مدمجة + Horizon', 'Built-in queues + Horizon')],
        ['Auth', 'Passport.js / custom JWT', 'Sanctum / Passport / Fortify'],
        [t('الـ Concurrency', 'Concurrency'), t('async I/O في نفس الـ process', 'Async I/O in the same process'), t('processes كتير متوازية (FPM workers)', 'Many parallel processes (FPM workers)')],
      ),
      info("الفرق في الـ process model مهم: في Express متغير global بيفضل عايش بين الـ requests (وممكن يسرّب data بين users). في Laravel العادي كل request بيبدأ نضيف — ودي ميزة أمان وبساطة، وتمنها إن الـ framework بيعمل boot كل مرة (وده اللي [[laravel-performance|Octane]] بيحله).",
        "The process-model difference matters: in Express a global variable survives between requests (and can leak data across users). In classic Laravel every request starts clean — a simplicity and safety win, paid for by booting the framework each time (which [[laravel-performance|Octane]] addresses)."),
    ]),
    sec('mvc', t('الـ Architecture: الـ MVC', 'Architecture: MVC'), [
      p("Laravel بيمشي على **MVC**: الـ *Model* بيمثل الـ data والـ business rules (Eloquent)، الـ *View* بيعرض (Blade أو JSON عن طريق API Resources)، والـ *Controller* هو الكاشير اللي بياخد الأوردر من الزبون، يكلم المطبخ (Model)، ويسلمك الطلب (View). وقبلهم الـ Router بيحدد مين الكاشير المسؤول، والـ middleware هي الأمن على باب المطعم.",
        "Laravel follows **MVC**: the *Model* represents data and business rules (Eloquent), the *View* renders output (Blade, or JSON via API Resources), and the *Controller* is the cashier who takes the order, talks to the kitchen (Model) and hands back the result (View). Before them, the Router decides which controller handles the request, and middleware act as the security guard at the door."),
      diagram(t(`
        flowchart LR
          B["المتصفح / Client"] -->|"HTTP Request"| R["Router - routes/web.php أو api.php"]
          R --> MW["Middleware - auth, csrf, throttle"]
          MW --> C["Controller"]
          C -->|"Eloquent"| M["Model"]
          M -->|"SQL"| DB[("Database")]
          DB --> M
          M --> C
          C -->|"view أو Resource"| V["View - Blade أو JSON"]
          V -->|"HTTP Response"| B
      `, `
        flowchart LR
          B["Browser / Client"] -->|"HTTP Request"| R["Router - routes/web.php or api.php"]
          R --> MW["Middleware - auth, csrf, throttle"]
          MW --> C["Controller"]
          C -->|"Eloquent"| M["Model"]
          M -->|"SQL"| DB[("Database")]
          DB --> M
          M --> C
          C -->|"view or Resource"| V["View - Blade or JSON"]
          V -->|"HTTP Response"| B
      `), t('رحلة الـ request في MVC بتاع Laravel', 'A request travelling through Laravel MVC')),
      code('php', `
        <?php
        // routes/web.php
        Route::get('/posts', [PostController::class, 'index'])->name('posts.index');

        // app/Http/Controllers/PostController.php
        namespace App\\Http\\Controllers;

        use App\\Models\\Post;

        class PostController extends Controller
        {
            public function index()
            {
                $posts = Post::where('published', true)->latest()->paginate(10);

                return view('posts.index', ['posts' => $posts]);
            }
        }
      `, {
        notes: [
          [3, 'الـ Router بيربط `GET /posts` بالـ method `index`.', 'The router maps `GET /posts` to the `index` method.'],
          [14, 'الـ Model بيبني SQL: `select * from posts where published = 1 order by created_at desc limit 10 offset 0`.', 'The model builds SQL: `select * from posts where published = 1 order by created_at desc limit 10 offset 0`.'],
          [16, 'الـ View (`resources/views/posts/index.blade.php`) بيعرض البيانات.', 'The view (`resources/views/posts/index.blade.php`) renders the data.'],
        ],
      }),
      mistake("غلطة مشهورة: تحط الـ business logic كلها في الـ controller (حساب الأسعار، إرسال emails، ...). الـ controller المفروض يبقى رفيع؛ هنتعلم نطلع الـ logic لـ services و actions في [[laravel-architecture-patterns]].",
        "A classic mistake: putting all business logic in the controller (pricing, sending emails...). Controllers should stay thin; you will learn to extract logic into services and actions in [[laravel-architecture-patterns]]."),
    ]),
    sec('ecosystem', t('الـ Ecosystem: هتحتاج إيه وإمتى', 'The ecosystem: what you need and when'), [
      table(
        [t('الأداة', 'Tool'), t('بتعمل إيه', 'What it does'), t('إمتى تستخدمها', 'When to use it')],
        ['Sanctum', t('API tokens و SPA cookie auth', 'API tokens and SPA cookie auth'), t('أي API لـ SPA أو mobile app بتاعتك', 'Any API for your own SPA or mobile app')],
        ['Passport', t('OAuth2 server كامل', 'Full OAuth2 server'), t('لما apps خارجية تعمل login بحسابات عندك', 'When third-party apps log in with your accounts')],
        ['Horizon', t('dashboard ومراقبة لـ Redis queues', 'Dashboard and supervision for Redis queues'), t('production queues على Redis', 'Production queues on Redis')],
        ['Reverb', t('WebSocket server رسمي', 'First-party WebSocket server'), t('real-time notifications و chat', 'Real-time notifications and chat')],
        ['Pulse / Telescope', t('مراقبة الأداء / debugging', 'Performance monitoring / debugging'), t('Pulse في prod، Telescope في dev', 'Pulse in prod, Telescope in dev')],
        ['Octane', t('يخلي الـ app عايش في الـ memory', 'Keeps the app resident in memory'), t('traffic عالي جداً', 'Very high traffic')],
        ['Forge / Cloud / Vapor', t('deployment و servers', 'Deployment and servers'), t('لما تطلع production', 'When you ship to production')],
      ),
      best("ابدأ بالـ core بس (routing, Eloquent, validation, auth) وضيف أدوات الـ ecosystem لما تحس بالمشكلة اللي بتحلها — مش من أول يوم.",
        "Start with the core only (routing, Eloquent, validation, auth) and add ecosystem tools when you feel the problem they solve — not on day one."),
    ]),
  ],
  quiz: [
    { q: t('إيه اللي بيخلي `App\\Models\\User` يتحمل من غير `require`؟', 'What loads `App\\Models\\User` without any `require`?'),
      options: [t('Blade', 'Blade'), t('Composer PSR-4 autoloading', 'Composer PSR-4 autoloading'), t('الـ .env', 'The .env file'), t('Artisan', 'Artisan')],
      answer: 1, explanation: t('Composer بيسجل autoloader بيحول الـ namespace لمسار ملف حسب الـ psr-4 mapping في composer.json.', 'Composer registers an autoloader that maps namespaces to file paths using the psr-4 mapping in composer.json.'), difficulty: 'beginner' },
    { q: t('في Laravel العادي تحت PHP-FPM، متغير static اتغير في request هيحصله إيه في الـ request اللي بعده؟', 'In classic Laravel under PHP-FPM, what happens to a static variable changed during one request in the next request?'),
      options: [t('هيفضل بالقيمة الجديدة', 'It keeps the new value'), t('بيرجع للقيمة الأصلية لأن كل request بيبدأ state جديد', 'It resets, because each request starts with fresh state'), t('بيتخزن في الـ session', 'It is stored in the session'), t('بيعمل error', 'It throws an error')],
      answer: 1, explanation: t('PHP بيمسح الـ memory بعد كل request؛ ده بيختلف عن Node/Express و Octane.', 'PHP discards memory after each request; this differs from Node/Express and Octane.'), difficulty: 'intermediate' },
    { q: t('في MVC، مين المسؤول عن تحويل البيانات لـ HTML أو JSON؟', 'In MVC, who is responsible for turning data into HTML or JSON?'),
      options: [t('الـ Model', 'The Model'), t('الـ Router', 'The Router'), t('الـ View (Blade أو API Resource)', 'The View (Blade or API Resource)'), t('الـ Middleware', 'Middleware')],
      answer: 2, explanation: t('الـ View layer هي الـ presentation؛ في APIs الـ API Resources بتلعب الدور ده.', 'The view layer is presentation; in APIs, API Resources play this role.'), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t('حوّل endpoint من core PHP لـ Laravel', 'Convert a core PHP endpoint to Laravel'), difficulty: 'beginner',
      requirements: [
        t('عندك script بيرجع كل الـ products اللي سعرها أقل من `?max=` كـ JSON', 'You have a script returning all products cheaper than `?max=` as JSON'),
        t('اكتب نفس الـ endpoint كـ route في `routes/api.php` بـ Eloquent', 'Write the same endpoint as a route in `routes/api.php` using Eloquent'),
        t('لو `max` مش موجود استخدم 1000 كقيمة افتراضية', 'Default `max` to 1000 when missing'),
      ],
      hints: [t('استخدم `$request->integer(\'max\', 1000)`', 'Use `$request->integer(\'max\', 1000)`')],
      expected: t('`GET /api/products?max=50` يرجع array JSON للمنتجات الأرخص من 50.', '`GET /api/products?max=50` returns a JSON array of products cheaper than 50.'),
      solution: { lang: 'php', code: `<?php
use App\\Models\\Product;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Route;

Route::get('/products', function (Request $request) {
    $max = $request->integer('max', 1000);

    return Product::where('price', '<', $max)
        ->orderBy('price')
        ->get(['id', 'name', 'price']);
});` },
      explanation: t('الـ Request بيتحقن أوتوماتيك، `integer()` بيعمل cast آمن، والـ Collection بتتحول لـ JSON. الـ SQL الناتج: `select id, name, price from products where price < ? order by price asc` مع binding — يعني مفيش SQL injection.', 'The Request is injected automatically, `integer()` casts safely, and the Collection becomes JSON. Generated SQL: `select id, name, price from products where price < ? order by price asc` with a binding — no SQL injection.'),
    },
  ],
  interview: [
    { q: t('ليه تختار Laravel بدل core PHP أو Express لمشروع جديد؟', 'Why choose Laravel over core PHP or Express for a new project?'),
      a: t('Laravel بيديك stack متكامل (routing, ORM, validation, auth, queues, scheduler, testing) بـ conventions موحدة، فالفريق بيبقى productive بسرعة والكود متوقع. مقارنة بـ core PHP بتكسب أمان افتراضي (CSRF, escaping, prepared statements) وهيكلة. مقارنة بـ Express بتكسب إن القطع متكاملة بدل ما تختار وتربط 10 مكتبات، والـ process-per-request بيقلل bugs الـ shared state. العيب: overhead في الـ boot (يتحل بالـ caching أو Octane) وإنك ملتزم بـ conventions الـ framework.',
        'Laravel provides an integrated stack (routing, ORM, validation, auth, queues, scheduler, testing) with shared conventions, so a team becomes productive quickly and code is predictable. Versus core PHP you gain secure defaults (CSRF, escaping, prepared statements) and structure. Versus Express you gain integrated pieces instead of choosing and wiring ten libraries, and the process-per-request model reduces shared-state bugs. Trade-offs: boot overhead (mitigated with caching or Octane) and committing to framework conventions.'),
      level: 'junior', kind: 'concept',
      followUps: [t('إمتى Laravel يبقى اختيار غلط؟', 'When would Laravel be the wrong choice?')],
      mistakes: [t('تقول إن PHP بطيء من غير ما تفرق بين boot cost و throughput', 'Claiming PHP is slow without distinguishing boot cost from throughput')] },
    { q: t('إزاي `User::where(...)` شغالة وهي static call على method مش static؟', 'How does `User::where(...)` work as a static call to a non-static method?'),
      a: t('Eloquent Model بيعرّف `__callStatic` اللي بيعمل `new static` ويحوّل الـ call لـ `__call`، و`__call` بيمرره لـ Eloquent Builder جديد (`newQuery()`). يعني الـ static syntax مجرد واجهة لطيفة فوق instance builder.',
        'The Eloquent Model defines `__callStatic`, which creates `new static` and forwards to `__call`, which in turn forwards to a fresh Eloquent Builder (`newQuery()`). The static syntax is just sugar over an instance builder.'),
      level: 'mid', kind: 'concept',
      followUps: [t('ونفس الفكرة بتستخدم فين تاني؟', 'Where else is the same trick used?')],
      mistakes: [t('الخلط بين ده والـ Facades — الـ Facades بتجيب الـ object من الـ container، مش بتعمل new', 'Confusing this with Facades — Facades fetch the object from the container rather than instantiating it')] },
  ],
  related: ['laravel-installation-structure', 'laravel-request-lifecycle', 'express', 'php-oop'],
  realWorld: [
    t('SaaS dashboards وأنظمة إدارة داخلية (ERP, CRM) بفريق صغير وسرعة تسليم عالية', 'SaaS dashboards and internal systems (ERP, CRM) built by small teams that need to ship fast'),
    t('Backends لـ mobile apps و SPAs باستخدام Sanctum و API Resources', 'Backends for mobile apps and SPAs using Sanctum and API Resources'),
    t('E-commerce و marketplaces مع queues للدفع والإيميلات', 'E-commerce and marketplaces using queues for payments and email'),
  ],
};

const install: Lesson = {
  id: 'laravel-installation-structure',
  title: t('التثبيت، Composer، الـ Structure، الـ .env و Artisan', 'Installation, Composer, Structure, .env and Artisan'),
  summary: t('إزاي تعمل مشروع Laravel 12، تفهم كل فولدر في الـ slim skeleton، تدير الـ config صح، وتستخدم Artisan.', 'How to create a Laravel 12 project, understand every folder of the slim skeleton, manage config correctly, and use Artisan.'),
  difficulty: 'beginner',
  minutes: 18,
  group: G,
  prerequisites: ['laravel-intro'],
  objectives: [
    t('تعمل مشروع جديد بالـ installer وتفهم الاختيارات', 'Create a new project with the installer and understand its prompts'),
    t('تفهم composer.json و composer.lock و require-dev', 'Understand composer.json, composer.lock and require-dev'),
    t('تعرف دور كل فولدر في Laravel 11+/12', 'Know the role of every folder in Laravel 11+/12'),
    t('تستخدم .env و config() صح وتفهم ليه env() بيرجع null بعد config:cache', 'Use .env and config() correctly and understand why env() returns null after config:cache'),
    t('تستخدم Artisan وتكتب command خاص بيك', 'Use Artisan and write your own command'),
  ],
  sections: [
    sec('install', t('عمل مشروع جديد', 'Creating a new project'), [
      p("محتاج PHP 8.2+ (إحنا بنستهدف 8.3+) و Composer. أسهل طريقة على Mac/Windows هي **Laravel Herd** (بيسطب PHP و Composer و installer في خطوة). أو بالـ installer:",
        "You need PHP 8.2+ (we target 8.3+) and Composer. The easiest path on Mac/Windows is **Laravel Herd** (installs PHP, Composer and the installer in one go). Or use the installer:"),
      code('bash', `
        composer global require laravel/installer
        laravel new shop
        cd shop
        composer run dev
      `, {
        notes: [
          [2, 'الـ installer بيسألك: starter kit (None / React / Vue / Livewire)، testing framework (Pest افتراضي)، والـ database.', 'The installer asks for a starter kit (None / React / Vue / Livewire), a testing framework (Pest by default) and the database.'],
          [4, '`composer run dev` بيشغل `php artisan serve` و `queue:listen` و `pail` (logs) و Vite مع بعض.', '`composer run dev` runs `php artisan serve`, `queue:listen`, `pail` (logs) and Vite together.'],
        ],
        output: `
          INFO  Server running on [http://127.0.0.1:8000].
          [queue] INFO  Processing jobs from the [default] queue.
          [vite]  VITE v6 ready in 312 ms
        `,
      }),
      p("بديل من غير installer: `composer create-project laravel/laravel shop`. ولو عايز Docker للـ dev فيه **Sail** (`php artisan sail:install`).",
        "Without the installer: `composer create-project laravel/laravel shop`. For Docker-based local dev there is **Sail** (`php artisan sail:install`)."),
      version("من Laravel 11، الـ database الافتراضية **SQLite** (ملف `database/database.sqlite` بيتعمل تلقائي) والـ queue والـ cache والـ session driver افتراضياً `database` — يعني المشروع بيشتغل من غير MySQL ولا Redis.",
        "Since Laravel 11 the default database is **SQLite** (`database/database.sqlite` is created automatically) and the queue, cache and session drivers default to `database` — the project runs without MySQL or Redis."),
    ]),
    sec('composer', t('Composer: مدير الـ dependencies', 'Composer: the dependency manager'), [
      p("Composer لـ PHP زي npm لـ Node. `composer.json` بيقول عايز إيه (version constraints)، و `composer.lock` بيسجل الـ versions اللي اتسطبت بالظبط.",
        "Composer is to PHP what npm is to Node. `composer.json` declares what you want (version constraints); `composer.lock` records the exact installed versions."),
      code('bash', `
        composer require spatie/laravel-permission     # production dependency
        composer require --dev laravel/telescope       # dev-only dependency
        composer install --no-dev --optimize-autoloader # on the production server
        composer update laravel/framework              # upgrade within constraints
        composer dump-autoload                         # rebuild the class map
      `, {
        notes: [
          [2, '`--dev` بيحطها في `require-dev` فمش هتتسطب في production.', '`--dev` puts it in `require-dev` so it is skipped in production.'],
          [3, '`install` بيقرا الـ lock file بالظبط — ده اللي بيضمن إن السيرفر عنده نفس versions جهازك.', '`install` reads the lock file exactly — guaranteeing the server gets the same versions as your machine.'],
        ],
      }),
      table(
        [t('الملف/الأمر', 'File/command'), t('الدور', 'Role')],
        ['composer.json', t('الـ constraints زي `^12.0` (أي 12.x)', 'Constraints such as `^12.0` (any 12.x)')],
        ['composer.lock', t('الـ versions المحددة — لازم يتعمله commit', 'Exact versions — must be committed')],
        ['vendor/', t('الكود المتسطب — ممنوع commit', 'Installed code — never commit')],
        ['composer install', t('يسطب من الـ lock', 'Installs from the lock')],
        ['composer update', t('يحل من جديد ويحدّث الـ lock', 'Re-resolves and rewrites the lock')],
      ),
      mistake("تعمل `composer update` على السيرفر production: ده ممكن يجيب versions جديدة ما اتجربتش. على السيرفر دايماً `composer install`.",
        "Running `composer update` on the production server can pull untested versions. On servers always run `composer install`."),
    ]),
    sec('structure', t('الـ Directory structure في Laravel 11+/12', 'Directory structure in Laravel 11+/12'), [
      code('text', `
        shop/
        ├── app/
        │   ├── Http/Controllers/Controller.php
        │   ├── Models/User.php
        │   └── Providers/AppServiceProvider.php
        ├── bootstrap/
        │   ├── app.php          # routing, middleware, exceptions config
        │   └── providers.php    # list of service providers
        ├── config/              # app.php, database.php, queue.php ...
        ├── database/
        │   ├── factories/  migrations/  seeders/
        │   └── database.sqlite
        ├── public/index.php     # the single entry point
        ├── resources/views/  resources/js/  resources/css/
        ├── routes/
        │   ├── web.php
        │   └── console.php      # closure commands + schedule
        ├── storage/             # logs, compiled views, cache, uploads
        ├── tests/Feature/  tests/Unit/
        ├── .env  .env.example
        ├── artisan
        └── composer.json
      `, {
        notes: [
          [6, 'هنا بتظبط الـ middleware والـ exceptions والـ routing بدل Kernel.php و Handler.php القدام.', 'Here you configure middleware, exceptions and routing instead of the old Kernel.php and Handler.php.'],
          [14, 'كل request بيدخل من هنا بس؛ الـ web server لازم يشاور على `public/` مش على root المشروع.', 'Every request enters here only; the web server must point at `public/`, not the project root.'],
          [18, 'مفيش `routes/api.php` افتراضي — بيتعمل بـ `php artisan install:api`.', 'There is no `routes/api.php` by default — create it with `php artisan install:api`.'],
        ],
      }),
      version("الـ *slim skeleton* اتعمل في Laravel 11 وكمل في 12.", "The *slim skeleton* was introduced in Laravel 11 and continues in 12."),
      table(
        [t('Laravel ≤10 (legacy)', 'Laravel ≤10 (legacy)'), t('Laravel 11+/12', 'Laravel 11+/12')],
        ['app/Http/Kernel.php', t('`->withMiddleware()` في bootstrap/app.php', '`->withMiddleware()` in bootstrap/app.php')],
        ['app/Exceptions/Handler.php', t('`->withExceptions()` في bootstrap/app.php', '`->withExceptions()` in bootstrap/app.php')],
        ['app/Console/Kernel.php', t('`routes/console.php` + `Schedule` facade', '`routes/console.php` + `Schedule` facade')],
        [t('5 service providers', '5 service providers'), t('`AppServiceProvider` بس', 'Only `AppServiceProvider`')],
        [t('routes/api.php و channels.php دايماً موجودين', 'routes/api.php and channels.php always present'), t('`install:api` / `install:broadcasting` عند الحاجة', '`install:api` / `install:broadcasting` on demand')],
        [t('9 middleware في app/Http/Middleware', '9 middleware in app/Http/Middleware'), t('جوه الـ framework، بتتظبط من bootstrap/app.php', 'Inside the framework, configured from bootstrap/app.php')],
      ),
    ]),
    sec('env-config', t('الـ .env والـ config', '.env and configuration'), [
      p("الـ `.env` فيه القيم اللي بتختلف من بيئة لبيئة (passwords، keys، URLs). ملفات `config/*.php` بتقرا منه بـ `env()` وتدي defaults. وفي الكود كله بتقرا بـ `config()` — **مش** `env()`.",
        "`.env` holds values that differ per environment (passwords, keys, URLs). The `config/*.php` files read it via `env()` with defaults. Everywhere else in your code you read values with `config()` — **not** `env()`."),
      code('ini', `
        APP_NAME=Shop
        APP_ENV=local
        APP_KEY=base64:3q2+7w...generated...
        APP_DEBUG=true
        APP_URL=http://localhost:8000

        DB_CONNECTION=sqlite
        QUEUE_CONNECTION=database
        PAYMOB_API_KEY=sk_test_123
      `, { notes: [[3, 'الـ `APP_KEY` بيتعمل بـ `php artisan key:generate` وبيستخدم في تشفير الـ cookies والـ sessions.', '`APP_KEY` is generated by `php artisan key:generate` and used to encrypt cookies and sessions.']] }),
      code('php', `
        <?php
        // config/services.php
        return [
            'paymob' => [
                'key' => env('PAYMOB_API_KEY'),
                'timeout' => (int) env('PAYMOB_TIMEOUT', 10),
            ],
        ];

        // anywhere in app code
        $key = config('services.paymob.key');
      `, {
        notes: [
          [5, '`env()` مسموح هنا بس — جوه ملفات config.', '`env()` is only allowed here — inside config files.'],
          [11, 'الـ dot notation: الملف `services` ثم المفتاح `paymob.key`.', 'Dot notation: file `services`, then key `paymob.key`.'],
        ],
      }),
      warn("لما تعمل `php artisan config:cache` في production، Laravel بيجمع كل الـ config في ملف واحد ومش بيقرا `.env` تاني. أي `env()` برة ملفات config هيرجع `null`. ده سبب bug مشهور جداً.",
        "When you run `php artisan config:cache` in production, Laravel compiles all config into one file and stops loading `.env`. Any `env()` call outside config files then returns `null`. This is a very common bug."),
      best("اعمل commit لـ `.env.example` بالمفاتيح من غير قيم حقيقية، وما تعملش commit لـ `.env` أبداً.",
        "Commit `.env.example` with keys but no real values, and never commit `.env`."),
    ]),
    sec('artisan', t('Artisan: الـ CLI بتاع Laravel', 'Artisan: Laravel\'s CLI'), [
      code('bash', `
        php artisan make:model Post -mfsc     # model + migration + factory + seeder + controller
        php artisan make:controller Api/PostController --api --model=Post
        php artisan route:list --path=api
        php artisan migrate
        php artisan tinker
      `, {
        notes: [
          [1, '`-m` migration، `-f` factory، `-s` seeder، `-c` controller. (`-a` = كله).', '`-m` migration, `-f` factory, `-s` seeder, `-c` controller (`-a` = all).'],
          [5, 'tinker = REPL جوه الـ app: جرب Eloquent مباشرة.', 'tinker is a REPL inside your app: try Eloquent live.'],
        ],
        output: `
          INFO  Model [app/Models/Post.php] created successfully.
          INFO  Factory [database/factories/PostFactory.php] created successfully.
          INFO  Migration [database/migrations/2026_01_10_120000_create_posts_table.php] created successfully.
          INFO  Seeder [database/seeders/PostSeeder.php] created successfully.
          INFO  Controller [app/Http/Controllers/PostController.php] created successfully.
        `,
      }),
      h('اكتب command خاص بيك', 'Write your own command'),
      code('php', `
        <?php
        namespace App\\Console\\Commands;

        use App\\Models\\User;
        use Illuminate\\Console\\Command;

        class PruneInactiveUsers extends Command
        {
            protected $signature = 'users:prune {--days=365 : Inactive days} {--dry-run}';
            protected $description = 'Delete users inactive for N days';

            public function handle(): int
            {
                $query = User::where('last_login_at', '<', now()->subDays((int) $this->option('days')));
                $count = $query->count();

                if ($this->option('dry-run')) {
                    $this->info("Would delete {$count} users.");
                    return self::SUCCESS;
                }

                if (! $this->confirm("Delete {$count} users?")) {
                    return self::FAILURE;
                }

                $query->delete();
                $this->info("Deleted {$count} users.");
                return self::SUCCESS;
            }
        }
      `, {
        notes: [
          [9, 'الـ signature بيعرّف الاسم والـ options بالـ defaults والوصف.', 'The signature defines the name, options with defaults and descriptions.'],
          [15, '`count()` على الـ query بيعمل `select count(*)` في الـ DB — مش بيحمل الـ users.', '`count()` on the query runs `select count(*)` in the DB — it does not load users.'],
        ],
        output: `
          $ php artisan users:prune --days=180 --dry-run
          Would delete 42 users.
        `,
      }),
      p("الـ commands اللي في `app/Console/Commands` بتتسجل أوتوماتيك. ولـ commands صغيرة ممكن تكتبها closure في `routes/console.php`:",
        "Commands in `app/Console/Commands` are registered automatically. Small ones can be closures in `routes/console.php`:"),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\Artisan;

        Artisan::command('greet {name}', function (string $name) {
            $this->info("Ahlan, {$name}!");
        })->purpose('Say hello');
      `, { output: `$ php artisan greet Mona\nAhlan, Mona!` }),
    ]),
  ],
  quiz: [
    { q: t('بعد `config:cache`، كود في controller بيعمل `env(\'PAYMOB_API_KEY\')` هيرجع إيه؟', 'After `config:cache`, what does `env(\'PAYMOB_API_KEY\')` in a controller return?'),
      options: [t('القيمة الصح', 'The correct value'), t('null', 'null'), t('Exception', 'An exception'), t('الـ default بتاع config', 'The config default')],
      answer: 1, explanation: t('الـ .env مش بيتحمل بعد الـ config cache، فـ env() برة ملفات config بيرجع null. استخدم config().', 'The .env is not loaded once config is cached, so env() outside config files returns null. Use config().'), difficulty: 'intermediate' },
    { q: t('فين بتظبط الـ middleware aliases في Laravel 12؟', 'Where do you configure middleware aliases in Laravel 12?'),
      options: [t('app/Http/Kernel.php', 'app/Http/Kernel.php'), t('bootstrap/app.php', 'bootstrap/app.php'), t('config/middleware.php', 'config/middleware.php'), t('routes/web.php', 'routes/web.php')],
      answer: 1, explanation: t('من Laravel 11 مفيش Kernel.php؛ بتستخدم `->withMiddleware()` في bootstrap/app.php.', 'Since Laravel 11 there is no Kernel.php; you use `->withMiddleware()` in bootstrap/app.php.'), difficulty: 'beginner' },
    { q: t('أنهي ملف لازم يتعمله commit؟', 'Which file must be committed?'),
      options: [t('.env', '.env'), t('vendor/', 'vendor/'), t('composer.lock', 'composer.lock'), t('storage/logs/laravel.log', 'storage/logs/laravel.log')],
      answer: 2, explanation: t('composer.lock بيضمن نفس الـ versions في كل البيئات.', 'composer.lock guarantees identical versions across environments.'), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t('command لإحصائيات الطلبات', 'An order statistics command'), difficulty: 'beginner',
      requirements: [
        t('اعمل command اسمه `orders:stats {--from=}`', 'Create a command `orders:stats {--from=}`'),
        t('يطبع عدد الطلبات وإجمالي المبيعات من تاريخ `from` (افتراضي أول الشهر)', 'Print order count and revenue since `from` (default: start of month)'),
        t('اعرض النتيجة في table', 'Display the result as a table'),
      ],
      hints: [t('`$this->table($headers, $rows)` و `now()->startOfMonth()`', '`$this->table($headers, $rows)` and `now()->startOfMonth()`')],
      expected: t('جدول فيه صف واحد: Orders و Revenue.', 'A one-row table with Orders and Revenue.'),
      solution: { lang: 'php', code: `<?php
namespace App\\Console\\Commands;

use App\\Models\\Order;
use Illuminate\\Console\\Command;
use Illuminate\\Support\\Carbon;

class OrderStats extends Command
{
    protected $signature = 'orders:stats {--from= : Y-m-d start date}';
    protected $description = 'Show order count and revenue';

    public function handle(): int
    {
        $from = $this->option('from')
            ? Carbon::parse($this->option('from'))
            : now()->startOfMonth();

        $q = Order::where('created_at', '>=', $from);

        $this->table(['Orders', 'Revenue'], [[
            $q->count(),
            number_format($q->sum('total_cents') / 100, 2),
        ]]);

        return self::SUCCESS;
    }
}` },
      explanation: t('كل aggregate (`count`, `sum`) بيتنفذ كـ SQL في الـ DB مش في PHP، فالـ command سريع حتى مع ملايين الطلبات. خلي بالك: الـ builder `$q` بيتعمل clone داخلياً في كل aggregate فمفيش تداخل.', 'Each aggregate (`count`, `sum`) executes as SQL in the database rather than in PHP, so the command stays fast with millions of orders. Note the builder is cloned internally for each aggregate, so they do not interfere.'),
    },
  ],
  interview: [
    { q: t('ليه ممنوع تستخدم env() برة ملفات config؟', 'Why should you never call env() outside config files?'),
      a: t('لأن `config:cache` بيقرا الـ .env مرة واحدة وقت الـ caching ويكتب النتيجة في `bootstrap/cache/config.php`، وبعدها Laravel مش بيحمل الـ .env خالص عشان السرعة. فأي `env()` برة config هيرجع null في production. الحل: عرّف المفتاح في config واقراه بـ `config()`.',
        'Because `config:cache` reads .env once at cache time and writes the result to `bootstrap/cache/config.php`; afterwards Laravel skips loading .env for speed. Any `env()` outside config then returns null in production. Fix: define the key in a config file and read it with `config()`.'),
      level: 'junior', kind: 'debugging',
      followUps: [t('إزاي تتأكد إن الـ config متكاش؟', 'How do you check whether config is cached?')],
      mistakes: [t('تحل المشكلة بإنك تبطل config:cache في production', 'Fixing it by disabling config:cache in production')] },
    { q: t('إيه اللي اتغير في structure بتاع Laravel 11+ وليه؟', 'What changed in the Laravel 11+ structure and why?'),
      a: t('الـ skeleton اتعمل slim: Kernel.php و Handler.php و Console Kernel اتشالوا وبقى فيه fluent configuration في `bootstrap/app.php` (`withRouting`, `withMiddleware`, `withExceptions`)، الـ providers بقت واحد، و api/channels routes بقت opt-in. الهدف إن المشروع الجديد يبقى فيه ملفات أقل بكتير تبدأ بيها، والـ defaults تعيش جوه الـ framework وتتحدث معاه.',
        'The skeleton became slim: Kernel.php, Handler.php and the Console Kernel were removed in favour of fluent configuration in `bootstrap/app.php` (`withRouting`, `withMiddleware`, `withExceptions`), providers were reduced to one, and api/channels routes became opt-in. The goal: far fewer files to start with, with defaults living in (and upgrading with) the framework.'),
      level: 'mid', kind: 'concept',
      followUps: [t('مشروع اتعمل upgrade من 10 لـ 11 لازم يغير الـ structure؟', 'Must a project upgraded from 10 to 11 change its structure?')],
      mistakes: [t('تقول إن الـ middleware اتشالت — هي لسه موجودة بس اتنقلت للـ framework', 'Saying middleware was removed — it still exists but moved into the framework')] },
  ],
  related: ['laravel-request-lifecycle', 'laravel-service-container', 'laravel-deployment', 'git'],
  realWorld: [
    t('ملفات `.env` مختلفة لـ local و staging و production مع secrets في secret manager', 'Different `.env` files for local, staging and production with secrets in a secret manager'),
    t('Artisan commands لمهام الصيانة الدورية (تنظيف بيانات، إعادة حساب أرقام)', 'Artisan commands for recurring maintenance (data cleanup, recomputing figures)'),
  ],
};

const lifecycle: Lesson = {
  id: 'laravel-request-lifecycle',
  title: t('دورة حياة الـ Request في Laravel', 'The Laravel Request Lifecycle'),
  summary: t('من `public/index.php` لحد ما الـ response يوصل للمتصفح: الـ bootstrapping والـ middleware pipeline والـ router والـ terminate.', 'From `public/index.php` until the response reaches the browser: bootstrapping, the middleware pipeline, the router and terminate.'),
  difficulty: 'intermediate',
  minutes: 18,
  group: G,
  prerequisites: ['laravel-installation-structure', 'http'],
  objectives: [
    t('تتبع الـ request خطوة بخطوة جوه الـ framework', 'Trace a request step by step through the framework'),
    t('تفهم الـ bootstrappers والـ service providers بيشتغلوا إمتى', 'Know when bootstrappers and service providers run'),
    t('تفهم الـ Pipeline (onion model) وتعيد بناءه بـ PHP عادي', 'Understand the Pipeline (onion model) and rebuild it in plain PHP'),
    t('تعرف الفرق بين الـ lifecycle تحت PHP-FPM و Octane و Express', 'Know how the lifecycle differs under PHP-FPM, Octane and Express'),
  ],
  sections: [
    sec('overview', t('الصورة الكبيرة', 'The big picture'), [
      p("بص، فهم الـ lifecycle هو اللي بيفرق بين حد بيستخدم Laravel وحد فاهمه. لما تعرف كل خطوة، هتعرف تحط الكود بتاعك فين (provider؟ middleware؟ controller؟) وتعرف تـ debug أي حاجة غريبة.",
        "Understanding the lifecycle separates someone who uses Laravel from someone who understands it. Knowing each step tells you where code belongs (provider? middleware? controller?) and how to debug anything odd."),
      diagram(`
        sequenceDiagram
          participant B as Browser
          participant N as Nginx + PHP-FPM
          participant I as public/index.php
          participant A as Application
          participant K as HTTP Kernel
          participant P as Global Middleware
          participant R as Router
          participant RM as Route Middleware
          participant C as Controller
          B->>N: GET /posts/5
          N->>I: execute index.php
          I->>A: require autoload + bootstrap/app.php
          A->>K: handleRequest Request::capture
          K->>K: bootstrap env, config, exceptions, facades, providers
          K->>P: send request through pipeline
          P->>R: dispatch
          R->>R: match route + bind parameters
          R->>RM: auth, can, throttle
          RM->>C: call action with injected deps
          C-->>RM: return value
          RM-->>P: Response object
          P-->>K: Response
          K-->>B: send headers + body
          K->>K: terminate middleware + deferred callbacks
      `, t('الـ request من أول ما يوصل لحد terminate', 'A request from arrival to terminate')),
    ]),
    sec('entry', t('1. نقطة الدخول: public/index.php و bootstrap/app.php', '1. Entry: public/index.php and bootstrap/app.php'), [
      code('php', `
        <?php
        // public/index.php (Laravel 11+)
        use Illuminate\\Foundation\\Application;
        use Illuminate\\Http\\Request;

        define('LARAVEL_START', microtime(true));

        if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
            require $maintenance;
        }

        require __DIR__.'/../vendor/autoload.php';

        /** @var Application $app */
        $app = require_once __DIR__.'/../bootstrap/app.php';

        $app->handleRequest(Request::capture());
      `, {
        notes: [
          [8, 'لو عملت `php artisan down` الملف ده بيرد بـ 503 قبل ما الـ framework يعمل boot أصلاً.', 'If you ran `php artisan down`, this file answers 503 before the framework even boots.'],
          [12, 'الـ Composer autoloader — من هنا أي class يتحمل أوتوماتيك.', 'The Composer autoloader — from here any class loads automatically.'],
          [15, 'بيرجع instance من `Application` (اللي هو نفسه الـ service container).', 'Returns an `Application` instance (which is itself the service container).'],
          [17, '`Request::capture()` بيبني object من `$_GET`, `$_POST`, `$_SERVER`, `$_COOKIE`, `$_FILES`.', '`Request::capture()` builds an object from `$_GET`, `$_POST`, `$_SERVER`, `$_COOKIE`, `$_FILES`.'],
        ],
      }),
      code('php', `
        <?php
        // bootstrap/app.php
        use Illuminate\\Foundation\\Application;
        use Illuminate\\Foundation\\Configuration\\Exceptions;
        use Illuminate\\Foundation\\Configuration\\Middleware;

        return Application::configure(basePath: dirname(__DIR__))
            ->withRouting(
                web: __DIR__.'/../routes/web.php',
                api: __DIR__.'/../routes/api.php',
                commands: __DIR__.'/../routes/console.php',
                health: '/up',
            )
            ->withMiddleware(function (Middleware $middleware) {
                $middleware->alias(['admin' => \\App\\Http\\Middleware\\EnsureAdmin::class]);
                $middleware->web(append: [\\App\\Http\\Middleware\\SetLocale::class]);
            })
            ->withExceptions(function (Exceptions $exceptions) {
                //
            })->create();
      `, {
        notes: [
          [12, '`/up` health route بيرجع 200 لو الـ app عملت boot من غير exceptions — مفيد للـ load balancers.', 'The `/up` health route returns 200 if the app booted without exceptions — useful for load balancers.'],
          ['14-17', 'ده بديل `app/Http/Kernel.php` القديم.', 'This replaces the legacy `app/Http/Kernel.php`.'],
          [20, '`create()` بيرجع الـ Application جاهز.', '`create()` returns the configured Application.'],
        ],
      }),
      version("في Laravel ≤10 (legacy) كان فيه `app/Http/Kernel.php` فيه arrays `$middleware` و `$middlewareGroups`. من Laravel 11 الـ Kernel class لسه موجودة جوه الـ framework (`Illuminate\\Foundation\\Http\\Kernel`) بس إنت بتظبطها من `bootstrap/app.php`.",
        "In Laravel ≤10 (legacy) you had `app/Http/Kernel.php` with `$middleware` and `$middlewareGroups` arrays. Since Laravel 11 the Kernel class still exists inside the framework (`Illuminate\\Foundation\\Http\\Kernel`), but you configure it from `bootstrap/app.php`."),
    ]),
    sec('bootstrap', t('2. الـ Bootstrapping والـ Service Providers', '2. Bootstrapping and service providers'), [
      p("قبل ما الـ request يلمس أي route، الـ HTTP Kernel بيشغل list من الـ *bootstrappers* بالترتيب:",
        "Before the request touches any route, the HTTP Kernel runs a list of *bootstrappers* in order:"),
      ol(
        ["`LoadEnvironmentVariables` — يقرا `.env` (إلا لو الـ config متكاش).", "`LoadEnvironmentVariables` — reads `.env` (unless config is cached)."],
        ["`LoadConfiguration` — يحمل `config/*.php` (أو الملف المتكاش).", "`LoadConfiguration` — loads `config/*.php` (or the cached file)."],
        ["`HandleExceptions` — يسجل error/exception handlers.", "`HandleExceptions` — registers error and exception handlers."],
        ["`RegisterFacades` — يجهز الـ Facades والـ aliases.", "`RegisterFacades` — sets up Facades and aliases."],
        ["`RegisterProviders` — ينادي `register()` على **كل** provider.", "`RegisterProviders` — calls `register()` on **every** provider."],
        ["`BootProviders` — بعد ما الكل اتسجل، ينادي `boot()` على كل provider.", "`BootProviders` — once all are registered, calls `boot()` on each provider."],
      ),
      p("عشان كده القاعدة: في `register()` اعمل bindings في الـ container بس، لأن providers تانية ممكن تكون لسه ما اتسجلتش. في `boot()` تقدر تستخدم أي service (تعرف gates، rate limiters، observers، macros). تفاصيل أكتر في [[laravel-service-container]].",
        "Hence the rule: in `register()` only bind things into the container, because other providers may not be registered yet. In `boot()` you may use any service (define gates, rate limiters, observers, macros). More in [[laravel-service-container]]."),
    ]),
    sec('pipeline', t('3. الـ Middleware Pipeline (الـ onion)', '3. The middleware pipeline (the onion)'), [
      p("الـ request بيعدي على الـ global middleware (زي `TrustProxies`, `HandleCors`, `PreventRequestsDuringMaintenance`, `ValidatePostSize`, `TrimStrings`, `ConvertEmptyStringsToNull`)، وبعدين الـ router بيلاقي الـ route ويعديه على middleware الـ group (`web`: cookies، session، CSRF...) والـ route نفسه. كل middleware زي طبقة بصل: بيعمل حاجة قبل، ينادي `$next`، ويعمل حاجة بعد على الـ response.",
        "The request passes through global middleware (such as `TrustProxies`, `HandleCors`, `PreventRequestsDuringMaintenance`, `ValidatePostSize`, `TrimStrings`, `ConvertEmptyStringsToNull`); then the router finds the route and passes it through the group middleware (`web`: cookies, session, CSRF...) and route-specific middleware. Each middleware is an onion layer: it acts before, calls `$next`, and may act on the response afterwards."),
      p("خلينا نبني الـ Pipeline بـ PHP عادي عشان تشوف إن مفيش سحر — هو `array_reduce` بيلف الـ closures جوه بعض:",
        "Let's rebuild the Pipeline in plain PHP to see there is no magic — it is `array_reduce` wrapping closures inside each other:"),
      code('php', `
        <?php
        $middleware = [
            fn ($req, $next) => 'A(' . $next($req . '>a') . ')',
            fn ($req, $next) => 'B(' . $next($req . '>b') . ')',
        ];

        $core = fn ($req) => "controller[$req]";

        $pipeline = array_reduce(
            array_reverse($middleware),
            fn ($next, $layer) => fn ($req) => $layer($req, $next),
            $core,
        );

        echo $pipeline('req');
      `, {
        notes: [
          [9, 'بنعكس الـ array عشان أول middleware يبقى الطبقة الخارجية.', 'We reverse the array so the first middleware becomes the outermost layer.'],
          [11, 'كل خطوة بتلف الـ `$next` الحالي جوه closure جديد.', 'Each step wraps the current `$next` in a new closure.'],
        ],
        output: 'A(B(controller[req>a>b]))',
      }),
      p("ده بالظبط اللي `Illuminate\\Pipeline\\Pipeline` بيعمله (`send($request)->through($middleware)->then($dispatchToRouter)`). لاحظ إن الـ request نزل A ثم B، والـ response طلع B ثم A.",
        "That is exactly what `Illuminate\\Pipeline\\Pipeline` does (`send($request)->through($middleware)->then($dispatchToRouter)`). Note the request went down A then B, and the response came back up B then A."),
    ]),
    sec('routing-response', t('4. الـ Router والـ Controller والـ Response', '4. Router, controller and response'), [
      ul(
        ["الـ Router بيقارن الـ method والـ URI بالـ routes (أو بالـ compiled routes لو عملت `route:cache`).", "The router matches method and URI against the routes (or the compiled routes after `route:cache`)."],
        ["بيعمل *route model binding*: `{post}` → `Post::where('id', 5)->firstOrFail()`.", "It performs *route model binding*: `{post}` → `Post::where('id', 5)->firstOrFail()`."],
        ["الـ container بيعمل resolve للـ controller وأي dependencies في الـ constructor أو الـ method.", "The container resolves the controller and any constructor or method dependencies."],
        ["أي قيمة راجعة بتتحول لـ `Response`: string → HTML، array/Model/Collection → JSON، view → HTML، Resource → JSON.", "Any return value becomes a `Response`: string → HTML, array/Model/Collection → JSON, view → HTML, Resource → JSON."],
        ["لو حصل exception في أي مرحلة، الـ exception handler (اللي بتظبطه في `withExceptions`) بيحوله لـ response (404، 422، 500...).", "If an exception is thrown at any stage, the exception handler (configured in `withExceptions`) converts it into a response (404, 422, 500...)."],
      ),
    ]),
    sec('terminate', t('5. الإرسال والـ terminate', '5. Sending and terminate'), [
      p("بعد ما الـ response يتبعت (`$response->send()`)، الـ Kernel بينادي `terminate()`: أي middleware فيه method اسمها `terminate($request, $response)` بتشتغل، وكمان الـ callbacks اللي سجلتها بـ `defer()`. تحت PHP-FPM مع `fastcgi_finish_request` المستخدم بيكون استلم الرد خلاص، فده مكان كويس لشغل خفيف بعد الرد.",
        "After the response is sent (`$response->send()`), the Kernel calls `terminate()`: any middleware with a `terminate($request, $response)` method runs, as do callbacks registered with `defer()`. Under PHP-FPM with `fastcgi_finish_request` the user already has the response, so this is a good place for light post-response work."),
      code('php', `
        <?php
        use function Illuminate\\Support\\defer;

        Route::post('/orders', function () {
            $order = Order::create([...]);

            defer(fn () => Analytics::track('order_created', $order->id));

            return response()->json($order, 201);
        });
      `, {
        notes: [[7, '`defer()` (Laravel 11+) بيشغل الـ closure بعد ما الـ response يتبعت — للشغل التقيل استخدم queue.', '`defer()` (Laravel 11+) runs the closure after the response is sent — use a queue for heavy work.']],
      }),
      table(
        [t('البيئة', 'Runtime'), t('الـ boot بيحصل', 'Boot happens'), t('الـ state بين الـ requests', 'State between requests')],
        ['PHP-FPM', t('كل request', 'Every request'), t('مفيش — بداية نضيفة', 'None — clean start')],
        ['Octane', t('مرة لكل worker', 'Once per worker'), t('موجود — خلي بالك من الـ singletons', 'Shared — beware of singletons')],
        ['Express', t('مرة لما الـ process يقوم', 'Once at process start'), t('موجود في الـ module scope', 'Shared in module scope')],
      ),
      mistake("تحط logic تقيلة في `boot()` بتاع provider (زي query للـ DB): ده بيتنفذ في **كل** request حتى لو الـ route مش محتاجه.",
        "Putting heavy logic in a provider's `boot()` (like a DB query) runs it on **every** request, even routes that don't need it."),
      best("لو عايز تعرف الوقت ضايع فين، قيس من `LARAVEL_START`، واستخدم Telescope/Debugbar في dev عشان تشوف وقت الـ boot والـ queries والـ middleware.",
        "To find where time goes, measure from `LARAVEL_START` and use Telescope/Debugbar in dev to see boot time, queries and middleware."),
    ]),
  ],
  quiz: [
    { q: t('أنهي ترتيب صح؟', 'Which order is correct?'),
      options: [t('boot لكل providers ثم register', 'boot all providers, then register'), t('register لكل providers ثم boot لكلهم', 'register all providers, then boot all of them'), t('register و boot لكل provider ورا بعض', 'register and boot each provider one after another'), t('boot بس', 'Only boot')],
      answer: 1, explanation: t('كل الـ register() بتخلص الأول عشان لما boot() تشتغل تلاقي كل الـ bindings موجودة.', 'All register() calls finish first so every binding exists when boot() runs.'), difficulty: 'intermediate' },
    { q: t('middleware عمل `return $next($request)` ثم عدل header. التعديل بيحصل إمتى؟', 'A middleware calls `$next($request)` and then edits a header. When does the edit happen?'),
      options: [t('قبل الـ controller', 'Before the controller'), t('بعد ما الـ controller يرجع الـ response', 'After the controller returns the response'), t('في terminate', 'In terminate'), t('مش بيحصل', 'Never')],
      answer: 1, explanation: t('الكود اللي بعد `$next` بيشتغل على الـ response وهو راجع في الـ onion.', 'Code after `$next` runs on the response as it travels back out through the onion.'), difficulty: 'intermediate' },
    { q: t('إيه وظيفة route `/up`؟', 'What is the `/up` route for?'),
      options: [t('upload', 'Uploads'), t('health check للـ load balancer', 'Health check for load balancers'), t('upgrade', 'Upgrades'), t('maintenance mode', 'Maintenance mode')],
      answer: 1, explanation: t('بيرجع 200 لو الـ app عملت boot بنجاح ويطلق event `DiagnosingHealth`.', 'It returns 200 if the app booted successfully and fires a `DiagnosingHealth` event.'), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t('Middleware بيقيس وقت الـ request', 'A request-timing middleware'), difficulty: 'intermediate',
      requirements: [
        t('اعمل middleware يضيف header `X-Response-Time` بالـ milliseconds', 'Create middleware adding an `X-Response-Time` header in milliseconds'),
        t('سجله على كل الـ routes من bootstrap/app.php', 'Register it globally from bootstrap/app.php'),
        t('في `terminate` اعمل log لو الوقت أكتر من 500ms', 'In `terminate`, log when the time exceeds 500ms'),
      ],
      hints: [t('استخدم `LARAVEL_START` عشان تحسب من أول الـ request', 'Use `LARAVEL_START` to measure from the very beginning')],
      expected: t('كل response فيه `X-Response-Time: 37.5ms` مثلاً.', 'Every response carries e.g. `X-Response-Time: 37.5ms`.'),
      solution: { lang: 'php', code: `<?php
namespace App\\Http\\Middleware;

use Closure;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Log;
use Symfony\\Component\\HttpFoundation\\Response;

class ResponseTime
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $ms = round((microtime(true) - LARAVEL_START) * 1000, 1);
        $response->headers->set('X-Response-Time', $ms.'ms');

        return $response;
    }

    public function terminate(Request $request, Response $response): void
    {
        $ms = (microtime(true) - LARAVEL_START) * 1000;
        if ($ms > 500) {
            Log::warning('Slow request', ['path' => $request->path(), 'ms' => round($ms)]);
        }
    }
}

// bootstrap/app.php
// ->withMiddleware(function (Middleware $middleware) {
//     $middleware->append(\\App\\Http\\Middleware\\ResponseTime::class);
// })` },
      explanation: t('الـ header بيتحط بعد `$next` لأننا محتاجين الـ response. الـ terminate بيشتغل بعد الإرسال فالـ logging مش بيأخر المستخدم. خلي بالك إن الـ container بيعمل instance جديدة للـ terminate إلا لو سجلت الـ middleware كـ singleton.', 'The header is set after `$next` because we need the response. terminate runs after sending, so logging does not delay the user. Note the container creates a fresh instance for terminate unless you register the middleware as a singleton.'),
    },
  ],
  interview: [
    { q: t('اشرح الـ request lifecycle في Laravel.', 'Walk me through the Laravel request lifecycle.'),
      a: t('Nginx بيبعت لـ PHP-FPM اللي بيشغل `public/index.php` → يحمل Composer autoloader → `bootstrap/app.php` يبني الـ Application (الـ container) → `handleRequest` → الـ HTTP Kernel يشغل bootstrappers (env، config، exceptions، facades، register ثم boot للـ providers) → الـ request يعدي على global middleware بالـ Pipeline → الـ Router يطابق الـ route ويعمل model binding → route/group middleware → الـ container يحل الـ controller ودلائله → قيمة الرجوع تتحول لـ Response → ترجع بالعكس في الـ middleware → send → terminate (terminable middleware و defer).',
        'Nginx hands off to PHP-FPM, which runs `public/index.php` → loads the Composer autoloader → `bootstrap/app.php` builds the Application (the container) → `handleRequest` → the HTTP Kernel runs bootstrappers (env, config, exceptions, facades, register then boot providers) → the request flows through global middleware via the Pipeline → the router matches a route and binds models → route/group middleware → the container resolves the controller and its dependencies → the return value becomes a Response → it travels back out through middleware → send → terminate (terminable middleware and deferred callbacks).'),
      level: 'mid', kind: 'concept',
      followUps: [t('فين بيحصل الـ CSRF check؟', 'Where does the CSRF check happen?'), t('إيه اللي بيتغير مع Octane؟', 'What changes with Octane?')],
      mistakes: [t('تنسى الـ terminate phase', 'Forgetting the terminate phase'), t('تفتكر الـ providers بتشتغل بعد الـ routing', 'Thinking providers run after routing')] },
    { q: t('عندك query في `AppServiceProvider::boot()` بتجيب settings من الـ DB. إيه المشكلة؟', 'You have a query in `AppServiceProvider::boot()` loading settings from the DB. What is wrong?'),
      a: t('بتتنفذ مع كل request وكل artisan command وكل queue job (حتى `migrate` على DB فاضية هيفشل). الحل: cache (`Cache::rememberForever` مع invalidation)، أو تحميل lazy في singleton بيتطلب لما حد يحتاجه، أو middleware على الـ routes اللي محتاجاها بس.',
        'It runs on every request, every artisan command and every queue job (even `migrate` on an empty DB fails). Fix: cache it (`Cache::rememberForever` with invalidation), load lazily inside a singleton resolved on demand, or use middleware only on routes that need it.'),
      level: 'mid', kind: 'debugging' },
  ],
  related: ['laravel-service-container', 'laravel-controllers-middleware', 'laravel-performance', 'express'],
  realWorld: [
    t('Debug ليه header معين مش بيتحط: تعرف إن middleware اتسجل في الـ group الغلط', 'Debugging a missing header: discovering a middleware was registered in the wrong group'),
    t('تحديد مكان مناسب لـ logging أو analytics بعد الرد بـ terminate أو defer', 'Choosing terminate or defer for post-response logging or analytics'),
  ],
};

const container: Lesson = {
  id: 'laravel-service-container',
  title: t('الـ Service Container والـ Providers والـ Facades', 'The Service Container, Providers and Facades'),
  summary: t('قلب Laravel: إزاي الـ container بيبني الـ objects أوتوماتيك بالـ Reflection، ودور الـ providers، وإزاي الـ Facades شغالة من جوه.', 'The heart of Laravel: how the container builds objects automatically via Reflection, the role of providers, and how Facades work internally.'),
  difficulty: 'intermediate',
  minutes: 22,
  group: G,
  prerequisites: ['laravel-request-lifecycle', 'php-oop'],
  objectives: [
    t('تفهم الـ IoC والـ Dependency Injection والمشكلة اللي بيحلوها', 'Understand IoC and Dependency Injection and the problem they solve'),
    t('تفهم الـ auto-resolution بالـ Reflection خطوة بخطوة', 'Understand auto-resolution via Reflection step by step'),
    t('تستخدم bind و singleton و scoped و instance صح', 'Use bind, singleton, scoped and instance correctly'),
    t('تكتب service provider وتفرق بين register و boot', 'Write a service provider and distinguish register from boot'),
    t('تشرح الـ Facades من جوه وتقارنها بالـ DI', 'Explain Facades internally and compare them with DI'),
  ],
  sections: [
    sec('problem', t('المشكلة: سلسلة الـ new', 'The problem: chains of new'), [
      p("تخيل `OrderController` محتاج `OrderService`، اللي محتاج `PaymentGateway` و `Mailer`، والـ gateway محتاج `HttpClient` و API key. من غير container هتكتب:",
        "Imagine `OrderController` needs `OrderService`, which needs `PaymentGateway` and `Mailer`, and the gateway needs an `HttpClient` and an API key. Without a container you would write:"),
      code('php', `
        <?php
        $controller = new OrderController(
            new OrderService(
                new PaymobGateway(new HttpClient(), config('services.paymob.key')),
                new SmtpMailer(config('mail')),
            )
        );
      `, { notes: [[4, 'لو عايز تبدل Paymob بـ Stripe في الـ tests أو الـ production هتغير كل مكان فيه السطر ده.', 'Swapping Paymob for Stripe in tests or production means editing every place this line appears.']] }),
      p("الـ **Service Container** (IoC container) بيقلب المعادلة: الـ class يعلن هو محتاج إيه في الـ constructor، والـ container هو اللي يبني ويجمّع. زي المطعم: الزبون بيطلب \"وجبة\"، مش بيدخل المطبخ يجيب الفراخ والرز بنفسه.",
        "The **Service Container** (an IoC container) inverts this: a class declares what it needs in its constructor, and the container builds and assembles it. Like a restaurant: the customer orders \"a meal\" rather than walking into the kitchen to fetch chicken and rice."),
      code('php', `
        <?php
        class OrderController extends Controller
        {
            public function __construct(private OrderService $orders) {}

            public function store(StoreOrderRequest $request)
            {
                return $this->orders->place($request->validated());
            }
        }
      `, { notes: [[4, 'مفيش `new` — الـ container بيشوف الـ type-hint `OrderService` ويبنيه بكل الـ dependencies بتاعته.', 'No `new` — the container sees the `OrderService` type-hint and builds it with all its dependencies.']] }),
    ]),
    sec('reflection', t('الـ Auto-resolution من جوه', 'Auto-resolution internally'), [
      p("لما تطلب `app(OrderService::class)` والـ class ده concrete ومش متسجل، الـ container بيستخدم PHP Reflection يقرا الـ constructor ويحل كل parameter بشكل recursive. نسخة مبسطة جداً من `Container::build()`:",
        "When you request `app(OrderService::class)` for an unregistered concrete class, the container uses PHP Reflection to read the constructor and resolve each parameter recursively. A heavily simplified `Container::build()`:"),
      code('php', `
        <?php
        class MiniContainer
        {
            private array $bindings = [];
            private array $instances = [];

            public function bind(string $abstract, Closure|string $concrete, bool $shared = false): void
            {
                $this->bindings[$abstract] = compact('concrete', 'shared');
            }

            public function make(string $abstract): object
            {
                if (isset($this->instances[$abstract])) {
                    return $this->instances[$abstract];
                }

                $binding = $this->bindings[$abstract] ?? null;
                $concrete = $binding['concrete'] ?? $abstract;

                $object = $concrete instanceof Closure
                    ? $concrete($this)
                    : $this->build($concrete);

                if ($binding['shared'] ?? false) {
                    $this->instances[$abstract] = $object;
                }
                return $object;
            }

            private function build(string $class): object
            {
                $reflector = new ReflectionClass($class);
                if (! $reflector->isInstantiable()) {
                    throw new Exception("Target [$class] is not instantiable.");
                }
                $ctor = $reflector->getConstructor();
                if (! $ctor) {
                    return new $class;
                }
                $deps = array_map(
                    fn (ReflectionParameter $p) => $this->make($p->getType()->getName()),
                    $ctor->getParameters(),
                );
                return $reflector->newInstanceArgs($deps);
            }
        }
      `, {
        notes: [
          [14, 'لو singleton واتعمل قبل كده، يرجع نفس الـ instance.', 'If it is a singleton already built, return the same instance.'],
          [21, 'لو الـ binding closure، يشغلها ويديها الـ container.', 'If the binding is a closure, call it with the container.'],
          [35, 'interface من غير binding → الخطأ المشهور "Target [X] is not instantiable".', 'An interface without a binding → the famous "Target [X] is not instantiable" error.'],
          ['42-45', 'هنا الـ recursion: كل parameter بيتحل بـ `make()` بنفس الطريقة.', 'The recursion: each parameter is resolved via `make()` the same way.'],
        ],
      }),
      diagram(`
        flowchart TD
          A["make OrderService"] --> B{"Instance cached?"}
          B -->|"yes"| Z["return shared instance"]
          B -->|"no"| C{"Binding registered?"}
          C -->|"closure"| D["call closure with container"]
          C -->|"class name or none"| E["ReflectionClass"]
          E --> F{"Instantiable?"}
          F -->|"no - interface"| X["BindingResolutionException"]
          F -->|"yes"| G["read constructor params"]
          G --> H["make each dependency recursively"]
          H --> I["newInstanceArgs"]
          D --> J{"singleton?"}
          I --> J
          J -->|"yes"| K["store in instances"]
          J -->|"no"| L["return new object"]
          K --> L
      `, t('خطوات الـ container لما يحل class', 'Container resolution steps')),
      info("الـ container الحقيقي بيضيف: contextual binding، primitives بـ default values، variadics، `resolving` callbacks، و aliases. هنشوفهم في [[laravel-container-advanced]].",
        "The real container adds contextual binding, primitives with default values, variadics, `resolving` callbacks and aliases. See [[laravel-container-advanced]]."),
    ]),
    sec('binding', t('أنواع الـ Bindings', 'Binding types'), [
      code('php', `
        <?php
        namespace App\\Providers;

        use App\\Contracts\\PaymentGateway;
        use App\\Services\\PaymobGateway;
        use App\\Services\\CartManager;
        use App\\Support\\GeoIp;
        use Illuminate\\Support\\ServiceProvider;

        class AppServiceProvider extends ServiceProvider
        {
            public function register(): void
            {
                $this->app->bind(PaymentGateway::class, PaymobGateway::class);

                $this->app->singleton(GeoIp::class, fn ($app) => new GeoIp(
                    storage_path('geo/GeoLite2-City.mmdb'),
                ));

                $this->app->scoped(CartManager::class);
            }
        }
      `, {
        notes: [
          [14, '`bind`: interface → implementation، instance جديدة كل مرة. ده اللي بيخليك تبدل الـ gateway من مكان واحد.', '`bind`: interface → implementation, new instance each time. Swapping the gateway happens in one place.'],
          [16, '`singleton`: instance واحدة طول عمر الـ app (تحت FPM = طول الـ request؛ تحت Octane = طول عمر الـ worker!).', '`singleton`: one instance for the app lifetime (under FPM = the request; under Octane = the whole worker!).'],
          [20, '`scoped`: instance واحدة لكل request/job، وبتتمسح بين الـ requests حتى في Octane.', '`scoped`: one instance per request/job, flushed between requests even under Octane.'],
        ],
      }),
      table(
        [t('الـ method', 'Method'), t('عدد الـ instances', 'Instances'), t('استخدام نموذجي', 'Typical use')],
        ['bind', t('جديدة كل resolve', 'New per resolve'), t('services خفيفة من غير state', 'Light stateless services')],
        ['singleton', t('واحدة للـ app', 'One per app'), t('clients مكلفة في الإنشاء (GeoIP, SDK)', 'Expensive-to-create clients (GeoIP, SDKs)')],
        ['scoped', t('واحدة لكل request/job', 'One per request/job'), t('state خاص بالـ request (tenant, cart)', 'Request-specific state (tenant, cart)')],
        ['instance', t('الـ object اللي إديته', 'The object you pass'), t('objects جاهزة أو في الـ tests', 'Pre-built objects or tests')],
      ),
      p("وفيه طرق تانية للحقن غير الـ constructor: **method injection** في الـ controller actions (`public function show(Request $request, Post $post)`)، و `app()` / `resolve()` helper لما تكون برة class.",
        "Besides constructor injection there is **method injection** in controller actions (`public function show(Request $request, Post $post)`), and the `app()` / `resolve()` helpers when outside a class."),
    ]),
    sec('providers', t('الـ Service Providers', 'Service providers'), [
      p("الـ provider هو المكان اللي بتعلم فيه الـ container إزاي يبني حاجاتك، وبتجهز فيه أي حاجة الـ app محتاجها في البداية. Laravel نفسه معمول من providers (DatabaseServiceProvider، QueueServiceProvider...).",
        "A provider is where you teach the container how to build your services and prepare anything the app needs at startup. Laravel itself is assembled from providers (DatabaseServiceProvider, QueueServiceProvider...)."),
      code('php', `
        <?php
        // php artisan make:provider BillingServiceProvider
        namespace App\\Providers;

        use App\\Models\\Order;
        use App\\Observers\\OrderObserver;
        use Illuminate\\Support\\Facades\\Gate;
        use Illuminate\\Support\\ServiceProvider;

        class BillingServiceProvider extends ServiceProvider
        {
            public function register(): void
            {
                $this->mergeConfigFrom(__DIR__.'/../../config/billing.php', 'billing');
            }

            public function boot(): void
            {
                Order::observe(OrderObserver::class);
                Gate::define('refund-order', fn ($user, Order $order) => $user->is_admin);
            }
        }

        // bootstrap/providers.php
        return [
            App\\Providers\\AppServiceProvider::class,
            App\\Providers\\BillingServiceProvider::class,
        ];
      `, {
        notes: [
          [14, '`register()`: bindings و config بس — ما تستخدمش services تانية هنا.', '`register()`: bindings and config only — do not use other services here.'],
          ['19-20', '`boot()`: كل الـ providers اتسجلت، فتقدر تستخدم Gate و Eloquent و Route بأمان.', '`boot()`: all providers are registered, so Gate, Eloquent and Route are safe to use.'],
          [25, '`make:provider` بيضيف الـ provider هنا أوتوماتيك (Laravel 11+).', '`make:provider` appends the provider here automatically (Laravel 11+).'],
        ],
      }),
      version("في Laravel ≤10 الـ providers كانت في array جوه `config/app.php`. من Laravel 11 بقت في `bootstrap/providers.php`.",
        "In Laravel ≤10 providers lived in an array inside `config/app.php`. Since Laravel 11 they live in `bootstrap/providers.php`."),
    ]),
    sec('facades', t('الـ Facades من جوه', 'Facades internally'), [
      p("`Cache::get('key')` شكلها static call، بس مفيش static method اسمها `get` في class `Cache`. الـ Facade ده proxy: بيجيب الـ object الحقيقي من الـ container وينادي عليه الـ method.",
        "`Cache::get('key')` looks like a static call, yet `Cache` has no static `get` method. A Facade is a proxy: it fetches the real object from the container and calls the method on it."),
      code('php', `
        <?php
        // simplified Illuminate\\Support\\Facades\\Facade
        abstract class Facade
        {
            protected static $app;
            protected static array $resolved = [];

            abstract protected static function getFacadeAccessor(): string;

            public static function __callStatic(string $method, array $args)
            {
                $name = static::getFacadeAccessor();
                $instance = static::$resolved[$name] ??= static::$app->make($name);

                return $instance->$method(...$args);
            }
        }

        class Cache extends Facade
        {
            protected static function getFacadeAccessor(): string
            {
                return 'cache';
            }
        }
      `, {
        notes: [
          [10, 'PHP بينادي `__callStatic` لما تستدعي static method مش موجودة.', 'PHP calls `__callStatic` when an undefined static method is invoked.'],
          [13, 'بيعمل resolve لـ `cache` من الـ container (CacheManager) ويحفظه.', 'Resolves `cache` from the container (the CacheManager) and memoises it.'],
        ],
      }),
      table(
        [t('الأسلوب', 'Style'), t('مثال', 'Example'), t('المميزات', 'Pros'), t('العيوب', 'Cons')],
        ['Facade', '`Cache::get()`', t('مختصر، testable بـ `shouldReceive`', 'Terse, testable via `shouldReceive`'), t('الـ dependencies مستخبية', 'Hidden dependencies')],
        [t('Constructor DI', 'Constructor DI'), '`__construct(CacheRepository $cache)`', t('dependencies واضحة، تقدر تبدل بالـ interface', 'Explicit dependencies, swappable by interface'), t('كود أطول', 'More boilerplate')],
        ['Helper', '`cache()->get()`', t('سريع في الـ views والـ closures', 'Handy in views and closures'), t('نفس عيوب الـ Facade', 'Same drawbacks as Facades')],
      ),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\Cache;

        it('returns cached exchange rate', function () {
            Cache::shouldReceive('remember')
                ->once()
                ->andReturn(50.25);

            expect(app(\\App\\Services\\Rates::class)->usdToEgp())->toBe(50.25);
        });
      `, { notes: [[5, '`shouldReceive` بيبدل الـ object اللي ورا الـ Facade بـ Mockery mock.', '`shouldReceive` swaps the object behind the Facade with a Mockery mock.']] }),
      mistake("Facades كتير جوه class واحدة = class بتعمل حاجات كتير. لو لقيت 6 Facades في service، ده signal إنها محتاجة تتقسم — مع constructor DI كنت هتشوف المشكلة فوراً.",
        "Many Facades inside one class means the class does too much. Six Facades in a service is a signal to split it — with constructor DI you would have spotted it immediately."),
      best("في الـ services والـ domain code فضّل constructor injection بـ interfaces؛ في الـ routes والـ views والـ scripts الصغيرة الـ Facades تمام.",
        "Prefer constructor injection with interfaces in services and domain code; Facades are fine in routes, views and small scripts."),
    ]),
  ],
  quiz: [
    { q: t('عملت type-hint لـ interface من غير binding. إيه اللي هيحصل؟', 'You type-hint an interface with no binding. What happens?'),
      options: [t('الـ container يختار أول implementation', 'The container picks the first implementation'), t('BindingResolutionException: Target is not instantiable', 'BindingResolutionException: Target is not instantiable'), t('null', 'null'), t('يشتغل عادي', 'It works')],
      answer: 1, explanation: t('الـ interface مش instantiable والـ container مش بيخمن الـ implementation.', 'An interface is not instantiable and the container does not guess an implementation.'), difficulty: 'intermediate' },
    { q: t('تحت Octane، service فيه user الحالي متسجل كـ singleton. إيه الخطر؟', 'Under Octane, a service holding the current user is registered as a singleton. What is the risk?'),
      options: [t('مفيش', 'None'), t('request لمستخدم تاني ممكن يشوف بيانات المستخدم الأول', 'A request for another user may see the first user\'s data'), t('بطء', 'Slowness'), t('الـ cache بيتمسح', 'The cache is flushed')],
      answer: 1, explanation: t('الـ singleton بيعيش طول عمر الـ worker؛ استخدم scoped.', 'The singleton lives for the worker lifetime; use scoped.'), difficulty: 'advanced' },
    { q: t('`Cache::get()` بيشتغل إزاي؟', 'How does `Cache::get()` work?'),
      options: [t('static method حقيقية', 'A real static method'), t('`__callStatic` يجيب object من الـ container ويناديه', '`__callStatic` resolves an object from the container and calls it'), t('global function', 'A global function'), t('Reflection على Cache', 'Reflection on Cache')],
      answer: 1, explanation: t('الـ Facade بيستخدم `getFacadeAccessor()` + `__callStatic`.', 'The Facade uses `getFacadeAccessor()` + `__callStatic`.'), difficulty: 'intermediate' },
    { q: t('فين تعرف Gate::define؟', 'Where should you call Gate::define?'),
      options: [t('register()', 'register()'), t('boot()', 'boot()'), t('الـ controller', 'The controller'), t('config/auth.php', 'config/auth.php')],
      answer: 1, explanation: t('boot() بيشتغل بعد ما كل الـ services اتسجلت.', 'boot() runs after every service is registered.'), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t('بدّل الـ SMS provider من مكان واحد', 'Swap the SMS provider from one place'), difficulty: 'intermediate',
      requirements: [
        t('اعمل interface `SmsSender` فيه `send(string $to, string $text): void`', 'Create an `SmsSender` interface with `send(string $to, string $text): void`'),
        t('implementations: `VonageSms` و `LogSms` (بيكتب في الـ log)', 'Implementations: `VonageSms` and `LogSms` (writes to the log)'),
        t('اختار الـ implementation حسب `config(\'services.sms.driver\')` في provider', 'Pick the implementation from `config(\'services.sms.driver\')` in a provider'),
        t('استخدمه في controller بـ constructor injection', 'Use it in a controller via constructor injection'),
      ],
      hints: [t('استخدم closure في `bind` عشان تقرا الـ config', 'Use a closure in `bind` to read the config')],
      expected: t('تغيير `SMS_DRIVER=log` في .env يخلي كل الرسايل تروح للـ log من غير تعديل كود.', 'Setting `SMS_DRIVER=log` in .env routes all messages to the log with no code changes.'),
      solution: { lang: 'php', code: `<?php
// app/Contracts/SmsSender.php
namespace App\\Contracts;

interface SmsSender
{
    public function send(string $to, string $text): void;
}

// app/Services/Sms/LogSms.php
namespace App\\Services\\Sms;

use App\\Contracts\\SmsSender;
use Illuminate\\Support\\Facades\\Log;

class LogSms implements SmsSender
{
    public function send(string $to, string $text): void
    {
        Log::info('SMS', compact('to', 'text'));
    }
}

// app/Providers/AppServiceProvider.php (register)
$this->app->bind(SmsSender::class, fn ($app) => match (config('services.sms.driver')) {
    'vonage' => new VonageSms(config('services.vonage.key'), config('services.vonage.secret')),
    default => new LogSms(),
});

// controller
class OtpController extends Controller
{
    public function __construct(private SmsSender $sms) {}

    public function send(Request $request)
    {
        $code = random_int(100000, 999999);
        $this->sms->send($request->user()->phone, "Your code: {$code}");
        return response()->noContent();
    }
}` },
      explanation: t('الـ controller بيعتمد على abstraction (Dependency Inversion). الـ provider هو المكان الوحيد اللي يعرف الـ implementations. في الـ tests تقدر تعمل `$this->instance(SmsSender::class, $fake)`.', 'The controller depends on an abstraction (Dependency Inversion). The provider is the only place aware of implementations. In tests you can do `$this->instance(SmsSender::class, $fake)`.'),
    },
  ],
  interview: [
    { q: t('إيه الفرق بين bind و singleton و scoped؟ وإيه علاقة ده بـ Octane؟', 'What is the difference between bind, singleton and scoped, and how does Octane affect it?'),
      a: t('`bind` بيعمل instance جديدة مع كل resolve. `singleton` بيعمل instance واحدة ويخزنها في الـ container. `scoped` زي singleton بس بيتمسح في أول كل request أو job. تحت PHP-FPM الـ container نفسه بيتعمل من جديد كل request فالفرق بين singleton و scoped مش ظاهر، لكن تحت Octane الـ container عايش، فـ singleton فيه state خاص بالـ request (user، tenant) بيسرّب بيانات بين المستخدمين — لازم scoped.',
        '`bind` creates a new instance per resolve. `singleton` creates one instance and stores it in the container. `scoped` behaves like a singleton but is flushed at the start of each request or job. Under PHP-FPM the container itself is rebuilt per request so singleton vs scoped looks identical, but under Octane the container persists, so a singleton holding request state (user, tenant) leaks data between users — use scoped.'),
      level: 'mid', kind: 'concept',
      followUps: [t('إزاي تكتشف الـ leaks دي؟', 'How would you detect such leaks?')],
      mistakes: [t('تفتكر singleton = static global', 'Thinking singleton equals a static global')] },
    { q: t('Facades ضد الـ testability؟', 'Do Facades hurt testability?'),
      a: t('مش بالظبط: لأن الـ Facade بيجيب الـ object من الـ container، تقدر تعمل `Cache::shouldReceive()` أو `Mail::fake()` وتبدله. المشكلة الحقيقية إنها بتخبي الـ dependencies فالـ class ممكن يكبر من غير ما تاخد بالك، وكمان بتربط الكود بـ Laravel. في الـ domain layer فضل interfaces محقونة.',
        'Not really: because a Facade resolves from the container, you can call `Cache::shouldReceive()` or `Mail::fake()` to swap it. The real issue is hidden dependencies, so a class can grow unnoticed, and coupling to Laravel. In the domain layer prefer injected interfaces.'),
      level: 'mid', kind: 'concept' },
    { q: t('ليه ما ينفعش تستخدم service تانية جوه register()؟', 'Why should you not use other services inside register()?'),
      a: t('لأن Laravel بينادي register() على كل الـ providers بالترتيب قبل أي boot. لو provider بتاعك اتسجل قبل الـ provider اللي بيسجل الـ service اللي محتاجها، هتاخد error أو object ناقص. register() للـ bindings بس، والاستخدام في boot() أو جوه الـ closure بتاع الـ binding (lazy).',
        'Because Laravel calls register() on every provider in order before any boot. If your provider registers before the one providing the service you need, you get an error or an incomplete object. register() is for bindings only; use services in boot() or lazily inside the binding closure.'),
      level: 'junior', kind: 'concept' },
  ],
  related: ['laravel-container-advanced', 'laravel-request-lifecycle', 'laravel-architecture-patterns', 'patterns', 'se-principles'],
  realWorld: [
    t('تبديل payment gateway أو SMS provider حسب البلد من provider واحد', 'Swapping payment or SMS providers per country from a single provider'),
    t('عمل fake للـ external services في الـ tests بـ `$this->instance()`', 'Faking external services in tests with `$this->instance()`'),
    t('تسجيل observers و gates و rate limiters في `boot()`', 'Registering observers, gates and rate limiters in `boot()`'),
  ],
};

const lessons: Lesson[] = [intro, install, lifecycle, container];
export default lessons;
