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
      answer: 1, explanation: t("مفتوح للإضافة ومقفول للتعديل (open for extension, closed for modification).", "Open for extension, closed for modification."), difficulty: 'beginner' },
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

const testing: Lesson = {
  id: 'laravel-testing',
  title: t("الـ Testing في Laravel: Pest و PHPUnit و Factories و Mocking", "Testing in Laravel: Pest, PHPUnit, Factories and Mocking"),
  summary: t("تكتب unit و feature tests بـ Pest أو PHPUnit، تجهز البيانات بـ factories، تعزل الـ DB بـ `RefreshDatabase`، وتستخدم الـ fakes والـ mocks عشان tests سريعة ومضمونة.", "Write unit and feature tests with Pest or PHPUnit, prepare data with factories, isolate the DB with `RefreshDatabase`, and use fakes and mocks for fast, reliable tests."),
  difficulty: 'intermediate',
  minutes: 25,
  group: G,
  prerequisites: ['laravel-migrations-seeders', 'laravel-api-resources', 'laravel-architecture-patterns'],
  objectives: [
    t("تفرق بين unit و feature tests في Laravel وتعرف تكتب كل نوع", "Distinguish unit from feature tests in Laravel and write both"),
    t("تكتب Pest tests بـ `expect` و datasets و hooks", "Write Pest tests with `expect`, datasets and hooks"),
    t("تستخدم factories بـ states و relationships و sequences", "Use factories with states, relationships and sequences"),
    t("تختبر APIs: status، JSON structure، auth، validation errors، DB state", "Test APIs: status, JSON structure, auth, validation errors and DB state"),
    t("تعزل الـ side effects بـ fakes (`Queue`, `Event`, `Http`) و mocks", "Isolate side effects with fakes (`Queue`, `Event`, `Http`) and mocks"),
  ],
  sections: [
    sec('setup', t("الـ Setup: Pest ولا PHPUnit؟", "Setup: Pest or PHPUnit?"), [
      p("Laravel بييجي جاهز للـ testing: فولدر `tests/Unit` و `tests/Feature`، ملف `phpunit.xml` بيظبط environment للـ tests، و `php artisan test`. الـ installer بيسألك Pest ولا PHPUnit. **Pest** مبني فوق PHPUnit بـ syntax أقصر (`it()`, `expect()`)، والاتنين بيستخدموا نفس الـ Laravel helpers. هنكتب بـ Pest ونوري المقابل بـ PHPUnit. (مفاهيم الـ testing العامة في [[testing]].)",
        "Laravel ships ready for testing: `tests/Unit` and `tests/Feature`, a `phpunit.xml` configuring the test environment, and `php artisan test`. The installer asks Pest or PHPUnit. **Pest** is built on PHPUnit with shorter syntax (`it()`, `expect()`), and both use the same Laravel helpers. We will write Pest and show the PHPUnit equivalent. (General testing concepts are in [[testing]].)"),
      code('xml', `
        <!-- phpunit.xml (excerpt) -->
        <php>
            <env name="APP_ENV" value="testing"/>
            <env name="DB_CONNECTION" value="sqlite"/>
            <env name="DB_DATABASE" value=":memory:"/>
            <env name="CACHE_STORE" value="array"/>
            <env name="QUEUE_CONNECTION" value="sync"/>
            <env name="MAIL_MAILER" value="array"/>
            <env name="BCRYPT_ROUNDS" value="4"/>
        </php>
      `, {
        notes: [
          [4, "SQLite in-memory سريع جداً. لو بتستخدم features خاصة بـ MySQL/Postgres (JSON operators، full-text) اختبر على نفس الـ DB engine بتاع الـ production.", "In-memory SQLite is very fast. If you use MySQL/Postgres-specific features (JSON operators, full-text), test on the production DB engine."],
          [9, "تقليل الـ bcrypt rounds بيسرّع الـ tests اللي بتعمل users كتير.", "Lowering bcrypt rounds speeds up tests that create many users."],
        ],
      }),
      code('bash', `
        php artisan test                       # all tests, pretty output
        php artisan test --filter=OrderTest    # one file / test
        php artisan test --parallel            # split across CPU cores
        php artisan test --coverage --min=80   # fails below 80% (needs Xdebug or PCOV)
        php artisan make:test PlaceOrderTest --pest
        php artisan make:test PriceCalculatorTest --unit --pest
      `),
      table(
        [t("النوع", "Type"), t("بيختبر", "Tests"), t("سرعة", "Speed"), t("مثال", "Example")],
        ['Unit', t("class واحد معزول، من غير framework/DB", "One isolated class, no framework/DB"), t("ملي ثواني", "Milliseconds"), '`PriceCalculator`'],
        ['Feature', t("HTTP request كامل: routing → middleware → DB → response", "A full HTTP request: routing → middleware → DB → response"), t("أبطأ شوية", "Slower"), '`POST /api/orders`'],
        ['Database', t("queries و scopes و relationships على DB حقيقية", "Queries, scopes and relationships on a real DB"), t("متوسط", "Medium"), '`Product::available()`'],
        ['Browser / E2E', t("UI حقيقي (Dusk أو Playwright)", "A real UI (Dusk or Playwright)"), t("بطيء", "Slow"), t("سيناريو checkout", "Checkout scenario")],
      ),
    ]),
    sec('factories', t("الـ Factories: بيانات واقعية بسطر واحد", "Factories: realistic data in one line"), [
      p("الـ factory بيعرف شكل model \"عادي\" بـ Faker، والـ **states** بتعرف variations (`paid`, `admin`). الـ relationships بتتعمل بـ `has` و `for`. (الـ factories اتعرفت في [[laravel-migrations-seeders]].)",
        "A factory defines a \"normal\" model with Faker, and **states** define variations (`paid`, `admin`). Relationships are built with `has` and `for`. (Factories were introduced in [[laravel-migrations-seeders]].)"),
      code('php', `
        <?php
        class OrderFactory extends Factory
        {
            public function definition(): array
            {
                return [
                    'user_id' => User::factory(),
                    'number'  => fake()->unique()->numerify('ORD-######'),
                    'status'  => OrderStatus::Pending,
                    'total_cents' => fake()->numberBetween(1000, 50000),
                ];
            }

            public function paid(): static
            {
                return $this->state(fn () => ['status' => OrderStatus::Paid, 'paid_at' => now()]);
            }
        }

        // usage
        $order  = Order::factory()->paid()->create();
        $orders = Order::factory()->count(3)->for($user)->has(OrderItem::factory()->count(2), 'items')->create();
        $mixed  = Order::factory()->count(4)->sequence(['status' => OrderStatus::Paid], ['status' => OrderStatus::Pending])->create();
        $draft  = Order::factory()->make();       // not saved
      `, {
        notes: [
          [7, "`User::factory()` كقيمة: بيعمل user جديد بس لو ما ادتش `user_id`.", "`User::factory()` as a value: creates a user only when no `user_id` is given."],
          [23, "`for` = belongsTo، `has` = hasMany.", "`for` = belongsTo, `has` = hasMany."],
          [24, "`sequence` بيبدّل القيم بين الـ records.", "`sequence` alternates values between records."],
        ],
      }),
    ]),
    sec('feature', t("Feature tests للـ API", "Feature tests for an API"), [
      p("الـ feature test بيبعت request حقيقي للـ app (من غير server) ويتأكد من كل حاجة: الـ status، الـ JSON، والـ DB. `RefreshDatabase` بيعمل migrate مرة واحدة ويلف كل test في transaction بيترجع — فكل test بيبدأ نضيف.",
        "A feature test sends a real request into the app (without a server) and checks everything: status, JSON and DB. `RefreshDatabase` migrates once and wraps each test in a rolled-back transaction, so every test starts clean."),
      code('php', `
        <?php
        // tests/Pest.php
        pest()->extend(Tests\\TestCase::class)->use(Illuminate\\Foundation\\Testing\\RefreshDatabase::class)->in('Feature');

        // tests/Feature/PlaceOrderTest.php
        use Laravel\\Sanctum\\Sanctum;

        beforeEach(function () {
            $this->user = User::factory()->create();
            $this->product = Product::factory()->create(['price_cents' => 2500, 'stock' => 10]);
        });

        it('places an order', function () {
            Sanctum::actingAs($this->user);

            $this->postJson('/api/orders', ['items' => [['product_id' => $this->product->id, 'qty' => 2]]])
                ->assertCreated()
                ->assertJsonPath('data.total_cents', 5000)
                ->assertJsonStructure(['data' => ['id', 'number', 'status', 'items' => [['product_id', 'qty']]]]);

            $this->assertDatabaseHas('orders', ['user_id' => $this->user->id, 'total_cents' => 5000]);
            expect($this->product->fresh()->stock)->toBe(8);
        });

        it('requires authentication', function () {
            $this->postJson('/api/orders', [])->assertUnauthorized();
        });

        it('validates the payload', function (array $payload, string $field) {
            Sanctum::actingAs($this->user);
            $this->postJson('/api/orders', $payload)->assertUnprocessable()->assertJsonValidationErrors($field);
        })->with([
            'no items'      => [[], 'items'],
            'zero qty'      => [['items' => [['product_id' => 1, 'qty' => 0]]], 'items.0.qty'],
            'missing product' => [['items' => [['product_id' => 999, 'qty' => 1]]], 'items.0.product_id'],
        ]);

        it('forbids viewing another user order', function () {
            $other = Order::factory()->create();
            Sanctum::actingAs($this->user);
            $this->getJson("/api/orders/{$other->id}")->assertForbidden();
        });
      `, {
        notes: [
          [3, "بيطبق الـ TestCase و RefreshDatabase على كل الـ Feature tests مرة واحدة.", "Applies TestCase and RefreshDatabase to all Feature tests at once."],
          [14, "`Sanctum::actingAs` بيعمل authenticate من غير token حقيقي. للـ session auth استخدم `$this->actingAs($user)`.", "`Sanctum::actingAs` authenticates without a real token. For session auth use `$this->actingAs($user)`."],
          [29, "dataset: نفس الـ test بيتنفذ 3 مرات بمدخلات مختلفة.", "A dataset: the same test runs 3 times with different input."],
          [38, "اختبار الـ authorization (403) مهم زي الـ happy path بالظبط — شوف [[laravel-authorization]].", "Testing authorization (403) is as important as the happy path — see [[laravel-authorization]]."],
        ],
      }),
      code('php', `
        <?php
        // the same test in PHPUnit style
        class PlaceOrderTest extends TestCase
        {
            use RefreshDatabase;

            public function test_it_places_an_order(): void
            {
                $user = User::factory()->create();
                $product = Product::factory()->create(['price_cents' => 2500, 'stock' => 10]);

                $this->actingAs($user, 'sanctum')
                    ->postJson('/api/orders', ['items' => [['product_id' => $product->id, 'qty' => 2]]])
                    ->assertCreated();

                $this->assertSame(8, $product->fresh()->stock);
            }
        }
      `),
      tip("أهم الـ assertions: `assertOk/Created/NoContent/Unauthorized/Forbidden/NotFound/Unprocessable`، `assertJsonPath`، `assertJsonCount`، `assertJsonMissingPath`، `assertDatabaseHas/Missing/Count`، `assertSoftDeleted`، `assertModelMissing`.",
        "Key assertions: `assertOk/Created/NoContent/Unauthorized/Forbidden/NotFound/Unprocessable`, `assertJsonPath`, `assertJsonCount`, `assertJsonMissingPath`, `assertDatabaseHas/Missing/Count`, `assertSoftDeleted`, `assertModelMissing`."),
    ]),
    sec('fakes-mocks', t("الـ Fakes والـ Mocks", "Fakes and mocks"), [
      p("الـ test لازم يبقى deterministic: ما يبعتش إيميلات، ما يكلمش APIs، وما يستناش queues. Laravel بيدي **fakes** جاهزة للـ facades، وللـ classes بتاعتك تستخدم **mocks** (Mockery) أو fake class تكتبه وتربطه في الـ container.",
        "Tests must be deterministic: no real emails, no API calls, no waiting on queues. Laravel provides ready **fakes** for facades; for your own classes use **mocks** (Mockery) or a fake class bound in the container."),
      code('php', `
        <?php
        it('dispatches side effects after placing an order', function () {
            Queue::fake();
            Event::fake([OrderPlaced::class]);     // fake only this event; model events still fire
            Http::fake(['payments.test/*' => Http::response(['id' => 'ch_1', 'status' => 'succeeded'])]);

            Sanctum::actingAs($user = User::factory()->create());
            $this->postJson('/api/orders', validOrderPayload())->assertCreated();

            Event::assertDispatched(OrderPlaced::class, fn ($e) => $e->order->user_id === $user->id);
            Queue::assertPushed(GenerateInvoicePdf::class);
            Http::assertSentCount(1);
        });

        it('handles a declined card', function () {
            $this->mock(PaymentGateway::class, function ($mock) {
                $mock->shouldReceive('charge')->once()->andThrow(new CardDeclined('insufficient_funds'));
            });

            Sanctum::actingAs(User::factory()->create());
            $this->postJson('/api/orders', validOrderPayload())
                ->assertStatus(402)
                ->assertJsonPath('message', 'Your card was declined.');

            $this->assertDatabaseCount('orders', 0);
        });

        it('expires unpaid orders after 30 minutes', function () {
            $order = Order::factory()->create(['status' => OrderStatus::Pending]);
            $this->travel(31)->minutes();
            $this->artisan('orders:expire')->assertSuccessful();
            expect($order->fresh()->status)->toBe(OrderStatus::Expired);
        });
      `, {
        notes: [
          [4, "`Event::fake()` من غير list بيوقف كل الـ events — بما فيها model events اللي ممكن الـ logic بتاعك محتاجها.", "`Event::fake()` with no list stops all events — including model events your logic may rely on."],
          [15, "`$this->mock` بيعمل Mockery mock ويربطه في الـ container؛ أي حد يطلب `PaymentGateway` هياخده.", "`$this->mock` creates a Mockery mock and binds it in the container; anyone resolving `PaymentGateway` gets it."],
          [24, "الـ transaction اترجع: مفيش أوردر نص مكتمل.", "The transaction rolled back: no half-created order."],
          [29, "`travel` بيحرك الوقت (Carbon) من غير sleep.", "`travel` moves time (Carbon) without sleeping."],
        ],
      }),
      table(
        [t("الـ Fake", "Fake"), t("بيمنع", "Prevents"), t("Assertion مثال", "Example assertion")],
        ['`Queue::fake()`', t("تنفيذ الـ jobs", "Running jobs"), '`Queue::assertPushed(Job::class)`'],
        ['`Bus::fake()`', t("jobs و chains و batches", "Jobs, chains, batches"), '`Bus::assertChained([...])`'],
        ['`Event::fake()`', t("الـ listeners", "Listeners"), '`Event::assertDispatched(E::class)`'],
        ['`Mail::fake()`', t("الإيميلات", "Emails"), '`Mail::assertQueued(M::class)`'],
        ['`Notification::fake()`', t("الـ notifications", "Notifications"), '`Notification::assertSentTo($u, N::class)`'],
        ['`Http::fake()`', t("الـ HTTP calls", "HTTP calls"), '`Http::assertSent(fn ($r) => ...)`'],
        ['`Storage::fake()`', t("الكتابة على disk حقيقي", "Writing to a real disk"), '`Storage::disk()->assertExists($p)`'],
      ),
      mistake("تعمل mock لكل حاجة لحد ما الـ test يختبر الـ mocks نفسها. اعمل mock للحدود الخارجية بس (payment، HTTP، الوقت) وخلي الـ DB والـ logic بتاعك حقيقيين.",
        "Mocking everything until the test only tests the mocks. Mock external boundaries only (payments, HTTP, time) and keep your DB and logic real."),
    ]),
    sec('unit', t("Unit tests للـ domain logic", "Unit tests for domain logic"), [
      p("الـ logic النقي (حساب أسعار، قواعد خصم، state machine) يتختبر unit من غير DB — بيبقى سريع جداً وبيغطي الـ edge cases كلها. ده سبب تاني لفصل الـ logic في classes (زي ما عملنا في [[laravel-architecture-patterns]]).",
        "Pure logic (pricing, discount rules, a state machine) is unit tested without a DB — very fast and covering every edge case. Another reason to extract logic into classes (as in [[laravel-architecture-patterns]])."),
      code('php', `
        <?php
        // tests/Unit/DiscountTest.php — no Laravel boot, no DB
        it('applies a percentage coupon capped at the maximum', function (int $subtotal, int $expected) {
            $coupon = new PercentageCoupon(percent: 20, maxDiscountCents: 3000);
            expect($coupon->discountFor($subtotal))->toBe($expected);
        })->with([
            'small cart' => [10000, 2000],
            'capped'     => [50000, 3000],
            'zero'       => [0, 0],
        ]);

        it('rejects invalid percentages', function () {
            new PercentageCoupon(percent: 120, maxDiscountCents: 0);
        })->throws(InvalidArgumentException::class);
      `),
      best("اختبر السلوك مش الـ implementation: \"الأوردر بيتعمل والمخزون يقل\" أحسن من \"الـ method دي اتنادت مرتين\". الـ tests اللي بتختبر السلوك بتعيش مع الـ refactoring.",
        "Test behaviour, not implementation: \"the order is created and stock decreases\" beats \"this method was called twice\". Behaviour tests survive refactoring."),
      ul(
        ["شغّل الـ tests في CI على كل PR (GitHub Actions) بنفس نوع الـ DB بتاع الـ production.", "Run tests in CI on every PR (GitHub Actions) with the production DB type."],
        ["كل bug بيتصلح ييجي معاه test بيفشل قبل الإصلاح.", "Every bug fix comes with a test that failed before the fix."],
        ["الـ coverage مؤشر مش هدف: 100% من غير assertions مفيدة مالوش قيمة.", "Coverage is an indicator, not a goal: 100% without meaningful assertions is worthless."],
      ),
    ]),
  ],
  quiz: [
    { q: t("`RefreshDatabase` بيعمل إيه؟", "What does `RefreshDatabase` do?"),
      options: [t("بيمسح الـ DB بعد كل test بـ DROP", "Drops the DB after each test"), t("بيعمل migrate مرة ويلف كل test في transaction بيترجع", "Migrates once and wraps each test in a rolled-back transaction"), t("بيعمل seed للـ production", "Seeds production"), t("بيعمل cache للـ queries", "Caches queries")],
      answer: 1, explanation: t("ده بيخلي الـ tests معزولة وسريعة.", "That keeps tests isolated and fast."), difficulty: 'intermediate' },
    { q: t("`Event::fake()` من غير arguments ممكن يكسر test ليه؟", "Why can `Event::fake()` without arguments break a test?"),
      options: [t("بيبطّأ", "It is slow"), t("بيوقف model events و observers اللي الـ logic معتمد عليها", "It stops model events and observers the logic depends on"), t("مش مدعوم في Pest", "Unsupported in Pest"), t("بيبعت events حقيقية", "It sends real events")],
      answer: 1, explanation: t("حدد الـ events اللي عايز تعملها fake.", "List the events you want to fake."), difficulty: 'advanced' },
    { q: t("`Order::factory()->for($user)->has(OrderItem::factory()->count(2), 'items')` بيعمل إيه؟", "What does `Order::factory()->for($user)->has(OrderItem::factory()->count(2), 'items')` do?"),
      options: [t("أوردر لـ user جديد", "An order for a new user"), t("أوردر للـ user ده فيه 2 items", "An order for this user with 2 items"), t("2 أوردر", "Two orders"), t("error", "An error")],
      answer: 1, explanation: t("`for` = belongsTo و `has` = hasMany.", "`for` = belongsTo and `has` = hasMany."), difficulty: 'beginner' },
    { q: t("عايز تختبر إن الأوردر بيتلغي بعد 30 دقيقة. أحسن طريقة؟", "You want to test that an order expires after 30 minutes. Best approach?"),
      options: [t("`sleep(1800)`", "`sleep(1800)`"), t("`$this->travel(31)->minutes()`", "`$this->travel(31)->minutes()`"), t("تعدل ساعة السيستم", "Change the system clock"), t("ما تختبروش", "Do not test it")],
      answer: 1, explanation: t("الـ time travel بيحرك Carbon من غير انتظار.", "Time travel moves Carbon without waiting."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("Test suite لـ endpoint التعليقات", "A test suite for a comments endpoint"), difficulty: 'intermediate',
      requirements: [
        t("`POST /api/posts/{post}/comments` لازم auth، body من 3 لـ 1000 حرف", "`POST /api/posts/{post}/comments` requires auth; body 3–1000 chars"),
        t("اختبر: نجاح (201 + DB)، 401، validation بـ dataset، و إن notification اتبعتت لصاحب البوست", "Test: success (201 + DB), 401, validation via a dataset, and that the post author is notified"),
        t("ما يتبعتش notification لو صاحب البوست هو اللي علّق", "No notification when the author comments on their own post"),
      ],
      solution: { lang: 'php', code: `<?php
beforeEach(function () {
    Notification::fake();
    $this->author = User::factory()->create();
    $this->post = Post::factory()->for($this->author, 'author')->create();
});

it('creates a comment and notifies the author', function () {
    Sanctum::actingAs($commenter = User::factory()->create());

    $this->postJson("/api/posts/{$this->post->id}/comments", ['body' => 'Great post!'])
        ->assertCreated()
        ->assertJsonPath('data.body', 'Great post!')
        ->assertJsonPath('data.author.id', $commenter->id);

    $this->assertDatabaseHas('comments', ['post_id' => $this->post->id, 'user_id' => $commenter->id]);
    Notification::assertSentTo($this->author, NewComment::class);
});

it('does not notify when the author comments', function () {
    Sanctum::actingAs($this->author);
    $this->postJson("/api/posts/{$this->post->id}/comments", ['body' => 'Thanks all'])->assertCreated();
    Notification::assertNothingSent();
});

it('requires auth', function () {
    $this->postJson("/api/posts/{$this->post->id}/comments", ['body' => 'Hello'])->assertUnauthorized();
});

it('validates the body', function (mixed $body) {
    Sanctum::actingAs(User::factory()->create());
    $this->postJson("/api/posts/{$this->post->id}/comments", ['body' => $body])
        ->assertUnprocessable()->assertJsonValidationErrors('body');
})->with(['empty' => [''], 'too short' => ['hi'], 'too long' => [str_repeat('a', 1001)], 'not string' => [[1, 2]]]);` },
      explanation: t("`beforeEach` بيجهز البيانات المشتركة، الـ dataset بيغطي الـ edge cases في test واحد، و `Notification::fake` بيسمح نتأكد من الإرسال وعدمه.", "`beforeEach` prepares shared data, the dataset covers edge cases in one test, and `Notification::fake` lets us assert both sending and not sending."),
    },
  ],
  interview: [
    { q: t("إيه الفرق بين unit test و feature test في Laravel؟", "What is the difference between a unit test and a feature test in Laravel?"),
      a: t("الـ unit test بيختبر class معزول من غير ما الـ framework يقوم أو DB — سريع ومناسب للـ domain logic. الـ feature test بيبعت HTTP request للـ app كله (routing، middleware، validation، DB، response) ويتأكد من النتيجة — بيدي ثقة أعلى إن الـ endpoint شغال.",
        "A unit test exercises an isolated class without booting the framework or a DB — fast and suited to domain logic. A feature test sends an HTTP request through the whole app (routing, middleware, validation, DB, response) and asserts the outcome — giving higher confidence the endpoint works."),
      level: 'junior', kind: 'concept' },
    { q: t("إمتى تستخدم fake وإمتى mock؟", "When do you use a fake versus a mock?"),
      a: t("الـ fake implementation شغالة بس مبسطة بتسجل اللي حصل (`Mail::fake`)، وبتعمل assertions بعد التنفيذ. الـ mock بتحدد expectations قبل التنفيذ (`shouldReceive('charge')->once()`) ومناسب لما عايز تتحكم في الرد (exception مثلاً). الاتنين للحدود الخارجية بس.",
        "A fake is a working simplified implementation that records what happened (`Mail::fake`), with assertions afterwards. A mock sets expectations before execution (`shouldReceive('charge')->once()`) and suits controlling responses (an exception, say). Both belong at external boundaries only."),
      level: 'mid', kind: 'concept' },
    { q: t("الـ test suite بقى بياخد 15 دقيقة. هتعمل إيه؟", "Your test suite now takes 15 minutes. What do you do?"),
      a: t("`--parallel`، `BCRYPT_ROUNDS=4`، `LazilyRefreshDatabase` أو schema dump بدل migrations كتير، fake لكل الـ I/O الخارجي، تحويل tests للـ logic النقي لـ unit tests، إزالة `sleep`، وتقسيم الـ CI لـ shards. وبقيس الأبطأ بـ `--profile`.",
        "`--parallel`, `BCRYPT_ROUNDS=4`, `LazilyRefreshDatabase` or a schema dump instead of many migrations, faking all external I/O, moving pure-logic tests to unit tests, removing `sleep`, and sharding CI. I find the slowest with `--profile`."),
      level: 'advanced', kind: 'scenario' },
  ],
  related: ['laravel-architecture-patterns', 'laravel-migrations-seeders', 'laravel-authorization', 'testing', 'laravel-project-auth-api'],
  realWorld: [
    t("CI بيمنع merge أي PR الـ tests بتاعته فاشلة", "CI blocking merges of PRs with failing tests"),
    t("test لكل endpoint بيغطي 200 و 401 و 403 و 422", "A test per endpoint covering 200, 401, 403 and 422"),
    t("اختبار integration مع بوابة دفع بـ `Http::fake`", "Testing a payment-gateway integration with `Http::fake`"),
  ],
};

const lessons: Lesson[] = [architecturePatterns, testing];
export default lessons;
