import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-lifecycle-hooks',
  title: t('الـ Lifecycle Hooks: عمر الـ component من الولادة للموت', 'Lifecycle Hooks: a Component from Birth to Destruction'),
  summary: t(
    'كل hook بيتنادى امتى وبالترتيب ده ليه: `ngOnChanges` و `ngOnInit` و `ngAfterViewInit` و `ngOnDestroy` و `DestroyRef`، ومكانهم في Angular الحديث.',
    'When each hook runs and why in that order: `ngOnChanges`, `ngOnInit`, `ngAfterViewInit`, `ngOnDestroy`, `DestroyRef`, and where they fit in modern Angular.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  group: t('الأساسيات', 'Fundamentals'),
  prerequisites: ['angular-components-templates', 'angular-services-di'],
  objectives: [
    t('ترتب الـ lifecycle hooks صح وتعرف كل واحد بيتنادى كام مرة', 'Order the lifecycle hooks correctly and know how often each runs'),
    t('تفرق بين الـ constructor و `ngOnInit` وتعرف تحط الكود فين', 'Distinguish the constructor from `ngOnInit` and know where code belongs'),
    t('تستخدم `ngOnChanges` و `SimpleChanges` للتفاعل مع تغيير الـ inputs', 'Use `ngOnChanges` and `SimpleChanges` to react to input changes'),
    t('تنضف الـ resources بـ `ngOnDestroy` أو `DestroyRef`', 'Clean up resources with `ngOnDestroy` or `DestroyRef`'),
    t('تعرف البدائل الحديثة: signals و `afterNextRender`', 'Know the modern alternatives: signals and `afterNextRender`'),
  ],
  sections: [
    sec('what', t('يعني إيه lifecycle؟', 'What is the lifecycle?'), [
      p(
        "بص، كل component في Angular ليه \"عمر\": Angular بيعمله (instance)، بيدي له الـ inputs، بيرسم الـ template بتاعه، بيعمله update كل ما الداتا تتغير، وفي الآخر بيشيله من الـ DOM لما تروح route تانية أو `@if` يبقى false. الـ **lifecycle hooks** هي methods لو كتبتها في الـ class، Angular هينادي عليها في لحظات معينة من العمر ده.",
        "Every Angular component has a \"life\": Angular instantiates it, sets its inputs, renders its template, updates it whenever data changes, and finally removes it from the DOM when you navigate away or an `@if` becomes false. **Lifecycle hooks** are methods that, if you define them on the class, Angular calls at specific moments in that life.",
      ),
      p(
        "فكر فيها زي موظف جديد في شركة: أول يوم بيستلم الـ laptop (constructor)، بعدين بيعرف الـ tasks بتاعته (inputs → `ngOnChanges`)، بيبدأ شغل (`ngOnInit`)، المكتب بيتجهز حواليه (`ngAfterViewInit`)، وآخر يوم بيسلم العهدة (`ngOnDestroy`).",
        "Think of a new employee: on day one they receive a laptop (constructor), then learn their tasks (inputs → `ngOnChanges`), start working (`ngOnInit`), the office is set up around them (`ngAfterViewInit`), and on the last day they hand everything back (`ngOnDestroy`).",
      ),
      diagram(
        t(
          `
          flowchart TD
            C["constructor - الـ DI بس"] --> OC["ngOnChanges - لو فيه inputs"]
            OC --> OI["ngOnInit - مرة واحدة"]
            OI --> DC["ngDoCheck - كل CD"]
            DC --> ACI["ngAfterContentInit - مرة"]
            ACI --> ACC["ngAfterContentChecked - كل CD"]
            ACC --> AVI["ngAfterViewInit - مرة"]
            AVI --> AVC["ngAfterViewChecked - كل CD"]
            AVC -->|"تغيير جديد"| OC
            AVC --> D["ngOnDestroy - مرة قبل الإزالة"]
          `,
          `
          flowchart TD
            C["constructor - DI only"] --> OC["ngOnChanges - if it has inputs"]
            OC --> OI["ngOnInit - once"]
            OI --> DC["ngDoCheck - every CD"]
            DC --> ACI["ngAfterContentInit - once"]
            ACI --> ACC["ngAfterContentChecked - every CD"]
            ACC --> AVI["ngAfterViewInit - once"]
            AVI --> AVC["ngAfterViewChecked - every CD"]
            AVC -->|"next change"| OC
            AVC --> D["ngOnDestroy - once before removal"]
          `,
        ),
        t('ترتيب الـ hooks. اللي مكتوب جنبه \"مرة\" بيتنادى مرة واحدة بس.', 'Hook order. Those marked \"once\" run a single time.'),
      ),
    ]),
    sec('order', t('كل hook بيعمل إيه', 'What each hook does'), [
      table(
        [t('الـ Hook', 'Hook'), t('امتى', 'When'), t('استخدامه المعتاد', 'Typical use')],
        ['constructor', t('لما الـ class تتعمل', 'When the class is instantiated'), t('`inject()` بس — الـ inputs لسه مش موجودة', 'Only `inject()` — inputs are not set yet')],
        ['ngOnChanges', t('قبل `ngOnInit` وبعد كل تغيير في input reference', 'Before `ngOnInit` and after every input reference change'), t('تتفاعل مع input اتغير', 'React to a changed input')],
        ['ngOnInit', t('مرة واحدة بعد أول `ngOnChanges`', 'Once, after the first `ngOnChanges`'), t('initialization محتاج الـ inputs: تحميل داتا', 'Initialization needing inputs: loading data')],
        ['ngDoCheck', t('مع كل change detection', 'On every change detection'), t('custom change detection (نادرًا)', 'Custom change detection (rare)')],
        ['ngAfterContentInit', t('بعد ما الـ projected content يتعمل', 'After projected content is initialized'), t('تقرا `@ContentChild`', 'Read `@ContentChild` results')],
        ['ngAfterViewInit', t('بعد ما الـ view والـ children يترسموا', 'After the view and its children render'), t('تقرا `@ViewChild`، تشغل library محتاجة DOM', 'Read `@ViewChild`, start a DOM-dependent library')],
        ['ngOnDestroy', t('قبل ما الـ component يتشال', 'Right before the component is removed'), t('cleanup: timers، subscriptions، listeners', 'Cleanup: timers, subscriptions, listeners')],
      ),
      code('typescript', `
        import { Component, Input, OnChanges, OnInit, OnDestroy, SimpleChanges } from '@angular/core';

        @Component({
          selector: 'app-lifecycle-demo',
          template: \`<p>Order #{{ orderId }}</p>\`,
        })
        export class LifecycleDemo implements OnChanges, OnInit, OnDestroy {
          @Input() orderId = 0;

          constructor() { console.log('constructor', this.orderId); }
          ngOnChanges(changes: SimpleChanges) { console.log('ngOnChanges', changes['orderId']?.currentValue); }
          ngOnInit() { console.log('ngOnInit', this.orderId); }
          ngOnDestroy() { console.log('ngOnDestroy'); }
        }

        // parent template: <app-lifecycle-demo [orderId]="42" />
      `, {
        notes: [
          [7, 'الـ `implements` اختياري بس بيخلي الـ compiler يتأكد إنك كتبت اسم الـ method صح.', '`implements` is optional but lets the compiler verify you spelled the method name correctly.'],
          [10, 'في الـ constructor الـ input لسه بالـ default (0).', 'In the constructor the input still has its default (0).'],
          [12, 'في `ngOnInit` الـ input وصل خلاص.', 'By `ngOnInit` the input has arrived.'],
        ],
        output: `
          constructor 0
          ngOnChanges 42
          ngOnInit 42
          ngOnDestroy   (when removed)
        `,
      }),
      info(
        "الـ classic `@Input()` decorator لسه شغال، بس في Angular الحديث بنستخدم `input()` signal. هنشرحها في [[angular-signal-components]]. هنا استخدمنا `@Input()` عشان `ngOnChanges` معمول له أساسًا.",
        "The classic `@Input()` decorator still works, but modern Angular uses the `input()` signal. We cover it in [[angular-signal-components]]. Here we use `@Input()` because `ngOnChanges` was designed around it.",
      ),
    ]),
    sec('constructor-vs-init', t('Constructor ولا ngOnInit؟', 'Constructor or ngOnInit?'), [
      p(
        "دي أشهر سؤال في الـ interviews. القاعدة: الـ **constructor** للـ DI وتجهيز fields بسيطة. أي حاجة محتاجة **inputs** (زي إنك تجيب order بالـ id بتاعه) لازم تبقى في `ngOnInit` أو أحسن: `computed`/`effect` على signal input. ليه؟ عشان Angular بيعمل الـ instance الأول وبعدين يحط الـ inputs.",
        "This is the most common interview question. Rule: the **constructor** is for DI and simple field setup. Anything needing **inputs** (like fetching an order by its id) belongs in `ngOnInit` — or better, a `computed`/`effect` on a signal input. Why? Angular creates the instance first and only then assigns inputs.",
      ),
      code('typescript', `
        @Component({ selector: 'app-order-details', template: \`{{ order?.total }}\` })
        export class OrderDetails implements OnInit {
          private readonly api = inject(OrdersApi);   // OK: DI in a field initializer
          @Input({ required: true }) id!: number;
          order?: Order;

          constructor() {
            // this.api.get(this.id)  -> BUG: id is undefined here
          }

          ngOnInit() {
            this.api.get(this.id).subscribe((o) => (this.order = o));
          }
        }
      `, {
        notes: [
          [3, 'الـ `inject()` في field initializer = injection context سليم.', '`inject()` in a field initializer is a valid injection context.'],
          [8, 'هنا الـ `id` لسه `undefined` — الـ request هيروح لـ `/orders/undefined`.', 'Here `id` is still `undefined` — the request would hit `/orders/undefined`.'],
          [12, 'هنا الـ input موجود.', 'Here the input is available.'],
        ],
      }),
      warn(
        "`ngOnInit` بيتنادى **مرة واحدة**. لو الـ parent غير الـ `id` بعدين (زي route `/orders/1` → `/orders/2` بنفس الـ component)، `ngOnInit` مش هيتنادى تاني والصفحة هتفضل على order 1. الحل: `ngOnChanges`، أو signal input + `computed`/`resource`.",
        "`ngOnInit` runs **once**. If the parent changes `id` later (e.g. route `/orders/1` → `/orders/2` reusing the component), `ngOnInit` will not run again and the page keeps showing order 1. Fix: `ngOnChanges`, or a signal input + `computed`/`resource`.",
      ),
    ]),
    sec('changes', t('ngOnChanges و SimpleChanges', 'ngOnChanges and SimpleChanges'), [
      code('typescript', `
        export class PriceTag implements OnChanges {
          @Input() price = 0;
          @Input() currency = 'EGP';
          trend: 'up' | 'down' | 'same' = 'same';

          ngOnChanges(changes: SimpleChanges) {
            const c = changes['price'];
            if (c && !c.firstChange) {
              this.trend = c.currentValue > c.previousValue ? 'up' : c.currentValue < c.previousValue ? 'down' : 'same';
            }
          }
        }
      `, {
        notes: [
          [6, '`changes` فيه بس الـ inputs اللي اتغيرت في الدورة دي.', '`changes` contains only the inputs that changed this cycle.'],
          [8, '`firstChange` بيبقى true في أول مرة — مفيش previous نقارن بيه.', '`firstChange` is true the first time — there is no previous value to compare.'],
        ],
      }),
      mistake(
        "`ngOnChanges` بيشتغل على تغيير الـ **reference** بس. لو الـ parent عمل `items.push(x)` على نفس الـ array، الـ hook مش هيتنادى. اعمل immutable update: `items = [...items, x]`.",
        "`ngOnChanges` fires only on **reference** changes. If the parent calls `items.push(x)` on the same array the hook does not fire. Use immutable updates: `items = [...items, x]`.",
      ),
    ]),
    sec('view', t('ngAfterViewInit وقراءة الـ DOM', 'ngAfterViewInit and reading the DOM'), [
      p(
        "لو محتاج تمسك عنصر من الـ template (canvas لـ chart، input تعمله focus)، لازم تستنى الـ view يترسم. `@ViewChild` بيبقى جاهز في `ngAfterViewInit` (أو في `ngOnInit` لو `static: true` والعنصر مش جوه `@if`).",
        "If you need an element from the template (a canvas for a chart, an input to focus), you must wait for the view to render. `@ViewChild` is ready in `ngAfterViewInit` (or in `ngOnInit` with `static: true` when the element is not inside an `@if`).",
      ),
      code('typescript', `
        import { AfterViewInit, Component, ElementRef, ViewChild, inject, DestroyRef } from '@angular/core';
        import Chart from 'chart.js/auto';

        @Component({ selector: 'app-sales-chart', template: \`<canvas #canvas></canvas>\` })
        export class SalesChart implements AfterViewInit {
          @ViewChild('canvas') canvas!: ElementRef<HTMLCanvasElement>;
          private chart?: Chart;

          constructor() {
            inject(DestroyRef).onDestroy(() => this.chart?.destroy());
          }

          ngAfterViewInit() {
            this.chart = new Chart(this.canvas.nativeElement, {
              type: 'bar',
              data: { labels: ['Jan', 'Feb'], datasets: [{ label: 'Sales', data: [120, 190] }] },
            });
          }
        }
      `, {
        notes: [
          [6, 'الـ `#canvas` في الـ template هو الـ selector.', 'The `#canvas` template reference is the selector.'],
          [10, '`DestroyRef.onDestroy` = بديل حديث لـ `ngOnDestroy` تقدر تسجله من أي injection context.', '`DestroyRef.onDestroy` is a modern alternative to `ngOnDestroy` that can be registered from any injection context.'],
          [14, 'هنا الـ canvas موجود في الـ DOM.', 'Here the canvas exists in the DOM.'],
        ],
      }),
      warn(
        "لو غيرت state بيظهر في الـ template جوه `ngAfterViewInit` هتاخد `ExpressionChangedAfterItHasBeenCheckedError` في dev mode، لأن Angular خلص check للـ view خلاص. الحل غالبًا: احسب القيمة بدري (computed)، أو استخدم signal.",
        "Changing template-bound state inside `ngAfterViewInit` triggers `ExpressionChangedAfterItHasBeenCheckedError` in dev mode, because Angular already checked that view. Usually the fix is to compute the value earlier (computed) or use a signal.",
      ),
      version(
        "Angular 17+ فيه `afterNextRender` و `afterRender` (اتسمى `afterEveryRender` في v20) — أنسب لشغل DOM من `ngAfterViewInit` لأنهم مش بيشتغلوا على السيرفر في SSR. التفاصيل في [[angular-change-detection]].",
        "Angular 17+ offers `afterNextRender` and `afterRender` (renamed `afterEveryRender` in v20) — better for DOM work than `ngAfterViewInit` because they never run on the server during SSR. Details in [[angular-change-detection]].",
      ),
    ]),
    sec('destroy', t('ngOnDestroy و DestroyRef: التنضيف', 'ngOnDestroy and DestroyRef: cleanup'), [
      p(
        "أي حاجة بتفضل شغالة بعد ما الـ component يموت = **memory leak**: `setInterval`، subscription على Observable مش بيخلص، `window.addEventListener`، WebSocket. لازم تقفلها.",
        "Anything that keeps running after the component dies is a **memory leak**: `setInterval`, a subscription to a never-completing Observable, `window.addEventListener`, a WebSocket. You must close them.",
      ),
      code('typescript', `
        import { Component, DestroyRef, inject, signal } from '@angular/core';
        import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
        import { interval } from 'rxjs';

        @Component({ selector: 'app-clock', template: \`{{ now() | date: 'HH:mm:ss' }}\`, imports: [DatePipe] })
        export class Clock {
          protected readonly now = signal(new Date());

          constructor() {
            // 1) RxJS: completes automatically on destroy
            interval(1000).pipe(takeUntilDestroyed()).subscribe(() => this.now.set(new Date()));

            // 2) Plain browser API: register cleanup with DestroyRef
            const onResize = () => console.log(window.innerWidth);
            window.addEventListener('resize', onResize);
            inject(DestroyRef).onDestroy(() => window.removeEventListener('resize', onResize));
          }
        }
      `, {
        notes: [
          [11, '`takeUntilDestroyed()` جوه الـ constructor بياخد الـ DestroyRef لوحده. هنفصلها في [[angular-rxjs-subscriptions]].', '`takeUntilDestroyed()` inside the constructor picks up the DestroyRef automatically. Covered in depth in [[angular-rxjs-subscriptions]].'],
          [16, 'الـ cleanup جنب الـ setup — أوضح من إنه يبقى في method تانية بعيدة.', 'Cleanup sits next to setup — clearer than a distant method.'],
        ],
      }),
      tip(
        "`DestroyRef` بيشتغل كمان في services و directives، وتقدر تعمل helper function زي `injectResize()` بتسجل الـ listener والـ cleanup مع بعض — حاجة مستحيلة مع `ngOnDestroy`.",
        "`DestroyRef` also works in services and directives, and lets you write helpers like `injectResize()` that register both listener and cleanup — impossible with `ngOnDestroy`.",
      ),
    ]),
    sec('modern', t('الـ hooks في Angular الحديث', 'Hooks in modern Angular'), [
      p(
        "مع signals، أغلب استخدامات الـ hooks اتلغت: بدل `ngOnChanges` بتعمل `computed()` على `input()`، وبدل `ngAfterViewInit` + `@ViewChild` بتستخدم `viewChild()` signal و `afterNextRender`، وبدل `ngOnDestroy` بتستخدم `DestroyRef`/`takeUntilDestroyed`. `ngOnInit` لسه مستخدم كتير وهو مش غلط.",
        "With signals most hook usage disappears: instead of `ngOnChanges` you write `computed()` over an `input()`; instead of `ngAfterViewInit` + `@ViewChild` you use the `viewChild()` signal and `afterNextRender`; instead of `ngOnDestroy` you use `DestroyRef`/`takeUntilDestroyed`. `ngOnInit` is still widely used and not wrong.",
      ),
      table(
        [t('Classic', 'Classic'), t('البديل الحديث', 'Modern equivalent')],
        ['ngOnChanges + @Input', 'input() + computed() / effect()'],
        ['@ViewChild + ngAfterViewInit', 'viewChild() + afterNextRender()'],
        ['ngOnDestroy', 'DestroyRef.onDestroy / takeUntilDestroyed()'],
        ['ngDoCheck', t('غالبًا مش محتاجه مع signals', 'Rarely needed with signals')],
      ),
      code('typescript', `
        export class PriceTagModern {
          readonly price = input.required<number>();
          private previous = 0;
          readonly trend = computed(() => {
            const now = this.price();
            const t = now > this.previous ? 'up' : now < this.previous ? 'down' : 'same';
            this.previous = now;
            return t;
          });
        }
      `, {
        notes: [[4, 'الـ `computed` بيتحسب تاني بس لما `price` يتغير.', 'The `computed` re-evaluates only when `price` changes.']],
      }),
      mistake(
        "إنك تحط logic تقيل في `ngDoCheck` أو `ngAfterViewChecked` — دول بيتنادوا مع **كل** change detection (كل click، كل HTTP response). ممكن يبطأ الصفحة كلها.",
        "Putting heavy logic in `ngDoCheck` or `ngAfterViewChecked` — they run on **every** change detection (every click, every HTTP response). It can slow down the whole page.",
      ),
      best(
        "للكود الجديد: signals للـ derived state، `DestroyRef` للـ cleanup، `afterNextRender` للـ DOM. استخدم الـ classic hooks لما تشتغل في codebase قديم أو مع `@Input` decorators.",
        "For new code: signals for derived state, `DestroyRef` for cleanup, `afterNextRender` for DOM work. Use classic hooks in older codebases or with `@Input` decorators.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي hook بيتنادى الأول لو الـ component عنده inputs؟', 'Which hook runs first when the component has inputs?'),
      options: [t('`ngOnInit`', '`ngOnInit`'), t('`ngOnChanges`', '`ngOnChanges`'), t('`ngAfterViewInit`', '`ngAfterViewInit`')],
      answer: 1,
      explanation: t('`ngOnChanges` بيتنادى قبل `ngOnInit` بالقيم الأولى للـ inputs.', '`ngOnChanges` runs before `ngOnInit` with the initial input values.'),
      difficulty: 'beginner',
    },
    {
      q: t('الـ route اتغير من `/orders/1` لـ `/orders/2` بنفس الـ component والصفحة فضلت على 1. ليه؟', 'The route changed from `/orders/1` to `/orders/2` reusing the component, but the page still shows 1. Why?'),
      options: [t('`ngOnInit` بيتنادى مرة واحدة بس', '`ngOnInit` runs only once'), t('الـ router فيه bug', 'The router is buggy'), t('لازم `ngDoCheck`', 'You need `ngDoCheck`')],
      answer: 0,
      explanation: t('الـ component اتعمله reuse، فلازم تتفاعل مع التغيير (input signal أو paramMap).', 'The component is reused, so you must react to the change (a signal input or paramMap).'),
      difficulty: 'intermediate',
    },
    {
      q: t('`items.push(x)` في الـ parent — هل `ngOnChanges` في الـ child هيتنادى؟', 'The parent calls `items.push(x)` — will the child\'s `ngOnChanges` fire?'),
      options: [t('أيوه', 'Yes'), t('لأ، الـ reference ما اتغيرش', 'No, the reference did not change')],
      answer: 1,
      explanation: t('المقارنة بالـ reference (`===`).', 'Comparison is by reference (`===`).'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه ميزة `DestroyRef` على `ngOnDestroy`؟', 'What is the advantage of `DestroyRef` over `ngOnDestroy`?'),
      options: [
        t('ممكن تسجل cleanup من أي injection context، حتى helper functions', 'You can register cleanup from any injection context, including helper functions'),
        t('أسرع', 'It is faster'),
        t('بيشتغل بعد الـ destroy', 'It runs after destruction'),
      ],
      answer: 0,
      explanation: t('ده اللي بيسمح بـ composable helpers زي `takeUntilDestroyed`.', 'That is what enables composable helpers like `takeUntilDestroyed`.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Countdown timer من غير leaks', 'A leak-free countdown timer'),
      difficulty: 'beginner',
      requirements: [
        t('component بياخد input `seconds` وبيعد تنازلي لحد صفر', 'A component taking a `seconds` input and counting down to zero'),
        t('يبدأ العد بعد ما الـ input يوصل', 'Start counting only after the input arrives'),
        t('يوقف الـ timer لو الـ component اتشال', 'Stop the timer if the component is removed'),
      ],
      hints: [t('استخدم `ngOnInit` و `DestroyRef`.', 'Use `ngOnInit` and `DestroyRef`.')],
      expected: t('لو شلت الـ component بـ `@if` قبل الصفر، مفيش logs تانية في الـ console.', 'If you remove the component with `@if` before zero, no further logs appear.'),
      solution: {
        lang: 'typescript',
        code: `import { Component, DestroyRef, Input, OnInit, inject, signal } from '@angular/core';

@Component({
  selector: 'app-countdown',
  template: \`<span>{{ left() }}s</span>\`,
})
export class Countdown implements OnInit {
  @Input({ required: true }) seconds!: number;
  protected readonly left = signal(0);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit() {
    this.left.set(this.seconds);
    const id = setInterval(() => {
      this.left.update((s) => s - 1);
      console.log('tick', this.left());
      if (this.left() <= 0) clearInterval(id);
    }, 1000);
    this.destroyRef.onDestroy(() => clearInterval(id));
  }
}`,
      },
      explanation: t(
        'الـ `seconds` متاح في `ngOnInit` مش في الـ constructor، والـ `DestroyRef` بيضمن إن الـ interval يتقفل حتى لو الـ component مات قبل الصفر.',
        '`seconds` is available in `ngOnInit`, not the constructor, and `DestroyRef` guarantees the interval is cleared even if the component dies before zero.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين الـ constructor و `ngOnInit`؟', 'What is the difference between the constructor and `ngOnInit`?'),
      a: t(
        "الـ constructor ده TypeScript/JS عادي بيتنادى لما Angular يعمل الـ instance، ومكانه الـ DI بس. الـ inputs لسه مش متحطة. `ngOnInit` بيتنادى مرة واحدة بعد أول `ngOnChanges`، يعني الـ inputs جاهزة، فهو مكان الـ initialization اللي محتاج inputs زي تحميل الداتا.",
        "The constructor is plain TS/JS invoked when Angular creates the instance; it is for DI only, and inputs are not yet set. `ngOnInit` runs once after the first `ngOnChanges`, so inputs are ready — the place for initialization that needs inputs, like loading data.",
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('ولو الـ input اتغير بعد كده؟', 'And if the input changes later?')],
      mistakes: [t('إنك تقول الاتنين زي بعض.', 'Saying the two are equivalent.')],
    },
    {
      q: t('عندك `ExpressionChangedAfterItHasBeenCheckedError`. بيحصل ليه وتحله إزاي؟', 'You hit `ExpressionChangedAfterItHasBeenCheckedError`. Why, and how do you fix it?'),
      a: t(
        "في dev mode، Angular بيعمل check تاني بعد الـ CD عشان يتأكد إن الـ bindings ما اتغيرتش. لو غيرت قيمة في `ngAfterViewInit` أو في child بيعدل parent state أثناء الـ check، هيرمي الـ error. الحل: انقل الحساب قبل الـ render (computed/`ngOnInit`)، أو خلي الـ state signal، أو راجع الـ data flow (الـ child ما يعدلش الـ parent بشكل sync). `setTimeout` بيخبي المشكلة بس مش حل.",
        "In dev mode Angular runs a second check after CD to verify bindings did not change. If you change a value in `ngAfterViewInit`, or a child mutates parent state during the check, it throws. Fixes: compute before rendering (computed/`ngOnInit`), make the state a signal, or fix the data flow (children must not synchronously mutate the parent). `setTimeout` only hides the problem.",
      ),
      level: 'mid',
      kind: 'debugging',
    },
    {
      q: t('إزاي تمنع memory leaks في component؟', 'How do you prevent memory leaks in a component?'),
      a: t(
        "اقفل أي resource طويل العمر: subscriptions بـ `takeUntilDestroyed()` أو `async` pipe أو `toSignal`، الـ timers والـ listeners بـ `DestroyRef.onDestroy`، والـ third-party libraries بـ `destroy()`. HTTP calls بتخلص لوحدها بس ممكن تلغيها برضه عشان ماتعملش set لـ state بعد الـ destroy.",
        "Close every long-lived resource: subscriptions via `takeUntilDestroyed()`, the `async` pipe or `toSignal`; timers and listeners via `DestroyRef.onDestroy`; third-party libraries via their `destroy()`. HTTP calls complete on their own, but cancelling them avoids setting state after destruction.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['angular-component-communication', 'angular-signal-components', 'angular-change-detection', 'angular-rxjs-subscriptions'],
  realWorld: [
    t('تحميل تفاصيل منتج حسب الـ id في صفحة المنتج.', 'Loading product details by id on a product page.'),
    t('تشغيل Chart.js أو Leaflet map بعد ما الـ canvas/div يترسم، وعمل `destroy()` عند الخروج.', 'Starting Chart.js or a Leaflet map after the canvas/div renders and calling `destroy()` on exit.'),
    t('قفل WebSocket لأسعار البورصة لما المستخدم يسيب الصفحة.', 'Closing a stock-price WebSocket when the user leaves the page.'),
  ],
};

export default lesson;
