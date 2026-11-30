import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * mongodb module: running MongoDB in production: change streams,
 * connection pooling, security, backup and recovery.
 */
const lesson: Lesson = {
  id: 'mongodb-production',
  title: t('MongoDB في الـ Production: Change streams و Pooling والأمان والـ Backup', 'MongoDB in Production: Change Streams, Pooling, Security and Backup'),
  summary: t(
    'الحاجات اللي بتفرق بين MongoDB على اللابتوب و MongoDB في production: الـ change streams للـ real-time والـ sync، إعدادات الـ connection pool في Node، الـ authentication والـ authorization والـ TLS والـ NoSQL injection، والـ backups والـ point-in-time restore.',
    'What separates MongoDB on a laptop from MongoDB in production: change streams for real-time and sync, connection pool settings in Node, authentication, authorization, TLS and NoSQL injection, and backups with point-in-time restore.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['mongodb-replication-sharding'],
  objectives: [
    t('تستخدم change streams مع resume tokens بشكل يعتمد عليه', 'Use change streams reliably with resume tokens'),
    t('تعمل MongoClient واحد وتظبط الـ pool', 'Create a single MongoClient and tune its pool'),
    t('تأمّن الـ cluster: users و roles و TLS و network', 'Secure the cluster: users, roles, TLS and network'),
    t('تمنع NoSQL injection', 'Prevent NoSQL injection'),
    t('تختار استراتيجية backup وتجرب الـ restore', 'Choose a backup strategy and test restores'),
  ],
  sections: [
    sec('change-streams', t('الـ Change streams', 'Change streams'), [
      p(
        "الـ change stream بيخليك \"تشترك\" في التغييرات اللي بتحصل على collection أو database أو الـ cluster كله، في real-time، من غير polling. هو مبني على الـ oplog، فمحتاج replica set. استخدامات: إشعارات فورية، sync لـ Elasticsearch أو cache، invalidation، الـ outbox pattern، و audit.",
        "A change stream lets you \"subscribe\" to changes on a collection, database or the whole cluster in real time, without polling. It is built on the oplog, so it requires a replica set. Uses: instant notifications, syncing to Elasticsearch or a cache, invalidation, the outbox pattern, and auditing.",
      ),
      code('javascript', `
        const orders = db.collection('orders');
        const resumeAfter = await loadResumeToken();          // from a 'checkpoints' collection

        const stream = orders.watch(
          [{ $match: { operationType: { $in: ['insert', 'update'] }, 'fullDocument.status': 'paid' } }],
          { fullDocument: 'updateLookup', resumeAfter },
        );

        for await (const change of stream) {
          await notifyWarehouse(change.fullDocument);          // must be idempotent
          await saveResumeToken(change._id);                   // checkpoint after processing
        }
      `, {
        notes: [
          [5, 'الـ `$match` بيفلتر على السيرفر فمش كل تغيير بيوصلك.', '`$match` filters on the server so you do not receive every change.'],
          [6, '`updateLookup` بيجيب الـ document كامل مع الـ updates (مش الـ delta بس).', '`updateLookup` fetches the full document for updates (not only the delta).'],
          [11, 'الـ `change._id` هو الـ resume token. لو الـ process وقع، يكمل من آخر token متحفظ ومش هيفوّت حاجة.', '`change._id` is the resume token. If the process crashes, it resumes from the last saved token without missing events.'],
        ],
      }),
      ul(
        ["**At-least-once:** لو وقعت بعد الـ processing وقبل حفظ الـ token، الحدث هيتعاد. خلي الـ handler idempotent.", "**At-least-once:** if you crash after processing but before saving the token, the event is redelivered. Make the handler idempotent."],
        ["**الـ oplog window:** الـ token صالح طول ما الحدث لسه في الـ oplog. لو الـ consumer وقف أطول من الـ window (ساعات أو أيام حسب الحجم)، مش هيعرف يكمل. كبّر الـ oplog وراقب الـ lag.", "**Oplog window:** a token is valid only while its event remains in the oplog. If the consumer stops longer than the window (hours or days depending on size), it cannot resume. Size the oplog and monitor lag."],
        ["**Scaling:** stream واحد بيتعالج بالترتيب. للتوازي، قسّم بـ `$match` على hash أو استخدم Kafka connector.", "**Scaling:** one stream is processed in order. For parallelism, partition with `$match` on a hash or use the Kafka connector."],
      ),
      version(
        "من MongoDB 6.0 تقدر تفعّل `changeStreamPreAndPostImages` على collection عشان تاخد الـ document قبل وبعد التعديل.",
        "Since MongoDB 6.0 you can enable `changeStreamPreAndPostImages` on a collection to receive the document before and after a change.",
      ),
    ]),
    sec('pooling', t('الـ Connection pooling في Node', 'Connection pooling in Node'), [
      p(
        "الـ `MongoClient` نفسه هو الـ pool: بيفتح connections لكل member في الـ replica set ويديرها. القاعدة الأهم: **client واحد للـ process كله**، بيتعمل مرة عند الـ startup ويتشارك.",
        "The `MongoClient` itself is the pool: it opens and manages connections to every replica set member. The most important rule: **one client per process**, created once at startup and shared.",
      ),
      code('typescript', `
        // db.ts
        import { MongoClient } from 'mongodb';

        export const client = new MongoClient(process.env.MONGODB_URI!, {
          maxPoolSize: 50,            // per member, default 100
          minPoolSize: 5,
          maxIdleTimeMS: 60_000,
          waitQueueTimeoutMS: 2_000,  // fail fast when the pool is exhausted
          serverSelectionTimeoutMS: 5_000,
          retryWrites: true,
          appName: 'orders-api',
        });
        await client.connect();
        export const db = client.db('shop');

        process.on('SIGTERM', async () => { await client.close(); process.exit(0); });
      `, {
        notes: [
          [5, 'الـ `maxPoolSize` لكل server. 20 pod × 50 = 1000 connection محتملة على الـ primary؛ احسبها.', '`maxPoolSize` is per server. 20 pods × 50 = 1,000 potential connections on the primary; do the math.'],
          [10, '`appName` بيظهر في الـ logs و `currentOp` فتعرف مين عامل الـ connections.', '`appName` appears in logs and `currentOp`, so you know who owns connections.'],
          [16, 'اقفل الـ client في الـ graceful shutdown عشان الـ connections متفضلش معلقة.', 'Close the client on graceful shutdown so connections are not left dangling.'],
        ],
      }),
      mistake(
        "تعمل `new MongoClient()` جوه كل request handler. كل request بيفتح pool جديد بـ connections جديدة، والسيرفر يوصل لحد الـ connections في دقايق.",
        "Calling `new MongoClient()` inside each request handler. Every request opens a new pool with new connections, and the server hits its connection limit within minutes.",
      ),
      tip(
        "في serverless (Lambda، Vercel functions) اعمل الـ client برة الـ handler عشان يتعاد استخدامه بين الـ invocations، وخلي `maxPoolSize` صغير (مثلاً 5–10).",
        "In serverless (Lambda, Vercel functions) create the client outside the handler so it is reused across invocations, and keep `maxPoolSize` small (for example 5–10).",
      ),
    ]),
    sec('security', t('الأمان', 'Security'), [
      ol(
        ["**Authentication إجباري:** `security.authorization: enabled`. آلاف الـ MongoDB instances اتسرقت لأنها كانت مفتوحة على الإنترنت من غير password.", "**Mandatory authentication:** `security.authorization: enabled`. Thousands of MongoDB instances were ransomed because they were internet-facing without a password."],
        ["**Network:** bind على private IPs، firewall أو IP access list، و VPC peering / private endpoints في Atlas. مفيش `0.0.0.0/0`.", "**Network:** bind to private IPs, use a firewall or IP access list, and VPC peering / private endpoints in Atlas. Never `0.0.0.0/0`."],
        ["**TLS** لكل الـ connections (`tls=true`)، وبين الـ members.", "**TLS** for all connections (`tls=true`) and between members."],
        ["**Least privilege:** user لكل app بـ role على الـ database بتاعته بس.", "**Least privilege:** one user per app with a role on its own database only."],
        ["**Encryption at rest** و للداتا الحساسة جداً **Client-Side Field Level Encryption** أو **Queryable Encryption** (7.0+).", "**Encryption at rest**, and for highly sensitive data **Client-Side Field Level Encryption** or **Queryable Encryption** (7.0+)."],
        ["**Auditing** و alerts على login failures وعمليات الـ admin.", "**Auditing** and alerts on login failures and admin operations."],
      ),
      code('javascript', `
        // mongosh: app user limited to one database
        use admin
        db.createUser({
          user: 'orders_api',
          pwd: passwordPrompt(),
          roles: [{ role: 'readWrite', db: 'shop' }],
        });
        // read-only analytics user
        db.createUser({ user: 'bi', pwd: passwordPrompt(), roles: [{ role: 'read', db: 'shop' }] });
      `),
      h('الـ NoSQL injection', 'NoSQL injection'),
      p(
        "MongoDB مفيهوش SQL، بس فيه injection برضه: لو بتحط `req.body` مباشرة في الـ query، المهاجم ممكن يبعت **object** بدل string.",
        "MongoDB has no SQL, but injection still exists: if you put `req.body` straight into a query, an attacker can send an **object** instead of a string.",
      ),
      code('javascript', `
        // body: { "email": "admin@shop.com", "password": { "$ne": null } }
        const user = await users.findOne({ email: req.body.email, password: req.body.password });
        // -> matches any password: login bypass

        // fix 1: validate types with a schema (zod)
        const Login = z.object({ email: z.string().email(), password: z.string().min(8) });
        const { email, password } = Login.parse(req.body);
        const u = await users.findOne({ email });
        const ok = u && (await argon2.verify(u.passwordHash, password));

        // fix 2: strip operator keys globally (express-mongo-sanitize or similar)
        // fix 3: Mongoose with strictQuery / sanitizeFilter: true
      `, {
        notes: [
          [2, 'الـ `{ $ne: null }` بيتفسر كـ operator، فالشرط دايماً true.', '`{ $ne: null }` is interpreted as an operator, so the condition is always true.'],
          [6, 'الـ validation بيرفض أي حاجة مش string.', 'Validation rejects anything that is not a string.'],
          [8, 'وكمان: الـ password عمره ما يتقارن في الـ query؛ بنعمل verify للـ hash في الكود.', 'Also: passwords are never compared in the query; the hash is verified in code.'],
        ],
      }),
      warn(
        "`$where` و `$function` و `$accumulator` بينفذوا JavaScript على السيرفر. متدخلش فيهم input من المستخدم أبداً، والأحسن تقفلهم (`security.javascriptEnabled: false`) لو مش محتاجهم.",
        "`$where`, `$function` and `$accumulator` execute JavaScript on the server. Never feed them user input, and preferably disable them (`security.javascriptEnabled: false`) if unused.",
      ),
    ]),
    sec('backup', t('الـ Backup والـ Recovery', 'Backup and recovery'), [
      table(
        [t('الطريقة', 'Method'), t('إزاي', 'How'), t('مناسبة لـ', 'Fits'), t('عيوب', 'Drawbacks')],
        ['`mongodump` / `mongorestore`', t('logical export بـ BSON', 'Logical BSON export'), t('داتابيز صغيرة، نقل collections', 'Small databases, moving collections'), t('بطيء للكبير، مش point-in-time إلا بـ `--oplog`', 'Slow for large data; not point-in-time unless `--oplog`')],
        [t('Filesystem snapshots', 'Filesystem snapshots'), t('snapshot للـ disk (LVM، EBS)', 'Disk snapshot (LVM, EBS)'), t('داتابيز كبيرة', 'Large databases'), t('لازم journal على نفس الـ volume أو `fsyncLock`', 'Journal on the same volume or `fsyncLock` required')],
        [t('Atlas Cloud Backup / Ops Manager', 'Atlas Cloud Backup / Ops Manager'), t('snapshots + oplog مستمر', 'Snapshots + continuous oplog'), t('production', 'Production'), t('تكلفة', 'Cost')],
      ),
      code('bash', `
        # consistent dump of a replica set including oplog entries during the dump
        mongodump --uri="$MONGODB_URI" --oplog --gzip --archive=shop-2026-11-30.gz
        # restore into a new cluster and replay those oplog entries
        mongorestore --uri="$RESTORE_URI" --oplogReplay --gzip --archive=shop-2026-11-30.gz
        # restore one collection only, into a different namespace
        mongorestore --uri="$RESTORE_URI" --gzip --archive=shop-2026-11-30.gz \\
          --nsInclude='shop.orders' --nsFrom='shop.orders' --nsTo='recovery.orders'
      `, {
        notes: [
          [2, '`--oplog` بيخلي الـ dump متسق للحظة نهايته حتى لو فيه كتابات أثناءه.', '`--oplog` makes the dump consistent as of its end time even with concurrent writes.'],
          [6, 'ترجّع لـ namespace جانبي وبعدين تنسخ الـ documents المطلوبة بس للـ production.', 'Restore into a side namespace, then copy back only the needed documents into production.'],
        ],
      }),
      best(
        "في production استخدم backups مستمرة بـ point-in-time restore (Atlas أو Ops Manager أو Percona Backup for MongoDB)، خزّن النسخ في account تاني، وجرب restore كامل بشكل دوري وقيس الوقت. delayed secondary (متأخر ساعة) شبكة أمان إضافية سريعة ضد الأخطاء البشرية.",
        "In production use continuous backups with point-in-time restore (Atlas, Ops Manager or Percona Backup for MongoDB), store copies in another account, and periodically test a full restore and time it. A delayed secondary (one hour behind) is an extra, fast safety net against human error.",
      ),
      info(
        "مبادئ RPO/RTO والـ restore drills العامة في [[db-design|موديول Database Design]].",
        "General RPO/RTO principles and restore drills are covered in the [[db-design|Database Design module]].",
      ),
    ]),
    sec('monitoring', t('المراقبة', 'Monitoring'), [
      ul(
        ["**Slow queries:** فعّل الـ profiler (`db.setProfilingLevel(1, { slowms: 100 })`) أو Query Profiler في Atlas، وراجع `explain()`.", "**Slow queries:** enable the profiler (`db.setProfilingLevel(1, { slowms: 100 })`) or the Atlas Query Profiler, and review `explain()`."],
        ["**Metrics:** connections، replication lag، oplog window، cache usage (WiredTiger)، page faults، disk IOPS.", "**Metrics:** connections, replication lag, oplog window, cache usage (WiredTiger), page faults, disk IOPS."],
        ["**`db.currentOp()`** لاكتشاف عمليات طويلة، و `db.killOp(opid)` للطوارئ.", "**`db.currentOp()`** to find long-running operations, and `db.killOp(opid)` for emergencies."],
        ["**الـ working set:** الـ indexes والـ documents المستخدمة لازم تبقى في الـ RAM؛ لو لأ الأداء بيقع فجأة.", "**Working set:** frequently used indexes and documents must fit in RAM; otherwise performance drops sharply."],
      ),
      diagram(`
        flowchart LR
          A["Slow endpoint"] --> B["Profiler / Atlas Query Insights"]
          B --> C["explain executionStats"]
          C --> D{"COLLSCAN or high docsExamined?"}
          D -- "yes" --> E["Add or fix index"]
          D -- "no" --> F["Check lag, locks, working set"]
      `),
    ]),
  ],
  quiz: [
    {
      q: t('الـ change streams محتاجة إيه؟', 'What do change streams require?'),
      options: [t('standalone server', 'A standalone server'), t('replica set أو sharded cluster', 'A replica set or sharded cluster'), 'Mongoose', 'Redis'],
      answer: 1,
      explanation: t('مبنية على الـ oplog اللي موجود بس في replica sets.', 'They are built on the oplog, which exists only in replica sets.'),
      difficulty: 'beginner',
    },
    {
      q: t('الـ consumer وقف وبعدين رجع. إزاي يكمل من غير ما يفوّت أحداث؟', 'A consumer stopped and restarted. How does it resume without missing events?'),
      options: [t('يقرا الـ collection كلها', 'Read the whole collection'), t('بالـ resume token المتحفظ', 'With the saved resume token'), t('مستحيل', 'Impossible'), t('بـ polling', 'With polling')],
      answer: 1,
      explanation: t('`resumeAfter` بالـ token، بشرط إنه لسه في الـ oplog window.', '`resumeAfter` with the token, provided it is still within the oplog window.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`{ "password": { "$ne": null } }` في body الـ login. ده إيه؟', '`{ "password": { "$ne": null } }` in a login body. What is it?'),
      options: [t('JSON عادي', 'Plain JSON'), t('NoSQL injection', 'NoSQL injection'), 'XSS', 'CSRF'],
      answer: 1,
      explanation: t('object بـ operator بدل string، والحل validation للأنواع.', 'An object with an operator instead of a string; the fix is type validation.'),
      difficulty: 'intermediate',
    },
    {
      q: t('فين المفروض تعمل `new MongoClient()`؟', 'Where should `new MongoClient()` be created?'),
      options: [t('في كل request', 'In every request'), t('مرة واحدة عند الـ startup ويتشارك', 'Once at startup and shared'), t('في كل query', 'In every query'), t('في الـ frontend', 'In the frontend')],
      answer: 1,
      explanation: t('الـ client هو الـ pool؛ واحد للـ process.', 'The client is the pool; one per process.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Sync المنتجات لـ search index', 'Sync products to a search index'),
      difficulty: 'advanced',
      requirements: [
        t('أي insert أو update أو delete في products لازم يوصل لـ search service.', 'Every insert, update or delete in products must reach a search service.'),
        t('الـ worker ممكن يقع ويرجع من غير ما يفوّت أو يبوظ حاجة.', 'The worker may crash and restart without missing or corrupting anything.'),
      ],
      solution: {
        lang: 'javascript',
        code: `const checkpoints = db.collection('checkpoints');
const saved = await checkpoints.findOne({ _id: 'products-search' });

const stream = db.collection('products').watch([], {
  fullDocument: 'updateLookup',
  ...(saved ? { resumeAfter: saved.token } : {}),
});

for await (const ev of stream) {
  const id = String(ev.documentKey._id);
  if (ev.operationType === 'delete') {
    await search.delete(id);                         // idempotent
  } else if (ev.fullDocument) {
    await search.upsert(id, toSearchDoc(ev.fullDocument)); // idempotent upsert by id
  }
  await checkpoints.updateOne(
    { _id: 'products-search' },
    { $set: { token: ev._id, at: new Date() } },
    { upsert: true },
  );
}`,
      },
      explanation: t(
        'الـ resume token بيتحفظ بعد كل حدث، فالـ worker بيكمل من مكانه. الـ upsert والـ delete بالـ id idempotent، فلو حدث اتعاد مفيش ضرر. للحالة الأولى (أو لو الـ token خرج من الـ oplog) محتاج full re-index.',
        'The resume token is saved after each event, so the worker resumes where it stopped. Upsert and delete by id are idempotent, so a redelivered event does no harm. For the first run (or if the token falls out of the oplog) a full re-index is needed.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الـ change streams وإمتى تستخدمها؟', 'What are change streams and when do you use them?'),
      a: t(
        'API بيدي real-time feed للتغييرات مبني على الـ oplog، مع resume tokens. بستخدمها للـ sync مع search أو cache، الإشعارات، الـ outbox/event publishing، والـ audit. بخلي الـ consumer idempotent وبحفظ الـ token بعد الـ processing، وبراقب الـ oplog window.',
        'An API providing a real-time feed of changes built on the oplog, with resume tokens. I use them for syncing to search or caches, notifications, outbox/event publishing and auditing. I make consumers idempotent, save the token after processing, and monitor the oplog window.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تأمّن MongoDB في production؟', 'How do you secure MongoDB in production?'),
      a: t(
        'Authentication مفعل، network خاصة و IP allow-list، TLS، users بـ least privilege لكل app، encryption at rest و CSFLE للداتا الحساسة، validation للـ input ضد NoSQL injection، قفل server-side JS لو مش محتاجه، auditing، و backups مشفرة في account منفصل.',
        'Authentication enabled, private network and IP allow-list, TLS, least-privilege users per app, encryption at rest and CSFLE for sensitive data, input validation against NoSQL injection, server-side JS disabled if unused, auditing, and encrypted backups in a separate account.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('الـ API بيرمي `MongoWaitQueueTimeoutError` وقت الضغط. السبب والحل؟', 'The API throws `MongoWaitQueueTimeoutError` under load. Cause and fix?'),
      a: t(
        'الـ pool خلص والـ requests مستنية connection. أتأكد إن فيه client واحد بس، أدور على queries بطيئة ماسكة connections (indexes ناقصة)، cursors مش بتتقفل، أو transactions طويلة. بعدين أظبط maxPoolSize بناءً على عدد الـ pods وحدود السيرفر.',
        'The pool is exhausted and requests are waiting for a connection. I verify there is a single client, look for slow queries holding connections (missing indexes), unclosed cursors, or long transactions. Then I tune maxPoolSize against pod count and server limits.',
      ),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['mongodb-replication-sharding', 'mongodb-indexes', 'mongodb-mongoose-basics', 'security', 'db-design'],
  realWorld: [
    t('حملات ransomware في 2017 مسحت عشرات الآلاف من MongoDB instances المكشوفة من غير auth.', 'Ransomware campaigns in 2017 wiped tens of thousands of exposed MongoDB instances without auth.'),
    t('MongoDB Kafka Connector و Atlas Triggers مبنيين على change streams.', 'The MongoDB Kafka Connector and Atlas Triggers are built on change streams.'),
    t('Atlas Search بيعمل sync للـ index من الـ collection أوتوماتيك بنفس الفكرة.', 'Atlas Search keeps its index in sync with the collection automatically using the same idea.'),
  ],
};

export default [lesson];
