import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * db-design module: ACID, isolation levels and anomalies, MVCC,
 * pessimistic vs optimistic locking, deadlocks, idempotency.
 */
const lesson: Lesson = {
  id: 'db-design-transactions-concurrency',
  title: t('الـ Transactions والـ Concurrency', 'Transactions and Concurrency'),
  summary: t(
    'ACID بالتفصيل، الـ isolation levels والمشاكل اللي كل level بيمنعها (lost update، write skew، phantom)، الـ MVCC، الـ pessimistic والـ optimistic locking، الـ deadlocks، والـ idempotency.',
    'ACID in depth, isolation levels and the anomalies each prevents (lost update, write skew, phantom), MVCC, pessimistic and optimistic locking, deadlocks, and idempotency.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  group: t('الاعتمادية', 'Reliability'),
  prerequisites: ['db-design-relational-modeling', 'sql'],
  objectives: [
    t('تشرح كل حرف في ACID بمثال حقيقي', 'Explain each letter of ACID with a real example'),
    t('تعرف الـ anomalies وأنهي isolation level بيمنعها', 'Know the anomalies and which isolation level prevents each'),
    t('تختار بين SELECT FOR UPDATE و optimistic locking و atomic updates', 'Choose between SELECT FOR UPDATE, optimistic locking and atomic updates'),
    t('تتجنب الـ deadlocks وتتعامل معاها', 'Avoid deadlocks and handle them'),
    t('تخلي العمليات الحساسة idempotent', 'Make sensitive operations idempotent'),
  ],
  sections: [
    sec('acid', t('الـ ACID', 'ACID'), [
      p(
        "الـ transaction مجموعة عمليات بتتعامل كوحدة واحدة. المثال الكلاسيكي: تحويل 500 جنيه من محفظة أحمد لمحفظة منى. لازم الخصم والإضافة يحصلوا مع بعض أو ميحصلش ولا واحد فيهم.",
        "A transaction is a group of operations treated as one unit. The classic example: transferring 500 EGP from Ahmed's wallet to Mona's. The debit and the credit must both happen, or neither.",
      ),
      table(
        [t('الحرف', 'Letter'), t('المعنى', 'Meaning'), t('في التحويل', 'In the transfer')],
        [t('A - Atomicity', 'A - Atomicity'), t('كله أو ولا حاجة', 'All or nothing'), t('لو السيرفر وقع بعد الخصم، الخصم بيترجع', 'If the server crashes after the debit, the debit is rolled back')],
        [t('C - Consistency', 'C - Consistency'), t('الـ constraints دايماً متحققة', 'Constraints always hold'), t('`CHECK (balance >= 0)` مش هيتكسر', '`CHECK (balance >= 0)` is never violated')],
        [t('I - Isolation', 'I - Isolation'), t('الـ transactions المتزامنة متأثرش على بعض بشكل غلط', 'Concurrent transactions do not interfere incorrectly'), t('تحويلين في نفس اللحظة ميضيعوش فلوس', 'Two simultaneous transfers do not lose money')],
        [t('D - Durability', 'D - Durability'), t('بعد الـ COMMIT الداتا مش هتضيع', 'After COMMIT, data survives'), t('اتكتب في الـ WAL على الـ disk قبل ما نرد OK', 'Written to the WAL on disk before acknowledging')],
      ),
      code('sql', `
        BEGIN;
        UPDATE wallets SET balance = balance - 500 WHERE user_id = 1;  -- Ahmed
        UPDATE wallets SET balance = balance + 500 WHERE user_id = 2;  -- Mona
        INSERT INTO ledger (from_user, to_user, amount) VALUES (1, 2, 500);
        COMMIT;
      `, {
        notes: [
          [2, '`balance = balance - 500` عملية atomic جوه الداتابيز: مفيش read-then-write في الـ app.', '`balance = balance - 500` is atomic inside the database: no read-then-write in the app.'],
          [5, 'لو أي statement فشل (مثلاً الـ CHECK)، بنعمل ROLLBACK وكأن مفيش حاجة حصلت.', 'If any statement fails (for example the CHECK), we ROLLBACK as if nothing happened.'],
        ],
      }),
    ]),
    sec('anomalies', t('المشاكل اللي بتحصل من الـ concurrency', 'Concurrency anomalies'), [
      ul(
        ["**Dirty read:** تقرا داتا transaction تانية لسه معملتش commit (وممكن تعمل rollback).", "**Dirty read:** reading data from another transaction that has not committed (and may roll back)."],
        ["**Non-repeatable read:** تقرا نفس الصف مرتين في نفس الـ transaction وتلاقي قيمتين مختلفتين.", "**Non-repeatable read:** reading the same row twice in one transaction and getting different values."],
        ["**Phantom read:** نفس الـ query بترجع صفوف زيادة في المرة التانية لأن حد عمل insert.", "**Phantom read:** the same query returns extra rows the second time because someone inserted."],
        ["**Lost update:** اتنين يقروا الرصيد 1000، كل واحد يضيف 100 ويكتب 1100. المفروض 1200.", "**Lost update:** two clients read a balance of 1000, each adds 100 and writes 1100. It should be 1200."],
        ["**Write skew:** دكتورين on-call، كل واحد بيشيك \"فيه غيري؟\" ويلاقي أيوه فيطلب أجازة. النتيجة صفر دكاترة.", "**Write skew:** two on-call doctors each check \"is anyone else on call?\", see yes, and go off duty. Result: zero doctors."],
      ),
      diagram(`
        sequenceDiagram
          participant A as Request A
          participant DB as Database
          participant B as Request B
          A->>DB: SELECT stock -> 1
          B->>DB: SELECT stock -> 1
          A->>DB: UPDATE stock = 0
          B->>DB: UPDATE stock = 0
          Note over DB: two orders, one item: lost update
      `, t('الـ lost update: الاتنين قروا نفس القيمة قبل ما حد يكتب', 'Lost update: both read the same value before either wrote')),
    ]),
    sec('isolation', t('الـ Isolation levels والـ MVCC', 'Isolation levels and MVCC'), [
      table(
        ['Level', 'Dirty read', 'Non-repeatable', 'Phantom', 'Lost update / write skew'],
        ['Read Uncommitted', t('ممكن (Postgres بيعامله كـ Read Committed)', 'Possible (Postgres treats it as Read Committed)'), t('ممكن', 'Possible'), t('ممكن', 'Possible'), t('ممكن', 'Possible')],
        [t('Read Committed (default في Postgres)', 'Read Committed (Postgres default)'), t('لأ', 'No'), t('ممكن', 'Possible'), t('ممكن', 'Possible'), t('ممكن', 'Possible')],
        [t('Repeatable Read (default في MySQL InnoDB)', 'Repeatable Read (MySQL InnoDB default)'), t('لأ', 'No'), t('لأ', 'No'), t('لأ في Postgres', 'No in Postgres'), t('lost update بيترفض في Postgres؛ write skew ممكن', 'Lost update rejected in Postgres; write skew possible')],
        ['Serializable', t('لأ', 'No'), t('لأ', 'No'), t('لأ', 'No'), t('لأ', 'No')],
      ),
      p(
        "PostgreSQL و MySQL بيستخدموا **MVCC** (Multi-Version Concurrency Control): الـ UPDATE مش بيكتب فوق الصف، بيعمل version جديدة. كل transaction بتشوف **snapshot**. النتيجة: القراية مش بتستنى الكتابة والكتابة مش بتستنى القراية. الكتابتين على نفس الصف بس هما اللي بيستنوا بعض.",
        "PostgreSQL and MySQL use **MVCC** (Multi-Version Concurrency Control): an UPDATE does not overwrite the row, it creates a new version. Each transaction sees a **snapshot**. The result: readers never wait for writers and writers never wait for readers. Only two writes to the same row wait for each other.",
      ),
      info(
        "في Read Committed كل statement بياخد snapshot جديد. في Repeatable Read و Serializable الـ transaction كلها بتشوف snapshot واحد من أولها.",
        "In Read Committed each statement takes a fresh snapshot. In Repeatable Read and Serializable the whole transaction sees a single snapshot taken at its start.",
      ),
      warn(
        "في Repeatable Read و Serializable لازم تكون مستعد لـ `could not serialize access` (SQLSTATE 40001). الحل إنك تعيد الـ transaction كلها من الأول (retry loop)، مش تعرض error للمستخدم.",
        "Under Repeatable Read and Serializable you must be ready for `could not serialize access` (SQLSTATE 40001). The fix is to retry the whole transaction from the start, not to show an error to the user.",
      ),
    ]),
    sec('locking', t('حل الـ race conditions عملياً', 'Solving race conditions in practice'), [
      h('1. Atomic update (الأبسط والأحسن)', '1. Atomic update (simplest and best)'),
      code('sql', `
        UPDATE products SET stock = stock - 1
        WHERE id = 10 AND stock >= 1
        RETURNING stock;
      `, {
        notes: [
          [2, 'الشرط والتعديل في statement واحد. لو رجع 0 rows يبقى المخزون خلص. مفيش race.', 'Condition and change in one statement. Zero rows returned means out of stock. No race.'],
        ],
      }),
      h('2. الـ Pessimistic locking: SELECT ... FOR UPDATE', '2. Pessimistic locking: SELECT ... FOR UPDATE'),
      p(
        "لما محتاج تقرا وتعمل logic معقد في الـ app قبل الكتابة. `FOR UPDATE` بيقفل الصفوف لحد آخر الـ transaction، وأي حد تاني عايز يعمل FOR UPDATE على نفس الصف بيستنى.",
        "When you must read and run complex app logic before writing. `FOR UPDATE` locks the rows until the transaction ends, and anyone else requesting FOR UPDATE on the same rows waits.",
      ),
      code('sql', `
        BEGIN;
        SELECT balance FROM wallets WHERE user_id = 1 FOR UPDATE;
        -- app checks limits, fraud rules, fees...
        UPDATE wallets SET balance = balance - 500 WHERE user_id = 1;
        COMMIT;

        -- job queue: each worker grabs a different job without waiting
        SELECT id FROM jobs WHERE status = 'pending'
        ORDER BY id LIMIT 1
        FOR UPDATE SKIP LOCKED;
      `, {
        notes: [
          [10, '`SKIP LOCKED` بيتخطى الصفوف المقفولة، فكذا worker يشتغلوا بالتوازي على jobs مختلفة.', '`SKIP LOCKED` skips locked rows so several workers process different jobs in parallel.'],
        ],
      }),
      h('3. الـ Optimistic locking: عمود version', '3. Optimistic locking: version column'),
      p(
        "مناسب لما التعارض نادر والعملية طويلة (المستخدم فاتح form بيعدل فيه 5 دقايق). مش بنقفل حاجة؛ بنتأكد وقت الكتابة إن محدش غير الصف من ساعة ما قريناه.",
        "Suitable when conflicts are rare and the operation is long (a user editing a form for 5 minutes). Nothing is locked; at write time we verify nobody changed the row since we read it.",
      ),
      code('javascript', `
        const { rows } = await db.query('SELECT id, title, version FROM articles WHERE id = $1', [id]);
        // ... user edits for a while ...
        const res = await db.query(
          'UPDATE articles SET title = $1, version = version + 1 WHERE id = $2 AND version = $3',
          [newTitle, id, rows[0].version],
        );
        if (res.rowCount === 0) {
          throw new ConflictError('Someone else edited this article. Reload and try again.');
        }
      `, {
        notes: [
          [4, '`AND version = $3`: الـ update بينجح بس لو النسخة لسه هي اللي قريناها.', '`AND version = $3`: the update succeeds only if the version is still the one we read.'],
          [7, '0 rows = حد سبقنا. في الـ HTTP ده 409 Conflict (أو 412 مع ETag).', '0 rows means someone beat us. In HTTP that is 409 Conflict (or 412 with ETags).'],
        ],
      }),
      table(
        [t('الطريقة', 'Approach'), t('مناسبة لـ', 'Fits'), t('العيب', 'Downside')],
        ['Atomic UPDATE', t('counters، مخزون، رصيد', 'Counters, stock, balances'), t('مش بتنفع لـ logic معقد', 'Not for complex logic')],
        ['SELECT FOR UPDATE', t('تعارض كتير، transaction قصيرة', 'Frequent conflicts, short transactions'), t('انتظار و deadlocks محتملة', 'Waiting and possible deadlocks')],
        [t('Optimistic (version)', 'Optimistic (version)'), t('تعارض نادر، تعديل طويل من المستخدم', 'Rare conflicts, long user edits'), t('retry أو رسالة conflict', 'Retry or conflict message')],
        ['Serializable', t('invariants معقدة زي write skew', 'Complex invariants such as write skew'), t('retries كتير تحت الضغط', 'Many retries under load')],
      ),
    ]),
    sec('deadlocks', t('الـ Deadlocks', 'Deadlocks'), [
      p(
        "Transaction A قفلت محفظة 1 وعايزة 2. Transaction B قفلت 2 وعايزة 1. كل واحدة مستنية التانية للأبد. الداتابيز بتكتشف ده وبتقتل واحدة منهم بـ `deadlock detected`.",
        "Transaction A locked wallet 1 and wants 2. Transaction B locked 2 and wants 1. Each waits for the other forever. The database detects it and kills one with `deadlock detected`.",
      ),
      ol(
        ["**اقفل بترتيب ثابت:** دايماً الـ id الأصغر الأول. التحويل من 2 لـ 1 يقفل 1 الأول برضه.", "**Lock in a consistent order:** always the smaller id first. A transfer from 2 to 1 also locks 1 first."],
        ["**خلي الـ transactions قصيرة:** متعملش HTTP call لـ payment gateway جوه transaction مفتوحة.", "**Keep transactions short:** never make an HTTP call to a payment gateway inside an open transaction."],
        ["**اعمل retry** للـ deadlock والـ serialization failures مع backoff.", "**Retry** deadlocks and serialization failures with backoff."],
        ["**حط `lock_timeout` و `statement_timeout`** عشان request واحدة متعلقش الدنيا.", "**Set `lock_timeout` and `statement_timeout`** so one request cannot hang everything."],
      ),
      code('javascript', `
        async function transfer(fromId, toId, amount) {
          return withRetry(() => db.tx(async (tx) => {
            const [a, b] = fromId < toId ? [fromId, toId] : [toId, fromId];
            await tx.query('SELECT 1 FROM wallets WHERE user_id IN ($1, $2) ORDER BY user_id FOR UPDATE', [a, b]);
            const r = await tx.query(
              'UPDATE wallets SET balance = balance - $1 WHERE user_id = $2 AND balance >= $1', [amount, fromId]);
            if (r.rowCount === 0) throw new InsufficientFunds();
            await tx.query('UPDATE wallets SET balance = balance + $1 WHERE user_id = $2', [amount, toId]);
          }), { retryOn: ['40001', '40P01'], attempts: 3 });
        }
      `, {
        notes: [
          [3, 'ترتيب ثابت للـ locks يمنع الـ deadlock من الأساس.', 'A consistent lock order prevents deadlocks in the first place.'],
          [10, '`40001` serialization failure و `40P01` deadlock: الاتنين آمن نعيدهم.', '`40001` is a serialization failure and `40P01` a deadlock: both are safe to retry.'],
        ],
      }),
    ]),
    sec('idempotency', t('الـ Idempotency', 'Idempotency'), [
      p(
        "الشبكة بتقطع. الـ client بعت \"ادفع 500\"، الـ server نفذ، والرد ضاع. الـ client هيعيد. من غير idempotency هنخصم مرتين. الحل: الـ client يبعت `Idempotency-Key` فريد، والـ server يخزنه بـ UNIQUE constraint في نفس الـ transaction.",
        "Networks fail. The client sent \"pay 500\", the server executed it, and the response was lost. The client retries. Without idempotency we charge twice. The fix: the client sends a unique `Idempotency-Key`, and the server stores it under a UNIQUE constraint in the same transaction.",
      ),
      code('sql', `
        CREATE TABLE payments (
          id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          idempotency_key text NOT NULL UNIQUE,
          user_id bigint NOT NULL,
          amount numeric(12,2) NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now()
        );
        INSERT INTO payments (idempotency_key, user_id, amount)
        VALUES ('c1f0-9e7a', 1, 500)
        ON CONFLICT (idempotency_key) DO NOTHING
        RETURNING id;
      `, {
        notes: [
          [10, 'لو المفتاح موجود، مفيش insert ومفيش خصم تاني؛ الـ server يرجع نتيجة العملية الأولى.', 'If the key exists, nothing is inserted and nothing is charged again; the server returns the original result.'],
        ],
      }),
      mistake(
        "تعمل check في الكود \"هل الـ key موجود؟\" وبعدين insert. طلبين في نفس اللحظة هيعدوا الاتنين من الـ check. الـ UNIQUE constraint هو الضمان الوحيد.",
        "Checking in code \"does the key exist?\" and then inserting. Two simultaneous requests both pass the check. The UNIQUE constraint is the only guarantee.",
      ),
      best(
        "القاعدة: أي invariant مهم (مفيش رصيد سالب، مفيش حجز مزدوج، مفيش دفع مكرر) لازم يتفرض جوه الداتابيز بـ constraint أو atomic statement أو lock، مش بـ if في الكود.",
        "The rule: every important invariant (no negative balance, no double booking, no duplicate payment) must be enforced inside the database by a constraint, an atomic statement or a lock, not by an if in code.",
      ),
      tip(
        "الـ transactions عبر أكتر من service (order + payment + shipping) مش بتتعمل بـ ACID؛ بتتعمل بـ Saga و Outbox pattern. شوف [[distributed|موديول الـ Distributed Systems]].",
        "Transactions spanning several services (order + payment + shipping) are not done with ACID; they use Sagas and the Outbox pattern. See the [[distributed|Distributed Systems module]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('اتنين قروا stock = 1 وكل واحد كتب 0. ده اسمه إيه؟', 'Two clients read stock = 1 and each wrote 0. What is this called?'),
      options: ['Dirty read', 'Phantom read', 'Lost update', 'Deadlock'],
      answer: 2,
      explanation: t('تحديث واحد ضاع لأن الاتنين اشتغلوا على نفس القيمة القديمة.', 'One update was lost because both worked from the same stale value.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أبسط حل لخصم المخزون بأمان؟', 'Simplest safe way to decrement stock?'),
      options: [t('SELECT ثم UPDATE في الكود', 'SELECT then UPDATE in code'), '`UPDATE ... SET stock = stock - 1 WHERE stock >= 1`', t('Mutex في الـ Node process', 'A mutex in the Node process'), t('Cache في Redis', 'A Redis cache')],
      answer: 1,
      explanation: t('statement واحد atomic فيه الشرط والتعديل. الـ mutex مش بيشتغل مع كذا instance.', 'One atomic statement with condition and change. A mutex fails with multiple instances.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه فايدة `FOR UPDATE SKIP LOCKED`؟', 'What does `FOR UPDATE SKIP LOCKED` give you?'),
      options: [t('بيمنع الـ dirty reads', 'Prevents dirty reads'), t('workers كتير ياخدوا jobs مختلفة من غير انتظار', 'Many workers take different jobs without waiting'), t('بيسرع الـ SELECT', 'Speeds up SELECT'), t('بيلغي الـ locks', 'Disables locks')],
      answer: 1,
      explanation: t('بيتخطى الصفوف المقفولة فكل worker ياخد صف متاح.', 'It skips locked rows so each worker takes an available one.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي level بيمنع الـ write skew؟', 'Which level prevents write skew?'),
      options: ['Read Committed', 'Repeatable Read', 'Serializable', 'Read Uncommitted'],
      answer: 2,
      explanation: t('الـ Serializable بس بيضمن إن النتيجة زي تنفيذ الـ transactions واحدة ورا التانية.', 'Only Serializable guarantees results equivalent to running transactions one after another.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('حجز آخر كرسي في حفلة', 'Booking the last seat at a concert'),
      difficulty: 'advanced',
      requirements: [
        t('جدول `seats(id, event_id, status, booked_by, version)`.', 'Table `seats(id, event_id, status, booked_by, version)`.'),
        t('آلاف المستخدمين بيحاولوا يحجزوا نفس الكرسي في نفس الثانية.', 'Thousands of users try to book the same seat in the same second.'),
        t('بالظبط مستخدم واحد ينجح، والباقي ياخدوا رسالة واضحة، ومن غير deadlocks.', 'Exactly one user succeeds, the rest get a clear message, with no deadlocks.'),
      ],
      hints: [t('هل محتاج تقرا الأول أصلاً؟', 'Do you even need to read first?')],
      solution: {
        lang: 'sql',
        code: `-- one atomic conditional update: no explicit lock, no read-then-write
UPDATE seats
SET status = 'booked', booked_by = $1, version = version + 1
WHERE id = $2 AND status = 'available'
RETURNING id;
-- rowCount = 1 -> success; rowCount = 0 -> "seat already taken" (HTTP 409)

-- booking several seats at once: lock in a consistent order first
BEGIN;
SELECT id FROM seats WHERE id = ANY($2) AND status = 'available'
ORDER BY id FOR UPDATE NOWAIT;
-- if count differs from requested -> ROLLBACK and report
UPDATE seats SET status = 'booked', booked_by = $1 WHERE id = ANY($2);
COMMIT;`,
      },
      explanation: t(
        'الـ conditional UPDATE بيخلي الداتابيز تقرر مين يكسب: أول واحد ياخد الـ row lock يغير الـ status، والباقي يلاقوا الشرط مش متحقق. للحجز المتعدد، الترتيب بالـ id يمنع الـ deadlock و `NOWAIT` بيرد فوراً بدل الانتظار.',
        'The conditional UPDATE lets the database decide the winner: the first to take the row lock changes the status, and the rest find the condition false. For multi-seat booking, ordering by id prevents deadlocks and `NOWAIT` fails fast instead of waiting.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح MVCC وليه مهم.', 'Explain MVCC and why it matters.'),
      a: t(
        'بدل ما الـ UPDATE يكتب فوق الصف، بيعمل version جديدة، وكل transaction بتشوف snapshot متسق حسب وقتها. فالقراية مش بتستنى الكتابة والعكس، وده بيدي concurrency عالية. التمن: versions قديمة لازم VACUUM ينضفها، وإلا الـ bloat يكبر.',
        'Instead of overwriting a row, an UPDATE creates a new version, and each transaction sees a consistent snapshot for its point in time. Reads do not block writes and vice versa, giving high concurrency. The cost: old versions must be cleaned by VACUUM, otherwise bloat grows.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Optimistic ولا pessimistic locking؟ إمتى كل واحد؟', 'Optimistic or pessimistic locking? When each?'),
      a: t(
        'الـ pessimistic (FOR UPDATE) لما التعارض متكرر والـ transaction قصيرة، زي خصم رصيد. الـ optimistic (version column) لما التعارض نادر والعملية طويلة أو فيها تفكير بشري، زي تعديل مقال؛ بنكشف التعارض وقت الكتابة ونرجع 409. ولو العملية تتعمل في statement واحد، الـ atomic update أحسن من الاتنين.',
        'Pessimistic (FOR UPDATE) when conflicts are frequent and transactions short, like debiting a balance. Optimistic (version column) when conflicts are rare and the operation is long or involves human think time, like editing an article; we detect conflicts at write time and return 409. If the operation fits in one statement, an atomic update beats both.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('payment endpoint ممكن يتنادى مرتين بسبب retries. إزاي تمنع الدفع المكرر؟', 'A payment endpoint may be called twice due to retries. How do you prevent double charging?'),
      a: t(
        'Idempotency key من الـ client، متخزن بـ UNIQUE constraint في نفس الـ transaction اللي بتسجل الدفع، ومعاه الـ response. الطلب المكرر يلاقي الـ key ويرجع نفس النتيجة. ونفس المفتاح بيتبعت للـ payment provider لأن Stripe مثلاً بيدعم idempotency keys.',
        'A client-provided idempotency key stored under a UNIQUE constraint in the same transaction that records the payment, along with the response. A repeated request finds the key and returns the same result. The same key is passed to the payment provider, since Stripe for example supports idempotency keys.',
      ),
      level: 'advanced',
      kind: 'system-design',
      mistakes: [t('الاعتماد على check في الكود من غير unique constraint.', 'Relying on a code check without a unique constraint.')],
    },
  ],
  related: ['db-design-relational-modeling', 'db-design-zero-downtime-migrations', 'sql', 'distributed'],
  realWorld: [
    t('المحافظ الإلكترونية والبنوك بتستخدم ledger tables و atomic updates و idempotency keys.', 'E-wallets and banks use ledger tables, atomic updates and idempotency keys.'),
    t('أنظمة الحجز (تذاكر، طيران) بتستخدم conditional updates أو FOR UPDATE NOWAIT.', 'Booking systems (tickets, flights) use conditional updates or FOR UPDATE NOWAIT.'),
    t('Job queues زي Graphile Worker و Que مبنية على FOR UPDATE SKIP LOCKED.', 'Job queues such as Graphile Worker and Que are built on FOR UPDATE SKIP LOCKED.'),
  ],
};

export default [lesson];
