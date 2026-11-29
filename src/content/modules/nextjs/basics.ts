import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 1. nextjs-intro
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-intro',
    title: t('مقدمة في Next.js', 'Introduction to Next.js'),
    summary: t(
      'يعني إيه Next.js، وإيه اللي بيضيفه فوق React، وإزاي تعمل مشروع جديد وتفهم الـ structure بتاعه، وإيه الفرق بين App Router و Pages Router و Turbopack.',
      'What Next.js is, what it adds on top of React, how to create a project and read its structure, and how the App Router, Pages Router and Turbopack fit in.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['react', 'typescript'],
    objectives: [
      t('تشرح Next.js بيحل أنهي مشاكل في تطبيق React عادي (SPA)', 'Explain which problems of a plain React SPA Next.js solves'),
      t('تقارن بين React و Next.js في الـ routing والـ rendering والـ data fetching والـ SEO', 'Compare React and Next.js across routing, rendering, data fetching and SEO'),
      t('تعمل مشروع بـ `create-next-app` وتعرف كل فولدر وملف بيعمل إيه', 'Create a project with `create-next-app` and know what every folder and file does'),
      t('تفرق بين App Router و Pages Router وتعرف إمتى Turbopack بقى الـ default', 'Distinguish the App Router from the Pages Router and know when Turbopack became the default'),
    ],
    sections: [
      sec('what-is-nextjs', t('يعني إيه Next.js وليه موجود؟', 'What is Next.js and why does it exist?'), [
        p(
          "بص، React لوحده هو **library** للـ UI: بيقولك إزاي ترسم components وتعمل update للـ DOM لما الـ state يتغير. بس مش بيقولك أي حاجة عن الـ routing، ولا إزاي تجيب data من السيرفر، ولا إزاي الصفحة تتعمل على السيرفر عشان Google يشوفها، ولا إزاي تعمل bundle و code splitting. كل ده كنت بتجمعه بإيدك: React Router + Vite/Webpack + React Query + Express منفصل.",
          "React on its own is a **library** for UI: it tells you how to describe components and update the DOM when state changes. It says nothing about routing, how to load data from a server, how to render pages on the server so search engines can read them, or how to bundle and code-split. Traditionally you assembled all of that yourself: React Router + Vite/Webpack + React Query + a separate Express server.",
        ),
        p(
          "Next.js هو **framework** مبني فوق React (من شركة Vercel). يعني بياخد React ويديله: routing بالفولدرات، rendering على السيرفر (SSR / SSG / Streaming)، React Server Components، backend endpoints (Route Handlers) و Server Actions، تحسين الصور والخطوط، و bundler جاهز (Turbopack). تخيلها كده: React هو المطبخ والطباخ الشاطر، و Next.js هو المطعم كله — الكاشير، والصالة، والدليفري، ونظام الطلبات.",
          "Next.js is a **framework** built on top of React (by Vercel). It takes React and adds: folder-based routing, server rendering (SSR / SSG / streaming), React Server Components, backend endpoints (Route Handlers) and Server Actions, image and font optimization, and a preconfigured bundler (Turbopack). Think of React as a great kitchen and chef; Next.js is the whole restaurant — cashier, dining room, delivery and ordering system.",
        ),
        h('المشاكل اللي بيحلها', 'The problems it solves'),
        ul(
          ["**صفحة HTML فاضية**: الـ SPA العادي بيبعت `<div id=\"root\"></div>` فاضي والـ JavaScript هو اللي بيرسم. ده وحش للـ SEO ولأول ما الصفحة تظهر (FCP). Next.js بيبعت HTML جاهز من السيرفر.",
           "**Empty HTML**: a classic SPA ships an empty `<div id=\"root\"></div>` and JavaScript paints everything. That hurts SEO and first paint (FCP). Next.js sends ready HTML from the server."],
          ["**الـ JavaScript الكتير**: كل الـ components بتنزل للمتصفح. مع Server Components، الـ components اللي مش محتاجة تفاعل مش بتبعت ولا سطر JS.",
           "**Too much JavaScript**: every component ships to the browser. With Server Components, non-interactive components send zero JS."],
          ["**الـ data waterfalls**: في SPA الصفحة تحمّل، بعدين `useEffect` يعمل fetch، بعدين child يعمل fetch تاني. في Next.js بتجيب الـ data على السيرفر قريب من الـ database.",
           "**Data waterfalls**: in an SPA the page loads, then `useEffect` fetches, then a child fetches again. In Next.js you fetch on the server, close to the database."],
          ["**الـ config والـ tooling**: مفيش Webpack config تكتبه بإيدك، الـ routing جاهز، والـ TypeScript شغال من الأول.",
           "**Config and tooling**: no hand-written bundler config, routing is built in, TypeScript works out of the box."],
          ["**محتاج backend صغير**: form submit، webhook، BFF — تقدر تعمله جوه نفس المشروع بـ Route Handlers و Server Actions.",
           "**Needing a small backend**: form submissions, webhooks, a BFF — you can build them in the same project with Route Handlers and Server Actions."],
        ),
        diagram(t(`
          flowchart LR
            subgraph SPA["React SPA تقليدي"]
              A1["المتصفح يطلب /"] --> A2["HTML فاضي + bundle.js كبير"]
              A2 --> A3["JS يشتغل ويرسم"]
              A3 --> A4["useEffect يعمل fetch"]
              A4 --> A5["المحتوى يظهر"]
            end
            subgraph NEXT["Next.js App Router"]
              B1["المتصفح يطلب /"] --> B2["السيرفر يجيب الداتا ويرسم Server Components"]
              B2 --> B3["HTML كامل + JS للأجزاء التفاعلية بس"]
              B3 --> B4["المحتوى يظهر فورا ثم hydration"]
            end
        `, `
          flowchart LR
            subgraph SPA["Classic React SPA"]
              A1["Browser requests /"] --> A2["Empty HTML + large bundle.js"]
              A2 --> A3["JS runs and renders"]
              A3 --> A4["useEffect fetches data"]
              A4 --> A5["Content appears"]
            end
            subgraph NEXT["Next.js App Router"]
              B1["Browser requests /"] --> B2["Server fetches data and renders Server Components"]
              B2 --> B3["Full HTML + JS only for interactive parts"]
              B3 --> B4["Content visible immediately, then hydration"]
            end
        `), t('رحلة أول طلب: SPA مقابل Next.js', 'First request journey: SPA vs Next.js')),
        info(
          "React نفسه (من React 19) بقى فيه Server Components و Server Functions كـ features، بس هي محتاجة framework يطبقها (bundler + server + router). Next.js App Router هو أشهر وأنضج تطبيق ليها. عشان كده الـ React docs نفسها بتنصح تبدأ بـ framework زي Next.js.",
          "React itself (since React 19) defines Server Components and Server Functions, but they need a framework to implement them (bundler + server + router). The Next.js App Router is the most widely used and mature implementation, which is why the React docs recommend starting new apps with a framework such as Next.js.",
        ),
      ]),
      sec('react-vs-nextjs', t('React مقابل Next.js', 'React vs Next.js'), [
        p(
          "خلي بالك: Next.js مش بديل لـ React — إنت لسه بتكتب React components، hooks، و JSX. الفرق إن Next.js بيحدد *إزاي* المشروع يتبني ويشتغل. الجدول ده بيلخص الفرق الحقيقي:",
          "Next.js is not a replacement for React — you still write React components, hooks and JSX. The difference is that Next.js decides *how* the application is built and served. This table summarizes the real differences:",
        ),
        table(
          [t('الجانب', 'Aspect'), t('React (SPA مع Vite)', 'React (SPA with Vite)'), 'Next.js (App Router)'],
          [t('الـ Routing', 'Routing'), t('مكتبة خارجية (React Router) وبتعرف الـ routes في كود', 'External library (React Router), routes declared in code'), t('File-based: كل فولدر فيه `page.tsx` = route، مع layouts متداخلة', 'File-based: every folder with `page.tsx` is a route, with nested layouts')],
          [t('الـ Rendering', 'Rendering'), t('CSR بس: المتصفح بيرسم كل حاجة', 'CSR only: the browser renders everything'), t('Server Components + SSR + Static + Streaming + CSR لما تحتاج، لكل route', 'Server Components + SSR + static + streaming + CSR where needed, per route')],
          [t('الـ Data fetching', 'Data fetching'), t('`useEffect` أو TanStack Query من المتصفح', '`useEffect` or TanStack Query from the browser'), t('`async` Server Components بتعمل `await` للـ DB أو API مباشرة، مع caching و revalidation', '`async` Server Components `await` the DB or API directly, with caching and revalidation')],
          [t('الـ Bundling', 'Bundling'), t('Vite / Webpack إنت اللي بتظبطه', 'Vite / Webpack that you configure'), t('Turbopack مدمج، code splitting تلقائي لكل route', 'Built-in Turbopack, automatic per-route code splitting')],
          ['SEO', t('ضعيف من غير SSR: HTML فاضي، والـ meta tags بتتحط بالـ JS', 'Weak without SSR: empty HTML, meta tags set by JS'), t('HTML كامل من السيرفر + Metadata API + `sitemap.ts` و `robots.ts`', 'Full server HTML + Metadata API + `sitemap.ts` and `robots.ts`')],
          [t('قدرات الـ Backend', 'Backend capabilities'), t('مفيش — محتاج server منفصل', 'None — needs a separate server'), t('Route Handlers (`route.ts`)، Server Actions، Proxy/Middleware، وصول مباشر للـ DB', 'Route Handlers (`route.ts`), Server Actions, Proxy/Middleware, direct DB access')],
          [t('الصور والخطوط', 'Images and fonts'), t('يدوي', 'Manual'), t('`next/image` و `next/font` بتحسين تلقائي', '`next/image` and `next/font` with automatic optimization')],
          [t('الـ Deployment', 'Deployment'), t('ملفات static على أي CDN', 'Static files on any CDN'), t('Node server، أو Vercel، أو Docker، أو `output: \'export\'` لـ static بالكامل', 'Node server, Vercel, Docker, or `output: \'export\'` for fully static')],
        ),
        h('إمتى React لوحده يكفي؟', 'When is plain React enough?'),
        ul(
          ["Dashboard داخلي ورا login، مفيش SEO، والـ backend موجود أصلا (Laravel / Express) — SPA بـ Vite ممكن يكون أبسط.",
           "An internal dashboard behind a login, no SEO needs, and an existing backend (Laravel / Express) — a Vite SPA can be simpler."],
          ["Widget بتتحط جوه موقع تاني، أو تطبيق offline-first بيشتغل بالكامل في المتصفح.",
           "A widget embedded in another site, or an offline-first app running entirely in the browser."],
          ["لو عندك موقع محتوى، e-commerce، landing pages، أو أي حاجة SEO والـ performance فيها مهمين — Next.js اختيار أقوى بكتير.",
           "For content sites, e-commerce, landing pages, or anything where SEO and performance matter — Next.js is a much stronger choice."],
        ),
        mistake(
          "تفتكر إن Next.js \"بيلغي\" React أو إن كل حاجة فيه بتتعمل على السيرفر. لأ: الـ hooks زي `useState` شغالة عادي جوه Client Components، و Next.js بيقرر إيه يتعمل فين على حسب إنت كتبت إيه.",
          "Thinking Next.js \"replaces\" React or that everything in it runs on the server. Hooks like `useState` work normally inside Client Components; Next.js decides what runs where based on how you write your components.",
        ),
      ]),
      sec('create-next-app', t('إنشاء مشروع بـ create-next-app', 'Creating a project with create-next-app'), [
        p(
          "أسهل طريقة تبدأ بيها هي `create-next-app`. هيسألك شوية أسئلة، والـ defaults المقترحة (TypeScript، ESLint، Tailwind، App Router، Turbopack، alias `@/*`) هي اللي هنمشي عليها في الموديول ده.",
          "The easiest way to start is `create-next-app`. It asks a few questions; the recommended defaults (TypeScript, ESLint, Tailwind, App Router, Turbopack, the `@/*` alias) are what we use throughout this module.",
        ),
        code('bash', `
          npx create-next-app@latest talabat-clone
          cd talabat-clone
          npm run dev
        `, {
          notes: [
            [1, 'بيعمل مشروع جديد بآخر version. ممكن تستخدم `pnpm create next-app` أو `yarn create next-app` برضه.', 'Scaffolds a new project with the latest version. `pnpm create next-app` or `yarn create next-app` work too.'],
            [3, 'بيشغل الـ dev server (بـ Turbopack) على `http://localhost:3000` مع Fast Refresh.', 'Starts the dev server (with Turbopack) on `http://localhost:3000` with Fast Refresh.'],
          ],
          output: `
            ✔ Would you like to use the recommended Next.js defaults? › Yes, use recommended defaults
            Creating a new Next.js app in /home/dev/talabat-clone.

            ▲ Next.js 16.0.0 (Turbopack)
            - Local:        http://localhost:3000
            ✓ Ready in 1.1s
          `,
        }),
        h('الـ Project structure', 'Project structure'),
        code('text', `
          talabat-clone/
          ├── app/                    # App Router: every route lives here
          │   ├── layout.tsx          # Root layout (required): <html> and <body>
          │   ├── page.tsx            # The "/" route
          │   ├── globals.css
          │   └── favicon.ico
          ├── public/                 # Static files served from "/" as-is
          │   └── logo.svg            # -> http://localhost:3000/logo.svg
          ├── next.config.ts          # Next.js configuration (TypeScript)
          ├── next-env.d.ts           # Generated type references (do not edit)
          ├── tsconfig.json           # Includes the "@/*" path alias
          ├── eslint.config.mjs
          ├── postcss.config.mjs      # Tailwind CSS v4 plugin
          └── package.json
        `, {
          notes: [
            [2, 'قلب المشروع. أي فولدر جوه `app/` ممكن يبقى route، بس مش بيبقى route عام إلا لو فيه `page.tsx` أو `route.ts`.', 'The heart of the project. Any folder in `app/` can become a route, but it is only publicly routable if it contains `page.tsx` or `route.ts`.'],
            [3, 'الـ root layout إجباري ولازم يحتوي على `<html>` و `<body>` — Next.js مش بيضيفهم لوحده.', 'The root layout is mandatory and must render `<html>` and `<body>` — Next.js does not add them for you.'],
            [7, 'أي ملف في `public/` بيتقدم من الـ root URL مباشرة، من غير processing.', 'Anything in `public/` is served from the root URL directly, without processing.'],
            [9, 'من Next.js 15 تقدر تكتب الـ config بـ TypeScript مع type checking.', 'Since Next.js 15 you can write the config in TypeScript with type checking.'],
          ],
        }),
        p(
          "لو اخترت `src/` directory، الفولدر `app/` بيتنقل لـ `src/app/`، والـ config files (`next.config.ts`، `package.json`، `tsconfig.json`) بتفضل في الـ root، و `public/` برضه بيفضل في الـ root. ده مجرد تنظيم — بيفصل كود التطبيق عن ملفات الـ config. المهم تختار واحد: لو `app/` و `src/app/` موجودين مع بعض، Next.js هيتجاهل `src/app/`.",
          "If you choose the `src/` directory, `app/` moves to `src/app/` while config files (`next.config.ts`, `package.json`, `tsconfig.json`) and `public/` stay at the root. It is purely organizational — it separates application code from configuration. Pick one: if both `app/` and `src/app/` exist, Next.js ignores `src/app/`.",
        ),
        code('tsx', `
          import type { Metadata } from 'next';
          import './globals.css';

          export const metadata: Metadata = {
            title: 'Talabat Clone',
            description: 'Order food from your favorite restaurants',
          };

          export default function RootLayout({
            children,
          }: Readonly<{
            children: React.ReactNode;
          }>) {
            return (
              <html lang="en">
                <body>{children}</body>
              </html>
            );
          }
        `, {
          title: t('app/layout.tsx', 'app/layout.tsx'),
          notes: [
            [2, 'الـ global CSS بيتعمله import في الـ root layout عشان يتطبق على كل الصفحات.', 'Global CSS is imported in the root layout so it applies to every page.'],
            ['4-7', 'الـ Metadata API: Next.js بيحول الـ object ده لـ `<title>` و `<meta>` جوه `<head>` على السيرفر — ده من أهم أسباب إن الـ SEO أحسن.', 'The Metadata API: Next.js turns this object into `<title>` and `<meta>` tags in `<head>` on the server — a key reason SEO is better.'],
            [12, '`children` هنا هي الصفحة (أو layout متداخل) اللي المستخدم فاتحها حاليا.', '`children` is the current page (or a nested layout) the user is viewing.'],
            ['15-17', 'لازم الـ root layout يرجع `<html>` و `<body>`.', 'The root layout must return `<html>` and `<body>`.'],
          ],
        }),
        code('tsx', `
          type Restaurant = { id: number; name: string; rating: number };

          export default async function HomePage() {
            const res = await fetch('https://api.example.com/restaurants');
            const restaurants: Restaurant[] = await res.json();

            return (
              <main>
                <h1>Restaurants near you</h1>
                <ul>
                  {restaurants.map((r) => (
                    <li key={r.id}>
                      {r.name} — {r.rating}★
                    </li>
                  ))}
                </ul>
              </main>
            );
          }
        `, {
          title: t('app/page.tsx', 'app/page.tsx'),
          notes: [
            [3, 'الـ component نفسه `async` — ده مسموح بس في Server Components (الـ default في `app/`).', 'The component itself is `async` — only allowed in Server Components (the default in `app/`).'],
            [4, 'الـ fetch بيحصل على السيرفر، فالـ API URL والـ secrets عمرهم ما بيوصلوا للمتصفح.', 'The fetch runs on the server, so the API URL and any secrets never reach the browser.'],
            ['11-15', 'الـ list بتترسم HTML على السيرفر، والمتصفح بيستلمها جاهزة من غير ما ينزل JS للـ component ده.', 'The list is rendered to HTML on the server; the browser receives it ready, with no JS shipped for this component.'],
          ],
          output: `
            <!-- View Source in the browser -->
            <main>
              <h1>Restaurants near you</h1>
              <ul><li>Koshary El Tahrir — 4.8★</li><li>Abou Tarek — 4.7★</li></ul>
            </main>
          `,
        }),
        code('typescript', `
          import type { NextConfig } from 'next';

          const nextConfig: NextConfig = {
            images: {
              remotePatterns: [new URL('https://cdn.example.com/**')],
            },
          };

          export default nextConfig;
        `, {
          title: t('next.config.ts', 'next.config.ts'),
          notes: [
            [1, 'النوع `NextConfig` بيديك autocomplete وبيكشف الـ options الغلط وقت الكتابة.', 'The `NextConfig` type gives autocomplete and flags invalid options as you type.'],
            ['4-6', 'مثال: السماح لـ `next/image` يحسن صور من CDN خارجي معين بس.', 'Example: allow `next/image` to optimize images only from a specific external CDN.'],
          ],
        }),
        h('الـ scripts في package.json', 'package.json scripts'),
        table(
          [t('الأمر', 'Command'), t('بيعمل إيه', 'What it does')],
          ['`next dev`', t('dev server مع Fast Refresh (Turbopack)', 'Dev server with Fast Refresh (Turbopack)')],
          ['`next build`', t('بيعمل production build: بيعمل compile، و prerender للـ static routes، وبيطبع جدول بالـ routes', 'Production build: compiles, prerenders static routes, prints a route table')],
          ['`next start`', t('بيشغل الـ production build على Node server', 'Runs the production build on a Node server')],
        ),
      ]),
      sec('special-files', t('نظرة على الـ special files', 'Special files overview'), [
        p(
          "في الـ App Router، أسماء الملفات ليها معنى. Next.js بيدور على أسماء معينة جوه كل فولدر ويبني منها شجرة React. هنشرح كل واحد بالتفصيل في [[nextjs-routing]] و [[nextjs-special-files]]، بس دي الخريطة:",
          "In the App Router, file names carry meaning. Next.js looks for specific names in each folder and builds a React tree from them. We cover each in detail in [[nextjs-routing]] and [[nextjs-special-files]]; here is the map:",
        ),
        table(
          [t('الملف', 'File'), t('دوره', 'Role')],
          ['`layout.tsx`', t('UI مشترك بيلف الـ segment وكل اللي تحته، وبيفضل mounted بين التنقلات', 'Shared UI wrapping a segment and its children; stays mounted across navigations')],
          ['`page.tsx`', t('الـ UI الخاص بالـ route، وهو اللي بيخلي الفولدر URL عام', 'The route\'s unique UI; makes the folder publicly accessible')],
          ['`loading.tsx`', t('Loading UI فوري (بيلف الصفحة في `<Suspense>`)', 'Instant loading UI (wraps the page in `<Suspense>`)')],
          ['`error.tsx`', t('Error boundary للـ segment (لازم Client Component)', 'Error boundary for the segment (must be a Client Component)')],
          ['`not-found.tsx`', t('الـ UI لما تنادي `notFound()` أو الـ URL مش موجود', 'UI when `notFound()` is called or a URL does not match')],
          ['`global-error.tsx`', t('Error boundary للـ root layout نفسه', 'Error boundary for the root layout itself')],
          ['`template.tsx`', t('زي layout بس بيتعمل له re-mount مع كل تنقل', 'Like a layout but re-mounted on every navigation')],
          ['`route.ts`', t('API endpoint (Route Handler) بـ `GET` / `POST`...', 'API endpoint (Route Handler) exporting `GET` / `POST`...')],
          ['`default.tsx`', t('Fallback لـ parallel route slot', 'Fallback for a parallel route slot')],
          [t('`proxy.ts` (كان `middleware.ts`)', '`proxy.ts` (formerly `middleware.ts`)'), t('كود بيشتغل قبل الـ request ما يوصل للـ route (redirects، auth checks) — في الـ root مش جوه `app/`', 'Runs before a request reaches a route (redirects, auth checks) — at the project root, not inside `app/`')],
        ),
        version(
          "Next.js 16: ملف `middleware.ts` اتغير اسمه لـ `proxy.ts` (والـ function لـ `proxy`) عشان يوضح إنه network boundary قدام التطبيق. `middleware.ts` لسه شغال بس deprecated.",
          "Next.js 16: `middleware.ts` was renamed to `proxy.ts` (and the exported function to `proxy`) to clarify that it is a network boundary in front of the app. `middleware.ts` still works but is deprecated.",
        ),
        tip(
          "فيه كمان metadata files زي `sitemap.ts`، `robots.ts`، `opengraph-image.tsx`، و `icon.png` — Next.js بيحولهم لـ routes وـ tags تلقائي.",
          "There are also metadata files such as `sitemap.ts`, `robots.ts`, `opengraph-image.tsx` and `icon.png` — Next.js turns them into routes and tags automatically.",
        ),
      ]),
      sec('app-vs-pages-router', t('App Router مقابل Pages Router', 'App Router vs Pages Router'), [
        p(
          "Next.js فيه نظامين للـ routing. الـ **Pages Router** (فولدر `pages/`) هو النظام القديم من 2016: كل ملف = صفحة، والـ data بتيجي من `getServerSideProps` / `getStaticProps`، وكل الـ components بتنزل للمتصفح. الـ **App Router** (فولدر `app/`) جه في Next.js 13 ومبني على React Server Components، Suspense، و Streaming.",
          "Next.js has two routing systems. The **Pages Router** (`pages/` folder) is the original system from 2016: each file is a page, data comes from `getServerSideProps` / `getStaticProps`, and every component ships to the browser. The **App Router** (`app/` folder) arrived in Next.js 13 and is built on React Server Components, Suspense and streaming.",
        ),
        table(
          [t('الجانب', 'Aspect'), 'Pages Router (`pages/`)', 'App Router (`app/`)'],
          [t('الـ Components', 'Components'), t('كلها Client Components', 'All Client Components'), t('Server Components افتراضيا، و `\'use client\'` للتفاعل', 'Server Components by default, `\'use client\'` for interactivity')],
          [t('الـ Data fetching', 'Data fetching'), '`getServerSideProps`, `getStaticProps`', t('`async` components + `fetch` / DB مباشرة', '`async` components + `fetch` / direct DB')],
          ['Layouts', t('`_app.tsx` واحد + حيل يدوية', 'One `_app.tsx` + manual patterns'), t('Nested layouts حقيقية بتحافظ على الـ state', 'True nested layouts that preserve state')],
          ['Loading / Error', t('يدوي', 'Manual'), t('`loading.tsx` و `error.tsx` بالفولدر', '`loading.tsx` and `error.tsx` per folder')],
          ['Mutations', t('API routes + fetch من المتصفح', 'API routes + browser fetch'), 'Server Actions'],
          [t('الحالة', 'Status'), t('مدعوم بس legacy', 'Supported but legacy'), t('الموصى بيه لأي مشروع جديد', 'Recommended for all new projects')],
        ),
        p(
          "الاتنين ممكن يعيشوا في نفس المشروع، وده بيسمح بـ migration تدريجي صفحة صفحة. بس ممنوع نفس الـ URL يتعرف في الاتنين. التفاصيل في [[nextjs-pages-router-legacy]].",
          "Both can coexist in one project, enabling incremental page-by-page migration — but the same URL must not be defined in both. Details in [[nextjs-pages-router-legacy]].",
        ),
        mistake(
          "تقرا tutorial قديم وتستخدم `getServerSideProps` أو `import { useRouter } from 'next/router'` جوه `app/`. الـ APIs دي خاصة بالـ Pages Router ومش شغالة في الـ App Router — استخدم `async` components و `next/navigation`.",
          "Following an old tutorial and using `getServerSideProps` or `import { useRouter } from 'next/router'` inside `app/`. Those are Pages Router APIs and do not work in the App Router — use `async` components and `next/navigation`.",
        ),
      ]),
      sec('turbopack', t('Turbopack', 'Turbopack'), [
        p(
          "Turbopack هو الـ bundler اللي Vercel كتبته بـ Rust كبديل لـ Webpack. ميزته الأساسية إنه **incremental**: بيعمل cache لنتيجة كل function على مستوى دقيق جدا، فلما تعدل ملف واحد بيعيد شغل الجزء المتأثر بس. النتيجة: dev server بيقوم أسرع، و Fast Refresh شبه فوري حتى في مشاريع كبيرة.",
          "Turbopack is the Rust-based bundler Vercel built to replace Webpack. Its key property is that it is **incremental**: it caches the result of every function at a very fine granularity, so editing one file recomputes only the affected work. The result is faster dev-server startup and near-instant Fast Refresh, even in large projects.",
        ),
        version(
          "Next.js 15: `next dev --turbo` بقى stable للـ development. الـ production build بـ Turbopack (`next build --turbopack`) كان لسه beta في 15.5.",
          "Next.js 15: `next dev --turbo` became stable for development. Production builds with Turbopack (`next build --turbopack`) were still beta in 15.5.",
        ),
        version(
          "Next.js 16: Turbopack بقى الـ default للـ `next dev` و `next build` الاتنين. لو عندك Webpack config مخصص ولسه محتاجه، شغل بـ `next dev --webpack` / `next build --webpack`.",
          "Next.js 16: Turbopack is the default for both `next dev` and `next build`. If you still need a custom Webpack config, opt out with `next dev --webpack` / `next build --webpack`.",
        ),
        warn(
          "لو المشروع فيه `webpack()` function في `next.config` (مثلا loaders مخصصة)، Turbopack مش هيقراها. لازم تنقلها لـ `turbopack.rules` أو تستخدم `--webpack` مؤقتا.",
          "If your project has a `webpack()` function in `next.config` (e.g. custom loaders), Turbopack ignores it. Migrate it to `turbopack.rules` or temporarily use `--webpack`.",
        ),
      ]),
      sec('version-timeline', t('تاريخ الإصدارات من 13 لـ 16', 'Version timeline 13 to 16'), [
        p(
          "مهم تعرف الـ timeline ده عشان هتقابل tutorials ومشاريع من كل فترة، وكل version غيرت حاجات أساسية (خصوصا الـ caching).",
          "Knowing this timeline matters because you will meet tutorials and codebases from every era, and each version changed fundamentals (especially caching).",
        ),
        diagram(`
          timeline
            title Next.js App Router era
            2022 Oct : Next.js 13 : app directory beta : React Server Components
            2023 May : Next.js 13.4 : App Router stable
            2023 Oct : Next.js 14 : Server Actions stable : Partial Prerendering preview
            2024 Oct : Next.js 15 : React 19 : Async request APIs : fetch not cached by default : Turbopack dev stable
            2025 Oct : Next.js 16 : Turbopack default : Cache Components and use cache : proxy.ts replaces middleware.ts
        `, t('أهم المحطات في تاريخ الـ App Router', 'Key milestones of the App Router era')),
        table(
          [t('الإصدار', 'Version'), t('أهم التغييرات اللي تفرق معاك', 'Changes that matter to you')],
          ['13 / 13.4', t('ظهور `app/` و Server Components و nested layouts و `loading.tsx` / `error.tsx`؛ بقى stable في 13.4', 'Introduced `app/`, Server Components, nested layouts, `loading.tsx` / `error.tsx`; stable in 13.4')],
          ['14', t('Server Actions بقت stable', 'Server Actions became stable')],
          ['15', t('دعم React 19؛ `params` و `searchParams` و `cookies()` و `headers()` بقت async (Promises)؛ `fetch` و GET Route Handlers مش cached افتراضيا؛ `next.config.ts`؛ Turbopack dev stable', 'React 19 support; `params`, `searchParams`, `cookies()`, `headers()` became async (Promises); `fetch` and GET Route Handlers no longer cached by default; `next.config.ts`; Turbopack dev stable')],
          ['16', t('Turbopack default للـ dev والـ build؛ Cache Components (`\'use cache\'`)؛ `proxy.ts`؛ إلغاء الـ sync access لـ `params` نهائيا؛ Node.js 20.9+', 'Turbopack default for dev and build; Cache Components (`\'use cache\'`); `proxy.ts`; synchronous `params` access fully removed; Node.js 20.9+')],
        ),
        version(
          "Next.js 15: أكبر breaking change كان إن الـ caching بقى opt-in بدل opt-out. لو بتقرا كود من Next 14 فيه `fetch` من غير options، كان cached للأبد؛ في 15 مش cached. التفاصيل في [[nextjs-caching-revalidation]].",
          "Next.js 15: the biggest breaking change was that caching became opt-in instead of opt-out. A bare `fetch` in Next 14 code was cached indefinitely; in 15 it is not. Details in [[nextjs-caching-revalidation]].",
        ),
        best(
          "ابدأ أي مشروع جديد بآخر stable version، بالـ App Router، TypeScript، و `src/` لو عايز فصل واضح. ولما تقرا أي مقال، بص على تاريخه والـ version اللي بيتكلم عنها قبل ما تنسخ الكود.",
          "Start new projects on the latest stable version with the App Router, TypeScript, and `src/` if you want clear separation. When reading any article, check its date and target version before copying code.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه أدق وصف للعلاقة بين React و Next.js؟', 'What best describes the relationship between React and Next.js?'),
        options: [
          t('Next.js بديل لـ React بـ syntax مختلف', 'Next.js replaces React with a different syntax'),
          t('Next.js framework مبني فوق React بيضيف routing و server rendering و backend capabilities', 'Next.js is a framework built on React that adds routing, server rendering and backend capabilities'),
          t('Next.js مكتبة CSS لـ React', 'Next.js is a CSS library for React'),
          t('Next.js شغال على السيرفر بس ومفيهوش JavaScript في المتصفح', 'Next.js runs only on the server and ships no browser JavaScript'),
        ],
        answer: 1,
        explanation: t('إنت لسه بتكتب React components؛ Next.js بيحدد إزاي تتبني وتتقدم ويضيف routing و rendering على السيرفر و endpoints.', 'You still write React components; Next.js decides how they are built and served and adds routing, server rendering and endpoints.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه اللي بيخلي فولدر جوه `app/` يبقى URL عام؟', 'What makes a folder inside `app/` a public URL?'),
        options: [
          t('وجود أي ملف `.tsx` فيه', 'Having any `.tsx` file in it'),
          t('وجود `layout.tsx`', 'Having a `layout.tsx`'),
          t('وجود `page.tsx` أو `route.ts`', 'Having a `page.tsx` or `route.ts`'),
          t('تسجيله في `next.config.ts`', 'Registering it in `next.config.ts`'),
        ],
        answer: 2,
        explanation: t('الـ layout لوحده مش بيعمل route. `page.tsx` (UI) أو `route.ts` (API) هما اللي بيخلوا الـ segment قابل للوصول.', 'A layout alone does not create a route. `page.tsx` (UI) or `route.ts` (API) make the segment reachable.'),
        difficulty: 'beginner',
      },
      {
        q: t('في Next.js 16، إيه الـ bundler الافتراضي لـ `next build`؟', 'In Next.js 16, what is the default bundler for `next build`?'),
        options: [t('Webpack', 'Webpack'), t('Vite', 'Vite'), t('Turbopack', 'Turbopack'), t('esbuild', 'esbuild')],
        answer: 2,
        explanation: t('في 15 Turbopack كان stable للـ dev بس؛ في 16 بقى الـ default للـ dev والـ build، و `--webpack` للـ opt-out.', 'In 15 Turbopack was stable for dev only; in 16 it became the default for dev and build, with `--webpack` to opt out.'),
        difficulty: 'beginner',
      },
      {
        q: t('مشروع فيه `app/` و `src/app/` الاتنين. Next.js هيعمل إيه؟', 'A project contains both `app/` and `src/app/`. What does Next.js do?'),
        options: [
          t('بيدمجهم', 'Merges them'),
          t('بيستخدم `app/` في الـ root وبيتجاهل `src/app/`', 'Uses the root `app/` and ignores `src/app/`'),
          t('بيستخدم `src/app/` بس', 'Uses only `src/app/`'),
          t('Build error دايما', 'Always a build error'),
        ],
        answer: 1,
        explanation: t('الـ `app/` في الـ root له الأولوية و `src/app/` بيتجاهل — عشان كده اختار structure واحد.', 'The root `app/` takes precedence and `src/app/` is ignored — so choose one structure.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('أول مشروع: صفحة مطاعم من السيرفر', 'First project: a server-rendered restaurants page'),
        difficulty: 'beginner',
        requirements: [
          t('اعمل مشروع بـ `create-next-app` بالـ defaults', 'Create a project with `create-next-app` using the defaults'),
          t('عدل الـ root layout يحط `<header>` فيه اسم الموقع فوق `children`، و `metadata` فيها title و description', 'Edit the root layout to render a `<header>` with the site name above `children`, and set `metadata` with title and description'),
          t('خلي `app/page.tsx` يجيب list من `https://jsonplaceholder.typicode.com/users` ويعرض الأسماء', 'Make `app/page.tsx` fetch `https://jsonplaceholder.typicode.com/users` and render the names'),
          t('افتح View Source وتأكد إن الأسماء موجودة في الـ HTML', 'Open View Source and confirm the names are present in the HTML'),
        ],
        hints: [
          t('الـ page لازم تكون `async function` عشان تقدر تعمل `await fetch`.', 'The page must be an `async function` to `await fetch`.'),
          t('مفيش `useEffect` ولا `useState` هنا خالص.', 'No `useEffect` or `useState` is needed.'),
        ],
        expected: t('View Source بيوري أسماء المستخدمين في الـ HTML نفسه، مش بعد تحميل JS.', 'View Source shows the user names in the HTML itself, not after JS loads.'),
        solution: {
          lang: 'tsx',
          code: `// app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Talabat Clone',
  description: 'Server-rendered restaurant directory',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header>Talabat Clone</header>
        {children}
      </body>
    </html>
  );
}

// app/page.tsx
type User = { id: number; name: string };

export default async function HomePage() {
  const res = await fetch('https://jsonplaceholder.typicode.com/users');
  if (!res.ok) throw new Error('Failed to load users');
  const users: User[] = await res.json();

  return (
    <main>
      <h1>Restaurant owners</h1>
      <ul>
        {users.map((u) => (
          <li key={u.id}>{u.name}</li>
        ))}
      </ul>
    </main>
  );
}`,
        },
        explanation: t(
          'الـ page Server Component، فالـ fetch بيحصل على السيرفر والـ HTML بيوصل كامل. الـ header في الـ layout فهيفضل ظاهر في كل الصفحات اللي هتضيفها بعد كده.',
          'The page is a Server Component, so the fetch runs on the server and the HTML arrives complete. The header lives in the layout, so it stays visible on every page you add later.',
        ),
      },
    ],
    interview: [
      {
        q: t('ليه تختار Next.js بدل React SPA عادي؟ وإمتى SPA يبقى أحسن؟', 'Why choose Next.js over a plain React SPA, and when is an SPA better?'),
        a: t(
          'Next.js بيديك server rendering (HTML جاهز = SEO و FCP أحسن)، Server Components (JS أقل)، data fetching على السيرفر قريب من الـ DB، file-based routing، و backend endpoints في نفس المشروع. الـ SPA ممكن يكون أبسط لـ dashboard داخلي ورا login من غير SEO، عنده backend منفصل أصلا، أو لما تكون محتاج static hosting بس.',
          'Next.js provides server rendering (ready HTML means better SEO and FCP), Server Components (less JS), server-side data fetching close to the database, file-based routing and backend endpoints in one project. An SPA can be simpler for an internal dashboard behind a login with no SEO needs, an existing separate backend, or when only static hosting is available.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [
          t('هل Next.js لازم يتعمل له deploy على Vercel؟', 'Must Next.js be deployed on Vercel?'),
          t('إيه اللي بيحصل في المتصفح بعد ما الـ HTML يوصل؟', 'What happens in the browser after the HTML arrives?'),
        ],
        mistakes: [
          t('تقول إن Next.js مفيهوش client-side JavaScript خالص.', 'Claiming Next.js ships no client-side JavaScript at all.'),
          t('تقول إن SEO مستحيل في SPA — هو أصعب وأضعف، مش مستحيل.', 'Saying SEO is impossible for SPAs — it is harder and weaker, not impossible.'),
        ],
      },
      {
        q: t('إيه أهم الـ breaking changes في Next.js 15؟', 'What were the most important breaking changes in Next.js 15?'),
        a: t(
          'الـ request APIs بقت async: `params`، `searchParams`، `cookies()`، `headers()`، `draftMode()` بقوا Promises ولازم `await`. الـ caching defaults اتغيرت: `fetch` و GET Route Handlers والـ client router cache للصفحات مش cached افتراضيا. ودعم React 19. وفي 16 الـ sync access المؤقت اتشال نهائيا.',
          'Request APIs became async: `params`, `searchParams`, `cookies()`, `headers()` and `draftMode()` return Promises that must be awaited. Caching defaults changed: `fetch`, GET Route Handlers and the client router cache for pages are no longer cached by default. React 19 support arrived. In 16 the temporary synchronous compatibility was removed entirely.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('ليه Vercel خلت الـ params async؟', 'Why did Vercel make params async?')],
        mistakes: [t('تخلط بين caching في 14 و 15 وتفترض إن كل fetch cached.', 'Mixing 14 and 15 caching behavior and assuming every fetch is cached.')],
      },
      {
        q: t('إيه الفرق بين App Router و Pages Router؟', 'What is the difference between the App Router and the Pages Router?'),
        a: t(
          'الـ Pages Router (`pages/`) كل components فيه client وبيجيب الداتا بـ `getServerSideProps` / `getStaticProps`. الـ App Router (`app/`) مبني على React Server Components مع nested layouts، streaming بـ Suspense، `loading`/`error` لكل segment، و Server Actions. الاتنين ممكن يتعايشوا للـ migration، و App Router هو الموصى بيه.',
          'The Pages Router (`pages/`) treats every component as a client component and loads data via `getServerSideProps` / `getStaticProps`. The App Router (`app/`) is built on React Server Components with nested layouts, Suspense streaming, per-segment `loading`/`error` files and Server Actions. They can coexist for migration; the App Router is the recommended one.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تعمل migration تدريجي؟', 'How would you migrate incrementally?')],
        mistakes: [t('تقول إن الـ Pages Router اتشال — هو لسه مدعوم.', 'Saying the Pages Router was removed — it is still supported.')],
      },
    ],
    related: ['nextjs-routing', 'nextjs-server-client-components', 'nextjs-pages-router-legacy', 'react'],
    realWorld: [
      t('مواقع e-commerce ومتاجر بتعتمد على SEO وسرعة أول تحميل.', 'E-commerce storefronts that depend on SEO and fast first load.'),
      t('Marketing sites و landing pages و blogs بتتولد static وتتحدث بـ revalidation.', 'Marketing sites, landing pages and blogs generated statically and refreshed via revalidation.'),
      t('SaaS dashboards بتجمع صفحات عامة (SEO) وصفحات خاصة ورا login في مشروع واحد.', 'SaaS products combining public SEO pages and private logged-in dashboards in one codebase.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. nextjs-routing
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-routing',
    title: t('الـ Routing في App Router', 'Routing in the App Router'),
    summary: t(
      'الـ file-based routing من الأول للآخر: pages و layouts و templates، الـ dynamic و catch-all routes، الـ route groups، الـ navigation بـ Link و useRouter، و params كـ Promise في Next.js 15.',
      'File-based routing end to end: pages, layouts and templates, dynamic and catch-all routes, route groups, navigation with Link and useRouter, and params as a Promise in Next.js 15.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    prerequisites: ['nextjs-intro'],
    objectives: [
      t('تحول أي URL لـ structure فولدرات صح والعكس', 'Map any URL to the correct folder structure and back'),
      t('تستخدم layouts متداخلة وتفهم ليه الـ state بيفضل بين التنقلات، وإمتى تستخدم template', 'Use nested layouts, understand why state persists across navigations, and know when to use a template'),
      t('تكتب dynamic و catch-all و optional catch-all routes وتقرا `params` كـ Promise', 'Write dynamic, catch-all and optional catch-all routes and read `params` as a Promise'),
      t('تنظم المشروع بـ route groups و private folders و colocation', 'Organize the project with route groups, private folders and colocation'),
      t('تتنقل بـ `Link` و `useRouter` و `usePathname` و `redirect`', 'Navigate with `Link`, `useRouter`, `usePathname` and `redirect`'),
    ],
    sections: [
      sec('file-based-routing', t('الـ file-based routing: الفولدر = segment', 'File-based routing: folder = segment'), [
        p(
          "بص، الفكرة بسيطة: كل **فولدر** جوه `app/` بيمثل **segment** في الـ URL. الـ URL `/restaurants/menu` يعني فولدر `restaurants` جواه فولدر `menu`. بس الفولدر لوحده مش كفاية — لازم يكون فيه `page.tsx` عشان الـ URL يبقى قابل للزيارة.",
          "The idea is simple: every **folder** inside `app/` represents a **segment** of the URL. `/restaurants/menu` means a `restaurants` folder containing a `menu` folder. A folder alone is not enough — it must contain `page.tsx` for the URL to be visitable.",
        ),
        code('text', `
          app/
          ├── layout.tsx                 # wraps everything
          ├── page.tsx                   # /
          ├── about/
          │   └── page.tsx               # /about
          ├── restaurants/
          │   ├── layout.tsx             # wraps /restaurants and everything below
          │   ├── page.tsx               # /restaurants
          │   └── [slug]/
          │       ├── page.tsx           # /restaurants/koshary-el-tahrir
          │       └── reviews/
          │           └── page.tsx       # /restaurants/koshary-el-tahrir/reviews
          └── components/
              └── RestaurantCard.tsx     # NOT a route: no page.tsx here
        `, {
          notes: [
            [3, '`page.tsx` في الـ root هو الصفحة الرئيسية `/`.', 'The root `page.tsx` is the home page `/`.'],
            [9, 'الأقواس المربعة `[slug]` بتعمل dynamic segment — أي قيمة في المكان ده هتوصل كـ `params.slug`.', 'Square brackets `[slug]` create a dynamic segment — any value in that position arrives as `params.slug`.'],
            ['14-15', 'ده مثال على الـ colocation: ملفات عادية جوه `app/` مش بتبقى routes طول ما مفيش `page.tsx`.', 'This is colocation: ordinary files inside `app/` do not become routes as long as there is no `page.tsx`.'],
          ],
        }),
        diagram(`
          flowchart TD
            R["app/layout.tsx"] --> H["app/page.tsx -> /"]
            R --> A["app/about/page.tsx -> /about"]
            R --> RL["app/restaurants/layout.tsx"]
            RL --> RP["restaurants/page.tsx -> /restaurants"]
            RL --> SP["restaurants/[slug]/page.tsx -> /restaurants/:slug"]
            RL --> RV["restaurants/[slug]/reviews/page.tsx -> /restaurants/:slug/reviews"]
        `, t('من الفولدرات للـ URLs: كل صفحة تحت `restaurants` متلفوفة في الـ layout بتاعها وفي الـ root layout', 'Folders to URLs: every page under `restaurants` is wrapped by its layout and by the root layout')),
        p(
          "الـ `page.tsx` لازم يعمل `export default` لـ React component. الـ component ده بيستقبل `params` و `searchParams` كـ props (الاتنين Promises من Next.js 15). وبما إنه Server Component افتراضيا، ممكن يكون `async`.",
          "`page.tsx` must `export default` a React component. It receives `params` and `searchParams` as props (both Promises since Next.js 15). Because it is a Server Component by default, it can be `async`.",
        ),
      ]),
      sec('layouts-templates', t('الـ Layouts والـ Templates', 'Layouts and templates'), [
        p(
          "الـ **layout** هو UI مشترك بيلف الـ segment بتاعه وكل الـ segments اللي تحته. أهم حاجة فيه: لما تتنقل بين صفحتين تحت نفس الـ layout، الـ layout **مش بيتعمل له re-render ولا re-mount**. يعني الـ sidebar اللي فيه search input مكتوب فيه حاجة، أو scroll position، أو state جوه Client Component — كله بيفضل زي ما هو. Next.js بيبعت ويبدل الجزء اللي اتغير بس (الـ page).",
          "A **layout** is shared UI wrapping its segment and every segment below it. Its key property: when you navigate between two pages under the same layout, the layout is **not re-rendered or re-mounted**. A sidebar with text typed in a search input, a scroll position, or state inside a Client Component — all of it is preserved. Next.js fetches and swaps only the part that changed (the page).",
        ),
        code('tsx', `
          import Link from 'next/link';
          import { SidebarSearch } from './sidebar-search';

          export default function DashboardLayout({
            children,
          }: {
            children: React.ReactNode;
          }) {
            return (
              <div className="grid grid-cols-[240px_1fr]">
                <aside>
                  <SidebarSearch />
                  <nav>
                    <Link href="/dashboard/orders">Orders</Link>
                    <Link href="/dashboard/menu">Menu</Link>
                    <Link href="/dashboard/settings">Settings</Link>
                  </nav>
                </aside>
                <section>{children}</section>
              </div>
            );
          }
        `, {
          title: t('app/dashboard/layout.tsx', 'app/dashboard/layout.tsx'),
          notes: [
            [2, '`SidebarSearch` Client Component فيه `useState`. لما تتنقل من Orders لـ Menu، النص المكتوب فيه مش هيضيع.', '`SidebarSearch` is a Client Component with `useState`. Navigating from Orders to Menu does not lose its typed text.'],
            ['14-16', 'التنقل بـ `Link` بيعمل soft navigation: مفيش full page reload، و الـ layout بيفضل mounted.', '`Link` performs soft navigation: no full reload, and the layout stays mounted.'],
            [19, '`children` هي الصفحة الحالية (`orders/page.tsx` أو `menu/page.tsx`) — ده الجزء الوحيد اللي بيتبدل.', '`children` is the current page (`orders/page.tsx` or `menu/page.tsx`) — the only part that is swapped.'],
          ],
        }),
        diagram(`
          flowchart TD
            RootLayout["RootLayout: html and body"] --> DashLayout["DashboardLayout: sidebar persists"]
            DashLayout --> Orders["orders/page.tsx"]
            DashLayout -.->|navigate| Menu["menu/page.tsx"]
        `, t('الـ layouts المتداخلة: التنقل بين Orders و Menu بيبدل الـ page بس', 'Nested layouts: navigating between Orders and Menu swaps only the page')),
        h('الـ template.tsx', 'template.tsx'),
        p(
          "الـ **template** شبه الـ layout بالظبط، بس بيعمل **re-mount** مع كل navigation: الـ state بيتصفر، والـ DOM بيتعمل من الأول، والـ `useEffect` بيشتغل تاني. استخدمه لما تحتاج السلوك ده عن قصد: animation دخول لكل صفحة، تسجيل page view في `useEffect`، أو form لازم يتصفر لما تغير الصفحة.",
          "A **template** is like a layout, but it is **re-mounted** on every navigation: state resets, DOM is recreated, and `useEffect` runs again. Use it when you want that behavior on purpose: an enter animation per page, logging a page view in `useEffect`, or a form that must reset on page change.",
        ),
        code('tsx', `
          'use client';
          import { useEffect } from 'react';

          export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
            useEffect(() => {
              console.log('page view', window.location.pathname);
            }, []);

            return <div className="animate-fade-in">{children}</div>;
          }
        `, {
          title: t('app/dashboard/template.tsx', 'app/dashboard/template.tsx'),
          notes: [
            [1, 'محتاج `\'use client\'` هنا عشان بنستخدم `useEffect` — الـ template نفسه مش لازم يبقى client لو مش محتاج hooks.', '`\'use client\'` is needed here because of `useEffect` — templates do not have to be client components otherwise.'],
            ['5-7', 'بما إن الـ template بيتعمل له re-mount مع كل تنقل، الـ effect ده بيشتغل مع كل صفحة — في الـ layout كان هيشتغل مرة واحدة بس.', 'Because the template re-mounts on each navigation, this effect runs for every page — in a layout it would run only once.'],
          ],
          output: `
            page view /dashboard/orders
            page view /dashboard/menu
          `,
        }),
        table(
          ['', 'layout.tsx', 'template.tsx'],
          [t('بين التنقلات', 'Across navigations'), t('بيفضل mounted، الـ state محفوظ', 'Stays mounted, state preserved'), t('Re-mount، الـ state بيتصفر', 'Re-mounted, state reset')],
          [t('`useEffect` بيشتغل', '`useEffect` runs'), t('مرة عند أول mount', 'Once on first mount'), t('مع كل navigation', 'On every navigation')],
          [t('الاستخدام', 'Use for'), t('Navigation، sidebars، shells', 'Navigation, sidebars, shells'), t('Animations، page-view logging، reset forms', 'Animations, page-view logging, resetting forms')],
          [t('الترتيب', 'Order'), t('بره', 'Outer'), t('جوه الـ layout مباشرة', 'Directly inside the layout')],
        ),
        warn(
          "الـ layout مش بيستقبل `searchParams`، ومش بيتعمل له re-render لما تتنقل بين صفحاته. لو محتاج الـ pathname أو الـ query جوه layout، استخدم `usePathname()` / `useSearchParams()` في Client Component صغير جواه.",
          "A layout does not receive `searchParams` and is not re-rendered when navigating between its pages. If you need the pathname or query inside a layout, use `usePathname()` / `useSearchParams()` in a small Client Component inside it.",
        ),
      ]),
      sec('dynamic-routes', t('الـ Dynamic routes و params كـ Promise', 'Dynamic routes and params as a Promise'), [
        p(
          "لما الـ segment مش معروف مسبقا (slug لمطعم، id لأوردر)، بتحط اسم الفولدر بين أقواس مربعة. وفيه 3 أنواع:",
          "When a segment is not known in advance (a restaurant slug, an order id), wrap the folder name in square brackets. There are three variants:",
        ),
        table(
          [t('الفولدر', 'Folder'), t('بيطابق', 'Matches'), t('قيمة `params`', '`params` value')],
          ['`app/restaurants/[slug]/page.tsx`', '`/restaurants/abou-tarek`', "`{ slug: 'abou-tarek' }`"],
          ['`app/docs/[...slug]/page.tsx`', t('`/docs/a`، `/docs/a/b/c` — مش `/docs`', '`/docs/a`, `/docs/a/b/c` — not `/docs`'), "`{ slug: ['a', 'b', 'c'] }`"],
          ['`app/shop/[[...filters]]/page.tsx`', t('`/shop` و `/shop/men/shoes`', '`/shop` and `/shop/men/shoes`'), t("`{}` لـ `/shop`، `{ filters: ['men', 'shoes'] }`", "`{}` for `/shop`, `{ filters: ['men', 'shoes'] }`")],
        ),
        code('tsx', `
          import { notFound } from 'next/navigation';
          import { getRestaurant, getPopularRestaurants } from '@/lib/restaurants';

          type Props = {
            params: Promise<{ slug: string }>;
          };

          export default async function RestaurantPage({ params }: Props) {
            const { slug } = await params;
            const restaurant = await getRestaurant(slug);
            if (!restaurant) notFound();

            return <h1>{restaurant.name}</h1>;
          }

          export async function generateStaticParams() {
            const restaurants = await getPopularRestaurants();
            return restaurants.map((r) => ({ slug: r.slug }));
          }
        `, {
          title: t('app/restaurants/[slug]/page.tsx', 'app/restaurants/[slug]/page.tsx'),
          notes: [
            [5, 'من Next.js 15 الـ `params` نوعها `Promise`. ده بيخلي Next.js يقدر يبدأ يرسم أجزاء من الصفحة قبل ما الـ params تبقى جاهزة.', 'Since Next.js 15 `params` is a `Promise`. This lets Next.js start rendering parts of the page before params are resolved.'],
            [9, 'لازم `await` قبل ما تقرا `slug`. الوصول المباشر `params.slug` كان بيدي warning في 15 واتشال في 16.', 'You must `await` before reading `slug`. Direct `params.slug` access warned in 15 and was removed in 16.'],
            [11, '`notFound()` بترمي error خاص بيعرض أقرب `not-found.tsx` ويرجع 404.', '`notFound()` throws a special error that renders the nearest `not-found.tsx` and returns 404.'],
            ['17-20', '`generateStaticParams` بتقول لـ Next.js أنهي slugs يعملها prerender وقت الـ build. أي slug تاني بيترسم on-demand أول مرة يتطلب.', '`generateStaticParams` tells Next.js which slugs to prerender at build time. Other slugs render on demand on first request.'],
          ],
        }),
        version(
          "Next.js 15: `params` و `searchParams` بقوا Promises. Next.js 15.5+ بيولد types عامة زي `PageProps<'/restaurants/[slug]'>` و `LayoutProps<'/dashboard'>` عشان الـ params تبقى typed تلقائي من اسم الـ route.",
          "Next.js 15: `params` and `searchParams` became Promises. Next.js 15.5+ generates global helpers such as `PageProps<'/restaurants/[slug]'>` and `LayoutProps<'/dashboard'>` so params are typed automatically from the route path.",
        ),
        p(
          "في Client Component مينفعش تعمل `await` (الـ component مش async). استخدم `use()` من React — هي بتفك الـ Promise وبتعمل suspend لحد ما يخلص:",
          "In a Client Component you cannot `await` (the component is not async). Use `use()` from React — it unwraps the Promise and suspends until it resolves:",
        ),
        code('tsx', `
          'use client';
          import { use } from 'react';

          export default function TrackOrderPage({
            params,
          }: {
            params: Promise<{ orderId: string }>;
          }) {
            const { orderId } = use(params);
            return <p>Tracking order #{orderId}</p>;
          }
        `, {
          title: t('app/orders/[orderId]/page.tsx (Client)', 'app/orders/[orderId]/page.tsx (Client)'),
          notes: [[9, '`use(params)` بديل `await` جوه Client Components.', '`use(params)` replaces `await` inside Client Components.']],
          output: 'Tracking order #1042',
        }),
        code('tsx', `
          type Props = {
            params: Promise<{ filters?: string[] }>;
            searchParams: Promise<{ sort?: string }>;
          };

          export default async function ShopPage({ params, searchParams }: Props) {
            const { filters = [] } = await params;
            const { sort = 'popular' } = await searchParams;

            return (
              <p>
                Category: {filters.join(' / ') || 'all'} | sort: {sort}
              </p>
            );
          }
        `, {
          title: t('app/shop/[[...filters]]/page.tsx', 'app/shop/[[...filters]]/page.tsx'),
          notes: [
            [2, 'في الـ optional catch-all الـ param ممكن يبقى `undefined` (لما الـ URL هو `/shop` بالظبط).', 'In an optional catch-all the param may be `undefined` (when the URL is exactly `/shop`).'],
            [3, '`searchParams` هي الـ query string. استخدامها بيخلي الصفحة dynamic (بتترسم مع كل request).', '`searchParams` is the query string. Using it makes the page dynamic (rendered per request).'],
          ],
          output: `
            /shop                          -> Category: all | sort: popular
            /shop/men/shoes?sort=price     -> Category: men / shoes | sort: price
          `,
        }),
      ]),
      sec('organizing-routes', t('تنظيم المشروع: route groups و private folders و colocation', 'Organizing: route groups, private folders and colocation'), [
        p(
          "**Route group**: فولدر اسمه بين قوسين `(marketing)` بيتشال من الـ URL. فايدته إنك تجمع routes منطقيا وتدي كل مجموعة layout مختلف من غير ما الـ URL يتأثر. مثلا صفحات الموقع العام بـ header و footer، وصفحات الـ dashboard بـ sidebar.",
          "**Route group**: a folder named in parentheses `(marketing)` is omitted from the URL. It lets you group routes logically and give each group a different layout without affecting the URL — e.g. public pages with a header and footer, dashboard pages with a sidebar.",
        ),
        code('text', `
          app/
          ├── (marketing)/
          │   ├── layout.tsx          # header + footer
          │   ├── page.tsx            # /
          │   └── pricing/page.tsx    # /pricing
          ├── (shop)/
          │   ├── layout.tsx          # cart drawer
          │   └── cart/page.tsx       # /cart
          ├── (auth)/
          │   └── login/page.tsx      # /login (no header)
          └── _lib/
              └── format-price.ts     # private: never routable
        `, {
          notes: [
            [2, 'الـ `(marketing)` مش بيظهر في الـ URL — `/pricing` مش `/marketing/pricing`.', '`(marketing)` does not appear in the URL — `/pricing`, not `/marketing/pricing`.'],
            ['11-12', 'الـ private folder اللي بيبدأ بـ `_` بيتشال هو وكل اللي جواه من الـ routing تماما، حتى لو فيه `page.tsx`.', 'A private folder starting with `_` and everything inside it is excluded from routing entirely, even if it contains `page.tsx`.'],
          ],
        }),
        warn(
          "لو عملت route groups كل واحدة فيها root layout خاص (`<html>` و `<body>`)، التنقل من group لـ group تانية بيعمل **full page load**. وخلي بالك ماتعملش نفس الـ URL في groupين، زي `(marketing)/about/page.tsx` و `(shop)/about/page.tsx` — ده error.",
          "If each route group has its own root layout (`<html>` and `<body>`), navigating between groups triggers a **full page load**. Also never resolve the same URL in two groups, e.g. `(marketing)/about/page.tsx` and `(shop)/about/page.tsx` — that is an error.",
        ),
        p(
          "**Colocation**: مسموح تحط components و tests و utils جوه فولدرات `app/` جنب الصفحات اللي بتستخدمها. المحتوى اللي بيتبعت للمتصفح هو اللي بيرجعه `page.tsx` أو `route.ts` بس. بعض الفرق بتفضل `src/components` و `src/lib` بره `app/`، وبعضها بيستخدم `_components` جوه كل feature — الاتنين صح، المهم الاتساق.",
          "**Colocation**: you may keep components, tests and utilities inside `app/` folders next to the pages that use them. Only what `page.tsx` or `route.ts` returns is publicly served. Some teams prefer `src/components` and `src/lib` outside `app/`; others use `_components` inside each feature — both are fine as long as the team is consistent.",
        ),
      ]),
      sec('navigation', t('الـ Navigation: Link و useRouter و usePathname و redirect', 'Navigation: Link, useRouter, usePathname and redirect'), [
        p(
          "**`<Link>`** هو الطريقة الأساسية. بيعمل client-side navigation (من غير reload)، وفي الـ production بيعمل **prefetch** للـ routes اللي ظاهرة في الـ viewport، فلما المستخدم يدوس الصفحة تبقى جاهزة تقريبا.",
          "**`<Link>`** is the primary way to navigate. It performs client-side navigation (no reload), and in production it **prefetches** routes visible in the viewport so the page is nearly ready when the user clicks.",
        ),
        code('tsx', `
          'use client';
          import Link from 'next/link';
          import { usePathname, useRouter } from 'next/navigation';

          const links = [
            { href: '/dashboard/orders', label: 'Orders' },
            { href: '/dashboard/menu', label: 'Menu' },
          ];

          export function DashboardNav() {
            const pathname = usePathname();
            const router = useRouter();

            return (
              <nav>
                {links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={pathname.startsWith(l.href) ? 'font-bold' : ''}
                  >
                    {l.label}
                  </Link>
                ))}
                <button onClick={() => router.push('/dashboard/orders/new')}>New order</button>
                <button onClick={() => router.refresh()}>Refresh data</button>
              </nav>
            );
          }
        `, {
          notes: [
            [3, 'في الـ App Router الـ hooks دي من `next/navigation` — مش `next/router` (ده الـ Pages Router).', 'In the App Router these hooks come from `next/navigation` — not `next/router` (Pages Router).'],
            [11, '`usePathname()` بيرجع الـ path الحالي من غير query، زي `/dashboard/orders`. محتاج Client Component.', '`usePathname()` returns the current path without the query, e.g. `/dashboard/orders`. Requires a Client Component.'],
            [20, 'تمييز اللينك الـ active على حسب الـ pathname.', 'Highlighting the active link based on the pathname.'],
            [25, '`router.push()` للتنقل من event handler (بعد action مثلا). فيه كمان `replace` و `back` و `prefetch`.', '`router.push()` navigates from an event handler (e.g. after an action). There are also `replace`, `back` and `prefetch`.'],
            [26, '`router.refresh()` بيطلب الـ Server Components تاني من السيرفر من غير ما يضيع الـ client state.', '`router.refresh()` re-requests Server Components from the server without losing client state.'],
          ],
        }),
        p(
          "**`redirect()`** بتستخدمها على السيرفر: في Server Component، Server Action، أو Route Handler. هي بترمي error خاص (`NEXT_REDIRECT`) فالكود اللي بعدها مش بيشتغل. افتراضيا بترجع 307 (temporary)، و `permanentRedirect()` بترجع 308.",
          "**`redirect()`** is used on the server: in a Server Component, Server Action or Route Handler. It throws a special error (`NEXT_REDIRECT`), so code after it does not run. It responds with 307 (temporary) by default; `permanentRedirect()` responds with 308.",
        ),
        code('tsx', `
          import { redirect } from 'next/navigation';
          import { getSession } from '@/lib/auth';

          export default async function CheckoutPage() {
            const session = await getSession();
            if (!session) {
              redirect('/login?next=/checkout');
            }

            return <h1>Checkout for {session.user.name}</h1>;
          }
        `, {
          title: t('app/(shop)/checkout/page.tsx', 'app/(shop)/checkout/page.tsx'),
          notes: [
            [7, 'مفيش `return` مطلوب — `redirect` نوعها `never` فـ TypeScript عارف إن `session` مش null بعدها.', 'No `return` is needed — `redirect` returns `never`, so TypeScript knows `session` is non-null afterwards.'],
          ],
          output: 'HTTP/1.1 307 Temporary Redirect\nLocation: /login?next=/checkout',
        }),
        table(
          [t('الأداة', 'Tool'), t('فين', 'Where'), t('إمتى', 'When')],
          ['`<Link href>`', t('Server أو Client', 'Server or Client'), t('أي لينك عادي — دايما الاختيار الأول (accessibility + prefetch)', 'Any normal link — always the first choice (accessibility + prefetch)')],
          ['`useRouter()`', 'Client', t('تنقل برمجي من event handler', 'Programmatic navigation from an event handler')],
          ['`usePathname()` / `useSearchParams()`', 'Client', t('قراية الـ URL الحالي (active links، filters)', 'Reading the current URL (active links, filters)')],
          ['`redirect()` / `permanentRedirect()`', t('Server (و Client أثناء الـ render)', 'Server (and Client during render)'), t('Auth checks، URLs اتنقلت، بعد Server Action', 'Auth checks, moved URLs, after a Server Action')],
        ),
        mistake(
          "تستخدم `<a href>` عادي للروابط الداخلية. ده بيعمل full page reload: الـ layout بيتعمل له re-mount، الـ state بيضيع، ومفيش prefetch. استخدم `<Link>` لأي رابط داخلي.",
          "Using a plain `<a href>` for internal links. It triggers a full page reload: layouts re-mount, state is lost and nothing is prefetched. Use `<Link>` for every internal link.",
        ),
        mistake(
          "تحط `redirect()` جوه `try { ... } catch {}`. الـ catch هيمسك الـ `NEXT_REDIRECT` error ويبلعه، والـ redirect مش هيحصل. نادي `redirect` بره الـ try/catch.",
          "Calling `redirect()` inside `try { ... } catch {}`. The catch swallows the `NEXT_REDIRECT` error and the redirect never happens. Call `redirect` outside the try/catch.",
        ),
      ]),
      sec('advanced-routing', t('متقدم: Parallel و Intercepting routes', 'Advanced: parallel and intercepting routes'), [
        p(
          "**Parallel routes** بتخليك تعرض أكتر من صفحة في نفس الـ layout في نفس الوقت، كل واحدة بالـ loading والـ error بتوعها. بتعملها بـ **slots**: فولدر بيبدأ بـ `@` زي `@analytics`، وبيوصل للـ layout كـ prop بنفس الاسم.",
          "**Parallel routes** render several pages in the same layout simultaneously, each with its own loading and error states. You create them with **slots**: folders starting with `@`, like `@analytics`, passed to the layout as a prop of the same name.",
        ),
        code('tsx', `
          // app/dashboard/layout.tsx
          // app/dashboard/@analytics/page.tsx
          // app/dashboard/@orders/page.tsx
          export default function Layout({
            children,
            analytics,
            orders,
          }: {
            children: React.ReactNode;
            analytics: React.ReactNode;
            orders: React.ReactNode;
          }) {
            return (
              <>
                {children}
                <div className="grid grid-cols-2">
                  {analytics}
                  {orders}
                </div>
              </>
            );
          }
        `, {
          notes: [
            ['6-7', 'كل slot بيوصل كـ prop. الـ slots مش بتأثر على الـ URL.', 'Each slot arrives as a prop. Slots do not affect the URL.'],
            ['17-18', 'الـ analytics والـ orders بيتحملوا ويعملوا stream بشكل مستقل.', 'Analytics and orders load and stream independently.'],
          ],
        }),
        p(
          "**Intercepting routes** بتخليك تعرض route تاني جوه الـ layout الحالي — المثال الكلاسيكي: تدوس على صورة أكلة فتفتح في modal، بس لو عملت refresh أو بعت اللينك لحد، تفتح كصفحة كاملة. الصيغة `(.)photo` لنفس المستوى، `(..)` لمستوى فوق، `(...)` من الـ root.",
          "**Intercepting routes** load another route inside the current layout — the classic example: clicking a dish photo opens it in a modal, but refreshing or sharing the link opens the full page. The syntax is `(.)photo` for the same level, `(..)` for one level up, `(...)` from the root.",
        ),
        version(
          "Next.js 16: كل parallel route slot لازم يكون ليه `default.tsx` صريح (ممكن يرجع `null` أو يعمل `notFound()`)، وإلا الـ build هيفشل.",
          "Next.js 16: every parallel route slot must have an explicit `default.tsx` (it may return `null` or call `notFound()`); otherwise the build fails.",
        ),
        best(
          "ابدأ بـ pages و layouts و route groups. الـ parallel و intercepting routes قوية بس بتعقد الـ mental model — استخدمها لما يكون عندك احتياج حقيقي زي modals قابلة للمشاركة أو dashboards مستقلة الأجزاء.",
          "Start with pages, layouts and route groups. Parallel and intercepting routes are powerful but complicate the mental model — use them for real needs such as shareable modals or dashboards with independent panels.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي فولدر بيطابق `/shop` و `/shop/men/shoes` الاتنين؟', 'Which folder matches both `/shop` and `/shop/men/shoes`?'),
        options: [t('`app/shop/[slug]`', '`app/shop/[slug]`'), t('`app/shop/[...slug]`', '`app/shop/[...slug]`'), t('`app/shop/[[...slug]]`', '`app/shop/[[...slug]]`'), t('`app/(shop)/[slug]`', '`app/(shop)/[slug]`')],
        answer: 2,
        explanation: t('الـ optional catch-all بالأقواس المزدوجة بيطابق الـ segment نفسه من غير params كمان. `[...slug]` محتاج segment واحد على الأقل.', 'The double-bracket optional catch-all also matches the bare segment. `[...slug]` needs at least one segment.'),
        difficulty: 'beginner',
      },
      {
        q: t('مستخدم كتب في search input جوه sidebar في `dashboard/layout.tsx` واتنقل من `/dashboard/orders` لـ `/dashboard/menu` بـ Link. إيه اللي هيحصل للنص؟', 'A user types into a search input in a sidebar inside `dashboard/layout.tsx`, then navigates from `/dashboard/orders` to `/dashboard/menu` via Link. What happens to the text?'),
        options: [t('بيتمسح لأن الصفحة اتعمل لها reload', 'It is cleared because the page reloads'), t('بيفضل لأن الـ layout مش بيتعمل له re-mount', 'It persists because the layout is not re-mounted'), t('بيتمسح لأن الـ layouts بتتعمل re-render دايما', 'It is cleared because layouts always re-render'), t('يعتمد على الـ browser', 'Depends on the browser')],
        answer: 1,
        explanation: t('الـ layouts بتفضل mounted بين التنقلات تحتها؛ لو كان `template.tsx` كان الـ state هيتصفر.', 'Layouts stay mounted across navigations beneath them; with `template.tsx` the state would reset.'),
        difficulty: 'beginner',
      },
      {
        q: t('في Next.js 15، إزاي تقرا `slug` جوه Server Component page؟', 'In Next.js 15, how do you read `slug` in a Server Component page?'),
        options: [t('`params.slug`', '`params.slug`'), t('`const { slug } = await params`', '`const { slug } = await params`'), t('`useParams().slug` بس', 'Only `useParams().slug`'), t('`getServerSideProps`', '`getServerSideProps`')],
        answer: 1,
        explanation: t('الـ `params` بقت Promise في 15. في Client Components استخدم `use(params)` أو `useParams()`.', '`params` became a Promise in 15. In Client Components use `use(params)` or `useParams()`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي بيحصل لو حطيت `redirect()` جوه try/catch عام؟', 'What happens if `redirect()` is placed inside a generic try/catch?'),
        options: [t('بيشتغل عادي', 'It works normally'), t('الـ catch بيمسك الـ NEXT_REDIRECT error والـ redirect مش بيحصل', 'The catch swallows the NEXT_REDIRECT error and no redirect happens'), t('بيعمل 404', 'It returns 404'), t('Build error', 'Build error')],
        answer: 1,
        explanation: t('`redirect` بيشتغل عن طريق throw، فلازم يتنادى بره الـ try أو تعمل rethrow.', '`redirect` works by throwing, so call it outside the try or rethrow.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Routing لمنصة طلب أكل', 'Routing for a food-ordering platform'),
        difficulty: 'beginner',
        requirements: [
          t('`/` و `/about` تحت route group `(marketing)` بـ layout فيه header', '`/` and `/about` under a `(marketing)` route group with a header layout'),
          t('`/restaurants/[slug]` بيعرض اسم المطعم من `params` (Promise) ويعمل `notFound()` لو مش موجود', '`/restaurants/[slug]` shows the restaurant name from `params` (Promise) and calls `notFound()` if missing'),
          t('`/dashboard/orders` و `/dashboard/menu` تحت layout بـ nav فيه active link بـ `usePathname`', '`/dashboard/orders` and `/dashboard/menu` under a layout with a nav highlighting the active link via `usePathname`'),
          t('فولدر `_lib` فيه data mock مش route', 'An `_lib` folder with mock data that is not a route'),
        ],
        hints: [
          t('الـ nav اللي فيه `usePathname` لازم يبقى Client Component منفصل، والـ layout نفسه يفضل Server Component.', 'The nav using `usePathname` must be a separate Client Component; the layout itself stays a Server Component.'),
        ],
        expected: t('`/restaurants/unknown` بيرجع 404، والتنقل جوه الـ dashboard مش بيعمل reload للـ nav.', '`/restaurants/unknown` returns 404, and navigating inside the dashboard does not reload the nav.'),
        solution: {
          lang: 'tsx',
          code: `// app/_lib/data.ts
export const restaurants = [
  { slug: 'abou-tarek', name: 'Abou Tarek' },
  { slug: 'koshary-el-tahrir', name: 'Koshary El Tahrir' },
];

// app/(marketing)/layout.tsx
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header>Talabat Clone</header>
      {children}
    </>
  );
}

// app/restaurants/[slug]/page.tsx
import { notFound } from 'next/navigation';
import { restaurants } from '@/app/_lib/data';

export default async function RestaurantPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const restaurant = restaurants.find((r) => r.slug === slug);
  if (!restaurant) notFound();
  return <h1>{restaurant.name}</h1>;
}

export function generateStaticParams() {
  return restaurants.map((r) => ({ slug: r.slug }));
}

// app/dashboard/dashboard-nav.tsx
'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function DashboardNav() {
  const pathname = usePathname();
  return (
    <nav>
      {['orders', 'menu'].map((s) => (
        <Link key={s} href={'/dashboard/' + s} className={pathname === '/dashboard/' + s ? 'active' : ''}>
          {s}
        </Link>
      ))}
    </nav>
  );
}

// app/dashboard/layout.tsx
import { DashboardNav } from './dashboard-nav';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <DashboardNav />
      <main>{children}</main>
    </div>
  );
}`,
        },
        explanation: t(
          'الـ route group بيدي layout للصفحات العامة من غير ما يغير الـ URL. الـ `_lib` private فمش route. الـ nav بس هو الـ client، وده بيخلي الـ JS اللي بينزل أقل.',
          'The route group gives public pages a layout without changing URLs. `_lib` is private, so it is not a route. Only the nav is a client component, keeping shipped JS small.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين layout.tsx و template.tsx؟ ادي مثال لكل واحد.', 'What is the difference between layout.tsx and template.tsx? Give an example of each.'),
        a: t(
          'الـ layout بيفضل mounted بين التنقلات اللي تحته فالـ state والـ effects بتتحفظ — مناسب للـ navigation و sidebars. الـ template بيتعمل له re-mount مع كل navigation فالـ state بيتصفر والـ effects بتشتغل تاني — مناسب لـ enter animations أو page-view logging. الترتيب: الـ template جوه الـ layout.',
          'A layout stays mounted across navigations beneath it, preserving state and effects — suited to navigation and sidebars. A template re-mounts on every navigation, resetting state and re-running effects — suited to enter animations or page-view logging. The template renders inside the layout.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه الـ layout مش بيستقبل searchParams؟', 'Why does a layout not receive searchParams?')],
        mistakes: [t('تقول إن الـ layout بيتعمل له re-render مع كل صفحة.', 'Saying a layout re-renders on every page.')],
      },
      {
        q: t('ليه Next.js 15 خلى `params` Promise؟', 'Why did Next.js 15 make `params` a Promise?'),
        a: t(
          'عشان الـ request-specific data تبقى async وتقدر الأجزاء اللي مش معتمدة عليها تترسم (أو تتعمل prerender) بدري. ده أساس Partial Prerendering و Cache Components: Next.js يقدر يبعت الـ static shell ويستنى الـ params / searchParams / cookies بس في الأجزاء اللي بتحتاجها.',
          'So that request-specific data is async and parts of the tree that do not depend on it can render (or prerender) early. This underpins Partial Prerendering and Cache Components: Next.js can send the static shell and await params / searchParams / cookies only where needed.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تقرا params في Client Component؟', 'How do you read params in a Client Component?')],
        mistakes: [t('تقول إنها عشان performance الـ JavaScript بس من غير ما تشرح الـ streaming.', 'Attributing it to vague JavaScript performance without explaining streaming.')],
      },
      {
        q: t('عندك موقع عام بـ header و footer، و dashboard بـ sidebar، والـ URLs لازم تفضل `/pricing` و `/orders`. إزاي تنظم `app/`؟', 'You have a public site with a header and footer and a dashboard with a sidebar; URLs must remain `/pricing` and `/orders`. How do you organize `app/`?'),
        a: t(
          'Route groups: `(marketing)/layout.tsx` فيه header/footer و `(marketing)/pricing/page.tsx`، و `(dashboard)/layout.tsx` فيه sidebar و `(dashboard)/orders/page.tsx`. الأقواس مش بتظهر في الـ URL. لو كل group ليها root layout، التنقل بينهم full page load.',
          'Route groups: `(marketing)/layout.tsx` with the header/footer and `(marketing)/pricing/page.tsx`; `(dashboard)/layout.tsx` with the sidebar and `(dashboard)/orders/page.tsx`. Parentheses are omitted from URLs. If each group has its own root layout, navigating between them is a full page load.',
        ),
        level: 'junior',
        kind: 'scenario',
        followUps: [t('إيه اللي يحصل لو الـ groupين فيهم `/about`؟', 'What if both groups define `/about`?')],
        mistakes: [t('تحط شرط `if (pathname...)` في الـ root layout بدل route groups.', 'Branching on `pathname` in the root layout instead of using route groups.')],
      },
    ],
    related: ['nextjs-intro', 'nextjs-special-files', 'nextjs-server-client-components', 'react'],
    realWorld: [
      t('متاجر بـ `/products/[slug]` و `/category/[[...filters]]` لفلاتر SEO-friendly.', 'Stores using `/products/[slug]` and `/category/[[...filters]]` for SEO-friendly filters.'),
      t('Documentation sites بـ `/docs/[...slug]` بتقرا ملفات MDX متداخلة.', 'Documentation sites using `/docs/[...slug]` to read nested MDX files.'),
      t('SaaS بيفصل الموقع العام عن الـ app بـ route groups ولكل واحد layout.', 'SaaS products separating the marketing site and the app with route groups, each with its own layout.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. nextjs-special-files
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-special-files',
    title: t('الـ Special files: loading و error و not-found', 'Special files: loading, error and not-found'),
    summary: t(
      'إزاي `loading.tsx` و `error.tsx` و `global-error.tsx` و `not-found.tsx` بيتحولوا لـ Suspense و Error Boundaries، وترتيبهم في الشجرة، و `redirect` و `notFound` و `forbidden` / `unauthorized`.',
      'How `loading.tsx`, `error.tsx`, `global-error.tsx` and `not-found.tsx` become Suspense and Error Boundaries, their order in the tree, plus `redirect`, `notFound` and `forbidden` / `unauthorized`.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['nextjs-routing'],
    objectives: [
      t('ترسم الـ component hierarchy اللي Next.js بيبنيها من الـ special files وتتوقع مين هيمسك أنهي error', 'Draw the component hierarchy Next.js builds from special files and predict which boundary catches which error'),
      t('تعمل loading states فورية بـ `loading.tsx` وتفهم إنها Suspense boundary', 'Build instant loading states with `loading.tsx` and understand it is a Suspense boundary'),
      t('تكتب `error.tsx` و `global-error.tsx` صح باستخدام `error` و `reset` و `digest`', 'Write correct `error.tsx` and `global-error.tsx` using `error`, `reset` and `digest`'),
      t('تستخدم `notFound()` و `redirect()` و `permanentRedirect()` وتعرف الـ status codes بتاعتهم', 'Use `notFound()`, `redirect()` and `permanentRedirect()` and know their status codes'),
    ],
    sections: [
      sec('component-hierarchy', t('الـ special files بتتحول لإيه؟', 'What do special files become?'), [
        p(
          "بص، الـ special files مش سحر. Next.js بياخد الملفات اللي في كل فولدر ويركبها في شجرة React بترتيب ثابت، باستخدام features موجودة أصلا في React: **Suspense** للـ loading، و **Error Boundaries** للـ errors والـ not-found. لو فهمت الترتيب ده، هتعرف تتوقع سلوك أي صفحة.",
          "Special files are not magic. Next.js takes the files in each folder and composes them into a React tree in a fixed order, using features React already has: **Suspense** for loading, and **Error Boundaries** for errors and not-found. Once you understand this order you can predict how any page behaves.",
        ),
        code('tsx', `
          <Layout>
            <Template>
              <ErrorBoundary fallback={<Error />}>
                <Suspense fallback={<Loading />}>
                  <ErrorBoundary fallback={<NotFound />}>
                    <Page />
                  </ErrorBoundary>
                </Suspense>
              </ErrorBoundary>
            </Template>
          </Layout>
        `, {
          title: t('الشجرة اللي Next.js بيبنيها لكل segment (تبسيط)', 'The tree Next.js builds for each segment (simplified)'),
          notes: [
            [1, 'الـ layout بره خالص — يعني الـ `error.tsx` بتاع نفس الفولدر **مش** بيمسك errors جوه الـ layout ده.', 'The layout is outermost — so the same folder\'s `error.tsx` does **not** catch errors thrown inside that layout.'],
            [3, '`error.tsx` بيلف الـ loading والـ page، فبيمسك errors الـ page وأي children.', '`error.tsx` wraps loading and the page, so it catches errors from the page and its children.'],
            [4, '`loading.tsx` هو الـ fallback بتاع `<Suspense>`.', '`loading.tsx` is the `<Suspense>` fallback.'],
            [5, '`not-found.tsx` بيمسك الـ error الخاص اللي بترميه `notFound()`.', '`not-found.tsx` catches the special error thrown by `notFound()`.'],
          ],
        }),
        diagram(`
          flowchart TD
            L["layout.tsx"] --> T["template.tsx"]
            T --> E["error.tsx = Error Boundary"]
            E --> S["loading.tsx = Suspense fallback"]
            S --> N["not-found.tsx = Not Found Boundary"]
            N --> P["page.tsx"]
            P -.->|"throw new Error"| E
            P -.->|"notFound()"| N
            P -.->|"pending await"| S
        `, t('الترتيب: layout ثم template ثم error ثم loading ثم not-found ثم page', 'Order: layout, then template, error, loading, not-found, page')),
        p(
          "ولما الـ segments تتداخل، الشجرة دي بتتكرر لكل مستوى: الـ `dashboard/orders` بيتحط جوه `children` بتاع الـ `dashboard` segment. عشان كده الـ error اللي بيحصل في `dashboard/layout.tsx` بيطلع لأقرب `error.tsx` في الـ **parent** (`app/error.tsx`)، مش اللي جنبه.",
          "When segments nest, this structure repeats at each level: `dashboard/orders` is rendered inside the `children` of the `dashboard` segment. That is why an error in `dashboard/layout.tsx` bubbles to the nearest `error.tsx` in the **parent** (`app/error.tsx`), not the one beside it.",
        ),
      ]),
      sec('loading-ui', t('الـ loading.tsx و Instant loading states', 'loading.tsx and instant loading states'), [
        p(
          "لما المستخدم يدوس على لينك لصفحة بتجيب data بطيئة، من غير loading UI هيحس إن الضغطة ماعملتش حاجة لحد ما السيرفر يخلص. `loading.tsx` بيحل ده: Next.js بيلف الـ page في `<Suspense fallback={<Loading />}>`، والـ fallback ده بيتعمل له prefetch مع اللينك، فبيظهر **فورا** مع الضغطة، والـ layout يفضل تفاعلي، وبعدين المحتوى الحقيقي بيعمل stream ويحل مكانه.",
          "When a user clicks a link to a page with slow data, without loading UI the click feels dead until the server finishes. `loading.tsx` fixes this: Next.js wraps the page in `<Suspense fallback={<Loading />}>`, and the fallback is prefetched with the link, so it appears **instantly** on click while the layout stays interactive; the real content then streams in and replaces it.",
        ),
        code('tsx', `
          export default function OrdersLoading() {
            return (
              <div className="space-y-3" aria-busy="true">
                <div className="h-8 w-48 animate-pulse rounded bg-gray-200" />
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-20 animate-pulse rounded bg-gray-200" />
                ))}
              </div>
            );
          }
        `, {
          title: t('app/dashboard/orders/loading.tsx', 'app/dashboard/orders/loading.tsx'),
          notes: [
            [1, 'Server Component عادي من غير props. ممكن يبقى client لو محتاج، بس غالبا مش محتاج.', 'A plain Server Component with no props. It can be a client component, but rarely needs to be.'],
            ['4-7', 'Skeleton شبه شكل المحتوى الحقيقي عشان الصفحة ماتتنططش (layout shift) لما الداتا توصل.', 'A skeleton resembling the real content so the page does not jump (layout shift) when data arrives.'],
          ],
        }),
        code('tsx', `
          export default async function OrdersPage() {
            const orders = await getOrders();
            return <OrdersTable orders={orders} />;
          }
        `, {
          title: t('app/dashboard/orders/page.tsx', 'app/dashboard/orders/page.tsx'),
          notes: [[2, 'طول ما الـ `await` ده لسه شغال، المستخدم شايف الـ skeleton من `loading.tsx`.', 'While this `await` is pending, the user sees the skeleton from `loading.tsx`.']],
          output: `
            t=0ms    click "Orders"  -> skeleton shown instantly, sidebar still clickable
            t=850ms  getOrders() resolves -> table streams in and replaces the skeleton
          `,
        }),
        info(
          "الـ `loading.tsx` بيلف الـ page كلها. لو عايز تحكم أدق — header يظهر فورا والـ table بس هو اللي يستنى — استخدم `<Suspense>` بإيدك حوالين الجزء البطيء. ده موضح في [[nextjs-data-fetching]].",
          "`loading.tsx` wraps the whole page. For finer control — the header renders immediately and only the table waits — place `<Suspense>` manually around the slow part. See [[nextjs-data-fetching]].",
        ),
        warn(
          "الـ `loading.tsx` مش بيغطي الـ `layout.tsx` بتاع نفس الفولدر (هو جواه). لو الـ layout نفسه بيعمل `await` لحاجة بطيئة، التنقل هيتأخر. خلي الـ data البطيئة في الـ page أو جوه `<Suspense>`.",
          "`loading.tsx` does not cover the same folder's `layout.tsx` (it sits inside it). If the layout itself awaits something slow, navigation is blocked. Keep slow data in the page or inside `<Suspense>`.",
        ),
      ]),
      sec('error-boundaries', t('الـ error.tsx: Error boundary لكل segment', 'error.tsx: a per-segment error boundary'), [
        p(
          "`error.tsx` بيعزل الـ errors غير المتوقعة في segment واحد: لو صفحة الأوردرات وقعت، الـ sidebar والـ header يفضلوا شغالين والمستخدم يقدر يدوس \"Try again\". لازم يكون **Client Component** (`'use client'`) لأن Error Boundaries في React شغالة على الـ client وبتحتاج state و event handlers.",
          "`error.tsx` isolates unexpected errors to a single segment: if the orders page crashes, the sidebar and header keep working and the user can press \"Try again\". It must be a **Client Component** (`'use client'`) because React Error Boundaries run on the client and need state and event handlers.",
        ),
        code('tsx', `
          'use client';

          import { useEffect } from 'react';

          export default function OrdersError({
            error,
            reset,
          }: {
            error: Error & { digest?: string };
            reset: () => void;
          }) {
            useEffect(() => {
              console.error('orders segment crashed', error);
            }, [error]);

            return (
              <div role="alert">
                <h2>We could not load your orders</h2>
                <p>Reference: {error.digest}</p>
                <button onClick={() => reset()}>Try again</button>
              </div>
            );
          }
        `, {
          title: t('app/dashboard/orders/error.tsx', 'app/dashboard/orders/error.tsx'),
          notes: [
            [1, 'إجباري. من غيره هتاخد build error.', 'Mandatory. Without it you get a build error.'],
            [9, '`digest` هو hash Next.js بيولده للـ errors اللي حصلت على السيرفر — بتدور بيه في الـ server logs.', '`digest` is a hash Next.js generates for server-side errors — use it to find the entry in server logs.'],
            [10, '`reset()` بيحاول يعمل re-render للـ segment تاني. لو المشكلة اتحلت، المحتوى بيرجع.', '`reset()` tries to re-render the segment. If the problem was transient, the content comes back.'],
            ['12-14', 'مكان مناسب تبعت فيه الـ error لـ Sentry أو أي error tracking.', 'A good place to report the error to Sentry or another tracker.'],
          ],
          output: `
            We could not load your orders
            Reference: 2817736521
            [Try again]
          `,
        }),
        warn(
          "في الـ production، رسالة أي error اتعمل throw في Server Component بتتشال وبيتبعت للـ client رسالة عامة + `digest` بس — عشان ماتسربش أسرار (connection strings، SQL). ماتعتمدش على `error.message` إنه يوصل للمستخدم.",
          "In production, the message of any error thrown in a Server Component is stripped; the client receives a generic message plus `digest` only — to avoid leaking secrets (connection strings, SQL). Do not rely on `error.message` reaching the user.",
        ),
        p(
          "`reset()` بيعمل re-render على الـ client بس. لو الـ error جه من Server Component (مثلا الـ DB كانت واقعة لحظيا)، الـ re-render لوحده ممكن يعرض نفس الـ RSC payload القديم. الحل المعروف إنك تطلب الداتا من السيرفر تاني بـ `router.refresh()` وبعدين `reset()` جوه transition:",
          "`reset()` re-renders on the client only. If the error came from a Server Component (e.g. the database was briefly down), re-rendering alone may reuse the old RSC payload. A common pattern is to re-request server data with `router.refresh()` and then `reset()` inside a transition:",
        ),
        code('tsx', `
          'use client';
          import { startTransition } from 'react';
          import { useRouter } from 'next/navigation';

          export default function Error({ reset }: { error: Error; reset: () => void }) {
            const router = useRouter();

            const retry = () =>
              startTransition(() => {
                router.refresh();
                reset();
              });

            return <button onClick={retry}>Try again</button>;
          }
        `, {
          notes: [
            [10, 'بيطلب RSC payload جديد من السيرفر للـ route الحالي.', 'Requests a fresh RSC payload from the server for the current route.'],
            [11, 'بيمسح حالة الـ error في الـ boundary عشان يعرض المحتوى الجديد.', 'Clears the boundary\'s error state so the new content renders.'],
          ],
        }),
        table(
          [t('الـ error حصل في', 'Error thrown in'), t('مين بيمسكه', 'Caught by')],
          [t('`dashboard/orders/page.tsx` أو children', '`dashboard/orders/page.tsx` or its children'), '`dashboard/orders/error.tsx`'],
          ['`dashboard/orders/layout.tsx`', t('`dashboard/error.tsx` (الـ parent)', '`dashboard/error.tsx` (the parent)')],
          ['`app/layout.tsx` (root)', '`app/global-error.tsx`'],
          [t('`onClick` handler', '`onClick` handler'), t('ولا boundary — Error Boundaries مش بتمسك errors الـ event handlers، استخدم try/catch و state', 'No boundary — Error Boundaries do not catch event-handler errors; use try/catch and state')],
        ),
        best(
          "فرّق بين **expected errors** و **unexpected errors**. الـ expected (validation فشل، الكوبون منتهي، الرصيد في فودافون كاش مش كفاية) رجعها كـ value من الـ Server Action واعرضها في الـ form — شوف [[nextjs-server-actions]]. الـ `error.tsx` للحاجات اللي ماكنتش متوقعها (bug، DB واقعة).",
          "Distinguish **expected** from **unexpected** errors. Expected ones (validation failed, coupon expired, insufficient wallet balance) should be returned as values from the Server Action and shown in the form — see [[nextjs-server-actions]]. `error.tsx` is for things you did not anticipate (bugs, a database outage).",
        ),
      ]),
      sec('global-error', t('الـ global-error.tsx', 'global-error.tsx'), [
        p(
          "طيب لو الـ error حصل في الـ root layout نفسه؟ مفيش `error.tsx` فوقه. هنا بييجي `app/global-error.tsx`: لما بيشتغل، بيستبدل الـ root layout بالكامل، فلازم يعرّف `<html>` و `<body>` بنفسه. وبرضه لازم Client Component.",
          "What if the error happens in the root layout itself? There is no `error.tsx` above it. That is what `app/global-error.tsx` is for: when active it replaces the entire root layout, so it must define its own `<html>` and `<body>`. It too must be a Client Component.",
        ),
        code('tsx', `
          'use client';

          export default function GlobalError({
            error,
            reset,
          }: {
            error: Error & { digest?: string };
            reset: () => void;
          }) {
            return (
              <html lang="en">
                <body>
                  <h1>Something went wrong</h1>
                  <p>Error id: {error.digest}</p>
                  <button onClick={() => reset()}>Reload</button>
                </body>
              </html>
            );
          }
        `, {
          title: t('app/global-error.tsx', 'app/global-error.tsx'),
          notes: [
            ['11-12', 'لازم `<html>` و `<body>` لأن الـ root layout مش هيترسم خالص في الحالة دي.', '`<html>` and `<body>` are required because the root layout is not rendered at all in this state.'],
          ],
        }),
        tip(
          "الـ global CSS والـ fonts اللي في الـ root layout مش هتتطبق هنا تلقائي. خلي التصميم بسيط ومستقل (inline styles أو import CSS جوه الملف).",
          "Global CSS and fonts from the root layout are not applied here automatically. Keep the design simple and self-contained (inline styles or import CSS in this file).",
        ),
      ]),
      sec('not-found', t('الـ not-found.tsx و notFound()', 'not-found.tsx and notFound()'), [
        p(
          "`not-found.tsx` بيشتغل في حالتين: (1) الـ URL مش مطابق أي route — هنا الـ root `app/not-found.tsx` بيتعرض. (2) إنت ناديت `notFound()` من `next/navigation` جوه segment — هنا أقرب `not-found.tsx` للـ segment ده بيتعرض. في الحالتين الـ response بيرجع **404**.",
          "`not-found.tsx` renders in two cases: (1) the URL matches no route — the root `app/not-found.tsx` is shown. (2) You call `notFound()` from `next/navigation` in a segment — the nearest `not-found.tsx` for that segment is shown. Both return a **404** response.",
        ),
        code('tsx', `
          import { notFound } from 'next/navigation';
          import { db } from '@/lib/db';

          export default async function DishPage({
            params,
          }: {
            params: Promise<{ slug: string; dishId: string }>;
          }) {
            const { slug, dishId } = await params;
            const dish = await db.dish.findFirst({
              where: { id: dishId, restaurant: { slug } },
            });

            if (!dish) notFound();

            return <h1>{dish.name} — {dish.price} EGP</h1>;
          }
        `, {
          title: t('app/restaurants/[slug]/dishes/[dishId]/page.tsx', 'app/restaurants/[slug]/dishes/[dishId]/page.tsx'),
          notes: [
            ['10-12', 'بنجيب الأكلة ونتأكد إنها تبع المطعم ده فعلا — عشان `/restaurants/a/dishes/<id بتاع مطعم b>` مايشتغلش.', 'Fetch the dish and ensure it belongs to this restaurant — so a dish id from restaurant b under restaurant a does not resolve.'],
            [14, '`notFound()` نوعها `never` — بترمي error وبيتمسك بالـ not-found boundary، و TypeScript بيعرف إن `dish` مش null بعدها.', '`notFound()` returns `never` — it throws, the not-found boundary catches it, and TypeScript narrows `dish` to non-null.'],
          ],
        }),
        code('tsx', `
          import Link from 'next/link';

          export default function DishNotFound() {
            return (
              <div>
                <h2>This dish is no longer on the menu</h2>
                <Link href="/restaurants">Browse restaurants</Link>
              </div>
            );
          }
        `, {
          title: t('app/restaurants/[slug]/dishes/[dishId]/not-found.tsx', 'app/restaurants/[slug]/dishes/[dishId]/not-found.tsx'),
          notes: [[3, 'الـ `not-found` مش بيستقبل props. لو محتاج data، اعمل fetch جواه (هو Server Component عادي).', '`not-found` receives no props. If you need data, fetch it inside (it is a regular Server Component).']],
          output: 'HTTP/1.1 404 Not Found',
        }),
        info(
          "لو الـ response كان بدأ يعمل streaming بالفعل (مثلا الـ `notFound()` اتنادت جوه `<Suspense>` بعد ما الـ shell اتبعت)، الـ status code اتبعت 200 خلاص ومينفعش يتغير. Next.js في الحالة دي بيضيف `<meta name=\"robots\" content=\"noindex\">` عشان محركات البحث ماتعملش index للصفحة. عشان كده نادي `notFound()` بدري — قبل أي Suspense — لو الـ 404 الحقيقي مهم.",
          "If the response has already started streaming (e.g. `notFound()` is called inside `<Suspense>` after the shell was sent), the 200 status has been sent and cannot change. Next.js then injects `<meta name=\"robots\" content=\"noindex\">` so search engines do not index the page. Call `notFound()` early — before any Suspense boundary — when a real 404 status matters.",
        ),
      ]),
      sec('redirects-auth-interrupts', t('الـ Redirects و forbidden / unauthorized', 'Redirects and forbidden / unauthorized'), [
        p(
          "زي `notFound()`، فيه functions تانية بتقطع الـ rendering عن طريق throw: `redirect()` و `permanentRedirect()`، ومؤخرا `forbidden()` و `unauthorized()`. كلهم من `next/navigation`، وكلهم مينفعش يتنادوا جوه try/catch بيبلع الـ errors.",
          "Like `notFound()`, other functions interrupt rendering by throwing: `redirect()` and `permanentRedirect()`, and more recently `forbidden()` and `unauthorized()`. All come from `next/navigation`, and none should be called inside a try/catch that swallows errors.",
        ),
        table(
          [t('الـ function', 'Function'), t('الـ status', 'Status'), t('الاستخدام', 'Use case')],
          ['`redirect(url)`', t('307 (303 من Server Action)', '307 (303 from a Server Action)'), t('مؤقت: مش logged in، بعد إنشاء أوردر روح لصفحته', 'Temporary: not logged in, after creating an order go to its page')],
          ['`permanentRedirect(url)`', '308', t('دائم: الـ slug اتغير، الـ URL القديم يروح للجديد (SEO بينقل الـ ranking)', 'Permanent: a slug changed, old URL points to new (SEO transfers ranking)')],
          ['`notFound()`', '404', t('الـ resource مش موجود', 'Resource does not exist')],
          ['`unauthorized()`', '401', t('مش authenticated خالص — بيعرض `unauthorized.tsx`', 'Not authenticated — renders `unauthorized.tsx`')],
          ['`forbidden()`', '403', t('authenticated بس مالوش صلاحية — بيعرض `forbidden.tsx`', 'Authenticated but lacks permission — renders `forbidden.tsx`')],
        ),
        code('tsx', `
          import { permanentRedirect } from 'next/navigation';
          import { findRestaurantBySlugOrAlias } from '@/lib/restaurants';

          export default async function RestaurantPage({
            params,
          }: {
            params: Promise<{ slug: string }>;
          }) {
            const { slug } = await params;
            const restaurant = await findRestaurantBySlugOrAlias(slug);

            if (restaurant && restaurant.slug !== slug) {
              permanentRedirect('/restaurants/' + restaurant.slug);
            }

            return <h1>{restaurant?.name}</h1>;
          }
        `, {
          notes: [
            ['12-14', 'المطعم غير اسمه من `abou-tarek-old` لـ `abou-tarek`: أي لينك قديم أو نتيجة Google بتتحول بـ 308.', 'The restaurant renamed from `abou-tarek-old` to `abou-tarek`: any old link or Google result gets a 308.'],
          ],
          output: 'GET /restaurants/abou-tarek-old\nHTTP/1.1 308 Permanent Redirect\nLocation: /restaurants/abou-tarek',
        }),
        version(
          "Next.js 15.1 (experimental): `forbidden()` و `unauthorized()` مع ملفات `forbidden.tsx` و `unauthorized.tsx`. محتاجين تفعيل `experimental.authInterrupts` في `next.config.ts`، والـ API ممكن يتغير — ماتعتمدش عليهم في production من غير ما تراجع الـ docs بتاعة الـ version بتاعتك.",
          "Next.js 15.1 (experimental): `forbidden()` and `unauthorized()` with `forbidden.tsx` and `unauthorized.tsx` files. They require `experimental.authInterrupts` in `next.config.ts`, and the API may change — check the docs for your exact version before relying on them in production.",
        ),
        code('tsx', `
          // next.config.ts
          import type { NextConfig } from 'next';
          const nextConfig: NextConfig = {
            experimental: { authInterrupts: true },
          };
          export default nextConfig;

          // app/admin/page.tsx
          import { forbidden, unauthorized } from 'next/navigation';
          import { verifySession } from '@/lib/auth';

          export default async function AdminPage() {
            const session = await verifySession();
            if (!session) unauthorized();
            if (session.user.role !== 'admin') forbidden();
            return <h1>Admin panel</h1>;
          }
        `, {
          notes: [
            [4, 'الـ flag التجريبي اللي بيفعّل الـ APIs دي.', 'The experimental flag that enables these APIs.'],
            [14, 'مفيش session = 401 ويعرض `app/unauthorized.tsx` (مثلا فيه login form).', 'No session = 401 and renders `app/unauthorized.tsx` (e.g. with a login form).'],
            [15, 'logged in بس مش admin = 403 ويعرض `app/forbidden.tsx`.', 'Logged in but not admin = 403 and renders `app/forbidden.tsx`.'],
          ],
        }),
        mistake(
          "تعتمد على `redirect` في layout كـ \"حماية\" لكل الصفحات تحته. الـ layout مش بيتعمل له re-render مع كل navigation، والـ Server Actions والـ Route Handlers مش بتعدي عليه. اعمل الـ auth check قريب من الـ data (في الـ page، الـ action، والـ data access layer). التفاصيل في [[nextjs-authentication]].",
          "Relying on `redirect` in a layout as \"protection\" for every page below it. Layouts do not re-render on every navigation, and Server Actions and Route Handlers bypass them. Perform auth checks close to the data (in the page, the action and the data access layer). Details in [[nextjs-authentication]].",
        ),
      ]),
      sec('special-files-best-practices', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        ul(
          ["نسيان `'use client'` في `error.tsx` أو `global-error.tsx` — build error.",
           "Forgetting `'use client'` in `error.tsx` or `global-error.tsx` — a build error."],
          ["توقع إن `error.tsx` هيمسك errors الـ layout اللي جنبه — هو جوه الـ layout، فالـ parent هو اللي بيمسكها.",
           "Expecting `error.tsx` to catch errors from the sibling layout — it sits inside the layout, so the parent catches them."],
          ["عرض `error.message` للمستخدم والاعتماد عليه — في الـ production الرسالة بتاعة الـ server errors بتتشال.",
           "Showing `error.message` to users and relying on it — production strips server error messages."],
          ["عمل `return null` بدل `notFound()` لما الداتا مش موجودة — الصفحة بترجع 200 فاضية، وده وحش للـ SEO.",
           "Returning `null` instead of calling `notFound()` when data is missing — the page returns an empty 200, bad for SEO."],
        ),
        mistake(
          "تعمل `loading.tsx` في كل فولدر من غير تفكير. الـ loading states الكتير المتداخلة بتعمل \"flashing\" مزعج. حط `loading.tsx` في الـ segments اللي فعلا فيها data بطيئة، واستخدم `<Suspense>` يدوي للتحكم الدقيق.",
          "Adding `loading.tsx` to every folder without thinking. Many nested loading states cause annoying flashing. Place `loading.tsx` where data is actually slow, and use manual `<Suspense>` for fine-grained control.",
        ),
        best(
          "الحد الأدنى لأي تطبيق production: `app/not-found.tsx` بتصميم الموقع، `app/error.tsx` عام، `app/global-error.tsx`، و `error.tsx` + `loading.tsx` في الـ segments المهمة (checkout، dashboard). وابعت كل error للـ monitoring مع الـ `digest`.",
          "A production baseline: a branded `app/not-found.tsx`, a generic `app/error.tsx`, `app/global-error.tsx`, plus `error.tsx` and `loading.tsx` in critical segments (checkout, dashboard). Report every error to monitoring along with its `digest`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الترتيب الصحيح للـ special files من بره لجوه؟', 'What is the correct order of special files from outermost to innermost?'),
        options: [
          t('layout ثم error ثم template ثم loading ثم page', 'layout, error, template, loading, page'),
          t('layout ثم template ثم error ثم loading ثم not-found ثم page', 'layout, template, error, loading, not-found, page'),
          t('template ثم layout ثم loading ثم error ثم page', 'template, layout, loading, error, page'),
          t('error ثم layout ثم loading ثم page', 'error, layout, loading, page'),
        ],
        answer: 1,
        explanation: t('ده الترتيب اللي Next.js بيبني بيه الشجرة، وبيفسر ليه `error.tsx` مش بيمسك errors الـ layout.', 'This is the order Next.js composes, explaining why `error.tsx` cannot catch layout errors.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`app/dashboard/layout.tsx` رمى error. مين هيمسكه؟', '`app/dashboard/layout.tsx` throws. Which boundary catches it?'),
        options: [t('`app/dashboard/error.tsx`', '`app/dashboard/error.tsx`'), t('`app/dashboard/loading.tsx`', '`app/dashboard/loading.tsx`'), t('محدش', 'Nothing'), t('`app/error.tsx`', '`app/error.tsx`')],
        answer: 3,
        explanation: t('الـ error boundary بتاع dashboard جوه الـ layout، فالـ error بيطلع لأقرب boundary في الـ parent segment.', 'The dashboard error boundary sits inside its layout, so the error bubbles to the nearest boundary in the parent segment.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `error.tsx` لازم يكون Client Component؟', 'Why must `error.tsx` be a Client Component?'),
        options: [t('عشان الـ SEO', 'For SEO'), t('عشان يقدر يعمل fetch', 'So it can fetch data'), t('عشان Error Boundaries في React بتشتغل على الـ client ومحتاجة state و handlers زي `reset`', 'Because React Error Boundaries run on the client and need state and handlers like `reset`'), t('مش لازم', 'It does not have to be')],
        answer: 2,
        explanation: t('الـ boundary بيحتفظ بحالة الـ error وبيعرض UI تفاعلي فيه زرار retry — ده client behavior.', 'The boundary holds error state and renders interactive retry UI — client behavior.'),
        difficulty: 'beginner',
      },
      {
        q: t('slug المنتج اتغير وعايز الـ URL القديم يتحول للجديد ويحافظ على ترتيب Google. تستخدم إيه؟', 'A product slug changed and the old URL must point to the new one while keeping Google ranking. What do you use?'),
        options: [t('`permanentRedirect()` (308)', '`permanentRedirect()` (308)'), t('`redirect()` (307)', '`redirect()` (307)'), t('`notFound()`', '`notFound()`'), t('`router.push()`', '`router.push()`')],
        answer: 0,
        explanation: t('الـ 308 بيقول لمحركات البحث إن النقل دائم فبتنقل الـ ranking. الـ 307 مؤقت.', 'A 308 tells search engines the move is permanent so ranking transfers. 307 is temporary.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('صفحة أوردر بـ loading و error و not-found', 'An order page with loading, error and not-found'),
        difficulty: 'intermediate',
        requirements: [
          t('`/orders/[id]` بيجيب الأوردر من function بتأخر 1 ثانية', '`/orders/[id]` loads the order from a function that delays 1 second'),
          t('لو الـ id مش موجود: `notFound()` مع `not-found.tsx` خاص بالأوردرات', 'If the id does not exist: `notFound()` with an orders-specific `not-found.tsx`'),
          t('لو الـ id هو `crash`: ارمي error واعرضه في `error.tsx` بزرار retry بيعمل `router.refresh()` و `reset()`', 'If the id is `crash`: throw an error shown by `error.tsx` with a retry button calling `router.refresh()` and `reset()`'),
          t('`loading.tsx` بـ skeleton', '`loading.tsx` with a skeleton'),
        ],
        hints: [
          t('`notFound()` لازم تتنادى قبل الـ return، ونوعها `never`.', '`notFound()` must be called before the return; its type is `never`.'),
          t('افتكر `\'use client\'` في `error.tsx`.', 'Remember `\'use client\'` in `error.tsx`.'),
        ],
        expected: t('الـ skeleton يظهر ثانية، و `/orders/999` بيرجع 404 برسالة الأوردرات، و `/orders/crash` بيعرض error UI والـ sidebar شغال.', 'The skeleton shows for a second, `/orders/999` returns 404 with the orders message, `/orders/crash` shows error UI while the sidebar keeps working.'),
        solution: {
          lang: 'tsx',
          code: `// app/orders/[id]/page.tsx
import { notFound } from 'next/navigation';

const orders: Record<string, { id: string; total: number }> = {
  '1': { id: '1', total: 240 },
};

async function getOrder(id: string) {
  await new Promise((r) => setTimeout(r, 1000));
  if (id === 'crash') throw new Error('Payment service timeout');
  return orders[id] ?? null;
}

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();
  return <h1>Order #{order.id}: {order.total} EGP</h1>;
}

// app/orders/[id]/loading.tsx
export default function Loading() {
  return <div className="h-10 w-64 animate-pulse rounded bg-gray-200" />;
}

// app/orders/[id]/not-found.tsx
export default function OrderNotFound() {
  return <p>We could not find this order.</p>;
}

// app/orders/[id]/error.tsx
'use client';
import { startTransition } from 'react';
import { useRouter } from 'next/navigation';

export default function OrderError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  return (
    <div role="alert">
      <p>Something went wrong (ref {error.digest}).</p>
      <button onClick={() => startTransition(() => { router.refresh(); reset(); })}>Retry</button>
    </div>
  );
}`,
        },
        explanation: t(
          'كل حالة ليها boundary: Suspense للتحميل، not-found boundary للـ 404، و error boundary للـ crash. الـ retry بيجيب payload جديد من السيرفر قبل ما يمسح حالة الـ error.',
          'Each state has its own boundary: Suspense for loading, the not-found boundary for 404 and the error boundary for crashes. Retry fetches a fresh server payload before clearing the error state.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح إزاي Next.js بيعمل implement لـ `loading.tsx` و `error.tsx`.', 'Explain how Next.js implements `loading.tsx` and `error.tsx`.'),
        a: t(
          'بيبني لكل segment شجرة: Layout ثم Template ثم ErrorBoundary (fallback = error.tsx) ثم Suspense (fallback = loading.tsx) ثم NotFound boundary ثم Page. فـ loading هو Suspense fallback بيظهر وقت الـ await وبيعمل stream للمحتوى بعد كده، و error هو React Error Boundary على الـ client عشان كده لازم `\'use client\'`.',
          'For each segment it builds: Layout, Template, ErrorBoundary (fallback = error.tsx), Suspense (fallback = loading.tsx), NotFound boundary, then Page. So loading is a Suspense fallback shown while awaiting, with content streamed in afterward, and error is a client-side React Error Boundary, hence `\'use client\'`.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [
          t('ليه الـ error في الـ layout مش بيتمسك بالـ error.tsx اللي جنبه؟', 'Why is a layout error not caught by the sibling error.tsx?'),
          t('إيه الـ `digest`؟', 'What is the `digest`?'),
        ],
        mistakes: [t('تقول إن loading.tsx بيعمل spinner بـ JavaScript على الـ client بس.', 'Saying loading.tsx is merely a client-side JavaScript spinner.')],
      },
      {
        q: t('صفحة منتج بتعمل `notFound()` جوه component متلفوف في Suspense، والـ SEO tool بيقول إن الصفحة بترجع 200. ليه وإزاي تصلحه؟', 'A product page calls `notFound()` inside a Suspense-wrapped component, and an SEO tool reports a 200 status. Why, and how do you fix it?'),
        a: t(
          'لأن الـ streaming بدأ والـ headers (بما فيها 200) اتبعتت قبل ما `notFound()` تتنادى. Next.js بيضيف `noindex` meta بس الـ status مش هيتغير. الحل: اعمل الـ existence check في الـ page قبل أي Suspense boundary (fetch سريع للـ id) ونادي `notFound()` هناك.',
          'Because streaming had started and the headers (including 200) were sent before `notFound()` ran. Next.js injects a `noindex` meta tag but cannot change the status. Fix: perform the existence check in the page before any Suspense boundary (a quick lookup by id) and call `notFound()` there.',
        ),
        level: 'advanced',
        kind: 'debugging',
        followUps: [t('هل الـ noindex كفاية للـ SEO؟', 'Is noindex enough for SEO?')],
        mistakes: [t('تشيل الـ Suspense كله وتخسر الـ streaming بدل ما تنقل الـ check بس.', 'Removing all Suspense and losing streaming instead of moving only the check.')],
      },
      {
        q: t('إيه الفرق بين `redirect` و `permanentRedirect` و `router.push`؟', 'What is the difference between `redirect`, `permanentRedirect` and `router.push`?'),
        a: t(
          '`redirect` على السيرفر بيرجع 307 (أو 303 بعد Server Action) — مؤقت. `permanentRedirect` بيرجع 308 — دائم ومحركات البحث بتنقل الـ ranking. الاتنين بيعملوا throw. `router.push` على الـ client من event handler وبيعمل soft navigation من غير HTTP redirect.',
          '`redirect` on the server responds 307 (or 303 after a Server Action) — temporary. `permanentRedirect` responds 308 — permanent, so search engines transfer ranking. Both throw. `router.push` runs on the client from an event handler and performs a soft navigation with no HTTP redirect.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه مينفعش تحط redirect في try/catch؟', 'Why can redirect not go inside a try/catch?')],
        mistakes: [t('تستخدم `router.push` في Server Component.', 'Using `router.push` in a Server Component.')],
      },
    ],
    related: ['nextjs-routing', 'nextjs-data-fetching', 'nextjs-server-actions', 'nextjs-authentication', 'react'],
    realWorld: [
      t('Dashboards بـ `error.tsx` لكل widget فلو جزء وقع الباقي يفضل شغال.', 'Dashboards with an `error.tsx` per panel so one failure does not break the rest.'),
      t('متاجر بتستخدم `permanentRedirect` لما المنتج يتغير اسمه وتحافظ على ترتيب Google.', 'Stores using `permanentRedirect` when product names change, preserving search ranking.'),
      t('صفحات checkout بـ `loading.tsx` عشان المستخدم يحس إن الضغطة اتسجلت فورا.', 'Checkout pages with `loading.tsx` so users feel their click registered instantly.'),
    ],
  },
];
