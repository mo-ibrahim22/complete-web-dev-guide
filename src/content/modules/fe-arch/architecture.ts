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
];
