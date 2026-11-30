import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'distributed-sharding',
  title: t('الـ Sharding والـ Consistent Hashing والـ Distributed Caching', 'Sharding, Consistent Hashing and Distributed Caching'),
  summary: t(
    'لما الـ writes أو حجم الداتا يعدوا قدرة machine واحدة: إزاي تقسم الداتا (range، hash، directory)، تختار shard key صح، ليه `hash % N` بيبوظ لما تضيف node، وإزاي الـ consistent hashing بالـ virtual nodes بيحلها — وتطبيق ده على distributed cache.',
    'When writes or data size outgrow one machine: how to partition data (range, hash, directory), choose a good shard key, why `hash % N` breaks when you add a node, and how consistent hashing with virtual nodes fixes it — applied to a distributed cache.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('الداتا الموزعة', 'Distributed Data'),
  prerequisites: ['distributed-replication'],
  objectives: [
    t('تفرق بين الـ replication والـ sharding وإمتى تحتاج كل واحد', 'Distinguish replication from sharding and when each is needed'),
    t('تقارن range و hash و directory partitioning', 'Compare range, hash and directory partitioning'),
    t('تختار shard key يتجنب الـ hot spots والـ cross-shard queries', 'Choose a shard key that avoids hot spots and cross-shard queries'),
    t('تطبق consistent hashing بـ virtual nodes', 'Implement consistent hashing with virtual nodes'),
  ],
  sections: [
    sec('what', t('الـ Sharding يعني إيه؟', 'What is sharding?'), [
      p(
        "زي ما شفنا في [[distributed-replication]]، الـ replication بيعمل **نسخ** من نفس الداتا — بيضاعف الـ reads بس كل replica لسه بتشيل كل الـ writes وكل الداتا. الـ **sharding** (أو partitioning) بيقسم الداتا **أجزاء**: كل shard فيها جزء مختلف. زي السجل المدني: بدل مكتب واحد فيه ملفات 100 مليون مواطن، كل محافظة ليها مكتب بملفات أهلها. وعادة كل shard ليها replicas كمان — الاتنين بيتجمعوا.",
        "As seen in [[distributed-replication]], replication makes **copies** of the same data — it multiplies reads, but every replica still takes every write and holds all data. **Sharding** (partitioning) splits data into **pieces**: each shard holds a different subset. Like the civil registry: instead of one office holding 100 million citizens’ files, each governorate has an office for its residents. Usually each shard is also replicated — the two combine.",
      ),
      diagram(`
        flowchart TB
          R["Router / app: shard = f(user_id)"] --> S1["Shard 1: users A-H"]
          R --> S2["Shard 2: users I-P"]
          R --> S3["Shard 3: users Q-Z"]
          S1 --> S1r["replica"]
          S2 --> S2r["replica"]
          S3 --> S3r["replica"]
      `),
      warn(
        "الـ sharding آخر حل مش أوله. قبله: indexes، caching، read replicas، vertical scaling، وأرشفة الداتا القديمة (شوف [[scalability-database-scaling]]). بعد ما تعمل shard، الـ joins والـ transactions بين الـ shards والـ unique constraints العامة بيبقوا صعبين جداً.",
        "Sharding is the last resort, not the first. Before it: indexes, caching, read replicas, vertical scaling, archiving old data (see [[scalability-database-scaling]]). After sharding, cross-shard joins, transactions and global unique constraints become very hard.",
      ),
    ]),
    sec('strategies', t('استراتيجيات التقسيم', 'Partitioning strategies'), [
      table(
        [t('الاستراتيجية', 'Strategy'), t('إزاي', 'How'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
        ['Range', t('`created_at` لكل شهر، أو A–H', '`created_at` by month, or A–H'), t('Range scans سريعة', 'Fast range scans'), t('Hot spot: كل الـ writes الجديدة على آخر shard', 'Hot spot: all new writes hit the last shard')],
        ['Hash', t('`hash(user_id) → shard`', '`hash(user_id) → shard`'), t('توزيع متساوي', 'Even distribution'), t('Range queries لازم تلف على كل الـ shards', 'Range queries hit every shard')],
        ['Directory / lookup', t('جدول: `tenant 42 → shard 7`', 'A table: `tenant 42 → shard 7`'), t('مرونة كاملة، نقل tenant كبير لوحده', 'Full flexibility, move a big tenant alone'), t('الـ lookup نفسه لازم يبقى سريع ومتاح', 'The lookup must be fast and available')],
        ['Geo', t('حسب الـ region', 'By region'), t('Latency + data residency', 'Latency + data residency'), t('توزيع مش متساوي', 'Uneven distribution')],
      ),
      h3_shardkey(),
      ul(
        ["**Cardinality عالية**: `country` فيه قيم قليلة → shards قليلة ومش متساوية.", "**High cardinality**: `country` has few values → few, uneven shards."],
        ["**توزيع متساوي للحمل** مش للداتا بس: celebrity user ممكن يبقى hot key.", "**Even load**, not just even data: a celebrity user can be a hot key."],
        ["**Query locality**: أغلب الـ queries لازم تتجاوب من shard واحدة. في SaaS، `tenant_id` غالباً الأحسن لأن كل query بتاعة tenant واحد.", "**Query locality**: most queries should be answered by one shard. In SaaS, `tenant_id` is usually best because each query belongs to one tenant."],
        ["**ثابت**: لو الـ key اتغير لازم الصف يتنقل shard.", "**Immutable**: if the key changes the row must move shards."],
      ),
      mistake(
        "تعمل shard بـ `order_id` وأغلب الـ queries `WHERE user_id = ?` → كل query بقت **scatter-gather** على كل الـ shards، والـ latency = أبطأ shard. اختار الـ key حسب الـ access pattern.",
        "Sharding by `order_id` while most queries are `WHERE user_id = ?` → every query becomes **scatter-gather** over all shards, and latency = the slowest shard. Pick the key from the access pattern.",
      ),
    ]),
    sec('modulo', t('ليه `hash % N` بيبوظ', 'Why `hash % N` breaks'), [
      p(
        "أبسط hash sharding: `shard = hash(key) % N`. شغال كويس لحد ما تضيف server. لو N بقت من 4 لـ 5، معظم الـ keys هتغير مكانها — حوالي `1 − 1/5 = 80%`. في cache ده معناه 80% misses فجأة والـ DB تتضرب؛ في database معناه تنقل 80% من الداتا.",
        "The simplest hash sharding: `shard = hash(key) % N`. Fine until you add a server. Going from N=4 to N=5 moves most keys — about `1 − 1/5 = 80%`. In a cache that means 80% sudden misses hammering the DB; in a database it means moving 80% of the data.",
      ),
      code('typescript', `
        import { createHash } from 'node:crypto';
        const h = (s: string) => createHash('md5').update(s).digest().readUInt32BE(0);

        const keys = Array.from({ length: 10_000 }, (_, i) => \`user:\${i}\`);
        const moved = keys.filter(k => h(k) % 4 !== h(k) % 5).length;
        console.log(\`moved \${((moved / keys.length) * 100).toFixed(1)}%\`);
      `, { output: 'moved 79.8%' }),
    ]),
    sec('consistent-hashing', t('الـ Consistent Hashing', 'Consistent hashing'), [
      p(
        "الفكرة: تخيل دايرة (ring) من 0 لـ 2³²−1. كل **node** بيتحط على الدايرة بـ hash للاسم بتاعه، وكل **key** بيتحط بـ hash بتاعه، والـ key بيروح لأول node **مع عقارب الساعة**. لما تضيف node، بياخد بس الـ keys اللي بينه وبين الـ node اللي قبله — يعني حوالي `1/N` من الـ keys بس بتتنقل.",
        "The idea: picture a ring from 0 to 2³²−1. Each **node** is placed on it by hashing its name, each **key** by hashing the key, and a key belongs to the first node **clockwise**. Adding a node takes over only the keys between it and its predecessor — roughly `1/N` of keys move.",
      ),
      diagram(`
        flowchart LR
          K1(("key user:7")) -->|"clockwise"| B["Node B"]
          A["Node A at 10%"] --- B["Node B at 40%"]
          B --- C["Node C at 75%"]
          C --- A
          D["New node D at 55%"] -.->|"takes keys 40%-55% from C only"| C
      `),
      p(
        "مشكلة: بـ 3 nodes بس، الأماكن العشوائية على الدايرة بتدي أجزاء مش متساوية (node ممكن ياخد 50%). الحل: **virtual nodes** — كل node حقيقي بيتحط 100–200 مرة على الدايرة (`A#0`، `A#1`...). كده التوزيع بيقرب من المتساوي، ولما node يقع الحمل بتاعه بيتوزع على كل الباقيين مش على جاره بس. وتقدر تدي node أقوى vnodes أكتر (weight).",
        "Problem: with only three nodes, random ring positions give uneven arcs (one node may own 50%). The fix: **virtual nodes** — each physical node is placed 100–200 times (`A#0`, `A#1`...). Distribution approaches even, and when a node dies its load spreads across all others instead of only its neighbour. Stronger nodes can get more vnodes (weight).",
      ),
      code('typescript', `
        import { createHash } from 'node:crypto';

        class HashRing {
          private ring: { pos: number; node: string }[] = [];
          constructor(nodes: string[], private vnodes = 150) { nodes.forEach(n => this.add(n)); }

          private hash(s: string) { return createHash('md5').update(s).digest().readUInt32BE(0); }

          add(node: string) {
            for (let i = 0; i < this.vnodes; i++) this.ring.push({ pos: this.hash(\`\${node}#\${i}\`), node });
            this.ring.sort((a, b) => a.pos - b.pos);
          }

          remove(node: string) { this.ring = this.ring.filter(v => v.node !== node); }

          get(key: string): string {
            const h = this.hash(key);
            let lo = 0, hi = this.ring.length;                    // binary search: first pos >= h
            while (lo < hi) { const mid = (lo + hi) >> 1; this.ring[mid].pos < h ? (lo = mid + 1) : (hi = mid); }
            return this.ring[lo % this.ring.length].node;         // wrap around the ring
          }
        }

        const keys = Array.from({ length: 10_000 }, (_, i) => \`user:\${i}\`);
        const ring = new HashRing(['cache-a', 'cache-b', 'cache-c', 'cache-d']);
        const before = keys.map(k => ring.get(k));
        ring.add('cache-e');
        const moved = keys.filter((k, i) => ring.get(k) !== before[i]).length;
        console.log(\`moved \${((moved / keys.length) * 100).toFixed(1)}%\`);
      `, {
        title: t('Hash ring بـ virtual nodes', 'A hash ring with virtual nodes'),
        notes: [
          [10, 'كل node حقيقي = 150 نقطة على الدايرة.', 'Each physical node = 150 points on the ring.'],
          [18, 'Binary search: O(log V) حيث V عدد الـ vnodes.', 'Binary search: O(log V) where V is the vnode count.'],
          [20, 'لو الـ hash أكبر من آخر نقطة نلف لأول نقطة — ده معنى \"ring\".', 'If the hash exceeds the last point we wrap to the first — that is the "ring".'],
        ],
        output: 'moved 21.7%',
      }),
      tip(
        "~20% ≈ `1/5` — تقريباً نصيب الـ node الجديد، مقارنة بـ 80% مع الـ modulo. البدائل الحديثة: **rendezvous (HRW) hashing** (بسيط ومن غير ring) و**jump consistent hash** من Google (سريع جداً بس بيفترض nodes مترقمة).",
        "~20% ≈ `1/5` — roughly the new node’s share, versus 80% with modulo. Modern alternatives: **rendezvous (HRW) hashing** (simple, no ring) and Google’s **jump consistent hash** (very fast but assumes numbered nodes).",
      ),
    ]),
    sec('real-systems', t('في الأنظمة الحقيقية والـ Distributed Caching', 'Real systems and distributed caching'), [
      table(
        [t('النظام', 'System'), t('أسلوب التقسيم', 'Partitioning')],
        ['Cassandra / DynamoDB', t('Consistent hashing على الـ partition key + vnodes', 'Consistent hashing on the partition key + vnodes')],
        ['Redis Cluster', t('16384 **hash slot** ثابتة؛ `CRC16(key) % 16384`، والـ slots بتتنقل بين الـ nodes', '16,384 fixed **hash slots**; `CRC16(key) % 16384`, slots move between nodes')],
        ['MongoDB', t('Range أو hashed shard key، الـ chunks بتتنقل بالـ balancer', 'Range or hashed shard key; chunks moved by the balancer')],
        ['Vitess / Citus (SQL)', t('Hash/range على column + routing layer', 'Hash/range on a column + routing layer')],
        ['Memcached clients', t('Ketama consistent hashing في الـ client', 'Ketama consistent hashing in the client')],
      ),
      p(
        "الـ **fixed slots** (Redis) حيلة ذكية: عدد الـ slots ثابت فالـ key دايماً بيروح نفس الـ slot، واللي بيتغير هو **مين ماسك الـ slot**. فالـ rebalancing = نقل slots كاملة. نفس الفكرة: اعمل shards منطقية كتير (مثلاً 1024) من الأول ووزعها على machines قليلة — ولما تكبر تنقل shards منطقية بدل ما تعيد تقسيم الداتا.",
        "**Fixed slots** (Redis) are a clever trick: the slot count is constant so a key always maps to the same slot; what changes is **who owns the slot**. Rebalancing = moving whole slots. Same idea: create many logical shards (say 1024) up front and spread them over few machines — when you grow, move logical shards instead of re-partitioning data.",
      ),
      code('bash', `
        redis-cli -c SET "{user:42}:cart" "..."
        redis-cli -c SET "{user:42}:profile" "..."
        redis-cli CLUSTER KEYSLOT "{user:42}:cart"
      `, {
        notes: [[1, 'الـ `{...}` اسمه **hash tag**: بس الجزء ده بيتعمله hash، فالـ keys الاتنين في نفس الـ slot وينفع تعمل عليهم `MULTI` أو Lua script.', 'The `{...}` is a **hash tag**: only that part is hashed, so both keys share a slot and can be used in `MULTI` or a Lua script.']],
        output: '(integer) 15880',
      }),
      mistake(
        "**Hot key**: key واحد (عداد views لماتش الأهلي والزمالك) بيجيله 100 ألف request/ثانية — مفيش sharding بيحل ده لأنه key واحد في shard واحدة. الحل: local in-process cache لثواني، أو تقسيم الـ key (`views:match:1#0..#15`) وتجمع وقت القراية.",
        "**Hot key**: a single key (the view counter for an Al Ahly vs Zamalek match) gets 100k requests/s — no sharding helps because it is one key on one shard. Fix: a local in-process cache for a few seconds, or split the key (`views:match:1#0..#15`) and sum on read.",
      ),
      best(
        "خطط للـ resharding من أول يوم: logical shards كتير، routing layer (أو library) واحد بيعرف الـ mapping، وأداة نقل online (double-write أو CDC ثم cutover). ومراقبة لحجم وحمل كل shard.",
        "Plan resharding from day one: many logical shards, a single routing layer (or library) owning the mapping, and an online move tool (double-write or CDC then cutover). Monitor size and load per shard.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ writes بقت الـ bottleneck. الحل الأنسب؟', 'Writes have become the bottleneck. Most suitable fix?'),
      options: [t('Read replicas', 'Read replicas'), t('Sharding', 'Sharding'), t('CDN', 'A CDN'), t('Cache-aside', 'Cache-aside')],
      answer: 1,
      explanation: t('كل replica بتطبق كل write؛ الـ sharding بيقسم الـ writes.', 'Every replica applies every write; sharding splits writes.'),
      difficulty: 'intermediate',
    },
    {
      q: t('مع consistent hashing و N nodes، إضافة node بتنقل تقريباً…', 'With consistent hashing and N nodes, adding one moves about…'),
      options: ['1/(N+1)', '(N−1)/N', t('كل الـ keys', 'All keys'), t('مفيش', 'None')],
      answer: 0,
      explanation: t('الـ node الجديد بياخد نصيبه بس.', 'The new node takes only its own share.'),
      difficulty: 'intermediate',
    },
    {
      q: t('فايدة الـ virtual nodes؟', 'Benefit of virtual nodes?'),
      options: [t('أمان', 'Security'), t('توزيع أكثر تساوي وتوزيع حمل الـ node الواقع على الكل', 'More even distribution and spreading a failed node’s load across all'), t('أقل memory', 'Less memory'), t('Strong consistency', 'Strong consistency')],
      answer: 1,
      explanation: t('نقط كتير لكل node بتنعم التوزيع.', 'Many points per node smooth the distribution.'),
      difficulty: 'advanced',
    },
    {
      q: t('SaaS، كل query بتاعة tenant واحد. أحسن shard key؟', 'SaaS where each query belongs to one tenant. Best shard key?'),
      options: ['created_at', 'tenant_id', 'country', 'order_id'],
      answer: 1,
      explanation: t('Query locality: كل الـ queries تتجاوب من shard واحدة.', 'Query locality: every query is served by one shard.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Rendezvous hashing', 'Rendezvous hashing'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب `pick(key, nodes)` بالـ HRW: لكل node احسب `hash(node + key)` واختار الأعلى', 'Write `pick(key, nodes)` with HRW: compute `hash(node + key)` per node and choose the highest'),
        t('قيس نسبة الـ keys اللي بتتنقل لما تضيف node خامس', 'Measure the share of keys that move when adding a fifth node'),
      ],
      solution: {
        lang: 'typescript',
        code: `import { createHash } from 'node:crypto';
const h = (s: string) => createHash('md5').update(s).digest().readUInt32BE(0);

function pick(key: string, nodes: string[]): string {
  let best = nodes[0], bestScore = -1;
  for (const n of nodes) {
    const score = h(\`\${n}:\${key}\`);
    if (score > bestScore) { bestScore = score; best = n; }
  }
  return best;
}

const keys = Array.from({ length: 10_000 }, (_, i) => \`user:\${i}\`);
const four = ['a', 'b', 'c', 'd'];
const moved = keys.filter(k => pick(k, four) !== pick(k, [...four, 'e'])).length;
console.log(moved / keys.length); // ~0.2`,
      },
      explanation: t('الـ key بيتنقل بس لو الـ node الجديد كسب عليه — احتمال 1/5. O(N) لكل lookup بس من غير ring.', 'A key moves only if the new node wins it — probability 1/5. O(N) per lookup but no ring needed.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ consistent hashing وليه بنحتاجه.', 'Explain consistent hashing and why we need it.'),
      a: t("مع `hash % N` تغيير N بينقل معظم الـ keys (cache misses جماعية أو نقل داتا ضخم). الـ consistent hashing بيحط الـ nodes والـ keys على ring والـ key يروح لأول node مع عقارب الساعة، فإضافة أو شيل node بينقل ~1/N بس. الـ virtual nodes بتحسن التوزيع وبتسمح بأوزان. بيستخدم في Cassandra و DynamoDB و Memcached clients؛ Redis Cluster بيستخدم fixed hash slots كفكرة قريبة.", "With `hash % N`, changing N moves most keys (mass cache misses or huge data movement). Consistent hashing places nodes and keys on a ring and a key goes to the first node clockwise, so adding or removing a node moves only ~1/N. Virtual nodes improve balance and allow weights. Used by Cassandra, DynamoDB and Memcached clients; Redis Cluster uses fixed hash slots, a related idea."),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تعمل unique email على users متقسمين بـ user_id؟', 'How do you enforce a unique email when users are sharded by user_id?'),
      a: t("الـ unique constraint بيشتغل جوه shard واحدة بس. الحلول: جدول lookup منفصل `email → user_id` متقسم بالـ email (global secondary index) وتكتب فيه الأول بـ unique constraint؛ أو تخلي الـ email نفسه جزء من الـ routing للـ login. ولازم تتعامل مع الفشل بين الكتابتين (saga أو cleanup job).", "Unique constraints only work within a shard. Options: a separate `email → user_id` lookup table sharded by email (a global secondary index) written first with a unique constraint, or route login by email. Handle failure between the two writes (saga or cleanup job)."),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['distributed-replication', 'distributed-cap-pacelc', 'scalability-database-scaling', 'caching-messaging-redis', 'mongodb'],
  realWorld: [
    t('ورقة Amazon Dynamo (2007) هي اللي نشرت الـ consistent hashing بالـ vnodes في قواعد البيانات.', 'Amazon’s Dynamo paper (2007) popularised consistent hashing with vnodes in databases.'),
    t('Discord بيقسم الرسايل في Cassandra/ScyllaDB بـ (channel_id, bucket زمني) عشان يتجنب partitions ضخمة.', 'Discord partitions messages in Cassandra/ScyllaDB by (channel_id, time bucket) to avoid huge partitions.'),
    t('Instagram عمل آلاف logical shards في Postgres على machines قليلة وبينقلهم لما يكبر.', 'Instagram created thousands of logical Postgres shards on few machines and moves them as it grows.'),
  ],
};

function h3_shardkey() {
  return p(
    "**اختيار الـ shard key** أهم قرار، وتغييره بعدين مكلف جداً. الـ key الكويس:",
    "**Choosing the shard key** is the most important decision, and changing it later is very expensive. A good key has:",
  );
}

export default lesson;
