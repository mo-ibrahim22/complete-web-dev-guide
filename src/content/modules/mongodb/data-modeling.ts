import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * MongoDB module: data modeling (embedding vs referencing, relationship shapes, schema patterns).
 * Running example: "Souq El-Hara" online store.
 */
const dataModeling: Lesson = {
  id: 'mongodb-data-modeling',
  title: t('الـ Data Modeling في MongoDB: Embed ولا Reference؟', 'MongoDB Data Modeling: Embed or Reference?'),
  summary: t(
    'إزاي تصمم الـ documents حسب الـ access patterns: embedding مقابل references، علاقات 1-1 و 1-many و many-many، والـ denormalization والـ patterns المشهورة.',
    'How to shape documents around access patterns: embedding vs references, 1-1, 1-many and many-many relationships, denormalization and the well-known schema patterns.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  prerequisites: ['mongodb-queries'],
  objectives: [
    t('تبدأ التصميم من الـ queries مش من الـ entities', 'Start the design from queries, not from entities'),
    t('تختار بين embedding و referencing بقواعد واضحة', 'Choose between embedding and referencing with clear rules'),
    t('تصمم علاقات 1-1 و 1-few و 1-many و 1-squillions و many-many', 'Model 1-1, 1-few, 1-many, 1-squillions and many-many relationships'),
    t('تستخدم الـ denormalization بوعي وتعرف تحافظ على الـ consistency', 'Use denormalization deliberately and keep it consistent'),
    t('تطبق patterns زي Extended Reference و Subset و Bucket و Computed و Schema Versioning', 'Apply patterns such as Extended Reference, Subset, Bucket, Computed and Schema Versioning'),
    t('تفرض قواعد بـ JSON Schema validation على الـ collection', 'Enforce rules with collection-level JSON Schema validation'),
  ],
  sections: [
    sec('mindset', t('طريقة التفكير: الـ queries الأول', 'The mindset: queries first'), [
      p(
        "في SQL بتبدأ من الـ entities وتعمل normalization لحد الـ 3NF، وبعدين أي query بتعملها بالـ JOINs. في MongoDB الموضوع معكوس: **الداتا اللي بتتقرا مع بعض تتخزن مع بعض**. يعني قبل ما تكتب أي schema، اكتب قايمة بالـ screens والـ API endpoints وكل واحد بيقرا إيه وبيكتب إيه وبأي معدل.",
        "In SQL you start from entities, normalize to 3NF, and answer any query with JOINs. MongoDB flips this: **data that is read together is stored together**. Before writing any schema, list the screens and API endpoints, what each one reads and writes, and how often.",
      ),
      table(
        [t('الـ Access pattern', 'Access pattern'), t('المعدل', 'Rate'), t('نوعه', 'Type'), t('بيحتاج إيه', 'Needs')],
        [t('صفحة المنتج', 'Product page'), '5,000/s', 'read', t('المنتج + أحدث 10 reviews + متوسط التقييم', 'Product + latest 10 reviews + average rating')],
        [t('إضافة review', 'Add review'), '20/s', 'write', t('review جديد + تحديث المتوسط', 'New review + update the average')],
        [t('تفاصيل طلب', 'Order details'), '300/s', 'read', t('الطلب + الأصناف + العنوان + اسم العميل', 'Order + items + address + customer name')],
        [t('تعديل اسم العميل', 'Rename customer'), t('نادر', 'rare'), 'write', t('الـ user document', 'The user document')],
      ),
      p(
        "من الجدول ده بتطلع القرارات: صفحة المنتج بتتقرا 250 مرة أكتر ما الـ reviews بتتكتب، فمنطقي نخزن **أحدث reviews ومتوسط التقييم جوه المنتج** وندفع شوية تمن وقت الكتابة. واسم العميل بيتغير نادراً، فعادي ننسخه جوه الطلب.",
        "Decisions fall out of this table: the product page is read 250 times more often than reviews are written, so it makes sense to store **the latest reviews and the average rating inside the product** and pay a little at write time. A customer's name rarely changes, so copying it into orders is fine.",
      ),
      diagram(t(`
        flowchart LR
          A["اكتب الـ access patterns"] --> B["حدد الـ entities والعلاقات"]
          B --> C{"بيتقروا مع بعض؟"}
          C -- "أيوه و الحجم محدود" --> D["Embed"]
          C -- "لأ أو الحجم مفتوح" --> E["Reference"]
          D --> F["طبق patterns: Subset, Computed..."]
          E --> F
          F --> G["Indexes + Validation"]
      `, `
        flowchart LR
          A["List access patterns"] --> B["Identify entities and relationships"]
          B --> C{"Read together?"}
          C -- "yes and bounded" --> D["Embed"]
          C -- "no or unbounded" --> E["Reference"]
          D --> F["Apply patterns: Subset, Computed..."]
          E --> F
          F --> G["Indexes + Validation"]
      `), t('خطوات تصميم الـ schema في MongoDB', 'Steps for designing a MongoDB schema')),
    ]),
    sec('embed-vs-ref', t('Embedding مقابل References', 'Embedding vs references'), [
      h('Embedding: الداتا جوه الـ document', 'Embedding: data inside the document'),
      code('javascript', `
        // orders collection: address and items are embedded
        {
          _id: ObjectId("6abf7614c3b4a5d6e7f80201"),
          orderNo: 1042,
          customer: { _id: ObjectId("6abf..01"), name: "Mona Adel" },
          shippingAddress: { city: "Alexandria", street: "15 Fouad St", phone: "0100..." },
          items: [
            { productId: ObjectId("6abf..a1"), name: "Basmati Rice 5kg", price: 210, qty: 2 },
            { productId: ObjectId("6abf..a2"), name: "Olive Oil 1L", price: 260, qty: 1 }
          ],
          total: 680
        }
      `, {
        notes: [
          [5, 'Snapshot من العميل: الاسم ساعة الطلب. لو اتغير بعدين، الفاتورة القديمة المفروض تفضل زي ما هي أصلاً.', 'A customer snapshot: the name at order time. If it changes later, the old invoice should stay as it was anyway.'],
          [6, 'العنوان embedded لأنه جزء من الطلب نفسه؛ لو العميل غيّر عنوانه، الطلب القديم لازم يفضل رايح للعنوان القديم.', 'The address is embedded because it belongs to the order; if the customer moves, the old order must still point to the old address.'],
          ['7-10', 'الأصناف بتتقرا وتتكتب مع الطلب دايماً، وعددها محدود. السعر محفوظ كـ snapshot مش reference للسعر الحالي.', 'Items are always read and written with the order, and their count is bounded. The price is a snapshot, not a reference to the current price.'],
        ],
      }),
      h('Referencing: نخزن الـ _id بس', 'Referencing: store only the _id'),
      code('javascript', `
        // reviews collection: each review points to its product and user
        {
          _id: ObjectId("6abf7614c3b4a5d6e7f80301"),
          productId: ObjectId("6abf..a1"),
          userId: ObjectId("6abf..01"),
          rating: 5,
          body: "Excellent rice, cooks perfectly",
          createdAt: ISODate("2026-11-02T18:00:00Z")
        }

        // Read the reviews of one product (needs an index on productId)
        db.reviews.find({ productId: ObjectId("6abf..a1") }).sort({ createdAt: -1 }).limit(20)
      `, {
        notes: [
          ['4-5', 'الـ reviews ممكن تبقى آلاف لمنتج واحد، فمانحطهاش كلها جوه المنتج (حد الـ 16MB، وكل update هيعيد كتابة document ضخم).', 'A product may have thousands of reviews, so we do not put them all inside the product (16MB limit, and each update would rewrite a huge document).'],
          [12, 'الـ "JOIN" هنا عبارة عن query تانية أو `$lookup` في الـ aggregation.', 'The "join" here is a second query or a `$lookup` in aggregation.'],
        ],
      }),
      table(
        [t('المعيار', 'Criterion'), 'Embed', 'Reference'],
        [t('القراءة', 'Reads'), t('query واحدة، أسرع', 'One query, faster'), t('2 queries أو $lookup', '2 queries or $lookup')],
        [t('الـ Atomicity', 'Atomicity'), t('update واحد atomic على الـ document كله', 'A single atomic update over the whole document'), t('محتاج transaction عشان تكتب في أكتر من document', 'Needs a transaction to write several documents')],
        [t('حجم الداتا', 'Data size'), t('لازم يبقى محدود (أقل بكتير من 16MB)', 'Must be bounded (well under 16MB)'), t('مفتوح', 'Unbounded')],
        [t('الـ Duplication', 'Duplication'), t('ممكن تكرر داتا', 'May duplicate data'), t('مفيش تكرار', 'No duplication')],
        [t('الوصول المستقل', 'Independent access'), t('صعب تعمل query على الـ child لوحده', 'Hard to query the child alone'), t('الـ child ليه collection وindexes خاصة', 'The child has its own collection and indexes')],
      ),
      best(
        "القاعدة العملية: **Embed by default**، واعمل reference لما يحصل واحد من دول: الـ child بيكبر من غير حد، أو بيتقرا لوحده كتير، أو بيتشارك بين parents كتير وبيتعدل كتير، أو الـ document هيبقى كبير جداً.",
        "The practical rule: **embed by default**, and reference when one of these is true: the child grows without bound, it is frequently read on its own, it is shared by many parents and updated often, or the document would become very large.",
      ),
    ]),
    sec('relationships', t('أشكال العلاقات', 'Relationship shapes'), [
      h('1-1: المستخدم والـ profile', '1-1: user and profile'),
      p(
        "غالباً بتعمل embed: `user.profile = { bio, avatarUrl }`. الاستثناء لو جزء كبير ونادراً ما بيتقرا (زي صورة base64 أو settings ضخمة)، ساعتها تفصله في collection بنفس الـ `_id` عشان الـ user document يفضل صغير وسريع في الـ cache.",
        "Usually embed: `user.profile = { bio, avatarUrl }`. The exception is a large, rarely read part (a base64 image or huge settings): move it to a separate collection sharing the same `_id` so the user document stays small and cache-friendly.",
      ),
      h('1-few: عناوين العميل', '1-few: a customer\'s addresses'),
      code('javascript', `
        {
          _id: ObjectId("6abf..01"),
          email: "mona@example.com",
          addresses: [
            { label: "Home", city: "Alexandria", street: "15 Fouad St", isDefault: true },
            { label: "Work", city: "Alexandria", street: "3 Horreya Rd" }
          ]
        }
      `, {
        notes: [['4-7', 'عدد العناوين صغير ومحدود (حط حد في الـ validation، مثلاً 10)، وبتتقرا مع المستخدم في الـ checkout. Embed واضح.', 'Addresses are few and bounded (cap them in validation, e.g. 10) and read with the user at checkout. A clear embed.']],
      }),
      h('1-many: منتج و reviews', '1-many: product and reviews'),
      p(
        "Reference من الـ child للـ parent (`review.productId`)، مش array من الـ ids جوه المنتج. الـ array `product.reviewIds` هتكبر من غير حد وكل review جديد بيعمل write على الـ document الساخن بتاع المنتج.",
        "Reference from child to parent (`review.productId`), not an array of ids inside the product. A `product.reviewIds` array grows without bound, and every new review writes to the product's hot document.",
      ),
      h('1-squillions: جهاز و readings', '1-squillions: device and readings'),
      p(
        "لما الـ children ملايين (logs، sensor readings، events)، دايماً child-to-parent reference، وغالباً مع **Bucket pattern** اللي هنشوفه تحت أو time-series collection.",
        "When children number in the millions (logs, sensor readings, events), always use a child-to-parent reference, often combined with the **Bucket pattern** below or a time-series collection.",
      ),
      h('Many-many: المنتجات والأقسام', 'Many-many: products and categories'),
      code('javascript', `
        // products: array of category ids (bounded: a product is in a few categories)
        { _id: ObjectId("6abf..a1"), name: "Basmati Rice 5kg",
          categoryIds: [ObjectId("6abf..c1"), ObjectId("6abf..c7")] }

        // categories: small collection, NO array of product ids (could be 100k products)
        { _id: ObjectId("6abf..c1"), name: "Grocery", slug: "grocery" }

        // Products in a category: multikey index on categoryIds
        db.products.createIndex({ categoryIds: 1 })
        db.products.find({ categoryIds: ObjectId("6abf..c1") })
      `, {
        notes: [
          [3, 'الـ array في الجانب اللي عدده محدود. منتج في 2-5 أقسام، لكن القسم ممكن يبقى فيه 100 ألف منتج.', 'Put the array on the bounded side. A product is in 2-5 categories, but a category may hold 100k products.'],
          [9, 'الـ multikey index بيخلي البحث جوه الـ array سريع زي أي field عادي.', 'A multikey index makes searching inside the array as fast as a regular field.'],
        ],
      }),
      table(
        [t('العلاقة', 'Relationship'), t('مثال', 'Example'), t('التصميم المقترح', 'Suggested design')],
        ['1-1', t('user ↔ profile', 'user ↔ profile'), t('Embed', 'Embed')],
        ['1-few', t('user ↔ addresses', 'user ↔ addresses'), t('Embed array', 'Embed array')],
        ['1-many', t('product ↔ reviews', 'product ↔ reviews'), t('Reference في الـ child + subset في الـ parent', 'Reference in the child + subset in the parent')],
        ['1-squillions', t('device ↔ readings', 'device ↔ readings'), t('Reference في الـ child + bucket', 'Reference in the child + bucket')],
        ['many-many', t('product ↔ category', 'product ↔ category'), t('Array of ids في الجانب المحدود', 'Array of ids on the bounded side')],
      ),
    ]),
    sec('denormalization', t('الـ Normalization مقابل الـ Denormalization', 'Normalization vs denormalization'), [
      p(
        "الـ **denormalization** يعني تنسخ داتا في أكتر من مكان عشان القراءة تبقى query واحدة. مثلاً نحط `categoryName` جوه المنتج بدل ما نعمل `$lookup` كل مرة. ده مش غلط في MongoDB، ده أسلوب أساسي، بس ليه تمن: لازم تحدث النسخ لما الأصل يتغير.",
        "**Denormalization** means copying data into several places so reads become a single query, e.g. storing `categoryName` in the product instead of a `$lookup` every time. This is not wrong in MongoDB; it is a core technique, but it has a price: copies must be updated when the source changes.",
      ),
      code('javascript', `
        // Rename a category and fix the duplicated name in products
        const session = client.startSession();
        await session.withTransaction(async () => {
          await db.collection("categories").updateOne(
            { _id: catId }, { $set: { name: "Groceries & Food" } }, { session });
          await db.collection("products").updateMany(
            { "categories._id": catId },
            { $set: { "categories.$[c].name": "Groceries & Food" } },
            { arrayFilters: [{ "c._id": catId }], session });
        });
      `, {
        notes: [
          [3, 'الـ transaction بتضمن إن الاسم يتغير في الكل أو مايتغيرش خالص. لو قبلنا eventual consistency ممكن نعمل ده في background job.', 'The transaction ensures the name changes everywhere or nowhere. If eventual consistency is acceptable, a background job can do it instead.'],
          ['6-9', 'الـ `$[c]` مع `arrayFilters` بيعدل بس العنصر اللي الـ `_id` بتاعه يساوي القسم ده جوه الـ array.', '`$[c]` with `arrayFilters` updates only the array element whose `_id` matches this category.'],
        ],
      }),
      table(
        [t('انسخ (denormalize) لما', 'Denormalize when'), t('ماتنسخش لما', 'Do not denormalize when')],
        [t('الداتا بتتقرا أكتر بكتير ما بتتكتب', 'Data is read far more often than written'), t('الداتا بتتغير كل شوية (المخزون، السعر الحالي)', 'Data changes constantly (stock, current price)')],
        [t('الـ snapshot مقصود (سعر وقت الطلب)', 'A snapshot is intended (price at order time)'), t('لازم الكل يشوف آخر قيمة لحظياً', 'Everyone must see the latest value instantly')],
        [t('الحقل صغير (اسم، صورة thumbnail)', 'The field is small (name, thumbnail)'), t('الحقل كبير (وصف كامل)', 'The field is large (full description)')],
      ),
      info(
        "فرّق بين **snapshot** و **cache**. سعر الصنف جوه الطلب snapshot: مش المفروض يتحدث أبداً. اسم القسم جوه المنتج cache: لازم يتحدث لما الأصل يتغير.",
        "Distinguish a **snapshot** from a **cache**. An item's price inside an order is a snapshot: it must never be updated. A category name inside a product is a cache: it must be updated when the source changes.",
      ),
    ]),
    sec('patterns', t('Schema design patterns', 'Schema design patterns'), [
      h('Extended Reference', 'Extended Reference'),
      p(
        "بدل `customerId` بس، خزّن `{ _id, name }` عشان أغلب الشاشات مش محتاجة غير الاسم. ده اللي عملناه في الطلب فوق.",
        "Instead of just `customerId`, store `{ _id, name }` because most screens only need the name. This is what we did in the order above.",
      ),
      h('Subset', 'Subset'),
      code('javascript', `
        // Keep only the 10 newest reviews inside the product
        await db.collection("reviews").insertOne(review);
        await db.collection("products").updateOne(
          { _id: review.productId },
          {
            $push: { recentReviews: { $each: [summary], $sort: { createdAt: -1 }, $slice: 10 } },
            $inc: { "rating.count": 1, "rating.sum": review.rating }
          }
        );
      `, {
        notes: [
          [6, '`$push` مع `$each` و `$sort` و `$slice` بيضيف الـ review ويرتب ويقص الـ array لـ 10 في عملية atomic واحدة.', '`$push` with `$each`, `$sort` and `$slice` adds the review, sorts and trims the array to 10 in one atomic operation.'],
          [7, 'ده **Computed pattern**: بنخزن العدد والمجموع، والمتوسط = sum/count من غير ما نعدي على كل الـ reviews.', 'This is the **Computed pattern**: store count and sum, and average = sum/count without scanning every review.'],
        ],
      }),
      h('Bucket', 'Bucket'),
      code('javascript', `
        // One document per sensor per hour instead of one per reading
        db.readings.updateOne(
          { sensorId: "fridge-12", hour: ISODate("2026-11-30T10:00:00Z"), count: { $lt: 200 } },
          { $push: { samples: { t: new Date(), temp: 3.8 } }, $inc: { count: 1 } },
          { upsert: true }
        )
      `, {
        notes: [[3, 'الـ `count < 200` بيضمن إن الـ bucket مايكبرش عن حد معين؛ لو مليان، الـ upsert بيعمل bucket جديد.', '`count < 200` caps the bucket size; when it is full, the upsert creates a new bucket.']],
      }),
      tip(
        "من MongoDB 5.0 فيه **time-series collections** بتعمل الـ bucketing ده لوحدها: `db.createCollection(\"readings\", { timeseries: { timeField: \"t\", metaField: \"sensorId\" } })`.",
        "Since MongoDB 5.0, **time-series collections** do this bucketing automatically: `db.createCollection(\"readings\", { timeseries: { timeField: \"t\", metaField: \"sensorId\" } })`.",
      ),
      h('Polymorphic و Attribute', 'Polymorphic and Attribute'),
      code('javascript', `
        // Polymorphic: different product types in one collection
        { type: "phone",  name: "Galaxy A55", specs: { ramGb: 8, storageGb: 256 } }
        { type: "tshirt", name: "Cotton Tee", specs: { size: "L", color: "navy" } }

        // Attribute pattern: searchable key/value pairs with ONE index
        { name: "Galaxy A55", attrs: [ { k: "ramGb", v: 8 }, { k: "color", v: "black" } ] }
        db.products.createIndex({ "attrs.k": 1, "attrs.v": 1 })
        db.products.find({ attrs: { $elemMatch: { k: "ramGb", v: { $gte: 8 } } } })
      `, {
        notes: [
          ['2-3', 'كل نوع ليه specs مختلفة في نفس الـ collection. ده من أقوى مميزات الـ document model.', 'Each type has different specs in the same collection, one of the document model\'s strongest features.'],
          ['6-8', 'بدل index لكل attribute ممكن (مئات)، index واحد على `attrs.k + attrs.v` بيغطي الكل.', 'Instead of one index per possible attribute (hundreds), a single index on `attrs.k + attrs.v` covers them all.'],
        ],
      }),
      h('Schema Versioning', 'Schema Versioning'),
      p(
        "ضيف `schemaVersion: 2` للـ documents. الكود يقرا الاتنين ويحوّل القديم وقت القراءة أو الكتابة، وفي الخلفية job بتعمل migration تدريجي. كده تغير الـ schema من غير downtime.",
        "Add `schemaVersion: 2` to documents. The code reads both versions and upgrades old ones on read or write, while a background job migrates gradually. This changes the schema without downtime.",
      ),
    ]),
    sec('validation', t('الـ Schema validation في الداتابيز', 'Database-level schema validation'), [
      p(
        "\"Schemaless\" مش معناها \"من غير قواعد\". MongoDB بيدعم `$jsonSchema` على مستوى الـ collection، فالداتابيز نفسها ترفض أي document غلط حتى لو جه من script أو service تانية مش بتستخدم Mongoose.",
        "\"Schemaless\" does not mean \"rule-less\". MongoDB supports `$jsonSchema` at the collection level, so the database itself rejects bad documents even when they come from a script or another service that does not use Mongoose.",
      ),
      code('javascript', `
        db.createCollection("orders", {
          validator: {
            $jsonSchema: {
              bsonType: "object",
              required: ["orderNo", "customer", "items", "total", "status"],
              properties: {
                orderNo: { bsonType: "int" },
                status:  { enum: ["pending", "paid", "shipped", "delivered", "cancelled"] },
                total:   { bsonType: "decimal", minimum: 0 },
                items: {
                  bsonType: "array", minItems: 1, maxItems: 100,
                  items: { bsonType: "object", required: ["productId", "qty", "price"],
                    properties: { qty: { bsonType: "int", minimum: 1 } } }
                }
              }
            }
          },
          validationLevel: "strict",
          validationAction: "error"
        })
      `, {
        notes: [
          [9, 'الـ `enum` بيمنع حالة زي `"shiped"` بغلطة إملائية.', '`enum` prevents a status like a misspelled `"shiped"`.'],
          [12, '`maxItems` بيحط حد للـ array، ودي حماية مباشرة من الـ unbounded growth.', '`maxItems` caps the array, a direct guard against unbounded growth.'],
          ['18-19', '`validationLevel: "moderate"` بيطبق القواعد بس على الـ documents الصحيحة أصلاً، ومفيد وقت migration. `validationAction: "warn"` بيسجل في الـ log بس.', '`validationLevel: "moderate"` applies rules only to already-valid documents, useful during a migration. `validationAction: "warn"` only logs.'],
        ],
        output: `
          // Inserting { orderNo: 5, status: "shiped" } now fails:
          MongoServerError: Document failed validation
        `,
      }),
    ]),
    sec('pitfalls', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "تنقل الـ ERD بتاع SQL زي ما هو: collection لكل جدول و `$lookup` في كل query. كده خدت عيوب الاتنين: مفيش FKs ومفيش joins سريعة.",
        "Porting the SQL ERD as-is: one collection per table and `$lookup` in every query. You get the downsides of both: no FKs and no fast joins.",
      ),
      mistake(
        "Arrays بتكبر من غير حد (`followers`، `comments`، `logs`) جوه document واحد. هتوصل للـ 16MB أو الأداء هيقع قبلها بكتير لأن كل update بيعيد كتابة document كبير.",
        "Unbounded arrays (`followers`, `comments`, `logs`) inside one document. You hit 16MB, or performance collapses well before that because each update rewrites a large document.",
      ),
      mistake(
        "تعمل embed لداتا بتتغير كتير وبتتشارك (زي المخزون الحالي جوه الطلبات أو الـ cart). أي تغيير هيبقى `updateMany` على آلاف الـ documents.",
        "Embedding frequently changing, shared data (like current stock inside orders or carts). Any change becomes an `updateMany` over thousands of documents.",
      ),
      warn(
        "MongoDB مافيهوش foreign keys. لو مسحت منتج، الـ reviews بتاعته مش هتتمسح لوحدها. لازم الـ application (أو transaction أو soft delete) يتعامل مع ده.",
        "MongoDB has no foreign keys. Deleting a product does not delete its reviews. The application (or a transaction, or soft delete) must handle it.",
      ),
      ol(
        ["اكتب الـ access patterns ومعدلاتها.", "Write down access patterns and their rates."],
        ["Embed الحاجات اللي بتتقرا مع بعض ومحدودة.", "Embed what is read together and bounded."],
        ["Reference الحاجات المفتوحة أو المستقلة.", "Reference what is unbounded or independent."],
        ["Denormalize بس الحقول الصغيرة اللي بتتقرا كتير، وقرر إزاي هتحدثها.", "Denormalize only small, hot fields, and decide how they get updated."],
        ["حط `$jsonSchema` و indexes تخدم كل access pattern.", "Add `$jsonSchema` and indexes that serve each access pattern."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('منتج عليه 50 ألف review. أنهي تصميم أنسب؟', 'A product has 50k reviews. Which design fits best?'),
      options: [
        t('array فيها كل الـ reviews جوه المنتج', 'An array of all reviews inside the product'),
        t('collection للـ reviews فيها productId، وأحدث 10 subset جوه المنتج', 'A reviews collection with productId, plus a subset of the latest 10 in the product'),
        t('array فيها كل الـ review ids جوه المنتج', 'An array of all review ids inside the product'),
        t('document واحد فيه كل المنتجات والـ reviews', 'One document holding all products and reviews'),
      ],
      answer: 1,
      explanation: t('الـ reviews unbounded فلازم reference من الـ child، والـ Subset pattern بيخلي صفحة المنتج query واحدة.', 'Reviews are unbounded so they need a child reference, and the Subset pattern keeps the product page a single query.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنخزن سعر الصنف جوه الطلب بدل reference للمنتج بس؟', 'Why store the item price inside the order instead of only referencing the product?'),
      options: [
        t('عشان نوفر مساحة', 'To save space'),
        t('لأن MongoDB مابيدعمش references', 'Because MongoDB does not support references'),
        t('لأنه snapshot: الفاتورة لازم تفضل بالسعر وقت الشراء', 'It is a snapshot: the invoice must keep the price at purchase time'),
        t('عشان الـ index', 'For the index'),
      ],
      answer: 2,
      explanation: t('السعر الحالي ممكن يتغير، لكن الطلب القديم لازم يعكس السعر اللي اتدفع.', 'The current price may change, but an old order must reflect the price that was paid.'),
      difficulty: 'beginner',
    },
    {
      q: t('في علاقة many-many بين products و categories، الـ array of ids تتحط فين؟', 'In a many-many between products and categories, where does the array of ids go?'),
      options: [
        t('في الـ category', 'In the category'),
        t('في المنتج، لأنه الجانب المحدود', 'In the product, the bounded side'),
        t('في الاتنين دايماً', 'Always in both'),
        t('في collection ثالثة إجباري', 'Mandatorily in a third collection'),
      ],
      answer: 1,
      explanation: t('المنتج في عدد قليل من الأقسام، لكن القسم ممكن يبقى فيه عدد ضخم من المنتجات.', 'A product is in few categories, while a category may contain a huge number of products.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي pattern بيخزن count و sum عشان يحسب المتوسط بسرعة؟', 'Which pattern stores count and sum to compute an average quickly?'),
      options: ['Bucket', 'Computed', 'Polymorphic', 'Schema Versioning'],
      answer: 1,
      explanation: t('الـ Computed pattern بيحسب القيم وقت الكتابة بدل وقت كل قراءة.', 'The Computed pattern computes values at write time instead of on every read.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صمم schema لمنصة كورسات', 'Design a schema for a course platform'),
      difficulty: 'intermediate',
      requirements: [
        t('Course فيه lessons (حوالي 20-80) ومدرس واحد.', 'A course has lessons (about 20-80) and one instructor.'),
        t('الطلاب بيشتركوا في كورسات كتير، والكورس ممكن يبقى فيه 100 ألف طالب.', 'Students enroll in many courses; a course may have 100k students.'),
        t('صفحة الكورس بتعرض اسم المدرس وعدد الطلاب والدروس.', 'The course page shows the instructor name, the student count and the lessons.'),
        t('صفحة "كورساتي" بتعرض كورسات الطالب ونسبة تقدمه.', 'The "My courses" page shows a student\'s courses and progress.'),
      ],
      hints: [
        t('الـ enrollment علاقة many-many ليها بيانات خاصة بيها (التقدم).', 'Enrollment is a many-many relationship with its own data (progress).'),
        t('الدروس محدودة وبتتقرا مع الكورس.', 'Lessons are bounded and read with the course.'),
      ],
      expected: t('3 collections: courses (lessons embedded + instructor extended ref + studentCount)، users، enrollments.', '3 collections: courses (embedded lessons + instructor extended ref + studentCount), users, enrollments.'),
      solution: {
        lang: 'javascript',
        code: `// courses
{ _id, title: "Angular from Zero",
  instructor: { _id: ObjectId("..u9"), name: "Karim Nabil" },   // extended reference
  lessons: [ { no: 1, title: "Setup", minutes: 12 }, /* ... up to ~80 */ ],
  studentCount: 18420 }                                          // computed

// users
{ _id, name: "Salma", email: "salma@example.com" }

// enrollments (the many-many with its own data)
{ _id, userId: ObjectId("..u1"), courseId: ObjectId("..c1"),
  course: { title: "Angular from Zero" },                        // extended reference for "My courses"
  completedLessons: [1, 2, 5], progress: 0.04, enrolledAt: ISODate("2026-11-01") }

db.enrollments.createIndex({ userId: 1, enrolledAt: -1 })
db.enrollments.createIndex({ courseId: 1, userId: 1 }, { unique: true })`,
      },
      explanation: t(
        'الدروس embedded لأنها محدودة. الـ enrollments collection منفصلة لأن العلاقة unbounded من ناحية الكورس وليها بيانات خاصة. الـ unique index بيمنع اشتراك مكرر، و studentCount بيتحدث بـ `$inc` وقت الاشتراك.',
        'Lessons are embedded because they are bounded. Enrollments are a separate collection because the relationship is unbounded on the course side and carries its own data. The unique index prevents duplicate enrollments, and studentCount is updated with `$inc` on enrollment.',
      ),
    },
  ],
  interview: [
    {
      q: t('إمتى تعمل embed وإمتى reference في MongoDB؟', 'When do you embed and when do you reference in MongoDB?'),
      a: t(
        'بعمل embed لما الداتا بتتقرا مع الـ parent ومحدودة الحجم ومش بتتشارك (أصناف الطلب، العناوين). بعمل reference لما الـ child unbounded، أو بيتقرا لوحده، أو بيتشارك ويتعدل كتير. وأحياناً hybrid: reference + subset أو extended reference عشان الشاشة الأساسية تبقى query واحدة.',
        'I embed when data is read with the parent, bounded in size and not shared (order items, addresses). I reference when the child is unbounded, read independently, or shared and frequently updated. Often a hybrid: reference plus a subset or extended reference so the main screen is still one query.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [
        t('إيه اللي بيحصل لو الـ document قرب من 16MB؟', 'What happens as a document approaches 16MB?'),
        t('إزاي تحدث داتا denormalized في أماكن كتير؟', 'How do you update denormalized data in many places?'),
      ],
      mistakes: [t('تقول "دايماً embed" أو "دايماً reference" من غير ما تربط بالـ access patterns.', 'Saying "always embed" or "always reference" without tying it to access patterns.')],
    },
    {
      q: t('عندك feed فيه post عليه مليون comment، والـ document بقى بطيء. هتعمل إيه؟', 'A feed post has a million comments and the document got slow. What do you do?'),
      a: t(
        'أنقل الـ comments لـ collection منفصلة فيها `postId` و index على `{ postId: 1, createdAt: -1 }`، وأسيب جوه الـ post عدد الـ comments (computed) وأول 3 comments (subset) للعرض السريع. الـ migration يتعمل تدريجي بـ background job مع schemaVersion.',
        'Move comments to a separate collection with `postId` and an index on `{ postId: 1, createdAt: -1 }`, keeping a comment count (computed) and the first 3 comments (subset) in the post for fast display. Migrate gradually with a background job and a schemaVersion field.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('هل MongoDB "schemaless"؟', 'Is MongoDB "schemaless"?'),
      a: t(
        'الـ schema مرن، مش غايب. الداتابيز مش بتفرض schema by default، بس الـ application دايماً عنده schema ضمني. الأحسن تفرضه صراحة بـ `$jsonSchema` validator و/أو Mongoose، وتستخدم schemaVersion للتطور.',
        'The schema is flexible, not absent. The database does not enforce one by default, but the application always has an implicit schema. Better to enforce it explicitly with a `$jsonSchema` validator and/or Mongoose, and use a schemaVersion for evolution.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['mongodb-queries', 'mongodb-aggregation', 'mongodb-indexes', 'mongodb-ecommerce-design', 'db-design-relational-modeling', 'db-design-choosing-database'],
  realWorld: [
    t('متاجر إلكترونية بتستخدم Polymorphic pattern للمنتجات اللي ليها specs مختلفة.', 'E-commerce stores use the Polymorphic pattern for products with different specs.'),
    t('أنظمة IoT بتستخدم Bucket أو time-series collections لملايين القراءات.', 'IoT systems use Bucket or time-series collections for millions of readings.'),
    t('الـ social apps بتخزن counters (likes، comments) كـ Computed fields.', 'Social apps store counters (likes, comments) as Computed fields.'),
  ],
};

const lessons: Lesson[] = [dataModeling];
export default lessons;
