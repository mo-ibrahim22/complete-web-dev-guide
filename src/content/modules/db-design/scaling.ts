import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * db-design module: scaling a database: replication, read replicas,
 * partitioning and sharding.
 */
const lesson: Lesson = {
  id: 'db-design-scaling',
  title: t('الـ Replication والـ Partitioning والـ Sharding', 'Replication, Partitioning and Sharding'),
  summary: t(
    'إزاي الداتابيز تكبر: vertical scaling، الـ replication (sync و async) والـ read replicas ومشكلة الـ replication lag، الـ partitioning جوه سيرفر واحد، والـ sharding على كذا سيرفر واختيار الـ shard key.',
    'How a database scales: vertical scaling, replication (sync and async), read replicas and replication lag, partitioning within one server, and sharding across servers with shard key selection.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('التوسع', 'Scaling'),
  prerequisites: ['db-design-indexing-strategies', 'db-design-transactions-concurrency'],
  objectives: [
    t('ترتب خطوات التوسع من الأرخص للأعقد', 'Order scaling steps from cheapest to most complex'),
    t('تفهم الـ replication وتتعامل مع الـ replication lag', 'Understand replication and handle replication lag'),
    t('تعمل declarative partitioning في PostgreSQL', 'Use declarative partitioning in PostgreSQL'),
    t('تختار shard key كويس وتعرف تمن الـ sharding', 'Choose a good shard key and know the cost of sharding'),
  ],
  sections: [
    sec('ladder', t('سلم التوسع', 'The scaling ladder'), [
      p(
        "أغلب الشركات مش محتاجة sharding. قبل ما تقسم الداتابيز، اطلع السلم ده درجة درجة؛ كل درجة أرخص وأبسط من اللي بعدها.",
        "Most companies never need sharding. Before splitting the database, climb this ladder one rung at a time; each rung is cheaper and simpler than the next.",
      ),
      ol(
        ["**Optimize:** indexes وqueries صح ([[db-design-query-optimization]]). غالباً ده بيحل 80% من المشاكل.", "**Optimize:** correct indexes and queries ([[db-design-query-optimization]]). This often solves 80% of problems."],
        ["**Cache + connection pooling:** خفف الحمل المتكرر ([[db-design-pooling-caching]]).", "**Cache + connection pooling:** remove repetitive load ([[db-design-pooling-caching]])."],
        ["**Vertical scaling:** سيرفر أكبر (RAM و NVMe). سيرفر واحد حديث بيشيل terabytes وعشرات الآلاف من الـ queries في الثانية.", "**Vertical scaling:** a bigger server (RAM and NVMe). One modern server handles terabytes and tens of thousands of queries per second."],
        ["**Read replicas:** وزّع القراءة.", "**Read replicas:** distribute reads."],
        ["**Partitioning:** قسم الجداول الضخمة جوه نفس السيرفر.", "**Partitioning:** split huge tables within the same server."],
        ["**Functional split:** كل service ليها داتابيز (orders لوحدها، analytics لوحدها).", "**Functional split:** each service gets its own database (orders separate, analytics separate)."],
        ["**Sharding:** وزّع الكتابة والداتا على كذا سيرفر. آخر حل.", "**Sharding:** distribute writes and data across servers. The last resort."],
      ),
    ]),
    sec('replication', t('الـ Replication', 'Replication'), [
      p(
        "الـ primary بيستقبل كل الكتابات، وبيبعت التغييرات (الـ WAL في Postgres، الـ binlog في MySQL، الـ oplog في MongoDB) للـ replicas اللي بتطبقها. الفوايد: high availability (لو الـ primary وقع replica تبقى primary)، توزيع القراءة، و backups من replica من غير ما تضغط على الـ primary.",
        "The primary accepts all writes and ships changes (the WAL in Postgres, the binlog in MySQL, the oplog in MongoDB) to replicas that apply them. Benefits: high availability (a replica is promoted if the primary fails), read distribution, and backups taken from a replica without loading the primary.",
      ),
      diagram(`
        flowchart LR
          App["App"] -- "writes" --> P[("Primary")]
          App -- "reads" --> R1[("Replica 1")]
          App -- "reads" --> R2[("Replica 2")]
          P -- "WAL stream" --> R1
          P -- "WAL stream" --> R2
      `, t('Primary + read replicas', 'Primary plus read replicas')),
      table(
        [t('النوع', 'Type'), t('إزاي', 'How'), t('ميزة', 'Pro'), t('عيب', 'Con')],
        [t('Asynchronous', 'Asynchronous'), t('الـ primary يرد OK فوراً ويبعت بعدين', 'Primary acknowledges immediately and ships later'), t('سريع', 'Fast'), t('لو وقع ممكن آخر ثواني تضيع، والـ replicas متأخرة', 'Last seconds may be lost on crash; replicas lag')],
        [t('Synchronous', 'Synchronous'), t('يستنى replica تأكد قبل الـ OK', 'Waits for a replica to confirm before acknowledging'), t('مفيش data loss', 'No data loss'), t('latency أعلى، ولو الـ replica وقعت الكتابة تقف', 'Higher latency; writes stall if the replica is down')],
        [t('Semi-sync / quorum', 'Semi-sync / quorum'), t('يستنى N من M', 'Waits for N of M'), t('توازن', 'Balance'), t('إعداد أعقد', 'More setup')],
      ),
      h('مشكلة الـ Replication lag', 'The replication lag problem'),
      p(
        "المستخدم غير اسمه (كتابة على الـ primary)، والصفحة اتعملها reload وقرت من replica متأخرة 300ms، فشاف الاسم القديم. فاكر إن التعديل ماتحفظش ويعيد. ده انتهاك لـ **read-your-writes consistency**.",
        "A user renames themselves (write to the primary), the page reloads and reads from a replica that is 300ms behind, showing the old name. They think the change was not saved and retry. This violates **read-your-writes consistency**.",
      ),
      ul(
        ["اقرا من الـ primary لبيانات المستخدم نفسه بعد ما يكتب (مثلاً أول 5 ثواني بعد أي write، بـ flag في الـ session).", "Read the user's own data from the primary right after they write (for example for 5 seconds after any write, via a session flag)."],
        ["خلي الـ replicas للقراءات اللي تقبل تأخير: listings، search، reports.", "Use replicas for reads that tolerate delay: listings, search, reports."],
        ["راقب الـ lag (`pg_stat_replication`، `replay_lag`) واشيل الـ replica من الـ pool لو اتأخرت كتير.", "Monitor lag (`pg_stat_replication`, `replay_lag`) and remove a replica from the pool when it falls too far behind."],
      ),
      code('typescript', `
        // route reads: primary for "my data right after a write", replicas otherwise
        function dbFor(req: Request, kind: 'read' | 'write') {
          if (kind === 'write') return primary;
          const lastWrite = req.session.lastWriteAt ?? 0;
          return Date.now() - lastWrite < 5_000 ? primary : pickReplica();
        }
      `),
      warn(
        "الـ replication مش backup. لو حد عمل `DELETE FROM orders` من غير WHERE، المسح هيتنسخ لكل الـ replicas في ميلي ثانية. شوف [[db-design-backup-security]].",
        "Replication is not a backup. If someone runs `DELETE FROM orders` without a WHERE, the deletion replicates to every replica within milliseconds. See [[db-design-backup-security]].",
      ),
    ]),
    sec('partitioning', t('الـ Partitioning', 'Partitioning'), [
      p(
        "جدول `events` فيه 3 مليار صف. الـ partitioning بيقسمه لجداول أصغر (partition لكل شهر) **جوه نفس السيرفر**، والـ app شايفه جدول واحد. الـ query اللي فيها شرط على التاريخ بتقرا الـ partitions المطلوبة بس (**partition pruning**)، ومسح داتا شهر قديم بقى `DROP` لحظي بدل `DELETE` لمليار صف.",
        "An `events` table has 3 billion rows. Partitioning splits it into smaller tables (one per month) **on the same server**, while the app still sees one table. Queries with a date predicate read only the relevant partitions (**partition pruning**), and removing an old month becomes an instant `DROP` instead of deleting a billion rows.",
      ),
      code('sql', `
        CREATE TABLE events (
          id bigint GENERATED ALWAYS AS IDENTITY,
          user_id bigint NOT NULL,
          type text NOT NULL,
          created_at timestamptz NOT NULL,
          PRIMARY KEY (id, created_at)
        ) PARTITION BY RANGE (created_at);

        CREATE TABLE events_2026_11 PARTITION OF events
          FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
        CREATE TABLE events_2026_12 PARTITION OF events
          FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

        CREATE INDEX ON events (user_id, created_at);  -- created on every partition

        -- retention: detach then drop, instant
        ALTER TABLE events DETACH PARTITION events_2025_11 CONCURRENTLY;
        DROP TABLE events_2025_11;
      `, {
        notes: [
          [6, 'الـ primary key لازم يحتوي على عمود الـ partition key.', 'The primary key must include the partition key column.'],
          [7, 'أنواع تانية: `LIST` (حسب الدولة مثلاً) و `HASH` (توزيع متساوي).', 'Other types: `LIST` (by country, for example) and `HASH` (even spread).'],
          [17, '`DETACH ... CONCURRENTLY` (PostgreSQL 14+) من غير ما يقفل الجدول الأب.', '`DETACH ... CONCURRENTLY` (PostgreSQL 14+) avoids locking the parent table.'],
        ],
      }),
      tip(
        "استخدم `pg_partman` أو cron job يعمل partitions الشهور الجاية مقدماً. insert في تاريخ مالوش partition هيفشل.",
        "Use `pg_partman` or a cron job to create future partitions in advance. An insert for a date without a partition fails.",
      ),
      mistake(
        "تعمل partitioning بعمود مش موجود في أغلب الـ queries. كل query هتعدي على كل الـ partitions وهتبقى أبطأ من الأول.",
        "Partitioning by a column absent from most queries. Every query then scans every partition and gets slower than before.",
      ),
    ]),
    sec('sharding', t('الـ Sharding', 'Sharding'), [
      p(
        "الـ sharding = partitioning على **كذا سيرفر**. كل shard فيه جزء من الداتا وبيستقبل جزء من الكتابات. ده الحل الوحيد لما الكتابة أو حجم الداتا يعدي سيرفر واحد. التمن كبير: الـ joins والـ transactions بين الـ shards صعبة، والـ operations (backup، migrations، rebalancing) بقت مضروبة في عدد الـ shards.",
        "Sharding is partitioning across **multiple servers**. Each shard holds part of the data and receives part of the writes. It is the only answer when writes or data size exceed one server. The cost is high: cross-shard joins and transactions are hard, and operations (backups, migrations, rebalancing) multiply by the number of shards.",
      ),
      diagram(`
        flowchart TB
          App["App"] --> Router["Shard router: hash of tenant_id"]
          Router --> S1[("Shard 1: tenants A-F")]
          Router --> S2[("Shard 2: tenants G-P")]
          Router --> S3[("Shard 3: tenants Q-Z")]
      `),
      table(
        [t('الاستراتيجية', 'Strategy'), t('إزاي', 'How'), t('ميزة', 'Pro'), t('عيب', 'Con')],
        ['Range', t('حسب مدى (تاريخ، id)', 'By range (date, id)'), t('range queries سهلة', 'Easy range queries'), t('hot shard (كل الكتابة الجديدة في آخر shard)', 'Hot shard (all new writes hit the last one)')],
        ['Hash', t('hash(key) % N أو consistent hashing', 'hash(key) % N or consistent hashing'), t('توزيع متساوي', 'Even distribution'), t('range queries بتلف على الكل', 'Range queries hit every shard')],
        ['Directory / lookup', t('جدول بيقول كل key في أنهي shard', 'A table mapping each key to a shard'), t('مرونة ونقل tenants', 'Flexible; tenants can move'), t('الـ lookup نفسه لازم يبقى سريع ومتاح', 'The lookup must be fast and highly available')],
      ),
      h('اختيار الـ Shard key', 'Choosing the shard key'),
      ul(
        ["**High cardinality:** قيم كتير (user_id) مش قليلة (country).", "**High cardinality:** many values (user_id), not few (country)."],
        ["**توزيع متساوي:** مفيش key واحد واخد 40% من الترافيك (عميل ضخم = hot shard).", "**Even distribution:** no single key takes 40% of traffic (one giant customer = a hot shard)."],
        ["**Query isolation:** أغلب الـ queries فيها الـ key، فتروح لـ shard واحد بس. في SaaS، الـ `tenant_id` غالباً هو الاختيار المثالي.", "**Query isolation:** most queries include the key and hit one shard only. In SaaS, `tenant_id` is usually ideal."],
        ["**متغيرش:** تغيير الـ shard key لصف معناه نقله لسيرفر تاني.", "**Immutable:** changing a row's shard key means moving it to another server."],
      ),
      info(
        "مش لازم تبني sharding بإيدك: Citus (extension لـ Postgres)، Vitess (لـ MySQL)، MongoDB sharded clusters، أو داتابيز distributed من الأساس زي CockroachDB و Spanner و YugabyteDB.",
        "You need not hand-roll sharding: Citus (a Postgres extension), Vitess (for MySQL), MongoDB sharded clusters, or natively distributed databases such as CockroachDB, Spanner and YugabyteDB.",
      ),
      table(
        [t('الجانب', 'Aspect'), 'Replication', 'Partitioning', 'Sharding'],
        [t('بيوزع', 'Distributes'), t('القراءة', 'Reads'), t('الداتا جوه سيرفر', 'Data within a server'), t('الداتا والكتابة على سيرفرات', 'Data and writes across servers')],
        [t('نسخ من الداتا', 'Copies of data'), t('كاملة على كل node', 'Full on every node'), t('نسخة واحدة', 'One copy'), t('كل shard جزء (وغالباً كل shard ليه replicas)', 'Each shard a part (usually each with replicas)')],
        [t('التعقيد', 'Complexity'), t('قليل', 'Low'), t('متوسط', 'Medium'), t('عالي جداً', 'Very high')],
      ),
      best(
        "صمم من الأول وكأنك ممكن تعمل shard بعدين: حط `tenant_id` في كل جدول multi-tenant، وخلي الـ queries دايماً فيها الـ tenant، واستخدم IDs مش معتمدة على sequence واحد (UUIDv7). ده رخيص النهارده ويوفر شهور بعدين.",
        "Design as if you might shard later: put `tenant_id` on every multi-tenant table, always include the tenant in queries, and use IDs not tied to a single sequence (UUIDv7). It is cheap today and saves months later.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('المستخدم عدّل بروفايله وبعد الـ reload شاف القديم. السبب الأرجح؟', 'A user edits their profile and sees the old one after reload. Most likely cause?'),
      options: [t('الـ cache في المتصفح', 'Browser cache'), t('القراءة من replica متأخرة', 'Reading from a lagging replica'), t('Deadlock', 'Deadlock'), t('الـ index بايظ', 'A corrupt index')],
      answer: 1,
      explanation: t('الـ async replication بيخلي الـ replica متأخرة شوية عن الـ primary.', 'Async replication leaves replicas slightly behind the primary.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الفرق الأساسي بين partitioning و sharding؟', 'Main difference between partitioning and sharding?'),
      options: [t('مفيش فرق', 'None'), t('الـ partitioning جوه سيرفر واحد والـ sharding على كذا سيرفر', 'Partitioning is within one server, sharding across servers'), t('الـ sharding للـ NoSQL بس', 'Sharding is NoSQL-only'), t('الـ partitioning بيعمل نسخ', 'Partitioning makes copies')],
      answer: 1,
      explanation: t('الاتنين تقسيم للداتا، بس الـ sharding بيوزعها على أجهزة مختلفة.', 'Both split data, but sharding spreads it across machines.'),
      difficulty: 'beginner',
    },
    {
      q: t('أسوأ shard key لتطبيق SaaS فيه 5000 شركة؟', 'Worst shard key for a SaaS app with 5,000 companies?'),
      options: ['tenant_id', 'hash(tenant_id)', 'country', t('directory بالـ tenant', 'A directory by tenant')],
      answer: 2,
      explanation: t('الـ country قيمه قليلة وتوزيعها مش متساوي فهيعمل hot shards.', 'Country has low cardinality and skewed distribution, causing hot shards.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه الـ replication مش backup؟', 'Why is replication not a backup?'),
      options: [t('لأنه بطيء', 'It is slow'), t('لأن الأخطاء والمسح بيتنسخوا برضه', 'Because mistakes and deletions replicate too'), t('لأنه بيحتاج سيرفر', 'It needs a server'), t('لأنه async', 'It is async')],
      answer: 1,
      explanation: t('الـ replica نسخة حية؛ مفيش رجوع لنقطة زمنية قبل الغلطة.', 'A replica is a live copy; there is no going back to a point before the mistake.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('خطة توسع لجدول audit_logs', 'Scaling plan for an audit_logs table'),
      difficulty: 'advanced',
      requirements: [
        t('الجدول بيزيد 200 مليون صف في الشهر، والـ retention سنة.', 'The table grows 200 million rows a month with one-year retention.'),
        t('الـ queries دايماً بـ tenant_id ومدى زمني.', 'Queries always filter by tenant_id and a time range.'),
        t('المسح الشهري الحالي بـ DELETE بياخد ساعات وبيعمل bloat.', 'The current monthly DELETE takes hours and causes bloat.'),
      ],
      solution: {
        lang: 'sql',
        code: `CREATE TABLE audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY,
  tenant_id bigint NOT NULL,
  action text NOT NULL,
  payload jsonb,
  created_at timestamptz NOT NULL,
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
CREATE INDEX ON audit_logs (tenant_id, created_at DESC);
-- monthly partitions created ahead by pg_partman / cron
-- retention job (monthly):
ALTER TABLE audit_logs DETACH PARTITION audit_logs_2025_11 CONCURRENTLY;
-- optionally archive to object storage first, then:
DROP TABLE audit_logs_2025_11;`,
      },
      explanation: t(
        'الـ range partitioning بالشهر بيخلي الـ pruning يقرا شهر أو اتنين بس، والـ index المحلي على (tenant_id, created_at) يخدم كل query، والمسح بقى DROP لحظي من غير bloat. الـ sharding مش محتاج هنا.',
        'Monthly range partitioning lets pruning touch only one or two months, the local index on (tenant_id, created_at) serves every query, and deletion becomes an instant DROP without bloat. Sharding is unnecessary here.',
      ),
    },
  ],
  interview: [
    {
      q: t('الداتابيز بتاعتك عند 90% CPU. هتعمل sharding؟', 'Your database is at 90% CPU. Do you shard?'),
      a: t(
        'لأ مش أول حاجة. أشوف pg_stat_statements: غالباً queries ناقصها indexes أو N+1. بعدين caching و pooling، بعدين سيرفر أكبر، بعدين read replicas لو الحمل قراءة. الـ sharding بس لو الكتابة أو الحجم عدى سيرفر واحد فعلاً، لأن تمنه في التعقيد كبير جداً.',
        'Not first. I check pg_stat_statements: usually queries missing indexes or N+1. Then caching and pooling, then a bigger server, then read replicas if the load is reads. Sharding only if writes or data size truly exceed a single server, because its complexity cost is huge.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إزاي تختار shard key؟', 'How do you choose a shard key?'),
      a: t(
        'High cardinality، توزيع متساوي للداتا والترافيك، موجود في أغلب الـ queries عشان تروح لـ shard واحد، ومبيتغيرش. في SaaS بختار tenant_id، مع خطة للعملاء الضخام (dedicated shard). وبتجنب keys بتزيد مع الوقت في range sharding لأنها بتعمل hot shard.',
        'High cardinality, even distribution of data and traffic, present in most queries so they hit one shard, and immutable. In SaaS I choose tenant_id, with a plan for very large customers (a dedicated shard). I avoid monotonically increasing keys with range sharding because they create a hot shard.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('sync ولا async replication؟', 'Synchronous or asynchronous replication?'),
      a: t(
        'الـ async أسرع بس ممكن يضيع آخر كام transaction لو الـ primary مات. الـ sync مفيهوش data loss بس latency أعلى والكتابة ممكن تقف لو الـ replica وقعت. عملياً: sync لـ replica واحدة قريبة (أو quorum) للداتا المالية، و async للباقي.',
        'Async is faster but may lose the last few transactions if the primary dies. Sync has no data loss but higher latency, and writes may stall if the replica fails. In practice: sync to one nearby replica (or a quorum) for financial data, async for the rest.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['db-design-query-optimization', 'db-design-pooling-caching', 'db-design-backup-security', 'scalability', 'distributed'],
  realWorld: [
    t('Instagram عمل sharding لـ PostgreSQL بالـ user id من بدري.', 'Instagram sharded PostgreSQL by user id early on.'),
    t('YouTube بنت Vitess عشان تعمل sharding لـ MySQL.', 'YouTube built Vitess to shard MySQL.'),
    t('أغلب أنظمة الـ logs والـ analytics بتستخدم time-based partitioning.', 'Most logging and analytics systems use time-based partitioning.'),
  ],
};

export default [lesson];
