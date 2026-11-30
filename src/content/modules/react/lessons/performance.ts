import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'react-performance',
  title: t('الأداء في React: memo و useMemo و useCallback و Concurrent rendering', 'React Performance: memo, useMemo, useCallback and Concurrent Rendering'),
  summary: t(
    'إمتى React بيبطأ وإزاي تقيس، `React.memo` و `useMemo` و `useCallback` وإمتى ملهمش لازمة، الـ React Compiler، `useTransition` و `useDeferredValue`، و code splitting بـ `lazy`.',
    'When React gets slow and how to measure, `React.memo`, `useMemo` and `useCallback` and when they are pointless, the React Compiler, `useTransition` and `useDeferredValue`, and code splitting with `lazy`.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('الـ Rendering والأداء', 'Rendering and Performance'),
  prerequisites: ['react-rendering', 'react-custom-hooks'],
  objectives: [
    t('تستخدم React DevTools Profiler عشان تلاقي الـ renders المكلفة', 'Use the React DevTools Profiler to find costly renders'),
    t('تطبق `memo` و `useMemo` و `useCallback` صح ومع بعض', 'Apply `memo`, `useMemo` and `useCallback` correctly and together'),
    t('تفهم الـ React Compiler بيغير إيه', 'Understand what the React Compiler changes'),
    t('تستخدم `useTransition` و `useDeferredValue` عشان الـ UI يفضل responsive', 'Use `useTransition` and `useDeferredValue` to keep the UI responsive'),
    t('تعمل code splitting بـ `lazy` و `Suspense`', 'Code-split with `lazy` and `Suspense`'),
  ],
  sections: [
    sec('measure', t('قيس الأول', 'Measure first'), [
      p(
        "زي ما شفنا في [[react-rendering]]، الـ re-render مش وحش في حد ذاته — React سريع، والـ commit بيلمس الـ DOM اللي اتغير بس. المشكلة لما render واحد ياخد وقت ملحوظ (أكتر من ~16ms لفريم سلس) أو يحصل مئات المرات. عشان كده: **قيس قبل ما تحسن**.",
        "As we saw in [[react-rendering]], a re-render is not bad by itself — React is fast and commits only touch changed DOM. The problem is when one render takes noticeable time (over ~16ms for a smooth frame) or happens hundreds of times. So: **measure before optimizing**.",
      ),
      ul(
        ["React DevTools → Profiler → Record → اعمل التفاعل → Stop. الـ flamegraph بيوضح كل component أخد كام ms وليه اتعمله render (فعّل \"Record why each component rendered\").", "React DevTools → Profiler → Record → perform the interaction → Stop. The flamegraph shows each component's ms and why it rendered (enable \"Record why each component rendered\")."],
        ["\"Highlight updates when components render\" بيلوّن الـ components وهي بتعمل render — بيكشف الـ renders اللي مالهاش لازمة.", "\"Highlight updates when components render\" flashes components as they render — revealing unnecessary renders."],
        ["Chrome Performance panel للـ long tasks و layout. التفاصيل العامة في [[fe-arch]].", "Chrome Performance panel for long tasks and layout. General details in [[fe-arch]]."],
      ),
      tip(
        "قبل أي memo جرّب الحلين الأرخص: **انقل الـ state لتحت** (لأقرب component بيستخدمه)، أو **ارفع المحتوى لفوق** (باصي الـ children التقيلة كـ `children` prop فما تتعملش render مع الـ state).",
        "Before any memo try the two cheaper fixes: **move state down** (to the nearest component using it), or **lift content up** (pass heavy children as the `children` prop so they do not re-render with the state).",
      ),
      code('tsx', `
        // children are created by the parent of ScrollTracker, so they don't re-render on scroll
        function ScrollTracker({ children }: { children: React.ReactNode }) {
          const [y, setY] = useState(0);
          useEffect(() => {
            const onScroll = () => setY(window.scrollY);
            window.addEventListener('scroll', onScroll, { passive: true });
            return () => window.removeEventListener('scroll', onScroll);
          }, []);
          return <div><ProgressBar value={y} />{children}</div>;
        }

        <ScrollTracker><ExpensiveArticle /></ScrollTracker>
      `, {
        notes: [[12, 'الـ `ExpensiveArticle` element اتعمل برّه، فالـ reference ثابت ومش بيتعمله render مع كل scroll.', 'The `ExpensiveArticle` element is created outside, so its reference is stable and it skips re-rendering on scroll.']],
      }),
    ]),
    sec('memo', t('`memo` و `useMemo` و `useCallback`', '`memo`, `useMemo` and `useCallback`'), [
      table(
        ['API', t('بيعمل cache لـ', 'Caches'), t('استخدامه الأساسي', 'Main use')],
        ['`memo(Component)`', t('نتيجة render الـ component', 'A component\'s render result'), t('تخطي render لو الـ props متساوية (shallow)', 'Skip render when props are shallow-equal')],
        ['`useMemo(fn, deps)`', t('قيمة محسوبة', 'A computed value'), t('حساب تقيل، أو تثبيت object/array', 'Expensive calculation, or stabilizing an object/array')],
        ['`useCallback(fn, deps)`', t('الـ function نفسها', 'The function itself'), t('تثبيت callback بيتبعت لـ memo child أو dependency', 'Stabilizing a callback passed to a memo child or used as a dependency')],
      ),
      code('tsx', `
        const ProductCard = memo(function ProductCard({ product, onAdd }: { product: Product; onAdd: (id: string) => void }) {
          return (
            <article>
              <h3>{product.name}</h3>
              <button onClick={() => onAdd(product.id)}>Add</button>
            </article>
          );
        });

        function Catalog({ products, filter }: { products: Product[]; filter: string }) {
          const { add } = useCart();
          const [sort, setSort] = useState<'price' | 'name'>('name');

          const visible = useMemo(
            () => products.filter(p => p.name.includes(filter)).sort(by(sort)),
            [products, filter, sort],
          );
          const handleAdd = useCallback((id: string) => add(id, 1), [add]);

          return visible.map(p => <ProductCard key={p.id} product={p} onAdd={handleAdd} />);
        }
      `, {
        notes: [
          [1, '`memo` بيقارن كل prop بـ `Object.is`.', '`memo` compares each prop with `Object.is`.'],
          [14, 'الـ filter+sort لـ آلاف المنتجات يستاهل `useMemo`.', 'Filter+sort over thousands of products is worth `useMemo`.'],
          [18, 'من غير `useCallback` الـ `handleAdd` جديد كل render → كل الكروت بتعمل render رغم الـ memo.', 'Without `useCallback`, `handleAdd` is new each render → every card re-renders despite memo.'],
        ],
      }),
      mistake(
        "`memo` على component وبعدين تباصي له `style={{ color: 'red' }}` أو `onClick={() => ...}` inline. الـ object/function جديد كل مرة فالـ memo بيفشل دايمًا — بقيت دافع تمن المقارنة من غير مكسب.",
        "Wrapping a component in `memo`, then passing `style={{ color: 'red' }}` or `onClick={() => ...}` inline. The object/function is new each time, so memo always fails — you pay for the comparison with no gain.",
      ),
      warn(
        "`useMemo` و `useCallback` مش ضمانات semantic — React ممكن يرمي الـ cache. استخدمهم للأداء بس، مش عشان صحة المنطق (لو منطقك بيقع من غيرهم فيه bug).",
        "`useMemo` and `useCallback` are not semantic guarantees — React may discard the cache. Use them for performance only, not correctness (if logic breaks without them, there is a bug).",
      ),
    ]),
    sec('compiler', t('الـ React Compiler', 'The React Compiler'), [
      version(
        "الـ React Compiler (v1.0 stable في أكتوبر 2025) بيشتغل مع React 17+ وبيبقى أحسن مع React 19. بيتفعل كـ Babel/SWC plugin، و Next.js 16 و Vite templates بيدعموه.",
        "The React Compiler (v1.0 stable in October 2025) works with React 17+ and best with React 19. It is enabled as a Babel/SWC plugin, supported by Next.js 16 and Vite templates.",
      ),
      p(
        "الـ compiler بيحلل الكود وقت الـ build ويضيف memoization تلقائي على مستوى أدق من اللي بتعمله بإيدك (حتى JSX جزئي جوه component). يعني أغلب `memo`/`useMemo`/`useCallback` اليدوية مش هتحتاجها في الكود الجديد. الشرط: كودك يلتزم بـ Rules of React (pure render، ما تعدلش props/state مباشرة).",
        "The compiler analyzes code at build time and inserts automatic memoization more granular than manual work (even partial JSX within a component). Most manual `memo`/`useMemo`/`useCallback` becomes unnecessary in new code. The condition: your code follows the Rules of React (pure render, no direct props/state mutation).",
      ),
      code('tsx', `
        // what you write
        function Catalog({ products, filter }) {
          const visible = products.filter(p => p.name.includes(filter));
          return <List items={visible} onSelect={id => track(id)} />;
        }
        // the compiler effectively caches \`visible\` on [products, filter]
        // and keeps the onSelect callback + <List> element stable between renders
      `),
      info(
        "`eslint-plugin-react-hooks` (v6+) فيه rules بتاعة الـ compiler بتنبهك للكود اللي بيكسر الـ Rules of React — فعّلها حتى لو مش مستخدم الـ compiler.",
        "`eslint-plugin-react-hooks` (v6+) includes compiler rules flagging code that breaks the Rules of React — enable them even without the compiler.",
      ),
    ]),
    sec('concurrent', t('Concurrent rendering: `useTransition` و `useDeferredValue`', 'Concurrent rendering: `useTransition` and `useDeferredValue`'), [
      p(
        "من React 18، الـ rendering بقى **interruptible**: React يقدر يبدأ render، يوقفه عشان حاجة أهم (المستخدم بيكتب)، ويكمل بعدين. إنت بتقول لـ React أنهي update **مستعجل** (الكتابة في input) وأنهي **ممكن يستنى** (تحديث list كبيرة).",
        "Since React 18, rendering is **interruptible**: React can start a render, pause it for something more important (the user typing), and resume later. You tell React which updates are **urgent** (typing in an input) and which **can wait** (refreshing a big list).",
      ),
      diagram(`
        sequenceDiagram
          participant U as User
          participant R as React
          U->>R: type "a" - urgent
          R->>R: update input immediately
          R->>R: start transition render of 5000 rows
          U->>R: type "b" - urgent
          R->>R: interrupt stale render, update input
          R->>R: restart transition with "ab"
          R-->>U: commit list once idle
      `),
      code('tsx', `
        function TabSwitcher() {
          const [tab, setTab] = useState<'about' | 'posts'>('about');
          const [isPending, startTransition] = useTransition();
          return (
            <>
              <nav style={{ opacity: isPending ? 0.6 : 1 }}>
                <button onClick={() => startTransition(() => setTab('about'))}>About</button>
                <button onClick={() => startTransition(() => setTab('posts'))}>Posts (slow)</button>
              </nav>
              {tab === 'posts' ? <SlowPosts /> : <About />}
            </>
          );
        }

        function Search({ items }: { items: Item[] }) {
          const [query, setQuery] = useState('');
          const deferred = useDeferredValue(query);
          const results = useMemo(() => filterItems(items, deferred), [items, deferred]);
          return (
            <>
              <input value={query} onChange={e => setQuery(e.target.value)} />
              <ResultsList items={results} stale={query !== deferred} />
            </>
          );
        }
      `, {
        notes: [
          [7, '`startTransition` بيعلّم الـ update ده low-priority — الضغط على tab تاني بيلغي الـ render القديم.', '`startTransition` marks the update low-priority — clicking another tab abandons the stale render.'],
          [6, '`isPending` يخليك تعرض feedback من غير ما تخفي المحتوى الحالي.', '`isPending` lets you show feedback without hiding current content.'],
          [17, '`useDeferredValue` لما مش إنت اللي بتعمل الـ setState (القيمة جاية prop مثلًا).', '`useDeferredValue` when you do not own the setState (e.g. the value comes as a prop).'],
          [18, 'لازم الـ list تكون memoized عشان الـ render بالقيمة القديمة يبقى رخيص.', 'The list must be memoized so rendering with the old value is cheap.'],
        ],
      }),
      table(
        ['', '`useTransition`', '`useDeferredValue`'],
        [t('بتلف إيه', 'What you wrap'), t('الـ setState', 'The setState call'), t('القيمة', 'The value')],
        [t('إمتى', 'When'), t('إنت مالك الـ update', 'You own the update'), t('القيمة جاية من برّه', 'The value comes from elsewhere')],
        ['pending', '`isPending`', '`value !== deferred`'],
      ),
      warn(
        "الـ transitions مش بتخلي الكود أسرع — بتخلي الـ UI responsive وهو بيشتغل. ومينفعش تستخدمها للـ controlled input نفسه (الكتابة لازم تفضل urgent).",
        "Transitions do not make code faster — they keep the UI responsive while it works. And never use them for the controlled input itself (typing must stay urgent).",
      ),
    ]),
    sec('splitting', t('Code splitting بـ `lazy`', 'Code splitting with `lazy`'), [
      code('tsx', `
        import { lazy, Suspense } from 'react';

        const AdminDashboard = lazy(() => import('./admin/AdminDashboard'));
        const MarkdownEditor = lazy(() => import('./MarkdownEditor'));

        export function App() {
          return (
            <Suspense fallback={<PageSkeleton />}>
              <Routes>
                <Route path="/admin/*" element={<AdminDashboard />} />
              </Routes>
            </Suspense>
          );
        }
      `, {
        notes: [
          [3, '`lazy` لازم يتعرف **برّه** الـ component — جوه هيعمل component جديد كل render ويضيع الـ state.', '`lazy` must be declared **outside** components — inside, it creates a new component each render and loses state.'],
          [8, '`Suspense` بيعرض الـ fallback لحد ما الـ chunk ينزل. التفاصيل في [[react-suspense-errors]].', '`Suspense` shows the fallback until the chunk loads. Details in [[react-suspense-errors]].'],
        ],
      }),
      best(
        "خطة الأداء في React: (1) قيس بالـ Profiler، (2) colocate state و children-as-props، (3) virtualize الـ lists الطويلة، (4) memo في الأماكن اللي الـ Profiler أثبتها — أو فعّل الـ Compiler، (5) transitions للـ updates التقيلة، (6) lazy للـ routes والـ components التقيلة.",
        "A React performance plan: (1) measure with the Profiler, (2) colocate state and use children-as-props, (3) virtualize long lists, (4) memoize where the Profiler proves it — or enable the Compiler, (5) transitions for heavy updates, (6) lazy-load routes and heavy components.",
      ),
      tip(
        "الـ Context بيعمل re-render لكل الـ consumers لما الـ value يتغير. قسّم الـ contexts (state منفصل عن dispatch)، و `useMemo` للـ value object، أو استخدم store بـ selectors (شوف [[react-state-management]]).",
        "Context re-renders every consumer when its value changes. Split contexts (state separate from dispatch), `useMemo` the value object, or use a store with selectors (see [[react-state-management]]).",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`memo(Card)` بيعمل render كل مرة رغم إن الـ data ما اتغيرتش. ليه غالبًا؟', '`memo(Card)` renders every time though data did not change. Most likely why?'),
      options: [t('callback أو object inline بيتعمل جديد كل render', 'An inline callback or object is recreated each render'), t('`memo` بيشتغل في production بس', '`memo` only works in production'), t('لازم `key`', 'It needs a `key`')],
      answer: 0,
      explanation: t('الـ shallow compare بيلاقي reference جديد.', 'The shallow compare sees a new reference.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إمتى تفضّل `useDeferredValue` على `useTransition`؟', 'When do you prefer `useDeferredValue` over `useTransition`?'),
      options: [t('لما القيمة جاية prop ومش إنت اللي بتعمل setState', 'When the value comes as a prop and you do not own the setState'), t('للـ controlled input', 'For the controlled input'), t('للـ data fetching', 'For data fetching')],
      answer: 0,
      explanation: t('الـ transition محتاج تلف الـ setState نفسه.', 'A transition requires wrapping the setState itself.'),
      difficulty: 'advanced',
    },
    {
      q: t('إيه شرط الـ React Compiler عشان يشتغل صح؟', 'What does the React Compiler require to work correctly?'),
      options: [t('الالتزام بالـ Rules of React', 'Following the Rules of React'), t('class components', 'Class components'), t('TypeScript', 'TypeScript')],
      answer: 0,
      explanation: t('render نقي ومن غير mutation.', 'Pure render without mutation.'),
      difficulty: 'intermediate',
    },
    {
      q: t('فين تعرّف `lazy(() => import(...))`؟', 'Where do you declare `lazy(() => import(...))`?'),
      options: [t('في الـ module scope برّه أي component', 'At module scope outside any component'), t('جوه `useEffect`', 'Inside `useEffect`'), t('جوه الـ render', 'Inside render')],
      answer: 0,
      explanation: t('جوه الـ render بيعمل component جديد كل مرة.', 'Inside render it creates a new component each time.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('حسّن صفحة فلترة', 'Optimize a filtering page'),
      difficulty: 'advanced',
      requirements: [
        t('صفحة فيها input بحث و list من 3,000 `<UserRow>`؛ الكتابة بتقطّع', 'A page with a search input and 3,000 `<UserRow>`s; typing stutters'),
        t('كل `UserRow` بياخد `onSelect={() => select(u.id)}`', 'Each `UserRow` receives `onSelect={() => select(u.id)}`'),
        t('حسّنها من غير ما تغيّر السلوك', 'Optimize without changing behavior'),
      ],
      hints: [t('`useDeferredValue` + `memo` + callback ثابت بياخد id', '`useDeferredValue` + `memo` + a stable id-taking callback')],
      solution: {
        lang: 'tsx',
        code: `const UserRow = memo(function UserRow({ user, onSelect }: { user: User; onSelect: (id: string) => void }) {
  return <li onClick={() => onSelect(user.id)}>{user.name}</li>;
});

const UserList = memo(function UserList({ users, onSelect }: { users: User[]; onSelect: (id: string) => void }) {
  return <ul>{users.map(u => <UserRow key={u.id} user={u} onSelect={onSelect} />)}</ul>;
});

export function UsersPage({ users }: { users: User[] }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(
    () => users.filter(u => u.name.toLowerCase().includes(deferredQuery.toLowerCase())),
    [users, deferredQuery],
  );
  const onSelect = useCallback((id: string) => setSelected(id), []);

  return (
    <>
      <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search" />
      <div style={{ opacity: query !== deferredQuery ? 0.6 : 1 }}>
        <UserList users={filtered} onSelect={onSelect} />
      </div>
      {selected && <UserDetails id={selected} />}
    </>
  );
}`,
      },
      explanation: t(
        'الكتابة فورية لأن الـ list بتتعمل render بالقيمة المؤجلة. `UserList` memoized فلما `query` بس يتغير مش بيتعمل render. والـ callback ثابت بياخد id بدل closure لكل صف. لو الـ 3,000 لسه تقيلة → virtualization.',
        'Typing is instant because the list renders with the deferred value. `UserList` is memoized so a `query`-only change skips it. The stable callback takes an id instead of a per-row closure. If 3,000 rows are still heavy → virtualization.',
      ),
    },
  ],
  interview: [
    {
      q: t('إمتى تستخدم `useMemo` و `useCallback`؟', 'When do you use `useMemo` and `useCallback`?'),
      a: t(
        "بعد ما الـ Profiler يثبت مشكلة: `useMemo` لحساب تقيل أو لتثبيت object بيتبعت لـ memo child أو dependency؛ `useCallback` لتثبيت function بتروح لـ memo child أو effect. مش لكل حاجة لأن ليهم تكلفة. ومع الـ React Compiler أغلبهم مش لازم.",
        "After the Profiler proves a problem: `useMemo` for heavy calculations or to stabilize an object passed to a memo child or dependency; `useCallback` to stabilize a function given to a memo child or effect. Not everywhere, since they have a cost. With the React Compiler most become unnecessary.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إيه علاقة ده بالـ referential equality؟', 'How does this relate to referential equality?')],
    },
    {
      q: t('اشرح concurrent rendering.', 'Explain concurrent rendering.'),
      a: t(
        "React 18+ يقدر يحضّر أكتر من نسخة UI ويقاطع render جاري. بـ `useTransition`/`useDeferredValue` بتعلّم updates كـ non-urgent فـ React يخدم الـ urgent (الكتابة، الضغط) الأول ويرمي الـ renders القديمة. ده نفس الأساس اللي Suspense و streaming SSR مبنيين عليه.",
        "React 18+ can prepare multiple UI versions and interrupt an in-progress render. With `useTransition`/`useDeferredValue` you mark updates non-urgent so React serves urgent ones (typing, clicks) first and discards stale renders. Suspense and streaming SSR build on the same foundation.",
      ),
      level: 'advanced',
      kind: 'concept',
    },
    {
      q: t('Context بيعمل re-render لكل التطبيق. هتعمل إيه؟', 'A context re-renders the whole app. What do you do?'),
      a: t(
        "أقسم الـ context حسب معدل التغيير، أعمل `useMemo` للـ value، أفصل الـ dispatch عن الـ state، أنزّل الـ provider لأقرب مكان محتاجه، ولو state بيتغير كتير أستخدم Zustand/Redux بـ selectors عشان كل component يشترك في الجزء بتاعه بس.",
        "Split contexts by change frequency, `useMemo` the value, separate dispatch from state, push the provider down to where it is needed, and for frequently changing state use Zustand/Redux with selectors so each component subscribes only to its slice.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['react-rendering', 'react-suspense-errors', 'react-state-management', 'fe-arch', 'angular'],
  realWorld: [
    t('Dashboards فيها filters و charts بتستخدم transitions عشان الفلترة ما تهنّجش.', 'Dashboards with filters and charts use transitions so filtering never freezes.'),
    t('Meta بتشغّل الـ React Compiler على Instagram و Facebook.', 'Meta runs the React Compiler on Instagram and Facebook.'),
    t('Route-based code splitting بيقلل الـ initial JS في أغلب الـ SPAs.', 'Route-based code splitting cuts initial JS in most SPAs.'),
  ],
};

export default lesson;
