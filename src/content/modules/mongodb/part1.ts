import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * MongoDB module, part 1: fundamentals, CRUD and querying.
 * Running example: "Souq El-Hara", a small Egyptian online store (same story as the SQL module),
 * modelled as documents in the `souq` database.
 */

/* ------------------------------------------------------------------ */
/* Lesson 1: MongoDB fundamentals                                      */
/* ------------------------------------------------------------------ */
const intro: Lesson = {
  id: 'mongodb-intro',
  title: t('مقدمة MongoDB والـ Document model', 'MongoDB Fundamentals and the Document Model'),
  summary: t(
    'يعني إيه NoSQL و MongoDB، الـ documents والـ collections، BSON مقابل JSON، الـ ObjectId، وإزاي تشغله local بـ Docker أو على Atlas.',
    'What NoSQL and MongoDB are, documents and collections, BSON vs JSON, ObjectId, and running it locally with Docker or on Atlas.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  prerequisites: ['db-basics'],
  objectives: [
    t('تشرح الـ document model وتقارنه بالجداول', 'Explain the document model and compare it to tables'),
    t('تفرق بين JSON و BSON وتعرف أنواع BSON المهمة', 'Distinguish JSON from BSON and know the important BSON types'),
    t('تشغل MongoDB local وتتصل بيه بـ mongosh', 'Run MongoDB locally and connect with mongosh'),
    t('تفهم هيكل cluster → database → collection → document', 'Understand the cluster → database → collection → document hierarchy'),
  ],
  sections: [
    sec('what', t('يعني إيه MongoDB؟', 'What is MongoDB?'), [
      p(
        "بص، MongoDB داتابيز **document-oriented**: بدل ما تقسم الطلب على 3 جداول (`orders` و `order_items` و `addresses`) وتعمل JOIN كل مرة، بتخزن الطلب كـ document واحد شبه الـ JSON فيه كل حاجة جواه. زي ما الكاشير بيديك **الفاتورة كاملة في ورقة واحدة** بدل ما يديك ورقة للأصناف وورقة للعنوان.",
        "MongoDB is a **document-oriented** database: instead of splitting an order across 3 tables (`orders`, `order_items`, `addresses`) and joining every time, you store the order as one JSON-like document containing everything. Like a cashier handing you **the whole receipt on one sheet** rather than one sheet for items and another for the address.",
      ),
      code('json', `
        {
          "_id": { "$oid": "6abf7614c3b4a5d6e7f80101" },
          "orderNo": 101,
          "customer": { "id": 1, "name": "Ahmed Hassan", "city": "Cairo" },
          "status": "delivered",
          "items": [
            { "sku": "FUL-01", "name": "Ful Medames Can", "qty": 4, "price": 25 },
            { "sku": "RICE-5", "name": "Basmati Rice 5kg", "qty": 1, "price": 210 }
          ],
          "total": 310,
          "createdAt": { "$date": "2026-10-02T09:15:00Z" }
        }
      `, {
        title: t('طلب كـ document واحد', 'An order as a single document'),
        notes: [
          [2, 'كل document لازم يبقى ليه `_id` unique. لو مبعتوش، الـ driver بيولّد ObjectId.', 'Every document needs a unique `_id`. If you omit it, the driver generates an ObjectId.'],
          [4, '**Embedded document**: بيانات العميل اللي محتاجينها وقت عرض الطلب، محفوظة كـ snapshot.', 'An **embedded document**: the customer data needed to display the order, kept as a snapshot.'],
          ['6-9', '**Array of documents**: الأصناف جوه الطلب نفسه، فمفيش JOIN.', 'An **array of documents**: items live inside the order, so no join is needed.'],
        ],
      }),
      p(
        "\"NoSQL\" مظلة لأنواع كتير: document (MongoDB, Couchbase)، key-value (Redis, DynamoDB)، wide-column (Cassandra)، graph (Neo4j). MongoDB أشهر document store، وبيدعم indexes و aggregation قوية و transactions متعددة الـ documents، فهو مش \"JSON في ملف\" زي ما ناس بتفتكر.",
        "\"NoSQL\" is an umbrella for many kinds: document (MongoDB, Couchbase), key-value (Redis, DynamoDB), wide-column (Cassandra), graph (Neo4j). MongoDB is the most popular document store, with rich indexes, powerful aggregation and multi-document transactions, so it is not \"JSON in a file\" as some assume.",
      ),
    ]),
    sec('vs-sql', t('MongoDB مقابل SQL', 'MongoDB vs SQL'), [
      table(
        ['SQL', 'MongoDB', t('ملاحظة', 'Note')],
        ['Database', 'Database', t('نفس الفكرة', 'Same idea')],
        ['Table', 'Collection', t('مفيش schema إجباري by default', 'No mandatory schema by default')],
        ['Row', 'Document', t('ممكن يبقى متداخل وفيه arrays', 'Can be nested and contain arrays')],
        ['Column', 'Field', t('كل document ممكن يبقى له fields مختلفة', 'Each document may have different fields')],
        ['PRIMARY KEY', '_id', t('إجباري و indexed أوتوماتيك', 'Mandatory and automatically indexed')],
        ['JOIN', t('Embedding أو $lookup', 'Embedding or $lookup'), t('الـ embedding هو الأساس', 'Embedding is the default tool')],
        ['GROUP BY', 'Aggregation pipeline', t('[[mongodb-aggregation]]', '[[mongodb-aggregation]]')],
        ['ALTER TABLE', t('مش محتاج غالباً', 'Usually unnecessary'), t('بس محتاج migrations للداتا القديمة', 'But old data still needs migrating')],
      ),
      h('إمتى MongoDB مناسب؟', 'When does MongoDB fit?'),
      ul(
        ["داتا شكلها hierarchical وبتتقرا كوحدة واحدة: catalog منتجات بـ attributes مختلفة (موبايل ليه RAM، تيشيرت ليه مقاس).", "Hierarchical data read as a unit: a product catalog with varying attributes (a phone has RAM, a t-shirt has a size)."],
        ["Schema بيتغير بسرعة في بداية المنتج.", "A schema that evolves quickly early in a product's life."],
        ["Write throughput عالي و scale أفقي بالـ sharding (logs، events، IoT).", "High write throughput and horizontal scaling via sharding (logs, events, IoT)."],
        ["Stack كله JavaScript (MEAN/MERN): الـ document هو نفس الـ object في الكود.", "An all-JavaScript stack (MEAN/MERN): the document is the same object as in code."],
      ),
      h('وإمتى SQL أحسن؟', 'And when is SQL better?'),
      ul(
        ["علاقات many-to-many كتير و reports ad-hoc بتعمل joins في كل اتجاه (ERP، محاسبة).", "Many many-to-many relationships and ad-hoc reports joining in every direction (ERP, accounting)."],
        ["قواعد integrity صارمة (FKs) لازم الداتابيز نفسها تفرضها.", "Strict integrity rules (FKs) that the database itself must enforce."],
      ),
      info(
        "المقارنة التفصيلية لاختيار الداتابيز في [[db-design-choosing-database]].",
        "The detailed database-selection comparison is in [[db-design-choosing-database]].",
      ),
    ]),
    sec('bson', t('BSON مقابل JSON', 'BSON vs JSON'), [
      p(
        "MongoDB مش بيخزن JSON نصي؛ بيخزن **BSON** (Binary JSON). ده format binary أسرع في الـ parsing، بيخزن طول كل field فالـ engine يقدر يتخطى fields من غير ما يقراها، وفيه **types أكتر** من JSON. الـ JSON عنده number واحد بس، بينما BSON بيفرق بين int و long و double و decimal.",
        "MongoDB does not store textual JSON; it stores **BSON** (Binary JSON). It is a binary format that is faster to parse, stores each field's length so the engine can skip fields without reading them, and has **more types** than JSON. JSON has a single number type, while BSON distinguishes int, long, double and decimal.",
      ),
      table(
        [t('النوع', 'Type'), t('في mongosh', 'In mongosh'), t('استخدامه', 'Use')],
        ['ObjectId', 'ObjectId("6abf7614...")', t('الـ _id الافتراضي (12 byte)', 'Default _id (12 bytes)')],
        ['Date', 'ISODate("2026-10-02T09:15:00Z")', t('تواريخ بالـ UTC بالملي ثانية', 'UTC dates with millisecond precision')],
        ['Int32 / Int64', 'NumberInt(5) / NumberLong(5)', t('أعداد صحيحة', 'Integers')],
        ['Double', '25.5', t('الـ default للأرقام في JS', 'The default for JS numbers')],
        ['Decimal128', 'NumberDecimal("19.99")', t('فلوس من غير أخطاء floating point', 'Money without floating-point errors')],
        ['Binary', 'BinData(...)', t('بيانات خام، UUIDs', 'Raw bytes, UUIDs')],
        ['Array / Object', '[ ], { }', t('Arrays و documents متداخلة', 'Arrays and nested documents')],
      ),
      code('javascript', `
        const id = ObjectId("6abf7614c3b4a5d6e7f80101");
        id.getTimestamp();

        0.1 + 0.2;                                        // JS double
        NumberDecimal("0.1").toString();                  // exact decimal
      `, {
        notes: [
          [2, 'أول 4 bytes في الـ ObjectId هي وقت الإنشاء بالثواني، فتقدر تعرف الـ document اتعمل إمتى وترتب بالـ _id تقريباً حسب الوقت.', 'The first 4 bytes of an ObjectId are the creation time in seconds, so you can tell when a document was created and sort by _id roughly by time.'],
          [4, 'الـ double بيدّي 0.30000000000000004؛ عشان كده الفلوس تتخزن Decimal128 أو بالقروش كـ integer.', 'A double yields 0.30000000000000004; store money as Decimal128 or as integer piastres.'],
        ],
        output: `
          ISODate("2026-10-02T09:15:00.000Z")
          0.30000000000000004
          0.1
        `,
      }),
      warn(
        "حجم الـ document الواحد أقصاه **16 MB**. لو array ممكن تكبر من غير حد (comments على بوست مشهور، logs)، ماتعملهاش embed. هنتكلم عن ده في [[mongodb-data-modeling]].",
        "A single document is capped at **16 MB**. If an array can grow without bound (comments on a viral post, logs), do not embed it. More on this in [[mongodb-data-modeling]].",
      ),
    ]),
    sec('setup', t('التشغيل: Docker و Atlas', 'Setup: Docker and Atlas'), [
      code('bash', `
        # Local MongoDB with Docker
        docker run -d --name mongo -p 27017:27017 \\
          -e MONGO_INITDB_ROOT_USERNAME=admin \\
          -e MONGO_INITDB_ROOT_PASSWORD=secret \\
          -v mongo-data:/data/db \\
          mongo:8

        # Open the shell
        docker exec -it mongo mongosh -u admin -p secret
      `, {
        notes: [
          [2, '27017 هو الـ port الافتراضي.', '27017 is the default port.'],
          [5, 'الـ volume عشان الداتا متضيعش لما الـ container يتمسح.', 'The volume keeps data when the container is removed.'],
        ],
      }),
      p(
        "**MongoDB Atlas** هو الخدمة المُدارة من MongoDB نفسها على AWS و GCP و Azure. فيه free tier (M0) كويس للتعلم. بتعمل cluster، تضيف database user، تسمح بالـ IP بتاعك في الـ Network Access، وتاخد connection string:",
        "**MongoDB Atlas** is MongoDB's own managed service on AWS, GCP and Azure. Its free tier (M0) is fine for learning. You create a cluster, add a database user, allow your IP under Network Access, and copy the connection string:",
      ),
      code('bash', `
        # .env  (never commit this file)
        MONGODB_URI="mongodb+srv://appUser:<password>@cluster0.abcde.mongodb.net/souq?retryWrites=true&w=majority"
      `, {
        notes: [[2, '`mongodb+srv` بيستخدم DNS عشان يجيب أسماء كل الـ servers في الـ replica set. `souq` هو اسم الـ database الافتراضي.', '`mongodb+srv` uses DNS to discover all replica-set members. `souq` is the default database name.']],
      }),
      tip(
        "MongoDB Compass هو GUI رسمي مجاني تتصفح بيه الداتا، تشوف الـ indexes، وتبني aggregation pipelines بالسحب. مفيد جداً وإنت بتتعلم.",
        "MongoDB Compass is the free official GUI for browsing data, inspecting indexes and building aggregation pipelines visually. Very helpful while learning.",
      ),
    ]),
    sec('structure', t('الهيكل وأول أوامر', 'Structure and first commands'), [
      diagram(`
        flowchart TB
          C["Cluster / replica set"] --> D1["Database: souq"]
          C --> D2["Database: admin"]
          D1 --> COL1["Collection: products"]
          D1 --> COL2["Collection: orders"]
          D1 --> COL3["Collection: users"]
          COL1 --> DOC1["Document { _id, name, price, ... }"]
          COL1 --> DOC2["Document { _id, name, specs, ... }"]
      `),
      code('javascript', `
        use souq                                  // switch (created lazily on first write)
        db.products.insertOne({ name: "Electric Kettle", price: 850, stock: 12 })
        show collections
        db.products.findOne()
        db.products.countDocuments()
      `, {
        notes: [
          [1, 'الـ database والـ collection مش بيتعملوا فعلياً غير لما تكتب أول document.', 'The database and collection only materialize on the first write.'],
        ],
        output: `
          switched to db souq
          { acknowledged: true, insertedId: ObjectId('6750b0...') }
          products
          { _id: ObjectId('6750b0...'), name: 'Electric Kettle', price: 850, stock: 12 }
          1
        `,
      }),
      h('الـ Schema المرن مش معناه مفيش schema', 'Flexible schema does not mean no schema'),
      p(
        "الـ schema في MongoDB موجود، بس في **الكود** بدل الداتابيز. لو كل developer كتب `price` بشكل (رقم مرة ونص مرة) الداتا هتبوظ. عشان كده إما تستخدم **schema validation** في الـ collection نفسها، أو Mongoose في التطبيق ([[mongodb-mongoose-basics]])، أو الاتنين.",
        "MongoDB has a schema; it just lives in **code** instead of the database. If every developer writes `price` differently (a number here, a string there), data rots. So use **schema validation** on the collection, Mongoose in the app ([[mongodb-mongoose-basics]]), or both.",
      ),
      code('javascript', `
        db.createCollection("products", {
          validator: {
            $jsonSchema: {
              bsonType: "object",
              required: ["name", "price"],
              properties: {
                name:  { bsonType: "string", minLength: 2 },
                price: { bsonType: ["double", "int", "decimal"], minimum: 0 },
                stock: { bsonType: "int", minimum: 0 }
              }
            }
          },
          validationAction: "error"
        })

        db.products.insertOne({ name: "Blender", price: "1500" })
      `, {
        notes: [
          [14, '`error` بيرفض الكتابة؛ `warn` بيسجل في الـ log بس (مفيد وإنت بتضيف validation على داتا قديمة).', '`error` rejects the write; `warn` only logs (useful when adding validation to legacy data).'],
          [17, 'السعر نص فالـ insert بيترفض.', 'Price is a string, so the insert is rejected.'],
        ],
        output: `MongoServerError: Document failed validation`,
      }),
      mistake(
        "تفتكر إن \"schemaless\" معناه تحط أي حاجة. النتيجة بعد سنة: نص الـ documents فيها `createdAt` ونصها `created_at`، وكل query لازم تتعامل مع الحالتين.",
        "Believing \"schemaless\" means anything goes. A year later half the documents have `createdAt` and half `created_at`, and every query must handle both.",
      ),
      best(
        "صمم الـ documents حسب **إزاي التطبيق بيقرا الداتا**، مش حسب شكل الـ entities. ده أهم فرق في طريقة التفكير بين SQL و MongoDB.",
        "Design documents around **how the application reads data**, not around the shape of entities. That is the biggest mindset shift from SQL to MongoDB.",
      ),
      version(
        "الأمثلة هنا على MongoDB 7/8 و mongosh (الـ shell القديم `mongo` اتشال من 6.0).",
        "Examples target MongoDB 7/8 and mongosh (the legacy `mongo` shell was removed in 6.0).",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه المقابل للـ row في MongoDB؟', 'What corresponds to a row in MongoDB?'),
      options: ['Collection', 'Document', 'Field', 'Cluster'],
      answer: 1,
      explanation: t('الـ collection = table، الـ document = row، الـ field = column.', 'Collection = table, document = row, field = column.'),
      difficulty: 'beginner',
    },
    {
      q: t('تخزن سعر المنتج بأنهي BSON type عشان تتجنب أخطاء الحساب؟', 'Which BSON type stores prices without rounding errors?'),
      options: ['Double', 'String', 'Decimal128', 'Int32'],
      answer: 2,
      explanation: t('Decimal128 دقيق للأرقام العشرية؛ أو خزن القروش كـ integer.', 'Decimal128 is exact for decimals; alternatively store piastres as integers.'),
      difficulty: 'beginner',
    },
    {
      q: t('أقصى حجم للـ document الواحد؟', 'Maximum size of a single document?'),
      options: ['1 MB', '16 MB', '64 MB', t('مفيش حد', 'Unlimited')],
      answer: 1,
      explanation: t('16 MB، وده سبب إنك متعملش embed لـ arrays بتكبر من غير حد.', '16 MB, which is why unbounded arrays should not be embedded.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه اللي جوه أول 4 bytes من الـ ObjectId؟', 'What is stored in the first 4 bytes of an ObjectId?'),
      options: [t('رقم عشوائي', 'A random number'), t('Timestamp بالثواني', 'A timestamp in seconds'), t('اسم الـ collection', 'The collection name'), t('IP الـ server', 'The server IP')],
      answer: 1,
      explanation: t('عشان كده `getTimestamp()` شغالة والـ ObjectIds مترتبة تقريباً بالوقت.', 'Hence `getTimestamp()` works and ObjectIds are roughly time-ordered.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Collection منتجات بـ validation', 'A validated products collection'),
      difficulty: 'beginner',
      requirements: [
        t('اعمل collection `products` فيها validation: `name` نص إجباري، `price` رقم >= 0 إجباري، `category` واحد من Grocery أو Appliances أو Gifts.', 'Create a `products` collection with validation: required string `name`, required number `price` >= 0, `category` one of Grocery, Appliances or Gifts.'),
        t('ضيف 3 منتجات صح وجرب واحد غلط.', 'Insert 3 valid products and try one invalid.'),
      ],
      hints: [t('استخدم `enum` جوه `$jsonSchema`.', 'Use `enum` inside `$jsonSchema`.')],
      solution: {
        lang: 'javascript',
        code: `db.createCollection("products", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["name", "price"],
    properties: {
      name: { bsonType: "string" },
      price: { bsonType: ["int", "double", "decimal"], minimum: 0 },
      category: { enum: ["Grocery", "Appliances", "Gifts"] }
    }
  } }
});

db.products.insertMany([
  { name: "Ful Medames Can", price: 25, category: "Grocery" },
  { name: "Blender", price: 1500, category: "Appliances" },
  { name: "Gift Card", price: 500, category: "Gifts" }
]);

db.products.insertOne({ name: "Phone", price: -1, category: "Mobiles" }); // fails`,
      },
      explanation: t(
        'الـ validation بيتطبق على كل insert و update. المنتج الأخير بيفشل مرتين: سعر سالب وقسم مش في الـ enum.',
        'Validation applies to every insert and update. The last product fails twice: negative price and a category outside the enum.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين JSON و BSON؟', 'What is the difference between JSON and BSON?'),
      a: t(
        'JSON format نصي للتبادل. BSON هو التمثيل الـ binary اللي MongoDB بيخزن بيه: أسرع في الـ traversal لأنه بيخزن أطوال الـ fields، وفيه types إضافية زي ObjectId و Date و Decimal128 و Int32/Int64 و Binary. التمن إنه أحياناً أكبر شوية في الحجم.',
        'JSON is a textual interchange format. BSON is the binary representation MongoDB stores: faster to traverse because field lengths are stored, and it adds types such as ObjectId, Date, Decimal128, Int32/Int64 and Binary. The trade-off is that it can be slightly larger.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('إمتى تختار MongoDB بدل PostgreSQL؟', 'When would you choose MongoDB over PostgreSQL?'),
      a: t(
        'لما الداتا بتتقرا كوحدة hierarchical، الـ schema بيتغير كتير أو بيختلف من document للتاني (catalog بـ attributes مختلفة)، أو محتاج scale أفقي بالـ sharding بشكل native. ولو التطبيق محتاج joins كتير و reports ad-hoc و integrity صارمة، بختار PostgreSQL. وبوضح إن PostgreSQL بـ JSONB بيغطي حالات hybrid كتير.',
        'When data is read as a hierarchical unit, the schema changes often or varies per document (a catalog with varying attributes), or native horizontal scaling via sharding is needed. If the app needs many joins, ad-hoc reporting and strict integrity, I pick PostgreSQL. I would also note that PostgreSQL with JSONB covers many hybrid cases.',
      ),
      level: 'mid',
      kind: 'concept',
      mistakes: [t('القول إن MongoDB \"أسرع\" بشكل مطلق أو إنه مفيهوش transactions.', 'Claiming MongoDB is \"faster\" in absolute terms or that it lacks transactions.')],
    },
  ],
  related: ['mongodb-crud', 'mongodb-data-modeling', 'db-basics', 'sql'],
  realWorld: [
    t('Catalogs المنتجات في المتاجر الكبيرة، حيث كل category ليها attributes مختلفة.', 'Product catalogs in large stores, where each category has different attributes.'),
    t('Content management و user profiles و event logging في تطبيقات MERN/MEAN.', 'Content management, user profiles and event logging in MERN/MEAN apps.'),
  ],
};

/* Sample `products` collection used by lessons 2 and 3 */
const PRODUCTS = `
  db.products.insertMany([
    { _id: 1, name: "Ful Medames Can",  category: "Grocery",    price: 25,   stock: 120, tags: ["canned", "breakfast"] },
    { _id: 2, name: "Basmati Rice 5kg", category: "Grocery",    price: 210,  stock: 40,  tags: ["rice"] },
    { _id: 3, name: "Koshary Mix",      category: "Grocery",    price: 45.5, stock: 0,   tags: ["egyptian", "pasta"] },
    { _id: 4, name: "Electric Kettle",  category: "Appliances", price: 850,  stock: 12,  tags: ["kitchen"], specs: { watts: 2200, capacityL: 1.7 } },
    { _id: 5, name: "Blender",          category: "Appliances", price: 1500, stock: 5,   tags: ["kitchen"], specs: { watts: 600 } },
    { _id: 6, name: "Gift Card",                                price: 500,  stock: 999 }
  ])
`;

/* ------------------------------------------------------------------ */
/* Lesson 2: CRUD                                                      */
/* ------------------------------------------------------------------ */
const crud: Lesson = {
  id: 'mongodb-crud',
  title: t('عمليات الـ CRUD', 'CRUD Operations'),
  summary: t(
    'insertOne و insertMany و find و findOne و updateOne و updateMany و replaceOne و deleteOne و deleteMany، الـ update operators، الـ upsert، و bulkWrite من mongosh ومن Node.js driver.',
    'insertOne, insertMany, find, findOne, updateOne, updateMany, replaceOne, deleteOne and deleteMany, update operators, upserts and bulkWrite from mongosh and the Node.js driver.',
  ),
  difficulty: 'beginner',
  minutes: 20,
  prerequisites: ['mongodb-intro'],
  objectives: [
    t('تضيف documents وتفهم الـ ordered inserts', 'Insert documents and understand ordered inserts'),
    t('تعدل بـ $set و $inc و $push و $pull و $unset بدل ما تستبدل الـ document', 'Update with $set, $inc, $push, $pull and $unset instead of replacing documents'),
    t('تفرق بين updateOne و replaceOne و findOneAndUpdate', 'Distinguish updateOne, replaceOne and findOneAndUpdate'),
    t('تستخدم الـ Node.js driver بشكل صحيح', 'Use the Node.js driver correctly'),
  ],
  sections: [
    sec('create', t('Create: insertOne و insertMany', 'Create: insertOne and insertMany'), [
      code('javascript', PRODUCTS, {
        title: t('الداتا اللي هنشتغل عليها', 'The sample data'),
        output: `{ acknowledged: true, insertedIds: { '0': 1, '1': 2, '2': 3, '3': 4, '4': 5, '5': 6 } }`,
      }),
      p(
        "لاحظ إن الـ Gift Card ملهاش `category` ولا `tags`، والأجهزة بس اللي ليها `specs`. ده عادي جداً في MongoDB. هنا حطينا `_id` أرقام عشان الأمثلة تبقى مقروءة؛ في الحقيقة سيب الـ driver يولّد ObjectId.",
        "Notice that the Gift Card has no `category` or `tags`, and only appliances have `specs`. That is perfectly normal in MongoDB. We used numeric `_id`s for readable examples; in practice let the driver generate ObjectIds.",
      ),
      code('javascript', `
        db.products.insertMany(
          [ { _id: 7, name: "Tea 100 bags", price: 60 },
            { _id: 1, name: "Duplicate!",   price: 1 },
            { _id: 8, name: "Sugar 1kg",    price: 35 } ],
          { ordered: false }
        )
      `, {
        notes: [
          [3, '`_id: 1` موجود قبل كده فده duplicate key error.', '`_id: 1` already exists, so this raises a duplicate key error.'],
          [5, 'مع `ordered: false` الـ driver بيكمل باقي الـ documents (8 بتتضاف). مع الـ default `true` كان هيقف عند الغلطة و 8 مكانتش هتتضاف.', 'With `ordered: false` the rest continue (8 is inserted). With the default `true` it would stop at the error and 8 would not be inserted.'],
        ],
        output: `
          MongoBulkWriteError: E11000 duplicate key error collection: souq.products index: _id_ dup key: { _id: 1 }
          Result: { insertedCount: 2, ... }
        `,
      }),
    ]),
    sec('read', t('Read: find و findOne', 'Read: find and findOne'), [
      code('javascript', `
        db.products.findOne({ _id: 4 })
        db.products.find({ category: "Appliances" })
        db.products.find({ "specs.watts": 2200 })
        db.products.find({ tags: "kitchen" })
        db.products.find({}, { name: 1, price: 1, _id: 0 }).limit(2)
      `, {
        notes: [
          [1, '`findOne` بيرجع document أو `null`.', '`findOne` returns a document or `null`.'],
          [2, '`find` بيرجع **cursor** مش array. mongosh بيعرض أول 20 ويقولك اكتب `it` للباقي.', '`find` returns a **cursor**, not an array. mongosh shows the first 20 and asks you to type `it` for more.'],
          [3, '**Dot notation** للوصول لـ field متداخل. لازم الـ quotes.', '**Dot notation** reaches nested fields. Quotes are required.'],
          [4, 'لما الـ field يبقى array، المساواة بتدور **جوه** الـ array. ده بيرجع الغلاية والخلاط.', 'When the field is an array, equality matches **any element**. This returns the kettle and the blender.'],
          [5, 'التاني هو الـ **projection**: الـ fields اللي ترجع. التفاصيل في [[mongodb-queries]].', 'The second argument is the **projection**: which fields to return. Details in [[mongodb-queries]].'],
        ],
        output: `
          [ { name: 'Ful Medames Can', price: 25 }, { name: 'Basmati Rice 5kg', price: 210 } ]
        `,
      }),
    ]),
    sec('update', t('Update: الـ operators هم السر', 'Update: operators are the key'), [
      p(
        "أكبر غلطة للمبتدئين: يجيبوا الـ document، يعدلوه في JS، ويرجعوه كله. ده بطيء وبيسبب **lost updates** لو اتنين بيعدلوا في نفس الوقت. الصح: تقول للداتابيز **إيه اللي يتغير** بالـ operators، والتعديل بيحصل atomic على الـ document.",
        "The biggest beginner mistake: fetch the document, modify it in JS and write the whole thing back. It is slow and causes **lost updates** when two users edit concurrently. The right way: tell the database **what changes** with operators, and the change is applied atomically to the document.",
      ),
      code('javascript', `
        db.products.updateOne(
          { _id: 4 },
          {
            $set:  { price: 799, "specs.color": "black" },
            $inc:  { stock: -1 },
            $push: { tags: "sale" },
            $currentDate: { updatedAt: true }
          }
        )
        db.products.findOne({ _id: 4 }, { price: 1, stock: 1, tags: 1, specs: 1 })
      `, {
        notes: [
          [2, 'الـ filter: أنهي document.', 'The filter: which document.'],
          [4, '`$set` بيحط قيمة. بالـ dot notation بيضيف field جوه `specs` من غير ما يمسح الباقي.', '`$set` assigns a value. With dot notation it adds a field inside `specs` without wiping the rest.'],
          [5, '`$inc` بيزود أو ينقص atomically. مثالي للمخزون والعدادات.', '`$inc` increments or decrements atomically. Ideal for stock and counters.'],
          [6, '`$push` بيضيف عنصر للـ array. `$addToSet` بيضيف بس لو مش موجود.', '`$push` appends to an array. `$addToSet` adds only if absent.'],
        ],
        output: `
          { acknowledged: true, matchedCount: 1, modifiedCount: 1 }
          { _id: 4, price: 799, stock: 11, tags: [ 'kitchen', 'sale' ],
            specs: { watts: 2200, capacityL: 1.7, color: 'black' } }
        `,
      }),
      table(
        ['Operator', t('بيعمل إيه', 'What it does'), t('مثال', 'Example')],
        ['$set / $unset', t('يحط / يشيل field', 'Set / remove a field'), '{ $unset: { discount: "" } }'],
        ['$inc / $mul', t('يزود / يضرب', 'Increment / multiply'), '{ $mul: { price: 1.1 } }'],
        ['$min / $max', t('يحدّث لو القيمة الجديدة أقل/أكبر', 'Update only if lower/higher'), '{ $min: { lowestPrice: 20 } }'],
        ['$push / $addToSet', t('يضيف للـ array', 'Append to an array'), '{ $addToSet: { tags: "new" } }'],
        ['$pull', t('يشيل عناصر مطابقة', 'Remove matching elements'), '{ $pull: { tags: "sale" } }'],
        ['$rename', t('يغير اسم field', 'Rename a field'), '{ $rename: { qty: "quantity" } }'],
        ['$', t('يعدل أول عنصر array طابق الـ filter', 'Update the first matched array element'), '{ $set: { "items.$.qty": 3 } }'],
      ),
      code('javascript', `
        // Update many: 10% discount on all kitchen products
        db.products.updateMany({ tags: "kitchen" }, { $mul: { price: 0.9 } })

        // Upsert: create if missing
        db.inventory_counters.updateOne(
          { _id: "daily-2026-11-30" },
          { $inc: { orders: 1 }, $setOnInsert: { createdAt: new Date() } },
          { upsert: true }
        )

        // Safe stock decrement: only if enough stock
        db.products.updateOne({ _id: 5, stock: { $gte: 2 } }, { $inc: { stock: -2 } })
      `, {
        notes: [
          [8, '`$setOnInsert` بيتنفذ بس لو الـ upsert عمل insert، مش في كل update.', '`$setOnInsert` only runs when the upsert inserts, not on every update.'],
          [12, 'الشرط والتعديل في عملية واحدة atomic. لو `matchedCount` = 0 يبقى المخزون مش كفاية. ده بديل الـ `UPDATE ... WHERE stock >= 2` في SQL.', 'Condition and change in one atomic operation. `matchedCount` 0 means insufficient stock. The equivalent of SQL `UPDATE ... WHERE stock >= 2`.'],
        ],
      }),
      h('replaceOne و findOneAndUpdate', 'replaceOne and findOneAndUpdate'),
      code('javascript', `
        db.products.replaceOne({ _id: 6 }, { name: "Gift Card 500", price: 500, stock: 999, category: "Gifts" })

        db.products.findOneAndUpdate(
          { _id: 5 },
          { $inc: { stock: -1 } },
          { returnDocument: "after", projection: { stock: 1 } }
        )
      `, {
        notes: [
          [1, '`replaceOne` بيستبدل الـ document **كله** (ماعدا `_id`). أي field مش مكتوب بيتمسح.', '`replaceOne` replaces the **whole** document (except `_id`). Any omitted field is gone.'],
          [6, '`findOneAndUpdate` بيعدل ويرجع الـ document في نفس العملية. `after` = بعد التعديل.', '`findOneAndUpdate` modifies and returns the document in one operation. `after` = post-update.'],
        ],
        output: `{ _id: 5, stock: 2 }`,
      }),
      mistake(
        "`db.products.updateOne({ _id: 4 }, { price: 799 })` من غير `$set`. في mongosh الحديث بيدي error، بس `replaceOne` بنفس الشكل هيمسح كل الـ fields التانية من غير ما يقولك.",
        "`db.products.updateOne({ _id: 4 }, { price: 799 })` without `$set`. Modern mongosh errors out, but `replaceOne` with the same shape silently wipes every other field.",
      ),
    ]),
    sec('delete', t('Delete', 'Delete'), [
      code('javascript', `
        db.products.deleteOne({ _id: 8 })
        db.products.deleteMany({ stock: 0 })
        db.products.deleteMany({})          // deletes EVERYTHING in the collection
      `, {
        output: `
          { acknowledged: true, deletedCount: 1 }
          { acknowledged: true, deletedCount: 1 }
        `,
        notes: [[3, 'filter فاضي = كل الـ documents. زي `DELETE FROM products` من غير WHERE. `drop()` أسرع لو عايز تمسح الـ collection والـ indexes.', 'An empty filter matches all documents, like `DELETE FROM products` without WHERE. `drop()` is faster if you want the collection and its indexes gone.']],
      }),
      warn(
        "قبل أي `updateMany` أو `deleteMany` على production، شغل نفس الـ filter بـ `countDocuments()` الأول وشوف العدد منطقي.",
        "Before any `updateMany` or `deleteMany` in production, run the same filter with `countDocuments()` and check the count makes sense.",
      ),
      tip(
        "كتير من التطبيقات بتعمل **soft delete** (`deletedAt: Date`) بدل المسح الفعلي، وبتعمل TTL index يمسح بعد 30 يوم. شوف [[mongodb-indexes]].",
        "Many apps **soft delete** (`deletedAt: Date`) instead of deleting, plus a TTL index that purges after 30 days. See [[mongodb-indexes]].",
      ),
    ]),
    sec('node-driver', t('من Node.js بالـ official driver', 'From Node.js with the official driver'), [
      code('typescript', `
        import { MongoClient, ObjectId } from 'mongodb';

        const client = new MongoClient(process.env.MONGODB_URI!);
        await client.connect();
        const db = client.db('souq');
        const products = db.collection<{ name: string; price: number; stock: number }>('products');

        const { insertedId } = await products.insertOne({ name: 'Tea 100 bags', price: 60, stock: 30 });
        const tea = await products.findOne({ _id: insertedId });

        const res = await products.updateOne(
          { _id: new ObjectId(req.params.id), stock: { $gte: 1 } },
          { $inc: { stock: -1 } },
        );
        if (res.matchedCount === 0) throw new Error('OUT_OF_STOCK');

        const cheap = await products.find({ price: { $lt: 100 } }).sort({ price: 1 }).toArray();
      `, {
        notes: [
          [3, 'اعمل `MongoClient` **مرة واحدة** وقت تشغيل التطبيق وأعد استخدامه. هو جواه connection pool.', 'Create the `MongoClient` **once** at startup and reuse it. It contains a connection pool.'],
          [12, 'الـ `_id` اللي جاي من الـ URL نص؛ لازم تحوله لـ `ObjectId` وإلا مش هيلاقي حاجة. ولو النص مش valid الـ constructor بيرمي error فاعمل validation الأول.', 'The `_id` from the URL is a string; convert it to `ObjectId` or nothing matches. An invalid string throws, so validate first.'],
          [17, '`toArray()` بيحمل كل النتايج في الذاكرة. للنتايج الكبيرة استخدم `for await (const doc of cursor)`.', '`toArray()` loads all results into memory. For large results iterate with `for await (const doc of cursor)`.'],
        ],
      }),
      code('typescript', `
        // bulkWrite: many different operations in one round trip
        await products.bulkWrite([
          { updateOne: { filter: { _id: 1 }, update: { $inc: { stock: -4 } } } },
          { updateOne: { filter: { _id: 2 }, update: { $inc: { stock: -1 } } } },
          { deleteOne: { filter: { _id: 7 } } },
        ], { ordered: false });
      `, {
        notes: [[2, 'round trip واحد للـ server بدل 3. مفيد في الـ imports والـ sync jobs.', 'One round trip instead of three. Useful in imports and sync jobs.']],
      }),
      mistake(
        "إنك تعمل `new MongoClient()` و `connect()` جوه كل request handler. هتفتح آلاف الـ connections وتوصل لحد الـ server. في serverless خزن الـ client في متغير global بره الـ handler.",
        "Creating `new MongoClient()` and calling `connect()` inside every request handler. You will open thousands of connections and hit the server limit. In serverless, cache the client in a global outside the handler.",
      ),
      best(
        "استخدم الـ operators دايماً، ارجع بس الـ fields اللي محتاجها، واتأكد من `matchedCount` و `modifiedCount` بدل ما تفترض إن العملية نجحت.",
        "Always use operators, return only the fields you need, and check `matchedCount` and `modifiedCount` rather than assuming success.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`replaceOne({ _id: 1 }, { price: 30 })` بيعمل إيه في باقي الـ fields؟', 'What does `replaceOne({ _id: 1 }, { price: 30 })` do to the other fields?'),
      options: [t('بيسيبها', 'Keeps them'), t('بيمسحها كلها ماعدا _id', 'Removes all except _id'), t('Error', 'Errors'), t('بيضيف price بس', 'Only adds price')],
      answer: 1,
      explanation: t('replace = استبدال كامل. للتعديل الجزئي استخدم updateOne مع $set.', 'Replace means full replacement. For partial changes use updateOne with $set.'),
      difficulty: 'beginner',
    },
    {
      q: t('إزاي تنقص المخزون بأمان بس لو فيه كمية كفاية؟', 'How do you safely decrement stock only if enough remains?'),
      options: [t('find وبعدين update', 'find then update'), t('updateOne({ _id, stock: { $gte: n } }, { $inc: { stock: -n } })', 'updateOne({ _id, stock: { $gte: n } }, { $inc: { stock: -n } })'), t('replaceOne', 'replaceOne'), t('deleteOne', 'deleteOne')],
      answer: 1,
      explanation: t('الشرط والتعديل atomic في عملية واحدة.', 'Condition and change are atomic in a single operation.'),
      difficulty: 'intermediate',
    },
    {
      q: t('مع `insertMany` و `ordered: true` (الـ default) والـ document التاني فيه error؟', 'With `insertMany` and `ordered: true` (default), the second document errors. Then?'),
      options: [t('كله بيترفض', 'Everything is rejected'), t('الأول بيتضاف والباقي لأ', 'The first is inserted, the rest are not'), t('كله بيتضاف ماعدا التاني', 'All but the second are inserted'), t('بيعمل retry', 'It retries')],
      answer: 1,
      explanation: t('بيقف عند أول error. ومفيش rollback للي اتضاف إلا جوه transaction.', 'It stops at the first error. Already inserted documents are not rolled back unless inside a transaction.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('سلة مشتريات بالـ operators', 'A shopping cart with operators'),
      difficulty: 'intermediate',
      requirements: [
        t('Collection `carts` فيها `{ _id: userId, items: [{ productId, qty }] }`.', 'A `carts` collection with `{ _id: userId, items: [{ productId, qty }] }`.'),
        t('اكتب: إضافة منتج جديد، زيادة الكمية لو موجود، وشيل منتج.', 'Write: add a new product, increase quantity if present, and remove a product.'),
      ],
      hints: [t('جرب الـ update بشرط `items.productId` مع `$inc` و `items.$.qty`، ولو `matchedCount` 0 اعمل `$push`.', 'Try an update filtered on `items.productId` with `$inc` on `items.$.qty`; if `matchedCount` is 0, `$push`.')],
      solution: {
        lang: 'javascript',
        code: `async function addToCart(carts, userId, productId, qty) {
  const r = await carts.updateOne(
    { _id: userId, "items.productId": productId },
    { $inc: { "items.$.qty": qty } }
  );
  if (r.matchedCount === 0) {
    await carts.updateOne(
      { _id: userId, "items.productId": { $ne: productId } },
      { $push: { items: { productId, qty } } },
      { upsert: true }
    );
  }
}

async function removeFromCart(carts, userId, productId) {
  await carts.updateOne({ _id: userId }, { $pull: { items: { productId } } });
}`,
      },
      explanation: t(
        'المحاولة الأولى بتزود الكمية لو المنتج موجود باستخدام الـ positional `$`. لو مش موجود بنعمل `$push`، والشرط `$ne` بيمنع إضافة مكررة لو request تاني سبقنا. الـ upsert بيعمل السلة لو مش موجودة.',
        'The first attempt increments quantity via positional `$` if the product exists. Otherwise we `$push`, and the `$ne` guard prevents a duplicate if a concurrent request got there first. The upsert creates the cart if missing.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تتجنب الـ lost update في MongoDB؟', 'How do you avoid lost updates in MongoDB?'),
      a: t(
        'العمليات على document واحد atomic، فبستخدم update operators (`$inc`، `$set` على fields محددة، `$push`) بدل read-modify-write. لو محتاج logic في الكود بين القراية والكتابة، بعمل optimistic concurrency: field `version` وأعمل update بشرط `version` القديم وأزوده، ولو `matchedCount` = 0 أعيد المحاولة. Mongoose عنده `optimisticConcurrency` للموضوع ده.',
        'Single-document operations are atomic, so I use update operators (`$inc`, targeted `$set`, `$push`) instead of read-modify-write. When code logic must sit between read and write, I use optimistic concurrency: a `version` field, update conditioned on the old version and increment it; if `matchedCount` is 0, retry. Mongoose offers `optimisticConcurrency` for this.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('الفرق بين updateOne و findOneAndUpdate؟', 'Difference between updateOne and findOneAndUpdate?'),
      a: t(
        '`updateOne` بيرجع counts بس (matched/modified). `findOneAndUpdate` بيرجع الـ document نفسه قبل أو بعد التعديل في نفس العملية atomic، مفيد لـ counters (رقم فاتورة جديد) أو لما تحتاج الحالة الجديدة من غير query تانية.',
        '`updateOne` returns only counts (matched/modified). `findOneAndUpdate` atomically returns the document itself before or after the change, useful for counters (next invoice number) or when you need the new state without another query.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['mongodb-intro', 'mongodb-queries', 'mongodb-transactions-atomicity', 'sql-modifying-data'],
  realWorld: [
    t('عدادات المشاهدات واللايكات بـ `$inc`، والـ tags بـ `$addToSet`.', 'View and like counters with `$inc`, tags with `$addToSet`.'),
    t('الـ imports الضخمة للمنتجات من ملفات CSV بـ `bulkWrite` و `ordered: false`.', 'Large product imports from CSV files with `bulkWrite` and `ordered: false`.'),
  ],
};

const lessons: Lesson[] = [intro, crud];
export default lessons;
