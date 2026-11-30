import { t, p, h, ul, code, table, tip, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'sd-interview-estimation',
    title: t('الـ Back-of-the-envelope estimation والأرقام اللي لازم تحفظها', 'Back-of-the-Envelope Estimation and Numbers to Know'),
    summary: t(
      'إزاي تحسب QPS و storage و bandwidth و عدد السيرفرات في دقايق، بالأرقام المرجعية للـ latency والـ throughput اللي كل engineer لازم يعرفها.',
      'How to compute QPS, storage, bandwidth and server counts in minutes, using the reference latency and throughput numbers every engineer should know.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: t('المنهجية', 'Method'),
    prerequisites: ['sd-interview-framework'],
    objectives: [
      t('تحفظ جدول الـ latency (memory، SSD، network، cross-region) بالـ order of magnitude', 'Memorize the latency table (memory, SSD, network, cross-region) by order of magnitude'),
      t('تحول DAU لـ QPS متوسط و peak بسرعة', 'Convert DAU into average and peak QPS quickly'),
      t('تحسب storage لـ 5 سنين و bandwidth بالـ powers of 10', 'Compute 5-year storage and bandwidth with powers of ten'),
      t('تستخدم الرقم اللي طلع عشان تاخد قرار (cache، shard، CDN)', 'Use the resulting number to make a decision (cache, shard, CDN)'),
    ],
    sections: [
      sec('why', t('ليه بنحسب أصلًا؟', 'Why estimate at all?'), [
        p(
          "الـ estimation مش امتحان رياضة. الهدف إنك تعرف هل المشكلة دي \"سيرفر واحد وDB واحدة كفاية\" ولا \"محتاجين sharding و CDN\". رقم زي 50 QPS معناه إن Postgres واحدة تكفي وتبطل over-engineering؛ رقم زي 500K QPS معناه إن الـ cache والـ partitioning مش رفاهية.",
          "Estimation is not a math test. The goal is to learn whether the problem is \"one server and one DB is enough\" or \"we need sharding and a CDN\". A number like 50 QPS means a single Postgres suffices and you should stop over-engineering; 500K QPS means caching and partitioning are not optional.",
        ),
        tip(
          "قرّب بجرأة: الشهر 2.5M ثانية، اليوم ~100K ثانية (86,400 بالظبط). الإنترفيور عايز order of magnitude صح، مش رقم عشري.",
          "Round aggressively: a month is ~2.5M seconds, a day ~100K seconds (86,400 exactly). The interviewer wants the right order of magnitude, not decimals.",
        ),
      ]),
      sec('numbers', t('الأرقام اللي لازم تعرفها', 'Numbers every engineer should know'), [
        h('الـ Latency (تقريبي، hardware حديث)', 'Latency (approximate, modern hardware)'),
        table(
          [t('العملية', 'Operation'), t('الزمن', 'Time'), t('إحساس', 'Intuition')],
          ['L1 cache reference', '~1 ns', t('لحظي', 'Instant')],
          ['Main memory reference', '~100 ns', t('100× الـ L1', '100× L1')],
          [t('قراءة 1 MB متتابع من الـ memory', 'Read 1 MB sequentially from memory'), '~10-50 µs', ''],
          ['SSD random read (NVMe)', '~20-100 µs', ''],
          [t('قراءة 1 MB متتابع من SSD', 'Read 1 MB sequentially from SSD'), '~0.2-1 ms', ''],
          [t('Round trip جوه نفس الـ datacenter', 'Round trip within the same datacenter'), '~0.5 ms', ''],
          [t('Redis GET عبر الشبكة', 'Redis GET over the network'), '~0.5-1 ms', ''],
          [t('Query بسيطة بـ index في Postgres/MySQL', 'Simple indexed query in Postgres/MySQL'), '~1-5 ms', ''],
          ['HDD seek', '~10 ms', t('ليه الـ random IO على HDD وحش', 'Why random IO on HDD hurts')],
          [t('Round trip بين قارات (مصر ↔ أمريكا)', 'Cross-continent round trip (Egypt ↔ US)'), '~150 ms', t('سرعة الضوء مش هتتغير', 'Speed of light will not improve')],
        ),
        h('الـ Throughput لسيرفر/مكوّن واحد (order of magnitude)', 'Throughput per server/component (order of magnitude)'),
        table(
          [t('المكوّن', 'Component'), t('تقريبًا', 'Roughly')],
          [t('API server stateless (Node/Go) شغل بسيط', 'Stateless API server (Node/Go), light work'), '1K-10K req/s'],
          ['Redis instance', '~100K ops/s'],
          [t('Postgres/MySQL primary (writes بسيطة)', 'Postgres/MySQL primary (simple writes)'), '~5K-10K writes/s'],
          [t('Postgres/MySQL reads بـ index (مع cache حلو)', 'Postgres/MySQL indexed reads (warm cache)'), '~10K-50K reads/s'],
          [t('Kafka partition', 'Kafka partition'), '~10 MB/s'],
          [t('كارت شبكة 10 Gbps', '10 Gbps NIC'), '~1.25 GB/s'],
        ),
        h('الـ Powers of 10 والـ data sizes', 'Powers of ten and data sizes'),
        table(
          [t('الوحدة', 'Unit'), t('القيمة', 'Value'), t('مثال', 'Example')],
          ['KB', '10^3', t('رسالة chat أو tweet بالـ metadata ~1 KB', 'A chat message or tweet with metadata ~1 KB')],
          ['MB', '10^6', t('صورة مضغوطة ~200 KB - 2 MB', 'A compressed photo ~200 KB - 2 MB')],
          ['GB', '10^9', t('دقيقة فيديو HD ~50-100 MB', 'One minute of HD video ~50-100 MB')],
          ['TB', '10^12', t('هارد سيرفر عادي ~ عدة TB', 'A typical server disk ~ a few TB')],
          ['PB', '10^15', t('YouTube/Instagram scale', 'YouTube/Instagram scale')],
        ),
        mistake(
          "خلط bits و bytes: 1 Gbps = 125 MB/s مش 1 GB/s. الشبكة بتتقاس بالـ bits، والـ storage بالـ bytes.",
          "Mixing bits and bytes: 1 Gbps = 125 MB/s, not 1 GB/s. Networks are measured in bits, storage in bytes.",
        ),
      ]),
      sec('recipe', t('الوصفة خطوة بخطوة', 'The step-by-step recipe'), [
        code('text', `
          1) QPS       = DAU × actions_per_user_per_day / 86,400 (~10^5)
          2) Peak QPS  = QPS × 2..5      (or × 10 for flash events)
          3) Storage   = writes_per_day × bytes_per_record × 365 × years × replication(3)
          4) Bandwidth = QPS × bytes_per_response   (separate ingress / egress)
          5) Servers   = peak_QPS / per_server_capacity   (+ headroom 30-50%)
          6) Cache     = 20% of daily read working set (80/20 rule)
        `, {
          title: t('6 معادلات بتغطي 90% من الإنترفيوهات', 'Six formulas that cover 90% of interviews'),
          notes: [
            [1, 'قسمة على 10^5 بدل 86,400 بتسهل الحساب وغلطها 15% بس.', 'Dividing by 10^5 instead of 86,400 simplifies math with only ~15% error.'],
            [3, 'متنساش الـ replication؛ أغلب الـ storage systems بتحفظ 3 نسخ.', 'Do not forget replication; most storage systems keep three copies.'],
            [6, 'الـ cache مش لازم يشيل كل حاجة، بس الـ hot data.', 'The cache does not need everything, only hot data.'],
          ],
        }),
        h('مثال محلول: خدمة صور زي Instagram', 'Worked example: an Instagram-like photo service'),
        code('text', `
          Assumptions: 100M DAU, each uploads 0.1 photo/day, views 50 photos/day
          Avg photo after compression: 500 KB (+ thumbnails ~ 50 KB)

          Uploads:  100M × 0.1 / 10^5          = 100 uploads/s   (peak ~300/s)
          Views:    100M × 50 / 10^5           = 50,000 views/s  (peak ~150K/s)
          Storage/day: 10M photos × 550 KB     ≈ 5.5 TB/day
          Storage 5y:  5.5 TB × 365 × 5        ≈ 10 PB  (× 3 replicas ≈ 30 PB, or erasure coding ~1.5×)
          Egress:  50K/s × ~200 KB (mix of thumbs + full) ≈ 10 GB/s ≈ 80 Gbps
          Metadata: 10M rows/day × 1 KB        ≈ 10 GB/day → ~18 TB in 5 years
        `, {
          title: t('من الأرقام للقرارات', 'From numbers to decisions'),
          notes: [
            [4, 'الـ writes قليلة: DB primary واحدة تشيل الـ metadata writes.', 'Writes are low: one primary can absorb metadata writes.'],
            [5, '150K view/s مستحيل يعدّي كله على الـ origin: لازم CDN.', '150K views/s cannot all hit the origin: a CDN is required.'],
            [7, '10 PB معناها object storage (S3) مش DB ولا filesystem عادي.', '10 PB means object storage (S3), not a DB or plain filesystem.'],
            [8, '80 Gbps egress = الـ CDN مش اختياري؛ وده كمان أكبر بند تكلفة.', '80 Gbps egress makes a CDN mandatory; it is also the largest cost line.'],
          ],
        }),
        best(
          "بعد كل رقم قول القرار اللي طالع منه بصوت عالي: \"100 upload/s يعني الـ write path بسيط؛ 150K view/s يعني CDN.\" الرقم من غير قرار ملوش قيمة.",
          "After each number, state the decision it implies aloud: \"100 uploads/s means the write path is simple; 150K views/s means a CDN.\" A number without a decision is worthless.",
        ),
      ]),
      sec('calculator', t('آلة حاسبة سريعة', 'A quick calculator'), [
        playground({
          title: t('غيّر الافتراضات وشوف النتيجة', 'Change the assumptions and see the result'),
          js: `
            const dau = 100e6, writesPerUser = 0.1, readsPerUser = 50;
            const bytesPerWrite = 550e3, bytesPerRead = 200e3, years = 5, peakFactor = 3;
            const day = 1e5;
            const fmt = (n) => n >= 1e15 ? (n/1e15).toFixed(1)+' PB' : n >= 1e12 ? (n/1e12).toFixed(1)+' TB' : n >= 1e9 ? (n/1e9).toFixed(1)+' GB' : n.toFixed(0);
            const wqps = dau * writesPerUser / day, rqps = dau * readsPerUser / day;
            console.log('write QPS', wqps, 'peak', wqps * peakFactor);
            console.log('read QPS', rqps, 'peak', rqps * peakFactor);
            console.log('storage/day', fmt(dau * writesPerUser * bytesPerWrite));
            console.log('storage total', fmt(dau * writesPerUser * bytesPerWrite * 365 * years));
            console.log('egress Gbps', (rqps * bytesPerRead * 8 / 1e9).toFixed(0));
            console.log('API servers (5K rps each, peak, +30%)', Math.ceil(rqps * peakFactor / 5000 * 1.3));
          `,
        }),
        tip(
          "اعمل الحساب على الـ board بالـ exponents: 10^8 × 50 / 10^5 = 5 × 10^4. أسرع وأقل غلط من الضرب العادي.",
          "Do the math on the board with exponents: 10^8 × 50 / 10^5 = 5 × 10^4. Faster and less error-prone than long multiplication.",
        ),
      ]),
      sec('pitfalls', t('أخطاء شائعة', 'Common pitfalls'), [
        ul(
          ["تحسب المتوسط وتنسى الـ peak. السيستم بيقع في الـ peak مش في المتوسط.", "Computing the average and forgetting the peak. Systems fail at peak, not on average."],
          ["تنسى الـ metadata والـ indexes (ممكن تبقى 20-50% زيادة على الـ data).", "Forgetting metadata and indexes (they can add 20-50% on top of the data)."],
          ["تقضي 10 دقايق في الحساب. 3-5 دقايق كفاية؛ احسب اللي بيأثر على قرار بس.", "Spending 10 minutes on arithmetic. 3-5 minutes is enough; compute only what drives a decision."],
          ["تفترض إن الـ traffic موزع بالتساوي على مدار اليوم والعالم. فيه time zones وأوقات ذروة (مثلًا بعد الفطار في رمضان).", "Assuming traffic is uniform across the day and the globe. Time zones and peaks exist (e.g. right after iftar during Ramadan)."],
        ),
        mistake(
          "إنك تقول \"محتاجين 1000 سيرفر\" من غير ما تحسب الـ capacity لكل سيرفر. الرقم لازم يجي من peak QPS ÷ capacity، مش من الإحساس.",
          "Saying \"we need 1000 servers\" without stating per-server capacity. The number must come from peak QPS ÷ capacity, not from gut feel.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('10M DAU، كل مستخدم بيعمل 20 request في اليوم. الـ QPS المتوسط تقريبًا؟', '10M DAU, 20 requests per user per day. Approximate average QPS?'),
        options: ['~200', '~2,000', '~20,000', '~200,000'],
        answer: 1,
        explanation: t('الحسبة: 10^7 × 20 / 10^5 = 2 × 10^3.', '10^7 × 20 / 10^5 = 2 × 10^3.'),
        difficulty: 'beginner',
      },
      {
        q: t('1 Gbps يساوي تقريبًا كام MB/s؟', 'Roughly how many MB/s is 1 Gbps?'),
        options: ['1000 MB/s', '125 MB/s', '8 MB/s', '1 MB/s'],
        answer: 1,
        explanation: t('1 byte = 8 bits، فـ 1000 Mb ÷ 8 = 125 MB.', '1 byte = 8 bits, so 1000 Mb ÷ 8 = 125 MB.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي أبطأ؟', 'Which is slowest?'),
        options: [t('Redis GET في نفس الـ DC', 'Redis GET in the same DC'), 'SSD random read', t('Round trip مصر ↔ أمريكا', 'Egypt ↔ US round trip'), 'Main memory reference'],
        answer: 2,
        explanation: t('~150ms مقابل ~1ms و ~100µs و ~100ns.', '~150 ms versus ~1 ms, ~100 µs and ~100 ns.'),
        difficulty: 'beginner',
      },
      {
        q: t('طلع معاك 150K reads/s على صور. أنسب قرار؟', 'You computed 150K image reads/s. Best decision?'),
        options: [t('نكبر الـ DB', 'Scale up the DB'), t('CDN قدام object storage', 'CDN in front of object storage'), t('نخزن الصور في Redis', 'Store images in Redis'), t('نزود API servers بس', 'Only add API servers')],
        answer: 1,
        explanation: t('الـ static content الكبير مكانه CDN؛ الـ origin يشوف cache misses بس.', 'Large static content belongs on a CDN; the origin sees only cache misses.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('قدّر خدمة chat', 'Estimate a chat service'),
        difficulty: 'intermediate',
        requirements: [
          t('50M DAU، كل مستخدم بيبعت 40 رسالة في اليوم، متوسط الرسالة 200 bytes + 300 bytes metadata', '50M DAU, 40 messages per user per day, 200 bytes text + 300 bytes metadata'),
          t('احسب write QPS متوسط و peak، storage في السنة بـ 3 replicas، وعدد الـ WebSocket connections المتزامنة لو 20% online في الـ peak', 'Compute average and peak write QPS, yearly storage with 3 replicas, and concurrent WebSocket connections if 20% are online at peak'),
          t('اكتب قرار واحد من كل رقم', 'Write one decision derived from each number'),
        ],
        hints: [t('سيرفر WebSocket واحد بيشيل ~50K-100K connection', 'One WebSocket server holds ~50K-100K connections')],
        solution: {
          lang: 'text',
          code: `Messages/day  = 50M × 40           = 2 × 10^9
Write QPS     = 2×10^9 / 10^5      = 20,000/s   (peak ×3 ≈ 60,000/s)
  -> beyond one SQL primary: need a write-scalable store (Cassandra/ScyllaDB,
     or SQL sharded by conversation_id)
Storage/year  = 2×10^9 × 500 B × 365 ≈ 365 TB  (× 3 replicas ≈ 1.1 PB)
  -> partitioned, time-ordered storage; consider TTL / cold tier for old chats
Concurrent    = 50M × 20%          = 10M connections
Gateways      = 10M / 50K          = 200 WebSocket servers (+ headroom ≈ 260)
  -> need a connection registry (userId -> gateway) e.g. in Redis`,
        },
        explanation: t(
          'كل رقم طلّع قرار: 60K writes/s بيستبعد DB واحدة، 1 PB في السنة بيطلب storage موزع مع tiering، و10M connection بيطلب gateways كتير وregistry يعرف كل user متوصل بأنهي سيرفر.',
          'Each number produced a decision: 60K writes/s rules out a single DB, 1 PB per year demands distributed storage with tiering, and 10M connections require many gateways plus a registry mapping each user to their server.',
        ),
      },
    ],
    interview: [
      {
        q: t('إزاي بتحسب عدد السيرفرات اللي محتاجها؟', 'How do you compute the number of servers needed?'),
        a: t(
          'Peak QPS ÷ القدرة الفعلية للسيرفر الواحد (من load test أو تقدير معقول زي 2-5K rps لـ API بسيط)، وبعدين أزود 30-50% headroom وأتأكد إن عندي N+1 أو N+2 عشان لو سيرفر أو AZ وقعت. بقول كمان إن الـ bottleneck غالبًا مش الـ API servers (دول stateless وبيتعملهم scale بسهولة) لكن الـ DB.',
          'Peak QPS ÷ the real per-server capacity (from a load test or a reasonable estimate like 2-5K rps for a light API), then add 30-50% headroom and ensure N+1 or N+2 for server or AZ failure. I also note the bottleneck is rarely the stateless API tier, which scales easily, but the database.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('ولو الـ request بيعمل 3 DB queries؟', 'What if each request makes three DB queries?')],
      },
      {
        q: t('اذكر أرقام latency تعرفها وليه مهمة في التصميم.', 'Name latency numbers you know and why they matter for design.'),
        a: t(
          'Memory ~100ns، SSD random ~100µs، round trip في الـ DC ~0.5ms، cross-continent ~150ms. معناها: الـ cache في الـ memory أسرع بـ 1000× من الـ disk، وإن N+1 queries كل واحدة 1ms بتتجمع بسرعة، وإن أي حاجة cross-region في الـ critical path هتاكل الـ latency budget كله، فبنحط CDN و replicas قريبة من المستخدمين.',
          'Memory ~100 ns, SSD random ~100 µs, in-DC round trip ~0.5 ms, cross-continent ~150 ms. Implications: in-memory caches are ~1000× faster than disk, N+1 queries at 1 ms each add up fast, and anything cross-region on the critical path consumes the whole latency budget, so we use CDNs and nearby replicas.',
        ),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('تحفظ الأرقام من غير ما تربطها بقرار', 'Memorizing numbers without tying them to decisions')],
      },
    ],
    related: ['sd-interview-framework', 'sd-basics', 'scalability'],
    realWorld: [
      t('الـ capacity planning في الشركات بيبدأ بنفس المعادلات قبل أي load test.', 'Capacity planning in companies starts with these same formulas before any load test.'),
      t('تقدير الـ egress بيحدد الجزء الأكبر من فاتورة الـ cloud لخدمات الميديا.', 'Egress estimates determine most of the cloud bill for media services.'),
    ],
  },
];
export default lessons;
