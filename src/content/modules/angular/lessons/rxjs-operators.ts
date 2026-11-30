import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-rxjs-operators',
  title: t('الـ Operators الأساسية: transform و filter و time', 'Core Operators: Transform, Filter and Time'),
  summary: t(
    'map و filter و tap و scan و startWith و take و first و distinctUntilChanged و debounceTime و throttleTime و auditTime و delay — كل operator امتى وليه، بسيناريوهات حقيقية زي search box وزرار حفظ.',
    'map, filter, tap, scan, startWith, take, first, distinctUntilChanged, debounceTime, throttleTime, auditTime and delay — when and why for each, with real scenarios like a search box and a save button.',
  ),
  difficulty: 'intermediate',
  minutes: 25,
  group: t('RxJS', 'RxJS'),
  prerequisites: ['angular-rxjs-observables'],
  objectives: [
    t('تفهم الـ pipeable operator كـ function من Observable لـ Observable', 'Understand a pipeable operator as a function from Observable to Observable'),
    t('تستخدم operators التحويل: `map` و `scan` و `startWith` و `tap`', 'Use transformation operators: `map`, `scan`, `startWith`, `tap`'),
    t('تستخدم operators الفلترة: `filter` و `take` و `first` و `skip` و `distinctUntilChanged`', 'Use filtering operators: `filter`, `take`, `first`, `skip`, `distinctUntilChanged`'),
    t('تختار صح بين `debounceTime` و `throttleTime` و `auditTime`', 'Choose correctly between `debounceTime`, `throttleTime` and `auditTime`'),
    t('تكتب custom operator', 'Write a custom operator'),
  ],
  sections: [
    sec('what', t('الـ operator من جوه', 'What an operator really is'), [
      p(
        "الـ pipeable operator مجرد **function بتاخد Observable وترجع Observable جديد**. مش بيعدل الـ source؛ بيلفه. `source.pipe(a, b, c)` هي بالظبط `c(b(a(source)))`. عشان كده الترتيب مهم جدًا: كل operator بيشوف اللي طالع من اللي قبله بس — زي خط تجميع في مصنع عربيات: محطة الدهان مبتشوفش غير العربية اللي خلصت من محطة اللحام.",
        "A pipeable operator is simply a **function that takes an Observable and returns a new Observable**. It does not modify the source; it wraps it. `source.pipe(a, b, c)` is exactly `c(b(a(source)))`. That is why order matters a lot: each operator only sees the output of the previous one — like a car assembly line: the paint station only sees cars that left the welding station.",
      ),
      diagram(`
        flowchart LR
          S["source$: 1 2 3 4 5"] --> F["filter: odd"] --> M["map: x * 10"] --> O["result$: 10 30 50"]
      `),
      code('typescript', `
        import { Observable, OperatorFunction } from 'rxjs';

        // a hand-written map — this is (almost) what RxJS does
        function myMap<T, R>(fn: (v: T) => R): OperatorFunction<T, R> {
          return (source: Observable<T>) =>
            new Observable<R>((subscriber) =>
              source.subscribe({
                next: (v) => subscriber.next(fn(v)),
                error: (e) => subscriber.error(e),
                complete: () => subscriber.complete(),
              }),
            );
        }

        of(1, 2, 3).pipe(myMap((x) => x * 2)).subscribe(console.log);
      `, {
        notes: [
          [4, '`OperatorFunction<T, R>` = type لـ function بتاخد `Observable<T>` وترجع `Observable<R>`.', '`OperatorFunction<T, R>` is the type of a function from `Observable<T>` to `Observable<R>`.'],
          [7, 'لما حد يعمل subscribe على الناتج، احنا بنعمل subscribe على الـ source — السلسلة كلها lazy.', 'When someone subscribes to the result we subscribe to the source — the whole chain is lazy.'],
          [11, 'الـ return value من `source.subscribe` (Subscription) بيرجع كـ teardown فالـ unsubscribe بيوصل للـ source.', 'The Subscription returned by `source.subscribe` becomes the teardown, so unsubscribing propagates to the source.'],
        ],
        output: `
          2
          4
          6
        `,
      }),
      table(
        [t('الفئة', 'Category'), 'Operators', t('في الدرس ده؟', 'In this lesson?')],
        [t('تحويل', 'Transformation'), 'map, scan, startWith, pairwise', '✅'],
        [t('فلترة', 'Filtering'), 'filter, take, first, skip, distinctUntilChanged, takeWhile', '✅'],
        [t('زمني', 'Time'), 'debounceTime, throttleTime, auditTime, delay', '✅'],
        [t('Utility', 'Utility'), 'tap, finalize', '✅'],
        [t('Flattening', 'Flattening'), 'switchMap, mergeMap, concatMap, exhaustMap', '[[angular-rxjs-flattening]]'],
        [t('تجميع', 'Combination'), 'combineLatest, forkJoin, withLatestFrom, merge, zip', '[[angular-rxjs-combination]]'],
        [t('أخطاء', 'Errors'), 'catchError, retry, timeout', '[[angular-rxjs-errors]]'],
        [t('إيقاف', 'Completion'), 'takeUntil, takeUntilDestroyed', '[[angular-rxjs-subscriptions]]'],
      ),
    ]),
    sec('transform', t('التحويل: map و scan و startWith و pairwise', 'Transformation: map, scan, startWith, pairwise'), [
      h('map', 'map'),
      p(
        "**امتى؟** لما كل قيمة محتاجة تتحول لشكل تاني: response الـ API لـ view model، event لـ value. **ليه؟** عشان الـ component ياخد بالظبط اللي محتاجه. خلي الـ function **pure** — من غير side effects.",
        "**When?** When each value must become another shape: API response to view model, event to value. **Why?** So the component receives exactly what it needs. Keep the function **pure** — no side effects.",
      ),
      code('typescript', `
        readonly products$ = this.http.get<ApiPage<ProductDto>>('/api/products').pipe(
          map((page) => page.data),
          map((dtos) => dtos.map((d) => ({ id: d.id, title: d.name, price: d.price_cents / 100 }))),
        );
      `, {
        notes: [[3, 'خلي بالك: `map` الأولى بتاعة RxJS (على الـ stream) والتانية `Array.map` (على الـ array).', 'Note: the outer `map` is RxJS (on the stream), the inner one is `Array.map` (on the array).']],
      }),
      h('scan', 'scan'),
      p(
        "**امتى؟** لما محتاج **تراكم** state عبر الوقت — زي `reduce` بس بيطلع كل قيمة وسطية. **سيناريو:** عداد clicks، infinite scroll بيجمع الصفحات، reducer صغير.",
        "**When?** When you need to **accumulate** state over time — like `reduce` but emitting every intermediate result. **Scenario:** a click counter, infinite scroll accumulating pages, a tiny reducer.",
      ),
      code('typescript', `
        // infinite scroll: every "load more" appends the next page
        readonly loadMore$ = new Subject<void>();

        readonly items$ = this.loadMore$.pipe(
          startWith(undefined),
          scan((page) => page + 1, 0),
          concatMap((page) => this.api.page(page)),
          scan((all, pageItems) => [...all, ...pageItems], [] as Item[]),
        );
      `, {
        notes: [
          [5, '`startWith` بيبعت قيمة أولى فورًا عشان الصفحة الأولى تتحمل من غير click.', '`startWith` emits an initial value immediately so page one loads without a click.'],
          [6, 'أول `scan` بيحسب رقم الصفحة: 1، 2، 3...', 'The first `scan` computes the page number: 1, 2, 3...'],
          [8, 'تاني `scan` بيجمع كل العناصر في array واحدة.', 'The second `scan` accumulates all items into one array.'],
        ],
      }),
      h('pairwise', 'pairwise'),
      p(
        "بيطلع `[previous, current]`. **سيناريو:** تعرف اتجاه الـ scroll (فوق ولا تحت) عشان تخبي الـ header.",
        "Emits `[previous, current]`. **Scenario:** detecting scroll direction (up or down) to hide the header.",
      ),
      code('typescript', `
        fromEvent(window, 'scroll').pipe(
          map(() => window.scrollY),
          pairwise(),
          map(([prev, curr]) => (curr > prev ? 'down' : 'up')),
          distinctUntilChanged(),
        ).subscribe((dir) => this.headerHidden.set(dir === 'down'));
      `),
    ]),
    sec('tap', t('tap و finalize: side effects بأمان', 'tap and finalize: side effects safely'), [
      p(
        "`tap` بيشوف القيمة ويرجعها **زي ما هي**. **امتى؟** logging، تحديث loading flag، analytics، كتابة في cache. **ليه مش جوه map؟** عشان `map` المفروض pure؛ خلط side effects جواه بيخلي الكود صعب يتفهم ويتعمله test.",
        "`tap` observes a value and passes it through **unchanged**. **When?** Logging, toggling a loading flag, analytics, writing to a cache. **Why not inside map?** Because `map` should be pure; mixing side effects into it makes code hard to read and test.",
      ),
      code('typescript', `
        save(order: Order) {
          this.saving.set(true);
          return this.http.post<Order>('/api/orders', order).pipe(
            tap((saved) => this.analytics.track('order_saved', { id: saved.id })),
            tap({ error: (e) => console.error('save failed', e) }),
            finalize(() => this.saving.set(false)),
          );
        }
      `, {
        notes: [
          [5, '`tap` بياخد observer كامل — ممكن تتفرج على `error` و `complete` كمان.', '`tap` accepts a full observer — you can also observe `error` and `complete`.'],
          [6, '`finalize` بيتنفذ في **كل** الحالات: complete أو error أو unsubscribe — مكان مثالي لإطفاء الـ spinner.', '`finalize` runs in **every** case: complete, error or unsubscribe — the perfect place to stop a spinner.'],
        ],
      }),
      mistake(
        "تحط `this.loading = false` في `next` بس. لو الـ request فشل أو اتلغى (switchMap)، الـ spinner هيفضل يلف للأبد. استخدم `finalize`.",
        "Setting `this.loading = false` only in `next`. If the request fails or is cancelled (switchMap), the spinner spins forever. Use `finalize`.",
      ),
    ]),
    sec('filtering', t('الفلترة: filter و take و first و distinctUntilChanged', 'Filtering: filter, take, first, distinctUntilChanged'), [
      table(
        ['Operator', t('بيعمل إيه', 'What it does'), t('سيناريو', 'Scenario')],
        ['filter(pred)', t('يعدي اللي بيحقق الشرط', 'Passes values matching a predicate'), t('تجاهل search أقل من 3 حروف', 'Ignore searches shorter than 3 chars')],
        ['take(n)', t('أول n قيم ثم complete', 'First n values then complete'), t('أول 3 محاولات بس', 'Only the first 3 attempts')],
        ['first(pred?)', t('أول قيمة (تحقق الشرط) ثم complete — error لو خلص فاضي', 'First (matching) value then complete — errors if source completes empty'), t('استنى لحد ما المستخدم يبقى logged in', 'Wait until the user is logged in')],
        ['skip(n)', t('يتجاهل أول n', 'Ignores the first n'), t('تجاهل القيمة الابتدائية لـ BehaviorSubject', 'Skip a BehaviorSubject\'s initial value')],
        ['takeWhile(pred, inclusive?)', t('يكمل طول ما الشرط صح', 'Continues while predicate holds'), t('countdown لحد صفر', 'Countdown to zero')],
        ['distinctUntilChanged(cmp?)', t('يمنع التكرار المتتالي', 'Suppresses consecutive duplicates'), t('مفيش request لو النص ما اتغيرش', 'No request if the text did not change')],
        ['distinctUntilKeyChanged(key)', t('نفس اللي فوق على property', 'Same, keyed on a property'), t('غيّر بس لما `id` يتغير', 'React only when `id` changes')],
      ),
      code('typescript', `
        // guard-like wait: continue only once the session is ready
        this.auth.user$.pipe(
          filter((u): u is User => u !== null),
          first(),
        ).subscribe((user) => this.loadDashboard(user));

        // OTP countdown 60 -> 0
        readonly secondsLeft$ = timer(0, 1000).pipe(
          map((i) => 60 - i),
          takeWhile((s) => s >= 0),
        );
      `, {
        notes: [
          [3, 'type predicate بيخلي الـ type بعد الفلتر `User` مش `User | null`.', 'A type predicate narrows the type after the filter to `User` instead of `User | null`.'],
          [4, '`first()` بيعمل complete فمش محتاج unsubscribe.', '`first()` completes, so no unsubscribe is needed.'],
          [10, 'لما الشرط يبقى false بيعمل complete والـ timer بيقف.', 'When the predicate becomes false it completes and the timer stops.'],
        ],
      }),
      warn(
        "`distinctUntilChanged` بيقارن بـ `===`. لو كل مرة بتطلع object جديد بنفس المحتوى، هيعتبره مختلف. ادّيله comparator: `distinctUntilChanged((a, b) => a.id === b.id)` أو استخدم `distinctUntilKeyChanged('id')`.",
        "`distinctUntilChanged` compares with `===`. If you emit a new object with the same content each time, it counts as different. Pass a comparator: `distinctUntilChanged((a, b) => a.id === b.id)` or use `distinctUntilKeyChanged('id')`.",
      ),
      info(
        "`first()` مقابل `take(1)`: الاتنين بياخدوا قيمة ويكملوا، بس `first()` بيرمي `EmptyError` لو الـ source كمل من غير ولا قيمة، و `take(1)` بيكمل بهدوء. في guards و resolvers ده فرق مهم.",
        "`first()` vs `take(1)`: both take one value and complete, but `first()` throws `EmptyError` if the source completes without emitting, while `take(1)` completes quietly. In guards and resolvers this difference matters.",
      ),
    ]),
    sec('time', t('Operators الوقت: debounce vs throttle vs audit', 'Time operators: debounce vs throttle vs audit'), [
      p(
        "دي أكتر حتة الناس بتلخبط فيها. التلاتة بيقللوا عدد القيم، بس بطرق مختلفة. تخيل الأسانسير: **debounce** = الأسانسير مش بيقفل غير لما الناس **تبطل تدخل** لمدة 3 ثواني. **throttle** = بياخد أول واحد ويقفل الباب 3 ثواني يتجاهل الباقي. **audit** = يستنى 3 ثواني من أول ما حد يدخل وبعدين يطلع بـ **آخر** حالة.",
        "This is where people get confused most. All three reduce the number of values, but differently. Picture an elevator: **debounce** = the door closes only after people **stop entering** for 3 seconds. **throttle** = it takes the first person and shuts the door for 3 seconds, ignoring the rest. **audit** = it waits 3 seconds after the first person enters, then leaves with the **latest** state.",
      ),
      diagram(
        t(
          `
          flowchart TB
            IN["المدخلات: a b c ... وقفة ... d"]
            IN --> D["debounceTime 300: c ثم d — بعد ما الدنيا تهدى"]
            IN --> T["throttleTime 300: a ثم d — أول واحدة في كل نافذة"]
            IN --> A["auditTime 300: c ثم d — آخر واحدة في كل نافذة"]
          `,
          `
          flowchart TB
            IN["input: a b c ... pause ... d"]
            IN --> D["debounceTime 300: c then d — after things go quiet"]
            IN --> T["throttleTime 300: a then d — first of each window"]
            IN --> A["auditTime 300: c then d — last of each window"]
          `,
        ),
      ),
      table(
        ['Operator', t('بيطلع إيه', 'Emits'), t('امتى تستخدمه', 'Use when')],
        ['debounceTime(ms)', t('آخر قيمة بعد سكوت ms', 'The last value after ms of silence'), t('search box، autosave form، resize نهائي', 'Search box, form autosave, final resize')],
        ['throttleTime(ms)', t('أول قيمة ثم يتجاهل ms', 'The first value, then ignores for ms'), t('زرار ممكن يتداس كتير، infinite scroll trigger', 'Button spam, infinite scroll trigger')],
        ['auditTime(ms)', t('آخر قيمة في كل نافذة ms', 'The last value in each ms window'), t('scroll position، mouse move، drag', 'Scroll position, mouse move, drag')],
        ['sampleTime(ms)', t('آخر قيمة كل ms ثابتة', 'The latest value every fixed ms'), t('تحديث dashboard من websocket سريع', 'Refreshing a dashboard from a fast websocket')],
        ['delay(ms)', t('نفس القيم متأخرة', 'Same values, delayed'), t('محاكاة latency في الـ mocks', 'Simulating latency in mocks')],
      ),
      h('سيناريو كامل: search box', 'Full scenario: a search box'),
      code('typescript', `
        @Component({
          selector: 'app-user-search',
          imports: [ReactiveFormsModule, AsyncPipe],
          template: \`
            <input [formControl]="query" placeholder="Search users" />
            @for (u of results$ | async; track u.id) { <p>{{ u.name }}</p> }
          \`,
        })
        export class UserSearchComponent {
          private readonly api = inject(UsersApi);
          readonly query = new FormControl('', { nonNullable: true });

          readonly results$ = this.query.valueChanges.pipe(
            map((q) => q.trim()),
            debounceTime(300),
            distinctUntilChanged(),
            filter((q) => q.length === 0 || q.length >= 2),
            switchMap((q) => (q ? this.api.search(q) : of([]))),
          );
        }
      `, {
        notes: [
          [15, '`trim` قبل الـ distinct عشان `\"ali \"` و `\"ali\"` يتعاملوا كنفس القيمة.', '`trim` before distinct so `\"ali \"` and `\"ali\"` count as the same value.'],
          [16, 'استنى المستخدم يبطل كتابة 300ms — بدل request لكل حرف.', 'Wait until the user stops typing for 300ms — instead of a request per keystroke.'],
          [17, 'لو كتب وبعدين مسح ورجع لنفس الكلمة، مفيش request جديد.', 'If they type, delete and return to the same word, no new request.'],
          [19, '`switchMap` بيلغي الـ request القديم لو المستخدم كتب حاجة جديدة — [[angular-rxjs-flattening]].', '`switchMap` cancels the stale request when the user types something new — [[angular-rxjs-flattening]].'],
        ],
      }),
      mistake(
        "تحط `debounceTime` **بعد** `switchMap`. كده الـ requests كلها بتتبعت والـ debounce بيأخر الـ results بس. الـ debounce لازم يكون **قبل** أي operator بيعمل شغل مكلف.",
        "Putting `debounceTime` **after** `switchMap`. Then every request is still sent and debounce only delays the results. Debounce must come **before** any operator doing expensive work.",
      ),
    ]),
    sec('custom', t('اكتب operator بتاعك', 'Write your own operator'), [
      p(
        "أسهل طريقة: function بترجع `pipe(...)` من operators موجودة. **امتى؟** لما نفس السلسلة بتتكرر في أكتر من مكان — زي تنضيف input الـ search.",
        "The easiest way: a function that returns `pipe(...)` of existing operators. **When?** When the same chain repeats in several places — like sanitizing search input.",
      ),
      code('typescript', `
        import { pipe, debounceTime, distinctUntilChanged, filter, map } from 'rxjs';

        export function searchTerm(minLength = 2, wait = 300) {
          return pipe(
            map((q: string) => q.trim().toLowerCase()),
            debounceTime(wait),
            distinctUntilChanged(),
            filter((q) => q.length === 0 || q.length >= minLength),
          );
        }

        // usage
        this.query.valueChanges.pipe(searchTerm(), switchMap((q) => this.api.search(q)));
      `),
      best(
        "رتّب الـ operators: (1) تنضيف وتحويل رخيص → (2) فلترة وتقليل (debounce/distinct/filter) → (3) الشغل المكلف (HTTP) → (4) معالجة الأخطاء → (5) side effects و share. كل ما تفلتر بدري كل ما توفر شغل.",
        "Order operators as: (1) cheap cleanup/transform → (2) filtering and reduction (debounce/distinct/filter) → (3) expensive work (HTTP) → (4) error handling → (5) side effects and sharing. The earlier you filter, the more work you save.",
      ),
      tip(
        "لو بتستخدم Angular forms، `valueChanges` مش بيبعت القيمة الابتدائية. لو محتاجها ضيف `startWith(this.query.value)`.",
        "With Angular forms, `valueChanges` does not emit the initial value. If you need it, add `startWith(this.query.value)`.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('محتاج تعمل autosave للـ form بعد ما المستخدم يبطل يكتب ثانيتين. أنهي operator؟', 'You want to autosave a form 2 seconds after the user stops typing. Which operator?'),
      options: ['throttleTime(2000)', 'debounceTime(2000)', 'auditTime(2000)', 'delay(2000)'],
      answer: 1,
      explanation: t('debounce بيستنى فترة سكوت ثم يطلع آخر قيمة.', 'Debounce waits for a quiet period, then emits the last value.'),
      difficulty: 'beginner',
    },
    {
      q: t('زرار "Like" المستخدم بيدوس عليه 10 مرات في الثانية. عايز أول ضغطة تتنفذ فورًا والباقي يتجاهل ثانية. أنهي؟', 'A "Like" button is clicked 10 times per second. You want the first click to fire immediately and ignore the rest for a second. Which?'),
      options: ['debounceTime(1000)', 'throttleTime(1000)', 'auditTime(1000)'],
      answer: 1,
      explanation: t('throttle بيطلع الأول فورًا ثم يتجاهل.', 'Throttle emits the first immediately, then ignores.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه الفرق بين `first()` و `take(1)` لو الـ source كمل فاضي؟', 'What is the difference between `first()` and `take(1)` if the source completes empty?'),
      options: [t('مفيش فرق', 'No difference'), t('`first()` بيرمي EmptyError و `take(1)` بيكمل عادي', '`first()` throws EmptyError, `take(1)` completes normally'), t('`take(1)` بيرمي error', '`take(1)` throws')],
      answer: 1,
      explanation: t('`first` بيفترض إن لازم يبقى فيه قيمة.', '`first` assumes there must be a value.'),
      difficulty: 'intermediate',
    },
    {
      q: t('فين أحسن مكان لإطفاء loading spinner؟', 'Where is the best place to turn off a loading spinner?'),
      options: [t('في `next`', 'In `next`'), t('في `tap`', 'In `tap`'), t('في `finalize`', 'In `finalize`')],
      answer: 2,
      explanation: t('`finalize` بيشتغل مع complete و error و unsubscribe.', '`finalize` runs on complete, error and unsubscribe.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Live validation لاسم المستخدم', 'Live username availability'),
      difficulty: 'intermediate',
      requirements: [
        t('input اسم مستخدم بيتحقق من الـ API إن الاسم متاح', 'A username input that checks availability via the API'),
        t('متبعتش request لأقل من 3 حروف أو لنفس القيمة', 'No request for fewer than 3 characters or for the same value'),
        t('اعرض حالة: checking / available / taken', 'Show a status: checking / available / taken'),
      ],
      hints: [t('`startWith` جوه الـ switchMap عشان تطلع "checking" فورًا.', 'Use `startWith` inside switchMap to emit "checking" immediately.')],
      solution: {
        lang: 'typescript',
        code: `type Status = 'idle' | 'checking' | 'available' | 'taken';

readonly username = new FormControl('', { nonNullable: true });

readonly status$: Observable<Status> = this.username.valueChanges.pipe(
  map((v) => v.trim()),
  debounceTime(400),
  distinctUntilChanged(),
  switchMap((name) =>
    name.length < 3
      ? of<Status>('idle')
      : this.api.isAvailable(name).pipe(
          map((ok): Status => (ok ? 'available' : 'taken')),
          startWith<Status>('checking'),
        ),
  ),
);`,
      },
      explanation: t('الـ debounce والـ distinct بيقللوا الـ requests، و `startWith` جوه الـ inner observable بيدي feedback فوري، و `switchMap` بيلغي الفحص القديم.', 'Debounce and distinct cut requests, `startWith` inside the inner observable gives instant feedback, and `switchMap` cancels stale checks.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين debounceTime و throttleTime بمثال.', 'Explain debounceTime vs throttleTime with an example.'),
      a: t(
        "`debounceTime(300)` بيستنى لحد ما الـ source يسكت 300ms ويطلع **آخر** قيمة — مناسب للـ search box عشان request واحد بعد ما المستخدم يخلص كتابة. `throttleTime(300)` بيطلع **أول** قيمة فورًا ويتجاهل الباقي لمدة 300ms — مناسب لمنع spam على زرار أو تحديد معدل الـ scroll handler. لو محتاج آخر قيمة في كل نافذة (زي position أثناء drag) استخدم `auditTime`.",
        "`debounceTime(300)` waits until the source is silent for 300ms and emits the **last** value — good for a search box so one request fires after typing stops. `throttleTime(300)` emits the **first** value immediately and ignores the rest for 300ms — good for preventing button spam or rate-limiting a scroll handler. If you need the latest value per window (like position during a drag), use `auditTime`.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('ابني search typeahead كامل بـ RxJS واشرح ترتيب الـ operators.', 'Build a full search typeahead with RxJS and explain the operator order.'),
      a: t(
        "`valueChanges.pipe(map(trim), debounceTime(300), distinctUntilChanged(), filter(len >= 2), switchMap(q => api.search(q).pipe(catchError(() => of([])))))`. التنضيف الأول عشان الـ distinct يقارن صح، الـ debounce والـ distinct والـ filter قبل الـ HTTP عشان يقللوا الـ requests، و `switchMap` يلغي الـ requests القديمة (race conditions)، و `catchError` **جوه** الـ switchMap عشان خطأ واحد مايموتش الـ stream كله.",
        "`valueChanges.pipe(map(trim), debounceTime(300), distinctUntilChanged(), filter(len >= 2), switchMap(q => api.search(q).pipe(catchError(() => of([])))))`. Cleanup first so distinct compares correctly; debounce, distinct and filter before HTTP to reduce requests; `switchMap` cancels stale requests (race conditions); `catchError` **inside** switchMap so one failure does not kill the whole stream.",
      ),
      level: 'mid',
      kind: 'coding',
      mistakes: [t('`catchError` برا الـ switchMap — أول error بيقفل الـ search للأبد.', '`catchError` outside switchMap — the first error kills search forever.')],
    },
  ],
  related: ['angular-rxjs-flattening', 'angular-rxjs-combination', 'angular-rxjs-errors', 'angular-reactive-forms'],
  realWorld: [
    t('Typeahead search في أي admin panel.', 'Typeahead search in any admin panel.'),
    t('Autosave لـ drafts (إيميل، مقال) بـ debounceTime.', 'Autosaving drafts (email, article) with debounceTime.'),
    t('Countdown لـ OTP و rate limiting لأزرار الدفع.', 'OTP countdowns and rate-limiting payment buttons.'),
  ],
};

export default lesson;
