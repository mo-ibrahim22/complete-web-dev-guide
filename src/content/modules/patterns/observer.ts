import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'patterns-observer',
  title: t('الـ Observer Pattern والـ Events', 'The Observer Pattern and Events'),
  summary: t(
    'object واحد بيتغير وكذا object عايزين يعرفوا من غير ما يتربطوا ببعض — من `EventEmitter` و RxJS و Signals لحد Laravel Events و Listeners.',
    'One object changes and several others need to know without being coupled — from `EventEmitter`, RxJS and Signals to Laravel Events and Listeners.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('Behavioral Patterns', 'Behavioral Patterns'),
  prerequisites: ['patterns-intro'],
  objectives: [
    t('تبني Subject/Observer typed من الصفر وتفهم subscribe/unsubscribe', 'Build a typed Subject/Observer from scratch and understand subscribe/unsubscribe'),
    t('تفرّق بين Observer و Pub/Sub (event bus) و Reactive streams', 'Distinguish Observer, Pub/Sub (event bus) and reactive streams'),
    t('تستخدم Laravel Events/Listeners و Node `EventEmitter` صح', 'Use Laravel Events/Listeners and Node `EventEmitter` correctly'),
    t('تتجنب memory leaks و ordering bugs و الـ "event spaghetti"', 'Avoid memory leaks, ordering bugs and "event spaghetti"'),
  ],
  sections: [
    sec('problem', t('المشكلة: "لما يحصل كذا، اعمل كذا وكذا وكذا"', 'The problem: "when X happens, do A, B and C"'), [
      p(
        'لما user يسجل في الموقع: ابعتله إيميل ترحيب، ضيفه في الـ CRM، ادّيله كوبون أول طلب، وابعت event للـ analytics. لو `UserService.register()` بينده الأربع حاجات دول بنفسه، هيبقى مربوط بـ 4 modules، وكل feature جديدة ("ابعت SMS كمان") يعني تعدّل الـ service. وده بيكسر الـ Open/Closed.',
        'When a user registers: send a welcome email, add them to the CRM, give them a first-order coupon, and send an analytics event. If `UserService.register()` calls all four itself, it is coupled to four modules, and every new feature ("send an SMS too") means editing the service. That breaks Open/Closed.',
      ),
      p(
        'الـ **Observer** بيقلب العلاقة: الـ **Subject** بيعلن "حصل كذا" ومعاه list من الـ **Observers** اللي اشتركوا. هو مش عارف هم مين ولا بيعملوا إيه. زي جرس المدرسة: الجرس بيضرب، وكل فصل عارف يعمل إيه — الجرس مش بيروح لكل فصل يقوله.',
        'The **Observer** inverts the relationship: the **Subject** announces "X happened" and holds a list of subscribed **Observers**. It does not know who they are or what they do. Like a school bell: it rings and every class knows what to do — the bell does not visit each classroom.',
      ),
      diagram(`
        classDiagram
          class Subject~T~ {
            -observers: Set~Observer~
            +subscribe(o: Observer~T~) Unsubscribe
            +notify(event: T) void
          }
          class Observer~T~ {
            <<interface>>
            +update(event: T) void
          }
          class UserService {
            +registered: Subject~UserRegistered~
            +register(dto) User
          }
          class WelcomeEmailObserver { +update(e) void }
          class CouponObserver { +update(e) void }
          class AnalyticsObserver { +update(e) void }
          UserService *-- Subject
          Subject o-- Observer : notifies
          Observer <|.. WelcomeEmailObserver
          Observer <|.. CouponObserver
          Observer <|.. AnalyticsObserver
      `, t('الـ Subject بيعتمد على الـ Observer interface بس — تقدر تضيف observers من غير ما تلمسه.', 'The Subject depends only on the Observer interface — observers can be added without touching it.')),
    ]),
    sec('ts', t('Subject typed من الصفر في TypeScript', 'A typed subject from scratch in TypeScript'), [
      code('typescript', `
        type Listener<T> = (event: T) => void;

        export class Subject<T> {
          private listeners = new Set<Listener<T>>();

          subscribe(listener: Listener<T>): () => void {
            this.listeners.add(listener);
            return () => this.listeners.delete(listener);     // unsubscribe handle
          }

          notify(event: T): void {
            for (const listener of [...this.listeners]) {
              try { listener(event); }
              catch (err) { console.error('observer failed', err); } // one bad observer must not stop others
            }
          }
        }

        interface UserRegistered { userId: string; email: string; referralCode?: string }

        class UserService {
          readonly registered = new Subject<UserRegistered>();
          async register(email: string) {
            const user = { id: crypto.randomUUID(), email };
            // ... save to DB
            this.registered.notify({ userId: user.id, email });
            return user;
          }
        }

        const users = new UserService();
        users.registered.subscribe((e) => console.log('send welcome email to', e.email));
        const stop = users.registered.subscribe((e) => console.log('grant coupon to', e.userId.slice(0, 8)));
        await users.register('salma@example.com');
        stop();   // coupon campaign ended
        await users.register('omar@example.com');
      `, {
        notes: [
          [8, 'رجوع function للـ unsubscribe هو الـ API الأنظف (نفس فكرة React `useEffect` cleanup و RxJS `Subscription`).', 'Returning an unsubscribe function is the cleanest API (same idea as React `useEffect` cleanup and RxJS `Subscription`).'],
          [12, 'بنعمل copy من الـ Set عشان لو observer عمل unsubscribe جوه الـ notify ما نبوظش الـ iteration.', 'We copy the Set so an observer unsubscribing during notify does not corrupt iteration.'],
          [14, 'عزل الـ errors: من غيره observer واحد بايظ يمنع الباقيين.', 'Error isolation: without it one broken observer blocks the rest.'],
        ],
        output: `send welcome email to salma@example.com
grant coupon to 3f2a91c0
send welcome email to omar@example.com`,
      }),
      table(
        [t('Push ضد Pull', 'Push vs Pull'), t('إزاي', 'How'), t('إمتى', 'When')],
        ['Push', t('الـ Subject بيبعت الـ data مع الـ notification', 'The Subject sends data with the notification'), t('الأشهر — events صغيرة ومحددة', 'Most common — small, specific events')],
        ['Pull', t('الـ notification فاضية والـ observer بيسأل الـ Subject عن الـ state', 'The notification is empty; the observer queries the Subject\'s state'), t('state كبير وكل observer محتاج جزء مختلف', 'Large state where each observer needs a different slice')],
      ),
    ]),
    sec('js-ecosystem', t('الـ Observer في عالم JavaScript', 'Observer across the JavaScript world'), [
      p(
        'إنت بتستخدم الـ Observer كل يوم: `addEventListener` في الـ DOM، `EventEmitter` في Node، RxJS `Observable`، و Signals في Angular و `useSyncExternalStore` في React. الفكرة واحدة والفرق في التفاصيل:',
        'You use Observer every day: DOM `addEventListener`, Node `EventEmitter`, RxJS `Observable`, Angular Signals and React\'s `useSyncExternalStore`. The idea is the same; details differ:',
      ),
      code('typescript', `
        // Node: typed EventEmitter (Node 20+ supports generics in @types/node)
        import { EventEmitter } from 'node:events';

        type OrderEvents = {
          paid: [orderId: string, amount: number];
          shipped: [orderId: string, trackingNo: string];
        };
        const orders = new EventEmitter<OrderEvents>();

        orders.on('paid', (id, amount) => console.log(\`invoice for \${id}: \${amount / 100} EGP\`));
        orders.once('shipped', (id, tracking) => console.log(\`SMS: \${id} on the way (\${tracking})\`));
        orders.emit('paid', 'ord_42', 125000);

        // RxJS: observers + operators + completion + teardown
        import { fromEvent, debounceTime, map, distinctUntilChanged } from 'rxjs';
        const search$ = fromEvent<InputEvent>(input, 'input').pipe(
          map((e) => (e.target as HTMLInputElement).value.trim()),
          debounceTime(300),
          distinctUntilChanged(),
        );
        const sub = search$.subscribe((q) => fetchProducts(q));
        // later: sub.unsubscribe();
      `, {
        notes: [
          [12, '`emit` في Node **synchronous**: الـ listeners بتشتغل قبل ما السطر اللي بعده يتنفذ.', 'Node `emit` is **synchronous**: listeners run before the next line executes.'],
          ['16-20', 'RxJS = Observer + Iterator + operators. بيضيف completion و errors و composition.', 'RxJS = Observer + Iterator + operators. It adds completion, errors and composition.'],
        ],
        output: 'invoice for ord_42: 1250 EGP',
      }),
      code('typescript', `
        // Angular (v17+): signals are fine-grained observers managed by the framework
        import { Component, signal, computed, effect } from '@angular/core';

        @Component({ selector: 'app-cart', template: \`Total: {{ total() }} EGP\` })
        export class CartComponent {
          items = signal<{ price: number; qty: number }[]>([]);
          total = computed(() => this.items().reduce((s, i) => s + i.price * i.qty, 0));
          constructor() {
            effect(() => localStorage.setItem('cart', JSON.stringify(this.items())));
          }
        }
      `, {
        notes: [
          [7, '`computed` بيعمل subscribe تلقائي لأي signal اتقرى جواه — مفيش `subscribe` يدوي ولا leaks.', '`computed` auto-subscribes to every signal read inside it — no manual `subscribe`, no leaks.'],
        ],
      }),
      warn(
        'أشهر bug: نسيان الـ unsubscribe. component في Angular عمل `subscribe` على `interval()` واتعمله destroy — الـ subscription لسه شغالة وماسكة reference للـ component (memory leak). استخدم `takeUntilDestroyed()` أو الـ `async` pipe أو signals. في Node، تحذير `MaxListenersExceededWarning` غالباً معناه leak.',
        'The most common bug: forgetting to unsubscribe. An Angular component subscribed to `interval()` and was destroyed — the subscription keeps running and holds a reference to the component (memory leak). Use `takeUntilDestroyed()`, the `async` pipe or signals. In Node, a `MaxListenersExceededWarning` usually means a leak.',
      ),
    ]),
    sec('laravel', t('Laravel Events و Listeners و Observers', 'Laravel Events, Listeners and Observers'), [
      p(
        'Laravel بيقدم Observer pattern جاهز على مستويين: **Events/Listeners** (event bus عام للتطبيق) و **Model Observers** (hooks على lifecycle الـ Eloquent model زي `created` و `updated`). والميزة الكبيرة إن الـ listener ممكن يبقى `ShouldQueue` فيشتغل في الخلفية.',
        'Laravel provides the Observer pattern at two levels: **Events/Listeners** (an app-wide event bus) and **Model Observers** (hooks on the Eloquent model lifecycle like `created` and `updated`). The big win: a listener can implement `ShouldQueue` and run in the background.',
      ),
      code('php', `
        <?php
        // app/Events/OrderPaid.php
        final class OrderPaid
        {
            use \\Illuminate\\Foundation\\Events\\Dispatchable, \\Illuminate\\Queue\\SerializesModels;
            public function __construct(public readonly Order $order) {}
        }

        // app/Listeners/SendInvoice.php — runs on the queue
        final class SendInvoice implements \\Illuminate\\Contracts\\Queue\\ShouldQueue
        {
            public int $tries = 3;
            public function handle(OrderPaid $event): void
            {
                Mail::to($event->order->customer)->send(new InvoiceMail($event->order));
            }
        }

        // app/Listeners/ReserveStock.php — runs synchronously
        final class ReserveStock
        {
            public function handle(OrderPaid $event): void { /* ... */ }
        }

        // Dispatch — only after the DB transaction commits
        DB::transaction(function () use ($order) {
            $order->markPaid();
            OrderPaid::dispatch($order);
        });
      `, {
        notes: [
          [6, '`SerializesModels` بيخزن الـ model id بس في الـ queue ويجيبه fresh وقت التنفيذ.', '`SerializesModels` stores only the model id on the queue and reloads it fresh at execution time.'],
          [11, 'Laravel 11+ بيعمل auto-discovery للـ listeners من الـ type-hint في `handle()` — مش محتاج تسجلهم يدوي.', 'Laravel 11+ auto-discovers listeners from the `handle()` type-hint — no manual registration needed.'],
          [27, 'لو فيه queued listeners، خلي الـ event `ShouldDispatchAfterCommit` (أو `after_commit` في الـ queue config) عشان الـ worker ما يقراش data لسه ما اتعملهاش commit.', 'With queued listeners, make the event `ShouldDispatchAfterCommit` (or set `after_commit` in queue config) so the worker never reads uncommitted data.'],
        ],
      }),
      code('php', `
        <?php
        // Model observer: react to Eloquent lifecycle
        #[\\Illuminate\\Database\\Eloquent\\Attributes\\ObservedBy(ProductObserver::class)]
        class Product extends Model {}

        final class ProductObserver
        {
            public function saved(Product $product): void
            {
                Cache::forget("product:{$product->id}");
            }
            public function deleting(Product $product): void
            {
                if ($product->orders()->exists()) {
                    throw new DomainException('Cannot delete a product with orders');
                }
            }
        }
      `, {
        notes: [
          [3, 'الـ `#[ObservedBy]` attribute متاح من Laravel 10.44+ بدل التسجيل في الـ service provider.', 'The `#[ObservedBy]` attribute (Laravel 10.44+) replaces registration in a service provider.'],
          [11, 'الـ `-ing` events (`deleting`, `saving`) بتقدر توقف العملية؛ الـ `-ed` events بتيجي بعدها.', '`-ing` events (`deleting`, `saving`) can stop the operation; `-ed` events fire afterwards.'],
        ],
      }),
      mistake(
        'Model events مش بتشتغل مع mass updates: `Product::where(...)->update([...])` بيعمل SQL مباشر من غير ما يحمل models، فالـ `saved` observer مش هيتنده والـ cache هيفضل قديم.',
        'Model events do not fire on mass updates: `Product::where(...)->update([...])` runs SQL directly without loading models, so the `saved` observer is never called and the cache stays stale.',
      ),
    ]),
    sec('compare', t('Observer ضد Pub/Sub ضد Message Queue', 'Observer vs Pub/Sub vs message queue'), [
      table(
        ['', 'Observer', t('Pub/Sub (event bus)', 'Pub/Sub (event bus)'), t('Message broker', 'Message broker')],
        [t('مين يعرف مين', 'Who knows whom'), t('الـ observer عارف الـ subject', 'Observer knows the subject'), t('الاتنين يعرفوا الـ bus بس', 'Both know only the bus'), t('الاتنين يعرفوا الـ topic/queue', 'Both know the topic/queue')],
        [t('نفس الـ process؟', 'Same process?'), t('أيوه', 'Yes'), t('غالباً', 'Usually'), t('لا — بين services', 'No — across services')],
        [t('Sync/Async', 'Sync/Async'), t('sync غالباً', 'Usually sync'), t('الاتنين', 'Either'), 'async'],
        [t('الضمانات', 'Guarantees'), t('ولا حاجة لو الـ process وقع', 'None if the process dies'), t('حسب التنفيذ', 'Depends'), t('persistence و retries و ack', 'Persistence, retries, acks')],
        [t('مثال', 'Example'), '`Subject`, DOM events', 'Laravel `Event::dispatch`, NestJS EventEmitter', 'RabbitMQ, Kafka, SQS'],
      ),
      p(
        'لما الـ events تعدي حدود الـ service، بتدخل في عالم الـ event-driven architecture — شوف [[backend-arch]] و [[caching-messaging]].',
        'Once events cross service boundaries you enter event-driven architecture — see [[backend-arch]] and [[caching-messaging]].',
      ),
      ul(
        ['سمّي الـ events بالـ **past tense** (`OrderPaid` مش `PayOrder`) — هي حقيقة حصلت، مش أمر. الأوامر مكانها [[patterns-command|Command]].', 'Name events in the **past tense** (`OrderPaid`, not `PayOrder`) — they are facts, not orders. Orders belong to [[patterns-command|Command]].'],
        ['الـ observers ما يعتمدوش على ترتيب تنفيذهم. لو فيه ترتيب لازم، ده workflow صريح مش events.', 'Observers must not depend on execution order. If order matters, that is an explicit workflow, not events.'],
        ['متعملش event chains طويلة (event بيطلع event بيطلع event) — بتبقى "spaghetti" ومستحيل تتبعها.', 'Avoid long event chains (event triggers event triggers event) — they become untraceable "spaghetti".'],
      ),
      best(
        'استخدم events للـ **side effects** الثانوية (إيميل، analytics، cache invalidation) اللي فشلها ما يبوظش العملية الأساسية. الحاجات اللي لازم تحصل في نفس الـ transaction (خصم الرصيد مثلاً) خليها calls صريحة.',
        'Use events for secondary **side effects** (email, analytics, cache invalidation) whose failure must not break the main operation. Things that must happen in the same transaction (e.g. debiting a balance) should be explicit calls.',
      ),
      tip(
        'في الـ tests: `Event::fake([OrderPaid::class])` ثم `Event::assertDispatched(OrderPaid::class)` في Laravel، أو `vi.fn()` كـ listener في Vitest. شوف [[testing]].',
        'In tests: `Event::fake([OrderPaid::class])` then `Event::assertDispatched(OrderPaid::class)` in Laravel, or a `vi.fn()` listener in Vitest. See [[testing]].',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه اللي الـ Subject محتاج يعرفه عن الـ Observers؟', 'What does the Subject need to know about its Observers?'),
      options: [t('الـ concrete classes بتاعتهم', 'Their concrete classes'), t('إنهم بيـ implement الـ observer interface بس', 'Only that they implement the observer interface'), t('ترتيب تنفيذهم', 'Their execution order'), t('الـ database بتاعتهم', 'Their database')],
      answer: 1,
      explanation: t('ده اللي بيخلي الـ coupling ضعيف.', 'That is what keeps coupling loose.'),
      difficulty: 'beginner',
    },
    {
      q: t('`emitter.emit("paid")` في Node — الـ listeners بتشتغل إمتى؟', 'In Node, when do listeners run on `emitter.emit("paid")`?'),
      options: [t('في الـ next tick', 'On the next tick'), t('synchronously قبل ما `emit` يرجع', 'Synchronously before `emit` returns'), t('في worker thread', 'In a worker thread'), t('بعد الـ I/O', 'After I/O')],
      answer: 1,
      explanation: t('`EventEmitter` بينده الـ listeners بالترتيب synchronously.', '`EventEmitter` calls listeners in order, synchronously.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `Product::where(...)->update()` ما بيشغلش `ProductObserver::saved`؟', 'Why does `Product::where(...)->update()` not trigger `ProductObserver::saved`?'),
      options: [t('bug في Laravel', 'A Laravel bug'), t('لأنه بينفذ SQL مباشر من غير ما يحمّل models', 'It runs SQL directly without loading models'), t('لأن الـ observer لازم يبقى queued', 'The observer must be queued'), t('لأن `saved` بيشتغل مع `create` بس', '`saved` fires only on create')],
      answer: 1,
      explanation: t('Model events محتاجة model instances.', 'Model events require model instances.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنسب اسم لـ event إيه؟', 'Which is the best event name?'),
      options: ['SendWelcomeEmail', 'UserRegistered', 'HandleUser', 'RegisterUserNow'],
      answer: 1,
      explanation: t('الـ events حقائق حصلت بصيغة الماضي؛ `SendWelcomeEmail` ده command.', 'Events are past-tense facts; `SendWelcomeEmail` is a command.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Typed event bus', 'A typed event bus'),
      difficulty: 'intermediate',
      requirements: [
        t('`EventBus<Events>` حيث `Events` map من اسم الـ event للـ payload', '`EventBus<Events>` where `Events` maps event name to payload'),
        t('`on(name, handler)` بترجع unsubscribe، و `once`، و `emit(name, payload)`', '`on(name, handler)` returning unsubscribe, plus `once` and `emit(name, payload)`'),
        t('TypeScript لازم يرفض `emit("paid", { wrong: 1 })`', 'TypeScript must reject `emit("paid", { wrong: 1 })`'),
      ],
      solution: {
        lang: 'typescript',
        code: `type Handler<P> = (payload: P) => void;

export class EventBus<Events extends Record<string, unknown>> {
  private handlers: { [K in keyof Events]?: Set<Handler<Events[K]>> } = {};

  on<K extends keyof Events>(name: K, handler: Handler<Events[K]>): () => void {
    (this.handlers[name] ??= new Set()).add(handler);
    return () => this.handlers[name]?.delete(handler);
  }

  once<K extends keyof Events>(name: K, handler: Handler<Events[K]>): () => void {
    const off = this.on(name, (payload) => { off(); handler(payload); });
    return off;
  }

  emit<K extends keyof Events>(name: K, payload: Events[K]): void {
    for (const h of [...(this.handlers[name] ?? [])]) {
      try { h(payload); } catch (e) { console.error(\`handler for \${String(name)} failed\`, e); }
    }
  }
}

type AppEvents = { paid: { orderId: string; amount: number }; loggedOut: undefined };
const bus = new EventBus<AppEvents>();
bus.once('paid', ({ orderId }) => console.log('paid', orderId));
bus.emit('paid', { orderId: 'o1', amount: 100 });
bus.emit('paid', { orderId: 'o2', amount: 50 });   // once: not logged
// bus.emit('paid', { wrong: 1 });                  // compile error`,
      },
      explanation: t(
        'الـ mapped type `{ [K in keyof Events]?: Set<...> }` بيربط كل اسم event بنوع الـ payload بتاعه، فالـ compiler بيمسك أي payload غلط.',
        'The mapped type `{ [K in keyof Events]?: Set<...> }` ties each event name to its payload type, so the compiler catches any wrong payload.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين Observer pattern و Pub/Sub؟', 'What is the difference between the Observer pattern and Pub/Sub?'),
      a: t(
        'في Observer الـ observers بيشتركوا مباشرة في الـ subject وهو ماسك list بيهم — نفس الـ process وغالباً synchronous. في Pub/Sub فيه وسيط (broker/bus): الـ publishers والـ subscribers ما يعرفوش بعض خالص، بيعرفوا الـ topic بس، وغالباً async وممكن بين services مع persistence.',
        'In Observer, observers subscribe directly to the subject, which holds a list of them — same process, usually synchronous. In Pub/Sub there is an intermediary (broker/bus): publishers and subscribers do not know each other at all, only the topic, and it is often async, possibly across services, with persistence.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('component في Angular بيعمل memory leak بعد ما الـ user يتنقل بين الصفحات. بتشك في إيه وبتصلحه إزاي؟', 'An Angular component leaks memory after the user navigates between pages. What do you suspect and how do you fix it?'),
      a: t(
        'subscriptions يدوية على observables طويلة العمر (`interval`، store selectors، `router.events`) من غير unsubscribe. الحل: `takeUntilDestroyed()` (Angular 16+)، أو `async` pipe، أو `toSignal()`. وأتأكد بالـ heap snapshots في DevTools إن الـ component instances مش بتتراكم.',
        'Manual subscriptions to long-lived observables (`interval`, store selectors, `router.events`) without unsubscribing. Fix with `takeUntilDestroyed()` (Angular 16+), the `async` pipe, or `toSignal()`. Verify with DevTools heap snapshots that component instances no longer accumulate.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
    {
      q: t('امتى ما تستخدمش events؟', 'When should you not use events?'),
      a: t(
        'لما العملية التانية جزء أساسي من الـ use case ولازم تنجح مع الأولى (atomic)، أو لما الترتيب مهم، أو لما الـ caller محتاج نتيجة. Events بتخبي الـ control flow، فلو استخدمتها لكل حاجة الكود بيبقى صعب تتبعه.',
        'When the second operation is core to the use case and must succeed atomically with the first, when ordering matters, or when the caller needs a result. Events hide control flow, so using them for everything makes code hard to follow.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['patterns-command', 'patterns-strategy', 'backend-arch', 'angular', 'node', 'laravel'],
  realWorld: [
    t('DOM events، Node `EventEmitter` و streams، RxJS و Angular Signals.', 'DOM events, Node `EventEmitter` and streams, RxJS and Angular Signals.'),
    t('Laravel Events/Listeners (queued) و Model Observers لـ cache invalidation.', 'Laravel Events/Listeners (queued) and Model Observers for cache invalidation.'),
    t('Redux/Zustand stores: الـ components بتعمل subscribe للـ store.', 'Redux/Zustand stores: components subscribe to the store.'),
  ],
};
export default lesson;
