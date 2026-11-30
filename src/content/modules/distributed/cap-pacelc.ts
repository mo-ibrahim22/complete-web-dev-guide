import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, info, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'distributed-cap-pacelc',
  title: t('نظرية CAP و PACELC: Consistency و Availability و Partition Tolerance', 'CAP and PACELC: Consistency, Availability and Partition Tolerance'),
  summary: t(
    'إيه اللي CAP بتقوله فعلاً (ومش بتقوله)، يعني إيه C و A و P بالظبط، ليه الاختيار الحقيقي بين CP و AP وقت الـ partition، وإزاي PACELC بتكمل الصورة بالـ latency في الوقت العادي.',
    'What CAP actually says (and does not say), the precise meaning of C, A and P, why the real choice is CP vs AP during a partition, and how PACELC completes the picture with latency in normal operation.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['distributed-fundamentals'],
  objectives: [
    t('تعرّف C و A و P بالتعريف الدقيق بتاع Gilbert و Lynch', 'Define C, A and P precisely as in Gilbert and Lynch'),
    t('تفهم ليه "اختار 2 من 3" وصف مضلل', 'Understand why "pick 2 of 3" is misleading'),
    t('تصنف databases حقيقية (Postgres، MongoDB، Cassandra، DynamoDB، etcd) على CAP و PACELC', 'Classify real databases (Postgres, MongoDB, Cassandra, DynamoDB, etcd) under CAP and PACELC'),
    t('تختار CP ولا AP لكل feature حسب الـ business', 'Choose CP or AP per feature based on business needs'),
  ],
  sections: [
    sec('definitions', t('الحروف التلاتة بدقة', 'The three letters, precisely'), [
      p(
        'Eric Brewer قال الفكرة سنة 2000، و Gilbert و Lynch أثبتوها سنة 2002. التعريفات في الإثبات أضيق بكتير من الاستخدام اليومي للكلمات دي، وده سبب نص اللخبطة.',
        'Eric Brewer stated the idea in 2000; Gilbert and Lynch proved it in 2002. The definitions in the proof are much narrower than everyday use of these words, which causes half the confusion.',
      ),
      table(
        [t('الحرف', 'Letter'), t('التعريف في CAP', 'CAP definition'), t('اللي الناس فاكراه غلط', 'Common misreading')],
        [t('**C** Consistency', '**C** Consistency'), t('**Linearizability**: كل read بيشوف آخر write اتعمله ack، كأن فيه نسخة واحدة بس من الداتا', '**Linearizability**: every read sees the latest acknowledged write, as if there were a single copy of the data'), t('الـ C بتاعة ACID (constraints و invariants) — دي حاجة تانية خالص', 'The C in ACID (constraints and invariants) — a completely different thing')],
        [t('**A** Availability', '**A** Availability'), t('كل request يوصل لـ node **شغال** لازم ياخد رد غير error (من غير حد زمني)', 'Every request reaching a **non-failed** node must get a non-error response (no time bound)'), t('uptime 99.99% — دي availability تشغيلية مش CAP', '99.99% uptime — that is operational availability, not CAP')],
        [t('**P** Partition tolerance', '**P** Partition tolerance'), t('النظام يكمل يشتغل حتى لو الـ network ضيّع رسايل بين الـ nodes بشكل عشوائي', 'The system keeps operating even if the network drops arbitrary messages between nodes'), t('حاجة ممكن تختار تستغنى عنها', 'Something you can choose to give up')],
      ),
      diagram(t(`
        flowchart LR
          subgraph DC1["القاهرة"]
            N1[("Node A: balance = 100")]
          end
          subgraph DC2["الإسكندرية"]
            N2[("Node B: balance = 100")]
          end
          N1 -. "X الـ link وقع X" .- N2
          C1["Client 1: سحب 80"] --> N1
          C2["Client 2: سحب 80"] --> N2
      `, `
        flowchart LR
          subgraph DC1["Cairo"]
            N1[("Node A: balance = 100")]
          end
          subgraph DC2["Alexandria"]
            N2[("Node B: balance = 100")]
          end
          N1 -. "X link down X" .- N2
          C1["Client 1: withdraw 80"] --> N1
          C2["Client 2: withdraw 80"] --> N2
      `), t('وقت الـ partition: لو الاتنين وافقوا (A) هنصرف 160 من 100. لو رفضوا (C) يبقى مش available.', 'During a partition: if both accept (A) we pay out 160 from 100. If they refuse (C), they are not available.')),
    ]),
    sec('real-choice', t('الاختيار الحقيقي: CP ولا AP وقت الـ partition', 'The real choice: CP or AP during a partition'), [
      p(
        'الـ partitions **هتحصل** — مش اختيار (راجع [[distributed-fundamentals]]). فـ"CA system" مش موجود عملياً في نظام موزع؛ لو عندك database على جهاز واحد فده مش distributed أصلاً. يعني CAP بتقول: **لما يحصل partition**، لازم تختار:',
        'Partitions **will** happen — that is not a choice (see [[distributed-fundamentals]]). So a "CA system" does not really exist once you are distributed; a single-node database is simply not distributed. CAP therefore says: **when a partition occurs**, you must choose:',
      ),
      ul(
        ['**CP**: الـ node اللي مش قادر يتأكد إنه عنده آخر داتا يرفض (error أو timeout). الداتا صح، بس جزء من المستخدمين مش هيتخدم.', '**CP**: a node that cannot confirm it has the latest data refuses (error or timeout). Data stays correct, but some users are not served.'],
        ['**AP**: كل node يرد بالداتا اللي عنده، حتى لو قديمة، ويقبل writes ويعمل reconcile بعد ما الـ partition يخلص. دايماً متاح، بس ممكن تشوف داتا قديمة أو conflicts.', '**AP**: each node answers with whatever data it has, even if stale, accepts writes, and reconciles after the partition heals. Always responsive, but you may see stale data or conflicts.'],
      ),
      diagram(`
        flowchart TD
          S["Partition detected?"] -->|No| N["Normal operation: no CAP trade-off - see PACELC"]
          S -->|Yes| Q{"What matters more for THIS operation?"}
          Q -->|"Correctness: money, stock, unique usernames"| CP["CP: reject or block until quorum reachable"]
          Q -->|"Responsiveness: likes, feeds, carts, views"| AP["AP: serve local data, reconcile later"]
      `),
      tip(
        'الاختيار بيكون **لكل operation** مش لكل نظام. في نفس الـ e-commerce: الـ cart و الـ product reviews AP، والـ checkout و خصم المخزون CP.',
        'The choice is made **per operation**, not per system. In the same e-commerce site: the cart and product reviews are AP, while checkout and stock decrement are CP.',
      ),
    ]),
    sec('code', t('إزاي ده بيبان في الكود', 'How it shows up in code'), [
      p(
        'أغلب الـ databases بتديك knobs تختار بيها لكل query. MongoDB مثال كويس: الـ `readConcern` و `writeConcern` و `readPreference` بيحددوا أنت أقرب لـ CP ولا AP.',
        'Most databases give you per-query knobs. MongoDB is a good example: `readConcern`, `writeConcern` and `readPreference` decide whether you lean CP or AP.',
      ),
      code('typescript', `
        import { MongoClient } from 'mongodb';
        const client = new MongoClient(process.env.MONGO_URL!);
        const db = client.db('shop');

        // CP-leaning: decrement stock - must not oversell
        await db.collection('inventory').updateOne(
          { sku: 'IPHONE-16', qty: { $gte: 1 } },
          { $inc: { qty: -1 } },
          { writeConcern: { w: 'majority', wtimeoutMS: 2000 } },
        );

        // AP-leaning: product page view counter - staleness is fine
        const product = await db.collection('products').findOne(
          { sku: 'IPHONE-16' },
          { readPreference: 'secondaryPreferred', readConcern: { level: 'local' } },
        );
      `, {
        notes: [
          [9, '`w: majority`: الـ write ما يتعملوش ack غير لما أغلبية الـ replica set تكتبه. لو الـ primary في الجانب الأقلية من الـ partition، الـ write هيفشل بـ timeout — ده سلوك CP.', '`w: majority`: the write is only acknowledged once a majority of the replica set has it. If the primary is on the minority side of a partition, the write fails with a timeout — CP behaviour.'],
          [15, '`secondaryPreferred` + `local`: اقرا من أي secondary حتى لو متأخر — رد سريع ومتاح بس ممكن يكون stale (AP).', '`secondaryPreferred` + `local`: read from any secondary even if lagging — fast and available but possibly stale (AP).'],
        ],
      }),
      code('typescript', `
        // Cassandra: tunable consistency per query (replication factor 3)
        import { Client, types } from 'cassandra-driver';
        const cass = new Client({ contactPoints: ['cass1'], localDataCenter: 'eu-west', keyspace: 'social' });

        // AP: any single replica is enough - survives 2 of 3 replicas being unreachable
        await cass.execute('UPDATE post_likes SET likes = likes + 1 WHERE post_id = ?', [postId],
          { prepare: true, consistency: types.consistencies.one });

        // Stronger: QUORUM write + QUORUM read => R + W > N (2 + 2 > 3) - reads see latest write
        await cass.execute('INSERT INTO usernames (name, user_id) VALUES (?, ?) IF NOT EXISTS', [name, id],
          { prepare: true, consistency: types.consistencies.quorum });
      `, {
        notes: [
          [7, '`ONE`: أسرع وأكتر availability، بس read تاني ممكن يروح لـ replica ما وصلهاش الـ write.', '`ONE`: fastest and most available, but a later read may hit a replica that has not received the write.'],
          [10, '`IF NOT EXISTS` بيستخدم lightweight transaction (Paxos) — CP حقيقي، وأبطأ بكتير. الـ quorum math هنشرحه في [[distributed-replication]].', '`IF NOT EXISTS` uses a lightweight transaction (Paxos) — truly CP and much slower. Quorum math is covered in [[distributed-replication]].'],
        ],
      }),
    ]),
    sec('pacelc', t('PACELC: الجزء اللي CAP ناسيه', 'PACELC: the part CAP forgets'), [
      p(
        'CAP بتتكلم عن وقت الـ partition بس، اللي هو نادر. Daniel Abadi (2010) قال: **P**artition → **A** أو **C**؛ **E**lse (الوقت العادي) → **L**atency أو **C**onsistency. حتى من غير أي عطل، عشان تبقى consistent لازم تستنى replicas تانية تأكد — وده latency.',
        'CAP only talks about partitions, which are rare. Daniel Abadi (2010) said: on **P**artition choose **A** or **C**; **E**lse (normal operation) choose **L**atency or **C**onsistency. Even with no failure, staying consistent means waiting for other replicas to confirm — which costs latency.',
      ),
      table(
        [t('النظام', 'System'), t('وقت الـ partition', 'During partition'), t('الوقت العادي', 'Normal operation'), 'PACELC'],
        ['Postgres (sync replication)', 'C', 'C', 'PC/EC'],
        ['Postgres (async replicas, read from replicas)', t('C على الـ primary', 'C on primary'), t('L على الـ replicas', 'L on replicas'), 'PC/EL'],
        [t('MongoDB (افتراضي)', 'MongoDB (defaults)'), 'C', 'C', 'PC/EC'],
        ['Cassandra / ScyllaDB', 'A', 'L', 'PA/EL'],
        [t('DynamoDB (افتراضي eventual reads)', 'DynamoDB (default eventual reads)'), 'A', 'L', 'PA/EL'],
        ['etcd / ZooKeeper / Consul', 'C', 'C', 'PC/EC'],
        ['Google Spanner', 'C', t('C (بتكلفة latency لـ commit-wait)', 'C (paying commit-wait latency)'), 'PC/EC'],
      ),
      info(
        'التصنيفات دي تقريبية: أغلب الأنظمة الحديثة **tunable** — نفس الـ database ممكن تكون EL في query و EC في query تانية.',
        'These classifications are approximate: most modern systems are **tunable** — the same database can be EL for one query and EC for another.',
      ),
    ]),
    sec('decide', t('إزاي تقرر في تصميم حقيقي', 'How to decide in a real design'), [
      h('اسأل الـ business: "إيه أسوأ حاجة ممكن تحصل؟"', 'Ask the business: "what is the worst outcome?"'),
      table(
        [t('الـ Feature', 'Feature'), t('أسوأ حاجة لو stale/conflict', 'Worst case if stale/conflicting'), t('أسوأ حاجة لو unavailable', 'Worst case if unavailable'), t('القرار', 'Decision')],
        [t('رصيد المحفظة', 'Wallet balance'), t('صرف فلوس مش موجودة', 'Paying out money that does not exist'), t('المستخدم يستنى دقيقة', 'User waits a minute'), 'CP'],
        [t('حجز آخر كرسي في الطيارة', 'Booking the last airline seat'), t('overbooking', 'Overbooking'), t('رسالة "حاول تاني"', '"Try again" message'), t('CP (أو AP + تعويض)', 'CP (or AP + compensation)')],
        [t('سلة المشتريات', 'Shopping cart'), t('منتج اتمسح يرجع يظهر', 'A removed item reappears'), t('خسارة بيع', 'Lost sale'), 'AP'],
        [t('عداد اللايكات', 'Like counter'), t('الرقم غلط بكام لايك', 'Count off by a few'), t('الصفحة مش بتحمّل', 'Page does not load'), 'AP'],
        [t('اسم مستخدم unique', 'Unique username'), t('اتنين بنفس الاسم', 'Two users with the same name'), t('التسجيل يتأخر', 'Sign-up delayed'), 'CP'],
      ),
      p(
        'مثال Amazon الشهير (Dynamo paper 2007): السلة AP عشان "add to cart" لازم يشتغل دايماً، والـ conflicts بتتحل بالـ merge (union للمنتجات) — والنتيجة إن منتج اتمسح ممكن يرجع. ده trade-off مقبول للـ business، لكن مش مقبول للدفع.',
        'The famous Amazon example (Dynamo paper, 2007): the cart is AP because "add to cart" must always work, and conflicts are resolved by merging (union of items) — so a deleted item may reappear. That trade-off is acceptable to the business, but not for payments.',
      ),
      warn(
        'AP مش معناه "مفيش consistency". معناه إنك محتاج **استراتيجية conflict resolution** صريحة: last-write-wins (بيضيع داتا)، merge في الـ application، أو CRDTs. لو ما اخترتش، الـ database هتختار لك (غالباً LWW).',
        'AP does not mean "no consistency". It means you need an explicit **conflict-resolution strategy**: last-write-wins (loses data), application-level merge, or CRDTs. If you do not choose, the database will choose for you (usually LWW).',
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        'تقول "MongoDB هو CA" أو "اخترنا CA". مفيش CA في نظام موزع — الـ P مش اختياري.',
        'Saying "MongoDB is CA" or "we chose CA". There is no CA in a distributed system — P is not optional.',
      ),
      mistake(
        'تفتكر إن Postgres مع read replicas "strongly consistent". الـ replicas async افتراضياً؛ لو بتقرا منها بعد write على طول ممكن ما تلاقيش الـ row.',
        'Believing Postgres with read replicas is "strongly consistent". Replicas are async by default; reading from one right after a write may not find the row.',
      ),
      mistake(
        'تخلط بين CAP Consistency و ACID Consistency في الـ interview.',
        'Confusing CAP Consistency with ACID Consistency in an interview.',
      ),
      best(
        'وثّق في الـ design doc لكل entity: CP ولا AP، والـ conflict resolution إيه، والـ staleness المقبولة كام ثانية.',
        'Document per entity in the design doc: CP or AP, the conflict-resolution strategy, and the acceptable staleness in seconds.',
      ),
      best(
        'استخدم PACELC في الكلام عن الوقت العادي: أغلب قرارات التصميم الحقيقية latency vs consistency، مش partitions.',
        'Use PACELC when discussing normal operation: most real design decisions are latency vs consistency, not partitions.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ C في CAP معناها إيه بالظبط؟', 'What exactly does the C in CAP mean?'),
      options: [t('الـ constraints زي foreign keys', 'Constraints such as foreign keys'), t('Linearizability: كل read بيشوف آخر write', 'Linearizability: every read sees the latest write'), t('إن الـ transactions atomic', 'That transactions are atomic'), t('إن كل الـ nodes ليها نفس الـ schema', 'That all nodes share a schema')],
      answer: 1,
      explanation: t('الـ C في ACID حاجة تانية (invariants). CAP C = linearizability.', 'ACID C is a different concept (invariants). CAP C = linearizability.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه "CA system" مش اختيار واقعي في نظام موزع؟', 'Why is a "CA system" not a realistic choice for a distributed system?'),
      options: [t('عشان غالي', 'It is expensive'), t('عشان الـ network partitions بتحصل غصب عنك، فلازم تحدد هتعمل إيه وقتها', 'Network partitions happen regardless, so you must decide what to do then'), t('عشان مفيش database بتدعمه', 'No database supports it'), t('عشان بطيء', 'It is slow')],
      answer: 1,
      explanation: t('الـ P مش feature بتختارها؛ هي حقيقة. الاختيار الحقيقي C أو A وقت الـ partition.', 'P is not a feature you pick; it is a fact. The real choice is C or A during a partition.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Cassandra بـ consistency `ONE` على reads و writes تصنيفها PACELC إيه؟', 'Cassandra with consistency `ONE` for reads and writes has which PACELC classification?'),
      options: ['PC/EC', 'PA/EL', 'PC/EL', 'PA/EC'],
      answer: 1,
      explanation: t('متاحة وقت الـ partition، وبتفضل الـ latency في الوقت العادي.', 'Available during partitions, and favours latency in normal operation.'),
      difficulty: 'advanced',
    },
    {
      q: t('أنهي feature أنسب تبقى AP؟', 'Which feature is best suited to AP?'),
      options: [t('خصم رصيد المحفظة', 'Debiting a wallet'), t('حجز آخر تذكرة', 'Booking the last ticket'), t('عداد المشاهدات على فيديو', 'A video view counter'), t('تسجيل username جديد unique', 'Registering a unique username')],
      answer: 2,
      explanation: t('رقم مشاهدات متأخر شوية مش مشكلة، لكن الصفحة لازم تفتح.', 'A slightly stale view count is harmless, but the page must load.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صنّف features تطبيق توصيل أكل', 'Classify the features of a food-delivery app'),
      difficulty: 'intermediate',
      requirements: [
        t('لكل feature: قائمة المطاعم، حالة الأوردر، الدفع، تقييم المطعم، كوبون "أول 100 مستخدم" — قرر CP ولا AP', 'For each feature — restaurant list, order status, payment, restaurant rating, a "first 100 users" coupon — decide CP or AP'),
        t('اكتب الـ conflict resolution لكل AP feature', 'Write the conflict-resolution strategy for each AP feature'),
        t('حدد الـ MongoDB write/read concern المناسب لكل واحدة', 'Pick the matching MongoDB write/read concern for each'),
      ],
      hints: [t('اسأل: "لو اتنين nodes قبلوا writes متعارضة، مين بيخسر فلوس؟"', 'Ask: "if two nodes accept conflicting writes, who loses money?"')],
      solution: {
        lang: 'text',
        code: `Restaurant list   -> AP | stale menu for seconds is OK       | readPreference: nearest, readConcern: local
Order status      -> AP reads, CP writes for transitions  | status changes: w: majority; tracking reads: secondaryPreferred
                     conflict: state machine only allows forward transitions (PLACED -> ACCEPTED -> PICKED -> DELIVERED)
Payment           -> CP | double charge or lost payment unacceptable | w: majority + idempotency key, readConcern: majority
Rating            -> AP | conflict: keep both ratings, recompute average (commutative) | w: 1
"First 100" coupon -> CP | overselling costs money | atomic findOneAndUpdate { used: { $lt: 100 } } with w: majority`,
      },
      explanation: t(
        'لاحظ إن حتى feature واحدة (حالة الأوردر) ممكن تبقى AP في القراءة و CP في الكتابة. والـ conflict resolution بيستغل طبيعة الداتا: state machine بتمشي لقدام بس، والتقييمات قابلة للجمع.',
        'Note that even one feature (order status) can be AP for reads and CP for writes. Conflict resolution exploits the data\'s nature: a state machine that only moves forward, and ratings that are additive.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح CAP theorem. هل ممكن تختار CA؟', 'Explain the CAP theorem. Can you choose CA?'),
      a: t(
        'في نظام موزع مع network partition، النظام لازم يختار بين consistency (linearizability: كل read يرجع آخر write) و availability (كل node شغال يرد). الـ partitions حتمية، فـ CA مش اختيار حقيقي إلا لو مش distributed. الاختيار بيتعمل لكل operation، ووقت عدم وجود partition الـ trade-off بيبقى latency vs consistency (PACELC).',
        'In a distributed system facing a network partition, the system must choose between consistency (linearizability: every read returns the latest write) and availability (every non-failed node responds). Partitions are inevitable, so CA is not a real option unless you are not distributed. The choice is made per operation, and without a partition the trade-off becomes latency vs consistency (PACELC).',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('صنف Postgres مع async replicas.', 'Classify Postgres with async replicas.'), t('إزاي DynamoDB بيديك strongly consistent reads؟', 'How does DynamoDB give you strongly consistent reads?')],
      mistakes: [t('تقول "اختار 2 من 3" من غير ما توضح إن P مش اختيار.', 'Saying "pick 2 of 3" without clarifying that P is not optional.')],
    },
    {
      q: t('بتصمم نظام حجز تذاكر حفلات. CP ولا AP؟', 'You are designing a concert ticketing system. CP or AP?'),
      a: t(
        'الحجز النهائي للكرسي CP: لازم lock أو conditional write على الكرسي (seat_id unique) عشان ما يتباعش مرتين. لكن عرض الخريطة وعدد الكراسي المتاحة AP — ممكن يبقى stale بثواني، وبنعمل recheck وقت الحجز. ده بيخلي الصفحة سريعة تحت الضغط، والصح محفوظ في النقطة اللي فيها فلوس.',
        'Final seat booking is CP: a lock or conditional write on the seat (unique seat_id) so it is never sold twice. Showing the seat map and availability counts is AP — it can be seconds stale, and we re-check at booking time. This keeps the page fast under load while preserving correctness where money is involved.',
      ),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('إيه الفرق بين CAP و PACELC؟', 'What is the difference between CAP and PACELC?'),
      a: t(
        'CAP بتوصف السلوك وقت الـ partition بس. PACELC بتضيف: Else — في الوقت العادي — بتختار بين latency و consistency، لأن الـ synchronous replication بتكلف round trips. مثال: Cassandra PA/EL، Spanner PC/EC.',
        'CAP only describes behaviour during a partition. PACELC adds: Else — in normal operation — you choose between latency and consistency, because synchronous replication costs round trips. Example: Cassandra is PA/EL, Spanner is PC/EC.',
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['distributed-fundamentals', 'distributed-consistency-models', 'distributed-replication', 'mongodb', 'db-design'],
  realWorld: [
    t('Amazon Dynamo (2007) اختار AP للـ shopping cart وعمل merge للـ conflicts.', 'Amazon Dynamo (2007) chose AP for the shopping cart and merged conflicts.'),
    t('Kubernetes بيعتمد على etcd (CP عن طريق Raft): لو etcd خسر الـ quorum، الـ API server يرفض التعديلات.', 'Kubernetes relies on etcd (CP via Raft): if etcd loses quorum, the API server rejects changes.'),
    t('DynamoDB بيديك `ConsistentRead: true` بضعف تكلفة القراءة — اختيار EC بدل EL لكل request.', 'DynamoDB offers `ConsistentRead: true` at double the read cost — choosing EC over EL per request.'),
  ],
};
export default lesson;
