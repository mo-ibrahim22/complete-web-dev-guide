import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مواضيع متقدمة', 'Advanced');

const containerAdvanced: Lesson = {
  id: 'laravel-container-advanced',
  title: t("الـ Service Container المتقدم: contextual binding و tagging و deferred providers", "Advanced Service Container: contextual binding, tagging and deferred providers"),
  summary: t("استخدامات الـ container في المشاريع الحقيقية: contextual binding و attributes، الـ tagging، الـ extend/decorators، الـ method injection، الـ deferred providers، والـ scoped bindings مع Octane.", "Real-world container usage: contextual binding and attributes, tagging, extend/decorators, method injection, deferred providers and scoped bindings with Octane."),
  difficulty: 'advanced',
  minutes: 20,
  group: G,
  prerequisites: ['laravel-service-container'],
  objectives: [
    t("تدي implementations مختلفة لنفس الـ interface حسب الـ consumer", "Give different implementations of one interface depending on the consumer"),
    t("تستخدم الـ contextual attributes زي `#[Config]` و `#[CurrentUser]`", "Use contextual attributes such as `#[Config]` and `#[CurrentUser]`"),
    t("تجمع implementations بالـ tagging وتعمل decorators بـ `extend`", "Group implementations via tagging and build decorators with `extend`"),
    t("تفهم الـ deferred providers والـ scoped bindings ومشاكل الـ state في Octane", "Understand deferred providers, scoped bindings and state issues under Octane"),
  ],
  sections: [
    sec('recap', t("تذكير سريع وإيه اللي ناقص", "Quick recap and what is missing"), [
      p("في [[laravel-service-container]] شفنا الـ auto-resolution بالـ reflection والـ `bind`/`singleton`/`instance`. ده بيحل 80% من الحالات. الـ 20% التانية بتظهر في المشاريع الكبيرة: \"عايز نفس الـ interface بس implementation مختلف هنا\"، \"عايز أجمع كل الـ exporters\"، \"عايز أضيف caching حوالين service من package\". دي اللي هنغطيها.",
        "In [[laravel-service-container]] we saw reflection-based auto-resolution and `bind`/`singleton`/`instance`. That covers 80% of cases. The other 20% appear in large projects: \"same interface, different implementation here\", \"collect every exporter\", \"add caching around a package's service\". That is what we cover here."),
      table(
        [t("الاحتياج", "Need"), t("الأداة", "Tool")],
        [t("implementation مختلف لكل consumer", "Different implementation per consumer"), '`when()->needs()->give()` / contextual attributes'],
        [t("حقن قيمة primitive (config)", "Inject a primitive (config)"), "`#[Config('...')]` or `needs('$param')`"],
        [t("كل الـ implementations مع بعض", "All implementations together"), '`tag()` + `tagged()` / `#[Tag]`'],
        [t("لف service بـ decorator", "Wrap a service with a decorator"), '`extend()`'],
        [t("service لكل request/job", "A service per request/job"), '`scoped()`'],
        [t("تأجيل تحميل provider تقيل", "Defer loading a heavy provider"), '`DeferrableProvider`'],
      ),
    ]),
    sec('contextual', t("الـ Contextual binding", "Contextual binding"), [
      p("مثال حقيقي: عندك `Filesystem` interface. الـ `AvatarController` محتاج يحفظ على `s3` public، والـ `InvoiceService` محتاج disk private. بدل ما كل class تختار بنفسها، الـ container هو اللي يقرر.",
        "A real example: you have a `Filesystem` interface. `AvatarController` should store on a public `s3` disk while `InvoiceService` needs a private disk. Instead of each class choosing, the container decides."),
      code('php', `
        <?php
        use Illuminate\\Contracts\\Filesystem\\Filesystem;
        use Illuminate\\Support\\Facades\\Storage;

        // AppServiceProvider::register()
        $this->app->when(AvatarController::class)
            ->needs(Filesystem::class)
            ->give(fn () => Storage::disk('s3-public'));

        $this->app->when([InvoiceService::class, ContractService::class])
            ->needs(Filesystem::class)
            ->give(fn () => Storage::disk('private'));

        // primitives
        $this->app->when(PaymobGateway::class)
            ->needs('$apiKey')
            ->giveConfig('services.paymob.key');

        $this->app->when(ReportBuilder::class)
            ->needs('$timezone')
            ->give('Africa/Cairo');
      `, {
        notes: [
          [6, "اقراها كجملة: \"لما `AvatarController` يحتاج `Filesystem` اديله disk الـ s3-public\".", "Read it as a sentence: \"when `AvatarController` needs `Filesystem`, give it the s3-public disk\"."],
          [16, "`needs('$apiKey')` — اسم الـ constructor parameter بالـ `$`.", "`needs('$apiKey')` — the constructor parameter name including `$`."],
          [17, "`giveConfig` اختصار لـ `give(fn () => config(...))`.", "`giveConfig` is shorthand for `give(fn () => config(...))`."],
        ],
      }),
      h("الـ Contextual attributes", "Contextual attributes"),
      p("بدل ما تكتب الـ binding في الـ provider، تقدر تكتبه جنب الـ parameter نفسه بـ PHP attributes. أوضح بكتير لما الـ قيمة خاصة بالـ class دي بس.",
        "Instead of writing the binding in a provider, you can declare it beside the parameter using PHP attributes — much clearer when the value is specific to that class."),
      code('php', `
        <?php
        use Illuminate\\Container\\Attributes\\{Config, CurrentUser, DB, Log, Storage, Tag};
        use Illuminate\\Contracts\\Filesystem\\Filesystem;

        class InvoiceService
        {
            public function __construct(
                #[Storage('private')] private Filesystem $disk,
                #[Config('billing.currency')] private string $currency,
                #[Log('billing')] private \\Psr\\Log\\LoggerInterface $log,
                #[DB('reporting')] private \\Illuminate\\Database\\Connection $reportingDb,
            ) {}
        }

        // in a controller method or route closure
        Route::get('/me/invoices', function (#[CurrentUser] User $user, InvoiceService $service) {
            return $service->forUser($user);
        })->middleware('auth');
      `, {
        notes: [
          [8, "الـ `Storage` attribute بيدي disk معين من `config/filesystems.php`.", "The `Storage` attribute injects a specific disk from `config/filesystems.php`."],
          [10, "logger channel معين من `config/logging.php`.", "A specific logger channel from `config/logging.php`."],
          [16, "`#[CurrentUser]` بيحقن الـ authenticated user.", "`#[CurrentUser]` injects the authenticated user."],
        ],
      }),
      version("Laravel 11+: الـ contextual attributes (`Config`, `Storage`, `DB`, `Log`, `Auth`, `Cache`, `CurrentUser`, `Tag`) جزء من الـ framework.",
        "Laravel 11+: contextual attributes (`Config`, `Storage`, `DB`, `Log`, `Auth`, `Cache`, `CurrentUser`, `Tag`) ship with the framework."),
    ]),
    sec('tagging', t("الـ Tagging: كل الـ implementations مع بعض", "Tagging: all implementations together"), [
      p("عندك export بـ CSV و XLSX و PDF، وكل واحد implement `Exporter`. عايز service ياخد *كلهم* ويختار المناسب حسب الـ format. الـ tagging بيخليك تضيف exporter جديد من غير ما تلمس الـ service — ده Open/Closed principle عملي.",
        "You have CSV, XLSX and PDF exporters, each implementing `Exporter`. You want a service that receives *all* of them and picks one by format. Tagging lets you add a new exporter without touching the service — Open/Closed in practice."),
      code('php', `
        <?php
        interface Exporter
        {
            public function supports(string $format): bool;
            public function export(iterable $rows): string; // returns a file path
        }

        // AppServiceProvider::register()
        $this->app->tag([CsvExporter::class, XlsxExporter::class, PdfExporter::class], 'exporters');

        $this->app->bind(ExportManager::class, fn ($app) => new ExportManager($app->tagged('exporters')));

        // or with an attribute
        class ExportManager
        {
            /** @param iterable<Exporter> $exporters */
            public function __construct(#[Tag('exporters')] private iterable $exporters) {}

            public function export(string $format, iterable $rows): string
            {
                foreach ($this->exporters as $exporter) {
                    if ($exporter->supports($format)) {
                        return $exporter->export($rows);
                    }
                }
                throw new InvalidArgumentException("Unsupported format [$format]");
            }
        }
      `, {
        notes: [
          [9, "الـ tag مجرد اسم لمجموعة bindings.", "A tag is simply a name for a group of bindings."],
          [11, "`tagged()` بيرجع iterable lazy — كل exporter بيتعمله resolve لما توصله بس.", "`tagged()` returns a lazy iterable — each exporter is resolved only when reached."],
        ],
      }),
    ]),
    sec('extend', t("الـ extend: decorators حوالين services", "extend: decorators around services"), [
      p("`extend` بيخليك تعدل أو تلف service بعد ما يتعمله resolve — حتى لو جاي من package. مثال كلاسيكي: تضيف caching layer حوالين `ExchangeRateProvider` من غير ما تغير الـ class الأصلي (Decorator pattern — شوف [[patterns]]).",
        "`extend` lets you modify or wrap a service after resolution — even one from a package. Classic example: add a caching layer around an `ExchangeRateProvider` without modifying the original class (the Decorator pattern — see [[patterns]])."),
      code('php', `
        <?php
        $this->app->singleton(ExchangeRateProvider::class, CbeExchangeRateProvider::class);

        $this->app->extend(ExchangeRateProvider::class, function (ExchangeRateProvider $inner, $app) {
            return new CachedExchangeRateProvider($inner, $app->make('cache.store'), ttl: 600);
        });

        class CachedExchangeRateProvider implements ExchangeRateProvider
        {
            public function __construct(private ExchangeRateProvider $inner, private Repository $cache, private int $ttl) {}

            public function rate(string $from, string $to): float
            {
                return $this->cache->remember("fx:$from:$to", $this->ttl, fn () => $this->inner->rate($from, $to));
            }
        }
      `, {
        notes: [[4, "الـ `$inner` هو الـ instance الأصلي؛ بنرجع wrapper بنفس الـ interface.", "`$inner` is the original instance; we return a wrapper implementing the same interface."]],
      }),
      code('php', `
        <?php
        // callbacks around resolution
        $this->app->resolving(HttpClientInterface::class, function ($client, $app) {
            $client->withUserAgent('ShopBot/1.0');
        });

        // method injection: the container resolves the method's dependencies
        $result = app()->call([new ReportJob($id), 'handle']);
        $result = app()->call(fn (InvoiceService $s, int $year) => $s->summary($year), ['year' => 2026]);
      `, {
        notes: [[8, "`call` بيحقن الـ dependencies اللي ناقصة ويستخدم الـ parameters اللي بتبعتها.", "`call` injects missing dependencies and uses the parameters you pass."]],
      }),
    ]),
    sec('providers', t("الـ Deferred providers وترتيب الـ register/boot", "Deferred providers and register/boot order"), [
      p("كل request بيعمل `register()` لكل provider، بعدين `boot()` لكلهم. لو عندك provider تقيل (بيعمل client لـ service خارجية) ومحدش بيستخدمه في معظم الـ requests، خليه **deferred**: Laravel مش هيحمله غير لما حد يطلب واحد من الـ services اللي بيقدمها.",
        "Every request runs `register()` on all providers, then `boot()` on all of them. If a provider is heavy (building a client for an external service) and most requests do not use it, make it **deferred**: Laravel loads it only when someone asks for one of the services it provides."),
      code('php', `
        <?php
        namespace App\\Providers;

        use Illuminate\\Contracts\\Support\\DeferrableProvider;
        use Illuminate\\Support\\ServiceProvider;

        class SearchServiceProvider extends ServiceProvider implements DeferrableProvider
        {
            public function register(): void
            {
                $this->app->singleton(SearchClient::class, fn () => new SearchClient(
                    host: config('services.search.host'),
                    key: config('services.search.key'),
                ));
            }

            public function provides(): array
            {
                return [SearchClient::class];
            }
        }

        // bootstrap/providers.php (Laravel 11+)
        return [
            App\\Providers\\AppServiceProvider::class,
            App\\Providers\\SearchServiceProvider::class,
        ];
      `, {
        notes: [
          [7, "الـ deferred provider ما ينفعش يكون فيه `boot()` بيسجل routes أو events — لأنه ممكن ما يتحملش خالص.", "A deferred provider must not register routes or events in `boot()` — it may never load."],
          [17, "`provides()` بيقول للـ container: \"لو حد طلب `SearchClient` حمّلني\".", "`provides()` tells the container: \"load me when someone requests `SearchClient`\"."],
          [23, "في Laravel 11+ الـ providers بتتسجل في `bootstrap/providers.php` بدل `config/app.php`.", "In Laravel 11+ providers are listed in `bootstrap/providers.php` instead of `config/app.php`."],
        ],
      }),
      ol(
        ["`register()`: bindings بس. ما تستخدمش services تانية هنا لأنها ممكن لسه ما اتسجلتش.", "`register()`: bindings only. Do not use other services here; they may not be registered yet."],
        ["`boot()`: أي حاجة محتاجة services جاهزة — events، gates، macros، view composers، rate limiters.", "`boot()`: anything needing ready services — events, gates, macros, view composers, rate limiters."],
      ),
    ]),
    sec('scoped-octane', t("الـ Scoped bindings و Octane", "Scoped bindings and Octane"), [
      p("في PHP-FPM العادي كل request بيبدأ من الصفر، فالـ singleton بيعيش request واحد. في **Octane** (Swoole/RoadRunner/FrankenPHP) الـ app بيفضل في الـ memory بين الـ requests، فالـ singleton بيعيش لـ *آلاف* الـ requests. أي state فيه (الـ user الحالي، الـ tenant) هيتسرب لـ request تاني!",
        "Under plain PHP-FPM every request starts fresh, so a singleton lives for one request. Under **Octane** (Swoole/RoadRunner/FrankenPHP) the app stays in memory between requests, so a singleton lives for *thousands* of requests. Any state in it (current user, tenant) leaks into other requests!"),
      code('php', `
        <?php
        // BAD under Octane: captures the first request's tenant forever
        $this->app->singleton(TenantContext::class, fn ($app) => new TenantContext($app['request']->header('X-Tenant')));

        // GOOD: scoped = one instance per request / per job, flushed automatically
        $this->app->scoped(TenantContext::class, fn ($app) => new TenantContext($app['request']->header('X-Tenant')));

        // GOOD: resolve the request lazily when needed instead of capturing it
        class TenantContext
        {
            public function id(): ?string { return request()->header('X-Tenant'); }
        }
      `, {
        notes: [
          [3, "الـ singleton مسك الـ request الأولاني — كل الـ requests بعده هتشوف نفس الـ tenant.", "The singleton captured the first request — every later request sees the same tenant."],
          [6, "`scoped` بيتعمله flush مع بداية كل request أو queue job جديد.", "`scoped` is flushed at the start of each new request or queue job."],
        ],
      }),
      warn("ما تحقنش `Request` أو `Repository $config` جوه constructor بتاع singleton في Octane. حقن الـ container نفسه أو استخدم closure بيجيب القيمة وقت الاستخدام.",
        "Never inject `Request` or the config repository into a singleton's constructor under Octane. Inject the container or use a closure that fetches the value at use time."),
      best("في الـ tests، بدّل الـ implementations بـ `$this->app->instance(Foo::class, $fake)` أو `$this->mock(Foo::class)`. لو الكود بتاعك بيعمل `new Foo` جوه، مش هتقدر — وده أكبر دليل إن الـ DI بيفرق.",
        "In tests swap implementations with `$this->app->instance(Foo::class, $fake)` or `$this->mock(Foo::class)`. If your code does `new Foo` internally you cannot — the strongest argument for DI."),
    ]),
  ],
  quiz: [
    { q: t("`when(A::class)->needs(Cache::class)->give(...)` بيأثر على مين؟", "`when(A::class)->needs(Cache::class)->give(...)` affects whom?"),
      options: [t("كل الـ classes", "Every class"), t("الـ class A بس لما تطلب Cache", "Only class A when it asks for Cache"), t("الـ Cache facade", "The Cache facade"), t("الـ tests بس", "Only tests")],
      answer: 1, explanation: t("ده contextual: بيطبق على consumer معين.", "It is contextual: it applies to a specific consumer."), difficulty: 'intermediate' },
    { q: t("ليه `singleton` بيمسك الـ request خطر في Octane؟", "Why is a singleton holding the request dangerous under Octane?"),
      options: [t("بطيء", "It is slow"), t("الـ app بيفضل في الـ memory فالـ state بيتسرب بين الـ requests", "The app stays in memory so state leaks between requests"), t("Octane مش بيدعم singletons", "Octane does not support singletons"), t("بيعمل memory leak في FPM", "It leaks memory under FPM")],
      answer: 1, explanation: t("استخدم `scoped` أو resolve lazy.", "Use `scoped` or resolve lazily."), difficulty: 'advanced' },
    { q: t("الـ deferred provider بيتحمل إمتى؟", "When is a deferred provider loaded?"),
      options: [t("كل request", "Every request"), t("لما حد يطلب service من اللي في `provides()`", "When a service listed in `provides()` is requested"), t("في الـ boot بس", "During boot only"), t("أبداً", "Never")],
      answer: 1, explanation: t("ده الهدف: ما يتحملش غير وقت الحاجة.", "That is the point: load only on demand."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("Payment gateways بالـ tagging", "Payment gateways via tagging"), difficulty: 'advanced',
      requirements: [
        t("`PaymentGateway` interface فيه `key(): string` و `charge(Money $m): Charge`", "A `PaymentGateway` interface with `key(): string` and `charge(Money $m): Charge`"),
        t("3 implementations: Paymob، Fawry، Stripe متعملهم tag", "Three tagged implementations: Paymob, Fawry, Stripe"),
        t("`GatewayRegistry::get('fawry')` يرجع الـ gateway المناسب، والـ API keys جاية من الـ config بـ contextual binding", "`GatewayRegistry::get('fawry')` returns the right gateway, with API keys injected from config via contextual binding"),
      ],
      solution: { lang: 'php', code: `<?php
// AppServiceProvider::register()
$this->app->when(PaymobGateway::class)->needs('$apiKey')->giveConfig('services.paymob.key');
$this->app->when(FawryGateway::class)->needs('$apiKey')->giveConfig('services.fawry.key');
$this->app->when(StripeGateway::class)->needs('$apiKey')->giveConfig('services.stripe.secret');

$this->app->tag([PaymobGateway::class, FawryGateway::class, StripeGateway::class], 'payment.gateways');
$this->app->singleton(GatewayRegistry::class, fn ($app) => new GatewayRegistry($app->tagged('payment.gateways')));

final class GatewayRegistry
{
    /** @var array<string, PaymentGateway> */
    private array $byKey = [];

    /** @param iterable<PaymentGateway> $gateways */
    public function __construct(iterable $gateways)
    {
        foreach ($gateways as $g) {
            $this->byKey[$g->key()] = $g;
        }
    }

    public function get(string $key): PaymentGateway
    {
        return $this->byKey[$key] ?? throw new InvalidArgumentException("Unknown gateway [$key]");
    }
}` },
      explanation: t("إضافة gateway جديد = class جديد + سطر في الـ tag. الـ registry والـ checkout code مش بيتغيروا.", "Adding a gateway = a new class + one entry in the tag. The registry and checkout code stay untouched."),
    },
  ],
  interview: [
    { q: t("إمتى تستخدم `scoped` بدل `singleton`؟", "When would you use `scoped` instead of `singleton`?"),
      a: t("لما الـ service فيه state خاص بالـ request أو الـ job (tenant، user، correlation id). في FPM الفرق مش باين، بس في Octane وفي الـ queue workers (اللي بيعيشوا طويل) الـ singleton بيسرب الـ state.",
        "When the service holds per-request or per-job state (tenant, user, correlation id). Under FPM the difference is invisible, but under Octane and long-lived queue workers a singleton leaks that state."),
      level: 'advanced', kind: 'concept' },
    { q: t("إزاي تضيف logging حوالين service جاي من package من غير ما تعدل الـ package؟", "How do you add logging around a package's service without editing the package?"),
      a: t("بـ `$this->app->extend(Service::class, fn ($inner) => new LoggingService($inner, ...))` — decorator بنفس الـ interface. كل الـ consumers هياخدوا الـ decorated version أوتوماتيك.",
        "With `$this->app->extend(Service::class, fn ($inner) => new LoggingService($inner, ...))` — a decorator implementing the same interface. Every consumer then receives the decorated version automatically."),
      level: 'mid', kind: 'coding' },
  ],
  related: ['laravel-service-container', 'laravel-architecture-patterns', 'laravel-performance', 'patterns'],
  realWorld: [
    t("disks مختلفة للـ avatars والفواتير", "Different disks for avatars and invoices"),
    t("Multi-gateway payments بـ registry", "Multi-gateway payments with a registry"),
    t("تأمين multi-tenant app على Octane بـ scoped bindings", "Securing a multi-tenant app on Octane with scoped bindings"),
  ],
};

const eventsObservers: Lesson = {
  id: 'laravel-events-observers',
  title: t("الـ Events والـ Listeners والـ Model Observers", "Events, Listeners and Model Observers"),
  summary: t("فصل الآثار الجانبية عن الـ business logic: إزاي تعمل events و listeners (sync و queued)، الـ model events والـ observers، والـ after-commit، والـ testing بـ `Event::fake`.", "Decoupling side effects from business logic: events and listeners (sync and queued), model events and observers, after-commit dispatching, and testing with `Event::fake`."),
  difficulty: 'intermediate',
  minutes: 20,
  group: G,
  prerequisites: ['laravel-eloquent-basics', 'laravel-service-container'],
  objectives: [
    t("تعمل event و listeners وتفهم الـ auto-discovery في Laravel 11+", "Create events and listeners and understand auto-discovery in Laravel 11+"),
    t("تحول listener لـ queued وتتجنب مشاكل الـ transactions بـ after-commit", "Make listeners queued and avoid transaction pitfalls with after-commit"),
    t("تستخدم الـ model events والـ observers بحكمة", "Use model events and observers judiciously"),
    t("تختبر إن الـ events اتبعتت بـ `Event::fake`", "Test that events were dispatched with `Event::fake`"),
  ],
  sections: [
    sec('why', t("ليه events؟", "Why events?"), [
      p("تخيل `OrderController@store`: يحفظ الـ order، يبعت إيميل للعميل، يبعت إشعار للمخزن، يحدث الـ analytics، ويكلم الـ CRM. لو كل ده جوه الـ controller، كل feature جديدة بتعدل نفس الـ method، وأي خدمة بطيئة بتأخر رد العميل. الـ **event** بيقول \"حصل حاجة: `OrderPlaced`\"، والـ **listeners** كل واحد بيتصرف لوحده. ده Observer pattern (شوف [[patterns]]).",
        "Imagine `OrderController@store`: save the order, email the customer, notify the warehouse, update analytics and call the CRM. With all of that in the controller, every new feature edits the same method and any slow service delays the customer's response. An **event** announces \"something happened: `OrderPlaced`\" and **listeners** each react independently. This is the Observer pattern (see [[patterns]])."),
      diagram(`
        flowchart LR
          C["OrderService::place"] -->|dispatch| E(["OrderPlaced event"])
          E --> L1["SendOrderConfirmation (queued)"]
          E --> L2["ReserveStock (sync)"]
          E --> L3["TrackPurchaseAnalytics (queued)"]
          E --> L4["SyncToCrm (queued)"]
      `, t("event واحد وأكتر من listener", "One event, several listeners")),
    ]),
    sec('events-listeners', t("الـ Events والـ Listeners", "Events and listeners"), [
      code('bash', `
        php artisan make:event OrderPlaced
        php artisan make:listener SendOrderConfirmation --event=OrderPlaced --queued
      `),
      code('php', `
        <?php
        namespace App\\Events;

        use App\\Models\\Order;
        use Illuminate\\Foundation\\Events\\Dispatchable;
        use Illuminate\\Queue\\SerializesModels;

        final class OrderPlaced
        {
            use Dispatchable, SerializesModels;

            public function __construct(public readonly Order $order) {}
        }

        // app/Listeners/SendOrderConfirmation.php
        namespace App\\Listeners;

        use App\\Events\\OrderPlaced;
        use Illuminate\\Contracts\\Queue\\ShouldQueue;

        class SendOrderConfirmation implements ShouldQueue
        {
            public string $queue = 'mail';
            public int $tries = 5;
            public array $backoff = [10, 60, 300];

            public function handle(OrderPlaced $event): void
            {
                $event->order->customer->notify(new OrderConfirmed($event->order));
            }

            public function failed(OrderPlaced $event, \\Throwable $e): void
            {
                report($e);
            }
        }

        // dispatching
        OrderPlaced::dispatch($order);
        // or: event(new OrderPlaced($order));
      `, {
        notes: [
          [10, "`SerializesModels` بيخزن الـ model id بس في الـ queue ويعمله reload لما الـ job يشتغل.", "`SerializesModels` stores only the model id in the queue and reloads it when the job runs."],
          [21, "`ShouldQueue` بيحول الـ listener لـ job — الـ request مش بيستنى الإيميل.", "`ShouldQueue` turns the listener into a job — the request does not wait for the email."],
          [25, "retries بـ backoff متزايد لو الـ mail provider وقع.", "Retries with increasing backoff if the mail provider is down."],
        ],
      }),
      version("Laravel 11+: الـ listeners في `app/Listeners` بيتكتشفوا أوتوماتيك من الـ type-hint في `handle()` — مش محتاج `EventServiceProvider` ولا `$listen` array. استخدم `php artisan event:list` تشوف الربط.",
        "Laravel 11+: listeners in `app/Listeners` are auto-discovered from the `handle()` type-hint — no `EventServiceProvider` or `$listen` array needed. Run `php artisan event:list` to see the mapping."),
      code('php', `
        <?php
        // manual registration (e.g. closures or listeners outside app/Listeners)
        Event::listen(OrderPlaced::class, ReserveStock::class);
        Event::listen(function (OrderPlaced $event) {
            Log::info('order placed', ['id' => $event->order->id]);
        });
      `),
    ]),
    sec('after-commit', t("الـ Events والـ transactions: after commit", "Events and transactions: after commit"), [
      p("مشكلة خطيرة ومشهورة: بتعمل dispatch لـ event جوه `DB::transaction`، الـ queued listener يشتغل في worker **قبل** ما الـ transaction تعمل commit، فما يلاقيش الـ order (`ModelNotFoundException`)، أو الأسوأ: الـ transaction تعمل rollback والإيميل اتبعت لـ order مش موجود.",
        "A serious, well-known problem: you dispatch an event inside `DB::transaction`, a queued listener runs on a worker **before** the commit, and cannot find the order (`ModelNotFoundException`) — or worse, the transaction rolls back and an email was sent for an order that does not exist."),
      code('php', `
        <?php
        use Illuminate\\Contracts\\Events\\ShouldDispatchAfterCommit;
        use Illuminate\\Contracts\\Queue\\ShouldQueueAfterCommit;

        // Option 1: the event itself waits for the commit
        final class OrderPlaced implements ShouldDispatchAfterCommit { /* ... */ }

        // Option 2: the queued listener waits for the commit
        class SendOrderConfirmation implements ShouldQueueAfterCommit { /* ... */ }

        // Option 3: globally for queued jobs — config/queue.php connection option
        // 'after_commit' => true,

        DB::transaction(function () use ($cart) {
            $order = Order::create([...]);
            $order->items()->createMany($cart->lines());
            OrderPlaced::dispatch($order);   // held until COMMIT; discarded on rollback
        });
      `, {
        notes: [
          [6, "الـ event مش بيتبعت خالص غير بعد الـ commit، ولو حصل rollback بيتلغي.", "The event is not dispatched until commit, and is dropped on rollback."],
          [17, "من غير after-commit، الـ worker ممكن يلاقي الـ order مش موجود لسه.", "Without after-commit the worker may not find the order yet."],
        ],
      }),
      diagram(`
        sequenceDiagram
          participant R as Request
          participant DB as Database
          participant Q as Queue
          participant W as Worker
          R->>DB: BEGIN, INSERT order
          R->>Q: push SendOrderConfirmation (no after-commit)
          W->>Q: pop job
          W->>DB: SELECT order id 42
          DB-->>W: not found - not committed yet
          R->>DB: COMMIT
      `, t("الـ race condition من غير after-commit", "The race condition without after-commit")),
    ]),
    sec('model-events', t("الـ Model events والـ Observers", "Model events and observers"), [
      p("Eloquent بيطلق events في كل مرحلة: `retrieved`, `creating`/`created`, `updating`/`updated`, `saving`/`saved`, `deleting`/`deleted`, `restoring`/`restored`, `forceDeleting`. الـ events اللي بـ `-ing` بتحصل قبل الـ query، ولو رجعت `false` منها بتلغي العملية.",
        "Eloquent fires events at each stage: `retrieved`, `creating`/`created`, `updating`/`updated`, `saving`/`saved`, `deleting`/`deleted`, `restoring`/`restored`, `forceDeleting`. The `-ing` events fire before the query, and returning `false` from them cancels the operation."),
      code('php', `
        <?php
        // php artisan make:observer ProductObserver --model=Product
        namespace App\\Observers;

        class ProductObserver
        {
            public function creating(Product $product): void
            {
                $product->slug ??= Str::slug($product->name).'-'.Str::lower(Str::random(5));
            }

            public function updated(Product $product): void
            {
                if ($product->wasChanged('price_cents')) {
                    PriceHistory::create([
                        'product_id' => $product->id,
                        'old' => $product->getOriginal('price_cents'),
                        'new' => $product->price_cents,
                    ]);
                }
            }

            public function deleted(Product $product): void
            {
                Cache::tags(['catalog'])->flush();
            }
        }

        // app/Models/Product.php
        use Illuminate\\Database\\Eloquent\\Attributes\\ObservedBy;

        #[ObservedBy(ProductObserver::class)]
        class Product extends Model { /* ... */ }
      `, {
        notes: [
          [9, "`??=` بيحط slug بس لو مش موجود.", "`??=` sets a slug only when one is missing."],
          [14, "`wasChanged` بعد الـ save؛ `isDirty` قبل الـ save.", "`wasChanged` after save; `isDirty` before save."],
          [31, "الـ `#[ObservedBy]` attribute بيسجل الـ observer من غير provider.", "The `#[ObservedBy]` attribute registers the observer without a provider."],
        ],
      }),
      warn("الـ model events **مش** بتشتغل مع الـ mass updates/deletes: `Product::where(...)->update([...])` و `->delete()` بيعملوا query واحدة من غير ما يحملوا الـ models. لو الـ observer مهم (audit log) اعمل loop أو اكتب الـ logic صراحة.",
        "Model events do **not** fire for mass updates/deletes: `Product::where(...)->update([...])` and `->delete()` run a single query without loading models. If the observer matters (audit logs), loop over models or write the logic explicitly."),
      code('php', `
        <?php
        $product->saveQuietly();                       // no events
        Product::withoutEvents(fn () => Product::factory()->count(1000)->create());
      `),
      mistake("تحط business logic مهم جداً في observers (زي خصم المخزون أو حساب الفاتورة). ده \"magic\" مخفي: حد يقرا `OrderService` مش هيعرف إن فيه حاجات بتحصل، والـ seeding والـ imports بتشغلها غصب عنك. الـ observers للحاجات الجانبية (slug، audit، cache invalidation)؛ الـ business flow يبقى explicit في service أو action.",
        "Putting critical business logic in observers (stock deduction, invoice totals). It is hidden \"magic\": someone reading `OrderService` cannot see it happen, and seeding or imports trigger it unintentionally. Observers suit side concerns (slugs, audit, cache invalidation); keep the business flow explicit in a service or action."),
    ]),
    sec('testing', t("اختبار الـ events", "Testing events"), [
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\Event;

        it('dispatches OrderPlaced when checking out', function () {
            Event::fake([OrderPlaced::class]);          // fake only this event; others run normally

            $user = User::factory()->hasCart(3)->create();
            $this->actingAs($user)->postJson('/api/v1/checkout')->assertCreated();

            Event::assertDispatched(OrderPlaced::class, fn ($e) => $e->order->user_id === $user->id);
            Event::assertDispatchedTimes(OrderPlaced::class, 1);
        });

        it('sends the confirmation from the listener', function () {
            Notification::fake();
            $order = Order::factory()->create();

            (new SendOrderConfirmation)->handle(new OrderPlaced($order));

            Notification::assertSentTo($order->customer, OrderConfirmed::class);
        });

        it('wires the listener to the event', function () {
            Event::fake();
            Event::assertListening(OrderPlaced::class, SendOrderConfirmation::class);
        });
      `, {
        notes: [
          [5, "اعمل fake للـ events اللي بتختبرها بس، عشان الـ model events (زي الـ slug) تفضل شغالة.", "Fake only the events under test so model events (like slugs) keep working."],
          [17, "اختبار الـ listener لوحده كـ unit — أسرع وأوضح.", "Testing the listener alone as a unit — faster and clearer."],
        ],
      }),
      table(
        [t("الأداة", "Tool"), t("استخدمها لما", "Use when"), t("تجنبها لما", "Avoid when")],
        ['Event + listeners', t("أكتر من رد فعل مستقل لنفس الحدث", "Several independent reactions to one occurrence"), t("فيه خطوة واحدة لازم تحصل بترتيب معين", "One step must happen in a strict sequence")],
        ['Observer', t("side effects مرتبطة بـ lifecycle الـ model", "Side effects tied to the model lifecycle"), t("business rules أساسية", "Core business rules")],
        ['Direct call in a service', t("خطوة جوهرية من الـ use case", "An essential step of the use case"), t("الـ caller مش محتاج يعرف عنها", "The caller should not know about it")],
      ),
    ]),
  ],
  quiz: [
    { q: t("`Product::where('stock', 0)->delete()` هيشغل `deleted` observer؟", "Will `Product::where('stock', 0)->delete()` trigger the `deleted` observer?"),
      options: [t("أيوه لكل product", "Yes, for each product"), t("لأ، ده mass delete بـ query واحدة", "No, it is a single-query mass delete"), t("بس لو فيه SoftDeletes", "Only with SoftDeletes"), t("بس في الـ tests", "Only in tests")],
      answer: 1, explanation: t("الـ models مش بتتحمل، فمفيش events.", "Models are never loaded, so no events fire."), difficulty: 'intermediate' },
    { q: t("ليه `ShouldDispatchAfterCommit` مهم؟", "Why does `ShouldDispatchAfterCommit` matter?"),
      options: [t("أسرع", "It is faster"), t("بيمنع الـ listeners إنها تشتغل على data لسه ما اتعملهاش commit أو اتعملها rollback", "It prevents listeners running on uncommitted or rolled-back data"), t("بيعمل retry", "It retries"), t("بيشفر الـ event", "It encrypts the event")],
      answer: 1, explanation: t("بيتبعت بعد الـ COMMIT بس.", "It dispatches only after COMMIT."), difficulty: 'advanced' },
    { q: t("الفرق بين `isDirty` و `wasChanged`؟", "Difference between `isDirty` and `wasChanged`?"),
      options: [t("مفيش", "None"), t("`isDirty` قبل الـ save، `wasChanged` بعده", "`isDirty` before save, `wasChanged` after"), t("العكس", "The reverse"), t("`wasChanged` للـ relations بس", "`wasChanged` is for relations only")],
      answer: 1, explanation: t("في `updated` observer استخدم `wasChanged`.", "Inside an `updated` observer use `wasChanged`."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("Audit log بـ observer", "An audit log via an observer"), difficulty: 'intermediate',
      requirements: [
        t("جدول `audits` فيه user_id، auditable (morph)، event، old_values، new_values", "An `audits` table with user_id, auditable (morph), event, old_values, new_values"),
        t("observer عام يسجل `created`, `updated`, `deleted` لأي model عليه trait `Auditable`", "A generic observer logging `created`, `updated`, `deleted` for any model using an `Auditable` trait"),
        t("ما يسجلش الحقول الحساسة (password, remember_token)", "Never log sensitive fields (password, remember_token)"),
      ],
      solution: { lang: 'php', code: `<?php
trait Auditable
{
    public static function bootAuditable(): void
    {
        static::observe(AuditObserver::class);
    }

    public function audits(): MorphMany
    {
        return $this->morphMany(Audit::class, 'auditable');
    }
}

class AuditObserver
{
    private const HIDDEN = ['password', 'remember_token', 'updated_at'];

    public function created(Model $m): void { $this->log($m, 'created', [], $m->getAttributes()); }

    public function updated(Model $m): void
    {
        $new = $m->getChanges();
        $old = array_intersect_key($m->getOriginal(), $new);
        $this->log($m, 'updated', $old, $new);
    }

    public function deleted(Model $m): void { $this->log($m, 'deleted', $m->getAttributes(), []); }

    private function log(Model $m, string $event, array $old, array $new): void
    {
        $strip = fn (array $a) => Arr::except($a, self::HIDDEN);
        if ($event === 'updated' && ! $strip($new)) return;   // only hidden fields changed

        $m->audits()->create([
            'user_id' => auth()->id(),
            'event' => $event,
            'old_values' => $strip($old),
            'new_values' => $strip($new),
        ]);
    }
}` },
      explanation: t("الـ `boot<TraitName>` convention بيخلي أي model يستخدم الـ trait يتسجل أوتوماتيك. `getChanges` بعد الـ save فيها اللي اتغير بس.", "The `boot<TraitName>` convention auto-registers any model using the trait. `getChanges` after save holds only what changed."),
    },
  ],
  interview: [
    { q: t("إيه عيوب الـ events؟", "What are the downsides of events?"),
      a: t("الـ flow بيبقى implicit وصعب تتبعه، الترتيب بين الـ listeners مش مضمون للـ queued، والـ debugging أصعب. عشان كده: events للآثار الجانبية المستقلة، والخطوات الأساسية تبقى explicit. و `event:list` + أسماء واضحة بتساعد.",
        "The flow becomes implicit and harder to trace, ordering between queued listeners is not guaranteed, and debugging is harder. So: events for independent side effects, essential steps stay explicit. `event:list` and clear naming help."),
      level: 'mid', kind: 'concept' },
    { q: t("الإيميل بيوصل للعميل بـ order مش موجود في الـ DB. إيه السبب المحتمل؟", "Customers receive emails for orders missing from the DB. Likely cause?"),
      a: t("الـ event اتبعت جوه transaction عملت rollback، والـ listener queued من غير after-commit. الحل: `ShouldDispatchAfterCommit` أو `ShouldQueueAfterCommit` أو `after_commit => true` في الـ queue connection.",
        "The event was dispatched inside a transaction that rolled back, with a queued listener lacking after-commit. Fix: `ShouldDispatchAfterCommit`, `ShouldQueueAfterCommit`, or `after_commit => true` on the queue connection."),
      level: 'advanced', kind: 'debugging' },
  ],
  related: ['laravel-queues-jobs', 'laravel-notifications-mail-storage', 'laravel-architecture-patterns', 'patterns'],
  realWorld: [
    t("`OrderPlaced` بيشغل إيميل و analytics و CRM sync", "`OrderPlaced` triggering email, analytics and CRM sync"),
    t("Observer بيعمل slugs و price history", "An observer generating slugs and price history"),
    t("Audit trail للـ compliance", "An audit trail for compliance"),
  ],
};

const lessons: Lesson[] = [containerAdvanced, eventsObservers];
export default lessons;
