import { t, p, h, ol, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'backend-arch-choosing',
  title: t('مقارنة الـ Architectures وإزاي تختار', 'Comparing Architectures and How to Choose'),
  summary: t(
    'جدول مقارنة شامل لكل الأساليب اللي اتعلمناها، وإطار عملي لاختيار الـ architecture حسب حجم الفريق والـ domain والـ scale — مع ADRs.',
    'A complete comparison of every style covered, and a practical framework to choose an architecture by team size, domain and scale — with ADRs.',
  ),
  difficulty: 'advanced',
  minutes: 16,
  prerequisites: ['backend-arch-monolith-microservices', 'backend-arch-clean-hexagonal', 'backend-arch-cqrs'],
  objectives: [
    t('تفرق بين أساليب الـ deployment وأساليب تنظيم الكود والـ patterns', 'Separate deployment styles, code-organisation styles and patterns'),
    t('تستخدم جدول مقارنة لتبرير اختيار architecture', 'Use a comparison table to justify an architecture choice'),
    t('تكتب Architecture Decision Record', 'Write an Architecture Decision Record'),
    t('تخطط migration تدريجي من monolith باستخدام Strangler Fig', 'Plan an incremental migration from a monolith using the Strangler Fig'),
  ],
  sections: [
    sec('axes', t('الأساليب دي مش منافسين لبعض', 'These styles are not competitors'), [
      p(
        "أكبر لخبطة في الإنترفيوهات إن الناس بتحط \"Microservices vs Clean Architecture\" كأنهم اختيار واحد. هم على **محاور مختلفة**: تقدر تعمل modular monolith، كل module جواه hexagonal، وبعض الـ modules بتستخدم CQRS، والتواصل بينهم بـ events.",
        "The biggest interview confusion is framing \"Microservices vs Clean Architecture\" as one choice. They sit on **different axes**: you can build a modular monolith where each module is hexagonal, some modules use CQRS, and modules talk via events.",
      ),
      table(
        [t('المحور', 'Axis'), t('السؤال', 'Question it answers'), t('الاختيارات', 'Options')],
        [t('الـ Deployment', 'Deployment'), t('كام وحدة بنعملها deploy؟', 'How many deployable units?'), 'Monolith, Modular Monolith, SOA, Microservices, Serverless'],
        [t('تنظيم الكود', 'Code organisation'), t('الكود جوه الوحدة مترتب إزاي؟', 'How is code arranged inside a unit?'), 'Layered/MVC, Clean, Hexagonal, Vertical Slices'],
        [t('التواصل', 'Communication'), t('الأجزاء بتكلم بعض إزاي؟', 'How do parts talk?'), 'Sync calls (REST/gRPC), Event-driven, ESB'],
        [t('الداتا', 'Data'), t('الكتابة والقراءة بيتعاملوا إزاي؟', 'How are reads and writes handled?'), 'CRUD, CQRS, Event Sourcing'],
        [t('الـ Modelling', 'Modelling'), t('الـ business بيتمثل إزاي؟', 'How is the business modelled?'), 'Transaction Script, Active Record, DDD'],
      ),
    ]),
    sec('compare', t('جدول المقارنة الشامل', 'The full comparison table'), [
      table(
        [t('الأسلوب', 'Style'), t('أحسن لـ', 'Best for'), t('تجنبه لما', 'Avoid when'), t('التعقيد', 'Complexity'), t('حجم الفريق', 'Team size')],
        ['Monolith', t('MVP، startup، domain لسه بيتكتشف', 'MVPs, startups, a domain still being discovered'), t('فرق كتير بتتخانق على نفس الـ deploy', 'Many teams fight over one deploy'), t('قليل', 'Low'), '1–10'],
        ['Modular Monolith', t('أغلب الشركات المتوسطة؛ حدود واضحة من غير تكلفة الـ network', 'Most mid-size companies; clear boundaries without network cost'), t('أجزاء محتاجة scale أو tech stack مختلف جداً', 'Parts need very different scaling or tech stacks'), t('متوسط', 'Medium'), '5–50'],
        ['Microservices', t('فرق كتير مستقلة، scale مختلف لكل جزء', 'Many autonomous teams, uneven scaling'), t('فريق صغير، domain مش واضح، مفيش DevOps ناضج', 'Small team, unclear domain, immature DevOps'), t('عالي جداً', 'Very high'), '50+'],
        ['SOA + ESB', t('تكامل أنظمة enterprise legacy', 'Integrating legacy enterprise systems'), t('مشاريع جديدة', 'Greenfield projects'), t('عالي', 'High'), t('مؤسسات', 'Enterprise')],
        ['Layered / MVC', t('CRUD وتطبيقات business عادية', 'CRUD and ordinary business apps'), t('Domain معقد جداً بيتسرب للـ DB', 'A very complex domain leaking into the DB'), t('قليل', 'Low'), t('أي حجم', 'Any')],
        ['Clean / Hexagonal', t('Domain معقد، عمر طويل، adapters كتير', 'Complex domain, long lifespan, many adapters'), t('CRUD بسيط أو prototype', 'Simple CRUD or prototypes'), t('متوسط', 'Medium'), t('أي حجم', 'Any')],
        ['Event-driven', t('Workflows async، consumers كتير، decoupling', 'Async workflows, many consumers, decoupling'), t('محتاج رد فوري و consistency قوية', 'Immediate answers and strong consistency needed'), t('عالي', 'High'), t('متوسط+', 'Mid+')],
        ['CQRS', t('Reads تقيلة ومختلفة عن الـ writes', 'Heavy reads shaped differently from writes'), t('CRUD متماثل', 'Symmetric CRUD'), t('متوسط–عالي', 'Medium–High'), t('متوسط+', 'Mid+')],
        ['Event Sourcing', t('Audit إلزامي، ledgers، تحليل تاريخي', 'Mandatory audit, ledgers, historical analysis'), t('أغلب التطبيقات', 'Most applications'), t('عالي جداً', 'Very high'), t('متمرس', 'Experienced')],
        ['DDD', t('Core domain معقد ومتغير', 'A complex, evolving core domain'), t('Generic subdomains و CRUD', 'Generic subdomains and CRUD'), t('متوسط–عالي', 'Medium–High'), t('أي حجم مع خبراء business', 'Any, with domain experts')],
      ),
      tip(
        "قانون Conway: \"الأنظمة بتعكس هيكل التواصل في المؤسسة\". لو عندك فريق واحد، الـ microservices هتبقى distributed monolith. اختار الـ architecture اللي تناسب الفرق، أو غيّر الفرق الأول (Inverse Conway Maneuver).",
        "Conway's Law: \"systems mirror the communication structure of the organisation\". With one team, microservices become a distributed monolith. Choose an architecture that fits your teams, or reshape the teams first (the Inverse Conway Maneuver).",
      ),
    ]),
    sec('decide', t('إطار عملي للاختيار', 'A practical decision framework'), [
      diagram(t(`
        flowchart TD
          A["Domain واضح ومستقر؟"] -->|"لأ"| M["Modular Monolith + Layered"]
          A -->|"أيوه"| B["أكتر من 3-4 فرق مستقلة؟"]
          B -->|"لأ"| M
          B -->|"أيوه"| C["أجزاء محتاجة scale أو release مستقل فعلاً؟"]
          C -->|"لأ"| M
          C -->|"أيوه"| D["عندك CI/CD و observability و on-call ناضجين؟"]
          D -->|"لأ"| E["استثمر في الـ platform الأول"]
          D -->|"أيوه"| F["استخرج services تدريجياً بـ Strangler Fig"]
          M --> G["Domain معقد؟ ضيف Hexagonal + DDD tactical"]
          G --> H["Reads تقيلة؟ ضيف CQRS في الـ module ده بس"]
      `, `
        flowchart TD
          A["Is the domain clear and stable?"] -->|No| M["Modular Monolith + Layered"]
          A -->|Yes| B["More than 3-4 autonomous teams?"]
          B -->|No| M
          B -->|Yes| C["Parts truly need independent scale or release?"]
          C -->|No| M
          C -->|Yes| D["Mature CI/CD, observability and on-call?"]
          D -->|No| E["Invest in the platform first"]
          D -->|Yes| F["Extract services incrementally via Strangler Fig"]
          M --> G["Complex domain? Add Hexagonal + tactical DDD"]
          G --> H["Heavy reads? Add CQRS in that module only"]
      `)),
      h('الـ Strangler Fig', 'The Strangler Fig'),
      p(
        "متعملش rewrite كامل أبداً. حط proxy (Nginx أو API gateway) قدام الـ monolith، واستخرج feature واحدة لـ service، وحوّل الـ routes بتاعتها ليها. كرر لحد ما الـ monolith يبقى صغير أو يختفي.",
        "Never do a big-bang rewrite. Place a proxy (Nginx or an API gateway) in front of the monolith, extract one feature into a service, and route its paths there. Repeat until the monolith shrinks or disappears.",
      ),
      code('nginx', `
        upstream monolith { server app-legacy:8000; }
        upstream catalog  { server catalog-svc:3000; }

        server {
          listen 80;
          location /api/products { proxy_pass http://catalog; }
          location /             { proxy_pass http://monolith; }
        }
      `, {
        notes: [
          [6, 'الـ route ده بس اتنقل للـ service الجديد.', 'Only this route has moved to the new service.'],
          [7, 'كل حاجة تانية لسه بتروح للـ monolith.', 'Everything else still goes to the monolith.'],
        ],
      }),
    ]),
    sec('adr', t('توثيق القرار: ADR', 'Documenting the decision: ADRs'), [
      p(
        "الـ **Architecture Decision Record** ملف markdown قصير في الـ repo بيشرح قرار مهم: السياق، القرار، والعواقب. بعد سنتين لما حد يسأل \"ليه عملنا كده؟\" الإجابة موجودة.",
        "An **Architecture Decision Record** is a short markdown file in the repo explaining a significant decision: context, decision and consequences. Two years later, when someone asks \"why did we do this?\", the answer is there.",
      ),
      code('text', `
        # ADR-007: Modular monolith instead of microservices

        Status: Accepted (2026-11-29)

        ## Context
        8 engineers, one product team. Domain (B2B invoicing) still changing weekly.
        Peak load 300 req/s, fits on 3 app servers.

        ## Decision
        Laravel modular monolith with modules: Billing, Customers, Catalog, Notifications.
        Modules talk only via public interfaces and domain events. No cross-module DB joins.
        Billing uses hexagonal structure; others use Actions + Eloquent.

        ## Consequences
        + One deploy pipeline, simple local dev, ACID transactions.
        - Must enforce boundaries with deptrac in CI.
        Revisit when: > 3 teams, or Notifications needs independent scaling.
      `),
      ol(
        ["سمّي القرار بوضوح ورقّمه.", "Name the decision clearly and number it."],
        ["اكتب البدائل اللي اترفضت وليه.", "List rejected alternatives and why."],
        ["حط شرط لإعادة النظر (\"revisit when\").", "Include a revisit trigger."],
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "Resume-driven development: تختار Kafka و Kubernetes و microservices لـ app عنده 100 user عشان شكلها حلو في الـ CV.",
        "Resume-driven development: picking Kafka, Kubernetes and microservices for an app with 100 users because they look good on a CV.",
      ),
      mistake(
        "Distributed monolith: services منفصلة بس لازم تتعمل deploy مع بعض، أو بتشارك نفس الـ database. خدت كل عيوب الاتنين.",
        "Distributed monolith: separate services that must deploy together or share one database. You get the downsides of both.",
      ),
      best(
        "اختار أبسط architecture تحل مشاكل النهاردة، بس خلي الحدود (modules، interfaces، events) نضيفة بحيث تقدر تفصل بكرة. الـ reversibility أهم من التنبؤ.",
        "Choose the simplest architecture solving today's problems, but keep boundaries (modules, interfaces, events) clean so you can split tomorrow. Reversibility beats prediction.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Startup فيها 4 developers وبتبني MVP. أنسب اختيار؟', 'A startup with 4 developers is building an MVP. Best choice?'),
      options: [t('Microservices + Kafka', 'Microservices + Kafka'), t('Modular monolith بطبقات بسيطة', 'A modular monolith with simple layers'), t('Event Sourcing لكل حاجة', 'Event sourcing everywhere'), t('SOA + ESB', 'SOA + ESB')],
      answer: 1,
      explanation: t('سرعة التطوير أهم حاجة، والحدود النضيفة بتسيب الباب مفتوح للتقسيم.', 'Development speed matters most, and clean boundaries keep the door open to splitting.'),
      difficulty: 'beginner',
    },
    {
      q: t('Hexagonal و Microservices…', 'Hexagonal and microservices…'),
      options: [t('بدائل لبعض', 'Are alternatives'), t('على محاور مختلفة ويتجمعوا عادي', 'Sit on different axes and combine freely'), t('مينفعوش مع بعض', 'Cannot coexist'), t('نفس الحاجة', 'Are the same thing')],
      answer: 1,
      explanation: t('واحد بيحدد الـ deployment والتاني تنظيم الكود جوه كل وحدة.', 'One defines deployment, the other the code organisation inside each unit.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ Strangler Fig يعني إيه؟', 'What is the Strangler Fig?'),
      options: [t('Rewrite كامل في weekend', 'A full rewrite over a weekend'), t('استخراج features تدريجياً ورا proxy لحد ما القديم يختفي', 'Gradually extracting features behind a proxy until the old system disappears'), t('نوع من الـ caching', 'A caching technique'), t('Load balancing algorithm', 'A load-balancing algorithm')],
      answer: 1,
      explanation: t('بيقلل المخاطرة لأن كل خطوة صغيرة وقابلة للرجوع.', 'It lowers risk because each step is small and reversible.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اكتب ADR لقرار حقيقي', 'Write an ADR for a real decision'),
      difficulty: 'intermediate',
      requirements: [
        t('السيناريو: منصة تعليمية، 3 فرق، الفيديو transcoding بياخد CPU عالي جداً وبيبطأ الـ API', 'Scenario: an e-learning platform, 3 teams; video transcoding consumes heavy CPU and slows the API'),
        t('اكتب ADR بالسياق والقرار والبدائل والعواقب وشرط إعادة النظر', 'Write an ADR with context, decision, alternatives, consequences and a revisit trigger'),
      ],
      solution: {
        lang: 'text',
        code: `# ADR-012: Extract video transcoding into a separate worker service

Status: Accepted

## Context
Laravel modular monolith, 3 teams. Transcoding (ffmpeg) spikes CPU to 100%
on API servers during uploads; p95 API latency jumps from 120ms to 2s.

## Decision
Move transcoding to a separate "media-worker" service (Node + ffmpeg) on
CPU-optimised autoscaled nodes. The monolith uploads to S3 and publishes
VideoUploaded to a queue; the worker publishes VideoTranscoded when done.

## Alternatives rejected
- Bigger API servers: pays for CPU 24/7, still contends during spikes.
- Laravel queue workers on same hosts: still shares CPU with the API.
- Full microservices split: no evidence other modules need it.

## Consequences
+ API latency isolated from transcoding load; worker scales on queue depth.
- New deploy pipeline, eventual consistency for "processing" state in UI,
  need idempotent handling of duplicate VideoUploaded messages.

Revisit when: transcoding cost exceeds managed service pricing (e.g. AWS MediaConvert).`,
      },
      explanation: t('القرار بيفصل جزء واحد ليه سبب قابل للقياس (CPU و latency)، مش النظام كله.', 'The decision extracts one part with a measurable reason (CPU and latency), not the whole system.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تقرر تحول monolith لـ microservices؟', 'How do you decide to move a monolith to microservices?'),
      a: t("بدور على ألم حقيقي قابل للقياس: فرق بتستنى بعض في الـ release، جزء محتاج scale مختلف، أو fault isolation. لو الألم ده مش موجود، أحسّن الـ modularity جوه الـ monolith. لو موجود، أتأكد إن الـ platform جاهز (CI/CD، observability، on-call)، وأستخرج bounded context واحد بـ Strangler Fig وأقيس.", "I look for real, measurable pain: teams blocked on each other's releases, a part needing different scaling, or fault isolation. Without that pain I improve modularity inside the monolith. With it, I ensure the platform is ready (CI/CD, observability, on-call), then extract one bounded context via Strangler Fig and measure."),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('هتعمل إيه في الـ shared database؟', 'What do you do about the shared database?')],
      mistakes: [t('البدء بـ rewrite كامل', 'Starting with a full rewrite'), t('التقسيم حسب الـ technical layer (users-service, db-service)', 'Splitting by technical layer (users-service, db-service)')],
    },
    {
      q: t('اشرح قانون Conway وتأثيره على الـ architecture', "Explain Conway's Law and its impact on architecture"),
      a: t("الأنظمة بتعكس هيكل التواصل في المنظمة. فريق واحد هيطلع وحدة متماسكة؛ 5 فرق هيطلعوا 5 أجزاء. عشان كده حدود الـ services لازم تتماشى مع حدود الفرق، وأحياناً بنعيد تنظيم الفرق عشان نوصل للـ architecture اللي عايزينها.", "Systems mirror the organisation's communication structure. One team produces one cohesive unit; five teams produce five parts. Service boundaries should therefore align with team boundaries, and sometimes we reorganise teams to reach the architecture we want."),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['backend-arch-monolith-microservices', 'backend-arch-layered-mvc', 'backend-arch-clean-hexagonal', 'backend-arch-event-driven', 'backend-arch-cqrs', 'backend-arch-ddd', 'sd-basics'],
  realWorld: [
    t('Shopify شغالة بـ modular monolith ضخم في Rails بيخدم ملايين المتاجر.', 'Shopify runs a huge modular Rails monolith serving millions of stores.'),
    t('Spotify نظمت الفرق في squads لكل واحد service، تطبيق مباشر لقانون Conway.', 'Spotify organised teams into squads that each own services — Conway\'s Law in practice.'),
  ],
};

export default lesson;
