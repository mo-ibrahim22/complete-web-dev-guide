import { t, p, h, ul, code, diagram, table, tip, warn, mistake, best, info, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'distributed-fundamentals',
  title: t('أساسيات الأنظمة الموزعة والـ 8 Fallacies', 'Distributed Systems Fundamentals and the 8 Fallacies'),
  summary: t(
    'يعني إيه نظام موزع، ليه بنضطر نعمله، وإيه الافتراضات الغلط (fallacies) اللي بتوقع أي حد بيكتب كود بيكلم network — partial failure، الـ latency، والوقت اللي مش متزامن.',
    'What a distributed system is, why we are forced to build one, and the false assumptions (fallacies) that trip up anyone writing code that talks over a network — partial failure, latency, and clocks that disagree.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['caching-messaging', 'scalability'],
  objectives: [
    t('تعرّف النظام الموزع وتفرق بينه وبين برنامج على جهاز واحد', 'Define a distributed system and contrast it with a single-machine program'),
    t('تحفظ وتشرح الـ 8 Fallacies of Distributed Computing بأمثلة من الكود', 'Recall and explain the 8 Fallacies of Distributed Computing with code examples'),
    t('تفهم الـ partial failure وليه الـ timeout مش معناه إن العملية فشلت', 'Understand partial failure and why a timeout does not mean the operation failed'),
    t('تعرف ليه الساعات (clocks) في الأنظمة الموزعة مش موثوقة وإيه البديل', 'Know why clocks are unreliable in distributed systems and what to use instead'),
  ],
  sections: [
    sec('what', t('يعني إيه نظام موزع؟', 'What is a distributed system?'), [
      p(
        'بص، **النظام الموزع** هو مجموعة أجهزة (nodes) مستقلة بتتكلم مع بعض عن طريق الـ network بس، ومن برة بتبان للمستخدم كأنها نظام واحد. مفيش memory مشتركة ومفيش ساعة واحدة — كل اللي بينهم رسايل (messages) ممكن تتأخر أو تضيع أو توصل مرتين.',
        'A **distributed system** is a set of independent machines (nodes) that communicate only by sending messages over a network, yet appear to the user as one coherent system. There is no shared memory and no shared clock — all they have are messages that may be delayed, lost, or duplicated.',
      ),
      p(
        'أول ما الـ API بتاعك في Express أو Laravel بقى بيكلم database على جهاز تاني، أو Redis، أو Stripe — إنت كده بالفعل بتبني نظام موزع، حتى لو الكود كله في repo واحد. الـ microservices مش شرط؛ الـ network هو الشرط.',
        'The moment your Express or Laravel API talks to a database on another host, to Redis, or to Stripe, you are already building a distributed system — even if all the code lives in one repo. Microservices are not the requirement; the network is.',
      ),
      diagram(`
        flowchart LR
          U["Client"] --> LB["Load Balancer"]
          LB --> A1["API node 1"]
          LB --> A2["API node 2"]
          A1 --> DB[("Postgres primary")]
          A2 --> DB
          DB -. "async replication" .-> R[("Replica")]
          A1 --> C[("Redis")]
          A2 --> Q["Message broker"]
          Q --> W["Worker"]
          W --> EXT["Payment provider"]
      `, t('حتى تطبيق "عادي" فيه 6 أجهزة بتتكلم على الـ network — وكل سهم ممكن يقع.', 'Even an "ordinary" app has six machines talking over the network — and every arrow can fail.')),
      h('ليه بنعمل كده أصلاً؟', 'Why do it at all?'),
      table(
        [t('السبب', 'Reason'), t('المعنى', 'Meaning'), t('مثال', 'Example')],
        [t('Scalability', 'Scalability'), t('جهاز واحد ليه سقف CPU/RAM/disk', 'One machine has a CPU/RAM/disk ceiling'), t('10 API nodes ورا load balancer', '10 API nodes behind a load balancer')],
        [t('Availability / Fault tolerance', 'Availability / fault tolerance'), t('لو جهاز وقع، التاني يكمل', 'If one machine dies, another continues'), t('Postgres replica بتتعمل promote', 'A Postgres replica is promoted')],
        [t('Latency', 'Latency'), t('نقرب الداتا من المستخدم جغرافياً', 'Put data geographically close to users'), t('CDN edge في فرانكفورت للمستخدم في القاهرة', 'A CDN edge in Frankfurt for a user in Cairo')],
        [t('Organizational', 'Organizational'), t('فرق مختلفة تمتلك services مختلفة', 'Different teams own different services'), t('فريق الـ payments مستقل عن فريق الـ catalog', 'Payments team independent of catalog team')],
      ),
      warn(
        'التوزيع مش مجاني. كل function call بقت network call: أبطأ بآلاف المرات، وممكن تفشل بطرق جديدة. القاعدة: ما توزعش غير لما تكون مضطر — [[backend-arch|modular monolith]] كتير بيكون كفاية.',
        'Distribution is not free. Every function call becomes a network call: thousands of times slower and able to fail in new ways. Rule: do not distribute until you must — a [[backend-arch|modular monolith]] is often enough.',
      ),
    ]),
    sec('fallacies', t('الـ 8 Fallacies of Distributed Computing', 'The 8 Fallacies of Distributed Computing'), [
      p(
        'في التسعينات، L. Peter Deutsch ومهندسين في Sun جمعوا 8 افتراضات المبرمجين بيفترضوها من غير ما ياخدوا بالهم — وكل واحد فيهم غلط. كل bug في production تقريباً في الأنظمة الموزعة بيرجع لواحد منهم.',
        'In the 1990s, L. Peter Deutsch and engineers at Sun listed 8 assumptions programmers make without noticing — every one of them false. Nearly every production bug in distributed systems traces back to one of them.',
      ),
      table(
        [t('الـ Fallacy', 'Fallacy'), t('الحقيقة', 'Reality'), t('بتعمل إيه في الكود', 'What you do in code')],
        [t('1. الـ network reliable', '1. The network is reliable'), t('packets بتضيع، connections بتتقطع، switches بتقع', 'Packets drop, connections reset, switches fail'), t('timeouts + retries + idempotency', 'Timeouts + retries + idempotency')],
        [t('2. الـ latency صفر', '2. Latency is zero'), t('نفس الـ datacenter ~0.5ms، بين قارات 100-200ms', 'Same datacenter ~0.5ms, across continents 100–200ms'), t('batch، cache، تجنب chatty APIs', 'Batch, cache, avoid chatty APIs')],
        [t('3. الـ bandwidth مالوش نهاية', '3. Bandwidth is infinite'), t('payload كبير بيخنق الـ link', 'Large payloads saturate the link'), t('pagination، compression، projections', 'Pagination, compression, projections')],
        [t('4. الـ network آمن', '4. The network is secure'), t('أي حد في النص ممكن يقرا/يعدل', 'Anyone in the middle can read or tamper'), t('TLS/mTLS حتى جوه الـ VPC', 'TLS/mTLS even inside the VPC')],
        [t('5. الـ topology ثابتة', '5. Topology does not change'), t('pods بتتعمل وتموت، IPs بتتغير', 'Pods come and go, IPs change'), t('service discovery، ما تعملش hardcode لـ IP', 'Service discovery, never hard-code IPs')],
        [t('6. فيه administrator واحد', '6. There is one administrator'), t('cloud provider، فريق تاني، third-party API', 'Cloud provider, another team, third-party API'), t('contracts، versioning، observability', 'Contracts, versioning, observability')],
        [t('7. الـ transport cost صفر', '7. Transport cost is zero'), t('serialization بتاكل CPU، الـ egress بفلوس', 'Serialization costs CPU, egress costs money'), t('formats كفء، تقليل الـ hops', 'Efficient formats, fewer hops')],
        [t('8. الـ network متجانس', '8. The network is homogeneous'), t('أنظمة ولغات وبروتوكولات مختلفة', 'Different OSes, languages, protocols'), t('بروتوكولات standard: HTTP، gRPC، JSON', 'Standard protocols: HTTP, gRPC, JSON')],
      ),
      code('typescript', `
        // Looks innocent — hides fallacies 1, 2 and 3
        async function getOrderPage(userId: string) {
          const orders = await fetch(\`http://orders:3000/users/\${userId}/orders\`).then(r => r.json());
          const result = [];
          for (const o of orders) {
            // N+1 over the network: 50 orders = 50 round trips
            const product = await fetch(\`http://catalog:3000/products/\${o.productId}\`).then(r => r.json());
            result.push({ ...o, product });
          }
          return result;
        }
      `, {
        title: t('كود بيفترض إن الـ network زي الـ memory', 'Code that treats the network like memory'),
        notes: [
          [3, 'مفيش timeout: لو الـ orders service علّق، الـ request ده هيعلق للأبد ويحجز connection.', 'No timeout: if the orders service hangs, this request hangs forever and holds a connection.'],
          ['5-8', 'N+1 على الـ network: 50 × 2ms = 100ms في نفس الـ DC، و 50 × 150ms = 7.5 ثانية بين regions.', 'N+1 over the network: 50 × 2ms = 100ms in-DC, and 50 × 150ms = 7.5 seconds cross-region.'],
          [3, 'مفيش pagination: مستخدم عنده 20 ألف order هيرجع payload ضخم (fallacy 3).', 'No pagination: a user with 20k orders returns a huge payload (fallacy 3).'],
        ],
      }),
      code('typescript', `
        async function getOrderPage(userId: string) {
          const orders = await fetchJson(
            \`http://orders:3000/users/\${userId}/orders?limit=20\`,
            { timeoutMs: 800 },
          );
          const ids = [...new Set(orders.map((o) => o.productId))];
          // one batched call instead of N
          const products = await fetchJson(
            \`http://catalog:3000/products?ids=\${ids.join(',')}\`,
            { timeoutMs: 800 },
          ).catch(() => []); // degrade gracefully: show orders without product details
          const byId = new Map(products.map((p) => [p.id, p]));
          return orders.map((o) => ({ ...o, product: byId.get(o.productId) ?? null }));
        }

        async function fetchJson(url: string, { timeoutMs }: { timeoutMs: number }) {
          const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
          if (!res.ok) throw new Error(\`\${url} -> \${res.status}\`);
          return res.json();
        }
      `, {
        title: t('نفس الفكرة بعد ما احترمنا الـ network', 'The same idea after respecting the network'),
        notes: [
          ['2-5', 'pagination + timeout صريح.', 'Pagination plus an explicit timeout.'],
          ['7-11', 'call واحد batched بدل N، ولو فشل بنرجع نتيجة ناقصة بدل ما الصفحة كلها تقع (graceful degradation).', 'One batched call instead of N; if it fails we return a partial result instead of failing the whole page (graceful degradation).'],
          [17, '`AbortSignal.timeout` موجود في Node 18+ وبيلغي الـ request فعلاً.', '`AbortSignal.timeout` exists in Node 18+ and actually aborts the request.'],
        ],
      }),
    ]),
    sec('partial-failure', t('الـ Partial Failure: أصعب حاجة في الموضوع', 'Partial failure: the hardest part'), [
      p(
        'على جهاز واحد البرنامج يا شغال يا واقع. في النظام الموزع، **جزء** من النظام ممكن يقع والباقي شغال — وإنت **مش عارف** أنهي جزء. لما تبعت request وما يجيلكش رد، فيه 3 احتمالات ومش هتعرف تفرق بينهم:',
        'On one machine a program is either running or crashed. In a distributed system **part** of the system can fail while the rest runs — and you **cannot tell** which part. When you send a request and get no reply, there are three possibilities you cannot distinguish:',
      ),
      diagram(`
        sequenceDiagram
          participant C as API
          participant P as Payment service
          Note over C,P: Case 1 - request lost
          C-xP: charge 100 EGP
          Note over C,P: Case 2 - server crashed mid-work
          C->>P: charge 100 EGP
          P-->>P: crash before or after charging?
          Note over C,P: Case 3 - response lost or slow
          C->>P: charge 100 EGP
          P--xC: 200 OK charged
          Note over C: all three look identical - a timeout
      `, t('الـ timeout مش معناه "فشل" — معناه "مش عارف".', 'A timeout does not mean "failed" — it means "unknown".')),
      p(
        'تخيل إنك بعت فلوس على InstaPay والأبلكيشن علّق. اتبعتت ولا لأ؟ لو ضغطت تاني ممكن تدفع مرتين. ده بالظبط سبب وجود الـ **idempotency keys**: الـ client بيبعت key ثابت مع الـ request، والـ server لو شافه قبل كده بيرجع نفس النتيجة من غير ما ينفذ تاني.',
        'Imagine sending money on a banking app and it freezes. Did it go through? Tap again and you may pay twice. That is exactly why **idempotency keys** exist: the client sends a stable key with the request, and if the server has seen it before it returns the same result without executing again.',
      ),
      code('typescript', `
        // Express handler: safe to retry because of the idempotency key
        app.post('/payments', async (req, res) => {
          const key = req.header('Idempotency-Key');
          if (!key) return res.status(400).json({ error: 'Idempotency-Key required' });

          const existing = await db.payment.findUnique({ where: { idempotencyKey: key } });
          if (existing) return res.status(200).json(existing); // replay, do not charge again

          const payment = await db.payment.create({
            data: { idempotencyKey: key, amount: req.body.amount, status: 'pending' },
          }); // unique index on idempotencyKey protects against concurrent duplicates
          const result = await psp.charge({ amount: payment.amount, reference: key });
          const saved = await db.payment.update({ where: { id: payment.id }, data: { status: result.status } });
          res.status(201).json(saved);
        });
      `, {
        notes: [
          [6, 'لو نفس الـ key جه تاني (retry بعد timeout) بنرجع النتيجة القديمة.', 'If the same key arrives again (a retry after a timeout) we return the stored result.'],
          ['9-11', 'الـ unique index في الـ DB هو اللي بيحمي من اتنين retries وصلوا في نفس اللحظة — مش الـ `if`.', 'The DB unique index is what protects against two retries arriving at the same instant — not the `if`.'],
          [12, 'بنبعت نفس الـ key للـ payment provider عشان هو كمان يعمل dedupe.', 'We pass the same key to the payment provider so it deduplicates too.'],
        ],
      }),
      info(
        'الموضوع ده بالتفصيل (retries، backoff، circuit breakers) في [[distributed-resilience]]، والـ idempotency على مستوى الـ API في [[scalability]].',
        'This is covered in depth (retries, backoff, circuit breakers) in [[distributed-resilience]], and API-level idempotency in [[scalability]].',
      ),
    ]),
    sec('time', t('الوقت والساعات: ما تثقش في `Date.now()`', 'Time and clocks: do not trust `Date.now()`'), [
      p(
        'كل جهاز ليه ساعة بتنحرف (clock drift) بمعدل ممكن يوصل لعشرات الـ ms في اليوم، والـ NTP بيصلحها بقفزات — يعني الساعة ممكن **ترجع لورا**. عشان كده لو اتنين nodes كتبوا نفس الـ record، مقارنة الـ timestamps عشان تعرف مين "الأحدث" (last-write-wins) ممكن تمسح داتا صح.',
        'Every machine\'s clock drifts (possibly tens of ms per day), and NTP corrects it in jumps — meaning a clock can **go backwards**. So if two nodes write the same record, comparing timestamps to decide who is "newest" (last-write-wins) can silently discard correct data.',
      ),
      table(
        [t('نوع الساعة', 'Clock type'), t('بتستخدمها في', 'Use it for'), t('ما تستخدمهاش في', 'Do not use it for')],
        [t('Wall clock (`Date.now()`)', 'Wall clock (`Date.now()`)'), t('عرض الوقت للمستخدم، logs', 'Showing time to users, logs'), t('قياس مدة، ترتيب events بين أجهزة', 'Measuring durations, ordering events across machines')],
        [t('Monotonic (`performance.now()`, `process.hrtime`)', 'Monotonic (`performance.now()`, `process.hrtime`)'), t('قياس latency و timeouts على نفس الجهاز', 'Measuring latency and timeouts on one machine'), t('المقارنة بين أجهزة مختلفة', 'Comparing across machines')],
        [t('Logical clocks (Lamport, vector)', 'Logical clocks (Lamport, vector)'), t('ترتيب events سببياً بين nodes', 'Causally ordering events across nodes'), t('معرفة الوقت الفعلي', 'Knowing the actual time')],
        [t('Version numbers / fencing tokens', 'Version numbers / fencing tokens'), t('optimistic locking، منع كاتب قديم', 'Optimistic locking, rejecting stale writers'), '—'],
      ),
      code('typescript', `
        // Lamport clock: a counter that only moves forward
        class LamportClock {
          private time = 0;
          tick() { return ++this.time; }                 // local event / before sending
          receive(remote: number) {                       // on every incoming message
            this.time = Math.max(this.time, remote) + 1;
            return this.time;
          }
        }

        const a = new LamportClock(), b = new LamportClock();
        const sent = a.tick();          // A sends a message stamped 1
        b.tick(); b.tick(); b.tick();   // B did 3 local things -> 3
        console.log(b.receive(sent));   // max(3, 1) + 1
        console.log(a.receive(b.tick()));
      `, {
        notes: [
          [6, 'القاعدة الذهبية: لو A حصل قبل B سببياً، يبقى `L(A) < L(B)` دايماً.', 'The key property: if A causally happened before B, then `L(A) < L(B)` always.'],
        ],
        output: `
          4
          6
        `,
      }),
      best(
        'للـ concurrency control على record واحد استخدم **version column** (optimistic locking): `UPDATE ... SET version = version + 1 WHERE id = ? AND version = ?` — لو اتعدل 0 rows يبقى حد سبقك. ده أصح من مقارنة timestamps.',
        'For concurrency control on a single record use a **version column** (optimistic locking): `UPDATE ... SET version = version + 1 WHERE id = ? AND version = ?` — zero rows updated means someone beat you. This is more correct than comparing timestamps.',
      ),
    ]),
    sec('models', t('موديلات الـ failure والـ timing', 'Failure and timing models'), [
      p(
        'لما الناس بتصمم أو تثبت algorithm موزع، بيحددوا الأول "النظام بيتصرف إزاي". ده بيفرق جداً في إيه اللي ممكن يتحل.',
        'When people design or prove a distributed algorithm, they first state how the system behaves. This determines what is even solvable.',
      ),
      ul(
        ['**Crash-stop**: الـ node يا شغال صح يا وقف للأبد.', '**Crash-stop**: a node either works correctly or halts forever.'],
        ['**Crash-recovery**: يقع ويرجع، وممكن يكون نسي اللي في الـ memory — عشان كده بنكتب على disk (WAL) قبل ما نرد بـ OK. ده الموديل الواقعي لأغلب الأنظمة.', '**Crash-recovery**: it fails and comes back, possibly forgetting in-memory state — hence we write to disk (WAL) before acknowledging. This is the realistic model for most systems.'],
        ['**Byzantine**: الـ node ممكن يكذب أو يبعت داتا غلط عن قصد. ده عالم الـ blockchains؛ أنظمة الشركات العادية بتفترض إن الـ nodes بتاعتها مش بتكذب.', '**Byzantine**: a node may lie or send malicious data. That is blockchain territory; ordinary company systems assume their own nodes are honest.'],
        ['**Synchronous vs asynchronous vs partially synchronous**: في الـ async مفيش حد أقصى للتأخير، فمستحيل تفرق بين node بطيء و node ميت. الواقع "partially synchronous": أغلب الوقت كويس، وأحياناً لأ.', '**Synchronous vs asynchronous vs partially synchronous**: in the async model there is no delay bound, so a slow node is indistinguishable from a dead one. Reality is partially synchronous: usually fine, sometimes not.'],
      ),
      tip(
        'نتيجة FLP (1985) بتقول إن في نظام async بالكامل، مفيش consensus algorithm deterministic يضمن إنه يخلص لو node واحد ممكن يقع. عشان كده Raft و Paxos بيعتمدوا على timeouts (افتراض partial synchrony) — وده اللي بيخلي etcd و Consul و Kafka KRaft شغالين.',
        'The FLP result (1985) says that in a fully asynchronous system no deterministic consensus algorithm can guarantee termination if even one node may crash. That is why Raft and Paxos rely on timeouts (assuming partial synchrony) — which is what makes etcd, Consul and Kafka KRaft work.',
      ),
    ]),
    sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        'تعامل الـ remote call كأنه local function: من غير timeout، جوه loop، ومن غير ما تفكر "لو رجع error بعد ما اتنفذ فعلاً؟".',
        'Treating a remote call like a local function: no timeout, inside a loop, and never asking "what if it errors after it actually executed?".',
      ),
      mistake(
        'تعمل distributed monolith: 10 services لازم يتعملهم deploy مع بعض وبيعملوا synchronous calls في سلسلة — كل العيوب من غير أي ميزة.',
        'Building a distributed monolith: 10 services that must be deployed together and call each other synchronously in chains — all the costs with none of the benefits.',
      ),
      mistake(
        'تستخدم timestamps من أجهزة مختلفة عشان ترتب events أو تحل conflicts.',
        'Using timestamps from different machines to order events or resolve conflicts.',
      ),
      best(
        'افترض إن كل call هيفشل: حط timeout، اعمل operations idempotent، وقرر مسبقاً الـ fallback إيه.',
        'Assume every call will fail: set a timeout, make operations idempotent, and decide the fallback in advance.',
      ),
      best(
        'قيس قبل ما توزع: latency budget لكل request (مثلاً 300ms) وشوف كل hop بياخد كام منها.',
        'Measure before distributing: a latency budget per request (e.g., 300ms) and how much each hop consumes.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ API بتاعك عمل call لـ payment service وجاله timeout. إيه الاستنتاج الصح؟', 'Your API called the payment service and got a timeout. What is the correct conclusion?'),
      options: [
        t('الدفع فشل، نعيد المحاولة عادي', 'The payment failed; just retry'),
        t('الدفع نجح أكيد بس الرد اتأخر', 'The payment surely succeeded but the reply was slow'),
        t('مش معروف — لازم retry آمن بـ idempotency key أو نسأل عن الحالة', 'Unknown — retry safely with an idempotency key or query the status'),
        t('الـ payment service واقع ولازم نعمله restart', 'The payment service is down and must be restarted'),
      ],
      answer: 2,
      explanation: t('الـ timeout مش بيفرق بين request ضاع، server وقع، أو response ضاع. الحل الآمن retry idempotent.', 'A timeout cannot distinguish a lost request, a crashed server, or a lost response. The safe path is an idempotent retry.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي fallacy بيتكسر لما تعمل hardcode لـ IP بتاع service في الـ config؟', 'Which fallacy is violated when you hard-code a service IP in config?'),
      options: [t('الـ latency صفر', 'Latency is zero'), t('الـ topology ثابتة', 'Topology does not change'), t('الـ bandwidth مالوش نهاية', 'Bandwidth is infinite'), t('الـ network آمن', 'The network is secure')],
      answer: 1,
      explanation: t('الـ instances بتتغير مع الـ autoscaling والـ deploys، فلازم service discovery.', 'Instances change with autoscaling and deploys, so you need service discovery.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `Date.now()` مش مناسب لقياس مدة request؟', 'Why is `Date.now()` unsuitable for measuring a request duration?'),
      options: [
        t('عشان دقته ثانية بس', 'It only has one-second precision'),
        t('عشان الـ wall clock ممكن يقفز لقدام أو لورا بسبب NTP', 'The wall clock can jump forwards or backwards due to NTP'),
        t('عشان بطيء جداً', 'It is very slow'),
        t('عشان مش موجود في Node', 'It does not exist in Node'),
      ],
      answer: 1,
      explanation: t('استخدم monotonic clock زي `performance.now()` للمدد.', 'Use a monotonic clock such as `performance.now()` for durations.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Lamport clock بيضمن إيه؟', 'What does a Lamport clock guarantee?'),
      options: [
        t('لو A حصل قبل B سببياً، يبقى L(A) < L(B)', 'If A causally happened before B, then L(A) < L(B)'),
        t('لو L(A) < L(B) يبقى A حصل قبل B أكيد', 'If L(A) < L(B) then A definitely happened before B'),
        t('الوقت الحقيقي بالـ milliseconds', 'The real time in milliseconds'),
        t('إن كل الأجهزة ليها نفس القيمة', 'That all machines share the same value'),
      ],
      answer: 0,
      explanation: t('العكس مش صحيح: events متوازية ممكن يكون ليها أي ترتيب في الأرقام. للـ concurrency detection محتاج vector clocks.', 'The converse is false: concurrent events may get any numeric order. To detect concurrency you need vector clocks.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('صلّح client بيفترض إن الـ network مثالي', 'Fix a client that assumes a perfect network'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب `getUserWithAvatar(id)` بيكلم users service و media service', 'Write `getUserWithAvatar(id)` that calls a users service and a media service'),
        t('كل call عليه timeout 500ms', 'Each call has a 500ms timeout'),
        t('لو الـ media service فشل، رجّع اليوزر بـ avatar افتراضي بدل ما ترمي error', 'If the media service fails, return the user with a default avatar instead of throwing'),
        t('الاتنين يتعملوا بالتوازي لو ممكن', 'Run both in parallel where possible'),
      ],
      hints: [t('`Promise.allSettled` و `AbortSignal.timeout`', '`Promise.allSettled` and `AbortSignal.timeout`')],
      expected: t('الـ latency = أبطأ call (مش مجموعهم)، والصفحة ما تقعش لو الصور واقعة.', 'Latency equals the slowest call (not the sum), and the page survives a media outage.'),
      solution: {
        lang: 'typescript',
        code: `const DEFAULT_AVATAR = '/img/default-avatar.png';

async function getJson<T>(url: string, ms = 500): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(\`\${url} -> \${res.status}\`);
  return res.json() as Promise<T>;
}

export async function getUserWithAvatar(id: string) {
  const [user, media] = await Promise.allSettled([
    getJson<{ id: string; name: string }>(\`http://users/users/\${id}\`),
    getJson<{ url: string }>(\`http://media/avatars/\${id}\`),
  ]);
  if (user.status === 'rejected') throw user.reason; // user is essential
  return {
    ...user.value,
    avatar: media.status === 'fulfilled' ? media.value.url : DEFAULT_AVATAR, // optional
  };
}`,
      },
      explanation: t(
        'فرّقنا بين dependency أساسية (users) و dependency اختيارية (media). الأساسية فشلها بيفشل الـ request، والاختيارية ليها fallback. `allSettled` بيشغلهم بالتوازي من غير ما فشل واحد يلغي التاني.',
        'We distinguish an essential dependency (users) from an optional one (media). The essential one fails the request; the optional one has a fallback. `allSettled` runs them in parallel without one failure cancelling the other.',
      ),
    },
  ],
  interview: [
    {
      q: t('اذكر الـ Fallacies of Distributed Computing وإديني مثال لواحد شفته بيسبب bug.', 'Name the Fallacies of Distributed Computing and give an example of one causing a bug.'),
      a: t(
        'الـ network reliable، latency صفر، bandwidth لانهائي، network آمن، topology ثابتة، administrator واحد، transport cost صفر، network متجانس. مثال: service بيعمل HTTP call من غير timeout؛ الـ downstream بقى بطيء، فكل الـ requests علّقت واستهلكت الـ connection pool، والـ service نفسه وقع (cascading failure). الحل timeout + circuit breaker + fallback.',
        'The network is reliable, latency is zero, bandwidth is infinite, the network is secure, topology does not change, there is one administrator, transport cost is zero, the network is homogeneous. Example: a service made HTTP calls without timeouts; the downstream became slow, every request hung and exhausted the connection pool, and the service itself went down (cascading failure). Fix: timeouts + circuit breaker + fallback.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إزاي تختار قيمة الـ timeout؟', 'How do you choose a timeout value?')],
      mistakes: [t('تقول "الـ network بقى reliable دلوقتي في الـ cloud".', 'Saying "the network is reliable now in the cloud".')],
    },
    {
      q: t('يعني إيه partial failure وليه بيخلي الأنظمة الموزعة صعبة؟', 'What is partial failure and why does it make distributed systems hard?'),
      a: t(
        'جزء من النظام يقع والباقي شغال، والـ caller مش قادر يعرف حالة العملية: هل اتنفذت ولا لأ. ده بيجبرنا نصمم operations idempotent، نستخدم timeouts، ونقبل إن فيه حالات "unknown" لازم reconciliation بعدين (مثلاً job بيسأل الـ payment provider عن الحالة الفعلية).',
        'Part of the system fails while the rest runs, and the caller cannot know whether the operation executed. This forces idempotent operations, timeouts, and acceptance of "unknown" states that need later reconciliation (e.g., a job that asks the payment provider for the actual status).',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('اتنين nodes كتبوا على نفس الـ key، وبتحل الـ conflict بالـ timestamp الأكبر. إيه المشكلة؟', 'Two nodes wrote the same key and you resolve conflicts by highest timestamp. What is the problem?'),
      a: t(
        'الـ clocks مش متزامنة؛ node ساعته متقدمة 200ms هيكسب دايماً حتى لو كتابته أقدم فعلياً، فبتضيع داتا بصمت (lost update). البدائل: version numbers مع compare-and-set، vector clocks لاكتشاف الـ concurrency وعرضها للـ application، أو CRDTs للـ merge التلقائي.',
        'Clocks are not synchronized; a node whose clock is 200ms ahead always wins even when its write is actually older, silently losing data (lost update). Alternatives: version numbers with compare-and-set, vector clocks to detect concurrency and surface it to the application, or CRDTs for automatic merging.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['distributed-cap-pacelc', 'distributed-resilience', 'distributed-replication', 'backend-arch', 'scalability'],
  realWorld: [
    t('AWS/GCP بيقولوا صراحة في الـ SLAs إن الـ network partitions بين الـ availability zones بتحصل.', 'AWS and GCP state explicitly in their SLAs that network partitions between availability zones happen.'),
    t('Stripe و Paymob بيطلبوا `Idempotency-Key` عشان الـ retries بعد timeout ما تدفعش مرتين.', 'Stripe and similar payment providers require an `Idempotency-Key` so retries after a timeout never double-charge.'),
    t('Google Spanner بيستخدم TrueTime (ساعات ذرية + GPS) عشان يتغلب على مشكلة الـ clocks.', 'Google Spanner uses TrueTime (atomic clocks + GPS) to tame the clock problem.'),
  ],
};
export default lesson;
