import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-laravel',
    title: t('أسئلة إنترفيو: Laravel', 'Interview Questions: Laravel'),
    summary: t(
      'الـ request lifecycle، الـ service container والـ providers، الـ facades، Eloquent (N+1، scopes، mass assignment)، الـ queues، الـ events، الـ auth (Sanctum، policies)، الـ caching، والـ testing.',
      'The request lifecycle, service container and providers, facades, Eloquent (N+1, scopes, mass assignment), queues, events, auth (Sanctum, policies), caching, and testing.',
    ),
    difficulty: 'intermediate',
    minutes: 28,
    group: t('الباك إند', 'Backend'),
    prerequisites: ['laravel', 'interview-prep-php'],
    objectives: [
      t('تشرح إزاي Laravel بيشتغل من جوه (container، providers، middleware pipeline)', 'Explain how Laravel works internally (container, providers, middleware pipeline)'),
      t('تكتب Eloquent كفء وآمن وتكتشف مشاكله', 'Write efficient, safe Eloquent and detect its pitfalls'),
      t('تصمم شغل async بالـ queues بشكل موثوق', 'Design reliable async work with queues'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          "إنترفيوهات Laravel بتفرق بين حد \"بيستخدم\" الـ framework وحد **فاهم بيشتغل إزاي**. السؤال المفضل: \"إيه اللي بيحصل من أول ما الـ request يوصل لحد ما الـ response يرجع؟\". راجع [[laravel]] و [[interview-prep-php]] و [[interview-prep-sql]].",
          'Laravel interviews separate someone who "uses" the framework from someone who **understands how it works**. The favorite question: "What happens from the moment a request arrives until the response returns?". Review [[laravel]], [[interview-prep-php]] and [[interview-prep-sql]].',
        ),
        table(
          [t('المحور', 'Area'), t('أسئلة شائعة', 'Common questions')],
          ['Core', 'Lifecycle, container, providers, facades'],
          ['Eloquent', 'N+1, eager loading, scopes, mass assignment, chunking'],
          ['Async', 'Queues, jobs, retries, events, scheduling'],
          ['Security', 'Sanctum, policies/gates, CSRF, validation'],
          ['Quality', 'Feature tests, factories, fakes'],
        ),
        tip(
          'اذكر رقم الإصدار: Laravel 11+ شال الـ `Kernel.php` وبقى الـ middleware والـ exceptions بيتظبطوا في `bootstrap/app.php`. ده بيبين إنك شغال على إصدار حديث.',
          'Mention versions: Laravel 11+ removed `Kernel.php`; middleware and exceptions are configured in `bootstrap/app.php`. It shows you work on a recent version.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('اشرح الـ request lifecycle في Laravel.', 'Explain the Laravel request lifecycle.'),
        a: t(
          "1) `public/index.php` بيحمّل Composer autoloader وبيعمل bootstrap للـ application (`bootstrap/app.php`) — ده الـ **service container**. 2) الـ HTTP kernel بيشغل الـ bootstrappers: env، config، exception handling، و**register** لكل الـ service providers وبعدين **boot** ليهم. 3) الـ request بيعدي على **global middleware** (pipeline: trim strings، maintenance mode...). 4) الـ **router** بيلاقي الـ route ويشغل الـ route middleware (auth، throttle، bindings). 5) الـ controller بيتعمله resolve من الـ container (DI أوتوماتيك)، والـ Form Request بيعمل validation و authorize قبل ما الـ method تتنادي. 6) الـ response يرجع عبر نفس الـ middleware بالعكس. 7) `terminate()` للـ terminable middleware بعد ما الـ response يتبعت.",
          '1) `public/index.php` loads the Composer autoloader and bootstraps the application (`bootstrap/app.php`) — the **service container**. 2) The HTTP kernel runs bootstrappers: env, config, exception handling, then **registers** all service providers and **boots** them. 3) The request passes through **global middleware** (a pipeline: trim strings, maintenance mode...). 4) The **router** matches the route and runs route middleware (auth, throttle, bindings). 5) The controller is resolved from the container (automatic DI), and a Form Request validates and authorizes before the method is called. 6) The response travels back through the same middleware in reverse. 7) `terminate()` runs for terminable middleware after the response is sent.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('الفرق بين `register()` و `boot()` في الـ service provider؟', 'Difference between `register()` and `boot()` in a service provider?')],
        mistakes: [t('استخدام services تانية جوه `register()` قبل ما تكون اتسجلت', 'Using other services inside `register()` before they are registered')],
      },
      {
        q: t('إيه هو الـ service container؟ والفرق بين `bind` و `singleton` و `scoped`؟', 'What is the service container? Difference between `bind`, `singleton` and `scoped`?'),
        a: t(
          "الـ container هو IoC container بيعرف يبني objects ويحقن الـ dependencies بتاعتها أوتوماتيك عبر **reflection** على الـ constructor type hints (auto-wiring). محتاج تسجيل يدوي بس لما: interface ⇒ implementation، أو الـ construction محتاج config. `bind`: instance جديدة كل `make`. `singleton`: نفس الـ instance طول عمر الـ application (في FPM = request واحد، بس في **Octane** = عمر الـ worker! خلي بالك). `scoped`: instance واحدة لكل request/job وبتتمسح بعده — الاختيار الآمن مع Octane للحاجات اللي فيها request state.",
          'The container is an IoC container that builds objects and injects their dependencies automatically via **reflection** on constructor type hints (auto-wiring). Manual registration is only needed for interface => implementation mappings or when construction needs config. `bind`: a new instance on every `make`. `singleton`: the same instance for the application lifetime (under FPM = one request, but under **Octane** = the worker lifetime! careful). `scoped`: one instance per request/job, flushed afterwards — the safe choice with Octane for things holding request state.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'php', code: `<?php
// app/Providers/AppServiceProvider.php
public function register(): void
{
    $this->app->bind(PaymentGateway::class, function ($app) {
        return new StripeGateway(config('services.stripe.secret'));
    });

    $this->app->scoped(CurrentTenant::class); // fresh per request (Octane-safe)
}

// Controller: resolved automatically
public function store(StoreOrderRequest $request, PaymentGateway $gateway) { /* ... */ }` },
        followUps: [t('إزاي تعمل swap لـ implementation في الـ tests؟', 'How do you swap an implementation in tests?')],
        mistakes: [t('`singleton` لـ service بتخزن اليوزر الحالي تحت Octane', '`singleton` for a service storing the current user under Octane')],
      },
      {
        q: t('Facades: هي static calls؟ وليه البعض بيعتبرها مشكلة؟', 'Facades: are they static calls? Why do some consider them a problem?'),
        a: t(
          "لأ، دي **static proxies**: `Cache::get('k')` ⇒ `__callStatic` ⇒ بيعمل resolve لـ `cache` من الـ container وينادي `get` على الـ instance الحقيقي. فهي قابلة للـ testing (`Cache::shouldReceive(...)` أو `Queue::fake()`). الانتقاد: الـ dependencies **مخفية** (مش باينة في الـ constructor)، فالـ class ممكن يستخدم 12 facade وانت مش واخد بالك إنه بيعمل حاجات كتير (SRP). الرأي المتوازن: Facades مقبولة في controllers وcode بتاع الـ framework edges، وفي الـ domain services الـ constructor injection أوضح.",
          'No, they are **static proxies**: `Cache::get(\'k\')` => `__callStatic` => resolves `cache` from the container and calls `get` on the real instance. So they are testable (`Cache::shouldReceive(...)` or `Queue::fake()`). The criticism: dependencies are **hidden** (not visible in the constructor), so a class can use 12 facades without you noticing it does too much (SRP). Balanced view: facades are fine in controllers and framework-edge code; in domain services, constructor injection is clearer.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('الفرق بين Facade و helper function زي `cache()`؟', 'Difference between a facade and a helper like `cache()`?')],
        mistakes: [t('القول إن الـ facades مش ممكن تتعمل لها mock', 'Saying facades cannot be mocked')],
      },
      {
        q: t('صفحة بتعرض 50 post مع اسم الكاتب وعدد التعليقات بتعمل 101 query. صلحها.', 'A page listing 50 posts with author name and comment count runs 101 queries. Fix it.'),
        a: t(
          "ده N+1 مرتين: `$post->author` و `$post->comments->count()` جوه الـ loop. الحل: `with('author:id,name')` (eager load بأعمدة محددة) و `withCount('comments')` اللي بيعمل subquery وبيضيف `comments_count` من غير ما يحمّل التعليقات نفسها. النتيجة: 2 queries. وللمنع: `Model::preventLazyLoading(! app()->isProduction())` في `AppServiceProvider` بيرمي exception في dev لما يحصل lazy loading. و `count()` على relation محمّلة غير `->comments()->count()` اللي بيعمل query كل مرة.",
          'That is N+1 twice: `$post->author` and `$post->comments->count()` inside the loop. Fix: `with(\'author:id,name\')` (eager load with selected columns) and `withCount(\'comments\')`, which adds a subquery producing `comments_count` without loading the comments. Result: 2 queries. To prevent it: `Model::preventLazyLoading(! app()->isProduction())` in `AppServiceProvider` throws in dev whenever lazy loading happens. Note `count()` on a loaded relation differs from `->comments()->count()`, which queries each time.',
        ),
        level: 'junior',
        kind: 'debugging',
        code: { lang: 'php', code: `<?php
$posts = Post::query()
    ->with('author:id,name')
    ->withCount('comments')
    ->latest()
    ->paginate(50);

// Blade
// @foreach ($posts as $post)
//   {{ $post->title }} - {{ $post->author->name }} ({{ $post->comments_count }})
// @endforeach` },
        followUps: [t('الفرق بين `with` و `load` و `loadMissing`؟', 'Difference between `with`, `load` and `loadMissing`?')],
        mistakes: [t('`with(\'comments\')` لمجرد العد فيتحمل آلاف الـ models في الـ memory', '`with(\'comments\')` just to count them, loading thousands of models into memory')],
      },
      {
        q: t('إيه هو الـ mass assignment vulnerability وإزاي Laravel بيمنعها؟', 'What is the mass assignment vulnerability and how does Laravel prevent it?'),
        a: t(
          "لو عملت `User::create($request->all())`، المهاجم يبعت `is_admin=1` في الـ form ويترقى admin. Laravel بيحمي بـ `$fillable` (whitelist — الأفضل) أو `$guarded` (blacklist). الأفضل كمان: استخدم `$request->validated()` من Form Request — بيرجع الحقول اللي ليها rules بس. و `Model::preventSilentlyDiscardingAttributes()` في dev بيرمي exception لو حقل مش fillable اتبعت بدل ما يتجاهله بصمت. ماتعملش `$guarded = []` على models حساسة.",
          'If you do `User::create($request->all())`, an attacker sends `is_admin=1` in the form and becomes admin. Laravel protects via `$fillable` (whitelist — preferred) or `$guarded` (blacklist). Better still: use `$request->validated()` from a Form Request — it returns only fields that have rules. And `Model::preventSilentlyDiscardingAttributes()` in dev throws when a non-fillable field is passed instead of silently ignoring it. Never set `$guarded = []` on sensitive models.',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('`forceFill` إمتى تستخدمه؟', 'When do you use `forceFill`?')],
        mistakes: [t('`$request->all()` في create/update', '`$request->all()` in create/update')],
      },
      {
        q: t('اشرح الـ queues في Laravel: إزاي تضمن إن الـ job يشتغل بشكل موثوق؟', 'Explain Laravel queues: how do you make a job run reliably?'),
        a: t(
          "الـ job بيتعمله serialize ويتحط في driver (Redis، SQS، database)، و workers (`php artisan queue:work`، أو Horizon لـ Redis) بيسحبوه وينفذوه. الموثوقية: 1) `$tries` و `$backoff` (exponential `[10, 60, 300]`) و `$timeout` أقل من الـ `retry_after` في الـ config (وإلا الـ job يشتغل مرتين في نفس الوقت). 2) الـ job لازم **idempotent** لأن الـ delivery at-least-once. 3) `failed()` method + `failed_jobs` table للـ alerting والـ retry اليدوي. 4) `ShouldBeUnique` أو `WithoutOverlapping` middleware لمنع التكرار. 5) **`afterCommit`**: لو الـ job بيتبعت جوه DB transaction، ابعته بعد الـ commit وإلا الـ worker ممكن يشتغل على data لسه مش موجودة. 6) `SerializesModels` بيخزن الـ id بس ويعيد التحميل — فالـ model ممكن يكون اتمسح.",
          'The job is serialized into a driver (Redis, SQS, database), and workers (`php artisan queue:work`, or Horizon for Redis) pull and run it. Reliability: 1) `$tries`, `$backoff` (exponential `[10, 60, 300]`) and `$timeout` lower than the config `retry_after` (otherwise the job may run twice concurrently). 2) The job must be **idempotent** because delivery is at-least-once. 3) A `failed()` method + the `failed_jobs` table for alerting and manual retry. 4) `ShouldBeUnique` or the `WithoutOverlapping` middleware to prevent duplicates. 5) **`afterCommit`**: if dispatched inside a DB transaction, dispatch after commit, or the worker may run against data that does not exist yet. 6) `SerializesModels` stores only the id and reloads — the model may have been deleted.',
        ),
        level: 'mid',
        kind: 'scenario',
        code: { lang: 'php', code: `<?php
class SendInvoiceEmail implements ShouldQueue
{
    use Queueable, SerializesModels;

    public int $tries = 5;
    public int $timeout = 30;
    public bool $afterCommit = true;

    public function __construct(public Invoice $invoice) {}

    public function backoff(): array { return [10, 60, 300]; }

    public function handle(Mailer $mailer): void
    {
        if ($this->invoice->emailed_at) return;      // idempotent guard
        $mailer->to($this->invoice->customer)->send(new InvoiceMail($this->invoice));
        $this->invoice->update(['emailed_at' => now()]);
    }

    public function failed(Throwable $e): void
    {
        report($e);
    }
}` },
        followUps: [t('ليه لازم تعمل restart للـ workers بعد كل deploy؟', 'Why must workers be restarted after every deploy?')],
        mistakes: [t('dispatch جوه transaction من غير `afterCommit`', 'Dispatching inside a transaction without `afterCommit`')],
      },
      {
        q: t('Policies vs Gates؟ وفين تحط الـ authorization؟', 'Policies vs Gates? Where do you put authorization?'),
        a: t(
          "**Gate**: closure لصلاحية مش مرتبطة بـ model معين (`Gate::define('view-dashboard', ...)`). **Policy**: class بيجمع صلاحيات model واحد (`PostPolicy::update(User $user, Post $post)`) — الاختيار الطبيعي لأي resource. الاستخدام: `$this->authorize('update', $post)` أو `Gate::authorize(...)` في الـ controller، أو `authorize()` في Form Request، أو `can` middleware على الـ route، و `@can` في Blade للـ UI بس (الـ UI مش حماية). `Gate::before` للـ super admin. أهم حاجة: كل endpoint بيوصل لـ resource بالـ id لازم يتحقق من الـ **ownership** — ده بيمنع IDOR.",
          'A **Gate** is a closure for an ability not tied to a specific model (`Gate::define(\'view-dashboard\', ...)`). A **Policy** is a class grouping one model\'s abilities (`PostPolicy::update(User $user, Post $post)`) — the natural choice for any resource. Usage: `$this->authorize(\'update\', $post)` or `Gate::authorize(...)` in a controller, `authorize()` in a Form Request, the `can` middleware on a route, and `@can` in Blade for UI only (UI is not protection). `Gate::before` for a super admin. Most important: every endpoint reaching a resource by id must check **ownership** — this prevents IDOR.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('الفرق بين authentication و authorization؟ و 401 vs 403؟', 'Authentication vs authorization? 401 vs 403?')],
        mistakes: [t('إخفاء زرار في الـ UI واعتباره حماية', 'Hiding a button in the UI and treating it as protection')],
      },
      {
        q: t('Sanctum vs Passport؟', 'Sanctum vs Passport?'),
        a: t(
          "**Sanctum** (الاختيار الافتراضي): حاجتين: 1) **SPA authentication** بالـ session cookies العادية (لما الـ SPA على نفس الـ top-level domain) مع CSRF — أأمن من تخزين tokens في JS. 2) **API tokens** بسيطة (personal access tokens) متخزنة hashed في الداتابيز، مع abilities — مناسبة للـ mobile apps. **Passport**: OAuth2 server كامل (authorization code، client credentials...) — تحتاجه بس لو **تطبيقات طرف تالت** هتطلب access لحسابات يوزرزك (\"Login with YourApp\"). معظم المشاريع مش محتاجة Passport.",
          '**Sanctum** (the default choice) does two things: 1) **SPA authentication** with regular session cookies (when the SPA shares the top-level domain) plus CSRF — safer than storing tokens in JS. 2) Simple **API tokens** (personal access tokens) stored hashed in the DB, with abilities — suitable for mobile apps. **Passport** is a full OAuth2 server (authorization code, client credentials...) — needed only when **third-party apps** will request access to your users\' accounts ("Login with YourApp"). Most projects do not need Passport.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تعمل revoke لكل tokens اليوزر لما يغير الباسورد؟', 'How do you revoke all of a user\'s tokens when they change password?')],
        mistakes: [t('استخدام Passport لـ SPA بتاعتك بس', 'Using Passport just for your own SPA')],
      },
      {
        q: t('محتاج تعالج جدول فيه 5 مليون صف في artisan command. إزاي من غير ما الـ memory تخلص؟', 'You must process a 5M-row table in an artisan command. How, without running out of memory?'),
        a: t(
          "`Model::all()` هيحمّل 5 مليون model ⇒ memory exhausted. الخيارات: `chunkById(1000, fn)` (يستخدم `WHERE id > last` ⇒ آمن لو بتعدل الصفوف أثناء المعالجة، عكس `chunk` اللي بيستخدم offset وممكن يفوّت صفوف)؛ `lazyById()` بيرجع LazyCollection بنفس الفكرة بـ API أنضف؛ `cursor()` بيستخدم PHP generator وquery واحدة (أقل memory للـ models، بس الـ DB driver ممكن يعمل buffer للنتيجة كلها، ومش بيدعم eager loading). للتحديثات الجماعية البسيطة: `update()` واحد على الـ query builder أحسن من loop خالص. وللشغل التقيل: dispatch job لكل chunk (`Bus::batch`).",
          '`Model::all()` loads 5M models => memory exhausted. Options: `chunkById(1000, fn)` (uses `WHERE id > last` => safe if you modify rows while processing, unlike `chunk`, which uses offset and may skip rows); `lazyById()` returns a LazyCollection with the same idea and a cleaner API; `cursor()` uses a PHP generator and a single query (less model memory, but the DB driver may buffer the whole result, and it does not support eager loading). For simple bulk updates, a single query-builder `update()` beats any loop. For heavy work: dispatch a job per chunk (`Bus::batch`).',
        ),
        level: 'mid',
        kind: 'scenario',
        code: { lang: 'php', code: `<?php
User::query()
    ->where('last_login_at', '<', now()->subYear())
    ->lazyById(1000)
    ->each(function (User $user) {
        $user->update(['status' => 'dormant']);
    });

// Better if no per-row logic is needed:
User::where('last_login_at', '<', now()->subYear())->update(['status' => 'dormant']);` },
        followUps: [t('الـ bulk `update()` بيشغل model events؟', 'Does a bulk `update()` fire model events?')],
        mistakes: [t('`chunk()` مع تعديل العمود اللي عليه الفلتر', '`chunk()` while modifying the filtered column')],
      },
      {
        q: t('إزاي تكتب feature test لـ endpoint بيعمل order وبيبعت إيميل؟', 'How do you write a feature test for an endpoint that creates an order and sends an email?'),
        a: t(
          "استخدم `RefreshDatabase` (أو `LazilyRefreshDatabase`)، **factories** للبيانات، `actingAs` للـ auth، و **fakes** للـ side effects: `Mail::fake()` / `Queue::fake()` / `Event::fake()` / `Http::fake()`. بعدين assert على الـ HTTP response والـ DB state والـ side effects. ده بيختبر الـ stack كله (routing، middleware، validation، DB) من غير ما يبعت إيميلات حقيقية.",
          'Use `RefreshDatabase` (or `LazilyRefreshDatabase`), **factories** for data, `actingAs` for auth, and **fakes** for side effects: `Mail::fake()` / `Queue::fake()` / `Event::fake()` / `Http::fake()`. Then assert on the HTTP response, DB state and side effects. This tests the whole stack (routing, middleware, validation, DB) without sending real emails.',
        ),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'php', code: `<?php
it('creates an order and queues the confirmation email', function () {
    Mail::fake();
    $user = User::factory()->create();
    $product = Product::factory()->create(['price' => 1500, 'stock' => 3]);

    $this->actingAs($user)
        ->postJson('/api/orders', ['items' => [['product_id' => $product->id, 'qty' => 2]]])
        ->assertCreated()
        ->assertJsonPath('data.total', 3000);

    $this->assertDatabaseHas('orders', ['user_id' => $user->id, 'total' => 3000]);
    expect($product->fresh()->stock)->toBe(1);
    Mail::assertQueued(OrderConfirmation::class, fn ($m) => $m->hasTo($user->email));
});` },
        followUps: [t('Pest vs PHPUnit؟', 'Pest vs PHPUnit?')],
        mistakes: [t('tests بتعتمد على ترتيب تنفيذها أو على data من test تاني', 'Tests depending on execution order or another test\'s data')],
      },
    ],
    related: ['laravel', 'php', 'interview-prep-php', 'interview-prep-sql', 'interview-prep-backend-architecture'],
    realWorld: [
      t('Horizon + Redis هو الـ setup الأشهر للـ queues في Laravel production، مع Supervisor أو systemd لإدارة الـ workers.', 'Horizon + Redis is the most common production queue setup for Laravel, with Supervisor or systemd managing workers.'),
      t('`preventLazyLoading` و `preventSilentlyDiscardingAttributes` في dev بيمسكوا نسبة كبيرة من bugs الـ Eloquent قبل production.', '`preventLazyLoading` and `preventSilentlyDiscardingAttributes` in dev catch a large share of Eloquent bugs before production.'),
    ],
  },
];
export default lessons;
