import { t, p, h, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * Lessons 3–5 of the SQL module. All examples use the "Souq El-Hara" dataset defined in part1.ts
 * (customers, products, orders, order_items). Order totals for reference:
 * 101 = 310.00, 102 = 850.00, 103 = 1550.00, 104 = 136.50 (cancelled), 105 = 920.00, 106 = 250.00.
 */

/* ------------------------------------------------------------------ */
/* Lesson 3: Aggregates, GROUP BY, HAVING                              */
/* ------------------------------------------------------------------ */
const aggregates: Lesson = {
  id: 'sql-aggregates-group-by',
  title: t('الـ Aggregates و GROUP BY و HAVING', 'Aggregates, GROUP BY and HAVING'),
  summary: t(
    'إزاي تحوّل آلاف الصفوف لأرقام مفيدة: COUNT و SUM و AVG، التجميع بـ GROUP BY، الفلترة بعد التجميع بـ HAVING، والـ conditional aggregation.',
    'Turn thousands of rows into useful numbers: COUNT, SUM, AVG, grouping with GROUP BY, filtering groups with HAVING, and conditional aggregation.',
  ),
  difficulty: 'beginner',
  minutes: 20,
  prerequisites: ['sql-select-basics'],
  objectives: [
    t('تستخدم COUNT(*) و COUNT(col) و COUNT(DISTINCT) وتعرف الفرق بينهم مع الـ NULL', 'Use COUNT(*), COUNT(col) and COUNT(DISTINCT) and know how each treats NULL'),
    t('تجمّع الصفوف بـ GROUP BY وتفهم قاعدة "كل عمود في الـ SELECT لازم يبقى متجمّع أو في الـ GROUP BY"', 'Group rows with GROUP BY and understand the "every selected column must be aggregated or grouped" rule'),
    t('تفرق بين WHERE و HAVING من ناحية التوقيت والأداء', 'Distinguish WHERE from HAVING in timing and performance'),
    t('تكتب تقارير بالـ conditional aggregation (CASE جوه SUM و FILTER)', 'Write reports with conditional aggregation (CASE inside SUM, and FILTER)'),
  ],
  sections: [
    sec('what-are-aggregates', t('يعني إيه Aggregate function؟', 'What is an aggregate function?'), [
      p(
        "بص، لحد دلوقتي كل query كتبناها كانت بترجع صف لكل صف في الجدول. بس صاحب المتجر مش عايز يشوف 6 طلبات؛ هو عايز يعرف \"كسبنا كام الشهر ده؟\" أو \"كام عميل من القاهرة؟\". الـ **aggregate function** بتاخد مجموعة صفوف وترجّع **قيمة واحدة**. أشهرهم: `COUNT`، `SUM`، `AVG`، `MIN`، `MAX`.",
        "So far every query returned one row per table row. A shop owner does not want to see six orders though; they want \"how much did we make this month?\" or \"how many customers are in Cairo?\". An **aggregate function** takes a set of rows and returns **a single value**. The most common are `COUNT`, `SUM`, `AVG`, `MIN` and `MAX`.",
      ),
      code('sql', `
        SELECT COUNT(*)             AS all_customers,
               COUNT(email)         AS with_email,
               COUNT(DISTINCT city) AS distinct_cities
        FROM customers;
      `, {
        notes: [
          [1, '`COUNT(*)` بيعد الصفوف نفسها، مش بيبص على أي عمود، فالـ NULL مش بتفرق.', '`COUNT(*)` counts rows themselves without looking at any column, so NULLs do not matter.'],
          [2, '`COUNT(email)` بيعد القيم اللي مش NULL بس، فـ Karim مش محسوب.', '`COUNT(email)` counts only non-NULL values, so Karim is excluded.'],
          [3, 'بيشيل التكرار الأول: Cairo موجودة مرتين بس بتتعد مرة.', 'Removes duplicates first: Cairo appears twice but counts once.'],
        ],
        output: `
          all_customers | with_email | distinct_cities
          --------------+------------+----------------
                      5 |          4 |               4
        `,
      }),
      h('الـ NULL والـ aggregates', 'NULL and aggregates'),
      p(
        "قاعدة مهمة جداً: **كل الـ aggregates بتتجاهل الـ NULL ماعدا `COUNT(*)`**. ده بيعمل فرق ضخم في `AVG`. في جدول `orders` فيه 3 طلبات الـ discount بتاعهم NULL. لو عملت `AVG(discount)` هتقسم على 3 بس مش على 6، والرقم هيطلع ضعف اللي إنت متوقعه.",
        "A crucial rule: **every aggregate ignores NULL except `COUNT(*)`**. This matters a lot for `AVG`. Three orders have a NULL discount. `AVG(discount)` divides by 3, not 6, so the number is double what you might expect.",
      ),
      code('sql', `
        SELECT COUNT(*)                   AS orders,
               COUNT(discount)            AS with_discount,
               SUM(discount)              AS total_discount,
               AVG(discount)              AS avg_ignoring_null,
               AVG(COALESCE(discount, 0)) AS avg_null_as_zero
        FROM orders;
      `, {
        notes: [
          [4, 'بيجمع 20 + 50 + 0 ويقسم على 3 (الصفوف اللي مش NULL).', 'Sums 20 + 50 + 0 and divides by 3 (the non-NULL rows).'],
          [5, '`COALESCE` بيحوّل الـ NULL لصفر فالقسمة بتبقى على 6.', '`COALESCE` turns NULL into zero so the division is by 6.'],
        ],
        output: `
          orders | with_discount | total_discount | avg_ignoring_null | avg_null_as_zero
          -------+---------------+----------------+-------------------+-----------------
               6 |             3 |          70.00 |             23.33 |            11.67
        `,
      }),
      warn(
        "`SUM` على صفر صفوف بيرجّع **NULL** مش 0. لو بتعرض \"إجمالي مبيعات النهارده\" وماحدش طلب، هيظهر NULL في الـ API. استخدم `COALESCE(SUM(x), 0)`.",
        "`SUM` over zero rows returns **NULL**, not 0. If you display \"today's sales\" and nobody ordered, your API will return null. Use `COALESCE(SUM(x), 0)`.",
      ),
    ]),
    sec('group-by', t('GROUP BY: قسّم الصفوف لمجموعات', 'GROUP BY: split rows into buckets'),
      [
        p(
          "الـ `GROUP BY` بيقسّم الصفوف لـ **buckets** حسب قيمة عمود (أو أكتر)، وبعدين الـ aggregate بيشتغل على كل bucket لوحده. فكر فيها زي الكاشير في آخر اليوم: بيقسم الفواتير أكوام حسب القسم (بقالة، أجهزة) وبعدين يعد كل كومة.",
          "`GROUP BY` splits rows into **buckets** by the value of one or more columns, then the aggregate runs on each bucket separately. Think of a cashier at closing time: they split the receipts into piles by department (grocery, appliances) and then total each pile.",
        ),
        diagram(t(`
          flowchart LR
            A["6 صفوف products"] --> B{"GROUP BY category"}
            B --> G1["Grocery: 3 صفوف"]
            B --> G2["Appliances: 2 صفوف"]
            B --> G3["NULL: صف واحد"]
            G1 --> R1["COUNT=3, AVG=93.50"]
            G2 --> R2["COUNT=2, AVG=1175.00"]
            G3 --> R3["COUNT=1, AVG=500.00"]
        `, `
          flowchart LR
            A["6 product rows"] --> B{"GROUP BY category"}
            B --> G1["Grocery: 3 rows"]
            B --> G2["Appliances: 2 rows"]
            B --> G3["NULL: 1 row"]
            G1 --> R1["COUNT=3, AVG=93.50"]
            G2 --> R2["COUNT=2, AVG=1175.00"]
            G3 --> R3["COUNT=1, AVG=500.00"]
        `), t('كل bucket بيطلع منه صف واحد في النتيجة.', 'Each bucket produces exactly one output row.')),
        code('sql', `
          SELECT category,
                 COUNT(*)   AS products,
                 MIN(price) AS cheapest,
                 MAX(price) AS priciest,
                 ROUND(AVG(price), 2) AS avg_price
          FROM products
          GROUP BY category
          ORDER BY products DESC;
        `, {
          notes: [
            [1, '`category` مسموح في الـ SELECT عشان هو نفسه الـ grouping key.', '`category` is allowed in SELECT because it is the grouping key.'],
            [7, 'الـ NULL بيتعامل كـ group واحد: كل الـ NULLs بيتجمعوا مع بعض.', 'NULL forms a single group: all NULLs are grouped together.'],
          ],
          output: `
            category   | products | cheapest | priciest | avg_price
            -----------+----------+----------+----------+----------
            Grocery    |        3 |    25.00 |   210.00 |     93.50
            Appliances |        2 |   850.00 |  1500.00 |   1175.00
            NULL       |        1 |   500.00 |   500.00 |    500.00
          `,
        }),
        h('قاعدة الأعمدة في الـ SELECT', 'The selected-columns rule'),
        p(
          "أي عمود في الـ `SELECT` لازم يا إما يبقى في الـ `GROUP BY` يا إما جوه aggregate. ليه؟ لأن الـ group بتاع Grocery فيه 3 أسماء منتجات مختلفة؛ لو كتبت `SELECT category, name` الداتابيز هتجيب أنهي اسم؟ PostgreSQL بيرفض الـ query فوراً. MySQL القديم (قبل 5.7) كان بيختار قيمة عشوائية من غير ما يقولك، ودلوقتي الـ `ONLY_FULL_GROUP_BY` mode مفعّل by default وبيرفضها.",
          "Every column in `SELECT` must either appear in `GROUP BY` or be wrapped in an aggregate. Why? The Grocery group holds three different product names; if you write `SELECT category, name`, which name should come back? PostgreSQL rejects the query outright. Old MySQL (before 5.7) silently picked an arbitrary value; today `ONLY_FULL_GROUP_BY` is on by default and rejects it.",
        ),
        code('sql', `
          -- Error: column "products.name" must appear in the GROUP BY clause
          SELECT category, name, COUNT(*) FROM products GROUP BY category;

          -- OK in PostgreSQL & MySQL 5.7+: grouping by the primary key makes
          -- every other column of that table functionally dependent on it
          SELECT c.id, c.name, c.city, COUNT(o.id) AS orders
          FROM customers c JOIN orders o ON o.customer_id = c.id
          GROUP BY c.id;
        `, {
          notes: [
            [2, 'مفيش طريقة تختار اسم واحد من 3، فالـ query غلط منطقياً.', 'There is no way to choose one name out of three, so the query is logically wrong.'],
            ['6-8', 'لما تجمّع بالـ PK، الـ name والـ city مضمونين يبقوا قيمة واحدة لكل group (functional dependency).', 'Grouping by the PK guarantees name and city have a single value per group (functional dependency).'],
          ],
        }),
        p(
          "ممكن كمان تجمّع بـ expression مش عمود بس. مثلاً عدد الطلبات في كل شهر. خلي بالك إن دوال التاريخ بتختلف بين الـ engines:",
          "You can also group by an expression, not just a column. For example, orders per month. Note that date functions differ between engines:",
        ),
        code('sql', `
          -- PostgreSQL
          SELECT date_trunc('month', order_date)::date AS month, COUNT(*) AS orders
          FROM orders GROUP BY 1 ORDER BY 1;

          -- MySQL
          SELECT DATE_FORMAT(order_date, '%Y-%m-01') AS month, COUNT(*) AS orders
          FROM orders GROUP BY month ORDER BY month;
        `, {
          notes: [
            [3, '`GROUP BY 1` يعني جمّع بأول عمود في الـ SELECT. مريحة بس بتبقى أقل وضوحاً في الكود الكبير.', '`GROUP BY 1` means group by the first selected column. Handy but less readable in large queries.'],
            [7, 'MySQL بيسمح تستخدم الـ alias في الـ GROUP BY، PostgreSQL كمان بيسمح بيه هنا.', 'MySQL lets you use the alias in GROUP BY; PostgreSQL allows it here too.'],
          ],
          output: `
            month      | orders
            -----------+-------
            2026-10-01 |      3
            2026-11-01 |      3
          `,
        }),
      ]),
    sec('having', t('HAVING: فلترة المجموعات', 'HAVING: filtering groups'), [
      p(
        "الـ `WHERE` بيشتغل **قبل** التجميع على الصفوف الفردية، والـ `HAVING` بيشتغل **بعد** التجميع على الـ groups. عشان كده مينفعش تكتب `WHERE COUNT(*) > 1`: وقت ما الـ WHERE بيتنفذ لسه مفيش groups ولا counts أصلاً. افتكر الترتيب المنطقي اللي شفناه في [[sql-select-basics]].",
        "`WHERE` runs **before** grouping on individual rows; `HAVING` runs **after** grouping on the groups. That is why `WHERE COUNT(*) > 1` is illegal: when WHERE executes there are no groups or counts yet. Recall the logical order from [[sql-select-basics]].",
      ),
      diagram(`
        flowchart LR
          F["FROM / JOIN"] --> W["WHERE<br/>row filter"] --> G["GROUP BY"] --> HV["HAVING<br/>group filter"] --> S["SELECT"] --> O["ORDER BY"] --> L["LIMIT"]
      `),
      code('sql', `
        -- Customers with 2+ non-cancelled orders
        SELECT customer_id, COUNT(*) AS orders
        FROM orders
        WHERE status <> 'cancelled'
        GROUP BY customer_id
        HAVING COUNT(*) >= 2
        ORDER BY customer_id;
      `, {
        notes: [
          [4, 'الـ WHERE بيشيل الطلب 104 قبل ما أي عدّ يحصل.', 'WHERE removes order 104 before any counting happens.'],
          [6, 'الـ HAVING بيشيل الـ groups اللي فيها طلب واحد (customer 4).', 'HAVING drops groups with a single order (customer 4).'],
        ],
        output: `
          customer_id | orders
          ------------+-------
                    1 |      2
                    2 |      2
        `,
      }),
      code('sql', `
        -- Orders whose total exceeds 500
        SELECT order_id, SUM(quantity * unit_price) AS total
        FROM order_items
        GROUP BY order_id
        HAVING SUM(quantity * unit_price) > 500
        ORDER BY total DESC;
      `, {
        notes: [[5, 'في PostgreSQL لازم تكرر الـ expression؛ MySQL بيسمح بـ `HAVING total > 500`.', 'PostgreSQL requires repeating the expression; MySQL also accepts `HAVING total > 500`.']],
        output: `
          order_id | total
          ---------+--------
               103 | 1550.00
               105 |  920.00
               102 |  850.00
        `,
      }),
      best(
        "أي شرط ينفع يتكتب في الـ WHERE اكتبه هناك مش في الـ HAVING. `HAVING customer_id = 1` شغال، بس معناه إن الداتابيز هتجمّع كل العملاء الأول وبعدين ترمي الباقي. الـ WHERE بيقلل الصفوف بدري وممكن يستخدم index.",
        "Any condition that can live in WHERE should go there, not in HAVING. `HAVING customer_id = 1` works, but the database groups every customer first and then discards the rest. WHERE reduces rows early and can use an index.",
      ),
    ]),
    sec('conditional-aggregation', t('الـ Conditional aggregation: تقرير في query واحدة', 'Conditional aggregation: a report in one query'), [
      p(
        "سيناريو حقيقي: الـ dashboard عايز لكل عميل عدد الطلبات اللي اتسلمت وعدد اللي لسه شغالة. بدل 2 queries، حط `CASE` جوه `SUM`. الفكرة إن كل صف بيساهم بـ 1 أو 0 حسب الشرط.",
        "A real scenario: a dashboard wants, per customer, the number of delivered orders and the number still in progress. Instead of two queries, put a `CASE` inside `SUM`. Each row contributes 1 or 0 depending on the condition.",
      ),
      code('sql', `
        SELECT customer_id,
               SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END)            AS delivered,
               SUM(CASE WHEN status IN ('pending', 'shipped') THEN 1 ELSE 0 END) AS in_progress
        FROM orders
        GROUP BY customer_id
        ORDER BY customer_id;

        -- PostgreSQL shorthand (SQL standard FILTER clause)
        SELECT customer_id,
               COUNT(*) FILTER (WHERE status = 'delivered') AS delivered
        FROM orders GROUP BY customer_id;
      `, {
        notes: [
          [2, 'الـ CASE بيحوّل كل صف لـ 1 أو 0 والـ SUM بيعدّهم.', 'CASE maps each row to 1 or 0 and SUM counts them.'],
          [10, '`FILTER` أوضح وموجود في PostgreSQL و SQLite بس مش MySQL.', '`FILTER` is clearer and exists in PostgreSQL and SQLite but not MySQL.'],
        ],
        output: `
          customer_id | delivered | in_progress
          ------------+-----------+------------
                    1 |         1 |           1
                    2 |         2 |           0
                    3 |         0 |           0
                    4 |         0 |           1
        `,
      }),
      tip(
        "عايز subtotals وإجمالي كلي في نفس النتيجة؟ `GROUP BY ROLLUP(category)` بيضيف صف أخير فيه الـ grand total (في MySQL: `GROUP BY category WITH ROLLUP`). مفيد جداً في تقارير الـ Excel اللي المحاسبين بيطلبوها.",
        "Need subtotals and a grand total in one result? `GROUP BY ROLLUP(category)` adds a final grand-total row (MySQL syntax: `GROUP BY category WITH ROLLUP`). Very handy for the spreadsheet-style reports accountants ask for.",
      ),
    ]),
    sec('mistakes', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "إنك تستخدم `COUNT(*)` بعد `LEFT JOIN` عشان تعد الأولاد. العميل اللي ملوش طلبات هيظهر بـ 1 مش 0، لأن الصف بتاعه موجود (بـ NULLs). استخدم `COUNT(o.id)`. هنشوف ده بالتفصيل في [[sql-joins]].",
        "Using `COUNT(*)` after a `LEFT JOIN` to count children. A customer with no orders shows 1 instead of 0 because their row exists (filled with NULLs). Use `COUNT(o.id)`. We cover this in detail in [[sql-joins]].",
      ),
      mistake(
        "إنك تحسب متوسط من متوسطات. متوسط سعر الـ Grocery (93.50) ومتوسط الـ Appliances (1175) متوسطهم 634.25، بس المتوسط الحقيقي لكل المنتجات (من غير الـ NULL category) هو 526.10. الـ groups مختلفة في الحجم، فلازم تحسب من الصفوف الأصلية.",
        "Averaging averages. Grocery averages 93.50 and Appliances 1175; their mean is 634.25, but the true average over those five products is 526.10. Groups differ in size, so compute from the raw rows.",
      ),
      mistake(
        "إنك تعمل `SUM` على float/double للفلوس. استخدم `DECIMAL(12,2)` (أو `NUMERIC`) عشان 0.1 + 0.2 تطلع 0.3 فعلاً.",
        "Summing money stored as float/double. Use `DECIMAL(12,2)` (or `NUMERIC`) so 0.1 + 0.2 really equals 0.3.",
      ),
      table(
        [t('الدالة', 'Function'), t('مع الـ NULL', 'NULL handling'), t('على صفر صفوف', 'On zero rows')],
        ['COUNT(*)', t('بيعدها', 'Counts them'), '0'],
        ['COUNT(col)', t('بيتجاهلها', 'Ignores them'), '0'],
        ['SUM / AVG', t('بيتجاهلها', 'Ignores them'), 'NULL'],
        ['MIN / MAX', t('بيتجاهلها', 'Ignores them'), 'NULL'],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`SELECT AVG(discount) FROM orders` في داتا سوق الحارة بيرجّع كام؟', 'What does `SELECT AVG(discount) FROM orders` return on the Souq El-Hara data?'),
      options: [t('11.67', '11.67'), t('23.33', '23.33'), t('NULL', 'NULL'), t('70.00', '70.00')],
      answer: 1,
      explanation: t('الـ AVG بيتجاهل الـ 3 NULLs: (20 + 50 + 0) / 3 = 23.33.', 'AVG ignores the three NULLs: (20 + 50 + 0) / 3 = 23.33.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `WHERE COUNT(*) > 2` بيدي error؟', 'Why does `WHERE COUNT(*) > 2` raise an error?'),
      options: [
        t('عشان COUNT لازم ياخد اسم عمود', 'COUNT needs a column name'),
        t('عشان الـ WHERE بيتنفذ قبل الـ GROUP BY فمفيش counts لسه', 'WHERE runs before GROUP BY, so no counts exist yet'),
        t('عشان لازم تستخدم alias', 'You must use an alias'),
        t('مش بيدي error', 'It does not raise an error'),
      ],
      answer: 1,
      explanation: t('الفلترة على aggregates مكانها الـ HAVING.', 'Filtering on aggregates belongs in HAVING.'),
      difficulty: 'beginner',
    },
    {
      q: t('`SELECT SUM(total) FROM orders WHERE 1 = 0` بيرجّع إيه؟', 'What does `SELECT SUM(total) FROM orders WHERE 1 = 0` return?'),
      options: [t('0', '0'), t('صفر صفوف', 'Zero rows'), t('صف واحد فيه NULL', 'One row containing NULL'), t('Error', 'An error')],
      answer: 2,
      explanation: t('aggregate من غير GROUP BY دايماً بيرجّع صف واحد، والـ SUM على مجموعة فاضية = NULL.', 'An aggregate without GROUP BY always returns one row, and SUM over an empty set is NULL.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي واحدة صح عن `GROUP BY c.id` لما تختار `c.name`؟', 'Which is true about `GROUP BY c.id` while selecting `c.name`?'),
      options: [
        t('دايماً error', 'Always an error'),
        t('مقبولة لأن name معتمد functionally على الـ PK', 'Accepted, because name is functionally dependent on the PK'),
        t('بترجع اسم عشوائي', 'Returns a random name'),
        t('لازم DISTINCT', 'Requires DISTINCT'),
      ],
      answer: 1,
      explanation: t('PostgreSQL و MySQL 5.7+ بيعرفوا إن الـ PK بيحدد باقي الأعمدة.', 'PostgreSQL and MySQL 5.7+ know the PK determines the other columns.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('تقرير المبيعات الشهري', 'Monthly sales report'),
      difficulty: 'intermediate',
      requirements: [
        t('من `order_items` و `orders` (اعمل join بسيط على order_id) احسب لكل شهر: عدد الطلبات، والإيراد، ومتوسط قيمة الطلب.', 'From `order_items` and `orders` (simple join on order_id) compute per month: number of orders, revenue and average order value.'),
        t('استبعد الطلبات الـ cancelled.', 'Exclude cancelled orders.'),
        t('خلي بالك: متوسط قيمة الطلب = الإيراد ÷ عدد الطلبات المختلفة، مش AVG على الـ items.', 'Careful: average order value = revenue ÷ distinct orders, not AVG over items.'),
      ],
      hints: [t('استخدم `COUNT(DISTINCT o.id)`.', 'Use `COUNT(DISTINCT o.id)`.')],
      expected: t('أكتوبر: 3 طلبات، 2710.00، 903.33. نوفمبر: 2 طلبات، 1170.00، 585.00.', 'October: 3 orders, 2710.00, 903.33. November: 2 orders, 1170.00, 585.00.'),
      solution: {
        lang: 'sql',
        code: `SELECT date_trunc('month', o.order_date)::date              AS month,
       COUNT(DISTINCT o.id)                                    AS orders,
       SUM(oi.quantity * oi.unit_price)                        AS revenue,
       ROUND(SUM(oi.quantity * oi.unit_price) / COUNT(DISTINCT o.id), 2) AS avg_order_value
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
WHERE o.status <> 'cancelled'
GROUP BY 1
ORDER BY 1;`,
      },
      explanation: t(
        'الـ join بيكرر الطلب مرة لكل item، فـ `COUNT(*)` كان هيعد الـ items (5 في أكتوبر). الـ `COUNT(DISTINCT o.id)` بيعد الطلبات نفسها، والقسمة اليدوية بتدي متوسط الطلب مش متوسط السطر.',
        'The join repeats each order once per item, so `COUNT(*)` would count items (5 in October). `COUNT(DISTINCT o.id)` counts the orders themselves, and the manual division yields the order average rather than the line average.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين WHERE و HAVING؟ وإمتى تستخدم كل واحد؟', 'What is the difference between WHERE and HAVING, and when do you use each?'),
      a: t(
        'الـ WHERE بيفلتر الصفوف قبل الـ GROUP BY وممكن يستخدم indexes. الـ HAVING بيفلتر الـ groups بعد التجميع وهو المكان الوحيد اللي ينفع تحط فيه شرط على aggregate زي `COUNT(*) > 5`. أي شرط على عمود عادي يتحط في الـ WHERE عشان يقلل الشغل بدري.',
        'WHERE filters rows before GROUP BY and can use indexes. HAVING filters groups after aggregation and is the only place for a condition on an aggregate such as `COUNT(*) > 5`. Conditions on plain columns belong in WHERE to reduce work early.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('ينفع HAVING من غير GROUP BY؟', 'Can you use HAVING without GROUP BY?')],
      mistakes: [t('إنك تقول إنهم نفس الحاجة بس HAVING للـ GROUP BY', 'Saying they are identical except HAVING goes with GROUP BY')],
    },
    {
      q: t('`COUNT(*)` و `COUNT(1)` و `COUNT(col)` إيه الفرق؟', 'What is the difference between `COUNT(*)`, `COUNT(1)` and `COUNT(col)`?'),
      a: t(
        '`COUNT(*)` و `COUNT(1)` نفس الحاجة بالظبط في كل الـ engines الحديثة: بيعدوا الصفوف. `COUNT(col)` بيعد القيم اللي مش NULL في العمود ده بس. الأسطورة إن `COUNT(1)` أسرع مش صحيحة.',
        '`COUNT(*)` and `COUNT(1)` are identical in every modern engine: they count rows. `COUNT(col)` counts only non-NULL values of that column. The myth that `COUNT(1)` is faster is false.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الـ query دي بطيئة على جدول 50 مليون صف: `SELECT status, COUNT(*) FROM orders GROUP BY status`. تعمل إيه؟', 'This query is slow on a 50M-row table: `SELECT status, COUNT(*) FROM orders GROUP BY status`. What do you do?'),
      a: t(
        'الـ query لازم تقرا كل الصفوف. حلول: index على `status` يخلي الـ scan على index أصغر بدل الجدول (index-only scan)، أو تعمل summary table / materialized view بتتحدث دورياً، أو counter يتحدث مع كل insert لو محتاج real-time. ولو التقرير مش لازم يبقى دقيق 100% ممكن تستخدم approximate counts.',
        'The query must read every row. Options: an index on `status` turns it into a smaller index-only scan, a summary table or materialized view refreshed periodically, or a counter maintained on each insert if real-time is required. If exactness is not needed, approximate counts work too.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['sql-select-basics', 'sql-joins', 'sql-ctes-window-functions', 'sql-views-procedures'],
  realWorld: [
    t('Dashboard الـ admin في أي متجر: المبيعات لكل يوم/قسم بـ GROUP BY.', 'Every store admin dashboard: sales per day/category via GROUP BY.'),
    t('تقارير الـ cohort والـ retention في الـ analytics مبنية على conditional aggregation.', 'Cohort and retention reports in analytics are built on conditional aggregation.'),
    t('أنظمة الـ fraud بتدور على كروت ليها `HAVING COUNT(*) > 5` محاولات في دقيقة.', 'Fraud systems look for cards with `HAVING COUNT(*) > 5` attempts per minute.'),
  ],
};

/* ------------------------------------------------------------------ */
/* Lesson 4: JOINs                                                     */
/* ------------------------------------------------------------------ */
const joins: Lesson = {
  id: 'sql-joins',
  title: t('الـ JOINs: ربط الجداول ببعض', 'JOINs: Combining Tables'),
  summary: t(
    'INNER و LEFT و RIGHT و FULL و SELF و CROSS JOIN على داتا حقيقية، الفرق بين الشرط في ON و WHERE، الـ anti-join، ومشكلة الـ fan-out.',
    'INNER, LEFT, RIGHT, FULL, SELF and CROSS joins on real data, ON vs WHERE conditions, anti-joins, and the fan-out trap.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  prerequisites: ['sql-aggregates-group-by', 'db-basics-keys-relationships'],
  objectives: [
    t('تفهم الـ JOIN كعملية بتطابق صفوف من جدولين بشرط', 'Understand a JOIN as matching rows from two tables on a condition'),
    t('تختار بين INNER و LEFT و FULL حسب السؤال', 'Choose between INNER, LEFT and FULL based on the question'),
    t('تتجنب تحويل LEFT JOIN لـ INNER بالغلط بشرط في الـ WHERE', 'Avoid accidentally turning a LEFT JOIN into an INNER JOIN with a WHERE condition'),
    t('تكتشف وتصلح الـ fan-out اللي بيضاعف الأرقام', 'Detect and fix fan-out that inflates aggregates'),
  ],
  sections: [
    sec('why-joins', t('ليه محتاجين JOIN؟', 'Why do we need joins?'), [
      p(
        "زي ما شفنا في [[db-basics-normalization]]، إحنا قسمنا الداتا على جداول عشان منكررش اسم العميل في كل طلب. بس لما تيجي تعرض \"رقم الطلب واسم العميل\" لازم ترجّع تلزقهم. الـ JOIN هو الأداة دي: بياخد كل صف من جدول ويدور على الصفوف اللي **تطابق شرط** في الجدول التاني، ويطلع صف مدمج لكل تطابق.",
        "As we saw in [[db-basics-normalization]], we split data across tables so the customer's name is not repeated in every order. When you need to show \"order number and customer name\", you must stitch them back together. A JOIN does exactly that: for each row in one table it finds rows in the other that **satisfy a condition** and emits one combined row per match.",
      ),
      code('sql', `
        SELECT o.id, c.name, o.status
        FROM orders o
        INNER JOIN customers c ON c.id = o.customer_id
        ORDER BY o.id;
      `, {
        notes: [
          [2, '`o` و `c` aliases بتقصّر الكود وبتمنع الالتباس لما العمود `id` موجود في الجدولين.', '`o` and `c` are aliases that shorten code and disambiguate `id`, which exists in both tables.'],
          [3, 'الشرط في الـ ON هو اللي بيحدد مين يتطابق مع مين، وده عادة FK = PK.', 'The ON condition defines what matches, usually FK = PK.'],
        ],
        output: `
           id | name         | status
          ----+--------------+----------
          101 | Ahmed Hassan | delivered
          102 | Mona Adel    | delivered
          103 | Ahmed Hassan | shipped
          104 | Karim Saleh  | cancelled
          105 | Sara Fathy   | pending
          106 | Mona Adel    | delivered
        `,
      }),
      info(
        "`JOIN` لوحدها = `INNER JOIN`. و `LEFT JOIN` = `LEFT OUTER JOIN`. كلمة OUTER اختيارية.",
        "`JOIN` alone means `INNER JOIN`, and `LEFT JOIN` means `LEFT OUTER JOIN`. The word OUTER is optional.",
      ),
    ]),
    sec('join-types', t('أنواع الـ JOIN', 'Join types'), [
      table(
        [t('النوع', 'Type'), t('بيرجّع إيه', 'Returns'), t('سؤال نموذجي', 'Typical question')],
        ['INNER JOIN', t('الصفوف المتطابقة في الجدولين بس', 'Only rows that match on both sides'), t('الطلبات مع أسماء أصحابها', 'Orders with their owners\' names')],
        ['LEFT JOIN', t('كل صفوف الشمال + المتطابق من اليمين أو NULL', 'All left rows + matching right rows or NULL'), t('كل العملاء حتى اللي ماطلبوش', 'All customers, even those with no orders')],
        ['RIGHT JOIN', t('عكس الـ LEFT؛ نادراً ما بنستخدمه', 'Mirror of LEFT; rarely used'), t('نفس اللي فوق بترتيب جداول مختلف', 'Same as above with tables swapped')],
        ['FULL OUTER JOIN', t('كل الصفوف من الناحيتين، والمش متطابق بـ NULL', 'All rows from both sides, unmatched filled with NULL'), t('مقارنة قائمتين (reconciliation)', 'Reconciling two lists')],
        ['CROSS JOIN', t('كل صف مع كل صف (Cartesian product)', 'Every row with every row (Cartesian product)'), t('كل المقاسات × كل الألوان', 'All sizes × all colors')],
        ['SELF JOIN', t('الجدول مع نفسه', 'A table joined to itself'), t('العملاء اللي في نفس المدينة', 'Customers in the same city')],
      ),
      diagram(t(`
        flowchart TB
          subgraph INNER["INNER"]
            I1["متطابق بس"]
          end
          subgraph LEFT["LEFT"]
            L1["كل الشمال"] --- L2["+ المتطابق من اليمين أو NULL"]
          end
          subgraph FULL["FULL OUTER"]
            F1["كل الشمال"] --- F2["المتطابق"] --- F3["كل اليمين"]
          end
      `, `
          flowchart TB
          subgraph INNER["INNER"]
            I1["matches only"]
          end
          subgraph LEFT["LEFT"]
            L1["all left rows"] --- L2["+ matching right rows or NULL"]
          end
          subgraph FULL["FULL OUTER"]
            F1["all left rows"] --- F2["matches"] --- F3["all right rows"]
          end
      `)),
      h('LEFT JOIN وعدّ الأولاد', 'LEFT JOIN and counting children'),
      code('sql', `
        SELECT c.name,
               COUNT(o.id) AS orders,
               COUNT(*)    AS wrong_count
        FROM customers c
        LEFT JOIN orders o ON o.customer_id = c.id
        GROUP BY c.id, c.name
        ORDER BY c.id;
      `, {
        notes: [
          [2, '`COUNT(o.id)` بيتجاهل الـ NULL فـ Omar بياخد 0.', '`COUNT(o.id)` ignores NULL, so Omar gets 0.'],
          [3, '`COUNT(*)` بيعد الصف اللي الـ LEFT JOIN عمله لـ Omar بـ NULLs، فبيطلع 1 وده غلط.', '`COUNT(*)` counts the NULL-padded row created for Omar, giving a wrong 1.'],
        ],
        output: `
          name         | orders | wrong_count
          -------------+--------+------------
          Ahmed Hassan |      2 |           2
          Mona Adel    |      2 |           2
          Karim Saleh  |      1 |           1
          Sara Fathy   |      1 |           1
          Omar Nabil   |      0 |           1
        `,
      }),
      h('الـ Anti-join: مين ملوش؟', 'Anti-join: who has none?'),
      code('sql', `
        SELECT c.name
        FROM customers c
        LEFT JOIN orders o ON o.customer_id = c.id
        WHERE o.id IS NULL;
      `, {
        notes: [[4, 'بعد الـ LEFT JOIN الصفوف اللي ملهاش تطابق بس هي اللي `o.id` فيها NULL.', 'After the LEFT JOIN only unmatched rows have `o.id` NULL.']],
        output: `
          name
          ----------
          Omar Nabil
        `,
      }),
      tip(
        "الـ anti-join ممكن يتكتب كمان بـ `NOT EXISTS` (هنشوفه في [[sql-subqueries]]). الـ optimizer في PostgreSQL و MySQL 8 غالباً بيحوّلهم لنفس الـ plan.",
        "An anti-join can also be written with `NOT EXISTS` (see [[sql-subqueries]]). PostgreSQL and MySQL 8 optimizers usually turn both into the same plan.",
      ),
    ]),
    sec('on-vs-where', t('الشرط في ON ولا في WHERE؟', 'Condition in ON or in WHERE?'), [
      p(
        "مع الـ INNER JOIN مفيش فرق. بس مع الـ LEFT JOIN فيه فرق كبير جداً، وده من أشهر الـ bugs في التقارير. الشرط في الـ `ON` بيحدد **إيه اللي يتطابق**، والشرط في الـ `WHERE` بيفلتر **النتيجة النهائية** بعد الـ join. لو حطيت شرط على الجدول اليمين في الـ WHERE، الصفوف اللي اتملت NULL هتتشال، فالـ LEFT JOIN هيتحول لـ INNER من غير ما تاخد بالك.",
        "With INNER JOIN there is no difference. With LEFT JOIN it is huge, and one of the most common reporting bugs. A condition in `ON` decides **what matches**; a condition in `WHERE` filters **the final result** after the join. Put a right-table condition in WHERE and the NULL-padded rows get removed, silently turning the LEFT JOIN into an INNER JOIN.",
      ),
      code('sql', `
        -- A: every customer + their delivered orders (if any)
        SELECT c.name, o.id AS delivered_order
        FROM customers c
        LEFT JOIN orders o
               ON o.customer_id = c.id AND o.status = 'delivered'
        ORDER BY c.id, o.id;

        -- B: looks similar, but WHERE drops customers without delivered orders
        SELECT c.name, o.id AS delivered_order
        FROM customers c
        LEFT JOIN orders o ON o.customer_id = c.id
        WHERE o.status = 'delivered'
        ORDER BY c.id, o.id;
      `, {
        notes: [
          [5, 'الشرط جزء من الـ matching: العملاء من غير طلبات مسلّمة لسه بيظهروا بـ NULL.', 'The condition is part of matching: customers without delivered orders still appear with NULL.'],
          [12, '`NULL = \'delivered\'` نتيجته UNKNOWN فالصف بيتشال، وده بيلغي فايدة الـ LEFT.', '`NULL = \'delivered\'` is UNKNOWN, so the row is dropped, defeating the LEFT JOIN.'],
        ],
        output: `
          -- A                          -- B
          name         | delivered_order   name         | delivered_order
          -------------+----------------   -------------+----------------
          Ahmed Hassan |             101   Ahmed Hassan |             101
          Mona Adel    |             102   Mona Adel    |             102
          Mona Adel    |             106   Mona Adel    |             106
          Karim Saleh  |            NULL
          Sara Fathy   |            NULL
          Omar Nabil   |            NULL
        `,
      }),
      best(
        "القاعدة: شروط الجدول **الاختياري** (اليمين في LEFT JOIN) تتحط في الـ ON. شروط الجدول **الأساسي** تتحط في الـ WHERE.",
        "Rule of thumb: conditions on the **optional** table (the right side of a LEFT JOIN) go in ON; conditions on the **driving** table go in WHERE.",
      ),
    ]),
    sec('multi-join-fanout', t('Join لأكتر من جدولين ومشكلة الـ fan-out', 'Multi-table joins and the fan-out trap'), [
      p(
        "تقدر تربط أي عدد من الجداول. السؤال: \"كل عميل صرف كام؟\" محتاج customers ← orders ← order_items.",
        "You can chain any number of tables. \"How much did each customer spend?\" needs customers → orders → order_items.",
      ),
      code('sql', `
        SELECT c.name, SUM(oi.quantity * oi.unit_price) AS spent
        FROM customers c
        JOIN orders o       ON o.customer_id = c.id
        JOIN order_items oi ON oi.order_id   = o.id
        WHERE o.status <> 'cancelled'
        GROUP BY c.id, c.name
        ORDER BY spent DESC;
      `, {
        output: `
          name         | spent
          -------------+--------
          Ahmed Hassan | 1860.00
          Mona Adel    | 1100.00
          Sara Fathy   |  920.00
        `,
      }),
      p(
        "دلوقتي الفخ: الـ **fan-out**. لما تعمل join من الأب (orders) للأولاد (order_items)، كل صف من الأب بيتكرر مرة لكل ابن. لو جمعت عمود من الأب بعد الـ join هيتضاعف. الطلب 105 فيه 2 items، فالـ discount بتاعه (50) هيتجمع مرتين.",
        "Now the trap: **fan-out**. Joining a parent (orders) to its children (order_items) repeats each parent row once per child. Summing a parent column after that join inflates it. Order 105 has two items, so its discount (50) is summed twice.",
      ),
      code('sql', `
        -- WRONG: discount duplicated per item
        SELECT o.customer_id, SUM(o.discount) AS total_discount
        FROM orders o JOIN order_items oi ON oi.order_id = o.id
        WHERE o.customer_id = 4
        GROUP BY o.customer_id;
        -- => 100.00

        -- RIGHT: aggregate children first, then join one row per order
        SELECT o.customer_id, SUM(o.discount) AS total_discount, SUM(t.items_total) AS items_total
        FROM orders o
        JOIN (SELECT order_id, SUM(quantity * unit_price) AS items_total
              FROM order_items GROUP BY order_id) t ON t.order_id = o.id
        WHERE o.customer_id = 4
        GROUP BY o.customer_id;
      `, {
        notes: [
          [3, 'الـ join طلّع صفين للطلب 105، فـ 50 اتجمعت مرتين.', 'The join yields two rows for order 105, so 50 is summed twice.'],
          ['11-12', 'الـ derived table بيرجّع صف واحد لكل طلب، فمفيش تكرار.', 'The derived table returns one row per order, so nothing is duplicated.'],
        ],
        output: `
          customer_id | total_discount | items_total
          ------------+----------------+------------
                    4 |          50.00 |      920.00
        `,
      }),
      warn(
        "لو لقيت نفسك بتكتب `DISTINCT` أو `SUM(DISTINCT ...)` عشان تصلح أرقام مضاعفة، غالباً عندك fan-out. `SUM(DISTINCT discount)` هيبوظ لو طلبين ليهم نفس الـ discount. صلّح الـ join نفسه.",
        "If you reach for `DISTINCT` or `SUM(DISTINCT ...)` to fix inflated numbers, you probably have fan-out. `SUM(DISTINCT discount)` breaks when two orders share the same discount. Fix the join itself.",
      ),
    ]),
    sec('self-full-cross', t('SELF و FULL و CROSS JOIN', 'SELF, FULL and CROSS joins'), [
      h('Self join', 'Self join'),
      code('sql', `
        -- Pairs of customers living in the same city
        SELECT a.name AS customer_a, b.name AS customer_b, a.city
        FROM customers a
        JOIN customers b ON a.city = b.city AND a.id < b.id;
      `, {
        notes: [[4, '`a.id < b.id` بيمنع إن العميل يتطابق مع نفسه وبيمنع تكرار الزوج بالعكس.', '`a.id < b.id` stops a customer matching itself and removes mirrored duplicates.']],
        output: `
          customer_a   | customer_b  | city
          -------------+-------------+------
          Ahmed Hassan | Karim Saleh | Cairo
        `,
      }),
      p(
        "استخدام شائع تاني للـ self join: جدول `employees(id, name, manager_id)` اللي فيه الـ manager نفسه employee.",
        "Another common self-join: an `employees(id, name, manager_id)` table where the manager is also an employee.",
      ),
      h('FULL OUTER JOIN', 'FULL OUTER JOIN'),
      p(
        "تخيل جدول `shipping_zones(city)` فيه Cairo و Giza و Alexandria و Aswan. عايز تعرف المدن اللي فيها عملاء ومبنشحنلهاش، والمدن اللي بنشحنلها ومفيهاش عملاء، في query واحدة.",
        "Imagine a `shipping_zones(city)` table holding Cairo, Giza, Alexandria and Aswan. You want, in one query, cities with customers that we do not ship to and zones with no customers.",
      ),
      code('sql', `
        -- PostgreSQL
        SELECT c.city AS customer_city, z.city AS zone
        FROM (SELECT DISTINCT city FROM customers) c
        FULL OUTER JOIN shipping_zones z ON z.city = c.city
        ORDER BY COALESCE(c.city, z.city);

        -- MySQL has no FULL JOIN: emulate with LEFT + RIGHT and UNION
        SELECT c.city, z.city FROM (SELECT DISTINCT city FROM customers) c
        LEFT JOIN shipping_zones z ON z.city = c.city
        UNION
        SELECT c.city, z.city FROM (SELECT DISTINCT city FROM customers) c
        RIGHT JOIN shipping_zones z ON z.city = c.city;
      `, {
        output: `
          customer_city | zone
          --------------+-----------
          Alexandria    | Alexandria
          NULL          | Aswan
          Cairo         | Cairo
          Giza          | Giza
          Mansoura      | NULL
        `,
      }),
      h('CROSS JOIN', 'CROSS JOIN'),
      p(
        "الـ CROSS JOIN بيطلع كل الاحتمالات: 3 مقاسات × 4 ألوان = 12 variant. مفيد لتوليد الداتا، بس خطير لو نسيت شرط الـ ON في join عادي (في الـ syntax القديم `FROM a, b`): جدولين كل واحد مليون صف = تريليون صف.",
        "CROSS JOIN produces every combination: 3 sizes × 4 colors = 12 variants. Useful for generating data, but dangerous if you forget a join condition (with the old `FROM a, b` syntax): two million-row tables become a trillion rows.",
      ),
      code('sql', `
        SELECT s.size, c.color
        FROM sizes s CROSS JOIN colors c;
      `),
    ]),
    sec('how-engines-join', t('الداتابيز بتنفذ الـ JOIN إزاي؟', 'How engines execute joins'), [
      p(
        "الـ JOIN مش سحر؛ الـ optimizer بيختار خوارزمية من 3 حسب حجم الجداول والـ indexes. هتشوف أسمائهم في الـ `EXPLAIN` في [[sql-indexes-explain]].",
        "A join is not magic; the optimizer picks one of three algorithms based on table sizes and indexes. You will see their names in `EXPLAIN` output in [[sql-indexes-explain]].",
      ),
      table(
        [t('الخوارزمية', 'Algorithm'), t('بتشتغل إزاي', 'How it works'), t('أحسن مع', 'Best when')],
        ['Nested Loop', t('لكل صف في الخارجي، دوّر في الداخلي (يفضل بـ index)', 'For each outer row, look up the inner table (ideally via index)'), t('جدول خارجي صغير + index على عمود الـ join', 'Small outer side + index on the join column')],
        ['Hash Join', t('ابني hash table من الجدول الأصغر واعمل probe بالتاني', 'Build a hash table from the smaller side, probe with the other'), t('جداول كبيرة من غير index وشرط =', 'Large tables, no index, equality condition')],
        ['Merge Join', t('رتّب الاتنين وامشي عليهم مع بعض', 'Sort both sides and walk them together'), t('الداتا مترتبة أصلاً (index)', 'Inputs already sorted (by index)')],
      ),
      best(
        "اعمل index على كل foreign key هتعمل عليه join. PostgreSQL **مش** بيعمل index أوتوماتيك على الـ FK (MySQL InnoDB بيعمل). من غيره الـ nested loop هيعمل full scan لكل صف.",
        "Index every foreign key you join on. PostgreSQL does **not** index FKs automatically (MySQL InnoDB does). Without it, a nested loop does a full scan per outer row.",
      ),
      mistake(
        "إنك تعمل join على أعمدة بأنواع مختلفة (مثلاً `INT` مع `VARCHAR`). الداتابيز بتعمل implicit cast والـ index مش بيتستخدم.",
        "Joining columns of different types (say `INT` with `VARCHAR`). The engine performs an implicit cast and the index is not used.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('عندك 5 عملاء، 4 منهم ليهم طلبات. `customers LEFT JOIN orders` + `WHERE o.status = \'delivered\'` هيرجّع العميل اللي ملوش طلبات؟', 'Five customers, four with orders. Will `customers LEFT JOIN orders` + `WHERE o.status = \'delivered\'` return the customer without orders?'),
      options: [t('أيوه بـ NULL', 'Yes, with NULL'), t('لأ، الـ WHERE بيشيله', 'No, the WHERE removes it'), t('حسب الـ engine', 'Depends on the engine'), t('Error', 'Error')],
      answer: 1,
      explanation: t('`NULL = \'delivered\'` = UNKNOWN فالصف بيتفلتر. الشرط مكانه الـ ON.', '`NULL = \'delivered\'` is UNKNOWN so the row is filtered. The condition belongs in ON.'),
      difficulty: 'intermediate',
    },
    {
      q: t('طلب فيه 3 items. بعد `orders JOIN order_items` إيه اللي يحصل لـ `SUM(orders.shipping_fee)`؟', 'An order has 3 items. After `orders JOIN order_items`, what happens to `SUM(orders.shipping_fee)`?'),
      options: [t('صح', 'Correct'), t('بيتضاعف 3 مرات', 'Tripled'), t('NULL', 'NULL'), t('Error', 'Error')],
      answer: 1,
      explanation: t('الـ fan-out بيكرر صف الطلب مرة لكل item.', 'Fan-out repeats the order row once per item.'),
      difficulty: 'intermediate',
    },
    {
      q: t('MySQL مش بيدعم أنهي نوع؟', 'Which join type does MySQL not support?'),
      options: [t('RIGHT JOIN', 'RIGHT JOIN'), t('CROSS JOIN', 'CROSS JOIN'), t('FULL OUTER JOIN', 'FULL OUTER JOIN'), t('SELF JOIN', 'SELF JOIN')],
      answer: 2,
      explanation: t('بنعمله emulation بـ LEFT + RIGHT + UNION.', 'Emulate it with LEFT + RIGHT + UNION.'),
      difficulty: 'beginner',
    },
    {
      q: t('`SELECT * FROM a, b` من غير WHERE على جدولين 1000 صف بيرجّع كام صف؟', '`SELECT * FROM a, b` with no WHERE on two 1,000-row tables returns how many rows?'),
      options: [t('1,000', '1,000'), t('2,000', '2,000'), t('1,000,000', '1,000,000'), t('0', '0')],
      answer: 2,
      explanation: t('ده CROSS JOIN ضمني: 1000 × 1000.', 'That is an implicit CROSS JOIN: 1000 × 1000.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('منتجات ماتباعتش فعلياً', 'Products never actually sold'),
      difficulty: 'intermediate',
      requirements: [
        t('رجّع المنتجات اللي ماظهرتش في أي طلب **مش cancelled**.', 'Return products that never appeared in a **non-cancelled** order.'),
        t('استخدم LEFT JOIN مش subquery.', 'Use LEFT JOIN, not a subquery.'),
      ],
      hints: [t('الـ join على order_items و orders مع شرط الـ status لازم يبقى في الـ ON.', 'The join to order_items and orders with the status condition must live in ON.')],
      expected: t('Koshary Mix بس (اتطلب في 104 اللي اتلغى).', 'Only Koshary Mix (ordered only in cancelled order 104).'),
      solution: {
        lang: 'sql',
        code: `SELECT p.name
FROM products p
LEFT JOIN (order_items oi
           JOIN orders o ON o.id = oi.order_id AND o.status <> 'cancelled')
       ON oi.product_id = p.id
WHERE oi.order_id IS NULL;`,
      },
      explanation: t(
        'الأقواس بتخلي الـ inner join بين order_items و orders يتعمل الأول، فـ LEFT JOIN بيدور على سطور في طلبات صالحة بس. لو حطيت `o.status <> \'cancelled\'` في الـ WHERE كان هيشيل كل الصفوف الـ NULL وترجع نتيجة فاضية.',
        'The parentheses make the inner join between order_items and orders happen first, so the LEFT JOIN only looks for lines in valid orders. Putting `o.status <> \'cancelled\'` in WHERE would remove all NULL rows and return nothing.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين INNER و LEFT JOIN بمثال.', 'Explain INNER vs LEFT JOIN with an example.'),
      a: t(
        'INNER بيرجّع الصفوف المتطابقة بس: الطلبات مع عملائها. LEFT بيرجّع كل صفوف الجدول الشمال حتى لو ملهاش تطابق، والأعمدة اليمين بتبقى NULL: كل العملاء مع عدد طلباتهم بما فيهم اللي عندهم صفر. وخلي بالك إنك تعد بـ `COUNT(o.id)` مش `COUNT(*)`.',
        'INNER returns only matching rows: orders with their customers. LEFT returns every left row even without a match, with right columns as NULL: all customers with their order counts including zero. Count with `COUNT(o.id)`, not `COUNT(*)`.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('تقرير الإيرادات طالع ضعف الرقم الحقيقي بعد ما ضفت join على جدول الـ payments. ليه؟', 'A revenue report doubled after you added a join to the payments table. Why?'),
      a: t(
        'ده fan-out: الطلب ليه أكتر من payment (مثلاً محاولة فشلت وبعدين نجحت) فصف الطلب اتكرر. الحل إنك تعمل aggregate للـ payments في subquery أو CTE (صف واحد لكل order) قبل الـ join، أو تفلتر للـ payment الناجح بس، أو تستخدم `EXISTS` لو محتاج بس تتأكد من وجوده.',
        'That is fan-out: an order has several payments (e.g. a failed attempt then a success), so the order row is duplicated. Aggregate payments in a subquery or CTE (one row per order) before joining, filter to the successful payment only, or use `EXISTS` if you just need to check presence.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
    {
      q: t('Join بين جدولين كبار بطيء. إيه اللي تبص عليه؟', 'A join between two large tables is slow. What do you check?'),
      a: t(
        'أبص على الـ EXPLAIN: هل فيه index على عمود الـ join في الجدول الداخلي؟ هل الأنواع متطابقة (مفيش implicit cast)؟ هل الـ estimates قريبة من الـ actual rows (statistics قديمة)؟ هل الـ hash join عامل spill للـ disk بسبب `work_mem` صغيرة؟ وهل ممكن أفلتر بدري قبل الـ join.',
        'Read the EXPLAIN: is the inner join column indexed? Do types match (no implicit cast)? Are estimates close to actual rows (stale statistics)? Is a hash join spilling to disk due to small `work_mem`? Can I filter earlier, before the join?',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['sql-aggregates-group-by', 'sql-subqueries', 'sql-indexes-explain', 'db-basics-keys-relationships'],
  realWorld: [
    t('صفحة "طلباتي" في أي تطبيق بتعمل join بين orders و order_items و products.', 'Every "My orders" page joins orders, order_items and products.'),
    t('الـ reconciliation بين سجلات البنك وسجلات النظام بيستخدم FULL OUTER JOIN.', 'Reconciling bank records against system records uses FULL OUTER JOIN.'),
    t('Eloquent `with()` و Prisma `include` بيعملوا queries منفصلة بدل JOIN عشان يتفادوا الـ fan-out.', 'Eloquent `with()` and Prisma `include` issue separate queries instead of a JOIN partly to avoid fan-out.'),
  ],
};

/* ------------------------------------------------------------------ */
/* Lesson 5: Subqueries and set operations                             */
/* ------------------------------------------------------------------ */
const subqueries: Lesson = {
  id: 'sql-subqueries',
  title: t('الـ Subqueries وعمليات المجموعات', 'Subqueries and Set Operations'),
  summary: t(
    'Scalar و IN و EXISTS و correlated subqueries و derived tables، فخ الـ NOT IN مع NULL، و UNION و INTERSECT و EXCEPT.',
    'Scalar, IN, EXISTS, correlated subqueries and derived tables, the NOT IN + NULL trap, and UNION, INTERSECT and EXCEPT.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  prerequisites: ['sql-joins'],
  objectives: [
    t('تكتب subquery في الـ WHERE والـ SELECT والـ FROM', 'Write subqueries in WHERE, SELECT and FROM'),
    t('تفرق بين correlated و non-correlated subquery من ناحية التنفيذ', 'Tell correlated from non-correlated subqueries and how each executes'),
    t('تفضّل NOT EXISTS على NOT IN وتعرف ليه', 'Prefer NOT EXISTS over NOT IN and know why'),
    t('تستخدم UNION و UNION ALL و INTERSECT و EXCEPT صح', 'Use UNION, UNION ALL, INTERSECT and EXCEPT correctly'),
  ],
  sections: [
    sec('what', t('يعني إيه Subquery؟', 'What is a subquery?'), [
      p(
        "الـ subquery هي `SELECT` جوه query تانية، بين قوسين. بتستخدمها لما إجابة سؤالك محتاجة إجابة سؤال تاني الأول. مثلاً: \"المنتجات اللي سعرها أعلى من المتوسط\" محتاج تعرف المتوسط الأول.",
        "A subquery is a `SELECT` inside another query, in parentheses. Use it when answering your question requires answering another one first. For example, \"products priced above average\" first needs the average.",
      ),
      code('sql', `
        SELECT name, price
        FROM products
        WHERE price > (SELECT AVG(price) FROM products);
      `, {
        notes: [[3, 'ده **scalar subquery**: بيرجّع قيمة واحدة (521.75) والـ query الخارجية بتقارن بيها.', 'A **scalar subquery**: returns one value (521.75) that the outer query compares against.']],
        output: `
          name            | price
          ----------------+--------
          Electric Kettle |  850.00
          Blender         | 1500.00
        `,
      }),
      table(
        [t('المكان', 'Position'), t('لازم يرجّع', 'Must return'), t('مثال', 'Example')],
        ['WHERE col = (...)', t('قيمة واحدة (scalar)', 'One value (scalar)'), '`price > (SELECT AVG(price) ...)`'],
        ['WHERE col IN (...)', t('عمود واحد، أي عدد صفوف', 'One column, any number of rows'), '`id IN (SELECT customer_id ...)`'],
        ['WHERE EXISTS (...)', t('أي حاجة؛ المهم موجود ولا لأ', 'Anything; only existence matters'), '`EXISTS (SELECT 1 ...)`'],
        ['SELECT (...)', t('قيمة واحدة لكل صف', 'One value per outer row'), t('آخر تاريخ طلب لكل عميل', 'Last order date per customer')],
        ['FROM (...) alias', t('جدول كامل (derived table)', 'A whole table (derived table)'), t('مجاميع الطلبات وبعدين متوسطها', 'Order totals, then their average')],
      ),
    ]),
    sec('in-exists', t('IN و EXISTS', 'IN and EXISTS'), [
      code('sql', `
        -- Customers who bought an appliance (IN)
        SELECT name FROM customers
        WHERE id IN (
          SELECT o.customer_id
          FROM orders o JOIN order_items oi ON oi.order_id = o.id
          JOIN products p ON p.id = oi.product_id
          WHERE p.category = 'Appliances'
        );

        -- Customers with at least one delivered order (EXISTS)
        SELECT c.name FROM customers c
        WHERE EXISTS (
          SELECT 1 FROM orders o
          WHERE o.customer_id = c.id AND o.status = 'delivered'
        );
      `, {
        notes: [
          ['3-8', 'الـ subquery بترجع قايمة ids (1 و 2)، والخارجية بتفلتر عليهم. مفيش تكرار في النتيجة حتى لو العميل اشترى جهازين.', 'The subquery returns a list of ids (1 and 2) and the outer query filters on them. No duplicates even if a customer bought two appliances.'],
          [14, 'الـ subquery دي **correlated**: بتشاور على `c.id` من الـ query الخارجية، فمنطقياً بتتنفذ لكل عميل.', 'This subquery is **correlated**: it references `c.id` from the outer query, so logically it runs per customer.'],
          [13, '`SELECT 1` عرف شائع؛ الـ EXISTS بيقف أول ما يلاقي صف واحد.', '`SELECT 1` is a convention; EXISTS stops at the first matching row.'],
        ],
        output: `
          -- both queries
          name
          ------------
          Ahmed Hassan
          Mona Adel
        `,
      }),
      tip(
        "ليه `IN` مش `JOIN` هنا؟ لأن الـ JOIN كان هيكرر Ahmed لو اشترى جهازين (fan-out). الـ `IN` و `EXISTS` اسمهم **semi-join**: بيرجّعوا الصف الخارجي مرة واحدة بالكتير.",
        "Why `IN` instead of `JOIN`? A JOIN would duplicate Ahmed if he bought two appliances (fan-out). `IN` and `EXISTS` are **semi-joins**: each outer row is returned at most once.",
      ),
    ]),
    sec('not-in-null', t('فخ NOT IN مع NULL', 'The NOT IN + NULL trap'), [
      p(
        "ده من أخطر الـ bugs لأنه مبيديش error؛ بيرجّع نتيجة فاضية وخلاص. `x NOT IN (1, 2, NULL)` معناها `x <> 1 AND x <> 2 AND x <> NULL`. آخر جزء دايماً UNKNOWN، فالشرط كله عمره ما بيبقى TRUE. افتكر الـ three-valued logic من [[sql-select-basics]].",
        "This is one of the nastiest bugs because it raises no error; it simply returns nothing. `x NOT IN (1, 2, NULL)` means `x <> 1 AND x <> 2 AND x <> NULL`. The last part is always UNKNOWN, so the whole condition is never TRUE. Recall three-valued logic from [[sql-select-basics]].",
      ),
      code('sql', `
        -- Works today: customers who never ordered
        SELECT name FROM customers
        WHERE id NOT IN (SELECT customer_id FROM orders);
        -- => Omar Nabil

        -- Tomorrow someone adds guest checkout: orders.customer_id can be NULL
        INSERT INTO orders (id, customer_id, status, order_date) VALUES (107, NULL, 'pending', '2026-11-20');

        SELECT name FROM customers
        WHERE id NOT IN (SELECT customer_id FROM orders);
        -- => (0 rows)  !!!

        -- Safe version
        SELECT c.name FROM customers c
        WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);
        -- => Omar Nabil
      `, {
        notes: [
          [7, 'صف واحد فيه NULL في الـ subquery كفاية يبوّظ كل النتيجة.', 'A single NULL in the subquery is enough to empty the whole result.'],
          [15, '`NOT EXISTS` بيسأل "فيه صف مطابق؟" والـ NULL مبيطابقش حاجة، فالنتيجة صح.', '`NOT EXISTS` asks "is there a matching row?"; NULL matches nothing, so the result is correct.'],
        ],
      }),
      best(
        "استخدم `NOT EXISTS` (أو LEFT JOIN … IS NULL) دايماً بدل `NOT IN (subquery)`. استخدم `NOT IN` بس مع list ثابتة إنت متأكد مفيهاش NULL.",
        "Always use `NOT EXISTS` (or LEFT JOIN … IS NULL) instead of `NOT IN (subquery)`. Use `NOT IN` only with a literal list you know contains no NULL.",
      ),
    ]),
    sec('correlated-derived', t('Correlated subqueries والـ derived tables', 'Correlated subqueries and derived tables'), [
      h('Correlated subquery في الـ SELECT', 'Correlated subquery in SELECT'),
      code('sql', `
        SELECT c.name,
               (SELECT MAX(o.order_date) FROM orders o WHERE o.customer_id = c.id) AS last_order
        FROM customers c
        ORDER BY c.id;
      `, {
        notes: [[2, 'لكل عميل بتتحسب قيمة. لو مفيش طلبات الـ MAX بيرجّع NULL.', 'Evaluated per customer. With no orders MAX returns NULL.']],
        output: `
          name         | last_order
          -------------+-----------
          Ahmed Hassan | 2026-10-20
          Mona Adel    | 2026-11-12
          Karim Saleh  | 2026-11-01
          Sara Fathy   | 2026-11-10
          Omar Nabil   | NULL
        `,
      }),
      h('المنتجات الأغلى من متوسط قسمها', 'Products pricier than their category average'),
      code('sql', `
        SELECT p.name, p.category, p.price
        FROM products p
        WHERE p.price > (
          SELECT AVG(p2.price) FROM products p2 WHERE p2.category = p.category
        );
      `, {
        notes: [[4, 'الـ Gift Card الـ category بتاعه NULL، و `NULL = NULL` مش TRUE، فالـ AVG بيرجّع NULL والمقارنة بتفشل. لاحظ إزاي الـ NULL بيأثر في كل حتة.', 'The Gift Card has a NULL category and `NULL = NULL` is not TRUE, so AVG returns NULL and the comparison fails. NULL bites everywhere.']],
        output: `
          name             | category   | price
          -----------------+------------+--------
          Basmati Rice 5kg | Grocery    |  210.00
          Blender          | Appliances | 1500.00
        `,
      }),
      h('Derived table في الـ FROM', 'Derived table in FROM'),
      code('sql', `
        SELECT ROUND(AVG(order_total), 2) AS avg_order_value
        FROM (
          SELECT oi.order_id, SUM(oi.quantity * oi.unit_price) AS order_total
          FROM order_items oi JOIN orders o ON o.id = oi.order_id
          WHERE o.status <> 'cancelled'
          GROUP BY oi.order_id
        ) AS totals;
      `, {
        notes: [
          ['3-6', 'الـ inner query بتطلع جدول مؤقت: صف لكل طلب بإجماليه.', 'The inner query yields a temporary table: one row per order with its total.'],
          [7, 'الـ alias إجباري للـ derived table في MySQL و PostgreSQL (قبل 16).', 'A derived table alias is mandatory in MySQL and PostgreSQL (before 16).'],
        ],
        output: `
          avg_order_value
          ---------------
                   776.00
        `,
      }),
      info(
        "منطقياً الـ correlated subquery بتتنفذ مرة لكل صف خارجي (N+1 جوه الداتابيز). في الواقع الـ optimizers الحديثة بتعمل **decorrelation** وتحوّلها لـ join أو semi-join. بس مش دايماً؛ لو الـ EXPLAIN بيقول `SubPlan` لكل صف على جدول كبير، أعد كتابتها كـ JOIN مع GROUP BY أو كـ window function ([[sql-ctes-window-functions]]).",
        "Logically a correlated subquery runs once per outer row (an N+1 inside the database). In practice modern optimizers **decorrelate** it into a join or semi-join. Not always though; if EXPLAIN shows a per-row `SubPlan` over a big table, rewrite it as a JOIN with GROUP BY or a window function ([[sql-ctes-window-functions]]).",
      ),
    ]),
    sec('set-operations', t('UNION و INTERSECT و EXCEPT', 'UNION, INTERSECT and EXCEPT'), [
      p(
        "الـ set operations بتدمج **نتايج** queries فوق بعض (رأسياً)، عكس الـ JOIN اللي بيدمج **أعمدة** جنب بعض. الشرط: نفس عدد الأعمدة وأنواع متوافقة، وأسماء الأعمدة بتيجي من أول query.",
        "Set operations stack **results** of queries vertically, unlike JOIN which places **columns** side by side. Requirement: same number of columns with compatible types; column names come from the first query.",
      ),
      code('sql', `
        -- Customers who ordered in October vs November
        SELECT customer_id FROM orders WHERE order_date <  '2026-11-01'   -- 1, 2, 1
        UNION                                                              -- dedupe
        SELECT customer_id FROM orders WHERE order_date >= '2026-11-01';  -- 3, 4, 2
        -- => 1, 2, 3, 4

        SELECT customer_id FROM orders WHERE order_date <  '2026-11-01'
        INTERSECT
        SELECT customer_id FROM orders WHERE order_date >= '2026-11-01';
        -- => 2   (ordered in both months: Mona)

        SELECT customer_id FROM orders WHERE order_date <  '2026-11-01'
        EXCEPT
        SELECT customer_id FROM orders WHERE order_date >= '2026-11-01';
        -- => 1   (ordered in October but not November: churn candidate)
      `, {
        notes: [
          [3, '`UNION` بيشيل التكرار (بيعمل sort أو hash). `UNION ALL` بيلزقهم زي ما هما وأسرع؛ استخدمه لو متأكد مفيش تكرار أو التكرار مطلوب.', '`UNION` removes duplicates (via sort or hash). `UNION ALL` simply concatenates and is faster; use it when duplicates are impossible or wanted.'],
          [13, 'في Oracle اسمها `MINUS`.', 'Oracle calls it `MINUS`.'],
        ],
      }),
      version(
        "`INTERSECT` و `EXCEPT` موجودين في PostgreSQL من زمان، وفي MySQL من **8.0.31** بس. في النسخ الأقدم استخدم `EXISTS` / `NOT EXISTS`.",
        "`INTERSECT` and `EXCEPT` have long existed in PostgreSQL but arrived in MySQL only in **8.0.31**. On older versions use `EXISTS` / `NOT EXISTS`.",
      ),
      table(
        [t('الأداة', 'Tool'), t('استخدمها لما', 'Use when')],
        ['JOIN', t('محتاج أعمدة من الجدولين', 'You need columns from both tables')],
        ['IN / EXISTS', t('بتفلتر بس على وجود حاجة في جدول تاني', 'You only filter by existence in another table')],
        ['NOT EXISTS', t('بتدور على الغياب (anti-join)', 'You look for absence (anti-join)')],
        ['Derived table / CTE', t('محتاج تجمّع على مرحلتين', 'You need two-stage aggregation')],
        ['UNION ALL', t('بتدمج مصادر مختلفة بنفس الشكل', 'You merge different sources of the same shape')],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`WHERE id NOT IN (SELECT customer_id FROM orders)` و orders فيها customer_id = NULL. النتيجة؟', '`WHERE id NOT IN (SELECT customer_id FROM orders)` and orders contains a NULL customer_id. Result?'),
      options: [t('صح عادي', 'Correct as usual'), t('صفر صفوف', 'Zero rows'), t('Error', 'Error'), t('كل العملاء', 'All customers')],
      answer: 1,
      explanation: t('`id <> NULL` دايماً UNKNOWN فالـ AND كله مش TRUE.', '`id <> NULL` is always UNKNOWN, so the conjunction is never TRUE.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه اللي بيخلي subquery تبقى correlated؟', 'What makes a subquery correlated?'),
      options: [t('إنها في الـ SELECT', 'Being in SELECT'), t('إنها بتشاور على عمود من الـ query الخارجية', 'Referencing a column of the outer query'), t('إنها فيها JOIN', 'Containing a JOIN'), t('إنها بترجّع أكتر من صف', 'Returning more than one row')],
      answer: 1,
      explanation: t('الاعتماد على الصف الخارجي هو التعريف.', 'Dependence on the outer row is the definition.'),
      difficulty: 'beginner',
    },
    {
      q: t('إمتى تستخدم UNION ALL بدل UNION؟', 'When should you use UNION ALL instead of UNION?'),
      options: [t('دايماً لأنه أسرع', 'Always, it is faster'), t('لما التكرار مستحيل أو مطلوب', 'When duplicates are impossible or desired'), t('لما الأعمدة مختلفة', 'When columns differ'), t('مع ORDER BY بس', 'Only with ORDER BY')],
      answer: 1,
      explanation: t('UNION بيدفع تمن إزالة التكرار؛ لو مش محتاجها وفّرها.', 'UNION pays for deduplication; skip it when you do not need it.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('أكبر طلب لكل عميل', 'Each customer\'s biggest order'),
      difficulty: 'intermediate',
      requirements: [
        t('رجّع لكل عميل عنده طلبات: الاسم، رقم أكبر طلب (بالقيمة)، وقيمته.', 'For each customer with orders return: name, id of their largest order (by value) and its value.'),
        t('استخدم derived table + correlated subquery (من غير window functions).', 'Use a derived table + correlated subquery (no window functions).'),
      ],
      hints: [t('اعمل derived table فيه مجموع كل طلب، وبعدين قارن كل صف بالـ MAX لنفس العميل.', 'Build a derived table of order totals, then compare each row with the MAX for the same customer.')],
      expected: t('Ahmed 103 1550.00، Mona 102 850.00، Karim 104 136.50، Sara 105 920.00.', 'Ahmed 103 1550.00, Mona 102 850.00, Karim 104 136.50, Sara 105 920.00.'),
      solution: {
        lang: 'sql',
        code: `SELECT c.name, t.order_id, t.total
FROM (
  SELECT o.id AS order_id, o.customer_id, SUM(oi.quantity * oi.unit_price) AS total
  FROM orders o JOIN order_items oi ON oi.order_id = o.id
  GROUP BY o.id, o.customer_id
) t
JOIN customers c ON c.id = t.customer_id
WHERE t.total = (
  SELECT MAX(t2.total) FROM (
    SELECT o2.customer_id, SUM(oi2.quantity * oi2.unit_price) AS total
    FROM orders o2 JOIN order_items oi2 ON oi2.order_id = o2.id
    GROUP BY o2.id, o2.customer_id
  ) t2
  WHERE t2.customer_id = t.customer_id
)
ORDER BY c.id;`,
      },
      explanation: t(
        'ده الـ "greatest-n-per-group" المشهور. لاحظ إن الـ derived table اتكتب مرتين؛ ده بالظبط اللي الـ CTE بيحله، والـ window function `ROW_NUMBER()` بتحله أنضف بكتير. هنعيد كتابته في [[sql-ctes-window-functions]].',
        'This is the classic "greatest-n-per-group" problem. Note the derived table is written twice; a CTE solves exactly that, and `ROW_NUMBER()` solves it far more cleanly. We rewrite it in [[sql-ctes-window-functions]].',
      ),
    },
  ],
  interview: [
    {
      q: t('EXISTS ولا IN؟ إيه الفرق؟', 'EXISTS or IN — what is the difference?'),
      a: t(
        'الاتنين semi-join والـ optimizer الحديث غالباً بيعملهم نفس الـ plan. الفرق المهم في النفي: `NOT IN` بيرجّع صفر صفوف لو الـ subquery فيها NULL، أما `NOT EXISTS` فصح دايماً. `EXISTS` كمان بيقف أول ما يلاقي تطابق وبيسمح بشروط correlated معقدة.',
        'Both are semi-joins and modern optimizers usually produce the same plan. The key difference is negation: `NOT IN` returns zero rows if the subquery yields a NULL, while `NOT EXISTS` is always correct. `EXISTS` also stops at the first match and allows complex correlated conditions.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('Query فيها correlated subquery في الـ SELECT بقت بطيئة جداً لما الجدول كبر. تعمل إيه؟', 'A query with a correlated subquery in SELECT became very slow as the table grew. What do you do?'),
      a: t(
        'أشوف الـ EXPLAIN: لو الـ subquery بتتنفذ لكل صف (SubPlan) من غير index، أضيف index على عمود الربط (مثلاً `orders(customer_id, order_date)`)، أو أعيد كتابتها كـ LEFT JOIN على derived table متجمّع مرة واحدة، أو window function. ده بيحوّل O(N×M) لـ scan واحد + hash join.',
        'Check EXPLAIN: if the subquery runs per row (SubPlan) without an index, add an index on the correlation column (e.g. `orders(customer_id, order_date)`), or rewrite it as a LEFT JOIN to a derived table aggregated once, or use a window function. That turns O(N×M) into one scan plus a hash join.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['sql-joins', 'sql-ctes-window-functions', 'sql-select-basics'],
  realWorld: [
    t('حملات الـ marketing: "العملاء اللي اشتروا الشهر اللي فات ومشتروش الشهر ده" = EXCEPT أو NOT EXISTS.', 'Marketing campaigns: "customers who bought last month but not this month" = EXCEPT or NOT EXISTS.'),
    t('صلاحيات الملفات: `WHERE EXISTS (SELECT 1 FROM shares WHERE ...)`.', 'File permissions: `WHERE EXISTS (SELECT 1 FROM shares WHERE ...)`.'),
    t('دمج logs من جداول شهرية مختلفة بـ UNION ALL.', 'Merging logs from monthly tables with UNION ALL.'),
  ],
};

const lessons: Lesson[] = [aggregates, joins, subqueries];
export default lessons;
