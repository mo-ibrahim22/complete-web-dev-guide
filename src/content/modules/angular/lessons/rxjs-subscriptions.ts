import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-rxjs-subscriptions',
  title: t('إدارة الـ Subscriptions و Memory Leaks: takeUntil و takeUntilDestroyed', 'Subscription Management and Memory Leaks: takeUntil and takeUntilDestroyed'),
  summary: t(
    'امتى لازم تعمل unsubscribe وامتى لأ، إزاي الـ leak بيحصل فعلًا، والطرق الحديثة: async pipe و takeUntilDestroyed و DestroyRef و toSignal — مع الطريقة القديمة takeUntil(destroy$).',
    'When you must unsubscribe and when you need not, how leaks actually happen, and the modern tools: the async pipe, takeUntilDestroyed, DestroyRef and toSignal — plus the legacy takeUntil(destroy$) pattern.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('RxJS', 'RxJS'),
  prerequisites: ['angular-rxjs-observables', 'angular-lifecycle-hooks'],
  objectives: [
    t('تشرح إزاي subscription مفتوح بيمنع الـ garbage collection', 'Explain how an open subscription prevents garbage collection'),
    t('تعرف أنهي streams بتكمل لوحدها وأنهي لأ', 'Know which streams complete on their own and which do not'),
    t('تستخدم `takeUntilDestroyed` و `DestroyRef` في Angular 16+', 'Use `takeUntilDestroyed` and `DestroyRef` in Angular 16+'),
    t('تختار بين async pipe و toSignal و subscribe يدوي', 'Choose between the async pipe, toSignal and a manual subscribe'),
  ],
  sections: [
    sec('leak', t('الـ leak بيحصل إزاي؟', 'How does a leak happen?'), [
      p(
        "لما تعمل `subscribe`، الـ source بيحتفظ بـ reference للـ observer بتاعك — والـ observer ده closure ماسك `this` (الـ component). لو الـ source عايش (service singleton، `interval`، `fromEvent(window)`)، الـ component **مش هيتمسح من الذاكرة** حتى بعد ما Angular يشيله من الشاشة. والأسوأ: الكود جوه الـ subscribe **يفضل يشتغل** — ممكن يعمل requests أو يغير state لـ component ميت.",
        "When you `subscribe`, the source keeps a reference to your observer — and that observer is a closure holding `this` (the component). If the source is alive (a singleton service, `interval`, `fromEvent(window)`), the component **cannot be garbage-collected** even after Angular removes it from the screen. Worse: the code inside subscribe **keeps running** — it may fire requests or mutate state on a dead component.",
      ),
      diagram(
        t(
          `
          flowchart LR
            S["AuthService.user$ — عايش طول التطبيق"] -->|"ماسك reference"| O["observer callback"]
            O -->|"closure ماسك"| C["ProfileComponent — المفروض يتمسح"]
            C --> D["DOM nodes و data كبيرة"]
          `,
          `
          flowchart LR
            S["AuthService.user$ — lives for the whole app"] -->|"holds reference"| O["observer callback"]
            O -->|"closure holds"| C["ProfileComponent — should be freed"]
            C --> D["DOM nodes and large data"]
          `,
        ),
      ),
      code('typescript', `
        @Component({ selector: 'app-clock', template: '{{ now }}' })
        export class ClockComponent implements OnInit {
          now = new Date();
          ngOnInit() {
            interval(1000).subscribe(() => {
              this.now = new Date();
              console.log('tick');      // keeps logging after you navigate away!
            });
          }
        }
      `, {
        notes: [
          [5, 'كل مرة تفتح الصفحة = interval جديد. افتحها 10 مرات = 10 intervals شغالين.', 'Every visit = a new interval. Open the page 10 times = 10 intervals running.'],
        ],
      }),
    ]),
    sec('when', t('امتى محتاج unsubscribe؟', 'When do you need to unsubscribe?'), [
      table(
        ['Source', t('بيكمل لوحده؟', 'Completes itself?'), t('محتاج تنضيف؟', 'Needs cleanup?')],
        ['HttpClient', t('أيوه بعد الـ response', 'Yes, after the response'), t('غالبًا لأ — بس لو عايز تلغي request طويل لما المستخدم يمشي، أيوه', 'Usually no — but yes if you want to cancel a slow request when the user leaves')],
        ['of / from(array) / timer(n)', t('أيوه', 'Yes'), t('لأ', 'No')],
        ['interval / timer(0, n)', t('لأ', 'No'), t('أيوه', 'Yes')],
        ['fromEvent', t('لأ', 'No'), t('أيوه', 'Yes')],
        ['FormControl.valueChanges', t('لأ', 'No'), t('لو الـ form عايش أطول من الـ subscriber — أيوه. لو جوه نفس الـ component غالبًا بيتمسحوا مع بعض بس اعمل cleanup برضه', 'If the form outlives the subscriber — yes. If in the same component they are usually collected together, but clean up anyway')],
        ['ActivatedRoute params', t('Angular بيكملها مع الـ route', 'Angular completes them with the route'), t('لأ عمليًا', 'Practically no')],
        [t('Service Subject / store', 'Service Subject / store'), t('لأ', 'No'), t('أيوه — أخطر حالة', 'Yes — the most dangerous case')],
      ),
      best(
        "ماتحفظش الجدول ده. القاعدة الآمنة: **أي subscribe يدوي جوه component لازم يكون مربوط بعمر الـ component** — بـ `takeUntilDestroyed`. التكلفة صفر والأمان كامل.",
        "Do not memorize this table. The safe rule: **every manual subscribe inside a component must be tied to the component's lifetime** — with `takeUntilDestroyed`. Zero cost, full safety.",
      ),
    ]),
    sec('options', t('الأدوات من الأفضل للأقل', 'The tools, from best to least preferred'), [
      h('1. async pipe', '1. The async pipe'),
      p(
        "أحسن حاجة: مفيش subscribe في الكود خالص. الـ pipe بيعمل subscribe لما الـ view يتعمل و unsubscribe لما يتمسح، وبيعمل `markForCheck` لـ OnPush.",
        "The best option: no subscribe in your code at all. The pipe subscribes when the view is created and unsubscribes when it is destroyed, and calls `markForCheck` for OnPush.",
      ),
      code('html', `
        @if (user$ | async; as user) {
          <h2>{{ user.name }}</h2>
        }
      `),
      h('2. toSignal', '2. toSignal'),
      p(
        "بيحول الـ Observable لـ signal ويعمل unsubscribe أوتوماتيك مع الـ injection context (الـ component). ده الاختيار الأساسي في Angular الحديث — التفاصيل في [[angular-rxjs-interop]].",
        "Converts the Observable into a signal and unsubscribes automatically with the injection context (the component). This is the default choice in modern Angular — details in [[angular-rxjs-interop]].",
      ),
      code('typescript', `
        readonly user = toSignal(this.auth.user$, { initialValue: null });
      `),
      h('3. takeUntilDestroyed', '3. takeUntilDestroyed'),
      p(
        "لما **محتاج subscribe** فعلًا عشان side effect (navigate، save، تحديث حاجة برا). بيكمل الـ stream لما الـ `DestroyRef` الحالي يتدمر.",
        "When you **really need subscribe** for a side effect (navigate, save, update something external). It completes the stream when the current `DestroyRef` is destroyed.",
      ),
      code('typescript', `
        import { Component, DestroyRef, inject, OnInit } from '@angular/core';
        import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

        export class OrderComponent implements OnInit {
          private readonly destroyRef = inject(DestroyRef);

          constructor() {
            // inside the injection context: no argument needed
            this.socket.on('order:cancelled').pipe(takeUntilDestroyed())
              .subscribe(() => this.router.navigate(['/orders']));
          }

          ngOnInit() {
            // outside the injection context: pass DestroyRef explicitly
            this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe((v) => this.draft.save(v));
          }
        }
      `, {
        notes: [
          [9, 'في الـ constructor أو field initializer: `takeUntilDestroyed()` بيعمل `inject(DestroyRef)` بنفسه.', 'In the constructor or a field initializer `takeUntilDestroyed()` calls `inject(DestroyRef)` itself.'],
          [15, 'في `ngOnInit` أو أي method: مفيش injection context، فلازم تديله الـ DestroyRef وإلا هيرمي `NG0203`.', 'In `ngOnInit` or any method there is no injection context, so pass the DestroyRef or it throws `NG0203`.'],
        ],
      }),
      version(
        "`takeUntilDestroyed` و `DestroyRef` موجودين من Angular 16 وبقوا stable في Angular 19/20. في Angular 20 فيه كمان `outputToObservable` و `toObservable` في نفس الـ package `@angular/core/rxjs-interop`.",
        "`takeUntilDestroyed` and `DestroyRef` exist since Angular 16 and are stable in Angular 19/20. Angular 20 also ships `outputToObservable` and `toObservable` in the same `@angular/core/rxjs-interop` package.",
      ),
      h('4. الطريقة القديمة: takeUntil(destroy$)', '4. Legacy: takeUntil(destroy$)'),
      code('typescript', `
        export class LegacyComponent implements OnInit, OnDestroy {
          private readonly destroy$ = new Subject<void>();

          ngOnInit() {
            this.store.select(selectCart).pipe(takeUntil(this.destroy$)).subscribe(/* ... */);
          }

          ngOnDestroy() {
            this.destroy$.next();
            this.destroy$.complete();
          }
        }
      `, {
        notes: [[5, 'هتلاقيها في كل كود قبل Angular 16. شغالة تمام، بس فيها boilerplate.', 'You will find this in all pre-Angular-16 code. It works fine but has boilerplate.']],
      }),
      h('5. Subscription يدوي', '5. Manual Subscription'),
      p(
        "`const sub = obs.subscribe(...)` وبعدين `sub.unsubscribe()` في ngOnDestroy، أو تجمعهم بـ `sub.add(other)`. مقبول، بس سهل تنساه.",
        "`const sub = obs.subscribe(...)` then `sub.unsubscribe()` in ngOnDestroy, or group them with `sub.add(other)`. Acceptable, but easy to forget.",
      ),
    ]),
    sec('position', t('مكان takeUntil في الـ pipe مهم', 'The position of takeUntil in the pipe matters'), [
      p(
        "`takeUntil` / `takeUntilDestroyed` لازم يكون **آخر operator** (أو بعد أي operator بيعمل inner subscriptions). لو حطيته قبل `switchMap`، الـ outer هيكمل بس الـ inner اللي شغال ممكن يفضل عايش.",
        "`takeUntil` / `takeUntilDestroyed` must be the **last operator** (or after any operator that creates inner subscriptions). Placed before `switchMap`, the outer completes but an active inner may stay alive.",
      ),
      code('typescript', `
        // ❌ inner interval survives destruction
        source$.pipe(takeUntilDestroyed(), switchMap(() => interval(1000))).subscribe();

        // ✅
        source$.pipe(switchMap(() => interval(1000)), takeUntilDestroyed()).subscribe();
      `),
      tip(
        "فيه lint rule اسمها `rxjs-x/no-unsafe-takeuntil` (من `eslint-plugin-rxjs-x`) بتمسك الغلطة دي أوتوماتيك. وفيه كمان `rxjs-angular-x/prefer-takeuntil` لو عايز تفرض إن كل subscribe يكون محمي.",
        "There is a lint rule `rxjs-x/no-unsafe-takeuntil` (from `eslint-plugin-rxjs-x`) that catches this automatically, and `rxjs-angular-x/prefer-takeuntil` if you want to enforce protection on every subscribe.",
      ),
    ]),
    sec('services', t('Subscriptions في الـ services والـ debugging', 'Subscriptions in services and debugging'), [
      p(
        "الـ root services عايشة طول التطبيق، فـ subscribe جواها عادي لو الـ source كمان عايش طول التطبيق. بس لو service متوفر على مستوى component (`providers: [...]`)، هو بيتدمر مع الـ component وتقدر تستخدم `inject(DestroyRef)` جواه بنفس الطريقة.",
        "Root services live for the whole app, so subscribing inside them is fine when the source also lives that long. But a service provided at component level (`providers: [...]`) is destroyed with the component, and you can use `inject(DestroyRef)` inside it the same way.",
      ),
      code('typescript', `
        @Injectable()   // provided in a component's providers
        export class WizardState {
          private readonly destroyRef = inject(DestroyRef);
          constructor() {
            inject(Router).events.pipe(
              filter((e) => e instanceof NavigationStart),
              takeUntilDestroyed(this.destroyRef),
            ).subscribe(() => this.saveProgress());
          }
        }
      `),
      ul(
        ["**إزاي تكتشف leak؟** Chrome DevTools → Memory → heap snapshot قبل وبعد ما تفتح وتقفل الصفحة كذا مرة، وابحث عن اسم الـ component class. لو العدد بيزيد = leak.", "**How to detect a leak?** Chrome DevTools → Memory → take heap snapshots before and after opening/closing the page several times, and search for the component class name. If the count grows = leak."],
        ["حط `finalize(() => console.log('cleaned'))` مؤقتًا عشان تتأكد إن الـ stream بيتقفل.", "Temporarily add `finalize(() => console.log('cleaned'))` to confirm the stream closes."],
      ),
      mistake(
        "تفتكر إن `async` pipe وحده كفاية وانت عامل كمان `.subscribe()` في الـ constructor على نفس الـ Observable. كده عندك subscription زيادة مش محمي (وكمان request زيادة لأنه cold).",
        "Thinking the `async` pipe alone is enough while you also `.subscribe()` to the same Observable in the constructor. You now have an extra unprotected subscription (and an extra request, since it is cold).",
      ),
      warn(
        "`take(1)` مش دايمًا حماية: لو الـ source مطلعش قيمة أبدًا (مثلًا user$ فاضي)، الـ subscription يفضل مستني للأبد. ضيف `takeUntilDestroyed` برضه.",
        "`take(1)` is not always protection: if the source never emits (say an empty user$), the subscription waits forever. Add `takeUntilDestroyed` too.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`this.http.get(url).subscribe(...)` في component — leak؟', '`this.http.get(url).subscribe(...)` in a component — a leak?'),
      options: [t('أيوه دايمًا', 'Always'), t('لأ عادة، لأنه بيكمل بعد الـ response', 'Usually not, because it completes after the response')],
      answer: 1,
      explanation: t('HTTP بيكمل. بس الـ callback ممكن يتنفذ بعد destroy لو الـ response اتأخر.', 'HTTP completes. The callback may still run after destroy if the response is late.'),
      difficulty: 'beginner',
    },
    {
      q: t('`takeUntilDestroyed()` من غير argument في `ngOnInit` — إيه اللي بيحصل؟', '`takeUntilDestroyed()` without an argument in `ngOnInit` — what happens?'),
      options: [t('شغال عادي', 'Works fine'), t('error: لازم injection context أو DestroyRef', 'Error: requires an injection context or a DestroyRef')],
      answer: 1,
      explanation: t('بيعمل inject داخليًا، والـ inject مش متاح في ngOnInit.', 'It calls inject internally, which is unavailable in ngOnInit.'),
      difficulty: 'intermediate',
    },
    {
      q: t('فين المفروض `takeUntilDestroyed` في الـ pipe؟', 'Where should `takeUntilDestroyed` go in the pipe?'),
      options: [t('أول operator', 'First'), t('آخر operator', 'Last'), t('مش فارقة', 'It does not matter')],
      answer: 1,
      explanation: t('عشان يقفل أي inner subscriptions كمان.', 'So it also closes any inner subscriptions.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صلّح الـ leaks', 'Fix the leaks'),
      difficulty: 'intermediate',
      requirements: [
        t('component فيه `interval` و `fromEvent(window, \"resize\")` و subscribe على `store.cart$`', 'A component with `interval`, `fromEvent(window, \"resize\")` and a subscribe to `store.cart$`'),
        t('حوّل اللي ينفع لـ signals واحمي الباقي', 'Convert what you can to signals and protect the rest'),
      ],
      solution: {
        lang: 'typescript',
        code: `@Component({
  selector: 'app-header',
  template: \`{{ time() | date:'HH:mm:ss' }} — {{ width() }}px — {{ cartCount() }} items\`,
  imports: [DatePipe],
})
export class HeaderComponent {
  private readonly store = inject(CartStore);
  private readonly router = inject(Router);

  readonly time = toSignal(interval(1000).pipe(map(() => new Date())), { initialValue: new Date() });
  readonly width = toSignal(
    fromEvent(window, 'resize').pipe(auditTime(100), map(() => window.innerWidth)),
    { initialValue: window.innerWidth },
  );
  readonly cartCount = toSignal(this.store.cart$.pipe(map((c) => c.items.length)), { initialValue: 0 });

  constructor() {
    // a real side effect still needs subscribe:
    this.store.checkoutCompleted$.pipe(takeUntilDestroyed())
      .subscribe(() => this.router.navigate(['/thanks']));
  }
}`,
      },
      explanation: t('toSignal بينضف أوتوماتيك، والـ side effect الوحيد محمي بـ takeUntilDestroyed. والـ Router متعمله inject كـ field لأن `inject()` مينفعش جوه callback.', 'toSignal cleans up automatically, and the one side effect is protected by takeUntilDestroyed. Router is injected as a field because `inject()` cannot be called inside a callback.'),
    },
  ],
  interview: [
    {
      q: t('إزاي بتمنع memory leaks من RxJS في Angular؟', 'How do you prevent RxJS memory leaks in Angular?'),
      a: t(
        "بالترتيب: (1) async pipe أو `toSignal` عشان مفيش subscribe يدوي خالص؛ (2) لو محتاج side effect، `takeUntilDestroyed()` في الـ injection context أو `takeUntilDestroyed(destroyRef)` برّاه، وآخر operator في الـ pipe؛ (3) في الكود القديم `takeUntil(destroy$)` مع `next/complete` في ngOnDestroy. وبعرف إن streams زي interval و fromEvent و store selectors مش بتكمل لوحدها.",
        "In order: (1) the async pipe or `toSignal` so there is no manual subscribe; (2) for side effects, `takeUntilDestroyed()` in an injection context or `takeUntilDestroyed(destroyRef)` outside it, as the last operator; (3) in legacy code `takeUntil(destroy$)` with `next/complete` in ngOnDestroy. And I know streams like interval, fromEvent and store selectors never complete on their own.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('ليه `takeUntil` قبل `switchMap` ممكن يسرّب؟', 'Why can `takeUntil` before `switchMap` leak?'),
      a: t(
        "لأن takeUntil بيكمل الـ outer stream بس. الـ switchMap بيكون عامل subscribe على inner Observable، ولما الـ outer يكمل، switchMap مش بيلغي الـ inner النشط — بيستناه يكمل. لو الـ inner لا نهائي (interval، websocket) هيفضل شغال. الحل: takeUntil آخر حاجة.",
        "Because takeUntil only completes the outer stream. switchMap holds a subscription to an inner Observable, and when the outer completes switchMap does not cancel the active inner — it waits for it to complete. If the inner is infinite (interval, websocket) it keeps running. Fix: takeUntil last.",
      ),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['angular-rxjs-interop', 'angular-lifecycle-hooks', 'angular-rxjs-flattening', 'angular-performance'],
  realWorld: [
    t('Dashboards فيها websockets و polling لازم يتقفلوا لما المستخدم يمشي.', 'Dashboards with websockets and polling that must close when the user leaves.'),
    t('Migration كود قديم من `destroy$` لـ `takeUntilDestroyed`.', 'Migrating legacy code from `destroy$` to `takeUntilDestroyed`.'),
    t('Debug لصفحة بتبطأ كل ما ترجعلها بسبب subscriptions متراكمة.', 'Debugging a page that slows down on each revisit due to piled-up subscriptions.'),
  ],
};

export default lesson;
