import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const group = t('معمارية الـ Frontend', 'Frontend Architecture');

export const lessons: Lesson[] = [
  // ───────────────────────────────────────────── 1. fe-arch-component-architecture
  {
    id: 'fe-arch-component-architecture',
    title: t('معمارية الـ Components و Separation of Concerns', 'Component Architecture and Separation of Concerns'),
    summary: t(
      'إزاي تقسّم الـ UI لـ components ليها مسؤولية واحدة: UI primitives و feature components و pages، فصل الـ data عن الـ view، وتصميم API لـ component يتعاد استخدامه من غير ما يتحول لوحش فيه 30 prop.',
      'How to split a UI into components with one responsibility each: UI primitives, feature components and pages, separating data from view, and designing a reusable component API that does not grow into a 30-prop monster.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group,
    prerequisites: ['react', 'angular'],
    objectives: [
      t('تفرق بين الـ UI primitives والـ feature components والـ pages ومسؤولية كل نوع', 'Distinguish UI primitives, feature components and pages, and the responsibility of each'),
      t('تفصل الـ data fetching والـ business logic والـ formatting عن الـ rendering', 'Separate data fetching, business logic and formatting from rendering'),
      t('تصمم component API بالـ composition بدل الـ boolean props', 'Design component APIs with composition instead of boolean props'),
      t('تطبق قاعدة اتجاه الـ dependencies بين الطبقات', 'Apply the dependency-direction rule between layers'),
    ],
    sections: [
      sec('what-why', t('يعني إيه Frontend architecture وليه تهمك؟', 'What is frontend architecture and why care?'), [
        p(
          "بص، الـ architecture مش رسمة حلوة في الـ README. هي **القرارات اللي بتحدد تكلفة التغيير**: لما الـ PM يقول \"عايزين نغير شكل كارت المنتج\" أو \"عايزين نجيب الداتا من API جديد\"، هتعدل في ملف واحد ولا في 40؟ الـ frontend النهارده فيه routing و state و caching و auth و forms و real-time — يعني تطبيق كامل، مش صفحة HTML.",
          "Architecture is not a nice diagram in the README. It is **the set of decisions that determine the cost of change**: when the PM says \"change the product card design\" or \"fetch this data from a new API\", do you edit one file or forty? A modern frontend has routing, state, caching, auth, forms and real-time updates — it is a full application, not an HTML page.",
        ),
        ul(
          ["**Cohesion عالية**: الحاجات اللي بتتغير مع بعض تبقى جنب بعض (نفس الـ feature folder).", "**High cohesion**: things that change together live together (same feature folder)."],
          ["**Coupling قليل**: تغيير الـ API client مايكسرش 50 component.", "**Low coupling**: changing the API client does not break 50 components."],
          ["**حدود واضحة**: كل طبقة عارفة هي مسموح لها تستورد من مين.", "**Clear boundaries**: every layer knows what it may import from."],
          ["**قابلية الاختبار**: الـ logic في functions و hooks ممكن تختبرها من غير DOM.", "**Testability**: logic lives in functions and hooks that can be tested without a DOM."],
        ),
        info(
          "المبادئ هنا هي نفس [[se-principles|مبادئ الـ Software Engineering]] (SRP، DIP، separation of concerns) بس مطبقة على UI. الأمثلة بـ React، ونفس الفكرة بالظبط في [[angular|Angular]] (standalone components + services).",
          "The principles here are the same [[se-principles|software engineering principles]] (SRP, DIP, separation of concerns) applied to UI. Examples use React; the same ideas map directly onto [[angular|Angular]] (standalone components + services).",
        ),
      ]),
      sec('component-kinds', t('أنواع الـ Components ومسؤولية كل نوع', 'Kinds of components and their responsibilities'), [
        p(
          "مش كل الـ components زي بعض. لما تصنفهم، بتعرف كل واحد مسموح له يعمل إيه. التقسيم ده عملي ومستخدم في مشاريع كبيرة كتير:",
          "Not all components are equal. Classifying them tells you what each one is allowed to do. This practical split is used in many large codebases:",
        ),
        table(
          [t('النوع', 'Kind'), t('أمثلة', 'Examples'), t('يعرف إيه؟', 'What it knows'), t('مايعرفش إيه؟', 'What it must not know')],
          [t('UI primitive', 'UI primitive'), '`Button`, `Input`, `Modal`, `Card`', t('الشكل والـ accessibility', 'Look and accessibility'), t('أي business أو API', 'Any business rules or APIs')],
          [t('Composite / pattern', 'Composite / pattern'), '`DataTable`, `SearchBox`, `Pagination`', t('سلوك UI عام', 'Generic UI behavior'), t('شكل داتا معين (منتج، أوردر)', 'Specific domain data (product, order)')],
          [t('Feature component', 'Feature component'), '`ProductCard`, `CheckoutForm`, `CartSummary`', t('الـ domain والـ hooks بتاعة الـ feature', 'The domain and the feature\'s hooks'), t('تفاصيل features تانية', 'Internals of other features')],
          [t('Page / route', 'Page / route'), '`ProductPage`, `CheckoutPage`', t('الـ URL params والـ layout وتجميع الـ features', 'URL params, layout and composing features'), t('تفاصيل الـ rendering الصغيرة', 'Low-level rendering details')],
        ),
        p(
          "الفكرة القديمة \"Container vs Presentational\" (smart/dumb) لسه صحيحة كفكرة، بس في React الحديث الـ \"container\" بقى غالباً **custom hook**: الـ hook يجيب الداتا ويحسب، والـ component يعرض بس. في Angular نفس الكلام: الـ service فيه الـ logic والـ component رفيع.",
          "The old \"container vs presentational\" (smart/dumb) idea is still valid, but in modern React the \"container\" is usually a **custom hook**: the hook fetches and computes, the component only renders. Angular is the same: the service holds the logic and the component stays thin.",
        ),
        diagram(t(`
          flowchart TD
            P["Page: ProductPage"] --> F1["Feature: ProductDetails"]
            P --> F2["Feature: AddToCart"]
            F1 --> H1["Hook: useProduct id"]
            F2 --> H2["Hook: useCart"]
            H1 --> API["API layer: productsApi"]
            H2 --> API2["API layer: cartApi"]
            F1 --> UI["UI: Card, Price, Badge"]
            F2 --> UI2["UI: Button, QuantityInput"]
        `, `
          flowchart TD
            P["Page: ProductPage"] --> F1["Feature: ProductDetails"]
            P --> F2["Feature: AddToCart"]
            F1 --> H1["Hook: useProduct id"]
            F2 --> H2["Hook: useCart"]
            H1 --> API["API layer: productsApi"]
            H2 --> API2["API layer: cartApi"]
            F1 --> UI["UI: Card, Price, Badge"]
            F2 --> UI2["UI: Button, QuantityInput"]
        `), t('الـ page بتجمّع features، والـ features بتستخدم hooks و UI primitives، والـ hooks بس هي اللي تكلم الـ API layer.', 'Pages compose features, features use hooks and UI primitives, and only hooks talk to the API layer.')),
      ]),
      sec('separation-of-concerns', t('الـ Separation of concerns عملياً: فك component \"بيعمل كل حاجة\"', 'Separation of concerns in practice: untangling a do-everything component'), [
        p(
          "خد component زي ده — شفته في مشاريع حقيقية كتير. بيعمل fetch، وبيعمل map للـ response، وبيحسب الخصم، وبيعمل format للفلوس، وبيعرض. أي تغيير في أي حاجة من دول يلمس نفس الملف، ومش هتقدر تختبر حساب الخصم من غير ما تعمل render وتعمل mock للـ fetch.",
          "Take a component like this — seen in many real projects. It fetches, maps the response, computes the discount, formats money and renders. Any change to any of those touches the same file, and you cannot test the discount math without rendering and mocking fetch.",
        ),
        code('tsx', `
          // ❌ BEFORE: one component, five responsibilities
          export function OrderSummary({ orderId }: { orderId: string }) {
            const [order, setOrder] = useState<any>(null);
            useEffect(() => {
              fetch('/api/orders/' + orderId)
                .then((r) => r.json())
                .then((raw) => setOrder({ ...raw, total: raw.total_cents / 100 }));
            }, [orderId]);
            if (!order) return <p>Loading...</p>;
            const discount = order.items.length >= 3 ? order.total * 0.1 : 0;
            return (
              <div>
                <h2>Order #{order.id}</h2>
                <p>{(order.total - discount).toFixed(2)} EGP</p>
              </div>
            );
          }
        `, {
          notes: [
            [5, 'الـ URL والـ transport متكتبين جوه الـ UI.', 'URL and transport are hard-coded inside the UI.'],
            [7, 'تحويل شكل الـ API (cents) جوه الـ component.', 'API shape mapping (cents) inside the component.'],
            [10, 'business rule مدفونة في الـ render — مش قابلة للاختبار لوحدها.', 'A business rule buried in render — not testable in isolation.'],
          ],
        }),
        p(
          "نفس الكود بعد ما نوزع المسؤوليات على 4 طبقات. لاحظ إن كل جزء بقى ليه سبب واحد يتغير عشانه:",
          "The same code after distributing responsibilities across four layers. Notice each part now has exactly one reason to change:",
        ),
        code('tsx', `
          // api/orders.ts — transport + mapping (one place knows the backend shape)
          export async function getOrder(id: string): Promise<Order> {
            const raw = await http.get<OrderDto>(\`/orders/\${id}\`);
            return { id: raw.id, items: raw.items, total: raw.total_cents / 100 };
          }

          // domain/pricing.ts — pure business rules, trivially unit-testable
          export const orderDiscount = (o: Order) => (o.items.length >= 3 ? o.total * 0.1 : 0);

          // features/orders/useOrder.ts — data + loading/error state
          export const useOrder = (id: string) =>
            useQuery({ queryKey: ['order', id], queryFn: () => getOrder(id) });

          // features/orders/OrderSummary.tsx — rendering only
          export function OrderSummary({ orderId }: { orderId: string }) {
            const { data: order, isPending, error } = useOrder(orderId);
            if (isPending) return <Skeleton lines={2} />;
            if (error) return <ErrorState error={error} />;
            return (
              <Card>
                <h2>Order #{order.id}</h2>
                <Money amount={order.total - orderDiscount(order)} />
              </Card>
            );
          }
        `, {
          notes: [
            ['2-5', 'لو الـ backend غيّر `total_cents` بتعدل هنا بس.', 'If the backend renames `total_cents`, you change only this file.'],
            [8, 'pure function: input → output، تختبرها بسطر واحد.', 'A pure function: input → output, testable in one line.'],
            ['11-12', 'الـ hook بيخبي إزاي بنجيب الداتا (TanStack Query هنا) — [[react|React module]].', 'The hook hides how data is fetched (TanStack Query here) — see the [[react|React module]].'],
            ['17-18', 'الـ component بيتعامل مع الـ states التلاتة (loading/error/success) صراحة.', 'The component handles all three states (loading/error/success) explicitly.'],
          ],
        }),
        tip(
          "اختبار سريع: لو مش قادر تقول وظيفة الـ component في جملة واحدة من غير كلمة \"و\"، يبقى بيعمل أكتر من حاجة.",
          "Quick test: if you cannot describe a component's job in one sentence without the word \"and\", it is doing too much.",
        ),
      ]),
      sec('reusable-api', t('تصميم Reusable components: الـ Composition بدل الـ props flags', 'Designing reusable components: composition over prop flags'), [
        p(
          "أشهر طريقة component \"reusable\" يبوظ: كل استخدام جديد يضيف boolean prop. بعد سنة يبقى عندك `<Card showHeader hideFooter compact withImage imageLeft isDanger ... />` وكل تركيبة فيها bug. الحل هو **composition**: الـ component يدّي slots، والمستخدم يحط اللي هو عايزه.",
          "The most common way a \"reusable\" component rots: every new use case adds a boolean prop. A year later you have `<Card showHeader hideFooter compact withImage imageLeft isDanger ... />` and every combination has a bug. The fix is **composition**: the component exposes slots and the caller fills them.",
        ),
        code('tsx', `
          // ❌ configuration explosion
          <Modal title="Delete?" showCancel confirmText="Delete" danger hideCloseIcon onConfirm={del} />

          // ✅ compound components: structure is visible at the call site
          <Modal open={open} onOpenChange={setOpen}>
            <Modal.Header>Delete product?</Modal.Header>
            <Modal.Body>This cannot be undone.</Modal.Body>
            <Modal.Footer>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button variant="danger" onClick={del}>Delete</Button>
            </Modal.Footer>
          </Modal>
        `, {
          notes: [
            [5, 'الـ Modal controlled: الأب يملك الـ `open` (زي الـ controlled inputs).', 'The Modal is controlled: the parent owns `open` (like controlled inputs).'],
            ['6-12', 'أي footer غريب (3 زراير، checkbox) مش محتاج prop جديد.', 'Any unusual footer (three buttons, a checkbox) needs no new prop.'],
          ],
        }),
        h('قواعد لـ API نضيف', 'Rules for a clean component API'),
        ul(
          ["**`variant` بدل booleans**: `variant=\"primary\" | \"danger\" | \"ghost\"` بيمنع تركيبات مستحيلة زي `primary danger`.", "**`variant` instead of booleans**: `variant=\"primary\" | \"danger\" | \"ghost\"` makes impossible combos like `primary danger` unrepresentable."],
          ["**مرر الـ native props**: `...rest` لـ `<button>` عشان `type` و `aria-*` و `disabled` يشتغلوا من غير ما تعيد تعريفهم.", "**Forward native props**: spread `...rest` onto `<button>` so `type`, `aria-*` and `disabled` just work."],
          ["**Controlled + uncontrolled**: ادعم `value/onChange` و `defaultValue` زي الـ inputs العادية.", "**Controlled + uncontrolled**: support `value/onChange` and `defaultValue`, like native inputs."],
          ["**مفيش fetch جوه UI primitive**: الـ `Select` ياخد `options`، مايجيبش المدن من الـ API بنفسه.", "**No fetching inside primitives**: a `Select` receives `options`; it never fetches cities itself."],
          ["**قاعدة التلاتة**: ماتعملش abstraction غير لما تشوف الحاجة متكررة 3 مرات فعلاً.", "**Rule of three**: abstract only after you have seen real duplication three times."],
        ),
        code('tsx', `
          type ButtonProps = React.ComponentProps<'button'> & {
            variant?: 'primary' | 'danger' | 'ghost';
            size?: 'sm' | 'md';
          };

          export function Button({ variant = 'primary', size = 'md', className, ...rest }: ButtonProps) {
            return <button className={cn('btn', \`btn-\${variant}\`, \`btn-\${size}\`, className)} {...rest} />;
          }
        `, {
          notes: [
            [1, '`ComponentProps<\'button\'>` بيورّث كل الـ native attributes بالـ types بتاعتها.', '`ComponentProps<\'button\'>` inherits every native attribute with correct types.'],
            [7, 'في React 19 الـ `ref` بقى prop عادي، فمش محتاج `forwardRef`.', 'In React 19 `ref` is a regular prop, so `forwardRef` is no longer needed.'],
          ],
        }),
        version("React 19: الـ `ref` بيتبعت كـ prop عادي للـ function components، و `forwardRef` بقى legacy.", "React 19: `ref` is passed as a regular prop to function components; `forwardRef` is now legacy."),
      ]),
      sec('dependency-direction', t('اتجاه الـ Dependencies بين الطبقات', 'Dependency direction between layers'), [
        p(
          "أهم قاعدة معمارية في الـ frontend: **الـ imports تمشي في اتجاه واحد** — من الأعلى (pages) للأسفل (shared). الـ `Button` عمره ما يستورد من `features/cart`. ولو feature محتاج حاجة من feature تاني، يا إما تنزل لـ shared، يا إما الـ page هي اللي تربطهم.",
          "The most important architectural rule in a frontend: **imports flow one way** — from the top (pages) to the bottom (shared). `Button` never imports from `features/cart`. If one feature needs something from another, either move it down to shared, or let the page wire them together.",
        ),
        diagram(`
          flowchart TB
            app["app / routes"] --> features["features/*"]
            features --> entities["entities / domain"]
            features --> shared["shared: ui, lib, api"]
            entities --> shared
            features -.-x|"forbidden"| features2["another feature"]
        `, t('الأسهم = مسموح يستورد من. الـ shared مايعرفش حاجة عن اللي فوقه.', 'Arrows mean "may import from". Shared knows nothing about the layers above it.')),
        p(
          "القاعدة دي متتطبقش بالنوايا الحسنة — بتتطبق بـ tooling: `eslint-plugin-boundaries` أو `no-restricted-imports` أو Nx module boundaries. هنفصل ده في [[fe-arch-folder-structure]].",
          "This rule is not enforced by good intentions — it is enforced by tooling: `eslint-plugin-boundaries`, `no-restricted-imports` or Nx module boundaries. Covered in detail in [[fe-arch-folder-structure]].",
        ),
        mistake(
          "إنك تعمل `shared/components` فيه كل حاجة \"ممكن\" تتعاد. النتيجة: `shared` بيعرف عن المنتجات والأوردرات، وبقى أكبر فولدر في المشروع ومحدش يقدر يمسحه. الـ shared للحاجات الـ domain-agnostic بس.",
          "Making `shared/components` the home of everything that \"might\" be reused. Result: `shared` knows about products and orders, becomes the largest folder, and nobody dares delete from it. Shared is only for domain-agnostic things.",
        ),
        best(
          "ابدأ الـ component جوه الـ feature بتاعه (colocation). لما feature تاني يحتاجه فعلاً، انقله لـ shared وشيل منه أي معرفة بالـ domain.",
          "Start a component inside its feature (colocation). When a second feature genuinely needs it, promote it to shared and strip any domain knowledge from it.",
        ),
      ]),
      sec('mistakes-best', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        mistake(
          "الـ Premature abstraction: تعمل `GenericForm` بـ JSON config من أول يوم. أي form حقيقي فيه استثناء، فبتضيف escape hatches لحد ما الـ config يبقى لغة برمجة ضعيفة.",
          "Premature abstraction: building a JSON-configured `GenericForm` on day one. Every real form has an exception, so you add escape hatches until the config becomes a weak programming language.",
        ),
        mistake(
          "الـ Prop drilling 6 مستويات عشان تتجنب context — أو العكس: كل حاجة في global store. اختار مكان الـ state حسب مين محتاجه ([[fe-arch-state-management]]).",
          "Drilling props six levels to avoid context — or the opposite, putting everything in a global store. Place state according to who needs it ([[fe-arch-state-management]]).",
        ),
        best(
          "خلي الـ component يتعامل مع الـ 4 states صراحة: loading و error و empty و success. الـ empty state بالذات بيتنسى دايماً.",
          "Make components handle all four states explicitly: loading, error, empty and success. The empty state is the one everybody forgets.",
        ),
        best(
          "الـ business rules في pure functions، والـ side effects في hooks/services، والـ JSX للعرض بس. ده بيخلي 80% من الـ logic يتختبر بـ unit tests سريعة ([[fe-arch-testing-strategies]]).",
          "Business rules in pure functions, side effects in hooks/services, JSX for display only. This makes 80% of the logic testable with fast unit tests ([[fe-arch-testing-strategies]]).",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`Select` component جوه `shared/ui` محتاج قايمة المحافظات. فين يتجاب الـ data؟', 'A `Select` in `shared/ui` needs the list of governorates. Where should the data be fetched?'),
        options: [
          t('جوه الـ Select نفسه بـ useEffect', 'Inside the Select with useEffect'),
          t('في feature hook، وتتبعت للـ Select كـ `options`', 'In a feature hook, passed to the Select as `options`'),
          t('في global store لازم', 'Always in a global store'),
          t('في الـ CSS', 'In CSS'),
        ],
        answer: 1,
        explanation: t('الـ UI primitive مايعرفش الـ domain ولا الـ API؛ الـ feature هي اللي تجيب وتمرر.', 'A UI primitive knows neither the domain nor the API; the feature fetches and passes data down.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `variant="danger"` أحسن من `isDanger` + `isPrimary`؟', 'Why is `variant="danger"` better than `isDanger` + `isPrimary`?'),
        options: [
          t('أسرع في الـ runtime', 'It is faster at runtime'),
          t('بيمنع تركيبات مستحيلة على مستوى الـ type', 'It makes impossible combinations unrepresentable at the type level'),
          t('React بيطلب كده', 'React requires it'),
          t('مفيش فرق', 'There is no difference'),
        ],
        answer: 1,
        explanation: t('union type واحد = حالة واحدة صالحة في المرة؛ booleans كتير = 2^n تركيبة.', 'A single union means exactly one valid state; n booleans mean 2^n combinations.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي import مخالف لاتجاه الـ dependencies؟', 'Which import violates dependency direction?'),
        options: [
          '`features/cart` → `shared/ui/Button`',
          '`app/routes` → `features/cart`',
          '`shared/ui/Button` → `features/cart/useCart`',
          '`features/cart` → `shared/api/http`',
        ],
        answer: 2,
        explanation: t('الـ shared لازم مايعرفش أي حاجة عن الـ features اللي فوقه.', 'Shared must know nothing about the features above it.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في React الحديث، الـ \"container\" في نمط container/presentational غالباً بقى إيه؟', 'In modern React, what usually replaces the "container" in the container/presentational pattern?'),
        options: [t('Class component', 'A class component'), t('Custom hook', 'A custom hook'), t('HOC', 'An HOC'), t('Redux connect', 'Redux connect')],
        answer: 1,
        explanation: t('الـ hook بيجمع الـ data والـ logic والـ component بيعرض بس.', 'The hook gathers data and logic; the component only renders.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('فك ProductList', 'Untangle ProductList'),
        difficulty: 'intermediate',
        requirements: [
          t('component بيعمل fetch لـ `/api/products?category=x` وبيفلتر المنتجات اللي مش متاحة وبيرتب بالسعر وبيعرض grid', 'A component fetches `/api/products?category=x`, filters out unavailable products, sorts by price and renders a grid'),
          t('قسمه لـ: api function، pure function للفلترة والترتيب، hook، و component للعرض', 'Split it into: an API function, a pure filter/sort function, a hook and a view component'),
          t('اكتب unit test للـ pure function', 'Write a unit test for the pure function'),
        ],
        hints: [t('الـ pure function تاخد `Product[]` وترجع `Product[]` من غير ما تعدل الـ input.', 'The pure function takes `Product[]` and returns `Product[]` without mutating the input.')],
        expected: t('4 ملفات، كل واحد ليه سبب واحد للتغيير، والـ test مش محتاج DOM.', 'Four files, each with a single reason to change, and a test that needs no DOM.'),
        solution: {
          lang: 'tsx',
          code: `// shared/api/products.ts
export const getProducts = (category: string) =>
  http.get<Product[]>(\`/products?category=\${encodeURIComponent(category)}\`);

// entities/product/visibleProducts.ts
export const visibleProducts = (list: Product[]) =>
  list.filter((p) => p.available).toSorted((a, b) => a.price - b.price);

// features/catalog/useCatalog.ts
export const useCatalog = (category: string) =>
  useQuery({
    queryKey: ['products', category],
    queryFn: () => getProducts(category),
    select: visibleProducts,
  });

// features/catalog/ProductList.tsx
export function ProductList({ category }: { category: string }) {
  const { data = [], isPending } = useCatalog(category);
  if (isPending) return <GridSkeleton />;
  if (data.length === 0) return <EmptyState text="No products yet" />;
  return <Grid>{data.map((p) => <ProductCard key={p.id} product={p} />)}</Grid>;
}

// visibleProducts.test.ts
test('hides unavailable and sorts by price', () => {
  const out = visibleProducts([
    { id: '1', price: 50, available: true },
    { id: '2', price: 10, available: false },
    { id: '3', price: 20, available: true },
  ] as Product[]);
  expect(out.map((p) => p.id)).toEqual(['3', '1']);
});`,
        },
        explanation: t(
          "`toSorted` بيرجع array جديد فالـ cache بتاع الـ query مايتعدلش. الـ `select` في TanStack Query بيطبق الـ pure function على الـ cached data. والـ empty state متعالج صراحة.",
          "`toSorted` returns a new array so the query cache is never mutated. TanStack Query's `select` applies the pure function to cached data. The empty state is handled explicitly.",
        ),
      },
    ],
    interview: [
      {
        q: t('إزاي تقرر إن component محتاج يتقسم؟', 'How do you decide that a component should be split?'),
        a: t(
          "علامات: بيتغير لأسباب مختلفة (تصميم + API + business rule)، فيه أكتر من مستوى abstraction (fetch جنب `<div>`)، صعب تختبره من غير mocks كتير، أو الـ props بقت كتير ومتعارضة. بقسمه حسب المسؤولية: الـ data في hook، الـ rules في pure functions، والـ UI في components صغيرة. وماقسمش لمجرد إن الملف طويل — 200 سطر cohesive أحسن من 10 ملفات بتنط بينهم.",
          "Signals: it changes for different reasons (design + API + business rule), mixes abstraction levels (fetch next to `<div>`), is hard to test without many mocks, or its props are numerous and conflicting. I split by responsibility: data in a hook, rules in pure functions, UI in small components. I do not split just because a file is long — 200 cohesive lines beat ten files you have to jump between.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه رأيك في الـ atomic design؟', 'What do you think of atomic design?')],
      },
      {
        q: t('عندك `Card` فيه 25 prop وكل فريق بيضيف واحد. هتعمل إيه؟', 'Your `Card` has 25 props and every team adds another. What do you do?'),
        a: t(
          "أحوله لـ compound components أو slots (`Card.Header`، `Card.Media`، `Card.Footer`) وأخلي الـ variants محدودة بـ union type. أعمل codemod أو deprecation تدريجي للـ props القديمة، وأوثق في Storybook. الهدف إن الحالات الخاصة تتعمل بالـ composition عند المستخدم مش بـ flags جوه الـ Card.",
          "Convert it to compound components or slots (`Card.Header`, `Card.Media`, `Card.Footer`) and restrict variants to a union type. Run a codemod or gradual deprecation of the old props and document in Storybook. Special cases should be composed at the call site, not handled by flags inside the Card.",
        ),
        level: 'mid',
        kind: 'scenario',
        mistakes: [t('إنك تضيف prop رقم 26', 'Adding prop number 26')],
      },
      {
        q: t('إيه الفرق بين reusable و generic؟', 'What is the difference between reusable and generic?'),
        a: t(
          "الـ reusable معناه إنه بيتستخدم في أكتر من مكان **بنفس المعنى**. الـ generic معناه إنه بيحاول يغطي كل الحالات الممكنة. الـ generic بدري بيعمل coupling مخفي وتعقيد. الأحسن: components صغيرة قابلة للـ composition، وتعميم بعد ما تشوف تكرار حقيقي.",
          "Reusable means used in several places **with the same meaning**. Generic means trying to cover every possible case. Premature genericity creates hidden coupling and complexity. Prefer small composable components and generalize after seeing real duplication.",
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['fe-arch-folder-structure', 'fe-arch-state-management', 'fe-arch-design-systems', 'react', 'angular', 'se-principles', 'patterns'],
    realWorld: [
      t('مشاريع e-commerce كبيرة بتفصل `ProductCard` (feature) عن `Card` (UI) عشان فريق الـ design system يغير الشكل من غير ما يلمس الـ business.', 'Large e-commerce codebases separate `ProductCard` (feature) from `Card` (UI) so the design-system team can restyle without touching business code.'),
      t('مكتبات زي Radix UI و shadcn/ui مبنية بالكامل على compound components.', 'Libraries such as Radix UI and shadcn/ui are built entirely on compound components.'),
      t('الـ code review في الشركات بيرفض fetch جوه `shared/ui` بقاعدة lint.', 'Code review in many companies rejects fetching in `shared/ui` via a lint rule.'),
    ],
  },
  // ───────────────────────────────────────────── 2. fe-arch-folder-structure
  {
    id: 'fe-arch-folder-structure',
    title: t('الـ Feature-based architecture وهيكلة الفولدرات', 'Feature-Based Architecture and Folder Structure'),
    summary: t(
      'ليه التقسيم حسب النوع (`components/`، `hooks/`، `services/`) بيقع في المشاريع الكبيرة، وإزاي تبني هيكل حسب الـ feature بـ public API لكل feature وحدود بتتفرض بالـ lint.',
      'Why grouping by type (`components/`, `hooks/`, `services/`) collapses in large projects, and how to build a feature-based structure with a public API per feature and boundaries enforced by lint.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group,
    prerequisites: ['fe-arch-component-architecture'],
    objectives: [
      t('تقارن بين التقسيم by-type والتقسيم by-feature', 'Compare by-type and by-feature organization'),
      t('تصمم فولدر feature بـ public API (`index.ts`) واضح', 'Design a feature folder with a clear public API (`index.ts`)'),
      t('تفرض حدود الـ imports بـ ESLint', 'Enforce import boundaries with ESLint'),
      t('تعرف مشاكل الـ barrel files وإمتى تستخدم monorepo', 'Know the pitfalls of barrel files and when a monorepo helps'),
    ],
    sections: [
      sec('by-type-vs-feature', t('By type ولا by feature؟', 'By type or by feature?'), [
        p(
          "أغلب الـ tutorials بتبدأ بالتقسيم حسب النوع: كل الـ components في فولدر، وكل الـ hooks في فولدر. ده ماشي في مشروع فيه 15 ملف. لكن في مشروع فيه 400 ملف، تعديل واحد في \"الـ checkout\" بيخليك تفتح 6 فولدرات، ومحدش يعرف أنهي hook بيستخدمه مين، ومسح feature قديمة بقى مستحيل.",
          "Most tutorials start by grouping by type: all components in one folder, all hooks in another. That works with 15 files. With 400 files, one change to \"checkout\" has you opening six folders, nobody knows which hook is used by whom, and deleting an old feature becomes impossible.",
        ),
        code('text', `
          # ❌ by type                     # ✅ by feature
          src/                             src/
            components/                      app/            # routing, providers, layout
              CartItem.tsx                   features/
              CheckoutForm.tsx                 cart/
              ProductCard.tsx                    ui/CartItem.tsx
              LoginForm.tsx                      model/useCart.ts
            hooks/                               api/cartApi.ts
              useCart.ts                         index.ts       # public API
              useAuth.ts                       checkout/
            services/                          auth/
              cartApi.ts                     shared/
              authApi.ts                       ui/  lib/  api/  config/
        `),
        table(
          [t('المعيار', 'Criterion'), t('By type', 'By type'), t('By feature', 'By feature')],
          [t('مشروع صغير', 'Small project'), t('ممتاز وبسيط', 'Simple and fine'), t('ممكن يبقى overkill', 'Can be overkill')],
          [t('تعديل feature واحدة', 'Changing one feature'), t('ملفات متفرقة في كل حتة', 'Files scattered everywhere'), t('فولدر واحد', 'One folder')],
          [t('مسح feature', 'Deleting a feature'), t('خطر وصعب', 'Risky and hard'), t('امسح الفولدر', 'Delete the folder')],
          [t('Ownership بين الفرق', 'Team ownership'), t('مش واضح', 'Unclear'), t('فريق لكل feature (CODEOWNERS)', 'A team per feature (CODEOWNERS)')],
          [t('Lazy loading', 'Lazy loading'), t('صعب تحدد الحدود', 'Hard to find boundaries'), t('الـ feature = chunk طبيعي', 'A feature is a natural chunk')],
        ),
        tip(
          "مش لازم تبدأ بالـ feature structure من أول يوم. ابدأ بسيط، ولما توصل لـ 3-4 features واضحة، اعمل الـ refactor. المهم ماتستناش لحد ما المشروع يبقى 1000 ملف.",
          "You do not need a feature structure on day one. Start simple, and once you have 3–4 clear features, refactor. Just do not wait until the project has 1000 files.",
        ),
      ]),
      sec('feature-anatomy', t('تشريح الـ feature والـ public API', 'Anatomy of a feature and its public API'), [
        p(
          "كل feature عبارة عن \"module صغير\" ليه داخل وخارج. الداخل (`ui/`، `model/`، `api/`، `lib/`) حر يتغير. الخارج هو `index.ts` بس — ده الـ contract مع باقي التطبيق. زي الـ restaurant: الزبون بيتعامل مع المنيو والكاشير، مايدخلش المطبخ.",
          "Each feature is a \"small module\" with an inside and an outside. The inside (`ui/`, `model/`, `api/`, `lib/`) is free to change. The outside is `index.ts` only — the contract with the rest of the app. Like a restaurant: customers deal with the menu and the cashier, never the kitchen.",
        ),
        code('typescript', `
          // features/cart/index.ts — the ONLY file others may import
          export { CartButton } from './ui/CartButton';
          export { CartDrawer } from './ui/CartDrawer';
          export { useCartCount } from './model/useCartCount';
          export type { CartItem } from './model/types';
          // NOT exported: cartApi, cartReducer, internal helpers
        `, {
          notes: [
            ['2-4', 'بس اللي الصفحات والـ features التانية محتاجاه فعلاً.', 'Only what pages and other features actually need.'],
            [6, 'التفاصيل الداخلية مخفية، فتقدر تغير الـ API client من غير ما حد يتأثر.', 'Internals stay hidden, so you can swap the API client without affecting anyone.'],
          ],
        }),
        code('tsx', `
          // app/routes/checkout.tsx
          import { CartDrawer } from '@/features/cart';              // ✅ public API
          import { cartApi } from '@/features/cart/api/cartApi';     // ❌ deep import
        `),
        h('الـ Segments جوه الـ feature', 'Segments inside a feature'),
        ul(
          ["`ui/` — الـ components الخاصة بالـ feature.", "`ui/` — the feature's components."],
          ["`model/` — الـ state والـ hooks والـ types والـ business rules.", "`model/` — state, hooks, types and business rules."],
          ["`api/` — نداءات الـ backend والـ mapping من DTO لـ model ([[fe-arch-api-layer]]).", "`api/` — backend calls and DTO-to-model mapping ([[fe-arch-api-layer]])."],
          ["`lib/` — helpers خاصة بالـ feature.", "`lib/` — feature-specific helpers."],
        ),
      ]),
      sec('layers', t('الطبقات: من app لـ shared', 'Layers: from app down to shared'), [
        p(
          "منهجيات زي **Feature-Sliced Design** بتقسم المشروع لطبقات، وكل طبقة مسموح لها تستورد من اللي تحتها بس. مش لازم تاخدها بالحرف، بس الفكرة مفيدة جداً:",
          "Methodologies such as **Feature-Sliced Design** split the project into layers, each allowed to import only from layers below it. You need not adopt it literally, but the idea is very useful:",
        ),
        table(
          [t('الطبقة', 'Layer'), t('فيها إيه', 'Contains'), t('مثال', 'Example')],
          ['`app`', t('الـ providers والـ routing والـ global styles', 'Providers, routing, global styles'), '`QueryClientProvider`, router'],
          ['`pages`', t('صفحة لكل route بتجمع widgets و features', 'One page per route composing widgets and features'), '`CheckoutPage`'],
          ['`widgets`', t('بلوكات UI كبيرة مركبة', 'Large composite UI blocks'), '`Header`, `ProductGallery`'],
          ['`features`', t('أفعال المستخدم اللي ليها قيمة', 'User actions with business value'), '`add-to-cart`, `apply-coupon`'],
          ['`entities`', t('الـ business entities', 'Business entities'), '`product`, `user`, `order`'],
          ['`shared`', t('حاجات مالهاش علاقة بالـ domain', 'Domain-agnostic code'), '`ui/Button`, `lib/date`, `api/http`'],
        ),
        diagram(`
          flowchart TB
            app --> pages --> widgets --> features --> entities --> shared
        `, t('كل طبقة تستورد من اللي تحتها بس. نفس الطبقة (feature من feature) ممنوع.', 'Each layer imports only from layers below. Same-layer imports (feature from feature) are forbidden.')),
        info(
          "لو feature `apply-coupon` محتاج يعرف إجمالي الـ cart: الإجمالي ده entity logic ينزل لـ `entities/cart`، أو الـ page تجيبه وتمرره. ده بيمنع شبكة imports بين الـ features بتخلي أي تغيير يكسر حاجة بعيدة.",
          "If `apply-coupon` needs the cart total, that total is entity logic that moves down to `entities/cart`, or the page reads it and passes it in. This prevents a web of cross-feature imports where any change breaks something far away.",
        ),
      ]),
      sec('enforcing', t('فرض الحدود بالـ tooling', 'Enforcing boundaries with tooling'), [
        p(
          "الحدود اللي في الـ README بس بتتكسر في أول deadline. خليها lint error:",
          "Boundaries that live only in the README break at the first deadline. Make them lint errors:",
        ),
        code('javascript', `
          // eslint.config.js (flat config)
          export default [
            {
              files: ['src/**/*.{ts,tsx}'],
              rules: {
                'no-restricted-imports': ['error', {
                  patterns: [
                    { group: ['@/features/*/*'], message: 'Import from the feature public API (index.ts).' },
                  ],
                }],
              },
            },
            {
              files: ['src/shared/**'],
              rules: {
                'no-restricted-imports': ['error', {
                  patterns: [{ group: ['@/features/*', '@/pages/*', '@/app/*'], message: 'shared must not depend on upper layers.' }],
                }],
              },
            },
          ];
        `, {
          notes: [
            [8, 'بيمنع الـ deep imports: `@/features/cart/api/x` ممنوع، `@/features/cart` مسموح.', 'Blocks deep imports: `@/features/cart/api/x` is forbidden, `@/features/cart` is allowed.'],
            ['14-19', 'قاعدة خاصة لـ shared: مايعرفش أي حاجة فوقه.', 'A dedicated rule for shared: it must know nothing above it.'],
          ],
        }),
        ul(
          ["`eslint-plugin-boundaries` أو `eslint-plugin-import` (`import/no-restricted-paths`) لقواعد أدق بين الطبقات.", "`eslint-plugin-boundaries` or `eslint-plugin-import` (`import/no-restricted-paths`) for finer layer rules."],
          ["`madge --circular src` أو `dependency-cruiser` لاكتشاف الـ circular dependencies في الـ CI.", "`madge --circular src` or `dependency-cruiser` to detect circular dependencies in CI."],
          ["في Nx: `@nx/enforce-module-boundaries` مع tags زي `scope:cart` و `type:ui`.", "In Nx: `@nx/enforce-module-boundaries` with tags such as `scope:cart` and `type:ui`."],
        ),
      ]),
      sec('barrels-monorepos', t('الـ Barrel files والـ Monorepos', 'Barrel files and monorepos'), [
        p(
          "الـ `index.ts` اللي بيعمل re-export اسمه **barrel**. مفيد كـ public API للـ feature، بس فيه فخين: (1) لو عملت barrel ضخم لـ `shared/ui` كله، بعض الـ bundlers والـ dev servers والـ test runners بيحملوا كل الملفات حتى لو استخدمت `Button` بس — ده بيبطأ الـ HMR والـ tests. (2) الـ barrels بتسهل الـ circular imports: `a/index` → `b` → `a/index`.",
          "An `index.ts` that re-exports is called a **barrel**. It is great as a feature public API, but has two traps: (1) a huge barrel for all of `shared/ui` can make some bundlers, dev servers and test runners load every file even if you use only `Button`, slowing HMR and tests. (2) Barrels make circular imports easy: `a/index` → `b` → `a/index`.",
        ),
        best(
          "barrel واحد صغير لكل feature (public API). للـ `shared/ui` استورد من الملف مباشرة (`@/shared/ui/button`) أو اتأكد إن الـ package فيه `\"sideEffects\": false` عشان الـ tree shaking ([[fe-arch-bundle-optimization]]).",
          "One small barrel per feature (its public API). For `shared/ui`, import files directly (`@/shared/ui/button`) or make sure the package declares `\"sideEffects\": false` for tree shaking ([[fe-arch-bundle-optimization]]).",
        ),
        p(
          "لما يبقى عندك أكتر من تطبيق (web + admin + mobile web) بيتشاركوا design system و API client، الـ **monorepo** (Nx أو Turborepo مع pnpm workspaces) بيخلي الـ shared code packages حقيقية بحدود و versions، مع build cache و \"affected\" builds.",
          "When several apps (web + admin + mobile web) share a design system and an API client, a **monorepo** (Nx or Turborepo with pnpm workspaces) turns shared code into real packages with boundaries and versions, plus build caching and \"affected\" builds.",
        ),
        code('text', `
          repo/
            apps/
              storefront/        # Next.js
              admin/             # React + Vite
            packages/
              ui/                # design system
              api-client/        # typed client generated from OpenAPI
              config-eslint/
            pnpm-workspace.yaml
            turbo.json
        `),
        h('نفس الأفكار في Angular و Next.js', 'The same ideas in Angular and Next.js'),
        ul(
          ["**Angular**: فولدر لكل feature فيه `*.routes.ts` و components و services، ويتعمله lazy load بـ `loadChildren`. الـ Angular CLI و Nx بيدعموا ده مباشرة.", "**Angular**: one folder per feature with `*.routes.ts`, components and services, lazy loaded via `loadChildren`. The Angular CLI and Nx support this directly."],
          ["**Next.js**: الفولدر `app/` للـ routing بس، والـ features في `src/features`، والـ private folders `_components` للـ colocation جوه الـ route.", "**Next.js**: keep `app/` for routing only, features in `src/features`, and private `_components` folders for colocation inside a route."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه أكبر ميزة للتقسيم by feature في مشروع كبير؟', 'What is the biggest benefit of by-feature organization in a large project?'),
        options: [
          t('ملفات أقل', 'Fewer files'),
          t('الحاجات اللي بتتغير مع بعض بتبقى جنب بعض (cohesion)', 'Things that change together live together (cohesion)'),
          t('أسرع في الـ runtime', 'Faster at runtime'),
          t('مش محتاج TypeScript', 'No TypeScript needed'),
        ],
        answer: 1,
        explanation: t('الـ cohesion بيقلل الملفات اللي تلمسها في كل تغيير ويسهل الـ ownership والمسح.', 'Cohesion reduces the files touched per change and simplifies ownership and deletion.'),
        difficulty: 'beginner',
      },
      {
        q: t('`features/coupon` محتاج إجمالي الـ cart من `features/cart`. الحل الأنضف؟', '`features/coupon` needs the cart total from `features/cart`. Cleanest fix?'),
        options: [
          t('deep import من `features/cart/model`', 'Deep import from `features/cart/model`'),
          t('ننقل منطق الإجمالي لـ `entities/cart` أو الـ page تمرره', 'Move total logic to `entities/cart`, or let the page pass it in'),
          t('ننسخ الكود', 'Copy the code'),
          t('global variable', 'A global variable'),
        ],
        answer: 1,
        explanation: t('الـ features مايستوردوش من بعض؛ المنطق المشترك ينزل طبقة.', 'Features do not import each other; shared logic moves down a layer.'),
        difficulty: 'intermediate',
      },
      {
        q: t('مشكلة barrel ضخم لـ `shared/ui` في الـ dev؟', 'The problem with a huge `shared/ui` barrel in development?'),
        options: [
          t('بيمنع TypeScript', 'It breaks TypeScript'),
          t('ممكن يخلي الأدوات تحمل كل الملفات ويسهل الـ circular imports', 'Tools may load every file, and it makes circular imports easy'),
          t('بيكسر الـ CSS', 'It breaks CSS'),
          t('مفيش مشكلة', 'No problem'),
        ],
        answer: 1,
        explanation: t('ده بيبطأ HMR والـ tests وممكن يعمل cycles.', 'It slows HMR and tests and can create cycles.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('أعد هيكلة مشروع by-type', 'Restructure a by-type project'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك `components/` و `hooks/` و `services/` لـ 3 features: auth و products و cart', 'You have `components/`, `hooks/` and `services/` for three features: auth, products and cart'),
          t('ارسم الهيكل الجديد by feature مع `shared/`', 'Draw the new by-feature tree with `shared/`'),
          t('اكتب `index.ts` لـ cart وقاعدة ESLint تمنع الـ deep imports', 'Write `index.ts` for cart and an ESLint rule forbidding deep imports'),
        ],
        solution: {
          lang: 'text',
          code: `src/
  app/                    # router, providers
  pages/                  # LoginPage, ProductsPage, CartPage
  features/
    auth/   { ui/LoginForm.tsx, model/useSession.ts, api/authApi.ts, index.ts }
    products/{ ui/ProductCard.tsx, model/useProducts.ts, api/productsApi.ts, index.ts }
    cart/   { ui/CartDrawer.tsx, model/useCart.ts, api/cartApi.ts, index.ts }
  shared/
    ui/ (Button, Modal)   api/http.ts   lib/money.ts

// features/cart/index.ts
export { CartDrawer } from './ui/CartDrawer';
export { useCart } from './model/useCart';

// eslint.config.js
'no-restricted-imports': ['error', { patterns: [{ group: ['@/features/*/*'] }] }]`,
        },
        explanation: t(
          "كل feature بقى فولدر بـ public API، والـ shared فيه بس الحاجات اللي مالهاش domain، والـ lint بيمنع أي حد يعدي من ورا الـ index.",
          "Each feature is a folder with a public API, shared holds only domain-free code, and lint stops anyone bypassing the index.",
        ),
      },
    ],
    interview: [
      {
        q: t('إزاي بتنظم frontend لفريق 20 مطور؟', 'How do you structure a frontend for a 20-developer team?'),
        a: t(
          "by feature مع طبقات واضحة (app → pages → features → entities → shared)، public API لكل feature، حدود مفروضة بـ ESLint، و CODEOWNERS لكل فولدر. لو فيه أكتر من app، monorepo بـ Nx أو Turborepo مع packages للـ design system والـ API client. والـ lazy loading على حدود الـ features.",
          "By feature with clear layers (app → pages → features → entities → shared), a public API per feature, boundaries enforced by ESLint, and CODEOWNERS per folder. With several apps, a monorepo (Nx or Turborepo) with packages for the design system and API client. Lazy loading along feature boundaries.",
        ),
        level: 'mid',
        kind: 'system-design',
        followUps: [t('إمتى الـ monorepo يبقى عبء؟', 'When does a monorepo become a burden?')],
      },
      {
        q: t('ليه الـ circular dependencies مشكلة في الـ frontend؟', 'Why are circular dependencies a problem in a frontend?'),
        a: t(
          "مع الـ ES modules، الـ cycle ممكن يخلي module يتقري قبل ما يتعمله initialize فتلاقي `undefined` في الـ runtime (TDZ errors). كمان بيبوظ الـ code splitting لأن الـ chunks بتتربط ببعض، وبيعني إن الحدود المعمارية مكسورة. بكتشفها بـ madge أو dependency-cruiser في الـ CI.",
          "With ES modules a cycle can cause a module to be read before it is initialized, giving `undefined` or TDZ errors at runtime. It also hurts code splitting because chunks become entangled, and it signals broken architectural boundaries. I detect them with madge or dependency-cruiser in CI.",
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['fe-arch-component-architecture', 'fe-arch-api-layer', 'fe-arch-micro-frontends', 'fe-arch-bundle-optimization', 'angular', 'nextjs'],
    realWorld: [
      t('شركات كتير بتستخدم Nx monorepo فيه storefront و admin و design system مشترك.', 'Many companies run an Nx monorepo with a storefront, an admin app and a shared design system.'),
      t('ملف CODEOWNERS بيربط `src/features/payments/` بفريق الـ payments عشان أي PR يروحلهم review.', 'A CODEOWNERS file maps `src/features/payments/` to the payments team so every PR gets their review.'),
      t('مسح feature تجريبية فشلت بقى `git rm -r src/features/old-promo` بدل أسبوع تدوير.', 'Removing a failed experiment becomes `git rm -r src/features/old-promo` instead of a week of hunting.'),
    ],
  },
  // ───────────────────────────────────────────── 3. fe-arch-state-management
  {
    id: 'fe-arch-state-management',
    title: t('معمارية الـ State management', 'State Management Architecture'),
    summary: t(
      'أنواع الـ state (local، shared، server cache، URL، form) وفين يعيش كل نوع، وليه الـ server state مش مكانه Redux، وإمتى تحتاج global store فعلاً وإزاي تختار بين Context و Redux Toolkit و Zustand و Signals.',
      'The kinds of state (local, shared, server cache, URL, form), where each one should live, why server state does not belong in Redux, when you really need a global store, and how to choose between Context, Redux Toolkit, Zustand and Signals.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group,
    prerequisites: ['fe-arch-component-architecture'],
    objectives: [
      t('تصنف أي state لنوع من 6 أنواع', 'Classify any piece of state into one of six kinds'),
      t('تفرق بين الـ server state والـ client state وتعرف ليه محتاجين أدوات مختلفة', 'Distinguish server state from client state and why they need different tools'),
      t('تستخدم الـ URL كـ state للفلاتر والـ pagination', 'Use the URL as state for filters and pagination'),
      t('تختار أداة global state بناء على متطلبات حقيقية', 'Choose a global state tool based on real requirements'),
    ],
    sections: [
      sec('kinds', t('مش كل الـ state زي بعض', 'Not all state is the same'), [
        p(
          "أكبر غلطة في الـ state management إنك تعامل كل حاجة كأنها نوع واحد وتحطها في store واحد. بص على الأنواع دي — كل واحد ليه مكان طبيعي وأدوات:",
          "The biggest state-management mistake is treating everything as one kind and putting it in one store. Look at these kinds — each has a natural home and tools:",
        ),
        table(
          [t('النوع', 'Kind'), t('مثال', 'Example'), t('المكان الطبيعي', 'Natural home')],
          [t('UI محلي', 'Local UI'), t('الـ dropdown مفتوح؟ tab متختار', 'Is the dropdown open? Selected tab'), '`useState` / `signal()`'],
          [t('Server cache', 'Server cache'), t('المنتجات، بيانات المستخدم، الأوردرات', 'Products, user profile, orders'), 'TanStack Query, SWR, RTK Query, Angular `resource()`'],
          [t('URL', 'URL'), t('الفلاتر، رقم الصفحة، الترتيب، الـ id', 'Filters, page number, sort, id'), t('الـ search params والـ route params', 'Search params and route params')],
          [t('Form', 'Form'), t('قيم الـ inputs والـ errors والـ touched', 'Input values, errors, touched'), t('React Hook Form، Angular Reactive Forms', 'React Hook Form, Angular reactive forms')],
          [t('Shared client', 'Shared client'), t('الـ theme، الـ cart قبل الـ checkout، wizard متعدد الخطوات', 'Theme, cart before checkout, multi-step wizard'), 'Context, Zustand, Redux Toolkit, NgRx SignalStore'],
          [t('Persistent', 'Persistent'), t('تفضيلات اللغة، draft', 'Language preference, a draft'), '`localStorage` + store'],
        ),
        info(
          "لما تعدّ، هتلاقي إن 70-80% من الـ \"global state\" في تطبيقات CRUD هو في الحقيقة **server cache**. لما تشيله في أداة مخصصة، الـ global store الباقي بيبقى صغير جداً.",
          "When you count, 70–80% of the \"global state\" in CRUD apps is really **server cache**. Move it into a dedicated tool and the remaining global store becomes tiny.",
        ),
      ]),
      sec('server-vs-client', t('الـ Server state مش client state', 'Server state is not client state'), [
        p(
          "الـ client state انت مالكه: إنت اللي بتغيره وهو دايماً صح. الـ server state **نسخة** من داتا مالكها السيرفر: ممكن تبقى قديمة (stale)، ومستخدم تاني ممكن يغيرها، ومحتاجة loading و error و retry و caching و deduplication و refetch لما الـ tab يرجع focus و invalidation بعد الـ mutation. كتابة ده كله بـ Redux + `useEffect` = مئات السطور من bugs.",
          "Client state is owned by you: you change it and it is always correct. Server state is a **copy** of data the server owns: it can go stale, another user can change it, and it needs loading, errors, retries, caching, deduplication, refetch-on-focus and invalidation after mutations. Hand-writing all that with Redux + `useEffect` means hundreds of lines of bugs.",
        ),
        code('tsx', `
          // ❌ server data copied into a global store by hand
          useEffect(() => {
            dispatch(setLoading(true));
            api.getOrders().then((o) => dispatch(setOrders(o))).finally(() => dispatch(setLoading(false)));
          }, []);
          // no cache key, no dedupe, no stale handling, no refetch after "cancel order"...

          // ✅ a server-cache library owns it
          const orders = useQuery({ queryKey: ['orders', { status }], queryFn: () => api.getOrders(status), staleTime: 30_000 });

          const cancel = useMutation({
            mutationFn: api.cancelOrder,
            onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
          });
        `, {
          notes: [
            [9, 'الـ `queryKey` هو هوية الـ cache؛ لو component تاني طلب نفس الـ key مفيش request جديد.', 'The `queryKey` is the cache identity; another component asking for the same key causes no new request.'],
            [13, 'بعد الـ mutation كل الـ queries اللي بتبدأ بـ `orders` تتعلم stale وتتجاب تاني.', 'After the mutation, every query starting with `orders` is marked stale and refetched.'],
          ],
        }),
        diagram(t(`
          flowchart LR
            S["Server: مصدر الحقيقة"] -->|fetch| C["Query cache"]
            C --> A["Component A"]
            C --> B["Component B"]
            B -->|mutation| S
            S -->|invalidate + refetch| C
        `, `
          flowchart LR
            S["Server: source of truth"] -->|fetch| C["Query cache"]
            C --> A["Component A"]
            C --> B["Component B"]
            B -->|mutation| S
            S -->|invalidate + refetch| C
        `)),
        p(
          "تفاصيل TanStack Query موجودة في [[react|موديول React]]، وفي Angular نفس الفكرة بـ `httpResource()` / `resource()` أو TanStack Query for Angular.",
          "TanStack Query details are in the [[react|React module]]; in Angular the same idea uses `httpResource()` / `resource()` or TanStack Query for Angular.",
        ),
      ]),
      sec('url-state', t('الـ URL كـ state', 'The URL as state'), [
        p(
          "أي state المستخدم يتوقع إنه **يشاركه أو يرجعله بالـ back button** مكانه الـ URL: الفلاتر، البحث، رقم الصفحة، الترتيب، الـ tab المفتوح في صفحة الإعدادات. لو حطيته في `useState`، الـ refresh هيمسحه ولينك الواتساب هيفتح الصفحة فاضية.",
          "Any state users expect to **share or return to with the back button** belongs in the URL: filters, search, page number, sort, the open settings tab. Put it in `useState` and a refresh wipes it and the WhatsApp link opens an empty page.",
        ),
        code('tsx', `
          // React Router v7
          function ProductFilters() {
            const [params, setParams] = useSearchParams();
            const category = params.get('category') ?? 'all';
            const page = Number(params.get('page') ?? '1');

            const setCategory = (c: string) =>
              setParams((prev) => {
                prev.set('category', c);
                prev.set('page', '1');           // reset page when filter changes
                return prev;
              });

            const products = useQuery({ queryKey: ['products', category, page], queryFn: () => getProducts(category, page) });
            // ...
          }
        `, {
          notes: [
            ['4-5', 'الـ URL هو مصدر الحقيقة؛ مفيش `useState` مكرر.', 'The URL is the source of truth; no duplicated `useState`.'],
            [10, 'تغيير الفلتر يرجع للصفحة الأولى — business rule في مكان واحد.', 'Changing the filter resets to page one — a rule in one place.'],
            [14, 'الـ query key مبني من الـ URL، فالـ back button يرجع للـ cache فوراً.', 'The query key derives from the URL, so the back button hits the cache instantly.'],
          ],
        }),
        tip(
          "مكتبات زي `nuqs` (لـ Next.js و React) بتدّيك `useQueryState` بـ types و parsers، بدل ما تعمل parse للـ strings يدوي.",
          "Libraries like `nuqs` (for Next.js and React) give you a typed `useQueryState` with parsers instead of parsing strings by hand.",
        ),
      ]),
      sec('choosing-store', t('محتاج global store؟ وأنهي واحد؟', 'Do you need a global store? Which one?'), [
        diagram(t(`
          flowchart TD
            Q1{"الداتا جاية من السيرفر؟"} -->|أيوه| SQ["Query library"]
            Q1 -->|لأ| Q2{"لازم تتشارك أو تتحفظ في اللينك؟"}
            Q2 -->|أيوه| URL["URL params"]
            Q2 -->|لأ| Q3{"component واحد أو أب وأولاده؟"}
            Q3 -->|أيوه| L["useState / lift state up"]
            Q3 -->|لأ| Q4{"بتتغير نادراً؟ theme, locale, user"}
            Q4 -->|أيوه| CTX["Context"]
            Q4 -->|لأ| ST["Store: Zustand / RTK / SignalStore"]
        `, `
          flowchart TD
            Q1{"Comes from the server?"} -->|yes| SQ["Query library"]
            Q1 -->|no| Q2{"Must be shareable or bookmarkable?"}
            Q2 -->|yes| URL["URL params"]
            Q2 -->|no| Q3{"One component or a parent and children?"}
            Q3 -->|yes| L["useState / lift state up"]
            Q3 -->|no| Q4{"Changes rarely? theme, locale, user"}
            Q4 -->|yes| CTX["Context"]
            Q4 -->|no| ST["Store: Zustand / RTK / SignalStore"]
        `), t('شجرة قرار لمكان الـ state.', 'A decision tree for where state lives.')),
        table(
          [t('الأداة', 'Tool'), t('نقط القوة', 'Strengths'), t('العيوب', 'Weaknesses'), t('مناسبة لـ', 'Good for')],
          ['React Context', t('مدمجة، مفيش dependency', 'Built-in, no dependency'), t('أي تغيير بيعمل render لكل الـ consumers', 'Every change re-renders all consumers'), t('قيم نادرة التغيير', 'Rarely changing values')],
          ['Zustand', t('صغيرة، selectors، من غير providers', 'Tiny, selectors, no providers'), t('حرية زيادة في التطبيقات الكبيرة', 'Too much freedom in large apps'), t('أغلب التطبيقات', 'Most apps')],
          ['Redux Toolkit', t('conventions، DevTools ممتازة، RTK Query', 'Conventions, excellent DevTools, RTK Query'), t('boilerplate أكتر', 'More boilerplate'), t('فرق كبيرة، منطق معقد، audit', 'Large teams, complex logic, auditing')],
          ['Jotai', t('atoms دقيقة', 'Fine-grained atoms'), t('ممكن تتشتت', 'Can get scattered'), t('state متفرع كتير', 'Highly granular state')],
          ['Angular signals service / NgRx SignalStore', t('fine-grained reactivity مدمجة', 'Built-in fine-grained reactivity'), t('خاص بـ Angular', 'Angular-specific'), t('تطبيقات Angular', 'Angular apps')],
        ),
        code('typescript', `
          // Zustand: a small cart store with a selector
          import { create } from 'zustand';
          import { persist } from 'zustand/middleware';

          type CartState = {
            items: Record<string, number>;           // productId -> qty (normalized)
            add: (id: string) => void;
            remove: (id: string) => void;
          };

          export const useCartStore = create<CartState>()(
            persist(
              (set) => ({
                items: {},
                add: (id) => set((s) => ({ items: { ...s.items, [id]: (s.items[id] ?? 0) + 1 } })),
                remove: (id) => set((s) => { const { [id]: _, ...rest } = s.items; return { items: rest }; }),
              }),
              { name: 'cart' },
            ),
          );

          // components subscribe to a slice → re-render only when it changes
          const count = useCartStore((s) => Object.values(s.items).reduce((a, b) => a + b, 0));
        `, {
          notes: [
            [6, 'الـ cart بيخزن ids وكميات بس — بيانات المنتج نفسها في الـ query cache.', 'The cart stores only ids and quantities — product data lives in the query cache.'],
            [13, '`persist` بيحفظ في `localStorage` ويرجعه بعد الـ refresh.', '`persist` saves to `localStorage` and restores after refresh.'],
            [24, 'الـ selector بيرجع رقم؛ الـ component بيعمل render بس لو الرقم اتغير.', 'The selector returns a number; the component re-renders only when it changes.'],
          ],
        }),
      ]),
      sec('principles', t('مبادئ تحكم أي state', 'Principles for any state'), [
        ul(
          ["**Single source of truth**: ماتنسخش الـ server data في `useState` — هتبقى نسختين مختلفين.", "**Single source of truth**: never copy server data into `useState` — you will have two diverging copies."],
          ["**Derive، ماتخزنش**: `total` و `filteredList` و `isValid` تتحسب من الـ state، مش state لوحدها.", "**Derive, do not store**: `total`, `filteredList` and `isValid` are computed from state, not separate state."],
          ["**Normalize**: خزن الـ entities بالـ id (`Record<id, Entity>`) بدل arrays متداخلة، عشان التحديث يبقى في مكان واحد.", "**Normalize**: store entities by id (`Record<id, Entity>`) instead of nested arrays, so updates happen in one place."],
          ["**State في أقرب مكان ممكن**: ابدأ local وارفعه بس لما حد تاني يحتاجه (colocation).", "**Keep state as close as possible**: start local and lift only when someone else needs it (colocation)."],
          ["**Impossible states impossible**: `status: 'idle' | 'loading' | 'error' | 'success'` بدل `isLoading` و `isError` مع بعض.", "**Make impossible states impossible**: `status: 'idle' | 'loading' | 'error' | 'success'` instead of separate `isLoading` and `isError` booleans."],
        ),
        mistake(
          "تخزين `filteredProducts` في الـ store جنب `products` و `filter`. أول ما حد يحدث `products` وينسى يحدث `filteredProducts` الشاشة تكدب. احسبها بـ selector أو `useMemo`.",
          "Storing `filteredProducts` in the store next to `products` and `filter`. The first time someone updates `products` and forgets `filteredProducts`, the screen lies. Compute it with a selector or `useMemo`.",
        ),
        mistake(
          "Context واحد ضخم فيه user و theme و cart و notifications. أي notification جديدة بتعمل render للتطبيق كله. قسم الـ contexts أو استخدم store بـ selectors.",
          "One giant context holding user, theme, cart and notifications. Every new notification re-renders the whole app. Split contexts or use a store with selectors.",
        ),
        best(
          "قبل ما تضيف Redux لمشروع جديد، جرب: Query library + URL state + `useState` + Context صغير. غالباً مش هتحتاج أكتر.",
          "Before adding Redux to a new project, try a query library + URL state + `useState` + a small context. You often will not need more.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('فين المكان الأنسب لفلتر "السعر من/إلى" في صفحة منتجات؟', 'Best home for a "price from/to" filter on a products page?'),
        options: [t('Redux', 'Redux'), t('الـ URL search params', 'URL search params'), t('`useRef`', '`useRef`'), t('`localStorage`', '`localStorage`')],
        answer: 1,
        explanation: t('المستخدم عايز يشاركه ويرجعله بالـ back؛ الـ URL بيدّي ده ببلاش.', 'Users want to share it and return via back; the URL provides that for free.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه اللي بيميز الـ server state؟', 'What characterizes server state?'),
        options: [
          t('دايماً synchronous', 'Always synchronous'),
          t('نسخة ممكن تبقى stale ومحتاجة caching و invalidation', 'A copy that can go stale and needs caching and invalidation'),
          t('مايتغيرش', 'It never changes'),
          t('لازم يتحط في Context', 'It must go in Context'),
        ],
        answer: 1,
        explanation: t('السيرفر هو المالك، والـ client عنده snapshot بس.', 'The server owns it; the client only holds a snapshot.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه Context مش مناسب لـ state بيتغير كل keystroke؟', 'Why is Context a poor fit for state that changes every keystroke?'),
        options: [
          t('مش بيدعم strings', 'It does not support strings'),
          t('كل consumer بيعمل re-render مع أي تغيير في الـ value', 'Every consumer re-renders on any value change'),
          t('بطيء في الـ server', 'It is slow on the server'),
          t('deprecated', 'It is deprecated'),
        ],
        answer: 1,
        explanation: t('مفيش selectors في Context؛ الـ stores زي Zustand بتسمح بالاشتراك في جزء.', 'Context has no selectors; stores like Zustand let you subscribe to a slice.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`isLoading: true, isError: true` في نفس الوقت مثال على؟', '`isLoading: true, isError: true` at the same time is an example of?'),
        options: [t('Normalization', 'Normalization'), t('Impossible state', 'An impossible state'), t('Derived state', 'Derived state'), t('URL state', 'URL state')],
        answer: 1,
        explanation: t('استخدم discriminated union لـ status عشان الحالة دي ماتتمثلش أصلاً.', 'Use a discriminated union for status so this state cannot be represented.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صنّف الـ state في تطبيق توصيل أكل', 'Classify state in a food-delivery app'),
        difficulty: 'intermediate',
        requirements: [
          t('الحاجات: قايمة المطاعم، المطعم المفتوح، الأصناف في السلة، المنطقة المختارة، الـ dark mode، الـ modal بتاع الصنف مفتوح، form العنوان', 'Items: restaurant list, open restaurant, items in the basket, selected area, dark mode, item modal open, address form'),
          t('لكل واحدة: النوع والمكان والأداة', 'For each: kind, home and tool'),
        ],
        solution: {
          lang: 'text',
          code: `restaurants list      -> server cache   -> useQuery(['restaurants', area])
open restaurant (id)  -> URL            -> /restaurants/:id
restaurant details    -> server cache   -> useQuery(['restaurant', id])
basket items          -> shared client  -> Zustand + persist (ids + qty only)
selected area         -> URL/persistent -> ?area=maadi (+ remember in localStorage)
dark mode             -> shared client  -> Context (rarely changes) + localStorage
item modal open       -> local UI       -> useState in the menu component
address form          -> form           -> React Hook Form + Zod`,
        },
        explanation: t(
          "مفيش حاجة من دول محتاجة Redux. الـ basket بيخزن ids بس، وتفاصيل الأصناف بتيجي من الـ query cache عشان الأسعار تفضل محدثة.",
          "None of these needs Redux. The basket stores ids only; item details come from the query cache so prices stay current.",
        ),
      },
    ],
    interview: [
      {
        q: t('إمتى تستخدم Redux Toolkit في 2025؟', 'When would you use Redux Toolkit today?'),
        a: t(
          "لما يكون فيه client state معقد ومشترك كتير (editor، dashboard فيه تفاعلات كتير، offline queue)، أو فريق كبير محتاج conventions صارمة و DevTools بـ time-travel، أو تطبيق قائم بالفعل عليه. للـ server data بستخدم RTK Query أو TanStack Query مش slices يدوي. لتطبيق CRUD عادي، Query + URL + Zustand صغير كفاية.",
          "When there is complex, widely shared client state (an editor, a highly interactive dashboard, an offline queue), when a large team needs strict conventions and time-travel DevTools, or when the app already uses it. For server data I use RTK Query or TanStack Query, not hand-written slices. For a typical CRUD app, Query + URL + a small Zustand store is enough.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه الفرق بين Redux و Zustand في الـ re-renders؟', 'How do Redux and Zustand differ in re-renders?')],
      },
      {
        q: t('مستخدم بيقول إن المنتج اتحذف بس لسه ظاهر في الليستة. السبب المحتمل؟', 'A user deletes a product but it still shows in the list. Likely cause?'),
        a: t(
          "الـ server state متنسخ في مكانين أو الـ cache ماتعملهوش invalidate بعد الـ mutation. الحل: `invalidateQueries(['products'])` في `onSuccess` أو تحديث الـ cache بـ `setQueryData`، ومراجعة إن مفيش `useState` ماسك نسخة من الليستة.",
          "Server state is duplicated, or the cache was not invalidated after the mutation. Fix: `invalidateQueries(['products'])` in `onSuccess` or update the cache with `setQueryData`, and check that no `useState` is holding a copy of the list.",
        ),
        level: 'junior',
        kind: 'debugging',
      },
      {
        q: t('صمم الـ state لصفحة بحث فيها فلاتر و pagination ونتايج.', 'Design state for a search page with filters, pagination and results.'),
        a: t(
          "الفلاتر والصفحة والترتيب في الـ URL (مصدر الحقيقة). النتايج server cache بـ query key مبني من الـ URL params، مع `placeholderData: keepPreviousData` عشان الليستة ماتختفيش وقت التنقل. حالة الـ sidebar مفتوح ولا لأ local. الـ input بتاع البحث local مع debounce قبل ما يكتب في الـ URL.",
          "Filters, page and sort in the URL (source of truth). Results in the server cache keyed by those URL params, with `placeholderData: keepPreviousData` so the list does not vanish while paging. Whether the sidebar is open is local. The search input is local with a debounce before writing to the URL.",
        ),
        level: 'mid',
        kind: 'system-design',
      },
    ],
    related: ['fe-arch-component-architecture', 'fe-arch-api-layer', 'fe-arch-rendering-optimization', 'react', 'angular', 'nextjs'],
    realWorld: [
      t('تطبيقات زي Linear بتستخدم sync engine محلي، بس أغلب تطبيقات الـ CRUD كفاية عليها query cache.', 'Apps like Linear use a local sync engine, but most CRUD apps are well served by a query cache.'),
      t('مواقع e-commerce بتحط الفلاتر في الـ URL عشان الـ SEO والمشاركة.', 'E-commerce sites keep filters in the URL for SEO and sharing.'),
      t('migration من Redux لـ TanStack Query بيمسح غالباً نص كود الـ store.', 'Migrating from Redux to TanStack Query often deletes half the store code.'),
    ],
  },
];
