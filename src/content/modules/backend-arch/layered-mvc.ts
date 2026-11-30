import { t, p, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'backend-arch-layered-mvc',
  title: t('الـ Layered Architecture و MVC', 'Layered Architecture and MVC'),
  summary: t(
    'أشهر طريقة لتنظيم الكود جوه الـ backend: طبقات Presentation و Application و Domain و Data، وإزاي الـ MVC بيركب فوقها في Express و Laravel.',
    'The most common way to organise backend code: presentation, application, domain and data layers, and how MVC fits on top in Express and Laravel.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  prerequisites: ['backend-arch-monolith-microservices', 'express', 'laravel'],
  objectives: [
    t('تشرح مسؤولية كل layer وقاعدة الاعتماد بينهم', 'Explain each layer responsibility and the dependency rule between them'),
    t('تفرق بين MVC كـ UI pattern والـ layered architecture كـ system structure', 'Distinguish MVC as a UI pattern from layered architecture as a system structure'),
    t('تبني نفس الـ endpoint بطبقات في Express و Laravel', 'Build the same endpoint with layers in Express and Laravel'),
    t('تكتشف الـ fat controller والـ anemic service وتصلحهم', 'Detect and fix fat controllers and pass-through services'),
  ],
  sections: [
    sec('what', t('يعني إيه Layered Architecture؟', 'What is layered architecture?'), [
      p(
        "الـ layered (أو n-tier) architecture بتقسم الكود لطبقات أفقية، كل طبقة ليها مسؤولية واحدة، وكل طبقة **بتعتمد بس على اللي تحتها**. زي البنك: الكاشير (presentation) بياخد الطلب ويتأكد من الورق، المدير (application) بيقرر الخطوات، قوانين البنك (domain) بتحدد المسموح، والخزنة والسيستم (data) بيخزنوا الفلوس. الكاشير مبيفتحش الخزنة بنفسه.",
        "Layered (n-tier) architecture splits code into horizontal layers, each with one responsibility, and each layer **depends only on the layer beneath it**. Like a bank: the teller (presentation) takes the request and checks the paperwork, the manager (application) orchestrates the steps, bank rules (domain) define what is allowed, and the vault and core system (data) store the money. The teller never opens the vault directly.",
      ),
      diagram(t(`
        flowchart TB
          C["Client: Browser أو Mobile"] --> P
          subgraph P["Presentation Layer"]
            R["Routes + Controllers + Validation"]
          end
          P --> A
          subgraph A["Application / Service Layer"]
            S["Use cases: PlaceOrder, RegisterUser"]
          end
          A --> D
          subgraph D["Domain Layer"]
            E["Entities + business rules"]
          end
          A --> I
          subgraph I["Data Access Layer"]
            RP["Repositories / ORM"]
          end
          I --> DB[("Database")]
      `, `
        flowchart TB
          C["Client: browser or mobile"] --> P
          subgraph P["Presentation Layer"]
            R["Routes + Controllers + Validation"]
          end
          P --> A
          subgraph A["Application / Service Layer"]
            S["Use cases: PlaceOrder, RegisterUser"]
          end
          A --> D
          subgraph D["Domain Layer"]
            E["Entities + business rules"]
          end
          A --> I
          subgraph I["Data Access Layer"]
            RP["Repositories / ORM"]
          end
          I --> DB[("Database")]
      `), t('الاعتماد دايماً لتحت: الـ controller ميعرفش SQL', 'Dependencies point downward: controllers never know SQL')),
      table(
        [t('الطبقة', 'Layer'), t('مسؤوليتها', 'Responsibility'), t('ممنوع عليها', 'Must not')],
        ['Presentation', t('HTTP parsing، validation شكلية، status codes، serialization', 'HTTP parsing, input validation, status codes, serialization'), t('تحتوي business rules أو SQL', 'Contain business rules or SQL')],
        ['Application', t('تنسيق الـ use case، الـ transactions، الـ authorization، إرسال events', 'Orchestrate the use case, transactions, authorization, dispatch events'), t('تعرف حاجة عن `req`/`res`', 'Know about `req`/`res`')],
        ['Domain', t('القواعد: «مينفعش تلغي order اتشحن»', 'Rules: "a shipped order cannot be cancelled"'), t('تعتمد على framework أو DB', 'Depend on a framework or DB')],
        ['Data Access', t('queries، mapping، caching للـ reads', 'Queries, mapping, read caching'), t('تاخد قرارات business', 'Make business decisions')],
      ),
    ]),
    sec('mvc', t('MVC: فين مكانه؟', 'MVC: where does it fit?'), [
      p(
        "الـ MVC (Model-View-Controller) أصلاً pattern لتنظيم الـ **UI**: الـ Model فيه الـ data والـ state، الـ View بيعرض، والـ Controller بيستقبل الـ input ويحدث الـ Model. في frameworks زي Laravel، الـ View ممكن تكون Blade أو JSON (API Resource). المشكلة إن ناس كتير بتفتكر إن MVC = architecture كاملة، فتحط كل الـ logic في الـ Controller أو الـ Model. الصح إن MVC هو **الـ presentation layer** بتاعك، وتحته لسه محتاج service و domain و data layers.",
        "MVC (Model-View-Controller) is originally a pattern for organising the **UI**: the Model holds data/state, the View renders, the Controller receives input and updates the Model. In frameworks like Laravel the View may be Blade or JSON (API Resources). The trap is treating MVC as a complete architecture and stuffing all logic into Controllers or Models. In practice MVC is your **presentation layer**; you still need service, domain and data layers beneath it.",
      ),
      diagram(`
        sequenceDiagram
          participant U as Client
          participant C as Controller
          participant S as OrderService
          participant M as Model / Repository
          participant V as View or JSON Resource
          U->>C: POST /orders
          C->>C: validate input
          C->>S: placeOrder(dto)
          S->>M: load cart, save order
          M-->>S: Order
          S-->>C: Order
          C->>V: render(order)
          V-->>U: 201 Created + body
      `, t('رحلة الـ request جوه MVC + service layer', 'Request journey through MVC plus a service layer')),
    ]),
    sec('express', t('مثال كامل في Express', 'A complete Express example'), [
      p("هنبني `POST /orders` بطبقات واضحة. لاحظ إن كل ملف صغير وبيعمل حاجة واحدة.", "We build `POST /orders` with clear layers. Notice each file is small and does one thing."),
      code('typescript', `
        // src/orders/orders.controller.ts  — Presentation
        import { z } from 'zod';
        import type { Request, Response, NextFunction } from 'express';
        import { OrderService } from './order.service';

        const PlaceOrderBody = z.object({
          items: z.array(z.object({ productId: z.string().uuid(), qty: z.number().int().positive() })).min(1),
        });

        export const ordersController = (service: OrderService) => ({
          async create(req: Request, res: Response, next: NextFunction) {
            try {
              const body = PlaceOrderBody.parse(req.body);
              const order = await service.placeOrder(req.user!.id, body.items);
              res.status(201).json({ id: order.id, total: order.totalCents / 100, status: order.status });
            } catch (err) {
              next(err);
            }
          },
        });
      `, {
        notes: [
          [6, 'الـ validation الشكلية (types، required) مكانها هنا في الـ presentation.', 'Shape validation (types, required) belongs in presentation.'],
          [14, 'الـ controller بيبعت data نضيفة للـ service — مش `req` نفسه.', 'The controller passes clean data to the service — never `req` itself.'],
          [15, 'الـ serialization (cents → currency) قرار presentation.', 'Serialization (cents to currency) is a presentation concern.'],
          [17, 'الأخطاء بتروح لـ error middleware مركزي يحولها لـ status codes.', 'Errors go to a central error middleware that maps them to status codes.'],
        ],
      }),
      code('typescript', `
        // src/orders/order.service.ts  — Application
        export class OrderService {
          constructor(
            private readonly orders: OrderRepository,
            private readonly products: ProductRepository,
            private readonly db: TransactionRunner,
            private readonly events: EventBus,
          ) {}

          async placeOrder(userId: string, items: { productId: string; qty: number }[]) {
            return this.db.transaction(async (tx) => {
              const products = await this.products.findManyForUpdate(tx, items.map((i) => i.productId));
              const order = Order.create(userId, items, products); // domain rules live in Order
              await this.orders.save(tx, order);
              await this.events.publishAfterCommit(tx, { type: 'order.placed', orderId: order.id });
              return order;
            });
          }
        }
      `, {
        notes: [
          [3, 'الـ dependencies جاية من برا (constructor injection) — هنشرحها في [[backend-arch-repository-di]].', 'Dependencies come from outside (constructor injection) — see [[backend-arch-repository-di]].'],
          [11, 'الـ service بيحدد حدود الـ transaction.', 'The service defines the transaction boundary.'],
          [12, '`FOR UPDATE` بيقفل صفوف المنتجات عشان اتنين ميشتروش آخر قطعة.', '`FOR UPDATE` locks product rows so two buyers cannot take the last unit.'],
          [13, 'القاعدة «الكمية لازم تكون متاحة» جوه الـ domain object مش هنا.', 'The rule "quantity must be in stock" lives in the domain object, not here.'],
        ],
      }),
      code('text', `
        src/
          orders/
            orders.routes.ts        # router.post('/', auth, controller.create)
            orders.controller.ts    # presentation
            order.service.ts        # application
            order.entity.ts         # domain (Order.create, cancel rules)
            order.repository.ts     # data access (Prisma/Knex/SQL)
          shared/
            http/error-handler.ts
            db/transaction.ts
      `, { title: t('هيكل الفولدرات (by feature ثم by layer)', 'Folder layout (by feature, then by layer)') }),
      tip("نظم الفولدرات **by feature** (orders, users) وجوه كل feature بالـ layers. التنظيم by layer على مستوى المشروع كله (controllers/ services/ models/) بيبعتر الـ feature الواحدة على 5 فولدرات.", "Organise folders **by feature** (orders, users) and by layer inside each feature. Project-wide by-layer folders (controllers/, services/, models/) scatter one feature across five directories."),
    ]),
    sec('laravel', t('نفس الفكرة في Laravel', 'The same idea in Laravel'), [
      code('php', `
        // app/Http/Requests/PlaceOrderRequest.php — Presentation (validation)
        final class PlaceOrderRequest extends FormRequest
        {
            public function rules(): array
            {
                return [
                    'items' => ['required', 'array', 'min:1'],
                    'items.*.product_id' => ['required', 'uuid', 'exists:products,id'],
                    'items.*.qty' => ['required', 'integer', 'min:1'],
                ];
            }
        }

        // app/Http/Controllers/OrderController.php — Presentation
        final class OrderController extends Controller
        {
            public function store(PlaceOrderRequest $request, PlaceOrder $placeOrder): OrderResource
            {
                $order = $placeOrder->handle($request->user(), $request->validated('items'));
                return new OrderResource($order); // 201 when a model was just created
            }
        }

        // app/Actions/PlaceOrder.php — Application (use case)
        final class PlaceOrder
        {
            public function handle(User $user, array $items): Order
            {
                return DB::transaction(function () use ($user, $items) {
                    $products = Product::whereIn('id', array_column($items, 'product_id'))
                        ->lockForUpdate()->get()->keyBy('id');
                    $order = Order::placeFor($user, $items, $products); // domain rules
                    OrderPlaced::dispatch($order); // listeners can be ShouldQueue + afterCommit
                    return $order;
                });
            }
        }
      `, {
        notes: [
          [2, 'الـ FormRequest بيعمل validation و authorization قبل ما الـ controller يشتغل.', 'FormRequest runs validation and authorization before the controller executes.'],
          [18, 'Laravel بيعمل inject للـ `PlaceOrder` action من الـ service container تلقائياً.', 'Laravel auto-injects the `PlaceOrder` action from the service container.'],
          [21, 'API Resource = الـ View في MVC لما الـ output يكون JSON.', 'An API Resource is the View in MVC when output is JSON.'],
          [30, '`lockForUpdate()` هي نفسها `SELECT ... FOR UPDATE`.', '`lockForUpdate()` maps to `SELECT ... FOR UPDATE`.'],
          [32, 'منطق «الطلب صالح ولا لأ» جوه method على الـ Model أو domain class.', 'The "is this order valid" logic lives in a method on the model or a domain class.'],
        ],
        output: `
          HTTP/1.1 201 Created
          {"data":{"id":"9b1c...","total":350.0,"status":"pending"}}
        `,
      }),
      p(
        "الـ Action class (أو Service) هي الـ application layer في Laravel. الـ Eloquent Model بيلعب دورين: domain entity و data access (Active Record). ده مقبول جداً في أغلب التطبيقات؛ لو الـ domain بقى معقد جداً، ساعتها بتفصلهم ([[backend-arch-clean-hexagonal]]).",
        "Action (or Service) classes are Laravel's application layer. The Eloquent model plays two roles: domain entity and data access (Active Record). That is perfectly fine for most apps; when the domain gets very complex you separate them ([[backend-arch-clean-hexagonal]]).",
      ),
    ]),
    sec('variants', t('Strict مقابل Relaxed layering وإمتى تستخدمه', 'Strict vs relaxed layering and when to use it'), [
      ul(
        ["**Strict layering**: كل layer تكلم اللي تحتها مباشرة بس. أنضف، بس بيعمل pass-through code كتير.", "**Strict layering**: each layer calls only the one directly below. Cleaner, but produces lots of pass-through code."],
        ["**Relaxed layering**: مسموح تتخطى layer (الـ service تستخدم الـ ORM مباشرة). عملي أكتر وده اللي أغلب تطبيقات Laravel/Express بتعمله.", "**Relaxed layering**: a layer may skip one below (the service uses the ORM directly). More pragmatic; it is what most Laravel/Express apps do."],
      ),
      table(
        [t('الموقف', 'Situation'), t('القرار', 'Decision')],
        [t('CRUD admin panel بسيط', 'Simple CRUD admin panel'), t('MVC + Eloquent/Prisma مباشرة، من غير service layer', 'MVC with Eloquent/Prisma directly, no service layer')],
        [t('API فيه business rules متوسطة', 'API with moderate business rules'), t('Layered: controller → action/service → ORM', 'Layered: controller → action/service → ORM')],
        [t('domain معقد (تأمين، بنوك، لوجستيات)', 'Complex domain (insurance, banking, logistics)'), t('Clean/Hexagonal + DDD', 'Clean/Hexagonal plus DDD')],
      ),
      p("الـ layered architecture هي نقطة البداية الطبيعية للي اتعلمه في [[express|Express]] و [[laravel|Laravel]]، وهي أساس الـ patterns زي Repository و Service Layer من [[patterns|Design Patterns]].", "Layered architecture is the natural next step from [[express|Express]] and [[laravel|Laravel]], and the foundation for Repository and Service Layer from [[patterns|Design Patterns]]."),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake("**Fat controller**: controller فيه 300 سطر: validation و queries و إرسال emails و حساب خصومات. مينفعش تعيد استخدامه من CLI command أو queue job، وصعب تختبره.", "**Fat controller**: 300-line controllers doing validation, queries, emails and discount calculations. They cannot be reused from a CLI command or queue job and are hard to test."),
      mistake("**Anemic pass-through service**: كل method في الـ service بتنادي الـ repository بنفس الـ arguments ومبتعملش أي حاجة. لو مفيش logic، متعملش layer.", "**Anemic pass-through services**: every service method just forwards the same arguments to a repository. If there is no logic, do not add the layer."),
      mistake("تبعت `req` أو `Request` لجوه الـ service. كده الـ service بقى مربوط بـ HTTP ومش هتعرف تناديه من job.", "Passing `req` or `Request` into the service. Now the service is coupled to HTTP and cannot be called from a job."),
      best("الـ controller المثالي: parse → call use case → map result لـ response. 10–20 سطر.", "An ideal controller: parse → call use case → map result to response. 10–20 lines."),
      best("حط الـ transaction boundary في الـ application layer، والـ invariants في الـ domain، والـ SQL في الـ data layer.", "Put transaction boundaries in the application layer, invariants in the domain, SQL in the data layer."),
    ]),
  ],
  quiz: [
    {
      q: t('فين المكان الصح لقاعدة «مينفعش تلغي order حالته shipped»؟', 'Where should the rule "a shipped order cannot be cancelled" live?'),
      options: [t('في الـ controller', 'In the controller'), t('في الـ domain (Order entity/model)', 'In the domain (Order entity/model)'), t('في الـ route file', 'In the route file'), t('في الـ migration', 'In the migration')],
      answer: 1,
      explanation: t('دي business invariant؛ لازم تتطبق مهما كان مصدر الطلب (HTTP، CLI، job)، فمكانها الـ domain.', 'It is a business invariant that must hold regardless of entry point (HTTP, CLI, job), so it belongs in the domain.'),
      difficulty: 'beginner',
    },
    {
      q: t('في Laravel API، إيه اللي بيلعب دور الـ View في MVC؟', 'In a Laravel API, what plays the View role in MVC?'),
      options: [t('الـ Migration', 'The migration'), t('الـ Middleware', 'Middleware'), t('الـ API Resource', 'The API Resource'), t('الـ Service Provider', 'The service provider')],
      answer: 2,
      explanation: t('الـ API Resource بيحدد شكل الـ JSON اللي راجع — ده عرض.', 'An API Resource defines the shape of returned JSON — that is presentation.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه تمرير `req` للـ service فكرة وحشة؟', 'Why is passing `req` into a service a bad idea?'),
      options: [t('بيبطأ الـ request', 'It slows the request'), t('بيربط الـ application layer بالـ HTTP فمتقدرش تعيد استخدامه', 'It couples the application layer to HTTP, preventing reuse'), t('Express مبيسمحش', 'Express forbids it'), t('بيكسر الـ JSON', 'It breaks JSON')],
      answer: 1,
      explanation: t('الـ use case لازم يشتغل من queue job أو CLI أو test من غير HTTP.', 'A use case must run from a queue job, CLI or test without HTTP.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('فكّك fat controller', 'Refactor a fat controller'),
      difficulty: 'intermediate',
      requirements: [
        t('Controller بيعمل: validate، يحسب خصم 10% لو الـ total فوق 1000، يحفظ الـ order، يبعت email', 'A controller validates, applies 10% discount above 1000, saves the order and sends an email'),
        t('قسمه لـ FormRequest/zod schema، و use case، و domain method للخصم، و queued listener للـ email', 'Split it into a FormRequest/zod schema, a use case, a domain method for discount, and a queued listener for email'),
      ],
      hints: [t('الخصم قاعدة business → domain', 'The discount is a business rule → domain'), t('الـ email side effect → event + listener', 'Email is a side effect → event plus listener')],
      expected: t('Controller أقل من 15 سطر، والخصم يتختبر بـ unit test من غير DB.', 'A controller under 15 lines and a discount testable by a unit test without a DB.'),
      solution: {
        lang: 'php',
        code: `final class Order extends Model
{
    public function applyVolumeDiscount(): void
    {
        if ($this->subtotal_cents > 100_000) {
            $this->discount_cents = intdiv($this->subtotal_cents, 10);
        }
        $this->total_cents = $this->subtotal_cents - $this->discount_cents;
    }
}

final class PlaceOrder
{
    public function handle(User $user, array $items): Order
    {
        return DB::transaction(function () use ($user, $items) {
            $order = Order::draftFor($user, $items);
            $order->applyVolumeDiscount();
            $order->save();
            OrderPlaced::dispatch($order);
            return $order;
        });
    }
}

final class SendOrderConfirmation implements ShouldQueue
{
    public bool $afterCommit = true;
    public function handle(OrderPlaced $event): void
    {
        Mail::to($event->order->user)->send(new OrderConfirmationMail($event->order));
    }
}

final class OrderController extends Controller
{
    public function store(PlaceOrderRequest $request, PlaceOrder $action): OrderResource
    {
        return new OrderResource($action->handle($request->user(), $request->validated('items')));
    }
}`,
      },
      explanation: t('كل مسؤولية راحت لمكانها: الـ discount يتختبر لوحده، الـ email بقى async و afterCommit عشان ما يتبعتش لو الـ transaction فشلت.', 'Each responsibility moved to its place: the discount is unit-testable, and the email is async and afterCommit so it is never sent if the transaction rolls back.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين MVC والـ layered architecture؟', 'What is the difference between MVC and layered architecture?'),
      a: t("MVC pattern بيفصل الـ input handling (Controller) عن العرض (View) عن الـ state (Model) — ده تنظيم للـ presentation. الـ layered architecture بتنظم النظام كله لطبقات presentation/application/domain/data بقاعدة اعتماد لتحت. في تطبيق حقيقي MVC بيبقى الـ presentation layer، وتحته service و domain و data.", "MVC separates input handling (Controller), rendering (View) and state (Model) — it organises presentation. Layered architecture organises the entire system into presentation/application/domain/data with downward dependencies. In a real app MVC is the presentation layer, with service, domain and data layers below it."),
      level: 'junior',
      kind: 'concept',
      followUps: [t('Active Record بيكسر الـ layering؟', 'Does Active Record violate layering?')],
      mistakes: [t('قول إن الـ Model في MVC = الـ database table بس', 'Saying the MVC Model is just the database table')],
    },
    {
      q: t('عندك endpoint بيتنادى من HTTP ومن cron job ومن queue. إزاي تنظم الكود؟', 'An operation is triggered by HTTP, a cron job and a queue. How do you organise the code?'),
      a: t("أطلع الـ logic في use case/action class واحد مستقل عن الـ transport، وكل entry point (controller، artisan command، job handler) يبقى adapter رفيع بيحول الـ input لـ DTO وينادي نفس الـ use case. كده الـ business logic في مكان واحد ومتختبر مرة واحدة.", "Extract the logic into one transport-agnostic use case/action class; each entry point (controller, artisan command, job handler) becomes a thin adapter that converts input to a DTO and calls the same use case. Business logic lives once and is tested once."),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('مين يملك الـ transaction لو الـ job بيعالج 1000 record؟', 'Who owns the transaction when a job processes 1000 records?')],
    },
  ],
  related: ['backend-arch-clean-hexagonal', 'backend-arch-repository-di', 'express', 'laravel', 'patterns'],
  realWorld: [
    t('أغلب تطبيقات Laravel و NestJS في الشركات بتستخدم controller → service/action → model كـ layered architecture عملية.', 'Most Laravel and NestJS company apps use controller → service/action → model as pragmatic layering.'),
    t('Spring Boot بيقنن نفس الفكرة بـ @Controller و @Service و @Repository.', 'Spring Boot codifies the same idea with @Controller, @Service and @Repository.'),
  ],
};

export default lesson;
