import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'distributed-consistency-models',
  title: t('موديلات الـ Consistency: من Strong لـ Eventual', 'Consistency Models: From Strong to Eventual'),
  summary: t(
    'الطيف الكامل بين linearizability و eventual consistency: read-your-writes، monotonic reads، causal consistency — وإزاي تطبق كل واحد عملياً في API فيه primary و replicas.',
    'The full spectrum between linearizability and eventual consistency: read-your-writes, monotonic reads, causal consistency — and how to implement each in practice in an API with a primary and replicas.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['distributed-cap-pacelc'],
  objectives: [
    t('تفرق بين strong (linearizable) و sequential و causal و eventual consistency', 'Distinguish strong (linearizable), sequential, causal and eventual consistency'),
    t('تفهم الـ session guarantees: read-your-writes، monotonic reads، writes-follow-reads', 'Understand session guarantees: read-your-writes, monotonic reads, writes-follow-reads'),
    t('تطبق read-your-writes في Node/Laravel مع replicas', 'Implement read-your-writes in Node/Laravel with replicas'),
    t('تعرف الـ CRDTs وإمتى تستخدمها لـ eventual consistency من غير conflicts', 'Know CRDTs and when they give conflict-free eventual consistency'),
  ],
  sections: [
    sec('spectrum', t('الطيف: كل ما تقوى الضمانة، تزيد التكلفة', 'The spectrum: stronger guarantees cost more'), [
      p(
        'الـ "consistency model" هو عقد بين الـ database والـ application: "لو عملت writes بالشكل ده، الـ reads هتشوف إيه؟". مفيش "consistent أو لأ" — فيه درجات، وكل درجة أقوى محتاجة تنسيق (coordination) أكتر، يعني latency أكتر و availability أقل.',
		'A "consistency model" is a contract between the datastore and the application: "if writes happen like this, what can reads observe?". It is not binary — there are degrees, and each stronger level needs more coordination, meaning more latency and less availability.',
      ),
      diagram(`
        flowchart LR
          L["Linearizable - strong"] --> S["Sequential"]
          S --> CA["Causal"]
          CA --> RYW["Session guarantees: read-your-writes, monotonic reads"]
          RYW --> E["Eventual"]
          style L fill:#fde2e2
          style E fill:#e2f5e9
      `, t('من الشمال لليمين: ضمانات أضعف، latency أقل، availability أعلى.', 'Left to right: weaker guarantees, lower latency, higher availability.')),
      table(
        [t('الموديل', 'Model'), t('الضمانة', 'Guarantee'), t('متاح وقت partition؟', 'Available under partition?'), t('أمثلة', 'Examples')],
        ['Linearizable', t('كأن فيه نسخة واحدة؛ أي read بعد write اتعمله ack يشوفه — حسب الوقت الحقيقي', 'As if there were one copy; any read after an acknowledged write sees it — in real-time order'), t('لأ (CP)', 'No (CP)'), 'etcd, ZooKeeper writes, Spanner, single Postgres primary'],
        ['Sequential', t('كل العملاء بيشوفوا نفس الترتيب، بس مش لازم يطابق الوقت الحقيقي', 'All clients see the same order, not necessarily matching real time'), t('لأ', 'No'), t('ZooKeeper reads من followers', 'ZooKeeper reads from followers')],
        ['Causal', t('العمليات اللي ليها علاقة سبب ونتيجة بتظهر بالترتيب لكل الناس', 'Causally related operations appear in order to everyone'), t('أيوه', 'Yes'), t('MongoDB causal sessions، COPS', 'MongoDB causal sessions, COPS')],
        ['Read-your-writes', t('إنت بتشوف اللي إنت كتبته', 'You see your own writes'), t('أيوه (مع sticky)', 'Yes (with stickiness)'), t('Sticky sessions، Laravel `sticky`', 'Sticky sessions, Laravel `sticky`')],
        ['Eventual', t('لو الـ writes وقفت، كل النسخ هتتساوى في الآخر', 'If writes stop, all replicas eventually converge'), t('أيوه', 'Yes'), 'DNS, Cassandra ONE, S3 (historically), CDN caches'],
      ),
    ]),
    sec('anomalies', t('الـ Anomalies اللي المستخدم بيشوفها', 'Anomalies users actually see'), [
      p(
        'أسهل طريقة تفهم بيها الموديلات: شوف إيه اللي بيبوظ لما الضمانة مش موجودة. كل الأمثلة دي بتحصل في أي تطبيق بيقرا من async replicas.',
        'The easiest way to understand the models: look at what breaks when a guarantee is missing. All these examples happen in any app reading from async replicas.',
      ),
      diagram(`
        sequenceDiagram
          participant U as User
          participant API
          participant P as Primary
          participant R as Replica (lag 2s)
          U->>API: PATCH /profile name=Mona
          API->>P: UPDATE users SET name='Mona'
          P-->>API: OK
          API-->>U: 200 OK
          U->>API: GET /profile
          API->>R: SELECT name FROM users
          R-->>API: name='Mo' (old)
          API-->>U: Mo ... "my change disappeared!"
          P--)R: replication arrives 2s later
      `, t('Read-your-writes violation: أشهر bug في أي تطبيق بيستخدم read replicas.', 'Read-your-writes violation: the most common bug in any app that uses read replicas.')),
      table(
        [t('الـ Anomaly', 'Anomaly'), t('السيناريو', 'Scenario'), t('الضمانة اللي بتمنعه', 'Guarantee that prevents it')],
        [t('التعديل اختفى', 'My edit vanished'), t('عدلت الاسم، الـ refresh رجّع القديم', 'Edited name, refresh shows the old one'), 'Read-your-writes'],
        [t('الزمن رجع لورا', 'Time went backwards'), t('شفت كومنت، عملت refresh فاختفى (روحت لـ replica أبطأ)', 'Saw a comment, refreshed and it vanished (hit a slower replica)'), 'Monotonic reads'],
        [t('رد من غير سؤال', 'Answer before question'), t('شفت رد على كومنت قبل الكومنت نفسه', 'Saw a reply before the comment it replies to'), 'Causal consistency'],
        [t('Stale read عام', 'General stale read'), t('مستخدم تاني لسه شايف السعر القديم', 'Another user still sees the old price'), t('Linearizability (أو تقبله)', 'Linearizability (or accept it)')],
      ),
    ]),
    sec('ryw', t('تطبيق Read-your-writes و Monotonic reads', 'Implementing read-your-writes and monotonic reads'), [
      h('1) في Laravel: الـ `sticky` connection', '1) Laravel: `sticky` connection'),
      code('php', `
        // config/database.php
        'mysql' => [
            'read' => [
                'host' => [env('DB_READ_HOST_1'), env('DB_READ_HOST_2')],
            ],
            'write' => [
                'host' => [env('DB_WRITE_HOST')],
            ],
            'sticky' => true,
            'driver' => 'mysql',
            // ...
        ],
      `, {
        notes: [
          ['3-5', 'الـ SELECTs بتروح للـ replicas.', 'SELECTs go to the replicas.'],
          [9, '`sticky`: لو الـ request ده عمل write، أي read بعده **في نفس الـ request** يروح للـ primary. ده بيحل المشكلة جوه request واحد بس، مش بين requests.', '`sticky`: if this request performed a write, any later read **in the same request** goes to the primary. It fixes the problem within one request only, not across requests.'],
        ],
      }),
      h('2) في Node: "اقرا من الـ primary لمدة N ثانية بعد أي write"', '2) Node: "read from primary for N seconds after a write"'),
      code('typescript', `
        // Middleware: route a user's reads to the primary shortly after they write
        const PIN_MS = 5_000; // > p99 replication lag

        app.use((req, res, next) => {
          const lastWrite = Number(req.cookies['lw'] ?? 0);
          req.db = Date.now() - lastWrite < PIN_MS ? primaryPool : replicaPool;
          if (req.method !== 'GET') {
            req.db = primaryPool;
            res.cookie('lw', String(Date.now()), { httpOnly: true, maxAge: PIN_MS });
          }
          next();
        });
      `, {
        notes: [
          [2, 'الرقم لازم يكون أكبر من الـ replication lag الفعلي اللي بتقيسه (مثلاً `pg_stat_replication`).', 'The value must exceed the real replication lag you measure (e.g., via `pg_stat_replication`).'],
          [9, 'الـ cookie بيخلي الضمانة تعدي بين requests، وكمان لو الـ request التاني راح لـ API node تاني.', 'The cookie carries the guarantee across requests, even when the next request lands on another API node.'],
        ],
      }),
      h('3) الأدق: انتظر الـ LSN / الـ operation time', '3) The precise way: wait for the LSN / operation time'),
      code('typescript', `
        // MongoDB causal consistency: the session carries the operationTime
        const session = client.startSession({ causalConsistency: true });
        await orders.insertOne({ userId, total: 250 }, { session });
        // This read may hit a secondary, but the driver sends afterClusterTime,
        // so the secondary waits until it has replicated our insert.
        const mine = await orders
          .find({ userId }, { session, readPreference: 'secondary' })
          .toArray();
        await session.endSession();
      `, {
        notes: [
          [2, 'الـ session بيتتبع آخر `operationTime` شافه.', 'The session tracks the latest `operationTime` it has observed.'],
          ['6-8', 'الـ secondary مش هيرد قبل ما يلحق النقطة دي — read-your-writes + monotonic reads + causal من غير ما تقرا من الـ primary.', 'The secondary will not answer before reaching that point — read-your-writes + monotonic reads + causal without reading from the primary.'],
        ],
      }),
      tip(
        'في Postgres نفس الفكرة: خزّن `pg_current_wal_lsn()` بعد الـ write، وقبل القراءة من replica اتأكد إن `pg_last_wal_replay_lsn() >= saved_lsn`، أو ارجع للـ primary.',
        'In Postgres the same idea: store `pg_current_wal_lsn()` after the write, and before reading from a replica check `pg_last_wal_replay_lsn() >= saved_lsn`, otherwise fall back to the primary.',
      ),
    ]),
    sec('eventual', t('Eventual consistency و الـ CRDTs', 'Eventual consistency and CRDTs'), [
      p(
        'الـ eventual consistency بتقول حاجة واحدة بس: **لو الـ writes وقفت**، النسخ هتتقابل في نفس القيمة "في الآخر". مش بتقول إمتى، ولا إيه اللي هتشوفه في النص. السؤال الحقيقي: لما اتنين replicas قبلوا writes متعارضة، القيمة النهائية إيه؟',
        'Eventual consistency promises only one thing: **if writes stop**, replicas will converge "eventually". It does not say when, or what you see meanwhile. The real question: when two replicas accept conflicting writes, what is the final value?',
      ),
      p(
        'الـ **CRDTs** (Conflict-free Replicated Data Types) هي data structures متصممة إن الـ merge بتاعها commutative و associative و idempotent — فمهما الرسايل وصلت بأي ترتيب أو اتكررت، كل النسخ توصل لنفس النتيجة من غير conflicts.',
        '**CRDTs** (Conflict-free Replicated Data Types) are data structures whose merge is commutative, associative and idempotent — so regardless of message order or duplication, all replicas reach the same result without conflicts.',
      ),
      code('typescript', `
        // G-Counter: grow-only counter CRDT (e.g. likes across 3 regions)
        type GCounter = Record<string, number>; // nodeId -> count from that node

        const increment = (c: GCounter, node: string): GCounter => ({ ...c, [node]: (c[node] ?? 0) + 1 });
        const value = (c: GCounter) => Object.values(c).reduce((a, b) => a + b, 0);
        const merge = (a: GCounter, b: GCounter): GCounter => {
          const out: GCounter = { ...a };
          for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
          return out;
        };

        let cairo: GCounter = {}, dubai: GCounter = {};
        cairo = increment(increment(cairo, 'cairo'), 'cairo'); // 2 likes in Cairo
        dubai = increment(dubai, 'dubai');                      // 1 like in Dubai (partitioned)
        const healed1 = merge(cairo, dubai);
        const healed2 = merge(dubai, merge(cairo, cairo));      // different order + duplicate
        console.log(value(healed1), value(healed2));
      `, {
        notes: [
          [2, 'كل node بيزود الخانة بتاعته بس — مفيش اتنين بيكتبوا على نفس الخانة، فمفيش conflict.', 'Each node increments only its own slot — no two nodes write the same slot, so there is no conflict.'],
          [8, '`max` هي اللي بتخلي الـ merge idempotent: تطبيق نفس الـ state مرتين ما بيغيرش حاجة.', '`max` is what makes merge idempotent: applying the same state twice changes nothing.'],
        ],
        output: '3 3',
      }),
      table(
        [t('CRDT', 'CRDT'), t('بيعمل إيه', 'What it models'), t('استخدام', 'Use')],
        ['G-Counter / PN-Counter', t('عداد بيزيد (أو يزيد وينقص)', 'Counter that grows (or grows and shrinks)'), t('لايكات، مشاهدات', 'Likes, views')],
        ['G-Set / OR-Set', t('مجموعة (OR-Set بتسمح بالحذف)', 'Set (OR-Set allows removal)'), t('السلة، tags', 'Cart, tags')],
        ['LWW-Register', t('قيمة واحدة، الأحدث يكسب', 'Single value, latest wins'), t('إعدادات profile', 'Profile settings')],
        ['RGA / Yjs / Automerge', t('نص أو list بترتيب', 'Ordered text or list'), t('Google-Docs-style collaborative editing', 'Google-Docs-style collaborative editing')],
      ),
      warn(
        'الـ CRDTs مش بتحل الـ invariants العامة: ما تقدرش تضمن "الرصيد ما ينزلش تحت صفر" بـ PN-Counter من غير coordination. أي invariant عبر nodes محتاج CP.',
        'CRDTs do not solve global invariants: you cannot guarantee "balance never below zero" with a PN-Counter without coordination. Any cross-node invariant needs CP.',
      ),
    ]),
    sec('choose', t('تختار إيه؟', 'What should you choose?'), [
      ul(
        ['**Linearizable**: locks، leader election، unique constraints، رصيد، مخزون — أي حاجة فيها "مرة واحدة بس".', '**Linearizable**: locks, leader election, unique constraints, balances, stock — anything that must happen "exactly once".'],
        ['**Causal / session**: الافتراضي الكويس لأغلب الـ user-facing features: المستخدم يشوف شغله، والكومنتات تيجي بالترتيب.', '**Causal / session**: the sensible default for most user-facing features: users see their own work and comments arrive in order.'],
        ['**Eventual**: counters، analytics، feeds، search indexes، caches — لو الـ staleness بثواني مش هتضر حد.', '**Eventual**: counters, analytics, feeds, search indexes, caches — where seconds of staleness harm no one.'],
      ),
      mistake(
        'تحط read replicas عشان الـ performance وتنسى إن كل الـ "save then redirect" flows هتبوظ — ودي أول شكوى هتوصلك من الـ QA.',
        'Adding read replicas for performance and forgetting that every "save then redirect" flow will break — the first complaint you will get from QA.',
      ),
      mistake(
        'تفتكر إن الـ cache (Redis) جزء من الـ consistency model بتاع الـ DB. الـ cache-aside بيضيف stale reads جديدة؛ راجع [[caching-messaging]].',
        'Assuming the cache (Redis) shares the database\'s consistency model. Cache-aside introduces new stale reads; see [[caching-messaging]].',
      ),
      best(
        'قيس الـ replication lag واعمل alert عليه، واستخدمه لتحديد الـ pin window في read-your-writes.',
        'Measure replication lag, alert on it, and use it to size the pin window for read-your-writes.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('مستخدم غيّر صورته، عمل refresh، شاف الصورة القديمة. أنهي ضمانة اتكسرت؟', 'A user changed their photo, refreshed, and saw the old one. Which guarantee was broken?'),
      options: ['Monotonic reads', 'Read-your-writes', 'Causal consistency', 'Linearizability only'],
      answer: 1,
      explanation: t('المستخدم ما شافش الـ write بتاعه هو.', 'The user did not see their own write.'),
      difficulty: 'beginner',
    },
    {
      q: t('Laravel `sticky => true` بيضمن إيه؟', 'What does Laravel `sticky => true` guarantee?'),
      options: [
        t('كل الـ reads تروح للـ primary دايماً', 'All reads always go to the primary'),
        t('بعد write في نفس الـ request، الـ reads تروح للـ primary', 'After a write in the same request, reads go to the primary'),
        t('read-your-writes بين كل الـ requests', 'Read-your-writes across all requests'),
        t('linearizability', 'Linearizability'),
      ],
      answer: 1,
      explanation: t('هو per-request بس؛ الـ request الجاي ممكن يروح لـ replica متأخرة.', 'It is per-request only; the next request may hit a lagging replica.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه اللي بيخلي الـ merge في CRDT آمن مع رسايل مكررة؟', 'What makes a CRDT merge safe with duplicated messages?'),
      options: [t('إنه commutative بس', 'Only commutativity'), t('إنه idempotent', 'Idempotence'), t('الـ timestamps', 'Timestamps'), t('الـ locks', 'Locks')],
      answer: 1,
      explanation: t('idempotent = تطبيقه مرتين زي مرة. commutative بتحل مشكلة الترتيب مش التكرار.', 'Idempotent = applying twice equals applying once. Commutativity handles ordering, not duplication.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('PN-Counter لمخزون "تقريبي"', 'A PN-Counter for an "approximate" stock display'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب PN-Counter (increment و decrement و merge و value) فوق اتنين G-Counters', 'Write a PN-Counter (increment, decrement, merge, value) on top of two G-Counters'),
        t('بيّن إن الـ merge بأي ترتيب بيدي نفس النتيجة', 'Show that merging in any order gives the same result'),
        t('اشرح ليه ما ينفعش تستخدمه لمنع البيع لو المخزون صفر', 'Explain why it cannot be used to prevent selling at zero stock'),
      ],
      solution: {
        lang: 'typescript',
        code: `type G = Record<string, number>;
type PN = { p: G; n: G };
const gMerge = (a: G, b: G): G => {
  const o = { ...a };
  for (const [k, v] of Object.entries(b)) o[k] = Math.max(o[k] ?? 0, v);
  return o;
};
const sum = (g: G) => Object.values(g).reduce((a, b) => a + b, 0);

export const inc = (c: PN, node: string): PN => ({ ...c, p: { ...c.p, [node]: (c.p[node] ?? 0) + 1 } });
export const dec = (c: PN, node: string): PN => ({ ...c, n: { ...c.n, [node]: (c.n[node] ?? 0) + 1 } });
export const merge = (a: PN, b: PN): PN => ({ p: gMerge(a.p, b.p), n: gMerge(a.n, b.n) });
export const value = (c: PN) => sum(c.p) - sum(c.n);

// stock = 1; Cairo and Dubai each sell one while partitioned
let base: PN = inc({ p: {}, n: {} }, 'wh');
const cairo = dec(base, 'cairo');
const dubai = dec(base, 'dubai');
console.log(value(merge(cairo, dubai)), value(merge(dubai, cairo))); // -1 -1  -> oversold!`,
      },
      explanation: t(
        'الاتنين وصلوا لنفس القيمة (-1) — يعني convergence تمام، بس الـ invariant "المخزون ≥ 0" اتكسر لأن كل node قرر لوحده. منع الـ oversell محتاج coordination (CP) أو reservation مسبق لكل node (escrow).',
        'Both orders converge to the same value (-1) — convergence works, but the invariant "stock ≥ 0" broke because each node decided alone. Preventing oversell needs coordination (CP) or pre-allocated per-node reservations (escrow).',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين strong consistency و eventual consistency؟ إديني مثال لكل واحدة.', 'What is the difference between strong and eventual consistency? Give an example of each.'),
      a: t(
        'Strong (linearizable): أي read بعد write اتعمله ack بيشوفه، كأن فيه نسخة واحدة — مثال: خصم رصيد على Postgres primary أو etcd. Eventual: النسخ ممكن تختلف مؤقتاً وتتقابل لما الـ writes تقف — مثال: DNS، عداد لايكات على Cassandra بـ ONE. الـ strong بيكلف latency (انتظار quorum) و availability وقت الـ partitions.',
		'Strong (linearizable): any read after an acknowledged write sees it, as if there were one copy — e.g., debiting a balance on a Postgres primary or etcd. Eventual: replicas may temporarily differ and converge once writes stop — e.g., DNS, a like counter on Cassandra at ONE. Strong costs latency (waiting for a quorum) and availability during partitions.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('ضفنا read replicas وبقت الـ QA بتشتكي إن التعديلات "بتختفي". تحل إزاي؟', 'We added read replicas and QA complains that edits "disappear". How do you fix it?'),
      a: t(
        'ده read-your-writes violation بسبب الـ replication lag. حلول بالترتيب: (1) اقرا من الـ primary في الـ flows اللي بعد write مباشرة؛ (2) pin المستخدم على الـ primary لفترة أكبر من الـ p99 lag بعد أي write (cookie/session)؛ (3) الأدق: احفظ الـ LSN/operationTime ومتقراش من replica غير لما تلحقه (MongoDB causal sessions). وكمان monitor للـ lag.',
        'This is a read-your-writes violation caused by replication lag. Fixes in order: (1) read from the primary in flows immediately after a write; (2) pin the user to the primary for longer than the p99 lag after any write (cookie/session); (3) most precise: store the LSN/operationTime and only read from a replica that has caught up (MongoDB causal sessions). Also monitor lag.',
      ),
      level: 'mid',
      kind: 'debugging',
      followUps: [t('ولو المستخدم فتح التطبيق من جهازين؟', 'What if the user has two devices open?')],
    },
    {
      q: t('يعني إيه CRDT وإمتى ما ينفعش؟', 'What is a CRDT and when does it not work?'),
      a: t(
        'Data type بيعمل merge commutative/associative/idempotent، فكل الـ replicas تتقابل من غير coordination ولا conflicts — مناسب للـ counters والـ sets والـ collaborative editing. ما ينفعش لما يكون فيه invariant عبر الـ nodes (رصيد ≥ 0، username unique) لأن ده محتاج كل الـ nodes تتفق قبل القبول.',
        'A data type whose merge is commutative, associative and idempotent, so replicas converge without coordination or conflicts — good for counters, sets and collaborative editing. It fails when there is a cross-node invariant (balance ≥ 0, unique username) because that requires agreement before accepting a write.',
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['distributed-cap-pacelc', 'distributed-replication', 'caching-messaging', 'laravel', 'mongodb'],
  realWorld: [
    t('Facebook TAO بيقدم read-your-writes بتوجيه الـ reads لـ cache tier عارف بالـ writes الأخيرة.', 'Facebook TAO provides read-your-writes by routing reads to a cache tier aware of recent writes.'),
    t('Figma و Linear بيستخدموا أفكار CRDT للتعاون اللحظي؛ Redis Enterprise بيقدم CRDTs في الـ active-active.', 'Figma and Linear use CRDT-style ideas for real-time collaboration; Redis Enterprise offers CRDTs for active-active setups.'),
    t('AWS S3 بقى strongly consistent للـ read-after-write من ديسمبر 2020 بعد سنين من eventual consistency.', 'AWS S3 became strongly consistent for read-after-write in December 2020 after years of eventual consistency.'),
  ],
};
export default lesson;
