import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'react-data-fetching',
  title: t('الـ Data fetching بـ TanStack Query', 'Data Fetching with TanStack Query'),
  summary: t(
    'ليه `useEffect` + `fetch` مش كفاية في تطبيق حقيقي، وإزاي TanStack Query بيدير الـ server state: query keys، `staleTime` و `gcTime`، الـ mutations والـ invalidation، الـ optimistic updates، الـ pagination والـ prefetching.',
    'Why `useEffect` + `fetch` is not enough in a real app, and how TanStack Query manages server state: query keys, `staleTime` and `gcTime`, mutations and invalidation, optimistic updates, pagination and prefetching.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الداتا والـ State', 'Data and State'),
  prerequisites: ['react-effects-refs', 'react-custom-hooks', 'react-state-management'],
  objectives: [
    t('تعدد مشاكل الـ fetching اليدوي (race conditions، مفيش cache، مفيش dedupe)', 'List the problems of manual fetching (race conditions, no cache, no dedupe)'),
    t('تستخدم `useQuery` بـ query keys صح وتفهم `staleTime` مقابل `gcTime`', 'Use `useQuery` with correct query keys and understand `staleTime` vs `gcTime`'),
    t('تعمل mutations بـ `useMutation` و `invalidateQueries` و optimistic updates', 'Perform mutations with `useMutation`, `invalidateQueries` and optimistic updates'),
    t('تعمل pagination و prefetching وتستخدم `queryOptions` لإعادة الاستخدام', 'Implement pagination and prefetching, and use `queryOptions` for reuse'),
  ],
  sections: [
    sec('problem', t('ليه `useEffect` + `fetch` مش كفاية؟', 'Why `useEffect` + `fetch` is not enough'), [
      p(
        "بص على الكود ده — هو اللي أغلبنا كتبه في الأول. شكله تمام، بس فيه مشاكل كتير مستخبية بتظهر في production.",
        "Look at this code — most of us wrote it at first. It looks fine but hides many problems that surface in production.",
      ),
      code('tsx', `
        function Restaurant({ id }: { id: string }) {
          const [data, setData] = useState<Restaurant | null>(null);
          const [loading, setLoading] = useState(true);
          const [error, setError] = useState<Error | null>(null);

          useEffect(() => {
            setLoading(true);
            fetch(\`/api/restaurants/\${id}\`)
              .then((r) => r.json())
              .then(setData)
              .catch(setError)
              .finally(() => setLoading(false));
          }, [id]);
          // ...
        }
      `, {
        notes: [
          [8, 'Race condition: لو `id` اتغير بسرعة من 1 لـ 2 والـ response بتاع 1 وصل الأخير، هتعرض المطعم الغلط.', 'Race condition: if `id` changes quickly from 1 to 2 and response 1 arrives last, you show the wrong restaurant.'],
          [9, 'مفيش check على `r.ok` — الـ 500 هيتعامل كأنه داتا.', 'No `r.ok` check — a 500 is treated as data.'],
        ],
      }),
      ul(
        ["**مفيش cache**: ترجع للصفحة بعد ثانيتين؟ loading spinner تاني و request تاني.", "**No cache**: return to the page two seconds later? Another spinner and another request."],
        ["**مفيش dedupe**: 3 components محتاجين نفس الداتا = 3 requests.", "**No dedupe**: 3 components needing the same data = 3 requests."],
        ["**الداتا بتقدم**: المستخدم ساب الـ tab ساعة ورجع — بيشوف أسعار قديمة.", "**Stale data**: the user left the tab for an hour and returned — they see old prices."],
        ["**مفيش retry** لما النت يقطع لحظة (شائع جدا على الموبايل).", "**No retry** when the network blips (very common on mobile)."],
        ["**Boilerplate**: 3 states و effect في كل component.", "**Boilerplate**: 3 states and an effect in every component."],
      ),
      info(
        "الداتا اللي جاية من السيرفر مش **بتاعتك** — هي snapshot من حاجة عايشة في مكان تاني وممكن تتغير في أي وقت. ده اسمه **server state**، ومحتاج أدوات مختلفة عن الـ client state ([[react-state-management]]).",
        "Data from the server is not **yours** — it is a snapshot of something living elsewhere that can change any time. That is **server state**, and it needs different tools from client state ([[react-state-management]]).",
      ),
    ]),
    sec('use-query', t('`useQuery`: الأساسيات', '`useQuery`: the basics'), [
      code('tsx', `
        // main.tsx
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

        const queryClient = new QueryClient({
          defaultOptions: { queries: { staleTime: 30_000 } },
        });

        root.render(
          <QueryClientProvider client={queryClient}>
            <App />
            <ReactQueryDevtools />
          </QueryClientProvider>,
        );

        // api/restaurants.ts
        import { queryOptions } from '@tanstack/react-query';

        async function getJson<T>(url: string): Promise<T> {
          const res = await fetch(url);
          if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
          return res.json();
        }

        export const restaurantQuery = (id: string) =>
          queryOptions({
            queryKey: ['restaurants', id],
            queryFn: () => getJson<Restaurant>(\`/api/restaurants/\${id}\`),
          });

        // Restaurant.tsx
        function Restaurant({ id }: { id: string }) {
          const { data, isPending, isError, error, isFetching } = useQuery(restaurantQuery(id));
          if (isPending) return <Skeleton />;
          if (isError) return <p>Failed: {error.message}</p>;
          return <h1>{data.name} {isFetching && <small>updating…</small>}</h1>;
        }
      `, {
        notes: [
          [6, '`staleTime` افتراضي = 0. 30 ثانية معناها: الداتا تعتبر fresh لمدة 30s ومش هيعمل refetch.', 'Default `staleTime` = 0. 30 seconds means data is fresh for 30s and will not refetch.'],
          [21, 'لازم ترمي error لو `!res.ok` — `fetch` مش بيرمي على 4xx/5xx.', 'You must throw on `!res.ok` — `fetch` does not throw on 4xx/5xx.'],
          [26, 'الـ key زي الـ dependency array: لو `id` اتغير، query جديدة. ونفس الـ key في أي مكان = نفس الـ cache entry.', 'The key is like a dependency array: change `id` and it is a new query. The same key anywhere = the same cache entry.'],
          [27, 'TanStack Query بيلغي الـ race condition — بيعرض نتيجة الـ key الحالي بس.', 'TanStack Query eliminates the race condition — it shows only the current key\'s result.'],
          [33, '`isPending` = مفيش داتا خالص لسه. `isFetching` = فيه request شغال (حتى في الخلفية).', '`isPending` = no data yet at all. `isFetching` = a request is in flight (even in the background).'],
        ],
      }),
      version(
        "TanStack Query v5: `cacheTime` اتغير اسمه لـ `gcTime`، و `isLoading` بقى `isPending` للحالة \"مفيش داتا\"، و `useQuery` بياخد object واحد بس. `queryOptions` بتدي type safety وإعادة استخدام.",
        "TanStack Query v5: `cacheTime` was renamed `gcTime`, `isLoading` became `isPending` for the \"no data\" state, and `useQuery` accepts a single object only. `queryOptions` gives type safety and reuse.",
      ),
    ]),
    sec('stale-gc', t('`staleTime` مقابل `gcTime`', '`staleTime` vs `gcTime`'), [
      diagram(`
        stateDiagram-v2
          [*] --> Fetching: first mount
          Fetching --> Fresh: success
          Fresh --> Stale: after staleTime
          Stale --> Fetching: mount, window focus, reconnect, invalidate
          Stale --> Inactive: no observers left
          Fresh --> Inactive: no observers left
          Inactive --> [*]: after gcTime, removed
          Inactive --> Stale: observer mounts again, shows cached data and refetches
      `, t('دورة حياة query في الـ cache', 'The lifecycle of a query in the cache')),
      table(
        ['', '`staleTime`', '`gcTime`'],
        [t('معناه', 'Meaning'), t('الداتا تفضل fresh قد إيه', 'How long data stays fresh'), t('الـ cache يفضل قد إيه بعد ما محدش بيستخدمه', 'How long unused cache is kept')],
        ['Default', '0', t('5 دقايق', '5 minutes')],
        [t('لما يخلص', 'When it expires'), t('الداتا stale: تتعرض فورا بس يحصل refetch في الخلفية', 'Data is stale: shown instantly but refetched in the background'), t('الداتا تتمسح من الذاكرة', 'Data is removed from memory')],
      ),
      p(
        "يعني بالـ defaults: كل mount أو رجوع للـ tab بيعمل refetch، بس المستخدم بيشوف الداتا القديمة فورا من الـ cache (stale-while-revalidate) بدل spinner. اختار `staleTime` حسب طبيعة الداتا: قائمة أنواع الأكل؟ ساعة. حالة الطلب؟ 0 مع `refetchInterval`.",
        "So with defaults: every mount or tab focus refetches, but the user instantly sees cached data (stale-while-revalidate) instead of a spinner. Choose `staleTime` by data nature: the list of cuisines? An hour. Order status? 0 with `refetchInterval`.",
      ),
      mistake(
        "تحط `staleTime: Infinity` على كل حاجة عشان \"تقلل الـ requests\" وبعدين تستغرب إن الأسعار مش بتتحدث. وبالعكس: `staleTime: 0` على داتا ثابتة = requests على الفاضي مع كل focus.",
        "Setting `staleTime: Infinity` everywhere to \"reduce requests\" and then wondering why prices never update. Conversely, `staleTime: 0` on static data = pointless requests on every focus.",
      ),
    ]),
    sec('mutations', t('الـ Mutations والـ Invalidation', 'Mutations and invalidation'), [
      code('tsx', `
        function AddReview({ restaurantId }: { restaurantId: string }) {
          const queryClient = useQueryClient();
          const mutation = useMutation({
            mutationFn: (body: { rating: number; comment: string }) =>
              fetch(\`/api/restaurants/\${restaurantId}/reviews\`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
              }).then((r) => { if (!r.ok) throw new Error('Failed'); return r.json(); }),
            onSuccess: () => {
              queryClient.invalidateQueries({ queryKey: ['restaurants', restaurantId] });
            },
          });

          return (
            <form onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              mutation.mutate({ rating: Number(f.get('rating')), comment: String(f.get('comment')) });
            }}>
              <input name="rating" type="number" min={1} max={5} />
              <textarea name="comment" />
              <button disabled={mutation.isPending}>{mutation.isPending ? 'Sending…' : 'Submit'}</button>
              {mutation.isError && <p role="alert">{mutation.error.message}</p>}
            </form>
          );
        }
      `, {
        notes: [
          [11, '`invalidateQueries` بيعلم كل query الـ key بتاعها **يبدأ** بـ `[\'restaurants\', id]` إنها stale ويعمل refetch للي ظاهر.', '`invalidateQueries` marks every query whose key **starts with** `[\'restaurants\', id]` stale and refetches the visible ones.'],
          [24, 'الـ mutation ليها `isPending` و `isError` زي الـ query.', 'Mutations have `isPending` and `isError` just like queries.'],
        ],
      }),
      tip(
        "صمم الـ keys بشكل هرمي: `['restaurants']`، `['restaurants', id]`، `['restaurants', id, 'reviews']`. كده `invalidateQueries({ queryKey: ['restaurants'] })` بيبطل كل حاجة تخص المطاعم مرة واحدة.",
        "Design keys hierarchically: `['restaurants']`, `['restaurants', id]`, `['restaurants', id, 'reviews']`. Then `invalidateQueries({ queryKey: ['restaurants'] })` invalidates everything restaurant-related at once.",
      ),
      code('tsx', `
        const toggleFavorite = useMutation({
          mutationFn: (id: string) => api.toggleFavorite(id),
          onMutate: async (id) => {
            await queryClient.cancelQueries({ queryKey: ['favorites'] });
            const previous = queryClient.getQueryData<string[]>(['favorites']);
            queryClient.setQueryData<string[]>(['favorites'], (old = []) =>
              old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
            );
            return { previous };
          },
          onError: (_err, _id, context) => {
            queryClient.setQueryData(['favorites'], context?.previous);
          },
          onSettled: () => queryClient.invalidateQueries({ queryKey: ['favorites'] }),
        });
      `, {
        title: t('Optimistic update مع rollback', 'An optimistic update with rollback'),
        notes: [
          [4, 'نلغي أي refetch شغال عشان مايكتبش فوق التحديث المتفائل.', 'Cancel in-flight refetches so they do not overwrite the optimistic update.'],
          [6, 'نحدث الـ cache فورا — القلب بيتملى قبل ما السيرفر يرد.', 'Update the cache immediately — the heart fills before the server responds.'],
          [12, 'فشل؟ نرجع اللي كان.', 'Failed? Restore the previous value.'],
          [14, 'في الآخر نزامن مع الحقيقة من السيرفر.', 'Finally, sync with the server\'s truth.'],
        ],
      }),
    ]),
    sec('pagination-prefetch', t('الـ Pagination والـ Prefetching', 'Pagination and prefetching'), [
      code('tsx', `
        import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';

        const restaurantsPage = (page: number, cuisine: string) =>
          queryOptions({
            queryKey: ['restaurants', 'list', { page, cuisine }],
            queryFn: () => getJson<Page<Restaurant>>(\`/api/restaurants?page=\${page}&cuisine=\${cuisine}\`),
            placeholderData: keepPreviousData,
          });

        function RestaurantList({ page, cuisine }: { page: number; cuisine: string }) {
          const queryClient = useQueryClient();
          const { data, isPlaceholderData } = useQuery(restaurantsPage(page, cuisine));

          useEffect(() => {
            if (data?.hasNext) queryClient.prefetchQuery(restaurantsPage(page + 1, cuisine));
          }, [data, page, cuisine, queryClient]);

          return (
            <div style={{ opacity: isPlaceholderData ? 0.5 : 1 }}>
              {data?.items.map((r) => (
                <RestaurantCard key={r.id} r={r}
                  onMouseEnter={() => queryClient.prefetchQuery(restaurantQuery(r.id))} />
              ))}
            </div>
          );
        }
      `, {
        notes: [
          [5, 'الـ object جوه الـ key بيتعمله hash بشكل ثابت — ترتيب الـ properties مش مهم.', 'Objects in the key are hashed deterministically — property order does not matter.'],
          [7, '`keepPreviousData`: لما تروح لصفحة 3 تفضل صفحة 2 ظاهرة لحد ما 3 توصل بدل ما الشاشة تفضى.', '`keepPreviousData`: moving to page 3 keeps page 2 visible until 3 arrives instead of blanking the screen.'],
          [15, 'نجيب الصفحة الجاية في الخلفية — لما يدوس Next تظهر فورا.', 'Fetch the next page in the background — clicking Next shows it instantly.'],
          [22, 'Prefetch على الـ hover: لحد ما يدوس الداتا تكون وصلت.', 'Prefetch on hover: by the time they click, the data has arrived.'],
        ],
      }),
      table(
        ['Hook', t('استخدامه', 'Use')],
        ['`useQuery`', t('قراءة عادية', 'Normal reads')],
        ['`useSuspenseQuery`', t('مع `<Suspense>` — `data` دايما موجودة ([[react-suspense-errors]])', 'With `<Suspense>` — `data` is always defined ([[react-suspense-errors]])')],
        ['`useInfiniteQuery`', t('infinite scroll و \"تحميل المزيد\"', 'Infinite scroll and \"load more\"')],
        ['`useMutation`', t('POST/PUT/DELETE', 'POST/PUT/DELETE')],
        ['`useQueries`', t('عدد queries متغير بالتوازي', 'A dynamic number of parallel queries')],
      ),
      warn(
        "ماتنسخش الداتا من `useQuery` لـ `useState` (`useEffect(() => setX(data), [data])`). كده عملت نسختين من الحقيقة وهتخرج عن التزامن. استخدم `data` مباشرة واحسب منها.",
        "Do not copy `useQuery` data into `useState` (`useEffect(() => setX(data), [data])`). That creates two sources of truth that drift apart. Use `data` directly and derive from it.",
      ),
      best(
        "اعمل `queryOptions` factory لكل resource في ملف `api/`، واستخدمها في الـ components والـ prefetching والـ router loaders ([[react-router]]) والـ invalidation. كده الـ key والـ fn والـ types في مكان واحد.",
        "Create a `queryOptions` factory per resource in an `api/` folder and use it in components, prefetching, router loaders ([[react-router]]) and invalidation. Key, fn and types live in one place.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`staleTime: 60000` و `gcTime` الافتراضي. المستخدم بيرجع للصفحة بعد 30 ثانية. يحصل إيه؟', '`staleTime: 60000` and default `gcTime`. The user returns to the page after 30 seconds. What happens?'),
      options: [t('Spinner و request', 'A spinner and a request'), t('الداتا من الـ cache فورا ومفيش request', 'Cached data instantly, no request'), t('الداتا من الـ cache و refetch في الخلفية', 'Cached data and a background refetch'), t('Error', 'An error')],
      answer: 1,
      explanation: t('الداتا لسه fresh (أقل من 60s).', 'Data is still fresh (under 60s).'),
      difficulty: 'intermediate',
    },
    {
      q: t('الفرق بين `isPending` و `isFetching`؟', 'Difference between `isPending` and `isFetching`?'),
      options: [t('مفيش', 'None'), t('`isPending` = مفيش داتا لسه؛ `isFetching` = فيه request شغال حتى لو فيه داتا', '`isPending` = no data yet; `isFetching` = a request is running even if data exists'), t('العكس', 'The reverse'), t('`isFetching` للـ mutations بس', '`isFetching` is for mutations only')],
      answer: 1,
      explanation: t('بتستخدم `isPending` للـ skeleton و `isFetching` لمؤشر صغير.', 'Use `isPending` for skeletons and `isFetching` for a small indicator.'),
      difficulty: 'beginner',
    },
    {
      q: t('بعد إضافة review، إزاي تخلي صفحة المطعم تتحدث؟', 'After adding a review, how do you refresh the restaurant page?'),
      options: [t('`window.location.reload()`', '`window.location.reload()`'), t('`invalidateQueries` بالـ key المناسب', '`invalidateQueries` with the right key'), t('`setState`', '`setState`'), t('`gcTime: 0`', '`gcTime: 0`')],
      answer: 1,
      explanation: t('بيعلمها stale ويعمل refetch للـ queries الظاهرة.', 'It marks them stale and refetches visible queries.'),
      difficulty: 'beginner',
    },
    {
      q: t('فايدة `placeholderData: keepPreviousData` في الـ pagination؟', 'What does `placeholderData: keepPreviousData` do in pagination?'),
      options: [t('بيعمل cache دايم', 'Caches forever'), t('بيعرض الصفحة القديمة لحد ما الجديدة توصل بدل loading', 'Shows the previous page until the new one arrives instead of loading'), t('بيلغي الـ request', 'Cancels the request'), t('بيعمل prefetch', 'Prefetches')],
      answer: 1,
      explanation: t('UX أنعم من غير flash.', 'A smoother UX with no flash.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صفحة طلباتي مع إلغاء طلب', 'A "My orders" page with order cancellation'),
      difficulty: 'intermediate',
      requirements: [
        t('`ordersQuery(page)` بـ `queryOptions` و `keepPreviousData`', '`ordersQuery(page)` built with `queryOptions` and `keepPreviousData`'),
        t('Polling كل 10 ثواني لو فيه طلب حالته `preparing`', 'Poll every 10 seconds while any order is `preparing`'),
        t('زرار \"إلغاء\" بـ optimistic update (الحالة تبقى `cancelled` فورا) و rollback لو فشل', 'A "Cancel" button with an optimistic update (status becomes `cancelled` instantly) and rollback on failure'),
      ],
      hints: [t('`refetchInterval` ممكن يبقى function بتاخد الـ query وترجع رقم أو `false`.', '`refetchInterval` can be a function receiving the query and returning a number or `false`.')],
      expected: t('الحالة بتتحدث لوحدها أثناء التحضير، والإلغاء بيظهر فورا ويرجع لو السيرفر رفض.', 'Status updates on its own during preparation, and cancellation appears instantly and reverts if the server refuses.'),
      solution: {
        lang: 'tsx',
        code: `import { queryOptions, keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

type Order = { id: string; total: number; status: 'preparing' | 'delivering' | 'delivered' | 'cancelled' };
type Page = { items: Order[]; hasNext: boolean };

const ordersQuery = (page: number) =>
  queryOptions({
    queryKey: ['orders', { page }],
    queryFn: async (): Promise<Page> => {
      const r = await fetch(\`/api/orders?page=\${page}\`);
      if (!r.ok) throw new Error('Failed to load orders');
      return r.json();
    },
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      query.state.data?.items.some((o) => o.status === 'preparing') ? 10_000 : false,
  });

export function MyOrders({ page }: { page: number }) {
  const qc = useQueryClient();
  const { data, isPending } = useQuery(ordersQuery(page));
  const key = ordersQuery(page).queryKey;

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const r = await fetch(\`/api/orders/\${id}/cancel\`, { method: 'POST' });
      if (!r.ok) throw new Error('Cannot cancel');
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData(key);
      qc.setQueryData(key, (old) => old && {
        ...old,
        items: old.items.map((o) => (o.id === id ? { ...o, status: 'cancelled' as const } : o)),
      });
      return { previous };
    },
    onError: (_e, _id, ctx) => qc.setQueryData(key, ctx?.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });

  if (isPending) return <p>Loading…</p>;
  return (
    <ul>
      {data?.items.map((o) => (
        <li key={o.id}>
          #{o.id} — {o.total} EGP — {o.status}
          {o.status === 'preparing' && <button onClick={() => cancel.mutate(o.id)}>Cancel</button>}
        </li>
      ))}
    </ul>
  );
}`,
      },
      explanation: t(
        'الـ `refetchInterval` الديناميك بيعمل polling بس وقت ما فيه طلب بيتحضر، فمفيش requests على الفاضي. الـ `queryOptions` بيدي الـ key typed فـ `setQueryData` عارف شكل الداتا. الـ optimistic update بيحفظ الـ snapshot ويرجعه في `onError`، و `onSettled` بيزامن مع السيرفر.',
        'The dynamic `refetchInterval` polls only while an order is being prepared, so there are no wasted requests. `queryOptions` gives a typed key so `setQueryData` knows the data shape. The optimistic update saves a snapshot and restores it in `onError`, and `onSettled` syncs with the server.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه المشاكل اللي TanStack Query بيحلها مقارنة بـ `useEffect` + `fetch`؟', 'What problems does TanStack Query solve compared to `useEffect` + `fetch`?'),
      a: t(
        'Caching بـ key، dedupe للـ requests المتطابقة، stale-while-revalidate، refetch على focus و reconnect، retries، إلغاء الـ race conditions، pagination و infinite queries، mutations مع invalidation و optimistic updates، prefetching، و DevTools. وبيشيل الـ boilerplate بتاع loading/error states.',
        'Key-based caching, deduping identical requests, stale-while-revalidate, refetch on focus and reconnect, retries, eliminating race conditions, pagination and infinite queries, mutations with invalidation and optimistic updates, prefetching and DevTools. It also removes loading/error boilerplate.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('اشرح `staleTime` و `gcTime`.', 'Explain `staleTime` and `gcTime`.'),
      a: t(
        '`staleTime` (default 0): المدة اللي الداتا تعتبر فيها fresh؛ طول ما هي fresh مفيش refetch تلقائي. بعدها تبقى stale: بتتعرض من الـ cache بس بيحصل refetch في الخلفية مع triggers زي mount و focus. `gcTime` (default 5 دقايق): بعد ما آخر observer يتشال، الـ cache entry بيفضل قد كده قبل ما يتمسح. يعني staleTime عن الـ freshness و gcTime عن الذاكرة.',
        '`staleTime` (default 0): how long data counts as fresh; while fresh there is no automatic refetch. After it, data is stale: served from cache but refetched in the background on triggers like mount and focus. `gcTime` (default 5 minutes): after the last observer unmounts, the cache entry stays this long before removal. staleTime is about freshness; gcTime is about memory.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تعمل optimistic update صح؟', 'How do you implement an optimistic update correctly?'),
      a: t(
        'في `onMutate`: `cancelQueries` للـ key عشان refetch قديم مايكتبش فوقه، تاخد snapshot بـ `getQueryData`، تحدث بـ `setQueryData`، وترجع الـ snapshot كـ context. في `onError` ترجع الـ snapshot. في `onSettled` تعمل `invalidateQueries` عشان تتزامن مع السيرفر. بديل أبسط في v5: تعرض `mutation.variables` في الـ UI وهي `isPending`.',
        'In `onMutate`: `cancelQueries` for the key so an old refetch does not overwrite it, snapshot with `getQueryData`, update with `setQueryData`, and return the snapshot as context. In `onError` restore the snapshot. In `onSettled` call `invalidateQueries` to sync with the server. A simpler v5 alternative: render `mutation.variables` in the UI while `isPending`.',
      ),
      level: 'advanced',
      kind: 'coding',
    },
  ],
  related: ['react-state-management', 'react-router', 'react-suspense-errors', 'react-effects-refs', 'api-design'],
  realWorld: [
    t('تطبيقات التوصيل بتعمل polling لحالة الطلب بـ `refetchInterval` بيقف لما الطلب يتسلم.', 'Delivery apps poll order status with a `refetchInterval` that stops once delivered.'),
    t('المتاجر بتعمل prefetch لصفحة المنتج على الـ hover عشان التنقل يبان لحظي.', 'Stores prefetch product pages on hover so navigation feels instant.'),
    t('أزرار الـ like والـ favorite في السوشيال ميديا بتستخدم optimistic updates.', 'Like and favorite buttons in social apps use optimistic updates.'),
  ],
};

export default lesson;
