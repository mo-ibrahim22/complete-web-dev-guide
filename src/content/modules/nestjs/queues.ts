import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('المعالجة غير المتزامنة والـ Queues', 'Async Processing & Queues');

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. BullMQ basics
  {
    id: 'nestjs-queues-bullmq',
    title: t('Background Jobs بـ BullMQ و Event Emitter', 'Background Jobs with BullMQ & the Event Emitter'),
    summary: t(
      'ليه الشغل البطيء لازم يخرج برّه الـ request، وإزاي تبني producers و processors بـ `@nestjs/bullmq` فوق Redis، وإمتى يكفيك `@nestjs/event-emitter`.',
      'Why slow work must leave the request path, how to build producers and processors with `@nestjs/bullmq` on Redis, and when `@nestjs/event-emitter` is enough.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: G,
    prerequisites: ['nestjs-advanced-email-files'],
    objectives: [
      t('تفهم مشكلة الشغل الـ synchronous البطيء والحل بالـ queues', 'Understand the problem of slow synchronous work and how queues solve it'),
      t('تفهم إزاي BullMQ بيستخدم Redis داخلياً (lists, sorted sets, locks)', 'Understand how BullMQ uses Redis internally (lists, sorted sets, locks)'),
      t('تكتب producer و processor لإرسال الإيميلات', 'Write a producer and processor for sending email'),
      t('تفرّق بين in-process events و durable queue jobs', 'Distinguish in-process events from durable queue jobs'),
    ],
    sections: [
      sec('problem', t('المشكلة: الـ request مش مكان للشغل التقيل', 'The problem: the request is no place for heavy work'), [
        p(
          "تخيل كاشير في مطعم بياخد الأوردر ويقف يطبخه بنفسه قبل ما ياخد الأوردر اللي بعده — الطابور هيبقى كارثة. الصح إنه ياخد الأوردر، يديك رقم، ويبعته للمطبخ. الـ queue هي المطبخ: الـ API (الكاشير) بيحط **job** في Redis ويرجع `202 Accepted` فوراً، والـ **worker** (المطبخ) بيشتغل عليه في الخلفية.",
          "Picture a restaurant cashier who takes an order and then cooks it before serving the next customer — the line explodes. The right way: take the order, hand out a ticket, send it to the kitchen. A queue is the kitchen: the API (cashier) pushes a **job** into Redis and returns `202 Accepted` immediately, and a **worker** (kitchen) processes it in the background.",
        ),
        ul(
          ['إرسال إيميلات و SMS و push notifications', 'Sending email, SMS and push notifications'],
          ['معالجة الصور والفيديو (resize, transcode)', 'Image and video processing (resize, transcode)'],
          ['توليد تقارير PDF و exports كبيرة', 'Generating PDF reports and large exports'],
          ['مزامنة مع APIs خارجية بطيئة أو بيعملوا rate-limit', 'Syncing with slow or rate-limited third-party APIs'],
          ['أي حاجة محتاجة retry لو فشلت', 'Anything that needs a retry on failure'],
        ),
        diagram(`
          sequenceDiagram
            participant C as Client
            participant API as Nest API - producer
            participant R as Redis - BullMQ
            participant W as Worker - processor
            participant S as SMTP
            C->>API: POST /auth/register
            API->>R: queue.add welcome job
            API-->>C: 201 Created - fast
            W->>R: fetch next job - BRPOPLPUSH style + lock
            W->>S: sendMail
            S-->>W: 250 OK
            W->>R: mark completed
        `, t('الـ request بيخلص قبل ما الإيميل يتبعت', 'The request finishes before the email is sent')),
      ]),
      sec('internals', t('BullMQ من جوه', 'How BullMQ works internally'), [
        p(
          "BullMQ بيخزن كل حاجة في Redis بـ keys زي `bull:email:wait` (list للـ jobs المستنية)، `bull:email:delayed` و `bull:email:prioritized` (sorted sets)، `bull:email:active`، و hash لكل job فيه الـ data والـ attempts. كل نقلة بين state وتانية بتتعمل بـ **Lua script** atomically. الـ worker بياخد **lock** على الـ job ويجدده كل شوية؛ لو الـ worker مات، الـ lock بينتهي والـ job بيتعلم **stalled** ويرجع للـ wait — كده مفيش job بيضيع.",
          "BullMQ stores everything in Redis under keys like `bull:email:wait` (list of waiting jobs), `bull:email:delayed` and `bull:email:prioritized` (sorted sets), `bull:email:active`, and a hash per job with its data and attempts. Every state transition runs atomically in a **Lua script**. A worker takes a **lock** on a job and renews it; if the worker dies, the lock expires, the job is marked **stalled** and moved back to wait — no job is lost.",
        ),
        diagram(`
          stateDiagram-v2
            [*] --> waiting: add
            [*] --> delayed: add with delay
            [*] --> prioritized: add with priority
            delayed --> waiting: delay elapsed
            prioritized --> active
            waiting --> active: worker picks
            active --> completed: success
            active --> failed: error and no attempts left
            active --> delayed: error, retry with backoff
            active --> waiting: stalled - lock expired
            completed --> [*]
            failed --> [*]
        `, t('دورة حياة الـ job في BullMQ', 'BullMQ job lifecycle')),
        info(
          "الضمان هنا **at-least-once**: الـ job ممكن يتنفذ أكتر من مرة (worker مات بعد ما بعت الإيميل وقبل ما يعلم completed). عشان كده الـ processor لازم يكون **idempotent**.",
          "The guarantee is **at-least-once**: a job can run more than once (the worker died after sending the email but before marking it completed). Therefore processors must be **idempotent**.",
        ),
      ]),
      sec('setup', t('الـ Setup والـ Producer', 'Setup and the producer'), [
        code('bash', `npm i @nestjs/bullmq bullmq`),
        code('typescript', `
          // app.module.ts
          import { BullModule } from '@nestjs/bullmq';

          @Module({
            imports: [
              BullModule.forRootAsync({
                inject: [ConfigService],
                useFactory: (cfg: ConfigService) => ({
                  connection: { url: cfg.getOrThrow('REDIS_URL') },
                  prefix: 'shop',
                  defaultJobOptions: {
                    attempts: 3,
                    backoff: { type: 'exponential', delay: 1000 },
                    removeOnComplete: { age: 3600, count: 1000 },
                    removeOnFail: { age: 7 * 24 * 3600 },
                  },
                }),
              }),
              MailModule,
            ],
          })
          export class AppModule {}

          // mail.module.ts
          @Module({
            imports: [BullModule.registerQueue({ name: 'mail' })],
            providers: [MailProducer, MailProcessor, MailService],
            exports: [MailProducer],
          })
          export class MailModule {}
        `, {
          notes: [
            [9, 'connection واحد مشترك؛ BullMQ بيعمل duplicate للـ blocking connections لوحده.', 'One shared connection config; BullMQ duplicates blocking connections itself.'],
            [15, 'من غير `removeOnComplete` الـ Redis هيتملي بملايين الـ jobs القديمة.', 'Without `removeOnComplete` Redis fills up with millions of old jobs.'],
            [26, 'كل queue بتتسجل في الـ module اللي بيستخدمها.', 'Each queue is registered in the module that uses it.'],
          ],
        }),
        code('typescript', `
          // mail.producer.ts
          import { InjectQueue } from '@nestjs/bullmq';
          import { Queue } from 'bullmq';

          export type MailJob =
            | { type: 'welcome'; userId: string }
            | { type: 'reset-password'; userId: string; token: string };

          @Injectable()
          export class MailProducer {
            constructor(@InjectQueue('mail') private readonly queue: Queue<MailJob>) {}

            welcome(userId: string) {
              return this.queue.add('welcome', { type: 'welcome', userId }, { jobId: \`welcome:\${userId}\` });
            }

            resetPassword(userId: string, token: string) {
              return this.queue.add('reset-password', { type: 'reset-password', userId, token }, { priority: 1 });
            }
          }
        `, {
          notes: [
            [5, 'discriminated union = type safety بين الـ producer والـ processor.', 'A discriminated union gives type safety between producer and processor.'],
            [14, '`jobId` ثابت = deduplication: لو اتضاف مرتين مش هيتكرر.', 'A fixed `jobId` deduplicates: adding twice does not create two jobs.'],
            [18, 'reset password أولوية أعلى (1 = الأعلى).', 'Password reset gets higher priority (1 = highest).'],
          ],
        }),
      ]),
      sec('processor', t('الـ Processor (Worker)', 'The processor (worker)'), [
        code('typescript', `
          import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
          import { Job } from 'bullmq';

          @Processor('mail', { concurrency: 10, limiter: { max: 50, duration: 1000 } })
          export class MailProcessor extends WorkerHost {
            private readonly logger = new Logger(MailProcessor.name);

            constructor(private readonly mail: MailService, private readonly users: UsersService) {
              super();
            }

            async process(job: Job<MailJob>): Promise<void> {
              const user = await this.users.findById(job.data.userId);
              switch (job.data.type) {
                case 'welcome':
                  await this.mail.send(user.email, 'Welcome!', 'welcome', { name: user.name });
                  break;
                case 'reset-password':
                  await this.mail.send(user.email, 'Reset your password', 'reset', { token: job.data.token });
                  break;
              }
            }

            @OnWorkerEvent('failed')
            onFailed(job: Job, err: Error) {
              this.logger.warn(\`Job \${job.id} failed (attempt \${job.attemptsMade}): \${err.message}\`);
            }
          }
        `, {
          notes: [
            [4, '`concurrency` = كام job في نفس الوقت في الـ worker ده. `limiter` = 50 job في الثانية كحد أقصى (SMTP provider limit).', '`concurrency` = jobs processed simultaneously by this worker. `limiter` = at most 50 jobs/second (SMTP provider limit).'],
            [5, 'في `@nestjs/bullmq` بتورث `WorkerHost` وتعمل implement لـ `process` واحدة — مش decorator لكل job name زي Bull القديم.', 'In `@nestjs/bullmq` you extend `WorkerHost` and implement a single `process` — not one decorator per job name like legacy Bull.'],
            [12, 'لو رميت error، BullMQ بيعمل retry حسب الـ attempts والـ backoff.', 'Throwing triggers a retry according to attempts and backoff.'],
          ],
          output: `
            [Nest] WARN [MailProcessor] Job 17 failed (attempt 1): connect ETIMEDOUT
            [Nest] WARN [MailProcessor] Job 17 failed (attempt 2): connect ETIMEDOUT
            (attempt 3 succeeds)
          `,
        }),
        tip(
          "شغّل الـ workers في process منفصل عن الـ API (نفس الكود، entrypoint مختلف `worker.ts` بيعمل `NestFactory.createApplicationContext(WorkerModule)`). كده الـ image processing التقيل مش هيبطّأ الـ HTTP.",
          "Run workers in a separate process from the API (same codebase, different `worker.ts` entrypoint using `NestFactory.createApplicationContext(WorkerModule)`). Heavy image processing then never slows down HTTP.",
        ),
        version('`@nestjs/bullmq` هو الـ recommended؛ `@nestjs/bull` (Bull v3) في maintenance mode.', '`@nestjs/bullmq` is recommended; `@nestjs/bull` (Bull v3) is in maintenance mode.'),
      ]),
      sec('events', t('Event-based processing بـ @nestjs/event-emitter', 'Event-based processing with @nestjs/event-emitter'), [
        p(
          "مش كل حاجة محتاجة Redis. لو عايز تفصل الـ modules عن بعض جوه نفس الـ process — مثلاً `OrdersService` ميعرفش حاجة عن الـ `LoyaltyService` — استخدم domain events بـ `EventEmitter2`. بس خلي بالك: لو الـ process وقع، الـ event راح. مفيش retry ولا persistence.",
          "Not everything needs Redis. To decouple modules within one process — e.g. `OrdersService` knowing nothing about `LoyaltyService` — use domain events with `EventEmitter2`. Beware: if the process crashes the event is gone. No retries, no persistence.",
        ),
        code('typescript', `
          // app.module.ts → imports: [EventEmitterModule.forRoot({ wildcard: true })]
          export class OrderPlacedEvent {
            constructor(public readonly orderId: string, public readonly userId: string, public readonly total: number) {}
          }

          @Injectable()
          export class OrdersService {
            constructor(private readonly events: EventEmitter2) {}
            async place(dto: PlaceOrderDto) {
              const order = await this.repo.save(dto);
              this.events.emit('order.placed', new OrderPlacedEvent(order.id, order.userId, order.total));
              return order;
            }
          }

          @Injectable()
          export class LoyaltyListener {
            @OnEvent('order.placed', { async: true })
            async award(e: OrderPlacedEvent) {
              await this.points.add(e.userId, Math.floor(e.total / 10));
            }
          }

          @Injectable()
          export class NotificationsListener {
            constructor(private readonly mail: MailProducer) {}
            @OnEvent('order.placed')
            enqueue(e: OrderPlacedEvent) {
              return this.mail.orderConfirmation(e.orderId); // bridge to a durable queue
            }
          }
        `, {
          notes: [
            [12, 'الـ OrdersService مش عارف مين بيسمع — Open/Closed principle.', 'OrdersService does not know who listens — Open/Closed principle.'],
            [19, '`async: true` بيخلي الـ listener ميعطّلش الـ emit.', '`async: true` makes the listener not block the emitter.'],
            [30, 'نمط مهم: الـ event الـ in-process بيحط job في queue durable للشغل اللي لازم يحصل.', 'Key pattern: the in-process event enqueues a durable job for work that must happen.'],
          ],
        }),
        table(
          [t('المعيار', 'Criterion'), 'EventEmitter2', 'BullMQ'],
          [t('التخزين', 'Storage'), t('memory', 'Memory'), 'Redis'],
          [t('لو الـ process وقع', 'Process crash'), t('الـ event ضاع', 'Event lost'), t('الـ job باقي', 'Job survives')],
          [t('Retries', 'Retries'), t('لأ', 'No'), t('أيوه + backoff', 'Yes + backoff')],
          [t('عبر أكتر من instance', 'Across instances'), t('لأ', 'No'), t('أيوه', 'Yes')],
          [t('الاستخدام', 'Use'), t('decoupling جوه الـ monolith', 'Decoupling inside a monolith'), t('شغل لازم يحصل أكيد', 'Work that must happen')],
        ),
      ]),
      sec('mistakes', t('أخطاء شائعة', 'Common mistakes'), [
        mistake(
          "إنك تحط الـ entity كلها في الـ job data (`queue.add('x', { user })`). الـ data بتتعمل serialize لـ JSON في Redis؛ الـ Date بيبقى string، والـ data ممكن تبقى قديمة لما الـ job يشتغل. حط الـ ID بس واقرا الـ data الطازة في الـ processor.",
          "Putting whole entities in job data (`queue.add('x', { user })`). Data is serialised to JSON in Redis; Dates become strings and data may be stale when the job runs. Store IDs and load fresh data in the processor.",
        ),
        mistake(
          "إنك تحط job في الـ queue جوه DB transaction قبل الـ commit — الـ worker ممكن يشتغل قبل الـ commit ومش هيلاقي الـ row. ضيف الـ job بعد الـ commit، أو استخدم **transactional outbox**.",
          "Enqueuing inside a DB transaction before commit — the worker may run before commit and not find the row. Enqueue after commit, or use a **transactional outbox**.",
        ),
        best(
          "اعمل الـ processor idempotent: مثلاً خزّن `welcomeEmailSentAt` على الـ user واتجاهل الـ job لو موجود.",
          "Make processors idempotent: e.g. store `welcomeEmailSentAt` on the user and skip the job if it is set.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('BullMQ بيضمن إيه بالنسبة لتنفيذ الـ job؟', 'What execution guarantee does BullMQ give?'),
        options: [t('exactly-once', 'Exactly-once'), t('at-least-once', 'At-least-once'), t('at-most-once', 'At-most-once'), t('ولا حاجة', 'None')],
        answer: 1,
        explanation: t('stalled jobs بترجع تتنفذ، فلازم idempotency.', 'Stalled jobs are re-run, so idempotency is required.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في `@nestjs/bullmq` الـ processor بيعمل إيه؟', 'In `@nestjs/bullmq`, how is a processor written?'),
        options: [t('`@Process(\"name\")` على كل method', '`@Process(\"name\")` on each method'), t('بيورث `WorkerHost` ويعمل implement لـ `process()`', 'Extends `WorkerHost` and implements `process()`'), t('بيعمل implement لـ `CanActivate`', 'Implements `CanActivate`'), t('function عادية', 'A plain function')],
        answer: 1,
        explanation: t('`@Process` كان في `@nestjs/bull` القديم.', '`@Process` belonged to legacy `@nestjs/bull`.'),
        difficulty: 'beginner',
      },
      {
        q: t('إمتى تستخدم EventEmitter بدل BullMQ؟', 'When use EventEmitter instead of BullMQ?'),
        options: [t('لما الشغل لازم يحصل أكيد', 'When the work must definitely happen'), t('لـ decoupling بسيط جوه نفس الـ process والفقد مقبول', 'For lightweight in-process decoupling where loss is acceptable'), t('لإرسال إيميلات', 'Sending email'), t('أبداً', 'Never')],
        answer: 1,
        explanation: t('مفيش persistence ولا retries.', 'No persistence or retries.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`jobId` ثابت بيعمل إيه؟', 'What does a fixed `jobId` do?'),
        options: [t('بيسرّع الـ job', 'Speeds it up'), t('deduplication', 'Deduplication'), t('بيدي أولوية', 'Gives priority'), t('بيعمل delay', 'Delays it')],
        answer: 1,
        explanation: t('BullMQ مش هيضيف job تاني بنفس الـ ID طالما الأول موجود.', 'BullMQ will not add another job with the same ID while the first exists.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Welcome email idempotent', 'Idempotent welcome email'),
        difficulty: 'intermediate',
        requirements: [
          t('`register()` يضيف job بعد ما الـ user يتحفظ', '`register()` enqueues a job after the user is saved'),
          t('الـ processor ميبعتش الإيميل مرتين حتى لو الـ job اتنفذ مرتين', 'The processor never sends twice even if the job runs twice'),
        ],
        hints: [t('استخدم update مشروط: `UPDATE users SET welcome_sent_at = now() WHERE id = ? AND welcome_sent_at IS NULL`', 'Use a conditional update: `UPDATE users SET welcome_sent_at = now() WHERE id = ? AND welcome_sent_at IS NULL`')],
        solution: {
          lang: 'typescript',
          code: `async process(job: Job<{ userId: string }>) {
  const res = await this.users.createQueryBuilder()
    .update().set({ welcomeSentAt: () => 'now()' })
    .where('id = :id AND welcome_sent_at IS NULL', { id: job.data.userId })
    .execute();
  if (res.affected === 0) return; // already sent
  try {
    const user = await this.users.findOneByOrFail({ id: job.data.userId });
    await this.mail.send(user.email, 'Welcome!', 'welcome', { name: user.name });
  } catch (e) {
    await this.users.update(job.data.userId, { welcomeSentAt: null }); // allow retry
    throw e;
  }
}`,
        },
        explanation: t('الـ claim الـ atomic بيمنع التكرار، والـ rollback اليدوي بيسمح بالـ retry لو الإرسال فشل.', 'The atomic claim prevents duplicates; the manual rollback allows a retry if sending fails.'),
      },
    ],
    interview: [
      {
        q: t('اشرح إزاي BullMQ بيمنع ضياع الـ jobs لو الـ worker وقع.', 'Explain how BullMQ avoids losing jobs when a worker crashes.'),
        a: t(
          'الـ worker بياخد lock على الـ job بـ TTL وبيجدده. لو مات الـ lock بينتهي، والـ stalled-checker بيرجّع الـ job للـ wait (لحد `maxStalledCount`). النتيجة at-least-once، فالـ processor لازم يكون idempotent.',
          'The worker holds a lock with a TTL and renews it. If it dies, the lock expires and the stalled checker moves the job back to wait (up to `maxStalledCount`). That gives at-least-once delivery, so processors must be idempotent.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه نشغل الـ workers في process منفصل؟', 'Why run workers in a separate process?'),
        a: t('عشان الشغل الـ CPU-heavy ميعملش block للـ event loop بتاع الـ API، وعشان نعمل scale للـ workers لوحدهم على حسب طول الـ queue.', 'So CPU-heavy work does not block the API event loop, and so workers scale independently based on queue depth.'),
        level: 'mid',
        kind: 'system-design',
      },
      {
        q: t('إيه مشكلة إضافة job جوه transaction؟', 'What is wrong with enqueuing inside a transaction?'),
        a: t('الـ worker ممكن يقرا قبل الـ commit، أو الـ transaction تعمل rollback والـ job اتبعت. الحل: enqueue بعد الـ commit أو outbox table بيقراها relay.', 'The worker may read before commit, or the transaction may roll back after the job was sent. Fix: enqueue after commit or use an outbox table drained by a relay.'),
        level: 'advanced',
        kind: 'debugging',
      },
    ],
    related: ['nestjs-queues-reliability', 'nestjs-advanced-email-files', 'nestjs-vs-queues', 'caching-messaging'],
    realWorld: [
      t('Shopify بيبعت كل الـ webhooks والإيميلات من background jobs.', 'Shopify sends all webhooks and emails from background jobs.'),
      t('تطبيقات التوصيل بتحسب الـ ETA وتبعت الـ notifications من queues.', 'Delivery apps compute ETAs and send notifications from queues.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2. Reliability: retries, DLQ, priorities, delays, file processing
  {
    id: 'nestjs-queues-reliability',
    title: t('Retries و DLQ و Priorities و Delays ومعالجة الملفات', 'Retries, DLQ, Priorities, Delays & File Processing'),
    summary: t(
      'خلّي الـ queues بتاعتك تستحمل الفشل: backoff، أخطاء مش قابلة للـ retry، dead-letter queue، أولويات، jobs مؤجلة ومتكررة، وpipeline لمعالجة الملفات المرفوعة.',
      'Make queues resilient: backoff, non-retryable errors, a dead-letter queue, priorities, delayed and repeatable jobs, and a pipeline for processing uploaded files.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: G,
    prerequisites: ['nestjs-queues-bullmq'],
    objectives: [
      t('تختار استراتيجية retry و backoff مناسبة', 'Choose an appropriate retry and backoff strategy'),
      t('تفرّق بين transient و permanent errors بـ `UnrecoverableError`', 'Distinguish transient from permanent errors with `UnrecoverableError`'),
      t('تبني DLQ وتعمل replay للـ jobs الفاشلة', 'Build a DLQ and replay failed jobs'),
      t('تستخدم priorities و delays و job schedulers و flows', 'Use priorities, delays, job schedulers and flows'),
    ],
    sections: [
      sec('retries', t('Retries و Backoff', 'Retries and backoff'), [
        p(
          "مش كل فشل زي بعضه. SMTP عمل timeout؟ ده **transient** — جرّب تاني بعد شوية. الإيميل مكتوب غلط؟ ده **permanent** — مهما تعيد مش هينفع. الـ **exponential backoff** بيزوّد المدة بين المحاولات (1s, 2s, 4s, 8s...) عشان متضربش service واقعة أصلاً.",
          "Not all failures are equal. An SMTP timeout is **transient** — retry later. A malformed email address is **permanent** — no number of retries helps. **Exponential backoff** grows the wait between attempts (1s, 2s, 4s, 8s...) so you do not hammer a service that is already down.",
        ),
        code('typescript', `
          import { UnrecoverableError } from 'bullmq';

          await this.queue.add('charge', { orderId }, {
            attempts: 6,
            backoff: { type: 'exponential', delay: 2_000, jitter: 0.5 },
          });

          // processor
          async process(job: Job<{ orderId: string }>) {
            const order = await this.orders.find(job.data.orderId);
            if (!order) throw new UnrecoverableError(\`Order \${job.data.orderId} not found\`);
            try {
              await this.gateway.charge(order);
            } catch (e) {
              if (e instanceof CardDeclinedError) throw new UnrecoverableError(e.message);
              throw e; // network / 5xx → retry with backoff
            }
          }
        `, {
          notes: [
            [5, '`jitter` بيوزع الـ retries عشوائياً عشان آلاف الـ jobs متعملش retry في نفس اللحظة (thundering herd).', '`jitter` randomises retries so thousands of jobs do not retry at the same instant (thundering herd).'],
            [11, '`UnrecoverableError` = روح على failed فوراً من غير retries.', '`UnrecoverableError` = move to failed immediately with no retries.'],
            [16, 'أي error تاني بيعمل retry عادي.', 'Any other error retries normally.'],
          ],
        }),
        table(
          [t('الاستراتيجية', 'Strategy'), t('المدد', 'Delays'), t('مناسبة لـ', 'Good for')],
          ['fixed 5s', '5s, 5s, 5s', t('rate limits معروفة', 'Known rate limits')],
          ['exponential 1s', '1s, 2s, 4s, 8s, 16s', t('أغلب الـ network failures', 'Most network failures')],
          ['exponential + jitter', '~0.7s, ~1.6s, ~3.1s…', t('آلاف الـ jobs بتفشل مع بعض', 'Many jobs failing together')],
          [t('custom backoffStrategy', 'custom backoffStrategy'), t('على حسب الـ error', 'Based on the error'), t('احترام `Retry-After` header', 'Honour a `Retry-After` header')],
        ),
      ]),
      sec('dlq', t('Dead-Letter Queue', 'Dead-letter queue'), [
        p(
          "BullMQ معندوش DLQ built-in زي RabbitMQ؛ الـ jobs الفاشلة بتفضل في الـ `failed` set. بس في الواقع عايز مكان واحد تبص فيه على كل اللي فشل نهائياً، تعمل alert، وتعمل **replay** بعد ما تصلح الـ bug. هنبني DLQ queue منفصلة.",
          "BullMQ has no built-in DLQ like RabbitMQ; failed jobs remain in the `failed` set. In practice you want one place to inspect permanently failed work, alert on it, and **replay** after fixing the bug. We build a separate DLQ queue.",
        ),
        code('typescript', `
          @Processor('mail')
          export class MailProcessor extends WorkerHost {
            constructor(@InjectQueue('mail-dlq') private readonly dlq: Queue, private readonly mail: MailService) {
              super();
            }

            async process(job: Job<MailJob>) { /* ... */ }

            @OnWorkerEvent('failed')
            async toDlq(job: Job<MailJob> | undefined, err: Error) {
              if (!job) return;
              const exhausted = job.attemptsMade >= (job.opts.attempts ?? 1);
              const unrecoverable = err.name === 'UnrecoverableError';
              if (exhausted || unrecoverable) {
                await this.dlq.add(job.name, {
                  original: job.data,
                  queue: 'mail',
                  jobId: job.id,
                  error: err.message,
                  stack: err.stack,
                  failedAt: new Date().toISOString(),
                });
                this.metrics.dlqCounter.inc({ queue: 'mail' });
              }
            }
          }

          // admin endpoint to replay
          @Post('admin/dlq/:id/replay')
          async replay(@Param('id') id: string) {
            const dead = await this.dlq.getJob(id);
            if (!dead) throw new NotFoundException();
            await this.mailQueue.add(dead.name, dead.data.original);
            await dead.remove();
          }
        `, {
          notes: [
            [12, 'الـ `failed` event بيتنده بعد كل محاولة فاشلة، فلازم نشيك إن المحاولات خلصت.', 'The `failed` event fires after every failed attempt, so check that attempts are exhausted.'],
            [15, 'بنحفظ الـ error والـ stack عشان الـ debugging.', 'Store the error and stack for debugging.'],
            [23, 'metric → alert في Grafana لو الـ DLQ بيزيد.', 'A metric → Grafana alert when the DLQ grows.'],
            [31, 'الـ replay بيرجع الـ job للـ queue الأصلية بعد الإصلاح.', 'Replay sends the job back to the original queue after the fix.'],
          ],
        }),
        diagram(`
          flowchart LR
            P["Producer"] --> Q["mail queue"]
            Q --> W["MailProcessor"]
            W -- "success" --> C["completed"]
            W -- "transient error" --> B["delayed - backoff"]
            B --> Q
            W -- "attempts exhausted or UnrecoverableError" --> D["mail-dlq"]
            D --> A["Alert + Admin UI"]
            A -- "replay after fix" --> Q
        `),
      ]),
      sec('priority-delay', t('Priorities و Delays و Job Schedulers', 'Priorities, delays and job schedulers'), [
        code('typescript', `
          // 1 = highest priority. Lower number runs first.
          await queue.add('otp-sms', data, { priority: 1 });
          await queue.add('newsletter', data, { priority: 10 });

          // delayed: send cart-abandonment email after 2 hours
          await queue.add('cart-reminder', { cartId }, { delay: 2 * 60 * 60 * 1000, jobId: \`cart:\${cartId}\` });
          // cancel if user checks out
          await (await queue.getJob(\`cart:\${cartId}\`))?.remove();

          // repeatable: job scheduler (BullMQ 5.16+), safe across replicas
          await queue.upsertJobScheduler(
            'daily-sales-report',
            { pattern: '0 6 * * *', tz: 'Africa/Cairo' },
            { name: 'sales-report', data: { format: 'pdf' } },
          );
        `, {
          notes: [
            [2, 'الأولوية الأعلى = رقم أقل. OTP أهم من newsletter.', 'Higher priority = lower number. OTPs beat newsletters.'],
            [6, 'job مؤجل بـ ID معروف عشان نقدر نلغيه.', 'A delayed job with a known ID so it can be cancelled.'],
            [11, '`upsertJobScheduler` بيتخزن مرة في Redis — مفيش تكرار مع replicas كتير، عكس `@Cron`.', '`upsertJobScheduler` is stored once in Redis — no duplicates across replicas, unlike `@Cron`.'],
          ],
        }),
        warn(
          "الـ priorities ليها تكلفة: الـ prioritized jobs في sorted set فالإضافة O(log n). لو عندك نوعين traffic مختلفين جداً، أحسن تعمل **queues منفصلة** بـ workers منفصلين (critical vs bulk) بدل priority في queue واحدة.",
          "Priorities have a cost: prioritized jobs live in a sorted set so inserts are O(log n). For very different traffic classes, prefer **separate queues** with separate workers (critical vs bulk) over priorities in one queue.",
        ),
        version('BullMQ 5.16+: `upsertJobScheduler` بدل `repeat` option القديم.', 'BullMQ 5.16+: `upsertJobScheduler` replaces the legacy `repeat` option.'),
      ]),
      sec('files', t('عملي: Pipeline لمعالجة الملفات المرفوعة', 'Practical: an uploaded-file processing pipeline'), [
        p(
          "الـ user رفع صورة منتج. محتاجين: virus scan، بعدين 3 مقاسات thumbnails بالتوازي، وبعد ما كلهم يخلصوا نعلّم الـ product إن الصور جاهزة. ده **flow**: parent job بيستنى children.",
          "A user uploaded a product image. We need: a virus scan, then three thumbnail sizes in parallel, and once all are done mark the product images as ready. That is a **flow**: a parent job waiting on children.",
        ),
        diagram(`
          flowchart TD
            U["POST /products/:id/images"] --> S3["Stored in S3 - status: processing"]
            S3 --> F["FlowProducer.add"]
            F --> SC["scan job"]
            SC --> T1["resize 1600"]
            SC --> T2["resize 800"]
            SC --> T3["resize 200"]
            T1 --> PA["finalize parent job"]
            T2 --> PA
            T3 --> PA
            PA --> DB["status: ready + emit image.ready"]
        `),
        code('typescript', `
          // media.module.ts
          @Module({
            imports: [
              BullModule.registerQueue({ name: 'media' }, { name: 'media-finalize' }),
              BullModule.registerFlowProducer({ name: 'media-flow' }),
            ],
            providers: [MediaService, ResizeProcessor, FinalizeProcessor],
          })
          export class MediaModule {}

          // media.service.ts
          @Injectable()
          export class MediaService {
            constructor(@InjectFlowProducer('media-flow') private readonly flow: FlowProducer) {}

            async process(imageId: string, key: string) {
              await this.flow.add({
                name: 'finalize',
                queueName: 'media-finalize',
                data: { imageId },
                children: [1600, 800, 200].map((width) => ({
                  name: 'resize',
                  queueName: 'media',
                  data: { imageId, key, width },
                  opts: { attempts: 3, backoff: { type: 'exponential', delay: 3000 } },
                })),
              });
            }
          }

          // resize.processor.ts
          @Processor('media', { concurrency: 2 })
          export class ResizeProcessor extends WorkerHost {
            async process(job: Job<{ imageId: string; key: string; width: number }>) {
              const input = await this.s3.getBuffer(job.data.key);
              await job.updateProgress(30);
              const out = await sharp(input).resize({ width: job.data.width }).webp({ quality: 80 }).toBuffer();
              const outKey = job.data.key.replace(/\\.\\w+$/, \`_\${job.data.width}.webp\`);
              await this.s3.put(outKey, out, 'image/webp');
              return { width: job.data.width, key: outKey };
            }
          }

          // finalize.processor.ts
          @Processor('media-finalize')
          export class FinalizeProcessor extends WorkerHost {
            async process(job: Job<{ imageId: string }>) {
              const variants = Object.values(await job.getChildrenValues());
              await this.images.update(job.data.imageId, { status: 'ready', variants });
              this.events.emit('image.ready', { imageId: job.data.imageId });
            }
          }
        `, {
          notes: [
            [5, 'الـ FlowProducer بيضيف parent و children في transaction واحدة في Redis.', 'FlowProducer adds parent and children atomically in Redis.'],
            [21, 'الـ children بيشتغلوا بالتوازي؛ الـ parent بيستنى لحد ما كلهم يخلصوا.', 'Children run in parallel; the parent waits until all complete.'],
            [32, 'concurrency قليلة لأن sharp بيستهلك CPU و memory.', 'Low concurrency because sharp is CPU and memory heavy.'],
            [35, '`updateProgress` بيبان في Bull Board ويقدر الـ frontend يعرضه.', '`updateProgress` shows in Bull Board and can be surfaced to the frontend.'],
            [47, '`getChildrenValues` بيرجع الـ return values بتاعة الـ children.', '`getChildrenValues` returns the children’s return values.'],
          ],
        }),
        tip(
          "ركّب **Bull Board** (`@bull-board/nestjs`) على `/admin/queues` ورا auth — هتشوف الـ waiting/active/failed وتعمل retry بضغطة.",
          "Mount **Bull Board** (`@bull-board/nestjs`) at `/admin/queues` behind auth — see waiting/active/failed jobs and retry with a click.",
        ),
      ]),
      sec('practices', t('أفضل ممارسات', 'Best practices'), [
        best("حط **timeout** للشغل الخارجي جوه الـ processor (AbortSignal) — job معلّق للأبد بيحجز concurrency slot.", "Put a **timeout** on external calls inside processors (AbortSignal) — a job hanging forever holds a concurrency slot."),
        best("راقب: طول الـ wait queue، معدل الفشل، عمر أقدم job، وحجم الـ DLQ. دول الـ 4 golden signals بتوع الـ queues.", "Monitor wait-queue length, failure rate, oldest job age and DLQ size — the four golden signals of queues."),
        best("استخدم Redis بـ `maxmemory-policy noeviction` — لو Redis عمل evict لـ keys الـ BullMQ الـ jobs هتضيع بصمت.", "Run Redis with `maxmemory-policy noeviction` — if Redis evicts BullMQ keys, jobs silently disappear."),
        mistake("`attempts: 100` من غير backoff = بتعمل DDoS لنفسك على الـ service الواقعة.", "`attempts: 100` without backoff = you DDoS the downstream service that is already failing."),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي بيحصل لما الـ processor يرمي `UnrecoverableError`؟', 'What happens when a processor throws `UnrecoverableError`?'),
        options: [t('retry فوراً', 'Immediate retry'), t('الـ job يروح failed من غير retries', 'Job goes to failed with no retries'), t('الـ worker يقفل', 'Worker stops'), t('الـ job يتمسح', 'Job is deleted')],
        answer: 1,
        explanation: t('للأخطاء الـ permanent.', 'For permanent errors.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في BullMQ أي priority أعلى؟', 'Which BullMQ priority runs first?'),
        options: [t('priority: 1', 'priority: 1'), t('priority: 100', 'priority: 100'), t('مفيش فرق', 'No difference'), t('priority: 50', 'priority: 50')],
        answer: 0,
        explanation: t('رقم أقل = أولوية أعلى.', 'Lower number = higher priority.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه الـ jitter مهم؟', 'Why does jitter matter?'),
        options: [t('بيقلل الـ memory', 'Saves memory'), t('بيمنع آلاف الـ retries في نفس اللحظة', 'Prevents thousands of simultaneous retries'), t('بيزود الأمان', 'Improves security'), t('مطلوب للـ DLQ', 'Required for DLQ')],
        answer: 1,
        explanation: t('thundering herd.', 'Thundering herd.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أداة BullMQ لـ parent job بيستنى children؟', 'BullMQ tool for a parent job waiting on children?'),
        options: [t('FlowProducer', 'FlowProducer'), t('QueueEvents', 'QueueEvents'), t('EventEmitter2', 'EventEmitter2'), t('SchedulerRegistry', 'SchedulerRegistry')],
        answer: 0,
        explanation: t('الـ flows.', 'Flows.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('احترم Retry-After', 'Honour Retry-After'),
        difficulty: 'advanced',
        requirements: [
          t('لو الـ API الخارجي رجّع 429 مع `Retry-After: 30`، الـ retry الجاي يبقى بعد 30 ثانية', 'If the external API returns 429 with `Retry-After: 30`, the next retry waits 30 seconds'),
          t('غير كده exponential عادي', 'Otherwise use normal exponential backoff'),
        ],
        hints: [t('`backoff: { type: \"custom\" }` مع `settings.backoffStrategy` في الـ worker options', '`backoff: { type: \"custom\" }` with `settings.backoffStrategy` in worker options')],
        solution: {
          lang: 'typescript',
          code: `class RateLimitedError extends Error {
  constructor(public retryAfterMs: number) { super('rate limited'); }
}

@Processor('sync', {
  settings: {
    backoffStrategy: (attemptsMade: number, _type?: string, err?: Error) =>
      err instanceof RateLimitedError ? err.retryAfterMs : Math.min(1000 * 2 ** attemptsMade, 60_000),
  },
})
export class SyncProcessor extends WorkerHost {
  async process(job: Job) {
    const res = await fetch(this.url, { signal: AbortSignal.timeout(10_000) });
    if (res.status === 429) {
      throw new RateLimitedError(Number(res.headers.get('retry-after') ?? 10) * 1000);
    }
  }
}
// producer: queue.add('sync', data, { attempts: 8, backoff: { type: 'custom' } })`,
        },
        explanation: t('الـ custom backoff بياخد الـ error فيقدر يقرا الـ Retry-After.', 'The custom backoff receives the error, so it can read Retry-After.'),
      },
    ],
    interview: [
      {
        q: t('صمم نظام إرسال إيميلات لمليون user (newsletter) من غير ما تعطل الـ OTP emails.', 'Design sending a newsletter to a million users without delaying OTP emails.'),
        a: t(
          'queues منفصلة: `mail-critical` بـ workers مخصصة و`mail-bulk` بـ rate limiter. الـ newsletter بيتقسم batches (1000 user للـ job) بـ fan-out job. retries بـ exponential backoff + jitter، و DLQ، و idempotency key لكل (campaign, user).',
          'Separate queues: `mail-critical` with dedicated workers and `mail-bulk` with a rate limiter. Split the newsletter into batches (1000 users per job) via a fan-out job. Exponential backoff with jitter, a DLQ, and an idempotency key per (campaign, user).',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
      {
        q: t('إزاي تعمل DLQ في BullMQ؟', 'How do you implement a DLQ with BullMQ?'),
        a: t('اسمع على `failed`، ولو `attemptsMade >= attempts` أو `UnrecoverableError` ضيف الـ job لـ queue تانية فيها الـ data والـ error، اعمل alert، ووفر replay endpoint.', 'Listen to `failed`; when `attemptsMade >= attempts` or on `UnrecoverableError`, add the job to another queue with data and error, alert, and provide a replay endpoint.'),
        level: 'mid',
        kind: 'coding',
      },
    ],
    related: ['nestjs-queues-bullmq', 'nestjs-project-file-processing', 'nestjs-project-notifications', 'distributed'],
    realWorld: [
      t('منصات e-commerce بتعالج صور المنتجات بـ flows زي ده.', 'E-commerce platforms process product images with flows like this.'),
      t('بوابات الدفع بتعمل retry للـ webhooks بـ exponential backoff لمدة أيام.', 'Payment gateways retry webhooks with exponential backoff for days.'),
    ],
  },
];

export default lessons;
