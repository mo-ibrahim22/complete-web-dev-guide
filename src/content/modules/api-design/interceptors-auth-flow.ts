import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-interceptors-auth-flow',
  title: t('الـ Interceptors و Auth Flow في الـ Frontend', 'Interceptors and the Frontend Auth Flow'),
  summary: t(
    'تبني auth flow كامل بين الـ frontend والـ API: login، تخزين التوكنات بأمان، إضافة الـ token أوتوماتيك بـ interceptors، refresh token بـ single-flight من غير ما 10 requests يعملوا refresh في نفس الوقت، و logout.',
    'Build a complete frontend-to-API auth flow: login, storing tokens safely, attaching the token automatically with interceptors, single-flight refresh so ten concurrent requests do not all refresh at once, and logout.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('ربط الـ Frontend بالـ Backend', 'Frontend Integration'),
  prerequisites: ['api-design-fetch-axios-httpclient'],
  objectives: [
    t('تفهم الـ access/refresh token flow من ناحية الـ client', 'Understand the access/refresh token flow from the client side'),
    t('تختار مكان تخزين التوكن (memory، HttpOnly cookie، localStorage) بوعي', 'Choose token storage (memory, HttpOnly cookie, localStorage) deliberately'),
    t('تكتب Axios interceptor و Angular functional interceptor بيعملوا refresh مرة واحدة بس', 'Write an Axios interceptor and an Angular functional interceptor that refresh only once'),
    t('تتعامل مع CSRF لو الـ auth بالـ cookies', 'Handle CSRF when auth relies on cookies'),
  ],
  sections: [
    sec('what', t('يعني إيه interceptor؟', 'What is an interceptor?'), [
      p(
        "الـ interceptor هو function بتقعد **في نص الطريق** بين كودك والشبكة، زي موظف الأمن على باب الشركة: كل request خارج بيعدي عليه (يضيف `Authorization`، `X-Request-Id`، `Accept-Language`)، وكل response راجع بيعدي عليه (يحول 401 لـ refresh، يسجل الأخطاء، يقيس الوقت). من غيره هتكرر الكود ده في كل call.",
        "An interceptor is a function sitting **in the middle** between your code and the network, like the security desk at an office entrance: every outgoing request passes it (adding `Authorization`, `X-Request-Id`, `Accept-Language`) and every incoming response passes it (turning 401 into a refresh, logging errors, timing). Without it you repeat that code in every call.",
      ),
      diagram(`
        flowchart LR
          C["Component / service"] --> RI1["Request interceptor: add token"]
          RI1 --> RI2["Request interceptor: request id + locale"]
          RI2 --> N[("Network")]
          N --> RS1["Response interceptor: 401 -> refresh + replay"]
          RS1 --> RS2["Response interceptor: map errors / log"]
          RS2 --> C
      `),
    ]),
    sec('tokens', t('التوكنات بتتخزن فين؟', 'Where do tokens live?'), [
      p(
        "الـ backend (زي ما شفنا في [[backend-basics-auth]]) بيدي **access token** عمره قصير (5–15 دقيقة) و **refresh token** عمره طويل (أيام). السؤال: نحطهم فين في المتصفح؟",
        "The backend (as in [[backend-basics-auth]]) issues a short-lived **access token** (5–15 minutes) and a long-lived **refresh token** (days). The question is where to keep them in the browser.",
      ),
      table(
        [t('المكان', 'Storage'), t('XSS يقدر يسرقه؟', 'Stealable by XSS?'), t('CSRF؟', 'CSRF?'), t('ملاحظات', 'Notes')],
        ['localStorage', t('أيوه — أي script يقراه', 'Yes — any script can read it'), t('لأ', 'No'), t('بسيط بس الأخطر لو فيه XSS', 'Simple but most dangerous under XSS')],
        [t('Memory (variable)', 'Memory (variable)'), t('أصعب، بس بيضيع مع الـ refresh', 'Harder, but lost on page reload'), t('لأ', 'No'), t('مناسب للـ access token', 'Good for the access token')],
        [t('HttpOnly Secure cookie', 'HttpOnly Secure cookie'), t('لأ — JS مش شايفه', 'No — invisible to JS'), t('أيوه، محتاج SameSite + CSRF token', 'Yes, needs SameSite + CSRF token'), t('الأفضل للـ refresh token', 'Best for the refresh token')],
      ),
      best(
        "التركيبة الموصى بيها للـ SPA: access token في **memory**، refresh token في **HttpOnly, Secure, SameSite=Strict cookie** على path `/auth/refresh` بس. عند فتح الصفحة بتنادي `/auth/refresh` تجيب access token جديد.",
        "Recommended SPA combination: access token in **memory**, refresh token in an **HttpOnly, Secure, SameSite=Strict cookie** scoped to path `/auth/refresh`. On page load you call `/auth/refresh` to obtain a fresh access token.",
      ),
      info(
        "بديل أبسط ومحترم جداً: **BFF / session cookie** — السيرفر (Laravel Sanctum SPA mode أو Next.js) يمسك الـ session والمتصفح معاه cookie بس، ومفيش JWT في الـ JS خالص. ده اللي هنستخدمه في [[api-design-react-laravel]].",
        "A simpler, very solid alternative: a **BFF / session cookie** — the server (Laravel Sanctum SPA mode or Next.js) holds the session and the browser has only a cookie, with no JWT in JS at all. We use that in [[api-design-react-laravel]].",
      ),
    ]),
    sec('flow', t('الـ flow كامل', 'The complete flow'), [
      diagram(`
        sequenceDiagram
          participant SPA
          participant API
          SPA->>API: POST /auth/login email+password
          API-->>SPA: 200 accessToken in body + Set-Cookie refresh HttpOnly
          SPA->>API: GET /orders Bearer access
          API-->>SPA: 200
          Note over SPA: 15 min later the access token expires
          SPA->>API: GET /orders Bearer expired
          API-->>SPA: 401 token_expired
          SPA->>API: POST /auth/refresh cookie sent automatically
          API-->>SPA: 200 new accessToken + rotated refresh cookie
          SPA->>API: replay GET /orders Bearer new
          API-->>SPA: 200
      `, t('Login → استخدام → انتهاء → refresh → إعادة الـ request.', 'Login → use → expiry → refresh → replay.')),
      h('مشكلة الـ thundering refresh', 'The thundering-refresh problem'),
      p(
        "الـ dashboard بيفتح ويعمل 6 requests في نفس اللحظة، والتوكن منتهي. الستة هيرجعوا 401، ولو كل واحد عمل refresh لوحده هيبقى عندك 6 refresh calls — ومع **refresh token rotation** أول واحد هيبطل التوكن، والخمسة التانيين هيفشلوا، والسيرفر ممكن يعتبره **token reuse attack** ويعمل logout للمستخدم. الحل: **single-flight** — promise واحدة للـ refresh والكل يستناها.",
        "A dashboard opens and fires six requests at once with an expired token. All six get 401, and if each refreshes on its own you get six refresh calls — and with **refresh token rotation** the first invalidates the token, the other five fail, and the server may treat it as a **token reuse attack** and log the user out. The fix is **single-flight**: one shared refresh promise everyone awaits.",
      ),
    ]),
    sec('axios', t('Axios interceptors', 'Axios interceptors'), [
      code('typescript', `
        import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

        let accessToken: string | null = null;                  // memory only
        export const setAccessToken = (t: string | null) => { accessToken = t; };

        export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, withCredentials: true });

        api.interceptors.request.use((config) => {
          if (accessToken) config.headers.Authorization = 'Bearer ' + accessToken;
          config.headers['X-Request-Id'] = crypto.randomUUID();
          return config;
        });

        let refreshing: Promise<string> | null = null;
        function refreshOnce(): Promise<string> {
          refreshing ??= axios
            .post(import.meta.env.VITE_API_URL + '/auth/refresh', null, { withCredentials: true })
            .then((r) => { setAccessToken(r.data.accessToken); return r.data.accessToken as string; })
            .finally(() => { refreshing = null; });
          return refreshing;
        }

        api.interceptors.response.use(undefined, async (error: AxiosError) => {
          const original = error.config as InternalAxiosRequestConfig & { _retried?: boolean };
          const isAuthCall = original?.url?.startsWith('/auth/');
          if (error.response?.status !== 401 || original._retried || isAuthCall) throw error;

          original._retried = true;
          try {
            const token = await refreshOnce();
            original.headers.Authorization = 'Bearer ' + token;
            return api(original);                               // replay
          } catch (refreshError) {
            setAccessToken(null);
            window.dispatchEvent(new Event('auth:logout'));     // app redirects to /login
            throw refreshError;
          }
        });
      `, {
        title: t('src/api/client.ts', 'src/api/client.ts'),
        notes: [
          ['3', 'الـ access token في variable — مش في localStorage.', 'The access token lives in a variable — not in localStorage.'],
          ['16-19', '`??=` بيضمن إن فيه refresh واحد بس شغال، والكل بياخد نفس الـ promise.', '`??=` guarantees only one refresh is in flight and everyone shares the same promise.'],
          ['16', 'بنستخدم `axios` الـ raw مش `api` عشان الـ refresh نفسه ميعديش على الـ interceptor ويعمل loop.', 'We use raw `axios`, not `api`, so the refresh call itself does not pass through the interceptor and loop.'],
          ['26', '`_retried` بيمنع infinite loop لو الـ token الجديد كمان اترفض.', '`_retried` prevents an infinite loop if the new token is also rejected.'],
          ['36', 'event بدل import للـ router — الـ API layer مايعرفش حاجة عن الـ UI.', 'An event instead of importing the router — the API layer knows nothing about the UI.'],
        ],
      }),
    ]),
    sec('angular', t('Angular functional interceptor', 'Angular functional interceptor'), [
      code('typescript', `
        // auth.interceptor.ts
        export const authInterceptor: HttpInterceptorFn = (req, next) => {
          const auth = inject(AuthService);
          if (req.url.includes('/auth/')) return next(req.clone({ withCredentials: true }));

          const withToken = (token: string | null) =>
            token ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : req;

          return next(withToken(auth.accessToken())).pipe(
            catchError((err: HttpErrorResponse) => {
              if (err.status !== 401) return throwError(() => err);
              return auth.refresh().pipe(                       // shared, see below
                switchMap((token) => next(withToken(token))),
                catchError((e) => { auth.logout(); return throwError(() => e); }),
              );
            }),
          );
        };

        // auth.service.ts
        @Injectable({ providedIn: 'root' })
        export class AuthService {
          private http = inject(HttpClient);
          accessToken = signal<string | null>(null);
          private refresh$?: Observable<string>;

          refresh(): Observable<string> {
            this.refresh$ ??= this.http
              .post<{ accessToken: string }>(environment.apiUrl + '/auth/refresh', null, { withCredentials: true })
              .pipe(
                map((r) => r.accessToken),
                tap((t) => this.accessToken.set(t)),
                finalize(() => (this.refresh$ = undefined)),
                shareReplay(1),
              );
            return this.refresh$;
          }
          logout() { this.accessToken.set(null); inject(Router).navigateByUrl('/login'); }
        }
      `, {
        notes: [
          ['3', 'الـ functional interceptors بتقدر تستخدم `inject()` مباشرة.', 'Functional interceptors can call `inject()` directly.'],
          ['7', 'الـ `HttpRequest` immutable — لازم `clone()`.', '`HttpRequest` is immutable — you must `clone()`.'],
          ['29-35', '`shareReplay(1)` هو الـ single-flight في RxJS: كل الـ subscribers بيشاركوا نفس الـ request.', '`shareReplay(1)` is single-flight in RxJS: all subscribers share one request.'],
        ],
      }),
      mistake(
        "`inject(Router)` جوه method عادية زي `logout()` هيرمي error لأنه برة injection context. الصح: `private router = inject(Router)` كـ field. سبناها في المثال عشان تاخد بالك منها في التمرين.",
        "`inject(Router)` inside a regular method like `logout()` throws because it is outside an injection context. Correct: `private router = inject(Router)` as a field. It is left in the example so you catch it in the exercise.",
      ),
    ]),
    sec('csrf-logout', t('CSRF و logout', 'CSRF and logout'), [
      p(
        "لو الـ auth بيعتمد على cookie، المتصفح بيبعتها أوتوماتيك حتى لو الـ request جاي من موقع تاني — ده الـ **CSRF**. الحماية: `SameSite=Lax/Strict` + **CSRF token** في header (double-submit cookie). Angular بيعمل ده لوحده: بيقرا cookie `XSRF-TOKEN` ويحطها في `X-XSRF-TOKEN` على الـ requests اللي بتغير state. Axios كمان بيعمل نفس الحكاية لو `withXSRFToken` متفعل.",
        "If auth relies on a cookie, the browser sends it automatically even when the request originates from another site — that is **CSRF**. Protection: `SameSite=Lax/Strict` + a **CSRF token** in a header (double-submit cookie). Angular does this out of the box: it reads the `XSRF-TOKEN` cookie and sends `X-XSRF-TOKEN` on state-changing requests. Axios does the same with `withXSRFToken` enabled.",
      ),
      ol(
        ["Logout = `POST /auth/logout` عشان السيرفر يبطل الـ refresh token ويمسح الـ cookie.", "Logout = `POST /auth/logout` so the server revokes the refresh token and clears the cookie."],
        ["امسح الـ access token من الـ memory وامسح الـ query cache (TanStack `queryClient.clear()`).", "Clear the access token from memory and the query cache (TanStack `queryClient.clear()`)."],
        ["ابعت logout للتابات التانية بـ `BroadcastChannel('auth')`.", "Broadcast logout to other tabs via `BroadcastChannel('auth')`."],
      ),
      warn(
        "الـ JWT نفسه مش encrypted — أي حد يقدر يعمل decode للـ payload. متحطش فيه داتا حساسة، ومتعتمدش على الـ claims في الـ frontend للـ authorization الحقيقي؛ السيرفر هو اللي بيقرر.",
        "A JWT is not encrypted — anyone can decode the payload. Do not put sensitive data in it, and never rely on frontend claims for real authorization; the server decides.",
      ),
      tip(
        "الـ route guards في الـ frontend (Angular `canActivate`، React protected route) لـ UX بس. الحماية الحقيقية في الـ API — شوف [[security]].",
        "Frontend route guards (Angular `canActivate`, a React protected route) are UX only. Real protection lives in the API — see [[security]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه بنعمل single-flight للـ refresh؟', 'Why make the refresh single-flight?'),
      options: [
        t('عشان نوفر bandwidth بس', 'Only to save bandwidth'),
        t('عشان مع rotation الـ refresh الموازي بيبطل بعضه وممكن يتعامل كـ reuse attack', 'With rotation, parallel refreshes invalidate each other and may look like a reuse attack'),
        t('عشان الـ CORS', 'Because of CORS'),
        t('عشان الـ JWT بيتشفر', 'Because the JWT gets encrypted'),
      ],
      answer: 1,
      explanation: t('أول refresh بيلغي الـ refresh token القديم، فالباقيين هيبعتوا توكن ملغي.', 'The first refresh revokes the old refresh token, so the rest send a revoked token.'),
      difficulty: 'advanced',
    },
    {
      q: t('أأمن مكان للـ refresh token في SPA؟', 'Safest place for a refresh token in an SPA?'),
      options: ['localStorage', 'sessionStorage', t('HttpOnly Secure SameSite cookie', 'HttpOnly Secure SameSite cookie'), t('في الـ URL', 'In the URL')],
      answer: 2,
      explanation: t('JavaScript مش شايف الـ HttpOnly cookie، فالـ XSS مايقدرش يسرقه.', 'JavaScript cannot see an HttpOnly cookie, so XSS cannot steal it.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنستخدم `_retried` flag؟', 'Why use a `_retried` flag?'),
      options: [t('للـ logging', 'For logging'), t('عشان نمنع infinite loop لو الـ retry رجع 401 تاني', 'To prevent an infinite loop if the retry returns 401 again'), t('عشان الـ cache', 'For caching'), t('عشان TypeScript', 'For TypeScript')],
      answer: 1,
      explanation: t('من غيره كل 401 هيعمل refresh ثم retry ثم 401 ثم refresh...', 'Without it every 401 triggers refresh, retry, 401, refresh...'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صلّح الـ AuthService', 'Fix the AuthService'),
      difficulty: 'intermediate',
      requirements: [
        t('صلح مشكلة `inject(Router)` جوه `logout()`', 'Fix the `inject(Router)` inside `logout()` problem'),
        t('خلي `logout()` تنادي `POST /auth/logout` وتبعت الحدث للتابات التانية', 'Make `logout()` call `POST /auth/logout` and notify other tabs'),
        t('اسمع للحدث ده في التابات التانية', 'Listen for that event in other tabs'),
      ],
      hints: [t('`BroadcastChannel` بيبعت messages بين تابات نفس الـ origin.', '`BroadcastChannel` sends messages between tabs of the same origin.')],
      solution: {
        lang: 'typescript',
        code: `@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private channel = new BroadcastChannel('auth');
  accessToken = signal<string | null>(null);

  constructor() {
    this.channel.onmessage = (e) => { if (e.data === 'logout') this.clearLocal(); };
  }

  logout() {
    this.http.post(environment.apiUrl + '/auth/logout', null, { withCredentials: true })
      .pipe(finalize(() => { this.clearLocal(); this.channel.postMessage('logout'); }))
      .subscribe({ error: () => {} });
  }

  private clearLocal() {
    this.accessToken.set(null);
    this.router.navigateByUrl('/login');
  }
}`,
      },
      explanation: t('الـ `inject` بقى في field initializer (injection context)، و `finalize` بيضمن التنظيف حتى لو الـ request فشل.', '`inject` now runs in a field initializer (an injection context), and `finalize` guarantees cleanup even if the request fails.'),
    },
  ],
  interview: [
    {
      q: t('اشرح refresh token flow كامل من ناحية الـ frontend.', 'Explain the full refresh-token flow from the frontend side.'),
      a: t(
        "Login بيرجع access token قصير في الـ body و refresh token في HttpOnly cookie. الـ request interceptor بيضيف `Bearer`. لما يرجع 401، الـ response interceptor بيعمل refresh واحد مشترك (single-flight)، يحدث الـ token في الـ memory، ويعيد الـ requests اللي فشلت. لو الـ refresh فشل: امسح الحالة واعمل redirect للـ login. مع rotation السيرفر بيدي refresh جديد كل مرة ويكشف إعادة الاستخدام.",
        "Login returns a short access token in the body and a refresh token in an HttpOnly cookie. A request interceptor adds `Bearer`. On 401 a response interceptor performs one shared (single-flight) refresh, updates the in-memory token and replays the failed requests. If the refresh fails, clear state and redirect to login. With rotation the server issues a new refresh token each time and detects reuse.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي تحافظ على الـ session بعد reload لو الـ access token في الـ memory؟', 'How do you keep the session after a reload if the access token is in memory?')],
    },
    {
      q: t('localStorage ولا cookies للـ JWT؟', 'localStorage or cookies for JWTs?'),
      a: t(
        "localStorage مكشوف لأي XSS. الـ HttpOnly cookie محمي من XSS بس محتاج حماية CSRF (SameSite + token). الأفضل: access في الـ memory و refresh في HttpOnly cookie، أو session cookie مع BFF. وفي كل الحالات الـ XSS نفسه لازم يتمنع بـ CSP وescaping لأنه يقدر يبعت requests باسم المستخدم حتى لو مايقدرش يقرا التوكن.",
        "localStorage is exposed to any XSS. An HttpOnly cookie is safe from XSS theft but needs CSRF protection (SameSite + token). Best: access token in memory and refresh token in an HttpOnly cookie, or a session cookie with a BFF. Either way XSS itself must be prevented with CSP and escaping, because it can still send requests as the user even without reading the token.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['api-design-fetch-axios-httpclient', 'api-design-react-tanstack-query', 'api-design-angular-express-nestjs', 'backend-basics-auth', 'security', 'angular'],
  realWorld: [
    t('Auth0 و Okta SDKs بيخزنوا الـ tokens في الـ memory افتراضياً وبيعملوا silent refresh.', 'The Auth0 and Okta SDKs keep tokens in memory by default and perform silent refresh.'),
    t('Laravel Sanctum في SPA mode بيستخدم session cookie + XSRF-TOKEN بدل JWT خالص.', 'Laravel Sanctum in SPA mode uses a session cookie + XSRF-TOKEN instead of JWTs entirely.'),
  ],
};
export default lesson;
