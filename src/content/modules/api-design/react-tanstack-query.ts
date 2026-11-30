import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-react-tanstack-query',
  title: t('React و TanStack Query: الـ loading والـ error states صح', 'React with TanStack Query: Loading and Error States Done Right'),
  summary: t(
    'ليه `useEffect + fetch` مش كفاية، وإزاي TanStack Query بيدير الـ server state: caching، deduping، stale-while-revalidate، mutations، invalidation، optimistic updates، وتصميم loading/empty/error states محترمة.',
    'Why `useEffect + fetch` is not enough, and how TanStack Query manages server state: caching, deduping, stale-while-revalidate, mutations, invalidation, optimistic updates, and designing proper loading/empty/error states.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('ربط الـ Frontend بالـ Backend', 'Frontend Integration'),
  prerequisites: ['api-design-fetch-axios-httpclient'],
  objectives: [
    t('تفرق بين server state و client state', 'Distinguish server state from client state'),
    t('تستخدم `useQuery` و query keys و `staleTime` صح', 'Use `useQuery`, query keys and `staleTime` correctly'),
    t('تعمل mutations مع invalidation و optimistic updates و rollback', 'Write mutations with invalidation, optimistic updates and rollback'),
    t('تصمم الحالات الأربعة: loading، empty، error، success', 'Design the four states: loading, empty, error, success'),
  ],
  sections: [
    sec('problem', t('المشكلة مع useEffect + fetch', 'The problem with useEffect + fetch'), [
      code('tsx', `
        function Orders() {
          const [orders, setOrders] = useState<Order[]>([]);
          const [loading, setLoading] = useState(true);
          const [error, setError] = useState<Error | null>(null);
          useEffect(() => {
            fetch('/api/orders').then((r) => r.json()).then(setOrders).catch(setError).finally(() => setLoading(false));
          }, []);
          // ...
        }
      `, {
        title: t('الطريقة الساذجة', 'The naive way'),
        notes: [
          ['6', 'مفيش `res.ok`، مفيش cancel، و race condition لو الـ deps اتغيرت بسرعة.', 'No `res.ok`, no cancellation, and a race condition if deps change quickly.'],
        ],
      }),
      ul(
        ["**مفيش cache**: تروح صفحة وترجع = loading spinner تاني وrequest تاني.", "**No cache**: navigate away and back = another spinner and another request."],
        ["**Duplicate requests**: 3 components محتاجين نفس الداتا = 3 requests.", "**Duplicate requests**: three components needing the same data = three requests."],
        ["**Stale data**: المستخدم ساب التاب ساعة ورجع، الداتا قديمة ومحدش بيحدثها.", "**Stale data**: the user leaves the tab for an hour and returns to old data nobody refreshes."],
        ["**Race conditions**: بحث سريع، الـ response القديم يوصل بعد الجديد ويكتب فوقه.", "**Race conditions**: fast typing in search, an older response arrives after a newer one and overwrites it."],
        ["**Mutations**: بعد ما تضيف order، مين يحدث الـ list؟", "**Mutations**: after creating an order, who refreshes the list?"],
      ),
      p(
        "الفكرة الأساسية: الداتا اللي جاية من السيرفر **مش ملكك** — هي **cache** لحاجة عايشة في مكان تاني وممكن تتغير من غيرك. ده اسمه **server state** وليه مشاكل مختلفة عن الـ **client state** (modal مفتوح، theme). TanStack Query متخصص في الـ server state.",
        "The core insight: data from the server is **not yours** — it is a **cache** of something living elsewhere that can change without you. That is **server state**, with different problems from **client state** (an open modal, the theme). TanStack Query specialises in server state.",
      ),
    ]),
    sec('query', t('useQuery: القراءة', 'useQuery: reading'), [
      code('tsx', `
        // main.tsx
        const queryClient = new QueryClient({
          defaultOptions: {
            queries: { staleTime: 30_000, retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 2 },
          },
        });
        root.render(<QueryClientProvider client={queryClient}><App /></QueryClientProvider>);

        // api/orders.queries.ts
        export const orderKeys = {
          all: ['orders'] as const,
          list: (f: { page: number; status?: string }) => [...orderKeys.all, 'list', f] as const,
          detail: (id: string) => [...orderKeys.all, 'detail', id] as const,
        };

        export const ordersListQuery = (f: { page: number; status?: string }) =>
          queryOptions({
            queryKey: orderKeys.list(f),
            queryFn: ({ signal }) => http<Page<Order>>('/orders?' + new URLSearchParams({ page: String(f.page), ...(f.status && { status: f.status }) }), { signal }),
            placeholderData: keepPreviousData,
          });

        // OrdersPage.tsx
        function OrdersPage() {
          const [page, setPage] = useState(1);
          const { data, isPending, isError, error, isFetching, refetch } = useQuery(ordersListQuery({ page }));

          if (isPending) return <OrdersSkeleton rows={10} />;
          if (isError) return <ErrorState message={toUserMessage(error)} onRetry={() => refetch()} />;
          if (data.data.length === 0) return <EmptyState title="No orders yet" action={<Link to="/shop">Start shopping</Link>} />;
          return (
            <>
              {isFetching && <TopProgressBar />}
              <OrdersTable orders={data.data} />
              <Pagination page={page} total={data.meta.total} onChange={setPage} />
            </>
          );
        }
      `, {
        notes: [
          ['4', '`staleTime` 30 ثانية: الداتا تعتبر fresh فمفيش refetch لو component تاني طلبها. الـ retry مش بيعيد على 4xx.', '`staleTime` 30s: data is fresh so no refetch if another component asks. Retries skip 4xx.'],
          ['10-14', 'query key factory: الـ keys hierarchical عشان تعمل invalidate لـ `[\'orders\']` وتمسك كله.', 'A query key factory: hierarchical keys let you invalidate `[\'orders\']` and hit everything.'],
          ['19', 'TanStack بيدي `signal` — لو الـ key اتغير أو الـ component اتشال الـ request بيتلغي.', 'TanStack provides a `signal` — the request is cancelled if the key changes or the component unmounts.'],
          ['20', '`keepPreviousData`: وانت بتقلب الصفحات الجدول القديم يفضل ظاهر بدل ما يرجع skeleton.', '`keepPreviousData`: while paging, the old table stays visible instead of flashing a skeleton.'],
          ['28', '`isPending` = مفيش داتا خالص لسه. `isFetching` = بيجيب في الخلفية (ممكن يبقى عندك داتا قديمة).', '`isPending` = no data at all yet. `isFetching` = fetching in the background (you may already have stale data).'],
        ],
      }),
      version(
        "TanStack Query v5: `isLoading` اتغير معناه و `isPending` بقى هو \"مفيش داتا\"، `cacheTime` اتسمى `gcTime`، و `keepPreviousData` بقى `placeholderData: keepPreviousData`، و `queryOptions()` helper للـ type safety.",
        "TanStack Query v5: `isPending` is now \"no data yet\" (`isLoading` changed meaning), `cacheTime` was renamed `gcTime`, `keepPreviousData` became `placeholderData: keepPreviousData`, and `queryOptions()` exists for type safety.",
      ),
      diagram(`
        stateDiagram-v2
          [*] --> pending: first mount
          pending --> success: 2xx
          pending --> error: failed after retries
          success --> stale: staleTime elapsed
          stale --> fetching: window focus / remount / invalidate
          fetching --> success: new data, UI keeps old data meanwhile
          error --> fetching: refetch()
      `, t('دورة حياة الـ query: stale-while-revalidate.', 'Query lifecycle: stale-while-revalidate.')),
    ]),
    sec('states', t('تصميم الحالات الأربعة', 'Designing the four states'), [
      table(
        [t('الحالة', 'State'), t('اعرض إيه', 'What to show'), t('اتجنب', 'Avoid')],
        ['Loading (first)', t('Skeleton بنفس شكل المحتوى', 'A skeleton shaped like the content'), t('spinner في نص الصفحة لمدة 50ms (flash)', 'A full-page spinner that flashes for 50ms')],
        ['Refetching', t('progress bar رفيع، الداتا القديمة ظاهرة', 'A thin progress bar with old data still visible'), t('مسح الشاشة', 'Blanking the screen')],
        ['Empty', t('رسالة + action (أضف أول منتج)', 'A message + an action (add your first product)'), t('جدول فاضي من غير كلام', 'An empty table with no explanation')],
        ['Error', t('رسالة مفهومة + زرار Retry، وأخطاء الحقول جنب الحقول', 'A clear message + Retry button; field errors next to fields'), t('`[object Object]` أو stack trace', '`[object Object]` or a stack trace')],
        ['Partial error', t('اعرض اللي نجح وعلم على الجزء اللي فشل', 'Render what succeeded and flag the failed part'), t('تقع الصفحة كلها عشان widget', 'Crashing the whole page for one widget')],
      ),
      tip(
        "اعمل delay بسيط (200ms) قبل ما تظهر الـ skeleton، عشان الـ requests السريعة ماتعملش flash. ولـ React 18+ تقدر تستخدم `useSuspenseQuery` مع `<Suspense>` و Error Boundary بدل الـ ifs.",
        "Add a small delay (200ms) before showing the skeleton so fast requests do not flash. In React 18+ you can use `useSuspenseQuery` with `<Suspense>` and an Error Boundary instead of the ifs.",
      ),
    ]),
    sec('mutations', t('Mutations و invalidation و optimistic updates', 'Mutations, invalidation and optimistic updates'), [
      code('tsx', `
        function useCreateOrder() {
          const qc = useQueryClient();
          return useMutation({
            mutationFn: (dto: CreateOrderDto) =>
              http<Order>('/orders', { method: 'POST', body: JSON.stringify(dto), headers: { 'Idempotency-Key': dto.clientRequestId } }),
            onSuccess: (order) => {
              qc.setQueryData(orderKeys.detail(order.id), order);
              return qc.invalidateQueries({ queryKey: orderKeys.all });
            },
          });
        }

        function useToggleFavorite() {
          const qc = useQueryClient();
          return useMutation({
            mutationFn: (p: { id: string; fav: boolean }) => http('/products/' + p.id + '/favorite', { method: p.fav ? 'PUT' : 'DELETE' }),
            onMutate: async ({ id, fav }) => {
              await qc.cancelQueries({ queryKey: ['products', 'detail', id] });
              const previous = qc.getQueryData<Product>(['products', 'detail', id]);
              qc.setQueryData<Product>(['products', 'detail', id], (old) => old && { ...old, isFavorite: fav });
              return { previous };
            },
            onError: (_e, { id }, ctx) => qc.setQueryData(['products', 'detail', id], ctx?.previous),
            onSettled: (_d, _e, { id }) => qc.invalidateQueries({ queryKey: ['products', 'detail', id] }),
          });
        }

        // in a form
        const create = useCreateOrder();
        <button disabled={create.isPending} onClick={() => create.mutate(dto)}>
          {create.isPending ? 'Placing order…' : 'Place order'}
        </button>
        {create.isError && <FormErrors error={create.error} />}
      `, {
        notes: [
          ['5', 'الـ `Idempotency-Key` بيحمي من الضغط مرتين أو retry الشبكة.', '`Idempotency-Key` protects against double clicks and network retries.'],
          ['8', 'invalidate كل الـ `orders` keys: أي list ظاهرة هتتحدث في الخلفية.', 'Invalidate every `orders` key: any visible list refetches in the background.'],
          ['18', 'لازم تلغي أي refetch شغال عشان ميكتبش فوق الـ optimistic value.', 'Cancel in-flight refetches so they do not overwrite the optimistic value.'],
          ['20', 'تحديث الـ UI فوراً قبل ما السيرفر يرد.', 'Update the UI immediately before the server answers.'],
          ['23', 'لو فشل: rollback للقيمة القديمة.', 'On failure: roll back to the previous value.'],
          ['30', 'تعطيل الزرار وقت الـ pending بيمنع double submit من الـ UI.', 'Disabling the button while pending prevents double submits from the UI.'],
        ],
      }),
      diagram(`
        sequenceDiagram
          participant UI
          participant Cache as Query cache
          participant API
          UI->>Cache: onMutate set isFavorite = true
          UI->>API: PUT /products/7/favorite
          alt success
            API-->>UI: 204
            UI->>Cache: invalidate -> refetch truth
          else failure
            API-->>UI: 500
            UI->>Cache: rollback previous
          end
      `),
      mistake(
        "إنك تنسخ داتا الـ query في `useState` عشان تعدل عليها. كده عندك نسختين ومحدش بيحدث التانية. الـ cache هو مصدر الحقيقة؛ عدل عليه بـ `setQueryData`.",
        "Copying query data into `useState` to edit it. Now you have two copies and nobody syncs the second. The cache is the source of truth; modify it with `setQueryData`.",
      ),
      warn(
        "Optimistic updates مناسبة للعمليات اللي غالباً بتنجح وسهل ترجع فيها (like، toggle، reorder). متستخدمهاش للدفع أو أي حاجة المستخدم لازم يعرف إنها نجحت فعلاً.",
        "Optimistic updates suit operations that usually succeed and are easy to revert (like, toggle, reorder). Do not use them for payments or anything the user must know truly succeeded.",
      ),
    ]),
    sec('compare', t('مقارنة وأفضل ممارسات', 'Comparison and best practices'), [
      table(
        ['', t('useEffect + fetch', 'useEffect + fetch'), 'TanStack Query', 'SWR', t('RTK Query', 'RTK Query')],
        ['Cache + dedupe', t('لأ', 'No'), t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('أيوه', 'Yes')],
        ['Mutations + invalidation', t('يدوي', 'Manual'), t('قوي جداً', 'Very strong'), t('بسيط', 'Basic'), t('بالـ tags', 'Tag-based')],
        ['Devtools', '—', t('أيوه', 'Yes'), t('محدود', 'Limited'), t('Redux devtools', 'Redux devtools')],
        [t('امتى', 'When'), t('demo بس', 'Demos only'), t('الـ default لأغلب تطبيقات React', 'Default for most React apps'), t('تطبيقات Next.js بسيطة', 'Simple Next.js apps'), t('لو عندك Redux أصلاً', 'If you already use Redux')],
      ),
      best(
        "حط الـ query options في ملفات `*.queries.ts` جنب الـ API layer، والـ components تستخدمهم بس. كده نفس الـ key والـ fetcher بيتستخدموا في الـ prefetch والـ SSR والـ components.",
        "Keep query options in `*.queries.ts` files next to the API layer and have components only consume them. The same key and fetcher are then reused for prefetch, SSR and components.",
      ),
      info(
        "في Next.js App Router ممكن تجيب الداتا في Server Component من غير TanStack خالص — هنشوف امتى تجمعهم في [[api-design-nextjs-integration]]. وفي Angular البديل هو signals + `resource()` أو `httpResource()` — شوف [[angular]].",
        "In the Next.js App Router you can fetch in a Server Component with no TanStack at all — when to combine them is covered in [[api-design-nextjs-integration]]. In Angular the equivalent is signals + `resource()` / `httpResource()` — see [[angular]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الفرق بين `isPending` و `isFetching` في v5؟', 'Difference between `isPending` and `isFetching` in v5?'),
      options: [
        t('مفيش فرق', 'No difference'),
        t('`isPending` = مفيش داتا لسه؛ `isFetching` = فيه request شغال حتى لو فيه داتا', '`isPending` = no data yet; `isFetching` = a request is in flight even if data exists'),
        t('`isFetching` للـ mutations بس', '`isFetching` is only for mutations'),
        t('`isPending` بيبقى true بعد الـ error', '`isPending` is true after an error'),
      ],
      answer: 1,
      explanation: t('أعرض skeleton على `isPending` و progress خفيف على `isFetching`.', 'Show a skeleton on `isPending` and a subtle progress indicator on `isFetching`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`staleTime: 0` (الـ default) يعني إيه؟', 'What does `staleTime: 0` (the default) mean?'),
      options: [
        t('مفيش cache خالص', 'No cache at all'),
        t('الداتا بتتعرض من الـ cache بس بتتعمل refetch في الخلفية على أي mount أو focus', 'Data is served from cache but refetched in the background on any mount or focus'),
        t('الـ query مش بتشتغل', 'The query never runs'),
        t('الداتا بتتمسح فوراً', 'Data is deleted immediately'),
      ],
      answer: 1,
      explanation: t('الـ cache بيفضل لحد `gcTime` (5 دقايق default)، والـ staleTime بيتحكم في امتى يعمل refetch.', 'The cache lives until `gcTime` (5 minutes by default); staleTime controls when it refetches.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في الـ optimistic update ليه بنعمل `cancelQueries` في `onMutate`؟', 'Why call `cancelQueries` in `onMutate` for an optimistic update?'),
      options: [t('عشان نوفر bandwidth', 'To save bandwidth'), t('عشان refetch قديم ميكتبش فوق القيمة المتفائلة', 'So an older refetch does not overwrite the optimistic value'), t('عشان الـ retry', 'For retries'), t('إجباري في TypeScript', 'TypeScript requires it')],
      answer: 1,
      explanation: t('لو فيه GET شغال ورجع بعد الـ setQueryData، هيرجع القيمة القديمة.', 'A GET in flight that returns after setQueryData would restore the old value.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('بحث بـ debounce من غير race conditions', 'Debounced search with no race conditions'),
      difficulty: 'intermediate',
      requirements: [
        t('input بحث بيعمل query على `/products?q=` بعد 300ms من آخر حرف', 'A search input that queries `/products?q=` 300ms after the last keystroke'),
        t('متعملش request لو أقل من حرفين', 'No request for fewer than two characters'),
        t('الـ results القديمة تفضل ظاهرة وانت بتكتب', 'Old results stay visible while typing'),
      ],
      hints: [t('`enabled` و `placeholderData: keepPreviousData` و الـ `signal`.', '`enabled`, `placeholderData: keepPreviousData` and the `signal`.')],
      solution: {
        lang: 'tsx',
        code: `function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const id = setTimeout(() => setV(value), ms); return () => clearTimeout(id); }, [value, ms]);
  return v;
}

function ProductSearch() {
  const [q, setQ] = useState('');
  const term = useDebounced(q.trim());
  const { data, isFetching, isError, error } = useQuery({
    queryKey: ['products', 'search', term],
    queryFn: ({ signal }) => http<Product[]>('/products?q=' + encodeURIComponent(term), { signal }),
    enabled: term.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
  return (
    <>
      <input value={q} onChange={(e) => setQ(e.target.value)} aria-busy={isFetching} />
      {isError && <p role="alert">{toUserMessage(error)}</p>}
      <ul>{data?.map((p) => <li key={p.id}>{p.name}</li>)}</ul>
    </>
  );
}`,
      },
      explanation: t('كل term ليه key خاص بيه، فالـ responses القديمة مش ممكن تكتب فوق الجديدة، والـ signal بيلغي الـ requests اللي مبقتش لازمة.', 'Each term has its own key, so old responses cannot overwrite new ones, and the signal cancels requests no longer needed.'),
    },
  ],
  interview: [
    {
      q: t('ليه تستخدم TanStack Query بدل Redux للداتا اللي جاية من الـ API؟', 'Why use TanStack Query instead of Redux for API data?'),
      a: t(
        "لأن الـ server state ليه مشاكل خاصة: caching، dedupe، background refetch، staleness، retries، pagination، invalidation بعد mutations. في Redux هتكتب ده كله بإيدك. TanStack بيحلهم declaratively، و Redux/Zustand يفضلوا للـ client state بس.",
        "Server state has its own problems: caching, dedupe, background refetch, staleness, retries, pagination, invalidation after mutations. In Redux you would hand-write all of it. TanStack solves them declaratively, leaving Redux/Zustand for client state only.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('اشرح optimistic update بالـ rollback.', 'Explain an optimistic update with rollback.'),
      a: t(
        "في `onMutate`: ألغي الـ queries الشغالة، آخد snapshot من الـ cache، أعدل الـ cache بالقيمة المتوقعة وأرجع الـ snapshot كـ context. في `onError` أرجع الـ snapshot. في `onSettled` أعمل invalidate عشان أتزامن مع السيرفر.",
        "In `onMutate`: cancel in-flight queries, snapshot the cache, write the expected value and return the snapshot as context. In `onError` restore the snapshot. In `onSettled` invalidate to resync with the server.",
      ),
      level: 'mid',
      kind: 'coding',
    },
  ],
  related: ['api-design-fetch-axios-httpclient', 'api-design-pagination-filtering', 'api-design-interceptors-auth-flow', 'api-design-nextjs-integration', 'react'],
  realWorld: [
    t('Dashboards كتير بتستخدم `refetchInterval` بدل WebSockets للأرقام اللي بتتغير كل دقيقة.', 'Many dashboards use `refetchInterval` instead of WebSockets for numbers that change every minute.'),
    t('تطبيقات زي Twitter/X بتستخدم optimistic updates للـ like و retweet.', 'Apps like Twitter/X use optimistic updates for likes and reposts.'),
  ],
};
export default lesson;
