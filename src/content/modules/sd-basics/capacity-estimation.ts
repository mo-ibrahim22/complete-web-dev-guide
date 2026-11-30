import { t, p, h, ul, ol, code, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'sd-basics-capacity-estimation',
  title: t('الـ Capacity Estimation: مثال محلول خطوة بخطوة', 'Capacity Estimation: A Step-by-Step Worked Example'),
  summary: t(
    'حسابات back-of-the-envelope للـ QPS والـ storage والـ bandwidth والـ memory والـ servers — على مثال URL shortener ومثال photo sharing.',
    'Back-of-the-envelope maths for QPS, storage, bandwidth, memory and servers — worked through a URL shortener and a photo-sharing app.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('المنهجية', 'Method'),
  prerequisites: ['sd-basics-performance'],
  objectives: [
    t('تحفظ الـ shortcuts الرقمية اللي بتسرّع الحساب (86,400 ≈ 10^5)', 'Memorise numeric shortcuts that speed up maths (86,400 ≈ 10^5)'),
    t('تحسب average و peak QPS للقراءة والكتابة', 'Compute average and peak read and write QPS'),
    t('تقدّر الـ storage على 5 سنين والـ bandwidth والـ cache memory', 'Estimate 5-year storage, bandwidth and cache memory'),
    t('تستخدم الأرقام عشان تاخد قرارات تصميم فعلاً', 'Use the numbers to actually drive design decisions'),
  ],
  sections: [
    sec('why', t('ليه بنحسب؟', 'Why estimate?'), [
      p(
        "الهدف مش الدقة — الهدف **رتبة الحجم** (order of magnitude). الفرق بين 10 QPS و 10,000 QPS بيغير التصميم كله: الأول server واحد و Postgres، والتاني محتاج cache و replicas وممكن sharding. الحساب بياخد 5 دقايق وبيمنعك من over-engineering أو under-engineering.",
        "The goal is not precision — it is the **order of magnitude**. The difference between 10 QPS and 10,000 QPS changes the whole design: the first is one server and Postgres, the second needs caches, replicas and possibly sharding. Five minutes of maths prevent both over- and under-engineering.",
      ),
      table(
        [t('Shortcut', 'Shortcut'), t('القيمة', 'Value')],
        [t('ثواني اليوم', 'Seconds per day'), '86,400 ≈ 10^5'],
        [t('ثواني الشهر', 'Seconds per month'), '≈ 2.5 × 10^6'],
        [t('1 مليون request/يوم', '1 million requests/day'), '≈ 12 req/s'],
        [t('100 مليون request/يوم', '100 million requests/day'), '≈ 1,200 req/s'],
        ['1 KB × 1 million', '1 GB'],
        ['1 MB × 1 million', '1 TB'],
        [t('Peak factor نموذجي', 'Typical peak factor'), t('2x–5x المتوسط (10x للأحداث)', '2×–5× average (10× for events)')],
        [t('Postgres instance واحد (indexed reads)', 'One Postgres instance (indexed reads)'), t('~5k–20k QPS حسب الـ hardware', '~5k–20k QPS depending on hardware')],
        [t('Redis instance واحد', 'One Redis instance'), '~100k ops/s'],
      ),
    ]),
    sec('example-1', t('مثال 1: URL Shortener', 'Example 1: URL shortener'), [
      h('الافتراضات', 'Assumptions'),
      ul(
        ["100 مليون رابط جديد في الشهر.", "100 million new links per month."],
        ["نسبة القراءة للكتابة 100:1 (كل رابط بيتفتح 100 مرة في المتوسط).", "Read:write ratio 100:1 (each link is opened 100 times on average)."],
        ["نحتفظ بالروابط 5 سنين. كل record حوالي 500 bytes (الـ URL الطويل + metadata).", "Retain links for 5 years. Each record is about 500 bytes (long URL + metadata)."],
        ["Peak = 3x المتوسط. 20% من الروابط بتعمل 80% من الزيارات.", "Peak = 3× average. 20% of links get 80% of traffic."],
      ),
      code('javascript', `
        const SEC_PER_MONTH = 2.5e6;
        const writesPerMonth = 100e6;

        // 1) QPS
        const writeQps = writesPerMonth / SEC_PER_MONTH;   // ~40/s
        const readQps = writeQps * 100;                     // ~4,000/s
        const peakRead = readQps * 3;                       // ~12,000/s

        // 2) Storage (5 years)
        const records = writesPerMonth * 12 * 5;            // 6 billion
        const storageTB = (records * 500) / 1e12;           // 3 TB

        // 3) Bandwidth
        const inKBs = writeQps * 0.5;                       // 20 KB/s ingress
        const outKBs = readQps * 0.5;                       // 2 MB/s egress (redirect responses are tiny)

        // 4) Cache: 20% of one day's reads
        const readsPerDay = readQps * 86_400;               // ~350M
        const cacheGB = (readsPerDay * 0.2 * 500) / 1e9;    // ~35 GB

        // 5) Key space: base62, 7 chars
        const keySpace = 62 ** 7;                            // 3.5 trillion

        console.log({ writeQps, readQps, peakRead, records, storageTB, outKBs, cacheGB: Math.round(cacheGB), keySpace });
      `, {
        notes: [
          ['5', '100M ÷ 2.5M ثانية = 40 write/s — رقم صغير جداً، أي DB تستحمله.', '100M ÷ 2.5M seconds = 40 writes/s — tiny; any DB handles it.'],
          ['7', '12k read/s peak — ده اللي بيحدد التصميم: لازم cache قدام الـ DB.', '12k reads/s at peak — this drives the design: a cache in front of the DB is required.'],
          ['11', '3TB على 5 سنين: يدخل في Postgres كبير أو DynamoDB/Cassandra؛ مش محتاج sharding من أول يوم.', '3 TB over five years: fits a large Postgres or DynamoDB/Cassandra; no day-one sharding.'],
          ['18-19', 'قاعدة 80/20: نخزن 20% من القراءات اليومية → ~35GB تدخل في Redis cluster صغير.', '80/20 rule: cache 20% of daily reads → ~35 GB fits a small Redis cluster.'],
          ['22', '62^7 ≈ 3.5 تريليون أكبر بكتير من 6 مليار — 7 حروف كفاية.', '62^7 ≈ 3.5 trillion, far above 6 billion — 7 characters suffice.'],
        ],
        output: `{
  writeQps: 40,
  readQps: 4000,
  peakRead: 12000,
  records: 6000000000,
  storageTB: 3,
  outKBs: 2000,
  cacheGB: 35,
  keySpace: 3521614606208
}`,
      }),
      h('القرارات اللي طلعت من الأرقام', 'Decisions the numbers produced'),
      table(
        [t('الرقم', 'Number'), t('القرار', 'Decision')],
        [t('40 write/s', '40 writes/s'), t('Primary واحد كفاية؛ مفيش داعي لـ write sharding', 'One primary suffices; no write sharding needed')],
        [t('12k read/s peak', '12k reads/s peak'), t('Redis cache-aside + 2 read replicas؛ ممكن CDN للـ redirects الشائعة', 'Redis cache-aside plus two read replicas; possibly CDN for hot redirects')],
        ['3 TB / 5y', t('Storage عادي؛ نعمل partition بالسنة عشان الأرشفة', 'Ordinary storage; partition by year for archiving')],
        ['35 GB cache', t('Redis بـ 64GB أو cluster من 3 nodes', 'A 64 GB Redis or a three-node cluster')],
      ),
    ]),
    sec('example-2', t('مثال 2: تطبيق مشاركة صور', 'Example 2: a photo-sharing app'), [
      p(
        "هنا الـ media هي اللي بتتحكم. افتراضات: 10 مليون DAU، كل واحد بيرفع 0.2 صورة في اليوم (2M صورة/يوم)، الصورة الأصلية 2MB ومعاها 3 thumbnails مجموعهم 300KB، وكل مستخدم بيشوف 50 صورة في اليوم بمتوسط 200KB للصورة المعروضة.",
        "Here media dominates. Assumptions: 10 million DAU, each uploads 0.2 photos/day (2M photos/day), originals are 2 MB plus three thumbnails totalling 300 KB, and each user views 50 photos/day at an average 200 KB served size.",
      ),
      code('javascript', `
        const DAU = 10e6;
        const uploadsPerDay = DAU * 0.2;                         // 2M
        const uploadQps = uploadsPerDay / 1e5;                   // ~20/s (using 86,400 ≈ 1e5)

        const storagePerDayTB = (uploadsPerDay * 2.3e6) / 1e12;  // 4.6 TB/day
        const storagePerYearPB = (storagePerDayTB * 365) / 1000; // ~1.7 PB/year

        const viewsPerDay = DAU * 50;                            // 500M
        const viewQps = viewsPerDay / 1e5;                       // ~5,000/s
        const egressGbps = (viewQps * 200e3 * 8) / 1e9;          // ~8 Gbps avg

        console.log({ uploadQps, storagePerDayTB, storagePerYearPB: storagePerYearPB.toFixed(2), viewQps, egressGbps });
      `, {
        output: `{
  uploadQps: 20,
  storagePerDayTB: 4.6,
  storagePerYearPB: '1.68',
  viewQps: 5000,
  egressGbps: 8
}`,
        notes: [
          ['5-6', '1.7 PB في السنة → لازم object storage (S3/R2) مش disk على الـ server.', '1.7 PB/year → object storage (S3/R2), not server disks.'],
          ['10', '8 Gbps متوسط (وأكتر في الـ peak) → لازم CDN؛ الـ egress من الـ cloud مباشرة هيكلف ثروة.', '8 Gbps average (more at peak) → a CDN is mandatory; direct cloud egress would cost a fortune.'],
        ],
      }),
      warn(
        "الـ egress cost: 8 Gbps ≈ 2.6 PB في الشهر. بسعر cloud egress تقريبي $0.05/GB ده أكتر من $100k شهرياً. الـ CDN مش رفاهية هنا، ده قرار مالي.",
        "Egress cost: 8 Gbps ≈ 2.6 PB/month. At a rough cloud egress price of $0.05/GB that exceeds $100k per month. A CDN is not a luxury here; it is a financial decision.",
      ),
    ]),
    sec('servers', t('من QPS لعدد servers', 'From QPS to server count'), [
      ol(
        ["قيس (أو قدّر) الـ throughput لـ instance واحد بـ load test: مثلاً Node API بيعمل 1,500 req/s على 2 vCPU للـ endpoint ده.", "Measure (or estimate) one instance's throughput with a load test: e.g. a Node API serving 1,500 req/s on 2 vCPU for this endpoint."],
        ["اقسم الـ peak QPS على 70% من الرقم ده (headroom).", "Divide peak QPS by 70% of that number (headroom)."],
        ["ضيف N+1 أو N+2 للـ redundancy وتوزيعهم على AZs.", "Add N+1 or N+2 for redundancy and spread across AZs."],
      ),
      code('javascript', `
        const peakQps = 12_000, perInstance = 1_500, headroom = 0.7;
        const base = Math.ceil(peakQps / (perInstance * headroom));
        console.log('instances:', base, '+ redundancy =', base + 2);
      `, { output: 'instances: 12 + redundancy = 14' }),
      tip(
        "في الإنترفيو قرّب الأرقام بجرأة (2.5M بدل 2,592,000) وقول افتراضاتك بصوت عالي. المحاور بيقيّم طريقة التفكير مش الحساب.",
        "In interviews round aggressively (2.5M instead of 2,592,000) and state assumptions aloud. The interviewer grades reasoning, not arithmetic.",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "تصمم على المتوسط. الأنظمة بتقع في الـ peak (رمضان قبل الفطار، Black Friday، ماتش).",
        "Designing for the average. Systems fail at peak (Ramadan before iftar, Black Friday, a big match).",
      ),
      mistake(
        "تنسى الـ replication factor والـ indexes والـ backups في الـ storage. 3TB داتا ممكن تبقى 12TB disk فعلي.",
        "Forgetting replication factor, indexes and backups in storage. 3 TB of data can be 12 TB of actual disk.",
      ),
      best(
        "اختم كل حساب بـ **\"يبقى معنى ده إيه؟\"**: الأرقام لازم تتحول لقرار (cache، CDN، sharding، object storage). حساب من غير قرار ملوش لازمة.",
        "End every calculation with **\"so what does this mean?\"**: numbers must turn into decisions (cache, CDN, sharding, object storage). Maths without a decision is pointless.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('50 مليون request في اليوم تقريباً كام req/s؟', '50 million requests per day is roughly how many req/s?'),
      options: ['50', '~600', '~6,000', '~50,000'],
      answer: 1,
      explanation: t('50M ÷ 10^5 ≈ 500 (بالدقة ~580).', '50M ÷ 10^5 ≈ 500 (exactly ~580).'),
      difficulty: 'beginner',
    },
    {
      q: t('2 مليون صورة في اليوم × 2MB. الـ storage اليومي؟', '2 million photos/day × 2 MB. Daily storage?'),
      options: ['4 GB', '40 GB', '4 TB', '4 PB'],
      answer: 2,
      explanation: t('1MB × 1M = 1TB، يبقى 2MB × 2M = 4TB.', '1 MB × 1M = 1 TB, so 2 MB × 2M = 4 TB.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه أهم نتيجة من حساب الـ egress في تطبيق الصور؟', 'What is the key takeaway from the photo app egress calculation?'),
      options: [t('محتاج DB أكبر', 'Need a bigger DB'), t('CDN ضروري للأداء والتكلفة', 'A CDN is essential for performance and cost'), t('محتاج Kafka', 'Need Kafka'), t('مفيش مشكلة', 'No issue')],
      answer: 1,
      explanation: t('الـ media بيتخدم من الـ edge وبيقلل الـ egress من الـ origin بشكل ضخم.', 'Media served from the edge massively reduces origin egress.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('قدّر capacity لتطبيق chat', 'Estimate capacity for a chat app'),
      difficulty: 'intermediate',
      requirements: [
        t('50M DAU، كل واحد بيبعت 40 رسالة/يوم، الرسالة 200 bytes، retention سنتين، peak 5x', '50M DAU, 40 messages/user/day, 200 bytes/message, 2-year retention, 5× peak'),
        t('كل مستخدم أونلاين محتاج WebSocket مفتوح؛ 20% من الـ DAU أونلاين في نفس الوقت في الـ peak', 'Each online user holds a WebSocket; 20% of DAU are online concurrently at peak'),
        t('احسب: write QPS (متوسط و peak)، storage، عدد الـ connections، وعدد الـ gateway servers لو كل واحد بيشيل 100k connection', 'Compute write QPS (avg and peak), storage, connections, and gateway servers if each holds 100k connections'),
      ],
      solution: {
        lang: 'javascript',
        code: `const DAU = 50e6;
const msgsPerDay = DAU * 40;                  // 2B
const avgQps = msgsPerDay / 1e5;              // ~20,000 msg/s
const peakQps = avgQps * 5;                   // ~100,000 msg/s
const storageTB = msgsPerDay * 200 * 365 * 2 / 1e12; // ~292 TB (before replication)
const concurrent = DAU * 0.2;                 // 10M sockets
const gateways = Math.ceil(concurrent / 100e3 / 0.7); // 143 servers
console.log({ avgQps, peakQps, storageTB: Math.round(storageTB), concurrent, gateways });
// Decisions: write-optimised store (Cassandra/ScyllaDB) partitioned by conversation_id,
// stateful WebSocket gateways behind L4 LB, presence in Redis, fan-out via Kafka.`,
      },
      explanation: t('الـ peak 100k write/s و ~300TB بيوجهوا لـ wide-column store متوزع، و10M connection بيحتاجوا gateway layer مستقلة.', '100k writes/s at peak and ~300 TB point to a distributed wide-column store, and 10M connections require a dedicated gateway tier.'),
    },
  ],
  interview: [
    {
      q: t('ليه بنعمل capacity estimation في إنترفيو System Design؟', 'Why do capacity estimation in a system design interview?'),
      a: t("عشان الأرقام بتبرر القرارات: هل محتاج cache؟ sharding؟ CDN؟ object storage؟ 40 write/s مش محتاجة sharding، و 8 Gbps egress محتاجة CDN. كمان بيوري إن عندك حس هندسي بالأحجام. بعمله في 3–5 دقايق وبقرّب الأرقام.", "Because numbers justify decisions: do we need a cache, sharding, a CDN, object storage? 40 writes/s needs no sharding; 8 Gbps of egress needs a CDN. It also shows engineering intuition for scale. I spend 3–5 minutes and round aggressively."),
      level: 'junior',
      kind: 'system-design',
    },
    {
      q: t('إزاي تقدّر حجم الـ cache؟', 'How do you size a cache?'),
      a: t("بستخدم توزيع الوصول: غالباً 80/20، فبخزن الـ 20% الأشهر من الـ working set اليومي. أضرب عدد الـ objects في حجم الـ object (+ overhead حوالي 50–100 byte لكل key في Redis)، وأضيف replication. وبعدين أراقب الـ hit ratio وأعدل.", "I use the access distribution: usually 80/20, so I cache the hottest 20% of the daily working set. Multiply object count by object size (+ ~50–100 bytes Redis overhead per key), add replication, then monitor the hit ratio and adjust."),
      level: 'mid',
      kind: 'system-design',
    },
  ],
  related: ['sd-basics-performance', 'sd-basics-framework', 'caching-messaging', 'scalability', 'case-studies'],
  realWorld: [
    t('فرق الـ infrastructure بتعمل capacity planning كل ربع سنة قبل المواسم (رمضان، Black Friday) بنفس الطريقة دي.', 'Infrastructure teams do quarterly capacity planning before peak seasons (Ramadan, Black Friday) exactly this way.'),
    t('Jeff Dean نشر \"Numbers Everyone Should Know\" وبقت أساس الحسابات دي في Google.', 'Jeff Dean\'s \"Numbers Everyone Should Know\" became the basis for such estimates at Google.'),
  ],
};

export default lesson;
