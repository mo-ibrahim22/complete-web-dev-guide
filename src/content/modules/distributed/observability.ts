import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'distributed-observability',
  title: t('الـ Observability في الأنظمة الموزعة', 'Observability in Distributed Systems'),
  summary: t(
    'إزاي تعرف إيه اللي بيحصل جوه نظام فيه عشرات الـ services: الـ logs والـ metrics والـ traces، الـ correlation IDs والـ context propagation بـ W3C traceparent، OpenTelemetry، الـ sampling، والـ SLOs والـ alerting على الأعراض.',
    'How to understand what is happening inside a system of dozens of services: logs, metrics and traces, correlation IDs and context propagation with W3C traceparent, OpenTelemetry, sampling, and SLOs with symptom-based alerting.',
  ),
  difficulty: 'advanced',
  minutes: 20,
  group: t('الـ Services الموزعة', 'Distributed Services'),
  prerequisites: ['distributed-transactions'],
  objectives: [
    t('تفرق بين monitoring و observability', 'Distinguish monitoring from observability'),
    t('تستخدم الـ pillars التلاتة كل واحد في مكانه', 'Use each of the three pillars where it fits'),
    t('تفهم الـ trace context propagation عبر HTTP والـ queues', 'Understand trace-context propagation across HTTP and queues'),
    t('تعرّف SLIs و SLOs و error budgets وتعمل alerts عليها', 'Define SLIs, SLOs and error budgets and alert on them'),
  ],
  sections: [
    sec('why', t('ليه الموضوع أصعب في الأنظمة الموزعة؟', 'Why is it harder in distributed systems?'), [
      p(
        "في monolith، لو request بطيء بتفتح الـ log وتلاقي الـ stack trace. في microservices، request واحد من الموبايل ممكن يعدي على gateway و 6 services و queue و 3 databases — والـ logs متفرقة على 40 pod. السؤال \"ليه الأوردر ده أخد 8 ثواني؟\" مستحيل تجاوبه من غير أدوات. **Monitoring** بيجاوب على أسئلة عارفها مسبقاً (\"الـ CPU عالي؟\")، و**observability** إنك تقدر تسأل أسئلة **جديدة** عن سلوك النظام من الداتا اللي بيطلعها، من غير ما تعمل deploy كود جديد.",
        "In a monolith, a slow request means opening the log and finding the stack trace. In microservices, one mobile request may cross a gateway, six services, a queue and three databases — with logs scattered across 40 pods. \"Why did this order take 8 seconds?\" is unanswerable without tooling. **Monitoring** answers questions you anticipated (\"is CPU high?\"); **observability** is being able to ask **new** questions about system behaviour from the data it emits, without deploying new code.",
      ),
      table(
        [t('الـ Pillar', 'Pillar'), t('بيجاوب على', 'Answers'), t('التكلفة', 'Cost'), t('أدوات', 'Tools')],
        ['Metrics', t('\"فيه مشكلة؟ قد إيه؟\" — أرقام مجمعة على الوقت', '\"Is there a problem? How big?\" — aggregated numbers over time'), t('رخيصة (إلا مع high cardinality)', 'Cheap (unless high cardinality)'), 'Prometheus, Grafana, Datadog'],
        ['Traces', t('\"فين في السلسلة؟\" — رحلة request واحد عبر الـ services', '\"Where in the chain?\" — one request’s journey across services'), t('متوسطة (sampling)', 'Medium (sampling)'), 'Jaeger, Tempo, Zipkin, Honeycomb'],
        ['Logs', t('\"ليه بالظبط؟\" — تفاصيل events منفصلة', '\"Why exactly?\" — details of discrete events'), t('غالية في الحجم', 'Expensive at volume'), 'Loki, Elasticsearch, CloudWatch'],
      ),
      p(
        "الـ workflow الطبيعي: **alert من metric** (الـ p99 للـ checkout عدى 2 ثانية) → تفتح **traces** بطيئة من نفس الفترة وتلاقي الـ span اللي أخد الوقت (payment-service → fraud API) → تفتح **logs** الـ span ده بالـ trace ID وتلاقي السبب (\"rate limited by provider\"). الربط بينهم هو الـ **trace ID**.",
        "The natural workflow: an **alert from a metric** (checkout p99 above 2 s) → open slow **traces** from that window and find the span that took the time (payment-service → fraud API) → open that span’s **logs** by trace ID and find the cause (\"rate limited by provider\"). The **trace ID** is what links them.",
      ),
    ]),
    sec('tracing', t('الـ Distributed Tracing والـ Context Propagation', 'Distributed tracing and context propagation'), [
      p(
        "الـ **trace** = شجرة **spans**. كل span عملية ليها اسم، بداية ومدة، attributes، و parent. عشان الـ spans في services مختلفة تتربط ببعض، كل call لازم يحمل الـ **trace context** — المعيار هو W3C `traceparent` header.",
        "A **trace** is a tree of **spans**. Each span is an operation with a name, start and duration, attributes and a parent. For spans in different services to link up, every call must carry the **trace context** — the standard is the W3C `traceparent` header.",
      ),
      code('http', `
        traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
      `, {
        notes: [[1, '`version-traceId(16 bytes)-parentSpanId(8 bytes)-flags`. الـ flag `01` = sampled.', '`version-traceId(16 bytes)-parentSpanId(8 bytes)-flags`. Flag `01` = sampled.']],
      }),
      diagram(`
        gantt
          title Trace 4bf92f... POST /checkout 1840ms
          dateFormat x
          axisFormat %L
          section gateway
          POST /checkout           :0, 1840
          section orders
          createOrder              :20, 1800
          INSERT orders            :30, 45
          section payment
          charge                   :60, 1780
          fraud-api call           :70, 1700
          section inventory
          reserve                  :1785, 1795
      `, t('الـ trace بيوضح فوراً إن الـ fraud API هو اللي أخد 1.6 ثانية من 1.8.', 'The trace immediately shows the fraud API took 1.6 s of the 1.8 s.')),
      code('typescript', `
        // tracing.ts — loaded before anything else: node --import ./tracing.js dist/server.js
        import { NodeSDK } from '@opentelemetry/sdk-node';
        import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
        import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
        import { ParentBasedSampler, TraceIdRatioBasedSampler } from '@opentelemetry/sdk-trace-base';

        new NodeSDK({
          serviceName: 'payment-service',
          traceExporter: new OTLPTraceExporter({ url: 'http://otel-collector:4318/v1/traces' }),
          sampler: new ParentBasedSampler({ root: new TraceIdRatioBasedSampler(0.1) }),
          instrumentations: [getNodeAutoInstrumentations()],
        }).start();
      `, {
        title: t('OpenTelemetry في Node', 'OpenTelemetry in Node'),
        notes: [
          [1, 'لازم يتحمل قبل `express` و `pg` عشان يعمل patch ليهم.', 'It must load before `express` and `pg` so it can patch them.'],
          [9, 'بنبعت لـ **OTel Collector** مش للـ backend مباشرة — الـ collector بيعمل batching و sampling و routing لأي vendor.', 'Export to an **OTel Collector**, not the backend directly — the collector batches, samples and routes to any vendor.'],
          [10, '`ParentBased`: لو الـ upstream قرر sample، نكمل؛ الـ root بس بياخد 10%. كده الـ trace مابيبقاش ناقص.', '`ParentBased`: follow the upstream decision; only roots sample at 10%. Traces are never half-recorded.'],
          [11, 'Auto-instrumentation لـ HTTP و Express و pg و Redis و gRPC — spans و propagation من غير كود.', 'Auto-instrumentation for HTTP, Express, pg, Redis and gRPC — spans and propagation with no code.'],
        ],
      }),
      code('typescript', `
        import { trace, context, propagation, SpanStatusCode } from '@opentelemetry/api';
        const tracer = trace.getTracer('payment');

        // Custom span with business attributes
        export async function charge(order: Order) {
          return tracer.startActiveSpan('payment.charge', async span => {
            span.setAttributes({ 'order.id': order.id, 'payment.provider': 'paymob', 'payment.amount_minor': order.total });
            try {
              return await provider.charge(order);
            } catch (err: any) {
              span.recordException(err);
              span.setStatus({ code: SpanStatusCode.ERROR });
              throw err;
            } finally {
              span.end();
            }
          });
        }

        // Propagate across a queue: inject into message headers, extract in the consumer
        const headers: Record<string, string> = {};
        propagation.inject(context.active(), headers);
        await queue.add('send-receipt', { orderId }, { headers });

        worker.process(async job => {
          const ctx = propagation.extract(context.active(), job.opts.headers ?? {});
          await context.with(ctx, () => tracer.startActiveSpan('receipt.send', async s => { await send(job.data); s.end(); }));
        });
      `, {
        notes: [
          [7, 'الـ attributes دي بتخليك تسأل \"كل الـ charges البطيئة كانت لـ provider معين؟\".', 'These attributes let you ask \"were all slow charges with one provider?\".'],
          [15, 'لازم `span.end()` في `finally` — وإلا الـ span مايتبعتش.', '`span.end()` must run in `finally` — otherwise the span is never exported.'],
          ['21-22', 'الـ HTTP auto-instrumented، بس الـ queues محتاجة inject/extract يدوي (أو instrumentation library للـ broker).', 'HTTP is auto-instrumented, but queues need manual inject/extract (or a broker instrumentation library).'],
        ],
      }),
    ]),
    sec('logs-metrics', t('الـ Structured Logs والـ Metrics', 'Structured logs and metrics'), [
      code('typescript', `
        import pino from 'pino';
        import { trace } from '@opentelemetry/api';

        const logger = pino({
          mixin() {
            const span = trace.getActiveSpan()?.spanContext();
            return span ? { trace_id: span.traceId, span_id: span.spanId } : {};
          },
        });

        logger.info({ orderId: 'o_981', provider: 'paymob', latencyMs: 1620 }, 'payment charged');
      `, {
        notes: [
          [5, 'كل log line بياخد الـ trace_id أوتوماتيك → من الـ trace تقدر تفتح الـ logs بتاعته بالظبط.', 'Every log line gets the trace_id automatically → from a trace you can open exactly its logs.'],
          [11, 'JSON structured مش string — تقدر تعمل query `provider=paymob AND latencyMs>1000`.', 'Structured JSON, not a string — you can query `provider=paymob AND latencyMs>1000`.'],
        ],
        output: '{"level":30,"time":1764500000000,"trace_id":"4bf92f3577b34da6a3ce929d0e0e4736","span_id":"00f067aa0ba902b7","orderId":"o_981","provider":"paymob","latencyMs":1620,"msg":"payment charged"}',
      }),
      ul(
        ["**RED** للـ services: **R**ate، **E**rrors، **D**uration (histogram مش average).", "**RED** for services: **R**ate, **E**rrors, **D**uration (a histogram, not an average)."],
        ["**USE** للـ resources: **U**tilization، **S**aturation، **E**rrors (CPU، pool، disk، queue depth).", "**USE** for resources: **U**tilisation, **S**aturation, **E**rrors (CPU, pool, disk, queue depth)."],
        ["**Business metrics**: orders/minute، payment success rate — غالباً أول حاجة بتكشف المشكلة.", "**Business metrics**: orders/minute, payment success rate — often the first to reveal a problem."],
      ),
      code('text', `
        # p99 latency per route over 5 minutes (Prometheus histogram)
        histogram_quantile(0.99, sum by (le, route) (rate(http_server_duration_seconds_bucket{service="checkout"}[5m])))

        # error ratio
        sum(rate(http_server_requests_total{service="checkout",code=~"5.."}[5m]))
          / sum(rate(http_server_requests_total{service="checkout"}[5m]))
      `, { title: t('PromQL للـ RED metrics', 'PromQL for RED metrics') }),
      warn(
        "**High cardinality** بيقتل الـ metrics: label زي `user_id` أو `order_id` بيعمل time series لكل قيمة — ملايين series والـ Prometheus يقع والفاتورة تنفجر. الـ IDs مكانها الـ traces والـ logs، والـ metrics labels تكون قيم محدودة (route، status class، region).",
        "**High cardinality** kills metrics: a label such as `user_id` or `order_id` creates a time series per value — millions of series, a crashed Prometheus and an exploding bill. IDs belong in traces and logs; metric labels should have bounded values (route, status class, region).",
      ),
    ]),
    sec('slo', t('الـ SLIs و SLOs و الـ Alerting', 'SLIs, SLOs and alerting'), [
      ul(
        ["**SLI** (indicator): مقياس من وجهة نظر المستخدم: \"نسبة الـ checkout requests اللي نجحت في أقل من 1 ثانية\".", "**SLI** (indicator): a user-centric measure: \"share of checkout requests succeeding in under 1 s\"."],
        ["**SLO** (objective): الهدف: 99.5% على 30 يوم.", "**SLO** (objective): the target: 99.5% over 30 days."],
        ["**Error budget**: `100% − 99.5% = 0.5%` ≈ 3.6 ساعة في الشهر مسموح فيها بالفشل. لو الـ budget خلص، نوقف الـ features ونركز على الـ reliability.", "**Error budget**: `100% − 99.5% = 0.5%` ≈ 3.6 hours a month of allowed failure. When it is spent, pause features and focus on reliability."],
      ),
      code('yaml', `
        groups:
          - name: checkout-slo
            rules:
              - alert: CheckoutErrorBudgetFastBurn
                expr: |
                  (
                    sum(rate(http_server_requests_total{service="checkout",code=~"5.."}[1h]))
                    / sum(rate(http_server_requests_total{service="checkout"}[1h]))
                  ) > (14.4 * 0.005)
                  and
                  (
                    sum(rate(http_server_requests_total{service="checkout",code=~"5.."}[5m]))
                    / sum(rate(http_server_requests_total{service="checkout"}[5m]))
                  ) > (14.4 * 0.005)
                labels: { severity: page }
                annotations:
                  summary: "Checkout burning error budget 14x faster than allowed"
                  runbook: "https://runbooks.internal/checkout-errors"
      `, {
        title: t('Multi-window burn-rate alert (Google SRE workbook)', 'Multi-window burn-rate alert (Google SRE workbook)'),
        notes: [
          [9, 'Burn rate 14.4 = هتصرف 2% من الـ budget الشهري في ساعة — يستاهل يصحّي حد.', 'Burn rate 14.4 = spending 2% of the monthly budget in an hour — worth waking someone.'],
          ['11-14', 'الـ window القصير (5 دقايق) بيتأكد إن المشكلة لسه شغالة — فالـ alert بيقف بسرعة بعد الإصلاح.', 'The short window (5 min) confirms the problem is still ongoing — so the alert clears quickly after a fix.'],
          [18, 'كل alert لازم يبقى معاه runbook: إيه اللي تعمله.', 'Every alert needs a runbook: what to do.'],
        ],
      }),
      mistake(
        "Alert على الأسباب بدل الأعراض: \"CPU > 80%\" بيصحّيك 3 الفجر والمستخدمين مش حاسين بحاجة. اعمل page على الأعراض اللي المستخدم حاسس بيها (SLO burn)، والأسباب تبقى dashboards و tickets.",
        "Alerting on causes instead of symptoms: \"CPU > 80%\" wakes you at 3 a.m. while users notice nothing. Page on user-felt symptoms (SLO burn); causes belong on dashboards and in tickets.",
      ),
      best(
        "ابدأ بـ OpenTelemetry (vendor-neutral) + OTel Collector، اعمل **tail-based sampling** في الـ collector (احتفظ بكل الـ traces اللي فيها errors أو بطيئة، وعينة من الباقي)، وحط الـ trace ID في كل error response عشان الـ support يقدر يوصل للـ trace.",
        "Start with OpenTelemetry (vendor-neutral) + the OTel Collector, use **tail-based sampling** in the collector (keep every error or slow trace and a sample of the rest), and include the trace ID in every error response so support can find the trace.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه اللي بيربط الـ logs بالـ traces؟', 'What links logs to traces?'),
      options: [t('الـ timestamp', 'The timestamp'), t('الـ trace ID في كل log line', 'The trace ID on every log line'), t('اسم الـ pod', 'The pod name'), t('الـ user ID', 'The user ID')],
      answer: 1,
      explanation: t('الـ trace ID بيخليك تنتقل من span للـ logs بتاعته بالظبط.', 'The trace ID lets you jump from a span to exactly its logs.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `user_id` مايتحطش label في Prometheus؟', 'Why not put `user_id` as a Prometheus label?'),
      options: [t('أمان', 'Security'), t('High cardinality: series لكل user', 'High cardinality: one series per user'), t('مش مدعوم', 'Unsupported'), t('بيبطأ الـ app', 'It slows the app')],
      answer: 1,
      explanation: t('كل قيمة label جديدة = time series جديدة في الـ memory.', 'Each new label value = a new in-memory time series.'),
      difficulty: 'intermediate',
    },
    {
      q: t('SLO 99.9% على 30 يوم. الـ error budget تقريباً؟', 'SLO of 99.9% over 30 days. Error budget roughly?'),
      options: [t('43 دقيقة', '43 minutes'), t('7 ساعات', '7 hours'), t('4 دقايق', '4 minutes'), t('يوم', 'A day')],
      answer: 0,
      explanation: t('0.1% × 43200 دقيقة = 43.2 دقيقة.', '0.1% × 43,200 minutes = 43.2 minutes.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ trace context بيتنقل عبر HTTP في أنهي header؟', 'Which header carries trace context over HTTP?'),
      options: ['x-request-id', 'traceparent', 'authorization', 'via'],
      answer: 1,
      explanation: t('W3C Trace Context هو المعيار اللي OpenTelemetry بيستخدمه.', 'W3C Trace Context is the standard OpenTelemetry uses.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('عرّف SLOs لـ تطبيق توصيل أكل', 'Define SLOs for a food-delivery app'),
      difficulty: 'intermediate',
      requirements: [
        t('اختار 3 user journeys مهمة واكتب SLI و SLO لكل واحدة', 'Pick three critical user journeys and write an SLI and SLO for each'),
        t('احسب الـ error budget الشهري وحدد سياسة لما يخلص', 'Compute the monthly error budget and define a policy for when it runs out'),
      ],
      solution: {
        lang: 'text',
        code: `1. Browse menu   SLI: % GET /restaurants/:id/menu with 2xx in < 400ms   SLO: 99.5% / 30d -> budget 3.6h
2. Place order   SLI: % POST /orders with 2xx in < 1.5s (excl. 4xx)      SLO: 99.9% / 30d -> budget 43min
3. Live tracking SLI: % courier location updates delivered to app < 5s    SLO: 99%   / 30d -> budget 7.2h
Policy: budget < 25% -> freeze risky deploys for that service, prioritise reliability work;
        budget exhausted -> only fixes and rollbacks; postmortem for any incident > 20% of budget.`,
      },
      explanation: t('الـ SLO بيتحدد حسب أهمية الـ journey: الطلب أهم من الـ tracking، فـ budget أصغر.', 'SLOs follow journey criticality: ordering matters more than tracking, so it gets a smaller budget.'),
    },
  ],
  interview: [
    {
      q: t('مستخدم اشتكى إن الدفع أخد 10 ثواني. إزاي تحقق في نظام فيه 15 service؟', 'A user says payment took 10 seconds. How do you investigate in a 15-service system?'),
      a: t("لو عندي الـ trace ID من الـ error response أو أدور بالـ order ID كـ span attribute، أفتح الـ trace وأشوف الـ span الأطول — مثلاً الـ fraud API. أشوف الـ logs المربوطة بنفس الـ trace ID للتفاصيل. بعدين أتأكد هل حالة منفردة ولا pattern: metrics الـ p99 لـ payment.charge مقسمة بالـ provider في نفس الفترة. ولو مفيش trace (sampling)، ده سبب لـ tail-based sampling يحتفظ بالبطيء دايماً.", "With the trace ID from the error response, or by searching the order ID as a span attribute, I open the trace and find the longest span — say the fraud API. I read logs linked by the same trace ID for details. Then I check whether it is isolated or a pattern: p99 metrics for payment.charge split by provider over that window. If no trace exists (sampling), that argues for tail-based sampling that always keeps slow traces."),
      level: 'mid',
      kind: 'debugging',
    },
    {
      q: t('Head-based ولا tail-based sampling؟', 'Head-based or tail-based sampling?'),
      a: t("Head-based: القرار في أول الـ trace (10% عشوائي) — بسيط ورخيص بس ممكن يفوّت الـ traces النادرة البطيئة أو الفاشلة. Tail-based: الـ collector بيستنى الـ trace يكمل وبعدين يقرر (احتفظ بكل الـ errors والبطيء > 2s + 5% من الباقي) — أدق بكتير بس محتاج memory و collector tier بيجمع الـ spans حسب الـ trace ID.", "Head-based: decide at the trace start (random 10%) — simple and cheap but may miss rare slow or failed traces. Tail-based: the collector waits for the trace to finish, then decides (keep all errors and anything > 2 s + 5% of the rest) — far more useful but needs memory and a collector tier that groups spans by trace ID."),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['distributed-resilience', 'distributed-transactions', 'distributed-fundamentals', 'scalability-performance', 'infra'],
  realWorld: [
    t('ورقة Google Dapper (2010) هي أساس الـ distributed tracing الحديث (Zipkin و Jaeger اتبنوا عليها).', 'Google’s Dapper paper (2010) underpins modern distributed tracing (Zipkin and Jaeger were built on it).'),
    t('OpenTelemetry هو تاني أكبر مشروع في CNCF بعد Kubernetes من ناحية المساهمين.', 'OpenTelemetry is the second most active CNCF project after Kubernetes by contributors.'),
    t('Google SRE workbook هو مصدر الـ multi-window burn-rate alerts.', 'The Google SRE workbook is the source of multi-window burn-rate alerts.'),
  ],
};

export default lesson;
