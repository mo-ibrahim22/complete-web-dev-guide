import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'distributed-replication',
  title: t('الـ Replication: Leader/Follower و Multi-Leader و Quorums', 'Replication: Leader/Follower, Multi-Leader and Quorums'),
  summary: t(
    'نسخ نفس الداتا على أكتر من جهاز عشان الـ availability والـ read scaling والقرب من المستخدم. هنفهم sync مقابل async، الـ replication lag ومشاكله، الـ failover و split-brain، والـ quorums (W + R > N).',
    'Copying the same data to several machines for availability, read scaling and proximity to users. Understand sync versus async, replication lag and its anomalies, failover and split-brain, and quorums (W + R > N).',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('الداتا الموزعة', 'Distributed Data'),
  prerequisites: ['distributed-consistency-models'],
  objectives: [
    t('تفهم single-leader replication و sync مقابل async', 'Understand single-leader replication and sync versus async'),
    t('تتعامل مع الـ replication lag: read-your-writes و monotonic reads', 'Handle replication lag: read-your-writes and monotonic reads'),
    t('تفهم الـ failover ومشكلة الـ split-brain والـ fencing', 'Understand failover, split-brain and fencing'),
    t('تحسب الـ quorums في الـ leaderless replication', 'Compute quorums in leaderless replication'),
  ],
  sections: [
    sec('why', t('ليه Replication؟', 'Why replicate?'), [
      ul(
        ['**High availability**: جهاز وقع؟ نسخة تانية تكمل.', '**High availability**: a machine dies, another copy carries on.'],
        ['**Read scaling**: الـ reads تتوزع على replicas كتير (أغلب التطبيقات 90% reads).', '**Read scaling**: reads spread across many replicas (most apps are ~90% reads).'],
        ['**Latency**: replica قريبة جغرافياً من المستخدمين.', '**Latency**: a replica geographically close to users.'],
        ['**Durability**: الداتا مكتوبة على أكتر من disk.', '**Durability**: data written to more than one disk.'],
      ),
      p(
        'بص، الـ replication سهل لو الداتا مش بتتغير. كل الصعوبة في **التغييرات**: إزاي توصل لكل النسخ، بأي ترتيب، وإيه اللي يحصل لو نسخة متأخرة أو مفصولة. وده بالظبط الـ trade-off اللي اتكلمنا عنه في [[distributed-cap-pacelc]].',
        'Replication is easy if data never changes. All the difficulty lies in **changes**: how they reach every copy, in what order, and what happens when a copy is behind or disconnected. That is exactly the trade-off from [[distributed-cap-pacelc]].',
      ),
    ]),
    sec('leader-follower', t('Single-Leader (Primary/Replica)', 'Single-leader (primary/replica)'), [
      p(
        'كل الـ writes بتروح لـ **leader** واحد. الـ leader بيكتب في الـ log بتاعه (WAL في Postgres، binlog في MySQL) ويبعت التغييرات للـ **followers** اللي بيطبقوها بنفس الترتيب. الـ reads ممكن تروح لأي حد. ده النموذج الأشهر: Postgres، MySQL، MongoDB replica sets، Redis.',
        'All writes go to one **leader**. It writes to its log (the WAL in Postgres, the binlog in MySQL) and streams changes to **followers**, which apply them in the same order. Reads may go anywhere. This is the most common model: Postgres, MySQL, MongoDB replica sets, Redis.',
      ),
      diagram(`
        flowchart LR
          APP["App"] -->|"writes"| L[("Leader")]
          L -->|"WAL stream"| F1[("Follower 1 - sync")]
          L -->|"WAL stream"| F2[("Follower 2 - async")]
          L -->|"WAL stream"| F3[("Follower 3 - async, other region")]
          APP -->|"reads"| F1
          APP -->|"reads"| F2
      `, t('writes على الـ leader، reads موزعة.', 'Writes on the leader, reads distributed.')),
      table(
        [t('النوع', 'Mode'), t('الـ commit بيرجع امتى', 'Commit returns when'), t('المميزات', 'Pros'), t('العيوب', 'Cons')],
        ['Synchronous', t('بعد ما الـ follower يأكد', 'After the follower confirms'), t('مفيش فقد داتا لو الـ leader وقع', 'No data loss if the leader dies'), t('latency أعلى؛ follower بطيء يوقف الـ writes', 'Higher latency; a slow follower stalls writes')],
        ['Asynchronous', t('فوراً بعد الكتابة المحلية', 'Right after the local write'), t('سريع، مش متأثر بالـ followers', 'Fast, unaffected by followers'), t('الـ writes الأخيرة ممكن تضيع في الـ failover', 'Recent writes may be lost on failover')],
        ['Semi-sync', t('بعد ما follower واحد على الأقل يأكد', 'After at least one follower confirms'), t('توازن عملي', 'A practical balance'), t('أبطأ شوية من async', 'Slightly slower than async')],
      ),
      code('ini', `
        # postgresql.conf on the primary
        wal_level = replica
        max_wal_senders = 10
        synchronous_commit = on
        synchronous_standby_names = 'ANY 1 (replica_a, replica_b)'
      `, {
        title: t('Semi-sync في Postgres', 'Semi-sync in Postgres'),
        notes: [[5, 'الـ commit يستنى أي replica واحدة من الاتنين — لو واحدة وقعت الـ writes مستمرة.', 'Commits wait for any one of the two replicas — if one dies, writes continue.']],
      }),
    ]),
    sec('lag', t('الـ Replication Lag ومشاكله', 'Replication lag and its anomalies'), [
      p(
        'مع async، الـ follower ممكن يكون متأخر milliseconds — أو دقايق وقت الضغط. ده بيعمل مشاكل حقيقية للمستخدم:',
        'With async replication a follower may lag by milliseconds — or minutes under load. That causes real user-facing anomalies:',
      ),
      table(
        [t('المشكلة', 'Anomaly'), t('بتحصل إزاي', 'How it happens'), t('الحل', 'Fix')],
        ['Read-your-writes', t('المستخدم عدل البروفايل، الـ read راح لـ replica متأخرة فشاف القديم', 'User edits profile, the read hits a lagging replica and shows the old one'), t('اقرا من الـ leader لفترة بعد الكتابة، أو استنى الـ LSN', 'Read from the leader for a while after writing, or wait for the LSN')],
        ['Monotonic reads', t('refresh مرتين راحوا لـ replicas مختلفة فالداتا "رجعت لورا"', 'Two refreshes hit different replicas so data "goes back in time"'), t('اربط المستخدم بنفس الـ replica (sticky by user id)', 'Pin the user to one replica (sticky by user id)')],
        ['Consistent prefix', t('الرد ظهر قبل السؤال', 'An answer appears before its question'), t('الأحداث المرتبطة على نفس الـ partition', 'Related events on the same partition')],
      ),
      code('php', `
        // config/database.php (Laravel)
        'mysql' => [
            'read'  => ['host' => [env('DB_READ_HOST_1'), env('DB_READ_HOST_2')]],
            'write' => ['host' => [env('DB_WRITE_HOST')]],
            'sticky' => true,
            // ...
        ],
      `, {
        notes: [[5, '`sticky`: لو الـ request ده عمل write، أي read بعده في نفس الـ request يروح للـ write host — read-your-writes جوه الـ request.', '`sticky`: once this request writes, later reads in the same request use the write host — read-your-writes within the request.']],
      }),
      code('typescript', `
        // Read-your-writes across requests: remember the last write time per user
        async function updateProfile(userId: string, data: Profile) {
          await primary.query('UPDATE users SET ... WHERE id = $1', [userId]);
          await redis.set(\`ryw:\${userId}\`, '1', 'EX', 5);
        }

        async function getProfile(userId: string) {
          const recentWrite = await redis.exists(\`ryw:\${userId}\`);
          const pool = recentWrite ? primary : replicas.pick();
          return pool.query('SELECT * FROM users WHERE id = $1', [userId]);
        }
      `, {
        notes: [
          [4, '5 ثواني أكبر من أقصى lag متوقع.', 'Five seconds exceeds the expected max lag.'],
          [9, 'المستخدم ده بس بيقرا من الـ primary مؤقتاً؛ الباقي من الـ replicas.', 'Only this user reads from the primary temporarily; everyone else uses replicas.'],
        ],
      }),
      warn(
        'راقب الـ lag (`pg_stat_replication.replay_lag` أو `Seconds_Behind_Source`) وخلي الـ load balancer يشيل الـ replica لو الـ lag عدى حد معين — replica متأخرة 10 دقايق أسوأ من مفيش replica.',
        'Monitor lag (`pg_stat_replication.replay_lag` or `Seconds_Behind_Source`) and pull a replica from rotation past a threshold — a replica 10 minutes behind is worse than none.',
      ),
    ]),
    sec('failover', t('الـ Failover و Split-Brain', 'Failover and split-brain'), [
      p(
        'لما الـ leader يقع: (1) **اكتشاف** — مفيش heartbeat لمدة timeout، (2) **اختيار** follower جديد (الأحدث)، (3) **إعادة توجيه** الـ clients. كل خطوة فيها فخ: timeout قصير = failovers كاذبة وقت الضغط؛ async follower = الـ writes الأخيرة ضاعت؛ والأخطر **split-brain**.',
        'When the leader fails: (1) **detect** — no heartbeat within a timeout, (2) **elect** a new leader (the most up-to-date follower), (3) **reroute** clients. Each step has traps: a short timeout causes false failovers under load; an async follower loses recent writes; and worst of all, **split-brain**.',
      ),
      diagram(`
        flowchart TB
          subgraph A["Side A of partition"]
            L1[("Old leader - still accepts writes")]
            C1["Clients A"] --> L1
          end
          subgraph B["Side B of partition"]
            L2[("New leader - elected")]
            C2["Clients B"] --> L2
          end
          L1 -.-x|"network partition"| L2
      `, t('Split-brain: اتنين فاكرين نفسهم leader وبيقبلوا writes متعارضة.', 'Split-brain: two nodes believe they are leader and accept conflicting writes.')),
      ul(
        ['**Quorum-based election** (Raft، etcd، Patroni): leader جديد محتاج أغلبية الأصوات — الجانب الأقلية مايقدرش ينتخب.', '**Quorum-based election** (Raft, etcd, Patroni): a new leader needs a majority — the minority side cannot elect.'],
        ['**Fencing / STONITH**: اعزل الـ leader القديم بالقوة (اقفل الـ VM، اسحب الـ IP).', '**Fencing / STONITH**: forcibly isolate the old leader (power off the VM, move the IP).'],
        ['**Fencing tokens**: كل leader ياخد رقم epoch أكبر، والـ storage يرفض writes بـ epoch أقدم.', '**Fencing tokens**: each leader gets a higher epoch number, and storage rejects writes with an older epoch.'],
        ['عدد فردي من الـ nodes (3 أو 5) عشان الأغلبية تبقى واضحة.', 'An odd number of nodes (3 or 5) so a majority is unambiguous.'],
      ),
      tip(
        'استخدم managed failover (RDS Multi-AZ، Cloud SQL HA، Patroni) بدل ما تكتب scripts بنفسك. الـ failover اليدوي المتسرع هو أشهر سبب لفقد الداتا.',
        'Use managed failover (RDS Multi-AZ, Cloud SQL HA, Patroni) rather than your own scripts. Hasty manual failover is the most common cause of data loss.',
      ),
    ]),
    sec('multi-leaderless', t('Multi-Leader و Leaderless و Quorums', 'Multi-leader, leaderless and quorums'), [
      p(
        '**Multi-leader**: leader في كل region يقبل writes محلياً ويزامن مع التانيين async. latency ممتازة للـ writes بس لازم **conflict resolution**: last-write-wins (بيضيع writes)، merge مخصص، أو **CRDTs** (counters و sets بتتدمج رياضياً). أمثلة: CouchDB، Google Docs (OT/CRDT)، offline-first apps.',
        '**Multi-leader**: a leader per region accepts local writes and syncs with the others asynchronously. Excellent write latency but you need **conflict resolution**: last-write-wins (loses writes), custom merges, or **CRDTs** (counters and sets that merge mathematically). Examples: CouchDB, Google Docs (OT/CRDT), offline-first apps.',
      ),
      p(
        '**Leaderless** (Dynamo-style: Cassandra، DynamoDB، Riak): الـ client بيكتب لـ N replicas ويستنى W تأكيدات، وبيقرا من R ويختار الأحدث. لو **W + R > N** يبقى أي read set بيتقاطع مع أي write set — فالـ read هيشوف آخر write (في الظروف العادية).',
        '**Leaderless** (Dynamo-style: Cassandra, DynamoDB, Riak): the client writes to N replicas and waits for W acks, reads from R and takes the newest. If **W + R > N**, every read set overlaps every write set — so reads see the latest write (under normal conditions).',
      ),
      table(
        ['N / W / R', t('النتيجة', 'Result'), t('مناسب لـ', 'Fits')],
        ['3 / 2 / 2', t('W+R=4 > 3: quorum، يستحمل node واقعة', 'W+R=4 > 3: quorum, tolerates one node down'), t('الافتراضي المتوازن', 'The balanced default')],
        ['3 / 3 / 1', t('reads سريعة جداً، write واحدة واقعة توقف الكتابة', 'Very fast reads; one node down blocks writes'), t('read-heavy', 'Read-heavy')],
        ['3 / 1 / 3', t('writes سريعة، reads بطيئة', 'Fast writes, slow reads'), t('write-heavy (logs)', 'Write-heavy (logs)')],
        ['3 / 1 / 1', t('W+R=2 ≤ 3: مفيش ضمان — eventual', 'W+R=2 ≤ 3: no guarantee — eventual'), t('أقل latency', 'Lowest latency')],
      ),
      code('sql', `
        -- Cassandra: replication factor 3, quorum per query
        CREATE KEYSPACE shop WITH replication = {'class': 'NetworkTopologyStrategy', 'eu-west': 3};
        CONSISTENCY QUORUM;
        INSERT INTO shop.carts (user_id, items) VALUES (42, ['sku-1']);
        SELECT items FROM shop.carts WHERE user_id = 42;
      `, {
        notes: [
          [2, 'N = 3 في الـ datacenter ده.', 'N = 3 in this datacenter.'],
          [3, 'QUORUM = 2 من 3 للـ write والـ read → W + R = 4 > 3.', 'QUORUM = 2 of 3 for both write and read → W + R = 4 > 3.'],
        ],
      }),
      mistake(
        'تفتكر إن الـ read replicas بتحل مشكلة الـ writes. الـ replication بيضاعف الـ reads بس؛ كل replica لازم تطبق كل write. لو الـ writes هي الـ bottleneck محتاج **sharding** — شوف [[distributed-sharding]].',
        'Believing read replicas fix write load. Replication multiplies reads only; every replica must apply every write. If writes are the bottleneck you need **sharding** — see [[distributed-sharding]].',
      ),
      best(
        'لأغلب التطبيقات: single-leader + semi-sync replica في AZ تانية + async replicas للـ reads + managed failover + read-your-writes للمستخدم اللي لسه كاتب.',
        'For most apps: single-leader + a semi-sync replica in another AZ + async replicas for reads + managed failover + read-your-writes for users who just wrote.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('مستخدم عدل اسمه وبعد refresh شاف القديم. أنهي anomaly؟', 'A user renamed themselves and after refresh saw the old name. Which anomaly?'),
      options: ['Read-your-writes violation', 'Split-brain', 'Write skew', 'Phantom read'],
      answer: 0,
      explanation: t('الـ read راح لـ replica لسه ماوصلهاش الـ write.', 'The read hit a replica the write had not reached yet.'),
      difficulty: 'intermediate',
    },
    {
      q: t('N=5. أنهي W و R بيحققوا quorum؟', 'N=5. Which W and R form a quorum?'),
      options: ['W=2, R=2', 'W=3, R=3', 'W=1, R=3', 'W=2, R=3'],
      answer: 1,
      explanation: t('3 + 3 = 6 > 5. الباقيين ≤ 5.', '3 + 3 = 6 > 5. The others are ≤ 5.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه اللي بيمنع الـ split-brain؟', 'What prevents split-brain?'),
      options: [t('replicas أكتر', 'More replicas'), t('انتخاب بأغلبية + fencing للـ leader القديم', 'Majority-based election + fencing the old leader'), t('async replication', 'Async replication'), t('caching', 'Caching')],
      answer: 1,
      explanation: t('الأقلية ماتقدرش تنتخب، والـ fencing يمنع القديم من الكتابة.', 'The minority cannot elect, and fencing stops the old leader writing.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Router للـ reads/writes مع حماية من الـ lag', 'A read/write router with lag protection'),
      difficulty: 'advanced',
      requirements: [
        t('دالة `pickReadPool()` تختار replica عشوائية من اللي الـ lag بتاعها أقل من 2 ثانية', 'A `pickReadPool()` choosing a random replica with lag under 2 seconds'),
        t('لو كلهم متأخرين، ارجع للـ primary', 'If all lag, fall back to the primary'),
        t('الـ lag يتقاس كل 5 ثواني في الخلفية', 'Measure lag every 5 seconds in the background'),
      ],
      solution: {
        lang: 'typescript',
        code: `const lagMs = new Map<Pool, number>();

setInterval(async () => {
  for (const r of replicas) {
    try {
      const { rows } = await r.query(
        "SELECT EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())) * 1000 AS lag",
      );
      lagMs.set(r, Number(rows[0].lag ?? 0));
    } catch {
      lagMs.set(r, Infinity);
    }
  }
}, 5000).unref();

export function pickReadPool(): Pool {
  const healthy = replicas.filter((r) => (lagMs.get(r) ?? Infinity) < 2000);
  if (healthy.length === 0) return primary;
  return healthy[Math.floor(Math.random() * healthy.length)];
}`,
      },
      explanation: t('`pg_last_xact_replay_timestamp` بيدي وقت آخر transaction اتطبقت. خلي بالك: لو مفيش writes خالص على الـ primary القيمة بتكبر رغم إن مفيش lag فعلي — في production استخدم LSN comparison أو heartbeat table.', '`pg_last_xact_replay_timestamp` gives the time of the last replayed transaction. Beware: with no writes on the primary this grows despite no real lag — in production compare LSNs or use a heartbeat table.'),
    },
  ],
  interview: [
    {
      q: t('Sync ولا async replication لـ DB بتاعة نظام مدفوعات؟', 'Sync or async replication for a payments database?'),
      a: t(
        'Semi-sync على الأقل: commit يستنى replica واحدة في AZ تانية عشان الـ RPO يبقى صفر لو الـ primary وقع، مع replicas async إضافية للـ reads والـ reporting. full sync لكل الـ replicas بيخلي أي replica بطيئة توقف المدفوعات. وفي الـ failover لازم أتأكد إن الـ leader الجديد هو الـ sync replica.',
        'At least semi-sync: commits wait for one replica in another AZ so RPO is zero if the primary dies, with extra async replicas for reads and reporting. Fully sync on all replicas lets any slow replica stall payments. On failover, ensure the new leader is the sync replica.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('اشرح W + R > N.', 'Explain W + R > N.'),
      a: t(
        'في leaderless replication الكتابة بتنجح لو W من N أكدوا، والقراية بتسأل R. لو المجموع أكبر من N يبقى لازم node واحدة على الأقل في الـ read set شافت آخر write، فبنرجع الأحدث بالـ version. مش ضمان linearizability كامل (sloppy quorums، concurrent writes)، بس ضمان عملي قوي.',
        'In leaderless replication a write succeeds when W of N acknowledge, and reads query R. If the sum exceeds N, at least one node in the read set has seen the latest write, so we return the newest by version. It is not full linearizability (sloppy quorums, concurrent writes), but a strong practical guarantee.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['distributed-consistency-models', 'distributed-cap-pacelc', 'distributed-sharding', 'scalability-database-scaling', 'db-design'],
  realWorld: [
    t('GitHub في 2018 عانى من split-brain بين data centers في MySQL failover وخد 24 ساعة يصلح الداتا.', 'GitHub\'s 2018 incident involved a cross-datacenter MySQL failover with divergent writes that took about 24 hours to reconcile.'),
    t('DynamoDB و Cassandra بيدوك اختيار الـ consistency level لكل request.', 'DynamoDB and Cassandra let you pick the consistency level per request.'),
  ],
};
export default lesson;
