import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'react-router',
  title: t('الـ Routing بـ React Router', 'Routing with React Router'),
  summary: t(
    'إزاي تبني SPA فيها صفحات كتير بـ React Router v7: nested routes و `Outlet`، الـ params والـ search params، الـ navigation، الـ loaders والـ actions، الـ error boundaries، الـ lazy routes، وحماية الصفحات.',
    'How to build a multi-page SPA with React Router v7: nested routes and `Outlet`, params and search params, navigation, loaders and actions, error boundaries, lazy routes and protected pages.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الداتا والـ State', 'Data and State'),
  prerequisites: ['react-effects-refs', 'react-context-reducer'],
  objectives: [
    t('تفهم الـ client-side routing وليه مايعملش full page reload', 'Understand client-side routing and why it avoids full page reloads'),
    t('تبني route tree بـ `createBrowserRouter` و nested layouts بـ `Outlet`', 'Build a route tree with `createBrowserRouter` and nested layouts with `Outlet`'),
    t('تستخدم `useParams` و `useSearchParams` و `useNavigate` و `NavLink`', 'Use `useParams`, `useSearchParams`, `useNavigate` and `NavLink`'),
    t('تجيب الداتا بـ `loader` وتعدلها بـ `action` و `<Form>`، وتعمل lazy loading وحماية للـ routes', 'Load data with a `loader`, mutate with an `action` and `<Form>`, and add lazy loading and route protection'),
  ],
  sections: [
    sec('what', t('يعني إيه client-side routing؟', 'What is client-side routing?'), [
      p(
        "بص، في موقع تقليدي كل لينك بيطلب HTML جديد من السيرفر والصفحة كلها بتتحمل من الأول. في SPA الـ HTML بيتحمل مرة واحدة، ولما تدوس لينك الـ router بيعمل `history.pushState` عشان يغير الـ URL، وبيعرض الـ component المناسب — من غير reload. زي ما تكون في مطعم والجرسون بيغير الطبق قدامك بدل ما يخليك تقوم تدخل مطعم تاني.",
        "On a traditional site every link requests new HTML from the server and the whole page reloads. In a SPA the HTML loads once; clicking a link makes the router call `history.pushState` to change the URL and render the matching component — no reload. Like a waiter swapping the dish in front of you instead of making you walk into another restaurant.",
      ),
      diagram(`
        sequenceDiagram
          participant U as User
          participant L as Link
          participant R as Router
          participant H as History API
          U->>L: click /restaurants/12
          L->>R: navigate('/restaurants/12')
          R->>H: pushState
          R->>R: match routes, run loader
          R-->>U: render RestaurantPage, no reload
      `, t('اللي بيحصل لما تدوس `<Link>`', 'What happens when you click a `<Link>`')),
      version(
        "React Router v7: `react-router-dom` اتدمج في `react-router` (استورد كل حاجة من `react-router`، و `RouterProvider` من `react-router/dom`). وفيه 3 modes: Declarative (`<BrowserRouter>`)، Data (`createBrowserRouter`)، و Framework (اللي كان Remix، بـ Vite plugin و SSR). الدرس ده بيركز على الـ Data mode.",
        "React Router v7: `react-router-dom` merged into `react-router` (import everything from `react-router`, and `RouterProvider` from `react-router/dom`). There are 3 modes: Declarative (`<BrowserRouter>`), Data (`createBrowserRouter`) and Framework (formerly Remix, with a Vite plugin and SSR). This lesson focuses on Data mode.",
      ),
      info(
        "لو محتاج SSR و SEO، فكر في [[nextjs|Next.js]] أو الـ Framework mode. React Router في الـ Data mode مناسب للـ dashboards والتطبيقات اللي ورا login.",
        "If you need SSR and SEO, consider [[nextjs|Next.js]] or Framework mode. React Router in Data mode suits dashboards and apps behind a login.",
      ),
    ]),
    sec('route-tree', t('الـ Route tree والـ nested layouts', 'The route tree and nested layouts'), [
      code('tsx', `
        // main.tsx
        import { createBrowserRouter } from 'react-router';
        import { RouterProvider } from 'react-router/dom';
        import { createRoot } from 'react-dom/client';

        const router = createBrowserRouter([
          {
            path: '/',
            Component: RootLayout,
            ErrorBoundary: RootError,
            children: [
              { index: true, Component: Home },
              { path: 'restaurants', Component: RestaurantList },
              { path: 'restaurants/:id', Component: RestaurantPage },
              {
                path: 'account',
                Component: AccountLayout,
                children: [
                  { index: true, Component: Profile },
                  { path: 'orders', Component: Orders },
                ],
              },
              { path: '*', Component: NotFound },
            ],
          },
        ]);

        createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />);
      `, {
        notes: [
          [9, 'أي error في أي route تحت ده (render أو loader) بيظهر هنا بدل ما الصفحة كلها تبيض.', 'Any error in a route below (render or loader) shows here instead of a blank page.'],
          [12, '`index: true` = الـ child اللي بيظهر لما الـ URL يبقى الـ parent بالظبط (`/`).', '`index: true` = the child shown when the URL is exactly the parent (`/`).'],
          [14, '`:id` = dynamic segment، بيتقرا بـ `useParams`.', '`:id` = a dynamic segment, read with `useParams`.'],
          [22, '`*` = أي حاجة ماتطابقتش — صفحة 404.', '`*` = anything unmatched — a 404 page.'],
        ],
      }),
      code('tsx', `
        import { Outlet, NavLink, Link } from 'react-router';

        function RootLayout() {
          return (
            <>
              <header>
                <Link to="/">Akla</Link>
                <nav>
                  <NavLink to="/restaurants" className={({ isActive }) => (isActive ? 'active' : '')}>
                    Restaurants
                  </NavLink>
                  <NavLink to="/account">My account</NavLink>
                </nav>
              </header>
              <main>
                <Outlet />
              </main>
            </>
          );
        }
      `, {
        notes: [
          [9, '`NavLink` بيعرف لو هو الـ route الحالي — مثالي للـ menu.', '`NavLink` knows whether it is the current route — ideal for menus.'],
          [16, '`<Outlet />` = المكان اللي الـ child route هيتعرض فيه. الـ header بيفضل ثابت.', '`<Outlet />` = where the child route renders. The header stays put.'],
        ],
      }),
      mistake(
        "تستخدم `<a href=\"/restaurants\">` جوه الـ SPA. كده بتعمل full reload وبتخسر الـ state كله. استخدم `<Link to>`.",
        "Using `<a href=\"/restaurants\">` inside the SPA. That triggers a full reload and loses all state. Use `<Link to>`.",
      ),
    ]),
    sec('hooks', t('الـ params والـ search params والـ navigation', 'Params, search params and navigation'), [
      code('tsx', `
        import { useParams, useSearchParams, useNavigate } from 'react-router';

        function RestaurantList() {
          const [searchParams, setSearchParams] = useSearchParams();
          const cuisine = searchParams.get('cuisine') ?? 'all';
          const page = Number(searchParams.get('page') ?? 1);

          return (
            <>
              <select
                value={cuisine}
                onChange={(e) => setSearchParams({ cuisine: e.target.value, page: '1' })}
              >
                <option value="all">All</option>
                <option value="egyptian">Egyptian</option>
                <option value="syrian">Syrian</option>
              </select>
              <button onClick={() => setSearchParams((prev) => { prev.set('page', String(page + 1)); return prev; })}>
                Next page
              </button>
            </>
          );
        }

        function CheckoutButton({ cartId }: { cartId: string }) {
          const navigate = useNavigate();
          async function pay() {
            const order = await placeOrder(cartId);
            navigate(\`/account/orders/\${order.id}\`, { replace: true });
          }
          return <button onClick={pay}>Pay</button>;
        }
      `, {
        notes: [
          [4, 'الفلاتر في الـ URL مش في `useState` — المستخدم يقدر يعمل refresh أو يبعت اللينك ويلاقي نفس النتيجة.', 'Filters live in the URL, not `useState` — users can refresh or share the link and see the same result.'],
          [12, 'الفلتر اتغير؟ رجّع الـ page لـ 1.', 'Filter changed? Reset page to 1.'],
          [29, '`replace: true` عشان زرار Back مايرجعش لصفحة الدفع تاني.', '`replace: true` so Back does not return to the payment page.'],
        ],
      }),
      table(
        ['Hook', t('بيرجع', 'Returns'), t('مثال', 'Example')],
        ['`useParams()`', t('الـ dynamic segments', 'Dynamic segments'), '`/restaurants/:id` → `{ id: \'12\' }`'],
        ['`useSearchParams()`', t('الـ query string + setter', 'Query string + setter'), '`?cuisine=egyptian`'],
        ['`useNavigate()`', t('function للتنقل بالكود', 'A function to navigate in code'), t('بعد submit ناجح', 'After a successful submit')],
        ['`useLocation()`', t('الـ location الحالي (pathname، state)', 'The current location (pathname, state)'), t('analytics، scroll', 'Analytics, scroll')],
        ['`useNavigation()`', t('حالة التنقل (`idle`/`loading`/`submitting`)', 'Navigation state (`idle`/`loading`/`submitting`)'), t('global loading bar', 'A global loading bar')],
      ),
      tip(
        "الـ params دايما `string`. لو محتاج رقم اعمل `Number(id)` واتأكد إنه مش `NaN`.",
        "Params are always `string`. If you need a number, use `Number(id)` and check it is not `NaN`.",
      ),
    ]),
    sec('loaders-actions', t('الـ Loaders والـ Actions: الداتا مع الـ route', 'Loaders and actions: data with the route'), [
      p(
        "المشكلة الكلاسيكية: الـ component يعمل render، وبعدين `useEffect` يعمل fetch، وجواه child يعمل fetch تاني بعد ما يعمل render — **waterfall**. الـ `loader` بيحل ده: الـ router بيبدأ يجيب داتا كل الـ routes المتطابقة **بالتوازي قبل** ما يعمل render.",
        "The classic problem: the component renders, then `useEffect` fetches, then a child fetches again after it renders — a **waterfall**. A `loader` solves this: the router starts fetching data for all matched routes **in parallel, before** rendering.",
      ),
      code('tsx', `
        import { useLoaderData, Form, redirect, useNavigation, type LoaderFunctionArgs, type ActionFunctionArgs } from 'react-router';

        export async function restaurantLoader({ params }: LoaderFunctionArgs) {
          const res = await fetch(\`/api/restaurants/\${params.id}\`);
          if (res.status === 404) throw new Response('Not found', { status: 404 });
          return res.json() as Promise<Restaurant>;
        }

        export async function reviewAction({ request, params }: ActionFunctionArgs) {
          const form = await request.formData();
          const rating = Number(form.get('rating'));
          if (rating < 1 || rating > 5) return { error: 'Rating must be 1-5' };
          await fetch(\`/api/restaurants/\${params.id}/reviews\`, { method: 'POST', body: form });
          return redirect(\`/restaurants/\${params.id}\`);
        }

        export function RestaurantPage() {
          const restaurant = useLoaderData<typeof restaurantLoader>();
          const navigation = useNavigation();
          return (
            <>
              <h1>{restaurant.name}</h1>
              <Form method="post">
                <input name="rating" type="number" min={1} max={5} />
                <button disabled={navigation.state === 'submitting'}>Rate</button>
              </Form>
            </>
          );
        }

        // route config
        { path: 'restaurants/:id', Component: RestaurantPage, loader: restaurantLoader, action: reviewAction }
      `, {
        notes: [
          [5, 'ترمي `Response` 404 → أقرب `ErrorBoundary` يمسكها.', 'Throw a 404 `Response` → the nearest `ErrorBoundary` catches it.'],
          [15, 'بعد الـ action الـ router بيعيد تشغيل الـ loaders تلقائي — الداتا بتتحدث من غير ما تعمل حاجة.', 'After an action the router re-runs loaders automatically — data refreshes with no extra work.'],
          [19, 'الـ type بيتاخد من الـ loader نفسه.', 'The type is inferred from the loader itself.'],
          [24, '`<Form>` بيبعت للـ `action` بتاع الـ route ده بدل ما يعمل full page submit.', '`<Form>` submits to this route\'s `action` instead of a full page submit.'],
        ],
      }),
      code('tsx', `
        import { useRouteError, isRouteErrorResponse } from 'react-router';

        function RootError() {
          const error = useRouteError();
          if (isRouteErrorResponse(error) && error.status === 404) {
            return <h1>This page does not exist</h1>;
          }
          return <h1>Something went wrong. Please try again.</h1>;
        }
      `),
      info(
        "الـ loaders بتحل مشكلة الـ waterfall، بس مابتعملش cache بين الصفحات. في التطبيقات الكبيرة الناس بتجمع الاتنين: الـ loader بينادي `queryClient.ensureQueryData` من TanStack Query ([[react-data-fetching]]).",
        "Loaders fix waterfalls but do not cache across pages. In larger apps people combine both: the loader calls `queryClient.ensureQueryData` from TanStack Query ([[react-data-fetching]]).",
      ),
    ]),
    sec('lazy-protected', t('الـ Lazy routes والصفحات المحمية', 'Lazy routes and protected pages'), [
      code('tsx', `
        const router = createBrowserRouter([
          {
            path: '/',
            Component: RootLayout,
            children: [
              { index: true, Component: Home },
              {
                path: 'admin',
                loader: requireAdmin,
                lazy: () => import('./routes/admin'),
              },
            ],
          },
        ]);

        async function requireAdmin() {
          const user = await getCurrentUser();
          if (!user) throw redirect('/login?next=/admin');
          if (user.role !== 'admin') throw new Response('Forbidden', { status: 403 });
          return null;
        }

        // routes/admin.tsx
        export function Component() { return <AdminDashboard />; }
        export async function loader() { return fetchStats(); }
      `, {
        notes: [
          [10, 'كود الأدمن (charts وجداول تقيلة) بيتحمل في chunk لوحده لما حد يدخل `/admin` بس.', 'Admin code (charts, heavy tables) loads in its own chunk only when someone visits `/admin`.'],
          [17, 'الـ redirect بيحصل **قبل** ما الصفحة تعمل render — مفيش flash للمحتوى المحمي.', 'The redirect happens **before** the page renders — no flash of protected content.'],
        ],
      }),
      warn(
        "حماية الـ routes في الـ frontend = UX بس. أي حد يقدر يفتح DevTools ويشوف الـ JS. الحماية الحقيقية إن الـ API يرجع 401/403 لو مفيش صلاحية.",
        "Frontend route protection = UX only. Anyone can open DevTools and read the JS. Real protection is the API returning 401/403 without permission.",
      ),
      best(
        "خلي الـ state اللي المستخدم ممكن يحب يشاركه أو يرجعله (فلاتر، tab مفتوح، رقم صفحة، modal مفتوح) في الـ URL. ده بيخلي Back و refresh والـ share يشتغلوا صح.",
        "Keep state users may want to share or return to (filters, the open tab, page number, an open modal) in the URL. That makes Back, refresh and sharing work correctly.",
      ),
      ul(
        ["السيرفر (Nginx، Netlify، Vercel) لازم يرجع `index.html` لأي path — وإلا refresh على `/restaurants/12` يرجع 404.", "The server (Nginx, Netlify, Vercel) must return `index.html` for every path — otherwise refreshing `/restaurants/12` returns 404."],
        ["`ErrorBoundary` على الـ root وعلى الأقسام المهمة.", "An `ErrorBoundary` at the root and on important sections."],
        ["Lazy routes للأقسام التقيلة اللي مش كل الناس بتدخلها.", "Lazy routes for heavy sections not every user visits."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`<Outlet />` بيعمل إيه؟', 'What does `<Outlet />` do?'),
      options: [t('بيعمل redirect', 'Redirects'), t('بيعرض الـ child route جوه الـ layout', 'Renders the child route inside the layout'), t('بيعمل fetch', 'Fetches data'), t('بيعرض 404', 'Shows a 404')],
      answer: 1,
      explanation: t('هو الـ placeholder للـ nested route.', 'It is the placeholder for the nested route.'),
      difficulty: 'beginner',
    },
    {
      q: t('فين تحط فلتر نوع الأكل في صفحة قائمة المطاعم؟', 'Where should the cuisine filter of a restaurant list live?'),
      options: [t('`useState`', '`useState`'), t('الـ URL search params', 'URL search params'), t('`localStorage`', '`localStorage`'), t('Redux', 'Redux')],
      answer: 1,
      explanation: t('عشان refresh و Back و share يحافظوا عليه.', 'So refresh, Back and sharing preserve it.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه ميزة الـ `loader` على `useEffect` + `fetch`؟', 'What is the advantage of a `loader` over `useEffect` + `fetch`?'),
      options: [t('مفيش', 'None'), t('بيبدأ الـ fetching قبل الـ render وبالتوازي لكل الـ routes المتطابقة', 'Fetching starts before render and in parallel for all matched routes'), t('بيشتغل على السيرفر دايما', 'Always runs on the server'), t('بيعمل cache دايم', 'Caches permanently')],
      answer: 1,
      explanation: t('بيلغي الـ waterfalls.', 'It eliminates waterfalls.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Refresh على `/restaurants/12` في production رجع 404 من Nginx. السبب؟', 'Refreshing `/restaurants/12` in production returns a 404 from Nginx. Why?'),
      options: [t('الـ route غلط', 'The route is wrong'), t('Nginx بيدور على ملف بالـ path ده بدل ما يرجع `index.html`', 'Nginx looks for a file at that path instead of returning `index.html`'), t('React Router مش شغال', 'React Router is broken'), t('الـ loader فشل', 'The loader failed')],
      answer: 1,
      explanation: t('محتاج `try_files $uri /index.html;`.', 'You need `try_files $uri /index.html;`.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('تطبيق منيو بـ routes متداخلة', 'A menu app with nested routes'),
      difficulty: 'intermediate',
      requirements: [
        t('`/` الرئيسية، `/menu` قائمة الأطباق بفلتر `?category=` في الـ URL', '`/` home, `/menu` dish list with a `?category=` URL filter'),
        t('`/menu/:dishId` تفاصيل الطبق بـ `loader`، و 404 لو مش موجود', '`/menu/:dishId` dish details via a `loader`, with a 404 if missing'),
        t('`/cart` محمية بـ loader بيعمل redirect لـ `/login` لو مفيش user', '`/cart` protected by a loader redirecting to `/login` without a user'),
        t('Root layout فيه `NavLink`s و `ErrorBoundary`', 'A root layout with `NavLink`s and an `ErrorBoundary`'),
      ],
      hints: [t('`throw new Response(\'\', { status: 404 })` جوه الـ loader.', '`throw new Response(\'\', { status: 404 })` inside the loader.')],
      expected: t('التنقل من غير reload، الفلتر بيفضل بعد refresh، `/menu/999` بتعرض صفحة 404 من الـ ErrorBoundary، و `/cart` بتحول للـ login.', 'Navigation without reloads, the filter survives a refresh, `/menu/999` shows a 404 from the ErrorBoundary, and `/cart` redirects to login.'),
      solution: {
        lang: 'tsx',
        code: `import { createBrowserRouter, Outlet, NavLink, Link, useLoaderData, useSearchParams,
  useRouteError, isRouteErrorResponse, redirect, type LoaderFunctionArgs } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { createRoot } from 'react-dom/client';

async function dishLoader({ params }: LoaderFunctionArgs) {
  const res = await fetch(\`/api/dishes/\${params.dishId}\`);
  if (!res.ok) throw new Response('Not found', { status: res.status });
  return res.json() as Promise<{ id: string; name: string; price: number }>;
}

async function requireUser() {
  const me = await fetch('/api/me');
  if (me.status === 401) throw redirect('/login?next=/cart');
  return me.json();
}

function Root() {
  return (
    <>
      <nav>
        <NavLink to="/" end>Home</NavLink> <NavLink to="/menu">Menu</NavLink> <NavLink to="/cart">Cart</NavLink>
      </nav>
      <Outlet />
    </>
  );
}

function RootError() {
  const err = useRouteError();
  if (isRouteErrorResponse(err) && err.status === 404) return <h1>Not found</h1>;
  return <h1>Unexpected error</h1>;
}

function Menu() {
  const [sp, setSp] = useSearchParams();
  const category = sp.get('category') ?? 'all';
  return (
    <>
      <select value={category} onChange={(e) => setSp({ category: e.target.value })}>
        <option value="all">All</option><option value="grills">Grills</option><option value="desserts">Desserts</option>
      </select>
      <DishList category={category} />
    </>
  );
}

function Dish() {
  const dish = useLoaderData<typeof dishLoader>();
  return <h1>{dish.name} — {dish.price} EGP <Link to="/menu">Back</Link></h1>;
}

const router = createBrowserRouter([
  {
    path: '/', Component: Root, ErrorBoundary: RootError,
    children: [
      { index: true, Component: () => <h1>Welcome</h1> },
      { path: 'menu', Component: Menu },
      { path: 'menu/:dishId', Component: Dish, loader: dishLoader },
      { path: 'cart', Component: Cart, loader: requireUser },
      { path: '*', Component: () => <h1>Not found</h1> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />);`,
      },
      explanation: t(
        'الفلتر في الـ URL عشان يفضل بعد refresh. الـ loader بيرمي `Response` بالـ status فالـ ErrorBoundary يفرق بين 404 وأي error تاني. الـ `requireUser` loader بيعمل redirect قبل الـ render فمفيش flash. و `end` على لينك الـ Home عشان مايبقاش active في كل الصفحات.',
        'The filter lives in the URL to survive refreshes. The loader throws a `Response` with a status so the ErrorBoundary can tell a 404 from other errors. The `requireUser` loader redirects before render, so there is no flash. `end` on the Home link stops it being active on every page.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي الـ client-side routing بيشتغل من غير reload؟', 'How does client-side routing work without reloads?'),
      a: t(
        '`<Link>` بيمنع الـ default behavior بتاع الـ `<a>` وبينادي `history.pushState` عشان يغير الـ URL. الـ router بيسمع للتغيير (وللـ `popstate` لما تدوس Back)، بيطابق الـ URL مع الـ route tree، بيشغل الـ loaders، ويعمل render للـ components المتطابقة. السيرفر لازم يرجع `index.html` لكل الـ paths عشان الـ deep links و refresh يشتغلوا.',
        '`<Link>` prevents the `<a>` default and calls `history.pushState` to change the URL. The router listens for changes (and `popstate` on Back), matches the URL against the route tree, runs loaders and renders the matched components. The server must return `index.html` for every path so deep links and refresh work.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('إزاي تحمي route في SPA؟ وهل ده كفاية؟', 'How do you protect a route in a SPA? Is it enough?'),
      a: t(
        'بـ loader بيتحقق من المستخدم ويرمي `redirect(\'/login\')` قبل الـ render (أحسن من component بيعمل redirect في `useEffect` لأنه مفيش flash). بس ده UX بس: الكود كله على الـ client. الحماية الحقيقية في الـ API اللي لازم يرجع 401/403.',
        'With a loader that checks the user and throws `redirect(\'/login\')` before render (better than a component redirecting in `useEffect`, since there is no flash). But that is UX only: all code is on the client. Real protection is the API returning 401/403.',
      ),
      level: 'junior',
      kind: 'scenario',
    },
    {
      q: t('React Router ولا Next.js؟', 'React Router or Next.js?'),
      a: t(
        'React Router (Data mode) لـ SPA ورا login (dashboards، أدوات داخلية) اللي مش محتاجة SEO وممكن تتخدم static. Next.js (أو React Router Framework mode) لما تحتاج SSR/SSG للـ SEO وسرعة أول تحميل، أو Server Components و Server Actions.',
        'React Router (Data mode) for SPAs behind a login (dashboards, internal tools) that need no SEO and can be served statically. Next.js (or React Router Framework mode) when you need SSR/SSG for SEO and first-load speed, or Server Components and Server Actions.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['react-data-fetching', 'react-suspense-errors', 'react-performance', 'nextjs', 'angular'],
  realWorld: [
    t('لوحات تحكم المطاعم وتطبيقات الـ CRM الداخلية مبنية كـ SPA بـ React Router و lazy routes لكل قسم.', 'Restaurant dashboards and internal CRMs are built as SPAs with React Router and lazy routes per section.'),
    t('صفحات البحث في المتاجر بتحط الفلاتر والترتيب في الـ search params عشان اللينك يتشارك.', 'Store search pages keep filters and sorting in search params so links are shareable.'),
  ],
};

export default lesson;
