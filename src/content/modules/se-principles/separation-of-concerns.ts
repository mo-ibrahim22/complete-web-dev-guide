import { t, p, h, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'se-principles-separation-of-concerns',
  title: t('الـ Separation of Concerns والـ Coupling والـ Cohesion', 'Separation of Concerns, Coupling and Cohesion'),
  summary: t(
    'إزاي تقسم النظام لأجزاء كل جزء مسؤول عن حاجة واحدة، وتقيس جودة التقسيم بالـ coupling والـ cohesion.',
    'How to split a system into parts that each own one concern, and judge the split using coupling and cohesion.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('مبادئ أساسية', 'Core Principles'),
  prerequisites: ['se-principles-clean-code', 'backend-basics'],
  objectives: [
    t('تقسم الـ request handling لـ controller و service و repository بمسؤوليات واضحة', 'Split request handling into controller, service and repository with clear responsibilities'),
    t('تقيس الـ coupling والـ cohesion وتعرف أنواعهم', 'Assess coupling and cohesion and name their types'),
    t('تبني modules ليها public API صغير وتفاصيل مخفية', 'Build modules with a small public API and hidden internals'),
    t('تطبق نفس المبدأ في Angular و React و Laravel و Express', 'Apply the principle in Angular, React, Laravel and Express'),
  ],
  sections: [
    sec('what', t('يعني إيه concern؟', 'What is a concern?'), [
      p(
        'الـ concern هو "اهتمام" أو مسؤولية: الـ HTTP، الـ validation، الـ business rules، الـ persistence، الـ presentation، الـ logging. الـ Separation of Concerns (SoC) — مصطلح Dijkstra — معناه إن كل جزء في الكود يتعامل مع concern واحد بس، فتقدر تفهمه وتغيّره وتختبره لوحده. فكّر في مطعم: الكاشير بياخد الطلب، المطبخ بيطبخ، الديليفري بيوصّل. الكاشير مش بيدخل المطبخ يقلب الأكل، والطباخ مش بيعرف عنوان الزبون.',
        'A concern is an area of responsibility: HTTP, validation, business rules, persistence, presentation, logging. Separation of Concerns (SoC) — a term coined by Dijkstra — means each part of the code deals with one concern, so you can understand, change and test it in isolation. Think of a restaurant: the cashier takes orders, the kitchen cooks, delivery delivers. The cashier never stirs the pot and the cook never needs the customer\'s address.',
      ),
      diagram(`
        flowchart LR
          C["Client"] --> R["Route / Controller<br/>HTTP concern"]
          R --> V["Validation<br/>input shape"]
          R --> S["Service<br/>business rules"]
          S --> Repo["Repository<br/>persistence"]
          Repo --> DB[("Database")]
          S --> N["Notifier<br/>side effects"]
      `, t('كل صندوق بيتغير لسبب مختلف — ده المعنى العملي للـ SoC.', 'Each box changes for a different reason — the practical meaning of SoC.')),
    ]),
    sec('layers', t('مثال: Express route بيعمل كل حاجة', 'Example: an Express route that does everything'), [
      code('typescript', `
        // ❌ Every concern tangled in one handler
        app.post('/orders', async (req, res) => {
          if (!req.body.items?.length) return res.status(400).json({ error: 'No items' });
          const client = await pool.connect();
          const { rows } = await client.query(
            'SELECT id, price, stock FROM products WHERE id = ANY($1)',
            [req.body.items.map((i: any) => i.productId)],
          );
          let total = 0;
          for (const item of req.body.items) {
            const product = rows.find((r) => r.id === item.productId);
            if (product.stock < item.qty) return res.status(409).json({ error: 'Out of stock' });
            total += product.price * item.qty;
          }
          if (total > 5000) total *= 0.95;
          await client.query('INSERT INTO orders (user_id, total) VALUES ($1, $2)', [req.user.id, total]);
          client.release();
          await sendgrid.send({ to: req.user.email, subject: 'Order placed' });
          res.status(201).json({ total });
        });
      `, {
        notes: [
          [3, 'validation جوه الـ HTTP handler.', 'Validation inside the HTTP handler.'],
          ['4-8', 'SQL خام — مستحيل تختبر الـ business rule من غير DB.', 'Raw SQL — impossible to test the business rule without a database.'],
          [15, 'قاعدة الخصم (business) مدفونة بين SQL و HTTP.', 'The discount rule (business) is buried between SQL and HTTP.'],
          [17, 'لو حصل exception فوق، `client.release()` مش هيتنفذ — connection leak.', 'If anything above throws, `client.release()` never runs — a connection leak.'],
        ],
      }),
      code('typescript', `
        // ✅ routes/orders.ts — HTTP concern only
        router.post('/orders', validate(createOrderSchema), async (req, res) => {
          const order = await orderService.placeOrder(req.user.id, req.body.items);
          res.status(201).location(\`/orders/\${order.id}\`).json(order);
        });

        // services/order.service.ts — business rules, no HTTP, no SQL
        export class OrderService {
          constructor(
            private readonly products: ProductRepository,
            private readonly orders: OrderRepository,
            private readonly events: EventBus,
          ) {}

          async placeOrder(userId: string, items: OrderItem[]): Promise<Order> {
            const products = await this.products.findByIds(items.map((i) => i.productId));
            const order = Order.create(userId, items, products); // throws OutOfStockError
            await this.orders.save(order);
            this.events.publish(new OrderPlaced(order.id, userId));
            return order;
          }
        }

        // domain/order.ts — pure rules, trivially unit-testable
        export const BULK_DISCOUNT_THRESHOLD = 5000;
        export function applyBulkDiscount(total: number): number {
          return total > BULK_DISCOUNT_THRESHOLD ? total * 0.95 : total;
        }
      `, {
        notes: [
          ['2-5', 'الـ route بيترجم HTTP لاستدعاء service ويرجّع response — بس.', 'The route translates HTTP into a service call and back — nothing else.'],
          ['9-13', 'الـ service بتاخد dependencies من بره (DI) فتقدر تحط fakes في الـ tests.', 'The service receives dependencies from outside (DI) so tests can pass fakes.'],
          [19, 'الإيميل بقى reaction على event — الـ service مش عارفة SendGrid أصلاً.', 'Email is now a reaction to an event — the service does not even know SendGrid exists.'],
          ['24-27', 'قاعدة business نقية: input → output من غير I/O.', 'A pure business rule: input → output with no I/O.'],
        ],
      }),
      p(
        'نفس التقسيم في Laravel: `FormRequest` للـ validation، الـ Controller رفيع، `OrderService` أو Action class للـ business، Eloquent model أو repository للـ persistence، و Event + Listener (queued) للإيميل. وفي Angular: الـ component للـ presentation، الـ service للـ state والـ API calls. وفي React: components للعرض، custom hooks لمنطق الـ state، وطبقة API (أو TanStack Query) للـ server state.',
        'Laravel follows the same split: a `FormRequest` for validation, a thin controller, an `OrderService` or Action class for business logic, an Eloquent model or repository for persistence, and a queued Event + Listener for email. In Angular: components for presentation, services for state and API calls. In React: components for rendering, custom hooks for state logic, and an API layer (or TanStack Query) for server state.',
      ),
    ]),
    sec('coupling', t('الـ Coupling: قد إيه الأجزاء معتمدة على بعض', 'Coupling: how much parts depend on each other'), [
      p(
        'الـ coupling هو درجة اعتماد module على تفاصيل module تاني. الـ coupling العالي معناه إن تغيير في مكان بيجبرك تغيّر في أماكن تانية (shotgun surgery). مش هدفنا صفر coupling — ده مستحيل — هدفنا coupling **قليل وعلى حاجات مستقرة** (interfaces، contracts) مش على تفاصيل.',
        'Coupling is the degree to which one module depends on another\'s details. High coupling means a change in one place forces changes elsewhere (shotgun surgery). The goal is not zero coupling — that is impossible — but coupling that is **low and on stable things** (interfaces, contracts), not details.',
      ),
      table(
        [t('النوع (من الأسوأ للأحسن)', 'Type (worst → best)'), t('المعنى', 'Meaning'), t('مثال', 'Example')],
        ['Content', t('module بيعدّل الـ internals بتاعة module تاني', 'A module reaches into another\'s internals'), t('`order._items.push(x)` من بره', '`order._items.push(x)` from outside')],
        ['Common', t('مشاركة global state', 'Shared global mutable state'), t('`window.currentUser` بيعدّله أي حد', '`window.currentUser` mutated by anyone')],
        ['Control', t('تبعت flag يتحكم في منطق التاني', 'Passing a flag that steers the other\'s logic'), t('`save(user, true /* skipValidation */)`', '`save(user, true /* skipValidation */)`')],
        ['Stamp', t('تبعت object كامل وهو محتاج field واحد', 'Passing a whole structure when one field is needed'), t('`formatName(user)` محتاج `user.name` بس', '`formatName(user)` only needs `user.name`')],
        ['Data', t('تبعت الـ data اللي محتاجها بالظبط', 'Passing exactly the data needed'), t('`formatName(firstName, lastName)`', '`formatName(firstName, lastName)`')],
      ),
      h('Coupling مستخبي', 'Hidden coupling'),
      ul(
        ['Temporal coupling: لازم تنادي `init()` قبل `run()` وإلا يحصل crash — الحل constructor يعمل الـ init أو builder.', 'Temporal coupling: you must call `init()` before `run()` or it crashes — fix with a constructor that initializes, or a builder.'],
        ['Shared database: خدمتين بيقروا نفس الجدول — أي تغيير في الـ schema بيكسر الاتنين.', 'Shared database: two services reading the same table — any schema change breaks both.'],
        ['Format coupling: الـ frontend بيعمل parse لرسالة error نصية من الـ backend بدل error code.', 'Format coupling: the frontend parses a backend error message string instead of an error code.'],
      ),
    ]),
    sec('cohesion', t('الـ Cohesion: قد إيه اللي جوه الـ module بيخص بعض', 'Cohesion: how related the inside of a module is'), [
      p(
        'الـ cohesion هو قد إيه العناصر جوه module واحد بتشتغل لنفس الهدف. الـ cohesion العالي = كل حاجة في الـ module بتتغير مع بعض ولنفس السبب. القاعدة الذهبية: **low coupling, high cohesion**. لاحظ إنهم مرتبطين: لما الـ cohesion يقل، الحاجات اللي المفروض تبقى مع بعض بتتوزع على modules كتير، فالـ coupling بيزيد.',
        'Cohesion is how strongly the elements inside one module serve a single purpose. High cohesion = everything in the module changes together for the same reason. The golden rule: **low coupling, high cohesion**. They are linked: when cohesion drops, things that belong together scatter across modules, and coupling rises.',
      ),
      table(
        [t('النوع', 'Type'), t('الوصف', 'Description'), t('الحكم', 'Verdict')],
        ['Coincidental', t('حاجات مالهاش علاقة: `Utils.php`', 'Unrelated things lumped together: `Utils.php`'), t('أسوأ حاجة', 'Worst')],
        ['Logical', t('نفس "النوع" بس مختلفين: `AllValidators`', 'Same category but unrelated: `AllValidators`'), t('ضعيف', 'Weak')],
        ['Temporal', t('بيحصلوا في نفس الوقت: `onStartup()`', 'Run at the same time: `onStartup()`'), t('ضعيف', 'Weak')],
        ['Sequential', t('output واحد input للتاني', 'Output of one feeds the next'), t('كويس', 'Good')],
        ['Functional', t('كله بيخدم مهمة واحدة: `PasswordHasher`', 'Everything serves one task: `PasswordHasher`'), t('الأفضل', 'Best')],
      ),
      code('text', `
        ❌ Layer-first (low cohesion per feature)     ✅ Feature-first (high cohesion)
        src/                                          src/
          controllers/ OrderController.ts             orders/
          services/    OrderService.ts                  order.routes.ts
          models/      Order.ts                         order.service.ts
          validators/  orderValidator.ts                order.model.ts
          (repeat for users, products, ...)             order.schema.ts
                                                        index.ts   ← public API
                                                      users/ ...
      `, {
        notes: [
          [1, 'في الـ layer-first، feature واحدة متفرقة على 4 فولدرات.', 'In layer-first, one feature is spread over four folders.'],
          [8, '`index.ts` بيصدّر اللي مسموح لباقي التطبيق يستخدمه بس — الباقي internal.', '`index.ts` exports only what the rest of the app may use — everything else is internal.'],
        ],
      }),
    ]),
    sec('modularity', t('الـ Modularity: حدود واضحة و public API صغير', 'Modularity: clear boundaries and a small public API'), [
      p(
        'الـ module الكويس زي الصندوق الأسود: ليه public API صغير وثابت، والـ implementation مخفي ويتغير براحته. ده "information hiding" (David Parnas): بتخبي القرارات اللي ممكن تتغير ورا interface. في TypeScript ده بيبان في الـ barrel file والـ `#private` fields، وفي PHP بـ `private` و `final` و namespaces، وفي Angular بالـ standalone components اللي بتعمل import للي محتاجاه بس.',
        'A good module is a black box: a small, stable public API with a hidden implementation free to change. This is information hiding (David Parnas): hide decisions likely to change behind an interface. In TypeScript it shows in barrel files and `#private` fields; in PHP in `private`, `final` and namespaces; in Angular in standalone components importing only what they need.',
      ),
      code('typescript', `
        // orders/index.ts — the ONLY file other features may import from
        export { OrderService } from './order.service';
        export type { Order, OrderItem } from './order.model';
        // NOT exported: OrderRepository, pricing helpers, SQL mappers

        // eslint.config.js — enforce the boundary automatically
        import boundaries from 'eslint-plugin-boundaries';
        export default [{
          plugins: { boundaries },
          rules: {
            'no-restricted-imports': ['error', { patterns: ['**/orders/*', '!**/orders/index'] }],
          },
        }];
      `, {
        notes: [
          ['2-3', 'الـ public API: service و types بس.', 'The public API: a service and types only.'],
          ['10', 'أي import لملف داخلي في orders بيفشّل الـ lint — الحدود بتتفرض مش بتتمنى.', 'Any import of an internal orders file fails lint — boundaries are enforced, not hoped for.'],
        ],
      }),
      tip(
        'في Nx monorepo بتقدر تحط tags على الـ libraries (`scope:orders`, `type:ui`) وقاعدة `@nx/enforce-module-boundaries` بتمنع الـ imports الممنوعة.',
        'In an Nx monorepo you can tag libraries (`scope:orders`, `type:ui`) and the `@nx/enforce-module-boundaries` rule blocks forbidden imports.',
      ),
      mistake(
        'الـ "fat controller" في Laravel: controller فيه 400 سطر query و business logic و mail. وعكسه الـ "anemic over-layering": 6 layers لـ CRUD بسيط كل layer بتنادي اللي بعدها وبس.',
        'The Laravel "fat controller": 400 lines of queries, business logic and mail in a controller. Its opposite is anemic over-layering: six layers for simple CRUD where each layer just forwards to the next.',
      ),
      best(
        'قسّم حسب الـ feature الأول (cohesion)، وجوه كل feature افصل الـ concerns (HTTP / domain / persistence). وخلي الـ dependencies رايحة ناحية الـ domain مش العكس — ده مقدمة لـ [[se-principles-solid]] (DIP) و [[backend-arch]] (clean/hexagonal).',
        'Split by feature first (cohesion), then separate concerns inside each feature (HTTP / domain / persistence). Keep dependencies pointing toward the domain, not away from it — a preview of [[se-principles-solid]] (DIP) and [[backend-arch]] (clean/hexagonal).',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('function بتستقبل `user` كامل بس بتستخدم `user.email` بس. ده نوع coupling إيه؟', 'A function receives the whole `user` but only uses `user.email`. Which coupling type is this?'),
      options: [t('Content', 'Content'), t('Stamp', 'Stamp'), t('Data', 'Data'), t('Common', 'Common')],
      answer: 1,
      explanation: t('Stamp coupling: بتعتمد على structure أكبر من اللي محتاجه، فأي تغيير في `User` ممكن يأثر.', 'Stamp coupling: depending on a larger structure than needed, so changes to `User` can ripple.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ملف `helpers.php` فيه date formatting و PDF generation و SMS sending. الـ cohesion هنا؟', 'A `helpers.php` file contains date formatting, PDF generation and SMS sending. Its cohesion is?'),
      options: [t('Functional', 'Functional'), t('Sequential', 'Sequential'), t('Coincidental', 'Coincidental'), t('Communicational', 'Communicational')],
      answer: 2,
      explanation: t('حاجات مالهاش أي علاقة متجمعة بالصدفة — أضعف cohesion.', 'Unrelated things grouped by accident — the weakest cohesion.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه نطلع business rule من الـ controller لـ pure function؟', 'Why extract a business rule from a controller into a pure function?'),
      options: [
        t('عشان يبقى أسرع', 'To make it faster'),
        t('عشان تقدر تختبره وتعيد استخدامه من غير HTTP أو DB', 'So it can be tested and reused without HTTP or a database'),
        t('عشان Express بيطلب كده', 'Because Express requires it'),
        t('عشان نقلل عدد الملفات', 'To reduce the number of files'),
      ],
      answer: 1,
      explanation: t('الـ business rule بقى معزول عن الـ concerns التانية، فالـ unit test بقى سطرين وممكن تستخدمه من CLI أو queue job.', 'The rule is isolated from other concerns, so its unit test is two lines and it can be reused from a CLI or queue job.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('فصّل Laravel controller سمين', 'Split a fat Laravel controller'),
      difficulty: 'intermediate',
      requirements: [
        t('controller بيعمل validation يدوي وبيحسب خصم وبيعمل create وبيبعت mail', 'A controller does manual validation, computes a discount, creates the record and sends mail'),
        t('انقل الـ validation لـ FormRequest، والمنطق لـ Action class، والإيميل لـ queued listener', 'Move validation to a FormRequest, logic to an Action class, and email to a queued listener'),
        t('الـ controller ما يزيدش عن 5 سطور', 'Keep the controller under five lines'),
      ],
      hints: [t('استخدم `OrderPlaced::dispatch($order)` و listener بيعمل `implements ShouldQueue`', 'Use `OrderPlaced::dispatch($order)` and a listener that `implements ShouldQueue`')],
      expected: t('controller رفيع، Action قابل للاختبار، وlistener مستقل.', 'A thin controller, a testable Action and an independent listener.'),
      solution: {
        lang: 'php',
        code: `<?php
// app/Http/Requests/StoreOrderRequest.php
final class StoreOrderRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.qty' => ['required', 'integer', 'min:1'],
        ];
    }
}

// app/Actions/PlaceOrder.php — business rules only
final class PlaceOrder
{
    public function __invoke(User $user, array $items): Order
    {
        return DB::transaction(function () use ($user, $items) {
            $order = $user->orders()->create(['total' => 0]);
            $total = 0;
            foreach ($items as $item) {
                $product = Product::lockForUpdate()->findOrFail($item['product_id']);
                if ($product->stock < $item['qty']) {
                    throw new OutOfStockException($product);
                }
                $product->decrement('stock', $item['qty']);
                $order->lines()->create(['product_id' => $product->id, 'qty' => $item['qty'], 'price' => $product->price]);
                $total += $product->price * $item['qty'];
            }
            $order->update(['total' => $total > 5000 ? $total * 0.95 : $total]);
            OrderPlaced::dispatch($order);
            return $order;
        });
    }
}

// app/Http/Controllers/OrderController.php — HTTP only
final class OrderController
{
    public function store(StoreOrderRequest $request, PlaceOrder $placeOrder): JsonResponse
    {
        $order = $placeOrder($request->user(), $request->validated('items'));
        return (new OrderResource($order))->response()->setStatusCode(201);
    }
}

// app/Listeners/SendOrderConfirmation.php — side effect, queued
final class SendOrderConfirmation implements ShouldQueue
{
    public function handle(OrderPlaced $event): void
    {
        Mail::to($event->order->user)->send(new OrderConfirmationMail($event->order));
    }
}`,
      },
      explanation: t(
        'كل class بيتغير لسبب واحد: قواعد الـ input، قواعد الـ business، شكل الـ HTTP، أو قناة الإشعار. والـ transaction مع `lockForUpdate` بتمنع إن اتنين يشتروا آخر قطعة في نفس اللحظة.',
        'Each class changes for one reason: input rules, business rules, HTTP shape or notification channel. The transaction with `lockForUpdate` prevents two buyers from taking the last unit simultaneously.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح "low coupling, high cohesion" ومثال من شغلك.', 'Explain "low coupling, high cohesion" with an example from your work.'),
      a: t(
        'Cohesion عالي: كل حاجة جوه الـ module بتخدم نفس الهدف وبتتغير مع بعض (مثلاً `payments/` فيه الـ gateway adapter والـ webhook handler والـ refund logic). Coupling قليل: باقي التطبيق بيكلم `payments` من خلال `PaymentService` interface بس، فتغيير الـ gateway من Paymob لـ Stripe مش بيلمس الـ orders.',
        'High cohesion: everything in the module serves one purpose and changes together (e.g. `payments/` holds the gateway adapter, webhook handler and refund logic). Low coupling: the rest of the app talks to payments only through a `PaymentService` interface, so switching from Paymob to Stripe never touches orders.',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي تفرض حدود الـ modules في الـ CI؟', 'How do you enforce module boundaries in CI?')],
      mistakes: [t('إنك تقول إن الهدف صفر coupling.', 'Claiming the goal is zero coupling.')],
    },
    {
      q: t('تختار layer-first ولا feature-first folder structure؟', 'Do you choose layer-first or feature-first folder structure?'),
      a: t(
        'للمشاريع الصغيرة الـ layer-first (اللي الـ frameworks بتولده) مقبول. لما المشروع يكبر، feature-first أحسن: الـ cohesion أعلى، الـ PR بيلمس فولدر واحد، وتقدر تفصل feature لـ service بعدين. ممكن تمزج: features بره وlayers جوه كل feature.',
        'For small projects, layer-first (what frameworks scaffold) is fine. As the project grows, feature-first wins: higher cohesion, PRs touch one folder, and a feature can later be extracted into a service. You can mix: features outside, layers inside each feature.',
      ),
      level: 'mid',
      kind: 'system-design',
      followUps: [t('إزاي تتعامل مع الكود المشترك بين features؟', 'How do you handle code shared between features?')],
      mistakes: [t('رأي مطلق من غير ما تربطه بحجم المشروع.', 'An absolute opinion not tied to project size.')],
    },
  ],
  related: ['se-principles-solid', 'patterns-repository', 'backend-arch', 'express', 'laravel', 'fe-arch'],
  realWorld: [
    t('الـ Laravel Action classes (زي في Laravel Jetstream/Fortify) بتفصل الـ business عن الـ controllers.', 'Laravel Action classes (as in Jetstream/Fortify) separate business logic from controllers.'),
    t('Nx module boundaries في monorepos الشركات الكبيرة.', 'Nx module boundaries in large-company monorepos.'),
    t('الـ smart vs presentational components في Angular و React.', 'Smart vs presentational components in Angular and React.'),
  ],
};
export default lesson;
