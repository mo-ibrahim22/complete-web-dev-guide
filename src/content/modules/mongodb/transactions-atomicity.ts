import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * mongodb module: single-document atomicity, atomic update operators,
 * findOneAndUpdate, and multi-document transactions.
 */
const lesson: Lesson = {
  id: 'mongodb-transactions-atomicity',
  title: t('الـ Atomic operations والـ Transactions', 'Atomic Operations and Transactions'),
  summary: t(
    'إزاي MongoDB بيضمن الـ atomicity على مستوى الـ document، استخدام الـ update operators و findOneAndUpdate عشان تتجنب الـ race conditions، والـ multi-document transactions: إمتى تحتاجها، إزاي تكتبها صح بالـ driver، وتمنها.',
    'How MongoDB guarantees atomicity at the document level, using update operators and findOneAndUpdate to avoid race conditions, and multi-document transactions: when you need them, how to write them correctly with the driver, and what they cost.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['mongodb-crud', 'mongodb-data-modeling'],
  objectives: [
    t('تفهم إن الكتابة على document واحد atomic', 'Understand that a write to a single document is atomic'),
    t('تستخدم $inc و $push و الشروط في الـ filter بدل read-modify-write', 'Use $inc, $push and filter conditions instead of read-modify-write'),
    t('تستخدم findOneAndUpdate للـ claim والـ counters', 'Use findOneAndUpdate for claiming and counters'),
    t('تكتب transaction بـ withTransaction وتفهم الـ retries', 'Write a transaction with withTransaction and understand retries'),
    t('تعرف إمتى التصميم الأحسن يغنيك عن الـ transaction', 'Know when better modeling removes the need for a transaction'),
  ],
  sections: [
    sec('single-doc', t('الـ atomicity على مستوى الـ document', 'Document-level atomicity'), [
      p(
        "أي عملية كتابة على **document واحد** في MongoDB atomic بالكامل، حتى لو بتعدل 10 fields و nested arrays في نفس الوقت. يا كل التعديلات تتطبق، يا ولا واحد. ومحدش هيقرا الـ document وهو \"نص متعدل\". ده سبب إن الـ embedding (order وبنوده في document واحد) بيغنيك عن transactions في حالات كتير.",
        "Any write to a **single document** in MongoDB is fully atomic, even if it modifies 10 fields and nested arrays at once. Either all changes apply or none do, and nobody reads a \"half-updated\" document. This is why embedding (an order and its items in one document) removes the need for transactions in many cases.",
      ),
      h('الغلطة: read-modify-write', 'The mistake: read-modify-write'),
      code('javascript', `
        // RACE CONDITION: two requests read stock = 1 and both write 0
        const product = await db.collection('products').findOne({ _id: id });
        if (product.stock < 1) throw new Error('Out of stock');
        await db.collection('products').updateOne({ _id: id }, { $set: { stock: product.stock - 1 } });
      `, {
        notes: [
          [2, 'بين الـ findOne والـ updateOne ممكن request تاني يقرا نفس القيمة.', 'Between findOne and updateOne another request may read the same value.'],
          [4, '`$set` بقيمة محسوبة في الـ app بيكتب فوق تعديل حد تاني (lost update).', '`$set` with an app-computed value overwrites someone else\'s change (lost update).'],
        ],
      }),
      h('الصح: الشرط والتعديل في عملية واحدة', 'Correct: condition and change in one operation'),
      code('javascript', `
        const res = await db.collection('products').updateOne(
          { _id: id, stock: { $gte: qty } },     // condition
          { $inc: { stock: -qty, sold: qty } },   // atomic change
        );
        if (res.modifiedCount === 0) throw new Error('Out of stock');
      `, {
        notes: [
          [2, 'الشرط جزء من الـ filter: لو المخزون مش كفاية مفيش document هيتطابق.', 'The condition is part of the filter: if stock is insufficient, no document matches.'],
          [3, '`$inc` بيتنفذ على السيرفر على القيمة الحالية، مش على قيمة قديمة في الـ app.', '`$inc` runs on the server against the current value, not a stale app value.'],
        ],
      }),
      table(
        [t('الـ Operator', 'Operator'), t('الاستخدام الـ atomic', 'Atomic use')],
        ['`$inc`', t('counters، مخزون، رصيد، likes', 'Counters, stock, balances, likes')],
        ['`$push` + `$slice`', t('إضافة لـ array مع حد أقصى', 'Append to an array with a cap')],
        ['`$addToSet`', t('إضافة من غير تكرار (tags، followers قليلين)', 'Add without duplicates (tags, a few followers)')],
        ['`$pull`', t('مسح عنصر من array بشرط', 'Remove array elements by condition')],
        ['`$min` / `$max`', t('حفظ أقل/أعلى قيمة (أعلى score)', 'Keep the lowest/highest value (best score)')],
        ['`$setOnInsert`', t('قيم بتتحط بس لو الـ upsert عمل insert', 'Values set only when an upsert inserts')],
        [t('`arrayFilters` + `$[elem]`', '`arrayFilters` + `$[elem]`'), t('تعديل عناصر معينة جوه array', 'Update specific elements inside an array')],
      ),
    ]),
    sec('find-and-modify', t('findOneAndUpdate: عدّل ورجّع', 'findOneAndUpdate: modify and return'), [
      p(
        "أحياناً محتاج تعدل الـ document **وترجع** النسخة الجديدة في نفس العملية الـ atomic: رقم فاتورة متسلسل، أو worker بياخد job من queue من غير ما اتنين ياخدوا نفس الـ job.",
        "Sometimes you must modify a document **and return** it in the same atomic operation: a sequential invoice number, or a worker claiming a job from a queue without two workers taking the same one.",
      ),
      code('javascript', `
        // sequential counter (e.g. invoice numbers)
        const counter = await db.collection('counters').findOneAndUpdate(
          { _id: 'invoice' },
          { $inc: { seq: 1 } },
          { upsert: true, returnDocument: 'after' },
        );
        const invoiceNo = \`INV-\${counter.seq}\`;

        // job queue: claim one pending job atomically
        const job = await db.collection('jobs').findOneAndUpdate(
          { status: 'pending', runAt: { $lte: new Date() } },
          { $set: { status: 'running', workerId, startedAt: new Date() } },
          { sort: { runAt: 1 }, returnDocument: 'after' },
        );
      `, {
        notes: [
          [5, '`returnDocument: \'after\'` يرجع القيمة بعد الزيادة. الـ default هو `before`.', '`returnDocument: \'after\'` returns the value after the increment. The default is `before`.'],
          [11, 'اتنين workers مستحيل ياخدوا نفس الـ job: أول واحد بيغير الـ status والتاني مش هيلاقيه pending.', 'Two workers can never claim the same job: the first changes the status and the second no longer finds it pending.'],
        ],
      }),
      version(
        "من driver v6، `findOneAndUpdate` بيرجع الـ document مباشرة (أو `null`). في النسخ الأقدم كان بيرجع `{ value, ok }` وكان الـ option اسمه `returnOriginal`.",
        "Since driver v6, `findOneAndUpdate` returns the document directly (or `null`). Older versions returned `{ value, ok }` and used the `returnOriginal` option.",
      ),
    ]),
    sec('transactions', t('الـ Multi-document transactions', 'Multi-document transactions'), [
      p(
        "لما العملية لازم تغير **أكتر من document** (أو أكتر من collection) مع بعض، زي تحويل فلوس بين محفظتين أو إنشاء order وخصم المخزون من كذا منتج، محتاج transaction. MongoDB بيدعم ACID transactions من 4.0 على replica sets ومن 4.2 على sharded clusters.",
        "When an operation must change **several documents** (or collections) together, such as transferring money between two wallets or creating an order while decrementing stock for several products, you need a transaction. MongoDB supports ACID transactions since 4.0 on replica sets and since 4.2 on sharded clusters.",
      ),
      code('javascript', `
        const session = client.startSession();
        try {
          await session.withTransaction(async () => {
            const orders = db.collection('orders');
            const products = db.collection('products');

            for (const item of cart.items) {
              const r = await products.updateOne(
                { _id: item.productId, stock: { $gte: item.qty } },
                { $inc: { stock: -item.qty } },
                { session },
              );
              if (r.modifiedCount === 0) throw new Error(\`Out of stock: \${item.productId}\`);
            }

            await orders.insertOne({ userId, items: cart.items, total, status: 'pending' }, { session });
          }, {
            readConcern: { level: 'snapshot' },
            writeConcern: { w: 'majority' },
          });
        } finally {
          await session.endSession();
        }
      `, {
        notes: [
          [3, '`withTransaction` بيعمل commit لو الـ callback خلص، و abort لو رمى error، و retry أوتوماتيك للأخطاء المؤقتة.', '`withTransaction` commits when the callback finishes, aborts if it throws, and retries transient errors automatically.'],
          [11, 'لازم تبعت `{ session }` لكل عملية. لو نسيت، العملية بتتنفذ برة الـ transaction ومش هتترجع مع الـ abort.', 'Pass `{ session }` to every operation. If you forget, that operation runs outside the transaction and is not rolled back on abort.'],
          [13, 'الـ throw بيعمل abort: أي خصم مخزون حصل قبل كده بيترجع.', 'Throwing aborts: any stock already decremented is rolled back.'],
          [18, '`snapshot` + `majority`: الـ transaction بتشوف snapshot متسق والـ commit متأكد على أغلب الـ nodes.', '`snapshot` + `majority`: the transaction sees a consistent snapshot and the commit is acknowledged by a majority.'],
        ],
      }),
      diagram(`
        sequenceDiagram
          participant App
          participant P as Primary
          App->>P: startSession + startTransaction
          App->>P: updateOne products (session)
          App->>P: insertOne orders (session)
          alt all ok
            App->>P: commitTransaction
            P-->>App: committed (w: majority)
          else error or conflict
            App->>P: abortTransaction
            Note over App,P: TransientTransactionError -> retry whole callback
          end
      `),
      h('الأخطاء والـ retries', 'Errors and retries'),
      ul(
        ["**`TransientTransactionError`:** write conflict مع transaction تانية أو failover. الحل: إعادة الـ transaction كلها. `withTransaction` بيعملها لوحده.", "**`TransientTransactionError`:** a write conflict with another transaction or a failover. The fix: rerun the whole transaction. `withTransaction` does it for you."],
        ["**`UnknownTransactionCommitResult`:** مش عارفين الـ commit نجح ولا لأ (الشبكة قطعت). الـ commit نفسه بيتعاد.", "**`UnknownTransactionCommitResult`:** we do not know whether the commit succeeded (network failure). The commit itself is retried."],
        ["عشان الـ callback ممكن يتنفذ أكتر من مرة، **متعملش side effects جواه** (إيميل، HTTP call لـ payment). اعملها بعد الـ commit أو بـ outbox.", "Because the callback may run more than once, **do not perform side effects inside it** (emails, HTTP calls to payments). Do them after commit or via an outbox."],
      ),
    ]),
    sec('limits', t('تمن الـ transactions وحدودها', 'Costs and limits of transactions'), [
      table(
        [t('النقطة', 'Point'), t('التفاصيل', 'Details')],
        [t('محتاجة replica set', 'Requires a replica set'), t('standalone مينفعش. في الـ local شغّل single-node replica set', 'Not on standalone. Locally, run a single-node replica set')],
        [t('حد زمني', 'Time limit'), t('60 ثانية افتراضياً (`transactionLifetimeLimitSeconds`)', '60 seconds by default (`transactionLifetimeLimitSeconds`)')],
        [t('الأداء', 'Performance'), t('أبطأ من الكتابات العادية، وبتمسك resources (WiredTiger cache)', 'Slower than plain writes and they hold resources (WiredTiger cache)')],
        [t('Write conflicts', 'Write conflicts'), t('transaction تانية عدلت نفس الـ document = abort و retry', 'Another transaction modified the same document = abort and retry')],
        [t('DDL', 'DDL'), t('إنشاء collections و indexes جوه transaction محدود', 'Creating collections and indexes inside transactions is limited')],
      ),
      code('bash', `
        # local single-node replica set for development (Docker)
        docker run -d --name mongo -p 27017:27017 mongo:8 --replSet rs0
        docker exec mongo mongosh --eval "rs.initiate()"
        # connection string
        # mongodb://localhost:27017/shop?replicaSet=rs0&directConnection=true
      `),
      best(
        "اسأل الأول: هل ينفع أعيد التصميم بحيث التغيير يبقى في document واحد؟ (embedding، أو document واحد بيمثل الحالة). الـ transaction للحالات اللي فعلاً لازم تلمس كذا document، زي الفلوس والمخزون عبر منتجات.",
        "Ask first: can I redesign so the change touches a single document (embedding, or one document representing the state)? Reserve transactions for cases that truly span documents, such as money and stock across products.",
      ),
      mistake(
        "تفتح transaction وجواها تستنى رد من payment gateway 8 ثواني. الـ transaction ماسكة locks وresources، وتحت الضغط هتعمل conflicts وtimeouts. خلي الـ transaction قصيرة وكل الـ I/O الخارجي براها.",
        "Opening a transaction and waiting 8 seconds inside it for a payment gateway. The transaction holds locks and resources, and under load it causes conflicts and timeouts. Keep transactions short and all external I/O outside.",
      ),
      info(
        "نفس المفاهيم (ACID، isolation، idempotency) متشرحة بالتفصيل للـ SQL في [[db-design|موديول Database Design]].",
        "The same concepts (ACID, isolation, idempotency) are explained in depth for SQL in the [[db-design|Database Design module]].",
      ),
      tip(
        "الـ retryable writes (مفعلة افتراضياً في الـ drivers الحديثة بـ `retryWrites=true`) بتعيد الكتابة الواحدة مرة لو حصل failover، من غير ما تتكرر. ده غير الـ transactions.",
        "Retryable writes (enabled by default in modern drivers via `retryWrites=true`) retry a single write once after a failover without duplicating it. That is separate from transactions.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('updateOne بيعدل 5 fields في document واحد. لو السيرفر وقع في النص؟', 'An updateOne changes 5 fields in one document. What if the server crashes midway?'),
      options: [t('ممكن 3 بس يتحفظوا', 'Maybe only 3 are saved'), t('يا كلهم يا ولا واحد', 'All or none'), t('محتاج transaction', 'A transaction is needed'), t('الـ document يتمسح', 'The document is deleted')],
      answer: 1,
      explanation: t('الكتابة على document واحد atomic دايماً.', 'A write to a single document is always atomic.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنسب طريقة لخصم مخزون بأمان؟', 'Safest way to decrement stock?'),
      options: [t('findOne ثم $set', 'findOne then $set'), t('updateOne بـ filter فيه `stock: { $gte: qty }` و `$inc`', 'updateOne with filter `stock: { $gte: qty }` and `$inc`'), t('transaction دايماً', 'Always a transaction'), 'replaceOne'],
      answer: 1,
      explanation: t('الشرط والتعديل في عملية atomic واحدة.', 'Condition and change in one atomic operation.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه متعملش HTTP call جوه callback الـ withTransaction؟', 'Why avoid HTTP calls inside a withTransaction callback?'),
      options: [t('مش مسموح syntax', 'Not allowed syntactically'), t('الـ callback ممكن يتعاد فالـ call يتكرر، والـ transaction تطول', 'The callback may be retried, duplicating the call, and the transaction grows long'), t('الـ driver بيمنعه', 'The driver blocks it'), t('مفيش مشكلة', 'No problem')],
      answer: 1,
      explanation: t('الـ retries والـ locks: side effects برة الـ transaction.', 'Retries and locks: keep side effects outside the transaction.'),
      difficulty: 'advanced',
    },
    {
      q: t('نسيت تبعت `{ session }` لعملية جوه الـ transaction. إيه اللي يحصل؟', 'You forgot to pass `{ session }` to one operation inside the transaction. What happens?'),
      options: [t('error', 'An error'), t('بتتنفذ برة الـ transaction ومش هتترجع مع الـ abort', 'It runs outside the transaction and is not rolled back on abort'), t('الـ driver يضيفها لوحده', 'The driver adds it automatically'), t('الـ transaction تفشل دايماً', 'The transaction always fails')],
      answer: 1,
      explanation: t('غلطة شائعة وخطيرة لأنها مش بتطلع error.', 'A common and dangerous mistake because it raises no error.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('تحويل نقاط بين مستخدمين', 'Transfer loyalty points between users'),
      difficulty: 'advanced',
      requirements: [
        t('collection `wallets { userId, points }` وcollection `transfers`.', 'A `wallets { userId, points }` collection and a `transfers` collection.'),
        t('خصم من المرسل بشرط الرصيد يكفي، إضافة للمستلم، وتسجيل transfer.', 'Debit the sender if the balance suffices, credit the receiver, and record a transfer.'),
        t('الطلب ممكن يتبعت مرتين: استخدم `requestId` unique.', 'The request may be sent twice: use a unique `requestId`.'),
      ],
      hints: [t('unique index على transfers.requestId، والـ insert جوه نفس الـ transaction.', 'A unique index on transfers.requestId, with the insert inside the same transaction.')],
      solution: {
        lang: 'javascript',
        code: `await db.collection('transfers').createIndex({ requestId: 1 }, { unique: true });

async function transferPoints({ requestId, from, to, amount }) {
  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      await db.collection('transfers').insertOne(
        { requestId, from, to, amount, createdAt: new Date() }, { session });
      const debit = await db.collection('wallets').updateOne(
        { userId: from, points: { $gte: amount } },
        { $inc: { points: -amount } }, { session });
      if (debit.modifiedCount === 0) throw new Error('INSUFFICIENT_POINTS');
      await db.collection('wallets').updateOne(
        { userId: to }, { $inc: { points: amount } }, { session, upsert: true });
    });
    return { ok: true };
  } catch (err) {
    if (err.code === 11000) return { ok: true, duplicate: true };  // already processed
    throw err;
  } finally {
    await session.endSession();
  }
}`,
      },
      explanation: t(
        'الـ insert في transfers الأول: لو الـ requestId مكرر بيرمي 11000 والـ transaction كلها تتلغي، فالطلب المكرر مش هيخصم تاني. الخصم بشرط في الـ filter، والإضافة بـ upsert لو المستلم مالوش محفظة.',
        'Inserting into transfers first: a duplicate requestId throws 11000 and aborts the whole transaction, so a repeated request never debits twice. The debit is conditional in the filter, and the credit upserts if the receiver has no wallet.',
      ),
    },
  ],
  interview: [
    {
      q: t('هل MongoDB بيدعم ACID؟', 'Does MongoDB support ACID?'),
      a: t(
        'أيوه. الكتابة على document واحد كانت atomic من زمان، ومن 4.0 فيه multi-document ACID transactions على replica sets ومن 4.2 على sharded clusters. بس الـ best practice إنك تصمم الـ schema بحيث أغلب العمليات تبقى على document واحد، والـ transactions للحالات اللي لازم.',
        'Yes. Single-document writes have always been atomic, and since 4.0 there are multi-document ACID transactions on replica sets, and since 4.2 on sharded clusters. The best practice is still to design the schema so most operations touch one document, reserving transactions for cases that need them.',
      ),
      level: 'junior',
      kind: 'concept',
      mistakes: [t('تقول "MongoDB مفيهوش transactions".', 'Saying "MongoDB has no transactions".')],
    },
    {
      q: t('إزاي تعمل job queue على MongoDB من غير ما اتنين workers ياخدوا نفس الـ job؟', 'How do you build a job queue on MongoDB without two workers taking the same job?'),
      a: t(
        'findOneAndUpdate بـ filter `status: pending` و sort بالأولوية، والـ update بيغير الـ status لـ running ويحط workerId. العملية atomic فواحد بس يكسب. وأضيف lease (`lockedUntil`) عشان لو الـ worker مات الـ job ترجع تاني، و index على (status, runAt).',
        'findOneAndUpdate with a `status: pending` filter sorted by priority, updating status to running and setting workerId. The operation is atomic so only one wins. I add a lease (`lockedUntil`) so a dead worker\'s job becomes available again, plus an index on (status, runAt).',
      ),
      level: 'mid',
      kind: 'coding',
    },
    {
      q: t('إمتى تتجنب الـ transactions في MongoDB؟', 'When should you avoid transactions in MongoDB?'),
      a: t(
        'لما ينفع أحل المشكلة بـ embedding أو atomic operators على document واحد، ولما العملية طويلة أو فيها external I/O، وفي الـ hot paths عالية الكتابة على نفس الـ documents لأن الـ write conflicts والـ retries هتكتر. ساعتها أفكر في saga أو eventual consistency.',
        'When embedding or atomic operators on one document can solve it, when the operation is long or involves external I/O, and on write-heavy hot paths touching the same documents, where write conflicts and retries multiply. Then I consider a saga or eventual consistency.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['mongodb-crud', 'mongodb-data-modeling', 'mongodb-replication-sharding', 'mongodb-ecommerce-design', 'db-design'],
  realWorld: [
    t('المتاجر بتخصم المخزون بـ conditional $inc لمنع البيع الزايد.', 'Stores decrement stock with a conditional $inc to prevent overselling.'),
    t('مكتبات زي Agenda بتعمل job scheduling على MongoDB بـ findOneAndUpdate.', 'Libraries such as Agenda implement job scheduling on MongoDB with findOneAndUpdate.'),
    t('أنظمة النقاط والمحافظ بتستخدم transactions مع idempotency keys.', 'Points and wallet systems use transactions with idempotency keys.'),
  ],
};

export default [lesson];
