import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-rxjs-interop',
  title: t('Signals و RxJS مع بعض: toSignal و toObservable و rxResource', 'Signals and RxJS Together: toSignal, toObservable and rxResource'),
  summary: t(
    'إزاي تبني جسر بين العالمين: Observable لـ signal للعرض، signal لـ Observable للـ operators الزمنية، rxResource للـ async data — وامتى تستخدم signals وامتى RxJS.',
    'How to bridge the two worlds: Observable to signal for display, signal to Observable for time-based operators, rxResource for async data — and when to use signals versus RxJS.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('RxJS', 'RxJS'),
  prerequisites: ['angular-signals', 'angular-rxjs-subscriptions'],
  objectives: [
    t('تستخدم `toSignal` بخياراته: `initialValue` و `requireSync`', 'Use `toSignal` and its options: `initialValue` and `requireSync`'),
    t('تستخدم `toObservable` عشان تطبق debounce/switchMap على signal', 'Use `toObservable` to apply debounce/switchMap to a signal'),
    t('تستخدم `rxResource` و `outputFromObservable`', 'Use `rxResource` and `outputFromObservable`'),
    t('تقرر بين Signals و RxJS لكل نوع state', 'Decide between signals and RxJS for each kind of state'),
  ],
  sections: [
    sec('why', t('ليه محتاجين جسر؟', 'Why do we need a bridge?'), [
      p(
        "Angular الحديث بيبني الـ reactivity على **signals** (template، inputs، change detection zoneless)، بس الـ ecosystem كله لسه **Observables**: HttpClient، Router، Forms، NgRx، websockets. ومش بس كده — فيه حاجات RxJS أقوى فيها بمراحل: الوقت (debounce، retry، polling)، والإلغاء (switchMap)، ودمج الـ events. فالحل مش تختار واحد؛ الحل تعرف تعدّي بينهم صح. كل الـ APIs دي في `@angular/core/rxjs-interop`.",
        "Modern Angular builds reactivity on **signals** (templates, inputs, zoneless change detection), but the ecosystem is still largely **Observables**: HttpClient, Router, Forms, NgRx, websockets. And RxJS is far stronger at certain things: time (debounce, retry, polling), cancellation (switchMap), and merging events. So the answer is not to pick one; it is to cross between them correctly. All these APIs live in `@angular/core/rxjs-interop`.",
      ),
      diagram(
        t(
          `
          flowchart LR
            subgraph RX["عالم RxJS: events على مدار الوقت"]
              H["HttpClient"]
              R["Router / Forms"]
              W["WebSocket"]
            end
            subgraph SG["عالم Signals: state حالي"]
              T["Template"]
              C["computed"]
            end
            RX -->|"toSignal"| SG
            SG -->|"toObservable"| RX
          `,
          `
          flowchart LR
            subgraph RX["RxJS world: events over time"]
              H["HttpClient"]
              R["Router / Forms"]
              W["WebSocket"]
            end
            subgraph SG["Signals world: current state"]
              T["Template"]
              C["computed"]
            end
            RX -->|"toSignal"| SG
            SG -->|"toObservable"| RX
          `,
        ),
      ),
    ]),
    sec('tosignal', t('toSignal: من Observable لـ signal', 'toSignal: Observable to signal'), [
      p(
        "`toSignal(obs$)` بيعمل subscribe **فورًا** وبيحتفظ بآخر قيمة في signal، وبيعمل unsubscribe أوتوماتيك لما الـ component (أو الـ injection context) يتدمر. يعني بديل للـ async pipe بس تقدر تستخدمه في `computed` وفي الكود.",
        "`toSignal(obs$)` subscribes **immediately**, keeps the latest value in a signal, and unsubscribes automatically when the component (or injection context) is destroyed. It replaces the async pipe but is usable in `computed` and in code.",
      ),
      code('typescript', `
        import { toSignal } from '@angular/core/rxjs-interop';

        export class ProductPage {
          private readonly route = inject(ActivatedRoute);
          private readonly api = inject(ProductsApi);

          // 1) undefined until the first emission
          readonly product = toSignal(
            this.route.paramMap.pipe(switchMap((p) => this.api.getById(p.get('id')!))),
          );                                                  // Signal<Product | undefined>

          // 2) explicit initial value
          readonly online = toSignal(
            merge(fromEvent(window, 'online'), fromEvent(window, 'offline')).pipe(map(() => navigator.onLine)),
            { initialValue: navigator.onLine },
          );                                                  // Signal<boolean>

          // 3) source that emits synchronously (BehaviorSubject)
          readonly cart = toSignal(inject(CartService).items$, { requireSync: true });   // Signal<CartItem[]>

          readonly title = computed(() => this.product()?.name ?? 'Loading…');
        }
      `, {
        notes: [
          [8, 'الـ type بيبقى `T | undefined` لأن مفيش قيمة قبل أول emission.', 'The type is `T | undefined` because there is no value before the first emission.'],
          [14, '`initialValue` بيشيل الـ `undefined` من الـ type.', '`initialValue` removes `undefined` from the type.'],
          [18, '`requireSync` بيقول لـ Angular \"الـ source هيطلع قيمة فورًا\" — لو مطلعش هيرمي error.', '`requireSync` tells Angular \"the source emits synchronously\" — if it does not, it throws.'],
          [20, 'وأهم ميزة: تقدر تبني `computed` على نتيجة Observable.', 'The key benefit: you can build a `computed` on an Observable result.'],
        ],
      }),
      warn(
        "`toSignal` لازم يتنادى في **injection context** (field initializer أو constructor). لو ناديته جوه method كل مرة، هتعمل subscription جديد كل مرة وده leak. لو محتاجه برا الـ context ادّيله `{ injector }`.",
        "`toSignal` must be called in an **injection context** (field initializer or constructor). Calling it inside a method on every invocation creates a new subscription each time — a leak. If you need it outside the context, pass `{ injector }`.",
      ),
      info(
        "لو الـ Observable عمل error، قراءة الـ signal بترمي الـ error ده. خلي الـ `catchError` في الـ pipe قبل `toSignal` وحوّل الخطأ لـ state.",
        "If the Observable errors, reading the signal throws that error. Put `catchError` in the pipe before `toSignal` and turn the error into state.",
      ),
    ]),
    sec('toobservable', t('toObservable: من signal لـ Observable', 'toObservable: signal to Observable'), [
      p(
        "**امتى؟** عندك signal (input، model، state) ومحتاج تطبق عليه operators **زمنية** — أشهر حالة: search box مربوط بـ `model()` أو `signal` ومحتاج debounce و switchMap.",
        "**When?** You have a signal (input, model, state) and need **time-based** operators on it — the classic case: a search box bound to a `model()` or `signal` that needs debounce and switchMap.",
      ),
      code('typescript', `
        import { toObservable, toSignal } from '@angular/core/rxjs-interop';

        @Component({
          selector: 'app-city-search',
          imports: [FormsModule],
          template: \`
            <input [(ngModel)]="query" placeholder="City" />
            @for (c of results(); track c.id) { <li>{{ c.name }}</li> }
          \`,
        })
        export class CitySearch {
          private readonly api = inject(CitiesApi);
          readonly query = signal('');

          readonly results = toSignal(
            toObservable(this.query).pipe(
              debounceTime(300),
              distinctUntilChanged(),
              switchMap((q) => (q.length < 2 ? of([]) : this.api.search(q).pipe(catchError(() => of([]))))),
            ),
            { initialValue: [] as City[] },
          );
        }
      `, {
        notes: [
          [7, '`ngModel` بيدعم الكتابة في signal مباشرة.', '`ngModel` can write into a signal directly.'],
          [16, '`toObservable` بيطلع القيمة الحالية ثم كل تغيير.', '`toObservable` emits the current value then every change.'],
          [17, 'signal → Observable → operators → signal. ده الـ \"sandwich\" pattern.', 'signal → Observable → operators → signal. The \"sandwich\" pattern.'],
        ],
      }),
      info(
        "`toObservable` جواه `effect`، يعني القيم بتطلع **asynchronously** بعد ما الـ signals تستقر — لو غيرت الـ signal 3 مرات في نفس الـ tick هيطلع آخر قيمة بس. ده عادة ميزة مش مشكلة.",
        "`toObservable` uses an `effect` internally, so values emit **asynchronously** after signals settle — change the signal 3 times in one tick and you get only the last value. That is usually a feature, not a bug.",
      ),
    ]),
    sec('rxresource', t('rxResource و outputFromObservable', 'rxResource and outputFromObservable'), [
      p(
        "`rxResource` هو `resource` بس الـ loader بيرجع **Observable**. بيديك `value()` و `isLoading()` و `error()` و `reload()`، وبيلغي الـ request القديم لو الـ params اتغيرت (زي switchMap). مناسب لما الـ API layer عندك مبني على Observables.",
        "`rxResource` is `resource` with a loader returning an **Observable**. It gives you `value()`, `isLoading()`, `error()` and `reload()`, and cancels the old request when params change (like switchMap). Ideal when your API layer is Observable-based.",
      ),
      code('typescript', `
        import { rxResource } from '@angular/core/rxjs-interop';

        export class OrdersPage {
          private readonly api = inject(OrdersApi);
          readonly status = signal<'all' | 'paid' | 'pending'>('all');
          readonly page = signal(1);

          readonly orders = rxResource({
            params: () => ({ status: this.status(), page: this.page() }),
            stream: ({ params }) => this.api.list(params),
          });
        }
      `, {
        notes: [
          [9, '`params` computation: أي signal يتقرا هنا بيعمل reload لما يتغير.', 'The `params` computation: any signal read here triggers a reload when it changes.'],
          [10, '`stream` بيرجع Observable — الـ resource بيعمل subscribe ويلغي القديم.', '`stream` returns an Observable — the resource subscribes and cancels the previous one.'],
        ],
      }),
      code('html', `
        @if (orders.isLoading()) { <app-spinner /> }
        @if (orders.error()) { <p>Failed. <button (click)="orders.reload()">Retry</button></p> }
        @for (o of orders.value() ?? []; track o.id) { <app-order-row [order]="o" /> }
      `),
      version(
        "في Angular 20 الخيارات اتسمت `params` (كانت `request`) و `stream` لـ rxResource (كانت `loader`). الـ resource APIs لسه experimental في v20 فخلي بالك من التغييرات في الـ minor versions.",
        "In Angular 20 the options were renamed to `params` (formerly `request`) and `stream` for rxResource (formerly `loader`). Resource APIs are still experimental in v20, so watch for changes in minor versions.",
      ),
      p(
        "`outputFromObservable(obs$)` بيحول Observable لـ output للـ component، و `outputToObservable(output)` العكس — مفيد لو عايز تعمل pipe على events component ابن.",
        "`outputFromObservable(obs$)` turns an Observable into a component output, and `outputToObservable(output)` does the reverse — handy when piping a child component's events.",
      ),
      code('typescript', `
        export class SearchBox {
          readonly query = signal('');
          readonly search = outputFromObservable(
            toObservable(this.query).pipe(debounceTime(300), distinctUntilChanged()),
          );
        }
        // parent: <app-search-box (search)="onSearch($event)" />
      `),
    ]),
    sec('decide', t('Signals ولا RxJS؟', 'Signals or RxJS?'), [
      table(
        [t('المعيار', 'Criterion'), 'Signals', 'RxJS'],
        [t('نموذج', 'Model'), t('قيمة حالية (state)', 'A current value (state)'), t('events على مدار الوقت', 'Events over time')],
        [t('قراءة متزامنة', 'Synchronous read'), t('✅ `count()`', '✅ `count()`'), t('❌ (إلا BehaviorSubject)', '❌ (except BehaviorSubject)')],
        [t('Derived state', 'Derived state'), t('`computed` glitch-free', '`computed`, glitch-free'), t('combineLatest ممكن يطلع حالات وسطية', 'combineLatest may emit intermediate states')],
        [t('وقت و إلغاء', 'Time and cancellation'), '❌', t('✅ debounce، switchMap، retry', '✅ debounce, switchMap, retry')],
        [t('Unsubscribe', 'Unsubscribe'), t('مش محتاج', 'Not needed'), t('لازم تفكر فيه', 'You must think about it')],
        ['Change detection', t('دقيق (zoneless-friendly)', 'Fine-grained (zoneless-friendly)'), t('محتاج async pipe أو toSignal', 'Needs the async pipe or toSignal')],
      ),
      ul(
        ["**State الـ UI والـ component** (selected tab، form flags، cart) → signals.", "**UI and component state** (selected tab, form flags, cart) → signals."],
        ["**قراءة بيانات معتمدة على state** → `httpResource` / `rxResource`.", "**Reading data that depends on state** → `httpResource` / `rxResource`."],
        ["**Events معقدة** (typeahead، websockets، polling، retries، drag) → RxJS ثم `toSignal` للعرض.", "**Complex events** (typeahead, websockets, polling, retries, drag) → RxJS, then `toSignal` for display."],
        ["**Mutations** (POST/PUT) → `HttpClient` Observable مع flattening operator مناسب.", "**Mutations** (POST/PUT) → an `HttpClient` Observable with the right flattening operator."],
      ),
      mistake(
        "تعمل `effect(() => this.query$.next(this.query()))` عشان تحول signal لـ Subject بإيدك. ده بالظبط اللي `toObservable` بيعمله صح. وبرضه بلاش `obs$.subscribe(v => this.sig.set(v))` يدوي — استخدم `toSignal`.",
        "Writing `effect(() => this.query$.next(this.query()))` to pipe a signal into a Subject by hand. That is exactly what `toObservable` does properly. Likewise avoid a manual `obs$.subscribe(v => this.sig.set(v))` — use `toSignal`.",
      ),
      best(
        "الـ \"sandwich\": signals على الأطراف (input من المستخدم، output للـ template)، و RxJS في النص للشغل الزمني. ده بيديك أحسن ما في العالمين.",
        "The \"sandwich\": signals at the edges (user input, template output), RxJS in the middle for time-based work. You get the best of both worlds.",
      ),
      tip(
        "لو بتعمل migration لكود قديم، ابدأ بالـ templates: بدّل `obs$ | async` بـ `toSignal(obs$)` واقرأه كـ `value()`. الـ services تفضل Observables لحد ما تحتاج تغيرها.",
        "When migrating legacy code, start with templates: replace `obs$ | async` with `toSignal(obs$)` and read it as `value()`. Services can stay Observable-based until you need to change them.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`toSignal(http.get<User>(url))` من غير options — الـ type؟', '`toSignal(http.get<User>(url))` without options — the type?'),
      options: ['Signal<User>', 'Signal<User | undefined>', 'Observable<User>'],
      answer: 1,
      explanation: t('مفيش قيمة قبل أول response.', 'There is no value before the first response.'),
      difficulty: 'intermediate',
    },
    {
      q: t('عايز debounce على signal. تعمل إيه؟', 'You want to debounce a signal. What do you do?'),
      options: [t('`computed` مع setTimeout', '`computed` with setTimeout'), t('`toObservable` ثم `debounceTime` ثم `toSignal`', '`toObservable`, then `debounceTime`, then `toSignal`'), t('`effect` بس', 'Just an `effect`')],
      answer: 1,
      explanation: t('الـ signals مالهاش operators زمنية.', 'Signals have no time-based operators.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`toSignal` جوه method بتتنادى مع كل click — المشكلة؟', '`toSignal` inside a method called on every click — the problem?'),
      options: [t('مفيش', 'None'), t('subscription جديد كل مرة ومحتاج injection context', 'A new subscription each time and it needs an injection context')],
      answer: 1,
      explanation: t('اعمله مرة واحدة كـ field.', 'Create it once as a field.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Product list بـ signals و RxJS', 'A product list with signals and RxJS'),
      difficulty: 'advanced',
      requirements: [
        t('`search` signal مربوط بـ input مع debounce 300ms', 'A `search` signal bound to an input with a 300ms debounce'),
        t('`category` signal من غير debounce', 'A `category` signal without debounce'),
        t('`rxResource` بيجيب المنتجات بالاتنين', 'An `rxResource` fetches products using both'),
      ],
      hints: [t('اعمل `debouncedSearch` بـ toSignal(toObservable(...)) واستخدمه في الـ params.', 'Build `debouncedSearch` with toSignal(toObservable(...)) and use it in params.')],
      solution: {
        lang: 'typescript',
        code: `export class ProductList {
  private readonly api = inject(ProductsApi);
  readonly search = signal('');
  readonly category = signal<string>('all');

  private readonly debouncedSearch = toSignal(
    toObservable(this.search).pipe(debounceTime(300), map((s) => s.trim()), distinctUntilChanged()),
    { initialValue: '' },
  );

  readonly products = rxResource({
    params: () => ({ q: this.debouncedSearch(), category: this.category() }),
    stream: ({ params }) => this.api.list(params),
  });

  readonly count = computed(() => this.products.value()?.length ?? 0);
}`,
      },
      explanation: t('الـ debounce بيتعمل في RxJS، والنتيجة signal بتدخل في params الـ resource، والـ category بيأثر فورًا. الـ resource بيلغي الطلب القديم.', 'Debouncing happens in RxJS, the result is a signal feeding the resource params, and category applies immediately. The resource cancels stale requests.'),
    },
  ],
  interview: [
    {
      q: t('Signals هتلغي RxJS في Angular؟', 'Will signals replace RxJS in Angular?'),
      a: t(
        "لأ. الـ signals بقت الأساس للـ state والـ change detection لأنها synchronous و glitch-free ومش محتاجة unsubscribe. بس RxJS لسه الأداة الصح للـ events على مدار الوقت: debounce، cancellation، retry، websockets، merge. Angular نفسه بيقدم `@angular/core/rxjs-interop` (toSignal، toObservable، rxResource، takeUntilDestroyed) عشان يشتغلوا مع بعض، و RxJS بقى optional للتطبيقات البسيطة بس.",
        "No. Signals became the foundation for state and change detection because they are synchronous, glitch-free and need no unsubscribe. But RxJS remains the right tool for events over time: debounce, cancellation, retry, websockets, merging. Angular itself ships `@angular/core/rxjs-interop` (toSignal, toObservable, rxResource, takeUntilDestroyed) so they work together; RxJS is merely optional for simple apps.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إيه الفرق بين `toSignal` والـ async pipe؟', 'What is the difference between `toSignal` and the async pipe?'),
      a: t(
        "الاتنين بيعملوا subscribe و unsubscribe أوتوماتيك. الـ async pipe عايش في الـ template بس، وكل استخدام = subscription جديد. `toSignal` بيعمل subscription واحد في الـ class، والنتيجة signal تقدر تستخدمها في `computed` و `effect` وفي أكتر من مكان في الـ template، وبيشتغل كويس مع zoneless. عيبه إنه بيعمل subscribe فورًا حتى لو الـ template مش بيعرض القيمة.",
        "Both subscribe and unsubscribe automatically. The async pipe lives only in the template and each usage is a new subscription. `toSignal` creates one subscription in the class, and the resulting signal can be used in `computed`, `effect` and many template spots, and works well with zoneless. Its downside: it subscribes eagerly even if the template is not showing the value.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['angular-signals', 'angular-rxjs-subscriptions', 'angular-http', 'angular-state-management'],
  realWorld: [
    t('Migration تدريجي لتطبيقات Angular 14 لـ signals مع الحفاظ على services الـ RxJS.', 'Gradually migrating Angular 14 apps to signals while keeping RxJS services.'),
    t('Typeahead بـ signal input و debounce في RxJS.', 'A typeahead with a signal input and RxJS debounce.'),
    t('صفحات list بـ rxResource و filters كـ signals.', 'List pages using rxResource with filters as signals.'),
  ],
};

export default lesson;
