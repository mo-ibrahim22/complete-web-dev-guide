import { t, p, h, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * Shared sample dataset used across all lessons of this file ("Souq El-Hara", a small Egyptian online store).
 *
 * customers(id, name, city, email)
 * products(id, name, category, price, stock)
 * orders(id, customer_id, status, order_date, discount)
 * order_items(order_id, product_id, quantity, unit_price)
 */

export const DATASET = `
  customers
  +----+--------------+------------+-----------------+
  | id | name         | city       | email           |
  +----+--------------+------------+-----------------+
  |  1 | Ahmed Hassan | Cairo      | ahmed@mail.com  |
  |  2 | Mona Adel    | Alexandria | mona@mail.com   |
  |  3 | Karim Saleh  | Cairo      | NULL            |
  |  4 | Sara Fathy   | Giza       | sara@mail.com   |
  |  5 | Omar Nabil   | Mansoura   | omar@mail.com   |
  +----+--------------+------------+-----------------+

  products
  +----+------------------+------------+---------+-------+
  | id | name             | category   | price   | stock |
  +----+------------------+------------+---------+-------+
  |  1 | Ful Medames Can  | Grocery    |   25.00 |   120 |
  |  2 | Basmati Rice 5kg | Grocery    |  210.00 |    40 |
  |  3 | Koshary Mix      | Grocery    |   45.50 |     0 |
  |  4 | Electric Kettle  | Appliances |  850.00 |    12 |
  |  5 | Blender          | Appliances | 1500.00 |     5 |
  |  6 | Gift Card        | NULL       |  500.00 |   999 |
  +----+------------------+------------+---------+-------+

  orders
  +-----+-------------+-----------+------------+----------+
  | id  | customer_id | status    | order_date | discount |
  +-----+-------------+-----------+------------+----------+
  | 101 |           1 | delivered | 2026-10-02 |     NULL |
  | 102 |           2 | delivered | 2026-10-05 |    20.00 |
  | 103 |           1 | shipped   | 2026-10-20 |     NULL |
  | 104 |           3 | cancelled | 2026-11-01 |     NULL |
  | 105 |           4 | pending   | 2026-11-10 |    50.00 |
  | 106 |           2 | delivered | 2026-11-12 |     0.00 |
  +-----+-------------+-----------+------------+----------+

  order_items
  +----------+------------+----------+------------+
  | order_id | product_id | quantity | unit_price |
  +----------+------------+----------+------------+
  |      101 |          1 |        4 |      25.00 |
  |      101 |          2 |        1 |     210.00 |
  |      102 |          4 |        1 |     850.00 |
  |      103 |          5 |        1 |    1500.00 |
  |      103 |          1 |        2 |      25.00 |
  |      104 |          3 |        3 |      45.50 |
  |      105 |          2 |        2 |     210.00 |
  |      105 |          6 |        1 |     500.00 |
  |      106 |          1 |       10 |      25.00 |
  +----------+------------+----------+------------+
`;

/* ------------------------------------------------------------------ */
/* Lesson 1: SELECT basics                                             */
/* ------------------------------------------------------------------ */
const selectBasics: Lesson = {
  id: 'sql-select-basics',
  title: t('أساسيات SELECT: إزاي تسأل الداتابيز صح', 'SELECT Basics: Asking the Database the Right Question'),
  summary: t(
    'فئات SQL، ترتيب تنفيذ الـ SELECT الحقيقي، والفلترة والترتيب والـ NULL والـ three-valued logic على داتا متجر مصري صغير.',
    'SQL categories, the real logical execution order of SELECT, filtering, sorting, NULL and three-valued logic on a small Egyptian store dataset.',
  ),
  difficulty: 'beginner',
  minutes: 22,
  prerequisites: ['db-basics-what-is-a-database'],
  objectives: [
    t('تفرق بين DDL و DML و DCL و TCL وتعرف كل أمر تبع أنهي فئة', 'Distinguish DDL, DML, DCL and TCL and classify common statements'),
    t('تحفظ الترتيب المنطقي لتنفيذ الـ SELECT وتستخدمه تفسر أخطاء زي alias مش معروف في الـ WHERE', 'Memorise the logical execution order of SELECT and use it to explain errors such as an unknown alias in WHERE'),
    t('تكتب WHERE صح باستخدام AND/OR و IN و BETWEEN و LIKE و IS NULL وتفهم الـ three-valued logic', 'Write correct WHERE clauses with AND/OR, IN, BETWEEN, LIKE and IS NULL, and understand three-valued logic'),
    t('ترتب النتايج على أكتر من عمود، تتحكم في مكان الـ NULL، وتعمل pagination بـ LIMIT/OFFSET', 'Sort on multiple columns, control NULL placement, and paginate with LIMIT/OFFSET'),
  ],
  sections: [
    sec('what-is-sql', t('يعني إيه SQL وفئاتها', 'What SQL is and its categories'), [
      p(
        "بص، SQL (Structured Query Language) هي لغة **declarative**: إنت بتقول للداتابيز *عايز إيه* مش *تجيبه إزاي*. لما تكتب `SELECT name FROM customers WHERE city = 'Cairo'` إنت مش بتقول \"لف على الصفوف واحد واحد\"؛ الـ query planner هو اللي بيقرر هيستخدم index ولا هيعمل full scan. ده عكس الكود اللي بتكتبه في JavaScript أو PHP خالص، وعشان كده لازم تفكر في **مجموعات (sets)** مش في loops.",
        "SQL (Structured Query Language) is **declarative**: you describe *what* you want, not *how* to fetch it. When you write `SELECT name FROM customers WHERE city = 'Cairo'` you are not saying \"loop over the rows one by one\"; the query planner decides whether to use an index or a full scan. That is the opposite of the imperative code you write in JavaScript or PHP, so you must learn to think in **sets**, not loops.",
      ),
      p(
        "الأوامر بتاعة SQL متقسمة لفئات حسب هي بتعمل إيه. الفئات دي بتفرق معاك في حاجات عملية جداً: مين عنده صلاحية ينفذها، وهل ينفع تعملها rollback، وهل بتعمل implicit commit في MySQL.",
        "SQL statements are grouped into categories by what they do. The grouping matters in practical ways: who is allowed to run them, whether they can be rolled back, and whether they trigger an implicit commit in MySQL.",
      ),
      table(
        [t('الفئة', 'Category'), t('بتعمل إيه', 'Purpose'), t('أمثلة', 'Examples')],
        ['DDL — Data Definition', t('بتعرّف شكل الداتا (الـ schema)', 'Defines structure (the schema)'), '`CREATE`, `ALTER`, `DROP`, `TRUNCATE`'],
        ['DML — Data Manipulation', t('بتقرا وتعدل الصفوف نفسها', 'Reads and changes the rows themselves'), '`SELECT`, `INSERT`, `UPDATE`, `DELETE`'],
        ['DCL — Data Control', t('الصلاحيات: مين يقدر يعمل إيه', 'Permissions: who can do what'), '`GRANT`, `REVOKE`'],
        ['TCL — Transaction Control', t('بتجمع أوامر في وحدة واحدة atomic', 'Groups statements into one atomic unit'), '`BEGIN`, `COMMIT`, `ROLLBACK`, `SAVEPOINT`'],
      ),
      info(
        "ناس كتير بتفصل `SELECT` في فئة لوحدها اسمها DQL (Data Query Language). مفيش مشكلة، المهم تفهم إن `SELECT` مبيغيرش الداتا. وخلي بالك: في MySQL أي أمر DDL (زي `ALTER TABLE`) بيعمل **implicit commit** للـ transaction المفتوحة، إنما في PostgreSQL الـ DDL نفسه transactional وينفع تعمله rollback.",
        "Many people put `SELECT` in its own category called DQL (Data Query Language). That is fine; what matters is that `SELECT` does not change data. Note: in MySQL every DDL statement (like `ALTER TABLE`) causes an **implicit commit** of the open transaction, whereas in PostgreSQL DDL itself is transactional and can be rolled back.",
      ),
      code('sql', `
        -- DDL: define a table
        CREATE TABLE cities (id INT PRIMARY KEY, name VARCHAR(50) NOT NULL);
        -- DML: put and read data
        INSERT INTO cities (id, name) VALUES (1, 'Cairo');
        SELECT name FROM cities;
        -- DCL: allow the reporting user to read only
        GRANT SELECT ON cities TO reporting_user;
        -- TCL: all-or-nothing
        BEGIN;
        UPDATE cities SET name = 'Giza' WHERE id = 1;
        ROLLBACK;
      `, {
        notes: [
          [2, 'أمر DDL بيعمل الجدول نفسه، مش بيلمس صفوف.', 'A DDL statement creates the table itself; it does not touch rows.'],
          [7, 'الـ DCL بيدي user الصلاحية يقرا بس. ده أساس مبدأ least privilege.', 'DCL grants read-only access to a user, the basis of least privilege.'],
          ['9-11', 'الـ `ROLLBACK` بيلغي الـ `UPDATE` كأنه محصلش، فالاسم يفضل Cairo.', '`ROLLBACK` undoes the `UPDATE` as if it never happened, so the name stays Cairo.'],
        ],
      }),
    ]),
    sec('sample-dataset', t('الداتا اللي هنشتغل عليها طول الموديول', 'The dataset used throughout this module'), [
      p(
        "عشان نتعلم بجد لازم نشوف نتايج حقيقية. هنستخدم متجر أونلاين صغير اسمه \"سوق الحارة\" فيه 4 جداول: العملاء، المنتجات، الطلبات، وتفاصيل كل طلب. ارجع للجداول دي كل ما تشوف query في الدروس الجاية وحاول تحسب النتيجة في دماغك قبل ما تبص على الـ output. خلي بالك إن فيه NULL مقصودة: Karim معندوش email، والـ Gift Card ملهاش category، وبعض الطلبات مالهاش discount، و Omar معملش ولا طلب.",
        "To learn properly you need to see real results. We will use a small online shop called \"Souq El-Hara\" with 4 tables: customers, products, orders and order items. Come back to these tables whenever you see a query in the next lessons and try to predict the result before looking at the output. Note the deliberate NULLs: Karim has no email, the Gift Card has no category, some orders have no discount, and Omar never placed an order.",
      ),
      code('text', DATASET, { title: t('جداول سوق الحارة', 'Souq El-Hara tables') }),
      diagram(`
        erDiagram
          customers ||--o{ orders : places
          orders ||--|{ order_items : contains
          products ||--o{ order_items : "appears in"
          customers {
            int id PK
            varchar name
            varchar city
            varchar email
          }
          products {
            int id PK
            varchar name
            varchar category
            decimal price
            int stock
          }
          orders {
            int id PK
            int customer_id FK
            varchar status
            date order_date
            decimal discount
          }
          order_items {
            int order_id FK
            int product_id FK
            int quantity
            decimal unit_price
          }
      `, t('العلاقات بين جداول المتجر', 'Relationships between the store tables')),
      tip(
        "لاحظ إن `order_items` شايل `unit_price` حتى لو السعر موجود في `products`. ده مقصود: سعر المنتج ممكن يتغير بكرة، لكن الفاتورة القديمة لازم تفضل بالسعر اللي العميل دفعه ساعتها.",
        "Notice `order_items` stores `unit_price` even though `products` has a price. That is deliberate: the product price may change tomorrow, but an old invoice must keep the price the customer actually paid.",
      ),
    ]),
    sec('execution-order', t('الترتيب المنطقي لتنفيذ SELECT', 'Logical execution order of SELECT'), [
      p(
        "دي أهم فكرة في الدرس كله. إحنا **بنكتب** الـ query بالترتيب ده: `SELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT`. لكن الداتابيز **بتقيّمها منطقياً** بترتيب تاني خالص. تخيل الكاشير في سوبر ماركت: الأول بيجيب الشنط كلها (FROM)، يشيل اللي مش بتاعك (WHERE)، يقسمها حسب القسم (GROUP BY)، يشيل الأقسام اللي مش عايزها (HAVING)، يكتب في الفاتورة الأعمدة اللي طلبتها (SELECT)، يرتبها (ORDER BY)، وفي الآخر يديك أول كام سطر (LIMIT).",
        "This is the single most important idea in the lesson. We **write** a query in this order: `SELECT ... FROM ... WHERE ... GROUP BY ... HAVING ... ORDER BY ... LIMIT`. But the database **logically evaluates** it in a different order. Picture a supermarket cashier: first grab every bag (FROM), drop the ones that are not yours (WHERE), split them by aisle (GROUP BY), drop the aisles you do not want (HAVING), write the requested columns on the receipt (SELECT), sort them (ORDER BY), and finally hand you the first few lines (LIMIT).",
      ),
      diagram(`
        flowchart LR
          A["1. FROM / JOIN<br/>build the row set"] --> B["2. WHERE<br/>filter rows"]
          B --> C["3. GROUP BY<br/>form groups"]
          C --> D["4. HAVING<br/>filter groups"]
          D --> E["5. SELECT<br/>compute columns and aliases"]
          E --> F["6. DISTINCT<br/>remove duplicates"]
          F --> G["7. ORDER BY<br/>sort"]
          G --> H["8. LIMIT / OFFSET<br/>cut the page"]
      `, t('الترتيب المنطقي: الـ alias بيتولد في خطوة 5، فمينفعش يتشاف في WHERE', 'Logical order: aliases are born at step 5, so WHERE cannot see them')),
      p(
        "الترتيب ده بيفسرلك أخطاء كتير. مثلاً الـ alias اللي بتعمله في الـ `SELECT` لسه **متولدش** وقت ما الـ `WHERE` بيتنفذ، فطبيعي يطلعلك error. لكن الـ `ORDER BY` بييجي بعد الـ `SELECT`، فبيشوف الـ alias عادي.",
        "This order explains many errors. For example, an alias defined in `SELECT` does **not exist yet** when `WHERE` runs, so you get an error. But `ORDER BY` comes after `SELECT`, so it can see the alias.",
      ),
      code('sql', `
        -- Fails: WHERE runs before SELECT creates the alias
        SELECT name, price * 1.14 AS price_with_vat
        FROM products
        WHERE price_with_vat > 500;

        -- Works: repeat the expression in WHERE, use the alias in ORDER BY
        SELECT name, price * 1.14 AS price_with_vat
        FROM products
        WHERE price * 1.14 > 500
        ORDER BY price_with_vat DESC;
      `, {
        notes: [
          [4, 'هنا هيطلع `Unknown column \'price_with_vat\' in \'where clause\'` في MySQL و `column \"price_with_vat\" does not exist` في PostgreSQL.', 'This raises `Unknown column \'price_with_vat\' in \'where clause\'` in MySQL and `column \"price_with_vat\" does not exist` in PostgreSQL.'],
          [9, 'بنكرر الـ expression نفسه. مش هيتحسب مرتين بشكل مؤثر، والـ optimizer ذكي.', 'We repeat the expression itself; the optimizer handles it efficiently.'],
          [10, 'الـ `ORDER BY` بييجي بعد `SELECT` فالـ alias معروف.', '`ORDER BY` runs after `SELECT`, so the alias is visible.'],
        ],
        output: `
          +-----------------+----------------+
          | name            | price_with_vat |
          +-----------------+----------------+
          | Blender         |      1710.0000 |
          | Electric Kettle |       969.0000 |
          | Gift Card       |       570.0000 |
          +-----------------+----------------+
        `,
      }),
      info(
        "كلمة \"منطقي\" مهمة: ده الترتيب اللي بيحدد **المعنى**، مش بالظبط اللي المحرك بيعمله فعلياً. الـ optimizer ممكن يدفع فلتر لتحت أو يستخدم index يرجّع الصفوف مترتبة أصلاً فيستغنى عن الـ sort. بس النتيجة لازم تكون كأنه نفذ بالترتيب ده بالظبط. (ملحوظة: MySQL بيسمح استثنائياً باستخدام الـ alias في `HAVING` و `GROUP BY`، و PostgreSQL بيسمح بيه في `GROUP BY`؛ ده امتداد مش standard.)",
        "The word \"logical\" matters: this order defines the **meaning**, not exactly what the engine physically does. The optimizer may push filters down or use an index that already returns rows sorted, skipping the sort. But the result must be as if it ran in exactly this order. (Note: MySQL exceptionally allows aliases in `HAVING` and `GROUP BY`, and PostgreSQL allows them in `GROUP BY`; that is an extension, not standard SQL.)",
      ),
    ]),
    sec('select-aliases-distinct', t('SELECT والـ aliases و DISTINCT', 'SELECT, aliases and DISTINCT'), [
      p(
        "الـ `SELECT` بيحدد الأعمدة اللي راجعة، وممكن تكون أعمدة جاهزة أو **expressions** محسوبة. الـ `AS` بيدي اسم للعمود في النتيجة (column alias) أو اسم قصير للجدول (table alias). في الكود الحقيقي **متستخدمش** `SELECT *`: بيجيب أعمدة مش محتاجها، بيكسر الكود لو حد زود عمود، وبيمنع الـ covering index إنه يشتغل.",
        "`SELECT` defines the returned columns, which can be stored columns or computed **expressions**. `AS` names a result column (column alias) or gives a table a short name (table alias). In real code **avoid** `SELECT *`: it fetches columns you do not need, breaks code when someone adds a column, and prevents covering indexes from being used.",
      ),
      code('sql', `
        SELECT p.name            AS product,
               p.price,
               ROUND(p.price * 1.14, 2) AS price_with_vat,
               p.stock > 0       AS in_stock
        FROM products AS p
        WHERE p.category = 'Appliances';
      `, {
        notes: [
          [1, '`p.name` معناه عمود name من الجدول اللي اسمه المستعار `p`.', '`p.name` means the name column of the table aliased as `p`.'],
          [3, '`ROUND(..., 2)` بيقرب لرقمين عشريين. الضريبة 14% زي الـ VAT في مصر.', '`ROUND(..., 2)` rounds to two decimals; 14% matches Egypt\'s VAT rate.'],
          [4, 'expression بيرجع boolean. في MySQL هيظهر 1/0 وفي PostgreSQL هيظهر t/f.', 'A boolean expression: MySQL shows 1/0, PostgreSQL shows t/f.'],
          [5, 'الـ table alias بيخلي الـ query أقصر، وهيبقى ضروري في الـ joins.', 'A table alias shortens the query and becomes essential with joins.'],
        ],
        output: `
          +-----------------+---------+----------------+----------+
          | product         | price   | price_with_vat | in_stock |
          +-----------------+---------+----------------+----------+
          | Electric Kettle |  850.00 |         969.00 |        1 |
          | Blender         | 1500.00 |        1710.00 |        1 |
          +-----------------+---------+----------------+----------+
        `,
      }),
      h('DISTINCT', 'DISTINCT'),
      p(
        "الـ `DISTINCT` بيشيل الصفوف المكررة **من النتيجة النهائية** بناءً على كل الأعمدة اللي في الـ `SELECT` مع بعض، مش عمود واحد. يعني `SELECT DISTINCT city, name` هيرجع كل الصفوف تقريباً لأن الاتنين مع بعض unique. والـ NULL بيتعامل كقيمة واحدة في الـ DISTINCT.",
        "`DISTINCT` removes duplicate rows **from the final result**, based on all selected columns together, not one column. So `SELECT DISTINCT city, name` returns nearly every row because the pair is unique. NULLs are treated as one value for DISTINCT.",
      ),
      code('sql', `
        SELECT DISTINCT city
        FROM customers
        ORDER BY city;
      `, {
        output: `
          +------------+
          | city       |
          +------------+
          | Alexandria |
          | Cairo      |
          | Giza       |
          | Mansoura   |
          +------------+
        `,
      }),
      mistake(
        "استخدام `DISTINCT` عشان \"تداري\" صفوف مكررة طلعت من join غلط. لو النتيجة فيها تكرار مش متوقع، غالباً الـ join شرطه ناقص أو بيعمل fan-out (هنشوفه في [[sql-joins]]). الـ `DISTINCT` هنا بيخبي الـ bug وبيبطّأ الـ query كمان لأنه محتاج sort أو hash.",
        "Using `DISTINCT` to \"hide\" duplicates produced by a wrong join. Unexpected duplicates usually mean a missing join condition or a fan-out (see [[sql-joins]]). `DISTINCT` hides the bug and slows the query, since it needs a sort or hash.",
      ),
    ]),
    sec('where-filtering', t('الفلترة بـ WHERE والـ three-valued logic', 'Filtering with WHERE and three-valued logic'), [
      p(
        "الـ `WHERE` بيقيّم شرط على كل صف، والصف بيعدي **بس لو الشرط TRUE**. عندك مقارنات (`=`, `<>`, `<`, `>`, `<=`, `>=`) ومنطق (`AND`, `OR`, `NOT`) وكمان operators مختصرة زي `IN` و `BETWEEN` و `LIKE`.",
        "`WHERE` evaluates a predicate per row, and a row passes **only if the predicate is TRUE**. You have comparisons (`=`, `<>`, `<`, `>`, `<=`, `>=`), logic (`AND`, `OR`, `NOT`), plus shorthand operators such as `IN`, `BETWEEN` and `LIKE`.",
      ),
      h('أولوية AND و OR', 'AND/OR precedence'),
      p(
        "الـ `AND` أولويته أعلى من `OR`، زي الضرب والجمع في الرياضة. عايز طلبات Ahmed أو Mona اللي اتسلمت؟ لو كتبتها من غير أقواس هتطلعلك نتيجة غلط وساكتة، ودي أخطر نوع bugs.",
        "`AND` binds tighter than `OR`, like multiplication versus addition. Want delivered orders of Ahmed or Mona? Without parentheses you get a silently wrong result, the most dangerous kind of bug.",
      ),
      code('sql', `
        -- Wrong: parsed as customer_id = 1 OR (customer_id = 2 AND status = 'delivered')
        SELECT id, customer_id, status
        FROM orders
        WHERE customer_id = 1 OR customer_id = 2 AND status = 'delivered';
      `, {
        notes: [[4, 'الطلب 103 (shipped) دخل غلط لأن شرط الـ status اتطبق على Mona بس.', 'Order 103 (shipped) sneaks in because the status filter applies only to Mona.']],
        output: `
          +-----+-------------+-----------+
          | id  | customer_id | status    |
          +-----+-------------+-----------+
          | 101 |           1 | delivered |
          | 102 |           2 | delivered |
          | 103 |           1 | shipped   |
          | 106 |           2 | delivered |
          +-----+-------------+-----------+
        `,
      }),
      code('sql', `
        -- Right: explicit parentheses, or better, IN
        SELECT id, customer_id, status
        FROM orders
        WHERE customer_id IN (1, 2)
          AND status = 'delivered';
      `, {
        output: `
          +-----+-------------+-----------+
          | id  | customer_id | status    |
          +-----+-------------+-----------+
          | 101 |           1 | delivered |
          | 102 |           2 | delivered |
          | 106 |           2 | delivered |
          +-----+-------------+-----------+
        `,
      }),
      h('IN و BETWEEN و LIKE', 'IN, BETWEEN and LIKE'),
      code('sql', `
        SELECT name, price FROM products
        WHERE price BETWEEN 45.50 AND 850;

        SELECT name FROM products
        WHERE name LIKE 'K%' OR name LIKE '%Kettle';

        SELECT name FROM customers
        WHERE name LIKE '_ara%';
      `, {
        notes: [
          [2, '`BETWEEN` شامل الطرفين: يعني `>= 45.50 AND <= 850`. فالـ Koshary Mix (45.50) والـ Kettle (850) داخلين.', '`BETWEEN` is inclusive on both ends: `>= 45.50 AND <= 850`, so Koshary Mix (45.50) and the Kettle (850) are included.'],
          [5, '`%` معناها أي عدد حروف (حتى صفر). Koshary Mix بيبدأ بـ K، و Electric Kettle بيخلص بـ Kettle.', '`%` matches any number of characters (even zero). Koshary Mix starts with K; Electric Kettle ends with Kettle.'],
          [8, '`_` معناها حرف واحد بالظبط، فـ `_ara%` بتجيب Sara Fathy.', '`_` matches exactly one character, so `_ara%` matches Sara Fathy.'],
        ],
        output: `
          -- query 1
          Basmati Rice 5kg | 210.00
          Koshary Mix      |  45.50
          Electric Kettle  | 850.00
          Gift Card        | 500.00
          -- query 2
          Koshary Mix
          Electric Kettle
          -- query 3
          Sara Fathy
        `,
      }),
      warn(
        "حساسية الـ LIKE للحروف الكبيرة والصغيرة بتعتمد على الـ collation. في MySQL الـ collation الافتراضي `utf8mb4_0900_ai_ci` (الـ ci = case-insensitive) فـ `'k%'` هتجيب Koshary. في PostgreSQL الـ `LIKE` case-sensitive، واستخدم `ILIKE` لو عايز تتجاهل الحالة. وكمان `LIKE '%kettle'` (wildcard في الأول) **مينفعش يستخدم B-tree index** عادي، فبيعمل full scan.",
        "LIKE case sensitivity depends on collation. MySQL's default `utf8mb4_0900_ai_ci` (ci = case-insensitive) makes `'k%'` match Koshary. PostgreSQL's `LIKE` is case-sensitive; use `ILIKE` to ignore case. Also, `LIKE '%kettle'` (leading wildcard) **cannot use a regular B-tree index**, so it scans the whole table.",
      ),
      h('NULL والـ three-valued logic', 'NULL and three-valued logic'),
      p(
        "الـ NULL مش صفر ومش string فاضي؛ معناه **\"مش معروف\"**. وأي مقارنة مع حاجة مش معروفة نتيجتها مش TRUE ولا FALSE، نتيجتها **UNKNOWN**. عشان كده SQL فيها منطق بتلات قيم. والـ `WHERE` بيعدّي الصف بس لو TRUE، فالـ UNKNOWN بيتعامل زي FALSE. عشان كده `email = NULL` عمرها ما هترجع حاجة؛ لازم تستخدم `IS NULL` أو `IS NOT NULL`.",
        "NULL is not zero and not an empty string; it means **\"unknown\"**. Any comparison with an unknown value is neither TRUE nor FALSE but **UNKNOWN**, so SQL uses three-valued logic. `WHERE` passes a row only on TRUE, so UNKNOWN behaves like FALSE. That is why `email = NULL` never returns anything; you must use `IS NULL` or `IS NOT NULL`.",
      ),
      table(
        ['A', 'B', 'A AND B', 'A OR B', 'NOT A'],
        ['TRUE', 'UNKNOWN', 'UNKNOWN', 'TRUE', 'FALSE'],
        ['FALSE', 'UNKNOWN', 'FALSE', 'UNKNOWN', 'TRUE'],
        ['UNKNOWN', 'UNKNOWN', 'UNKNOWN', 'UNKNOWN', 'UNKNOWN'],
      ),
      code('sql', `
        SELECT name FROM customers WHERE email = NULL;       -- 0 rows!
        SELECT name FROM customers WHERE email IS NULL;      -- Karim Saleh

        SELECT name, category FROM products
        WHERE category <> 'Grocery';
      `, {
        notes: [
          [1, '`NULL = NULL` نفسها UNKNOWN، فمفيش صف هيعدي أبداً.', '`NULL = NULL` is itself UNKNOWN, so no row ever passes.'],
          ['4-5', 'الـ Gift Card مش هتظهر! `NULL <> \'Grocery\'` بتدي UNKNOWN. لو عايزها: `WHERE category <> \'Grocery\' OR category IS NULL`، أو في PostgreSQL/MySQL 8: `category IS DISTINCT FROM \'Grocery\'` (MySQL بيستخدم `NOT (category <=> \'Grocery\')`).', 'The Gift Card is missing! `NULL <> \'Grocery\'` is UNKNOWN. To include it: `WHERE category <> \'Grocery\' OR category IS NULL`, or in PostgreSQL `category IS DISTINCT FROM \'Grocery\'` (MySQL: `NOT (category <=> \'Grocery\')`).'],
        ],
        output: `
          +-----------------+------------+
          | name            | category   |
          +-----------------+------------+
          | Electric Kettle | Appliances |
          | Blender         | Appliances |
          +-----------------+------------+
        `,
      }),
      mistake(
        "إنك تفترض إن `WHERE x <> 'A'` + `WHERE x = 'A'` بيغطوا كل الصفوف. الصفوف اللي فيها NULL مش في الاتنين! ده بيعمل bugs في التقارير: مجموع الـ \"Grocery\" والـ \"مش Grocery\" مش هيساوي عدد المنتجات.",
        "Assuming `WHERE x <> 'A'` plus `WHERE x = 'A'` cover every row. NULL rows are in neither! This breaks reports: the \"Grocery\" count plus the \"non-Grocery\" count will not equal the product count.",
      ),
    ]),
    sec('order-limit', t('ORDER BY و LIMIT/OFFSET', 'ORDER BY and LIMIT/OFFSET'), [
      p(
        "من غير `ORDER BY` **مفيش أي ضمان لترتيب الصفوف**، حتى لو شكلها مترتبة بالـ id النهارده. بكرة بعد update أو parallel scan الترتيب ممكن يتغير. الترتيب ممكن يبقى على أكتر من عمود: الأول بيرتب بالعمود الأول، ولما يتساووا بيرتب بالتاني، وهكذا. وكل عمود له اتجاهه `ASC` (افتراضي) أو `DESC`.",
        "Without `ORDER BY` there is **no guarantee of row order**, even if rows look sorted by id today. After an update or a parallel scan the order can change. Sorting can use several columns: first by the first column, ties broken by the second, and so on. Each column has its own direction, `ASC` (default) or `DESC`.",
      ),
      code('sql', `
        SELECT name, category, price
        FROM products
        ORDER BY category ASC, price DESC;
      `, {
        notes: [[3, 'جوه كل category بيرتب بالسعر من الأغلى للأرخص.', 'Within each category, sort from most to least expensive.']],
        output: `
          -- PostgreSQL (NULLs sort LAST in ASC)
          +------------------+------------+---------+
          | name             | category   | price   |
          +------------------+------------+---------+
          | Blender          | Appliances | 1500.00 |
          | Electric Kettle  | Appliances |  850.00 |
          | Basmati Rice 5kg | Grocery    |  210.00 |
          | Koshary Mix      | Grocery    |   45.50 |
          | Ful Medames Can  | Grocery    |   25.00 |
          | Gift Card        | NULL       |  500.00 |
          +------------------+------------+---------+
          -- MySQL puts the Gift Card (NULL) FIRST instead
        `,
      }),
      table(
        [t('الحالة', 'Case'), 'PostgreSQL', 'MySQL'],
        [t('مكان الـ NULL في ASC', 'NULL position in ASC'), t('في الآخر', 'Last'), t('في الأول', 'First')],
        [t('مكان الـ NULL في DESC', 'NULL position in DESC'), t('في الأول', 'First'), t('في الآخر', 'Last')],
        [t('تتحكم فيه إزاي', 'How to control it'), '`ORDER BY category NULLS FIRST / NULLS LAST`', '`ORDER BY category IS NULL, category`'],
      ),
      p(
        "في MySQL مفيش `NULLS LAST`، فبنستخدم trick: `category IS NULL` بترجع 0 للقيم العادية و 1 للـ NULL، فلما نرتب بيها الأول الـ NULL بتروح للآخر.",
        "MySQL has no `NULLS LAST`, so we use a trick: `category IS NULL` returns 0 for normal values and 1 for NULL, so sorting by it first pushes NULLs to the end.",
      ),
      h('LIMIT و OFFSET', 'LIMIT and OFFSET'),
      code('sql', `
        -- Page 1: 3 most expensive products
        SELECT name, price FROM products
        ORDER BY price DESC, id
        LIMIT 3;

        -- Page 2
        SELECT name, price FROM products
        ORDER BY price DESC, id
        LIMIT 3 OFFSET 3;
      `, {
        notes: [
          [3, 'زودنا `id` كـ tie-breaker. لو منتجين بنفس السعر من غيره، ممكن منتج يظهر في الصفحتين أو ميظهرش خالص.', 'We add `id` as a tie-breaker; without it, two products with the same price could appear on both pages or neither.'],
          [9, '`OFFSET 3` معناها: اقرا 3 صفوف وارميهم. في SQL Server/standard بتتكتب `OFFSET 3 ROWS FETCH NEXT 3 ROWS ONLY`.', '`OFFSET 3` means read 3 rows and throw them away. The standard/SQL Server form is `OFFSET 3 ROWS FETCH NEXT 3 ROWS ONLY`.'],
        ],
        output: `
          -- page 1                 -- page 2
          Blender          1500.00  Basmati Rice 5kg  210.00
          Electric Kettle   850.00  Koshary Mix        45.50
          Gift Card         500.00  Ful Medames Can    25.00
        `,
      }),
      warn(
        "الـ `OFFSET` بيقرا كل الصفوف اللي قبله وبيرميها. `OFFSET 100000` يعني الداتابيز قرت 100,000 صف عشان ترجعلك 20. للجداول الكبيرة استخدم **keyset (cursor) pagination**: `WHERE (price, id) < (:last_price, :last_id) ORDER BY price DESC, id DESC LIMIT 20`. التفاصيل في [[api-design|API design]] و [[sql-indexes-explain]].",
        "`OFFSET` reads and discards every preceding row. `OFFSET 100000` means the database reads 100,000 rows to return 20. For large tables use **keyset (cursor) pagination**: `WHERE (price, id) < (:last_price, :last_id) ORDER BY price DESC, id DESC LIMIT 20`. Details in [[api-design|API design]] and [[sql-indexes-explain]].",
      ),
      best(
        "اعمل عادة: أي query فيها `LIMIT` لازم يكون فيها `ORDER BY` على أعمدة unique في مجموعها (غالباً بإضافة الـ primary key في الآخر). كده الـ pagination بتاعتك deterministic.",
        "Make it a habit: any query with `LIMIT` must have an `ORDER BY` whose columns are unique together (usually by appending the primary key). That makes your pagination deterministic.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه `SELECT price * 2 AS doubled FROM products WHERE doubled > 100` بيدي error؟', 'Why does `SELECT price * 2 AS doubled FROM products WHERE doubled > 100` fail?'),
      options: [
        t('عشان `AS` مش مسموحة مع expressions', 'Because `AS` is not allowed on expressions'),
        t('عشان الـ WHERE بيتنفذ منطقياً قبل الـ SELECT فالـ alias لسه مش موجود', 'Because WHERE is logically evaluated before SELECT, so the alias does not exist yet'),
        t('عشان لازم تكتب `ORDER BY` الأول', 'Because you must write `ORDER BY` first'),
        t('عشان الـ alias لازم يبقى بين علامتين تنصيص', 'Because the alias must be quoted'),
      ],
      answer: 1,
      explanation: t('الترتيب المنطقي: FROM ← WHERE ← GROUP BY ← HAVING ← SELECT ← ORDER BY ← LIMIT. الـ alias بيتولد في SELECT.', 'Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. Aliases are created in SELECT.'),
      difficulty: 'beginner',
    },
    {
      q: t('كام صف هترجع `SELECT * FROM products WHERE category <> \'Grocery\'` على داتا سوق الحارة؟', 'How many rows does `SELECT * FROM products WHERE category <> \'Grocery\'` return on the Souq El-Hara data?'),
      options: [t('3', '3'), t('2', '2'), t('6', '6'), t('0', '0')],
      answer: 1,
      explanation: t('الـ Kettle والـ Blender بس. الـ Gift Card الـ category بتاعها NULL والمقارنة بتدي UNKNOWN فبيتشال.', 'Only the Kettle and Blender. The Gift Card has a NULL category; the comparison yields UNKNOWN, so it is filtered out.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي جملة عن `BETWEEN 10 AND 20` صح؟', 'Which statement about `BETWEEN 10 AND 20` is correct?'),
      options: [
        t('بتشمل 10 و 20', 'It includes both 10 and 20'),
        t('بتستثني 20', 'It excludes 20'),
        t('بتستثني الطرفين', 'It excludes both ends'),
        t('بتشتغل على الأرقام بس', 'It only works on numbers'),
      ],
      answer: 0,
      explanation: t('`BETWEEN a AND b` = `>= a AND <= b`. وبتشتغل على التواريخ والنصوص كمان. خلي بالك مع الـ timestamps: `BETWEEN \'2026-10-01\' AND \'2026-10-31\'` هتفوّت أي حاجة بعد نص ليل 31.', '`BETWEEN a AND b` equals `>= a AND <= b`, and it works on dates and strings too. Beware with timestamps: `BETWEEN \'2026-10-01\' AND \'2026-10-31\'` misses anything after midnight on the 31st.'),
      difficulty: 'beginner',
    },
    {
      q: t('`TRUNCATE` و `GRANT` و `COMMIT` تبع أنهي فئات بالترتيب؟', 'Which categories do `TRUNCATE`, `GRANT` and `COMMIT` belong to, in order?'),
      options: [t('DML, DCL, TCL', 'DML, DCL, TCL'), t('DDL, DCL, TCL', 'DDL, DCL, TCL'), t('DDL, TCL, DCL', 'DDL, TCL, DCL'), t('DML, DDL, TCL', 'DML, DDL, TCL')],
      answer: 1,
      explanation: t('`TRUNCATE` بيتعامل كـ DDL (بيعيد إنشاء الجدول فعلياً)، `GRANT` صلاحيات يعني DCL، و`COMMIT` تحكم في الـ transaction يعني TCL.', '`TRUNCATE` is treated as DDL (it effectively recreates the table), `GRANT` is permissions (DCL), and `COMMIT` controls transactions (TCL).'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('تقرير المنتجات اللي محتاجة restock', 'Restock report'),
      difficulty: 'beginner',
      requirements: [
        t('رجّع اسم المنتج والـ stock والسعر للمنتجات اللي الـ stock بتاعها أقل من 50', 'Return product name, stock and price for products with stock below 50'),
        t('استثني الـ Gift Card (المنتجات اللي ملهاش category)', 'Exclude the Gift Card (products without a category)'),
        t('رتب من الأقل stock للأعلى، ولو اتساووا بالسعر من الأغلى', 'Sort by stock ascending, ties by price descending'),
      ],
      hints: [
        t('استخدم `IS NOT NULL` مش `<> NULL`', 'Use `IS NOT NULL`, not `<> NULL`'),
        t('الـ ORDER BY على عمودين باتجاهين مختلفين', 'ORDER BY two columns with different directions'),
      ],
      expected: t('Koshary Mix (0)، Blender (5)، Electric Kettle (12)، Basmati Rice 5kg (40)', 'Koshary Mix (0), Blender (5), Electric Kettle (12), Basmati Rice 5kg (40)'),
      solution: {
        lang: 'sql',
        code: `SELECT name, stock, price
FROM products
WHERE stock < 50
  AND category IS NOT NULL
ORDER BY stock ASC, price DESC;

-- +------------------+-------+---------+
-- | name             | stock | price   |
-- +------------------+-------+---------+
-- | Koshary Mix      |     0 |   45.50 |
-- | Blender          |     5 | 1500.00 |
-- | Electric Kettle  |    12 |  850.00 |
-- | Basmati Rice 5kg |    40 |  210.00 |
-- +------------------+-------+---------+`,
      },
      explanation: t(
        'الـ Gift Card الـ stock بتاعها 999 أصلاً، لكن شرط `IS NOT NULL` بيوضح النية ويحمي التقرير لو اتغيرت الداتا. والـ tie-breaker بالسعر بيخلي الترتيب ثابت.',
        'The Gift Card has 999 in stock anyway, but `IS NOT NULL` states the intent and protects the report if data changes. The price tie-breaker keeps the order stable.',
      ),
    },
    {
      title: t('صلّح الـ query دي', 'Fix this query'),
      difficulty: 'beginner',
      requirements: [
        t('الـ query: `SELECT name FROM customers WHERE city = \'Cairo\' OR city = \'Giza\' AND email = NULL` المفروض ترجع عملاء القاهرة أو الجيزة اللي ملهمش email', 'The query `SELECT name FROM customers WHERE city = \'Cairo\' OR city = \'Giza\' AND email = NULL` should return Cairo or Giza customers without an email'),
        t('حدد المشكلتين وصلحهم', 'Identify both bugs and fix them'),
      ],
      hints: [t('واحدة في الأولوية وواحدة في الـ NULL', 'One is precedence, one is NULL')],
      expected: t('Karim Saleh بس', 'Only Karim Saleh'),
      solution: {
        lang: 'sql',
        code: `SELECT name
FROM customers
WHERE city IN ('Cairo', 'Giza')
  AND email IS NULL;
-- Karim Saleh`,
      },
      explanation: t(
        'الأصلية بتترجم لـ `city = \'Cairo\' OR (city = \'Giza\' AND email = NULL)`. الجزء التاني دايماً UNKNOWN، فكانت بترجع كل عملاء القاهرة (Ahmed و Karim). الحل: `IN` بدل الـ OR، و `IS NULL` بدل `= NULL`.',
        'The original parses as `city = \'Cairo\' OR (city = \'Giza\' AND email = NULL)`. The second part is always UNKNOWN, so it returned every Cairo customer (Ahmed and Karim). Fix: `IN` instead of OR, and `IS NULL` instead of `= NULL`.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الترتيب المنطقي لتنفيذ الـ SELECT وليه بيفرق.', 'Explain the logical execution order of SELECT and why it matters.'),
      a: t(
        'FROM/JOIN ← WHERE ← GROUP BY ← HAVING ← SELECT ← DISTINCT ← ORDER BY ← LIMIT. بيفرق لأنه بيحدد إيه اللي متاح في كل خطوة: مينفعش تستخدم alias أو aggregate في WHERE، الـ HAVING بس اللي يفلتر على aggregates، والـ ORDER BY يقدر يستخدم الـ aliases. وكمان بيوضح إن الـ LIMIT بيتطبق بعد الترتيب، فـ ORDER BY من غير LIMIT ثابت ممكن يدي صفحات مش deterministic. ده ترتيب منطقي؛ الـ optimizer حر في التنفيذ الفعلي طالما النتيجة واحدة.',
        'FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT. It matters because it defines what is visible at each step: you cannot use an alias or an aggregate in WHERE, only HAVING filters on aggregates, and ORDER BY can use aliases. It also shows that LIMIT applies after sorting, so a non-unique ORDER BY makes pages non-deterministic. It is a logical order; the optimizer may execute differently as long as the result is the same.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [
        t('ليه MySQL بيسمح بالـ alias في HAVING؟', 'Why does MySQL allow aliases in HAVING?'),
        t('إمتى الـ optimizer يستغنى عن خطوة الـ sort؟', 'When can the optimizer skip the sort step?'),
      ],
      mistakes: [
        t('إنك تقول إن SELECT بيتنفذ الأول عشان مكتوب الأول', 'Saying SELECT runs first because it is written first'),
        t('إنك تخلط بين الترتيب المنطقي وخطة التنفيذ الفعلية', 'Confusing the logical order with the physical execution plan'),
      ],
    },
    {
      q: t('ليه `WHERE col = NULL` مبترجعش صفوف؟ وإيه الحل؟', 'Why does `WHERE col = NULL` return no rows, and what is the fix?'),
      a: t(
        'لأن SQL بتستخدم three-valued logic، وأي مقارنة مع NULL نتيجتها UNKNOWN مش TRUE، والـ WHERE بيعدي TRUE بس. الحل `IS NULL` / `IS NOT NULL`، أو `IS DISTINCT FROM` في PostgreSQL، أو الـ null-safe operator `<=>` في MySQL. نفس المشكلة بتظهر في `<>` و `NOT IN` لو فيه NULL في القايمة.',
        'Because SQL uses three-valued logic: any comparison with NULL yields UNKNOWN, not TRUE, and WHERE only passes TRUE. Use `IS NULL` / `IS NOT NULL`, `IS DISTINCT FROM` in PostgreSQL, or MySQL\'s null-safe `<=>`. The same issue appears with `<>` and with `NOT IN` when the list contains a NULL.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إيه نتيجة `NOT IN (1, 2, NULL)`؟', 'What does `NOT IN (1, 2, NULL)` evaluate to?')],
      mistakes: [t('إنك تقول إن NULL زي الصفر أو الـ string الفاضي', 'Saying NULL is like zero or an empty string')],
    },
    {
      q: t('عندك endpoint بيعمل `LIMIT 20 OFFSET 200000` وبطيء جداً. تعمل إيه؟', 'An endpoint runs `LIMIT 20 OFFSET 200000` and is very slow. What do you do?'),
      a: t(
        'الـ OFFSET بيخلي الداتابيز تقرا 200,020 صف وترمي أغلبهم. الحل keyset pagination: العميل يبعت آخر قيمة شافها (مثلاً `created_at` و `id`) والـ query تبقى `WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20` مع composite index على `(created_at, id)`. التكلفة كده ثابتة تقريباً مهما كانت الصفحة. العيب إنك متقدرش تنط لصفحة رقم 500 مباشرة.',
        'OFFSET makes the database read 200,020 rows and discard most of them. Use keyset pagination: the client sends the last values it saw (e.g. `created_at` and `id`) and the query becomes `WHERE (created_at, id) < (?, ?) ORDER BY created_at DESC, id DESC LIMIT 20` with a composite index on `(created_at, id)`. Cost stays roughly constant for any page. The trade-off is you cannot jump directly to page 500.',
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('إزاي تعمل نفس الحاجة في Laravel؟', 'How do you do the same in Laravel?')],
      mistakes: [t('إنك تزود index على عمود مش في الـ ORDER BY وتفتكر إنه هيحل', 'Adding an index on a column not in the ORDER BY and expecting it to help')],
    },
  ],
  related: ['sql-aggregates-group-by', 'sql-joins', 'db-basics', 'sql-indexes-explain', 'api-design'],
  realWorld: [
    t('صفحة منتجات في e-commerce: فلترة بالسعر والقسم (`BETWEEN` و `IN`) وترتيب وpagination.', 'An e-commerce product listing: price/category filters (`BETWEEN`, `IN`), sorting and pagination.'),
    t('شاشة بحث عن عملاء في CRM بـ `LIKE \'prefix%\'` عشان تستفيد من الـ index.', 'A CRM customer search using `LIKE \'prefix%\'` so it can use an index.'),
    t('تقارير بتطلع أرقام غلط عشان حد نسي إن الـ NULL مش داخل في `<>`.', 'Reports showing wrong totals because someone forgot NULL rows are excluded by `<>`.'),
  ],
};

/* ------------------------------------------------------------------ */
/* Lesson 2: Modifying data                                            */
/* ------------------------------------------------------------------ */
const modifyingData: Lesson = {
  id: 'sql-modifying-data',
  title: t('تعديل الداتا: INSERT و UPDATE و DELETE و Upserts', 'Modifying Data: INSERT, UPDATE, DELETE and Upserts'),
  summary: t(
    'إزاي تضيف وتعدل وتمسح داتا بأمان: RETURNING، الـ UPDATE مع JOIN، الفرق بين DELETE و TRUNCATE و DROP، الـ upserts، الـ soft deletes، والـ SQL injection.',
    'How to insert, update and delete safely: RETURNING, UPDATE with JOIN, DELETE vs TRUNCATE vs DROP, upserts, soft deletes and SQL injection.',
  ),
  difficulty: 'beginner',
  minutes: 22,
  prerequisites: ['sql-select-basics'],
  objectives: [
    t('تكتب INSERT بأشكاله: صف واحد، كذا صف، INSERT…SELECT، وترجع الـ id الجديد', 'Write every INSERT form: single row, multi-row, INSERT…SELECT, and retrieve the generated id'),
    t('تعمل UPDATE و DELETE بأمان وتعرف تحمي نفسك من نسيان الـ WHERE', 'Run UPDATE and DELETE safely and protect yourself from a missing WHERE'),
    t('تفرق بين DELETE و TRUNCATE و DROP وتختار upsert مناسب في MySQL و PostgreSQL', 'Distinguish DELETE, TRUNCATE and DROP and choose the right upsert in MySQL and PostgreSQL'),
    t('تفهم الـ soft deletes وتكتب queries محمية من الـ SQL injection', 'Understand soft deletes and write injection-proof parameterized queries'),
  ],
  sections: [
    sec('insert', t('INSERT بكل أشكاله', 'INSERT in all its forms'), [
      p(
        "الـ `INSERT` بيضيف صفوف جديدة. **دايماً اكتب أسماء الأعمدة** صراحة: لو حد زود عمود في الجدول بكرة، الـ `INSERT INTO customers VALUES (...)` من غير أعمدة هيضرب أو، أسوأ، هيحط القيم في أعمدة غلط. الأعمدة اللي مش هتكتبها هتاخد الـ `DEFAULT` بتاعها (أو NULL لو مفيش default)، والـ `id` بيتولد لوحده.",
        "`INSERT` adds new rows. **Always list the columns** explicitly: if someone adds a column tomorrow, `INSERT INTO customers VALUES (...)` without a column list breaks or, worse, puts values in the wrong columns. Omitted columns get their `DEFAULT` (or NULL if none), and the `id` is generated automatically.",
      ),
      code('sql', `
        -- Single row
        INSERT INTO customers (name, city, email)
        VALUES ('Youssef Ali', 'Tanta', 'youssef@mail.com');

        -- Multi-row: one statement, one round trip, one transaction
        INSERT INTO products (name, category, price, stock)
        VALUES ('Frozen Molokhia', 'Grocery', 30.00, 60),
               ('Air Fryer',       'Appliances', 3200.00, 8),
               ('Ramadan Lantern', NULL, 150.00, 25);
      `, {
        notes: [
          ['2-3', 'الـ `id` مش مكتوب، فالداتابيز هتولده (6). أي عمود زي `created_at` بـ default هياخد قيمته.', '`id` is omitted so the database generates it (6). Any column like `created_at` with a default gets filled.'],
          ['6-9', 'الـ multi-row insert أسرع بكتير من 3 inserts منفصلة: round trip واحد للسيرفر، والـ commit مرة واحدة. لو صف واحد فشل (مثلاً violation) الـ statement كله بيفشل.', 'A multi-row insert is much faster than 3 separate inserts: one round trip and one commit. If one row fails (e.g. a constraint violation) the whole statement fails.'],
        ],
        output: `
          Query OK, 1 row affected
          Query OK, 3 rows affected
          Records: 3  Duplicates: 0  Warnings: 0
        `,
      }),
      h('إزاي ترجع الـ id الجديد: RETURNING', 'Getting the new id back: RETURNING'),
      p(
        "بعد ما تعمل insert غالباً محتاج الـ id عشان تعمل insert للـ order_items. PostgreSQL عندها `RETURNING` اللي بيرجع أي أعمدة من الصفوف اللي اتأثرت في نفس الـ statement، وبتشتغل مع `UPDATE` و `DELETE` كمان. MySQL معندهاش `RETURNING`، فبتستخدم `LAST_INSERT_ID()` اللي بترجع أول id اتولد في الـ connection بتاعتك (آمنة مع الـ concurrency لأنها per-connection).",
        "After an insert you usually need the id to insert the order items. PostgreSQL has `RETURNING`, which returns any columns of the affected rows in the same statement, and it works with `UPDATE` and `DELETE` too. MySQL has no `RETURNING`; use `LAST_INSERT_ID()`, which returns the first id generated on *your* connection (concurrency-safe because it is per-connection).",
      ),
      code('sql', `
        -- PostgreSQL
        INSERT INTO orders (customer_id, status, order_date)
        VALUES (5, 'pending', CURRENT_DATE)
        RETURNING id, status, order_date;

        -- MySQL
        INSERT INTO orders (customer_id, status, order_date)
        VALUES (5, 'pending', CURRENT_DATE);
        SELECT LAST_INSERT_ID();
      `, {
        notes: [
          [4, 'في round trip واحد رجعلك الـ id اللي اتولد وأي defaults اتحطت.', 'In one round trip you get the generated id and any applied defaults.'],
          [9, 'لو عملت multi-row insert، `LAST_INSERT_ID()` بترجع id **أول** صف مش آخر صف.', 'After a multi-row insert, `LAST_INSERT_ID()` returns the **first** row\'s id, not the last.'],
        ],
        output: `
           id  | status  | order_date
          -----+---------+------------
           107 | pending | 2026-11-29
          (1 row)
        `,
      }),
      version('PostgreSQL 8.2+ (`RETURNING`)، MariaDB 10.5+ (`INSERT ... RETURNING`). MySQL 8 لسه معندهاش RETURNING.', 'PostgreSQL 8.2+ (`RETURNING`), MariaDB 10.5+ (`INSERT ... RETURNING`). MySQL 8 still has no RETURNING.'),
      h('INSERT … SELECT', 'INSERT … SELECT'),
      p(
        "ممكن تملا جدول من نتيجة query مباشرة من غير ما الداتا تعدي على الـ application خالص. مثال: أرشفة طلبات أكتوبر اللي اتسلمت في جدول `orders_archive`.",
        "You can fill a table straight from a query result without the data ever touching your application. Example: archiving October's delivered orders into `orders_archive`.",
      ),
      code('sql', `
        INSERT INTO orders_archive (id, customer_id, status, order_date)
        SELECT id, customer_id, status, order_date
        FROM orders
        WHERE status = 'delivered'
          AND order_date >= '2026-10-01'
          AND order_date <  '2026-11-01';
      `, {
        notes: [['5-6', 'نطاق نص مفتوح (`>=` و `<`) أأمن من `BETWEEN` مع التواريخ والـ timestamps.', 'A half-open range (`>=` and `<`) is safer than `BETWEEN` for dates and timestamps.']],
        output: 'Query OK, 2 rows affected   -- orders 101 and 102',
      }),
    ]),
    sec('update', t('UPDATE وخطر نسيان الـ WHERE', 'UPDATE and the missing-WHERE disaster'), [
      p(
        "الـ `UPDATE` بيغير قيم في الصفوف اللي بتعدي الـ `WHERE`. لو **نسيت الـ WHERE** هيعدّل كل صفوف الجدول، ومفيش \"Undo\" لو مكنتش جوه transaction. دي من أشهر كوارث الـ production: حد عايز يغير سعر منتج واحد فيغير سعر الـ catalog كله.",
        "`UPDATE` changes values in the rows that pass `WHERE`. If you **forget the WHERE** it updates every row, and there is no \"Undo\" unless you were in a transaction. This is a classic production disaster: someone means to change one product's price and reprices the whole catalog.",
      ),
      code('sql', `
        -- Raise grocery prices by 10%
        UPDATE products
        SET price = ROUND(price * 1.10, 2),
            updated_at = CURRENT_TIMESTAMP
        WHERE category = 'Grocery';
      `, {
        notes: [
          [3, 'الـ `price` على اليمين هو القيمة القديمة. كل الـ SET expressions بتشوف قيم الصف قبل التعديل (في PostgreSQL والـ standard).', 'The `price` on the right is the old value. In PostgreSQL and standard SQL all SET expressions see the pre-update row.'],
          [5, 'من غير السطر ده كل المنتجات (6) هتغلى 10%.', 'Without this line all 6 products would get 10% more expensive.'],
        ],
        output: 'Query OK, 3 rows affected\nRows matched: 3  Changed: 3  Warnings: 0',
      }),
      warn(
        "MySQL بيقيّم الـ SET من الشمال لليمين وبيستخدم القيمة **الجديدة** لو العمود اتعدل قبل كده في نفس الـ statement: `SET a = a + 1, b = a` في MySQL الـ b هياخد قيمة a الجديدة، وفي PostgreSQL هياخد القديمة. فرق صغير بيعمل bugs كبيرة لما تنقل بين الاتنين.",
        "MySQL evaluates SET left to right and uses the **new** value of a column updated earlier in the same statement: with `SET a = a + 1, b = a`, MySQL gives b the new a, while PostgreSQL gives it the old one. A small difference that causes big bugs when porting.",
      ),
      h('عادات تحميك', 'Habits that protect you'),
      ol(
        ["اكتب الـ `SELECT` بنفس الـ `WHERE` الأول وشوف عدد الصفوف، وبعدين حوّله لـ `UPDATE`.", "Write the `SELECT` with the same `WHERE` first, check the row count, then turn it into an `UPDATE`."],
        ["اشتغل جوه transaction: `BEGIN; UPDATE ...; SELECT ...;` واتأكد، وبعدين `COMMIT` أو `ROLLBACK`.", "Work inside a transaction: `BEGIN; UPDATE ...; SELECT ...;` verify, then `COMMIT` or `ROLLBACK`."],
        ["في MySQL فعّل `SET SQL_SAFE_UPDATES = 1;` (أو `mysql --safe-updates`). بيرفض أي UPDATE/DELETE من غير WHERE على key أو LIMIT بـ error 1175. MySQL Workbench مفعله افتراضياً.", "In MySQL enable `SET SQL_SAFE_UPDATES = 1;` (or `mysql --safe-updates`). It rejects UPDATE/DELETE without a key-based WHERE or a LIMIT with error 1175. MySQL Workbench enables it by default."],
        ["في PostgreSQL مفيش safe-updates built-in؛ ممكن تستخدم الـ extension `pg_safeupdate` أو تعتمد على صلاحيات محدودة للـ users اللي بيدخلوا production يدوي.", "PostgreSQL has no built-in safe-updates; use the `pg_safeupdate` extension or restrict the permissions of users who access production manually."],
      ),
      code('sql', `
        BEGIN;
        UPDATE products SET stock = 0 WHERE id = 3;
        -- check: exactly one row?
        SELECT id, name, stock FROM products WHERE id = 3;
        COMMIT;   -- or ROLLBACK; if anything looks wrong
      `, {
        notes: [[1, 'لحد الـ COMMIT محدش تاني شايف التغيير، وتقدر ترجع فيه. تفاصيل أكتر في [[db-basics-transactions-acid]].', 'Until COMMIT nobody else sees the change and you can undo it. More in [[db-basics-transactions-acid]].']],
      }),
      h('UPDATE مع JOIN', 'UPDATE with a JOIN'),
      p(
        "ساعات القيمة الجديدة جاية من جدول تاني. مثال: لما الطلب 105 يتأكد، عايزين ننقص الـ stock بالكميات اللي فيه. الـ syntax مختلف بين MySQL و PostgreSQL:",
        "Sometimes the new value comes from another table. Example: when order 105 is confirmed, decrease stock by its quantities. The syntax differs between MySQL and PostgreSQL:",
      ),
      code('sql', `
        -- MySQL: UPDATE ... JOIN ... SET
        UPDATE products p
        JOIN order_items oi ON oi.product_id = p.id
        SET p.stock = p.stock - oi.quantity
        WHERE oi.order_id = 105;

        -- PostgreSQL: UPDATE ... SET ... FROM ... WHERE
        UPDATE products p
        SET stock = p.stock - oi.quantity
        FROM order_items oi
        WHERE oi.product_id = p.id
          AND oi.order_id = 105;
      `, {
        notes: [
          ['2-5', 'في MySQL الـ JOIN بيتكتب قبل الـ SET.', 'In MySQL the JOIN goes before SET.'],
          ['8-12', 'في PostgreSQL الجدول التاني بييجي في `FROM` وشرط الربط في `WHERE`. خلي بالك: متكتبش `products` تاني في الـ FROM وإلا هتعمل cross join مع نفسه.', 'In PostgreSQL the other table goes in `FROM` and the join condition in `WHERE`. Do not repeat `products` in FROM or you get a self cross join.'],
        ],
        output: `
          -- Basmati Rice 5kg: 40 -> 38, Gift Card: 999 -> 998
          2 rows affected
        `,
      }),
      mistake(
        "لو المنتج متكرر في أكتر من صف من الـ join (مثلاً طلب فيه نفس المنتج في سطرين)، الصف بيتعدل **مرة واحدة بس** بقيمة من صف عشوائي، مش مجموعهم. الحل: اعمل aggregate الأول في subquery: `FROM (SELECT product_id, SUM(quantity) AS qty FROM order_items WHERE order_id = 105 GROUP BY product_id) oi`.",
        "If a product appears in several joined rows (e.g. the same product on two lines of an order), the target row is updated **only once** using an arbitrary matching row, not the sum. Fix: aggregate first in a subquery: `FROM (SELECT product_id, SUM(quantity) AS qty FROM order_items WHERE order_id = 105 GROUP BY product_id) oi`.",
      ),
    ]),
    sec('delete-truncate-drop', t('DELETE مقابل TRUNCATE مقابل DROP', 'DELETE vs TRUNCATE vs DROP'), [
      p(
        "التلاتة بيشيلوا داتا، بس بطرق مختلفة جداً. الـ `DELETE` بيمسح صفوف معينة صف صف وبيكتب كل صف في الـ log. الـ `TRUNCATE` بيفضي الجدول كله مرة واحدة (بيرمي الـ data pages). الـ `DROP` بيشيل الجدول نفسه بالـ schema والـ indexes والـ constraints.",
        "All three remove data, but very differently. `DELETE` removes specific rows one by one and logs each row. `TRUNCATE` empties the whole table at once (it discards the data pages). `DROP` removes the table itself, including schema, indexes and constraints.",
      ),
      table(
        ['', 'DELETE', 'TRUNCATE', 'DROP'],
        [t('الفئة', 'Category'), 'DML', 'DDL', 'DDL'],
        [t('ينفع WHERE؟', 'WHERE allowed?'), t('أيوه', 'Yes'), t('لأ، الكل', 'No, everything'), t('لأ، الجدول كله بيختفي', 'No, the table disappears')],
        [t('السرعة على جدول كبير', 'Speed on a big table'), t('بطيء (صف صف + log)', 'Slow (row by row + log)'), t('سريع جداً', 'Very fast'), t('سريع جداً', 'Very fast')],
        [t('Rollback', 'Rollback'), t('أيوه جوه transaction', 'Yes, inside a transaction'), t('PostgreSQL: أيوه. MySQL: لأ (implicit commit)', 'PostgreSQL: yes. MySQL: no (implicit commit)'), t('PostgreSQL: أيوه. MySQL: لأ', 'PostgreSQL: yes. MySQL: no')],
        [t('Triggers', 'Triggers'), t('بيشغل ON DELETE triggers', 'Fires ON DELETE triggers'), t('مبيشغلهاش', 'Does not fire them'), t('مبيشغلهاش', 'Does not fire them')],
        ['AUTO_INCREMENT / IDENTITY', t('مبيرجعش', 'Not reset'), t('MySQL بيرجعه. PostgreSQL محتاج `RESTART IDENTITY`', 'MySQL resets it; PostgreSQL needs `RESTART IDENTITY`'), t('بيختفي مع الجدول', 'Gone with the table')],
        [t('لو جدول تاني عامله FK', 'Referenced by a foreign key'), t('بيتحقق من كل صف (CASCADE/RESTRICT)', 'Checked per row (CASCADE/RESTRICT)'), t('MySQL بيرفض. PostgreSQL محتاج `CASCADE`', 'MySQL refuses; PostgreSQL needs `CASCADE`'), t('بيترفض إلا مع `CASCADE` في PostgreSQL', 'Refused unless `CASCADE` (PostgreSQL)')],
      ),
      code('sql', `
        DELETE FROM orders WHERE status = 'cancelled';         -- removes order 104

        TRUNCATE TABLE login_attempts;                         -- empty a log table instantly
        TRUNCATE TABLE order_items, orders RESTART IDENTITY;   -- PostgreSQL: several tables, reset ids

        DROP TABLE IF EXISTS tmp_import;                       -- the table is gone
      `, {
        notes: [
          [1, 'لو الـ FK من `order_items` لـ `orders` من غير CASCADE، الـ DELETE ده هيفشل لأن الطلب 104 ليه items. لازم تمسح الـ items الأول أو تستخدم `ON DELETE CASCADE`.', 'If the FK from `order_items` to `orders` has no CASCADE, this DELETE fails because order 104 has items. Delete the items first or use `ON DELETE CASCADE`.'],
          [4, 'صيغة PostgreSQL. في MySQL كل جدول في TRUNCATE لوحده، ولازم مفيش FK بيشاور عليه.', 'PostgreSQL syntax. In MySQL truncate one table at a time, and no FK may reference it.'],
        ],
      }),
      tip(
        "لو محتاج تمسح ملايين الصفوف بـ DELETE في production، امسح على دفعات (`DELETE ... WHERE id IN (SELECT id ... LIMIT 5000)` في loop) عشان متقفلش الجدول وقت طويل ومتعملش transaction ضخمة تملا الـ log أو تأخر الـ replicas.",
        "To delete millions of rows in production, delete in batches (`DELETE ... WHERE id IN (SELECT id ... LIMIT 5000)` in a loop) so you do not hold locks for long, bloat the log with one huge transaction, or lag the replicas.",
      ),
    ]),
    sec('upserts', t('الـ Upserts: ضيف أو حدّث في خطوة واحدة', 'Upserts: insert-or-update in one step'), [
      p(
        "سيناريو: العميل بيدوس \"أضف للسلة\" على منتج. لو المنتج مش في السلة نعمل insert، لو موجود نزود الكمية. الحل الساذج `SELECT` وبعدين `INSERT` أو `UPDATE` فيه **race condition**: لو العميل داس مرتين بسرعة (أو فاتح تابين)، الاتنين هيعملوا SELECT ويلاقوا مفيش، والاتنين هيعملوا INSERT، فيا duplicate يا unique violation. الـ upsert بيحل ده **atomically** جوه الداتابيز، بشرط يكون فيه **unique constraint** يحدد إيه هو \"نفس الصف\".",
        "Scenario: a customer taps \"Add to cart\". If the product is not in the cart, insert it; if it is, increase the quantity. The naive `SELECT` then `INSERT`/`UPDATE` has a **race condition**: if the customer taps twice quickly (or has two tabs), both requests SELECT, find nothing, and both INSERT, causing a duplicate or a unique violation. An upsert solves this **atomically** inside the database, provided a **unique constraint** defines what \"the same row\" means.",
      ),
      diagram(`
        sequenceDiagram
          participant T1 as Request 1
          participant T2 as Request 2
          participant DB as Database
          T1->>DB: SELECT cart item (1, 2)
          T2->>DB: SELECT cart item (1, 2)
          DB-->>T1: not found
          DB-->>T2: not found
          T1->>DB: INSERT (1, 2, qty 1)
          T2->>DB: INSERT (1, 2, qty 1)
          DB-->>T2: duplicate key error or duplicate row
      `, t('ليه SELECT ثم INSERT مش آمن مع الـ concurrency', 'Why SELECT-then-INSERT is unsafe under concurrency')),
      code('sql', `
        CREATE TABLE cart_items (
          customer_id INT NOT NULL,
          product_id  INT NOT NULL,
          quantity    INT NOT NULL,
          PRIMARY KEY (customer_id, product_id)
        );

        -- MySQL 8.0.19+
        INSERT INTO cart_items (customer_id, product_id, quantity)
        VALUES (1, 2, 1) AS new
        ON DUPLICATE KEY UPDATE quantity = cart_items.quantity + new.quantity;

        -- PostgreSQL 9.5+
        INSERT INTO cart_items (customer_id, product_id, quantity)
        VALUES (1, 2, 1)
        ON CONFLICT (customer_id, product_id)
        DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity;
      `, {
        notes: [
          [5, 'الـ composite primary key هو اللي بيعرّف \"نفس الصف\". من غيره الـ upsert مش هيلاقي conflict أبداً.', 'The composite primary key defines \"the same row\". Without it the upsert never detects a conflict.'],
          [10, '`AS new` بيدي اسم للصف اللي كنا عايزين نضيفه. الطريقة القديمة `VALUES(quantity)` deprecated من MySQL 8.0.20.', '`AS new` names the row we tried to insert. The old `VALUES(quantity)` form is deprecated since MySQL 8.0.20.'],
          [11, 'الـ ON DUPLICATE KEY بيتفعل مع **أي** unique index يحصل فيه conflict، مش index معين. لو الجدول فيه أكتر من unique key ده ممكن يعدّل صف مش متوقع.', 'ON DUPLICATE KEY fires on a conflict in **any** unique index, not a chosen one. With several unique keys it may update an unexpected row.'],
          [16, '`ON CONFLICT` لازم تحدد الـ conflict target (أعمدة عليها unique index). `EXCLUDED` هو الصف اللي اترفض.', '`ON CONFLICT` requires a conflict target (columns with a unique index). `EXCLUDED` is the rejected row.'],
        ],
        output: `
          -- run 1: 1 row affected   (inserted, quantity = 1)
          -- run 2: 2 rows affected  (MySQL reports 2 for an update via upsert; quantity = 2)
        `,
      }),
      table(
        ['', 'MySQL', 'PostgreSQL'],
        ['Syntax', '`ON DUPLICATE KEY UPDATE`', '`ON CONFLICT (...) DO UPDATE / DO NOTHING`'],
        [t('الصف المرفوض', 'The rejected row'), '`AS new` alias (8.0.19+)', '`EXCLUDED`'],
        [t('تجاهل التكرار', 'Ignore duplicates'), t('`INSERT IGNORE` (بيبلع errors تانية كمان، خطر)', '`INSERT IGNORE` (swallows other errors too, risky)'), '`ON CONFLICT DO NOTHING`'],
        [t('بديل standard', 'Standard alternative'), t('مفيش', 'None'), '`MERGE` (PostgreSQL 15+)'],
      ),
      p(
        "في Laravel: `CartItem::upsert($rows, uniqueBy: ['customer_id', 'product_id'], update: ['quantity'])` بيولّد الـ syntax المناسب لكل driver. خلي بالك إنه بيعمل **overwrite** للكمية مش increment؛ للزيادة استخدم `DB::raw` أو اكتب الـ query بنفسك. وفي MySQL الـ `uniqueBy` بيتجاهل لأن MySQL بيستخدم كل الـ unique indexes.",
        "In Laravel, `CartItem::upsert($rows, uniqueBy: ['customer_id', 'product_id'], update: ['quantity'])` generates the right syntax per driver. Note it **overwrites** the quantity rather than incrementing; for increments use `DB::raw` or write the query yourself. On MySQL `uniqueBy` is ignored because MySQL uses every unique index.",
      ),
    ]),
    sec('soft-deletes', t('الـ Soft deletes', 'Soft deletes'), [
      p(
        "بدل ما تمسح الصف فعلياً، بتحط تاريخ في عمود `deleted_at`. الصف لسه موجود (للـ audit، أو عشان العميل يقدر يرجّع حسابه، أو عشان الفواتير القديمة مبتتكسرش)، بس كل الـ queries العادية لازم تتجاهله. Laravel بيعمل ده بالـ trait `SoftDeletes`: بيحوّل `$customer->delete()` لـ `UPDATE ... SET deleted_at = NOW()`، وبيضيف global scope بيحط `WHERE deleted_at IS NULL` على كل query.",
        "Instead of removing the row, you set a timestamp in a `deleted_at` column. The row still exists (for audits, account recovery, or so old invoices do not break), but every normal query must ignore it. Laravel does this with the `SoftDeletes` trait: `$customer->delete()` becomes `UPDATE ... SET deleted_at = NOW()`, and a global scope adds `WHERE deleted_at IS NULL` to every query.",
      ),
      code('php', `
        // Migration: $table->softDeletes();  adds a nullable deleted_at column
        class Customer extends Model
        {
            use SoftDeletes;
        }

        $customer->delete();                     // UPDATE customers SET deleted_at = ? WHERE id = ?
        Customer::where('city', 'Cairo')->get(); // ... WHERE city = ? AND deleted_at IS NULL
        Customer::withTrashed()->find(3);        // no deleted_at filter
        Customer::onlyTrashed()->get();          // WHERE deleted_at IS NOT NULL
        $customer->restore();                    // SET deleted_at = NULL
        $customer->forceDelete();                // real DELETE FROM customers
      `, {
        notes: [
          [4, 'الـ trait ده هو اللي بيغير سلوك `delete()` ويضيف الـ global scope.', 'This trait changes `delete()` and adds the global scope.'],
          [8, 'الـ `deleted_at IS NULL` اتضاف لوحده. لكن لو كتبت `DB::table(\'customers\')` أو raw SQL، الفلتر **مش** هيتضاف.', 'The `deleted_at IS NULL` filter is added automatically, but `DB::table(\'customers\')` or raw SQL does **not** get it.'],
        ],
      }),
      warn(
        "مشاكل الـ soft delete اللي لازم تحسبها: (1) الـ unique email: عميل مسح حسابه وعايز يسجل تاني بنفس الإيميل فيلاقي unique violation. في PostgreSQL الحل partial unique index: `CREATE UNIQUE INDEX ON customers (email) WHERE deleted_at IS NULL`. MySQL معندوش partial indexes، فبتستخدم generated column أو unique على `(email, deleted_at)` بحذر. (2) الـ `ON DELETE CASCADE` مش بيشتغل لأنه مفيش DELETE حقيقي. (3) الجدول بيكبر للأبد، فمحتاج job تعمل purge. (4) قوانين حماية البيانات ممكن تطلب مسح حقيقي.",
        "Soft-delete costs to plan for: (1) unique emails: a customer who deleted their account cannot re-register with the same email. In PostgreSQL use a partial unique index: `CREATE UNIQUE INDEX ON customers (email) WHERE deleted_at IS NULL`. MySQL has no partial indexes, so use a generated column or a carefully designed unique key. (2) `ON DELETE CASCADE` never fires since there is no real DELETE. (3) The table grows forever, so you need a purge job. (4) Data-protection laws may require real erasure.",
      ),
    ]),
    sec('sql-injection', t('Parameterized queries والـ SQL injection', 'Parameterized queries and SQL injection'), [
      p(
        "الـ SQL injection بيحصل لما تلزق input من المستخدم جوه نص الـ SQL. ساعتها المستخدم يقدر يغير **شكل** الـ query نفسها مش القيمة بس. الحل الوحيد الصح هو **parameterized (prepared) statements**: الـ query بتتبعت للداتابيز بـ placeholders، والقيم بتتبعت لوحدها، فالداتابيز عمرها ما هتعامل القيمة كـ SQL. التفاصيل الأمنية الكاملة في موديول [[security]] و [[php]].",
        "SQL injection happens when user input is pasted into the SQL text, letting the user change the **shape** of the query, not just a value. The only correct fix is **parameterized (prepared) statements**: the query is sent with placeholders and values are sent separately, so the database never treats a value as SQL. Full security coverage is in the [[security]] and [[php]] modules.",
      ),
      code('php', `
        // VULNERABLE: string concatenation
        $email = $_GET['email'];  // attacker sends:  ' OR '1'='1
        $sql = "SELECT id, name FROM customers WHERE email = '" . $email . "'";
        // becomes: ... WHERE email = '' OR '1'='1'   -> returns every customer

        // SAFE: PDO prepared statement
        $stmt = $pdo->prepare('SELECT id, name FROM customers WHERE email = :email');
        $stmt->execute(['email' => $email]);
        $customer = $stmt->fetch();
      `, {
        notes: [
          [3, 'الـ quote اللي في الـ input قفلت الـ string وفتحت شرط جديد دايماً TRUE.', 'The quote in the input closes the string and opens an always-TRUE condition.'],
          [7, 'الـ `:email` placeholder. شكل الـ query ثابت ومتحدد قبل ما القيمة توصل.', '`:email` is a placeholder; the query shape is fixed before the value arrives.'],
          [8, 'القيمة بتتبعت منفصلة. حتى لو فيها quotes هتتعامل كنص عادي.', 'The value is sent separately; even with quotes it is treated as plain text.'],
        ],
      }),
      p(
        "الـ placeholders بتنفع للـ **قيم** بس، مش لأسماء الأعمدة أو الجداول أو اتجاه الترتيب. لو عايز المستخدم يختار عمود الترتيب، استخدم **allowlist**:",
        "Placeholders work for **values** only, not for column names, table names or sort direction. If the user chooses the sort column, use an **allowlist**:",
      ),
      code('php', `
        $allowed = ['name' => 'name', 'price' => 'price', 'newest' => 'created_at'];
        $column = $allowed[$request->query('sort')] ?? 'created_at';
        $direction = $request->query('dir') === 'asc' ? 'asc' : 'desc';

        $products = Product::orderBy($column, $direction)->paginate(20);
        // NEVER: Product::orderByRaw($request->query('sort'))
        // OK with bindings: Product::whereRaw('price > ?', [$minPrice])
      `, {
        notes: [
          ['1-2', 'المستخدم بيختار مفتاح، والكود هو اللي بيحدد اسم العمود الحقيقي. أي قيمة تانية بترجع للـ default.', 'The user picks a key; the code maps it to the real column. Anything else falls back to the default.'],
          [6, 'الـ `*Raw` methods في Eloquent بتحط النص زي ما هو، فلازم مع bindings بس.', 'Eloquent `*Raw` methods insert text verbatim, so use them only with bindings.'],
        ],
      }),
      best(
        "قاعدة واحدة: **ولا قيمة جاية من برة تتلزق في SQL أبداً**. استخدم bindings للقيم، allowlist للـ identifiers، وخلي الـ database user بتاع التطبيق بصلاحيات محدودة (مثلاً مايقدرش يعمل `DROP`) عشان لو حصل اختراق الضرر يبقى أقل.",
        "One rule: **no external value is ever concatenated into SQL**. Use bindings for values, an allowlist for identifiers, and give the application's database user limited privileges (e.g. no `DROP`) so a breach does less damage.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الطريقة الصح ترجع الـ id اللي اتولد في MySQL 8؟', 'What is the right way to get a generated id in MySQL 8?'),
      options: [
        t('`INSERT ... RETURNING id`', '`INSERT ... RETURNING id`'),
        t('`SELECT MAX(id) FROM orders`', '`SELECT MAX(id) FROM orders`'),
        t('`SELECT LAST_INSERT_ID()` على نفس الـ connection', '`SELECT LAST_INSERT_ID()` on the same connection'),
        t('`SELECT COUNT(*) FROM orders`', '`SELECT COUNT(*) FROM orders`'),
      ],
      answer: 2,
      explanation: t('MySQL معندهاش RETURNING. `MAX(id)` غلط مع الـ concurrency لأن request تاني ممكن يكون عمل insert في نفس اللحظة. `LAST_INSERT_ID()` per-connection فآمنة.', 'MySQL has no RETURNING. `MAX(id)` is wrong under concurrency because another request may insert at the same moment. `LAST_INSERT_ID()` is per-connection, so it is safe.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي واحدة صح عن الـ TRUNCATE في MySQL؟', 'Which is true about TRUNCATE in MySQL?'),
      options: [
        t('بيشغل الـ DELETE triggers', 'It fires DELETE triggers'),
        t('بيعمل implicit commit ومش بيترجع فيه بـ ROLLBACK', 'It causes an implicit commit and cannot be rolled back'),
        t('بيقبل WHERE', 'It accepts a WHERE clause'),
        t('مبيرجعش الـ AUTO_INCREMENT', 'It does not reset AUTO_INCREMENT'),
      ],
      answer: 1,
      explanation: t('TRUNCATE في MySQL أمر DDL، فبيعمل commit ضمني. في PostgreSQL بقى transactional وينفع ROLLBACK.', 'TRUNCATE is DDL in MySQL, so it implicitly commits. In PostgreSQL it is transactional and can be rolled back.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه الـ upsert أحسن من SELECT ثم INSERT في \"أضف للسلة\"؟', 'Why is an upsert better than SELECT-then-INSERT for \"add to cart\"?'),
      options: [
        t('عشان أقصر في الكتابة بس', 'Only because it is shorter to write'),
        t('عشان atomic وبيعتمد على unique constraint فمفيش race condition', 'Because it is atomic and relies on a unique constraint, so there is no race condition'),
        t('عشان مش محتاج index', 'Because it needs no index'),
        t('عشان بيعمل lock على الجدول كله', 'Because it locks the whole table'),
      ],
      answer: 1,
      explanation: t('بين الـ SELECT والـ INSERT فيه فجوة ممكن request تاني يدخل فيها. الـ upsert بيحسم الـ conflict جوه الداتابيز بالـ unique index.', 'There is a gap between SELECT and INSERT that another request can slip into. The upsert resolves the conflict inside the database using the unique index.'),
      difficulty: 'intermediate',
    },
    {
      q: t('تقدر تعمل bind لاسم عمود الترتيب بـ `ORDER BY :col` في PDO؟', 'Can you bind the sort column with `ORDER BY :col` in PDO?'),
      options: [
        t('أيوه عادي', 'Yes, normally'),
        t('لأ، الـ placeholders للقيم بس، فالترتيب هيبقى بقيمة ثابتة. استخدم allowlist', 'No, placeholders are for values only, so it sorts by a constant. Use an allowlist'),
        t('أيوه بس في PostgreSQL', 'Yes, but only in PostgreSQL'),
        t('أيوه لو عملت escape', 'Yes, if you escape it'),
      ],
      answer: 1,
      explanation: t('`ORDER BY \'price\'` بيرتب بنص ثابت فكل الصفوف متساوية. أسماء الأعمدة لازم تيجي من allowlist في الكود.', '`ORDER BY \'price\'` sorts by a constant string, so all rows tie. Column names must come from an allowlist in code.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('إنشاء طلب كامل بأمان', 'Create a full order safely'),
      difficulty: 'intermediate',
      requirements: [
        t('Omar (id 5) طلب 2 Ful Medames Can و 1 Electric Kettle', 'Omar (id 5) orders 2 Ful Medames Cans and 1 Electric Kettle'),
        t('اعمل الطلب، والـ items بسعر المنتج الحالي، وانقص الـ stock، كله في transaction واحدة (PostgreSQL)', 'Create the order, its items at current product prices, and decrement stock, all in one transaction (PostgreSQL)'),
        t('الـ stock عمره ما ينزل تحت الصفر', 'Stock must never go below zero'),
      ],
      hints: [
        t('استخدم `RETURNING id` واستخدم CTE أو متغير في الـ application', 'Use `RETURNING id`, then a CTE or an application variable'),
        t('`INSERT ... SELECT` من products بيجيب السعر الحالي', '`INSERT ... SELECT` from products picks up the current price'),
        t('شرط `stock >= quantity` في الـ UPDATE واتأكد من عدد الصفوف', 'Put `stock >= quantity` in the UPDATE and check the row count'),
      ],
      expected: t('طلب 107 بـ 2 items، Ful stock = 118، Kettle stock = 11', 'Order 107 with 2 items, Ful stock = 118, Kettle stock = 11'),
      solution: {
        lang: 'sql',
        code: `BEGIN;

INSERT INTO orders (customer_id, status, order_date)
VALUES (5, 'pending', CURRENT_DATE)
RETURNING id;                       -- 107 (the app keeps it)

INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT 107, p.id, x.qty, p.price
FROM (VALUES (1, 2), (4, 1)) AS x(product_id, qty)
JOIN products p ON p.id = x.product_id;

UPDATE products p
SET stock = p.stock - x.qty
FROM (VALUES (1, 2), (4, 1)) AS x(product_id, qty)
WHERE p.id = x.product_id
  AND p.stock >= x.qty;
-- app checks: rows affected must be 2, otherwise ROLLBACK (out of stock)

COMMIT;`,
      },
      explanation: t(
        'الـ transaction بتضمن إن يا كل حاجة تحصل يا ولا حاجة. السعر بيتنسخ من products وقت الطلب. شرط `stock >= qty` بيمنع السالب، ولو عدد الصفوف أقل من 2 يبقى منتج خلص فنعمل ROLLBACK. الـ UPDATE كمان بياخد row lock فطلبين في نفس الوقت مش هيبيعوا نفس آخر قطعة.',
        'The transaction guarantees all-or-nothing. The price is copied from products at order time. `stock >= qty` prevents negatives; if fewer than 2 rows are affected a product ran out, so we ROLLBACK. The UPDATE also takes row locks, so two concurrent orders cannot both sell the last unit.',
      ),
    },
    {
      title: t('Upsert لمزامنة أسعار المورد', 'Upsert for a supplier price feed'),
      difficulty: 'intermediate',
      requirements: [
        t('جدول `supplier_prices(sku PRIMARY KEY, price, updated_at)`', 'Table `supplier_prices(sku PRIMARY KEY, price, updated_at)`'),
        t('اكتب upsert لـ MySQL و PostgreSQL يضيف SKU جديد أو يحدث السعر', 'Write a MySQL and a PostgreSQL upsert that inserts a new SKU or updates its price'),
        t('في PostgreSQL متعملش update لو السعر مااتغيرش', 'In PostgreSQL skip the update if the price did not change'),
      ],
      hints: [t('`ON CONFLICT ... DO UPDATE ... WHERE`', '`ON CONFLICT ... DO UPDATE ... WHERE`')],
      solution: {
        lang: 'sql',
        code: `-- MySQL 8.0.19+
INSERT INTO supplier_prices (sku, price, updated_at)
VALUES ('RICE-5KG', 215.00, NOW()) AS new
ON DUPLICATE KEY UPDATE
  price = new.price,
  updated_at = new.updated_at;

-- PostgreSQL
INSERT INTO supplier_prices (sku, price, updated_at)
VALUES ('RICE-5KG', 215.00, now())
ON CONFLICT (sku) DO UPDATE
  SET price = EXCLUDED.price,
      updated_at = EXCLUDED.updated_at
  WHERE supplier_prices.price IS DISTINCT FROM EXCLUDED.price;`,
      },
      explanation: t(
        'الـ `WHERE` في `DO UPDATE` بيمنع كتابة مالهاش لازمة (أقل WAL، أقل bloat، والـ updated_at يفضل معبر عن آخر تغيير حقيقي). `IS DISTINCT FROM` بيتعامل مع الـ NULL صح.',
        'The `WHERE` on `DO UPDATE` avoids pointless writes (less WAL, less bloat, and updated_at reflects the last real change). `IS DISTINCT FROM` handles NULL correctly.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين DELETE و TRUNCATE و DROP؟', 'What is the difference between DELETE, TRUNCATE and DROP?'),
      a: t(
        'DELETE أمر DML بيمسح صفوف حسب WHERE صف صف، بيشغل triggers، بيتسجل بالكامل، وينفع rollback. TRUNCATE بيفضي الجدول كله بسرعة بدون WHERE وبدون row triggers، وبيرجع الـ auto-increment في MySQL؛ في MySQL بيعمل implicit commit، في PostgreSQL transactional. DROP بيشيل الجدول نفسه بالـ indexes والـ constraints. وكلهم بيتأثروا بالـ foreign keys بطرق مختلفة.',
        'DELETE is DML: it removes rows matching WHERE one by one, fires triggers, is fully logged and can be rolled back. TRUNCATE empties the whole table quickly with no WHERE and no row triggers, and resets auto-increment in MySQL; it implicitly commits in MySQL but is transactional in PostgreSQL. DROP removes the table itself with its indexes and constraints. Foreign keys affect each differently.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إزاي تمسح 50 مليون صف من غير ما تقع الـ production؟', 'How would you delete 50 million rows without hurting production?')],
      mistakes: [t('إنك تقول إن TRUNCATE مش ممكن يترجع فيه في أي داتابيز', 'Claiming TRUNCATE can never be rolled back in any database')],
    },
    {
      q: t('مطور عمل UPDATE من غير WHERE على production. تعمل إيه دلوقتي، وإزاي تمنعها تاني؟', 'A developer ran an UPDATE without WHERE on production. What now, and how do you prevent it?'),
      a: t(
        'لو لسه في transaction مفتوحة: ROLLBACK فوراً. لو اتعمل commit: نوقف الكتابة على الجدول المتأثر، ونرجع الداتا من الـ point-in-time recovery (backup + binlog/WAL) لحد اللحظة قبل الـ UPDATE، يا إما في قاعدة منفصلة وننسخ الأعمدة المتأثرة، يا إما restore كامل. المنع: SQL_SAFE_UPDATES في MySQL، صلاحيات read-only للناس في production، أي تعديل يدوي يكون script متراجع في PR وجوه BEGIN/verify/COMMIT، والـ backups تكون متجربة.',
        'If the transaction is still open: ROLLBACK immediately. If committed: stop writes to the affected table, then use point-in-time recovery (backup + binlog/WAL) up to just before the UPDATE, either into a separate instance to copy back the affected columns or as a full restore. Prevention: SQL_SAFE_UPDATES in MySQL, read-only production access for humans, manual changes as reviewed scripts wrapped in BEGIN/verify/COMMIT, and tested backups.',
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('إيه هو الـ point-in-time recovery؟', 'What is point-in-time recovery?')],
      mistakes: [t('إنك تعتمد على إن \"الـ ORM مش هيعمل كده\" من غير حماية على مستوى الداتابيز', 'Relying on \"the ORM will never do that\" without database-level protection')],
    },
    {
      q: t('اشرح الـ SQL injection وليه الـ prepared statements بتمنعه.', 'Explain SQL injection and why prepared statements prevent it.'),
      a: t(
        'الـ injection بيحصل لما input المستخدم يبقى جزء من نص الـ SQL فيقدر يغير منطقها، زي `\' OR \'1\'=\'1`. الـ prepared statement بيفصل الكود عن الداتا: الـ query بتتعمل parse بـ placeholders، والقيم بتتربط بعدين كـ data مستحيل تتنفذ. الـ escaping اليدوي هش (charset bugs، نسيان). الـ identifiers مينفعش تتربط، فبنستخدم allowlist.',
        'Injection happens when user input becomes part of the SQL text and changes its logic, e.g. `\' OR \'1\'=\'1`. A prepared statement separates code from data: the query is parsed with placeholders, and values are bound afterwards as data that can never execute. Manual escaping is fragile (charset bugs, forgetting). Identifiers cannot be bound, so use an allowlist.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('هل الـ ORM بيحميك 100%؟', 'Does an ORM protect you 100%?')],
      mistakes: [t('إنك تقول إن `addslashes` أو الـ escaping كفاية', 'Saying `addslashes` or escaping is enough')],
    },
  ],
  related: ['sql-select-basics', 'sql-ddl-constraints', 'db-basics-transactions-acid', 'sql-transactions-isolation', 'security', 'laravel'],
  realWorld: [
    t('سلة المشتريات في تطبيقات زي طلبات: upsert على `(user_id, product_id)`.', 'Shopping carts in delivery apps: an upsert on `(user_id, product_id)`.'),
    t('أنظمة الـ CRM والبنوك بتستخدم soft deletes للـ audit والاسترجاع.', 'CRMs and banking systems use soft deletes for auditing and recovery.'),
    t('Jobs ليلية بتعمل `INSERT … SELECT` عشان تأرشف أو تبني جداول تقارير.', 'Nightly jobs using `INSERT … SELECT` to archive data or build reporting tables.'),
  ],
};

const lessons: Lesson[] = [selectBasics, modifyingData];
export default lessons;
