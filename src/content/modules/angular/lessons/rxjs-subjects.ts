import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-rxjs-subjects',
  title: t('الـ Subjects: Subject و BehaviorSubject و ReplaySubject و AsyncSubject', 'Subjects: Subject, BehaviorSubject, ReplaySubject and AsyncSubject'),
  summary: t(
    'الـ Subject هو Observable و Observer في نفس الوقت: بيعمل multicast لقيم انت بتبعتها بإيدك. هنشوف الأربع أنواع، امتى تستخدم كل واحد، والـ service-with-a-subject pattern.',
    'A Subject is both an Observable and an Observer: it multicasts values you push manually. We cover the four kinds, when to use each, and the service-with-a-subject pattern.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('RxJS', 'RxJS'),
  prerequisites: ['angular-rxjs-observables', 'angular-services-di'],
  objectives: [
    t('تفهم الـ Subject كـ hot multicast Observable', 'Understand a Subject as a hot, multicast Observable'),
    t('تفرق بين Subject و BehaviorSubject و ReplaySubject و AsyncSubject', 'Distinguish Subject, BehaviorSubject, ReplaySubject and AsyncSubject'),
    t('تبني service state بـ BehaviorSubject وتعرضه read-only بـ `asObservable()`', 'Build service state with a BehaviorSubject and expose it read-only with `asObservable()`'),
    t('تعرف امتى signal أحسن من BehaviorSubject', 'Know when a signal beats a BehaviorSubject'),
  ],
  sections: [
    sec('what', t('يعني إيه Subject؟', 'What is a Subject?'), [
      p(
        "زي ما شفنا في [[angular-rxjs-observables]]، الـ Observable العادي **cold** و **unicast**: كل subscriber بياخد execution لوحده. الـ **Subject** حاجة تانية: هو Observable (تقدر تعمله subscribe) **و** Observer (عنده `next` و `error` و `complete`) في نفس الوقت. يعني انت اللي بتـ\"push\" القيم فيه بإيدك، وهو بيوزعها على كل المشتركين الحاليين — زي الميكروفون في الفرح: واحد بيتكلم والكل بيسمع نفس الكلام في نفس اللحظة.",
        "As we saw in [[angular-rxjs-observables]], a plain Observable is **cold** and **unicast**: each subscriber gets its own execution. A **Subject** is different: it is an Observable (you can subscribe to it) **and** an Observer (it has `next`, `error`, `complete`) at the same time. You push values into it manually and it distributes them to all current subscribers — like a microphone at a wedding: one person speaks and everyone hears the same words at the same moment.",
      ),
      diagram(`
        flowchart LR
          C["Your code: subject.next(v)"] --> S(("Subject"))
          S --> A["Subscriber A"]
          S --> B["Subscriber B"]
          S --> D["Subscriber C"]
      `),
      code('typescript', `
        import { Subject } from 'rxjs';

        const messages$ = new Subject<string>();

        messages$.subscribe((m) => console.log('A got', m));
        messages$.next('hello');                 // only A is subscribed

        messages$.subscribe((m) => console.log('B got', m));
        messages$.next('world');                 // A and B

        messages$.complete();
        messages$.next('ignored');               // after complete: nothing
      `, {
        notes: [
          [3, 'مفيش قيمة ابتدائية ومفيش ذاكرة: اللي يشترك متأخر بيفوته اللي فات.', 'No initial value and no memory: a late subscriber misses past values.'],
          [8, 'B اشترك بعد `hello` فمش هيشوفها خالص.', 'B subscribed after `hello`, so it never sees it.'],
          [12, 'الـ Subject بعد `complete` ميت — أي `next` بيتجاهل.', 'After `complete` the Subject is dead — any `next` is ignored.'],
        ],
        output: `
          A got hello
          A got world
          B got world
        `,
      }),
    ]),
    sec('kinds', t('الأربع أنواع: الفرق في "الذاكرة"', 'The four kinds: the difference is memory'), [
      p(
        "الفرق الوحيد بين أنواع الـ Subjects هو: **المشترك الجديد بياخد إيه من الماضي؟**",
        "The only difference between Subject kinds is: **what does a new subscriber receive from the past?**",
      ),
      table(
        ['Type', t('قيمة ابتدائية', 'Initial value'), t('المشترك المتأخر بياخد', 'Late subscriber receives'), t('استخدام نموذجي', 'Typical use')],
        ['Subject', t('لأ', 'No'), t('ولا حاجة — بس القيم الجاية', 'Nothing — only future values'), t('events: "تم الحفظ"، "اقفل الـ modal"', 'Events: "saved", "close modal"')],
        ['BehaviorSubject', t('أيوه (إجباري)', 'Yes (required)'), t('آخر قيمة فورًا', 'The latest value, immediately'), t('state: المستخدم الحالي، الـ cart', 'State: current user, cart')],
        ['ReplaySubject(n)', t('لأ', 'No'), t('آخر n قيم', 'The last n values'), t('cache، آخر رسايل الـ chat', 'Cache, last chat messages')],
        ['AsyncSubject', t('لأ', 'No'), t('آخر قيمة بس بعد complete', 'Only the last value, after complete'), t('نتيجة حساب واحدة (نادر)', 'A single computed result (rare)')],
      ),
      code('typescript', `
        import { BehaviorSubject, ReplaySubject, AsyncSubject } from 'rxjs';

        const theme$ = new BehaviorSubject<'light' | 'dark'>('light');
        theme$.next('dark');
        theme$.subscribe((v) => console.log('behavior:', v));   // dark (immediately)
        console.log('sync read:', theme$.value);                // dark

        const last2$ = new ReplaySubject<number>(2);
        [1, 2, 3].forEach((n) => last2$.next(n));
        last2$.subscribe((v) => console.log('replay:', v));      // 2, 3

        const result$ = new AsyncSubject<number>();
        result$.subscribe((v) => console.log('async:', v));
        result$.next(10);
        result$.next(20);
        result$.complete();                                      // only now: 20
      `, {
        notes: [
          [3, 'BehaviorSubject لازم يتولد بقيمة — دايمًا عنده "قيمة حالية".', 'A BehaviorSubject must be created with a value — it always has a "current value".'],
          [6, '`.value` قراءة synchronous. مفيدة بس متبنيش عليها منطق reactive.', '`.value` is a synchronous read. Handy, but do not build reactive logic on it.'],
          [8, 'ReplaySubject بياخد buffer size (وممكن window زمني كـ argument تاني).', 'ReplaySubject takes a buffer size (and optionally a time window as a second argument).'],
          [16, 'AsyncSubject زي Promise: قيمة واحدة بعد الانتهاء.', 'AsyncSubject behaves like a Promise: one value on completion.'],
        ],
        output: `
          behavior: dark
          sync read: dark
          replay: 2
          replay: 3
          async: 20
        `,
      }),
      diagram(
        t(
          `
          sequenceDiagram
            participant Src as "next(1), next(2), next(3)"
            participant Late as "مشترك متأخر"
            Note over Src,Late: Subject → ولا حاجة
            Note over Src,Late: BehaviorSubject → 3
            Note over Src,Late: "ReplaySubject(2) → 2, 3"
            Note over Src,Late: "AsyncSubject → 3 بس بعد complete"
          `,
          `
          sequenceDiagram
            participant Src as "next(1), next(2), next(3)"
            participant Late as "Late subscriber"
            Note over Src,Late: Subject → nothing
            Note over Src,Late: BehaviorSubject → 3
            Note over Src,Late: "ReplaySubject(2) → 2, 3"
            Note over Src,Late: "AsyncSubject → 3 only after complete"
          `,
        ),
      ),
    ]),
    sec('service-pattern', t('الـ Service with a Subject pattern', 'The service-with-a-subject pattern'), [
      p(
        "قبل الـ signals، ده كان الـ pattern الأشهر لمشاركة state بين components: `BehaviorSubject` **private** جوه service، وبيتعرض للعالم كـ `Observable` read-only، والتعديل بس عن طريق methods. كده محدش من برا يقدر يعمل `next` عشوائي.",
        "Before signals, this was the most common pattern for sharing state between components: a **private** `BehaviorSubject` inside a service, exposed to the world as a read-only `Observable`, with changes only through methods. That way nobody outside can call `next` arbitrarily.",
      ),
      code('typescript', `
        import { Injectable } from '@angular/core';
        import { BehaviorSubject, map } from 'rxjs';

        export interface CartItem { id: number; name: string; price: number; qty: number }

        @Injectable({ providedIn: 'root' })
        export class CartService {
          private readonly items$$ = new BehaviorSubject<CartItem[]>([]);

          readonly items$ = this.items$$.asObservable();
          readonly total$ = this.items$.pipe(
            map((items) => items.reduce((sum, i) => sum + i.price * i.qty, 0)),
          );

          add(item: CartItem) {
            const current = this.items$$.value;
            const existing = current.find((i) => i.id === item.id);
            this.items$$.next(
              existing
                ? current.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i))
                : [...current, item],
            );
          }

          clear() { this.items$$.next([]); }
        }
      `, {
        notes: [
          [8, 'الـ `$$` convention لـ Subject داخلي — private عشان محدش يعمل next من برا.', '`$$` is a convention for an internal Subject — private so nobody pushes from outside.'],
          [10, '`asObservable()` بيخبي `next` — المستهلك يقدر يعمل subscribe بس.', '`asObservable()` hides `next` — consumers can only subscribe.'],
          [19, 'دايمًا array **جديدة** (immutability) — مهم لـ OnPush و distinctUntilChanged.', 'Always a **new** array (immutability) — important for OnPush and distinctUntilChanged.'],
        ],
      }),
      code('html', `
        <!-- cart-badge.component.html -->
        @if (cart.total$ | async; as total) {
          <span class="badge">{{ total | currency:'EGP' }}</span>
        }
      `),
      tip(
        "في Angular 20 نفس الـ pattern بيتكتب أبسط بـ `signal` + `computed` + `asReadonly()` — شوف [[angular-state-management]]. لسه هتلاقي الـ BehaviorSubject في كود كتير، فلازم تفهمه.",
        "In Angular 20 the same pattern is simpler with `signal` + `computed` + `asReadonly()` — see [[angular-state-management]]. You will still find BehaviorSubject in lots of code, so you must understand it.",
      ),
    ]),
    sec('event-bus', t('Subject كـ event stream', 'Subject as an event stream'), [
      p(
        "الـ `Subject` العادي مناسب للـ **events** — حاجات بتحصل مرة ومالهاش \"قيمة حالية\": زرار refresh اتداس، notification وصلت، المستخدم عمل logout. وهو كمان أداة ممتازة لتحويل events الـ template لـ stream تقدر تطبق عليه operators.",
        "A plain `Subject` fits **events** — things that happen once and have no \"current value\": a refresh button was clicked, a notification arrived, the user logged out. It is also a great tool for turning template events into a stream you can apply operators to.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-orders',
          template: \`
            <button (click)="refresh$.next()">Refresh</button>
            <input (input)="search$.next($any($event.target).value)" placeholder="Search" />
          \`,
        })
        export class OrdersComponent {
          private readonly api = inject(OrdersApi);
          readonly refresh$ = new Subject<void>();
          readonly search$ = new Subject<string>();

          readonly orders$ = merge(
            this.refresh$.pipe(startWith(undefined)),
            this.search$.pipe(debounceTime(300), distinctUntilChanged()),
          ).pipe(
            switchMap(() => this.api.list()),
          );
        }
      `, {
        notes: [
          [4, '`Subject<void>` بيتنادى بـ `next()` من غير قيمة — مجرد إشارة.', '`Subject<void>` is called with `next()` and no value — just a signal.'],
          [14, '`startWith` عشان أول تحميل يحصل من غير ما حد يدوس.', '`startWith` so the first load happens without a click.'],
          [17, '`switchMap` بيلغي الـ request القديم لو جه event جديد — تفاصيله في [[angular-rxjs-flattening]].', '`switchMap` cancels the old request when a new event arrives — details in [[angular-rxjs-flattening]].'],
        ],
      }),
      warn(
        "متعملش \"global event bus\" واحد بـ `Subject<any>` لكل حاجة في التطبيق. بيبقى صعب تعرف مين بيبعت إيه ومين بيسمع. خلي كل stream typed ومحطوط في الـ service المسؤولة عن الـ domain بتاعه.",
        "Do not build a single global \"event bus\" `Subject<any>` for the whole app. It becomes impossible to know who emits what and who listens. Keep each stream typed and owned by the service responsible for its domain.",
      ),
    ]),
    sec('multicast', t('share و shareReplay: Subjects من غير ما تشوفهم', 'share and shareReplay: Subjects in disguise'), [
      p(
        "الـ operators `share()` و `shareReplay()` جواهم Subject. بيحولوا cold Observable لـ hot مشترك: الـ source بيتعمله subscribe **مرة واحدة** والنتيجة بتتوزع. `shareReplay` بيستخدم ReplaySubject فاللي يشترك متأخر ياخد آخر قيمة — مثالي لـ config أو بيانات lookup بتتحمل مرة.",
        "The `share()` and `shareReplay()` operators use a Subject internally. They turn a cold Observable into a shared hot one: the source is subscribed **once** and results are distributed. `shareReplay` uses a ReplaySubject so late subscribers get the latest value — ideal for config or lookup data loaded once.",
      ),
      code('typescript', `
        @Injectable({ providedIn: 'root' })
        export class CountriesService {
          private readonly http = inject(HttpClient);

          readonly countries$ = this.http.get<Country[]>('/api/countries').pipe(
            shareReplay({ bufferSize: 1, refCount: false }),
          );
        }
      `, {
        notes: [
          [6, '`refCount: false` = الـ cache يفضل حتى لو كل المشتركين مشيوا. `true` = يتلغي ويتعاد لو حد رجع.', '`refCount: false` = the cache survives even when all subscribers leave. `true` = it is torn down and re-run when someone returns.'],
        ],
      }),
      table(
        ['', 'share()', 'shareReplay({ bufferSize: 1, refCount: true })'],
        [t('المتأخر', 'Late subscriber'), t('بيفوته اللي فات', 'Misses past values'), t('بياخد آخر قيمة', 'Gets the latest value')],
        [t('استخدام', 'Use'), t('stream لايف (websocket)', 'Live stream (websocket)'), t('HTTP cache، config', 'HTTP cache, config')],
      ),
      mistake(
        "`shareReplay(1)` من غير `refCount` على stream لا نهائي (زي `interval`) = الـ source مش هيتقفل أبدًا حتى لو كل الـ components اتدمرت → memory leak. استخدم الـ object syntax وحدد `refCount` صراحة.",
        "`shareReplay(1)` without `refCount` on an infinite stream (like `interval`) means the source never stops even when all components are destroyed → memory leak. Use the object syntax and set `refCount` explicitly.",
      ),
    ]),
    sec('vs-signals', t('Subjects vs Signals وأفضل ممارسات', 'Subjects vs signals and best practices'), [
      table(
        ['', 'BehaviorSubject', 'signal()'],
        [t('قراءة القيمة', 'Read value'), '`.value` / subscribe', '`count()`'],
        [t('Derived state', 'Derived state'), '`pipe(map(...))`', '`computed()`'],
        [t('Unsubscribe', 'Unsubscribe'), t('لازم (أو async pipe)', 'Required (or async pipe)'), t('مش محتاج', 'Not needed')],
        [t('Glitch-free', 'Glitch-free'), t('لأ — combineLatest ممكن يطلع حالات وسطية', 'No — combineLatest may emit intermediate states'), t('أيوه', 'Yes')],
        [t('عمليات زمنية', 'Time-based ops'), t('ممتاز (debounce، retry)', 'Excellent (debounce, retry)'), t('محتاج تحويل لـ RxJS', 'Needs RxJS interop')],
      ),
      ul(
        ["**State** (قيمة حالية) → signal في الكود الجديد، أو BehaviorSubject في الكود القديم.", "**State** (a current value) → a signal in new code, or BehaviorSubject in legacy code."],
        ["**Events** (حصل حاجة) → `Subject` أو `output()`.", "**Events** (something happened) → `Subject` or `output()`."],
        ["**Async pipelines** (search، polling، websockets) → RxJS، وبعدين `toSignal` للعرض — [[angular-rxjs-interop]].", "**Async pipelines** (search, polling, websockets) → RxJS, then `toSignal` for display — [[angular-rxjs-interop]]."],
      ),
      best(
        "خلي الـ Subject دايمًا `private readonly` واعرضه بـ `asObservable()`. واعمل `complete()` لـ Subjects اللي عمرها مرتبط بـ component في `DestroyRef.onDestroy` لو ممكن حد برا يكون مشترك فيها.",
        "Keep Subjects `private readonly` and expose them with `asObservable()`. Call `complete()` on component-scoped Subjects in `DestroyRef.onDestroy` if outsiders might be subscribed.",
      ),
      info(
        "الـ `.value` في BehaviorSubject مغري، بس لو كتبت `if (this.user$$.value)` في كل حتة انت كده بتكتب imperative code ومش بتستفيد من الـ reactivity. استخدمه بس جوه الـ methods اللي بتعدل الـ state.",
        "BehaviorSubject's `.value` is tempting, but writing `if (this.user$$.value)` everywhere is imperative code that throws away reactivity. Use it only inside methods that update the state.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('مشترك جديد عمل subscribe لـ `BehaviorSubject` بعد 3 قيم. هياخد إيه فورًا؟', 'A new subscriber subscribes to a `BehaviorSubject` after 3 values. What does it receive immediately?'),
      options: [t('ولا حاجة', 'Nothing'), t('آخر قيمة', 'The latest value'), t('التلات قيم', 'All three values')],
      answer: 1,
      explanation: t('BehaviorSubject دايمًا بيبعت القيمة الحالية للمشترك الجديد.', 'A BehaviorSubject always emits its current value to a new subscriber.'),
      difficulty: 'beginner',
    },
    {
      q: t('محتاج تعرض آخر 50 رسالة chat لأي component يفتح متأخر. تستخدم إيه؟', 'You need to show the last 50 chat messages to any component that opens late. What do you use?'),
      options: ['Subject', 'BehaviorSubject', 'ReplaySubject(50)', 'AsyncSubject'],
      answer: 2,
      explanation: t('ReplaySubject بيعيد آخر n قيم.', 'ReplaySubject replays the last n values.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنعرض الـ Subject بـ `asObservable()`؟', 'Why do we expose a Subject via `asObservable()`?'),
      options: [t('عشان performance', 'For performance'), t('عشان نمنع المستهلكين من استدعاء `next`', 'To prevent consumers from calling `next`'), t('عشان يبقى cold', 'To make it cold')],
      answer: 1,
      explanation: t('encapsulation: التعديل بس عن طريق methods الـ service.', 'Encapsulation: changes happen only through service methods.'),
      difficulty: 'beginner',
    },
    {
      q: t('`shareReplay(1)` على `interval(1000)` بعد ما كل المشتركين يمشوا — إيه اللي بيحصل by default؟', 'What happens by default with `shareReplay(1)` on `interval(1000)` after all subscribers leave?'),
      options: [t('الـ interval بيقف', 'The interval stops'), t('الـ interval يفضل شغال', 'The interval keeps running')],
      answer: 1,
      explanation: t('refCount الافتراضي false، فالـ source مش بيتقفل.', 'refCount defaults to false, so the source is never torn down.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Notification service', 'Notification service'),
      difficulty: 'intermediate',
      requirements: [
        t('service فيه `notify(text, type)` و `dismiss(id)`', 'A service with `notify(text, type)` and `dismiss(id)`'),
        t('stream read-only لقائمة الـ toasts الحالية', 'A read-only stream of current toasts'),
        t('كل toast يختفي لوحده بعد 4 ثواني', 'Each toast auto-dismisses after 4 seconds'),
      ],
      hints: [t('BehaviorSubject للقائمة و `timer` للإخفاء.', 'A BehaviorSubject for the list and `timer` for auto-dismiss.')],
      solution: {
        lang: 'typescript',
        code: `import { Injectable } from '@angular/core';
import { BehaviorSubject, timer } from 'rxjs';

export interface Toast { id: number; text: string; type: 'success' | 'error' | 'info' }

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  private readonly toasts$$ = new BehaviorSubject<Toast[]>([]);
  readonly toasts$ = this.toasts$$.asObservable();

  notify(text: string, type: Toast['type'] = 'info') {
    const toast: Toast = { id: this.nextId++, text, type };
    this.toasts$$.next([...this.toasts$$.value, toast]);
    timer(4000).subscribe(() => this.dismiss(toast.id)); // completes by itself
  }

  dismiss(id: number) {
    this.toasts$$.next(this.toasts$$.value.filter((t) => t.id !== id));
  }
}`,
      },
      explanation: t('الـ BehaviorSubject بيمسك الـ state الحالية، و `timer` بيكمل لوحده فمش محتاج unsubscribe.', 'The BehaviorSubject holds current state, and `timer` completes on its own so no unsubscribe is needed.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين Subject و BehaviorSubject و ReplaySubject؟', 'What is the difference between Subject, BehaviorSubject and ReplaySubject?'),
      a: t(
        "الفرق في الذاكرة. `Subject` مالوش ذاكرة — المتأخر بياخد القيم الجاية بس. `BehaviorSubject` محتاج قيمة ابتدائية وبيبعت آخر قيمة فورًا لأي مشترك جديد، وعنده `.value` — مناسب للـ state. `ReplaySubject(n)` بيعيد آخر n قيم (وممكن بـ window زمني) — مناسب للـ cache أو history. و `AsyncSubject` بيبعت آخر قيمة بس عند الـ complete.",
        "The difference is memory. `Subject` has none — late subscribers only get future values. `BehaviorSubject` requires an initial value, emits the latest value immediately to new subscribers and has `.value` — suited to state. `ReplaySubject(n)` replays the last n values (optionally within a time window) — suited to caches or history. `AsyncSubject` emits only the last value on complete.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('هتعمل shared state في service إزاي، وليه مش بتعرض الـ Subject مباشرة؟', 'How do you implement shared state in a service, and why not expose the Subject directly?'),
      a: t(
        "private `BehaviorSubject` + public `items$ = subject.asObservable()` + methods للتعديل بـ immutable updates. لو عرضت الـ Subject أي component يقدر يعمل `next` بقيمة غلط ومش هتعرف مين غيّر الـ state. في Angular 20 البديل الأبسط signal private + `asReadonly()` + `computed`.",
        "A private `BehaviorSubject` + public `items$ = subject.asObservable()` + methods that perform immutable updates. Exposing the Subject lets any component `next` a wrong value and you lose track of who changed state. In Angular 20 the simpler alternative is a private signal + `asReadonly()` + `computed`.",
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('إمتى `shareReplay` يعمل memory leak؟', 'When does `shareReplay` leak memory?')],
    },
  ],
  related: ['angular-rxjs-observables', 'angular-rxjs-operators', 'angular-state-management', 'angular-rxjs-interop'],
  realWorld: [
    t('CartService أو AuthService بـ BehaviorSubject في تطبيقات Angular قبل الـ signals.', 'CartService or AuthService built on a BehaviorSubject in pre-signals Angular apps.'),
    t('Toast/notification center بيستقبل events من أي مكان في التطبيق.', 'A toast/notification center receiving events from anywhere in the app.'),
    t('Cache للـ lookups (دول، عملات) بـ `shareReplay`.', 'Caching lookups (countries, currencies) with `shareReplay`.'),
  ],
};

export default lesson;
