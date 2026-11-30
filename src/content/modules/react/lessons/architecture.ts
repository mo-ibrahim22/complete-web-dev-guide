import { t, p, ul, code, diagram, table, tip, info, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'react-architecture',
  title: t('معمارية تطبيقات React وأفضل الممارسات', 'React App Architecture and Best Practices'),
  summary: t(
    'إزاي تنظم تطبيق React كبير: هيكل feature-based، حدود واضحة بين UI و logic و data، patterns زي composition و compound components و custom hooks، الـ API layer، وقواعد عملية تخلي الكود سهل التغيير مع فريق كبير.',
    'How to organize a large React app: a feature-based structure, clear boundaries between UI, logic and data, patterns like composition, compound components and custom hooks, the API layer, and practical rules that keep code easy to change with a large team.',
  ),
  difficulty: 'advanced',
  minutes: 20,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['react-custom-hooks', 'react-state-management', 'react-data-fetching'],
  objectives: [
    t('تنظم المشروع by feature بدل by type وتحدد قواعد الـ imports', 'Organize the project by feature instead of by type and define import rules'),
    t('تفصل الـ UI عن الـ logic عن الـ data access', 'Separate UI from logic from data access'),
    t('تستخدم composition و compound components بدل props كتير', 'Use composition and compound components instead of prop explosions'),
    t('تطبق checklist عملي للـ best practices', 'Apply a practical best-practices checklist'),
  ],
  sections: [
    sec('structure', t('هيكل المشروع: by feature', 'Project structure: by feature'), [
      p(
        "بص، في المشاريع الصغيرة الناس بتعمل `components/` و `hooks/` و `services/`. ده بيشتغل لحد 20 ملف. بعد كده عشان تعدل ميزة \"الطلبات\" بتلف على 6 فولدرات. الحل: نظم **حسب الميزة** — كل حاجة تخص الطلبات في فولدر واحد، زي ما المطعم بيقسم المطبخ لأقسام (مشويات، حلويات) مش لـ \"كل السكاكين هنا وكل الحلل هناك\".",
        "In small projects people create `components/`, `hooks/` and `services/`. That works up to about 20 files. After that, changing the \"orders\" feature means touching 6 folders. The fix: organize **by feature** — everything about orders in one folder, like a restaurant kitchen split into stations (grill, desserts) rather than \"all knives here, all pots there\".",
      ),
      code('text', `
        src/
        ├── app/                     # app shell: providers, router, global styles
        │   ├── providers.tsx
        │   └── router.tsx
        ├── features/
        │   ├── restaurants/
        │   │   ├── api/             # queryOptions, mutations, DTO types
        │   │   ├── components/      # RestaurantCard, MenuList
        │   │   ├── hooks/           # useRestaurantFilters
        │   │   ├── routes/          # pages for this feature
        │   │   └── index.ts         # public API of the feature
        │   ├── cart/
        │   └── orders/
        ├── shared/
        │   ├── ui/                  # Button, Modal, Input (design system)
        │   ├── lib/                 # http client, formatters, date utils
        │   └── hooks/               # useDebouncedValue, useMediaQuery
        └── main.tsx
      `, {
        notes: [
          [12, '`index.ts` بيصدر اللي الـ features التانية مسموحلها تستخدمه بس.', '`index.ts` exports only what other features may use.'],
          [16, '`shared/ui` مايعرفش حاجة عن الـ business (مفيش \"Restaurant\" فيه).', '`shared/ui` knows nothing about the business (no \"Restaurant\" in it).'],
        ],
      }),
      diagram(`
        flowchart TD
          APP["app"] --> F1["features/restaurants"]
          APP --> F2["features/cart"]
          APP --> F3["features/orders"]
          F1 --> SH["shared"]
          F2 --> SH
          F3 --> SH
          F3 -->|"via index.ts only"| F2
      `, t('اتجاه الـ imports: لتحت بس، والـ features بتكلم بعض عن طريق الـ public API', 'Import direction: downward only, and features talk via their public API')),
      ul(
        ["`shared` مايعملش import من `features` أبدا.", "`shared` never imports from `features`."],
        ["Feature بتستورد من feature تانية عن طريق `index.ts` بس، مش `features/cart/components/internal/...`.", "A feature imports another only via its `index.ts`, never `features/cart/components/internal/...`."],
        ["القواعد دي تتفرض بـ ESLint (`import/no-restricted-paths` أو `eslint-plugin-boundaries`) مش بالنوايا الحسنة.", "Enforce these rules with ESLint (`import/no-restricted-paths` or `eslint-plugin-boundaries`), not good intentions."],
      ),
    ]),
    sec('layers', t('فصل الـ UI عن الـ logic عن الـ data', 'Separating UI, logic and data'), [
      p(
        "الفكرة القديمة كانت container/presentational components. النسخة الحديثة: الـ **custom hooks** بتشيل الـ logic والـ data، والـ components بتعرض. والـ API layer هو المكان الوحيد اللي يعرف URLs وأشكال الـ responses.",
        "The old idea was container/presentational components. The modern version: **custom hooks** hold logic and data, and components render. The API layer is the only place that knows URLs and response shapes.",
      ),
      code('tsx', `
        // features/restaurants/api/restaurants.ts — data access
        import { queryOptions } from '@tanstack/react-query';
        import { http } from '@/shared/lib/http';

        type RestaurantDto = { id: string; name: string; rating_avg: number; is_open: boolean };
        export type Restaurant = { id: string; name: string; rating: number; isOpen: boolean };

        const toRestaurant = (d: RestaurantDto): Restaurant => ({
          id: d.id, name: d.name, rating: d.rating_avg, isOpen: d.is_open,
        });

        export const restaurantsQuery = (filters: { cuisine?: string }) =>
          queryOptions({
            queryKey: ['restaurants', filters],
            queryFn: async () => (await http.get<RestaurantDto[]>('/restaurants', { params: filters })).map(toRestaurant),
          });

        // features/restaurants/hooks/useRestaurantList.ts — logic
        export function useRestaurantList() {
          const [params, setParams] = useSearchParams();
          const cuisine = params.get('cuisine') ?? undefined;
          const query = useQuery(restaurantsQuery({ cuisine }));
          const openFirst = useMemo(
            () => [...(query.data ?? [])].sort((a, b) => Number(b.isOpen) - Number(a.isOpen)),
            [query.data],
          );
          return { ...query, restaurants: openFirst, cuisine, setCuisine: (c: string) => setParams({ cuisine: c }) };
        }

        // features/restaurants/components/RestaurantList.tsx — UI
        export function RestaurantList() {
          const { restaurants, isPending, cuisine, setCuisine } = useRestaurantList();
          if (isPending) return <ListSkeleton />;
          return (
            <>
              <CuisineFilter value={cuisine} onChange={setCuisine} />
              {restaurants.map((r) => <RestaurantCard key={r.id} restaurant={r} />)}
            </>
          );
        }
      `, {
        notes: [
          ['5-10', 'الـ mapper بيعزل الـ UI عن شكل الـ API (snake_case). لو الـ backend غير اسم field، بتعدل سطر واحد.', 'The mapper isolates the UI from the API shape (snake_case). If the backend renames a field, you change one line.'],
          [20, 'الـ hook فيه كل الـ logic: URL state و fetching و sorting.', 'The hook holds all logic: URL state, fetching and sorting.'],
          [33, 'الـ component بيعرض بس — سهل تقراه وتختبره.', 'The component only renders — easy to read and test.'],
        ],
      }),
      info(
        "ده نفس مبدأ الـ layered architecture في الـ backend ([[fe-arch]] بيتكلم عنه بالتفصيل): كل طبقة بتعتمد على اللي تحتها بس، والتغيير بيبقى محصور.",
        "This is the same layered-architecture principle used on the backend ([[fe-arch]] covers it in depth): each layer depends only on the one below, and change stays contained.",
      ),
    ]),
    sec('patterns', t('Patterns للـ components: composition بدل props', 'Component patterns: composition over props'), [
      p(
        "علامة الخطر: component فيه 15 prop أغلبها booleans (`showHeader`، `showFooter`، `isCompact`، `hasIcon`...). كل ميزة جديدة = prop جديد = `if` جديد. الحل composition: سيب الـ consumer يركب الأجزاء بنفسه.",
        "A warning sign: a component with 15 props, mostly booleans (`showHeader`, `showFooter`, `isCompact`, `hasIcon`...). Every new feature = a new prop = a new `if`. The fix is composition: let the consumer assemble the parts.",
      ),
      code('tsx', `
        // Before: prop explosion
        <Card title="Koshary" subtitle="Downtown" showRating rating={4.7} showBadge badgeText="New" footerButton="Order" onFooterClick={order} />

        // After: compound components
        const CardContext = createContext<{ compact: boolean }>({ compact: false });

        export function Card({ compact = false, children }: { compact?: boolean; children: ReactNode }) {
          return (
            <CardContext value={{ compact }}>
              <article className={compact ? 'card card--compact' : 'card'}>{children}</article>
            </CardContext>
          );
        }
        Card.Header = function CardHeader({ children }: { children: ReactNode }) {
          return <header className="card__header">{children}</header>;
        };
        Card.Footer = function CardFooter({ children }: { children: ReactNode }) {
          const { compact } = use(CardContext);
          return compact ? null : <footer className="card__footer">{children}</footer>;
        };

        // Usage: the consumer decides structure
        <Card>
          <Card.Header>
            <h3>Koshary</h3> <Badge>New</Badge>
          </Card.Header>
          <Rating value={4.7} />
          <Card.Footer><Button onClick={order}>Order</Button></Card.Footer>
        </Card>
      `, {
        notes: [
          [5, 'الـ Context بيشارك state ضمني بين الأجزاء من غير ما الـ consumer يمرره.', 'Context shares implicit state between parts without the consumer passing it.'],
          [9, 'React 19: `<Context value>` مباشرة كـ provider.', 'React 19: `<Context value>` directly as a provider.'],
          [25, 'مفيش `showBadge` — لو مش عايز badge ماتحطوش.', 'No `showBadge` — if you do not want a badge, do not render one.'],
        ],
      }),
      table(
        ['Pattern', t('بيحل إيه', 'Solves'), t('مثال', 'Example')],
        [t('Children / slots', 'Children / slots'), t('layout مرن من غير props', 'Flexible layout without props'), '`<Modal footer={<Buttons />}>`'],
        ['Compound components', t('أجزاء مرتبطة بـ state مشترك', 'Related parts sharing state'), '`<Tabs><Tabs.List/><Tabs.Panel/></Tabs>`'],
        ['Custom hooks', t('مشاركة logic من غير UI', 'Sharing logic without UI'), '`useCart()`, `useDebouncedValue()`'],
        [t('Headless components', 'Headless components'), t('behavior + a11y من غير styling', 'Behavior + a11y without styling'), 'Radix UI, React Aria, TanStack Table'],
      ),
      mistake(
        "تعمل abstraction من أول تكرار. \"Rule of three\": استنى لحد ما نفس الكود يتكرر 3 مرات وتفهم الفروق الحقيقية. abstraction غلط أصعب في الإصلاح من تكرار بسيط.",
        "Abstracting on the first repetition. \"Rule of three\": wait until the same code appears three times and you understand the real differences. A wrong abstraction is harder to fix than simple duplication.",
      ),
    ]),
    sec('checklist', t('Checklist عملي', 'A practical checklist'), [
      table(
        [t('المجال', 'Area'), t('القاعدة', 'Rule')],
        ['State', t('أقل state ممكن؛ احسب الـ derived values وقت الـ render ([[react-state-events]])', 'Minimal state; compute derived values during render ([[react-state-events]])')],
        ['Effects', t('`useEffect` للمزامنة مع أنظمة خارجية بس، مش لحساب state ([[react-effects-refs]])', '`useEffect` only to sync with external systems, never to compute state ([[react-effects-refs]])')],
        ['Data', t('Server state في TanStack Query؛ URL state في الـ URL', 'Server state in TanStack Query; URL state in the URL')],
        [t('الأداء', 'Performance'), t('قيس بالـ Profiler قبل `memo`؛ فعّل الـ React Compiler ([[react-performance]])', 'Measure with the Profiler before `memo`; enable the React Compiler ([[react-performance]])')],
        [t('الأخطاء', 'Errors'), t('Error Boundaries لكل route و widget مستقل ([[react-suspense-errors]])', 'Error Boundaries per route and independent widget ([[react-suspense-errors]])')],
        ['TypeScript', t('`strict`، types للـ props، ومفيش `any` في الـ API layer', '`strict`, typed props, no `any` in the API layer')],
        ['Accessibility', t('HTML semantic، labels، keyboard navigation، و `eslint-plugin-jsx-a11y`', 'Semantic HTML, labels, keyboard navigation and `eslint-plugin-jsx-a11y`')],
        [t('الاختبار', 'Testing'), t('Integration tests بـ RTL + MSW للـ flows المهمة ([[react-testing]])', 'Integration tests with RTL + MSW for key flows ([[react-testing]])')],
        [t('الأدوات', 'Tooling'), t('ESLint (`react-hooks` rules) + Prettier + CI', 'ESLint (`react-hooks` rules) + Prettier + CI')],
      ),
      best(
        "الـ component الكويس: اسمه بيوصف هو إيه، أقل من ~150 سطر، props قليلة و typed، مالوش side effects مستخبية، وتقدر تشيله وتحطه في مكان تاني من غير ما حاجة تقع.",
        "A good component: its name says what it is, it is under ~150 lines, has few typed props, no hidden side effects, and can be moved elsewhere without anything breaking.",
      ),
      tip(
        "لو بتيجي من Angular: الـ feature folders قريبة من الـ feature modules/standalone routes، الـ custom hooks مكان الـ services، والـ API layer زي الـ data services اللي بتستخدم `HttpClient`. الفرق إن React مش بيفرض ده — إنت اللي لازم تفرضه.",
        "Coming from Angular: feature folders resemble feature modules/standalone routes, custom hooks take the place of services, and the API layer is like data services using `HttpClient`. The difference is React does not enforce this — you must.",
      ),
      mistake(
        "\"God component\": صفحة 800 سطر فيها fetching و forms و modals و business logic. اقسمها: hook للـ data، components صغيرة لكل جزء، و utils pure للحسابات (سهلة في الاختبار).",
        "A \"god component\": an 800-line page with fetching, forms, modals and business logic. Split it: a hook for data, small components per part, and pure utils for calculations (easy to test).",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه الـ feature-based structure أحسن في المشاريع الكبيرة؟', 'Why is a feature-based structure better in large projects?'),
      options: [t('أسرع في الـ build', 'Faster builds'), t('كل اللي يخص ميزة في مكان واحد، فالتغيير بيبقى محصور', 'Everything about a feature lives in one place, so changes stay contained'), t('مطلوب من React', 'React requires it'), t('بيقلل الـ bundle', 'It shrinks the bundle')],
      answer: 1,
      explanation: t('High cohesion و low coupling.', 'High cohesion and low coupling.'),
      difficulty: 'beginner',
    },
    {
      q: t('component فيه 15 boolean prop. إيه الحل الأنسب غالبا؟', 'A component has 15 boolean props. What is usually the best fix?'),
      options: [t('props أكتر', 'More props'), t('Composition أو compound components', 'Composition or compound components'), t('Redux', 'Redux'), t('`React.memo`', '`React.memo`')],
      answer: 1,
      explanation: t('سيب الـ consumer يركب الأجزاء.', 'Let the consumer assemble the parts.'),
      difficulty: 'intermediate',
    },
    {
      q: t('فين تحول `rating_avg` لـ `rating`؟', 'Where should `rating_avg` become `rating`?'),
      options: [t('في كل component', 'In every component'), t('في الـ API layer (mapper)', 'In the API layer (a mapper)'), t('في الـ CSS', 'In CSS'), t('مش لازم', 'Not needed')],
      answer: 1,
      explanation: t('مكان واحد يعرف شكل الـ API.', 'One place knows the API shape.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اعمل refactor لـ god component', 'Refactor a god component'),
      difficulty: 'advanced',
      requirements: [
        t('عندك `OrdersPage` فيه fetch بـ `useEffect` و filter بـ `useState` و حساب الـ totals و modal للإلغاء', 'You have an `OrdersPage` with a `useEffect` fetch, a `useState` filter, totals calculation and a cancel modal'),
        t('قسمه لـ: `api/orders.ts` (queryOptions + mutation)، `useOrders` hook، `calcTotals` pure function، و components صغيرة', 'Split into `api/orders.ts` (queryOptions + mutation), a `useOrders` hook, a pure `calcTotals` function, and small components'),
        t('الفلتر يتنقل للـ URL', 'Move the filter into the URL'),
      ],
      hints: [t('ابدأ بالـ pure function — أسهل حاجة تطلعها وتختبرها.', 'Start with the pure function — the easiest thing to extract and test.')],
      expected: t('`OrdersPage` أقل من 30 سطر، و `calcTotals` ليها unit test.', '`OrdersPage` under 30 lines, with a unit test for `calcTotals`.'),
      solution: {
        lang: 'tsx',
        code: `// features/orders/lib/calcTotals.ts
export type Order = { id: string; total: number; status: 'preparing' | 'delivered' | 'cancelled' };
export function calcTotals(orders: Order[]) {
  const delivered = orders.filter((o) => o.status === 'delivered');
  return { count: delivered.length, spent: delivered.reduce((s, o) => s + o.total, 0) };
}

// features/orders/api/orders.ts
export const ordersQuery = (status?: string) =>
  queryOptions({ queryKey: ['orders', { status }], queryFn: () => http.get<Order[]>('/orders', { params: { status } }) });
export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => http.post(\`/orders/\${id}/cancel\`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });
}

// features/orders/hooks/useOrders.ts
export function useOrders() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? undefined;
  const query = useQuery(ordersQuery(status));
  const totals = useMemo(() => calcTotals(query.data ?? []), [query.data]);
  return { ...query, totals, status, setStatus: (s: string) => setParams(s ? { status: s } : {}) };
}

// features/orders/routes/OrdersPage.tsx
export function OrdersPage() {
  const { data = [], isPending, totals, status, setStatus } = useOrders();
  const [cancelId, setCancelId] = useState<string | null>(null);
  if (isPending) return <OrdersSkeleton />;
  return (
    <>
      <OrdersSummary count={totals.count} spent={totals.spent} />
      <StatusFilter value={status} onChange={setStatus} />
      <OrdersTable orders={data} onCancel={setCancelId} />
      {cancelId && <CancelOrderDialog orderId={cancelId} onClose={() => setCancelId(null)} />}
    </>
  );
}

// features/orders/lib/calcTotals.test.ts
test('counts only delivered orders', () => {
  expect(calcTotals([
    { id: '1', total: 100, status: 'delivered' },
    { id: '2', total: 50, status: 'cancelled' },
  ])).toEqual({ count: 1, spent: 100 });
});`,
      },
      explanation: t(
        'كل طبقة ليها مسؤولية واحدة: الـ API بيعرف الـ endpoints، الـ hook بيجمع URL state و data و derived values، الـ pure function سهلة في الاختبار، والصفحة بقت composition بسيط. حالة الـ modal بس فضلت local لأنها UI state مالهاش لازمة برا الصفحة.',
        'Each layer has one responsibility: the API knows endpoints, the hook combines URL state, data and derived values, the pure function is easy to test, and the page became simple composition. Only the modal state stays local because it is UI state irrelevant outside the page.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي بتنظم تطبيق React كبير لفريق من 10 developers؟', 'How do you structure a large React app for a team of 10 developers?'),
      a: t(
        'Feature-based folders لكل feature فيها api و components و hooks و routes و public `index.ts`. طبقة `shared` (design system، http client، utils) مابتعرفش حاجة عن الـ business. قواعد imports متفروضة بـ ESLint. Server state في TanStack Query، URL state في الـ router، global client state قليل في Zustand. Error boundaries لكل route، lazy routes، TypeScript strict، integration tests بـ RTL + MSW، و CI بيشغل lint و types و tests. وكل ده موثق في ADRs قصيرة.',
        'Feature-based folders, each with api, components, hooks, routes and a public `index.ts`. A `shared` layer (design system, http client, utils) that knows nothing about the business. Import rules enforced with ESLint. Server state in TanStack Query, URL state in the router, minimal global client state in Zustand. Error boundaries per route, lazy routes, strict TypeScript, integration tests with RTL + MSW, and CI running lint, types and tests — documented in short ADRs.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('إيه هي compound components وإمتى تستخدمها؟', 'What are compound components and when do you use them?'),
      a: t(
        'مجموعة components بتشتغل مع بعض وبتشارك state ضمني عن طريق Context (زي `<Tabs>` و `<Tabs.List>` و `<Tabs.Panel>`). بتستخدمها لما component بدأ ياخد props كتير عشان يتحكم في الـ structure — بدل ما تضيف `showX`، الـ consumer بيركب الأجزاء اللي عايزها. أمثلة: Tabs، Accordion، Select، Menu.',
        'A set of components that work together and share implicit state via Context (like `<Tabs>`, `<Tabs.List>` and `<Tabs.Panel>`). Use them when a component accumulates props to control structure — instead of adding `showX`, consumers assemble the parts they need. Examples: Tabs, Accordion, Select, Menu.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['react-custom-hooks', 'react-state-management', 'react-data-fetching', 'react-testing', 'fe-arch'],
  realWorld: [
    t('مكتبات زي Radix و shadcn/ui مبنية على compound components و headless patterns.', 'Libraries like Radix and shadcn/ui are built on compound components and headless patterns.'),
    t('الشركات اللي فيها فرق كتير بتستخدم feature folders مع ESLint boundaries عشان الفرق ماتكسرش كود بعض.', 'Companies with many teams use feature folders with ESLint boundaries so teams do not break each other\'s code.'),
  ],
};

export default lesson;
