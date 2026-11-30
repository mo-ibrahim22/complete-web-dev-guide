import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * db-design module: modeling for document databases (MongoDB-style),
 * driven by access patterns rather than by normalization.
 */
const lesson: Lesson = {
  id: 'db-design-document-modeling',
  title: t('الـ Document modeling: تصميم بالـ access patterns', 'Document Modeling: Designing for Access Patterns'),
  summary: t(
    'إزاي تصمم schema لـ document database: embed ولا reference، حدود حجم الـ document، الـ patterns المشهورة (subset، extended reference، bucket، computed، outlier)، وإزاي تعمل schema versioning و validation.',
    'How to design a schema for a document database: embed versus reference, document size limits, well-known patterns (subset, extended reference, bucket, computed, outlier), and how to handle schema versioning and validation.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('التصميم', 'Design'),
  prerequisites: ['db-design-relational-modeling', 'mongodb'],
  objectives: [
    t('تبدأ التصميم من الـ access patterns مش من الكيانات بس', 'Start the design from access patterns, not just entities'),
    t('تقرر embed ولا reference بمعايير واضحة', 'Decide between embedding and referencing using clear criteria'),
    t('تطبق patterns زي subset و extended reference و bucket و computed', 'Apply patterns such as subset, extended reference, bucket and computed'),
    t('تتجنب الـ unbounded arrays والـ documents اللي بتكبر للأبد', 'Avoid unbounded arrays and ever-growing documents'),
    t('تدير تطور الـ schema بـ schemaVersion و JSON Schema validation', 'Manage schema evolution with schemaVersion and JSON Schema validation'),
  ],
  sections: [
    sec('mindset', t('الفرق في طريقة التفكير', 'A different way of thinking'), [
      p(
        "في الـ relational modeling بنسأل \"إيه الكيانات وإيه العلاقات؟\" وبعدين بنعمل normalize والـ queries بتتعمل بالـ JOIN. في الـ document modeling السؤال الأساسي: **\"الـ app بيقرا ويكتب الداتا دي إزاي؟\"**. الـ document المثالي هو اللي بيرجع كل اللي الشاشة محتاجاه في read واحد، ومن غير ما يكبر من غير حدود.",
        "In relational modeling we ask \"what are the entities and relationships?\", normalize, and answer queries with JOINs. In document modeling the core question is **\"how does the app read and write this data?\"**. The ideal document returns everything a screen needs in a single read, without growing without bound.",
      ),
      ol(
        ["**اكتب الـ workload:** كل عملية (read/write)، بتحصل كام مرة في الثانية، ومحتاجة أنهي fields.", "**Write down the workload:** every operation (read/write), how often per second it runs, and which fields it needs."],
        ["**حدد العلاقات وحجمها:** one-to-few ولا one-to-many ولا one-to-squillions (ملايين).", "**Identify relationships and their cardinality:** one-to-few, one-to-many or one-to-squillions (millions)."],
        ["**اختار embed أو reference لكل علاقة** بناءً على الاتنين اللي فوق.", "**Choose embed or reference for each relationship** based on the two steps above."],
        ["**طبّق patterns** للحالات الخاصة (أرقام محسوبة، داتا time-series، outliers).", "**Apply patterns** for special cases (computed values, time-series data, outliers)."],
      ),
      diagram(t(`
        flowchart LR
          A["الـ workload: queries + معدلها"] --> B["العلاقات + الـ cardinality"]
          B --> C{"بتتقرا مع بعض؟ ومحدودة؟"}
          C -- "أيوه" --> D["Embed"]
          C -- "لأ" --> E["Reference"]
          D --> F["Patterns: subset / computed / bucket"]
          E --> F
      `, `
        flowchart LR
          A["Workload: queries + rates"] --> B["Relationships + cardinality"]
          B --> C{"Read together and bounded?"}
          C -- "yes" --> D["Embed"]
          C -- "no" --> E["Reference"]
          D --> F["Patterns: subset / computed / bucket"]
          E --> F
      `), t('خطوات الـ document modeling', 'The document modeling workflow')),
    ]),
    sec('embed-vs-reference', t('Embed ولا Reference؟', 'Embed or reference?'), [
      table(
        [t('السؤال', 'Question'), t('لو الإجابة أيوه', 'If yes'), t('مثال', 'Example')],
        [t('الداتا دي بتتقرا دايماً مع الـ parent؟', 'Is the data always read with the parent?'), 'Embed', t('عناوين الشحن جوه الـ user', 'Shipping addresses inside the user')],
        [t('العدد ممكن يوصل آلاف أو مالوش حد؟', 'Can the count reach thousands or be unbounded?'), 'Reference', t('الـ orders بتاعة user', 'A user\'s orders')],
        [t('الـ child بيتقرا لوحده أو من أكتر من parent؟', 'Is the child queried on its own or by several parents?'), 'Reference', t('product جوه كذا order وcategory', 'A product used by many orders and categories')],
        [t('الـ child بيتعدل كتير بشكل مستقل؟', 'Does the child change often and independently?'), 'Reference', t('مخزون المنتج', 'Product stock')],
        [t('محتاج تحدث الـ parent والـ child atomically؟', 'Must parent and child be updated atomically?'), 'Embed', t('الـ order وبنوده', 'An order and its line items')],
        [t('محتاج snapshot للقيمة وقت الحدث؟', 'Need a snapshot of the value at event time?'), t('Embed نسخة', 'Embed a copy'), t('سعر واسم المنتج في الـ order', 'Product price and name in the order')],
      ),
      code('json', `
        // orders collection: line items embedded, product referenced + snapshot
        {
          "_id": "ord_9f2",
          "userId": "usr_17",
          "status": "paid",
          "items": [
            { "productId": "prd_44", "name": "Wireless Mouse", "unitPrice": 450, "qty": 2 },
            { "productId": "prd_81", "name": "USB-C Cable",    "unitPrice": 120, "qty": 1 }
          ],
          "total": 1020,
          "shippingAddress": { "city": "Cairo", "street": "12 Tahrir St" },
          "createdAt": "2026-11-30T10:00:00Z"
        }
      `, {
        title: t('Order document', 'Order document'),
        notes: [
          [4, 'الـ `userId` reference: الـ user ليه orders كتير مالهاش حد، فمش هنحطها جوه الـ user.', '`userId` is a reference: a user has an unbounded number of orders, so they do not live inside the user.'],
          ['7-8', 'الـ items embedded لأنها بتتقرا وتتكتب مع الـ order دايماً وعددها محدود. الاسم والسعر snapshot.', 'Items are embedded because they are always read and written with the order and are bounded. Name and price are a snapshot.'],
          [10, 'الـ `total` قيمة محسوبة متخزنة (computed pattern) عشان مانحسبهاش كل مرة.', '`total` is a stored computed value (computed pattern) so it is not recalculated on every read.'],
        ],
      }),
      info(
        "الـ write على document واحد atomic في MongoDB حتى لو فيه nested arrays. عشان كده الـ embedding بيوفر عليك transactions في حالات كتير: الـ order وبنوده بيتكتبوا مرة واحدة.",
        "A write to a single document is atomic in MongoDB, even with nested arrays. That is why embedding saves you transactions in many cases: an order and its items are written in one operation.",
      ),
    ]),
    sec('limits', t('الحدود اللي لازم تحترمها', 'Limits you must respect'), [
      ul(
        ["**16 MB لكل document** في MongoDB. لو قربت منها فالتصميم غلط غالباً.", "**16 MB per document** in MongoDB. If you approach it, the design is almost certainly wrong."],
        ["**الـ unbounded arrays:** array بتكبر مع الوقت (comments، logs، followers) بتخلي الـ document يتقل، والـ updates تبطأ، والـ multikey index يتنفخ.", "**Unbounded arrays:** an array that grows forever (comments, logs, followers) makes the document heavy, slows updates and bloats multikey indexes."],
        ["**الـ working set:** لو الـ document فيه داتا كبيرة نادراً ما بتتقرا، أنت بتحملها في الـ RAM على الفاضي.", "**Working set:** if a document carries large data that is rarely read, you waste RAM caching it."],
      ),
      mistake(
        "تحط كل الـ comments جوه الـ post document. post واحد viral بياخد 50 ألف comment، الـ document يقرب من 16MB وكل comment جديد بيعيد كتابة document ضخم.",
        "Embedding all comments inside the post document. One viral post gets 50,000 comments, the document approaches 16MB, and every new comment rewrites a huge document.",
      ),
    ]),
    sec('patterns', t('الـ Patterns المشهورة', 'Well-known patterns'), [
      h('الـ Subset pattern', 'Subset pattern'),
      p(
        "خزّن جزء صغير بيتعرض على طول (آخر 5 reviews) جوه الـ parent، والباقي في collection منفصل. صفحة المنتج تتقرا في read واحد، وصفحة \"كل الـ reviews\" تعمل query على الـ collection التاني.",
        "Store a small, frequently displayed subset (the latest 5 reviews) inside the parent and the rest in a separate collection. The product page loads in one read, and the \"all reviews\" page queries the other collection.",
      ),
      code('javascript', `
        // add a review: insert into reviews AND keep only the latest 5 inside the product
        await db.reviews.insertOne(review);
        await db.products.updateOne(
          { _id: review.productId },
          {
            $push: { recentReviews: { $each: [review], $sort: { createdAt: -1 }, $slice: 5 } },
            $inc: { reviewCount: 1, ratingSum: review.rating },
          },
        );
      `, {
        notes: [
          [6, '`$slice: 5` بيقص الـ array بعد الـ push فتفضل محدودة دايماً.', '`$slice: 5` trims the array after the push, so it stays bounded.'],
          [7, 'computed pattern: نخزن العدد والمجموع عشان المتوسط يتحسب من غير aggregation.', 'Computed pattern: store count and sum so the average needs no aggregation.'],
        ],
      }),
      h('الـ Extended reference', 'Extended reference'),
      p(
        "بدل ما تخزن `customerId` بس وتعمل `$lookup` كل مرة، خزّن معاه الـ fields اللي بتتعرض دايماً (`name`، `phone`). ده denormalization مقصود؛ اختار fields نادراً ما بتتغير.",
        "Instead of storing only `customerId` and running `$lookup` every time, store the fields that are always displayed (`name`, `phone`) alongside it. This is deliberate denormalization; choose fields that rarely change.",
      ),
      h('الـ Bucket pattern', 'Bucket pattern'),
      p(
        "للـ time-series (قراءات sensors، events): بدل document لكل قراءة، اعمل document لكل sensor لكل ساعة فيه array محدودة من القراءات. عدد الـ documents والـ index entries بيقل جداً.",
        "For time-series (sensor readings, events): instead of one document per reading, use one document per sensor per hour holding a bounded array of readings. Document and index entry counts drop dramatically.",
      ),
      code('javascript', `
        await db.readings.updateOne(
          { sensorId: 's-12', hour: ISODate('2026-11-30T10:00:00Z'), count: { $lt: 200 } },
          {
            $push: { samples: { t: new Date(), v: 21.7 } },
            $inc: { count: 1, sum: 21.7 },
          },
          { upsert: true },
        );
      `, {
        notes: [
          [2, 'الشرط `count < 200` بيخلي الـ bucket ميعديش 200 قراءة؛ لو اتملى الـ upsert بيعمل bucket جديد.', 'The `count < 200` condition caps the bucket; when full, the upsert creates a new bucket.'],
        ],
      }),
      tip(
        "MongoDB 5.0+ فيه time-series collections بتعمل الـ bucketing ده أوتوماتيك. استخدمها للـ metrics بدل ما تعمله بإيدك.",
        "MongoDB 5.0+ offers time-series collections that do this bucketing automatically. Prefer them for metrics instead of hand-rolling buckets.",
      ),
      h('الـ Outlier pattern', 'Outlier pattern'),
      p(
        "لو 99% من الكتب ليها أقل من 50 مشتري بس كام كتاب ليهم ملايين: سيب الـ embedding للعادي، وللـ outlier حط flag `hasOverflow: true` وكمّل الباقي في documents تانية. متصممش الـ schema كلها عشان الحالة النادرة.",
        "If 99% of books have under 50 buyers but a few have millions: keep embedding for the normal case, and for outliers set `hasOverflow: true` and spill the rest into overflow documents. Do not design the whole schema around the rare case.",
      ),
      table(
        [t('Pattern', 'Pattern'), t('بيحل إيه', 'Solves'), t('التكلفة', 'Cost')],
        ['Subset', t('document كبير بداتا نادرة الاستخدام', 'Large document with rarely used data'), t('تكرار، كتابتين', 'Duplication, two writes')],
        ['Extended reference', t('$lookup متكرر', 'Repeated $lookup'), t('تحديث النسخ لو الأصل اتغير', 'Updating copies when the source changes')],
        ['Computed', t('حسابات تقيلة كل read', 'Heavy computation on every read'), t('لازم تتحدث مع كل write', 'Must be updated on every write')],
        ['Bucket', t('ملايين documents صغيرة', 'Millions of tiny documents'), t('queries أعقد شوية', 'Slightly more complex queries')],
        ['Outlier', t('حالات شاذة بتكسر التصميم', 'Rare cases breaking the design'), t('code path إضافي', 'An extra code path')],
      ),
    ]),
    sec('many-to-many', t('الـ Many-to-many في الـ documents', 'Many-to-many in documents'), [
      p(
        "مفيش junction table إجباري. لو الطرفين محدودين (طالب في 6 كورسات)، خزّن array من الـ ids في طرف واحد أو الاتنين. لو طرف منهم كبير (كورس فيه 100 ألف طالب)، خزّن الـ ids في الطرف الصغير بس، أو اعمل collection وسيط `enrollments` زي الـ relational بالظبط لو العلاقة نفسها ليها داتا (تاريخ، سعر، progress).",
        "There is no mandatory junction table. If both sides are small (a student in 6 courses), store an array of ids on one or both sides. If one side is large (a course with 100,000 students), store ids only on the small side, or use an intermediate `enrollments` collection, exactly like relational, when the relationship has its own data (date, price, progress).",
      ),
      code('javascript', `
        // students: small side keeps the ids (bounded)
        { _id: 'stu_1', name: 'Mona', courseIds: ['c_js', 'c_sql'] }
        // query: students of a course -> multikey index on courseIds
        db.students.createIndex({ courseIds: 1 });
        db.students.find({ courseIds: 'c_js' });
      `),
    ]),
    sec('evolution', t('تطور الـ schema والـ validation', 'Schema evolution and validation'), [
      p(
        "الـ document databases \"schema-flexible\" مش \"schema-less\". الـ schema موجودة في الكود بتاعك، والأحسن تخلي الداتابيز كمان تفرض الأساسيات بـ `$jsonSchema` validator. ولما الشكل يتغير، ضيف `schemaVersion` وخلي الكود يقرا النسختين لحد ما تعمل migration للقديم في الخلفية.",
        "Document databases are \"schema-flexible\", not \"schema-less\". The schema lives in your code, and ideally the database also enforces the essentials with a `$jsonSchema` validator. When the shape changes, add a `schemaVersion` and let the code read both versions until a background migration upgrades the old documents.",
      ),
      code('javascript', `
        db.runCommand({
          collMod: 'users',
          validator: {
            $jsonSchema: {
              bsonType: 'object',
              required: ['email', 'schemaVersion'],
              properties: {
                email: { bsonType: 'string', pattern: '^.+@.+$' },
                schemaVersion: { enum: [1, 2] },
                addresses: { bsonType: 'array', maxItems: 10 },
              },
            },
          },
          validationLevel: 'moderate',
        });

        // read path tolerates both shapes
        function normalizeUser(doc) {
          if (doc.schemaVersion === 1) {
            return { ...doc, name: { first: doc.firstName, last: doc.lastName }, schemaVersion: 2 };
          }
          return doc;
        }
      `, {
        notes: [
          [11, '`maxItems` بيحط حد للـ array على مستوى الداتابيز ضد الـ unbounded growth.', '`maxItems` caps the array at the database level against unbounded growth.'],
          [15, '`moderate` بيطبق القواعد على الـ inserts والـ documents الصالحة بس، فالقديم مش بيكسر الـ updates.', '`moderate` applies rules to inserts and already-valid documents, so legacy documents do not break updates.'],
          ['19-23', 'الـ lazy migration: الكود بيحول v1 لـ v2 وقت القراءة، والـ background job بيحدث الداتا تدريجياً.', 'Lazy migration: the code upgrades v1 to v2 on read while a background job rewrites data gradually.'],
        ],
      }),
      best(
        "اعتبر الـ document شكله عقد (contract): اكتبه في TypeScript types أو Mongoose schema، وفي `$jsonSchema` للأساسيات، وزوّد `schemaVersion` مع أي تغيير مش backward-compatible.",
        "Treat the document shape as a contract: define it in TypeScript types or a Mongoose schema, enforce the essentials with `$jsonSchema`, and bump `schemaVersion` for any non-backward-compatible change.",
      ),
      warn(
        "الـ denormalization في الـ documents معناه إن نفس المعلومة في كذا مكان. لازم يكون عندك خطة: مين بيحدث النسخ (نفس الـ request، change stream، job)، وهل مسموح تبقى قديمة شوية؟",
        "Denormalization in documents means the same fact lives in several places. You need a plan: who updates the copies (same request, change stream, job), and is temporary staleness acceptable?",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه أهم سؤال تبدأ بيه في الـ document modeling؟', 'What is the most important starting question in document modeling?'),
      options: [t('إيه الـ normal form المطلوبة', 'Which normal form is required'), t('الـ app بيقرا ويكتب الداتا إزاي', 'How the app reads and writes the data'), t('كام collection محتاج', 'How many collections are needed'), t('إيه نوع الـ _id', 'What type the _id should be')],
      answer: 1,
      explanation: t('الـ document modeling بيبدأ من الـ access patterns ومعدلها.', 'Document modeling starts from access patterns and their frequencies.'),
      difficulty: 'beginner',
    },
    {
      q: t('user ممكن يكون عنده آلاف الـ orders. التصميم الأنسب؟', 'A user can have thousands of orders. Best design?'),
      options: [t('array من الـ orders جوه الـ user', 'An array of orders inside the user'), t('orders collection فيها userId', 'An orders collection with userId'), t('document واحد لكل الـ orders', 'One document holding all orders'), t('array من الـ order ids جوه الـ user', 'An array of order ids inside the user')],
      answer: 1,
      explanation: t('العلاقة unbounded، فالـ reference من الـ child للـ parent هو الصح؛ حتى array الـ ids هتكبر من غير حد.', 'The relationship is unbounded, so a child-to-parent reference is right; even an id array would grow without limit.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي pattern بيخزن آخر 5 reviews جوه المنتج؟', 'Which pattern stores the latest 5 reviews inside the product?'),
      options: ['Bucket', 'Outlier', 'Subset', 'Tree'],
      answer: 2,
      explanation: t('الـ Subset بيحط الجزء اللي بيتعرض دايماً في الـ parent والباقي برة.', 'Subset keeps the frequently displayed part in the parent and the rest outside.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنخزن اسم وسعر المنتج جوه الـ order؟', 'Why store product name and price inside the order?'),
      options: [t('عشان نوفر مساحة', 'To save space'), t('snapshot وقت الشراء ومنع $lookup', 'A snapshot at purchase time and avoiding $lookup'), t('عشان MongoDB مش بيدعم references', 'Because MongoDB does not support references'), t('عشان الـ index', 'For the index')],
      answer: 1,
      explanation: t('السعر ممكن يتغير بعدين، والـ order لازم يفضل يعبر عن اللي اتدفع فعلاً.', 'The price may change later; the order must keep reflecting what was actually paid.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صمم collections لتطبيق مدونة', 'Design collections for a blog app'),
      difficulty: 'intermediate',
      requirements: [
        t('الصفحة الرئيسية بتعرض 20 post بالعنوان واسم الكاتب وصورته وعدد الـ comments.', 'The home page lists 20 posts with title, author name, avatar and comment count.'),
        t('صفحة الـ post بتعرض المحتوى وأول 10 comments، وفيه "load more".', 'The post page shows the content and the first 10 comments, with "load more".'),
        t('ممكن post يوصل لعشرات الآلاف من الـ comments.', 'A post may reach tens of thousands of comments.'),
      ],
      hints: [t('فكر في extended reference للكاتب و subset + computed للـ comments.', 'Think extended reference for the author and subset + computed for comments.')],
      expected: t('posts و comments و users collections، مع snapshot صغير للكاتب و commentCount.', 'posts, comments and users collections with a small author snapshot and commentCount.'),
      solution: {
        lang: 'javascript',
        code: `// posts
{ _id, title, slug, body, createdAt,
  author: { _id, name, avatarUrl },      // extended reference
  commentCount: 0,                         // computed
  firstComments: [ /* up to 10 */ ] }      // subset
// comments (unbounded side)
{ _id, postId, author: { _id, name }, text, createdAt }
db.comments.createIndex({ postId: 1, createdAt: 1 });
db.posts.createIndex({ createdAt: -1 });
// "load more": range query on comments
db.comments.find({ postId, createdAt: { $gt: lastSeen } }).sort({ createdAt: 1 }).limit(10);`,
      },
      explanation: t(
        'الصفحة الرئيسية تتقرا من posts بس من غير $lookup. الـ comments في collection منفصل لأنها unbounded، والـ index على (postId, createdAt) بيخدم الـ pagination. لو الكاتب غير اسمه، job بيحدث النسخ.',
        'The home page reads only posts, with no $lookup. Comments live in a separate collection because they are unbounded, and the (postId, createdAt) index serves pagination. If an author renames, a job updates the copies.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تقرر embed ولا reference في MongoDB؟', 'How do you decide between embedding and referencing in MongoDB?'),
      a: t(
        'ببص على تلات حاجات: هل بيتقروا مع بعض؟ هل العدد محدود؟ وهل الـ child ليه حياة مستقلة (بيتعمل عليه query لوحده أو بيتعدل كتير أو مشترك بين parents)؟ محدود + بيتقرا مع الـ parent = embed. unbounded أو مستقل = reference. وفي النص بستخدم extended reference أو subset.',
        'I look at three things: are they read together, is the count bounded, and does the child have an independent life (queried alone, frequently updated, or shared by several parents)? Bounded and read with the parent means embed. Unbounded or independent means reference. In between I use extended reference or subset.',
      ),
      level: 'junior',
      kind: 'concept',
      mistakes: [t('تقول "دايماً embed عشان MongoDB مفيهاش joins".', 'Saying "always embed because MongoDB has no joins".')],
    },
    {
      q: t('عندك IoT بيبعت قراءة كل ثانية من 10 آلاف جهاز. هتصمم إزاي؟', 'An IoT fleet sends one reading per second from 10,000 devices. How would you design it?'),
      a: t(
        'ده 864 مليون قراءة في اليوم. document لكل قراءة هيتعب الـ indexes. هستخدم time-series collection (أو bucket pattern يدوي: document لكل جهاز لكل دقيقة/ساعة) مع pre-computed min/max/sum، و TTL أو archiving للداتا القديمة، و index على (deviceId, time).',
        'That is 864 million readings a day. One document per reading would overwhelm indexes. I would use a time-series collection (or a manual bucket pattern: one document per device per minute/hour) with pre-computed min/max/sum, TTL or archiving for old data, and an index on (deviceId, time).',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('إيه عيوب الـ denormalization في الـ document databases وإزاي تتحكم فيها؟', 'What are the downsides of denormalization in document databases and how do you control them?'),
      a: t(
        'تكرار الداتا ومشكلة الـ consistency لما الأصل يتغير، ومساحة أكبر. بتحكم فيها باختيار fields نادراً ما بتتغير، وتحديد مين بيحدث النسخ (نفس الـ transaction، change streams، job)، وقبول الـ eventual consistency لو مقبولة للـ business.',
        'Duplicated data, consistency problems when the source changes, and more storage. I control it by copying only rarely changing fields, defining who updates the copies (same transaction, change streams, a job), and accepting eventual consistency where the business allows it.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['db-design-relational-modeling', 'db-design-choosing-database', 'db-design-indexing-strategies', 'mongodb'],
  realWorld: [
    t('كتالوجات الـ e-commerce بتخزن attributes مختلفة لكل نوع منتج في document واحد بدل EAV tables معقدة.', 'E-commerce catalogs store type-specific attributes in one document instead of complex EAV tables.'),
    t('أنظمة الـ CMS بتخزن الصفحة ومكوناتها كـ document واحد بيتقرا مرة واحدة.', 'CMS platforms store a page and its components as one document read in one go.'),
    t('منصات الـ IoT والـ monitoring بتستخدم الـ bucketing أو time-series collections.', 'IoT and monitoring platforms use bucketing or time-series collections.'),
  ],
};

export default [lesson];
