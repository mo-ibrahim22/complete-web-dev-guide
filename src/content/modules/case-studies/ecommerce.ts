import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-ecommerce',
    title: t('تصميم منصة E-commerce', 'Designing an E-commerce Platform'),
    summary: t(
      'تصميم متجر إلكتروني كبير: الكتالوج والبحث، الكارت، الـ checkout، منع الـ overselling في الـ inventory، الدفع الـ idempotent، والـ order saga — مع أرقام حقيقية لعروض الـ Black Friday.',
      'Designing a large online store: catalog and search, cart, checkout, preventing inventory overselling, idempotent payments and the order saga — with real numbers for a Black Friday sale.',
    ),
    difficulty: 'advanced',
    minutes: 35,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['sd-basics', 'db-design'],
    objectives: [
      t('تقسم المنصة لـ bounded contexts (Catalog، Cart، Order، Inventory، Payment)', 'Split the platform into bounded contexts (Catalog, Cart, Order, Inventory, Payment)'),
      t('تمنع الـ overselling بـ reservations و conditional updates', 'Prevent overselling with reservations and conditional updates'),
      t('تصمم checkout idempotent مع payment gateway خارجي', 'Design an idempotent checkout against an external payment gateway'),
      t('تستخدم الـ saga والـ outbox pattern عشان consistency بين الـ services', 'Use the saga and outbox patterns for cross-service consistency'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          'بص، تخيل متجر زي Noon أو Amazon.eg: ملايين المنتجات، ناس بتتصفح أكتر بكتير ما بتشتري، وفي يوم الـ White Friday الترافيك بيتضرب في 10. أصعب حاجة مش عرض المنتجات — أصعب حاجة إنك **ماتبيعش نفس آخر قطعة لاتنين**، وإن العميل **مايتخصمش منه مرتين** لو الشبكة قطعت وداس "ادفع" تاني.',
          'Imagine a store like Noon or Amazon: millions of products, far more browsing than buying, and on Black Friday traffic multiplies by 10. The hardest part is not showing products — it is **never selling the last unit to two people**, and **never charging a customer twice** when the network drops and they press "Pay" again.',
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ['تصفح الكتالوج بالـ categories، بحث نصي، filters (السعر، البراند، التقييم).', 'Browse the catalog by category, full-text search, filters (price, brand, rating).'],
          ['صفحة منتج فيها variants (لون/مقاس)، سعر، مخزون، تقييمات.', 'Product page with variants (color/size), price, stock and reviews.'],
          ['كارت للزائر والمسجّل مع دمج الكارت بعد الـ login.', 'Cart for guests and logged-in users, merged on login.'],
          ['Checkout: عنوان، شحن، كوبون، دفع (كارت / كاش عند الاستلام / wallet).', 'Checkout: address, shipping, coupon, payment (card / cash on delivery / wallet).'],
          ['تتبع الأوردر، إلغاء، مرتجع.', 'Order tracking, cancellation, returns.'],
          ['لوحة تحكم للبائعين لإدارة المنتجات والمخزون.', 'Seller dashboard for managing products and stock.'],
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target')],
          ['DAU', '5M (normal), 20M on sale days'],
          [t('Product page views', 'Product page views'), t('~150M/يوم → ~1,700/s متوسط، 25k/s peak', '~150M/day → ~1,700/s average, 25k/s peak')],
          [t('أوردرات', 'Orders'), t('500k/يوم → ~6/s متوسط، 500/s peak أول دقيقة في العرض', '500k/day → ~6/s average, 500/s peak in the first minute of a sale')],
          [t('Latency', 'Latency'), 'product page p95 < 200ms, search p95 < 300ms, checkout p95 < 1.5s'],
          [t('Availability', 'Availability'), '99.95% browse, 99.99% checkout'],
          [t('Consistency', 'Consistency'), t('Strong للـ inventory والـ payments، eventual للكتالوج والبحث والتقييمات', 'Strong for inventory and payments, eventual for catalog, search and reviews')],
        ),
        info(
          'نسبة browse:buy حوالي 300:1. يعني الكتالوج لازم يتعامل كـ read-heavy مع caching عدواني، والـ checkout يتعامل كـ write path حساس بـ correctness عالية.',
          'Browse:buy is about 300:1. The catalog is treated as read-heavy with aggressive caching; checkout is a sensitive write path where correctness dominates.',
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          Catalog: 10M SKUs * ~5 KB (attributes, descriptions, image URLs) = 50 GB  → fits one Postgres primary; Elasticsearch index ~80 GB
          Images: 10M * 6 images * 4 sizes * 80 KB ≈ 19 TB on object storage, served via CDN (99% CDN hit ratio)
          Orders: 500k/day * 365 * 2 KB (order + items + addresses) ≈ 365 GB/year → partition orders by month
          Cart writes: 20M DAU on sale day * 5 cart ops = 100M/day ≈ 1,200/s avg, ~10k/s peak → Redis, not the SQL primary
          Inventory decrements at sale start: hot SKU (e.g. a discounted iPhone) can get 5k attempts/s for 1,000 units
        `),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart TB
            C["Web / Mobile"] --> CDN["CDN - images, static, cached product JSON"]
            CDN --> GW["API Gateway - auth, rate limit"]
            GW --> CAT["Catalog Service"]
            GW --> SRCH["Search Service"]
            GW --> CART["Cart Service"]
            GW --> ORD["Order Service - checkout orchestrator"]
            CAT --> PG1[("Catalog Postgres")]
            CAT --> RC[("Redis cache")]
            SRCH --> ES[("Elasticsearch")]
            CART --> RCART[("Redis - carts")]
            ORD --> PG2[("Orders Postgres")]
            ORD --> INV["Inventory Service"]
            INV --> PG3[("Inventory Postgres")]
            ORD --> PAY["Payment Service"]
            PAY --> PSP["Payment gateway - Stripe / Paymob"]
            PG2 -- "outbox" --> K[["Kafka"]]
            PG1 -- "CDC" --> K
            K --> SRCH
            K --> NOTIF["Notification Service"]
            K --> WH["Warehouse / Shipping"]
        `),
        p(
          'ليه services منفصلة؟ مش عشان الموضة. الـ Catalog بيتقرا 25k/s ومحتاج cache، والـ Inventory محتاج row-level locking و strong consistency، والـ Payment محتاج PCI isolation. كل واحد عنده scaling و consistency profile مختلف. لو فريق صغير، ابدأ بـ **modular monolith** بنفس الحدود دي وافصل بعدين — راجع [[backend-arch]].',
          'Why separate services? Not for fashion. Catalog is read at 25k/s and needs caching; Inventory needs row-level locking and strong consistency; Payment needs PCI isolation. Each has a different scaling and consistency profile. For a small team, start with a **modular monolith** with these same boundaries and split later — see [[backend-arch]].',
        ),
      ]),
      sec('components', t('مسؤوليات الـ components', 'Component responsibilities'), [
        table(
          [t('Service', 'Service'), t('بيملك', 'Owns'), t('ملاحظات', 'Notes')],
          ['Catalog', t('المنتجات، الـ variants، الأسعار، الـ categories', 'Products, variants, prices, categories'), t('بيعمل publish لأي تغيير عبر CDC', 'Publishes every change via CDC')],
          ['Search', t('index للبحث والـ facets', 'Search index and facets'), t('eventually consistent، lag < 5s', 'Eventually consistent, lag < 5s')],
          ['Cart', t('الكارت لكل user/session', 'Carts per user/session'), t('Redis hash، TTL 30 يوم للـ guest', 'Redis hash, 30-day TTL for guests')],
          ['Inventory', t('الكميات والـ reservations', 'Quantities and reservations'), t('source of truth للمخزون', 'Source of truth for stock')],
          ['Order', t('الأوردرات وحالاتها، orchestration للـ checkout', 'Orders and state, checkout orchestration'), t('saga orchestrator', 'Saga orchestrator')],
          ['Payment', t('الـ payment intents، التواصل مع الـ PSP، الـ webhooks', 'Payment intents, PSP communication, webhooks'), t('مش بيخزن أرقام كروت أبداً (tokenization)', 'Never stores card numbers (tokenization)')],
        ),
      ]),
      sec('schema', t('الـ Database schema', 'Database schema'), [
        diagram(`
          erDiagram
            PRODUCTS ||--o{ VARIANTS : "has"
            VARIANTS ||--|| STOCK : "tracked by"
            STOCK ||--o{ RESERVATIONS : "held by"
            ORDERS ||--o{ ORDER_ITEMS : "contains"
            ORDERS ||--o{ PAYMENTS : "paid by"
            VARIANTS ||--o{ ORDER_ITEMS : "sold as"
            PRODUCTS {
              bigint id PK
              varchar title
              bigint category_id FK
              jsonb attributes
            }
            VARIANTS {
              bigint id PK
              varchar sku UK
              bigint product_id FK
              int price_cents
            }
            STOCK {
              bigint variant_id PK
              int on_hand
              int reserved
            }
            RESERVATIONS {
              uuid id PK
              bigint variant_id FK
              uuid order_id
              int qty
              timestamptz expires_at
            }
            ORDERS {
              uuid id PK
              bigint user_id
              varchar status
              int total_cents
              varchar idempotency_key UK
            }
            ORDER_ITEMS {
              uuid order_id FK
              bigint variant_id FK
              int qty
              int unit_price_cents
            }
            PAYMENTS {
              uuid id PK
              uuid order_id FK
              varchar psp_ref UK
              varchar status
            }
        `),
        code('sql', `
          CREATE TABLE stock (
            variant_id BIGINT PRIMARY KEY,
            on_hand    INT NOT NULL CHECK (on_hand >= 0),
            reserved   INT NOT NULL DEFAULT 0 CHECK (reserved >= 0 AND reserved <= on_hand)
          );

          CREATE TABLE orders (
            id               UUID PRIMARY KEY,
            user_id          BIGINT NOT NULL,
            status           TEXT NOT NULL CHECK (status IN ('PENDING','RESERVED','PAID','SHIPPED','CANCELLED','REFUNDED')),
            total_cents      INT NOT NULL,
            currency         CHAR(3) NOT NULL DEFAULT 'EGP',
            idempotency_key  TEXT NOT NULL,
            created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (user_id, idempotency_key)
          ) PARTITION BY RANGE (created_at);

          CREATE TABLE outbox (
            id BIGSERIAL PRIMARY KEY, aggregate_id UUID, type TEXT, payload JSONB,
            created_at TIMESTAMPTZ DEFAULT now(), published_at TIMESTAMPTZ
          );
        `, {
          notes: [
            [4, 'الـ CHECK constraint هو خط الدفاع الأخير: حتى لو الكود فيه bug، الـ DB مستحيل تخلي reserved أكبر من on_hand.', 'The CHECK constraint is the last line of defense: even with a bug in code, the DB never lets reserved exceed on_hand.'],
            [10, 'الفلوس دايماً integers بالـ cents (قروش) — أبداً مش float.', 'Money is always integer cents (piasters) — never float.'],
            [13, 'unique على (user, key) بيضمن إن نفس محاولة الـ checkout متتعملش أوردرين.', 'Unique on (user, key) guarantees one checkout attempt never creates two orders.'],
            [14, 'partition بالشهر: الـ queries الحديثة بتقرا partition واحد، والأرشفة = detach partition.', 'Monthly partitions: recent queries touch one partition, archiving = detach a partition.'],
          ],
        }),
        p(
          'خلي بالك إن `order_items.unit_price_cents` بيتخزن **نسخة** من السعر وقت الشراء. لو البائع غيّر السعر بكره، الأوردر القديم لازم يفضل بالسعر اللي العميل دفعه — ده denormalization مقصود.',
          'Note that `order_items.unit_price_cents` stores a **copy** of the price at purchase time. If the seller changes the price tomorrow, the old order must keep the price the customer paid — intentional denormalization.',
        ),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        code('http', `
          GET /api/v1/products?category=phones&brand=samsung&price_lte=20000&sort=-rating&cursor=eyJpZCI6MTIzfQ

          HTTP/1.1 200 OK
          Cache-Control: public, max-age=60, stale-while-revalidate=300
          { "items": [ { "id": 981, "title": "Galaxy A55", "priceCents": 1899900, "inStock": true } ], "nextCursor": "eyJpZCI6OTgxfQ" }
        `),
        code('http', `
          PUT /api/v1/cart/items/SKU-981-BLK
          { "qty": 2 }

          HTTP/1.1 200 OK
          { "items": [ { "sku": "SKU-981-BLK", "qty": 2, "unitPriceCents": 1899900 } ], "subtotalCents": 3799800 }
        `),
        code('http', `
          POST /api/v1/checkout
          Authorization: Bearer <jwt>
          Idempotency-Key: 3b0e6d2a-1f7c-4e5b-9a51-c1f0e2b8d77a
          { "addressId": 55, "shipping": "standard", "coupon": "WHITE25", "payment": { "method": "card" } }

          HTTP/1.1 201 Created
          { "orderId": "0193...", "status": "RESERVED", "totalCents": 2849850,
            "payment": { "clientSecret": "pi_3Q..._secret_...", "expiresAt": "2026-11-29T10:15:00Z" } }

          # same request + same Idempotency-Key retried → same 201 body, no new order
        `),
        code('http', `
          POST /webhooks/payments          (called by the payment gateway)
          Stripe-Signature: t=1732870000,v1=5257a8...
          { "type": "payment_intent.succeeded", "data": { "object": { "id": "pi_3Q...", "metadata": { "orderId": "0193..." } } } }

          HTTP/1.1 200 OK
        `),
      ]),
      sec('data-flow', t('مسار الـ checkout (saga)', 'Checkout data flow (saga)'), [
        diagram(`
          sequenceDiagram
            participant U as Client
            participant O as Order Service
            participant I as Inventory
            participant P as Payment Service
            participant G as Gateway
            participant K as Kafka
            U->>O: POST /checkout + Idempotency-Key
            O->>O: insert order PENDING, unique key
            O->>I: reserve items, TTL 15 min
            I-->>O: reserved
            O->>P: create payment intent
            P->>G: create intent, idempotency key = orderId
            G-->>P: client_secret
            O-->>U: 201 RESERVED + client_secret
            U->>G: confirm card, 3-D Secure
            G->>P: webhook payment succeeded
            P->>O: PaymentSucceeded
            O->>I: commit reservation, on_hand minus qty
            O->>O: status PAID + outbox OrderPaid
            O-)K: OrderPaid via outbox relay
        `),
        p(
          'ده **orchestrated saga**: الـ Order Service بيدير الخطوات، ولكل خطوة **compensation**: لو الدفع فشل أو الـ reservation انتهت (15 دقيقة)، بنعمل release للمخزون ونخلي الأوردر CANCELLED. مفيش distributed transaction (2PC) — الـ payment gateway أصلاً مش هيشارك في 2PC.',
          'This is an **orchestrated saga**: the Order Service drives the steps, and each step has a **compensation**: if payment fails or the reservation expires (15 min), we release stock and mark the order CANCELLED. No distributed transaction (2PC) — the payment gateway would never participate in 2PC anyway.',
        ),
      ]),
      sec('inventory', t('منع الـ overselling', 'Preventing overselling'), [
        p(
          'المشكلة الكلاسيكية: اتنين بيقروا `on_hand - reserved = 1` في نفس اللحظة، الاتنين بيقولوا "تمام في مخزون" والاتنين بيشتروا. الحل: **conditional atomic update** بدل read-then-write:',
          'The classic problem: two requests read `on_hand - reserved = 1` at the same moment, both decide "in stock", and both buy. The fix: a **conditional atomic update** instead of read-then-write:',
        ),
        code('sql', `
          -- reserve: succeeds only if enough free stock; returns 0 rows otherwise
          UPDATE stock
             SET reserved = reserved + $2
           WHERE variant_id = $1
             AND on_hand - reserved >= $2
          RETURNING on_hand - reserved AS remaining;

          -- commit after payment (same transaction inserts the outbox event)
          UPDATE stock SET on_hand = on_hand - $2, reserved = reserved - $2 WHERE variant_id = $1;

          -- release on timeout / failure
          UPDATE stock SET reserved = reserved - $2 WHERE variant_id = $1;
        `, {
          notes: [
            [5, 'الشرط ده بيتقيّم تحت الـ row lock اللي الـ UPDATE بياخده، فمستحيل اتنين ينجحوا على آخر قطعة.', 'The condition is evaluated under the row lock the UPDATE acquires, so two requests can never both win the last unit.'],
          ],
        }),
        warn(
          'في الـ flash sale، row واحد (iPhone مخفّض) عليه 5k محاولة/ثانية = lock contention رهيب. الحلول: (1) قسّم المخزون على N buckets (`stock_bucket(variant_id, bucket, qty)`) واختار bucket عشوائي، (2) أو انقل الـ counter لـ Redis بـ Lua script `DECRBY` لو النتيجة >= 0، وبعدين اعمل sync للـ DB async، (3) أو virtual waiting room يدخل الناس بمعدل محكوم.',
          'In a flash sale, one row (a discounted iPhone) gets 5k attempts/s = severe lock contention. Fixes: (1) split stock into N buckets (`stock_bucket(variant_id, bucket, qty)`) and pick one at random, (2) move the counter to Redis with a Lua script that `DECRBY`s only if the result stays >= 0, syncing to the DB asynchronously, or (3) a virtual waiting room that admits users at a controlled rate.',
        ),
        code('javascript', `
          -- KEYS[1] = stock:{sku}  ARGV[1] = qty
          local left = tonumber(redis.call('GET', KEYS[1]) or '0')
          if left < tonumber(ARGV[1]) then return -1 end
          return redis.call('DECRBY', KEYS[1], ARGV[1])
        `, { title: t('Lua script في Redis (atomic)', 'Redis Lua script (atomic)') }),
      ]),
      sec('auth', t('الـ Authentication', 'Authentication'), [
        ul(
          ['الـ browsing مش محتاج login. الـ guest cart بيتربط بـ cookie `cart_id` (UUID، HttpOnly).', 'Browsing needs no login. The guest cart is tied to an HttpOnly `cart_id` cookie (UUID).'],
          ['Login: access JWT 15 دقيقة + refresh token rotating في HttpOnly cookie. الـ Gateway بيعمل verify للـ JWT بالـ public key (RS256) فالـ services مش بتكلم auth service في كل request.', 'Login: 15-minute access JWT + rotating refresh token in an HttpOnly cookie. The gateway verifies JWTs with the public key (RS256), so services do not call an auth service per request.'],
          ['Checkout محتاج step-up: لو الـ session عدى عليها 24 ساعة نطلب OTP قبل الدفع بالـ wallet.', 'Checkout requires step-up: if the session is older than 24h, require an OTP before wallet payments.'],
          ['البائعين: RBAC (`seller_admin`, `seller_staff`) و كل query فيها `seller_id` من الـ token مش من الـ body.', 'Sellers: RBAC (`seller_admin`, `seller_staff`) and every query uses `seller_id` from the token, never from the body.'],
          ['Webhooks: verify للـ signature (HMAC) + timestamp tolerance 5 دقايق ضد الـ replay.', 'Webhooks: verify the HMAC signature + a 5-minute timestamp tolerance against replay.'],
        ),
      ]),
      sec('caching', t('الـ Caching', 'Caching'), [
        table(
          [t('الداتا', 'Data'), t('فين', 'Where'), 'TTL', t('الـ Invalidation', 'Invalidation')],
          [t('صور المنتجات', 'Product images'), 'CDN', t('سنة (immutable URLs بـ hash)', '1 year (immutable hashed URLs)'), t('URL جديد لكل صورة جديدة', 'New URL per new image')],
          [t('JSON صفحة المنتج', 'Product page JSON'), 'CDN + Redis', '60s + SWR 300s', t('event `ProductUpdated` → DEL + purge', '`ProductUpdated` event → DEL + purge')],
          [t('المخزون المعروض "متوفر"', 'Displayed "in stock" flag'), 'Redis', '10s', t('مقبول يبقى قديم — الـ reserve هو الحَكَم', 'May be stale — the reserve call is the arbiter')],
          [t('شجرة الـ categories', 'Category tree'), t('in-process', 'In-process'), '5 min', t('TTL', 'TTL')],
          [t('الكارت', 'Cart'), 'Redis (primary store)', t('30 يوم', '30 days'), '-'],
        ),
        tip(
          'السعر والمخزون اللي في الـ cache للعرض بس. وقت الـ checkout دايماً بنعيد حساب السعر من الـ source of truth ونعمل reserve حقيقي. "السعر اتغير" أحسن من بيع بخسارة.',
          'Cached price and stock are for display only. At checkout we always recompute the price from the source of truth and make a real reservation. "Price changed" beats selling at a loss.',
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ['Catalog/Search: read replicas + Elasticsearch بـ 6 shards × 1 replica؛ القراءات بتتوزع horizontally.', 'Catalog/Search: read replicas + Elasticsearch with 6 shards × 1 replica; reads scale horizontally.'],
          ['Orders: partition بالشهر؛ لما نعدي حدود primary واحد نعمل shard بـ `user_id` (كل أوردرات اليوزر في shard واحد = "أوردراتي" query واحدة).', 'Orders: monthly partitions; beyond one primary, shard by `user_id` (all of a user\'s orders on one shard = "my orders" is a single-shard query).'],
          ['Inventory: shard بـ `variant_id`؛ كل reservation بيلمس shard واحد لكل item.', 'Inventory: shard by `variant_id`; each reservation touches one shard per item.'],
          ['Autoscaling قبل العروض (pre-warm) لأن الـ autoscaling العادي بياخد 3-5 دقايق وده متأخر جداً لأول دقيقة في السيل.', 'Pre-scale before sales because reactive autoscaling takes 3–5 minutes — too late for the sale\'s first minute.'],
        ),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ['SSR/ISR لصفحات المنتجات عشان الـ SEO و LCP < 2.5s (راجع [[nextjs]]).', 'SSR/ISR for product pages for SEO and LCP < 2.5s (see [[nextjs]]).'],
          ['Keyset pagination في الـ listing بدل OFFSET — صفحة 500 بـ OFFSET بتقرا 10k row وترميهم.', 'Keyset pagination in listings instead of OFFSET — page 500 with OFFSET reads and discards 10k rows.'],
          ['Async كل حاجة مش لازمة للـ response: الإيميل، الفاتورة PDF، تحديث الـ recommendations.', 'Async everything not needed for the response: email, PDF invoice, recommendation updates.'],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        ul(
          ['Hot SKU lock contention (اتشرح فوق).', 'Hot-SKU lock contention (covered above).'],
          ['الـ payment gateway: latency 1-3s ومحدود بـ rate limit من الـ provider. الحل: الـ checkout مايستناش الدفع synchronously — بيرجع client_secret والـ confirmation بتيجي بـ webhook.', 'The payment gateway: 1–3s latency and provider rate limits. Fix: checkout does not wait for payment synchronously — it returns a client_secret and confirmation arrives via webhook.'],
          ['Search reindex كامل بياخد ساعات؛ استخدم alias swap (`products_v2` → alias `products`) عشان zero-downtime.', 'A full search reindex takes hours; use alias swapping (`products_v2` → alias `products`) for zero downtime.'],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        table(
          [t('السيناريو', 'Scenario'), t('الـ Mitigation', 'Mitigation')],
          [t('العميل داس "ادفع" مرتين / الشبكة قطعت', 'Customer taps "Pay" twice / network drop'), t('Idempotency-Key على الـ checkout + orderId كـ idempotency key عند الـ gateway', 'Idempotency-Key on checkout + orderId as the gateway idempotency key')],
          [t('الـ webhook موصلش', 'Webhook never arrives'), t('reconciliation job كل 5 دقايق يسأل الـ gateway عن الأوردرات RESERVED أقدم من 10 دقايق', 'Reconciliation job every 5 min queries the gateway for RESERVED orders older than 10 min')],
          [t('الـ webhook وصل مرتين', 'Webhook arrives twice'), t('unique على `psp_ref` + state machine: PAID → PAID تعتبر no-op', 'Unique on `psp_ref` + state machine: PAID → PAID is a no-op')],
          [t('الدفع نجح بعد ما الـ reservation انتهت', 'Payment succeeds after reservation expired'), t('حاول reserve تاني؛ لو مفيش مخزون → refund أوتوماتيك + اعتذار + كوبون', 'Try to re-reserve; if no stock → automatic refund + apology + coupon')],
          [t('Kafka واقع', 'Kafka down'), t('الـ outbox بيفضل في الـ DB والـ relay يكمل لما يرجع — مفيش events بتضيع', 'Outbox rows stay in the DB and the relay resumes — no events lost')],
          [t('Elasticsearch واقع', 'Elasticsearch down'), t('fallback لـ Postgres search بسيط (category + ILIKE) مع feature محدودة', 'Fall back to a basic Postgres search (category + ILIKE) with limited features')],
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('البديل', 'Alternative'), t('ليه', 'Why')],
          [t('Reservation بـ TTL 15 دقيقة', 'Reservation with 15-min TTL'), t('خصم عند الدفع فقط', 'Decrement only at payment'), t('العميل مايتفاجئش إن المنتج خلص بعد ما دخل بيانات الكارت؛ التكلفة: مخزون "محجوز" ممكن ميتباعش', 'Customers are not surprised by stock-outs after entering card details; cost: stock may sit reserved unsold')],
          ['Orchestrated saga', 'Choreography', t('الـ flow واضح في مكان واحد وأسهل في الـ debugging', 'The flow is explicit in one place and easier to debug')],
          ['Outbox', t('publish مباشر بعد الـ commit', 'Publish directly after commit'), t('مفيش dual-write: لو الـ app وقع بين الـ commit والـ publish مش هنخسر event', 'No dual-write: a crash between commit and publish cannot lose an event')],
          [t('Redis للكارت', 'Redis for carts'), 'Postgres', t('writes كتير ومش critical؛ Redis AOF كل ثانية كفاية', 'High write volume and non-critical; Redis AOF every second is enough')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ['Recommendations ("ناس اشترت كمان") من الـ order events.', 'Recommendations ("customers also bought") from order events.'],
          ['Multi-warehouse inventory: نختار المخزن الأقرب للعنوان وقت الـ reservation.', 'Multi-warehouse inventory: pick the nearest warehouse to the address at reservation time.'],
          ['Fraud scoring قبل الـ capture (velocity checks، device fingerprint).', 'Fraud scoring before capture (velocity checks, device fingerprint).'],
          ['Virtual waiting room للـ flash sales.', 'A virtual waiting room for flash sales.'],
        ),
        mistake(
          'أشهر غلطة: تخزين الفلوس كـ `FLOAT`. `0.1 + 0.2 = 0.30000000000000004` — في مليون أوردر ده فرق حقيقي في الحسابات. استخدم integer cents أو `NUMERIC(12,2)`.',
          'The most famous mistake: storing money as `FLOAT`. `0.1 + 0.2 = 0.30000000000000004` — across a million orders that is a real accounting discrepancy. Use integer cents or `NUMERIC(12,2)`.',
        ),
        best(
          'اكتب الـ order كـ state machine صريحة (PENDING → RESERVED → PAID → SHIPPED) وارفض أي transition مش مسموح بيه في الكود و في الـ DB.',
          'Model the order as an explicit state machine (PENDING → RESERVED → PAID → SHIPPED) and reject illegal transitions in code and in the DB.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه أضمن طريقة لمنع بيع آخر قطعة لاتنين؟', 'Safest way to avoid selling the last unit twice?'),
        options: [
          t('SELECT للمخزون وبعدين UPDATE لو > 0', 'SELECT stock, then UPDATE if > 0'),
          t('UPDATE مشروط `WHERE on_hand - reserved >= qty` والتشيك على عدد الـ rows', 'A conditional `UPDATE ... WHERE on_hand - reserved >= qty` and check affected rows'),
          t('cache المخزون في الـ frontend', 'Cache stock in the frontend'),
          t('cron job كل دقيقة', 'A cron job every minute'),
        ],
        answer: 1,
        explanation: t('الـ conditional update atomic تحت الـ row lock؛ الـ read-then-write فيه race condition.', 'The conditional update is atomic under the row lock; read-then-write has a race.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ outbox pattern بيحل إيه؟', 'What does the outbox pattern solve?'),
        options: [t('الـ caching', 'Caching'), t('الـ dual-write بين الـ DB والـ message broker', 'The dual write between the DB and the message broker'), t('الـ authentication', 'Authentication'), t('الـ search', 'Search')],
        answer: 1,
        explanation: t('الـ event بيتكتب في نفس الـ transaction مع الأوردر، وrelay منفصل بيبعته.', 'The event is written in the same transaction as the order and a separate relay publishes it.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه order_items بيخزن السعر وقت الشراء؟', 'Why does order_items store the price at purchase time?'),
        options: [t('للأداء بس', 'Performance only'), t('لأن السعر ممكن يتغير بعدين والأوردر لازم يفضل مطابق للي اتدفع', 'Prices change later and the order must match what was paid'), t('غلطة في التصميم', 'A design mistake'), t('عشان الـ search', 'For search')],
        answer: 1,
        explanation: t('ده snapshot تاريخي — denormalization مقصود.', 'It is a historical snapshot — deliberate denormalization.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صمم state machine للأوردر', 'Design the order state machine'),
        difficulty: 'advanced',
        requirements: [
          t('عرّف الحالات والـ transitions المسموحة (PENDING، RESERVED، PAID، SHIPPED، DELIVERED، CANCELLED، REFUNDED).', 'Define states and allowed transitions (PENDING, RESERVED, PAID, SHIPPED, DELIVERED, CANCELLED, REFUNDED).'),
          t('اكتب function `transition(order, event)` بترفض أي حاجة غير مسموحة.', 'Write `transition(order, event)` that rejects anything not allowed.'),
          t('الـ webhook المكرر لازم يبقى no-op.', 'Duplicate webhooks must be no-ops.'),
        ],
        hints: [t('استخدم map من state لـ events مسموحة.', 'Use a map from state to allowed events.'), t('في الـ DB استخدم `UPDATE ... WHERE status = $expected`.', 'In the DB use `UPDATE ... WHERE status = $expected`.')],
        solution: {
          lang: 'typescript',
          code: `type Status = 'PENDING' | 'RESERVED' | 'PAID' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
type Event = 'RESERVE' | 'PAY' | 'SHIP' | 'DELIVER' | 'CANCEL' | 'REFUND';

const NEXT: Record<Status, Partial<Record<Event, Status>>> = {
  PENDING:   { RESERVE: 'RESERVED', CANCEL: 'CANCELLED' },
  RESERVED:  { PAY: 'PAID', CANCEL: 'CANCELLED' },
  PAID:      { SHIP: 'SHIPPED', REFUND: 'REFUNDED' },
  SHIPPED:   { DELIVER: 'DELIVERED' },
  DELIVERED: { REFUND: 'REFUNDED' },
  CANCELLED: {},
  REFUNDED:  {},
};

export async function transition(db: Db, orderId: string, from: Status, event: Event) {
  const to = NEXT[from][event];
  if (!to) throw new Error(\`illegal \${event} from \${from}\`);
  // optimistic guard: only succeeds if nobody moved the order meanwhile
  const res = await db.query('UPDATE orders SET status=$1 WHERE id=$2 AND status=$3', [to, orderId, from]);
  if (res.rowCount === 0) {
    const cur = await db.one('SELECT status FROM orders WHERE id=$1', [orderId]);
    if (cur.status === to) return; // duplicate event → idempotent no-op
    throw new Error(\`conflict: order is \${cur.status}\`);
  }
}`,
        },
        explanation: t(
          'الـ map بيخلي القواعد declarative وسهل تتراجع. الـ `WHERE status = from` بيعمل optimistic concurrency: لو حد غيّر الحالة قبلنا، الـ update مش هيلمس حاجة. ولو الحالة الحالية هي اللي إحنا عايزينها، يبقى ده event مكرر فنتجاهله.',
          'The map keeps rules declarative and reviewable. `WHERE status = from` provides optimistic concurrency: if someone changed the state first, the update touches nothing. If the current state already equals the target, it is a duplicate event and we ignore it.',
        ),
      },
    ],
    interview: [
      {
        q: t('عندك flash sale على 1000 موبايل و 200 ألف واحد مستنيين. صمم الـ flow.', 'A flash sale has 1,000 phones and 200,000 waiting users. Design the flow.'),
        a: t(
          'المشكلة الأساسية هي contention على row واحد وموجة ترافيك. هعمل: (1) virtual waiting room على الـ edge بيدخل مثلاً 2000 مستخدم/ثانية بـ signed token، (2) الـ counter في Redis بـ Lua `DECRBY` مشروط — بيقبل أول 1000 بس في microseconds، (3) اللي نجح ياخد reservation بـ TTL 10 دقايق ويروح للدفع، والباقي ياخد "نفذت الكمية" فوراً بدل ما يستنى، (4) الـ Redis reservations بتتكتب في الـ DB async عبر queue، و reconciliation في الآخر. الـ DB مش بيشوف غير 1000 write مش 200 ألف.',
          'The core issues are contention on one row and a traffic wave. I would: (1) put a virtual waiting room at the edge admitting e.g. 2,000 users/s with a signed token, (2) keep the counter in Redis with a conditional Lua `DECRBY` — it accepts the first 1,000 in microseconds, (3) winners get a 10-minute reservation and proceed to payment while everyone else instantly sees "sold out" instead of waiting, (4) Redis reservations are persisted to the DB asynchronously via a queue, with reconciliation at the end. The DB sees ~1,000 writes, not 200,000.',
        ),
        level: 'advanced',
        kind: 'system-design',
        followUps: [t('لو Redis وقع في نص العرض؟', 'What if Redis crashes mid-sale?'), t('إزاي تمنع الـ bots؟', 'How do you stop bots?')],
        mistakes: [t('الاعتماد على `SELECT ... FOR UPDATE` على row واحد لكل الطلبات.', 'Relying on `SELECT ... FOR UPDATE` on a single row for all requests.')],
      },
      {
        q: t('العميل اشتكى إنه اتخصم مرتين. إيه الأسباب المحتملة وإزاي تمنعها؟', 'A customer was charged twice. Likely causes and prevention?'),
        a: t(
          'الأسباب: (1) retry من الـ client بعد timeout والسيرفر عمل أوردر جديد، (2) الـ server عمل retry للـ gateway من غير idempotency key، (3) اتنين tabs. المنع: Idempotency-Key من الـ client (UUID بيتولد مرة لكل محاولة checkout) مع unique constraint، وعند الـ gateway نبعت `orderId` كـ idempotency key فأي retry بيرجع نفس الـ payment intent. وكمان reconciliation يومي بين الـ PSP و orders يكتشف أي duplicate ويعمل refund أوتوماتيك.',
          'Causes: (1) a client retry after a timeout created a new order, (2) the server retried the gateway call without an idempotency key, (3) two tabs. Prevention: a client-generated Idempotency-Key (UUID per checkout attempt) backed by a unique constraint, and sending `orderId` as the gateway idempotency key so retries return the same payment intent. Plus a daily PSP-vs-orders reconciliation that detects duplicates and refunds automatically.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('الـ idempotency key بيتخزن قد إيه؟', 'How long do you keep idempotency keys?')],
        mistakes: [t('توليد الـ idempotency key على السيرفر — كده كل retry ياخد key جديد.', 'Generating the idempotency key on the server — every retry gets a new key.')],
      },
      {
        q: t('Microservices ولا monolith لمتجر جديد بفريق 6 مطورين؟', 'Microservices or monolith for a new store with a 6-developer team?'),
        a: t(
          'Modular monolith. فريق 6 مش هيقدر يشيل operational cost بتاع 6 services (deployments، tracing، network failures، data consistency). بس هقسم الكود لـ modules بنفس الـ bounded contexts (catalog، cart، orders، inventory، payments) وكل module يملك جداوله ومايعملش join على جداول module تاني. كده لو الـ inventory احتاج scaling منفصل في الـ flash sales نقدر نطلعه service من غير إعادة كتابة.',
          'A modular monolith. Six developers cannot absorb the operational cost of six services (deployments, tracing, network failures, data consistency). But I would split the code into modules along the same bounded contexts (catalog, cart, orders, inventory, payments), each owning its tables with no cross-module joins. If inventory later needs independent scaling for flash sales, it can be extracted without a rewrite.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إمتى تفصل أول service؟', 'When would you extract the first service?')],
        mistakes: [t('الرد بـ "microservices عشان الـ scalability" من غير ذكر التكلفة.', 'Answering "microservices for scalability" without discussing cost.')],
      },
    ],
    related: ['case-studies-booking', 'case-studies-notifications', 'projects-ecommerce', 'distributed', 'caching-messaging', 'db-design', 'api-design'],
    realWorld: [
      t('Amazon و Noon و Jumia بيستخدموا reservations بـ TTL وقت الـ checkout.', 'Amazon, Noon and Jumia use time-limited reservations during checkout.'),
      t('Stripe و Paymob بيدعموا idempotency keys و webhooks موقّعة — نفس الـ flow اللي شرحناه.', 'Stripe and Paymob support idempotency keys and signed webhooks — exactly the flow described.'),
      t('Shopify بيستخدم modular monolith ضخم (Rails) بحدود واضحة بين الـ components.', 'Shopify runs a huge modular monolith (Rails) with strict component boundaries.'),
    ],
  },
];
export default lessons;
