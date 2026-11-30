import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-rxjs',
    title: t('أسئلة إنترفيو: RxJS', 'Interview Questions: RxJS'),
    summary: t(
      'Observable vs Promise، hot vs cold، الـ Subjects، الـ flattening operators، الـ error handling، والـ interop مع الـ signals.',
      'Observable vs Promise, hot vs cold, Subjects, flattening operators, error handling, and signals interop.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: t('الفريموركات', 'Frameworks'),
    prerequisites: ['angular'],
    objectives: [
      t('تختار الـ flattening operator الصح لكل سيناريو', 'Choose the right flattening operator for each scenario'),
      t('تفرق بين أنواع الـ Subjects والـ hot/cold', 'Distinguish Subject types and hot/cold'),
      t('تعمل debugging لـ streams بتموت أو بتعمل requests مكررة', 'Debug streams that die or fire duplicate requests'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'RxJS هو أكتر حاجة بتفرق الـ junior عن الـ mid في إنترفيو Angular. السؤال الكلاسيكي: "search box بيعمل request مع كل حرف، صلّحه" — والإجابة فيها `debounceTime` و `distinctUntilChanged` و `switchMap`. راجع [[angular]] و [[interview-prep-angular]].',
          'RxJS is what most separates juniors from mids in Angular interviews. The classic: "a search box fires a request per keystroke — fix it" — the answer involves `debounceTime`, `distinctUntilChanged` and `switchMap`. Review [[angular]] and [[interview-prep-angular]].',
        ),
        table(
          [t('الـ operator', 'Operator'), t('لما يجي value جديد والقديم لسه شغال', 'When a new value arrives while the previous is running'), t('مثال', 'Example')],
          ['switchMap', t('يلغي القديم', 'Cancels the previous'), t('بحث، typeahead', 'Search, typeahead')],
          ['mergeMap', t('يشغلهم بالتوازي', 'Runs in parallel'), t('رفع ملفات متعددة', 'Uploading many files')],
          ['concatMap', t('يستنى بالترتيب', 'Queues in order'), t('حفظ تعديلات بالترتيب', 'Saving edits in order')],
          ['exhaustMap', t('يتجاهل الجديد', 'Ignores the new one'), t('زرار login/submit', 'Login/submit button')],
        ),
        tip(
          'احفظ الجدول ده واربط كل operator بمثال UI. أغلب أسئلة الـ RxJS بترجع ليه.',
          'Memorize this table and tie each operator to a UI example. Most RxJS questions come back to it.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('Observable مقابل Promise؟', 'Observable vs Promise?'),
        a: t('الـ Promise: قيمة واحدة، eager (بيبدأ فورًا)، مينفعش يتلغي، ودايمًا async. الـ Observable: صفر أو أكتر من القيم على مدار الوقت، lazy (مابيبدأش غير لما حد يعمل subscribe)، ينفع يتلغي بـ unsubscribe، وممكن يبقى sync أو async، ومعاه operators كتير للتركيب.', 'A Promise: one value, eager (starts immediately), not cancellable, always async. An Observable: zero or more values over time, lazy (starts only on subscribe), cancellable via unsubscribe, can be sync or async, with rich composition operators.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('Hot vs cold observable؟', 'Hot vs cold observables?'),
        a: t('الـ cold بيعمل producer جديد لكل subscriber: كل `subscribe` على `http.get` بيعمل request جديد. الـ hot بيشارك producer واحد موجود بالفعل: events الـ DOM، websocket، Subject. تقدر تحوّل cold لـ hot بـ `share()` أو `shareReplay()`.', 'A cold observable creates a new producer per subscriber: each `subscribe` to `http.get` issues a new request. A hot one shares an existing producer: DOM events, a websocket, a Subject. Convert cold to hot with `share()` or `shareReplay()`.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('الصفحة بتعمل نفس الـ HTTP request 3 مرات. ليه؟', 'The page fires the same HTTP request three times. Why?'),
        a: t('الـ `user$` cold، والـ template عامل `| async` تلات مرات، فكل واحد subscribe = request. الحلول: `shareReplay({ bufferSize: 1, refCount: true })`، أو subscribe مرة واحدة بـ `@if (user$ | async; as user)`، أو `toSignal` واقرا الـ signal كذا مرة.', '`user$` is cold and the template uses `| async` three times, so each subscription triggers a request. Fixes: `shareReplay({ bufferSize: 1, refCount: true })`, a single subscription with `@if (user$ | async; as user)`, or `toSignal` and read the signal repeatedly.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'typescript', code: `user$ = this.http.get<User>('/api/me').pipe(
  shareReplay({ bufferSize: 1, refCount: true }),
);
// or
user = toSignal(this.http.get<User>('/api/me'));` },
      },
      {
        q: t('Subject vs BehaviorSubject vs ReplaySubject vs AsyncSubject؟', 'Subject vs BehaviorSubject vs ReplaySubject vs AsyncSubject?'),
        a: t('`Subject`: مفيش قيمة مبدئية، الـ subscriber بياخد اللي يجي بعد اشتراكه بس (events). `BehaviorSubject`: لازم قيمة مبدئية وبيدي آخر قيمة فورًا لأي subscriber جديد، وعنده `.value` (state). `ReplaySubject(n)`: بيعيد آخر n قيم (cache). `AsyncSubject`: بيبعت آخر قيمة بس لما يعمل complete. في Angular الحديث الـ signals بتغني عن `BehaviorSubject` للـ state.', '`Subject`: no initial value; subscribers get only later emissions (events). `BehaviorSubject`: requires an initial value, emits the latest immediately to new subscribers, has `.value` (state). `ReplaySubject(n)`: replays the last n values (cache). `AsyncSubject`: emits only the last value on completion. In modern Angular, signals often replace `BehaviorSubject` for state.'),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('عمل expose للـ Subject نفسه بدل `asObservable()`', 'Exposing the Subject itself instead of `asObservable()`')],
      },
      {
        q: t('اكتب search typeahead صحيح.', 'Write a correct search typeahead.'),
        a: t('`debounceTime` يستنى المستخدم يقف، `distinctUntilChanged` يمنع نفس الكلمة، `filter` للطول، `switchMap` يلغي الـ request القديم عشان نتجنب race condition (رد قديم يوصل بعد الجديد)، و `catchError` جوا الـ switchMap عشان الـ error مايموتش الـ stream الأساسي.', '`debounceTime` waits for typing to pause, `distinctUntilChanged` skips identical terms, `filter` enforces length, `switchMap` cancels the previous request to avoid races (a stale response arriving after a newer one), and `catchError` inside the switchMap keeps the outer stream alive.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `results$ = this.query.valueChanges.pipe(
  map((q) => q.trim()),
  debounceTime(300),
  distinctUntilChanged(),
  filter((q) => q.length >= 2),
  switchMap((q) =>
    this.api.search(q).pipe(catchError(() => of([] as Product[]))),
  ),
);` },
        followUps: [t('ليه الـ `catchError` جوا مش برا؟', 'Why is `catchError` inside rather than outside?')],
      },
      {
        q: t('بعد أول error من الـ API، الـ search مابقاش يشتغل خالص. ليه؟', 'After the first API error, search stops working entirely. Why?'),
        a: t('الـ error notification بتعمل terminate للـ stream. لو `catchError` موجود بعد `switchMap` في الـ outer pipe، الـ outer stream نفسه بيخلص، والـ `valueChanges` مابقاش عليه subscriber. الحل: حط `catchError` جوا الـ inner observable، أو استخدم `retry` بـ config.', 'An error notification terminates the stream. With `catchError` after `switchMap` in the outer pipe, the outer stream itself ends, leaving `valueChanges` with no subscriber. Fix: put `catchError` on the inner observable, or use `retry` with a config.'),
        level: 'mid',
        kind: 'debugging',
      },
      {
        q: t('`combineLatest` vs `forkJoin` vs `withLatestFrom` vs `zip`؟', '`combineLatest` vs `forkJoin` vs `withLatestFrom` vs `zip`?'),
        a: t('`forkJoin`: يستنى الكل يعمل complete ويرجع آخر قيمة من كل واحد — زي `Promise.all` لطلبات HTTP. `combineLatest`: يطلع كل ما أي واحد يطلع (بعد ما الكل يطلع مرة) — لدمج filters. `withLatestFrom`: الـ source بس هو اللي بيحرك، وبياخد آخر قيمة من التاني — "لما يدوس save هات الـ form الحالي". `zip`: يجوز القيم بالترتيب index بـ index.', '`forkJoin`: waits for all to complete and emits each last value — like `Promise.all` for HTTP. `combineLatest`: emits whenever any emits (after all have emitted once) — for combining filters. `withLatestFrom`: only the source triggers, sampling the other\'s latest — "on save click, take the current form". `zip`: pairs values index by index.'),
        level: 'advanced',
        kind: 'concept',
        mistakes: [t('`forkJoin` على observable مابيعملش complete (زي `valueChanges`) فمابيطلعش أبدًا', '`forkJoin` over a never-completing observable (like `valueChanges`) so it never emits')],
      },
      {
        q: t('زرار "ادفع" بيبعت طلبين لو المستخدم داس مرتين بسرعة. حلها بـ RxJS.', 'The "Pay" button sends two requests on a fast double click. Fix it with RxJS.'),
        a: t('`exhaustMap`: طول ما الطلب الأول شغال، أي click جديد بيتجاهل. وكمان disable للزرار في الـ UI، و Idempotency-Key في الـ API كحماية أخيرة لأن الـ client لوحده مش ضمان.', '`exhaustMap`: while the first request is in flight, new clicks are ignored. Also disable the button in the UI, and send an Idempotency-Key to the API as the final safeguard, since the client alone is no guarantee.'),
        level: 'mid',
        kind: 'scenario',
        code: { lang: 'typescript', code: `pay$ = this.payClicks$.pipe(
  exhaustMap(() => this.api.pay(this.cartId, crypto.randomUUID())),
);` },
      },
      {
        q: t('إزاي تربط RxJS بالـ signals في Angular؟', 'How do you bridge RxJS and signals in Angular?'),
        a: t('`toSignal(obs$, { initialValue })` بيعمل subscribe ويرجع signal وبيعمل cleanup مع الـ component. `toObservable(sig)` بيحول signal لـ observable (بيطلع في microtask بعد التغيير). القاعدة: RxJS للأحداث والـ async orchestration (HTTP، websockets، debounce)، و signals للـ state اللي بيتعرض في الـ template. وفي Angular 19+ فيه `resource`/`rxResource` للـ async data المرتبطة بـ signals.', '`toSignal(obs$, { initialValue })` subscribes, returns a signal, and cleans up with the component. `toObservable(sig)` converts a signal to an observable (emitting in a microtask after changes). Rule: RxJS for events and async orchestration (HTTP, websockets, debounce), signals for state displayed in templates. Angular 19+ adds `resource`/`rxResource` for async data driven by signals.'),
        level: 'advanced',
        kind: 'concept',
      },
      {
        q: t('اكتب polling كل 5 ثواني بيقف لما التاب تبقى hidden وبيعمل retry بـ backoff.', 'Write polling every 5 seconds that pauses when the tab is hidden and retries with backoff.'),
        a: t('بنعمل stream للـ visibility، ولما تبقى visible نعمل `switchMap` لـ `timer(0, 5000)` وكل tick `exhaustMap` للـ request عشان مايتراكموش، و `retry` بـ `delay` متزايد. لما التاب تستخبى الـ switchMap بيلغي الـ timer.', 'Build a visibility stream; when visible, `switchMap` to `timer(0, 5000)`, each tick `exhaustMap` to the request so calls never pile up, with `retry` and growing `delay`. When hidden, switchMap cancels the timer.'),
        level: 'advanced',
        kind: 'coding',
        code: { lang: 'typescript', code: `const visible$ = fromEvent(document, 'visibilitychange').pipe(
  startWith(null),
  map(() => document.visibilityState === 'visible'),
  distinctUntilChanged(),
);
status$ = visible$.pipe(
  switchMap((v) => (v ? timer(0, 5000) : EMPTY)),
  exhaustMap(() => this.api.status()),
  retry({ count: 5, delay: (_e, n) => timer(2 ** n * 500) }),
  shareReplay({ bufferSize: 1, refCount: true }),
);` },
      },
    ],
    related: ['angular', 'interview-prep-angular', 'interview-prep-javascript'],
    realWorld: [
      t('الـ typeahead، الـ autosave، والـ polling هما أكتر 3 أماكن RxJS بيبان فيها قوته في أي dashboard.', 'Typeahead, autosave and polling are the three places RxJS shines in any dashboard.'),
    ],
  },
];
export default lessons;
