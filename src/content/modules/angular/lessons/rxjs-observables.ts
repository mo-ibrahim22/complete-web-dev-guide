import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-rxjs-observables',
  title: t('RxJS من الصفر: Observables و Observers و Subscriptions', 'RxJS from Scratch: Observables, Observers and Subscriptions'),
  summary: t(
    'يعني إيه stream، الـ Observable بيشتغل إزاي من جوه، الـ Observer وقنواته الثلاثة، الـ Subscription، cold vs hot، والفرق الحقيقي بين Observable و Promise.',
    'What a stream is, how an Observable works internally, the Observer and its three channels, Subscriptions, cold vs hot, and the real differences between Observables and Promises.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('RxJS', 'RxJS'),
  prerequisites: ['js-advanced', 'angular-services-di'],
  objectives: [
    t('تفهم الـ Observable كـ function بتبعت قيم على مدار الوقت', 'Understand an Observable as a function delivering values over time'),
    t('تكتب Observable بإيدك بـ `new Observable` وتشرح الـ teardown', 'Write an Observable by hand with `new Observable` and explain teardown'),
    t('تستخدم creation functions: `of` و `from` و `interval` و `fromEvent` و `timer`', 'Use creation functions: `of`, `from`, `interval`, `fromEvent`, `timer`'),
    t('تفرق بين cold و hot observables', 'Distinguish cold and hot observables'),
    t('تقارن Observable بـ Promise وتختار الصح', 'Compare Observable with Promise and pick correctly'),
  ],
  sections: [
    sec('what', t('يعني إيه Observable؟', 'What is an Observable?'), [
      p(
        "الـ Promise بيرجع **قيمة واحدة** في المستقبل. بس كتير من الحاجات في الـ frontend **سلسلة قيم** على مدار الوقت: كل حرف المستخدم بيكتبه، كل رسالة websocket، كل click، كل تغيير route. الـ **Observable** هو تمثيل لـ stream من القيم دي — زي حزام الشنط في المطار: الشنط بتيجي واحدة ورا التانية، وانت بتقف تستلم.",
        "A Promise yields **one value** in the future. But much of the frontend is a **sequence of values** over time: every keystroke, every websocket message, every click, every route change. An **Observable** represents such a stream — like an airport baggage belt: bags arrive one after another and you stand there receiving them.",
      ),
      p(
        "Angular بيستخدم RxJS في أماكن أساسية: `HttpClient` بيرجع Observable، `ActivatedRoute.paramMap` Observable، `FormControl.valueChanges` Observable، والـ `Router.events`. فلازم تفهمه كويس.",
        "Angular uses RxJS in core places: `HttpClient` returns Observables, `ActivatedRoute.paramMap` is an Observable, `FormControl.valueChanges` is an Observable, and so is `Router.events`. You must understand it well.",
      ),
      diagram(
        t(
          `
          flowchart LR
            P["Producer: clicks / HTTP / timer"] -->|"next(v)"| O["Observable"]
            O -->|"pipe: operators"| OP["map / filter / switchMap"]
            OP -->|"next / error / complete"| S["Observer: subscriber"]
            S -.->|"unsubscribe"| O
          `,
          `
          flowchart LR
            P["Producer: clicks / HTTP / timer"] -->|"next(v)"| O["Observable"]
            O -->|"pipe: operators"| OP["map / filter / switchMap"]
            OP -->|"next / error / complete"| S["Observer: subscriber"]
            S -.->|"unsubscribe"| O
          `,
        ),
      ),
    ]),
    sec('internals', t('من جوه: Observable = function', 'Internally: an Observable is a function'), [
      p(
        "أسهل طريقة تفهم بيها: الـ Observable هو **function مستنية تتنادى**. الـ `subscribe` هو اللي بينادي عليها ويديها observer. مفيش subscribe = مفيش شغل خالص (lazy). كل subscribe = تنفيذ جديد مستقل.",
        "The easiest mental model: an Observable is a **function waiting to be called**. `subscribe` calls it and passes an observer. No subscribe = no work at all (lazy). Each subscribe = a fresh, independent execution.",
      ),
      code('typescript', `
        import { Observable } from 'rxjs';

        const ticks$ = new Observable<number>((subscriber) => {
          console.log('producer started');
          let n = 0;
          const id = setInterval(() => {
            subscriber.next(++n);
            if (n === 3) subscriber.complete();
          }, 1000);

          return () => {                     // teardown
            clearInterval(id);
            console.log('teardown');
          };
        });

        const sub = ticks$.subscribe({
          next: (v) => console.log('value', v),
          error: (e) => console.error('error', e),
          complete: () => console.log('done'),
        });
      `, {
        notes: [
          [3, 'الـ `$` في آخر الاسم convention معناه \"ده Observable\".', 'The trailing `$` is a convention meaning \"this is an Observable\".'],
          [4, 'الكود ده مش بيتنفذ غير لما حد يعمل subscribe.', 'This code does not run until someone subscribes.'],
          [8, 'بعد `complete` مفيش `next` تاني بيوصل.', 'After `complete` no further `next` is delivered.'],
          [11, 'الـ teardown بيتنادى عند `complete` أو `error` أو `unsubscribe`.', 'Teardown runs on `complete`, `error` or `unsubscribe`.'],
          [17, 'الـ Observer object بـ 3 قنوات. ممكن تدي function واحدة للـ next بس.', 'The Observer object has 3 channels. You may pass a single function for next only.'],
        ],
        output: `
          producer started
          value 1
          value 2
          value 3
          done
          teardown
        `,
      }),
      ul(
        ["**next**: قيمة جديدة — صفر أو أكتر.", "**next**: a new value — zero or more times."],
        ["**error**: حصل خطأ — الـ stream **بيموت** بعده (مفيش next تاني).", "**error**: something failed — the stream **dies** afterwards (no more next)."],
        ["**complete**: خلص بنجاح — الـ stream بيموت برضه.", "**complete**: finished successfully — the stream also ends."],
      ),
      info(
        "الـ contract: `next*(error|complete)?` — يعني أي عدد من الـ next وبعدين واحد بس من error أو complete، أو ولا واحد (stream لا نهائي زي `fromEvent`).",
        "The contract: `next*(error|complete)?` — any number of next calls followed by at most one error or complete, or neither (an infinite stream like `fromEvent`).",
      ),
    ]),
    sec('creation', t('Creation functions', 'Creation functions'), [
      code('typescript', `
        import { of, from, interval, timer, fromEvent, EMPTY, throwError } from 'rxjs';

        of(1, 2, 3);                                 // emits 1,2,3 then completes (sync)
        from([10, 20]);                              // array -> stream
        from(fetch('/api/me'));                      // Promise -> Observable (one value)
        interval(1000);                              // 0,1,2,... every second, never completes
        timer(3000);                                 // one value after 3s, then completes
        timer(0, 5000);                              // now, then every 5s (polling)
        fromEvent<MouseEvent>(document, 'click');    // DOM events, never completes
        EMPTY;                                       // completes immediately with no value
        throwError(() => new Error('boom'));         // errors immediately
      `),
      table(
        ['Function', t('بيكمل؟', 'Completes?'), t('استخدام', 'Use case')],
        ['of / from(array)', '✅ sync', t('قيم ثابتة، tests، default values', 'Static values, tests, defaults')],
        ['from(promise)', t('✅ بعد قيمة', '✅ after one value'), t('تحويل Promise/async API', 'Wrapping a Promise/async API')],
        ['interval / timer(0, n)', '❌', t('polling، clocks', 'Polling, clocks')],
        ['timer(n)', '✅', t('delay مرة واحدة', 'A one-off delay')],
        ['fromEvent', '❌', t('DOM events، resize، scroll', 'DOM events, resize, scroll')],
        ['HttpClient.get', t('✅ بعد response', '✅ after the response'), t('API calls', 'API calls')],
      ),
      tip(
        "اعرف لو الـ stream بيكمل ولا لأ — ده اللي بيحدد لو محتاج unsubscribe. HTTP بيكمل لوحده؛ `interval` و `fromEvent` و `valueChanges` مش بيكملوا أبدًا.",
        "Know whether a stream completes — that decides whether you must unsubscribe. HTTP completes on its own; `interval`, `fromEvent` and `valueChanges` never do.",
      ),
    ]),
    sec('pipe', t('pipe والـ operators: لمحة', 'pipe and operators: a glimpse'), [
      p(
        "الـ operators functions بتاخد Observable وترجع Observable جديد. بتركبهم بـ `.pipe()` زي خط إنتاج في مصنع: كل محطة بتعمل حاجة واحدة. الـ operators بالتفصيل في [[angular-rxjs-operators]] و [[angular-rxjs-flattening]].",
        "Operators are functions that take an Observable and return a new one. You compose them with `.pipe()` like an assembly line: each station does one thing. Operators are covered in depth in [[angular-rxjs-operators]] and [[angular-rxjs-flattening]].",
      ),
      code('typescript', `
        import { fromEvent, map, filter, throttleTime } from 'rxjs';

        const scrolledPastHeader$ = fromEvent(window, 'scroll').pipe(
          throttleTime(100),
          map(() => window.scrollY),
          map((y) => y > 120),
          filter((v, i) => i === 0 || v !== undefined),
        );

        scrolledPastHeader$.subscribe((sticky) => header.classList.toggle('sticky', sticky));
      `, {
        notes: [
          [3, 'الـ pipe مش بيعدل `fromEvent` الأصلي — بيرجع Observable جديد (immutable).', '`pipe` does not modify the original — it returns a new Observable (immutable).'],
          [4, 'بلاش تشتغل مع كل pixel — مرة كل 100ms بالكتير.', 'Do not react to every pixel — at most once per 100ms.'],
        ],
      }),
    ]),
    sec('cold-hot', t('Cold vs Hot', 'Cold vs hot'), [
      p(
        "**Cold**: الـ producer بيتعمل **جوه** الـ subscribe، فكل subscriber بياخد execution خاص بيه. `HttpClient.get` cold: لو عملت subscribe مرتين = **2 HTTP requests**. **Hot**: الـ producer موجود **برا** وشغال سواء فيه subscribers أو لأ، والكل بيشارك نفس القيم من لحظة اشتراكهم — زي `fromEvent` أو `Subject` أو البث المباشر على التليفزيون.",
        "**Cold**: the producer is created **inside** subscribe, so each subscriber gets its own execution. `HttpClient.get` is cold: subscribing twice = **2 HTTP requests**. **Hot**: the producer lives **outside** and runs regardless of subscribers; everyone shares the same values from the moment they join — like `fromEvent`, a `Subject`, or live TV.",
      ),
      code('typescript', `
        const user$ = this.http.get<User>('/api/me');

        user$.subscribe((u) => (this.name = u.name));
        user$.subscribe((u) => (this.avatar = u.avatar));   // second request!

        // share one execution between subscribers:
        const sharedUser$ = this.http.get<User>('/api/me').pipe(shareReplay({ bufferSize: 1, refCount: true }));
      `, {
        notes: [
          [4, 'cold → request تاني. مشكلة شائعة لما تستخدم `async` pipe مرتين على نفس الـ Observable.', 'Cold → a second request. A common issue when using the `async` pipe twice on the same Observable.'],
          [7, '`shareReplay` بيحوله لـ hot ويحتفظ بآخر قيمة للـ subscribers الجداد.', '`shareReplay` makes it hot and replays the last value to new subscribers.'],
        ],
      }),
      table(
        ['', 'Cold', 'Hot'],
        [t('الـ producer', 'Producer'), t('واحد لكل subscriber', 'One per subscriber'), t('مشترك', 'Shared')],
        [t('أمثلة', 'Examples'), 'HttpClient, of, interval, timer', 'Subject, fromEvent, shareReplay'],
        [t('الـ late subscriber', 'Late subscriber'), t('بياخد كل حاجة من الأول', 'Gets everything from the start'), t('بيفوته اللي فات', 'Misses past values')],
      ),
    ]),
    sec('vs-promise', t('Observable vs Promise', 'Observable vs Promise'), [
      table(
        ['', 'Promise', 'Observable'],
        [t('عدد القيم', 'Values'), t('واحدة', 'One'), t('صفر لـ ∞', 'Zero to infinity')],
        [t('التنفيذ', 'Execution'), t('eager — يبدأ فورًا', 'Eager — starts immediately'), t('lazy — مع الـ subscribe', 'Lazy — on subscribe')],
        [t('الإلغاء', 'Cancellation'), t('مش built-in (AbortController)', 'Not built in (AbortController)'), t('`unsubscribe()` — HttpClient بيلغي الـ request', '`unsubscribe()` — HttpClient aborts the request')],
        ['Operators', t('then/catch بس', 'then/catch only'), t('100+ operator (retry، debounce، switchMap)', '100+ operators (retry, debounce, switchMap)')],
        [t('مشترك؟', 'Shared?'), t('أيوه — نفس النتيجة للكل', 'Yes — same result for all'), t('cold by default', 'Cold by default')],
        [t('Sync/async', 'Sync/async'), t('دايمًا async (microtask)', 'Always async (microtask)'), t('ممكن sync (`of`)', 'Can be sync (`of`)')],
      ),
      code('typescript', `
        import { firstValueFrom, lastValueFrom } from 'rxjs';

        // Observable -> Promise (when an API needs async/await)
        const user = await firstValueFrom(this.http.get<User>('/api/me'));

        // Promise -> Observable
        const data$ = from(import('./heavy-lib').then((m) => m.init()));
      `, {
        notes: [[4, '`toPromise()` deprecated — استخدم `firstValueFrom`/`lastValueFrom`.', '`toPromise()` is deprecated — use `firstValueFrom`/`lastValueFrom`.']],
      }),
      best(
        "استخدم Observables لما يكون فيه أكتر من قيمة، أو محتاج إلغاء، أو operators زمنية (debounce، retry). استخدم Promise/async-await لعمليات one-shot بسيطة برا Angular (scripts، tests) أو لما الـ API نفسها Promise.",
        "Use Observables for multiple values, cancellation, or time-based operators (debounce, retry). Use Promise/async-await for simple one-shot operations outside Angular (scripts, tests) or when the API itself is Promise-based.",
      ),
      mistake(
        "تعمل `.subscribe()` جوه `.subscribe()` (nested subscribes) عشان تعمل request بعد request. ده بيعمل callback hell وbugs في الإلغاء. استخدم `switchMap`/`concatMap` — شوف [[angular-rxjs-flattening]].",
        "Nesting `.subscribe()` inside `.subscribe()` to chain requests. It creates callback hell and cancellation bugs. Use `switchMap`/`concatMap` — see [[angular-rxjs-flattening]].",
      ),
      version(
        "Angular 20 بيستخدم RxJS 7.8. RxJS 7 شال الـ `toPromise` (deprecated) وخلّى الـ operators تتعمل import من `'rxjs'` مباشرة (مش `'rxjs/operators'`).",
        "Angular 20 uses RxJS 7.8. RxJS 7 deprecated `toPromise` and lets operators be imported directly from `'rxjs'` (not `'rxjs/operators'`).",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Observable معمول ومحدش عمله subscribe. الكود جواه اتنفذ؟', 'An Observable is created but never subscribed. Did its code run?'),
      options: [t('أيوه', 'Yes'), t('لأ، الـ Observables lazy', 'No, Observables are lazy')],
      answer: 1,
      explanation: t('على عكس Promise.', 'Unlike a Promise.'),
      difficulty: 'beginner',
    },
    {
      q: t('`http.get()` مع `async` pipe مرتين في الـ template — كام request؟', '`http.get()` used with the `async` pipe twice in a template — how many requests?'),
      options: [t('1', '1'), t('2', '2')],
      answer: 1,
      explanation: t('cold: كل subscribe = execution جديد.', 'Cold: each subscription is a new execution.'),
      difficulty: 'intermediate',
    },
    {
      q: t('بعد `error`، الـ stream ممكن يبعت `next`؟', 'After `error`, can the stream emit `next`?'),
      options: [t('أيوه', 'Yes'), t('لأ، الـ stream انتهى', 'No, the stream is finished')],
      answer: 1,
      explanation: t('error و complete terminal.', 'Error and complete are terminal.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي واحد مش بيكمل لوحده؟', 'Which one never completes on its own?'),
      options: [t('`http.get()`', '`http.get()`'), t('`of(1,2)`', '`of(1,2)`'), t('`fromEvent(btn, \"click\")`', '`fromEvent(btn, \"click\")`')],
      answer: 2,
      explanation: t('DOM events stream لا نهائي.', 'DOM event streams are infinite.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('اكتب `fromResize` بإيدك', 'Write `fromResize` by hand'),
      difficulty: 'intermediate',
      requirements: [
        t('function بترجع `Observable<{ w: number; h: number }>`', 'A function returning `Observable<{ w: number; h: number }>`'),
        t('تبعت المقاس الحالي فورًا ومع كل resize', 'Emit the current size immediately and on every resize'),
        t('teardown بيشيل الـ listener', 'Teardown removes the listener'),
      ],
      solution: {
        lang: 'typescript',
        code: `import { Observable } from 'rxjs';

export function fromResize(target: Window = window): Observable<{ w: number; h: number }> {
  return new Observable((subscriber) => {
    const emit = () => subscriber.next({ w: target.innerWidth, h: target.innerHeight });
    emit();
    target.addEventListener('resize', emit);
    return () => target.removeEventListener('resize', emit);
  });
}

// usage in a component:
// fromResize().pipe(debounceTime(150), takeUntilDestroyed()).subscribe(s => this.size.set(s));`,
      },
      explanation: t('الـ listener بيتسجل بس مع الـ subscribe وبيتشال مع الـ unsubscribe — ده جوهر الـ Observable.', 'The listener is registered only on subscribe and removed on unsubscribe — the essence of an Observable.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين Observable و Promise؟', 'What is the difference between an Observable and a Promise?'),
      a: t(
        "Promise: قيمة واحدة، eager، مش قابل للإلغاء، مشترك. Observable: صفر أو أكتر من القيم، lazy، بيتلغي بـ `unsubscribe` (و HttpClient بيعمل abort للـ request فعلًا)، cold by default، وعنده operators كتير للـ composition (retry، debounce، switchMap). ممكن تحول بينهم بـ `from()` و `firstValueFrom()`.",
        "Promise: one value, eager, not cancellable, shared. Observable: zero or more values, lazy, cancellable via `unsubscribe` (HttpClient actually aborts the request), cold by default, and rich operators for composition (retry, debounce, switchMap). Convert with `from()` and `firstValueFrom()`.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('اشرح cold vs hot observables بمثال من Angular.', 'Explain cold vs hot observables with an Angular example.'),
      a: t(
        "`HttpClient.get` cold — كل subscribe بيعمل request جديد. `Router.events` أو `Subject` في service hot — بيبعت للي مشترك دلوقتي بس. لتحويل cold لـ hot مشترك تستخدم `share()` أو `shareReplay({ bufferSize: 1, refCount: true })` — مثلًا عشان config بيتحمل مرة ويستخدم في كذا component.",
        "`HttpClient.get` is cold — each subscribe triggers a new request. `Router.events` or a `Subject` in a service is hot — it emits only to current subscribers. To make a cold source hot and shared use `share()` or `shareReplay({ bufferSize: 1, refCount: true })` — e.g. config loaded once and used by several components.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['angular-rxjs-subjects', 'angular-rxjs-operators', 'angular-rxjs-subscriptions', 'js-advanced'],
  realWorld: [
    t('`HttpClient` و `ActivatedRoute.paramMap` و `FormControl.valueChanges` كلهم Observables.', '`HttpClient`, `ActivatedRoute.paramMap` and `FormControl.valueChanges` are all Observables.'),
    t('Polling لحالة الطلب كل 5 ثواني بـ `timer(0, 5000)`.', 'Polling order status every 5 seconds with `timer(0, 5000)`.'),
    t('WebSocket أسعار لايف كـ hot Observable مشترك.', 'A live prices WebSocket as a shared hot Observable.'),
  ],
};

export default lesson;
