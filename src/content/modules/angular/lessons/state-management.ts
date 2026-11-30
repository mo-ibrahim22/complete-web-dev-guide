import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-state-management',
  title: t('إدارة الـ State: Signal services و NgRx Store و SignalStore', 'State Management: Signal Services, NgRx Store and SignalStore'),
  summary: t(
    'تصنيف أنواع الـ state، وإمتى يكفي service فيه signals، وإمتى تحتاج NgRx Store (actions/reducers/effects/selectors) أو NgRx SignalStore، مع مقارنة عملية.',
    'Classifying kinds of state, when a signal-based service is enough, and when you need NgRx Store (actions/reducers/effects/selectors) or NgRx SignalStore, with a practical comparison.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-signals', 'angular-services-di', 'angular-rxjs-interop'],
  objectives: [
    t('تفرّق بين local و shared و server و URL state', 'Distinguish local, shared, server and URL state'),
    t('تبني store بسيط بـ signals في service مع API مقفول', 'Build a simple signal store in a service with an encapsulated API'),
    t('تفهم الـ Redux flow في NgRx: actions → reducer → selectors → effects', 'Understand the Redux flow in NgRx: actions → reducer → selectors → effects'),
    t('تكتب SignalStore بـ `withState` و `withComputed` و `withMethods` و `rxMethod`', 'Write a SignalStore with `withState`, `withComputed`, `withMethods` and `rxMethod`'),
  ],
  sections: [
    sec('kinds', t('مش كل الـ state واحد', 'Not all state is the same'), [
      p(
        "أكبر غلطة إنك تحط كل حاجة في store global. بص الأول الـ state ده نوعه إيه، لأن كل نوع ليه مكانه الطبيعي. نفس الفكرة العامة اتشرحت في [[fe-arch]]، هنا هنطبقها على Angular.",
        "The biggest mistake is putting everything into a global store. First ask what kind of state it is, because each kind has a natural home. The general idea is covered in [[fe-arch]]; here we apply it to Angular.",
      ),
      table(
        [t('النوع', 'Kind'), t('مثال', 'Example'), t('مكانه في Angular', 'Home in Angular')],
        ['Local UI', t('dropdown مفتوح، tab مختار', 'Dropdown open, selected tab'), t('`signal()` جوه الـ component', '`signal()` inside the component')],
        ['Form', t('قيم الفورم والـ validation', 'Form values and validation'), 'Reactive Forms'],
        ['URL', t('الصفحة، الفلاتر، الـ sort', 'Page, filters, sort'), t('Router query params + `withComponentInputBinding`', 'Router query params + `withComponentInputBinding`')],
        ['Server cache', t('قايمة المنتجات من الـ API', 'Product list from the API'), t('`httpResource`/`resource` أو service بـ cache', '`httpResource`/`resource` or a caching service')],
        ['Shared client', t('المستخدم الحالي، السلة، الإعدادات', 'Current user, cart, settings'), t('Signal service أو SignalStore أو NgRx', 'Signal service, SignalStore or NgRx')],
      ),
    ]),
    sec('signal-service', t('المستوى 1: service فيه signals', 'Level 1: a signal-based service'), [
      p(
        "لمعظم التطبيقات المتوسطة ده كفاية. القاعدة: الـ state `private` وقابل للكتابة، والعالم الخارجي ياخد `asReadonly()` و `computed`، والتعديل بس عن طريق methods ليها أسماء واضحة.",
        "For most mid-sized apps this is enough. The rule: state is `private` and writable, the outside world gets `asReadonly()` and `computed`, and mutations go only through well-named methods.",
      ),
      code('typescript', `
        export interface CartItem { id: string; name: string; price: number; qty: number }

        @Injectable({ providedIn: 'root' })
        export class CartStore {
          private http = inject(HttpClient);
          private readonly _items = signal<CartItem[]>([]);
          private readonly _saving = signal(false);

          readonly items = this._items.asReadonly();
          readonly saving = this._saving.asReadonly();
          readonly count = computed(() => this._items().reduce((n, i) => n + i.qty, 0));
          readonly total = computed(() => this._items().reduce((s, i) => s + i.price * i.qty, 0));

          add(item: Omit<CartItem, 'qty'>) {
            this._items.update(list => {
              const found = list.find(i => i.id === item.id);
              return found
                ? list.map(i => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i))
                : [...list, { ...item, qty: 1 }];
            });
          }

          remove(id: string) { this._items.update(l => l.filter(i => i.id !== id)); }

          async checkout() {
            this._saving.set(true);
            try { await firstValueFrom(this.http.post('/api/orders', { items: this._items() })); this._items.set([]); }
            finally { this._saving.set(false); }
          }
        }
      `, {
        notes: [
          [6, 'الـ writable signal private — محدش برّه يقدر يعمل `set` عشوائي.', 'The writable signal is private — nobody outside can call `set` arbitrarily.'],
          [9, '`asReadonly()` بيدي الـ components نسخة للقراءة بس.', '`asReadonly()` hands components a read-only view.'],
          [16, 'Immutability: array و objects جديدة عشان الـ `computed` والـ OnPush يشتغلوا صح.', 'Immutability: new arrays/objects so `computed` and OnPush react correctly.'],
        ],
      }),
      tip(
        "مش لازم `providedIn: 'root'`. لو الـ state خاص بـ feature (wizard مثلًا)، اعمل provide للـ store في `providers` بتاع الـ route أو الـ component عشان يتعمله destroy لما تخرج.",
        "`providedIn: 'root'` is not mandatory. For feature-scoped state (e.g. a wizard), provide the store in the route's or component's `providers` so it is destroyed when you leave.",
      ),
    ]),
    sec('ngrx', t('المستوى 2: NgRx Store (Redux pattern)', 'Level 2: NgRx Store (the Redux pattern)'), [
      p(
        "NgRx Store بيطبق Redux: الـ state كله object واحد immutable، والطريقة الوحيدة لتغييره إنك تعمل `dispatch` لـ action، والـ reducer (pure function) بيحسب الـ state الجديد، والـ side effects (HTTP) معزولة في effects. التمن: boilerplate أكتر. المكسب: traceability كاملة بالـ DevTools (time-travel) وفصل صارم في الفرق الكبيرة.",
        "NgRx Store implements Redux: all state is a single immutable object, the only way to change it is to `dispatch` an action, a pure reducer computes the next state, and side effects (HTTP) are isolated in effects. The cost: more boilerplate. The gain: full traceability with DevTools (time travel) and strict separation for large teams.",
      ),
      diagram(`
        flowchart LR
          C["Component"] -- "dispatch(action)" --> S["Store"]
          S --> R["Reducer (pure)"]
          R -- "new state" --> S
          S -- "selectSignal(selector)" --> C
          S -- "actions$" --> E["Effects"]
          E -- "HTTP" --> API[("API")]
          E -- "success / failure action" --> S
      `),
      code('typescript', `
        // products.actions.ts
        export const ProductsActions = createActionGroup({
          source: 'Products Page',
          events: {
            'Opened': emptyProps(),
            'Load Success': props<{ products: Product[] }>(),
            'Load Failure': props<{ error: string }>(),
          },
        });

        // products.feature.ts
        interface State { products: Product[]; loading: boolean; error: string | null }
        const initial: State = { products: [], loading: false, error: null };

        export const productsFeature = createFeature({
          name: 'products',
          reducer: createReducer(initial,
            on(ProductsActions.opened, s => ({ ...s, loading: true, error: null })),
            on(ProductsActions.loadSuccess, (s, { products }) => ({ ...s, products, loading: false })),
            on(ProductsActions.loadFailure, (s, { error }) => ({ ...s, error, loading: false })),
          ),
          extraSelectors: ({ selectProducts }) => ({
            selectInStock: createSelector(selectProducts, ps => ps.filter(p => p.stock > 0)),
          }),
        });

        // products.effects.ts
        export const loadProducts = createEffect(
          (actions$ = inject(Actions), api = inject(ProductsApi)) =>
            actions$.pipe(
              ofType(ProductsActions.opened),
              switchMap(() => api.list().pipe(
                map(products => ProductsActions.loadSuccess({ products })),
                catchError(e => of(ProductsActions.loadFailure({ error: e.message }))),
              )),
            ),
          { functional: true },
        );

        // component
        export class ProductsPage {
          private store = inject(Store);
          products = this.store.selectSignal(productsFeature.selectInStock);
          loading = this.store.selectSignal(productsFeature.selectLoading);
          constructor() { this.store.dispatch(ProductsActions.opened()); }
        }
      `, {
        notes: [
          [3, 'الـ source بيوصف **مين** عمل الحدث — "Products Page" — ده بيسهل الـ debugging.', 'The source describes **who** raised the event — "Products Page" — which eases debugging.'],
          [16, '`createFeature` بيولّد selectors تلقائيًا لكل property (`selectLoading`، ...).', '`createFeature` auto-generates selectors for each property (`selectLoading`, ...).'],
          [31, '`switchMap` بيلغي الطلب القديم لو الصفحة اتفتحت تاني. للـ saves استخدم `concatMap`.', '`switchMap` cancels the stale request if the page reopens. Use `concatMap` for saves.'],
          [32, '`catchError` **جوه** الـ inner observable — لو برّه، الـ effect هيموت بعد أول error.', '`catchError` **inside** the inner observable — outside, the effect dies after the first error.'],
          [42, '`selectSignal` بيرجّع Signal بدل Observable — مفيش `async` pipe.', '`selectSignal` returns a Signal instead of an Observable — no `async` pipe.'],
        ],
      }),
      info(
        "التسجيل: `provideStore()`، `provideState(productsFeature)` (ممكن على مستوى الـ route عشان lazy)، `provideEffects({ loadProducts })`، و `provideStoreDevtools()`.",
        "Registration: `provideStore()`, `provideState(productsFeature)` (can be route-level for lazy loading), `provideEffects({ loadProducts })`, and `provideStoreDevtools()`.",
      ),
    ]),
    sec('signalstore', t('المستوى 1.5: NgRx SignalStore', 'Level 1.5: NgRx SignalStore'), [
      version(
        "`@ngrx/signals` stable من NgRx 18 وبيستخدم Angular signals. بقى الاختيار الافتراضي لكتير من الفرق الجديدة.",
        "`@ngrx/signals` is stable since NgRx 18 and builds on Angular signals. It has become the default choice for many new teams.",
      ),
      p(
        "SignalStore في النص: structure واضح وقابل للتوسع (features قابلة لإعادة الاستخدام زي `withEntities`) من غير actions و reducers. بتوصف الـ store بـ functions بتتركب.",
        "SignalStore sits in between: a clear, extensible structure (reusable features like `withEntities`) without actions and reducers. You describe the store with composable functions.",
      ),
      code('typescript', `
        import { signalStore, withState, withComputed, withMethods, patchState, withHooks } from '@ngrx/signals';
        import { rxMethod } from '@ngrx/signals/rxjs-interop';

        type TodosState = { todos: Todo[]; filter: 'all' | 'done' | 'open'; loading: boolean };

        export const TodosStore = signalStore(
          withState<TodosState>({ todos: [], filter: 'all', loading: false }),
          withComputed(({ todos, filter }) => ({
            visible: computed(() => {
              const f = filter();
              return f === 'all' ? todos() : todos().filter(t => (f === 'done' ? t.done : !t.done));
            }),
            remaining: computed(() => todos().filter(t => !t.done).length),
          })),
          withMethods((store, api = inject(TodosApi)) => ({
            setFilter(filter: TodosState['filter']) { patchState(store, { filter }); },
            toggle(id: string) {
              patchState(store, s => ({ todos: s.todos.map(t => (t.id === id ? { ...t, done: !t.done } : t)) }));
            },
            loadByQuery: rxMethod<string>(pipe(
              debounceTime(300),
              distinctUntilChanged(),
              tap(() => patchState(store, { loading: true })),
              switchMap(q => api.search(q).pipe(
                tapResponse({
                  next: todos => patchState(store, { todos, loading: false }),
                  error: () => patchState(store, { loading: false }),
                }),
              )),
            )),
          })),
          withHooks({ onInit: store => store.loadByQuery('') }),
        );

        // component: providers: [TodosStore]; store = inject(TodosStore);
        // template: {{ store.remaining() }} left
      `, {
        notes: [
          [7, 'كل property في الـ state بتبقى signal: `store.todos()`، `store.filter()`.', 'Each state property becomes a signal: `store.todos()`, `store.filter()`.'],
          [16, '`patchState` هو الطريقة الوحيدة للتعديل — والـ state محمي من برّه افتراضيًا.', '`patchState` is the only way to update — state is protected from outside by default.'],
          [20, '`rxMethod` بياخد قيمة أو signal أو observable ويطبق pipeline RxJS — مثالي للـ search.', '`rxMethod` accepts a value, signal or observable and runs an RxJS pipeline — perfect for search.'],
          [26, '`tapResponse` من `@ngrx/operators` بيمسك الـ error من غير ما يقتل الـ stream.', '`tapResponse` from `@ngrx/operators` handles errors without killing the stream.'],
        ],
      }),
    ]),
    sec('choose', t('تختار إيه؟', 'Which one should you choose?'), [
      table(
        ['', 'Signal service', 'SignalStore', 'NgRx Store'],
        [t('Boilerplate', 'Boilerplate'), t('أقل حاجة', 'Minimal'), t('قليل', 'Low'), t('عالي', 'High')],
        ['DevTools / time-travel', t('لأ', 'No'), t('جزئي (withDevtools من ngrx-toolkit)', 'Partial (withDevtools from ngrx-toolkit)'), t('كامل', 'Full')],
        [t('Event log / audit', 'Event log / audit'), t('لأ', 'No'), t('لأ (إلا بـ events plugin)', 'No (unless events plugin)'), t('أيوه، كل action', 'Yes, every action')],
        [t('حجم الفريق المناسب', 'Team size fit'), t('صغير', 'Small'), t('صغير لكبير', 'Small to large'), t('كبير جدًا', 'Very large')],
        [t('منحنى التعلم', 'Learning curve'), t('سهل', 'Easy'), t('متوسط', 'Medium'), t('عالي', 'Steep')],
      ),
      ul(
        ["ابدأ بـ signals في الـ component، وطلّعها لـ service لما component تاني يحتاجها.", "Start with signals in the component; lift into a service when a second component needs it."],
        ["لما الـ services تكتر وتبقى محتاج conventions موحدة و entity helpers → SignalStore.", "When services multiply and you need uniform conventions and entity helpers → SignalStore."],
        ["لما تحتاج event-sourcing-ish audit، undo/redo، أو أحداث بتأثر على features كتير مستقلة → NgRx Store.", "When you need audit-like event logs, undo/redo, or events affecting many independent features → NgRx Store."],
      ),
      mistake(
        "تخزين server data في store وتكتب بإيدك loading/error/caching/invalidation لكل endpoint. ده شغل مكتبة server-state (`httpResource`، أو TanStack Query for Angular). خلي الـ store للـ client state.",
        "Storing server data in a store and hand-writing loading/error/caching/invalidation per endpoint. That is a server-state library's job (`httpResource`, or TanStack Query for Angular). Keep the store for client state.",
      ),
      warn(
        "متعدلش الـ state بشكل mutable (`state.items.push`) — في NgRx ده bug صريح (الـ runtime checks هتعمل throw في dev)، وفي signals الـ `computed` مش هيحس.",
        "Never mutate state (`state.items.push`) — in NgRx it is an outright bug (runtime checks throw in dev), and with signals `computed` will not notice.",
      ),
      best(
        "اسم الـ action يوصف **حدث حصل** (`[Cart Page] Checkout Clicked`) مش أمر (`setLoading`). ده بيخلي الـ log مفهوم وبيسمح لأكتر من reducer/effect يتفاعلوا مع نفس الحدث.",
        "Name actions as **events that happened** (`[Cart Page] Checkout Clicked`), not commands (`setLoading`). It keeps the log meaningful and lets multiple reducers/effects react to the same event.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('فين أحسن مكان لحالة الفلاتر والـ pagination في صفحة بحث؟', 'Where is the best home for filter and pagination state on a search page?'),
      options: [t('الـ URL query params', 'URL query params'), t('NgRx global store', 'NgRx global store'), t('localStorage', 'localStorage')],
      answer: 0,
      explanation: t('الـ URL بيخلي الصفحة قابلة للمشاركة والـ back button يشتغل.', 'The URL makes the page shareable and the back button works.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في NgRx effect، لو حطيت `catchError` برّه الـ `switchMap` إيه اللي يحصل؟', 'In an NgRx effect, what happens if `catchError` is outside `switchMap`?'),
      options: [t('الـ effect يموت بعد أول error', 'The effect dies after the first error'), t('مفيش فرق', 'No difference'), t('الـ store بيعمل retry', 'The store retries')],
      answer: 0,
      explanation: t('الـ error بيوصل للـ outer stream فيعمله complete.', 'The error reaches the outer stream and completes it.'),
      difficulty: 'advanced',
    },
    {
      q: t('إيه الطريقة الصح لتعديل state في SignalStore؟', 'What is the correct way to update state in a SignalStore?'),
      options: ['`patchState(store, {...})`', '`store.todos.set(...)`', '`store.dispatch(...)`'],
      answer: 0,
      explanation: t('الـ state signals read-only من برّه، و `patchState` هو الـ API.', 'State signals are read-only from outside; `patchState` is the API.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Wishlist store بـ signals', 'A signal-based wishlist store'),
      difficulty: 'intermediate',
      requirements: [
        t('`WishlistStore` فيه `items` readonly و `count` computed', '`WishlistStore` exposes readonly `items` and a computed `count`'),
        t('`toggle(product)` يضيف أو يشيل', '`toggle(product)` adds or removes'),
        t('الـ state يتحفظ في localStorage ويترجع عند البداية (SSR-safe)', 'Persist to localStorage and restore on startup (SSR-safe)'),
      ],
      hints: [t('`effect` للحفظ و `isPlatformBrowser` للحماية', '`effect` for saving and `isPlatformBrowser` as a guard')],
      solution: {
        lang: 'typescript',
        code: `@Injectable({ providedIn: 'root' })
export class WishlistStore {
  private browser = isPlatformBrowser(inject(PLATFORM_ID));
  private _items = signal<Product[]>(this.restore());
  readonly items = this._items.asReadonly();
  readonly count = computed(() => this._items().length);
  has = (id: string) => this._items().some(p => p.id === id);

  constructor() {
    effect(() => {
      if (this.browser) localStorage.setItem('wishlist', JSON.stringify(this._items()));
    });
  }

  toggle(p: Product) {
    this._items.update(list => list.some(x => x.id === p.id) ? list.filter(x => x.id !== p.id) : [...list, p]);
  }

  private restore(): Product[] {
    if (!this.browser) return [];
    try { return JSON.parse(localStorage.getItem('wishlist') ?? '[]'); } catch { return []; }
  }
}`,
      },
      explanation: t(
        'الـ effect بيحفظ أي تغيير تلقائيًا، والـ platform check بيمنع crash على السيرفر حيث مفيش localStorage. الـ try/catch بيحمي من JSON بايظ.',
        'The effect persists every change automatically, and the platform check prevents crashes on the server where localStorage is absent. try/catch guards against corrupt JSON.',
      ),
    },
  ],
  interview: [
    {
      q: t('إمتى تختار NgRx Store بدل services فيها signals؟', 'When would you choose NgRx Store over signal services?'),
      a: t(
        "لما التطبيق كبير وفيه فرق كتير، ومحتاج event log واضح (DevTools/time-travel)، وأحداث بتأثر على features كتير، وconventions صارمة. لتطبيق متوسط أبدأ بـ signal services أو SignalStore — الـ boilerplate بتاع NgRx مش مبرر غير لو المزايا دي مطلوبة فعلًا.",
        "When the app is large with many teams, needs a clear event log (DevTools/time travel), has events affecting many features, and wants strict conventions. For a mid-sized app I start with signal services or SignalStore — NgRx boilerplate is only justified when those benefits are actually needed.",
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('إزاي تعمل migrate تدريجي من services لـ SignalStore؟', 'How would you migrate incrementally from services to SignalStore?')],
    },
    {
      q: t('إيه الفرق بين server state و client state؟', 'What is the difference between server state and client state?'),
      a: t(
        "الـ server state ملكية السيرفر: ممكن يبقى قديم، محتاج caching و refetch و invalidation. الـ client state ملكية الـ UI: تحت سيطرتك بالكامل. خلطهم في store واحد بيخليك تعيد اختراع caching layer.",
        "Server state is owned by the server: it can be stale and needs caching, refetching and invalidation. Client state is owned by the UI and fully under your control. Mixing them in one store makes you reinvent a caching layer.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['angular-signals', 'angular-rxjs-interop', 'angular-architecture', 'angular-testing', 'fe-arch'],
  realWorld: [
    t('سلة مشتريات و wishlist في e-commerce بـ signal services.', 'Cart and wishlist in e-commerce with signal services.'),
    t('أنظمة بنوك وتأمين كبيرة بتستخدم NgRx Store عشان الـ audit trail.', 'Large banking and insurance systems using NgRx Store for its audit trail.'),
    t('لوحات admin بـ SignalStore + `withEntities` للـ CRUD.', 'Admin panels using SignalStore + `withEntities` for CRUD.'),
  ],
};

export default lesson;
