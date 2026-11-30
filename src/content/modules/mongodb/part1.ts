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

const lessons: Lesson[] = [intro];
export default lessons;
