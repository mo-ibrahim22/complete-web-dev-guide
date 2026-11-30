import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const group = t('الأساسيات', 'Fundamentals');

export const lessons: Lesson[] = [
  // ───────────────────────────────────────────── 1. react-intro
  {
    id: 'react-intro',
    title: t('مقدمة في React', 'Introduction to React'),
    summary: t(
      'React إيه، ليه اتعملت، وإزاي بتحوّل الـ state لـ UI عن طريق render و reconciliation و commit — ومقارنتها بـ Angular و Next.js.',
      'What React is, why it exists, and how it turns state into UI through render, reconciliation and commit — compared with Angular and Next.js.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    group,
    prerequisites: ['js-advanced', 'browser', 'typescript'],
    objectives: [
      t('تشرح يعني إيه `UI = f(state)` والفرق بين الكود الـ declarative والـ imperative', 'Explain `UI = f(state)` and the difference between declarative and imperative UI code'),
      t('تفهم مراحل render ← reconciliation ← commit من غير ما تدخل في تفاصيل الـ internals', 'Understand the render → reconciliation → commit pipeline at a high level'),
      t('تعمل مشروع React 19 + TypeScript بـ Vite وتفهم `createRoot` و `StrictMode`', 'Scaffold a React 19 + TypeScript project with Vite and understand `createRoot` and `StrictMode`'),
      t('تقارن React بـ Angular وتعرف Next.js بيضيف إيه فوق React', 'Compare React with Angular and know what Next.js adds on top of React'),
    ],
    sections: [
      sec('what-is-react', t('React إيه بالظبط؟', 'What exactly is React?'), [
        p(
          "بص، React هي **library** (مش framework كامل) لبناء الـ user interfaces. الفكرة الأساسية اللي لازم تحفظها: `UI = f(state)`. يعني الشاشة اللي المستخدم شايفها هي ناتج function بتاخد الـ state (الداتا الحالية) وترجع وصف للـ UI. إنت مش بتقول للمتصفح \"ضيف li هنا وشيل الـ class ده من هناك\"، إنت بتقول \"لو عندي 3 items في السلة، الشاشة شكلها كده\" — وReact هي اللي تحسب إيه اللي اتغير وتحدّث الـ DOM.",
          "React is a **library** (not a full framework) for building user interfaces. The core idea to remember is `UI = f(state)`: what the user sees is the output of a function that takes the current state (data) and returns a description of the UI. You do not tell the browser \"append an li here and remove that class there\"; you say \"when the cart has 3 items, the screen looks like this\" — and React computes what changed and updates the DOM.",
        ),
        p(
          "عشان تحس الفرق، افتكر الـ DOM APIs اللي اتعلمناها في [[browser]]: `createElement` و `appendChild` و `classList`. ده كود **imperative** — بتوصف الخطوات. مع كل feature جديدة، بتحتاج تفتكر كل الأماكن اللي ممكن تغيّر نفس العنصر، وده بالظبط اللي بيعمل bugs زي إن الـ counter يبان 3 والـ badge يبان 2.",
          "To feel the difference, recall the DOM APIs from [[browser]]: `createElement`, `appendChild`, `classList`. That is **imperative** code — you describe the steps. With every feature you must remember every place that can change the same element, which is exactly what produces bugs like the counter showing 3 while the badge shows 2.",
        ),
        code('typescript', `
          // Imperative: you manage every DOM mutation yourself
          const list = document.querySelector<HTMLUListElement>('#todos')!;
          const counter = document.querySelector<HTMLSpanElement>('#count')!;
          let todos: string[] = [];

          function addTodo(text: string) {
            todos.push(text);
            const li = document.createElement('li');
            li.textContent = text;
            list.appendChild(li);
            counter.textContent = String(todos.length); // forget this line = stale UI
          }
        `, {
          title: t('الطريقة الـ imperative بالـ DOM مباشرة', 'Imperative approach with the raw DOM'),
          notes: [
            [7, 'بنعدّل الداتا…', 'We update the data…'],
            ['8-10', '…وبعدين لازم نعدّل الـ DOM بإيدينا بنفس الترتيب.', '…and then must manually mutate the DOM to match.'],
            [11, 'لو نسيت تحدّث أي مكان تاني بيعرض نفس الداتا، الـ UI هيبقى مش متزامن مع الـ state.', 'Forget to update any other place showing the same data and the UI drifts out of sync with the state.'],
          ],
        }),
        code('tsx', `
          import { useState } from 'react';

          export function TodoApp() {
            const [todos, setTodos] = useState<string[]>([]);

            return (
              <>
                <button onClick={() => setTodos([...todos, 'New task'])}>Add</button>
                <span>{todos.length}</span>
                <ul>
                  {todos.map((todo, i) => <li key={i}>{todo}</li>)}
                </ul>
              </>
            );
          }
        `, {
          title: t('نفس الفكرة بشكل declarative في React', 'The same idea, declaratively, in React'),
          notes: [
            [4, 'الـ state هو مصدر الحقيقة الوحيد (single source of truth).', 'State is the single source of truth.'],
            [8, 'بنغيّر الـ state بس — مش بنلمس الـ DOM خالص.', 'We only change state — we never touch the DOM.'],
            ['9-12', 'العدّاد والليستة الاتنين بيتحسبوا من نفس الـ `todos`، فمستحيل يختلفوا.', 'The counter and the list are both derived from the same `todos`, so they can never disagree.'],
            [11, 'الـ index كـ key مقبول هنا عشان الليستة بتزيد من الآخر بس؛ هنشرح المشكلة في [[react-conditional-lists]].', 'Index as key is acceptable here because items are only appended; the pitfall is covered in [[react-conditional-lists]].'],
          ],
          output: '[Add] 2\n• New task\n• New task',
        }),
        info(
          "الـ declarative مش سحر: React برضه بتعمل `appendChild` و `textContent` في الآخر. الفرق إن **هي** اللي بتحسب أقل مجموعة تغييرات، وإنت بتركّز على \"الشكل المفروض يبقى إيه\".",
          "Declarative is not magic: React still calls `appendChild` and sets `textContent` in the end. The difference is that **React** computes the minimal set of mutations while you focus on \"what it should look like\".",
        ),
      ]),
      sec('why-react', t('ليه React؟ الـ component model والـ one-way data flow', 'Why React? Components and one-way data flow'), [
        p(
          "React اتعملت في Facebook عشان مشكلة حقيقية: صفحات كبيرة فيها داتا بتتغير كل ثانية (notifications، chat، likes) والكود الـ imperative بقى مستحيل يتصان. الحل كان فكرتين:",
          "React was created at Facebook to solve a real problem: large pages with data changing every second (notifications, chat, likes) where imperative code became unmaintainable. The solution rested on two ideas:",
        ),
        ol(
          ["**الـ Component model**: بتقسّم الشاشة لقطع صغيرة (`Navbar`، `ProductCard`، `CartBadge`) كل واحدة function فيها الـ markup والـ logic بتاعها. زي المطعم: كل محطة (الشوي، السلطات، الكاشير) مسؤولة عن حاجة واحدة.",
           "**Component model**: you split the screen into small pieces (`Navbar`, `ProductCard`, `CartBadge`), each a function holding its own markup and logic — like a restaurant kitchen where each station (grill, salads, cashier) owns one job."],
          ["**الـ One-way data flow**: الداتا بتنزل من الأب للابن عن طريق الـ props بس. الابن لو عايز يغيّر حاجة، بيندّه function الأب اداهاله. فلو فيه bug في الداتا، بتعرف تطلع لفوق وتلاقي مين صاحبها.",
           "**One-way data flow**: data flows down from parent to child through props only. A child that wants to change something calls a function the parent gave it. When data is wrong, you trace upward to find its single owner."],
        ),
        ul(
          ["**Ecosystem ضخم**: routing، data fetching، forms، UI kits — كله موجود ومجرّب.", "**Huge ecosystem**: routing, data fetching, forms, UI kits — all battle-tested."],
          ["**نفس المهارة في أماكن كتير**: الويب، الموبايل بـ React Native، والـ full-stack بـ [[nextjs]].", "**Transferable skill**: web, mobile with React Native, and full-stack with [[nextjs]]."],
          ["**مجرد JavaScript/TypeScript**: الـ components functions عادية، فكل اللي اتعلمته في [[js-advanced]] (closures، higher-order functions، immutability) بيشتغل على طول.", "**It is just JavaScript/TypeScript**: components are plain functions, so everything from [[js-advanced]] (closures, higher-order functions, immutability) applies directly."],
        ),
      ]),
      sec('how-it-works', t('React بتشتغل إزاي من جوه؟ (high level)', 'How React works under the hood (high level)'), [
        p(
          "لما الـ component بتاعك بيرجّع JSX، هو مش بيرجّع DOM nodes. بيرجّع **React elements** — objects خفيفة بتوصف الـ UI، زي `{ type: 'button', props: { children: 'Add' } }`. ساعات الناس بتسمي الشجرة دي \"virtual DOM\". الدورة كلها 3 مراحل:",
          "When your component returns JSX, it does not return DOM nodes. It returns **React elements** — lightweight objects describing the UI, such as `{ type: 'button', props: { children: 'Add' } }`. This tree is often called the \"virtual DOM\". Each update goes through three phases:",
        ),
        ol(
          ["**Trigger**: حاجة بتطلب تحديث — أول `root.render()`، أو `setState`.", "**Trigger**: something requests an update — the initial `root.render()` or a `setState` call."],
          ["**Render**: React بتنده الـ component functions اللي محتاجة تتحدّث وتجيب شجرة elements جديدة. المرحلة دي لازم تبقى **pure** — مفيش side effects.", "**Render**: React calls the affected component functions to produce a new element tree. This phase must be **pure** — no side effects."],
          ["**Reconciliation (diff)**: بتقارن الشجرة الجديدة بالقديمة. لو الـ type اتغيّر بتشيل وتبني من جديد؛ لو نفس الـ type بتحدّث الـ props بس؛ وفي الليستات بتستخدم الـ `key` عشان تعرف مين مين.", "**Reconciliation (diff)**: React compares the new tree with the previous one. A changed type means unmount and rebuild; the same type means update props only; in lists it uses `key` to match items."],
          ["**Commit**: بتطبّق أقل عدد تغييرات على الـ DOM الحقيقي، والمتصفح يعمل layout و paint زي ما شفنا في [[browser]].", "**Commit**: React applies the minimal mutations to the real DOM, then the browser lays out and paints as described in [[browser]]."],
        ),
        diagram(t(`
          flowchart LR
            A["setCount في event handler"] --> B["Trigger: جدولة render"]
            B --> C["Render: نده الـ components وإنتاج elements جديدة"]
            C --> D["Reconciliation: مقارنة الشجرة الجديدة بالقديمة"]
            D --> E["Commit: تحديث الـ DOM الحقيقي بأقل تغييرات"]
            E --> F["المتصفح يرسم الشاشة"]
            F -.->|"event جديد"| A
        `, `
          flowchart LR
            A["setCount in an event handler"] --> B["Trigger: schedule a render"]
            B --> C["Render: call components, produce new elements"]
            C --> D["Reconciliation: diff new tree vs previous tree"]
            D --> E["Commit: apply minimal changes to the real DOM"]
            E --> F["Browser paints the screen"]
            F -.->|"next event"| A
        `), t('دورة التحديث في React: state change ← render ← diff ← commit', 'React update cycle: state change → render → diff → commit')),
        code('tsx', `
          import { jsx as _jsx } from 'react/jsx-runtime';

          // <button className="primary">Add</button> compiles to:
          const element = _jsx('button', { className: 'primary', children: 'Add' });

          console.log(element.type, element.props);
        `, {
          title: t('الـ JSX بيتحوّل لـ object عادي', 'JSX becomes a plain object'),
          notes: [
            [4, 'ده اللي الـ compiler (esbuild/Babel) بيطلّعه من الـ JSX — نداء function مش HTML.', 'This is what the compiler (esbuild/Babel) emits for JSX — a function call, not HTML.'],
            [6, 'الناتج object فيه `type` و `props` — مفيش DOM node لسه.', 'The result is an object with `type` and `props` — no DOM node exists yet.'],
          ],
          output: "button { className: 'primary', children: 'Add' }",
        }),
        mistake(
          "غلط شائع إنك تفتكر إن \"render\" معناها \"React غيّرت الـ DOM\". لأ: الـ render معناه إن React ندهت الـ function بتاعتك. ممكن الـ component يعمل render ومفيش ولا تغيير يوصل للـ DOM لو الناتج زي ما هو.",
          "A common misconception is that \"render\" means \"React changed the DOM\". It does not: rendering means React called your function. A component can re-render with zero DOM mutations if its output is unchanged.",
        ),
        tip(
          "الـ \"virtual DOM\" مش هو اللي بيخلّي React سريعة في حد ذاته — الـ diff نفسه ليه تكلفة. الميزة الحقيقية إنه بيخليك تكتب كود declarative وفي نفس الوقت الأداء كويس بشكل افتراضي.",
          "The \"virtual DOM\" is not what makes React fast by itself — diffing has a cost. Its real benefit is letting you write declarative code while keeping performance good by default.",
        ),
      ]),
      sec('setup-vite', t('React 19: إنشاء مشروع بـ Vite و createRoot و StrictMode', 'React 19: Vite setup, createRoot and StrictMode'), [
        p(
          "الطريقة المنصوح بيها النهاردة لـ SPA هي Vite (الـ `create-react-app` اتعمله deprecate رسمي في 2025 — متستخدموش). لو محتاج SSR و routing جاهز، React نفسها بتنصح بـ framework زي [[nextjs]].",
          "The recommended way to start a SPA today is Vite (`create-react-app` was officially deprecated in 2025 — do not use it). If you need SSR and built-in routing, the React team recommends a framework such as [[nextjs]].",
        ),
        code('bash', `
          npm create vite@latest my-app -- --template react-ts
          cd my-app
          npm install
          npm run dev
        `, {
          notes: [
            [1, 'الـ `--` بيعدّي الـ flags لـ create-vite؛ القالب `react-ts` فيه React 19 + TypeScript.', 'The `--` forwards flags to create-vite; the `react-ts` template sets up React 19 + TypeScript.'],
            [4, 'بيشغّل dev server فيه Hot Module Replacement.', 'Starts the dev server with Hot Module Replacement.'],
          ],
          output: '  VITE v7.x  ready in 300 ms\n  ➜  Local:   http://localhost:5173/',
        }),
        code('tsx', `
          // src/main.tsx
          import { StrictMode } from 'react';
          import { createRoot } from 'react-dom/client';
          import App from './App';
          import './index.css';

          const container = document.getElementById('root')!;
          const root = createRoot(container);

          root.render(
            <StrictMode>
              <App />
            </StrictMode>,
          );
        `, {
          title: t('نقطة الدخول للتطبيق', 'Application entry point'),
          notes: [
            [3, '`react-dom/client` هو الـ renderer الخاص بالمتصفح؛ React نفسها مش عارفة حاجة عن الـ DOM.', '`react-dom/client` is the browser renderer; the `react` package itself knows nothing about the DOM.'],
            [7, 'الـ `!` (non-null assertion) عشان TypeScript فاكر إن `getElementById` ممكن يرجّع `null`.', 'The `!` non-null assertion is needed because TypeScript types `getElementById` as possibly `null`.'],
            [8, '`createRoot` بيعمل root بيدعم الـ concurrent features.', '`createRoot` creates a root with concurrent features enabled.'],
            ['10-14', 'أول render — ده الـ \"trigger\" الأول في الدورة.', 'The initial render — the first \"trigger\" in the cycle.'],
          ],
        }),
        version(
          "React 18+ استبدلت `ReactDOM.render` بـ `createRoot`. وفي React 19 الـ `ReactDOM.render` و `ReactDOM.hydrate` **اتشالوا خالص**. لو شفتهم في tutorial قديم، اعرف إنه legacy.",
          "React 18 replaced `ReactDOM.render` with `createRoot`. In React 19, `ReactDOM.render` and `ReactDOM.hydrate` were **removed entirely**. If an old tutorial uses them, treat it as legacy.",
        ),
        h('StrictMode', 'StrictMode'),
        p(
          "الـ `<StrictMode>` بيشتغل في الـ development بس، وبيعمل حاجات \"مزعجة\" عن قصد عشان يكشف الـ bugs: بينده الـ component function **مرتين**، وبيعمل mount ← unmount ← mount للـ effects. لو الـ component بتاعك pure، ده مش هيفرق. لو بيعدّل variable بره أو بيعمل subscription من غير cleanup، هتشوف المشكلة بدري. في الـ production مفيش أي تكرار.",
          "`<StrictMode>` runs in development only and deliberately does \"annoying\" things to surface bugs: it calls your component functions **twice** and runs effects mount → unmount → mount. If your component is pure, nothing changes. If it mutates outside variables or subscribes without cleanup, you find out early. Production builds do no double-invocation.",
        ),
        code('tsx', `
          let renders = 0; // module-level variable: a side effect target

          export function Impure() {
            renders++; // mutation during render — StrictMode exposes this
            console.log('render #', renders);
            return <p>Rendered {renders} times</p>;
          }
        `, {
          notes: [
            [4, 'تعديل حاجة بره الـ component أثناء الـ render بيكسر قاعدة الـ purity.', 'Mutating something outside the component during render breaks purity.'],
            [5, 'في الـ dev هتشوف السطر ده مرتين لكل render (React 19 بتعمل dim للـ log التاني في الـ console).', 'In dev you will see this logged twice per render (React 19 dims the second log in the console).'],
          ],
          output: 'render # 1\nrender # 2   (dimmed, StrictMode second call)\n→ screen shows: Rendered 2 times',
        }),
        mistake(
          "إنك تشيل `<StrictMode>` عشان \"الـ effect بيشتغل مرتين\". ده بيخبّي الـ bug مش بيحلّه. الحل الصح إنك تكتب cleanup للـ effect — هنشرحه في [[react-effects-refs]].",
          "Removing `<StrictMode>` because \"my effect runs twice\". That hides the bug instead of fixing it. The fix is a proper effect cleanup — covered in [[react-effects-refs]].",
        ),
      ]),
      sec('react-vs-angular', t('React مقابل Angular', 'React vs Angular'), [
        p(
          "لو جاي من [[angular]]، أهم فرق إن Angular **framework** بيقرر لك كل حاجة (routing، forms، HTTP، DI)، وReact **library** بتعمل حاجة واحدة — الـ UI — وإنت بتختار الباقي. ده بيدّيك مرونة بس بيحمّلك مسؤولية القرارات.",
          "If you come from [[angular]], the key difference is that Angular is a **framework** that decides everything for you (routing, forms, HTTP, DI), while React is a **library** that does one thing — UI — and you pick the rest. That buys flexibility at the cost of owning those decisions.",
        ),
        table(
          [t('الجانب', 'Aspect'), 'React 19', 'Angular 20+'],
          [t('النوع', 'Type'), t('Library للـ UI', 'UI library'), t('Framework متكامل', 'Full framework')],
          [t('الـ Templates', 'Templates'), t('JSX — JavaScript فيه markup', 'JSX — JavaScript with markup'), t('HTML templates بـ syntax خاص (`@if`، `@for`، bindings)', 'HTML templates with special syntax (`@if`, `@for`, bindings)')],
          [t('مشاركة الـ logic', 'Sharing logic'), t('Hooks و custom hooks', 'Hooks and custom hooks'), t('Services + Dependency Injection (`inject()`)', 'Services + Dependency Injection (`inject()`)')],
          [t('الـ Reactivity', 'Reactivity'), t('الـ component كله بيعمل re-render لما الـ state يتغير، وReact تعمل diff', 'The whole component re-renders on state change; React diffs the output'), t('Signals بتحدّث الأماكن اللي معتمدة عليها بس (fine-grained)', 'Signals update only dependent bindings (fine-grained)')],
          [t('الـ Async/streams', 'Async/streams'), t('مفيش حاجة built-in؛ بتختار (TanStack Query، fetch، إلخ)', 'Nothing built-in; you choose (TanStack Query, fetch, etc.)'), t('RxJS مدمجة في HttpClient والـ router', 'RxJS integrated into HttpClient and the router')],
          [t('Routing / Forms / HTTP', 'Routing / Forms / HTTP'), t('تختار: React Router، React Hook Form، fetch/axios', 'Pick your own: React Router, React Hook Form, fetch/axios'), t('Built-in: Router، Reactive Forms، HttpClient', 'Built-in: Router, Reactive Forms, HttpClient')],
          [t('منحنى التعلم', 'Learning curve'), t('بداية أسهل، بس لازم تتعلم الـ ecosystem', 'Easier start, but you must learn the ecosystem'), t('بداية أصعب (DI، decorators، RxJS) بس كل حاجة موحّدة', 'Steeper start (DI, decorators, RxJS) but everything is standardized')],
          [t('الـ Language', 'Language'), t('JS أو TS (TS اختياري بس منصوح بيه)', 'JS or TS (TS optional but recommended)'), t('TypeScript إجباري', 'TypeScript mandatory')],
        ),
        info(
          "الاتنين بيتقاربوا: Angular ضافت signals و standalone components و control flow جديد، وReact ضافت compiler بيعمل memoization أوتوماتيك. المفاهيم (components، one-way data flow، derived state) واحدة تقريباً.",
          "The two are converging: Angular added signals, standalone components and new control flow; React added a compiler that memoizes automatically. The core concepts (components, one-way data flow, derived state) are nearly the same.",
        ),
      ]),
      sec('react-and-nextjs', t('Next.js بيبني فوق React إزاي؟', 'How Next.js builds on React'), [
        p(
          "React لوحدها بتدّيك components بتشتغل في المتصفح (Client-Side Rendering). أول ما تحتاج SEO، أو أول تحميل سريع، أو routing بالملفات، أو backend جنب الـ frontend — هنا [[nextjs]] بييجي. هو framework مبني على React بيضيف:",
          "React alone gives you components rendered in the browser (Client-Side Rendering). Once you need SEO, a fast first load, file-based routing, or a backend next to your frontend, [[nextjs]] steps in. It is a React framework that adds:",
        ),
        ul(
          ["**SSR / SSG**: الـ HTML بيتولّد على السيرفر، فالمستخدم ومحركات البحث يشوفوا محتوى على طول.", "**SSR / SSG**: HTML is generated on the server, so users and search engines see content immediately."],
          ["**File-based routing**: كل folder في `app/` هو route — مش محتاج تعمل configure لـ router.", "**File-based routing**: every folder in `app/` is a route — no router configuration."],
          ["**React Server Components**: components بتشتغل على السيرفر بس، تقدر تكلّم الداتابيز مباشرة ومش بتبعت JavaScript للمتصفح.", "**React Server Components**: components that run only on the server, can query a database directly and ship no JavaScript to the browser."],
          ["**Server Actions، image/font optimization، caching** وحاجات production تانية.", "**Server Actions, image/font optimization, caching** and other production concerns."],
        ),
        diagram(`
          flowchart TB
            R["React: components, hooks, reconciliation"] --> RD["react-dom: browser renderer"]
            R --> RSC["Server Components and Actions primitives"]
            RD --> V["Vite SPA: you add router, data fetching"]
            RSC --> N["Next.js: routing, SSR, bundling, caching"]
            RD --> N
        `, t('React هي الأساس؛ Vite و Next.js طريقتين مختلفتين تبني عليها', 'React is the foundation; Vite and Next.js are two ways to build on it')),
        version(
          "الـ Server Components و Server Actions بقوا stable كجزء من React 19، بس محتاجين framework (زي Next.js) يدعمهم — مش هتلاقيهم في Vite SPA عادية.",
          "Server Components and Server Actions became stable as part of React 19, but they require a framework (such as Next.js) that supports them — they are not available in a plain Vite SPA.",
        ),
      ]),
      sec('when-to-choose', t('إمتى تختار React؟', 'When to choose React'), [
        table(
          [t('السيناريو', 'Scenario'), t('الاختيار المناسب', 'Good fit'), t('ليه', 'Why')],
          [t('Dashboard داخلي ورا login', 'Internal dashboard behind login'), 'React + Vite', t('مفيش SEO، والـ SPA بسيطة في الـ deploy (static files)', 'No SEO needed; an SPA deploys as static files')],
          [t('متجر أونلاين أو موقع محتوى', 'E-commerce or content site'), 'Next.js', t('SEO وأول تحميل سريع مهمين', 'SEO and fast first load matter')],
          [t('Enterprise كبير، فرق كتير، عايزين conventions موحدة', 'Large enterprise app, many teams, need uniform conventions'), t('Angular (أو React مع architecture صارمة)', 'Angular (or React with strict architecture)'), t('Angular بيفرض structure واحد', 'Angular enforces one structure')],
          [t('Widget صغير جوه صفحة موجودة', 'Small widget inside an existing page'), t('React (createRoot على div واحد)', 'React (createRoot on one div)'), t('React ممكن تتركّب تدريجياً على جزء من الصفحة', 'React can be adopted incrementally on part of a page')],
          [t('صفحة static من غير تفاعل', 'Static page with no interactivity'), t('HTML/CSS أو static site generator', 'Plain HTML/CSS or a static site generator'), t('React هنا overhead ملوش لازمة', 'React would be unnecessary overhead')],
        ),
        best(
          "ابدأ بالأساسيات (components، props، state) كويس جداً قبل ما تجري على Redux أو Next.js. 80% من مشاكل الـ React apps سببها فهم غلط للـ state والـ re-rendering مش نقص في المكتبات.",
          "Master the basics (components, props, state) before jumping to Redux or Next.js. Most problems in React apps come from misunderstanding state and re-rendering, not from missing libraries.",
        ),
        warn(
          "React مش بتحلّ مشاكل الـ architecture لوحدها. لأنها library، فريقين ممكن يبنوا نفس الـ app بطريقتين مختلفين تماماً. اتفقوا على conventions بدري (folder structure، state management، data fetching) — شوف [[fe-arch]].",
          "React does not solve architecture for you. Because it is a library, two teams can build the same app in completely different ways. Agree on conventions early (folder structure, state management, data fetching) — see [[fe-arch]].",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('المعادلة `UI = f(state)` معناها إيه عملياً؟', 'What does `UI = f(state)` mean in practice?'),
        options: [
          t('إنك بتعدّل الـ DOM يدوياً كل ما الـ state تتغير', 'You manually mutate the DOM whenever state changes'),
          t('إنك بتوصف الـ UI كـ function في الـ state، وReact تحدّث الـ DOM', 'You describe the UI as a function of state and React updates the DOM'),
          t('إن الـ state بيتخزّن جوه الـ DOM', 'State is stored inside the DOM'),
          t('إن React بتعيد تحميل الصفحة كلها', 'React reloads the whole page'),
        ],
        answer: 1,
        explanation: t('إنت بتكتب \"الشكل المفروض\" لكل state، وReact هي اللي تحسب التغييرات وتطبّقها.', 'You write what the UI should look like for any state; React computes and applies the changes.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي مرحلة لازم تكون pure ومفيهاش side effects؟', 'Which phase must be pure with no side effects?'),
        options: [t('الـ Commit', 'Commit'), t('الـ Render', 'Render'), t('الـ Browser paint', 'Browser paint'), t('ولا واحدة', 'None')],
        answer: 1,
        explanation: t('في الـ render React بتنده الـ functions بتاعتك وممكن تنده أكتر من مرة (StrictMode، concurrent rendering)، فلازم تبقى pure.', 'During render React calls your functions, possibly more than once (StrictMode, concurrent rendering), so they must be pure.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه الـ component بيعمل log مرتين في الـ development؟', 'Why does a component log twice in development?'),
        options: [
          t('bug في React 19', 'A bug in React 19'),
          t('`StrictMode` بينده الـ component مرتين عشان يكشف الـ impurity', '`StrictMode` double-invokes components to surface impurity'),
          t('Vite بيعمل HMR مرتين', 'Vite runs HMR twice'),
          t('الـ production build بيعمل كده كمان', 'Production builds do the same'),
        ],
        answer: 1,
        explanation: t('ده سلوك مقصود في الـ dev بس؛ في الـ production مفيش تكرار.', 'This is intentional and dev-only; production does not double-invoke.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي واحدة من دول اتشالت في React 19؟', 'Which of these was removed in React 19?'),
        options: [t('`createRoot`', '`createRoot`'), t('`ReactDOM.render`', '`ReactDOM.render`'), t('`StrictMode`', '`StrictMode`'), t('`useState`', '`useState`')],
        answer: 1,
        explanation: t('`ReactDOM.render` اتعمله deprecate في 18 واتشال في 19؛ استخدم `createRoot(...).render(...)`.', '`ReactDOM.render` was deprecated in 18 and removed in 19; use `createRoot(...).render(...)`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('أول مشروع React 19 + TypeScript', 'Your first React 19 + TypeScript project'),
        difficulty: 'beginner',
        requirements: [
          t('اعمل مشروع بـ `npm create vite@latest` بالقالب `react-ts`', 'Scaffold a project with `npm create vite@latest` using the `react-ts` template'),
          t('اعمل component اسمه `Greeting` بيعرض اسمك والساعة الحالية', 'Create a `Greeting` component that shows your name and the current time'),
          t('اعمل render له جوه `StrictMode` في `main.tsx`', 'Render it inside `StrictMode` in `main.tsx`'),
          t('حط `console.log` في الـ component ولاحظ عدد المرات في الـ dev', 'Add a `console.log` in the component and observe how many times it logs in dev'),
        ],
        hints: [t('`new Date().toLocaleTimeString()` بيرجّع الساعة كـ string', '`new Date().toLocaleTimeString()` returns the time as a string')],
        expected: t('الصفحة بتعرض التحية والساعة، والـ console فيه log مرتين (التاني باهت).', 'The page shows the greeting and time; the console shows two logs (the second dimmed).'),
        solution: {
          lang: 'tsx',
          code: `// src/Greeting.tsx
export function Greeting() {
  console.log('Greeting rendered');
  const time = new Date().toLocaleTimeString();
  return <h1>Hello, Mohamed — it is {time}</h1>;
}

// src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Greeting } from './Greeting';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Greeting />
  </StrictMode>,
);`,
        },
        explanation: t('الـ component مجرد function بترجّع JSX. الـ log المزدوج سببه StrictMode في الـ dev وده طبيعي لأن الـ component pure.', 'A component is just a function returning JSX. The double log comes from StrictMode in dev and is harmless because the component is pure.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين الـ render والـ commit في React.', 'Explain the difference between render and commit in React.'),
        a: t(
          "الـ **render** إن React تنده الـ component functions وتطلّع شجرة elements جديدة — حسابات pure بس. بعدين الـ **reconciliation** يقارنها بالقديمة. الـ **commit** إن React تطبّق الفرق على الـ DOM الحقيقي وتشغّل الـ layout effects. ممكن يحصل render من غير commit لأي تغيير لو الناتج ما اتغيرش.",
          "**Render** is React calling component functions to produce a new element tree — pure computation only. **Reconciliation** diffs it against the previous tree. **Commit** applies the differences to the real DOM and runs layout effects. A render can result in no DOM changes if the output is identical.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه لازم الـ render يبقى pure؟', 'Why must render be pure?'), t('الـ key بيأثر على الـ reconciliation إزاي؟', 'How does `key` affect reconciliation?')],
        mistakes: [t('إنك تقول إن كل render بيعدّل الـ DOM', 'Claiming every render mutates the DOM')],
      },
      {
        q: t('إمتى تختار React + Vite وإمتى Next.js؟', 'When would you choose React + Vite versus Next.js?'),
        a: t(
          "Vite SPA مناسبة لتطبيقات ورا login (dashboards، admin panels) مفيهاش احتياج SEO وعايز deploy بسيط كـ static files. Next.js مناسب لما تحتاج SSR/SSG عشان SEO أو أول تحميل سريع، أو Server Components، أو API routes جنب الـ UI.",
          "A Vite SPA suits apps behind a login (dashboards, admin panels) with no SEO needs and a simple static deploy. Next.js fits when you need SSR/SSG for SEO or fast first load, Server Components, or API routes alongside the UI.",
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('Server Components بتقلل حجم الـ bundle إزاي؟', 'How do Server Components reduce bundle size?')],
        mistakes: [t('إنك تقول إن Next.js \"أسرع دايماً\" من غير ما تذكر الـ trade-offs (سيرفر، تعقيد)', 'Saying Next.js is \"always faster\" without mentioning trade-offs (servers, complexity)')],
      },
      {
        q: t('قارن الـ reactivity model في React بـ Angular signals.', 'Compare React\'s reactivity model with Angular signals.'),
        a: t(
          "React بتعمل re-render للـ component كله (وأولاده) لما الـ state يتغير وبعدين diff. Angular signals بتتتبّع مين بيقرا كل signal وبتحدّث الـ bindings دي بس. React بتعوّض ده بالـ memoization (و React Compiler بيعملها أوتوماتيك).",
          "React re-renders the whole component (and its children) on state change, then diffs. Angular signals track which consumers read each signal and update only those bindings. React compensates with memoization (which the React Compiler can apply automatically).",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه تكلفة الـ re-render الزيادة؟', 'What is the cost of unnecessary re-renders?')],
        mistakes: [t('إنك تقول إن React بتعيد بناء الـ DOM كله في كل render', 'Saying React rebuilds the entire DOM on each render')],
      },
    ],
    related: ['react-jsx-components', 'react-state-events', 'angular', 'nextjs', 'browser'],
    realWorld: [
      t('Facebook و Instagram و WhatsApp Web مبنيين بـ React، ومواقع كتير للمتاجر والمحتوى بتستخدم Next.js فوق React عشان الـ SEO.', 'Facebook, Instagram and WhatsApp Web are built with React; many e-commerce and content sites use Next.js on top of React for SEO.'),
      t('شركات كتير بتضيف React تدريجياً لصفحة موجودة (jQuery أو server-rendered) عن طريق `createRoot` على div واحد.', 'Many companies adopt React incrementally by mounting `createRoot` on a single div inside an existing jQuery or server-rendered page.'),
      t('Dashboards داخلية (زي لوحة متابعة الطلبات في تطبيق توصيل أكل) غالباً بتبقى React + Vite SPA.', 'Internal dashboards (such as an order-tracking panel for a food-delivery app) are typically React + Vite SPAs.'),
    ],
  },

  // ───────────────────────────────────────────── 2. react-jsx-components
  {
    id: 'react-jsx-components',
    title: t('الـ JSX والـ Components والـ Props', 'JSX, Components and Props'),
    summary: t(
      'الـ JSX بيتحوّل لإيه، قواعده، إزاي تكتب components كـ functions، وتعدّي props typed بـ TypeScript وتبني UI بالـ composition.',
      'What JSX compiles to, its rules, writing components as functions, passing TypeScript-typed props, and building UIs through composition.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group,
    prerequisites: ['react-intro', 'typescript-interfaces', 'js-basics'],
    objectives: [
      t('تعرف الـ JSX بيتحوّل لـ `jsx()` calls إزاي في الـ automatic runtime', 'Know how JSX compiles to `jsx()` calls with the automatic runtime'),
      t('تطبّق قواعد الـ JSX: root واحد، fragments، `className`، camelCase، expressions جوه `{}`', 'Apply JSX rules: single root, fragments, `className`, camelCase, expressions in `{}`'),
      t('تكتب components بـ props typed بـ interfaces، مع destructuring وقيم default و `children`', 'Write components with interface-typed props, destructuring, defaults and `children`'),
      t('تفهم إن الـ props read-only وإن الـ components لازم تكون pure', 'Understand that props are read-only and components must be pure'),
      t('تبني UI بالـ composition بدل الـ inheritance', 'Build UIs with composition instead of inheritance'),
    ],
    sections: [
      sec('what-jsx-compiles-to', t('الـ JSX بيتحوّل لإيه؟', 'What JSX compiles to'), [
        p(
          "الـ JSX مش HTML ومش string. هو syntax extension للـ JavaScript، والمتصفح مش بيفهمه أصلاً. الـ compiler (esbuild في Vite، أو Babel، أو `tsc` بـ `\"jsx\": \"react-jsx\"`) بيحوّل كل tag لـ function call بيرجّع React element. ده اسمه **automatic runtime** — من أيام React 17 مش محتاج تكتب `import React` في كل ملف.",
          "JSX is neither HTML nor a string. It is a syntax extension to JavaScript that browsers cannot execute. The compiler (esbuild in Vite, Babel, or `tsc` with `\"jsx\": \"react-jsx\"`) turns every tag into a function call that returns a React element. This is the **automatic runtime** — since React 17 you no longer need `import React` in every file.",
        ),
        code('tsx', `
          function Card({ title }: { title: string }) {
            return (
              <div className="card">
                <h2>{title}</h2>
                <BuyButton size="lg">Buy</BuyButton>
              </div>
            );
          }
        `, { title: t('الكود اللي بتكتبه', 'What you write') }),
        code('javascript', `
          import { jsx as _jsx, jsxs as _jsxs } from 'react/jsx-runtime';

          function Card({ title }) {
            return _jsxs('div', {
              className: 'card',
              children: [
                _jsx('h2', { children: title }),
                _jsx(BuyButton, { size: 'lg', children: 'Buy' }),
              ],
            });
          }
        `, {
          title: t('اللي الـ compiler بيطلّعه (automatic runtime)', 'What the compiler emits (automatic runtime)'),
          notes: [
            [1, 'الـ compiler بيضيف الـ import ده لوحده.', 'The compiler injects this import automatically.'],
            [4, '`jsxs` (بـ s) بيُستخدم لما يكون فيه أكتر من child ثابت؛ `jsx` لـ child واحد.', '`jsxs` (with an s) is used for multiple static children; `jsx` for a single child.'],
            [7, 'tag بحروف صغيرة (`h2`) بيبقى string — يعني DOM element.', 'A lowercase tag (`h2`) becomes a string — a DOM element.'],
            [8, 'tag بحرف كبير (`BuyButton`) بيبقى reference للـ function نفسها — يعني component.', 'A capitalized tag (`BuyButton`) becomes a reference to the function itself — a component.'],
            [8, 'الـ children بيتحطوا كـ prop اسمه `children`.', 'Children are passed as a prop named `children`.'],
          ],
        }),
        info(
          "عشان كده الـ JSX بيتعامل كـ **expression**: تقدر تخزّنه في variable، ترجّعه من function، تحطه في array. هو في الآخر object.",
          "That is why JSX is an **expression**: you can store it in a variable, return it from a function, or put it in an array. It is ultimately an object.",
        ),
        version(
          "في React 19 الـ automatic runtime هو الأساس، والـ `React.createElement` القديم لسه موجود بس مش بتكتبه بإيدك. ولو شفت `import React from 'react'` في أول كل ملف، ده من أيام الـ classic runtime قبل React 17.",
          "In React 19 the automatic runtime is the standard; the old `React.createElement` still exists but you never write it by hand. If you see `import React from 'react'` at the top of every file, that is a leftover of the pre-React-17 classic runtime.",
        ),
      ]),
      sec('jsx-rules', t('قواعد الـ JSX', 'JSX rules'), [
        p(
          "عشان الـ JSX في الآخر function calls و objects، فيه قواعد منطقية جداً لو فهمت السبب:",
          "Since JSX ends up as function calls and objects, its rules follow logically once you know why:",
        ),
        table(
          [t('القاعدة', 'Rule'), t('مثال', 'Example'), t('السبب', 'Why')],
          [t('root واحد بس', 'A single root'), '<>...</>', t('الـ function ماينفعش ترجّع قيمتين؛ استخدم Fragment', 'A function cannot return two values; use a Fragment')],
          [t('`className` بدل `class`', '`className` instead of `class`'), '<div className="box">', t('`class` كلمة محجوزة في JS، والـ DOM property اسمها `className`', '`class` is reserved in JS; the DOM property is `className`')],
          [t('`htmlFor` بدل `for`', '`htmlFor` instead of `for`'), '<label htmlFor="email">', t('`for` كلمة محجوزة', '`for` is a reserved word')],
          [t('الـ attributes بـ camelCase', 'camelCase attributes'), 'onClick, tabIndex, maxLength', t('بتتحوّل لـ object keys', 'They become object keys')],
          [t('`style` بياخد object', '`style` takes an object'), "style={{ fontSize: 16 }}", t('مش string؛ والأرقام بتتحسب px', 'Not a string; numbers default to px')],
          [t('الـ expressions جوه `{}`', 'Expressions inside `{}`'), '{price * 2}', t('أي expression، مش statements (`if`/`for`)', 'Any expression, not statements (`if`/`for`)')],
          [t('كل tag لازم يتقفل', 'Every tag must close'), '<img />, <input />', t('الـ JSX XML-like', 'JSX is XML-like')],
          [t('`aria-*` و `data-*` زي ما هم', '`aria-*` and `data-*` stay hyphenated'), 'aria-label="Close"', t('استثناء من الـ camelCase', 'An exception to camelCase')],
        ),
        code('tsx', `
          export function OrderSummary() {
            const items = 3;
            const total = 245.5;
            const isPaid = false;

            return (
              <>
                <h2 className="title">Order #1024</h2>
                <label htmlFor="notes">Notes</label>
                <textarea id="notes" maxLength={200} />
                <p style={{ color: isPaid ? 'green' : 'crimson', fontWeight: 600 }}>
                  {items} items — {total.toFixed(2)} EGP {isPaid ? '(paid)' : '(cash on delivery)'}
                </p>
                <img src="/receipt.png" alt="Receipt preview" />
              </>
            );
          }
        `, {
          notes: [
            [7, '`<>` هو Fragment: بيجمّع العناصر من غير ما يضيف div زيادة في الـ DOM.', '`<>` is a Fragment: it groups children without adding an extra DOM node.'],
            [10, 'الأرقام بتتكتب `{200}` مش `"200"` عشان النوع يفضل number.', 'Numbers are written `{200}`, not `"200"`, so the type stays a number.'],
            [11, 'أول `{}` معناه \"expression\"، والتاني object literal — عشان كده `{{ }}`.', 'The outer `{}` means \"expression\" and the inner is an object literal — hence `{{ }}`.'],
            [12, 'ternary جوه الـ JSX مسموح لأنه expression.', 'A ternary is allowed inside JSX because it is an expression.'],
            [14, 'الـ `img` لازم يتقفل بـ `/>`.', '`img` must self-close with `/>`.'],
          ],
          output: 'Order #1024\nNotes [textarea]\n3 items — 245.50 EGP (cash on delivery)   (in crimson)\n[receipt image]',
        }),
        tip(
          "لما تحتاج تعمل Fragment ليه `key` (في list)، استخدم الشكل الطويل `<Fragment key={id}>` من `react` — الـ `<>` القصير مابياخدش attributes.",
          "When a Fragment needs a `key` (inside a list), use the long form `<Fragment key={id}>` from `react` — the short `<>` syntax accepts no attributes.",
        ),
      ]),
      sec('components', t('الـ Components مجرد functions', 'Components are just functions'), [
        p(
          "الـ component في React الحديثة هو **function بترجّع JSX** (أو `null`). اسمه لازم يبدأ بحرف كبير (PascalCase) — مش style بس: الـ compiler بيستخدم الحرف الأول عشان يفرّق بين `'div'` (string) و `Div` (variable). لو كتبت `<productCard />` هيتعامل معاه كـ HTML tag مجهول.",
          "A modern React component is a **function that returns JSX** (or `null`). Its name must start with a capital letter (PascalCase) — not just style: the compiler uses the first letter to distinguish `'div'` (a string) from `Div` (a variable). Writing `<productCard />` produces an unknown HTML tag.",
        ),
        code('tsx', `
          // ✅ declared at module top level
          function Avatar() {
            return <img className="avatar" src="/u/42.png" alt="Mona" />;
          }

          export default function Profile() {
            // ❌ never define a component inside another component
            // function Badge() { return <span>Pro</span>; }
            return (
              <section>
                <Avatar />
                <h3>Mona Adel</h3>
              </section>
            );
          }
        `, {
          notes: [
            [2, 'الـ component معرّف في الـ top level بتاع الـ module.', 'The component is declared at module top level.'],
            ['7-8', 'لو عرّفت component جوه component، كل render بيعمل function جديدة، فـ React تشوفه type مختلف وتعمل unmount/mount وتمسح الـ state بتاعه كل مرة.', 'Defining a component inside another creates a new function on every render, so React sees a different type, unmounts/remounts it and wipes its state every time.'],
            [11, 'استخدام الـ component زي HTML tag.', 'Using a component like an HTML tag.'],
          ],
        }),
        p(
          "الـ class components (`class X extends React.Component`) لسه شغالة بس هي **legacy**. الـ hooks بتشتغل في الـ function components بس، وكل الـ features الجديدة معمولة لها. هتحتاج class في حالة واحدة تقريباً: error boundaries — وده في [[react-suspense-errors]].",
          "Class components (`class X extends React.Component`) still work but are **legacy**. Hooks only work in function components and every new feature targets them. About the only remaining class use case is error boundaries — covered in [[react-suspense-errors]].",
        ),
      ]),
      sec('props-typescript', t('الـ Props مع TypeScript', 'Props with TypeScript'), [
        p(
          "الـ props هي الـ arguments بتاعة الـ component — object واحد React بتبعته كأول parameter. مع TypeScript بنعرّف شكله بـ `interface` (زي ما اتعلمنا في [[typescript-interfaces]])، وبنعمل destructuring مع default values في الـ parameter نفسه.",
          "Props are a component's arguments — a single object React passes as the first parameter. With TypeScript we describe its shape with an `interface` (as in [[typescript-interfaces]]) and destructure it with default values right in the parameter list.",
        ),
        code('tsx', `
          import type { ReactNode } from 'react';

          interface ProductCardProps {
            title: string;
            price: number;
            currency?: 'EGP' | 'USD';
            featured?: boolean;
            children?: ReactNode;
          }

          export function ProductCard({ title, price, currency = 'EGP', featured = false, children }: ProductCardProps) {
            return (
              <article className={featured ? 'card card--featured' : 'card'}>
                <h3>{title}</h3>
                <p>{price.toLocaleString('en-US')} {currency}</p>
                {children}
              </article>
            );
          }

          // usage
          <ProductCard title="Koshary Family Box" price={1250} featured>
            <button>Add to cart</button>
          </ProductCard>
        `, {
          notes: [
            [1, '`import type` بيتشال وقت الـ compile — مفيش runtime cost.', '`import type` is erased at compile time — no runtime cost.'],
            [6, 'union of literals بيمنع أي عملة غلط وقت الـ compile.', 'A literal union rejects invalid currencies at compile time.'],
            [7, 'الـ `?` معناه optional؛ لو ماتبعتش بيبقى `undefined`.', '`?` marks it optional; when omitted it is `undefined`.'],
            [8, '`ReactNode` بيقبل أي حاجة React تعرف تعرضها: JSX، string، number، `null`، arrays.', '`ReactNode` accepts anything React can render: JSX, strings, numbers, `null`, arrays.'],
            [11, 'الـ default values في الـ destructuring هي الطريقة الحديثة — `defaultProps` اتشالت للـ function components في React 19.', 'Destructuring defaults are the modern approach — `defaultProps` was removed for function components in React 19.'],
            [22, 'attribute من غير قيمة (`featured`) معناها `featured={true}`.', 'A bare attribute (`featured`) means `featured={true}`.'],
            [23, 'أي حاجة بين الـ opening والـ closing tag بتوصل كـ `children`.', 'Anything between the opening and closing tags arrives as `children`.'],
          ],
          output: '┌ card card--featured ┐\n Koshary Family Box\n 1,250 EGP\n [Add to cart]',
        }),
        version(
          "React 19 شالت `propTypes` و `defaultProps` من الـ function components. استخدم TypeScript للـ type checking والـ default parameters للقيم الافتراضية.",
          "React 19 removed `propTypes` and `defaultProps` for function components. Use TypeScript for type checking and default parameters for default values.",
        ),
        h('تمرير كل الـ props لعنصر HTML (spreading)', 'Forwarding native props (spreading)'),
        code('tsx', `
          import type { ComponentProps } from 'react';

          type ButtonProps = ComponentProps<'button'> & {
            variant?: 'primary' | 'ghost';
          };

          export function Button({ variant = 'primary', className = '', ...rest }: ButtonProps) {
            return <button className={\`btn btn-\${variant} \${className}\`} {...rest} />;
          }

          // usage: every native button prop is typed and forwarded
          <Button variant="ghost" type="submit" disabled onClick={() => console.log('saved')}>
            Save
          </Button>
        `, {
          notes: [
            [3, '`ComponentProps<\'button\'>` بيجيب كل الـ props بتاعة الـ `<button>` (onClick، disabled، type، aria-*، وفي React 19 `ref` كمان).', '`ComponentProps<\'button\'>` pulls in every `<button>` prop (onClick, disabled, type, aria-*, and in React 19 also `ref`).'],
            [7, 'الـ rest operator بيجمّع أي props تانية في `rest`.', 'The rest operator collects every remaining prop into `rest`.'],
            [8, '`{...rest}` بيفرد الـ props على الـ button. الـ `children` جوه `rest` فبيوصل لوحده.', '`{...rest}` spreads them onto the button. `children` is inside `rest`, so it is forwarded too.'],
          ],
        }),
        warn(
          "خلي بالك من ترتيب الـ spread: `{...rest}` لو جه بعد `className` هيـ override أي حاجة بنفس الاسم. وماتعملش spread لـ props مش معروفة على DOM element (زي `variant`) — React هتطلّع warning إن الـ attribute مش معروف.",
          "Watch spread order: `{...rest}` placed after `className` overrides any prop with the same name. And never spread unknown props (like `variant`) onto a DOM element — React warns about unknown attributes.",
        ),
      ]),
      sec('composition', t('الـ children والـ Composition بدل الـ Inheritance', 'Children and composition over inheritance'), [
        p(
          "في React مفيش `extends` بين الـ components. عشان تعمل reuse، بتـ **compose**: component عام بياخد `children` أو \"slots\" كـ props من نوع `ReactNode`. زي علبة الطلب في المطعم: العلبة واحدة، بس إنت بتحط جواها اللي إنت عايزه.",
          "React has no `extends` between components. To reuse, you **compose**: a generic component accepts `children` or \"slots\" as `ReactNode` props. Think of a takeaway box: the box is the same, you decide what goes inside.",
        ),
        code('tsx', `
          import type { ReactNode } from 'react';

          interface PanelProps {
            header: ReactNode;
            footer?: ReactNode;
            children: ReactNode;
          }

          function Panel({ header, footer, children }: PanelProps) {
            return (
              <section className="panel">
                <header>{header}</header>
                <div className="panel-body">{children}</div>
                {footer && <footer>{footer}</footer>}
              </section>
            );
          }

          export function CheckoutPage() {
            return (
              <Panel header={<h2>Checkout</h2>} footer={<button>Pay with Vodafone Cash</button>}>
                <p>3 items — 245 EGP</p>
              </Panel>
            );
          }
        `, {
          notes: [
            ['4-5', 'الـ slots: props من نوع `ReactNode` بتستقبل JSX كامل.', 'Slots: `ReactNode` props that receive whole JSX trees.'],
            [14, 'الـ footer اختياري؛ لو مش موجود مش هيترسم.', 'The footer is optional; if missing nothing renders.'],
            [21, 'بنبعت JSX كقيمة prop عادية — لأن JSX مجرد object.', 'We pass JSX as an ordinary prop value — JSX is just an object.'],
          ],
          output: '┌ panel ─────────────┐\n Checkout\n 3 items — 245 EGP\n [Pay with Vodafone Cash]\n└────────────────────┘',
        }),
        diagram(`
          flowchart TB
            App["App"] --> Header["Header"]
            App --> Shop["ShopPage"]
            Header --> Cart["CartBadge count=3"]
            Shop --> Filters["Filters"]
            Shop --> List["ProductList products"]
            List --> C1["ProductCard id=1"]
            List --> C2["ProductCard id=2"]
            List --> C3["ProductCard id=3"]
        `, t('شجرة components: كل سهم معناه أب بيعمل render لابن ويبعتله props', 'A component tree: each arrow is a parent rendering a child and passing props')),
        best(
          "قبل ما تعمل component فيه 10 props boolean (`showHeader`، `showIcon`، `isCompact`...)، فكّر تخليه ياخد `children` أو slots. الـ composition بتقلل الـ props وبتخلي الـ component مرن.",
          "Before building a component with ten boolean props (`showHeader`, `showIcon`, `isCompact`...), consider accepting `children` or slots instead. Composition reduces props and keeps components flexible.",
        ),
      ]),
      sec('purity-data-flow', t('الـ Props read-only والـ Purity والـ One-way data flow', 'Read-only props, purity and one-way data flow'), [
        p(
          "قاعدتين ذهبيتين: (1) **الـ props read-only** — الـ component عمره ما يعدّل الـ props بتاعته. (2) **الـ component لازم يكون pure** — نفس الـ props والـ state يدّوا نفس الـ JSX، ومفيش تعديل لأي حاجة كانت موجودة قبل الـ render. زي الكاشير: بياخد الطلب ويحسب الفاتورة، بس مش من حقه يغيّر الطلب نفسه.",
          "Two golden rules: (1) **props are read-only** — a component never modifies its own props. (2) **components must be pure** — the same props and state produce the same JSX, and nothing that existed before rendering is mutated. Like a cashier: they read the order and compute the bill, but never change the order itself.",
        ),
        code('tsx', `
          interface Item { name: string; qty: number }

          function CartLine({ item }: { item: Item }) {
            // ❌ mutating a prop: affects the parent's data and breaks re-render logic
            // item.qty = item.qty + 1;

            // ✅ derive new values instead
            const label = item.qty > 1 ? \`\${item.name} ×\${item.qty}\` : item.name;
            return <li>{label}</li>;
          }
        `, {
          notes: [
            [5, 'الـ object ده نفس الـ reference اللي عند الأب — تعديله بيغيّر داتا الأب من وراه، ومش بيعمل re-render.', 'This is the same reference the parent holds — mutating it silently changes the parent\'s data and triggers no re-render.'],
            [8, 'بنحسب قيمة جديدة من الـ props من غير ما نلمسها.', 'We compute a new value from props without touching them.'],
          ],
          output: '• Molokhia ×2',
        }),
        p(
          "لو الابن محتاج يغيّر داتا، الأب هو اللي يملكها ويبعتله **callback** كـ prop. الداتا بتنزل لتحت، والـ events بتطلع لفوق — ده الـ one-way data flow. هنطبّقه عملياً بالـ state في [[react-state-events]].",
          "If a child needs to change data, the parent owns it and passes a **callback** prop. Data flows down, events flow up — that is one-way data flow. We apply it with state in [[react-state-events]].",
        ),
        diagram(`
          flowchart TB
            P["Parent owns data"] -- "props: item" --> C["Child renders it"]
            C -- "callback: onIncrease id" --> P
        `, t('الداتا بتنزل كـ props، والتغييرات بتطلع كـ callbacks', 'Data goes down as props; changes go up as callbacks')),
        info(
          "في الـ development، React بتعمل `Object.freeze` للـ props object، فلو حاولت تعمل `props.title = 'x'` في strict mode هتاخد `TypeError`. بس لو عدّلت object جوه الـ props (`props.item.qty++`) مش هيبان error — وده الأخطر.",
          "In development React freezes the props object, so `props.title = 'x'` throws a `TypeError` in strict mode. Mutating a nested object (`props.item.qty++`) shows no error, though — which makes it more dangerous.",
        ),
      ]),
      sec('key-and-ref', t('`key` و `ref`: props مش عادية', '`key` and `ref`: not ordinary props'), [
        p(
          "فيه attributes React بتستخدمها لنفسها. `key` عمره ما بيوصل للـ component: لو كتبت `<Row key={id} />` وجوه `Row` قريت `props.key` هتلاقيه `undefined`. لو محتاج الـ id ابعته في prop تاني (`id={id}`). الـ `key` بيعرّف هوية العنصر في الـ reconciliation — تفاصيله في [[react-conditional-lists]].",
          "Some attributes are reserved for React. `key` never reaches the component: with `<Row key={id} />`, reading `props.key` inside `Row` gives `undefined`. Pass the id separately (`id={id}`) if you need it. `key` identifies elements during reconciliation — detailed in [[react-conditional-lists]].",
        ),
        code('tsx', `
          import type { ComponentProps } from 'react';

          // React 19: ref is a regular prop for function components
          function TextInput({ ref, ...rest }: ComponentProps<'input'>) {
            return <input ref={ref} className="input" {...rest} />;
          }
        `, {
          notes: [
            [4, 'في React 19 الـ `ref` بقى prop عادي في الـ function components — مش محتاج `forwardRef`.', 'In React 19 `ref` is a regular prop on function components — `forwardRef` is no longer needed.'],
          ],
        }),
        version(
          "React 19: الـ `ref` بقى prop عادي للـ function components، و`forwardRef` مابقاش ضروري (وهيتعمله deprecate مستقبلاً). الـ refs نفسها ونستخدمها إمتى في [[react-effects-refs]].",
          "React 19: `ref` is a regular prop for function components and `forwardRef` is no longer needed (it will be deprecated in a future version). Refs themselves and when to use them are in [[react-effects-refs]].",
        ),
        mistake(
          "إنك تكتب `<button onClick={handleSave()}>` — ده بينده الـ function أثناء الـ render وبيبعت نتيجتها. الصح `onClick={handleSave}` أو `onClick={() => handleSave(id)}`.",
          "Writing `<button onClick={handleSave()}>` — that calls the function during render and passes its result. Use `onClick={handleSave}` or `onClick={() => handleSave(id)}`.",
        ),
        mistake(
          "إنك ترجّع عنصرين جنب بعض من غير Fragment، أو تكتب `class=` و `for=`. TypeScript و React هيشتكوا — اتعوّد على `className` و `htmlFor`.",
          "Returning two sibling elements without a Fragment, or writing `class=` and `for=`. TypeScript and React will complain — get used to `className` and `htmlFor`.",
        ),
        best(
          "ملف لكل component مهم، اسم الملف زي اسم الـ component (`ProductCard.tsx`)، والـ props interface جنبه ومسمّي `ProductCardProps`. Named exports أسهل في الـ refactoring والـ auto-import.",
          "One file per significant component, named after it (`ProductCard.tsx`), with its props interface next to it named `ProductCardProps`. Named exports make refactoring and auto-imports easier.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`<Button>Save</Button>` بيتحوّل لإيه في الـ automatic runtime؟', 'What does `<Button>Save</Button>` compile to with the automatic runtime?'),
        options: [
          t("`_jsx('Button', { children: 'Save' })`", "`_jsx('Button', { children: 'Save' })`"),
          t("`_jsx(Button, { children: 'Save' })`", "`_jsx(Button, { children: 'Save' })`"),
          t("`document.createElement('Button')`", "`document.createElement('Button')`"),
          t("`new Button('Save')`", "`new Button('Save')`"),
        ],
        answer: 1,
        explanation: t('الحرف الكبير معناه reference للـ function نفسها، والـ children بيبقوا prop.', 'A capitalized tag becomes a reference to the function itself; children become a prop.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي واحدة صح بخصوص الـ props؟', 'Which statement about props is correct?'),
        options: [
          t('الابن يقدر يعدّلها عادي', 'The child may modify them freely'),
          t('read-only؛ الابن يطلب التغيير من الأب عن طريق callback', 'They are read-only; a child requests changes via a callback from the parent'),
          t('بتتنسخ deep copy لكل ابن', 'They are deep-copied for each child'),
          t('`key` بيوصل جوه الـ props', '`key` is available inside props'),
        ],
        answer: 1,
        explanation: t('الـ props بتنزل من الأب وهي read-only؛ التغيير بيحصل عند صاحب الداتا.', 'Props come from the parent and are read-only; changes happen where the data is owned.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه ماينفعش تعرّف component جوه component تاني؟', 'Why should you not define a component inside another component?'),
        options: [
          t('عشان TypeScript مش بيسمح', 'TypeScript forbids it'),
          t('كل render بيعمل function جديدة فـ React تعمل remount وتمسح الـ state', 'Each render creates a new function, so React remounts it and loses its state'),
          t('عشان الـ bundle size', 'Because of bundle size'),
          t('مفيش مشكلة خالص', 'There is no problem'),
        ],
        answer: 1,
        explanation: t('React بتقارن الـ type بالـ reference؛ function جديدة = type جديد = unmount + mount.', 'React compares types by reference; a new function means a new type, so it unmounts and mounts again.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في React 19، إزاي تبعت `ref` لـ function component؟', 'In React 19, how do you pass a `ref` to a function component?'),
        options: [
          t('لازم `forwardRef`', '`forwardRef` is required'),
          t('كـ prop عادي اسمه `ref`', 'As a regular prop named `ref`'),
          t('ماينفعش خالص', 'It is impossible'),
          t('عن طريق `defaultProps`', 'Through `defaultProps`'),
        ],
        answer: 1,
        explanation: t('React 19 خلّت `ref` prop عادي للـ function components.', 'React 19 made `ref` a regular prop for function components.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Component لبطاقة مطعم', 'Restaurant card component'),
        difficulty: 'beginner',
        requirements: [
          t('اعمل `RestaurantCard` بـ props: `name` (string)، `rating` (number)، `deliveryMinutes` (number، default 30)، `isOpen` (boolean)', 'Create `RestaurantCard` with props: `name` (string), `rating` (number), `deliveryMinutes` (number, default 30), `isOpen` (boolean)'),
          t('اعرض الـ rating برقم عشري واحد', 'Show the rating with one decimal place'),
          t('لو مقفول اعرض \"Closed\" بـ class اسمها `badge--closed`', 'When closed show \"Closed\" with a `badge--closed` class'),
          t('خليه يقبل `children` لأي محتوى إضافي (زي عروض)', 'Accept `children` for extra content (such as offers)'),
        ],
        hints: [t('`rating.toFixed(1)`', '`rating.toFixed(1)`'), t('استخدم `ReactNode` لنوع الـ children', 'Use `ReactNode` for the children type')],
        expected: t('`<RestaurantCard name=\"Abou Tarek\" rating={4.75} isOpen>` يعرض \"Abou Tarek ★ 4.8 · 30 min\".', '`<RestaurantCard name=\"Abou Tarek\" rating={4.75} isOpen>` shows \"Abou Tarek ★ 4.8 · 30 min\".'),
        solution: {
          lang: 'tsx',
          code: `import type { ReactNode } from 'react';

interface RestaurantCardProps {
  name: string;
  rating: number;
  deliveryMinutes?: number;
  isOpen: boolean;
  children?: ReactNode;
}

export function RestaurantCard({ name, rating, deliveryMinutes = 30, isOpen, children }: RestaurantCardProps) {
  return (
    <article className="restaurant">
      <h3>{name}</h3>
      <p>★ {rating.toFixed(1)} · {deliveryMinutes} min</p>
      {!isOpen && <span className="badge badge--closed">Closed</span>}
      {children}
    </article>
  );
}`,
        },
        explanation: t('الـ default في الـ destructuring، `ReactNode` للـ children، والـ conditional بـ `&&` لأن `!isOpen` boolean دايماً.', 'Defaults via destructuring, `ReactNode` for children, and `&&` rendering is safe because `!isOpen` is always a boolean.'),
      },
      {
        title: t('Layout بالـ slots', 'Slot-based layout'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل `PageLayout` بياخد `sidebar` و `toolbar` (ReactNode) و `children`', 'Create `PageLayout` taking `sidebar` and `toolbar` (ReactNode) plus `children`'),
          t('الـ toolbar اختياري', 'The toolbar is optional'),
          t('استخدمه في صفحتين مختلفتين من غير ما تعدّل `PageLayout`', 'Use it in two different pages without modifying `PageLayout`'),
        ],
        hints: [t('ده بالظبط مثال الـ Panel في الدرس', 'This mirrors the Panel example in the lesson')],
        expected: t('صفحتين بشكل واحد ومحتوى مختلف.', 'Two pages sharing a layout with different content.'),
        solution: {
          lang: 'tsx',
          code: `import type { ReactNode } from 'react';

interface PageLayoutProps {
  sidebar: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
}

export function PageLayout({ sidebar, toolbar, children }: PageLayoutProps) {
  return (
    <div className="layout">
      <aside>{sidebar}</aside>
      <main>
        {toolbar && <div className="toolbar">{toolbar}</div>}
        {children}
      </main>
    </div>
  );
}

export function OrdersPage() {
  return (
    <PageLayout sidebar={<nav>Orders · Customers</nav>} toolbar={<button>Export</button>}>
      <h1>Orders</h1>
    </PageLayout>
  );
}

export function SettingsPage() {
  return (
    <PageLayout sidebar={<nav>Profile · Billing</nav>}>
      <h1>Settings</h1>
    </PageLayout>
  );
}`,
        },
        explanation: t('الـ layout مايعرفش أي حاجة عن المحتوى؛ كل صفحة بتملأ الـ slots. ده composition مش inheritance.', 'The layout knows nothing about its content; each page fills the slots. That is composition, not inheritance.'),
      },
    ],
    interview: [
      {
        q: t('إيه هو الـ JSX وبيتحوّل لإيه؟', 'What is JSX and what does it compile to?'),
        a: t(
          "Syntax extension بيتحوّل وقت الـ build لنداءات `jsx()`/`jsxs()` من `react/jsx-runtime` بترجّع React elements (objects فيها `type` و `props`). الـ tags الصغيرة بتبقى strings (DOM)، والكبيرة references لـ components.",
          "A syntax extension compiled at build time into `jsx()`/`jsxs()` calls from `react/jsx-runtime`, which return React elements (objects with `type` and `props`). Lowercase tags become strings (DOM elements); capitalized tags become component references.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه اسم الـ component لازم يبدأ بحرف كبير؟', 'Why must component names be capitalized?'), t('إيه الفرق بين `jsx` و `jsxs`؟', 'What is the difference between `jsx` and `jsxs`?')],
        mistakes: [t('إنك تقول إن الـ JSX بيتحوّل لـ HTML string', 'Saying JSX compiles to an HTML string')],
      },
      {
        q: t('إزاي تشارك UI بين components من غير inheritance؟', 'How do you share UI between components without inheritance?'),
        a: t(
          "بالـ composition: component عام بياخد `children` أو slot props من نوع `ReactNode`، أو بتلف component جوه component. والـ logic المشترك بيتشارك بـ custom hooks ([[react-custom-hooks]]).",
          "Through composition: a generic component accepts `children` or `ReactNode` slot props, or you wrap components inside one another. Shared logic is extracted into custom hooks ([[react-custom-hooks]]).",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى تختار slots بدل boolean props؟', 'When would you choose slots over boolean props?')],
        mistakes: [t('إنك تقترح class inheritance بين الـ components', 'Suggesting class inheritance between components')],
      },
      {
        q: t('الكود ده فيه مشكلة، إيه هي؟', 'What is wrong with this code?'),
        a: t(
          "الـ `Row` معرّف جوه `Table`، فكل render بيعمل function جديدة → React تعتبره type جديد → unmount/mount لكل الصفوف وضياع أي state جواها (زي input مكتوب فيه). الحل: انقل `Row` للـ top level وابعتله اللي محتاجه كـ props.",
          "`Row` is defined inside `Table`, so every render creates a new function → React treats it as a new type → every row unmounts and remounts, losing any internal state (such as typed input). Fix: move `Row` to module top level and pass what it needs as props.",
        ),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'tsx', code: `function Table({ rows }: { rows: string[] }) {
  function Row({ text }: { text: string }) {
    return <tr><td><input defaultValue={text} /></td></tr>;
  }
  return <table><tbody>{rows.map((r) => <Row key={r} text={r} />)}</tbody></table>;
}` },
        followUps: [t('إزاي React بتقرر تعمل update ولا remount؟', 'How does React decide between update and remount?')],
        mistakes: [t('إنك تقول المشكلة في الـ key بس', 'Blaming only the key')],
      },
    ],
    related: ['react-intro', 'react-state-events', 'react-conditional-lists', 'react-effects-refs', 'typescript-interfaces'],
    realWorld: [
      t('Design systems زي MUI و shadcn/ui مبنية على components بتاخد native props بالـ spread وبتعتمد على الـ composition.', 'Design systems such as MUI and shadcn/ui are built from components that spread native props and rely on composition.'),
      t('صفحة منتج في متجر أونلاين بتتقسم لـ `Gallery` و `PriceBox` و `Reviews` — كل واحد ليه props typed.', 'An e-commerce product page splits into `Gallery`, `PriceBox` and `Reviews`, each with typed props.'),
      t('الـ layouts في Next.js App Router هي حرفياً components بتاخد `children`.', 'Next.js App Router layouts are literally components that receive `children`.'),
    ],
  },

  // ───────────────────────────────────────────── 3. react-state-events
  {
    id: 'react-state-events',
    title: t('الـ State والـ Events', 'State and Events'),
    summary: t(
      'إزاي `useState` بيخلي الـ component يفتكر داتا ويعمل re-render، ليه الـ state snapshot، الـ batching والـ updater functions، التحديث الـ immutable، الـ lifting state up، والتعامل مع الـ events بـ TypeScript.',
      'How `useState` lets a component remember data and re-render, why state is a snapshot, batching and updater functions, immutable updates, lifting state up, and typed event handling.',
    ),
    difficulty: 'beginner',
    minutes: 24,
    group,
    prerequisites: ['react-jsx-components', 'js-basics-destructuring-spread', 'browser'],
    objectives: [
      t('تفهم ليه الـ local variable العادي مش بيحدّث الـ UI وإزاي `useState` بيحل ده', 'Understand why plain local variables do not update the UI and how `useState` fixes it'),
      t('تتوقع ناتج كود فيه أكتر من `setState` بناءً على فكرة الـ snapshot والـ batching', 'Predict the result of multiple `setState` calls using the snapshot and batching model'),
      t('تحدّث objects و arrays في الـ state بشكل immutable', 'Update objects and arrays in state immutably'),
      t('تكتب event handlers typed (`MouseEvent`، `ChangeEvent`، `FormEvent`) وتفهم الـ SyntheticEvent والـ delegation', 'Write typed event handlers (`MouseEvent`, `ChangeEvent`, `FormEvent`) and understand SyntheticEvent and delegation'),
      t('تعمل lifting state up عشان اتنين components يشاركوا نفس الداتا', 'Lift state up so two components share the same data'),
    ],
    sections: [
      sec('why-state', t('ليه الـ variable العادي مش كفاية؟', 'Why plain variables do not work'), [
        p(
          "بص على الكود ده: الـ counter بيزيد في الـ console بس الشاشة مش بتتغير. ليه؟ لسببين: (1) تعديل local variable **مش بيقول لـ React** إن فيه حاجة اتغيرت، فمفيش re-render. (2) حتى لو حصل re-render لأي سبب، الـ function بتتنده من الأول فالـ `let count = 0` بيرجع صفر — الـ local variables مابتعيشش بين الـ renders.",
          "Look at this code: the counter increases in the console but the screen never changes. Why? Two reasons: (1) changing a local variable **does not tell React** anything changed, so no re-render happens. (2) Even if something else re-renders it, the function runs from the top and `let count = 0` resets — local variables do not survive between renders.",
        ),
        code('tsx', `
          export function BrokenCounter() {
            let count = 0;

            function handleClick() {
              count = count + 1;
              console.log('count is', count);
            }

            return <button onClick={handleClick}>Clicked {count} times</button>;
          }
        `, {
          notes: [
            [2, 'بيتعمل من جديد بقيمة 0 في كل render.', 'Re-created with 0 on every render.'],
            [5, 'بيتغيّر في الـ closure بس — React ماتعرفش.', 'Changes only inside the closure — React is not notified.'],
            [9, 'الـ JSX اتحسب مرة واحدة بالقيمة 0 ومش هيتحسب تاني.', 'The JSX was computed once with 0 and is never recomputed.'],
          ],
          output: 'console: count is 1, count is 2, count is 3\nscreen:  [Clicked 0 times]',
        }),
        p(
          "الـ `useState` بيحل المشكلتين: React بتخزّن القيمة **بره** الـ function (في الـ fiber بتاع الـ component)، والـ setter بيقول لـ React \"اعمل render تاني بالقيمة الجديدة\".",
          "`useState` solves both problems: React stores the value **outside** the function (in the component's fiber), and the setter tells React \"render again with the new value\".",
        ),
        code('tsx', `
          import { useState } from 'react';

          export function Counter() {
            const [count, setCount] = useState(0);

            return (
              <button onClick={() => setCount(count + 1)}>
                Clicked {count} times
              </button>
            );
          }
        `, {
          notes: [
            [4, 'array destructuring: القيمة الحالية والـ setter. TypeScript بيستنتج `number` من الـ 0.', 'Array destructuring: the current value and its setter. TypeScript infers `number` from 0.'],
            [7, 'الـ setter بيجدول re-render؛ React هتنده `Counter` تاني و `count` هيبقى 1.', 'The setter schedules a re-render; React calls `Counter` again with `count` = 1.'],
          ],
          output: '[Clicked 0 times] → click → [Clicked 1 times] → click → [Clicked 2 times]',
        }),
        info(
          "الـ hooks (أي function بتبدأ بـ `use`) ليها قاعدتين: تتنده في الـ top level بتاع الـ component بس (مش جوه `if` أو loop)، وجوه components أو custom hooks بس. السبب إن React بتربط كل hook بالترتيب بتاعه في كل render.",
          "Hooks (functions starting with `use`) have two rules: call them only at the top level of a component (never inside `if` or loops), and only from components or custom hooks. React associates each hook with its call order on every render.",
        ),
      ]),
      sec('use-state-typing', t('الـ useState مع TypeScript والـ lazy initial state', 'useState with TypeScript and lazy initial state'), [
        code('tsx', `
          import { useState } from 'react';

          interface User { id: number; name: string }

          export function Profile() {
            const [name, setName] = useState('');
            const [user, setUser] = useState<User | null>(null);
            const [tags, setTags] = useState<string[]>([]);
            const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle');

            // ...
          }
        `, {
          notes: [
            [6, 'النوع `string` اتستنتج لوحده — مش محتاج generic.', '`string` is inferred — no generic needed.'],
            [7, 'لما القيمة الأولى `null`، لازم تكتب النوع، وإلا هيبقى `null` بس للأبد.', 'When the initial value is `null` you must give the type, or it would be typed as `null` forever.'],
            [8, '`[]` من غير نوع بيبقى `never[]` — اكتب النوع دايماً للـ arrays الفاضية.', 'An untyped `[]` becomes `never[]` — always type empty arrays.'],
            [9, 'union of literals بيمنع حالات مستحيلة (زي `saving` و `error` مع بعض).', 'A literal union prevents impossible states (like `saving` and `error` simultaneously).'],
          ],
        }),
        h('الـ Lazy initial state', 'Lazy initial state'),
        p(
          "القيمة اللي بتبعتها لـ `useState` بتتستخدم في أول render بس، لكن الـ expression نفسه بيتحسب في **كل** render. لو الحساب تقيل (قراءة `localStorage`، parsing لـ JSON كبير)، ابعت **function** — React هتندهها مرة واحدة بس.",
          "The value passed to `useState` is only used on the first render, but the expression itself is evaluated on **every** render. If it is expensive (reading `localStorage`, parsing large JSON), pass a **function** — React calls it only once.",
        ),
        code('tsx', `
          import { useState } from 'react';

          interface CartItem { id: string; qty: number }

          function readCart(): CartItem[] {
            console.log('reading localStorage');
            return JSON.parse(localStorage.getItem('cart') ?? '[]');
          }

          export function Cart() {
            // ❌ useState(readCart()) → runs on every render
            const [items, setItems] = useState(readCart);
            return <p>{items.length} items</p>;
          }
        `, {
          notes: [
            [11, '`readCart()` بالأقواس بتتنفذ كل render ونتيجتها بتترمي بعد أول مرة.', '`readCart()` with parentheses runs every render and its result is discarded after the first.'],
            [12, 'بنبعت الـ function نفسها (من غير أقواس) — ده الـ initializer.', 'We pass the function itself (no parentheses) — the initializer.'],
          ],
          output: 'reading localStorage   (once, or twice in dev under StrictMode)',
        }),
      ]),
      sec('snapshot-batching', t('الـ State كـ snapshot والـ batching والـ updater functions', 'State as a snapshot, batching and updater functions'), [
        p(
          "دي أهم فكرة في الدرس: الـ `count` في كل render هو **ثابت** — snapshot. الـ `setCount` مش بيغيّر الـ variable اللي في إيدك؛ هو بيطلب render جديد يبقى فيه `count` بقيمة جديدة. وكمان React بتعمل **batching**: بتجمّع كل الـ `setState` اللي في نفس الـ event وتعمل render واحد بس في الآخر — زي الجرسون اللي بياخد طلبات الترابيزة كلها وبعدين يروح المطبخ مرة واحدة.",
          "This is the key idea of the lesson: `count` in each render is a **constant** — a snapshot. `setCount` does not change the variable you hold; it requests a new render in which `count` has the new value. React also **batches**: it collects every `setState` in the same event and performs a single render at the end — like a waiter who takes the whole table's order before walking to the kitchen once.",
        ),
        code('tsx', `
          import { useState } from 'react';

          export function Counter() {
            const [count, setCount] = useState(0);

            function addThree() {
              setCount(count + 1);
              setCount(count + 1);
              setCount(count + 1);
              console.log('inside handler:', count);
            }

            return <button onClick={addThree}>{count}</button>;
          }
        `, {
          title: t('توقع الناتج', 'Predict the output'),
          notes: [
            ['7-9', 'الـ `count` في الـ snapshot ده = 0، فالتلاتة بيقولوا \"خليها 0 + 1\".', '`count` in this snapshot is 0, so all three say \"set it to 0 + 1\".'],
            [10, 'لسه 0 — الـ variable ماتغيرش، الـ render الجديد هو اللي هيشوف 1.', 'Still 0 — the variable did not change; only the next render sees 1.'],
          ],
          output: 'console: inside handler: 0\nscreen:  1   (not 3)',
        }),
        p(
          "لو التحديث معتمد على القيمة القديمة، استخدم **updater function**: `setCount(c => c + 1)`. React بتحط الـ functions في queue وبتنفذهم بالترتيب، كل واحدة بتاخد ناتج اللي قبلها.",
          "When the next value depends on the previous one, use an **updater function**: `setCount(c => c + 1)`. React queues the functions and runs them in order, each receiving the result of the previous one.",
        ),
        code('tsx', `
          function addThree() {
            setCount((c) => c + 1); // queue: 0 → 1
            setCount((c) => c + 1); // queue: 1 → 2
            setCount((c) => c + 1); // queue: 2 → 3
          }
        `, {
          notes: [[2, 'الـ `c` هي القيمة الـ pending في الـ queue مش الـ snapshot.', '`c` is the pending queued value, not the snapshot.']],
          output: 'screen: 3',
        }),
        table(
          [t('الكود', 'Code'), t('الـ queue', 'Queue'), t('الناتج (يبدأ من 0)', 'Result (from 0)')],
          ['setCount(count + 1) ×3', t('\"استبدل بـ 1\" ×3', '\"replace with 1\" ×3'), '1'],
          ['setCount(c => c + 1) ×3', t('\"زوّد 1\" ×3', '\"add 1\" ×3'), '3'],
          ['setCount(count + 5); setCount(c => c + 1)', t('استبدل بـ 5 ثم زوّد 1', 'replace with 5, then add 1'), '6'],
          ['setCount(c => c + 1); setCount(42)', t('زوّد 1 ثم استبدل بـ 42', 'add 1, then replace with 42'), '42'],
        ),
        diagram(`
          sequenceDiagram
            actor U as User
            participant B as button
            participant R as React
            participant C as Counter function
            participant D as DOM
            U->>B: click
            B->>R: setCount c => c + 1
            B->>R: setCount c => c + 1
            Note over R: batch updates, queue = 0 -> 1 -> 2
            R->>C: call Counter with count = 2
            C-->>R: returns new JSX
            R->>R: reconcile with previous tree
            R->>D: commit text 2
        `, t('تسلسل الـ render ← state update ← re-render', 'Sequence of render → state update → re-render')),
        version(
          "من React 18، الـ automatic batching بيشتغل في كل مكان — جوه `setTimeout` و promises و native listeners كمان، مش في React event handlers بس زي زمان.",
          "Since React 18, automatic batching applies everywhere — inside `setTimeout`, promises and native listeners too, not only React event handlers as before.",
        ),
        tip(
          "اسم متغير الـ updater عادة أول حرف من اسم الـ state (`c` لـ `count`) أو `prev`. ومش لازم تستخدم updater دايماً — استخدمه لما تحدّث أكتر من مرة أو جوه callback متأخر (زي `setInterval`) ممكن يكون شايف snapshot قديم.",
          "Name the updater argument after the state (`c` for `count`) or `prev`. You do not always need an updater — use it when updating several times or inside a delayed callback (like `setInterval`) that may hold a stale snapshot.",
        ),
      ]),
      sec('immutable-updates', t('تحديث الـ objects والـ arrays بشكل immutable', 'Updating objects and arrays immutably'), [
        p(
          "React بتقارن الـ state القديم بالجديد بـ `Object.is`. لو عدّلت نفس الـ object (`user.name = 'x'`) وبعته تاني، الـ reference هو هو، فـ React ممكن تتجاهل التحديث خالص. القاعدة: **اعمل نسخة جديدة** فيها التغيير — بالـ spread و `map` و `filter` اللي اتعلمناهم في [[js-basics-destructuring-spread]].",
          "React compares old and new state with `Object.is`. If you mutate the same object (`user.name = 'x'`) and set it again, the reference is unchanged, so React may skip the update entirely. The rule: **create a new copy** containing the change — using spread, `map` and `filter` from [[js-basics-destructuring-spread]].",
        ),
        code('tsx', `
          import { useState } from 'react';

          interface Order {
            id: number;
            customer: { name: string; phone: string };
            items: { sku: string; qty: number }[];
          }

          export function useOrderEditor(initial: Order) {
            const [order, setOrder] = useState(initial);

            const rename = (name: string) =>
              setOrder((o) => ({ ...o, customer: { ...o.customer, name } }));

            const addItem = (sku: string) =>
              setOrder((o) => ({ ...o, items: [...o.items, { sku, qty: 1 }] }));

            const changeQty = (sku: string, qty: number) =>
              setOrder((o) => ({
                ...o,
                items: o.items.map((it) => (it.sku === sku ? { ...it, qty } : it)),
              }));

            const removeItem = (sku: string) =>
              setOrder((o) => ({ ...o, items: o.items.filter((it) => it.sku !== sku) }));

            return { order, rename, addItem, changeQty, removeItem };
          }
        `, {
          notes: [
            [13, 'nested object: لازم تنسخ كل level في الـ path اللي بيتغير (`order` ثم `customer`).', 'Nested object: copy every level along the changed path (`order`, then `customer`).'],
            [16, 'إضافة: array جديد بالـ spread بدل `push`.', 'Add: a new array via spread instead of `push`.'],
            [21, 'تعديل عنصر: `map` بيرجّع array جديد، والعنصر المتغير بس هو اللي بيتنسخ؛ الباقي نفس الـ reference.', 'Update one item: `map` returns a new array; only the changed item is copied, the rest keep their references.'],
            [25, 'حذف: `filter` بدل `splice`.', 'Remove: `filter` instead of `splice`.'],
          ],
        }),
        table(
          [t('العملية', 'Operation'), t('❌ بيعدّل (mutates)', '❌ Mutates'), t('✅ بيرجّع جديد', '✅ Returns new')],
          [t('إضافة', 'Add'), 'push, unshift', '[...arr, x], [x, ...arr]'],
          [t('حذف', 'Remove'), 'splice, pop, shift', 'filter, toSpliced'],
          [t('تعديل', 'Replace'), 'arr[i] = x', 'map, with(i, x)'],
          [t('ترتيب', 'Sort'), 'sort, reverse', 'toSorted, toReversed, [...arr].sort()'],
          [t('object', 'Object'), 'obj.key = v', '{ ...obj, key: v }'],
        ),
        warn(
          "`structuredClone(state)` بيعمل deep copy وده يبان حل سهل، بس ليه مشاكل: بيعمل نسخة من **كل** حاجة حتى اللي ماتغيرتش، فكل الـ children اللي معتمدين على reference ثابت (memoized) هيعملوا re-render، وتقيل على الـ state الكبير، ومابيعرفش ينسخ functions، والـ class instances بتفقد الـ prototype بتاعها. انسخ الـ path اللي بيتغير بس. لو الـ nesting عميق، فكّر في Immer أو في تسطيح الـ state.",
          "`structuredClone(state)` deep-copies everything and looks like an easy fix, but it has costs: it copies **everything**, including unchanged parts, so memoized children relying on stable references re-render; it is slow for large state; it cannot clone functions; and class instances lose their prototype. Copy only the changed path. For deep nesting consider Immer or flattening the state.",
        ),
        mistake(
          "`items.push(newItem); setItems(items);` — نفس الـ reference فـ React ممكن ماتعملش re-render، ولو عملت لأي سبب تاني هتلاقي bugs غريبة لأن الـ snapshot القديم اتغير من وراك.",
          "`items.push(newItem); setItems(items);` — the same reference, so React may not re-render; and if something else triggers a render you get strange bugs because the previous snapshot was mutated behind your back.",
        ),
      ]),
      sec('events', t('الـ Events في React', 'Handling events in React'), [
        p(
          "الـ events في React شبه الـ DOM events اللي شفناها في [[browser]] بس فيه فروق: الأسماء camelCase (`onClick`)، بتبعت **function** مش string، والـ handler بياخد **SyntheticEvent** — wrapper بيوحّد سلوك المتصفحات وفيه نفس الـ API (`target`، `preventDefault`، `stopPropagation`) والـ event الأصلي في `e.nativeEvent`.",
          "React events resemble the DOM events from [[browser]] with some differences: names are camelCase (`onClick`), you pass a **function** rather than a string, and handlers receive a **SyntheticEvent** — a cross-browser wrapper exposing the same API (`target`, `preventDefault`, `stopPropagation`) with the original event in `e.nativeEvent`.",
        ),
        code('tsx', `
          import { useState, type ChangeEvent, type FormEvent, type MouseEvent } from 'react';

          export function SearchBox({ onSearch }: { onSearch: (q: string) => void }) {
            const [query, setQuery] = useState('');

            function handleChange(e: ChangeEvent<HTMLInputElement>) {
              setQuery(e.target.value);
            }

            function handleSubmit(e: FormEvent<HTMLFormElement>) {
              e.preventDefault();
              onSearch(query.trim());
            }

            function handleClear(e: MouseEvent<HTMLButtonElement>) {
              e.stopPropagation();
              setQuery('');
            }

            return (
              <form onSubmit={handleSubmit}>
                <input value={query} onChange={handleChange} placeholder="Search meals" />
                <button type="button" onClick={handleClear}>Clear</button>
                <button type="submit">Search</button>
              </form>
            );
          }
        `, {
          notes: [
            [1, 'بنستورد أنواع الـ events من `react` (دي بتغطي على الـ DOM types بنفس الاسم في الملف ده). ممكن تكتب `React.MouseEvent<HTMLButtonElement>` بدلها.', 'Event types come from `react` (they shadow the same-named DOM types in this file). `React.MouseEvent<HTMLButtonElement>` is equivalent.'],
            [6, '`ChangeEvent<HTMLInputElement>` بيخلي `e.target.value` typed كـ string.', '`ChangeEvent<HTMLInputElement>` types `e.target.value` as a string.'],
            [11, 'بيمنع المتصفح يعمل submit و reload للصفحة.', 'Stops the browser from submitting and reloading the page.'],
            [16, 'بيمنع الـ event يطلع لـ parents في شجرة React.', 'Stops the event from bubbling to parents in the React tree.'],
            [23, '`type=\"button\"` مهم — الـ default جوه form هو `submit`.', '`type=\"button\"` matters — the default inside a form is `submit`.'],
          ],
          output: 'type "  koshary " → click Search → onSearch("koshary"), no page reload',
        }),
        h('ابعت الـ handler، ماتندهوش', 'Pass the handler, do not call it'),
        table(
          [t('الكود', 'Code'), t('بيحصل إيه', 'What happens')],
          ['onClick={handleClick}', t('✅ React هتنده الـ function وقت الـ click', '✅ React calls the function on click')],
          ['onClick={() => remove(id)}', t('✅ arrow function بتنده `remove` بالـ argument وقت الـ click', '✅ An arrow function calls `remove` with an argument on click')],
          ['onClick={handleClick()}', t('❌ بتتنده أثناء الـ render؛ ولو فيها setState = infinite loop', '❌ Runs during render; with setState inside it causes an infinite loop')],
          ['onClick={remove(id)}', t('❌ نفس المشكلة', '❌ Same problem')],
        ),
        h('الـ Event delegation في الـ root', 'Event delegation at the root'),
        p(
          "React مش بتحط listener على كل زرار. بتحط listener واحد لكل نوع event على الـ **root container** (الـ div اللي عملتله `createRoot`) وبتعمل delegation — نفس فكرة الـ `closest()` اللي عملناها يدوي. لما event يحصل، React بتمشي في شجرة الـ components وبتنده الـ handlers بالترتيب (capture ثم bubble). عشان كده `e.stopPropagation()` بيوقف الـ propagation جوه شجرة React.",
          "React does not attach a listener to every button. It attaches one listener per event type to the **root container** (the element passed to `createRoot`) and delegates — the same idea as the manual `closest()` technique. When an event fires, React walks its component tree and calls handlers in order (capture, then bubble). That is why `e.stopPropagation()` stops propagation within the React tree.",
        ),
        version(
          "من React 17، الـ delegation بقى على الـ root container مش على `document`. ده خلّى ممكن تشغّل أكتر من نسخة React في نفس الصفحة، وخلّى `stopPropagation` جوه React مايأثرش على listeners حاطّها كود تاني على `document` بنفس الشكل الغريب القديم.",
          "Since React 17, delegation is attached to the root container rather than `document`. This allows multiple React versions on one page and makes `stopPropagation` interplay with non-React `document` listeners predictable.",
        ),
        tip(
          "لو عايز تمسك الـ event في مرحلة الـ capture، استخدم `onClickCapture`. وكل الـ events بتعمل bubble في React ما عدا `onScroll`.",
          "To handle the capture phase, use `onClickCapture`. All React events bubble except `onScroll`.",
        ),
      ]),
      sec('lifting-state', t('الـ Lifting state up', 'Lifting state up'), [
        p(
          "لما اتنين components محتاجين نفس الداتا (مثلاً قائمة الأكل والسلة)، ماتخليش كل واحد عنده نسخة — هيختلفوا. ارفع الـ state لأقرب **أب مشترك**، وابعت القيمة نازلة كـ props والـ setter (أو callback) كـ prop. الأب بقى \"single source of truth\".",
          "When two components need the same data (say the menu and the cart), do not give each its own copy — they will diverge. Lift the state to their closest **common parent**, pass the value down as props and a callback down as a prop. The parent becomes the single source of truth.",
        ),
        code('tsx', `
          import { useState } from 'react';

          interface Meal { id: string; name: string; price: number }
          const MENU: Meal[] = [
            { id: 'm1', name: 'Koshary', price: 60 },
            { id: 'm2', name: 'Feteer', price: 120 },
          ];

          function MenuList({ onAdd }: { onAdd: (meal: Meal) => void }) {
            return (
              <ul>
                {MENU.map((m) => (
                  <li key={m.id}>
                    {m.name} — {m.price} EGP <button onClick={() => onAdd(m)}>Add</button>
                  </li>
                ))}
              </ul>
            );
          }

          function CartSummary({ items }: { items: Meal[] }) {
            const total = items.reduce((sum, m) => sum + m.price, 0);
            return <p>{items.length} items · {total} EGP</p>;
          }

          export function OrderPage() {
            const [cart, setCart] = useState<Meal[]>([]);
            return (
              <>
                <MenuList onAdd={(meal) => setCart((c) => [...c, meal])} />
                <CartSummary items={cart} />
              </>
            );
          }
        `, {
          notes: [
            [9, 'الـ `MenuList` معندوش state — بيبلّغ الأب بالـ event بس.', '`MenuList` holds no state — it only reports the event up.'],
            [22, 'الـ total **derived** من الـ props — مش state منفصل.', 'The total is **derived** from props — not separate state.'],
            [27, 'الـ state في أقرب أب مشترك للاتنين.', 'State lives in the closest common parent.'],
            [30, 'الـ callback بيستخدم updater عشان يبقى آمن لو اتنده كذا مرة.', 'The callback uses an updater so repeated calls are safe.'],
          ],
          output: 'click Add (Koshary), Add (Feteer) → "2 items · 180 EGP"',
        }),
        diagram(`
          flowchart TB
            O["OrderPage: cart state"] -- "onAdd callback" --> M["MenuList"]
            O -- "items = cart" --> S["CartSummary"]
            M -. "onAdd meal" .-> O
        `, t('الـ state في الأب: الداتا بتنزل والـ events بتطلع', 'State in the parent: data flows down, events flow up')),
        best(
          "خلّي الـ state **أقل ما يمكن**: لو قيمة ممكن تتحسب من state أو props موجودين (total، filtered list، `isValid`)، احسبها أثناء الـ render وماتخزّنهاش في state تاني — كده مستحيل تختلف عن المصدر.",
          "Keep state **minimal**: if a value can be computed from existing state or props (a total, a filtered list, `isValid`), compute it during render instead of storing extra state — it can then never fall out of sync.",
        ),
        info(
          "لو الأب المشترك بعيد جداً وبتعدّي الـ props في 5 levels (prop drilling)، الحل في [[react-context-reducer]] أو state management libraries في [[react-state-management]].",
          "If the common parent is far away and you pass props through five levels (prop drilling), see [[react-context-reducer]] or the libraries in [[react-state-management]].",
        ),
      ]),
      sec('state-mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تقرا الـ state بعد `setState` على طول ومستني القيمة الجديدة. الـ variable ثابت في الـ render ده؛ لو محتاج القيمة الجديدة، احسبها في variable (`const next = count + 1; setCount(next); send(next);`).",
          "Reading state right after `setState` expecting the new value. The variable is fixed for this render; if you need the new value, compute it first (`const next = count + 1; setCount(next); send(next);`).",
        ),
        mistake(
          "إنك تنسخ props في state (`useState(props.price)`) ومستني تتحدّث لما الـ prop يتغير. الـ initial value بيتقري مرة واحدة بس. استخدم الـ prop مباشرة، أو لو محتاج reset استخدم `key` ([[react-conditional-lists]]).",
          "Copying props into state (`useState(props.price)`) and expecting it to update when the prop changes. The initial value is read only once. Use the prop directly, or reset via `key` ([[react-conditional-lists]]).",
        ),
        mistake(
          "نداء `setState` أثناء الـ render مباشرة (مش جوه handler) — بيعمل infinite loop: \"Too many re-renders\".",
          "Calling `setState` directly during render (not inside a handler) — it causes an infinite loop: \"Too many re-renders\".",
        ),
        best(
          "جمّع الـ state المرتبط ببعض في object واحد أو union (`status: 'idle' | 'loading' | 'error'`) بدل كذا boolean ممكن يتناقضوا (`isLoading` و `isError` الاتنين true).",
          "Group related state into one object or a union (`status: 'idle' | 'loading' | 'error'`) instead of several booleans that can contradict each other (`isLoading` and `isError` both true).",
        ),
        best(
          "سمّي الـ handlers `handleX` جوه الـ component والـ props `onX` (`onAdd`، `onChange`) — نفس convention الـ DOM.",
          "Name handlers `handleX` inside the component and callback props `onX` (`onAdd`, `onChange`) — mirroring DOM conventions.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ `count` = 0. بعد `setCount(count + 1); setCount(count + 1);` الشاشة هتعرض إيه؟', '`count` is 0. After `setCount(count + 1); setCount(count + 1);` what is displayed?'),
        options: [t('0', '0'), t('1', '1'), t('2', '2'), t('error', 'An error')],
        answer: 1,
        explanation: t('الاتنين شايفين نفس الـ snapshot (0)، فالاتنين بيقولوا \"خليها 1\".', 'Both read the same snapshot (0), so both say \"set it to 1\".'),
        difficulty: 'beginner',
      },
      {
        q: t('`setCount(c => c + 1); setCount(10); setCount(c => c * 2);` يبدأ من 0. الناتج؟', '`setCount(c => c + 1); setCount(10); setCount(c => c * 2);` starting from 0. Result?'),
        options: [t('2', '2'), t('10', '10'), t('20', '20'), t('22', '22')],
        answer: 2,
        explanation: t('الـ queue: 0→1، ثم استبدال بـ 10، ثم 10×2 = 20.', 'Queue: 0→1, then replace with 10, then 10×2 = 20.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي طريقة صح لحذف عنصر من array في الـ state؟', 'Which is the correct way to remove an item from an array in state?'),
        options: [
          t('`items.splice(i, 1); setItems(items)`', '`items.splice(i, 1); setItems(items)`'),
          t('`setItems(items.filter(x => x.id !== id))`', '`setItems(items.filter(x => x.id !== id))`'),
          t('`delete items[i]`', '`delete items[i]`'),
          t('`items.pop()`', '`items.pop()`'),
        ],
        answer: 1,
        explanation: t('`filter` بيرجّع array جديد، فـ React تشوف reference مختلف.', '`filter` returns a new array, so React sees a different reference.'),
        difficulty: 'beginner',
      },
      {
        q: t('React بتحط الـ event listeners فين (React 17+)؟', 'Where does React attach event listeners (React 17+)?'),
        options: [
          t('على كل element', 'On every element'),
          t('على `document`', 'On `document`'),
          t('على الـ root container', 'On the root container'),
          t('على `window`', 'On `window`'),
        ],
        answer: 2,
        explanation: t('listener واحد لكل نوع event على الـ root وبعدين delegation.', 'One listener per event type on the root, then delegation.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`<button onClick={save()}>` فيه مشكلة إيه؟', 'What is wrong with `<button onClick={save()}>`?'),
        options: [
          t('مفيش مشكلة', 'Nothing'),
          t('`save` بتتنده أثناء الـ render مش وقت الـ click', '`save` runs during render rather than on click'),
          t('لازم `onclick` بحروف صغيرة', 'It must be lowercase `onclick`'),
          t('لازم string', 'It must be a string'),
        ],
        answer: 1,
        explanation: t('الأقواس بتنفّذ الـ function فوراً؛ ابعت `save` أو `() => save()`.', 'Parentheses invoke the function immediately; pass `save` or `() => save()`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('سلة طلبات بكميات', 'Order cart with quantities'),
        difficulty: 'beginner',
        requirements: [
          t('state فيه array من `{ id, name, price, qty }`', 'State holds an array of `{ id, name, price, qty }`'),
          t('زرار + و − لكل عنصر؛ لو الكمية وصلت 0 العنصر يتشال', '+ and − buttons per item; an item reaching 0 is removed'),
          t('اعرض الإجمالي كـ derived value', 'Show the total as a derived value'),
          t('كل التحديثات immutable وبـ updater functions', 'All updates must be immutable and use updater functions'),
        ],
        hints: [t('`map` للتعديل ثم `filter` للي الكمية بتاعته 0', 'Use `map` to update, then `filter` out zero quantities')],
        expected: t('الضغط على − لعنصر كميته 1 بيشيله من الليستة والإجمالي بيتحدّث.', 'Pressing − on an item with qty 1 removes it and the total updates.'),
        solution: {
          lang: 'tsx',
          code: `import { useState } from 'react';

interface Line { id: string; name: string; price: number; qty: number }

export function Cart() {
  const [lines, setLines] = useState<Line[]>([
    { id: 'a', name: 'Koshary', price: 60, qty: 1 },
    { id: 'b', name: 'Hawawshi', price: 90, qty: 2 },
  ]);

  const changeQty = (id: string, delta: number) =>
    setLines((ls) =>
      ls
        .map((l) => (l.id === id ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0),
    );

  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);

  return (
    <div>
      <ul>
        {lines.map((l) => (
          <li key={l.id}>
            {l.name} × {l.qty}
            <button onClick={() => changeQty(l.id, -1)}>−</button>
            <button onClick={() => changeQty(l.id, 1)}>+</button>
          </li>
        ))}
      </ul>
      <strong>Total: {total} EGP</strong>
    </div>
  );
}`,
        },
        explanation: t('الـ updater بيضمن إننا شغالين على أحدث قيمة، و `map` + `filter` بيرجّعوا arrays جديدة، والـ total محسوب مش مخزّن.', 'The updater guarantees we work on the latest value, `map` + `filter` return new arrays, and the total is computed rather than stored.'),
      },
      {
        title: t('ارفع الـ state', 'Lift the state up'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك `TemperatureInput` مرتين (Celsius و Fahrenheit)، كل واحد عنده state لوحده', 'You have two `TemperatureInput`s (Celsius and Fahrenheit), each with its own state'),
          t('خليهم متزامنين: الكتابة في واحد تحدّث التاني', 'Synchronize them: typing in one updates the other'),
          t('خزّن قيمة واحدة بس + الوحدة اللي اتكتب فيها آخر مرة', 'Store a single value plus the scale last edited'),
        ],
        hints: [t('الـ state: `{ value: string, scale: \'c\' | \'f\' }` في الأب', 'State: `{ value: string, scale: \'c\' | \'f\' }` in the parent')],
        expected: t('كتابة 100 في Celsius تعرض 212 في Fahrenheit.', 'Typing 100 in Celsius shows 212 in Fahrenheit.'),
        solution: {
          lang: 'tsx',
          code: `import { useState } from 'react';

type Scale = 'c' | 'f';

function TemperatureInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label>
      {label} <input value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

const toC = (f: number) => ((f - 32) * 5) / 9;
const toF = (c: number) => (c * 9) / 5 + 32;

function convert(value: string, fn: (n: number) => number) {
  const n = Number.parseFloat(value);
  return Number.isNaN(n) ? '' : String(Math.round(fn(n) * 100) / 100);
}

export function Converter() {
  const [temp, setTemp] = useState<{ value: string; scale: Scale }>({ value: '', scale: 'c' });
  const celsius = temp.scale === 'c' ? temp.value : convert(temp.value, toC);
  const fahrenheit = temp.scale === 'f' ? temp.value : convert(temp.value, toF);

  return (
    <>
      <TemperatureInput label="Celsius" value={celsius} onChange={(v) => setTemp({ value: v, scale: 'c' })} />
      <TemperatureInput label="Fahrenheit" value={fahrenheit} onChange={(v) => setTemp({ value: v, scale: 'f' })} />
    </>
  );
}`,
        },
        explanation: t('الـ inputs بقوا \"controlled\" من الأب، والقيمة التانية derived وقت الـ render — مصدر حقيقة واحد.', 'Both inputs are controlled by the parent and the other value is derived during render — a single source of truth.'),
      },
    ],
    interview: [
      {
        q: t('ليه `console.log(count)` بعد `setCount(count + 1)` بيطبع القيمة القديمة؟', 'Why does `console.log(count)` after `setCount(count + 1)` print the old value?'),
        a: t(
          "لأن الـ state snapshot: `count` ثابت جوه الـ render الحالي (closure). الـ setter بيجدول render جديد هيبقى فيه `count` جديد. ومع الـ batching، الـ render بيحصل بعد ما الـ handler يخلص.",
          "Because state is a snapshot: `count` is a constant captured by the current render's closure. The setter schedules a new render in which `count` has the new value, and with batching that render happens after the handler finishes.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى تستخدم updater function؟', 'When do you use an updater function?'), t('إيه هو الـ automatic batching؟', 'What is automatic batching?')],
        mistakes: [t('إنك تقول إن `setState` async زي promise وتقترح `await setCount(...)`', 'Calling `setState` a promise-like async function and suggesting `await setCount(...)`')],
      },
      {
        q: t('ليه لازم الـ state يتحدّث immutable؟', 'Why must state be updated immutably?'),
        a: t(
          "React بتقارن بـ `Object.is` (reference). الـ mutation بتسيب نفس الـ reference فممكن التحديث يتجاهل، وبتبوّظ الـ snapshots القديمة، وبتكسر الـ memoization (`React.memo`، الـ compiler) اللي بتعتمد إن reference جديد = داتا جديدة.",
          "React compares by `Object.is` (reference). Mutation keeps the same reference so the update may be skipped, corrupts previous snapshots, and breaks memoization (`React.memo`, the compiler) which relies on a new reference meaning new data.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى تستخدم Immer؟', 'When would you use Immer?'), t('ليه `structuredClone` مش حل مثالي؟', 'Why is `structuredClone` not ideal?')],
        mistakes: [t('إنك تقول \"عشان الأداء\" بس من غير ما تشرح الـ reference equality', 'Saying \"for performance\" without explaining reference equality')],
      },
      {
        q: t('اشرح الـ SyntheticEvent والـ event delegation في React.', 'Explain SyntheticEvent and event delegation in React.'),
        a: t(
          "الـ SyntheticEvent wrapper cross-browser حوالين الـ native event بنفس الـ interface. React بتحط listener واحد لكل نوع event على الـ root container، ولما event يحصل بتحدد الـ target وتمشي في شجرة الـ fibers وتنده الـ handlers (capture ثم bubble). ده بيقلل عدد الـ listeners وبيخلي React تتحكم في الـ priority والـ batching.",
          "SyntheticEvent is a cross-browser wrapper around the native event with the same interface. React attaches one listener per event type to the root container; when an event fires it resolves the target, walks the fiber tree and invokes handlers (capture, then bubble). This minimizes listeners and lets React control priority and batching.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه اللي اتغير في React 17؟', 'What changed in React 17?'), t('إزاي توصل للـ native event؟', 'How do you access the native event?')],
        mistakes: [t('إنك تقول إن React بتعمل `addEventListener` على كل عنصر', 'Claiming React calls `addEventListener` on every element')],
      },
    ],
    related: ['react-jsx-components', 'react-conditional-lists', 'react-forms', 'react-context-reducer', 'react-rendering', 'browser'],
    realWorld: [
      t('سلة المشتريات في تطبيق توصيل أكل: إضافة وحذف وتعديل كميات بتحديثات immutable، والإجمالي derived.', 'A food-delivery cart: adding, removing and changing quantities with immutable updates and a derived total.'),
      t('Counters و toggles و tabs و modals — كلها `useState` بسيط في الـ component.', 'Counters, toggles, tabs and modals — all simple local `useState`.'),
      t('Filters في صفحة منتجات بتترفع لأب مشترك عشان الـ sidebar والـ results grid يشوفوا نفس القيم.', 'Product filters are lifted to a common parent so the sidebar and results grid read the same values.'),
    ],
  },

  // ───────────────────────────────────────────── 4. react-conditional-lists
  {
    id: 'react-conditional-lists',
    title: t('الـ Conditional Rendering والـ Lists والـ Keys', 'Conditional Rendering, Lists and Keys'),
    summary: t(
      'إزاي تعرض حاجات بشرط، وتحوّل arrays لعناصر بـ `map`، وليه الـ `key` هو هوية العنصر في الـ reconciliation مش مجرد warning.',
      'How to render conditionally, turn arrays into elements with `map`, and why `key` is an element\'s identity during reconciliation rather than just a warning to silence.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    group,
    prerequisites: ['react-state-events'],
    objectives: [
      t('تختار بين `if` و early return و ternary و `&&` حسب الموقف وتتجنب مشكلة الـ `0`', 'Choose between `if`/early return, ternary and `&&`, and avoid the `0` pitfall'),
      t('تعرض lists بـ `map` وتشتق lists متفلترة ومترتبة من غير state زيادة', 'Render lists with `map` and derive filtered/sorted lists without extra state'),
      t('تشرح الـ `key` بيعمل إيه في الـ reconciliation وليه الـ index ك key خطر', 'Explain what `key` does during reconciliation and why index keys are dangerous'),
      t('تستخدم `key` عشان تعمل reset لـ state component عن قصد', 'Use `key` deliberately to reset a component\'s state'),
    ],
    sections: [
      sec('conditional-rendering', t('الـ Conditional Rendering: أربع طرق', 'Conditional rendering: four techniques'), [
        p(
          "بص، JSX مجرد expressions، فمفيش `v-if` ولا `@if` زي Angular. إنت بتستخدم JavaScript عادي. الاختيار بيعتمد على شكل الشرط:",
          "JSX is just expressions, so there is no `v-if` or Angular-style `@if`. You use plain JavaScript. The right tool depends on the shape of the condition:",
        ),
        code('tsx', `
          type Status = 'loading' | 'error' | 'ready';

          function OrdersPanel({ status, orders, isAdmin }: {
            status: Status; orders: string[]; isAdmin: boolean;
          }) {
            // 1) Early return for whole-component branches
            if (status === 'loading') return <Spinner />;
            if (status === 'error') return <p role="alert">Could not load orders</p>;

            return (
              <section>
                {/* 2) Ternary when you need either A or B */}
                {orders.length > 0 ? <OrderList orders={orders} /> : <EmptyState />}

                {/* 3) && when you need A or nothing */}
                {isAdmin && <button>Export CSV</button>}
              </section>
            );
          }
        `, {
          title: t('early return و ternary و &&', 'Early return, ternary and &&'),
          notes: [
            ['7-8', 'الـ early return أوضح طريقة لما الـ component كله بيتغير حسب الحالة.', 'Early return is clearest when the whole component output depends on the state.'],
            [13, 'الـ ternary لما فيه اختيارين واضحين.', 'Ternary when there are two explicit alternatives.'],
            [16, 'الـ `&&` لما يا تعرض حاجة يا متعرضش حاجة.', '`&&` when you render something or nothing.'],
          ],
        }),
        p(
          "الطريقة الرابعة: **object lookup** بدل سلسلة ternaries متداخلة. لو عندك 4 أو 5 حالات، الـ nested ternary بيبقى صعب يتقري جداً.",
          "The fourth technique is an **object lookup** instead of nested ternaries. With 4–5 states, nested ternaries become unreadable.",
        ),
        code('tsx', `
          const badge: Record<Status, ReactNode> = {
            loading: <span className="gray">Loading…</span>,
            error: <span className="red">Failed</span>,
            ready: <span className="green">Ready</span>,
          };

          function StatusBadge({ status }: { status: Status }) {
            return badge[status];
          }
        `, {
          notes: [[1, 'الـ `Record<Status, ...>` بيجبرك تغطي كل الحالات — TypeScript هيشتكي لو نسيت واحدة.', '`Record<Status, ...>` forces you to cover every state — TypeScript complains if one is missing.']],
        }),
        mistake(
          "`{items.length && <List />}` — لو الليستة فاضية، `items.length` = `0`، والـ `0` ده **بيتعرض** على الشاشة! React بتتجاهل `false` و `null` و `undefined` بس، لكن بتعرض الأرقام. اكتبها `{items.length > 0 && <List />}`.",
          "`{items.length && <List />}` — when the list is empty `items.length` is `0`, and that `0` **renders** on screen. React ignores `false`, `null` and `undefined` but renders numbers. Write `{items.length > 0 && <List />}`.",
        ),
        tip(
          "لو عايز component ميعرضش حاجة خالص، رجّع `null`. ده مختلف عن إنك تخفيه بـ CSS: مع `null` الـ component مش موجود في الشجرة والـ state بتاعه بيتمسح.",
          "To render nothing, return `null`. That differs from hiding with CSS: with `null` the subtree is not in the tree and its state is discarded.",
        ),
      ]),
      sec('rendering-lists', t('عرض الـ Lists بـ map', 'Rendering lists with map'), [
        p(
          "عشان تعرض array، بتحوّلها لـ array من JSX elements بـ `map` (اللي اتعلمناها في [[js-basics-arrays]]). React بتعرف تعرض array of elements مباشرة.",
          "To render an array, transform it into an array of JSX elements with `map` (covered in [[js-basics-arrays]]). React renders arrays of elements directly.",
        ),
        code('tsx', `
          interface Dish { id: string; name: string; price: number; vegetarian: boolean }

          function Menu({ dishes, onlyVeg, sortBy }: {
            dishes: Dish[]; onlyVeg: boolean; sortBy: 'name' | 'price';
          }) {
            const visible = dishes
              .filter((d) => !onlyVeg || d.vegetarian)
              .toSorted((a, b) =>
                sortBy === 'price' ? a.price - b.price : a.name.localeCompare(b.name));

            return (
              <ul>
                {visible.map((dish) => (
                  <li key={dish.id}>
                    {dish.name} — {dish.price} EGP
                  </li>
                ))}
              </ul>
            );
          }
        `, {
          title: t('derived list من غير state زيادة', 'A derived list without extra state'),
          notes: [
            ['6-9', 'الليستة المتفلترة **بتتحسب** في كل render — مش بنخزّنها في state. ده بيمنع إن الاتنين يبقوا مش متزامنين.', 'The filtered list is **computed** on every render — not stored in state. That prevents the two from drifting apart.'],
            [8, '`toSorted` (ES2023) بترجع array جديدة؛ `sort` بتعدّل الأصلية وده mutation للـ props.', '`toSorted` (ES2023) returns a new array; `sort` mutates the original, which mutates props.'],
            [14, 'الـ `key` بييجي من الداتا نفسها — `id` ثابت ومميز.', '`key` comes from the data itself — a stable, unique `id`.'],
          ],
          output: '• Feteer — 120 EGP\n• Koshary — 60 EGP',
        }),
        mistake(
          "إنك تعمل `dishes.sort(...)` جوه الـ render. `sort` بتعدّل الـ array الأصلية — يعني بتعمل mutate للـ props أو الـ state. استخدم `toSorted` أو `[...dishes].sort(...)`.",
          "Calling `dishes.sort(...)` during render. `sort` mutates the original array — you are mutating props or state. Use `toSorted` or `[...dishes].sort(...)`.",
        ),
        p(
          "لو كل item محتاج أكتر من عنصر من غير wrapper، استخدم `<Fragment key={...}>` — الـ shorthand `<>` مبيقبلش `key`.",
          "If each item needs several sibling elements without a wrapper, use `<Fragment key={...}>` — the `<>` shorthand cannot take a `key`.",
        ),
        code('tsx', `
          import { Fragment } from 'react';

          function Glossary({ terms }: { terms: { id: string; term: string; def: string }[] }) {
            return (
              <dl>
                {terms.map((t) => (
                  <Fragment key={t.id}>
                    <dt>{t.term}</dt>
                    <dd>{t.def}</dd>
                  </Fragment>
                ))}
              </dl>
            );
          }
        `),
      ]),
      sec('keys-internals', t('الـ key من جوه: هوية العنصر', 'Keys internally: element identity'), [
        p(
          "وقت الـ reconciliation React بتقارن الأبناء القدام بالجداد. من غير `key`، بتقارنهم **بالترتيب**: الأول بالأول والتاني بالتاني. بالـ `key`، بتقارن كل عنصر بالعنصر اللي ليه **نفس الـ key** — حتى لو مكانه اتغير. الـ key هو اللي بيقول لـ React \"ده نفس الـ item، بس اتنقل\".",
          "During reconciliation React matches old children against new ones. Without `key`, matching is **positional**: first with first, second with second. With `key`, each element is matched with the old element that had **the same key** — even if it moved. The key tells React \"this is the same item, it just moved\".",
        ),
        p(
          "والموضوع مش بس أداء: الـ **state** (زي `useState` وقيمة الـ input اللي اتكتبت والـ focus) مربوط بالمكان في الشجرة + الـ key. لو الـ key غلط، الـ state بيتلزق في العنصر الغلط.",
          "This is not only about performance: **state** (`useState`, typed input values, focus) is tied to the position in the tree plus the key. A wrong key attaches state to the wrong item.",
        ),
        diagram(t(`
          flowchart TB
            subgraph Before["قبل: index كـ key"]
              A0["key=0: Ali + input فيه 'hi'"]
              A1["key=1: Mona"]
            end
            subgraph After["بعد إضافة Sara في الأول"]
              B0["key=0: Sara + نفس الـ input فيه 'hi' ✗"]
              B1["key=1: Ali"]
              B2["key=2: Mona - عنصر جديد"]
            end
            A0 -. "نفس الـ key = نفس الـ state" .-> B0
        `, `
          flowchart TB
            subgraph Before["Before: index as key"]
              A0["key=0: Ali + input holding 'hi'"]
              A1["key=1: Mona"]
            end
            subgraph After["After prepending Sara"]
              B0["key=0: Sara + same input holding 'hi' ✗"]
              B1["key=1: Ali"]
              B2["key=2: Mona - new element"]
            end
            A0 -. "same key = same state" .-> B0
        `), t('الـ index كـ key بيخلّي الـ state يتنقل للعنصر الغلط لما الترتيب يتغير.', 'Index keys move state to the wrong item when the order changes.')),
        code('tsx', `
          function Guests() {
            const [guests, setGuests] = useState([
              { id: crypto.randomUUID(), name: 'Ali' },
              { id: crypto.randomUUID(), name: 'Mona' },
            ]);

            const addFirst = () =>
              setGuests([{ id: crypto.randomUUID(), name: 'Sara' }, ...guests]);

            return (
              <>
                <button onClick={addFirst}>Add Sara first</button>
                {guests.map((g, i) => (
                  // ✗ key={i}: the typed note stays on row 0 and jumps to Sara
                  // ✓ key={g.id}: the note follows Ali
                  <label key={g.id}>
                    {g.name} <input placeholder="note" />
                  </label>
                ))}
              </>
            );
          }
        `, {
          title: t('جرّب تكتب في input علي وبعدين ضيف سارة', 'Type into Ali\'s input, then add Sara'),
          notes: [
            [3, 'الـ id بيتعمل **مرة واحدة** لما الداتا تتعمل — مش وقت الـ render.', 'The id is generated **once** when the data is created — never during render.'],
            [16, 'الـ key الثابت بيخلي الـ DOM node والـ state يمشوا مع الـ item.', 'A stable key makes the DOM node and state travel with the item.'],
          ],
        }),
        table(
          [t('مصدر الـ key', 'Key source'), t('ينفع؟', 'OK?'), t('ليه', 'Why')],
          [t('`id` من الـ database', 'Database `id`'), '✓', t('ثابت ومميز', 'Stable and unique')],
          [t('`crypto.randomUUID()` وقت إنشاء الداتا', '`crypto.randomUUID()` when data is created'), '✓', t('ثابت طول عمر الـ item', 'Stable for the item\'s lifetime')],
          [t('الـ index', 'Array index'), t('أحياناً', 'Sometimes'), t('بس لو الليستة static ومبتتعدلش ولا بتترتب', 'Only for static lists that never reorder, insert or delete')],
          [t('`Math.random()` في الـ render', '`Math.random()` during render'), '✗', t('key جديد كل render = unmount و mount لكل حاجة وضياع الـ state', 'New key every render = remount everything and lose all state')],
        ),
        info(
          "الـ keys لازم تبقى مميزة **بين الإخوات** بس، مش على مستوى الـ app كله. ونفس الـ id ممكن يتكرر في ليستتين مختلفتين عادي.",
          "Keys must be unique **among siblings** only, not app-wide. The same id may appear in two different lists.",
        ),
      ]),
      sec('key-reset', t('استخدام key عشان تعمل reset للـ state', 'Using key to reset state'), [
        p(
          "بما إن key مختلف = component جديد، تقدر تستخدمه **عن قصد** برا الليستات. مثال كلاسيكي: صفحة بروفايل فيها form، ولما المستخدم ينقل من بروفايل لبروفايل، عايز الـ form يرجع فاضي.",
          "Since a different key means a new component instance, you can use it **deliberately** outside lists. Classic example: a profile page with a form; when the user switches profiles, the form should reset.",
        ),
        code('tsx', `
          function ProfilePage({ userId }: { userId: string }) {
            // Changing userId remounts <EditProfileForm>, resetting all its state
            return <EditProfileForm key={userId} userId={userId} />;
          }
        `, {
          notes: [[3, 'من غير `key` كان لازم تكتب `useEffect` يراقب `userId` ويعمل reset يدوي لكل state — أعقد وفيه render زيادة.', 'Without `key` you would need a `useEffect` watching `userId` and resetting each piece of state manually — more complex and an extra render.']],
        }),
        best(
          "لما تلاقي نفسك بتكتب effect وظيفته \"لما prop X يتغير، صفّر الـ state\"، فكّر في `key={X}` الأول. ده بيتشرح أكتر في [[react-effects-refs]].",
          "When you find yourself writing an effect that says \"when prop X changes, reset state\", reach for `key={X}` first. See [[react-effects-refs]] for more.",
        ),
      ]),
      sec('angular-comparison', t('مقارنة بـ Angular', 'Comparison with Angular'), [
        p(
          "لو جاي من [[angular]]، الـ control flow هناك جزء من الـ template syntax. في React كله JavaScript:",
          "If you come from [[angular]], control flow there is template syntax. In React it is all JavaScript:",
        ),
        table(
          [t('الفكرة', 'Concept'), 'Angular 17+', 'React'],
          [t('شرط', 'Condition'), '`@if (x) { ... } @else { ... }`', '`{x ? <A /> : <B />}`'],
          [t('تكرار', 'Loop'), '`@for (item of items; track item.id)`', '`{items.map(i => <Row key={i.id} />)}`'],
          [t('هوية العنصر', 'Identity'), '`track` (إجباري)', t('`key` (warning لو ناقص)', '`key` (warning if missing)')],
          [t('ليستة فاضية', 'Empty list'), '`@empty { ... }`', '`{items.length === 0 && <Empty />}`'],
          [t('اختيار من حالات', 'Multiple cases'), '`@switch`', t('early return أو object lookup', 'Early return or object lookup')],
        ),
        p(
          "الـ `track` في Angular والـ `key` في React نفس الفكرة بالظبط: بيعرّفوا هوية كل item عشان الـ framework يعيد استخدام الـ DOM nodes صح.",
          "Angular's `track` and React's `key` are exactly the same idea: they identify each item so the framework reuses DOM nodes correctly.",
        ),
      ]),
      sec('best-practices', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "تولّد الـ key وقت الـ render (`key={crypto.randomUUID()}`). كل render key جديد، فـ React بتعمل unmount و mount لكل row: أداء وحش، والـ inputs بتفقد الـ focus والقيمة.",
          "Generating keys during render (`key={crypto.randomUUID()}`). Every render produces a new key, so React remounts every row: slow, and inputs lose focus and value.",
        ),
        mistake(
          "تحط الـ `key` على العنصر الداخلي بدل العنصر اللي راجع من `map` مباشرة. الـ key لازم يبقى على الـ element الخارجي في الـ callback.",
          "Putting `key` on an inner element rather than the outermost element returned from `map`. The key belongs on the element the callback returns.",
        ),
        best(
          "خلّي الـ render pure: فلترة وترتيب بـ methods مبتعملش mutation، وحسابات derived بدل state مكرر.",
          "Keep render pure: filter and sort with non-mutating methods, and derive values instead of duplicating state.",
        ),
        best(
          "لو الليستة طويلة جداً (آلاف الـ rows) استخدم virtualization — ده في [[react-performance]].",
          "For very long lists (thousands of rows) use virtualization — covered in [[react-performance]].",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`{cart.length && <Badge />}` والسلة فاضية. هيظهر إيه؟', '`{cart.length && <Badge />}` with an empty cart renders what?'),
        options: [t('ولا حاجة', 'Nothing'), t('الرقم 0', 'The number 0'), t('خطأ', 'An error'), t('`false`', '`false` as text')],
        answer: 1,
        explanation: t('الـ `&&` بيرجّع `0` و React بتعرض الأرقام. استخدم `cart.length > 0 &&`.', '`&&` returns `0`, and React renders numbers. Use `cart.length > 0 &&`.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه أفضل key لليستة تعليقات جاية من API؟', 'Best key for a list of comments from an API?'),
        options: [t('الـ index', 'The index'), t('`comment.id`', '`comment.id`'), t('`Math.random()`', '`Math.random()`'), t('نص التعليق', 'The comment text')],
        answer: 1,
        explanation: t('الـ id من الـ DB ثابت ومميز. النص ممكن يتكرر، والـ random بيتغير كل render.', 'The DB id is stable and unique. Text can repeat, and random values change every render.'),
        difficulty: 'beginner',
      },
      {
        q: t('غيّرت الـ `key` لـ component من `"a"` لـ `"b"`. إيه اللي هيحصل؟', 'You change a component\'s `key` from `"a"` to `"b"`. What happens?'),
        options: [t('re-render عادي بنفس الـ state', 'Normal re-render, same state'), t('unmount للقديم و mount لواحد جديد بـ state جديد', 'The old instance unmounts and a fresh one mounts with new state'), t('مفيش حاجة', 'Nothing'), t('warning في الـ console', 'A console warning')],
        answer: 1,
        explanation: t('key مختلف = هوية مختلفة، فـ React بتعتبره component جديد تماماً.', 'A different key means a different identity, so React treats it as a brand-new component.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الـ shorthand `<>` مينفعش في `map` لو محتاج key؟', 'Why can\'t you use `<>` inside `map` when a key is needed?'),
        options: [t('عشان أبطأ', 'It is slower'), t('عشان مبيقبلش attributes؛ استخدم `<Fragment key>`', 'It accepts no attributes; use `<Fragment key>`'), t('عشان deprecated', 'It is deprecated'), t('ينفع عادي', 'It works fine')],
        answer: 1,
        explanation: t('الـ `<>` مبياخدش أي props، فلازم `Fragment` الصريح.', '`<>` takes no props, so you need an explicit `Fragment`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('ليستة مهام بفلتر', 'Filterable task list'),
        difficulty: 'beginner',
        requirements: [
          t('اعرض tasks (`id`, `title`, `done`) بـ key صح', 'Render tasks (`id`, `title`, `done`) with correct keys'),
          t('3 أزرار فلتر: All / Active / Done — الليستة المتفلترة derived مش state', 'Three filter buttons: All / Active / Done — the filtered list is derived, not state'),
          t('لو الليستة المتفلترة فاضية اعرض "No tasks"', 'Show "No tasks" when the filtered list is empty'),
        ],
        hints: [t('خزّن الفلتر بس في state.', 'Store only the filter in state.')],
        expected: t('الفلتر بيغيّر المعروض من غير ما ينسخ الداتا.', 'The filter changes what is shown without copying data.'),
        solution: {
          lang: 'tsx',
          code: `type Filter = 'all' | 'active' | 'done';
interface Task { id: string; title: string; done: boolean }

export function TaskList({ tasks }: { tasks: Task[] }) {
  const [filter, setFilter] = useState<Filter>('all');

  const visible = tasks.filter((t) =>
    filter === 'all' ? true : filter === 'done' ? t.done : !t.done);

  return (
    <>
      {(['all', 'active', 'done'] as const).map((f) => (
        <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
          {f}
        </button>
      ))}
      {visible.length === 0 ? (
        <p>No tasks</p>
      ) : (
        <ul>
          {visible.map((t) => (
            <li key={t.id} style={{ textDecoration: t.done ? 'line-through' : 'none' }}>
              {t.title}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}`,
        },
        explanation: t(
          "الـ state الوحيد هو الفلتر. الليستة المعروضة بتتحسب من `tasks` + `filter` في كل render، فمستحيل تبقى قديمة. الأزرار نفسها ليستة ثابتة، فالـ key هو اسم الفلتر.",
          "The only state is the filter. The visible list is computed from `tasks` + `filter` each render, so it can never be stale. The buttons are a static list keyed by filter name.",
        ),
      },
    ],
    interview: [
      {
        q: t('ليه React محتاجة `key` في الليستات؟ وإيه مشكلة الـ index؟', 'Why does React need `key` in lists, and what is wrong with index keys?'),
        a: t(
          "الـ key بيدّي كل عنصر هوية ثابتة وقت الـ reconciliation، فـ React تعرف تطابق القديم بالجديد حتى لو الترتيب اتغير، وتعيد استخدام الـ DOM node والـ state. الـ index بيتغير لما تضيف أو تحذف أو ترتب، فالـ state (input value، focus، useState) بيتلزق في العنصر الغلط، وكمان React بتعمل تحديثات أكتر من اللازم.",
          "A key gives each element a stable identity during reconciliation, so React can match old and new children even when order changes, reusing DOM nodes and state. Index keys change on insert, delete or reorder, so state (input values, focus, useState) attaches to the wrong item and React performs more updates than needed.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى الـ index مقبول؟', 'When is index acceptable?'), t('إزاي تستخدم key عشان تعمل reset؟', 'How can key reset state?')],
        mistakes: [t('إنك تقول إن الـ key \"عشان نشيل الـ warning\" بس', 'Saying the key exists only \"to remove the warning\"')],
      },
      {
        q: t('عندك list فيها inputs، ولما المستخدم يحذف row الـ text بيظهر في row تانية. إيه السبب؟', 'In a list of inputs, deleting a row makes typed text appear in a different row. Why?'),
        a: t(
          "غالباً الـ key هو الـ index. بعد الحذف الـ indices اتزحزحت، فالـ row اللي كانت key=2 بقت key=1، و React بتدّي الـ DOM input القديم (بقيمته الـ uncontrolled) للـ item الغلط. الحل key ثابت من الداتا.",
          "The key is most likely the index. After deletion the indices shift, so the row that was key=2 becomes key=1 and React hands the old DOM input (with its uncontrolled value) to the wrong item. Use a stable key from the data.",
        ),
        level: 'junior',
        kind: 'debugging',
      },
      {
        q: t('قارن `&&` والـ ternary في JSX.', 'Compare `&&` and the ternary in JSX.'),
        a: t(
          "`&&` لما يا حاجة يا ولا حاجة، بس خلي بالك من القيم الـ falsy اللي بتتعرض زي `0` و `NaN`. الـ ternary لما فيه بديلين. لو الحالات كتير استخدم early return أو object map بدل ternaries متداخلة.",
          "`&&` for something-or-nothing, but beware falsy values that render, such as `0` and `NaN`. Ternary for two alternatives. With many cases prefer early returns or an object map over nested ternaries.",
        ),
        level: 'beginner',
        kind: 'concept',
      },
    ],
    related: ['react-state-events', 'react-forms', 'react-rendering', 'react-performance', 'angular'],
    realWorld: [
      t('صفحة منتجات في متجر: فلترة وترتيب derived من query params، وكل كارت key بالـ product id.', 'A store\'s product page: filtering and sorting derived from query params, each card keyed by product id.'),
      t('Chat: الرسائل بتتضاف من تحت ومن فوق (load more)، والـ key بالـ message id بيحافظ على الـ scroll والـ state.', 'Chat: messages are added at both ends (load more); keying by message id preserves scroll and state.'),
      t('Wizard أو tabs فيها form: `key={stepId}` بيعمل reset نضيف لما تتنقل.', 'Wizards or tabs containing forms: `key={stepId}` gives a clean reset on navigation.'),
    ],
  },

  // ───────────────────────────────────────────── 5. react-forms
  {
    id: 'react-forms',
    title: t('الـ Forms: Controlled و Uncontrolled', 'Forms: Controlled and Uncontrolled'),
    summary: t(
      'إزاي تبني forms في React: controlled inputs، uncontrolled بـ FormData، validation، الـ form actions في React 19، وإمتى تستخدم React Hook Form + Zod.',
      'Building forms in React: controlled inputs, uncontrolled inputs with FormData, validation, React 19 form actions, and when to reach for React Hook Form + Zod.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group,
    prerequisites: ['react-state-events', 'react-conditional-lists', 'html-forms'],
    objectives: [
      t('تفرّق بين الـ controlled والـ uncontrolled inputs وتعرف كل واحد مناسب إمتى', 'Distinguish controlled from uncontrolled inputs and know when each fits'),
      t('تدير form فيه أنواع inputs مختلفة (text، checkbox، select، radio) بـ handler واحد', 'Manage a form with mixed input types (text, checkbox, select, radio) using one handler'),
      t('تعمل validation و error messages بشكل accessible', 'Implement validation with accessible error messages'),
      t('تستخدم `<form action={fn}>` في React 19 وتعرف إمتى تحتاج library', 'Use React 19 `<form action={fn}>` and know when a library is warranted'),
    ],
    sections: [
      sec('controlled', t('الـ Controlled inputs: الـ state هو مصدر الحقيقة', 'Controlled inputs: state is the source of truth'), [
        p(
          "بص، في الـ HTML العادي ([[html-forms]]) الـ input بيحتفظ بقيمته جوه الـ DOM. في React عندك اختيار: يا إما **controlled** — الـ value جاية من state وكل حرف بيعدّي على `onChange` — يا إما **uncontrolled** — الـ DOM هو اللي شايل القيمة وإنت بتقراها لما تحتاج.",
          "In plain HTML ([[html-forms]]) an input keeps its value inside the DOM. In React you choose: **controlled** — the value comes from state and every keystroke flows through `onChange` — or **uncontrolled** — the DOM keeps the value and you read it when needed.",
        ),
        code('tsx', `
          import { useState } from 'react';

          export function PhoneField() {
            const [phone, setPhone] = useState('');

            return (
              <label>
                Phone
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\\D/g, '').slice(0, 11))}
                  inputMode="numeric"
                />
                <small>{phone.length}/11</small>
              </label>
            );
          }
        `, {
          title: t('controlled input بيعمل format وهو بيكتب', 'A controlled input that formats as you type'),
          notes: [
            [10, '`value` جاية من الـ state؛ الـ input بيعرض اللي الـ state بيقوله وبس.', '`value` comes from state; the input shows only what state says.'],
            [11, 'كل حرف بيعدّي على الـ handler فتقدر تشيل أي حاجة مش رقم وتحدد الطول فوراً.', 'Each keystroke passes through the handler, so you can strip non-digits and cap length instantly.'],
            [14, 'أي جزء تاني في الـ UI يقدر يقرا القيمة لحظياً.', 'Any other part of the UI can read the value live.'],
          ],
          output: 'typing "01a2" → input shows "012", counter shows 3/11',
        }),
        mistake(
          "`<input value={name} />` من غير `onChange`: الـ input بيبقى read-only ومش بيقبل كتابة، و React بتطلع warning. يا تضيف `onChange`، يا تستخدم `defaultValue` لو عايزه uncontrolled.",
          "`<input value={name} />` without `onChange`: the input becomes read-only and React warns. Add `onChange`, or use `defaultValue` if you want it uncontrolled.",
        ),
        mistake(
          "تبدأ بـ `useState<string>()` (يعني `undefined`) وبعدين تحط string. الـ input بيتحول من uncontrolled لـ controlled وReact بتشتكي. ابدأ دايماً بـ `''`.",
          "Starting with `useState<string>()` (i.e. `undefined`) and later setting a string switches the input from uncontrolled to controlled and React warns. Always start with `''`.",
        ),
      ]),
      sec('multi-field', t('form كامل بـ handler واحد', 'A full form with a single handler'), [
        p(
          "لما الـ form يكبر، مش منطقي تعمل `useState` لكل field. خزّن object واحد واستخدم الـ `name` attribute عشان تعرف مين اتغير. خلي بالك إن الـ checkbox بيستخدم `checked` مش `value`.",
          "As forms grow, one `useState` per field does not scale. Store one object and use the `name` attribute to know which field changed. Note that checkboxes use `checked`, not `value`.",
        ),
        code('tsx', `
          interface OrderForm {
            name: string;
            address: string;
            payment: 'cash' | 'card';
            size: 'S' | 'M' | 'L';
            extraCheese: boolean;
          }

          const initial: OrderForm = { name: '', address: '', payment: 'cash', size: 'M', extraCheese: false };

          export function PizzaOrder({ onSubmit }: { onSubmit: (o: OrderForm) => void }) {
            const [form, setForm] = useState(initial);

            function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
              const { name, value, type } = e.target;
              const next = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
              setForm((f) => ({ ...f, [name]: next }));
            }

            return (
              <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }}>
                <input name="name" value={form.name} onChange={handleChange} />
                <input name="address" value={form.address} onChange={handleChange} />
                <select name="size" value={form.size} onChange={handleChange}>
                  <option value="S">Small</option>
                  <option value="M">Medium</option>
                  <option value="L">Large</option>
                </select>
                <label><input type="radio" name="payment" value="cash"
                  checked={form.payment === 'cash'} onChange={handleChange} /> Cash</label>
                <label><input type="radio" name="payment" value="card"
                  checked={form.payment === 'card'} onChange={handleChange} /> Card</label>
                <label><input type="checkbox" name="extraCheese"
                  checked={form.extraCheese} onChange={handleChange} /> Extra cheese</label>
                <button type="submit">Order</button>
              </form>
            );
          }
        `, {
          title: t('form طلب بيتزا', 'A pizza order form'),
          notes: [
            [16, 'الـ checkbox قيمته في `checked` (boolean)، الباقي في `value` (string).', 'A checkbox\'s value is `checked` (boolean); everything else uses `value` (string).'],
            [17, 'الـ computed property `[name]` بيحدّث الـ field الصح، والـ updater function بتضمن إننا شغالين على آخر state.', 'The computed key `[name]` updates the right field; the updater form guarantees we work on the latest state.'],
            [21, '`preventDefault` بيمنع الـ reload الافتراضي للصفحة.', '`preventDefault` stops the browser\'s default full-page submit.'],
            [24, 'في React الـ `<select>` بياخد `value` على الـ select نفسه مش `selected` على الـ option.', 'In React, `<select>` takes `value` on the select itself, not `selected` on an option.'],
          ],
        }),
        info(
          "الـ `<textarea>` في React بياخد `value` كـ prop برضه، مش children زي الـ HTML.",
          "In React `<textarea>` also takes a `value` prop rather than children as in HTML.",
        ),
      ]),
      sec('uncontrolled', t('الـ Uncontrolled inputs و FormData', 'Uncontrolled inputs and FormData'), [
        p(
          "مش كل form محتاج state. لو مش محتاج تتفاعل مع كل حرف (search بسيط، contact form)، سيب الـ DOM يشيل القيم واقراها كلها مرة واحدة وقت الـ submit بـ `FormData`. أقل re-renders وأقل كود.",
          "Not every form needs state. If you do not react to each keystroke (simple search, contact form), let the DOM hold values and read them all at submit time with `FormData`. Fewer re-renders and less code.",
        ),
        code('tsx', `
          export function ContactForm() {
            function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              console.log(data);
              e.currentTarget.reset();
            }

            return (
              <form onSubmit={handleSubmit}>
                <input name="email" type="email" required defaultValue="" />
                <textarea name="message" required minLength={10} />
                <button>Send</button>
              </form>
            );
          }
        `, {
          notes: [
            [4, '`FormData` بتجمع كل الـ inputs اللي ليها `name`، و`Object.fromEntries` بتحولها لـ object.', '`FormData` collects every named input; `Object.fromEntries` turns it into an object.'],
            [11, '`defaultValue` بيدّي قيمة أولية من غير ما يخلي الـ input controlled.', '`defaultValue` sets an initial value without making the input controlled.'],
            ['11-12', 'الـ `required` و `minLength` و `type="email"` validation مجاني من المتصفح.', '`required`, `minLength` and `type="email"` give free browser validation.'],
          ],
          output: '{ email: "mona@example.com", message: "Hello there!" }',
        }),
        p(
          "ولو محتاج توصل لـ DOM input واحد (focus، أو تقرا قيمته)، استخدم `useRef` — تفاصيله في [[react-effects-refs]]. والـ `<input type=\"file\">` دايماً uncontrolled لأن قيمته read-only.",
          "To reach a single DOM input (focus it, read its value), use `useRef` — detailed in [[react-effects-refs]]. `<input type=\"file\">` is always uncontrolled because its value is read-only.",
        ),
        table(
          [t('', ''), 'Controlled', 'Uncontrolled'],
          [t('القيمة فين', 'Where the value lives'), t('React state', 'React state'), t('الـ DOM', 'The DOM')],
          [t('re-render كل حرف', 'Re-render per keystroke'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('format/validation لحظي', 'Live formatting/validation'), t('سهل', 'Easy'), t('صعب', 'Awkward')],
          [t('حقول بتعتمد على بعض', 'Dependent fields'), t('سهل', 'Easy'), t('صعب', 'Awkward')],
          [t('كود', 'Code'), t('أكتر', 'More'), t('أقل', 'Less')],
          [t('مناسب لـ', 'Best for'), t('forms تفاعلية، wizards', 'Interactive forms, wizards'), t('forms بسيطة، file inputs، React 19 actions', 'Simple forms, file inputs, React 19 actions')],
        ),
      ]),
      sec('validation', t('الـ Validation والـ accessibility', 'Validation and accessibility'), [
        p(
          "الـ errors هي **derived state**: احسبها من القيم بدل ما تخزّنها. الحاجة الوحيدة اللي محتاجة state هي \"المستخدم لمس الـ field ده ولا لأ\" عشان متطلعش error قبل ما يبدأ يكتب.",
          "Errors are **derived state**: compute them from values instead of storing them. The only extra state is \"has the user touched this field\" so you do not show errors before they start typing.",
        ),
        code('tsx', `
          function validate(v: { email: string; password: string }) {
            const errors: Partial<Record<keyof typeof v, string>> = {};
            if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(v.email)) errors.email = 'Enter a valid email';
            if (v.password.length < 8) errors.password = 'At least 8 characters';
            return errors;
          }

          export function SignupForm() {
            const [values, setValues] = useState({ email: '', password: '' });
            const [touched, setTouched] = useState<Record<string, boolean>>({});
            const errors = validate(values);
            const canSubmit = Object.keys(errors).length === 0;

            const field = (name: 'email' | 'password') => ({
              name,
              value: values[name],
              onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                setValues((v) => ({ ...v, [name]: e.target.value })),
              onBlur: () => setTouched((t) => ({ ...t, [name]: true })),
              'aria-invalid': touched[name] && !!errors[name],
              'aria-describedby': name + '-error',
            });

            return (
              <form noValidate onSubmit={(e) => { e.preventDefault(); if (canSubmit) console.log(values); }}>
                <input type="email" {...field('email')} />
                {touched.email && errors.email && <p id="email-error" role="alert">{errors.email}</p>}
                <input type="password" {...field('password')} />
                {touched.password && errors.password && <p id="password-error" role="alert">{errors.password}</p>}
                <button disabled={!canSubmit}>Create account</button>
              </form>
            );
          }
        `, {
          notes: [
            [11, 'الـ errors بتتحسب في كل render — مش state.', 'Errors are computed each render — not state.'],
            ['14-22', 'helper بيرجّع الـ props المشتركة لكل field عشان منكررش الكود.', 'A helper returns shared props for each field to avoid repetition.'],
            ['20-21', '`aria-invalid` و `aria-describedby` بيخلوا الـ screen readers تقرا الـ error مع الـ input.', '`aria-invalid` and `aria-describedby` let screen readers announce the error with the input.'],
          ],
        }),
        warn(
          "الـ validation في الـ client عشان الـ UX بس. لازم السيرفر يعمل validation تاني — أي حد يقدر يبعت request من غير الـ form.",
          "Client validation is for UX only. The server must validate again — anyone can send a request without your form.",
        ),
      ]),
      sec('react19-actions', t('React 19: الـ form actions', 'React 19: form actions'), [
        version(
          "React 19+: الـ `<form>` بقى يقبل `action={function}`. React بتنده الـ function بالـ `FormData`، وبتعمل reset للـ uncontrolled fields تلقائياً بعد النجاح، وتقدر تعرف حالة الإرسال بـ `useActionState` و `useFormStatus`.",
          "React 19+: `<form>` accepts `action={function}`. React calls it with the `FormData`, automatically resets uncontrolled fields after success, and exposes pending state via `useActionState` and `useFormStatus`.",
        ),
        code('tsx', `
          import { useActionState } from 'react';

          type State = { error?: string; ok?: boolean };

          async function subscribe(_prev: State, formData: FormData): Promise<State> {
            const email = String(formData.get('email') ?? '');
            if (!email.includes('@')) return { error: 'Invalid email' };
            const res = await fetch('/api/newsletter', { method: 'POST', body: formData });
            return res.ok ? { ok: true } : { error: 'Server error, try again' };
          }

          export function Newsletter() {
            const [state, formAction, isPending] = useActionState(subscribe, {});

            return (
              <form action={formAction}>
                <input name="email" type="email" />
                <button disabled={isPending}>{isPending ? 'Sending…' : 'Subscribe'}</button>
                {state.error && <p role="alert">{state.error}</p>}
                {state.ok && <p>Thanks!</p>}
              </form>
            );
          }
        `, {
          notes: [
            [5, 'الـ action بياخد الـ state اللي فات + الـ FormData ويرجّع state جديد.', 'The action receives the previous state plus FormData and returns the next state.'],
            [13, '`useActionState` بيرجّع الـ state الحالي، action تديه للـ form، و `isPending`.', '`useActionState` returns current state, an action to hand to the form, and `isPending`.'],
            [16, 'مفيش `onSubmit` ولا `preventDefault` — React بتتولى ده.', 'No `onSubmit` and no `preventDefault` — React handles it.'],
          ],
        }),
        p(
          "الـ actions ومعاها `useOptimistic` والـ Server Actions بنشرحهم بالتفصيل في [[react-actions-server-components]].",
          "Actions, together with `useOptimistic` and Server Actions, are covered in depth in [[react-actions-server-components]].",
        ),
      ]),
      sec('libraries', t('إمتى تستخدم React Hook Form + Zod؟', 'When to use React Hook Form + Zod'), [
        p(
          "لما الـ form يبقى فيه 15 field، و arrays ديناميكية (أضف عنوان تاني)، و validation معقد، الكود اليدوي بيبقى كتير. **React Hook Form** بيعتمد على uncontrolled inputs (أداء عالي) و **Zod** بيعرّف الـ schema مرة واحدة وتاخد منه الـ TypeScript type والـ validation — وتقدر تستخدم نفس الـ schema في الـ backend.",
          "When a form has 15 fields, dynamic arrays (add another address) and complex validation, hand-written code grows fast. **React Hook Form** builds on uncontrolled inputs (high performance) and **Zod** defines the schema once, giving you both the TypeScript type and validation — the same schema can run on the backend.",
        ),
        code('tsx', `
          import { useForm } from 'react-hook-form';
          import { zodResolver } from '@hookform/resolvers/zod';
          import { z } from 'zod';

          const schema = z.object({
            email: z.string().email(),
            age: z.coerce.number().int().min(18, 'Must be 18+'),
          });
          type FormValues = z.infer<typeof schema>;

          export function RegisterForm() {
            const { register, handleSubmit, formState: { errors, isSubmitting } } =
              useForm<FormValues>({ resolver: zodResolver(schema) });

            return (
              <form onSubmit={handleSubmit(async (data) => { await save(data); })}>
                <input {...register('email')} />
                {errors.email && <p>{errors.email.message}</p>}
                <input {...register('age')} />
                {errors.age && <p>{errors.age.message}</p>}
                <button disabled={isSubmitting}>Register</button>
              </form>
            );
          }
        `, {
          notes: [
            [9, 'الـ type بيتولّد من الـ schema — مصدر واحد للحقيقة.', 'The type is inferred from the schema — one source of truth.'],
            [17, '`register` بيرجّع `name` و `ref` و `onChange` و `onBlur` — الـ input uncontrolled.', '`register` returns `name`, `ref`, `onChange` and `onBlur` — the input stays uncontrolled.'],
          ],
        }),
        table(
          [t('الموقف', 'Situation'), t('الاختيار', 'Choice')],
          [t('search box أو login بسيط', 'Search box or simple login'), t('controlled أو FormData', 'Controlled or FormData')],
          [t('form بيبعت لـ server وعايز pending state', 'Form posting to a server with pending state'), t('React 19 `action` + `useActionState`', 'React 19 `action` + `useActionState`')],
          [t('form كبير، fields ديناميكية، validation معقد', 'Large form, dynamic fields, complex validation'), 'React Hook Form + Zod'],
        ),
      ]),
      sec('angular-comparison', t('مقارنة بـ Angular forms', 'Comparison with Angular forms'), [
        table(
          [t('', ''), 'Angular', 'React'],
          [t('Built-in', 'Built-in'), t('Template-driven و Reactive Forms', 'Template-driven and Reactive Forms'), t('مفيش form library — state أو FormData أو actions', 'No form library — state, FormData or actions')],
          [t('Two-way binding', 'Two-way binding'), '`[(ngModel)]`', t('`value` + `onChange` (one-way صريح)', '`value` + `onChange` (explicit one-way)')],
          [t('Validators', 'Validators'), '`Validators.required` ...', t('HTML attributes أو Zod/Yup', 'HTML attributes or Zod/Yup')],
          [t('حالة الـ field', 'Field state'), '`touched`, `dirty`, `valid` built-in', t('يدوي أو من React Hook Form', 'Manual or from React Hook Form')],
        ),
        p(
          "الـ controlled input في React هو بالظبط اللي `ngModel` بيعمله من ورا الستارة — بس React بتخليك تكتب الاتجاهين بإيدك.",
          "A React controlled input is exactly what `ngModel` does behind the scenes — React simply makes you write both directions explicitly.",
        ),
        best(
          "متعملش `useState` لكل حاجة: لو مش محتاج القيمة قبل الـ submit، خليها uncontrolled.",
          "Do not put everything in state: if you do not need the value before submit, keep it uncontrolled.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`<input value={x} />` من غير `onChange`. إيه اللي هيحصل؟', '`<input value={x} />` without `onChange` — what happens?'),
        options: [t('بيشتغل عادي', 'It works normally'), t('الـ input بيبقى read-only و React بتطلع warning', 'The input becomes read-only and React warns'), t('compile error', 'A compile error'), t('بيبقى uncontrolled', 'It becomes uncontrolled')],
        answer: 1,
        explanation: t('الـ value ثابتة من الـ state ومفيش حاجة بتغيّرها.', 'The value is pinned to state and nothing updates it.'),
        difficulty: 'beginner',
      },
      {
        q: t('إزاي تقرا قيمة checkbox في handler مشترك؟', 'How do you read a checkbox inside a shared change handler?'),
        options: ['`e.target.value`', '`e.target.checked`', '`e.target.selected`', '`e.target.on`'],
        answer: 1,
        explanation: t('الـ checkbox قيمته المنطقية في `checked`؛ الـ `value` بيبقى `"on"` أو القيمة الثابتة.', 'A checkbox\'s boolean state is `checked`; `value` is `"on"` or the fixed value attribute.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه الـ validation errors الأفضل تبقى derived مش state؟', 'Why should validation errors be derived rather than stored in state?'),
        options: [t('عشان أسرع دايماً', 'It is always faster'), t('عشان متبقاش مش متزامنة مع القيم', 'So they can never be out of sync with the values'), t('عشان React بتمنع ده', 'React forbids it'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('لو اتخزنت، لازم تفتكر تحدّثها مع كل تغيير؛ الحساب بيضمن التزامن.', 'Stored errors must be updated on every change; computing them guarantees consistency.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في React 19، `<form action={fn}>` بيبعت لـ `fn` إيه؟', 'In React 19, what does `<form action={fn}>` pass to `fn`?'),
        options: [t('الـ event', 'The event'), t('`FormData`', '`FormData`'), t('object بالقيم', 'A plain object of values'), t('ولا حاجة', 'Nothing')],
        answer: 1,
        explanation: t('الـ action بياخد `FormData` (ومع `useActionState` بياخد الـ state اللي فات الأول).', 'The action receives `FormData` (with `useActionState`, the previous state comes first).'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('form تسجيل بـ validation', 'Registration form with validation'),
        difficulty: 'intermediate',
        requirements: [
          t('fields: name، email، password، confirm، و checkbox للموافقة على الشروط', 'Fields: name, email, password, confirm, and a terms checkbox'),
          t('الـ errors تظهر بعد blur بس، والـ confirm لازم يساوي الـ password', 'Errors appear only after blur; confirm must equal password'),
          t('زرار الـ submit disabled لحد ما الـ form يبقى valid', 'Submit stays disabled until the form is valid'),
        ],
        hints: [t('اعمل `validate(values)` pure function.', 'Write a pure `validate(values)` function.'), t('الـ checkbox يستخدم `checked`.', 'The checkbox uses `checked`.')],
        solution: {
          lang: 'tsx',
          code: `type Values = { name: string; email: string; password: string; confirm: string; terms: boolean };
const init: Values = { name: '', email: '', password: '', confirm: '', terms: false };

function validate(v: Values) {
  const e: Partial<Record<keyof Values, string>> = {};
  if (v.name.trim().length < 2) e.name = 'Name is too short';
  if (!v.email.includes('@')) e.email = 'Invalid email';
  if (v.password.length < 8) e.password = 'Min 8 characters';
  if (v.confirm !== v.password) e.confirm = 'Passwords do not match';
  if (!v.terms) e.terms = 'You must accept the terms';
  return e;
}

export function Register() {
  const [values, setValues] = useState(init);
  const [touched, setTouched] = useState<Partial<Record<keyof Values, boolean>>>({});
  const errors = validate(values);
  const valid = Object.keys(errors).length === 0;

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, type, value, checked } = e.target;
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
  }
  const onBlur = (e: React.FocusEvent<HTMLInputElement>) =>
    setTouched((t) => ({ ...t, [e.target.name]: true }));
  const err = (k: keyof Values) => touched[k] && errors[k] && <p role="alert">{errors[k]}</p>;

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (valid) console.log(values); }}>
      <input name="name" value={values.name} onChange={onChange} onBlur={onBlur} />{err('name')}
      <input name="email" value={values.email} onChange={onChange} onBlur={onBlur} />{err('email')}
      <input name="password" type="password" value={values.password} onChange={onChange} onBlur={onBlur} />{err('password')}
      <input name="confirm" type="password" value={values.confirm} onChange={onChange} onBlur={onBlur} />{err('confirm')}
      <label><input name="terms" type="checkbox" checked={values.terms} onChange={onChange} onBlur={onBlur} /> I agree</label>{err('terms')}
      <button disabled={!valid}>Register</button>
    </form>
  );
}`,
        },
        explanation: t(
          "الـ state فيه القيم والـ touched بس. الـ errors والـ valid derived. الـ handler الواحد بيفرّق بين الـ checkbox وباقي الـ inputs بالـ `type`.",
          "State holds only values and touched flags. Errors and validity are derived. One handler distinguishes checkboxes from other inputs via `type`.",
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين controlled و uncontrolled components؟ وإمتى تختار كل واحد؟', 'What is the difference between controlled and uncontrolled components, and when do you choose each?'),
        a: t(
          "الـ controlled: القيمة في React state والـ input بيعرضها، وكل تغيير بيعدّي على `onChange` — مناسب للـ validation اللحظي والـ fields المعتمدة على بعض والـ formatting. الـ uncontrolled: القيمة في الـ DOM وبتقراها بـ `ref` أو `FormData` — أقل re-renders وكود أقل، مناسب للـ forms البسيطة والـ file inputs و React 19 actions و React Hook Form.",
          "Controlled: the value lives in React state, the input displays it and every change flows through `onChange` — suited to live validation, dependent fields and formatting. Uncontrolled: the value lives in the DOM and is read via a `ref` or `FormData` — fewer re-renders and less code, suited to simple forms, file inputs, React 19 actions and React Hook Form.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه React Hook Form بيستخدم uncontrolled؟', 'Why does React Hook Form use uncontrolled inputs?')],
        mistakes: [t('إنك تقول إن uncontrolled \"غلط\" أو legacy', 'Calling uncontrolled inputs \"wrong\" or legacy')],
      },
      {
        q: t('form فيه 40 field بقى بطيء وكل حرف بيعمل lag. تعمل إيه؟', 'A 40-field form lags on every keystroke. What do you do?'),
        a: t(
          "كل حرف بيعمل re-render للـ form كله. الحلول: قسّم الـ form لـ components صغيرة كل واحدة شايلة الـ state بتاعها، أو استخدم uncontrolled inputs (React Hook Form) عشان الكتابة متعملش re-render أصلاً، واتأكد إن الـ validation التقيل مش بيتحسب في كل render (أو اعمله on blur). قيس بالـ React Profiler الأول.",
          "Every keystroke re-renders the whole form. Fixes: split it into smaller components that own their state, or switch to uncontrolled inputs (React Hook Form) so typing does not re-render at all, and ensure heavy validation is not recomputed every render (or run it on blur). Measure with the React Profiler first.",
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('React 19 غيّر إيه في الـ forms؟', 'What did React 19 change for forms?'),
        a: t(
          "`<form action={fn}>` بياخد function بتستلم `FormData`، ممكن تكون async. فيه `useActionState` للـ state والـ pending، و `useFormStatus` لأي component جوه الـ form يعرف الـ pending، و `useOptimistic`. الـ uncontrolled fields بتتعمل reset تلقائي بعد نجاح الـ action. ومع framework زي Next.js ممكن الـ action يبقى Server Action.",
          "`<form action={fn}>` accepts a (possibly async) function receiving `FormData`. `useActionState` provides state and pending status, `useFormStatus` lets any child of the form read pending state, and `useOptimistic` handles optimistic UI. Uncontrolled fields reset automatically after a successful action. With a framework like Next.js the action can be a Server Action.",
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['react-state-events', 'react-effects-refs', 'react-actions-server-components', 'html-forms', 'angular'],
    realWorld: [
      t('Checkout في متجر: عنوان وطريقة دفع و coupon، مع validation لحظي وزرار disabled لحد ما الداتا تبقى سليمة.', 'E-commerce checkout: address, payment method and coupon with live validation and a disabled button until data is valid.'),
      t('Admin dashboards بتستخدم React Hook Form + Zod وبتشارك نفس الـ schema مع الـ backend.', 'Admin dashboards use React Hook Form + Zod and share the same schema with the backend.'),
      t('Newsletter و contact forms بسيطة بـ React 19 actions من غير ولا `useState`.', 'Simple newsletter and contact forms built with React 19 actions and no `useState` at all.'),
    ],
  },
];
