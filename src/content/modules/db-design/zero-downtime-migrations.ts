import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * db-design module: schema migrations without downtime
 * (expand/contract, lock-safe DDL, backfills).
 */
const lesson: Lesson = {
  id: 'db-design-zero-downtime-migrations',
  title: t('الـ Migrations من غير Downtime', 'Zero-Downtime Migrations'),
  summary: t(
    'إزاي تغير الـ schema على جداول فيها ملايين الصفوف والـ app شغال: الـ locks اللي الـ DDL بياخدها، الـ expand/contract pattern، إضافة columns و constraints و indexes بأمان، الـ backfill على batches، وتغيير اسم عمود من غير ما حاجة تقع.',
    'How to change the schema of tables with millions of rows while the app is running: the locks DDL takes, the expand/contract pattern, safely adding columns, constraints and indexes, batched backfills, and renaming a column without breaking anything.',
  ),
  difficulty: 'advanced',
  minutes: 23,
  group: t('الـ Migrations والـ Backups والأمان', 'Migrations, Backups and Security'),
  prerequisites: ['db-design-transactions-concurrency'],
  objectives: [
    t('تفهم ليه ALTER TABLE ممكن يوقف production', 'Understand why ALTER TABLE can halt production'),
    t('تطبق expand/contract على أي تغيير مش backward-compatible', 'Apply expand/contract to any non-backward-compatible change'),
    t('تضيف indexes و foreign keys و NOT NULL من غير locks طويلة', 'Add indexes, foreign keys and NOT NULL without long locks'),
    t('تعمل backfill على batches بأمان', 'Run safe batched backfills'),
  ],
  sections: [
    sec('problem', t('المشكلة: الـ locks', 'The problem: locks'), [
      p(
        "أغلب أوامر `ALTER TABLE` في PostgreSQL بتاخد `ACCESS EXCLUSIVE` lock: مفيش قراءة ولا كتابة على الجدول لحد ما تخلص. لو الأمر بيعيد كتابة الجدول (rewrite) على 200 مليون صف، ده ممكن ياخد نص ساعة والموقع واقف.",
        "Most `ALTER TABLE` commands in PostgreSQL take an `ACCESS EXCLUSIVE` lock: no reads or writes on the table until they finish. If the command rewrites a 200-million-row table, that can take half an hour with the site down.",
      ),
      p(
        "والأخبث: حتى الأمر السريع ممكن يوقع الدنيا. لو فيه query طويلة شغالة على الجدول، الـ ALTER بيستنى في الـ lock queue، **وكل الـ queries اللي بعده بتستنى وراه**. في ثواني الـ connection pool بيخلص.",
        "Worse: even a fast command can take everything down. If a long query is running on the table, the ALTER waits in the lock queue, **and every query behind it waits too**. Within seconds the connection pool is exhausted.",
      ),
      diagram(`
        sequenceDiagram
          participant R as Long report query
          participant M as ALTER TABLE
          participant A as App queries
          R->>R: holds ACCESS SHARE for 60s
          M->>M: waits for ACCESS EXCLUSIVE
          A->>A: SELECTs queue behind the ALTER
          Note over A: pool exhausted, site down
      `, t('الـ lock queue: الـ ALTER المستني بيقفل الكل وراه', 'The lock queue: a waiting ALTER blocks everyone behind it')),
      code('sql', `
        -- always set a lock timeout for migrations: fail fast, retry later
        SET lock_timeout = '3s';
        SET statement_timeout = '15min';
        ALTER TABLE orders ADD COLUMN notes text;
      `, {
        notes: [
          [2, 'لو مقدرش ياخد الـ lock في 3 ثواني يفشل بدل ما يقفل الموقع. الـ migration tool يعيد بعدين.', 'If the lock is not acquired within 3 seconds it fails instead of blocking the site. The migration tool retries later.'],
        ],
      }),
    ]),
    sec('safe-unsafe', t('عمليات آمنة وعمليات خطيرة', 'Safe and dangerous operations'), [
      table(
        [t('العملية', 'Operation'), t('الخطر', 'Risk'), t('البديل الآمن', 'Safe alternative')],
        [t('إضافة عمود nullable', 'Add a nullable column'), t('آمن (metadata بس)', 'Safe (metadata only)'), '-'],
        [t('إضافة عمود بـ DEFAULT ثابت', 'Add a column with a constant DEFAULT'), t('آمن من PostgreSQL 11', 'Safe since PostgreSQL 11'), t('على النسخ الأقدم: add ثم default ثم backfill', 'On older versions: add, then default, then backfill')],
        ['`CREATE INDEX`', t('بيمنع الكتابة طول البناء', 'Blocks writes during the build'), '`CREATE INDEX CONCURRENTLY`'],
        [t('إضافة foreign key', 'Add a foreign key'), t('بيفحص كل الصفوف وهو قافل', 'Validates all rows while locked'), t('`NOT VALID` ثم `VALIDATE CONSTRAINT`', '`NOT VALID` then `VALIDATE CONSTRAINT`')],
        ['`SET NOT NULL`', t('full scan وهو قافل', 'Full scan while locked'), t('CHECK NOT VALID → VALIDATE → SET NOT NULL (12+)', 'CHECK NOT VALID → VALIDATE → SET NOT NULL (12+)')],
        [t('تغيير نوع العمود', 'Change a column type'), t('rewrite للجدول كله غالباً', 'Usually a full table rewrite'), t('عمود جديد + expand/contract', 'A new column + expand/contract')],
        [t('rename عمود أو جدول', 'Rename a column or table'), t('سريع بس الكود القديم هيقع', 'Fast, but old code breaks'), 'expand/contract'],
        [t('مسح عمود', 'Drop a column'), t('سريع بس الكود القديم ممكن يقع', 'Fast, but old code may break'), t('شيله من الكود الأول، بعدين امسحه', 'Remove it from code first, then drop')],
      ),
      code('sql', `
        -- foreign key without a long lock
        ALTER TABLE orders ADD CONSTRAINT orders_customer_fk
          FOREIGN KEY (customer_id) REFERENCES customers(id) NOT VALID;   -- instant, enforced for new rows
        ALTER TABLE orders VALIDATE CONSTRAINT orders_customer_fk;          -- scans, but allows reads/writes

        -- NOT NULL without a long lock (PostgreSQL 12+)
        ALTER TABLE orders ADD CONSTRAINT orders_currency_nn CHECK (currency IS NOT NULL) NOT VALID;
        ALTER TABLE orders VALIDATE CONSTRAINT orders_currency_nn;
        ALTER TABLE orders ALTER COLUMN currency SET NOT NULL;               -- uses the validated CHECK, no scan
        ALTER TABLE orders DROP CONSTRAINT orders_currency_nn;
      `, {
        notes: [
          [3, '`NOT VALID` بيطبق الـ constraint على الصفوف الجديدة فوراً من غير ما يفحص القديم.', '`NOT VALID` applies the constraint to new rows immediately without checking existing ones.'],
          [4, '`VALIDATE` بياخد lock أخف (`SHARE UPDATE EXCLUSIVE`) فالـ app شغال عادي.', '`VALIDATE` takes a lighter lock (`SHARE UPDATE EXCLUSIVE`) so the app keeps running.'],
          [9, 'Postgres بيعرف إن الـ CHECK المتحقق منه بيضمن مفيش NULL فمش بيعمل scan.', 'Postgres knows the validated CHECK guarantees no NULLs, so it skips the scan.'],
        ],
      }),
      warn(
        "`CREATE INDEX CONCURRENTLY` مينفعش جوه transaction، ولو فشل بيسيب index `INVALID` لازم تمسحه وتعيد. كتير من الـ migration tools بتلف كل migration في transaction، فلازم تقفل ده للـ migration دي (مثلاً `disable_ddl_transaction!` في Rails أو `withoutTransaction` في بعض الأدوات).",
        "`CREATE INDEX CONCURRENTLY` cannot run inside a transaction, and if it fails it leaves an `INVALID` index you must drop and retry. Many migration tools wrap each migration in a transaction, so disable that for this migration (for example `disable_ddl_transaction!` in Rails or a `withoutTransaction` option in other tools).",
      ),
    ]),
    sec('expand-contract', t('الـ Expand / Contract pattern', 'The expand/contract pattern'), [
      p(
        "وقت الـ deploy، النسخة القديمة والجديدة من الكود شغالين مع بعض (rolling deploy)، والـ schema لازم تخدم الاتنين. القاعدة: **أي تغيير مش backward-compatible يتقسم لكذا deploy**. مثال: تغيير `users.name` لـ `full_name`.",
        "During a deploy, old and new code run side by side (rolling deploy), and the schema must serve both. The rule: **split every non-backward-compatible change into several deploys**. Example: renaming `users.name` to `full_name`.",
      ),
      diagram(t(`
        flowchart LR
          A["1. Expand: ضيف full_name"] --> B["2. Dual write: الكود يكتب في الاتنين"]
          B --> C["3. Backfill: انسخ القديم"]
          C --> D["4. Switch reads: اقرا من full_name"]
          D --> E["5. Stop writing name"]
          E --> F["6. Contract: امسح name"]
      `, `
        flowchart LR
          A["1. Expand: add full_name"] --> B["2. Dual write: code writes both"]
          B --> C["3. Backfill: copy old rows"]
          C --> D["4. Switch reads to full_name"]
          D --> E["5. Stop writing name"]
          E --> F["6. Contract: drop name"]
      `), t('كل خطوة deploy مستقل وممكن ترجع فيه', 'Each step is an independent, reversible deploy')),
      ol(
        ["**Expand:** `ALTER TABLE users ADD COLUMN full_name text;` (nullable، لحظي).", "**Expand:** `ALTER TABLE users ADD COLUMN full_name text;` (nullable, instant)."],
        ["**Dual write:** deploy كود بيكتب في `name` و `full_name` مع بعض.", "**Dual write:** deploy code that writes both `name` and `full_name`."],
        ["**Backfill:** انسخ `name` لـ `full_name` للصفوف القديمة على batches.", "**Backfill:** copy `name` into `full_name` for old rows in batches."],
        ["**Switch reads:** deploy كود بيقرا من `full_name`. اتأكد من الـ metrics.", "**Switch reads:** deploy code that reads `full_name`. Check metrics."],
        ["**Stop old writes:** شيل أي استخدام لـ `name` من الكود.", "**Stop old writes:** remove every use of `name` from code."],
        ["**Contract:** بعد ما تتأكد إن مفيش نسخة قديمة شغالة، `DROP COLUMN name`.", "**Contract:** once no old version is running, `DROP COLUMN name`."],
      ),
      tip(
        "لو مش قادر تعمل dual write في كل مكان (scripts كتير بتكتب)، trigger مؤقت يسنكرن العمودين بيحل المشكلة لحد الـ contract.",
        "If dual writes cannot be added everywhere (many scripts write), a temporary trigger syncing both columns bridges the gap until the contract step.",
      ),
    ]),
    sec('backfill', t('الـ Backfill الآمن', 'Safe backfills'), [
      p(
        "`UPDATE users SET full_name = name;` على 50 مليون صف = transaction واحدة ضخمة: locks على كل الصفوف، WAL بالـ gigabytes، الـ replicas تتأخر، ولو فشلت في النص كله يترجع. الحل: batches صغيرة، كل batch transaction لوحدها، مع استراحة.",
        "`UPDATE users SET full_name = name;` on 50 million rows is one giant transaction: row locks everywhere, gigabytes of WAL, lagging replicas, and a full rollback if it fails midway. The fix: small batches, each in its own transaction, with pauses.",
      ),
      code('typescript', `
        async function backfillFullName() {
          let lastId = 0;
          for (;;) {
            const { rows } = await pool.query(\`
              WITH batch AS (
                SELECT id FROM users
                WHERE id > $1 AND full_name IS NULL
                ORDER BY id LIMIT 5000
              )
              UPDATE users u SET full_name = u.name
              FROM batch WHERE u.id = batch.id
              RETURNING u.id\`, [lastId]);
            if (rows.length === 0) break;
            lastId = Math.max(...rows.map((r) => r.id));
            await waitForReplicaLag({ maxSeconds: 2 });
            await sleep(100);
          }
        }
      `, {
        notes: [
          [7, 'keyset على `id` بدل OFFSET، و `full_name IS NULL` بيخلي الـ job ينفع يتعاد لو وقف (idempotent).', 'Keyset on `id` instead of OFFSET, and `full_name IS NULL` makes the job resumable (idempotent).'],
          [15, 'لو الـ replicas متأخرة استنى؛ متخليش الـ backfill يبوظ القراءات.', 'If replicas lag, wait; do not let the backfill degrade reads.'],
        ],
      }),
      best(
        "افصل الـ schema migrations (سريعة، في الـ deploy pipeline) عن الـ data migrations (backfills طويلة، كـ background job قابل للإيقاف والاستكمال ومراقب).",
        "Separate schema migrations (fast, in the deploy pipeline) from data migrations (long backfills, run as a pausable, resumable, monitored background job).",
      ),
    ]),
    sec('process', t('الـ Process والأدوات', 'Process and tooling'), [
      ul(
        ["**Migrations في الـ version control** ومترقمة (Prisma Migrate، Laravel migrations، Flyway، Knex). مفيش تعديل يدوي على production.", "**Migrations in version control**, numbered (Prisma Migrate, Laravel migrations, Flyway, Knex). No manual changes in production."],
        ["**Linting:** أدوات زي `squawk` (Postgres) أو `strong_migrations` (Rails) بتكتشف العمليات الخطيرة في الـ PR.", "**Linting:** tools such as `squawk` (Postgres) or `strong_migrations` (Rails) catch dangerous operations in the PR."],
        ["**جرب على نسخة بحجم production** وقيس الوقت والـ locks.", "**Test on a production-sized copy** and measure time and locks."],
        ["**Rollback plan:** كل خطوة في expand/contract ليها رجوع. الـ DROP هو الخطوة الوحيدة اللي مفيهاش رجوع، فبتيجي آخر حاجة وبعد فترة.", "**Rollback plan:** every expand/contract step is reversible. DROP is the only irreversible step, so it comes last and after a waiting period."],
        ["**الجداول الضخمة جداً:** أدوات زي `pg_repack` أو `gh-ost`/`pt-online-schema-change` (MySQL) بتعمل نسخة من الجدول وتبدل في الآخر.", "**Very large tables:** tools such as `pg_repack` or `gh-ost`/`pt-online-schema-change` (MySQL) build a shadow copy and swap at the end."],
      ),
      mistake(
        "تعمل migration بتمسح عمود وفي نفس الـ deploy الكود اللي بطّل يستخدمه. أثناء الـ rolling deploy، الـ pods القديمة لسه بتعمل `SELECT name` وهتقع.",
        "Dropping a column in the same deploy as the code that stops using it. During the rolling deploy, old pods still run `SELECT name` and crash.",
      ),
      mistake(
        "الـ ORM بيعمل `SELECT *` مع prepared statements مكاشة؛ بعد إضافة أو مسح عمود ممكن تظهر errors زي `cached plan must not change result type`. اختار الأعمدة صراحة أو اعمل restart مرتب.",
        "An ORM issuing `SELECT *` with cached prepared statements may raise errors like `cached plan must not change result type` after adding or dropping a column. Select columns explicitly or perform an orderly restart.",
      ),
      info(
        "MongoDB مفيهوش DDL locks بنفس الشكل، لكن نفس الفكرة بتنطبق: `schemaVersion`، الكود يقرا الشكلين، و backfill على batches. شوف [[db-design-document-modeling]].",
        "MongoDB has no DDL locks of this kind, but the same idea applies: `schemaVersion`, code reading both shapes, and batched backfills. See [[db-design-document-modeling]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه ALTER TABLE سريع ممكن يوقف الموقع؟', 'Why can a fast ALTER TABLE take the site down?'),
      options: [t('لأنه بيمسح الداتا', 'It deletes data'), t('بيستنى lock ورا query طويلة وكل الـ queries تستنى وراه', 'It waits for a lock behind a long query and all queries queue behind it'), t('بيعمل restart', 'It restarts the server'), t('بيقفل الـ replicas', 'It shuts down replicas')],
      answer: 1,
      explanation: t('الـ lock queue: الحل `lock_timeout` قصير و retry.', 'The lock queue: the fix is a short `lock_timeout` and retries.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أول خطوة لتغيير اسم عمود من غير downtime؟', 'First step to rename a column without downtime?'),
      options: ['`RENAME COLUMN`', t('إضافة العمود الجديد', 'Add the new column'), t('مسح العمود القديم', 'Drop the old column'), t('وقف الـ app', 'Stop the app')],
      answer: 1,
      explanation: t('Expand الأول، وبعدين dual write و backfill و switch و contract.', 'Expand first, then dual write, backfill, switch and contract.'),
      difficulty: 'beginner',
    },
    {
      q: t('إزاي تضيف foreign key على جدول ضخم بأمان؟', 'How do you safely add a foreign key to a huge table?'),
      options: [t('ADD CONSTRAINT عادي', 'A plain ADD CONSTRAINT'), t('`NOT VALID` ثم `VALIDATE CONSTRAINT`', '`NOT VALID` then `VALIDATE CONSTRAINT`'), t('من الكود بس', 'In code only'), t('بـ trigger', 'With a trigger')],
      answer: 1,
      explanation: t('الإضافة لحظية والـ validation بتاخد lock خفيف.', 'Adding is instant and validation takes a lighter lock.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه الـ backfill على batches؟', 'Why backfill in batches?'),
      options: [t('عشان أسرع إجمالاً', 'It is faster overall'), t('transactions صغيرة: locks أقل، WAL أقل، والـ replicas متتأخرش، ويتعاد بسهولة', 'Small transactions: fewer locks, less WAL, no replica lag, easy to resume'), t('عشان الـ ORM', 'For the ORM'), t('مش ضروري', 'It is not necessary')],
      answer: 1,
      explanation: t('UPDATE واحد ضخم بيضر الـ production بأكتر من طريقة.', 'One giant UPDATE harms production in several ways.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('غيّر نوع عمود price من integer لـ numeric', 'Change price from integer to numeric'),
      difficulty: 'advanced',
      requirements: [
        t('جدول `products` فيه 80 مليون صف و `price integer` (بالجنيه).', 'Table `products` has 80 million rows and `price integer` (in pounds).'),
        t('عايزين `price numeric(12,2)` من غير downtime.', 'We need `price numeric(12,2)` with no downtime.'),
        t('اكتب الخطوات والـ SQL لكل deploy.', 'Write the steps and SQL for each deploy.'),
      ],
      solution: {
        lang: 'sql',
        code: `-- Deploy 1 (expand)
SET lock_timeout = '3s';
ALTER TABLE products ADD COLUMN price_v2 numeric(12,2);
-- + sync trigger so every write keeps both columns aligned
CREATE FUNCTION sync_price() RETURNS trigger AS $$
BEGIN NEW.price_v2 := NEW.price; RETURN NEW; END $$ LANGUAGE plpgsql;
CREATE TRIGGER products_sync_price BEFORE INSERT OR UPDATE OF price ON products
  FOR EACH ROW EXECUTE FUNCTION sync_price();
-- Background job: batched backfill
--   UPDATE products SET price_v2 = price WHERE id BETWEEN $1 AND $2 AND price_v2 IS NULL;
-- Deploy 2: app reads price_v2 and writes price_v2 (+ price)
-- Deploy 3: app stops using price; drop trigger
DROP TRIGGER products_sync_price ON products;
-- Deploy 4 (contract, days later)
ALTER TABLE products DROP COLUMN price;
-- optional: rename price_v2 -> price via another expand/contract, or keep price_v2 behind an ORM mapping`,
      },
      explanation: t(
        'الـ ALTER TYPE المباشر بيعمل rewrite للـ 80 مليون صف وهو قافل. العمود الجديد + trigger + backfill بيخلي كل خطوة سريعة وقابلة للرجوع. الـ rename النهائي اختياري: ممكن الـ ORM يعمل mapping للاسم.',
        'A direct ALTER TYPE rewrites 80 million rows under lock. A new column + trigger + backfill keeps each step fast and reversible. The final rename is optional: the ORM can map the column name.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تعمل rename لعمود في production من غير downtime؟', 'How do you rename a column in production without downtime?'),
      a: t(
        'Expand/contract: أضيف العمود الجديد، الكود يكتب في الاتنين (أو trigger)، backfill على batches، أحول القراءة للجديد، أبطّل أكتب في القديم، وبعد ما كل النسخ القديمة تختفي أمسح القديم. كل خطوة deploy مستقل وليه rollback.',
        'Expand/contract: add the new column, have code write both (or use a trigger), backfill in batches, switch reads to the new column, stop writing the old one, and once no old versions run, drop it. Each step is an independent deploy with a rollback.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إيه المخاطر في إضافة index على جدول كبير وإزاي تتجنبها؟', 'What are the risks of adding an index to a large table and how do you avoid them?'),
      a: t(
        '`CREATE INDEX` العادي بيمنع الكتابة طول البناء. بستخدم `CONCURRENTLY` برة الـ transaction، ومع `lock_timeout`، وبراقب لو فشل وساب index INVALID أمسحه وأعيد. وبتأكد إن الـ disk يكفي وإن الـ replicas مش هتتأخر جامد.',
        'A plain `CREATE INDEX` blocks writes during the build. I use `CONCURRENTLY` outside a transaction with a `lock_timeout`, and if it fails leaving an INVALID index I drop and retry. I also check disk space and replica lag.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('migration وقعت production. إيه اللي حصل غالباً وإيه الـ process اللي يمنع ده؟', 'A migration took production down. What likely happened and what process prevents it?'),
      a: t(
        'غالباً ALTER بيعمل rewrite أو مستني lock ورا query طويلة، أو drop لعمود الكود القديم لسه بيستخدمه. الوقاية: lock_timeout و statement_timeout في كل migration، linter زي squawk في الـ CI، تجربة على نسخة بحجم production، expand/contract، و backfills كـ jobs منفصلة.',
        'Usually an ALTER that rewrote the table or waited on a lock behind a long query, or a dropped column still used by old code. Prevention: lock_timeout and statement_timeout in every migration, a linter like squawk in CI, testing on a production-sized copy, expand/contract, and backfills as separate jobs.',
      ),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['db-design-transactions-concurrency', 'db-design-relational-modeling', 'db-design-backup-security', 'infra'],
  realWorld: [
    t('GitHub بنت gh-ost عشان تغير schemas جداول MySQL ضخمة أونلاين.', 'GitHub built gh-ost to change huge MySQL table schemas online.'),
    t('Stripe بتوصف الـ expand/contract كأساس لكل تغيير في الداتا.', 'Stripe describes expand/contract as the basis of every data change.'),
    t('Rails فيه gem اسمها strong_migrations بتمنع العمليات الخطيرة في الـ code review.', 'Rails has the strong_migrations gem that blocks dangerous operations at code review time.'),
  ],
};

export default [lesson];
