import { t, p, h, ul, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'sd-basics-intro',
  title: t('يعني إيه System Design؟ HLD و LLD والـ Requirements', 'What Is System Design? HLD, LLD and Requirements'),
  summary: t(
    'الـ System Design بيحل مشكلة إيه، الفرق بين High-Level و Low-Level Design، وإزاي تكتب functional و non-functional requirements قابلة للقياس.',
    'What system design solves, the difference between high-level and low-level design, and how to write measurable functional and non-functional requirements.',
  ),
  difficulty: 'beginner',
  minutes: 16,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['backend-arch', 'db-design'],
  objectives: [
    t('تعرّف الـ System Design وتشرح ليه بنعمله قبل الكود', 'Define system design and explain why it precedes code'),
    t('تفرق بين HLD و LLD ومخرجات كل واحد', 'Distinguish HLD from LLD and the deliverables of each'),
    t('تكتب functional requirements واضحة', 'Write clear functional requirements'),
    t('تحول كلام مبهم زي \"سريع\" لـ non-functional requirements بأرقام (SLOs)', 'Turn vague words like \"fast\" into numeric non-functional requirements (SLOs)'),
  ],
  sections: [
    sec('what', t('يعني إيه System Design؟', 'What is system design?'), [
      p(
        "بص، لما تكتب API في Express أو Laravel لـ 50 user، أي تصميم هيشتغل. الـ **System Design** هو إنك تقرر **المكونات** (servers، databases، caches، queues، CDNs) و**إزاي بيتكلموا** و**إزاي بيتصرفوا لما حاجة تقع أو الحمل يزيد 100 مرة**. زي الفرق بين إنك تطبخ لأسرتك وإنك تصمم مطبخ مطعم بيطلع 5000 وجبة في اليوم: نفس الأكل، بس محطات وطوابير وتوزيع شغل وخطة لما الطباخ يغيب.",
        "When you write an Express or Laravel API for 50 users, any design works. **System design** is deciding the **components** (servers, databases, caches, queues, CDNs), **how they communicate**, and **how they behave when something fails or load grows 100×**. It is the difference between cooking for your family and designing a restaurant kitchen that serves 5,000 meals a day: the same food, but with stations, queues, division of labour and a plan for when a cook is absent.",
      ),
      ul(
        ["**بيقلل التكلفة**: تغيير التصميم على الورق ببلاش، تغييره بعد سنة production بيكلف شهور.", "**It lowers cost**: changing a design on paper is free; changing it after a year in production costs months."],
        ["**بيكشف المخاطر بدري**: الـ SPOF والـ bottlenecks بتبان في الرسمة قبل ما تبان في الـ incident.", "**It surfaces risk early**: SPOFs and bottlenecks show up on the diagram before they show up in an incident."],
        ["**لغة مشتركة**: الفريق والـ product والـ ops بيتفقوا على نفس الصورة.", "**A shared language**: engineering, product and ops agree on one picture."],
      ),
    ]),
    sec('hld-lld', t('HLD مقابل LLD', 'HLD versus LLD'), [
      p(
        "الـ **High-Level Design** بيبص على النظام من فوق: الـ services، الـ data stores، الـ data flow، الـ APIs الخارجية، وإزاي النظام بيعمل scale. الـ **Low-Level Design** بيدخل جوه component واحد: الـ classes، الـ database schema، الـ API contracts بالتفصيل، الـ algorithms، والـ error handling.",
        "**High-Level Design** views the system from above: services, data stores, data flow, external APIs and how the system scales. **Low-Level Design** zooms into one component: classes, database schema, detailed API contracts, algorithms and error handling.",
      ),
      table(
        [t('الجانب', 'Aspect'), 'HLD', 'LLD'],
        [t('السؤال', 'Question'), t('النظام متكون من إيه وبيشتغل إزاي؟', 'What is the system made of and how does it work?'), t('الـ component ده بيتكتب إزاي؟', 'How is this component written?')],
        [t('المخرجات', 'Deliverables'), t('Architecture diagram، data flow، تقديرات capacity، اختيار التقنيات', 'Architecture diagram, data flow, capacity estimates, technology choices'), t('Class diagrams، ERD، OpenAPI spec، sequence diagrams', 'Class diagrams, ERDs, OpenAPI spec, sequence diagrams')],
        [t('الجمهور', 'Audience'), t('Architects، tech leads، ops، product', 'Architects, tech leads, ops, product'), t('الـ developers اللي هينفذوا', 'Implementing developers')],
        [t('مثال', 'Example'), t('\"الـ upload بيروح S3 والـ transcoding في workers ورا queue\"', '\"Uploads go to S3, transcoding runs in workers behind a queue\"'), t('\"`TranscodeJob` بيعمل retry 3 مرات و schema الـ `videos` فيها `status` enum\"', '\"`TranscodeJob` retries 3 times; the `videos` schema has a `status` enum\"')],
      ),
      diagram(`
        flowchart LR
          U["Users"] --> CDN["CDN"]
          U --> LB["Load Balancer"]
          LB --> API1["API server"]
          LB --> API2["API server"]
          API1 --> C[("Redis cache")]
          API1 --> DB[("PostgreSQL primary")]
          DB --> R[("Read replica")]
          API1 --> Q[["Queue"]]
          Q --> W["Workers"]
          W --> S3[("Object storage")]
      `, t('مثال HLD نموذجي: كل صندوق ممكن يبقى له LLD خاص بيه.', 'A typical HLD: each box can have its own LLD.')),
    ]),
    sec('functional', t('الـ Functional Requirements', 'Functional requirements'), [
      p(
        "الـ functional requirements = **النظام بيعمل إيه**. اكتبها كـ user stories أو أفعال واضحة، وحدد الـ scope: إيه اللي جوه وإيه اللي برا الـ design ده. في أي إنترفيو أو مشروع حقيقي، أول 5 دقايق بتتصرف في ده.",
        "Functional requirements = **what the system does**. Write them as user stories or clear verbs, and define scope: what is in and out of this design. In any interview or real project, the first five minutes go here.",
      ),
      code('text', `
        URL shortener — functional requirements
        IN SCOPE
          FR1  A user submits a long URL and receives a short code (7 chars).
          FR2  Visiting /{code} redirects (HTTP 301/302) to the long URL.
          FR3  Optional custom alias; must be unique.
          FR4  Links can expire at a given date.
          FR5  Owner sees click count per link.
        OUT OF SCOPE (v1)
          - Editing the destination of an existing link
          - Per-country analytics, QR codes, teams
      `),
      tip(
        "دايماً اكتب **out of scope** صراحة. ده بيحميك من إن المحاور أو الـ product manager يضيف features في نص الكلام ويخلي التصميم يتمط.",
        "Always write **out of scope** explicitly. It protects you from an interviewer or product manager adding features mid-way and stretching the design.",
      ),
    ]),
    sec('non-functional', t('الـ Non-Functional Requirements', 'Non-functional requirements'), [
      p(
        "الـ NFRs = **النظام بيعمل الحاجات دي إزاي كويس**: سرعة، توفر، أمان، تكلفة. دي اللي بتحدد الـ architecture فعلاً — نفس الـ features ممكن تتبني بـ server واحد أو بـ 200 server حسب الـ NFRs. القاعدة: **كل NFR لازم يبقى رقم قابل للقياس**.",
        "NFRs = **how well the system does those things**: speed, availability, security, cost. They are what actually shape the architecture — the same features may need one server or 200 depending on the NFRs. Rule: **every NFR must be a measurable number**.",
      ),
      table(
        [t('كلام مبهم', 'Vague'), t('NFR قابل للقياس', 'Measurable NFR')],
        [t('\"لازم يبقى سريع\"', '\"Must be fast\"'), t('p99 لـ redirect أقل من 50ms، p99 لـ create أقل من 300ms', 'Redirect p99 < 50 ms; create p99 < 300 ms')],
        [t('\"دايماً شغال\"', '\"Always up\"'), t('Availability 99.99% للـ redirect شهرياً (≈ 4.3 دقيقة downtime)', 'Redirect availability 99.99% per month (≈ 4.3 min downtime)')],
        [t('\"يستحمل ناس كتير\"', '\"Handles lots of users\"'), t('100M redirect/day، peak 5x المتوسط', '100M redirects/day, peak 5× average')],
        [t('\"الداتا ماتضيعش\"', '\"Never lose data\"'), t('RPO = 0 للروابط، RTO أقل من 15 دقيقة', 'RPO = 0 for links, RTO < 15 minutes')],
        [t('\"آمن\"', '\"Secure\"'), t('Rate limit 10 create/min لكل IP، مسح الروابط الضارة خلال ساعة', 'Rate limit 10 creates/min per IP, malicious links removed within 1 hour')],
      ),
      h('SLI و SLO و SLA', 'SLI, SLO and SLA'),
      ul(
        ["**SLI** (Indicator): القياس نفسه، زي نسبة الـ requests اللي رجعت 2xx في أقل من 300ms.", "**SLI** (Indicator): the measurement itself, e.g. the share of requests returning 2xx in under 300 ms."],
        ["**SLO** (Objective): الهدف الداخلي، زي 99.9% من الـ requests تحقق الـ SLI على 30 يوم.", "**SLO** (Objective): the internal target, e.g. 99.9% of requests meet the SLI over 30 days."],
        ["**SLA** (Agreement): عقد مع العميل فيه تعويض لو اتكسر، ودايماً أقل صرامة من الـ SLO.", "**SLA** (Agreement): a contract with the customer including penalties, always looser than the SLO."],
      ),
      code('yaml', `
        # مثال SLO مكتوب كـ config (OpenSLO-style)
        service: url-shortener
        slos:
          - name: redirect-latency
            sli: http_request_duration_seconds{route="/:code"}
            objective: "99% of requests < 50ms"
            window: 30d
          - name: redirect-availability
            sli: ratio of non-5xx responses
            objective: 99.99%
            window: 30d
            error_budget_minutes: 4.32
      `, {
        notes: [
          [8, 'الـ window بيحدد الفترة اللي بنحسب عليها.', 'The window defines the evaluation period.'],
          [13, 'الـ error budget = الوقت المسموح فيه نفشل. لو خلص، بنوقف الـ features ونركز على الاستقرار.', 'The error budget is how much failure is allowed; once spent, feature work pauses for reliability.'],
        ],
      }),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "إنك تبدأ ترسم boxes و Kafka و Redis قبل ما تعرف الـ requirements. التصميم من غير requirements = تخمين.",
        "Drawing boxes, Kafka and Redis before knowing the requirements. Design without requirements is guessing.",
      ),
      mistake(
        "تعامل كل الـ features بنفس الـ NFRs. الـ redirect محتاج 99.99% و 50ms، لكن صفحة الـ analytics تستحمل 99.5% وثانيتين. التفريق ده بيوفر فلوس كتير.",
        "Applying the same NFRs to every feature. Redirects need 99.99% and 50 ms, but the analytics page tolerates 99.5% and two seconds. The distinction saves a lot of money.",
      ),
      best(
        "اسأل: مين المستخدمين؟ كام واحد؟ read-heavy ولا write-heavy؟ إيه أهم feature؟ إيه اللي يحصل لو النظام وقع ساعة؟ الإجابات دي بتحدد كل حاجة بعدها — وهنكمل بيها في [[sd-basics-capacity-estimation]].",
        "Ask: who are the users? how many? read- or write-heavy? what is the most important feature? what happens if the system is down for an hour? These answers drive everything after — continued in [[sd-basics-capacity-estimation]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي واحد non-functional requirement؟', 'Which is a non-functional requirement?'),
      options: [t('المستخدم يقدر يعمل upload لصورة', 'Users can upload a photo'), t('p95 للـ upload أقل من ثانيتين', 'Upload p95 under two seconds'), t('المستخدم يقدر يعمل follow', 'Users can follow others'), t('الأدمن يقدر يمسح post', 'Admins can delete a post')],
      answer: 1,
      explanation: t('الـ NFR بيوصف جودة الأداء، مش وظيفة.', 'An NFR describes quality of behaviour, not a function.'),
      difficulty: 'beginner',
    },
    {
      q: t('الـ ERD والـ class diagram تبع إيه؟', 'ERDs and class diagrams belong to…'),
      options: ['HLD', 'LLD', 'SLA', t('الـ capacity estimation', 'Capacity estimation')],
      answer: 1,
      explanation: t('دي تفاصيل تنفيذ component واحد.', 'These are implementation details of one component.'),
      difficulty: 'beginner',
    },
    {
      q: t('العلاقة الصح بين SLO و SLA؟', 'The correct relationship between SLO and SLA?'),
      options: [t('الـ SLA أصرم من الـ SLO', 'SLA is stricter than SLO'), t('الـ SLO هدف داخلي أصرم من الـ SLA التعاقدي', 'The SLO is an internal target stricter than the contractual SLA'), t('نفس الحاجة', 'They are identical'), t('الـ SLA هو القياس', 'The SLA is the measurement')],
      answer: 1,
      explanation: t('لازم تكتشف المشكلة وتصلحها قبل ما تكسر العقد.', 'You must detect and fix problems before breaching the contract.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اكتب requirements لتطبيق طلب أكل', 'Write requirements for a food-delivery app'),
      difficulty: 'beginner',
      requirements: [
        t('5 functional requirements و 2 out-of-scope', 'Five functional requirements and two out-of-scope items'),
        t('5 NFRs بأرقام (latency، availability، scale، durability، security)', 'Five numeric NFRs (latency, availability, scale, durability, security)'),
      ],
      solution: {
        lang: 'text',
        code: `FUNCTIONAL
FR1 Customer browses restaurants near a location (radius 5 km).
FR2 Customer places an order and pays by card or cash on delivery.
FR3 Restaurant accepts/rejects the order within 3 minutes.
FR4 Customer tracks courier location live while order is out for delivery.
FR5 Customer rates the order after delivery.
OUT OF SCOPE: restaurant payouts, courier shift scheduling.

NON-FUNCTIONAL
NFR1 Restaurant list p95 < 400 ms; courier location updates visible within 5 s.
NFR2 Order placement availability 99.95% monthly.
NFR3 2M orders/day, dinner peak 4x average (~93 orders/s).
NFR4 No accepted order is ever lost (RPO = 0 for orders).
NFR5 Card data never touches our servers (tokenised by payment provider, PCI SAQ-A).`,
      },
      explanation: t('كل NFR رقم قابل للقياس، والـ peak محسوب عشان نصمم عليه مش على المتوسط.', 'Each NFR is measurable, and the peak is computed so we design for it rather than the average.'),
    },
  ],
  interview: [
    {
      q: t('المحاور قالك \"صمم Twitter\". أول حاجة تعملها إيه؟', 'The interviewer says \"design Twitter\". What do you do first?'),
      a: t("مابرسمش حاجة. بسأل أسئلة أحدد بيها الـ scope: post و follow و home timeline بس؟ ولا search و DMs كمان؟ كام DAU؟ نسبة القراءة للكتابة؟ محتاجين الـ timeline real-time ولا تأخير ثواني مقبول؟ بعدين أكتب FRs و NFRs بأرقام وأتفق عليهم قبل التصميم.", "I draw nothing yet. I ask scoping questions: only posting, following and the home timeline, or search and DMs too? How many DAU? Read/write ratio? Must timelines be real-time or is a few seconds of delay fine? Then I write FRs and numeric NFRs and agree on them before designing."),
      level: 'junior',
      kind: 'system-design',
    },
    {
      q: t('إيه هو الـ error budget وبيتستخدم إزاي؟', 'What is an error budget and how is it used?'),
      a: t("لو الـ SLO 99.9% يبقى مسموح بـ 0.1% فشل — حوالي 43 دقيقة في الشهر. ده الـ budget. طالما فيه budget، الفريق يقدر يعمل releases بسرعة ويجرب. لو اتصرف، بنجمد الـ features ونركز على الاستقرار. ده بيحول النقاش بين الـ dev والـ ops لأرقام بدل آراء.", "A 99.9% SLO allows 0.1% failure — about 43 minutes per month. That is the budget. While budget remains, the team ships fast and experiments; once spent, feature work freezes in favour of reliability. It turns dev-vs-ops debates into numbers instead of opinions."),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['sd-basics-availability', 'sd-basics-capacity-estimation', 'sd-basics-framework', 'backend-arch', 'sd-interview'],
  realWorld: [
    t('Google SRE book هو اللي نشر فكرة الـ SLO والـ error budget وبقت standard في الصناعة.', 'The Google SRE book popularised SLOs and error budgets, now an industry standard.'),
    t('أي RFC أو design doc في شركة كبيرة بيبدأ بـ Goals و Non-goals و Requirements قبل الـ architecture.', 'Design docs at large companies start with Goals, Non-goals and Requirements before architecture.'),
  ],
};

export default lesson;
