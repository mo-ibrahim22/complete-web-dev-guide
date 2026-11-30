import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'fe-arch-rendering-optimization',
  title: t('تحسين الـ Rendering: memoization و virtualization و الـ main thread', 'Rendering Optimization: Memoization, Virtualization and the Main Thread'),
  summary: t(
    'إزاي تخلي الواجهة سريعة الاستجابة: تقليل الـ re-renders (memoization وتقسيم الـ state)، الـ virtualization للقوائم الطويلة، تجنب layout thrashing، وتقسيم الشغل التقيل عن الـ main thread.',
    'How to keep the UI responsive: reducing re-renders (memoization and state colocation), virtualizing long lists, avoiding layout thrashing, and moving heavy work off the main thread.',
  ),
  difficulty: 'advanced',
  minutes: 20,
  group: t('الأداء', 'Performance'),
  prerequisites: ['fe-arch-state-management', 'fe-arch-bundle-optimization'],
  objectives: [
    t('تفهم الـ rendering pipeline في المتصفح وفي الـ framework', 'Understand the rendering pipeline in the browser and the framework'),
    t('تقلل الـ re-renders بـ colocation و memoization في المكان الصح', 'Cut re-renders with colocation and well-placed memoization'),
    t('تطبق virtualization على list فيها آلاف العناصر', 'Virtualize a list with thousands of items'),
    t('تتجنب الـ long tasks و layout thrashing', 'Avoid long tasks and layout thrashing'),
  ],
  sections: [
    sec('pipeline', t('طبقتين من الـ rendering', 'Two layers of rendering'), [
      p(
        "فيه rendering على مستويين: **الـ framework** (React/Angular بيحسب الـ UI الجديد ويقارنه) و **المتصفح** (Style → Layout → Paint → Composite). المشكلة ممكن تبقى في أي واحد فيهم. الهدف: كل تفاعل يخلص في أقل من ~100ms، يعني الـ main thread ما يتحجزش في task أطول من 50ms.",
        "Rendering happens at two levels: the **framework** (React/Angular computes the new UI and diffs it) and the **browser** (Style → Layout → Paint → Composite). The bottleneck can be in either. The goal: every interaction completes in under ~100ms, i.e. no main-thread task longer than 50ms.",
      ),
      diagram(`
        flowchart LR
          S["State change"] --> R["Framework render + diff"]
          R --> DOM["DOM mutations"]
          DOM --> ST["Style"] --> L["Layout"] --> P["Paint"] --> C["Composite"]
      `),
      table(
        [t('بتغيّر', 'You change'), t('المتصفح بيعمل', 'Browser runs'), t('التكلفة', 'Cost')],
        ['`width`, `top`, `font-size`', 'Layout + Paint + Composite', t('عالية', 'High')],
        ['`color`, `background`', 'Paint + Composite', t('متوسطة', 'Medium')],
        ['`transform`, `opacity`', 'Composite', t('قليلة (GPU)', 'Low (GPU)')],
      ),
    ]),
    sec('rerenders', t('تقليل الـ re-renders', 'Reducing re-renders'), [
      p(
        "قبل الـ memoization، الحل الأرخص: **حط الـ state أقرب حاجة للمكان اللي بيستخدمه** (colocation). لو الـ input بتاع البحث state في الـ page، كل حرف بيعمل re-render للصفحة كلها. انقله لـ component صغير.",
        "Before memoization, the cheapest fix: **put state as close as possible to where it is used** (colocation). If the search input's state lives in the page, every keystroke re-renders the whole page. Move it into a small component.",
      ),
      code('tsx', `
        // before: every keystroke re-renders <ExpensiveChart/> too
        function Page() {
          const [q, setQ] = useState('');
          return (<><input value={q} onChange={e => setQ(e.target.value)} /><ExpensiveChart /></>);
        }

        // after: state is colocated; the chart never re-renders on typing
        function SearchBox() {
          const [q, setQ] = useState('');
          return <input value={q} onChange={e => setQ(e.target.value)} />;
        }
        function Page() {
          return (<><SearchBox /><ExpensiveChart /></>);
        }
      `, {
        notes: [[9, 'الـ state بقى جوه الـ SearchBox بس، فالـ re-render محصور فيه.', 'State now lives only in SearchBox, so re-renders stay contained.']],
      }),
      code('tsx', `
        const Row = memo(function Row({ item, onSelect }: { item: Item; onSelect: (id: string) => void }) {
          return <li onClick={() => onSelect(item.id)}>{item.name}</li>;
        });

        function List({ items }: { items: Item[] }) {
          const [selected, setSelected] = useState<string | null>(null);
          const onSelect = useCallback((id: string) => setSelected(id), []);
          const sorted = useMemo(() => [...items].sort((a, b) => a.name.localeCompare(b.name)), [items]);
          return <ul>{sorted.map(i => <Row key={i.id} item={i} onSelect={onSelect} />)}</ul>;
        }
      `, {
        notes: [
          [1, '`memo` بيتخطى الـ render لو الـ props متساوية (shallow).', '`memo` skips rendering when props are shallow-equal.'],
          [7, 'من غير `useCallback` الـ function بتتعمل جديدة كل render فالـ memo ملوش لازمة.', 'Without `useCallback` the function is recreated each render, defeating memo.'],
          [8, '`useMemo` للحسابات التقيلة، مش لكل حاجة.', '`useMemo` for expensive computations, not everything.'],
        ],
      }),
      tip(
        "الـ React Compiler (React 19 ecosystem) بيعمل الـ memoization ده تلقائيًا وقت الـ build. وفي Angular الـ signals + OnPush بيوصلوا لنفس النتيجة (شوف [[angular]]).",
        "The React Compiler (React 19 ecosystem) applies this memoization automatically at build time. In Angular, signals + OnPush achieve the same result (see [[angular]]).",
      ),
      mistake(
        "لف كل component بـ `memo` وكل function بـ `useCallback` من غير قياس. الـ comparison نفسه ليه تكلفة، والكود بيبقى أصعب. استخدم React DevTools Profiler (\"Highlight updates\") الأول.",
        "Wrapping every component in `memo` and every function in `useCallback` without measuring. Comparisons cost too, and code gets harder. Use the React DevTools Profiler (\"Highlight updates\") first.",
      ),
    ]),
    sec('virtualization', t('الـ Virtualization للقوائم الطويلة', 'Virtualizing long lists'), [
      p(
        "10,000 صف = 10,000 DOM node (وأكتر). حتى لو الـ framework سريع، المتصفح هيتعب في الـ layout والذاكرة. الـ virtualization بيرندر الصفوف الظاهرة بس (+ buffer صغير) وبيحرّكهم مع الـ scroll.",
        "10,000 rows = 10,000+ DOM nodes. Even with a fast framework, the browser struggles with layout and memory. Virtualization renders only visible rows (plus a small buffer) and recycles them as you scroll.",
      ),
      code('tsx', `
        import { useVirtualizer } from '@tanstack/react-virtual';

        function OrdersList({ orders }: { orders: Order[] }) {
          const parentRef = useRef<HTMLDivElement>(null);
          const v = useVirtualizer({ count: orders.length, getScrollElement: () => parentRef.current, estimateSize: () => 48, overscan: 8 });

          return (
            <div ref={parentRef} style={{ height: 600, overflow: 'auto' }}>
              <div style={{ height: v.getTotalSize(), position: 'relative' }}>
                {v.getVirtualItems().map(row => (
                  <div key={row.key} style={{ position: 'absolute', top: 0, height: row.size, transform: \`translateY(\${row.start}px)\`, width: '100%' }}>
                    {orders[row.index].customer} — {orders[row.index].total}
                  </div>
                ))}
              </div>
            </div>
          );
        }
      `, {
        notes: [
          [5, '`overscan` بيرندر صفوف زيادة برّه الشاشة عشان الـ scroll السريع ما يبانش فاضي.', '`overscan` renders extra off-screen rows so fast scrolling never shows blanks.'],
          [9, 'الـ container بطول القايمة الكاملة عشان الـ scrollbar يبقى صح.', 'The inner container has the full list height so the scrollbar is accurate.'],
          [11, '`transform` بدل `top` عشان الـ composite بس.', '`transform` instead of `top` keeps it composite-only.'],
        ],
      }),
      tip(
        "بديل CSS بسيط: `content-visibility: auto; contain-intrinsic-size: 48px;` على كل section طويل — المتصفح بيتخطى rendering العناصر برّه الشاشة.",
        "A simple CSS alternative: `content-visibility: auto; contain-intrinsic-size: 48px;` on long sections — the browser skips rendering off-screen elements.",
      ),
    ]),
    sec('main-thread', t('حماية الـ main thread', 'Protecting the main thread'), [
      code('javascript', `
        // layout thrashing: read/write interleaved forces layout N times
        for (const el of items) {
          el.style.height = el.offsetWidth / 2 + 'px';   // read then write, each iteration
        }

        // fixed: batch reads, then batch writes
        const widths = items.map(el => el.offsetWidth);
        items.forEach((el, i) => { el.style.height = widths[i] / 2 + 'px'; });
      `, {
        notes: [
          [3, 'كل `offsetWidth` بعد write بيجبر المتصفح يعمل layout فوري (forced reflow).', 'Each `offsetWidth` after a write forces an immediate layout (forced reflow).'],
          [7, 'قراية كلها الأول → layout واحد.', 'All reads first → a single layout.'],
        ],
      }),
      code('javascript', `
        // split a long task so the browser can handle input between chunks
        async function processAll(rows) {
          for (let i = 0; i < rows.length; i++) {
            process(rows[i]);
            if (i % 500 === 0) await (globalThis.scheduler?.yield?.() ?? new Promise(r => setTimeout(r)));
          }
        }

        // or move it off the main thread entirely
        const worker = new Worker(new URL('./parse.worker.js', import.meta.url), { type: 'module' });
        worker.postMessage(csvText);
        worker.onmessage = e => setRows(e.data);
      `, {
        notes: [
          [5, '`scheduler.yield()` بيدّي فرصة للمتصفح يعالج الـ clicks — بيحسن INP.', '`scheduler.yield()` lets the browser handle clicks — improving INP.'],
          [10, 'Web Worker لـ parsing أو حسابات تقيلة — الـ UI يفضل سلس.', 'A Web Worker for parsing or heavy computation — the UI stays smooth.'],
        ],
      }),
      ul(
        ["في React: `useTransition` و `useDeferredValue` بيخلوا الـ update التقيل low-priority فالكتابة تفضل سريعة.", "In React: `useTransition` and `useDeferredValue` mark heavy updates low-priority so typing stays snappy."],
        ["Debounce/throttle للـ events الكتيرة (`scroll`، `resize`، `input`).", "Debounce/throttle high-frequency events (`scroll`, `resize`, `input`)."],
        ["Animations بـ `transform` و `opacity` بس.", "Animate only `transform` and `opacity`."],
      ),
      warn(
        "الـ `will-change` مش سحري: استخدامه على عناصر كتير بيستهلك ذاكرة GPU. حطه على عنصر بيتحرك فعلًا ووقت الحركة بس.",
        "`will-change` is not magic: applying it to many elements eats GPU memory. Use it only on elements that actually animate, and only while they do.",
      ),
      best(
        "الترتيب: قيس (Performance panel) → colocate state → virtualize القوائم → memoize المكلف → اقسم الـ long tasks → workers.",
        "Order of attack: measure (Performance panel) → colocate state → virtualize lists → memoize what is expensive → split long tasks → workers.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي property في الـ animation الأرخص؟', 'Which property is cheapest to animate?'),
      options: ['`transform`', '`width`', '`top`'],
      answer: 0,
      explanation: t('composite بس على الـ GPU.', 'Composite-only on the GPU.'),
      difficulty: 'beginner',
    },
    {
      q: t('`memo(Row)` ومع ذلك Row بيعمل re-render كل مرة. أغلب سبب؟', '`memo(Row)` still re-renders each time. Most likely cause?'),
      options: [t('بتباصي function أو object جديد كل render', 'You pass a new function or object each render'), t('`memo` مش شغال في React 19', '`memo` is broken in React 19'), t('الـ key غلط', 'The key is wrong')],
      answer: 0,
      explanation: t('الـ shallow compare بيشوف reference جديد.', 'The shallow compare sees a new reference.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه الـ layout thrashing؟', 'What is layout thrashing?'),
      options: [t('قراءة و كتابة layout بالتبادل في loop', 'Interleaving layout reads and writes in a loop'), t('CSS كبير', 'Large CSS'), t('صور من غير أبعاد', 'Images without dimensions')],
      answer: 0,
      explanation: t('كل قراءة بعد كتابة بتجبر reflow.', 'Each read after a write forces a reflow.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صلّح input بيهنّج', 'Fix a laggy input'),
      difficulty: 'advanced',
      requirements: [
        t('input بيفلتر 20,000 منتج ويعرضهم، والكتابة بتقطّع', 'An input filters 20,000 products and renders them; typing stutters'),
        t('خلي الكتابة سلسة من غير ما تغيّر النتيجة', 'Make typing smooth without changing the result'),
      ],
      solution: {
        lang: 'tsx',
        code: `function ProductSearch({ products }: { products: Product[] }) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);           // typing stays urgent
  const results = useMemo(
    () => products.filter(p => p.name.toLowerCase().includes(deferredQuery.toLowerCase())),
    [products, deferredQuery],
  );
  const stale = query !== deferredQuery;
  return (
    <>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <div style={{ opacity: stale ? 0.6 : 1 }}>
        <VirtualList items={results} rowHeight={48} />    {/* only visible rows hit the DOM */}
      </div>
    </>
  );
}`,
      },
      explanation: t(
        '`useDeferredValue` بيخلي الفلترة low-priority، `useMemo` يمنع إعادة الفلترة من غير سبب، والـ virtualization يخلي الـ DOM صغير.',
        '`useDeferredValue` makes filtering low-priority, `useMemo` avoids needless refiltering, and virtualization keeps the DOM small.',
      ),
    },
  ],
  interview: [
    {
      q: t('صفحة فيها list من 5,000 عنصر والـ scroll تقيل. هتعمل إيه؟', 'A page lists 5,000 items and scrolling is janky. What do you do?'),
      a: t(
        "أقيس بالـ Performance panel. غالبًا الحل virtualization (TanStack Virtual / CDK). أتأكد إن الـ keys ثابتة، الـ rows متعملها memo، والـ animations بـ transform. لو فيه scroll listeners أعملها passive و throttle. وبديل بسيط `content-visibility: auto`.",
        "Measure with the Performance panel. Usually the fix is virtualization (TanStack Virtual / CDK). Ensure stable keys, memoized rows, transform-based animations, passive throttled scroll listeners. A lightweight alternative is `content-visibility: auto`.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إمتى تستخدم `useMemo`؟', 'When do you use `useMemo`?'),
      a: t(
        "لحساب مكلف فعلًا (sort/filter لقايمة كبيرة)، أو عشان تثبّت reference بتتبعت لـ memoized child أو dependency في effect. مش لكل قيمة — والـ React Compiler بيقلل الحاجة ليه.",
        "For genuinely expensive computations (sorting/filtering a large list), or to stabilize a reference passed to a memoized child or effect dependency. Not for every value — and the React Compiler reduces the need.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['fe-arch-bundle-optimization', 'fe-arch-web-vitals', 'fe-arch-state-management', 'react', 'browser'],
  realWorld: [
    t('Gmail و Slack بيستخدموا virtualization للرسائل.', 'Gmail and Slack virtualize message lists.'),
    t('جداول البيانات في الـ dashboards (AG Grid) مبنية على virtualization.', 'Dashboard data grids (AG Grid) are built on virtualization.'),
  ],
};

export default lesson;
