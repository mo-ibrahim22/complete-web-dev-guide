import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-react-laravel',
  title: t('مشروع كامل: React SPA مع Laravel API', 'End-to-End: React SPA with a Laravel API'),
  summary: t(
    'نربط React (Vite) بـ Laravel 12: Sanctum SPA authentication بالـ cookies و CSRF، API Resources و pagination، form requests وعرض أخطاء 422، و TanStack Query على الـ frontend.',
    'Wire React (Vite) to Laravel 12: Sanctum SPA authentication with cookies and CSRF, API Resources and pagination, form requests and showing 422 errors, and TanStack Query on the frontend.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('مشاريع تكامل كاملة', 'Full Integration Projects'),
  prerequisites: ['api-design-react-tanstack-query', 'api-design-interceptors-auth-flow'],
  objectives: [
    t('تفهم Sanctum SPA mode ومتى تستخدمه بدل API tokens', 'Understand Sanctum SPA mode and when to prefer it over API tokens'),
    t('تظبط CORS و session domain و CSRF بين React و Laravel', 'Configure CORS, session domain and CSRF between React and Laravel'),
    t('تقرا Laravel paginator و validation errors صح في React', 'Consume the Laravel paginator and validation errors correctly in React'),
    t('تبني login + protected list + create form', 'Build login + a protected list + a create form'),
  ],
  sections: [
    sec('auth-choice', t('Sanctum: cookies ولا tokens؟', 'Sanctum: cookies or tokens?'), [
      p(
        "Laravel Sanctum عنده وضعين. **SPA authentication**: الـ React app والـ API على نفس الـ top-level domain (`app.shop.test` و `api.shop.test`)، والـ auth بالـ session cookie العادية بتاعة Laravel + CSRF. مفيش tokens في الـ JavaScript خالص. **API tokens**: للموبايل أو third-party — `Authorization: Bearer` بتوكن متخزن في جدول `personal_access_tokens`.",
        "Laravel Sanctum has two modes. **SPA authentication**: the React app and the API share a top-level domain (`app.shop.test` and `api.shop.test`), and auth uses Laravel's normal session cookie + CSRF. No tokens in JavaScript at all. **API tokens**: for mobile or third parties — `Authorization: Bearer` with a token stored in `personal_access_tokens`.",
      ),
      table(
        ['', t('SPA (cookie)', 'SPA (cookie)'), t('API token', 'API token')],
        [t('العميل', 'Client'), t('SPA على نفس الـ site', 'SPA on the same site'), t('Mobile، CLI، domains تانية', 'Mobile, CLI, other domains')],
        [t('التخزين', 'Storage'), t('HttpOnly session cookie', 'HttpOnly session cookie'), t('العميل بيخزن التوكن', 'The client stores the token')],
        ['XSS', t('مايقدرش يسرق الـ session', 'Cannot steal the session'), t('يقدر لو في localStorage', 'Can, if in localStorage')],
        ['CSRF', t('محتاج XSRF-TOKEN', 'Needs XSRF-TOKEN'), t('مش محتاج', 'Not needed')],
      ),
      diagram(`
        sequenceDiagram
          participant R as React app.shop.test
          participant L as Laravel api.shop.test
          R->>L: GET /sanctum/csrf-cookie
          L-->>R: 204 Set-Cookie XSRF-TOKEN
          R->>L: POST /login + X-XSRF-TOKEN header
          L-->>R: 204 Set-Cookie laravel_session HttpOnly
          R->>L: GET /api/user cookie sent automatically
          L-->>R: 200 user JSON
      `, t('Sanctum SPA flow.', 'The Sanctum SPA flow.')),
    ]),
    sec('laravel', t('ناحية Laravel', 'The Laravel side'), [
      code('bash', `
        php artisan install:api          # Laravel 11+: adds routes/api.php + Sanctum
      `),
      code('php', `
        // bootstrap/app.php (Laravel 11+)
        return Application::configure(basePath: dirname(__DIR__))
            ->withRouting(api: __DIR__.'/../routes/api.php', apiPrefix: 'api')
            ->withMiddleware(function (Middleware $middleware) {
                $middleware->statefulApi();          // enables session + CSRF for first-party SPA requests
            })
            ->create();

        // .env
        // APP_URL=https://api.shop.test
        // FRONTEND_URL=https://app.shop.test
        // SANCTUM_STATEFUL_DOMAINS=app.shop.test
        // SESSION_DOMAIN=.shop.test

        // config/cors.php
        return [
            'paths' => ['api/*', 'login', 'logout', 'sanctum/csrf-cookie'],
            'allowed_origins' => [env('FRONTEND_URL')],
            'allowed_methods' => ['*'],
            'allowed_headers' => ['*'],
            'supports_credentials' => true,
        ];
      `, {
        notes: [
          ['5', '`statefulApi()` بيخلي الـ requests الجاية من `SANCTUM_STATEFUL_DOMAINS` تستخدم الـ session.', '`statefulApi()` makes requests from `SANCTUM_STATEFUL_DOMAINS` use the session.'],
          ['12', 'الـ `.` في الأول عشان الـ cookie تتبعت للـ subdomains كلها.', 'The leading `.` makes the cookie valid for all subdomains.'],
          ['20', '`supports_credentials` لازم true، والـ origin لازم يبقى محدد مش `*`.', '`supports_credentials` must be true and the origin must be explicit, not `*`.'],
        ],
      }),
      code('php', `
        // routes/api.php
        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/user', fn (Request $r) => new UserResource($r->user()));
            Route::apiResource('products', ProductController::class);
        });

        // app/Http/Requests/StoreProductRequest.php
        class StoreProductRequest extends FormRequest {
            public function authorize(): bool { return $this->user()->can('create', Product::class); }
            public function rules(): array {
                return [
                    'name' => ['required', 'string', 'min:2', 'max:120'],
                    'price_cents' => ['required', 'integer', 'min:1'],
                    'category_id' => ['required', 'exists:categories,id'],
                ];
            }
        }

        // app/Http/Controllers/ProductController.php
        class ProductController extends Controller {
            public function index(Request $request) {
                $products = Product::query()
                    ->when($request->query('q'), fn ($q, $term) => $q->where('name', 'like', "%{$term}%"))
                    ->latest()
                    ->paginate(min((int) $request->query('per_page', 20), 100));
                return ProductResource::collection($products);
            }
            public function store(StoreProductRequest $request) {
                $product = Product::create($request->validated());
                return (new ProductResource($product))->response()->setStatusCode(201);
            }
        }
      `, {
        notes: [
          ['9', '`authorize()` false = 403 أوتوماتيك.', '`authorize()` returning false = automatic 403.'],
          ['22', 'دايماً حط حد أقصى للـ `per_page`.', 'Always cap `per_page`.'],
          ['23', 'Resource collection من paginator بترجع `data` + `links` + `meta`.', 'A resource collection from a paginator returns `data` + `links` + `meta`.'],
          ['26', 'لو الـ validation فشل، Laravel بيرجع 422 `{ message, errors: { field: [..] } }` لوحده.', 'If validation fails Laravel returns 422 `{ message, errors: { field: [..] } }` on its own.'],
        ],
      }),
      version(
        "Laravel 11+ شال `Kernel.php` وبقى كل الـ middleware config في `bootstrap/app.php`، والـ API routes مش موجودة افتراضياً إلا بعد `install:api`.",
        "Laravel 11+ removed `Kernel.php`; middleware config lives in `bootstrap/app.php`, and API routes are not present by default until `install:api`.",
      ),
    ]),
    sec('react', t('ناحية React', 'The React side'), [
      code('typescript', `
        // src/api/client.ts
        import axios from 'axios';
        export const api = axios.create({
          baseURL: import.meta.env.VITE_API_URL,        // https://api.shop.test
          withCredentials: true,                         // send laravel_session cookie
          withXSRFToken: true,                           // copy XSRF-TOKEN cookie -> X-XSRF-TOKEN header
          headers: { Accept: 'application/json' },
        });

        export const auth = {
          csrf: () => api.get('/sanctum/csrf-cookie'),
          login: async (email: string, password: string) => { await auth.csrf(); await api.post('/login', { email, password }); },
          logout: () => api.post('/logout'),
          me: () => api.get<{ data: User }>('/api/user').then((r) => r.data.data),
        };

        // Laravel paginator shape
        export interface LaravelPage<T> {
          data: T[];
          links: { first: string; last: string; prev: string | null; next: string | null };
          meta: { current_page: number; last_page: number; per_page: number; total: number };
        }
        export interface LaravelValidationError { message: string; errors: Record<string, string[]> }
      `, {
        notes: [
          ['6', '`withXSRFToken` (Axios 1.6+) لازم لما الـ API على subdomain تاني.', '`withXSRFToken` (Axios 1.6+) is required when the API is on another subdomain.'],
          ['7', '`Accept: application/json` مهم جداً: من غيره Laravel ممكن يعمل redirect لصفحة login بدل 401.', '`Accept: application/json` is crucial: without it Laravel may redirect to a login page instead of returning 401.'],
          ['12', 'الـ CSRF cookie لازم تتجاب قبل أول POST.', 'The CSRF cookie must be fetched before the first POST.'],
        ],
      }),
      code('tsx', `
        // src/features/auth/useUser.ts
        export const useUser = () =>
          useQuery({ queryKey: ['me'], queryFn: auth.me, retry: false, staleTime: 5 * 60_000 });

        export function RequireAuth({ children }: { children: ReactNode }) {
          const { data, isPending } = useUser();
          if (isPending) return <FullPageSpinner />;
          if (!data) return <Navigate to="/login" replace />;
          return children;
        }

        // src/features/products/ProductForm.tsx
        export function ProductForm() {
          const qc = useQueryClient();
          const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ProductInput>();

          const onSubmit = handleSubmit(async (values) => {
            try {
              await api.post('/api/products', values);
              await qc.invalidateQueries({ queryKey: ['products'] });
            } catch (e) {
              if (axios.isAxiosError<LaravelValidationError>(e) && e.response?.status === 422) {
                for (const [field, messages] of Object.entries(e.response.data.errors)) {
                  setError(field as keyof ProductInput, { message: messages[0] });
                }
              } else throw e;
            }
          });

          return (
            <form onSubmit={onSubmit} noValidate>
              <input {...register('name')} aria-invalid={!!errors.name} />
              {errors.name && <p role="alert">{errors.name.message}</p>}
              <input type="number" {...register('price_cents', { valueAsNumber: true })} />
              {errors.price_cents && <p role="alert">{errors.price_cents.message}</p>}
              <button disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Save'}</button>
            </form>
          );
        }
      `, {
        notes: [
          ['3', '`retry: false` — لو 401 يبقى مش logged in، مفيش داعي نعيد.', '`retry: false` — a 401 means not logged in; no point retrying.'],
          ['22-25', 'أسماء الحقول في Laravel (`price_cents`) هي نفسها أسماء الـ inputs — كده الـ mapping مباشر.', 'Laravel field names (`price_cents`) match input names, so mapping is direct.'],
        ],
      }),
      tip(
        "الـ Laravel بيستخدم snake_case والـ JS بيحب camelCase. اختار واحد وامشي عليه: يا تخلي الـ API snake_case والـ frontend يستخدمه كما هو (الأبسط)، يا تحول في الـ API Resource. متحولش في الـ frontend interceptor — هتلخبط أسماء الـ validation errors.",
        "Laravel uses snake_case while JS prefers camelCase. Pick one: either keep the API snake_case and use it as-is in the frontend (simplest), or convert inside the API Resource. Do not convert in a frontend interceptor — it scrambles validation error keys.",
      ),
    ]),
    sec('debug', t('مشاكل هتقابلها وحلها', 'Problems you will hit and their fixes'), [
      table(
        [t('العرض', 'Symptom'), t('السبب', 'Cause'), t('الحل', 'Fix')],
        ['419 CSRF token mismatch', t('مجبتش `/sanctum/csrf-cookie` أو الـ header مش بيتبعت', 'Did not call `/sanctum/csrf-cookie`, or the header is not sent'), t('`withXSRFToken: true` و `SESSION_DOMAIN`', '`withXSRFToken: true` and `SESSION_DOMAIN`')],
        [t('401 بعد login ناجح', '401 after a successful login'), t('الدومين مش في `SANCTUM_STATEFUL_DOMAINS` (لازم يشمل البورت محلياً)', 'Domain missing from `SANCTUM_STATEFUL_DOMAINS` (include the port locally)'), '`localhost:5173`'],
        [t('CORS error مع credentials', 'CORS error with credentials'), t('`supports_credentials` false أو origin `*`', '`supports_credentials` false or origin `*`'), t('origin صريح', 'Explicit origin')],
        [t('302 redirect بدل 401', '302 redirect instead of 401'), t('مفيش `Accept: application/json`', 'Missing `Accept: application/json`'), t('ضيف الـ header', 'Add the header')],
        [t('الـ cookie مش بتتحفظ', 'Cookie is not stored'), t('`localhost` و `127.0.0.1` مختلفين، أو `Secure` على HTTP', '`localhost` vs `127.0.0.1` mismatch, or `Secure` over HTTP'), t('استخدم نفس الـ host بالظبط', 'Use the exact same host')],
      ),
      warn(
        "Sanctum SPA mode مايشتغلش لو الـ frontend على domain مختلف خالص (`myshop.com` والـ API `api.otherhost.io`) — المتصفحات بتمنع third-party cookies. في الحالة دي استخدم API tokens أو حط الـ API ورا نفس الـ domain بـ proxy.",
        "Sanctum SPA mode does not work across entirely different sites (`myshop.com` and `api.otherhost.io`) — browsers block third-party cookies. Use API tokens there, or put the API behind the same domain via a proxy.",
      ),
      mistake(
        "إنك تستخدم `fetch` من غير `credentials: 'include'` مع Sanctum. الـ cookie مش هتتبعت وهتفضل تاخد 401 وتفتكر الـ login بايظ.",
        "Using `fetch` without `credentials: 'include'` with Sanctum. The cookie is never sent; you keep getting 401 and think login is broken.",
      ),
      info(
        "لو عايز Laravel و React من غير API منفصل خالص، **Inertia.js** بيخليك تكتب React pages بترجعها Laravel controllers مباشرة — شوف [[laravel]].",
        "If you want Laravel and React with no separate API at all, **Inertia.js** lets Laravel controllers return React pages directly — see [[laravel]].",
      ),
      best(
        "اعمل `RequireAuth` على مستوى الـ routes، و response interceptor بيعمل `queryClient.setQueryData(['me'], null)` + redirect على أي 401 أو 419 — كده انتهاء الـ session بيتعامل معاه في مكان واحد.",
        "Use `RequireAuth` at route level and a response interceptor that runs `queryClient.setQueryData(['me'], null)` + redirect on any 401 or 419 — session expiry is handled in one place.",
      ),
      ul(
        ["محلياً: `php artisan serve` + `npm run dev` أو Laravel Herd بدومينات `.test`.", "Locally: `php artisan serve` + `npm run dev`, or Laravel Herd with `.test` domains."],
        ["Production: React static على CDN، Laravel ورا Nginx + PHP-FPM، والاتنين subdomains لنفس الـ domain.", "Production: React static on a CDN, Laravel behind Nginx + PHP-FPM, both as subdomains of one domain."],
      ),
      ol(
        ["هات الـ CSRF cookie: `GET /sanctum/csrf-cookie`", "Fetch the CSRF cookie: `GET /sanctum/csrf-cookie`"],
        ["اعمل login: `POST /login`", "Log in: `POST /login`"],
        ["`GET /api/user` لتحميل المستخدم", "`GET /api/user` to load the user"],
        ["الخروج: `POST /logout` + `queryClient.clear()`", "Log out: `POST /logout` + `queryClient.clear()`"],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Laravel رجع 419. السبب الأغلب؟', 'Laravel returned 419. Most likely cause?'),
      options: [t('الـ validation', 'Validation'), t('CSRF token مش موجود أو مش مطابق', 'CSRF token missing or mismatched'), t('Rate limit', 'Rate limit'), t('Route مش موجود', 'Route not found')],
      answer: 1,
      explanation: t('419 هو status خاص بـ Laravel لـ CSRF mismatch / session expired.', '419 is Laravel\'s status for CSRF mismatch / session expiry.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `Accept: application/json` مهم مع Laravel؟', 'Why does `Accept: application/json` matter with Laravel?'),
      options: [t('أسرع', 'Faster'), t('عشان الأخطاء ترجع JSON (401/422) مش redirect أو HTML', 'So errors come back as JSON (401/422) rather than redirects or HTML'), t('عشان CORS', 'For CORS'), t('إجباري في HTTP', 'Required by HTTP')],
      answer: 1,
      explanation: t('Laravel بيقرر شكل الـ exception response حسب `expectsJson()`.', 'Laravel picks the exception response format via `expectsJson()`.'),
      difficulty: 'beginner',
    },
    {
      q: t('React على `myshop.com` والـ API على `api.vendor.io`. Sanctum SPA cookies هتشتغل؟', 'React on `myshop.com`, API on `api.vendor.io`. Will Sanctum SPA cookies work?'),
      options: [t('أيوه', 'Yes'), t('لأ — cross-site cookies بتتمنع؛ استخدم tokens أو proxy', 'No — cross-site cookies are blocked; use tokens or a proxy'), t('أيوه مع `*` في CORS', 'Yes with `*` in CORS'), t('بس في Chrome', 'Only in Chrome')],
      answer: 1,
      explanation: t('SPA mode مصمم لنفس الـ top-level domain.', 'SPA mode is designed for the same top-level domain.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('صفحة products بـ Laravel paginator', 'A products page using the Laravel paginator'),
      difficulty: 'intermediate',
      requirements: [
        t('`useProducts(page, q)` بـ TanStack Query بيقرا `LaravelPage<Product>`', '`useProducts(page, q)` with TanStack Query reading `LaravelPage<Product>`'),
        t('أزرار Next/Prev بتعتمد على `meta.current_page` و `meta.last_page`', 'Next/Prev buttons driven by `meta.current_page` and `meta.last_page`'),
        t('حالات loading و empty و error', 'Loading, empty and error states'),
      ],
      hints: [t('ابعت `page` و `q` كـ params، و `placeholderData: keepPreviousData`.', 'Send `page` and `q` as params, with `placeholderData: keepPreviousData`.')],
      solution: {
        lang: 'tsx',
        code: `export const useProducts = (page: number, q: string) =>
  useQuery({
    queryKey: ['products', { page, q }],
    queryFn: ({ signal }) => api.get<LaravelPage<Product>>('/api/products', { params: { page, q: q || undefined }, signal }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });

export function ProductsPage() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const { data, isPending, isError, error, refetch } = useProducts(page, q);
  if (isPending) return <TableSkeleton />;
  if (isError) return <ErrorState message={toUserMessage(error)} onRetry={refetch} />;
  return (
    <>
      <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      {data.data.length === 0 ? <p>No products.</p> : <ProductsTable rows={data.data} />}
      <button disabled={data.meta.current_page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
      <span>{data.meta.current_page} / {data.meta.last_page}</span>
      <button disabled={data.meta.current_page >= data.meta.last_page} onClick={() => setPage((p) => p + 1)}>Next</button>
    </>
  );
}`,
      },
      explanation: t('الـ meta بتاعة Laravel فيها كل اللي الـ pager محتاجه، والـ key فيه page و q عشان كل صفحة تتعمل cache لوحدها.', 'Laravel\'s meta has everything the pager needs, and the key includes page and q so each page is cached separately.'),
    },
  ],
  interview: [
    {
      q: t('إزاي Sanctum SPA authentication بيشتغل؟', 'How does Sanctum SPA authentication work?'),
      a: t(
        "الـ SPA بيجيب `XSRF-TOKEN` cookie من `/sanctum/csrf-cookie`، بعدين يعمل POST لـ `/login` مع `X-XSRF-TOKEN`. Laravel بيعمل session عادية ويبعت `laravel_session` HttpOnly. الـ requests الجاية من الدومينات اللي في `SANCTUM_STATEFUL_DOMAINS` بتتعامل كـ stateful وبتتوثق بالـ session. مفيش tokens في الـ JS.",
        "The SPA fetches the `XSRF-TOKEN` cookie from `/sanctum/csrf-cookie`, then POSTs to `/login` with `X-XSRF-TOKEN`. Laravel creates a normal session and sends an HttpOnly `laravel_session`. Requests from domains in `SANCTUM_STATEFUL_DOMAINS` are treated as stateful and authenticated by the session. No tokens live in JS.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('امتى تختار Inertia بدل SPA منفصل + API؟', 'When would you choose Inertia over a separate SPA + API?'),
      a: t(
        "لو الفريق Laravel-first والـ frontend مش هيتشارك مع موبايل أو عملاء تانيين: Inertia بيلغي طبقة الـ API والـ auth المعقدة والـ client-side routing. لو محتاج API لعملاء متعددين أو فريق frontend مستقل، SPA + API أنسب.",
        "When the team is Laravel-first and the frontend will not be shared with mobile or other clients: Inertia removes the API layer, complex auth and client-side routing. If you need an API for multiple clients or an independent frontend team, SPA + API fits better.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['api-design-react-tanstack-query', 'api-design-interceptors-auth-flow', 'api-design-validation-errors', 'laravel', 'react'],
  realWorld: [
    t('Laravel Breeze و Starter Kits فيهم preset جاهز لـ React + Sanctum API.', 'Laravel Breeze and the starter kits include a ready React + Sanctum API preset.'),
    t('لوحات إدارة كتير في مصر مبنية React + Laravel على subdomains لنفس الـ domain.', 'Many admin panels are built as React + Laravel on subdomains of one domain.'),
  ],
};
export default lesson;
