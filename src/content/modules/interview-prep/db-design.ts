import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-db-design',
    title: t('أسئلة إنترفيو: تصميم قواعد البيانات', 'Interview Questions: Database Design'),
    summary: t(
      'الـ normalization والـ denormalization، الـ keys، علاقات many-to-many، الـ soft delete، الـ multi-tenancy، الـ audit، الفلوس والوقت، والـ migrations من غير downtime.',
      'Normalization and denormalization, keys, many-to-many relations, soft delete, multi-tenancy, auditing, money and time, and zero-downtime migrations.',
    ),
    difficulty: 'intermediate',
    minutes: 26,
    group: t('قواعد البيانات', 'Databases'),
    prerequisites: ['db-design', 'interview-prep-sql'],
    objectives: [
      t('تصمم schema لسيناريو حقيقي وتبرر كل جدول وكل constraint', 'Design a schema for a real scenario and justify every table and constraint'),
      t('تعرف إمتى تكسر الـ normalization عن قصد', 'Know when to deliberately break normalization'),
      t('تخطط لـ migrations آمنة على جداول كبيرة في production', 'Plan safe migrations on large production tables'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          "سؤال \"صمم الـ schema لـ...\" بيختبر: هل بتفهم الـ domain، وهل بتخلي الداتابيز **تحمي البيانات** بالـ constraints بدل ما تعتمد على الكود. ابدأ بالـ entities والعلاقات، بعدين الـ constraints، بعدين الـ access patterns والـ indexes. راجع [[db-design]] و [[interview-prep-sql]].",
          'A "design the schema for..." question tests whether you understand the domain and whether you let the database **protect the data** with constraints instead of relying on code. Start with entities and relationships, then constraints, then access patterns and indexes. Review [[db-design]] and [[interview-prep-sql]].',
        ),
        table(
          [t('الخطوة', 'Step'), t('بتسأل نفسك', 'Ask yourself')],
          ['Entities', t('إيه الأسماء الأساسية في الـ domain؟', 'What are the core nouns in the domain?')],
          ['Relationships', t('1:1، 1:N، M:N؟ والـ cardinality اختيارية ولا إجبارية؟', '1:1, 1:N, M:N? Optional or mandatory?')],
          ['Constraints', 'NOT NULL, UNIQUE, FK, CHECK'],
          ['Access patterns', t('أكتر queries هتتعمل إيه؟', 'What are the most frequent queries?')],
          ['Evolution', t('إيه اللي ممكن يتغير بعد سنة؟', 'What might change in a year?')],
        ),
        tip(
          'كل constraint في الداتابيز هو bug مش هيحصل. الكود بيتغير وبيتكتب من فرق مختلفة؛ الـ constraint بيفضل.',
          'Every database constraint is a bug that will not happen. Code changes and is written by different teams; the constraint stays.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('اشرح 1NF و 2NF و 3NF بمثال.', 'Explain 1NF, 2NF and 3NF with an example.'),
        a: t(
          "**1NF**: قيم atomic ومفيش repeating groups — مفيش عمود `phones = '010..., 011...'` ولا `phone1, phone2, phone3`. **2NF**: 1NF + كل عمود non-key معتمد على **الـ key كله** (بيفرق مع composite keys): في `order_items(order_id, product_id, quantity, product_name)` الـ `product_name` معتمد على `product_id` بس ⇒ يتنقل لـ `products`. **3NF**: مفيش transitive dependency: في `employees(id, dept_id, dept_name)` الـ `dept_name` معتمد على `dept_id` مش على الـ id ⇒ جدول `departments`. الهدف: كل حقيقة متخزنة **في مكان واحد** فمفيش update anomalies.",
          '**1NF**: atomic values, no repeating groups — no `phones = \'010..., 011...\'` column, no `phone1, phone2, phone3`. **2NF**: 1NF + every non-key column depends on the **whole key** (matters for composite keys): in `order_items(order_id, product_id, quantity, product_name)`, `product_name` depends on `product_id` alone => move it to `products`. **3NF**: no transitive dependency: in `employees(id, dept_id, dept_name)`, `dept_name` depends on `dept_id`, not on the id => a `departments` table. Goal: every fact stored **in one place**, so no update anomalies.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('بس `order_items` محتاجة تحتفظ بسعر المنتج وقت الشراء. ده بيكسر 2NF؟', 'But `order_items` must keep the product price at purchase time. Does that break 2NF?')],
        mistakes: [t('الخلط بين نسخ snapshot مقصود (سعر وقت الشراء) والـ redundancy الغلط', 'Confusing an intentional snapshot (price at purchase) with harmful redundancy')],
      },
      {
        q: t('إمتى تعمل denormalization؟', 'When do you denormalize?'),
        a: t(
          "لما الـ reads أكتر بكتير من الـ writes والـ JOIN أو الـ aggregate بقى مكلف **وقست** ده. أمثلة: `posts.comments_count` بدل `COUNT(*)` في كل listing؛ `orders.customer_name` snapshot للتقارير؛ materialized view لـ dashboard. التمن: لازم تحافظ على التزامن — trigger، أو تحديث في نفس الـ transaction، أو event async (وتقبل lag). القاعدة: normalize لحد ما يوجع، denormalize لحد ما يشتغل — والـ source of truth يفضل واحد.",
          'When reads vastly outnumber writes and a JOIN or aggregate has become expensive — **and you measured it**. Examples: `posts.comments_count` instead of `COUNT(*)` on every listing; `orders.customer_name` snapshot for reports; a materialized view for a dashboard. The cost: keeping it in sync — a trigger, an update in the same transaction, or an async event (accepting lag). Rule: normalize until it hurts, denormalize until it works — and keep a single source of truth.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'sql', code: `BEGIN;
INSERT INTO comments (post_id, user_id, body) VALUES (10, 5, 'nice');
UPDATE posts SET comments_count = comments_count + 1 WHERE id = 10;
COMMIT;` },
        followUps: [t('إزاي تصلح counter اتلخبط؟', 'How do you repair a counter that drifted?')],
        mistakes: [t('denormalization من أول يوم من غير قياس', 'Denormalizing on day one without measurement')],
      },
      {
        q: t('Natural key ولا surrogate key؟ و UUID ولا bigint؟', 'Natural key or surrogate key? UUID or bigint?'),
        a: t(
          "**Surrogate** (id مالوش معنى business) غالبًا أحسن كـ primary key، لأن الـ natural keys بتتغير (الإيميل، رقم الموبايل، حتى الرقم القومي ممكن يتصحح) وتغيير PK بيترشح في كل الـ FKs. بس الـ natural key لازم ياخد `UNIQUE` constraint عشان يحمي البيانات. **bigint identity**: صغير (8 bytes)، سريع، مترتب؛ عيبه إنه guessable ومحتاج DB تولده. **UUID v4**: يتولد في أي مكان، بس 16 bytes وrandom ⇒ index fragmentation. **UUID v7**: time-ordered فبيحل مشكلة الـ locality. نمط شائع: bigint داخلي + public id (UUID أو ULID) في الـ URLs.",
          'A **surrogate** (an id with no business meaning) is usually the better primary key, because natural keys change (email, phone, even national IDs get corrected) and changing a PK ripples into every FK. But the natural key still needs a `UNIQUE` constraint to protect the data. **bigint identity**: small (8 bytes), fast, ordered; downside: guessable and requires the DB to generate it. **UUID v4**: generated anywhere, but 16 bytes and random => index fragmentation. **UUID v7**: time-ordered, fixing locality. A common pattern: internal bigint + a public id (UUID or ULID) in URLs.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إمتى composite primary key منطقي؟', 'When does a composite primary key make sense?')],
        mistakes: [t('الإيميل كـ primary key', 'Using email as the primary key')],
      },
      {
        q: t('صمم schema لـ students و courses مع درجة كل طالب في كل كورس.', 'Design a schema for students and courses with each student\'s grade per course.'),
        a: t(
          "Many-to-many ⇒ **junction table** `enrollments(student_id, course_id, grade, enrolled_at)`. الـ junction table مش مجرد ربط؛ هي entity ليها attributes (الدرجة، التاريخ). الـ PK ممكن يبقى composite `(student_id, course_id)` لو الطالب مايسجلش نفس الكورس مرتين، أو `id` + `UNIQUE(student_id, course_id, term)` لو ينفع يعيد في term تاني. FKs بـ `ON DELETE` مدروس: حذف كورس عنده درجات = `RESTRICT` مش `CASCADE`. `CHECK (grade BETWEEN 0 AND 100)`. Index على `course_id` لوحده لأن الـ PK بيغطي البحث بـ `student_id` بس.",
          'Many-to-many => a **junction table** `enrollments(student_id, course_id, grade, enrolled_at)`. A junction table is not just a link; it is an entity with attributes (grade, date). The PK can be composite `(student_id, course_id)` if a student never retakes a course, or `id` + `UNIQUE(student_id, course_id, term)` if retakes in another term are allowed. FKs with deliberate `ON DELETE`: deleting a course with grades should be `RESTRICT`, not `CASCADE`. `CHECK (grade BETWEEN 0 AND 100)`. A separate index on `course_id`, since the PK only covers lookups by `student_id`.',
        ),
        level: 'junior',
        kind: 'system-design',
        code: { lang: 'sql', code: `CREATE TABLE enrollments (
  student_id  bigint NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id   bigint NOT NULL REFERENCES courses(id)  ON DELETE RESTRICT,
  term        text   NOT NULL,
  grade       numeric(5,2) CHECK (grade BETWEEN 0 AND 100),
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, course_id, term)
);
CREATE INDEX ON enrollments (course_id);` },
        followUps: [t('ليه الـ FK محتاج index في Postgres يدويًا؟', 'Why does an FK need a manual index in Postgres?')],
        mistakes: [t('تخزين `course_ids` كـ array أو comma-separated في جدول الطلاب', 'Storing `course_ids` as an array or comma-separated list on students')],
      },
      {
        q: t('Soft delete (`deleted_at`): مميزات وعيوب؟', 'Soft delete (`deleted_at`): pros and cons?'),
        a: t(
          "المميزات: undo، audit، والبيانات المرتبطة (orders قديمة) ماتبوظش. العيوب: 1) **كل** query لازم تفتكر `WHERE deleted_at IS NULL` (global scopes في الـ ORM بتساعد بس الـ raw SQL بينسى). 2) الـ `UNIQUE` بيبوظ: يوزر اتمسح بالإيميل ده ومش قادر يتسجل تاني ⇒ **partial unique index** `WHERE deleted_at IS NULL`. 3) الجداول بتكبر. 4) **GDPR**: الحذف القانوني لازم يبقى حقيقي أو anonymization. بدائل: نقل الصف لجدول archive، أو event log/audit table.",
          'Pros: undo, auditing, and related data (old orders) stays intact. Cons: 1) **every** query must remember `WHERE deleted_at IS NULL` (ORM global scopes help, raw SQL forgets). 2) `UNIQUE` breaks: a deleted user blocks re-registration with that email => a **partial unique index** `WHERE deleted_at IS NULL`. 3) Tables grow. 4) **GDPR**: legal erasure must be real deletion or anonymization. Alternatives: move the row to an archive table, or an event log/audit table.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'sql', code: `CREATE UNIQUE INDEX users_email_active_uq
  ON users (LOWER(email)) WHERE deleted_at IS NULL;` },
        followUps: [t('إزاي تعمل audit log لكل تغيير على جدول؟', 'How do you build an audit log of every change to a table?')],
        mistakes: [t('soft delete لكل الجداول by default من غير سبب', 'Soft-deleting every table by default for no reason')],
      },
      {
        q: t('SaaS فيه tenants كتير. تفصل بياناتهم إزاي؟', 'A SaaS with many tenants. How do you isolate their data?'),
        a: t(
          "تلات نماذج: 1) **Shared tables + `tenant_id`**: الأرخص والأسهل في الـ migrations والـ scaling لآلاف الـ tenants؛ الخطر: query تنسى الفلتر فتسرب data ⇒ استخدم **Row-Level Security** في Postgres أو global scope إجباري، وكل unique/index يبدأ بـ `tenant_id`. 2) **Schema لكل tenant**: عزل أحسن، بس migrations على 5000 schema مؤلمة. 3) **Database لكل tenant**: أقوى عزل وسهل تعمل restore أو data residency لعميل enterprise، بس غالي وتشغيله معقد. عمليًا: shared للأغلبية + dedicated DB للـ enterprise.",
          'Three models: 1) **Shared tables + `tenant_id`**: cheapest, easiest for migrations and scaling to thousands of tenants; risk: a query forgets the filter and leaks data => use Postgres **Row-Level Security** or a mandatory global scope, and start every unique/index with `tenant_id`. 2) **Schema per tenant**: better isolation, but migrating 5,000 schemas hurts. 3) **Database per tenant**: strongest isolation, easy per-customer restore and data residency for enterprise, but expensive and operationally complex. In practice: shared for most + dedicated DBs for enterprise.',
        ),
        level: 'advanced',
        kind: 'system-design',
        code: { lang: 'sql', code: `ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON invoices
  USING (tenant_id = current_setting('app.tenant_id')::bigint);
-- per request: SET LOCAL app.tenant_id = '42';` },
        followUps: [t('إزاي تتعامل مع noisy neighbor في الـ shared model؟', 'How do you handle a noisy neighbor in the shared model?')],
        mistakes: [t('`UNIQUE(email)` global بدل `UNIQUE(tenant_id, email)`', 'A global `UNIQUE(email)` instead of `UNIQUE(tenant_id, email)`')],
      },
      {
        q: t('تخزن الفلوس والتواريخ إزاي؟', 'How do you store money and timestamps?'),
        a: t(
          "**الفلوس**: أبدًا `float`/`double` (0.1 + 0.2 ≠ 0.3). استخدم `numeric(19,4)` أو integer بأصغر وحدة (قروش/cents) + عمود `currency` (ISO 4217). والحسابات (ضرايب، تقسيم) بقواعد تقريب واضحة. **الوقت**: خزّن **UTC** في `timestamptz` (Postgres بيحول ويخزن UTC)، وحوّل للـ timezone بتاعة اليوزر في العرض. استثناء: مواعيد مستقبلية مرتبطة بمكان (اجتماع 9 الصبح بتوقيت القاهرة السنة الجاية) ⇒ خزّن local time + IANA timezone (`Africa/Cairo`) لأن قواعد الـ DST ممكن تتغير. والتواريخ من غير وقت (عيد ميلاد) ⇒ `date`.",
          '**Money**: never `float`/`double` (0.1 + 0.2 != 0.3). Use `numeric(19,4)` or an integer in minor units (piastres/cents) + a `currency` column (ISO 4217). Calculations (tax, splitting) need explicit rounding rules. **Time**: store **UTC** in `timestamptz` (Postgres converts and stores UTC), and convert to the user\'s timezone on display. Exception: future events tied to a place (a 9 AM Cairo meeting next year) => store local time + an IANA timezone (`Africa/Cairo`) because DST rules can change. Dates without time (birthdays) => `date`.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تقسم 100 جنيه على 3 أشخاص من غير ما يضيع قرش؟', 'How do you split 100 EGP among 3 people without losing a piastre?')],
        mistakes: [t('`timestamp without time zone` مع سيرفرات في timezones مختلفة', '`timestamp without time zone` with servers in different timezones')],
      },
      {
        q: t('محتاج تغير اسم عمود في جدول 200 مليون صف من غير downtime. إزاي؟', 'You must rename a column on a 200M-row table with zero downtime. How?'),
        a: t(
          "**Expand / contract** (parallel change) لأن الكود القديم والجديد بيشتغلوا مع بعض أثناء الـ deploy: 1) **Expand**: ضيف العمود الجديد nullable (عملية metadata سريعة). 2) Deploy كود بيكتب في **الاتنين**. 3) **Backfill** على batches صغيرة (مثلا 10k صف مع pause) عشان ماتقفلش الجدول ولا تبوظ الـ replication. 4) Deploy كود بيقرا من الجديد. 5) **Contract**: وقف الكتابة في القديم، وبعد فترة امسحه. كل خطوة migration منفصلة وقابلة للـ rollback. نفس المبدأ لأي breaking change. وخلي بالك: `ADD COLUMN ... DEFAULT` بقى سريع في Postgres 11+، بس `ALTER COLUMN TYPE` لسه بيعمل rewrite للجدول.",
          '**Expand / contract** (parallel change), because old and new code run side by side during deploys: 1) **Expand**: add the new column as nullable (a fast metadata change). 2) Deploy code that writes to **both**. 3) **Backfill** in small batches (e.g. 10k rows with pauses) so you do not lock the table or swamp replication. 4) Deploy code that reads the new column. 5) **Contract**: stop writing the old one and later drop it. Each step is a separate, reversible migration. The same principle applies to any breaking change. Note: `ADD COLUMN ... DEFAULT` is fast since Postgres 11, but `ALTER COLUMN TYPE` still rewrites the table.',
        ),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إزاي تضيف `NOT NULL` لعمود موجود من غير lock طويل؟', 'How do you add `NOT NULL` to an existing column without a long lock?')],
        mistakes: [t('`RENAME COLUMN` في نفس الـ deploy مع الكود الجديد فالـ pods القديمة تقع', '`RENAME COLUMN` in the same deploy as new code, crashing old pods')],
      },
      {
        q: t('محتاج تخزن attributes مختلفة لكل نوع منتج (موبايلات ليها RAM، هدوم ليها مقاس). تعمل إيه؟', 'You must store different attributes per product type (phones have RAM, clothes have size). What do you do?'),
        a: t(
          "اختيارات: 1) **EAV** (`attributes(product_id, key, value)`): مرن بس الـ queries بشعة، مفيش types ولا constraints — تجنبه غالبًا. 2) **جدول لكل نوع** (class table inheritance): types و constraints قوية، بس نوع جديد = migration. 3) **JSONB column** مع الأعمدة المشتركة (name، price) كأعمدة عادية: مرن، يدعم GIN indexes و `CHECK` بسيط، وده الحل العملي الأشهر حاليًا. 4) Document DB لو الكاتالوج كله كده. القرار حسب: هل الـ attributes بيتعمل عليها filter/search كتير؟ (ساعتها ممكن search engine زي Elasticsearch للـ faceting).",
          'Options: 1) **EAV** (`attributes(product_id, key, value)`): flexible but ugly queries, no types or constraints — usually avoid. 2) **A table per type** (class table inheritance): strong types and constraints, but each new type = a migration. 3) **A JSONB column** alongside shared columns (name, price) as normal columns: flexible, supports GIN indexes and simple `CHECK`s — the most popular practical solution today. 4) A document DB if the whole catalog is like this. Decide by: are these attributes heavily filtered/searched? (Then consider a search engine like Elasticsearch for faceting.)',
        ),
        level: 'mid',
        kind: 'system-design',
        code: { lang: 'sql', code: `CREATE TABLE products (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name   text NOT NULL,
  price  numeric(12,2) NOT NULL CHECK (price >= 0),
  type   text NOT NULL,
  attrs  jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX products_attrs_gin ON products USING gin (attrs);
SELECT * FROM products WHERE attrs @> '{"ram_gb": 8}';` },
        followUps: [t('إمتى الـ JSONB بيبقى قرار غلط؟', 'When is JSONB the wrong choice?')],
        mistakes: [t('حط كل حاجة في JSONB حتى الأعمدة اللي بتتعمل عليها joins', 'Putting everything in JSONB, even columns used in joins')],
      },
    ],
    related: ['db-design', 'sql', 'mongodb', 'interview-prep-sql', 'interview-prep-mongodb'],
    realWorld: [
      t('GitLab و Stripe نشروا guidelines للـ zero-downtime migrations مبنية على expand/contract — مرجع ممتاز.', 'GitLab and Stripe published zero-downtime migration guidelines built on expand/contract — excellent references.'),
      t('أغلب تسريبات البيانات بين tenants في SaaS سببها query نسيت `tenant_id` — عشان كده RLS بيتبنى بشكل متزايد.', 'Most cross-tenant leaks in SaaS come from a query forgetting `tenant_id` — which is why RLS adoption keeps growing.'),
    ],
  },
];
export default lessons;
