import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-fetch-axios-httpclient',
  title: t('الـ Frontend بيكلم الـ API: fetch و Axios و HttpClient', 'Calling APIs from the Frontend: fetch, Axios and HttpClient'),
  summary: t(
    'إزاي تبني API client محترم في الـ frontend: الفروق الحقيقية بين fetch و Axios و Angular HttpClient، الـ timeouts والـ cancellation، تحويل الأخطاء لـ typed errors، والـ env variables للـ base URL.',
    'How to build a solid frontend API client: the real differences between fetch, Axios and Angular HttpClient, timeouts and cancellation, turning failures into typed errors, and env variables for the base URL.',
  ),
  difficulty: 'beginner',
  minutes: 20,
  group: t('ربط الـ Frontend بالـ Backend', 'Frontend Integration'),
  prerequisites: ['api-design-rest-fundamentals'],
  objectives: [
    t('تعرف إن `fetch` مش بيرمي error على 4xx/5xx وتتعامل مع ده', 'Know that `fetch` does not reject on 4xx/5xx and handle it'),
    t('تكتب API client صغير فوق fetch فيه timeout و typed errors', 'Write a small fetch-based API client with timeouts and typed errors'),
    t('تستخدم Axios instance و Angular HttpClient بنفس المبادئ', 'Apply the same principles with an Axios instance and Angular HttpClient'),
    t('تدير الـ base URL والـ config بـ env variables بأمان', 'Manage base URL and config with env variables safely'),
  ],
  sections: [
    sec('lifecycle', t('رحلة الـ request من الزرار للـ DB ورجوع', 'The request journey: button to DB and back'), [
      p(
        "قبل ما نكتب كود، خلينا نشوف الصورة كاملة. المستخدم بيدوس \"اطلب\"، الـ component بينادي API client، اللي بيبني الـ request (URL، headers، token، body)، المتصفح بيعمل CORS check لو الـ origin مختلف، والسيرفر بيعدي الـ request على middleware ثم controller ثم service ثم DB، والرد بيرجع بنفس الطريق. كل خطوة ممكن تفشل، وشغلتك في الـ frontend إنك تحول كل فشل لحاجة الـ UI يفهمها.",
        "Before writing code, look at the whole picture. The user clicks \"Order\", the component calls an API client that builds the request (URL, headers, token, body), the browser runs a CORS check if the origin differs, the server passes the request through middleware, controller, service and DB, and the response travels back the same way. Every step can fail, and your job on the frontend is to turn every failure into something the UI understands.",
      ),
      diagram(`
        sequenceDiagram
          participant U as User
          participant C as Component
          participant A as API client
          participant B as Browser
          participant S as Server
          U->>C: click Order
          C->>A: createOrder(dto)
          A->>B: fetch POST /v1/orders + Bearer token
          B->>S: preflight OPTIONS if cross-origin
          S-->>B: 204 + CORS headers
          B->>S: POST /v1/orders
          S-->>B: 201 JSON or 4xx/5xx problem+json
          B-->>A: Response
          A-->>C: Order or ApiError
          C-->>U: success toast or error message
      `, t('الـ REST lifecycle من ناحية الـ frontend.', 'The REST lifecycle from the frontend side.')),
    ]),
    sec('fetch', t('fetch: الأساس اللي في كل متصفح', 'fetch: the built-in baseline'), [
      p(
        "`fetch` موجود في كل المتصفحات وفي Node 18+. أهم حاجة لازم تحفظها: **الـ Promise بتاعه بيعمل reject بس لو الشبكة وقعت** (DNS، CORS، offline، abort). أما 404 أو 500 فبيرجعوا `Response` عادي و `res.ok === false`. لو نسيت تتشيك، هتعمل `res.json()` على صفحة خطأ وتعرض داتا غلط.",
        "`fetch` ships in every browser and in Node 18+. The key fact: **its Promise rejects only on network failure** (DNS, CORS, offline, abort). A 404 or 500 resolves to a normal `Response` with `res.ok === false`. Forget to check and you will call `res.json()` on an error body and render wrong data.",
      ),
      code('typescript', `
        // src/api/http.ts
        export class ApiError extends Error {
          constructor(
            public status: number,
            public problem: { type?: string; title?: string; detail?: string; errors?: Record<string, string[]> },
          ) {
            super(problem.detail ?? problem.title ?? 'HTTP ' + status);
          }
        }

        const BASE_URL = import.meta.env.VITE_API_URL; // e.g. https://api.shop.example/v1

        export async function http<T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
          const { timeoutMs = 10_000, ...rest } = init;
          const signal = init.signal
            ? AbortSignal.any([init.signal, AbortSignal.timeout(timeoutMs)])
            : AbortSignal.timeout(timeoutMs);

          const res = await fetch(BASE_URL + path, {
            ...rest,
            signal,
            credentials: 'include',
            headers: { Accept: 'application/json', ...(rest.body ? { 'Content-Type': 'application/json' } : {}), ...rest.headers },
          });

          if (res.status === 204) return undefined as T;
          const isJson = res.headers.get('content-type')?.includes('json');
          const body = isJson ? await res.json() : await res.text();
          if (!res.ok) throw new ApiError(res.status, typeof body === 'string' ? { detail: body } : body);
          return body as T;
        }

        // usage
        export const ordersApi = {
          list: (page = 1) => http<{ data: Order[]; meta: { total: number } }>('/orders?page=' + page),
          create: (dto: CreateOrderDto) => http<Order>('/orders', { method: 'POST', body: JSON.stringify(dto) }),
        };
      `, {
        title: t('API client صغير فوق fetch', 'A small fetch-based API client'),
        notes: [
          ['2-9', 'error class واحدة فيها الـ status والـ Problem Details — الـ UI يقدر يعرض أخطاء الحقول من `errors`.', 'One error class carrying status and Problem Details — the UI can show field errors from `errors`.'],
          ['16-18', '`AbortSignal.timeout` و `AbortSignal.any` بيجمعوا الـ timeout مع cancel من الـ component.', '`AbortSignal.timeout` and `AbortSignal.any` combine a timeout with component-driven cancellation.'],
          ['22', '`credentials: \'include\'` لازم لو الـ auth بالـ cookies والـ API على domain تاني.', '`credentials: \'include\'` is required for cookie auth when the API is on another origin.'],
          ['26', '204 No Content ملوش body — `res.json()` هيرمي error لو ناديته.', '204 No Content has no body — calling `res.json()` would throw.'],
          ['29', 'هنا بنحول الـ 4xx/5xx لـ exception بنفسنا.', 'This is where we turn 4xx/5xx into an exception ourselves.'],
        ],
      }),
      version(
        "`AbortSignal.timeout()` و `AbortSignal.any()` مدعومين في كل المتصفحات الحديثة (any من 2024) وفي Node 20+.",
        "`AbortSignal.timeout()` and `AbortSignal.any()` are supported in all modern browsers (any since 2024) and Node 20+.",
      ),
    ]),
    sec('axios', t('Axios: instance واحدة مظبوطة', 'Axios: one well-configured instance'), [
      p(
        "Axios library مشهورة بتلف `XMLHttpRequest` في المتصفح و `http` في Node. بتعمل حاجات fetch مش بيعملها لوحده: بترمي error على أي status برة 2xx، بتعمل JSON parse و stringify أوتوماتيك، فيها `timeout` مباشر، interceptors، و upload progress. القاعدة: **متستخدمش `axios.get` الـ global** — اعمل instance واحدة بالـ config بتاعك.",
        "Axios is a popular library wrapping `XMLHttpRequest` in the browser and `http` in Node. It does things fetch does not do alone: rejects on any non-2xx status, auto-parses and stringifies JSON, has a direct `timeout`, interceptors and upload progress. Rule: **do not use the global `axios.get`** — create one instance with your config.",
      ),
      code('typescript', `
        import axios, { AxiosError } from 'axios';

        export const api = axios.create({
          baseURL: import.meta.env.VITE_API_URL,
          timeout: 10_000,
          withCredentials: true,
          headers: { Accept: 'application/json' },
        });

        export async function getOrder(id: string, signal?: AbortSignal) {
          const { data } = await api.get<Order>('/orders/' + encodeURIComponent(id), { signal });
          return data;
        }

        try {
          await getOrder('o_1');
        } catch (e) {
          if (axios.isCancel(e)) return;                      // component unmounted
          const err = e as AxiosError<{ detail?: string }>;
          if (err.response) console.log(err.response.status, err.response.data.detail); // server answered 4xx/5xx
          else if (err.code === 'ECONNABORTED') console.log('timeout');
          else console.log('network error / CORS');
        }
      `, {
        notes: [
          ['3-8', 'instance واحدة للتطبيق: الـ baseURL والـ timeout والـ credentials في مكان واحد.', 'One instance per app: baseURL, timeout and credentials in one place.'],
          ['11', '`encodeURIComponent` عشان id فيه `/` أو `?` ميكسرش الـ URL.', '`encodeURIComponent` so an id containing `/` or `?` does not break the URL.'],
          ['20-22', 'تلات أنواع فشل مختلفة: السيرفر رد بخطأ، timeout، أو مفيش رد خالص.', 'Three distinct failure kinds: server replied with an error, timeout, or no reply at all.'],
        ],
      }),
    ]),
    sec('httpclient', t('Angular HttpClient', 'Angular HttpClient'), [
      p(
        "في [[angular]]، `HttpClient` بيرجع **Observable** مش Promise: الـ request مش بيتبعت غير لما حد يعمل subscribe، وتقدر تلغيه بـ unsubscribe، وتركب عليه RxJS operators زي `retry` و `catchError`. وبيرمي `HttpErrorResponse` على أي status برة 2xx زي Axios.",
        "In [[angular]], `HttpClient` returns an **Observable**, not a Promise: the request is not sent until something subscribes, it is cancelled by unsubscribing, and you can compose RxJS operators such as `retry` and `catchError`. Like Axios it emits `HttpErrorResponse` for any non-2xx status.",
      ),
      code('typescript', `
        // app.config.ts
        export const appConfig: ApplicationConfig = {
          providers: [provideHttpClient(withFetch(), withInterceptors([authInterceptor]))],
        };

        // orders.service.ts
        @Injectable({ providedIn: 'root' })
        export class OrdersService {
          private http = inject(HttpClient);
          private base = environment.apiUrl + '/orders';

          list(page: number) {
            const params = new HttpParams().set('page', page).set('sort', '-createdAt');
            return this.http.get<Page<Order>>(this.base, { params }).pipe(
              timeout(10_000),
              retry({ count: 2, delay: 500, resetOnSuccess: true }),
            );
          }
          create(dto: CreateOrderDto) {
            return this.http.post<Order>(this.base, dto);
          }
        }
      `, {
        notes: [
          ['3', '`withFetch()` بيستخدم fetch تحت (مهم للـ SSR)، و `withInterceptors` للـ functional interceptors.', '`withFetch()` uses fetch underneath (important for SSR) and `withInterceptors` registers functional interceptors.'],
          ['10', '`environment.apiUrl` بيتبدل وقت الـ build بـ `fileReplacements`.', '`environment.apiUrl` is swapped at build time via `fileReplacements`.'],
          ['16', 'retry على GET بس — POST مش idempotent وممكن يعمل order مرتين.', 'Retry GETs only — POST is not idempotent and could create the order twice.'],
        ],
      }),
      version(
        "من Angular 15+ الـ `provideHttpClient()` هو الطريقة المعتمدة؛ `HttpClientModule` بقى deprecated في Angular 18.",
        "Since Angular 15+ `provideHttpClient()` is the recommended setup; `HttpClientModule` was deprecated in Angular 18.",
      ),
    ]),
    sec('compare', t('مقارنة', 'Comparison'), [
      table(
        ['', 'fetch', 'Axios', 'Angular HttpClient'],
        [t('بيرمي على 4xx/5xx', 'Rejects on 4xx/5xx'), t('لأ', 'No'), t('أيوه', 'Yes'), t('أيوه', 'Yes')],
        ['JSON', t('يدوي `res.json()`', 'Manual `res.json()`'), t('أوتوماتيك', 'Automatic'), t('أوتوماتيك', 'Automatic')],
        ['Timeout', '`AbortSignal.timeout`', t('`timeout` option', '`timeout` option'), t('RxJS `timeout()`', 'RxJS `timeout()`')],
        ['Cancel', '`AbortController`', '`signal`', 'unsubscribe'],
        ['Interceptors', t('wrapper بإيدك', 'Hand-written wrapper'), t('موجودة', 'Built in'), t('موجودة + DI', 'Built in + DI')],
        ['Upload progress', t('مش متاح للـ upload', 'Not for uploads'), t('`onUploadProgress`', '`onUploadProgress`'), t('`reportProgress`', '`reportProgress`')],
        [t('الحجم', 'Size'), '0 KB', t('~13 KB gzip', '~13 KB gzip'), t('جزء من Angular', 'Part of Angular')],
      ),
      tip(
        "في React/Next.js، fetch + wrapper صغير + [[api-design-react-tanstack-query]] كفاية جداً. Axios مفيد لو محتاج upload progress أو عندك كود قديم عليه.",
        "In React/Next.js, fetch + a small wrapper + [[api-design-react-tanstack-query]] is plenty. Axios helps when you need upload progress or have legacy code on it.",
      ),
    ]),
    sec('env', t('الـ env variables في الـ frontend', 'Env variables on the frontend'), [
      p(
        "الـ base URL بيختلف بين local و staging و production، فبنحطه في env variable. بس خلي بالك: **أي env variable في الـ frontend بتتحط جوه الـ JavaScript bundle وأي حد يقدر يقراها**. عشان كده الـ bundlers بيطلبوا prefix عشان متسربش secret بالغلط.",
        "The base URL differs between local, staging and production, so it lives in an env variable. But remember: **every frontend env variable is inlined into the JavaScript bundle and anyone can read it**. That is why bundlers require a prefix so you do not leak a secret by accident.",
      ),
      table(
        [t('الأداة', 'Tool'), t('الـ prefix / المكان', 'Prefix / location'), t('القراءة', 'Access')],
        ['Vite (React/Vue)', '`VITE_`', '`import.meta.env.VITE_API_URL`'],
        ['Next.js', t('`NEXT_PUBLIC_` للمتصفح؛ من غيره server بس', '`NEXT_PUBLIC_` for the browser; otherwise server-only'), '`process.env.NEXT_PUBLIC_API_URL`'],
        ['Angular', '`src/environments/environment*.ts`', '`environment.apiUrl`'],
      ),
      warn(
        "عمرك ما تحط API secret (Stripe secret key، DB password، OpenAI key) في env variable بتاعة frontend. لو محتاجها، اعمل endpoint في الـ backend أو Next.js Route Handler يستخدمها على السيرفر.",
        "Never put an API secret (Stripe secret key, DB password, OpenAI key) in a frontend env variable. If you need it, create a backend endpoint or a Next.js Route Handler that uses it server-side.",
      ),
      best(
        "خلي كل الـ API calls في طبقة واحدة (`src/api/*`). الـ components عمرها ما تنادي `fetch` مباشرة — ده بيخلي التغيير (auth، base URL، error format) في مكان واحد.",
        "Keep all API calls in one layer (`src/api/*`). Components never call `fetch` directly — so changes (auth, base URL, error format) happen in one place.",
      ),
      mistake(
        "`if (res.status == 200)` كشرط للنجاح. 201 و 204 كمان نجاح. استخدم `res.ok` (200–299).",
        "Using `if (res.status == 200)` as the success check. 201 and 204 are successes too. Use `res.ok` (200–299).",
      ),
      info(
        "الـ interceptors و refresh token flow هنشرحهم بالتفصيل في [[api-design-interceptors-auth-flow]].",
        "Interceptors and the refresh-token flow are covered in detail in [[api-design-interceptors-auth-flow]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`fetch` رجع 500. إيه اللي هيحصل للـ Promise؟', '`fetch` got a 500. What happens to the Promise?'),
      options: [t('reject بـ TypeError', 'Rejects with TypeError'), t('resolve بـ Response و `ok = false`', 'Resolves with a Response and `ok = false`'), t('resolve بـ `null`', 'Resolves with `null`'), t('بيعمل retry أوتوماتيك', 'Retries automatically')],
      answer: 1,
      explanation: t('fetch بيرفض بس على فشل الشبكة؛ الـ HTTP errors لازم تتشيك عليها بـ `res.ok`.', 'fetch only rejects on network failure; HTTP errors must be checked via `res.ok`.'),
      difficulty: 'beginner',
    },
    {
      q: t('امتى Angular HttpClient بيبعت الـ request فعلاً؟', 'When does Angular HttpClient actually send the request?'),
      options: [t('لحظة نداء `get()`', 'When `get()` is called'), t('لما حد يعمل subscribe', 'When something subscribes'), t('بعد `ngOnInit`', 'After `ngOnInit`'), t('لما الـ change detection يشتغل', 'When change detection runs')],
      answer: 1,
      explanation: t('الـ Observable بتاعه cold: كل subscribe = request جديد.', 'Its Observable is cold: each subscribe triggers a new request.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`VITE_STRIPE_SECRET` في `.env` — إيه المشكلة؟', '`VITE_STRIPE_SECRET` in `.env` — what is the problem?'),
      options: [t('مفيش', 'None'), t('هيتحط في الـ bundle وأي حد يشوفه', 'It is inlined into the bundle and visible to anyone'), t('Vite مش هيقراه', 'Vite will not read it'), t('لازم يبقى `NEXT_PUBLIC_`', 'It must be `NEXT_PUBLIC_`')],
      answer: 1,
      explanation: t('أي variable بالـ prefix بيتحط في كود المتصفح.', 'Any prefixed variable ends up in browser code.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه مبنعملش retry أوتوماتيك على POST؟', 'Why not auto-retry POST requests?'),
      options: [t('عشان أبطأ', 'It is slower'), t('عشان مش idempotent وممكن يكرر العملية', 'It is not idempotent and may duplicate the operation'), t('عشان CORS بيمنع', 'CORS forbids it'), t('عشان الـ body بيتمسح', 'The body is erased')],
      answer: 1,
      explanation: t('لو السيرفر نفذ وبعدين الرد ضاع، الـ retry هيعمل order تاني — إلا لو بتستخدم Idempotency-Key.', 'If the server executed and the reply was lost, a retry creates a second order — unless you use an Idempotency-Key.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('حوّل الأخطاء لرسايل للمستخدم', 'Map errors to user messages'),
      difficulty: 'beginner',
      requirements: [
        t('اكتب function `toUserMessage(e: unknown): string` بتستخدم الـ `ApiError` اللي فوق', 'Write `toUserMessage(e: unknown): string` using the `ApiError` above'),
        t('فرّق بين: timeout، offline/network، 401، 403، 404، 422، 429، 5xx', 'Distinguish: timeout, offline/network, 401, 403, 404, 422, 429, 5xx'),
      ],
      hints: [t('الـ timeout بيرمي `DOMException` اسمها `TimeoutError`؛ الـ abort اسمها `AbortError`.', 'A timeout throws a `DOMException` named `TimeoutError`; abort is named `AbortError`.')],
      solution: {
        lang: 'typescript',
        code: `export function toUserMessage(e: unknown): string {
  if (e instanceof DOMException && e.name === 'TimeoutError') return 'The server is taking too long. Try again.';
  if (e instanceof DOMException && e.name === 'AbortError') return '';
  if (e instanceof TypeError) return navigator.onLine ? 'Could not reach the server.' : 'You are offline.';
  if (e instanceof ApiError) {
    if (e.status === 401) return 'Please sign in again.';
    if (e.status === 403) return 'You do not have permission to do this.';
    if (e.status === 404) return 'Not found.';
    if (e.status === 422) return e.problem.detail ?? 'Please fix the highlighted fields.';
    if (e.status === 429) return 'Too many attempts. Wait a moment.';
    if (e.status >= 500) return 'Something went wrong on our side.';
  }
  return 'Unexpected error.';
}`,
      },
      explanation: t('الـ fetch بيرمي `TypeError` على فشل الشبكة و CORS، و `DOMException` على الـ abort/timeout، والباقي بيعدي من الـ `ApiError` بتاعنا.', 'fetch throws `TypeError` for network and CORS failures and `DOMException` for abort/timeout; everything else goes through our `ApiError`.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين fetch و Axios؟ تختار مين؟', 'What is the difference between fetch and Axios, and which do you pick?'),
      a: t(
        "fetch built-in، Promise-based، مبيرميش على HTTP errors، والـ JSON والـ timeout يدوي. Axios بيرمي على non-2xx، JSON أوتوماتيك، timeout، interceptors، upload progress. في مشروع جديد بستخدم fetch + wrapper صغير (أو generated client من OpenAPI) + TanStack Query؛ Axios لو محتاج upload progress أو interceptors جاهزة.",
        "fetch is built in and Promise-based, does not reject on HTTP errors, and JSON and timeouts are manual. Axios rejects on non-2xx, auto-handles JSON, has timeouts, interceptors and upload progress. For new projects I use fetch + a small wrapper (or an OpenAPI-generated client) + TanStack Query; Axios when I need upload progress or ready-made interceptors.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الـ request شغال في Postman وبيفشل في المتصفح بـ TypeError: Failed to fetch. ليه؟', 'A request works in Postman but fails in the browser with TypeError: Failed to fetch. Why?'),
      a: t(
        "غالباً CORS: Postman مش متصفح فمبيطبقش الـ same-origin policy. أشوف الـ Network tab: هل فيه preflight `OPTIONS` فشل؟ هل السيرفر بيرجع `Access-Control-Allow-Origin` بالـ origin الصح؟ ولو `credentials: include` لازم `Access-Control-Allow-Credentials: true` ومينفعش `*`. احتمالات تانية: mixed content (HTTPS بينادي HTTP) أو شهادة SSL غلط.",
        "Most likely CORS: Postman is not a browser and does not enforce the same-origin policy. Check the Network tab: did a preflight `OPTIONS` fail? Does the server return `Access-Control-Allow-Origin` with the right origin? With `credentials: include` it needs `Access-Control-Allow-Credentials: true` and cannot use `*`. Other causes: mixed content (HTTPS calling HTTP) or a bad TLS certificate.",
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['api-design-rest-fundamentals', 'api-design-interceptors-auth-flow', 'api-design-react-tanstack-query', 'api-design-versioning-contracts', 'browser', 'angular', 'http'],
  realWorld: [
    t('أغلب تطبيقات Angular الكبيرة بتحط service لكل resource فوق HttpClient واحد عليه interceptors.', 'Most large Angular apps put one service per resource on top of a single HttpClient with interceptors.'),
    t('فرق React كتير بتولد الـ client من OpenAPI (orval أو openapi-fetch) بدل ما تكتب wrappers بإيدها.', 'Many React teams generate the client from OpenAPI (orval or openapi-fetch) instead of hand-writing wrappers.'),
  ],
};
export default lesson;
