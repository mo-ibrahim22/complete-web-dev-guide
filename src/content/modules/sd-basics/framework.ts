import { t, p, h, ul, ol, code, diagram, table, tip, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'sd-basics-framework',
  title: t('طريقة ثابتة خطوة بخطوة لحل أي مسألة System Design', 'A Repeatable Step-by-Step Approach to Any System Design Problem'),
  summary: t(
    'Framework من 7 خطوات تمشي عليه في أي design: requirements، تقديرات، API، data model، high-level design، deep dives، ومراجعة الـ bottlenecks والـ failures — مع مثال كامل لـ \"Pastebin\".',
    'A seven-step framework for any design: requirements, estimates, API, data model, high-level design, deep dives, and a bottleneck/failure review — with a full worked \"Pastebin\" example.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('إطار حل مسائل الـ System Design', 'System Design Framework'),
  prerequisites: ['sd-basics-intro', 'sd-basics-capacity-estimation', 'sd-basics-tradeoffs'],
  objectives: [
    t('تمشي على 7 خطوات ثابتة بدل ما ترسم boxes عشوائي', 'Follow seven fixed steps instead of drawing boxes at random'),
    t('تقسم وقتك في design interview مدته 45 دقيقة', 'Budget your time in a 45-minute design interview'),
    t('تطلع API و data model من الـ requirements مباشرة', 'Derive the API and data model directly from the requirements'),
    t('تختار deep dives بناءً على أصعب NFR', 'Pick deep dives based on the hardest NFR'),
  ],
  sections: [
    sec('why', t('ليه محتاج framework؟', 'Why a framework?'), [
      p(
        "أكبر غلطة في الـ system design (في الشغل أو الإنترفيو) إنك تبدأ ترسم load balancer و Kafka من أول دقيقة. الـ framework بيضمن إنك **ماتنساش خطوة**، وإن كل قرار ليه **سبب جاي من خطوة قبله**، وإن اللي قدامك يقدر يتابعك. زي وصفة الأكل: الطباخ الشاطر بيرتجل، بس بعد ما يكون حافظ الأساسيات.",
        "The biggest system-design mistake (at work or in interviews) is drawing a load balancer and Kafka in the first minute. A framework ensures you **skip no step**, that every decision has **a reason from an earlier step**, and that your audience can follow. Like a recipe: good cooks improvise, but only after mastering the basics.",
      ),
      diagram(t(`
        flowchart TD
          S1["1. Requirements: FR + NFR"] --> S2["2. تقديرات: QPS، storage، bandwidth"]
          S2 --> S3["3. الـ API"]
          S3 --> S4["4. الـ Data model"]
          S4 --> S5["5. High-level design"]
          S5 --> S6["6. Deep dives على أصعب NFR"]
          S6 --> S7["7. Bottlenecks و failures و trade-offs"]
          S7 -. "لو requirement اتغير" .-> S1
      `, `
        flowchart TD
          S1["1. Requirements: FR + NFR"] --> S2["2. Estimates: QPS, storage, bandwidth"]
          S2 --> S3["3. API"]
          S3 --> S4["4. Data model"]
          S4 --> S5["5. High-level design"]
          S5 --> S6["6. Deep dives on the hardest NFR"]
          S6 --> S7["7. Bottlenecks, failures, trade-offs"]
          S7 -. "if a requirement changes" .-> S1
      `), t('كل خطوة بتغذي اللي بعدها.', 'Each step feeds the next.')),
      table(
        [t('الخطوة', 'Step'), t('وقت تقريبي في interview 45 دقيقة', 'Approx. time in a 45-min interview'), t('المخرج', 'Output')],
        [t('1. Requirements', '1. Requirements'), t('5 دقايق', '5 min'), t('FRs، out-of-scope، NFRs بأرقام', 'FRs, out-of-scope, numeric NFRs')],
        [t('2. Estimates', '2. Estimates'), t('3–5 دقايق', '3–5 min'), t('Peak QPS، storage بعد 5 سنين، read:write', 'Peak QPS, 5-year storage, read:write')],
        [t('3. API', '3. API'), t('3–5 دقايق', '3–5 min'), t('Endpoints بالـ request/response', 'Endpoints with request/response')],
        [t('4. Data model', '4. Data model'), t('3–5 دقايق', '3–5 min'), t('Entities، keys، access patterns، نوع الـ DB', 'Entities, keys, access patterns, DB type')],
        [t('5. High-level', '5. High-level'), t('8–10 دقايق', '8–10 min'), t('Diagram يحقق كل الـ FRs', 'A diagram satisfying every FR')],
        [t('6. Deep dives', '6. Deep dives'), t('10–15 دقيقة', '10–15 min'), t('حل تفصيلي لـ 2–3 مشاكل صعبة', 'Detailed solutions to 2–3 hard problems')],
        [t('7. Wrap-up', '7. Wrap-up'), t('3–5 دقايق', '3–5 min'), t('SPOFs، monitoring، تحسينات مستقبلية', 'SPOFs, monitoring, future improvements')],
      ),
    ]),
    sec('steps-1-2', t('الخطوة 1 و 2: Requirements و Estimates', 'Steps 1–2: requirements and estimates'), [
      p(
        "هنمشي بمثال واحد طول الدرس: **Pastebin** — خدمة تحط فيها نص وتاخد link تشاركه. أول حاجة بنسأل ونكتب، زي ما شرحنا في [[sd-basics-intro]]:",
        "We will use one example throughout: **Pastebin** — paste text and get a shareable link. First we ask and write down, as covered in [[sd-basics-intro]]:",
      ),
      code('text', `
        FUNCTIONAL
          FR1 Create a paste (text up to 1 MB), get a short URL
          FR2 Read a paste by URL
          FR3 Optional expiry (10 min / 1 day / never) and optional "burn after read"
          FR4 Pastes are public-by-link (unlisted); no search
          OUT OF SCOPE: accounts, editing, syntax highlighting server-side

        NON-FUNCTIONAL
          NFR1 Read p99 < 100 ms; create p99 < 300 ms
          NFR2 Read availability 99.95%
          NFR3 1M new pastes/day, read:write = 10:1
          NFR4 Pastes durable until expiry (no loss after 201 Created)
          NFR5 URLs not guessable (no sequential IDs)
      `),
      code('text', `
        Writes: 1M/day / 86,400 ~ 12/s avg, peak x5 ~ 60/s
        Reads : 10x                 ~ 120/s avg, peak ~ 600/s
        Size  : avg paste 10 KB -> 10 GB/day -> ~3.6 TB/year -> ~18 TB in 5 years
        Metadata: ~200 B/paste  -> 1M x 200 B = 200 MB/day (tiny)
        Bandwidth out at peak: 600 x 10 KB = 6 MB/s
        Hot set: 20% of today's pastes get 80% of reads -> 2 GB cache is plenty
      `, {
        title: t('تقديرات سريعة (تفاصيل الطريقة في درس الـ capacity)', 'Quick estimates (method in the capacity lesson)'),
        notes: [
          [3, 'المحتوى هو اللي بيكبر؛ ده بيقول إن الـ blobs لازم تروح object storage مش الـ DB.', 'Content is what grows; it tells us blobs belong in object storage, not the DB.'],
          [6, 'الـ hot set صغير → cache رخيص هيشيل أغلب القراءات.', 'A small hot set → a cheap cache absorbs most reads.'],
        ],
      }),
      tip(
        "الأرقام مش للزينة: كل رقم لازم يطلع منه **قرار**. 600 req/s = server أو اتنين كفاية. 18 TB = object storage. 2 GB hot set = Redis واحد صغير.",
        "Numbers are not decoration: each must produce a **decision**. 600 req/s = one or two servers suffice. 18 TB = object storage. 2 GB hot set = one small Redis.",
      ),
    ]),
    sec('steps-3-4', t('الخطوة 3 و 4: API و Data model', 'Steps 3–4: API and data model'), [
      p(
        "الـ API هو العقد مع العالم — كل FR لازم يتقابل مع endpoint. وبعده الـ data model من الـ **access patterns** (هنقرا الداتا إزاي) مش من شكل الـ entities بس.",
        "The API is the contract with the world — every FR maps to an endpoint. The data model then follows from the **access patterns** (how data is read), not only from entity shapes.",
      ),
      code('http', `
        POST /api/v1/pastes
        Content-Type: application/json
        Idempotency-Key: 6f1c...           # safe client retries

        { "content": "...", "expiresIn": "1d", "burnAfterRead": false }

        201 Created
        { "id": "aZ3kQ9x", "url": "https://paste.example/aZ3kQ9x", "expiresAt": "2026-12-01T10:00:00Z" }

        GET /api/v1/pastes/aZ3kQ9x
        200 OK   { "content": "...", "createdAt": "...", "expiresAt": "..." }
        404 Not Found   (unknown, expired, or already burned)
      `, {
        notes: [
          [3, 'الـ idempotency key بيمنع إنشاء paste مكرر لو الـ client عمل retry — شوف [[scalability-idempotency]].', 'The idempotency key prevents duplicate pastes when clients retry — see [[scalability-idempotency]].'],
          [8, 'الـ ID عشوائي 7 حروف base62 ≈ 3.5 تريليون احتمال → مش قابل للتخمين (NFR5).', 'A random 7-char base62 ID ≈ 3.5 trillion values → not guessable (NFR5).'],
          [12, 'نفس الرد للحالات التلاتة عشان مانسربش معلومة.', 'Same response for all three cases so nothing leaks.'],
        ],
      }),
      code('sql', `
        -- Metadata in PostgreSQL; content blob in object storage (S3)
        CREATE TABLE pastes (
          id              CHAR(7) PRIMARY KEY,          -- random base62
          object_key      TEXT NOT NULL,                -- s3://pastes/aZ3kQ9x
          size_bytes      INT  NOT NULL,
          burn_after_read BOOLEAN NOT NULL DEFAULT false,
          created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
          expires_at      TIMESTAMPTZ                    -- NULL = never
        );
        CREATE INDEX idx_pastes_expires ON pastes (expires_at) WHERE expires_at IS NOT NULL;
      `, {
        notes: [
          [4, 'Access pattern الأساسي lookup بالـ id → primary key كفاية.', 'The main access pattern is lookup by id → the primary key is enough.'],
          [10, 'Partial index للـ cleanup job اللي بيمسح المنتهي.', 'A partial index for the cleanup job that deletes expired pastes.'],
        ],
      }),
    ]),
    sec('step-5', t('الخطوة 5: High-level design', 'Step 5: high-level design'), [
      p(
        "دلوقتي بس نرسم. ابدأ بأبسط رسمة تحقق كل الـ FRs، وبعدين ضيف مكونات لما رقم أو NFR يطلبها. كل صندوق لازم تقدر تقول هو موجود ليه.",
        "Only now do we draw. Start with the simplest diagram that satisfies every FR, then add components when a number or an NFR demands them. You must be able to justify every box.",
      ),
      diagram(`
        flowchart LR
          C["Client"] --> CDN["CDN - cache GET for immutable pastes"]
          CDN --> LB["Load balancer"]
          LB --> API1["Paste API"]
          LB --> API2["Paste API"]
          API1 --> R[("Redis - hot pastes")]
          API1 --> PG[("PostgreSQL - metadata")]
          API1 --> S3[("Object storage - content")]
          CRON["Cleanup worker"] --> PG
          CRON --> S3
      `),
      ul(
        ["**Create**: API يولّد id عشوائي، يرفع المحتوى لـ S3، وبعدين يكتب الـ metadata (لو الـ insert فشل بسبب id مكرر → يولّد تاني).", "**Create**: the API generates a random id, uploads content to S3, then writes metadata (on a duplicate-id insert failure → regenerate)."],
        ["**Read**: Redis أولاً → miss → PG + S3 → يحط في Redis بـ TTL = min(1h, وقت الانتهاء).", "**Read**: Redis first → miss → PG + S3 → populate Redis with TTL = min(1h, time to expiry)."],
        ["**Burn after read**: ماينفعش يتعمله cache في الـ CDN، ولازم يتمسح atomically (`DELETE ... RETURNING`) عشان قارئين في نفس اللحظة مايشوفوهوش الاتنين.", "**Burn after read**: never CDN-cached, and deleted atomically (`DELETE ... RETURNING`) so two simultaneous readers cannot both see it."],
        ["**Expiry**: worker كل دقيقة يمسح المنتهي، والـ read path كمان بيتأكد من `expires_at` (الـ worker ممكن يتأخر).", "**Expiry**: a worker deletes expired rows every minute, and the read path also checks `expires_at` (the worker may lag)."],
      ),
    ]),
    sec('steps-6-7', t('الخطوة 6 و 7: Deep dives والمراجعة', 'Steps 6–7: deep dives and review'), [
      p(
        "الـ deep dive تختاره من **أصعب NFR** أو أكبر مخاطرة — مش من اللي انت مرتاح فيه. لـ Pastebin: (1) توليد IDs فريدة ومش قابلة للتخمين، (2) الـ read latency تحت 100ms، (3) burn-after-read تحت concurrency.",
        "Choose deep dives from the **hardest NFR** or biggest risk — not from what you feel comfortable with. For Pastebin: (1) unique, unguessable IDs, (2) read latency under 100 ms, (3) burn-after-read under concurrency.",
      ),
      code('typescript', `
        import { randomInt } from 'node:crypto';
        const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

        function newId(len = 7): string {
          let id = '';
          for (let i = 0; i < len; i++) id += ALPHABET[randomInt(62)];
          return id;
        }

        async function createPaste(content: string, ttl?: number) {
          for (let attempt = 0; attempt < 3; attempt++) {
            const id = newId();
            try {
              await s3.put(\`pastes/\${id}\`, content);
              await db.query('INSERT INTO pastes (id, object_key, size_bytes, expires_at) VALUES ($1,$2,$3,$4)',
                [id, \`pastes/\${id}\`, Buffer.byteLength(content), ttl ? new Date(Date.now() + ttl) : null]);
              return id;
            } catch (e: any) {
              if (e.code !== '23505') throw e;   // unique_violation -> retry with a new id
            }
          }
          throw new Error('Could not allocate id');
        }
      `, {
        notes: [
          [6, '`crypto.randomInt` بدل `Math.random` عشان الـ IDs ماتبقاش متوقعة.', '`crypto.randomInt` instead of `Math.random` so IDs are unpredictable.'],
          [19, '`23505` هو كود PostgreSQL للـ unique violation. التصادم نادر جداً بـ 3.5 تريليون احتمال.', '`23505` is PostgreSQL’s unique-violation code. Collisions are very rare with 3.5 trillion values.'],
        ],
      }),
      h('الخطوة 7: checklist المراجعة', 'Step 7: the review checklist'),
      ol(
        ["**SPOFs**: الـ LB managed، الـ API ≥ 2، PG بـ standby، S3 durable أصلاً. Redis لو وقع → القراءة تروح الـ DB (600 req/s تقدر تستحملها). شوف [[sd-basics-spof]].", "**SPOFs**: managed LB, ≥ 2 API instances, PG with a standby, S3 is durable by design. If Redis dies, reads fall back to the DB (600 req/s is survivable). See [[sd-basics-spof]]."],
        ["**Bottlenecks عند 10x**: 6000 req/s قراءة → CDN للـ pastes الثابتة + read replicas. الكتابة 600/s لسه سهلة.", "**Bottlenecks at 10×**: 6,000 reads/s → CDN for immutable pastes + read replicas. 600 writes/s is still easy."],
        ["**Abuse**: rate limiting على الـ create، حد أقصى للحجم، scanning للمحتوى الضار.", "**Abuse**: rate-limit creates, cap size, scan for malicious content."],
        ["**Observability**: p99 لكل endpoint، cache hit ratio، طول الـ cleanup backlog.", "**Observability**: p99 per endpoint, cache hit ratio, cleanup backlog length."],
        ["**Trade-offs**: الـ CDN ممكن يخدم paste بعد انتهائه بشوية → `Cache-Control: max-age` ≤ الوقت المتبقي. اتكلم عنه صراحة ([[sd-basics-tradeoffs]]).", "**Trade-offs**: the CDN may serve a paste slightly past expiry → `Cache-Control: max-age` ≤ remaining lifetime. Say it explicitly ([[sd-basics-tradeoffs]])."],
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "إنك تقضي 20 دقيقة في الـ requirements والتقديرات وماتوصلش للـ design. التقديرات تقريبية — قرّب لأقرب رقم سهل وكمّل.",
        "Spending 20 minutes on requirements and estimates and never reaching the design. Estimates are rough — round to easy numbers and move on.",
      ),
      mistake(
        "Deep dive على حاجة سهلة (زي تفاصيل الـ load balancer) وتسيب المشكلة الحقيقية (consistency الـ burn-after-read أو الـ fan-out في feed).",
        "Deep-diving into something easy (load-balancer details) while ignoring the real problem (burn-after-read consistency, or fan-out in a feed).",
      ),
      best(
        "اتكلم بصوت عالي واكتب على اللوحة كل خطوة كعنوان. لو المحاور قاطعك وطلب حاجة، ارجع للـ framework وقول \"تمام، ده بيغير الـ NFR الفلاني، يبقى نعدّل كذا\".",
        "Think out loud and write each step as a heading on the board. If the interviewer redirects you, return to the framework: \"OK, that changes NFR X, so we adjust Y\".",
      ),
      best(
        "نفس الـ framework ده بيتطبق في الشغل كـ design doc: Goals/Non-goals ← Estimates ← API ← Schema ← Architecture ← Alternatives ← Risks. اتمرن عليه في [[case-studies]] و [[sd-interview]].",
        "The same framework is a real design doc at work: Goals/Non-goals → Estimates → API → Schema → Architecture → Alternatives → Risks. Practise it in [[case-studies]] and [[sd-interview]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('امتى ترسم الـ high-level diagram؟', 'When do you draw the high-level diagram?'),
      options: [t('أول حاجة', 'First thing'), t('بعد الـ requirements والتقديرات والـ API والـ data model', 'After requirements, estimates, API and data model'), t('في الآخر خالص', 'At the very end'), t('مش لازم', 'Never needed')],
      answer: 1,
      explanation: t('كل صندوق في الرسمة لازم يكون له سبب من الخطوات اللي قبله.', 'Every box must be justified by earlier steps.'),
      difficulty: 'beginner',
    },
    {
      q: t('بتختار الـ deep dives على أساس إيه؟', 'How do you pick deep-dive topics?'),
      options: [t('اللي انت شاطر فيه', 'What you are best at'), t('أصعب NFR أو أكبر مخاطرة', 'The hardest NFR or biggest risk'), t('أحدث تقنية', 'The newest technology'), t('عشوائي', 'Randomly')],
      answer: 1,
      explanation: t('الـ deep dive بيثبت إنك فاهم المشكلة الحقيقية للنظام.', 'Deep dives prove you understand the system’s real problem.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في Pastebin، ليه المحتوى في object storage مش في الـ DB؟', 'In Pastebin, why is content stored in object storage rather than the DB?'),
      options: [t('عشان الـ DB مابتخزنش نص', 'DBs cannot store text'), t('عشان الـ storage بيكبر لـ ~18TB والـ blobs أرخص وأسهل في object storage', 'Storage grows to ~18 TB and blobs are cheaper and simpler in object storage'), t('عشان أسرع في الكتابة دايماً', 'It is always faster to write'), t('عشان الـ security', 'For security')],
      answer: 1,
      explanation: t('التقدير في الخطوة 2 هو اللي طلع القرار ده.', 'The step-2 estimate produced this decision.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Burn-after-read: إيه اللي يمنع قارئين في نفس اللحظة يشوفوا الـ paste؟', 'Burn-after-read: what stops two simultaneous readers from both seeing the paste?'),
      options: [t('Cache في الـ CDN', 'A CDN cache'), t('حذف atomic زي `DELETE ... RETURNING`', 'An atomic delete such as `DELETE ... RETURNING`'), t('SELECT ثم DELETE', 'SELECT then DELETE'), t('TTL قصير', 'A short TTL')],
      answer: 1,
      explanation: t('SELECT ثم DELETE فيه race condition؛ عملية واحدة atomic بتضمن إن واحد بس ياخد الصف.', 'SELECT-then-DELETE races; a single atomic statement guarantees only one reader gets the row.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('طبّق الـ framework على \"خدمة اختصار روابط لحملات إعلانية\"', 'Apply the framework to \"a link shortener for ad campaigns\"'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب الـ 7 خطوات كعناوين وتحت كل واحدة 3–6 سطور', 'Write the seven steps as headings with 3–6 lines each'),
        t('الحمل: 5M click/day، 50k link جديد/يوم، الـ analytics بتتأخر لحد 5 دقايق عادي', 'Load: 5M clicks/day, 50k new links/day, analytics may lag up to 5 minutes'),
        t('اختار 2 deep dives وبرر الاختيار', 'Choose two deep dives and justify them'),
      ],
      hints: [t('الـ click analytics write-heavy: فكّر في queue وbatching.', 'Click analytics are write-heavy: think queue and batching.')],
      solution: {
        lang: 'text',
        code: `1 REQUIREMENTS
  FR: create link (custom alias optional), redirect, per-link click stats by day/country
  OUT: user teams, A/B testing
  NFR: redirect p99 < 50 ms, 99.99%; stats lag <= 5 min; 5M clicks/day, 50k links/day
2 ESTIMATES
  clicks ~58/s avg, ~300/s peak; creates ~0.6/s; links 50k x 365 x 5 ~ 91M rows (~20 GB)
  click events 5M/day x 100 B = 500 MB/day raw
3 API
  POST /v1/links {url, alias?} -> 201 {code}
  GET /{code} -> 302 Location
  GET /v1/links/{code}/stats?from&to -> daily rows
4 DATA MODEL
  links(code PK, url, owner_id, created_at)  - PostgreSQL
  click_daily(code, day, country, count) PK(code, day, country) - aggregated
5 HIGH LEVEL
  LB -> redirect service -> Redis (code->url) -> PG on miss
  redirect service publishes click event -> queue -> aggregator (batch 60 s) -> click_daily
6 DEEP DIVES (why: hardest NFRs)
  a) redirect latency/availability: Redis cache, 302 not 301 (keep counting clicks), multi-AZ
  b) click ingestion: async queue so analytics outage never slows redirects; batch upserts
7 REVIEW
  SPOF: Redis -> fallback to PG; queue down -> buffer locally/drop with metric
  10x: 3k/s redirects fine with cache; aggregator scales by partitioning on code
  Trade-off: stats eventually consistent (<= 5 min) by design`,
      },
      explanation: t('الـ deep dives اتختاروا من أصعب NFRs: latency الـ redirect، وفصل الـ analytics عن الـ hot path. لاحظ اختيار 302 بدل 301 عشان المتصفح مايعملش cache ونفقد الـ clicks.', 'Deep dives come from the hardest NFRs: redirect latency, and isolating analytics from the hot path. Note 302 over 301 so browsers do not cache the redirect and hide clicks.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الطريقة اللي بتمشي بيها في أي system design interview.', 'Walk me through how you approach any system design interview.'),
      a: t("سبع خطوات: (1) أوضح الـ FRs والـ out-of-scope وأحول الـ NFRs لأرقام، (2) تقديرات سريعة لـ peak QPS والـ storage والـ read:write، (3) الـ API، (4) الـ data model من الـ access patterns، (5) high-level diagram يحقق كل FR، (6) deep dives على أصعب NFR، (7) مراجعة SPOFs و bottlenecks عند 10x و monitoring والـ trade-offs. وطول الوقت بفكر بصوت عالي وبربط كل قرار بـ requirement.", "Seven steps: (1) clarify FRs and out-of-scope, turn NFRs into numbers; (2) quick estimates of peak QPS, storage and read:write; (3) the API; (4) the data model from access patterns; (5) a high-level diagram meeting every FR; (6) deep dives on the hardest NFR; (7) review SPOFs, 10× bottlenecks, monitoring and trade-offs. Throughout I think aloud and tie each decision to a requirement."),
      level: 'junior',
      kind: 'system-design',
    },
    {
      q: t('المحاور غيّر requirement في نص الإنترفيو (مثلاً الـ pastes بقت 100MB). تعمل إيه؟', 'The interviewer changes a requirement mid-way (pastes can now be 100 MB). What do you do?'),
      a: t("أرجع للخطوة 1 وأحدّث الـ NFR، وأعيد الحسبة: الـ storage والـ bandwidth هيكبروا جداً. التأثير على التصميم: الـ upload يروح مباشرة لـ S3 بـ pre-signed URL بدل ما يعدي على الـ API، والقراءة تتعمل redirect لـ CDN/S3 بدل ما الـ API يرجّع المحتوى، و multipart upload. وأقول صراحة إيه اللي اتغير وإيه اللي فضل زي ما هو.", "I return to step 1, update the NFR and redo the maths: storage and bandwidth grow massively. Design impact: uploads go straight to S3 via pre-signed URLs instead of through the API, reads redirect to the CDN/S3 instead of the API streaming content, and multipart upload is used. I state explicitly what changed and what stayed."),
      level: 'mid',
      kind: 'system-design',
    },
  ],
  related: ['sd-basics-intro', 'sd-basics-capacity-estimation', 'sd-basics-tradeoffs', 'case-studies', 'sd-interview'],
  realWorld: [
    t('Design docs في Google و Uber بتمشي على نفس الترتيب تقريباً: Context، Goals/Non-goals، Design، Alternatives، Cross-cutting concerns.', 'Design docs at Google and Uber follow nearly the same order: Context, Goals/Non-goals, Design, Alternatives, Cross-cutting concerns.'),
    t('Pastebin و GitHub Gist بيفصلوا الـ metadata عن المحتوى بنفس الطريقة اللي في المثال.', 'Pastebin and GitHub Gist separate metadata from content much like the example.'),
  ],
};

export default lesson;
