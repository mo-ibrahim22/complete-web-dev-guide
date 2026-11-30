import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-rxjs-flattening',
  title: t('الـ Flattening operators: switchMap و mergeMap و concatMap و exhaustMap', 'Flattening Operators: switchMap, mergeMap, concatMap and exhaustMap'),
  summary: t(
    'لما كل قيمة لازم تعمل Observable جديد (HTTP request مثلًا) — مين يكسب لو جه request تاني والأول لسه شغال؟ الأربع استراتيجيات بالتفصيل، مع search و save و upload و login.',
    'When each value must start a new Observable (an HTTP request, say) — who wins if a second one arrives while the first is still running? The four strategies in depth, with search, save, upload and login scenarios.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('RxJS', 'RxJS'),
  prerequisites: ['angular-rxjs-operators'],
  objectives: [
    t('تفهم مشكلة الـ higher-order Observable وليه nested subscribe غلط', 'Understand the higher-order Observable problem and why nested subscribes are wrong'),
    t('تشرح سلوك كل واحد من الأربعة لما inner observable يكون لسه شغال', 'Explain how each of the four behaves while an inner observable is still active'),
    t('تختار الـ operator الصح لكل سيناريو (search، save، upload، submit)', 'Pick the right operator for each scenario (search, save, upload, submit)'),
    t('تتحكم في الـ concurrency بـ `mergeMap(fn, n)`', 'Control concurrency with `mergeMap(fn, n)`'),
  ],
  sections: [
    sec('problem', t('المشكلة: Observable جوه Observable', 'The problem: an Observable inside an Observable'), [
      p(
        "عندك `route.paramMap` بيطلع id، ومع كل id محتاج تجيب المنتج من الـ API. لو استخدمت `map` هيطلعلك `Observable<Observable<Product>>` — ده اسمه **higher-order Observable**. محدش عمل subscribe على الـ inner، فمفيش request بيتبعت أصلًا. الحل الساذج nested subscribe، وده بيعمل مشاكل: مفيش إلغاء، race conditions، و leaks.",
        "You have `route.paramMap` emitting an id, and for each id you must fetch the product. Using `map` gives you `Observable<Observable<Product>>` — a **higher-order Observable**. Nobody subscribes to the inner one, so no request is ever sent. The naive fix is a nested subscribe, which brings problems: no cancellation, race conditions and leaks.",
      ),
      code('typescript', `
        // ❌ nested subscribe
        this.route.paramMap.subscribe((params) => {
          this.http.get<Product>(\`/api/products/\${params.get('id')}\`).subscribe((p) => (this.product = p));
        });

        // ✅ flattening
        this.product$ = this.route.paramMap.pipe(
          map((params) => params.get('id')!),
          switchMap((id) => this.http.get<Product>(\`/api/products/\${id}\`)),
        );
      `, {
        notes: [
          [3, 'لو المستخدم نط من منتج 1 لـ 2 بسرعة وrequest الأول رجع **بعد** التاني، هتعرض منتج 1 غلط (race condition).', 'If the user jumps from product 1 to 2 quickly and the first response arrives **after** the second, you show product 1 wrongly (race condition).'],
          [9, '`switchMap` بيعمل subscribe على الـ inner بنفسه ويلغي القديم — مفيش race.', '`switchMap` subscribes to the inner itself and cancels the old one — no race.'],
        ],
      }),
      p(
        "الأربع operators كلهم بيعملوا نفس الحاجة الأساسية: **ياخدوا قيمة من الـ outer، يحولوها لـ inner Observable، يعملوله subscribe، ويطلعوا قيمه في stream واحد مسطح**. الفرق الوحيد: **لو جت قيمة outer جديدة والـ inner القديم لسه شغال، يعملوا إيه؟**",
        "All four operators do the same basic thing: **take an outer value, map it to an inner Observable, subscribe to it, and emit its values in one flat stream**. The only difference: **if a new outer value arrives while the old inner is still running, what do they do?**",
      ),
    ]),
    sec('four', t('الأربع استراتيجيات', 'The four strategies'), [
      diagram(
        t(
          `
          flowchart TB
            N["قيمة outer جديدة وصلت والـ inner القديم لسه شغال"] --> Q{"أنهي operator؟"}
            Q -->|switchMap| S["الغي القديم وابدأ الجديد — الأحدث يكسب"]
            Q -->|mergeMap| M["شغّل الاتنين بالتوازي — الكل يكسب"]
            Q -->|concatMap| C["حط الجديد في طابور لحد ما القديم يخلص — بالترتيب"]
            Q -->|exhaustMap| E["تجاهل الجديد خالص — الأول يكسب"]
          `,
          `
          flowchart TB
            N["A new outer value arrives while the old inner is still running"] --> Q{"Which operator?"}
            Q -->|switchMap| S["Cancel the old, start the new — latest wins"]
            Q -->|mergeMap| M["Run both in parallel — everyone wins"]
            Q -->|concatMap| C["Queue the new until the old completes — in order"]
            Q -->|exhaustMap| E["Ignore the new entirely — first wins"]
          `,
        ),
        t('الـ flattening operators: القرار في جملة واحدة', 'Flattening operators: the decision in one sentence'),
      ),
      diagram(
        t(
          `
          sequenceDiagram
            participant O as "outer: A ثم B بسرعة"
            participant I as "inner requests"
            O->>I: A يبدأ
            O->>I: B يوصل و A لسه شغال
            Note over I: "switchMap: يلغي A، نتيجة B بس"
            Note over I: "mergeMap: A و B بالتوازي، الترتيب حسب مين يخلص الأول"
            Note over I: "concatMap: B يستنى A يخلص، A ثم B"
            Note over I: "exhaustMap: B يتجاهل، نتيجة A بس"
          `,
          `
          sequenceDiagram
            participant O as "outer: A then B quickly"
            participant I as "inner requests"
            O->>I: A starts
            O->>I: B arrives while A still running
            Note over I: "switchMap: cancels A, only B's result"
            Note over I: "mergeMap: A and B in parallel, order by completion"
            Note over I: "concatMap: B waits for A, A then B"
            Note over I: "exhaustMap: B ignored, only A's result"
          `,
        ),
      ),
      table(
        ['Operator', t('السلوك', 'Behaviour'), t('بيلغي؟', 'Cancels?'), t('الترتيب', 'Order'), t('سيناريو نموذجي', 'Typical scenario')],
        ['switchMap', t('latest wins', 'Latest wins'), t('أيوه، القديم', 'Yes, the old one'), t('آخر واحد بس', 'Only the latest'), t('search، route params، filters', 'Search, route params, filters')],
        ['mergeMap', t('parallel', 'Parallel'), t('لأ', 'No'), t('حسب الانتهاء', 'By completion'), t('رفع ملفات متعددة، delete لعناصر مختلفة', 'Multiple uploads, deleting different items')],
        ['concatMap', t('queue', 'Queue'), t('لأ', 'No'), t('محفوظ', 'Preserved'), t('حفظ متتالي لنفس الـ entity، chat messages', 'Sequential saves of one entity, chat messages')],
        ['exhaustMap', t('first wins', 'First wins'), t('لأ — بيتجاهل الجديد', 'No — ignores new'), t('الأول بس', 'Only the first'), t('login، submit payment، refresh token', 'Login, submit payment, refresh token')],
      ),
    ]),
    sec('switchmap', t('switchMap: الأحدث يكسب', 'switchMap: latest wins'), [
      p(
        "**امتى؟** لما **القيمة القديمة مبقاش ليها لازمة** أول ما تيجي واحدة جديدة: نتايج search لكلمة المستخدم غيرها، تفاصيل منتج المستخدم سابه، dropdown مدينة بيتغير مع المحافظة. **ليه؟** بيوفر bandwidth (HttpClient فعلًا بيعمل abort للـ XHR) وبيمنع race conditions.",
        "**When?** When **the old value is worthless** as soon as a new one arrives: results for a search term the user changed, details for a product they left, a city dropdown depending on the selected governorate. **Why?** It saves bandwidth (HttpClient really aborts the XHR) and prevents race conditions.",
      ),
      code('typescript', `
        // cascading dropdowns: governorate -> cities
        readonly governorate = new FormControl<number | null>(null);

        readonly cities$ = this.governorate.valueChanges.pipe(
          filter((id): id is number => id !== null),
          switchMap((id) =>
            this.http.get<City[]>(\`/api/governorates/\${id}/cities\`).pipe(
              catchError(() => of([] as City[])),
            ),
          ),
        );
      `, {
        notes: [
          [8, '`catchError` جوه الـ inner: لو request فشل، نرجع array فاضية والـ outer يفضل عايش للاختيار الجاي.', '`catchError` inside the inner: if a request fails we return an empty array and the outer stays alive for the next selection.'],
        ],
      }),
      warn(
        "متستخدمش `switchMap` لعمليات **كتابة** (POST/PUT/DELETE). لو المستخدم داس \"حفظ\" مرتين، الـ switchMap هيلغي الـ request الأول من ناحية الـ client — بس السيرفر ممكن يكون استلمه ونفذه بالفعل! انت كده مش عارف حالته.",
        "Do not use `switchMap` for **writes** (POST/PUT/DELETE). If the user clicks \"save\" twice, switchMap cancels the first request on the client — but the server may already have received and executed it! You no longer know its outcome.",
      ),
    ]),
    sec('mergemap', t('mergeMap: كله بالتوازي', 'mergeMap: everything in parallel'), [
      p(
        "**امتى؟** لما كل inner **مستقل** والترتيب مش مهم: رفع 10 صور، تعليم 5 رسايل كمقروءة، حذف عناصر مختلفة من list. **ليه؟** أسرع حاجة. بس خلي بالك من الـ concurrency — ممكن تغرق السيرفر — فاستخدم الـ argument التاني.",
        "**When?** When each inner is **independent** and order does not matter: uploading 10 images, marking 5 messages read, deleting different list items. **Why?** It is the fastest. But watch the concurrency — you can flood the server — so use the second argument.",
      ),
      code('typescript', `
        uploadAll(files: File[]) {
          return from(files).pipe(
            mergeMap((file) => this.uploadOne(file).pipe(
              map((res) => ({ name: file.name, ok: true as const, url: res.url })),
              catchError(() => of({ name: file.name, ok: false as const })),
            ), 3),
            scan((results, r) => [...results, r], [] as UploadResult[]),
          );
        }
      `, {
        notes: [
          [2, '`from(array)` بيحول الـ array لـ stream قيمة قيمة.', '`from(array)` turns the array into a stream, one value at a time.'],
          [6, 'الـ `3` = concurrency limit: 3 uploads بالكتير في نفس الوقت، الباقي يستنى.', '`3` is the concurrency limit: at most 3 uploads at once, the rest wait.'],
          [7, '`scan` بيجمع النتايج عشان تعرض progress.', '`scan` accumulates results so you can show progress.'],
        ],
      }),
      info(
        "`concatMap` = `mergeMap(fn, 1)`. يعني الـ concurrency بتاعة الـ concat واحد. وكان فيه اسم قديم لـ mergeMap هو `flatMap` — deprecated.",
        "`concatMap` equals `mergeMap(fn, 1)`. Concat is just merge with concurrency 1. There was also an old alias for mergeMap, `flatMap` — deprecated.",
      ),
    ]),
    sec('concatmap', t('concatMap: طابور بالترتيب', 'concatMap: an ordered queue'), [
      p(
        "**امتى؟** لما **الترتيب مهم** وكل عملية لازم تخلص قبل اللي بعدها: autosave لنفس المستند (لو حفظ رقم 2 وصل قبل 1، السيرفر هيكتب نسخة قديمة فوق الجديدة!)، إرسال رسايل chat، خطوات wizard. زي الطابور في البنك: كل واحد ياخد دوره.",
        "**When?** When **order matters** and each operation must finish before the next: autosaving the same document (if save #2 lands before #1, the server writes an older version over a newer one!), sending chat messages, wizard steps. Like a bank queue: everyone waits their turn.",
      ),
      code('typescript', `
        // autosave a draft: every change is saved, in order
        readonly draftSaved$ = this.form.valueChanges.pipe(
          debounceTime(800),
          concatMap((draft) => this.api.saveDraft(this.docId, draft).pipe(
            catchError((err) => {
              this.toast.error('Autosave failed');
              return EMPTY;
            }),
          )),
        );
      `, {
        notes: [
          [3, 'الـ debounce بيقلل عدد الحفظات، والـ concat بيضمن ترتيبها.', 'Debounce reduces the number of saves; concat guarantees their order.'],
          [7, '`EMPTY` بيكمل الـ inner من غير قيمة فالطابور يكمل للحفظ الجاي.', '`EMPTY` completes the inner without a value so the queue moves on to the next save.'],
        ],
      }),
      warn(
        "لو الـ inner مش بيكمل أبدًا (زي `interval`)، الـ concatMap هيفضل مستنيه للأبد والطابور يتجمد ويكبر في الذاكرة.",
        "If an inner never completes (like `interval`), concatMap waits forever; the queue freezes and grows in memory.",
      ),
    ]),
    sec('exhaustmap', t('exhaustMap: الأول يكسب', 'exhaustMap: first wins'), [
      p(
        "**امتى؟** لما أي محاولة تانية **وقت ما الأولى شغالة** تعتبر غلط: زرار login أو \"ادفع\" اتداس 3 مرات، refresh token، pull-to-refresh. **ليه؟** بيمنع العمليات المكررة من غير ما يلغي اللي شغال. زي الكاشير اللي مش بيستقبل طلب جديد لحد ما يخلص الحالي.",
        "**When?** When any further attempt **while the first is running** is a mistake: a login or \"pay\" button pressed 3 times, token refresh, pull-to-refresh. **Why?** It prevents duplicate operations without cancelling the one in flight. Like a cashier who will not take a new order until the current one is done.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-checkout',
          template: \`<button (click)="pay$.next()" [disabled]="paying()">Pay {{ total() }}</button>\`,
        })
        export class CheckoutComponent {
          private readonly payments = inject(PaymentsApi);
          readonly pay$ = new Subject<void>();
          readonly paying = signal(false);

          constructor() {
            this.pay$.pipe(
              exhaustMap(() => {
                this.paying.set(true);
                return this.payments.charge(this.orderId).pipe(finalize(() => this.paying.set(false)));
              }),
              takeUntilDestroyed(),
            ).subscribe((receipt) => this.router.navigate(['/receipt', receipt.id]));
          }
        }
      `, {
        notes: [
          [3, 'الـ `disabled` حماية في الـ UI، و `exhaustMap` حماية في المنطق — double-click سريع ممكن يسبق الـ render.', '`disabled` protects the UI and `exhaustMap` protects the logic — a fast double click can beat the render.'],
          [12, 'أي `pay$.next()` وقت ما الـ charge شغال بيتجاهل تمامًا.', 'Any `pay$.next()` while the charge is in flight is ignored completely.'],
          [16, '`takeUntilDestroyed` بيقفل الـ subscription مع الـ component — [[angular-rxjs-subscriptions]].', '`takeUntilDestroyed` closes the subscription with the component — [[angular-rxjs-subscriptions]].'],
        ],
      }),
      tip(
        "الـ idempotency key على السيرفر لسه ضروري للدفع. الـ exhaustMap بيحمي من الـ double click، مش من retry الشبكة أو تابين مفتوحين.",
        "A server-side idempotency key is still essential for payments. exhaustMap protects against double clicks, not network retries or two open tabs.",
      ),
    ]),
    sec('choose', t('إزاي تختار وأخطاء شائعة', 'How to choose and common mistakes'), [
      ul(
        ["القديم مبقاش مهم؟ (قراءة) → **switchMap**", "Old result no longer matters? (reads) → **switchMap**"],
        ["كل واحد مستقل والسرعة أهم؟ → **mergeMap** (بحد concurrency)", "Each independent and speed matters? → **mergeMap** (with a concurrency limit)"],
        ["الترتيب مهم أو نفس الـ resource؟ → **concatMap**", "Order matters or same resource? → **concatMap**"],
        ["التكرار وقت التنفيذ غلط؟ → **exhaustMap**", "Repeats during execution are a mistake? → **exhaustMap**"],
      ),
      table(
        [t('السيناريو', 'Scenario'), t('الاختيار', 'Choice'), t('ليه مش التاني', 'Why not another')],
        [t('Typeahead search', 'Typeahead search'), 'switchMap', t('merge/concat هيعرضوا نتايج قديمة', 'merge/concat would show stale results')],
        [t('زرار "حفظ" لـ form', 'Form "Save" button'), 'exhaustMap / concatMap', t('switch ممكن يلغي حفظ وصل السيرفر', 'switch could cancel a save the server received')],
        [t('Like على 20 بوست مختلف', 'Liking 20 different posts'), 'mergeMap', t('concat هيبطّأ بدون سبب', 'concat would slow it down for no reason')],
        [t('Toggle like على نفس البوست بسرعة', 'Rapid like toggle on the same post'), 'concatMap', t('merge ممكن يوصل بترتيب غلط', 'merge could arrive out of order')],
        [t('Polling كل 10 ثواني', 'Polling every 10 seconds'), 'switchMap / exhaustMap', t('exhaust لو مش عايز تلغي request بطيء', 'exhaust if you do not want to cancel a slow request')],
      ),
      mistake(
        "`catchError` على الـ outer بدل الـ inner. أول error بيموّت الـ outer (زي `valueChanges`) والـ feature بتقف لحد refresh. دايمًا حط `catchError` جوه الـ projection function.",
        "`catchError` on the outer instead of the inner. The first error kills the outer stream (e.g. `valueChanges`) and the feature stops until a page refresh. Always put `catchError` inside the projection function.",
      ),
      best(
        "اسأل نفسك سؤالين: (1) العملية دي قراءة ولا كتابة؟ (2) لو المستخدم كرر الفعل، عايز الجديد ولا القديم ولا الاتنين؟ الإجابتين بيحددوا الـ operator تقريبًا دايمًا.",
        "Ask two questions: (1) Is this a read or a write? (2) If the user repeats the action, do you want the new one, the old one, or both? The answers almost always pick the operator.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('صفحة تفاصيل منتج بتتغير مع `paramMap`. أنهي operator؟', 'A product details page that changes with `paramMap`. Which operator?'),
      options: ['mergeMap', 'concatMap', 'switchMap', 'exhaustMap'],
      answer: 2,
      explanation: t('المنتج القديم مبقاش مهم — الغيه.', 'The old product no longer matters — cancel it.'),
      difficulty: 'beginner',
    },
    {
      q: t('زرار Login المستخدم داس عليه 3 مرات بسرعة. أنهي operator يمنع 3 requests؟', 'The user clicks Login 3 times quickly. Which operator prevents 3 requests?'),
      options: ['switchMap', 'exhaustMap', 'mergeMap'],
      answer: 1,
      explanation: t('exhaustMap بيتجاهل الجديد طول ما الأول شغال.', 'exhaustMap ignores new values while the first is running.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`concatMap(fn)` بيساوي إيه؟', '`concatMap(fn)` is equivalent to?'),
      options: ['switchMap(fn)', 'mergeMap(fn, 1)', 'exhaustMap(fn)'],
      answer: 1,
      explanation: t('merge بـ concurrency = 1.', 'merge with concurrency 1.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `switchMap` خطر مع POST؟', 'Why is `switchMap` risky with POST?'),
      options: [t('مش بيدعم POST', 'It does not support POST'), t('بيلغي على الـ client بس السيرفر ممكن يكون نفذ', 'It cancels on the client but the server may already have executed it'), t('بيبعت مرتين', 'It sends twice')],
      answer: 1,
      explanation: t('الإلغاء بيقفل الاتصال بس مش بيعمل rollback.', 'Cancellation closes the connection but does not roll anything back.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Chat sender بالترتيب', 'An ordered chat sender'),
      difficulty: 'advanced',
      requirements: [
        t('`send$` Subject بيستقبل رسايل', 'A `send$` Subject receives messages'),
        t('الرسايل توصل السيرفر بنفس ترتيب الكتابة', 'Messages reach the server in the order typed'),
        t('رسالة فاشلة تتعلم failed من غير ما توقف الباقي', 'A failed message is marked failed without stopping the rest'),
      ],
      solution: {
        lang: 'typescript',
        code: `readonly send$ = new Subject<OutgoingMessage>();
readonly statuses = signal<Record<string, 'sending' | 'sent' | 'failed'>>({});

constructor() {
  this.send$.pipe(
    tap((m) => this.statuses.update((s) => ({ ...s, [m.clientId]: 'sending' }))),
    concatMap((m) =>
      this.api.send(m).pipe(
        map(() => ({ id: m.clientId, status: 'sent' as const })),
        catchError(() => of({ id: m.clientId, status: 'failed' as const })),
      ),
    ),
    takeUntilDestroyed(),
  ).subscribe(({ id, status }) => this.statuses.update((s) => ({ ...s, [id]: status })));
}`,
      },
      explanation: t('`concatMap` بيضمن الترتيب، و `catchError` جوه الـ inner بيخلي الفشل يأثر على رسالة واحدة بس.', '`concatMap` guarantees order, and `catchError` inside the inner limits a failure to one message.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين switchMap و mergeMap و concatMap و exhaustMap.', 'Explain the difference between switchMap, mergeMap, concatMap and exhaustMap.'),
      a: t(
        "الأربعة بيحولوا كل قيمة لـ inner Observable ويسطحوا النتيجة. الفرق لما قيمة جديدة تيجي والـ inner لسه شغال: switchMap يلغي القديم (search، navigation)؛ mergeMap يشغلهم بالتوازي (uploads مستقلة، مع concurrency limit)؛ concatMap يحطهم في طابور ويحافظ على الترتيب (autosave، chat)؛ exhaustMap يتجاهل الجديد لحد ما القديم يخلص (login، payment).",
        "All four map each value to an inner Observable and flatten the result. The difference is when a new value arrives while an inner is active: switchMap cancels the old (search, navigation); mergeMap runs them in parallel (independent uploads, with a concurrency limit); concatMap queues them and preserves order (autosave, chat); exhaustMap ignores new values until the current one finishes (login, payment).",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إيه اللي بيحصل لو inner في concatMap مكملش أبدًا؟', 'What happens if an inner in concatMap never completes?')],
    },
    {
      q: t('عندك bug: نتايج search قديمة بتظهر أحيانًا بعد الجديدة. السبب والحل؟', 'Bug: stale search results sometimes appear after newer ones. Cause and fix?'),
      a: t(
        "غالبًا الكود بيستخدم `mergeMap` أو nested subscribe، فالـ responses بترجع بترتيب الانتهاء مش ترتيب الطلب — race condition. الحل `switchMap` اللي بيلغي الـ request القديم أول ما كلمة جديدة توصل، مع `debounceTime` و `distinctUntilChanged` قبله.",
        "The code likely uses `mergeMap` or a nested subscribe, so responses arrive in completion order rather than request order — a race condition. The fix is `switchMap`, which cancels the old request as soon as a new term arrives, with `debounceTime` and `distinctUntilChanged` before it.",
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['angular-rxjs-operators', 'angular-rxjs-errors', 'angular-http', 'angular-rxjs-subscriptions'],
  realWorld: [
    t('switchMap في كل resolver أو صفحة details مربوطة بـ route params.', 'switchMap in every resolver or details page bound to route params.'),
    t('exhaustMap في الـ interceptor اللي بيعمل refresh للـ token.', 'exhaustMap in the interceptor that refreshes the auth token.'),
    t('mergeMap بـ concurrency 3 في رفع صور منتجات متجر.', 'mergeMap with concurrency 3 for uploading store product images.'),
  ],
};

export default lesson;
