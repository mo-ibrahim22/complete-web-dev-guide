import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'sd-interview-framework',
    title: t('إطار الـ 45 دقيقة لإنترفيو الـ System Design', 'The 45-Minute System Design Interview Framework'),
    summary: t(
      'خطة ثابتة توزع بيها وقت الإنترفيو: requirements، estimation، API و data model، high-level design، deep dives، وختام بالـ trade-offs.',
      'A repeatable plan for the interview clock: requirements, estimation, API and data model, high-level design, deep dives, and a trade-off wrap-up.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('المنهجية', 'Method'),
    prerequisites: ['sd-basics'],
    objectives: [
      t('توزع الـ 45 دقيقة على 6 مراحل واضحة وتعرف تخرج من كل مرحلة إمتى', 'Split 45 minutes into six clear phases and know when to leave each one'),
      t('تسأل أسئلة clarification بتغير التصميم فعلًا مش أسئلة شكلية', 'Ask clarifying questions that actually change the design, not ritual ones'),
      t('تكتب API و data model مختصرين قبل ما ترسم boxes', 'Write a short API and data model before drawing boxes'),
      t('تختار الـ deep dives اللي فيها أكبر risk وتقود النقاش بنفسك', 'Pick the highest-risk deep dives and drive the discussion yourself'),
    ],
    sections: [
      sec('what-is-evaluated', t('الإنترفيور بيقيّم إيه أصلًا؟', 'What is actually being evaluated?'), [
        p(
          "بص، إنترفيو الـ System Design مش امتحان فيه إجابة صح واحدة. الإنترفيور عايز يشوف إزاي بتفكر وانت قدام مشكلة مفتوحة وغامضة: بتسأل صح؟ بتقسم المشكلة؟ بتعرف الـ trade-offs؟ بتعرف تتكلم وتشرح؟ عشان كده الـ framework مهم: هو اللي بيخليك متبقاش تايه وانت بتتكلم 45 دقيقة.",
          "A system design interview is not an exam with one correct answer. The interviewer wants to see how you think when facing an open, ambiguous problem: do you ask the right questions, decompose the problem, understand trade-offs, and communicate clearly? A framework matters because it keeps you oriented across 45 minutes of talking.",
        ),
        table(
          [t('الإشارة', 'Signal'), t('شكلها لما تبقى قوية', 'What strong looks like'), t('شكلها لما تبقى ضعيفة', 'What weak looks like')],
          [t('تحديد المشكلة', 'Problem scoping'), t('بيحدد core features و non-functional requirements بأرقام', 'Pins core features and numeric non-functional requirements'), t('بيبدأ يرسم على طول', 'Starts drawing immediately')],
          [t('التصميم', 'Design'), t('تصميم بسيط شغال وبعدين بيطوّره', 'A simple working design that then evolves'), t('بيرمي Kafka و Kubernetes من أول دقيقة', 'Throws in Kafka and Kubernetes in minute one')],
          [t('العمق', 'Depth'), t('بيعرف يدخل في تفاصيل الـ DB أو الـ cache بأرقام', 'Can go deep on the DB or cache with numbers'), t('كلام عام: "هنعمل scale"', 'Vague talk: "we will scale it"')],
          [t('الـ Trade-offs', 'Trade-offs'), t('"اخترت X عشان Y وده تمنه Z"', '"I chose X because Y, at the cost of Z"'), t('"X أحسن حاجة"', '"X is the best"')],
          [t('التواصل', 'Communication'), t('بيفكر بصوت عالي وبيتأكد إن الإنترفيور معاه', 'Thinks aloud and checks in with the interviewer'), t('ساكت 5 دقايق أو مش بيسمع الـ hints', 'Silent for minutes or ignores hints')],
        ),
        info(
          "المستوى بيفرق: الـ junior/mid متوقع منه تصميم معقول يشتغل. الـ senior متوقع منه يقود النقاش ويطلع الـ bottlenecks ويقارن بدائل من غير ما حد يسأله.",
          "Level matters: a junior/mid candidate is expected to reach a reasonable working design. A senior is expected to lead the discussion, surface bottlenecks and compare alternatives unprompted.",
        ),
      ]),
      sec('timeline', t('توزيع الوقت', 'The timeline'), [
        diagram(t(`
          flowchart LR
            A["1. Requirements<br/>5-7 دقايق"] --> B["2. Estimation<br/>3-5 دقايق"]
            B --> C["3. API و Data model<br/>5 دقايق"]
            C --> D["4. High-level design<br/>10 دقايق"]
            D --> E["5. Deep dives<br/>12-15 دقيقة"]
            E --> F["6. Wrap-up<br/>3-5 دقايق"]
        `, `
          flowchart LR
            A["1. Requirements<br/>5-7 min"] --> B["2. Estimation<br/>3-5 min"]
            B --> C["3. API and data model<br/>5 min"]
            C --> D["4. High-level design<br/>10 min"]
            D --> E["5. Deep dives<br/>12-15 min"]
            E --> F["6. Wrap-up<br/>3-5 min"]
        `), t('الأرقام تقريبية؛ المهم إن الـ deep dives ياخدوا أكبر وقت.', 'Numbers are approximate; the point is that deep dives get the largest share.')),
        table(
          [t('المرحلة', 'Phase'), t('الناتج على الـ whiteboard', 'Output on the whiteboard'), t('علامة إنك تخلص', 'Exit signal')],
          ['Requirements', t('3-5 functional + 3-4 non-functional بأرقام', '3-5 functional + 3-4 numeric non-functional'), t('الإنترفيور وافق على الـ scope', 'Interviewer agrees on scope')],
          ['Estimation', t('QPS، storage، bandwidth', 'QPS, storage, bandwidth'), t('عندك رقم بيأثر على قرار (مثلًا محتاج sharding)', 'You have a number that drives a decision, e.g. sharding needed')],
          ['API / Data model', t('3-5 endpoints + الـ entities الأساسية', '3-5 endpoints + core entities'), t('كل functional requirement ليه endpoint', 'Every functional requirement maps to an endpoint')],
          ['High-level', t('diagram فيه client، LB، services، DB، cache، queue', 'Diagram with client, LB, services, DB, cache, queue'), t('تقدر تمشي request من أوله لآخره', 'You can walk one request end to end')],
          ['Deep dives', t('2-3 مواضيع بتفاصيل وأرقام', '2-3 topics in detail with numbers'), t('الـ risk الأكبر اتحل', 'The biggest risk is addressed')],
          ['Wrap-up', t('bottlenecks، failure modes، تحسينات', 'Bottlenecks, failure modes, improvements'), t('الوقت خلص', 'Time is up')],
        ),
        warn(
          "أشهر غلطة: تقضي 20 دقيقة في الـ requirements والـ estimation وتوصل للتصميم والوقت خلص. حط ساعة قدامك وراقب نفسك.",
          "The most common failure: spending 20 minutes on requirements and estimation and reaching the design with no time left. Keep a clock visible and police yourself.",
        ),
      ]),
      sec('requirements', t('المرحلة 1: الـ Requirements', 'Phase 1: Requirements'), [
        p(
          "هنا بتحول جملة غامضة زي \"صمم تويتر\" لمشكلة محددة. اسأل أسئلة إجابتها بتغير التصميم. سؤال زي \"هنستخدم أنهي لغة؟\" ملوش لازمة؛ سؤال زي \"الـ feed لازم يبقى real-time ولا تأخير 30 ثانية مقبول؟\" بيغير الـ architecture كلها.",
          "Here you turn a vague prompt like \"design Twitter\" into a specific problem. Ask questions whose answers change the design. \"Which language will we use?\" is useless; \"must the feed be real-time or is a 30-second delay acceptable?\" changes the whole architecture.",
        ),
        h('أسئلة بتفرق فعلًا', 'Questions that actually matter'),
        ul(
          ["**المستخدمين والحجم:** كام DAU؟ نسبة الـ read للـ write؟ فيه peak (رمضان، Black Friday)؟", "**Users and scale:** how many DAU? Read/write ratio? Any peaks (holiday sales, live events)?"],
          ["**الـ Consistency:** لو مستخدم عمل post، لازم يشوفه فورًا؟ لازم الكل يشوفه فورًا؟", "**Consistency:** after a user posts, must they see it immediately? Must everyone?"],
          ["**الـ Latency:** p99 المطلوب كام؟ 100ms ولا ثانية مقبولة؟", "**Latency:** what p99 is required? 100ms or is one second acceptable?"],
          ["**الـ Durability:** ينفع نخسر data؟ (رسالة chat لأ، view counter ممكن)", "**Durability:** can we lose data? (A chat message no; a view counter maybe)"],
          ["**الـ Scope:** إيه اللي برّه؟ (search، ads، analytics غالبًا برّه)", "**Scope:** what is out? (Search, ads and analytics are usually out)"],
        ),
        code('text', `
          Functional (in scope)
            1. User can post a short text (<= 280 chars)
            2. User can follow other users
            3. User sees a home timeline of followed users, newest first
          Out of scope: search, DMs, ads, media upload
          Non-functional
            - 200M DAU, read:write ~ 100:1
            - Timeline p99 < 300 ms
            - Eventual consistency OK (a few seconds)
            - High availability > consistency for timeline reads
        `, {
          title: t('مثال: requirements مكتوبة على الـ board', 'Example: requirements written on the board'),
          notes: [
            [6, 'الأرقام دي هي اللي هتبرر كل قرار بعد كده.', 'These numbers will justify every later decision.'],
            [9, 'جملة زي دي بتديك الحق تستخدم async fan-out وcache.', 'A line like this licenses async fan-out and caching.'],
          ],
        }),
        tip(
          "لو الإنترفيور قالك \"انت قرر\"، قرر بصوت عالي: \"هفترض 100M DAU لأن ده بيخلي المشكلة مثيرة\" وكمّل. التردد بيضيع وقت.",
          "If the interviewer says \"you decide\", decide aloud: \"I will assume 100M DAU because that makes it interesting\" and move on. Hesitation wastes time.",
        ),
      ]),
      sec('api-data-model', t('المرحلة 2-3: الأرقام والـ API والـ Data model', 'Phases 2-3: Numbers, API and data model'), [
        p(
          "الـ estimation هنا سريعة (هتشوفها بالتفصيل في [[sd-interview-estimation]]). المهم تطلع برقم يأثر على قرار. بعدها اكتب الـ API: ده العقد بين الـ client والـ system، وبيكشف لو فيه requirement نسيته.",
          "Estimation here is quick (covered in depth in [[sd-interview-estimation]]). The point is to produce a number that drives a decision. Then write the API: it is the contract between client and system, and it exposes any requirement you forgot.",
        ),
        code('http', `
          POST /v1/posts            { text }                 -> 201 { postId }
          POST /v1/users/:id/follow                          -> 204
          GET  /v1/timeline?cursor=<opaque>&limit=20         -> 200 { items[], nextCursor }
        `, {
          title: t('API مختصر', 'A concise API'),
          notes: [[3, 'الـ cursor pagination أحسن من offset للـ feeds عشان البيانات بتتغير باستمرار.', 'Cursor pagination beats offset for feeds because data shifts constantly.']],
        }),
        code('sql', `
          users   (id PK, handle UNIQUE, created_at)
          posts   (id PK snowflake, author_id, text, created_at)   -- shard by author_id
          follows (follower_id, followee_id, created_at, PK(follower_id, followee_id))
          -- timeline cache: Redis list  timeline:{userId} -> [postId, ...] (latest 800)
        `, {
          title: t('Data model', 'Data model'),
          notes: [
            [2, 'الـ Snowflake id فيه timestamp فبيترتب زمنيًا من غير index إضافي.', 'A Snowflake id embeds a timestamp, so it sorts by time without an extra index.'],
            [4, 'قول صراحة إيه اللي في DB وإيه اللي في cache.', 'Say explicitly what lives in the DB and what lives in cache.'],
          ],
        }),
        best(
          "اكتب الـ entities والـ access patterns مع بعض: \"هنقرا الـ timeline بـ userId\" بيقولك الـ key، و\"هنجيب الـ followers بـ followeeId\" بيقولك إنك محتاج index تاني.",
          "Write entities together with access patterns: \"read timeline by userId\" gives you the key, and \"fetch followers by followeeId\" tells you a second index is needed.",
        ),
      ]),
      sec('hld-deep-dives', t('المرحلة 4-5: الـ High-level design والـ Deep dives', 'Phases 4-5: High-level design and deep dives'), [
        p(
          "ابدأ بأبسط تصميم يحقق الـ functional requirements: client → load balancer → stateless service → DB. بعدين امشي request واحد من أوله لآخره بصوت عالي. بعد كده بس ابدأ تضيف cache و queue و replicas، وكل إضافة لازم تكون رد على مشكلة اتقالت.",
          "Start with the simplest design that meets the functional requirements: client → load balancer → stateless service → DB. Walk one request end to end aloud. Only then add caches, queues and replicas, each one as an answer to a stated problem.",
        ),
        diagram(`
          flowchart LR
            C["Client"] --> LB["Load Balancer"]
            LB --> API["API service (stateless)"]
            API --> Cache[("Redis cache")]
            API --> DB[("Primary DB")]
            DB --> R[("Read replicas")]
            API --> Q["Queue"]
            Q --> W["Workers"]
            W --> Cache
        `, t('الشكل النموذجي اللي بتبدأ منه وتطوّره', 'The typical skeleton you start from and evolve')),
        h('تختار الـ deep dives إزاي؟', 'How to choose deep dives'),
        ol(
          ["دوّر على أصعب requirement (مثلًا الـ timeline لمستخدم بيتابع celebrities).", "Find the hardest requirement (e.g. timelines for users who follow celebrities)."],
          ["دوّر على أكبر رقم من الـ estimation (مثلًا 2M reads/s).", "Find the biggest number from the estimation (e.g. 2M reads/s)."],
          ["اقترح على الإنترفيور: \"أقترح ندخل في الـ fan-out والـ sharding، ولا تحب حاجة تانية؟\"", "Offer the interviewer a choice: \"I suggest we dive into fan-out and sharding — or would you prefer something else?\""],
          ["في كل deep dive: قدم بديلين على الأقل، قارن، اختار، واذكر التمن.", "In each dive: present at least two options, compare, choose, and name the cost."],
        ),
        mistake(
          "إنك تتجاهل hint. لو الإنترفيور سأل \"وإيه اللي يحصل لو الـ cache وقع؟\"، ده مش سؤال عابر: ده هو عايزك تتكلم في الموضوع ده دلوقتي.",
          "Ignoring a hint. If the interviewer asks \"what happens if the cache goes down?\", that is not small talk: they want you to discuss that topic now.",
        ),
      ]),
      sec('wrap-up', t('المرحلة 6: الختام', 'Phase 6: Wrap-up'), [
        p(
          "آخر 3-5 دقايق لخص التصميم في 30 ثانية، وبعدين اتكلم عن: الـ bottleneck الجاي لو الـ traffic اتضاعف 10 مرات، الـ failure modes (region وقعت، DB primary وقع)، الـ monitoring اللي هتحطه (p99 latency، error rate، queue lag)، وإيه اللي كنت هتعمله لو معاك وقت أكتر.",
          "In the last 3-5 minutes, summarize the design in 30 seconds, then cover: the next bottleneck if traffic grows 10x, failure modes (region down, DB primary down), the monitoring you would add (p99 latency, error rate, queue lag), and what you would do with more time.",
        ),
        table(
          [t('سؤال ختامي شائع', 'Common closing question'), t('إجابة قوية بتتكلم عن', 'A strong answer covers')],
          [t('"إيه اللي هيقع الأول؟"', '"What breaks first?"'), t('أكبر write path أو hot key مع رقم', 'The heaviest write path or a hot key, with a number')],
          [t('"تعمل monitoring لإيه؟"', '"What do you monitor?"'), t('SLIs: latency p99، error rate، saturation، queue lag', 'SLIs: p99 latency, error rate, saturation, queue lag')],
          [t('"لو region وقعت؟"', '"If a region fails?"'), t('multi-AZ / multi-region، RPO و RTO', 'Multi-AZ / multi-region, RPO and RTO')],
        ),
        best(
          "الختام بيعلّم في ذهن الإنترفيور. حتى لو التصميم مكملش، ختام منظم بيوضح إنك عارف إيه اللي ناقص — وده بيتحسب لك.",
          "The wrap-up anchors the interviewer's memory. Even if the design is incomplete, an organized close shows you know what is missing, and that counts in your favor.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي مرحلة المفروض تاخد أكبر جزء من الوقت؟', 'Which phase should take the largest share of time?'),
        options: [t('الـ Requirements', 'Requirements'), t('الـ Estimation', 'Estimation'), t('الـ Deep dives', 'Deep dives'), t('الختام', 'Wrap-up')],
        answer: 2,
        explanation: t('الـ deep dives هي اللي بتظهر العمق والـ trade-offs، فبتاخد 12-15 دقيقة.', 'Deep dives reveal depth and trade-offs, so they get 12-15 minutes.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي سؤال clarification هو الأكثر فايدة في تصميم chat؟', 'Which clarifying question is most useful when designing chat?'),
        options: [
          t('هنستخدم Node ولا Go؟', 'Node or Go?'),
          t('الرسائل لازم تتسلم بالترتيب ومن غير ما تضيع؟', 'Must messages be delivered in order and never lost?'),
          t('اللوجو لونه إيه؟', 'What color is the logo?'),
          t('هنستخدم REST ولا GraphQL؟', 'REST or GraphQL?'),
        ],
        answer: 1,
        explanation: t('الـ ordering والـ durability بيحددوا الـ storage والـ delivery protocol.', 'Ordering and durability determine the storage and delivery protocol.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه نكتب الـ API قبل الـ diagram؟', 'Why write the API before the diagram?'),
        options: [
          t('عشان الإنترفيور بيحب REST', 'Interviewers love REST'),
          t('عشان يكشف الـ requirements الناقصة ويحدد الـ access patterns', 'It exposes missing requirements and defines access patterns'),
          t('مش مهم الترتيب خالص', 'Order does not matter at all'),
          t('عشان نختار الـ database', 'To pick the database brand'),
        ],
        answer: 1,
        explanation: t('كل endpoint هو access pattern، والـ access patterns هي اللي بتحدد الـ keys والـ indexes والـ caches.', 'Each endpoint is an access pattern, and access patterns determine keys, indexes and caches.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الإنترفيور سأل "إيه اللي يحصل لو الـ cache وقع؟" تعمل إيه؟', 'The interviewer asks "what if the cache dies?" What do you do?'),
        options: [
          t('تقول "مش هيقع" وتكمل', 'Say "it will not" and continue'),
          t('تعتبره hint وتدخل في deep dive عن الـ cache failure والـ thundering herd', 'Treat it as a hint and dive into cache failure and thundering herd'),
          t('تأجله للآخر', 'Postpone it to the end'),
          t('تشيل الـ cache من التصميم', 'Remove the cache from the design'),
        ],
        answer: 1,
        explanation: t('أسئلة الإنترفيور غالبًا توجيه؛ اتعامل معاها فورًا.', 'Interviewer questions are usually steering; address them immediately.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اكتب الـ 10 دقايق الأولى لـ "صمم URL shortener"', 'Write the first 10 minutes of "Design a URL shortener"'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب 3 functional و 4 non-functional requirements بأرقام', 'Write 3 functional and 4 numeric non-functional requirements'),
          t('اكتب API من 2-3 endpoints', 'Write a 2-3 endpoint API'),
          t('اكتب data model وحدد الـ key الأساسي', 'Write a data model and identify the primary key'),
        ],
        hints: [t('الـ read:write هنا ممكن يوصل 100:1', 'The read:write ratio here can reach 100:1'), t('الـ redirect لازم يكون سريع جدًا', 'Redirects must be very fast')],
        expected: t('board منظم يقدر الإنترفيور يوافق عليه قبل الرسم', 'An organized board the interviewer can sign off before drawing'),
        solution: {
          lang: 'text',
          code: `Functional
  1. Create short URL for a long URL (optional custom alias, optional expiry)
  2. GET /{code} redirects to the long URL
  3. Owner can see click count (approximate)
Non-functional
  - 100M new URLs / month, 10B redirects / month (read:write 100:1)
  - Redirect p99 < 50 ms, 99.99% availability for redirects
  - Codes must be unique and not guessable sequentially
  - Click counts may lag by minutes (eventual)
API
  POST /v1/urls { longUrl, alias?, expiresAt? } -> 201 { code, shortUrl }
  GET  /{code} -> 301/302 Location: longUrl
  GET  /v1/urls/{code}/stats -> { clicks }
Data model
  urls(code PK, long_url, owner_id, created_at, expires_at)  -- KV-friendly
  clicks aggregated asynchronously: counter per code in Redis -> flushed to DB`,
        },
        explanation: t(
          'الأرقام بتبرر cache قدام الـ redirects (100:1)، والـ key هو الـ code فأي KV store أو DB بـ PK lookup ينفع. الـ clicks async لأنها eventual. اختيار 302 بدل 301 بيخلي كل click يعدي عليك (للـ analytics) على حساب load أكتر.',
          'The numbers justify a cache in front of redirects (100:1), and the key is the code, so any KV store or PK lookup works. Clicks are async because they are eventual. Choosing 302 over 301 makes every click hit you (for analytics) at the cost of more load.',
        ),
      },
    ],
    interview: [
      {
        q: t('إزاي بتوزع وقتك في إنترفيو system design مدته 45 دقيقة؟', 'How do you allocate time in a 45-minute system design interview?'),
        a: t(
          'حوالي 5-7 دقايق requirements، 3-5 estimation، 5 للـ API والـ data model، 10 high-level design، 12-15 deep dives، و3-5 ختام. ببص على الساعة عند كل انتقال، ولو اتأخرت بختصر الـ estimation الأول لأنها أقل مرحلة بتظهر عمق.',
          'Roughly 5-7 minutes on requirements, 3-5 on estimation, 5 on API and data model, 10 on high-level design, 12-15 on deep dives and 3-5 on wrap-up. I check the clock at each transition, and if I am behind I compress estimation first since it shows the least depth.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('لو الإنترفيور قاطعك في نص الـ high-level design بسؤال تفصيلي؟', 'What if the interviewer interrupts the high-level design with a detailed question?')],
        mistakes: [t('تقعد ربع الساعة في الـ requirements', 'Spending a quarter hour on requirements')],
      },
      {
        q: t('إيه الفرق بين functional و non-functional requirements، وإديني مثال بيغير التصميم.', 'What is the difference between functional and non-functional requirements? Give one that changes the design.'),
        a: t(
          'الـ functional هي النظام بيعمل إيه (يبعت رسالة، يعرض feed). الـ non-functional هي بيعمله إزاي (latency، availability، consistency، durability). مثال: "الرصيد لازم يبقى strongly consistent" بيمنعك تقرا من async replicas وبيدفعك لـ transactions، بينما "عدد اللايكات ممكن يتأخر" بيسمح بـ counters في cache وbatch writes.',
          'Functional requirements say what the system does (send a message, show a feed). Non-functional say how well (latency, availability, consistency, durability). Example: "balances must be strongly consistent" forbids reads from async replicas and pushes you to transactions, while "like counts may lag" allows cached counters and batched writes.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('الإنترفيور قال "صمم Instagram" ومفيش أي تفاصيل. هتبدأ إزاي؟', 'The interviewer says "Design Instagram" with no details. How do you start?'),
        a: t(
          'هقترح scope: upload صورة، follow، و home feed؛ وأخرج الـ stories والـ DMs والـ search. هسأل عن الـ DAU والـ read:write وهل الـ feed لازم يبقى real-time. لو قال "انت قرر" هفترض أرقام بصوت عالي (500M DAU، 100:1) وأكتبها، وبعدين أكمل للـ estimation.',
          'I propose a scope: photo upload, follow, and home feed; stories, DMs and search out. I ask for DAU, read:write, and whether the feed must be real-time. If told "you decide", I state assumptions aloud (500M DAU, 100:1), write them down, and move on to estimation.',
        ),
        level: 'mid',
        kind: 'scenario',
        mistakes: [t('تحاول تصمم كل features الأبلكيشن', 'Trying to design every feature of the app')],
      },
    ],
    related: ['sd-interview-estimation', 'sd-interview-tradeoffs-pitfalls', 'sd-basics', 'case-studies'],
    realWorld: [
      t('نفس الـ framework ده بيستخدم في الـ design docs الحقيقية: context، requirements، proposal، alternatives، risks.', 'The same framework mirrors real design docs: context, requirements, proposal, alternatives, risks.'),
      t('في الـ architecture reviews في الشركات، أول سؤال دايمًا "إيه الـ non-functional requirements؟".', 'In company architecture reviews, the first question is always "what are the non-functional requirements?".'),
    ],
  },
];
export default lessons;
