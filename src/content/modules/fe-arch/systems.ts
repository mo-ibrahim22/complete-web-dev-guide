import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';
import microFrontends from './lessons/micro-frontends';
import designSystems from './lessons/design-systems';

const group = t('معمارية الـ Frontend', 'Frontend Architecture');

export const lessons: Lesson[] = [
  // ───────────────────────────────────────────── 4. fe-arch-api-layer
  {
    id: 'fe-arch-api-layer',
    title: t('الـ API layer: طبقة الكلام مع الـ Backend', 'The API Layer: Talking to the Backend'),
    summary: t(
      'إزاي تبني طبقة واحدة مسؤولة عن كل الـ HTTP: http client مركزي، DTO mapping، validation للـ responses بـ Zod، توحيد الأخطاء، auth و refresh token، cancellation، وربطها بـ TanStack Query.',
      'How to build a single layer responsible for all HTTP: a central http client, DTO mapping, response validation with Zod, normalized errors, auth and token refresh, cancellation, and wiring it to TanStack Query.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group,
    prerequisites: ['fe-arch-component-architecture', 'fe-arch-state-management'],
    objectives: [
      t('تبني http client مركزي بيتعامل مع الـ base URL والـ headers والـ timeouts والأخطاء', 'Build a central http client that handles base URL, headers, timeouts and errors'),
      t('تفصل شكل الـ backend (DTO) عن الـ domain model بتاع الـ UI', 'Separate the backend shape (DTO) from the UI domain model'),
      t('تعمل validation للـ responses عند الحدود بـ Zod', 'Validate responses at the boundary with Zod'),
      t('توحد الأخطاء في `ApiError` واحد والـ UI يتعامل معاه بشكل متسق', 'Normalize failures into one `ApiError` the UI handles consistently'),
      t('تربط الـ API layer بـ TanStack Query بـ query keys منظمة', 'Connect the API layer to TanStack Query with organized query keys'),
    ],
    sections: [
      sec('why', t('ليه محتاج API layer أصلاً؟', 'Why do you need an API layer at all?'), [
        p(
          "بص، أسهل حاجة إنك تكتب `fetch('/api/orders')` جوه أي component. بعد 6 شهور هتلاقي 120 `fetch` متفرقين، كل واحد بيحط الـ token بطريقة، وواحد ناسي يتشيك على `res.ok`، والـ backend غير اسم field من `created_at` لـ `createdAt` فلازم تدور في المشروع كله. الـ API layer هو **المكان الوحيد** اللي يعرف إن فيه HTTP أصلاً.",
          "The easiest thing is writing `fetch('/api/orders')` inside any component. Six months later you have 120 scattered `fetch` calls, each attaching the token differently, one forgetting to check `res.ok`, and when the backend renames `created_at` to `createdAt` you search the whole project. The API layer is **the only place** that knows HTTP exists.",
        ),
        ul(
          ["**Single point of change**: تغيير الـ base URL أو الـ auth header أو شكل الأخطاء = ملف واحد.", "**Single point of change**: changing the base URL, auth header or error shape means one file."],
          ["**Anti-corruption layer**: أسماء وأشكال الـ backend مايتسربوش للـ components.", "**Anti-corruption layer**: backend names and shapes do not leak into components."],
          ["**Type safety حقيقي**: الـ types بتتأكد في الـ runtime مش مجرد `as Order`.", "**Real type safety**: types are verified at runtime, not just asserted with `as Order`."],
          ["**Testability**: تقدر تعمل mock للـ layer كله بـ MSW أو بـ fake implementation.", "**Testability**: you can mock the whole layer with MSW or a fake implementation."],
        ),
        diagram(`
          flowchart LR
            C["Component"] --> Hk["Feature hook: useOrders"]
            Hk --> Q["TanStack Query cache"]
            Q --> S["ordersApi.list"]
            S --> M["DTO to domain mapper + Zod"]
            M --> HC["http client: base URL, auth, timeout, errors"]
            HC --> B["Backend REST / GraphQL"]
        `, t('الـ component مايعرفش حاجة عن HTTP؛ كل طبقة بتضيف ضمان واحد.', 'The component knows nothing about HTTP; each layer adds exactly one guarantee.')),
      ]),
      sec('http-client', t('الـ http client المركزي', 'The central http client'), [
        p(
          "أول طبقة هي wrapper رفيع فوق `fetch` (أو axios). وظيفته: يركب الـ URL، يحط الـ headers، يطبق timeout، يحول أي فشل لـ `ApiError` واحد. مش بيعرف أي حاجة عن orders أو products.",
          "The first layer is a thin wrapper over `fetch` (or axios). Its job: build the URL, set headers, apply a timeout and convert any failure into a single `ApiError`. It knows nothing about orders or products.",
        ),
        code('typescript', `
          // shared/api/http.ts
          export class ApiError extends Error {
            constructor(
              public status: number,          // 0 = network / timeout
              public code: string,            // 'VALIDATION', 'UNAUTHORIZED', 'NETWORK', ...
              message: string,
              public details?: Record<string, string[]>,
            ) { super(message); }
          }

          type Options = RequestInit & { query?: Record<string, string | number | undefined>; timeoutMs?: number };

          const BASE = import.meta.env.VITE_API_URL;
          let getToken: () => string | null = () => null;
          export const setTokenProvider = (fn: () => string | null) => { getToken = fn; };

          export async function request<T>(path: string, opts: Options = {}): Promise<T> {
            const url = new URL(path, BASE);
            for (const [k, v] of Object.entries(opts.query ?? {})) if (v !== undefined) url.searchParams.set(k, String(v));

            const timeout = AbortSignal.timeout(opts.timeoutMs ?? 15_000);
            const signal = opts.signal ? AbortSignal.any([opts.signal, timeout]) : timeout;
            const token = getToken();

            let res: Response;
            try {
              res = await fetch(url, {
                ...opts,
                signal,
                headers: {
                  'Content-Type': 'application/json',
                  ...(token ? { Authorization: \`Bearer \${token}\` } : {}),
                  ...opts.headers,
                },
              });
            } catch (e) {
              if ((e as Error).name === 'AbortError' && opts.signal?.aborted) throw e; // caller cancelled
              throw new ApiError(0, 'NETWORK', 'Network error or timeout');
            }

            if (res.status === 204) return undefined as T;
            const body = await res.json().catch(() => null);
            if (!res.ok) throw new ApiError(res.status, body?.code ?? 'HTTP_' + res.status, body?.message ?? res.statusText, body?.errors);
            return body as T;
          }

          export const http = {
            get: <T>(p: string, o?: Options) => request<T>(p, { ...o, method: 'GET' }),
            post: <T>(p: string, data?: unknown, o?: Options) => request<T>(p, { ...o, method: 'POST', body: JSON.stringify(data) }),
            patch: <T>(p: string, data?: unknown, o?: Options) => request<T>(p, { ...o, method: 'PATCH', body: JSON.stringify(data) }),
            del: <T>(p: string, o?: Options) => request<T>(p, { ...o, method: 'DELETE' }),
          };
        `, {
          notes: [
            [2, 'نوع خطأ واحد للتطبيق كله: الـ UI يتعامل مع `status` و `code` بس.', 'One error type for the whole app: the UI only deals with `status` and `code`.'],
            [14, 'الـ token بيتجاب من provider بيتسجل من الـ auth feature — كده الـ shared مابيستوردش من الـ features.', 'The token comes from a provider registered by the auth feature — shared code never imports from features.'],
            [20, '`AbortSignal.any` بيجمع cancellation من المستخدم (أو TanStack Query) مع الـ timeout.', '`AbortSignal.any` combines caller cancellation (or TanStack Query) with the timeout.'],
            [36, 'لو المستخدم هو اللي لغى، نسيب الـ AbortError يعدي عشان ماتظهرش رسالة خطأ.', 'If the caller cancelled, rethrow the AbortError so no error message is shown.'],
            [42, '`fetch` مابيرميش error على 4xx/5xx — لازم تتشيك على `res.ok` بنفسك.', '`fetch` does not throw on 4xx/5xx — you must check `res.ok` yourself.'],
          ],
        }),
        warn(
          "خلي بالك: `fetch` بيعتبر 404 و 500 نجاح على مستوى الـ Promise. ده أشهر bug في الكود اللي مافيهوش API layer — الـ component بيحاول يعمل render لـ `{ message: 'Not found' }` كأنه order.",
          "Careful: `fetch` treats 404 and 500 as a fulfilled Promise. This is the most common bug in code without an API layer — the component tries to render `{ message: 'Not found' }` as if it were an order.",
        ),
      ]),
      sec('dto-mapping', t('الـ DTO والـ Domain model والـ validation عند الحدود', 'DTOs, domain models and validation at the boundary'), [
        p(
          "الـ backend بيرجع `OrderDto` بشكله: `total_cents`، تواريخ كـ strings، و `status` كـ string حر. الـ UI عايز `Order`: `total` بالجنيه، `createdAt: Date`، و `status` كـ union. الـ mapping بيحصل **مرة واحدة** في الـ service function. ولأن TypeScript مابيتشيكش على حاجة في الـ runtime، بنستخدم Zod نتأكد إن الـ response فعلاً بالشكل اللي متوقعينه.",
          "The backend returns an `OrderDto` in its own shape: `total_cents`, dates as strings, `status` as a free string. The UI wants an `Order`: `total` in pounds, `createdAt: Date`, `status` as a union. Mapping happens **once**, in the service function. And because TypeScript checks nothing at runtime, we use Zod to verify the response really has the expected shape.",
        ),
        code('typescript', `
          // entities/order/api.ts
          import { z } from 'zod';
          import { http } from '@/shared/api/http';

          const OrderDto = z.object({
            id: z.string(),
            status: z.enum(['pending', 'preparing', 'delivering', 'delivered', 'cancelled']),
            total_cents: z.number().int(),
            created_at: z.string().datetime(),
            items: z.array(z.object({ product_id: z.string(), name: z.string(), qty: z.number() })),
          });
          type OrderDto = z.infer<typeof OrderDto>;

          export type Order = {
            id: string;
            status: OrderDto['status'];
            total: number;          // EGP
            createdAt: Date;
            items: { productId: string; name: string; qty: number }[];
          };

          const toOrder = (d: OrderDto): Order => ({
            id: d.id,
            status: d.status,
            total: d.total_cents / 100,
            createdAt: new Date(d.created_at),
            items: d.items.map((i) => ({ productId: i.product_id, name: i.name, qty: i.qty })),
          });

          export const ordersApi = {
            async list(params: { page: number; status?: Order['status'] }, signal?: AbortSignal) {
              const raw = await http.get<unknown>('/orders', { query: params, signal });
              const page = z.object({ data: z.array(OrderDto), total: z.number() }).parse(raw);
              return { orders: page.data.map(toOrder), total: page.total };
            },
            async get(id: string, signal?: AbortSignal) {
              return toOrder(OrderDto.parse(await http.get<unknown>(\`/orders/\${id}\`, { signal })));
            },
            cancel: (id: string) => http.post<void>(\`/orders/\${id}/cancel\`),
          };
        `, {
          notes: [
            [5, 'الـ schema بيوصف شكل الـ backend بالظبط — ده العقد.', 'The schema describes the backend shape exactly — this is the contract.'],
            [12, '`z.infer` بيطلع الـ type من الـ schema، فمفيش تكرار بين type و validation.', '`z.infer` derives the type from the schema, so type and validation never drift.'],
            [22, 'الـ mapper هو المكان الوحيد اللي يعرف `total_cents` و `created_at`.', 'The mapper is the only place that knows `total_cents` and `created_at`.'],
            [33, '`parse` بيرمي `ZodError` لو الـ backend غير العقد — بتعرف فوراً بدل `undefined` في الشاشة.', '`parse` throws a `ZodError` if the backend breaks the contract — you find out immediately instead of seeing `undefined` on screen.'],
          ],
        }),
        tip(
          "لو الـ backend عنده OpenAPI spec، ولد الـ types والـ client أوتوماتيك (`openapi-typescript`، `orval`، `hey-api`). لو GraphQL، استخدم `graphql-codegen`. الـ codegen بيلغي الـ drift بين الفرونت والباك.",
          "If the backend publishes an OpenAPI spec, generate types and the client automatically (`openapi-typescript`, `orval`, `hey-api`). For GraphQL use `graphql-codegen`. Codegen eliminates drift between frontend and backend.",
        ),
        table(
          [t('أسلوب', 'Approach'), t('الأمان في الـ runtime', 'Runtime safety'), t('التكلفة', 'Cost'), t('إمتى', 'When')],
          [t('`as Order` بس', '`as Order` only'), t('صفر', 'None'), t('صفر', 'Zero'), t('prototypes بس', 'Prototypes only')],
          [t('Zod schema يدوي', 'Hand-written Zod schema'), t('كامل', 'Full'), t('كتابة schemas + parsing بسيط', 'Writing schemas + light parsing cost'), t('API خارجي أو مش مضمون', 'External or unreliable APIs')],
          [t('Codegen من OpenAPI', 'Codegen from OpenAPI'), t('على حسب الـ spec (ممكن يتولد Zod كمان)', 'As good as the spec (can also emit Zod)'), t('setup في الـ CI', 'CI setup'), t('Backend داخلي بـ spec محدث', 'Internal backend with an up-to-date spec')],
        ),
      ]),
      sec('errors', t('توحيد الأخطاء وعرضها', 'Normalizing and presenting errors'), [
        p(
          "الـ UI مش عايز يعرف إن الخطأ جه من 422 ولا من ZodError ولا من network. عايز يعرف: أعرض إيه للمستخدم؟ هل أعمل retry؟ هل أوديه لصفحة login؟ عشان كده بنعمل function واحدة بتترجم `ApiError` لقرار.",
          "The UI does not want to know whether an error came from a 422, a ZodError or the network. It wants to know: what do I show? Should I retry? Should I redirect to login? So one function translates an `ApiError` into a decision.",
        ),
        code('typescript', `
          // shared/api/errors.ts
          export function describeError(e: unknown): { message: string; retryable: boolean; fieldErrors?: Record<string, string[]> } {
            if (e instanceof ApiError) {
              if (e.status === 0) return { message: 'تأكد من الاتصال بالإنترنت', retryable: true };
              if (e.status === 422) return { message: 'راجع البيانات', retryable: false, fieldErrors: e.details };
              if (e.status === 404) return { message: 'العنصر مش موجود', retryable: false };
              if (e.status >= 500) return { message: 'مشكلة عندنا، جرب تاني', retryable: true };
              return { message: e.message, retryable: false };
            }
            if (e instanceof z.ZodError) {
              reportToSentry(e);                       // contract broken: devs must know
              return { message: 'حصل خطأ غير متوقع', retryable: false };
            }
            return { message: 'حصل خطأ غير متوقع', retryable: false };
          }
        `, {
          notes: [
            [4, 'status 0 معناها network أو timeout — دي الوحيدة اللي الـ retry فيها منطقي جداً.', 'Status 0 means network or timeout — retrying makes the most sense here.'],
            [5, '422 بترجع field errors تتعرض جنب كل input في الـ form.', '422 returns field errors to show next to each form input.'],
            [11, 'الـ ZodError معناه الـ backend كسر العقد: المستخدم يشوف رسالة عامة والفريق ياخد alert.', 'A ZodError means the backend broke the contract: the user sees a generic message and the team gets an alert.'],
          ],
        }),
        p(
          "الـ 401 حالة خاصة: غالباً معناها الـ access token انتهى. النمط المعتاد: interceptor يعمل refresh **مرة واحدة** حتى لو 5 requests فشلوا في نفس اللحظة، وبعدين يعيدهم. لو الـ refresh فشل → logout.",
          "401 is special: it usually means the access token expired. The usual pattern: an interceptor refreshes **once** even when five requests fail at the same moment, then replays them. If the refresh fails → log out.",
        ),
        code('typescript', `
          let refreshing: Promise<void> | null = null;

          export async function requestWithRefresh<T>(path: string, opts: Options = {}): Promise<T> {
            try {
              return await request<T>(path, opts);
            } catch (e) {
              if (!(e instanceof ApiError) || e.status !== 401 || path === '/auth/refresh') throw e;
              refreshing ??= refreshSession().finally(() => { refreshing = null; });
              await refreshing;                 // all concurrent 401s wait for the same refresh
              return request<T>(path, opts);    // replay once
            }
          }
        `, {
          notes: [
            [8, '`??=` بيضمن إن فيه refresh واحد بس شغال (single-flight).', '`??=` guarantees a single in-flight refresh (single-flight).'],
            [10, 'إعادة مرة واحدة بس — لو فشل تاني يبقى الـ session فعلاً خلص.', 'Replay exactly once — a second failure means the session is truly over.'],
          ],
        }),
        info(
          "الأمان: الأحسن إن الـ refresh token يبقى في `HttpOnly` cookie مش في `localStorage` عشان XSS مايقدرش يسرقه. التفاصيل في [[fe-arch-security]] وفي [[security|موديول الأمان]].",
          "Security: the refresh token is best kept in an `HttpOnly` cookie, not `localStorage`, so XSS cannot steal it. Details in [[fe-arch-security]] and the [[security|security module]].",
        ),
      ]),
      sec('query-integration', t('الربط مع TanStack Query وتنظيم الـ query keys', 'Integrating with TanStack Query and organizing query keys'), [
        p(
          "الـ API layer بيرجع Promises. الـ server-state library (TanStack Query في React، أو `httpResource`/services في Angular) هي اللي بتعمل caching و dedup و retry و invalidation. عشان الـ invalidation يبقى سهل، بنعمل **query key factory** لكل entity.",
          "The API layer returns Promises. The server-state library (TanStack Query in React, or `httpResource`/services in Angular) handles caching, dedup, retry and invalidation. To keep invalidation easy, create a **query key factory** per entity.",
        ),
        code('typescript', `
          // entities/order/queries.ts
          export const orderKeys = {
            all: ['orders'] as const,
            lists: () => [...orderKeys.all, 'list'] as const,
            list: (f: { page: number; status?: string }) => [...orderKeys.lists(), f] as const,
            detail: (id: string) => [...orderKeys.all, 'detail', id] as const,
          };

          export const orderQueries = {
            list: (f: { page: number; status?: Order['status'] }) =>
              queryOptions({ queryKey: orderKeys.list(f), queryFn: ({ signal }) => ordersApi.list(f, signal) }),
            detail: (id: string) =>
              queryOptions({ queryKey: orderKeys.detail(id), queryFn: ({ signal }) => ordersApi.get(id, signal) }),
          };

          // features/orders/useCancelOrder.ts
          export function useCancelOrder() {
            const qc = useQueryClient();
            return useMutation({
              mutationFn: ordersApi.cancel,
              onSuccess: (_d, id) => {
                qc.invalidateQueries({ queryKey: orderKeys.lists() });     // every list page
                qc.invalidateQueries({ queryKey: orderKeys.detail(id) });
              },
            });
          }

          // usage in a component
          const { data } = useQuery(orderQueries.list({ page: 1, status: 'pending' }));
        `, {
          notes: [
            [3, 'الـ keys هرمية: invalidate لـ `[\"orders\"]` بيمسح كل حاجة تحتها.', 'Keys are hierarchical: invalidating `[\"orders\"]` clears everything beneath it.'],
            [11, '`signal` من TanStack Query بيلغي الـ request لو الـ component اتشال أو الـ key اتغير.', 'TanStack Query\'s `signal` cancels the request when the component unmounts or the key changes.'],
            [9, '`queryOptions` بيجمع الـ key والـ fn في object واحد typed، تقدر تستخدمه في `useQuery` و `prefetchQuery` و loaders.', '`queryOptions` bundles key and fn into one typed object usable by `useQuery`, `prefetchQuery` and route loaders.'],
          ],
        }),
        p(
          "تفاصيل TanStack Query نفسه في [[react-data-fetching]]. في Next.js App Router، جزء كبير من الـ reads بيتعمل في Server Components مباشرة ([[nextjs-data-fetching]]) — بس نفس الـ API layer (الـ service functions + mappers) بيتستخدم في الحالتين.",
          "TanStack Query itself is covered in [[react-data-fetching]]. In the Next.js App Router many reads happen directly in Server Components ([[nextjs-data-fetching]]) — but the same API layer (service functions + mappers) serves both.",
        ),
      ]),
      sec('organization', t('فين الملفات دي تعيش؟ و REST مقابل GraphQL مقابل tRPC', 'Where do these files live? REST vs GraphQL vs tRPC'), [
        p(
          "زي ما شفنا في [[fe-arch-folder-structure]]: الـ `http.ts` والـ `ApiError` في `shared/api` لأنهم مالهمش domain. الـ `ordersApi` والـ schemas والـ query keys في `entities/order` (أو `features/orders/api` لو مش مشتركة). الـ mutations اللي فيها UX (toast، redirect) في الـ feature.",
          "As in [[fe-arch-folder-structure]]: `http.ts` and `ApiError` live in `shared/api` because they have no domain. `ordersApi`, schemas and query keys live in `entities/order` (or `features/orders/api` if not shared). Mutations with UX concerns (toast, redirect) live in the feature.",
        ),
        table(
          [t('التقنية', 'Technology'), t('الـ API layer بيبقى شكله إيه', 'What the API layer looks like'), t('نقط القوة', 'Strengths'), t('خلي بالك', 'Watch out')],
          ['REST', t('service functions + Zod + mappers', 'Service functions + Zod + mappers'), t('بسيط، HTTP caching، أي backend', 'Simple, HTTP caching, any backend'), t('over/under-fetching، كتابة types يدوي لو مفيش OpenAPI', 'Over/under-fetching, manual types without OpenAPI')],
          ['GraphQL', t('documents + codegen + Apollo/urql', 'Documents + codegen + Apollo/urql'), t('الـ client يطلب اللي محتاجه بالظبط', 'Clients ask for exactly what they need'), t('caching أعقد، N+1 على السيرفر', 'Harder caching, N+1 on the server')],
          ['tRPC', t('مفيش layer تقريباً: الـ types جاية من السيرفر', 'Almost no layer: types flow from the server'), t('end-to-end types من غير codegen', 'End-to-end types without codegen'), t('محتاج monorepo TypeScript للطرفين', 'Needs a TypeScript monorepo on both ends')],
        ),
        mistake(
          "تعمل `useEffect` + `fetch` + `useState` في كل component. ده بيكرر الـ loading/error logic، مافيهوش caching ولا dedup، وعنده race conditions ([[react-effects-refs]]).",
          "Writing `useEffect` + `fetch` + `useState` in every component. It duplicates loading/error logic, has no caching or dedup, and suffers race conditions ([[react-effects-refs]]).",
        ),
        mistake(
          "تسيب الـ DTO يوصل للـ components (`order.total_cents / 100` في 14 مكان). لما الـ backend يتغير هتعدل 14 مكان.",
          "Letting DTOs reach components (`order.total_cents / 100` in 14 places). When the backend changes you edit 14 places.",
        ),
        best(
          "اعمل mock للـ API بـ MSW (Mock Service Worker) على مستوى الـ network: نفس الـ handlers تشتغل في الـ tests وفي الـ Storybook وفي الـ development قبل ما الـ backend يخلص.",
          "Mock the API at the network level with MSW (Mock Service Worker): the same handlers power tests, Storybook and development before the backend is ready.",
        ),
        best(
          "خلي الـ service functions pure-ish: input → Promise<domain>. مفيش toasts ولا navigation جوه الـ API layer؛ دي مسؤولية الـ feature.",
          "Keep service functions pure-ish: input → Promise<domain>. No toasts or navigation in the API layer; those belong to the feature.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`fetch` رجع response بـ status 500. إيه اللي بيحصل للـ Promise؟', '`fetch` received a 500 response. What happens to the Promise?'),
        options: [t('بيعمل reject', 'It rejects'), t('بيعمل resolve عادي و `res.ok` بتبقى false', 'It resolves normally with `res.ok` false'), t('بيرمي TypeError', 'It throws a TypeError'), t('بيعمل retry أوتوماتيك', 'It retries automatically')],
        answer: 1,
        explanation: t('الـ fetch بيعمل reject بس في network failure أو abort. الـ HTTP errors لازم تتشيك عليها بـ `res.ok`.', 'fetch only rejects on network failure or abort. HTTP errors must be checked via `res.ok`.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه نعمل validation للـ response بـ Zod مع إن عندنا TypeScript types؟', 'Why validate responses with Zod when we already have TypeScript types?'),
        options: [t('عشان أسرع', 'Because it is faster'), t('لأن الـ types بتتمسح في الـ runtime ومش بتضمن شكل الداتا الجاية من برة', 'Because types are erased at runtime and cannot guarantee the shape of external data'), t('TypeScript مابيدعمش JSON', 'TypeScript does not support JSON'), t('عشان الـ SEO', 'For SEO')],
        answer: 1,
        explanation: t('`as Order` مجرد وعد للـ compiler. الـ Zod بيتأكد فعلاً عند الحدود.', '`as Order` is just a promise to the compiler. Zod actually checks at the boundary.'),
        difficulty: 'intermediate',
      },
      {
        q: t('5 requests رجعوا 401 في نفس الوقت. السلوك الصح؟', 'Five requests return 401 simultaneously. What is the correct behavior?'),
        options: [t('5 refresh requests', 'Five refresh requests'), t('refresh واحد مشترك وبعدين إعادة الـ 5', 'One shared refresh, then replay all five'), t('logout فوراً', 'Log out immediately'), t('تجاهل الأخطاء', 'Ignore the errors')],
        answer: 1,
        explanation: t('الـ single-flight refresh بيمنع race conditions وإبطال الـ refresh token لو السيرفر بيعمل rotation.', 'A single-flight refresh prevents races and avoids invalidating a rotating refresh token.'),
        difficulty: 'advanced',
      },
      {
        q: t('فين المكان الصح لـ `toast.success(\"Order cancelled\")`؟', 'Where does `toast.success("Order cancelled")` belong?'),
        options: [t('في `http.ts`', 'In `http.ts`'), t('في `ordersApi.cancel`', 'In `ordersApi.cancel`'), t('في الـ feature mutation hook أو الـ component', 'In the feature mutation hook or component'), t('في الـ Zod schema', 'In the Zod schema')],
        answer: 2,
        explanation: t('الـ UX side effects مسؤولية الـ feature؛ الـ API layer بيرجع داتا بس.', 'UX side effects are the feature\'s responsibility; the API layer only returns data.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('API layer لـ restaurants', 'An API layer for restaurants'),
        difficulty: 'intermediate',
        requirements: [
          t('الـ backend بيرجع `{ id, name_ar, name_en, rating_x10, is_open, opens_at }`', 'The backend returns `{ id, name_ar, name_en, rating_x10, is_open, opens_at }`'),
          t('اعمل Zod schema و domain type `Restaurant` بـ `name: { ar, en }` و `rating` من 0 لـ 5 و `opensAt: Date`', 'Write a Zod schema and a domain type `Restaurant` with `name: { ar, en }`, `rating` 0–5 and `opensAt: Date`'),
          t('اعمل `restaurantsApi.search(q, signal)` و query key factory', 'Write `restaurantsApi.search(q, signal)` and a query key factory'),
        ],
        hints: [t('`rating_x10 / 10` و `z.string().datetime()`', '`rating_x10 / 10` and `z.string().datetime()`')],
        expected: t('الـ components بتشوف `Restaurant` بس، ومفيش أي `_x10` أو snake_case برة الملف.', 'Components only ever see `Restaurant`; no `_x10` or snake_case leaks outside the file.'),
        solution: {
          lang: 'typescript',
          code: `import { z } from 'zod';
import { queryOptions } from '@tanstack/react-query';
import { http } from '@/shared/api/http';

const RestaurantDto = z.object({
  id: z.string(),
  name_ar: z.string(),
  name_en: z.string(),
  rating_x10: z.number().int().min(0).max(50),
  is_open: z.boolean(),
  opens_at: z.string().datetime(),
});

export type Restaurant = {
  id: string;
  name: { ar: string; en: string };
  rating: number;
  isOpen: boolean;
  opensAt: Date;
};

const toRestaurant = (d: z.infer<typeof RestaurantDto>): Restaurant => ({
  id: d.id,
  name: { ar: d.name_ar, en: d.name_en },
  rating: d.rating_x10 / 10,
  isOpen: d.is_open,
  opensAt: new Date(d.opens_at),
});

export const restaurantsApi = {
  async search(q: string, signal?: AbortSignal): Promise<Restaurant[]> {
    const raw = await http.get<unknown>('/restaurants', { query: { q }, signal });
    return z.array(RestaurantDto).parse(raw).map(toRestaurant);
  },
};

export const restaurantKeys = {
  all: ['restaurants'] as const,
  search: (q: string) => [...restaurantKeys.all, 'search', q] as const,
};

export const searchRestaurants = (q: string) =>
  queryOptions({
    queryKey: restaurantKeys.search(q),
    queryFn: ({ signal }) => restaurantsApi.search(q, signal),
    enabled: q.trim().length >= 2,
    staleTime: 60_000,
  });`,
        },
        explanation: t(
          "الـ schema بيحمي من أي تغيير في الـ backend، والـ mapper بيعزل الـ naming، والـ `signal` بيخلي TanStack Query يلغي البحث القديم لما المستخدم يكمل كتابة.",
          "The schema guards against backend changes, the mapper isolates naming, and the `signal` lets TanStack Query cancel stale searches as the user keeps typing.",
        ),
      },
    ],
    interview: [
      {
        q: t('صمملي الـ API layer لتطبيق React كبير.', 'Design the API layer for a large React app.'),
        a: t(
          "3 طبقات: (1) http client واحد في `shared/api` فيه base URL و auth header و timeout و `ApiError` موحد و refresh single-flight. (2) service functions لكل entity بترجع domain models بعد Zod parse و mapping من الـ DTO. (3) query options/keys factories وتتستخدم من feature hooks بـ TanStack Query. الـ UX (toast/redirect) في الـ feature. الـ types من OpenAPI codegen لو متاح، والـ mocks بـ MSW للـ tests و Storybook.",
          "Three layers: (1) a single http client in `shared/api` with base URL, auth header, timeout, a unified `ApiError` and single-flight refresh. (2) Per-entity service functions returning domain models after Zod parsing and DTO mapping. (3) Query option/key factories consumed by feature hooks via TanStack Query. UX (toasts/redirects) stays in features. Types come from OpenAPI codegen when available; MSW provides mocks for tests and Storybook.",
        ),
        level: 'mid',
        kind: 'system-design',
        followUps: [t('هتعمل إيه لو الـ backend بيرجع pagination بأشكال مختلفة؟', 'What if the backend returns pagination in different shapes?'), t('إزاي تعمل optimistic update؟', 'How would you do an optimistic update?')],
      },
      {
        q: t('axios ولا fetch؟', 'axios or fetch?'),
        a: t(
          "الـ fetch native ومافيهوش dependency، وفيه `AbortSignal.timeout` و `AbortSignal.any` دلوقتي، وبيشتغل في Next.js server مع الـ caching بتاعه. الـ axios بيدي interceptors و JSON تلقائي و upload progress. في الحالتين اللي يفرق هو إنك تلفه في wrapper واحد، فالاختيار يبقى تفصيلة قابلة للتغيير.",
          "fetch is native with no dependency, now has `AbortSignal.timeout` and `AbortSignal.any`, and integrates with Next.js server caching. axios offers interceptors, automatic JSON and upload progress. Either way, what matters is wrapping it in one client so the choice remains a swappable detail.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('الـ backend غير اسم field والـ production وقع. إزاي تمنع ده؟', 'The backend renamed a field and production broke. How do you prevent this?'),
        a: t(
          "contract testing (Pact) أو OpenAPI codegen في الـ CI بحيث تغيير الـ spec يكسر الـ build عند الفرونت. Zod عند الحدود عشان الخطأ يبقى واضح ويتبلغ في Sentry بدل `undefined` صامت. وفي الـ backend: versioning أو additive changes بس (expand/contract).",
          "Contract testing (Pact) or OpenAPI codegen in CI so a spec change breaks the frontend build. Zod at the boundary so the failure is explicit and reported to Sentry instead of a silent `undefined`. On the backend: versioning or additive-only changes (expand/contract).",
        ),
        level: 'advanced',
        kind: 'scenario',
      },
    ],
    related: ['fe-arch-state-management', 'fe-arch-folder-structure', 'fe-arch-security', 'react-data-fetching', 'api-design', 'http'],
    realWorld: [
      t('تطبيقات التوصيل بتعمل mapping للأسعار من قروش لجنيه في مكان واحد عشان تغيير العملة مايلمسش الـ UI.', 'Delivery apps map prices from piasters to pounds in one place so currency changes never touch the UI.'),
      t('فرق كتير بتولّد الـ client من OpenAPI في الـ CI وأي breaking change في الـ backend بيفشل الـ PR بتاع الفرونت.', 'Many teams generate the client from OpenAPI in CI so any breaking backend change fails the frontend PR.'),
      t('الـ MSW بيخلي فريق الفرونت يشتغل على feature كاملة قبل ما الـ endpoint يتنشر.', 'MSW lets the frontend team build a full feature before the endpoint is deployed.'),
    ],
  },
  designSystems,
  microFrontends,
];
