import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'infra-observability',
  title: t('Logging و Monitoring و Tracing (Observability)', 'Logging, Monitoring and Tracing (Observability)'),
  summary: t(
    'لما حاجة تبوظ في production لازم تعرف إيه اللي حصل من غير ما تدخل السيرفر. الـ structured logs والـ metrics والـ distributed tracing بـ OpenTelemetry هم العيون بتاعتك.',
    'When production breaks you must know what happened without SSH-ing in. Structured logs, metrics and distributed tracing with OpenTelemetry are your eyes.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('التسليم والتشغيل', 'Delivery and Operations'),
  prerequisites: ['infra-cicd'],
  objectives: [
    t('تفرق بين monitoring و observability والـ 3 pillars', 'Distinguish monitoring from observability and the three pillars'),
    t('تكتب structured logs فيها correlation id', 'Write structured logs carrying a correlation id'),
    t('تعرّف metrics بـ RED/USE وتكتب alert معقول على SLO', 'Define RED/USE metrics and a sensible SLO-based alert'),
    t('تفعّل OpenTelemetry tracing في Node وتفهم الـ context propagation', 'Enable OpenTelemetry tracing in Node and understand context propagation'),
  ],
  sections: [
    sec('pillars', t('Monitoring مقابل Observability', 'Monitoring versus observability'), [
      p(
        '**Monitoring** بيجاوب أسئلة انت عارفها مسبقاً: "الـ CPU فوق 80%؟" "الـ error rate فوق 1%؟". **Observability** هي قدرتك تجاوب أسئلة جديدة ماتوقعتهاش: "ليه الـ checkout بطيء بس لمستخدمي iOS في مصر من بعد deploy الساعة 3؟". عشان كده محتاج داتا غنية بالـ context.',
        '**Monitoring** answers questions you knew in advance: "is CPU above 80%?" "is the error rate above 1%?". **Observability** is the ability to answer new questions you did not anticipate: "why is checkout slow only for iOS users in Egypt since the 3pm deploy?". That requires context-rich data.',
      ),
      table(
        [t('الـ Pillar', 'Pillar'), t('بيجاوب', 'Answers'), t('مثال', 'Example'), t('أدوات', 'Tools')],
        ['Logs', t('إيه اللي حصل بالتفصيل؟', 'What exactly happened?'), '`{"level":"error","orderId":42,...}`', 'Loki, ELK, CloudWatch'],
        ['Metrics', t('قد إيه وبيتغير إزاي؟', 'How much, and how is it trending?'), '`http_requests_total{status="500"}`', 'Prometheus, Grafana, Datadog'],
        ['Traces', t('الوقت راح فين عبر الـ services؟', 'Where did the time go across services?'), 'gateway 12ms → orders 340ms → DB 310ms', 'Jaeger, Tempo, Honeycomb'],
      ),
      diagram(`
        flowchart LR
          A["App + OTel SDK"] -->|"OTLP"| C["OpenTelemetry Collector"]
          C --> L["Loki - logs"]
          C --> M["Prometheus - metrics"]
          C --> T["Tempo / Jaeger - traces"]
          L --> G["Grafana dashboards + alerts"]
          M --> G
          T --> G
      `, t('OpenTelemetry standard واحد للـ 3 signals، والـ backend تقدر تغيره.', 'OpenTelemetry is one standard for all three signals; the backend is swappable.')),
    ]),
    sec('logs', t('Structured Logging', 'Structured logging'), [
      p(
        'الـ log كـ نص حر (`"User 42 failed to pay"`) صعب تعمل عليه search أو aggregate. الـ **structured log** هو JSON بـ fields ثابتة، والأهم **correlation/request id** بيربط كل الـ logs بتاعة نفس الـ request حتى لو عدت على 5 services.',
        'Free-text logs (`"User 42 failed to pay"`) are hard to search or aggregate. A **structured log** is JSON with consistent fields, and above all a **correlation/request id** linking every log line of one request, even across five services.',
      ),
      code('typescript', `
        import pino from 'pino';
        import { randomUUID } from 'node:crypto';

        const logger = pino({ level: process.env.LOG_LEVEL ?? 'info', redact: ['req.headers.authorization', '*.password'] });

        app.use((req, res, next) => {
          const requestId = req.header('x-request-id') ?? randomUUID();
          res.setHeader('x-request-id', requestId);
          req.log = logger.child({ requestId, route: req.path });
          next();
        });

        app.post('/orders', async (req, res) => {
          req.log.info({ userId: req.user.id, items: req.body.items.length }, 'creating order');
          try {
            const order = await orders.create(req.body);
            res.status(201).json(order);
          } catch (err) {
            req.log.error({ err, userId: req.user.id }, 'order creation failed');
            res.status(500).json({ error: 'internal_error', requestId: res.getHeader('x-request-id') });
          }
        });
      `, {
        notes: [
          [4, '`redact` بيخفي الأسرار قبل ما تتكتب — أبداً متعملش log لـ passwords أو tokens.', '`redact` masks secrets before writing — never log passwords or tokens.'],
          [7, 'لو الـ gateway بعت request id نستخدمه، وإلا نعمل واحد.', 'Reuse the gateway\'s request id if present, otherwise create one.'],
          [9, '`child` logger: كل log بعد كده فيه الـ requestId أوتوماتيك.', 'A `child` logger: every subsequent log carries the requestId automatically.'],
          [20, 'بنرجع الـ requestId للـ client عشان الـ support يلاقي الـ logs بسرعة.', 'Return the requestId so support can find the logs quickly.'],
        ],
        output: `{"level":50,"time":1764500000000,"requestId":"9b1e...","route":"/orders","userId":42,"err":{"type":"PaymentDeclined","message":"card_declined"},"msg":"order creation failed"}`,
      }),
      ul(
        ['اكتب الـ logs على **stdout**؛ الـ platform (Docker/K8s/systemd) هي اللي تجمعها وتبعتها. التطبيق مايديرش log files.', 'Write logs to **stdout**; the platform (Docker/K8s/systemd) collects and ships them. The app should not manage log files.'],
        ['الـ levels: `error` = محتاج حد يتدخل، `warn` = غريب بس اتعالج، `info` = أحداث business، `debug` = مقفول في production.', 'Levels: `error` = needs human action, `warn` = unusual but handled, `info` = business events, `debug` = off in production.'],
        ['في Laravel: `Log::withContext([\'request_id\' => ...])` في middleware، و channel `stderr` بـ JSON formatter في الـ containers.', 'In Laravel: `Log::withContext([\'request_id\' => ...])` in middleware, and a `stderr` channel with a JSON formatter in containers.'],
      ),
    ]),
    sec('metrics', t('Metrics والـ Alerts', 'Metrics and alerts'), [
      p(
        'الـ metrics أرقام مجمعة رخيصة التخزين. أشهر طريقتين: **RED** للـ services (Rate، Errors، Duration) و **USE** للـ resources (Utilization، Saturation، Errors). وللـ latency استخدم **histogram** و percentiles (p95/p99) — المتوسط بيكذب.',
        'Metrics are cheap aggregated numbers. Two popular methods: **RED** for services (Rate, Errors, Duration) and **USE** for resources (Utilization, Saturation, Errors). For latency use a **histogram** and percentiles (p95/p99) — averages lie.',
      ),
      code('typescript', `
        import client from 'prom-client';

        const httpDuration = new client.Histogram({
          name: 'http_request_duration_seconds',
          help: 'HTTP request latency',
          labelNames: ['method', 'route', 'status'],
          buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5],
        });

        app.use((req, res, next) => {
          const end = httpDuration.startTimer({ method: req.method });
          res.on('finish', () => end({ route: req.route?.path ?? 'unknown', status: res.statusCode }));
          next();
        });

        app.get('/metrics', async (_req, res) => {
          res.type(client.register.contentType).send(await client.register.metrics());
        });
      `, {
        notes: [
          [6, 'الـ labels لازم تكون قليلة القيم (route template مش URL فيه IDs) — وإلا الـ cardinality تنفجر.', 'Labels must have low cardinality (route template, not URLs with IDs) — or cardinality explodes.'],
          [16, 'Prometheus بيعمل scrape للـ endpoint ده كل 15 ثانية مثلاً.', 'Prometheus scrapes this endpoint, e.g. every 15 seconds.'],
        ],
      }),
      code('yaml', `
        groups:
          - name: shop-api
            rules:
              - alert: HighErrorRate
                expr: |
                  sum(rate(http_request_duration_seconds_count{status=~"5.."}[5m]))
                    / sum(rate(http_request_duration_seconds_count[5m])) > 0.02
                for: 10m
                labels: { severity: page }
                annotations:
                  summary: "5xx above 2% for 10 minutes"
                  runbook: "https://wiki.example.com/runbooks/shop-api-5xx"
      `, {
        title: t('Alert مبني على الأعراض', 'A symptom-based alert'),
        notes: [
          [8, '`for: 10m` يمنع الـ alerts من spike لحظي.', '`for: 10m` prevents alerts on momentary spikes.'],
          [12, 'كل alert لازم يكون ليه runbook: أعمل إيه بالظبط.', 'Every alert needs a runbook: what exactly to do.'],
        ],
      }),
      tip(
        'حدد **SLO** (مثلاً 99.9% من الطلبات تنجح في أقل من 500ms خلال 30 يوم). الفرق بينه وبين 100% هو الـ **error budget**؛ لو خلص، وقفوا features وركزوا على الاعتمادية.',
        'Define an **SLO** (e.g. 99.9% of requests succeed under 500ms over 30 days). The gap to 100% is the **error budget**; when it is spent, pause features and focus on reliability.',
      ),
      mistake(
        'alerts على أسباب (CPU 85%) بدل أعراض (الـ users بيشوفوا errors). النتيجة: alert fatigue والناس تتجاهل الـ pager. نبه على اللي بيأثر على المستخدم.',
        'Alerting on causes (CPU 85%) instead of symptoms (users seeing errors). The result is alert fatigue and an ignored pager. Alert on what affects users.',
      ),
    ]),
    sec('tracing', t('Distributed Tracing بـ OpenTelemetry', 'Distributed tracing with OpenTelemetry'), [
      p(
        'الـ **trace** = رحلة request واحد عبر كل الـ services. متقسم **spans** (عملية واحدة: HTTP call، query، publish لـ queue) كل واحد ليه بداية ومدة و parent. الـ **context propagation** بيحصل عن طريق header `traceparent` (W3C Trace Context) اللي بيتبعت مع كل call.',
        'A **trace** is one request\'s journey through all services. It is made of **spans** (single operations: an HTTP call, a query, a queue publish), each with a start, duration and parent. **Context propagation** happens via the `traceparent` header (W3C Trace Context) sent with every call.',
      ),
      code('typescript', `
        // tracing.ts — loaded before the app: node --import ./tracing.js dist/server.js
        import { NodeSDK } from '@opentelemetry/sdk-node';
        import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
        import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';

        const sdk = new NodeSDK({
          serviceName: 'orders-api',
          traceExporter: new OTLPTraceExporter({ url: 'http://otel-collector:4318/v1/traces' }),
          instrumentations: [getNodeAutoInstrumentations()],
        });
        sdk.start();
      `, {
        notes: [
          [1, 'لازم يتحمل قبل أي import تاني عشان يعمل patch لـ http و pg و redis.', 'Must load before other imports so it can patch http, pg, redis.'],
          [9, 'auto-instrumentation: spans للـ HTTP والـ Express والـ DB من غير ما تغير الكود.', 'Auto-instrumentation: spans for HTTP, Express and DB with no code changes.'],
        ],
      }),
      code('typescript', `
        import { trace } from '@opentelemetry/api';
        const tracer = trace.getTracer('orders');

        export async function priceCart(cart: Cart) {
          return tracer.startActiveSpan('priceCart', async (span) => {
            span.setAttribute('cart.items', cart.items.length);
            try {
              return await pricing.calculate(cart);
            } catch (err) {
              span.recordException(err as Error);
              throw err;
            } finally {
              span.end();
            }
          });
        }
      `, {
        title: t('Span يدوي لمنطق business', 'A manual span for business logic'),
        notes: [[13, 'لازم `span.end()` دايماً وإلا الـ span مش هيتبعت.', 'Always `span.end()`, or the span is never exported.']],
      }),
      diagram(`
        gantt
          dateFormat X
          axisFormat %L ms
          section gateway
          GET /checkout        :0, 420
          section orders-api
          POST /orders         :15, 400
          priceCart            :20, 60
          section postgres
          INSERT orders        :90, 310
      `, t('الـ waterfall بيوضح فوراً إن الـ INSERT هو اللي واكل الوقت.', 'The waterfall shows immediately that the INSERT consumes the time.')),
      warn(
        'تخزين كل trace مكلف. استخدم **sampling** (مثلاً 10% head sampling، أو tail sampling في الـ Collector عشان تحتفظ بكل الـ traces اللي فيها errors أو بطيئة).',
        'Storing every trace is expensive. Use **sampling** (e.g. 10% head sampling, or tail sampling in the Collector to keep every trace with errors or high latency).',
      ),
      best(
        'حط الـ `trace_id` في كل log line؛ ساعتها من alert في Grafana تروح للـ trace ومنه للـ logs بضغطة. ده جوهر الـ observability.',
        'Put the `trace_id` in every log line; then from a Grafana alert you jump to the trace and from it to the logs in one click. That is the heart of observability.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه p99 latency أهم من المتوسط؟', 'Why does p99 latency matter more than the average?'),
      options: [t('أسهل في الحساب', 'Easier to compute'), t('المتوسط بيخبي الـ tail البطيء اللي بيحس بيه جزء حقيقي من المستخدمين', 'The average hides the slow tail that a real share of users experience'), t('Prometheus مش بيدعم المتوسط', 'Prometheus lacks averages'), t('مفيش فرق', 'No difference')],
      answer: 1,
      explanation: t('1% من مليون request = 10 آلاف تجربة سيئة.', '1% of a million requests = 10,000 bad experiences.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه اللي بينقل الـ trace context بين service و service؟', 'What carries trace context between services?'),
      options: [t('الـ cookie', 'A cookie'), t('header `traceparent`', 'The `traceparent` header'), t('الـ DB', 'The database'), t('الـ logs', 'The logs')],
      answer: 1,
      explanation: t('W3C Trace Context standard، والـ SDK بيحقنه أوتوماتيك.', 'The W3C Trace Context standard, injected automatically by the SDK.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي label خطر على Prometheus؟', 'Which label is dangerous for Prometheus?'),
      options: ['method', 'status', 'userId', 'route'],
      answer: 2,
      explanation: t('userId بيعمل time series لكل user — high cardinality تقتل الـ memory.', 'userId creates a series per user — high cardinality kills memory.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Middleware للـ request id في Laravel', 'A request-id middleware for Laravel'),
      difficulty: 'intermediate',
      requirements: [
        t('ياخد `X-Request-Id` أو يولد UUID', 'Take `X-Request-Id` or generate a UUID'),
        t('يحطه في context كل الـ logs ويرجعه في الـ response', 'Add it to every log\'s context and return it in the response'),
      ],
      solution: {
        lang: 'php',
        code: `<?php

namespace App\\Http\\Middleware;

use Closure;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Log;
use Illuminate\\Support\\Str;

class AssignRequestId
{
    public function handle(Request $request, Closure $next)
    {
        $id = $request->header('X-Request-Id') ?: (string) Str::uuid();
        Log::withContext(['request_id' => $id]);

        $response = $next($request);
        $response->headers->set('X-Request-Id', $id);

        return $response;
    }
}`,
      },
      explanation: t('`Log::withContext` بيضيف الـ id لكل log بعد كده في نفس الـ request، ولو بتبعت jobs مرره في الـ payload عشان الـ worker يكمل نفس الـ correlation.', '`Log::withContext` adds the id to every subsequent log in the request; when dispatching jobs pass it in the payload so the worker continues the same correlation.'),
    },
  ],
  interview: [
    {
      q: t('المستخدمين بيقولوا الـ checkout بطيء ساعات. الـ dashboards خضرا. هتعمل إيه؟', 'Users say checkout is sometimes slow, yet dashboards are green. What do you do?'),
      a: t(
        'الـ dashboards غالباً بتعرض متوسطات. أبص على p99 للـ route ده، أفلتر الـ traces البطيئة (> 2s) وأشوف الـ span اللي واكل الوقت: query معينة؟ call لـ payment provider؟ lock؟ أربط بالـ attributes (region، app version، tenant) عشان ألاقي النمط، وبعدين الـ logs بالـ trace_id للتفاصيل. وأضيف SLO على latency الـ checkout عشان المرة الجاية الـ alert يطلع قبل المستخدمين.',
        'Dashboards probably show averages. Check p99 for that route, filter slow traces (> 2s) and find the span consuming the time: a specific query? a payment provider call? a lock? Slice by attributes (region, app version, tenant) to find the pattern, then read logs by trace_id for details. Add a checkout latency SLO so next time the alert fires before users notice.',
      ),
      level: 'advanced',
      kind: 'debugging',
    },
    {
      q: t('إيه الـ 3 pillars وإيه حدود كل واحد؟', 'What are the three pillars and their limits?'),
      a: t(
        'Logs: تفاصيل غنية بس غالية ومش سهلة في الـ aggregation. Metrics: رخيصة وممتازة للـ alerts والـ trends بس مفيهاش تفاصيل الـ request. Traces: بتوضح الـ latency عبر الـ services بس محتاجة sampling. القوة في الربط بينهم بـ trace_id.',
        'Logs: rich detail but expensive and hard to aggregate. Metrics: cheap and great for alerts and trends but lack per-request detail. Traces: show latency across services but require sampling. The power is in linking them via trace_id.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['infra-kubernetes', 'infra-deploy-node', 'distributed', 'scalability'],
  realWorld: [
    t('Google SRE book هو اللي نشر فكرة الـ SLOs والـ error budgets.', 'The Google SRE book popularised SLOs and error budgets.'),
    t('OpenTelemetry بقى الـ standard المدعوم من Datadog و New Relic و Grafana و AWS.', 'OpenTelemetry is now the standard supported by Datadog, New Relic, Grafana and AWS.'),
  ],
};
export default lesson;
