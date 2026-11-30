import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * mongodb module: replica sets, elections, write concern, read concern,
 * read preference, and sharded clusters.
 */
const lesson: Lesson = {
  id: 'mongodb-replication-sharding',
  title: t('الـ Replica sets والـ Sharding و Read/Write concerns', 'Replica Sets, Sharding and Read/Write Concerns'),
  summary: t(
    'إزاي الـ replica set بيدي high availability بالـ oplog والـ elections، إزاي تتحكم في الـ durability بالـ write concern وفي الـ consistency بالـ read concern والـ read preference، وإزاي الـ sharded cluster بيوزع الداتا بالـ shard key.',
    'How a replica set provides high availability with the oplog and elections, how to control durability with write concern and consistency with read concern and read preference, and how a sharded cluster distributes data by shard key.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['mongodb-indexes', 'mongodb-transactions-atomicity'],
  objectives: [
    t('تشرح الـ primary والـ secondaries والـ oplog والـ elections', 'Explain the primary, secondaries, oplog and elections'),
    t('تختار write concern مناسب (w:1، w:majority، j:true)', 'Choose an appropriate write concern (w:1, w:majority, j:true)'),
    t('تفرق بين read concern levels و read preferences', 'Distinguish read concern levels from read preferences'),
    t('تفهم مكونات الـ sharded cluster وتختار shard key', 'Understand sharded cluster components and choose a shard key'),
  ],
  sections: [
    sec('replica-set', t('الـ Replica set', 'The replica set'), [
      p(
        "الـ replica set = مجموعة `mongod` (عادة 3) شايلين نفس الداتا. واحد **primary** بيستقبل كل الكتابات، والباقي **secondaries** بينسخوا التغييرات من الـ **oplog** (operations log: collection خاص فيه كل عملية كتابة بشكل idempotent). لو الـ primary وقع، الباقيين بيعملوا **election** ويختاروا primary جديد في ثواني، والـ driver بيلاقيه لوحده.",
        "A replica set is a group of `mongod` processes (usually 3) holding the same data. One **primary** accepts all writes, and the **secondaries** copy changes from the **oplog** (operations log: a special collection recording every write in idempotent form). If the primary fails, the rest hold an **election** and pick a new primary within seconds, and the driver discovers it automatically.",
      ),
      diagram(`
        flowchart LR
          App["App + driver"] -- "writes and default reads" --> P[("Primary")]
          P -- "oplog" --> S1[("Secondary 1")]
          P -- "oplog" --> S2[("Secondary 2")]
          S1 <-. "heartbeats" .-> S2
          S1 <-. "heartbeats" .-> P
      `, t('Replica set من 3 members: لو الـ primary وقع، secondary بيتنخب', 'A 3-member replica set: if the primary fails, a secondary is elected')),
      ul(
        ["**ليه 3 مش 2؟** الـ election محتاج **majority** من الأصوات. مع 2، لو واحد وقع الباقي نص بس فمفيش primary. مع 3، اتنين = majority.", "**Why 3 and not 2?** An election needs a **majority** of votes. With 2, if one fails the survivor is only half, so no primary. With 3, two form a majority."],
        ["**Arbiter:** member بيصوّت بس ومش شايل داتا. رخيص بس بيضعف الـ `w: majority`؛ الأحسن 3 data-bearing members.", "**Arbiter:** a member that votes but holds no data. Cheap, but it weakens `w: majority`; three data-bearing members are better."],
        ["**Hidden / delayed members:** secondary مخفي عن الـ app للـ backups أو analytics، أو متأخر عمداً ساعة كحماية من الأخطاء.", "**Hidden / delayed members:** a secondary hidden from the app for backups or analytics, or deliberately delayed by an hour as protection against mistakes."],
      ),
      code('javascript', `
        // mongosh
        rs.status().members.map((m) => ({ name: m.name, state: m.stateStr, lagSec: m.optimeDate }));
        rs.printSecondaryReplicationInfo();   // replication lag per secondary

        // connection string lists several hosts + the set name
        // mongodb://db1:27017,db2:27017,db3:27017/shop?replicaSet=rs0
      `),
    ]),
    sec('write-concern', t('الـ Write concern: إمتى نقول "اتحفظ"؟', 'Write concern: when is a write "saved"?'),
      [
        p(
          "الـ write concern بيحدد الـ primary يستنى إيه قبل ما يرد بـ OK. كل ما تستنى أكتر، كل ما الـ durability تزيد والـ latency تزيد.",
          "Write concern defines what the primary waits for before acknowledging. The more you wait, the higher the durability and the latency.",
        ),
        table(
          [t('الإعداد', 'Setting'), t('المعنى', 'Meaning'), t('الخطر', 'Risk')],
          ['`w: 0`', t('مش بيستنى رد خالص', 'No acknowledgment at all'), t('ممكن تضيع من غير ما تعرف', 'Writes may vanish silently')],
          ['`w: 1`', t('الـ primary طبقها في الـ memory', 'The primary applied it in memory'), t('لو الـ primary وقع قبل النسخ، ممكن الكتابة تترجع (rollback)', 'If the primary dies before replicating, the write may be rolled back')],
          ['`w: "majority"`', t('أغلب الـ members أكدوا', 'A majority of members acknowledged'), t('latency أعلى شوية؛ ده الـ default من 5.0', 'Slightly higher latency; the default since 5.0')],
          ['`j: true`', t('اتكتبت في الـ journal على الـ disk', 'Written to the on-disk journal'), t('أبطأ؛ مع majority بيبقى ضمان قوي', 'Slower; combined with majority it is a strong guarantee')],
          ['`wtimeout`', t('أقصى وقت انتظار', 'Maximum wait'), t('الـ timeout مش معناه إن الكتابة اتلغت', 'A timeout does not mean the write was undone')],
        ),
        code('javascript', `
          // per operation
          await orders.insertOne(order, { writeConcern: { w: 'majority', j: true, wtimeoutMS: 5000 } });

          // fire-and-forget analytics where loss is acceptable
          await events.insertOne(evt, { writeConcern: { w: 1 } });
        `),
        version(
          "من MongoDB 5.0 الـ default write concern بقى `w: \"majority\"` (لو مفيش arbiters تقلب الحسبة). النسخ الأقدم كان default بتاعها `w: 1`.",
          "Since MongoDB 5.0 the default write concern is `w: \"majority\"` (unless arbiters change the math). Older versions defaulted to `w: 1`.",
        ),
      ]),
    sec('read', t('الـ Read concern والـ Read preference', 'Read concern and read preference'), [
      p(
        "سؤالين مختلفين: **Read preference** = أقرا من **مين**؟ (primary ولا secondary). **Read concern** = أقرا **أنهي نسخة** من الداتا؟ (أي حاجة موجودة ولا اللي اتأكدت على الـ majority بس).",
        "Two different questions: **Read preference** = read **from whom**? (primary or secondary). **Read concern** = read **which version** of the data? (whatever exists, or only what a majority has confirmed).",
      ),
      table(
        ['Read preference', t('بيقرا من', 'Reads from'), t('مناسب لـ', 'Fits')],
        ['`primary` (default)', 'primary', t('أحدث داتا دايماً', 'Always the latest data')],
        ['`primaryPreferred`', t('primary ولو مش متاح secondary', 'Primary, falling back to secondary'), t('قراءة وقت الـ failover', 'Reads during failover')],
        ['`secondary`', 'secondary', t('reports و analytics تقبل تأخير', 'Reports and analytics tolerating lag')],
        ['`secondaryPreferred`', t('secondary ولو مش متاح primary', 'Secondary, falling back to primary'), t('تخفيف الحمل', 'Offloading reads')],
        ['`nearest`', t('الأقل latency', 'Lowest latency member'), t('multi-region', 'Multi-region')],
      ),
      table(
        ['Read concern', t('بيرجع', 'Returns')],
        ['`local`', t('أحدث داتا على الـ node ده، حتى لو ممكن تترجع', 'Latest data on this node, even if it might be rolled back')],
        ['`majority`', t('داتا اتأكدت على الـ majority، مستحيل تترجع', 'Data acknowledged by a majority; never rolled back')],
        ['`linearizable`', t('أقوى ضمان على document واحد من الـ primary؛ أبطأ', 'Strongest guarantee for a single document from the primary; slower')],
        ['`snapshot`', t('snapshot متسق (جوه الـ transactions)', 'A consistent snapshot (inside transactions)')],
      ),
      h('الـ Causal consistency', 'Causal consistency'),
      p(
        "لو بتقرا من secondaries وعايز تشوف الكتابة اللي لسه عاملها (read-your-writes)، استخدم **causally consistent session**: الـ driver بيبعت `afterClusterTime` فالـ secondary يستنى لحد ما يلحق.",
        "If you read from secondaries and need to see your own write (read-your-writes), use a **causally consistent session**: the driver sends `afterClusterTime` so the secondary waits until it catches up.",
      ),
      code('javascript', `
        const session = client.startSession({ causalConsistency: true });
        const opts = { session, readPreference: 'secondaryPreferred',
                       readConcern: { level: 'majority' }, writeConcern: { w: 'majority' } };
        await users.updateOne({ _id: id }, { $set: { name: 'Mona' } }, opts);
        const u = await users.findOne({ _id: id }, opts);   // sees "Mona" even on a secondary
        await session.endSession();
      `),
      warn(
        "القراءة من secondaries مش \"scaling مجاني\": الداتا ممكن تكون متأخرة، وكل secondary بيعمل نفس شغل الكتابة اللي بيعمله الـ primary. استخدمها لـ workloads معينة (analytics، geo-local reads)، مش كحل عام للأداء.",
        "Reading from secondaries is not \"free scaling\": data may be stale, and each secondary performs the same write work as the primary. Use it for specific workloads (analytics, geo-local reads), not as a general performance fix.",
      ),
    ]),
    sec('sharding', t('الـ Sharded cluster', 'The sharded cluster'), [
      p(
        "لما الداتا أو الكتابة تكبر على replica set واحد، بتعمل **sharding**: كل **shard** هو replica set شايل جزء من الداتا. الـ app بيكلم **mongos** (router) اللي بيعرف من الـ **config servers** كل جزء فين.",
        "When data or writes outgrow one replica set, you **shard**: each **shard** is a replica set holding part of the data. The app talks to **mongos** (a router) which learns from the **config servers** where each part lives.",
      ),
      diagram(`
        flowchart TB
          App["App"] --> M1["mongos"]
          App --> M2["mongos"]
          M1 --> CS[("Config servers - replica set")]
          M1 --> SH1[("Shard A - replica set")]
          M1 --> SH2[("Shard B - replica set")]
          M1 --> SH3[("Shard C - replica set")]
          M2 --> SH1
          M2 --> SH2
          M2 --> SH3
      `),
      ul(
        ["الداتا بتتقسم لـ **chunks** (ranges من الـ shard key)، والـ **balancer** بينقلها بين الـ shards عشان التوزيع يفضل متساوي.", "Data is split into **chunks** (ranges of the shard key), and the **balancer** migrates them between shards to keep distribution even."],
        ["Query فيها الـ shard key = **targeted query** لـ shard واحد. من غيره = **scatter-gather** على كل الـ shards (بطيء).", "A query including the shard key is a **targeted query** to one shard. Without it, a **scatter-gather** hits every shard (slow)."],
        ["**Ranged sharding:** مناسب للـ range queries بس key زي `createdAt` بيعمل hot shard. **Hashed sharding:** توزيع متساوي بس الـ range queries بتلف.", "**Ranged sharding:** good for range queries, but a key like `createdAt` creates a hot shard. **Hashed sharding:** even distribution, but range queries scatter."],
      ),
      code('javascript', `
        sh.enableSharding('shop');
        // compound shard key: tenant targeting + good cardinality
        sh.shardCollection('shop.orders', { tenantId: 1, _id: 1 });
        // or hashed for even write distribution
        sh.shardCollection('shop.events', { deviceId: 'hashed' });
        sh.status();
      `, {
        notes: [
          [3, 'أغلب الـ queries فيها tenantId فبتروح لـ shard واحد، والـ `_id` بيزود الـ cardinality عشان tenant كبير يتقسم.', 'Most queries include tenantId so they target one shard, and `_id` adds cardinality so a large tenant can be split.'],
        ],
      }),
      table(
        [t('الـ Shard key', 'Shard key'), t('التقييم', 'Assessment')],
        ['`{ createdAt: 1 }`', t('سيء: كل الكتابات الجديدة على آخر chunk (hot shard)', 'Bad: all new writes hit the last chunk (hot shard)')],
        ['`{ country: 1 }`', t('سيء: cardinality قليلة، chunks مش هتتقسم', 'Bad: low cardinality; chunks cannot split')],
        ['`{ userId: \'hashed\' }`', t('كويس للكتابة؛ queries بالـ userId targeted', 'Good for writes; userId queries are targeted')],
        ['`{ tenantId: 1, _id: 1 }`', t('ممتاز لـ SaaS', 'Excellent for SaaS')],
      ),
      version(
        "من MongoDB 5.0 تقدر تغير الـ shard key بـ `reshardCollection`، ومن 4.4 تقدر تزود suffix fields بـ `refineCollectionShardKey`. قبل كده الـ shard key كان ثابت للأبد.",
        "Since MongoDB 5.0 you can change a shard key with `reshardCollection`, and since 4.4 add suffix fields with `refineCollectionShardKey`. Before that the shard key was permanent.",
      ),
      best(
        "متعملش sharding بدري. replica set واحد على hardware كويس بيشيل terabytes. ابدأ بـ indexes صح، وschema صح، وvertical scaling، وفكر في الـ sharding لما الكتابة أو حجم الـ working set يعدي سيرفر واحد.",
        "Do not shard early. A single replica set on good hardware handles terabytes. Start with correct indexes, a correct schema and vertical scaling, and consider sharding when writes or the working set exceed one server.",
      ),
      mistake(
        "تختار shard key من غير ما تبص على الـ queries، فأغلب الـ queries تبقى scatter-gather والأداء أسوأ من قبل الـ sharding.",
        "Choosing a shard key without looking at the queries, so most become scatter-gather and performance is worse than before sharding.",
      ),
      info(
        "المفاهيم العامة للـ replication والـ sharding (lag، hot shards، اختيار المفتاح) في [[db-design|موديول Database Design]].",
        "General replication and sharding concepts (lag, hot shards, key selection) are in the [[db-design|Database Design module]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه الـ replica set عادة 3 members؟', 'Why does a replica set usually have 3 members?'),
      options: [t('عشان السرعة', 'For speed'), t('عشان الـ election يلاقي majority لو واحد وقع', 'So elections still have a majority if one fails'), t('MongoDB بيشترط', 'MongoDB requires exactly 3'), t('عشان الـ sharding', 'For sharding')],
      answer: 1,
      explanation: t('2 من 3 = majority، فيفضل فيه primary.', '2 of 3 is a majority, so a primary remains.'),
      difficulty: 'beginner',
    },
    {
      q: t('كتابة بـ `w: 1` اتأكدت والـ primary مات بعدها بلحظة. إيه اللي ممكن يحصل؟', 'A `w: 1` write was acknowledged and the primary died a moment later. What can happen?'),
      options: [t('مستحيل تضيع', 'It can never be lost'), t('ممكن تترجع (rollback) لو مااتنسختش', 'It may be rolled back if not replicated'), t('الـ cluster يقف', 'The cluster stops'), t('تتكرر', 'It is duplicated')],
      answer: 1,
      explanation: t('`w: majority` بيمنع ده.', '`w: majority` prevents this.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الفرق بين read preference و read concern؟', 'Difference between read preference and read concern?'),
      options: [t('مفيش', 'None'), t('preference = من مين، concern = أنهي نسخة من الداتا', 'Preference = from whom; concern = which version of data'), t('الاتنين للكتابة', 'Both are for writes'), t('concern للـ sharding بس', 'Concern is only for sharding')],
      answer: 1,
      explanation: t('سؤالين مستقلين بيتظبطوا مع بعض.', 'Two independent knobs configured together.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أسوأ shard key لـ collection logs بتتكتب باستمرار؟', 'Worst shard key for a continuously written logs collection?'),
      options: ['`{ createdAt: 1 }`', "`{ deviceId: 'hashed' }`", '`{ deviceId: 1, createdAt: 1 }`', "`{ _id: 'hashed' }`"],
      answer: 0,
      explanation: t('قيمة بتزيد دايماً = كل الكتابات على shard واحد.', 'A monotonically increasing value sends every write to one shard.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('اختار الإعدادات لـ 3 عمليات', 'Pick settings for 3 operations'),
      difficulty: 'intermediate',
      requirements: [
        t('(أ) تسجيل دفع: مستحيل يضيع.', '(a) Recording a payment: must never be lost.'),
        t('(ب) تسجيل page view للـ analytics: الأداء أهم من الدقة.', '(b) Logging a page view for analytics: performance over accuracy.'),
        t('(ج) report شهري تقيل: مش عايزينه يضغط على الـ primary.', '(c) A heavy monthly report: must not load the primary.'),
      ],
      solution: {
        lang: 'javascript',
        code: `// (a) durable payment
await payments.insertOne(p, { writeConcern: { w: 'majority', j: true } });

// (b) cheap analytics write
await pageViews.insertOne(v, { writeConcern: { w: 1 } });

// (c) report on secondaries (ideally a hidden/analytics member), majority-committed data
const cursor = orders.aggregate(pipeline, {
  readPreference: 'secondary',
  readConcern: { level: 'majority' },
  allowDiskUse: true,
});`,
      },
      explanation: t(
        'الدفع محتاج majority + journal عشان ميترجعش. الـ page views تقبل خسارة نادرة. الـ report على secondary بيبعد الحمل عن الـ primary، والـ majority read concern بيضمن داتا مش هتترجع.',
        'Payments need majority plus journal so they are never rolled back. Page views tolerate rare loss. Running the report on a secondary moves load off the primary, and majority read concern guarantees data that will not be rolled back.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح إيه اللي بيحصل لما الـ primary يقع.', 'Explain what happens when the primary fails.'),
      a: t(
        'الـ secondaries بيلاحظوا غياب الـ heartbeats (حوالي 10 ثواني افتراضياً)، واحد بيرشح نفسه، ولو أخد majority بيبقى primary. الـ drivers بتكتشف الـ topology الجديدة، والـ retryable writes بتعيد الكتابات اللي فشلت. أي كتابات بـ w:1 مااتنسختش ممكن تتعمل rollback لما الـ primary القديم يرجع.',
        'Secondaries notice missing heartbeats (about 10 seconds by default), one stands for election, and with a majority it becomes primary. Drivers discover the new topology and retryable writes retry failed writes. Any w:1 writes not replicated may be rolled back when the old primary rejoins.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تختار shard key؟', 'How do you choose a shard key?'),
      a: t(
        'Cardinality عالية، frequency متوازنة (مفيش قيمة واحدة مسيطرة)، مش monotonic، وموجود في أغلب الـ queries عشان تبقى targeted. غالباً compound زي (tenantId, _id) أو hashed key للكتابات العالية. وأتأكد بـ analyzeShardKey (7.0+) قبل التنفيذ.',
        'High cardinality, balanced frequency (no dominant value), non-monotonic, and present in most queries so they are targeted. Often a compound such as (tenantId, _id) or a hashed key for heavy writes. I validate with analyzeShardKey (7.0+) before committing.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('المستخدم عدّل حاجة ومش شايفها، والـ app بيقرا من secondaries. تعمل إيه؟', 'A user edits something and cannot see it; the app reads from secondaries. What do you do?'),
      a: t(
        'ده replication lag. إما أقرا بيانات المستخدم نفسه من الـ primary، أو أستخدم causally consistent sessions مع majority read/write concern فالـ secondary يستنى لحد ما يلحق، أو أرجع للـ primary كـ default وأخلي الـ secondaries للـ analytics بس.',
        'That is replication lag. Either read the user\'s own data from the primary, use causally consistent sessions with majority read/write concerns so the secondary waits to catch up, or default to the primary and reserve secondaries for analytics.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['mongodb-transactions-atomicity', 'mongodb-production', 'mongodb-indexes', 'db-design', 'distributed'],
  realWorld: [
    t('MongoDB Atlas بيشغّل كل cluster كـ replica set من 3 nodes على الأقل في availability zones مختلفة.', 'MongoDB Atlas runs every cluster as a replica set of at least 3 nodes across availability zones.'),
    t('تطبيقات SaaS كبيرة بتعمل shard بالـ tenantId.', 'Large SaaS applications shard by tenantId.'),
    t('Analytics nodes في Atlas هي secondaries مخصصة للـ reports عشان متأثرش على الـ app.', 'Atlas analytics nodes are secondaries dedicated to reports so they do not affect the app.'),
  ],
};

export default [lesson];
