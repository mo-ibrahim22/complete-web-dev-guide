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
];
