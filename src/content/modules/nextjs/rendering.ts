import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // 4. nextjs-server-client-components
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-server-client-components',
    title: t('Server Components و Client Components والـ Hydration', 'Server Components, Client Components and Hydration'),
    summary: t(
      'إزاي Next.js بيقسم الـ UI بين السيرفر والـ browser، يعني إيه `\'use client\'` بالظبط، الـ RSC payload والـ hydration، وإزاي تحط الـ boundary في المكان الصح.',
      'How Next.js splits UI between the server and the browser, what `\'use client\'` really means, the RSC payload and hydration, and where to place the boundary.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['nextjs-routing', 'react'],
    objectives: [
      t('تفرق بين Server Component و Client Component من ناحية مكان التنفيذ والـ bundle والقدرات', 'Distinguish Server and Client Components by where they run, what ships in the bundle and what they can do'),
      t('تفهم الـ RSC payload والـ hydration وإيه اللي بيحصل من أول request لحد ما الصفحة تبقى تفاعلية', 'Understand the RSC payload and hydration, from the first request until the page becomes interactive'),
      t('تحط `\'use client\'` على أصغر leaf ممكن وتستخدم نمط تمرير Server Components كـ `children`', 'Place `\'use client\'` on the smallest possible leaf and use the pattern of passing Server Components as `children`'),
      t('تتجنب أخطاء الـ serialization والـ hydration mismatch وتسريب الـ secrets للـ client', 'Avoid serialization errors, hydration mismatches and leaking secrets to the client'),
    ],
    sections: [
      sec('two-environments', t('بيئتين: السيرفر والـ browser', 'Two environments: server and browser'), [
        p(
          "بص، في الـ App Router كل component في فولدر `app` هو **Server Component by default**. يعني الكود بتاعه بيتنفذ على السيرفر بس (وقت الـ build أو وقت الـ request)، والـ JavaScript بتاعه **مابيتبعتش** للـ browser خالص. اللي بيوصل للـ browser هو النتيجة: HTML + وصف مضغوط للشجرة اسمه **RSC payload**.",
          "In the App Router every component inside `app` is a **Server Component by default**. Its code runs only on the server (at build time or request time), and its JavaScript is **never shipped** to the browser. What reaches the browser is the result: HTML plus a compact description of the tree called the **RSC payload**.",
        ),
        p(
          "الـ **Client Component** هو الـ React component اللي انت عارفه من زمان: بيتعمله render مبدئي على السيرفر كـ HTML (عشان الصفحة تظهر بسرعة)، وبعدين الـ JavaScript بتاعه بيتبعت للـ browser ويحصل **hydration** — React بيربط الـ event handlers والـ state بالـ HTML الموجود. بتعلنه بإنك تكتب `'use client'` في أول الملف.",
          "A **Client Component** is the React component you already know: it is pre-rendered on the server as HTML (so the page shows quickly), then its JavaScript is sent to the browser and **hydrated** — React attaches event handlers and state to the existing HTML. You declare one by writing `'use client'` at the top of the file.",
        ),
        table(
          [t('الحاجة', 'Capability'), 'Server Component', 'Client Component'],
          [t('يعمل `await` لـ DB أو API مباشرة', 'Directly `await` a DB or API'), '✅', t('❌ (عن طريق Route Handler أو Server Action)', '❌ (via a Route Handler or Server Action)')],
          [t('يقرا secrets زي `DATABASE_URL`', 'Read secrets like `DATABASE_URL`'), '✅', t('❌ بس `NEXT_PUBLIC_*`', '❌ only `NEXT_PUBLIC_*`')],
          ['`useState` / `useEffect` / `useReducer`', '❌', '✅'],
          [t('Event handlers زي `onClick`', 'Event handlers like `onClick`'), '❌', '✅'],
          [t('Browser APIs زي `localStorage` و `window`', 'Browser APIs like `localStorage`, `window`'), '❌', t('✅ (جوه effects أو handlers)', '✅ (inside effects or handlers)')],
          [t('حجم الـ JS اللي بيتبعت', 'JS shipped to the browser'), t('صفر', 'Zero'), t('الكود + الـ dependencies بتاعته', 'Its code plus its dependencies')],
          [t('بيتعمله render على السيرفر؟', 'Rendered on the server?'), t('أيوه، بس', 'Yes, only'), t('أيوه (pre-render) وبعدين hydration على الـ client', 'Yes (pre-render), then hydrated on the client')],
        ),
        mistake(
          "غلطة مشهورة: إن Client Component يعني \"بيتعمله render في الـ browser بس\". لا — Client Components بيتعملها pre-render على السيرفر برضه. الفرق إن الكود بتاعها بيتبعت للـ browser كمان عشان تبقى تفاعلية.",
          "A classic misconception: that a Client Component is \"rendered only in the browser\". No — Client Components are pre-rendered on the server too. The difference is that their code is also shipped to the browser so they can become interactive.",
        ),
      ]),
      sec('how-it-works', t('إيه اللي بيحصل من أول request لحد التفاعل؟', 'What happens from the first request to interactivity?'), [
        ol(
          ['السيرفر بيعمل render للـ Server Components ويطلع **RSC payload**: الشجرة بعد التنفيذ، ومكان كل Client Component فيها مع reference لملف الـ JS بتاعها والـ props اللي هتتبعت لها.', 'The server renders Server Components into an **RSC payload**: the executed tree, with placeholders for each Client Component holding a reference to its JS file and its props.'],
          ['السيرفر بيستخدم الـ payload ده + الـ Client Components عشان يطلع **HTML** كامل ويبعته (غالبا streaming).', 'The server uses that payload plus the Client Components to produce full **HTML** and sends it (usually streamed).'],
          ['الـ browser بيعرض الـ HTML فورا — المستخدم شايف المحتوى قبل أي JS.', 'The browser paints the HTML immediately — the user sees content before any JS runs.'],
          ['الـ RSC payload بيتستخدم عشان React يبني الشجرة على الـ client من غير ما يعيد تشغيل الـ Server Components.', 'The RSC payload lets React reconcile the tree on the client without re-running Server Components.'],
          ['ملفات JS الخاصة بالـ Client Components بس بتتحمل، و React بيعمل **hydration**: يربط الـ handlers والـ state بالـ DOM الموجود.', 'Only the Client Components\' JS loads, and React **hydrates**: attaching handlers and state to the existing DOM.'],
          ['في التنقلات اللاحقة (`<Link>`) مفيش HTML جديد — الـ client بيطلب RSC payload للـ route الجديد بس ويدمجه.', 'On later navigations (`<Link>`) no new HTML is requested — the client fetches only the new route\'s RSC payload and merges it.'],
        ),
        diagram(`
          sequenceDiagram
            participant B as Browser
            participant S as Next.js Server
            B->>S: GET /products/42
            S->>S: run Server Components and await data
            S->>S: build RSC payload with client placeholders
            S-->>B: streamed HTML plus inline RSC payload
            B->>B: paint HTML - content visible
            B->>S: load JS chunks for Client Components only
            B->>B: hydrate - attach onClick and state
            Note over B: page is interactive
            B->>S: click Link to /products/43
            S-->>B: RSC payload only, no full HTML
        `, t('أول تحميل: HTML + payload ثم hydration. التنقل بعد كده: payload بس.', 'First load: HTML + payload then hydration. Later navigations: payload only.')),
        code('text', `
          0:["$","main",null,{"children":[
            ["$","h1",null,{"children":"Koshary Deluxe"}],
            ["$","p",null,{"children":"85 EGP"}],
            ["$","$L1",null,{"productId":42,"initialQty":1}]
          ]}]
          1:I["app/products/[id]/add-to-cart.tsx",["chunks/412.js"],"AddToCart"]
        `, {
          title: t('شكل مبسط للـ RSC payload', 'A simplified RSC payload'),
          notes: [
            ['2-3', 'الـ Server Components بقت elements جاهزة — الكود اللي جابها من الـ DB مش موجود هنا.', 'Server Components became plain elements — the code that loaded them from the DB is not here.'],
            [4, '`$L1` ده placeholder لـ Client Component، ومعاه الـ props اللي لازم تكون serializable.', '`$L1` is a Client Component placeholder, with props that must be serializable.'],
            [6, 'الـ reference لملف الـ JS اللي الـ browser هيحمله عشان يعمل hydration.', 'The reference to the JS chunk the browser loads to hydrate it.'],
          ],
        }),
      ]),
      sec('use-client-boundary', t('الـ `\'use client\'` boundary', 'The `\'use client\'` boundary'), [
        p(
          "`'use client'` مش بيعلم component واحد — هو بيعلن **boundary** في الـ module graph. أي ملف بيتعمله import من ملف فيه `'use client'` بيبقى جزء من الـ client bundle، حتى لو مش مكتوب فيه الـ directive. عشان كده مكانه بيفرق جدا في حجم الـ JS.",
          "`'use client'` does not mark a single component — it declares a **boundary** in the module graph. Every module imported from a `'use client'` file becomes part of the client bundle, even without the directive itself. That is why its placement matters so much for JS size.",
        ),
        code('tsx', `
          // app/products/[id]/page.tsx  (Server Component)
          import { db } from '@/lib/db';
          import { AddToCart } from './add-to-cart';
          import { Reviews } from './reviews';

          export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
            const { id } = await params;
            const product = await db.product.findUnique({ where: { id: Number(id) } });
            if (!product) return null;
            return (
              <main>
                <h1>{product.name}</h1>
                <p>{product.price} EGP</p>
                <AddToCart productId={product.id} />
                <Reviews productId={product.id} />
              </main>
            );
          }
        `, {
          title: t('الصفحة Server Component وبتجيب الداتا مباشرة', 'The page is a Server Component fetching data directly'),
          notes: [
            [2, 'الـ DB client ده عمره ما هيوصل للـ browser.', 'This DB client never reaches the browser.'],
            [8, 'Query مباشرة من غير API وسيط — مفيش waterfall بين الـ browser والسيرفر.', 'A direct query with no intermediate API — no browser-to-server waterfall.'],
            [14, 'الجزء التفاعلي الوحيد. بنبعت له `productId` (رقم) — serializable.', 'The only interactive part. We pass `productId` (a number) — serializable.'],
          ],
        }),
        code('tsx', `
          'use client';
          import { useState, useTransition } from 'react';
          import { addToCart } from './actions';

          export function AddToCart({ productId }: { productId: number }) {
            const [qty, setQty] = useState(1);
            const [pending, startTransition] = useTransition();
            return (
              <div>
                <button onClick={() => setQty((q) => Math.max(1, q - 1))}>-</button>
                <span>{qty}</span>
                <button onClick={() => setQty((q) => q + 1)}>+</button>
                <button disabled={pending} onClick={() => startTransition(() => addToCart(productId, qty))}>
                  {pending ? 'Adding…' : 'Add to cart'}
                </button>
              </div>
            );
          }
        `, {
          title: t('add-to-cart.tsx — leaf تفاعلي صغير', 'add-to-cart.tsx — a small interactive leaf'),
          notes: [
            [1, 'لازم تكون أول سطر في الملف قبل أي import.', 'Must be the very first line, before any import.'],
            [3, 'ممكن Client Component يعمل import لـ Server Action (ملف فيه `\'use server\'`) — ده بيتحول لـ reference مش كود.', 'A Client Component may import a Server Action (a `\'use server\'` file) — it becomes a reference, not code.'],
          ],
        }),
        best(
          "حط `'use client'` على أصغر component تفاعلي (leaf): زرار، form، dropdown. ماتحطهاش على الـ page أو الـ layout كله عشان component واحد جواه محتاج `useState` — كده بتبعت الصفحة كلها والـ dependencies بتاعتها للـ browser.",
          "Put `'use client'` on the smallest interactive leaf: a button, a form, a dropdown. Do not put it on a whole page or layout because one child needs `useState` — that ships the entire page and its dependencies to the browser.",
        ),
      ]),
      sec('composition', t('الـ Composition: Server جوه Client', 'Composition: Server inside Client'), [
        p(
          "القاعدة: Client Component **مينفعش يعمل import** لـ Server Component (لأن أي import من client file بيبقى client). بس ينفع **ياخده كـ prop** — غالبا `children`. السيرفر بيعمل render للـ Server Component الأول، وبيبعت النتيجة جاهزة كـ \"slot\" للـ Client Component.",
          "The rule: a Client Component **cannot import** a Server Component (anything imported from a client file becomes client code). But it **can receive one as a prop** — usually `children`. The server renders the Server Component first and passes the finished result into the Client Component as a \"slot\".",
        ),
        code('tsx', `
          // components/collapsible.tsx
          'use client';
          import { useState, type ReactNode } from 'react';

          export function Collapsible({ title, children }: { title: string; children: ReactNode }) {
            const [open, setOpen] = useState(false);
            return (
              <section>
                <button onClick={() => setOpen(!open)}>{title}</button>
                {open && children}
              </section>
            );
          }

          // app/orders/page.tsx  (Server Component)
          import { Collapsible } from '@/components/collapsible';
          import { OrderHistory } from './order-history'; // async Server Component

          export default function OrdersPage() {
            return (
              <Collapsible title="Past orders">
                <OrderHistory />
              </Collapsible>
            );
          }
        `, {
          title: t('Server Component بيتبعت كـ children لـ Client Component', 'A Server Component passed as children to a Client Component'),
          notes: [
            [10, 'الـ Client Component مايعرفش إيه اللي جوه `children` — هو بس بيعرضه أو يخبيه.', 'The Client Component does not know what `children` is — it just shows or hides it.'],
            [22, '`OrderHistory` بيتنفذ على السيرفر ويعمل query للـ DB، وكوده مش في الـ bundle.', '`OrderHistory` runs on the server and queries the DB; its code is not in the bundle.'],
          ],
        }),
        diagram(t(`
          flowchart TD
            P["page.tsx - Server"] --> C["Collapsible - Client"]
            P --> O["OrderHistory - Server"]
            O -.->|"النتيجة بتتبعت كـ children"| C
            C --> B["button onClick"]
        `, `
          flowchart TD
            P["page.tsx - Server"] --> C["Collapsible - Client"]
            P --> O["OrderHistory - Server"]
            O -.->|"rendered result passed as children"| C
            C --> B["button onClick"]
        `), t('الـ page هي اللي بتركب الاتنين، فالـ OrderHistory يفضل Server', 'The page composes both, so OrderHistory stays a Server Component')),
        h('Context providers', 'Context providers'),
        p(
          "نفس الفكرة مع الـ Context: الـ provider لازم يبقى Client Component، فاعمله في ملف لوحده وحطه في الـ layout حوالين `children`. الـ layout نفسه يفضل Server Component.",
          "Same idea with Context: the provider must be a Client Component, so put it in its own file and wrap `children` in the layout. The layout itself stays a Server Component.",
        ),
        code('tsx', `
          // app/providers.tsx
          'use client';
          import { ThemeProvider } from 'next-themes';
          export function Providers({ children }: { children: React.ReactNode }) {
            return <ThemeProvider attribute="class">{children}</ThemeProvider>;
          }

          // app/layout.tsx  (Server Component)
          import { Providers } from './providers';
          export default function RootLayout({ children }: { children: React.ReactNode }) {
            return (
              <html lang="en" suppressHydrationWarning>
                <body><Providers>{children}</Providers></body>
              </html>
            );
          }
        `, {
          notes: [[12, '`suppressHydrationWarning` هنا عشان مكتبة الـ theme بتغير `class` على `<html>` قبل الـ hydration — ومسموح على مستوى عنصر واحد بس.', '`suppressHydrationWarning` here because the theme library changes `class` on `<html>` before hydration — it applies to that one element only.']],
        }),
      ]),
      sec('serialization-security', t('الـ Props لازم تكون serializable، وحماية الـ secrets', 'Props must be serializable, and protecting secrets'), [
        p(
          "الـ props اللي بتعدي من Server لـ Client بتتحول لنص في الـ RSC payload. المسموح: strings، numbers، booleans، `null`، arrays و plain objects، `Date`، `Map`/`Set`، Promises، JSX، و Server Actions. **مش** مسموح: functions عادية، class instances (زي model من ORM فيه methods)، أو symbols.",
          "Props crossing from Server to Client are serialized into the RSC payload. Allowed: strings, numbers, booleans, `null`, arrays and plain objects, `Date`, `Map`/`Set`, Promises, JSX and Server Actions. **Not** allowed: plain functions, class instances (like an ORM model with methods) or symbols.",
        ),
        code('tsx', `
          // ❌ Error: Functions cannot be passed directly to Client Components
          <PriceFilter onChange={(v) => console.log(v)} />

          // ❌ Leaks every column (including passwordHash) into the HTML
          const user = await db.user.findUnique({ where: { id } });
          <ProfileCard user={user} />

          // ✅ Send only what the UI needs
          <ProfileCard user={{ name: user.name, avatarUrl: user.avatarUrl }} />
        `, {
          notes: [
            [2, 'الـ functions مش بتتعمل serialize. لو محتاج callback يبقى المكان ده نفسه Client Component، أو استخدم Server Action.', 'Functions cannot be serialized. If you need a callback, that place must itself be a Client Component, or use a Server Action.'],
            [6, 'أي حاجة بتتبعت كـ prop لـ Client Component بتبقى مكتوبة في الـ page source — حتى لو الـ component مابيعرضهاش.', 'Anything passed as a prop to a Client Component is visible in the page source — even if the component never renders it.'],
          ],
        }),
        code('typescript', `
          // lib/db.ts
          import 'server-only';
          import { PrismaClient } from '@prisma/client';
          export const db = new PrismaClient();
        `, {
          title: t('الـ `server-only` package', 'The `server-only` package'),
          notes: [[2, 'لو أي Client Component عمل import للملف ده (حتى بشكل غير مباشر)، الـ build هيفشل بدل ما الكود يتسرب.', 'If any Client Component imports this file (even indirectly), the build fails instead of leaking code.']],
        }),
        warn(
          "متغيرات البيئة اللي مش بادئة بـ `NEXT_PUBLIC_` بترجع `undefined` في الـ client bundle، فالـ secrets مش هتتسرب من `process.env` لوحدها — بس ممكن تتسرب لو انت بعتها بإيدك كـ prop.",
          "Environment variables not prefixed with `NEXT_PUBLIC_` become `undefined` in the client bundle, so secrets do not leak via `process.env` by themselves — but they can leak if you pass them as props yourself.",
        ),
      ]),
      sec('hydration-mismatch', t('الـ Hydration mismatch', 'Hydration mismatches'), [
        p(
          "الـ hydration بيفترض إن أول render على الـ client هيطلع **نفس** الـ HTML اللي جه من السيرفر. لو اختلف، React بيطلع error \"Hydration failed\" وبيعيد الـ render على الـ client (أبطأ، وممكن يعمل flash). أشهر الأسباب: `Date.now()` أو `Math.random()` في الـ render، `window`/`localStorage` في الـ render، تنسيق تاريخ بـ timezone مختلف، HTML غلط زي `<div>` جوه `<p>`، و browser extensions بتعدل الـ DOM.",
          "Hydration assumes the first client render produces the **same** HTML the server sent. If it differs, React reports \"Hydration failed\" and re-renders on the client (slower, possibly flashing). Common causes: `Date.now()` or `Math.random()` during render, reading `window`/`localStorage` during render, date formatting under different timezones, invalid HTML like a `<div>` inside a `<p>`, and browser extensions mutating the DOM.",
        ),
        code('tsx', `
          'use client';
          import { useEffect, useState } from 'react';

          // ❌ server renders "Guest", client renders the stored name -> mismatch
          export function GreetingBad() {
            const name = typeof window !== 'undefined' ? localStorage.getItem('name') : null;
            return <p>Hello {name ?? 'Guest'}</p>;
          }

          // ✅ first client render matches the server, then update after mount
          export function Greeting() {
            const [name, setName] = useState<string | null>(null);
            useEffect(() => setName(localStorage.getItem('name')), []);
            return <p>Hello {name ?? 'Guest'}</p>;
          }
        `, {
          notes: [
            [6, 'الشرط `typeof window` بيخلي السيرفر والـ client يطلعوا نتايج مختلفة — ده بالظبط سبب الـ mismatch.', 'The `typeof window` check makes server and client produce different output — exactly what causes the mismatch.'],
            [13, '`useEffect` مش بيشتغل على السيرفر، فأول render متطابق، وبعدين الـ state بيتحدث.', '`useEffect` does not run on the server, so the first render matches, then state updates.'],
          ],
        }),
        tip(
          "لو component كله مايقدرش يتعمله render على السيرفر (مكتبة خرائط بتلمس `window` وقت الـ import)، استخدم `dynamic(() => import('./map'), { ssr: false })` — ومسموح بس جوه Client Component.",
          "If a whole component cannot render on the server (a map library touching `window` at import time), use `dynamic(() => import('./map'), { ssr: false })` — allowed only inside a Client Component.",
        ),
      ]),
      sec('decision', t('إمتى تستخدم أنهي؟ وأخطاء شائعة', 'When to use which? Common mistakes'), [
        table(
          [t('محتاج...', 'You need...'), t('استخدم', 'Use')],
          [t('تجيب data، تقرا cookies، تستخدم secrets', 'Fetch data, read cookies, use secrets'), 'Server Component'],
          [t('مكتبات تقيلة للعرض بس (markdown، syntax highlighting)', 'Heavy display-only libraries (markdown, syntax highlighting)'), t('Server Component — الـ dependency مش بتتبعت', 'Server Component — the dependency is not shipped')],
          [t('state، effects، event handlers', 'State, effects, event handlers'), 'Client Component'],
          [t('Browser APIs، animations تفاعلية، charts تفاعلية', 'Browser APIs, interactive animations and charts'), 'Client Component'],
          [t('Context provider', 'A Context provider'), t('Client Component صغير يلف `children`', 'A small Client Component wrapping `children`')],
        ),
        ul(
          ["تحط `'use client'` في `layout.tsx` الرئيسي \"عشان الأخطاء تختفي\" — كده الأبلكيشن كله بقى SPA تقيل.", "Putting `'use client'` in the root `layout.tsx` \"to make errors go away\" — the whole app becomes a heavy SPA."],
          ["تستخدم `useEffect` + `fetch` في Client Component لداتا ممكن تتجاب على السيرفر — waterfall وspinners ملهاش لازمة.", "Using `useEffect` + `fetch` in a Client Component for data that could be fetched on the server — unnecessary waterfalls and spinners."],
          ["تعمل import لـ Server Component جوه Client Component وتستغرب إنه بقى client (أو إن الـ DB import كسر الـ build).", "Importing a Server Component into a Client Component and being surprised it became client code (or that the DB import broke the build)."],
          ["تبعت objects كاملة من الـ DB كـ props — تسريب بيانات وحجم payload كبير.", "Passing whole DB objects as props — data leaks and a bloated payload."],
        ),
        version(
          "Next.js 15/16 بيستخدموا React 19 (و 16 بيستخدم React 19.2)، والـ Server Components والـ Server Actions بقوا stable في React نفسه. الـ React Compiler بقى مدعوم stable في Next.js 16 بـ `reactCompiler: true` بس مش متفعل by default.",
          "Next.js 15/16 run on React 19 (16 ships React 19.2), where Server Components and Server Actions are stable in React itself. React Compiler support is stable in Next.js 16 via `reactCompiler: true`, but it is not enabled by default.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('Client Component بيتعمله render فين؟', 'Where is a Client Component rendered?'),
        options: [t('في الـ browser بس', 'Only in the browser'), t('على السيرفر (pre-render) وبعدين hydration في الـ browser', 'On the server (pre-render), then hydrated in the browser'), t('على السيرفر بس', 'Only on the server'), t('وقت الـ build بس', 'Only at build time')],
        answer: 1,
        explanation: t('الـ Client Components بيطلع لها HTML على السيرفر، والـ JS بتاعها بيتبعت عشان الـ hydration.', 'Client Components produce HTML on the server, and their JS is shipped for hydration.'),
        difficulty: 'beginner',
      },
      {
        q: t('ملف فيه `\'use client\'` عمل import لـ `formatPrice.ts` (من غير directive). `formatPrice` هيبقى فين؟', 'A `\'use client\'` file imports `formatPrice.ts` (no directive). Where does `formatPrice` end up?'),
        options: [t('Server بس', 'Server only'), t('Build error', 'A build error'), t('في الـ client bundle', 'In the client bundle'), t('حسب مكان الاستخدام', 'Depends where it is used')],
        answer: 2,
        explanation: t('الـ directive بيعلن boundary في الـ module graph؛ كل حاجة بيعملها import بتبقى client.', 'The directive declares a module-graph boundary; everything it imports becomes client code.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تعرض Server Component جوه Client Component؟', 'How do you render a Server Component inside a Client Component?'),
        options: [t('import مباشر', 'Import it directly'), t('تبعته كـ `children` أو prop من Server Component أب', 'Pass it as `children` or a prop from a parent Server Component'), t('`dynamic()` مع `ssr: false`', '`dynamic()` with `ssr: false`'), t('مستحيل', 'Impossible')],
        answer: 1,
        explanation: t('الأب الـ Server بيعمل render للاتنين وبيبعت النتيجة كـ slot.', 'The server parent renders both and passes the result as a slot.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي prop مش مسموح تبعته من Server لـ Client Component؟', 'Which prop cannot be passed from a Server to a Client Component?'),
        options: ['`{ id: 1, tags: [\'a\'] }`', '`new Date()`', '`() => alert(1)`', '`<b>hi</b>`'],
        answer: 2,
        explanation: t('الـ functions العادية مش serializable. الاستثناء: Server Actions.', 'Plain functions are not serializable. The exception is Server Actions.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صلح صفحة بقت كلها client', 'Fix a page that became fully client-side'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك `app/blog/[slug]/page.tsx` فيها `\'use client\'` وبتجيب المقال بـ `useEffect` + `fetch(\'/api/posts/\' + slug)` وفيها زرار Like بـ `useState`', 'You have `app/blog/[slug]/page.tsx` with `\'use client\'`, fetching the post with `useEffect` + `fetch(\'/api/posts/\' + slug)` and a Like button using `useState`'),
          t('حولها لـ Server Component بتجيب المقال مباشرة من `getPost(slug)`', 'Convert it to a Server Component that loads the post directly via `getPost(slug)`'),
          t('اعزل زرار الـ Like في Client Component لوحده يستقبل `initialLikes` و `postId`', 'Isolate the Like button into its own Client Component receiving `initialLikes` and `postId`'),
          t('استخدم `notFound()` لو المقال مش موجود', 'Use `notFound()` when the post does not exist'),
        ],
        hints: [
          t('`params` في Next.js 15+ هو Promise.', 'In Next.js 15+ `params` is a Promise.'),
          t('اسأل نفسك: أنهي سطر محتاج browser فعلا؟', 'Ask yourself: which line truly needs the browser?'),
        ],
        expected: t('الـ HTML الأولي فيه نص المقال كامل (افحص view-source)، والـ JS بتاع الصفحة بس زرار الـ Like.', 'The initial HTML contains the full article (check view-source), and the page JS is only the Like button.'),
        solution: {
          lang: 'tsx',
          code: `// app/blog/[slug]/page.tsx  (Server Component)
import { notFound } from 'next/navigation';
import { getPost } from '@/lib/posts';
import { LikeButton } from './like-button';

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <article>
      <h1>{post.title}</h1>
      <div>{post.body}</div>
      <LikeButton postId={post.id} initialLikes={post.likes} />
    </article>
  );
}

// app/blog/[slug]/like-button.tsx
'use client';
import { useState } from 'react';

export function LikeButton({ postId, initialLikes }: { postId: number; initialLikes: number }) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);

  async function toggle() {
    setLiked(!liked);
    setLikes((n) => n + (liked ? -1 : 1));
    await fetch(\`/api/posts/\${postId}/like\`, { method: liked ? 'DELETE' : 'POST' });
  }

  return <button onClick={toggle} aria-pressed={liked}>♥ {likes}</button>;
}`,
        },
        explanation: t(
          'المقال بقى جزء من الـ HTML (أحسن للـ SEO والـ LCP)، والـ waterfall بتاع browser → API → DB اختفى، والـ JS اللي بيتبعت بقى component صغير بس. في الدرس الجاي هنستبدل الـ `fetch` بـ Server Action.',
          'The article is now part of the HTML (better SEO and LCP), the browser → API → DB waterfall is gone, and the shipped JS is a single small component. In a later lesson we replace the `fetch` with a Server Action.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين Server Components و SSR التقليدي؟', 'What is the difference between Server Components and traditional SSR?'),
        a: t(
          'الـ SSR التقليدي بيعمل render للـ component tree كله لـ HTML على السيرفر، وبعدين **كل** الكود ده بيتبعت للـ browser ويتعمله hydration. Server Components بيتنفذوا على السيرفر بس وكودهم عمره ما بيتبعت، ومابيتعملهمش hydration؛ بس الـ Client Components هي اللي بتتعمل hydration. فالاتنين بيدوا HTML سريع، بس RSC بيقلل الـ JS والـ hydration cost، وبيسمح بـ data access مباشر.',
          'Traditional SSR renders the whole tree to HTML on the server, then ships **all** of that code to the browser and hydrates it. Server Components run only on the server, their code is never shipped and they are never hydrated; only Client Components hydrate. Both give fast HTML, but RSC reduces JS and hydration cost and enables direct data access.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('يعني إيه RSC payload ولما تتنقل بـ Link إيه اللي بيتبعت؟', 'What is the RSC payload and what is sent on a Link navigation?')],
        mistakes: [t('تقول إن Server Components هي نفسها SSR.', 'Saying Server Components are the same as SSR.')],
      },
      {
        q: t('عندك dashboard الـ First Load JS بتاعه 600KB. هتعمل إيه؟', 'A dashboard has 600KB of First Load JS. What do you do?'),
        a: t(
          'أدور على `\'use client\'` في layouts أو pages ونزلها لأصغر leaves. أنقل الـ data fetching للـ Server Components بدل `useEffect`. المكتبات التقيلة للعرض بس (markdown، date libs، highlighting) أخليها في Server Components. أستخدم `children` pattern للـ wrappers التفاعلية. أعمل lazy load بـ `next/dynamic` للحاجات اللي مش ظاهرة فورا (charts، modals). وأقيس بـ `@next/bundle-analyzer`.',
          'Look for `\'use client\'` on layouts or pages and push it down to the smallest leaves. Move data fetching into Server Components instead of `useEffect`. Keep heavy display-only libraries (markdown, date libs, highlighting) in Server Components. Use the `children` pattern for interactive wrappers. Lazy-load non-critical parts (charts, modals) with `next/dynamic`. Measure with `@next/bundle-analyzer`.',
        ),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إزاي تمنع حد يعمل import لـ DB client من Client Component؟', 'How do you prevent someone importing the DB client into a Client Component?')],
      },
      {
        q: t('إيه أسباب الـ hydration mismatch وإزاي تصلحه؟', 'What causes hydration mismatches and how do you fix them?'),
        a: t(
          'أي اختلاف بين HTML السيرفر وأول render على الـ client: قيم عشوائية أو وقت حالي، قراءة `window`/`localStorage` في الـ render، timezone/locale مختلف، HTML nesting غلط، أو extensions. الحل: خلي أول render deterministic، اقرا browser APIs في `useEffect`، مرر التاريخ متنسق من السيرفر، صلح الـ HTML، أو استخدم `dynamic` بـ `ssr: false` للـ components اللي client-only فعلا. `suppressHydrationWarning` بس لحالات محدودة على عنصر واحد.',
          'Any difference between the server HTML and the first client render: random values or the current time, reading `window`/`localStorage` during render, different timezone/locale, invalid HTML nesting, or extensions. Fix: make the first render deterministic, read browser APIs in `useEffect`, pass pre-formatted dates from the server, fix the HTML, or use `dynamic` with `ssr: false` for truly client-only components. `suppressHydrationWarning` only for narrow single-element cases.',
        ),
        level: 'junior',
        kind: 'debugging',
      },
    ],
    related: ['nextjs-data-fetching', 'nextjs-server-actions', 'nextjs-routing', 'react'],
    realWorld: [
      t('صفحات المنتجات في المتاجر: الوصف والسعر والصور Server Components، وزرار \"أضف للسلة\" و الـ gallery بس Client.', 'E-commerce product pages: description, price and images as Server Components; only the add-to-cart button and gallery are Client.'),
      t('المدونات ومواقع الـ docs بتعمل render للـ markdown و syntax highlighting على السيرفر فالـ bundle بيفضل صغير.', 'Blogs and docs sites render markdown and syntax highlighting on the server, keeping the bundle small.'),
      t('Dashboards بتجيب الداتا في Server Components وبتبعتها لـ chart components تفاعلية كـ props.', 'Dashboards fetch data in Server Components and pass it as props to interactive chart components.'),
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. nextjs-data-fetching
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-data-fetching',
    title: t('الـ Data fetching واستراتيجيات الـ Rendering: SSG و SSR و ISR و CSR و Streaming', 'Data Fetching and Rendering Strategies: SSG, SSR, ISR, CSR and Streaming'),
    summary: t(
      'إزاي تجيب الداتا في الـ App Router من غير waterfalls، وإزاي Next.js بيقرر إن الـ route static ولا dynamic، ومقارنة كاملة بين SSG و SSR و ISR و CSR و Streaming و PPR.',
      'How to fetch data in the App Router without waterfalls, how Next.js decides whether a route is static or dynamic, and a full comparison of SSG, SSR, ISR, CSR, streaming and PPR.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    prerequisites: ['nextjs-server-client-components'],
    objectives: [
      t('تجيب داتا في Server Components بـ `fetch` أو ORM مباشرة، وتشغل الطلبات بالتوازي', 'Fetch data in Server Components with `fetch` or an ORM directly, running requests in parallel'),
      t('تعرف إيه اللي بيخلي الـ route static أو dynamic وتقرا output الـ `next build`', 'Know what makes a route static or dynamic and read the `next build` output'),
      t('تختار بين SSG و SSR و ISR و CSR و Streaming حسب طبيعة الصفحة', 'Choose between SSG, SSR, ISR, CSR and streaming based on the page'),
      t('تستخدم `<Suspense>` للـ streaming و `generateStaticParams` للـ dynamic routes', 'Use `<Suspense>` for streaming and `generateStaticParams` for dynamic routes'),
    ],
    sections: [
      sec('fetching-basics', t('الـ Data fetching في Server Components', 'Data fetching in Server Components'), [
        p(
          "بص، في الـ App Router مفيش `getServerSideProps` ولا `getStaticProps`. الـ Server Component نفسه `async` وبتعمل `await` للداتا جواه. تقدر تستخدم `fetch` لـ API خارجي، أو تكلم الـ DB بـ ORM مباشرة — الكود ده كله بيفضل على السيرفر.",
          "In the App Router there is no `getServerSideProps` or `getStaticProps`. The Server Component itself is `async` and awaits its data. You can `fetch` an external API or query the DB through an ORM directly — all of that code stays on the server.",
        ),
        code('tsx', `
          // app/restaurants/page.tsx
          import { db } from '@/lib/db';

          type Weather = { tempC: number };

          export default async function RestaurantsPage() {
            const [restaurants, weather] = await Promise.all([
              db.restaurant.findMany({ where: { open: true }, take: 20 }),
              fetch('https://api.example.com/weather?city=cairo').then((r) => r.json() as Promise<Weather>),
            ]);

            return (
              <main>
                <p>Cairo now: {weather.tempC}°C</p>
                <ul>{restaurants.map((r) => <li key={r.id}>{r.name}</li>)}</ul>
              </main>
            );
          }
        `, {
          notes: [
            [7, '`Promise.all` بيشغل الطلبين مع بعض. لو كتبت `await` ورا `await` هتعمل waterfall: الوقت = مجموعهم بدل الأكبر فيهم.', '`Promise.all` runs both requests concurrently. Sequential `await`s create a waterfall: total time = the sum instead of the max.'],
            [8, 'Query مباشرة — مفيش داعي تعمل Route Handler عشان الـ page بتاعتك تكلمه.', 'A direct query — no need to build a Route Handler just for your own page to call.'],
          ],
        }),
        h('الـ Request memoization و `cache()`', 'Request memoization and `cache()`'),
        p(
          "لو الـ layout والـ page و `generateMetadata` محتاجين نفس الداتا، ماتعملش prop drilling. نادي نفس الـ function في كل مكان. `fetch` بـ GET بنفس الـ URL بيتعمله memoize تلقائيا خلال نفس الـ render، وللـ ORM استخدم `cache` من React عشان يتنفذ مرة واحدة لكل request.",
          "If the layout, the page and `generateMetadata` need the same data, do not prop-drill. Call the same function everywhere. GET `fetch` calls to the same URL are automatically memoized within one render pass; for ORM calls, wrap them with React's `cache` so they run once per request.",
        ),
        code('typescript', `
          // lib/queries.ts
          import 'server-only';
          import { cache } from 'react';
          import { db } from './db';

          export const getRestaurant = cache(async (slug: string) => {
            console.log('DB hit', slug);
            return db.restaurant.findUnique({ where: { slug } });
          });
        `, {
          notes: [[6, '`cache` بيعمل dedupe جوه الـ request الواحد بس — مش cache بين المستخدمين.', '`cache` dedupes within a single request only — it is not a cross-user cache.']],
          output: `
            // generateMetadata + layout + page all call getRestaurant('abou-tarek')
            DB hit abou-tarek     <- printed once per request
          `,
        }),
      ]),
      sec('static-vs-dynamic', t('Static ولا Dynamic؟ إزاي Next.js بيقرر', 'Static or dynamic? How Next.js decides'), [
        p(
          "وقت `next build`، Next.js بيحاول يعمل **prerender** لكل route. لو الـ route مااستخدمش أي حاجة خاصة بالـ request، بيتحفظ كـ HTML + RSC payload جاهز (Static). لو استخدم **Dynamic API**، بيبقى Dynamic ويتعمله render مع كل request.",
          "During `next build`, Next.js tries to **prerender** every route. If a route uses nothing request-specific, it is saved as ready HTML plus RSC payload (static). If it uses a **Dynamic API**, it becomes dynamic and renders on every request.",
        ),
        table(
          [t('بيخلي الـ route dynamic', 'Makes the route dynamic'), t('ملاحظة', 'Note')],
          ['`await cookies()` / `await headers()`', t('بيانات الـ request الحالي', 'Current request data')],
          [t('`searchParams` في الـ page', '`searchParams` in a page'), t('الـ query string مش معروف وقت الـ build', 'The query string is unknown at build time')],
          ['`await connection()`', t('من `next/server` — \"استنى request حقيقي\"', 'From `next/server` — \"wait for a real request\"')],
          ["`export const dynamic = 'force-dynamic'`", t('إجبار صريح', 'Explicit opt-in')],
          [t('`params` في dynamic route من غير `generateStaticParams`', '`params` in a dynamic route without `generateStaticParams`'), t('بيتعمل render أول مرة يتطلب', 'Rendered on first request')],
        ),
        code('text', `
          Route (app)                     Size     First Load JS
          ┌ ○ /                           1.2 kB   104 kB
          ├ ○ /about                      320 B    102 kB
          ├ ● /blog/[slug]                890 B    103 kB
          ├   ├ /blog/koshary-guide
          ├   └ /blog/ful-medames
          ├ ƒ /dashboard                  2.4 kB   110 kB
          └ ○ /menu                       1.1 kB   104 kB   (ISR: 60 Seconds)

          ○  (Static)   prerendered as static content
          ●  (SSG)      prerendered as static HTML (uses generateStaticParams)
          ƒ  (Dynamic)  server-rendered on demand
        `, {
          title: t('Output بتاع `next build`', '`next build` output'),
          notes: [
            [7, '`/dashboard` بيقرا `cookies()` فبقى dynamic.', '`/dashboard` reads `cookies()` so it is dynamic.'],
            [8, '`/menu` static بس بيتجدد كل 60 ثانية — ده ISR.', '`/menu` is static but regenerated every 60 seconds — that is ISR.'],
          ],
        }),
        version(
          "Next.js 15: الـ `fetch` بقى **مش cached by default** (في 14 كان cached). بس خلي بالك: الـ route ممكن يفضل static ويتعمله prerender وقت الـ build لو مفيش Dynamic API — الـ fetch بيتنفذ مرة وقت الـ build ونتيجته بتبقى جوه الـ HTML. كمان `params` و `searchParams` و `cookies()` و `headers()` بقوا async، وفي Next.js 16 الـ sync access اتشال خالص.",
          "Next.js 15: `fetch` is **no longer cached by default** (it was in 14). But note: a route can still be static and prerendered at build if it uses no Dynamic API — the fetch runs once at build time and its result is baked into the HTML. Also `params`, `searchParams`, `cookies()` and `headers()` became async, and Next.js 16 removed synchronous access entirely.",
        ),
      ]),
      sec('strategies', t('استراتيجيات الـ Rendering', 'Rendering strategies'), [
        h('الـ SSG — Static Site Generation', 'SSG — Static Site Generation'),
        p(
          "الـ HTML بيتعمل مرة وقت الـ build ويتخدم من الـ CDN لكل الناس. أسرع حاجة ممكنة وأرخص حاجة. مناسب لصفحات About، الـ docs، المقالات. للـ dynamic routes استخدم `generateStaticParams` عشان تقول لـ Next.js أنهي slugs يبنيها.",
          "HTML is built once at build time and served from a CDN to everyone. The fastest and cheapest option. Ideal for About pages, docs and articles. For dynamic routes, use `generateStaticParams` to tell Next.js which slugs to build.",
        ),
        code('tsx', `
          // app/blog/[slug]/page.tsx
          import { notFound } from 'next/navigation';
          import { getAllSlugs, getPost } from '@/lib/posts';

          export async function generateStaticParams() {
            const slugs = await getAllSlugs();
            return slugs.map((slug) => ({ slug }));
          }

          export const dynamicParams = true;

          export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
            const { slug } = await params;
            const post = await getPost(slug);
            if (!post) notFound();
            return <article><h1>{post.title}</h1>{post.body}</article>;
          }
        `, {
          notes: [
            ['5-8', 'بيرجع array من الـ params — كل عنصر بيتحول لصفحة HTML وقت الـ build.', 'Returns an array of params — each becomes an HTML page at build time.'],
            [10, '`true` (الافتراضي): slug جديد مش في القايمة بيتعمله render أول مرة ويتحفظ. `false`: يرجع 404.', '`true` (default): an unknown slug is rendered on first request and cached. `false`: returns 404.'],
          ],
        }),
        h('الـ ISR — Incremental Static Regeneration', 'ISR — Incremental Static Regeneration'),
        p(
          "Static بس بيتجدد. بتحدد `revalidate`: بعد المدة دي، أول زائر بياخد النسخة القديمة (stale) فورا، و Next.js بيعيد البناء في الخلفية، والزوار اللي بعده ياخدوا الجديدة. ده نمط **stale-while-revalidate**. ممكن كمان تجدد on-demand بـ `revalidatePath` / `revalidateTag` (الدرس الجاي).",
          "Static, but refreshed. You set `revalidate`: after that window, the first visitor instantly gets the stale copy while Next.js rebuilds in the background, and later visitors get the fresh one. This is **stale-while-revalidate**. You can also refresh on demand with `revalidatePath` / `revalidateTag` (next lesson).",
        ),
        code('tsx', `
          // app/menu/page.tsx
          export const revalidate = 60; // seconds

          export default async function MenuPage() {
            const menu = await fetch('https://cms.example.com/menu').then((r) => r.json());
            return <MenuList items={menu.items} />;
          }
        `, {
          notes: [[2, 'route segment config: أقصى عمر للصفحة 60 ثانية. ممكن بدلها `fetch(url, { next: { revalidate: 60 } })` على مستوى الطلب.', 'Route segment config: the page lives at most 60 seconds. Alternatively `fetch(url, { next: { revalidate: 60 } })` per request.']],
        }),
        h('الـ SSR — Server-Side Rendering (dynamic)', 'SSR — Server-Side Rendering (dynamic)'),
        p(
          "الصفحة بتتعمل من الأول مع كل request. لازم لما المحتوى خاص بالمستخدم (dashboard، سلة)، أو بيعتمد على الـ query string (نتايج بحث)، أو لازم يبقى live. التكلفة: كل request بيستهلك CPU على السيرفر، والـ TTFB بيعتمد على أبطأ داتا — وده اللي الـ streaming بيحله.",
          "The page is rendered fresh for every request. Required when content is user-specific (dashboard, cart), depends on the query string (search results) or must be live. The cost: every request uses server CPU, and TTFB depends on the slowest data — which streaming solves.",
        ),
        code('tsx', `
          // app/dashboard/page.tsx
          import { cookies } from 'next/headers';
          import { getOrdersForSession } from '@/lib/orders';

          export default async function Dashboard() {
            const session = (await cookies()).get('session')?.value;
            const orders = await getOrdersForSession(session);
            return <OrdersTable orders={orders} />;
          }
        `, { notes: [[6, '`cookies()` Dynamic API، فالـ route بقى `ƒ` تلقائيا.', '`cookies()` is a Dynamic API, so the route automatically becomes `ƒ`.']] }),
        h('الـ CSR — Client-Side Rendering', 'CSR — Client-Side Rendering'),
        p(
          "الداتا بتتجاب في الـ browser بعد الـ hydration (SWR، TanStack Query). في Next.js بنستخدمه بس للحاجات اللي بتتغير بتفاعل المستخدم أو محتاجة polling (إشعارات، حالة توصيل الأوردر live)، أو داتا مش مهمة للـ SEO. مش للمحتوى الأساسي للصفحة.",
          "Data is fetched in the browser after hydration (SWR, TanStack Query). In Next.js we use it only for things that change with user interaction or need polling (notifications, live delivery status), or data irrelevant to SEO — not for a page's main content.",
        ),
        code('tsx', `
          'use client';
          import useSWR from 'swr';

          const fetcher = (url: string) => fetch(url).then((r) => r.json());

          export function DeliveryStatus({ orderId }: { orderId: string }) {
            const { data, isLoading } = useSWR(\`/api/orders/\${orderId}/status\`, fetcher, { refreshInterval: 5000 });
            if (isLoading) return <p>Checking…</p>;
            return <p>Status: {data.status}</p>;
          }
        `, { notes: [[7, 'Polling كل 5 ثواني من الـ browser لـ Route Handler.', 'Polls a Route Handler from the browser every 5 seconds.']] }),
      ]),
      sec('streaming', t('الـ Streaming بـ Suspense', 'Streaming with Suspense'), [
        p(
          "في SSR العادي، لو جزء واحد بطيء (التوصيات بتاخد 2 ثانية)، الصفحة كلها بتستنى. الـ **streaming** بيحل ده: السيرفر بيبعت الـ HTML على دفعات. اللف الجزء البطيء في `<Suspense>`، والباقي يتبعت فورا مع الـ fallback، ولما الجزء البطيء يخلص بيتبعت في نفس الـ response ويتحط مكانه.",
          "In plain SSR, if one part is slow (recommendations take 2 seconds), the whole page waits. **Streaming** fixes this: the server sends HTML in chunks. Wrap the slow part in `<Suspense>`; everything else is sent immediately with the fallback, and when the slow part finishes it is streamed in the same response and swapped in.",
        ),
        code('tsx', `
          import { Suspense } from 'react';

          export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
            const { id } = await params;
            const product = await getProduct(id); // fast, ~50ms

            return (
              <main>
                <ProductInfo product={product} />
                <Suspense fallback={<ReviewsSkeleton />}>
                  <Reviews productId={id} />        {/* ~800ms */}
                </Suspense>
                <Suspense fallback={<RecsSkeleton />}>
                  <Recommendations productId={id} /> {/* ~2000ms */}
                </Suspense>
              </main>
            );
          }

          async function Reviews({ productId }: { productId: string }) {
            const reviews = await getReviews(productId);
            return <ReviewList reviews={reviews} />;
          }
        `, {
          notes: [
            [5, 'الداتا الأساسية بتتجاب قبل أي حاجة — مهمة للـ SEO والـ status code.', 'Critical data is awaited first — important for SEO and the status code.'],
            ['10-15', 'كل boundary مستقل: الـ reviews تظهر بعد 800ms من غير ما تستنى التوصيات.', 'Each boundary is independent: reviews appear after 800ms without waiting for recommendations.'],
            [20, 'الـ component نفسه بيعمل الـ await — ده اللي بيخلي الـ Suspense يشتغل.', 'The component itself awaits — that is what makes Suspense kick in.'],
          ],
          output: `
            t=50ms    HTML: product info + 2 skeletons  (user sees the page)
            t=800ms   streamed chunk: reviews replace skeleton
            t=2000ms  streamed chunk: recommendations replace skeleton
          `,
        }),
        tip(
          "تقدر كمان تبعت Promise من Server Component لـ Client Component من غير `await`، وتفكها في الـ client بـ `use(promise)` جوه `<Suspense>`. كده الطلب بيبدأ على السيرفر بدري والـ client component يستلمه لما يخلص.",
          "You can also pass an un-awaited Promise from a Server Component to a Client Component and unwrap it with `use(promise)` inside `<Suspense>`. The request starts early on the server and the client component receives it when ready.",
        ),
      ]),
      sec('comparison', t('مقارنة الاستراتيجيات', 'Strategy comparison'), [
        table(
          [t('الاستراتيجية', 'Strategy'), t('الـ HTML بيتعمل إمتى', 'When HTML is produced'), t('حداثة الداتا', 'Data freshness'), 'TTFB', 'SEO', t('مثال', 'Example'), t('إزاي في الـ App Router', 'How in the App Router')],
          ['SSG', t('وقت الـ build', 'At build time'), t('لحد الـ deploy الجاي', 'Until next deploy'), t('الأسرع (CDN)', 'Fastest (CDN)'), '✅', t('About، docs', 'About, docs'), t('الافتراضي لو مفيش Dynamic API', 'Default when no Dynamic API is used')],
          ['ISR', t('build + تجديد في الخلفية', 'Build + background regeneration'), t('قديمة بحد أقصى N ثانية أو لحد revalidate', 'At most N seconds stale or until revalidated'), t('سريع جدا', 'Very fast'), '✅', t('منيو، منتجات، أخبار', 'Menus, products, news'), '`revalidate`, `revalidateTag`'],
          ['SSR', t('مع كل request', 'Per request'), t('لحظية', 'Live'), t('أبطأ (حسب الداتا)', 'Slower (data-bound)'), '✅', t('Dashboard، بحث', 'Dashboard, search'), t('Dynamic APIs أو `force-dynamic`', 'Dynamic APIs or `force-dynamic`')],
          ['Streaming SSR', t('مع كل request على دفعات', 'Per request, in chunks'), t('لحظية', 'Live'), t('سريع (shell فورا)', 'Fast (shell immediately)'), '✅', t('صفحة منتج فيها reviews بطيئة', 'Product page with slow reviews'), '`<Suspense>`, `loading.tsx`'],
          ['CSR', t('في الـ browser بعد الـ JS', 'In the browser after JS'), t('لحظية', 'Live'), t('سريع للـ shell، المحتوى متأخر', 'Fast shell, late content'), t('❌ ضعيف للمحتوى ده', '❌ weak for that content'), t('إشعارات، polling', 'Notifications, polling'), t('Client Component + SWR/Query', 'Client Component + SWR/Query')],
          ['PPR', t('shell static + أجزاء dynamic بتعمل stream', 'Static shell + streamed dynamic holes'), t('مختلطة', 'Mixed'), t('الأسرع + live', 'Fastest + live'), '✅', t('متجر فيه سلة المستخدم', 'Store page with user cart'), t('Next.js 16: `cacheComponents`', 'Next.js 16: `cacheComponents`')],
        ),
        diagram(t(`
          flowchart TD
            Q1{"المحتوى نفسه لكل الزوار؟"} -->|"لا - خاص بالمستخدم"| Q4{"جزء من الصفحة بس؟"}
            Q1 -->|"أيوه"| Q2{"بيتغير بعد الـ deploy؟"}
            Q2 -->|"لا"| SSG["SSG"]
            Q2 -->|"أيوه"| Q3{"لازم يبان فورا لحظة التغيير؟"}
            Q3 -->|"لا - تأخير ثواني مقبول"| ISR["ISR بـ revalidate"]
            Q3 -->|"أيوه"| ODR["ISR + revalidateTag on-demand"]
            Q4 -->|"أيوه"| PPR["Static shell + Suspense / PPR"]
            Q4 -->|"لا"| Q5{"مهم للـ SEO أو أول عرض؟"}
            Q5 -->|"أيوه"| SSR["SSR + Streaming"]
            Q5 -->|"لا - تفاعلي أو polling"| CSR["CSR بـ SWR أو TanStack Query"]
        `, `
          flowchart TD
            Q1{"Same content for every visitor?"} -->|"No - user-specific"| Q4{"Only part of the page?"}
            Q1 -->|"Yes"| Q2{"Changes after deploy?"}
            Q2 -->|"No"| SSG["SSG"]
            Q2 -->|"Yes"| Q3{"Must appear the instant it changes?"}
            Q3 -->|"No - seconds of delay OK"| ISR["ISR with revalidate"]
            Q3 -->|"Yes"| ODR["ISR + on-demand revalidateTag"]
            Q4 -->|"Yes"| PPR["Static shell + Suspense / PPR"]
            Q4 -->|"No"| Q5{"Matters for SEO or first paint?"}
            Q5 -->|"Yes"| SSR["SSR + streaming"]
            Q5 -->|"No - interactive or polling"| CSR["CSR with SWR or TanStack Query"]
        `), t('شجرة قرار لاختيار استراتيجية الـ rendering', 'Decision tree for choosing a rendering strategy')),
        info(
          "الاستراتيجية في الـ App Router مش على مستوى الأبلكيشن — على مستوى الـ route، بل وعلى مستوى الـ component مع Suspense و PPR. صفحة واحدة ممكن يبقى فيها header static، ومنتجات ISR، وسلة dynamic.",
          "In the App Router the strategy is not app-wide — it is per route, and even per component with Suspense and PPR. A single page can have a static header, ISR products and a dynamic cart.",
        ),
      ]),
      sec('pitfalls', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        ul(
          ["تعمل Route Handler (`/api/products`) وتعمل له `fetch` من Server Component في نفس الأبلكيشن — hop زيادة على الشبكة، ووقت الـ build مفيش سيرفر شغال أصلا. نادي الـ function مباشرة.", "Creating a Route Handler (`/api/products`) and fetching it from a Server Component in the same app — an extra network hop, and at build time there is no server running. Call the function directly."],
          ["`await` ورا بعض لطلبات مستقلة — waterfall. استخدم `Promise.all` أو اقسمهم في components منفصلة كل واحد في Suspense.", "Sequential `await`s for independent requests — a waterfall. Use `Promise.all` or split them into separate components each in Suspense."],
          ["تقرا `cookies()` في الـ root layout — كل الأبلكيشن بقى dynamic. اقراها في المكان اللي محتاجها بس.", "Reading `cookies()` in the root layout — the whole app becomes dynamic. Read it only where needed."],
          ["تحط Suspense حوالين الداتا الأساسية اللي بتحدد الـ 404 — الـ status هيطلع 200 لأن الـ headers اتبعتت.", "Wrapping the critical data that determines a 404 in Suspense — the status ends up 200 because headers were already sent."],
        ),
        best(
          "ابدأ static، وخلي الـ dynamic استثناء بسبب واضح. اجمع الداتا الأساسية في أعلى الصفحة، والبطيئة والثانوية في Suspense boundaries. واقرا output الـ build في كل PR عشان تتأكد إن مفيش route بقى `ƒ` بالغلط.",
          "Start static and make dynamic the exception with a clear reason. Fetch critical data at the top of the page and slow, secondary data inside Suspense boundaries. Read the build output on every PR to catch routes accidentally turning `ƒ`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('Page بتعمل `fetch` لـ API من غير أي options ومابتستخدمش أي Dynamic API، في Next.js 15. إيه اللي هيحصل وقت `next build`؟', 'A page calls `fetch` with no options and uses no Dynamic API, in Next.js 15. What happens at `next build`?'),
        options: [t('الصفحة dynamic لأن الـ fetch مش cached', 'The page is dynamic because fetch is uncached'), t('الصفحة بتتعمل prerender static والـ fetch بيتنفذ وقت الـ build', 'The page is prerendered statically and the fetch runs at build time'), t('Build error', 'Build error'), t('CSR', 'CSR')],
        answer: 1,
        explanation: t('عدم الـ caching في الـ fetch مش بيخلي الـ route dynamic لوحده؛ الـ Dynamic APIs هي اللي بتعمل كده.', 'An uncached fetch alone does not make the route dynamic; Dynamic APIs do.'),
        difficulty: 'advanced',
      },
      {
        q: t('ISR بـ `revalidate = 60`. زائر جه بعد 90 ثانية من آخر build. هياخد إيه؟', 'ISR with `revalidate = 60`. A visitor arrives 90 seconds after the last build. What do they get?'),
        options: [t('نسخة جديدة بعد ما تتبني', 'A fresh copy after it builds'), t('النسخة القديمة فورا، والتجديد بيحصل في الخلفية', 'The stale copy immediately; regeneration happens in the background'), t('404', '404'), t('خطأ', 'An error')],
        answer: 1,
        explanation: t('ده stale-while-revalidate: الزائر ده بياخد القديم، واللي بعده ياخد الجديد.', 'This is stale-while-revalidate: this visitor gets the old copy, the next one gets the new.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه فايدة `generateStaticParams`؟', 'What does `generateStaticParams` do?'),
        options: [t('بتعمل validation للـ params', 'Validates params'), t('بتحدد أنهي params يتبنى ليها HTML وقت الـ build في dynamic route', 'Lists which params to prebuild as HTML for a dynamic route'), t('بتعمل redirect', 'Redirects'), t('بتعمل cache للـ fetch', 'Caches fetches')],
        answer: 1,
        explanation: t('بترجع array من الـ params، وكل واحدة بتبقى صفحة static.', 'It returns an array of params, each becoming a static page.'),
        difficulty: 'beginner',
      },
      {
        q: t('صفحة فيها جزء بياخد 3 ثواني والباقي سريع. أحسن حل؟', 'A page has one part taking 3 seconds; the rest is fast. Best fix?'),
        options: [t('تحول الصفحة كلها CSR', 'Make the whole page CSR'), t('تلف الجزء البطيء في `<Suspense>` عشان يعمل stream', 'Wrap the slow part in `<Suspense>` so it streams'), t('`force-dynamic`', '`force-dynamic`'), t('تزود الـ timeout', 'Increase the timeout')],
        answer: 1,
        explanation: t('الـ shell بيوصل فورا والجزء البطيء بيتبعت لما يخلص في نفس الـ response.', 'The shell arrives immediately and the slow part is streamed in the same response when ready.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('صفحة مطعم بثلاث استراتيجيات', 'A restaurant page with three strategies'),
        difficulty: 'advanced',
        requirements: [
          t('`/restaurants/[slug]`: الـ slugs الأشهر يتبنوا وقت الـ build، والباقي on-demand', '`/restaurants/[slug]`: the most popular slugs are prebuilt, the rest on demand'),
          t('بيانات المطعم تتجدد كل 5 دقايق (ISR)', 'Restaurant data refreshes every 5 minutes (ISR)'),
          t('الـ reviews (بطيئة) تعمل stream في Suspense', 'Reviews (slow) stream inside Suspense'),
          t('\"وقت التوصيل الحالي\" يتحدث كل 30 ثانية في الـ client', '\"Current delivery time\" updates every 30 seconds on the client'),
        ],
        hints: [
          t('الـ revalidate ممكن على مستوى الـ fetch بدل الصفحة عشان ماتأثرش على أجزاء تانية.', 'Revalidate can be set per fetch rather than per page so it does not affect other parts.'),
          t('الـ polling محتاج Client Component و Route Handler.', 'Polling needs a Client Component and a Route Handler.'),
        ],
        expected: t('`next build` يطلع الـ route كـ ● مع الـ slugs المبنية، والصفحة تظهر فورا ثم الـ reviews ثم وقت التوصيل يتحدث.', '`next build` shows the route as ● with prebuilt slugs; the page appears instantly, then reviews, and delivery time keeps updating.'),
        solution: {
          lang: 'tsx',
          code: `// app/restaurants/[slug]/page.tsx
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { DeliveryEta } from './delivery-eta';

async function getRestaurant(slug: string) {
  const res = await fetch(\`https://api.example.com/restaurants/\${slug}\`, {
    next: { revalidate: 300, tags: [\`restaurant:\${slug}\`] },
  });
  if (res.status === 404) return null;
  return res.json() as Promise<{ slug: string; name: string; cuisine: string }>;
}

export async function generateStaticParams() {
  const top = await fetch('https://api.example.com/restaurants/top?limit=50', {
    next: { revalidate: 3600 },
  }).then((r) => r.json() as Promise<{ slug: string }[]>);
  return top.map(({ slug }) => ({ slug }));
}

export default async function RestaurantPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const restaurant = await getRestaurant(slug);
  if (!restaurant) notFound();

  return (
    <main>
      <h1>{restaurant.name}</h1>
      <p>{restaurant.cuisine}</p>
      <DeliveryEta slug={slug} />
      <Suspense fallback={<p>Loading reviews…</p>}>
        <Reviews slug={slug} />
      </Suspense>
    </main>
  );
}

async function Reviews({ slug }: { slug: string }) {
  const reviews = await fetch(\`https://api.example.com/restaurants/\${slug}/reviews\`, {
    next: { revalidate: 300 },
  }).then((r) => r.json() as Promise<{ id: string; text: string }[]>);
  return <ul>{reviews.map((r) => <li key={r.id}>{r.text}</li>)}</ul>;
}

// app/restaurants/[slug]/delivery-eta.tsx
'use client';
import useSWR from 'swr';

export function DeliveryEta({ slug }: { slug: string }) {
  const { data } = useSWR(\`/api/restaurants/\${slug}/eta\`, (u: string) => fetch(u).then((r) => r.json()), {
    refreshInterval: 30_000,
  });
  return <p>Delivery: {data ? \`\${data.minutes} min\` : '…'}</p>;
}`,
        },
        explanation: t(
          'الصفحة ISR (● في الـ build) والـ revalidate على مستوى الـ fetch، والـ 404 بيتحدد قبل أي Suspense، والـ reviews بتعمل stream، والـ ETA هو الجزء الوحيد اللي CSR لأنه live ومش مهم للـ SEO.',
          'The page is ISR (● in the build) with per-fetch revalidation, the 404 is decided before any Suspense, reviews stream in, and the ETA is the only CSR part because it is live and irrelevant to SEO.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين SSR و SSG و ISR و CSR وإمتى تستخدم كل واحد.', 'Explain SSR vs SSG vs ISR vs CSR and when to use each.'),
        a: t(
          'SSG: HTML وقت الـ build من CDN — محتوى ثابت. ISR: SSG + تجديد بعد مدة أو on-demand بنمط stale-while-revalidate — كتالوج، أخبار. SSR: render مع كل request — محتوى خاص بالمستخدم أو بيعتمد على الـ request. CSR: الداتا في الـ browser بعد الـ JS — تفاعلي أو polling ومش مهم للـ SEO. في الـ App Router بتختار على مستوى الـ route والـ component، و streaming و PPR بيخلطوهم.',
          'SSG: HTML at build time served from a CDN — static content. ISR: SSG plus time-based or on-demand regeneration using stale-while-revalidate — catalogs, news. SSR: render per request — user-specific or request-dependent content. CSR: data fetched in the browser after JS — interactive or polling data not needed for SEO. In the App Router you choose per route and component, and streaming and PPR mix them.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه اللي بيخلي route يبقى dynamic في الـ App Router؟', 'What makes a route dynamic in the App Router?')],
      },
      {
        q: t('صفحة الـ marketing بقت `ƒ` بعد ما حد ضاف banner \"أهلا يا فلان\" في الـ layout. إيه اللي حصل وإزاي تصلحه؟', 'The marketing pages turned `ƒ` after someone added a \"Hello, name\" banner to the layout. What happened and how do you fix it?'),
        a: t(
          'الـ banner بيقرا `cookies()` في الـ layout، وده Dynamic API فكل الـ routes تحته بقت dynamic. الحلول: انقل الـ banner لـ Client Component يجيب الاسم بعد الـ hydration، أو حطه في `<Suspense>` مع PPR / Cache Components في Next.js 16 عشان الـ shell يفضل static والـ banner بس يبقى dynamic، أو اعزل الـ marketing pages في route group ليه layout من غير cookies.',
          'The banner reads `cookies()` in the layout, a Dynamic API, so every route below became dynamic. Fixes: move the banner into a Client Component that loads the name after hydration, or wrap it in `<Suspense>` with PPR / Cache Components in Next.js 16 so the shell stays static and only the banner is dynamic, or isolate marketing pages in a route group with a cookie-free layout.',
        ),
        level: 'advanced',
        kind: 'debugging',
      },
      {
        q: t('إزاي تمنع الـ waterfalls في الـ data fetching؟', 'How do you prevent data-fetching waterfalls?'),
        a: t(
          'ابدأ الطلبات المستقلة مع بعض بـ `Promise.all`، أو ابدأ الـ promise بدري ومرره من غير `await`. اقسم الصفحة لـ components مستقلة كل واحد بيجيب داتته في Suspense boundary. اجلب على السيرفر بدل الـ browser (مفيش رحلة browser → API → DB). واستخدم `cache()` عشان الـ layout والـ page ميكرروش نفس الـ query.',
          'Start independent requests together with `Promise.all`, or start a promise early and pass it without awaiting. Split the page into independent components each fetching its own data inside a Suspense boundary. Fetch on the server instead of the browser (no browser → API → DB round trip). Use `cache()` so the layout and page do not repeat the same query.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nextjs-server-client-components', 'nextjs-caching-revalidation', 'nextjs-special-files', 'react'],
    realWorld: [
      t('مواقع الأخبار: المقالات ISR بتتجدد on-demand لما المحرر ينشر تعديل.', 'News sites: articles are ISR and revalidated on demand when an editor publishes a change.'),
      t('المتاجر: صفحات المنتجات static/ISR، والسلة والأسعار الشخصية dynamic في Suspense.', 'Stores: product pages are static/ISR while the cart and personalized prices are dynamic inside Suspense.'),
      t('تطبيقات التوصيل: حالة الأوردر live بـ CSR polling أو SSE، والمنيو ISR.', 'Delivery apps: live order status via CSR polling or SSE, while menus are ISR.'),
    ],
  },

// ─────────────────────────────────────────────────────────────────────────────
  // 6. nextjs-caching-revalidation
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-caching-revalidation',
    title: t('الـ Caching والـ Revalidation (تغييرات 15 و 16)', 'Caching and Revalidation (15 and 16 Changes)'),
    summary: t(
      'طبقات الـ cache في Next.js، إيه اللي اتغير في الـ defaults في Next.js 15، الـ Cache Components و `\'use cache\'` في 16، وإزاي تعمل revalidate بالوقت أو on-demand بـ `revalidateTag` و `updateTag` و `revalidatePath`.',
      'The cache layers in Next.js, what changed in the Next.js 15 defaults, Cache Components and `\'use cache\'` in 16, and how to revalidate by time or on demand with `revalidateTag`, `updateTag` and `revalidatePath`.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    prerequisites: ['nextjs-data-fetching'],
    objectives: [
      t('تشرح طبقات الـ cache الأربعة: Request Memoization و Data Cache و Full Route Cache و Router Cache', 'Explain the four cache layers: Request Memoization, Data Cache, Full Route Cache and Router Cache'),
      t('تعرف الـ defaults اتغيرت إزاي من 14 لـ 15 لـ 16 عشان تقرا أي codebase صح', 'Know how defaults changed from 14 to 15 to 16 so you can read any codebase correctly'),
      t('تستخدم `\'use cache\'` و `cacheLife` و `cacheTag` مع Cache Components في Next.js 16', 'Use `\'use cache\'`, `cacheLife` and `cacheTag` with Cache Components in Next.js 16'),
      t('تختار بين `revalidatePath` و `revalidateTag` و `updateTag` و `refresh` بعد أي mutation', 'Choose between `revalidatePath`, `revalidateTag`, `updateTag` and `refresh` after a mutation'),
    ],
    sections: [
      sec('why-caching', t('ليه الـ caching مهم ومربك في Next.js؟', 'Why caching matters and confuses in Next.js'), [
        p(
          "بص، Next.js بيحاول يخلي الصفحات سريعة ورخيصة بإنه مايعيدش الشغل: مايعملش نفس الـ fetch مرتين، ومايعملش render لنفس الصفحة لكل زائر. المشكلة إن في Next.js 13/14 الـ caching كان **aggressive by default** — الناس كانت تعدل الداتا في الـ DB والصفحة تفضل قديمة ومحدش فاهم ليه. عشان كده Next.js 15 قلب الـ defaults، و 16 جاب model أوضح: **كل حاجة dynamic إلا اللي انت تقول عليه cached صراحة**.",
          "Next.js tries to make pages fast and cheap by not repeating work: not refetching the same data, not re-rendering the same page for every visitor. The problem is that in Next.js 13/14 caching was **aggressive by default** — people updated the DB and pages stayed stale with nobody knowing why. So Next.js 15 flipped the defaults, and 16 introduced a clearer model: **everything is dynamic unless you explicitly mark it cached**.",
        ),
        diagram(`
          flowchart LR
            B["Browser"] --> RC["Router Cache - client memory"]
            RC -->|"miss"| FRC["Full Route Cache - rendered HTML and RSC payload"]
            FRC -->|"miss or dynamic"| R["Render Server Components"]
            R --> RM["Request Memoization - per request"]
            RM -->|"miss"| DC["Data Cache - persistent fetch results"]
            DC -->|"miss"| API["API or Database"]
        `, t('الطبقات من الـ browser لحد الـ data source (الـ model الكلاسيكي)', 'Layers from the browser down to the data source (classic model)')),
        table(
          [t('الطبقة', 'Layer'), t('بتخزن إيه', 'What it stores'), t('فين', 'Where'), t('عمرها', 'Lifetime'), t('بتتمسح إزاي', 'Invalidated by')],
          ['Request Memoization', t('نتيجة `fetch` GET أو function ملفوفة بـ `cache()`', 'GET `fetch` results or `cache()`-wrapped functions'), t('السيرفر', 'Server'), t('request واحد', 'One request'), t('تلقائي بعد الـ render', 'Automatically after the render')],
          ['Data Cache', t('نتايج `fetch` اللي عليها `force-cache` أو `revalidate`', 'Results of `fetch` with `force-cache` or `revalidate`'), t('السيرفر (persistent)', 'Server (persistent)'), t('لحد revalidate', 'Until revalidated'), '`revalidate`, `revalidateTag`'],
          ['Full Route Cache', t('HTML + RSC payload للـ static routes', 'HTML + RSC payload of static routes'), t('السيرفر / CDN', 'Server / CDN'), t('لحد revalidate أو deploy', 'Until revalidated or redeployed'), '`revalidatePath`, `revalidateTag`'],
          ['Router Cache', t('RSC payloads للـ routes اللي اتزارت', 'RSC payloads of visited routes'), t('الـ browser (memory)', 'Browser (memory)'), t('الـ session / staleTimes', 'Session / staleTimes'), '`router.refresh()`, Server Action revalidation'],
        ),
      ]),
      sec('version-changes', t('إيه اللي اتغير في 15 و 16؟', 'What changed in 15 and 16?'), [
        table(
          [t('الحاجة', 'Behavior'), 'Next.js 14', 'Next.js 15', t('Next.js 16 (مع `cacheComponents`)', 'Next.js 16 (with `cacheComponents`)')],
          [t('`fetch()` من غير options', '`fetch()` with no options'), t('cached (`force-cache`)', 'Cached (`force-cache`)'), t('مش cached', 'Not cached'), t('مش cached؛ لازم Suspense أو `\'use cache\'`', 'Not cached; needs Suspense or `\'use cache\'`')],
          [t('GET Route Handlers', 'GET Route Handlers'), t('static by default', 'Static by default'), t('dynamic by default', 'Dynamic by default'), t('dynamic إلا مع `\'use cache\'`', 'Dynamic unless `\'use cache\'`')],
          [t('Router Cache للصفحات الـ dynamic', 'Router Cache for dynamic pages'), t('30 ثانية', '30 seconds'), t('0 (بيجيب كل مرة)', '0 (refetched each time)'), t('0', '0')],
          [t('الـ caching لـ function أو component', 'Caching a function or component'), '`unstable_cache`', '`unstable_cache`', "`'use cache'` + `cacheLife` + `cacheTag`"],
          [t('Static shell + dynamic holes', 'Static shell + dynamic holes'), t('—', '—'), t('PPR experimental', 'PPR experimental'), t('PPR جزء من Cache Components', 'PPR is part of Cache Components')],
          ['`revalidateTag(tag)`', t('arg واحد', 'One argument'), t('arg واحد', 'One argument'), t('لازم profile تاني: `revalidateTag(tag, \'max\')`', 'Requires a profile: `revalidateTag(tag, \'max\')`')],
        ),
        version(
          "Next.js 16: `cacheComponents: true` في `next.config.ts` بيفعل الـ model الجديد (بيحل محل `experimental.dynamicIO` و `experimental.ppr`). من غيره، الـ model بتاع 15 (route segment config زي `revalidate` و `dynamic`) لسه شغال. هتقابل الاتنين في المشاريع، فلازم تعرف تقرا الاتنين.",
          "Next.js 16: `cacheComponents: true` in `next.config.ts` enables the new model (replacing `experimental.dynamicIO` and `experimental.ppr`). Without it, the Next.js 15 model (route segment config like `revalidate` and `dynamic`) still applies. You will meet both in real projects, so learn to read both.",
        ),
        code('typescript', `
          // Next.js 15-style: opt INTO caching per fetch
          const a = await fetch(url);                                   // not cached
          const b = await fetch(url, { cache: 'force-cache' });         // cached until revalidated
          const c = await fetch(url, { next: { revalidate: 300 } });    // cached for 5 minutes
          const d = await fetch(url, { next: { tags: ['menu'] } });     // cached, tagged for on-demand purge

          // route-level config (15 model)
          export const revalidate = 300;
          export const dynamic = 'force-static';
        `, {
          notes: [
            [2, 'في 14 السطر ده كان cached. ده أكبر سبب لاختلاف سلوك الكود القديم.', 'In 14 this line was cached. That is the biggest reason older code behaves differently.'],
            [5, 'الـ tags بتسمح تمسح كل الـ fetches اللي عليها `menu` بنداء واحد.', 'Tags let you purge every fetch tagged `menu` with one call.'],
          ],
        }),
      ]),
      sec('use-cache', t('الـ Cache Components و `\'use cache\'` (Next.js 16)', 'Cache Components and `\'use cache\'` (Next.js 16)'), [
        p(
          "مع `cacheComponents`، القاعدة بقت بسيطة: أي داتا أو Dynamic API بيتنفذ وقت الـ request. لو عايز حاجة تتخزن، حط `'use cache'` في أول الـ function أو الـ component أو الملف. Next.js بيعمل cache key تلقائي من الـ arguments (لازم تكون serializable). وأي حاجة dynamic مش cached لازم تبقى جوه `<Suspense>` — ده اللي بيسمح لـ Next.js يعمل **static shell** ويعمل stream للباقي (PPR).",
          "With `cacheComponents` the rule is simple: any data or Dynamic API runs at request time. To cache something, put `'use cache'` at the top of a function, component or file. Next.js derives a cache key from the arguments automatically (they must be serializable). Any uncached dynamic work must sit inside `<Suspense>` — that is what lets Next.js produce a **static shell** and stream the rest (PPR).",
        ),
        code('typescript', `
          // next.config.ts
          import type { NextConfig } from 'next';

          const nextConfig: NextConfig = {
            cacheComponents: true,
          };
          export default nextConfig;
        `),
        code('tsx', `
          // lib/menu.ts
          import { cacheLife, cacheTag } from 'next/cache';
          import { db } from './db';

          export async function getMenu(restaurantId: string) {
            'use cache';
            cacheLife('hours');
            cacheTag(\`menu:\${restaurantId}\`);
            return db.dish.findMany({ where: { restaurantId, available: true } });
          }

          // app/r/[id]/page.tsx
          import { Suspense } from 'react';
          import { cookies } from 'next/headers';

          export default async function RestaurantPage({ params }: { params: Promise<{ id: string }> }) {
            const { id } = await params;
            const menu = await getMenu(id);
            return (
              <main>
                <Menu dishes={menu} />
                <Suspense fallback={<CartSkeleton />}>
                  <Cart />
                </Suspense>
              </main>
            );
          }

          async function Cart() {
            const cartId = (await cookies()).get('cart')?.value;
            const items = await getCartItems(cartId);
            return <CartSummary items={items} />;
          }
        `, {
          notes: [
            [6, 'الـ directive بيخلي نتيجة الـ function تتخزن. الـ cache key = اسم الـ function + `restaurantId`.', 'The directive caches the function result. Cache key = function identity + `restaurantId`.'],
            [7, 'Profiles جاهزة: `seconds`، `minutes`، `hours`، `days`، `weeks`، `max` — أو تعرف profile بتاعك في الـ config.', 'Built-in profiles: `seconds`, `minutes`, `hours`, `days`, `weeks`, `max` — or define your own in config.'],
            [8, 'tag عشان نقدر نمسح المنيو ده بالظبط لما صاحب المطعم يعدله.', 'A tag so we can purge exactly this menu when the owner edits it.'],
            ['23-25', 'السلة خاصة بالمستخدم (cookies) فلازم تبقى في Suspense. المنيو جزء من الـ static shell.', 'The cart is per-user (cookies), so it must be inside Suspense. The menu is part of the static shell.'],
          ],
        }),
        warn(
          "ماتقراش `cookies()` أو `headers()` جوه scope عليه `'use cache'` — الـ cache مشترك بين المستخدمين. اقرا القيمة بره ومررها كـ argument لو لازم (وخد بالك إن كل قيمة مختلفة = cache entry جديد).",
          "Never read `cookies()` or `headers()` inside a `'use cache'` scope — the cache is shared across users. Read the value outside and pass it as an argument if needed (and remember each distinct value is a new cache entry).",
        ),
      ]),
      sec('revalidation', t('الـ Revalidation: بالوقت ولا on-demand؟', 'Revalidation: time-based or on demand?'), [
        p(
          "عندك طريقتين: **time-based** (الداتا تعيش N ثانية وبعدين تتجدد بنمط stale-while-revalidate)، و **on-demand** (انت بتقول \"الداتا دي اتغيرت\" لحظة ما تتغير). الأحسن غالبا الاتنين مع بعض: on-demand للدقة، وعمر أقصى كـ safety net.",
          "There are two approaches: **time-based** (data lives N seconds, then refreshes using stale-while-revalidate) and **on-demand** (you declare \"this data changed\" the moment it changes). The best setup is usually both: on-demand for accuracy, plus a max lifetime as a safety net.",
        ),
        table(
          [t('الـ API', 'API'), t('بيعمل إيه', 'What it does'), t('فين ينفع', 'Where allowed'), t('استخدمه لما', 'Use when')],
          ['`revalidateTag(tag, \'max\')`', t('بيعلم الـ entries اللي عليها الـ tag كـ stale؛ الزيارة الجاية تاخد القديم والجديد بيتجهز في الخلفية', 'Marks tagged entries stale; the next visit gets stale content while fresh data is prepared in the background'), t('Server Actions و Route Handlers', 'Server Actions and Route Handlers'), t('webhook من CMS، تغيير مش لازم يبان فورا', 'A CMS webhook, changes that need not show instantly')],
          ['`updateTag(tag)`', t('بيمسح الـ cache فورا والـ request ده نفسه بيشوف الداتا الجديدة (read-your-writes)', 'Expires the cache immediately so this same request sees fresh data (read-your-writes)'), t('Server Actions بس', 'Server Actions only'), t('المستخدم عدل حاجة ولازم يشوف تعديله', 'The user edited something and must see their change')],
          ['`revalidatePath(path)`', t('بيمسح الـ cache بتاع route معين', 'Invalidates a specific route'), t('Server Actions و Route Handlers', 'Server Actions and Route Handlers'), t('مش عارف الـ tags، أو صفحة واحدة', 'You lack tags, or a single page')],
          ['`refresh()`', t('بيجدد الـ uncached data في الصفحة الحالية من غير ما يلمس الـ cache', 'Refreshes uncached data on the current page without touching the cache'), t('Server Actions بس', 'Server Actions only'), t('عداد إشعارات، داتا live', 'Notification counts, live data')],
          ['`router.refresh()`', t('بيطلب RSC payload جديد للـ route الحالي من الـ client', 'Requests a fresh RSC payload for the current route from the client'), t('Client Components', 'Client Components'), t('زرار \"تحديث\"', 'A \"refresh\" button')],
        ),
        code('typescript', `
          // app/admin/menu/actions.ts
          'use server';
          import { updateTag } from 'next/cache';
          import { db } from '@/lib/db';
          import { requireOwner } from '@/lib/dal';

          export async function updateDishPrice(restaurantId: string, dishId: string, price: number) {
            await requireOwner(restaurantId);
            await db.dish.update({ where: { id: dishId }, data: { price } });
            updateTag(\`menu:\${restaurantId}\`);
          }
        `, {
          title: t('Server Action: صاحب المطعم يشوف السعر الجديد فورا', 'Server Action: the owner sees the new price immediately'),
          notes: [[10, '`updateTag` عشان صاحب المطعم اللي عمل التعديل يشوف النتيجة في نفس الـ response — من غير stale.', '`updateTag` so the owner who made the edit sees the result in the same response — no stale content.']],
        }),
        code('typescript', `
          // app/api/webhooks/cms/route.ts
          import { revalidateTag } from 'next/cache';
          import { NextRequest } from 'next/server';

          export async function POST(req: NextRequest) {
            if (req.headers.get('x-webhook-secret') !== process.env.CMS_WEBHOOK_SECRET) {
              return Response.json({ error: 'unauthorized' }, { status: 401 });
            }
            const { model, slug } = await req.json();
            revalidateTag(\`\${model}:\${slug}\`, 'max');
            return Response.json({ revalidated: true });
          }
        `, {
          title: t('Webhook من الـ CMS', 'A CMS webhook'),
          notes: [
            [6, 'أي endpoint بيمسح cache لازم يبقى محمي — وإلا أي حد يقدر يعمل DoS على الـ origin بإنه يمسح الـ cache باستمرار.', 'Any cache-purging endpoint must be protected — otherwise anyone can hammer your origin by purging continuously.'],
            [10, "في Next.js 16 الـ arg التاني (`'max'` أو profile تاني أو `{ expire: 0 }`) مطلوب؛ النسخة بـ arg واحد deprecated.", "In Next.js 16 the second argument (`'max'`, another profile or `{ expire: 0 }`) is required; the single-argument form is deprecated."],
          ],
          output: `
            POST /api/webhooks/cms  {"model":"post","slug":"koshary-guide"}
            200 {"revalidated":true}
            next visit  -> stale page served, fresh one generated in background
            visit after -> fresh page
          `,
        }),
      ]),
      sec('router-cache', t('الـ Router Cache على الـ client', 'The client Router Cache'), [
        p(
          "الـ browser بيحتفظ بالـ RSC payloads للـ routes اللي اتزارت أو اتعملها prefetch، عشان back/forward والـ layouts المشتركة يبقوا فوريين. من Next.js 15 الصفحات الـ dynamic `staleTime` بتاعها 0، يعني بتتجاب من جديد مع كل تنقل، بس الـ layouts المشتركة والـ `loading.tsx` بيتعاد استخدامهم. لو عملت mutation في Server Action ونديت `revalidatePath`/`updateTag`، الـ Router Cache بيتمسح تلقائيا.",
          "The browser keeps RSC payloads of visited or prefetched routes so back/forward and shared layouts are instant. Since Next.js 15 dynamic pages have a `staleTime` of 0, so they are refetched on each navigation, while shared layouts and `loading.tsx` are reused. A Server Action that calls `revalidatePath`/`updateTag` clears the Router Cache automatically.",
        ),
        code('typescript', `
          // next.config.ts — tune only if you understand the trade-off
          const nextConfig = {
            experimental: {
              staleTimes: { dynamic: 30, static: 180 },
            },
          };
          export default nextConfig;
        `, { notes: [[4, 'إرجاع سلوك شبه 14: الصفحات الـ dynamic تفضل في الـ client cache 30 ثانية. أسرع في التنقل، بس داتا ممكن تبقى قديمة.', 'Restores 14-like behavior: dynamic pages stay in the client cache for 30 seconds. Faster navigation, possibly stale data.']] }),
      ]),
      sec('debugging-best', t('Debugging وأفضل الممارسات', 'Debugging and best practices'), [
        ol(
          ['اقرا output الـ `next build`: الـ route `○` ولا `ƒ`؟ وفيه `ISR` ولا لأ؟', 'Read the `next build` output: is the route `○` or `ƒ`? Is ISR listed?'],
          ['جرب في production mode (`next build && next start`) — الـ dev mode بيعمل render مع كل request ومش بيمثل الـ caching.', 'Test in production mode (`next build && next start`) — dev mode renders every request and does not reflect caching.'],
          ['افحص الـ response headers: `x-nextjs-cache: HIT | STALE | MISS` و `Cache-Control`.', 'Inspect response headers: `x-nextjs-cache: HIT | STALE | MISS` and `Cache-Control`.'],
          ['فعّل logging للـ fetch في `next.config`: `logging: { fetches: { fullUrl: true } }`.', 'Enable fetch logging in `next.config`: `logging: { fetches: { fullUrl: true } }`.'],
        ),
        mistake(
          "تعمل cache لداتا خاصة بمستخدم (سلة، profile) بـ `force-cache` أو `'use cache'` من غير ما المستخدم يبقى جزء من الـ key — مستخدم يشوف بيانات مستخدم تاني. ده bug أمني مش بس bug في الأداء.",
          "Caching user-specific data (cart, profile) with `force-cache` or `'use cache'` without the user being part of the key — one user sees another's data. That is a security bug, not just a performance bug.",
        ),
        best(
          "سمّي الـ tags بشكل منظم (`entity:id` زي `menu:42`، و `entity` للقوائم)، ونادي `updateTag` في الـ Server Actions اللي المستخدم بيستنى نتيجتها، و `revalidateTag(tag, 'max')` في الـ webhooks والـ background jobs. وخلي دايما في عمر أقصى (`cacheLife`) كـ safety net لو نسيت revalidate في مكان.",
          "Name tags systematically (`entity:id` like `menu:42`, and `entity` for lists), call `updateTag` in Server Actions where the user awaits the result, and `revalidateTag(tag, 'max')` in webhooks and background jobs. Always keep a max lifetime (`cacheLife`) as a safety net in case you forget to revalidate somewhere.",
        ),
        info(
          "الـ ISR والـ static pages بتطلع بـ headers زي `Cache-Control: s-maxage=300, stale-while-revalidate` عشان الـ CDN يخزنها. تفاصيل الـ HTTP caching نفسه في [[http-caching]].",
          "ISR and static pages are served with headers like `Cache-Control: s-maxage=300, stale-while-revalidate` so CDNs can store them. HTTP caching itself is covered in [[http-caching]].",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في Next.js 15، `fetch(url)` من غير options...', 'In Next.js 15, `fetch(url)` with no options is...'),
        options: [t('cached للأبد', 'Cached forever'), t('مش cached في الـ Data Cache', 'Not cached in the Data Cache'), t('cached 30 ثانية', 'Cached for 30 seconds'), t('ممنوع', 'Forbidden')],
        answer: 1,
        explanation: t('15 قلب الـ default من `force-cache` لعدم الـ caching.', '15 flipped the default from `force-cache` to no caching.'),
        difficulty: 'beginner',
      },
      {
        q: t('المستخدم عدل اسمه في form بـ Server Action ولازم يشوف الاسم الجديد فورا. تستخدم إيه؟', 'A user edits their name via a Server Action form and must see it immediately. What do you use?'),
        options: ["`revalidateTag(tag, 'max')`", '`updateTag(tag)`', '`router.refresh()` only', t('تستنى الـ revalidate', 'Wait for revalidate')],
        answer: 1,
        explanation: t('`updateTag` بيدي read-your-writes في نفس الـ request؛ `revalidateTag` بـ max بيدي stale الأول.', '`updateTag` gives read-your-writes in the same request; `revalidateTag` with max serves stale first.'),
        difficulty: 'intermediate',
      },
      {
        q: t('مع `cacheComponents`، component بيقرا `cookies()` ومش عليه `\'use cache\'`. لازم يبقى...', 'With `cacheComponents`, a component reads `cookies()` and has no `\'use cache\'`. It must be...'),
        options: [t('Client Component', 'A Client Component'), t('جوه `<Suspense>`', 'Inside `<Suspense>`'), t('في `layout.tsx`', 'In `layout.tsx`'), t('مفيش شرط', 'Nothing required')],
        answer: 1,
        explanation: t('الـ dynamic work لازم يبقى جوه Suspense عشان الـ static shell يتبني من غيره.', 'Dynamic work must be inside Suspense so the static shell can be built without it.'),
        difficulty: 'advanced',
      },
      {
        q: t('إيه طبقة الـ cache اللي بتعيش في الـ browser؟', 'Which cache layer lives in the browser?'),
        options: ['Data Cache', 'Full Route Cache', 'Router Cache', 'Request Memoization'],
        answer: 2,
        explanation: t('الـ Router Cache بيخزن RSC payloads في memory الـ browser.', 'The Router Cache keeps RSC payloads in browser memory.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('كتالوج منتجات بـ cache و tags', 'A product catalog with cache and tags'),
        difficulty: 'advanced',
        requirements: [
          t('فعّل `cacheComponents` واعمل `getProduct(id)` و `getProducts(category)` بـ `\'use cache\'` و tags', 'Enable `cacheComponents` and write `getProduct(id)` and `getProducts(category)` with `\'use cache\'` and tags'),
          t('Server Action `updatePrice` يخلي الأدمن يشوف السعر الجديد فورا في صفحة المنتج والقايمة', 'A Server Action `updatePrice` lets the admin see the new price immediately on the product page and the list'),
          t('Route Handler لـ webhook من نظام المخزن يعمل revalidate للمنتج بنمط stale-while-revalidate', 'A Route Handler webhook from the inventory system revalidates the product stale-while-revalidate'),
        ],
        hints: [t('المنتج ليه tag خاص بيه، والقايمة tag بالـ category.', 'A product has its own tag; the list is tagged by category.')],
        expected: t('الأدمن يشوف التعديل في نفس الـ response، وتحديثات المخزن تظهر في الزيارة اللي بعد الجاية.', 'The admin sees edits in the same response; inventory updates appear on the visit after next.'),
        solution: {
          lang: 'typescript',
          code: `// lib/products.ts
import { cacheLife, cacheTag } from 'next/cache';
import { db } from './db';

export async function getProduct(id: string) {
  'use cache';
  cacheLife('days');
  cacheTag(\`product:\${id}\`);
  return db.product.findUnique({ where: { id } });
}

export async function getProducts(category: string) {
  'use cache';
  cacheLife('hours');
  cacheTag(\`products:\${category}\`);
  return db.product.findMany({ where: { category } });
}

// app/admin/products/actions.ts
'use server';
import { updateTag } from 'next/cache';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/dal';

export async function updatePrice(id: string, price: number) {
  await requireAdmin();
  const p = await db.product.update({ where: { id }, data: { price } });
  updateTag(\`product:\${id}\`);
  updateTag(\`products:\${p.category}\`);
}

// app/api/webhooks/inventory/route.ts
import { revalidateTag } from 'next/cache';

export async function POST(req: Request) {
  if (req.headers.get('authorization') !== \`Bearer \${process.env.INVENTORY_SECRET}\`) {
    return new Response('Unauthorized', { status: 401 });
  }
  const { productId, category } = await req.json();
  revalidateTag(\`product:\${productId}\`, 'max');
  revalidateTag(\`products:\${category}\`, 'max');
  return Response.json({ ok: true });
}`,
        },
        explanation: t(
          'الـ tags بتربط كل entry بالكيان بتاعه، فالـ mutation بتمسح اللي اتأثر بس. `updateTag` للتعديل اللي المستخدم مستني يشوفه، و `revalidateTag` بـ `max` للتحديثات الخلفية عشان مايبقاش في spike على الـ DB.',
          'Tags link each entry to its entity, so a mutation purges only what was affected. `updateTag` for edits the user waits to see, and `revalidateTag` with `max` for background updates to avoid DB spikes.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه طبقات الـ caching في Next.js App Router؟', 'What are the caching layers in the Next.js App Router?'),
        a: t(
          'Request Memoization (dedupe لنفس الـ fetch جوه request واحد)، Data Cache (نتايج fetch persistent على السيرفر لحد revalidate)، Full Route Cache (HTML + RSC payload للـ static routes)، و Router Cache (RSC payloads في memory الـ browser). في Next.js 16 مع Cache Components، `\'use cache\'` بيبقى الطريقة الصريحة للـ caching على مستوى function أو component.',
          'Request Memoization (dedupes identical fetches within one request), Data Cache (persistent server-side fetch results until revalidated), Full Route Cache (HTML + RSC payload of static routes) and Router Cache (RSC payloads in browser memory). In Next.js 16 with Cache Components, `\'use cache\'` is the explicit way to cache at function or component level.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه اللي اتغير في الـ defaults في 15 وليه؟', 'What changed in the defaults in 15 and why?')],
      },
      {
        q: t('Admin عدل منتج والصفحة لسه بتظهر القديم في production بس مش في dev. إزاي تعمل debug؟', 'An admin edited a product and the page still shows old data in production but not in dev. How do you debug?'),
        a: t(
          'الـ dev mode مابيعملش cache للـ routes فده طبيعي يبان صح. في production: أشوف الـ build output (الـ route static/ISR؟)، أفحص `x-nextjs-cache` و `Cache-Control`، أتأكد إن الـ mutation بتنادي `updateTag`/`revalidateTag`/`revalidatePath` بنفس الـ tag أو path المستخدمين في القراءة، وإن الـ fetch أو `\'use cache\'` عليه الـ tag أصلا. لو فيه CDN قدام Next.js أتأكد إنه بيحترم الـ headers أو بيتعمله purge. وأخيرا الـ Router Cache في الـ client لو التحديث جه من بره الـ Server Action.',
          'Dev mode does not cache routes, so it naturally looks correct. In production: check the build output (is the route static/ISR?), inspect `x-nextjs-cache` and `Cache-Control`, verify the mutation calls `updateTag`/`revalidateTag`/`revalidatePath` with the same tag or path used for reads, and that the fetch or `\'use cache\'` actually carries that tag. If a CDN sits in front, ensure it honors headers or gets purged. Finally, the client Router Cache if the update came from outside a Server Action.',
        ),
        level: 'advanced',
        kind: 'debugging',
      },
      {
        q: t('الفرق بين `revalidateTag` و `updateTag`؟', 'Difference between `revalidateTag` and `updateTag`?'),
        a: t(
          '`revalidateTag(tag, profile)` بيعلم الداتا stale: الطلب الجاي بياخد القديم والجديد بيتعمل في الخلفية — مناسب للـ webhooks. `updateTag(tag)` (Server Actions بس) بيمسح فورا والطلب الحالي بيستنى الداتا الجديدة — read-your-writes للمستخدم اللي عمل التعديل.',
          '`revalidateTag(tag, profile)` marks data stale: the next request gets the old version while new data is generated in the background — good for webhooks. `updateTag(tag)` (Server Actions only) expires immediately and the current request waits for fresh data — read-your-writes for the user who made the change.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['nextjs-data-fetching', 'nextjs-server-actions', 'http-caching', 'caching-messaging'],
    realWorld: [
      t('CMS زي Sanity أو Contentful بيبعت webhook لـ Route Handler يعمل `revalidateTag` للمقال اللي اتعدل.', 'CMSs like Sanity or Contentful send a webhook to a Route Handler that calls `revalidateTag` for the edited article.'),
      t('لوحات تحكم المطاعم بتستخدم `updateTag` عشان صاحب المطعم يشوف المنيو بعد التعديل على طول.', 'Restaurant admin panels use `updateTag` so owners see their menu right after editing.'),
      t('المتاجر الكبيرة بتخلي صفحات المنتجات static shell مع السعر والمخزون كـ dynamic holes.', 'Large stores keep product pages as a static shell with price and stock as dynamic holes.'),
    ],
  },

// ─────────────────────────────────────────────────────────────────────────────
  // 7. nextjs-server-actions
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'nextjs-server-actions',
    title: t('الـ Server Actions والـ Forms', 'Server Actions and Forms'),
    summary: t(
      'إزاي تعمل mutations من غير ما تكتب API: `\'use server\'`، الـ forms بـ progressive enhancement، `useActionState` و `useFormStatus` و `useOptimistic`، الـ validation، والأمان.',
      'How to perform mutations without writing an API: `\'use server\'`, progressively enhanced forms, `useActionState`, `useFormStatus` and `useOptimistic`, validation and security.',
    ),
    difficulty: 'intermediate',
    minutes: 23,
    prerequisites: ['nextjs-server-client-components', 'nextjs-caching-revalidation'],
    objectives: [
      t('تكتب Server Action وتفهم إنها بتتحول لـ POST endpoint بيعمله Next.js', 'Write a Server Action and understand it becomes a POST endpoint generated by Next.js'),
      t('تبني form شغال من غير JavaScript وبيتحسن لما الـ JS يحمل', 'Build a form that works without JavaScript and improves once JS loads'),
      t('تعرض الأخطاء وحالة الـ pending والـ optimistic UI بـ hooks الـ React 19', 'Show errors, pending state and optimistic UI with React 19 hooks'),
      t('تأمن الـ actions: validation، authentication، authorization جوه كل action', 'Secure actions: validation, authentication and authorization inside each action'),
    ],
    sections: [
      sec('what', t('يعني إيه Server Action؟', 'What is a Server Action?'), [
        p(
          "بص، قبل كده لو عايز تضيف أوردر من صفحة React كنت محتاج: route في الـ API، `fetch` من الـ client، parsing، error handling، وبعدين تعمل refetch للداتا. الـ **Server Action** هي `async` function بتتنفذ على السيرفر، بس تقدر تناديها من الـ client كأنها function عادية أو تحطها في `action` بتاع `<form>`. Next.js بيعمل لها endpoint (POST) لوحده وبيبعت الـ arguments ويرجع النتيجة.",
          "Previously, adding an order from a React page required: an API route, a client `fetch`, parsing, error handling, then refetching data. A **Server Action** is an `async` function that runs on the server, yet you can call it from the client like a normal function or pass it to a `<form>`'s `action`. Next.js creates a POST endpoint for it, sends the arguments and returns the result.",
        ),
        diagram(`
          sequenceDiagram
            participant U as User
            participant B as Browser form
            participant N as Next.js server
            participant DB as Database
            U->>B: submit form
            B->>N: POST /orders  Next-Action: a1b2c3 + FormData
            N->>N: run createOrder - auth, validate
            N->>DB: INSERT order
            N->>N: updateTag orders
            N-->>B: action result + fresh RSC payload in one response
            B->>U: UI updated without full reload
        `, t('Server Action: request واحد بيرجع النتيجة والـ UI المحدث', 'A Server Action: one request returns the result and the updated UI')),
        code('typescript', `
          // app/orders/actions.ts
          'use server';

          import { redirect } from 'next/navigation';
          import { updateTag } from 'next/cache';
          import { db } from '@/lib/db';
          import { getSessionUser } from '@/lib/dal';

          export async function createOrder(formData: FormData) {
            const user = await getSessionUser();
            if (!user) redirect('/login');

            const dishId = String(formData.get('dishId'));
            const qty = Number(formData.get('qty'));

            const order = await db.order.create({ data: { userId: user.id, dishId, qty } });
            updateTag(\`orders:\${user.id}\`);
            redirect(\`/orders/\${order.id}\`);
          }
        `, {
          notes: [
            [2, "`'use server'` في أول الملف = كل الـ exports في الملف ده Server Actions. ممكن كمان تحطها جوه function واحدة في Server Component.", "`'use server'` at the top of a file makes every export a Server Action. You can also put it inside a single function in a Server Component."],
            [10, 'لازم تتحقق من المستخدم **جوه** الـ action — مش كفاية إن الصفحة محمية.', 'You must verify the user **inside** the action — protecting the page is not enough.'],
            [17, 'بنمسح الـ cache بتاع أوردرات المستخدم ده بس.', 'Purge only this user\'s orders cache.'],
            [18, '`redirect` بيرمي exception خاص، فلازم يبقى آخر حاجة وبره أي try/catch.', '`redirect` throws a special exception, so it must be last and outside any try/catch.'],
          ],
        }),
      ]),
      sec('forms', t('الـ Forms والـ Progressive enhancement', 'Forms and progressive enhancement'), [
        p(
          "لما تحط Server Action في `action` بتاع `<form>` في Server Component، الـ form بيشتغل **حتى لو الـ JavaScript لسه ماحملش أو مقفول** — الـ browser بيعمل POST عادي. ولما الـ JS يحمل، React بياخد الـ submit ويعمله من غير reload. ده اسمه progressive enhancement.",
          "When you pass a Server Action to a `<form>`'s `action` in a Server Component, the form works **even before JavaScript loads or with it disabled** — the browser performs a normal POST. Once JS loads, React intercepts the submit and performs it without a reload. That is progressive enhancement.",
        ),
        code('tsx', `
          // app/menu/[dishId]/page.tsx  (Server Component)
          import { createOrder } from '@/app/orders/actions';

          export default async function DishPage({ params }: { params: Promise<{ dishId: string }> }) {
            const { dishId } = await params;
            return (
              <form action={createOrder}>
                <input type="hidden" name="dishId" value={dishId} />
                <label>
                  Quantity
                  <input name="qty" type="number" min={1} max={20} defaultValue={1} required />
                </label>
                <button type="submit">Order now</button>
              </form>
            );
          }
        `, {
          notes: [
            [7, 'مفيش `onSubmit` ولا `useState` — الـ form نفسه بيبعت `FormData` للـ action.', 'No `onSubmit` or `useState` — the form itself sends `FormData` to the action.'],
            [11, 'الـ HTML validation (`required`، `min`) أول خط دفاع للـ UX، بس مش بديل للـ validation على السيرفر.', 'HTML validation (`required`, `min`) is the first UX line of defense, not a substitute for server validation.'],
          ],
        }),
        tip(
          "لو محتاج تبعت argument زيادة غير الـ form fields، استخدم `bind`: `createOrder.bind(null, restaurantId)` — الـ action هتستقبل `(restaurantId, formData)`. ده أحسن من hidden input لأن القيمة بتتعمل encrypt ومش بتظهر في الـ HTML كـ field.",
          "To pass an extra argument beyond form fields, use `bind`: `createOrder.bind(null, restaurantId)` — the action receives `(restaurantId, formData)`. Values bound this way are encoded by Next.js rather than exposed as an editable form field — but still validate them on the server.",
        ),
      ]),
      sec('validation-state', t('الـ Validation وعرض الأخطاء بـ useActionState', 'Validation and errors with useActionState'), [
        p(
          "الـ `FormData` جاي من المستخدم — يعني **untrusted**. اعمل validation بـ schema (زي Zod). وبدل ما ترمي error للأخطاء المتوقعة (إيميل غلط)، **رجّع state** فيه الأخطاء، واعرضها بـ `useActionState` من React 19. الـ errors اللي بتترمي بتروح لـ `error.tsx` — دي للأخطاء غير المتوقعة بس.",
          "`FormData` comes from the user — it is **untrusted**. Validate with a schema (such as Zod). For expected errors (invalid email), **return state** containing the errors instead of throwing, and display them with React 19's `useActionState`. Thrown errors go to `error.tsx` — reserve that for unexpected failures.",
        ),
        code('typescript', `
          // app/signup/actions.ts
          'use server';
          import { z } from 'zod';
          import { redirect } from 'next/navigation';
          import { db } from '@/lib/db';

          const SignupSchema = z.object({
            name: z.string().trim().min(2, 'Name is too short'),
            email: z.string().email('Invalid email'),
            phone: z.string().regex(/^01[0125]\\d{8}$/, 'Egyptian mobile number required'),
          });

          export type SignupState = {
            errors?: Partial<Record<'name' | 'email' | 'phone', string[]>>;
            message?: string;
            values?: Record<string, string>;
          };

          export async function signup(_prev: SignupState, formData: FormData): Promise<SignupState> {
            const raw = Object.fromEntries(formData) as Record<string, string>;
            const parsed = SignupSchema.safeParse(raw);
            if (!parsed.success) {
              return { errors: parsed.error.flatten().fieldErrors, values: raw };
            }
            const exists = await db.user.findUnique({ where: { email: parsed.data.email } });
            if (exists) return { errors: { email: ['Email already registered'] }, values: raw };

            await db.user.create({ data: parsed.data });
            redirect('/welcome');
          }
        `, {
          notes: [
            [9, 'regex لرقم موبايل مصري: 010/011/012/015 + 8 أرقام. لاحظ الـ `\\\\d` متكتوبة double backslash جوه الـ template.', 'Regex for an Egyptian mobile: 010/011/012/015 + 8 digits.'],
            [18, 'مع `useActionState` الـ action بتاخد الـ state القديم كأول argument.', 'With `useActionState` the action receives the previous state as its first argument.'],
            [22, 'بنرجع القيم عشان الـ form مايتمسحش لما يبقى فيه error.', 'We return the values so the form is not cleared on error.'],
          ],
        }),
        code('tsx', `
          // app/signup/signup-form.tsx
          'use client';
          import { useActionState } from 'react';
          import { useFormStatus } from 'react-dom';
          import { signup, type SignupState } from './actions';

          function SubmitButton() {
            const { pending } = useFormStatus();
            return <button disabled={pending}>{pending ? 'Creating…' : 'Create account'}</button>;
          }

          export function SignupForm() {
            const [state, formAction] = useActionState<SignupState, FormData>(signup, {});
            return (
              <form action={formAction} noValidate>
                <input name="name" defaultValue={state.values?.name} aria-invalid={!!state.errors?.name} />
                {state.errors?.name && <p role="alert">{state.errors.name[0]}</p>}
                <input name="email" type="email" defaultValue={state.values?.email} />
                {state.errors?.email && <p role="alert">{state.errors.email[0]}</p>}
                <input name="phone" defaultValue={state.values?.phone} />
                {state.errors?.phone && <p role="alert">{state.errors.phone[0]}</p>}
                <SubmitButton />
              </form>
            );
          }
        `, {
          notes: [
            [8, '`useFormStatus` لازم يتنادى في component **جوه** الـ `<form>` — مش في نفس الـ component اللي بيرسم الـ form.', '`useFormStatus` must be called in a component **inside** the `<form>` — not in the component rendering the form.'],
            [14, '`useActionState` بيرجع الـ state الحالي و action ملفوفة تحطها في الـ form (وفيه كمان `isPending` كتالت قيمة).', '`useActionState` returns the current state and a wrapped action for the form (plus `isPending` as a third value).'],
          ],
          output: `
            submit with phone "123"  -> "Egyptian mobile number required" shown, other fields kept
            submit valid data        -> redirected to /welcome
          `,
        }),
      ]),
      sec('optimistic-events', t('الـ Optimistic UI والنداء من event handlers', 'Optimistic UI and calling from event handlers'), [
        p(
          "أحيانا مش عايز form — زرار like أو toggle. نادي الـ action من event handler جوه `startTransition`. ولو عايز الـ UI يتحدث قبل رد السيرفر، استخدم `useOptimistic`: بيعرض قيمة مؤقتة، ولو الـ action فشل بيرجع للقيمة الحقيقية تلقائيا.",
          "Sometimes you do not want a form — a like button or a toggle. Call the action from an event handler inside `startTransition`. To update the UI before the server responds, use `useOptimistic`: it shows a temporary value and automatically reverts to the real value if the action fails.",
        ),
        code('tsx', `
          'use client';
          import { useOptimistic, startTransition } from 'react';
          import { toggleFavorite } from './actions';

          export function FavoriteButton({ dishId, isFavorite }: { dishId: string; isFavorite: boolean }) {
            const [optimistic, setOptimistic] = useOptimistic(isFavorite);

            function onClick() {
              startTransition(async () => {
                setOptimistic(!optimistic);
                await toggleFavorite(dishId);
              });
            }

            return <button onClick={onClick} aria-pressed={optimistic}>{optimistic ? '★' : '☆'}</button>;
          }
        `, {
          notes: [
            [6, 'القيمة الحقيقية `isFavorite` جاية من السيرفر؛ الـ optimistic بتعيش طول ما الـ transition شغال.', 'The real value `isFavorite` comes from the server; the optimistic value lives while the transition runs.'],
            [11, 'لما الـ action يخلص ويعمل revalidate، الـ prop الجديد بيوصل والـ optimistic state بيتشال.', 'When the action finishes and revalidates, the new prop arrives and optimistic state is dropped.'],
          ],
        }),
      ]),
      sec('security', t('الأمان: الـ Action = Public endpoint', 'Security: an action is a public endpoint'), [
        p(
          "أهم حاجة في الدرس: أي Server Action متعملها export هي **POST endpoint عام**. أي حد يقدر يناديها بـ curl بأي arguments، حتى لو الزرار مخفي في الـ UI. Next.js بيساعد (IDs مشفرة وغير قابلة للتخمين، والـ actions اللي مش مستخدمة بتتشال من الـ build، وفحص الـ `Origin` header ضد الـ CSRF) — بس الـ authorization والـ validation مسؤوليتك.",
          "The most important point in this lesson: every exported Server Action is a **public POST endpoint**. Anyone can call it with curl using any arguments, even if the button is hidden in the UI. Next.js helps (encrypted, non-guessable IDs, unused actions removed from the build, `Origin` header checks against CSRF) — but authorization and validation are your job.",
        ),
        code('typescript', `
          'use server';
          import { z } from 'zod';
          import { verifySession } from '@/lib/dal';
          import { db } from '@/lib/db';

          const Input = z.object({ orderId: z.string().uuid() });

          export async function cancelOrder(input: unknown) {
            const session = await verifySession();               // 1. authentication
            const { orderId } = Input.parse(input);               // 2. validation
            const order = await db.order.findUnique({ where: { id: orderId } });
            if (!order || order.userId !== session.userId) {      // 3. authorization (ownership)
              throw new Error('Not found');
            }
            if (order.status !== 'PENDING') return { error: 'Order already prepared' }; // 4. business rule
            await db.order.update({ where: { id: orderId }, data: { status: 'CANCELLED' } });
            return { ok: true };
          }
        `, {
          notes: [
            [8, 'النوع `unknown` بيفكرك إن الـ input مش موثوق مهما كان الـ TypeScript type في الـ client.', 'Typing the input as `unknown` reminds you it is untrusted regardless of client-side types.'],
            [12, 'من غير الشرط ده، أي مستخدم يقدر يلغي أوردر حد تاني لو عرف الـ id (IDOR).', 'Without this check any user could cancel someone else\'s order by knowing its id (IDOR).'],
          ],
        }),
        table(
          [t('الجانب', 'Aspect'), 'Server Action', 'Route Handler'],
          [t('مين بيناديه', 'Caller'), t('الأبلكيشن نفسه (forms، components)', 'Your own app (forms, components)'), t('أي client: موبايل، webhooks، طرف تالت', 'Any client: mobile, webhooks, third parties')],
          [t('الـ HTTP method', 'HTTP method'), t('POST بس', 'POST only'), t('أي method', 'Any method')],
          [t('شكل الـ URL', 'URL shape'), t('مخفي ومولد', 'Hidden and generated'), t('انت اللي بتحدده (`/api/...`)', 'You define it (`/api/...`)')],
          [t('تحديث الـ UI بعد الـ mutation', 'UI update after mutation'), t('تلقائي في نفس الـ response', 'Automatic in the same response'), t('محتاج refetch يدوي', 'Manual refetch needed')],
          [t('مناسب للـ', 'Best for'), t('mutations من الـ UI', 'UI mutations'), t('Public API، webhooks، file streaming', 'Public APIs, webhooks, file streaming')],
        ),
        warn(
          "ماتستخدمش Server Actions لـ **قراءة** الداتا في Client Components — هي POST، مابتتعملهاش cache، وبتتنفذ واحدة ورا التانية (sequential) لكل client. القراءة مكانها Server Components أو Route Handler.",
          "Do not use Server Actions for **reading** data in Client Components — they are POSTs, are not cached and run sequentially per client. Reads belong in Server Components or a Route Handler.",
        ),
        info(
          "الحد الافتراضي لحجم الـ body في Server Action هو 1MB. لرفع ملفات أكبر غير `serverActions.bodySizeLimit` في الـ config، أو الأحسن ارفع للـ storage مباشرة بـ presigned URL.",
          "The default body size limit for Server Actions is 1MB. For larger uploads change `serverActions.bodySizeLimit` in config, or better, upload directly to storage with a presigned URL.",
        ),
      ]),
      sec('mistakes', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        ul(
          ["تحط `redirect()` جوه `try/catch` — الـ catch بيبلع الـ redirect. خليه بعد الـ try.", "Placing `redirect()` inside `try/catch` — the catch swallows it. Put it after the try."],
          ["تنسى تعمل revalidate بعد الـ mutation — الداتا اتغيرت في الـ DB بس الصفحة قديمة.", "Forgetting to revalidate after a mutation — the DB changed but the page is stale."],
          ["تعتمد على إن الزرار مخفي للـ non-admins بدل ما تتحقق من الـ role جوه الـ action.", "Relying on a hidden button for non-admins instead of checking the role inside the action."],
          ["ترمي errors للـ validation فالمستخدم يشوف صفحة `error.tsx` بدل رسالة جنب الـ field.", "Throwing for validation so users see the `error.tsx` page instead of a message next to the field."],
        ),
        best(
          "نمط ثابت لكل action: authenticate → validate (schema) → authorize (ownership/role) → mutate → revalidate (`updateTag`/`revalidatePath`) → return state أو `redirect`. وحط منطق الـ DB في data access layer منفصلة عشان الـ actions تفضل رفيعة وقابلة للاختبار.",
          "A fixed recipe for every action: authenticate → validate (schema) → authorize (ownership/role) → mutate → revalidate (`updateTag`/`revalidatePath`) → return state or `redirect`. Keep DB logic in a separate data access layer so actions stay thin and testable.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('Server Action بتتنفذ إزاي من ناحية الـ HTTP؟', 'How is a Server Action executed over HTTP?'),
        options: [t('GET request للـ page', 'A GET request to the page'), t('POST request لـ endpoint بيعمله Next.js', 'A POST request to an endpoint Next.js generates'), t('WebSocket', 'A WebSocket'), t('مش بتعدي على الشبكة', 'It never crosses the network')],
        answer: 1,
        explanation: t('Next.js بيعمل endpoint وبيبعت ID الـ action في header، والـ arguments في الـ body.', 'Next.js generates an endpoint, sending the action ID in a header and arguments in the body.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه اللي بيخلي form بـ Server Action يشتغل من غير JavaScript؟', 'What lets a Server Action form work without JavaScript?'),
        options: [t('الـ `action` بيبقى URL عادي للـ POST', 'The `action` renders as a normal POST target'), t('Service worker', 'A service worker'), t('مش بيشتغل', 'It does not work'), t('`useFormStatus`', '`useFormStatus`')],
        answer: 0,
        explanation: t('الـ form بيعمل submit عادي للـ browser، و Next.js بيعرف الـ action ويرد بالصفحة المحدثة.', 'The browser submits natively and Next.js identifies the action, responding with the updated page.'),
        difficulty: 'intermediate',
      },
      {
        q: t('فين لازم يتنادى `useFormStatus`؟', 'Where must `useFormStatus` be called?'),
        options: [t('في أي مكان', 'Anywhere'), t('في component جوه الـ `<form>`', 'In a component rendered inside the `<form>`'), t('في الـ Server Action', 'In the Server Action'), t('في layout.tsx', 'In layout.tsx')],
        answer: 1,
        explanation: t('بيقرا حالة أقرب form أب، فلازم يبقى child جواه.', 'It reads the nearest parent form\'s status, so it must be a child of it.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه لازم تعمل auth check جوه كل Server Action حتى لو الصفحة محمية؟', 'Why authenticate inside every Server Action even if the page is protected?'),
        options: [t('عشان الأداء', 'Performance'), t('لأن الـ action endpoint ممكن يتنادى مباشرة من بره الصفحة', 'Because the action endpoint can be invoked directly, bypassing the page'), t('مش لازم', 'It is not needed'), t('عشان الـ cache', 'For caching')],
        answer: 1,
        explanation: t('حماية الصفحة مش بتحمي الـ endpoint نفسه.', 'Protecting the page does not protect the endpoint itself.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Form إضافة تقييم لمطعم', 'An add-review form for a restaurant'),
        difficulty: 'intermediate',
        requirements: [
          t('Server Action `addReview` بتاخد `restaurantId` بـ `bind` و rating (1-5) و comment (10-500 حرف)', 'A Server Action `addReview` receiving `restaurantId` via `bind`, rating (1-5) and comment (10-500 chars)'),
          t('Validation بـ Zod ورجوع الأخطاء لكل field بـ `useActionState`', 'Zod validation returning per-field errors through `useActionState`'),
          t('المستخدم لازم يكون مسجل، ومينفعش يقيم نفس المطعم مرتين', 'The user must be signed in and cannot review the same restaurant twice'),
          t('بعد النجاح: `updateTag` للـ reviews ورسالة نجاح ومسح الـ form', 'On success: `updateTag` for reviews, a success message and a cleared form'),
        ],
        hints: [t('امسح الـ form برجوع state من غير `values`، ومرر `key` للـ form يتغير مع كل نجاح.', 'Clear the form by returning state without `values`, and give the form a `key` that changes on each success.')],
        expected: t('تقييم ناقص يظهر الأخطاء جنب الـ fields، والتقييم الصحيح يظهر في القايمة فورا.', 'An invalid review shows field errors; a valid one appears in the list immediately.'),
        solution: {
          lang: 'tsx',
          code: `// app/r/[id]/actions.ts
'use server';
import { z } from 'zod';
import { updateTag } from 'next/cache';
import { verifySession } from '@/lib/dal';
import { db } from '@/lib/db';

const Review = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(500),
});

export type ReviewState = { errors?: Record<string, string[]>; ok?: boolean; at?: number };

export async function addReview(restaurantId: string, _prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const session = await verifySession();
  const parsed = Review.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: parsed.error.flatten().fieldErrors };

  const existing = await db.review.findFirst({ where: { restaurantId, userId: session.userId } });
  if (existing) return { errors: { comment: ['You already reviewed this restaurant'] } };

  await db.review.create({ data: { ...parsed.data, restaurantId, userId: session.userId } });
  updateTag(\`reviews:\${restaurantId}\`);
  return { ok: true, at: Date.now() };
}

// app/r/[id]/review-form.tsx
'use client';
import { useActionState } from 'react';
import { addReview, type ReviewState } from './actions';

export function ReviewForm({ restaurantId }: { restaurantId: string }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(
    addReview.bind(null, restaurantId),
    {},
  );
  return (
    <form action={action} key={state.at}>
      <select name="rating" defaultValue="5">
        {[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}
      </select>
      {state.errors?.rating && <p role="alert">{state.errors.rating[0]}</p>}
      <textarea name="comment" />
      {state.errors?.comment && <p role="alert">{state.errors.comment[0]}</p>}
      <button disabled={pending}>{pending ? 'Sending…' : 'Submit review'}</button>
      {state.ok && <p role="status">Thanks for your review!</p>}
    </form>
  );
}`,
        },
        explanation: t(
          'الـ `bind` بيثبت الـ `restaurantId` كأول argument، و `useActionState` بيضيف الـ state السابق بعده، فالترتيب `(restaurantId, prev, formData)`. الـ `key` المتغير بيعيد إنشاء الـ form فاضي بعد النجاح.',
          '`bind` fixes `restaurantId` as the first argument and `useActionState` adds the previous state after it, giving `(restaurantId, prev, formData)`. The changing `key` remounts an empty form after success.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه هي Server Actions وإزاي بتشتغل تحت الغطا؟', 'What are Server Actions and how do they work under the hood?'),
        a: t(
          'functions متعلمة بـ `\'use server\'` بتتنفذ على السيرفر. وقت الـ build، Next.js بيدي كل action ID مشفر، والـ client بياخد reference بدل الكود. لما تتنادى، الـ client بيعمل POST للصفحة الحالية بـ header فيه الـ ID والـ arguments متعملها serialize. السيرفر بينفذها، ولو فيه revalidate بيرجع RSC payload جديد مع النتيجة في نفس الـ response فالـ UI يتحدث في round trip واحد.',
          'Functions marked `\'use server\'` that run on the server. At build time Next.js assigns each action an encrypted ID and the client receives a reference instead of code. When called, the client POSTs to the current page with a header carrying the ID and serialized arguments. The server runs it, and if it revalidates, returns a fresh RSC payload alongside the result in the same response so the UI updates in a single round trip.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إمتى تفضل Route Handler عليها؟', 'When would you prefer a Route Handler?')],
      },
      {
        q: t('في code review لقيت action `deleteUser(id)` من غير أي check، والزرار ظاهر للأدمن بس. إيه رأيك؟', 'In a code review you find `deleteUser(id)` with no checks; the button is only shown to admins. Your verdict?'),
        a: t(
          'ثغرة حرجة. الـ action endpoint عام وأي مستخدم مسجل (أو حتى مش مسجل) يقدر يناديه بأي id. لازم جوه الـ action: verify session، تأكد إن الـ role admin، validate الـ id، وسجل العملية في audit log. إخفاء الزرار UX مش security.',
          'A critical vulnerability. The action endpoint is public, so any user (even unauthenticated) can invoke it with any id. Inside the action you must verify the session, check the admin role, validate the id and write an audit log entry. Hiding the button is UX, not security.',
        ),
        level: 'junior',
        kind: 'scenario',
      },
      {
        q: t('إزاي تعرض validation errors من Server Action؟', 'How do you show validation errors from a Server Action?'),
        a: t(
          'الـ action ترجع object فيه الـ errors بدل ما ترمي، والـ Client Component يستخدم `useActionState(action, initialState)` ويعرض `state.errors` جنب كل field، ويرجع القيم عشان الـ form مايتمسحش. الـ throw للأخطاء غير المتوقعة اللي تروح لـ `error.tsx`.',
          'The action returns an object with errors instead of throwing, and a Client Component uses `useActionState(action, initialState)` to render `state.errors` next to each field, returning values so the form is not cleared. Throw only for unexpected failures, which go to `error.tsx`.',
        ),
        level: 'junior',
        kind: 'coding',
      },
    ],
    related: ['nextjs-server-client-components', 'nextjs-caching-revalidation', 'nextjs-authentication', 'nextjs-route-handlers-proxy', 'security'],
    realWorld: [
      t('Forms الـ checkout والتسجيل اللي بتشتغل حتى على موبايلات ضعيفة قبل ما الـ JS يحمل.', 'Checkout and signup forms that work even on weak phones before JS loads.'),
      t('أزرار like و favorite بـ `useOptimistic` في تطبيقات التواصل.', 'Like and favorite buttons using `useOptimistic` in social apps.'),
      t('لوحات الأدمن (إضافة منتج، تعديل سعر) من غير ما تكتب REST API داخلي.', 'Admin panels (add product, edit price) without writing an internal REST API.'),
    ],
  },
];
