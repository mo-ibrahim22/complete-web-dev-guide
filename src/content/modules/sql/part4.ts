import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/* ------------------------------------------------------------------ */
/* Lesson 9: Transactions and isolation levels                         */
/* ------------------------------------------------------------------ */
const isolation: Lesson = {
  id: 'sql-transactions-isolation',
  title: t('الـ Transactions و Isolation levels والـ Anomalies', 'Transactions, Isolation Levels and Anomalies'),
  summary: t(
    'BEGIN و COMMIT و SAVEPOINT عملياً، الـ anomalies (dirty read، non-repeatable read، phantom، lost update، write skew)، ومستويات العزل في PostgreSQL و MySQL.',
    'BEGIN, COMMIT and SAVEPOINT in practice, the anomalies (dirty read, non-repeatable read, phantom, lost update, write skew), and isolation levels in PostgreSQL and MySQL.',
  ),
  difficulty: 'advanced',
  minutes: 25,
  prerequisites: ['db-basics-transactions-acid', 'sql-modifying-data'],
  objectives: [
    t('تكتب transactions صح من SQL ومن كود Node.js مع retry', 'Write correct transactions in SQL and from Node.js code with retry'),
    t('تشرح كل anomaly بسيناريو زمني بين transactionين', 'Explain each anomaly with a timeline between two transactions'),
    t('تعرف كل isolation level بيمنع إيه، والـ defaults في PostgreSQL و MySQL', 'Know what each isolation level prevents and the PostgreSQL and MySQL defaults'),
    t('تحل مشكلة الـ lost update بثلاث طرق', 'Solve the lost update problem three ways'),
  ],
  sections: [
    sec('tx-basics', t('الـ Transaction عملياً', 'Transactions in practice'), [
      p(
        "في [[db-basics-transactions-acid]] فهمنا الـ ACID نظرياً. هنا هنشوف الحرف **I** (Isolation) بالتفصيل، لأنه الحرف اللي بيعمل أغرب الـ bugs في الـ production: bugs مبتحصلش على جهازك أبداً، وبتحصل بس لما مستخدمين اتنين يعملوا نفس الحاجة في نفس الملي ثانية.",
        "In [[db-basics-transactions-acid]] we covered ACID conceptually. Here we dig into the **I** (Isolation), the letter behind the strangest production bugs: bugs that never happen on your machine and only appear when two users do the same thing in the same millisecond.",
      ),
      code('sql', `
        BEGIN;
          INSERT INTO orders (id, customer_id, status, order_date) VALUES (107, 5, 'pending', CURRENT_DATE);
          INSERT INTO order_items VALUES (107, 2, 1, 210.00);
          SAVEPOINT before_gift;
          INSERT INTO order_items VALUES (107, 6, 1, 500.00);
          -- the gift card turned out to be out of region
          ROLLBACK TO SAVEPOINT before_gift;
          UPDATE products SET stock = stock - 1 WHERE id = 2;
        COMMIT;
      `, {
        notes: [
          [1, 'من غير BEGIN كل أمر بيبقى transaction لوحده (autocommit).', 'Without BEGIN every statement is its own transaction (autocommit).'],
          [4, 'الـ SAVEPOINT نقطة ترجع لها من غير ما تلغي الـ transaction كلها.', 'A SAVEPOINT is a point you can roll back to without aborting the whole transaction.'],
          [9, 'كل التغييرات بتبان للناس التانية مرة واحدة هنا بس.', 'All changes become visible to others at once, only here.'],
        ],
      }),
      info(
        "في PostgreSQL لو أي أمر جوه الـ transaction فشل، الـ transaction كلها بتبقى `aborted` وأي أمر بعد كده بيرفض لحد الـ ROLLBACK (`current transaction is aborted, commands ignored`). في MySQL الأمر اللي فشل بس هو اللي بيتلغي والباقي مكمل، فلازم إنت تعمل ROLLBACK بنفسك.",
        "In PostgreSQL, if any statement in a transaction fails the whole transaction becomes `aborted` and further statements are rejected until ROLLBACK (`current transaction is aborted, commands ignored`). In MySQL only the failed statement is undone and the rest carry on, so you must ROLLBACK yourself.",
      ),
    ]),
    sec('anomalies', t('الـ Anomalies: إيه اللي ممكن يبوظ؟', 'Anomalies: what can go wrong?'), [
      p(
        "العزل الكامل (كأن كل transaction لوحدها في الدنيا) غالي، فالداتابيز بتديك مستويات أضعف أسرع، وكل مستوى بيسمح بـ anomalies معينة. لازم تعرفهم بالاسم:",
        "Perfect isolation (each transaction alone in the world) is expensive, so databases offer weaker, faster levels, each allowing certain anomalies. Know them by name:",
      ),
      h('1. Dirty read', '1. Dirty read'),
      p(
        "تقرا داتا transaction تانية لسه ماعملتش commit، وبعدين هي تعمل rollback. يعني إنت بنيت قرار على داتا عمرها ما كانت موجودة.",
        "You read another transaction's uncommitted data, then it rolls back. You made a decision based on data that never existed.",
      ),
      h('2. Non-repeatable read', '2. Non-repeatable read'),
      p(
        "تقرا نفس الصف مرتين في نفس الـ transaction وتلاقي قيمة مختلفة، لأن حد عمل UPDATE و commit في النص.",
        "You read the same row twice in one transaction and get different values because someone updated and committed in between.",
      ),
      h('3. Phantom read', '3. Phantom read'),
      p(
        "تعمل نفس الـ query بشرط (`WHERE status = 'pending'`) مرتين وعدد الصفوف يختلف، لأن حد عمل INSERT لصف جديد بيحقق الشرط.",
        "You run the same filtered query (`WHERE status = 'pending'`) twice and the row count changes because someone inserted a new matching row.",
      ),
      h('4. Lost update', '4. Lost update'),
      diagram(`
        sequenceDiagram
          participant T1 as T1 (Ahmed buys)
          participant DB as products.stock
          participant T2 as T2 (Mona buys)
          T1->>DB: SELECT stock -> 5
          T2->>DB: SELECT stock -> 5
          T1->>DB: UPDATE stock = 4
          T1->>DB: COMMIT
          T2->>DB: UPDATE stock = 4
          T2->>DB: COMMIT
          Note over DB: 2 sold but stock = 4, one update lost
      `, t('الاتنين قروا 5 وكتبوا 5-1 في الكود. بيعنا اتنين والمخزن نقص واحد بس.', 'Both read 5 and wrote 5-1 from application code. Two were sold but stock dropped by one.')),
      h('5. Write skew', '5. Write skew'),
      p(
        "أخطرهم وأصعبهم في الفهم. قاعدة: \"لازم يبقى فيه دكتور واحد على الأقل on-call\". فيه اتنين on-call. كل واحد فيهم في نفس اللحظة بيتأكد \"فيه غيري؟ أيوه، 2\" وبيشيل نفسه. كل transaction عدّلت **صف مختلف**، فمفيش تعارض مباشر، بس النتيجة النهائية: صفر دكاترة. الـ snapshot isolation العادي مش بيمنعها.",
        "The trickiest one. Rule: \"at least one doctor must be on call\". Two are on call. At the same moment each checks \"is anyone else on call? yes, 2\" and removes themselves. Each transaction modified a **different row**, so there is no direct conflict, yet the final state has zero doctors. Plain snapshot isolation does not prevent it.",
      ),
    ]),
    sec('levels', t('مستويات العزل', 'Isolation levels'), [
      table(
        [t('المستوى', 'Level'), 'Dirty read', 'Non-repeatable', 'Phantom', 'Lost update', 'Write skew'],
        ['READ UNCOMMITTED', t('ممكن*', 'Possible*'), t('ممكن', 'Possible'), t('ممكن', 'Possible'), t('ممكن', 'Possible'), t('ممكن', 'Possible')],
        ['READ COMMITTED', t('ممنوع', 'Prevented'), t('ممكن', 'Possible'), t('ممكن', 'Possible'), t('ممكن', 'Possible'), t('ممكن', 'Possible')],
        ['REPEATABLE READ', t('ممنوع', 'Prevented'), t('ممنوع', 'Prevented'), t('PG: ممنوع / MySQL: ممنوع للقراية العادية', 'PG: prevented / MySQL: prevented for plain reads'), t('PG: ممنوع (error) / MySQL: ممكن', 'PG: prevented (error) / MySQL: possible'), t('ممكن', 'Possible')],
        ['SERIALIZABLE', t('ممنوع', 'Prevented'), t('ممنوع', 'Prevented'), t('ممنوع', 'Prevented'), t('ممنوع', 'Prevented'), t('ممنوع', 'Prevented')],
      ),
      p(
        "* PostgreSQL بيعامل READ UNCOMMITTED كأنه READ COMMITTED، فمفيش dirty reads فيه أبداً. الجدول فوق بيوضح إن الـ SQL standard بيحدد **الحد الأدنى**، والـ engines بتدي حماية أكتر أحياناً.",
        "* PostgreSQL treats READ UNCOMMITTED as READ COMMITTED, so dirty reads never happen there. The table shows that the SQL standard defines a **minimum**; engines sometimes give more protection.",
      ),
      table(
        ['', 'PostgreSQL', 'MySQL InnoDB'],
        [t('الـ default', 'Default'), 'READ COMMITTED', 'REPEATABLE READ'],
        [t('الآلية', 'Mechanism'), t('MVCC: كل query بتشوف snapshot', 'MVCC: each statement sees a snapshot'), t('MVCC للقراية + next-key/gap locks للـ locking reads', 'MVCC for reads + next-key/gap locks for locking reads')],
        [t('REPEATABLE READ', 'REPEATABLE READ'), t('snapshot ثابت للـ transaction كلها؛ لو حاولت تعدّل صف اتعدّل بعد الـ snapshot: error 40001', 'One snapshot for the whole transaction; updating a row changed after the snapshot raises error 40001'), t('snapshot للقراية، بس الـ UPDATE بيشوف آخر نسخة committed', 'Snapshot for reads, but UPDATE sees the latest committed version')],
        ['SERIALIZABLE', t('SSI: بيراقب الاعتماديات ويرفض بـ 40001', 'SSI: tracks dependencies and aborts with 40001'), t('بيحول كل SELECT لـ FOR SHARE (locks كتير)', 'Turns every SELECT into FOR SHARE (heavy locking)')],
      ),
      code('sql', `
        -- Per transaction
        BEGIN ISOLATION LEVEL REPEATABLE READ;               -- PostgreSQL
        SET TRANSACTION ISOLATION LEVEL SERIALIZABLE; START TRANSACTION;  -- MySQL

        -- Check the current level
        SHOW transaction_isolation;      -- PostgreSQL
        SELECT @@transaction_isolation;  -- MySQL 8
      `),
      h('Non-repeatable read بالتجربة', 'Non-repeatable read, live'),
      code('sql', `
        -- Session A (READ COMMITTED, PostgreSQL default)
        BEGIN;
        SELECT price FROM products WHERE id = 4;   -- 850.00

        --        Session B: UPDATE products SET price = 900 WHERE id = 4; (autocommit)

        SELECT price FROM products WHERE id = 4;   -- 900.00  <- changed inside A!
        COMMIT;

        -- Same thing with REPEATABLE READ
        BEGIN ISOLATION LEVEL REPEATABLE READ;
        SELECT price FROM products WHERE id = 4;   -- 900.00
        --        Session B: UPDATE products SET price = 950 WHERE id = 4;
        SELECT price FROM products WHERE id = 4;   -- 900.00  <- stable snapshot
        UPDATE products SET stock = stock - 1 WHERE id = 4;
      `, {
        notes: [
          [7, 'في READ COMMITTED كل statement بياخد snapshot جديد.', 'Under READ COMMITTED each statement takes a fresh snapshot.'],
          [14, 'في REPEATABLE READ الـ snapshot بيتاخد مع أول query ويفضل ثابت.', 'Under REPEATABLE READ the snapshot is taken at the first query and stays fixed.'],
          [15, 'الصف اتعدّل بعد الـ snapshot، فـ PostgreSQL بيرفض بدل ما يكتب فوق تعديل B.', 'The row changed after the snapshot, so PostgreSQL refuses rather than overwrite B.'],
        ],
        output: `ERROR:  could not serialize access due to concurrent update`,
      }),
    ]),
    sec('lost-update-fixes', t('3 طرق لحل الـ lost update', 'Three fixes for lost updates'), [
      h('1. الـ Atomic update', '1. Atomic update'),
      code('sql', `
        UPDATE products SET stock = stock - 1
        WHERE id = 5 AND stock >= 1;
      `, {
        notes: [[1, 'الحساب بيحصل جوه الداتابيز على آخر قيمة، والصف بياخد lock لحد الـ commit. ده أبسط وأحسن حل لو ينفع.', 'The arithmetic happens inside the database on the latest value, with a row lock until commit. The simplest and best fix when possible.']],
      }),
      h('2. الـ Pessimistic locking بـ SELECT … FOR UPDATE', '2. Pessimistic locking: SELECT … FOR UPDATE'),
      code('sql', `
        BEGIN;
        SELECT stock, price FROM products WHERE id = 5 FOR UPDATE;
        -- application checks business rules with the locked values...
        UPDATE products SET stock = stock - 1 WHERE id = 5;
        COMMIT;
      `, {
        notes: [[2, 'أي transaction تانية عايزة تعمل FOR UPDATE أو UPDATE على نفس الصف هتستنى لحد الـ COMMIT.', 'Any other transaction trying FOR UPDATE or UPDATE on the same row waits until COMMIT.']],
      }),
      h('3. الـ Optimistic locking بعمود version', '3. Optimistic locking: version column'),
      code('sql', `
        SELECT id, stock, version FROM products WHERE id = 5;   -- stock 5, version 12

        UPDATE products
           SET stock = 4, version = version + 1
         WHERE id = 5 AND version = 12;
        -- 1 row  -> success
        -- 0 rows -> someone else changed it: reload and retry (or tell the user)
      `, {
        notes: [[5, 'مفيش lock وقت ما المستخدم بيفكر؛ التعارض بيتكشف وقت الكتابة. مثالي للـ forms اللي المستخدم بيقعد عليها دقايق.', 'No lock while the user thinks; the conflict is detected at write time. Ideal for forms users keep open for minutes.']],
      }),
      table(
        ['', 'Atomic UPDATE', 'FOR UPDATE', t('Optimistic (version)', 'Optimistic (version)')],
        [t('الـ locks', 'Locking'), t('لحظي', 'Momentary'), t('طول الـ transaction', 'For the transaction'), t('مفيش', 'None')],
        [t('مناسب لـ', 'Fits'), t('عدادات ومخزون', 'Counters and stock'), t('logic معقد على داتا مقفولة', 'Complex logic on locked data'), t('تعديلات المستخدمين البطيئة، تعارض نادر', 'Slow user edits, rare conflicts')],
        [t('التكلفة لو فيه تنافس عالي', 'Cost under high contention'), t('قليلة', 'Low'), t('انتظار', 'Waiting'), t('retries كتير', 'Many retries')],
      ),
    ]),
    sec('app-code', t('من كود Node.js مع retry', 'From Node.js with retries'), [
      p(
        "مع REPEATABLE READ أو SERIALIZABLE لازم تتوقع error `40001` (serialization_failure) وتعيد الـ transaction كلها من الأول. ده مش bug؛ ده الثمن بتاع الحماية. الكود لازم يبقى idempotent لأنه ممكن يتنفذ أكتر من مرة.",
        "With REPEATABLE READ or SERIALIZABLE you must expect error `40001` (serialization_failure) and rerun the whole transaction. That is not a bug; it is the price of protection. The code must be idempotent because it may run more than once.",
      ),
      code('typescript', `
        import { Pool, PoolClient } from 'pg';
        const pool = new Pool();

        async function withSerializableTx<T>(fn: (c: PoolClient) => Promise<T>, retries = 3): Promise<T> {
          for (let attempt = 1; ; attempt++) {
            const client = await pool.connect();
            try {
              await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');
              const result = await fn(client);
              await client.query('COMMIT');
              return result;
            } catch (err: any) {
              await client.query('ROLLBACK');
              const retryable = err.code === '40001' || err.code === '40P01';
              if (!retryable || attempt >= retries) throw err;
              await new Promise((r) => setTimeout(r, 20 * 2 ** attempt + Math.random() * 20));
            } finally {
              client.release();
            }
          }
        }

        // Write-skew-safe: at least one doctor must stay on call
        await withSerializableTx(async (c) => {
          const { rows } = await c.query('SELECT count(*)::int AS n FROM doctors WHERE on_call');
          if (rows[0].n < 2) throw new Error('You are the last doctor on call');
          await c.query('UPDATE doctors SET on_call = false WHERE id = $1', [doctorId]);
        });
      `, {
        notes: [
          [6, 'كل محاولة لازم تاخد connection وتعمل BEGIN جديد؛ مينفعش تكمل في transaction فشلت.', 'Each attempt takes a connection and a fresh BEGIN; you cannot continue a failed transaction.'],
          [14, '`40001` = serialization failure و `40P01` = deadlock. الاتنين آمنين للإعادة.', '`40001` = serialization failure, `40P01` = deadlock. Both are safe to retry.'],
          [16, 'exponential backoff + jitter عشان الـ transactions المتعارضة متتصادمش تاني في نفس اللحظة.', 'Exponential backoff + jitter so conflicting transactions do not collide again at the same instant.'],
          ['24-26', 'في SERIALIZABLE لو دكتورين عملوا ده مع بعض، واحد هينجح والتاني هياخد 40001، والـ retry هيلاقي n = 1 ويرفض.', 'Under SERIALIZABLE, if two doctors run this together one succeeds and the other gets 40001; the retry sees n = 1 and refuses.'],
        ],
      }),
      mistake(
        "إنك تعمل HTTP call (payment gateway، إيميل) جوه transaction مفتوحة. الـ transaction بتفضل ماسكة locks وconnection ثواني، ولو حصل retry هتبعت الإيميل مرتين. خلي الـ transactions قصيرة وكل الـ side effects بره (أو استخدم outbox pattern).",
        "Making HTTP calls (payment gateway, email) inside an open transaction. It holds locks and a connection for seconds, and a retry sends the email twice. Keep transactions short and side effects outside (or use the outbox pattern).",
      ),
      best(
        "ابدأ بالـ default (READ COMMITTED في PostgreSQL) + atomic updates + FOR UPDATE في الأماكن الحساسة. ارفع لـ SERIALIZABLE في العمليات اللي فيها invariants على أكتر من صف (write skew) ومع retry loop.",
        "Start with the default (READ COMMITTED in PostgreSQL) + atomic updates + FOR UPDATE where sensitive. Escalate to SERIALIZABLE for operations with multi-row invariants (write skew), with a retry loop.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ default isolation level في MySQL InnoDB؟', 'Default isolation level in MySQL InnoDB?'),
      options: [t('READ COMMITTED', 'READ COMMITTED'), t('REPEATABLE READ', 'REPEATABLE READ'), t('SERIALIZABLE', 'SERIALIZABLE'), t('READ UNCOMMITTED', 'READ UNCOMMITTED')],
      answer: 1,
      explanation: t('PostgreSQL الـ default فيه READ COMMITTED.', 'PostgreSQL defaults to READ COMMITTED.'),
      difficulty: 'beginner',
    },
    {
      q: t('دكتورين on-call، كل واحد شال نفسه في نفس اللحظة بعد ما اتأكد إن فيه غيره. ده اسمه إيه؟', 'Two on-call doctors each removed themselves at the same moment after checking the other was on call. What anomaly is this?'),
      options: [t('Dirty read', 'Dirty read'), t('Lost update', 'Lost update'), t('Write skew', 'Write skew'), t('Phantom read', 'Phantom read')],
      answer: 2,
      explanation: t('كل واحد عدّل صف مختلف بناءً على قراية بقت غلط؛ محتاج SERIALIZABLE أو lock صريح.', 'Each modified a different row based on a read that became stale; needs SERIALIZABLE or an explicit lock.'),
      difficulty: 'advanced',
    },
    {
      q: t('`UPDATE products SET stock = stock - 1 WHERE id = 5` بيمنع الـ lost update؟', 'Does `UPDATE products SET stock = stock - 1 WHERE id = 5` prevent lost updates?'),
      options: [t('أيوه، الحساب على آخر قيمة تحت row lock', 'Yes, arithmetic on the latest value under a row lock'), t('لأ، محتاج SERIALIZABLE', 'No, needs SERIALIZABLE'), t('في MySQL بس', 'Only in MySQL'), t('لأ', 'No')],
      answer: 0,
      explanation: t('الـ read-modify-write بيحصل جوه الداتابيز بشكل atomic.', 'The read-modify-write happens atomically inside the database.'),
      difficulty: 'intermediate',
    },
    {
      q: t('error `40001` معناه إيه وتعمل إيه؟', 'What does error `40001` mean and what do you do?'),
      options: [t('syntax error، صلّح الـ query', 'Syntax error — fix the query'), t('serialization failure، أعد الـ transaction كلها', 'Serialization failure — retry the whole transaction'), t('مفيش connection', 'No connection'), t('تجاهله', 'Ignore it')],
      answer: 1,
      explanation: t('ده متوقع في المستويات العالية والحل retry.', 'Expected at higher levels; the remedy is retrying.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('حجز آخر كرسي', 'Booking the last seat'),
      difficulty: 'advanced',
      requirements: [
        t('جدول `seats(id, event_id, booked_by NULL)`. اكتب SQL يحجز أي كرسي فاضي لـ event معين لمستخدم، بحيث 1000 مستخدم في نفس اللحظة ميحجزوش نفس الكرسي.', 'Table `seats(id, event_id, booked_by NULL)`. Write SQL that books any free seat of an event for a user so that 1,000 simultaneous users never get the same seat.'),
        t('ومن غير ما الـ 1000 يستنوا بعض على نفس الصف.', 'And without the 1,000 queueing on the same row.'),
      ],
      hints: [t('`FOR UPDATE SKIP LOCKED` (الدرس الجاي).', '`FOR UPDATE SKIP LOCKED` (next lesson).')],
      solution: {
        lang: 'sql',
        code: `WITH s AS (
  SELECT id FROM seats
  WHERE event_id = $1 AND booked_by IS NULL
  ORDER BY id
  LIMIT 1
  FOR UPDATE SKIP LOCKED
)
UPDATE seats SET booked_by = $2
FROM s WHERE seats.id = s.id
RETURNING seats.id;`,
      },
      explanation: t(
        'كل transaction بتقفل كرسي فاضي، والـ `SKIP LOCKED` بيخلي الباقيين يتخطوا الكراسي المقفولة بدل ما يستنوا، فكل واحد بياخد كرسي مختلف بالتوازي. لو مرجعش صف يبقى الكراسي خلصت.',
        'Each transaction locks one free seat, and `SKIP LOCKED` makes the others skip locked seats instead of waiting, so everyone gets a different seat in parallel. No returned row means the event is sold out.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ isolation levels الأربعة والـ anomalies.', 'Explain the four isolation levels and their anomalies.'),
      a: t(
        'READ UNCOMMITTED بيسمح بـ dirty reads. READ COMMITTED بيمنعها بس بيسمح بـ non-repeatable reads لأن كل statement بياخد snapshot جديد. REPEATABLE READ بيثبت الـ snapshot للـ transaction كلها (في PostgreSQL بيمنع الـ phantoms كمان) بس بيسمح بـ write skew. SERIALIZABLE بيضمن إن النتيجة زي ما لو الـ transactions اتنفذت ورا بعض، مع احتمال errors لازم تعملها retry. وأذكر الـ defaults: PG = RC، MySQL = RR.',
        'READ UNCOMMITTED allows dirty reads. READ COMMITTED prevents them but allows non-repeatable reads since each statement takes a fresh snapshot. REPEATABLE READ fixes one snapshot for the whole transaction (in PostgreSQL also preventing phantoms) but allows write skew. SERIALIZABLE guarantees an outcome equivalent to some serial order, at the cost of errors you must retry. Defaults: PG = RC, MySQL = RR.',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('يعني إيه MVCC؟', 'What is MVCC?'), t('ليه ما نستخدمش SERIALIZABLE على طول؟', 'Why not always use SERIALIZABLE?')],
    },
    {
      q: t('رصيد المحفظة بيطلع سالب أحياناً رغم إن الكود بيتأكد إن الرصيد كافي. ليه وإزاي تصلحه؟', 'A wallet balance occasionally goes negative although the code checks sufficiency. Why, and how to fix it?'),
      a: t(
        'race condition: requestين بيقروا نفس الرصيد في نفس اللحظة والاتنين بيعدّوا الـ check. الحل: `UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1` والتأكد إن rowCount = 1، أو `SELECT … FOR UPDATE` قبل الـ check، وكمان `CHECK (balance >= 0)` كشبكة أمان أخيرة، و idempotency key عشان الـ retries.',
        'A race: two requests read the same balance simultaneously and both pass the check. Fix: `UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1` and verify rowCount = 1, or `SELECT … FOR UPDATE` before checking, plus `CHECK (balance >= 0)` as a final safety net and an idempotency key for retries.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['db-basics-transactions-acid', 'sql-locks-deadlocks', 'db-design-transactions-concurrency', 'mongodb-transactions-atomicity'],
  realWorld: [
    t('المحافظ الإلكترونية (فودافون كاش، InstaPay) لازم تمنع الـ lost update في الرصيد.', 'E-wallets must prevent lost updates on balances.'),
    t('حجز التذاكر والطيران بيستخدم locks أو SERIALIZABLE عشان ميتباعش نفس الكرسي مرتين.', 'Ticketing and airline booking use locks or SERIALIZABLE so a seat is never sold twice.'),
  ],
};

/* ------------------------------------------------------------------ */
/* Lesson 10: Locks and deadlocks                                      */
/* ------------------------------------------------------------------ */
const locks: Lesson = {
  id: 'sql-locks-deadlocks',
  title: t('الـ Locks والـ Deadlocks', 'Locks and Deadlocks'),
  summary: t(
    'Row locks و table locks، FOR UPDATE و FOR SHARE و NOWAIT و SKIP LOCKED، ليه الـ deadlocks بتحصل وإزاي تمنعها وتشخصها، و advisory locks.',
    'Row and table locks, FOR UPDATE, FOR SHARE, NOWAIT and SKIP LOCKED, why deadlocks happen and how to prevent and diagnose them, and advisory locks.',
  ),
  difficulty: 'advanced',
  minutes: 20,
  prerequisites: ['sql-transactions-isolation'],
  objectives: [
    t('تستخدم أنواع الـ row locks المختلفة في مكانها', 'Apply the different row lock modes appropriately'),
    t('تبني job queue بـ SKIP LOCKED', 'Build a job queue with SKIP LOCKED'),
    t('تشرح إزاي الـ deadlock بيحصل وتمنعه بترتيب ثابت', 'Explain how deadlocks occur and prevent them with consistent ordering'),
    t('تشخص الـ lock waits في PostgreSQL و MySQL', 'Diagnose lock waits in PostgreSQL and MySQL'),
  ],
  sections: [
    sec('what-locks', t('ليه فيه Locks أصلاً؟', 'Why locks exist'), [
      p(
        "الـ MVCC بيخلي القراية العادية متستناش الكتابة والعكس. بس **اتنين بيكتبوا على نفس الصف** لازم واحد يستنى التاني، وده دور الـ lock. زي شباك واحد في البنك: الطابور بيتعمل عشان محدش ياخد نفس الفلوس مرتين.",
        "MVCC lets plain reads and writes avoid waiting on each other. But **two writers on the same row** must take turns, and that is what a lock does. Like a single bank teller window: the queue exists so nobody withdraws the same money twice.",
      ),
      table(
        [t('الأمر', 'Statement'), t('الـ lock', 'Lock'), t('بيمنع', 'Blocks')],
        ['SELECT', t('مفيش (MVCC)', 'None (MVCC)'), t('ولا حاجة', 'Nothing')],
        ['UPDATE / DELETE', t('row exclusive على الصفوف', 'Row exclusive on affected rows'), t('كتابة تانية على نفس الصف', 'Other writers of the same row')],
        ['SELECT … FOR UPDATE', t('row exclusive', 'Row exclusive'), t('الكتابة و FOR UPDATE/SHARE التانيين', 'Writers and other FOR UPDATE/SHARE')],
        ['SELECT … FOR SHARE', t('row shared', 'Row shared'), t('الكتابة بس؛ FOR SHARE تانية مسموحة', 'Writers only; other FOR SHARE allowed')],
        ['ALTER TABLE', t('ACCESS EXCLUSIVE على الجدول (PG)', 'ACCESS EXCLUSIVE on the table (PG)'), t('كل حاجة حتى الـ SELECT', 'Everything, even SELECT')],
      ),
      info(
        "الـ UPDATE على FK بياخد lock خفيف على صف الأب (`FOR KEY SHARE` في PostgreSQL) عشان محدش يمسح الأب في النص. ده سبب شائع لـ lock waits غير متوقعة على جدول `customers` وإنت شغال على `orders`.",
        "Inserting or updating a FK takes a light lock on the parent row (`FOR KEY SHARE` in PostgreSQL) so nobody deletes the parent meanwhile. A common source of surprising lock waits on `customers` while you work on `orders`.",
      ),
    ]),
    sec('lock-modifiers', t('NOWAIT و SKIP LOCKED', 'NOWAIT and SKIP LOCKED'), [
      code('sql', `
        -- Fail immediately instead of waiting
        SELECT * FROM products WHERE id = 5 FOR UPDATE NOWAIT;
        -- ERROR: could not obtain lock on row in relation "products"

        -- Wait at most 2 seconds for any lock in this transaction (PostgreSQL)
        SET LOCAL lock_timeout = '2s';
        -- MySQL: SET innodb_lock_wait_timeout = 2;
      `),
      h('Job queue بـ SKIP LOCKED', 'A job queue with SKIP LOCKED'),
      p(
        "عندك جدول `jobs` و 10 workers. كل worker عايز ياخد job مختلفة من غير ما يستنى التانيين. `SKIP LOCKED` بيقول \"لو الصف مقفول اتخطاه وهات اللي بعده\". ده بيخلي PostgreSQL يشتغل كـ queue محترم (مكتبات زي Graphile Worker و pg-boss مبنية عليه).",
        "You have a `jobs` table and 10 workers. Each worker wants a different job without waiting on the others. `SKIP LOCKED` says \"if a row is locked, skip it and take the next\". It turns PostgreSQL into a decent queue (libraries like Graphile Worker and pg-boss are built on it).",
      ),
      code('sql', `
        BEGIN;
        SELECT id, payload FROM jobs
        WHERE status = 'queued' AND run_at <= now()
        ORDER BY run_at
        LIMIT 1
        FOR UPDATE SKIP LOCKED;

        -- ... process the job in the worker ...
        UPDATE jobs SET status = 'done', finished_at = now() WHERE id = $1;
        COMMIT;
      `, {
        notes: [
          [6, 'كل worker بياخد أول job مش مقفولة. مفيش اتنين بياخدوا نفس الـ job.', 'Each worker grabs the first unlocked job. No two workers take the same one.'],
          [10, 'لو الـ worker مات، الـ connection بتقفل، الـ transaction بتعمل rollback والـ lock بيتفك أوتوماتيك، فالـ job ترجع متاحة.', 'If the worker dies, its connection closes, the transaction rolls back and the lock is released, so the job becomes available again.'],
        ],
      }),
      version(
        "`SKIP LOCKED` و `NOWAIT` موجودين في PostgreSQL 9.5+ و MySQL 8.0+.",
        "`SKIP LOCKED` and `NOWAIT` exist in PostgreSQL 9.5+ and MySQL 8.0+.",
      ),
    ]),
    sec('deadlocks', t('الـ Deadlock', 'Deadlocks'), [
      p(
        "الـ deadlock بيحصل لما T1 ماسكة A ومستنية B، و T2 ماسكة B ومستنية A. محدش هيتحرك أبداً. الداتابيز بتكتشف الدايرة دي (PostgreSQL بعد `deadlock_timeout` = 1s by default، و InnoDB فوراً تقريباً) وبتقتل واحدة منهم عشان التانية تكمل.",
        "A deadlock happens when T1 holds A and waits for B while T2 holds B and waits for A. Neither can proceed. The database detects the cycle (PostgreSQL after `deadlock_timeout`, 1s by default; InnoDB almost immediately) and kills one so the other can continue.",
      ),
      diagram(`
        sequenceDiagram
          participant T1 as T1: transfer Ahmed to Mona
          participant DB as accounts
          participant T2 as T2: transfer Mona to Ahmed
          T1->>DB: UPDATE accounts WHERE id=1 (lock row 1)
          T2->>DB: UPDATE accounts WHERE id=2 (lock row 2)
          T1->>DB: UPDATE accounts WHERE id=2 (waits for T2)
          T2->>DB: UPDATE accounts WHERE id=1 (waits for T1)
          Note over DB: cycle detected, T2 aborted
          DB-->>T2: ERROR 40P01 deadlock detected
          DB-->>T1: proceeds and commits
      `),
      code('text', `
        ERROR:  deadlock detected
        DETAIL:  Process 4121 waits for ShareLock on transaction 9012; blocked by process 4133.
                 Process 4133 waits for ShareLock on transaction 9011; blocked by process 4121.
        HINT:  See server log for query details.

        -- MySQL
        ERROR 1213 (40001): Deadlock found when trying to get lock; try restarting transaction
      `),
      h('إزاي تمنعه', 'How to prevent it'),
      ul(
        ["**ترتيب ثابت للـ locks**: دايماً اقفل الصفوف بترتيب الـ id (الأصغر الأول). في التحويل البنكي اقفل `LEAST(from, to)` الأول.", "**Consistent lock order**: always lock rows in id order (smallest first). For a bank transfer lock `LEAST(from, to)` first."],
        ["**Transactions قصيرة**: كل ما الـ transaction أطول، كل ما فرصة التصادم أكبر.", "**Short transactions**: the longer a transaction, the higher the collision chance."],
        ["**Indexes على أعمدة الـ WHERE في الـ UPDATE**: في InnoDB الـ UPDATE من غير index بيقفل كل الصفوف اللي بيعدي عليها (و gaps)، فبيزود الـ deadlocks جداً.", "**Index the WHERE columns of UPDATEs**: in InnoDB an unindexed UPDATE locks every row it scans (and gaps), multiplying deadlocks."],
        ["**Retry**: الـ deadlock مش كارثة؛ اعتبره error متوقع وأعد الـ transaction (زي الـ 40001).", "**Retry**: a deadlock is not a disaster; treat it as an expected error and rerun the transaction (like 40001)."],
      ),
      code('sql', `
        -- Deadlock-free transfer: lock both rows in a deterministic order
        BEGIN;
        SELECT id FROM accounts WHERE id IN (1, 2) ORDER BY id FOR UPDATE;
        UPDATE accounts SET balance = balance - 300 WHERE id = 1 AND balance >= 300;
        UPDATE accounts SET balance = balance + 300 WHERE id = 2;
        COMMIT;
      `, {
        notes: [[3, 'الاتنين T1 و T2 هيقفلوا صف 1 الأول، فالتانية هتستنى بدل ما تعمل دايرة.', 'Both T1 and T2 lock row 1 first, so the second simply waits instead of forming a cycle.']],
      }),
    ]),
    sec('diagnose', t('التشخيص ومين قافل مين', 'Diagnosis: who blocks whom'), [
      code('sql', `
        -- PostgreSQL: blocked sessions and their blockers
        SELECT blocked.pid            AS blocked_pid,
               blocked.query          AS blocked_query,
               blocking.pid           AS blocking_pid,
               blocking.query         AS blocking_query,
               now() - blocking.xact_start AS blocking_tx_age
        FROM pg_stat_activity blocked
        JOIN LATERAL unnest(pg_blocking_pids(blocked.pid)) AS b(pid) ON true
        JOIN pg_stat_activity blocking ON blocking.pid = b.pid;

        -- Kill the blocker if it is a stuck session
        SELECT pg_terminate_backend(12345);

        -- MySQL
        SHOW ENGINE INNODB STATUS;   -- section "LATEST DETECTED DEADLOCK"
        SELECT * FROM performance_schema.data_lock_waits;
      `, {
        notes: [
          [8, '`pg_blocking_pids` بترجّع الـ PIDs اللي قافلة الـ session دي.', '`pg_blocking_pids` returns the PIDs blocking that session.'],
          [6, 'session ماسكة transaction من 20 دقيقة = غالباً `idle in transaction` من كود نسي يعمل commit.', 'A session holding a transaction for 20 minutes is usually `idle in transaction` from code that forgot to commit.'],
        ],
      }),
      warn(
        "**طابور الـ DDL**: `ALTER TABLE` محتاج ACCESS EXCLUSIVE. لو فيه SELECT طويل شغال، الـ ALTER بيستنى، و**كل** الـ queries الجديدة على الجدول بتقف ورا الـ ALTER. الموقع بيقع بسبب ALTER كان المفروض ياخد ملي ثانية. دايماً `SET lock_timeout = '3s'` قبل أي DDL على production وأعد المحاولة.",
        "**The DDL queue**: `ALTER TABLE` needs ACCESS EXCLUSIVE. If a long SELECT is running the ALTER waits, and **every** new query on the table queues behind it. The site goes down over an ALTER that should take milliseconds. Always `SET lock_timeout = '3s'` before DDL in production and retry.",
      ),
      h('Advisory locks', 'Advisory locks'),
      p(
        "أحياناً عايز تقفل **فكرة** مش صف: \"cron job الفواتير الشهرية يشتغل مرة واحدة بس حتى لو عندي 5 servers\". الـ advisory lock هو mutex بتديله رقم والداتابيز بتمسكه لك.",
        "Sometimes you need to lock an **idea**, not a row: \"the monthly invoicing cron must run once even across 5 servers\". An advisory lock is a numbered mutex the database holds for you.",
      ),
      code('sql', `
        SELECT pg_try_advisory_lock(42001);   -- true on one server, false on the others
        -- ... run the job ...
        SELECT pg_advisory_unlock(42001);

        -- MySQL equivalent
        SELECT GET_LOCK('monthly_invoices', 0);
        SELECT RELEASE_LOCK('monthly_invoices');
      `),
      tip(
        "اعمل alert على `idle in transaction` أطول من دقيقة، واضبط `idle_in_transaction_session_timeout` في PostgreSQL عشان الداتابيز تقفل الـ sessions دي لوحدها.",
        "Alert on `idle in transaction` sessions older than a minute, and set PostgreSQL's `idle_in_transaction_session_timeout` so the database closes them itself.",
      ),
      mistake(
        "إنك تعمل `LOCK TABLE` كامل عشان تحل race condition على صف واحد. ده بيوقف كل الكتابات على الجدول. استخدم row lock أو atomic update.",
        "Using a full `LOCK TABLE` to fix a race on a single row. It stops all writes to the table. Use a row lock or an atomic update.",
      ),
      best(
        "اعرف الـ locks اللي الـ ORM بتاعك بياخدها: Laravel `lockForUpdate()`، Prisma `$queryRaw` مع FOR UPDATE، TypeORM `setLock('pessimistic_write')`. كلهم في الآخر SQL من اللي فوق.",
        "Know which locks your ORM takes: Laravel `lockForUpdate()`, Prisma `$queryRaw` with FOR UPDATE, TypeORM `setLock('pessimistic_write')`. All boil down to the SQL above.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه أحسن طريقة لمنع deadlock في تحويل فلوس بين حسابين؟', 'Best way to prevent deadlocks in transfers between two accounts?'),
      options: [t('SERIALIZABLE', 'SERIALIZABLE'), t('تقفل الحسابين بترتيب الـ id دايماً', 'Always lock both accounts in id order'), t('LOCK TABLE', 'LOCK TABLE'), t('تشيل الـ transaction', 'Drop the transaction')],
      answer: 1,
      explanation: t('الترتيب الثابت بيمنع تكوين دايرة انتظار.', 'Consistent ordering prevents wait cycles.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`FOR UPDATE SKIP LOCKED` مفيد في إيه؟', 'What is `FOR UPDATE SKIP LOCKED` good for?'),
      options: [t('Reports', 'Reports'), t('Job queues و توزيع الشغل على workers', 'Job queues and distributing work to workers'), t('Migrations', 'Migrations'), t('Backups', 'Backups')],
      answer: 1,
      explanation: t('كل worker بياخد صف مختلف من غير انتظار.', 'Each worker takes a different row without waiting.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه ALTER TABLE صغير ممكن يوقع الموقع؟', 'Why can a tiny ALTER TABLE take the site down?'),
      options: [t('بيمسح الداتا', 'It deletes data'), t('بيستنى ACCESS EXCLUSIVE وكل الـ queries الجديدة بتقف وراه', 'It waits for ACCESS EXCLUSIVE and all new queries queue behind it'), t('بيعمل restart', 'It restarts the server'), t('مش ممكن', 'It cannot')],
      answer: 1,
      explanation: t('استخدم lock_timeout.', 'Use lock_timeout.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('تحويل آمن في Node.js', 'A safe transfer in Node.js'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب function `transfer(from, to, amount)` بـ `pg` تقفل الحسابين بترتيب ثابت، ترفض لو الرصيد مش كفاية، وتعمل retry على 40P01.', 'Write `transfer(from, to, amount)` with `pg` that locks both accounts in a fixed order, rejects insufficient funds and retries on 40P01.'),
      ],
      solution: {
        lang: 'typescript',
        code: `async function transfer(from: number, to: number, amount: number) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query('SELECT id FROM accounts WHERE id = ANY($1) ORDER BY id FOR UPDATE', [[from, to]]);
      const debit = await c.query(
        'UPDATE accounts SET balance = balance - $1 WHERE id = $2 AND balance >= $1',
        [amount, from],
      );
      if (debit.rowCount !== 1) throw new Error('INSUFFICIENT_FUNDS');
      await c.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [amount, to]);
      await c.query('COMMIT');
      return;
    } catch (e: any) {
      await c.query('ROLLBACK');
      if (e.code !== '40P01' || attempt === 3) throw e;
    } finally {
      c.release();
    }
  }
}`,
      },
      explanation: t(
        'الـ `ORDER BY id FOR UPDATE` بيقفل الصفين بنفس الترتيب في كل الـ transactions فمفيش دايرة. الـ debit atomic بشرط الرصيد. الـ retry بس على الـ deadlock، والـ INSUFFICIENT_FUNDS بيطلع للـ caller على طول.',
        '`ORDER BY id FOR UPDATE` locks both rows in the same order in every transaction, so no cycle forms. The debit is atomic with its balance condition. Only deadlocks are retried; INSUFFICIENT_FUNDS propagates immediately.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه هو الـ deadlock وإزاي تتعامل معاه في production؟', 'What is a deadlock and how do you handle it in production?'),
      a: t(
        'دايرة انتظار: كل transaction ماسكة lock التانية محتاجاه. الداتابيز بتكتشفها وبتلغي واحدة. بمنعه بترتيب ثابت للـ locks، transactions قصيرة، indexes مناسبة على أعمدة الـ UPDATE. وبتعامل مع اللي بيحصل بـ retry مع backoff، وبراقب `LATEST DETECTED DEADLOCK` أو logs الـ PostgreSQL عشان ألاقي الـ pattern.',
        'A wait cycle: each transaction holds a lock the other needs. The database detects it and aborts one. Prevent it with consistent lock ordering, short transactions and proper indexes on UPDATE predicates. Handle the remaining ones by retrying with backoff, and monitor `LATEST DETECTED DEADLOCK` or PostgreSQL logs to find the pattern.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Optimistic ولا pessimistic locking؟', 'Optimistic or pessimistic locking?'),
      a: t(
        'Pessimistic (FOR UPDATE) لما التنافس عالي والعملية قصيرة، زي خصم مخزون منتج عليه عرض. Optimistic (version column) لما التعارض نادر والمستخدم ممكن يفضل فاتح الـ form دقايق، زي تعديل بروفايل أو مقال؛ مش هينفع تمسك lock طول ما هو بيكتب.',
        'Pessimistic (FOR UPDATE) when contention is high and the operation is short, such as decrementing stock of a product on sale. Optimistic (version column) when conflicts are rare and a user may keep a form open for minutes, such as editing a profile or article; you cannot hold a lock while they type.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['sql-transactions-isolation', 'db-design-transactions-concurrency', 'caching-messaging'],
  realWorld: [
    t('مكتبات الـ background jobs زي pg-boss و Solid Queue (Rails) مبنية على SKIP LOCKED.', 'Background job libraries like pg-boss and Solid Queue (Rails) are built on SKIP LOCKED.'),
    t('Migrations الـ production في شركات زي GitLab بتستخدم lock_timeout مع retries.', 'Production migrations at companies like GitLab use lock_timeout with retries.'),
  ],
};

const lessons: Lesson[] = [isolation, locks];
export default lessons;
