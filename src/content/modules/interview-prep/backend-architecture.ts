import { t, p, table, tip, diagram, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-backend-architecture',
    title: t('أسئلة إنترفيو: معمارية الباك إند', 'Interview Questions: Backend Architecture'),
    summary: t(
      "Monolith vs microservices، الـ layered و hexagonal، الـ queues، الـ outbox والـ saga، الـ CQRS، الـ resilience، الـ scaling للداتابيز، والـ observability.",
      'Monolith vs microservices, layered and hexagonal architecture, queues, outbox and saga, CQRS, resilience, database scaling, and observability.',
    ),
    difficulty: 'advanced',
    minutes: 30,
    group: t('الـ APIs ومعمارية الـ Backend', 'APIs and Backend Architecture'),
    prerequisites: ['backend-arch', 'interview-prep-api-design'],
    objectives: [
      t('تبرر اختيار معماري (monolith، modular monolith، microservices) بناءً على الفريق والـ domain مش الموضة', 'Justify an architectural choice (monolith, modular monolith, microservices) based on team and domain, not fashion'),
      t('تشرح الـ consistency بين services: outbox، saga، idempotent consumers', 'Explain consistency across services: outbox, saga, idempotent consumers'),
      t('تتكلم بثقة عن الـ resilience (timeouts، retries، circuit breakers) والـ observability', 'Speak confidently about resilience (timeouts, retries, circuit breakers) and observability'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          "أسئلة الـ backend architecture بتختبر حاجة واحدة: هل بتفهم **الـ trade-offs**؟ مفيش إجابة صح مطلقة؛ الإجابة القوية دايمًا شكلها \"يعتمد على X و Y، وفي الحالة دي هختار Z عشان...\". راجع [[backend-arch]] و [[patterns]] و [[interview-prep-api-design]].",
          'Backend architecture questions test one thing: do you understand **trade-offs**? There is no absolute right answer; a strong answer always looks like "it depends on X and Y, and in this case I would pick Z because...". Review [[backend-arch]], [[patterns]] and [[interview-prep-api-design]].',
        ),
        table(
          [t('الموضوع', 'Topic'), t('سؤال نموذجي', 'Typical question')],
          ['Monolith vs microservices', t('إمتى تقسم السيستم؟', 'When do you split the system?')],
          ['Layering', t('Clean / Hexagonal، والـ dependency rule', 'Clean / Hexagonal, and the dependency rule')],
          ['Async', t('Queue ولا HTTP call؟', 'Queue or HTTP call?')],
          ['Consistency', 'Outbox, saga, 2PC'],
          ['Resilience', 'Timeouts, retries, circuit breaker, bulkhead'],
          ['Data', 'Read replicas, sharding, CQRS'],
          ['Ops', 'Logs, metrics, traces, SLOs'],
        ),
        diagram(`
          flowchart LR
            C["Client"] --> G["API Gateway"]
            G --> O["Orders service"]
            G --> U["Users service"]
            O --> DB1[("Orders DB")]
            O --> OB["Outbox table"]
            OB --> R["Relay"] --> B["Message broker"]
            B --> P["Payments service"]
            B --> N["Notifications service"]
        `),
        tip(
          "لما تتسأل سؤال معماري، اذكر **إيه اللي هتخسره** بالاختيار ده. الـ senior بيتعرف من إنه بيذكر الـ cost مش بس الـ benefit.",
          'When asked an architecture question, state **what you lose** with your choice. Seniors are recognized by naming the cost, not just the benefit.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('Monolith ولا microservices لـ startup جديدة؟', 'Monolith or microservices for a new startup?'),
        a: t(
          "في الغالب **modular monolith**. الـ microservices بتحل مشكلة **تنظيمية** (فرق كتير بتعمل deploy بشكل مستقل) وبتدفع تمنها في: network calls بدل function calls، distributed transactions، observability أصعب، deployment pipelines كتير، وdata consistency eventual. Startup بفريق 5 أشخاص والـ domain لسه بيتغير كل أسبوع مش هتعرف ترسم حدود الـ services صح، والحدود الغلط في microservices غالية جدًا تتصلح (distributed monolith). الـ modular monolith: deployable واحد، بس modules بحدود واضحة (كل module له tables بتاعته، ومفيش module بيقرا tables التاني مباشرة، والتواصل عبر public interface أو in-process events). لما module يحتاج scaling مختلف أو فريق مستقل، تطلعه service وحدوده جاهزة.",
          'Usually a **modular monolith**. Microservices solve an **organizational** problem (many teams deploying independently) and you pay for it with: network calls instead of function calls, distributed transactions, harder observability, many deployment pipelines, and eventual consistency. A startup with 5 people and a domain that changes weekly cannot draw service boundaries correctly yet, and wrong boundaries in microservices are very expensive to fix (a distributed monolith). A modular monolith: one deployable, but modules with clear boundaries (each module owns its tables, no module reads another module\'s tables directly, communication goes through a public interface or in-process events). When a module needs different scaling or an independent team, you extract it and the boundary is already there.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [
          t('إيه علامات إن الوقت جه تطلع service؟', 'What are the signs it is time to extract a service?'),
          t('يعني إيه distributed monolith؟', 'What is a distributed monolith?'),
        ],
        mistakes: [
          t('اختيار microservices عشان "Netflix بتستخدمها"', 'Choosing microservices because "Netflix uses them"'),
          t('services مشتركة في نفس الداتابيز وبتعمل joins على tables بعض', 'Services sharing one database and joining each other\'s tables'),
        ],
      },
      {
        q: t('اشرح الـ Clean / Hexagonal Architecture. إيه الـ dependency rule؟', 'Explain Clean / Hexagonal Architecture. What is the dependency rule?'),
        a: t(
          "الفكرة: الـ **domain** (business rules) في النص ومش بيعتمد على أي framework أو DB. الـ dependencies بتشاور **لجوه** بس. الـ domain بيعرّف **ports** (interfaces) زي `OrderRepository` و `PaymentGateway`، والطبقة الخارجية بتعمل **adapters** (Postgres repository، Stripe gateway، HTTP controller). الـ use case (application service) بينسق: ياخد input، ينادي الـ domain، يستخدم الـ ports. الفايدة: تقدر تختبر الـ business logic من غير DB (fake adapters)، وتغير الـ infrastructure من غير ما تلمس الـ domain. التمن: indirection وملفات أكتر — مش مستاهل لـ CRUD بسيط. القاعدة العملية: استخدمه للـ domains اللي فيها rules حقيقية (pricing، billing)، والـ CRUD خليه بسيط.",
          'The idea: the **domain** (business rules) sits at the center and depends on no framework or DB. Dependencies point **inward** only. The domain defines **ports** (interfaces) like `OrderRepository` and `PaymentGateway`, and the outer layer implements **adapters** (Postgres repository, Stripe gateway, HTTP controller). The use case (application service) orchestrates: takes input, calls the domain, uses the ports. Benefit: you can test business logic without a DB (fake adapters) and swap infrastructure without touching the domain. Cost: indirection and more files — not worth it for simple CRUD. Practical rule: use it for domains with real rules (pricing, billing); keep CRUD simple.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `// domain/ports.ts  (inner layer: no framework imports)
export interface OrderRepository {
  findById(id: string): Promise<Order | null>;
  save(order: Order): Promise<void>;
}

// application/cancel-order.ts  (use case)
export class CancelOrder {
  constructor(private orders: OrderRepository, private events: EventBus) {}
  async execute(id: string) {
    const order = await this.orders.findById(id);
    if (!order) throw new NotFound('order');
    order.cancel();                 // business rule lives in the entity
    await this.orders.save(order);
    await this.events.publish(order.pullEvents());
  }
}

// infrastructure/pg-order-repository.ts  (adapter: outer layer)
export class PgOrderRepository implements OrderRepository { /* SQL here */ }` },
        followUps: [t('الـ ORM entity هي نفسها الـ domain entity؟ ليه/ليه لأ؟', 'Is the ORM entity the same as the domain entity? Why or why not?')],
        mistakes: [t('الـ domain بيعمل import لـ ORM decorators أو `Request`', 'The domain importing ORM decorators or `Request`')],
      },
      {
        q: t('إمتى تستخدم message queue بدل HTTP call مباشر بين services؟', 'When do you use a message queue instead of a direct HTTP call between services?'),
        a: t(
          "HTTP (sync) لما الـ caller **محتاج الإجابة دلوقتي** عشان يكمل (مثلا: validate الـ stock قبل ما ترد على اليوزر). Queue (async) لما: 1) الشغل ممكن يتأجل (إيميل، resize صور، analytics). 2) عايز تفصل الـ availability — لو الـ notification service واقعة، الـ orders لازم تشتغل والرسايل تستنى في الـ queue. 3) عايز تمتص الـ spikes (load leveling). 4) فيه consumers كتير لنفس الـ event (fan-out عبر topic). التمن: eventual consistency، debugging أصعب، لازم تتعامل مع at-least-once delivery يعني **duplicates** (consumers لازم يبقوا idempotent)، الـ ordering مش مضمون غير داخل partition، ومحتاج dead-letter queue للرسايل اللي بتفشل على طول.",
          'HTTP (sync) when the caller **needs the answer now** to continue (e.g. validate stock before replying to the user). Queue (async) when: 1) work can be deferred (email, image resizing, analytics). 2) You want to decouple availability — if the notification service is down, orders must still work and messages wait in the queue. 3) You want to absorb spikes (load leveling). 4) Many consumers need the same event (fan-out via a topic). Cost: eventual consistency, harder debugging, at-least-once delivery means **duplicates** (consumers must be idempotent), ordering is only guaranteed within a partition, and you need a dead-letter queue for messages that keep failing.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [
          t('الفرق بين queue (work distribution) و pub/sub topic؟', 'Difference between a queue (work distribution) and a pub/sub topic?'),
          t('إزاي تضمن الترتيب لرسايل نفس الـ order في Kafka؟', 'How do you guarantee ordering of messages for the same order in Kafka?'),
        ],
        mistakes: [t('افتراض exactly-once delivery وعدم عمل dedup في الـ consumer', 'Assuming exactly-once delivery and not deduplicating in the consumer')],
      },
      {
        q: t("الكود بيعمل `db.save(order)` وبعدين `broker.publish('OrderCreated')`. إيه المشكلة وإزاي تحلها؟", "The code does `db.save(order)` then `broker.publish('OrderCreated')`. What is the problem and how do you fix it?"),
        a: t(
          "ده **dual write**: عمليتين على نظامين مفيش بينهم transaction. لو الـ process وقع بعد الـ save وقبل الـ publish، الـ order موجود بس محدش عرف (الدفع مش هيتعمل). لو عكست الترتيب، ممكن تنشر event لـ order الـ transaction بتاعه عمل rollback. الحل: **Transactional Outbox** — في **نفس** الـ DB transaction تكتب الـ order وتكتب row في جدول `outbox`. process منفصل (relay/poller أو CDC زي Debezium) يقرا الـ outbox وينشر للـ broker ويعلّم الـ row إنه اتنشر. ده بيدي at-least-once (ممكن الـ relay ينشر وبعدين يقع قبل ما يعلّم)، فالـ consumers لازم يعملوا dedup بالـ event id.",
          'This is a **dual write**: two operations on two systems with no shared transaction. If the process crashes after the save and before the publish, the order exists but nobody knows (payment never happens). If you reverse the order, you might publish an event for an order whose transaction rolled back. The fix: **Transactional Outbox** — in the **same** DB transaction, write the order and a row into an `outbox` table. A separate process (a relay/poller or CDC such as Debezium) reads the outbox, publishes to the broker, and marks the row as published. This gives at-least-once delivery (the relay may publish then crash before marking), so consumers must dedupe by event id.',
        ),
        level: 'advanced',
        kind: 'debugging',
        code: { lang: 'sql', code: `BEGIN;
INSERT INTO orders (id, user_id, total) VALUES ('ord_1', 42, 2400);
INSERT INTO outbox (id, topic, payload)
  VALUES ('evt_9', 'order.created', '{"orderId":"ord_1"}');
COMMIT;

-- relay (every 200ms, or CDC on the WAL):
SELECT * FROM outbox WHERE published_at IS NULL
ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED;
-- publish each, then:
UPDATE outbox SET published_at = now() WHERE id = ANY($1);` },
        followUps: [t('إزاي الـ consumer يبقى idempotent؟', 'How does the consumer become idempotent?')],
        mistakes: [t('الاعتقاد إن try/catch حوالين الـ publish بيحل المشكلة', 'Believing a try/catch around publish solves the problem')],
      },
      {
        q: t('إزاي تعمل transaction بتلمس 3 services (orders، payments، inventory)؟', 'How do you run a transaction spanning 3 services (orders, payments, inventory)?'),
        a: t(
          "مش بـ 2PC في الغالب (بيقفل resources، الـ coordinator single point of failure، ومعظم الـ brokers والـ NoSQL مش بيدعموه). بنستخدم **Saga**: سلسلة local transactions، كل واحدة ليها **compensating action**. مثال: create order (PENDING) ← reserve stock ← charge payment ← confirm order. لو الـ payment فشل: release stock ← cancel order. نوعين: **choreography** (كل service بتسمع events وترد بـ events — بسيط لخطوات قليلة بس الـ flow متوزع ومش واضح) و **orchestration** (orchestrator مركزي، زي state machine أو Temporal، بيقول لكل service تعمل إيه — أوضح وأسهل في الـ monitoring للـ flows الطويلة). خلي بالك: الـ saga مفيهاش isolation، فممكن حد يشوف حالة وسطية؛ بنحلها بـ semantic locks زي status = PENDING.",
          'Usually not with 2PC (it locks resources, the coordinator is a single point of failure, and most brokers and NoSQL stores do not support it). We use a **Saga**: a sequence of local transactions, each with a **compensating action**. Example: create order (PENDING) -> reserve stock -> charge payment -> confirm order. If payment fails: release stock -> cancel order. Two styles: **choreography** (each service listens to events and reacts with events — simple for few steps but the flow is scattered and implicit) and **orchestration** (a central orchestrator, e.g. a state machine or Temporal, tells each service what to do — clearer and easier to monitor for long flows). Note: sagas lack isolation, so others may observe intermediate states; we handle that with semantic locks such as status = PENDING.',
        ),
        level: 'advanced',
        kind: 'system-design',
        followUps: [t('لو الـ compensation نفسها فشلت تعمل إيه؟', 'What if the compensation itself fails?')],
        mistakes: [t('تجاهل إن الـ compensations لازم تكون idempotent وقابلة للـ retry', 'Ignoring that compensations must be idempotent and retryable')],
      },
      {
        q: t('Service بتنادي payment provider بطيء وأحيانًا بيقع. إزاي تحمي السيستم؟', 'A service calls a slow, occasionally failing payment provider. How do you protect the system?'),
        a: t(
          "طبقات: 1) **Timeout** دايمًا (connect + read)؛ من غيره الـ threads/connections بتستنى للأبد وتقع كل حاجة. 2) **Retries** بس للأخطاء الـ transient (timeouts، 503، 429) مع **exponential backoff + jitter** وعدد محدود، وبس لو العملية idempotent (idempotency key للدفع). 3) **Circuit breaker**: بعد نسبة فشل معينة يفتح ويرجع error فورًا لفترة، وبعدين half-open يجرب request واحد. ده بيمنع إنك تضرب service واقعة وتستهلك resources. 4) **Bulkhead**: pool منفصل للـ provider ده عشان بطئه مايستهلكش كل الـ connections. 5) **Fallback**: queue الدفع وارجع 'processing' لليوزر. وكلها مع metrics.",
          'Layers: 1) **Timeouts** always (connect + read); without them threads/connections wait forever and everything falls over. 2) **Retries** only for transient errors (timeouts, 503, 429) with **exponential backoff + jitter** and a cap, and only if the operation is idempotent (an idempotency key for payments). 3) **Circuit breaker**: after a failure-rate threshold it opens and fails fast for a period, then half-opens to try one request. This avoids hammering a down service and wasting resources. 4) **Bulkhead**: a separate pool for this provider so its slowness cannot exhaust every connection. 5) **Fallback**: queue the payment and return "processing" to the user. All of it with metrics.',
        ),
        level: 'mid',
        kind: 'scenario',
        code: { lang: 'typescript', code: `async function withRetry<T>(fn: () => Promise<T>, max = 3): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= max || !isTransient(err)) throw err;
      const base = 100 * 2 ** attempt;              // 100, 200, 400ms
      const delay = base / 2 + Math.random() * base / 2; // jitter
      await new Promise(r => setTimeout(r, delay));
    }
  }
}` },
        followUps: [t('ليه الـ jitter مهم؟ (thundering herd)', 'Why does jitter matter? (thundering herd)')],
        mistakes: [t('retry في كل طبقة (client + gateway + service) فتتضاعف الـ requests بشكل أسي', 'Retrying at every layer (client + gateway + service), multiplying requests exponentially')],
      },
      {
        q: t('الداتابيز بقت الـ bottleneck. إيه الخطوات بالترتيب؟', 'The database became the bottleneck. What are the steps, in order?'),
        a: t(
          "من الأرخص للأغلى: 1) **قيس**: slow query log و `EXPLAIN ANALYZE`؛ غالبًا index ناقص أو N+1. 2) **Indexes و query fixes**. 3) **Connection pooling** (PgBouncer) لو المشكلة عدد connections. 4) **Caching** للقراءات المتكررة (Redis، cache-aside) مع خطة invalidation. 5) **Read replicas** للـ reads — مع الانتباه لـ replication lag (read-your-own-writes: اقرا من الـ primary بعد الكتابة مباشرة). 6) **Vertical scaling** — غالبًا أرخص من الهندسة. 7) **Partitioning** للجداول الضخمة (by date). 8) **Sharding** آخر حاجة: بيكسر الـ joins والـ transactions بين shards، واختيار الـ shard key (مثلا `tenant_id`) قرار صعب تغييره، والـ resharding مؤلم.",
          'Cheapest to most expensive: 1) **Measure**: slow query log and `EXPLAIN ANALYZE`; it is often a missing index or N+1. 2) **Indexes and query fixes**. 3) **Connection pooling** (PgBouncer) if connection count is the issue. 4) **Caching** for hot reads (Redis, cache-aside) with an invalidation plan. 5) **Read replicas** for reads — mind replication lag (read-your-own-writes: read from primary right after writing). 6) **Vertical scaling** — often cheaper than engineering. 7) **Partitioning** for huge tables (by date). 8) **Sharding** last: it breaks cross-shard joins and transactions, the shard key choice (e.g. `tenant_id`) is hard to change, and resharding is painful.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إزاي تختار shard key؟ وإيه هو الـ hot shard؟', 'How do you choose a shard key? What is a hot shard?')],
        mistakes: [t('القفز لـ sharding أو NoSQL قبل ما تبص على الـ query plan', 'Jumping to sharding or NoSQL before looking at the query plan')],
      },
      {
        q: t('يعني إيه CQRS؟ وإمتى يستاهل؟ وإيه علاقته بالـ Event Sourcing؟', 'What is CQRS? When is it worth it? How does it relate to Event Sourcing?'),
        a: t(
          "**CQRS** = فصل الـ write model (commands، بيطبق الـ business rules، normalized) عن الـ read model (queries، denormalized ومتفصل على شكل الشاشات). الـ read model بيتحدث من events (غالبًا async، فهو eventually consistent). يستاهل لما الـ reads والـ writes مختلفين جدًا في الشكل أو الحجم (dashboard بيجمع من 6 tables، أو reads أكتر بـ 100 مرة). **Event Sourcing** = بدل ما تخزن الحالة الحالية، بتخزن كل الـ events (`MoneyDeposited`, `MoneyWithdrawn`) والحالة = replay. بيدي audit كامل و time travel، بس معقد: schema evolution للـ events، snapshots، ومفيش `UPDATE` بسيط. الاتنين مستقلين: CQRS من غير ES شائع جدًا؛ ES تقريبًا دايمًا محتاج CQRS.",
          '**CQRS** = separate the write model (commands, enforces business rules, normalized) from the read model (queries, denormalized and shaped for screens). The read model is updated from events (often async, so it is eventually consistent). Worth it when reads and writes differ greatly in shape or volume (a dashboard joining 6 tables, or 100x more reads). **Event Sourcing** = instead of storing current state, store every event (`MoneyDeposited`, `MoneyWithdrawn`); state = replay. It gives a full audit trail and time travel, but it is complex: event schema evolution, snapshots, and no simple `UPDATE`. They are independent: CQRS without ES is very common; ES almost always needs CQRS.',
        ),
        level: 'advanced',
        kind: 'concept',
        followUps: [t('اليوزر عمل update ومش شايفه في الـ list. تتعامل إزاي مع الـ eventual consistency في الـ UI؟', 'The user updated something and does not see it in the list. How do you handle eventual consistency in the UI?')],
        mistakes: [t('تطبيق CQRS + Event Sourcing على CRUD عادي', 'Applying CQRS + Event Sourcing to plain CRUD')],
      },
      {
        q: t('Request بطيء في production بيعدي على 5 services. هتعرف المشكلة فين إزاي؟', 'A request in production is slow and crosses 5 services. How do you find where the problem is?'),
        a: t(
          "ده بالظبط دور **distributed tracing** (OpenTelemetry): الـ gateway بيولّد trace id وبيتنقل في الـ headers (`traceparent`)، وكل service بتعمل spans بالمدة. تفتح الـ trace في Jaeger/Tempo وتشوف الـ waterfall: مين أخد الوقت، وهل الـ calls sequential وممكن تبقى parallel. الـ three pillars: **logs** (structured JSON مع trace id عشان تربط)، **metrics** (RED: Rate، Errors، Duration، بالـ percentiles p95/p99 مش average)، **traces**. وبتعرّف **SLOs** (مثلا 99% من الـ requests أقل من 300ms) وتعمل alert على الـ error budget burn مش على كل spike.",
          'This is exactly what **distributed tracing** (OpenTelemetry) is for: the gateway generates a trace id that propagates in headers (`traceparent`), and each service records spans with durations. Open the trace in Jaeger/Tempo and look at the waterfall: who took the time, and whether calls are sequential but could be parallel. The three pillars: **logs** (structured JSON carrying the trace id for correlation), **metrics** (RED: Rate, Errors, Duration, using p95/p99 percentiles, not averages), **traces**. Then define **SLOs** (e.g. 99% of requests under 300ms) and alert on error-budget burn, not every spike.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('ليه الـ average latency مضلل؟', 'Why is average latency misleading?')],
        mistakes: [t('logs نصية من غير correlation id بين الـ services', 'Plain-text logs with no correlation id across services')],
      },
      {
        q: t('Sessions ولا JWT للـ authentication في سيستم فيه web و mobile و services؟', 'Sessions or JWT for authentication in a system with web, mobile and services?'),
        a: t(
          "**Server sessions** (session id في `HttpOnly` cookie والبيانات في Redis): revocation فوري (امسح الـ session)، بس محتاج lookup في كل request. **JWT**: stateless، أي service تقدر تتحقق بالـ public key من غير ما تنادي auth service، بس مش ممكن تلغيه قبل ما يخلص. النمط العملي: **access token قصير** (5–15 دقيقة، JWT) + **refresh token** طويل، opaque، متخزن server-side وبيتعمله rotation مع reuse detection. للـ web: خلي الـ tokens في `HttpOnly; Secure; SameSite` cookies مش `localStorage` (XSS). بين الـ services: الـ gateway بيتحقق ويمرر identity، أو mTLS + service tokens.",
          '**Server sessions** (session id in an `HttpOnly` cookie, data in Redis): instant revocation (delete the session), but a lookup per request. **JWT**: stateless, any service can verify with the public key without calling the auth service, but it cannot be revoked before expiry. The practical pattern: a **short access token** (5–15 minutes, JWT) + a long-lived, opaque **refresh token** stored server-side and rotated with reuse detection. For the web: keep tokens in `HttpOnly; Secure; SameSite` cookies, not `localStorage` (XSS). Between services: the gateway verifies and forwards identity, or use mTLS + service tokens.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('اليوزر غيّر الباسورد. إزاي تطرد كل الأجهزة التانية؟', 'The user changed their password. How do you log out all other devices?')],
        mistakes: [t('حط بيانات حساسة في الـ JWT payload (هو encoded مش encrypted)', 'Putting sensitive data in the JWT payload (it is encoded, not encrypted)')],
      },
    ],
    related: ['backend-arch', 'patterns', 'caching-messaging', 'distributed', 'interview-prep-api-design', 'interview-prep-system-design'],
    realWorld: [
      t('Shopify لسه modular monolith ضخم بـ Rails، وده مثال قوي إن الـ monolith المنظم بيوصل لحجم هائل.', 'Shopify still runs a huge modular Rails monolith — strong evidence that a well-organized monolith scales very far.'),
      t('أغلب الـ outages في الـ microservices بتيجي من retries من غير backoff وtimeouts ناقصة، مش من الكود نفسه.', 'Most microservice outages come from retries without backoff and missing timeouts, not from business code.'),
    ],
  },
];
export default lessons;
