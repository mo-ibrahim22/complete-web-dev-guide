import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * db-design module: index design (B-tree internals, composite ordering,
 * covering, partial and expression indexes, index cost).
 */
const lesson: Lesson = {
  id: 'db-design-indexing-strategies',
  title: t('استراتيجيات الـ Indexing', 'Indexing Strategies'),
  summary: t(
    'الـ index بيشتغل إزاي جوه (B-tree)، ترتيب أعمدة الـ composite index، الـ covering والـ partial والـ expression indexes، الـ selectivity، وتكلفة الـ index على الكتابة والمساحة.',
    'How an index works internally (B-tree), column order in composite indexes, covering, partial and expression indexes, selectivity, and what indexes cost in writes and storage.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('الأداء', 'Performance'),
  prerequisites: ['db-design-relational-modeling', 'sql'],
  objectives: [
    t('تفهم إزاي الـ B-tree بيخلي البحث O(log n)', 'Understand how a B-tree makes lookups O(log n)'),
    t('ترتب أعمدة الـ composite index صح (equality ثم sort ثم range)', 'Order composite index columns correctly (equality, then sort, then range)'),
    t('تستخدم covering و partial و expression indexes', 'Use covering, partial and expression indexes'),
    t('تعرف إمتى الـ index مش هيتستخدم', 'Know when an index will not be used'),
    t('توازن بين سرعة القراءة وتكلفة الكتابة', 'Balance read speed against write cost'),
  ],
  sections: [
    sec('what', t('الـ index ببساطة', 'An index, simply'), [
      p(
        "تخيل دليل التليفونات: الأسامي مترتبة، فبتفتح في النص وتقرر يمين ولا شمال. من غير الترتيب ده لازم تقرا الدليل كله (ده الـ **sequential scan**). الـ index هو نسخة مترتبة من عمود أو أكتر، كل entry فيها بتشاور على مكان الصف الحقيقي في الجدول.",
        "Think of a phone book: names are sorted, so you open in the middle and go left or right. Without that order you would read the whole book (a **sequential scan**). An index is a sorted copy of one or more columns where every entry points to the actual row's location in the table.",
      ),
      diagram(`
        flowchart TB
          R["Root: 40 | 80"] --> A["Internal: 10 | 25"]
          R --> B["Internal: 55 | 70"]
          R --> C["Internal: 90 | 120"]
          B --> L1["Leaf: 55 56 60 -> row pointers"]
          B --> L2["Leaf: 70 71 75 -> row pointers"]
          L1 --- L2
      `, t('الـ B-tree: كام مستوى بس حتى لملايين الصفوف، والـ leaves مربوطة ببعض فالـ range scan سريع', 'A B-tree: only a few levels even for millions of rows, and linked leaves make range scans fast')),
      ul(
        ["الـ B-tree بيدعم: `=`، `<`، `>`، `BETWEEN`، `ORDER BY`، و `LIKE 'abc%'` (prefix).", "A B-tree supports `=`, `<`, `>`, `BETWEEN`, `ORDER BY` and `LIKE 'abc%'` (prefix)."],
        ["100 مليون صف = تقريباً 4 مستويات. يعني 4 قراءات pages بدل ملايين.", "100 million rows is roughly 4 levels, so about 4 page reads instead of millions."],
        ["الـ leaves مترتبة ومربوطة، فـ `ORDER BY` على نفس ترتيب الـ index مش محتاج sort.", "Leaves are ordered and linked, so an `ORDER BY` matching the index order needs no sort step."],
      ),
    ]),
    sec('types', t('أنواع الـ indexes', 'Index types'), [
      table(
        [t('النوع', 'Type'), t('مناسب لـ', 'Good for'), t('مثال', 'Example')],
        ['B-tree', t('الـ default: مساواة، ranges، ترتيب', 'Default: equality, ranges, ordering'), '`CREATE INDEX ON orders (created_at)`'],
        ['Hash', t('مساواة بس', 'Equality only'), t('نادراً أحسن من B-tree فعلياً', 'Rarely better than B-tree in practice')],
        ['GIN', t('arrays، jsonb، full-text', 'Arrays, jsonb, full-text'), '`CREATE INDEX ON products USING gin (tags)`'],
        ['GiST', t('ranges، geometry، exclusion constraints', 'Ranges, geometry, exclusion constraints'), '`USING gist (slot)`'],
        ['BRIN', t('جداول ضخمة مترتبة طبيعياً بالوقت', 'Huge tables naturally ordered by time'), t('logs بـ created_at، index صغير جداً', 'Logs by created_at, a tiny index')],
      ),
    ]),
    sec('composite', t('الـ Composite index وترتيب الأعمدة', 'Composite indexes and column order'), [
      p(
        "index على `(customer_id, status, created_at)` مترتب بـ `customer_id` الأول، وجوه كل عميل بالـ `status`، وجوه كل status بالتاريخ. زي دليل مترتب بالمحافظة ثم المدينة ثم الاسم: تقدر تدور على محافظة لوحدها، بس مش على مدينة لوحدها. ده اسمه **leftmost prefix rule**.",
        "An index on `(customer_id, status, created_at)` is sorted by `customer_id` first, then by `status` within each customer, then by date within each status. Like a directory sorted by governorate, then city, then name: you can search by governorate alone, but not by city alone. This is the **leftmost prefix rule**.",
      ),
      table(
        [t('الـ Query', 'Query'), t('يستخدم الـ index؟', 'Uses the index?')],
        ['`WHERE customer_id = 7`', t('أيوه', 'Yes')],
        ['`WHERE customer_id = 7 AND status = \'paid\'`', t('أيوه، عمودين', 'Yes, two columns')],
        ['`WHERE status = \'paid\'`', t('لأ غالباً (مش leftmost)', 'Usually not (not leftmost)')],
        ['`WHERE customer_id = 7 ORDER BY created_at`', t('جزئياً: الـ status في النص بيمنع استخدام الترتيب', 'Partially: status in the middle prevents using the order')],
      ),
      h('قاعدة ESR: Equality → Sort → Range', 'The ESR rule: Equality, Sort, Range'),
      p(
        "رتّب الأعمدة كده: الأعمدة اللي عليها `=` الأول، بعدين أعمدة الـ `ORDER BY`، وآخر حاجة أعمدة الـ range (`>`، `<`، `BETWEEN`). أول ما الـ index يقابل range، الأعمدة اللي بعده مبتبقاش مترتبة بالنسبة للـ query.",
        "Order columns like this: equality (`=`) columns first, then `ORDER BY` columns, and range columns (`>`, `<`, `BETWEEN`) last. Once the index hits a range, the following columns are no longer ordered relative to the query.",
      ),
      code('sql', `
        -- Query: a customer's paid orders, newest first, above a minimum total
        SELECT id, total, created_at
        FROM orders
        WHERE customer_id = 7 AND status = 'paid' AND total > 500
        ORDER BY created_at DESC
        LIMIT 20;

        -- ESR: equality (customer_id, status) -> sort (created_at) -> range (total)
        CREATE INDEX orders_cust_status_created_total
          ON orders (customer_id, status, created_at DESC, total);
      `, {
        notes: [
          [10, 'الـ `created_at` قبل `total` فالـ rows بتطلع مترتبة جاهزة، والـ LIMIT 20 بيقف بدري من غير sort.', '`created_at` comes before `total`, so rows come out pre-sorted and LIMIT 20 stops early with no sort.'],
          [10, 'الـ `total` في الآخر بيتفلتر من الـ index نفسه من غير ما نروح للجدول.', '`total` at the end is filtered from the index itself without visiting the table.'],
        ],
      }),
      tip(
        "من الأعمدة اللي عليها equality، حط الأكثر selectivity (قيمه متنوعة أكتر) الأول لو الـ queries كلها بتستخدمهم مع بعض. ولو فيه queries بتستخدم عمود واحد بس منهم، خليه هو الأول عشان الـ leftmost prefix.",
        "Among equality columns, put the more selective one first if all queries use them together. If some queries use only one of them, put that one first to benefit from the leftmost prefix.",
      ),
    ]),
    sec('advanced-indexes', t('Covering و Partial و Expression', 'Covering, partial and expression indexes'), [
      h('الـ Covering index (index-only scan)', 'Covering index (index-only scan)'),
      p(
        "لو كل الأعمدة اللي الـ query محتاجها موجودة في الـ index، الداتابيز مش بتروح للجدول خالص. في PostgreSQL بنضيف أعمدة payload بـ `INCLUDE` من غير ما تبقى جزء من ترتيب المفتاح.",
        "If every column the query needs is in the index, the database never visits the table. In PostgreSQL we add payload columns with `INCLUDE` without making them part of the key order.",
      ),
      code('sql', `
        CREATE INDEX orders_customer_cov ON orders (customer_id) INCLUDE (total, created_at);
        SELECT total, created_at FROM orders WHERE customer_id = 7;  -- Index Only Scan
      `),
      h('الـ Partial index', 'Partial index'),
      p(
        "index على جزء من الصفوف بس. لو 98% من الـ orders `completed` والشغل كله على الـ `pending`، اعمل index على الـ pending بس: أصغر بكتير وأسرع في الكتابة.",
        "An index over only some rows. If 98% of orders are `completed` and all the work targets `pending` ones, index only the pending rows: much smaller and cheaper to maintain.",
      ),
      code('sql', `
        CREATE INDEX orders_pending_idx ON orders (created_at) WHERE status = 'pending';
        -- also great for "unique among active rows" with soft delete:
        CREATE UNIQUE INDEX users_email_active ON users (lower(email)) WHERE deleted_at IS NULL;
      `, {
        notes: [
          [3, 'unique للـ users اللي مش ممسوحين بس، ومش case-sensitive. ده partial + expression مع بعض.', 'Unique only among non-deleted users, case-insensitive. Partial and expression combined.'],
        ],
      }),
      h('الـ Expression index', 'Expression index'),
      p(
        "لو الـ query بتعمل `WHERE lower(email) = ...`، index عادي على `email` مش هيتستخدم لأن الداتابيز بتدور على ناتج function. اعمل index على نفس الـ expression بالظبط.",
        "If a query filters on `WHERE lower(email) = ...`, a plain index on `email` will not be used because the database is searching a function result. Index exactly that expression.",
      ),
    ]),
    sec('not-used', t('إمتى الـ index مش بيتستخدم؟', 'When is an index not used?'), [
      ul(
        ["**Function على العمود:** `WHERE date(created_at) = '2026-11-30'`. الحل: range `created_at >= '2026-11-30' AND created_at < '2026-12-01'`.", "**A function on the column:** `WHERE date(created_at) = '2026-11-30'`. Fix: a range `created_at >= '2026-11-30' AND created_at < '2026-12-01'`."],
        ["**Leading wildcard:** `LIKE '%phone'` مش بيستفيد من B-tree. استخدم trigram (`pg_trgm`) أو full-text.", "**Leading wildcard:** `LIKE '%phone'` cannot use a B-tree. Use trigram (`pg_trgm`) or full-text search."],
        ["**Type mismatch:** مقارنة عمود `text` برقم بتعمل cast وممكن تقتل الـ index.", "**Type mismatch:** comparing a `text` column to a number forces a cast that may disable the index."],
        ["**Low selectivity:** لو الشرط بيرجع 40% من الجدول، الـ seq scan أسرع فعلاً والـ planner عنده حق.", "**Low selectivity:** if the predicate returns 40% of the table, a seq scan really is faster and the planner is right."],
        ["**Statistics قديمة:** الـ planner فاكر الجدول صغير. شغّل `ANALYZE`.", "**Stale statistics:** the planner thinks the table is small. Run `ANALYZE`."],
        ["**OR على أعمدة مختلفة:** ممكن يحتاج indexes منفصلة (bitmap OR) أو `UNION`.", "**OR across different columns:** may need separate indexes (bitmap OR) or a `UNION`."],
      ),
      mistake(
        "تعمل index على كل عمود لوحده وتفتكر إن الـ query اللي فيها 3 شروط هتستفيد. الداتابيز ممكن تدمجهم بـ bitmap بس composite index واحد مصمم صح أسرع بكتير.",
        "Indexing every column separately and assuming a three-condition query benefits. The database may combine them with bitmaps, but one well-designed composite index is far faster.",
      ),
    ]),
    sec('cost', t('تمن الـ index', 'What indexes cost'), [
      p(
        "كل index هو data structure إضافية لازم تتحدث مع كل `INSERT` و `DELETE` وكل `UPDATE` بيغير عمود متفهرس. جدول عليه 12 index يعني كل insert = 13 كتابة. وكمان مساحة disk و RAM (الـ indexes لازم تبقى في الـ cache عشان تبقى سريعة).",
        "Every index is an extra data structure updated on every `INSERT`, `DELETE`, and every `UPDATE` that touches an indexed column. A table with 12 indexes means each insert is 13 writes. Indexes also cost disk and RAM (they must stay cached to be fast).",
      ),
      code('sql', `
        -- find unused indexes (PostgreSQL)
        SELECT relname AS table, indexrelname AS index, idx_scan,
               pg_size_pretty(pg_relation_size(indexrelid)) AS size
        FROM pg_stat_user_indexes
        WHERE idx_scan = 0
        ORDER BY pg_relation_size(indexrelid) DESC;

        -- build on a live table without blocking writes
        CREATE INDEX CONCURRENTLY orders_status_idx ON orders (status);
      `, {
        notes: [
          [5, '`idx_scan = 0` يعني الـ index ماتستخدمش من آخر reset للـ stats. اتأكد على الـ replicas كمان قبل ما تمسحه.', '`idx_scan = 0` means unused since the last stats reset. Check replicas too before dropping it.'],
          [9, '`CONCURRENTLY` أبطأ بس مبيقفلش الجدول. إجباري تقريباً في production.', '`CONCURRENTLY` is slower but does not lock the table. Practically mandatory in production.'],
        ],
      }),
      ol(
        ["ابدأ بالـ queries الأهم (الأكثر تكراراً أو الأبطأ) من `pg_stat_statements`.", "Start from the most important queries (most frequent or slowest) in `pg_stat_statements`."],
        ["صمم index يخدم أكتر من query لو أمكن (leftmost prefix).", "Design indexes that serve several queries where possible (leftmost prefix)."],
        ["اتأكد بـ `EXPLAIN ANALYZE` قبل وبعد (شوف [[db-design-query-optimization]]).", "Verify with `EXPLAIN ANALYZE` before and after (see [[db-design-query-optimization]])."],
        ["امسح الـ indexes المكررة (`(a)` موجود و `(a, b)` موجود = الأول غالباً زيادة).", "Drop redundant indexes (having `(a)` and `(a, b)` usually makes the first redundant)."],
      ),
      best(
        "كل foreign key عليه index (الـ joins والـ ON DELETE بيحتاجوه). كل query في الـ hot path ليها index مقصود. وأي index جديد في production يتعمل `CONCURRENTLY`.",
        "Index every foreign key (joins and ON DELETE need it). Every hot-path query has a deliberate index. Every new production index is created `CONCURRENTLY`.",
      ),
      info(
        "نفس المبادئ (leftmost prefix، ESR، covering، partial) موجودة في MongoDB بأسماء قريبة. شوف [[mongodb|موديول MongoDB]].",
        "The same principles (leftmost prefix, ESR, covering, partial) exist in MongoDB under similar names. See the [[mongodb|MongoDB module]].",
      ),
      warn(
        "الـ index على عمود فيه قيمتين بس (`is_active`) نادراً ما يفيد كـ index عادي، لكن ممكن يفيد كـ partial index أو كعمود جوه composite.",
        "An index on a two-value column (`is_active`) rarely helps on its own, but can help as a partial index or as part of a composite.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('index على (a, b, c). أنهي query مش هتستفيد منه غالباً؟', 'Index on (a, b, c). Which query usually cannot use it?'),
      options: ['`WHERE a = 1`', '`WHERE a = 1 AND b = 2`', '`WHERE b = 2 AND c = 3`', '`WHERE a = 1 AND b = 2 AND c = 3`'],
      answer: 2,
      explanation: t('مفيش شرط على a، فالـ leftmost prefix مش متحقق.', 'There is no condition on a, so the leftmost prefix is not satisfied.'),
      difficulty: 'beginner',
    },
    {
      q: t('حسب ESR، الترتيب الصح لـ `WHERE user_id = ? AND price > ? ORDER BY date`؟', 'Per ESR, the right order for `WHERE user_id = ? AND price > ? ORDER BY date`?'),
      options: ['(price, date, user_id)', '(user_id, price, date)', '(user_id, date, price)', '(date, user_id, price)'],
      answer: 2,
      explanation: t('Equality (user_id) ثم Sort (date) ثم Range (price).', 'Equality (user_id), then Sort (date), then Range (price).'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `WHERE lower(email) = ?` مش بيستخدم index على email؟', 'Why does `WHERE lower(email) = ?` not use an index on email?'),
      options: [t('الـ email مش unique', 'email is not unique'), t('الـ index متخزن على القيمة الأصلية مش ناتج الـ function', 'The index stores raw values, not the function result'), t('lower بطيئة', 'lower is slow'), t('لازم hash index', 'A hash index is required')],
      answer: 1,
      explanation: t('محتاج expression index على `lower(email)`.', 'You need an expression index on `lower(email)`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه أهم عيب للـ indexes الكتير؟', 'Main downside of many indexes?'),
      options: [t('الـ SELECT يبطأ', 'SELECTs get slower'), t('الكتابة تبطأ والمساحة تزيد', 'Writes slow down and storage grows'), t('الـ JOIN يبطل يشتغل', 'JOINs stop working'), t('مفيش عيوب', 'None')],
      answer: 1,
      explanation: t('كل index لازم يتحدث مع كل write ويستهلك disk و RAM.', 'Every index must be updated on each write and consumes disk and RAM.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صمم indexes لـ API بتاع tickets', 'Design indexes for a tickets API'),
      difficulty: 'intermediate',
      requirements: [
        t('Q1: tickets بتاعة agent معين بحالة معينة مترتبة بالأولوية ثم الأقدم.', 'Q1: tickets of a given agent with a given status ordered by priority then oldest.'),
        t('Q2: عدد الـ tickets المفتوحة (status = open) اللي عدى عليها أكتر من 24 ساعة. المفتوحة 2% بس.', 'Q2: count of open tickets (status = open) older than 24 hours. Only 2% are open.'),
        t('Q3: البحث بالـ email بتاع العميل بدون حساسية للحروف.', 'Q3: lookup by customer email, case-insensitive.'),
      ],
      solution: {
        lang: 'sql',
        code: `-- Q1: ESR -> equality (agent_id, status), sort (priority DESC, created_at)
CREATE INDEX CONCURRENTLY tickets_agent_status_prio
  ON tickets (agent_id, status, priority DESC, created_at);
-- Q2: partial index, tiny because only 2% match
CREATE INDEX CONCURRENTLY tickets_open_created
  ON tickets (created_at) WHERE status = 'open';
-- Q3: expression index
CREATE INDEX CONCURRENTLY tickets_customer_email_lower
  ON tickets (lower(customer_email));`,
      },
      explanation: t(
        'كل index مصمم لـ query بعينها: الأول بيرجع الصفوف مترتبة جاهزة، التاني صغير جداً لأنه على المفتوح بس، والتالت لازم الـ query تستخدم `lower(customer_email)` بالظبط.',
        'Each index targets a specific query: the first returns rows pre-sorted, the second is tiny because it covers only open tickets, and the third requires the query to use exactly `lower(customer_email)`.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تختار ترتيب الأعمدة في composite index؟', 'How do you choose column order in a composite index?'),
      a: t(
        'بالـ ESR: أعمدة الـ equality الأول، بعدين أعمدة الـ sort، وآخر حاجة الـ range. وبراعي الـ leftmost prefix عشان الـ index يخدم queries تانية، وبين أعمدة الـ equality بحط اللي بيتستخدم لوحده أكتر أو الأعلى selectivity الأول. وبتأكد بـ EXPLAIN.',
        'With ESR: equality columns first, then sort columns, then range columns. I also consider the leftmost prefix so the index serves other queries, and among equality columns I put the one used alone more often, or the more selective one, first. Then I verify with EXPLAIN.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('ليه ممكن الداتابيز تتجاهل index موجود؟', 'Why might the database ignore an existing index?'),
      a: t(
        'لأن الـ planner بيحسب التكلفة: لو الشرط بيرجع نسبة كبيرة من الجدول الـ seq scan أرخص. أو فيه function أو cast على العمود، أو leading wildcard، أو الـ statistics قديمة، أو الـ index مش leftmost للـ query.',
        'Because the planner is cost-based: if the predicate matches a large fraction of the table, a seq scan is cheaper. Or there is a function or cast on the column, a leading wildcard, stale statistics, or the index is not a leftmost prefix for the query.',
      ),
      level: 'junior',
      kind: 'debugging',
      mistakes: [t('تقول "الداتابيز فيها bug" قبل ما تشوف الـ EXPLAIN.', 'Blaming a database bug before reading the EXPLAIN.')],
    },
    {
      q: t('جدول write-heavy (50 ألف insert في الثانية) عليه 9 indexes والكتابة بطيئة. هتعمل إيه؟', 'A write-heavy table (50k inserts/sec) has 9 indexes and writes are slow. What do you do?'),
      a: t(
        'أجيب stats الاستخدام وأمسح الـ indexes اللي مش بتتستخدم أو المكررة، وأحول اللي ينفع لـ partial، وأفكر أنقل الـ analytics queries لـ replica أو data warehouse بـ indexes خاصة بيها، وممكن BRIN بدل B-tree للأعمدة الزمنية، وأشوف partitioning.',
        'Pull usage stats, drop unused or redundant indexes, convert what I can to partial indexes, move analytics queries to a replica or warehouse with their own indexes, consider BRIN instead of B-tree for time columns, and evaluate partitioning.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['db-design-query-optimization', 'db-design-relational-modeling', 'db-design-document-modeling', 'sql', 'mongodb'],
  realWorld: [
    t('صفحات "طلباتي" في أي e-commerce بتعتمد على index زي (user_id, created_at DESC).', 'Every e-commerce "my orders" page relies on an index such as (user_id, created_at DESC).'),
    t('الـ queues المبنية على جداول بتستخدم partial index على الـ jobs المستنية.', 'Table-backed job queues use a partial index on pending jobs.'),
    t('فرق الـ DBA بيراجعوا pg_stat_user_indexes دورياً ويمسحوا الـ indexes الميتة.', 'DBA teams periodically review pg_stat_user_indexes and drop dead indexes.'),
  ],
};

export default [lesson];
