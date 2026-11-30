import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-sql',
    title: t('أسئلة إنترفيو: SQL', 'Interview Questions: SQL'),
    summary: t(
      'الـ JOINs، GROUP BY و HAVING، الـ window functions، الـ indexes والـ EXPLAIN، الـ transactions والـ isolation levels، الـ N+1، والـ deadlocks.',
      'JOINs, GROUP BY and HAVING, window functions, indexes and EXPLAIN, transactions and isolation levels, N+1, and deadlocks.',
    ),
    difficulty: 'intermediate',
    minutes: 28,
    group: t('قواعد البيانات', 'Databases'),
    prerequisites: ['sql', 'db-basics'],
    objectives: [
      t('تكتب queries شائعة في الإنترفيو (top-N per group، second highest، running totals) بثقة', 'Confidently write common interview queries (top-N per group, second highest, running totals)'),
      t('تشرح الـ indexes من جوه (B-tree، composite، covering) وتقرا الـ query plan', 'Explain indexes internally (B-tree, composite, covering) and read a query plan'),
      t('تشرح الـ isolation levels والمشاكل اللي بتمنعها', 'Explain isolation levels and the anomalies they prevent'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          "أسئلة SQL بتيجي نوعين: **اكتب query** على schema صغيرة (employees، orders)، و**ليه الـ query دي بطيئة** (indexes، plans، locks). الأمثلة هنا بـ PostgreSQL، والفروقات مع MySQL متوضحة. راجع [[sql]] و [[db-design]] و [[interview-prep-db-design]].",
          'SQL questions come in two kinds: **write a query** on a small schema (employees, orders), and **why is this query slow** (indexes, plans, locks). Examples use PostgreSQL, with MySQL differences noted. Review [[sql]], [[db-design]] and [[interview-prep-db-design]].',
        ),
        table(
          [t('النوع', 'Kind'), t('أمثلة', 'Examples')],
          [t('كتابة queries', 'Writing queries'), 'JOINs, aggregates, window functions, CTEs'],
          ['Performance', 'Indexes, EXPLAIN, N+1, pagination'],
          [t('الصحة', 'Correctness'), 'Transactions, isolation, locking, NULL semantics'],
        ),
        tip(
          'قبل ما تكتب، اسأل: الأعمدة ممكن تبقى NULL؟ فيه ties؟ عايز الصفوف اللي مالهاش match؟ الأسئلة دي هي نص الإجابة.',
          'Before writing, ask: can these columns be NULL? Are there ties? Do you want rows with no match? Those questions are half the answer.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('الفرق بين INNER و LEFT و FULL JOIN؟ وهات العملاء اللي معملوش أي order.', 'Difference between INNER, LEFT and FULL JOIN? And find customers who never ordered.'),
        a: t(
          "**INNER** يرجع الصفوف اللي ليها match في الجدولين بس. **LEFT** يرجع كل صفوف الشمال، واللي مالهاش match أعمدة اليمين فيها NULL. **FULL** يرجع الاتنين بالـ NULLs من الناحيتين. للعملاء اللي معملوش orders: `LEFT JOIN` + `WHERE o.id IS NULL` (anti-join)، أو `NOT EXISTS` — وده غالبًا الأوضح والأكفأ. خلي بالك من `NOT IN (subquery)`: لو الـ subquery فيها NULL واحدة، النتيجة **فاضية** خالص بسبب الـ three-valued logic.",
          '**INNER** returns only rows matched in both tables. **LEFT** returns all left rows; unmatched rows have NULL right-side columns. **FULL** returns both sides with NULLs on either. For customers with no orders: `LEFT JOIN` + `WHERE o.id IS NULL` (anti-join), or `NOT EXISTS` — usually the clearest and most efficient. Beware `NOT IN (subquery)`: if the subquery yields a single NULL, the result is **empty** due to three-valued logic.',
        ),
        level: 'beginner',
        kind: 'coding',
        code: { lang: 'sql', code: `SELECT c.id, c.name
FROM customers c
WHERE NOT EXISTS (
  SELECT 1 FROM orders o WHERE o.customer_id = c.id
);

-- Trap: returns nothing if any orders.customer_id IS NULL
SELECT * FROM customers WHERE id NOT IN (SELECT customer_id FROM orders);` },
        followUps: [t('لو حطيت شرط على جدول اليمين في الـ WHERE بدل الـ ON في LEFT JOIN يحصل إيه؟', 'What happens if you put a right-table condition in WHERE instead of ON with a LEFT JOIN?')],
        mistakes: [t('`LEFT JOIN ... WHERE o.status = \'paid\'` بيحولها INNER JOIN من غير ما تاخد بالك', '`LEFT JOIN ... WHERE o.status = \'paid\'` silently turning it into an INNER JOIN')],
      },
      {
        q: t('هات تاني أعلى مرتب. وبعدين: أعلى 3 مرتبات في كل department.', 'Find the second highest salary. Then: the top 3 salaries per department.'),
        a: t(
          "تاني أعلى (مع التعامل مع الـ ties والحالة اللي مفيهاش تاني): `SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)` — بترجع NULL لو مفيش. الأعم: **window functions**. للـ top-N per group استخدم `DENSE_RANK()` (لو عايز ties تاخد نفس الترتيب) أو `ROW_NUMBER()` (لو عايز 3 صفوف بالظبط). الفرق: `RANK` بيعمل gaps (1,1,3)، `DENSE_RANK` لأ (1,1,2)، `ROW_NUMBER` دايمًا unique. مش ممكن تحط window function في `WHERE` مباشرة لأنها بتتحسب بعد الـ WHERE، فبنلفها في CTE.",
          'Second highest (handling ties and the no-second case): `SELECT MAX(salary) FROM employees WHERE salary < (SELECT MAX(salary) FROM employees)` — returns NULL if none. More general: **window functions**. For top-N per group use `DENSE_RANK()` (ties share a rank) or `ROW_NUMBER()` (exactly 3 rows). Difference: `RANK` leaves gaps (1,1,3), `DENSE_RANK` does not (1,1,2), `ROW_NUMBER` is always unique. You cannot use a window function in `WHERE` directly because it is computed after WHERE, so wrap it in a CTE.',
        ),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'sql', code: `WITH ranked AS (
  SELECT e.*,
         DENSE_RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS rnk
  FROM employees e
)
SELECT department_id, name, salary
FROM ranked
WHERE rnk <= 3
ORDER BY department_id, rnk;` },
        followUps: [t('اكتب running total للمبيعات يوم بيوم.', 'Write a day-by-day running total of sales.')],
        mistakes: [t('`ORDER BY salary DESC LIMIT 1 OFFSET 1` من غير التفكير في الـ ties', '`ORDER BY salary DESC LIMIT 1 OFFSET 1` without considering ties')],
      },
      {
        q: t('WHERE vs HAVING؟ وإيه ترتيب تنفيذ الـ SELECT المنطقي؟', 'WHERE vs HAVING? What is the logical execution order of SELECT?'),
        a: t(
          "الترتيب المنطقي: `FROM/JOIN` ← `WHERE` ← `GROUP BY` ← `HAVING` ← window functions ← `SELECT` ← `DISTINCT` ← `ORDER BY` ← `LIMIT`. فـ **WHERE** بتفلتر **صفوف** قبل التجميع (ماينفعش تستخدم فيها `COUNT(*)`)، و **HAVING** بتفلتر **groups** بعد التجميع. أي شرط مش على aggregate حطه في WHERE عشان تقلل الصفوف قبل الـ grouping. ده كمان بيفسر ليه alias من الـ SELECT مش متاح في WHERE (في Postgres) بس متاح في ORDER BY.",
          'Logical order: `FROM/JOIN` -> `WHERE` -> `GROUP BY` -> `HAVING` -> window functions -> `SELECT` -> `DISTINCT` -> `ORDER BY` -> `LIMIT`. So **WHERE** filters **rows** before aggregation (you cannot use `COUNT(*)` there), and **HAVING** filters **groups** after aggregation. Put any non-aggregate condition in WHERE to reduce rows before grouping. This also explains why a SELECT alias is unavailable in WHERE (in Postgres) but available in ORDER BY.',
        ),
        level: 'beginner',
        kind: 'concept',
        code: { lang: 'sql', code: `-- Customers with more than 5 paid orders in 2026
SELECT customer_id, COUNT(*) AS paid_orders
FROM orders
WHERE status = 'paid' AND created_at >= '2026-01-01'   -- row filter
GROUP BY customer_id
HAVING COUNT(*) > 5                                    -- group filter
ORDER BY paid_orders DESC;` },
        followUps: [t('`COUNT(*)` vs `COUNT(col)` vs `COUNT(DISTINCT col)`؟', '`COUNT(*)` vs `COUNT(col)` vs `COUNT(DISTINCT col)`?')],
        mistakes: [t('اختيار أعمدة مش في الـ GROUP BY ومش aggregated (MySQL القديم كان بيسمح وبيرجع قيم عشوائية)', 'Selecting columns neither grouped nor aggregated (old MySQL allowed it and returned arbitrary values)')],
      },
      {
        q: t('إزاي الـ B-tree index بيشتغل؟ وإمتى الـ index مش بيتستخدم؟', 'How does a B-tree index work? When is an index not used?'),
        a: t(
          "B-tree شجرة متوازنة مترتبة، الـ lookup O(log n) وبيدعم equality و range و ORDER BY. الـ index **مش بيتستخدم** لما: 1) function على العمود (`WHERE LOWER(email) = ...`) — الحل expression index. 2) `LIKE '%term'` (wildcard في الأول). 3) implicit type cast (مقارنة varchar برقم في MySQL). 4) الـ selectivity ضعيفة (الشرط بيرجع 30% من الجدول، فالـ seq scan أرخص). 5) composite index `(a, b)` والشرط على `b` بس — **leftmost prefix rule**. 6) الـ statistics قديمة (`ANALYZE`). وتمن الـ index: كل INSERT/UPDATE أبطأ ومساحة أكتر.",
          'A B-tree is a balanced sorted tree with O(log n) lookups, supporting equality, ranges and ORDER BY. An index is **not used** when: 1) a function wraps the column (`WHERE LOWER(email) = ...`) — fix with an expression index. 2) `LIKE \'%term\'` (leading wildcard). 3) implicit type casts (comparing varchar to a number in MySQL). 4) low selectivity (the condition returns 30% of the table, so a seq scan is cheaper). 5) composite index `(a, b)` with a condition on `b` only — the **leftmost prefix rule**. 6) stale statistics (`ANALYZE`). The cost of an index: slower INSERT/UPDATE and more space.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'sql', code: `-- Composite index serves: WHERE user_id = ? ORDER BY created_at DESC
CREATE INDEX idx_orders_user_created ON orders (user_id, created_at DESC);

-- Covering index (Postgres): query answered from the index alone
CREATE INDEX idx_orders_user_cov ON orders (user_id) INCLUDE (status, total);

-- Expression index for case-insensitive lookup
CREATE INDEX idx_users_email_lower ON users (LOWER(email));

EXPLAIN ANALYZE SELECT status, total FROM orders WHERE user_id = 42;
-- Index Only Scan using idx_orders_user_cov ...` },
        followUps: [t('ترتيب الأعمدة في الـ composite index بتختاره إزاي؟', 'How do you choose column order in a composite index?')],
        mistakes: [t('index على كل عمود لوحده بدل composite يناسب الـ query', 'Indexing every column separately instead of a composite index that fits the query')],
      },
      {
        q: t('اقرا الـ EXPLAIN ده: `Seq Scan on orders (rows=2,000,000) Filter: status = \'pending\'`. هتعمل إيه؟', 'Read this EXPLAIN: `Seq Scan on orders (rows=2,000,000) Filter: status = \'pending\'`. What do you do?'),
        a: t(
          "الـ planner بيقرا الجدول كله. الأسئلة: كام صف `pending` فعلا؟ لو 0.5% ⇒ index هيفيد جدًا؛ والأحسن **partial index** `WHERE status = 'pending'` لأنه صغير جدًا ومش بيتأثر بباقي الصفوف. لو 60% من الجدول pending ⇒ الـ seq scan صح والمشكلة في الـ query نفسها (محتاج pagination أو تفلتر أكتر). استخدم `EXPLAIN (ANALYZE, BUFFERS)` عشان تقارن `rows` المتوقعة بالفعلية — لو الفرق كبير، الـ statistics قديمة. وبص على `Nested Loop` بـ rows كتير جوه (غالبًا index ناقص على الـ join key) و `Sort` بيعمل spill للـ disk (`work_mem`).",
          'The planner reads the whole table. Questions: how many rows are actually `pending`? If 0.5% => an index helps a lot; better still a **partial index** `WHERE status = \'pending\'`, which is tiny and unaffected by other rows. If 60% are pending => the seq scan is correct and the query itself is the issue (needs pagination or more filtering). Use `EXPLAIN (ANALYZE, BUFFERS)` to compare estimated vs actual `rows` — a big gap means stale statistics. Also look for a `Nested Loop` with many inner rows (often a missing index on the join key) and a `Sort` spilling to disk (`work_mem`).',
        ),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'sql', code: `CREATE INDEX CONCURRENTLY idx_orders_pending
  ON orders (created_at) WHERE status = 'pending';
-- CONCURRENTLY: no long write lock on a production table` },
        followUps: [t('ليه `CREATE INDEX` العادي خطر على production؟', 'Why is a plain `CREATE INDEX` dangerous in production?')],
        mistakes: [t('قراءة `EXPLAIN` من غير `ANALYZE` واعتبار الأرقام حقيقية', 'Reading `EXPLAIN` without `ANALYZE` and treating estimates as facts')],
      },
      {
        q: t('اشرح الـ isolation levels والـ anomalies.', 'Explain isolation levels and the anomalies.'),
        a: t(
          "الـ anomalies: **dirty read** (تقرا data لسه مااتعملهاش commit)، **non-repeatable read** (تقرا نفس الصف مرتين تلاقيه اتغير)، **phantom** (نفس الـ query ترجع صفوف جديدة)، و **lost update / write skew**. المستويات: Read Uncommitted، **Read Committed** (default في Postgres: مفيش dirty reads)، **Repeatable Read** (default في MySQL InnoDB؛ في Postgres snapshot isolation وبيمنع phantoms كمان)، **Serializable** (كأن الـ transactions اتنفذت واحدة ورا التانية؛ Postgres بيستخدم SSI وممكن يرمي serialization failure ولازم تعمل retry). كل ما تعلى: correctness أكتر وconcurrency أقل.",
          'Anomalies: **dirty read** (reading uncommitted data), **non-repeatable read** (reading the same row twice and it changed), **phantom** (the same query returns new rows), and **lost update / write skew**. Levels: Read Uncommitted, **Read Committed** (Postgres default: no dirty reads), **Repeatable Read** (MySQL InnoDB default; in Postgres it is snapshot isolation and prevents phantoms too), **Serializable** (as if transactions ran one after another; Postgres uses SSI and may throw a serialization failure you must retry). Higher levels: more correctness, less concurrency.',
        ),
        level: 'advanced',
        kind: 'concept',
        followUps: [t('مثال على write skew: دكتورين on-call وكل واحد بيلغي نفسه.', 'Write-skew example: two on-call doctors each removing themselves.')],
        mistakes: [t('الاعتقاد إن أي transaction بتمنع كل الـ race conditions', 'Believing any transaction prevents all race conditions')],
      },
      {
        q: t('اتنين بيشتروا آخر قطعة في المخزن في نفس اللحظة. إزاي تمنع البيع مرتين؟', 'Two people buy the last item in stock at the same moment. How do you prevent overselling?'),
        a: t(
          "ده **lost update** كلاسيكي لو عملت `SELECT stock` ثم `UPDATE stock = stock_read - 1` في الكود. الحلول: 1) **Atomic conditional update** (الأبسط والأفضل): `UPDATE products SET stock = stock - 1 WHERE id = ? AND stock > 0` وشوف `rowCount` — لو 0 يبقى خلص. 2) **Pessimistic lock**: `SELECT ... FOR UPDATE` جوه transaction (بيقفل الصف لحد الـ commit). 3) **Optimistic locking**: عمود `version`، والـ update بـ `WHERE version = ?`، ولو اتغير اعمل retry. 4) `CHECK (stock >= 0)` constraint كشبكة أمان أخيرة.",
          'This is a classic **lost update** if code does `SELECT stock` then `UPDATE stock = stock_read - 1`. Fixes: 1) **Atomic conditional update** (simplest, best): `UPDATE products SET stock = stock - 1 WHERE id = ? AND stock > 0` and check `rowCount` — 0 means sold out. 2) **Pessimistic lock**: `SELECT ... FOR UPDATE` inside a transaction (locks the row until commit). 3) **Optimistic locking**: a `version` column, update `WHERE version = ?`, retry if it changed. 4) A `CHECK (stock >= 0)` constraint as the final safety net.',
        ),
        level: 'mid',
        kind: 'scenario',
        code: { lang: 'sql', code: `UPDATE products
SET stock = stock - 1
WHERE id = 7 AND stock > 0
RETURNING stock;   -- no row returned => sold out

ALTER TABLE products ADD CONSTRAINT stock_non_negative CHECK (stock >= 0);` },
        followUps: [t('إمتى الـ optimistic locking أحسن من الـ pessimistic؟', 'When is optimistic locking better than pessimistic?')],
        mistakes: [t('حل المشكلة بـ lock في الـ application memory مع وجود أكتر من سيرفر', 'Solving it with an in-memory application lock while running multiple servers')],
      },
      {
        q: t('إيه هو الـ N+1 problem وإزاي تكتشفه وتحله؟', 'What is the N+1 problem and how do you detect and fix it?'),
        a: t(
          "query واحدة تجيب N صف (مثلا 50 post)، وبعدين loop تعمل query لكل صف (author كل post) ⇒ 51 query. بيحصل غالبًا مع ORMs و lazy loading. الاكتشاف: query logging في dev، أدوات زي Laravel Debugbar أو `preventLazyLoading()`، أو APM بيوريك نفس الـ query بتتكرر. الحل: **eager loading** (`with('author')` في Eloquent، `include` في Prisma) اللي بتعمل `WHERE id IN (...)` واحدة، أو JOIN. في GraphQL: **DataLoader** بيعمل batching للـ IDs في نفس الـ tick.",
          'One query fetches N rows (e.g. 50 posts), then a loop issues a query per row (each post\'s author) => 51 queries. Common with ORMs and lazy loading. Detection: query logging in dev, tools like Laravel Debugbar or `preventLazyLoading()`, or an APM showing the same query repeated. Fix: **eager loading** (`with(\'author\')` in Eloquent, `include` in Prisma), which issues one `WHERE id IN (...)`, or a JOIN. In GraphQL: **DataLoader** batches IDs within the same tick.',
        ),
        level: 'junior',
        kind: 'debugging',
        followUps: [t('الـ eager loading ممكن يبقى أسوأ إمتى؟', 'When can eager loading be worse?')],
        mistakes: [t('الحل بـ cache بدل ما تصلح الـ query pattern', 'Fixing it with a cache instead of fixing the query pattern')],
      },
      {
        q: t('Offset pagination بطيء في الصفحات المتأخرة. ليه وإيه البديل؟', 'Offset pagination is slow on late pages. Why, and what is the alternative?'),
        a: t(
          "`LIMIT 20 OFFSET 100000` بيخلي الـ DB تقرا 100,020 صف وترمي 100,000. كمان لو صفوف اتضافت أثناء التصفح، اليوزر يشوف تكرار أو يفوّت صفوف. البديل **keyset (cursor) pagination**: `WHERE (created_at, id) < ($lastCreatedAt, $lastId) ORDER BY created_at DESC, id DESC LIMIT 20` مع index على `(created_at, id)` ⇒ ثابت السرعة مهما بعدت. الـ `id` كـ tie-breaker ضروري عشان الترتيب يبقى deterministic. العيب: مفيش \"روح لصفحة 57\" — وده عادة مقبول (infinite scroll).",
          '`LIMIT 20 OFFSET 100000` makes the DB read 100,020 rows and discard 100,000. Also, if rows are inserted while browsing, users see duplicates or miss rows. The alternative is **keyset (cursor) pagination**: `WHERE (created_at, id) < ($lastCreatedAt, $lastId) ORDER BY created_at DESC, id DESC LIMIT 20` with an index on `(created_at, id)` => constant speed however deep. The `id` tie-breaker is essential for deterministic ordering. Downside: no "jump to page 57" — usually acceptable (infinite scroll).',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تعمل encode للـ cursor للـ client؟', 'How do you encode the cursor for the client?')],
        mistakes: [t('cursor على `created_at` لوحده من غير tie-breaker', 'Cursoring on `created_at` alone without a tie-breaker')],
      },
      {
        q: t('إيه الـ deadlock وإزاي تمنعه؟', 'What is a deadlock and how do you prevent it?'),
        a: t(
          "Transaction A قافلة صف 1 ومستنية صف 2، و B قافلة صف 2 ومستنية صف 1. الـ DB بتكتشف الـ cycle وتلغي واحدة منهم (Postgres: `deadlock detected`). المنع: 1) **اقفل بترتيب ثابت** دايمًا (مثلا transfer بين حسابين: اقفل الأصغر id الأول). 2) خلي الـ transactions **قصيرة** ومتعملش network calls جواها. 3) indexes مناسبة عشان الـ UPDATE مايقفلش صفوف (أو gaps في MySQL) أكتر من اللازم. 4) في الكود: اعمل **retry** للـ transaction اللي اتلغت لأن الـ deadlocks مش ممكن تتمنع 100%.",
          'Transaction A holds row 1 and waits for row 2, while B holds row 2 and waits for row 1. The DB detects the cycle and aborts one (Postgres: `deadlock detected`). Prevention: 1) **Lock in a consistent order** (e.g. a transfer between two accounts: lock the lower id first). 2) Keep transactions **short**, with no network calls inside. 3) Proper indexes so UPDATEs do not lock more rows (or gaps in MySQL) than needed. 4) In code: **retry** the aborted transaction, since deadlocks cannot be eliminated 100%.',
        ),
        level: 'advanced',
        kind: 'debugging',
        code: { lang: 'sql', code: `BEGIN;
-- Always lock both accounts in ascending id order
SELECT id FROM accounts WHERE id IN (3, 9) ORDER BY id FOR UPDATE;
UPDATE accounts SET balance = balance - 500 WHERE id = 9;
UPDATE accounts SET balance = balance + 500 WHERE id = 3;
COMMIT;` },
        followUps: [t('الفرق بين deadlock و lock wait timeout؟', 'Difference between a deadlock and a lock wait timeout?')],
        mistakes: [t('استدعاء API خارجي جوه transaction مفتوحة', 'Calling an external API inside an open transaction')],
      },
    ],
    related: ['sql', 'db-design', 'db-basics', 'interview-prep-db-design', 'interview-prep-mongodb'],
    realWorld: [
      t('أغلب مشاكل الـ performance في تطبيقات الـ CRUD: N+1، index ناقص، و offset pagination على جداول كبيرة.', 'Most CRUD app performance problems: N+1, a missing index, and offset pagination on big tables.'),
      t('الـ oversell bugs في التجارة الإلكترونية غالبًا بتيجي من read-then-write في الكود بدل atomic update.', 'Oversell bugs in e-commerce usually come from read-then-write in code instead of an atomic update.'),
    ],
  },
];
export default lessons;
