import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * MongoDB module: the aggregation pipeline.
 * Running example: "Souq El-Hara" orders / products / reviews.
 */
const aggregation: Lesson = {
  id: 'mongodb-aggregation',
  title: t('الـ Aggregation Pipeline', 'The Aggregation Pipeline'),
  summary: t(
    'إزاي تعمل reports وتحليلات جوه MongoDB بالـ pipeline: $match و $group و $project و $sort و $limit و $skip و $lookup و $unwind و $addFields و $count و $facet.',
    'How to build reports and analytics inside MongoDB with the pipeline: $match, $group, $project, $sort, $limit, $skip, $lookup, $unwind, $addFields, $count and $facet.',
  ),
  difficulty: 'intermediate',
  minutes: 25,
  prerequisites: ['mongodb-queries', 'mongodb-data-modeling'],
  objectives: [
    t('تفهم الـ pipeline كسلسلة stages كل واحدة بتحول الـ stream', 'Understand the pipeline as a chain of stages, each transforming the stream'),
    t('تستخدم $match و $group و $project و $sort عشان تعمل reports', 'Use $match, $group, $project and $sort to build reports'),
    t('تعمل joins بـ $lookup وتفك الـ arrays بـ $unwind', 'Join with $lookup and flatten arrays with $unwind'),
    t('تبني faceted search بـ $facet وتعد بـ $count', 'Build faceted search with $facet and count with $count'),
    t('ترتب الـ stages صح عشان الأداء والـ indexes', 'Order stages correctly for performance and index use'),
  ],
  sections: [
    sec('what', t('يعني إيه Aggregation pipeline؟', 'What is the aggregation pipeline?'), [
      p(
        "الـ `find()` بيرجعلك documents زي ما هي (مع filter و projection). لكن لو عايز \"إجمالي المبيعات لكل محافظة الشهر ده\" أو \"أعلى 5 منتجات تقييماً في كل قسم\"، محتاج **تحوّل** الداتا. الـ aggregation pipeline عبارة عن array من الـ **stages**، كل stage بتاخد الـ documents اللي طالعة من اللي قبلها وتطلع documents جديدة، زي خط إنتاج في مصنع: محطة بتفلتر، ومحطة بتجمّع، ومحطة بتغلّف.",
        "`find()` returns documents as they are (with a filter and projection). But for \"total sales per governorate this month\" or \"top 5 rated products per category\", you need to **transform** data. The aggregation pipeline is an array of **stages**; each stage takes the documents emitted by the previous one and emits new documents, like a factory line: one station filters, another groups, another packages.",
      ),
      diagram(t(`
        flowchart LR
          C[("orders collection")] --> M["$match: status = paid و الشهر ده"]
          M --> U["$unwind: items"]
          U --> G["$group: لكل منتج sum qty و revenue"]
          G --> S["$sort: revenue تنازلي"]
          S --> L["$limit: 5"]
          L --> LK["$lookup: products عشان الاسم"]
          LK --> P["$project: شكل الـ output"]
          P --> R["أعلى 5 منتجات"]
      `, `
        flowchart LR
          C[("orders collection")] --> M["$match: status = paid, this month"]
          M --> U["$unwind: items"]
          U --> G["$group: per product sum qty and revenue"]
          G --> S["$sort: revenue desc"]
          S --> L["$limit: 5"]
          L --> LK["$lookup: products for the name"]
          LK --> P["$project: shape the output"]
          P --> R["Top 5 products"]
      `), t('الـ documents بتعدي على الـ stages بالترتيب، وكل stage بتقلل أو تحول الـ stream', 'Documents flow through stages in order; each stage narrows or reshapes the stream')),
      table(
        ['SQL', t('الـ Stage المقابلة', 'Equivalent stage')],
        ['WHERE', '$match'],
        ['GROUP BY + SUM/AVG/COUNT', '$group'],
        ['HAVING', t('$match بعد $group', '$match after $group')],
        ['SELECT col, expr AS x', '$project / $addFields / $set'],
        ['ORDER BY', '$sort'],
        ['LIMIT / OFFSET', '$limit / $skip'],
        ['LEFT JOIN', '$lookup'],
        ['COUNT(*)', '$count'],
      ),
    ]),
    sec('core-stages', t('الـ Stages الأساسية: $match و $group و $project و $sort', 'Core stages: $match, $group, $project, $sort'), [
      p(
        "خلينا نشتغل على الـ `orders` collection اللي فيها `status`، و `shippingAddress.governorate`، و `items` (array)، و `total`، و `createdAt`.",
        "We will work on the `orders` collection with `status`, `shippingAddress.governorate`, `items` (an array), `total` and `createdAt`.",
      ),
      code('javascript', `
        db.orders.aggregate([
          { $match: {
              status: { $in: ["paid", "delivered"] },
              createdAt: { $gte: ISODate("2026-11-01"), $lt: ISODate("2026-12-01") }
          } },
          { $group: {
              _id: "$shippingAddress.governorate",
              orders:  { $sum: 1 },
              revenue: { $sum: "$total" },
              avgBasket: { $avg: "$total" },
              biggest: { $max: "$total" }
          } },
          { $match: { orders: { $gte: 50 } } },
          { $sort: { revenue: -1 } },
          { $project: {
              _id: 0,
              governorate: "$_id",
              orders: 1,
              revenue: 1,
              avgBasket: { $round: ["$avgBasket", 2] }
          } }
        ])
      `, {
        notes: [
          ['2-5', '$match في الأول دايماً: بيقلل الـ documents وبيقدر يستخدم index على `status` و `createdAt`.', '$match always first: it shrinks the stream and can use an index on `status` and `createdAt`.'],
          [7, '`_id` في $group هو مفتاح التجميع. `"$field"` بعلامة `$` معناها \"قيمة الحقل ده\". لو `_id: null` بيجمع كل الـ documents في group واحد.', 'The `_id` of $group is the grouping key. `"$field"` with a `$` means \"the value of this field\". `_id: null` groups all documents into one.'],
          ['8-11', 'الـ accumulators: `$sum: 1` بيعد، و `$sum` و `$avg` و `$max` و `$min` و `$push` و `$addToSet` و `$first`.', 'Accumulators: `$sum: 1` counts; also `$sum`, `$avg`, `$max`, `$min`, `$push`, `$addToSet`, `$first`.'],
          [13, '$match بعد $group بيشتغل زي HAVING في SQL.', '$match after $group works like SQL HAVING.'],
          ['15-21', '$project بيعيد تسمية `_id` ويقرّب المتوسط. `_id: 0` بيشيله من الـ output.', '$project renames `_id` and rounds the average. `_id: 0` removes it from the output.'],
        ],
        output: `
          [
            { orders: 1820, revenue: 912400, governorate: "Cairo",      avgBasket: 501.32 },
            { orders: 740,  revenue: 351220, governorate: "Alexandria", avgBasket: 474.62 },
            { orders: 96,   revenue: 40310,  governorate: "Aswan",      avgBasket: 419.9 }
          ]
        `,
      }),
      h('$addFields / $set مقابل $project', '$addFields / $set vs $project'),
      code('javascript', `
        db.orders.aggregate([
          { $addFields: {
              itemsCount: { $size: "$items" },
              month: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: "Africa/Cairo" } },
              isBig: { $gte: ["$total", 1000] }
          } },
          { $group: { _id: "$month", bigOrders: { $sum: { $cond: ["$isBig", 1, 0] } }, all: { $sum: 1 } } },
          { $sort: { _id: 1 } }
        ])
      `, {
        notes: [
          [2, '`$addFields` (أو اسمه التاني `$set`) بيضيف حقول ويسيب الباقي زي ما هو. `$project` بيرجع بس اللي طلبته.', '`$addFields` (alias `$set`) adds fields and keeps the rest. `$project` returns only what you list.'],
          [4, 'خلي بالك من الـ timezone: الطلب الساعة 1 بالليل بتوقيت القاهرة يبقى اليوم اللي قبله بالـ UTC.', 'Mind the timezone: an order at 1 a.m. Cairo time falls on the previous day in UTC.'],
          [7, '`$cond` زي الـ ternary operator: لو isBig يبقى 1 وإلا 0، فـ $sum بيعد الطلبات الكبيرة بس.', '`$cond` is like a ternary: 1 if isBig else 0, so $sum counts only big orders.'],
        ],
        output: `
          [ { _id: "2026-10", bigOrders: 410, all: 2950 },
            { _id: "2026-11", bigOrders: 488, all: 3120 } ]
        `,
      }),
    ]),
    sec('unwind-lookup', t('$unwind و $lookup', '$unwind and $lookup'), [
      h('$unwind: فك الـ array', '$unwind: flattening an array'),
      p(
        "الـ `$unwind` بياخد document فيه array من 3 عناصر ويطلع **3 documents**، كل واحد فيه عنصر واحد. ده ضروري عشان تجمّع على مستوى الصنف مش الطلب.",
        "`$unwind` takes a document with a 3-element array and emits **3 documents**, each holding one element. It is essential when you aggregate per item instead of per order.",
      ),
      code('javascript', `
        // Top 5 best-selling products this month
        db.orders.aggregate([
          { $match: { status: "paid", createdAt: { $gte: ISODate("2026-11-01") } } },
          { $unwind: "$items" },
          { $group: {
              _id: "$items.productId",
              unitsSold: { $sum: "$items.qty" },
              revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } }
          } },
          { $sort: { revenue: -1 } },
          { $limit: 5 },
          { $lookup: {
              from: "products",
              localField: "_id",
              foreignField: "_id",
              as: "product"
          } },
          { $unwind: "$product" },
          { $project: { _id: 0, name: "$product.name", unitsSold: 1, revenue: 1 } }
        ])
      `, {
        notes: [
          [4, 'بعد الـ $unwind، طلب فيه 3 أصناف بقى 3 documents، و `items` بقى object مش array.', 'After $unwind, an order with 3 items became 3 documents, and `items` is now an object, not an array.'],
          ['10-11', '$sort ثم $limit قبل الـ $lookup: بنعمل join لـ 5 documents بس بدل آلاف.', '$sort then $limit before $lookup: we join only 5 documents instead of thousands.'],
          ['12-17', '$lookup = LEFT OUTER JOIN. النتيجة دايماً **array** في الحقل `product` حتى لو فيه match واحد.', '$lookup = LEFT OUTER JOIN. The result is always an **array** in `product`, even with one match.'],
          [18, '$unwind تاني عشان نحول الـ array اللي فيها عنصر واحد لـ object. لو مفيش match الـ document هيختفي، إلا لو استخدمت `preserveNullAndEmptyArrays: true`.', 'A second $unwind turns the single-element array into an object. With no match the document disappears unless you pass `preserveNullAndEmptyArrays: true`.'],
        ],
        output: `
          [
            { unitsSold: 940, revenue: 197400, name: "Basmati Rice 5kg" },
            { unitsSold: 610, revenue: 158600, name: "Olive Oil 1L" },
            { unitsSold: 3100, revenue: 77500, name: "Ful Medames Can" },
            { unitsSold: 41, revenue: 61500, name: "Blender" },
            { unitsSold: 98, revenue: 49000, name: "Gift Card" }
          ]
        `,
      }),
      h('$lookup بـ pipeline (correlated subquery)', '$lookup with a pipeline (correlated subquery)'),
      code('javascript', `
        // Each product with its 3 most recent 5-star reviews
        db.products.aggregate([
          { $match: { categoryIds: ObjectId("6abf..c1") } },
          { $lookup: {
              from: "reviews",
              let: { pid: "$_id" },
              pipeline: [
                { $match: { $expr: { $eq: ["$productId", "$$pid"] }, rating: 5 } },
                { $sort: { createdAt: -1 } },
                { $limit: 3 },
                { $project: { _id: 0, body: 1, createdAt: 1 } }
              ],
              as: "topReviews"
          } }
        ])
      `, {
        notes: [
          [6, '`let` بيعرّف متغيرات من الـ document الخارجي، وبتستخدمها جوه بـ `$$pid`.', '`let` defines variables from the outer document, used inside as `$$pid`.'],
          [8, '`$expr` لازم عشان تقارن حقلين/متغير. مع index على `{ productId: 1, rating: 1, createdAt: -1 }` ده بيبقى سريع.', '`$expr` is required to compare a field with a variable. With an index on `{ productId: 1, rating: 1, createdAt: -1 }` this is fast.'],
        ],
      }),
      version(
        "من MongoDB 5.0 تقدر تجمع `localField/foreignField` مع `pipeline` في نفس الـ $lookup، وده أبسط وبيستخدم الـ index أحسن.",
        "Since MongoDB 5.0 you can combine `localField/foreignField` with a `pipeline` in the same $lookup, which is simpler and uses indexes better.",
      ),
      warn(
        "لو لقيت نفسك بتعمل `$lookup` في كل request ساخن، ده غالباً علامة إن الـ data model محتاج embedding أو extended reference. راجع [[mongodb-data-modeling]].",
        "If you find yourself running `$lookup` on every hot request, it usually signals that the data model needs embedding or an extended reference. See [[mongodb-data-modeling]].",
      ),
    ]),
    sec('facet-count', t('$facet و $count و $skip/$limit', '$facet, $count and $skip/$limit'), [
      p(
        "صفحة البحث في أي متجر بتعرض: النتائج (صفحة 1)، وعدد النتائج الكلي، وفلاتر جنبية بعدد المنتجات في كل قسم وكل رينج سعر. بدل 3 queries، الـ `$facet` بيشغّل كذا sub-pipeline على **نفس** الـ input في رحلة واحدة.",
        "A store's search page shows the results (page 1), the total count, and side filters with product counts per category and price range. Instead of 3 queries, `$facet` runs several sub-pipelines on the **same** input in one pass.",
      ),
      code('javascript', `
        db.products.aggregate([
          { $match: { $text: { $search: "rice" }, isActive: true } },
          { $facet: {
              results: [
                { $sort: { score: { $meta: "textScore" }, _id: 1 } },
                { $skip: 0 },
                { $limit: 20 },
                { $project: { name: 1, price: 1, thumbnail: 1 } }
              ],
              total: [ { $count: "count" } ],
              byCategory: [
                { $unwind: "$categoryIds" },
                { $sortByCount: "$categoryIds" }
              ],
              byPrice: [
                { $bucket: {
                    groupBy: "$price",
                    boundaries: [0, 100, 250, 500, 1000],
                    default: "1000+",
                    output: { count: { $sum: 1 } }
                } }
              ]
          } }
        ])
      `, {
        notes: [
          [2, 'الـ $match قبل الـ $facet بيستخدم الـ text index. الـ stages اللي جوه $facet **مابتستخدمش indexes**.', 'The $match before $facet uses the text index. Stages inside $facet **cannot use indexes**.'],
          ['6-7', '$skip و $limit للـ pagination. الترتيب لازم يبقى ثابت (ضفنا `_id`).', '$skip and $limit for pagination. The order must be deterministic (we added `_id`).'],
          [10, '`$count` بيطلع document واحد `{ count: N }`.', '`$count` emits a single document `{ count: N }`.'],
          [13, '`$sortByCount` اختصار لـ $group + $sum: 1 + $sort تنازلي.', '`$sortByCount` is shorthand for $group + $sum: 1 + descending $sort.'],
          ['16-21', '`$bucket` بيقسم الأسعار لرينجات، مناسب لفلتر السعر.', '`$bucket` splits prices into ranges, ideal for a price filter.'],
        ],
        output: `
          [{
            results: [ { _id: ..., name: "Basmati Rice 5kg", price: 210 }, ... ],
            total: [ { count: 37 } ],
            byCategory: [ { _id: ObjectId("..c1"), count: 30 }, { _id: ObjectId("..c4"), count: 7 } ],
            byPrice: [ { _id: 0, count: 9 }, { _id: 100, count: 21 }, { _id: 250, count: 7 } ]
          }]
        `,
      }),
      warn(
        "ناتج `$facet` document **واحد**، فبيخضع لحد الـ 16MB. ماتحطش جواه results من غير `$limit`.",
        "`$facet` outputs **one** document, so it is bound by the 16MB limit. Never put unlimited results inside it.",
      ),
    ]),
    sec('performance', t('الأداء وترتيب الـ stages', 'Performance and stage order'), [
      ul(
        ["**$match و $sort في الأول**: دول بس اللي بيقدروا يستخدموا indexes، وطالما في بداية الـ pipeline.", "**$match and $sort first**: they are the only stages that can use indexes, and only at the start of the pipeline."],
        ["**$project بدري لو الـ documents كبيرة**: بيقلل الداتا اللي بتتنقل بين الـ stages. (الـ optimizer بيعمل ده أوتوماتيك في حالات كتير.)", "**$project early when documents are large**: it reduces data passed between stages (the optimizer often does this automatically)."],
        ["**$sort + $limit جنب بعض**: الـ engine بيعمل top-k sort في الميموري بدل ما يرتب كل حاجة.", "**$sort + $limit adjacent**: the engine performs a top-k sort in memory instead of sorting everything."],
        ["**حد الـ 100MB لكل stage**: الـ $group والـ $sort الكبار بيحتاجوا `allowDiskUse` (default true من 6.0).", "**100MB per stage limit**: large $group and $sort stages spill with `allowDiskUse` (default true since 6.0)."],
      ),
      code('javascript', `
        db.orders.explain("executionStats").aggregate([
          { $match: { status: "paid", createdAt: { $gte: ISODate("2026-11-01") } } },
          { $group: { _id: "$shippingAddress.governorate", revenue: { $sum: "$total" } } }
        ])
      `, {
        notes: [[1, 'دور على `IXSCAN` في أول stage. لو لقيت `COLLSCAN` محتاج index زي `{ status: 1, createdAt: 1 }`. التفاصيل في [[mongodb-indexes]].', 'Look for `IXSCAN` in the first stage. A `COLLSCAN` means you need an index like `{ status: 1, createdAt: 1 }`. Details in [[mongodb-indexes]].']],
      }),
      h('حفظ النتايج: $out و $merge', 'Saving results: $out and $merge'),
      code('javascript', `
        // Nightly job: materialized view of daily sales
        db.orders.aggregate([
          { $match: { createdAt: { $gte: ISODate("2026-11-29"), $lt: ISODate("2026-11-30") } } },
          { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                      revenue: { $sum: "$total" }, orders: { $sum: 1 } } },
          { $merge: { into: "daily_sales", whenMatched: "replace", whenNotMatched: "insert" } }
        ])
      `, {
        notes: [[6, '`$merge` بيدمج النتيجة في collection موجودة (upsert)، بعكس `$out` اللي بيستبدل الـ collection كلها. الـ dashboard بعدها يقرا من `daily_sales` بسرعة.', '`$merge` upserts results into an existing collection, unlike `$out` which replaces the whole collection. The dashboard then reads `daily_sales` quickly.']],
      }),
      tip(
        "الـ dashboards الثقيلة ماتشغلهاش على كل request. اعمل pre-aggregation بـ `$merge` في job كل ساعة/يوم، أو شغلها على secondary بـ read preference.",
        "Do not run heavy dashboards on every request. Pre-aggregate with `$merge` in an hourly/daily job, or run them on a secondary via read preference.",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "تحط `$match` بعد `$unwind` أو `$group` على حقل كان ممكن يتفلتر في الأول. كده بتعمل الشغل كله على كل الـ collection.",
        "Placing `$match` after `$unwind` or `$group` on a field that could have been filtered first. You do all the work on the whole collection.",
      ),
      mistake(
        "تنسى إن `$lookup` بيرجع array، فتكتب `\"$product.name\"` وتتفاجئ إن النتيجة array أسماء.",
        "Forgetting that `$lookup` returns an array, then writing `\"$product.name\"` and getting an array of names.",
      ),
      mistake(
        "`$unwind` على array فاضية بيمسح الـ document من الـ stream بهدوء، فالـ report يطلع ناقص.",
        "`$unwind` on an empty array silently drops the document from the stream, so the report comes out short.",
      ),
      best(
        "ابني الـ pipeline stage ورا stage في `mongosh` أو Compass وشوف الـ output بعد كل واحدة. Compass فيه Aggregation Builder بيعرض preview لكل stage.",
        "Build the pipeline one stage at a time in `mongosh` or Compass and inspect the output after each. Compass's Aggregation Builder previews every stage.",
      ),
      info(
        "في Node.js الـ driver بيرجع cursor: `await db.collection('orders').aggregate(pipeline).toArray()`. وفي Mongoose: `Order.aggregate(pipeline)`، ومش بيعمل cast أوتوماتيك، فلازم تحول الـ ids لـ `ObjectId` بنفسك. شوف [[mongodb-mongoose-basics]].",
        "In Node.js the driver returns a cursor: `await db.collection('orders').aggregate(pipeline).toArray()`. In Mongoose, `Order.aggregate(pipeline)` does not auto-cast, so convert ids to `ObjectId` yourself. See [[mongodb-mongoose-basics]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي stage بتقابل HAVING في SQL؟', 'Which stage corresponds to SQL HAVING?'),
      options: [t('$match قبل $group', '$match before $group'), t('$match بعد $group', '$match after $group'), '$project', '$facet'],
      answer: 1,
      explanation: t('الـ $match بعد الـ $group بيفلتر على نتايج التجميع.', 'A $match after $group filters on aggregated results.'),
      difficulty: 'beginner',
    },
    {
      q: t('طلب فيه 4 أصناف عدّى على `{ $unwind: "$items" }`. كام document هيطلع؟', 'An order with 4 items passes through `{ $unwind: "$items" }`. How many documents come out?'),
      options: ['1', '4', '0', t('على حسب الـ index', 'Depends on the index')],
      answer: 1,
      explanation: t('$unwind بيطلع document لكل عنصر في الـ array.', '$unwind emits one document per array element.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه بنحط $sort و $limit قبل $lookup في report "أعلى 5 منتجات"؟', 'Why place $sort and $limit before $lookup in a "top 5 products" report?'),
      options: [
        t('لأن $lookup مايشتغلش غير على 5 documents', 'Because $lookup only works on 5 documents'),
        t('عشان الـ join يتعمل على 5 documents بس بدل الكل', 'So the join runs on 5 documents instead of all'),
        t('لأن الـ syntax بيفرض كده', 'Because the syntax requires it'),
        t('مافيش فرق', 'It makes no difference'),
      ],
      answer: 1,
      explanation: t('تقليل الـ stream قبل العمليات الغالية هو أهم تحسين في الـ pipeline.', 'Shrinking the stream before expensive operations is the key pipeline optimization.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه عيب `$facet` الأساسي؟', 'What is the main caveat of `$facet`?'),
      options: [
        t('مابيدعمش $count', 'It does not support $count'),
        t('الـ sub-pipelines مابتستخدمش indexes والناتج document واحد ≤ 16MB', 'Sub-pipelines cannot use indexes and the output is one document ≤ 16MB'),
        t('بيشتغل على secondary بس', 'It only runs on secondaries'),
        t('لازم يبقى آخر stage', 'It must be the last stage'),
      ],
      answer: 1,
      explanation: t('عشان كده بنحط $match قوي قبله ونعمل $limit جوه الـ results.', 'That is why we put a selective $match before it and $limit inside results.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Report تقييمات المنتجات', 'Product ratings report'),
      difficulty: 'intermediate',
      requirements: [
        t('من `reviews` احسب لكل منتج: عدد التقييمات والمتوسط (مقرب لرقم عشري واحد).', 'From `reviews`, compute per product: review count and average (rounded to 1 decimal).'),
        t('خد بس المنتجات اللي عليها 20 تقييم أو أكتر.', 'Keep only products with 20 or more reviews.'),
        t('رتب بالمتوسط تنازلياً وهات أول 10، وضيف اسم المنتج من `products`.', 'Sort by average descending, take the top 10, and add the product name from `products`.'),
      ],
      hints: [t('$group ثم $match (HAVING) ثم $sort/$limit ثم $lookup.', '$group, then $match (HAVING), then $sort/$limit, then $lookup.')],
      expected: t('10 documents شكلها `{ name, reviews, avg }`.', '10 documents shaped `{ name, reviews, avg }`.'),
      solution: {
        lang: 'javascript',
        code: `db.reviews.aggregate([
  { $group: { _id: "$productId", reviews: { $sum: 1 }, avg: { $avg: "$rating" } } },
  { $match: { reviews: { $gte: 20 } } },
  { $sort: { avg: -1, reviews: -1 } },
  { $limit: 10 },
  { $lookup: { from: "products", localField: "_id", foreignField: "_id", as: "p" } },
  { $unwind: "$p" },
  { $project: { _id: 0, name: "$p.name", reviews: 1, avg: { $round: ["$avg", 1] } } }
])`,
      },
      explanation: t(
        'التجميع الأول، ثم فلتر على العدد، ثم ترتيب وقص قبل الـ join عشان الـ $lookup يشتغل على 10 بس. الترتيب الثانوي بـ reviews بيكسر التعادل.',
        'Group first, filter on the count, then sort and limit before the join so $lookup runs on only 10. The secondary sort on reviews breaks ties.',
      ),
    },
    {
      title: t('Cohort بسيط: عملاء جدد لكل شهر', 'Simple cohort: new customers per month'),
      difficulty: 'advanced',
      requirements: [
        t('لكل عميل حدد شهر أول طلب ليه.', 'For each customer, find the month of their first order.'),
        t('اعرض عدد العملاء الجدد لكل شهر مرتب زمنياً.', 'Show the number of new customers per month in chronological order.'),
      ],
      hints: [t('محتاج $group مرتين: مرة لكل عميل ($min للتاريخ)، ومرة لكل شهر.', 'You need two $group stages: one per customer ($min date), one per month.')],
      solution: {
        lang: 'javascript',
        code: `db.orders.aggregate([
  { $match: { status: { $ne: "cancelled" } } },
  { $group: { _id: "$customer._id", firstOrder: { $min: "$createdAt" } } },
  { $group: {
      _id: { $dateToString: { format: "%Y-%m", date: "$firstOrder", timezone: "Africa/Cairo" } },
      newCustomers: { $sum: 1 }
  } },
  { $sort: { _id: 1 } }
])`,
      },
      explanation: t(
        'الـ $group الأول بيحول الطلبات لعميل واحد بتاريخ أول طلب، والتاني بيعد العملاء حسب شهر البداية. ده نفس فكرة الـ subquery في SQL.',
        'The first $group collapses orders to one row per customer with their first order date; the second counts customers by starting month. Same idea as a SQL subquery.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين `find` و `aggregate`، وإمتى تستخدم كل واحد؟', 'What is the difference between `find` and `aggregate`, and when do you use each?'),
      a: t(
        '`find` بيرجع documents موجودة بفلتر و projection و sort، وهو الأبسط والأسرع للـ CRUD. `aggregate` بيحول الداتا: تجميع، joins بـ $lookup، حقول محسوبة، facets. أي report أو تحويل شكل الداتا يبقى aggregate؛ قراءة documents كما هي تبقى find.',
        '`find` returns existing documents with filter, projection and sort; it is simplest and fastest for CRUD. `aggregate` transforms data: grouping, $lookup joins, computed fields, facets. Any report or reshaping is aggregate; reading documents as-is is find.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('Pipeline بطيء جداً على collection فيها 50 مليون طلب. هتحلله إزاي؟', 'A pipeline is very slow on a 50M-order collection. How do you analyze it?'),
      a: t(
        'أشغل `explain("executionStats")` وأتأكد إن أول stage `$match` بيعمل IXSCAN مش COLLSCAN. أنقل أي فلتر لأول الـ pipeline، أحط $sort+$limit قبل $lookup، أقلل الحقول بـ $project بدري، وأتأكد إن الـ $lookup بيستخدم index على الـ foreignField. لو report دوري، أعمل pre-aggregation بـ $merge وأشغله على secondary.',
        'Run `explain("executionStats")` and verify the first `$match` does an IXSCAN, not a COLLSCAN. Move filters to the start, put $sort+$limit before $lookup, trim fields with an early $project, and ensure $lookup\'s foreignField is indexed. For periodic reports, pre-aggregate with $merge and run on a secondary.',
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('إيه حد الميموري لكل stage؟', 'What is the per-stage memory limit?')],
      mistakes: [t('تقول "نضيف indexes" من غير ما تعرف إن الـ indexes بتفيد بس الـ stages الأولى.', 'Saying "add indexes" without knowing indexes help only the leading stages.')],
    },
    {
      q: t('اكتب pipeline يجيب إجمالي الإيراد لكل قسم، مع العلم إن المنتج ممكن يبقى في أكتر من قسم.', 'Write a pipeline computing revenue per category, given a product can be in several categories.'),
      a: t(
        'من orders: $unwind items، $lookup للمنتج عشان categoryIds، $unwind categoryIds، ثم $group بالقسم وجمع qty × price. لازم أوضح إن المنتج في قسمين هيتحسب في الاتنين، فالمجموع الكلي هيبقى أكبر من الإيراد الحقيقي.',
        'From orders: $unwind items, $lookup the product for categoryIds, $unwind categoryIds, then $group by category summing qty × price. I would point out that a product in two categories counts in both, so the grand total exceeds actual revenue.',
      ),
      level: 'mid',
      kind: 'coding',
      code: {
        lang: 'javascript',
        code: `db.orders.aggregate([
  { $match: { status: "paid" } },
  { $unwind: "$items" },
  { $lookup: { from: "products", localField: "items.productId", foreignField: "_id",
               pipeline: [{ $project: { categoryIds: 1 } }], as: "p" } },
  { $unwind: "$p" },
  { $unwind: "$p.categoryIds" },
  { $group: { _id: "$p.categoryIds",
              revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } } } },
  { $sort: { revenue: -1 } }
])`,
      },
    },
  ],
  related: ['mongodb-queries', 'mongodb-data-modeling', 'mongodb-indexes', 'mongodb-mongoose-basics', 'sql'],
  realWorld: [
    t('Dashboards المبيعات بتتبني بـ $group و $dateToString وبتتحفظ بـ $merge.', 'Sales dashboards are built with $group and $dateToString and stored via $merge.'),
    t('صفحات البحث في المتاجر بتستخدم $facet عشان الفلاتر الجانبية.', 'Store search pages use $facet for sidebar filters.'),
    t('أنظمة الـ analytics بتعمل pre-aggregation ليلي بدل ما تحسب كل مرة.', 'Analytics systems pre-aggregate nightly instead of recomputing every time.'),
  ],
};

const lessons: Lesson[] = [aggregation];
export default lessons;
