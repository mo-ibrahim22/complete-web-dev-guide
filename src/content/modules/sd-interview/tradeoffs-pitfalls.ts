import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'sd-interview-tradeoffs-pitfalls',
    title: t('مناقشة الـ Trade-offs، التواصل، والأخطاء الشائعة', 'Trade-off Discussion, Communication and Common Pitfalls'),
    summary: t(
      'إزاي تعرض قرار تصميمي كـ trade-off بأرقام، تتكلم بطريقة الإنترفيور يقدر يتابعها، وتتجنب الأخطاء اللي بتوقّع ناس شاطرة.',
      'How to present a design decision as a numbers-backed trade-off, communicate so the interviewer can follow, and avoid the pitfalls that sink strong candidates.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: t('المنهجية', 'Method'),
    prerequisites: ['sd-interview-framework', 'sd-interview-estimation'],
    objectives: [
      t('تستخدم قالب "خيارين، معيار، اختيار، تمن" في كل قرار', 'Use the "two options, criterion, choice, cost" template for every decision'),
      t('تعرف الـ trade-offs الكلاسيكية: consistency/availability، latency/throughput، push/pull، SQL/NoSQL', 'Know the classic trade-offs: consistency/availability, latency/throughput, push/pull, SQL/NoSQL'),
      t('تفكر بصوت عالي وتستخدم الـ whiteboard بشكل منظم', 'Think aloud and use the whiteboard in an organized way'),
      t('تتعرف على 10 أخطاء شائعة وتعرف تتعافى منها', 'Recognize ten common pitfalls and know how to recover from them'),
    ],
    sections: [
      sec('template', t('قالب أي قرار', 'The template for any decision'), [
        p(
          "الفرق بين candidate عادي وcandidate قوي إن القوي مبيقولش \"هستخدم Cassandra\". بيقول: \"عندنا خيارين: Postgres sharded أو Cassandra. الـ write rate 60K/s والـ access pattern دايمًا بالـ conversationId ومحتاجين ترتيب بالوقت، فـ Cassandra مناسبة. التمن: مفيش joins ولا transactions، ودي مش محتاجينها هنا.\"",
          "The difference between an average and a strong candidate is that the strong one never says \"I will use Cassandra\". They say: \"We have two options: sharded Postgres or Cassandra. Write rate is 60K/s, the access pattern is always by conversationId, ordered by time, so Cassandra fits. The cost: no joins or transactions, which we do not need here.\"",
        ),
        diagram(t(`
          flowchart LR
            A["خيارين أو تلاتة"] --> B["معيار من الـ requirements"]
            B --> C["الاختيار"]
            C --> D["التمن وإمتى نغير رأينا"]
        `, `
          flowchart LR
            A["Two or three options"] --> B["A criterion from the requirements"]
            B --> C["The choice"]
            C --> D["The cost and when we would revisit"]
        `)),
        code('text', `
          "For the timeline we can either fan-out on write or fan-out on read.
           Our read:write ratio is 100:1 and p99 must be < 300 ms,
           so I'll precompute timelines on write.
           The cost is write amplification for users with millions of followers,
           so for accounts above ~100K followers I'll switch to fan-out on read
           and merge at read time."
        `, {
          title: t('مثال على صياغة trade-off كاملة', 'A fully phrased trade-off'),
          notes: [
            [1, 'خيارين بالاسم.', 'Two named options.'],
            [2, 'المعيار جاي من الـ requirements اللي اتفقتوا عليها.', 'The criterion comes from the agreed requirements.'],
            [4, 'التمن بصراحة.', 'The cost, stated honestly.'],
            [5, 'التخفيف من التمن (hybrid).', 'The mitigation of that cost (hybrid).'],
          ],
        }),
      ]),
      sec('classic', t('الـ Trade-offs الكلاسيكية', 'The classic trade-offs'), [
        table(
          [t('الـ Trade-off', 'Trade-off'), t('اختار الأول لما', 'Pick the first when'), t('اختار التاني لما', 'Pick the second when')],
          ['Strong vs eventual consistency', t('فلوس، مخزون، حجز مقاعد', 'Money, inventory, seat booking'), t('feeds، likes، view counts', 'Feeds, likes, view counts')],
          ['SQL vs NoSQL (wide-column/KV)', t('علاقات، transactions، queries مرنة', 'Relations, transactions, flexible queries'), t('write rate عالي جدًا، access pattern واحد معروف', 'Very high write rate, one known access pattern')],
          ['Push vs pull', t('القراءة كتير والـ fan-out صغير', 'Reads dominate and fan-out is small'), t('fan-out ضخم (celebrities) أو قراءات نادرة', 'Huge fan-out (celebrities) or rare reads')],
          ['Sync vs async', t('المستخدم محتاج النتيجة دلوقتي', 'The user needs the result now'), t('شغل تقيل أو ممكن يتأخر (email، thumbnails)', 'Heavy or deferrable work (email, thumbnails)')],
          ['Latency vs throughput (batching)', t('تفاعلي، p99 مهم', 'Interactive, p99 matters'), t('analytics، ingestion، logs', 'Analytics, ingestion, logs')],
          ['Cache vs freshness', t('بيانات بتتقرا كتير وبتتغير قليل', 'Read-heavy, rarely changing data'), t('لازم أحدث قيمة دايمًا', 'Must always be the latest value')],
          ['Monolith vs microservices', t('فريق صغير، domain لسه بيتشكل', 'Small team, domain still forming'), t('فرق كتير مستقلة، scaling مختلف لكل جزء', 'Many independent teams, different scaling per part')],
        ),
        info(
          "الـ CAP بيتكلم عن وقت الـ partition بس: لما الشبكة تتقسم لازم تختار consistency أو availability. في الوقت العادي الـ trade-off الحقيقي هو latency مقابل consistency (ده اللي بيسموه PACELC).",
          "CAP only speaks about partitions: when the network splits you must choose consistency or availability. In normal operation the real trade-off is latency versus consistency (that is PACELC).",
        ),
      ]),
      sec('communication', t('التواصل', 'Communication'), [
        h('فكّر بصوت عالي — بس بنظام', 'Think aloud — with structure'),
        ul(
          ["قول إنت فين في الـ framework: \"خلصنا الـ requirements، هعمل estimation سريع.\"", "Announce where you are in the framework: \"Requirements done, a quick estimation now.\""],
          ["اعمل check-in كل 5-7 دقايق: \"ده منطقي؟ تحب ندخل في حتة معينة؟\"", "Check in every 5-7 minutes: \"Does this make sense? Any area you want to go deeper?\""],
          ["لو مش عارف حاجة قولها بصراحة واقترح إزاي هتعرفها: \"مش متأكد من throughput الـ Kafka partition؛ هفترض 10MB/s وأتحقق بـ benchmark.\"", "If you do not know something, say so and propose how to find out: \"Not sure of Kafka per-partition throughput; I will assume 10 MB/s and verify with a benchmark.\""],
          ["سمي الـ boxes بأسماء مسؤولياتها (\"Fan-out worker\") مش أسماء منتجات بس (\"Lambda\").", "Name boxes by responsibility (\"Fan-out worker\"), not just product names (\"Lambda\")."],
        ),
        h('نظام الـ whiteboard', 'Whiteboard layout'),
        code('text', `
          +-------------------+-------------------------------------------+
          | Requirements      |                                           |
          |  F1..F4  NFR1..4  |        High-level diagram                 |
          +-------------------+        (left -> right = request flow)     |
          | Estimates         |                                           |
          |  QPS, storage     |                                           |
          +-------------------+-------------------------------------------+
          | API + data model  |   Deep-dive area (zoom on one component)  |
          +-------------------+-------------------------------------------+
        `, {
          title: t('قسّم الـ board من الأول', 'Partition the board from the start'),
          notes: [[2, 'الـ requirements فاضلة ظاهرة طول الوقت عشان ترجع لها وانت بتبرر قرار.', 'Requirements stay visible so you can point back to them when justifying a decision.']],
        }),
        tip(
          "في الإنترفيو الـ online (Excalidraw/Miro) جهّز shapes قبلها واتعود على الأداة. 3 دقايق ضايعين في الأداة = deep dive ناقص.",
          "For online interviews (Excalidraw/Miro), practice the tool and prepare shapes beforehand. Three minutes lost to the tool equals one missing deep dive.",
        ),
      ]),
      sec('pitfalls', t('10 أخطاء شائعة', 'Ten common pitfalls'), [
        ol(
          ["**القفز للحل:** ترسم قبل ما تتفق على الـ scope.", "**Jumping to a solution:** drawing before agreeing on scope."],
          ["**Buzzword soup:** \"Kafka + Kubernetes + GraphQL\" من غير سبب.", "**Buzzword soup:** \"Kafka + Kubernetes + GraphQL\" with no reason."],
          ["**Over-engineering:** sharding لـ 100 QPS.", "**Over-engineering:** sharding for 100 QPS."],
          ["**Single point of failure منسي:** DB واحدة، LB واحد، region واحدة من غير ما تذكرها.", "**Forgotten single points of failure:** one DB, one LB, one region, unmentioned."],
          ["**تجاهل الـ data model:** boxes حلوة بس مفيش keys ولا indexes.", "**Ignoring the data model:** nice boxes but no keys or indexes."],
          ["**ما فيش أرقام:** \"هيبقى سريع\" بدل \"p99 تحت 100ms لأن...\".", "**No numbers:** \"it will be fast\" instead of \"p99 under 100 ms because...\"."],
          ["**Hot spots:** sharding بـ key فيه celebrity أو تاريخ النهارده.", "**Hot spots:** sharding by a key with celebrities or today's date."],
          ["**نسيان الـ failure:** إيه اللي يحصل لو الـ worker وقع في نص الشغل؟ (idempotency، retries)", "**Ignoring failure:** what if a worker dies mid-job? (idempotency, retries)"],
          ["**الدفاع عن غلط:** الإنترفيور بيّن مشكلة وانت مُصِر.", "**Defending a mistake:** the interviewer shows a flaw and you dig in."],
          ["**السكوت:** دقايق من غير كلام؛ الإنترفيور ميقدرش يقيّم تفكير مش سامعه.", "**Silence:** minutes without speaking; the interviewer cannot grade thinking they cannot hear."],
        ),
        mistake(
          "لما الإنترفيور يلاقي ثغرة، متقولش \"لا ده هيشتغل\". قول: \"صح، نقطة كويسة. عندنا خيارين نصلحها...\". الاعتراف السريع بيبين seniority.",
          "When the interviewer finds a hole, do not say \"no, it will work\". Say: \"Right, good point. Two ways to fix it...\". Quick acknowledgement signals seniority.",
        ),
        warn(
          "مش لازم تعرف كل منتج. لازم تعرف المفاهيم: \"log-based message broker بيدعم replay\" أهم من إنك تعرف config Kafka.",
          "You do not need to know every product. You need the concepts: \"a log-based broker supporting replay\" matters more than Kafka config keys.",
        ),
      ]),
      sec('recovery', t('إزاي تتعافى', 'How to recover'), [
        table(
          [t('الموقف', 'Situation'), t('اعمل إيه', 'What to do')],
          [t('اتأخرت في الوقت', 'Behind schedule'), t('قول: "هعدي على الـ estimation بسرعة وأركز على الـ design" وفعلًا اختصر.', 'Say: "I will skim estimation and focus on design" and actually do it.')],
          [t('مش عارف تكمل', 'Stuck'), t('ارجع للـ requirements واسأل نفسك أنهي واحد لسه متغطاش.', 'Go back to the requirements and find one not yet covered.')],
          [t('اكتشفت غلطة في تصميمك', 'Found a flaw in your own design'), t('قولها بنفسك قبل الإنترفيور: ده بيتحسب لك.', 'Call it out yourself before the interviewer does: it counts in your favor.')],
          [t('سؤال عن تكنولوجيا مش عارفها', 'Asked about a technology you do not know'), t('اربطه بمفهوم عارفه: "مستخدمتهوش، بس لو هو LSM-tree based يبقى..."', 'Map it to a concept you know: "Have not used it, but if it is LSM-tree based then..."')],
        ),
        best(
          "اتمرن بصوت عالي مع صاحبك أو سجّل نفسك. أغلب الناس بتعرف التصميم بس بتتلخبط في الكلام تحت الضغط.",
          "Practice aloud with a friend or record yourself. Most people know the design but stumble verbally under pressure.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي صياغة أقوى؟', 'Which phrasing is strongest?'),
        options: [
          t('"هستخدم Redis لأنه سريع"', '"I will use Redis because it is fast"'),
          t('"Redis كـ cache-aside للـ profiles: 95% reads، والـ staleness لحد 60 ثانية مقبولة، التمن invalidation logic"', '"Redis as cache-aside for profiles: 95% reads, up to 60 s staleness acceptable, cost is invalidation logic"'),
          t('"كل الشركات الكبيرة بتستخدم Redis"', '"All big companies use Redis"'),
          t('"Redis أحسن من Memcached"', '"Redis beats Memcached"'),
        ],
        answer: 1,
        explanation: t('فيها pattern، معيار من الـ requirements، وتمن.', 'It names a pattern, a criterion from requirements and a cost.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ CAP theorem بيقول إيه بالظبط؟', 'What exactly does CAP say?'),
        options: [
          t('اختار 2 من 3 دايمًا', 'Always pick 2 of 3'),
          t('وقت الـ network partition لازم تختار بين consistency و availability', 'During a network partition you must choose between consistency and availability'),
          t('الـ NoSQL مش consistent', 'NoSQL is never consistent'),
          t('الـ SQL مش available', 'SQL is never available'),
        ],
        answer: 1,
        explanation: t('الـ partitions بتحصل غصب عنك، فالاختيار الحقيقي وقتها C أو A.', 'Partitions happen regardless, so the real choice at that moment is C or A.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الإنترفيور قالك "بس كده الـ DB هتبقى single point of failure". أحسن رد؟', 'The interviewer says "the DB is a single point of failure". Best response?'),
        options: [
          t('"الـ DB مبتقعش"', '"Databases do not fail"'),
          t('"صح. هضيف standby في AZ تانية بـ synchronous replication و automatic failover، والتمن latency زيادة شوية في الـ writes"', '"Right. I will add a standby in another AZ with synchronous replication and automatic failover, at a small write-latency cost"'),
          t('"هنعمل backup كل يوم"', '"We will back up daily"'),
          t('"نشيل الـ DB"', '"Remove the DB"'),
        ],
        answer: 1,
        explanation: t('اعتراف + حل محدد + تمن.', 'Acknowledgement + specific fix + cost.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حوّل قرارات لـ trade-offs', 'Turn decisions into trade-offs'),
        difficulty: 'intermediate',
        requirements: [
          t('اعد صياغة 3 جمل ضعيفة: "هستخدم MongoDB"، "هحط queue"، "هعمل microservices" بقالب: خيارات، معيار، اختيار، تمن', 'Rewrite three weak statements — "I will use MongoDB", "I will add a queue", "I will do microservices" — using: options, criterion, choice, cost'),
          t('افترض system بتاع طلبات أكل، 5K orders/min في الـ peak', 'Assume a food-ordering system at 5K orders/min peak'),
        ],
        solution: {
          lang: 'text',
          code: `1) Storage
"Orders need multi-row transactions (order + items + payment state) and
 ad-hoc queries for support. 5K/min ≈ 85 writes/s is far below one Postgres
 primary's capacity, so Postgres over MongoDB. Cost: schema migrations;
 we keep flexible restaurant menus in a JSONB column."

2) Queue
"Restaurant notification and courier assignment can take seconds and must
 not block checkout. Options: call them synchronously or publish an
 OrderPlaced event to a queue. I choose the queue (at-least-once) for
 resilience and peak smoothing. Cost: consumers must be idempotent and
 we need a DLQ plus queue-lag monitoring."

3) Architecture
"With one team of 8 and a domain still changing, a modular monolith with
 clear module boundaries beats microservices. Cost: one deployable, shared
 DB; we revisit when teams/deploy cadence diverge (e.g. courier tracking
 needs independent scaling)."`,
        },
        explanation: t(
          'كل إجابة فيها رقم أو requirement بيبرر القرار، وتمن صريح، وشرط إمتى نغير رأينا. ده بالظبط اللي الإنترفيور بيدوّر عليه.',
          'Each answer cites a number or requirement, an explicit cost, and a condition for revisiting. That is exactly what interviewers look for.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح trade-off أخدته في مشروع حقيقي.', 'Describe a trade-off you made on a real project.'),
        a: t(
          'استخدم STAR مختصر: الموقف (dashboard بطيء 4 ثواني)، الخيارات (indexes، materialized view، cache)، المعيار (البيانات ممكن تتأخر 5 دقايق)، القرار (materialized view بيتعمله refresh كل 5 دقايق)، النتيجة (200ms)، والتمن (بيانات متأخرة وjob محتاج monitoring).',
          'Use a short STAR: situation (dashboard took 4 s), options (indexes, materialized view, cache), criterion (data may lag 5 minutes), decision (materialized view refreshed every 5 minutes), result (200 ms), and cost (stale data and a job that needs monitoring).',
        ),
        level: 'mid',
        kind: 'scenario',
        mistakes: [t('تحكي عن قرار من غير تمن', 'Describing a decision with no cost')],
      },
      {
        q: t('إمتى تختار eventual consistency؟', 'When do you choose eventual consistency?'),
        a: t(
          'لما الـ requirement يسمح إن القراءة تبقى قديمة لفترة قصيرة من غير ضرر للمستخدم أو البيزنس (feeds، counters، search index)، ولما محتاج availability و latency أحسن أو scale عالي للـ writes. بحط ضمانات زي read-your-writes للمستخدم نفسه عشان التجربة متبقاش غريبة.',
          'When the requirement tolerates briefly stale reads without harm to users or the business (feeds, counters, search indexes), and when I need better availability, latency or write scale. I add guarantees like read-your-writes for the acting user so the experience does not feel broken.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تعمل read-your-writes مع replicas؟', 'How do you implement read-your-writes with replicas?')],
      },
    ],
    related: ['sd-interview-framework', 'sd-interview-estimation', 'sd-basics', 'distributed'],
    realWorld: [
      t('الـ ADRs (Architecture Decision Records) في الفرق المحترمة مكتوبة بنفس القالب: context، options، decision، consequences.', 'Architecture Decision Records in mature teams follow the same template: context, options, decision, consequences.'),
      t('الـ incident postmortems غالبًا بتكشف trade-off اتاخد من غير ما يتقال تمنه.', 'Incident postmortems often reveal a trade-off whose cost was never stated.'),
    ],
  },
];
export default lessons;
