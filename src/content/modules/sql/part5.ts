import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * Lessons 11+ of the SQL module. All examples use the "Souq El-Hara" dataset defined in part1.ts.
 * Order totals (SUM(quantity * unit_price)) used below:
 *   101 -> 310.00 (customer 1, delivered, 2026-10-02)
 *   102 -> 850.00 (customer 2, delivered, 2026-10-05)
 *   103 -> 1550.00 (customer 1, shipped, 2026-10-20)
 *   104 -> 136.50 (customer 3, cancelled, 2026-11-01)
 *   105 -> 920.00 (customer 4, pending, 2026-11-10)
 *   106 -> 250.00 (customer 2, delivered, 2026-11-12)
 */

/* ------------------------------------------------------------------ */
/* Lesson 11: CTEs and window functions                                */
/* ------------------------------------------------------------------ */
const ctesWindows: Lesson = {
  id: 'sql-ctes-window-functions',
  title: t('الـ CTEs والـ Window Functions', 'CTEs and Window Functions'),
  summary: t(
    'تكتب queries معقدة مقروءة بـ WITH، تمشي على شجرة بـ recursive CTE، وتحسب ranking و running totals و month-over-month من غير ما تفقد الصفوف.',
    'Write complex queries readably with WITH, walk trees with recursive CTEs, and compute rankings, running totals and month-over-month changes without collapsing rows.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  prerequisites: ['sql-aggregates-group-by', 'sql-subqueries'],
  objectives: [
    t('تقسم query كبيرة لخطوات بأسماء باستخدام CTEs', 'Break a large query into named steps with CTEs'),
    t('تكتب recursive CTE لشجرة categories أو org chart', 'Write a recursive CTE for a category tree or org chart'),
    t('تفرق بين GROUP BY والـ window function', 'Distinguish GROUP BY from a window function'),
    t('تستخدم ROW_NUMBER و RANK و DENSE_RANK و LAG و LEAD و SUM OVER', 'Use ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD and SUM OVER'),
    t('تفهم الـ frame وتتجنب فخ LAST_VALUE', 'Understand window frames and avoid the LAST_VALUE trap'),
  ],
  sections: [
    sec('cte-basics', t('الـ CTE: subquery ليها اسم', 'CTEs: a subquery with a name'), [
      p(
        "بص، الـ CTE (Common Table Expression) هو `WITH name AS (...)` قبل الـ SELECT. بيدّي اسم لنتيجة وسيطة، فبدل ما تقرا subquery جوه subquery جوه subquery، بتقرا خطوات من فوق لتحت زي الوصفة: \"الأول احسب إجمالي كل طلب، بعدين اجمع لكل عميل، بعدين فلتر\".",
        "A CTE (Common Table Expression) is a `WITH name AS (...)` placed before the SELECT. It names an intermediate result, so instead of reading a subquery inside a subquery inside a subquery you read top-down steps like a recipe: \"first compute each order's total, then sum per customer, then filter\".",
      ),
      code('sql', `
        WITH order_totals AS (
          SELECT o.id, o.customer_id, o.status, o.order_date,
                 SUM(oi.quantity * oi.unit_price) AS total
          FROM orders o
          JOIN order_items oi ON oi.order_id = o.id
          GROUP BY o.id, o.customer_id, o.status, o.order_date
        ),
        customer_spend AS (
          SELECT customer_id, COUNT(*) AS orders, SUM(total) AS spent
          FROM order_totals
          WHERE status <> 'cancelled'
          GROUP BY customer_id
        )
        SELECT c.name, cs.orders, cs.spent
        FROM customer_spend cs
        JOIN customers c ON c.id = cs.customer_id
        ORDER BY cs.spent DESC;
      `, {
        notes: [
          [1, 'الخطوة الأولى: إجمالي كل طلب. الاسم `order_totals` بقى زي جدول مؤقت تقدر تستخدمه تحت.', 'Step one: each order total. `order_totals` now acts like a temporary table usable below.'],
          [8, 'CTE تانية بتقرا من الأولى. الـ CTEs بتتفصل بـ comma و `WITH` بتتكتب مرة واحدة بس.', 'A second CTE reads from the first. CTEs are comma-separated and `WITH` is written once.'],
          [11, 'الطلب 104 (cancelled) بيتشال هنا، فـ Karim مش هيظهر.', 'Order 104 (cancelled) is excluded here, so Karim does not appear.'],
        ],
        output: `
          name         | orders | spent
          -------------+--------+---------
          Ahmed Hassan |      2 | 1860.00
          Mona Adel    |      2 | 1100.00
          Sara Fathy   |      1 |  920.00
        `,
      }),
      table(
        ['', 'Subquery', 'CTE', t('View', 'View')],
        [t('الاسم', 'Named'), t('لأ', 'No'), t('أيوه، جوه الـ query بس', 'Yes, inside one query'), t('أيوه، في الـ schema', 'Yes, in the schema')],
        [t('إعادة الاستخدام', 'Reuse'), t('تكرره بإيدك', 'Copy-paste'), t('أكتر من مرة في نفس الـ query', 'Several times in the same query'), t('من أي query', 'From any query')],
        [t('Recursion', 'Recursion'), t('لأ', 'No'), t('أيوه (WITH RECURSIVE)', 'Yes (WITH RECURSIVE)'), t('لأ (إلا لو جواها CTE)', 'No (unless it wraps one)')],
      ),
      version(
        "الـ CTEs والـ window functions موجودين في PostgreSQL من زمان (8.4+) وفي MySQL من **8.0** بس. لو شغال على MySQL 5.7 مش هتلاقيهم.",
        "CTEs and window functions have existed in PostgreSQL for ages (8.4+) but only since **MySQL 8.0**. On MySQL 5.7 they are not available.",
      ),
      info(
        "في PostgreSQL 12+ الـ CTE اللي بتتستخدم مرة واحدة بيتعملها inline والـ planner بيحسنها زي الـ subquery. قبل 12 كانت دايماً \"optimization fence\" بتتحسب لوحدها. تقدر تتحكم بـ `WITH x AS MATERIALIZED (...)` أو `NOT MATERIALIZED`.",
        "In PostgreSQL 12+ a CTE referenced once is inlined and optimized like a subquery. Before 12 it was always an \"optimization fence\" computed on its own. You can control it with `WITH x AS MATERIALIZED (...)` or `NOT MATERIALIZED`.",
      ),
    ]),
    sec('recursive', t('الـ Recursive CTE: شجرة الأقسام', 'Recursive CTEs: walking a category tree'), [
      p(
        "عندك أقسام متداخلة: \"إلكترونيات > أجهزة مطبخ > غلايات\". كل قسم عنده `parent_id`. عايز الـ breadcrumb كامل لكل قسم. الـ recursive CTE ليه جزئين: **anchor** (نقطة البداية) و**recursive part** بيعمل join على نفسه لحد ما ميرجعش صفوف جديدة.",
        "You have nested categories: \"Electronics > Kitchen Appliances > Kettles\". Each has a `parent_id`. You want the full breadcrumb for each. A recursive CTE has two parts: an **anchor** (the starting rows) and a **recursive part** that joins to itself until it produces no new rows.",
      ),
      code('sql', `
        CREATE TABLE categories (id int PRIMARY KEY, name text, parent_id int REFERENCES categories(id));
        INSERT INTO categories VALUES
          (1, 'Electronics', NULL), (2, 'Kitchen', 1), (3, 'Kettles', 2),
          (4, 'Blenders', 2), (5, 'Grocery', NULL), (6, 'Rice', 5);

        WITH RECURSIVE tree AS (
          SELECT id, name, parent_id, name::text AS path, 1 AS depth
          FROM categories
          WHERE parent_id IS NULL
          UNION ALL
          SELECT c.id, c.name, c.parent_id, t.path || ' > ' || c.name, t.depth + 1
          FROM categories c
          JOIN tree t ON c.parent_id = t.id
        )
        SELECT id, path, depth FROM tree ORDER BY path;
      `, {
        notes: [
          ['7-9', 'الـ anchor: الأقسام الجذرية اللي ملهاش أب.', 'The anchor: root categories with no parent.'],
          [10, '`UNION ALL` بيلزق نتيجة كل لفة على اللي قبلها.', '`UNION ALL` appends each iteration to the previous result.'],
          ['11-13', 'الجزء الـ recursive: هات الأولاد بتوع الصفوف اللي لسه طالعة في اللفة اللي فاتت.', 'The recursive part: fetch children of the rows produced in the previous iteration.'],
        ],
        output: `
          id | path                             | depth
          ---+----------------------------------+------
           1 | Electronics                      |     1
           2 | Electronics > Kitchen            |     2
           4 | Electronics > Kitchen > Blenders |     3
           3 | Electronics > Kitchen > Kettles  |     3
           5 | Grocery                          |     1
           6 | Grocery > Rice                   |     2
        `,
      }),
      diagram(`
        flowchart LR
          A["Anchor: roots 1, 5"] --> B["Iteration 1: children 2, 6"]
          B --> C["Iteration 2: children 3, 4"]
          C --> D["Iteration 3: no rows, stop"]
      `, t('كل لفة بتشتغل بس على الصفوف اللي اتولدت في اللفة اللي قبلها', 'Each iteration works only on the rows produced by the previous one')),
      warn(
        "لو الداتا فيها cycle (قسم أبوه حفيده بالغلط)، الـ recursion مش هتقف. حط حد زي `WHERE t.depth < 20`، أو في PostgreSQL 14+ استخدم `CYCLE id SET is_cycle USING path_ids`.",
        "If the data contains a cycle (a category whose parent is its own grandchild by mistake), recursion never stops. Add a guard like `WHERE t.depth < 20`, or in PostgreSQL 14+ use `CYCLE id SET is_cycle USING path_ids`.",
      ),
      tip(
        "الـ recursive CTE مفيد كمان تولّد بيه سلسلة تواريخ عشان تملا الأيام اللي مفيهاش مبيعات (في MySQL بالذات، لأن PostgreSQL عنده `generate_series`).",
        "Recursive CTEs are also handy for generating a date series to fill days with no sales (especially in MySQL; PostgreSQL has `generate_series`).",
      ),
    ]),
    sec('window-vs-group', t('الـ Window function مقابل GROUP BY', 'Window functions vs GROUP BY'), [
      p(
        "الـ GROUP BY بيـ\"كبس\" الصفوف: 6 طلبات تبقى 4 صفوف عملاء. الـ window function بتحسب نفس الـ aggregates **وتسيب كل صف زي ما هو**. زي ما تكون واقف في الطابور وعارف مكانك (الـ rank) ومجموع اللي قدامك، من غير ما الطابور يختفي.",
        "GROUP BY collapses rows: 6 orders become 4 customer rows. A window function computes the same aggregates **while keeping every row**. Like standing in a queue knowing your position (the rank) and the total ahead of you, without the queue disappearing.",
      ),
      code('sql', `
        WITH order_totals AS (
          SELECT o.id, o.customer_id, o.order_date, SUM(oi.quantity * oi.unit_price) AS total
          FROM orders o JOIN order_items oi ON oi.order_id = o.id
          GROUP BY o.id, o.customer_id, o.order_date
        )
        SELECT id, customer_id, order_date, total,
               ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS nth_order,
               SUM(total)   OVER (PARTITION BY customer_id ORDER BY order_date) AS running_total,
               ROUND(100.0 * total / SUM(total) OVER (), 1)                    AS pct_of_all
        FROM order_totals
        ORDER BY customer_id, order_date;
      `, {
        notes: [
          [7, '`PARTITION BY` = اعمل \"group\" لكل عميل لوحده، و `ORDER BY` جوه الـ OVER بيحدد الترتيب جوه المجموعة.', '`PARTITION BY` = a separate \"group\" per customer; the `ORDER BY` inside OVER sets the order within it.'],
          [8, 'مع `ORDER BY`، الـ SUM بيبقى running total: من أول المجموعة لحد الصف الحالي.', 'With `ORDER BY`, SUM becomes a running total: from the partition start to the current row.'],
          [9, '`OVER ()` فاضي = الـ window هي كل الصفوف. الإجمالي الكلي 4016.50.', 'Empty `OVER ()` = the window is all rows. The grand total is 4016.50.'],
        ],
        output: `
          id  | customer_id | order_date | total   | nth_order | running_total | pct_of_all
          ----+-------------+------------+---------+-----------+---------------+-----------
          101 |           1 | 2026-10-02 |  310.00 |         1 |        310.00 |        7.7
          103 |           1 | 2026-10-20 | 1550.00 |         2 |       1860.00 |       38.6
          102 |           2 | 2026-10-05 |  850.00 |         1 |        850.00 |       21.2
          106 |           2 | 2026-11-12 |  250.00 |         2 |       1100.00 |        6.2
          104 |           3 | 2026-11-01 |  136.50 |         1 |        136.50 |        3.4
          105 |           4 | 2026-11-10 |  920.00 |         1 |        920.00 |       22.9
        `,
      }),
      diagram(`
        flowchart TB
          subgraph P1["PARTITION customer_id = 1"]
            R1["101: 310, running 310"] --> R2["103: 1550, running 1860"]
          end
          subgraph P2["PARTITION customer_id = 2"]
            R3["102: 850, running 850"] --> R4["106: 250, running 1100"]
          end
      `, t('كل partition ليها ترتيبها وحساباتها، والصفوف كلها بتفضل موجودة', 'Each partition has its own ordering and computations, and every row survives')),
      info(
        "الـ window functions بتتنفذ **بعد** WHERE و GROUP BY و HAVING وقبل ORDER BY و LIMIT. عشان كده مينفعش تكتب `WHERE ROW_NUMBER() OVER (...) = 1`؛ لازم تلفها في CTE أو subquery الأول.",
        "Window functions run **after** WHERE, GROUP BY and HAVING, and before ORDER BY and LIMIT. That is why `WHERE ROW_NUMBER() OVER (...) = 1` is illegal; wrap it in a CTE or subquery first.",
      ),
    ]),
    sec('ranking', t('الـ Ranking و Top-N لكل مجموعة', 'Ranking and top-N per group'), [
      p(
        "أشهر سؤال interview: \"هات أغلى 2 منتجات في كل category\". الـ LIMIT لوحده مش هينفع لأنه على النتيجة كلها. الحل: رقّم جوه كل category وبعدين فلتر.",
        "The classic interview question: \"get the 2 most expensive products in each category\". LIMIT alone fails because it applies to the whole result. Solution: number rows within each category, then filter.",
      ),
      code('sql', `
        WITH ranked AS (
          SELECT category, name, price,
                 ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC) AS rn
          FROM products
        )
        SELECT category, name, price, rn
        FROM ranked
        WHERE rn <= 2
        ORDER BY category, rn;
      `, {
        notes: [
          [3, 'الترقيم بيبدأ من 1 تاني في كل category. الـ NULL category بتبقى partition لوحدها.', 'Numbering restarts at 1 in each category. The NULL category forms its own partition.'],
          [7, 'الفلترة على `rn` لازم تبقى برا الـ CTE.', 'Filtering on `rn` must happen outside the CTE.'],
        ],
        output: `
          category   | name             | price   | rn
          -----------+------------------+---------+---
          Appliances | Blender          | 1500.00 |  1
          Appliances | Electric Kettle  |  850.00 |  2
          Grocery    | Basmati Rice 5kg |  210.00 |  1
          Grocery    | Koshary Mix      |   45.50 |  2
          NULL       | Gift Card        |  500.00 |  1
        `,
      }),
      h('ROW_NUMBER و RANK و DENSE_RANK مع التعادل', 'ROW_NUMBER, RANK and DENSE_RANK with ties'),
      code('sql', `
        SELECT student, score,
               ROW_NUMBER() OVER (ORDER BY score DESC) AS row_number,
               RANK()       OVER (ORDER BY score DESC) AS rank,
               DENSE_RANK() OVER (ORDER BY score DESC) AS dense_rank
        FROM (VALUES ('Ali', 95), ('Nour', 90), ('Hany', 90), ('Dina', 85)) AS s(student, score);
      `, {
        output: `
          student | score | row_number | rank | dense_rank
          --------+-------+------------+------+-----------
          Ali     |    95 |          1 |    1 |          1
          Nour    |    90 |          2 |    2 |          2
          Hany    |    90 |          3 |    2 |          2
          Dina    |    85 |          4 |    4 |          3
        `,
      }),
      table(
        [t('الدالة', 'Function'), t('مع التعادل', 'On ties'), t('استخدامها', 'Use it for')],
        ['ROW_NUMBER', t('أرقام مختلفة (الترتيب بين المتعادلين عشوائي)', 'Distinct numbers (tie order arbitrary)'), t('Top-N بالظبط، dedup', 'Exact top-N, deduplication')],
        ['RANK', t('نفس الرقم، وبعدين قفزة (1,2,2,4)', 'Same number, then a gap (1,2,2,4)'), t('ترتيب مسابقات', 'Competition rankings')],
        ['DENSE_RANK', t('نفس الرقم من غير قفزة (1,2,2,3)', 'Same number, no gap (1,2,2,3)'), t('\"تاني أعلى مرتب\"', '\"Second highest salary\"')],
        ['NTILE(4)', t('بيقسم لـ 4 مجموعات متساوية', 'Splits into 4 equal buckets'), t('Quartiles، تقسيم العملاء', 'Quartiles, customer segmentation')],
      ),
      mistake(
        "`ROW_NUMBER() OVER (ORDER BY price)` من غير عمود يكسر التعادل = نتايج بتتغير بين run والتاني. ضيف عمود unique: `ORDER BY price DESC, id`.",
        "`ROW_NUMBER() OVER (ORDER BY price)` without a tie-breaker gives results that change between runs. Add a unique column: `ORDER BY price DESC, id`.",
      ),
      tip(
        "Dedup بـ ROW_NUMBER: `DELETE FROM t WHERE id IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) rn FROM t) x WHERE rn > 1)` بيسيب أقدم صف لكل email ويمسح الباقي.",
        "Dedup with ROW_NUMBER: `DELETE FROM t WHERE id IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY email ORDER BY id) rn FROM t) x WHERE rn > 1)` keeps the oldest row per email and deletes the rest.",
      ),
    ]),
    sec('lag-lead', t('LAG و LEAD: مقارنة بالصف اللي قبله', 'LAG and LEAD: comparing to neighbouring rows'), [
      p(
        "المدير عايز \"المبيعات الشهرية ونسبة التغيير عن الشهر اللي فات\". من غير window functions كنت هتعمل self-join معقد. `LAG(x)` بيرجع قيمة x من الصف اللي قبل، و `LEAD(x)` من اللي بعد.",
        "The manager wants \"monthly revenue and the change versus last month\". Without window functions you would write a messy self-join. `LAG(x)` returns x from the previous row and `LEAD(x)` from the next.",
      ),
      code('sql', `
        WITH monthly AS (
          SELECT date_trunc('month', o.order_date)::date AS month,
                 SUM(oi.quantity * oi.unit_price)        AS revenue
          FROM orders o JOIN order_items oi ON oi.order_id = o.id
          WHERE o.status <> 'cancelled'
          GROUP BY 1
        )
        SELECT month, revenue,
               LAG(revenue) OVER (ORDER BY month) AS prev_revenue,
               ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
                     / LAG(revenue) OVER (ORDER BY month), 2) AS change_pct
        FROM monthly
        ORDER BY month;
      `, {
        notes: [
          [2, '`date_trunc` في PostgreSQL. في MySQL: `DATE_FORMAT(order_date, \'%Y-%m-01\')`.', '`date_trunc` is PostgreSQL. In MySQL: `DATE_FORMAT(order_date, \'%Y-%m-01\')`.'],
          [9, 'أول شهر ملهوش شهر قبله، فالـ LAG بيرجع NULL والنسبة NULL.', 'The first month has no predecessor, so LAG returns NULL and so does the percentage.'],
        ],
        output: `
          month      | revenue | prev_revenue | change_pct
          -----------+---------+--------------+-----------
          2026-10-01 | 2710.00 |         NULL |       NULL
          2026-11-01 | 1170.00 |      2710.00 |     -56.83
        `,
      }),
      tip(
        "لو بتكرر نفس الـ OVER (...) كذا مرة، سمّيه: `... OVER w FROM monthly WINDOW w AS (ORDER BY month)`. موجود في PostgreSQL و MySQL 8.",
        "If you repeat the same OVER (...) several times, name it: `... OVER w FROM monthly WINDOW w AS (ORDER BY month)`. Supported in PostgreSQL and MySQL 8.",
      ),
    ]),
    sec('frames', t('الـ Frame: أنهي صفوف داخلة في الحساب؟', 'Frames: which rows are in the calculation?'), [
      p(
        "جوه كل partition، الـ **frame** هو الصفوف اللي الـ aggregate بيشوفها للصف الحالي. لو كتبت `ORDER BY` من غير frame، الـ default هو `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`، وده سبب الـ running total.",
        "Inside each partition, the **frame** is the set of rows the aggregate sees for the current row. With `ORDER BY` and no explicit frame the default is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, which is why you get a running total.",
      ),
      code('sql', `
        -- 7-day moving average of daily revenue
        SELECT day, revenue,
               AVG(revenue) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS avg_7d
        FROM daily_revenue;

        -- The LAST_VALUE trap
        SELECT name, price,
               LAST_VALUE(name) OVER (ORDER BY price)                    AS wrong,
               LAST_VALUE(name) OVER (ORDER BY price
                 ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS right_one
        FROM products;
      `, {
        notes: [
          [3, '`ROWS` = عدد صفوف فعلي. 6 قبل + الحالي = 7 أيام (لو مفيش أيام ناقصة).', '`ROWS` = a physical row count. 6 preceding + current = 7 days (assuming no missing days).'],
          [8, 'الـ default frame بيقف عند الصف الحالي، فالـ \"آخر قيمة\" هي الصف نفسه. غلط شائع جداً.', 'The default frame ends at the current row, so the \"last value\" is the row itself. A very common bug.'],
          [9, 'وسّع الـ frame لآخر الـ partition عشان تاخد الأغلى فعلاً (Blender).', 'Extend the frame to the end of the partition to get the actual most expensive (Blender).'],
        ],
      }),
      table(
        [t('الـ Frame', 'Frame'), t('المعنى', 'Meaning')],
        ['ROWS BETWEEN 2 PRECEDING AND CURRENT ROW', t('آخر 3 صفوف فعلية', 'The last 3 physical rows')],
        ['RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW', t('الـ default؛ الصفوف المتعادلة في الـ ORDER BY بتتحسب مع بعض', 'The default; peer rows tied on ORDER BY are included together')],
        ["RANGE BETWEEN INTERVAL '7 days' PRECEDING AND CURRENT ROW", t('بالقيمة مش بالعدد؛ بيتعامل صح مع الأيام الناقصة (PG 11+)', 'By value, not count; handles missing days correctly (PG 11+)')],
        ['ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING', t('الـ partition كلها', 'The whole partition')],
      ),
      warn(
        "الـ RANGE الـ default مع تواريخ متكررة بيدّي running total \"بيقفز\": طلبين في نفس اليوم هياخدوا نفس الرقم. لو عايز running total صف بصف استخدم `ROWS`.",
        "The default RANGE with duplicate dates produces a \"jumping\" running total: two orders on the same day get the same value. Use `ROWS` for a strict row-by-row total.",
      ),
    ]),
    sec('performance', t('الأداء وأفضل الممارسات', 'Performance and best practices'), [
      ul(
        ["كل `OVER (PARTITION BY a ORDER BY b)` محتاج sort. index على `(a, b)` ممكن يخلي الداتابيز تقرا الصفوف مترتبة من غير sort.", "Each `OVER (PARTITION BY a ORDER BY b)` needs a sort. An index on `(a, b)` can let the database read rows pre-sorted and skip it."],
        ["الـ window functions بتشتغل على الصفوف بعد الـ WHERE. فلتر بدري عشان الـ sort يبقى على داتا أقل.", "Window functions operate on rows after WHERE. Filter early so the sort handles less data."],
        ["Top-1 لكل مجموعة في PostgreSQL ممكن يتكتب أسرع بـ `DISTINCT ON (customer_id) ... ORDER BY customer_id, order_date DESC`، أو بـ `LATERAL` مع index.", "Top-1 per group in PostgreSQL can be faster with `DISTINCT ON (customer_id) ... ORDER BY customer_id, order_date DESC`, or a `LATERAL` join backed by an index."],
        ["اتأكد بـ `EXPLAIN` إن مفيش `Sort` ضخم على ملايين الصفوف ([[sql-indexes-explain]]).", "Use `EXPLAIN` to make sure there is no huge `Sort` over millions of rows ([[sql-indexes-explain]])."],
      ),
      best(
        "اكتب الـ reports المعقدة كسلسلة CTEs بأسماء واضحة (`order_totals`، `monthly`، `ranked`). الـ query بتبقى قابلة للمراجعة في الـ code review وسهل تختبر كل خطوة لوحدها.",
        "Write complex reports as a chain of clearly named CTEs (`order_totals`, `monthly`, `ranked`). The query becomes reviewable in code review and each step can be tested on its own.",
      ),
      mistake(
        "إنك تجيب كل الطلبات للـ Node.js وتحسب الـ running total والـ ranking في loop. الداتابيز بتعملها في query واحدة على الـ server وبتوفر نقل آلاف الصفوف.",
        "Fetching all orders into Node.js and computing running totals and rankings in a loop. The database does it in one query on the server and saves transferring thousands of rows.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الفرق الأساسي بين `SUM(x) ... GROUP BY` و `SUM(x) OVER (PARTITION BY ...)`؟', 'What is the key difference between `SUM(x) ... GROUP BY` and `SUM(x) OVER (PARTITION BY ...)`?'),
      options: [t('مفيش فرق', 'None'), t('الـ window بتحتفظ بكل الصفوف', 'The window version keeps every row'), t('الـ GROUP BY أسرع دايماً', 'GROUP BY is always faster'), t('الـ window مش بتقبل ORDER BY', 'Windows cannot take ORDER BY')],
      answer: 1,
      explanation: t('الـ GROUP BY بيكبس الصفوف لصف لكل مجموعة؛ الـ window بتضيف عمود محسوب لكل صف.', 'GROUP BY collapses rows to one per group; a window adds a computed column to every row.'),
      difficulty: 'intermediate',
    },
    {
      q: t('درجات 100, 90, 90, 80. الـ DENSE_RANK للـ 80 كام؟', 'Scores 100, 90, 90, 80. What is DENSE_RANK of 80?'),
      options: ['2', '3', '4', '1'],
      answer: 1,
      explanation: t('DENSE_RANK من غير قفزات: 1, 2, 2, 3. الـ RANK كانت هتبقى 4.', 'DENSE_RANK has no gaps: 1, 2, 2, 3. RANK would give 4.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `WHERE ROW_NUMBER() OVER (...) <= 3` بيدّي error؟', 'Why does `WHERE ROW_NUMBER() OVER (...) <= 3` raise an error?'),
      options: [t('ROW_NUMBER محتاج PARTITION', 'ROW_NUMBER requires PARTITION'), t('الـ window functions بتتحسب بعد WHERE', 'Window functions are evaluated after WHERE'), t('لازم HAVING', 'You need HAVING'), t('مش مدعوم في PostgreSQL', 'Unsupported in PostgreSQL')],
      answer: 1,
      explanation: t('لفها في CTE أو subquery وفلتر برا.', 'Wrap it in a CTE or subquery and filter outside.'),
      difficulty: 'advanced',
    },
    {
      q: t('`LAST_VALUE(name) OVER (ORDER BY price)` بيرجع إيه؟', 'What does `LAST_VALUE(name) OVER (ORDER BY price)` return?'),
      options: [t('أغلى منتج دايماً', 'Always the most expensive product'), t('غالباً الصف الحالي نفسه بسبب الـ default frame', 'Usually the current row itself, due to the default frame'), t('NULL', 'NULL'), t('Error', 'An error')],
      answer: 1,
      explanation: t('الـ frame الـ default بيقف عند CURRENT ROW. وسعه لـ UNBOUNDED FOLLOWING.', 'The default frame ends at CURRENT ROW. Extend it to UNBOUNDED FOLLOWING.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('آخر طلب لكل عميل', 'Latest order per customer'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب query بترجع لكل عميل اسمه وآخر طلب ليه (id و order_date و status).', 'Return each customer name with their latest order (id, order_date, status).'),
        t('العملاء اللي ملهمش طلبات (Omar) يظهروا بـ NULL.', 'Customers with no orders (Omar) appear with NULLs.'),
      ],
      hints: [t('ROW_NUMBER مع PARTITION BY customer_id ORDER BY order_date DESC، وبعدين LEFT JOIN.', 'ROW_NUMBER partitioned by customer_id ordered by order_date DESC, then a LEFT JOIN.')],
      expected: t('Ahmed → 103, Mona → 106, Karim → 104, Sara → 105, Omar → NULL', 'Ahmed → 103, Mona → 106, Karim → 104, Sara → 105, Omar → NULL'),
      solution: {
        lang: 'sql',
        code: `WITH latest AS (
  SELECT id, customer_id, order_date, status,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC, id DESC) AS rn
  FROM orders
)
SELECT c.name, l.id AS order_id, l.order_date, l.status
FROM customers c
LEFT JOIN latest l ON l.customer_id = c.id AND l.rn = 1
ORDER BY c.id;`,
      },
      explanation: t(
        'الشرط `l.rn = 1` لازم يبقى في الـ ON مش الـ WHERE، وإلا الـ LEFT JOIN هيتحول INNER وعمر هيختفي. الـ `id DESC` بيكسر التعادل لو طلبين في نفس اليوم.',
        'The `l.rn = 1` condition must be in ON, not WHERE, otherwise the LEFT JOIN becomes INNER and Omar disappears. `id DESC` breaks ties for two orders on the same day.',
      ),
    },
    {
      title: t('Streak أيام الدخول', 'Login streaks'),
      difficulty: 'advanced',
      requirements: [
        t('عندك `logins(user_id, day date)` صف لكل يوم دخول. احسب أطول streak أيام متتالية لكل user.', 'Given `logins(user_id, day date)` with one row per login day, compute each user\'s longest streak of consecutive days.'),
      ],
      hints: [t('الفرق بين اليوم و ROW_NUMBER ثابت جوه أي streak (gaps and islands).', 'The difference between the day and ROW_NUMBER is constant within a streak (gaps and islands).')],
      solution: {
        lang: 'sql',
        code: `WITH numbered AS (
  SELECT user_id, day,
         day - (ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY day))::int AS grp
  FROM logins
),
streaks AS (
  SELECT user_id, grp, COUNT(*) AS len
  FROM numbered
  GROUP BY user_id, grp
)
SELECT user_id, MAX(len) AS longest_streak
FROM streaks
GROUP BY user_id;`,
      },
      explanation: t(
        'لو الأيام 1،2،3 والأرقام 1،2،3، الفرق ثابت. لما ييجي يوم بعد فجوة الفرق بيتغير فبيبدأ \"island\" جديد. بعدين بنعد كل island وناخد الأكبر.',
        'If days are 1,2,3 and row numbers 1,2,3, the difference is constant. After a gap the difference changes, starting a new \"island\". Then we count each island and take the largest.',
      ),
    },
  ],
  interview: [
    {
      q: t('هات تاني أعلى مرتب في كل قسم.', 'Get the second highest salary in each department.'),
      a: t(
        'بستخدم `DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC)` في CTE وأفلتر `= 2`. اخترت DENSE_RANK عشان لو اتنين متعادلين على الأعلى، \"التاني\" يبقى المرتب اللي بعدهم مش نفس المرتب. وبوضح للـ interviewer إن ده قرار business: لو قصده \"تاني شخص\" يبقى ROW_NUMBER.',
        'I use `DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC)` in a CTE and filter `= 2`. I chose DENSE_RANK so that if two people tie for the top, \"second\" means the next distinct salary. I would clarify with the interviewer: if they mean \"the second person\", it is ROW_NUMBER.',
      ),
      level: 'mid',
      kind: 'coding',
      code: {
        lang: 'sql',
        code: `WITH r AS (
  SELECT dept_id, name, salary,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr
  FROM employees
)
SELECT dept_id, name, salary FROM r WHERE dr = 2;`,
      },
      followUps: [t('لو قسم فيه موظف واحد بس؟', 'What if a department has only one employee?')],
      mistakes: [t('استخدام `LIMIT 1 OFFSET 1` اللي بيشتغل على الجدول كله مش لكل قسم.', 'Using `LIMIT 1 OFFSET 1`, which works on the whole table, not per department.')],
    },
    {
      q: t('إمتى تستخدم CTE وإمتى temp table؟', 'When would you use a CTE versus a temporary table?'),
      a: t(
        'الـ CTE لتنظيم query واحدة وبيعيش جواها بس. الـ temp table لما النتيجة الوسيطة كبيرة وهستخدمها في كذا query، أو محتاج أعمل عليها index أو `ANALYZE` عشان الـ planner ياخد إحصائيات صح.',
        'A CTE organizes a single query and lives only inside it. A temp table fits when the intermediate result is large and used by several queries, or when I need to index or `ANALYZE` it so the planner has correct statistics.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('اشرح الـ gaps and islands problem.', 'Explain the gaps-and-islands problem.'),
      a: t(
        'إنك تلاقي مجموعات صفوف متتالية (islands) مفصولة بفجوات، زي streaks أو فترات تشغيل server. الحل الكلاسيكي: اطرح ROW_NUMBER من القيمة المتسلسلة؛ الناتج ثابت جوه الـ island، فتعمل GROUP BY عليه.',
        'Finding runs of consecutive rows (islands) separated by gaps, such as streaks or server uptime periods. The classic solution: subtract ROW_NUMBER from the sequential value; the result is constant within an island, so you GROUP BY it.',
      ),
      level: 'advanced',
      kind: 'coding',
    },
  ],
  related: ['sql-aggregates-group-by', 'sql-subqueries', 'sql-indexes-explain', 'db-design-query-optimization'],
  realWorld: [
    t('Dashboards المبيعات: month-over-month و running totals و moving averages كلها window functions.', 'Sales dashboards: month-over-month, running totals and moving averages are all window functions.'),
    t('Leaderboards في الألعاب وتطبيقات التعليم بتستخدم RANK و DENSE_RANK.', 'Leaderboards in games and learning apps use RANK and DENSE_RANK.'),
    t('Comments متداخلة وشجرة الأقسام في المتاجر بتتقرا بـ recursive CTE.', 'Threaded comments and store category trees are read with recursive CTEs.'),
  ],
};

const lessons: Lesson[] = [ctesWindows];
export default lessons;
