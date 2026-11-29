import { t, p, h, ul, ol, code, diagram, table, tip, info, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ───────────────────────────────────────────── 4
  {
    id: 'db-basics-normalization',
    title: t('الـ Normalization والـ Denormalization', 'Normalization and Denormalization'),
    summary: t(
      'من 1NF لـ 3NF و BCNF خطوة بخطوة على جدول حقيقي، وإمتى تكسر القواعد عن قصد بالـ denormalization.',
      'From 1NF to 3NF and BCNF step by step on a real table, and when to deliberately break the rules with denormalization.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['db-basics-er-design'],
    objectives: [
      t('تفهم الـ anomalies (insert/update/delete) اللي الـ normalization بيمنعها', 'Understand the insert/update/delete anomalies normalization prevents'),
      t('تطبق 1NF و 2NF و 3NF على جدول وتعرف BCNF', 'Apply 1NF, 2NF and 3NF to a table and recognize BCNF'),
      t('تفهم الـ functional dependencies', 'Understand functional dependencies'),
      t('تقرر إمتى الـ denormalization مبرر وإزاي تحافظ على الـ consistency', 'Decide when denormalization is justified and how to keep data consistent'),
    ],
    sections: [
      sec('why', t('ليه Normalization؟ الـ Anomalies', 'Why normalize? Anomalies'), [
        p(
          "بص على الجدول ده — شيت Excel لمحل موبايلات اتحول لجدول واحد. شكله مريح، بس فيه مشاكل هتظهر أول ما الـ data تكبر.",
          "Look at this table — a phone shop's Excel sheet turned into one table. It looks convenient, but it hides problems that appear as soon as the data grows.",
        ),
        code('text', `
          orders_flat
          +----------+-------------+---------------+------------+-----------------------------+-------------------+
          | order_id | customer    | cust_phone    | cust_city  | products                    | order_date        |
          +----------+-------------+---------------+------------+-----------------------------+-------------------+
          | 1        | Mona Adel   | 01001234567   | Cairo      | iPhone 15 x1, Case x2       | 2026-03-01        |
          | 2        | Mona Adel   | 01001234567   | Cairo      | AirPods x1                  | 2026-03-04        |
          | 3        | Karim Samy  | 01112223334   | Alexandria | Galaxy S24 x1, Charger x1   | 2026-03-05        |
          +----------+-------------+---------------+------------+-----------------------------+-------------------+
        `, { title: t('جدول مش normalized', 'An unnormalized table') }),
        table(
          [t('Anomaly', 'Anomaly'), t('بتحصل إزاي هنا', 'How it happens here')],
          [t('Update anomaly', 'Update anomaly'), t('منى غيرت رقمها: لازم تعدل كل rows طلباتها. لو نسيت واحد، بقى عندك رقمين لنفس الشخص.', 'Mona changes her phone: you must update every one of her order rows. Miss one and she has two numbers.')],
          [t('Insert anomaly', 'Insert anomaly'), t('مش قادر تسجل عميل جديد قبل ما يطلب حاجة، لأن مفيش order_id.', 'You cannot register a new customer before they order, because there is no order_id.')],
          [t('Delete anomaly', 'Delete anomaly'), t('لو مسحت طلب كريم الوحيد، بيانات كريم نفسها ضاعت.', 'Delete Karim\'s only order and Karim\'s data is gone.')],
          [t('Query pain', 'Query pain'), t('\"كام Case اتباع؟\" محتاج parsing للـ string في `products`.', '\"How many cases were sold?\" requires parsing the `products` string.')],
        ),
        p(
          "الـ **normalization** هو إنك تقسم الـ data بحيث **كل معلومة تتخزن في مكان واحد بس**. الأداة الأساسية هي الـ **functional dependency**: `A → B` يعني لو عرفت A تقدر تعرف B بالظبط. مثلًا `cust_phone → customer, cust_city`.",
          "**Normalization** splits data so that **every fact is stored in exactly one place**. The core tool is the **functional dependency**: `A → B` means knowing A determines B exactly. For example `cust_phone → customer, cust_city`.",
        ),
      ]),
      sec('1nf', t('الـ First Normal Form (1NF)', 'First Normal Form (1NF)'), [
        p(
          "**1NF**: كل خلية فيها قيمة واحدة atomic، مفيش repeating groups ولا lists جوه عمود، وكل row ليه key. عمود `products` بيكسر 1NF لأن فيه list.",
          "**1NF**: every cell holds a single atomic value, no repeating groups or lists inside a column, and every row has a key. The `products` column violates 1NF because it contains a list.",
        ),
        code('text', `
          order_lines   (PK = order_id + product)
          +----------+------------+-------------+------------+-----------+-----+------------+
          | order_id | customer   | cust_phone  | cust_city  | product   | qty | unit_price |
          +----------+------------+-------------+------------+-----------+-----+------------+
          | 1        | Mona Adel  | 01001234567 | Cairo      | iPhone 15 | 1   | 52000.00   |
          | 1        | Mona Adel  | 01001234567 | Cairo      | Case      | 2   | 350.00     |
          | 2        | Mona Adel  | 01001234567 | Cairo      | AirPods   | 1   | 9000.00    |
          | 3        | Karim Samy | 01112223334 | Alexandria | Galaxy S24| 1   | 45000.00   |
          | 3        | Karim Samy | 01112223334 | Alexandria | Charger   | 1   | 800.00     |
          +----------+------------+-------------+------------+-----------+-----+------------+
        `, { title: t('بعد 1NF', 'After 1NF') }),
        p(
          "دلوقتي كل قيمة atomic، بس الـ duplication زاد! بيانات منى متكررة 3 مرات. عشان كده 1NF لوحده مش كفاية.",
          "Every value is now atomic, but duplication got worse! Mona's data repeats three times. That is why 1NF alone is not enough.",
        ),
      ]),
      sec('2nf', t('الـ Second Normal Form (2NF)', 'Second Normal Form (2NF)'), [
        p(
          "**2NF**: يكون 1NF + **مفيش partial dependency**: كل عمود مش key لازم يعتمد على **الـ key كله** مش جزء منه. الـ key هنا `(order_id, product)`. لكن `customer` و `order_date` بيعتمدوا على `order_id` بس، و `unit_price` (السعر الحالي) بيعتمد على `product` بس. الحل: نطلع كل مجموعة لجدولها.",
          "**2NF**: 1NF + **no partial dependency**: every non-key column must depend on the **whole** key, not part of it. The key here is `(order_id, product)`. But `customer` and `order_date` depend on `order_id` alone, and the current `unit_price` depends on `product` alone. Fix: move each group to its own table.",
        ),
        code('text', `
          orders (PK order_id)                         products (PK product_id)
          +----------+------------+-------------+    +------------+-----------+----------+
          | order_id | cust_phone | cust_city.. |    | product_id | name      | price    |
          +----------+------------+-------------+    +------------+-----------+----------+
          | 1        | 01001234567| Cairo       |    | 1          | iPhone 15 | 52000.00 |
          | 2        | 01001234567| Cairo       |    | 2          | Case      | 350.00   |
          | 3        | 01112223334| Alexandria  |    | ...        |           |          |
          +----------+------------+-------------+    +------------+-----------+----------+

          order_items (PK order_id + product_id)
          +----------+------------+-----+------------+
          | order_id | product_id | qty | unit_price |   <- price snapshot at order time
          +----------+------------+-----+------------+
        `, { title: t('بعد 2NF', 'After 2NF') }),
        info(
          "لو الـ PK عمود واحد (زي `id` surrogate)، الجدول تلقائيًا في 2NF لو هو في 1NF، لأن مفيش \"جزء من الـ key\". الـ 2NF بيفرق بس مع الـ composite keys.",
          "If the PK is a single column (like a surrogate `id`), a 1NF table is automatically in 2NF because there is no \"part of the key\". 2NF only matters with composite keys.",
        ),
      ]),
      sec('3nf-bcnf', t('الـ Third Normal Form (3NF) و BCNF', 'Third Normal Form (3NF) and BCNF'), [
        p(
          "**3NF**: يكون 2NF + **مفيش transitive dependency**: عمود مش key ما يعتمدش على عمود تاني مش key. في `orders` عندنا `order_id → cust_phone → customer, cust_city`. يعني بيانات العميل بتعتمد على الـ order بشكل غير مباشر. الحل: جدول `customers`، و `orders` يبقى فيه `customer_id` بس. القاعدة المشهورة: كل عمود بيعتمد على \"**the key, the whole key, and nothing but the key**\".",
          "**3NF**: 2NF + **no transitive dependency**: a non-key column must not depend on another non-key column. In `orders` we have `order_id → cust_phone → customer, cust_city`, so customer data depends on the order only indirectly. Fix: a `customers` table, with `orders` holding just `customer_id`. The classic rule: every column depends on \"**the key, the whole key, and nothing but the key**\".",
        ),
        diagram(
          t(
            `flowchart LR
              A["orders_flat - جدول واحد"] -->|"1NF: فك الـ lists"| B["order_lines"]
              B -->|"2NF: شيل partial deps"| C["orders + products + order_items"]
              C -->|"3NF: شيل transitive deps"| D["customers + orders + products + order_items"]`,
            `flowchart LR
              A["orders_flat - one table"] -->|"1NF: split lists"| B["order_lines"]
              B -->|"2NF: remove partial deps"| C["orders + products + order_items"]
              C -->|"3NF: remove transitive deps"| D["customers + orders + products + order_items"]`,
          ),
          t('خطوات الـ normalization', 'Normalization steps'),
        ),
        diagram(`
          erDiagram
            CUSTOMERS ||--o{ ORDERS : "places"
            ORDERS ||--|{ ORDER_ITEMS : "contains"
            PRODUCTS ||--o{ ORDER_ITEMS : "sold as"
            CUSTOMERS {
              bigint id PK
              varchar name
              varchar phone UK
              varchar city
            }
            ORDERS {
              bigint id PK
              bigint customer_id FK
              date order_date
            }
            PRODUCTS {
              bigint id PK
              varchar name
              decimal price
            }
            ORDER_ITEMS {
              bigint order_id PK,FK
              bigint product_id PK,FK
              int qty
              decimal unit_price
            }
        `, t('النتيجة النهائية في 3NF', 'The final 3NF result')),
        h('BCNF', 'BCNF'),
        p(
          "**BCNF** (Boyce-Codd) أشد شوية من 3NF: كل determinant لازم يكون candidate key. الفرق بيظهر بس في حالات نادرة فيها أكتر من candidate key متداخلين. مثال: `(student, course) → instructor` و `instructor → course` (كل مدرس بيدرس كورس واحد). الجدول في 3NF بس مش BCNF لأن `instructor` determinant ومش key. الحل: `instructors(instructor, course)` و `enrollments(student, instructor)`.",
          "**BCNF** (Boyce-Codd) is slightly stricter than 3NF: every determinant must be a candidate key. The difference only shows up in rare cases with overlapping candidate keys. Example: `(student, course) → instructor` and `instructor → course` (each instructor teaches one course). The table is in 3NF but not BCNF because `instructor` is a determinant that is not a key. Fix: `instructors(instructor, course)` and `enrollments(student, instructor)`.",
        ),
        table(
          [t('الشكل', 'Form'), t('القاعدة', 'Rule'), t('بيمنع', 'Prevents')],
          ['1NF', t('قيم atomic، مفيش repeating groups', 'Atomic values, no repeating groups'), t('lists جوه خلية', 'Lists inside a cell')],
          ['2NF', t('مفيش اعتماد على جزء من composite key', 'No dependency on part of a composite key'), t('تكرار بيانات الـ order مع كل item', 'Repeating order data on every item')],
          ['3NF', t('مفيش اعتماد بين أعمدة non-key', 'No dependency between non-key columns'), t('تكرار بيانات العميل مع كل order', 'Repeating customer data on every order')],
          ['BCNF', t('كل determinant هو candidate key', 'Every determinant is a candidate key'), t('anomalies نادرة مع overlapping keys', 'Rare anomalies with overlapping keys')],
        ),
      ]),
      sec('denormalization', t('الـ Denormalization: إمتى تكسر القواعد؟', 'Denormalization: when to break the rules'), [
        p(
          "الـ normalization بيحسن الكتابة والـ consistency، بس بيزود الـ joins وقت القراية. الـ **denormalization** هو إنك تكرر data **عن قصد** عشان تسرع قراية مهمة — بعد ما تقيس إن فيه مشكلة فعلًا. خلي بالك: إنت كده بتاخد على عاتقك مسؤولية إن النسخ تفضل متزامنة.",
          "Normalization improves writes and consistency, but adds joins at read time. **Denormalization** means duplicating data **on purpose** to speed up an important read — after measuring that there is a real problem. Note: you now own the responsibility of keeping the copies in sync.",
        ),
        table(
          [t('التقنية', 'Technique'), t('مثال', 'Example'), t('بتتزامن إزاي', 'How it stays in sync')],
          [t('Counter/aggregate مخزن', 'Stored counter/aggregate'), '`products.reviews_count`, `rating_avg`', t('نفس الـ transaction اللي بتضيف review، أو trigger', 'Same transaction that inserts the review, or a trigger')],
          [t('نسخ عمود', 'Copied column'), '`orders.customer_name`', t('Snapshot مش محتاج sync، أو event', 'A snapshot needing no sync, or an event')],
          [t('Materialized view / summary table', 'Materialized view / summary table'), '`daily_sales`', t('Refresh دوري (cron)', 'Periodic refresh (cron)')],
          [t('Document embedding (MongoDB)', 'Document embedding (MongoDB)'), t('الـ order فيه items جواه', 'An order embeds its items'), t('بيتكتب مرة واحدة', 'Written once')],
        ),
        code('sql', `
          BEGIN;
          INSERT INTO reviews (product_id, user_id, stars) VALUES (42, 7, 5);
          UPDATE products
             SET reviews_count = reviews_count + 1,
                 rating_sum    = rating_sum + 5
           WHERE id = 42;
          COMMIT;

          SELECT name, reviews_count, ROUND(rating_sum::numeric / NULLIF(reviews_count, 0), 2) AS rating
          FROM products WHERE id = 42;
        `, {
          title: t('Denormalized counter بأمان', 'A safely denormalized counter'),
          notes: [
            ['1-7', 'الاتنين في transaction واحدة: يا الاتنين يحصلوا يا ولا واحد — مفيش counter غلط.', 'Both in one transaction: either both happen or neither — no wrong counter.'],
            [5, 'بنخزن المجموع مش المتوسط عشان نقدر نحدثه incrementally بدقة.', 'We store the sum rather than the average so it can be updated incrementally and exactly.'],
            [9, 'الـ `NULLIF` بيمنع division by zero لمنتج من غير reviews.', '`NULLIF` prevents division by zero for products without reviews.'],
          ],
          output: `
              name    | reviews_count | rating
            ----------+---------------+--------
             AirPods  |           128 |   4.63
            (1 row)
          `,
        }),
        mistake(
          "إنك تعمل denormalization من أول يوم \"عشان الـ performance\" من غير قياس. هتدفع تمن الـ bugs بتاعة الـ inconsistency من غير ما تكسب حاجة، لأن join على PK بـ index سريع جدًا أصلًا.",
          "Denormalizing from day one \"for performance\" without measuring. You pay for inconsistency bugs while gaining nothing, because a join on an indexed PK is already very fast.",
        ),
        best(
          "Normalize لحد 3NF كـ default، وبعدين denormalize بس في الأماكن اللي القياس (EXPLAIN، slow query log) أثبت إنها bottleneck، ووثّق مين المسؤول عن الـ sync.",
          "Normalize to 3NF by default, then denormalize only where measurement (EXPLAIN, slow query log) proves a bottleneck, and document what keeps the copy in sync.",
        ),
        tip(
          "في MongoDB المنطق معكوس شوية: الـ embedding (denormalization) هو الـ default للـ data اللي بتتقري مع بعض. هتشوف ده في [[mongodb-data-modeling]].",
          "In MongoDB the logic is somewhat inverted: embedding (denormalization) is the default for data read together. You will see this in [[mongodb-data-modeling]].",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('جدول فيه عمود `phones = \'010..., 011...\'` بيكسر أنهي normal form؟', 'A column `phones = \'010..., 011...\'` violates which normal form?'),
        options: [t('1NF', '1NF'), t('2NF', '2NF'), t('3NF', '3NF'), t('BCNF', 'BCNF')],
        answer: 0,
        explanation: t('القيمة مش atomic؛ ده list جوه خلية.', 'The value is not atomic; it is a list inside a cell.'),
        difficulty: 'beginner',
      },
      {
        q: t('في `employees(id PK, dept_id, dept_name)` إيه المشكلة؟', 'What is wrong with `employees(id PK, dept_id, dept_name)`?'),
        options: [t('بيكسر 1NF', 'Violates 1NF'), t('partial dependency (2NF)', 'Partial dependency (2NF)'), t('transitive dependency (3NF)', 'Transitive dependency (3NF)'), t('مفيش مشكلة', 'Nothing')],
        answer: 2,
        explanation: t('`id → dept_id → dept_name`: dept_name بيعتمد على عمود non-key.', '`id → dept_id → dept_name`: dept_name depends on a non-key column.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الـ 2NF ملوش لازمة لو الـ PK عمود واحد؟', 'Why is 2NF automatic when the PK is a single column?'),
        options: [t('لأن مفيش جزء من الـ key يعتمد عليه عمود', 'There is no part of the key for a column to depend on'), t('لأن الـ index بيحل المشكلة', 'The index solves it'), t('لأن 3NF بيغطيه', '3NF covers it'), t('مش صحيح', 'It is not true')],
        answer: 0,
        explanation: t('الـ partial dependency محتاجة composite key.', 'A partial dependency requires a composite key.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي حالة denormalization مبررة أكتر؟', 'Which denormalization is most justified?'),
        options: [
          t('نسخ اسم العميل في كل جدول احتياطي', 'Copying the customer name into every table just in case'),
          t('`reviews_count` على المنتج بعد ما اتقاس إن COUNT في صفحة المنتج بطيء', '`reviews_count` on products after measuring COUNT is slow on the product page'),
          t('شيل كل الـ FKs', 'Dropping all FKs'),
          t('دمج كل الجداول في جدول واحد', 'Merging all tables into one'),
        ],
        answer: 1,
        explanation: t('denormalization مستهدفة لقراية hot ومقاسة، مع آلية sync واضحة.', 'A targeted denormalization for a measured hot read with a clear sync mechanism.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Normalize جدول كورسات', 'Normalize a course table'),
        difficulty: 'intermediate',
        requirements: [
          t('الجدول: `registrations(student_id, student_name, student_email, course_code, course_title, instructor_name, instructor_email, semester, grade)`. الـ PK: `(student_id, course_code, semester)`. كل كورس ليه مدرس واحد في كل semester.', 'Table: `registrations(student_id, student_name, student_email, course_code, course_title, instructor_name, instructor_email, semester, grade)`. PK: `(student_id, course_code, semester)`. Each course has one instructor per semester.'),
          t('اكتب الـ functional dependencies ثم الجداول في 3NF.', 'List the functional dependencies, then the tables in 3NF.'),
        ],
        hints: [t('student_id → name, email. course_code → title. (course_code, semester) → instructor.', 'student_id → name, email. course_code → title. (course_code, semester) → instructor.')],
        expected: t('5 جداول: students, courses, instructors, course_offerings, registrations.', 'Five tables: students, courses, instructors, course_offerings, registrations.'),
        solution: {
          lang: 'text',
          code: `FDs:
  student_id             -> student_name, student_email
  course_code            -> course_title
  instructor_email       -> instructor_name
  (course_code, semester)-> instructor_email
  (student_id, course_code, semester) -> grade

3NF:
  students(id PK, name, email UNIQUE)
  courses(code PK, title)
  instructors(id PK, name, email UNIQUE)
  course_offerings(id PK, course_code FK, semester, instructor_id FK, UNIQUE(course_code, semester))
  registrations(student_id FK, offering_id FK, grade, PK(student_id, offering_id))`,
        },
        explanation: t('student_name و course_title كانوا partial dependencies (2NF)، و instructor_name كان transitive عبر instructor_email (3NF). الـ course_offerings بيمثل \"الكورس في semester معين\".', 'student_name and course_title were partial dependencies (2NF), and instructor_name was transitive via instructor_email (3NF). course_offerings models \"a course in a given semester\".'),
      },
    ],
    interview: [
      {
        q: t('اشرح 1NF و 2NF و 3NF بمثال.', 'Explain 1NF, 2NF and 3NF with an example.'),
        a: t('1NF: قيم atomic (مفيش list منتجات في خلية). 2NF: مفيش عمود بيعتمد على جزء من composite key (بيانات الـ order ما تتكررش مع كل item). 3NF: مفيش عمود non-key بيعتمد على non-key تاني (بيانات العميل في جدول customers مش في orders). الخلاصة: the key, the whole key, nothing but the key.', '1NF: atomic values (no list of products in a cell). 2NF: no column depends on part of a composite key (order data not repeated per item). 3NF: no non-key column depends on another non-key column (customer data lives in customers, not orders). Summary: the key, the whole key, nothing but the key.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه الفرق بين 3NF و BCNF؟', 'What distinguishes BCNF from 3NF?')],
        mistakes: [t('حفظ التعريفات من غير ما تقدر تشاور على الـ anomaly اللي كل واحدة بتمنعها.', 'Reciting definitions without naming the anomaly each one prevents.')],
      },
      {
        q: t('الـ product page بتعمل AVG على 5 مليون review وبطيئة. تعمل إيه؟', 'The product page runs AVG over 5 million reviews and is slow. What do you do?'),
        a: t('أتأكد الأول بـ EXPLAIN إن فيه index على `reviews(product_id)`. لو لسه بطيء، أعمل denormalize: `rating_sum` و `rating_count` على products بيتحدثوا في نفس transaction الـ insert (أو async بـ queue لو الكتابة كتير)، وjob دوري يعمل reconciliation. ممكن كمان cache للـ product page.', 'First verify with EXPLAIN that `reviews(product_id)` is indexed. If still slow, denormalize: `rating_sum` and `rating_count` on products updated in the review-insert transaction (or asynchronously via a queue under heavy writes), plus a periodic reconciliation job. Caching the product page also helps.'),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إيه اللي يحصل لو review اتمسح أو اتعدل؟', 'What happens when a review is deleted or edited?')],
      },
    ],
    related: ['db-basics-er-design', 'db-basics-indexes', 'mongodb-data-modeling', 'db-design-relational-modeling'],
    realWorld: [
      t('أنظمة الـ ERP والمحاسبة بتبقى normalized جدًا لأن الدقة أهم من سرعة القراية.', 'ERP and accounting systems are heavily normalized because correctness beats read speed.'),
      t('الـ dashboards والتقارير بتقرا من summary tables أو data warehouse denormalized.', 'Dashboards and reports read from denormalized summary tables or a data warehouse.'),
      t('`withCount()` في Eloquent بيعمل subquery؛ لو الصفحة hot بنحوله لعمود counter.', 'Eloquent\'s `withCount()` issues a subquery; on hot pages we replace it with a counter column.'),
    ],
  },

  // ───────────────────────────────────────────── 5
  {
    id: 'db-basics-indexes',
    title: t('الـ Indexes: إزاي الـ Database بتلاقي الـ Row بسرعة', 'Indexes: How the Database Finds Rows Fast'),
    summary: t(
      'الـ B-tree من جوه، ليه الـ index بيحول O(n) لـ O(log n)، تمنه في الكتابة، وأساسيات الـ query optimization.',
      'B-trees from the inside, why an index turns O(n) into O(log n), its write cost, and query-optimization basics.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['db-basics-what-is-a-database'],
    objectives: [
      t('تفهم الـ B-tree intuition وليه الـ lookup بياخد كام page بس', 'Build B-tree intuition and see why a lookup touches only a few pages'),
      t('تفرق بين clustered و secondary و composite و covering indexes', 'Distinguish clustered, secondary, composite and covering indexes'),
      t('تعرف إمتى الـ index ما بيتستخدمش', 'Know when an index is not used'),
      t('تقرا EXPLAIN بشكل مبدئي', 'Read EXPLAIN at a basic level'),
    ],
    sections: [
      sec('what', t('الـ Index زي فهرس الكتاب', 'An index is like a book index'), [
        p(
          "لو عندك كتاب 1000 صفحة وعايز كلمة \"transaction\"، يا إما تقلب الـ 1000 صفحة (ده **full table scan**)، يا إما تروح للفهرس في الآخر: مترتب أبجديًا، فبتلاقي الكلمة في ثواني ومعاها أرقام الصفحات. الـ **index** في الـ database هو نفس الفكرة: data structure منفصلة مترتبة بعمود معين وبتشاور على مكان الـ row.",
          "With a 1000-page book and the word \"transaction\" to find, you either flip through all 1000 pages (a **full table scan**) or go to the alphabetical index at the back and find it in seconds along with page numbers. A database **index** is the same idea: a separate, sorted data structure on a column that points to where each row lives.",
        ),
        code('sql', `
          -- 5,000,000 rows, no index on phone
          SELECT id, name FROM customers WHERE phone = '01001234567';

          CREATE INDEX idx_customers_phone ON customers (phone);

          SELECT id, name FROM customers WHERE phone = '01001234567';
        `, {
          notes: [
            [2, 'من غير index: الـ database بتقرا كل الـ 5 مليون row.', 'Without an index the database reads all 5 million rows.'],
            [4, 'بيبني B-tree على `phone`؛ بياخد وقت ومساحة مرة واحدة.', 'Builds a B-tree on `phone`; costs time and space once.'],
          ],
          output: `
            -- before:  Seq Scan on customers   (actual time=0.03..612.40 rows=1)   Execution Time: 612.5 ms
            -- after:   Index Scan using idx_customers_phone (actual time=0.02..0.03 rows=1)   Execution Time: 0.05 ms
          `,
        }),
      ]),
      sec('btree', t('الـ B-tree من جوه', 'Inside a B-tree'), [
        p(
          "أغلب الـ indexes (في MySQL و PostgreSQL و MongoDB) **B+tree**: شجرة متوازنة، كل node فيها page كاملة (8–16KB) شايلة مئات الـ keys مترتبة. الـ root بيوجهك لـ child، والـ child لـ child، لحد الـ **leaf** اللي فيها الـ key ومعاه pointer للـ row (أو الـ row نفسه في الـ clustered index). والـ leaves مربوطة ببعض في linked list، عشان كده الـ range queries (`BETWEEN`, `>`, `ORDER BY`) سريعة.",
          "Most indexes (in MySQL, PostgreSQL and MongoDB) are **B+trees**: balanced trees where each node is a full page (8–16KB) holding hundreds of sorted keys. The root directs you to a child, then another child, down to a **leaf** containing the key and a pointer to the row (or the row itself in a clustered index). Leaves are linked in a list, which is why range queries (`BETWEEN`, `>`, `ORDER BY`) are fast.",
        ),
        diagram(`
          flowchart TD
            R["Root page: 1000 | 2000"] --> A["Internal: 200 | 400 | 600 | 800"]
            R --> B["Internal: 1200 | 1400 | 1600 | 1800"]
            R --> C["Internal: 2200 | 2400 | ..."]
            A --> L1["Leaf: 1..199 -> row pointers"]
            A --> L2["Leaf: 200..399 -> row pointers"]
            B --> L3["Leaf: 1200..1399 -> row pointers"]
            L1 -.->|"next leaf"| L2
            L2 -.->|"next leaf"| L3
        `, t('B+tree: الـ lookup بيمشي من الـ root لـ leaf، والـ leaves متوصلة للـ range scans', 'B+tree: lookups walk root to leaf; linked leaves enable range scans')),
        p(
          "الحسبة اللي تخليك تحب الـ B-tree: لو كل page فيها ~500 key، فـ 3 مستويات = 500³ = **125 مليون key**. يعني عشان تلاقي row واحد في 125 مليون بتقرا 3–4 pages بس، والـ root والمستوى التاني غالبًا في الـ RAM أصلًا. ده معنى O(log n) بـ base كبيرة جدًا.",
          "The math that makes you love B-trees: with ~500 keys per page, 3 levels = 500³ = **125 million keys**. Finding one row among 125 million reads only 3–4 pages, and the root and second level are usually already in RAM. That is O(log n) with a very large base.",
        ),
        table(
          [t('عدد الـ rows', 'Rows'), t('Full scan (pages تقريبًا)', 'Full scan (≈ pages)'), t('B-tree lookup (pages)', 'B-tree lookup (pages)')],
          ['10,000', '~100', '2'],
          ['1,000,000', '~10,000', '3'],
          ['100,000,000', '~1,000,000', '4'],
        ),
      ]),
      sec('types', t('أنواع الـ Indexes', 'Kinds of indexes'), [
        ul(
          ["**Clustered (primary) index**: في InnoDB الـ table نفسها B-tree مترتبة بالـ PK. ليها واحد بس. PostgreSQL بيخزن الـ rows في heap منفصل والـ PK index عادي.", "**Clustered (primary) index**: in InnoDB the table itself is a B-tree ordered by the PK. There is only one. PostgreSQL stores rows in a separate heap and the PK index is ordinary."],
          ["**Secondary index**: على أي عمود تاني؛ الـ leaf فيها الـ key + الـ PK (InnoDB) أو مكان الـ row (PostgreSQL ctid)، فبيحتاج خطوة زيادة يجيب الـ row.", "**Secondary index**: on any other column; the leaf holds the key + PK (InnoDB) or the row location (PostgreSQL ctid), so it needs an extra step to fetch the row."],
          ["**Unique index**: نفس الـ B-tree بس بيرفض التكرار — ده اللي وراه `UNIQUE` constraint.", "**Unique index**: the same B-tree but rejects duplicates — it is what backs a `UNIQUE` constraint."],
          ["**Composite index** `(a, b, c)`: مترتب بـ a ثم b ثم c، زي دليل التليفونات (اسم العيلة ثم الاسم الأول). بيشتغل لـ `a` و `a,b` و `a,b,c` بس — ده **leftmost prefix rule**.", "**Composite index** `(a, b, c)`: sorted by a, then b, then c, like a phone book (last name, then first name). It serves `a`, `a,b` and `a,b,c` only — the **leftmost prefix rule**."],
          ["**Covering index**: لو كل الأعمدة اللي الـ query محتاجاها موجودة في الـ index، الـ database مش محتاجة تروح للـ table خالص (index-only scan).", "**Covering index**: if every column the query needs is in the index, the database never visits the table (index-only scan)."],
        ),
        code('sql', `
          CREATE INDEX idx_orders_customer_date ON orders (customer_id, created_at);

          -- uses the index (leftmost prefix + range on 2nd column)
          SELECT id, total FROM orders
          WHERE customer_id = 7 AND created_at >= '2026-01-01'
          ORDER BY created_at DESC;

          -- cannot seek with this index (skips the first column)
          SELECT id FROM orders WHERE created_at >= '2026-01-01';
        `, {
          title: t('Leftmost prefix', 'Leftmost prefix'),
          notes: [
            ['4-6', 'الـ index بيروح لـ customer 7 مباشرة، والـ rows متاحة مترتبة بالتاريخ فالـ ORDER BY ببلاش.', 'The index jumps straight to customer 7, and rows come pre-sorted by date so ORDER BY is free.'],
            [9, 'الـ created_at مترتب جوه كل customer بس، مش globally — محتاج index تاني على `created_at`.', 'created_at is sorted only within each customer, not globally — this needs a separate index on `created_at`.'],
          ],
        }),
      ]),
      sec('cost-and-pitfalls', t('تمن الـ Index وإمتى ما بيشتغلش', 'The cost of indexes and when they are ignored'), [
        p(
          "الـ index مش ببلاش: كل `INSERT` و `UPDATE` للعمود و `DELETE` لازم يحدث كل index على الجدول. جدول عليه 10 indexes يعني كل insert = 11 كتابة. وكمان بياخد مساحة disk وبيتنافس على الـ RAM.",
          "Indexes are not free: every `INSERT`, `UPDATE` of the column and `DELETE` must update every index on the table. A table with 10 indexes means each insert = 11 writes. They also consume disk and compete for RAM.",
        ),
        table(
          [t('الـ Query', 'Query'), t('بيستخدم index على `email`؟', 'Uses an index on `email`?'), t('ليه', 'Why')],
          ["WHERE email = 'a@x.com'", t('أيوه', 'Yes'), t('equality', 'Equality')],
          ["WHERE email LIKE 'ahmed%'", t('أيوه', 'Yes'), t('prefix ثابت = range', 'Fixed prefix = range')],
          ["WHERE email LIKE '%@gmail.com'", t('لأ', 'No'), t('بداية مجهولة؛ الترتيب مش بيساعد', 'Unknown start; ordering does not help')],
          ["WHERE LOWER(email) = 'a@x.com'", t('لأ (إلا بـ expression index)', 'No (unless an expression index)'), t('الـ function بتغير القيمة', 'The function changes the value')],
          ["WHERE phone = 1001234567 (phone VARCHAR)", t('غالبًا لأ', 'Usually no'), t('implicit cast على العمود', 'Implicit cast on the column')],
          ["WHERE is_active = true", t('غالبًا لأ', 'Usually no'), t('selectivity ضعيفة؛ نص الجدول', 'Low selectivity; half the table')],
        ),
        p(
          "الأخيرة مهمة: الـ optimizer ممكن **يتجاهل** index موجود لو حسب إن الـ query هترجع نسبة كبيرة من الجدول (مثلًا > 10–20%)، لأن قراية الجدول sequential أرخص من آلاف الـ random lookups.",
          "The last one matters: the optimizer may **ignore** an existing index if it estimates the query returns a large fraction of the table (say > 10–20%), because a sequential table read is cheaper than thousands of random lookups.",
        ),
      ]),
      sec('optimization-basics', t('أساسيات الـ Query Optimization', 'Query optimization basics'), [
        p(
          "أول أداة دايمًا: `EXPLAIN`. بيوريك الـ plan اللي الـ optimizer اختاره. في PostgreSQL `EXPLAIN ANALYZE` بينفذ فعلًا ويوريك الوقت الحقيقي.",
          "The first tool is always `EXPLAIN`. It shows the plan the optimizer picked. In PostgreSQL `EXPLAIN ANALYZE` actually runs the query and shows real timings.",
        ),
        code('sql', `
          EXPLAIN ANALYZE
          SELECT id, total FROM orders
          WHERE customer_id = 7
          ORDER BY created_at DESC
          LIMIT 10;
        `, {
          title: t('PostgreSQL', 'PostgreSQL'),
          output: `
            Limit  (cost=0.43..12.10 rows=10 width=18) (actual time=0.031..0.058 rows=10 loops=1)
              ->  Index Scan Backward using idx_orders_customer_date on orders
                    (cost=0.43..410.22 rows=351 width=18) (actual time=0.030..0.055 rows=10 loops=1)
                    Index Cond: (customer_id = 7)
            Planning Time: 0.120 ms
            Execution Time: 0.081 ms
          `,
          notes: [
            [1, 'الـ `Limit` وقف بعد 10 rows — مش محتاج يقرا الـ 351.', '`Limit` stopped after 10 rows — no need to read all 351.'],
            [2, 'الـ `Index Scan Backward` بيقرا الـ index بالعكس عشان DESC، من غير Sort.', '`Index Scan Backward` reads the index in reverse for DESC, with no Sort.'],
          ],
        }),
        ol(
          ["هات بس الأعمدة اللي محتاجها بدل `SELECT *` — أقل I/O وممكن covering index.", "Select only the columns you need instead of `SELECT *` — less I/O and a chance of a covering index."],
          ["اعمل index للأعمدة اللي في `WHERE` و `JOIN ... ON` و `ORDER BY` في الـ queries المهمة.", "Index columns used in `WHERE`, `JOIN ... ON` and `ORDER BY` of important queries."],
          ["خلي الـ predicates **sargable**: ما تحطش function على العمود؛ `created_at >= '2026-01-01'` بدل `YEAR(created_at) = 2026`.", "Keep predicates **sargable**: no functions on the column; `created_at >= '2026-01-01'` instead of `YEAR(created_at) = 2026`."],
          ["استخدم `LIMIT` و pagination؛ ما تجيبش 100 ألف row للـ frontend.", "Use `LIMIT` and pagination; never send 100k rows to the frontend."],
          ["خلي بالك من الـ N+1 في الـ ORM: 1 query للـ orders + query لكل order تجيب العميل. الحل `with('customer')` في Eloquent.", "Watch for ORM N+1: one query for orders plus one per order to fetch its customer. The fix is `with('customer')` in Eloquent."],
        ),
        mistake(
          "تعمل index على كل عمود \"للاحتياط\". هتبطأ الكتابة وتملى الـ RAM، والـ optimizer مش هيستخدم أغلبهم. كل index لازم يكون ليه query معروفة بتحتاجه.",
          "Indexing every column \"just in case\". Writes slow down, RAM fills up, and the optimizer ignores most of them. Every index should serve a known query.",
        ),
        best(
          "ابدأ من الـ slow query log أو `pg_stat_statements`، خد أبطأ/أكتر query بتتكرر، اعمل EXPLAIN ANALYZE، ضيف index واحد، وقيس تاني. التفاصيل في [[sql-indexes-explain]] و [[db-design-indexing-strategies]].",
          "Start from the slow query log or `pg_stat_statements`, take the slowest/most frequent query, run EXPLAIN ANALYZE, add one index, and measure again. Details in [[sql-indexes-explain]] and [[db-design-indexing-strategies]].",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('Index على `(last_name, first_name)`. أنهي query مش هتقدر تعمل seek بيه؟', 'Index on `(last_name, first_name)`. Which query cannot seek with it?'),
        options: [t("WHERE last_name = 'Ali'", "WHERE last_name = 'Ali'"), t("WHERE last_name = 'Ali' AND first_name = 'Omar'", "WHERE last_name = 'Ali' AND first_name = 'Omar'"), t("WHERE first_name = 'Omar'", "WHERE first_name = 'Omar'"), t("WHERE last_name LIKE 'Al%'", "WHERE last_name LIKE 'Al%'")],
        answer: 2,
        explanation: t('الـ leftmost prefix rule: لازم تبدأ بـ last_name.', 'Leftmost prefix rule: you must start with last_name.'),
        difficulty: 'intermediate',
      },
      {
        q: t('B-tree بـ 500 key لكل page و 3 مستويات بيغطي تقريبًا كام key؟', 'A B-tree with 500 keys per page and 3 levels covers roughly how many keys?'),
        options: [t('1,500', '1,500'), t('250,000', '250,000'), t('125,000,000', '125,000,000'), t('500', '500')],
        answer: 2,
        explanation: t('500 × 500 × 500 = 125 مليون.', '500 × 500 × 500 = 125 million.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الـ optimizer ممكن يتجاهل index على `status` في `WHERE status = \'active\'`؟', 'Why might the optimizer ignore an index on `status` for `WHERE status = \'active\'`?'),
        options: [t('عشان الـ index بايظ', 'The index is corrupt'), t('عشان 90% من الـ rows active، فالـ seq scan أرخص', 'Because 90% of rows are active, so a sequential scan is cheaper'), t('عشان string', 'Because it is a string'), t('مش ممكن يتجاهله', 'It never ignores it')],
        answer: 1,
        explanation: t('selectivity ضعيفة = random I/O كتير أغلى من قراية متسلسلة.', 'Low selectivity = many random I/Os, costlier than a sequential read.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه عيب إضافة indexes كتير؟', 'What is the downside of many indexes?'),
        options: [t('القراية بتبطأ', 'Reads slow down'), t('كل كتابة بتحدث كل الـ indexes وبتاخد مساحة', 'Every write updates all indexes and they use space'), t('الـ PK بيتلغي', 'The PK is dropped'), t('مفيش عيوب', 'None')],
        answer: 1,
        explanation: t('كل كتابة بتبقى أبطأ (write amplification) وكمان بتاكل مساحة disk و RAM.', 'Write amplification plus disk and RAM.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('اختار الـ indexes', 'Choose the indexes'),
        difficulty: 'intermediate',
        requirements: [
          t('جدول `orders(id, customer_id, status, created_at, total)` فيه 20 مليون row. الـ queries: (1) آخر 20 طلب لعميل، (2) الطلبات الـ pending الأقدم من ساعة (5% من الجدول)، (3) مجموع المبيعات لكل يوم في آخر شهر.', 'Table `orders(id, customer_id, status, created_at, total)` with 20M rows. Queries: (1) a customer\'s latest 20 orders, (2) pending orders older than one hour (5% of the table), (3) total sales per day for the last month.'),
          t('اقترح أقل عدد indexes يغطيهم وبرر.', 'Propose the fewest indexes that serve them and justify.'),
        ],
        hints: [t('equality الأول ثم range/sort.', 'Equality first, then range/sort.')],
        expected: t('2–3 indexes مع تبرير.', '2–3 indexes with justification.'),
        solution: {
          lang: 'sql',
          code: `-- (1) equality on customer_id, then sort by created_at
CREATE INDEX idx_orders_customer_created ON orders (customer_id, created_at DESC);

-- (2) equality on status, then range on created_at
CREATE INDEX idx_orders_status_created ON orders (status, created_at);
-- PostgreSQL alternative: a small partial index
-- CREATE INDEX idx_orders_pending ON orders (created_at) WHERE status = 'pending';

-- (3) range on created_at; covering with total avoids table lookups
CREATE INDEX idx_orders_created_total ON orders (created_at) INCLUDE (total);  -- PostgreSQL 11+`,
        },
        explanation: t('كل index بيبدأ بالـ equality column ثم الـ range/sort. الـ partial index في (2) صغير جدًا لأن الـ pending قليلة. الـ INCLUDE في (3) بيخلي الـ aggregation index-only.', 'Each index starts with the equality column, then the range/sort column. The partial index in (2) is tiny because pending orders are few. INCLUDE in (3) makes the aggregation index-only.'),
      },
    ],
    interview: [
      {
        q: t('اشرح إزاي الـ B-tree index بيسرّع الـ query.', 'Explain how a B-tree index speeds up a query.'),
        a: t('الـ B+tree شجرة متوازنة، كل node page فيها مئات الـ keys مترتبة. الـ lookup بينزل من الـ root للـ leaf في log_b(n) خطوات (3–4 pages لملايين الـ rows) بدل scan لكل الجدول. الـ leaves متوصلة فالـ range و ORDER BY بيقروا sequential. التمن: كل write بيحدث الـ index.', 'A B+tree is a balanced tree whose nodes are pages holding hundreds of sorted keys. A lookup descends root to leaf in log_b(n) steps (3–4 pages for millions of rows) instead of scanning the table. Linked leaves make range and ORDER BY reads sequential. The cost: every write must update the index.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه الفرق بين clustered و non-clustered index؟', 'What is the difference between a clustered and a non-clustered index?'), t('إمتى Hash index أحسن؟', 'When is a hash index better?')],
        mistakes: [t('تقول إن الـ index بيخلي كل حاجة أسرع من غير ذكر تمن الكتابة.', 'Claiming indexes make everything faster without mentioning write cost.')],
      },
      {
        q: t('query كانت سريعة وفجأة بقت بطيئة من غير ما الكود يتغير. هتدور على إيه؟', 'A query was fast and suddenly became slow without code changes. What do you check?'),
        a: t('EXPLAIN ANALYZE وأقارن بالـ plan القديم: ممكن الـ statistics قديمة (ANALYZE)، الـ data كبرت فالـ optimizer غير الـ plan، index اتمسح أو بقى bloated، parameter بقيمة skewed، أو locks/contention مش مشكلة plan أصلًا (pg_stat_activity).', 'Run EXPLAIN ANALYZE and compare to the old plan: stale statistics (ANALYZE), data growth changed the plan, a dropped or bloated index, a skewed parameter value, or lock contention rather than a plan problem (pg_stat_activity).'),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('إزاي تعرف إن فيه lock wait؟', 'How do you detect lock waits?')],
      },
    ],
    related: ['sql-indexes-explain', 'mongodb-indexes', 'db-design-indexing-strategies', 'db-design-query-optimization'],
    realWorld: [
      t('صفحة \"طلباتي\" في أي تطبيق بتعتمد على composite index `(user_id, created_at)`.', 'Every \"My orders\" page relies on a composite index `(user_id, created_at)`.'),
      t('الـ login بالإيميل بيعتمد على unique index على `users.email`.', 'Email login relies on a unique index on `users.email`.'),
      t('Laravel migrations: `$table->index([\'customer_id\', \'created_at\']);`.', 'Laravel migrations: `$table->index([\'customer_id\', \'created_at\']);`.'),
    ],
  },

  // ───────────────────────────────────────────── 6
  {
    id: 'db-basics-transactions-acid',
    title: t('الـ Transactions و ACID', 'Transactions and ACID'),
    summary: t(
      'يعني إيه transaction، الحروف الأربعة في ACID وإزاي الـ database بتنفذ كل واحد، ومقدمة للـ isolation والـ consistency.',
      'What a transaction is, the four ACID properties and how databases implement each, plus an introduction to isolation and consistency.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['db-basics-what-is-a-database'],
    objectives: [
      t('تكتب transaction بـ BEGIN/COMMIT/ROLLBACK', 'Write a transaction with BEGIN/COMMIT/ROLLBACK'),
      t('تشرح Atomicity و Consistency و Isolation و Durability والآلية ورا كل واحد', 'Explain Atomicity, Consistency, Isolation and Durability and the mechanism behind each'),
      t('تفرق بين consistency في ACID و consistency في CAP', 'Distinguish ACID consistency from CAP consistency'),
      t('تستخدم transactions صح من Laravel و Node', 'Use transactions correctly from Laravel and Node'),
    ],
    sections: [
      sec('what', t('يعني إيه Transaction؟', 'What is a transaction?'), [
        p(
          "تخيل تحويل 500 جنيه من محفظة أحمد لمحفظة سارة. دي عمليتين: خصم من أحمد وإضافة لسارة. لو السيرفر وقع بعد الخصم وقبل الإضافة، الـ 500 جنيه اختفوا. الـ **transaction** بتجمع العمليتين في وحدة واحدة: **يا تحصل كلها، يا ما تحصلش خالص**.",
          "Imagine transferring 500 EGP from Ahmed's wallet to Sara's. That is two operations: debit Ahmed and credit Sara. If the server crashes after the debit but before the credit, 500 EGP vanish. A **transaction** groups both into one unit: **all of it happens, or none of it does**.",
        ),
        code('sql', `
          BEGIN;

          UPDATE wallets SET balance = balance - 500
          WHERE user_id = 1 AND balance >= 500;

          UPDATE wallets SET balance = balance + 500
          WHERE user_id = 2;

          INSERT INTO transfers (from_user, to_user, amount) VALUES (1, 2, 500);

          COMMIT;
        `, {
          notes: [
            [1, 'بداية الـ transaction؛ أي تعديل بعد كده مش نهائي ومش ظاهر للباقيين لحد الـ COMMIT.', 'Starts the transaction; changes are not final or visible to others until COMMIT.'],
            [4, 'الشرط `balance >= 500` بيمنع الرصيد السالب. لو رجع 0 rows affected، التطبيق يعمل ROLLBACK.', 'The `balance >= 500` condition prevents a negative balance. If 0 rows are affected, the app issues ROLLBACK.'],
            [11, 'الـ `COMMIT` بيخلي كل التعديلات دائمة وظاهرة مرة واحدة.', '`COMMIT` makes all changes durable and visible at once.'],
          ],
          output: `
            BEGIN
            UPDATE 1
            UPDATE 1
            INSERT 0 1
            COMMIT
          `,
        }),
      ]),
      sec('acid', t('الـ ACID حرف حرف', 'ACID letter by letter'), [
        table(
          [t('الخاصية', 'Property'), t('المعنى', 'Meaning'), t('الآلية جوه الـ DBMS', 'Mechanism inside the DBMS')],
          ['Atomicity', t('كله أو ولا حاجة', 'All or nothing'), t('Undo log / إصدارات قديمة للـ rows؛ الـ ROLLBACK أو الـ crash بيرجع كل حاجة', 'Undo log / old row versions; ROLLBACK or a crash reverts everything')],
          ['Consistency', t('الـ transaction بتنقل الـ database من حالة صحيحة لحالة صحيحة', 'A transaction moves the database from one valid state to another'), t('Constraints (PK, FK, CHECK, UNIQUE) + منطق التطبيق', 'Constraints (PK, FK, CHECK, UNIQUE) + application logic')],
          ['Isolation', t('الـ transactions المتزامنة ما تبوظش بعض', 'Concurrent transactions do not corrupt each other'), t('Locks و MVCC (snapshots)', 'Locks and MVCC (snapshots)')],
          ['Durability', t('بعد الـ COMMIT الـ data مش هتضيع حتى لو الكهربا قطعت', 'After COMMIT the data survives even a power loss'), t('WAL/redo log بيتعمله fsync قبل ما الـ COMMIT يرجع', 'WAL/redo log is fsynced before COMMIT returns')],
        ),
        h('Atomicity', 'Atomicity'),
        p(
          "لو أي statement فشل (constraint violation مثلًا) أو التطبيق عمل `ROLLBACK`، كل اللي اتعمل في الـ transaction بيتلغي. الـ InnoDB بيحتفظ بـ **undo log** للقيم القديمة؛ PostgreSQL بيكتب **version جديدة** للـ row وبيعلم إن الـ transaction اتعملها abort فالـ version دي تبقى مش مرئية.",
          "If any statement fails (a constraint violation, say) or the app issues `ROLLBACK`, everything done in the transaction is undone. InnoDB keeps an **undo log** of old values; PostgreSQL writes a **new row version** and marks the transaction aborted so that version is never visible.",
        ),
        h('Consistency', 'Consistency'),
        p(
          "الـ C هنا معناها إن قواعد الـ data (invariants) محترمة: مفيش رصيد سالب، كل order ليه customer موجود. الـ database بتضمن الجزء اللي إنت عرفته كـ constraints، والباقي (زي \"مجموع الأرصدة ثابت\") مسؤولية كودك. خلي بالك: ده **مختلف** عن الـ C في CAP theorem، اللي معناها إن كل الـ replicas بترجع نفس القيمة (linearizability) — هتشوفها في [[distributed]].",
          "The C means data invariants hold: no negative balance, every order has an existing customer. The database enforces whatever you declared as constraints; the rest (like \"total money is conserved\") is your code's job. Note: this is **different** from the C in the CAP theorem, which means all replicas return the same value (linearizability) — covered in [[distributed]].",
        ),
        h('Isolation', 'Isolation'),
        p(
          "لو 1000 عميل بيشتروا آخر 5 قطع من منتج في نفس الثانية، الـ isolation هو اللي بيحدد كل transaction تشوف إيه من تعديلات التانية. الـ isolation الكامل (serializable) يعني النتيجة كأن الـ transactions اتنفذت واحدة ورا التانية. ده غالي، فالـ databases بتدي **isolation levels** أضعف بأداء أعلى — وكل level بيسمح بـ anomalies معينة. التفاصيل الكاملة مع الأمثلة في [[sql-transactions-isolation]].",
          "If 1000 customers buy the last 5 units of a product in the same second, isolation determines what each transaction sees of the others' changes. Full isolation (serializable) means the result is as if transactions ran one after another. That is expensive, so databases offer weaker **isolation levels** with higher throughput — each permitting certain anomalies. Full details and examples in [[sql-transactions-isolation]].",
        ),
        diagram(`
          sequenceDiagram
            participant A as Transaction A
            participant DB as Database
            participant B as Transaction B
            A->>DB: BEGIN
            A->>DB: UPDATE products SET stock = stock - 1 WHERE id = 5
            Note over DB: row 5 locked by A
            B->>DB: BEGIN
            B->>DB: UPDATE products SET stock = stock - 1 WHERE id = 5
            Note over B: waits for A's lock
            A->>DB: COMMIT
            DB-->>B: lock granted, reads committed stock
            B->>DB: COMMIT
        `, t('الـ row lock بيخلي التعديلين يحصلوا ورا بعض بدل ما يدوسوا على بعض', 'A row lock serializes the two updates instead of letting them clobber each other')),
        h('Durability', 'Durability'),
        p(
          "لما الـ COMMIT يرجع OK، الـ database ضمنت إن الـ WAL record اتكتب على الـ disk (fsync). الـ data files نفسها ممكن تتحدث بعدين (checkpoint). لو السيرفر وقع، عند الـ restart بيعمل **redo** للـ WAL. عشان كده ما تقفلش `fsync` أو `innodb_flush_log_at_trx_commit=1` في production عشان شوية سرعة.",
          "When COMMIT returns OK, the database has ensured the WAL record is on disk (fsync). The data files may be updated later (checkpoint). After a crash, the restart **redoes** the WAL. That is why you never disable `fsync` or `innodb_flush_log_at_trx_commit=1` in production for a bit of speed.",
        ),
      ]),
      sec('mvcc-intuition', t('الـ MVCC بإيجاز', 'MVCC in brief'), [
        p(
          "الـ databases الحديثة (PostgreSQL، InnoDB، MongoDB WiredTiger) بتستخدم **MVCC** (Multi-Version Concurrency Control): بدل ما القراية تستنى الكتابة، كل row ليه أكتر من version، وكل transaction بتشوف **snapshot** متسق. النتيجة: **الـ readers ما بيعطلوش الـ writers والعكس**. الـ writers بس اللي بيعطلوا بعض لو بيعدلوا نفس الـ row.",
          "Modern databases (PostgreSQL, InnoDB, MongoDB WiredTiger) use **MVCC** (Multi-Version Concurrency Control): instead of reads waiting for writes, each row has several versions and each transaction sees a consistent **snapshot**. Result: **readers do not block writers and vice versa**. Only writers block each other when modifying the same row.",
        ),
        code('text', `
          Time  Session A (report)                    Session B (cashier)
          ----  ------------------------------------  ----------------------------------
          t1    BEGIN; (snapshot taken)
          t2                                          UPDATE wallets SET balance = 900 WHERE user_id=1;  -- was 1000
          t3    SELECT balance ... user_id=1 -> 1000
          t4                                          COMMIT;
          t5    SELECT balance ... user_id=1 -> 1000 (REPEATABLE READ) or 900 (READ COMMITTED)
          t6    COMMIT;
        `, {
          title: t('Snapshot reads', 'Snapshot reads'),
          notes: [
            [5, 'A ما استناش B ولا شاف تعديل مش committed (مفيش dirty read).', 'A did not wait for B and did not see uncommitted data (no dirty read).'],
            [7, 'النتيجة بتعتمد على الـ isolation level — ده بالظبط موضوع [[sql-transactions-isolation]].', 'The result depends on the isolation level — exactly the subject of the isolation lesson.'],
          ],
        }),
      ]),
      sec('app-code', t('Transactions من كود التطبيق', 'Transactions from application code'), [
        code('php', `
          use Illuminate\\Support\\Facades\\DB;

          DB::transaction(function () use ($from, $to, $amount) {
              $affected = DB::table('wallets')
                  ->where('user_id', $from)
                  ->where('balance', '>=', $amount)
                  ->decrement('balance', $amount);

              if ($affected === 0) {
                  throw new InsufficientBalance();
              }

              DB::table('wallets')->where('user_id', $to)->increment('balance', $amount);
              Transfer::create(['from_user' => $from, 'to_user' => $to, 'amount' => $amount]);
          }, attempts: 3);
        `, {
          title: t('Laravel', 'Laravel'),
          notes: [
            [3, 'الـ `DB::transaction` بيعمل BEGIN، ولو الـ closure رمى exception بيعمل ROLLBACK تلقائي، غير كده COMMIT.', '`DB::transaction` issues BEGIN, rolls back automatically if the closure throws, otherwise COMMITs.'],
            ['9-11', 'الـ exception هو اللي بيعمل الـ rollback — ما تعملش return false وتفتكر إنه رجع.', 'Throwing is what triggers rollback — returning false does not.'],
            [15, 'الـ `attempts: 3` بيعيد المحاولة لو حصل deadlock.', '`attempts: 3` retries the closure on deadlock.'],
          ],
        }),
        code('javascript', `
          const client = await pool.connect();
          try {
            await client.query('BEGIN');
            const r = await client.query(
              'UPDATE wallets SET balance = balance - $1 WHERE user_id = $2 AND balance >= $1',
              [amount, fromId],
            );
            if (r.rowCount === 0) throw new Error('INSUFFICIENT_BALANCE');
            await client.query('UPDATE wallets SET balance = balance + $1 WHERE user_id = $2', [amount, toId]);
            await client.query('COMMIT');
          } catch (err) {
            await client.query('ROLLBACK');
            throw err;
          } finally {
            client.release();
          }
        `, {
          title: t('Node.js (pg)', 'Node.js (pg)'),
          notes: [
            [1, 'لازم نفس الـ connection لكل الـ statements — `pool.query` كل مرة ممكن يروح connection مختلف ويكسر الـ transaction.', 'All statements must use the same connection — `pool.query` might pick a different connection each time and break the transaction.'],
            [16, 'الـ `release` في `finally` عشان الـ connection يرجع للـ pool حتى لو حصل error.', '`release` in `finally` returns the connection to the pool even on error.'],
          ],
        }),
        mistake(
          "إنك تعمل HTTP call لـ payment gateway جوه الـ transaction. الـ locks هتفضل ماسكة ثواني، والـ pool هيخلص، والتطبيق كله يقف. خلي الـ transactions قصيرة وفيها database operations بس.",
          "Making an HTTP call to a payment gateway inside a transaction. Locks stay held for seconds, the pool drains, and the whole app stalls. Keep transactions short and database-only.",
        ),
        mistake(
          "إنك تقرا الرصيد في التطبيق (`SELECT`) وتحسب وتكتب (`UPDATE balance = 500`). بين القراية والكتابة transaction تانية ممكن تعدل → **lost update**. استخدم update ذري (`balance = balance - 500`) أو `SELECT ... FOR UPDATE`.",
          "Reading the balance in the app (`SELECT`), computing, then writing (`UPDATE balance = 500`). Another transaction can change it in between → **lost update**. Use an atomic update (`balance = balance - 500`) or `SELECT ... FOR UPDATE`.",
        ),
        best(
          "خلي أي business operation بتعدل أكتر من row مرتبطين (order + items + stock) في transaction واحدة، وخلي الـ external side effects (إيميل، payment) بعد الـ COMMIT أو بـ outbox pattern ([[db-design-transactions-concurrency]]).",
          "Wrap any business operation that modifies several related rows (order + items + stock) in one transaction, and run external side effects (email, payment) after COMMIT or via the outbox pattern ([[db-design-transactions-concurrency]]).",
        ),
        version(
          "MongoDB بيدعم multi-document transactions من 4.0 (replica sets) و 4.2 (sharded clusters)، بس الـ single-document operations ذرية دايمًا. شوف [[mongodb-transactions-atomicity]].",
          "MongoDB supports multi-document transactions since 4.0 (replica sets) and 4.2 (sharded clusters), while single-document operations are always atomic. See [[mongodb-transactions-atomicity]].",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي آلية مسؤولة أساسًا عن الـ Durability؟', 'Which mechanism is primarily responsible for Durability?'),
        options: [t('الـ Indexes', 'Indexes'), t('الـ WAL مع fsync قبل الـ COMMIT', 'The WAL with fsync before COMMIT'), t('الـ Foreign keys', 'Foreign keys'), t('الـ Query cache', 'The query cache')],
        answer: 1,
        explanation: t('الـ COMMIT ما بيرجعش غير لما الـ log يبقى على الـ disk، وبعد الـ crash بيتعمل redo.', 'COMMIT returns only once the log is on disk; after a crash it is redone.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ C في ACID معناها إيه؟', 'What does the C in ACID mean?'),
        options: [
          t('كل الـ replicas بترجع نفس القيمة', 'All replicas return the same value'),
          t('الـ transaction بتحافظ على الـ invariants والـ constraints', 'The transaction preserves invariants and constraints'),
          t('الـ cache متزامن', 'The cache is in sync'),
          t('الـ queries بترجع بنفس الترتيب', 'Queries return in the same order'),
        ],
        answer: 1,
        explanation: t('ده مختلف عن consistency في CAP.', 'This differs from CAP consistency.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في MVCC، هل الـ SELECT العادي بيستنى UPDATE شغال على نفس الـ row؟', 'Under MVCC, does a plain SELECT wait for an in-progress UPDATE on the same row?'),
        options: [t('أيوه دايمًا', 'Yes, always'), t('لأ، بيقرا آخر version committed من الـ snapshot', 'No, it reads the last committed version from its snapshot'), t('بيرجع error', 'It errors'), t('بيقرا القيمة اللي لسه ما اتعملهاش commit', 'It reads the uncommitted value')],
        answer: 1,
        explanation: t('readers ما بيعطلوش writers والعكس.', 'Readers do not block writers and vice versa.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('تأكيد طلب مع خصم المخزون', 'Confirm an order and decrement stock'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب SQL transaction بتعمل: إنشاء order، إضافة items، خصم المخزون لكل منتج بشرط إن المخزون يكفي.', 'Write an SQL transaction that creates an order, inserts items, and decrements stock for each product only if enough stock exists.'),
          t('لو أي منتج مخزونه ما يكفيش، كل حاجة تتلغي.', 'If any product lacks stock, everything is rolled back.'),
        ],
        hints: [t('`UPDATE ... WHERE stock >= qty` وشوف عدد الـ rows affected.', 'Use `UPDATE ... WHERE stock >= qty` and check the affected row count.')],
        expected: t('Transaction واحدة؛ ROLLBACK لو أي update رجع 0 rows.', 'One transaction; ROLLBACK if any update affects 0 rows.'),
        solution: {
          lang: 'sql',
          code: `BEGIN;

INSERT INTO orders (id, customer_id, status, total) VALUES (501, 7, 'pending', 1050.00);

INSERT INTO order_items (order_id, product_id, qty, unit_price) VALUES
  (501, 10, 2, 350.00),
  (501, 11, 1, 350.00);

UPDATE products SET stock = stock - 2 WHERE id = 10 AND stock >= 2;  -- app checks: 1 row?
UPDATE products SET stock = stock - 1 WHERE id = 11 AND stock >= 1;  -- app checks: 1 row?

-- if any UPDATE affected 0 rows:
--   ROLLBACK;
-- else:
COMMIT;`,
        },
        explanation: t('الـ UPDATE الذري بالشرط بيمنع الـ overselling حتى مع concurrency، لأن الـ row lock بيخلي التعديلات ورا بعض والشرط بيتقيم على أحدث قيمة.', 'The conditional atomic UPDATE prevents overselling even under concurrency, because the row lock serializes updates and the condition is evaluated against the latest value.'),
      },
    ],
    interview: [
      {
        q: t('اشرح ACID.', 'Explain ACID.'),
        a: t('Atomicity: كله أو ولا حاجة (undo/rollback). Consistency: الـ constraints والـ invariants محترمة. Isolation: الـ transactions المتزامنة بتتصرف كأنها لوحدها بدرجة بيحددها الـ isolation level (locks/MVCC). Durability: بعد COMMIT الـ data باقية (WAL + fsync).', 'Atomicity: all or nothing (undo/rollback). Consistency: constraints and invariants hold. Isolation: concurrent transactions behave as if alone to the degree set by the isolation level (locks/MVCC). Durability: committed data survives (WAL + fsync).'),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('إزاي الـ database بتحقق الـ Durability فعليًا؟', 'How does the database actually achieve durability?'), t('إيه الفرق بين C في ACID و C في CAP؟', 'How does ACID C differ from CAP C?')],
        mistakes: [t('خلط Consistency في ACID بـ consistency بين الـ replicas.', 'Confusing ACID consistency with replica consistency.')],
      },
      {
        q: t('مستخدمين اتنين داسوا \"اشتري\" على آخر قطعة في نفس اللحظة والاتنين اتأكد طلبهم. إيه السبب وإزاي تصلحه؟', 'Two users clicked "buy" on the last unit at the same instant and both orders succeeded. Why, and how do you fix it?'),
        a: t('الكود غالبًا بيقرا الـ stock ثم بيكتب قيمة محسوبة (read-modify-write) فحصل lost update. الحل: `UPDATE products SET stock = stock - 1 WHERE id = ? AND stock >= 1` والتأكد من rows affected، أو `SELECT ... FOR UPDATE` جوه transaction، أو optimistic locking بـ version column.', 'The code likely read stock, then wrote a computed value (read-modify-write), causing a lost update. Fix: `UPDATE products SET stock = stock - 1 WHERE id = ? AND stock >= 1` and check rows affected, or `SELECT ... FOR UPDATE` inside a transaction, or optimistic locking with a version column.'),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('إيه عيب SELECT FOR UPDATE تحت ضغط عالي؟', 'What is the downside of SELECT FOR UPDATE under heavy load?')],
      },
    ],
    related: ['sql-transactions-isolation', 'sql-locks-deadlocks', 'mongodb-transactions-atomicity', 'db-design-transactions-concurrency'],
    realWorld: [
      t('أي تحويل فلوس أو checkout في e-commerce بيتعمل في transaction.', 'Every money transfer or e-commerce checkout runs in a transaction.'),
      t('الـ `DB::transaction` في Laravel و `prisma.$transaction` و `session.withTransaction` في MongoDB.', 'Laravel\'s `DB::transaction`, `prisma.$transaction` and MongoDB\'s `session.withTransaction`.'),
      t('البنوك بتستخدم ledger tables (append-only) جوه transactions عشان التدقيق.', 'Banks use append-only ledger tables inside transactions for auditing.'),
    ],
  },
];
export default lessons;
