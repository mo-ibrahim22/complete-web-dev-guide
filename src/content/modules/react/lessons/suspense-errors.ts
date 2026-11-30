import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'react-suspense-errors',
  title: t('الـ Error Boundaries والـ Suspense والـ Lazy loading', 'Error Boundaries, Suspense and Lazy Loading'),
  summary: t(
    'إزاي تمنع error في component واحد إنه يبيّض التطبيق كله بـ Error Boundaries، وإزاي `<Suspense>` بيدير حالات التحميل بشكل declarative مع `lazy` و `use` و `useSuspenseQuery`، وإزاي تصمم الـ boundaries صح.',
    'How Error Boundaries stop one component\'s error from blanking the whole app, how `<Suspense>` manages loading states declaratively with `lazy`, `use` and `useSuspenseQuery`, and how to design boundaries well.',
  ),
  difficulty: 'advanced',
  minutes: 20,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['react-rendering', 'react-data-fetching'],
  objectives: [
    t('تكتب Error Boundary وتعرف هو بيمسك إيه ومابيمسكش إيه', 'Write an Error Boundary and know what it does and does not catch'),
    t('تستخدم `react-error-boundary` مع reset و retry', 'Use `react-error-boundary` with reset and retry'),
    t('تفهم الـ Suspense إزاي بيشتغل وتستخدمه مع `lazy` و data fetching', 'Understand how Suspense works and use it with `lazy` and data fetching'),
    t('تصمم أماكن الـ boundaries وتمنع الـ fallback flashing بالـ transitions', 'Design boundary placement and prevent fallback flashing with transitions'),
  ],
  sections: [
    sec('error-boundaries', t('الـ Error Boundaries', 'Error Boundaries'), [
      p(
        "بص، من React 16 لو أي component رمى error أثناء الـ render، React بيعمل **unmount للشجرة كلها** — الشاشة بتبقى بيضا. ليه؟ لأن عرض UI مكسور (مثلا سعر غلط في صفحة دفع) أخطر من مفيش UI. الـ Error Boundary بيمسك الـ error ده ويعرض fallback للجزء ده بس، زي الـ fuse في الكهربا: بيفصل أوضة واحدة بدل البيت كله.",
        "Since React 16, if any component throws during render, React **unmounts the whole tree** — a blank screen. Why? Showing broken UI (say, a wrong price on a payment page) is worse than no UI. An Error Boundary catches that error and shows a fallback for that part only, like a circuit breaker cutting one room instead of the whole house.",
      ),
      code('tsx', `
        import { Component, type ErrorInfo, type ReactNode } from 'react';

        type Props = { fallback: ReactNode; children: ReactNode };
        type State = { hasError: boolean };

        export class ErrorBoundary extends Component<Props, State> {
          state: State = { hasError: false };

          static getDerivedStateFromError(): State {
            return { hasError: true };
          }

          componentDidCatch(error: Error, info: ErrorInfo) {
            reportToSentry(error, info.componentStack);
          }

          render() {
            return this.state.hasError ? this.props.fallback : this.props.children;
          }
        }
      `, {
        notes: [
          [6, 'لحد دلوقتي مفيش hook للـ error boundaries — لازم class component (أو library).', 'There is still no hook for error boundaries — it must be a class component (or a library).'],
          [9, 'بيتنادى أثناء الـ render عشان يحدث الـ state ويعرض الـ fallback.', 'Called during render to update state and show the fallback.'],
          [13, 'بيتنادى بعد الـ commit — مكان الـ logging.', 'Called after commit — the place for logging.'],
        ],
      }),
      table(
        [t('بيمسك', 'Catches'), t('مابيمسكش', 'Does not catch')],
        [t('errors أثناء الـ render', 'Errors during render'), t('errors في event handlers (`onClick`)', 'Errors in event handlers (`onClick`)')],
        [t('errors في lifecycle و effects', 'Errors in lifecycles and effects'), t('async code (`setTimeout`، promise مش متعملها await في الـ render)', 'Async code (`setTimeout`, promises not awaited in render)')],
        [t('promises مرفوضة مع `use()` / Suspense', 'Rejected promises with `use()` / Suspense'), t('errors في الـ boundary نفسه', 'Errors in the boundary itself')],
        [t('errors في Server Components (تتعرض على الـ client)', 'Server Component errors (surfaced on the client)'), t('SSR errors على السيرفر', 'SSR errors on the server')],
      ),
      code('tsx', `
        function PayButton() {
          const [error, setError] = useState<Error | null>(null);
          if (error) throw error; // re-throw during render -> nearest boundary catches it

          async function pay() {
            try {
              await api.pay();
            } catch (e) {
              setError(e as Error);
            }
          }
          return <button onClick={pay}>Pay</button>;
        }
      `, {
        notes: [[3, 'Trick معروف: تحول error من event handler لـ render error عشان الـ boundary يمسكه. `react-error-boundary` بيعمل ده بـ `showBoundary`.', 'A known trick: turn an event-handler error into a render error so the boundary catches it. `react-error-boundary` does this with `showBoundary`.']],
      }),
      version(
        "React 19: `createRoot` بياخد `onCaughtError` و `onUncaughtError` و `onRecoverableError` — مكان واحد تبعت منه كل الـ errors لـ Sentry. وبطل يعمل log للـ error مرتين في الـ console.",
        "React 19: `createRoot` accepts `onCaughtError`, `onUncaughtError` and `onRecoverableError` — one place to send all errors to Sentry. It also stopped logging each error twice in the console.",
      ),
    ]),
    sec('react-error-boundary', t('`react-error-boundary`: reset و retry', '`react-error-boundary`: reset and retry'), [
      code('tsx', `
        import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
        import { QueryErrorResetBoundary } from '@tanstack/react-query';

        function MenuError({ error, resetErrorBoundary }: FallbackProps) {
          return (
            <div role="alert">
              <p>Could not load the menu: {error.message}</p>
              <button onClick={resetErrorBoundary}>Try again</button>
            </div>
          );
        }

        export function MenuSection({ restaurantId }: { restaurantId: string }) {
          return (
            <QueryErrorResetBoundary>
              {({ reset }) => (
                <ErrorBoundary FallbackComponent={MenuError} onReset={reset} resetKeys={[restaurantId]}>
                  <Menu restaurantId={restaurantId} />
                </ErrorBoundary>
              )}
            </QueryErrorResetBoundary>
          );
        }
      `, {
        notes: [
          [8, '`resetErrorBoundary` بيرجع الـ boundary لحالته ويعمل render للـ children تاني.', '`resetErrorBoundary` resets the boundary and renders the children again.'],
          [17, '`onReset={reset}` بيمسح الـ error من TanStack Query عشان الـ retry يعمل fetch فعلا.', '`onReset={reset}` clears the TanStack Query error so the retry actually refetches.'],
          [17, '`resetKeys`: لو المستخدم راح لمطعم تاني، الـ boundary يتعمله reset تلقائي.', '`resetKeys`: if the user navigates to another restaurant, the boundary resets automatically.'],
        ],
      }),
      best(
        "حط boundaries على مستويات: واحد على الـ root (\"حصل خطأ، اعمل refresh\")، وواحد حوالين كل route، وواحد حوالين أي widget مستقل (التقييمات، الخريطة، الإعلانات). كده الخريطة لو وقعت المنيو يفضل شغال.",
        "Place boundaries at levels: one at the root (\"something went wrong, refresh\"), one around each route, and one around each independent widget (reviews, map, ads). If the map crashes, the menu keeps working.",
      ),
    ]),
    sec('suspense', t('الـ Suspense: حالات التحميل بشكل declarative', 'Suspense: declarative loading states'), [
      p(
        "بدل ما كل component يكتب `if (isLoading) return <Spinner />`، الـ component بيقول \"أنا مش جاهز\" (بيعمل **suspend**)، و React بيدور على أقرب `<Suspense>` فوقه ويعرض الـ `fallback` بتاعه. لما الداتا تجهز، React بيعيد الـ render. ده بيخلي الـ loading state قرار **تصميم** في الـ parent مش تفصيلة في كل child.",
        "Instead of each component writing `if (isLoading) return <Spinner />`, a component says \"I am not ready\" (it **suspends**), and React finds the nearest `<Suspense>` above it and shows its `fallback`. When data is ready React re-renders. This makes loading states a **design** decision in the parent rather than a detail in every child.",
      ),
      diagram(`
        flowchart TD
          A["Suspense fallback: PageSkeleton"] --> B["Header - ready"]
          A --> C["Suspense fallback: MenuSkeleton"]
          A --> D["Suspense fallback: ReviewsSkeleton"]
          C --> E["Menu - suspends on data"]
          D --> F["Reviews - suspends on data"]
      `, t('كل جزء بيحمل لوحده ويظهر أول ما يجهز', 'Each part loads independently and appears as soon as it is ready')),
      p(
        "إيه اللي بيعمل suspend؟ مش أي `fetch` في `useEffect`. لازم مصدر \"Suspense-enabled\": `lazy()`، `use(promise)`، `useSuspenseQuery` من TanStack Query، أو Server Components async في Next.js.",
        "What can suspend? Not any `fetch` in `useEffect`. It must be a \"Suspense-enabled\" source: `lazy()`, `use(promise)`, `useSuspenseQuery` from TanStack Query, or async Server Components in Next.js.",
      ),
      code('tsx', `
        import { Suspense, lazy } from 'react';
        import { useSuspenseQuery } from '@tanstack/react-query';

        const ReviewsChart = lazy(() => import('./ReviewsChart'));

        function Menu({ restaurantId }: { restaurantId: string }) {
          const { data } = useSuspenseQuery(menuQuery(restaurantId));
          return <ul>{data.map((d) => <li key={d.id}>{d.name}</li>)}</ul>;
        }

        export function RestaurantPage({ id }: { id: string }) {
          return (
            <>
              <RestaurantHeader id={id} />
              <ErrorBoundary FallbackComponent={SectionError}>
                <Suspense fallback={<MenuSkeleton />}>
                  <Menu restaurantId={id} />
                </Suspense>
              </ErrorBoundary>
              <Suspense fallback={<ChartSkeleton />}>
                <ReviewsChart restaurantId={id} />
              </Suspense>
            </>
          );
        }
      `, {
        notes: [
          [4, '`lazy` = code splitting: الـ chart library بتتحمل في chunk لوحدها لما الـ component يتعرض.', '`lazy` = code splitting: the chart library loads in its own chunk when rendered.'],
          [7, '`data` هنا دايما موجودة — مفيش `isPending` ولا `undefined` checks.', '`data` here is always defined — no `isPending` or `undefined` checks.'],
          ['15-19', 'الترتيب المعتاد: ErrorBoundary برا و Suspense جوه — loading و error للجزء ده بس.', 'The usual order: ErrorBoundary outside, Suspense inside — loading and error scoped to this part.'],
        ],
      }),
      mistake(
        "Waterfall جوه الـ Suspense: `<Menu>` بيعمل suspend، ولما يخلص بيعمل render لـ `<Prices>` اللي بيعمل suspend تاني. الحل: ابدأ الـ fetching بدري (prefetch في الـ router loader، أو `useSuspenseQueries` للاتنين مع بعض).",
        "A waterfall inside Suspense: `<Menu>` suspends, and once done renders `<Prices>`, which suspends again. Fix: start fetching early (prefetch in the router loader, or `useSuspenseQueries` for both together).",
      ),
    ]),
    sec('transitions', t('الـ Suspense مع الـ Transitions', 'Suspense with transitions'), [
      p(
        "مشكلة: المستخدم بيغير الـ tab من \"المنيو\" لـ \"التقييمات\"، الـ component الجديد بيعمل suspend، فالمحتوى القديم بيختفي ويظهر skeleton — flash مزعج. لو التغيير ده جوه `startTransition`، React بيفضل يعرض القديم لحد ما الجديد يجهز (وبيدي `isPending` تعمل بيه مؤشر صغير).",
        "Problem: the user switches the tab from \"Menu\" to \"Reviews\", the new component suspends, so the old content disappears and a skeleton flashes — jarring. If that change is inside `startTransition`, React keeps showing the old UI until the new one is ready (and provides `isPending` for a subtle indicator).",
      ),
      code('tsx', `
        function Tabs() {
          const [tab, setTab] = useState<'menu' | 'reviews'>('menu');
          const [isPending, startTransition] = useTransition();

          return (
            <>
              <nav style={{ opacity: isPending ? 0.6 : 1 }}>
                <button onClick={() => startTransition(() => setTab('menu'))}>Menu</button>
                <button onClick={() => startTransition(() => setTab('reviews'))}>Reviews</button>
              </nav>
              <Suspense fallback={<Skeleton />}>
                {tab === 'menu' ? <Menu /> : <Reviews />}
              </Suspense>
            </>
          );
        }
      `, {
        notes: [
          [8, 'من غير الـ transition: skeleton. مع الـ transition: الـ tab القديم يفضل ظاهر وشفاف شوية.', 'Without the transition: a skeleton. With it: the old tab stays visible and slightly faded.'],
          [11, 'الـ fallback بيظهر بس في أول تحميل.', 'The fallback shows only on first load.'],
        ],
      }),
      info(
        "الـ routers الحديثة (React Router، Next.js) بتلف الـ navigation في transitions تلقائي — عشان كده التنقل مابيرجعش يعرض skeleton الـ page كلها لو الـ boundary موجود ومتعرض قبل كده.",
        "Modern routers (React Router, Next.js) wrap navigation in transitions automatically — which is why navigating does not re-show a whole-page skeleton once a boundary has already revealed content.",
      ),
      tip(
        "الـ `useDeferredValue` بديل لما مش إنت اللي بتعمل الـ `setState` (مثلا القيمة جاية props). شوف [[react-performance]].",
        "`useDeferredValue` is the alternative when you do not own the `setState` (e.g. the value comes from props). See [[react-performance]].",
      ),
      warn(
        "ماتحطش `<Suspense>` واحد بس على الـ root. أي حاجة صغيرة تعمل suspend هتخفي التطبيق كله ورا spinner. الـ boundaries لازم تطابق الأجزاء اللي المستخدم يفهم إنها بتحمل لوحدها.",
        "Do not use a single `<Suspense>` at the root only. Any small suspension would hide the whole app behind a spinner. Boundaries should match the parts users understand as loading independently.",
      ),
      ul(
        ["Skeleton بنفس شكل المحتوى النهائي أحسن من spinner — بيقلل الـ CLS والإحساس بالانتظار.", "A skeleton shaped like the final content beats a spinner — it lowers CLS and perceived waiting."],
        ["الـ boundaries اللي جنب بعض بتظهر كل واحد أول ما يجهز؛ لو عايزهم يظهروا مع بعض حطهم تحت boundary واحد.", "Sibling boundaries reveal independently; if you want parts to appear together, put them under one boundary."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Error في `onClick` handler. الـ Error Boundary هيمسكه؟', 'An error in an `onClick` handler. Will the Error Boundary catch it?'),
      options: [t('أيوه', 'Yes'), t('لأ — بيمسك errors الـ render والـ lifecycle بس', 'No — it catches render and lifecycle errors only'), t('في الـ production بس', 'Only in production'), t('لو async بس', 'Only if async')],
      answer: 1,
      explanation: t('الـ event handlers بتشتغل برا الـ render؛ استخدم try/catch أو `showBoundary`.', 'Event handlers run outside render; use try/catch or `showBoundary`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه React بيعمل unmount للشجرة كلها لو error مش متمسك؟', 'Why does React unmount the whole tree on an uncaught error?'),
      options: [t('bug في React', 'A React bug'), t('عرض UI مكسور ممكن يبقى أخطر من مفيش UI', 'Showing corrupted UI can be worse than no UI'), t('عشان الأداء', 'For performance'), t('عشان الـ SEO', 'For SEO')],
      answer: 1,
      explanation: t('مثلا سعر أو رصيد غلط.', 'For example a wrong price or balance.'),
      difficulty: 'beginner',
    },
    {
      q: t('تغيير tab بيعرض skeleton وبيخفي المحتوى القديم. الحل؟', 'Switching tabs shows a skeleton and hides old content. The fix?'),
      options: [t('تشيل الـ Suspense', 'Remove Suspense'), t('تلف الـ `setTab` في `startTransition`', 'Wrap `setTab` in `startTransition`'), t('`useEffect`', '`useEffect`'), t('`React.memo`', '`React.memo`')],
      answer: 1,
      explanation: t('الـ transition بيخلي React يحتفظ بالـ UI القديم لحد ما الجديد يجهز.', 'The transition keeps the old UI until the new one is ready.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي واحد مش بيعمل suspend؟', 'Which of these does not suspend?'),
      options: ['`lazy()`', '`use(promise)`', '`useSuspenseQuery`', t('`fetch` جوه `useEffect`', '`fetch` inside `useEffect`')],
      answer: 3,
      explanation: t('الـ effects بتشتغل بعد الـ render فمش بتبلغ Suspense بحاجة.', 'Effects run after render and tell Suspense nothing.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صفحة dashboard بـ boundaries مستقلة', 'A dashboard page with independent boundaries'),
      difficulty: 'advanced',
      requirements: [
        t('3 widgets (المبيعات، الطلبات الأخيرة، chart) كل واحد بـ `useSuspenseQuery`', '3 widgets (sales, recent orders, a chart) each using `useSuspenseQuery`'),
        t('كل widget ليه Suspense و ErrorBoundary لوحده مع زرار retry بيعمل refetch فعلا', 'Each widget has its own Suspense and ErrorBoundary with a retry button that truly refetches'),
        t('الـ chart بـ `lazy`', 'The chart is loaded with `lazy`'),
        t('Root boundary بيبعت الـ errors لـ `reportError`', 'A root boundary sending errors to `reportError`'),
      ],
      hints: [t('`QueryErrorResetBoundary` + `onReset={reset}`.', '`QueryErrorResetBoundary` + `onReset={reset}`.')],
      expected: t('لو API الطلبات وقع، الـ widget بتاعه بس يعرض error بزرار retry والباقي شغال.', 'If the orders API fails, only its widget shows an error with retry while the others keep working.'),
      solution: {
        lang: 'tsx',
        code: `import { Suspense, lazy, type ReactNode } from 'react';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { QueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query';

const SalesChart = lazy(() => import('./SalesChart'));

function WidgetError({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div role="alert" className="widget">
      <p>{error.message}</p>
      <button onClick={resetErrorBoundary}>Retry</button>
    </div>
  );
}

function Widget({ children, skeleton }: { children: ReactNode; skeleton: ReactNode }) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary FallbackComponent={WidgetError} onReset={reset}>
          <Suspense fallback={skeleton}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}

function Sales() {
  const { data } = useSuspenseQuery({ queryKey: ['stats', 'sales'], queryFn: api.sales });
  return <p>Today: {data.total} EGP</p>;
}

function RecentOrders() {
  const { data } = useSuspenseQuery({ queryKey: ['orders', 'recent'], queryFn: api.recentOrders });
  return <ul>{data.map((o) => <li key={o.id}>#{o.id}</li>)}</ul>;
}

export function Dashboard() {
  return (
    <ErrorBoundary
      fallback={<h1>Something went wrong. Please refresh.</h1>}
      onError={(error, info) => reportError(error, info.componentStack)}
    >
      <div className="grid">
        <Widget skeleton={<div className="skeleton h-20" />}><Sales /></Widget>
        <Widget skeleton={<div className="skeleton h-60" />}><RecentOrders /></Widget>
        <Widget skeleton={<div className="skeleton h-80" />}><SalesChart /></Widget>
      </div>
    </ErrorBoundary>
  );
}`,
      },
      explanation: t(
        'الـ `Widget` بيجمع الـ pattern (reset + error + suspense) في مكان واحد. كل widget مستقل في التحميل والأخطاء. الـ `reset` من TanStack Query بيخلي الـ retry يعيد الـ fetch بدل ما يرمي نفس الـ error المتخزن، والـ root boundary شبكة أمان أخيرة.',
        '`Widget` packages the pattern (reset + error + suspense) in one place. Each widget loads and fails independently. TanStack Query\'s `reset` makes retry refetch instead of re-throwing the cached error, and the root boundary is the final safety net.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه هو الـ Error Boundary وإيه حدوده؟', 'What is an Error Boundary and what are its limits?'),
      a: t(
        'Component (class بـ `getDerivedStateFromError` و `componentDidCatch`) بيمسك errors الـ render والـ lifecycle في الـ children ويعرض fallback بدل ما الشجرة كلها تتشال. مابيمسكش errors الـ event handlers، الـ async code برا الـ render، errors الـ SSR، أو errors في نفسه. للـ event handlers تستخدم try/catch أو تحول الـ error لـ render error (`showBoundary`).',
        'A component (a class with `getDerivedStateFromError` and `componentDidCatch`) that catches render and lifecycle errors in its children and shows a fallback instead of the whole tree unmounting. It does not catch event-handler errors, async code outside render, SSR errors or its own errors. For event handlers use try/catch or convert to a render error (`showBoundary`).',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('Suspense بيشتغل إزاي تحت الغطا؟', 'How does Suspense work under the hood?'),
      a: t(
        'الـ component اللي مش جاهز بيعمل suspend (تاريخيا بيرمي promise؛ دلوقتي عن طريق `use` أو مكتبات متكاملة). React بيوقف render الـ subtree ده، يعرض fallback أقرب `<Suspense>`، ولما الـ promise يخلص يعيد المحاولة. لو التحديث جوه transition، React بيفضل يعرض المحتوى القديم بدل الـ fallback. في SSR الـ Suspense بيسمح بالـ streaming: الـ HTML بيتبعت على أجزاء.',
        'A component that is not ready suspends (historically by throwing a promise; now via `use` or integrated libraries). React pauses rendering that subtree, shows the nearest `<Suspense>` fallback, and retries when the promise settles. If the update is in a transition, React keeps showing old content instead of the fallback. In SSR, Suspense enables streaming: HTML is sent in chunks.',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي تمنع waterfalls مع Suspense؟', 'How do you avoid waterfalls with Suspense?')],
    },
  ],
  related: ['react-data-fetching', 'react-performance', 'react-actions-server-components', 'react-router', 'nextjs'],
  realWorld: [
    t('Dashboards التحليلات بتلف كل widget في boundary عشان API واحد بطيء أو واقع مايوقفش الصفحة.', 'Analytics dashboards wrap each widget in boundaries so one slow or failing API does not block the page.'),
    t('صفحات المنتجات بتعمل lazy load للـ reviews والـ recommendations تحت الـ fold.', 'Product pages lazy-load reviews and recommendations below the fold.'),
  ],
};

export default lesson;
