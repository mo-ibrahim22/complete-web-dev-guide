import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-nextjs',
    title: t('أسئلة إنترفيو: Next.js', 'Interview Questions: Next.js'),
    summary: t(
      'الـ App Router، Server vs Client Components، الـ rendering strategies، الـ caching والـ revalidation، Server Actions، والـ auth.',
      'App Router, Server vs Client Components, rendering strategies, caching and revalidation, Server Actions, and auth.',
    ),
    difficulty: 'advanced',
    minutes: 30,
    group: t('الفريموركات', 'Frameworks'),
    prerequisites: ['nextjs', 'interview-prep-react'],
    objectives: [
      t('تشرح الفرق بين Server و Client Components وحدود كل واحد', 'Explain Server vs Client Components and the boundary between them'),
      t('تختار بين SSG و SSR و ISR و streaming حسب الصفحة', 'Choose between SSG, SSR, ISR and streaming per page'),
      t('تشرح طبقات الـ caching وإزاي تعمل invalidation', 'Explain the caching layers and how to invalidate them'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'إنترفيو Next.js بيختبر حاجتين: فاهم الكود ده بيتنفذ **فين** (server ولا browser، وقت الـ build ولا وقت الـ request)؟ وفاهم الداتا **بتتخزن فين** ولإمتى؟ لو جاوبت على السؤالين دول لأي صفحة، أغلب الأسئلة هتبقى سهلة. راجع [[nextjs]] و [[interview-prep-react]].',
          'A Next.js interview tests two things: do you know **where** this code runs (server or browser, build time or request time)? And do you know **where data is cached** and for how long? If you can answer both for any page, most questions become easy. Review [[nextjs]] and [[interview-prep-react]].',
        ),
        table(
          [t('الموضوع', 'Topic'), t('سؤال نموذجي', 'Typical question')],
          ['RSC', t('إمتى تحط `"use client"`؟ وإيه اللي مينفعش يعدّي الـ boundary؟', 'When do you add `"use client"`? What cannot cross the boundary?')],
          ['Rendering', t('SSG vs SSR vs ISR vs PPR', 'SSG vs SSR vs ISR vs PPR')],
          ['Caching', t('ليه الصفحة بتعرض داتا قديمة؟', 'Why does the page show stale data?')],
          ['Mutations', t('Server Actions vs Route Handlers', 'Server Actions vs Route Handlers')],
          ['Auth', t('تحمي صفحة إزاي؟ ليه الـ proxy لوحده مش كفاية؟', 'How do you protect a page? Why is the proxy alone not enough?')],
        ),
        tip(
          'قول رقم الـ version اللي بتتكلم عنه: سلوك الـ caching اتغير جامد بين Next.js 14 و 15 و 16. جملة زي "في 15 الـ `fetch` بقى مش cached by default" بتبين إنك متابع.',
          'State the version you are talking about: caching behavior changed a lot between Next.js 14, 15 and 16. A line like "since 15, `fetch` is no longer cached by default" shows you keep up.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('Next.js بيضيف إيه فوق React؟ ليه منستخدمش Vite + React وخلاص؟', 'What does Next.js add on top of React? Why not just Vite + React?'),
        a: t('React مكتبة UI؛ Next.js framework كامل: file-based routing بـ layouts متداخلة، server rendering (SSR/SSG/ISR/streaming)، React Server Components، Server Actions، Route Handlers للـ API، image/font optimization، code splitting أوتوماتيك، و caching. تختار Next لما الـ SEO أو الـ first load مهمين (e-commerce، محتوى، marketing). لـ dashboard داخلي ورا login، SPA بـ Vite ممكن تكون أبسط وأرخص في الـ hosting.', 'React is a UI library; Next.js is a full framework: file-based routing with nested layouts, server rendering (SSR/SSG/ISR/streaming), React Server Components, Server Actions, Route Handlers for APIs, image/font optimization, automatic code splitting, and caching. Pick Next when SEO or first load matter (e-commerce, content, marketing). For an internal dashboard behind a login, a Vite SPA can be simpler and cheaper to host.'),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('إيه عيوب Next.js؟', 'What are the downsides of Next.js?')],
        mistakes: [t('القول إن Next.js "أسرع" دايمًا من غير ما تحدد في إيه', 'Claiming Next.js is always "faster" without saying at what')],
      },
      {
        q: t('اشرح الفرق بين Server Components و Client Components.', 'Explain the difference between Server Components and Client Components.'),
        a: t('في الـ App Router كل component هو Server Component by default: بيتنفذ على السيرفر بس، يقدر يكون `async` ويقرا من الـ DB مباشرة، والكود بتاعه **مابيتبعتش** للـ browser (bundle أصغر). مايقدرش يستخدم state أو effects أو event handlers أو browser APIs. الـ Client Component (`"use client"` في أول الملف) بيتعمله pre-render على السيرفر ثم hydration في الـ browser عشان يبقى interactive. `"use client"` بتعلّم **boundary**: الملف ده وكل اللي بيعمله import بقى جزء من الـ client bundle. الـ props اللي بتعدي من server لـ client لازم تكون serializable.', 'In the App Router every component is a Server Component by default: it runs only on the server, can be `async` and read the DB directly, and its code is **not shipped** to the browser (smaller bundle). It cannot use state, effects, event handlers or browser APIs. A Client Component (`"use client"` at the top of the file) is pre-rendered on the server and then hydrated in the browser to become interactive. `"use client"` marks a **boundary**: that file and everything it imports join the client bundle. Props crossing from server to client must be serializable.'),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'tsx', code: `// app/products/[id]/page.tsx — Server Component
import { AddToCart } from './add-to-cart';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;                 // Next.js 15+: params is async
  const product = await db.product.findUnique({ where: { id } });
  return (<>
    <h1>{product!.name}</h1>
    <AddToCart productId={id} />               {/* only this island ships JS */}
  </>);
}

// app/products/[id]/add-to-cart.tsx
'use client';
export function AddToCart({ productId }: { productId: string }) {
  const [pending, setPending] = useState(false);
  return <button disabled={pending} onClick={() => { setPending(true); /* ... */ }}>Add</button>;
}` },
        followUps: [
          t('ينفع Client Component يعرض Server Component جواه؟', 'Can a Client Component render a Server Component inside it?'),
          t('ليه مينفعش تبعت function كـ prop من server لـ client؟', 'Why can you not pass a function prop from server to client?'),
        ],
        mistakes: [t('حط `"use client"` في الـ layout الرئيسي فالتطبيق كله يبقى client', 'Putting `"use client"` in the root layout so the whole app becomes client-side')],
      },
      {
        q: t('ينفع تعمل import لـ Server Component جوا Client Component؟', 'Can you import a Server Component into a Client Component?'),
        a: t('لأ بالـ import المباشر: أي حاجة يعملها Client Component import بتبقى client. لكن تقدر تعدّيه كـ `children` أو prop من Server Component أب. ده الـ "composition pattern": الـ Server Component بيتعمله render على السيرفر والنتيجة (RSC payload) بتتحط في الـ slot. مثال: `<Modal>` client بيلف `<ProductDetails>` server.', 'Not by direct import: anything a Client Component imports becomes client code. But you can pass it as `children` or a prop from a parent Server Component. This is the composition pattern: the Server Component renders on the server and its result (the RSC payload) fills the slot. Example: a client `<Modal>` wrapping a server `<ProductDetails>`.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'tsx', code: `// page.tsx (server)
<Tabs>                     {/* 'use client' — manages active tab */}
  <ServerStats />          {/* still rendered on the server */}
</Tabs>

// tabs.tsx
'use client';
export function Tabs({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return <div>{open && children}</div>;
}` },
        mistakes: [t('تعمل import لملف فيه secrets أو DB client من Client Component — استخدم `import "server-only"` عشان الـ build يفشل', 'Importing a file with secrets or a DB client from a Client Component — use `import "server-only"` so the build fails')],
      },
      {
        q: t('قارن SSG و SSR و ISR و streaming. تختار إيه لصفحة منتج في متجر؟', 'Compare SSG, SSR, ISR and streaming. Which do you pick for a store product page?'),
        a: t('**SSG**: HTML وقت الـ build — الأسرع، بس الداتا ثابتة لحد الـ build الجاي. **SSR**: render مع كل request — داتا طازة وشخصية بس أبطأ وأغلى. **ISR**: static + إعادة توليد في الخلفية بعد مدة (`revalidate`) أو on-demand — stale-while-revalidate. **Streaming**: السيرفر يبعت الـ shell فورًا والأجزاء البطيئة تيجي بعدين جوا `<Suspense>`. لصفحة منتج: الـ info الأساسية ISR مع on-demand revalidation لما المنتج يتعدل، والسعر/المخزون/التوصيات الشخصية dynamic جوا Suspense. ده تقريبًا فكرة الـ Partial Prerendering (PPR).', '**SSG**: HTML at build time — fastest, but data is fixed until the next build. **SSR**: render per request — fresh and personalized but slower and costlier. **ISR**: static plus background regeneration after a period (`revalidate`) or on demand — stale-while-revalidate. **Streaming**: the server sends the shell immediately and slow parts arrive later inside `<Suspense>`. For a product page: core info via ISR with on-demand revalidation when the product changes, and price/stock/personal recommendations dynamic inside Suspense. That is essentially Partial Prerendering (PPR).'),
        level: 'mid',
        kind: 'scenario',
        code: { lang: 'tsx', code: `export const revalidate = 3600; // ISR: regenerate at most hourly

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);       // cached / static
  return (<>
    <ProductInfo product={product} />
    <Suspense fallback={<StockSkeleton />}>
      <LiveStock id={product.id} />              {/* dynamic, streamed */}
    </Suspense>
  </>);
}` },
        followUps: [t('إيه اللي بيخلي route تتحول dynamic من غير ما تقصد؟', 'What turns a route dynamic without you intending it?')],
        mistakes: [t('SSR لكل صفحة "عشان الداتا تبقى fresh" — بيرفع الـ TTFB وتكلفة السيرفر', 'SSR for every page "to keep data fresh" — raises TTFB and server cost')],
      },
      {
        q: t('عدّلت منتج من الـ admin والصفحة لسه بتعرض السعر القديم. إيه الأسباب المحتملة؟', 'You edited a product in the admin and the page still shows the old price. What are the likely causes?'),
        a: t('فكر في طبقات الـ caching: 1) **Data Cache**: `fetch` بـ `cache: "force-cache"` أو `next: { revalidate }` أو `"use cache"` — محتاج `revalidateTag`/`revalidatePath` بعد الـ mutation. 2) **Full Route Cache**: الصفحة اتعملها prerender static وقت الـ build. 3) **Router Cache** في الـ browser: الـ client navigation بيعيد استخدام RSC payload قديم — `router.refresh()` أو الـ revalidate من Server Action بيمسحه. 4) CDN قدام التطبيق بـ `Cache-Control` طويل. الحل الصح: بعد التعديل نادِ `revalidateTag("product:" + id)` في الـ Server Action أو الـ webhook.', 'Walk the caching layers: 1) **Data Cache**: `fetch` with `cache: "force-cache"`, `next: { revalidate }`, or `"use cache"` — needs `revalidateTag`/`revalidatePath` after the mutation. 2) **Full Route Cache**: the page was prerendered statically at build time. 3) **Router Cache** in the browser: client navigation reuses an old RSC payload — `router.refresh()` or revalidating from a Server Action clears it. 4) A CDN in front with a long `Cache-Control`. The right fix: after the edit call `revalidateTag("product:" + id)` in the Server Action or webhook.'),
        level: 'advanced',
        kind: 'debugging',
        code: { lang: 'typescript', code: `// data
export async function getProduct(id: string) {
  const res = await fetch(\`\${API}/products/\${id}\`, { next: { tags: [\`product:\${id}\`] } });
  return res.json();
}

// app/admin/actions.ts
'use server';
import { revalidateTag } from 'next/cache';
export async function updatePrice(id: string, price: number) {
  await db.product.update({ where: { id }, data: { price } });
  revalidateTag(\`product:\${id}\`);
}` },
        followUps: [t('إيه اللي اتغير في default الـ caching في Next.js 15؟', 'What changed in default caching in Next.js 15?')],
        mistakes: [t('حل المشكلة بـ `dynamic = "force-dynamic"` على كل الموقع بدل invalidation صحيح', 'Fixing it with `dynamic = "force-dynamic"` site-wide instead of proper invalidation')],
      },
      {
        q: t('إيه هي الـ Server Actions؟ وإمتى تستخدم Route Handler بدلها؟', 'What are Server Actions, and when would you use a Route Handler instead?'),
        a: t('Server Action = async function عليها `"use server"` بتتنفذ على السيرفر وتتنادي من form أو client كأنها function عادية؛ Next بيعمل لها POST endpoint تلقائي. ممتازة للـ mutations من الـ UI بتاعك: progressive enhancement (الفورم يشتغل من غير JS)، `useActionState` للـ pending/errors، و revalidation في نفس الـ round trip. الـ **Route Handler** (`app/api/.../route.ts`) لما تحتاج HTTP API حقيقي: webhooks (Stripe)، mobile app أو third party بيكلمك، GET قابل للـ caching، أو streaming responses. مهم: الـ Server Action endpoint عام — لازم authentication و authorization و validation جواها.', 'A Server Action is an async function marked `"use server"` that runs on the server and is called from a form or client code like a normal function; Next generates a POST endpoint for it. Great for mutations from your own UI: progressive enhancement (forms work without JS), `useActionState` for pending/errors, and revalidation in the same round trip. Use a **Route Handler** (`app/api/.../route.ts`) when you need a real HTTP API: webhooks (Stripe), a mobile app or third party calling you, cacheable GETs, or streaming responses. Important: a Server Action endpoint is public — it needs authentication, authorization and validation inside.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `'use server';
import { z } from 'zod';
const Schema = z.object({ title: z.string().min(3).max(120) });

export async function createPost(_prev: unknown, formData: FormData) {
  const session = await auth();
  if (!session) return { error: 'Unauthorized' };
  const parsed = Schema.safeParse({ title: formData.get('title') });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.post.create({ data: { ...parsed.data, authorId: session.user.id } });
  revalidatePath('/posts');
  return { ok: true };
}` },
        mistakes: [
          t('الاعتماد على إن الـ action "مخفي" فمفيش auth check جواه', 'Assuming the action is "hidden" and skipping the auth check inside it'),
          t('الثقة في id جاي من الـ form بدل الـ session', 'Trusting an id coming from the form instead of the session'),
        ],
      },
      {
        q: t('هتحمي `/dashboard` إزاي؟ وليه الـ proxy/middleware لوحده مش كفاية؟', 'How do you protect `/dashboard`, and why is the proxy/middleware alone not enough?'),
        a: t('الـ `proxy.ts` (اسمه كان `middleware.ts` قبل Next.js 16) بيشتغل قبل الـ route: مناسب لـ check سريع "فيه session cookie؟" وعمل redirect للـ login — optimistic check. لكن مش طبقة الأمان الوحيدة: الـ Server Actions والـ Route Handlers ممكن تتنادى مباشرة، وكان فيه CVE في 2025 بيعدّي الـ middleware بـ header. القاعدة: اعمل verify للـ session **جنب الداتا** — في الـ Data Access Layer أو أول الـ page/action — وتأكد من الـ authorization (المستخدم يملك الـ resource ده؟). خزن الـ session في cookie `HttpOnly` و `Secure` و `SameSite`.', 'The `proxy.ts` (named `middleware.ts` before Next.js 16) runs before the route: good for a quick "is there a session cookie?" check and redirecting to login — an optimistic check. But it must not be the only security layer: Server Actions and Route Handlers can be called directly, and a 2025 CVE let a header bypass middleware. Rule: verify the session **next to the data** — in a Data Access Layer or at the top of the page/action — and check authorization (does this user own this resource?). Store the session in an `HttpOnly`, `Secure`, `SameSite` cookie.'),
        level: 'advanced',
        kind: 'scenario',
        code: { lang: 'typescript', code: `// lib/dal.ts
import 'server-only';
import { cache } from 'react';
export const requireUser = cache(async () => {
  const session = await verifySession((await cookies()).get('session')?.value);
  if (!session) redirect('/login');
  return session.user;
});

// app/dashboard/invoices/[id]/page.tsx
const user = await requireUser();
const invoice = await db.invoice.findFirst({ where: { id, ownerId: user.id } }); // authz in the query` },
        followUps: [t('ليه `cache` من React هنا؟', 'Why React `cache` here?')],
        mistakes: [t('check الـ auth في الـ layout بس — الـ layouts مابتعملش re-render مع كل navigation', 'Checking auth only in the layout — layouts do not re-render on every navigation')],
      },
      {
        q: t('إيه الـ hydration error؟ وإيه أشهر أسبابه؟', 'What is a hydration error and what commonly causes it?'),
        a: t('الـ hydration = React في الـ browser بيربط الـ event handlers على HTML جاي من السيرفر، ومتوقع إن أول render في الـ client يطلع **نفس** الـ markup. لو اختلف يبقى mismatch. أسباب: `Date.now()` أو `Math.random()` أو `new Date().toLocaleString()` (timezone مختلفة) في الـ render، `typeof window !== "undefined"` بيغير الـ output، قراءة `localStorage` في الـ render، HTML غير صالح (`<div>` جوا `<p>`)، أو browser extensions. الحل: انقل القيم الخاصة بالـ browser لـ `useEffect`، أو `dynamic(..., { ssr: false })`، أو احسب القيمة على السيرفر وابعتها.', 'Hydration is React in the browser attaching event handlers to server-rendered HTML, expecting the first client render to produce **the same** markup. A difference is a mismatch. Causes: `Date.now()`, `Math.random()` or `new Date().toLocaleString()` (different timezone) during render, `typeof window !== "undefined"` changing output, reading `localStorage` in render, invalid HTML (`<div>` inside `<p>`), or browser extensions. Fix: move browser-only values into `useEffect`, use `dynamic(..., { ssr: false })`, or compute the value on the server and pass it down.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'tsx', code: `'use client';
// Bad: server and client timezones differ
export function Clock() { return <span>{new Date().toLocaleTimeString()}</span>; }

// Good: render a stable value first, update after mount
export function Clock() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => setNow(new Date().toLocaleTimeString()), []);
  return <span>{now ?? '--:--'}</span>;
}` },
        mistakes: [t('رش `suppressHydrationWarning` في كل حتة بدل ما تصلح السبب', 'Sprinkling `suppressHydrationWarning` everywhere instead of fixing the cause')],
      },
      {
        q: t('إيه الملفات الخاصة في الـ App Router؟ إيه فايدة `loading.tsx` و `error.tsx`؟', 'What are the special files in the App Router? What do `loading.tsx` and `error.tsx` do?'),
        a: t('`page` (الـ UI بتاع الـ route)، `layout` (بيلف الأبناء ومابيعملش re-mount مع الـ navigation)، `template` (زي layout بس بيعمل re-mount)، `loading` (Next بيلف الـ page في `<Suspense>` بالـ fallback ده تلقائيًا ← streaming)، `error` (Client Component بيبقى error boundary للـ segment ومعاه `reset()`)، `not-found` (لما تنادي `notFound()`)، `route` (API handler)، و `global-error` للـ root layout. ميزتها إن الـ loading والـ errors بيبقوا scoped لكل segment، فجزء يفشل والباقي يشتغل.', '`page` (the route UI), `layout` (wraps children and does not remount on navigation), `template` (like layout but remounts), `loading` (Next wraps the page in `<Suspense>` with this fallback automatically → streaming), `error` (a Client Component error boundary for the segment with `reset()`), `not-found` (rendered by `notFound()`), `route` (API handler), and `global-error` for the root layout. The benefit: loading and error states are scoped per segment, so one part can fail while the rest works.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه `error.tsx` لازم يكون Client Component؟', 'Why must `error.tsx` be a Client Component?')],
      },
      {
        q: t('صفحة بتعمل 3 requests ورا بعض وبطيئة (waterfall). هتصلحها إزاي؟', 'A page makes 3 requests one after another and is slow (a waterfall). How do you fix it?'),
        a: t('لو الـ requests مستقلين: ابدأهم مع بعض بـ `Promise.all`. لو جوا components متداخلة كل واحد بيعمل `await`: إما ترفع الـ fetches لفوق وتبدأها بدري (preload pattern)، أو تلف كل جزء في `<Suspense>` لوحده فيتعملوا stream بالتوازي. تكرار نفس الـ request في components مختلفة مش مشكلة: `fetch` بيعمل dedupe في نفس الـ render، ولـ DB calls استخدم `React.cache`.', 'If the requests are independent: start them together with `Promise.all`. If they sit in nested components each `await`ing: either hoist the fetches and start them early (preload pattern), or wrap each part in its own `<Suspense>` so they stream in parallel. Repeating the same request in different components is fine: `fetch` is deduplicated within a render, and for DB calls use `React.cache`.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'tsx', code: `// Before: ~600ms (200 + 200 + 200)
const user = await getUser(id);
const orders = await getOrders(id);
const recs = await getRecommendations(id);

// After: ~200ms
const [user, orders, recs] = await Promise.all([
  getUser(id), getOrders(id), getRecommendations(id),
]);` },
        mistakes: [t('`Promise.all` لـ requests واحد منهم معتمد على نتيجة التاني', 'Using `Promise.all` for requests where one depends on the other\'s result')],
      },
      {
        q: t('ازاي تحسن الـ Core Web Vitals في تطبيق Next.js؟', 'How do you improve Core Web Vitals in a Next.js app?'),
        a: t('**LCP**: `next/image` بـ `priority` للصورة الأساسية، static/ISR بدل SSR بطيء، streaming للأجزاء البطيئة. **CLS**: أبعاد ثابتة للصور (`next/image` بيجبرك)، `next/font` بيمنع layout shift للخطوط ويعملها self-host. **INP**: قلل الـ client JS — Server Components بالـ default وخلي `"use client"` على الـ leaves بس، `dynamic()` للـ components التقيلة، `next/script` بـ `strategy="lazyOnload"` للـ third-party. وقيس بـ `useReportWebVitals` أو بيانات حقيقية من المستخدمين، مش Lighthouse بس.', '**LCP**: `next/image` with `priority` for the hero image, static/ISR instead of slow SSR, streaming slow parts. **CLS**: fixed image dimensions (`next/image` enforces it), `next/font` self-hosts fonts and prevents layout shift. **INP**: ship less client JS — Server Components by default with `"use client"` only on leaves, `dynamic()` for heavy components, `next/script` with `strategy="lazyOnload"` for third parties. And measure with `useReportWebVitals` or real-user data, not just Lighthouse.'),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إزاي تعرف إيه اللي مكبر الـ client bundle؟', 'How do you find what bloats the client bundle?')],
      },
    ],
    related: ['nextjs', 'react', 'interview-prep-react', 'interview-prep-node'],
    realWorld: [
      t('أشهر bug في Next.js في الـ production: داتا قديمة بسبب caching مش متفهم، أو صفحة كان المفروض static وبقت dynamic عشان حد قرا `cookies()` في الـ layout.', 'The most common Next.js production bug: stale data from misunderstood caching, or a page meant to be static that became dynamic because someone read `cookies()` in the layout.'),
      t('في فرق كبيرة، قاعدة "Server Components by default و `server-only` لأي ملف فيه secrets" بتمنع تسريب الـ API keys للـ browser.', 'In large teams, the rule "Server Components by default and `server-only` on any file with secrets" prevents leaking API keys to the browser.'),
    ],
  },
];
export default lessons;
