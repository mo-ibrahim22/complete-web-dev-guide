import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-system-design',
    title: t('أسئلة إنترفيو: الـ System Design (أسئلة سريعة)', 'Interview Questions: System Design (Quick-Fire)'),
    summary: t(
      'الأسئلة المفاهيمية اللي بتيجي جوه أو قبل الـ design round: CAP، consistency، caching، load balancing، sharding، CDN، queues، وconsistent hashing.',
      'The conceptual questions asked inside or before a design round: CAP, consistency, caching, load balancing, sharding, CDN, queues, and consistent hashing.',
    ),
    difficulty: 'advanced',
    minutes: 28,
    group: t('المعمارية', 'Architecture'),
    prerequisites: ['sd-basics', 'interview-prep-backend-architecture'],
    objectives: [
      t('تجاوب على أسئلة المفاهيم الأساسية في الـ system design بإجابات قصيرة ودقيقة', 'Answer core system design concept questions with short, precise answers'),
      t('تربط كل مفهوم بقرار تصميم حقيقي وتكلفته', 'Tie each concept to a real design decision and its cost'),
      t('تعرف تنتقل من السؤال المفاهيمي للتصميم الكامل في [[sd-interview]]', 'Know how to move from a concept question to a full design in [[sd-interview]]'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          "الدرس ده بنك أسئلة **مفاهيمية** قصيرة. التصميمات الكاملة (rate limiter، news feed، chat...) موجودة كـ walk-throughs في [[sd-interview]]. الأسئلة دي بتيجي كـ warm-up أو كـ follow-ups وسط التصميم، والمطلوب إجابة **دقيقة في دقيقتين** مع trade-off. راجع [[sd-basics]] و [[scalability]] و [[distributed]].",
          'This lesson is a bank of short **conceptual** questions. Full designs (rate limiter, news feed, chat...) are walk-throughs in [[sd-interview]]. These questions come as warm-ups or as follow-ups mid-design, and you are expected to give a **precise two-minute answer** with a trade-off. Review [[sd-basics]], [[scalability]] and [[distributed]].',
        ),
        table(
          [t('المفهوم', 'Concept'), t('الجملة اللي لازم تقولها', 'The one line you must say')],
          ['CAP', t('وقت الـ partition اختار C أو A', 'During a partition, choose C or A')],
          ['Cache', t('إيه الـ invalidation strategy؟', 'What is the invalidation strategy?')],
          ['Sharding', t('الـ shard key بيحدد كل حاجة', 'The shard key decides everything')],
          ['Queue', t('at-least-once ⇒ idempotent consumers', 'at-least-once => idempotent consumers')],
          ['Replication', t('sync = durable وبطيء، async = سريع وممكن تخسر', 'sync = durable and slow, async = fast and may lose data')],
        ),
        tip(
          'ماتقولش "هستخدم Kafka" من غير ما تقول ليه. كل مكوّن لازم يجاوب على requirement.',
          'Never say "I will use Kafka" without saying why. Every component must answer a requirement.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('اشرح الـ CAP theorem بشكل صحيح.', 'Explain the CAP theorem correctly.'),
        a: t(
          "في سيستم موزع، لما يحصل **network partition** (والـ partitions هتحصل)، لازم تختار: **Consistency** (كل read يرجع آخر write أو error) أو **Availability** (كل request ياخد رد، حتى لو قديم). الـ P مش اختيار. يعني الكلام عن \"CA system\" مالوش معنى في سيستم موزع. مثال: bank balance ← CP (أفضل أرفض من إني أرجع رصيد غلط)، shopping cart أو like counter ← AP. والأدق **PACELC**: Else (من غير partition) بتختار بين Latency و Consistency — وده القرار اللي بتاخده كل يوم (مثلا sync replication ولا async).",
          'In a distributed system, when a **network partition** happens (and it will), you must choose: **Consistency** (every read returns the latest write or an error) or **Availability** (every request gets a response, possibly stale). P is not optional, so talking about a "CA system" is meaningless for a distributed system. Example: bank balance -> CP (better to refuse than return a wrong balance); shopping cart or like counter -> AP. More precise is **PACELC**: Else (no partition) you trade Latency against Consistency — the decision you make every day (e.g. sync vs async replication).',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('Cassandra و DynamoDB بيدوك tunable consistency؛ يعني إيه quorum R + W > N؟', 'Cassandra and DynamoDB offer tunable consistency; what does quorum R + W > N mean?')],
        mistakes: [t('قول "اختار 2 من 3" كأنه menu', 'Saying "pick 2 of 3" as if it were a menu')],
      },
      {
        q: t('Cache-aside vs write-through vs write-back. وإزاي تتعامل مع الـ invalidation؟', 'Cache-aside vs write-through vs write-back. How do you handle invalidation?'),
        a: t(
          "**Cache-aside** (الأشهر): الـ app يقرا من الـ cache، لو miss يقرا من الـ DB ويحط في الـ cache بـ TTL. عند الكتابة: اكتب في الـ DB و**امسح** الـ key (مش update، عشان تتجنب race بين كاتبين). **Write-through**: الكتابة بتعدي على الـ cache والـ DB مع بعض؛ الـ cache دايمًا fresh بس كل write أبطأ. **Write-back**: تكتب في الـ cache بس وتعمل flush للـ DB بعدين؛ سريع جدًا بس ممكن تخسر data لو الـ cache وقع. الـ invalidation: TTL كـ safety net + delete on write + events لو فيه services تانية بتغير الـ data. ومشكلة **cache stampede** (key مشهور يخلص فـ 1000 request تضرب الـ DB): request coalescing/lock أو early refresh.",
          '**Cache-aside** (most common): the app reads from cache; on a miss it reads the DB and populates the cache with a TTL. On write: write to the DB and **delete** the key (not update, to avoid a race between two writers). **Write-through**: writes go to cache and DB together; cache is always fresh but each write is slower. **Write-back**: write to cache only and flush to DB later; very fast but you can lose data if the cache dies. Invalidation: TTL as a safety net + delete on write + events if other services mutate the data. And **cache stampede** (a hot key expires and 1000 requests hit the DB): request coalescing/locking or early refresh.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه اللي لازم ميتعملوش cache خالص؟', 'What should never be cached?')],
        mistakes: [t('cache من غير TTL ولا خطة invalidation', 'Caching with no TTL and no invalidation plan')],
      },
      {
        q: t('Load balancer L4 vs L7؟ وإيه الـ algorithms؟', 'L4 vs L7 load balancer? Which algorithms?'),
        a: t(
          "**L4** بيشتغل على TCP/UDP (IP + port)، سريع جدًا ومش بيفهم الـ HTTP. **L7** بيفهم HTTP: يقدر يعمل routing بالـ path أو الـ header (`/api` لـ service و `/static` لتانية)، TLS termination، sticky sessions بالـ cookie، وretries. الـ algorithms: round robin، weighted، **least connections** (أحسن لما الـ requests مدتها مختلفة)، و consistent hashing (لما عايز نفس الـ key يروح لنفس السيرفر عشان الـ cache locality). لازم **health checks** عشان يشيل السيرفر الواقع. والـ LB نفسه لازم يبقى redundant (active-passive أو DNS لأكتر من واحد).",
          '**L4** operates on TCP/UDP (IP + port), is very fast and does not understand HTTP. **L7** understands HTTP: path- or header-based routing (`/api` to one service, `/static` to another), TLS termination, cookie-based sticky sessions, and retries. Algorithms: round robin, weighted, **least connections** (better when request durations vary), and consistent hashing (when the same key should hit the same server for cache locality). **Health checks** are required to remove dead servers. The LB itself must be redundant (active-passive, or DNS across several).',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه الـ sticky sessions بتأذي الـ scaling؟', 'Why do sticky sessions hurt scaling?')],
        mistakes: [t('تخزين session في memory السيرفر ثم إضافة سيرفرات', 'Storing sessions in server memory and then adding servers')],
      },
      {
        q: t('اشرح الـ consistent hashing وليه بنحتاجه.', 'Explain consistent hashing and why we need it.'),
        a: t(
          "بالـ hashing العادي `hash(key) % N`، لو N اتغير (سيرفر وقع أو اتضاف) تقريبًا **كل** الـ keys بتتنقل ⇒ الـ cache كله miss. في consistent hashing السيرفرات والـ keys على **ring**؛ كل key بيروح لأول سيرفر في اتجاه عقارب الساعة. إضافة أو شيل سيرفر بيحرك حوالي `1/N` من الـ keys بس. عشان التوزيع يبقى متساوي بنستخدم **virtual nodes** (كل سيرفر له 100–200 نقطة على الـ ring)، وده كمان بيسمح بأوزان مختلفة. مستخدم في DynamoDB و Cassandra و memcached clients.",
          'With plain hashing `hash(key) % N`, if N changes (a server dies or is added) almost **every** key moves => the whole cache misses. In consistent hashing, servers and keys sit on a **ring**; each key goes to the first server clockwise. Adding or removing a server moves only about `1/N` of the keys. For an even distribution we use **virtual nodes** (each server has 100–200 points on the ring), which also enables weighting. Used in DynamoDB, Cassandra and memcached clients.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `class Ring {
  private points: { h: number; node: string }[] = [];
  constructor(nodes: string[], private vnodes = 100) {
    for (const n of nodes) for (let i = 0; i < vnodes; i++)
      this.points.push({ h: hash(\`\${n}#\${i}\`), node: n });
    this.points.sort((a, b) => a.h - b.h);
  }
  get(key: string) {
    const h = hash(key);
    let lo = 0, hi = this.points.length;          // first point >= h
    while (lo < hi) { const m = (lo + hi) >> 1; this.points[m].h < h ? lo = m + 1 : hi = m; }
    return this.points[lo % this.points.length].node; // wrap around
  }
}` },
        followUps: [t('إزاي بتعمل replication على الـ ring؟', 'How do you replicate on the ring?')],
        mistakes: [t('نسيان الـ virtual nodes فيحصل توزيع غير متساوي', 'Forgetting virtual nodes, leading to skewed distribution')],
      },
      {
        q: t('Strong vs eventual consistency: أدي أمثلة حقيقية لكل واحد.', 'Strong vs eventual consistency: give real examples of each.'),
        a: t(
          "**Strong**: بعد ما الـ write يرجع، أي read يشوفه. لازم في: الرصيد، الـ inventory للحجوزات (ماتبعش آخر كرسي مرتين)، الـ unique usernames. **Eventual**: الـ replicas هتتفق في الآخر. مقبول في: عدد الـ likes، الـ feed، الـ search index، الـ analytics. فيه مستويات وسط مهمة: **read-your-writes** (اليوزر يشوف تعديله هو فورًا حتى لو غيره لسه)، **monotonic reads** (مايرجعش لورا في الزمن). عمليًا: اقرا من الـ primary لمدة ثواني بعد كتابة اليوزر، أو route اليوزر لنفس الـ replica.",
          '**Strong**: once a write returns, every read sees it. Required for: balances, inventory for bookings (never sell the last seat twice), unique usernames. **Eventual**: replicas converge eventually. Acceptable for: like counts, feeds, search indexes, analytics. Important middle levels: **read-your-writes** (the user sees their own update immediately even if others do not yet), **monotonic reads** (never going back in time). In practice: read from the primary for a few seconds after a user writes, or pin the user to one replica.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('اليوزر غيّر صورته وعمل refresh ورجعت القديمة. ليه؟', 'The user changed their avatar, refreshed, and saw the old one. Why?')],
        mistakes: [t('جعل كل حاجة strongly consistent فالـ latency تبوظ', 'Making everything strongly consistent and wrecking latency')],
      },
      {
        q: t('إيه دور الـ CDN؟ وإيه اللي ممكن يتحط عليه غير الصور؟', 'What does a CDN do? What can go on it besides images?'),
        a: t(
          "الـ CDN شبكة **edge servers** قريبة من اليوزر بتعمل cache للـ content، فبتقلل الـ latency (round trip لـ edge في القاهرة بدل Frankfurt) والـ load على الـ origin، وبتمتص DDoS. ينفع: JS/CSS/fonts (بـ hashed filenames و `Cache-Control: immutable`)، فيديو (HLS segments)، API responses عامة بـ `s-maxage`، وصفحات SSR/ISR. ومع edge functions تقدر تعمل auth checks و A/B و redirects على الـ edge. الـ invalidation: يا versioned URLs (الأفضل) يا purge API.",
          'A CDN is a network of **edge servers** near users that cache content, reducing latency (a round trip to an edge in Cairo instead of Frankfurt) and origin load, and absorbing DDoS. Suitable for: JS/CSS/fonts (hashed filenames with `Cache-Control: immutable`), video (HLS segments), public API responses with `s-maxage`, and SSR/ISR pages. With edge functions you can do auth checks, A/B tests and redirects at the edge. Invalidation: versioned URLs (best) or a purge API.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('Push CDN vs pull CDN؟', 'Push CDN vs pull CDN?')],
        mistakes: [t('cache لـ responses فيها بيانات يوزر على الـ CDN بـ `public`', 'Caching user-specific responses on the CDN with `public`')],
      },
      {
        q: t('Replication: leader-follower vs multi-leader vs leaderless؟', 'Replication: leader-follower vs multi-leader vs leaderless?'),
        a: t(
          "**Leader-follower** (Postgres، MySQL): كل الـ writes على leader، والـ followers للـ reads. بسيط؛ المشاكل replication lag و failover (لو async ممكن تخسر آخر writes، وخطر split-brain). **Multi-leader**: أكتر من leader (غالبًا واحد لكل region)؛ writes محلية سريعة بس لازم **conflict resolution** (last-write-wins بيخسر data، أو CRDTs). **Leaderless** (Dynamo، Cassandra): الـ client بيكتب لـ W nodes ويقرا من R؛ لو `R + W > N` القراءة بتلاقي آخر نسخة، مع read repair و hinted handoff. الاختيار حسب: هل محتاج writes من أكتر من region؟ وقد إيه تتحمل conflicts؟",
          '**Leader-follower** (Postgres, MySQL): all writes go to a leader; followers serve reads. Simple; issues are replication lag and failover (with async you may lose the last writes, and risk split-brain). **Multi-leader**: several leaders (often one per region); fast local writes but you need **conflict resolution** (last-write-wins loses data, or CRDTs). **Leaderless** (Dynamo, Cassandra): the client writes to W nodes and reads from R; if `R + W > N` a read sees the latest version, with read repair and hinted handoff. Choose based on: do you need writes in several regions? How much conflict can you tolerate?',
        ),
        level: 'advanced',
        kind: 'concept',
        followUps: [t('يعني إيه split-brain وإزاي fencing tokens بتمنعه؟', 'What is split-brain and how do fencing tokens prevent it?')],
        mistakes: [t('الاعتقاد إن read replicas بتزود write throughput', 'Believing read replicas increase write throughput')],
      },
      {
        q: t('إزاي تولّد unique IDs في سيستم موزع؟', 'How do you generate unique IDs in a distributed system?'),
        a: t(
          "اختيارات: 1) **Auto-increment** في DB واحدة — بسيط بس bottleneck ومكشوف (حد يعرف عدد الـ orders). 2) **UUID v4** — مفيش تنسيق، بس 128-bit وrandom فبيبوظ الـ B-tree index locality. 3) **UUID v7 / ULID** — بيبدأ بـ timestamp فبيبقى sortable وindex-friendly؛ الاختيار الافتراضي الحديث. 4) **Snowflake** (Twitter): 64-bit = timestamp (41) + machine id (10) + sequence (12)؛ صغير وsortable بس محتاج تعيين machine ids ومشكلة clock skew. للـ URL shortener بنستخدم counter + base62.",
          'Options: 1) **Auto-increment** in one DB — simple but a bottleneck and leaky (others learn your order count). 2) **UUID v4** — no coordination, but 128-bit and random, which hurts B-tree index locality. 3) **UUID v7 / ULID** — timestamp-prefixed, so sortable and index-friendly; the modern default. 4) **Snowflake** (Twitter): 64-bit = timestamp (41) + machine id (10) + sequence (12); compact and sortable but needs machine id assignment and suffers clock skew. For a URL shortener we use a counter + base62.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('لو الساعة رجعت لورا في Snowflake يحصل إيه؟', 'What happens in Snowflake if the clock goes backwards?')],
        mistakes: [t('UUID v4 كـ primary key في جدول ضخم من غير التفكير في الـ index', 'Using UUID v4 as a primary key on a huge table without considering the index')],
      },
      {
        q: t('Back-of-the-envelope: 10 مليون DAU، كل يوزر بيعمل 20 request. كام QPS؟', 'Back-of-the-envelope: 10M DAU, 20 requests per user. What is the QPS?'),
        a: t(
          "200 مليون request/يوم ÷ ~100,000 ثانية (86,400 مقربة) ≈ **2,000 QPS متوسط**. الـ peak عادة 2–3x ⇒ ~5,000–6,000 QPS. لو 90% reads، يبقى ~500 writes/s في الـ peak — Postgres واحد قوي يتحملها، والـ reads تتحل بـ cache + replicas. التخزين: لو كل write 1KB ⇒ 20M write/يوم × 1KB = 20GB/يوم ≈ 7TB/سنة ⇒ محتاج partitioning أو archiving. الهدف مش الرقم الدقيق؛ الهدف إن الرقم **يغير قرار** (DB واحدة تكفي ولا لأ).",
          '200M requests/day ÷ ~100,000 seconds (86,400 rounded) ≈ **2,000 QPS average**. Peak is usually 2–3x => ~5,000–6,000 QPS. If 90% are reads, that is ~500 writes/s at peak — one strong Postgres handles it, and reads are solved with cache + replicas. Storage: if each write is 1KB => 20M writes/day × 1KB = 20GB/day ≈ 7TB/year => you need partitioning or archiving. The goal is not the exact number; it is a number that **changes a decision** (is one DB enough or not).',
        ),
        level: 'junior',
        kind: 'system-design',
        followUps: [t('كام RAM محتاج تعمل cache لـ 20% من الـ hot data؟', 'How much RAM to cache the hot 20% of data?')],
        mistakes: [t('حسابات دقيقة جدًا تضيع 10 دقايق من الإنترفيو', 'Over-precise arithmetic that wastes 10 minutes of the interview')],
      },
      {
        q: t('سيستم بيرفع فيديوهات. ليه الـ upload مايعديش على الـ API servers؟', 'A system uploads videos. Why should uploads not go through the API servers?'),
        a: t(
          "ملفات كبيرة بتمسك connections وbandwidth وmemory على الـ API servers لدقايق، وده بيقتل الـ throughput. الحل: **pre-signed URLs** — الـ client يطلب من الـ API إذن، الـ API يرجع URL موقّع لـ S3 صالح لفترة قصيرة، والـ client يرفع **مباشرة** للـ object storage (multipart للملفات الكبيرة، resumable). بعد الرفع، S3 بيبعت event ⇒ queue ⇒ workers تعمل transcoding لـ resolutions مختلفة ⇒ CDN. الـ API بيخزن الـ metadata بس.",
          'Large files tie up connections, bandwidth and memory on API servers for minutes, killing throughput. The fix: **pre-signed URLs** — the client asks the API for permission, the API returns a short-lived signed S3 URL, and the client uploads **directly** to object storage (multipart for large files, resumable). After upload, S3 emits an event => queue => workers transcode to multiple resolutions => CDN. The API stores metadata only.',
        ),
        level: 'mid',
        kind: 'system-design',
        followUps: [t('إزاي تمنع حد يرفع ملف 50GB بالـ signed URL؟', 'How do you stop someone uploading a 50GB file with the signed URL?')],
        mistakes: [t('تخزين الملفات على disk السيرفر نفسه', 'Storing files on the server\'s local disk')],
      },
    ],
    related: ['sd-basics', 'scalability', 'distributed', 'sd-interview', 'interview-prep-backend-architecture'],
    realWorld: [
      t('أغلب design rounds في الشركات الكبيرة بتسأل 2–3 من الأسئلة دي كـ follow-ups عشان تختبر عمق فهمك للمكونات اللي رسمتها.', 'Most design rounds at large companies ask 2–3 of these as follow-ups to test how deeply you understand the boxes you drew.'),
      t('Discord و Instagram كتبوا engineering blogs عن الـ sharding والـ IDs (Snowflake-style) — مراجع ممتازة للإنترفيو.', 'Discord and Instagram published engineering posts on sharding and IDs (Snowflake-style) — excellent interview references.'),
    ],
  },
];
export default lessons;
