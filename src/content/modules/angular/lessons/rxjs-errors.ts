import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-rxjs-errors',
  title: t('الأخطاء في RxJS: catchError و retry و timeout', 'Errors in RxJS: catchError, retry and timeout'),
  summary: t(
    'الـ error بيموت الـ stream. هنتعلم إزاي نمسكه بـ catchError، نعيد المحاولة بـ retry و exponential backoff، نحط حد زمني بـ timeout، ونحافظ على streams طويلة العمر عايشة.',
    'An error kills a stream. Learn to catch it with catchError, retry with retry and exponential backoff, bound time with timeout, and keep long-lived streams alive.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('RxJS', 'RxJS'),
  prerequisites: ['angular-rxjs-flattening'],
  objectives: [
    t('تفهم إن الـ error terminal وإيه معنى ده للـ streams الطويلة', 'Understand that errors are terminal and what that means for long-lived streams'),
    t('تستخدم الـ 3 استراتيجيات لـ catchError: fallback و rethrow و EMPTY', 'Use the 3 catchError strategies: fallback, rethrow and EMPTY'),
    t('تعمل retry ذكي بـ `retry({ count, delay })` و backoff', 'Implement smart retries with `retry({ count, delay })` and backoff'),
    t('تستخدم `timeout` و `finalize` صح', 'Use `timeout` and `finalize` correctly'),
  ],
  sections: [
    sec('terminal', t('الـ error بيقتل الـ stream', 'An error kills the stream'), [
      p(
        "زي ما شفنا في الـ contract (`next*(error|complete)?`)، أول `error` بينهي الـ Observable. ده مش مشكلة مع HTTP request واحد، بس **كارثة** مع stream طويل العمر زي `valueChanges` أو `Subject` بتاع زرار: أول request يفشل والـ feature كلها تقف من غير ما المستخدم يعرف ليه.",
        "As we saw in the contract (`next*(error|complete)?`), the first `error` ends the Observable. That is fine for a single HTTP request, but **disastrous** for a long-lived stream like `valueChanges` or a button `Subject`: the first failed request stops the whole feature without the user knowing why.",
      ),
      diagram(
        t(
          `
          flowchart LR
            A["search$ عايش"] --> B["switchMap: request"]
            B -->|"500 error"| C{"catchError فين؟"}
            C -->|"برا الـ switchMap"| D["search$ مات — مفيش بحث تاني"]
            C -->|"جوه الـ switchMap"| E["الـ inner بس مات — search$ لسه عايش"]
          `,
          `
          flowchart LR
            A["search$ alive"] --> B["switchMap: request"]
            B -->|"500 error"| C{"Where is catchError?"}
            C -->|"outside switchMap"| D["search$ dead — no more searches"]
            C -->|"inside switchMap"| E["only the inner died — search$ still alive"]
          `,
        ),
      ),
      code('typescript', `
        // ❌ the outer dies on the first failure
        this.results$ = this.search$.pipe(
          switchMap((q) => this.api.search(q)),
          catchError(() => of([])),
        );

        // ✅ only the inner request is replaced
        this.results$ = this.search$.pipe(
          switchMap((q) => this.api.search(q).pipe(
            catchError(() => of([])),
          )),
        );
      `, {
        notes: [
          [5, 'الـ catchError هنا بيستبدل **الـ stream كله** بـ `of([])` اللي بيكمل — يعني البحث خلص للأبد.', 'Here catchError replaces **the whole stream** with `of([])`, which completes — search is over forever.'],
          [10, 'هنا بيستبدل الـ request الفاشل بس والـ outer يفضل مستني كلمة جديدة.', 'Here it replaces only the failed request and the outer keeps waiting for the next term.'],
        ],
      }),
    ]),
    sec('catcherror', t('catchError: 3 استراتيجيات', 'catchError: 3 strategies'), [
      p(
        "`catchError((err, caught) => ...)` لازم **يرجع Observable** يكمل مكان اللي فشل. عندك 3 اختيارات:",
        "`catchError((err, caught) => ...)` must **return an Observable** that continues in place of the failed one. You have 3 choices:",
      ),
      table(
        [t('الاستراتيجية', 'Strategy'), t('ترجع', 'Return'), t('امتى', 'When')],
        [t('Fallback value', 'Fallback value'), '`of(defaultValue)`', t('بيانات اختيارية: recommendations، avatar', 'Optional data: recommendations, avatar')],
        [t('ابلع بهدوء', 'Swallow silently'), '`EMPTY`', t('عملية اتفشلت وعرضنا toast؛ مفيش قيمة نطلعها', 'The operation failed and we showed a toast; nothing to emit')],
        [t('Rethrow', 'Rethrow'), '`throwError(() => mapped)`', t('الـ caller لازم يعرف — بعد ما تحول الـ error لشكل مفهوم', 'The caller must know — after mapping the error to a meaningful shape')],
      ),
      code('typescript', `
        @Injectable({ providedIn: 'root' })
        export class ProductsApi {
          private readonly http = inject(HttpClient);

          getById(id: string) {
            return this.http.get<Product>(\`/api/products/\${id}\`).pipe(
              catchError((err: HttpErrorResponse) => {
                if (err.status === 404) {
                  return throwError(() => new NotFoundError('product', id));
                }
                return throwError(() => new ApiError('Could not load product', err));
              }),
            );
          }

          recommendations(id: string) {
            return this.http.get<Product[]>(\`/api/products/\${id}/related\`).pipe(
              catchError(() => of([])),
            );
          }
        }
      `, {
        notes: [
          [9, 'حوّل الـ HTTP error لـ domain error — الـ component مش المفروض يعرف status codes.', 'Map the HTTP error to a domain error — components should not know about status codes.'],
          [18, 'الـ recommendations مش أساسية: لو فشلت اعرض الصفحة من غيرها.', 'Recommendations are not essential: if they fail, render the page without them.'],
        ],
      }),
      warn(
        "متعملش `catchError(() => of(null))` في كل حتة وخلاص. كده انت بتخبي الأخطاء والـ UI بيعرض حالة \"فاضية\" كأن مفيش بيانات بدل رسالة خطأ واضحة. فرّق بين \"مفيش بيانات\" و \"حصل خطأ\" في الـ state.",
        "Do not sprinkle `catchError(() => of(null))` everywhere. You hide errors and the UI shows an \"empty\" state as if there were no data, instead of a clear error message. Distinguish \"no data\" from \"error\" in your state.",
      ),
      code('typescript', `
        type LoadState<T> =
          | { status: 'loading' }
          | { status: 'success'; data: T }
          | { status: 'error'; message: string };

        readonly vm$ = this.route.paramMap.pipe(
          switchMap((p) => this.api.getById(p.get('id')!).pipe(
            map((data): LoadState<Product> => ({ status: 'success', data })),
            catchError((e) => of<LoadState<Product>>({ status: 'error', message: e.message })),
            startWith<LoadState<Product>>({ status: 'loading' }),
          )),
        );
      `, {
        notes: [
          [1, 'discriminated union للحالة — شوف [[typescript]]. الـ template بيعمل `@switch (vm.status)`.', 'A discriminated union for state — see [[typescript]]. The template does `@switch (vm.status)`.'],
        ],
      }),
    ]),
    sec('retry', t('retry: حاول تاني بذكاء', 'retry: try again, smartly'), [
      p(
        "**امتى؟** أخطاء مؤقتة: الشبكة قطعت ثانية، السيرفر رجّع 503، timeout. **امتى لأ؟** أخطاء دايمة: 400 (validation)، 401، 403، 404 — إعادة المحاولة مش هتغير حاجة وهتضيع وقت. و**خطر** على POST مش idempotent (ممكن تعمل order مرتين).",
        "**When?** Transient errors: the network dropped for a second, the server returned 503, a timeout. **When not?** Permanent errors: 400 (validation), 401, 403, 404 — retrying changes nothing and wastes time. And it is **dangerous** for non-idempotent POSTs (you might create an order twice).",
      ),
      code('typescript', `
        import { retry, timer, throwError } from 'rxjs';

        export function retryTransient<T>(maxRetries = 3, baseMs = 500) {
          return retry<T>({
            count: maxRetries,
            delay: (error, retryCount) => {
              const transient = error instanceof HttpErrorResponse
                && (error.status === 0 || error.status === 503 || error.status === 504);
              if (!transient) return throwError(() => error);
              const backoff = baseMs * 2 ** (retryCount - 1);
              const jitter = Math.random() * 200;
              return timer(backoff + jitter);
            },
          });
        }

        // usage
        this.http.get<Rates>('/api/rates').pipe(retryTransient(), catchError(() => of(cachedRates)));
      `, {
        notes: [
          [5, '`count` = أقصى عدد محاولات إضافية.', '`count` = the maximum number of extra attempts.'],
          [6, '`delay` بيرجع Observable: لما يطلع نعيد المحاولة، لو عمل error نوقف.', '`delay` returns an Observable: when it emits we retry; if it errors we stop.'],
          [8, '`status 0` = مشكلة شبكة أو CORS — الـ request ماوصلش أصلًا.', '`status 0` = a network or CORS problem — the request never got a response.'],
          [10, 'Exponential backoff: 500، 1000، 2000ms — عشان ماتضربش سيرفر تعبان.', 'Exponential backoff: 500, 1000, 2000ms — so you do not hammer a struggling server.'],
          [11, 'الـ jitter بيمنع آلاف الـ clients يعيدوا في نفس اللحظة (thundering herd).', 'Jitter prevents thousands of clients retrying at the same instant (thundering herd).'],
        ],
      }),
      info(
        "`retry` بيعمل **resubscribe** للـ source. مع HttpClient (cold) ده معناه request جديد فعلًا. مع Subject أو hot stream مش هيعيد أي حاجة حصلت. و `retryWhen` القديم deprecated في RxJS 7 — استخدم `retry({ delay })`.",
        "`retry` **resubscribes** to the source. With HttpClient (cold) that means a real new request. With a Subject or hot stream it replays nothing. The old `retryWhen` is deprecated in RxJS 7 — use `retry({ delay })`.",
      ),
      tip(
        "ترتيب الـ operators مهم: `retry` **قبل** `catchError`. لو العكس، الـ catchError هيبلع الـ error ومفيش حاجة تتعاد.",
        "Operator order matters: `retry` **before** `catchError`. Reversed, catchError swallows the error and nothing is retried.",
      ),
    ]),
    sec('timeout', t('timeout و finalize', 'timeout and finalize'), [
      p(
        "**`timeout`**: لو مفيش قيمة وصلت في المدة دي، اعمل error (أو بدّل لـ Observable تاني بـ `with`). **امتى؟** API ساعات بيعلق وعايز تعرض رسالة بدل spinner لانهائي. **`finalize`**: بيتنفذ عند complete أو error أو unsubscribe — مكان التنضيف.",
        "**`timeout`**: if no value arrives within the period, error out (or switch to another Observable via `with`). **When?** An API sometimes hangs and you want a message instead of an endless spinner. **`finalize`**: runs on complete, error or unsubscribe — the cleanup spot.",
      ),
      code('typescript', `
        loadReport() {
          this.loading.set(true);
          this.api.heavyReport().pipe(
            timeout({ first: 10_000, with: () => throwError(() => new Error('Report is taking too long')) }),
            retryTransient(2),
            finalize(() => this.loading.set(false)),
            takeUntilDestroyed(this.destroyRef),
          ).subscribe({
            next: (r) => this.report.set(r),
            error: (e) => this.toast.error(e.message),
          });
        }
      `, {
        notes: [
          [4, '`first`: المهلة لأول قيمة. فيه كمان `each` للمهلة بين القيم (مفيد لـ websockets).', '`first`: the deadline for the first value. There is also `each` for the gap between values (handy for websockets).'],
          [5, 'الـ retry بعد الـ timeout: الـ timeout error نفسه ممكن يتعاد لو اعتبرته مؤقت.', 'retry after timeout: the timeout error itself can be retried if you treat it as transient.'],
        ],
      }),
    ]),
    sec('global', t('فين تمسك الأخطاء؟', 'Where should errors be handled?'), [
      table(
        [t('الطبقة', 'Layer'), t('مسؤوليتها', 'Responsibility')],
        ['HTTP interceptor', t('retry عام، 401 → login، logging، toast عام للـ 5xx — [[angular-http-interceptors]]', 'Global retry, 401 → login, logging, generic toast for 5xx — [[angular-http-interceptors]]')],
        [t('Service / API layer', 'Service / API layer'), t('تحويل HttpErrorResponse لـ domain errors، fallbacks للبيانات الاختيارية', 'Map HttpErrorResponse to domain errors, fallbacks for optional data')],
        ['Component / store', t('حالة error في الـ UI، رسالة محددة، زرار "حاول تاني"', 'UI error state, a specific message, a "retry" button')],
        ['ErrorHandler', t('آخر خط دفاع: أخطاء مش متمسكة → Sentry', 'Last line of defense: uncaught errors → Sentry')],
      ),
      code('typescript', `
        import { ErrorHandler, Injectable, inject } from '@angular/core';

        @Injectable()
        export class AppErrorHandler implements ErrorHandler {
          private readonly monitoring = inject(MonitoringService);
          handleError(error: unknown): void {
            this.monitoring.capture(error);
            console.error(error);
          }
        }

        // app.config.ts
        // providers: [{ provide: ErrorHandler, useClass: AppErrorHandler }]
      `),
      mistake(
        "تعمل `subscribe()` من غير `error` callback ومن غير catchError. الـ error هيوصل لـ ErrorHandler بس الـ UI هيفضل في حالة loading أو قديمة. أي subscribe لعملية ممكن تفشل لازم يكون عنده خطة.",
        "Calling `subscribe()` with no `error` callback and no catchError. The error reaches ErrorHandler but the UI stays loading or stale. Every subscription to a fallible operation needs a plan.",
      ),
      best(
        "قاعدة: الـ retry في أقل طبقة تعرف إن العملية idempotent؛ التحويل لـ domain errors في الـ API service؛ عرض الخطأ في الـ component؛ و logging مركزي في الـ interceptor و ErrorHandler.",
        "Rule of thumb: retry at the lowest layer that knows the operation is idempotent; map to domain errors in the API service; show errors in the component; log centrally in the interceptor and ErrorHandler.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`catchError` على `valueChanges.pipe(switchMap(...), catchError(() => of([])))` — بعد أول error؟', '`valueChanges.pipe(switchMap(...), catchError(() => of([])))` — after the first error?'),
      options: [t('البحث يكمل عادي', 'Search continues normally'), t('الـ stream كله بيكمل ويقف البحث', 'The whole stream completes and search stops')],
      answer: 1,
      explanation: t('الـ catchError استبدل الـ outer بـ `of([])`.', 'catchError replaced the outer with `of([])`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي status يستاهل retry؟', 'Which status deserves a retry?'),
      options: ['400', '403', '503', '422'],
      answer: 2,
      explanation: t('503 Service Unavailable غالبًا مؤقت.', '503 Service Unavailable is usually transient.'),
      difficulty: 'beginner',
    },
    {
      q: t('`pipe(catchError(...), retry(3))` — هيعمل retry؟', '`pipe(catchError(...), retry(3))` — will it retry?'),
      options: [t('أيوه', 'Yes'), t('لأ — الـ catchError بلع الـ error قبل ما يوصل للـ retry', 'No — catchError swallowed the error before retry')],
      answer: 1,
      explanation: t('retry لازم قبل catchError.', 'retry must come before catchError.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Polling بيصمد قدام الأخطاء', 'Resilient polling'),
      difficulty: 'advanced',
      requirements: [
        t('poll لـ `/api/orders/:id/status` كل 5 ثواني', 'Poll `/api/orders/:id/status` every 5 seconds'),
        t('فشل request واحد ميوقفش الـ polling', 'One failed request must not stop polling'),
        t('بعد 3 أخطاء متتالية اعرض banner "مشكلة اتصال"', 'After 3 consecutive failures show a "connection problem" banner'),
        t('وقف لما الحالة تبقى `delivered`', 'Stop when the status becomes `delivered`'),
      ],
      solution: {
        lang: 'typescript',
        code: `type Poll = { ok: true; status: OrderStatus } | { ok: false };

readonly poll$ = timer(0, 5000).pipe(
  exhaustMap(() =>
    this.api.status(this.orderId).pipe(
      timeout(4000),
      map((status): Poll => ({ ok: true, status })),
      catchError(() => of<Poll>({ ok: false })),
    ),
  ),
  scan(
    (acc, r) => ({
      status: r.ok ? r.status : acc.status,
      failures: r.ok ? 0 : acc.failures + 1,
    }),
    { status: null as OrderStatus | null, failures: 0 },
  ),
  tap((s) => this.connectionProblem.set(s.failures >= 3)),
  takeWhile((s) => s.status !== 'delivered', true),
);`,
      },
      explanation: t('catchError جوه الـ inner يحافظ على الـ timer، و scan يعد الأخطاء المتتالية، و takeWhile inclusive يطلع الحالة الأخيرة ويقف.', 'catchError inside the inner keeps the timer alive, scan counts consecutive failures, and inclusive takeWhile emits the final state then stops.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تمنع error في HTTP request إنه يوقف search box معمول بـ RxJS؟', 'How do you stop an HTTP error from killing an RxJS search box?'),
      a: t(
        "أحط `catchError` **جوه** الـ projection بتاع الـ switchMap: `switchMap(q => api.search(q).pipe(catchError(() => of([]))))`. كده الـ error بيموّت الـ inner Observable بس، والـ outer (valueChanges) يفضل عايش. ويفضل أرجع state فيها error بدل array فاضية عشان الـ UI يفرق.",
        "Put `catchError` **inside** the switchMap projection: `switchMap(q => api.search(q).pipe(catchError(() => of([]))))`. The error then kills only the inner Observable while the outer (valueChanges) survives. Prefer returning an error state rather than an empty array so the UI can tell the difference.",
      ),
      level: 'mid',
      kind: 'debugging',
    },
    {
      q: t('امتى retry خطر؟', 'When is retry dangerous?'),
      a: t(
        "مع عمليات مش idempotent زي POST لإنشاء order أو دفع — لو الـ request وصل السيرفر ونفذ بس الـ response ضاع، الـ retry هيكرر العملية. الحل: retry بس على GET/PUT/DELETE أو مع idempotency key، ومع backoff وحد أقصى، وبس للأخطاء المؤقتة (0، 503، 504).",
        "With non-idempotent operations like a POST creating an order or a payment — if the request reached the server and executed but the response was lost, retrying duplicates it. Fix: retry only GET/PUT/DELETE or use an idempotency key, with backoff and a cap, and only for transient errors (0, 503, 504).",
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['angular-rxjs-flattening', 'angular-http-interceptors', 'angular-http', 'angular-rxjs-subscriptions'],
  realWorld: [
    t('Retry مع backoff في تطبيقات الموبايل على شبكات ضعيفة.', 'Retry with backoff in mobile apps on flaky networks.'),
    t('Fallback لبيانات cache لما API الأسعار يفشل.', 'Falling back to cached data when a pricing API fails.'),
    t('Timeout لتقارير ثقيلة مع رسالة واضحة.', 'Timeouts on heavy reports with a clear message.'),
  ],
};

export default lesson;
