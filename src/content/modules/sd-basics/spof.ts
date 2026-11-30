import { t, p, h, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'sd-basics-spof',
  title: t('صيد الـ SPOFs والـ Fault Tolerance عملياً', 'Hunting SPOFs and Designing for Fault Tolerance'),
  summary: t(
    'طريقة منظمة تلاقي بيها كل Single Point of Failure في أي تصميم (حتى اللي مش servers)، وأدوات الـ fault tolerance: redundancy، failover، graceful degradation، bulkheads وتقليل الـ blast radius.',
    'A systematic way to find every single point of failure in a design (including the non-server ones), and the fault-tolerance toolkit: redundancy, failover, graceful degradation, bulkheads and blast-radius reduction.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['sd-basics-availability'],
  objectives: [
    t('تعمل failure-mode walk-through على أي architecture diagram', 'Run a failure-mode walk-through over any architecture diagram'),
    t('تكتشف الـ SPOFs المخفية: DNS، config، certificates، third parties، والأشخاص', 'Spot hidden SPOFs: DNS, config, certificates, third parties and people'),
    t('تختار بين active-active و active-passive وتعرف تكلفة كل واحد', 'Choose between active-active and active-passive and know the cost of each'),
    t('تصمم graceful degradation بحيث فشل feature مايوقعش النظام كله', 'Design graceful degradation so one failing feature does not take the whole system down'),
  ],
  sections: [
    sec('recap', t('فكرة سريعة: SPOF يعني إيه بالظبط؟', 'Quick recap: what exactly is a SPOF?'), [
      p(
        "في [[sd-basics-availability]] عرفنا إن الـ **SPOF** أي مكوّن لو وقع **لوحده** النظام كله (أو feature أساسية) يقف. الدرس ده عملي: إزاي **تصطادهم** بطريقة منظمة بدل ما تستنى الـ incident يعرّفك بيهم، وإزاي تقرر أنهي واحد يستاهل تصرف عليه فلوس.",
        "In [[sd-basics-availability]] we defined a **SPOF** as any component whose failure **alone** stops the whole system (or a critical feature). This lesson is practical: how to **hunt** them systematically instead of letting an incident introduce them, and how to decide which ones are worth paying to remove.",
      ),
      p(
        "خلي بالك: SPOF مش لازم يبقى server. ممكن يبقى **DNS provider واحد**، **SSL certificate** هيخلص بكرة ومحدش واخد باله، **ملف config** واحد بيتعمله deploy لكل الـ servers في نفس اللحظة، **API key** لـ payment provider واحد، أو **مهندس واحد** هو الوحيد اللي يعرف يعمل restore للـ database.",
        "Note: a SPOF need not be a server. It can be **a single DNS provider**, **a TLS certificate** expiring tomorrow that nobody noticed, **one config file** deployed to every server at the same instant, **one API key** for a single payment provider, or **one engineer** who is the only person able to restore the database.",
      ),
    ]),
    sec('walkthrough', t('الـ Failure-Mode Walk-through خطوة بخطوة', 'The failure-mode walk-through, step by step'), [
      p(
        "دي التقنية اللي الـ senior engineers بيعملوها على أي design doc. خد الرسمة، وعدّي على كل سهم وكل صندوق واسأل نفس الأسئلة. زي ما مدير المطعم يلف على المحطات ويسأل: \"لو الفرن ده باظ دلوقتي، الطلبات هتقف؟\"",
        "This is the technique senior engineers apply to every design doc. Take the diagram, walk every box and every arrow, and ask the same questions — like a restaurant manager walking the stations asking: \"if this oven broke right now, would orders stop?\"",
      ),
      ol(
        ["**ارسم الـ request path** لأهم 2–3 user journeys (مثلاً: checkout، login، redirect).", "**Draw the request path** for the 2–3 most important user journeys (e.g. checkout, login, redirect)."],
        ["**لكل مكوّن اسأل**: لو مات خالص؟ لو بقى بطيء 10x؟ لو رجع data غلط؟ (الـ slow والـ wrong أخطر من الـ dead).", "**For each component ask**: what if it dies completely? what if it gets 10× slower? what if it returns wrong data? (slow and wrong are more dangerous than dead)."],
        ["**حدد الأثر**: النظام كله يقف؟ feature واحدة؟ degraded؟ data loss؟", "**Classify the impact**: whole system down? one feature? degraded? data loss?"],
        ["**حدد الـ detection**: هنعرف إزاي؟ health check؟ alert؟ ولا من تويتر؟", "**Define detection**: how would we know? health check? alert? or from Twitter?"],
        ["**حدد الـ mitigation وتكلفته** ورتّب حسب (احتمال × أثر).", "**Define the mitigation and its cost**, then rank by (likelihood × impact)."],
      ),
      code('text', `
        Component      | Failure        | Impact                 | Detection          | Mitigation                     | Cost
        ---------------|----------------|------------------------|--------------------|--------------------------------|------
        Load balancer  | dies           | TOTAL outage           | external probe     | managed LB (multi-AZ)          | low
        API pods       | 1 of 4 dies    | none (LB reroutes)     | readiness probe    | already redundant              | -
        PostgreSQL     | primary dies   | writes fail ~60s       | replication lag    | sync standby + auto failover   | 2x DB
        PostgreSQL     | slow queries   | ALL requests time out  | p99 alert          | statement_timeout, pool limit  | low
        Redis          | dies           | DB gets 20x load       | error rate         | replica + cache fallback limit | medium
        Payment API    | 5xx / slow     | checkout fails         | circuit breaker    | 2nd provider OR queue + retry  | high
        TLS cert       | expires        | TOTAL outage           | cert-expiry alert  | auto-renew (ACME) + alert 14d  | ~0
        Cron host      | dies           | invoices not sent      | heartbeat check    | scheduler with leader election | low
      `, {
        title: t('مثال جدول FMEA مبسط لـ e-commerce API', 'A simplified FMEA table for an e-commerce API'),
        notes: [
          [5, 'الـ app tier غالباً redundant أصلاً — المشاكل الحقيقية بتبقى في الـ data tier والحاجات المنسية.', 'The app tier is usually already redundant — the real problems live in the data tier and forgotten pieces.'],
          [7, 'قاعدة بيانات **بطيئة** أخطر من واقعة: كل الـ threads بتستنى وكل الـ requests بتقع مع بعض.', 'A **slow** database is worse than a dead one: every thread waits and all requests fail together.'],
          [10, 'أرخص mitigation في الجدول ومن أشهر أسباب الـ outages الحقيقية.', 'The cheapest mitigation in the table and one of the most common real outage causes.'],
        ],
      }),
      tip(
        "الأداة دي اسمها رسمياً **FMEA** (Failure Mode and Effects Analysis). مش لازم تعملها بالشكل الرسمي — جدول زي اللي فوق في الـ design doc كفاية جداً.",
        "The formal name is **FMEA** (Failure Mode and Effects Analysis). You do not need the formal process — a table like the one above inside the design doc is plenty.",
      ),
    ]),
    sec('hidden', t('الـ SPOFs المخفية', 'Hidden SPOFs'), [
      table(
        [t('الـ SPOF', 'SPOF'), t('بيقع إزاي', 'How it fails'), t('الحل', 'Fix')],
        ['DNS', t('الـ provider نفسه بيقع أو record اتمسح غلط', 'The provider goes down or a record is deleted by mistake'), t('TTL معقول، DNS-as-code، أو secondary provider للأنظمة الحرجة جداً', 'Sane TTLs, DNS-as-code, or a secondary provider for very critical systems')],
        [t('Config / feature flags', 'Config / feature flags'), t('config غلط بيتنشر على كل الـ servers مرة واحدة', 'A bad config is pushed to every server at once'), t('Staged rollout للـ config زي الكود، validation قبل الـ apply', 'Stage config rollouts like code, validate before applying')],
        [t('الـ Certificates والـ secrets', 'Certificates and secrets'), t('بتنتهي صلاحيتها في يوم معين', 'They expire on a specific day'), t('Auto-renew + alert قبلها بأسبوعين', 'Auto-renew plus an alert two weeks ahead')],
        [t('Third-party API', 'Third-party API'), t('الـ provider بيقع أو بيعمل rate limit', 'The provider goes down or rate-limits you'), t('Timeouts، circuit breaker، queue وإعادة محاولة، أو provider بديل', 'Timeouts, circuit breaker, queue-and-retry, or a fallback provider')],
        [t('الـ Deploy pipeline', 'Deploy pipeline'), t('الـ CI واقع وفيه bug في production محتاج fix', 'CI is down while production needs a hotfix'), t('إجراء موثق لـ emergency deploy', 'A documented emergency-deploy procedure')],
        [t('الـ Region / الـ AZ', 'Region / AZ'), t('مشكلة كهربا أو شبكة في datacenter كامل', 'Power or network failure across a whole datacenter'), t('Multi-AZ دايماً؛ multi-region لو الـ SLO يستاهل', 'Always multi-AZ; multi-region only if the SLO justifies it')],
        [t('الأشخاص', 'People'), t('شخص واحد بس عارف الـ system', 'Only one person understands the system'), t('Runbooks، on-call rotation، game days', 'Runbooks, on-call rotation, game days')],
      ),
      warn(
        "أكبر الـ outages في التاريخ (زي CrowdStrike 2024 أو Facebook 2021) ماكانتش server وقع — كانت **تغيير** واحد اتنشر على كل حاجة مرة واحدة. الـ **change** نفسه SPOF لو مفيش staged rollout.",
        "The largest outages in history (e.g. CrowdStrike 2024 or Facebook 2021) were not a server dying — they were a single **change** pushed everywhere at once. The **change** itself is a SPOF without staged rollouts.",
      ),
    ]),
    sec('redundancy', t('الـ Redundancy: Active-Active مقابل Active-Passive', 'Redundancy: active-active vs active-passive'), [
      p(
        "شيل الـ SPOF = حط نسخة تانية + آلية تحوّل عليها. فيه شكلين أساسيين:",
        "Removing a SPOF = add another copy plus a mechanism to switch to it. There are two basic shapes:",
      ),
      diagram(t(`
        flowchart LR
          subgraph AA["Active-Active"]
            LB1["Load Balancer"] --> A1["Node A يخدم"]
            LB1 --> A2["Node B يخدم"]
          end
          subgraph AP["Active-Passive"]
            C["Clients"] --> P1["Primary يخدم"]
            P1 -. "replication" .-> S1["Standby مستني"]
            HB["Health monitor"] -. "failover" .-> S1
          end
      `, `
        flowchart LR
          subgraph AA["Active-Active"]
            LB1["Load Balancer"] --> A1["Node A serving"]
            LB1 --> A2["Node B serving"]
          end
          subgraph AP["Active-Passive"]
            C["Clients"] --> P1["Primary serving"]
            P1 -. "replication" .-> S1["Standby idle"]
            HB["Health monitor"] -. "failover" .-> S1
          end
      `)),
      table(
        [t('الجانب', 'Aspect'), 'Active-Active', 'Active-Passive'],
        [t('مناسب لـ', 'Fits'), t('Stateless services (API، web)', 'Stateless services (API, web)'), t('Stateful (DB primary، leader)', 'Stateful (DB primary, leader)')],
        [t('وقت الـ failover', 'Failover time'), t('تقريباً صفر (الـ LB بيشيل الـ node)', 'Near zero (LB drops the node)'), t('ثواني لدقايق (detection + promotion)', 'Seconds to minutes (detection + promotion)')],
        [t('استغلال الموارد', 'Resource use'), t('كله شغال', 'Everything serves'), t('الـ standby قاعد (تدفع على حاجة مش شغالة)', 'Standby sits idle (paying for unused capacity)')],
        [t('الخطر', 'Risk'), t('لازم كل node يستحمل الحمل لو التاني وقع (N+1)', 'Each node must absorb load if a peer dies (N+1)'), t('Split-brain لو الاتنين افتكروا نفسهم primary', 'Split-brain if both believe they are primary')],
      ),
      h('قاعدة N+1 و N+2', 'The N+1 and N+2 rule'),
      p(
        "لو محتاج 4 servers عشان تشيل الـ peak، شغّل **5** (N+1) عشان لو واحد وقع لسه قادر. لو بتعمل deploy بـ rolling update (بتشيل واحد كل مرة) وفي نفس الوقت ممكن واحد يقع، يبقى محتاج **N+2**. ولو موزع على 3 AZs ولازم تستحمل AZ كاملة تقع، كل AZ لازم يبقى فيها 50% من الـ peak مش 33%.",
        "If you need 4 servers for peak, run **5** (N+1) so losing one still leaves enough. If you deploy with rolling updates (removing one at a time) while a failure may also happen, you need **N+2**. And if you span three AZs and must survive losing a whole AZ, each AZ needs 50% of peak capacity, not 33%.",
      ),
      code('text', `
        Peak need: 12 pods of capacity
        Spread over 3 AZs, must survive losing 1 AZ
          -> remaining 2 AZs must carry 12 pods  -> 6 pods per AZ
          -> total = 6 x 3 = 18 pods (50% headroom, not 0%)
      `, { output: 'Over-provisioning is the price of surviving an AZ failure.' }),
    ]),
    sec('degradation', t('الـ Graceful Degradation والـ Blast Radius', 'Graceful degradation and blast radius'), [
      p(
        "مش كل SPOF يستاهل redundancy غالية. الحل الأرخص غالباً: **لو الحاجة دي وقعت، النظام يكمل بشكل أقل**. صفحة المنتج من غير recommendations أحسن مليون مرة من صفحة 500. زي المطعم لما الـ dessert station تقف — بيقولوا \"الحلو خلص\" مش بيقفلوا المطعم.",
        "Not every SPOF deserves expensive redundancy. The cheaper fix is often: **if this dependency fails, keep running with less**. A product page without recommendations beats a 500 page every time — like a restaurant whose dessert station stops: they say \"no desserts today\", they do not close.",
      ),
      code('typescript', `
        async function getProductPage(id: string) {
          // Critical: if this fails, the page genuinely cannot render
          const product = await productRepo.findById(id);

          // Non-critical: each has a tight timeout and a fallback
          const [reviews, recs] = await Promise.allSettled([
            withTimeout(reviewsClient.top(id), 300),
            withTimeout(recsClient.forProduct(id), 200),
          ]);

          return {
            product,
            reviews: reviews.status === 'fulfilled' ? reviews.value : [],
            recommendations: recs.status === 'fulfilled' ? recs.value : cachedBestSellers(),
          };
        }
      `, {
        notes: [
          [3, 'الـ dependency الحرجة الوحيدة؛ هنا الفشل مقبول يرجع error.', 'The only critical dependency; failing here may legitimately return an error.'],
          ['6-9', '`allSettled` بيضمن إن فشل واحد مايرميش exception على الكل، والـ timeouts بتمنع إن البطء يتنقل.', '`allSettled` keeps one failure from throwing for all, and timeouts stop slowness from spreading.'],
          [14, 'Fallback لـ data static/cached بدل ما نرجع فاضي.', 'Fall back to static/cached data instead of nothing.'],
        ],
      }),
      h('تقليل الـ blast radius', 'Reducing blast radius'),
      ul(
        ["**Bulkheads**: pools منفصلة (connections، threads) لكل dependency عشان dependency بطيئة ماتاكلش كل الـ pool. التفاصيل في [[distributed-resilience]].", "**Bulkheads**: separate pools (connections, threads) per dependency so a slow one cannot exhaust everything. Details in [[distributed-resilience]]."],
        ["**Cell-based architecture**: قسّم المستخدمين على cells مستقلة (كل cell فيها stack كامل)؛ مشكلة في cell بتأثر على جزء بس.", "**Cell-based architecture**: split users into independent cells (each a full stack); a problem in one cell affects only that slice."],
        ["**Staged rollouts**: canary على 1% → 10% → 100% مع rollback أوتوماتيك.", "**Staged rollouts**: canary at 1% → 10% → 100% with automatic rollback."],
        ["**Queues بين الطبقات**: لو الـ consumer وقع، الـ messages بتستنى بدل ما تضيع.", "**Queues between tiers**: if the consumer dies, messages wait instead of being lost."],
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "إنك تحط replica وتفتكر خلاص. لو الـ failover عمره ما اتجرب، غالباً مش هيشتغل وقت الحاجة (credentials قديمة، DNS TTL طويل، الـ app مش بيعمل reconnect).",
        "Adding a replica and calling it done. If failover has never been exercised, it usually fails when needed (stale credentials, long DNS TTLs, apps that never reconnect).",
      ),
      mistake(
        "Health check بيرجع 200 دايماً حتى لو الـ DB مش متاحة — أو العكس، health check بيفحص كل الـ dependencies فلما Redis يقع الـ LB يشيل **كل** الـ pods.",
        "A health check that always returns 200 even when the DB is unreachable — or the opposite, one that checks every dependency so a Redis outage makes the LB remove **all** pods.",
      ),
      best(
        "اعمل **game days**: اقفل replica أو AZ بنفسك في staging (أو production بحذر) وشوف اللي بيحصل. اللي مااتجربش مش موجود.",
        "Run **game days**: kill a replica or an AZ yourself in staging (or carefully in production) and watch. An untested failover does not exist.",
      ),
      best(
        "مش كل حاجة محتاجة 99.99%. صرف على شيل الـ SPOFs بتاعة الـ critical path بس، والباقي graceful degradation. الحسبة دي جزء من [[sd-basics-tradeoffs]].",
        "Not everything needs 99.99%. Spend on removing SPOFs on the critical path; give the rest graceful degradation. That calculation is part of [[sd-basics-tradeoffs]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي سيناريو غالباً أخطر على النظام؟', 'Which scenario is usually more dangerous for the system?'),
      options: [t('الـ DB وقعت خالص', 'The DB is completely down'), t('الـ DB بقت بطيئة 20 مرة', 'The DB became 20× slower'), t('Pod واحد من 6 وقع', 'One of six pods died'), t('Replica واحدة متأخرة ثانية', 'One replica is one second behind')],
      answer: 1,
      explanation: t('البطء بيخلي كل الـ threads والـ connections تستنى فبتتنقل المشكلة لكل الطبقات، بينما الوقوع الصريح بيتكشف بسرعة ويعمل fail fast.', 'Slowness makes every thread and connection wait, spreading the failure upstream, whereas a hard failure is detected quickly and fails fast.'),
      difficulty: 'intermediate',
    },
    {
      q: t('محتاج 6 servers للـ peak وموزع على 3 AZs ولازم تستحمل وقوع AZ. أقل عدد servers؟', 'You need 6 servers at peak across 3 AZs and must survive losing one AZ. Minimum servers?'),
      options: ['6', '8', '9', '12'],
      answer: 2,
      explanation: t('الـ 2 AZ الباقيين لازم يشيلوا 6، يعني 3 لكل AZ × 3 = 9.', 'The remaining two AZs must carry 6, so 3 per AZ × 3 = 9.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Active-passive مناسب أكتر لـ…', 'Active-passive fits best for…'),
      options: [t('Stateless API pods', 'Stateless API pods'), t('Primary database', 'A primary database'), t('Static files على CDN', 'Static files on a CDN'), t('Frontend SPA', 'A frontend SPA')],
      answer: 1,
      explanation: t('الـ stateful components اللي لازم يبقى فيها writer واحد بتستخدم primary + standby.', 'Stateful components that need a single writer use a primary plus a standby.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه الـ SPOF المشترك في أكبر الـ outages التاريخية؟', 'What SPOF is common to many of the largest historical outages?'),
      options: [t('Hard disk واحد', 'A single hard disk'), t('تغيير config/code اتنشر على كل حاجة مرة واحدة', 'A config/code change pushed everywhere at once'), t('CPU ضعيف', 'A weak CPU'), t('قلة الـ RAM', 'Not enough RAM')],
      answer: 1,
      explanation: t('الـ change نفسه بيبقى SPOF لو مفيش staged rollout.', 'The change itself becomes a SPOF without staged rollout.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اعمل FMEA لنظام حجز مواعيد عيادات', 'Run an FMEA for a clinic appointment-booking system'),
      difficulty: 'intermediate',
      requirements: [
        t('النظام: Nginx واحد → 2 Laravel servers → MySQL واحدة، Redis للـ sessions، SMS provider للتأكيد، cron على server 1 بيبعت reminders', 'System: one Nginx → two Laravel servers → one MySQL, Redis for sessions, an SMS provider for confirmations, a cron on server 1 sending reminders'),
        t('اعمل جدول (component، failure، impact، detection، mitigation)', 'Produce a table (component, failure, impact, detection, mitigation)'),
        t('رتب أهم 3 حاجات تتصلح أول', 'Rank the top three fixes'),
      ],
      hints: [t('فكّر في الـ sessions: لو Redis وقع، الناس هتعمل logout؟', 'Think about sessions: if Redis dies, are users logged out?'), t('الـ cron موجود على server واحد بس.', 'The cron runs on one server only.')],
      solution: {
        lang: 'text',
        code: `Component | Failure        | Impact                      | Detection            | Mitigation
----------|----------------|-----------------------------|----------------------|------------------------------------------
Nginx     | dies           | TOTAL outage                | external uptime probe| managed LB or 2 Nginx + floating IP
Laravel   | 1 dies         | none (if Nginx health-checks)| upstream health      | already redundant; add max_fails in Nginx
MySQL     | dies           | TOTAL outage + data risk    | replication monitor  | replica + automated failover, backups tested
MySQL     | slow           | all requests time out       | p99 alert            | query timeouts, indexes, read replica
Redis     | dies           | everyone logged out         | error rate           | Redis replica/Sentinel or DB-backed sessions
SMS API   | down           | no confirmations            | job failure rate     | queue + retry w/ backoff; email fallback
Cron host | server 1 dies  | no reminders, silently      | heartbeat (dead-man) | schedule:run on all + onOneServer() lock

Top 3: (1) MySQL failover + tested backups (data + total outage)
       (2) Nginx/LB redundancy (total outage, cheap to fix)
       (3) cron onOneServer + heartbeat (silent failure, nobody notices)`,
      },
      explanation: t('الـ app tier كان redundant؛ الخطر الحقيقي في الـ LB والـ DB والـ cron اللي بيفشل بصمت. Laravel عنده `onOneServer()` اللي بيستخدم cache lock عشان الـ scheduler يشتغل على كل الـ servers من غير تكرار.', 'The app tier was redundant; the real risk was the LB, the DB and the silently failing cron. Laravel’s `onOneServer()` uses a cache lock so the scheduler can run on every server without duplicates.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تلاقي الـ SPOFs في نظام انت لسه مستلمه؟', 'How do you find the SPOFs in a system you just inherited?'),
      a: t("أبدأ بالـ critical user journeys وأرسم الـ request path لكل واحدة، وأعدي على كل component وأسأل: لو مات، لو بطأ، لو رجع غلط. وبعدين أدور على المخفي: DNS، certificates، config اللي بيتنشر مرة واحدة، cron على server واحد، third-party APIs، والناس (مين الوحيد اللي يعرف يعمل restore). أطلع جدول مرتب بالأثر والاحتمال وأبدأ بالأرخص والأخطر. وأتأكد بـ game day إن الـ failover الموجود بيشتغل فعلاً.", "I start from the critical user journeys, draw each request path, and walk every component asking: what if it dies, slows down, or returns wrong data. Then I look for hidden ones: DNS, certificates, config pushed all at once, cron on a single host, third-party APIs and people (who alone can restore the DB). I produce a table ranked by impact and likelihood and start with the cheapest high-impact fixes, then verify existing failover with a game day."),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('امتى تختار graceful degradation بدل redundancy؟', 'When do you choose graceful degradation over redundancy?'),
      a: t("لما الـ dependency مش في الـ critical path وتكلفة الـ redundancy (مثلاً provider تاني أو cluster تاني) أكبر من قيمة الـ feature وقت العطل. recommendations، reviews، analytics، avatars — كلها ينفع ترجع fallback أو تختفي. لكن الـ payment أو الـ auth أو الـ primary DB لازم redundancy لأن مفيش منتج من غيرهم.", "When the dependency is off the critical path and the cost of redundancy (a second provider or cluster) exceeds the feature’s value during an outage. Recommendations, reviews, analytics and avatars can all fall back or disappear. Payments, auth or the primary DB need redundancy because there is no product without them."),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي تمنع إن dependency بطيئة تستهلك كل الـ threads؟', 'How do you stop a slow dependency from consuming all threads?')],
    },
    {
      q: t('يعني إيه split-brain وإزاي بنمنعه؟', 'What is split-brain and how is it prevented?'),
      a: t("لما الشبكة تتقسم والـ primary والـ standby الاتنين يفتكروا إنهم الـ primary ويقبلوا writes — فالداتا تتفرع. بنمنعه بـ quorum (لازم أغلبية توافق على مين الـ leader، عشان كده بنستخدم 3 nodes مش 2)، وبـ fencing (الـ primary القديم يتمنع من الكتابة بـ token أو STONITH).", "When a network partition makes both primary and standby believe they are primary and accept writes, so the data diverges. It is prevented with quorum (a majority must agree on the leader, hence three nodes not two) and fencing (the old primary is blocked from writing via a fencing token or STONITH)."),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['sd-basics-availability', 'sd-basics-tradeoffs', 'distributed-resilience', 'distributed-replication', 'infra'],
  realWorld: [
    t('Netflix عملت Chaos Monkey اللي بيقفل instances عشوائي في production عشان يجبر الفرق تبني من غير SPOFs.', 'Netflix built Chaos Monkey, which randomly kills production instances to force teams to design without SPOFs.'),
    t('AWS بتستخدم cell-based architecture في خدمات زي Route 53 عشان أي عطل يأثر على جزء صغير من العملاء.', 'AWS uses cell-based architecture in services such as Route 53 so any fault affects only a small slice of customers.'),
    t('Let’s Encrypt خلّت الـ certificates تنتهي كل 90 يوم بالذات عشان تجبر الناس على auto-renew بدل التجديد اليدوي المنسي.', 'Let’s Encrypt deliberately issues 90-day certificates to push everyone to auto-renew instead of forgettable manual renewal.'),
  ],
};

export default lesson;
