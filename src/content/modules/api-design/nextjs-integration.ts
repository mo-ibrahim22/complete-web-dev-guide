import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-nextjs-integration',
  title: t('مشروع كامل: Next.js مع API خارجي (Express أو Laravel)', 'End-to-End: Next.js with an External API (Express or Laravel)'),
  summary: t(
    'Next.js App Router بيغير قواعد اللعبة: الداتا ممكن تتجاب على السيرفر. هنشوف fetch في Server Components مع caching، Server Actions للـ mutations، الـ BFF pattern بـ Route Handlers، auth بالـ cookies، وامتى لسه محتاج TanStack Query.',
    'The Next.js App Router changes the rules: data can be fetched on the server. We cover fetch in Server Components with caching, Server Actions for mutations, the BFF pattern with Route Handlers, cookie-based auth, and when you still need TanStack Query.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('مشاريع تكامل كاملة', 'Full Integration Projects'),
  prerequisites: ['api-design-react-tanstack-query', 'api-design-interceptors-auth-flow'],
  objectives: [
    t('تفرق بين server-side و client-side data fetching في Next.js', 'Distinguish server-side and client-side data fetching in Next.js'),
    t('تتحكم في الـ caching والـ revalidation للـ API calls', 'Control caching and revalidation for API calls'),
    t('تعمل mutations بـ Server Actions وترجع validation errors', 'Perform mutations with Server Actions and return validation errors'),
    t('تبني BFF يخبي الـ backend والتوكنات عن المتصفح', 'Build a BFF that hides the backend and tokens from the browser'),
  ],
  sections: [
    sec('model', t('مين بيكلم الـ API؟', 'Who talks to the API?'), [
      p(
        "في React SPA العادي المتصفح هو اللي بيكلم الـ API. في Next.js App Router عندك **3 أماكن**: Server Components (على السيرفر وقت الـ render)، Server Actions و Route Handlers (على السيرفر عند التفاعل)، و Client Components (في المتصفح). القرار المهم: كل call تتعمل فين.",
        "In a plain React SPA the browser calls the API. In the Next.js App Router you have **three places**: Server Components (on the server at render time), Server Actions and Route Handlers (on the server on interaction), and Client Components (in the browser). The key decision is where each call happens.",
      ),
      diagram(`
        flowchart LR
          B["Browser"] -->|"page request"| N["Next.js server"]
          N -->|"Server Component fetch + Bearer from cookie"| API["Express / Laravel API"]
          B -->|"form submit -> Server Action"| N
          B -->|"client fetch /api/bff/*"| N
          N -->|"Route Handler proxies"| API
          API --> DB[("Database")]
      `, t('Next.js كـ BFF: المتصفح عمره ما بيكلم الـ API مباشرة.', 'Next.js as a BFF: the browser never calls the API directly.')),
      table(
        [t('المكان', 'Where'), t('امتى', 'When'), t('ملاحظات', 'Notes')],
        ['Server Component', t('عرض داتا أولية للصفحة، SEO', 'Initial page data, SEO'), t('مفيش JS زيادة، secrets آمنة', 'No extra JS, secrets are safe')],
        ['Server Action', t('Forms و mutations', 'Forms and mutations'), t('بيشتغل من غير JS (progressive enhancement)', 'Works without JS (progressive enhancement)')],
        ['Route Handler', t('BFF/proxy، webhooks، endpoints للـ client', 'BFF/proxy, webhooks, endpoints for the client'), t('HTTP endpoint عادي', 'A normal HTTP endpoint')],
        [t('Client + TanStack', 'Client + TanStack'), t('بحث لحظي، infinite scroll، polling، optimistic UI', 'Live search, infinite scroll, polling, optimistic UI'), t('تفاعل عالي', 'Highly interactive')],
      ),
    ]),
    sec('server-fetch', t('fetch في Server Components', 'fetch in Server Components'), [
      code('tsx', `
        // lib/api.ts — server-only
        import 'server-only';
        import { cookies } from 'next/headers';

        export async function apiFetch<T>(path: string, init: RequestInit & { next?: NextFetchRequestConfig } = {}): Promise<T> {
          const token = (await cookies()).get('access_token')?.value;
          const res = await fetch(process.env.API_URL + path, {
            ...init,
            headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...init.headers },
          });
          if (res.status === 404) notFound();
          if (res.status === 401) redirect('/login');
          if (!res.ok) throw new Error('API ' + res.status + ' on ' + path);
          return res.json() as Promise<T>;
        }

        // app/products/page.tsx
        export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
          const { page = '1' } = await searchParams;
          const products = await apiFetch<Page<Product>>('/products?page=' + page, {
            next: { revalidate: 60, tags: ['products'] },
          });
          return <ProductsGrid products={products.data} />;
        }
      `, {
        notes: [
          ['2', '`server-only` بيكسر الـ build لو حد import الملف ده في Client Component — حماية للـ secrets.', '`server-only` breaks the build if a Client Component imports this file — protecting secrets.'],
          ['6', '`cookies()` async في Next.js 15+.', '`cookies()` is async in Next.js 15+.'],
          ['7', '`API_URL` من غير `NEXT_PUBLIC_` — موجود على السيرفر بس، وممكن يبقى internal URL.', '`API_URL` without `NEXT_PUBLIC_` — server-only, and it may be an internal URL.'],
          ['11-12', '`notFound()` و `redirect()` بيرموا special errors بتوقف الـ render.', '`notFound()` and `redirect()` throw special errors that stop the render.'],
          ['21', 'cache لمدة 60 ثانية + tag عشان نعمل invalidate بعد الـ mutation.', 'Cache for 60 seconds + a tag so we can invalidate after a mutation.'],
        ],
      }),
      version(
        "Next.js 15 غير الـ default: `fetch` مابقاش بيتعمله cache افتراضياً (`no-store`)، و `cookies()` و `headers()` و `searchParams` بقوا async. Next.js 16 بيقدم `use cache` directive للتحكم الأدق.",
        "Next.js 15 changed the default: `fetch` is no longer cached by default (`no-store`), and `cookies()`, `headers()` and `searchParams` became async. Next.js 16 introduces the `use cache` directive for finer control.",
      ),
      warn(
        "أي request بيستخدم `cookies()` أو بيانات خاصة بالمستخدم لازم مايتعملوش shared cache. متحطش `revalidate` على `/me/orders` — المستخدم ممكن يشوف طلبات حد تاني لو الـ cache key مش فيه هويته.",
        "Any request using `cookies()` or user-specific data must not be shared-cached. Do not put `revalidate` on `/me/orders` — a user could see someone else's orders if the cache key lacks identity.",
      ),
      tip(
        "اعمل الـ requests المستقلة بالتوازي: `const [a, b] = await Promise.all([apiFetch(...), apiFetch(...)])` بدل waterfall. والأجزاء البطيئة حطها في `<Suspense>` عشان الصفحة تعمل stream.",
        "Run independent requests in parallel: `const [a, b] = await Promise.all([apiFetch(...), apiFetch(...)])` instead of a waterfall, and wrap slow parts in `<Suspense>` so the page streams.",
      ),
    ]),
    sec('actions', t('Server Actions للـ mutations', 'Server Actions for mutations'), [
      code('tsx', `
        // app/products/new/actions.ts
        'use server';
        import { CreateProduct } from '@shop/contracts';

        export type FormState = { ok: boolean; errors?: Record<string, string[]>; message?: string };

        export async function createProduct(_prev: FormState, formData: FormData): Promise<FormState> {
          const parsed = CreateProduct.safeParse({
            name: formData.get('name'),
            priceCents: Number(formData.get('priceCents')),
            categoryId: formData.get('categoryId'),
          });
          if (!parsed.success) return { ok: false, errors: parsed.error.flatten().fieldErrors };

          const res = await fetch(process.env.API_URL + '/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Bearer ' + (await getAccessToken()) },
            body: JSON.stringify(parsed.data),
          });
          if (res.status === 422) return { ok: false, errors: (await res.json()).errors };
          if (!res.ok) return { ok: false, message: 'Could not create the product' };

          revalidateTag('products');
          redirect('/products');
        }

        // app/products/new/ProductForm.tsx
        'use client';
        export function ProductForm() {
          const [state, action, pending] = useActionState(createProduct, { ok: false });
          return (
            <form action={action}>
              <input name="name" />
              {state.errors?.name && <p role="alert">{state.errors.name[0]}</p>}
              <input name="priceCents" type="number" />
              {state.errors?.priceCents && <p role="alert">{state.errors.priceCents[0]}</p>}
              {state.message && <p role="alert">{state.message}</p>}
              <button disabled={pending}>{pending ? 'Saving…' : 'Create'}</button>
            </form>
          );
        }
      `, {
        notes: [
          ['2', '`use server` بيحول كل exported function لـ endpoint بيتنادى من الـ client. اعتبرها public API.', '`use server` turns every exported function into a client-callable endpoint. Treat it as a public API.'],
          ['8-13', 'لازم validation جوه الـ action — الـ FormData جاي من المستخدم.', 'Validate inside the action — FormData comes from the user.'],
          ['20', 'أخطاء 422 من الـ backend (Express أو Laravel) بترجع لنفس الفورم.', '422 errors from the backend (Express or Laravel) flow back to the same form.'],
          ['23', '`revalidateTag` بيمسح الـ cache بتاع كل fetch عليه tag `products`.', '`revalidateTag` purges every fetch tagged `products`.'],
          ['29', '`useActionState` (React 19) بيدي الـ state والـ pending.', '`useActionState` (React 19) provides state and pending.'],
        ],
      }),
      warn(
        "Server Action = POST endpoint حقيقي. لازم تعمل authentication و authorization جواه، حتى لو الزرار مستخبي عن المستخدمين العاديين في الـ UI.",
        "A Server Action is a real POST endpoint. Authenticate and authorise inside it, even if the button is hidden from regular users in the UI.",
      ),
    ]),
    sec('bff', t('الـ BFF: auth وتوكنات مخفية', 'The BFF: auth and hidden tokens'), [
      p(
        "أقوى ميزة في Next.js قدام API خارجي: إنه يبقى **Backend-for-Frontend**. الـ login بيحصل على Next.js server، اللي بياخد الـ JWT من الـ Express/Laravel API ويحطه في **HttpOnly cookie** على نفس الـ domain. المتصفح عمره ما يشوف التوكن، ومفيش CORS لأن المتصفح بيكلم Next.js بس.",
        "Next.js's strongest feature in front of an external API: it becomes a **Backend-for-Frontend**. Login happens on the Next.js server, which obtains the JWT from the Express/Laravel API and stores it in an **HttpOnly cookie** on the same domain. The browser never sees the token, and there is no CORS because the browser talks only to Next.js.",
      ),
      code('typescript', `
        // app/api/auth/login/route.ts
        export async function POST(req: Request) {
          const body = await req.json();
          const res = await fetch(process.env.API_URL + '/auth/login', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
          });
          if (!res.ok) return Response.json(await res.json(), { status: res.status });
          const { accessToken, refreshToken, expiresIn } = await res.json();
          const jar = await cookies();
          const base = { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/' };
          jar.set('access_token', accessToken, { ...base, maxAge: expiresIn });
          jar.set('refresh_token', refreshToken, { ...base, path: '/api/auth/refresh', maxAge: 60 * 60 * 24 * 14 });
          return new Response(null, { status: 204 });
        }

        // app/api/bff/[...path]/route.ts — client components call /api/bff/products?q=...
        async function proxy(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
          const { path } = await params;
          const url = new URL(req.url);
          const token = (await cookies()).get('access_token')?.value;
          const upstream = await fetch(process.env.API_URL + '/' + path.join('/') + url.search, {
            method: req.method,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
            body: ['GET', 'HEAD'].includes(req.method) ? undefined : await req.text(),
          });
          return new Response(upstream.body, { status: upstream.status, headers: { 'Content-Type': upstream.headers.get('Content-Type') ?? 'application/json' } });
        }
        export { proxy as GET, proxy as POST, proxy as PATCH, proxy as DELETE };
      `, {
        notes: [
          ['11-12', 'التوكنين في HttpOnly cookies؛ الـ refresh token محصور في path الـ refresh.', 'Both tokens in HttpOnly cookies; the refresh token is scoped to the refresh path.'],
          ['20', 'الـ catch-all route بيعدي أي path للـ backend ويضيف التوكن.', 'The catch-all route forwards any path to the backend and adds the token.'],
          ['26', 'بنعمل stream للـ body زي ما هو من غير ما نعمله parse.', 'We stream the body through as-is without parsing it.'],
        ],
      }),
      info(
        "لو الـ backend Laravel بـ Sanctum، تقدر تستخدم API tokens من Next.js server (BFF) بدل SPA cookies، لأن Next.js server هو اللي بيكلم Laravel. وبدائل جاهزة: Auth.js أو Better Auth.",
        "If the backend is Laravel with Sanctum, use API tokens from the Next.js server (BFF) instead of SPA cookies, since the Next.js server is what calls Laravel. Ready-made alternatives: Auth.js or Better Auth.",
      ),
      mistake(
        "proxy مفتوح بيعدي أي path لأي host. اتأكد إن الـ upstream ثابت (`API_URL`) ومتسمحش للمستخدم يحدد الـ host — وإلا عملت **SSRF**. وفكر تعمل allowlist للـ paths.",
        "An open proxy forwarding any path to any host. Keep the upstream fixed (`API_URL`) and never let the user choose the host — otherwise you built an **SSRF**. Consider an allowlist of paths.",
      ),
    ]),
    sec('client', t('امتى لسه محتاج TanStack Query؟', 'When do you still need TanStack Query?'), [
      ul(
        ["**Server Components** للعرض الأولي — أسرع first paint ومفيش loading spinners.", "**Server Components** for the initial view — fastest first paint, no loading spinners."],
        ["**TanStack Query** في Client Components للبحث اللحظي، infinite scroll، polling، و optimistic updates — بيكلم `/api/bff/*`.", "**TanStack Query** in Client Components for live search, infinite scroll, polling and optimistic updates — calling `/api/bff/*`."],
        ["تقدر تعمل prefetch على السيرفر وتعمل hydrate للـ client بـ `HydrationBoundary` فالـ client يبدأ بداتا جاهزة.", "You can prefetch on the server and hydrate the client with `HydrationBoundary` so it starts with data."],
      ),
      code('tsx', `
        // app/products/page.tsx (server)
        export default async function Page() {
          const qc = new QueryClient();
          await qc.prefetchQuery({ queryKey: ['products', { page: 1 }], queryFn: () => apiFetch<Page<Product>>('/products?page=1') });
          return (
            <HydrationBoundary state={dehydrate(qc)}>
              <ProductsExplorer />   {/* client component using useQuery with the same key, calling /api/bff/products */}
            </HydrationBoundary>
          );
        }
      `, {
        notes: [
          ['4', 'نفس الـ key اللي الـ client هيستخدمه — مفيش request زيادة أول ما الصفحة تفتح.', 'The same key the client will use — no extra request on first load.'],
        ],
      }),
      h('Express ولا Laravel ورا Next.js؟', 'Express or Laravel behind Next.js?'),
      table(
        ['', t('Express/NestJS', 'Express/NestJS'), 'Laravel'],
        [t('مشاركة الـ types', 'Type sharing'), t('مباشرة (TS monorepo + zod)', 'Direct (TS monorepo + zod)'), t('عن طريق OpenAPI codegen', 'Via OpenAPI codegen')],
        ['Auth', t('JWT من الـ BFF', 'JWT via the BFF'), t('Sanctum API tokens من الـ BFF', 'Sanctum API tokens via the BFF')],
        [t('أخطاء الـ validation', 'Validation errors'), t('شكل بتختاره (Problem Details)', 'A shape you choose (Problem Details)'), t('`{ message, errors }` جاهز', 'Built-in `{ message, errors }`')],
      ),
      best(
        "خلي كل الـ API calls على السيرفر في `lib/api.ts` واحد (`server-only`)، وكل الـ calls من المتصفح تعدي على `/api/bff`. كده التوكنات والـ internal URLs مايظهروش أبداً في الـ bundle.",
        "Keep every server-side API call in one `lib/api.ts` (`server-only`) and route every browser call through `/api/bff`. Tokens and internal URLs never appear in the bundle.",
      ),
      tip(
        "التفاصيل الخاصة بـ Next.js (rendering modes، caching layers) في [[nextjs]]، وناحية الـ backend في [[express]] و [[laravel]].",
        "Next.js specifics (rendering modes, caching layers) are in [[nextjs]], and the backend side in [[express]] and [[laravel]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('في Next.js 15، `fetch` في Server Component من غير options...', 'In Next.js 15, `fetch` in a Server Component with no options is...'),
      options: [t('cached للأبد', 'Cached forever'), t('مش cached (`no-store`) افتراضياً', 'Not cached (`no-store`) by default'), t('cached ساعة', 'Cached for an hour'), t('بيرمي error', 'An error')],
      answer: 1,
      explanation: t('Next.js 15 قلب الـ default؛ لازم تطلب الـ caching صراحة بـ `revalidate` أو `force-cache`.', 'Next.js 15 flipped the default; request caching explicitly with `revalidate` or `force-cache`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه الـ BFF بيلغي مشاكل CORS؟', 'Why does a BFF remove CORS problems?'),
      options: [t('عشان بيعطل CORS', 'It disables CORS'), t('عشان المتصفح بيكلم نفس الـ origin، والسيرفر هو اللي بيكلم الـ API (والسيرفرات مش بتطبق CORS)', 'The browser talks to its own origin and the server calls the API (servers do not enforce CORS)'), t('عشان بيستخدم WebSocket', 'It uses WebSocket'), t('عشان HTTP/2', 'HTTP/2')],
      answer: 1,
      explanation: t('CORS سياسة متصفح بس.', 'CORS is a browser-only policy.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Server Action بيمسح product. لازم تعمل إيه جواه؟', 'A Server Action deletes a product. What must happen inside it?'),
      options: [t('ولا حاجة لو الزرار مستخبي', 'Nothing if the button is hidden'), t('Authentication و authorization و validation', 'Authentication, authorization and validation'), t('`use client`', '`use client`'), t('CORS headers', 'CORS headers')],
      answer: 1,
      explanation: t('أي حد يقدر ينادي الـ action مباشرة.', 'Anyone can invoke the action directly.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Refresh token في الـ BFF', 'Refresh tokens in the BFF'),
      difficulty: 'advanced',
      requirements: [
        t('عدّل الـ proxy: لو الـ upstream رجع 401، اعمل refresh بالـ `refresh_token` cookie وأعد الـ request مرة واحدة', 'Update the proxy: on an upstream 401, refresh using the `refresh_token` cookie and replay once'),
        t('حدث الـ cookies بالتوكنات الجديدة', 'Update the cookies with the new tokens'),
        t('لو الـ refresh فشل امسح الـ cookies ورجع 401', 'If refresh fails, clear the cookies and return 401'),
      ],
      hints: [t('الـ body لازم تقراه مرة واحدة وتخزنه عشان تقدر تعيد الإرسال.', 'Read the body once and keep it so you can resend it.')],
      solution: {
        lang: 'typescript',
        code: `async function proxy(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const url = process.env.API_URL + '/' + path.join('/') + new URL(req.url).search;
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await req.text();
  const jar = await cookies();
  const call = (token?: string) => fetch(url, {
    method: req.method, body,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
  });

  let res = await call(jar.get('access_token')?.value);
  if (res.status === 401 && jar.get('refresh_token')) {
    const r = await fetch(process.env.API_URL + '/auth/refresh', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: jar.get('refresh_token')!.value }),
    });
    if (!r.ok) {
      jar.delete('access_token'); jar.delete('refresh_token');
      return Response.json({ title: 'Session expired' }, { status: 401 });
    }
    const t = await r.json();
    const base = { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/' };
    jar.set('access_token', t.accessToken, { ...base, maxAge: t.expiresIn });
    jar.set('refresh_token', t.refreshToken, { ...base, path: '/api/auth/refresh', maxAge: 1209600 });
    res = await call(t.accessToken);
  }
  return new Response(res.body, { status: res.status, headers: { 'Content-Type': res.headers.get('Content-Type') ?? 'application/json' } });
}`,
      },
      explanation: t(
        "خلي بالك: الـ refresh cookie محصورة في `/api/auth/refresh`، فعشان الـ proxy يشوفها لازم يا توسع الـ path يا تعمل الـ refresh في route منفصل يناديه الـ client. ده trade-off بين الأمان والبساطة — وضحه في الـ code review.",
        "Note: the refresh cookie is scoped to `/api/auth/refresh`, so for the proxy to see it you must either widen the path or perform refresh in a separate route the client calls. It is a security vs simplicity trade-off — call it out in code review.",
      ),
    },
  ],
  interview: [
    {
      q: t('في Next.js، تجيب الداتا في Server Component ولا Client Component؟', 'In Next.js, fetch data in a Server Component or a Client Component?'),
      a: t(
        "الـ default Server Component: أسرع first paint، SEO، الـ secrets على السيرفر، وأقل JS. Client Component (مع TanStack Query) لما الداتا بتتغير بتفاعل المستخدم بسرعة: بحث لحظي، infinite scroll، polling، optimistic UI. وممكن أجمعهم بـ prefetch + HydrationBoundary.",
        "Default to Server Components: faster first paint, SEO, secrets stay server-side, less JS. Client Components (with TanStack Query) when data changes rapidly with interaction: live search, infinite scroll, polling, optimistic UI. Combine them with prefetch + HydrationBoundary.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إيه الـ BFF pattern وليه مفيد مع Next.js؟', 'What is the BFF pattern and why is it useful with Next.js?'),
      a: t(
        "Backend-for-Frontend: طبقة سيرفر مخصصة لـ frontend واحد، بتجمع وتشكل الداتا من APIs كتير وتمسك الـ auth. Next.js بيعمل ده طبيعياً: التوكنات في HttpOnly cookies، مفيش CORS، الـ internal URLs مخفية، وتقدر تعمل aggregation لكذا service في request واحد.",
        "Backend-for-Frontend: a server layer dedicated to one frontend that aggregates and shapes data from many APIs and owns auth. Next.js does this naturally: tokens in HttpOnly cookies, no CORS, hidden internal URLs, and aggregation of several services into one request.",
      ),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['api-design-react-tanstack-query', 'api-design-interceptors-auth-flow', 'api-design-react-laravel', 'api-design-angular-express-nestjs', 'nextjs', 'express', 'laravel'],
  realWorld: [
    t('Vercel Commerce بيستخدم Server Components تكلم Shopify API مع tags للـ revalidation.', 'Vercel Commerce uses Server Components calling the Shopify API with revalidation tags.'),
    t('شركات كتير بتحط Next.js كـ BFF قدام microservices مكتوبة بـ Go أو Java أو Laravel.', 'Many companies put Next.js as a BFF in front of microservices written in Go, Java or Laravel.'),
  ],
};
export default lesson;
