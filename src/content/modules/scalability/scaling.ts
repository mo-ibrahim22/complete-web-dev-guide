import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'scalability-scaling',
  title: t('Vertical مقابل Horizontal Scaling والـ Stateless Services', 'Vertical vs Horizontal Scaling and Stateless Services'),
  summary: t(
    'إمتى تكبّر الـ server وإمتى تزود عدد الـ servers، وليه الـ horizontal scaling مستحيل من غير ما الـ service تبقى stateless — وإزاي تشيل الـ state من Express و Laravel عملياً.',
    'When to grow the server and when to add servers, why horizontal scaling is impossible unless the service is stateless — and how to move state out of Express and Laravel in practice.',
  ),
  difficulty: 'beginner',
  minutes: 16,
  group: t('أساسيات الـ Scaling', 'Scaling fundamentals'),
  prerequisites: ['sd-basics-performance'],
  objectives: [
    t('تقارن vertical و horizontal scaling في التكلفة والحدود والـ availability', 'Compare vertical and horizontal scaling on cost, limits and availability'),
    t('تعرف أنواع الـ state اللي بتمنع الـ scaling وتشيلها', 'Identify the kinds of state that block scaling and remove them'),
    t('تنقل الـ sessions والـ uploads والـ in-memory caches لـ shared stores', 'Move sessions, uploads and in-memory caches to shared stores'),
    t('تعرف إمتى تعمل autoscaling وعلى أي metric', 'Know when to autoscale and on which metric'),
  ],
  sections: [
    sec('what', t('يعني إيه scaling؟', 'What is scaling?'), [
      p(
        "الـ **scalability** هي قدرة النظام إنه يستحمل حمل أكتر لما تضيف موارد — من غير ما تعيد تصميمه. فيه طريقتين: **vertical** (تكبّر الماكينة: CPU و RAM أكتر) و**horizontal** (تزود عدد الماكينات وتوزع الحمل عليهم). زي محل كشري زحمة: يا تجيب طباخ أسرع وحلة أكبر (vertical)، يا تفتح فروع وكاشيرات أكتر (horizontal).",
        "**Scalability** is a system’s ability to handle more load when you add resources — without redesigning it. There are two ways: **vertical** (a bigger machine: more CPU and RAM) and **horizontal** (more machines sharing the load). Like a busy koshary shop: hire a faster cook with a bigger pot (vertical), or open more counters and branches (horizontal).",
      ),
      diagram(t(`
        flowchart LR
          subgraph V["Vertical: ماكينة أكبر"]
            V1["4 vCPU / 8GB"] -->|"upgrade"| V2["32 vCPU / 128GB"]
          end
          subgraph H["Horizontal: ماكينات أكتر"]
            LB["Load Balancer"] --> H1["4 vCPU"]
            LB --> H2["4 vCPU"]
            LB --> H3["4 vCPU"]
          end
      `, `
        flowchart LR
          subgraph V["Vertical: bigger machine"]
            V1["4 vCPU / 8GB"] -->|"upgrade"| V2["32 vCPU / 128GB"]
          end
          subgraph H["Horizontal: more machines"]
            LB["Load Balancer"] --> H1["4 vCPU"]
            LB --> H2["4 vCPU"]
            LB --> H3["4 vCPU"]
          end
      `)),
    ]),
    sec('compare', t('المقارنة', 'The comparison'), [
      table(
        [t('الجانب', 'Aspect'), 'Vertical (scale up)', 'Horizontal (scale out)'],
        [t('السهولة', 'Simplicity'), t('مفيش تغيير في الكود', 'No code changes'), t('الـ app لازم يبقى stateless + load balancer', 'App must be stateless + a load balancer')],
        [t('الحد الأقصى', 'Ceiling'), t('أكبر instance موجودة (وغالية جداً)', 'The largest instance available (very expensive)'), t('عملياً مفيش حد للـ app tier', 'Practically unlimited for the app tier')],
        [t('الـ availability', 'Availability'), t('ماكينة واحدة = SPOF، والـ upgrade محتاج restart', 'One machine = SPOF; upgrades need a restart'), t('لو واحدة وقعت الباقي يكمل', 'If one dies the rest continue')],
        [t('التكلفة', 'Cost'), t('السعر بيزيد أسرع من الأداء في الأحجام الكبيرة', 'Price grows faster than performance at large sizes'), t('خطي تقريباً + تكلفة تشغيل أكتر', 'Roughly linear + more operational overhead')],
        [t('مناسب لـ', 'Good for'), t('Databases، بداية المشروع، حل سريع', 'Databases, early stage, quick fixes'), t('Web/API tiers، workers', 'Web/API tiers, workers')],
      ),
      tip(
        "الـ vertical scaling مش عيب. Stack Overflow اشتغل سنين على عدد قليل جداً من الـ servers الكبيرة. ابدأ vertical لحد ما توصل لحد السعر أو الـ availability، وخلي الـ app **جاهز** للـ horizontal من الأول.",
        "Vertical scaling is not shameful. Stack Overflow ran for years on very few large servers. Scale up until you hit a price or availability limit, but keep the app **ready** for horizontal scaling from day one.",
      ),
    ]),
    sec('stateless', t('الـ Stateless Services: شرط الـ horizontal scaling', 'Stateless services: the precondition for scaling out'), [
      p(
        "الـ service تبقى **stateless** لما أي instance يقدر يخدم أي request، لأن مفيش حاجة مهمة متخزنة في الـ memory أو الـ disk بتاع الـ instance نفسه. الـ state موجودة، بس **برا** — في DB أو Redis أو object storage. لو الـ user عمل login على server A والـ request الجاي راح server B ولقى نفسه logged out — يبقى الـ service دي stateful.",
        "A service is **stateless** when any instance can serve any request because nothing important lives in that instance’s memory or local disk. State still exists, but **outside** — in a DB, Redis or object storage. If a user logs in on server A, the next request hits server B and they are logged out — that service is stateful.",
      ),
      table(
        [t('نوع الـ state', 'Kind of state'), t('بيتخزن غلط فين', 'Wrong place'), t('مكانه الصح', 'Right place')],
        [t('Sessions', 'Sessions'), t('Memory الـ process (default في express-session)', 'Process memory (express-session default)'), t('Redis، أو JWT stateless', 'Redis, or stateless JWTs')],
        [t('الملفات المرفوعة', 'Uploaded files'), t('`./uploads` على الـ disk المحلي', '`./uploads` on local disk'), t('S3 / object storage', 'S3 / object storage')],
        [t('Cache', 'Cache'), t('`Map` في الـ memory', 'An in-memory `Map`'), t('Redis (أو local cache صغير بـ TTL قصير بوعي)', 'Redis (or a deliberate small local cache with short TTL)')],
        [t('WebSocket connections', 'WebSocket connections'), t('Server واحد فاكر مين متصل', 'One server remembers who is connected'), t('Redis Pub/Sub adapter بين الـ instances', 'A Redis Pub/Sub adapter between instances')],
        [t('Scheduled jobs', 'Scheduled jobs'), t('`setInterval` في كل instance', '`setInterval` in every instance'), t('Queue أو scheduler بـ lock', 'A queue or a scheduler with a lock')],
        [t('Rate-limit counters', 'Rate-limit counters'), t('Memory', 'Memory'), t('Redis (`INCR` + TTL)', 'Redis (`INCR` + TTL)')],
      ),
      code('typescript', `
        import express from 'express';
        import session from 'express-session';
        import { RedisStore } from 'connect-redis';
        import { createClient } from 'redis';

        const redis = createClient({ url: process.env.REDIS_URL });
        await redis.connect();

        const app = express();
        app.use(session({
          store: new RedisStore({ client: redis, prefix: 'sess:' }),
          secret: process.env.SESSION_SECRET!,
          resave: false,
          saveUninitialized: false,
          cookie: { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 86_400_000 },
        }));
      `, {
        title: t('Express: نقل الـ sessions لـ Redis', 'Express: moving sessions to Redis'),
        notes: [
          [11, 'من غير `store` الـ express-session بيستخدم MemoryStore — مش للـ production وبيكسر الـ scaling.', 'Without `store`, express-session uses MemoryStore — not for production and breaks scaling.'],
          [12, 'كل الـ instances لازم تستخدم نفس الـ secret عشان أي واحد يقدر يتحقق من الـ cookie.', 'Every instance must share the same secret so any of them can verify the cookie.'],
        ],
      }),
      code('ini', `
        # Laravel .env — every instance identical
        SESSION_DRIVER=redis
        CACHE_STORE=redis
        QUEUE_CONNECTION=redis
        FILESYSTEM_DISK=s3
        APP_KEY=base64:SAME_KEY_ON_ALL_INSTANCES
      `, {
        title: t('Laravel: نفس الفكرة في الـ config', 'Laravel: the same idea in config'),
        notes: [
          [2, 'الـ `file` session driver (الـ default القديم) بيخزن على disk الـ server → يكسر الـ scaling.', 'The `file` session driver stores on the server’s disk → breaks scaling.'],
          [5, 'الـ uploads على S3 عشان أي instance يقرا أي ملف.', 'Uploads on S3 so any instance can read any file.'],
          [6, 'الـ `APP_KEY` بيشفر الـ cookies — لازم يبقى واحد على كل الـ instances.', '`APP_KEY` encrypts cookies — it must be identical on every instance.'],
        ],
      }),
      warn(
        "الـ **sticky sessions** (الـ LB يبعت نفس الـ user لنفس الـ server) حل مؤقت مش حل حقيقي: لو الـ server وقع الـ user بيخسر الـ session، والحمل بيتوزع بشكل غير متساوي. استخدمها بس لو مجبر (مثلاً WebSockets legacy).",
        "**Sticky sessions** (the LB pins a user to one server) are a stopgap, not a fix: if that server dies the user loses the session, and load spreads unevenly. Use them only when forced (e.g. legacy WebSockets).",
      ),
    ]),
    sec('autoscaling', t('الـ Autoscaling', 'Autoscaling'), [
      p(
        "لما الـ service تبقى stateless، تقدر تخلي الـ platform يزود ويقلل الـ instances أوتوماتيك. السؤال المهم: **على أي metric؟** الـ CPU مناسب للـ CPU-bound services. للـ I/O-bound (أغلب الـ APIs بتاعتنا) الـ requests per instance أو الـ latency أدق. وللـ workers: **طول الـ queue**.",
        "Once stateless, the platform can add and remove instances automatically. The key question: **on which metric?** CPU suits CPU-bound services. For I/O-bound ones (most of our APIs) requests per instance or latency is more accurate. For workers: **queue length**.",
      ),
      code('yaml', `
        apiVersion: autoscaling/v2
        kind: HorizontalPodAutoscaler
        metadata:
          name: orders-api
        spec:
          scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: orders-api }
          minReplicas: 3
          maxReplicas: 30
          metrics:
            - type: Resource
              resource:
                name: cpu
                target: { type: Utilization, averageUtilization: 60 }
          behavior:
            scaleDown:
              stabilizationWindowSeconds: 300
      `, {
        title: t('Kubernetes HPA (التفاصيل في موديول الـ infra)', 'Kubernetes HPA (details in the infra module)'),
        notes: [
          [7, 'أقل حاجة 3 عشان الـ availability عبر 3 AZs — حتى لو الحمل قليل.', 'Minimum 3 for availability across three AZs — even when load is low.'],
          [13, '60% مش 90%: محتاج headroom لحد ما الـ pods الجديدة تقوم (ممكن تاخد دقيقة).', '60% not 90%: you need headroom while new pods start (can take a minute).'],
          [16, 'مانقللش بسرعة عشان مانعملش flapping (زود/قلل/زود).', 'Scale down slowly to avoid flapping (up/down/up).'],
        ],
      }),
      h('Scale out مش بيحل كل حاجة', 'Scaling out does not fix everything'),
      p(
        "لو الـ bottleneck في الـ database، زيادة الـ API instances بتزوّد المشكلة: connections أكتر على نفس الـ DB. لازم تعرف الـ bottleneck الأول ([[sd-basics-performance]])، وبعدين تعمل scale للطبقة الصح — الـ DB ليها أدواتها في [[scalability-database-scaling]].",
        "If the bottleneck is the database, adding API instances makes it worse: more connections against the same DB. Find the bottleneck first ([[sd-basics-performance]]), then scale the right tier — databases have their own tools in [[scalability-database-scaling]].",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "Cron أو `setInterval` جوه الـ API process: بعد الـ scale لـ 5 instances، الـ job بيشتغل 5 مرات (5 emails لنفس العميل).",
        "Cron or `setInterval` inside the API process: after scaling to five instances the job runs five times (five emails to the same customer).",
      ),
      mistake(
        "كل instance عنده connection pool بـ 20 connection، والـ autoscaler وصل 40 instance = 800 connection على PostgreSQL اللي حدها 200. حط PgBouncer أو احسب الـ pool size على الـ max replicas.",
        "Each instance has a pool of 20 connections; the autoscaler reaches 40 instances = 800 connections against a PostgreSQL limit of 200. Add PgBouncer or size pools for max replicas.",
      ),
      best(
        "اتبع **12-factor**: config من الـ env، processes stateless، logs على stdout، و graceful shutdown (كمّل الـ requests الحالية لما يجيلك SIGTERM). ده اللي بيخلي الـ scaling والـ deploy آمنين — وهنطبقه في [[infra]].",
        "Follow **12-factor**: config from env, stateless processes, logs to stdout, and graceful shutdown (finish in-flight requests on SIGTERM). That makes scaling and deploys safe — applied in [[infra]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه MemoryStore بتاع express-session بيكسر الـ horizontal scaling؟', 'Why does express-session’s MemoryStore break horizontal scaling?'),
      options: [t('عشان بطيء', 'It is slow'), t('عشان كل instance عنده sessions مختلفة في الـ memory بتاعته', 'Each instance holds different sessions in its own memory'), t('عشان مش آمن', 'It is insecure'), t('عشان مابيدعمش cookies', 'It does not support cookies')],
      answer: 1,
      explanation: t('الـ request التاني ممكن يروح instance تاني مالوش الـ session.', 'The next request may hit another instance that lacks the session.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنسب metric لعمل autoscaling لـ queue workers؟', 'The best autoscaling metric for queue workers?'),
      options: ['CPU', t('طول الـ queue / عمر أقدم message', 'Queue length / age of oldest message'), 'RAM', t('عدد الـ users', 'User count')],
      answer: 1,
      explanation: t('الـ workers ممكن يبقوا I/O-bound والـ CPU واطي والـ backlog بيكبر.', 'Workers may be I/O-bound with low CPU while the backlog grows.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي component غالباً بيتعمله vertical scaling الأول؟', 'Which component is usually scaled vertically first?'),
      options: [t('الـ API stateless', 'Stateless API'), t('الـ relational database', 'The relational database'), t('الـ CDN', 'The CDN'), t('الـ frontend', 'The frontend')],
      answer: 1,
      explanation: t('الـ DB stateful والـ horizontal بتاعها (sharding) معقد، فبنكبرها الأول.', 'The DB is stateful and scaling it out (sharding) is complex, so it is scaled up first.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('خلّي Express app جاهز للـ scale-out', 'Make an Express app ready to scale out'),
      difficulty: 'intermediate',
      requirements: [
        t('الـ app الحالي: MemoryStore sessions، multer بيحفظ في `./uploads`، `setInterval` بيبعت reminders، rate limiter in-memory', 'Current app: MemoryStore sessions, multer saving to `./uploads`, a `setInterval` sending reminders, an in-memory rate limiter'),
        t('اكتب قائمة بالتغييرات والـ code المهم لكل واحد', 'List the changes and the key code for each'),
      ],
      solution: {
        lang: 'typescript',
        code: `// 1) Sessions -> Redis (connect-redis RedisStore), shared SESSION_SECRET
app.use(session({ store: new RedisStore({ client: redis }), secret: process.env.SESSION_SECRET!, resave: false, saveUninitialized: false }));

// 2) Uploads -> S3 (multer memory storage, then PutObject) or pre-signed URLs
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
app.post('/avatar', upload.single('file'), async (req, res) => {
  const key = \`avatars/\${req.session.userId}/\${crypto.randomUUID()}\`;
  await s3.send(new PutObjectCommand({ Bucket: process.env.BUCKET, Key: key, Body: req.file!.buffer }));
  res.status(201).json({ key });
});

// 3) Reminders -> a separate worker with a repeatable BullMQ job (runs once, not per instance)
await reminderQueue.add('send-reminders', {}, { repeat: { pattern: '*/5 * * * *' }, jobId: 'reminders' });

// 4) Rate limit -> Redis-backed store
app.use(rateLimit({ windowMs: 60_000, limit: 100, store: new RedisStore({ sendCommand: (...a) => redis.sendCommand(a) }) }));

// 5) Graceful shutdown
process.on('SIGTERM', () => server.close(() => redis.quit().then(() => process.exit(0))));`,
      },
      explanation: t('كل state اتنقلت لـ store مشترك، والـ background work بقى في worker منفصل، والـ shutdown بقى آمن للـ rolling deploys.', 'Every piece of state moved to a shared store, background work moved to a separate worker, and shutdown is safe for rolling deploys.'),
    },
  ],
  interview: [
    {
      q: t('يعني إيه stateless service، وهل معناها إن النظام مافيهوش state؟', 'What is a stateless service, and does it mean the system has no state?'),
      a: t("لأ. معناها إن الـ instance نفسه مش شايل state محتاجها request جاي — أي instance يقدر يخدم أي request. الـ state موجودة بس في stores مشتركة (DB، Redis، S3). ده اللي بيسمح تزود وتشيل instances وتعمل rolling deploys من غير ما المستخدمين يحسوا.", "No. It means the instance itself holds no state that a future request needs — any instance can serve any request. State still exists in shared stores (DB, Redis, S3). That is what lets you add and remove instances and do rolling deploys unnoticed by users."),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الـ API بطيء والفريق عايز يزود الـ instances من 4 لـ 12. تقول إيه؟', 'The API is slow and the team wants to go from 4 to 12 instances. What do you say?'),
      a: t("أسأل الأول: الـ bottleneck فين؟ لو الـ CPU بتاع الـ API عالي، الزيادة هتفيد. لو الـ DB هي اللي عند 90% CPU أو الـ connections، الزيادة هتخليها أسوأ (connections أكتر وcontention). أبص على الـ traces: الوقت بيتصرف فين. ممكن الحل index أو cache أو read replica مش instances.", "First: where is the bottleneck? If API CPU is high, more instances help. If the DB is at 90% CPU or connection limits, more instances make it worse (more connections and contention). I check traces to see where time goes; the fix may be an index, a cache or a read replica, not more instances."),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['sd-basics-performance', 'scalability-load-balancing', 'scalability-database-scaling', 'infra', 'caching-messaging'],
  realWorld: [
    t('Heroku نشرت الـ Twelve-Factor App وبقى المرجع الأساسي لتصميم services قابلة للـ scale.', 'Heroku published the Twelve-Factor App, which became the reference for scalable service design.'),
    t('Stack Overflow بيخدم مليارات الـ page views بعدد قليل من الـ servers القوية — مثال إن الـ vertical scaling مع caching كويس بيروح بعيد.', 'Stack Overflow serves billions of page views on a handful of powerful servers — proof that vertical scaling plus good caching goes a long way.'),
  ],
};

export default lesson;
