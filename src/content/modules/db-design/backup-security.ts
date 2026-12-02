import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * db-design module: backup & recovery (RPO/RTO, PITR, restore drills)
 * and database security (least privilege, RLS, encryption, injection).
 */
const lesson: Lesson = {
  id: 'db-design-backup-security',
  title: t('الـ Backup والـ Recovery وأمان الداتابيز', 'Backup, Recovery and Database Security'),
  summary: t(
    'RPO و RTO، الفرق بين logical و physical backups، الـ Point-in-Time Recovery بالـ WAL، اختبار الـ restore، وبعدين الأمان: least privilege، الـ Row-Level Security، التشفير، الـ secrets، الـ SQL injection، والـ auditing.',
    'RPO and RTO, logical versus physical backups, Point-in-Time Recovery with the WAL, restore testing, and then security: least privilege, Row-Level Security, encryption, secrets, SQL injection, and auditing.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('الـ Migrations والـ Backups والأمان', 'Migrations, Backups and Security'),
  prerequisites: ['db-design-scaling'],
  objectives: [
    t('تحدد RPO و RTO وتختار استراتيجية backup بناءً عليهم', 'Define RPO and RTO and choose a backup strategy from them'),
    t('تفرق بين pg_dump و physical backups + WAL archiving', 'Distinguish pg_dump from physical backups with WAL archiving'),
    t('تعمل restore لنقطة زمنية محددة', 'Restore to a specific point in time'),
    t('تطبق least privilege و Row-Level Security', 'Apply least privilege and Row-Level Security'),
    t('تحمي الداتابيز من injection وتسريب الـ secrets', 'Protect the database from injection and leaked secrets'),
  ],
  sections: [
    sec('rpo-rto', t('RPO و RTO', 'RPO and RTO'), [
      p(
        "قبل ما تختار أداة، اسأل الـ business سؤالين: **RPO** (Recovery Point Objective): أقصى داتا مقبول نخسرها؟ (ساعة؟ دقيقة؟ صفر؟). **RTO** (Recovery Time Objective): أقصى وقت مقبول نفضل واقفين فيه؟ الإجابات دي بتحدد التكلفة.",
        "Before choosing tools, ask the business two questions: **RPO** (Recovery Point Objective): how much data loss is acceptable? (An hour? A minute? Zero?) **RTO** (Recovery Time Objective): how long may we be down? These answers determine the cost.",
      ),
      table(
        [t('الاستراتيجية', 'Strategy'), 'RPO', 'RTO', t('ملاحظة', 'Note')],
        [t('pg_dump كل ليلة', 'Nightly pg_dump'), t('لحد 24 ساعة', 'Up to 24 hours'), t('ساعات للداتابيز الكبيرة', 'Hours for large databases'), t('بسيط، مناسب للصغير', 'Simple; fine for small DBs')],
        [t('Base backup + WAL archiving (PITR)', 'Base backup + WAL archiving (PITR)'), t('ثواني إلى دقيقة', 'Seconds to a minute'), t('دقايق لساعة', 'Minutes to an hour'), t('الـ standard في production', 'The production standard')],
        [t('Replica + automatic failover', 'Replica + automatic failover'), t('صفر تقريباً (sync)', 'Near zero (sync)'), t('ثواني', 'Seconds'), t('مش بديل للـ backup', 'Not a backup substitute')],
        [t('Multi-region', 'Multi-region'), t('ثواني', 'Seconds'), t('دقايق', 'Minutes'), t('ضد سقوط region كامل', 'Survives a full region outage')],
      ),
      info(
        "الـ replica بتحميك من موت السيرفر. الـ backup بيحميك من **الأخطاء**: `DELETE` من غير WHERE، migration بايظة، ransomware، أو bug بيبوظ داتا على مدار أسبوع. محتاج الاتنين.",
        "A replica protects you from server death. A backup protects you from **mistakes**: a `DELETE` without WHERE, a broken migration, ransomware, or a bug corrupting data for a week. You need both.",
      ),
    ]),
    sec('backups', t('أنواع الـ Backups', 'Backup types'), [
      h('الـ Logical backup: pg_dump', 'Logical: pg_dump'),
      code('bash', `
        # custom format: compressed, parallel restore, pick tables
        pg_dump -Fc -d shop -f shop_2026-11-30.dump
        # restore into a new database with 4 parallel jobs
        createdb shop_restore
        pg_restore -j 4 -d shop_restore shop_2026-11-30.dump
        # restore a single table only
        pg_restore -d shop_restore -t orders shop_2026-11-30.dump
      `, {
        notes: [
          [2, 'الـ `-Fc` أحسن من plain SQL: مضغوط ويسمح بـ restore جزئي ومتوازي.', '`-Fc` beats plain SQL: compressed and supports partial and parallel restore.'],
          [7, 'مفيد لما جدول واحد بس اتبوظ: ترجعه في داتابيز جانبية وتنسخ الصفوف المطلوبة.', 'Useful when only one table is damaged: restore it to a side database and copy back the needed rows.'],
        ],
      }),
      p(
        "الـ logical backup portable (ممكن ترجعه على نسخة Postgres أحدث) بس بطيء جداً للداتابيز الكبيرة، وبيمثل لحظة واحدة بس.",
        "A logical backup is portable (it can be restored to a newer Postgres version) but very slow for large databases and represents a single moment.",
      ),
      h('الـ Physical backup + WAL: الرجوع لنقطة زمنية (PITR)', 'Physical + WAL: Point-in-Time Recovery'),
      p(
        "كل تغيير في Postgres بيتكتب الأول في الـ WAL. لو عندك **base backup** (نسخة من ملفات الداتا) + كل ملفات الـ WAL من بعدها متأرشفة (في S3 مثلاً)، تقدر ترجع الداتابيز لأي ثانية: \"رجعني للساعة 14:31:59، قبل الـ DELETE الغلط بثانية\".",
        "Every change in Postgres is written to the WAL first. With a **base backup** (a copy of the data files) plus every subsequent WAL file archived (for example to S3), you can restore the database to any second: \"take me back to 14:31:59, one second before the bad DELETE\".",
      ),
      diagram(`
        flowchart LR
          B["Base backup: Sunday 02:00"] --> W1["WAL segments Sun to Wed"]
          W1 --> T["Target: Wed 14:31:59"]
          T -. "stop replay here" .-> X["Wed 14:32:00 bad DELETE"]
      `, t('الـ PITR: ابدأ من الـ base backup واعمل replay للـ WAL لحد اللحظة المطلوبة', 'PITR: start from the base backup and replay WAL up to the target moment')),
      code('ini', `
        # postgresql.conf of the restored server (PostgreSQL 12+)
        restore_command = 'wal-g wal-fetch %f %p'
        recovery_target_time = '2026-11-30 14:31:59+02'
        recovery_target_action = 'promote'
      `, {
        notes: [
          [2, 'أدوات زي WAL-G و pgBackRest بتدير الـ base backups والـ WAL archive على object storage.', 'Tools such as WAL-G and pgBackRest manage base backups and the WAL archive on object storage.'],
          [3, 'الـ replay بيقف عند اللحظة دي بالظبط.', 'Replay stops exactly at this moment.'],
        ],
      }),
      tip(
        "الـ managed databases (RDS، Cloud SQL، Supabase، Neon) بتعمل PITR أوتوماتيك. اعرف الـ retention بتاعها (غالباً 7 أيام) وزوده لو محتاج.",
        "Managed databases (RDS, Cloud SQL, Supabase, Neon) provide PITR automatically. Know their retention (often 7 days) and extend it if needed.",
      ),
    ]),
    sec('restore', t('الـ Backup اللي مااتجربش مش موجود', 'An untested backup does not exist'), [
      ol(
        ["**3-2-1:** 3 نسخ، على نوعين storage، واحدة منهم offsite (account أو region تاني).", "**3-2-1:** 3 copies, on 2 storage types, 1 offsite (another account or region)."],
        ["**Immutable / object lock:** الـ ransomware أو credentials مسروقة ممكن تمسح الـ backups نفسها. خلي النسخ مش قابلة للمسح لمدة معينة.", "**Immutable / object lock:** ransomware or stolen credentials can delete the backups themselves. Make copies undeletable for a retention period."],
        ["**Restore drills:** كل شهر اعمل restore فعلي لسيرفر جديد بشكل أوتوماتيك، شغّل checks (عدد الصفوف، آخر order)، وقيس الوقت. ده الـ RTO الحقيقي.", "**Restore drills:** monthly, automatically restore to a fresh server, run checks (row counts, latest order) and time it. That is your real RTO."],
        ["**Runbook مكتوب:** مين يعمل إيه، الأوامر بالظبط، ومين يقرر. وقت الكارثة مفيش وقت تفكير.", "**A written runbook:** who does what, the exact commands, and who decides. During a disaster there is no time to think."],
        ["**Monitoring:** alert لو الـ backup فشل أو الـ WAL archiving وقف.", "**Monitoring:** alert when a backup fails or WAL archiving stops."],
      ),
      mistake(
        "الـ backups شغالة من سنتين ومحدش جرب restore. يوم الكارثة تكتشف إن الملفات فاضية أو الـ encryption key ضايع.",
        "Backups have run for two years and nobody tested a restore. On disaster day you discover the files are empty or the encryption key is lost.",
      ),
    ]),
    sec('access', t('الأمان: مين يقدر يعمل إيه', 'Security: who can do what'), [
      p(
        "القاعدة الذهبية: **least privilege**. الـ app مش محتاج يكون superuser ولا owner للجداول. لو حصل SQL injection، الضرر بيتحدد بالصلاحيات اللي الـ user ده عنده.",
        "The golden rule: **least privilege**. The app does not need to be a superuser or table owner. If SQL injection happens, the damage is bounded by that user's privileges.",
      ),
      code('sql', `
        -- owner of the schema: used only by migrations
        CREATE ROLE app_owner LOGIN PASSWORD '...';
        -- runtime role: data access only, no DDL
        CREATE ROLE app_rw LOGIN PASSWORD '...';
        GRANT USAGE ON SCHEMA public TO app_rw;
        GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_rw;
        ALTER DEFAULT PRIVILEGES FOR ROLE app_owner IN SCHEMA public
          GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;
        -- analytics / BI: read-only, ideally on a replica
        CREATE ROLE analyst_ro LOGIN PASSWORD '...';
        GRANT SELECT ON orders, products TO analyst_ro;
        REVOKE ALL ON users FROM analyst_ro;
      `, {
        notes: [
          [2, 'الـ migrations بس اللي بتستخدم الـ owner. الـ app نفسه مستحيل يعمل DROP TABLE.', 'Only migrations use the owner. The app itself can never DROP TABLE.'],
          [7, 'الـ default privileges بتخلي الجداول الجديدة تاخد نفس الصلاحيات أوتوماتيك.', 'Default privileges give new tables the same grants automatically.'],
          [12, 'الـ analysts مش محتاجين الـ emails والـ password hashes.', 'Analysts do not need emails and password hashes.'],
        ],
      }),
      h('الـ Row-Level Security (RLS)', 'Row-Level Security (RLS)'),
      p(
        "في SaaS multi-tenant، أخطر bug هو query نسيت `WHERE tenant_id = ?` فعميل يشوف داتا عميل تاني. الـ RLS بيخلي الداتابيز نفسها تضيف الشرط ده لكل query.",
        "In multi-tenant SaaS, the most dangerous bug is a query that forgets `WHERE tenant_id = ?`, letting one customer see another's data. RLS makes the database itself add that condition to every query.",
      ),
      code('sql', `
        ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
        ALTER TABLE invoices FORCE ROW LEVEL SECURITY;

        CREATE POLICY tenant_isolation ON invoices
          USING (tenant_id = current_setting('app.tenant_id')::bigint)
          WITH CHECK (tenant_id = current_setting('app.tenant_id')::bigint);

        -- per request, inside the transaction:
        BEGIN;
        SET LOCAL app.tenant_id = '42';
        SELECT * FROM invoices;   -- only tenant 42 rows, even without WHERE
        COMMIT;
      `, {
        notes: [
          [5, '`USING` بيفلتر القراءة، و `WITH CHECK` بيمنع إنك تكتب صف لـ tenant تاني.', '`USING` filters reads and `WITH CHECK` prevents writing rows for another tenant.'],
          [10, '`SET LOCAL` بيخلي القيمة للـ transaction دي بس، فآمن مع PgBouncer transaction mode.', '`SET LOCAL` scopes the value to this transaction, so it is safe with PgBouncer transaction mode.'],
        ],
      }),
    ]),
    sec('hardening', t('التشفير والـ secrets والـ injection', 'Encryption, secrets and injection'), [
      table(
        [t('الطبقة', 'Layer'), t('إزاي', 'How')],
        [t('In transit', 'In transit'), t('TLS إجباري: `sslmode=verify-full` في الـ connection string', 'Mandatory TLS: `sslmode=verify-full` in the connection string')],
        [t('At rest', 'At rest'), t('تشفير الـ disk والـ backups (الـ managed services بتعمله)', 'Disk and backup encryption (managed services provide it)')],
        [t('Column-level', 'Column-level'), t('تشفير في الـ app لداتا حساسة جداً (رقم قومي)، مع key management', 'App-side encryption for highly sensitive data (national IDs) with key management')],
        [t('Passwords', 'Passwords'), t('مش بتتشفر؛ بتتعمل hash بـ argon2id أو bcrypt', 'Never encrypted; hashed with argon2id or bcrypt')],
        [t('الشبكة', 'Network'), t('الداتابيز في private subnet، مش مكشوفة على الإنترنت', 'Database in a private subnet, never internet-facing')],
      ),
      code('javascript', `
        // SQL injection: never build SQL with string concatenation
        const bad = await db.query(\`SELECT * FROM users WHERE email = '\${email}'\`);
        // email = "' OR 1=1 --"  ->  returns every user

        // parameterized query: the value is sent separately from the SQL text
        const good = await db.query('SELECT id, name FROM users WHERE email = $1', [email]);

        // dynamic identifiers (sort column) cannot be parameters -> allow-list
        const SORTABLE = new Set(['created_at', 'total']);
        const col = SORTABLE.has(req.query.sort) ? req.query.sort : 'created_at';
        await db.query(\`SELECT id FROM orders ORDER BY \${col} DESC LIMIT 20\`);
      `, {
        notes: [
          [3, 'الـ input بيبقى جزء من الـ SQL نفسه. أي حد يقدر يغير معنى الـ query.', 'The input becomes part of the SQL itself; anyone can change the query\'s meaning.'],
          [7, 'الـ parameters بتتبعت منفصلة؛ الداتابيز مستحيل تعاملها كـ code.', 'Parameters travel separately; the database never treats them as code.'],
          [10, 'أسماء الأعمدة مينفعش تبقى parameters، فبنستخدم allow-list.', 'Column names cannot be parameters, so we use an allow-list.'],
        ],
      }),
      ul(
        ["**Secrets:** الـ credentials في secret manager (Vault، AWS Secrets Manager)، مش في الـ repo، ومع rotation.", "**Secrets:** credentials in a secret manager (Vault, AWS Secrets Manager), never in the repo, with rotation."],
        ["**Auditing:** `pgaudit` أو audit tables لعمليات حساسة (مين شاف أو غير داتا عملاء).", "**Auditing:** `pgaudit` or audit tables for sensitive operations (who viewed or changed customer data)."],
        ["**داتا الـ production في dev:** متنسخهاش زي ما هي؛ اعمل masking/anonymization للـ PII.", "**Production data in dev:** never copy it as-is; mask/anonymize PII."],
        ["**Patching:** حدّث الـ minor versions بانتظام؛ فيها security fixes.", "**Patching:** apply minor version updates regularly; they include security fixes."],
      ),
      best(
        "Defense in depth: parameterized queries + least-privilege role + RLS للـ tenants + شبكة خاصة + TLS + backups مشفرة وimmutable + audit. ولا طبقة لوحدها كفاية.",
        "Defense in depth: parameterized queries + a least-privilege role + RLS for tenants + a private network + TLS + encrypted immutable backups + auditing. No single layer is enough.",
      ),
      warn(
        "الـ backups فيها كل الداتا الحساسة. اللي يقدر يوصل للـ bucket بتاع الـ backups يقدر يوصل لكل حاجة؛ احميه زي الداتابيز بالظبط.",
        "Backups contain all your sensitive data. Whoever can reach the backup bucket can reach everything; protect it exactly like the database.",
      ),
      info(
        "تفاصيل الـ authentication والـ OWASP في [[security|موديول الأمان]].",
        "Authentication and OWASP details are in the [[security|Security module]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ business قال "مستحيل نخسر أكتر من دقيقة داتا". ده بيحدد إيه؟', 'The business says "we cannot lose more than one minute of data". What does that define?'),
      options: ['RTO', 'RPO', 'SLA', 'TTL'],
      answer: 1,
      explanation: t('الـ RPO = أقصى داتا مقبول خسارتها، مقاس بالوقت.', 'RPO is the maximum acceptable data loss, measured in time.'),
      difficulty: 'beginner',
    },
    {
      q: t('حد عمل DELETE غلط الساعة 14:32. أنسب طريقة للرجوع؟', 'Someone ran a bad DELETE at 14:32. Best way back?'),
      options: [t('promote replica', 'Promote a replica'), t('PITR لـ 14:31:59', 'PITR to 14:31:59'), t('pg_dump دلوقتي', 'Run pg_dump now'), 'VACUUM'],
      answer: 1,
      explanation: t('الـ replica فيها الـ DELETE كمان. الـ PITR بيرجع لثانية قبله (غالباً في داتابيز جانبية وتنسخ الصفوف).', 'The replica has the DELETE too. PITR restores to a second before it (often into a side database to copy rows back).'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه فايدة RLS في SaaS؟', 'What does RLS give a SaaS app?'),
      options: [t('أداء أعلى', 'Better performance'), t('الداتابيز تفرض عزل الـ tenants حتى لو الكود نسي الشرط', 'The database enforces tenant isolation even if code forgets the filter'), t('تشفير', 'Encryption'), t('backups', 'Backups')],
      answer: 1,
      explanation: t('الـ policy بتتضاف لكل query أوتوماتيك.', 'The policy is applied to every query automatically.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إزاي تعمل ORDER BY بعمود جاي من الـ user بأمان؟', 'How do you safely ORDER BY a user-supplied column?'),
      options: [t('parameter $1', 'A $1 parameter'), t('allow-list من الأعمدة المسموحة', 'An allow-list of permitted columns'), t('escape للنص', 'Escape the string'), t('مينفعش', 'Impossible')],
      answer: 1,
      explanation: t('الـ identifiers مينفعش تبقى parameters، فالـ allow-list هو الحل الآمن.', 'Identifiers cannot be parameters, so an allow-list is the safe approach.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('خطة backup و access لمتجر إلكتروني', 'Backup and access plan for an online store'),
      difficulty: 'advanced',
      requirements: [
        t('RPO دقيقتين و RTO ساعة، والداتابيز 400GB على PostgreSQL.', 'RPO two minutes and RTO one hour, with a 400GB PostgreSQL database.'),
        t('فيه app و migrations و فريق analytics.', 'There is an app, migrations, and an analytics team.'),
        t('اكتب الاستراتيجية والـ roles.', 'Write the strategy and roles.'),
      ],
      solution: {
        lang: 'text',
        code: `Backups
- pgBackRest/WAL-G: weekly full + daily differential base backups to S3 in another account
- continuous WAL archiving (archive_timeout = 60s)  -> RPO <= ~1-2 min
- S3 Object Lock (30 days), encrypted with KMS
- monthly automated restore drill to a fresh instance, timed (must be < 1h), with checks
- alerts: backup failure, archive lag > 2 min
HA
- one sync/quorum standby + automatic failover (Patroni or managed service)
Roles
- app_owner: migrations only (CI pipeline)
- app_rw: SELECT/INSERT/UPDATE/DELETE, no DDL, used by the app
- analyst_ro: SELECT on non-PII tables/views, connected to a read replica
Hardening
- private subnet, sslmode=verify-full, secrets in a secret manager with rotation
- pgaudit on PII tables; masked dumps for staging`,
      },
      explanation: t(
        'الـ WAL archiving كل دقيقة بيحقق الـ RPO، والـ restore drill الشهري بيثبت الـ RTO فعلياً. الـ object lock بيحمي من ransomware. الـ roles المنفصلة بتحدد الضرر لو credentials اتسربت.',
        'WAL archiving every minute meets the RPO, and monthly restore drills prove the RTO. Object lock protects against ransomware. Separate roles bound the damage if credentials leak.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين الـ replication والـ backup؟', 'What is the difference between replication and backup?'),
      a: t(
        'الـ replication نسخة حية متزامنة للـ high availability؛ أي غلطة أو مسح بيتنسخ فوراً. الـ backup نسخ تاريخية تقدر ترجع منها لنقطة قبل الغلطة (PITR). الأول بيحمي من موت hardware، والتاني من الأخطاء والفساد والـ ransomware.',
        'Replication is a live synchronized copy for high availability; any mistake or deletion is copied immediately. Backups are historical copies you can restore to a point before the mistake (PITR). The first protects against hardware death, the second against errors, corruption and ransomware.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('إزاي تمنع tenant يشوف داتا tenant تاني؟', 'How do you prevent one tenant from seeing another tenant\'s data?'),
      a: t(
        'طبقات: tenant_id في كل جدول، repository layer بيضيف الشرط دايماً، RLS في PostgreSQL مع SET LOCAL لكل request كشبكة أمان، tests بتتأكد من العزل، ولعملاء enterprise ممكن schema أو داتابيز منفصلة.',
        'Layers: tenant_id on every table, a repository layer that always adds the filter, PostgreSQL RLS with SET LOCAL per request as a safety net, tests verifying isolation, and for enterprise customers possibly a separate schema or database.',
      ),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('امتى آخر مرة جربت restore؟ ليه السؤال ده مهم؟', 'When did you last test a restore? Why does that question matter?'),
      a: t(
        'لأن الـ backup قيمته في الـ restore بس. الـ restore drills بتكشف ملفات بايظة، keys ضايعة، أو إن الـ restore بياخد 8 ساعات مش ساعة. بفضل drills أوتوماتيك شهرية بتقيس الـ RTO الحقيقي.',
        'Because a backup is only worth its restore. Restore drills reveal corrupt files, lost keys, or that restoring takes 8 hours rather than one. I prefer automated monthly drills that measure the real RTO.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['db-design-scaling', 'db-design-zero-downtime-migrations', 'db-design-transactions-concurrency', 'security', 'infra'],
  realWorld: [
    t('GitLab خسرت 6 ساعات داتا في 2017 لأن أغلب طرق الـ backup كانت مش شغالة فعلاً.', 'GitLab lost 6 hours of data in 2017 because most of its backup methods were not actually working.'),
    t('Supabase بتعتمد على RLS في PostgreSQL كأساس لعزل الداتا.', 'Supabase relies on PostgreSQL RLS as the foundation of data isolation.'),
    t('البنوك والـ fintech مطلوب منها audit logs و encryption بحكم القوانين.', 'Banks and fintechs are required by regulation to keep audit logs and encryption.'),
  ],
};

export default [lesson];
