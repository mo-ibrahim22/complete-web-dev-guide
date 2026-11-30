import { t, p, h, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'sd-interview-ride-sharing',
    title: t('تمرين: صمم Ride Sharing زي Uber', 'Practice: Design Ride Sharing like Uber'),
    summary: t(
      'Walk-through: location updates بمعدل عالي، الـ geospatial indexing (geohash و H3)، الـ matching بين الراكب والسواق، الـ trip state machine، ومنع الـ double booking.',
      'A walk-through: high-rate location updates, geospatial indexing (geohash and H3), rider-driver matching, the trip state machine, and preventing double booking.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    prerequisites: ['sd-interview-framework', 'sd-interview-estimation', 'sd-interview-chat'],
    objectives: [
      t('تصمم ingestion لملايين location updates في الدقيقة', 'Design ingestion for millions of location updates per minute'),
      t('تشرح الـ geospatial indexes وتستخدمها لإيجاد أقرب سواقين', 'Explain geospatial indexes and use them to find nearby drivers'),
      t('تضمن إن السواق مايتعينش لرحلتين في نفس الوقت', 'Guarantee a driver is never assigned two trips at once'),
    ],
    sections: [
      sec('requirements', t('1. المتطلبات والتقديرات', '1. Requirements and estimation'), [
        ul(
          ['الراكب يشوف العربيات القريبة ويطلب رحلة', 'Riders see nearby cars and request a trip'],
          ['السيستم يلاقي سواق مناسب، والسواق يقبل أو يرفض خلال 15 ثانية', 'The system finds a suitable driver, who accepts or declines within 15 seconds'],
          ['تتبع لحظي للعربية أثناء الرحلة', 'Live tracking of the car during the trip'],
          ['حساب السعر (مع surge) والدفع بعد الرحلة', 'Fare calculation (with surge) and payment after the trip'],
        ),
        p(
          "Non-functional: الـ matching خلال ثواني، **سواق واحد لرحلة واحدة** (strong consistency هنا بالذات)، والـ locations ممكن تبقى eventually consistent (قديمة بـ 4 ثواني عادي).",
          'Non-functional: matching within seconds, **one driver per trip** (strong consistency here specifically), while locations may be eventually consistent (4 seconds stale is fine).',
        ),
        table(
          [t('المقياس', 'Metric'), t('الحساب', 'Calculation'), t('النتيجة', 'Result')],
          [t('سواقين online في الـ peak', 'Online drivers at peak'), t('مفروض', 'assumed'), '1M'],
          ['Location updates', t('كل 4 ثواني', 'every 4 seconds'), '~250k writes/s'],
          [t('طلبات رحلات', 'Trip requests'), '20M/day', '~250/s (peak ~1k)'],
          [t('حجم الـ update', 'Update size'), 'driverId + lat/lng + ts', '~50 B ⇒ ~12 MB/s'],
        ),
        tip(
          'لاحظ عدم التماثل: **250k location writes/s** مقابل **~1k trip requests/s**. يعني مشكلتين مختلفتين: الـ locations محتاجة throughput و in-memory، والـ trips محتاجة correctness و transactions.',
          'Note the asymmetry: **250k location writes/s** versus **~1k trip requests/s**. Two different problems: locations need throughput and in-memory storage, trips need correctness and transactions.',
        ),
      ]),
      sec('geo', t('2. Deep dive: إزاي تلاقي أقرب سواقين', '2. Deep dive: finding nearby drivers'), [
        p(
          "الحل الساذج: `SELECT ... ORDER BY distance(...) LIMIT 10` على مليون سواق ⇒ full scan كل طلب. محتاجين **spatial index** يقسم الخريطة لخلايا، فالبحث يبقى \"هات السواقين في خلية الراكب والخلايا اللي جنبها\".",
          'The naive approach: `SELECT ... ORDER BY distance(...) LIMIT 10` over a million drivers => a full scan per request. We need a **spatial index** dividing the map into cells, so search becomes "drivers in the rider\'s cell and its neighbors".',
        ),
        table(
          [t('الطريقة', 'Approach'), t('الفكرة', 'Idea'), t('ملاحظات', 'Notes')],
          ['Geohash', t('string بيقسم العالم لمستطيلات؛ prefix مشترك = قريب', 'A string dividing the world into rectangles; shared prefix = nearby'), t('بسيط وبيشتغل مع أي KV store؛ مشكلة الحدود (نقطتين قريبتين بـ prefix مختلف) ⇒ لازم الـ 8 جيران', 'Simple and works with any KV store; edge problem (close points with different prefixes) => query the 8 neighbors')],
          ['Quadtree', t('شجرة بتقسم الخلية لـ 4 لما تزحم', 'A tree that splits a cell into 4 when crowded'), t('بيتكيف مع الكثافة (وسط البلد vs الصحرا)، بس تحديثه مع الحركة المستمرة أصعب', 'Adapts to density (downtown vs desert), but harder to update with constant movement')],
          ['H3 (Uber)', t('خلايا سداسية hierarchical', 'Hierarchical hexagonal cells'), t('كل الجيران على نفس المسافة، مناسب للـ surge pricing بالمناطق', 'All neighbors equidistant, suited to zone-based surge pricing')],
        ),
        code('typescript', `
          // Location service: Redis GEO (geohash-backed sorted set) per city
          import Redis from 'ioredis';
          const redis = new Redis();

          export async function updateLocation(city: string, driverId: string, lng: number, lat: number) {
            await redis.geoadd(\`drivers:\${city}:available\`, lng, lat, driverId);
            await redis.set(\`driver:\${driverId}:hb\`, Date.now(), 'EX', 30);  // liveness
          }

          export async function nearbyDrivers(city: string, lng: number, lat: number) {
            return redis.geosearch(
              \`drivers:\${city}:available\`,
              'FROMLONLAT', lng, lat,
              'BYRADIUS', 3, 'km',
              'ASC', 'COUNT', 20, 'WITHDIST',
            );
          }
        `, {
          notes: [
            ['6', 'key لكل مدينة = sharding طبيعي؛ القاهرة على shard واسكندرية على shard تاني.', 'One key per city = natural sharding; Cairo on one shard, Alexandria on another.'],
            ['7', 'heartbeat بـ TTL عشان السواق اللي الأبلكيشن بتاعه وقع يتشال من الـ available set.', 'A TTL heartbeat so a driver whose app died is removed from the available set.'],
            ['14-15', 'المسافة هنا خط مستقيم؛ الـ ETA الحقيقي محتاج routing engine على شبكة الشوارع.', 'Distance here is straight-line; real ETA needs a routing engine on the road graph.'],
          ],
        }),
        warn(
          'أقرب سواق بالمسافة مش دايمًا الأسرع وصولًا (نهر، كوبري، اتجاه واحد). خد أقرب 20 بالمسافة وبعدين رتبهم بالـ ETA من routing service.',
          'The nearest driver by distance is not always the fastest to arrive (a river, a bridge, one-way streets). Take the 20 nearest, then rank by ETA from a routing service.',
        ),
      ]),
      sec('high-level', t('3. التصميم العام', '3. High-level design'), [
        diagram(`
          flowchart LR
            DA["Driver app"] -->|location every 4s| GW["WebSocket gateway"]
            RA["Rider app"] -->|request trip| API["Trip API"]
            GW --> LOC["Location service"]
            LOC --> GEO[("Redis GEO per city")]
            LOC --> K["Kafka: location stream"]
            K --> TRK["Trip tracking + ETA"]
            K --> SURGE["Surge pricing: supply vs demand per H3 cell"]
            API --> M["Matching service"]
            M --> GEO
            M --> TDB[("Trips DB: Postgres")]
            M -->|offer| GW
            TRK -->|live position| RA
        `),
        h('الـ trip state machine', 'The trip state machine'),
        diagram(`
          stateDiagram-v2
            [*] --> REQUESTED
            REQUESTED --> MATCHING
            MATCHING --> DRIVER_ASSIGNED: driver accepts
            MATCHING --> NO_DRIVERS: timeout
            DRIVER_ASSIGNED --> ARRIVED
            ARRIVED --> IN_PROGRESS
            IN_PROGRESS --> COMPLETED
            DRIVER_ASSIGNED --> CANCELLED
            COMPLETED --> [*]
        `),
        p(
          "الـ trip حالتها في Postgres لأنها محتاجة **transactions** وhistory للفواتير والنزاعات. كل transition بيتحقق إنه مسموح من الحالة الحالية (`UPDATE ... WHERE status = 'MATCHING'`)، وده بيمنع race زي إن الراكب يلغي في نفس اللحظة اللي السواق قبل فيها.",
          'Trip state lives in Postgres because it needs **transactions** and history for invoices and disputes. Each transition checks that it is valid from the current state (`UPDATE ... WHERE status = \'MATCHING\'`), preventing races like the rider cancelling the instant the driver accepts.',
        ),
      ]),
      sec('matching', t('4. Deep dive: الـ matching ومنع الـ double booking', '4. Deep dive: matching and preventing double booking'), [
        ol(
          ['الـ matching service يجيب أقرب السواقين المتاحين ويرتبهم بالـ ETA والتقييم.', 'The matching service fetches the nearest available drivers and ranks them by ETA and rating.'],
          ['يعمل **lock** على أول سواق: `SET driver:{id}:lock {tripId} NX EX 20` — لو فشل يبقى سواق تاني بيتعرض عليه رحلة، فيروح للي بعده.', 'It **locks** the first driver: `SET driver:{id}:lock {tripId} NX EX 20` — if that fails, the driver is being offered another trip, so move on.'],
          ['يبعت offer للسواق عبر الـ gateway؛ عنده 15 ثانية.', 'It sends an offer via the gateway; the driver has 15 seconds.'],
          ['قبل ⇒ transaction في Postgres تحدث الـ trip والسواق مع بعض، وتشيل السواق من الـ available GEO set.', 'Accept => a Postgres transaction updates trip and driver together, then removes the driver from the available GEO set.'],
          ['رفض أو timeout ⇒ فك الـ lock وجرب اللي بعده.', 'Decline or timeout => release the lock and try the next.'],
        ),
        code('sql', `
          BEGIN;
          UPDATE drivers SET status = 'ON_TRIP', current_trip = 'trip_77'
           WHERE id = 'drv_9' AND status = 'AVAILABLE';
          -- 0 rows => driver already taken: ROLLBACK and try next driver

          UPDATE trips SET status = 'DRIVER_ASSIGNED', driver_id = 'drv_9'
           WHERE id = 'trip_77' AND status = 'MATCHING';
          -- 0 rows => rider cancelled meanwhile: ROLLBACK
          COMMIT;
        `, {
          notes: [
            ['2-3', 'الـ conditional update هو الضمان الحقيقي؛ الـ Redis lock مجرد تحسين يقلل التعارضات.', 'The conditional update is the real guarantee; the Redis lock is just an optimization reducing conflicts.'],
          ],
        }),
        best(
          'الـ Redis lock بيمنع إن سواق يستقبل offerين في نفس الوقت (تجربة سيئة)، بس الـ **correctness** النهائي جاي من الـ DB constraint/conditional update. ماتعتمدش على distributed lock لوحده للـ correctness.',
          'The Redis lock prevents a driver receiving two offers at once (bad UX), but final **correctness** comes from the DB conditional update. Never rely on a distributed lock alone for correctness.',
        ),
        mistake(
          'تخزين الـ location updates في Postgres: 250k writes/s لبيانات بتتغير كل 4 ثواني ومحدش محتاج history ليها بالدقة دي. مكانها in-memory + stream للـ analytics.',
          'Storing location updates in Postgres: 250k writes/s for data that changes every 4 seconds and whose fine-grained history nobody needs. It belongs in memory + a stream for analytics.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه بنسأل الـ 8 خلايا المجاورة في geohash؟', 'Why query the 8 neighboring cells with geohash?'),
        options: [
          t('عشان نقطتين قريبتين جدًا ممكن يبقوا في خلايا مختلفة على الحدود', 'Two very close points can fall in different cells at a boundary'),
          t('عشان نزود الـ cache hits', 'To increase cache hits'),
          t('عشان geohash مش دقيق', 'Because geohash is inaccurate'),
          t('مش ضروري', 'It is unnecessary'),
        ],
        answer: 0,
        explanation: t('مشكلة الحدود: الراكب على طرف الخلية والسواق على بعد 50 متر في الخلية اللي جنبها.', 'The edge problem: the rider is at a cell edge and a driver 50 meters away sits in the neighboring cell.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي بيضمن فعلًا إن السواق مايتعينش لرحلتين؟', 'What actually guarantees a driver is not assigned two trips?'),
        options: [t('Redis lock', 'A Redis lock'), t('Conditional update في transaction على الـ DB', 'A conditional update in a DB transaction'), t('الـ client app', 'The client app'), t('Kafka ordering', 'Kafka ordering')],
        answer: 1,
        explanation: t('الـ lock ممكن ينتهي TTL بتاعه أو يتلخبط في failover؛ الـ `WHERE status = AVAILABLE` في transaction هو الضمان.', 'A lock can expire or misbehave during failover; `WHERE status = AVAILABLE` in a transaction is the guarantee.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الـ location data في Redis والـ trips في Postgres؟', 'Why are locations in Redis and trips in Postgres?'),
        options: [
          t('الـ locations write-heavy وephemeral، والـ trips محتاجة transactions وhistory', 'Locations are write-heavy and ephemeral; trips need transactions and history'),
          t('Redis أرخص دايمًا', 'Redis is always cheaper'),
          t('Postgres مش بيدعم geo', 'Postgres does not support geo'),
          t('مفيش سبب', 'No reason'),
        ],
        answer: 0,
        explanation: t('اختيار الـ storage حسب طبيعة البيانات؛ وPostgres عنده PostGIS بس مش للـ 250k writes/s دي.', 'Storage follows data characteristics; Postgres has PostGIS, but not for these 250k writes/s.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صمم الـ surge pricing', 'Design surge pricing'),
        difficulty: 'advanced',
        requirements: [
          t('احسب multiplier لكل خلية H3 كل دقيقة بناءً على الطلب والعرض.', 'Compute a multiplier per H3 cell every minute from demand and supply.'),
          t('امنع القفزات المفاجئة وحط حد أقصى.', 'Prevent sudden jumps and cap the value.'),
          t('السعر اللي الراكب شافه لازم يتثبت لما يطلب.', 'The price the rider saw must be locked when they request.'),
        ],
        hints: [t('demand = طلبات آخر 5 دقايق، supply = سواقين available في الخلية.', 'demand = requests in the last 5 minutes, supply = available drivers in the cell.'), t('استخدم smoothing (exponential moving average).', 'Use smoothing (an exponential moving average).')],
        expected: t('Function بتحسب الـ multiplier + quote token بيتحفظ مع الـ trip.', 'A function computing the multiplier + a quote token stored with the trip.'),
        solution: { lang: 'typescript', code: `const MAX = 3.0;
const ALPHA = 0.3; // smoothing factor

export function nextMultiplier(prev: number, demand: number, supply: number): number {
  const ratio = demand / Math.max(supply, 1);
  const raw = ratio <= 1 ? 1 : Math.min(1 + (ratio - 1) * 0.5, MAX);
  const smoothed = ALPHA * raw + (1 - ALPHA) * prev;     // no sudden jumps
  return Math.round(smoothed * 10) / 10;                  // 1.0, 1.1, ...
}

// Quote: price shown to rider is signed and stored, valid for 2 minutes
export interface Quote { quoteId: string; cell: string; multiplier: number; fare: number; expiresAt: number }
// POST /trips { quoteId } -> server verifies quote not expired and uses its fare` },
        explanation: t('الـ stream processor بيقرا الـ location والـ request streams، يجمع لكل خلية H3، ويكتب الـ multipliers في cache. الـ quote بيضمن إن السعر مايتغيرش بين ما الراكب شافه وطلب.', 'A stream processor reads location and request streams, aggregates per H3 cell, and writes multipliers to a cache. The quote ensures the price does not change between viewing and requesting.'),
      },
    ],
    interview: [
      {
        q: t('السواق دخل نفق والـ app بطل يبعت location لدقيقة. يحصل إيه؟', 'The driver enters a tunnel and the app stops sending location for a minute. What happens?'),
        a: t('الـ heartbeat TTL بيخلص فيتشال من الـ available set (مش هيتعرض عليه رحلات جديدة). لو في رحلة، الـ tracking بيعمل dead reckoning (تقدير بالسرعة والاتجاه على الطريق) والـ app بيعمل buffer للـ points ويبعتها لما يرجع عشان حساب المسافة والسعر يبقى صح.', 'The heartbeat TTL expires and the driver leaves the available set (no new offers). If on a trip, tracking uses dead reckoning (estimating from speed and heading along the road), and the app buffers points and uploads them on reconnect so distance and fare stay correct.'),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('إزاي تعمل scale للـ location service عالميًا؟', 'How do you scale the location service globally?'),
        a: t('Shard بالمدينة/المنطقة (الرحلات محلية بطبيعتها)، وكل region فيها Redis cluster وgateways خاصة بيها. المدن الضخمة تتقسم لخلايا H3 على shards. مفيش داعي لـ global consistency للـ locations.', 'Shard by city/region (trips are inherently local), with each region running its own Redis cluster and gateways. Huge cities split into H3 cells across shards. Locations need no global consistency.'),
        level: 'advanced',
        kind: 'system-design',
      },
      {
        q: t('ليه WebSocket للسواق مش HTTP polling؟', 'Why WebSocket for drivers instead of HTTP polling?'),
        a: t('السواق محتاج يستقبل offers فورًا (server push) ويبعت location كل 4 ثواني؛ connection واحدة مفتوحة أرخص بكتير من request كل ثانية من مليون جهاز، وزي ما شفنا في [[sd-interview-chat]] الـ gateways بتتفصل كطبقة stateful.', 'Drivers must receive offers instantly (server push) and send location every 4 seconds; one open connection is far cheaper than a request per second from a million devices, and as in [[sd-interview-chat]] the gateways form a separate stateful tier.'),
        level: 'junior',
        kind: 'system-design',
      },
    ],
    related: ['sd-interview-chat', 'sd-interview-framework', 'distributed', 'caching-messaging'],
    realWorld: [
      t('Uber طورت H3 وفتحته open source، ونشرت عن خدمة الـ matching بتاعتها (DISCO) و Ringpop للـ sharding.', 'Uber built and open-sourced H3, and wrote about its matching service (DISCO) and Ringpop for sharding.'),
      t('نفس التصميم بيتطبق على delivery apps (طلبات، Talabat) وتتبع المناديب.', 'The same design applies to delivery apps (Talabat and similar) and courier tracking.'),
    ],
  },
];
export default lessons;
