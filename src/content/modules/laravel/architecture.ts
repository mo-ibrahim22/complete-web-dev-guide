import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('المعمارية والـ Testing', 'Architecture & Testing');

const architecturePatterns: Lesson = {
  id: 'laravel-architecture-patterns',
  title: t("معمارية Laravel: Services و Actions و DTOs و Repositories و Modules", "Laravel Architecture: Services, Actions, DTOs, Repositories and Modules"),
  summary: t("إزاي تنقل الكود من fat controller لطبقات واضحة: Form Requests، Actions، Service layer، DTOs، repositories (إمتى تستاهل)، SOLID، و modular monolith.", "How to move code from a fat controller into clear layers: Form Requests, Actions, a service layer, DTOs, repositories (when they pay off), SOLID, and a modular monolith."),
  difficulty: 'advanced',
  minutes: 25,
  group: G,
  prerequisites: ['laravel-service-container', 'laravel-validation', 'laravel-api-resources'],
  objectives: [
    t("تتعرف على الـ fat controller وتعرف تفكه خطوة بخطوة", "Recognise a fat controller and refactor it step by step"),
    t("تكتب Action classes و DTOs بـ readonly classes", "Write Action classes and DTOs with readonly classes"),
    t("تقرر إمتى repository pattern بيفيد مع Eloquent وإمتى بيبقى overhead", "Decide when the repository pattern helps with Eloquent and when it is overhead"),
    t("تطبق SOLID و Dependency Inversion عن طريق الـ container", "Apply SOLID and dependency inversion through the container"),
    t("تنظم مشروع كبير كـ modular monolith", "Organise a large project as a modular monolith"),
  ],
  sections: [
    sec('fat-controller', t("المشكلة: الـ Fat controller", "The problem: a fat controller"), [
      p("بص، Laravel بيخليك تكتب كل حاجة في الـ controller بسهولة — وده حلو في الأول. بعد 6 شهور بتلاقي `OrderController@store` فيه 150 سطر: validation، حساب أسعار، خصومات، transaction، دفع، إيميل، و response. الكود ده صعب يتختبر، وصعب تعيد استخدامه من command أو job، وأي تعديل بيكسر حاجة تانية. ده انتهاك مباشر لـ Single Responsibility من [[se-principles]].",
        "Laravel makes it easy to write everything in the controller — and that is fine at first. Six months later `OrderController@store` has 150 lines: validation, pricing, discounts, a transaction, payment, email and the response. It is hard to test, impossible to reuse from a command or job, and every change breaks something else. It directly violates the Single Responsibility principle from [[se-principles]]."),
      code('php', `
        <?php
        // BEFORE: everything in one place
        public function store(Request $request)
        {
            $data = $request->validate([/* 20 rules */]);
            $total = 0;
            foreach ($data['items'] as $item) {
                $product = Product::findOrFail($item['product_id']);
                if ($product->stock < $item['qty']) abort(422, 'Out of stock');
                $total += $product->price * $item['qty'];
            }
            if ($data['coupon'] ?? null) { /* 25 lines of discount logic */ }
            DB::beginTransaction();
            /* create order, items, decrement stock, charge card, send mail ... */
            DB::commit();
            return response()->json($order, 201);
        }
      `),
      diagram(t(`
        flowchart LR
          R["Route"] --> FR["Form Request: validation + authorize"]
          FR --> C["Controller رفيع"]
          C --> DTO["DTO"]
          DTO --> A["Action / Service: business logic"]
          A --> M["Models / Repositories"]
          A --> EV["Events, Jobs"]
          C --> RES["API Resource: الـ response"]
      `, `
        flowchart LR
          R["Route"] --> FR["Form Request: validation + authorize"]
          FR --> C["Thin controller"]
          C --> DTO["DTO"]
          DTO --> A["Action / Service: business logic"]
          A --> M["Models / Repositories"]
          A --> EV["Events, Jobs"]
          C --> RES["API Resource: response"]
      `), t("كل طبقة ليها مسؤولية واحدة؛ الـ controller بس بيوصّل.", "Each layer has one responsibility; the controller only wires them together.")),
    ]),
    sec('layers', t("الطبقات: Form Request و DTO و Action", "The layers: Form Request, DTO and Action"), [
      p("الخطوة الأولى بتطلع الـ validation والـ authorization لـ **Form Request** (شفناه في [[laravel-validation]]). التانية بتحول البيانات المتحقق منها لـ **DTO** — object typed بدل array مجهول الشكل. التالتة بتحط الـ business logic في **Action**: class بـ method واحدة بتعمل حاجة واحدة بالاسم (`PlaceOrder`).",
        "Step one moves validation and authorization to a **Form Request** (seen in [[laravel-validation]]). Step two turns validated data into a **DTO** — a typed object instead of an array of unknown shape. Step three puts business logic into an **Action**: a class with one method that does one named thing (`PlaceOrder`)."),
      code('php', `
        <?php
        namespace App\\Data;

        final readonly class PlaceOrderData
        {
            /** @param list<OrderLineData> $lines */
            public function __construct(
                public int $userId,
                public array $lines,
                public ?string $couponCode,
                public AddressData $address,
            ) {}

            public static function fromRequest(StoreOrderRequest $request): self
            {
                return new self(
                    userId: $request->user()->id,
                    lines: array_map(OrderLineData::fromArray(...), $request->validated('items')),
                    couponCode: $request->validated('coupon'),
                    address: AddressData::fromArray($request->validated('address')),
                );
            }
        }
      `, {
        notes: [
          [4, "`readonly class` (PHP 8.2+): كل الـ properties immutable — الـ DTO ما يتغيرش بعد ما يتعمل.", "`readonly class` (PHP 8.2+): every property is immutable — the DTO cannot change after construction."],
          [14, "الـ DTO بيعرف يتبني من الـ request، بس الـ Action ما يعرفش حاجة عن HTTP — فتقدر تناديه من command أو job.", "The DTO knows how to build itself from the request, but the Action knows nothing about HTTP — so it can be called from a command or job."],
        ],
      }),
      code('php', `
        <?php
        namespace App\\Actions\\Orders;

        final class PlaceOrder
        {
            public function __construct(
                private PriceCalculator $prices,
                private PaymentGateway $payments,
            ) {}

            public function handle(PlaceOrderData $data): Order
            {
                $quote = $this->prices->quote($data->lines, $data->couponCode);

                $order = DB::transaction(function () use ($data, $quote) {
                    $order = Order::create([
                        'user_id' => $data->userId, 'total' => $quote->total, 'status' => OrderStatus::Pending,
                    ]);
                    foreach ($quote->lines as $line) {
                        $order->items()->create($line->toArray());
                        Product::whereKey($line->productId)->where('stock', '>=', $line->qty)
                            ->decrement('stock', $line->qty) ?: throw new OutOfStock($line->productId);
                    }
                    return $order;
                });

                OrderPlaced::dispatch($order);          // mail, analytics, ... via listeners
                return $order;
            }
        }

        // AFTER: the controller is wiring only
        public function store(StoreOrderRequest $request, PlaceOrder $placeOrder): OrderResource
        {
            $order = $placeOrder->handle(PlaceOrderData::fromRequest($request));
            return new OrderResource($order->load('items'));
        }
      `, {
        notes: [
          [6, "الـ dependencies بتيجي من الـ container بـ constructor injection.", "Dependencies come from the container via constructor injection."],
          [21, "conditional decrement: الـ UPDATE بيفشل لو المخزون مش كفاية — ده بيمنع الـ overselling حتى مع requests متوازية.", "A conditional decrement: the UPDATE affects no row if stock is insufficient — preventing overselling even under concurrent requests."],
          [27, "الـ side effects (إيميل، analytics) برا الـ Action عن طريق event — شوف [[laravel-events-observers]].", "Side effects (email, analytics) leave the Action through an event — see [[laravel-events-observers]]."],
        ],
      }),
      table(
        [t("الأداة", "Tool"), t("مسؤوليتها", "Responsibility"), t("ما تعملهاش", "Must not")],
        ['Form Request', t("validation + authorize", "Validation + authorize"), t("business logic", "Business logic")],
        ['Controller', t("يوصّل request → action → resource", "Wire request → action → resource"), t("حسابات أو queries معقدة", "Calculations or complex queries")],
        ['DTO', t("بيانات typed بين الطبقات", "Typed data between layers"), t("logic أو DB access", "Logic or DB access")],
        ['Action', t("use case واحد", "One use case"), t("يعرف `Request` أو يرجع JSON", "Know `Request` or return JSON")],
        ['Service', t("مجموعة عمليات مترابطة على نفس الـ domain", "A group of related operations on one domain"), t("يبقى god class بـ 40 method", "Become a 40-method god class")],
        ['API Resource', t("شكل الـ response", "Response shape"), t("queries (N+1)", "Queries (N+1)")],
      ),
      tip("Action ولا Service؟ Action = فعل واحد (`PlaceOrder`, `RefundOrder`) وسهل يتلاقى بالاسم. Service = مجموعة عمليات حوالين مفهوم (`PriceCalculator`, `CartService`). مشاريع كتير بتستخدم الاتنين: Actions للـ use cases و Services للـ logic المشترك.",
        "Action or Service? An Action is one verb (`PlaceOrder`, `RefundOrder`) and easy to find by name. A Service groups operations around a concept (`PriceCalculator`, `CartService`). Many projects use both: Actions for use cases, Services for shared logic."),
    ]),
    sec('repository', t("الـ Repository pattern: إمتى يستاهل؟", "The repository pattern: when is it worth it?"), [
      p("الـ Repository بيخبي الـ data access ورا interface. في Laravel ده موضوع خلافي: Eloquent نفسه Active Record وفيه query builder قوي، فـ repository بيعمل `find` و `all` بس هو طبقة زيادة من غير فايدة. بيستاهل لما: (1) عندك queries معقدة بتتكرر وعايز اسم ليها، (2) الـ data ممكن تيجي من مصدر تاني (API خارجي، Elasticsearch)، (3) عايز تختبر الـ domain logic من غير DB.",
        "A repository hides data access behind an interface. In Laravel this is debated: Eloquent is Active Record with a powerful query builder, so a repository that only wraps `find` and `all` is a useless extra layer. It pays off when: (1) complex queries repeat and deserve a name, (2) data may come from another source (an external API, Elasticsearch), (3) you want to test domain logic without a DB."),
      code('php', `
        <?php
        interface ProductCatalog
        {
            /** @return LengthAwarePaginator<Product> */
            public function search(ProductFilters $filters, int $perPage = 20): LengthAwarePaginator;
            public function bestSellers(int $limit): Collection;
        }

        final class EloquentProductCatalog implements ProductCatalog
        {
            public function search(ProductFilters $f, int $perPage = 20): LengthAwarePaginator
            {
                return Product::query()
                    ->with('category:id,name')
                    ->when($f->categoryId, fn ($q, $id) => $q->where('category_id', $id))
                    ->when($f->maxPrice, fn ($q, $max) => $q->where('price', '<=', $max))
                    ->when($f->term, fn ($q, $term) => $q->whereFullText(['name', 'description'], $term))
                    ->orderBy($f->sort, $f->direction)
                    ->paginate($perPage);
            }

            public function bestSellers(int $limit): Collection
            {
                return Cache::remember("catalog:best:{$limit}", 600, fn () => Product::withSum('orderItems as sold', 'qty')
                    ->orderByDesc('sold')->limit($limit)->get());
            }
        }

        // AppServiceProvider::register — swap later for ElasticProductCatalog with zero controller changes
        $this->app->bind(ProductCatalog::class, EloquentProductCatalog::class);
      `, {
        notes: [
          [3, "الـ interface بيتكلم بلغة الـ domain (`bestSellers`) مش بلغة الـ DB.", "The interface speaks the domain's language (`bestSellers`), not the DB's."],
          [30, "ده Dependency Inversion: الكود العالي بيعتمد على abstraction.", "This is dependency inversion: high-level code depends on an abstraction."],
        ],
      }),
      mistake("تعمل `UserRepository` بـ `find`, `create`, `update`, `delete` بتنادي Eloquent بالظبط، وتعمل نفس الحاجة لكل model. كده ضاعفت الكود من غير أي abstraction حقيقي، وغالباً لسه بترجع Eloquent models فالـ abstraction بيسرّب أصلاً.",
        "Creating a `UserRepository` with `find`, `create`, `update`, `delete` that mirror Eloquent exactly, for every model. You doubled the code with no real abstraction, and since it still returns Eloquent models the abstraction leaks anyway."),
      p("بديل أخف: **query scopes** و **custom Eloquent builders** بيدوا أسماء للـ queries من غير طبقة جديدة.",
        "A lighter alternative: **query scopes** and **custom Eloquent builders** name your queries without a new layer."),
      code('php', `
        <?php
        #[UseEloquentBuilder(ProductBuilder::class)]     // Laravel 12.x attribute
        class Product extends Model {}

        final class ProductBuilder extends Builder
        {
            public function available(): self { return $this->where('stock', '>', 0)->where('is_active', true); }
            public function inCategory(int $id): self { return $this->where('category_id', $id); }
        }

        Product::query()->available()->inCategory(3)->paginate();
      `),
      version("الـ `#[UseEloquentBuilder]` attribute في Laravel 12؛ في النسخ الأقدم اعمل override لـ `newEloquentBuilder()` في الـ model.", "The `#[UseEloquentBuilder]` attribute is Laravel 12; in older versions override `newEloquentBuilder()` on the model."),
    ]),
    sec('solid', t("SOLID في Laravel", "SOLID in Laravel"), [
      table(
        [t("المبدأ", "Principle"), t("في Laravel", "In Laravel")],
        ['S — Single Responsibility', t("Form Request للـ validation، Action لـ use case واحد، Resource للـ output", "Form Request for validation, an Action per use case, a Resource for output")],
        ['O — Open/Closed', t("payment providers جديدة = class جديد بيطبق `PaymentGateway`، من غير `if ($provider === ...)`", "New payment providers = a new class implementing `PaymentGateway`, no `if ($provider === ...)`")],
        ['L — Liskov', t("أي implementation للـ interface يتصرف زي الـ contract (نفس الـ exceptions والـ return types)", "Any implementation honours the contract (same exceptions and return types)")],
        ['I — Interface Segregation', t("`ChargesPayments` و `RefundsPayments` بدل interface عملاق", "`ChargesPayments` and `RefundsPayments` instead of one giant interface")],
        ['D — Dependency Inversion', t("type-hint interfaces والـ container بيربطها في الـ provider", "Type-hint interfaces; the container binds them in a provider")],
      ),
      code('php', `
        <?php
        // Open/Closed with tagged strategies: adding a provider never edits existing code
        $this->app->tag([PaymobGateway::class, StripeGateway::class, FawryGateway::class], 'payment.gateways');

        $this->app->bind(PaymentGatewayResolver::class, fn ($app) =>
            new PaymentGatewayResolver($app->tagged('payment.gateways')));

        final class PaymentGatewayResolver
        {
            public function __construct(private iterable $gateways) {}

            public function for(string $method): PaymentGateway
            {
                foreach ($this->gateways as $g) {
                    if ($g->supports($method)) return $g;
                }
                throw new UnsupportedPaymentMethod($method);
            }
        }
      `),
    ]),
    sec('modular', t("Clean architecture والـ Modular monolith", "Clean architecture and the modular monolith"), [
      p("لما المشروع يكبر (10+ developers، domains كتير)، الـ structure الافتراضي (`app/Models`، `app/Http/Controllers`) بيبقى درج فيه كل حاجة. الحل الشائع: **modular monolith** — تقسم حسب الـ domain مش حسب النوع التقني. كل module فيه models و actions و routes بتوعه، والـ modules بتكلم بعض عن طريق contracts أو events بس.",
        "As a project grows (10+ developers, many domains), the default structure (`app/Models`, `app/Http/Controllers`) becomes a junk drawer. A common solution is a **modular monolith**: split by domain rather than technical type. Each module owns its models, actions and routes, and modules talk only through contracts or events."),
      code('text', `
        app/
        ├── Modules/
        │   ├── Catalog/
        │   │   ├── Actions/        UpdatePrice.php
        │   │   ├── Contracts/      ProductCatalog.php      <- public API of the module
        │   │   ├── Data/           ProductFilters.php
        │   │   ├── Http/           Controllers/, Requests/, Resources/
        │   │   ├── Models/         Product.php, Category.php
        │   │   ├── Events/         PriceChanged.php
        │   │   ├── routes.php
        │   │   └── CatalogServiceProvider.php
        │   ├── Ordering/
        │   └── Billing/
        └── Shared/                 Money.php, Enums/, Support/
      `),
      ul(
        ["كل module ليه ServiceProvider بيسجل الـ routes والـ bindings والـ listeners بتوعه.", "Each module has a ServiceProvider registering its routes, bindings and listeners."],
        ["`Ordering` ما يعملش `Product::where(...)` — بيستخدم `ProductCatalog` contract. كده تقدر بعدين تفصل الـ Catalog لـ service لوحده لو احتجت.", "`Ordering` never calls `Product::where(...)` — it uses the `ProductCatalog` contract, so Catalog can later become its own service if needed."],
        ["اكتب architecture tests (Pest `arch()`) تمنع الـ imports الممنوعة بين الـ modules.", "Write architecture tests (Pest `arch()`) that forbid illegal imports between modules."],
      ),
      code('php', `
        <?php
        // tests/Arch/ModulesTest.php (Pest)
        arch('ordering does not touch catalog models')
            ->expect('App\\Modules\\Ordering')
            ->not->toUse('App\\Modules\\Catalog\\Models');

        arch('actions are final and have handle()')
            ->expect('App\\Modules\\*\\Actions')
            ->toBeFinal()
            ->toHaveMethod('handle');

        arch()->preset()->laravel();
      `),
      info("Clean/Hexagonal architecture الكاملة (domain مستقل تماماً عن Eloquent) ممكنة في Laravel بس مكلفة: بتحارب الـ framework. ابدأ بـ Actions + DTOs + contracts بين الـ modules، وزود العزل في الـ domains المعقدة بس (billing مثلاً). المفاهيم النظرية في [[backend-arch]].",
        "Full Clean/Hexagonal architecture (a domain completely independent of Eloquent) is possible in Laravel but costly: you fight the framework. Start with Actions + DTOs + contracts between modules, and add isolation only in complex domains (billing, say). The theory is in [[backend-arch]]."),
      best("المعمارية لازم تتناسب مع حجم المشروع. CRUD admin panel صغير؟ controllers + Form Requests + Resources كفاية. Domain فيه قواعد business معقدة وفريق كبير؟ Actions و DTOs و modules.",
        "Architecture must match project size. A small CRUD admin panel? Controllers + Form Requests + Resources are enough. A domain with complex business rules and a large team? Actions, DTOs and modules."),
    ]),
  ],
  quiz: [
    { q: t("إيه أهم ميزة لإن الـ Action ما يستقبلش `Request`؟", "What is the main benefit of an Action not receiving a `Request`?"),
      options: [t("أسرع", "Faster"), t("تقدر تناديه من command أو job أو test من غير HTTP", "It can be called from a command, job or test without HTTP"), t("أقل كود", "Less code"), t("Laravel بيطلب كده", "Laravel requires it")],
      answer: 1, explanation: t("الـ use case مستقل عن طريقة الدخول.", "The use case is independent of its entry point."), difficulty: 'intermediate' },
    { q: t("إمتى Repository فوق Eloquent بيبقى overhead غالباً؟", "When is a repository over Eloquent usually overhead?"),
      options: [t("لما بيلف `find/create/update` بس", "When it only wraps `find/create/update`"), t("لما الـ data جاية من Elasticsearch", "When data comes from Elasticsearch"), t("لما فيه queries معقدة متكررة", "When complex queries repeat"), t("لما عايز تختبر من غير DB", "When testing without a DB")],
      answer: 0, explanation: t("الـ generic CRUD repository بيكرر Eloquent من غير abstraction حقيقي.", "A generic CRUD repository duplicates Eloquent without a real abstraction."), difficulty: 'intermediate' },
    { q: t("إضافة payment provider جديد من غير ما تعدل كود موجود ده تطبيق لـ؟", "Adding a payment provider without editing existing code applies which principle?"),
      options: ['Single Responsibility', 'Open/Closed', 'Liskov', 'Interface Segregation'],
      answer: 1, explanation: t("open for extension, closed for modification.", "Open for extension, closed for modification."), difficulty: 'beginner' },
    { q: t("في modular monolith، الـ Ordering module محتاج سعر منتج. الطريقة الصح؟", "In a modular monolith, Ordering needs a product price. The right way?"),
      options: [t("`Product::find()` مباشرة", "`Product::find()` directly"), t("عن طريق contract بيعرضه الـ Catalog module", "Through a contract exposed by the Catalog module"), t("raw SQL", "Raw SQL"), t("نسخ جدول المنتجات", "Copy the products table")],
      answer: 1, explanation: t("الـ contract هو الـ public API للـ module ويحافظ على الحدود.", "The contract is the module's public API and keeps boundaries intact."), difficulty: 'advanced' },
  ],
  exercises: [
    {
      title: t("Refactor لـ fat controller", "Refactor a fat controller"), difficulty: 'advanced',
      requirements: [
        t("`RefundController@store` فيه validation و check إن الأوردر مدفوع و call للـ gateway و update للـ status و إيميل", "`RefundController@store` holds validation, a paid-order check, a gateway call, a status update and an email"),
        t("قسّمه: `RefundOrderRequest`، `RefundData` DTO، `RefundOrder` action، event `OrderRefunded`", "Split it: `RefundOrderRequest`, a `RefundData` DTO, a `RefundOrder` action, an `OrderRefunded` event"),
        t("الـ action يرمي domain exception لو الأوردر مش قابل للـ refund", "The action throws a domain exception if the order is not refundable"),
        t("اكتب test للـ action بـ fake gateway", "Write a test for the action with a fake gateway"),
      ],
      solution: { lang: 'php', code: `<?php
final readonly class RefundData
{
    public function __construct(public int $orderId, public int $amountCents, public string $reason) {}

    public static function fromRequest(RefundOrderRequest $r): self
    {
        return new self($r->route('order')->id, (int) $r->validated('amount_cents'), $r->validated('reason'));
    }
}

final class RefundOrder
{
    public function __construct(private PaymentGateway $gateway) {}

    public function handle(RefundData $data): Order
    {
        $order = Order::lockForUpdate()->findOrFail($data->orderId);

        if ($order->status !== OrderStatus::Paid || $data->amountCents > $order->total_cents) {
            throw new OrderNotRefundable($order);
        }

        $refund = $this->gateway->refund($order->payment_id, $data->amountCents, idempotencyKey: "refund-{$order->id}");

        $order->update(['status' => OrderStatus::Refunded, 'refund_id' => $refund->id]);
        OrderRefunded::dispatch($order, $data->reason);

        return $order;
    }
}

// controller
public function store(RefundOrderRequest $request, Order $order, RefundOrder $refund): OrderResource
{
    return new OrderResource($refund->handle(RefundData::fromRequest($request)));
}

// test
it('refunds a paid order', function () {
    Event::fake([OrderRefunded::class]);
    $this->app->instance(PaymentGateway::class, $gateway = new FakePaymentGateway());
    $order = Order::factory()->paid()->create(['total_cents' => 5000]);

    app(RefundOrder::class)->handle(new RefundData($order->id, 5000, 'damaged'));

    expect($order->fresh()->status)->toBe(OrderStatus::Refunded)
        ->and($gateway->refunds)->toHaveCount(1);
    Event::assertDispatched(OrderRefunded::class);
});` },
      explanation: t("الـ Form Request بيعمل الـ authorize والـ validation، الـ DTO بيفصل HTTP عن الـ domain، الـ Action فيه القاعدة والـ side effect الأساسي، والإيميل اتنقل لـ listener على `OrderRefunded`. الـ test بيبدل الـ gateway بـ fake من الـ container.", "The Form Request handles authorize and validation, the DTO separates HTTP from the domain, the Action holds the rule and the core side effect, and the email moves to a listener on `OrderRefunded`. The test swaps the gateway for a fake via the container."),
    },
  ],
  interview: [
    { q: t("بتنظم business logic في Laravel إزاي؟", "How do you organise business logic in Laravel?"),
      a: t("controllers رفيعة؛ validation و authorization في Form Requests؛ الـ use cases في Actions (أو services للـ logic المشترك) بتستقبل DTOs؛ الـ side effects عن طريق events و queued listeners؛ الـ output بـ API Resources. الـ dependencies interfaces مربوطة في الـ container. بزود repositories أو modules بس لما الحجم أو التعقيد يبرر.",
        "Thin controllers; validation and authorization in Form Requests; use cases in Actions (or services for shared logic) receiving DTOs; side effects via events and queued listeners; output via API Resources. Dependencies are interfaces bound in the container. I add repositories or modules only when size or complexity justifies it."),
      level: 'mid', kind: 'concept' },
    { q: t("رأيك في الـ Repository pattern مع Eloquent؟", "Your opinion on the repository pattern with Eloquent?"),
      a: t("الـ generic CRUD repository غالباً بيضيف كود من غير قيمة لأن Eloquent نفسه abstraction ولأن الـ repository غالباً بيرجع models فبيسرّب. بستخدمه لما الـ data source ممكن يتغير، أو لما فيه queries domain معقدة محتاجة اسم و caching، أو لما عايز أختبر domain من غير DB. غير كده: scopes و custom builders.",
        "A generic CRUD repository usually adds code without value, because Eloquent is already an abstraction and the repository typically returns models, so it leaks. I use one when the data source may change, when complex domain queries need a name and caching, or when I want to test the domain without a DB. Otherwise: scopes and custom builders."),
      level: 'advanced', kind: 'concept', followUps: [t("إزاي تمنع الـ modules تعتمد على بعض بشكل غلط؟", "How do you stop modules depending on each other incorrectly?")] },
    { q: t("إيه الفرق بين Action و Job؟", "What is the difference between an Action and a Job?"),
      a: t("الـ Action use case متزامن بيتنادى مباشرة ويرجع نتيجة. الـ Job وحدة شغل serializable بتتحط في queue. ممكن Job يكون غلاف رفيع بينادي Action، فالـ logic واحد سواء اتنفذ sync أو async.",
        "An Action is a synchronous use case called directly that returns a result. A Job is a serializable unit of work placed on a queue. A Job can be a thin wrapper calling an Action, so the logic is the same whether executed sync or async."),
      level: 'mid', kind: 'concept' },
  ],
  related: ['laravel-service-container', 'laravel-container-advanced', 'laravel-testing', 'backend-arch', 'patterns', 'se-principles'],
  realWorld: [
    t("متجر فيه `PlaceOrder` بيتنادى من الـ API ومن admin panel ومن import command", "A store where `PlaceOrder` is called from the API, the admin panel and an import command"),
    t("تبديل بوابة الدفع من غير ما تلمس الـ controllers", "Swapping payment gateway without touching controllers"),
    t("SaaS كبير مقسم لـ modules: Billing و Catalog و Ordering", "A large SaaS split into Billing, Catalog and Ordering modules"),
  ],
};

const lessons: Lesson[] = [architecturePatterns];
export default lessons;
