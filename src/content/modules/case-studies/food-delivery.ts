import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-food-delivery',
    title: t('تصميم تطبيق توصيل أكل (زي Talabat و Uber Eats)', 'Designing a Food Delivery Platform (like Talabat / Uber Eats)'),
    summary: t(
      'تصميم منصة توصيل أكل: الـ order state machine، تتبع مواقع الـ couriers لحظياً بـ geo index، الـ dispatch (توزيع الطلبات على المناديب)، الـ ETA، الدفع والتسوية، والتعامل مع ذروة وقت الغدا.',
      'Designing a food delivery platform: the order state machine, real-time courier location tracking with a geo index, dispatch (assigning orders to couriers), ETAs, payments and settlement, and handling the lunch-time peak.',
    ),
    difficulty: 'advanced',
    minutes: 28,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['case-studies-ecommerce', 'case-studies-notifications'],
    objectives: [
      t('تصمم order state machine فيها 3 أطراف (عميل، مطعم، مندوب)', 'Design an order state machine with three parties (customer, restaurant, courier)'),
      t('تستقبل وتخزن مواقع آلاف الـ couriers كل 4 ثواني من غير ما تقتل الـ DB', 'Ingest and store thousands of courier locations every 4 seconds without killing the DB'),
      t('تستخدم geo indexes (Geohash / H3 / Redis GEO) للبحث عن أقرب مندوب', 'Use geo indexes (Geohash / H3 / Redis GEO) to find the nearest courier'),
      t('تصمم dispatch بيوازن بين وقت التوصيل وكفاءة المناديب', 'Design dispatch that balances delivery time and courier efficiency'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          "الساعة 2 الضهر في القاهرة، 40 ألف واحد طالبين غدا في نفس الوقت. كل طلب محتاج: مطعم يقبله ويجهزه، مندوب قريب ياخده في الوقت الصح (مش يوصل المطعم والأكل لسه بيتعمل، ومش يتأخر والأكل يبرد)، والعميل شايف الموتوسيكل بيتحرك على الخريطة. ده أصعب من الـ e-commerce العادي لأن فيه **3 أطراف** و**مكان بيتغير كل ثانية** و**وقت حرج** (الأكل بيبرد).",
          "It is 2 PM in Cairo and 40,000 people are ordering lunch at once. Each order needs a restaurant to accept and prepare it, a nearby courier to pick it up at the right moment (not arriving while the food is still cooking, not so late it gets cold), and a customer watching the motorbike move on a map. It is harder than ordinary e-commerce because there are **three parties**, **locations changing every second**, and **time pressure** (food gets cold).",
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ["العميل: يتصفح المطاعم اللي بتوصل لعنوانه، يعمل order، يدفع (كارت، محفظة، كاش عند الاستلام)، ويتابع الطلب لايف.", "Customer: browse restaurants delivering to their address, place an order, pay (card, wallet, cash on delivery), and track it live."],
          ["المطعم: يستقبل الطلب على tablet، يقبل/يرفض، يحدد وقت التجهيز، ويقول \"جاهز\".", "Restaurant: receive orders on a tablet, accept/reject, set prep time, and mark \"ready\"."],
          ["المندوب: يبقى online/offline، يستقبل عرض توصيل ويقبله، navigation، ويأكد الاستلام والتسليم.", "Courier: go online/offline, receive and accept delivery offers, navigate, confirm pickup and drop-off."],
          ["ETA بيتحدث طول الطلب، وإشعارات في كل خطوة.", "An ETA updated throughout, with notifications at each step."],
          ["التسوية: عمولة المنصة، فلوس المطعم، أجر المندوب، والكاش اللي مع المندوب.", "Settlement: platform commission, restaurant payout, courier pay, and cash held by couriers."],
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target'), t('ليه', 'Why')],
          [t('الحجم', 'Scale'), t('3M طلب/يوم، 100k مندوب online في الذروة، 200k مطعم', '3M orders/day, 100k couriers online at peak, 200k restaurants'), t('افتراض لسوق إقليمي كبير', 'Assumption for a large regional market')],
          [t('تحديث الموقع', 'Location update'), t('كل 4 ثواني لكل مندوب نشط', 'Every 4 s per active courier'), t('خريطة لايف ناعمة', 'Smooth live map')],
          [t('Dispatch latency', 'Dispatch latency'), t('مندوب معيّن خلال 30 ثانية من القبول', 'Courier assigned within 30 s of acceptance'), t('الوقت = أكل بارد', 'Time = cold food')],
          ['Availability', '99.95%', t('وقفة 10 دقائق وقت الغدا = خسارة ضخمة', 'A 10-minute outage at lunch = huge loss')],
          [t('Consistency', 'Consistency'), t('strong لحالة الطلب والدفع، eventual للموقع', 'Strong for order state and payment, eventual for location'), t('موقع متأخر ثانيتين مش مشكلة', 'A location 2 s stale is fine')],
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          Orders: 3M/day; 40% in the 2-hour lunch peak → 1.2M / 7,200 s ≈ 170 orders/s peak
          Order state changes: ~10 per order → ~1,700 writes/s peak on the orders DB

          Courier locations: 100k online / 4 s = 25,000 updates/s
            each ≈ 100 bytes (courierId, lat, lng, heading, speed, ts)
            25k * 100 B = 2.5 MB/s ingest; 216 GB/day if we kept every point
          Live tracking reads: ~150k customers watching * 1 poll/5 s = 30k reads/s

          Menu browsing: 10M DAU * 20 views ≈ 200M/day ≈ 2,300/s avg, ~10k/s peak  (CDN + cache)
        `, {
          notes: [
            [4, "25 ألف write في الثانية للمواقع — ده أكبر write load في النظام كله، وأكبر بكتير من الطلبات نفسها.", "25k location writes per second — the biggest write load in the whole system, far larger than orders themselves."],
            [6, "ماينفعش نخزن كل نقطة في Postgres بـ UPDATE — هنستخدم in-memory store للموقع الحالي و stream للتاريخ.", "We cannot store every point in Postgres with UPDATEs — use an in-memory store for current position and a stream for history."],
          ],
        }),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart TB
            CA["Customer app"] --> GW["API gateway"]
            RA["Restaurant tablet"] --> GW
            DA["Courier app"] --> LOC["Location ingest - WebSocket / UDP-like"]
            DA --> GW
            GW --> CAT["Catalog + search"]
            GW --> ORD["Order service - state machine"]
            GW --> PAY["Payment service"]
            CAT --> ES[("Elasticsearch - restaurants, geo")]
            CAT --> MC[("Redis - menus")]
            ORD --> ODB[("Orders DB - Postgres sharded by city")]
            ORD --> K[["Kafka - order events"]]
            LOC --> GEO[("Redis GEO / H3 index - current positions")]
            LOC --> LK[["Kafka - location stream"]]
            LK --> HIST[("Cassandra / S3 - location history")]
            K --> DISP["Dispatch service"]
            DISP --> GEO
            DISP --> ETA["ETA service - ML model"]
            DISP --> PUSH["Push / WebSocket gateway"]
            K --> NOTIF["Notifications"]
            K --> LEDGER["Ledger + settlement"]
            PUSH --> DA
            PUSH --> CA
        `, t('الطلبات والمواقع ماشيين في طريقين مختلفين تماماً: الطلبات transactional، والمواقع stream سريع.', 'Orders and locations travel completely different paths: orders are transactional, locations are a fast stream.')),
      ]),
      sec('components', t('مسؤوليات كل component', 'Component responsibilities'), [
        table(
          [t('Component', 'Component'), t('المسؤولية', 'Responsibility'), t('ملاحظات', 'Notes')],
          ['Catalog', t('المطاعم، المنيوهات، المناطق اللي بيوصلها كل مطعم', 'Restaurants, menus, delivery zones'), t('read-heavy جداً، CDN + Redis', 'Extremely read-heavy; CDN + Redis')],
          ['Order service', t('الـ state machine، التحقق من الانتقالات، الـ outbox', 'State machine, transition validation, outbox'), t('مصدر الحقيقة لحالة الطلب', 'Source of truth for order state')],
          ['Location ingest', t('يستقبل GPS من المناديب، يحدّث الـ geo index، ويبعت للـ stream', 'Receives courier GPS, updates the geo index, publishes to the stream'), t('مابيكتبش في Postgres', 'Never writes to Postgres')],
          ['Dispatch', t('يختار أنسب مندوب لكل طلب ويبعتله عرض', 'Chooses the best courier per order and sends an offer'), t('stateful لكل مدينة؛ batching كل بضع ثواني', 'Stateful per city; batches every few seconds')],
          ['ETA service', t('يتوقع وقت التجهيز والطريق والتسليم', 'Predicts prep, travel and handoff time'), t('ML على البيانات التاريخية', 'ML on historical data')],
          ['Push gateway', t('WebSocket للتطبيقات المفتوحة، FCM/APNs للمقفولة', 'WebSockets for open apps, FCM/APNs for closed ones'), t('شوف [[case-studies-notifications]]', 'See [[case-studies-notifications]]')],
          ['Ledger', t('قيود double-entry لكل فلوس بتتحرك', 'Double-entry records for every money movement'), t('الكاش مع المندوب = دين عليه', 'Cash held by a courier = a liability on them')],
        ),
      ]),
      sec('schema', t('الـ Database schema', 'Database schema'), [
        diagram(`
          erDiagram
            RESTAURANTS ||--o{ MENU_ITEMS : serves
            CUSTOMERS ||--o{ ORDERS : places
            RESTAURANTS ||--o{ ORDERS : fulfils
            ORDERS ||--|{ ORDER_ITEMS : contains
            ORDERS ||--o{ ORDER_EVENTS : history
            COURIERS ||--o{ DELIVERIES : performs
            ORDERS ||--o| DELIVERIES : "delivered by"
            ORDERS {
              uuid id PK
              int city_id
              bigint customer_id
              bigint restaurant_id
              string status
              int total_cents
              string payment_method
              int version
              timestamptz promised_at
            }
            DELIVERIES {
              uuid order_id PK
              bigint courier_id
              string status
              timestamptz assigned_at
              timestamptz picked_up_at
              timestamptz delivered_at
            }
            ORDER_EVENTS {
              uuid order_id
              bigint seq
              string type
              json payload
              timestamptz at
            }
        `),
        code('sql', `
          CREATE TABLE orders (
            id             uuid PRIMARY KEY,
            city_id        int    NOT NULL,          -- shard key: an order never crosses cities
            customer_id    bigint NOT NULL,
            restaurant_id  bigint NOT NULL,
            status         text   NOT NULL,
            total_cents    int    NOT NULL,
            payment_method text   NOT NULL CHECK (payment_method IN ('CARD','WALLET','CASH')),
            version        int    NOT NULL DEFAULT 0,
            promised_at    timestamptz,
            created_at     timestamptz NOT NULL DEFAULT now()
          );
          CREATE INDEX ON orders (restaurant_id, created_at DESC)
            WHERE status IN ('PLACED','ACCEPTED','PREPARING','READY');   -- restaurant's live board

          CREATE TABLE order_items (
            order_id    uuid REFERENCES orders(id),
            item_id     bigint,
            name        text NOT NULL,           -- snapshot: menu can change later
            unit_cents  int  NOT NULL,           -- snapshot of price at order time
            qty         int  NOT NULL CHECK (qty > 0),
            options     jsonb,                   -- "no onions", "extra cheese"
            PRIMARY KEY (order_id, item_id)
          );
        `, {
          notes: [
            [3, "Sharding بالمدينة منطقي جداً: الطلب والمطعم والمندوب كلهم في نفس المدينة، والـ dispatch بيشتغل لكل مدينة لوحدها.", "Sharding by city is natural: order, restaurant and courier are all in one city, and dispatch runs per city."],
            [8, "الـ version للـ optimistic concurrency على الـ state machine.", "version provides optimistic concurrency for the state machine."],
            [13, "Partial index للطلبات النشطة بس — شاشة المطعم بتعمل poll عليه كتير.", "A partial index for active orders only — the restaurant screen polls it often."],
            [18, "لازم تعمل snapshot للاسم والسعر؛ لو المطعم غيّر السعر بكرة، الفاتورة القديمة ماتتغيرش.", "Snapshot name and price; if the restaurant changes the price tomorrow, old receipts must not change."],
          ],
        }),
      ]),
      sec('state-machine', t('الـ Order state machine', 'The order state machine'), [
        diagram(`
          stateDiagram-v2
            [*] --> PLACED
            PLACED --> ACCEPTED: restaurant accepts
            PLACED --> REJECTED: restaurant rejects or 3 min timeout
            ACCEPTED --> PREPARING
            PREPARING --> READY: restaurant marks ready
            ACCEPTED --> COURIER_ASSIGNED: dispatch
            PREPARING --> COURIER_ASSIGNED: dispatch
            READY --> PICKED_UP: courier confirms
            COURIER_ASSIGNED --> PICKED_UP
            PICKED_UP --> DELIVERED: courier confirms + PIN
            PLACED --> CANCELLED: customer cancels
            ACCEPTED --> CANCELLED: support only
            REJECTED --> [*]
            DELIVERED --> [*]
            CANCELLED --> [*]
        `),
        p(
          "لاحظ إن الـ courier assignment **موازي** للتجهيز، مش بعده. لو استنينا المطعم يقول \"جاهز\" وبعدين ندور على مندوب، الأكل هيستنى 10 دقائق. الـ dispatch بيحسب: \"الأكل هيجهز كمان 12 دقيقة، والمندوب ده على بعد 9 دقائق\" فيعيّنه في الوقت اللي يخليه يوصل مع جهوزية الأكل.",
          "Note that courier assignment runs **in parallel** with preparation, not after. If we waited for \"ready\" before looking for a courier, the food would sit for 10 minutes. Dispatch reasons: \"food is ready in 12 minutes, this courier is 9 minutes away\" and assigns at the moment that makes arrival coincide with readiness.",
        ),
        code('typescript', `
          const transitions: Record<string, Record<string, string>> = {
            PLACED:           { ACCEPT: 'ACCEPTED', REJECT: 'REJECTED', CANCEL: 'CANCELLED' },
            ACCEPTED:         { START: 'PREPARING', ASSIGN: 'COURIER_ASSIGNED' },
            PREPARING:        { READY: 'READY', ASSIGN: 'COURIER_ASSIGNED' },
            COURIER_ASSIGNED: { PICKUP: 'PICKED_UP' },
            READY:            { PICKUP: 'PICKED_UP' },
            PICKED_UP:        { DELIVER: 'DELIVERED' },
          };

          async function apply(orderId: string, event: string, actor: Actor) {
            const o = await db.one('SELECT status, version FROM orders WHERE id = $1', [orderId]);
            const next = transitions[o.status]?.[event];
            if (!next) throw new Conflict(\`\${event} not allowed in \${o.status}\`);
            assertActorAllowed(actor, event);              // only the restaurant can ACCEPT, etc.
            const res = await db.result(
              'UPDATE orders SET status = $1, version = version + 1 WHERE id = $2 AND version = $3',
              [next, orderId, o.version]);
            if (res.rowCount === 0) throw new Conflict('order changed concurrently, retry');
            await outbox.add('OrderStatusChanged', { orderId, from: o.status, to: next });
          }
        `, {
          notes: [
            [13, "أي انتقال مش موجود في الجدول مرفوض — مثلاً DELIVER على طلب لسه PLACED.", "Any transition not in the table is rejected — e.g. DELIVER on a PLACED order."],
            [14, "كل event ليه actor مسموح بيه: المطعم بس يعمل ACCEPT، المندوب المعيّن بس يعمل PICKUP.", "Each event has an allowed actor: only the restaurant may ACCEPT, only the assigned courier may PICKUP."],
            [17, "الـ version check بيمنع race زي: العميل بيلغي في نفس اللحظة اللي المطعم بيقبل فيها.", "The version check prevents races like the customer cancelling at the same moment the restaurant accepts."],
          ],
        }),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        code('http', `
          GET  /v1/restaurants?lat=30.0444&lng=31.2357&cuisine=koshary&cursor=...
          GET  /v1/restaurants/551/menu                       (CDN-cached, ETag)

          POST /v1/orders
          Idempotency-Key: 0b7e...
          { "restaurantId": 551, "items": [ { "itemId": 9, "qty": 2, "options": ["extra-dakka"] } ],
            "addressId": 18, "paymentMethod": "CARD", "paymentMethodId": "pm_..." }
          → 201 { "orderId": "o_3f..", "status": "PLACED", "etaMinutes": [35, 45], "totalCents": 18500 }

          GET  /v1/orders/o_3f../track     → 200 { "status": "PICKED_UP", "courier": { "lat": 30.05, "lng": 31.24,
                                                  "heading": 120 }, "etaMinutes": 8 }
          WS   /v1/orders/o_3f../live      ← server pushes status + location every 4 s

          # Restaurant
          POST /v1/restaurant/orders/o_3f../accept   { "prepMinutes": 15 }
          POST /v1/restaurant/orders/o_3f../ready

          # Courier
          POST /v1/courier/location    { "lat": 30.05, "lng": 31.24, "heading": 120, "speed": 8.3, "ts": 1764500000 }
          POST /v1/courier/offers/of_7../accept
          POST /v1/courier/orders/o_3f../deliver   { "pin": "4821" }
        `, {
          notes: [
            [8, "الـ ETA بيترجع كـ range مش رقم واحد — أصدق مع العميل.", "The ETA is returned as a range, not a single number — more honest."],
            [12, "WebSocket للتتبع؛ fallback لـ polling كل 5 ثواني لو الـ WS اتقطع.", "WebSocket for tracking; fallback to polling every 5 s if the WS drops."],
            [21, "الـ PIN بيمنع مندوب يقول \"سلمت\" وهو ماسلمش.", "The PIN prevents a courier claiming delivery without delivering."],
          ],
        }),
      ]),
      sec('location', t('تتبع المواقع والـ geo index', 'Location tracking and the geo index'), [
        p(
          "25 ألف update في الثانية. الحل: الموقع **الحالي** بس في الذاكرة (Redis GEO أو in-memory grid في الـ dispatch)، والتاريخ في Kafka ثم storage رخيص. Postgres مايشوفش ولا نقطة.",
          "25k updates per second. The solution: only the **current** position in memory (Redis GEO or an in-memory grid in dispatch), and history to Kafka then cheap storage. Postgres never sees a single point.",
        ),
        code('bash', `
          # Redis GEO uses a geohash-encoded sorted set under the hood
          GEOADD couriers:cairo:idle 31.2357 30.0444 courier:812
          GEOADD couriers:cairo:idle 31.2401 30.0479 courier:913

          # Couriers within 3 km of the restaurant, nearest first
          GEOSEARCH couriers:cairo:idle FROMLONLAT 31.2380 30.0460 BYRADIUS 3 km ASC COUNT 20 WITHDIST

          # Busy couriers are moved out of the idle set
          ZREM couriers:cairo:idle courier:812
          GEOADD couriers:cairo:busy 31.2357 30.0444 courier:812
        `, {
          notes: [
            [2, "خلي بالك: Redis بياخد longitude الأول وبعدين latitude — غلطة مشهورة.", "Careful: Redis takes longitude first, then latitude — a classic mistake."],
            [6, "GEOSEARCH بيرجع أقرب 20 في خط مستقيم — المسافة الحقيقية على الطريق بتتحسب بعدين لعدد صغير.", "GEOSEARCH returns the nearest 20 as the crow flies — real road distance is computed afterwards for a small shortlist."],
          ],
          output: `
            1) 1) "courier:812"
               2) "0.2701"
            2) 1) "courier:913"
               2) "0.3315"
          `,
        }),
        table(
          [t('الـ Index', 'Index'), t('الفكرة', 'Idea'), t('مناسب لـ', 'Good for')],
          ['Geohash', t('بيحوّل (lat,lng) لـ string؛ prefix مشترك = قرب', 'Encodes (lat,lng) as a string; shared prefix = proximity'), t('بسيط، Redis GEO بيستخدمه', 'Simple; used by Redis GEO')],
          ['Uber H3', t('خلايا سداسية بـ resolutions؛ كل الجيران على نفس المسافة', 'Hexagonal cells at resolutions; all neighbours equidistant'), t('تسعير المناطق والـ supply/demand', 'Zone pricing and supply/demand')],
          ['Quadtree', t('تقسيم المساحة لـ 4 لحد ما كل خلية فيها عدد قليل', 'Split space into 4 until each cell holds few points'), t('كثافة غير متساوية (وسط البلد مقابل الصحراوي)', 'Uneven density (downtown vs desert road)')],
          ['PostGIS', t('R-tree/GiST index في Postgres', 'R-tree/GiST index in Postgres'), t('مناطق التوصيل الثابتة، مش 25k update/s', 'Static delivery zones, not 25k updates/s')],
        ),
        tip(
          "الـ courier app ماتبعتش كل 4 ثواني لو المندوب واقف. Adaptive: كل 4 ثواني وهو ماشي، كل 30 ثانية وهو واقف. ده بيوفر بطارية المندوب و 40% من الـ traffic.",
          "The courier app should not send every 4 s when stationary. Adaptive: every 4 s while moving, every 30 s while stopped. This saves the courier's battery and ~40% of traffic.",
        ),
      ]),
      sec('dispatch', t('الـ Dispatch: مين ياخد الطلب؟', 'Dispatch: who gets the order?'), [
        p(
          "الحل الساذج: \"أقرب مندوب فاضي\". المشكلة إن الـ greedy ده بيدي المندوب القريب لأول طلب، والطلب التاني اللي جه بعد ثانيتين مالقاش حد قريب. الأنظمة الحقيقية بتعمل **batching**: كل 5-10 ثواني تجمع الطلبات الجديدة والمناديب المتاحين في المنطقة، وتحل matching problem يقلل مجموع التكلفة.",
          "The naive approach: \"nearest idle courier\". The problem is that greedy assignment gives the nearby courier to the first order, and the order arriving two seconds later finds nobody close. Real systems **batch**: every 5-10 s collect new orders and available couriers in a zone and solve a matching problem minimising total cost.",
        ),
        code('text', `
          cost(order, courier) =
              w1 * |courier_arrival_at_restaurant - food_ready_time|     # idle wait or cold food
            + w2 * travel_time(restaurant → customer)
            + w3 * courier_idle_penalty                                  # fairness: spread work
            - w4 * stacking_bonus                                        # same restaurant, same direction

          every 5 s per zone:
            orders   = unassigned orders whose dispatch_at <= now + 2 min
            couriers = GEOSEARCH idle + couriers finishing within 5 min
            matrix   = routing engine (OSRM) travel times for top-K candidates only
            assign   = Hungarian algorithm / min-cost flow on the cost matrix
            send offers; offer expires in 30 s → re-dispatch in next round
        `, {
          notes: [
            [2, "أهم term: المندوب يوصل المطعم وقت ما الأكل يجهز بالظبط — لا يستنى، ولا الأكل يستناه.", "The key term: courier arrives exactly when food is ready — neither waits for the other."],
            [5, "Stacking: مندوب واحد ياخد طلبين من نفس المطعم رايحين نفس الاتجاه.", "Stacking: one courier takes two orders from the same restaurant heading the same way."],
            [10, "مانحسبش مصفوفة لكل المناديب × كل الطلبات — نختار أقرب K بالـ geo index الأول.", "We do not compute a matrix of every courier × every order — shortlist the nearest K with the geo index first."],
          ],
        }),
        diagram(`
          sequenceDiagram
            participant O as Order service
            participant K as Kafka
            participant D as Dispatch
            participant G as Geo index
            participant P as Push gateway
            participant C as Courier app
            O->>K: OrderAccepted prep 15 min
            K->>D: consume
            D->>D: schedule dispatch_at = ready - travel estimate
            D->>G: GEOSEARCH idle couriers near restaurant
            D->>D: batch match every 5 s
            D->>P: offer of_7 to courier 812, expires 30 s
            P->>C: push offer
            C->>D: accept
            D->>O: ASSIGN event, version check
            O->>K: CourierAssigned
            D->>G: move 812 idle to busy
        `),
        warn(
          "الـ offer لازم يتعمله **lock** على المندوب: ماينفعش مندوب ياخد عرضين في نفس الوقت ويقبل الاتنين. الـ dispatch service هو الـ owner الوحيد لحالة المندوب في المدينة (single writer per city partition) — ده بيشيل مشاكل الـ concurrency بالكامل.",
          "An offer must **lock** the courier: a courier must never receive two offers simultaneously and accept both. The dispatch service is the sole owner of courier state in a city (single writer per city partition) — this removes concurrency problems entirely.",
        ),
      ]),
      sec('data-flow', t('مسار الطلب من الأول للآخر', 'End-to-end order flow'), [
        ol(
          ["العميل يعمل POST /orders؛ الـ order service يتحقق من المنيو والأسعار والمنطقة، ويعمل authorize للكارت (مش capture).", "The customer POSTs /orders; the order service validates menu, prices and zone, and authorizes the card (not capture)."],
          ["Insert order PLACED + outbox event في transaction واحدة.", "Insert order PLACED + outbox event in one transaction."],
          ["الـ tablet بتاع المطعم بيستقبل الطلب (WebSocket + صوت تنبيه). لو ماقبلش خلال 3 دقائق، يتعمل auto-reject ونعمل void للـ authorization.", "The restaurant tablet receives it (WebSocket + alert sound). No acceptance within 3 minutes → auto-reject and void the authorization."],
          ["ACCEPTED بـ prepMinutes → الـ dispatch يجدول وقت البحث عن مندوب.", "ACCEPTED with prepMinutes → dispatch schedules when to look for a courier."],
          ["المندوب يقبل، يروح، يأكد الاستلام (PICKED_UP)؛ العميل شايفه على الخريطة.", "The courier accepts, travels, confirms pickup (PICKED_UP); the customer sees them on the map."],
          ["DELIVERED بالـ PIN → capture للكارت، قيود في الـ ledger (مطعم، منصة، مندوب)، وطلب تقييم.", "DELIVERED with PIN → capture the card, ledger entries (restaurant, platform, courier), and a rating prompt."],
        ),
      ]),
      sec('auth', t('الـ Authentication والصلاحيات', 'Authentication and authorization'), [
        ul(
          ["3 أنواع actors بـ 3 تطبيقات و scopes مختلفة في الـ JWT: `customer`, `restaurant:551`, `courier:812`.", "Three actor types with three apps and different JWT scopes: `customer`, `restaurant:551`, `courier:812`."],
          ["كل state transition بيتشيك إن الـ actor ده مسموحله: المندوب المعيّن للطلب ده بس يقدر يعمل PICKUP — مش أي مندوب.", "Every transition checks the actor is allowed: only the courier assigned to this order may PICKUP — not any courier."],
          ["الـ tracking endpoint بيرجع موقع المندوب **بس** للعميل صاحب الطلب و**بس** بين PICKED_UP و DELIVERED. بعد التسليم، الموقع مايبانش — خصوصية المندوب.", "The tracking endpoint returns courier location **only** to the order's customer and **only** between PICKED_UP and DELIVERED. After delivery the location disappears — courier privacy."],
          ["رقم تليفون العميل مايتعرضش للمندوب: number masking عن طريق مزود اتصالات.", "The customer's phone number is never shown to the courier: number masking via a telephony provider."],
          ["GPS spoofing: كشف السرعات المستحيلة (قفزة 5 كم في ثانيتين) وmock location flags على Android.", "GPS spoofing: detect impossible speeds (a 5 km jump in 2 s) and mock-location flags on Android."],
        ),
      ]),
      sec('caching', t('الـ Caching', 'Caching'), [
        ul(
          ["المنيوهات: CDN + Redis بـ TTL دقائق، و invalidation لما المطعم يعدل. الصور على CDN بـ URLs فيها version.", "Menus: CDN + Redis with a TTL of minutes, invalidated when the restaurant edits. Images on CDN with versioned URLs."],
          ["\"مين بيوصل لعنواني؟\": نحسب الـ H3 cell بتاعة العنوان، و cache لكل cell بقائمة المطاعم اللي بتغطيها (بتتغير نادراً).", "\"Who delivers to my address?\": compute the address's H3 cell and cache, per cell, the list of restaurants covering it (rarely changes)."],
          ["حالة المطعم (مفتوح، مشغول جداً، مقفول) في Redis بـ TTL قصير — بتتغير كتير وقت الذروة.", "Restaurant status (open, very busy, closed) in Redis with a short TTL — changes often at peak."],
          ["الموقع الحالي للمندوب أصلاً في الذاكرة؛ الـ tracking بيقرا منها مباشرة.", "Current courier location already lives in memory; tracking reads from it directly."],
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ["**كل حاجة partitioned بالمدينة**: orders DB، dispatch، geo index. القاهرة ماتأثرش على جدة. مدينة جديدة = partition جديد.", "**Everything partitioned by city**: orders DB, dispatch, geo index. Cairo does not affect Jeddah. A new city = a new partition."],
          ["المدن الكبيرة جداً بتتقسم لـ zones (H3 resolution 7) وكل zone ليها dispatch loop.", "Very large cities split into zones (H3 resolution 7), each with its own dispatch loop."],
          ["Location ingest stateless خلف load balancer، بيكتب في Redis cluster partitioned بالمدينة.", "Location ingest is stateless behind a load balancer, writing to a Redis cluster partitioned by city."],
          ["Kafka topics partitioned بـ order_id عشان events الطلب الواحد تفضل مرتبة.", "Kafka topics partitioned by order_id so a single order's events stay ordered."],
        ),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ["الـ dispatch بيحسب travel time لأقرب K=10 مناديب بس لكل طلب، مش للكل — بيخلي الـ matrix صغيرة.", "Dispatch computes travel times only for the nearest K=10 couriers per order — keeping the matrix small."],
          ["routing engine (OSRM/Valhalla) self-hosted بدل Google Maps API لكل نداء — أسرع وأرخص بمراحل في الحجم ده.", "A self-hosted routing engine (OSRM/Valhalla) instead of a Google Maps API call each time — far faster and cheaper at this volume."],
          ["التتبع: الـ WebSocket gateway بيعمل fan-out للموقع للعميل بس لما يتغير أكتر من 10 متر.", "Tracking: the WebSocket gateway fans out a position to the customer only when it moved more than 10 m."],
          ["الـ client بيعمل interpolation بين النقاط فالحركة تبان ناعمة رغم إن التحديث كل 4 ثواني.", "The client interpolates between points so movement looks smooth despite 4-second updates."],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        table(
          [t('الـ Bottleneck', 'Bottleneck'), t('العَرَض', 'Symptom'), t('الحل', 'Fix')],
          [t('مطعم مشهور وقت الذروة', 'Popular restaurant at peak'), t('الطلبات بتتراكم والـ ETA بيتضرب', 'Orders pile up, ETAs blow out'), t('حالة BUSY تزود وقت التجهيز أو توقف الطلبات مؤقتاً', 'A BUSY state that increases prep time or pauses orders')],
          [t('نقص مناديب في منطقة', 'Courier shortage in a zone'), t('طلبات من غير مندوب', 'Unassigned orders'), t('surge pay للمناديب، تقليل نطاق التوصيل، رسوم توصيل أعلى', 'Courier surge pay, shrink delivery radius, higher delivery fee')],
          [t('Hot partition (القاهرة)', 'Hot partition (Cairo)'), t('dispatch loop بطيء', 'Slow dispatch loop'), t('تقسيم لـ zones', 'Split into zones')],
          [t('Push للـ tablets', 'Pushes to tablets'), t('مطعم ماشافش الطلب', 'Restaurant did not see the order'), t('WebSocket + polling احتياطي + مكالمة آلية بعد دقيقتين', 'WebSocket + fallback polling + automated call after 2 minutes')],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        ul(
          ["**المندوب نت عنده قطع**: الموقع بيتجمد. الـ app بيعمل buffer للنقاط ويبعتها لما يرجع. الـ PICKUP/DELIVER بيتخزن offline ويتبعت بـ idempotency key.", "**Courier loses connectivity**: location freezes. The app buffers points and sends them on reconnect. PICKUP/DELIVER is stored offline and sent with an idempotency key."],
          ["**المندوب قبل وماتحركش 5 دقائق**: الـ dispatch بيكشف ده من الموقع ويعيد التعيين تلقائياً.", "**Courier accepted but has not moved in 5 minutes**: dispatch detects it from location and reassigns automatically."],
          ["**Dispatch service لمدينة وقع**: الـ state بتاعه (مين فاضي) بيتبني تاني من الـ geo index و Kafka خلال ثواني؛ standby replica بتاخد الـ partition.", "**A city's dispatch service crashes**: its state (who is idle) is rebuilt from the geo index and Kafka within seconds; a standby replica takes the partition."],
          ["**Payment provider وقع**: نقفل الدفع بالكارت مؤقتاً ونسيب الكاش والمحفظة (graceful degradation).", "**Payment provider down**: temporarily disable card payments and keep cash and wallet (graceful degradation)."],
          ["**Redis GEO ضاع**: المناديب هيبعتوا مواقعهم تاني خلال 4 ثواني — الـ state ده ephemeral بطبيعته ومش محتاج backup.", "**Redis GEO lost**: couriers resend locations within 4 s — this state is ephemeral by nature and needs no backup."],
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'We chose'), t('التمن', 'The cost')],
          [t('Batch dispatch كل 5 ثواني', 'Batch dispatch every 5 s'), t('matching أحسن عالمياً', 'Better global matching'), t('لحد 5 ثواني تأخير إضافي', 'Up to 5 s extra latency')],
          [t('الموقع في الذاكرة', 'Location in memory'), t('25k writes/s رخيصة', 'Cheap 25k writes/s'), t('ممكن نخسر آخر نقطة؛ مقبول', 'May lose the last point; acceptable')],
          [t('Sharding بالمدينة', 'Shard by city'), t('عزل وبساطة', 'Isolation and simplicity'), t('تقارير عابرة للمدن محتاجة data warehouse', 'Cross-city reports need a data warehouse')],
          [t('Authorize ثم capture بعد التسليم', 'Authorize then capture after delivery'), t('ماحدش يتخصم على طلب ماوصلش', 'No one charged for an undelivered order'), t('الـ authorization ممكن تنتهي في طلبات متأخرة جداً', 'Authorizations may lapse on very late orders')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ["ETA بـ ML بياخد في الاعتبار الزحمة والطقس وسرعة المطعم التاريخية.", "ML ETAs factoring traffic, weather and the restaurant's historical speed."],
          ["Dark stores و grocery delivery بنفس الـ dispatch.", "Dark stores and grocery delivery reusing the same dispatch."],
          ["Predictive positioning: نوجه المناديب الفاضيين للمناطق اللي متوقع فيها طلب.", "Predictive positioning: steer idle couriers to zones with forecast demand."],
          ["Multi-pickup routing (طلب من مطعمين) كـ vehicle routing problem.", "Multi-pickup routing (one order from two restaurants) as a vehicle routing problem."],
        ),
        best(
          "افصل الـ data حسب **سرعتها ومتطلبات الـ consistency بتاعتها**: حالة الطلب والفلوس في DB transactional، والمواقع في memory و streams. محاولة حط الاتنين في نفس الـ DB هي أشهر سبب لوقوع أنظمة التوصيل وقت الذروة.",
          "Split data by **velocity and consistency needs**: order state and money in a transactional DB, locations in memory and streams. Trying to put both in the same DB is the most common reason delivery systems collapse at peak.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t("ليه مانخزنش موقع المندوب كـ UPDATE في جدول Postgres كل 4 ثواني؟", "Why not store courier location as a Postgres UPDATE every 4 seconds?"),
        options: [
          t("Postgres مابيدعمش الأرقام العشرية", "Postgres lacks decimals"),
          t("25k updates/s على صفوف ساخنة = WAL و vacuum و replication lag ضخم لبيانات ephemeral أصلاً", "25k updates/s on hot rows = huge WAL, vacuum and replication lag for data that is ephemeral anyway"),
          t("عشان الأمان", "For security"),
          t("مفيش مشكلة", "No problem at all"),
        ],
        answer: 1,
        explanation: t("الموقع الحالي ينفع يتفقد ويتبني تاني في ثواني؛ مكانه الطبيعي الذاكرة.", "The current location can be lost and rebuilt in seconds; its natural home is memory."),
        difficulty: 'intermediate',
      },
      {
        q: t("إيه عيب الـ greedy dispatch (أقرب مندوب لكل طلب فوراً)؟", "What is the downside of greedy dispatch (nearest courier per order immediately)?"),
        options: [t("بطيء جداً", "Very slow"), t("قرارات محلية بتضر الطلبات اللي جاية بعدها بثواني", "Local decisions hurt orders arriving seconds later"), t("مابيشتغلش مع GPS", "Does not work with GPS"), t("مفيش عيب", "No downside")],
        answer: 1,
        explanation: t("الـ batching كل بضع ثواني بيسمح بـ matching يقلل التكلفة الكلية.", "Batching every few seconds enables matching that minimises total cost."),
        difficulty: 'advanced',
      },
      {
        q: t("في Redis `GEOADD`، الترتيب الصحيح للإحداثيات؟", "In Redis `GEOADD`, what is the coordinate order?"),
        options: ['lat lng', 'lng lat', t("أي ترتيب", "Any order"), t("geohash بس", "Geohash only")],
        answer: 1,
        explanation: t("longitude الأول — زي GeoJSON.", "Longitude first — like GeoJSON."),
        difficulty: 'beginner',
      },
      {
        q: t("ليه بنعمل snapshot لاسم وسعر الصنف في order_items؟", "Why snapshot item name and price in order_items?"),
        options: [t("للسرعة بس", "Only for speed"), t("عشان أي تعديل في المنيو بعدين مايغيرش الطلبات والفواتير القديمة", "So later menu edits do not change past orders and receipts"), t("مطلوب قانونياً في كل الدول", "Legally required everywhere"), t("عشان الـ cache", "For caching")],
        answer: 1,
        explanation: t("الطلب سجل تاريخي؛ لازم يفضل زي ما كان وقت الشراء.", "An order is a historical record; it must stay as it was at purchase time."),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Location ingest مع كشف الـ spoofing', 'Location ingest with spoof detection'),
        difficulty: 'intermediate',
        requirements: [
          t("اكتب handler يستقبل `{courierId, lat, lng, ts}` ويحدّث Redis GEO.", "Write a handler receiving `{courierId, lat, lng, ts}` that updates Redis GEO."),
          t("ارفض النقطة لو السرعة الضمنية من آخر نقطة أكبر من 150 كم/ساعة، أو لو الـ ts أقدم من آخر نقطة.", "Reject the point if the implied speed from the previous point exceeds 150 km/h, or if ts is older than the last point."),
          t("ابعت النقطة المقبولة لـ Kafka للتاريخ.", "Publish accepted points to Kafka for history."),
        ],
        hints: [t("استخدم معادلة haversine للمسافة.", "Use the haversine formula for distance.")],
        solution: {
          lang: 'typescript',
          code: `const R = 6371; // km
function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export async function ingest(p: { courierId: number; city: string; lat: number; lng: number; ts: number }) {
  const lastKey = 'loc:last:' + p.courierId;
  const prevRaw = await redis.get(lastKey);
  if (prevRaw) {
    const prev = JSON.parse(prevRaw);
    if (p.ts <= prev.ts) return { accepted: false, reason: 'stale' };
    const hours = (p.ts - prev.ts) / 3600;
    const speed = haversineKm(prev, p) / hours;
    if (speed > 150) {
      await flagSuspicious(p.courierId, speed);
      return { accepted: false, reason: 'impossible_speed' };
    }
  }
  const status = (await redis.hget('courier:status', String(p.courierId))) ?? 'idle';
  await redis.multi()
    .geoadd('couriers:' + p.city + ':' + status, p.lng, p.lat, 'courier:' + p.courierId)
    .set(lastKey, JSON.stringify({ lat: p.lat, lng: p.lng, ts: p.ts }), 'EX', 300)
    .exec();
  await kafka.send({ topic: 'courier-locations', messages: [{ key: String(p.courierId), value: JSON.stringify(p) }] });
  return { accepted: true };
}`,
        },
        explanation: t(
          "الـ key في Kafka هو courierId عشان نقاط المندوب الواحد تفضل مرتبة. الـ last point بـ TTL 5 دقائق فالمندوب اللي قفل التطبيق يختفي تلقائياً.",
          "The Kafka key is courierId so one courier's points stay ordered. The last point has a 5-minute TTL so a courier who closes the app disappears automatically.",
        ),
      },
    ],
    interview: [
      {
        q: t("صمم Uber Eats. ركز على الـ dispatch والتتبع.", "Design Uber Eats. Focus on dispatch and tracking."),
        a: t(
          "افصل مسارين: orders (Postgres sharded بالمدينة، state machine بـ version، outbox لـ Kafka) و locations (25k/s، in-memory geo index زي Redis GEO أو H3 grid، والتاريخ في Kafka → S3). الـ dispatch partitioned بالمدينة/zone، single writer لحالة المناديب، بيعمل batch كل 5 ثواني: shortlist بالـ geo index، travel times من OSRM، cost function تركز على إن المندوب يوصل مع جهوزية الأكل، وmin-cost matching. offer بـ TTL 30 ثانية. التتبع بـ WebSocket مع fallback polling.",
          "Separate two paths: orders (Postgres sharded by city, a versioned state machine, outbox to Kafka) and locations (25k/s, in-memory geo index such as Redis GEO or an H3 grid, history via Kafka to S3). Dispatch is partitioned by city/zone, a single writer for courier state, batching every 5 s: shortlist with the geo index, travel times from OSRM, a cost function centred on arriving when food is ready, and min-cost matching. Offers have a 30 s TTL. Tracking over WebSocket with polling fallback.",
        ),
        level: 'advanced',
        kind: 'system-design',
        followUps: [
          t("إزاي تحسب الـ ETA؟", "How do you compute the ETA?"),
          t("إزاي تتعامل مع الكاش اللي مع المناديب؟", "How do you handle cash held by couriers?"),
        ],
        mistakes: [t("تخزين المواقع في نفس DB الطلبات.", "Storing locations in the orders DB.")],
      },
      {
        q: t("إيه الفرق بين Geohash و H3؟", "What is the difference between Geohash and H3?"),
        a: t(
          "Geohash بيقسم الخريطة لمستطيلات متداخلة ويمثلها بـ string؛ القرب ≈ prefix مشترك، بس فيه edge cases عند حدود الخلايا وأحجام الخلايا بتختلف مع خط العرض. H3 بيستخدم سداسيات، وكل خلية ليها 6 جيران على نفس المسافة، فحسابات الجيران والـ k-ring أنضف — عشان كده Uber بتستخدمه للـ surge والـ supply/demand.",
          "Geohash splits the map into nested rectangles encoded as a string; proximity ≈ shared prefix, but there are edge cases at cell boundaries and cell sizes vary with latitude. H3 uses hexagons; each cell has 6 equidistant neighbours, so neighbour and k-ring computations are cleaner — which is why Uber uses it for surge and supply/demand.",
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t("العميل لغى الطلب في نفس اللحظة اللي المطعم قبله. إيه اللي يحصل؟", "The customer cancels at the same instant the restaurant accepts. What happens?"),
        a: t(
          "الاتنين بيقروا version=3 ويحاولوا update بـ `WHERE version = 3`. واحد بس هينجح. لو القبول كسب، الـ cancel بيرجعله 409 والـ UI يقوله \"المطعم بدأ يجهز، كلم الدعم\". لو الـ cancel كسب، المطعم بياخد 409 والـ tablet يعرض \"الطلب اتلغى\". مفيش حالة نص ونص.",
          "Both read version=3 and try to update with `WHERE version = 3`. Only one succeeds. If accept wins, cancel gets 409 and the UI says \"The restaurant started preparing; contact support\". If cancel wins, the restaurant gets 409 and the tablet shows \"Order cancelled\". There is no half state.",
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['case-studies-ecommerce', 'case-studies-notifications', 'case-studies-chat', 'sd-interview-ride-sharing', 'distributed', 'caching-messaging', 'scalability'],
    realWorld: [
      t("Uber اخترعت H3 عشان مشاكل الـ geo indexing في الـ dispatch والتسعير.", "Uber created H3 for geo-indexing problems in dispatch and pricing."),
      t("DoorDash بتعمل batch dispatch بـ optimization كل بضع ثواني بدل greedy assignment.", "DoorDash runs batch dispatch optimisation every few seconds instead of greedy assignment."),
      t("Talabat و Breadfast ومرسول بيتعاملوا مع الكاش عند الاستلام كجزء أساسي من الـ ledger.", "Talabat, Breadfast and Mrsool treat cash on delivery as a core part of the ledger."),
    ],
  },
];
export default lessons;
