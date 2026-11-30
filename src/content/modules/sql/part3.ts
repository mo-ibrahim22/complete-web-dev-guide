import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/* ------------------------------------------------------------------ */
/* Lesson 6: DDL, data types and constraints                           */
/* ------------------------------------------------------------------ */
const ddl: Lesson = {
  id: 'sql-ddl-constraints',
  title: t('الـ DDL وأنواع البيانات والـ Constraints', 'DDL, Data Types and Constraints'),
  summary: t(
    'إزاي تبني جداول صح من الأول: اختيار الـ data types، و PRIMARY KEY و FOREIGN KEY و UNIQUE و CHECK و NOT NULL و DEFAULT، و ALTER TABLE بأمان.',
    'Build tables correctly from day one: choosing data types, PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK, NOT NULL and DEFAULT, and safe ALTER TABLE.',
  ),
  difficulty: 'beginner',
  minutes: 20,
  prerequisites: ['sql-modifying-data', 'db-basics-keys-relationships'],
  objectives: [
    t('تختار الـ data type المناسب للفلوس والتواريخ والنصوص والـ IDs', 'Choose the right data type for money, dates, text and IDs'),
    t('تستخدم الـ constraints كخط دفاع أخير عن سلامة الداتا', 'Use constraints as the last line of defence for data integrity'),
    t('تختار الـ ON DELETE behavior المناسب للـ foreign key', 'Pick the right ON DELETE behaviour for a foreign key'),
    t('تعدّل جدول موجود بـ ALTER TABLE وتعرف المخاطر', 'Alter an existing table and understand the risks'),
  ],
  sections: [
    sec('create-table', t('CREATE TABLE من الصفر', 'CREATE TABLE from scratch'), [
      p(
        "الـ DDL (Data Definition Language) هو اللي بيحدد **شكل** الداتا. الـ schema الكويس بيمنع bugs قبل ما تحصل: لو العمود `NOT NULL` مستحيل تدخل صف من غيره، مهما كان في bug في الـ backend. فكّر في الـ constraints كأنها unit tests بتشتغل على كل write.",
        "DDL (Data Definition Language) defines the **shape** of data. A good schema prevents bugs before they happen: a `NOT NULL` column cannot receive a row without a value, no matter what bug lives in the backend. Think of constraints as unit tests that run on every write.",
      ),
      code('sql', `
        -- PostgreSQL
        CREATE TABLE products (
          id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          sku         VARCHAR(32)   NOT NULL UNIQUE,
          name        VARCHAR(200)  NOT NULL,
          category_id BIGINT        REFERENCES categories(id) ON DELETE SET NULL,
          price       NUMERIC(12,2) NOT NULL CHECK (price >= 0),
          stock       INTEGER       NOT NULL DEFAULT 0 CHECK (stock >= 0),
          is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
          attributes  JSONB         NOT NULL DEFAULT '{}',
          created_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
        );
      `, {
        notes: [
          [3, 'الـ identity هو الطريقة القياسية الحديثة (بدل `SERIAL`). `BIGINT` عشان متخلصش الأرقام عند 2.1 مليار.', 'Identity is the modern standard (instead of `SERIAL`). `BIGINT` so you never run out at 2.1 billion.'],
          [4, '`UNIQUE` بيعمل index أوتوماتيك وبيمنع تكرار الـ SKU حتى مع requests متزامنة.', '`UNIQUE` creates an index automatically and prevents duplicate SKUs even under concurrent requests.'],
          [6, 'لو القسم اتمسح، المنتج يفضل موجود بس من غير قسم.', 'If the category is deleted, the product survives without one.'],
          [7, '`NUMERIC(12,2)` للفلوس: دقة مضبوطة، مفيش أخطاء float.', '`NUMERIC(12,2)` for money: exact precision, no float errors.'],
          [11, '`TIMESTAMPTZ` بيخزن لحظة مطلقة في الزمن (UTC) وبيعرضها حسب الـ timezone بتاع الـ session.', '`TIMESTAMPTZ` stores an absolute instant (UTC) and displays it in the session time zone.'],
        ],
      }),
      code('sql', `
        -- MySQL 8 equivalent
        CREATE TABLE products (
          id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          sku         VARCHAR(32)   NOT NULL UNIQUE,
          name        VARCHAR(200)  NOT NULL,
          category_id BIGINT UNSIGNED NULL,
          price       DECIMAL(12,2) NOT NULL CHECK (price >= 0),
          stock       INT           NOT NULL DEFAULT 0 CHECK (stock >= 0),
          is_active   TINYINT(1)    NOT NULL DEFAULT 1,
          attributes  JSON          NOT NULL DEFAULT (JSON_OBJECT()),
          created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT fk_products_category FOREIGN KEY (category_id)
            REFERENCES categories(id) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
      `, {
        notes: [
          [9, 'MySQL مفيهوش BOOLEAN حقيقي؛ `BOOLEAN` مجرد اسم تاني لـ `TINYINT(1)`.', 'MySQL has no real BOOLEAN; `BOOLEAN` is an alias for `TINYINT(1)`.'],
          [10, 'الـ default لعمود JSON لازم يبقى expression بين قوسين (8.0.13+).', 'A JSON column default must be a parenthesised expression (8.0.13+).'],
          [14, '`utf8mb4` إجباري عشان العربي والـ emoji. `utf8` القديم في MySQL هو 3 bytes بس وبيكسر الـ emoji.', '`utf8mb4` is mandatory for Arabic and emoji. Legacy MySQL `utf8` is only 3 bytes and breaks emoji.'],
        ],
      }),
    ]),
    sec('data-types', t('اختيار الـ data type', 'Choosing data types'), [
      table(
        [t('الداتا', 'Data'), t('استخدم', 'Use'), t('ابعد عن', 'Avoid'), t('ليه', 'Why')],
        [t('فلوس', 'Money'), '`NUMERIC(12,2)` / `DECIMAL`', '`FLOAT`, `DOUBLE`', t('الـ float تقريبي: 0.1+0.2 ≠ 0.3', 'Floats are approximate: 0.1+0.2 ≠ 0.3')],
        [t('لحظة زمنية', 'Point in time'), '`TIMESTAMPTZ` (PG), `TIMESTAMP`/`DATETIME` in UTC (MySQL)', t('نص', 'Text'), t('المقارنة والـ timezones', 'Comparisons and time zones')],
        [t('تاريخ بس', 'Date only'), '`DATE`', '`TIMESTAMP`', t('عيد الميلاد مالوش timezone', 'A birthday has no time zone')],
        [t('IDs داخلية', 'Internal IDs'), '`BIGINT` identity', '`INT`', t('الـ INT بيخلص عند 2^31', 'INT runs out at 2^31')],
        [t('IDs ظاهرة للناس', 'Public IDs'), '`UUID` (v7 sortable)', t('IDs متسلسلة مكشوفة', 'Exposed sequential IDs'), t('منع تخمين الـ IDs', 'Prevents ID enumeration')],
        [t('نص قصير', 'Short text'), '`VARCHAR(n)` / `TEXT` (PG)', '`CHAR(n)`', t('الـ CHAR بيملى مسافات', 'CHAR pads with spaces')],
        [t('حالة محدودة', 'Bounded status'), t('`VARCHAR` + `CHECK` أو lookup table', '`VARCHAR` + `CHECK` or lookup table'), t('ENUM في MySQL', 'MySQL ENUM'), t('تعديل الـ ENUM بيحتاج ALTER', 'Changing an ENUM requires ALTER')],
        [t('خصائص متغيرة', 'Flexible attributes'), '`JSONB` (PG) / `JSON`', t('عمود لكل خاصية', 'A column per attribute'), t('مرونة مع إمكانية الـ index', 'Flexibility with indexing')],
      ),
      info(
        "في PostgreSQL `TEXT` و `VARCHAR(n)` نفس الأداء بالظبط؛ الـ `(n)` مجرد constraint. في MySQL الـ `TEXT` بيتخزن بره الصف وممكن يعمل temp tables على الـ disk، فـ `VARCHAR` أحسن للأعمدة اللي بتتفلتر.",
        "In PostgreSQL `TEXT` and `VARCHAR(n)` perform identically; `(n)` is just a constraint. In MySQL `TEXT` is stored off-row and can force on-disk temp tables, so prefer `VARCHAR` for filtered columns.",
      ),
    ]),
    sec('constraints', t('الـ Constraints بالتفصيل', 'Constraints in detail'), [
      p(
        "ليه نحط القواعد في الداتابيز لو الـ backend بيعمل validation؟ لأن الـ backend مش الوحيد اللي بيكتب (scripts، admin panels، services تانية)، ولأن الـ validation في الكود فيها **race conditions**. مثال: request A و request B بيتأكدوا في نفس اللحظة إن الإيميل مش موجود، الاتنين بيلاقوه مش موجود، والاتنين بيعملوا insert. الـ `UNIQUE` constraint بس هو اللي بيمنع ده.",
        "Why enforce rules in the database if the backend validates? Because the backend is not the only writer (scripts, admin panels, other services), and application-level checks have **race conditions**. Example: requests A and B check at the same moment that an email is free, both see it free, both insert. Only a `UNIQUE` constraint prevents that.",
      ),
      diagram(`
        sequenceDiagram
          participant A as Request A
          participant B as Request B
          participant DB as Database
          A->>DB: SELECT ... WHERE email = 'x' (none)
          B->>DB: SELECT ... WHERE email = 'x' (none)
          A->>DB: INSERT email 'x'
          B->>DB: INSERT email 'x'
          DB-->>B: ERROR 23505 unique_violation
      `, t('الـ check في الكود مش كفاية؛ الـ UNIQUE هو اللي بيحسم.', 'The application check is not enough; UNIQUE settles it.')),
      code('sql', `
        CREATE TABLE coupons (
          code        VARCHAR(20) PRIMARY KEY,
          percent_off SMALLINT    NOT NULL CHECK (percent_off BETWEEN 1 AND 90),
          valid_from  DATE        NOT NULL,
          valid_to    DATE        NOT NULL,
          max_uses    INTEGER,
          CONSTRAINT chk_coupon_dates CHECK (valid_to >= valid_from)
        );

        INSERT INTO coupons VALUES ('RAMADAN', 120, '2026-03-01', '2026-03-30', NULL);
      `, {
        notes: [
          [3, 'CHECK على عمود واحد.', 'A single-column CHECK.'],
          [7, 'CHECK على مستوى الجدول بيقارن عمودين. سمّي الـ constraints عشان رسايل الـ error تبقى مفهومة.', 'A table-level CHECK comparing two columns. Name constraints so error messages are meaningful.'],
        ],
        output: `ERROR:  new row for relation "coupons" violates check constraint "coupons_percent_off_check"`,
      }),
      h('الـ Foreign keys والـ ON DELETE', 'Foreign keys and ON DELETE'),
      table(
        [t('الخيار', 'Option'), t('لما الأب يتمسح', 'When the parent is deleted'), t('مثال مناسب', 'Good fit')],
        ['RESTRICT / NO ACTION', t('الـ DELETE بيفشل لو فيه أولاد (الـ default)', 'DELETE fails if children exist (default)'), t('عميل عنده طلبات: ممنوع تمسحه', 'Customer with orders: must not be deleted')],
        ['CASCADE', t('الأولاد بيتمسحوا معاه', 'Children are deleted too'), t('order → order_items', 'order → order_items')],
        ['SET NULL', t('الـ FK في الأولاد بيبقى NULL', 'Children FK becomes NULL'), t('category → products', 'category → products')],
        ['SET DEFAULT', t('بيرجع للـ default', 'Reset to default'), t('نادر', 'Rare')],
      ),
      warn(
        "الـ `CASCADE` سلاح ذو حدين: `DELETE FROM customers WHERE id = 1` ممكن يمسح طلبات وفواتير ومدفوعات في سلسلة من غير أي تحذير. في الأنظمة المالية استخدم RESTRICT + soft delete ([[sql-modifying-data]]).",
        "`CASCADE` cuts both ways: `DELETE FROM customers WHERE id = 1` can silently wipe orders, invoices and payments in a chain. In financial systems use RESTRICT + soft delete ([[sql-modifying-data]]).",
      ),
      code('sql', `
        DELETE FROM customers WHERE id = 1;
      `, {
        output: `
          ERROR:  update or delete on table "customers" violates foreign key constraint
                  "orders_customer_id_fkey" on table "orders"
          DETAIL: Key (id)=(1) is still referenced from table "orders".
        `,
      }),
      tip(
        "UNIQUE بيسمح بأكتر من NULL في PostgreSQL و MySQL (لأن NULL ≠ NULL). لو عايز NULL واحد بس، PostgreSQL 15+ عنده `UNIQUE NULLS NOT DISTINCT`.",
        "UNIQUE allows multiple NULLs in PostgreSQL and MySQL (since NULL ≠ NULL). For at most one NULL, PostgreSQL 15+ offers `UNIQUE NULLS NOT DISTINCT`.",
      ),
      version(
        "MySQL كان بيعمل parse للـ `CHECK` ويتجاهله تماماً لحد **8.0.16**. لو شغال على نسخة أقدم أو MariaDB قديمة، الـ CHECK مش بيحميك.",
        "MySQL parsed and silently ignored `CHECK` until **8.0.16**. On older versions (or old MariaDB) CHECK offers no protection.",
      ),
    ]),
    sec('alter-table', t('ALTER TABLE بأمان', 'Safe ALTER TABLE'), [
      p(
        "الـ schema بيتغير مع الوقت. المشكلة إن بعض الـ ALTERs بتقفل الجدول أو بتعيد كتابته بالكامل، وده على جدول 100 مليون صف معناه downtime. اعرف أنهي عمليات رخيصة وأنهي غالية:",
        "Schemas evolve. The problem is that some ALTERs lock or rewrite the whole table, which on a 100M-row table means downtime. Know which operations are cheap and which are expensive:",
      ),
      code('sql', `
        -- Cheap (metadata only) in PG 11+ / MySQL 8 INSTANT
        ALTER TABLE products ADD COLUMN barcode VARCHAR(20);
        ALTER TABLE products ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT FALSE;

        -- PostgreSQL: add a FK without a long lock, then validate separately
        ALTER TABLE orders ADD CONSTRAINT fk_orders_customer
          FOREIGN KEY (customer_id) REFERENCES customers(id) NOT VALID;
        ALTER TABLE orders VALIDATE CONSTRAINT fk_orders_customer;

        -- Expensive: changes the type, rewrites every row
        ALTER TABLE orders ALTER COLUMN id TYPE BIGINT;
      `, {
        notes: [
          [3, 'من PostgreSQL 11 إضافة عمود بـ default ثابت مش بتعيد كتابة الجدول.', 'Since PostgreSQL 11, adding a column with a constant default does not rewrite the table.'],
          ['6-8', '`NOT VALID` بيطبّق الـ FK على الصفوف الجديدة فوراً، والـ VALIDATE بيفحص القديمة بـ lock أخف.', '`NOT VALID` enforces the FK on new rows immediately, and VALIDATE checks existing rows under a lighter lock.'],
          [11, 'تغيير النوع بيعيد كتابة الجدول كله تحت `ACCESS EXCLUSIVE` lock.', 'Changing the type rewrites the entire table under an `ACCESS EXCLUSIVE` lock.'],
        ],
      }),
      best(
        "التغييرات دي لازم تتعمل عن طريق migrations في الـ version control، مش يدوي على الـ production. شوف [[sql-mysql-vs-postgresql]] للـ migrations و [[db-design-zero-downtime-migrations]] للتغييرات الكبيرة من غير downtime.",
        "Such changes must go through version-controlled migrations, never by hand in production. See [[sql-mysql-vs-postgresql]] for migrations and [[db-design-zero-downtime-migrations]] for large changes without downtime.",
      ),
      mistake(
        "إنك تخزن قايمة IDs في عمود نص `'3,7,12'`. ده بيكسر 1NF، مفيش FK يحميه، ومستحيل تعمله index أو join كويس. اعمل junction table.",
        "Storing a list of IDs in a text column like `'3,7,12'`. It breaks 1NF, no FK protects it, and it cannot be indexed or joined properly. Use a junction table.",
      ),
      mistake(
        "إنك تسيب كل الأعمدة nullable \"عشان المرونة\". كل عمود nullable معناه إن كل الكود لازم يتعامل مع NULL. خليه `NOT NULL` إلا لو الغياب له معنى حقيقي.",
        "Leaving every column nullable \"for flexibility\". Each nullable column forces all code to handle NULL. Make it `NOT NULL` unless absence has a real meaning.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي نوع مناسب لتخزين سعر منتج؟', 'Which type suits a product price?'),
      options: [t('FLOAT', 'FLOAT'), t('DOUBLE', 'DOUBLE'), t('NUMERIC(12,2)', 'NUMERIC(12,2)'), t('VARCHAR', 'VARCHAR')],
      answer: 2,
      explanation: t('النوع العشري المضبوط بيمنع أخطاء التقريب.', 'The exact decimal type avoids rounding errors.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه الـ UNIQUE constraint ضروري حتى لو الكود بيتأكد إن الإيميل مش موجود؟', 'Why is a UNIQUE constraint needed even if the code checks the email is free?'),
      options: [t('أسرع', 'Faster'), t('عشان race condition بين طلبين متزامنين', 'Because of a race between concurrent requests'), t('عشان الـ ORM', 'Because of the ORM'), t('مش ضروري', 'It is not needed')],
      answer: 1,
      explanation: t('الاتنين ممكن يعدّوا الـ check قبل ما أي واحد يعمل insert.', 'Both can pass the check before either inserts.'),
      difficulty: 'intermediate',
    },
    {
      q: t('order_items المفروض يحصله إيه لو الـ order اتمسح؟', 'What should happen to order_items when its order is deleted?'),
      options: [t('SET NULL', 'SET NULL'), t('CASCADE', 'CASCADE'), t('مفيش FK', 'No FK'), t('SET DEFAULT', 'SET DEFAULT')],
      answer: 1,
      explanation: t('السطور ملهاش معنى من غير الطلب، فبتتمسح معاه.', 'Lines are meaningless without their order, so they go with it.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صمّم جدول الحجوزات', 'Design a bookings table'),
      difficulty: 'intermediate',
      requirements: [
        t('عيادة: كل حجز ليه patient_id و doctor_id و starts_at و ends_at و status (booked/cancelled/done) و fee.', 'A clinic: each booking has patient_id, doctor_id, starts_at, ends_at, status (booked/cancelled/done) and fee.'),
        t('امنع: fee سالب، ends_at قبل starts_at، status غلط، مسح دكتور عنده حجوزات.', 'Prevent: negative fee, ends_at before starts_at, invalid status, deleting a doctor with bookings.'),
        t('Bonus (PostgreSQL): امنع حجزين متداخلين لنفس الدكتور.', 'Bonus (PostgreSQL): prevent overlapping bookings for the same doctor.'),
      ],
      hints: [t('للـ bonus: `EXCLUDE USING gist` مع `tstzrange` و extension اسمها btree_gist.', 'For the bonus: `EXCLUDE USING gist` with `tstzrange` and the btree_gist extension.')],
      solution: {
        lang: 'sql',
        code: `CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE bookings (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  patient_id BIGINT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  doctor_id  BIGINT NOT NULL REFERENCES doctors(id)  ON DELETE RESTRICT,
  starts_at  TIMESTAMPTZ NOT NULL,
  ends_at    TIMESTAMPTZ NOT NULL,
  status     VARCHAR(10) NOT NULL DEFAULT 'booked'
             CHECK (status IN ('booked', 'cancelled', 'done')),
  fee        NUMERIC(10,2) NOT NULL CHECK (fee >= 0),
  CONSTRAINT chk_booking_time CHECK (ends_at > starts_at),
  CONSTRAINT no_overlap EXCLUDE USING gist (
    doctor_id WITH =,
    tstzrange(starts_at, ends_at) WITH &&
  ) WHERE (status <> 'cancelled')
);
CREATE INDEX idx_bookings_patient ON bookings (patient_id);`,
      },
      explanation: t(
        'كل قاعدة بيزنس اتحولت لـ constraint. الـ exclusion constraint بيمنع التداخل حتى مع طلبات متزامنة، وده مستحيل تضمنه من الكود لوحده. الحجوزات الملغية مستثناة عشان متمنعش حد يحجز مكانها. الـ index على patient_id عشان PostgreSQL مش بيعمل index للـ FK لوحده.',
        'Every business rule became a constraint. The exclusion constraint prevents overlaps even under concurrency, which application code alone cannot guarantee. Cancelled bookings are excluded so they do not block the slot. The patient_id index exists because PostgreSQL does not index FKs automatically.',
      ),
    },
  ],
  interview: [
    {
      q: t('Validation في الكود ولا constraints في الداتابيز؟', 'Validation in code or constraints in the database?'),
      a: t(
        'الاتنين. الكود بيدي رسايل error لطيفة للمستخدم وبيرفض بدري. الداتابيز هي مصدر الحقيقة: بتحمي من الـ race conditions ومن أي writer تاني (scripts، services). الـ constraints رخيصة جداً مقارنة بتنضيف داتا بايظة بعدين.',
        'Both. Code gives friendly error messages and rejects early. The database is the source of truth: it protects against races and any other writer (scripts, services). Constraints are very cheap compared with cleaning corrupted data later.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('محتاج تضيف عمود NOT NULL لجدول فيه 200 مليون صف على production. هتعمل إيه؟', 'You must add a NOT NULL column to a 200M-row production table. How?'),
      a: t(
        'في PostgreSQL 11+ لو فيه default ثابت العملية metadata بس. لو القيمة محسوبة: أضيف العمود nullable، أعمل backfill على batches صغيرة، أضيف `CHECK (col IS NOT NULL) NOT VALID` وبعدين VALIDATE، وفي الآخر `SET NOT NULL` (اللي في PG 12+ بيستخدم الـ CHECK المتأكد منه من غير scan). في MySQL أستخدم ALGORITHM=INSTANT لو متاح أو أدوات زي gh-ost.',
        'In PostgreSQL 11+ a constant default is metadata-only. For a computed value: add the column nullable, backfill in small batches, add `CHECK (col IS NOT NULL) NOT VALID` then VALIDATE, finally `SET NOT NULL` (which PG 12+ can do without a scan using the validated check). In MySQL use ALGORITHM=INSTANT where possible or tools such as gh-ost.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['sql-modifying-data', 'sql-indexes-explain', 'db-basics-keys-relationships', 'db-design-relational-modeling'],
  realWorld: [
    t('أنظمة الحجز (عيادات، فنادق، ملاعب) بتمنع الـ double booking بـ constraints.', 'Booking systems (clinics, hotels, pitches) prevent double booking with constraints.'),
    t('الـ migrations في Laravel و Prisma و TypeORM في الآخر بتطلع DDL زي ده بالظبط.', 'Laravel, Prisma and TypeORM migrations ultimately emit exactly this DDL.'),
  ],
};

/* ------------------------------------------------------------------ */
/* Lesson 7: Indexes in practice and EXPLAIN                           */
/* ------------------------------------------------------------------ */
const indexes: Lesson = {
  id: 'sql-indexes-explain',
  title: t('الـ Indexes عملياً وقراية EXPLAIN', 'Indexes in Practice and Reading EXPLAIN'),
  summary: t(
    'Composite و covering و partial و expression indexes، قراية EXPLAIN و EXPLAIN ANALYZE في PostgreSQL و MySQL، الـ sargability، والـ keyset pagination.',
    'Composite, covering, partial and expression indexes, reading EXPLAIN and EXPLAIN ANALYZE in PostgreSQL and MySQL, sargability, and keyset pagination.',
  ),
  difficulty: 'intermediate',
  minutes: 25,
  prerequisites: ['db-basics-indexes', 'sql-joins'],
  objectives: [
    t('تصمم composite index بترتيب أعمدة صح', 'Design a composite index with the right column order'),
    t('تقرا EXPLAIN ANALYZE وتعرف الـ Seq Scan و Index Scan و Index Only Scan', 'Read EXPLAIN ANALYZE and recognise Seq Scan, Index Scan and Index Only Scan'),
    t('تكتب شروط sargable تقدر تستخدم الـ index', 'Write sargable predicates that can use an index'),
    t('تبدّل الـ OFFSET pagination بـ keyset pagination', 'Replace OFFSET pagination with keyset pagination'),
  ],
  sections: [
    sec('recap', t('من النظرية للتطبيق', 'From theory to practice'), [
      p(
        "في [[db-basics-indexes]] فهمنا إن الـ index هو B-tree مترتب بيخلي البحث O(log n) بدل O(n). هنا هنشتغل على جدول `orders` واقعي فيه **2 مليون صف**، وهنشوف بعينينا الداتابيز بتعمل إيه عن طريق `EXPLAIN`. القاعدة الذهبية: **متخمنش، قيس**.",
        "In [[db-basics-indexes]] we learned an index is a sorted B-tree that makes lookups O(log n) instead of O(n). Here we work on a realistic `orders` table with **2 million rows** and watch what the database does using `EXPLAIN`. Golden rule: **do not guess, measure**.",
      ),
      code('sql', `
        EXPLAIN ANALYZE
        SELECT id, total FROM orders WHERE customer_id = 4821;
      `, {
        notes: [[1, '`EXPLAIN` لوحده بيوري الـ plan المتوقع. `ANALYZE` بينفذ الـ query فعلاً ويوري الأرقام الحقيقية. خلي بالك: مع UPDATE/DELETE هيعدّل الداتا فعلاً، فحطه جوه BEGIN … ROLLBACK.', 'Plain `EXPLAIN` shows the estimated plan. `ANALYZE` actually runs the query and reports real numbers. Careful: with UPDATE/DELETE it really modifies data, so wrap it in BEGIN … ROLLBACK.']],
        output: `
          Seq Scan on orders  (cost=0.00..41234.00 rows=21 width=14) (actual time=0.031..187.402 rows=19 loops=1)
            Filter: (customer_id = 4821)
            Rows Removed by Filter: 1999981
          Planning Time: 0.080 ms
          Execution Time: 187.431 ms
        `,
      }),
      ul(
        ["`cost=0.00..41234.00`: تكلفة تقديرية بوحدات اعتبارية (startup..total). مفيدة للمقارنة بين plans بس.", "`cost=0.00..41234.00`: estimated cost in arbitrary units (startup..total). Only useful for comparing plans."],
        ["`rows=21` مقابل `actual rows=19`: التقدير قريب، يبقى الـ statistics كويسة. لو الفرق ضخم (21 مقابل 200000) اعمل `ANALYZE orders`.", "`rows=21` vs `actual rows=19`: the estimate is close, so statistics are fine. A huge gap (21 vs 200000) calls for `ANALYZE orders`."],
        ["`Rows Removed by Filter: 1999981`: قرينا مليونين صف عشان نرجّع 19. ده الـ red flag.", "`Rows Removed by Filter: 1999981`: we read two million rows to return 19. That is the red flag."],
      ),
      code('sql', `
        CREATE INDEX idx_orders_customer ON orders (customer_id);
        EXPLAIN ANALYZE SELECT id, total FROM orders WHERE customer_id = 4821;
      `, {
        output: `
          Index Scan using idx_orders_customer on orders  (cost=0.43..88.12 rows=21 width=14) (actual time=0.022..0.061 rows=19 loops=1)
            Index Cond: (customer_id = 4821)
          Execution Time: 0.083 ms
        `,
      }),
      tip(
        "من 187ms لـ 0.08ms، يعني أسرع 2000 مرة تقريباً. على production الـ index الواحد الصح ممكن يفرق بين server واقع و server مرتاح.",
        "From 187 ms to 0.08 ms: roughly 2,000× faster. In production a single correct index can be the difference between a melting server and an idle one.",
      ),
    ]),
    sec('scan-types', t('أنواع الـ scans في الـ plan', 'Scan types in a plan'), [
      table(
        [t('PostgreSQL', 'PostgreSQL'), t('MySQL (type)', 'MySQL (type)'), t('معناه', 'Meaning'), t('حكم', 'Verdict')],
        ['Seq Scan', 'ALL', t('قراية الجدول كله', 'Full table read'), t('كويس للجداول الصغيرة أو لما بترجّع معظم الصفوف', 'Fine for small tables or when most rows are returned')],
        ['Index Scan', 'ref / range / eq_ref', t('ادخل الـ index وروح للجدول لكل صف', 'Walk the index, then fetch each row from the table'), t('ممتاز لنتايج قليلة', 'Great for few rows')],
        ['Index Only Scan', t('ref + Extra: Using index', 'ref + Extra: Using index'), t('كل الأعمدة المطلوبة في الـ index نفسه', 'All needed columns are in the index'), t('الأحسن', 'Best')],
        ['Bitmap Heap Scan', '—', t('اجمع مواقع من index (أو أكتر) وبعدين اقرا الـ pages بالترتيب', 'Collect locations from one or more indexes, then read pages in order'), t('وسط بين الاتنين', 'A middle ground')],
        ['—', 'const', t('صف واحد بالـ PK أو UNIQUE', 'Single row by PK or UNIQUE'), t('مثالي', 'Ideal')],
      ),
      code('sql', `
        -- MySQL
        EXPLAIN SELECT id, total FROM orders WHERE customer_id = 4821 ORDER BY created_at DESC;
      `, {
        output: `
          +----+-------------+--------+------+---------------------+---------------------+---------+-------+------+----------------+
          | id | select_type | table  | type | possible_keys       | key                 | key_len | ref   | rows | Extra          |
          +----+-------------+--------+------+---------------------+---------------------+---------+-------+------+----------------+
          |  1 | SIMPLE      | orders | ref  | idx_orders_customer | idx_orders_customer | 8       | const |   19 | Using filesort |
          +----+-------------+--------+------+---------------------+---------------------+---------+-------+------+----------------+
        `,
        notes: [[1, '`Using filesort` معناها الداتابيز بترتب بعد ما تجيب الصفوف. مش كارثة مع 19 صف، بس مع آلاف بتبقى غالية.', '`Using filesort` means the engine sorts after fetching. Harmless for 19 rows, expensive for thousands.']],
      }),
      version(
        "MySQL ضاف `EXPLAIN ANALYZE` في **8.0.18** و `EXPLAIN FORMAT=TREE` في 8.0.16، وشكلهم قريب من PostgreSQL.",
        "MySQL added `EXPLAIN ANALYZE` in **8.0.18** and `EXPLAIN FORMAT=TREE` in 8.0.16; both look similar to PostgreSQL's output.",
      ),
    ]),
    sec('composite-covering', t('Composite و covering indexes', 'Composite and covering indexes'), [
      p(
        "الـ composite index زي دليل التليفونات: مترتب بالـ last name وبعدين الـ first name. تقدر تدور بالـ last name لوحده أو بالاتنين، بس مش بالـ first name لوحده (**leftmost prefix rule**). القاعدة العملية لترتيب الأعمدة: **أعمدة الـ equality الأول، بعدين الـ sort، بعدين الـ range**.",
        "A composite index is like a phone book sorted by last name, then first name. You can search by last name alone or both, but not by first name alone (the **leftmost prefix rule**). Practical ordering rule: **equality columns first, then sort, then range**.",
      ),
      code('sql', `
        -- Query: a customer's latest orders
        SELECT id, total, created_at FROM orders
        WHERE customer_id = 4821
        ORDER BY created_at DESC
        LIMIT 20;

        CREATE INDEX idx_orders_cust_created ON orders (customer_id, created_at DESC);

        -- PostgreSQL 11+: covering index, adds payload columns to the leaf pages
        CREATE INDEX idx_orders_cust_created_cov
          ON orders (customer_id, created_at DESC) INCLUDE (total);
      `, {
        notes: [
          [7, 'الـ index بيرجّع الصفوف مترتبة جاهزة، فمفيش sort والـ LIMIT بيقف بعد 20.', 'The index returns rows already sorted, so there is no sort and LIMIT stops after 20.'],
          ['10-11', 'الـ `INCLUDE` بيخلي `total` جوه الـ index من غير ما يبقى جزء من الـ key، فالـ query تبقى Index Only Scan.', '`INCLUDE` stores `total` in the index without making it part of the key, so the query becomes an Index Only Scan.'],
        ],
        output: `
          Limit  (actual time=0.019..0.035 rows=19 loops=1)
            ->  Index Only Scan using idx_orders_cust_created_cov on orders (actual rows=19 loops=1)
                  Index Cond: (customer_id = 4821)
                  Heap Fetches: 0
        `,
      }),
      info(
        "في MySQL InnoDB كل secondary index بيحتوي الـ primary key أوتوماتيك. فـ index على `(customer_id, created_at)` هو عملياً `(customer_id, created_at, id)`، فأي query بتطلب `id` بس هتبقى covering.",
        "In MySQL InnoDB every secondary index implicitly contains the primary key. So an index on `(customer_id, created_at)` is effectively `(customer_id, created_at, id)`, and a query needing only `id` is covered.",
      ),
      h('Partial و expression indexes', 'Partial and expression indexes'),
      code('sql', `
        -- Only 1% of orders are pending; index just those (PostgreSQL)
        CREATE INDEX idx_orders_pending ON orders (created_at) WHERE status = 'pending';

        -- Case-insensitive email lookup
        CREATE UNIQUE INDEX idx_customers_email_lower ON customers (lower(email));
        SELECT * FROM customers WHERE lower(email) = lower('Mona@Mail.com');

        -- MySQL 8.0.13+ functional index (note the double parentheses)
        CREATE INDEX idx_customers_email_lower ON customers ((lower(email)));
      `, {
        notes: [
          [2, 'الـ index صغير جداً (1% من الحجم) وسريع، والـ query لازم يبقى فيها `status = \'pending\'` عشان تستخدمه.', 'The index is tiny (1% of the size) and fast; the query must include `status = \'pending\'` to use it.'],
          [5, 'الـ query لازم تستخدم نفس الـ expression بالظبط `lower(email)`.', 'The query must use the exact same expression `lower(email)`.'],
        ],
      }),
    ]),
    sec('sargability', t('الـ Sargability: ليه الـ index اتجاهل؟', 'Sargability: why was the index ignored?'),
      [
        p(
          "**Sargable** (Search ARGument ABLE) يعني الشرط مكتوب بطريقة الـ index يقدر يستخدمها. الـ B-tree مترتب على **القيمة الخام** للعمود؛ لو لفيت العمود بـ function أو عملت عليه حساب، الترتيب ده مبقاش مفيد.",
          "**Sargable** (Search ARGument ABLE) means the predicate is written so an index can be used. A B-tree is sorted by the **raw column value**; wrap the column in a function or arithmetic and that order becomes useless.",
        ),
        table(
          [t('مش sargable', 'Not sargable'), t('sargable', 'Sargable')],
          ["`WHERE YEAR(created_at) = 2026`", "`WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01'`"],
          ["`WHERE price * 1.14 > 1000`", "`WHERE price > 1000 / 1.14`"],
          ["`WHERE name LIKE '%rice'`", t("`WHERE name LIKE 'rice%'` (أو full-text / trigram index)", "`WHERE name LIKE 'rice%'` (or a full-text / trigram index)")],
          ["`WHERE phone = 01012345678` (phone is VARCHAR)", "`WHERE phone = '01012345678'`"],
          ["`WHERE COALESCE(deleted_at, now()) > now()`", "`WHERE deleted_at IS NULL OR deleted_at > now()`"],
        ),
        mistake(
          "المقارنة بين VARCHAR ورقم في MySQL بتعمل cast للعمود لرقم في كل صف، والـ index بيتجاهل. ده bug شائع جداً لما ID بيجي من الـ JSON كـ number والعمود string.",
          "Comparing a VARCHAR column with a number in MySQL casts the column per row and the index is ignored. A very common bug when an ID arrives from JSON as a number but the column is a string.",
        ),
        p(
          "وأحياناً الـ optimizer بيتجاهل الـ index **عن قصد**: لو الشرط بيرجّع 30% من الجدول، القراية المتسلسلة أرخص من آلاف القفزات العشوائية. ده مش bug.",
          "Sometimes the optimizer ignores an index **on purpose**: if the predicate matches 30% of the table, a sequential read is cheaper than thousands of random jumps. That is not a bug.",
        ),
      ]),
    sec('keyset-pagination', t('الـ Keyset pagination', 'Keyset pagination'), [
      p(
        "الـ `OFFSET 100000 LIMIT 20` شكلها بريئة بس الداتابيز لازم تقرا 100,020 صف وترمي أول 100,000. كل ما المستخدم يروح صفحات أبعد، الـ query بتبطأ. كمان لو اتضاف صف جديد وإنت بتقلب، هتشوف صف متكرر. الحل: **keyset (cursor) pagination**: افتكر آخر قيمة شفتها وابدأ منها.",
        "`OFFSET 100000 LIMIT 20` looks innocent, but the database must read 100,020 rows and throw away the first 100,000. Deeper pages get slower, and rows inserted while paging cause duplicates. The fix: **keyset (cursor) pagination** — remember the last value you saw and continue from it.",
      ),
      code('sql', `
        -- Page 1
        SELECT id, created_at, total FROM orders
        ORDER BY created_at DESC, id DESC
        LIMIT 20;

        -- Next page: client sends the last (created_at, id) it received
        SELECT id, created_at, total FROM orders
        WHERE (created_at, id) < ('2026-11-12 10:31:00+02', 884213)
        ORDER BY created_at DESC, id DESC
        LIMIT 20;

        CREATE INDEX idx_orders_created_id ON orders (created_at DESC, id DESC);
      `, {
        notes: [
          [3, '`id` كـ tie-breaker عشان لو طلبين ليهم نفس الـ timestamp الترتيب يبقى ثابت.', '`id` is a tie-breaker so ordering stays deterministic when timestamps collide.'],
          [8, 'الـ row-value comparison مدعوم في PostgreSQL و MySQL 8، وبيستخدم الـ index مباشرة.', 'Row-value comparison is supported in PostgreSQL and MySQL 8 and seeks the index directly.'],
        ],
      }),
      table(
        [t('', ''), 'OFFSET', 'Keyset'],
        [t('السرعة في الصفحات البعيدة', 'Speed on deep pages'), t('بتبطأ خطياً', 'Degrades linearly'), t('ثابتة', 'Constant')],
        [t('تنط لصفحة رقم 57', 'Jump to page 57'), t('أيوه', 'Yes'), t('لأ', 'No')],
        [t('ثبات مع الإضافات', 'Stable under inserts'), t('لأ', 'No'), t('أيوه', 'Yes')],
        [t('مناسب لـ', 'Good for'), t('جداول admin صغيرة', 'Small admin tables'), t('infinite scroll و APIs', 'Infinite scroll and APIs')],
      ),
      best(
        "قبل ما تضيف index: (1) هات الـ queries البطيئة من `pg_stat_statements` أو الـ slow query log، (2) اعمل EXPLAIN ANALYZE، (3) أضف الـ index، (4) قيس تاني، (5) امسح الـ indexes اللي مش مستخدمة (`pg_stat_user_indexes.idx_scan = 0`). كل index بيبطّأ الـ writes. للتعمق: [[db-design-indexing-strategies]] و [[db-design-query-optimization]].",
        "Before adding an index: (1) find slow queries via `pg_stat_statements` or the slow query log, (2) run EXPLAIN ANALYZE, (3) add the index, (4) measure again, (5) drop unused indexes (`pg_stat_user_indexes.idx_scan = 0`). Every index slows writes. Go deeper in [[db-design-indexing-strategies]] and [[db-design-query-optimization]].",
      ),
      diagram(`
        flowchart LR
          A["Slow query log / pg_stat_statements"] --> B["EXPLAIN ANALYZE"]
          B --> C{"Seq Scan with many Rows Removed?"}
          C -- yes --> D["Add or adjust index"]
          C -- no --> E["Check estimates, joins, sorts"]
          D --> F["Measure again"]
          E --> F
      `),
    ]),
  ],
  quiz: [
    {
      q: t('Index على `(customer_id, created_at)`. أنهي query مش هتستفيد منه للبحث؟', 'Index on `(customer_id, created_at)`. Which query cannot seek with it?'),
      options: [
        t('WHERE customer_id = 5', 'WHERE customer_id = 5'),
        t('WHERE customer_id = 5 ORDER BY created_at', 'WHERE customer_id = 5 ORDER BY created_at'),
        t("WHERE created_at > '2026-01-01'", "WHERE created_at > '2026-01-01'"),
        t("WHERE customer_id = 5 AND created_at > '2026-01-01'", "WHERE customer_id = 5 AND created_at > '2026-01-01'"),
      ],
      answer: 2,
      explanation: t('الـ leftmost prefix: من غير customer_id مفيش نقطة بداية في الـ index.', 'Leftmost prefix: without customer_id there is no entry point into the index.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`Heap Fetches: 0` في Index Only Scan معناها إيه؟', 'What does `Heap Fetches: 0` in an Index Only Scan mean?'),
      options: [t('الـ query فشلت', 'The query failed'), t('مارحناش للجدول خالص؛ كل حاجة من الـ index', 'The table was never touched; everything came from the index'), t('مفيش نتايج', 'No results'), t('الـ index بايظ', 'The index is corrupt')],
      answer: 1,
      explanation: t('ده أحسن سيناريو ممكن.', 'That is the best possible scenario.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي شرط sargable؟', 'Which predicate is sargable?'),
      options: [t("WHERE DATE(created_at) = '2026-11-01'", "WHERE DATE(created_at) = '2026-11-01'"), t("WHERE created_at >= '2026-11-01' AND created_at < '2026-11-02'", "WHERE created_at >= '2026-11-01' AND created_at < '2026-11-02'"), t("WHERE name LIKE '%koshary%'", "WHERE name LIKE '%koshary%'"), t('WHERE id + 1 = 10', 'WHERE id + 1 = 10')],
      answer: 1,
      explanation: t('الـ range على العمود الخام بيقدر يعمل seek.', 'A range on the raw column can seek.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه `OFFSET 500000` بطيء؟', 'Why is `OFFSET 500000` slow?'),
      options: [t('الداتابيز لازم تقرا وترمي 500 ألف صف', 'The database reads and discards 500k rows'), t('مفيش index', 'No index'), t('الشبكة', 'Network'), t('مش بطيء', 'It is not slow')],
      answer: 0,
      explanation: t('الـ OFFSET مبيقدرش ينط؛ لازم يعد.', 'OFFSET cannot jump; it must count.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صلّح الـ query البطيئة', 'Fix the slow query'),
      difficulty: 'intermediate',
      requirements: [
        t("الـ query دي بتاخد 2 ثانية: `SELECT id, total FROM orders WHERE status = 'shipped' AND DATE(created_at) = CURRENT_DATE ORDER BY created_at DESC LIMIT 50;`", "This query takes 2 seconds: `SELECT id, total FROM orders WHERE status = 'shipped' AND DATE(created_at) = CURRENT_DATE ORDER BY created_at DESC LIMIT 50;`"),
        t('أعد كتابتها sargable واقترح index يخليها Index Only Scan في PostgreSQL.', 'Rewrite it to be sargable and propose an index that makes it an Index Only Scan in PostgreSQL.'),
      ],
      hints: [t('equality ← sort/range، و INCLUDE للـ total.', 'Equality → sort/range, and INCLUDE for total.')],
      solution: {
        lang: 'sql',
        code: `SELECT id, total
FROM orders
WHERE status = 'shipped'
  AND created_at >= CURRENT_DATE
  AND created_at <  CURRENT_DATE + INTERVAL '1 day'
ORDER BY created_at DESC
LIMIT 50;

CREATE INDEX idx_orders_status_created
  ON orders (status, created_at DESC) INCLUDE (total);`,
      },
      explanation: t(
        'شيلنا `DATE()` من على العمود وبدلناها بـ range نص مفتوح (`>=` و `<`) عشان يشمل اليوم كله من غير مشاكل الثواني. الـ index بيبدأ بالـ equality (`status`) وبعدين `created_at` اللي بيخدم الـ range والـ ORDER BY مع بعض. الـ `id` موجود ضمنياً؟ لأ في PostgreSQL، بس الـ Index Only Scan محتاج كل الأعمدة؛ فلو عايز تضمنه ضيف `id` في الـ INCLUDE كمان.',
        'We removed `DATE()` from the column and used a half-open range (`>=` and `<`) that covers the whole day without second-precision issues. The index starts with the equality column (`status`), then `created_at`, which serves both the range and ORDER BY. In PostgreSQL `id` is not implicitly in the index, so to guarantee an Index Only Scan add `id` to INCLUDE as well.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تقرر ترتيب الأعمدة في composite index؟', 'How do you decide column order in a composite index?'),
      a: t(
        'بصمم الـ index حوالين الـ query: أعمدة الـ equality الأول (عشان الـ seek يضيّق النطاق)، بعدين أعمدة الـ ORDER BY عشان أتفادى الـ sort، وفي الآخر عمود الـ range، لأن بعد أول range الأعمدة اللي بعده مبتتستخدمش للـ seek. وبراعي إن الـ index يخدم أكتر من query بالـ leftmost prefix.',
        'I design the index around the query: equality columns first (so the seek narrows the range), then ORDER BY columns to avoid a sort, and the range column last, because columns after the first range cannot be used for seeking. I also try to serve several queries via the leftmost prefix.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('ضفت index والـ query لسه بتعمل Seq Scan. إيه الأسباب المحتملة؟', 'You added an index but the query still does a Seq Scan. Possible causes?'),
      a: t(
        '(1) الشرط مش sargable: function على العمود أو implicit cast. (2) الشرط بيرجّع نسبة كبيرة من الجدول فالـ seq scan فعلاً أرخص. (3) الـ statistics قديمة، أعمل `ANALYZE`. (4) الجدول صغير. (5) ترتيب الأعمدة في الـ composite غلط. (6) `OR` بين أعمدة مختلفة. (7) collation مختلف أو LIKE مع locale مش C في PostgreSQL.',
        '(1) The predicate is not sargable: a function on the column or implicit cast. (2) It matches a large share of rows so the seq scan is genuinely cheaper. (3) Stale statistics — run `ANALYZE`. (4) The table is tiny. (5) Wrong column order in the composite. (6) `OR` across different columns. (7) A collation mismatch, or LIKE under a non-C locale in PostgreSQL.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
    {
      q: t('ليه ما نعملش index على كل عمود وخلاص؟', 'Why not just index every column?'),
      a: t(
        'كل index بيتحدث مع كل INSERT/UPDATE/DELETE (write amplification)، بياخد disk و RAM في الـ buffer pool، وبيكتّر الـ WAL والـ replication lag. والـ indexes المنفردة مش بتغني عن composite مناسب. الصح: indexes قليلة متصممة على الـ queries الحقيقية.',
        'Every index is updated on every INSERT/UPDATE/DELETE (write amplification), consumes disk and buffer-pool RAM, and increases WAL volume and replication lag. Single-column indexes also do not replace a well-chosen composite. The right answer is a few indexes designed around real queries.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['db-basics-indexes', 'sql-ddl-constraints', 'db-design-indexing-strategies', 'db-design-query-optimization', 'mongodb-indexes'],
  realWorld: [
    t('الـ infinite scroll في فيسبوك وتويتر مبني على keyset/cursor pagination.', 'Infinite scroll on social feeds is built on keyset/cursor pagination.'),
    t('أغلب حوادث الـ "الموقع وقع وقت العرض" سببها query من غير index اتنفذت آلاف المرات.', 'Most "the site went down during the sale" incidents are a missing index on a query run thousands of times.'),
  ],
};

/* ------------------------------------------------------------------ */
/* Lesson 8: Views, stored procedures, functions and triggers          */
/* ------------------------------------------------------------------ */
const views: Lesson = {
  id: 'sql-views-procedures',
  title: t('الـ Views والـ Stored Procedures والـ Triggers', 'Views, Stored Procedures and Triggers'),
  summary: t(
    'إزاي تحط logic جوه الداتابيز: views عادية و materialized، functions و procedures، triggers، وإمتى ده فكرة كويسة وإمتى لأ.',
    'Putting logic inside the database: regular and materialized views, functions and procedures, triggers, and when that is a good idea.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  prerequisites: ['sql-joins', 'sql-aggregates-group-by'],
  objectives: [
    t('تعمل view تبسّط query معقدة وتستخدمها للصلاحيات', 'Create a view that simplifies a complex query and use it for permissions'),
    t('تفرق بين view و materialized view وتعمل refresh من غير lock', 'Distinguish view from materialized view and refresh without locking'),
    t('تكتب function و procedure في PostgreSQL و MySQL', 'Write functions and procedures in PostgreSQL and MySQL'),
    t('تستخدم trigger للـ audit و updated_at وتعرف عيوبه', 'Use triggers for auditing and updated_at, and know their downsides'),
  ],
  sections: [
    sec('views', t('الـ View: query ليها اسم', 'Views: a named query'), [
      p(
        "الـ view هو `SELECT` محفوظ باسم وبتستخدمه كأنه جدول. **مبيخزنش داتا**؛ كل مرة تقرا منه الـ query الأصلية بتتنفذ. فايدته: تخبي التعقيد (joins كتير)، توحد الـ business logic (\"إيه هو الطلب الصالح؟\") في مكان واحد، وتدي صلاحيات على أعمدة معينة بس.",
        "A view is a saved `SELECT` with a name that you query like a table. It **stores no data**; each read runs the underlying query. Benefits: hide complexity (many joins), centralise business logic (\"what is a valid order?\"), and grant access to specific columns only.",
      ),
      code('sql', `
        CREATE VIEW order_summaries AS
        SELECT o.id            AS order_id,
               c.name          AS customer,
               o.status,
               o.order_date,
               SUM(oi.quantity * oi.unit_price) - COALESCE(o.discount, 0) AS net_total
        FROM orders o
        JOIN customers c    ON c.id = o.customer_id
        JOIN order_items oi ON oi.order_id = o.id
        GROUP BY o.id, c.name;

        SELECT * FROM order_summaries WHERE status = 'delivered' ORDER BY order_id;
      `, {
        notes: [
          [6, 'الـ logic بتاع "الصافي" مكتوب مرة واحدة؛ أي تقرير بيستخدم الـ view بياخد نفس التعريف.', 'The "net" logic is written once; every report using the view shares the same definition.'],
          [12, 'الـ optimizer بيدمج الـ WHERE جوه الـ view (predicate pushdown) فمفيش خسارة أداء غالباً.', 'The optimizer merges the WHERE into the view (predicate pushdown), so there is usually no performance penalty.'],
        ],
        output: `
          order_id | customer     | status    | order_date | net_total
          ---------+--------------+-----------+------------+----------
               101 | Ahmed Hassan | delivered | 2026-10-02 |    310.00
               102 | Mona Adel    | delivered | 2026-10-05 |    830.00
               106 | Mona Adel    | delivered | 2026-11-12 |    250.00
        `,
      }),
      code('sql', `
        -- Security: the support team sees customers without emails
        CREATE VIEW support_customers AS SELECT id, name, city FROM customers;
        REVOKE ALL ON customers FROM support_role;
        GRANT SELECT ON support_customers TO support_role;
      `),
      tip(
        "الـ view البسيط (جدول واحد، من غير GROUP BY أو DISTINCT) بيبقى **updatable**: تقدر تعمل عليه UPDATE. ضيف `WITH CHECK OPTION` عشان تمنع إن حد يدخل صف مش هيظهر في الـ view نفسه.",
        "A simple view (one table, no GROUP BY or DISTINCT) is **updatable**: you can UPDATE through it. Add `WITH CHECK OPTION` to prevent writing rows the view itself would not show.",
      ),
    ]),
    sec('materialized-views', t('الـ Materialized views', 'Materialized views'), [
      p(
        "لو الـ view تقيل (تقرير شهري على 50 مليون صف) ومش محتاج يبقى لحظي، الـ **materialized view** بيخزن النتيجة فعلاً على الـ disk زي جدول. القراية بتبقى فورية، بس الداتا بتبقى قديمة لحد ما تعمل refresh.",
        "If a view is heavy (a monthly report over 50M rows) and need not be real-time, a **materialized view** physically stores the result on disk like a table. Reads become instant, but data is stale until refreshed.",
      ),
      code('sql', `
        -- PostgreSQL
        CREATE MATERIALIZED VIEW daily_sales AS
        SELECT o.order_date AS day, SUM(oi.quantity * oi.unit_price) AS revenue
        FROM orders o JOIN order_items oi ON oi.order_id = o.id
        WHERE o.status <> 'cancelled'
        GROUP BY o.order_date;

        CREATE UNIQUE INDEX ON daily_sales (day);

        -- Rebuild without blocking readers (needs the unique index)
        REFRESH MATERIALIZED VIEW CONCURRENTLY daily_sales;
      `, {
        notes: [
          [8, 'الـ CONCURRENTLY محتاج unique index عشان يقارن القديم بالجديد صف صف.', 'CONCURRENTLY requires a unique index to diff old and new rows.'],
          [11, 'من غير CONCURRENTLY الـ refresh بياخد lock يمنع القراية لحد ما يخلص.', 'Without CONCURRENTLY the refresh takes a lock that blocks reads until it finishes.'],
        ],
      }),
      table(
        ['', 'View', 'Materialized view', t('Summary table يدوي', 'Manual summary table')],
        [t('بيخزن داتا', 'Stores data'), t('لأ', 'No'), t('أيوه', 'Yes'), t('أيوه', 'Yes')],
        [t('حداثة الداتا', 'Freshness'), t('لحظي', 'Live'), t('لحد آخر refresh', 'As of last refresh'), t('حسب الكود', 'Whatever your code does')],
        [t('سرعة القراية', 'Read speed'), t('زي الـ query الأصلية', 'Same as the query'), t('سريع جداً', 'Very fast'), t('سريع جداً', 'Very fast')],
        ['MySQL', t('موجود', 'Yes'), t('مش موجود', 'Not supported'), t('الحل الوحيد', 'The only option')],
      ),
    ]),
    sec('functions-procedures', t('الـ Functions والـ Stored procedures', 'Functions and stored procedures'), [
      p(
        "الـ **function** بترجّع قيمة وبتستخدمها جوه SQL (`SELECT my_fn(x)`). الـ **procedure** بتتنده بـ `CALL` وممكن تعمل COMMIT/ROLLBACK جواها (في PostgreSQL 11+). الاتنين بيتنفذوا جوه الداتابيز، فبيوفروا round-trips على الشبكة.",
        "A **function** returns a value and is used inside SQL (`SELECT my_fn(x)`). A **procedure** is invoked with `CALL` and may COMMIT/ROLLBACK inside (PostgreSQL 11+). Both run inside the database, saving network round-trips.",
      ),
      code('sql', `
        -- PostgreSQL: reserve stock atomically, fail if not enough
        CREATE OR REPLACE FUNCTION reserve_stock(p_product BIGINT, p_qty INT)
        RETURNS INT
        LANGUAGE plpgsql AS $$
        DECLARE
          v_left INT;
        BEGIN
          UPDATE products
             SET stock = stock - p_qty
           WHERE id = p_product AND stock >= p_qty
          RETURNING stock INTO v_left;

          IF NOT FOUND THEN
            RAISE EXCEPTION 'Insufficient stock for product %', p_product
              USING ERRCODE = 'P0001';
          END IF;
          RETURN v_left;
        END;
        $$;

        SELECT reserve_stock(5, 2);
      `, {
        notes: [
          [4, '`$$` بيحدد بداية ونهاية جسم الـ function عشان متحتاجش تعمل escape للـ quotes.', '`$$` delimits the function body so quotes need no escaping.'],
          ['8-10', 'الشرط `stock >= p_qty` جوه الـ UPDATE نفسه بيخليها atomic: مفيش race بين القراية والكتابة.', 'The `stock >= p_qty` check inside the UPDATE makes it atomic: no race between read and write.'],
          [13, '`FOUND` بيبقى false لو الـ UPDATE ملمسش أي صف.', '`FOUND` is false when the UPDATE touched no row.'],
        ],
        output: `ERROR:  Insufficient stock for product 5`,
      }),
      code('sql', `
        -- MySQL: same idea as a procedure
        DELIMITER //
        CREATE PROCEDURE reserve_stock(IN p_product BIGINT, IN p_qty INT)
        BEGIN
          UPDATE products SET stock = stock - p_qty
          WHERE id = p_product AND stock >= p_qty;
          IF ROW_COUNT() = 0 THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient stock';
          END IF;
        END //
        DELIMITER ;

        CALL reserve_stock(5, 2);
      `, {
        notes: [
          [2, '`DELIMITER` أمر للـ client مش SQL: بيغير الفاصل عشان الـ `;` اللي جوه الـ procedure متنهيش الأمر.', '`DELIMITER` is a client command, not SQL: it changes the terminator so inner `;` do not end the statement.'],
          [7, '`ROW_COUNT()` بيرجّع عدد الصفوف اللي اتأثرت بآخر أمر.', '`ROW_COUNT()` returns rows affected by the last statement.'],
        ],
      }),
    ]),
    sec('triggers', t('الـ Triggers', 'Triggers'), [
      p(
        "الـ trigger هو كود بيتنفذ أوتوماتيك قبل أو بعد INSERT/UPDATE/DELETE. استخدامين محترمين: تحديث `updated_at`، وكتابة audit log مستحيل حد يتخطاه حتى لو عدّل من الـ psql.",
        "A trigger is code that runs automatically before or after INSERT/UPDATE/DELETE. Two respectable uses: maintaining `updated_at`, and writing an audit log nobody can bypass, even from psql.",
      ),
      code('sql', `
        CREATE TABLE price_audit (
          product_id BIGINT, old_price NUMERIC(12,2), new_price NUMERIC(12,2),
          changed_by TEXT DEFAULT current_user, changed_at TIMESTAMPTZ DEFAULT now()
        );

        CREATE OR REPLACE FUNCTION log_price_change() RETURNS trigger
        LANGUAGE plpgsql AS $$
        BEGIN
          IF NEW.price IS DISTINCT FROM OLD.price THEN
            INSERT INTO price_audit (product_id, old_price, new_price)
            VALUES (OLD.id, OLD.price, NEW.price);
          END IF;
          RETURN NEW;
        END;
        $$;

        CREATE TRIGGER trg_price_audit
        AFTER UPDATE OF price ON products
        FOR EACH ROW EXECUTE FUNCTION log_price_change();
      `, {
        notes: [
          [10, '`IS DISTINCT FROM` بيقارن صح حتى مع NULL، عكس `<>`.', '`IS DISTINCT FROM` compares correctly even with NULL, unlike `<>`.'],
          [19, '`FOR EACH ROW` بيتنفذ لكل صف اتعدّل. UPDATE على مليون صف = مليون تنفيذ.', '`FOR EACH ROW` fires per modified row. An UPDATE of a million rows = a million executions.'],
        ],
      }),
      warn(
        "الـ triggers \"سحر مخفي\": developer جديد بيعمل UPDATE بسيط ومش فاهم ليه بطيء أو ليه جدول تاني اتغير. وثّقهم كويس، خليهم بسيطين، ومتحطش فيهم business logic معقد أو calls لـ APIs بره.",
        "Triggers are \"hidden magic\": a new developer runs a simple UPDATE and cannot see why it is slow or why another table changed. Document them, keep them small, and never put complex business logic or external API calls in them.",
      ),
    ]),
    sec('when-to-use', t('Logic في الداتابيز ولا في الكود؟', 'Logic in the database or in code?'), [
      table(
        ['', t('في الداتابيز (procedures/triggers)', 'In the database (procedures/triggers)'), t('في كود التطبيق', 'In application code')],
        [t('الأداء', 'Performance'), t('أقل round-trips', 'Fewer round-trips'), t('round-trip لكل query', 'A round-trip per query')],
        [t('الـ testing و debugging', 'Testing and debugging'), t('أصعب', 'Harder'), t('أدوات كتير', 'Rich tooling')],
        [t('الـ version control والـ deploy', 'Version control and deploy'), t('لازم migrations منضبطة', 'Requires disciplined migrations'), t('طبيعي مع الكود', 'Natural with code')],
        [t('الـ scaling', 'Scaling'), t('الداتابيز أصعب حاجة تعملها scale', 'The database is the hardest thing to scale'), t('سهل تزود app servers', 'Easy to add app servers')],
        [t('الـ vendor lock-in', 'Vendor lock-in'), t('عالي (PL/pgSQL ≠ MySQL)', 'High (PL/pgSQL ≠ MySQL)'), t('قليل', 'Low')],
      ),
      best(
        "القاعدة العملية في الشركات الحديثة: الـ business logic في الكود، والداتابيز مسؤولة عن **السلامة** (constraints)، والـ views للتقارير، و triggers بسيطة للـ audit/updated_at. الـ procedures تستخدمها لما تكون عملية تقيلة على داتا كتير والـ round-trips هي المشكلة فعلاً.",
        "The pragmatic rule in modern teams: business logic in code, the database owns **integrity** (constraints), views for reporting, and simple triggers for audit/updated_at. Reach for procedures when heavy data-intensive work makes round-trips the real bottleneck.",
      ),
      mistake(
        "إنك تعمل `SELECT * ` في تعريف view. في PostgreSQL الـ `*` بيتحول لقايمة أعمدة ثابتة وقت الإنشاء، فالأعمدة الجديدة في الجدول مش هتظهر، وده بيلخبط الناس.",
        "Using `SELECT *` in a view definition. PostgreSQL expands `*` to a fixed column list at creation time, so new table columns will not appear, which confuses people.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ view العادي بيخزن داتا؟', 'Does a regular view store data?'),
      options: [t('أيوه', 'Yes'), t('لأ، بيشغّل الـ query كل مرة', 'No, it runs the query each time'), t('بيخزن cache ساعة', 'It caches for an hour'), t('في MySQL بس', 'Only in MySQL')],
      answer: 1,
      explanation: t('الـ materialized view هو اللي بيخزن.', 'Only a materialized view stores data.'),
      difficulty: 'beginner',
    },
    {
      q: t('`REFRESH MATERIALIZED VIEW CONCURRENTLY` محتاج إيه؟', 'What does `REFRESH MATERIALIZED VIEW CONCURRENTLY` require?'),
      options: [t('Trigger', 'A trigger'), t('Unique index على الـ materialized view', 'A unique index on the materialized view'), t('MySQL', 'MySQL'), t('Superuser', 'Superuser')],
      answer: 1,
      explanation: t('عشان يقدر يعمل diff صف صف.', 'So it can diff row by row.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي استخدام للـ trigger مقبول عموماً؟', 'Which trigger use is generally accepted?'),
      options: [t('إرسال إيميل', 'Sending an email'), t('Audit log للتغييرات', 'Audit log of changes'), t('استدعاء payment API', 'Calling a payment API'), t('حساب الضرايب المعقد', 'Complex tax calculation')],
      answer: 1,
      explanation: t('الـ audit بسيط ولازم ميتخطاش، والباقي side effects خارجية أو logic معقد.', 'Auditing is simple and must not be bypassed; the others are external side effects or complex logic.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Trigger لتحديث updated_at', 'An updated_at trigger'),
      difficulty: 'beginner',
      requirements: [
        t('اعمل function واحدة في PostgreSQL تحط `NEW.updated_at = now()`.', 'Write one PostgreSQL function that sets `NEW.updated_at = now()`.'),
        t('اربطها بجدولين `products` و `customers` كـ BEFORE UPDATE.', 'Attach it to both `products` and `customers` as BEFORE UPDATE.'),
      ],
      solution: {
        lang: 'sql',
        code: `CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_customers_updated_at
BEFORE UPDATE ON customers
FOR EACH ROW EXECUTE FUNCTION set_updated_at();`,
      },
      explanation: t(
        'لازم BEFORE مش AFTER عشان تعدّل `NEW` قبل ما يتكتب. الـ function واحدة وبتتعاد استخدامها. (في MySQL مش محتاج trigger: `ON UPDATE CURRENT_TIMESTAMP` في تعريف العمود).',
        'It must be BEFORE, not AFTER, so you can modify `NEW` before it is written. One function, reused. (MySQL needs no trigger: `ON UPDATE CURRENT_TIMESTAMP` in the column definition.)',
      ),
    },
  ],
  interview: [
    {
      q: t('إمتى تستخدم materialized view بدل caching في Redis؟', 'When would you use a materialized view instead of caching in Redis?'),
      a: t(
        'لما النتيجة نفسها لسه محتاج تعمل عليها SQL (فلترة، joins، pagination) ولما مصدر الداتا والنتيجة في نفس الداتابيز. Redis أحسن للـ key lookups السريعة جداً وتقليل الحمل على الداتابيز نفسها. ممكن الاتنين مع بعض.',
        'When you still need SQL over the result (filtering, joins, pagination) and source and result live in the same database. Redis is better for very fast key lookups and offloading the database entirely. They can be combined.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إيه رأيك في وضع الـ business logic في stored procedures؟', 'What is your view on business logic in stored procedures?'),
      a: t(
        'بتديك أداء وقرب من الداتا، بس testing أصعب، deploy أصعب، lock-in، والداتابيز أصعب حاجة تعملها scale. بفضّل الكود للـ logic والداتابيز للـ integrity، وأستخدم procedures للـ batch jobs التقيلة على الداتا.',
        'They give performance and data locality, but testing and deployment are harder, they lock you in, and the database is the hardest component to scale. I prefer code for logic and the database for integrity, using procedures for heavy data batch jobs.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['sql-aggregates-group-by', 'sql-transactions-isolation', 'db-design-pooling-caching'],
  realWorld: [
    t('تقارير الـ BI (Metabase، Power BI) بتقرا من views بدل الجداول الخام.', 'BI tools (Metabase, Power BI) read from views instead of raw tables.'),
    t('البنوك بتستخدم triggers للـ audit trail المطلوب قانونياً.', 'Banks use triggers for legally required audit trails.'),
    t('Supabase بيعتمد بشدة على PostgreSQL functions و Row Level Security.', 'Supabase relies heavily on PostgreSQL functions and Row Level Security.'),
  ],
};

const lessons: Lesson[] = [ddl, indexes, views];
export default lessons;
