import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'se-principles-sdlc-agile',
  title: t('الـ SDLC والـ Agile والـ Scrum', 'SDLC, Agile and Scrum'),
  summary: t(
    'دورة حياة السوفتوير من الفكرة للـ production، والفرق بين Waterfall و Agile، وإزاي Scrum و Kanban بيشتغلوا فعلاً في فريق حقيقي.',
    'The software lifecycle from idea to production, Waterfall versus Agile, and how Scrum and Kanban actually work in a real team.',
  ),
  difficulty: 'beginner',
  minutes: 20,
  group: t('العملية والفريق', 'Process and Team'),
  prerequisites: ['se-principles-clean-code'],
  objectives: [
    t('تعرف مراحل الـ SDLC ومخرجات كل مرحلة', 'Know the SDLC phases and the output of each'),
    t('تقارن Waterfall و Agile وتعرف إمتى كل واحد مناسب', 'Compare Waterfall and Agile and know when each fits'),
    t('تفهم أدوار وأحداث ومخرجات Scrum', 'Understand Scrum roles, events and artifacts'),
    t('تكتب user story بـ acceptance criteria واضحة', 'Write a user story with clear acceptance criteria'),
    t('تفرّق بين Scrum و Kanban وتعرف الـ DORA metrics', 'Distinguish Scrum from Kanban and know the DORA metrics'),
  ],
  sections: [
    sec('sdlc', t('الـ SDLC: مراحل أي سوفتوير', 'The SDLC: phases of any software'), [
      p(
        'الـ Software Development Life Cycle هو الإطار اللي بيوصف إزاي فكرة بتتحول لسوفتوير شغال وبيتصان. بغض النظر عن الـ methodology، المراحل دي موجودة دايماً — الفرق إنها بتحصل مرة واحدة طويلة (Waterfall) ولا في دورات صغيرة متكررة (Agile).',
        'The Software Development Life Cycle is the framework describing how an idea becomes running, maintained software. Regardless of methodology, these phases always exist — the difference is whether they happen once in a long sequence (Waterfall) or in small repeated cycles (Agile).',
      ),
      table(
        [t('المرحلة', 'Phase'), t('السؤال', 'Question'), t('المخرجات', 'Outputs')],
        [t('Planning', 'Planning'), t('نعمل ده ليه؟ بكام؟', 'Why build it? At what cost?'), t('business case، scope، timeline', 'Business case, scope, timeline')],
        [t('Requirements', 'Requirements'), t('السيستم لازم يعمل إيه؟', 'What must the system do?'), t('user stories، functional و non-functional requirements', 'User stories, functional and non-functional requirements')],
        [t('Design', 'Design'), t('هنبنيه إزاي؟', 'How will we build it?'), t('architecture، DB schema، API contracts، wireframes', 'Architecture, DB schema, API contracts, wireframes')],
        [t('Implementation', 'Implementation'), t('نكتب الكود', 'Write the code'), t('كود + unit tests + PRs', 'Code + unit tests + PRs')],
        [t('Testing', 'Testing'), t('شغال صح؟', 'Does it work?'), t('integration/e2e tests، QA، UAT', 'Integration/e2e tests, QA, UAT')],
        [t('Deployment', 'Deployment'), t('نوصله للمستخدمين', 'Ship it to users'), t('CI/CD pipeline، release notes', 'CI/CD pipeline, release notes')],
        [t('Maintenance', 'Maintenance'), t('نخليه شغال ونطوره', 'Keep it running and evolve it'), t('monitoring، bug fixes، تحسينات', 'Monitoring, bug fixes, improvements')],
      ),
      info(
        'الـ maintenance غالباً بتاخد 60–80% من التكلفة الكلية لعمر السوفتوير — وده سبب إن كل مبادئ الـ clean code والـ SOLID موجودة.',
        'Maintenance often accounts for 60–80% of total lifetime software cost — the very reason clean code and SOLID exist.',
      ),
    ]),
    sec('waterfall-vs-agile', t('Waterfall ضد Agile', 'Waterfall versus Agile'), [
      p(
        'في الـ **Waterfall** كل مرحلة بتخلص بالكامل قبل اللي بعدها: 3 شهور requirements، 2 design، 6 implementation… المشكلة إن العميل بيشوف المنتج في الآخر، ولو فهمنا غلط نكتشفه متأخر جداً. الـ **Agile** (Agile Manifesto 2001) بيقول: سلّم سوفتوير شغال في دورات قصيرة (1–4 أسابيع)، خد feedback، واتكيف.',
        'In **Waterfall** each phase finishes completely before the next: three months of requirements, two of design, six of implementation… The problem is the customer sees the product at the end, and misunderstandings are discovered very late. **Agile** (the 2001 Agile Manifesto) says: deliver working software in short cycles (1–4 weeks), get feedback, and adapt.',
      ),
      diagram(t(`
        flowchart LR
          subgraph W["Waterfall: تسليم مرة واحدة"]
            direction LR
            W1["Requirements"] --> W2["Design"] --> W3["Build"] --> W4["Test"] --> W5["Release"]
          end
          subgraph A["Agile: دورات متكررة"]
            direction LR
            A1["Plan"] --> A2["Build + Test"] --> A3["Review + Release"] --> A4["Feedback"] --> A1
          end
      `, `
        flowchart LR
          subgraph W["Waterfall: one big delivery"]
            direction LR
            W1["Requirements"] --> W2["Design"] --> W3["Build"] --> W4["Test"] --> W5["Release"]
          end
          subgraph A["Agile: repeated cycles"]
            direction LR
            A1["Plan"] --> A2["Build + Test"] --> A3["Review + Release"] --> A4["Feedback"] --> A1
          end
      `)),
      h('الـ 4 قيم بتاعة الـ Agile Manifesto', 'The four Agile Manifesto values'),
      ul(
        ['الأفراد والتفاعل **أهم من** العمليات والأدوات', 'Individuals and interactions **over** processes and tools'],
        ['سوفتوير شغال **أهم من** توثيق شامل', 'Working software **over** comprehensive documentation'],
        ['التعاون مع العميل **أهم من** التفاوض على العقد', 'Customer collaboration **over** contract negotiation'],
        ['الاستجابة للتغيير **أهم من** اتباع الخطة', 'Responding to change **over** following a plan'],
      ),
      table(
        [t('', ''), 'Waterfall', 'Agile'],
        [t('مناسب لما', 'Fits when'), t('الـ requirements ثابتة ومتنظمة قانونياً (أجهزة طبية، عقود حكومية)', 'Requirements are fixed and regulated (medical devices, government contracts)'), t('الـ requirements بتتغير والسوق سريع (منتجات ويب)', 'Requirements evolve and the market is fast (web products)')],
        [t('الـ feedback', 'Feedback'), t('في الآخر', 'At the end'), t('كل sprint', 'Every sprint')],
        [t('المخاطرة', 'Risk'), t('متركزة في الآخر', 'Concentrated at the end'), t('موزعة ومكتشفة بدري', 'Spread out and discovered early')],
        [t('التوثيق', 'Documentation'), t('كتير ومسبق', 'Heavy and up front'), t('كفاية وبيتحدث', 'Just enough and kept current')],
      ),
      warn(
        'Agile مش معناه "مفيش تخطيط" ولا "مفيش توثيق". معناه تخطيط مستمر بخطوات صغيرة، وتوثيق اللي له قيمة (API contracts، ADRs).',
        'Agile does not mean "no planning" or "no documentation". It means continuous planning in small steps and documenting what has value (API contracts, ADRs).',
      ),
    ]),
    sec('scrum', t('الـ Scrum: الأدوار والأحداث والـ artifacts', 'Scrum: roles, events and artifacts'), [
      p(
        'Scrum framework محدد (Scrum Guide 2020) لتطبيق Agile. الشغل بيتقسم لـ **Sprints** ثابتة الطول (عادة أسبوعين)، وكل sprint ليه **Sprint Goal** واحد وفي آخره **Increment** شغال ممكن يتسلم.',
        'Scrum is a specific framework (Scrum Guide 2020) for applying Agile. Work is split into fixed-length **Sprints** (usually two weeks); each sprint has one **Sprint Goal** and ends with a potentially shippable **Increment**.',
      ),
      table(
        [t('النوع', 'Type'), t('العنصر', 'Element'), t('إيه هو', 'What it is')],
        [t('دور', 'Role'), 'Product Owner', t('بيرتب الـ backlog حسب القيمة وبيقرر "إيه" اللي يتعمل', 'Orders the backlog by value and decides "what" gets built')],
        [t('دور', 'Role'), 'Scrum Master', t('بيشيل العوائق ويحمي العملية — مش مدير', 'Removes impediments and protects the process — not a manager')],
        [t('دور', 'Role'), 'Developers', t('الفريق (dev, QA, design) اللي بيقرر "إزاي"', 'The team (dev, QA, design) who decide "how"')],
        [t('حدث', 'Event'), 'Sprint Planning', t('نختار الـ goal والـ items (ساعتين لكل أسبوع sprint كحد أقصى)', 'Choose the goal and items (max two hours per sprint week)')],
        [t('حدث', 'Event'), 'Daily Scrum', t('15 دقيقة: إيه اللي بيقربنا من الـ goal؟ فيه عوائق؟', '15 minutes: what moves us toward the goal? Any blockers?')],
        [t('حدث', 'Event'), 'Sprint Review', t('نعرض الشغل للـ stakeholders وناخد feedback', 'Demo the work to stakeholders and collect feedback')],
        [t('حدث', 'Event'), 'Retrospective', t('نحسن طريقة شغلنا: إيه نكمله، نبطله، نجربه', 'Improve how we work: keep, stop, try')],
        ['Artifact', 'Product Backlog', t('كل الشغل المطلوب مرتب', 'All desired work, ordered')],
        ['Artifact', 'Sprint Backlog', t('اللي اخترناه للـ sprint ده + الخطة', 'What we picked for this sprint plus the plan')],
        ['Artifact', 'Increment', t('سوفتوير شغال بيحقق الـ Definition of Done', 'Working software meeting the Definition of Done')],
      ),
      diagram(`
        flowchart LR
          PB["Product Backlog"] --> SP["Sprint Planning"]
          SP --> SB["Sprint Backlog"]
          SB --> S["Sprint 2 weeks + Daily Scrum"]
          S --> I["Increment"]
          I --> R["Sprint Review"]
          R --> RE["Retrospective"]
          RE --> SP
          R -.feedback.-> PB
      `),
    ]),
    sec('stories', t('User Stories والـ Acceptance Criteria', 'User stories and acceptance criteria'), [
      p(
        'الـ user story بتوصف القيمة من وجهة نظر المستخدم مش الحل التقني. الشكل المشهور: "As a [role], I want [goal], so that [benefit]". والـ acceptance criteria بصيغة Given/When/Then بتتحول مباشرة لـ tests (شوف [[testing]]).',
        'A user story describes value from the user\'s perspective, not the technical solution. The classic form: "As a [role], I want [goal], so that [benefit]". Acceptance criteria in Given/When/Then format translate directly into tests (see [[testing]]).',
      ),
      code('text', `
        Story: Pay with Fawry reference
        As a customer without a credit card,
        I want to get a Fawry payment reference at checkout,
        so that I can pay cash at any Fawry outlet.

        Acceptance criteria
        Scenario: reference is generated
          Given a cart totaling 450 EGP
          When I choose "Pay with Fawry" and confirm
          Then I see a 9-digit reference number
          And the order status is "awaiting_payment"
          And the reference expires after 48 hours

        Scenario: payment callback confirms the order
          Given an order awaiting Fawry payment
          When Fawry sends a valid signed callback
          Then the order status becomes "paid"

        Estimate: 5 points   |   Definition of Done: code reviewed, tests green, deployed to staging
      `, {
        notes: [
          ['2-4', 'الـ "so that" بتوضح الـ value — لو مش لاقيها، ممكن الـ story مالهاش لازمة.', 'The "so that" states the value — if you cannot find one, the story may be unnecessary.'],
          [16, 'لاحظ "valid signed" — الـ security requirement جزء من الـ criteria مش حاجة بعدين.', 'Note "valid signed" — the security requirement is part of the criteria, not an afterthought.'],
        ],
      }),
      tip(
        'قسّم الـ stories **رأسياً** (شريحة رفيعة من UI لـ API لـ DB بتدي قيمة) مش أفقياً ("story للـ DB، story للـ API"). القاعدة INVEST: Independent, Negotiable, Valuable, Estimable, Small, Testable.',
        'Split stories **vertically** (a thin slice through UI, API and DB delivering value), not horizontally ("a DB story, an API story"). The INVEST rule: Independent, Negotiable, Valuable, Estimable, Small, Testable.',
      ),
    ]),
    sec('kanban-metrics', t('Kanban والـ DORA metrics', 'Kanban and DORA metrics'), [
      p(
        'الـ **Kanban** مفيهوش sprints: board فيه أعمدة (To do → In progress → Review → Done) وحد أقصى للشغل في كل عمود (**WIP limit**). الهدف flow مستمر. مناسب لفرق الـ support والـ ops اللي الشغل بييجي فجأة.',
        '**Kanban** has no sprints: a board with columns (To do → In progress → Review → Done) and a maximum amount of work per column (**WIP limit**). The goal is continuous flow. It suits support and ops teams whose work arrives unpredictably.',
      ),
      table(
        ['', 'Scrum', 'Kanban'],
        [t('الإيقاع', 'Cadence'), t('sprints ثابتة', 'Fixed sprints'), t('flow مستمر', 'Continuous flow')],
        [t('الأدوار', 'Roles'), 'PO, SM, Developers', t('مش إجبارية', 'Not prescribed')],
        [t('التغيير وسط الدورة', 'Mid-cycle change'), t('بيتجنب جوه الـ sprint', 'Avoided within a sprint'), t('أي وقت', 'Any time')],
        [t('المقياس', 'Metric'), 'Velocity', 'Lead time / cycle time'],
      ),
      h('الـ DORA metrics: مقاييس أداء فريق الـ delivery', 'DORA metrics: measuring delivery performance'),
      ol(
        ['**Deployment frequency**: بننزل production كل قد إيه؟', '**Deployment frequency**: how often do we deploy to production?'],
        ['**Lead time for changes**: من الـ commit للـ production بياخد قد إيه؟', '**Lead time for changes**: how long from commit to production?'],
        ['**Change failure rate**: كام % من الـ deployments بتعمل مشكلة؟', '**Change failure rate**: what percentage of deployments cause a failure?'],
        ['**Time to restore**: لما حاجة تقع، بنرجعها في قد إيه؟', '**Time to restore**: when something breaks, how fast do we recover?'],
      ),
      mistake(
        'استخدام الـ velocity (story points) لمقارنة فريقين أو تقييم أفراد. الـ points نسبية لكل فريق، ولو بقت هدف الناس هتنفخ التقديرات.',
        'Using velocity (story points) to compare teams or rate individuals. Points are relative per team, and once they become a target people inflate estimates.',
      ),
      mistake(
        '"Scrum بالاسم": daily بيبقى status report للمدير ساعة، والـ retro بيتلغي. لو الـ retro مش بيطلع منه action item واحد على الأقل، العملية مش بتتحسن.',
        '"Scrum in name only": the daily becomes an hour-long status report to a manager and retros are cancelled. If a retro produces no action item, the process is not improving.',
      ),
      best(
        'اتفقوا على **Definition of Done** مكتوب (reviewed، tests، docs، deployed to staging، monitoring) — ده بيمنع "خلصت بس فاضل الـ tests".',
        'Agree on a written **Definition of Done** (reviewed, tested, documented, deployed to staging, monitored) — it prevents "done, except for the tests".',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي مرحلة في الـ SDLC غالباً بتاخد أكبر نسبة من التكلفة؟', 'Which SDLC phase usually consumes the largest share of cost?'),
      options: [t('Design', 'Design'), t('Implementation', 'Implementation'), t('Maintenance', 'Maintenance'), t('Testing', 'Testing')],
      answer: 2,
      explanation: t('السوفتوير بيعيش سنين بعد الإطلاق؛ التعديل والإصلاح بيتراكموا.', 'Software lives for years after launch; changes and fixes accumulate.'),
      difficulty: 'beginner',
    },
    {
      q: t('مين اللي بيرتب الـ Product Backlog في Scrum؟', 'Who orders the Product Backlog in Scrum?'),
      options: [t('Scrum Master', 'Scrum Master'), t('Product Owner', 'Product Owner'), t('Tech Lead', 'Tech Lead'), t('CTO', 'CTO')],
      answer: 1,
      explanation: t('الـ PO مسؤول عن تعظيم القيمة وبالتالي عن ترتيب الـ backlog.', 'The PO is accountable for maximizing value and therefore for backlog order.'),
      difficulty: 'beginner',
    },
    {
      q: t('فريق support بيجيله tickets عاجلة طول الوقت. أنسب أسلوب؟', 'A support team receives urgent tickets constantly. The best fit?'),
      options: [t('Waterfall', 'Waterfall'), t('Scrum بـ sprints شهرية', 'Scrum with monthly sprints'), t('Kanban بـ WIP limits', 'Kanban with WIP limits'), t('مفيش process', 'No process')],
      answer: 2,
      explanation: t('Kanban بيسمح بالشغل اللي بييجي فجأة مع التحكم في الـ flow.', 'Kanban handles unpredictable arrivals while controlling flow.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي واحد من دول مش من الـ DORA metrics؟', 'Which of these is NOT a DORA metric?'),
      options: [t('Deployment frequency', 'Deployment frequency'), t('Lines of code per developer', 'Lines of code per developer'), t('Change failure rate', 'Change failure rate'), t('Lead time for changes', 'Lead time for changes')],
      answer: 1,
      explanation: t('عدد السطور مقياس مضلل ومش من الأربعة.', 'Lines of code is a misleading metric and not one of the four.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('حوّل طلب لـ user stories', 'Turn a request into user stories'),
      difficulty: 'beginner',
      requirements: [
        t('الطلب: "عايزين المستخدمين يقدروا يعملوا reset للباسورد"', 'Request: "We want users to be able to reset their password"'),
        t('اكتب story واحدة على الأقل بصيغة As a / I want / so that', 'Write at least one story in As a / I want / so that form'),
        t('اكتب 3 scenarios بـ Given/When/Then منهم واحد أمني', 'Write three Given/When/Then scenarios, one of them security-related'),
      ],
      solution: {
        lang: 'text',
        code: `Story: Reset forgotten password
As a registered user who forgot my password,
I want to receive a reset link by email,
so that I can regain access without contacting support.

Scenario: link is sent
  Given a registered email "mona@example.com"
  When I submit it on the "Forgot password" page
  Then I receive an email with a single-use reset link valid for 60 minutes

Scenario: unknown email does not leak existence
  Given "nobody@example.com" is not registered
  When I submit it
  Then I see the same message as for a registered email
  And no email is sent

Scenario: link cannot be reused
  Given I already reset my password using a link
  When I open the same link again
  Then I see "This link has expired" and the password is unchanged`,
      },
      explanation: t(
        'الـ scenario التاني بيمنع user enumeration (المهاجم يعرف مين متسجل). الأمان بيتكتب في الـ criteria من الأول عشان يتختبر.',
        'The second scenario prevents user enumeration (an attacker learning who is registered). Security goes into the criteria from the start so it gets tested.',
      ),
    },
  ],
  interview: [
    {
      q: t('الـ PO عايز يضيف feature كبيرة في نص الـ sprint. تعمل إيه؟', 'The PO wants to add a big feature mid-sprint. What do you do?'),
      a: t(
        'نشوف هل بتأثر على الـ Sprint Goal. لو عاجلة فعلاً، نشيل شغل بنفس الحجم من الـ sprint (trade-off واضح) أو الـ PO يلغي الـ sprint. لو مش عاجلة، تدخل الـ backlog وتترتب للـ sprint الجاي. المهم الشفافية مش الرفض.',
        'Check whether it affects the Sprint Goal. If truly urgent, remove work of equal size from the sprint (an explicit trade-off) or the PO cancels the sprint. If not urgent, it enters the backlog for the next sprint. The point is transparency, not refusal.',
      ),
      level: 'junior',
      kind: 'scenario',
    },
    {
      q: t('إيه الفرق بين Agile و Scrum؟', 'What is the difference between Agile and Scrum?'),
      a: t(
        'Agile مجموعة قيم ومبادئ (الـ manifesto). Scrum framework محدد بأدوار وأحداث بيطبق القيم دي. Kanban و XP frameworks تانية برضه Agile.',
        'Agile is a set of values and principles (the manifesto). Scrum is a specific framework with roles and events that applies them. Kanban and XP are other Agile frameworks.',
      ),
      level: 'beginner',
      kind: 'concept',
    },
  ],
  related: ['se-principles-code-reviews', 'se-principles-refactoring', 'testing', 'git', 'infra'],
  realWorld: [
    t('Jira و Linear و GitHub Projects أشهر أدوات إدارة الـ backlog.', 'Jira, Linear and GitHub Projects are the most common backlog tools.'),
    t('شركات SaaS كبيرة بتنزل production عشرات المرات في اليوم (DORA elite).', 'Large SaaS companies deploy to production dozens of times per day (DORA elite).'),
    t('مشاريع الحكومة والبنوك غالباً hybrid: عقد Waterfall وتنفيذ داخلي Agile.', 'Government and banking projects are often hybrid: a Waterfall contract with Agile execution inside.'),
  ],
};
export default lesson;
