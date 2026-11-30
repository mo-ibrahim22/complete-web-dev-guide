import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مشاريع عملية', 'Projects');

const lesson: Lesson = {
  id: 'laravel-project-ecommerce',
  title: t('مشروع 2: E-commerce Backend (منتجات، سلة، طلبات، دفع)', 'Project 2: An E-commerce Backend (catalog, cart, orders, payments)'),
  summary: t(
    'backend لمتجر حقيقي: catalog بفلترة، cart، checkout جوه transaction بيمنع الـ overselling، دفع بـ Stripe test mode و webhooks، وحالات الطلب — مع الـ services والـ policies والـ tests.',
    'A real store backend: a filterable catalog, a cart, a transactional checkout that prevents overselling, Stripe test-mode payments with webhooks, and order states — with services, policies and tests.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: G,
  prerequisites: ['laravel-project-auth-api', 'laravel-eloquent-relationships', 'laravel-api-design'],
  objectives: [
    t('تصمم schema لمتجر: categories و products و carts و orders و payments', 'Design a store schema: categories, products, carts, orders and payments'),
    t('تكتب checkout آمن ضد الـ race conditions بـ `lockForUpdate`', 'Write a checkout safe from race conditions with `lockForUpdate`'),
    t('تتعامل مع الفلوس كـ integers وتربط Stripe بـ webhooks موقعة', 'Handle money as integers and integrate Stripe with signed webhooks'),
    t('تختبر الـ checkout والـ webhooks بـ Pest و `Http::fake`', 'Test checkout and webhooks with Pest and `Http::fake`'),
  ],
  sections: [
    sec('requirements', t('الـ Requirements', 'Requirements'), [
      p(
        "تخيل محل ملابس أونلاين في القاهرة. الزبون بيتصفح المنتجات بالـ category والسعر، يحط في السلة، يعمل checkout، يدفع بالكارت، والأدمن يشوف الطلبات ويغير حالتها. أهم حاجة: **مانبيعش حاجة مش موجودة في المخزن** و**مانحسبش الفلوس غلط**.",
        'Imagine an online clothing shop. Customers browse products by category and price, add to cart, check out, pay by card, and the admin sees orders and changes their state. The top priorities: **never sell stock you do not have** and **never miscalculate money**.',
      ),
      table(
        [t('الـ Module', 'Module'), t('أهم الـ endpoints', 'Key endpoints'), t('مين', 'Who')],
        ['Catalog', '`GET /products?filter[category]=shoes&sort=-price`, `GET /products/{slug}`', t('أي حد', 'Public')],
        ['Cart', '`GET /cart`, `POST /cart/items`, `PATCH /cart/items/{id}`, `DELETE /cart/items/{id}`', t('مستخدم', 'Customer')],
        ['Checkout', '`POST /checkout` (Idempotency-Key header)', t('مستخدم', 'Customer')],
        ['Orders', '`GET /orders`, `GET /orders/{order}`, `POST /orders/{order}/cancel`', t('صاحب الطلب', 'Owner')],
        ['Payments', '`POST /webhooks/stripe`', 'Stripe'],
        ['Admin', '`apiResource admin/products`, `PATCH admin/orders/{order}/status`', t('أدمن', 'Admin')],
      ),
    ]),
    sec('db-design', t('تصميم الـ Database', 'Database design'), [
      diagram(`
        erDiagram
          CATEGORIES ||--o{ CATEGORIES : "parent"
          CATEGORIES ||--o{ PRODUCTS : contains
          PRODUCTS ||--o{ CART_ITEMS : "added as"
          CARTS ||--o{ CART_ITEMS : has
          USERS ||--o| CARTS : owns
          USERS ||--o{ ORDERS : places
          ORDERS ||--|{ ORDER_ITEMS : contains
          PRODUCTS ||--o{ ORDER_ITEMS : "sold as"
          ORDERS ||--o{ PAYMENTS : "paid by"
          PRODUCTS {
            bigint id PK
            bigint category_id FK
            string name
            string slug UK
            int price_cents
            int stock
            boolean is_active
          }
          ORDERS {
            bigint id PK
            bigint user_id FK
            string number UK
            string status
            int subtotal_cents
            int shipping_cents
            int total_cents
            string idempotency_key UK
          }
          ORDER_ITEMS {
            bigint id PK
            bigint order_id FK
            bigint product_id FK
            string product_name
            int unit_price_cents
            int quantity
          }
          PAYMENTS {
            bigint id PK
            bigint order_id FK
            string provider_id UK
            string status
            int amount_cents
          }
      `, t('الـ order_items بتنسخ الاسم والسعر وقت الشراء.', 'order_items snapshot the name and price at purchase time.')),
      ul(
        ['**الفلوس `int` بالقروش (cents)** مش `float`: `0.1 + 0.2` في الـ float مش `0.3`.', '**Money as `int` cents**, never `float`: `0.1 + 0.2` is not `0.3` in floating point.'],
        ['**`order_items` بتعمل snapshot** للاسم والسعر: لو الأدمن غير السعر بكرة، الفاتورة القديمة ماتتغيرش.', '**`order_items` snapshot** name and price: if the admin changes a price tomorrow, old invoices stay correct.'],
        ['**`idempotency_key` unique**: لو العميل ضغط "ادفع" مرتين أو الشبكة عملت retry، مايتعملش طلبين.', '**Unique `idempotency_key`**: if the client double-clicks "Pay" or the network retries, no duplicate order is created.'],
        ['**`payments.provider_id` unique**: Stripe ممكن يبعت نفس الـ webhook أكتر من مرة.', '**Unique `payments.provider_id`**: Stripe may deliver the same webhook more than once.'],
      ),
      code('php', `
        <?php
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('number')->unique();
            $table->string('status')->default('pending')->index();
            $table->unsignedInteger('subtotal_cents');
            $table->unsignedInteger('shipping_cents')->default(0);
            $table->unsignedInteger('total_cents');
            $table->string('idempotency_key')->unique();
            $table->json('shipping_address');
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->index(['user_id', 'created_at']);
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->restrictOnDelete();
            $table->string('product_name');
            $table->unsignedInteger('unit_price_cents');
            $table->unsignedSmallInteger('quantity');
        });
      `, {
        notes: [
          [4, '`restrictOnDelete`: مانمسحش مستخدم عنده طلبات (سجلات مالية).', '`restrictOnDelete`: never delete a user who has orders (financial records).'],
          [14, 'index مركب لشاشة "طلباتي" المرتبة بالتاريخ.', 'A composite index for the "my orders" screen sorted by date.'],
          [11, 'العنوان JSON snapshot؛ لو المستخدم غير عنوانه، الطلب القديم يفضل زي ما هو.', 'The address is a JSON snapshot; if the user changes address, old orders stay intact.'],
        ],
      }),
    ]),
    sec('models', t('الـ Models والعلاقات والـ Enums', 'Models, relationships and enums'), [
      code('php', `
        <?php
        namespace App\\Enums;

        enum OrderStatus: string
        {
            case Pending = 'pending';
            case Paid = 'paid';
            case Shipped = 'shipped';
            case Delivered = 'delivered';
            case Cancelled = 'cancelled';

            public function canTransitionTo(self $next): bool
            {
                return in_array($next, match ($this) {
                    self::Pending => [self::Paid, self::Cancelled],
                    self::Paid => [self::Shipped, self::Cancelled],
                    self::Shipped => [self::Delivered],
                    default => [],
                }, true);
            }
        }
      `, {
        notes: [
          [12, 'state machine صغيرة: مفيش طلب يرجع من `delivered` لـ `pending` بالغلط.', 'A tiny state machine: no order can jump from `delivered` back to `pending` by mistake.'],
        ],
      }),
      code('php', `
        <?php
        namespace App\\Models;

        use App\\Enums\\OrderStatus;
        use Illuminate\\Database\\Eloquent\\Builder;
        use Illuminate\\Database\\Eloquent\\Model;
        use Illuminate\\Database\\Eloquent\\Relations\\BelongsTo;
        use Illuminate\\Database\\Eloquent\\Relations\\HasMany;

        class Order extends Model
        {
            protected $guarded = ['id', 'status', 'paid_at'];

            protected function casts(): array
            {
                return [
                    'status' => OrderStatus::class,
                    'shipping_address' => 'array',
                    'paid_at' => 'datetime',
                ];
            }

            public function user(): BelongsTo { return $this->belongsTo(User::class); }
            public function items(): HasMany { return $this->hasMany(OrderItem::class); }
            public function payments(): HasMany { return $this->hasMany(Payment::class); }

            public function transitionTo(OrderStatus $next): void
            {
                abort_unless($this->status->canTransitionTo($next), 409, 'Invalid status transition');
                $this->status = $next;
                $this->save();
            }
        }

        class Product extends Model
        {
            public function category(): BelongsTo { return $this->belongsTo(Category::class); }

            public function scopeActive(Builder $q): void { $q->where('is_active', true); }

            public function scopeFilter(Builder $q, array $f): void
            {
                $q->when($f['category'] ?? null, fn ($q, $slug) =>
                        $q->whereRelation('category', 'slug', $slug))
                  ->when($f['min_price'] ?? null, fn ($q, $v) => $q->where('price_cents', '>=', $v * 100))
                  ->when($f['max_price'] ?? null, fn ($q, $v) => $q->where('price_cents', '<=', $v * 100))
                  ->when($f['q'] ?? null, fn ($q, $term) => $q->whereLike('name', "%{$term}%"));
            }
        }
      `, {
        notes: [
          [12, '`status` و `paid_at` guarded: بيتغيروا من الـ state machine والـ webhook بس.', '`status` and `paid_at` are guarded: only the state machine and webhook change them.'],
          [17, 'enum cast: `$order->status` بيرجع `OrderStatus` مش string.', 'Enum cast: `$order->status` returns an `OrderStatus`, not a string.'],
          [29, '409 Conflict للتحويل الغلط.', '409 Conflict for an invalid transition.'],
          [47, '`whereLike` متاح من Laravel 11.', '`whereLike` is available since Laravel 11.'],
        ],
      }),
    ]),
    sec('checkout', t('الـ Checkout Service: قلب المشروع', 'The checkout service: the heart of the project'), [
      p(
        "هنا أخطر مكان في المشروع. تخيل آخر قطعة في المخزن واتنين بيعملوا checkout في نفس الـ millisecond. لو قريت الـ stock من غير lock، الاتنين هيشوفوا `stock = 1` والاتنين هيشتروا. الحل: transaction + `lockForUpdate()` (row lock) فالتاني يستنى الأول يخلص.",
        'This is the most dangerous place in the project. Imagine the last item in stock and two customers checking out in the same millisecond. Reading stock without a lock, both see `stock = 1` and both buy. The fix: a transaction plus `lockForUpdate()` (a row lock), so the second waits for the first to finish.',
      ),
      diagram(`
        sequenceDiagram
          participant C as Client
          participant API as CheckoutController
          participant S as CheckoutService
          participant DB as MySQL
          participant ST as Stripe
          C->>API: POST /checkout + Idempotency-Key
          API->>S: checkout(user, key, address)
          S->>DB: BEGIN; SELECT products FOR UPDATE
          S->>DB: check stock, decrement, insert order + items
          S->>DB: COMMIT
          S->>ST: create PaymentIntent amount=total_cents
          ST-->>S: client_secret
          S-->>C: 201 order + client_secret
          ST->>API: webhook payment_intent.succeeded
          API->>DB: order paid, dispatch OrderPaid
      `),
      code('php', `
        <?php
        namespace App\\Services;

        use App\\Exceptions\\OutOfStockException;
        use App\\Models\\Order;
        use App\\Models\\Product;
        use App\\Models\\User;
        use Illuminate\\Support\\Facades\\DB;
        use Illuminate\\Support\\Str;

        class CheckoutService
        {
            public function __construct(private PaymentGateway $payments) {}

            public function checkout(User $user, string $idempotencyKey, array $address): array
            {
                if ($existing = Order::firstWhere('idempotency_key', $idempotencyKey)) {
                    return [$existing, $this->payments->clientSecretFor($existing)];
                }

                $cart = $user->cart()->with('items')->firstOrFail();
                abort_if($cart->items->isEmpty(), 422, 'Cart is empty');

                $order = DB::transaction(function () use ($user, $cart, $idempotencyKey, $address) {
                    $products = Product::whereKey($cart->items->pluck('product_id'))
                        ->active()
                        ->lockForUpdate()
                        ->get()
                        ->keyBy('id');

                    $subtotal = 0;
                    $lines = [];
                    foreach ($cart->items as $item) {
                        $product = $products->get($item->product_id)
                            ?? throw new OutOfStockException($item->product_id);

                        if ($product->stock < $item->quantity) {
                            throw new OutOfStockException($product->id);
                        }

                        $product->decrement('stock', $item->quantity);
                        $subtotal += $product->price_cents * $item->quantity;
                        $lines[] = [
                            'product_id' => $product->id,
                            'product_name' => $product->name,
                            'unit_price_cents' => $product->price_cents,
                            'quantity' => $item->quantity,
                        ];
                    }

                    $shipping = $subtotal >= 100_000 ? 0 : 5_000;

                    $order = $user->orders()->create([
                        'number' => 'ORD-'.Str::upper(Str::random(10)),
                        'subtotal_cents' => $subtotal,
                        'shipping_cents' => $shipping,
                        'total_cents' => $subtotal + $shipping,
                        'idempotency_key' => $idempotencyKey,
                        'shipping_address' => $address,
                    ]);
                    $order->items()->createMany($lines);
                    $cart->items()->delete();

                    return $order;
                });

                return [$order, $this->payments->createIntent($order)];
            }
        }
      `, {
        notes: [
          [17, 'idempotency: نفس الـ key = نفس الطلب، مش طلب جديد.', 'Idempotency: the same key returns the same order, not a new one.'],
          [27, '`lockForUpdate` = `SELECT ... FOR UPDATE`: أي checkout تاني لنفس المنتجات يستنى لحد الـ COMMIT.', '`lockForUpdate` = `SELECT ... FOR UPDATE`: any other checkout of the same products waits until COMMIT.'],
          [38, 'أي exception جوه الـ closure = ROLLBACK كامل، فالـ stock يرجع زي ما كان.', 'Any exception inside the closure means a full ROLLBACK, so stock is restored.'],
          [42, 'السعر من الـ DB، مش من الـ request. عمرك ما تثق في سعر جاي من العميل.', 'The price comes from the DB, never from the request. Never trust a client-supplied price.'],
          [51, 'شحن مجاني فوق 1000 جنيه (100,000 قرش).', 'Free shipping over 1000 EGP (100,000 piastres).'],
          [67, 'الـ call لـ Stripe بره الـ transaction: مانمسكش row locks وإحنا مستنيين شبكة.', 'The Stripe call is outside the transaction: never hold row locks while waiting on the network.'],
        ],
      }),
      warn(
        "الـ `lockForUpdate` بيشتغل بس جوه transaction، وبيقفل الـ rows لحد الـ commit. خلي الـ transaction قصيرة جدا: مفيش HTTP calls ولا emails جواها.",
        'A `lockForUpdate` only works inside a transaction and holds row locks until commit. Keep the transaction very short: no HTTP calls or emails inside it.',
      ),
      tip(
        "لو الطلب فضل `pending` ومادفعش خلال 30 دقيقة، scheduled command يلغيه ويرجع الـ stock: `Schedule::command('orders:cancel-unpaid')->everyFiveMinutes()->onOneServer()`.",
        "If an order stays `pending` and unpaid for 30 minutes, a scheduled command cancels it and restores stock: `Schedule::command('orders:cancel-unpaid')->everyFiveMinutes()->onOneServer()`.",
      ),
    ]),
    sec('controllers-validation', t('الـ Controllers والـ Validation والـ Authorization', 'Controllers, validation and authorization'), [
      code('php', `
        <?php
        class CheckoutRequest extends FormRequest
        {
            public function rules(): array
            {
                return [
                    'address.line1' => ['required', 'string', 'max:200'],
                    'address.city' => ['required', 'string', 'max:80'],
                    'address.phone' => ['required', 'regex:/^01[0125][0-9]{8}$/'],
                ];
            }

            protected function prepareForValidation(): void
            {
                $this->merge(['idempotency_key' => $this->header('Idempotency-Key')]);
            }

            public function after(): array
            {
                return [function ($validator) {
                    if (! Str::isUuid($this->idempotency_key)) {
                        $validator->errors()->add('idempotency_key', 'Idempotency-Key header must be a UUID.');
                    }
                }];
            }
        }

        class CheckoutController extends Controller
        {
            public function __invoke(CheckoutRequest $request, CheckoutService $checkout): JsonResponse
            {
                [$order, $secret] = $checkout->checkout(
                    $request->user(), $request->idempotency_key, $request->validated('address'),
                );

                return (new OrderResource($order->load('items')))
                    ->additional(['payment' => ['client_secret' => $secret]])
                    ->response()->setStatusCode(201);
            }
        }
      `, {
        notes: [
          [9, 'regex لأرقام الموبايل المصرية.', 'A regex for Egyptian mobile numbers.'],
          [15, 'بنحول الـ header لـ input عشان نعمله validate زي أي field.', 'We move the header into input so it is validated like any field.'],
          [18, '`after()` في الـ Form Request للـ validation اللي محتاج logic.', '`after()` in a Form Request handles validation that needs logic.'],
          [30, 'method injection للـ service في invokable controller.', 'Method injection of the service in an invokable controller.'],
        ],
      }),
      code('php', `
        <?php
        class OrderPolicy
        {
            public function view(User $user, Order $order): bool
            {
                return $order->user_id === $user->id || $user->is_admin;
            }

            public function cancel(User $user, Order $order): bool
            {
                return $order->user_id === $user->id
                    && $order->status->canTransitionTo(OrderStatus::Cancelled);
            }
        }

        // OrderController
        public function index(Request $request)
        {
            return OrderResource::collection(
                $request->user()->orders()->with('items')->latest()->cursorPaginate(15)
            );
        }

        public function cancel(Order $order, OrderService $orders)
        {
            Gate::authorize('cancel', $order);
            $orders->cancel($order); // transition + restore stock + refund if paid

            return new OrderResource($order);
        }
      `, {
        notes: [
          [6, 'صاحب الطلب أو أدمن بس.', 'Only the owner or an admin.'],
          [20, 'الـ index بيمر من علاقة المستخدم: مستحيل يشوف طلبات حد تاني.', 'The index goes through the user relationship: no way to see other users\' orders.'],
          [26, '`Gate::authorize` بيرمي 403 لو الـ policy رجعت false.', '`Gate::authorize` throws a 403 if the policy returns false.'],
        ],
      }),
    ]),
    sec('payments', t('الدفع بـ Stripe و الـ Webhooks', 'Stripe payments and webhooks'), [
      p(
        "مهم جدا: **الـ frontend مش هو اللي بيقول إن الدفع نجح**. الـ client بيأكد الدفع مع Stripe مباشرة، و Stripe يبعتلنا webhook موقع. إحنا نتحقق من التوقيع، ونحدّث الطلب. كده حتى لو المستخدم قفل الـ browser بعد الدفع، الطلب هيتعلم `paid`.",
        'Crucially, **the frontend never declares a payment successful**. The client confirms payment directly with Stripe, and Stripe sends us a signed webhook. We verify the signature and update the order. Even if the user closes the browser after paying, the order is marked `paid`.',
      ),
      code('php', `
        <?php
        class StripeWebhookController extends Controller
        {
            public function __invoke(Request $request): Response
            {
                try {
                    $event = \\Stripe\\Webhook::constructEvent(
                        $request->getContent(),
                        $request->header('Stripe-Signature'),
                        config('services.stripe.webhook_secret'),
                    );
                } catch (\\Throwable) {
                    return response('Invalid signature', 400);
                }

                if ($event->type === 'payment_intent.succeeded') {
                    HandlePaymentSucceeded::dispatch($event->data->object->toArray());
                }

                return response('ok', 200);
            }
        }

        class HandlePaymentSucceeded implements ShouldQueue
        {
            use Queueable;

            public function __construct(public array $intent) {}

            public function handle(): void
            {
                DB::transaction(function () {
                    $payment = Payment::firstOrCreate(
                        ['provider_id' => $this->intent['id']],
                        ['order_id' => $this->intent['metadata']['order_id'], 'status' => 'succeeded',
                         'amount_cents' => $this->intent['amount']],
                    );

                    if (! $payment->wasRecentlyCreated) {
                        return; // duplicate webhook, already processed
                    }

                    $order = Order::lockForUpdate()->findOrFail($payment->order_id);
                    abort_unless($order->total_cents === $payment->amount_cents, 409);
                    $order->paid_at = now();
                    $order->transitionTo(OrderStatus::Paid);
                });

                OrderPaid::dispatch($this->intent['metadata']['order_id']);
            }
        }
      `, {
        notes: [
          [8, 'الـ raw body لازم يتبعت زي ما هو؛ أي parsing بيبوظ التوقيع.', 'The raw body must be passed as-is; any parsing breaks the signature.'],
          [17, 'نرد بسرعة ونحط الشغل في queue: Stripe بيعمل retry لو الرد اتأخر.', 'Reply quickly and queue the work: Stripe retries if the response is slow.'],
          [33, '`firstOrCreate` على عمود unique = idempotent ضد الـ webhooks المكررة.', '`firstOrCreate` on a unique column makes duplicate webhooks harmless.'],
          [44, 'نتأكد إن المبلغ المدفوع = إجمالي الطلب.', 'Verify the amount paid equals the order total.'],
          [49, 'الـ event بيشغل listeners: email تأكيد، فاتورة PDF، إشعار للمخزن.', 'The event triggers listeners: confirmation email, PDF invoice, warehouse notification.'],
        ],
      }),
      tip(
        "استخدم Stripe **test mode** في الـ development: مفاتيح `sk_test_...` وكروت تجريبية زي `4242 4242 4242 4242`، و `stripe listen --forward-to localhost:8000/api/webhooks/stripe` عشان الـ webhooks توصل للـ local. Laravel Cashier بديل جاهز لو عندك subscriptions.",
        'Use Stripe **test mode** in development: `sk_test_...` keys and test cards such as `4242 4242 4242 4242`, plus `stripe listen --forward-to localhost:8000/api/webhooks/stripe` to forward webhooks locally. Laravel Cashier is a ready-made alternative when you have subscriptions.',
      ),
      p(
        "لاحظ إن `CheckoutService` معتمد على `PaymentGateway` interface مش على Stripe مباشرة. ده بيسهل الـ testing (fake gateway) ويخليك تضيف Paymob أو Fawry بعدين بـ binding واحد في الـ service provider — شوف [[laravel-architecture-patterns]].",
        'Notice `CheckoutService` depends on a `PaymentGateway` interface, not on Stripe directly. That eases testing (a fake gateway) and lets you add Paymob or Fawry later with a single binding in a service provider — see [[laravel-architecture-patterns]].',
      ),
    ]),
    sec('testing', t('الـ Testing', 'Testing'), [
      code('php', `
        <?php
        use App\\Models\\{Cart, Order, Product, User};
        use App\\Services\\PaymentGateway;

        beforeEach(function () {
            $this->mock(PaymentGateway::class)
                ->shouldReceive('createIntent')->andReturn('pi_secret_test');
        });

        function cartWith(User $user, Product $product, int $qty): void
        {
            Cart::factory()->for($user)->create()->items()->create([
                'product_id' => $product->id, 'quantity' => $qty,
            ]);
        }

        it('creates an order, snapshots prices and decrements stock', function () {
            $user = User::factory()->create();
            $product = Product::factory()->create(['price_cents' => 25_000, 'stock' => 5]);
            cartWith($user, $product, 2);

            $this->actingAs($user)
                ->withHeader('Idempotency-Key', (string) Str::uuid())
                ->postJson('/api/v1/checkout', ['address' => ['line1' => 'Tahrir St', 'city' => 'Cairo', 'phone' => '01012345678']])
                ->assertCreated()
                ->assertJsonPath('data.total_cents', 55_000)
                ->assertJsonPath('payment.client_secret', 'pi_secret_test');

            expect($product->fresh()->stock)->toBe(3);
        });

        it('refuses to oversell', function () {
            $user = User::factory()->create();
            $product = Product::factory()->create(['stock' => 1]);
            cartWith($user, $product, 2);

            $this->actingAs($user)
                ->withHeader('Idempotency-Key', (string) Str::uuid())
                ->postJson('/api/v1/checkout', ['address' => ['line1' => 'x', 'city' => 'Giza', 'phone' => '01112345678']])
                ->assertStatus(409);

            expect($product->fresh()->stock)->toBe(1)->and(Order::count())->toBe(0);
        });

        it('returns the same order for a repeated idempotency key', function () {
            // ... same request twice with one key
            expect(Order::count())->toBe(1);
        });

        it('forbids viewing another customer order', function () {
            $order = Order::factory()->create();

            $this->actingAs(User::factory()->create())
                ->getJson("/api/v1/orders/{$order->id}")
                ->assertForbidden();
        });
      `, {
        notes: [
          [6, 'نعمل mock للـ gateway: الـ tests مابتكلمش Stripe خالص.', 'We mock the gateway: tests never talk to Stripe.'],
          [26, 'subtotal 50,000 + shipping 5,000 = 55,000 قرش.', 'Subtotal 50,000 + shipping 5,000 = 55,000 piastres.'],
          [40, '`OutOfStockException` بيعمل render لـ 409 في `bootstrap/app.php`.', '`OutOfStockException` renders as 409 in `bootstrap/app.php`.'],
          [42, 'الـ rollback رجع كل حاجة: مفيش order ولا تغيير في الـ stock.', 'The rollback restored everything: no order and no stock change.'],
        ],
      }),
      tip(
        "الـ race condition نفسه صعب تختبره في Pest (عملية واحدة). اختبره بـ load test (k6 أو `ab`) على staging: 50 request متزامنين على منتج stock بتاعه 10، والنتيجة لازم تبقى 10 طلبات بالظبط.",
        'The race itself is hard to test in Pest (one process). Test it with a load test (k6 or `ab`) on staging: 50 concurrent requests on a product with stock 10 must yield exactly 10 orders.',
      ),
    ]),
    sec('deployment', t('الـ Security والـ Deployment', 'Security and deployment'), [
      table(
        [t('النقطة', 'Point'), t('القرار', 'Decision')],
        [t('الأسعار', 'Prices'), t('دايما من الـ DB، والـ order بيعمل snapshot', 'Always from the DB; the order takes a snapshot')],
        [t('الـ webhook', 'Webhook'), t('توقيع + idempotency + queue', 'Signature + idempotency + queue')],
        [t('الأدمن', 'Admin'), t('routes منفصلة بـ `can:admin` middleware + audit log', 'Separate routes with `can:admin` middleware + audit log')],
        [t('الـ secrets', 'Secrets'), t('`STRIPE_SECRET` و `STRIPE_WEBHOOK_SECRET` في الـ env بس', '`STRIPE_SECRET` and `STRIPE_WEBHOOK_SECRET` in env only')],
        [t('الـ catalog', 'Catalog'), t('cache للـ categories و HTTP cache headers للـ products', 'Cache categories and send HTTP cache headers for products')],
      ),
      ol(
        ['worker للـ queue `payments` منفصل وبأولوية عالية: `queue:work --queue=payments,default`.', 'A dedicated high-priority worker for the `payments` queue: `queue:work --queue=payments,default`.'],
        ['الـ scheduler شغال عشان إلغاء الطلبات اللي مادفعتش.', 'The scheduler runs to cancel unpaid orders.'],
        ['سجل الـ webhook URL في Stripe dashboard للـ production، بـ secret مختلف عن الـ test.', 'Register the webhook URL in the Stripe dashboard for production with a secret distinct from test.'],
        ['MySQL بـ InnoDB (row locks) و backups يومية — دي فلوس ناس.', 'MySQL with InnoDB (row locks) and daily backups — this is people\'s money.'],
      ),
      mistake(
        "إنك تعلم الطلب `paid` لما الـ frontend يرجع `success=true` في redirect URL. أي حد يقدر يكتب الـ URL ده بإيده.",
        'Marking the order `paid` when the frontend returns `success=true` in a redirect URL. Anyone can type that URL by hand.',
      ),
      best(
        "خلي كل العمليات اللي فيها فلوس idempotent (checkout، webhook، refund) وجوه transactions قصيرة، واكتب tests للحالات الغلط قبل الصح.",
        'Make every money operation idempotent (checkout, webhook, refund) and wrapped in short transactions, and write tests for failure cases before the happy path.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه الأسعار متخزنة كـ `int` بالقروش؟', 'Why are prices stored as `int` cents?'),
      options: [t('أصغر في المساحة', 'They take less space'), t('الـ float فيه أخطاء تقريب', 'Floats have rounding errors'), t('Stripe مش بيقبل decimals', 'Stripe rejects decimals')],
      answer: 1,
      explanation: t('الـ integers حسابها دقيق. Stripe كمان بيستخدم أصغر وحدة للعملة، بس السبب الأساسي الدقة.', 'Integer arithmetic is exact. Stripe also uses the smallest currency unit, but the main reason is precision.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه اللي بيمنع اتنين يشتروا آخر قطعة في نفس اللحظة؟', 'What stops two people buying the last item at the same moment?'),
      options: [t('الـ validation', 'Validation'), t('`lockForUpdate` جوه transaction', '`lockForUpdate` inside a transaction'), t('الـ cache', 'The cache')],
      answer: 1,
      explanation: t('الـ row lock بيخلي الـ checkout التاني يستنى ويقرأ الـ stock بعد ما الأول يعمل commit.', 'The row lock makes the second checkout wait and read stock after the first commits.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Stripe بعت نفس الـ webhook مرتين. إيه اللي يمنع تسجيل الدفع مرتين؟', 'Stripe delivered the same webhook twice. What prevents recording the payment twice?'),
      options: [t('unique على `payments.provider_id` + `firstOrCreate`', 'A unique `payments.provider_id` + `firstOrCreate`'), t('`throttle` middleware', '`throttle` middleware'), t('Stripe مش بيكرر', 'Stripe never repeats')],
      answer: 0,
      explanation: t('الـ webhooks at-least-once؛ الـ handler لازم يبقى idempotent.', 'Webhooks are at-least-once; the handler must be idempotent.'),
      difficulty: 'advanced',
    },
    {
      q: t('ليه الـ call لـ Stripe بره الـ `DB::transaction`؟', 'Why is the Stripe call outside `DB::transaction`?'),
      options: [t('عشان مانمسكش row locks وإحنا مستنيين الشبكة', 'To avoid holding row locks while waiting on the network'), t('Stripe بيمنع ده', 'Stripe forbids it'), t('مالوش فرق', 'It makes no difference')],
      answer: 0,
      explanation: t('لو Stripe اتأخر 3 ثواني، كل الـ checkouts على نفس المنتجات هتقف.', 'If Stripe takes 3 seconds, every checkout of the same products stalls.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('أكواد الخصم (Coupons)', 'Discount coupons'),
      difficulty: 'advanced',
      requirements: [
        t('جدول `coupons`: `code` unique، `percent_off`، `max_uses`، `used_count`، `expires_at`', 'A `coupons` table: unique `code`, `percent_off`, `max_uses`, `used_count`, `expires_at`'),
        t('الـ checkout ياخد `coupon` اختياري ويطبقه على الـ subtotal', 'Checkout accepts an optional `coupon` and applies it to the subtotal'),
        t('ماينفعش الكوبون يتستخدم أكتر من `max_uses` حتى مع requests متزامنة', 'The coupon cannot exceed `max_uses` even under concurrent requests'),
      ],
      hints: [t('اعمل lock للكوبون جوه نفس الـ transaction، أو update مشروط.', 'Lock the coupon inside the same transaction, or use a conditional update.')],
      solution: {
        lang: 'php',
        code: `<?php
// inside the checkout transaction, before creating the order
$discount = 0;
if ($code = $couponCode) {
    $affected = Coupon::where('code', $code)
        ->where('expires_at', '>', now())
        ->whereColumn('used_count', '<', 'max_uses')
        ->increment('used_count');

    if ($affected === 0) {
        throw ValidationException::withMessages(['coupon' => 'Coupon is invalid or exhausted.']);
    }

    $coupon = Coupon::firstWhere('code', $code);
    $discount = intdiv($subtotal * $coupon->percent_off, 100);
}

$total = $subtotal - $discount + $shipping;
// store discount_cents and coupon_id on the order as a snapshot`,
      },
      explanation: t('الـ `UPDATE ... WHERE used_count < max_uses` atomic في الـ DB، فمستحيل يعدي الحد. `intdiv` بيخلي الحساب integer.', 'The `UPDATE ... WHERE used_count < max_uses` is atomic in the DB, so the limit can never be exceeded. `intdiv` keeps the math in integers.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تمنع الـ overselling في Laravel؟', 'How do you prevent overselling in Laravel?'),
      a: t(
        "إما pessimistic locking: `DB::transaction` + `lockForUpdate()` على المنتجات ثم check و decrement، أو atomic conditional update: `Product::whereKey($id)->where('stock', '>=', $qty)->decrement('stock', $qty)` وأشوف عدد الـ rows المتأثرة. الأولى أوضح لما في أكتر من منتج، التانية أسرع لمنتج واحد. وفي الحالتين الـ transaction قصيرة ومفيهاش network calls.",
        "Either pessimistic locking — `DB::transaction` + `lockForUpdate()` on the products, then check and decrement — or an atomic conditional update: `Product::whereKey($id)->where('stock', '>=', $qty)->decrement('stock', $qty)` and check affected rows. The first is clearer with several products; the second is faster for one. Either way, keep the transaction short with no network calls.",
      ),
      level: 'advanced',
      kind: 'scenario',
    },
    {
      q: t('إيه هو الـ idempotency key وليه مهم في الـ checkout؟', 'What is an idempotency key and why does checkout need one?'),
      a: t(
        "UUID بيولده العميل لكل محاولة checkout ويبعته في header. السيرفر بيخزنه unique مع الطلب؛ لو نفس الـ key جه تاني (double click أو retry بعد timeout) بيرجع نفس الطلب بدل ما يعمل طلب جديد ويخصم مرتين.",
        'A UUID the client generates per checkout attempt and sends in a header. The server stores it uniquely with the order; if the same key arrives again (double click or retry after a timeout) it returns the same order instead of creating a new one and charging twice.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('ليه `order_items` بتخزن اسم المنتج وسعره بدل ما تعمل join؟', 'Why does `order_items` store the product name and price instead of joining?'),
      a: t(
        "ده denormalization مقصود: الطلب سجل تاريخي/مالي لازم يفضل زي ما كان وقت الشراء حتى لو المنتج اتغير سعره أو اسمه أو اتمسح.",
        'Intentional denormalization: an order is a historical/financial record that must stay as it was at purchase time even if the product is renamed, repriced or removed.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['laravel-project-auth-api', 'laravel-eloquent-relationships', 'laravel-authorization', 'laravel-queues-jobs', 'laravel-events-observers', 'laravel-project-background-jobs', 'db-basics'],
  realWorld: [
    t('Shopify و Amazon بيعملوا reservation للـ stock وقت الـ checkout ويرجعوه لو الدفع ماكملش خلال وقت محدد — نفس فكرة `orders:cancel-unpaid`.', 'Shopify and Amazon reserve stock at checkout and release it if payment does not complete in time — the same idea as `orders:cancel-unpaid`.'),
    t('Stripe نفسه بيدعم `Idempotency-Key` header في الـ API بتاعه لنفس السبب.', 'Stripe itself supports an `Idempotency-Key` header in its API for the same reason.'),
  ],
};

const lessons: Lesson[] = [lesson];
export default lessons;
