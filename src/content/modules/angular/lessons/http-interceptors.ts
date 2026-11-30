import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-http-interceptors',
  title: t('الـ HTTP Interceptors: auth و refresh token و errors و caching', 'HTTP Interceptors: Auth, Refresh Tokens, Errors and Caching'),
  summary: t(
    'الـ functional interceptors كـ middleware لكل طلب: إضافة التوكن، refresh token بطلب واحد مشترك، معالجة errors عامة، loading indicator، caching، و `HttpContext` للتحكم لكل طلب.',
    'Functional interceptors as middleware for every request: attaching tokens, single-flight token refresh, global error handling, a loading indicator, caching, and `HttpContext` for per-request control.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-http', 'angular-rxjs-flattening', 'angular-rxjs-errors'],
  objectives: [
    t('تكتب `HttpInterceptorFn` وتسجله بـ `withInterceptors`', 'Write an `HttpInterceptorFn` and register it with `withInterceptors`'),
    t('تفهم ترتيب تنفيذ الـ interceptors على الـ request والـ response', 'Understand interceptor execution order on request and response'),
    t('تبني refresh-token flow من غير race conditions', 'Build a refresh-token flow without race conditions'),
    t('تستخدم `HttpContextToken` عشان تتحكم في سلوك الـ interceptor لكل طلب', 'Use `HttpContextToken` to control interceptor behavior per request'),
  ],
  sections: [
    sec('what', t('الـ Interceptor ده إيه؟', 'What is an interceptor?'), [
      p(
        "بص، الـ interceptor عامل زي موظف الأمن على باب البنك: كل طلب طالع لازم يعدّي عليه، وكل رد راجع برضه بيعدّي عليه. يقدر يعدّل الطلب (يضيف header)، يوقفه (cache hit)، يعيد بعته (retry)، أو يغيّر الرد. ده مكان الحاجات اللي بتتكرر في **كل** الطلبات بدل ما تكررها في كل service.",
        "An interceptor is like the security guard at a bank entrance: every outgoing request passes through it and every incoming response passes back through it. It can modify the request (add a header), short-circuit it (cache hit), resend it (retry), or transform the response. It is where concerns shared by **every** request live, instead of repeating them in each service.",
      ),
      code('typescript', `
        import { HttpInterceptorFn } from '@angular/common/http';

        export const authInterceptor: HttpInterceptorFn = (req, next) => {
          const token = inject(AuthStore).accessToken();
          if (!token || !req.url.startsWith(inject(API_URL))) return next(req);
          return next(req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }));
        };

        // app.config.ts
        provideHttpClient(withFetch(), withInterceptors([loggingInterceptor, authInterceptor, errorInterceptor]));
      `, {
        notes: [
          [3, 'الـ interceptor مجرد function بتاخد الطلب و `next` (باقي السلسلة).', 'An interceptor is just a function receiving the request and `next` (the rest of the chain).'],
          [4, '`inject()` شغال هنا لأن الـ interceptors بتتنفذ جوه injection context.', '`inject()` works here because interceptors run inside an injection context.'],
          [5, 'مهم أمنيًا: ما تبعتش التوكن لأي domain تالت (analytics، CDN).', 'Security-critical: never send the token to third-party domains (analytics, CDN).'],
          [6, '`HttpRequest` immutable — لازم `clone` بالتعديلات.', '`HttpRequest` is immutable — you must `clone` with the changes.'],
        ],
      }),
      version(
        "الـ functional interceptors (`HttpInterceptorFn`) هي الطريقة الموصى بيها من Angular 15. الـ class-based (`implements HttpInterceptor` + `HTTP_INTERCEPTORS`) لسه شغالة عن طريق `withInterceptorsFromDi()` بس بتعتبر legacy.",
        "Functional interceptors (`HttpInterceptorFn`) are the recommended approach since Angular 15. Class-based ones (`implements HttpInterceptor` + `HTTP_INTERCEPTORS`) still work via `withInterceptorsFromDi()` but are considered legacy.",
      ),
    ]),
    sec('order', t('ترتيب التنفيذ', 'Execution order'), [
      p(
        "الطلب بيعدّي على الـ interceptors **بالترتيب** اللي في الـ array، والـ response بيرجع **بالعكس** — زي البصلة. فاللي أول واحد في الـ array بيشوف الطلب الأصلي قبل أي تعديل، وبيشوف الـ response الأخير بعد كل التعديلات.",
        "The request flows through interceptors **in array order**, and the response comes back **in reverse** — like an onion. The first interceptor sees the original request before any modification and the final response after all transformations.",
      ),
      diagram(
        `
        sequenceDiagram
          participant C as Component
          participant L as logging
          participant A as auth
          participant E as error
          participant B as Backend
          C->>L: request
          L->>A: next(req)
          A->>E: next(req + Authorization)
          E->>B: next(req)
          B-->>E: response / error
          E-->>A: handled error
          A-->>L: response
          L-->>C: response (logs duration)
        `,
        t('الطلب نازل بالترتيب والرد طالع بالعكس', 'Request goes down in order, response comes back in reverse'),
      ),
      table(
        [t('الـ interceptor', 'Interceptor'), t('مكانه المنطقي', 'Logical position'), t('ليه', 'Why')],
        ['logging / timing', t('الأول', 'First'), t('يقيس الوقت الكلي بما فيه الـ retries', 'Measures total time including retries')],
        ['cache', t('بدري', 'Early'), t('يرجّع من الـ cache قبل أي شغل', 'Returns cached data before any work')],
        ['auth', t('قبل الـ error', 'Before error'), t('الـ error interceptor يقدر يعمل refresh ويعيد الطلب', 'So the error interceptor can refresh and resend')],
        ['retry', t('قرب الآخر', 'Near the end'), t('يعيد الطلب بنفس الـ headers', 'Resends with the same headers')],
      ),
    ]),
    sec('patterns', t('Interceptors عملية', 'Practical interceptors'), [
      code('typescript', `
        // 1) Loading indicator
        export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
          const loading = inject(LoadingService);
          if (req.context.get(SKIP_LOADING)) return next(req);
          loading.start();
          return next(req).pipe(finalize(() => loading.stop()));
        };

        // 2) Logging with timing
        export const loggingInterceptor: HttpInterceptorFn = (req, next) => {
          const started = performance.now();
          return next(req).pipe(
            tap({
              next: (e) => { if (e.type === HttpEventType.Response) console.debug(req.method, req.urlWithParams, e.status, Math.round(performance.now() - started) + 'ms'); },
              error: (e: HttpErrorResponse) => console.warn(req.method, req.urlWithParams, e.status),
            }),
          );
        };

        // 3) Global error handling
        export const errorInterceptor: HttpInterceptorFn = (req, next) => {
          const toast = inject(ToastService);
          return next(req).pipe(
            catchError((err: HttpErrorResponse) => {
              if (err.status === 0) toast.error('You appear to be offline.');
              else if (err.status >= 500) toast.error('Server error. Please try again.');
              else if (err.status === 403) toast.error('You do not have permission for this action.');
              return throwError(() => err);          // re-throw so callers can still react
            }),
          );
        };
      `, {
        notes: [
          [6, '`finalize` بيشتغل في النجاح والفشل والإلغاء — مثالي للـ counter.', '`finalize` runs on success, error and cancellation — ideal for the counter.'],
          [5, 'الـ `LoadingService` لازم يكون counter مش boolean عشان الطلبات المتوازية.', 'The `LoadingService` must be a counter, not a boolean, because of parallel requests.'],
          [13, 'الـ interceptor بيشوف events كتير (Sent، Progress، Response) — فلتر على Response.', 'An interceptor sees many events (Sent, Progress, Response) — filter on Response.'],
          [27, 'لازم تعمل re-throw؛ لو رجّعت `EMPTY` الـ component مش هيعرف إن فيه error.', 'You must re-throw; returning `EMPTY` would hide the error from the component.'],
        ],
      }),
      mistake(
        "تبلع الـ error في الـ interceptor (`catchError(() => EMPTY)`) — الـ component يفضل في حالة loading للأبد لأن الـ Observable عمل complete من غير قيمة ومن غير error.",
        "Swallowing the error in the interceptor (`catchError(() => EMPTY)`) — the component stays in a loading state forever because the Observable completed with neither a value nor an error.",
      ),
    ]),
    sec('context', t('HttpContext: تحكم لكل طلب', 'HttpContext: per-request control'), [
      p(
        "أحيانًا طلب معين محتاج يتعامل بشكل مختلف: طلب الـ login مش محتاج توكن، الـ polling مش عايز spinner. بدل ما تعمل `if (req.url.includes('/login'))` الهش، استخدم `HttpContextToken` — metadata typed بتتبعت مع الطلب ومش بتروح للسيرفر.",
        "Sometimes a specific request needs different handling: login needs no token, polling should not show a spinner. Instead of brittle `if (req.url.includes('/login'))`, use an `HttpContextToken` — typed metadata travelling with the request that never reaches the server.",
      ),
      code('typescript', `
        export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);
        export const SKIP_LOADING = new HttpContextToken<boolean>(() => false);
        export const CACHE_TTL = new HttpContextToken<number>(() => 0);

        // In a service
        login(body: Credentials) {
          return this.http.post<Tokens>('/api/auth/login', body, {
            context: new HttpContext().set(SKIP_AUTH, true),
          });
        }
        poll() {
          return this.http.get<Status>('/api/status', { context: new HttpContext().set(SKIP_LOADING, true) });
        }
        categories() {
          return this.http.get<Category[]>('/api/categories', { context: new HttpContext().set(CACHE_TTL, 60_000) });
        }
      `),
      code('typescript', `
        // Simple in-memory GET cache driven by CACHE_TTL
        export const cacheInterceptor: HttpInterceptorFn = (req, next) => {
          const ttl = req.context.get(CACHE_TTL);
          if (req.method !== 'GET' || ttl === 0) return next(req);

          const cache = inject(HttpCache);
          const hit = cache.get(req.urlWithParams);
          if (hit && hit.expires > Date.now()) return of(hit.response.clone());

          return next(req).pipe(
            tap((e) => { if (e instanceof HttpResponse) cache.set(req.urlWithParams, { response: e, expires: Date.now() + ttl }); }),
          );
        };
      `, {
        notes: [
          [8, 'رجّعنا `of(response)` من غير ما ننادي `next` — الطلب ما وصلش للـ network خالص.', 'Returning `of(response)` without calling `next` — the request never hits the network.'],
        ],
      }),
      info(
        "مع SSR فيه caching مبني جاهز: `withHttpTransferCacheOptions` بيخزّن الـ GET responses اللي حصلت على السيرفر ويعيد استخدامها في المتصفح بعد الـ hydration بدل ما يطلبها تاني — شوف [[angular-ssr]].",
        "With SSR there is built-in caching: `withHttpTransferCacheOptions` stores GET responses made on the server and reuses them in the browser after hydration instead of refetching — see [[angular-ssr]].",
      ),
    ]),
    sec('refresh', t('Refresh token من غير race conditions', 'Refresh tokens without race conditions'), [
      p(
        "السيناريو: الـ access token عمره 15 دقيقة. الصفحة بتبعت 5 طلبات مع بعض، والتوكن انتهى، فالـ 5 رجعوا 401. الحل الساذج كل واحد يعمل refresh لوحده = 5 طلبات refresh، ولو السيرفر بيعمل **rotation** للـ refresh token التاني هيفشل والمستخدم يتعمله logout. الحل: **refresh واحد مشترك** وكل الطلبات تستناه.",
        "Scenario: the access token lives 15 minutes. The page fires 5 requests at once, the token has expired, and all 5 return 401. The naive approach — each one refreshing on its own — sends 5 refresh calls, and if the server **rotates** refresh tokens the second fails and the user is logged out. The fix: **one shared refresh** that every request waits for.",
      ),
      code('typescript', `
        @Injectable({ providedIn: 'root' })
        export class TokenRefresher {
          private readonly http = inject(HttpClient);
          private readonly store = inject(AuthStore);
          private inFlight$: Observable<string> | null = null;

          refresh(): Observable<string> {
            this.inFlight$ ??= this.http
              .post<Tokens>('/api/auth/refresh', {}, { withCredentials: true, context: new HttpContext().set(SKIP_AUTH, true) })
              .pipe(
                map((t) => { this.store.setAccessToken(t.accessToken); return t.accessToken; }),
                finalize(() => (this.inFlight$ = null)),
                shareReplay({ bufferSize: 1, refCount: false }),
              );
            return this.inFlight$;
          }
        }

        export const refreshInterceptor: HttpInterceptorFn = (req, next) => {
          if (req.context.get(SKIP_AUTH)) return next(req);
          const refresher = inject(TokenRefresher);
          const router = inject(Router);

          return next(req).pipe(
            catchError((err: HttpErrorResponse) => {
              if (err.status !== 401) return throwError(() => err);
              return refresher.refresh().pipe(
                switchMap((token) => next(req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }))),
                catchError((refreshErr) => {
                  inject(AuthStore).clear();
                  router.navigate(['/login']);
                  return throwError(() => refreshErr);
                }),
              );
            }),
          );
        };
      `, {
        notes: [
          [8, '`??=`: لو فيه refresh شغال، رجّع نفسه؛ غير كده ابدأ واحد جديد.', '`??=`: if a refresh is in flight, return it; otherwise start a new one.'],
          [9, 'الـ refresh token في HttpOnly cookie (`withCredentials`) مش في localStorage.', 'The refresh token lives in an HttpOnly cookie (`withCredentials`), not localStorage.'],
          [13, '`shareReplay` بيخلي كل الـ 5 طلبات تشترك في نفس الـ HTTP call وتاخد نفس النتيجة.', '`shareReplay` makes all 5 requests share the same HTTP call and result.'],
          [28, 'بنعيد الطلب الأصلي بالتوكن الجديد — بـ `next` مش `http` عشان ما نعديش على كل السلسلة تاني.', 'Resend the original request with the new token — via `next`, not `http`, to avoid re-running the whole chain.'],
          [30, 'خلي بالك: `inject()` هنا جوه callback بيتنفذ بعدين برّه الـ injection context وهيرمي error — لازم تجيبه فوق زي `router`.', 'Careful: `inject()` inside a callback is outside the injection context and throws — hoist it to the top like `router`.'],
        ],
      }),
      warn(
        "السطر 30 في المثال متعمد كغلطة شائعة: `inject()` جوه `catchError` بيتنفذ async بعد ما الـ injection context خلص وبيرمي `NG0203`. دايمًا اعمل كل الـ `inject()` في أول الـ interceptor.",
        "Line 30 in the example is a deliberate common mistake: `inject()` inside `catchError` runs asynchronously after the injection context has ended and throws `NG0203`. Always do every `inject()` at the top of the interceptor.",
      ),
      diagram(
        t(
          `
          sequenceDiagram
            participant R1 as طلب 1
            participant R2 as طلب 2
            participant T as TokenRefresher
            participant API as API
            R1->>API: GET /orders
            R2->>API: GET /profile
            API-->>R1: 401
            API-->>R2: 401
            R1->>T: refresh
            T->>API: POST /auth/refresh "مرة واحدة"
            R2->>T: refresh "يستنى نفس الطلب"
            API-->>T: access token جديد
            T-->>R1: token
            T-->>R2: token
            R1->>API: إعادة GET /orders
            R2->>API: إعادة GET /profile
          `,
          `
          sequenceDiagram
            participant R1 as Request 1
            participant R2 as Request 2
            participant T as TokenRefresher
            participant API as API
            R1->>API: GET /orders
            R2->>API: GET /profile
            API-->>R1: 401
            API-->>R2: 401
            R1->>T: refresh
            T->>API: POST /auth/refresh "once"
            R2->>T: refresh "joins the same call"
            API-->>T: new access token
            T-->>R1: token
            T-->>R2: token
            R1->>API: retry GET /orders
            R2->>API: retry GET /profile
          `,
        ),
      ),
      tip(
        "الأحسن كمان: اعمل refresh **قبل** ما التوكن ينتهي (تقرا الـ `exp` من الـ JWT وتجدد قبلها بدقيقة). الـ 401 flow يفضل كـ safety net.",
        "Even better: refresh **before** the token expires (read `exp` from the JWT and renew a minute early). The 401 flow remains a safety net.",
      ),
    ]),
    sec('best', t('أفضل الممارسات', 'Best practices'), [
      ul(
        ["**interceptor لكل مسؤولية** (auth، errors، loading) — صغير وسهل الـ test.", "**One interceptor per concern** (auth, errors, loading) — small and easy to test."],
        ["**اتأكد من الـ domain** قبل ما تحط التوكن.", "**Check the domain** before attaching the token."],
        ["**استخدم `HttpContextToken`** بدل فحص الـ URL كـ string.", "**Use `HttpContextToken`** instead of string-matching URLs."],
        ["**ما تعيدش 4xx** ولا تعمل retry لـ POST من غير idempotency.", "**Never retry 4xx**, nor POSTs without idempotency."],
        ["**re-throw دايمًا** بعد ما تتعامل مع الـ error عام.", "**Always re-throw** after handling an error globally."],
      ),
      best(
        "اختبر الـ interceptors بـ `provideHttpClientTesting()` و `HttpTestingController`: ابعت طلب، `expectOne` وتأكد من الـ header، `flush` بـ 401 وتأكد إن الـ refresh اتنادى مرة واحدة — شوف [[angular-testing]].",
        "Test interceptors with `provideHttpClientTesting()` and `HttpTestingController`: send a request, `expectOne` and assert the header, `flush` a 401 and assert refresh was called once — see [[angular-testing]].",
      ),
      table(
        ['', t('Functional', 'Functional'), t('Class-based (legacy)', 'Class-based (legacy)')],
        [t('التسجيل', 'Registration'), 'withInterceptors([fn])', 'HTTP_INTERCEPTORS + withInterceptorsFromDi()'],
        [t('الترتيب', 'Ordering'), t('واضح من الـ array', 'Explicit from the array'), t('حسب ترتيب الـ providers — مش واضح', 'Provider order — implicit')],
        ['DI', 'inject()', 'constructor'],
        ['Tree-shaking', t('أفضل', 'Better'), t('أضعف', 'Weaker')],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`withInterceptors([a, b, c])` — مين بيشوف الـ response الأول؟', '`withInterceptors([a, b, c])` — who sees the response first?'),
      options: ['a', 'b', 'c'],
      answer: 2,
      explanation: t('الرد بيرجع بالعكس: c ثم b ثم a.', 'Responses travel in reverse: c, then b, then a.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنستخدم `shareReplay` في الـ refresh؟', 'Why use `shareReplay` in the refresh flow?'),
      options: [t('للـ caching الدائم', 'For permanent caching'), t('عشان كل الطلبات اللي رجعت 401 تشترك في refresh واحد', 'So all 401 requests share a single refresh'), t('عشان الـ retry', 'For retries')],
      answer: 1,
      explanation: t('بيمنع race condition مع refresh token rotation.', 'Prevents a race condition with refresh-token rotation.'),
      difficulty: 'advanced',
    },
    {
      q: t('الطريقة الصح تخلي طلب معين ما يظهرش spinner؟', 'The right way to make one request skip the spinner?'),
      options: [t('فحص `req.url`', 'Check `req.url`'), t('`HttpContextToken`', '`HttpContextToken`'), t('header مخصوص', 'A custom header')],
      answer: 1,
      explanation: t('Typed ومش بيروح للسيرفر.', 'Typed and never sent to the server.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`inject()` جوه `catchError` في interceptor هيعمل إيه؟', 'What does `inject()` inside `catchError` in an interceptor do?'),
      options: [t('شغال عادي', 'Works fine'), t('بيرمي NG0203 لأنه برّه الـ injection context', 'Throws NG0203 because it is outside the injection context')],
      answer: 1,
      explanation: t('الـ callback بيتنفذ async بعدين.', 'The callback runs asynchronously later.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Interceptor لـ Accept-Language و correlation id', 'An interceptor for Accept-Language and a correlation id'),
      difficulty: 'intermediate',
      requirements: [
        t('يضيف `Accept-Language` من `LocaleService.current()`', 'Adds `Accept-Language` from `LocaleService.current()`'),
        t('يضيف `X-Request-Id` عشوائي لكل طلب للـ API بتاعنا بس', 'Adds a random `X-Request-Id` to requests for our API only'),
        t('لو الرد error يطبع الـ request id عشان الـ support', 'On error, logs the request id for support'),
      ],
      hints: [t('`crypto.randomUUID()` و `tap({ error })`.', '`crypto.randomUUID()` and `tap({ error })`.')],
      solution: {
        lang: 'typescript',
        code: `export const requestMetaInterceptor: HttpInterceptorFn = (req, next) => {
  const apiUrl = inject(API_URL);
  const locale = inject(LocaleService);
  if (!req.url.startsWith(apiUrl)) return next(req);

  const requestId = crypto.randomUUID();
  const withMeta = req.clone({
    setHeaders: { 'Accept-Language': locale.current(), 'X-Request-Id': requestId },
  });
  return next(withMeta).pipe(
    tap({ error: (e: HttpErrorResponse) => console.error(\`[\${requestId}] \${req.method} \${req.url} failed: \${e.status}\`) }),
  );
};`,
      },
      explanation: t('كل الـ inject فوق، فحص الـ domain، clone بالـ headers، و tap للـ logging من غير ما نبلع الـ error.', 'All injects at the top, a domain check, clone with headers, and tap for logging without swallowing the error.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تعمل refresh token في Angular من غير ما الطلبات المتوازية تعمل أكتر من refresh؟', 'How do you implement token refresh in Angular without parallel requests triggering multiple refreshes?'),
      a: t(
        "بعمل service فيه Observable واحد للـ refresh الجاري (`inFlight$`) متشارك بـ `shareReplay`، ويتمسح في `finalize`. الـ interceptor لما ييجي 401 بينادي `refresh()` — لو فيه واحد شغال بياخد نفس الـ Observable — وبعدين `switchMap` يعيد الطلب الأصلي بالتوكن الجديد عن طريق `next`. طلب الـ refresh نفسه معلّم بـ `HttpContextToken` عشان ما يدخلش في نفس المنطق، ولو فشل بعمل logout. والـ refresh token نفسه في HttpOnly cookie.",
        "I keep a single in-flight refresh Observable (`inFlight$`) shared with `shareReplay` and cleared in `finalize`. On a 401 the interceptor calls `refresh()` — if one is running it gets the same Observable — then `switchMap` resends the original request with the new token via `next`. The refresh request itself is tagged with an `HttpContextToken` so it skips this logic; if it fails I log out. The refresh token lives in an HttpOnly cookie.",
      ),
      level: 'advanced',
      kind: 'scenario',
      followUps: [t('إزاي تعمل proactive refresh؟', 'How would you refresh proactively?')],
      mistakes: [t('حفظ الـ refresh token في localStorage.', 'Storing the refresh token in localStorage.')],
    },
    {
      q: t('إيه ترتيب تنفيذ الـ interceptors وليه بيفرق؟', 'What is the interceptor execution order and why does it matter?'),
      a: t(
        "الطلب بالترتيب والرد بالعكس. بيفرق مثلًا في الـ logging: لو أول واحد بيقيس الوقت الكلي شامل الـ retries. والـ cache لازم يكون قبل الـ auth عشان ما نضيعش وقت. والـ error/refresh لازم يكون بعد الـ auth أو يحط التوكن بنفسه في الإعادة.",
        "Requests go in order, responses in reverse. It matters for logging: placed first it measures total time including retries. Cache should come before auth to avoid wasted work. The error/refresh interceptor must come after auth or set the token itself on resend.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['angular-http', 'angular-rxjs-errors', 'angular-ssr', 'angular-testing', 'security'],
  realWorld: [
    t('JWT access + refresh token في تطبيقات SaaS.', 'JWT access + refresh tokens in SaaS apps.'),
    t('Global progress bar أعلى الصفحة بيعتمد على عدد الطلبات الشغالة.', 'A global top progress bar driven by the number of in-flight requests.'),
    t('Correlation ids بتربط logs الـ frontend بالـ backend.', 'Correlation ids linking frontend and backend logs.'),
  ],
};

export default lesson;
