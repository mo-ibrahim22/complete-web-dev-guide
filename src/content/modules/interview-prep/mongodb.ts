import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-mongodb',
    title: t('أسئلة إنترفيو: MongoDB', 'Interview Questions: MongoDB'),
    summary: t(
      'Embed vs reference، الـ schema design patterns، الـ indexes وقاعدة ESR، الـ aggregation pipeline، الـ transactions، الـ replica sets، الـ sharding، وإمتى ماتستخدمش Mongo.',
      'Embed vs reference, schema design patterns, indexes and the ESR rule, the aggregation pipeline, transactions, replica sets, sharding, and when not to use Mongo.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: t('قواعد البيانات', 'Databases'),
    prerequisites: ['mongodb', 'interview-prep-db-design'],
    objectives: [
      t('تصمم documents حسب الـ access patterns مش حسب الـ entities', 'Design documents around access patterns, not entities'),
      t('تكتب aggregation pipelines وتشرح استخدام الـ indexes فيها', 'Write aggregation pipelines and explain index usage in them'),
      t('تشرح الـ write/read concerns والـ sharding وتأثيرهم على الـ consistency', 'Explain write/read concerns and sharding and their effect on consistency'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          "الفرق الأساسي بين Mongo و SQL في الإنترفيو: في SQL بتصمم حسب **البيانات** (normalize) وبعدين تكتب queries؛ في Mongo بتصمم حسب **الـ queries** (data that is accessed together is stored together). لو جاوبت بعقلية SQL على أسئلة Mongo هتبان. راجع [[mongodb]] و [[interview-prep-sql]].",
          'The core difference in interviews: in SQL you design around **the data** (normalize) and then write queries; in Mongo you design around **the queries** (data accessed together is stored together). Answering Mongo questions with a SQL mindset shows. Review [[mongodb]] and [[interview-prep-sql]].',
        ),
        table(
          ['SQL', 'MongoDB'],
          ['Table / Row', 'Collection / Document'],
          ['JOIN', t('Embedding، أو `$lookup` (أغلى)', 'Embedding, or `$lookup` (costlier)')],
          ['Schema enforced', t('Flexible، مع `$jsonSchema` validation اختياري', 'Flexible, with optional `$jsonSchema` validation')],
          ['GROUP BY', 'Aggregation pipeline `$group`'],
          ['Read replicas', 'Replica set + read preference'],
        ),
        tip(
          'أول سؤال تسأله في أي تصميم Mongo: "إيه أكتر 3 queries هتتعمل، وبأي نسبة reads لـ writes؟"',
          'The first question in any Mongo design: "What are the top 3 queries, and what is the read/write ratio?"',
        ),
      ]),
    ],
    interview: [
      {
        q: t('إمتى تعمل embed وإمتى تعمل reference؟', 'When do you embed and when do you reference?'),
        a: t(
          "**Embed** لما: العلاقة \"contains\" (عنوان جوه user، items جوه order)، البيانات بتتقرا مع بعض دايمًا، والـ child محدود العدد ومالوش معنى لوحده. ميزة: قراءة واحدة، وكتابة atomic على document واحد. **Reference** لما: الـ child كتير بلا حدود (comments على post مشهور، logs)، أو بيتشارك بين parents كتير (author لكتب كتير)، أو بيتعدل كتير لوحده. حدود: الـ document أقصاه **16MB**، والـ unbounded arrays بتبوظ الأداء قبل ما توصل للحد ده. حل وسط: **subset pattern** — embed آخر 10 comments و reference للباقي.",
          '**Embed** when: the relationship is "contains" (an address inside a user, items inside an order), data is always read together, and the child set is bounded and meaningless alone. Benefit: one read and atomic writes on a single document. **Reference** when: children are unbounded (comments on a viral post, logs), shared across many parents (an author of many books), or frequently updated independently. Limits: a document is at most **16MB**, and unbounded arrays hurt performance well before that. A middle ground: the **subset pattern** — embed the latest 10 comments and reference the rest.',
        ),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'mongodb', code: `// orders: items embedded (bounded, read together, snapshot of price)
{
  _id: ObjectId("..."),
  userId: ObjectId("..."),          // reference: users are shared
  status: "paid",
  items: [
    { productId: ObjectId("..."), name: "Mug", price: 15000, qty: 2 }
  ],
  total: 30000,
  createdAt: ISODate("2026-11-30T10:00:00Z")
}` },
        followUps: [t('اسم المنتج اتغير. تحدث الـ orders القديمة؟', 'The product name changed. Do you update old orders?')],
        mistakes: [t('array بيكبر للأبد جوه document (followers، messages)', 'An ever-growing array inside a document (followers, messages)')],
      },
      {
        q: t('اشرح قاعدة ESR للـ compound indexes.', 'Explain the ESR rule for compound indexes.'),
        a: t(
          "ترتيب الحقول في الـ compound index: **E**quality أولًا، بعدين **S**ort، بعدين **R**ange. Query زي `{ status: 'paid', createdAt: { $gte: d } }` مع `sort({ total: -1 })` ⇒ index `{ status: 1, total: -1, createdAt: 1 }`. ليه؟ الـ equality بيضيّق لجزء واحد مترتب من الـ index، فالـ sort يتاخد من الـ index نفسه من غير **in-memory sort** (اللي بيقع لو عدى 100MB). لو حطيت الـ range قبل الـ sort، الـ index بيرجع ranges متعددة مش مترتبة على الـ sort field. تأكد بـ `explain('executionStats')`: عايز `IXSCAN` و `totalDocsExamined` قريب من `nReturned`، ومفيش `SORT` stage.",
          'Field order in a compound index: **E**quality first, then **S**ort, then **R**ange. A query like `{ status: \'paid\', createdAt: { $gte: d } }` with `sort({ total: -1 })` => index `{ status: 1, total: -1, createdAt: 1 }`. Why? Equality narrows to one ordered slice of the index, so the sort comes from the index itself without an **in-memory sort** (which fails past 100MB). Putting the range before the sort makes the index return multiple ranges not ordered by the sort field. Verify with `explain(\'executionStats\')`: you want `IXSCAN`, `totalDocsExamined` close to `nReturned`, and no `SORT` stage.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'mongodb', code: `db.orders.createIndex({ status: 1, total: -1, createdAt: 1 })

db.orders.find({ status: "paid", createdAt: { $gte: ISODate("2026-11-01") } })
  .sort({ total: -1 })
  .explain("executionStats")` },
        followUps: [t('يعني إيه covered query في Mongo؟', 'What is a covered query in Mongo?')],
        mistakes: [t('index منفصل لكل حقل وانتظار إن Mongo يدمجهم بكفاءة', 'A separate index per field, expecting Mongo to combine them efficiently')],
      },
      {
        q: t('اكتب aggregation: إجمالي المبيعات لكل منتج في آخر 30 يوم، أعلى 5.', 'Write an aggregation: total sales per product over the last 30 days, top 5.'),
        a: t(
          "الـ pipeline stages بتتنفذ بالترتيب، والمهم إن **`$match` يبقى أول حاجة** عشان يستخدم index ويقلل الـ documents قبل أي حاجة تانية. بعدين `$unwind` للـ items، `$group` بالـ productId مع `$sum`، `$sort`، `$limit` (الـ optimizer بيدمج sort + limit في top-k). لو محتاج اسم المنتج: `$lookup` **بعد** الـ `$limit` على 5 documents بس، مش قبل الـ group على مليون.",
          'Pipeline stages run in order, and the key is that **`$match` comes first** so it uses an index and shrinks the documents before anything else. Then `$unwind` the items, `$group` by productId with `$sum`, `$sort`, `$limit` (the optimizer coalesces sort + limit into a top-k). If you need product names: `$lookup` **after** the `$limit`, on 5 documents only, not before grouping a million.',
        ),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'mongodb', code: `db.orders.aggregate([
  { $match: { status: "paid", createdAt: { $gte: new Date(Date.now() - 30 * 864e5) } } },
  { $unwind: "$items" },
  { $group: {
      _id: "$items.productId",
      revenue: { $sum: { $multiply: ["$items.price", "$items.qty"] } },
      units: { $sum: "$items.qty" }
  } },
  { $sort: { revenue: -1 } },
  { $limit: 5 },
  { $lookup: { from: "products", localField: "_id", foreignField: "_id", as: "product" } },
  { $project: { _id: 0, name: { $first: "$product.name" }, revenue: 1, units: 1 } }
])` },
        followUps: [t('الـ aggregation وصلت لحد الـ 100MB memory. تعمل إيه؟', 'The aggregation hit the 100MB memory limit. What do you do?')],
        mistakes: [t('`$lookup` في أول الـ pipeline على الـ collection كلها', '`$lookup` at the start of the pipeline over the entire collection')],
      },
      {
        q: t('Mongo بيدعم transactions؟ وإمتى تحتاجها؟', 'Does Mongo support transactions? When do you need them?'),
        a: t(
          "أي عملية على **document واحد** atomic دايمًا (حتى لو بتعدل nested arrays)، وده سبب إن الـ embedding بيقلل الحاجة للـ transactions. Multi-document ACID transactions موجودة من **4.0** (replica sets) و **4.2** (sharded clusters). بتحتاجها لما لازم تعدل أكتر من document مع بعض (تحويل رصيد بين حسابين). التكلفة: أداء أقل، حد زمني (60 ثانية default)، وممكن ترمي `TransientTransactionError` ولازم retry (الـ driver بيعمل ده في `withTransaction`). لو بتستخدم transactions في كل حتة، غالبًا الـ schema محتاج مراجعة أو SQL أنسب.",
          'Any operation on a **single document** is always atomic (even when modifying nested arrays), which is why embedding reduces the need for transactions. Multi-document ACID transactions exist since **4.0** (replica sets) and **4.2** (sharded clusters). You need them when several documents must change together (transferring balance between two accounts). Cost: lower performance, a time limit (60 seconds by default), and possible `TransientTransactionError` requiring a retry (the driver does this in `withTransaction`). If you use transactions everywhere, the schema probably needs revisiting, or SQL fits better.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'javascript', code: `const session = client.startSession();
await session.withTransaction(async () => {
  const r = await accounts.updateOne(
    { _id: from, balance: { $gte: amount } },
    { $inc: { balance: -amount } }, { session });
  if (r.modifiedCount !== 1) throw new Error('Insufficient funds');
  await accounts.updateOne({ _id: to }, { $inc: { balance: amount } }, { session });
}, { writeConcern: { w: 'majority' } });` },
        followUps: [t('ليه الـ transactions محتاجة replica set حتى في dev؟', 'Why do transactions need a replica set even in dev?')],
        mistakes: [t('القول إن Mongo مش بيدعم ACID خالص', 'Claiming Mongo has no ACID support at all')],
      },
      {
        q: t('Replica set: بيشتغل إزاي؟ وإيه هو `writeConcern: majority`؟', 'Replica set: how does it work? What is `writeConcern: majority`?'),
        a: t(
          "Primary واحد بياخد كل الـ writes، وsecondaries بتنسخ الـ **oplog**. لو الـ primary وقع، الباقي بيعملوا **election** (عادة خلال ثواني) ومحتاجين **أغلبية** — عشان كده 3 nodes مش 2. `writeConcern: { w: 1 }` الـ write بيرجع أول ما الـ primary يكتبه — لو وقع قبل النسخ والـ election حصل، الـ write ده **بيتعمله rollback** (يضيع). `w: 'majority'` (الـ default من 5.0) الـ write بيرجع بعد ما أغلبية الـ nodes تكتبه ⇒ مش هيضيع في failover. `readConcern: 'majority'` بيضمن إنك متقراش data ممكن تتعملها rollback. وقراءة من secondaries (`readPreference`) معناها ممكن تقرا data قديمة.",
          'One primary takes all writes, and secondaries replicate the **oplog**. If the primary dies, the rest hold an **election** (usually within seconds) needing a **majority** — hence 3 nodes, not 2. With `writeConcern: { w: 1 }` the write returns once the primary has it — if it dies before replication and an election happens, that write is **rolled back** (lost). `w: \'majority\'` (the default since 5.0) returns after a majority of nodes have it => it survives failover. `readConcern: \'majority\'` ensures you never read data that might be rolled back. Reading from secondaries (`readPreference`) means you may read stale data.',
        ),
        level: 'advanced',
        kind: 'concept',
        followUps: [t('إيه دور الـ arbiter وليه مش مستحب؟', 'What is an arbiter and why is it discouraged?')],
        mistakes: [t('replica set من 2 nodes فقط', 'A two-node replica set')],
      },
      {
        q: t('إزاي تختار shard key؟', 'How do you choose a shard key?'),
        a: t(
          "الـ shard key بيحدد إزاي الـ documents تتوزع على الـ shards. محتاج: 1) **High cardinality** (قيم كتير مختلفة). 2) **توزيع متساوي للـ writes** — مفيش hot shard. 3) **Query isolation**: أغلب الـ queries فيها الـ shard key فبتروح لـ shard واحد (targeted) بدل **scatter-gather** على الكل. أمثلة سيئة: `createdAt` لوحده (monotonic ⇒ كل الـ inserts على آخر chunk = hot shard)، `country` (cardinality قليلة). كويس: `{ tenantId: 1, _id: 1 }` لـ SaaS، أو **hashed** `_id` لتوزيع متساوي (بس range queries بتبقى scatter). من 5.0 فيه resharding بس مكلف، فالاختيار لسه مهم جدًا.",
          'The shard key determines how documents spread across shards. You need: 1) **High cardinality** (many distinct values). 2) **Even write distribution** — no hot shard. 3) **Query isolation**: most queries include the shard key, so they hit one shard (targeted) instead of **scatter-gather** across all. Bad examples: `createdAt` alone (monotonic => all inserts hit the last chunk = a hot shard), `country` (low cardinality). Good: `{ tenantId: 1, _id: 1 }` for SaaS, or a **hashed** `_id` for even spread (but range queries become scatter-gather). Resharding exists since 5.0 but is expensive, so the choice still matters a lot.',
        ),
        level: 'advanced',
        kind: 'system-design',
        followUps: [t('إمتى أصلًا تعمل sharding؟', 'When should you shard at all?')],
        mistakes: [t('sharding قبل ما تستنفد الـ indexes والـ vertical scaling', 'Sharding before exhausting indexes and vertical scaling')],
      },
      {
        q: t('اذكر schema design patterns في Mongo استخدمتها.', 'Name MongoDB schema design patterns you have used.'),
        a: t(
          "**Bucket**: بدل document لكل قراءة sensor، document لكل ساعة فيه array بالقراءات ⇒ documents وindexes أقل (والـ time-series collections من 5.0 بتعمل ده built-in). **Computed**: خزّن `ratingAvg` و `ratingCount` وحدثهم مع كل review بدل ما تحسب كل مرة. **Extended reference**: انسخ الحقول اللي بتتعرض كتير (اسم الـ author) جوه الـ post لتجنب `$lookup`. **Outlier**: لو 99% من الكتب ليها أقل من 50 review بس كام كتاب ليهم آلاف، flag `hasOverflow` و documents إضافية للـ outliers. **Schema versioning**: حقل `schemaVersion` والكود يتعامل مع النسختين أثناء الـ migration التدريجي.",
          '**Bucket**: instead of one document per sensor reading, one document per hour holding an array of readings => fewer documents and index entries (time-series collections since 5.0 do this natively). **Computed**: store `ratingAvg` and `ratingCount` and update them with each review instead of recomputing. **Extended reference**: copy frequently displayed fields (the author\'s name) into the post to avoid `$lookup`. **Outlier**: if 99% of books have under 50 reviews but a few have thousands, set a `hasOverflow` flag with extra documents for the outliers. **Schema versioning**: a `schemaVersion` field, with code handling both versions during gradual migration.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('الـ extended reference بيعمل duplication. إزاي تحافظ عليه متزامن؟', 'Extended reference duplicates data. How do you keep it in sync?')],
        mistakes: [t('تصميم collections زي جداول SQL normalized واستخدام `$lookup` في كل query', 'Designing collections like normalized SQL tables and using `$lookup` in every query')],
      },
      {
        q: t('إمتى ماتختارش MongoDB؟', 'When would you not choose MongoDB?'),
        a: t(
          "لما الـ data **relational بطبيعتها** وفيها علاقات many-to-many كتير وqueries ad-hoc بتعمل joins بطرق مش متوقعة (ERP، accounting، reporting معقد). لما محتاج **constraints قوية** (FKs، unique عبر علاقات، CHECKs) والـ consistency أهم حاجة (الفلوس — ممكن في Mongo بس أصعب). لما الفريق كله خبرته SQL ومفيش سبب واضح. Mongo يلمع في: schemas متغيرة (CMS، catalogs)، documents طبيعية (user profiles، events)، write-heavy مع horizontal scaling. والحقيقة إن Postgres بـ JSONB بيغطي كتير من حالات \"محتاج flexible schema\".",
          'When data is **inherently relational** with many many-to-many relationships and ad-hoc queries joining in unpredictable ways (ERP, accounting, complex reporting). When you need **strong constraints** (FKs, cross-relation uniqueness, CHECKs) and consistency is paramount (money — possible in Mongo but harder). When the whole team knows SQL and there is no clear reason to switch. Mongo shines with: evolving schemas (CMS, catalogs), naturally document-shaped data (user profiles, events), write-heavy workloads with horizontal scaling. And Postgres with JSONB covers many "we need a flexible schema" cases.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('الـ "schemaless" ميزة ولا خطر؟', 'Is "schemaless" a feature or a risk?')],
        mistakes: [t('اختيار Mongo عشان "مش عايز أعمل migrations"', 'Choosing Mongo because "I do not want to write migrations"')],
      },
      {
        q: t('`find` بطيء رغم وجود index. بتشخص إزاي؟', '`find` is slow despite an index. How do you diagnose it?'),
        a: t(
          "1) `explain('executionStats')`: هل `COLLSCAN` ولا `IXSCAN`؟ وكام `totalKeysExamined` و `totalDocsExamined` مقارنة بـ `nReturned`؟ نسبة كبيرة = الـ index مش selective أو مش متناسب مع الـ query. 2) فيه `SORT` stage في memory؟ ⇒ رتب الـ index بـ ESR. 3) استخدام `$regex` من غير anchor (`/term/` مش `/^term/`)، أو `$ne`/`$nin` (مش selective)، أو `$where`. 4) الـ projection بترجع documents ضخمة؟ رجع الحقول المطلوبة بس. 5) الـ **database profiler** أو `$currentOp` للـ slow queries، والـ Atlas Performance Advisor. 6) الـ working set (indexes + hot data) أكبر من الـ RAM؟ ⇒ disk reads.",
          '1) `explain(\'executionStats\')`: `COLLSCAN` or `IXSCAN`? How do `totalKeysExamined` and `totalDocsExamined` compare to `nReturned`? A high ratio means the index is not selective or does not match the query. 2) An in-memory `SORT` stage? => reorder the index by ESR. 3) Unanchored `$regex` (`/term/` instead of `/^term/`), `$ne`/`$nin` (not selective), or `$where`. 4) Is the projection returning huge documents? Return only needed fields. 5) The **database profiler** or `$currentOp` for slow queries, and the Atlas Performance Advisor. 6) Is the working set (indexes + hot data) larger than RAM? => disk reads.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('إزاي تبني index على collection كبيرة في production؟', 'How do you build an index on a large production collection?')],
        mistakes: [t('النظر لـ `executionTimeMillis` بس من غير الـ docs examined', 'Looking only at `executionTimeMillis` and not docs examined')],
      },
    ],
    related: ['mongodb', 'db-design', 'interview-prep-sql', 'interview-prep-db-design', 'interview-prep-node'],
    realWorld: [
      t('أشهر مشكلة Mongo في الـ production: unbounded arrays وdocuments بتكبر لحد ما الـ updates تبقى بطيئة جدًا.', 'The most common production Mongo problem: unbounded arrays and documents that grow until updates crawl.'),
      t('MongoDB نشرت "Building with Patterns" — مرجع رسمي للـ patterns اللي فوق وبتتسأل عنها كتير.', 'MongoDB published "Building with Patterns" — the official reference for the patterns above, frequently asked about.'),
    ],
  },
];
export default lessons;
