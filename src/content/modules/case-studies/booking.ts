import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'case-studies-booking',
    title: t('تصميم نظام حجز (فنادق وتذاكر زي Booking.com و Ticketmaster)', 'Designing a Booking & Reservation System (like Booking.com / Ticketmaster)'),
    summary: t(
      'تصميم نظام حجز بيمنع الـ double booking: inventory لكل ليلة، الـ holds المؤقتة بـ TTL، الـ locking (pessimistic و optimistic و conditional updates)، الدفع بـ idempotency، والـ flash sales بـ virtual waiting room.',
      'Designing a reservation system that never double-books: per-night inventory, temporary holds with a TTL, locking (pessimistic, optimistic and conditional updates), idempotent payments, and flash sales behind a virtual waiting room.',
    ),
    difficulty: 'advanced',
    minutes: 28,
    group: t('دراسات حالة', 'Case Studies'),
    prerequisites: ['case-studies-ecommerce', 'db-design'],
    objectives: [
      t('تصمم data model للـ inventory يخلي منع الـ double booking سهل ومضمون', 'Design an inventory data model that makes preventing double booking simple and guaranteed'),
      t('تفرق بين الـ hold والـ booking وتطبق TTL للـ holds', 'Distinguish a hold from a booking and implement hold TTLs'),
      t('تختار بين pessimistic locking و optimistic locking و conditional updates حسب الـ contention', 'Choose between pessimistic locking, optimistic locking and conditional updates based on contention'),
      t('تتعامل مع flash sales (حفلة 50 ألف كرسي و 2 مليون واحد عايز يحجز) بـ waiting room', 'Handle flash sales (a 50k-seat concert with 2M fans) using a waiting room'),
    ],
    sections: [
      sec('problem', t('المشكلة', 'The problem'), [
        p(
          "تخيل أوضة واحدة فاضية في فندق في الغردقة ليلة رأس السنة، واتنين بيدوسوا \"احجز\" في نفس الـ millisecond. لو الـ system بتاعك عمل `SELECT` يشوف إن فيه أوضة، وبعدين `INSERT` للحجز، الاتنين هيشوفوا \"متاح\" والاتنين هيتحجزلهم. ده اسمه **double booking**، وهو أخطر bug في أي نظام حجز: عميل واصل الفندق بشنطته ومالوش أوضة.",
          "Picture a single free room in a Hurghada hotel on New Year's Eve, and two people pressing \"Book\" in the same millisecond. If your system does a `SELECT` to see a room is available and then an `INSERT` for the booking, both see \"available\" and both get booked. This is **double booking**, the most serious bug in any reservation system: a guest arrives with luggage and has no room.",
        ),
        p(
          "الحجز مختلف عن الـ e-commerce العادي ([[case-studies-ecommerce]]) في 3 حاجات: الـ inventory **مرتبط بالوقت** (أوضة ليلة 31 غير أوضة ليلة 1)، الكمية صغيرة جداً (كرسي واحد بالظبط، مش 500 قطعة من نفس التيشيرت)، والمستخدم محتاج وقت يكمل البيانات والدفع وانت ماسك له المكان. هنصمم نظام بيغطي حالتين: **فنادق** (inventory لكل نوع أوضة لكل ليلة) و**تذاكر أحداث** (كرسي محدد بالاسم).",
          "Booking differs from ordinary e-commerce ([[case-studies-ecommerce]]) in three ways: inventory is **time-bound** (a room on the 31st is not a room on the 1st), quantities are tiny (exactly one seat, not 500 identical T-shirts), and the user needs time to fill details and pay while you hold the spot for them. We will design a system covering two cases: **hotels** (inventory per room type per night) and **event tickets** (a specific named seat).",
        ),
      ]),
      sec('functional', t('المتطلبات الوظيفية', 'Functional requirements'), [
        ul(
          ["بحث عن فنادق بالمدينة والتواريخ وعدد الأفراد، مع فلاتر (سعر، نجوم، مرافق).", "Search hotels by city, dates and guest count, with filters (price, stars, amenities)."],
          ["عرض الأسعار والتوافر لكل نوع أوضة للفترة المطلوبة.", "Show prices and availability per room type for the requested range."],
          ["Hold مؤقت (10 دقائق) لما المستخدم يبدأ الـ checkout، والحجز يتأكد بعد الدفع.", "A temporary hold (10 minutes) when the user starts checkout; the booking is confirmed after payment."],
          ["إلغاء الحجز حسب سياسة الإلغاء، واسترداد الفلوس.", "Cancel a booking according to the cancellation policy, with refunds."],
          ["للتذاكر: خريطة كراسي، اختيار كرسي محدد، حد أقصى 6 تذاكر للفرد.", "For tickets: a seat map, choosing specific seats, max 6 tickets per person."],
          ["Extranet للفنادق: تحديث الأسعار والـ inventory، واستقبال الحجوزات.", "Hotel extranet: update rates and inventory, receive bookings."],
        ),
      ]),
      sec('non-functional', t('المتطلبات غير الوظيفية', 'Non-functional requirements'), [
        table(
          [t('المتطلب', 'Requirement'), t('الرقم', 'Target'), t('ليه', 'Why')],
          [t('Double booking', 'Double booking'), t('صفر — invariant مطلق', 'Zero — an absolute invariant'), t('ده الـ correctness requirement الأساسي', 'This is the core correctness requirement')],
          [t('Consistency', 'Consistency'), t('strong للحجز، eventual للبحث', 'Strong for booking, eventual for search'), t('البحث ممكن يكون متأخر ثواني؛ الحجز لأ', 'Search may lag seconds; booking may not')],
          ['Availability', t('99.99% للبحث، 99.95% للحجز', '99.99% search, 99.95% booking'), t('نفضل نرفض حجز على إننا نبيع نفس الأوضة مرتين', 'We prefer rejecting a booking to selling the same room twice')],
          [t('Search latency', 'Search latency'), 'p95 < 300ms', t('الناس بتقارن بسرعة', 'People compare quickly')],
          [t('الحجم', 'Scale'), t('1M فندق، 50M بحث/يوم، 1M حجز/يوم', '1M hotels, 50M searches/day, 1M bookings/day'), t('افتراض', 'Assumption')],
          [t('Flash sale', 'Flash sale'), t('2M مستخدم في 5 دقائق على 50k كرسي', '2M users in 5 minutes for 50k seats'), t('حفلة عمرو دياب مثلاً', 'e.g. a stadium concert')],
        ),
        info(
          "لاحظ الـ read:write ratio: 50 بحث لكل حجز. ده معناه إن البحث والحجز **نظامين مختلفين** بمتطلبات مختلفة: البحث محتاج سرعة و eventual consistency كفاية، والحجز محتاج correctness وممكن يبقى أبطأ شوية.",
          "Note the read:write ratio: 50 searches per booking. This means search and booking are **two different systems** with different requirements: search needs speed and eventual consistency suffices; booking needs correctness and may be a bit slower.",
        ),
      ]),
      sec('estimation', t('حسابات الـ capacity', 'Capacity estimation'), [
        code('text', `
          Search:   50M/day ≈ 580/s avg, peak x5 ≈ 3,000/s
          Bookings: 1M/day ≈ 12/s avg, peak ≈ 100/s   (holds ≈ 5x bookings ≈ 500/s peak)

          Inventory rows (hotels):
            1M hotels * avg 5 room types * 365 nights = 1.8B rows/year
            row ≈ 60 bytes → ~110 GB/year  → fits a sharded Postgres (shard by hotel_id)

          Bookings: 1M/day * 365 * 1 KB ≈ 365 GB/year

          Flash sale (tickets):
            2M users * 1 request/2s while waiting = 1M req/s at the door  ← cannot hit the DB
            50k seats → at most 50k successful writes; the rest must be shed early
        `, {
          notes: [
            [4, "الـ writes قليلة جداً في الأيام العادية — المشكلة مش الـ throughput، المشكلة الـ contention على نفس الصف.", "Writes are tiny on normal days — the problem is not throughput, it is contention on the same row."],
            [11, "الـ flash sale مشكلة مختلفة تماماً: الطلب أكبر من المعروض 40 مرة.", "A flash sale is a completely different problem: demand exceeds supply 40x."],
          ],
        }),
      ]),
      sec('architecture', t('الـ Architecture العامة', 'High-level architecture'), [
        diagram(`
          flowchart LR
            U["Web / mobile"] --> GW["API gateway + WAF"]
            GW --> SRCH["Search service"]
            GW --> BOOK["Booking service"]
            GW --> WR["Waiting room - flash sales only"]
            WR --> BOOK
            SRCH --> ES[("Elasticsearch - hotels, geo, amenities")]
            SRCH --> AC[("Redis - availability cache")]
            BOOK --> INV[("Inventory DB - Postgres sharded by hotel_id")]
            BOOK --> PAY["Payment service"]
            PAY --> PSP["Stripe / Paymob"]
            BOOK --> OB[["Outbox to Kafka"]]
            OB --> AV["Availability projector"]
            AV --> AC
            OB --> NOTIF["Notifications"]
            OB --> HOTEL["Hotel channel manager"]
            EXT["Hotel extranet"] --> INV
            SWEEP["Hold expiry sweeper"] --> INV
        `, t('البحث بيقرا من cache و index eventual؛ الحجز بيكتب في الـ DB اللي هي مصدر الحقيقة.', 'Search reads an eventually consistent cache and index; booking writes to the DB, the source of truth.')),
      ]),
      sec('components', t('مسؤوليات كل component', 'Component responsibilities'), [
        table(
          [t('Component', 'Component'), t('المسؤولية', 'Responsibility'), t('ملاحظات', 'Notes')],
          ['Search service', t('بحث جغرافي + فلاتر + ترتيب، ويرجع \"غالباً متاح\"', 'Geo search + filters + ranking, returns \"probably available\"'), t('مابيلمسش الـ inventory DB أبداً', 'Never touches the inventory DB')],
          ['Booking service', t('الـ holds، تأكيد الحجز، الإلغاء — هو بس اللي بيكتب الـ inventory', 'Holds, confirmation, cancellation — the only writer of inventory'), t('stateless، الـ correctness في الـ DB', 'Stateless; correctness lives in the DB')],
          ['Inventory DB', t('عدد الأوض المتاحة لكل (فندق، نوع، ليلة)، والكراسي', 'Available count per (hotel, type, night), and seats'), t('Postgres لأننا محتاجين transactions و constraints', 'Postgres because we need transactions and constraints')],
          ['Payment service', t('authorize ثم capture، idempotency keys، refunds', 'Authorize then capture, idempotency keys, refunds'), t('مفصول عشان PCI scope', 'Separate for PCI scope')],
          ['Hold sweeper', t('يرجّع الـ holds المنتهية للـ inventory', 'Returns expired holds to inventory'), t('كل 30 ثانية + lazy expiry وقت القراءة', 'Every 30 s plus lazy expiry on read')],
          ['Waiting room', t('يحط الناس في طابور ويدخلهم بمعدل ثابت وقت الـ flash sales', 'Queues people and admits them at a fixed rate during flash sales'), t('بيحمي الـ booking service', 'Protects the booking service')],
          ['Channel manager', t('يزامن الـ inventory مع Booking/Expedia والـ PMS بتاع الفندق', 'Syncs inventory with other OTAs and the hotel PMS'), t('مصدر أساسي للـ overbooking في الحقيقة', 'A major real-world source of overbooking')],
        ),
      ]),
      sec('schema', t('الـ Database schema', 'Database schema'), [
        p(
          "أهم قرار في التصميم كله: **إزاي تمثل الـ inventory**. الطريقة الساذجة إنك تخزن الحجوزات بس، وتحسب المتاح بـ query زي \"عدد الأوض ناقص عدد الحجوزات اللي متداخلة مع الفترة دي\". ده صعب يتعمله lock وبطيء. الطريقة الصح: صف لكل **(فندق، نوع أوضة، ليلة)** فيه `total` و `reserved`. حجز 3 ليالي = تحديث 3 صفوف في transaction واحدة.",
          "The single most important design decision: **how to represent inventory**. The naive way stores only bookings and computes availability with a query like \"rooms minus bookings overlapping this range\". That is hard to lock and slow. The right way: one row per **(hotel, room type, night)** with `total` and `reserved`. Booking 3 nights = updating 3 rows in one transaction.",
        ),
        diagram(`
          erDiagram
            HOTELS ||--o{ ROOM_TYPES : offers
            ROOM_TYPES ||--o{ ROOM_INVENTORY : "per night"
            BOOKINGS ||--o{ BOOKING_NIGHTS : covers
            ROOM_INVENTORY ||--o{ BOOKING_NIGHTS : consumes
            USERS ||--o{ BOOKINGS : makes
            ROOM_INVENTORY {
              bigint hotel_id PK
              bigint room_type_id PK
              date night PK
              int total
              int reserved
              int price_cents
            }
            BOOKINGS {
              uuid id PK
              bigint user_id
              bigint hotel_id
              string status
              timestamptz hold_expires_at
              string idempotency_key
              int total_cents
            }
            BOOKING_NIGHTS {
              uuid booking_id PK
              date night PK
              bigint room_type_id
              int qty
            }
        `),
        code('sql', `
          CREATE TABLE room_inventory (
            hotel_id     bigint NOT NULL,          -- shard key
            room_type_id bigint NOT NULL,
            night        date   NOT NULL,
            total        int    NOT NULL,
            reserved     int    NOT NULL DEFAULT 0,
            price_cents  int    NOT NULL,
            PRIMARY KEY (hotel_id, room_type_id, night),
            CHECK (reserved >= 0 AND reserved <= total)   -- the DB itself forbids overbooking
          );

          CREATE TABLE bookings (
            id               uuid PRIMARY KEY,
            user_id          bigint NOT NULL,
            hotel_id         bigint NOT NULL,
            status           text NOT NULL CHECK (status IN ('HELD','CONFIRMED','EXPIRED','CANCELLED')),
            hold_expires_at  timestamptz,
            idempotency_key  text NOT NULL,
            total_cents      int NOT NULL,
            created_at       timestamptz NOT NULL DEFAULT now(),
            UNIQUE (user_id, idempotency_key)
          );
          CREATE INDEX ON bookings (hold_expires_at) WHERE status = 'HELD';

          -- Ticketing: one row per physical seat
          CREATE TABLE seats (
            event_id   bigint NOT NULL,
            seat_id    text   NOT NULL,            -- 'A-12'
            status     text   NOT NULL DEFAULT 'FREE',   -- FREE | HELD | SOLD
            booking_id uuid,
            held_until timestamptz,
            version    int NOT NULL DEFAULT 0,
            PRIMARY KEY (event_id, seat_id)
          );
        `, {
          notes: [
            [9, "الـ CHECK constraint هو خط الدفاع الأخير: حتى لو فيه bug في الكود، الـ DB هترفض أي update يخلي reserved أكبر من total.", "The CHECK constraint is the last line of defence: even with a bug in code, the DB rejects any update making reserved exceed total."],
            [21, "الـ unique على (user, idempotency_key) بيمنع إن double-click يعمل حجزين.", "The unique (user, idempotency_key) prevents a double-click from creating two bookings."],
            [23, "Partial index على الـ holds بس — الـ sweeper بيدور فيه بسرعة.", "A partial index covering only holds — the sweeper scans it quickly."],
            [32, "الـ version column للـ optimistic locking على الكرسي.", "The version column enables optimistic locking on the seat."],
          ],
        }),
      ]),
      sec('api', t('تصميم الـ API', 'API design'), [
        code('http', `
          GET /v1/search?city=hurghada&checkin=2026-12-31&checkout=2027-01-02&guests=2&sort=price
          → 200 { "results": [ { "hotelId": 812, "name": "...", "fromPriceCents": 420000,
                                 "availability": "LIKELY" } ], "nextCursor": "eyJ..." }

          GET /v1/hotels/812/availability?checkin=2026-12-31&checkout=2027-01-02
          → 200 { "roomTypes": [ { "id": 3, "name": "Sea view double", "available": 2,
                                   "totalCents": 840000, "cancellation": "FREE_UNTIL_48H" } ] }

          POST /v1/holds
          Idempotency-Key: 6f1c...e2
          { "hotelId": 812, "roomTypeId": 3, "checkin": "2026-12-31", "checkout": "2027-01-02", "qty": 1 }
          → 201 { "bookingId": "b_91..", "status": "HELD", "holdExpiresAt": "2026-12-01T10:10:00Z",
                  "totalCents": 840000 }
          → 409 { "error": "SOLD_OUT", "night": "2026-12-31" }

          POST /v1/bookings/b_91../confirm
          Idempotency-Key: 6f1c...e2-pay
          { "paymentMethodId": "pm_..." , "guest": { "name": "...", "phone": "..." } }
          → 200 { "status": "CONFIRMED", "confirmationCode": "HRG-7KQ2" }
          → 410 { "error": "HOLD_EXPIRED" }

          POST /v1/bookings/b_91../cancel   → 200 { "status": "CANCELLED", "refundCents": 840000 }
        `, {
          notes: [
            [3, "البحث بيرجع LIKELY مش رقم دقيق — صادق مع الـ eventual consistency.", "Search returns LIKELY, not an exact count — honest about eventual consistency."],
            [10, "الـ Idempotency-Key: لو الـ client عمل retry بعد timeout، يرجعله نفس الـ hold مش hold جديد.", "Idempotency-Key: if the client retries after a timeout it gets the same hold, not a new one."],
            [15, "409 Conflict لما الـ inventory خلص — مع تحديد أنهي ليلة.", "409 Conflict when inventory runs out — naming the night."],
            [21, "410 Gone: الـ hold انتهى، لازم يبدأ من الأول.", "410 Gone: the hold expired; the user must start over."],
          ],
        }),
      ]),
      sec('data-flow', t('مسار الحجز: hold ثم confirm', 'Booking flow: hold then confirm'), [
        diagram(`
          sequenceDiagram
            participant C as Client
            participant B as Booking service
            participant D as Inventory DB
            participant P as Payment service
            participant K as Outbox / Kafka
            C->>B: POST /holds Idempotency-Key
            B->>D: BEGIN; UPDATE room_inventory SET reserved = reserved + 1 WHERE ... AND reserved < total
            alt all nights updated
              B->>D: INSERT booking HELD, expires now + 10 min; COMMIT
              B-->>C: 201 HELD
            else some night full
              B->>D: ROLLBACK
              B-->>C: 409 SOLD_OUT
            end
            C->>B: POST /confirm with payment method
            B->>D: SELECT booking FOR UPDATE, check HELD and not expired
            B->>P: authorize amount, idempotency key
            P-->>B: authorized
            B->>D: UPDATE booking CONFIRMED + INSERT outbox event; COMMIT
            B->>P: capture
            B-->>C: 200 CONFIRMED
            D-)K: BookingConfirmed via outbox relay
        `),
        code('sql', `
          -- Hold 1 room for the nights 2026-12-31 and 2027-01-01 atomically
          BEGIN;
          UPDATE room_inventory
             SET reserved = reserved + 1
           WHERE hotel_id = 812 AND room_type_id = 3
             AND night >= '2026-12-31' AND night < '2027-01-02'
             AND reserved + 1 <= total;
          -- application checks: rows affected must equal number of nights (2)
          -- if not → ROLLBACK and return 409
          INSERT INTO bookings (id, user_id, hotel_id, status, hold_expires_at, idempotency_key, total_cents)
          VALUES ($1, $2, 812, 'HELD', now() + interval '10 minutes', $3, 840000);
          INSERT INTO booking_nights (booking_id, night, room_type_id, qty)
          VALUES ($1, '2026-12-31', 3, 1), ($1, '2027-01-01', 3, 1);
          COMMIT;
        `, {
          notes: [
            [3, "ده **conditional update**: الشرط والتعديل في statement واحد، فالـ DB بتعمل row lock وتقيّم الشرط تحت الـ lock. مفيش race بين check و write.", "This is a **conditional update**: condition and change in one statement, so the DB row-locks and evaluates the condition under the lock. No race between check and write."],
            [7, "لو ليلة من الليالي مليانة، الصف بتاعها مش هيتعدل، فعدد الصفوف المتأثرة هيبقى أقل.", "If any night is full its row is not updated, so the affected row count is lower."],
            [8, "لازم تقارن الـ row count بعدد الليالي وتعمل ROLLBACK — وإلا هتحجز ليلة من اتنين.", "You must compare row count to the number of nights and ROLLBACK — otherwise you book one night of two."],
          ],
        }),
        tip(
          "ليه بنعمل authorize قبل CONFIRMED و capture بعده؟ لو الـ DB وقعت بعد الـ authorize، الفلوس مش هتتسحب فعلاً والـ authorization هتنتهي لوحدها. لو عملنا capture الأول ووقعنا، العميل اتخصم منه ومالوش حجز.",
          "Why authorize before CONFIRMED and capture after? If the DB fails after authorization, money was never actually taken and the authorization lapses by itself. If we captured first and then crashed, the customer is charged with no booking.",
        ),
      ]),
      sec('concurrency', t('منع الـ double booking: 3 استراتيجيات', 'Preventing double booking: three strategies'), [
        h('١. الـ Conditional atomic update', '1. Conditional atomic update'),
        p(
          "زي اللي فوق: `UPDATE ... SET reserved = reserved + 1 WHERE reserved < total`. أبسط وأسرع حل للـ inventory اللي هو **عدد** (فنادق، طيران economy). مفيش locks طويلة، والـ DB بتعمل serialize للـ updates على نفس الصف تلقائياً.",
          "As above: `UPDATE ... SET reserved = reserved + 1 WHERE reserved < total`. The simplest and fastest solution for **counted** inventory (hotels, economy flights). No long locks, and the DB serialises updates to the same row automatically.",
        ),
        h('٢. الـ Pessimistic locking بـ SELECT ... FOR UPDATE', '2. Pessimistic locking: SELECT ... FOR UPDATE'),
        code('sql', `
          BEGIN;
          SELECT status FROM seats
           WHERE event_id = 77 AND seat_id IN ('A-11','A-12')
           ORDER BY seat_id
           FOR UPDATE NOWAIT;
          -- if any status <> 'FREE' → ROLLBACK, 409
          UPDATE seats SET status = 'HELD', booking_id = $1, held_until = now() + interval '8 minutes'
           WHERE event_id = 77 AND seat_id IN ('A-11','A-12');
          COMMIT;
        `, {
          notes: [
            [4, "`ORDER BY seat_id` مهم جداً: لو اتنين بيحجزوا نفس الكراسي بترتيب مختلف، هيحصل deadlock. ترتيب ثابت للـ locks = مفيش deadlock.", "`ORDER BY seat_id` matters: if two users lock the same seats in different order they deadlock. A fixed lock order prevents deadlocks."],
            [5, "`NOWAIT` بيرجع error فوراً بدل ما يستنى — في flash sale مفيش داعي تستنى على كرسي حد تاني ماسكه.", "`NOWAIT` errors immediately instead of waiting — in a flash sale there is no point waiting on a seat someone else holds."],
          ],
        }),
        h('٣. الـ Optimistic locking بعمود version', '3. Optimistic locking: version column'),
        code('sql', `
          -- read
          SELECT status, version FROM seats WHERE event_id = 77 AND seat_id = 'A-12';   -- FREE, v=4
          -- write only if nobody changed it since
          UPDATE seats SET status = 'HELD', booking_id = $1, version = version + 1
           WHERE event_id = 77 AND seat_id = 'A-12' AND version = 4;
          -- 0 rows → someone else won; tell the user to pick another seat
        `),
        table(
          [t('الاستراتيجية', 'Strategy'), t('أحسن لما', 'Best when'), t('العيب', 'Drawback')],
          ['Conditional update', t('inventory معدود، update في statement واحد', 'Counted inventory, single-statement update'), t('مايتعملش لو المنطق معقد ومحتاج قراءة قبل الكتابة', 'Not enough when logic needs reads before the write')],
          ['Pessimistic (FOR UPDATE)', t('contention عالي على كراسي محددة، multi-row', 'High contention on specific seats, multi-row'), t('locks ماسكة connections؛ خطر deadlocks', 'Locks hold connections; deadlock risk')],
          ['Optimistic (version)', t('contention قليل، فترات قراءة طويلة', 'Low contention, long read phases'), t('تحت contention عالي معظم الطلبات بتفشل وتعمل retry', 'Under high contention most requests fail and retry')],
          [t('Distributed lock (Redis)', 'Distributed lock (Redis)'), t('تقريباً أبداً كحل وحيد', 'Almost never as the only guard'), t('الـ lock ممكن يضيع (GC pause, failover)؛ لازم fencing أو constraint في الـ DB', 'Locks can be lost (GC pause, failover); needs fencing or a DB constraint')],
        ),
        mistake(
          "الاعتماد على Redis lock (`SET NX`) لوحده لمنع الـ double booking. لو الـ process عمل GC pause أطول من الـ TTL، الـ lock هيتفك وحد تاني ياخده، والاتنين هيكتبوا. الـ correctness لازم تبقى في الـ DB نفسها (constraint أو conditional update)؛ الـ Redis ممكن يبقى optimization بس.",
          "Relying on a Redis lock (`SET NX`) alone to prevent double booking. If the process has a GC pause longer than the TTL, the lock is released, someone else takes it, and both write. Correctness must live in the DB itself (constraint or conditional update); Redis can only be an optimisation.",
        ),
      ]),
      sec('holds', t('الـ Holds وانتهاؤها', 'Holds and expiry'), [
        p(
          "الـ hold هو \"حجز مؤقت\" عشان المستخدم يلحق يدفع من غير ما حد ياخد الأوضة. لازم ينتهي، وإلا أي bot يقدر يمسك كل الأوض ويسيبها. عندنا طريقتين نرجّع بيهم الـ inventory، ويُفضل نستخدم الاتنين:",
          "A hold is a \"temporary reservation\" so the user can pay without someone else taking the room. It must expire, or a bot could hold every room and walk away. We have two ways to return inventory, and should use both:",
        ),
        ol(
          ["**Sweeper**: job كل 30 ثانية بيدور على `status='HELD' AND hold_expires_at < now()`، يحولها EXPIRED ويرجع `reserved` في نفس الـ transaction.", "**Sweeper**: a job every 30 s finds `status='HELD' AND hold_expires_at < now()`, marks it EXPIRED and decrements `reserved` in the same transaction."],
          ["**Lazy check**: الـ confirm بيرفض أي hold منتهي حتى لو الـ sweeper لسه ماوصلوش — عشان الـ correctness ماتعتمدش على توقيت الـ job.", "**Lazy check**: confirm rejects any expired hold even if the sweeper has not reached it — so correctness never depends on job timing."],
        ),
        code('sql', `
          WITH expired AS (
            UPDATE bookings SET status = 'EXPIRED'
             WHERE id IN (
               SELECT id FROM bookings
                WHERE status = 'HELD' AND hold_expires_at < now()
                ORDER BY hold_expires_at
                LIMIT 500
                FOR UPDATE SKIP LOCKED)
            RETURNING id
          )
          UPDATE room_inventory ri
             SET reserved = ri.reserved - bn.qty
            FROM booking_nights bn
           WHERE bn.booking_id IN (SELECT id FROM expired)
             AND ri.hotel_id = $hotel AND ri.room_type_id = bn.room_type_id AND ri.night = bn.night;
        `, {
          notes: [
            [8, "`SKIP LOCKED` بيخلي أكتر من sweeper يشتغلوا بالتوازي من غير ما يستنوا بعض، ومن غير ما ياخدوا hold بيتعمله confirm دلوقتي.", "`SKIP LOCKED` lets several sweepers run in parallel without waiting on each other, and without grabbing a hold being confirmed right now."],
            [6, "batch بـ 500 عشان الـ transaction تفضل قصيرة.", "Batches of 500 keep transactions short."],
          ],
        }),
        warn(
          "race خطيرة: الـ payment نجح في الثانية 9:59 والـ sweeper عمل expire في 10:00. الحل: الـ confirm بيعمل `SELECT ... FOR UPDATE` على الـ booking ويتأكد إنه لسه HELD قبل ما يعمل capture. لو اتعمله expire، نعمل void للـ authorization ونقول للمستخدم. ولو المكان لسه فاضي نقدر نعمل re-hold تلقائي.",
          "A dangerous race: payment succeeds at 9:59 and the sweeper expires the hold at 10:00. The fix: confirm takes `SELECT ... FOR UPDATE` on the booking and verifies it is still HELD before capturing. If it expired, void the authorization and inform the user. If the spot is still free we can auto re-hold.",
        ),
      ]),
      sec('auth', t('الـ Authentication والصلاحيات', 'Authentication and authorization'), [
        ul(
          ["المستخدمين: JWT access token قصير + refresh token (شوف [[case-studies-auth-system]]). البحث مسموح من غير login؛ الـ hold محتاج login أو guest session موثق بالموبايل.", "Users: short-lived JWT access token + refresh token (see [[case-studies-auth-system]]). Search works without login; holds require login or a phone-verified guest session."],
          ["الفنادق: حسابات extranet بـ RBAC (owner / revenue manager / front desk)، وكل request بيتشيك إن الـ hotel_id تبع الحساب ده — ده أشهر IDOR في أنظمة الحجز.", "Hotels: extranet accounts with RBAC (owner / revenue manager / front desk), and every request checks the hotel_id belongs to that account — the classic IDOR in booking systems."],
          ["Channel managers: OAuth client credentials + mTLS، و rate limit لكل partner.", "Channel managers: OAuth client credentials + mTLS, with per-partner rate limits."],
          ["حماية من الـ bots: حد أقصى للـ holds النشطة لكل مستخدم (مثلاً 2)، CAPTCHA في الـ flash sales، وربط التذاكر بالهوية.", "Bot protection: cap active holds per user (e.g. 2), CAPTCHA in flash sales, and bind tickets to identity."],
        ),
      ]),
      sec('caching', t('الـ Caching', 'Caching'), [
        p(
          "البحث هو 98% من الـ traffic، فهو اللي محتاج caching. بنعمل **availability projection**: كل تغيير في الـ inventory بيطلع event عن طريق الـ outbox، و projector بيحدّث Redis بـ bitmap أو count لكل (فندق، نوع، ليلة). البحث بيقرا من Redis و Elasticsearch بس.",
          "Search is 98% of traffic, so it is what needs caching. We build an **availability projection**: every inventory change emits an event through the outbox, and a projector updates Redis with a count per (hotel, type, night). Search reads only Redis and Elasticsearch.",
        ),
        code('text', `
          key:   avail:{hotel_id}:{room_type_id}:{yyyymm}
          value: hash night → available   e.g.  avail:812:3:202612  { "31": 2 }
          lag:   typically < 2 s behind the DB
        `),
        ul(
          ["الـ cache بيقول \"غالباً متاح\" — الحقيقة بتتقرر في الـ hold. لو الـ cache غلط، المستخدم بياخد 409 ونعرضله بدائل.", "The cache says \"probably available\" — truth is decided at hold time. If the cache is wrong the user gets a 409 and we offer alternatives."],
          ["صفحة الفندق (الصور، الوصف، المرافق) بتتعمل cache في CDN ساعات؛ الأسعار والتوافر بيجوا من API منفصل بـ TTL ثواني.", "Hotel pages (photos, descriptions, amenities) are CDN-cached for hours; prices and availability come from a separate API with a TTL of seconds."],
          ["**ماتعملش cache أبداً** لنتيجة الـ hold أو الـ confirm.", "**Never cache** hold or confirm results."],
        ),
      ]),
      sec('flash-sale', t('الـ Flash sales والـ waiting room', 'Flash sales and the waiting room'), [
        p(
          "تذاكر حفلة: 50 ألف كرسي، 2 مليون واحد فاتحين الصفحة الساعة 12:00. لو سبتهم كلهم يضربوا الـ booking service، الـ DB هتموت من الـ connections قبل ما تبيع كرسي واحد. الحل اللي Ticketmaster وغيرها بيستخدموه: **virtual waiting room**.",
          "Concert tickets: 50k seats, 2M people with the page open at 12:00. If they all hit the booking service, the DB dies from connections before selling a single seat. The solution Ticketmaster and others use: a **virtual waiting room**.",
        ),
        diagram(`
          flowchart LR
            F["2M fans"] --> CDN["CDN edge - static queue page"]
            CDN --> Q["Queue service - Redis sorted set by arrival + random"]
            Q -- "admit 2,000 per minute" --> T["Signed access token, 10 min"]
            T --> BS["Booking service"]
            BS --> SEATS[("Seats DB")]
            BS -- "sold out" --> Q
        `),
        ol(
          ["قبل البيع، كل اللي داخل بياخد مكان عشوائي في الطابور (عشان اللي عمل refresh 100 مرة مايكسبش).", "Before the sale, everyone present gets a random queue position (so refreshing 100 times does not win)."],
          ["الـ queue service بيدخّل عدد ثابت في الدقيقة — قد اللي الـ booking service يستحمله، مش أكتر.", "The queue service admits a fixed number per minute — exactly what the booking service can handle."],
          ["اللي بيدخل بياخد token موقّع (JWT بـ `exp`) والـ booking service بيرفض أي request من غيره.", "Admitted users get a signed token (JWT with `exp`) and the booking service rejects any request without one."],
          ["الـ inventory نفسه ممكن يتعمله pre-load في Redis كـ counter (`DECR`) عشان يرفض بسرعة لما يخلص، والـ DB لسه هي اللي بتقرر الكرسي النهائي.", "Inventory can be pre-loaded into Redis as a counter (`DECR`) to reject quickly once sold out, while the DB still makes the final seat decision."],
          ["لما يخلص، نوقف الطابور ونعرض \"Sold out\" من الـ CDN — مفيش request واحد يوصل للـ backend.", "Once sold out, stop the queue and show \"Sold out\" from the CDN — not a single request reaches the backend."],
        ),
      ]),
      sec('scalability', t('الـ Scalability', 'Scalability'), [
        ul(
          ["**Sharding بالـ hotel_id**: كل الـ inventory والحجوزات بتاعة فندق على shard واحد، فالـ hold transaction مابتعديش shards. فندق واحد مستحيل يبقى أكبر من shard.", "**Shard by hotel_id**: all inventory and bookings for a hotel live on one shard, so a hold transaction never spans shards. A single hotel can never outgrow a shard."],
          ["البحث بيتعمله scale أفقي بـ Elasticsearch replicas — مستقل تماماً عن الحجز.", "Search scales horizontally with Elasticsearch replicas — fully independent of booking."],
          ["للتذاكر: الـ event الواحد ممكن يبقى hotspot. نقسم الكراسي على partitions حسب الـ section (VIP، درجة أولى...) لو الـ event ضخم.", "For tickets a single event can be a hotspot. Split seats into partitions by section (VIP, category 1...) for huge events."],
          ["Read replicas لصفحة \"حجوزاتي\" والـ extranet reports.", "Read replicas for \"My bookings\" and extranet reports."],
        ),
      ]),
      sec('performance', t('الـ Performance', 'Performance'), [
        ul(
          ["الـ hold transaction بتلمس N صف (N = عدد الليالي) بالـ primary key — أقل من 10ms.", "The hold transaction touches N rows (N = nights) by primary key — under 10 ms."],
          ["الـ transactions قصيرة: مفيش calls لـ payment provider جوه transaction فاتحة. الـ authorize بيحصل برا الـ lock.", "Transactions are short: no payment-provider calls inside an open transaction. Authorization happens outside the lock."],
          ["Search: Elasticsearch بـ geo filter + range على السعر، والـ availability بنجيبه بـ Redis `HMGET` واحد لكل صفحة نتائج (pipelining).", "Search: Elasticsearch with a geo filter + price range; availability via one pipelined Redis `HMGET` per results page."],
          ["Pre-compute أسعار الإقامة لأشهر فترات (2-3 ليالي) في الـ index.", "Pre-compute stay prices for the most common ranges (2-3 nights) in the index."],
        ),
      ]),
      sec('bottlenecks', t('الـ Bottlenecks', 'Bottlenecks'), [
        table(
          [t('الـ Bottleneck', 'Bottleneck'), t('العَرَض', 'Symptom'), t('الحل', 'Fix')],
          [t('Hot row (ليلة رأس السنة في فندق مشهور)', 'Hot row (New Year in a popular hotel)'), t('lock waits على صف واحد', 'Lock waits on one row'), t('conditional update قصير؛ أو تقسيم الـ total على sub-buckets', 'Short conditional update; or split total into sub-buckets')],
          [t('Connection pool في الـ flash sale', 'Connection pool in a flash sale'), t('timeouts، 503', 'Timeouts, 503s'), t('waiting room + Redis counter قدام الـ DB', 'Waiting room + Redis counter in front of the DB')],
          [t('Payment provider بطيء', 'Slow payment provider'), t('holds بتنتهي أثناء الدفع', 'Holds expire mid-payment'), t('hold أطول شوية للـ 3DS، و timeout + retry بـ idempotency', 'Slightly longer hold for 3DS, timeouts + idempotent retries')],
          [t('Channel manager sync', 'Channel manager sync'), t('overbooking بين OTAs', 'Overbooking across OTAs'), t('push فوري + buffer أوضة أو اتنين للفندق', 'Immediate push + a 1-2 room buffer per hotel')],
        ),
      ]),
      sec('failures', t('سيناريوهات الفشل', 'Failure scenarios'), [
        ul(
          ["**الدفع نجح والـ response ضاع**: الـ client يعمل retry بنفس الـ Idempotency-Key، والسيرفر يرجع نفس النتيجة من غير ما يخصم تاني.", "**Payment succeeded but the response was lost**: the client retries with the same Idempotency-Key and the server returns the same result without charging again."],
          ["**الـ service وقع بعد الـ authorize وقبل CONFIRMED**: reconciliation job بيقارن الـ authorizations المفتوحة بالحجوزات كل 5 دقائق، ويعمل void لأي authorization مالهاش حجز مؤكد.", "**The service crashed after authorize but before CONFIRMED**: a reconciliation job compares open authorizations to bookings every 5 minutes and voids any authorization without a confirmed booking."],
          ["**Kafka وقع**: الحجز نفسه شغال لأن الـ events في جدول الـ outbox جوه نفس الـ DB؛ الـ relay هيبعتهم لما Kafka يرجع. بس البحث هيبقى stale أكتر.", "**Kafka is down**: booking still works because events sit in the outbox table in the same DB; the relay ships them when Kafka returns. Search becomes staler."],
          ["**Primary DB failover**: async replication ممكن تضيع آخر ثواني من الـ holds. نستخدم synchronous replica واحدة على الأقل للـ inventory shard.", "**Primary DB failover**: async replication can lose the last seconds of holds. Use at least one synchronous replica for inventory shards."],
          ["**الـ sweeper وقف**: الـ lazy check بيحمي الـ correctness، بس الـ inventory هيفضل محجوز غلط. alert لو أقدم hold منتهي عمره أكبر من 5 دقائق.", "**The sweeper stopped**: lazy checks protect correctness, but inventory stays wrongly held. Alert if the oldest expired hold is older than 5 minutes."],
        ),
      ]),
      sec('tradeoffs', t('الـ Trade-offs', 'Trade-offs'), [
        table(
          [t('القرار', 'Decision'), t('اخترنا', 'We chose'), t('التمن', 'The cost')],
          [t('صف لكل ليلة', 'Row per night'), t('locking بسيط ودقيق', 'Simple, precise locking'), t('ملايين الصفوف ولازم نولدها مقدماً (سنة لقدام)', 'Billions of rows that must be pre-generated (a year ahead)')],
          [t('Strong consistency للحجز', 'Strong consistency for booking'), t('صفر double booking', 'Zero double booking'), t('availability أقل وقت الـ failover (CP)', 'Lower availability during failover (CP)')],
          [t('Eventual للبحث', 'Eventual for search'), t('سرعة و scale', 'Speed and scale'), t('أحياناً 409 بعد ما البحث قال متاح', 'Occasional 409 after search said available')],
          [t('Hold 10 دقائق', '10-minute hold'), t('وقت كفاية للدفع', 'Enough time to pay'), t('inventory متجمد؛ hold أقصر = conversion أقل', 'Frozen inventory; shorter = lower conversion')],
          [t('Overbooking مقصود؟', 'Deliberate overbooking?'), t('لأ في التذاكر، أحياناً في الطيران', 'No for tickets, sometimes for airlines'), t('الطيران بيبيع 105% عشان الـ no-shows؛ ده قرار business', 'Airlines sell 105% due to no-shows; a business decision')],
        ),
      ]),
      sec('future', t('تحسينات مستقبلية', 'Future improvements'), [
        ul(
          ["Dynamic pricing حسب الطلب (revenue management).", "Demand-based dynamic pricing (revenue management)."],
          ["Waitlist: لما حجز يتلغى، أول واحد في الـ waitlist ياخد hold تلقائي.", "Waitlist: when a booking is cancelled, the first waitlisted user gets an automatic hold."],
          ["Multi-item bookings (فندق + طيران) بـ Saga وخطوات تعويض.", "Multi-item bookings (hotel + flight) with a Saga and compensating steps."],
          ["Fraud scoring قبل الـ confirm للحجوزات الغالية.", "Fraud scoring before confirming expensive bookings."],
        ),
        best(
          "القاعدة الذهبية في أي نظام حجز: **خلي الـ invariant يتفرض في الـ DB** (CHECK constraint، unique index، conditional update)، وكل حاجة تانية (Redis، caches، queues) optimization فوقه. لو كل الطبقات اللي فوق وقعت أو كدبت، الـ DB لسه مش هتسمح بـ double booking.",
          "The golden rule for any booking system: **enforce the invariant in the DB** (CHECK constraint, unique index, conditional update), and treat everything else (Redis, caches, queues) as optimisations on top. If every layer above fails or lies, the DB still refuses a double booking.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t("ليه `SELECT` للتوافر وبعده `INSERT` للحجز بيعمل double booking؟", "Why does `SELECT` for availability followed by `INSERT` cause double booking?"),
        options: [
          t("عشان الـ INSERT بطيء", "Because INSERT is slow"),
          t("عشان فيه فترة بين الـ check والـ write طلبين تانيين ممكن يعدّوا فيها الاتنين (check-then-act race)", "Because two requests can both pass the check in the gap before the write (check-then-act race)"),
          t("عشان الـ index ناقص", "Because an index is missing"),
          t("مابيعملش double booking", "It does not cause double booking"),
        ],
        answer: 1,
        explanation: t("الحل إن الـ check والـ write يبقوا atomic: conditional update أو lock أو constraint.", "The fix is making check and write atomic: a conditional update, a lock or a constraint."),
        difficulty: 'intermediate',
      },
      {
        q: t("إيه فايدة `ORDER BY seat_id` قبل `FOR UPDATE` لما بتحجز أكتر من كرسي؟", "Why `ORDER BY seat_id` before `FOR UPDATE` when booking several seats?"),
        options: [t("ترتيب النتيجة للـ UI", "Sorting results for the UI"), t("منع الـ deadlocks بترتيب ثابت للـ locks", "Preventing deadlocks via a consistent lock order"), t("تسريع الـ query", "Speeding up the query"), t("مالوش لازمة", "No purpose")],
        answer: 1,
        explanation: t("لو كل الـ transactions بتاخد الـ locks بنفس الترتيب، مستحيل يحصل cycle.", "If every transaction acquires locks in the same order, a cycle is impossible."),
        difficulty: 'advanced',
      },
      {
        q: t("الـ search بيقول \"متاح\" والـ hold رجع 409. ده bug؟", "Search says \"available\" but the hold returns 409. Is that a bug?"),
        options: [t("أيوه، لازم البحث يقرا من الـ primary", "Yes, search must read from the primary"), t("لأ، ده trade-off مقصود: البحث eventual والحجز هو مصدر الحقيقة", "No, it is a deliberate trade-off: search is eventual and booking is the source of truth"), t("أيوه، لازم نلغي الـ cache", "Yes, remove the cache"), t("لأ، لأن الـ 409 مستحيل", "No, because 409 is impossible")],
        answer: 1,
        explanation: t("نسبة صغيرة من الـ 409 أرخص بكتير من إن البحث (50x الـ traffic) يضرب الـ inventory DB.", "A small 409 rate is far cheaper than search (50x the traffic) hitting the inventory DB."),
        difficulty: 'intermediate',
      },
      {
        q: t("ليه Redis lock لوحده مش كفاية لمنع الـ double booking؟", "Why is a Redis lock alone insufficient to prevent double booking?"),
        options: [t("Redis بطيء", "Redis is slow"), t("الـ lock ممكن ينتهي أو يضيع (GC pause، failover) والـ process لسه فاكر إنه ماسكه", "The lock can expire or be lost (GC pause, failover) while the process still thinks it holds it"), t("Redis مابيدعمش TTL", "Redis has no TTL"), t("الـ lock بيعمل deadlock دايماً", "It always deadlocks")],
        answer: 1,
        explanation: t("محتاج fencing token أو constraint في الـ DB يرفض الكتابة المتأخرة.", "You need a fencing token or a DB constraint that rejects the late write."),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Hold endpoint بـ conditional update', 'A hold endpoint with a conditional update'),
        difficulty: 'advanced',
        requirements: [
          t("اكتب function `holdRoom(db, req)` بتحجز أوضة لفترة ليالي في transaction واحدة.", "Write `holdRoom(db, req)` that holds a room for a range of nights in one transaction."),
          t("لو أي ليلة مليانة، ارجع `{ ok: false, reason: 'SOLD_OUT' }` من غير ما يتغير أي حاجة.", "If any night is full, return `{ ok: false, reason: 'SOLD_OUT' }` with nothing changed."),
          t("لازم تكون idempotent بالـ idempotency key.", "It must be idempotent by idempotency key."),
        ],
        hints: [
          t("قارن `rowCount` بعدد الليالي.", "Compare `rowCount` to the number of nights."),
          t("دور على حجز موجود بنفس الـ key الأول.", "Look up an existing booking with the same key first."),
        ],
        expected: t("طلبين متزامنين على آخر أوضة: واحد بياخد HELD والتاني SOLD_OUT، والـ reserved عمره ما بيعدي الـ total.", "Two concurrent requests for the last room: one gets HELD, the other SOLD_OUT, and reserved never exceeds total."),
        solution: {
          lang: 'typescript',
          code: `import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';

interface HoldReq { userId: number; hotelId: number; roomTypeId: number; checkin: string; checkout: string; idemKey: string; }

function nightsBetween(checkin: string, checkout: string): string[] {
  const out: string[] = [];
  for (let d = new Date(checkin); d < new Date(checkout); d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export async function holdRoom(db: Pool, r: HoldReq) {
  const existing = await db.query(
    'SELECT id, status, hold_expires_at FROM bookings WHERE user_id = $1 AND idempotency_key = $2',
    [r.userId, r.idemKey]);
  if (existing.rowCount) return { ok: true, booking: existing.rows[0] };

  const nights = nightsBetween(r.checkin, r.checkout);
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const upd = await client.query(
      \`UPDATE room_inventory SET reserved = reserved + 1
        WHERE hotel_id = $1 AND room_type_id = $2 AND night >= $3 AND night < $4
          AND reserved + 1 <= total
        RETURNING price_cents\`,
      [r.hotelId, r.roomTypeId, r.checkin, r.checkout]);
    if (upd.rowCount !== nights.length) {
      await client.query('ROLLBACK');
      return { ok: false, reason: 'SOLD_OUT' as const };
    }
    const total = upd.rows.reduce((s, row) => s + row.price_cents, 0);
    const id = randomUUID();
    await client.query(
      \`INSERT INTO bookings (id, user_id, hotel_id, status, hold_expires_at, idempotency_key, total_cents)
       VALUES ($1, $2, $3, 'HELD', now() + interval '10 minutes', $4, $5)\`,
      [id, r.userId, r.hotelId, r.idemKey, total]);
    for (const n of nights) {
      await client.query('INSERT INTO booking_nights (booking_id, night, room_type_id, qty) VALUES ($1,$2,$3,1)', [id, n, r.roomTypeId]);
    }
    await client.query('COMMIT');
    return { ok: true, booking: { id, status: 'HELD', totalCents: total } };
  } catch (e: any) {
    await client.query('ROLLBACK');
    if (e.code === '23505') {            // unique violation: a concurrent retry with the same key won
      const again = await db.query('SELECT id, status FROM bookings WHERE user_id = $1 AND idempotency_key = $2', [r.userId, r.idemKey]);
      return { ok: true, booking: again.rows[0] };
    }
    throw e;
  } finally {
    client.release();
  }
}`,
        },
        explanation: t(
          "الـ conditional update بيخلي الـ DB تعمل serialize على كل صف ليلة، والمقارنة بعدد الليالي بتضمن all-or-nothing. الـ unique constraint على الـ idempotency key بيحل race الـ retry المتزامن.",
          "The conditional update makes the DB serialise on each night row, and comparing with the night count guarantees all-or-nothing. The unique constraint on the idempotency key resolves the concurrent-retry race.",
        ),
      },
      {
        title: t('صمم الـ waiting room', 'Design the waiting room'),
        difficulty: 'advanced',
        requirements: [
          t("حفلة 30 ألف كرسي، 1.5 مليون مستخدم متوقع، الـ booking service بيستحمل 300 checkout في الثانية.", "A 30k-seat concert, 1.5M expected users, the booking service handles 300 checkouts per second."),
          t("حدد معدل الإدخال، شكل الـ token، وإزاي تمنع الـ bots وإزاي تقفل الطابور لما التذاكر تخلص.", "Specify the admission rate, token shape, bot prevention, and how to close the queue when sold out."),
        ],
        solution: {
          lang: 'text',
          code: `Admission rate: ~300 checkouts/s capacity, avg checkout 3 min, ~2 req/s per active user
  → keep ~ 9,000 active users at a time; admit ~50/s (3,000/min) and refill as tokens expire.
Queue: Redis ZSET queue:{event} score = random() assigned at T-15min for early arrivals,
  then arrival time for latecomers. Position polled from CDN-cached endpoint every 10 s.
Token: JWT { sub: userId, evt: 77, exp: now+10min, jti } signed by queue service;
  booking service verifies signature + exp, and jti is single-use per checkout.
Bots: login required, 1 queue slot per verified phone, CAPTCHA at entry, max 4 tickets.
Sold out: Redis counter seats_left:{event} pre-loaded to 30,000, DECRBY on hold;
  when it reaches 0 flip a flag the CDN reads → static "sold out" page, stop admitting.
  Expired holds INCRBY the counter back and reopen admission.`,
        },
        explanation: t(
          "الطابور بيحول مشكلة 1.5M request في نفس اللحظة لـ stream ثابت قد الـ capacity. الـ token بيمنع إن حد يتخطى الطابور ويضرب الـ API مباشرة.",
          "The queue turns 1.5M simultaneous requests into a steady stream sized to capacity. The token prevents anyone bypassing the queue to hit the API directly.",
        ),
      },
    ],
    interview: [
      {
        q: t("صمم نظام حجز فنادق. إزاي تضمن إن مفيش double booking؟", "Design a hotel booking system. How do you guarantee no double booking?"),
        a: t(
          "Inventory كصف لكل (فندق، نوع أوضة، ليلة) فيه total و reserved و CHECK constraint `reserved <= total`. الـ hold بيعمل conditional update `reserved = reserved + 1 WHERE reserved < total` على كل الليالي في transaction واحدة ويتأكد إن عدد الصفوف = عدد الليالي. الـ hold ليه TTL، وفيه sweeper + lazy check. الـ confirm بيعمل lock على الـ booking، authorize، CONFIRMED + outbox، وبعدين capture. البحث منفصل وبيقرا projection في Redis/Elasticsearch.",
          "Inventory as a row per (hotel, room type, night) with total, reserved and a CHECK `reserved <= total`. A hold runs a conditional update `reserved = reserved + 1 WHERE reserved < total` across all nights in one transaction and verifies affected rows equal the number of nights. Holds have a TTL with a sweeper plus a lazy check. Confirm locks the booking, authorizes, sets CONFIRMED + outbox, then captures. Search is separate and reads a projection in Redis/Elasticsearch.",
        ),
        level: 'advanced',
        kind: 'system-design',
        followUps: [
          t("إزاي تتعامل مع حجز فندق + طيران مع بعض؟", "How do you handle booking a hotel + flight together?"),
          t("إيه اللي يحصل لو الدفع نجح بعد ما الـ hold انتهى؟", "What happens if payment succeeds after the hold expired?"),
        ],
        mistakes: [
          t("الاعتماد على Redis lock من غير ضمان في الـ DB.", "Relying on a Redis lock without a DB-level guarantee."),
          t("نداء الـ payment provider جوه transaction فاتحة وماسكة locks.", "Calling the payment provider inside an open transaction holding locks."),
        ],
      },
      {
        q: t("Optimistic ولا pessimistic locking لحجز كراسي حفلة؟", "Optimistic or pessimistic locking for concert seat booking?"),
        a: t(
          "في flash sale الـ contention عالي جداً على نفس الكراسي، فالـ optimistic هيخلي معظم الطلبات تفشل وتعمل retry وتزود الحمل. الأحسن pessimistic بـ `FOR UPDATE NOWAIT` مع ترتيب ثابت للكراسي، أو conditional update `WHERE status='FREE'`. وقبل ده كله waiting room يقلل الـ concurrency. في الأيام العادية الـ optimistic كويس.",
          "In a flash sale contention on the same seats is extreme, so optimistic locking makes most requests fail and retry, adding load. Better: pessimistic `FOR UPDATE NOWAIT` with a consistent seat order, or a conditional update `WHERE status='FREE'`. Before all that, a waiting room reduces concurrency. On normal days optimistic is fine.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t("إيه الفرق بين NOWAIT و SKIP LOCKED؟", "What is the difference between NOWAIT and SKIP LOCKED?")],
      },
      {
        q: t("المستخدم داس \"ادفع\" مرتين بسبب نت بطيء. إيه اللي يمنع خصم مرتين؟", "The user tapped \"Pay\" twice on a slow network. What prevents a double charge?"),
        a: t(
          "Idempotency-Key بيتولد في الـ client لكل محاولة checkout. السيرفر بيخزن (user, key) بـ unique constraint ونتيجة الطلب؛ الطلب التاني بيرجع نفس النتيجة. نفس الـ key بيتبعت للـ payment provider (Stripe بيدعم ده) فحتى لو احنا نادينا مرتين، الـ provider بيخصم مرة.",
          "An Idempotency-Key generated by the client per checkout attempt. The server stores (user, key) under a unique constraint with the result; the second request returns the same result. The same key is passed to the payment provider (Stripe supports this), so even if we call twice, the provider charges once.",
        ),
        level: 'junior',
        kind: 'scenario',
      },
    ],
    related: ['case-studies-ecommerce', 'case-studies-notifications', 'case-studies-auth-system', 'db-design', 'distributed', 'caching-messaging', 'sd-interview-rate-limiter', 'sd-interview-kv-store'],
    realWorld: [
      t("Booking.com و Airbnb بيفصلوا البحث (eventual) عن الحجز (transactional) بنفس الشكل ده.", "Booking.com and Airbnb separate search (eventual) from booking (transactional) the same way."),
      t("Ticketmaster و Queue-it بيستخدموا virtual waiting rooms في الحفلات الكبيرة.", "Ticketmaster and Queue-it use virtual waiting rooms for big concerts."),
      t("شركات الطيران بتعمل overbooking مقصود بناءً على نسب الـ no-show — trade-off business مش bug.", "Airlines overbook deliberately based on no-show rates — a business trade-off, not a bug."),
      t("حجز ملاعب الكورة والعيادات في مصر بيقع في نفس مشكلة الـ double booking لو اتعمل بـ SELECT ثم INSERT.", "Booking football pitches or clinics hits the same double-booking problem if built with SELECT then INSERT."),
    ],
  },
];
export default lessons;
