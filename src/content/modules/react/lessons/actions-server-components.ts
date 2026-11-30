import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'react-actions-server-components',
  title: t('React 19: الـ Actions و `use()` وأساسيات الـ Server Components', 'React 19: Actions, `use()` and Server Components Fundamentals'),
  summary: t(
    'الـ Actions في React 19 (`<form action>`، `useActionState`، `useFormStatus`، `useOptimistic`)، الـ `use()` API، وإزاي الـ React Server Components بتشتغل: الـ `\'use client\'` boundary، قواعد الـ serialization، والـ composition بين server و client.',
    'React 19 Actions (`<form action>`, `useActionState`, `useFormStatus`, `useOptimistic`), the `use()` API, and how React Server Components work: the `\'use client\'` boundary, serialization rules and server/client composition.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['react-forms', 'react-suspense-errors'],
  objectives: [
    t('تستخدم الـ Actions مع `<form action>` و `useActionState` و `useFormStatus`', 'Use Actions with `<form action>`, `useActionState` and `useFormStatus`'),
    t('تعمل optimistic UI بـ `useOptimistic`', 'Build optimistic UI with `useOptimistic`'),
    t('تستخدم `use()` لقراءة promise أو context', 'Use `use()` to read a promise or context'),
    t('تشرح الـ Server Components والـ `\'use client\'` boundary وقواعد الـ props', 'Explain Server Components, the `\'use client\'` boundary and prop rules'),
  ],
  sections: [
    sec('actions', t('الـ Actions: async transitions', 'Actions: async transitions'), [
      p(
        "بص، قبل React 19 كل form كان محتاج نفس الـ dance: `useState` للـ pending، و `useState` للـ error، و `e.preventDefault()`، و try/catch/finally. React 19 عمل مفهوم اسمه **Action**: أي function (حتى async) بتتنادى جوه transition. React بيدير الـ pending state والـ errors والـ ordering بنفسه.",
        "Before React 19 every form needed the same dance: `useState` for pending, `useState` for the error, `e.preventDefault()`, and try/catch/finally. React 19 introduced **Actions**: any function (even async) invoked inside a transition. React manages pending state, errors and ordering itself.",
      ),
      code('tsx', `
        import { useActionState } from 'react';
        import { useFormStatus } from 'react-dom';

        type State = { error: string | null; savedName?: string };

        async function updateName(prev: State, formData: FormData): Promise<State> {
          const name = String(formData.get('name')).trim();
          if (name.length < 2) return { error: 'Name is too short' };
          const res = await fetch('/api/me', { method: 'PATCH', body: JSON.stringify({ name }) });
          if (!res.ok) return { error: 'Could not save, try again' };
          return { error: null, savedName: name };
        }

        function SubmitButton() {
          const { pending } = useFormStatus();
          return <button disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>;
        }

        export function ProfileForm() {
          const [state, formAction, isPending] = useActionState(updateName, { error: null });
          return (
            <form action={formAction}>
              <input name="name" defaultValue={state.savedName} />
              <SubmitButton />
              {state.error && <p role="alert">{state.error}</p>}
              {state.savedName && !isPending && <p>Saved ✓</p>}
            </form>
          );
        }
      `, {
        notes: [
          [6, 'الـ action بياخد الـ state اللي فات والـ FormData، وبيرجع الـ state الجديد.', 'The action receives the previous state and FormData and returns the new state.'],
          [15, '`useFormStatus` بيقرا حالة الـ `<form>` الأب — لازم يتنادى في component **جوه** الفورم.', '`useFormStatus` reads the parent `<form>` status — it must be called in a component **inside** the form.'],
          [20, 'بيرجع `[state, action, isPending]`. مفيش `useState` يدوي.', 'Returns `[state, action, isPending]`. No manual `useState`.'],
          [22, '`action={fn}` بدل `onSubmit` — React بيعمل preventDefault وبيعمل reset للفورم بعد النجاح.', '`action={fn}` instead of `onSubmit` — React prevents default and resets the form after success.'],
        ],
      }),
      info(
        "الفورم بيتعمله reset تلقائي بعد action ناجح (uncontrolled inputs). عشان كده بنرجع القيمة في الـ state ونحطها `defaultValue` لو عايزينها تفضل.",
        "The form auto-resets after a successful action (uncontrolled inputs). That is why we return the value in state and use it as `defaultValue` if it should stay.",
      ),
    ]),
    sec('optimistic', t('`useOptimistic`: UI متفائل', '`useOptimistic`: optimistic UI'), [
      code('tsx', `
        import { useOptimistic, startTransition } from 'react';

        type Message = { id: string; text: string; sending?: boolean };

        export function Chat({ messages, send }: { messages: Message[]; send: (text: string) => Promise<void> }) {
          const [optimistic, addOptimistic] = useOptimistic(
            messages,
            (current, text: string) => [...current, { id: crypto.randomUUID(), text, sending: true }],
          );

          async function action(formData: FormData) {
            const text = String(formData.get('text'));
            addOptimistic(text);
            await send(text);
          }

          return (
            <>
              <ul>
                {optimistic.map((m) => (
                  <li key={m.id} style={{ opacity: m.sending ? 0.5 : 1 }}>{m.text}</li>
                ))}
              </ul>
              <form action={action}>
                <input name="text" />
                <button>Send</button>
              </form>
            </>
          );
        }
      `, {
        notes: [
          [6, 'بياخد الـ state الحقيقي و reducer بيحسب الشكل المتفائل.', 'Takes the real state and a reducer computing the optimistic version.'],
          [13, 'الرسالة بتظهر فورا شفافة.', 'The message appears instantly, faded.'],
          [14, 'لما الـ action يخلص (نجح أو فشل)، الـ optimistic state بيترمي ويرجع لـ `messages` الحقيقية — مفيش rollback يدوي.', 'When the action finishes (success or failure), the optimistic state is discarded in favor of the real `messages` — no manual rollback.'],
        ],
      }),
      tip(
        "`addOptimistic` لازم يتنادى جوه action أو `startTransition`. لو ناديته في `onClick` عادي من غير transition، React هيحذرك والتحديث هيختفي على طول.",
        "`addOptimistic` must be called inside an action or `startTransition`. Called in a plain `onClick` without a transition, React warns and the update vanishes immediately.",
      ),
    ]),
    sec('use-api', t('الـ `use()` API', 'The `use()` API'), [
      p(
        "`use` مش hook عادي: ممكن يتنادى جوه `if` أو loop. بيقرا قيمة من **resource**: promise أو context. مع promise بيعمل suspend لحد ما يخلص (فلازم `<Suspense>` فوقه)، ولو اترفض بيرمي للـ Error Boundary.",
        "`use` is not a normal hook: it can be called inside `if` or loops. It reads a value from a **resource**: a promise or a context. With a promise it suspends until settled (so a `<Suspense>` is needed above), and a rejection throws to the Error Boundary.",
      ),
      code('tsx', `
        import { use, Suspense } from 'react';

        function Comments({ commentsPromise }: { commentsPromise: Promise<Comment[]> }) {
          const comments = use(commentsPromise);
          return <ul>{comments.map((c) => <li key={c.id}>{c.text}</li>)}</ul>;
        }

        function ThemeLabel({ show }: { show: boolean }) {
          if (!show) return null;
          const theme = use(ThemeContext);
          return <span>{theme}</span>;
        }

        // Next.js Server Component starts the fetch, Client Component reads it
        export default async function PostPage() {
          const commentsPromise = getComments();
          return (
            <Suspense fallback={<p>Loading comments…</p>}>
              <Comments commentsPromise={commentsPromise} />
            </Suspense>
          );
        }
      `, {
        notes: [
          [4, 'بيعمل suspend لحد ما الـ promise يخلص.', 'Suspends until the promise resolves.'],
          [11, '`use(Context)` بعد early return — مستحيل مع `useContext`.', '`use(Context)` after an early return — impossible with `useContext`.'],
          [16, 'مش بنعمل `await` — بنمرر الـ promise نفسه، فالصفحة تبدأ streaming والتعليقات تيجي بعدين.', 'No `await` — we pass the promise itself, so the page starts streaming and comments arrive later.'],
        ],
      }),
      warn(
        "ماتعملش promise جديد جوه Client Component وتديه لـ `use` في نفس الـ render (`use(fetch(...))`). كل render هيعمل promise جديد → suspend تاني → loop. الـ promise لازم ييجي من برا (Server Component، loader، أو cache).",
        "Do not create a new promise inside a Client Component and pass it to `use` in the same render (`use(fetch(...))`). Every render creates a new promise → suspends again → loop. The promise must come from outside (a Server Component, a loader or a cache).",
      ),
      table(
        [t('ميزة React 19 تانية', 'Other React 19 feature'), t('بتعمل إيه', 'What it does')],
        ['`ref` as a prop', t('مابقتش محتاج `forwardRef` في function components', 'No more `forwardRef` in function components')],
        ['`<Context>` as provider', t('`<ThemeContext value=\"dark\">` بدل `.Provider`', '`<ThemeContext value=\"dark\">` instead of `.Provider`')],
        [t('Document metadata', 'Document metadata'), t('`<title>` و `<meta>` في أي component بيتنقلوا للـ `<head>`', '`<title>` and `<meta>` in any component are hoisted to `<head>`')],
        [t('Ref cleanup', 'Ref cleanup'), t('الـ ref callback ممكن يرجع cleanup function', 'A ref callback can return a cleanup function')],
      ),
    ]),
    sec('rsc', t('أساسيات الـ React Server Components', 'React Server Components fundamentals'), [
      p(
        "الـ Server Components نوع جديد من الـ components بيشتغل **على السيرفر بس** (وقت الـ build أو مع كل request). الكود بتاعه مابيروحش للمتصفح خالص — بيبعت **نتيجة** الـ render بس (RSC payload). يعني تقدر تكلم الـ DB مباشرة، وتستخدم مكتبة markdown حجمها 200 kB، والـ bundle بتاع المستخدم مايزيدش ولا byte.",
        "Server Components are a new kind of component that runs **only on the server** (at build time or per request). Their code never ships to the browser — only the render **result** is sent (the RSC payload). You can query the DB directly and use a 200 kB markdown library without adding a single byte to the user's bundle.",
      ),
      version(
        "الـ RSC جزء من React 19 كـ spec، بس محتاج framework بيعمل الـ bundling والـ routing (Next.js App Router، React Router framework mode، Waku). مش هتستخدمه في Vite SPA عادي.",
        "RSC is part of React 19 as a spec, but needs a framework handling bundling and routing (Next.js App Router, React Router framework mode, Waku). You will not use it in a plain Vite SPA.",
      ),
      diagram(`
        flowchart TB
          subgraph Server["Server - code never sent to browser"]
            P["Page - Server Component, queries DB"]
            H["Header - Server Component"]
            L["ProductList - Server Component"]
          end
          subgraph Client["Browser bundle"]
            S["SearchBox - use client"]
            A["AddToCart - use client"]
          end
          P --> H
          P --> L
          H --> S
          L --> A
      `, t('الـ `\'use client\'` بيعلم الحدود: كل اللي تحته بيتبعت للمتصفح', '`\'use client\'` marks the boundary: everything it imports ships to the browser')),
      table(
        ['', 'Server Component', 'Client Component'],
        [t('الـ default في App Router', 'Default in the App Router'), t('أيوه', 'Yes'), t('لأ — محتاج `\'use client\'`', 'No — needs `\'use client\'`')],
        ['`async/await`', t('أيوه', 'Yes'), t('لأ (استخدم `use`)', 'No (use `use`)')],
        [t('DB، secrets، file system', 'DB, secrets, file system'), t('أيوه', 'Yes'), t('لأ', 'No')],
        ['`useState`, `useEffect`, events', t('لأ', 'No'), t('أيوه', 'Yes')],
        [t('بيزود الـ JS bundle', 'Adds to the JS bundle'), t('لأ', 'No'), t('أيوه', 'Yes')],
      ),
      code('tsx', `
        // ProductPage.tsx — Server Component (no directive)
        import { db } from '@/lib/db';
        import { AddToCart } from './AddToCart';
        import { Collapsible } from './Collapsible';

        export default async function ProductPage({ id }: { id: string }) {
          const product = await db.product.findUnique({ where: { id } });
          return (
            <main>
              <h1>{product.name}</h1>
              <AddToCart productId={product.id} price={product.price} />
              <Collapsible title="Ingredients">
                <IngredientsTable items={product.ingredients} />
              </Collapsible>
            </main>
          );
        }

        // AddToCart.tsx
        'use client';
        import { useState } from 'react';
        export function AddToCart({ productId, price }: { productId: string; price: number }) {
          const [qty, setQty] = useState(1);
          return <button onClick={() => addToCart(productId, qty)}>Add {qty} — {price * qty} EGP</button>;
        }
      `, {
        notes: [
          [7, 'Query مباشرة — مفيش API endpoint في النص.', 'A direct query — no API endpoint in between.'],
          [11, 'الـ props اللي بتعدي الحدود لازم تبقى **serializable**: strings، numbers، objects عادية، Dates، promises، JSX. مش functions (إلا Server Actions) ومش class instances.', 'Props crossing the boundary must be **serializable**: strings, numbers, plain objects, Dates, promises, JSX. Not functions (except Server Actions) or class instances.'],
          ['12-14', 'الـ children pattern: Client Component بيلف Server Component. الـ `IngredientsTable` بيفضل server لأنه اتعمله render في الـ parent.', 'The children pattern: a Client Component wraps a Server Component. `IngredientsTable` stays a server component because it was rendered by the parent.'],
          [20, '`\'use client\'` في أول الملف — بيعلم الحدود.', '`\'use client\'` at the top of the file marks the boundary.'],
        ],
      }),
      mistake(
        "تحسب إن `'use client'` معناه \"بيشتغل على الـ client بس\". لأ — الـ Client Components برضه بتعمل render على السيرفر للـ HTML الأولاني (SSR) وبعدين hydrate. المعنى الحقيقي: \"الـ component ده والكود بتاعه بيتبعتوا للمتصفح\".",
        "Thinking `'use client'` means \"runs only on the client\". No — Client Components also render on the server for the initial HTML (SSR) and then hydrate. The real meaning: \"this component and its code ship to the browser\".",
      ),
      mistake(
        "تعمل `import ServerThing from './ServerThing'` جوه Client Component. أي حاجة بتتعمل import من ملف `'use client'` بتبقى client code. عشان تحط server content جوه client component، مرره كـ `children` أو prop.",
        "Importing `ServerThing` inside a Client Component. Anything imported from a `'use client'` file becomes client code. To put server content inside a client component, pass it as `children` or a prop.",
      ),
      code('tsx', `
        // actions.ts
        'use server';
        export async function addToWishlist(productId: string) {
          const user = await requireUser();
          await db.wishlist.create({ data: { userId: user.id, productId } });
        }

        // WishlistButton.tsx
        'use client';
        import { addToWishlist } from './actions';
        export function WishlistButton({ id }: { id: string }) {
          return <form action={() => addToWishlist(id)}><button>♡</button></form>;
        }
      `, {
        title: t('Server Functions بـ `\'use server\'`', 'Server Functions with `\'use server\'`'),
        notes: [
          [2, '`\'use server\'` بيعمل الـ function دي endpoint تقدر تتنادى من الـ client — الـ framework بيعمل الـ RPC.', '`\'use server\'` turns the function into an endpoint callable from the client — the framework handles the RPC.'],
          [4, 'هي public endpoint — لازم تتحقق من المستخدم جواها دايما.', 'It is a public endpoint — always verify the user inside it.'],
        ],
      }),
      best(
        "خلي الـ `'use client'` على الـ leaves (زرار، input، carousel) مش على الصفحات. وكل تفاصيل الـ framework (caching، revalidation، routing) شوفها في [[nextjs|موديول Next.js]].",
        "Keep `'use client'` on leaves (a button, an input, a carousel), not pages. For framework details (caching, revalidation, routing) see the [[nextjs|Next.js module]].",
      ),
      ul(
        ["`'use client'` = حدود الـ bundle، مش \"client-only\".", "`'use client'` = a bundle boundary, not \"client-only\"."],
        ["`'use server'` = Server Functions اللي الـ client يقدر يناديها، مش علامة للـ Server Components.", "`'use server'` = Server Functions the client can call, not a marker for Server Components."],
        ["الـ Server Components مالهاش directive — هي الـ default.", "Server Components have no directive — they are the default."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`useFormStatus` لازم يتنادى فين؟', 'Where must `useFormStatus` be called?'),
      options: [t('في الـ component اللي بيعمل render للـ `<form>`', 'In the component rendering the `<form>`'), t('في component جوه الـ `<form>`', 'In a component inside the `<form>`'), t('في أي مكان', 'Anywhere'), t('في Server Component', 'In a Server Component')],
      answer: 1,
      explanation: t('بيقرا حالة أقرب form أب، زي الـ context.', 'It reads the nearest parent form status, like context.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه اللي بيميز `use` عن الـ hooks التانية؟', 'What sets `use` apart from other hooks?'),
      options: [t('بيشتغل في class components', 'It works in class components'), t('ينفع يتنادى جوه `if` و loops', 'It can be called inside `if` and loops'), t('مش بيعمل suspend', 'It never suspends'), t('بيشتغل على السيرفر بس', 'Server-only')],
      answer: 1,
      explanation: t('هو API مش hook بالقواعد التقليدية.', 'It is an API not bound by traditional hook rules.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي prop مينفعش يتبعت من Server Component لـ Client Component؟', 'Which prop cannot be passed from a Server Component to a Client Component?'),
      options: [t('`Date`', '`Date`'), t('JSX', 'JSX'), t('arrow function عادية', 'A regular arrow function'), t('Promise', 'A Promise')],
      answer: 2,
      explanation: t('الـ functions مش serializable — إلا Server Actions.', 'Functions are not serializable — except Server Actions.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Client Component بيتعمله render فين؟', 'Where does a Client Component render?'),
      options: [t('في المتصفح بس', 'Only in the browser'), t('على السيرفر للـ HTML الأولاني (SSR) وبعدين hydrate في المتصفح', 'On the server for initial HTML (SSR), then hydrated in the browser'), t('على السيرفر بس', 'Only on the server'), t('وقت الـ build بس', 'Only at build time')],
      answer: 1,
      explanation: t('`\'use client\'` معناها إن الكود بيتبعت للمتصفح كمان.', '`\'use client\'` means the code also ships to the browser.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Newsletter form بـ React 19', 'A React 19 newsletter form'),
      difficulty: 'intermediate',
      requirements: [
        t('`useActionState` بيعمل validation للـ email ويرجع error أو success', '`useActionState` validates the email and returns an error or success'),
        t('زرار submit منفصل بيستخدم `useFormStatus`', 'A separate submit button using `useFormStatus`'),
        t('قائمة المشتركين الأخيرين بتتحدث optimistic بـ `useOptimistic`', 'A recent subscribers list updated optimistically with `useOptimistic`'),
      ],
      hints: [t('نادي `addOptimistic` جوه الـ action قبل الـ await.', 'Call `addOptimistic` inside the action before the await.')],
      expected: t('الـ email بيظهر في القائمة فورا، الزرار بيتقفل أثناء الإرسال، والـ errors بتظهر تحت الفورم.', 'The email appears in the list instantly, the button disables while sending, and errors show under the form.'),
      solution: {
        lang: 'tsx',
        code: `import { useActionState, useOptimistic } from 'react';
import { useFormStatus } from 'react-dom';

type State = { error: string | null; subscribers: string[] };

function Submit() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? 'Subscribing…' : 'Subscribe'}</button>;
}

export function Newsletter({ initial }: { initial: string[] }) {
  const [state, formAction] = useActionState(
    async (prev: State, formData: FormData): Promise<State> => {
      const email = String(formData.get('email'));
      if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(email)) return { ...prev, error: 'Invalid email' };
      addOptimistic(email);
      const res = await fetch('/api/subscribe', { method: 'POST', body: JSON.stringify({ email }) });
      if (!res.ok) return { ...prev, error: 'Subscription failed' };
      return { error: null, subscribers: [email, ...prev.subscribers] };
    },
    { error: null, subscribers: initial },
  );

  const [optimistic, addOptimistic] = useOptimistic(
    state.subscribers,
    (list, email: string) => [email + ' (sending…)', ...list],
  );

  return (
    <>
      <form action={formAction}>
        <input name="email" type="email" />
        <Submit />
        {state.error && <p role="alert">{state.error}</p>}
      </form>
      <ul>{optimistic.slice(0, 5).map((e) => <li key={e}>{e}</li>)}</ul>
    </>
  );
}`,
        },
      explanation: t(
        'الـ action بيعمل validation، يضيف نسخة متفائلة، ويستنى السيرفر. لو نجح الـ state الحقيقي بيتحدث والنسخة المتفائلة بتختفي لصالحه؛ لو فشل النسخة المتفائلة بتختفي لوحدها والـ error يظهر. الـ `Submit` منفصل عشان `useFormStatus` يقرا حالة الفورم الأب.',
        'The action validates, adds an optimistic entry and awaits the server. On success real state updates and the optimistic entry gives way to it; on failure the optimistic entry disappears by itself and the error shows. `Submit` is separate so `useFormStatus` can read the parent form status.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين Server Components و SSR؟', 'What is the difference between Server Components and SSR?'),
      a: t(
        'الـ SSR بيعمل render لنفس الـ components على السيرفر عشان يطلع HTML أولاني، وبعدين **كل** الكود بيتبعت للمتصفح ويتعمله hydrate. الـ Server Components بتشتغل على السيرفر بس وكودها **مابيتبعتش** — بتبعت RSC payload بالنتيجة، ومش بتتعملها hydration. الاتنين بيتجمعوا: Server Components للـ data والمحتوى، Client Components (اللي بتتعمل SSR + hydrate) للـ interactivity.',
        'SSR renders the same components on the server to produce initial HTML, then **all** the code ships to the browser and hydrates. Server Components run only on the server and their code is **never** shipped — they send an RSC payload of the result and are not hydrated. They combine: Server Components for data and content, Client Components (SSR-ed + hydrated) for interactivity.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إيه اللي الـ Actions في React 19 حلته؟', 'What did React 19 Actions solve?'),
      a: t(
        'شالت الـ boilerplate بتاع الـ async mutations: pending state و errors و preventDefault و reset الفورم و race conditions بين submissions متتالية. `<form action>` + `useActionState` بيدوا state و pending، `useFormStatus` بيدي الحالة لأي child من غير props، و `useOptimistic` بيدي optimistic UI بيرجع لوحده. ومع Server Functions الفورم بيشتغل حتى قبل الـ hydration (progressive enhancement).',
        'They removed async mutation boilerplate: pending state, errors, preventDefault, form reset and races between consecutive submissions. `<form action>` + `useActionState` give state and pending, `useFormStatus` gives status to any child without props, and `useOptimistic` gives self-reverting optimistic UI. With Server Functions, forms even work before hydration (progressive enhancement).',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['react-forms', 'react-suspense-errors', 'react-data-fetching', 'nextjs-server-client-components', 'nextjs-server-actions'],
  realWorld: [
    t('تطبيقات الشات بتستخدم `useOptimistic` عشان الرسالة تظهر قبل ما السيرفر يرد.', 'Chat apps use `useOptimistic` so messages appear before the server replies.'),
    t('المتاجر على Next.js بتخلي صفحات المنتجات Server Components وزرار الإضافة للسلة بس Client Component.', 'Next.js stores make product pages Server Components and only the add-to-cart button a Client Component.'),
  ],
};

export default lesson;
