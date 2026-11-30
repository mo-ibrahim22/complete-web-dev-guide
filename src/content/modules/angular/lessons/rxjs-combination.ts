import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-rxjs-combination',
  title: t('دمج الـ streams: combineLatest و forkJoin و withLatestFrom و merge و zip', 'Combining Streams: combineLatest, forkJoin, withLatestFrom, merge and zip'),
  summary: t(
    'إزاي تجمع أكتر من Observable في واحد: dashboard بيستنى كذا API، filters بتتجمع مع بعض، زرار بياخد آخر قيمة من form، و events من مصادر مختلفة.',
    'How to combine several Observables into one: a dashboard waiting on several APIs, filters combined together, a button taking the latest form value, and events from different sources.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('RxJS', 'RxJS'),
  prerequisites: ['angular-rxjs-operators'],
  objectives: [
    t('تفرق بين combineLatest و forkJoin في التوقيت والإكمال', 'Distinguish combineLatest from forkJoin in timing and completion'),
    t('تستخدم `withLatestFrom` لما stream واحد بس هو اللي يحرك', 'Use `withLatestFrom` when only one stream should trigger'),
    t('تستخدم `merge` و `zip` و `race` في سيناريوهات مناسبة', 'Use `merge`, `zip` and `race` in fitting scenarios'),
    t('تتجنب الـ traps: stream مش بيطلع، forkJoin مش بيكمل', 'Avoid the traps: a stream that never emits, a forkJoin that never completes'),
  ],
  sections: [
    sec('overview', t('نظرة عامة', 'Overview'), [
      p(
        "في [[angular-rxjs-flattening]] كان عندنا stream بيولد streams. هنا عندنا **كذا stream موجودين بالفعل** وعايزين نجمعهم. السؤال اللي بيحدد الـ operator: **امتى الناتج يطلع؟** مع كل تغيير؟ لما الكل يخلص؟ لما واحد معين يتحرك بس؟",
        "In [[angular-rxjs-flattening]] we had a stream producing streams. Here we have **several existing streams** we want to combine. The question that picks the operator: **when should the result emit?** On every change? When all finish? Only when one specific stream moves?",
      ),
      table(
        ['Operator', t('بيطلع امتى', 'Emits when'), t('الناتج', 'Result'), t('بيكمل امتى', 'Completes when')],
        ['combineLatest([a, b])', t('أي واحد يطلع (بعد ما الكل يطلع مرة)', 'Any emits (after all emitted once)'), '[latestA, latestB]', t('الكل يكمل', 'All complete')],
        ['forkJoin([a, b])', t('مرة واحدة لما الكل يكمل', 'Once, when all complete'), '[lastA, lastB]', t('مع الطلعة', 'With that emission')],
        ['a.pipe(withLatestFrom(b))', t('a بس يطلع', 'Only a emits'), '[a, latestB]', t('a يكمل', 'a completes')],
        ['merge(a, b)', t('أي واحد يطلع', 'Any emits'), t('القيمة نفسها', 'The value itself'), t('الكل يكمل', 'All complete')],
        ['zip([a, b])', t('لما يبقى فيه زوج كامل', 'When a full pair exists'), '[a_n, b_n]', t('أي واحد يكمل وبافره فاضي', 'Any completes with empty buffer')],
        ['race([a, b])', t('أول واحد يطلع يكسب', 'The first to emit wins'), t('قيم الكسبان بس', 'Only the winner\'s values'), t('الكسبان يكمل', 'Winner completes')],
      ),
    ]),
    sec('combinelatest', t('combineLatest: كل تغيير يعيد الحساب', 'combineLatest: recompute on every change'), [
      p(
        "**امتى؟** عندك أكتر من مصدر **state** (filters، sort، page) والناتج لازم يتحسب من **آخر قيمة لكل واحد** مع أي تغيير. زي الـ Excel: أي خلية تتغير الـ formula تتحسب تاني. **ليه؟** declarative: انت بتوصف العلاقة مش خطوات التحديث.",
        "**When?** You have several **state** sources (filters, sort, page) and the result must be computed from **the latest value of each** on any change. Like Excel: any cell changes and the formula recomputes. **Why?** It is declarative: you describe the relationship, not update steps.",
      ),
      code('typescript', `
        readonly category = new FormControl<string>('all', { nonNullable: true });
        readonly sort = new FormControl<'price' | 'name'>('name', { nonNullable: true });
        readonly page$ = new BehaviorSubject(1);

        readonly products$ = combineLatest({
          category: this.category.valueChanges.pipe(startWith(this.category.value)),
          sort: this.sort.valueChanges.pipe(startWith(this.sort.value)),
          page: this.page$,
        }).pipe(
          debounceTime(0),
          switchMap(({ category, sort, page }) => this.api.products({ category, sort, page })),
        );
      `, {
        notes: [
          [5, 'الـ dictionary syntax بيطلع object بأسماء بدل array — أوضح بكتير.', 'The dictionary syntax emits an object with names instead of an array — much clearer.'],
          [6, 'من غير `startWith`، `valueChanges` مش هيطلع غير لما المستخدم يغير → combineLatest مش هيطلع خالص!', 'Without `startWith`, `valueChanges` only emits on user change → combineLatest never emits at all!'],
          [10, '`debounceTime(0)` بيجمع تغييرات حصلت في نفس الـ tick (مثلًا reset للـ category والـ page مع بعض) في request واحد.', '`debounceTime(0)` batches changes made in the same tick (e.g. resetting category and page together) into one request.'],
        ],
      }),
      warn(
        "combineLatest **مش بيطلع ولا مرة** غير لما **كل** الـ sources تطلع قيمة واحدة على الأقل. لو واحد منهم ماطلعش (Subject عادي، valueChanges من غير startWith) الشاشة هتفضل فاضية ومفيش error. ده أشهر bug في الـ operator ده.",
        "combineLatest **never emits** until **every** source has emitted at least once. If one has not (a plain Subject, valueChanges without startWith) the screen stays empty with no error. This is the most common bug with this operator.",
      ),
      info(
        "مع الـ signals، الحالة دي بتتكتب `computed()` أو `resource({ params: () => ({ category: c(), sort: s() }) })` من غير الـ trap ده لأن الـ signal دايمًا عنده قيمة. شوف [[angular-rxjs-interop]].",
        "With signals this case becomes a `computed()` or `resource({ params: () => ({ category: c(), sort: s() }) })` without that trap, because a signal always has a value. See [[angular-rxjs-interop]].",
      ),
    ]),
    sec('forkjoin', t('forkJoin: استنى الكل يخلص', 'forkJoin: wait for everything to finish'), [
      p(
        "**امتى؟** عندك كذا request **مستقلين** محتاج نتايجهم كلها مع بعض **مرة واحدة**: صفحة dashboard بتحمل stats و orders و notifications. زي `Promise.all`. **ليه؟** بيشغلهم بالتوازي فالوقت الكلي = أبطأ request مش مجموعهم.",
        "**When?** You have several **independent** requests and need all results together, **once**: a dashboard loading stats, orders and notifications. Like `Promise.all`. **Why?** They run in parallel, so total time = the slowest request, not the sum.",
      ),
      code('typescript', `
        readonly dashboard$ = forkJoin({
          stats: this.api.stats(),
          orders: this.api.recentOrders(),
          alerts: this.api.alerts().pipe(catchError(() => of([]))),
        });

        // template
        // @if (dashboard$ | async; as d) { <app-stats [data]="d.stats" /> ... }
      `, {
        notes: [
          [4, 'لو أي request فشل، forkJoin كله بيفشل وبتخسر الباقي. خلي الـ requests الاختيارية تعمل fallback لوحدها.', 'If any request fails the whole forkJoin fails and you lose the rest. Give optional requests their own fallback.'],
        ],
      }),
      diagram(
        t(
          `
          flowchart LR
            F["forkJoin"] --> S["stats: 300ms"]
            F --> O["orders: 800ms"]
            F --> A["alerts: 500ms"]
            S --> R["النتيجة بعد 800ms = أبطأ request"]
            O --> R
            A --> R
          `,
          `
          flowchart LR
            F["forkJoin"] --> S["stats: 300ms"]
            F --> O["orders: 800ms"]
            F --> A["alerts: 500ms"]
            S --> R["Result after 800ms = the slowest request"]
            O --> R
            A --> R
          `,
        ),
      ),
      mistake(
        "تستخدم forkJoin مع stream مش بيكمل (`valueChanges`، `paramMap`، `BehaviorSubject`، `interval`). forkJoin مش هيطلع أبدًا. لو محتاج قيمة واحدة منهم ضيف `take(1)`، أو استخدم combineLatest.",
        "Using forkJoin with a never-completing stream (`valueChanges`, `paramMap`, a `BehaviorSubject`, `interval`). forkJoin will never emit. Add `take(1)` if you need one value from it, or use combineLatest.",
      ),
      tip(
        "forkJoin بياخد **آخر** قيمة من كل source قبل ما يكمل. مع HTTP (قيمة واحدة) ده مش فارق، بس مع streams بتطلع كذا قيمة خلي بالك.",
        "forkJoin takes the **last** value of each source before completion. With HTTP (one value) it makes no difference, but with multi-value streams keep it in mind.",
      ),
    ]),
    sec('withlatestfrom', t('withLatestFrom: واحد بيحرك والتاني بيتقرا', 'withLatestFrom: one triggers, the other is read'), [
      p(
        "**امتى؟** عندك **event** (click، submit) ومحتاج معاه **آخر قيمة** من state تاني — بس التغيير في الـ state نفسه مش المفروض يعمل حاجة. **ليه مش combineLatest؟** لأن combineLatest هيطلع مع كل تغيير في الـ form، يعني كأن المستخدم داس submit مع كل حرف!",
        "**When?** You have an **event** (click, submit) and need the **latest value** of other state with it — but changes to that state alone should do nothing. **Why not combineLatest?** Because combineLatest would emit on every form change, as if the user pressed submit on every keystroke!",
      ),
      code('typescript', `
        readonly submit$ = new Subject<void>();

        readonly saved$ = this.submit$.pipe(
          withLatestFrom(this.form.valueChanges.pipe(startWith(this.form.getRawValue())), this.auth.user$),
          filter(([, , user]) => !!user),
          exhaustMap(([, value, user]) => this.api.save({ ...value, ownerId: user!.id })),
        );
      `, {
        notes: [
          [4, 'الـ submit هو الوحيد اللي بيحرك. الـ form والـ user بيتقروا بس.', 'Submit is the only trigger. The form and user are only read.'],
          [4, 'لو الـ form أو user$ ماطلعوش قبل الـ submit، الـ click هيضيع بصمت — نفس trap الـ combineLatest.', 'If the form or user$ has not emitted before submit, the click is silently dropped — same trap as combineLatest.'],
          [6, '`exhaustMap` يمنع double submit.', '`exhaustMap` prevents double submit.'],
        ],
      }),
      tip(
        "في الكود الحديث، لو الـ state signal فممكن ببساطة تقرأه جوه الـ handler: `this.submit$.pipe(exhaustMap(() => this.api.save(this.formValue())))`. مفيش داعي لـ withLatestFrom.",
        "In modern code, if the state is a signal you can simply read it inside the handler: `this.submit$.pipe(exhaustMap(() => this.api.save(this.formValue())))`. No need for withLatestFrom.",
      ),
    ]),
    sec('merge-zip-race', t('merge و zip و race و concat', 'merge, zip, race and concat'), [
      h('merge', 'merge'),
      p(
        "بيدمج قيم كذا stream من **نفس النوع** في stream واحد بترتيب وصولها. **سيناريو:** الـ list تتحدث لما: المستخدم يدوس refresh **أو** websocket يقول فيه تحديث **أو** كل 60 ثانية.",
        "Merges values from several streams of the **same kind** into one, in arrival order. **Scenario:** the list refreshes when the user clicks refresh **or** a websocket announces an update **or** every 60 seconds.",
      ),
      code('typescript', `
        readonly orders$ = merge(
          this.refreshClick$,
          this.socket.on('orders:changed'),
          interval(60_000),
        ).pipe(
          startWith(null),
          switchMap(() => this.api.orders()),
        );
      `),
      h('zip', 'zip'),
      p(
        "بيستنى **زوج** — القيمة رقم n من كل stream. **سيناريو نادر نسبيًا:** تربط كل request بالـ response بتاعه بالترتيب، أو animation steps. خلي بالك: لو stream أسرع من التاني الـ buffer بيكبر.",
        "Waits for **pairs** — the nth value of each stream. **A relatively rare scenario:** pairing each request with its response in order, or animation steps. Careful: if one stream is faster, its buffer grows.",
      ),
      h('race', 'race'),
      p(
        "أول stream يطلع قيمة يكسب والباقي يتلغي. **سيناريو:** timeout يدوي — `race(this.api.load(), timer(5000).pipe(map(() => cachedData)))` — لو الـ API اتأخر اعرض الـ cache.",
        "The first stream to emit wins and the rest are unsubscribed. **Scenario:** a manual timeout — `race(this.api.load(), timer(5000).pipe(map(() => cachedData)))` — show the cache if the API is late.",
      ),
      h('concat', 'concat'),
      p(
        "بيشغل الـ streams **ورا بعض**: التاني ميبدأش غير لما الأول يكمل. **سيناريو:** اعرض بيانات الـ cache فورًا وبعدين البيانات الجديدة: `concat(of(cached), this.api.fresh())`.",
        "Runs streams **one after another**: the second starts only after the first completes. **Scenario:** show cached data instantly, then fresh data: `concat(of(cached), this.api.fresh())`.",
      ),
    ]),
    sec('practices', t('أفضل ممارسات', 'Best practices'), [
      ul(
        ["**State مستمر** يتجمع → combineLatest (أو computed).", "**Continuous state** combined → combineLatest (or computed)."],
        ["**One-shot requests** مستقلة → forkJoin.", "**Independent one-shot requests** → forkJoin."],
        ["**Event + state** → withLatestFrom (أو قراءة signal).", "**Event + state** → withLatestFrom (or reading a signal)."],
        ["**كذا trigger لنفس الفعل** → merge.", "**Several triggers for the same action** → merge."],
      ),
      best(
        "استخدم الـ dictionary syntax (`combineLatest({ a, b })` و `forkJoin({ a, b })`) بدل الـ arrays. الكود أوضح والـ types أدق ومفيش أخطاء index.",
        "Use the dictionary syntax (`combineLatest({ a, b })`, `forkJoin({ a, b })`) instead of arrays. Code is clearer, types are more precise and there are no index mistakes.",
      ),
      mistake(
        "`combineLatest` لـ requests HTTP one-shot عشان \"يشتغل برضه\". هو بيشتغل فعلًا، بس لو حد غير الـ sources لـ streams مستمرة بعدين هتلاقي requests بتتعاد بشكل غير متوقع. اختار الـ operator اللي بيعبر عن النية.",
        "Using `combineLatest` for one-shot HTTP requests because \"it works too\". It does, but if someone later swaps a source for a continuous stream you get unexpected repeated requests. Pick the operator that expresses intent.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Dashboard محتاج 3 APIs مرة واحدة ويعرض لما الكل يوصل. أنهي؟', 'A dashboard needs 3 APIs once and renders when all arrive. Which?'),
      options: ['combineLatest', 'forkJoin', 'merge', 'zip'],
      answer: 1,
      explanation: t('forkJoin = Promise.all لـ Observables بتكمل.', 'forkJoin is Promise.all for completing Observables.'),
      difficulty: 'beginner',
    },
    {
      q: t('combineLatest على 3 streams وولا حاجة بتطلع. السبب الأرجح؟', 'combineLatest over 3 streams emits nothing. Most likely cause?'),
      options: [t('واحد منهم لسه ماطلعش ولا قيمة', 'One of them has not emitted yet'), t('لازم unsubscribe', 'It needs unsubscribe'), t('combineLatest محتاج complete', 'combineLatest needs complete')],
      answer: 0,
      explanation: t('بيستنى قيمة أولى من الكل.', 'It waits for a first value from every source.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`forkJoin({ a: this.form.valueChanges, b: http.get() })` — هيطلع امتى؟', '`forkJoin({ a: this.form.valueChanges, b: http.get() })` — when does it emit?'),
      options: [t('لما الـ HTTP يرجع', 'When HTTP returns'), t('أبدًا', 'Never'), t('مع كل تغيير', 'On every change')],
      answer: 1,
      explanation: t('valueChanges مش بيكمل.', 'valueChanges never completes.'),
      difficulty: 'intermediate',
    },
    {
      q: t('زرار "Export" محتاج آخر filters. الـ filters نفسها مش المفروض تعمل export. أنهي؟', 'An "Export" button needs the latest filters, but filter changes alone must not export. Which?'),
      options: ['combineLatest', 'withLatestFrom', 'merge'],
      answer: 1,
      explanation: t('الـ click بس هو اللي بيحرك.', 'Only the click triggers.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صفحة تقرير بـ filters', 'A report page with filters'),
      difficulty: 'intermediate',
      requirements: [
        t('filters: from date و to date و status (FormControls)', 'Filters: from date, to date and status (FormControls)'),
        t('النتايج تتحدث مع أي تغيير بعد 300ms', 'Results update on any change after 300ms'),
        t('زرار export يبعت آخر filters بس لما يتداس', 'An export button sends the latest filters only when clicked'),
      ],
      solution: {
        lang: 'typescript',
        code: `readonly filters = new FormGroup({
  from: new FormControl('', { nonNullable: true }),
  to: new FormControl('', { nonNullable: true }),
  status: new FormControl<'all' | 'paid' | 'pending'>('all', { nonNullable: true }),
});

private readonly filters$ = this.filters.valueChanges.pipe(
  startWith(this.filters.getRawValue()),
  map(() => this.filters.getRawValue()),
  debounceTime(300),
  distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
  shareReplay({ bufferSize: 1, refCount: true }),
);

readonly rows$ = this.filters$.pipe(switchMap((f) => this.api.report(f)));

readonly export$ = new Subject<void>();
readonly exported$ = this.export$.pipe(
  withLatestFrom(this.filters$),
  exhaustMap(([, f]) => this.api.exportCsv(f)),
);`,
      },
      explanation: t('الـ filters$ مشترك بين النتايج والـ export بـ shareReplay، والـ export بيتحرك من الـ click بس.', 'filters$ is shared between results and export via shareReplay, and export is triggered only by the click.'),
    },
  ],
  interview: [
    {
      q: t('combineLatest vs forkJoin vs withLatestFrom؟', 'combineLatest vs forkJoin vs withLatestFrom?'),
      a: t(
        "combineLatest بيطلع مع أي تغيير بآخر قيمة من كل source (بعد ما الكل يطلع مرة) — للـ state المستمر. forkJoin بيطلع مرة واحدة بآخر قيمة لما الكل يكمل — للـ requests المستقلة زي Promise.all. withLatestFrom بيطلع بس لما الـ source الأساسي يطلع وياخد آخر قيمة من الباقي — لـ event محتاج state.",
        "combineLatest emits on any change with the latest of each source (after all emitted once) — for continuous state. forkJoin emits once with the last values when all complete — for independent requests, like Promise.all. withLatestFrom emits only when the primary source emits, sampling the others — for an event that needs state.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('forkJoin بتاعك مش بيطلع خالص ومفيش errors. هتعمل debug إزاي؟', 'Your forkJoin never emits and there are no errors. How do you debug it?'),
      a: t(
        "أول شك: source مش بيكمل. هحط `tap({ complete: () => console.log('done X') })` على كل source أو `finalize`. لو لقيت BehaviorSubject أو valueChanges أو store selector، أضيف `take(1)` أو أغير لـ combineLatest حسب النية. وكمان source بيكمل من غير قيمة (EMPTY) بيخلي forkJoin يكمل من غير ما يطلع.",
        "First suspect: a source that never completes. I add `tap({ complete: () => console.log('done X') })` or `finalize` to each source. If I find a BehaviorSubject, valueChanges or a store selector, I add `take(1)` or switch to combineLatest depending on intent. Also, a source completing without a value (EMPTY) makes forkJoin complete without emitting.",
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['angular-rxjs-operators', 'angular-rxjs-flattening', 'angular-rxjs-interop', 'angular-reactive-forms'],
  realWorld: [
    t('Admin dashboards بتحمل كذا widget بـ forkJoin.', 'Admin dashboards loading several widgets with forkJoin.'),
    t('صفحات products بـ filters و sort و pagination بـ combineLatest.', 'Product listing pages with filters, sort and pagination via combineLatest.'),
    t('Refresh من websocket أو زرار أو timer بـ merge.', 'Refreshing from a websocket, button or timer with merge.'),
  ],
};

export default lesson;
