import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 12. nextjs-deployment-performance
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-deployment-performance',
    title: t('الـ Deployment والأداء في الإنتاج', 'Deployment and Production Performance'),
    summary: t(
      'تقرا output الـ `next build`، وتختار بين Vercel و Node server و Docker بـ `standalone` و static export، وتعرف مشاكل الـ self-hosting (الـ cache المشترك، الـ env vars، الـ version skew)، وتحسن الأداء بـ `next/dynamic` والـ bundle analyzer والـ Web Vitals.',
      'Read `next build` output, choose between Vercel, a Node server, Docker with `standalone` and static export, understand self-hosting pitfalls (shared cache, env vars, version skew), and improve performance with `next/dynamic`, the bundle analyzer and Web Vitals.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    group: t('الإنتاج', 'Production'),
    prerequisites: ['nextjs-caching-revalidation', 'nextjs-images-fonts'],
    objectives: [
      t('تقرا جدول الـ routes في `next build` وتعرف كل صفحة static ولا dynamic', 'Read the `next build` route table and know whether each page is static or dynamic'),
      t('تختار deployment target مناسب وتكتب Dockerfile بـ `output: \'standalone\'`', 'Choose a deployment target and write a Dockerfile using `output: \'standalone\'`'),
      t('تتعامل مع الـ env vars والـ ISR cache والـ Server Actions key لما يبقى عندك أكتر من instance', 'Handle env vars, the ISR cache and the Server Actions key across multiple instances'),
      t('تقلل الـ JavaScript بتاع الـ client وتقيس الـ Web Vitals الحقيقية', 'Reduce client JavaScript and measure real-user Web Vitals'),
    ],
    sections: [
      sec('build-output', t('اقرا الـ `next build` كويس', 'Read `next build` carefully'), [
        p(
          "بص، أهم أداة أداء عندك هي الجدول اللي `next build` بيطبعه. بيقولك كل route اتعمل إزاي — ولو صفحة كنت فاكرها static طلعت dynamic، يبقى فيه حاجة (زي `cookies()` أو `searchParams`) خلتها تتعمل render مع كل request.",
          "Your most important performance tool is the table `next build` prints. It tells you how each route was built — and if a page you assumed static is dynamic, something (like `cookies()` or `searchParams`) made it render on every request.",
        ),
        code('bash', `
          $ next build
          ▲ Next.js 16.0.0 (Turbopack)
          ✓ Compiled successfully in 9.8s
          Route (app)                              Size  First Load JS
          ┌ ○ /                                   2.1 kB        118 kB
          ├ ○ /about                               512 B        116 kB
          ├ ● /restaurants/[slug]                 3.4 kB        121 kB
          ├   ├ /restaurants/koshary-eltahrir
          ├   └ [+1,998 more paths]
          ├ ◐ /menu                               1.9 kB        119 kB
          ├ ƒ /dashboard                          8.7 kB        163 kB
          └ ƒ /api/orders                            0 B          0 B

          ○  (Static)   prerendered as static content
          ●  (SSG)      prerendered as static HTML (uses generateStaticParams)
          ◐  (Partial Prerender) static shell with dynamic streamed content
          ƒ  (Dynamic)  server-rendered on demand
        `, {
          notes: [
            [5, '`○` = HTML جاهز وقت الـ build، بيتخدم من الـ CDN — أسرع حاجة.', '`○` = HTML ready at build time, served from the CDN — the fastest.'],
            [7, '`●` = صفحات dynamic route اتولدت مسبقا بـ `generateStaticParams`.', '`●` = dynamic-route pages pregenerated via `generateStaticParams`.'],
            [10, '`◐` = static shell + أجزاء dynamic جوه `<Suspense>` (Cache Components / PPR).', '`◐` = a static shell + dynamic parts inside `<Suspense>` (Cache Components / PPR).'],
            [11, '`ƒ` = render مع كل request. 163 kB JS أكبر من الباقي — يستاهل تحقيق.', '`ƒ` = rendered per request. 163 kB of JS is larger than the rest — worth investigating.'],
          ],
        }),
        version(
          "Next.js 16: Turbopack بقى الـ bundler الافتراضي لـ `next dev` و `next build` (Webpack لسه متاح بـ `--webpack`). والـ build بقى أسرع بشكل ملحوظ.",
          "Next.js 16: Turbopack is the default bundler for both `next dev` and `next build` (Webpack is still available with `--webpack`), making builds noticeably faster.",
        ),
        tip(
          "\"First Load JS\" هو اللي المستخدم بيحمله أول مرة يفتح الصفحة دي. لو بيزيد مع كل PR، حط budget في الـ CI.",
          "\"First Load JS\" is what a user downloads when first opening that page. If it grows with every PR, add a budget check in CI.",
        ),
      ]),
      sec('targets', t('تعمل deploy فين؟', 'Where to deploy?'), [
        table(
          [t('الاختيار', 'Option'), t('بيدعم', 'Supports'), t('مناسب لـ', 'Good for'), t('خلي بالك', 'Watch out')],
          ['Vercel', t('كل الـ features بدون إعداد', 'Every feature with zero config'), t('أسرع بداية، فرق صغيرة', 'Fastest start, small teams'), t('التكلفة مع الـ traffic العالي', 'Cost at high traffic')],
          ['Netlify / Cloudflare (adapters)', t('أغلب الـ features', 'Most features'), t('لو أنت أصلا على المنصة', 'If you are already on the platform'), t('features جديدة ممكن تتأخر', 'New features may lag')],
          [t('Node server (`next start`)', 'Node server (`next start`)'), t('كل الـ features', 'Every feature'), t('VPS، PM2', 'A VPS, PM2'), t('إنت مسؤول عن الـ cache والـ scaling', 'You own caching and scaling')],
          [t('Docker (`standalone`)', 'Docker (`standalone`)'), t('كل الـ features', 'Every feature'), t('Kubernetes، ECS، Cloud Run', 'Kubernetes, ECS, Cloud Run'), t('cache مشترك بين الـ replicas', 'A shared cache across replicas')],
          [t('Static export (`output: \'export\'`)', 'Static export (`output: \'export\'`)'), t('مفيش server features', 'No server features'), t('S3، GitHub Pages، Nginx', 'S3, GitHub Pages, Nginx'), t('مفيش SSR/ISR/Actions/proxy/image optimizer', 'No SSR/ISR/Actions/proxy/image optimizer')],
        ),
        code('typescript', `
          // next.config.ts
          import type { NextConfig } from 'next';

          const config: NextConfig = {
            output: 'standalone',
            poweredByHeader: false,
          };
          export default config;
        `, {
          notes: [
            [5, 'بيعمل `.next/standalone` فيه `server.js` + الـ `node_modules` اللي محتاجها بس (tracing).', 'Produces `.next/standalone` with `server.js` + only the `node_modules` actually needed (tracing).'],
            [6, 'بيشيل header `X-Powered-By: Next.js`.', 'Removes the `X-Powered-By: Next.js` header.'],
          ],
        }),
        code('dockerfile', `
          FROM node:22-alpine AS deps
          WORKDIR /app
          COPY package.json package-lock.json ./
          RUN npm ci

          FROM node:22-alpine AS build
          WORKDIR /app
          COPY --from=deps /app/node_modules ./node_modules
          COPY . .
          ARG NEXT_PUBLIC_API_URL
          ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
          RUN npm run build

          FROM node:22-alpine AS run
          WORKDIR /app
          ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
          RUN addgroup -S app && adduser -S app -G app
          COPY --from=build --chown=app:app /app/.next/standalone ./
          COPY --from=build --chown=app:app /app/.next/static ./.next/static
          COPY --from=build --chown=app:app /app/public ./public
          USER app
          EXPOSE 3000
          CMD ["node", "server.js"]
        `, {
          notes: [
            ['10-11', 'الـ `NEXT_PUBLIC_*` بتتحقن في الـ JS **وقت الـ build** — لازم تبقى موجودة هنا مش وقت الـ run.', '`NEXT_PUBLIC_*` vars are inlined into JS **at build time** — they must exist here, not at runtime.'],
            [18, 'الـ standalone مش بينسخ `public` و `.next/static` — لازم تنسخهم إنت (أو تحطهم على CDN).', 'Standalone does not copy `public` and `.next/static` — copy them yourself (or put them on a CDN).'],
            [21, 'ماتشغلش الـ container كـ root.', 'Do not run the container as root.'],
          ],
          output: `
            $ docker build -t akla-web --build-arg NEXT_PUBLIC_API_URL=https://api.akla.com .
            $ docker images akla-web
            REPOSITORY   TAG      SIZE
            akla-web     latest   182MB
          `,
        }),
      ]),
      sec('self-hosting', t('مشاكل الـ self-hosting مع أكتر من instance', 'Self-hosting pitfalls with multiple instances'), [
        p(
          "على Vercel الحاجات دي محلولة. لما تشغل 3 replicas ورا load balancer إنت اللي لازم تفكر فيها:",
          "On Vercel these are solved for you. When you run 3 replicas behind a load balancer, you must handle them yourself:",
        ),
        diagram(`
          flowchart LR
            U["Users"] --> LB["Load balancer"]
            LB --> A["Replica A"]
            LB --> B["Replica B"]
            LB --> C["Replica C"]
            A --> R[("Shared cache - Redis")]
            B --> R
            C --> R
            A --> DB[("Database")]
            B --> DB
            C --> DB
        `, t('الـ replicas لازم تشارك الـ data cache والـ ISR', 'Replicas must share the data cache and ISR')),
        ul(
          ["**الـ ISR/data cache**: افتراضيا على الـ disk بتاع كل instance. `revalidateTag` على A مش هيمسح cache الـ B. الحل `cacheHandler` (أو `cacheHandlers` مع `use cache`) بيكتب في Redis.", "**ISR/data cache**: by default on each instance's disk. `revalidateTag` on A will not clear B's cache. The fix is a `cacheHandler` (or `cacheHandlers` with `use cache`) writing to Redis."],
          ["**Server Actions encryption key**: الـ closures المشفرة لازم كل الـ instances تفكها. حط نفس `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` في كلهم.", "**Server Actions encryption key**: encrypted closures must be decryptable on every instance. Set the same `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` on all of them."],
          ["**Version skew**: مستخدم فاتح النسخة القديمة والسيرفر بقى الجديدة — الـ action IDs اتغيرت. `deploymentId` في `next.config` بيخلي Next يعمل hard reload بدل errors غامضة.", "**Version skew**: a user has the old version open while the server runs the new one — action IDs changed. `deploymentId` in `next.config` makes Next hard-reload instead of failing obscurely."],
          ["**Image optimizer**: بيستهلك CPU؛ اتأكد إن `sharp` متسطب (بييجي تلقائي في الـ standalone) أو استخدم CDN loader.", "**Image optimizer**: CPU-heavy; make sure `sharp` is installed (bundled in standalone) or use a CDN loader."],
          ["**الـ static assets**: حط `/_next/static` ورا CDN بـ `Cache-Control: immutable` — أسماء الملفات فيها hash.", "**Static assets**: put `/_next/static` behind a CDN with `Cache-Control: immutable` — filenames are hashed."],
        ),
        mistake(
          "تحط secret في `NEXT_PUBLIC_STRIPE_SECRET`. أي variable بيبدأ بـ `NEXT_PUBLIC_` بيتحط نصا في الـ JavaScript اللي بيروح للمتصفح. الـ secrets من غير prefix وتتقرا على السيرفر بس.",
          "Putting a secret in `NEXT_PUBLIC_STRIPE_SECRET`. Any variable prefixed `NEXT_PUBLIC_` is inlined verbatim into browser JavaScript. Secrets get no prefix and are read on the server only.",
        ),
        warn(
          "عشان تعمل build image واحدة وتعدي بيها على staging و production، ماتعتمدش على `NEXT_PUBLIC_*` للحاجات اللي بتختلف بين البيئات — اقراها على السيرفر (`process.env.API_URL`) ومررها للـ client كـ props.",
          "To build one image and promote it from staging to production, do not rely on `NEXT_PUBLIC_*` for environment-specific values — read them on the server (`process.env.API_URL`) and pass them to the client as props.",
        ),
      ]),
      sec('performance', t('تقليل الـ JavaScript وتحسين الأداء', 'Shrinking JavaScript and improving performance'), [
        p(
          "أكبر مكسب أداء في الـ App Router إنك تخلي أغلب الكود Server Components. كل `'use client'` بيضيف الـ component وكل اللي بيستورده للـ bundle. بعد كده: حمّل الحاجات التقيلة lazy، وابعد المكتبات الضخمة عن الـ client.",
          "The biggest performance win in the App Router is keeping most code as Server Components. Every `'use client'` adds that component and everything it imports to the bundle. Then: lazy-load heavy pieces and keep huge libraries off the client.",
        ),
        code('tsx', `
          'use client';
          import dynamic from 'next/dynamic';
          import { useState } from 'react';

          const MapPicker = dynamic(() => import('./map-picker'), {
            ssr: false,
            loading: () => <div className="h-80 animate-pulse bg-gray-100" />,
          });

          export function AddressStep() {
            const [showMap, setShowMap] = useState(false);
            return (
              <>
                <button onClick={() => setShowMap(true)}>Pick on map</button>
                {showMap && <MapPicker />}
              </>
            );
          }
        `, {
          notes: [
            [5, 'مكتبة الخرايط (~200 kB) بتتحمل في chunk لوحدها لما الزرار يتضغط بس.', 'The map library (~200 kB) loads in its own chunk only when the button is clicked.'],
            [6, '`ssr: false` مسموح في Client Components بس — للمكتبات اللي بتلمس `window`.', '`ssr: false` is only allowed in Client Components — for libraries touching `window`.'],
          ],
        }),
        code('bash', `
          # Find what is inflating your bundle
          npm i -D @next/bundle-analyzer
          ANALYZE=true npm run build   # opens treemaps for client, server and edge bundles
        `),
        code('tsx', `
          // app/web-vitals.tsx
          'use client';
          import { useReportWebVitals } from 'next/web-vitals';

          export function WebVitals() {
            useReportWebVitals((metric) => {
              navigator.sendBeacon('/api/vitals', JSON.stringify({
                name: metric.name, value: metric.value, rating: metric.rating, page: location.pathname,
              }));
            });
            return null;
          }
        `, {
          notes: [[7, '`sendBeacon` بيوصل حتى لو المستخدم قفل الـ tab — مناسب لـ INP و CLS اللي بيتحسبوا في الآخر.', '`sendBeacon` is delivered even when the tab closes — suitable for INP and CLS, which finalize late.']],
        }),
        table(
          [t('العَرَض', 'Symptom'), t('السبب المحتمل', 'Likely cause'), t('الحل', 'Fix')],
          [t('TTFB عالي', 'High TTFB'), t('صفحة `ƒ` بـ queries بطيئة متسلسلة', 'An `ƒ` page with slow sequential queries'), t('`Promise.all`، cache، أو static + Suspense', '`Promise.all`, caching, or static + Suspense')],
          [t('LCP عالي', 'High LCP'), t('صورة hero مش `preload` أو كبيرة', 'Hero image not `preload`ed or too large'), '`next/image` + `sizes`'],
          [t('INP عالي', 'High INP'), t('JS كتير أو scripts طرف تالت', 'Too much JS or third-party scripts'), t('Server Components، `dynamic`، `lazyOnload`', 'Server Components, `dynamic`, `lazyOnload`')],
          [t('CLS عالي', 'High CLS'), t('صور من غير أبعاد أو خطوط', 'Images without dimensions or fonts'), t('`next/image`، `next/font`', '`next/image`, `next/font`')],
        ),
        info(
          "للـ observability على السيرفر: ملف `instrumentation.ts` بيصدر `register()` بيشتغل مرة لما السيرفر يقوم — مكان تفعيل OpenTelemetry (`@vercel/otel`) أو Sentry. و `onRequestError` فيه بيمسك كل الـ errors اللي على السيرفر.",
          "For server observability: `instrumentation.ts` exports `register()`, run once on server start — the place to enable OpenTelemetry (`@vercel/otel`) or Sentry. Its `onRequestError` captures every server-side error.",
        ),
        best(
          "Checklist قبل الـ launch: build table مفيهوش `ƒ` غير المتوقع، Lighthouse على موبايل، `robots` مقفول على staging، الـ secrets مش `NEXT_PUBLIC_`، health check endpoint، error tracking، وcache مشترك لو فيه أكتر من replica.",
          "Pre-launch checklist: no unexpected `ƒ` in the build table, Lighthouse on mobile, `robots` closed on staging, no secrets in `NEXT_PUBLIC_`, a health-check endpoint, error tracking, and a shared cache if you run multiple replicas.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('صفحة `/menu` كانت `○` وبقت `ƒ` بعد PR. أكتر سبب محتمل؟', 'Page `/menu` was `○` and became `ƒ` after a PR. Most likely cause?'),
        options: [t('ضفت صورة', 'An image was added'), t('حد استخدم `cookies()` أو `headers()` أو `searchParams` فيها', 'Someone used `cookies()`, `headers()` or `searchParams` there'), t('غيرت الـ CSS', 'CSS changed'), t('ضفت `metadata`', '`metadata` was added')],
        answer: 1,
        explanation: t('الـ Dynamic APIs بتخلي الـ route يتعمل render مع كل request.', 'Dynamic APIs make the route render per request.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`NEXT_PUBLIC_API_URL` بيتحدد إمتى؟', 'When is `NEXT_PUBLIC_API_URL` resolved?'),
        options: [t('وقت الـ request', 'At request time'), t('وقت الـ build — بيتحط نصا في الـ JS', 'At build time — inlined into the JS'), t('وقت تشغيل الـ container', 'When the container starts'), t('في الـ browser', 'In the browser')],
        answer: 1,
        explanation: t('عشان كده تغييره بعد الـ build مش بيأثر على الـ client code.', 'That is why changing it after the build does not affect client code.'),
        difficulty: 'intermediate',
      },
      {
        q: t('3 replicas، و `revalidateTag(\'menu\')` اتنادى على واحد بس. إيه اللي بيحصل بالـ default؟', '3 replicas, and `revalidateTag(\'menu\')` ran on one. What happens by default?'),
        options: [t('الكل بيتحدث', 'All refresh'), t('الـ replicas التانية بتفضل تعرض الداتا القديمة', 'The other replicas keep serving stale data'), t('Error', 'An error'), t('الـ cache بيتمسح من الـ CDN', 'The CDN cache is purged')],
        answer: 1,
        explanation: t('محتاج cache handler مشترك (Redis).', 'You need a shared cache handler (Redis).'),
        difficulty: 'advanced',
      },
      {
        q: t('إيه اللي مش متاح مع `output: \'export\'`؟', 'What is unavailable with `output: \'export\'`?'),
        options: [t('Client Components', 'Client Components'), t('Server Actions و ISR و الـ proxy', 'Server Actions, ISR and the proxy'), t('`<Link>`', '`<Link>`'), t('CSS Modules', 'CSS Modules')],
        answer: 1,
        explanation: t('Static export = ملفات HTML/JS بس، مفيش Node server.', 'Static export = HTML/JS files only, no Node server.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('جهّز تطبيق Next.js لـ Kubernetes', 'Prepare a Next.js app for Kubernetes'),
        difficulty: 'advanced',
        requirements: [
          t('`next.config.ts` بـ `standalone` و `deploymentId` من env', '`next.config.ts` with `standalone` and `deploymentId` from env'),
          t('Route Handler `/api/health` بيرجع 200 و version', 'A `/api/health` Route Handler returning 200 and the version'),
          t('Dockerfile multi-stage بـ non-root user', 'A multi-stage Dockerfile with a non-root user'),
          t('اكتب الـ env vars اللي لازم تبقى متطابقة على كل الـ pods', 'List the env vars that must match across all pods'),
        ],
        hints: [t('`export const dynamic = \'force-dynamic\'` للـ health check عشان مايتعملش cache.', '`export const dynamic = \'force-dynamic\'` on the health check so it is never cached.')],
        expected: t('Image صغيرة بتقوم بـ `node server.js`، والـ readiness probe بيضرب `/api/health`.', 'A small image starting with `node server.js`, with the readiness probe hitting `/api/health`.'),
        solution: {
          lang: 'typescript',
          code: `// next.config.ts
import type { NextConfig } from 'next';
const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  deploymentId: process.env.DEPLOYMENT_ID, // e.g. the git SHA, set at build time
};
export default config;

// app/api/health/route.ts
export const dynamic = 'force-dynamic';
export function GET() {
  return Response.json({ status: 'ok', version: process.env.DEPLOYMENT_ID ?? 'dev' });
}

/* Dockerfile: same as the lesson, plus
   ARG DEPLOYMENT_ID
   ENV DEPLOYMENT_ID=$DEPLOYMENT_ID   (in the build stage)

   Env vars identical on every pod:
   - NEXT_SERVER_ACTIONS_ENCRYPTION_KEY  (decrypt action closures anywhere)
   - DEPLOYMENT_ID                       (baked at build; detects version skew)
   - SESSION_SECRET                      (verify session cookies on any pod)
   - REDIS_URL for the shared cache handler
*/`,
        },
        explanation: t(
          'الـ standalone بيصغر الـ image، والـ `deploymentId` بيحل مشكلة الـ version skew وقت الـ rolling update. الـ health check لازم dynamic عشان يعكس حالة الـ pod الحقيقية. والـ secrets المشتركة ضرورية عشان أي pod يقدر يخدم أي request.',
          'Standalone shrinks the image, and `deploymentId` addresses version skew during rolling updates. The health check must be dynamic to reflect the pod\'s real state. Shared secrets are essential so any pod can serve any request.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه التحديات لما تعمل self-host لـ Next.js بدل Vercel؟', 'What are the challenges of self-hosting Next.js instead of Vercel?'),
        a: t(
          'الـ ISR والـ data cache على disk كل instance فلازم cache handler مشترك (Redis) عشان الـ revalidation يوصل للكل. نفس الـ Server Actions encryption key على كل الـ instances. version skew وقت الـ deploy (`deploymentId`). الـ image optimizer بياكل CPU (CDN loader). الـ static assets على CDN. والـ observability (`instrumentation.ts`). ومعرفة إن `NEXT_PUBLIC_*` build-time.',
          'ISR and the data cache live on each instance\'s disk, so you need a shared cache handler (Redis) for revalidation to reach all of them. The same Server Actions encryption key everywhere. Version skew during deploys (`deploymentId`). The image optimizer is CPU-heavy (use a CDN loader). Static assets on a CDN. Observability (`instrumentation.ts`). And knowing `NEXT_PUBLIC_*` is build-time.',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
      {
        q: t('الـ First Load JS لصفحة الـ dashboard 400 kB. تقلله إزاي؟', 'The dashboard\'s First Load JS is 400 kB. How do you reduce it?'),
        a: t(
          'أشغل bundle analyzer وأشوف أكبر المكتبات. أنزل الـ `\'use client\'` لأقرب leaf component بدل ما يبقى على الصفحة كلها. أنقل الـ formatting والـ markdown والـ date libraries للسيرفر. أعمل `next/dynamic` للـ charts والـ editors والخرايط. أستبدل المكتبات التقيلة (moment → date-fns/Intl). وأحط budget في الـ CI.',
          'Run the bundle analyzer and find the largest libraries. Push `\'use client\'` down to the nearest leaf instead of the whole page. Move formatting, markdown and date libraries to the server. Use `next/dynamic` for charts, editors and maps. Swap heavy libraries (moment → date-fns/Intl). Add a budget check in CI.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['nextjs-caching-revalidation', 'nextjs-images-fonts', 'nextjs-pages-router-legacy', 'infra', 'fe-arch'],
    realWorld: [
      t('شركات كتير بتشغل Next.js على Kubernetes بـ standalone image و Redis cache handler.', 'Many companies run Next.js on Kubernetes with a standalone image and a Redis cache handler.'),
      t('المواقع التسويقية بتستخدم static export على S3 + CloudFront بتكلفة شبه صفر.', 'Marketing sites use static export on S3 + CloudFront at near-zero cost.'),
      t('الفرق بتحط performance budget على First Load JS في الـ CI عشان الأداء مايتدهورش مع الوقت.', 'Teams enforce a First Load JS budget in CI so performance does not degrade over time.'),
    ],
  },
];
