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

const lessons: Lesson[] = [containerAdvanced];
export default lessons;
