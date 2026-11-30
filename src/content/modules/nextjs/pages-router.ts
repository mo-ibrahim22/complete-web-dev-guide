import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 13. nextjs-pages-router-legacy
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-pages-router-legacy',
    title: t('الـ Pages Router: نظرة عامة والـ migration للـ App Router', 'The Pages Router: Overview and Migrating to the App Router'),
    summary: t(
      'إزاي الـ Pages Router بيشتغل (`pages/`، `_app`، `getStaticProps`، `getServerSideProps`، `getStaticPaths`، API routes) عشان تقدر تشتغل على المشاريع القديمة، وإزاي كل حاجة فيه بتقابل حاجة في الـ App Router، وإزاي تعمل migration تدريجي.',
      'How the Pages Router works (`pages/`, `_app`, `getStaticProps`, `getServerSideProps`, `getStaticPaths`, API routes) so you can work on existing projects, how each piece maps to the App Router, and how to migrate incrementally.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: t('الإنتاج', 'Production'),
    prerequisites: ['nextjs-data-fetching', 'nextjs-route-handlers-proxy'],
    objectives: [
      t('تقرا مشروع Pages Router وتفهم الـ data fetching functions بتاعته', 'Read a Pages Router project and understand its data fetching functions'),
      t('تربط SSR و SSG و ISR و CSR بالـ APIs القديمة والجديدة', 'Map SSR, SSG, ISR and CSR to both the old and new APIs'),
      t('تفرق بين API routes في `pages/api` و Route Handlers في `app`', 'Distinguish `pages/api` API routes from `app` Route Handlers'),
      t('تخطط migration تدريجي route بـ route', 'Plan an incremental, route-by-route migration'),
    ],
    sections: [
      sec('why-learn', t('ليه تتعلمه لو هو legacy؟', 'Why learn it if it is legacy?'), [
        p(
          "بص، الـ App Router هو الـ default والمستقبل من Next.js 13.4، وكل الـ features الجديدة (Server Components، Server Actions، Cache Components) فيه بس. بس الـ Pages Router لسه **supported** ومش deprecated، وفيه آلاف المشاريع في الشركات شغالة بيه. أول تاسك ليك في شغلانة جديدة ممكن جدا يبقى bug في `getServerSideProps`. عشان كده لازم تعرف تقراه.",
          "The App Router has been the default and the future since Next.js 13.4, and every new feature (Server Components, Server Actions, Cache Components) is App Router only. But the Pages Router is still **supported**, not deprecated, and thousands of company projects run on it. Your first ticket at a new job may well be a bug in `getServerSideProps`. So you need to be able to read it.",
        ),
        version(
          "الدرس ده بيشرح الـ Pages Router كـ legacy للمشاريع الموجودة. لأي مشروع جديد استخدم الـ App Router (الدرس [[nextjs-intro]]).",
          "This lesson covers the Pages Router as legacy for existing projects. For any new project use the App Router (see [[nextjs-intro]]).",
        ),
        code('text', `
          pages/
          ├── _app.tsx              # wraps every page (global CSS, providers, layout)
          ├── _document.tsx         # custom <html>/<body> markup, server-only
          ├── 404.tsx               # custom not-found page
          ├── index.tsx             # /
          ├── about.tsx             # /about
          ├── restaurants/
          │   ├── index.tsx         # /restaurants
          │   └── [slug].tsx        # /restaurants/:slug
          └── api/
              └── orders.ts         # /api/orders  (API route)
        `, {
          notes: [
            [2, '`_app` بيقابل الـ root `layout.tsx`، بس مفيش nested layouts جاهزة.', '`_app` corresponds to the root `layout.tsx`, but there are no built-in nested layouts.'],
            [5, 'لاحظ: كل **ملف** route — مش فولدر + `page.tsx`.', 'Note: each **file** is a route — not a folder + `page.tsx`.'],
          ],
        }),
        info(
          "كل component في `pages/` هو **Client Component** بمعنى الـ App Router: بيعمل render على السيرفر للـ HTML وبعدين بيتعمله hydrate بالكامل في المتصفح. مفيش Server Components هنا.",
          "Every component in `pages/` is a **Client Component** in App Router terms: it renders HTML on the server and then fully hydrates in the browser. There are no Server Components here.",
        ),
      ]),
      sec('data-fetching', t('الـ Data fetching: تلات functions', 'Data fetching: three functions'), [
        p(
          "في الـ Pages Router الصفحة نفسها مابتعملش fetch. بتعمل export لـ function خاصة بتشتغل على السيرفر وترجع `props`، و Next بيديها للـ component. نوع الـ function هو اللي بيحدد الـ rendering strategy.",
          "In the Pages Router the page itself does not fetch. It exports a special function that runs on the server and returns `props`, which Next passes to the component. The type of function decides the rendering strategy.",
        ),
        code('tsx', `
          // pages/restaurants/[slug].tsx — SSG + ISR
          import type { GetStaticPaths, GetStaticProps, InferGetStaticPropsType } from 'next';

          export const getStaticPaths: GetStaticPaths = async () => {
            const top = await db.restaurant.findMany({ take: 100, orderBy: { orders: 'desc' } });
            return {
              paths: top.map((r) => ({ params: { slug: r.slug } })),
              fallback: 'blocking',
            };
          };

          export const getStaticProps = (async ({ params }) => {
            const r = await db.restaurant.findUnique({ where: { slug: params!.slug as string } });
            if (!r) return { notFound: true };
            return { props: { restaurant: JSON.parse(JSON.stringify(r)) }, revalidate: 60 };
          }) satisfies GetStaticProps;

          export default function RestaurantPage({ restaurant }: InferGetStaticPropsType<typeof getStaticProps>) {
            return <h1>{restaurant.name}</h1>;
          }
        `, {
          notes: [
            [4, '`getStaticPaths` = `generateStaticParams` في الـ App Router.', '`getStaticPaths` = `generateStaticParams` in the App Router.'],
            [8, '`blocking`: أي slug مش متولد يتعمل SSR أول مرة ويتخزن. `false` = 404. `true` = يعرض fallback UI.', '`blocking`: an ungenerated slug is SSR-ed the first time, then stored. `false` = 404. `true` = shows a fallback UI.'],
            [15, 'الـ props لازم تبقى JSON-serializable — `Date` بتعمل error، عشان كده الـ hack ده شائع.', 'Props must be JSON-serializable — a `Date` throws, hence this common hack.'],
            [15, '`revalidate: 60` = ISR: الصفحة تتجدد في الخلفية بعد 60 ثانية.', '`revalidate: 60` = ISR: the page regenerates in the background after 60 seconds.'],
          ],
        }),
        code('tsx', `
          // pages/dashboard/orders.tsx — SSR on every request
          import type { GetServerSideProps } from 'next';

          export const getServerSideProps: GetServerSideProps = async ({ req, res, query }) => {
            const session = await getSession(req.cookies.session);
            if (!session) return { redirect: { destination: '/login', permanent: false } };

            res.setHeader('Cache-Control', 'private, no-store');
            const page = Number(query.page ?? 1);
            const orders = await getOrders(session.userId, page);
            return { props: { orders, page } };
          };

          export default function Orders({ orders, page }: { orders: Order[]; page: number }) {
            return <OrdersTable orders={orders} page={page} />;
          }
        `, {
          notes: [
            [4, 'عندك `req` و `res` بتوع Node مباشرة — عكس الـ App Router اللي بيستخدم `cookies()` و `headers()`.', 'You get Node\'s `req` and `res` directly — unlike the App Router\'s `cookies()` and `headers()`.'],
            [6, 'الـ redirect والـ notFound بيترجعوا كـ objects مش بيترموا.', 'Redirects and notFound are returned as objects, not thrown.'],
          ],
        }),
        diagram(`
          flowchart TD
            Q{"When is the data known?"} -->|"at build, rarely changes"| SSG["SSG: getStaticProps"]
            Q -->|"changes every few minutes"| ISR["ISR: getStaticProps + revalidate"]
            Q -->|"per request / per user"| SSR["SSR: getServerSideProps"]
            Q -->|"after load, user-specific, SEO not needed"| CSR["CSR: useEffect / SWR in the component"]
        `, t('اختيار الـ rendering strategy في الـ Pages Router', 'Choosing a rendering strategy in the Pages Router')),
        mistake(
          "تعمل `fetch('http://localhost:3000/api/orders')` من جوه `getServerSideProps`. ده hop على الشبكة لسيرفرك نفسه من غير لازمة — نادي الـ function أو الـ DB مباشرة.",
          "Calling `fetch('http://localhost:3000/api/orders')` inside `getServerSideProps`. That is a pointless network hop to your own server — call the function or DB directly.",
        ),
      ]),
      sec('mapping', t('كل حاجة قديمة بتقابل إيه في الجديد', 'How every old piece maps to the new'), [
        table(
          ['Pages Router', 'App Router'],
          ['`pages/about.tsx`', '`app/about/page.tsx`'],
          ['`_app.tsx` + `_document.tsx`', t('`app/layout.tsx` (root) + nested layouts', '`app/layout.tsx` (root) + nested layouts')],
          ['`getStaticProps`', t('`async` Server Component + cache (`use cache` / `force-static`)', '`async` Server Component + caching (`use cache` / `force-static`)')],
          ['`getStaticProps` + `revalidate`', t('`revalidate` / `cacheLife` / `revalidateTag`', '`revalidate` / `cacheLife` / `revalidateTag`')],
          ['`getServerSideProps`', t('`async` Server Component (dynamic)', '`async` Server Component (dynamic)')],
          ['`getStaticPaths`', '`generateStaticParams`'],
          ['`next/head`', t('`metadata` / `generateMetadata`', '`metadata` / `generateMetadata`')],
          ['`next/router` (`useRouter`)', t('`next/navigation` (`useRouter`، `usePathname`، `useSearchParams`)', '`next/navigation` (`useRouter`, `usePathname`, `useSearchParams`)')],
          ['`pages/api/*.ts` (`req`, `res`)', t('`app/**/route.ts` (Web `Request`/`Response`)', '`app/**/route.ts` (Web `Request`/`Response`)')],
          ['`pages/404.tsx`, `pages/500.tsx`', '`not-found.tsx`, `error.tsx`, `global-error.tsx`'],
          [t('API route لـ form', 'An API route for a form'), 'Server Action'],
        ),
        code('typescript', `
          // pages/api/orders.ts — legacy API route (Node-style)
          import type { NextApiRequest, NextApiResponse } from 'next';

          export default async function handler(req: NextApiRequest, res: NextApiResponse) {
            if (req.method !== 'POST') {
              res.setHeader('Allow', 'POST');
              return res.status(405).end();
            }
            const order = await createOrder(req.body);
            res.status(201).json(order);
          }

          // app/api/orders/route.ts — App Router equivalent
          export async function POST(req: Request) {
            const order = await createOrder(await req.json());
            return Response.json(order, { status: 201 });
          }
        `, {
          notes: [
            [4, 'handler واحد لكل الـ methods وإنت اللي بتفرق بـ `req.method`.', 'One handler for all methods; you branch on `req.method` yourself.'],
            [9, '`req.body` متعمله parse تلقائي (body parser).', '`req.body` is parsed automatically (body parser).'],
            [14, 'في الجديد: export لكل method، والـ 405 تلقائي للباقي.', 'In the new one: one export per method, with automatic 405 for the rest.'],
          ],
        }),
        warn(
          "`useRouter` من `next/router` و `useRouter` من `next/navigation` **مختلفين**. القديم فيه `router.query` و `router.pathname` و events؛ الجديد مفيهوش. لو استوردت الغلط في الـ App Router هتاخد error \"NextRouter was not mounted\".",
          "`useRouter` from `next/router` and `useRouter` from `next/navigation` are **different**. The old one has `router.query`, `router.pathname` and events; the new one does not. Importing the wrong one in the App Router throws \"NextRouter was not mounted\".",
        ),
      ]),
      sec('migration', t('الـ Migration التدريجي', 'Incremental migration'), [
        p(
          "الخبر الحلو إن الـ `app` و `pages` يقدروا يعيشوا مع بعض في نفس المشروع. فمش محتاج rewrite كامل: تنقل route بـ route، وكل route بيتخدم من مكان واحد بس.",
          "The good news is `app` and `pages` can coexist in one project. No full rewrite needed: move route by route, with each route served from exactly one place.",
        ),
        ol(
          ["حدث Next.js و React للنسخة الأخيرة وشغل الـ codemods (`npx @next/codemod@latest upgrade`).", "Upgrade Next.js and React to the latest versions and run the codemods (`npx @next/codemod@latest upgrade`)."],
          ["اعمل `app/layout.tsx` بنفس محتوى `_app` و `_document` (CSS عام، providers، `<html lang dir>`).", "Create `app/layout.tsx` with the contents of `_app` and `_document` (global CSS, providers, `<html lang dir>`)."],
          ["ابدأ بصفحات بسيطة (about، static pages)، وبعدين الصفحات اللي بتعمل SSG، وفي الآخر الـ dashboard.", "Start with simple pages (about, static pages), then SSG pages, and the dashboard last."],
          ["لكل صفحة: انقل الكود من `getXProps` لـ `async` Server Component، والأجزاء الـ interactive لـ Client Components صغيرة.", "For each page: move code from `getXProps` into an `async` Server Component, and interactive parts into small Client Components."],
          ["امسح الملف القديم من `pages/` في نفس الـ PR — لو الاتنين موجودين لنفس الـ path الـ build هيفشل.", "Delete the old `pages/` file in the same PR — if both exist for one path the build fails."],
          ["حول الـ API routes اللي بيستخدمها الـ UI بس لـ Server Actions، وسيب اللي بيستخدمها طرف خارجي Route Handlers.", "Convert API routes used only by your UI into Server Actions; keep ones used by external clients as Route Handlers."],
        ),
        code('diff', `
          - // pages/menu.tsx
          - export const getStaticProps = async () => {
          -   const dishes = await getDishes();
          -   return { props: { dishes }, revalidate: 300 };
          - };
          - export default function Menu({ dishes }) {
          -   return <DishList dishes={dishes} />;
          - }
          + // app/menu/page.tsx
          + export const revalidate = 300;
          + export default async function Menu() {
          +   const dishes = await getDishes();
          +   return <DishList dishes={dishes} />;
          + }
        `, {
          notes: [[11, 'الـ fetching بقى جوه الـ component نفسه — مفيش props serialization ولا JS للـ data fetching على الـ client.', 'Fetching now lives in the component itself — no props serialization and no data-fetching JS on the client.']],
        }),
        mistake(
          "تنقل صفحة لـ `app/` وتحط `'use client'` في أولها عشان \"تشتغل زي ما كانت\". كده خسرت أهم ميزة. الصح: الصفحة Server Component، والأجزاء اللي فيها `useState` أو events بس هي اللي client.",
          "Moving a page to `app/` and adding `'use client'` at the top so it \"works like before\". That throws away the main benefit. Correct: the page is a Server Component, and only the parts with `useState` or events are client.",
        ),
        tip(
          "التنقل بين صفحة في `pages/` وصفحة في `app/` بيعمل hard navigation (full page load) مش soft. عشان كده انقل الصفحات اللي بتتنقل بينها كتير مع بعض.",
          "Navigating between a `pages/` page and an `app/` page is a hard navigation (full page load), not a soft one. So migrate pages users frequently move between together.",
        ),
        best(
          "قيس قبل وبعد كل مرحلة: First Load JS في `next build` بيقل عادة بشكل ملحوظ لما الصفحات تبقى Server Components. ده رقم حلو تقنع بيه الفريق يكمل الـ migration.",
          "Measure before and after each phase: First Load JS in `next build` usually drops noticeably once pages become Server Components. That number helps convince the team to finish the migration.",
        ),
        ul(
          ["الـ Pages Router مناسب لسه لـ: مشروع موجود شغال كويس ومفيش وقت للـ migration.", "The Pages Router is still fine for: an existing project that works well with no time to migrate."],
          ["الـ App Router لـ: أي مشروع جديد، أو لما محتاج streaming و Server Components و Server Actions.", "The App Router for: any new project, or when you need streaming, Server Components and Server Actions."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`getServerSideProps` بيقابل إيه في الـ App Router؟', 'What does `getServerSideProps` map to in the App Router?'),
        options: [t('`generateStaticParams`', '`generateStaticParams`'), t('`async` Server Component dynamic', 'A dynamic `async` Server Component'), t('`useEffect`', '`useEffect`'), t('`proxy.ts`', '`proxy.ts`')],
        answer: 1,
        explanation: t('الـ fetching بيحصل جوه الـ component على السيرفر مع كل request.', 'Fetching happens inside the component on the server per request.'),
        difficulty: 'beginner',
      },
      {
        q: t('`fallback: \'blocking\'` في `getStaticPaths` معناها إيه؟', 'What does `fallback: \'blocking\'` in `getStaticPaths` mean?'),
        options: [t('أي path مش متولد يرجع 404', 'Any ungenerated path returns 404'), t('أي path مش متولد يتعمله SSR أول مرة وبعدين يتخزن', 'Any ungenerated path is SSR-ed the first time, then cached'), t('بيوقف الـ build', 'It blocks the build'), t('بيعرض loading', 'It shows a loading state')],
        answer: 1,
        explanation: t('`false` = 404، `true` = fallback UI، `blocking` = SSR وينتظر.', '`false` = 404, `true` = fallback UI, `blocking` = SSR and wait.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ينفع `pages/about.tsx` و `app/about/page.tsx` يبقوا موجودين مع بعض؟', 'Can `pages/about.tsx` and `app/about/page.tsx` coexist?'),
        options: [t('أيوه، الـ app بيكسب', 'Yes, app wins'), t('أيوه، الـ pages بيكسب', 'Yes, pages wins'), t('لأ، الـ build بيفشل بـ conflict', 'No, the build fails with a conflict'), t('بيتعرضوا الاتنين', 'Both render')],
        answer: 2,
        explanation: t('الـ routers ينفع يتعايشوا بس مش على نفس الـ path.', 'The routers can coexist but not on the same path.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الـ props بتاعة `getStaticProps` مينفعش يبقى فيها `Date`؟', 'Why can `getStaticProps` props not contain a `Date`?'),
        options: [t('مش مدعوم في React', 'React does not support it'), t('لأنها بتتعمل serialize لـ JSON عشان تتبعت للـ client', 'They are serialized to JSON to be sent to the client'), t('مشكلة timezone', 'A timezone issue'), t('ينفع عادي', 'They can')],
        answer: 1,
        explanation: t('الـ props بتتحط في `__NEXT_DATA__` كـ JSON للـ hydration.', 'Props are embedded in `__NEXT_DATA__` as JSON for hydration.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حوّل صفحة Pages Router لـ App Router', 'Convert a Pages Router page to the App Router'),
        difficulty: 'intermediate',
        requirements: [
          t('الأصل: `pages/blog/[slug].tsx` فيها `getStaticPaths` (fallback blocking) و `getStaticProps` (revalidate 600) و `next/head` للـ title', 'Original: `pages/blog/[slug].tsx` with `getStaticPaths` (fallback blocking), `getStaticProps` (revalidate 600) and `next/head` for the title'),
          t('اكتب المقابل في `app/blog/[slug]/page.tsx` بنفس السلوك', 'Write the equivalent `app/blog/[slug]/page.tsx` with the same behavior'),
          t('زرار \"Like\" بس هو اللي Client Component', 'Only the "Like" button is a Client Component'),
        ],
        hints: [t('`dynamicParams = true` هو الـ default ويقابل `blocking`.', '`dynamicParams = true` is the default and matches `blocking`.')],
        expected: t('`next build` يعرض `●` للـ route مع الـ paths المتولدة، والـ title صح في الـ HTML.', '`next build` shows `●` for the route with generated paths, and the title is correct in the HTML.'),
        solution: {
          lang: 'tsx',
          code: `// app/blog/[slug]/page.tsx
import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { LikeButton } from './like-button';

export const revalidate = 600;        // = getStaticProps revalidate
export const dynamicParams = true;    // = fallback: 'blocking'

const getPost = cache((slug: string) => db.post.findUnique({ where: { slug } }));

export async function generateStaticParams() {      // = getStaticPaths
  const posts = await db.post.findMany({ select: { slug: true }, take: 50 });
  return posts.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> { // = next/head
  const post = await getPost((await params).slug);
  return { title: post?.title ?? 'Not found' };
}

export default async function PostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();                            // = { notFound: true }
  return (
    <article>
      <h1>{post.title}</h1>
      <p>{post.publishedAt.toLocaleDateString('ar-EG')}</p>
      <div>{post.body}</div>
      <LikeButton postId={post.id} />
    </article>
  );
}

// app/blog/[slug]/like-button.tsx
'use client';
import { useState } from 'react';
export function LikeButton({ postId }: { postId: string }) {
  const [liked, setLiked] = useState(false);
  return <button onClick={() => setLiked(!liked)} data-post={postId}>{liked ? '♥' : '♡'}</button>;
}`,
        },
        explanation: t(
          'كل API قديم ليه مقابل مباشر (موضح في الـ comments). لاحظ إن `Date` بقت تتستخدم عادي لأن مفيش props serialization بين Server Component والـ HTML، والـ JS اللي بيروح للـ client بقى زرار الـ like بس.',
          'Every old API has a direct counterpart (shown in the comments). Note that `Date` now works directly because there is no props serialization between a Server Component and the HTML, and the only client JS shipped is the like button.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق الجوهري بين الـ Pages Router والـ App Router؟', 'What is the fundamental difference between the Pages Router and the App Router?'),
        a: t(
          'في الـ Pages Router كل الصفحة client component بيتعمله hydrate كامل، والداتا بتيجي من functions على مستوى الصفحة (`getServerSideProps`/`getStaticProps`) كـ props متعملها serialize. الـ App Router مبني على React Server Components: الـ fetching جوه أي component، الـ JS بيروح للأجزاء الـ interactive بس، فيه nested layouts و streaming بـ Suspense و Server Actions و caching granular. الاتنين بيتعايشوا في مشروع واحد.',
          'In the Pages Router every page is a fully hydrated client component, and data comes from page-level functions (`getServerSideProps`/`getStaticProps`) as serialized props. The App Router is built on React Server Components: fetching inside any component, JS shipped only for interactive parts, nested layouts, Suspense streaming, Server Actions and granular caching. Both can coexist in one project.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('عندك مشروع Pages Router فيه 200 صفحة. هتعمل migration إزاي؟', 'You have a 200-page Pages Router project. How do you migrate?'),
        a: t(
          'تدريجي مش rewrite: أحدث Next وأعمل root layout مكافئ لـ `_app`/`_document`، أبدأ بالصفحات البسيطة وبعدين الـ SSG، وأخلي الصفحات اللي بيتنقل بينها كتير تتنقل مع بعض عشان الـ hard navigations. كل صفحة Server Component والـ interactive leaves بس client. أحول الـ API routes الداخلية لـ Server Actions. أقيس First Load JS و Web Vitals في كل مرحلة، وأمسح الملف القديم في نفس الـ PR.',
          'Incrementally, not a rewrite: upgrade Next, create a root layout equivalent to `_app`/`_document`, start with simple pages then SSG ones, and move frequently-linked pages together to avoid hard navigations. Each page becomes a Server Component with only interactive leaves on the client. Convert internal API routes to Server Actions. Measure First Load JS and Web Vitals at each phase, and delete the old file in the same PR.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['nextjs-intro', 'nextjs-data-fetching', 'nextjs-route-handlers-proxy', 'nextjs-deployment-performance', 'react'],
    realWorld: [
      t('شركات كبيرة لسه فيها أجزاء Pages Router شغالة جنب App Router أثناء migration بياخد شهور.', 'Large companies still run Pages Router sections alongside the App Router during migrations lasting months.'),
      t('تيكتات الصيانة في المشاريع القديمة غالبا بتبقى في `getServerSideProps` أو `_app`.', 'Maintenance tickets on older projects are often in `getServerSideProps` or `_app`.'),
      t('الـ migration للـ App Router بيقلل الـ JavaScript على الـ client بنسب ملحوظة في الصفحات اللي أغلبها محتوى.', 'Migrating to the App Router noticeably reduces client JavaScript on content-heavy pages.'),
    ],
  },
];
