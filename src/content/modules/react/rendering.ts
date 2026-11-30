import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';
import reactPerformance from './lessons/performance';

const group = t('الـ Rendering والأداء', 'Rendering and Performance');

export const lessons: Lesson[] = [
  // ───────────────────────────────────────────── 9. react-rendering
  {
    id: 'react-rendering',
    title: t('الـ Rendering من جوه: Virtual DOM و Fiber و Reconciliation', 'Rendering Internals: Virtual DOM, Fiber and Reconciliation'),
    summary: t(
      'إيه اللي بيحصل بالظبط من `setState` لحد ما البكسل يتغير: الـ triggers، الـ render phase، الـ reconciliation، الـ commit phase، الـ batching، وإزاي الـ state مربوط بمكان الـ component في الشجرة.',
      'Exactly what happens between `setState` and pixels changing: triggers, the render phase, reconciliation, the commit phase, batching, and how state is tied to a component\'s position in the tree.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    group,
    prerequisites: ['react-state-events', 'react-conditional-lists', 'react-effects-refs'],
    objectives: [
      t('تعرف الـ 3 أسباب اللي بتخلي component يعمل re-render', 'Know the three reasons a component re-renders'),
      t('ترسم الـ pipeline كامل: trigger ← render ← reconcile ← commit ← effects', 'Draw the full pipeline: trigger → render → reconcile → commit → effects'),
      t('تشرح الـ heuristics بتاعة الـ diffing وإزاي الـ type والـ key بيحددوا الهوية', 'Explain the diffing heuristics and how type and key determine identity'),
      t('تفهم الـ Fiber architecture والـ automatic batching', 'Understand the Fiber architecture and automatic batching'),
    ],
    sections: [
      sec('virtual-dom', t('الـ Virtual DOM: مجرد objects', 'The virtual DOM: just objects'), [
        p(
          "بص، الـ JSX بيتحول لـ `jsx()` calls (اللي شفناها في [[react-jsx-components]]) وكل call بيرجّع **React element**: object عادي immutable بيوصف الـ UI. الشجرة دي من الـ objects هي اللي الناس بتسميها \"Virtual DOM\". عملها رخيص جداً مقارنة بالـ DOM الحقيقي — DOM node فيه مئات الـ properties وأي تعديل ممكن يعمل layout و paint.",
          "JSX compiles to `jsx()` calls (seen in [[react-jsx-components]]) and each call returns a **React element**: a plain, immutable object describing the UI. This tree of objects is what people call the \"virtual DOM\". Creating it is very cheap compared with the real DOM — a DOM node has hundreds of properties and any mutation can trigger layout and paint.",
        ),
        code('tsx', `
          const el = <button className="primary" onClick={save}>Save</button>;

          // roughly becomes:
          const el2 = {
            $$typeof: Symbol.for('react.transitional.element'),
            type: 'button',
            key: null,
            props: { className: 'primary', onClick: save, children: 'Save' },
          };
        `, {
          notes: [
            [5, '`$$typeof` symbol بيمنع حقن elements مزيفة من JSON (حماية XSS).', 'The `$$typeof` symbol blocks forged elements injected via JSON (XSS protection).'],
            [6, 'الـ `type` string = DOM element؛ لو function = component.', 'A string `type` is a DOM element; a function `type` is a component.'],
          ],
        }),
        info(
          "React مش \"أسرع من الـ DOM\". الـ DOM المكتوب يدوي بعناية دايماً أسرع. ميزة React إنها بتدّيك أداء **كويس كفاية** أوتوماتيك مع كود declarative سهل تصونه. والـ Virtual DOM مش هو الهدف — هو وسيلة للـ diffing.",
          "React is not \"faster than the DOM\". Carefully hand-written DOM code is always faster. React's value is **good enough** performance automatically with declarative, maintainable code. The virtual DOM is not the goal — it is a means for diffing.",
        ),
      ]),
      sec('triggers', t('إمتى الـ component بيعمل re-render؟', 'When does a component re-render?'), [
        ol(
          ["**الـ state بتاعه اتغير** (`setState` أو `dispatch` بقيمة مختلفة بـ `Object.is`).", "**Its own state changed** (`setState` or `dispatch` with a value that differs by `Object.is`)."],
          ["**الأب عمل re-render** — افتراضياً **كل** الأبناء بيعملوا render، حتى لو الـ props متغيرتش.", "**Its parent re-rendered** — by default **all** children render too, even if their props did not change."],
          ["**context بيقراه اتغير**.", "**A context it reads changed**."],
        ),
        warn(
          "خلي بالك من رقم 2: تغيير الـ props **مش** سبب re-render لوحده. الـ props بتتغير لأن الأب عمل render. وده معناه إن state في أعلى الشجرة بيعمل render لكل اللي تحته — إلا لو استخدمت `React.memo` أو الـ React Compiler ([[react-performance]]).",
          "Note point 2: props changing is **not** a trigger by itself. Props change because the parent rendered. So state near the root re-renders everything below — unless you use `React.memo` or the React Compiler ([[react-performance]]).",
        ),
        p(
          "و **re-render ≠ تحديث DOM**. الـ render معناه React ندهت الـ function. لو الناتج نفس اللي فات، الـ commit مش هيلمس الـ DOM خالص. فالـ re-renders الزيادة تكلفتها CPU في JavaScript، مش DOM operations.",
          "And **re-render ≠ DOM update**. Rendering means React called your function. If the output matches the previous one, commit touches nothing in the DOM. Extra re-renders cost JavaScript CPU time, not DOM operations.",
        ),
        code('tsx', `
          function App() {
            const [count, setCount] = useState(0);
            console.log('App render');
            return (
              <>
                <button onClick={() => setCount((c) => c + 1)}>{count}</button>
                <StaticFooter />
              </>
            );
          }

          function StaticFooter() {
            console.log('Footer render'); // logs on every click, even with no props!
            return <footer>© 2026</footer>;
          }
        `, {
          output: 'click → "App render" "Footer render"  (DOM of footer untouched)',
        }),
      ]),
      sec('pipeline', t('الـ Pipeline الكامل: Render و Commit', 'The full pipeline: render and commit'), [
        p(
          "React بتقسم الشغل لمرحلتين بخصائص مختلفة تماماً. الـ **render phase** pure ويقدر يتقطع أو يتعاد أو يترمي (في الـ concurrent mode). الـ **commit phase** synchronous ومينفعش يتقطع — هنا الـ DOM بيتعدل والـ refs بتتربط والـ effects بتشتغل.",
          "React splits work into two phases with very different properties. The **render phase** is pure and can be interrupted, restarted or discarded (in concurrent mode). The **commit phase** is synchronous and uninterruptible — the DOM is mutated, refs are attached and effects run.",
        ),
        diagram(t(`
          flowchart TB
            T["Trigger: setState / parent render / context"] --> Q["Scheduler: جدولة بـ priority - lane"]
            Q --> subgraph1
            subgraph subgraph1["Render phase - pure، ممكن يتقطع"]
              R1["نده الـ component function"] --> R2["شجرة elements جديدة"]
              R2 --> R3["Reconciliation: مقارنة بالـ fiber tree الحالي"]
              R3 --> R4["تعليم الـ fibers بالتغييرات: إضافة/تحديث/حذف"]
            end
            R4 --> subgraph2
            subgraph subgraph2["Commit phase - sync، مينفعش يتقطع"]
              C1["Mutation: تطبيق التغييرات على الـ DOM"] --> C2["ربط الـ refs"]
              C2 --> C3["useLayoutEffect"]
            end
            C3 --> P["المتصفح: layout + paint"]
            P --> E["useEffect - passive effects"]
        `, `
          flowchart TB
            T["Trigger: setState / parent render / context"] --> Q["Scheduler: queue by priority lane"]
            Q --> subgraph1
            subgraph subgraph1["Render phase - pure, interruptible"]
              R1["Call component functions"] --> R2["New element tree"]
              R2 --> R3["Reconciliation: diff against current fiber tree"]
              R3 --> R4["Tag fibers with effects: place/update/delete"]
            end
            R4 --> subgraph2
            subgraph subgraph2["Commit phase - synchronous, uninterruptible"]
              C1["Mutation: apply changes to the DOM"] --> C2["Attach refs"]
              C2 --> C3["useLayoutEffect"]
            end
            C3 --> P["Browser: layout + paint"]
            P --> E["useEffect - passive effects"]
        `), t('الـ render/commit pipeline: الـ render pure وممكن يتقطع، والـ commit sync.', 'The render/commit pipeline: render is pure and interruptible; commit is synchronous.')),
        table(
          [t('', ''), t('Render phase', 'Render phase'), t('Commit phase', 'Commit phase')],
          [t('بيعمل إيه', 'Does'), t('ينده components ويحسب الفرق', 'Calls components and computes the diff'), t('يعدّل الـ DOM ويشغّل effects', 'Mutates the DOM, runs effects')],
          [t('Side effects', 'Side effects'), t('ممنوعة', 'Forbidden'), t('مسموحة', 'Allowed')],
          [t('يتقطع؟', 'Interruptible?'), t('أيوه (concurrent)', 'Yes (concurrent)'), t('لأ', 'No')],
          [t('ممكن يتكرر؟', 'May repeat?'), t('أيوه (StrictMode، transitions)', 'Yes (StrictMode, transitions)'), t('لأ', 'No')],
        ),
        mistake(
          "تعمل side effects في الـ render: `analytics.track()` أو تعدّل variable global أو `localStorage.setItem` في جسم الـ component. الـ render ممكن يتنده مرتين أو يترمي، فالـ side effect هيحصل أكتر من مرة أو يحصل لـ UI عمره ما ظهر. مكانه event handler أو effect.",
          "Running side effects during render: `analytics.track()`, mutating a global or calling `localStorage.setItem` in the component body. Render may run twice or be discarded, so the effect fires multiple times or for UI that never appeared. Put it in an event handler or an effect.",
        ),
      ]),
      sec('fiber', t('الـ Fiber architecture', 'The Fiber architecture'), [
        p(
          "من React 16، كل component instance ليه **fiber**: object بيمثل وحدة شغل، فيه الـ type والـ props والـ state (الـ hooks list) ومؤشرات لـ `child` و `sibling` و `return` (الأب). React بتحتفظ بشجرتين: **current** (اللي على الشاشة) و **work-in-progress** (اللي بيتبني). بعد الـ commit بيتبدلوا — ده اسمه double buffering.",
          "Since React 16 every component instance has a **fiber**: an object representing a unit of work, holding the type, props, state (the hooks list) and pointers to `child`, `sibling` and `return` (parent). React keeps two trees: **current** (on screen) and **work-in-progress** (being built). After commit they swap — known as double buffering.",
        ),
        p(
          "ليه ده مهم؟ قبل Fiber، الـ reconciliation كان recursive ومينفعش يقف — شجرة كبيرة كانت بتقفل الـ main thread لـ 200ms والـ input يهنج. Fiber حوّل الشغل لـ linked list تقدر React تمشي فيه fiber بـ fiber، وتقف كل ~5ms تشوف لو فيه حاجة أهم (زي كتابة المستخدم). ده الأساس اللي الـ concurrent features زي `useTransition` مبنية عليه.",
          "Why it matters: before Fiber, reconciliation was recursive and could not pause — a large tree could block the main thread for 200ms and freeze input. Fiber turned the work into a linked list React walks fiber by fiber, yielding about every 5ms to check for higher-priority work (like typing). This is the foundation for concurrent features such as `useTransition`.",
        ),
        diagram(`
          flowchart TB
            App["App fiber"] -->|child| Header["Header"]
            Header -->|sibling| Main["Main"]
            Main -->|sibling| Footer["Footer"]
            Main -->|child| List["ProductList"]
            List -->|return| Main
            Header -->|return| App
        `, t('الـ fibers متربطة بـ child و sibling و return، فـ React تقدر توقف وتكمل من أي نقطة.', 'Fibers link via child, sibling and return pointers, so React can pause and resume anywhere.')),
      ]),
      sec('reconciliation', t('الـ Reconciliation: قواعد المقارنة', 'Reconciliation: the diffing rules'), [
        p(
          "مقارنة شجرتين بشكل مثالي تكلفتها O(n³). React بتستخدم heuristics بتخليها O(n) قائمة على فرضيتين:",
          "Optimally diffing two trees costs O(n³). React uses heuristics that make it O(n), based on two assumptions:",
        ),
        ol(
          ["**type مختلف = شجرة مختلفة**: لو `<div>` بقى `<section>` أو `<UserCard>` بقى `<AdminCard>`، React بتعمل unmount للقديم بكل أولاده وكل الـ state، وتبني من جديد.", "**Different type = different tree**: if `<div>` becomes `<section>` or `<UserCard>` becomes `<AdminCard>`, React unmounts the old subtree with all its state and builds anew."],
          ["**الـ key بيحدد الهوية بين الإخوات**: عناصر بنفس الـ key بتتطابق حتى لو اتنقلت.", "**Keys identify siblings**: elements with the same key match even if they moved."],
        ),
        p(
          "النتيجة المهمة: **الـ state مربوط بالمكان في الشجرة** (position + type + key)، مش بالـ component نفسه. نفس الـ component في نفس المكان = نفس الـ state، حتى لو الـ props اتغيرت خالص.",
          "The key consequence: **state is tied to the position in the tree** (position + type + key), not to the component itself. The same component at the same position keeps its state, even if its props change completely.",
        ),
        code('tsx', `
          function Scoreboard({ showAli }: { showAli: boolean }) {
            return (
              <div>
                {showAli ? <Counter person="Ali" /> : <Counter person="Mona" />}
              </div>
            );
          }
          // Toggling showAli keeps the SAME count: same type, same position.

          function ScoreboardFixed({ showAli }: { showAli: boolean }) {
            return (
              <div>
                {showAli ? <Counter key="ali" person="Ali" /> : <Counter key="mona" person="Mona" />}
              </div>
            );
          }
          // Now each person has an independent counter.
        `, {
          notes: [
            [4, 'الفرعين بيرجّعوا `Counter` في نفس المكان — React شايفاه نفس الـ component.', 'Both branches render `Counter` at the same position — React sees the same component.'],
            [13, 'key مختلف = هوية مختلفة = state منفصل.', 'Different key = different identity = separate state.'],
          ],
        }),
        mistake(
          "تعرّف component جوه component: `function Parent() { function Row() {...} return <Row /> }`. كل render بيعمل function جديدة = type جديد، فـ React بتعمل unmount و mount لـ `Row` كل مرة وتضيع الـ state والـ focus. عرّف الـ components دايماً في الـ top level للـ module.",
          "Defining a component inside another: `function Parent() { function Row() {...} return <Row /> }`. Each render creates a new function = a new type, so React remounts `Row` every time, losing state and focus. Always define components at module top level.",
        ),
      ]),
      sec('batching', t('الـ Batching والـ snapshots', 'Batching and snapshots'), [
        p(
          "من React 18، كل الـ `setState` calls في نفس الـ tick بتتجمع في render واحد — في event handlers، و promises، و `setTimeout`، وأي مكان (automatic batching). React بتستنى الـ handler يخلص وبعدين تعمل render واحد.",
          "Since React 18, all `setState` calls within the same tick are batched into one render — in event handlers, promises, `setTimeout`, anywhere (automatic batching). React waits for the handler to finish, then renders once.",
        ),
        code('tsx', `
          async function handleCheckout() {
            setLoading(true);
            setError(null);          // ← same render as setLoading
            const res = await api.checkout();
            setLoading(false);
            setOrder(res.order);     // ← batched together after the await
          }

          // Rare escape hatch: force a synchronous DOM update
          import { flushSync } from 'react-dom';
          function addAndScroll(item: Item) {
            flushSync(() => setItems((xs) => [...xs, item]));
            listRef.current!.lastElementChild!.scrollIntoView();
          }
        `, {
          notes: [
            ['2-3', 'render واحد للاتنين.', 'One render for both.'],
            ['5-6', 'بعد الـ `await` برضه batching (ده كان مختلف قبل React 18).', 'Batched after `await` too (this differed before React 18).'],
            [12, '`flushSync` بيعمل commit فوراً عشان الـ DOM يبقى جاهز للسطر اللي بعده. استخدمه نادراً.', '`flushSync` commits immediately so the DOM is ready for the next line. Use sparingly.'],
          ],
        }),
        p(
          "وافتكر من [[react-state-events]]: الـ state في كل render **snapshot**. الـ `count` جوه الـ handler مش هيتغير بعد `setCount` — القيمة الجديدة هتظهر في الـ render الجاي.",
          "Recall from [[react-state-events]]: state in each render is a **snapshot**. `count` inside the handler does not change after `setCount` — the new value appears in the next render.",
        ),
      ]),
      sec('angular-comparison', t('مقارنة بالـ change detection في Angular', 'Comparison with Angular change detection'), [
        table(
          [t('', ''), 'React', 'Angular'],
          [t('وحدة التحديث', 'Unit of update'), t('الـ component كله يعمل re-render ويتعمله diff', 'The whole component re-renders and is diffed'), t('bindings محددة في الـ template', 'Specific template bindings')],
          [t('مين بيعرف إن فيه تغيير', 'Who detects change'), t('`setState` صريح', 'Explicit `setState`'), t('Zone.js (قديم) أو signals (zoneless)', 'Zone.js (legacy) or signals (zoneless)')],
          [t('Virtual DOM', 'Virtual DOM'), t('أيوه', 'Yes'), t('لأ — compiled template instructions', 'No — compiled template instructions')],
          [t('تقليل الشغل', 'Skipping work'), t('`memo` / Compiler', '`memo` / Compiler'), t('`OnPush` / signals', '`OnPush` / signals')],
          [t('Scheduling', 'Scheduling'), t('Fiber + lanes + concurrent', 'Fiber + lanes + concurrent'), t('sync change detection', 'Synchronous change detection')],
        ),
        p(
          "الـ signals في [[angular]] **fine-grained**: بتعرف بالظبط أنهي binding محتاج يتحدث. React **coarse-grained**: بتعيد تشغيل الـ function وتقارن. ده سبب إن React محتاجة memoization أكتر، وسبب وجود React Compiler.",
          "[[angular]] signals are **fine-grained**: they know exactly which binding to update. React is **coarse-grained**: it re-runs the function and diffs. That is why React relies more on memoization, and why the React Compiler exists.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الأب عمل re-render والابن الـ props بتاعته متغيرتش ومش memo. الابن هيعمل render؟', 'A parent re-renders; a non-memoized child\'s props did not change. Does the child render?'),
        options: [t('لأ', 'No'), t('أيوه', 'Yes'), t('بس لو فيه state', 'Only if it has state'), t('بس في الـ dev', 'Only in dev')],
        answer: 1,
        explanation: t('الافتراضي إن كل الأبناء بيعملوا render مع الأب.', 'By default, all children render with their parent.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحدة بتشتغل **قبل** الـ browser paint؟', 'Which runs **before** the browser paints?'),
        options: ['`useEffect`', '`useLayoutEffect`', t('الاتنين', 'Both'), t('ولا واحدة', 'Neither')],
        answer: 1,
        explanation: t('الـ layout effects جزء من الـ commit الـ sync؛ الـ passive effects بعد الـ paint.', 'Layout effects are part of the synchronous commit; passive effects run after paint.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`{cond ? <Form /> : <Form />}` — لما `cond` يتغير، الـ state بتاع الـ Form؟', '`{cond ? <Form /> : <Form />}` — when `cond` flips, the Form\'s state is…'),
        options: [t('بيتمسح', 'Reset'), t('بيفضل زي ما هو', 'Preserved'), t('error', 'An error'), t('مش معروف', 'Undefined')],
        answer: 1,
        explanation: t('نفس الـ type في نفس المكان = نفس الـ fiber.', 'Same type at the same position = same fiber.'),
        difficulty: 'advanced',
      },
      {
        q: t('إيه الميزة الأساسية اللي Fiber جابها؟', 'What key capability did Fiber introduce?'),
        options: [t('JSX', 'JSX'), t('إن الـ render يتقطع ويتعمله prioritize', 'Interruptible, prioritized rendering'), t('Hooks', 'Hooks'), t('Server Components', 'Server Components')],
        answer: 1,
        explanation: t('الشغل بقى وحدات صغيرة React تقدر توقف بينها.', 'Work became small units React can pause between.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اكتشف الـ re-renders واصلحها', 'Spot and fix the re-render bugs'),
        difficulty: 'advanced',
        requirements: [
          t('في الكود: component متعرّف جوه component، و side effect في الـ render، و state بيتشارك بالغلط بين بروفايلين', 'The code has a component defined inside another, a side effect during render, and state wrongly shared between two profiles'),
          t('صلّح التلاتة واشرح كل واحدة ليه', 'Fix all three and explain each'),
        ],
        solution: {
          lang: 'tsx',
          code: `// BEFORE
function ProfilePage({ userId }: { userId: string }) {
  analytics.track('profile_view', userId);            // side effect in render
  function Field({ label }: { label: string }) {      // nested component
    return <label>{label} <input /></label>;
  }
  return userId === 'me' ? <Editor /> : <Editor />;   // shared state
}

// AFTER
function Field({ label }: { label: string }) {
  return <label>{label} <input /></label>;
}

function ProfilePage({ userId }: { userId: string }) {
  useEffect(() => { analytics.track('profile_view', userId); }, [userId]);
  return (
    <>
      <Field label="Name" />
      <Editor key={userId} />
    </>
  );
}`,
        },
        explanation: t(
          "الـ tracking اتنقل لـ effect عشان الـ render ممكن يتكرر. الـ `Field` اتنقل برا عشان يبقى type ثابت ومتعملش remount كل render. و `key={userId}` بيدّي كل مستخدم editor بـ state مستقل.",
          "Tracking moved into an effect because render may repeat. `Field` moved to module scope so its type is stable and it does not remount every render. `key={userId}` gives each user an editor with independent state.",
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح إيه اللي بيحصل من `setState` لحد ما الشاشة تتحدث.', 'Walk through what happens from `setState` to the screen updating.'),
        a: t(
          "الـ setState بيحط update في queue على الـ fiber ويحدد lane (priority) ويجدول render. في الـ render phase React بتمشي من الـ root، تنده الـ components المتأثرة (وأولادهم إلا لو memo)، وتعمل reconciliation للشجرة الجديدة مع الـ current fiber tree بالـ type والـ key، وتعلّم التغييرات. في الـ commit phase بتطبّق الـ DOM mutations، وتربط الـ refs، وتشغّل `useLayoutEffect`، والمتصفح يرسم، وبعدين `useEffect`. الـ updates في نفس الـ tick بتتعمل batching.",
          "setState enqueues an update on the fiber, assigns a lane (priority) and schedules a render. In the render phase React walks from the root, calls affected components (and their children unless memoized), reconciles the new tree against the current fiber tree by type and key, and tags changes. In the commit phase it applies DOM mutations, attaches refs, runs `useLayoutEffect`, the browser paints, then `useEffect` runs. Updates in the same tick are batched.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه الفرق بين render و commit؟', 'Render versus commit?'), t('ليه الـ render لازم pure؟', 'Why must render be pure?')],
        mistakes: [t('إنك تقول إن كل render بيعدّل الـ DOM', 'Saying every render mutates the DOM')],
      },
      {
        q: t('يعني إيه \"الـ state مربوط بالمكان في الشجرة\"؟', 'What does \"state is tied to the position in the tree\" mean?'),
        a: t(
          "React بتحتفظ بالـ state في الـ fiber، والـ fiber بيتحدد بالمكان + الـ type + الـ key. لو رجّعت نفس الـ type في نفس المكان، الـ state بيفضل حتى لو الـ props اتغيرت. لو الـ type أو الـ key اتغير، أو المكان اتغير، الـ state بيتمسح. عشان كده بتستخدم `key` لـ reset متعمد، وعشان كده تعريف component جوه component بيمسح الـ state.",
          "React stores state in the fiber, and a fiber is identified by position + type + key. Render the same type at the same position and state persists even if props change. Change type, key or position and state resets. That is why `key` is used for deliberate resets and why defining a component inside another wipes state.",
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('هل الـ Virtual DOM بيخلي React أسرع من الـ DOM المباشر؟', 'Does the virtual DOM make React faster than direct DOM manipulation?'),
        a: t(
          "لأ. الـ DOM المكتوب يدوي بعناية دايماً أسرع لأن React بتضيف شغل (render + diff). الـ Virtual DOM بيسمح بكتابة كود declarative وتحديثات معقولة الأداء من غير ما تفكر في كل mutation، وبيسمح بـ scheduling ذكي. frameworks زي Svelte و Solid و Angular signals بيوصلوا لنفس الهدف من غير VDOM.",
          "No. Carefully hand-written DOM code is always faster because React adds work (render + diff). The virtual DOM enables declarative code with reasonable update performance without thinking about each mutation, and allows smart scheduling. Svelte, Solid and Angular signals reach the same goal without a VDOM.",
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['react-performance', 'react-state-events', 'react-conditional-lists', 'react-effects-refs', 'web-browser-rendering', 'angular'],
    realWorld: [
      t('تشخيص صفحة بطيئة بالـ React DevTools Profiler: \"Why did this render?\" بيقولك أنهي trigger من التلاتة.', 'Diagnosing a slow page with the React DevTools Profiler: \"Why did this render?\" reports which of the three triggers fired.'),
      t('Bugs الـ focus اللي بيضيع في الـ inputs غالباً سببها component متعرّف جوه component أو key متغير.', 'Lost-focus bugs in inputs are usually caused by a nested component definition or a changing key.'),
      t('الـ \"Highlight updates\" في DevTools بيوري مين بيعمل render مع كل كتابة.', 'DevTools \"Highlight updates\" shows which components render on each keystroke.'),
    ],
  },
  reactPerformance,
];
export default lessons;
