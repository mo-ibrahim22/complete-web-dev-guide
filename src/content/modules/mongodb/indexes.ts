import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * MongoDB module: indexes, the ESR rule, explain() and optimization.
 */
const indexes: Lesson = {
  id: 'mongodb-indexes',
  title: t('الـ Indexes في MongoDB وقاعدة ESR', 'MongoDB Indexes and the ESR Rule'),
  summary: t(
    'إزاي الـ indexes بتشتغل (B-tree)، أنواعها: single و compound و unique و text و TTL و multikey و partial، قاعدة Equality-Sort-Range، وقراية explain() عشان تحسن الـ queries.',
    'How indexes work (B-tree), their types: single, compound, unique, text, TTL, multikey and partial, the Equality-Sort-Range rule, and reading explain() to optimize queries.',
  ),
  difficulty: 'intermediate',
  minutes: 25,
  prerequisites: ['mongodb-queries'],
  objectives: [
    t('تفهم إزاي الـ B-tree index بيحول COLLSCAN لـ IXSCAN', 'Understand how a B-tree index turns a COLLSCAN into an IXSCAN'),
    t('تصمم compound indexes بقاعدة ESR', 'Design compound indexes with the ESR rule'),
    t('تستخدم unique و text و TTL و multikey و partial indexes', 'Use unique, text, TTL, multikey and partial indexes'),
    t('تقرا `explain("executionStats")` وتقارن keysExamined و docsExamined و nReturned', 'Read `explain("executionStats")` and compare keysExamined, docsExamined and nReturned'),
    t('تعرف تكلفة الـ indexes على الكتابة والميموري', 'Know the cost of indexes on writes and memory'),
  ],
  sections: [
    sec('how', t('الـ Index بيشتغل إزاي؟', 'How does an index work?'), [
      p(
        "من غير index، `db.orders.find({ customerId: X })` بيعمل **COLLSCAN**: بيقرا كل document في الـ collection، زي ما تدور على رقم تليفون في دفتر مش مترتب. الـ index عبارة عن **B-tree** مترتب فيه قيمة الحقل + مؤشر للـ document، فالـ engine بينزل في الشجرة في خطوات قليلة (log n) ويوصل للقيم المطلوبة على طول، زي فهرس آخر الكتاب.",
        "Without an index, `db.orders.find({ customerId: X })` performs a **COLLSCAN**: it reads every document, like searching an unsorted phone book. An index is a sorted **B-tree** of field values plus pointers to documents, so the engine descends the tree in a few (log n) steps and reaches the matching values directly, like a book's index.",
      ),
      diagram(`
        flowchart TB
          R["root: ... | M | ..."] --> A["A .. L"]
          R --> B["M .. Z"]
          A --> A1["Ahmed -> RecordId 17, 42"]
          A --> A2["Karim -> RecordId 8"]
          B --> B1["Mona -> RecordId 3"]
          B --> B2["Salma -> RecordId 51"]
          A1 -.-> D1[("document 17")]
          A1 -.-> D2[("document 42")]
      `, t('الـ index مترتب، وكل entry بيشاور على الـ document في الـ storage', 'The index is sorted, and each entry points to a document in storage')),
      code('javascript', `
        db.orders.createIndex({ "customer._id": 1 })
        db.orders.getIndexes()
      `, {
        notes: [
          [1, '`1` تصاعدي و `-1` تنازلي. في الـ single-field index الاتجاه مش مهم لأن الـ B-tree بيتقرا في الاتجاهين.', '`1` is ascending, `-1` descending. For a single-field index direction does not matter since the B-tree is traversed both ways.'],
          [2, 'كل collection عندها index أوتوماتيك على `_id` ومينفعش يتمسح.', 'Every collection has an automatic index on `_id` that cannot be dropped.'],
        ],
        output: `
          [
            { v: 2, key: { _id: 1 }, name: "_id_" },
            { v: 2, key: { "customer._id": 1 }, name: "customer._id_1" }
          ]
        `,
      }),
      warn(
        "كل index بيتحدث مع كل insert/update/delete على الحقول بتاعته، وبياخد RAM. الـ indexes الشغالة لازم تبقى في الـ **working set** (الميموري). 10 indexes مش مستخدمين = كتابة أبطأ من غير أي فايدة.",
        "Every index is updated on each insert/update/delete touching its fields, and it consumes RAM. Active indexes must fit in the **working set** (memory). 10 unused indexes mean slower writes for no benefit.",
      ),
    ]),
    sec('explain', t('قراية explain()', 'Reading explain()'), [
      code('javascript', `
        db.orders.find({ "customer._id": ObjectId("6abf..01"), status: "paid" })
          .sort({ createdAt: -1 })
          .explain("executionStats")
      `, {
        output: `
          {
            queryPlanner: {
              winningPlan: {
                stage: "FETCH",
                filter: { status: { $eq: "paid" } },
                inputStage: { stage: "IXSCAN", indexName: "customer._id_1", ... }
              }
            },
            executionStats: {
              nReturned: 12,
              executionTimeMillis: 41,
              totalKeysExamined: 380,
              totalDocsExamined: 380
            }
          }
          // plus a SORT stage in memory (no index covers createdAt)
        `,
      }),
      table(
        [t('المؤشر', 'Metric'), t('معناه', 'Meaning'), t('الهدف', 'Goal')],
        ['COLLSCAN', t('قرا الـ collection كلها', 'Read the whole collection'), t('مايظهرش في queries ساخنة', 'Never in hot queries')],
        ['IXSCAN', t('استخدم index', 'Used an index'), t('موجود', 'Present')],
        ['FETCH', t('راح يجيب الـ document من الـ storage', 'Fetched documents from storage'), t('مقبول؛ بيختفي في الـ covered query', 'Fine; disappears in a covered query')],
        ['SORT', t('ترتيب في الميموري', 'In-memory sort'), t('الأحسن يبقى الترتيب من الـ index', 'Prefer sorting via the index')],
        ['totalKeysExamined / nReturned', t('كفاءة الـ index', 'Index efficiency'), t('قريب من 1', 'Close to 1')],
        ['totalDocsExamined / nReturned', t('documents اترمت بعد القراية', 'Documents read then discarded'), t('قريب من 1 (أو 0 لو covered)', 'Close to 1 (or 0 if covered)')],
      ),
      p(
        "في المثال فوق، قرينا 380 document عشان نرجع 12: الـ index بيفلتر بالعميل بس، والـ `status` اتفلتر بعد الـ FETCH، والترتيب في الميموري. محتاجين compound index أحسن، وده موضوع القسم الجاي.",
        "Above, we read 380 documents to return 12: the index filters only by customer, `status` is filtered after FETCH, and sorting happens in memory. We need a better compound index, the topic of the next section.",
      ),
    ]),
    sec('compound-esr', t('الـ Compound indexes وقاعدة ESR', 'Compound indexes and the ESR rule'), [
      p(
        "الـ compound index زي دليل تليفونات مترتب بالمحافظة، وجوه كل محافظة بالاسم. **ترتيب الحقول بيفرق جداً**: تقدر تستخدمه للبحث بالمحافظة لوحدها، أو بالمحافظة + الاسم، لكن مش بالاسم لوحده. ده اسمه **prefix rule**.",
        "A compound index is like a phone book sorted by governorate, then by name within each. **Field order matters a lot**: it supports searching by governorate alone or governorate + name, but not by name alone. This is the **prefix rule**.",
      ),
      h('قاعدة ESR: Equality → Sort → Range', 'The ESR rule: Equality → Sort → Range'),
      ul(
        ["**E**quality: الحقول اللي بتتقارن بـ `=` (أو `$in` صغير) الأول. بتضيّق الشجرة لنطاق واحد مترتب.", "**E**quality: fields compared with `=` (or a small `$in`) first. They narrow the tree to one sorted range."],
        ["**S**ort: حقول الـ sort بعدها، فالنتيجة تطلع مترتبة من الـ index من غير SORT stage.", "**S**ort: sort fields next, so results come out of the index already ordered without a SORT stage."],
        ["**R**ange: الحقول اللي عليها `$gt` / `$lt` / `$in` كبير / regex في الآخر.", "**R**ange: fields with `$gt` / `$lt` / a large `$in` / regex last."],
      ),
      code('javascript', `
        // Query: a customer's paid orders above 500 EGP, newest first
        db.orders.find({
          "customer._id": cid,          // Equality
          status: "paid",               // Equality
          total: { $gt: 500 }           // Range
        }).sort({ createdAt: -1 })      // Sort

        // ESR index
        db.orders.createIndex({ "customer._id": 1, status: 1, createdAt: -1, total: 1 })
      `, {
        notes: [
          [9, 'الحقلين الـ equality الأول، ثم الـ sort، ثم الـ range. الـ engine بيقرا جزء متصل مترتب بـ createdAt، ويفلتر total من الـ index نفسه من غير FETCH للـ documents اللي مش مطابقة.', 'Both equality fields first, then sort, then range. The engine reads a contiguous slice ordered by createdAt and filters total inside the index itself, without fetching non-matching documents.'],
        ],
        output: `
          executionStats: { nReturned: 12, totalKeysExamined: 14, totalDocsExamined: 12 }
          // no SORT stage: order comes from the index
        `,
      }),
      table(
        [t('الـ Index', 'Index'), t('النتيجة', 'Outcome')],
        ['{ customer._id, status, createdAt, total }', t('ESR: من غير SORT في الميموري، keys ≈ returned', 'ESR: no in-memory SORT, keys ≈ returned')],
        ['{ customer._id, status, total, createdAt }', t('Range قبل Sort: لازم SORT في الميموري لأن الترتيب بـ createdAt بيتكسر عبر قيم total', 'Range before sort: needs an in-memory SORT because createdAt order breaks across total values')],
        ['{ createdAt, customer._id, status }', t('Sort الأول: بيعدي على طلبات كل العملاء', 'Sort first: scans orders of all customers')],
        ['{ status, customer._id, ... }', t('شغال برضه (الاتنين equality)، بس status قيمه قليلة؛ الترتيب بين حقول الـ equality مش بيفرق كتير', 'Also works (both are equality); status has low cardinality, and order among equality fields matters little')],
      ),
      tip(
        "الـ sort على compound index لازم يطابق الاتجاهات أو عكسها بالكامل: index `{ a: 1, b: -1 }` بيخدم `sort({ a: 1, b: -1 })` و `sort({ a: -1, b: 1 })` لكن مش `sort({ a: 1, b: 1 })`.",
        "A sort on a compound index must match the directions or their exact inverse: index `{ a: 1, b: -1 }` serves `sort({ a: 1, b: -1 })` and `sort({ a: -1, b: 1 })` but not `sort({ a: 1, b: 1 })`.",
      ),
      h('Covered queries', 'Covered queries'),
      code('javascript', `
        db.products.createIndex({ sku: 1, price: 1 })
        db.products.find({ sku: "RICE-5" }, { _id: 0, sku: 1, price: 1 })
      `, {
        notes: [[2, 'كل الحقول المطلوبة موجودة في الـ index، و `_id` مستبعد، فـ `totalDocsExamined: 0`. ده أسرع شكل ممكن للـ query.', 'All requested fields are in the index and `_id` is excluded, so `totalDocsExamined: 0`. The fastest possible query shape.']],
      }),
    ]),
    sec('types', t('أنواع الـ indexes', 'Index types'), [
      h('Unique', 'Unique'),
      code('javascript', `
        db.users.createIndex({ email: 1 }, { unique: true, collation: { locale: "en", strength: 2 } })
        db.reviews.createIndex({ productId: 1, userId: 1 }, { unique: true })
      `, {
        notes: [
          [1, 'الـ collation بـ strength 2 بيخلي المقارنة case-insensitive، فـ `Mona@x.com` و `mona@x.com` يعتبروا مكررين. الـ query لازم تستخدم نفس الـ collation عشان تستفيد من الـ index.', 'A collation with strength 2 makes comparison case-insensitive, so `Mona@x.com` and `mona@x.com` collide. Queries must use the same collation to use the index.'],
          [2, 'Compound unique: كل مستخدم يقيّم المنتج مرة واحدة بس. ده الحماية الحقيقية من الـ race conditions، مش `findOne` قبل الـ insert.', 'Compound unique: each user reviews a product once. This is the real protection against race conditions, not a `findOne` before the insert.'],
        ],
        output: `MongoServerError: E11000 duplicate key error collection: souq.users index: email_1 dup key: { email: "mona@example.com" }`,
      }),
      h('Multikey (على الـ arrays)', 'Multikey (on arrays)'),
      p(
        "لو عملت index على حقل array زي `tags` أو `categoryIds`، MongoDB بيعمل entry لكل عنصر أوتوماتيك. القيد: compound index مايقدرش يبقى فيه **أكتر من array field واحد** في نفس الـ document.",
        "Indexing an array field like `tags` or `categoryIds` makes MongoDB create one entry per element automatically. Restriction: a compound index cannot include **more than one array field** in the same document.",
      ),
      h('Text', 'Text'),
      code('javascript', `
        db.products.createIndex(
          { name: "text", description: "text" },
          { weights: { name: 10, description: 2 }, default_language: "english" }
        )
        db.products.find(
          { $text: { $search: "basmati rice -brown" } },
          { score: { $meta: "textScore" } }
        ).sort({ score: { $meta: "textScore" } })
      `, {
        notes: [
          [3, 'الـ weights بتخلي الكلمة في الاسم أهم 5 مرات من الوصف في الترتيب.', 'Weights make a match in the name 5 times more important than in the description for ranking.'],
          [6, '`-brown` بيستبعد الكلمة. الـ text index بيعمل stemming و stop words حسب اللغة (العربي مش مدعوم في الـ stemming).', '`-brown` excludes the word. The text index applies stemming and stop words per language (Arabic is not supported for stemming).'],
        ],
      }),
      info(
        "مسموح text index واحد بس لكل collection. لو محتاج autocomplete أو fuzzy search أو عربي كويس، استخدم **Atlas Search** (مبني على Lucene) أو Elasticsearch/OpenSearch.",
        "Only one text index is allowed per collection. For autocomplete, fuzzy search or good Arabic support, use **Atlas Search** (built on Lucene) or Elasticsearch/OpenSearch.",
      ),
      h('TTL', 'TTL'),
      code('javascript', `
        // Delete password-reset tokens 1 hour after creation
        db.passwordResets.createIndex({ createdAt: 1 }, { expireAfterSeconds: 3600 })

        // Delete each guest cart at its own expiry time
        db.carts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
      `, {
        notes: [
          [2, 'background thread بيمسح الـ documents المنتهية كل ~60 ثانية، فالمسح مش لحظي بالظبط.', 'A background thread deletes expired documents roughly every 60 seconds, so removal is not instantaneous.'],
          [5, '`expireAfterSeconds: 0` + حقل تاريخ انتهاء = كل document بيموت في وقته الخاص.', '`expireAfterSeconds: 0` plus an expiry date field means each document expires at its own time.'],
        ],
      }),
      h('Partial و Sparse', 'Partial and sparse'),
      code('javascript', `
        // Index only active products: smaller index, same benefit for the storefront
        db.products.createIndex(
          { categoryIds: 1, price: 1 },
          { partialFilterExpression: { isActive: true } }
        )
        // Unique only when the field exists (optional phone numbers)
        db.users.createIndex({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: "string" } } })
      `, {
        notes: [
          [4, 'الـ query لازم تحتوي على `isActive: true` عشان الـ planner يستخدم الـ partial index.', 'The query must include `isActive: true` for the planner to use the partial index.'],
          [7, 'من غير الـ partial، كل المستخدمين اللي مالهمش phone هيتعدوا قيمة null مكررة ويطلع duplicate key error.', 'Without the partial filter, all users without a phone would count as duplicate nulls and raise a duplicate key error.'],
        ],
      }),
      table(
        [t('النوع', 'Type'), t('بيُستخدم في', 'Used for')],
        ['Single', t('فلتر أو sort بحقل واحد', 'Filter or sort on one field')],
        ['Compound', t('queries بأكتر من حقل (ESR)', 'Multi-field queries (ESR)')],
        ['Unique', t('منع التكرار (email، SKU)', 'Prevent duplicates (email, SKU)')],
        ['Multikey', t('حقول arrays', 'Array fields')],
        ['Text', t('بحث بالكلمات', 'Keyword search')],
        ['TTL', t('مسح أوتوماتيك (sessions، tokens، carts)', 'Automatic expiry (sessions, tokens, carts)')],
        ['Partial', t('index على جزء من الداتا', 'Index a subset of data')],
        ['Hashed', t('shard key بتوزيع منتظم', 'Shard key with even distribution')],
        ['2dsphere', t('أماكن جغرافية (أقرب فرع)', 'Geospatial (nearest branch)')],
      ),
    ]),
    sec('operations', t('بناء وإدارة الـ indexes في production', 'Building and managing indexes in production'), [
      version(
        "من MongoDB 4.2، بناء الـ index مابيقفلش الـ collection طول الوقت (optimized build بياخد lock قصير في البداية والنهاية بس). الـ option القديم `background: true` بقى ملوش تأثير.",
        "Since MongoDB 4.2, index builds no longer lock the collection throughout (an optimized build takes a brief lock only at start and end). The legacy `background: true` option is now ignored.",
      ),
      code('javascript', `
        // Which indexes are actually used?
        db.orders.aggregate([{ $indexStats: {} }])

        // Hide an index to test the impact before dropping it
        db.orders.hideIndex("customer._id_1")
        db.orders.unhideIndex("customer._id_1")
        db.orders.dropIndex("customer._id_1")
      `, {
        notes: [
          [2, '`$indexStats` بيرجع `accesses.ops` لكل index من آخر restart. اللي قيمته 0 بعد أسابيع مرشح للمسح.', '`$indexStats` returns `accesses.ops` per index since the last restart. Zero after weeks marks a candidate for removal.'],
          [5, '`hideIndex` (4.4+) بيخلي الـ planner يتجاهله بس الـ index يفضل يتحدث، فلو الأداء وقع ترجعه فوراً من غير rebuild.', '`hideIndex` (4.4+) makes the planner ignore it while it stays maintained, so if performance drops you restore it instantly without a rebuild.'],
        ],
      }),
      ul(
        ["فعّل الـ **profiler** أو شوف Atlas Performance Advisor عشان تلاقي الـ slow queries: `db.setProfilingLevel(1, { slowms: 100 })`.", "Enable the **profiler** or use Atlas Performance Advisor to find slow queries: `db.setProfilingLevel(1, { slowms: 100 })`."],
        ["اعمل indexes من الكود في الـ deploy (migration) مش يدوي، عشان staging و production يبقوا زي بعض.", "Create indexes from code during deploys (migrations), not by hand, so staging and production match."],
        ["الـ index على حقل قيمه قليلة جداً (`isActive` لوحده) نادراً ما يفيد؛ استخدمه كـ partial أو جزء من compound.", "An index on a very low-cardinality field (`isActive` alone) rarely helps; use it as a partial filter or part of a compound."],
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "تعمل index لكل حقل لوحده. MongoDB غالباً بيستخدم index واحد لكل query (الـ index intersection نادر)، فـ 3 single indexes مش زي compound index واحد صح.",
        "Indexing every field separately. MongoDB usually uses one index per query (index intersection is rare), so 3 single indexes are no substitute for one correct compound index.",
      ),
      mistake(
        "Regex مش متثبت في البداية: `{ name: /rice/i }` مايقدرش يستخدم الـ index بكفاءة. `/^Rice/` (prefix، case-sensitive) يقدر.",
        "An unanchored regex: `{ name: /rice/i }` cannot use the index efficiently. `/^Rice/` (prefix, case-sensitive) can.",
      ),
      mistake(
        "`$ne` و `$nin` بيعدوا على أغلب الـ index. فلتر بالقيم اللي عايزها (`$in`) بدل اللي مش عايزها.",
        "`$ne` and `$nin` scan most of the index. Filter by the values you want (`$in`) rather than those you do not.",
      ),
      best(
        "ابدأ من الـ queries الحقيقية (من الـ profiler)، صمم index يخدم أكتر من query بالـ prefix rule، اتأكد بـ explain إن keysExamined ≈ nReturned، وراجع `$indexStats` كل فترة.",
        "Start from real queries (from the profiler), design indexes that serve several queries via the prefix rule, confirm with explain that keysExamined ≈ nReturned, and review `$indexStats` periodically.",
      ),
      info(
        "المبادئ العامة للـ indexing في الداتابيزات كلها (SQL و NoSQL) في [[db-design-indexing-strategies]].",
        "General indexing principles across all databases (SQL and NoSQL) are in [[db-design-indexing-strategies]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Query: `find({ status: "paid", total: { $gt: 100 } }).sort({ createdAt: -1 })`. أنهي index بيتبع ESR؟', 'Query: `find({ status: "paid", total: { $gt: 100 } }).sort({ createdAt: -1 })`. Which index follows ESR?'),
      options: [
        '{ total: 1, status: 1, createdAt: -1 }',
        '{ status: 1, createdAt: -1, total: 1 }',
        '{ createdAt: -1, total: 1, status: 1 }',
        '{ status: 1, total: 1, createdAt: -1 }',
      ],
      answer: 1,
      explanation: t('Equality (status) ثم Sort (createdAt) ثم Range (total).', 'Equality (status), then Sort (createdAt), then Range (total).'),
      difficulty: 'intermediate',
    },
    {
      q: t('Index `{ a: 1, b: 1, c: 1 }`. أنهي query مش هتستفيد منه بكفاءة؟', 'Index `{ a: 1, b: 1, c: 1 }`. Which query cannot use it efficiently?'),
      options: ['find({ a: 1 })', 'find({ a: 1, b: 2 })', 'find({ b: 2, c: 3 })', 'find({ a: 1, b: 2, c: 3 })'],
      answer: 2,
      explanation: t('مفيش prefix: الـ query مابتبدأش بـ `a`.', 'No prefix: the query does not start with `a`.'),
      difficulty: 'beginner',
    },
    {
      q: t('`totalDocsExamined: 0` في explain معناها إيه؟', 'What does `totalDocsExamined: 0` mean in explain?'),
      options: [
        t('الـ query فشلت', 'The query failed'),
        t('Covered query: كل الحقول اتجابت من الـ index', 'A covered query: all fields came from the index'),
        t('الـ collection فاضية دايماً', 'The collection is always empty'),
        t('COLLSCAN', 'COLLSCAN'),
      ],
      answer: 1,
      explanation: t('مافيش FETCH للـ documents لأن الـ index فيه كل اللي محتاجينه.', 'No document FETCH was needed because the index held everything.'),
      difficulty: 'intermediate',
    },
    {
      q: t('عايز الـ sessions تتمسح بعد 30 يوم أوتوماتيك. تستخدم إيه؟', 'You want sessions deleted automatically after 30 days. What do you use?'),
      options: ['Text index', 'TTL index', 'Hashed index', 'Unique index'],
      answer: 1,
      explanation: t('`expireAfterSeconds: 2592000` على حقل تاريخ.', '`expireAfterSeconds: 2592000` on a date field.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صمم indexes لشاشة المنتجات', 'Design indexes for the product listing'),
      difficulty: 'intermediate',
      requirements: [
        t('Query 1: منتجات قسم معين النشطة، مرتبة بالسعر تصاعدي، مع فلتر سعر بين حدين.', 'Query 1: active products in a category, sorted by price ascending, with a price range filter.'),
        t('Query 2: منتجات قسم معين النشطة مرتبة بالأحدث.', 'Query 2: active products in a category sorted by newest.'),
        t('Query 3: البحث بالـ SKU (لازم يبقى unique).', 'Query 3: lookup by SKU (must be unique).'),
        t('قلل عدد الـ indexes وحجمها.', 'Minimize index count and size.'),
      ],
      hints: [
        t('في Query 1 السعر sort و range في نفس الوقت.', 'In Query 1, price is both the sort and the range.'),
        t('استخدم partial index لـ isActive.', 'Use a partial index for isActive.'),
      ],
      solution: {
        lang: 'javascript',
        code: `// Q1: equality categoryIds, sort+range on price (same field, so ESR collapses to E + S/R)
db.products.createIndex(
  { categoryIds: 1, price: 1 },
  { partialFilterExpression: { isActive: true } }
)
// Q2
db.products.createIndex(
  { categoryIds: 1, createdAt: -1 },
  { partialFilterExpression: { isActive: true } }
)
// Q3
db.products.createIndex({ sku: 1 }, { unique: true })

// Queries must include isActive: true to use the partial indexes
db.products.find({ categoryIds: cat, isActive: true, price: { $gte: 100, $lte: 500 } }).sort({ price: 1 })`,
      },
      explanation: t(
        'لما الـ sort والـ range على نفس الحقل، index واحد بيغطيهم من غير SORT في الميموري. الـ partial بيصغر الـ indexes لأن المنتجات المتوقفة مش داخلة. الـ SKU unique بيحمي من التكرار في الداتابيز نفسها.',
        'When sort and range are on the same field, one index serves both without an in-memory SORT. Partial indexes shrink size by excluding inactive products. A unique SKU index enforces uniqueness in the database itself.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح قاعدة ESR وليه الـ range بييجي في الآخر.', 'Explain the ESR rule and why range comes last.'),
      a: t(
        'Equality الأول لأنها بتحصر الـ scan في جزء واحد متصل من الـ index. بعدها Sort لأن جوه الجزء ده المفاتيح مترتبة بحقل الـ sort، فالنتيجة تطلع مترتبة من غير SORT stage. الـ Range في الآخر لأنه لو جه قبل الـ sort، بيفتح كذا جزء من الـ index والترتيب بالـ sort field مش متصل بينهم، فيضطر يرتب في الميموري.',
        'Equality first because it confines the scan to one contiguous slice of the index. Then Sort, because within that slice keys are ordered by the sort field, so results stream out sorted with no SORT stage. Range last, because placing it before the sort opens multiple slices whose sort-field order is not continuous, forcing an in-memory sort.',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إمتى ممكن تكسر القاعدة؟', 'When might you break the rule?')],
    },
    {
      q: t('الـ writes بقت بطيئة بعد ما الفريق ضاف indexes كتير. هتعمل إيه؟', 'Writes got slow after the team added many indexes. What do you do?'),
      a: t(
        'أشوف `$indexStats` وألاقي الـ indexes اللي مش مستخدمة أو اللي هي prefix لـ index تاني (زي `{a}` مع وجود `{a, b}`). أعمل `hideIndex` الأول وأراقب الأداء، وبعدين `dropIndex`. أدمج indexes متشابهة في compound واحد بالـ ESR، وأحول اللي على subset لـ partial.',
        'Check `$indexStats` for unused indexes or ones that are a prefix of another (like `{a}` when `{a, b}` exists). `hideIndex` first and monitor, then `dropIndex`. Merge similar indexes into one ESR compound and turn subset-only ones into partial indexes.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إزاي تضمن إن الإيميل unique حتى مع two requests في نفس اللحظة؟', 'How do you guarantee unique emails even with two simultaneous requests?'),
      a: t(
        'Unique index على الـ email (مع collation case-insensitive أو تخزين lowercase). الـ check في الكود (`findOne` ثم `insert`) فيه race condition. الـ application يمسك error code 11000 ويرجع 409 Conflict.',
        'A unique index on email (with a case-insensitive collation or lowercase storage). A code check (`findOne` then `insert`) has a race condition. The application catches error code 11000 and returns 409 Conflict.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['mongodb-queries', 'mongodb-aggregation', 'mongodb-data-modeling', 'db-design-indexing-strategies', 'db-design-query-optimization'],
  realWorld: [
    t('Indexes بـ ESR لكل شاشة listing في المتجر (قسم + ترتيب + فلتر سعر).', 'ESR indexes for each store listing screen (category + sort + price filter).'),
    t('TTL indexes لمسح الـ OTP codes والـ sessions والـ guest carts.', 'TTL indexes to purge OTP codes, sessions and guest carts.'),
    t('Atlas Performance Advisor بيقترح indexes من الـ slow query log.', 'Atlas Performance Advisor suggests indexes from the slow query log.'),
  ],
};

const lessons: Lesson[] = [indexes];
export default lessons;
