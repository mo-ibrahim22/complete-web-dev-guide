import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-react',
    title: t('أسئلة إنترفيو: React', 'Interview Questions: React'),
    summary: t(
      'الـ rendering والـ reconciliation، الـ hooks وقواعدها، الـ state management، الـ effects، الأداء، و React 19.',
      'Rendering and reconciliation, hooks and their rules, state management, effects, performance, and React 19.',
    ),
    difficulty: 'intermediate',
    minutes: 30,
    group: t('الفريموركات', 'Frameworks'),
    prerequisites: ['react'],
    objectives: [
      t('تشرح إمتى وليه الـ component بيعمل re-render', 'Explain when and why a component re-renders'),
      t('تتجنب أخطاء الـ useEffect الشائعة', 'Avoid common useEffect mistakes'),
      t('تختار الـ state management المناسب', 'Pick the right state management approach'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'إنترفيوهات React بتدور حوالين سؤال واحد: "فاهم الـ render cycle؟" لو فاهم إن الـ render = استدعاء function، وإن الـ state snapshot ثابت جوا الـ render، هتجاوب على الـ stale closures والـ effects والـ memo بسهولة. راجع [[react]]، و [[nextjs]] للـ Server Components.',
          'React interviews revolve around one question: "do you understand the render cycle?" If you know render = calling a function and state is a fixed snapshot within a render, you can answer stale closures, effects and memo easily. Review [[react]], and [[nextjs]] for Server Components.',
        ),
        table(
          [t('الموضوع', 'Topic'), t('سؤال نموذجي', 'Typical question')],
          ['Rendering', t('إيه اللي بيعمل re-render؟ ليه الـ `key` مهم؟', 'What triggers a re-render? Why does `key` matter?')],
          ['Hooks', t('ليه مينفعش hooks جوا `if`؟', 'Why no hooks inside `if`?')],
          ['Effects', t('dependency array، cleanup، race conditions', 'Dependency array, cleanup, race conditions')],
          ['Performance', '`memo`, `useMemo`, `useCallback`, React Compiler'],
          ['State', t('local vs context vs server state vs store', 'Local vs context vs server state vs store')],
        ),
        tip(
          'اذكر "You might not need an effect" لما تتكلم عن derived state — ده من أكتر الحاجات اللي الـ interviewers بيدوروا عليها.',
          'Mention "You might not need an effect" when discussing derived state — interviewers actively look for it.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('إيه هو الـ Virtual DOM والـ reconciliation؟', 'What are the virtual DOM and reconciliation?'),
        a: t('الـ render بيرجع شجرة React elements (objects خفيفة). React بيقارنها بالشجرة السابقة (diffing) بافتراضين: لو نوع الـ element اتغير بيهد الـ subtree ويبنيه من الأول، وفي الـ lists بيستخدم `key` عشان يعرف مين هو مين. بعدين بيعمل commit لأقل تغييرات على الـ DOM الحقيقي. الـ Fiber بيخلي الشغل ده قابل للتقسيم والأولويات (concurrent rendering).', 'Rendering returns a tree of React elements (lightweight objects). React diffs it with the previous tree using two heuristics: a changed element type tears down and rebuilds the subtree, and lists use `key` to match items. It then commits minimal changes to the real DOM. Fiber makes this work interruptible and prioritized (concurrent rendering).'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه استخدام الـ index كـ `key` ممكن يعمل bugs؟', 'Why can using the index as `key` cause bugs?'),
        a: t('لو الـ list اتعملها reorder أو insert في الأول، الـ index بيتنقل لعنصر تاني، فـ React بيعيد استخدام نفس الـ component instance (بالـ state بتاعه وقيمة الـ input غير المتحكم فيها) لعنصر مختلف. النتيجة: input فيه نص العنصر الغلط، أو checkbox متعلم على صف تاني. استخدم id ثابت من الداتا. الـ index مقبول بس لو الـ list ثابتة ومابتتغيرش.', 'If the list is reordered or items are inserted at the start, an index moves to a different item, so React reuses the same component instance (with its state and uncontrolled input value) for a different item. Result: an input showing the wrong text, or a checkbox ticked on the wrong row. Use a stable id from the data. Index is fine only for static lists.'),
        level: 'junior',
        kind: 'debugging',
      },
      {
        q: t('إيه اللي بيعمل re-render لـ component؟', 'What causes a component to re-render?'),
        a: t('1) الـ state بتاعه اتغير (`setState` بقيمة مختلفة حسب `Object.is`). 2) الـ parent عمل re-render — حتى لو الـ props نفسها، إلا لو الـ component ملفوف بـ `memo`. 3) context بيستخدمه اتغيرت قيمته. تغيير الـ props لوحده مش سبب؛ هو نتيجة لـ re-render الـ parent. وتذكر: re-render مش معناه تغيير DOM.', '1) Its state changed (`setState` with a different value per `Object.is`). 2) Its parent re-rendered — even with identical props, unless wrapped in `memo`. 3) A context it consumes changed. Prop changes alone are not a cause; they result from the parent re-rendering. And a re-render does not imply a DOM change.'),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('القول إن الـ component بيعمل re-render بس لما الـ props تتغير', 'Saying components re-render only when props change')],
      },
      {
        q: t('العداد ده بيزيد 1 بس بدل 3. ليه؟', 'This counter increases by 1 instead of 3. Why?'),
        a: t('`count` جوا الـ render ده snapshot ثابت (مثلًا 0)، فالتلات calls بيقولوا `setCount(0 + 1)`. الحل: updater function `setCount(c => c + 1)` اللي بتاخد آخر قيمة في الـ queue. نفس الفكرة سبب الـ stale closures في `setInterval` جوا effect.', '`count` in this render is a fixed snapshot (say 0), so all three calls say `setCount(0 + 1)`. Fix: the updater form `setCount(c => c + 1)`, which receives the latest queued value. The same idea explains stale closures in `setInterval` inside an effect.'),
        level: 'junior',
        kind: 'debugging',
        code: { lang: 'jsx', code: `function Counter() {
  const [count, setCount] = useState(0);
  const addThree = () => {
    setCount(count + 1);
    setCount(count + 1);
    setCount(count + 1);
  };
  // fix: setCount(c => c + 1) three times
  return <button onClick={addThree}>{count}</button>;
}` },
      },
      {
        q: t('ليه الـ hooks لازم تتنادى في نفس الترتيب ومينفعش جوا `if`؟', 'Why must hooks be called in the same order and never inside `if`?'),
        a: t('React بيخزن الـ state بتاع كل hook في list مربوطة بالـ fiber بترتيب الاستدعاء، مش بالاسم. لو hook اتنادى في render ومتنداش في التاني، كل الـ hooks اللي بعده هتاخد state غلط. عشان كده: top level بس، ومن components أو custom hooks. ESLint plugin `rules-of-hooks` بيمسك ده.', 'React stores each hook\'s state in a list on the fiber by call order, not by name. If a hook runs in one render but not the next, every subsequent hook reads the wrong state. Hence: top level only, and only from components or custom hooks. The ESLint `rules-of-hooks` plugin catches this.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('صلّح الـ effect ده: بيعرض نتيجة بحث قديمة أحيانًا.', 'Fix this effect: it sometimes shows stale search results.'),
        a: t('Race condition: request قديم (بطيء) ممكن يرجع بعد الجديد ويكتب فوقه. الحل: cleanup بيلغي الـ request بـ `AbortController` (أو flag `ignore`). وكمان في التطبيقات الحقيقية استخدم مكتبة server state (TanStack Query) بتعمل ده والـ caching لوحدها.', 'A race condition: an older (slower) request can resolve after the newer one and overwrite it. Fix: a cleanup that aborts the request with `AbortController` (or an `ignore` flag). In real apps use a server-state library (TanStack Query) that handles this plus caching.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'jsx', code: `useEffect(() => {
  const ac = new AbortController();
  fetch(\`/api/search?q=\${encodeURIComponent(q)}\`, { signal: ac.signal })
    .then((r) => r.json())
    .then(setResults)
    .catch((e) => { if (e.name !== 'AbortError') setError(e); });
  return () => ac.abort();
}, [q]);` },
        followUps: [t('ليه الـ effect بيتنفذ مرتين في الـ development؟', 'Why does the effect run twice in development?')],
      },
      {
        q: t('`useMemo` و `useCallback` و `memo` — إمتى فعلًا مفيدين؟', '`useMemo`, `useCallback` and `memo` — when are they actually useful?'),
        a: t('`memo` بيخلي الـ component يتجاهل re-render لو الـ props متساوية shallow. ده مايشتغلش لو بتبعتله object أو function جديدة كل render — هنا ييجي `useMemo`/`useCallback` يثبتوا الـ reference. كمان `useMemo` لحسابات تقيلة فعلًا. استخدامهم في كل مكان بيزود complexity من غير فايدة. React Compiler (React 19) بيعمل الـ memoization ده تلقائيًا.', '`memo` lets a component skip re-rendering when props are shallowly equal. It fails if you pass a new object or function each render — that is where `useMemo`/`useCallback` stabilize references. `useMemo` also helps for genuinely expensive computations. Using them everywhere adds complexity for nothing. The React Compiler (React 19 era) applies this memoization automatically.'),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('`useCallback` على كل handler من غير `memo` على الـ child', '`useCallback` on every handler without `memo` on the child')],
      },
      {
        q: t('Derived state: الكود ده فيه إيه غلط؟', 'Derived state: what is wrong with this code?'),
        a: t('الـ `fullName` ممكن يتحسب في الـ render مباشرة. الـ effect هنا بيعمل render زيادة (render بقيمة قديمة ← effect ← setState ← render تاني) وبيفتح باب لـ bugs التزامن. القاعدة: لو تقدر تحسبها من props/state، احسبها؛ ولو غالية `useMemo`.', '`fullName` can be computed during render. The effect causes an extra render (stale value render → effect → setState → second render) and invites sync bugs. Rule: if it can be computed from props/state, compute it; if expensive, `useMemo`.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'jsx', code: `// Bad
const [fullName, setFullName] = useState('');
useEffect(() => setFullName(first + ' ' + last), [first, last]);
// Good
const fullName = first + ' ' + last;` },
      },
      {
        q: t('Context vs Redux/Zustand vs TanStack Query — إمتى تستخدم كل واحد؟', 'Context vs Redux/Zustand vs TanStack Query — when to use each?'),
        a: t('الـ server state (داتا من الـ API) مكانها TanStack Query أو SWR: caching، refetch، dedupe، invalidation. الـ Context مش state manager؛ هو dependency injection — كويس لقيم بتتغير قليل (theme، user، locale)، وأي تغيير بيعمل re-render لكل الـ consumers. للـ client state المعقد المشترك اللي بيتغير كتير: Zustand (بسيط، selectors) أو Redux Toolkit (structure، devtools، فرق كبيرة). والـ URL نفسه state للـ filters.', 'Server state (API data) belongs in TanStack Query or SWR: caching, refetching, dedupe, invalidation. Context is not a state manager; it is dependency injection — good for rarely changing values (theme, user, locale), and every change re-renders all consumers. For complex, frequently changing shared client state: Zustand (simple, selectors) or Redux Toolkit (structure, devtools, large teams). And the URL itself is state for filters.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إيه الجديد في React 19 اللي يهمك في الشغل؟', 'What is new in React 19 that matters day to day?'),
        a: t('الـ Actions: `useActionState` و `useFormStatus` و `<form action={fn}>` بيبسطوا الـ pending/error state للفورمز. `useOptimistic` للـ optimistic UI. الـ `use()` لقراءة promise أو context (حتى جوا شروط). `ref` بقى prop عادي (مفيش `forwardRef`). دعم الـ metadata (`<title>`) جوا الـ components. والـ Server Components بقوا stable للـ frameworks زي Next.js.', 'Actions: `useActionState`, `useFormStatus` and `<form action={fn}>` simplify form pending/error state. `useOptimistic` for optimistic UI. `use()` to read a promise or context (even conditionally). `ref` is a regular prop (no `forwardRef`). Document metadata (`<title>`) inside components. Server Components are stable for frameworks like Next.js.'),
        level: 'advanced',
        kind: 'concept',
      },
      {
        q: t('Dashboard بطيء: كل ما تكتب في input الـ filter الصفحة كلها بتهنج. هتعمل إيه؟', 'A slow dashboard: typing in the filter input freezes the whole page. What do you do?'),
        a: t('1) قيس بـ React DevTools Profiler: مين بيعمل render وليه. 2) نزّل الـ state لتحت (state colocation) عشان الكتابة ماتعملش render للصفحة كلها. 3) `useDeferredValue` أو `startTransition` عشان الـ input يفضل سريع والليستة تتحدث بأولوية أقل. 4) virtualization للـ tables الكبيرة (TanStack Virtual). 5) `memo` للـ rows التقيلة مع props ثابتة. 6) لو الفلترة غالية: اعملها في Web Worker أو السيرفر.', '1) Measure with the React DevTools Profiler: who renders and why. 2) Move state down (colocation) so typing does not re-render the whole page. 3) `useDeferredValue` or `startTransition` so the input stays responsive while the list updates at lower priority. 4) Virtualize large tables (TanStack Virtual). 5) `memo` heavy rows with stable props. 6) If filtering is expensive: move it to a Web Worker or the server.'),
        level: 'advanced',
        kind: 'scenario',
        code: { lang: 'jsx', code: `const [filter, setFilter] = useState('');
const deferred = useDeferredValue(filter);
const rows = useMemo(() => filterRows(data, deferred), [data, deferred]);
return (<>
  <input value={filter} onChange={(e) => setFilter(e.target.value)} />
  <Table rows={rows} stale={filter !== deferred} />
</>);` },
      },
    ],
    related: ['react', 'nextjs', 'interview-prep-nextjs', 'interview-prep-javascript'],
    realWorld: [
      t('أغلب مشاكل React في الـ production: effects مالهاش لازمة، race conditions في الـ fetching، و renders زيادة في الـ tables الكبيرة.', 'Most production React issues: unnecessary effects, fetching race conditions, and excess renders in large tables.'),
    ],
  },
];
export default lessons;
