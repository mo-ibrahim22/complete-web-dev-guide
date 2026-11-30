import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'caching-messaging-brokers',
  title: t('Message Queues و Brokers: RabbitMQ و Kafka و Redis Pub/Sub', 'Message Queues and Brokers: RabbitMQ, Kafka and Redis Pub/Sub'),
  summary: t(
    'بدل ما الـ services تكلم بعض مباشرة وتستنى، بتبعت رسائل لـ broker. هنفهم queue مقابل log مقابل pub/sub، ونكتب producer و consumer لـ RabbitMQ و Kafka، ونعرف نختار.',
    'Instead of calling each other directly and waiting, services send messages to a broker. Understand queues versus logs versus pub/sub, write producers and consumers for RabbitMQ and Kafka, and learn to choose.',
  ),
  difficulty: 'intermediate',
  minutes: 25,
  group: t('الـ Messaging', 'Messaging'),
  prerequisites: ['caching-messaging-redis'],
  objectives: [
    t('تفهم ليه الـ async messaging بيفك الارتباط بين الـ services', 'Understand how async messaging decouples services'),
    t('تفرق بين point-to-point queue و pub/sub و event log', 'Distinguish point-to-point queues, pub/sub and event logs'),
    t('تستخدم RabbitMQ exchanges و acks و prefetch', 'Use RabbitMQ exchanges, acks and prefetch'),
    t('تفهم Kafka topics و partitions و consumer groups و offsets', 'Understand Kafka topics, partitions, consumer groups and offsets'),
  ],
  sections: [
    sec('why', t('ليه Messaging؟', 'Why messaging?'), [
      p(
        'بص على الـ checkout: لما الطلب يتعمل، لازم نبعت email، نحدث المخزون، نبلغ المخزن، نحدث الـ analytics، ونعمل invoice. لو الـ API بيعمل ده كله **synchronously**، الـ response هياخد 3 ثواني، ولو خدمة الـ email واقعة الـ checkout كله هيفشل. مع **event-driven communication**: الـ orders service بتنشر `OrderPlaced` وبترد فوراً، وكل خدمة مهتمة بتستهلك الحدث على راحتها.',
        'Consider checkout: when an order is placed we must send an email, update stock, notify the warehouse, update analytics and issue an invoice. If the API does all of this **synchronously**, the response takes three seconds, and if the email service is down the whole checkout fails. With **event-driven communication** the orders service publishes `OrderPlaced` and replies immediately, and each interested service consumes the event at its own pace.',
      ),
      diagram(`
        flowchart LR
          O["Orders API"] -->|"publish OrderPlaced"| BR[("Broker")]
          BR --> E["Email service"]
          BR --> I["Inventory service"]
          BR --> A["Analytics"]
          BR --> W["Warehouse"]
      `, t('الـ producer مايعرفش مين الـ consumers — ده هو الـ decoupling.', 'The producer does not know the consumers — that is decoupling.')),
      ul(
        ['**Decoupling**: تضيف consumer جديد من غير ما تلمس الـ producer.', '**Decoupling**: add a consumer without touching the producer.'],
        ['**Load leveling**: الـ spike بيتخزن في الـ queue والـ workers بيسحبوا بسرعتهم.', '**Load leveling**: spikes are buffered in the queue while workers pull at their own pace.'],
        ['**Resilience**: consumer واقع؟ الرسائل مستنياه لما يرجع.', '**Resilience**: consumer down? Messages wait until it returns.'],
        ['**التكلفة**: eventual consistency، debugging أصعب، وتشغيل broker. شوف [[caching-messaging-reliable-messaging]].', '**The cost**: eventual consistency, harder debugging and running a broker. See [[caching-messaging-reliable-messaging]].'],
      ),
    ]),
    sec('models', t('3 نماذج أساسية', 'Three core models'), [
      table(
        [t('النموذج', 'Model'), t('بيتعامل إزاي', 'Behaviour'), t('بعد الاستهلاك', 'After consumption'), t('أمثلة', 'Examples')],
        ['Queue (point-to-point)', t('كل رسالة بتروح لـ consumer واحد من المجموعة (competing consumers)', 'Each message goes to one consumer of the group (competing consumers)'), t('بتتمسح بعد الـ ack', 'Deleted after ack'), 'RabbitMQ queue, SQS, BullMQ'],
        ['Pub/Sub', t('كل subscriber بياخد نسخة', 'Every subscriber gets a copy'), t('حسب النظام', 'Depends'), 'RabbitMQ fanout, SNS, Redis Pub/Sub'],
        ['Event log (stream)', t('رسائل مترتبة append-only؛ كل consumer group بيتابع offset', 'Ordered append-only records; each consumer group tracks an offset'), t('بتفضل لفترة retention — تقدر تعيد القراية', 'Retained for a period — replayable'), 'Kafka, Redis Streams, Kinesis'],
      ),
      tip(
        'الفرق الجوهري: الـ queue زي طابور البنك — العميل بيخلص ويمشي. الـ log زي دفتر الحسابات — كل حاجة مكتوبة وكل قسم بيقرا من الصفحة اللي وصلها، وتقدر ترجع تقرا من الأول.',
        'The essential difference: a queue is like a bank line — the customer is served and leaves. A log is like a ledger — everything is written down, each department reads from its own bookmark, and you can reread from the start.',
      ),
    ]),
    sec('rabbitmq', t('RabbitMQ', 'RabbitMQ'), [
      p(
        'RabbitMQ (AMQP 0-9-1) فيه **exchanges** بتستقبل الرسائل و **queues** بتخزنها و **bindings** بتربطهم. الـ producer بيبعت للـ exchange مع **routing key**، والـ exchange بيوزع حسب نوعه: `direct` (مطابقة)، `topic` (patterns زي `order.*`)، `fanout` (للكل).',
        'RabbitMQ (AMQP 0-9-1) has **exchanges** that receive messages, **queues** that store them and **bindings** connecting them. Producers send to an exchange with a **routing key**, and the exchange routes by type: `direct` (exact match), `topic` (patterns like `order.*`), `fanout` (everyone).',
      ),
      diagram(`
        flowchart LR
          P["Producer"] -->|"order.placed"| X{{"exchange: events - topic"}}
          X -->|"order.*"| Q1["queue: email"]
          X -->|"order.placed"| Q2["queue: inventory"]
          X -->|"#"| Q3["queue: audit"]
          Q1 --> C1["email workers x3"]
          Q2 --> C2["inventory worker"]
      `),
      code('typescript', `
        import amqp from 'amqplib';

        const conn = await amqp.connect(process.env.AMQP_URL!);
        const ch = await conn.createConfirmChannel();
        await ch.assertExchange('events', 'topic', { durable: true });

        // producer
        ch.publish('events', 'order.placed', Buffer.from(JSON.stringify({ orderId: 42, total: 350 })), {
          persistent: true,
          messageId: 'evt_8f2c',
          contentType: 'application/json',
        });
        await ch.waitForConfirms();

        // consumer
        await ch.assertQueue('email', { durable: true, deadLetterExchange: 'events.dlx' });
        await ch.bindQueue('email', 'events', 'order.*');
        await ch.prefetch(10);
        await ch.consume('email', async (msg) => {
          if (!msg) return;
          try {
            await sendOrderEmail(JSON.parse(msg.content.toString()));
            ch.ack(msg);
          } catch {
            ch.nack(msg, false, false);
          }
        });
      `, {
        notes: [
          [4, 'confirm channel: الـ broker بيأكد إنه استلم وخزن الرسالة.', 'A confirm channel: the broker confirms it received and stored the message.'],
          [9, '`persistent` + queue `durable` = الرسالة تعيش بعد restart للـ broker.', '`persistent` + a `durable` queue = the message survives a broker restart.'],
          [10, 'messageId ثابت عشان الـ consumers يقدروا يكتشفوا الـ duplicates.', 'A stable messageId lets consumers detect duplicates.'],
          [16, 'الرسايل المرفوضة بتروح DLX بدل ما تضيع — شوف [[caching-messaging-background-jobs]].', 'Rejected messages go to a DLX instead of vanishing — see [[caching-messaging-background-jobs]].'],
          [18, '`prefetch(10)`: الـ worker ماياخدش أكتر من 10 رسائل من غير ack — توزيع عادل وحماية من الـ overload.', '`prefetch(10)`: a worker holds at most 10 unacked messages — fair distribution and overload protection.'],
          [23, 'الـ ack بعد ما الشغل يخلص بس. لو الـ worker مات قبله الرسالة بترجع لحد تاني.', 'Ack only after the work is done. If the worker dies first, the message is redelivered.'],
          [25, '`requeue=false` → على الـ DLX. `requeue=true` على error دائم = infinite loop.', '`requeue=false` → to the DLX. `requeue=true` on a permanent error = infinite loop.'],
        ],
      }),
    ]),
    sec('kafka', t('Kafka', 'Kafka'), [
      p(
        'Kafka مش queue — ده **distributed commit log**. الـ topic متقسم **partitions**، كل partition ملف append-only مترتب. الرسائل بتفضل حسب الـ retention (أيام أو للأبد). كل **consumer group** بيتابع **offset** لكل partition، وكل partition بيستهلكها consumer واحد بس في الـ group.',
        'Kafka is not a queue — it is a **distributed commit log**. A topic is split into **partitions**, each an ordered append-only file. Messages are retained by policy (days or forever). Each **consumer group** tracks an **offset** per partition, and each partition is consumed by exactly one consumer in a group.',
      ),
      diagram(`
        flowchart LR
          P["Producer key=orderId"] --> T0["partition 0: m0 m3 m6"]
          P --> T1["partition 1: m1 m4 m7"]
          P --> T2["partition 2: m2 m5 m8"]
          subgraph G1["group: billing"]
            C1["consumer A"]
            C2["consumer B"]
          end
          subgraph G2["group: analytics"]
            C3["consumer C"]
          end
          T0 --> C1
          T1 --> C1
          T2 --> C2
          T0 --> C3
          T1 --> C3
          T2 --> C3
      `, t('كل group بيشوف كل الرسائل؛ جوه الـ group الـ partitions بتتوزع.', 'Every group sees all messages; within a group partitions are divided.')),
      code('typescript', `
        import { Kafka } from 'kafkajs';

        const kafka = new Kafka({ clientId: 'orders', brokers: ['kafka-1:9092', 'kafka-2:9092'] });

        const producer = kafka.producer({ idempotent: true });
        await producer.connect();
        await producer.send({
          topic: 'orders',
          acks: -1,
          messages: [{ key: String(order.id), value: JSON.stringify({ type: 'OrderPlaced', ...order }) }],
        });

        const consumer = kafka.consumer({ groupId: 'billing' });
        await consumer.connect();
        await consumer.subscribe({ topic: 'orders', fromBeginning: false });
        await consumer.run({
          eachMessage: async ({ partition, message }) => {
            await billing.handle(JSON.parse(message.value!.toString()));
          },
        });
      `, {
        notes: [
          [5, 'idempotent producer: الـ retries من الـ producer ماتعملش duplicates في الـ log.', 'An idempotent producer: producer retries do not create duplicates in the log.'],
          [9, '`acks: -1` (all): الرسالة اتكتبت على كل الـ in-sync replicas قبل التأكيد.', '`acks: -1` (all): written to all in-sync replicas before acknowledgement.'],
          [10, 'الـ key بيحدد الـ partition: كل أحداث نفس الطلب في partition واحدة = مترتبة.', 'The key selects the partition: all events of one order land in one partition = ordered.'],
          [17, 'الـ offset بيتعمله commit بعد ما الـ handler يخلص (auto-commit دوري في kafkajs) — يعني at-least-once.', 'Offsets are committed after the handler completes (periodic auto-commit in kafkajs) — i.e. at-least-once.'],
        ],
      }),
      warn(
        'عدد الـ consumers الفعالين في group = عدد الـ partitions كحد أقصى. topic بـ 3 partitions و 10 consumers = 7 قاعدين فاضيين. خطط عدد الـ partitions من الأول.',
        'Active consumers in a group are capped by the partition count. A 3-partition topic with 10 consumers leaves 7 idle. Plan partition counts up front.',
      ),
    ]),
    sec('redis-pubsub', t('Redis Pub/Sub و Streams', 'Redis Pub/Sub and Streams'), [
      p(
        '**Redis Pub/Sub** أبسط حاجة: `PUBLISH channel msg` وكل الـ subscribers المتصلين **دلوقتي** بياخدوها. مفيش تخزين، مفيش ack — لو subscriber مش متصل الرسالة ضاعت. ممتاز لـ realtime notifications و cache invalidation broadcast، وحش لأي حاجة لازم توصل. **Redis Streams** (`XADD`/`XREADGROUP`) بتدي log + consumer groups + acks — Kafka صغير جوه Redis.',
        '**Redis Pub/Sub** is the simplest: `PUBLISH channel msg` and every subscriber connected **right now** receives it. No storage, no ack — a disconnected subscriber loses it. Great for realtime notifications and cache-invalidation broadcasts, bad for anything that must arrive. **Redis Streams** (`XADD`/`XREADGROUP`) give a log + consumer groups + acks — a small Kafka inside Redis.',
      ),
      code('bash', `
        XADD orders * type OrderPlaced orderId 42
        XGROUP CREATE orders billing $ MKSTREAM
        XREADGROUP GROUP billing worker-1 COUNT 10 BLOCK 5000 STREAMS orders >
        XACK orders billing 1764500000000-0
        XPENDING orders billing
      `, {
        notes: [
          [3, '`>` = رسائل جديدة ماتسلمتش لحد في الـ group.', '`>` = new messages not yet delivered to anyone in the group.'],
          [5, 'الرسائل اللي اتسلمت ومتعملهاش ack — تقدر تعمل لها `XCLAIM` لو الـ worker مات.', 'Delivered but unacked messages — `XCLAIM` them if a worker died.'],
        ],
      }),
      table(
        [t('المعيار', 'Criterion'), 'RabbitMQ', 'Kafka', 'Redis Pub/Sub', 'Redis Streams / BullMQ'],
        [t('النموذج', 'Model'), t('queues + routing', 'Queues + routing'), t('log مقسم', 'Partitioned log'), t('broadcast لحظي', 'Live broadcast'), t('log / job queue', 'Log / job queue')],
        [t('Throughput', 'Throughput'), t('عشرات الآلاف/ث', 'Tens of thousands/s'), t('ملايين/ث', 'Millions/s'), t('عالي', 'High'), t('عالي', 'High')],
        [t('Replay', 'Replay'), t('لأ (Streams plugin آه)', 'No (Streams plugin yes)'), t('آه', 'Yes'), t('لأ', 'No'), t('آه (Streams)', 'Yes (Streams)')],
        [t('Durability', 'Durability'), t('آه', 'Yes'), t('آه، replicated', 'Yes, replicated'), t('لأ', 'No'), t('حسب الـ persistence', 'Depends on persistence')],
        [t('مناسب لـ', 'Best for'), t('task queues و routing معقد', 'Task queues, complex routing'), t('event streaming، analytics، event sourcing', 'Event streaming, analytics, event sourcing'), t('notifications لحظية', 'Live notifications'), t('background jobs في تطبيق واحد', 'Background jobs within one app')],
      ),
      mistake(
        'تستخدم Redis Pub/Sub لأحداث business مهمة (زي "الدفع نجح"). أول restart لـ consumer أو network blip والرسالة ضاعت للأبد من غير أي أثر.',
        'Using Redis Pub/Sub for important business events (like "payment succeeded"). The first consumer restart or network blip loses the message forever without a trace.',
      ),
      best(
        'ابدأ بأبسط broker يحقق احتياجك: job queue على Redis (BullMQ / Laravel queues) لتطبيق واحد؛ RabbitMQ أو SQS لـ routing بين services؛ Kafka لما تحتاج replay أو throughput ضخم أو أكتر من consumer group على نفس الـ stream.',
        'Start with the simplest broker that fits: a Redis job queue (BullMQ / Laravel queues) for one app; RabbitMQ or SQS for routing between services; Kafka when you need replay, huge throughput or many consumer groups on one stream.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('3 workers على نفس الـ RabbitMQ queue. الرسالة الواحدة بتروح لمين؟', 'Three workers on one RabbitMQ queue. Who gets a message?'),
      options: [t('الـ 3', 'All three'), t('واحد بس منهم', 'Exactly one'), t('أول واحد دايماً', 'Always the first'), t('ولا واحد', 'None')],
      answer: 1,
      explanation: t('competing consumers — عشان تدي كلهم نسخة استخدم fanout لـ queues منفصلة.', 'Competing consumers — to give each a copy, fan out to separate queues.'),
      difficulty: 'beginner',
    },
    {
      q: t('إزاي تضمن ترتيب أحداث نفس الطلب في Kafka؟', 'How do you keep one order\'s events ordered in Kafka?'),
      options: [t('partition واحدة للـ topic كله', 'One partition for the whole topic'), t('استخدم orderId كـ message key', 'Use orderId as the message key'), t('consumer واحد', 'One consumer'), t('Kafka مش بيدعم الترتيب', 'Kafka cannot order')],
      answer: 1,
      explanation: t('نفس الـ key = نفس الـ partition = ترتيب مضمون جواها، مع الحفاظ على التوازي بين الطلبات.', 'Same key = same partition = guaranteed order within it, while keeping parallelism across orders.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ميزة Kafka الأهم عن RabbitMQ queue؟', 'Kafka\'s key advantage over a RabbitMQ queue?'),
      options: [t('أسهل في التشغيل', 'Easier to operate'), t('الرسائل بتفضل ويقدر أي consumer group يعيد قرايتها (replay)', 'Messages are retained and any consumer group can replay them'), t('routing أغنى', 'Richer routing'), t('priorities', 'Priorities')],
      answer: 1,
      explanation: t('الـ log model بيسمح بـ consumers جديدة تقرا التاريخ كله.', 'The log model lets new consumers read the entire history.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`prefetch(10)` في RabbitMQ بيعمل إيه؟', 'What does `prefetch(10)` do in RabbitMQ?'),
      options: [t('يقرا 10 من الـ DB', 'Reads 10 from the DB'), t('أقصى 10 رسائل من غير ack عند الـ consumer', 'At most 10 unacked messages per consumer'), t('10 retries', '10 retries'), t('10 queues', '10 queues')],
      answer: 1,
      explanation: t('من غيره الـ broker ممكن يدفع آلاف الرسائل لـ worker واحد.', 'Without it the broker may push thousands to one worker.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اختار الـ broker', 'Choose the broker'),
      difficulty: 'intermediate',
      requirements: [
        t('(أ) إرسال emails بعد التسجيل في تطبيق Laravel واحد', '(a) Sending emails after signup in a single Laravel app'),
        t('(ب) كل click في التطبيق لازم يوصل لـ analytics و fraud detection و data lake، مع إمكانية replay', '(b) Every click must reach analytics, fraud detection and a data lake, with replay'),
        t('(ج) إشعار كل الـ WebSocket servers إن مستخدم أونلاين', '(c) Tell all WebSocket servers a user came online'),
      ],
      solution: {
        lang: 'text',
        code: `(a) Laravel queue on Redis (or SQS): simple job queue, retries, Horizon dashboard.
(b) Kafka: high throughput, 3 independent consumer groups, retention enables replay.
(c) Redis Pub/Sub: ephemeral presence broadcast; a missed message is harmless
    because presence is refreshed by heartbeats.`,
      },
      explanation: t('المعيار: هل الرسالة لازم توصل؟ كام consumer مستقل؟ محتاج replay؟ قد إيه الحجم؟', 'Criteria: must the message arrive? How many independent consumers? Is replay needed? What volume?'),
    },
  ],
  interview: [
    {
      q: t('امتى تختار Kafka وامتى RabbitMQ؟', 'When do you choose Kafka versus RabbitMQ?'),
      a: t(
        'RabbitMQ: task/work queues، routing مرن (topic/headers exchanges)، per-message ack و DLQ و priorities، throughput متوسط. Kafka: event streaming بحجم ضخم، retention و replay، أكتر من consumer group مستقل على نفس الداتا، ترتيب per-key، و event sourcing/CDC. Kafka أتقل في التشغيل؛ managed (MSK، Confluent) بيسهلها.',
        'RabbitMQ: task/work queues, flexible routing (topic/headers exchanges), per-message ack, DLQs and priorities, moderate throughput. Kafka: high-volume event streaming, retention and replay, many independent consumer groups on the same data, per-key ordering, and event sourcing/CDC. Kafka is heavier to operate; managed offerings (MSK, Confluent) help.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('الـ consumer lag في Kafka بيزيد باستمرار. تعمل إيه؟', 'Kafka consumer lag keeps growing. What do you do?'),
      a: t(
        'أشوف هل الـ handler بطيء (DB، external API) ولا الـ consumers قليلة. لو فيه partitions أكتر من الـ consumers أزود consumers؛ لو لأ لازم أزود partitions (وده بيأثر على توزيع الـ keys). أحسن الـ handler: batching، تقليل الـ round trips، async I/O. وأتأكد إن مفيش rebalancing متكرر بسبب `session.timeout` و handlers طويلة.',
        'Check whether the handler is slow (DB, external API) or consumers are too few. If partitions exceed consumers, add consumers; otherwise add partitions (which changes key distribution). Optimise the handler: batching, fewer round trips, async I/O. Ensure there is no frequent rebalancing caused by `session.timeout` and long handlers.',
      ),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['caching-messaging-redis', 'caching-messaging-background-jobs', 'caching-messaging-reliable-messaging', 'distributed', 'backend-arch'],
  realWorld: [
    t('LinkedIn بنت Kafka أصلاً عشان تنقل activity events بتريليونات الرسائل يومياً.', 'LinkedIn originally built Kafka to move activity events at trillions of messages per day.'),
    t('شركات التوصيل بتستخدم RabbitMQ أو SQS لتوزيع الطلبات على workers التسعير والإشعارات.', 'Delivery companies use RabbitMQ or SQS to dispatch orders to pricing and notification workers.'),
  ],
};
export default lesson;
