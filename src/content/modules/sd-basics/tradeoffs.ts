import { t, p, h, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'sd-basics-tradeoffs',
  title: t('الـ Trade-offs: الأداء مقابل التكلفة والتعقيد', 'Trade-offs: Performance vs Cost vs Complexity'),
  summary: t(
    'مفيش تصميم مثالي، فيه تصميم مناسب لـ requirements معينة. هنتعلم أشهر الـ trade-offs في الـ system design، وإزاي تحسب performance مقابل cost بأرقام، وإزاي تكتب قرارك في ADR.',
    'There is no perfect design, only one that fits specific requirements. Learn the most common system-design trade-offs, how to weigh performance against cost with numbers, and how to record the decision in an ADR.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('الـ Trade-offs', 'Trade-offs'),
  prerequisites: ['sd-basics-performance', 'sd-basics-capacity-estimation'],
  objectives: [
    t('تسمّي الـ trade-offs الأساسية وتشرح كل طرف فيها', 'Name the core trade-offs and explain both sides of each'),
    t('تحسب تكلفة تحسين أداء أو availability بالفلوس قبل ما تقرره', 'Price a performance or availability improvement before committing to it'),
    t('تفرق بين القرارات اللي ترجع فيها بسهولة واللي مابترجعش', 'Distinguish reversible from irreversible decisions'),
    t('تكتب Architecture Decision Record بيوضح الـ context والبدائل والعواقب', 'Write an Architecture Decision Record capturing context, alternatives and consequences'),
  ],
  sections: [
    sec('what', t('يعني إيه trade-off؟', 'What is a trade-off?'), [
      p(
        "بص، كل قرار في الـ system design بيكسبك حاجة وبيخسرك حاجة. الـ cache بيسرّع القراءة بس بيجيب stale data. الـ replication بيرفع الـ availability بس بيعقّد الـ consistency. الـ microservices بتسهل الـ scaling بتاع الفرق بس بتضيف network calls وdebugging أصعب. زي ما تختار بين توك توك وعربية: التوك توك أرخص وبيدخل الحواري، العربية أأمن وأسرع على الطريق السريع — مفيش \"أحسن\" من غير ما تقول **لفين**.",
        "Every system-design decision buys something and costs something. A cache speeds reads but introduces stale data. Replication raises availability but complicates consistency. Microservices help teams scale independently but add network calls and harder debugging. Like choosing between a tuk-tuk and a car: the tuk-tuk is cheaper and fits narrow alleys, the car is safer and faster on the highway — there is no \"better\" without saying **where to**.",
      ),
      p(
        "المهندس الـ senior مش اللي يعرف \"الحل الصح\" — هو اللي يقدر يقول: **\"اخترت X على Y عشان الـ requirement الفلاني، ومستعد أدفع تمن Z، ولو الـ requirement ده اتغير هنرجع نفكر.\"** ده بالظبط اللي المحاورين بيدوروا عليه في [[sd-interview]].",
        "A senior engineer is not the one who knows \"the right answer\" — it is the one who can say: **\"I chose X over Y because of requirement R, I accept cost Z, and if R changes we revisit.\"** That is exactly what interviewers look for in [[sd-interview]].",
      ),
    ]),
    sec('catalog', t('كتالوج الـ trade-offs الأساسية', 'The core trade-off catalogue'), [
      table(
        [t('الـ Trade-off', 'Trade-off'), t('الطرف الأول', 'Side A'), t('الطرف التاني', 'Side B'), t('بتختار إزاي', 'How to choose')],
        [t('Latency مقابل Throughput', 'Latency vs throughput'), t('رد سريع لكل request', 'Fast response per request'), t('معالجة كمية كبيرة (batching)', 'High volume (batching)'), t('User-facing → latency؛ reports/ETL → throughput', 'User-facing → latency; reports/ETL → throughput')],
        [t('Consistency مقابل Availability', 'Consistency vs availability'), t('كل الناس تشوف نفس الداتا فوراً', 'Everyone sees the same data immediately'), t('النظام يرد حتى وقت الـ partition', 'System answers even during a partition'), t('فلوس ومخزون → consistency؛ likes و feeds → availability', 'Money and stock → consistency; likes and feeds → availability')],
        [t('Performance مقابل Cost', 'Performance vs cost'), t('p99 أقل', 'Lower p99'), t('فاتورة أقل', 'Smaller bill'), t('احسب قيمة الـ ms بالفلوس (تحت)', 'Price the millisecond (below)')],
        [t('Simplicity مقابل Flexibility', 'Simplicity vs flexibility'), t('Monolith و DB واحدة', 'One monolith, one DB'), t('Services ودوات متخصصة', 'Services and specialised tools'), t('ابدأ بسيط، فصّل لما الألم يبان', 'Start simple, split when pain appears')],
        [t('Read مقابل Write optimisation', 'Read vs write optimisation'), t('Indexes، denormalization، caches', 'Indexes, denormalisation, caches'), t('Writes أسرع وأرخص', 'Faster, cheaper writes'), t('بص على الـ read:write ratio', 'Look at the read:write ratio')],
        [t('Build مقابل Buy', 'Build vs buy'), t('تحكم كامل', 'Full control'), t('Time-to-market وصيانة أقل', 'Time-to-market, less maintenance'), t('اشتري اللي مش core business', 'Buy what is not your core business')],
        [t('Sync مقابل Async', 'Sync vs async'), t('بسيط، نتيجة فورية', 'Simple, immediate result'), t('Resilient، بيمتص الـ spikes', 'Resilient, absorbs spikes'), t('لو الـ user مش لازم يستنى النتيجة → async', 'If the user need not wait for the result → async')],
      ),
      diagram(t(`
        flowchart LR
          C["Cache"] -->|"يكسبك"| F["قراءة أسرع"]
          C -->|"يكلفك"| S["Stale data + invalidation"]
          R["Replication"] -->|"يكسبك"| A["Availability أعلى"]
          R -->|"يكلفك"| L["Replication lag + تكلفة"]
          Q["Queue"] -->|"يكسبك"| B["امتصاص الـ spikes"]
          Q -->|"يكلفك"| E["Eventual consistency + تشغيل"]
      `, `
        flowchart LR
          C["Cache"] -->|"buys"| F["Faster reads"]
          C -->|"costs"| S["Stale data + invalidation"]
          R["Replication"] -->|"buys"| A["Higher availability"]
          R -->|"costs"| L["Replication lag + cost"]
          Q["Queue"] -->|"buys"| B["Absorbs spikes"]
          Q -->|"costs"| E["Eventual consistency + ops"]
      `), t('كل أداة في الصندوق ليها تمن.', 'Every tool in the box has a price.')),
    ]),
    sec('perf-cost', t('الأداء مقابل التكلفة بالأرقام', 'Performance vs cost, with numbers'), [
      p(
        "\"عايزين نخلي الـ API أسرع\" مش requirement. السؤال الصح: **التحسين ده يساوي كام فلوس، وهيكلفنا كام؟** المنحنى بتاعهم مش خطي: أول 80% تحسين رخيص، وآخر 20% بيتكلف أضعاف.",
        "\"Make the API faster\" is not a requirement. The right question: **what is this improvement worth, and what will it cost?** The curve is not linear: the first 80% of improvement is cheap and the last 20% costs multiples.",
      ),
      code('text', `
        Scenario: product-detail API, 2,000 req/s peak, p99 = 900 ms

        Option A — add Redis cache (cache-aside, 60s TTL)
          Cost: 2 x cache.r6g.large  ~ $250/month  + ~1 week eng
          Effect: 85% hit ratio -> p99 ~ 120 ms, DB load -85%
          Bonus:  can downsize DB from db.r6g.2xlarge to .xlarge  -> saves ~$450/month
          Net:    ~ -$200/month (CHEAPER and faster)

        Option B — move DB to bigger instance (vertical)
          Cost: +$900/month, 0 eng time
          Effect: p99 ~ 600 ms (queries still hit disk)

        Option C — multi-region active-active for 40 ms lower latency abroad
          Cost: ~ +$12,000/month + months of eng + conflict handling
          Effect: only 6% of users are abroad

        Decision: A now; revisit C if international traffic > 30%.
      `, {
        title: t('مقارنة 3 خيارات بالأرقام', 'Comparing three options with numbers'),
        notes: [
          [7, 'تحسين الأداء ساعات بيقلل التكلفة لأنه بيشيل حمل عن أغلى component.', 'Performance work sometimes lowers cost because it offloads the most expensive component.'],
          [11, 'الـ vertical scaling أسهل حل بس مش بيحل سبب البطء.', 'Vertical scaling is the easiest move but does not fix the cause of slowness.'],
          ['13-15', 'تحسين كبير تقنياً بس قيمته قليلة لأن نسبة المستفيدين صغيرة.', 'Technically impressive but low value because few users benefit.'],
        ],
      }),
      h('نفس الفكرة للـ availability', 'The same idea for availability'),
      p(
        "كل \"9\" زيادة بيكلف تقريباً أضعاف اللي قبله: 99.9% ممكن تيجي من multi-AZ عادي، 99.99% محتاجة automatic failover وzero-downtime deploys وon-call، 99.999% محتاجة multi-region وفريق SRE. احسب تكلفة ساعة الـ downtime (revenue + سمعة + SLA penalties) وقارنها.",
        "Each extra \"9\" costs roughly multiples of the previous one: 99.9% can come from plain multi-AZ, 99.99% needs automatic failover, zero-downtime deploys and on-call, 99.999% needs multi-region and an SRE team. Compute the cost of an hour of downtime (revenue + reputation + SLA penalties) and compare.",
      ),
      code('text', `
        Revenue: $2M/month through checkout  -> ~$2,740/hour
        99.9%  -> 43.8 min down/month -> ~$2,000 lost/month
        99.99% ->  4.4 min down/month -> ~$200   lost/month
        Gain from extra nine: ~$1,800/month
        Cost of extra nine (failover infra + on-call share): ~$6,000/month
        -> Not worth it YET. Re-evaluate at ~$7M/month revenue.
      `, { output: 'A numeric argument beats "we must never go down".' }),
    ]),
    sec('reversible', t('قرارات بترجع وقرارات مابترجعش', 'Reversible and irreversible decisions'), [
      p(
        "Amazon بيقسم القرارات لـ **one-way doors** (صعب ترجع فيها) و**two-way doors** (ترجع فيها بسهولة). الـ two-way doors اتخذها بسرعة وجرب. الـ one-way doors خد وقتك فيها واكتبها.",
        "Amazon splits decisions into **one-way doors** (hard to reverse) and **two-way doors** (easy to reverse). Make two-way-door decisions fast and experiment; slow down and document one-way doors.",
      ),
      table(
        [t('Two-way door (سهل ترجع)', 'Two-way door (reversible)'), t('One-way door (صعب ترجع)', 'One-way door (hard to reverse)')],
        [t('حجم الـ instance، الـ TTL بتاع الـ cache', 'Instance size, cache TTL'), t('اختيار الـ primary database (SQL vs document)', 'Choice of primary database (SQL vs document)')],
        [t('Feature flag، إعدادات الـ load balancer', 'Feature flags, load-balancer settings'), t('شكل الـ public API و الـ IDs اللي العملاء بيخزنوها', 'Public API shape and IDs that clients store')],
        [t('مكتبة logging', 'A logging library'), t('الـ sharding key', 'The sharding key')],
        [t('عدد الـ workers', 'Worker count'), t('تقسيم الـ monolith لـ services بـ databases منفصلة', 'Splitting a monolith into services with separate databases')],
      ),
      tip(
        "اعمل الـ one-way door قابلة للرجوع لو تقدر: حط الـ database ورا repository layer ([[backend-arch]])، استخدم IDs opaque في الـ API، و version الـ API من أول يوم.",
        "Make one-way doors more reversible where you can: hide the database behind a repository layer ([[backend-arch]]), expose opaque IDs, and version the API from day one.",
      ),
    ]),
    sec('adr', t('توثيق القرار: الـ ADR', 'Recording the decision: the ADR'), [
      p(
        "الـ **Architecture Decision Record** ملف markdown قصير في الـ repo بيقول: كان فيه إيه، قررنا إيه، ليه، وإيه اللي خسرناه. بعد سنة لما حد يسأل \"مين العبقري اللي اختار كده؟\" هتلاقي الإجابة والـ context.",
        "An **Architecture Decision Record** is a short markdown file in the repo stating the context, the decision, why, and what we gave up. A year later when someone asks \"who chose this?\" the answer and its context are there.",
      ),
      code('text', `
        # ADR-012: Use Redis cache-aside for product details

        Status: Accepted (2026-03-14)

        ## Context
        Product API p99 is 900 ms at 2k req/s; 92% reads; DB CPU at 78%.
        NFR: p99 < 200 ms. Budget: no net cost increase.

        ## Options considered
        1. Redis cache-aside, 60 s TTL           (chosen)
        2. Bigger DB instance                     (+$900/mo, p99 ~600 ms - misses NFR)
        3. Read replicas                          (helps CPU, not latency of slow queries)

        ## Decision
        Option 1, with explicit invalidation on product update events.

        ## Consequences
        + p99 ~120 ms, DB load -85%, can downsize DB
        - Prices may be stale up to 60 s on listing pages (accepted by product)
        - Checkout MUST read price from DB, never from cache
        - New dependency to operate (Redis replica + monitoring)

        ## Revisit when
        Hit ratio < 70% or stale-price complaints appear.
      `, {
        notes: [
          [6, 'الـ context بأرقام: ده اللي بيخلي القرار مفهوم بعد سنين.', 'Context with numbers is what keeps the decision understandable years later.'],
          ['18-21', 'الـ consequences السلبية مكتوبة بصراحة — ده أهم جزء.', 'The negative consequences are written honestly — the most important part.'],
          [23, 'شرط المراجعة بيحول القرار لـ two-way door.', 'The revisit trigger turns the decision into a two-way door.'],
        ],
      }),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "الـ **resume-driven design**: تستخدم Kafka و Kubernetes و microservices لـ app بيخدم 2000 user لأنها \"الـ best practice\". التعقيد ده له تكلفة تشغيل حقيقية كل يوم.",
        "**Resume-driven design**: using Kafka, Kubernetes and microservices for a 2,000-user app because they are \"best practice\". That complexity carries a real operating cost every single day.",
      ),
      mistake(
        "تقول \"الحل ده أحسن\" من غير ما تقول أحسن في إيه. دايماً اربط القرار بـ requirement: \"أحسن في الـ write throughput اللي محتاجينه 20k/s\".",
        "Saying \"this is better\" without saying better at what. Always tie the decision to a requirement: \"better at the 20k/s write throughput we need\".",
      ),
      best(
        "ابدأ بأبسط تصميم يحقق الـ NFRs، وحدد إيه الـ signal اللي هيخليك تنقل للتصميم الأعقد (مثلاً: \"لما الـ DB CPU يعدي 70% → read replicas\").",
        "Start with the simplest design that meets the NFRs, and name the signal that triggers the more complex one (e.g. \"when DB CPU exceeds 70% → read replicas\").",
      ),
      best(
        "في الإنترفيو قول الـ trade-off بصوت عالي: \"هنا عندي خيارين... هختار ده عشان... والتمن هو...\". ده بيبان أكتر من أي اسم تقنية. الخطوات كاملة في [[sd-basics-framework]].",
        "In interviews, state trade-offs out loud: \"I have two options here... I pick this because... the price is...\". That signals more than any technology name. The full method is in [[sd-basics-framework]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('نظام بنكي لتحويل الفلوس وقت network partition. الأولوية لـ…', 'A bank transfer system during a network partition should prioritise…'),
      options: ['Availability', 'Consistency', 'Throughput', t('أقل تكلفة', 'Lowest cost')],
      answer: 1,
      explanation: t('رفض العملية أحسن من إن الرصيد يتصرف مرتين.', 'Rejecting an operation beats spending the balance twice.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي قرار one-way door؟', 'Which decision is a one-way door?'),
      options: [t('TTL الـ cache', 'Cache TTL'), t('عدد الـ pods', 'Pod count'), t('الـ sharding key لجدول فيه مليار صف', 'The sharding key of a billion-row table'), t('مستوى الـ logging', 'Log level')],
      answer: 2,
      explanation: t('تغيير الـ shard key معناه نقل كل الداتا — مكلف جداً.', 'Changing the shard key means moving all data — very expensive.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أهم جزء في الـ ADR؟', 'The most important part of an ADR?'),
      options: [t('اسم الكاتب', 'Author name'), t('الـ consequences بما فيها السلبية', 'Consequences, including negative ones'), t('Diagram ملون', 'A coloured diagram'), t('قائمة التقنيات', 'Technology list')],
      answer: 1,
      explanation: t('التمن اللي اتدفع هو اللي بيوضح ليه القرار اتاخد وامتى نراجعه.', 'The accepted cost explains why the decision was made and when to revisit it.'),
      difficulty: 'intermediate',
    },
    {
      q: t('تحسين latency بيفيد 3% من المستخدمين بتكلفة 10 أضعاف. التصرف الأفضل؟', 'A latency improvement helps 3% of users at 10× cost. Best action?'),
      options: [t('ننفذه فوراً', 'Ship it immediately'), t('نأجله ونحدد شرط نرجع له (مثلاً نسبة المستخدمين)', 'Defer it with an explicit revisit trigger (e.g. user share)'), t('نلغي الـ NFR', 'Drop the NFR'), t('نعمل vertical scaling', 'Scale vertically')],
      answer: 1,
      explanation: t('القيمة لازم تبرر التكلفة؛ شرط المراجعة بيخلي القرار مرن.', 'Value must justify cost; a revisit trigger keeps the decision flexible.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اكتب ADR لقرار حقيقي', 'Write an ADR for a real decision'),
      difficulty: 'intermediate',
      requirements: [
        t('السيناريو: Laravel app بيبعت 50k email يومياً synchronously جوه الـ request، والـ p99 للـ signup بقى 4 ثواني', 'Scenario: a Laravel app sends 50k emails/day synchronously inside the request; signup p99 is now 4 seconds'),
        t('اكتب ADR فيه context بأرقام، 3 بدائل، القرار، consequences إيجابية وسلبية، وشرط مراجعة', 'Write an ADR with numeric context, three alternatives, the decision, positive and negative consequences, and a revisit trigger'),
      ],
      hints: [t('فكّر في: queue + workers، SaaS email مع API أسرع، أو batch كل دقيقة.', 'Consider: queue + workers, a faster SaaS email API, or batching every minute.')],
      solution: {
        lang: 'text',
        code: `# ADR-021: Send transactional email via queued jobs

Status: Accepted

## Context
Signup p99 = 4.1 s; 3.6 s of it is SMTP handshake + send.
50k emails/day (~0.6/s avg, 15/s peak at campaigns). NFR: signup p99 < 500 ms.

## Options
1. Queue (Redis) + Laravel queue workers (Horizon)          <- chosen
2. Keep sync but switch to provider HTTP API (~300 ms)      - still on hot path, provider outage = failed signups
3. Cron batch every minute from an "outbox" table           - 60 s delay on password-reset emails is unacceptable

## Decision
Dispatch SendWelcomeEmail / SendPasswordReset as queued jobs, 3 workers,
retries: 5 with exponential backoff, failed jobs -> failed_jobs table + alert.

## Consequences
+ Signup p99 ~ 180 ms; provider outages no longer fail signups
+ Can absorb campaign spikes
- Email is eventually sent (seconds), not guaranteed at response time
- New moving parts: Redis, workers, Horizon dashboard, failed-job alerting
- Jobs must be idempotent (retries may resend) -> store message_id

## Revisit when
Queue wait time p95 > 30 s or volume > 1M/day (consider dedicated email service).`,
      },
      explanation: t('الـ ADR بيربط القرار بالـ NFR، بيرفض البدائل بأسباب مرتبطة بأرقام، وبيعترف بالتمن (eventual delivery وتشغيل workers).', 'The ADR ties the decision to the NFR, rejects alternatives for numeric reasons, and admits the price (eventual delivery, operating workers).'),
    },
  ],
  interview: [
    {
      q: t('اديني مثال على trade-off اتخذته في مشروع وإيه اللي خسرته.', 'Give an example of a trade-off you made in a project and what you gave up.'),
      a: t("مثال قوي: \"حطينا Redis cache قدام صفحات المنتجات بـ TTL 60 ثانية. الـ p99 نزل من 900 لـ 120ms والـ DB load نزل 85%. التمن إن السعر ممكن يبان قديم لدقيقة في صفحة الـ listing، فقررنا إن الـ checkout دايماً يقرا من الـ DB. وضفنا invalidation على event التحديث عشان نقلل الـ window.\" المهم: أرقام، تمن واضح، وإزاي قللت التمن.", "A strong answer: \"We put a Redis cache with a 60 s TTL in front of product pages. p99 dropped from 900 to 120 ms and DB load fell 85%. The price was that listing prices could be a minute stale, so checkout always reads from the DB, and we added invalidation on the update event to shrink the window.\" Key: numbers, an explicit cost, and how you mitigated it."),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('امتى تختار consistency وامتى availability؟', 'When do you choose consistency and when availability?'),
      a: t("حسب تكلفة الغلط. لو قراءة قديمة أو كتابة مكررة هتعمل ضرر حقيقي (فلوس، مخزون، حجوزات، صلاحيات) يبقى consistency وأقبل إن النظام يرفض أحياناً. لو الضرر بسيط (عدد likes، feed، views) يبقى availability و eventual consistency. ونفس النظام ممكن يختار الاتنين لـ features مختلفة. التفاصيل النظرية في CAP و PACELC في [[distributed]].", "By the cost of being wrong. If a stale read or duplicate write causes real harm (money, stock, bookings, permissions), choose consistency and accept occasional refusals. If the harm is small (like counts, feeds, views), choose availability and eventual consistency. One system can choose differently per feature. The theory — CAP and PACELC — is in [[distributed]]."),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('فريقك عايز ينقل لـ microservices. إزاي تقيّم القرار؟', 'Your team wants to move to microservices. How do you evaluate it?'),
      a: t("أسأل: إيه المشكلة اللي بنحلها بالظبط؟ لو deploys بطيئة وفرق كتير بتدوس على بعض، ده سبب. لو البطء من الـ DB، microservices مش هتحله. وأحسب التمن: network latency، distributed transactions، observability، CI/CD لكل service، on-call. غالباً البديل الأرخص modular monolith بحدود واضحة، وتفصل service واحدة لما يبان فيها احتياج scaling أو فريق مستقل. وأكتبه ADR بشرط مراجعة.", "I ask what problem exactly we are solving. If slow deploys and teams stepping on each other, that is a valid reason; if slowness comes from the DB, microservices will not fix it. Then I price it: network latency, distributed transactions, observability, CI/CD per service, on-call. Often the cheaper alternative is a modular monolith with clear boundaries, extracting one service when it shows a distinct scaling or team need — recorded as an ADR with a revisit trigger."),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['sd-basics-performance', 'sd-basics-spof', 'sd-basics-framework', 'distributed', 'backend-arch'],
  realWorld: [
    t('Amazon بيستخدم مفهوم one-way/two-way doors رسمياً في ثقافة اتخاذ القرار من رسالة Bezos للمساهمين 2015.', 'Amazon formally uses one-way/two-way doors in its decision culture, from Bezos’s 2015 shareholder letter.'),
    t('Prime Video نشروا 2023 إنهم رجعوا service من microservices/serverless لـ monolith ووفروا 90% من التكلفة — trade-off اتراجع بأرقام.', 'In 2023 Prime Video published how moving one service from serverless microservices back to a monolith cut its cost by 90% — a trade-off revisited with numbers.'),
    t('مشاريع زي Kubernetes و Spotify Backstage بيستخدموا ADRs و RFCs منشورة في الـ repo.', 'Projects such as Kubernetes and Spotify Backstage keep ADRs and RFCs published in their repositories.'),
  ],
};

export default lesson;
