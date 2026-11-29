import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'sd-basics-availability',
  title: t('الـ Availability والـ Reliability والـ Fault Tolerance والـ SPOF', 'Availability, Reliability, Fault Tolerance and SPOFs'),
  summary: t(
    'يعني إيه 99.99%؟ إزاي تحسب availability لنظام مكوّن من أجزاء، وإزاي تشيل الـ single points of failure بالـ redundancy.',
    'What 99.99% really means, how to compute availability of a system built from parts, and how to remove single points of failure through redundancy.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['sd-basics-intro'],
  objectives: [
    t('تحول نسبة الـ availability لوقت downtime مسموح', 'Convert an availability percentage into allowed downtime'),
    t('تحسب availability لمكونات series و parallel', 'Compute availability for components in series and in parallel'),
    t('تفرق بين availability و reliability و durability و fault tolerance', 'Distinguish availability, reliability, durability and fault tolerance'),
    t('تلاقي الـ SPOFs في رسمة وتقترح redundancy مناسبة', 'Find SPOFs in a diagram and propose appropriate redundancy'),
  ],
  sections: [
    sec('nines', t('الـ Nines', 'The nines'), [
      p(
        "الـ **Availability** = نسبة الوقت اللي النظام فيه بيرد صح. بنقولها بعدد التسعات. كل تسعة زيادة بتقلل الـ downtime المسموح 10 مرات — وبتزود التكلفة أضعاف.",
        "**Availability** is the fraction of time the system responds correctly. We express it in nines. Each extra nine cuts allowed downtime tenfold — and multiplies cost.",
      ),
      table(
        [t('النسبة', 'Availability'), t('في السنة', 'Per year'), t('في الشهر', 'Per month'), t('في اليوم', 'Per day'), t('مثال', 'Typical for')],
        ['99% (two nines)', '3.65 d', '7.2 h', '14.4 min', t('أداة داخلية', 'Internal tool')],
        ['99.9% (three nines)', '8.76 h', '43.8 min', '1.44 min', t('أغلب الـ SaaS', 'Most SaaS')],
        ['99.95%', '4.38 h', '21.9 min', '43 s', t('Managed DB في region واحد', 'Single-region managed DB')],
        ['99.99% (four nines)', '52.6 min', '4.38 min', '8.6 s', t('Payments، login', 'Payments, login')],
        ['99.999% (five nines)', '5.26 min', '26 s', '0.86 s', t('الاتصالات، أنظمة حرجة', 'Telecom, critical systems')],
      ),
      code('javascript', `
        const downtime = (availability, periodHours) => (1 - availability) * periodHours * 60; // minutes
        console.log(downtime(0.999, 24 * 30).toFixed(1), 'min/month');
        console.log(downtime(0.9999, 24 * 365).toFixed(1), 'min/year');
      `, { output: `43.2 min/month
52.6 min/year` }),
      tip(
        "الـ 99.99% معناها إن deploy واحد بيقع دقيقتين كل أسبوع بيكسر الـ SLO لوحده. عشان كده الـ nines العالية محتاجة zero-downtime deploys و automatic failover — مش بس servers أكتر.",
        "99.99% means a single two-minute deploy outage per week breaks the SLO on its own. High nines therefore require zero-downtime deploys and automatic failover — not just more servers.",
      ),
    ]),
    sec('math', t('حساب availability لنظام كامل', 'Computing availability for a whole system'), [
      p(
        "**على التوالي (series)**: الـ request لازم يعدي على كل المكونات، فالـ availability = حاصل ضرب الكل — دايماً **أقل** من أضعف مكون. **على التوازي (parallel)**: النظام يفشل بس لو كل النسخ فشلت مع بعض، فـ availability = 1 − (1 − A)^n.",
        "**In series**, a request must pass every component, so availability is the product of all — always **lower** than the weakest part. **In parallel**, the system fails only if every replica fails at once, so availability = 1 − (1 − A)^n.",
      ),
      diagram(`
        flowchart LR
          subgraph Series["Series: 0.999 x 0.999 x 0.999 = 99.7%"]
            A1["LB 99.9%"] --> A2["API 99.9%"] --> A3["DB 99.9%"]
          end
          subgraph Parallel["Parallel: 1 - 0.01^2 = 99.99%"]
            B0["LB"] --> B1["API #1 99%"]
            B0 --> B2["API #2 99%"]
          end
      `),
      code('javascript', `
        const series = (...a) => a.reduce((x, y) => x * y, 1);
        const parallel = (a, n) => 1 - Math.pow(1 - a, n);

        const lb = parallel(0.999, 2);      // two LBs with failover
        const api = parallel(0.99, 3);      // three app servers
        const db = parallel(0.999, 2);      // primary + standby
        console.log((series(lb, api, db) * 100).toFixed(4) + '%');
        console.log((series(0.999, 0.99, 0.999) * 100).toFixed(4) + '%');
      `, {
        notes: [
          [7, 'مع redundancy في كل طبقة.', 'With redundancy at every tier.'],
          [8, 'نفس المكونات من غير redundancy.', 'The same components without redundancy.'],
        ],
        output: `99.9997%
98.8020%`,
      }),
      warn(
        "المعادلة دي بتفترض إن الأعطال **مستقلة**. في الحقيقة، 3 servers في نفس الـ rack أو نفس الـ availability zone أو بيستخدموا نفس الـ config الغلط بيقعوا مع بعض (correlated failure). وزّع على AZs مختلفة وعمل deploy تدريجي.",
        "These formulas assume **independent** failures. In reality three servers in the same rack, AZ, or sharing the same bad config fail together (correlated failure). Spread across AZs and roll out changes gradually.",
      ),
    ]),
    sec('terms', t('Availability مقابل Reliability مقابل Durability', 'Availability vs reliability vs durability'), [
      table(
        [t('المصطلح', 'Term'), t('السؤال', 'Question'), t('بيتقاس بـ', 'Measured by')],
        ['Availability', t('النظام بيرد دلوقتي؟', 'Is it responding now?'), t('نسبة الـ uptime', 'Uptime percentage')],
        ['Reliability', t('النظام بيرد **صح** على مدار الوقت؟', 'Does it respond **correctly** over time?'), 'MTBF, error rate'],
        ['Durability', t('الداتا اللي اتكتبت هتفضل موجودة؟', 'Will written data survive?'), t('احتمال فقد object في السنة (S3: 11 nines)', 'Probability of losing an object per year (S3: 11 nines)')],
        ['Fault tolerance', t('النظام بيكمل لما جزء يقع؟', 'Does it keep working when a part fails?'), t('عدد الأعطال اللي يستحملها', 'Number of failures tolerated')],
        ['Resilience', t('بيرجع بسرعة بعد العطل؟', 'Does it recover quickly?'), 'MTTR, RTO'],
      ),
      p(
        "نظام ممكن يبقى available بس مش reliable: بيرد 200 OK على كل حاجة بس بيرجع رصيد غلط. وممكن يبقى durable بس مش available: الـ backup سليم بس الـ restore بياخد 6 ساعات. المعادلة المهمة: **Availability ≈ MTBF / (MTBF + MTTR)** — يعني تقليل وقت الإصلاح (MTTR) بنفس أهمية تقليل الأعطال.",
        "A system can be available but not reliable: it answers 200 OK to everything while returning wrong balances. It can be durable but unavailable: the backup is intact but restore takes six hours. Key formula: **Availability ≈ MTBF / (MTBF + MTTR)** — reducing repair time (MTTR) matters as much as reducing failures.",
      ),
      ul(
        ["**RPO** (Recovery Point Objective): أقصى داتا مسموح تضيع بالوقت. RPO = 5 دقايق → backup أو replication كل 5 دقايق على الأقل.", "**RPO** (Recovery Point Objective): maximum data loss measured in time. RPO = 5 min → backups or replication at least every 5 minutes."],
        ["**RTO** (Recovery Time Objective): أقصى وقت لحد ما النظام يرجع.", "**RTO** (Recovery Time Objective): maximum time until the system is back."],
      ),
    ]),
    sec('spof', t('الـ Single Points of Failure والـ Redundancy', 'Single points of failure and redundancy'), [
      p(
        "الـ **SPOF** أي مكون لو وقع لوحده، النظام كله يقع. زي بنك فيه كاشير واحد: لو راح يصلي، الطابور كله واقف. الحل: **redundancy** (أكتر من نسخة) + **failover** (حد يحول الحمل أوتوماتيك).",
        "A **SPOF** is any component whose failure alone takes the whole system down. Like a bank with one cashier: when they step out, the entire queue stops. The fix: **redundancy** (multiple copies) plus **failover** (automatically shifting load).",
      ),
      diagram(`
        flowchart TB
          DNS["DNS with health checks"] --> LB1["LB - AZ a"]
          DNS --> LB2["LB - AZ b"]
          LB1 --> APP1["App - AZ a"]
          LB1 --> APP2["App - AZ b"]
          LB2 --> APP1
          LB2 --> APP2
          APP1 --> PG1[("Postgres primary - AZ a")]
          APP2 --> PG1
          PG1 -->|"sync replication"| PG2[("Standby - AZ b")]
          APP1 --> RD[("Redis with replica + Sentinel")]
      `, t('كل طبقة فيها نسختين على الأقل في availability zones مختلفة.', 'Every tier has at least two copies in different availability zones.')),
      table(
        [t('SPOF شائع', 'Common SPOF'), t('الحل', 'Mitigation')],
        [t('Server واحد للـ app', 'A single app server'), t('2+ instances ورا load balancer + health checks', '2+ instances behind a load balancer with health checks')],
        [t('Database primary واحد', 'One database primary'), t('Standby replica + automatic failover (RDS Multi-AZ، Patroni)', 'Standby replica with automatic failover (RDS Multi-AZ, Patroni)')],
        [t('الـ cron job على server واحد', 'A cron job on one server'), t('Scheduler موزع مع lock (Laravel `onOneServer()`)', 'A distributed scheduler with a lock (Laravel `onOneServer()`)')],
        [t('API خارجي واحد (payment)', 'One external API (payments)'), t('Timeout + circuit breaker + provider احتياطي', 'Timeout, circuit breaker and a fallback provider')],
        [t('شخص واحد عارف الـ deploy', 'One person who knows how to deploy'), t('Runbooks + CI/CD + on-call rotation', 'Runbooks, CI/CD and an on-call rotation')],
      ),
      h('Active-Active مقابل Active-Passive', 'Active-active vs active-passive'),
      ul(
        ["**Active-Passive**: نسخة شغالة والتانية standby مستنية. أبسط للـ databases بس فيه وقت failover (ثواني لدقايق) وموارد مش مستخدمة.", "**Active-Passive**: one copy serves, the other waits on standby. Simpler for databases, but failover takes seconds to minutes and capacity sits idle."],
        ["**Active-Active**: الكل بيخدم traffic. أحسن استغلال و failover أسرع، بس لازم الـ app يبقى stateless والـ data conflicts تتحل.", "**Active-Active**: all copies serve traffic. Better utilisation and faster failover, but the app must be stateless and data conflicts resolved."],
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "إنك تعمل replica بس عمرك ما جربت الـ failover. Failover مش متجرب = مش موجود. اعمل game days و chaos testing.",
        "Having a replica but never testing failover. Untested failover does not exist. Run game days and chaos tests.",
      ),
      mistake(
        "الـ health check بيرجع 200 دايماً حتى لو الـ DB connection مقطوعة، فالـ load balancer يفضل يبعت traffic لـ instance ميت.",
        "A health check returning 200 even when the DB connection is gone, so the load balancer keeps sending traffic to a dead instance.",
      ),
      best(
        "صمم لـ graceful degradation: لو الـ recommendations service وقع، اعرض الصفحة من غيرها بدل ما الصفحة كلها تقع. مش كل feature محتاجة نفس الـ availability.",
        "Design for graceful degradation: if the recommendations service is down, render the page without it instead of failing the whole page. Not every feature needs the same availability.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('3 مكونات على التوالي كل واحد 99.9%. الـ availability الكلية تقريباً؟', 'Three components in series, each 99.9%. Overall availability is about?'),
      options: ['99.9%', '99.7%', '99.99%', '97%'],
      answer: 1,
      explanation: t('0.999³ ≈ 0.997 — أقل من أي مكون لوحده.', '0.999³ ≈ 0.997 — lower than any single component.'),
      difficulty: 'intermediate',
    },
    {
      q: t('اتنين servers كل واحد 99% على التوازي (مستقلين). الـ availability؟', 'Two independent 99% servers in parallel. Availability?'),
      options: ['98%', '99%', '99.99%', '99.5%'],
      answer: 2,
      explanation: t('1 − 0.01² = 0.9999.', '1 − 0.01² = 0.9999.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ RPO بيقيس إيه؟', 'What does RPO measure?'),
      options: [t('وقت رجوع النظام', 'Time to restore service'), t('أقصى داتا مسموح تضيع مقاسة بالوقت', 'Maximum tolerable data loss measured in time'), t('عدد الـ requests في الثانية', 'Requests per second'), t('نسبة الـ uptime', 'Uptime percentage')],
      answer: 1,
      explanation: t('الـ RTO هو وقت الرجوع؛ الـ RPO هو الداتا اللي ضاعت.', 'RTO is time to recover; RPO is data lost.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('لاقي الـ SPOFs', 'Find the SPOFs'),
      difficulty: 'intermediate',
      requirements: [
        t('النظام: Nginx واحد → 3 Laravel servers → MySQL واحد، Redis واحد للـ sessions والـ queue، وcron على server رقم 1', 'System: one Nginx → three Laravel servers → one MySQL, one Redis for sessions and queues, cron on server 1'),
        t('حدد كل SPOF واقترح حل، واحسب الـ availability قبل وبعد لو كل مكون 99.9%', 'List every SPOF with a fix, and compute availability before/after assuming 99.9% per component'),
      ],
      solution: {
        lang: 'text',
        code: `SPOFs and fixes
1. Nginx (single)        -> 2 LBs (managed ALB or keepalived VIP) across AZs
2. MySQL (single)        -> primary + standby with automatic failover (RDS Multi-AZ / Orchestrator)
3. Redis (single)        -> Redis replica + Sentinel, or managed ElastiCache Multi-AZ
4. Cron on server 1      -> run scheduler on all, use ->onOneServer() with a Redis lock
(The 3 Laravel servers are already redundant.)

Before:  LB 0.999 x app(1-(0.001)^3 ~ 1) x MySQL 0.999 x Redis 0.999
       = 0.999^3 ~ 99.70%  (~2.2 h downtime/month)
After:   each tier 1-(0.001)^2 = 0.999999
       = 0.999999^4 ~ 99.9996% (theoretical; correlated failures make it lower)`,
      },
      explanation: t('الـ app tier كان redundant أصلاً؛ الـ SPOFs الحقيقية كانت في الـ data tier والـ LB والـ cron.', 'The app tier was already redundant; the real SPOFs were the data tier, the LB and the cron host.'),
    },
  ],
  interview: [
    {
      q: t('إزاي توصل لـ 99.99% availability لـ API؟', 'How would you reach 99.99% availability for an API?'),
      a: t("أشيل كل SPOF: instances stateless على 3 AZs ورا load balancer بـ health checks حقيقية، database بـ standby و automatic failover، cache بـ replicas. أعمل zero-downtime deploys (rolling أو blue/green) مع rollback أوتوماتيك. أحط timeouts و circuit breakers على الـ dependencies الخارجية و graceful degradation. وأراقب الـ SLO بـ alerts على الـ error budget burn rate. وأقلل الـ MTTR بـ runbooks و on-call.", "Remove every SPOF: stateless instances across three AZs behind a load balancer with real health checks, a database with a standby and automatic failover, replicated caches. Zero-downtime deploys (rolling or blue/green) with automatic rollback. Timeouts and circuit breakers on external dependencies, graceful degradation. Monitor the SLO with error-budget burn-rate alerts, and reduce MTTR with runbooks and on-call."),
      level: 'mid',
      kind: 'system-design',
      followUps: [t('ليه الـ multi-region ممكن يكون ضروري لـ five nines؟', 'Why might multi-region be necessary for five nines?')],
    },
    {
      q: t('الفرق بين availability و durability؟', 'Availability versus durability?'),
      a: t("الـ availability إن النظام يرد دلوقتي؛ الـ durability إن الداتا اللي اتأكدت مش هتضيع أبداً. S3 مثلاً durability 99.999999999% بس availability SLA بتاعه 99.9%. ممكن ماتقدرش توصل للملف ساعة بس مش هيضيع.", "Availability is the system responding now; durability is committed data never being lost. S3, for instance, offers 99.999999999% durability but a 99.9% availability SLA — a file may be unreachable for an hour but will not be lost."),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['sd-basics-intro', 'sd-basics-performance', 'scalability-load-balancing', 'distributed-replication', 'infra'],
  realWorld: [
    t('AWS بيقسم كل region لـ availability zones بمباني وكهربا منفصلة عشان تعمل redundancy من غير correlated failures.', 'AWS splits each region into availability zones with separate buildings and power so you can add redundancy without correlated failures.'),
    t('Netflix عملت Chaos Monkey اللي بيقفل servers عشوائياً في production عشان يتأكدوا إن الـ failover شغال.', 'Netflix built Chaos Monkey to kill production servers randomly and prove failover works.'),
  ],
};

export default lesson;
