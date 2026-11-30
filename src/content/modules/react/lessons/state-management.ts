import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'react-state-management',
  title: t('الـ Global State: Redux Toolkit و Zustand', 'Global State: Redux Toolkit and Zustand'),
  summary: t(
    'تصنف الـ state صح (server، URL، local، global) قبل ما تختار مكتبة، وتعرف حدود الـ Context، وتبني store بـ Zustand وبـ Redux Toolkit بـ selectors صح، وتختار بينهم.',
    'Classify state correctly (server, URL, local, global) before choosing a library, understand Context\'s limits, build stores with Zustand and Redux Toolkit using proper selectors, and choose between them.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الداتا والـ State', 'Data and State'),
  prerequisites: ['react-context-reducer', 'react-rendering'],
  objectives: [
    t('تفرق بين أنواع الـ state وتعرف إن أغلبها مش محتاج global store', 'Distinguish kinds of state and know most of it needs no global store'),
    t('تفهم ليه الـ Context بيعمل re-renders زيادة مع state بيتغير كتير', 'Understand why Context causes extra re-renders with frequently changing state'),
    t('تبني store بـ Zustand بـ selectors و actions و `persist`', 'Build a Zustand store with selectors, actions and `persist`'),
    t('تبني slice بـ Redux Toolkit وتستخدم typed hooks', 'Build a Redux Toolkit slice and use typed hooks'),
  ],
  sections: [
    sec('kinds', t('مش كل state محتاج store', 'Not all state needs a store'), [
      p(
        "بص، أكبر غلطة في الـ state management إن الناس بتحط كل حاجة في Redux. قبل ما تختار مكتبة، اسأل: الـ state ده نوعه إيه؟ لما تصنفه صح، هتلاقي إن الـ global client state الحقيقي صغير جدا — غالبا الـ cart والـ theme والـ user الحالي.",
        "The biggest state management mistake is putting everything in Redux. Before choosing a library ask: what kind of state is this? Classify it correctly and you will find real global client state is tiny — usually the cart, theme and current user.",
      ),
      table(
        [t('النوع', 'Kind'), t('أمثلة', 'Examples'), t('مكانه', 'Where it lives')],
        [t('Server state', 'Server state'), t('المطاعم، الطلبات، الـ profile', 'Restaurants, orders, profile'), t('TanStack Query ([[react-data-fetching]])', 'TanStack Query ([[react-data-fetching]])')],
        [t('URL state', 'URL state'), t('فلاتر، page، tab، search', 'Filters, page, tab, search'), t('search params ([[react-router]])', 'Search params ([[react-router]])')],
        [t('Local UI state', 'Local UI state'), t('modal مفتوح، input value', 'Open modal, input value'), '`useState` / `useReducer`'],
        [t('Form state', 'Form state'), t('قيم وأخطاء الفورم', 'Form values and errors'), t('React Hook Form أو form actions', 'React Hook Form or form actions')],
        [t('Global client state', 'Global client state'), t('الـ cart، الـ theme، الـ session', 'Cart, theme, session'), t('Context / Zustand / Redux', 'Context / Zustand / Redux')],
      ),
      diagram(`
        flowchart TD
          S["New piece of state"] --> Q1{"Comes from the server?"}
          Q1 -->|"yes"| TQ["TanStack Query"]
          Q1 -->|"no"| Q2{"Should survive refresh or be shareable?"}
          Q2 -->|"yes"| URL["URL search params"]
          Q2 -->|"no"| Q3{"Used by one component subtree?"}
          Q3 -->|"yes"| LS["useState / lift state up"]
          Q3 -->|"no"| Q4{"Changes often, many consumers?"}
          Q4 -->|"no"| CTX["Context"]
          Q4 -->|"yes"| ST["Zustand / Redux Toolkit"]
      `, t('شجرة قرار لمكان الـ state', 'A decision tree for where state lives')),
      mistake(
        "تخزن الداتا اللي جاية من الـ API في Redux وتكتب بإيدك `loading` و `error` و refetch و cache invalidation. ده server state — مكتبة زي TanStack Query بتعمله أحسن في سطر.",
        "Storing API data in Redux and hand-writing `loading`, `error`, refetching and cache invalidation. That is server state — a library like TanStack Query does it better in one line.",
      ),
    ]),
    sec('context-limits', t('حدود الـ Context', 'Context\'s limits'), [
      p(
        "زي ما شفنا في [[react-context-reducer]]، الـ Context مش state manager — هو آلية **نقل** قيمة لتحت. المشكلة: لما الـ `value` يتغير، **كل** component بيعمل `useContext` بيعمل re-render، حتى لو بيستخدم جزء من الـ value ماتغيرش.",
        "As we saw in [[react-context-reducer]], Context is not a state manager — it is a mechanism to **pass** a value down. The problem: when `value` changes, **every** component calling `useContext` re-renders, even if the part it uses did not change.",
      ),
      code('tsx', `
        const CartContext = createContext<{ items: Item[]; add: (i: Item) => void } | null>(null);

        function CartBadge() {
          const cart = useContext(CartContext)!;
          return <span>{cart.items.length}</span>;
        }

        function AddButton({ item }: { item: Item }) {
          const { add } = useContext(CartContext)!; // only needs add()
          return <button onClick={() => add(item)}>Add</button>;
        }
      `, {
        notes: [[10, 'كل مرة الـ cart يتغير، كل زرار Add في الصفحة (ممكن 100) بيعمل re-render رغم إن `add` نفسه ماتغيرش.', 'Each time the cart changes, every Add button on the page (maybe 100) re-renders even though `add` itself did not change.']],
      }),
      info(
        "Context ممتاز للحاجات اللي بتتغير نادرا: الـ theme، اللغة، الـ user بعد الـ login، dependency injection. للحاجات اللي بتتغير كتير ومستهلكينها كتير، الـ stores اللي فيها **selectors** أحسن.",
        "Context is great for rarely changing things: theme, language, the logged-in user, dependency injection. For frequently changing state with many consumers, stores with **selectors** are better.",
      ),
    ]),
    sec('zustand', t('Zustand: store صغير من غير boilerplate', 'Zustand: a small store without boilerplate'), [
      code('tsx', `
        // stores/cart.ts
        import { create } from 'zustand';
        import { persist } from 'zustand/middleware';

        type CartItem = { id: string; name: string; price: number; qty: number };
        type CartState = {
          items: CartItem[];
          add: (item: Omit<CartItem, 'qty'>) => void;
          remove: (id: string) => void;
          clear: () => void;
        };

        export const useCart = create<CartState>()(
          persist(
            (set) => ({
              items: [],
              add: (item) =>
                set((s) => {
                  const existing = s.items.find((i) => i.id === item.id);
                  return existing
                    ? { items: s.items.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i)) }
                    : { items: [...s.items, { ...item, qty: 1 }] };
                }),
              remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
              clear: () => set({ items: [] }),
            }),
            { name: 'akla-cart' },
          ),
        );

        // selectors
        export const selectCount = (s: CartState) => s.items.reduce((n, i) => n + i.qty, 0);
        export const selectTotal = (s: CartState) => s.items.reduce((n, i) => n + i.qty * i.price, 0);
      `, {
        notes: [
          [13, 'الـ store نفسه hook — مفيش Provider.', 'The store itself is a hook — no Provider.'],
          [14, '`persist` بيحفظ في `localStorage` تحت key `akla-cart` ويرجعه بعد refresh.', '`persist` saves to `localStorage` under `akla-cart` and restores it after refresh.'],
          [18, '`set` بيعمل shallow merge — بترجع الأجزاء اللي اتغيرت بس.', '`set` shallow-merges — return only the parts that changed.'],
        ],
      }),
      code('tsx', `
        function CartBadge() {
          const count = useCart(selectCount);
          return <span>{count}</span>;
        }

        function AddButton({ dish }: { dish: Dish }) {
          const add = useCart((s) => s.add);
          return <button onClick={() => add(dish)}>Add</button>;
        }

        // Outside React (e.g. after logout)
        useCart.getState().clear();
      `, {
        notes: [
          [2, 'الـ component بيعمل re-render بس لما **الرقم** يتغير.', 'The component re-renders only when the **number** changes.'],
          [7, '`add` reference ثابت، فالزرار مش بيعمل re-render لما الـ cart يتغير.', '`add` is a stable reference, so the button does not re-render when the cart changes.'],
          [12, 'تقدر تقرا وتكتب من برا React — مفيد في الـ interceptors.', 'You can read and write outside React — useful in interceptors.'],
        ],
      }),
      mistake(
        "`const { items, add } = useCart()` من غير selector. كده الـ component بيعمل subscribe للـ store كله وبيعمل re-render مع أي تغيير. ولو selector بيرجع object جديد (`(s) => ({ a: s.a, b: s.b })`) استخدم `useShallow`.",
        "`const { items, add } = useCart()` without a selector. The component subscribes to the whole store and re-renders on any change. If a selector returns a new object (`(s) => ({ a: s.a, b: s.b })`) use `useShallow`.",
      ),
    ]),
    sec('redux-toolkit', t('Redux Toolkit: الـ standard للتطبيقات الكبيرة', 'Redux Toolkit: the standard for large apps'), [
      version(
        "Redux Toolkit (RTK) هو الطريقة الرسمية لكتابة Redux من 2019. الـ `createStore` والـ switch reducers والـ action type constants بإيدك = legacy.",
        "Redux Toolkit (RTK) has been the official way to write Redux since 2019. `createStore`, switch reducers and hand-written action type constants are legacy.",
      ),
      code('tsx', `
        // store/cartSlice.ts
        import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

        type CartState = { items: CartItem[]; coupon: string | null };
        const initialState: CartState = { items: [], coupon: null };

        const cartSlice = createSlice({
          name: 'cart',
          initialState,
          reducers: {
            added(state, action: PayloadAction<Omit<CartItem, 'qty'>>) {
              const existing = state.items.find((i) => i.id === action.payload.id);
              if (existing) existing.qty += 1;
              else state.items.push({ ...action.payload, qty: 1 });
            },
            removed(state, action: PayloadAction<string>) {
              state.items = state.items.filter((i) => i.id !== action.payload);
            },
            couponApplied(state, action: PayloadAction<string>) {
              state.coupon = action.payload;
            },
          },
          selectors: {
            selectCount: (s) => s.items.reduce((n, i) => n + i.qty, 0),
          },
        });

        export const { added, removed, couponApplied } = cartSlice.actions;
        export const { selectCount } = cartSlice.selectors;
        export default cartSlice.reducer;

        // store/index.ts
        import { configureStore } from '@reduxjs/toolkit';
        import { useDispatch, useSelector } from 'react-redux';
        import cart from './cartSlice';

        export const store = configureStore({ reducer: { cart } });
        export type RootState = ReturnType<typeof store.getState>;
        export const useAppDispatch = useDispatch.withTypes<typeof store.dispatch>();
        export const useAppSelector = useSelector.withTypes<RootState>();
      `, {
        notes: [
          [13, 'شكلها mutation بس RTK بيستخدم **Immer** — بيحولها لـ immutable update تحت الغطا.', 'It looks like mutation but RTK uses **Immer** — it becomes an immutable update under the hood.'],
          [28, 'الـ action creators بتتولد تلقائي: `added(dish)` → `{ type: \'cart/added\', payload: dish }`.', 'Action creators are generated: `added(dish)` → `{ type: \'cart/added\', payload: dish }`.'],
          [36, '`configureStore` بيضيف DevTools و thunk و checks للـ mutations الغلط تلقائي.', '`configureStore` adds DevTools, thunk and accidental-mutation checks automatically.'],
          [38, '`withTypes` (RTK 2 / React-Redux 9) بيدي hooks typed مرة واحدة.', '`withTypes` (RTK 2 / React-Redux 9) provides typed hooks once.'],
        ],
      }),
      code('tsx', `
        <Provider store={store}><App /></Provider>

        function CartBadge() {
          const count = useAppSelector((s) => selectCount(s));
          return <span>{count}</span>;
        }
        function AddButton({ dish }: { dish: Dish }) {
          const dispatch = useAppDispatch();
          return <button onClick={() => dispatch(added(dish))}>Add</button>;
        }
      `),
      tip(
        "RTK فيه **RTK Query** للـ server state (زي TanStack Query) — لو الفريق أصلا على Redux، استخدمه بدل ما تكتب thunks للـ fetching بإيدك.",
        "RTK includes **RTK Query** for server state (like TanStack Query) — if the team is already on Redux, use it instead of hand-written fetching thunks.",
      ),
    ]),
    sec('compare', t('تختار إيه؟', 'Which one?'), [
      table(
        ['', 'Context + useReducer', 'Zustand', 'Redux Toolkit'],
        [t('الحجم', 'Size'), t('0 (جوه React)', '0 (built into React)'), '~1 kB', '~13 kB + react-redux'],
        [t('Boilerplate', 'Boilerplate'), t('قليل', 'Low'), t('أقل حاجة', 'Minimal'), t('متوسط (slices)', 'Medium (slices)')],
        [t('Selectors / re-renders', 'Selectors / re-renders'), t('مفيش selectors', 'No selectors'), t('أيوه', 'Yes'), t('أيوه (memoized بـ `createSelector`)', 'Yes (memoized with `createSelector`)')],
        ['DevTools', t('React DevTools بس', 'React DevTools only'), t('عن طريق middleware', 'Via middleware'), t('Time-travel ممتاز', 'Excellent time-travel')],
        [t('مناسب لـ', 'Best for'), t('theme، locale، auth', 'Theme, locale, auth'), t('تطبيقات صغيرة ومتوسطة', 'Small and medium apps'), t('فرق كبيرة، قواعد صارمة، logic معقد', 'Large teams, strict conventions, complex logic')],
      ),
      best(
        "ابدأ بـ `useState` و lifting state up. لما تحس بـ prop drilling لـ state نادرا ما يتغير، Context. لما الـ state يبقى مشترك ويتغير كتير، Zustand. لو الفريق كبير ومحتاج conventions ثابتة و time-travel debugging، Redux Toolkit. والـ server state دايما TanStack Query.",
        "Start with `useState` and lifting state up. When you feel prop drilling for rarely changing state, use Context. When state is shared and changes often, Zustand. If the team is large and needs fixed conventions and time-travel debugging, Redux Toolkit. Server state is always TanStack Query.",
      ),
      warn(
        "مع Next.js App Router: ماتعملش store module-level global على السيرفر — هيتشارك بين كل المستخدمين! اعمل الـ store جوه Provider لكل request (`useRef(createStore())`)، والـ stores تتستخدم في Client Components بس.",
        "With the Next.js App Router: never create a module-level global store on the server — it would be shared between all users! Create the store inside a per-request Provider (`useRef(createStore())`), and use stores only in Client Components.",
      ),
      ul(
        ["الـ Angular developers: Zustand قريب من service فيها signals، و Redux قريب من NgRx.", "Angular developers: Zustand resembles a service with signals; Redux resembles NgRx."],
        ["خزن أقل حاجة ممكنة واحسب الباقي (derived) بـ selectors — ماتخزنش `total` جنب `items`.", "Store the minimum and derive the rest with selectors — do not store `total` next to `items`."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('قائمة الطلبات اللي جاية من الـ API تتخزن فين؟', 'Where should the order list from the API be stored?'),
      options: ['Redux', 'Zustand', t('TanStack Query (server state)', 'TanStack Query (server state)'), 'Context'],
      answer: 2,
      explanation: t('Server state محتاج caching و refetching و invalidation.', 'Server state needs caching, refetching and invalidation.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه Context مش مناسب لـ cart بيتغير كتير وفيه 100 consumer؟', 'Why is Context a poor fit for a frequently changing cart with 100 consumers?'),
      options: [t('مش بيدعم arrays', 'It does not support arrays'), t('كل consumer بيعمل re-render مع أي تغيير في الـ value', 'Every consumer re-renders on any value change'), t('بطيء في القراءة', 'It is slow to read'), t('مش شغال مع TypeScript', 'It does not work with TypeScript')],
      answer: 1,
      explanation: t('مفيش selectors في الـ Context.', 'Context has no selectors.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في `createSlice` كتبت `state.items.push(x)`. ده؟', 'In `createSlice` you wrote `state.items.push(x)`. This is?'),
      options: [t('Bug — mutation', 'A bug — mutation'), t('صح — Immer بيحولها لـ immutable update', 'Correct — Immer turns it into an immutable update'), t('صح بس بطيء', 'Correct but slow'), t('Error في TypeScript', 'A TypeScript error')],
      answer: 1,
      explanation: t('Immer بيعمل draft ويطلع state جديد.', 'Immer works on a draft and produces new state.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`const store = useCart()` من غير selector في Zustand. النتيجة؟', '`const store = useCart()` without a selector in Zustand. The result?'),
      options: [t('Error', 'An error'), t('الـ component بيعمل re-render مع أي تغيير في الـ store', 'The component re-renders on any store change'), t('مش هيعمل re-render خالص', 'It never re-renders'), t('نفس الـ selector', 'Same as a selector')],
      answer: 1,
      explanation: t('بيعمل subscribe للـ state كله.', 'It subscribes to the entire state.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Store للـ cart والـ theme بـ Zustand', 'A cart and theme store with Zustand'),
      difficulty: 'intermediate',
      requirements: [
        t('Cart store فيه `add` و `decrement` (لو الـ qty وصلت 0 يتشال) و `clear`، ومحفوظ بـ `persist`', 'A cart store with `add`, `decrement` (removing at qty 0) and `clear`, persisted with `persist`'),
        t('Selectors لـ `count` و `total`، و component لكل واحد بيعمل re-render بس لما قيمته تتغير', 'Selectors for `count` and `total`, with one component each that re-renders only when its value changes'),
        t('Theme store بـ `light | dark` و `toggle`', 'A theme store with `light | dark` and `toggle`'),
      ],
      hints: [t('اعمل `console.log(\'render\')` في كل component وجرب.', 'Add `console.log(\'render\')` to each component and experiment.')],
      expected: t('إضافة طبق بتعمل re-render للـ badge والـ total بس، والـ cart بيفضل بعد refresh.', 'Adding a dish re-renders only the badge and total, and the cart survives a refresh.'),
      solution: {
        lang: 'tsx',
        code: `import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Item = { id: string; name: string; price: number; qty: number };
type Cart = {
  items: Item[];
  add: (i: Omit<Item, 'qty'>) => void;
  decrement: (id: string) => void;
  clear: () => void;
};

export const useCart = create<Cart>()(
  persist(
    (set) => ({
      items: [],
      add: (i) => set((s) => {
        const found = s.items.find((x) => x.id === i.id);
        return { items: found
          ? s.items.map((x) => (x.id === i.id ? { ...x, qty: x.qty + 1 } : x))
          : [...s.items, { ...i, qty: 1 }] };
      }),
      decrement: (id) => set((s) => ({
        items: s.items
          .map((x) => (x.id === id ? { ...x, qty: x.qty - 1 } : x))
          .filter((x) => x.qty > 0),
      })),
      clear: () => set({ items: [] }),
    }),
    { name: 'cart' },
  ),
);

export const selectCount = (s: Cart) => s.items.reduce((n, x) => n + x.qty, 0);
export const selectTotal = (s: Cart) => s.items.reduce((n, x) => n + x.qty * x.price, 0);

type Theme = { mode: 'light' | 'dark'; toggle: () => void };
export const useTheme = create<Theme>()((set) => ({
  mode: 'light',
  toggle: () => set((s) => ({ mode: s.mode === 'light' ? 'dark' : 'light' })),
}));

export function CartCount() {
  const count = useCart(selectCount);
  console.log('render CartCount');
  return <span>{count}</span>;
}

export function CartTotal() {
  const total = useCart(selectTotal);
  console.log('render CartTotal');
  return <strong>{total} EGP</strong>;
}`,
      },
      explanation: t(
        'كل component بيختار primitive (رقم) بـ selector، فـ Zustand بيقارنه بـ `Object.is` ومش بيعمل re-render إلا لو الرقم اتغير. الـ `decrement` بيشيل العنصر لما الكمية توصل صفر، و `persist` بيحفظ الـ cart بس (الـ theme store منفصل).',
        'Each component selects a primitive (a number), so Zustand compares with `Object.is` and re-renders only when the number changes. `decrement` removes the item at zero, and `persist` saves only the cart (the theme store is separate).',
      ),
    },
  ],
  interview: [
    {
      q: t('إمتى تحتاج global state library؟', 'When do you need a global state library?'),
      a: t(
        'بعد ما تشيل الـ server state (TanStack Query) والـ URL state والـ form state، اللي بيفضل global client state بيتشارك بين أجزاء بعيدة في الشجرة. لو بيتغير نادرا Context كفاية. لو بيتغير كتير وليه consumers كتير، أو محتاج access من برا React أو DevTools، يبقى Zustand أو Redux Toolkit.',
        'After removing server state (TanStack Query), URL state and form state, what remains is global client state shared across distant parts of the tree. If it rarely changes, Context is enough. If it changes often with many consumers, or you need access outside React or DevTools, use Zustand or Redux Toolkit.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Redux Toolkit ولا Zustand؟', 'Redux Toolkit or Zustand?'),
      a: t(
        'Zustand: API صغير، مفيش Provider، selectors مدمجة، مناسب لأغلب التطبيقات. RTK: conventions واضحة (slices، actions)، Redux DevTools بـ time-travel، middleware ecosystem، RTK Query، ومناسب لفرق كبيرة و business logic معقد محتاج traceability. الاتنين بيحلوا مشكلة الـ re-renders بالـ selectors.',
        'Zustand: tiny API, no Provider, built-in selectors, suits most apps. RTK: clear conventions (slices, actions), Redux DevTools with time-travel, a middleware ecosystem, RTK Query, suited to large teams and complex business logic needing traceability. Both solve re-renders with selectors.',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي Immer بيخلي الـ mutation syntax آمن؟', 'How does Immer make mutation syntax safe?')],
    },
  ],
  related: ['react-context-reducer', 'react-data-fetching', 'react-router', 'react-performance', 'fe-arch'],
  realWorld: [
    t('تطبيقات التوصيل بتخلي الـ cart في Zustand بـ `persist` عشان مايضيعش لو المستخدم قفل التطبيق.', 'Delivery apps keep the cart in Zustand with `persist` so it survives closing the app.'),
    t('أنظمة الـ trading والـ dashboards البنكية بتستخدم Redux Toolkit عشان الـ traceability والـ DevTools.', 'Trading systems and banking dashboards use Redux Toolkit for traceability and DevTools.'),
  ],
};

export default lesson;
