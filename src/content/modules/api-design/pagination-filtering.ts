import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-pagination-filtering',
  title: t('الـ Pagination والـ Filtering والـ Sorting', 'Pagination, Filtering and Sorting'),
  summary: t(
    'إزاي ترجع collections كبيرة بأمان: offset مقابل cursor (keyset) pagination، تصميم الـ filters والـ sort في الـ query string، وتطبيق ده في Express و Laravel مع الـ indexes الصح.',
    'How to return large collections safely: offset vs cursor (keyset) pagination, designing filters and sorting in the query string, and implementing it in Express and Laravel with the right indexes.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('تصميم الـ API', 'API Design'),
  prerequisites: ['api-design-rest-fundamentals'],
  objectives: [
    t('تفهم ليه لازم كل collection endpoint يكون paginated بحد أقصى', 'Understand why every collection endpoint must be paginated with a hard cap'),
    t('تقارن offset و cursor pagination من ناحية الأداء والثبات والـ UX', 'Compare offset and cursor pagination for performance, stability and UX'),
    t('تبني cursor مشفر (opaque) بيعتمد على sort key فريد', 'Build an opaque cursor based on a unique sort key'),
    t('تصمم filters و sort آمنة بـ allow-list وتربطها بـ indexes', 'Design safe filters and sorting with an allow-list and back them with indexes'),
  ],
  sections: [
    sec('why', t('ليه Pagination أصلاً؟', 'Why paginate at all?'), [
      p(
        "تخيل `GET /orders` بيرجع كل الطلبات. في الأول عندك 50 طلب ومحدش واخد باله. بعد سنة بقوا 2 مليون: الـ query بتاخد 8 ثواني، الـ JSON حجمه 600MB، الـ Node process بتاخد OOM، والموبايل بيقع. عشان كده **كل** endpoint بيرجع list لازم يكون paginated من أول يوم، وبحد أقصى (`limit <= 100`) حتى لو العميل طلب أكتر.",
        "Imagine `GET /orders` returning every order. At first you have 50 and nobody notices. A year later there are 2 million: the query takes 8 seconds, the JSON is 600MB, the Node process runs out of memory, and the mobile app crashes. That is why **every** list endpoint must be paginated from day one, with a hard cap (`limit <= 100`) even if the client asks for more.",
      ),
      ul(
        ["**الأداء**: الداتابيز بتقرا عدد صفوف محدود والـ response صغير.", "**Performance**: the database reads a bounded number of rows and the response is small."],
        ["**الحماية**: request واحد مايقدرش يوقع السيرفر (DoS بالغلط أو بالقصد).", "**Protection**: a single request cannot take the server down (accidental or deliberate DoS)."],
        ["**الـ UX**: الـ UI بيعرض أول صفحة بسرعة وبعدين infinite scroll أو أرقام صفحات.", "**UX**: the UI renders the first page quickly, then infinite scroll or page numbers."],
      ),
      table(
        [t('الأسلوب', 'Style'), t('شكل الـ request', 'Request shape'), t('أشهر استخدام', 'Typical use')],
        ['Offset / page', '`?page=3&per_page=20` / `?offset=40&limit=20`', t('admin tables بأرقام صفحات', 'Admin tables with page numbers')],
        ['Cursor / keyset', '`?limit=20&cursor=eyJpZCI6...`', t('feeds، infinite scroll، APIs عامة (Stripe, GitHub, Slack)', 'Feeds, infinite scroll, public APIs (Stripe, GitHub, Slack)')],
      ),
    ]),
    sec('offset', t('الـ Offset Pagination ومشاكلها', 'Offset pagination and its problems'), [
      p(
        "الـ offset أبسط حاجة: `LIMIT 20 OFFSET 40` يعني \"فوّت أول 40 وهات 20\". سهل تفهمه، بيدعم القفز لأي صفحة، وتقدر تعرض \"صفحة 3 من 120\". بس عنده مشكلتين كبار:",
        "Offset is the simplest approach: `LIMIT 20 OFFSET 40` means \"skip the first 40 and return 20\". It is easy to understand, supports jumping to any page, and lets you show \"page 3 of 120\". But it has two big problems:",
      ),
      code('sql', `
        -- Page 5000 of a 2M-row table
        SELECT id, total, created_at
        FROM orders
        ORDER BY created_at DESC, id DESC
        LIMIT 20 OFFSET 99980;

        -- Total for "page X of Y" (another full scan on big tables)
        SELECT COUNT(*) FROM orders WHERE status = 'paid';
      `, {
        notes: [
          ['5', 'الداتابيز لازم تقرا وترمي 99,980 صف قبل ما ترجع 20. كل ما الصفحة تبعد كل ما الـ query تبطأ — O(offset).', 'The database must read and discard 99,980 rows before returning 20. The deeper the page, the slower the query — O(offset).'],
          ['8', 'الـ `COUNT(*)` على جدول كبير في Postgres مش رخيص (MVCC بيمنع عد سريع). كتير من الـ APIs بتشيل الـ total أو تخليه تقريبي.', '`COUNT(*)` on a large Postgres table is not cheap (MVCC prevents a fast count). Many APIs drop the total or make it approximate.'],
        ],
      }),
      diagram(t(`
        sequenceDiagram
          participant U as "المستخدم"
          participant API
          U->>API: "GET ?page=1 → A..T"
          Note over API: "اتضاف 3 طلبات جديدة فوق"
          U->>API: "GET ?page=2 → R,S,T تاني!"
          Note over U: "تكرار — ولو اتمسح صفوف هيضيع منك عناصر"
      `, `
        sequenceDiagram
          participant U as "User"
          participant API
          U->>API: "GET ?page=1 returns A..T"
          Note over API: "3 new orders inserted at the top"
          U->>API: "GET ?page=2 returns R,S,T again!"
          Note over U: "Duplicates - and deletes make you skip items"
      `), t('مشكلة الـ page drift: الداتا بتتحرك بين الصفحات.', 'The page-drift problem: data shifts between pages.')),
      p(
        "المشكلة التانية اسمها **page drift**: لو اتضاف صف جديد في الأول وانت بين صفحة 1 و 2، كل حاجة بتتزق خطوة، فبتشوف آخر عنصر في صفحة 1 تاني في أول صفحة 2. ولو صف اتمسح، عنصر بيقع منك ومش هتشوفه خالص. في feed أو infinite scroll ده bug واضح للمستخدم.",
        "The second problem is **page drift**: if a row is inserted at the top while you are between page 1 and 2, everything shifts by one, so you see the last item of page 1 again at the start of page 2. If a row is deleted, an item slips through and you never see it. In a feed or infinite scroll, this is a visible bug.",
      ),
      tip(
        "الـ offset لسه مناسب جداً لـ admin dashboards صغيرة/متوسطة (لحد عشرات الآلاف) لما المستخدم محتاج يقفز لصفحة معينة. متستخدمهوش في feeds أو exports أو جداول بالملايين.",
        "Offset is still perfectly fine for small/medium admin dashboards (up to tens of thousands of rows) where users need to jump to a page. Do not use it for feeds, exports or tables with millions of rows.",
      ),
    ]),
    sec('cursor', t('الـ Cursor (Keyset) Pagination', 'Cursor (keyset) pagination'), [
      p(
        "الفكرة: بدل \"فوّت N صف\"، قول \"هات الصفوف اللي **بعد** آخر واحد شفته\". لو مرتب بـ `created_at DESC, id DESC`، آخر عنصر في الصفحة هو الـ cursor، والصفحة الجاية `WHERE (created_at, id) < (:lastCreatedAt, :lastId)`. الداتابيز بتعمل seek في الـ index مباشرة للمكان ده — نفس السرعة سواء في الصفحة 1 أو 50,000.",
        "The idea: instead of \"skip N rows\", say \"give me rows **after** the last one I saw\". If sorted by `created_at DESC, id DESC`, the last item of the page is the cursor, and the next page is `WHERE (created_at, id) < (:lastCreatedAt, :lastId)`. The database seeks directly to that spot in the index — the same speed on page 1 or page 50,000.",
      ),
      code('sql', `
        CREATE INDEX idx_orders_created_id ON orders (created_at DESC, id DESC);

        -- First page
        SELECT id, total, created_at FROM orders
        ORDER BY created_at DESC, id DESC
        LIMIT 21;

        -- Next page: row-value comparison (Postgres, MySQL 8)
        SELECT id, total, created_at FROM orders
        WHERE (created_at, id) < ('2026-11-20 10:15:00', 'ord_7781')
        ORDER BY created_at DESC, id DESC
        LIMIT 21;
      `, {
        notes: [
          ['1', 'الـ index لازم يطابق الـ ORDER BY بالظبط عشان الـ seek يشتغل.', 'The index must match the ORDER BY exactly for the seek to work.'],
          ['6', 'بنطلب `limit + 1` (21): لو رجع 21 يبقى فيه صفحة جاية، ونرمي الزيادة. كده مش محتاجين COUNT.', 'We fetch `limit + 1` (21): if 21 come back there is a next page, and we drop the extra. No COUNT needed.'],
          ['10', '`id` موجود كـ tie-breaker: لو طلبين ليهم نفس `created_at` من غيره هتكرر أو هتفوّت صفوف.', '`id` is the tie-breaker: without it, two orders with the same `created_at` would be duplicated or skipped.'],
        ],
      }),
      warn(
        "الـ sort key لازم يكون **فريد ومش بيتغير**. لو بترتب بـ `price` لوحده، فيه منتجات كتير بنفس السعر وهتتكرر/تضيع. دايماً ضيف الـ primary key كآخر عمود في الـ sort.",
        "The sort key must be **unique and immutable**. Sorting by `price` alone breaks because many products share a price and will be duplicated or skipped. Always append the primary key as the last sort column.",
      ),
      h('الـ cursor لازم يكون opaque', 'The cursor must be opaque'),
      p(
        "متبعتش `?after_id=7781&after_date=...` كـ params مكشوفة. اعمل encode للقيم في string واحد (base64url لـ JSON) عشان: (1) العميل مايبنيش منطق عليه، (2) تقدر تغير الـ sort key بعدين من غير ما تكسر حد، (3) تقدر توقّعه بـ HMAC لو مش عايز حد يعدل فيه.",
        "Do not expose `?after_id=7781&after_date=...` as raw params. Encode the values in a single string (base64url of JSON) so that: (1) clients do not build logic on it, (2) you can change the sort key later without breaking anyone, (3) you can sign it with an HMAC if you do not want it tampered with.",
      ),
      code('typescript', `
        type Cursor = { c: string; id: string }; // created_at ISO, id

        export const encodeCursor = (row: { createdAt: Date; id: string }) =>
          Buffer.from(JSON.stringify({ c: row.createdAt.toISOString(), id: row.id })).toString('base64url');

        export function decodeCursor(raw?: string): Cursor | null {
          if (!raw) return null;
          try {
            const v = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
            if (typeof v.c !== 'string' || typeof v.id !== 'string') throw new Error();
            return v;
          } catch {
            throw new ProblemError(400, '/problems/invalid-cursor', 'Invalid cursor');
          }
        }
      `, {
        notes: [
          ['4', '`base64url` آمن في الـ URL من غير encoding إضافي (مفيش `+` ولا `/`).', '`base64url` is URL-safe without extra encoding (no `+` or `/`).'],
          ['13', 'cursor متلعب فيه = 400 بـ Problem Details، مش 500.', 'A tampered cursor is a 400 with Problem Details, not a 500.'],
        ],
      }),
    ]),
    sec('response-shape', t('شكل الـ Response والـ Links', 'Response shape and links'), [
      p(
        "خلي شكل الـ list response ثابت في الـ API كلها. أشهر شكلين: envelope فيه `data` و `meta`/`links`، أو body هو الـ array والـ pagination في الـ `Link` header (زي GitHub). الـ envelope أسهل للـ frontend.",
        "Keep the list response shape consistent across the whole API. The two common shapes: an envelope with `data` and `meta`/`links`, or the body is the array and pagination lives in the `Link` header (like GitHub). The envelope is easier for frontends.",
      ),
      code('http', `
        GET /api/v1/orders?status=paid&sort=-createdAt&limit=20&cursor=eyJjIjoiMjAyNi0xMS0yMFQx...

        HTTP/1.1 200 OK
        Content-Type: application/json
        Link: </api/v1/orders?status=paid&sort=-createdAt&limit=20&cursor=eyJjIjoiMjAyNi0xMS0xOVQw...>; rel="next"

        {
          "data": [
            { "id": "ord_7781", "status": "paid", "totalCents": 45000, "createdAt": "2026-11-20T10:15:00Z" }
          ],
          "page": {
            "limit": 20,
            "nextCursor": "eyJjIjoiMjAyNi0xMS0xOVQw...",
            "hasMore": true
          }
        }
      `, {
        notes: [
          ['5', 'الـ `Link` header (RFC 8288) اختياري بس مفيد للـ generic clients والـ crawlers.', 'The `Link` header (RFC 8288) is optional but helpful for generic clients and crawlers.'],
          ['13', 'لما مفيش صفحة جاية: `nextCursor: null` و `hasMore: false`.', 'When there is no next page: `nextCursor: null` and `hasMore: false`.'],
        ],
      }),
      table(
        [t('الميزة', 'Feature'), 'Offset', 'Cursor'],
        [t('القفز لصفحة رقم N', 'Jump to page N'), t('أيوه', 'Yes'), t('لأ (next/prev بس)', 'No (next/prev only)')],
        [t('الأداء في الصفحات البعيدة', 'Deep-page performance'), t('بيبطأ خطي', 'Degrades linearly'), t('ثابت (index seek)', 'Constant (index seek)')],
        [t('ثبات مع inserts/deletes', 'Stable under inserts/deletes'), t('لأ (drift)', 'No (drift)'), t('أيوه', 'Yes')],
        [t('إجمالي العدد', 'Total count'), t('سهل بس غالي', 'Easy but expensive'), t('عادةً مش موجود', 'Usually omitted')],
        [t('تغيير الـ sort بحرية', 'Arbitrary sort changes'), t('سهل', 'Easy'), t('كل sort محتاج index وcursor خاص', 'Each sort needs its own index and cursor')],
        [t('أنسب لـ', 'Best for'), t('Admin tables', 'Admin tables'), t('Feeds, infinite scroll, sync, exports', 'Feeds, infinite scroll, sync, exports')],
      ),
    ]),
    sec('filter-sort', t('تصميم الـ Filtering والـ Sorting', 'Designing filtering and sorting'), [
      p(
        "الـ filters بتتحط في الـ query string لأنها بتعدل **أي subset** من الـ collection، مش resource جديد. اختار convention واحدة ووثقها في OpenAPI:",
        "Filters go in the query string because they select a **subset** of the collection, not a new resource. Pick one convention and document it in OpenAPI:",
      ),
      table(
        [t('الاحتياج', 'Need'), t('Convention شائعة', 'Common convention'), t('مثال', 'Example')],
        [t('مساواة', 'Equality'), '`field=value`', '`?status=paid`'],
        [t('أكتر من قيمة', 'Multiple values'), t('قيم مفصولة بـ comma', 'Comma-separated'), '`?status=paid,shipped`'],
        [t('مدى', 'Range'), t('suffix أو brackets', 'Suffix or brackets'), '`?createdFrom=2026-11-01&createdTo=2026-11-30` / `?total[gte]=1000`'],
        [t('بحث نصي', 'Text search'), '`q`', '`?q=iphone`'],
        [t('ترتيب', 'Sorting'), t('`-` للتنازلي، comma لأكتر من عمود', '`-` for descending, comma for multiple'), '`?sort=-createdAt,id`'],
        [t('اختيار حقول', 'Sparse fields'), '`fields`', '`?fields=id,status,total`'],
      ),
      warn(
        "**أبداً** متحطش اسم عمود جاي من الـ query مباشرة في SQL: `ORDER BY ${req.query.sort}` = SQL injection. الـ ORDER BY مش بيقبل bound parameters، فلازم **allow-list**: map من اسم الـ API لاسم العمود.",
        "**Never** put a column name from the query string directly into SQL: `ORDER BY ${req.query.sort}` is SQL injection. ORDER BY cannot take bound parameters, so you need an **allow-list**: a map from API name to column name.",
      ),
      code('typescript', `
        import { z } from 'zod';

        const SORTABLE = { createdAt: 'created_at', total: 'total_cents' } as const;

        export const ListOrdersQuery = z.object({
          status: z.string().optional()
            .transform((s) => s?.split(',').filter(Boolean))
            .pipe(z.array(z.enum(['pending', 'paid', 'shipped', 'cancelled'])).optional()),
          createdFrom: z.coerce.date().optional(),
          createdTo: z.coerce.date().optional(),
          q: z.string().trim().min(2).max(100).optional(),
          sort: z.enum(['createdAt', '-createdAt', 'total', '-total']).default('-createdAt'),
          limit: z.coerce.number().int().min(1).max(100).default(20),
          cursor: z.string().max(500).optional(),
        });

        export function toOrderBy(sort: string) {
          const desc = sort.startsWith('-');
          const col = SORTABLE[sort.replace('-', '') as keyof typeof SORTABLE];
          return { col, dir: desc ? 'DESC' : 'ASC' } as const;
        }
      `, {
        notes: [
          ['3', 'الـ allow-list: الأسماء اللي العميل يشوفها ≠ أسماء الأعمدة. كده الـ schema الداخلي مستخبي.', 'The allow-list: client-facing names differ from column names, so the internal schema stays hidden.'],
          ['6-8', 'بنحول `paid,shipped` لـ array ونتأكد إن كل قيمة من الـ enum.', 'We turn `paid,shipped` into an array and check every value against the enum.'],
          ['12', '`enum` بيرفض أي sort مش مدعوم بـ 400 بدل ما يوصل للـ SQL.', '`enum` rejects unsupported sorts with a 400 before they reach SQL.'],
          ['13', 'الـ `max(100)` هو الحد الأقصى اللي بيحمي السيرفر.', '`max(100)` is the hard cap that protects the server.'],
        ],
      }),
    ]),
    sec('express-impl', t('التطبيق الكامل في Express', 'Full implementation in Express'), [
      code('typescript', `
        app.get('/api/v1/orders', async (req, res) => {
          const q = ListOrdersQuery.parse(req.query);          // ZodError -> 400 problem
          const { col, dir } = toOrderBy(q.sort);
          const after = decodeCursor(q.cursor);
          const cmp = dir === 'DESC' ? '<' : '>';

          const where: string[] = ['user_id = $1'];
          const params: unknown[] = [req.user.id];
          const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replace('?', '$' + params.length)); };

          if (q.status) add('status = ANY(?)', q.status);
          if (q.createdFrom) add('created_at >= ?', q.createdFrom);
          if (q.createdTo) add('created_at < ?', q.createdTo);
          if (after) {
            params.push(after.c, after.id);
            where.push(\`(\${col}, id) \${cmp} ($\${params.length - 1}, $\${params.length})\`);
          }
          params.push(q.limit + 1);

          const { rows } = await db.query(
            \`SELECT id, status, total_cents, created_at, \${col} AS sort_value FROM orders
             WHERE \${where.join(' AND ')}
             ORDER BY \${col} \${dir}, id \${dir}
             LIMIT $\${params.length}\`,
            params,
          );

          const hasMore = rows.length > q.limit;
          const page = rows.slice(0, q.limit);
          const last = page.at(-1);
          res.json({
            data: page.map(toOrderDto),
            page: {
              limit: q.limit,
              hasMore,
              nextCursor: hasMore && last ? encodeCursor({ createdAt: last.sort_value, id: last.id }) : null,
            },
          });
        });
      `, {
        notes: [
          ['2', 'الـ validation الأول — أي قيمة غريبة بتقف هنا.', 'Validation first — any odd value stops here.'],
          ['7-9', 'كل القيم بتروح كـ bound parameters (`$1`, `$2`...). الحاجة الوحيدة اللي بتتحط كـ نص هي `col` و `dir` وجايين من allow-list.', 'All values go as bound parameters (`$1`, `$2`...). The only interpolated text is `col` and `dir`, which come from the allow-list.'],
          ['14-16', 'شرط الـ keyset بيستخدم نفس اتجاه الـ sort.', 'The keyset condition uses the same direction as the sort.'],
          ['17', '`limit + 1` عشان نعرف `hasMore` من غير COUNT.', '`limit + 1` so we know `hasMore` without a COUNT.'],
          ['22', 'الـ id كـ tie-breaker بنفس الاتجاه.', 'id as the tie-breaker in the same direction.'],
        ],
      }),
      info(
        "عشان الـ cursor يبقى صحيح لأي sort، الـ cursor لازم يخزن قيمة **عمود الـ sort** مش `created_at` بس، ويخزن اسم الـ sort نفسه. لو العميل بعت cursor اتعمل بـ `sort=-total` مع `sort=-createdAt` رجّع 400.",
        "For the cursor to be correct under any sort, it must store the value of **the sort column**, not just `created_at`, and also store which sort it was made for. If a client sends a cursor created with `sort=-total` alongside `sort=-createdAt`, return 400.",
      ),
    ]),
    sec('laravel-impl', t('في Laravel: paginate و cursorPaginate', 'In Laravel: paginate and cursorPaginate'), [
      p(
        "Laravel عنده الاتنين جاهزين. `paginate()` بيعمل offset + COUNT، `simplePaginate()` offset من غير COUNT، و `cursorPaginate()` بيعمل keyset ويرجع cursor مشفر لوحده.",
        "Laravel ships with both. `paginate()` does offset + COUNT, `simplePaginate()` does offset without COUNT, and `cursorPaginate()` does keyset and returns an encoded cursor for you.",
      ),
      code('php', `
        // app/Http/Controllers/OrderController.php
        public function index(ListOrdersRequest $request)
        {
            $v = $request->validated();
            [$col, $dir] = match ($v['sort'] ?? '-createdAt') {
                'createdAt'  => ['created_at', 'asc'],
                '-createdAt' => ['created_at', 'desc'],
                'total'      => ['total_cents', 'asc'],
                '-total'     => ['total_cents', 'desc'],
            };

            $orders = $request->user()->orders()
                ->when($v['status'] ?? null, fn ($q, $s) => $q->whereIn('status', explode(',', $s)))
                ->when($v['createdFrom'] ?? null, fn ($q, $d) => $q->where('created_at', '>=', $d))
                ->orderBy($col, $dir)
                ->orderBy('id', $dir)
                ->cursorPaginate(min((int) ($v['limit'] ?? 20), 100))
                ->withQueryString();

            return OrderResource::collection($orders);
        }
      `, {
        notes: [
          ['5-10', '`match` بيعمل allow-list؛ أي قيمة تانية اترفضت قبل كده في الـ FormRequest بـ `in:` rule.', '`match` acts as the allow-list; any other value was already rejected by an `in:` rule in the FormRequest.'],
          ['16', 'الـ `id` كـ tie-breaker — `cursorPaginate` بيحتاج order فريد.', '`id` as tie-breaker — `cursorPaginate` needs a unique ordering.'],
          ['17', 'بيرجع `next_cursor` و `prev_cursor` و `next_page_url`.', 'Returns `next_cursor`, `prev_cursor` and `next_page_url`.'],
          ['18', '`withQueryString` بيحافظ على الـ filters في الـ links.', '`withQueryString` keeps the filters in the generated links.'],
        ],
      }),
    ]),
    sec('frontend', t('الاستهلاك في الـ Frontend', 'Consuming it in the frontend'), [
      p(
        "الـ cursor pagination بيركب طبيعي على infinite scroll. في React مع TanStack Query بتستخدم `useInfiniteQuery` (هنشرحه بالتفصيل في [[api-design-react-tanstack-query]]):",
        "Cursor pagination fits infinite scroll naturally. In React with TanStack Query you use `useInfiniteQuery` (covered in depth in [[api-design-react-tanstack-query]]):",
      ),
      code('tsx', `
        const orders = useInfiniteQuery({
          queryKey: ['orders', { status, sort }],
          queryFn: ({ pageParam, signal }) =>
            api.get<Page<Order>>('/orders', { params: { status, sort, limit: 20, cursor: pageParam }, signal }),
          initialPageParam: undefined as string | undefined,
          getNextPageParam: (last) => last.page.nextCursor ?? undefined,
        });

        const rows = orders.data?.pages.flatMap((p) => p.data) ?? [];
      `, {
        notes: [
          ['2', 'الـ filters جزء من الـ key: تغيير الـ status بيبدأ list جديدة من الأول.', 'Filters are part of the key: changing status starts a fresh list from the beginning.'],
          ['6', 'لما `nextCursor` يبقى null بنرجع `undefined` فـ `hasNextPage` تبقى false.', 'When `nextCursor` is null we return `undefined`, so `hasNextPage` becomes false.'],
        ],
      }),
      best(
        "خلي حالة الـ filters والـ sort في الـ URL بتاع الصفحة (`/orders?status=paid&sort=-total`) مش في state بس — كده الـ refresh والـ share والـ back button يشتغلوا صح.",
        "Keep filter and sort state in the page URL (`/orders?status=paid&sort=-total`), not just in component state — so refresh, sharing and the back button work correctly.",
      ),
      mistake(
        "إنك تحط الـ `cursor` في الـ URL بتاع الصفحة. الـ cursor تفصيلة للـ API وبيبوظ مع الوقت؛ الـ URL يحتفظ بالـ filters بس.",
        "Putting the `cursor` in the page URL. The cursor is an API detail and goes stale; the page URL should hold filters only.",
      ),
    ]),
    sec('practices', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
      mistake(
        "endpoint بيرجع list من غير limit افتراضي ولا حد أقصى. أول عميل يطلب `?limit=1000000` هيوقعك.",
        "A list endpoint with no default limit and no maximum. The first client to request `?limit=1000000` takes you down.",
      ),
      mistake(
        "Cursor pagination على عمود مش فريد (`ORDER BY created_at` بس). صفين بنفس الـ timestamp = عنصر بيتكرر أو بيضيع.",
        "Cursor pagination on a non-unique column (`ORDER BY created_at` only). Two rows with the same timestamp means an item is duplicated or skipped.",
      ),
      mistake(
        "Filter أو sort على عمود من غير index. الـ API بيبقى سريع في الـ staging وبطيء جداً في الـ production.",
        "Filtering or sorting on an unindexed column. The API is fast on staging and painfully slow in production.",
      ),
      ol(
        ["حط `limit` افتراضي (20) وحد أقصى (100) لكل list endpoint.", "Set a default `limit` (20) and a maximum (100) on every list endpoint."],
        ["استخدم cursor للـ feeds والـ public APIs والـ exports، و offset للـ admin tables الصغيرة.", "Use cursors for feeds, public APIs and exports, and offset for small admin tables."],
        ["خلي الـ cursor opaque (base64url) وارفض الـ cursor البايظ بـ 400.", "Make the cursor opaque (base64url) and reject malformed cursors with a 400."],
        ["filter/sort بـ allow-list، وكل combination مهمة ليها composite index.", "Filter/sort through an allow-list, and give each important combination a composite index."],
        ["وثق الـ conventions دي مرة واحدة في OpenAPI كـ reusable parameters.", "Document these conventions once in OpenAPI as reusable parameters."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه `OFFSET 100000` بطيء حتى مع index؟', 'Why is `OFFSET 100000` slow even with an index?'),
      options: [
        t('لأن الداتابيز بتقرا وترمي 100,000 صف قبل ما ترجع النتيجة', 'Because the database reads and discards 100,000 rows before returning results'),
        t('لأن الـ index مش بيشتغل مع ORDER BY', 'Because indexes do not work with ORDER BY'),
        t('لأن الـ LIMIT بيعمل full table lock', 'Because LIMIT takes a full table lock'),
        t('لأنه بيعمل COUNT تلقائي', 'Because it runs an automatic COUNT'),
      ],
      answer: 0,
      explanation: t('الـ offset مالوش seek: لازم يعدي على كل الصفوف اللي قبله. الـ keyset بيعمل seek مباشرة.', 'Offset cannot seek: it has to walk past every preceding row. Keyset seeks directly.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنضيف `id` لآخر الـ ORDER BY في cursor pagination؟', 'Why append `id` to the ORDER BY in cursor pagination?'),
      options: [
        t('عشان الترتيب يبقى فريد ومفيش صفوف تتكرر أو تضيع', 'To make the ordering unique so no rows are duplicated or skipped'),
        t('عشان الـ JSON يبقى أصغر', 'To make the JSON smaller'),
        t('عشان Postgres بيطلب كده', 'Because Postgres requires it'),
        t('عشان الـ cursor يبقى مشفر', 'So the cursor is encrypted'),
      ],
      answer: 0,
      explanation: t('أي sort column ممكن يتكرر؛ الـ primary key بيكسر التعادل.', 'Any sort column can repeat; the primary key breaks ties.'),
      difficulty: 'intermediate',
    },
    {
      q: t('العميل بعت `?sort=name;DROP TABLE users`. إيه الصح؟', 'A client sends `?sort=name;DROP TABLE users`. What is correct?'),
      options: [
        t('نعمله escape ونحطه في ORDER BY', 'Escape it and put it in ORDER BY'),
        t('نرفضه بـ 400 لأنه مش في الـ allow-list', 'Reject it with a 400 because it is not in the allow-list'),
        t('نستخدمه كـ bound parameter', 'Use it as a bound parameter'),
        t('نتجاهله ونرجع 500', 'Ignore it and return 500'),
      ],
      answer: 1,
      explanation: t('أسماء الأعمدة مش بتتعمل bind؛ الحل الوحيد الآمن allow-list ورفض أي حاجة تانية.', 'Column names cannot be bound; the only safe approach is an allow-list that rejects everything else.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه أنسب pagination لـ infinite scroll في feed بيتحدث كل ثانية؟', 'Which pagination suits an infinite-scroll feed updated every second?'),
      options: ['Offset', 'Cursor / keyset', t('من غير pagination', 'No pagination'), t('Page numbers مع COUNT', 'Page numbers with COUNT')],
      answer: 1,
      explanation: t('الـ cursor ثابت مع الـ inserts وأداءه ثابت.', 'Cursors are stable under inserts and have constant performance.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Products API بـ cursor و filters', 'A products API with cursors and filters'),
      difficulty: 'intermediate',
      requirements: [
        t('الـ endpoint: `GET /api/v1/products?category=&minPrice=&maxPrice=&sort=price|-price&limit=&cursor=`', '`GET /api/v1/products?category=&minPrice=&maxPrice=&sort=price|-price&limit=&cursor=`'),
        t('cursor بيعتمد على `(price_cents, id)` ومشفر base64url ومعاه اسم الـ sort', 'A cursor based on `(price_cents, id)`, base64url-encoded, carrying the sort name'),
        t('`limit` افتراضي 20 وأقصى 50، ورد بـ `data` و `page.nextCursor`', 'Default `limit` 20, max 50, response with `data` and `page.nextCursor`'),
        t('اكتب الـ index المناسب', 'Write the appropriate index'),
      ],
      hints: [
        t('هات `limit + 1` عشان تعرف فيه صفحة جاية.', 'Fetch `limit + 1` to know whether there is another page.'),
        t('لو الـ sort في الـ cursor مختلف عن الـ sort في الـ query ارفض بـ 400.', 'If the sort inside the cursor differs from the query sort, reject with 400.'),
      ],
      expected: t('صفحات متتالية بدون تكرار حتى لو منتجات كتير ليها نفس السعر.', 'Consecutive pages without duplicates even when many products share a price.'),
      solution: {
        lang: 'typescript',
        code: `// CREATE INDEX idx_products_cat_price ON products (category, price_cents, id);
const Q = z.object({
  category: z.string().optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(['price', '-price']).default('price'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().optional(),
});

app.get('/api/v1/products', async (req, res) => {
  const q = Q.parse(req.query);
  const dir = q.sort === '-price' ? 'DESC' : 'ASC';
  const cmp = dir === 'DESC' ? '<' : '>';
  const where: string[] = []; const params: unknown[] = [];
  const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replace('?', '$' + params.length)); };

  if (q.category) add('category = ?', q.category);
  if (q.minPrice !== undefined) add('price_cents >= ?', q.minPrice);
  if (q.maxPrice !== undefined) add('price_cents <= ?', q.maxPrice);
  if (q.cursor) {
    const c = JSON.parse(Buffer.from(q.cursor, 'base64url').toString());
    if (c.s !== q.sort) throw new ProblemError(400, '/problems/invalid-cursor', 'Cursor does not match sort');
    params.push(c.p, c.id);
    where.push('(price_cents, id) ' + cmp + ' ($' + (params.length - 1) + ', $' + params.length + ')');
  }
  params.push(q.limit + 1);
  const sql = 'SELECT id, name, price_cents FROM products'
    + (where.length ? ' WHERE ' + where.join(' AND ') : '')
    + ' ORDER BY price_cents ' + dir + ', id ' + dir + ' LIMIT $' + params.length;
  const { rows } = await db.query(sql, params);

  const hasMore = rows.length > q.limit;
  const data = rows.slice(0, q.limit);
  const last = data.at(-1);
  res.json({
    data,
    page: {
      limit: q.limit,
      hasMore,
      nextCursor: hasMore && last
        ? Buffer.from(JSON.stringify({ s: q.sort, p: last.price_cents, id: last.id })).toString('base64url')
        : null,
    },
  });
});`,
      },
      explanation: t(
        "الـ `(price_cents, id)` بيدي ترتيب فريد، والـ index `(category, price_cents, id)` بيخدم الـ filter والـ sort مع بعض. حفظ الـ sort جوه الـ cursor بيمنع خلط cursor من ترتيب مع ترتيب تاني.",
        "`(price_cents, id)` gives a unique ordering, and the `(category, price_cents, id)` index serves both the filter and the sort. Storing the sort inside the cursor prevents mixing a cursor from one ordering with another.",
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين offset و cursor pagination وإمتى تختار كل واحد.', 'Explain offset vs cursor pagination and when to choose each.'),
      a: t(
        "الـ offset بيقول \"فوّت N\"، سهل وبيدعم القفز لصفحة معينة وإجمالي العدد، بس أداءه بيقل خطياً مع العمق وبيعاني من drift لما الداتا تتغير. الـ cursor بيقول \"بعد آخر عنصر شفته\" باستخدام sort key فريد ومتعمل له index، أداءه ثابت ومستقر مع الـ inserts، بس مفيش قفز لصفحة N. Offset للـ admin tables الصغيرة؛ cursor للـ feeds والـ public APIs والـ sync والـ exports.",
        "Offset says \"skip N\": simple, supports jumping to a page and total counts, but performance degrades linearly with depth and it suffers from drift when data changes. Cursor says \"after the last item I saw\" using a unique, indexed sort key: constant performance and stable under inserts, but no jumping to page N. Offset for small admin tables; cursor for feeds, public APIs, sync and exports.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي تعمل \"previous page\" بـ cursor؟', 'How do you implement \"previous page\" with cursors?')],
      mistakes: [t('نسيان الـ tie-breaker.', 'Forgetting the tie-breaker.')],
    },
    {
      q: t('عندك endpoint بيعمل `COUNT(*)` على 50 مليون صف عشان \"صفحة 1 من X\". تعمل إيه؟', 'An endpoint runs `COUNT(*)` on 50M rows to show \"page 1 of X\". What do you do?'),
      a: t(
        "أشيل الـ total الدقيق: أرجع `hasMore` بس (limit+1)، أو count تقريبي من إحصائيات الداتابيز (`pg_class.reltuples` / `EXPLAIN`)، أو أعمل cache للـ count لكل filter لمدة دقيقة، أو أحدّه (\"+10,000\"). ولو الـ UX محتاجة total بالظبط، أحسبه async أو أخزن counters متحدثة بالـ events.",
        "Drop the exact total: return only `hasMore` (limit+1), or an approximate count from database statistics (`pg_class.reltuples` / `EXPLAIN`), or cache the count per filter for a minute, or cap it (\"10,000+\"). If the UX truly needs an exact total, compute it asynchronously or maintain counters updated by events.",
      ),
      level: 'advanced',
      kind: 'scenario',
    },
    {
      q: t('إزاي تمنع SQL injection في الـ sort parameter؟', 'How do you prevent SQL injection in a sort parameter?'),
      a: t(
        "أسماء الأعمدة والاتجاه مش بيتعملهم bind، فلازم allow-list: enum بالقيم المسموحة في الـ validation، و map من الاسم العام لاسم العمود الفعلي. أي حاجة برا الـ list = 400.",
        "Column names and direction cannot be bound, so use an allow-list: an enum of permitted values in validation and a map from public name to actual column. Anything outside the list is a 400.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['api-design-rest-fundamentals', 'api-design-validation-errors', 'api-design-react-tanstack-query', 'sql', 'db-design', 'laravel'],
  realWorld: [
    t('Stripe بيستخدم `starting_after` / `ending_before` بـ object id — cursor pagination على API عامة.', 'Stripe uses `starting_after` / `ending_before` with an object id — cursor pagination on a public API.'),
    t('GitHub REST بيرجع الـ pagination في الـ `Link` header، و GraphQL بتاعه بيستخدم Relay connections (`edges`, `pageInfo.endCursor`).', 'GitHub REST returns pagination in the `Link` header, and its GraphQL API uses Relay connections (`edges`, `pageInfo.endCursor`).'),
    t('أي تطبيق توصيل أكل: قائمة الطلبات القديمة infinite scroll بـ cursor، ولوحة الأدمن جدول بأرقام صفحات.', 'Any food-delivery app: the past-orders list is cursor-based infinite scroll, while the admin panel is a numbered table.'),
  ],
};

export default lesson;
