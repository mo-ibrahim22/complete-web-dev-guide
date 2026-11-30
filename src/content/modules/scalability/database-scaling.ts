import { t, p, h, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'scalability-database-scaling',
  title: t('Scaling الـ Database: Read Replicas و Connection Pooling ومقدمة الـ Sharding', 'Database Scaling: Read Replicas, Connection Pooling and a Sharding Preview'),
  summary: t(
    'السلم اللي بتطلعه لما الـ database تبقى الـ bottleneck: queries و indexes، vertical، connection pooling، caching، read replicas مع مشكلة الـ replication lag، partitioning، وأخيراً sharding.',
    'The ladder you climb when the database becomes the bottleneck: queries and indexes, vertical scaling, connection pooling, caching, read replicas with replication lag, partitioning, and finally sharding.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('أساسيات الـ Scaling', 'Scaling fundamentals'),
  prerequisites: ['scalability-scaling', 'sql'],
  objectives: [
    t('ترتب أدوات scaling الـ DB من الأرخص للأغلى', 'Order database-scaling tools from cheapest to most expensive'),
    t('توجّه القراءات لـ replicas وتتعامل مع الـ read-your-writes', 'Route reads to replicas and handle read-your-writes'),
    t('تحسب حجم الـ connection pool وتستخدم PgBouncer', 'Size connection pools and use PgBouncer'),
    t('تفهم الـ sharding كفكرة وتكاليفه قبل ما تحتاجه', 'Understand sharding conceptually and its costs before you need it'),
  ],
  sections: [
    sec('ladder', t('سلم الـ scaling', 'The scaling ladder'), [
      p(
        "الـ database أصعب طبقة في الـ scaling لأنها **stateful**: مش هتقدر تعمل منها 10 نسخ وتوزع الـ writes عليهم ببساطة. عشان كده بنطلع سلم، وكل درجة أغلى وأعقد من اللي قبلها — ومانطلعش درجة غير لما اللي قبلها تخلص.",
        "The database is the hardest tier to scale because it is **stateful**: you cannot simply run ten copies and spread writes across them. So we climb a ladder where each rung is more expensive and complex than the last — and we only climb when the previous rung is exhausted.",
      ),
      ol(
        ["**صلّح الـ queries**: indexes، N+1، `SELECT *`، pagination. غالباً 10x بدون أي infra ([[db-design]]).", "**Fix the queries**: indexes, N+1, `SELECT *`, pagination. Often 10× with zero infrastructure ([[db-design]])."],
        ["**Vertical scaling**: RAM أكتر = working set أكبر في الـ memory.", "**Vertical scaling**: more RAM = larger working set in memory."],
        ["**Connection pooling**: PgBouncer / RDS Proxy.", "**Connection pooling**: PgBouncer / RDS Proxy."],
        ["**Caching**: Redis قدام القراءات المتكررة ([[caching-messaging]]).", "**Caching**: Redis in front of repeated reads ([[caching-messaging]])."],
        ["**Read replicas**: وزّع القراءات.", "**Read replicas**: spread reads."],
        ["**Partitioning**: قسّم جدول ضخم جوه نفس الـ server.", "**Partitioning**: split a huge table within the same server."],
        ["**Functional split**: كل domain ليه DB (users، orders، analytics).", "**Functional split**: a DB per domain (users, orders, analytics)."],
        ["**Sharding**: وزّع الـ writes على servers متعددة — آخر حل.", "**Sharding**: spread writes across multiple servers — the last resort."],
      ),
    ]),
    sec('pooling', t('الـ Connection Pooling', 'Connection pooling'), [
      p(
        "كل connection في PostgreSQL = process كامل بياخد ~5–10MB RAM. لما تعمل scale للـ API لـ 30 instance كل واحد بـ pool 20، يبقى 600 connection — والـ DB تقع من الـ connections مش من الـ queries. الحل: **pooler** في النص يخلي آلاف الـ client connections يتشاركوا عشرات الـ server connections.",
        "Each PostgreSQL connection is a full process using ~5–10 MB RAM. Scale the API to 30 instances with a pool of 20 each and you have 600 connections — the DB dies of connections, not queries. The fix: a **pooler** in the middle so thousands of client connections share dozens of server connections.",
      ),
      code('ini', `
        ; pgbouncer.ini
        [databases]
        app = host=10.0.2.5 port=5432 dbname=app

        [pgbouncer]
        listen_port = 6432
        pool_mode = transaction
        max_client_conn = 5000
        default_pool_size = 40
        server_idle_timeout = 60
      `, {
        notes: [
          [7, '`transaction` mode: الـ server connection بترجع للـ pool بعد كل transaction — أكفأ وضع. بس بيكسر الـ session features (SET، advisory locks، prepared statements في الإصدارات القديمة).', '`transaction` mode returns the server connection after each transaction — most efficient, but breaks session features (SET, advisory locks, prepared statements on older versions).'],
          [8, 'آلاف الـ clients من كل الـ instances.', 'Thousands of clients from all instances.'],
          [9, '40 connection حقيقية بس على الـ DB.', 'Only 40 real connections to the DB.'],
        ],
      }),
      tip(
        "قاعدة تقريبية لحجم الـ pool الكلي على الـ DB: `cores × 2 + effective_spindles`. لـ DB بـ 16 core ≈ 32–40 connection نشطة. أكتر من كده بيزود الـ context switching مش الـ throughput.",
        "A rough rule for total active DB connections: `cores × 2 + effective_spindles`. For a 16-core DB ≈ 32–40 active connections. More adds context switching, not throughput.",
      ),
    ]),
    sec('replicas', t('الـ Read Replicas', 'Read replicas'), [
      p(
        "الـ primary بيقبل الـ writes ويبعت الـ changes (WAL في PostgreSQL، binlog في MySQL) لـ replicas بتطبقها. القراءات تروح للـ replicas، فلو الـ workload 90% قراءة، 3 replicas ممكن يشيلوا 3–4 أضعاف القراءات. بس الـ replication غالباً **asynchronous** — الـ replica متأخرة بـ ms أو ثواني (**replication lag**).",
        "The primary accepts writes and ships changes (WAL in PostgreSQL, binlog in MySQL) to replicas that apply them. Reads go to replicas, so with a 90% read workload, three replicas can carry 3–4× the reads. But replication is usually **asynchronous** — replicas lag by milliseconds or seconds (**replication lag**).",
      ),
      diagram(`
        flowchart LR
          APP["API instances"] -->|"INSERT / UPDATE"| P[("Primary")]
          APP -->|"SELECT"| R1[("Replica 1")]
          APP -->|"SELECT"| R2[("Replica 2")]
          P -. "WAL stream, async" .-> R1
          P -. "WAL stream, async" .-> R2
      `),
      h('مشكلة Read-your-writes', 'The read-your-writes problem'),
      p(
        "المستخدم بيعدّل اسمه (write على الـ primary) وبعدها بـ 50ms الصفحة تعمل reload (read من replica متأخرة) → يشوف الاسم القديم ويفتكر إن الحفظ فشل. الحلول:",
        "A user updates their name (write to the primary); 50 ms later the page reloads (read from a lagging replica) → they see the old name and think saving failed. Fixes:",
      ),
      ul(
        ["اقرا من الـ primary لنفس الـ user لفترة قصيرة بعد ما يكتب (مثلاً 5 ثواني) — Laravel بيعمل ده بـ `sticky`.", "Read from the primary for the same user for a short window after a write (e.g. 5 s) — Laravel does this with `sticky`."],
        ["القراءات الحرجة (رصيد، مخزون، صلاحيات) دايماً من الـ primary.", "Critical reads (balance, stock, permissions) always hit the primary."],
        ["ارجع الـ object المتحدث في response الـ write نفسه بدل ما الـ client يعمل GET تاني.", "Return the updated object in the write response so the client need not GET again."],
        ["Synchronous replication لـ replica واحدة على الأقل (أبطأ في الكتابة، بس صفر data loss في الـ failover).", "Synchronous replication to at least one replica (slower writes, zero data loss on failover)."],
      ),
      code('php', `
        // config/database.php
        'mysql' => [
            'driver' => 'mysql',
            'read' => [
                'host' => [env('DB_READ_HOST_1'), env('DB_READ_HOST_2')],
            ],
            'write' => [
                'host' => [env('DB_WRITE_HOST')],
            ],
            'sticky' => true,
            'database' => env('DB_DATABASE'),
            'username' => env('DB_USERNAME'),
            'password' => env('DB_PASSWORD'),
        ],
      `, {
        title: t('Laravel: read/write split مدمج', 'Laravel: built-in read/write split'),
        notes: [
          [5, 'Laravel بيختار replica عشوائي لكل request للـ SELECTs.', 'Laravel picks a random replica per request for SELECTs.'],
          [10, '`sticky`: لو الـ request ده عمل write، باقي القراءات في نفس الـ request تروح الـ primary.', '`sticky`: if this request wrote, the rest of its reads go to the primary.'],
        ],
      }),
      code('typescript', `
        // Prisma (Node.js) with the read-replicas extension
        import { PrismaClient } from '@prisma/client';
        import { readReplicas } from '@prisma/extension-read-replicas';

        const prisma = new PrismaClient().$extends(
          readReplicas({ url: [process.env.DB_REPLICA_1!, process.env.DB_REPLICA_2!] }),
        );

        await prisma.product.findMany({ take: 20 });              // -> a replica
        await prisma.order.create({ data: { userId, total } });   // -> primary
        await prisma.$primary().user.findUnique({ where: { id } }); // force primary
      `, {
        notes: [[11, '`$primary()` للقراءات اللي لازم تبقى fresh.', '`$primary()` for reads that must be fresh.']],
      }),
      warn(
        "الـ replicas مابتزودش الـ write capacity خالص — كل replica بتطبق **كل** الـ writes. لو الـ bottleneck في الكتابة، replicas مش الحل.",
        "Replicas add zero write capacity — every replica applies **every** write. If writes are the bottleneck, replicas are not the answer.",
      ),
    ]),
    sec('partition-shard', t('الـ Partitioning والـ Sharding (مقدمة)', 'Partitioning and sharding (preview)'), [
      p(
        "**Partitioning** = تقسيم جدول كبير لأجزاء **جوه نفس الـ server** (مثلاً `events` لكل شهر partition). بيخلي الـ queries على شهر واحد أسرع، ومسح الداتا القديمة يبقى `DROP PARTITION` بدل `DELETE` بطيء. **Sharding** = تقسيم الداتا على **servers مختلفة**، كل shard عنده جزء من الصفوف — ده الحل الوحيد لما الـ writes أو الحجم يعدوا server واحد.",
        "**Partitioning** splits a large table into pieces **within one server** (e.g. one `events` partition per month). Queries over one month get faster, and dropping old data becomes `DROP PARTITION` instead of a slow `DELETE`. **Sharding** splits data across **different servers**, each owning a subset of rows — the only option once writes or size exceed one server.",
      ),
      code('sql', `
        -- PostgreSQL declarative partitioning
        CREATE TABLE events (
          id         BIGINT GENERATED ALWAYS AS IDENTITY,
          tenant_id  BIGINT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL,
          payload    JSONB
        ) PARTITION BY RANGE (created_at);

        CREATE TABLE events_2026_11 PARTITION OF events
          FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');

        -- Retention: instant, no vacuum storm
        DROP TABLE events_2025_11;
      `),
      table(
        [t('استراتيجية الـ sharding', 'Sharding strategy'), t('الفكرة', 'Idea'), t('الميزة', 'Pro'), t('العيب', 'Con')],
        [t('Range', 'Range'), t('IDs 1–1M على shard 1…', 'IDs 1–1M on shard 1…'), t('Range scans سهلة', 'Easy range scans'), t('Hotspot على آخر shard', 'Hotspot on the newest shard')],
        [t('Hash', 'Hash'), '`hash(user_id) % N`', t('توزيع متساوي', 'Even distribution'), t('تغيير N بينقل كل حاجة (إلا مع consistent hashing)', 'Changing N moves everything (unless consistent hashing)')],
        [t('Directory / lookup', 'Directory / lookup'), t('جدول بيقول كل tenant فين', 'A table mapping each tenant to a shard'), t('مرونة كاملة، نقل tenant لوحده', 'Full flexibility, move one tenant'), t('الـ lookup نفسه لازم يبقى سريع و HA', 'The lookup must itself be fast and HA')],
      ),
      p(
        "تمن الـ sharding: الـ joins بين shards مستحيلة تقريباً، الـ transactions عبر shards محتاجة 2PC أو saga ([[distributed-transactions]])، الـ unique constraints العامة صعبة، والـ resharding مشروع لوحده. التفاصيل (consistent hashing، اختيار الـ shard key) في [[distributed]].",
        "The price of sharding: cross-shard joins are nearly impossible, cross-shard transactions need 2PC or sagas ([[distributed-transactions]]), global unique constraints are hard, and resharding is a project of its own. Details (consistent hashing, choosing the shard key) are in [[distributed]].",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "تعمل sharding بدري \"عشان نبقى جاهزين\" لـ DB حجمها 50GB. PostgreSQL على server كويس بيشيل terabytes وعشرات آلاف الـ queries في الثانية.",
        "Sharding early \"to be ready\" for a 50 GB database. PostgreSQL on a good server handles terabytes and tens of thousands of queries per second.",
      ),
      mistake(
        "Reports و analytics تقيلة على الـ primary في نص اليوم. حطها على replica مخصصة (أو data warehouse) عشان ماتأثرش على الـ OLTP.",
        "Running heavy reports and analytics on the primary at midday. Put them on a dedicated replica (or a data warehouse) so OLTP is unaffected.",
      ),
      best(
        "راقب: `replication lag`، عدد الـ connections، الـ cache hit ratio بتاع الـ DB، والـ slow query log. وحط alert على الـ lag قبل ما المستخدمين يحسوا.",
        "Monitor replication lag, connection count, the DB buffer-cache hit ratio and the slow-query log, and alert on lag before users notice.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ writes على الـ primary وصلت 95% CPU. إيه اللي مش هيساعد؟', 'Primary write load hits 95% CPU. What will NOT help?'),
      options: [t('Read replicas إضافية', 'More read replicas'), t('Batching للـ writes', 'Batching writes'), t('Vertical scaling', 'Vertical scaling'), t('Sharding', 'Sharding')],
      answer: 0,
      explanation: t('كل replica بتطبق نفس الـ writes؛ مابتشيلش حاجة من على الـ primary في الكتابة.', 'Each replica applies the same writes; none are offloaded from the primary.'),
      difficulty: 'intermediate',
    },
    {
      q: t('User عدّل profile ولقى البيانات القديمة بعد الـ refresh. السبب الأرجح؟', 'A user edits their profile and sees old data after refresh. Most likely cause?'),
      options: [t('Bug في الـ ORM', 'An ORM bug'), t('القراءة من replica متأخرة (replication lag)', 'Reading from a lagging replica'), t('الـ index ناقص', 'A missing index'), 'Deadlock'],
      answer: 1,
      explanation: t('ده مثال كلاسيكي على read-your-writes؛ الحل sticky reads أو القراءة من الـ primary بعد الكتابة.', 'A classic read-your-writes issue; fix with sticky reads or primary reads after writing.'),
      difficulty: 'intermediate',
    },
    {
      q: t('PgBouncer في `transaction` mode بيكسر إيه؟', 'What does PgBouncer in `transaction` mode break?'),
      options: [t('الـ SELECT العادي', 'Plain SELECT'), t('Session-level features زي `SET` و advisory locks', 'Session-level features such as `SET` and advisory locks'), t('الـ INSERT', 'INSERT'), t('الـ indexes', 'Indexes')],
      answer: 1,
      explanation: t('الـ server connection بتتغير بين الـ transactions فأي state على مستوى الـ session بتضيع.', 'The server connection changes between transactions, so session-level state is lost.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('خطة scaling لـ DB تطبيق حجوزات', 'A scaling plan for a booking app’s database'),
      difficulty: 'intermediate',
      requirements: [
        t('الحالة: MySQL واحدة 8 cores، 75% CPU، 92% reads، 1200 connection من 40 Laravel worker، تقارير يومية تقيلة الساعة 12 الظهر', 'Current: one 8-core MySQL at 75% CPU, 92% reads, 1,200 connections from 40 Laravel workers, heavy daily reports at noon'),
        t('رتّب 5 خطوات من الأرخص، وحدد إيه اللي لازم يفضل يقرا من الـ primary', 'Order five steps from cheapest and state which reads must stay on the primary'),
      ],
      solution: {
        lang: 'text',
        code: `1. Slow query log + EXPLAIN on top 10 queries -> add missing indexes, fix N+1 (Eloquent with())
2. Move noon reports to a dedicated reporting replica (or run off-peak)
3. Cut connections: ProxySQL / RDS Proxy; reduce per-worker pool; target < 200 server conns
4. Redis cache-aside for availability search results (TTL 30 s) and static data (cities, hotels)
5. Add 2 read replicas with Laravel read/write split + 'sticky' => true

Must read from PRIMARY:
- seat/room availability at the moment of booking (inside the booking transaction, SELECT ... FOR UPDATE)
- payment status, user permissions right after change
Only if writes later exceed one server: shard by hotel_id (directory-based).`,
      },
      explanation: t('بدأنا بالـ queries لأنها ببلاش، فصلنا الـ reports، حلينا مشكلة الـ connections، وبعدين cache و replicas. الحجز نفسه لازم consistency كاملة على الـ primary.', 'We start with queries (free), isolate reports, fix connections, then cache and replicas. Booking itself needs full consistency on the primary.'),
    },
  ],
  interview: [
    {
      q: t('الـ database بقت bottleneck. هتعمل إيه بالترتيب؟', 'The database is the bottleneck. What do you do, in order?'),
      a: t("أقيس الأول: CPU ولا IO ولا connections ولا locks؟ و reads ولا writes؟ بعدين: أصلّح الـ queries والـ indexes، أكبّر الـ instance لو رخيص، أحط pooler، cache للقراءات المتكررة، read replicas مع التعامل مع الـ lag، partitioning للجداول الضخمة، functional split، والـ sharding آخر حاجة لما الـ writes أو الحجم يعدوا server واحد — لأنه بيكسر الـ joins والـ transactions.", "Measure first: CPU, IO, connections or locks? Reads or writes? Then: fix queries and indexes, scale up if cheap, add a pooler, cache repeated reads, add read replicas while handling lag, partition huge tables, split by function, and shard last — only when writes or size exceed one server, because it breaks joins and transactions."),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('إزاي تختار shard key؟', 'How do you choose a shard key?'),
      a: t("مفتاح بيظهر في أغلب الـ queries عشان كل query تروح shard واحد (مثلاً `tenant_id` في SaaS أو `user_id` في social)، cardinality عالية، وتوزيع متساوي من غير hotspots (مش timestamp ولا country). وأفكر في الـ tenants الكبار جداً — ممكن يحتاجوا shard لوحدهم، وده سبب لاستخدام directory-based mapping.", "A key present in most queries so each query hits one shard (e.g. `tenant_id` in SaaS, `user_id` in social), with high cardinality and even distribution without hotspots (not a timestamp or country). I also plan for whale tenants that may need a dedicated shard — a reason to use directory-based mapping."),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['scalability-scaling', 'sql', 'db-design', 'distributed-replication', 'caching-messaging'],
  realWorld: [
    t('GitHub شغال على MySQL بـ read replicas كتير و functional partitioning قبل ما يحتاج sharding بـ Vitess.', 'GitHub ran MySQL with many read replicas and functional partitioning before needing Vitess sharding.'),
    t('Instagram عمل sharding لـ PostgreSQL بآلاف الـ logical shards على عدد قليل من الـ physical servers عشان الـ resharding يبقى نقل shards مش إعادة توزيع صفوف.', 'Instagram sharded PostgreSQL into thousands of logical shards on few physical servers so resharding means moving shards, not rows.'),
  ],
};

export default lesson;
