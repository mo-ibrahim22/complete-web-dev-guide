import { t, p, ul, code, diagram, table, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'projects-dashboard',
    title: t('مشروع 2: Dashboard تفاعلي', 'Project 2: Interactive Dashboard'),
    summary: t(
      'Dashboard بـ TypeScript و Angular أو React بيجيب بيانات من API، يعرض charts وجداول بفلترة، ويدير الـ state صح.',
      'A TypeScript dashboard in Angular or React that fetches API data, renders charts and filterable tables, and manages state properly.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: t('مشاريع Frontend', 'Frontend Projects'),
    prerequisites: ['projects-portfolio', 'typescript'],
    objectives: [
      t('تصمم typed API layer بيفصل الـ HTTP عن الـ UI', 'Design a typed API layer that separates HTTP from the UI'),
      t('تتعامل مع loading و error و empty states بشكل منظم', 'Handle loading, error and empty states systematically'),
      t('تخلّي الفلاتر جزء من الـ URL عشان تتشارك وتتحفظ', 'Keep filters in the URL so they are shareable and survive reload'),
      t('تقارن تنفيذ نفس الـ feature في Angular (signals + RxJS) و React (TanStack Query)', 'Compare the same feature in Angular (signals + RxJS) and React (TanStack Query)'),
    ],
    sections: [
      sec('requirements', t('المتطلبات', 'Requirements'), [
        p(
          'تخيل إنك شغال في شركة توصيل أكل والـ operations team عايزة شاشة تشوف فيها الطلبات النهارده: عدد الطلبات، الإيراد، متوسط وقت التوصيل، chart بالساعة، وجدول بالطلبات تقدر تفلتره وترتبه.',
          'Imagine you work at a food-delivery company and the operations team needs a screen showing today\'s orders: order count, revenue, average delivery time, an hourly chart, and a sortable, filterable orders table.',
        ),
        ul(
          ['KPI cards: إجمالي الطلبات، الإيراد، متوسط وقت التوصيل، نسبة الإلغاء', 'KPI cards: total orders, revenue, average delivery time, cancellation rate'],
          ['Chart للطلبات بالساعة، و chart للإيراد حسب الفرع', 'Orders-per-hour chart and revenue-by-branch chart'],
          ['جدول بـ pagination و sorting و فلترة (الحالة، الفرع، الفترة الزمنية)', 'Table with pagination, sorting and filters (status, branch, date range)'],
          ['الفلاتر محفوظة في الـ URL query string', 'Filters persisted in the URL query string'],
          ['Auto-refresh كل 30 ثانية لما التاب ظاهرة بس', 'Auto-refresh every 30 seconds only while the tab is visible'],
        ),
        table(
          [t('غير وظيفي', 'Non-functional'), t('الهدف', 'Target')],
          [t('Type safety', 'Type safety'), t('`strict: true` ومفيش `any`', '`strict: true` and no `any`')],
          [t('الأداء', 'Performance'), t('الجدول يتحمل 10k صف (server-side pagination)', 'Table handles 10k rows (server-side pagination)')],
          [t('المرونة', 'Resilience'), t('أي widget يفشل ما يوقعش الصفحة كلها', 'A failing widget never breaks the whole page')],
          [t('الاختبار', 'Testing'), t('unit للـ services و component tests للـ widgets', 'Unit tests for services, component tests for widgets')],
        ),
      ]),
      sec('architecture', t('الـ Architecture', 'Architecture'), [
        p(
          'هنقسم الكود لـ 3 طبقات: **API layer** (HTTP + types)، **state/data layer** (caching والـ derived data)، و**UI components** (عرض بس). القاعدة: الـ component ما يعرفش يعني إيه URL ولا HTTP.',
          'We split the code into three layers: the **API layer** (HTTP + types), the **state/data layer** (caching and derived data), and **UI components** (presentation only). Rule: a component never knows about URLs or HTTP.',
        ),
        diagram(`
          flowchart TB
            URL["URL query params"] --> F["Filters state"]
            F --> Q["Data layer - query cache"]
            Q --> API["API client - typed"]
            API --> BE["REST API /api/orders, /api/stats"]
            Q --> K["KPI cards"]
            Q --> C["Charts"]
            Q --> T["Orders table"]
            T -- "sort / page" --> URL
        `),
        code('text', `
          src/
          ├── app/ (or main.tsx)
          ├── core/
          │   ├── api/http-client.ts        # base URL, auth header, error mapping
          │   └── models/order.ts           # shared types
          ├── features/dashboard/
          │   ├── data/orders.api.ts        # getOrders(filters), getStats(filters)
          │   ├── data/dashboard.store.ts   # (Angular) or useDashboardQueries.ts (React)
          │   ├── ui/kpi-card/
          │   ├── ui/orders-chart/
          │   ├── ui/orders-table/
          │   └── dashboard.page.ts(x)
          └── shared/ui/ (Spinner, ErrorState, EmptyState)
        `, {
          notes: [[6, 'Feature-based folders: كل اللي يخص الـ dashboard في مكان واحد.', 'Feature-based folders: everything for the dashboard lives together.']],
        }),
      ]),
      sec('types-api', t('الـ Types والـ API layer', 'Types and the API layer'), [
        code('typescript', `
          // core/models/order.ts
          export type OrderStatus = 'pending' | 'preparing' | 'delivering' | 'delivered' | 'cancelled';

          export interface Order {
            id: string;
            branch: string;
            status: OrderStatus;
            total: number;        // in piasters/cents to avoid float errors
            createdAt: string;    // ISO 8601
            deliveredAt?: string;
          }

          export interface OrderFilters {
            status?: OrderStatus;
            branch?: string;
            from: string;
            to: string;
            page: number;
            pageSize: number;
            sort: \`\${keyof Order}:\${'asc' | 'desc'}\`;
          }

          export interface Paginated<T> { data: T[]; total: number; page: number; pageSize: number; }
        `, {
          notes: [
            [9, 'الفلوس integer بالقروش، ما تستخدمش float للفلوس.', 'Money as integer minor units; never use floats for money.'],
            [22, 'Template literal type بيضمن إن الـ sort يبقى field حقيقي + اتجاه.', 'A template literal type guarantees sort is a real field plus a direction.'],
          ],
        }),
        code('typescript', `
          // features/dashboard/data/orders.api.ts (framework-agnostic)
          import type { Order, OrderFilters, Paginated } from '../../../core/models/order';

          export class ApiError extends Error {
            constructor(public status: number, message: string) { super(message); }
          }

          function toQuery(f: Partial<OrderFilters>): string {
            const params = new URLSearchParams();
            for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== '') params.set(k, String(v));
            return params.toString();
          }

          export async function getOrders(f: OrderFilters, signal?: AbortSignal): Promise<Paginated<Order>> {
            const res = await fetch(\`/api/orders?\${toQuery(f)}\`, { signal, credentials: 'include' });
            if (!res.ok) throw new ApiError(res.status, await res.text());
            return res.json();
          }
        `, {
          notes: [
            [14, 'الـ `AbortSignal` بيلغي الـ request القديم لو الفلتر اتغير بسرعة (منع race conditions).', '`AbortSignal` cancels stale requests when filters change quickly (prevents race conditions).'],
          ],
        }),
      ]),
      sec('react', t('التنفيذ في React', 'React implementation'), [
        p(
          'في React هنستخدم **TanStack Query** للـ server state بدل `useEffect` + `useState`. هو بيعمل caching و dedupe و retries و refetch on focus، وده كله كنا هنكتبه بإيدينا ونغلط فيه.',
          'In React we use **TanStack Query** for server state instead of `useEffect` + `useState`. It handles caching, dedupe, retries and refetch on focus, all of which we would otherwise write by hand and get wrong.',
        ),
        code('tsx', `
          // useOrderFilters.ts — URL is the source of truth
          import { useSearchParams } from 'react-router-dom';
          export function useOrderFilters(): [OrderFilters, (p: Partial<OrderFilters>) => void] {
            const [params, setParams] = useSearchParams();
            const filters: OrderFilters = {
              status: (params.get('status') as OrderStatus) || undefined,
              branch: params.get('branch') || undefined,
              from: params.get('from') ?? today(),
              to: params.get('to') ?? today(),
              page: Number(params.get('page') ?? 1),
              pageSize: 20,
              sort: (params.get('sort') as OrderFilters['sort']) ?? 'createdAt:desc',
            };
            const update = (patch: Partial<OrderFilters>) =>
              setParams((prev) => {
                const next = new URLSearchParams(prev);
                Object.entries({ page: 1, ...patch }).forEach(([k, v]) => (v ? next.set(k, String(v)) : next.delete(k)));
                return next;
              });
            return [filters, update];
          }

          // OrdersTable.tsx
          export function OrdersTable() {
            const [filters, setFilters] = useOrderFilters();
            const { data, isPending, isError, refetch, isPlaceholderData } = useQuery({
              queryKey: ['orders', filters],
              queryFn: ({ signal }) => getOrders(filters, signal),
              placeholderData: keepPreviousData,
              refetchInterval: 30_000,
              refetchIntervalInBackground: false,
            });
            if (isPending) return <TableSkeleton />;
            if (isError) return <ErrorState onRetry={refetch} />;
            if (!data.data.length) return <EmptyState />;
            return <Table rows={data.data} dimmed={isPlaceholderData} onSort={(sort) => setFilters({ sort })} />;
          }
        `, {
          notes: [
            [17, 'أي تغيير في الفلتر بيرجع الـ page لـ 1، وإلا ممكن تبقى في page 7 من نتيجة فيها صفحتين.', 'Any filter change resets page to 1, otherwise you could land on page 7 of a 2-page result.'],
            [27, 'الـ `queryKey` فيه الفلاتر، فكل combination ليها cache خاص.', 'The `queryKey` includes filters, so each combination has its own cache entry.'],
            [29, 'بيفضل يعرض الداتا القديمة لحد ما الجديدة توصل بدل ما الجدول يختفي.', 'Keeps showing previous data until new data arrives instead of blanking the table.'],
            [31, 'مفيش polling والتاب مخفية: توفير requests على السيرفر.', 'No polling while the tab is hidden, saving server requests.'],
          ],
        }),
      ]),
      sec('angular', t('التنفيذ في Angular', 'Angular implementation'), [
        p(
          'في Angular الحديث هنستخدم **signals** للـ state و `rxResource`/`httpResource` أو RxJS مع `switchMap` للـ requests. الـ `switchMap` بيلغي الـ request القديم تلقائيًا لما فلتر جديد ييجي.',
          'In modern Angular we use **signals** for state and `httpResource`/`rxResource` or RxJS with `switchMap` for requests. `switchMap` automatically cancels the previous request when a new filter arrives.',
        ),
        code('typescript', `
          @Injectable()
          export class DashboardStore {
            private http = inject(HttpClient);
            private route = inject(ActivatedRoute);
            private router = inject(Router);

            readonly filters = toSignal(
              this.route.queryParamMap.pipe(map(parseFilters)),
              { requireSync: true },
            );

            private readonly result = toSignal(
              toObservable(this.filters).pipe(
                switchMap((f) =>
                  timer(0, 30_000).pipe(
                    switchMap(() => this.http.get<Paginated<Order>>('/api/orders', { params: toParams(f) })),
                    map((data) => ({ state: 'ok' as const, data })),
                    startWith({ state: 'loading' as const }),
                    catchError(() => of({ state: 'error' as const })),
                  ),
                ),
              ),
              { initialValue: { state: 'loading' as const } },
            );

            readonly state = computed(() => this.result());
            readonly kpis = computed(() => {
              const r = this.result();
              return r.state === 'ok' ? computeKpis(r.data.data) : null;
            });

            setFilters(patch: Partial<OrderFilters>) {
              this.router.navigate([], { queryParams: { page: 1, ...patch }, queryParamsHandling: 'merge' });
            }
          }
        `, {
          notes: [
            ['7-10', 'الـ URL هو مصدر الحقيقة، والـ signal بيتحدث منه.', 'The URL is the source of truth; the signal derives from it.'],
            [14, 'لما الفلتر يتغير، الـ `switchMap` الخارجي بيلغي الـ polling القديم كله.', 'When filters change, the outer `switchMap` cancels the old polling entirely.'],
            [20, 'الـ `catchError` جوه الـ inner stream عشان الـ error ما يقفلش الـ stream الرئيسي.', '`catchError` is inside the inner stream so an error does not kill the outer stream.'],
            [26, 'الـ KPIs derived state: مش بنخزنها، بنحسبها.', 'KPIs are derived state: computed, not stored.'],
          ],
        }),
        table(
          [t('الموضوع', 'Concern'), 'React', 'Angular'],
          ['Server state', 'TanStack Query', 'HttpClient + RxJS / httpResource'],
          [t('إلغاء request قديم', 'Cancel stale request'), t('`signal` من queryFn', '`signal` from queryFn'), 'switchMap'],
          ['Derived state', 'useMemo / render', 'computed()'],
          ['URL state', 'useSearchParams', 'ActivatedRoute + Router'],
          ['Polling', 'refetchInterval', 'timer + switchMap'],
        ),
      ]),
      sec('charts-ux', t('الـ Charts والـ UX states', 'Charts and UX states'), [
        p(
          'الـ chart library (Chart.js أو ECharts أو Recharts) بتتلف في component صغير بياخد data جاهزة. ما تخليش الـ chart component يعمل fetch، عشان تقدر تختبره وتعيد استخدامه.',
          'Wrap the chart library (Chart.js, ECharts or Recharts) in a small component that receives ready data. Never let the chart component fetch, so it stays testable and reusable.',
        ),
        code('typescript', `
          // pure function → trivial to unit test
          export function groupByHour(orders: Order[]): { hour: number; count: number }[] {
            const buckets = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
            for (const o of orders) buckets[new Date(o.createdAt).getHours()].count++;
            return buckets;
          }
        `),
        ul(
          ['**Loading**: skeleton بنفس شكل المحتوى، مش spinner في نص الصفحة', '**Loading**: a skeleton shaped like the content, not a centered spinner'],
          ['**Error**: رسالة واضحة + زرار Retry، والـ widgets التانية تفضل شغالة', '**Error**: a clear message + Retry, while other widgets keep working'],
          ['**Empty**: "مفيش طلبات في الفترة دي" + زرار يمسح الفلاتر', '**Empty**: "No orders in this range" + a clear-filters button'],
          ['**Stale**: مؤشر "Updated 20s ago"', '**Stale**: an "Updated 20s ago" indicator'],
        ),
        mistake(
          'غلطة كبيرة: تحسب الـ KPIs على الـ frontend من الـ page الحالية بس. لو عندك 10k طلب والجدول بيعرض 20، الـ KPI هيبقى غلط. الـ aggregates لازم تيجي من endpoint زي `/api/stats` بيحسبها في الـ DB.',
          'A big mistake: computing KPIs on the frontend from the current page only. With 10k orders and 20 rows per page the KPI is wrong. Aggregates must come from an endpoint like `/api/stats` that computes them in the database.',
        ),
      ]),
      sec('testing-deploy', t('الاختبار والـ Deployment والقرارات', 'Testing, deployment and decisions'), [
        code('typescript', `
          // groupByHour.spec.ts (Vitest / Jest)
          it('buckets orders by local hour', () => {
            const orders = [mk('2025-01-01T09:15:00'), mk('2025-01-01T09:50:00'), mk('2025-01-01T14:00:00')];
            const result = groupByHour(orders);
            expect(result[9].count).toBe(2);
            expect(result[14].count).toBe(1);
            expect(result).toHaveLength(24);
          });
        `),
        p(
          'للـ component tests استخدم Testing Library مع **MSW** (Mock Service Worker) عشان تعمل mock للـ API على مستوى الـ network، فالكود بتاعك يتختبر زي ما هو في الحقيقة.',
          'For component tests use Testing Library with **MSW** (Mock Service Worker) to mock the API at the network level, so your code is tested exactly as it runs in production.',
        ),
        p(
          'الـ build الناتج static، فينفع يتحط على أي CDN. خلي الـ API base URL environment variable، وفعّل SPA fallback (كل الـ routes ترجع `index.html`).',
          'The build output is static and can go on any CDN. Make the API base URL an environment variable and enable SPA fallback (every route serves `index.html`).',
        ),
        table(
          [t('القرار', 'Decision'), t('ليه', 'Why')],
          [t('الفلاتر في الـ URL', 'Filters in the URL'), t('تتشارك بلينك، وتعيش بعد reload، وزرار Back شغال', 'Shareable links, survive reload, Back button works')],
          [t('Server-side pagination', 'Server-side pagination'), t('ما ننزلش 10k صف للمتصفح', 'Never ship 10k rows to the browser')],
          [t('Aggregates من الـ backend', 'Aggregates from backend'), t('دقيقة ومش مربوطة بالـ page', 'Accurate and independent of the page')],
          [t('Pure functions للتحويلات', 'Pure transform functions'), t('سهلة في الاختبار', 'Easy to test')],
        ),
        best(
          'اعزل الـ server state (بيانات جاية من API) عن الـ UI state (مودال مفتوح، tab مختار). خلط الاتنين في store واحد هو أكبر سبب لتعقيد الـ state management.',
          'Separate server state (API data) from UI state (open modal, selected tab). Mixing them in one store is the biggest source of state-management complexity.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنحط الفلاتر في الـ URL؟', 'Why keep filters in the URL?'),
        options: [t('عشان الـ SEO', 'For SEO'), t('عشان تتشارك وتعيش بعد reload وزرار Back يشتغل', 'They are shareable, survive reload and support Back'), t('عشان أسرع', 'It is faster'), t('مفيش سبب', 'No reason')],
        answer: 1,
        explanation: t('الـ URL state هو أبسط persistence وبيدي deep-linking ببلاش.', 'URL state is the simplest persistence and gives deep linking for free.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه المشكلة اللي `switchMap` أو `AbortSignal` بيحلوها؟', 'What problem do `switchMap` / `AbortSignal` solve here?'),
        options: [t('الـ memory leaks في الـ CSS', 'CSS memory leaks'), t('الـ race condition لما response قديم يوصل بعد الجديد', 'Race conditions where an old response arrives after a new one'), t('الـ CORS', 'CORS'), t('الـ caching', 'Caching')],
        answer: 1,
        explanation: t('بيلغوا الـ request القديم فما يكتبش فوق نتيجة الفلتر الجديد.', 'They cancel the stale request so it cannot overwrite the newer result.'),
        difficulty: 'intermediate',
      },
      {
        q: t('فين المفروض تتحسب الـ KPIs زي إجمالي الإيراد؟', 'Where should KPIs like total revenue be computed?'),
        options: [t('في الـ component من الـ page الحالية', 'In the component from the current page'), t('في الـ backend/DB على كل البيانات المفلترة', 'In the backend/DB over all filtered data'), t('في localStorage', 'In localStorage'), t('في الـ CSS', 'In CSS')],
        answer: 1,
        explanation: t('الـ frontend شايف page واحدة بس، فالـ aggregate لازم على كل الداتا.', 'The frontend only sees one page; aggregates need the full dataset.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('ضيف export لـ CSV', 'Add CSV export'),
        difficulty: 'intermediate',
        requirements: [
          t('زرار Export يصدر الطلبات المفلترة (مش الـ page بس)', 'An Export button that exports all filtered orders, not just the page'),
          t('اعمل escape للـ commas والـ quotes', 'Escape commas and quotes'),
          t('اعمل download من غير مكتبة', 'Trigger the download without a library'),
        ],
        hints: [t('استخدم `Blob` و `URL.createObjectURL`', 'Use `Blob` and `URL.createObjectURL`')],
        solution: {
          lang: 'typescript',
          code: `function toCsv(rows: Order[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const head = ['id', 'branch', 'status', 'total', 'createdAt'] as const;
  return [head.join(','), ...rows.map((r) => head.map((k) => esc(r[k])).join(','))].join('\\n');
}
async function exportCsv(filters: OrderFilters) {
  const all = await getOrders({ ...filters, page: 1, pageSize: 10_000 });
  const blob = new Blob([toCsv(all.data)], { type: 'text/csv' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'orders.csv' });
  a.click();
  URL.revokeObjectURL(a.href);
}`,
        },
        explanation: t('الـ CSV بيحتاج quoting لأي قيمة فيها comma أو quote أو سطر جديد. للبيانات الكبيرة جدًا الأفضل الـ backend يولّد الملف ويعمله stream.', 'CSV needs quoting for values containing commas, quotes or newlines. For very large data, let the backend generate and stream the file.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين server state و client state؟', 'What is the difference between server state and client state?'),
        a: t('الـ server state ملك السيرفر، ممكن يبقى قديم، ومحتاج caching و refetching و invalidation. الـ client state ملك الـ UI بس (مودال، tab). أدوات زي TanStack Query بتدير الأول، و signals/useState للتاني.', 'Server state is owned by the server, can go stale, and needs caching, refetching and invalidation. Client state belongs only to the UI (modal, tab). Tools like TanStack Query manage the former; signals/useState handle the latter.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إمتى تحتاج Redux أو NgRx؟', 'When would you need Redux or NgRx?')],
      },
      {
        q: t('الـ dashboard بقى بطيء لما الجدول وصل 5000 صف. هتعمل إيه؟', 'The dashboard got slow once the table hit 5000 rows. What do you do?'),
        a: t('أول حاجة أقيس بالـ Performance profiler. الحل الأساسي server-side pagination. لو لازم أعرض كتير على الشاشة، virtual scrolling (CDK virtual scroll أو TanStack Virtual). وكمان أتأكد إن الصفوف memoized وإن الـ sorting مش بيحصل في كل render.', 'First measure with the Performance profiler. The main fix is server-side pagination. If many rows must be visible, use virtual scrolling (CDK virtual scroll or TanStack Virtual). Also ensure rows are memoized and sorting does not run on every render.'),
        level: 'mid',
        kind: 'scenario',
        mistakes: [t('تقفز على حل من غير قياس', 'Jumping to a fix without measuring')],
      },
    ],
    related: ['projects-portfolio', 'projects-task-manager', 'angular', 'react', 'typescript', 'fe-arch'],
    realWorld: [
      t('أي admin panel أو internal tool في أي شركة هو نسخة من المشروع ده.', 'Every admin panel or internal tool is a variant of this project.'),
      t('الـ analytics products (Stripe Dashboard، Google Analytics) بيستخدموا نفس الأنماط: URL filters و server aggregates و caching.', 'Analytics products (Stripe Dashboard, Google Analytics) use the same patterns: URL filters, server aggregates and caching.'),
    ],
  },
];
export default lessons;
