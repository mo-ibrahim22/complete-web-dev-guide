import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'scalability-service-communication',
  title: t('التواصل بين الـ Services: Sync مقابل Async و REST و GraphQL و gRPC', 'Service Communication: Sync vs Async, REST, GraphQL and gRPC'),
  summary: t(
    'إمتى الـ service تنادي التانية مباشرة (sync) وإمتى تبعت event (async)، تأثير كل اختيار على الـ availability والـ latency والـ coupling، ومقارنة REST و GraphQL و gRPC لما الـ traffic يكبر.',
    'When a service should call another directly (sync) versus publish an event (async), how each choice affects availability, latency and coupling, and how REST, GraphQL and gRPC compare as traffic grows.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('تصميم الـ APIs على نطاق واسع', 'APIs at scale'),
  prerequisites: ['scalability-webhooks'],
  objectives: [
    t('تحسب تأثير سلسلة sync calls على الـ availability والـ latency', 'Compute how a chain of sync calls affects availability and latency'),
    t('تختار بين request/response و events و commands', 'Choose between request/response, events and commands'),
    t('تقارن REST و GraphQL و gRPC وتعرف مشاكل كل واحد على scale', 'Compare REST, GraphQL and gRPC and their at-scale pitfalls'),
  ],
  sections: [
    sec('sync-vs-async', t('Sync مقابل Async', 'Sync vs async'), [
      p(
        "**Sync**: الـ order-service بتنادي `inventory-service` وتستنى الرد — زي ما تتصل بالمطعم وتستنى على الخط. **Async**: الـ order-service بتنشر event `OrderPlaced` على broker وتكمل، واللي مهتم يسمع — زي ما تبعت رسالة واتساب وتكمل يومك. الفرق مش تقني بس؛ ده بيحدد **مين بيقع لما مين يقع**.",
        "**Sync**: order-service calls `inventory-service` and waits — like phoning the restaurant and holding the line. **Async**: order-service publishes an `OrderPlaced` event to a broker and moves on; whoever cares listens — like sending a WhatsApp message and getting on with your day. The difference is not merely technical; it decides **who goes down when whom goes down**.",
      ),
      diagram(`
        flowchart TB
          subgraph S["Sync chain"]
            A1["API"] --> B1["orders 99.9%"] --> C1["inventory 99.9%"] --> D1["pricing 99.9%"]
          end
          subgraph E["Async with events"]
            A2["API"] --> B2["orders"]
            B2 -->|"OrderPlaced"| K[("Broker")]
            K --> C2["inventory"]
            K --> D2["email"]
            K --> F2["analytics"]
          end
      `),
      p(
        "الحسبة المهمة: لو request لازم يعدي على 3 services كل واحدة 99.9%، الـ availability الكلية `0.999³ ≈ 99.7%` — يعني من 43 دقيقة downtime في الشهر لـ ~130. والـ latency بتتجمع: p99 للسلسلة أسوأ من p99 أي واحدة لوحدها. في الـ async، الـ order يتقبل حتى لو الـ email service واقعة؛ الـ events هتستنى في الـ broker.",
        "The key arithmetic: if a request must traverse three services at 99.9% each, overall availability is `0.999³ ≈ 99.7%` — from 43 minutes of monthly downtime to ~130. Latency also adds up: the chain’s p99 is worse than any single service’s. With async, the order is accepted even if the email service is down; events wait in the broker.",
      ),
      table(
        [t('الجانب', 'Aspect'), 'Sync (HTTP/gRPC)', 'Async (events/queues)'],
        [t('الـ Coupling', 'Coupling'), t('Temporal: الاتنين لازم يبقوا شغالين', 'Temporal: both must be up'), t('مفصولين في الوقت', 'Decoupled in time')],
        [t('الـ Consistency', 'Consistency'), t('أسهل تبقى immediate', 'Easier to make immediate'), t('Eventual — لازم UI يتعامل معاه', 'Eventual — the UI must cope')],
        [t('الـ Debugging', 'Debugging'), t('stack واضح', 'Clear call stack'), t('محتاج tracing و correlation IDs', 'Needs tracing and correlation IDs')],
        [t('امتصاص الـ spikes', 'Absorbing spikes'), t('الـ spike بيوصل لكل السلسلة', 'Spikes hit the whole chain'), t('الـ queue بتعمل buffer', 'The queue buffers')],
        [t('مناسب لـ', 'Good for'), t('Queries، حاجة المستخدم مستنيها دلوقتي', 'Queries, anything the user awaits now'), t('Side effects، fan-out، شغل طويل', 'Side effects, fan-out, long work')],
      ),
    ]),
    sec('patterns', t('أنماط الرسائل', 'Messaging patterns'), [
      ul(
        ["**Command** (`ReserveStock`): رسالة لـ service معينة \"اعمل كذا\". ليها owner واحد وممكن ترد بنجاح/فشل.", "**Command** (`ReserveStock`): a message to a specific service \"do this\". One owner, may reply with success/failure."],
        ["**Event** (`OrderPlaced`): \"حصل كذا\" بصيغة الماضي. الـ publisher مايعرفش مين بيسمع — ده اللي بيقلل الـ coupling.", "**Event** (`OrderPlaced`): \"this happened\", past tense. The publisher does not know who listens — that is what reduces coupling."],
        ["**Async request/reply**: `202 Accepted` + `Location: /jobs/123` والعميل يعمل poll أو ياخد webhook — للشغل الطويل زي تقرير PDF.", "**Async request/reply**: `202 Accepted` + `Location: /jobs/123`, then the client polls or receives a webhook — for long work like a PDF report."],
      ),
      code('typescript', `
        // Sync: the user needs the price NOW to show checkout
        const price = await pricingClient.quote({ sku, qty }, { timeoutMs: 300 });

        // Async: side effects after the order is committed (via outbox)
        const order = await db.transaction(async tx => {
          const o = await tx.orders.insert({ userId, items, total: price.total, status: 'pending' });
          await tx.outbox.insert({ type: 'OrderPlaced', aggregateId: o.id, payload: { orderId: o.id, items } });
          return o;
        });
        return res.status(201).json({ id: order.id, status: 'pending' });

        // Long job: async request/reply
        app.post('/reports', async (req, res) => {
          const job = await queue.add('sales-report', { range: req.body.range, userId: req.user.id });
          res.status(202).location(\`/reports/jobs/\${job.id}\`).json({ jobId: job.id });
        });
      `, {
        notes: [
          [2, 'الـ timeout أقصر من الـ budget بتاع الـ request كله — شوف [[distributed-resilience]].', 'The timeout is shorter than the whole request budget — see [[distributed-resilience]].'],
          ['5-9', 'الـ outbox بيضمن إن الـ event مايضيعش ولا يتبعت لـ order اتعمله rollback.', 'The outbox guarantees the event is neither lost nor sent for a rolled-back order.'],
          [15, '`202` + `Location`: العميل يعرف يسأل فين على النتيجة.', '`202` + `Location`: the client knows where to check for the result.'],
        ],
      }),
      warn(
        "الـ async مش مجاني: الـ order بقى `pending` لحد ما الـ inventory يأكد، فلازم UI يعرض الحالة دي، ولازم تتعامل مع الفشل بـ compensation (saga — شوف [[distributed-transactions]]) بدل rollback.",
        "Async is not free: the order is `pending` until inventory confirms, so the UI must show that state, and failure needs compensation (a saga — see [[distributed-transactions]]) instead of a rollback.",
      ),
    ]),
    sec('protocols', t('REST و GraphQL و gRPC على Scale', 'REST, GraphQL and gRPC at scale'), [
      table(
        [t('الجانب', 'Aspect'), 'REST (JSON/HTTP)', 'GraphQL', 'gRPC (Protobuf/HTTP/2)'],
        [t('أنسب لـ', 'Best for'), t('Public APIs، CRUD، caching', 'Public APIs, CRUD, caching'), t('Clients كتير بشاشات مختلفة', 'Many clients with varied screens'), t('Service-to-service داخلي', 'Internal service-to-service')],
        [t('الـ Caching', 'Caching'), t('HTTP/CDN caching طبيعي بالـ URL', 'Natural HTTP/CDN caching by URL'), t('صعب (POST واحد) — persisted queries', 'Hard (single POST) — persisted queries'), t('مفيش HTTP caching', 'No HTTP caching')],
        [t('الـ Payload', 'Payload'), t('JSON نصي، over-fetching', 'Text JSON, over-fetching'), t('العميل ياخد اللي محتاجه بالظبط', 'Client gets exactly what it asks for'), t('Binary، أصغر 3–10× وأسرع في الـ parsing', 'Binary, 3–10× smaller and faster to parse')],
        ['Contract', 'OpenAPI', 'Schema (SDL)', t('`.proto` + codegen بـ types', '`.proto` + typed codegen')],
        ['Streaming', t('SSE / chunked', 'SSE / chunked'), 'Subscriptions', t('Bidirectional streaming أصلي', 'Native bidirectional streaming')],
        [t('مشكلة على scale', 'At-scale pitfall'), t('Chatty APIs (N calls للشاشة)', 'Chatty APIs (N calls per screen)'), t('N+1 في الـ resolvers، queries تقيلة من العميل', 'N+1 in resolvers, expensive client queries'), t('Browser محتاج gRPC-Web proxy؛ L4 LB بيوزع غلط', 'Browsers need a gRPC-Web proxy; L4 LBs balance poorly')],
      ),
      code('graphql', `
        # A malicious or careless client can request this:
        query {
          users(first: 100) {
            orders(first: 100) {
              items(first: 100) { product { reviews(first: 100) { author { name } } } }
            }
          }
        }
      `, {
        title: t('ليه GraphQL محتاج حماية', 'Why GraphQL needs guarding'),
        notes: [[3, 'ممكن يطلب ملايين الـ nodes. الحل: query depth/complexity limits، pagination إجبارية، persisted queries للـ public clients، و DataLoader ضد الـ N+1.', 'This can request millions of nodes. Fix: depth/complexity limits, mandatory pagination, persisted queries for public clients, and DataLoader against N+1.']],
      }),
      code('text', `
        syntax = "proto3";
        package inventory.v1;

        service Inventory {
          rpc Reserve(ReserveRequest) returns (ReserveReply);
        }
        message ReserveRequest {
          string order_id = 1;
          repeated Line lines = 2;
        }
        message Line { string sku = 1; int32 qty = 2; }
        message ReserveReply { bool ok = 1; repeated string out_of_stock = 2; }
      `, {
        title: t('gRPC contract', 'A gRPC contract'),
        notes: [
          [2, 'الـ package فيه version (`v1`) — الـ breaking changes تروح `v2`.', 'The package carries a version (`v1`) — breaking changes go to `v2`.'],
          [9, 'أرقام الـ fields هي اللي بتتبعت على الشبكة؛ ماتغيرهاش ولا تعيد استخدامها بعد ما تمسح field.', 'Field numbers go on the wire; never change or reuse them after deleting a field.'],
        ],
      }),
      tip(
        "gRPC بيستخدم HTTP/2 connection واحدة طويلة بتعمل multiplex لكل الـ calls. الـ L4 load balancer بيوزع **connections** مش requests، فكل الـ traffic ممكن يروح لـ pod واحد. الحل: L7 LB بيفهم HTTP/2 (Envoy، Linkerd) أو client-side load balancing.",
        "gRPC uses one long-lived HTTP/2 connection multiplexing every call. An L4 load balancer balances **connections**, not requests, so all traffic may land on one pod. Fix: an HTTP/2-aware L7 LB (Envoy, Linkerd) or client-side load balancing.",
      ),
    ]),
    sec('pagination', t('الـ Pagination على Scale', 'Pagination at scale'), [
      p(
        "`OFFSET 100000 LIMIT 20` بيخلي الـ DB تقرا وترمي 100 ألف صف — بيبطأ كل ما تنزل. كمان لو صف اتضاف وإنت بتقلب، هتشوف عنصر مكرر أو يفوتك واحد. الحل: **cursor (keyset) pagination** — بتقول \"هات اللي بعد آخر واحد شفته\".",
        "`OFFSET 100000 LIMIT 20` makes the DB read and discard 100k rows — slower the deeper you go. And if a row is inserted while paging, you see duplicates or miss items. The fix: **cursor (keyset) pagination** — \"give me what comes after the last item I saw\".",
      ),
      code('sql', `
        -- index: (created_at DESC, id DESC)
        SELECT id, created_at, total FROM orders
        WHERE user_id = $1
          AND (created_at, id) < ($2, $3)        -- values decoded from the cursor
        ORDER BY created_at DESC, id DESC
        LIMIT 21;                                 -- one extra row tells us hasNext
      `, {
        notes: [
          [4, 'Row comparison على (created_at, id) — الـ `id` بيكسر التعادل لو اتنين ليهم نفس الوقت.', 'Row comparison on (created_at, id) — `id` breaks ties between equal timestamps.'],
          [6, 'نجيب 21 ونرجع 20: لو جه الـ 21 يبقى فيه صفحة بعدها.', 'Fetch 21 and return 20: if the 21st exists there is a next page.'],
        ],
      }),
      table(
        [t('الأسلوب', 'Approach'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
        ['Offset', t('تقدر تنط لصفحة 50', 'Can jump to page 50'), t('بطيء في العمق، نتايج متلخبطة مع الـ inserts', 'Slow when deep, unstable with inserts')],
        ['Cursor / keyset', t('ثابت السرعة، مستقر', 'Constant speed, stable'), t('مفيش \"اذهب لصفحة N\"، الـ sort لازم index', 'No \"go to page N\"; sort needs an index')],
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "**Distributed monolith**: microservices بتنادي بعض sync في كل request، وأي deploy محتاج كل الفرق. خدت تعقيد الـ distributed systems من غير الاستقلالية.",
        "**Distributed monolith**: microservices that call each other synchronously on every request and need every team for each deploy. You took on distributed-systems complexity without the independence.",
      ),
      mistake(
        "تعمل events \"anemic\" فيها `{ orderId }` بس، فكل consumer لازم ينادي الـ order-service sync عشان يجيب التفاصيل — رجعت الـ coupling تاني. حط الداتا اللي الـ consumers محتاجينها في الـ event (event-carried state transfer).",
        "Publishing \"anemic\" events containing only `{ orderId }`, so every consumer must call order-service synchronously for details — coupling is back. Put the data consumers need in the event (event-carried state transfer).",
      ),
      best(
        "قاعدة عملية: **queries sync، side effects async**. اللي المستخدم مستنيه في الـ response يبقى sync بـ timeout وfallback؛ أي حاجة تانية (إيميل، analytics، search indexing، loyalty points) تبقى event.",
        "Rule of thumb: **queries sync, side effects async**. Whatever the user awaits in the response is sync with a timeout and fallback; everything else (email, analytics, search indexing, loyalty points) becomes an event.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('4 services sync كل واحدة 99.9%. الـ availability تقريباً؟', 'Four sync services at 99.9% each. Approximate availability?'),
      options: ['99.9%', '99.6%', '99.99%', '96%'],
      answer: 1,
      explanation: t('0.999⁴ ≈ 0.996.', '0.999⁴ ≈ 0.996.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إرسال إيميل تأكيد بعد الأوردر الأنسب يبقى…', 'Sending an order confirmation email is best done…'),
      options: [t('Sync جوه الـ request', 'Synchronously inside the request'), t('Async بـ event', 'Asynchronously via an event'), t('من الـ frontend', 'From the frontend'), t('بـ cron كل ساعة', 'By an hourly cron')],
      answer: 1,
      explanation: t('المستخدم مش مستنيه، ووقوع الـ email service مايوقفش الأوردرات.', 'The user does not wait for it, and an email outage should not block orders.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه gRPC ورا L4 load balancer ممكن يوزع غلط؟', 'Why might gRPC behind an L4 load balancer balance poorly?'),
      options: [t('عشان Protobuf', 'Because of Protobuf'), t('عشان HTTP/2 connection واحدة طويلة بتشيل كل الـ calls', 'One long-lived HTTP/2 connection carries all calls'), t('عشان TLS', 'TLS'), t('مش بيوزع غلط', 'It does not')],
      answer: 1,
      explanation: t('الـ L4 بيوزع connections؛ محتاج L7 أو client-side balancing.', 'L4 balances connections; you need L7 or client-side balancing.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('صنّف الـ interactions في checkout', 'Classify the checkout interactions'),
      difficulty: 'intermediate',
      requirements: [
        t('الخطوات: حساب السعر، حجز المخزون، الدفع، إيميل، نقاط الولاء، تحديث الـ search index، إشعار المطعم', 'Steps: price quote, stock reservation, payment, email, loyalty points, search-index update, restaurant notification'),
        t('حدد لكل خطوة sync ولا async وليه', 'Mark each sync or async and justify'),
      ],
      solution: {
        lang: 'text',
        code: `price quote          -> sync (user sees total now), 300ms timeout, cached fallback
stock reservation    -> sync OR async saga step; sync if you must say "out of stock" immediately
payment              -> sync redirect/3DS with idempotency key; confirmation via webhook (async)
email                -> async event OrderPlaced
loyalty points       -> async event OrderPaid
search index update  -> async (CDC / event)
restaurant notify    -> async event, pushed via websocket by notification service`,
      },
      explanation: t('اللي بيأثر على الـ response الحالي sync بـ timeout؛ الباقي events عشان وقوعه مايوقفش البيع.', 'Whatever shapes the current response is sync with a timeout; the rest are events so their failure never blocks sales.'),
    },
  ],
  interview: [
    {
      q: t('إمتى تختار gRPC بدل REST؟', 'When would you choose gRPC over REST?'),
      a: t("للـ internal service-to-service فيه calls كتير والـ latency والـ payload size مهمين، وعايز contract typed بـ codegen لأكتر من لغة، أو محتاج streaming. REST أحسن للـ public APIs والـ browsers والـ HTTP caching وسهولة الـ debugging بـ curl. كتير من الأنظمة: REST/GraphQL على الـ edge و gRPC جوه.", "For internal service-to-service traffic with many calls where latency and payload size matter, when you want a typed contract with multi-language codegen, or need streaming. REST is better for public APIs, browsers, HTTP caching and easy curl debugging. Many systems use REST/GraphQL at the edge and gRPC inside."),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('الـ checkout بقى بطيء ويقع كل ما أي service تقع. هتعمل إيه؟', 'Checkout became slow and fails whenever any service fails. What do you do?'),
      a: t("أرسم الـ call graph بالـ tracing وأشوف مين في الـ critical path. أشيل كل side effect من الـ path وأحوله لـ events عبر outbox. اللي فاضل sync: timeouts بـ budget، circuit breakers، fallbacks (سعر من cache، تقدير وقت توصيل default)، والـ calls المستقلة بالتوازي. وأقيس الـ p99 قبل وبعد.", "Map the call graph with tracing to find what sits on the critical path. Move every side effect off it into events via an outbox. For what remains sync: budgeted timeouts, circuit breakers, fallbacks (cached price, default delivery estimate), and parallelise independent calls. Measure p99 before and after."),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['scalability-api-gateway', 'scalability-webhooks', 'scalability-performance', 'caching-messaging-brokers', 'distributed-resilience', 'distributed-transactions'],
  realWorld: [
    t('Uber و Netflix بيستخدموا gRPC/Thrift جوه و REST/GraphQL للـ clients.', 'Uber and Netflix use gRPC/Thrift internally and REST/GraphQL for clients.'),
    t('Shopify بيقدم GraphQL Admin API بـ cost-based rate limiting حسب تعقيد الـ query.', 'Shopify offers a GraphQL Admin API with cost-based rate limiting by query complexity.'),
    t('Slack و Twitter/X APIs بتستخدم cursor pagination.', 'Slack and Twitter/X APIs use cursor pagination.'),
  ],
};

export default lesson;
