import { t, p, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-adapter-facade',
  title: t('الـ Adapter والـ Facade', 'Adapter and Facade'),
  summary: t(
    'Adapter بيخلي interface غريبة تتكلم بلغة الكود بتاعك، و Facade بيدي واجهة بسيطة لنظام فرعي معقد — وإزاي تفرّق بينهم وبين الـ Laravel Facades.',
    'Adapter makes a foreign interface speak your code\'s language, Facade gives a simple front to a complex subsystem — and how both differ from Laravel "Facades".',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('Structural Patterns', 'Structural Patterns'),
  prerequisites: ['patterns-intro', 'patterns-factory'],
  objectives: [
    t('تكتب Adapter يلف SDK خارجي ورا interface بتاعتك (payment gateways)', 'Write an Adapter that wraps a third-party SDK behind your own interface (payment gateways)'),
    t('تبني Facade يخبي orchestration لكذا service ورا method واحدة', 'Build a Facade that hides orchestration of several services behind one method'),
    t('تفرّق بين Adapter و Facade و Laravel Facades', 'Distinguish Adapter, Facade and Laravel Facades'),
    t('تعرف إمتى الـ wrapper بيبقى طبقة زيادة ملهاش لازمة', 'Know when a wrapper is just a useless extra layer'),
  ],
  sections: [
    sec('adapter-problem', t('المشكلة: كل SDK بيتكلم لغة مختلفة', 'The problem: every SDK speaks a different language'), [
      p(
        'تخيل إنك بتعمل checkout في متجر مصري. النهارده بتستخدم **Paymob**، وبكرة الـ business عايز **Stripe** للعملاء برة مصر، وبعده **Fawry** للدفع كاش. كل SDK ليه أسماء methods مختلفة، units مختلفة (قروش ولا جنيه؟)، وشكل errors مختلف. لو الـ `CheckoutService` بينده الـ SDKs دي مباشرة، هيتملي `if (provider === ...)` وكل تغيير في SDK هيكسر الـ business logic.',
        'Imagine building checkout for an Egyptian store. Today you use **Paymob**; tomorrow the business wants **Stripe** for customers abroad, then **Fawry** for cash payments. Each SDK has different method names, different units (piasters or pounds?), and different error shapes. If `CheckoutService` calls these SDKs directly, it fills up with `if (provider === ...)` and every SDK change breaks business logic.',
      ),
      p(
        'الـ **Adapter** (اسمه كمان Wrapper) بيحل ده: إنت بتعرّف interface بلغة الـ domain بتاعك (`PaymentGateway.charge(amount, token)`)، ولكل SDK بتكتب adapter صغير بيترجم. زي فيشة التحويل في الشنطة لما تسافر: الجهاز ما اتغيرش، والحيطة ما اتغيرتش، الوصلة اللي في النص هي اللي بتترجم.',
        'The **Adapter** (also called a Wrapper) solves this: you define an interface in your domain\'s language (`PaymentGateway.charge(amount, token)`), and for each SDK you write a small adapter that translates. Like a travel plug adapter: the device did not change, the wall socket did not change — the piece in between translates.',
      ),
      diagram(`
        classDiagram
          class CheckoutService {
            -gateway: PaymentGateway
            +pay(order: Order) Receipt
          }
          class PaymentGateway {
            <<interface>>
            +charge(amount: Money, token: string) ChargeResult
            +refund(chargeId: string, amount: Money) void
          }
          class StripeAdapter {
            -stripe: Stripe
            +charge(amount: Money, token: string) ChargeResult
            +refund(chargeId: string, amount: Money) void
          }
          class PaymobAdapter {
            -client: PaymobClient
            +charge(amount: Money, token: string) ChargeResult
            +refund(chargeId: string, amount: Money) void
          }
          class Stripe {
            +paymentIntents.create(params) PaymentIntent
          }
          class PaymobClient {
            +pay(amount_cents, card_token) PaymobResponse
          }
          CheckoutService --> PaymentGateway
          PaymentGateway <|.. StripeAdapter
          PaymentGateway <|.. PaymobAdapter
          StripeAdapter --> Stripe : adaptee
          PaymobAdapter --> PaymobClient : adaptee
      `, t('الـ client (CheckoutService) بيعتمد على الـ Target interface بس؛ كل Adapter بيلف Adaptee مختلف.', 'The client (CheckoutService) depends only on the Target interface; each Adapter wraps a different Adaptee.')),
      ul(
        ['**Target**: الـ interface اللي الكود بتاعك عايزها (`PaymentGateway`).', '**Target**: the interface your code wants (`PaymentGateway`).'],
        ['**Adaptee**: الكلاس الموجود اللي مش متوافق (الـ SDK).', '**Adaptee**: the existing, incompatible class (the SDK).'],
        ['**Adapter**: بيـ implement الـ Target وجواه reference للـ Adaptee (object adapter = composition).', '**Adapter**: implements the Target and holds a reference to the Adaptee (object adapter = composition).'],
        ['**Client**: الكود اللي بيستخدم الـ Target ومش عارف أي حاجة عن الـ SDK.', '**Client**: code that uses the Target and knows nothing about the SDK.'],
      ),
    ]),
    sec('adapter-ts', t('Adapter في TypeScript', 'An Adapter in TypeScript'), [
      code('typescript', `
        // Target: our domain language. Money is always in minor units (piasters / cents).
        export interface Money { amountMinor: number; currency: 'EGP' | 'USD' }
        export type ChargeResult =
          | { ok: true; chargeId: string }
          | { ok: false; reason: 'declined' | 'insufficient_funds' | 'provider_error'; message: string };

        export interface PaymentGateway {
          charge(amount: Money, token: string): Promise<ChargeResult>;
        }

        // Adapter for Stripe (the Adaptee is the official SDK)
        import Stripe from 'stripe';

        export class StripeAdapter implements PaymentGateway {
          constructor(private readonly stripe: Stripe) {}

          async charge(amount: Money, token: string): Promise<ChargeResult> {
            try {
              const intent = await this.stripe.paymentIntents.create({
                amount: amount.amountMinor,
                currency: amount.currency.toLowerCase(),
                payment_method: token,
                confirm: true,
                automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
              });
              return { ok: true, chargeId: intent.id };
            } catch (err) {
              if (err instanceof Stripe.errors.StripeCardError) {
                const reason = err.code === 'insufficient_funds' ? 'insufficient_funds' : 'declined';
                return { ok: false, reason, message: err.message };
              }
              return { ok: false, reason: 'provider_error', message: 'Payment provider unavailable' };
            }
          }
        }
      `, {
        notes: [
          ['2-5', 'الـ Target بيتكتب بلغة الـ domain: units ثابتة، وerrors كـ union مش exceptions خاصة بـ SDK.', 'The Target is written in domain language: fixed units, and errors as a union rather than SDK-specific exceptions.'],
          [15, 'Object adapter: الـ SDK بيتحقن في الـ constructor — سهل تعمله mock في الـ tests.', 'Object adapter: the SDK is injected through the constructor — easy to mock in tests.'],
          ['29-33', 'ترجمة الـ errors جزء أساسي من شغل الـ Adapter، مش بس ترجمة الأسماء.', 'Translating errors is a core part of the Adapter\'s job, not just renaming methods.'],
        ],
      }),
      code('typescript', `
        // A second Adaptee with a completely different shape
        interface PaymobClient {
          pay(req: { amount_cents: number; currency: string; card_token: string }):
            Promise<{ success: boolean; id: number; txn_response_code: string; 'data.message': string }>;
        }

        export class PaymobAdapter implements PaymentGateway {
          constructor(private readonly client: PaymobClient) {}

          async charge(amount: Money, token: string): Promise<ChargeResult> {
            const res = await this.client.pay({
              amount_cents: amount.amountMinor, currency: amount.currency, card_token: token,
            });
            if (res.success) return { ok: true, chargeId: String(res.id) };
            const reason = res.txn_response_code === '51' ? 'insufficient_funds' : 'declined';
            return { ok: false, reason, message: res['data.message'] };
          }
        }

        // Client code never changes when we add a provider
        class CheckoutService {
          constructor(private readonly gateway: PaymentGateway) {}
          async pay(order: { total: Money; cardToken: string }) {
            const result = await this.gateway.charge(order.total, order.cardToken);
            if (!result.ok) throw new Error(\`Payment failed: \${result.reason}\`);
            return result.chargeId;
          }
        }
      `, {
        notes: [
          [14, 'الـ id رقم في Paymob و string في Stripe — الـ Adapter بيوحّد.', 'The id is a number in Paymob and a string in Stripe — the Adapter normalizes it.'],
          [21, 'الـ `CheckoutService` بياخد أي `PaymentGateway` — ده بيمهد لـ [[patterns-strategy|Strategy]] و [[patterns-dependency-injection|DI]].', '`CheckoutService` accepts any `PaymentGateway` — this paves the way for [[patterns-strategy|Strategy]] and [[patterns-dependency-injection|DI]].'],
        ],
      }),
      tip(
        'في TypeScript، الـ structural typing بيخلي أي object بنفس الشكل "يطابق" الـ interface. ده بيخلي الـ Adapters الصغيرة ممكن تبقى object literal أو function بدل class: `const gateway: PaymentGateway = { charge: (a, t) => ... }`.',
        'TypeScript\'s structural typing means any object with the right shape "matches" the interface. Small adapters can therefore be an object literal or function rather than a class: `const gateway: PaymentGateway = { charge: (a, t) => ... }`.',
      ),
    ]),
    sec('adapter-php', t('Adapter في PHP و Laravel', 'Adapter in PHP and Laravel'), [
      p(
        'Laravel نفسه مليان adapters: الـ `Storage` بيتكلم مع local disk و S3 و FTP عن طريق Flysystem adapters، والـ `Cache` و `Queue` و `Mail` كلها drivers = adapters ورا contract واحد. إنت بتعمل نفس الحاجة لخدماتك:',
        'Laravel itself is full of adapters: `Storage` talks to the local disk, S3 and FTP via Flysystem adapters, and `Cache`, `Queue` and `Mail` are all drivers = adapters behind one contract. You do the same for your services:',
      ),
      code('php', `
        <?php
        namespace App\\Payments;

        interface PaymentGateway
        {
            public function charge(Money $amount, string $token): ChargeResult;
        }

        final class PaymobAdapter implements PaymentGateway
        {
            public function __construct(private readonly PaymobClient $client) {}

            public function charge(Money $amount, string $token): ChargeResult
            {
                $res = $this->client->pay([
                    'amount_cents' => $amount->minor,
                    'currency'     => $amount->currency,
                    'card_token'   => $token,
                ]);

                return $res['success']
                    ? ChargeResult::success((string) $res['id'])
                    : ChargeResult::declined($res['data.message'] ?? 'Declined');
            }
        }

        // app/Providers/AppServiceProvider.php
        public function register(): void
        {
            $this->app->bind(PaymentGateway::class, fn ($app) => match (config('payments.default')) {
                'stripe' => new StripeAdapter($app->make(\\Stripe\\StripeClient::class)),
                'paymob' => new PaymobAdapter($app->make(PaymobClient::class)),
            });
        }
      `, {
        notes: [
          [11, 'الـ adaptee بيتحقن — والـ container بتاع Laravel هو اللي بيبنيه.', 'The adaptee is injected — Laravel\'s container builds it.'],
          ['30-33', 'اختيار الـ adapter بيحصل في مكان واحد بس (composition root) حسب الـ config.', 'Choosing the adapter happens in exactly one place (the composition root), driven by config.'],
        ],
      }),
      table(
        [t('النوع', 'Kind'), t('إزاي', 'How'), t('ملاحظة', 'Note')],
        [t('Object adapter', 'Object adapter'), t('composition: الـ adapter ماسك instance من الـ adaptee', 'Composition: the adapter holds an adaptee instance'), t('الأشهر والأمرن — يقدر يلف أي subclass', 'Most common and flexible — can wrap any subclass')],
        [t('Class adapter', 'Class adapter'), t('inheritance: `class X extends Adaptee implements Target`', 'Inheritance: `class X extends Adaptee implements Target`'), t('بيربطك بـ class واحدة وبيكشف الـ methods بتاعتها', 'Ties you to one class and leaks its methods')],
      ),
    ]),
    sec('facade', t('الـ Facade: باب واحد لنظام معقد', 'Facade: one door into a complex subsystem'), [
      p(
        'الـ Adapter بيغيّر **شكل** interface. الـ **Facade** بيبسّط **نظام كامل**. مثال: "اعمل order" في الحقيقة يعني: احجز المخزون، احسب الشحن، اخصم الكوبون، ادفع، ابعت إيميل، وسجل في الـ analytics. الـ controller مش المفروض يعرف كل الخطوات دي وترتيبها. الـ Facade بيعرض method واحدة `placeOrder()` وجواها الـ orchestration.',
        'An Adapter changes the **shape** of an interface. A **Facade** simplifies a **whole subsystem**. Example: "place an order" really means: reserve stock, compute shipping, apply the coupon, charge, send an email, and record analytics. The controller should not know all those steps and their order. The Facade exposes one `placeOrder()` method with the orchestration inside.',
      ),
      diagram(`
        classDiagram
          class OrderController
          class OrderFacade {
            +placeOrder(cart: Cart, user: User) Order
          }
          class InventoryService { +reserve(items) Reservation +release(r) void }
          class ShippingService { +quote(address, items) Money }
          class PaymentGateway { <<interface>> +charge(amount, token) ChargeResult }
          class Mailer { +send(mail) void }
          OrderController --> OrderFacade
          OrderFacade --> InventoryService
          OrderFacade --> ShippingService
          OrderFacade --> PaymentGateway
          OrderFacade --> Mailer
      `, t('الـ client بيكلم الـ Facade بس؛ الـ subsystem لسه متاح لو حد محتاج تحكم أدق.', 'The client talks only to the Facade; the subsystem stays available for anyone needing finer control.')),
      code('typescript', `
        export class OrderFacade {
          constructor(
            private inventory: InventoryService,
            private shipping: ShippingService,
            private gateway: PaymentGateway,
            private mailer: Mailer,
            private orders: OrderRepository,
          ) {}

          async placeOrder(cart: Cart, user: User, cardToken: string): Promise<Order> {
            const reservation = await this.inventory.reserve(cart.items);
            try {
              const shippingCost = await this.shipping.quote(user.address, cart.items);
              const total = addMoney(cart.subtotal, shippingCost);
              const charge = await this.gateway.charge(total, cardToken);
              if (!charge.ok) throw new PaymentDeclinedError(charge.reason);

              const order = await this.orders.create({ userId: user.id, total, chargeId: charge.chargeId });
              await this.inventory.commit(reservation);
              this.mailer.send(orderConfirmation(user, order)).catch(console.error); // fire-and-forget
              return order;
            } catch (err) {
              await this.inventory.release(reservation);   // compensate on failure
              throw err;
            }
          }
        }

        // The controller becomes trivial
        app.post('/orders', async (req, res) => {
          const order = await orderFacade.placeOrder(req.body.cart, req.user, req.body.cardToken);
          res.status(201).json(order);
        });
      `, {
        notes: [
          ['11-25', 'الترتيب والـ compensation (release) معرفة مكانها جوه الـ Facade، مش مكررة في كل controller.', 'Ordering and compensation (release) knowledge lives inside the Facade, not duplicated in every controller.'],
          [20, 'الإيميل مش لازم يوقف الـ request — في الإنتاج يتبعت عن طريق queue.', 'Email should not block the request — in production send it via a queue.'],
        ],
      }),
      p(
        'في الـ Frontend نفس الفكرة: Angular service زي `CartFacade` بيخبي NgRx store و HTTP calls ورا `addItem()` و `items$` signal — الـ components ما تعرفش إن فيه store أصلاً. ودي pattern منتشرة جداً في مشاريع Angular الكبيرة.',
        'Same idea on the frontend: an Angular service like `CartFacade` hides the NgRx store and HTTP calls behind `addItem()` and an `items$` signal — components do not even know a store exists. It is a very common pattern in large Angular projects.',
      ),
    ]),
    sec('laravel-facades', t('Laravel Facades مش هي الـ Facade Pattern', 'Laravel Facades are not the Facade pattern'), [
      p(
        'خلي بالك من اللخبطة المشهورة: `Cache::get()` و `Mail::to()` في Laravel اسمها "Facades"، بس هي فعلياً **static proxy** للـ service container. لما تنده `Cache::get(\'k\')`، الـ `__callStatic` بيجيب الـ object الحقيقي من الـ container (`cache`) وينده عليه `get`. هي مش بتبسط subsystem — هي بس syntax مختصر لـ service location.',
        'Beware the famous confusion: `Cache::get()` and `Mail::to()` in Laravel are called "Facades", but they are really a **static proxy** to the service container. When you call `Cache::get(\'k\')`, `__callStatic` resolves the real object from the container (`cache`) and calls `get` on it. They do not simplify a subsystem — they are just short syntax for service location.',
      ),
      code('php', `
        <?php
        // Simplified from Illuminate\\Support\\Facades\\Facade
        abstract class Facade
        {
            public static function __callStatic(string $method, array $args)
            {
                $instance = static::$app->make(static::getFacadeAccessor());
                return $instance->$method(...$args);
            }
        }

        class Cache extends Facade
        {
            protected static function getFacadeAccessor(): string { return 'cache'; }
        }

        // In tests you can swap the underlying object:
        Cache::shouldReceive('get')->with('rates')->andReturn(['USD' => 48.5]);
      `, {
        notes: [
          [7, 'كل call بيروح للـ container — يعني الـ "Facade" مجرد proxy ثابت.', 'Each call goes to the container — the "Facade" is just a static proxy.'],
          [19, '`shouldReceive` بيستبدل الـ instance بـ Mockery mock — عشان كده Laravel Facades قابلة للاختبار.', '`shouldReceive` swaps the instance for a Mockery mock — which is why Laravel Facades are testable.'],
        ],
      }),
      table(
        ['', 'Adapter', t('Facade (GoF)', 'Facade (GoF)'), 'Laravel Facade'],
        [t('الهدف', 'Goal'), t('توافق interface مع interface', 'Make one interface fit another'), t('تبسيط subsystem', 'Simplify a subsystem'), t('وصول static مختصر لـ service', 'Short static access to a service')],
        [t('عدد الـ objects المغلفة', 'Objects wrapped'), t('واحد غالباً', 'Usually one'), t('كتير', 'Many'), t('واحد (من الـ container)', 'One (from the container)')],
        [t('بيضيف behavior؟', 'Adds behavior?'), t('ترجمة بس', 'Translation only'), t('orchestration', 'Orchestration'), t('لا', 'No')],
        [t('مثال', 'Example'), 'Flysystem S3 adapter', '`OrderFacade.placeOrder()`', '`Cache::get()`'],
      ),
      mistake(
        'إنك تعمل Facade بيعرض **كل** methods الـ subsystem (wrapper 1:1). ده مش تبسيط — ده طبقة زيادة. الـ Facade لازم يعرض عمليات **أعلى مستوى** وأقل عدداً من اللي تحته.',
        'Building a Facade that exposes **every** method of the subsystem (a 1:1 wrapper). That is not simplification — it is an extra layer. A Facade must expose **higher-level** and fewer operations than what lies beneath.',
      ),
      mistake(
        'إن الـ Facade يكبر لحد ما يبقى "God object" فيه كل الـ business logic. الـ Facade بينسّق، لكن القواعد نفسها (حساب الخصم مثلاً) مكانها في الـ domain services.',
        'Letting the Facade grow into a "God object" holding all business logic. A Facade coordinates, but the rules themselves (e.g. discount calculation) belong in domain services.',
      ),
      best(
        'لُف أي SDK خارجي بـ Adapter عند حدود النظام (anti-corruption layer): الـ types بتاعة الـ vendor ما تعديش جوه الـ domain، وتغيير الـ provider يبقى ملف واحد + سطر config.',
        'Wrap every third-party SDK in an Adapter at the system boundary (an anti-corruption layer): vendor types never leak into the domain, and switching providers becomes one file plus one config line.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ Adapter بيحل أنهي مشكلة؟', 'What problem does an Adapter solve?'),
      options: [t('إنشاء objects معقدة', 'Creating complex objects'), t('interface موجودة مش متوافقة مع اللي الـ client متوقعه', 'An existing interface is incompatible with what the client expects'), t('إضافة behavior في الـ runtime', 'Adding behavior at runtime'), t('تقليل عدد الـ instances', 'Reducing the number of instances')],
      answer: 1,
      explanation: t('الـ Adapter بيترجم بين Target و Adaptee من غير ما يغير أي واحد فيهم.', 'An Adapter translates between Target and Adaptee without changing either.'),
      difficulty: 'beginner',
    },
    {
      q: t('`OrderFacade.placeOrder()` بينده 5 services. ده أنهي pattern؟', '`OrderFacade.placeOrder()` calls 5 services. Which pattern is this?'),
      options: ['Adapter', 'Facade', 'Proxy', 'Singleton'],
      answer: 1,
      explanation: t('واجهة واحدة مبسطة لـ subsystem فيه أجزاء كتير = Facade.', 'One simplified entry point to a multi-part subsystem = Facade.'),
      difficulty: 'beginner',
    },
    {
      q: t('`Cache::get()` في Laravel تقنياً إيه؟', 'Technically, what is `Cache::get()` in Laravel?'),
      options: [t('GoF Facade بيبسط subsystem', 'A GoF Facade simplifying a subsystem'), t('static proxy بيجيب instance من الـ service container', 'A static proxy that resolves an instance from the service container'), t('static method حقيقية على class الـ cache', 'A real static method on the cache class'), t('Singleton', 'A Singleton')],
      answer: 1,
      explanation: t('`__callStatic` + `getFacadeAccessor()` بيعملوا resolve من الـ container.', '`__callStatic` + `getFacadeAccessor()` resolve from the container.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه object adapter (composition) غالباً أحسن من class adapter (inheritance)؟', 'Why is an object adapter (composition) usually preferred over a class adapter (inheritance)?'),
      options: [t('أسرع', 'It is faster'), t('مش بيكشف methods الـ adaptee وممكن يلف أي implementation', 'It does not leak adaptee methods and can wrap any implementation'), t('PHP ما بتدعمش inheritance', 'PHP lacks inheritance'), t('مفيش فرق', 'No difference')],
      answer: 1,
      explanation: t('composition over inheritance: coupling أقل ومرونة أعلى.', 'Composition over inheritance: lower coupling and more flexibility.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Adapter لخدمات SMS', 'An adapter for SMS providers'),
      difficulty: 'intermediate',
      requirements: [
        t('عرّف `SmsSender { send(to: string, text: string): Promise<{ id: string }> }`', 'Define `SmsSender { send(to: string, text: string): Promise<{ id: string }> }`'),
        t('اكتب `TwilioAdapter` (الـ SDK: `messages.create({ to, from, body })` بيرجع `{ sid }`) و `VonageAdapter` (الـ SDK: `sms.send({ to, from, text })` بيرجع `{ messages: [{ "message-id": string, status: string }] }` و status `"0"` = نجاح)', 'Write `TwilioAdapter` (SDK: `messages.create({ to, from, body })` returns `{ sid }`) and `VonageAdapter` (SDK: `sms.send({ to, from, text })` returns `{ messages: [{ "message-id": string, status: string }] }` where status `"0"` = success)'),
        t('Vonage لازم يرمي error لو الـ status مش `"0"`', 'Vonage must throw when status is not `"0"`'),
      ],
      hints: [t('خلي الـ `from` يتبعت في الـ constructor بتاع كل adapter.', 'Pass `from` into each adapter\'s constructor.')],
      solution: {
        lang: 'typescript',
        code: `export interface SmsSender {
  send(to: string, text: string): Promise<{ id: string }>;
}

interface TwilioLike { messages: { create(p: { to: string; from: string; body: string }): Promise<{ sid: string }> } }
interface VonageLike { sms: { send(p: { to: string; from: string; text: string }):
  Promise<{ messages: { 'message-id': string; status: string; 'error-text'?: string }[] }> } }

export class TwilioAdapter implements SmsSender {
  constructor(private client: TwilioLike, private from: string) {}
  async send(to: string, text: string) {
    const { sid } = await this.client.messages.create({ to, from: this.from, body: text });
    return { id: sid };
  }
}

export class VonageAdapter implements SmsSender {
  constructor(private client: VonageLike, private from: string) {}
  async send(to: string, text: string) {
    const res = await this.client.sms.send({ to, from: this.from, text });
    const msg = res.messages[0];
    if (msg.status !== '0') throw new Error(\`Vonage error: \${msg['error-text'] ?? msg.status}\`);
    return { id: msg['message-id'] };
  }
}`,
      },
      explanation: t(
        'تعريف `TwilioLike` و `VonageLike` كـ interfaces صغيرة بيخليك تختبر الـ adapters بـ fakes من غير الـ SDK الحقيقي.',
        'Declaring `TwilioLike` and `VonageLike` as small interfaces lets you test the adapters with fakes instead of the real SDK.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين Adapter و Facade؟', 'What is the difference between Adapter and Facade?'),
      a: t(
        'Adapter بيخلي interface **موجودة** تطابق interface **متوقعة** — غالباً بيلف object واحد ومش بيضيف functionality. Facade بيعرّف interface **جديدة أبسط** فوق subsystem فيه objects كتير، وبيعمل orchestration. الـ Adapter عن التوافق، والـ Facade عن التبسيط.',
        'An Adapter makes an **existing** interface match an **expected** one — usually wrapping one object and adding no functionality. A Facade defines a **new, simpler** interface over a multi-object subsystem and orchestrates it. Adapter is about compatibility; Facade is about simplification.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الشركة عايزة تبدّل من Paymob لـ Stripe. إزاي تصمم الكود من الأول عشان التغيير يبقى سهل؟', 'The company wants to switch from Paymob to Stripe. How do you design the code upfront so the switch is easy?'),
      a: t(
        'أعرّف `PaymentGateway` interface بلغة الـ domain (Money بالـ minor units، errors موحدة)، وأكتب adapter لكل provider، وأختار الـ implementation في الـ composition root (service provider / DI module) حسب config. الـ webhooks كمان محتاجة adapter يحول payload كل provider لـ domain event موحد. وأكتب contract tests بتتشغل على كل adapter.',
        'Define a `PaymentGateway` interface in domain language (Money in minor units, unified errors), write one adapter per provider, and select the implementation in the composition root (service provider / DI module) from config. Webhooks also need an adapter that converts each provider\'s payload into a unified domain event. Add contract tests that run against every adapter.',
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('إزاي تعمل migration تدريجي (10% من الـ traffic على Stripe)؟', 'How would you migrate gradually (10% of traffic on Stripe)?')],
    },
    {
      q: t('هل Laravel Facades هي الـ GoF Facade pattern؟', 'Are Laravel Facades the GoF Facade pattern?'),
      a: t(
        'لا. هي static proxies للـ service container: `__callStatic` بيعمل resolve للـ binding من `getFacadeAccessor()` وينده الـ method. بتقدم syntax مختصر وقابلة للـ mocking بـ `shouldReceive`، لكنها بتخبي الـ dependencies؛ عشان كده كتير بيفضلوا constructor injection في الـ domain code.',
        'No. They are static proxies to the service container: `__callStatic` resolves the binding named by `getFacadeAccessor()` and forwards the call. They offer terse syntax and are mockable via `shouldReceive`, but they hide dependencies; that is why many prefer constructor injection in domain code.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['patterns-decorator-proxy', 'patterns-strategy', 'patterns-dependency-injection', 'laravel', 'angular'],
  realWorld: [
    t('Flysystem adapters ورا `Storage` في Laravel (local, s3, sftp).', 'Flysystem adapters behind Laravel\'s `Storage` (local, s3, sftp).'),
    t('Angular facade services فوق NgRx store عشان الـ components ما تعرفش الـ store.', 'Angular facade services over the NgRx store so components never touch the store.'),
    t('Adapters للـ payment gateways (Stripe, Paymob, Fawry) والـ SMS providers في التطبيقات المصرية.', 'Adapters for payment gateways (Stripe, Paymob, Fawry) and SMS providers in Egyptian apps.'),
  ],
};
export default lesson;
