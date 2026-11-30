import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 8. nextjs-route-handlers-proxy
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-route-handlers-proxy',
    title: t('الـ Route Handlers والـ Proxy (middleware سابقا)', 'Route Handlers and Proxy (formerly Middleware)'),
    summary: t(
      'إزاي تبني API endpoints بـ `route.ts` باستخدام Web `Request`/`Response`، وإزاي `proxy.ts` (اللي كان اسمه `middleware.ts`) بيعترض الـ requests قبل الـ routing للـ redirects والـ rewrites والـ headers.',
      'How to build API endpoints with `route.ts` using Web `Request`/`Response`, and how `proxy.ts` (formerly `middleware.ts`) intercepts requests before routing for redirects, rewrites and headers.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['nextjs-server-actions'],
    objectives: [
      t('تكتب Route Handlers لكل HTTP method وتقرا params و query و body و headers', 'Write Route Handlers for each HTTP method and read params, query, body and headers'),
      t('تعرف إمتى Route Handler وإمتى Server Action وإمتى Server Component', 'Know when to use a Route Handler vs a Server Action vs a Server Component'),
      t('تكتب `proxy.ts` بـ `matcher` للـ redirects والـ rewrites والـ i18n والـ optimistic auth checks', 'Write `proxy.ts` with a `matcher` for redirects, rewrites, i18n and optimistic auth checks'),
      t('تفهم حدود الـ proxy وليه مايتعتمدش عليه لوحده في الأمان', 'Understand the proxy\'s limits and why it must not be your only security layer'),
    ],
    sections: [
      sec('route-handlers', t('الـ Route Handlers: `route.ts`', 'Route Handlers: `route.ts`'), [
        p(
          "بص، الـ Route Handler هو الـ API endpoint بتاع الـ App Router. ملف `route.ts` جوه أي فولدر في `app`، بيعمل export لـ functions بأسماء الـ HTTP methods (`GET`، `POST`، `PUT`، `PATCH`، `DELETE`، `HEAD`، `OPTIONS`). بيستخدم الـ Web standard `Request` و `Response` — نفس الـ APIs اللي في الـ browser و Deno و Cloudflare Workers.",
          "A Route Handler is the App Router's API endpoint. A `route.ts` file inside any folder in `app` exports functions named after HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`). It uses the Web-standard `Request` and `Response` — the same APIs as browsers, Deno and Cloudflare Workers.",
        ),
        code('typescript', `
          // app/api/dishes/route.ts  ->  /api/dishes
          import { NextRequest } from 'next/server';
          import { z } from 'zod';
          import { db } from '@/lib/db';

          export async function GET(req: NextRequest) {
            const search = req.nextUrl.searchParams;
            const page = Math.max(1, Number(search.get('page') ?? 1));
            const dishes = await db.dish.findMany({ skip: (page - 1) * 20, take: 20 });
            return Response.json({ page, data: dishes });
          }

          const CreateDish = z.object({ name: z.string().min(2), price: z.number().positive() });

          export async function POST(req: NextRequest) {
            const body = CreateDish.safeParse(await req.json().catch(() => null));
            if (!body.success) {
              return Response.json({ errors: body.error.flatten().fieldErrors }, { status: 422 });
            }
            const dish = await db.dish.create({ data: body.data });
            return Response.json(dish, { status: 201, headers: { Location: \`/api/dishes/\${dish.id}\` } });
          }
        `, {
          notes: [
            [7, '`nextUrl` إضافة من `NextRequest` فوق الـ `Request` العادي — فيه `searchParams` و `pathname` جاهزين.', '`nextUrl` is a `NextRequest` extra on top of `Request` — with ready `searchParams` and `pathname`.'],
            [16, '`.catch(() => null)` عشان body مش JSON مايوقعش الـ handler بـ 500.', '`.catch(() => null)` so a non-JSON body does not crash the handler with a 500.'],
            [21, 'status صح + `Location` header للـ resource الجديد — REST conventions.', 'Proper status + `Location` header for the new resource — REST conventions.'],
          ],
          output: `
            $ curl -X POST localhost:3000/api/dishes -H 'content-type: application/json' -d '{"name":"Fatta","price":120}'
            HTTP/1.1 201 Created
            Location: /api/dishes/17
            {"id":17,"name":"Fatta","price":120}
          `,
        }),
        code('typescript', `
          // app/api/dishes/[id]/route.ts  ->  /api/dishes/17
          export async function DELETE(
            _req: Request,
            { params }: { params: Promise<{ id: string }> },
          ) {
            const { id } = await params;
            await db.dish.delete({ where: { id: Number(id) } });
            return new Response(null, { status: 204 });
          }
        `, {
          notes: [[4, 'زي الـ pages، الـ `params` في Next.js 15+ هو Promise.', 'As with pages, `params` is a Promise in Next.js 15+.']],
        }),
        warn(
          "مينفعش يبقى `route.ts` و `page.tsx` في نفس الفولدر — الاتنين بيحاولوا يردوا على نفس الـ URL. عشان كده الـ convention إن الـ API تبقى تحت `app/api/...`.",
          "A `route.ts` and a `page.tsx` cannot live in the same folder — both would answer the same URL. That is why APIs conventionally live under `app/api/...`.",
        ),
        version(
          "Next.js 15: الـ `GET` handlers بقت **dynamic by default** (في 14 كانت static وبتتعمل cache). لو عايزها static: `export const dynamic = 'force-static'`، أو مع Cache Components في 16 استخدم `'use cache'` في function بتناديها.",
          "Next.js 15: `GET` handlers became **dynamic by default** (in 14 they were static and cached). To make one static: `export const dynamic = 'force-static'`, or with Cache Components in 16 call a `'use cache'` function from it.",
        ),
      ]),
      sec('when-route-handler', t('Route Handler ولا Server Action ولا Server Component؟', 'Route Handler, Server Action or Server Component?'), [
        table(
          [t('السيناريو', 'Scenario'), t('الاختيار', 'Choice'), t('ليه', 'Why')],
          [t('صفحتك محتاجة داتا', 'Your page needs data'), 'Server Component', t('مفيش hop على الشبكة', 'No network hop')],
          [t('form أو زرار في الـ UI بيعدل داتا', 'A UI form or button mutates data'), 'Server Action', t('تحديث الـ UI تلقائي و progressive enhancement', 'Automatic UI refresh and progressive enhancement')],
          [t('تطبيق موبايل أو طرف تالت بيستهلك API', 'A mobile app or third party consumes an API'), 'Route Handler', t('URL ثابت وأي method وأي client', 'Stable URL, any method, any client')],
          [t('Webhook من Stripe أو Paymob أو CMS', 'A webhook from Stripe, Paymob or a CMS'), 'Route Handler', t('محتاج raw body و signature verification', 'Needs the raw body and signature verification')],
          [t('Polling من Client Component', 'Polling from a Client Component'), 'Route Handler (GET)', t('Server Actions مش للقراءة', 'Server Actions are not for reads')],
          [t('تحميل ملف CSV أو streaming', 'Downloading a CSV or streaming'), 'Route Handler', t('تحكم كامل في الـ headers والـ body', 'Full control over headers and body')],
        ),
        code('typescript', `
          // app/api/webhooks/payments/route.ts
          import crypto from 'node:crypto';

          export async function POST(req: Request) {
            const raw = await req.text();
            const signature = req.headers.get('x-signature') ?? '';
            const expected = crypto.createHmac('sha256', process.env.PAYMENT_WEBHOOK_SECRET!).update(raw).digest('hex');

            const ok = signature.length === expected.length &&
              crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
            if (!ok) return new Response('Invalid signature', { status: 401 });

            const event = JSON.parse(raw);
            if (event.type === 'payment.succeeded') await markOrderPaid(event.orderId);
            return new Response(null, { status: 200 });
          }
        `, {
          title: t('Webhook بـ HMAC signature', 'A webhook with an HMAC signature'),
          notes: [
            [5, 'لازم الـ raw text — لو عملت `json()` وبعدين `stringify` الـ signature ممكن ماتطابقش.', 'You need the raw text — parsing then re-stringifying may break the signature match.'],
            [9, '`timingSafeEqual` بيمنع timing attacks على المقارنة.', '`timingSafeEqual` prevents timing attacks on the comparison.'],
          ],
        }),
      ]),
      sec('proxy', t('الـ Proxy: كود قبل الـ routing', 'Proxy: code before routing'), [
        p(
          "الـ `proxy.ts` (في جذر المشروع أو `src/`) بيشتغل **قبل** ما الـ request يوصل لأي route أو cache. بيقدر يعمل redirect، أو rewrite لـ URL تاني من غير ما المستخدم يحس، أو يضيف/يعدل headers و cookies، أو يرد مباشرة. فكر فيه كأنه الأمن اللي على باب المول: بيوجه الناس وبيبص بسرعة، بس مش هو اللي بيحاسب في المحلات.",
          "`proxy.ts` (at the project root or in `src/`) runs **before** a request reaches any route or cache. It can redirect, rewrite to another URL invisibly, add or modify headers and cookies, or respond directly. Think of it as security at the mall entrance: it directs people and does a quick check, but it is not the cashier inside each shop.",
        ),
        version(
          "Next.js 16: الـ `middleware.ts` اتعمله rename لـ `proxy.ts` والـ function بقت اسمها `proxy`، وبيشتغل على الـ Node.js runtime. الاسم القديم deprecated بس لسه شغال (وهو اللي بيدعم الـ edge runtime). فيه codemod: `npx @next/codemod@canary middleware-to-proxy .`",
          "Next.js 16: `middleware.ts` was renamed to `proxy.ts` and its function to `proxy`, running on the Node.js runtime. The old name is deprecated but still works (and is the one supporting the edge runtime). A codemod exists: `npx @next/codemod@canary middleware-to-proxy .`",
        ),
        code('typescript', `
          // proxy.ts
          import { NextResponse, type NextRequest } from 'next/server';

          const LOCALES = ['ar', 'en'];

          export function proxy(req: NextRequest) {
            const { pathname } = req.nextUrl;

            // 1. Optimistic auth check: cookie exists? (no DB call here)
            if (pathname.startsWith('/dashboard') && !req.cookies.has('session')) {
              const url = new URL('/login', req.url);
              url.searchParams.set('next', pathname);
              return NextResponse.redirect(url);
            }

            // 2. i18n: /menu -> /ar/menu based on Accept-Language
            const hasLocale = LOCALES.some((l) => pathname === \`/\${l}\` || pathname.startsWith(\`/\${l}/\`));
            if (!hasLocale && !pathname.startsWith('/dashboard')) {
              const preferred = req.headers.get('accept-language')?.startsWith('ar') ? 'ar' : 'en';
              return NextResponse.redirect(new URL(\`/\${preferred}\${pathname}\`, req.url));
            }

            // 3. Add a header for downstream logging
            const res = NextResponse.next();
            res.headers.set('x-request-id', crypto.randomUUID());
            return res;
          }

          export const config = {
            matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\\\.(?:png|jpg|svg|webp)$).*)'],
          };
        `, {
          notes: [
            [10, 'بيشوف الـ cookie موجودة ولا لأ بس — check سريع (optimistic). التحقق الحقيقي بيحصل جنب الداتا.', 'Only checks the cookie exists — a fast optimistic check. Real verification happens next to the data.'],
            [12, 'بنحفظ الصفحة اللي كان رايحها عشان نرجعه لها بعد الـ login.', 'We keep the intended page to return the user there after login.'],
            [24, '`NextResponse.next()` = كمل عادي، مع تعديلات.', '`NextResponse.next()` = continue normally, with modifications.'],
            [30, 'الـ matcher بيستبعد الـ static files والـ API عشان الـ proxy مايشتغلش على كل صورة.', 'The matcher excludes static files and the API so the proxy does not run for every image.'],
          ],
        }),
        diagram(`
          flowchart LR
            R["Incoming request"] --> M{"matcher matches?"}
            M -->|"no"| RT["Route / cache"]
            M -->|"yes"| P["proxy()"]
            P -->|"NextResponse.redirect"| C["3xx to client"]
            P -->|"NextResponse.rewrite"| RT2["Different route, same URL"]
            P -->|"NextResponse.next"| RT
            P -->|"new Response"| D["Direct response"]
        `, t('الاحتمالات اللي الـ proxy يقدر يعملها', 'What the proxy can do with a request')),
        code('typescript', `
          // A/B test with rewrite: URL stays /pricing, content comes from /pricing/b
          if (req.nextUrl.pathname === '/pricing') {
            const bucket = req.cookies.get('ab')?.value ?? (Math.random() < 0.5 ? 'a' : 'b');
            const res = NextResponse.rewrite(new URL(\`/pricing/\${bucket}\`, req.url));
            res.cookies.set('ab', bucket, { maxAge: 60 * 60 * 24 * 30 });
            return res;
          }
        `, { notes: [[4, 'الـ rewrite مش بيغير الـ URL في الـ address bar — عكس الـ redirect.', 'A rewrite does not change the URL in the address bar — unlike a redirect.']] }),
      ]),
      sec('proxy-limits', t('حدود الـ Proxy والأمان', 'Proxy limits and security'), [
        ul(
          ["بيشتغل على requests كتير جدا (حتى الـ prefetches) — أي بطء فيه بيبطأ الموقع كله. مافيش DB queries تقيلة.", "It runs on a huge number of requests (including prefetches) — any slowness slows the whole site. No heavy DB queries."],
          ["مش مكان للـ authorization الكامل: Server Actions و Route Handlers ممكن يتنادوا بطرق الـ matcher مش مغطيها، والـ proxy ممكن يتم تجاوزه لو فيه bug.", "It is not the place for full authorization: Server Actions and Route Handlers may be reached via paths the matcher misses, and the proxy can be bypassed by a bug."],
          ["في مارس 2025 ثغرة CVE-2025-29927 سمحت بتخطي الـ middleware بالكامل بـ header اسمه `x-middleware-subrequest`. التطبيقات اللي كانت معتمدة عليه لوحده للـ auth اتكشفت.", "In March 2025, CVE-2025-29927 allowed bypassing middleware entirely via an `x-middleware-subrequest` header. Apps relying on it alone for auth were exposed."],
        ),
        best(
          "استخدم الـ proxy للحاجات العامة والسريعة: redirects، rewrites، i18n، headers، A/B، و optimistic redirect للـ login. والتحقق الحقيقي من الـ session والصلاحيات يبقى في الـ Data Access Layer اللي جنب الداتا (الدرس [[nextjs-authentication]]).",
          "Use the proxy for broad, fast concerns: redirects, rewrites, i18n, headers, A/B tests and an optimistic login redirect. Real session and permission checks belong in the Data Access Layer next to your data (see [[nextjs-authentication]]).",
        ),
        mistake(
          "تعمل `fetch` لـ API أو query للـ DB في الـ proxy عشان تجيب الـ user مع كل request — كده كل صورة وكل prefetch بقى بيكلم الـ DB.",
          "Fetching an API or querying the DB in the proxy to load the user on every request — now every image and prefetch hits the DB.",
        ),
        tip(
          "الـ redirects الثابتة (زي `/old-blog/:slug` → `/blog/:slug`) حطها في `redirects()` جوه `next.config.ts` بدل الـ proxy — أبسط وبتتطبق قبل الـ proxy أصلا.",
          "Static redirects (like `/old-blog/:slug` → `/blog/:slug`) belong in `redirects()` inside `next.config.ts` rather than the proxy — simpler, and applied before the proxy runs.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اسم الملف المسؤول عن الـ request interception في Next.js 16؟', 'Which file handles request interception in Next.js 16?'),
        options: ['`middleware.ts` only', '`proxy.ts`', '`interceptor.ts`', '`_middleware.js`'],
        answer: 1,
        explanation: t('16 عمل rename لـ `proxy.ts`، والقديم deprecated.', '16 renamed it to `proxy.ts`; the old name is deprecated.'),
        difficulty: 'beginner',
      },
      {
        q: t('الفرق بين `NextResponse.redirect` و `NextResponse.rewrite`؟', 'Difference between `NextResponse.redirect` and `NextResponse.rewrite`?'),
        options: [t('مفيش فرق', 'None'), t('الـ redirect بيغير الـ URL عند المستخدم؛ الـ rewrite بيعرض محتوى route تاني بنفس الـ URL', 'A redirect changes the user\'s URL; a rewrite serves another route under the same URL'), t('الـ rewrite أبطأ', 'Rewrite is slower'), t('الـ redirect للـ API بس', 'Redirect is API-only')],
        answer: 1,
        explanation: t('الـ redirect بيرجع 3xx والـ browser يروح للـ URL الجديد؛ الـ rewrite داخلي.', 'A redirect returns 3xx and the browser navigates; a rewrite is internal.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Webhook من بوابة دفع. تستخدم إيه؟', 'A webhook from a payment gateway. What do you use?'),
        options: ['Server Action', 'Route Handler', 'proxy.ts', 'Server Component'],
        answer: 1,
        explanation: t('طرف خارجي محتاج URL ثابت وقراءة الـ raw body للتحقق من الـ signature.', 'An external caller needs a stable URL and the raw body for signature verification.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه مينفعش تعتمد على الـ proxy لوحده في حماية الـ dashboard؟', 'Why not rely on the proxy alone to protect the dashboard?'),
        options: [t('لأنه بطيء', 'It is slow'), t('لأنه ممكن يتخطى (bug أو matcher ناقص) والـ actions والـ handlers endpoints مستقلة', 'It can be bypassed (a bug or incomplete matcher) and actions/handlers are independent endpoints'), t('لأنه مش بيقرا cookies', 'It cannot read cookies'), t('لأنه بيشتغل على الـ client', 'It runs on the client')],
        answer: 1,
        explanation: t('Defense in depth: تحقق جنب الداتا في كل entry point.', 'Defense in depth: verify next to the data at every entry point.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('API للتقييمات + proxy للـ maintenance mode', 'A reviews API + a proxy maintenance mode'),
        difficulty: 'intermediate',
        requirements: [
          t('`GET /api/restaurants/[id]/reviews?limit=` بيرجع آخر التقييمات (limit أقصاه 50)', '`GET /api/restaurants/[id]/reviews?limit=` returns latest reviews (limit capped at 50)'),
          t('`POST` على نفس الـ route بيعمل validation ويرجع 201 أو 422', '`POST` on the same route validates and returns 201 or 422'),
          t('`proxy.ts`: لو `MAINTENANCE=1` يعمل rewrite لكل الصفحات لـ `/maintenance` ويرجع 503 للـ API', '`proxy.ts`: when `MAINTENANCE=1`, rewrite all pages to `/maintenance` and return 503 for the API'),
        ],
        hints: [t('للـ API ارجع `Response.json(..., { status: 503, headers: { \'Retry-After\': \'600\' } })`.', 'For the API return `Response.json(..., { status: 503, headers: { \'Retry-After\': \'600\' } })`.')],
        expected: t('الـ API بيرد صح، ولما الـ maintenance يتفعل الصفحات تعرض صفحة الصيانة من غير ما الـ URL يتغير.', 'The API responds correctly, and in maintenance mode pages show the maintenance page without the URL changing.'),
        solution: {
          lang: 'typescript',
          code: `// app/api/restaurants/[id]/reviews/route.ts
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const limit = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get('limit') ?? 10)));
  const reviews = await db.review.findMany({
    where: { restaurantId: id },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
  return Response.json({ data: reviews });
}

const Body = z.object({ rating: z.number().int().min(1).max(5), comment: z.string().min(10).max(500) });

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ errors: parsed.error.flatten().fieldErrors }, { status: 422 });
  const review = await db.review.create({ data: { ...parsed.data, restaurantId: id } });
  return Response.json(review, { status: 201 });
}

// proxy.ts
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(req: NextRequest) {
  if (process.env.MAINTENANCE !== '1') return NextResponse.next();
  if (req.nextUrl.pathname.startsWith('/api')) {
    return Response.json({ error: 'maintenance' }, { status: 503, headers: { 'Retry-After': '600' } });
  }
  if (req.nextUrl.pathname === '/maintenance') return NextResponse.next();
  return NextResponse.rewrite(new URL('/maintenance', req.url));
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };`,
        },
        explanation: t(
          'الـ handler بيعمل clamp للـ limit عشان محدش يطلب مليون صف، وبيرجع status codes صح. الـ proxy بيستخدم rewrite للصفحات عشان الـ URL يفضل زي ما هو، و 503 مع `Retry-After` للـ API عشان الـ clients تعرف تعيد إمتى.',
          'The handler clamps the limit so nobody requests a million rows, returning proper status codes. The proxy rewrites pages so the URL stays unchanged, and returns 503 with `Retry-After` for the API so clients know when to retry.',
        ),
      },
    ],
    interview: [
      {
        q: t('إمتى تستخدم Route Handler بدل Server Action؟', 'When would you use a Route Handler instead of a Server Action?'),
        a: t(
          'لما الـ consumer مش الـ UI بتاعك: موبايل أو طرف تالت أو webhook. لما تحتاج method غير POST أو URL ثابت ومتوثق. للقراءة من Client Components (polling). للـ streaming أو تحميل ملفات أو تحكم كامل في الـ headers. الـ Server Actions للـ mutations اللي جاية من الـ UI.',
          'When the consumer is not your own UI: mobile apps, third parties or webhooks. When you need methods other than POST or a stable documented URL. For reads from Client Components (polling). For streaming, file downloads or full header control. Server Actions are for UI-originated mutations.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه اللي يتعمل في الـ proxy وإيه اللي مايتعملش؟', 'What belongs in the proxy and what does not?'),
        a: t(
          'يتعمل: redirects و rewrites، i18n، A/B testing، إضافة security headers أو request id، و optimistic auth redirect بناء على وجود الـ cookie. مايتعملش: DB queries أو fetches تقيلة، authorization كامل، أو business logic. لأنه بيشتغل على كل request matched، ولأنه حصل قبل كده bypass (CVE-2025-29927) فلازم defense in depth.',
          'Belongs: redirects and rewrites, i18n, A/B testing, adding security headers or a request id, and an optimistic auth redirect based on cookie presence. Does not belong: DB queries or heavy fetches, full authorization, or business logic — because it runs on every matched request, and bypasses have happened (CVE-2025-29927), so defense in depth is required.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه اللي اتغير في Next.js 16 بخصوص الـ middleware؟', 'What changed regarding middleware in Next.js 16?')],
      },
    ],
    related: ['nextjs-server-actions', 'nextjs-authentication', 'nextjs-pages-router-legacy', 'http', 'api-design'],
    realWorld: [
      t('Webhooks لبوابات الدفع (Paymob، Stripe) بتتعمل Route Handlers بـ signature verification.', 'Payment gateway webhooks (Paymob, Stripe) implemented as Route Handlers with signature verification.'),
      t('مواقع متعددة اللغات بتستخدم الـ proxy عشان تحول `/` لـ `/ar` أو `/en`.', 'Multilingual sites use the proxy to send `/` to `/ar` or `/en`.'),
      t('Backend-for-frontend: Route Handlers بتجمع داتا من microservices لتطبيق الموبايل.', 'Backend-for-frontend: Route Handlers aggregate microservice data for a mobile app.'),
    ],
  },
];
