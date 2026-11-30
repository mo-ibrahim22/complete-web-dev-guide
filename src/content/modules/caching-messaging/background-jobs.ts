import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-background-jobs',
  title: t('Background Jobs و Retries و Dead Letter Queues: Laravel Queues مقابل BullMQ', 'Background Jobs, Retries and Dead Letter Queues: Laravel Queues vs BullMQ'),
  summary: t(
    'أي شغل بطيء أو ممكن يفشل (emails، PDFs، webhooks، APIs خارجية) يروح background job. هنتعلم exponential backoff + jitter، الـ DLQ، ونقارن Laravel Queues بـ BullMQ في Node سطر بسطر.',
    'Any slow or failure-prone work (emails, PDFs, webhooks, external APIs) belongs in a background job. Learn exponential backoff with jitter, DLQs, and compare Laravel Queues with BullMQ for Node side by side.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('الـ Messaging', 'Messaging'),
  prerequisites: ['caching-messaging-brokers'],
  objectives: [
    t('تعرف امتى تنقل شغل لـ background job', 'Know when to move work to a background job'),
    t('تطبق retries بـ exponential backoff + jitter وتفرق بين transient و permanent errors', 'Apply retries with exponential backoff + jitter and tell transient from permanent errors'),
    t('تستخدم dead letter queues وتعالج الـ failed jobs', 'Use dead letter queues and handle failed jobs'),
    t('تكتب نفس الـ job في Laravel و BullMQ وتقارن', 'Write the same job in Laravel and BullMQ and compare'),
  ],
  sections: [
    sec('when', t('امتى Background Job؟', 'When to use a background job'), [
      p(
        'القاعدة: الـ HTTP request يعمل بس الحاجة اللي المستخدم **محتاج نتيجتها دلوقتي**. الباقي (email التأكيد، resize للصورة، تقرير Excel، مزامنة مع CRM) يروح queue والـ API يرد بسرعة — `201` أو `202 Accepted` مع id يتابع بيه.',
        'The rule: an HTTP request does only what the user **needs the result of right now**. Everything else (the confirmation email, image resizing, an Excel report, CRM sync) goes to a queue and the API replies fast — `201` or `202 Accepted` with an id to track.',
      ),
      diagram(`
        sequenceDiagram
          participant U as User
          participant API as API
          participant Q as Queue (Redis)
          participant W as Worker
          U->>API: POST /reports
          API->>Q: add job generateReport id=77
          API-->>U: 202 Accepted { reportId: 77 }
          W->>Q: take job
          W->>W: build report (40s)
          W->>Q: complete
          U->>API: GET /reports/77 -> ready + URL
      `, t('الـ API بيرد في milliseconds والـ worker بيشتغل على راحته.', 'The API responds in milliseconds while the worker takes its time.')),
      ul(
        ['شغل بطيء (> 200-500ms) أو CPU-heavy.', 'Slow work (> 200-500ms) or CPU-heavy work.'],
        ['calls لـ services خارجية ممكن تفشل أو تبطأ (payment webhooks، SMS، email).', 'Calls to external services that may fail or slow down (payment webhooks, SMS, email).'],
        ['شغل مجدول أو متأخر (reminder بعد 24 ساعة).', 'Scheduled or delayed work (a reminder after 24 hours).'],
        ['fan-out: حدث واحد يولد آلاف المهام (notification لكل المتابعين).', 'Fan-out: one event spawns thousands of tasks (a notification for every follower).'],
      ),
    ]),
    sec('retries', t('الـ Retries: Exponential Backoff + Jitter', 'Retries: exponential backoff + jitter'), [
      p(
        'مش كل error يستاهل retry. **Transient** (timeout، 503، 429، connection reset) → retry. **Permanent** (400 validation، 404، 401، bug في الكود) → retry مش هيفيد، فشّل فوراً وروح الـ DLQ.',
        'Not every error deserves a retry. **Transient** (timeout, 503, 429, connection reset) → retry. **Permanent** (400 validation, 404, 401, a code bug) → retrying will not help; fail fast to the DLQ.',
      ),
      p(
        'لو كل الـ jobs اللي فشلت عملت retry بعد ثانية بالظبط، الـ service اللي كانت بتتعافى هتاخد موجة تانية وتقع (retry storm). الحل: **exponential backoff** (1s، 2s، 4s، 8s...) مع **jitter** (عشوائية) عشان الـ retries تتوزع.',
        'If every failed job retries after exactly one second, the recovering service is hit by a second wave and falls again (a retry storm). The fix: **exponential backoff** (1s, 2s, 4s, 8s...) with **jitter** (randomness) so retries spread out.',
      ),
      code('typescript', `
        // "Full jitter" (AWS Architecture Blog)
        function backoffDelay(attempt: number, baseMs = 1000, capMs = 60_000) {
          const exp = Math.min(capMs, baseMs * 2 ** attempt);
          return Math.floor(Math.random() * exp);
        }

        [0, 1, 2, 3, 4, 5].map((a) => backoffDelay(a));
      `, {
        notes: [
          [3, 'الحد الأقصى بيتضاعف كل محاولة لحد سقف دقيقة.', 'The ceiling doubles each attempt up to a one-minute cap.'],
          [4, 'رقم عشوائي بين صفر والسقف — بيفك تزامن الـ workers.', 'A random value between zero and the ceiling — desynchronises workers.'],
        ],
        output: `[412, 1530, 2210, 7034, 3391, 27880]   // varies every run`,
      }),
      table(
        [t('الـ Error', 'Error'), t('النوع', 'Kind'), t('التصرف', 'Action')],
        ['ETIMEDOUT / ECONNRESET', 'Transient', t('retry بـ backoff', 'Retry with backoff')],
        ['HTTP 429', 'Transient', t('retry بعد `Retry-After`', 'Retry after `Retry-After`')],
        ['HTTP 500/502/503', t('غالباً transient', 'Usually transient'), t('retry محدود', 'Limited retries')],
        ['HTTP 400/422', 'Permanent', t('فشّل فوراً → DLQ + alert', 'Fail immediately → DLQ + alert')],
        ['TypeError في الكود', 'Permanent (bug)', t('DLQ؛ صلّح الكود وأعد التشغيل', 'DLQ; fix the code and replay')],
      ),
      warn(
        'الـ retry بيعني الـ job ممكن تتنفذ أكتر من مرة (مثلاً اتنفذت ونجحت بس الـ worker مات قبل الـ ack). لازم كل job تكون **idempotent** — شوف [[caching-messaging-reliable-messaging]].',
        'Retrying means a job may run more than once (e.g. it succeeded but the worker died before acking). Every job must be **idempotent** — see [[caching-messaging-reliable-messaging]].',
      ),
    ]),
    sec('dlq', t('Dead Letter Queues', 'Dead letter queues'), [
      p(
        'الـ **DLQ** هي "صندوق الرسائل الميتة": الرسائل اللي خلصت محاولاتها أو اترفضت كـ permanent بتتنقل هناك بدل ما تضيع أو تفضل تلف للأبد (poison message). الـ DLQ لازم يكون ليها monitoring و alert وطريقة replay بعد الإصلاح.',
        'A **DLQ** is the "dead letter box": messages that exhausted their attempts or were rejected as permanent move there instead of vanishing or looping forever (poison messages). A DLQ needs monitoring, alerts and a way to replay after fixing.',
      ),
      diagram(`
        flowchart LR
          Q["main queue"] --> W["worker"]
          W -->|"success"| OK["ack"]
          W -->|"transient, attempts < 5"| D["delayed retry with backoff"]
          D --> Q
          W -->|"permanent or attempts = 5"| DLQ[("dead letter queue")]
          DLQ --> AL["alert + dashboard"]
          DLQ -->|"after fix"| RP["replay"]
          RP --> Q
      `),
      mistake(
        'DLQ محدش بيبص عليها. بعد 3 شهور تكتشف فيها 40 ألف طلب ماتبعتلهمش فواتير. حط alert على حجم الـ DLQ > 0 وعمر أقدم رسالة.',
        'A DLQ nobody watches. Three months later you discover 40,000 orders never got invoices. Alert on DLQ size > 0 and on the age of the oldest message.',
      ),
    ]),
    sec('laravel', t('Laravel Queues', 'Laravel Queues'), [
      code('php', `
        <?php

        namespace App\\Jobs;

        use App\\Models\\Order;
        use Illuminate\\Contracts\\Queue\\ShouldQueue;
        use Illuminate\\Foundation\\Queue\\Queueable;
        use Illuminate\\Queue\\Middleware\\WithoutOverlapping;
        use Illuminate\\Support\\Facades\\Http;
        use Throwable;

        class SyncOrderToErp implements ShouldQueue
        {
            use Queueable;

            public int $tries = 5;
            public int $timeout = 30;

            public function __construct(public Order $order) {}

            public function backoff(): array
            {
                return [5, 15, 60, 300];
            }

            public function middleware(): array
            {
                return [new WithoutOverlapping($this->order->id)];
            }

            public function handle(): void
            {
                $response = Http::timeout(10)->post(config('services.erp.url').'/orders', [
                    'external_id' => $this->order->id,
                    'total' => $this->order->total,
                ]);

                if ($response->clientError()) {
                    $this->fail("ERP rejected order: {$response->status()}");
                    return;
                }
                $response->throw();
            }

            public function failed(?Throwable $e): void
            {
                report($e);
            }
        }

        // dispatch after the order transaction commits
        SyncOrderToErp::dispatch($order)->onQueue('integrations')->afterCommit();
      `, {
        title: t('Job كامل في Laravel 11+', 'A complete job in Laravel 11+'),
        notes: [
          [14, '`Queueable` في Laravel 11 بيجمع Dispatchable و InteractsWithQueue و SerializesModels.', '`Queueable` in Laravel 11 bundles Dispatchable, InteractsWithQueue and SerializesModels.'],
          ['16-17', 'أقصى 5 محاولات، والـ worker يقتل الـ job لو عدت 30 ثانية.', 'At most 5 attempts; the worker kills the job after 30 seconds.'],
          [19, 'الـ Model بيتعمله serialize كـ id بس ويتحمل من الـ DB تاني في الـ worker.', 'The model is serialized as just its id and reloaded from the DB in the worker.'],
          ['21-24', 'backoff متزايد بين المحاولات.', 'Increasing backoff between attempts.'],
          [28, 'يمنع job لنفس الطلب تشتغل مرتين في نفس الوقت (محتاج cache lock).', 'Prevents two jobs for the same order running concurrently (needs a cache lock).'],
          [34, '`external_id` بيخلي الـ ERP يقدر يعمل dedupe لو الـ job اتكررت.', '`external_id` lets the ERP dedupe if the job repeats.'],
          ['38-41', '4xx = permanent: `fail()` يوقف الـ retries ويروح لـ `failed_jobs` (الـ DLQ بتاعة Laravel).', '4xx = permanent: `fail()` stops retries and lands in `failed_jobs` (Laravel\'s DLQ).'],
          [42, '5xx أو timeout → exception → retry بالـ backoff.', '5xx or timeout → exception → retry with backoff.'],
          [52, '`afterCommit()` مهم: من غيره الـ worker ممكن يشتغل قبل ما الطلب يتحفظ.', '`afterCommit()` matters: without it the worker may run before the order is saved.'],
        ],
      }),
      code('bash', `
        php artisan queue:work redis --queue=high,integrations,default --tries=5
        php artisan queue:failed
        php artisan queue:retry 5a1b2c3d-...
        php artisan queue:retry all
      `, {
        notes: [[3, 'replay لـ job فاشلة بعد ما تصلح السبب.', 'Replay a failed job after fixing the cause.']],
      }),
    ]),
    sec('bullmq', t('BullMQ في Node.js', 'BullMQ in Node.js'), [
      code('typescript', `
        import { Queue, Worker, UnrecoverableError } from 'bullmq';

        const connection = { host: 'redis', port: 6379 };
        export const integrations = new Queue('integrations', { connection });

        await integrations.add(
          'sync-order',
          { orderId: order.id },
          {
            jobId: \`sync-order-\${order.id}\`,
            attempts: 5,
            backoff: { type: 'exponential', delay: 5000 },
            removeOnComplete: 1000,
            removeOnFail: false,
          },
        );

        new Worker(
          'integrations',
          async (job) => {
            const order = await db.orders.find(job.data.orderId);
            const res = await fetch(\`\${ERP_URL}/orders\`, {
              method: 'POST',
              body: JSON.stringify({ external_id: order.id, total: order.total }),
              signal: AbortSignal.timeout(10_000),
            });
            if (res.status >= 400 && res.status < 500) {
              throw new UnrecoverableError(\`ERP rejected: \${res.status}\`);
            }
            if (!res.ok) throw new Error(\`ERP error \${res.status}\`);
          },
          { connection, concurrency: 10 },
        );
      `, {
        title: t('نفس الـ job بـ BullMQ', 'The same job with BullMQ'),
        notes: [
          [10, '`jobId` ثابت = BullMQ مش هيضيف job مكررة بنفس الـ id طول ما هي موجودة — dedupe عند الإضافة.', 'A stable `jobId` = BullMQ will not add a duplicate while one with that id exists — dedupe at enqueue.'],
          [12, 'exponential: 5s، 10s، 20s، 40s.', 'Exponential: 5s, 10s, 20s, 40s.'],
          [14, 'الـ jobs الفاشلة بتفضل في الـ failed set (الـ DLQ) عشان تراجعها وتعمل retry.', 'Failed jobs stay in the failed set (the DLQ) for inspection and retry.'],
          [21, 'بنبعت id بس في الـ payload ونجيب الداتا الطازة — زي SerializesModels في Laravel.', 'Send only the id and load fresh data — like SerializesModels in Laravel.'],
          [28, '`UnrecoverableError` = متعملش retry — نفس `$this->fail()`.', '`UnrecoverableError` = do not retry — like `$this->fail()`.'],
          [32, '10 jobs متوازية في نفس الـ process (I/O-bound).', '10 concurrent jobs in one process (I/O-bound).'],
        ],
      }),
      table(
        [t('الجانب', 'Aspect'), 'Laravel Queues', 'BullMQ (Node)'],
        [t('الـ Backends', 'Backends'), 'Redis, database, SQS, Beanstalkd', t('Redis بس', 'Redis only')],
        [t('Concurrency', 'Concurrency'), t('process لكل job (`numprocs`)', 'A process per job (`numprocs`)'), t('`concurrency` جوه process واحدة (event loop)', '`concurrency` within one process (event loop)')],
        [t('Retries/backoff', 'Retries/backoff'), '`$tries`, `backoff()`', '`attempts`, `backoff`'],
        [t('Permanent fail', 'Permanent fail'), '`$this->fail()`', '`UnrecoverableError`'],
        ['DLQ', t('جدول `failed_jobs` + `queue:retry`', '`failed_jobs` table + `queue:retry`'), t('failed set + `job.retry()`', 'Failed set + `job.retry()`')],
        [t('Dedupe', 'Dedupe'), '`ShouldBeUnique`', t('`jobId` ثابت / `deduplication`', 'Stable `jobId` / `deduplication`')],
        [t('Workflows', 'Workflows'), t('`Bus::chain` و `Bus::batch`', '`Bus::chain` and `Bus::batch`'), 'FlowProducer (parent/child)'],
        [t('Scheduling', 'Scheduling'), t('Scheduler + `delay()`', 'Scheduler + `delay()`'), t('`delay` و job schedulers (repeatable)', '`delay` and job schedulers (repeatable)')],
        ['Dashboard', 'Horizon', 'Bull Board / Taskforce'],
        ['Rate limiting', t('`RateLimited` middleware', '`RateLimited` middleware'), t('`limiter` على الـ Worker', '`limiter` on the Worker')],
      ),
      tip(
        'الفرق الجوهري: worker في Laravel بيشغل job واحدة في المرة (عشان كده بتشغل processes كتير)، و BullMQ worker بيشغل كتير بالتوازي بفضل الـ event loop — ممتاز لـ I/O، بس job CPU-heavy هتوقف الـ worker كله (استخدم sandboxed processors).',
        'The key difference: a Laravel worker runs one job at a time (so you run many processes), while a BullMQ worker runs many concurrently thanks to the event loop — great for I/O, but a CPU-heavy job blocks the whole worker (use sandboxed processors).',
      ),
      best(
        'الـ payload صغير (ids مش objects كاملة)، timeout على كل call خارجي، فرّق بين transient و permanent، DLQ عليها alert، queues منفصلة حسب الأولوية، وكل job idempotent.',
        'Keep payloads small (ids, not full objects), time out every external call, separate transient from permanent errors, alert on the DLQ, use separate queues by priority, and make every job idempotent.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه نضيف jitter للـ backoff؟', 'Why add jitter to backoff?'),
      options: [t('عشان الـ retries تبقى أسرع', 'Faster retries'), t('عشان الـ workers ميعملوش retry في نفس اللحظة ويوقعوا الـ service تاني', 'So workers do not retry in sync and topple the service again'), t('للأمان', 'Security'), t('Redis بيطلبه', 'Redis requires it')],
      answer: 1,
      explanation: t('بيمنع الـ retry storms (thundering herd).', 'It prevents retry storms (thundering herd).'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ ERP رجع 422 (validation). تعمل إيه؟', 'The ERP returned 422 (validation). What do you do?'),
      options: [t('retry 5 مرات', 'Retry 5 times'), t('فشّل فوراً (permanent) وابعتها للـ DLQ مع alert', 'Fail immediately (permanent) to the DLQ with an alert'), t('تجاهلها', 'Ignore it'), t('retry للأبد', 'Retry forever')],
      answer: 1,
      explanation: t('نفس الداتا هترجع نفس الـ 422.', 'The same data will return the same 422.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `afterCommit()` مهم عند dispatch جوه transaction؟', 'Why does `afterCommit()` matter when dispatching inside a transaction?'),
      options: [t('أسرع', 'Faster'), t('عشان الـ worker ميشتغلش على record لسه ماتحفظش (أو اتعمله rollback)', 'So the worker never processes a record not yet saved (or rolled back)'), t('للـ logs', 'For logs'), t('مش مهم', 'Not important')],
      answer: 1,
      explanation: t('الـ worker ممكن يسحب الـ job في milliseconds قبل الـ commit.', 'The worker may pick up the job milliseconds before the commit.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Webhook sender موثوق بـ BullMQ', 'A reliable webhook sender with BullMQ'),
      difficulty: 'advanced',
      requirements: [
        t('job بتبعت POST لـ URL العميل بـ timeout 5 ثواني', 'A job POSTs to the customer URL with a 5s timeout'),
        t('8 محاولات بـ exponential backoff، 4xx (غير 429) = permanent', '8 attempts with exponential backoff; 4xx (except 429) = permanent'),
        t('بعد آخر فشل: علّم الـ endpoint إنه disabled', 'After the final failure: mark the endpoint disabled'),
      ],
      solution: {
        lang: 'typescript',
        code: `const worker = new Worker('webhooks', async (job) => {
  const { url, payload, deliveryId } = job.data;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-delivery-id': deliveryId },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  });
  if (res.status >= 400 && res.status < 500 && res.status !== 429) {
    throw new UnrecoverableError(\`client error \${res.status}\`);
  }
  if (!res.ok) throw new Error(\`server error \${res.status}\`);
}, { connection, concurrency: 50 });

worker.on('failed', async (job, err) => {
  if (!job) return;
  const exhausted = job.attemptsMade >= (job.opts.attempts ?? 1) || err instanceof UnrecoverableError;
  if (exhausted) await db.webhookEndpoints.disable(job.data.endpointId, err.message);
});

// enqueue
await webhooks.add('deliver', data, { jobId: data.deliveryId, attempts: 8, backoff: { type: 'exponential', delay: 2000 } });`,
      },
      explanation: t('`x-delivery-id` بيخلي العميل يعمل dedupe. 8 محاولات بـ 2s exponential بتغطي حوالي 4 دقايق؛ للـ webhooks الحقيقية غالباً بتمد لساعات.', '`x-delivery-id` lets the receiver dedupe. Eight attempts at 2s exponential span roughly four minutes; real webhook systems often stretch to hours.'),
    },
  ],
  interview: [
    {
      q: t('صمم نظام إرسال emails لـ مليون مستخدم من غير ما توقع الـ API أو الـ email provider.', 'Design sending emails to a million users without overwhelming the API or the email provider.'),
      a: t(
        'الـ API بيعمل job واحدة "campaign" وبيرد 202. الـ job دي بتعمل fan-out بـ batches (1000 مستخدم لكل job) عن طريق chunking بالـ id. الـ workers بيبعتوا مع rate limiter حسب حد الـ provider، retries بـ backoff + jitter لـ 429/5xx، bounces = permanent. idempotency key لكل (campaign، user) عشان الـ retry ماتبعتش مرتين. DLQ + dashboard للـ progress.',
        'The API creates one "campaign" job and returns 202. It fans out in batches (1000 users per job) by chunking on id. Workers send through a rate limiter matching the provider limit, retry 429/5xx with backoff + jitter, and treat bounces as permanent. An idempotency key per (campaign, user) prevents double sends on retry. DLQ plus a progress dashboard.',
      ),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('job بتفشل وتتعاد للأبد وواكلة الـ workers. إيه اللي حصل وإزاي تمنعه؟', 'A job fails and retries forever, hogging workers. What happened and how do you prevent it?'),
      a: t(
        'poison message: error permanent بيتعامل كـ transient (أو requeue=true من غير حد). الحل: max attempts، تصنيف الـ errors، DLQ، timeout لكل job، و alert على الـ retry rate.',
        'A poison message: a permanent error treated as transient (or requeue=true with no limit). Fix: max attempts, error classification, a DLQ, a per-job timeout and alerts on retry rate.',
      ),
      level: 'junior',
      kind: 'debugging',
    },
  ],
  related: ['caching-messaging-brokers', 'caching-messaging-reliable-messaging', 'infra-deploy-php-laravel', 'laravel', 'node'],
  realWorld: [
    t('Stripe بتعيد إرسال الـ webhooks لحد 3 أيام بـ exponential backoff.', 'Stripe retries webhooks for up to three days with exponential backoff.'),
    t('AWS SQS فيها DLQ مدمجة عن طريق `maxReceiveCount` في الـ redrive policy.', 'AWS SQS has built-in DLQs via `maxReceiveCount` in the redrive policy.'),
  ],
};
export default lesson;
