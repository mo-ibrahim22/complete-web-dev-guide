import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * mongodb module capstone: a complete e-commerce database design
 * (users, products, categories, cart, orders, reviews, payments).
 */
const lesson: Lesson = {
  id: 'mongodb-ecommerce-design',
  title: t('مشروع: تصميم داتابيز e-commerce كاملة على MongoDB', 'Project: Designing a Complete E-commerce Database on MongoDB'),
  summary: t(
    'تصميم كامل من الـ access patterns لحد الـ indexes: Users و Categories و Products و Cart و Orders و Reviews و Payments، مع قرارات الـ embed/reference، الـ snapshots، الـ checkout بـ transaction، والـ aggregations المهمة.',
    'A complete design from access patterns to indexes: Users, Categories, Products, Cart, Orders, Reviews and Payments, with embed/reference decisions, snapshots, a transactional checkout, and the key aggregations.',
  ),
  difficulty: 'advanced',
  minutes: 30,
  group: t('مشروع', 'Project'),
  prerequisites: ['mongodb-data-modeling', 'mongodb-indexes', 'mongodb-transactions-atomicity', 'mongodb-mongoose-advanced'],
  objectives: [
    t('تبدأ من الـ access patterns وتطلع منها الـ collections', 'Start from access patterns and derive the collections'),
    t('تبرر كل قرار embed أو reference أو snapshot', 'Justify every embed, reference or snapshot decision'),
    t('تكتب checkout آمن ضد الـ overselling والدفع المكرر', 'Write a checkout safe against overselling and double payment'),
    t('تصمم الـ indexes من الـ queries', 'Design indexes from the queries'),
    t('تكتب aggregations للـ dashboard', 'Write aggregations for the dashboard'),
  ],
  sections: [
    sec('requirements', t('الـ Requirements والـ access patterns', 'Requirements and access patterns'), [
      p(
        "متجر إلكترونيات مصري: 200 ألف منتج، مليون مستخدم، 20 ألف order في اليوم وقت الذروة. قبل أي schema، بنكتب العمليات ومعدلها، لأن ده اللي هيحدد التصميم.",
        "An Egyptian electronics store: 200,000 products, one million users, 20,000 orders a day at peak. Before any schema, we list the operations and their rates, because they drive the design.",
      ),
      table(
        [t('#', '#'), t('العملية', 'Operation'), t('المعدل', 'Rate'), t('ملاحظات', 'Notes')],
        ['A1', t('صفحة category: منتجات مع filter و sort بالسعر أو الأحدث', 'Category page: products with filters, sorted by price or newest'), t('عالي جداً', 'Very high'), t('محتاج rating وصورة وسعر', 'Needs rating, image, price')],
        ['A2', t('صفحة منتج بالـ slug + آخر reviews', 'Product page by slug + latest reviews'), t('عالي جداً', 'Very high'), t('read واحد مثالي', 'One read ideally')],
        ['A3', t('إضافة/تعديل الـ cart', 'Add to / update cart'), t('عالي', 'High'), t('كتابة متكررة', 'Frequent writes')],
        ['A4', t('Checkout', 'Checkout'), t('متوسط', 'Medium'), t('لازم صحيح 100%: مخزون وفلوس', 'Must be 100% correct: stock and money')],
        ['A5', t('"طلباتي" للمستخدم', 'User\'s "my orders"'), t('متوسط', 'Medium'), t('مترتبة بالأحدث، pagination', 'Newest first, paginated')],
        ['A6', t('كتابة review (للي اشترى بس)', 'Write a review (verified buyers only)'), t('قليل', 'Low'), t('يحدث متوسط التقييم', 'Updates average rating')],
        ['A7', t('Dashboard: مبيعات يومية وأكتر منتجات مبيعاً', 'Dashboard: daily sales and top products'), t('قليل', 'Low'), t('aggregation على secondary', 'Aggregation on a secondary')],
        ['A8', t('Webhook من بوابة الدفع', 'Payment gateway webhook'), t('متوسط', 'Medium'), t('ممكن يتكرر: idempotent', 'May repeat: idempotent')],
      ),
    ]),
    sec('collections', t('الـ Collections والعلاقات', 'Collections and relationships'), [
      diagram(`
        erDiagram
          USERS ||--o| CARTS : "has one"
          USERS ||--o{ ORDERS : places
          USERS ||--o{ REVIEWS : writes
          CATEGORIES ||--o{ CATEGORIES : "parent of"
          CATEGORIES ||--o{ PRODUCTS : contains
          PRODUCTS ||--o{ REVIEWS : receives
          ORDERS ||--o{ PAYMENTS : "paid by"
          ORDERS {
            ObjectId userId
            array items "snapshot: name, price, qty"
            object shippingAddress "snapshot"
            string status
          }
          PRODUCTS {
            string slug
            ObjectId categoryId
            array categoryPath
            int price
            int stock
            object rating "computed"
          }
      `, t('7 collections. الـ items والعنوان embedded كـ snapshot جوه الـ order', '7 collections. Items and address are embedded as snapshots inside the order')),
      table(
        [t('العلاقة', 'Relationship'), t('القرار', 'Decision'), t('ليه', 'Why')],
        [t('User → addresses', 'User → addresses'), 'Embed', t('قليلة (≤ 5)، بتتقرا مع الـ user', 'Few (≤ 5), read with the user')],
        [t('User → orders', 'User → orders'), 'Reference (`orders.userId`)', t('unbounded', 'Unbounded')],
        [t('User → cart', 'User → cart'), t('collection منفصل، document لكل user', 'Separate collection, one document per user'), t('كتابة كتير ومش عايزين نلمس الـ user document', 'Write-heavy; keep it off the user document')],
        [t('Product → category', 'Product → category'), t('Reference + `categoryPath` array', 'Reference + `categoryPath` array'), t('فلترة بأي مستوى في الشجرة', 'Filter by any tree level')],
        [t('Product → reviews', 'Product → reviews'), t('Reference + subset (آخر 3) + computed rating', 'Reference + subset (latest 3) + computed rating'), t('unbounded بس الصفحة محتاجة ملخص', 'Unbounded, but the page needs a summary')],
        [t('Order → items', 'Order → items'), t('Embed snapshot', 'Embed snapshot'), t('السعر والاسم وقت الشراء، atomic مع الـ order', 'Price and name at purchase time, atomic with the order')],
        [t('Order → payments', 'Order → payments'), t('Reference (`payments.orderId`)', 'Reference (`payments.orderId`)'), t('محاولات متعددة، audit، webhooks', 'Multiple attempts, audit, webhooks')],
      ),
    ]),
    sec('schemas', t('الـ Documents', 'The documents'), [
      h('Categories (شجرة)', 'Categories (a tree)'),
      code('javascript', `
        { _id: ObjectId('c3'), name: 'Gaming Mice', slug: 'gaming-mice',
          parentId: ObjectId('c2'),
          ancestors: [ { _id: ObjectId('c1'), slug: 'electronics', name: 'Electronics' },
                       { _id: ObjectId('c2'), slug: 'mice', name: 'Mice' } ] }
      `, {
        notes: [
          [3, 'الـ ancestors (array of ancestors pattern) بتبني الـ breadcrumb من غير queries إضافية.', 'Ancestors (array of ancestors pattern) build the breadcrumb without extra queries.'],
        ],
      }),
      h('Products', 'Products'),
      code('javascript', `
        {
          _id: ObjectId('p44'),
          slug: 'logitech-g502-x',
          title: 'Logitech G502 X',
          brand: 'Logitech',
          categoryId: ObjectId('c3'),
          categoryPath: [ObjectId('c1'), ObjectId('c2'), ObjectId('c3')],
          price: 349900,                 // piasters (integer)
          compareAtPrice: 399900,
          currency: 'EGP',
          stock: 37,
          attributes: [ { k: 'dpi', v: 25600 }, { k: 'wireless', v: false }, { k: 'color', v: 'black' } ],
          images: ['https://cdn.example.com/p44/1.webp'],
          rating: { count: 128, sum: 589, avg: 4.6 },
          recentReviews: [ { userName: 'Ahmed', rating: 5, text: 'Great grip', createdAt: ISODate('2026-11-28') } ],
          status: 'active',
          createdAt: ISODate('2026-10-01'), updatedAt: ISODate('2026-11-28'),
        }
      `, {
        notes: [
          [7, '`categoryPath` بيخلي `find({ categoryPath: c1 })` يجيب كل الإلكترونيات بأي مستوى (multikey index).', '`categoryPath` lets `find({ categoryPath: c1 })` return all electronics at any depth (multikey index).'],
          [8, 'الفلوس integer بالقروش: مفيش floating point errors.', 'Money as integer piasters: no floating-point errors.'],
          [12, 'attribute pattern: attributes مختلفة لكل نوع منتج، و index واحد `{ "attributes.k": 1, "attributes.v": 1 }` يخدم كل الـ filters.', 'Attribute pattern: different attributes per product type, and one index `{ "attributes.k": 1, "attributes.v": 1 }` serves all filters.'],
          [14, 'computed: نخزن count و sum ونحسب avg عند الكتابة.', 'Computed: store count and sum, and compute avg on write.'],
          [15, 'subset: آخر 3 reviews بس.', 'Subset: only the latest 3 reviews.'],
        ],
      }),
      h('Carts', 'Carts'),
      code('javascript', `
        { _id: ObjectId('u17'),                 // = userId, one cart per user
          items: [ { productId: ObjectId('p44'), qty: 2, addedAt: ISODate('2026-11-30T09:00:00Z') } ],
          updatedAt: ISODate('2026-11-30T09:00:00Z'),
          expiresAt: ISODate('2026-12-30') }   // TTL index for abandoned guest carts

        // add to cart: atomic, no read
        db.carts.updateOne(
          { _id: userId, 'items.productId': { $ne: productId } },
          { $push: { items: { productId, qty: 1, addedAt: new Date() } }, $currentDate: { updatedAt: true } },
          { upsert: false },
        );
        // if matched 0 -> item exists -> increment
        db.carts.updateOne(
          { _id: userId, 'items.productId': productId },
          { $inc: { 'items.$.qty': 1 }, $currentDate: { updatedAt: true } },
        );
      `, {
        notes: [
          [2, 'الـ cart مش فيها سعر: السعر بيتقرا من الـ product وقت العرض والـ checkout، عشان التغييرات توصل.', 'The cart stores no price: it is read from the product at display and checkout time so changes apply.'],
          [10, 'الشرط `$ne` بيمنع تكرار نفس المنتج مرتين في الـ array.', 'The `$ne` condition prevents the same product appearing twice in the array.'],
          [16, 'الـ positional `$` بيعدل العنصر اللي اتطابق.', 'The positional `$` updates the matched element.'],
        ],
      }),
      h('Orders', 'Orders'),
      code('javascript', `
        {
          _id: ObjectId('o9001'),
          orderNo: 'EG-2026-000981',
          userId: ObjectId('u17'),
          customer: { name: 'Mona Ali', email: 'mona@mail.com', phone: '+2010...' },
          items: [
            { productId: ObjectId('p44'), title: 'Logitech G502 X', sku: 'LG-G502X-BLK',
              unitPrice: 349900, qty: 2, lineTotal: 699800 },
          ],
          totals: { subtotal: 699800, shipping: 5000, discount: 0, grandTotal: 704800 },
          currency: 'EGP',
          shippingAddress: { city: 'Giza', street: '5 Haram St', building: '12' },
          status: 'pending_payment',
          statusHistory: [ { status: 'pending_payment', at: ISODate('2026-11-30T09:05:00Z') } ],
          paymentId: null,
          idempotencyKey: 'chk_7f3a...',
          createdAt: ISODate('2026-11-30T09:05:00Z'),
        }
      `, {
        notes: [
          [5, 'extended reference/snapshot لبيانات العميل وقت الطلب (الفاتورة لازم تفضل زي ما هي).', 'Extended reference/snapshot of customer data at order time (the invoice must not change).'],
          ['7-8', 'snapshot للسعر والاسم: لو المنتج اتغير سعره بكرة، الـ order مش هيتغير.', 'Price and name snapshot: if the product price changes tomorrow, the order does not.'],
          [14, 'statusHistory محدود (حالات قليلة لكل order) فالـ embedding آمن.', 'statusHistory is bounded (few states per order), so embedding is safe.'],
          [16, 'unique index على idempotencyKey يمنع إنشاء نفس الـ order مرتين لو الـ client عمل retry.', 'A unique index on idempotencyKey prevents creating the same order twice on client retries.'],
        ],
      }),
      h('Reviews و Payments', 'Reviews and Payments'),
      code('javascript', `
        // reviews
        { _id, productId, userId, orderId, rating: 5, title: 'Great', text: '...',
          userName: 'Ahmed', verifiedPurchase: true, helpfulCount: 3, createdAt }
        // unique: one review per user per product
        db.reviews.createIndex({ productId: 1, userId: 1 }, { unique: true });

        // payments (one order may have several attempts)
        { _id, orderId, provider: 'paymob', providerRef: 'trx_88231',
          amount: 704800, currency: 'EGP', status: 'succeeded',
          events: [ { type: 'webhook', status: 'succeeded', at: ISODate('...') } ],
          createdAt }
        db.payments.createIndex({ provider: 1, providerRef: 1 }, { unique: true });
      `, {
        notes: [
          [10, 'الـ unique على (provider, providerRef) بيخلي الـ webhook المكرر مايعملش payment تاني.', 'The unique (provider, providerRef) index means a repeated webhook cannot create a second payment.'],
        ],
      }),
    ]),
    sec('checkout', t('الـ Checkout الآمن', 'A safe checkout'), [
      p(
        "الـ checkout بيلمس كذا document: مخزون كل منتج، الـ order، والـ cart. محتاج **transaction**: يا كله يحصل يا مفيش حاجة. والدفع نفسه (HTTP لبوابة الدفع) **برة** الـ transaction.",
        "Checkout touches several documents: each product's stock, the order and the cart. It needs a **transaction**: all or nothing. The payment itself (an HTTP call to the gateway) happens **outside** the transaction.",
      ),
      diagram(`
        sequenceDiagram
          participant C as Client
          participant API
          participant DB as MongoDB
          participant G as Payment gateway
          C->>API: POST /checkout (Idempotency-Key)
          API->>DB: transaction: reserve stock + insert order + clear cart
          DB-->>API: order pending_payment
          API->>G: create payment intent (outside transaction)
          G-->>C: redirect / payment page
          G->>API: webhook paid
          API->>DB: upsert payment (unique providerRef) + order -> paid
      `),
      code('typescript', `
        async function checkout(userId: ObjectId, idemKey: string, address: Address) {
          const session = client.startSession();
          try {
            let order;
            await session.withTransaction(async () => {
              const cart = await carts.findOne({ _id: userId }, { session });
              if (!cart?.items.length) throw new AppError(400, 'EMPTY_CART');

              const ids = cart.items.map((i) => i.productId);
              const products = await productsCol
                .find({ _id: { $in: ids }, status: 'active' }, { session, projection: { title: 1, sku: 1, price: 1 } })
                .toArray();
              const byId = new Map(products.map((p) => [String(p._id), p]));

              const items = cart.items.map((i) => {
                const p = byId.get(String(i.productId));
                if (!p) throw new AppError(409, 'PRODUCT_UNAVAILABLE');
                return { productId: p._id, title: p.title, sku: p.sku, unitPrice: p.price, qty: i.qty, lineTotal: p.price * i.qty };
              });

              for (const it of items) {
                const r = await productsCol.updateOne(
                  { _id: it.productId, stock: { $gte: it.qty } },
                  { $inc: { stock: -it.qty, soldCount: it.qty } },
                  { session },
                );
                if (r.modifiedCount === 0) throw new AppError(409, \`OUT_OF_STOCK:\${it.sku}\`);
              }

              const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
              const shipping = subtotal >= 1_000_000 ? 0 : 5000;
              order = { userId, items, currency: 'EGP', shippingAddress: address,
                totals: { subtotal, shipping, discount: 0, grandTotal: subtotal + shipping },
                status: 'pending_payment', idempotencyKey: idemKey,
                statusHistory: [{ status: 'pending_payment', at: new Date() }], createdAt: new Date() };
              await ordersCol.insertOne(order, { session });
              await carts.updateOne({ _id: userId }, { $set: { items: [] } }, { session });
            });
            return order;
          } catch (e: any) {
            if (e.code === 11000) return ordersCol.findOne({ idempotencyKey: idemKey });  // retry of same checkout
            throw e;
          } finally {
            await session.endSession();
          }
        }
      `, {
        notes: [
          [11, 'السعر بيتقرا من الـ products وقت الـ checkout، مش من الـ client ولا من الـ cart.', 'Prices are read from products at checkout, never from the client or the cart.'],
          ['22-27', 'خصم مشروط لكل منتج: لو واحد بس خلص، الـ throw بيعمل abort للـ transaction كلها ويرجّع أي خصم حصل.', 'A conditional decrement per product: if any one is out of stock, the throw aborts the whole transaction and restores earlier decrements.'],
          [37, 'الـ insert بيفشل بـ 11000 لو نفس الـ idempotencyKey اتعمل قبل كده.', 'The insert fails with 11000 if the same idempotencyKey was used before.'],
          [43, 'الطلب المكرر بيرجع نفس الـ order بدل ما يعمل واحد جديد.', 'A repeated request returns the same order instead of creating a new one.'],
        ],
      }),
      warn(
        "الـ orders اللي فضلت `pending_payment` (المستخدم قفل صفحة الدفع) حاجزة مخزون. محتاج job كل 5 دقايق يلغي اللي عدى عليها 30 دقيقة ويرجع المخزون بـ `$inc` في transaction.",
        "Orders stuck in `pending_payment` (the user closed the payment page) hold stock. A job every 5 minutes must cancel those older than 30 minutes and return stock with `$inc` in a transaction.",
      ),
      code('typescript', `
        // payment webhook: idempotent
        async function onPaymentWebhook(evt: GatewayEvent) {
          verifySignature(evt);                                   // never trust unsigned webhooks
          await withTx(async (session) => {
            await payments.updateOne(
              { provider: 'paymob', providerRef: evt.id },
              { $setOnInsert: { orderId: evt.orderId, amount: evt.amount, createdAt: new Date() },
                $set: { status: evt.status }, $push: { events: { type: 'webhook', status: evt.status, at: new Date() } } },
              { upsert: true, session },
            );
            if (evt.status === 'succeeded') {
              await ordersCol.updateOne(
                { _id: evt.orderId, status: 'pending_payment', 'totals.grandTotal': evt.amount },
                { $set: { status: 'paid' }, $push: { statusHistory: { status: 'paid', at: new Date() } } },
                { session },
              );
            }
          });
        }
      `, {
        notes: [
          [13, 'الشرط `status: pending_payment` بيخلي الـ webhook المكرر مايغيرش حاجة، و `grandTotal` بيتأكد إن المبلغ صح.', 'The `status: pending_payment` condition makes a repeated webhook a no-op, and `grandTotal` verifies the amount.'],
        ],
      }),
    ]),
    sec('indexes-aggregations', t('الـ Indexes والـ Aggregations', 'Indexes and aggregations'), [
      code('javascript', `
        // products
        db.products.createIndex({ slug: 1 }, { unique: true });                          // A2
        db.products.createIndex({ categoryPath: 1, status: 1, price: 1 });               // A1 sort by price
        db.products.createIndex({ categoryPath: 1, status: 1, createdAt: -1 });          // A1 newest
        db.products.createIndex({ 'attributes.k': 1, 'attributes.v': 1 });               // A1 filters
        // orders
        db.orders.createIndex({ userId: 1, createdAt: -1 });                             // A5
        db.orders.createIndex({ idempotencyKey: 1 }, { unique: true });                  // A4
        db.orders.createIndex({ status: 1, createdAt: 1 },
          { partialFilterExpression: { status: 'pending_payment' } });                   // expiry job
        // reviews
        db.reviews.createIndex({ productId: 1, createdAt: -1 });                         // reviews page
        // carts: TTL for abandoned guest carts
        db.carts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      `, {
        notes: [
          [3, 'ESR: equality (categoryPath، status) ثم sort (price).', 'ESR: equality (categoryPath, status) then sort (price).'],
          [9, 'partial index صغير جداً: الـ pending orders نسبة صغيرة.', 'A tiny partial index: pending orders are a small fraction.'],
        ],
      }),
      code('javascript', `
        // A7: daily revenue and top 5 products for the last 30 days (run on a secondary)
        db.orders.aggregate([
          { $match: { status: { $in: ['paid', 'shipped', 'delivered'] },
                      createdAt: { $gte: new Date(Date.now() - 30 * 864e5) } } },
          { $facet: {
              daily: [
                { $group: { _id: { $dateTrunc: { date: '$createdAt', unit: 'day', timezone: 'Africa/Cairo' } },
                            revenue: { $sum: '$totals.grandTotal' }, orders: { $sum: 1 } } },
                { $sort: { _id: 1 } },
              ],
              topProducts: [
                { $unwind: '$items' },
                { $group: { _id: '$items.productId', title: { $first: '$items.title' },
                            units: { $sum: '$items.qty' }, revenue: { $sum: '$items.lineTotal' } } },
                { $sort: { units: -1 } },
                { $limit: 5 },
              ],
          } },
        ], { readPreference: 'secondary' });
      `, {
        notes: [
          [6, '`$dateTrunc` بتوقيت القاهرة عشان اليوم يتحسب صح للـ business.', '`$dateTrunc` in Cairo time so days align with the business.'],
          [12, 'الـ title جاي من الـ snapshot في الـ order: مش محتاج `$lookup` للـ products.', 'The title comes from the order snapshot: no `$lookup` to products needed.'],
        ],
      }),
      code('javascript', `
        // A6: add a review and update the product summary
        await withTx(async (session) => {
          await reviews.insertOne(review, { session });   // unique (productId, userId)
          await products.updateOne({ _id: review.productId }, [
            { $set: {
                'rating.count': { $add: ['$rating.count', 1] },
                'rating.sum': { $add: ['$rating.sum', review.rating] },
                recentReviews: { $slice: [{ $concatArrays: [[{ userName: review.userName, rating: review.rating,
                  text: review.text, createdAt: '$$NOW' }], '$recentReviews'] }, 3] },
            } },
            { $set: { 'rating.avg': { $round: [{ $divide: ['$rating.sum', '$rating.count'] }, 1] } } },
          ], { session });
        });
      `, {
        notes: [
          [4, 'update بـ pipeline: نقدر نحسب الـ avg من القيم الجديدة في نفس العملية الـ atomic.', 'A pipeline update: the avg is computed from the new values in the same atomic operation.'],
        ],
      }),
    ]),
    sec('review', t('مراجعة التصميم', 'Design review'), [
      table(
        [t('المخاطرة', 'Risk'), t('الحل في التصميم', 'Mitigation in the design')],
        [t('Overselling', 'Overselling'), t('conditional `$inc` جوه transaction', 'Conditional `$inc` inside a transaction')],
        [t('Order مكرر من retry', 'Duplicate order from retries'), t('unique idempotencyKey', 'Unique idempotencyKey')],
        [t('Webhook مكرر', 'Duplicate webhook'), t('unique providerRef + شرط على الـ status', 'Unique providerRef + status condition')],
        [t('السعر اتغير بعد الشراء', 'Price changed after purchase'), t('snapshot في الـ order', 'Snapshot in the order')],
        [t('الـ client بعت سعر مزور', 'Client sent a forged price'), t('السعر بيتقرا من الـ DB وقت الـ checkout', 'Price read from the DB at checkout')],
        [t('Product document بيكبر', 'Product document growth'), t('subset للـ reviews، validators على الـ arrays', 'Review subset, array validators')],
        [t('مخزون محجوز للأبد', 'Stock reserved forever'), t('expiry job للـ pending orders', 'Expiry job for pending orders')],
        [t('Dashboard بيضغط على الـ primary', 'Dashboard loads the primary'), t('secondary / analytics node', 'Secondary / analytics node')],
      ),
      ul(
        ["**Hot products (flash sale):** آلاف الكتابات على نفس الـ product document. ممكن تقسّم المخزون لـ buckets (`stockShards`) أو تحجز في Redis وتسوّي بعدين.", "**Hot products (flash sale):** thousands of writes on the same product document. You can split stock into buckets (`stockShards`) or reserve in Redis and reconcile later."],
        ["**Search:** الـ full-text والـ facets الكبيرة مكانها Atlas Search أو Elasticsearch متزامن بـ change streams ([[mongodb-production]]).", "**Search:** full-text and heavy facets belong in Atlas Search or Elasticsearch, synced with change streams ([[mongodb-production]])."],
        ["**Sharding لاحقاً:** orders بـ `{ userId: 'hashed' }` أو `{ userId: 1, _id: 1 }` لأن أغلب الـ queries بالـ userId ([[mongodb-replication-sharding]]).", "**Sharding later:** orders by `{ userId: 'hashed' }` or `{ userId: 1, _id: 1 }` since most queries filter by userId ([[mongodb-replication-sharding]])."],
      ),
      best(
        "كل قرار في التصميم ده جاي من access pattern أو invariant مكتوب. لو اتسألت \"ليه الـ items embedded؟\" لازم تقول: \"لأنها بتتقرا وتتكتب مع الـ order دايماً، محدودة، ولازم snapshot\".",
        "Every decision in this design comes from a written access pattern or invariant. Asked \"why are items embedded?\", the answer must be: \"because they are always read and written with the order, bounded, and must be a snapshot\".",
      ),
      info(
        "نفس الـ domain متصمم relationally في [[db-design|موديول Database Design]]، وقارن بين الاتنين.",
        "The same domain is modeled relationally in the [[db-design|Database Design module]]; compare the two.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه الـ order بيخزن `unitPrice` و `title` بدل ما يعمل reference بس؟', 'Why does the order store `unitPrice` and `title` instead of only a reference?'),
      options: [t('أسرع في الكتابة', 'Faster writes'), t('snapshot وقت الشراء ومن غير $lookup', 'A purchase-time snapshot without $lookup'), t('MongoDB مش بيدعم references', 'MongoDB has no references'), t('عشان الـ indexes', 'For indexes')],
      answer: 1,
      explanation: t('الفاتورة لازم تفضل ثابتة حتى لو المنتج اتغير.', 'The invoice must stay fixed even if the product changes.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه فايدة `categoryPath`؟', 'What is `categoryPath` for?'),
      options: [t('الترتيب', 'Sorting'), t('إيجاد منتجات أي category في الشجرة بـ query واحدة', 'Finding products of any category in the tree with one query'), t('الـ breadcrumb بس', 'Only the breadcrumb'), t('الـ sharding', 'Sharding')],
      answer: 1,
      explanation: t('نخزّن array of ancestors ونعمل عليها multikey index.', 'Array of ancestors plus a multikey index.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه الدفع (HTTP للبوابة) برة الـ transaction؟', 'Why is the payment HTTP call outside the transaction?'),
      options: [t('MongoDB بيمنعه', 'MongoDB forbids it'), t('الـ transaction لازم تبقى قصيرة والـ callback ممكن يتعاد', 'Transactions must stay short and the callback may be retried'), t('أرخص', 'Cheaper'), t('مفيش سبب', 'No reason')],
      answer: 1,
      explanation: t('retry للـ callback ممكن يعمل charge مرتين، والـ locks تطول.', 'A callback retry could charge twice, and locks would be held longer.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه اللي بيمنع webhook مكرر من إنه يعمل payment تاني؟', 'What prevents a duplicate webhook from creating a second payment?'),
      options: [t('if في الكود', 'An if in code'), t('unique index على (provider, providerRef) + upsert', 'A unique index on (provider, providerRef) + upsert'), 'TTL index', t('الـ cache', 'The cache')],
      answer: 1,
      explanation: t('الداتابيز بتضمن الـ uniqueness حتى مع الطلبات المتزامنة.', 'The database guarantees uniqueness even under concurrent requests.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('ضيف Coupons للتصميم', 'Add coupons to the design'),
      difficulty: 'advanced',
      requirements: [
        t('Coupon ليه code و نسبة أو مبلغ ثابت و تاريخ انتهاء و حد أقصى للاستخدام الكلي و مرة واحدة لكل user.', 'A coupon has a code, a percentage or fixed amount, an expiry, a global usage cap, and one use per user.'),
        t('الاستخدام لازم يكون آمن تحت الضغط (مايعديش الحد).', 'Usage must be safe under load (never exceed the cap).'),
        t('اكتب الـ documents والـ indexes وخطوة الاستخدام جوه الـ checkout transaction.', 'Write the documents, indexes and the redemption step inside the checkout transaction.'),
      ],
      solution: {
        lang: 'javascript',
        code: `// coupons
{ _id, code: 'BLACKFRIDAY', type: 'percent', value: 15, maxDiscount: 50000,
  expiresAt: ISODate('2026-12-01'), maxUses: 1000, used: 0, active: true }
db.coupons.createIndex({ code: 1 }, { unique: true });

// coupon_redemptions: enforces one use per user
{ _id, couponId, userId, orderId, at }
db.coupon_redemptions.createIndex({ couponId: 1, userId: 1 }, { unique: true });

// inside the checkout transaction, before inserting the order
const coupon = await coupons.findOneAndUpdate(
  { code, active: true, expiresAt: { $gt: new Date() }, $expr: { $lt: ['$used', '$maxUses'] } },
  { $inc: { used: 1 } },
  { session, returnDocument: 'after' },
);
if (!coupon) throw new AppError(409, 'COUPON_INVALID_OR_EXHAUSTED');
await couponRedemptions.insertOne({ couponId: coupon._id, userId, orderId, at: new Date() }, { session });
// duplicate key (11000) here -> user already used it -> whole transaction aborts
const discount = coupon.type === 'percent'
  ? Math.min(Math.floor(subtotal * coupon.value / 100), coupon.maxDiscount)
  : coupon.value;`,
      },
      explanation: t(
        'الـ `$expr` بيقارن used بـ maxUses جوه الـ filter فالـ $inc atomic ومستحيل يعدي الحد. الـ redemptions collection بـ unique (couponId, userId) بتفرض مرة لكل user، وأي فشل بيلغي الـ transaction كلها فالـ used بيرجع.',
        '`$expr` compares used with maxUses inside the filter so the $inc is atomic and can never exceed the cap. The redemptions collection with a unique (couponId, userId) enforces one use per user, and any failure aborts the whole transaction so used is restored.',
      ),
    },
  ],
  interview: [
    {
      q: t('صمم الـ schema لـ e-commerce على MongoDB في 10 دقايق.', 'Design an e-commerce schema on MongoDB in 10 minutes.'),
      a: t(
        'أبدأ بالـ access patterns (category page، product page، cart، checkout، my orders). بعدين: users بعناوين embedded، products بـ categoryPath و attribute pattern و computed rating و subset reviews، carts document لكل user، orders بـ items وعنوان snapshot و idempotencyKey، reviews و payments منفصلين بـ unique indexes. الـ checkout transaction بـ conditional $inc. وأختم بالـ indexes لكل query.',
        'Start with access patterns (category page, product page, cart, checkout, my orders). Then: users with embedded addresses; products with categoryPath, the attribute pattern, a computed rating and a review subset; one cart document per user; orders with snapshot items and address and an idempotencyKey; separate reviews and payments with unique indexes. A checkout transaction with conditional $inc. Finish with indexes per query.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('إزاي تتعامل مع flash sale على منتج واحد فيه 500 قطعة و 50 ألف مستخدم؟', 'How do you handle a flash sale of one product with 500 units and 50,000 users?'),
      a: t(
        'المشكلة hot document. حلول: queue قدام الـ checkout (rate limiting / virtual waiting room)، حجز المخزون في Redis بـ DECR atomic وبعدين إنشاء الـ order async، أو تقسيم المخزون على buckets documents. وكل ده مع idempotency ومهلة للحجز.',
        'The problem is a hot document. Options: a queue in front of checkout (rate limiting / a virtual waiting room), reserving stock in Redis with atomic DECR then creating orders asynchronously, or splitting stock across bucket documents. All with idempotency and a reservation timeout.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
    {
      q: t('ليه الـ cart مش بيخزن السعر؟', 'Why does the cart not store prices?'),
      a: t(
        'لأن السعر ممكن يتغير بين الإضافة والـ checkout، والمصدر الوحيد للحقيقة هو الـ product. الـ cart بيخزن productId و qty بس، والسعر بيتقرا وقت العرض والـ checkout. الـ snapshot بيحصل في الـ order بس، لحظة الشراء.',
        'Because prices may change between adding and checkout, and the product is the single source of truth. The cart stores only productId and qty; prices are read at display and checkout. The snapshot happens only in the order, at purchase time.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['mongodb-data-modeling', 'mongodb-transactions-atomicity', 'mongodb-indexes', 'mongodb-aggregation', 'mongodb-mongoose-advanced', 'db-design', 'case-studies'],
  realWorld: [
    t('منصات زي Shopify و Amazon بتخزن snapshot للأسعار والعناوين في الـ orders.', 'Platforms like Shopify and Amazon store price and address snapshots in orders.'),
    t('الـ attribute pattern منتشر في كتالوجات المنتجات اللي فيها أنواع مختلفة جداً.', 'The attribute pattern is common in catalogs with very different product types.'),
    t('بوابات الدفع (Stripe، Paymob) بتبعت webhooks ممكن تتكرر، فالـ idempotency إجباري.', 'Payment gateways (Stripe, Paymob) send webhooks that may repeat, so idempotency is mandatory.'),
  ],
};

export default [lesson];
