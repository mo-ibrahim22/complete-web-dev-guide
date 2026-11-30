import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'scalability-api-gateway',
  title: t('الـ API Gateway والـ Versioning والـ Documentation', 'API Gateway, Versioning and Documentation'),
  summary: t(
    'الـ API gateway بيعمل إيه بالظبط (routing، auth، rate limiting، aggregation)، إمتى يبقى مفيد وإمتى يبقى bottleneck، الـ BFF pattern، إزاي تعمل versioning للـ API من غير ما تكسر العملاء، وإزاي توثقه بـ OpenAPI.',
    'What an API gateway actually does (routing, auth, rate limiting, aggregation), when it helps and when it becomes a bottleneck, the BFF pattern, how to version an API without breaking clients, and how to document it with OpenAPI.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('تصميم الـ APIs على نطاق واسع', 'APIs at scale'),
  prerequisites: ['scalability-load-balancing'],
  objectives: [
    t('تشرح مسؤوليات الـ API gateway والفرق بينه وبين الـ load balancer', 'Explain API gateway responsibilities and how it differs from a load balancer'),
    t('تقرر إمتى تستخدم BFF', 'Decide when to use a Backend-for-Frontend'),
    t('تختار استراتيجية versioning وتعمل deprecation بشكل آمن', 'Choose a versioning strategy and deprecate safely'),
    t('توثق الـ API بـ OpenAPI وتستخدمه كـ contract', 'Document an API with OpenAPI and use it as a contract'),
  ],
  sections: [
    sec('what', t('الـ API Gateway يعني إيه؟', 'What is an API gateway?'), [
      p(
        "لما يبقى عندك 10 microservices، الموبايل مش المفروض يعرف إن `orders` على port كذا و`users` على host كذا. الـ **API gateway** هو الباب الوحيد اللي العملاء بيخبطوا عليه، وهو اللي بيوديهم للـ service الصح. زي الريسيبشن في فندق: إنت بتكلم الريسيبشن بس، وهو اللي بيكلم الـ housekeeping والمطعم والـ laundry. وفوق الـ routing بيعمل الحاجات المشتركة اللي مش عايز تكررها في كل service: **authentication**، **rate limiting**، **TLS**، **CORS**، **logging**، **request IDs**.",
        "With ten microservices, the mobile app should not know that `orders` lives on one port and `users` on another host. The **API gateway** is the single door clients knock on, and it sends them to the right service. Like a hotel reception desk: you only talk to reception and it talks to housekeeping, the restaurant and laundry. On top of routing it handles cross-cutting concerns you do not want to repeat in every service: **authentication**, **rate limiting**, **TLS**, **CORS**, **logging**, **request IDs**.",
      ),
      diagram(`
        flowchart LR
          M["Mobile app"] --> GW["API Gateway"]
          W["Web SPA"] --> GW
          P["Partners"] --> GW
          GW -->|"/orders/*"| O["orders-service"]
          GW -->|"/users/*"| U["users-service"]
          GW -->|"/catalog/*"| C["catalog-service"]
          GW -.-> A["Auth / JWKS"]
          GW -.-> R["Redis - rate limits"]
      `, t('الـ gateway بيعمل auth و rate limiting مرة واحدة، والـ services وراه بتثق في الـ headers اللي هو بيحطها.', 'The gateway does auth and rate limiting once; services behind it trust the headers it injects.')),
      table(
        [t('الأداة', 'Component'), t('شغلها الأساسي', 'Main job'), t('أمثلة', 'Examples')],
        ['Load balancer', t('يوزع traffic على نسخ من **نفس** الـ service', 'Spread traffic across copies of the **same** service'), 'ALB, NLB, HAProxy'],
        ['Reverse proxy', t('TLS، caching، static files، routing بسيط', 'TLS, caching, static files, simple routing'), 'Nginx, Caddy'],
        ['API gateway', t('routing لـ services **مختلفة** + auth + quotas + API keys + transformations', 'Route to **different** services + auth + quotas + API keys + transformations'), 'Kong, AWS API Gateway, Apigee, Envoy Gateway, Tyk'],
        ['Service mesh', t('الـ traffic **بين** الـ services (east-west): mTLS، retries', 'Traffic **between** services (east-west): mTLS, retries'), 'Istio, Linkerd'],
      ),
    ]),
    sec('responsibilities', t('مسؤوليات الـ Gateway بالكود', 'Gateway responsibilities in code'), [
      p(
        "عشان تفهم الـ gateway من جوه، ده gateway صغير بـ Node. في الإنتاج هتستخدم Kong أو Envoy أو managed gateway، بس المنطق هو هو: اتحقق من الـ token مرة واحدة، حط الـ identity في header، وابعت للـ upstream.",
        "To understand a gateway from the inside, here is a tiny one in Node. In production you would use Kong, Envoy or a managed gateway, but the logic is the same: verify the token once, put the identity in a header, forward upstream.",
      ),
      code('typescript', `
        import express from 'express';
        import { createProxyMiddleware } from 'http-proxy-middleware';
        import { createRemoteJWKSet, jwtVerify } from 'jose';
        import { randomUUID } from 'node:crypto';

        const app = express();
        const jwks = createRemoteJWKSet(new URL('https://auth.example.com/.well-known/jwks.json'));

        app.use((req, res, next) => {
          req.headers['x-request-id'] ??= randomUUID();
          next();
        });

        app.use(async (req, res, next) => {
          if (req.path.startsWith('/public')) return next();
          try {
            const token = req.headers.authorization?.replace('Bearer ', '') ?? '';
            const { payload } = await jwtVerify(token, jwks, { audience: 'api' });
            delete req.headers['x-user-id'];            // never trust a client-sent value
            req.headers['x-user-id'] = String(payload.sub);
            next();
          } catch {
            res.status(401).json({ error: 'unauthorized' });
          }
        });

        const route = (prefix: string, target: string) =>
          app.use(prefix, createProxyMiddleware({ target, changeOrigin: true, proxyTimeout: 5000 }));

        route('/orders', 'http://orders-service:3000');
        route('/users', 'http://users-service:3000');
        app.listen(8080);
      `, {
        title: t('Gateway مبسط: request id + JWT + routing', 'Minimal gateway: request id + JWT + routing'),
        notes: [
          ['9-12', 'كل request ياخد ID يتنقل لكل الـ services عشان الـ tracing.', 'Every request gets an ID propagated to all services for tracing.'],
          [18, 'الـ JWKS بيتعمل له cache، فالتحقق local من غير ما نكلم الـ auth server كل مرة.', 'The JWKS is cached, so verification is local without calling the auth server each time.'],
          [19, 'مهم جداً: امسح أي `x-user-id` جاي من العميل وإلا أي حد يقدر ينتحل شخصية غيره.', 'Critical: strip any client-sent `x-user-id`, otherwise anyone could impersonate anyone.'],
          [28, '`proxyTimeout` — الـ gateway لازم يكون عنده timeout أقل من timeout العميل.', '`proxyTimeout` — the gateway needs a timeout shorter than the client’s.'],
        ],
      }),
      warn(
        "الـ services ورا الـ gateway بتثق في `x-user-id` — يبقى لازم يكونوا **مش reachable** غير من الـ gateway (private network أو mTLS). لو حد وصل للـ service مباشرة يقدر يبعت الـ header ده بنفسه.",
        "Services behind the gateway trust `x-user-id` — so they must be **unreachable** except through the gateway (private network or mTLS). Anyone reaching a service directly could forge that header.",
      ),
    ]),
    sec('bff', t('الـ Aggregation والـ BFF', 'Aggregation and the BFF pattern'), [
      p(
        "شاشة الـ order details في الموبايل محتاجة order + user + shipment. لو الموبايل عمل 3 requests على شبكة 3G، هيبقى بطيء. الحل: الـ gateway (أو service مخصوصة) تعمل الـ 3 calls **بالتوازي** جوه الـ data center وترجع response واحد. لما كل client محتاج شكل مختلف، بنعمل **Backend for Frontend (BFF)**: BFF للموبايل وواحد للويب، كل واحد بيملكه الفريق بتاع الـ frontend ده.",
        "The mobile order-details screen needs order + user + shipment. Three requests over 3G is slow. The fix: the gateway (or a dedicated service) makes the three calls **in parallel** inside the data centre and returns one response. When each client needs a different shape, build a **Backend for Frontend (BFF)**: one for mobile, one for web, each owned by that frontend’s team.",
      ),
      code('typescript', `
        app.get('/bff/mobile/orders/:id', async (req, res) => {
          const id = req.params.id;
          const headers = { 'x-request-id': String(req.headers['x-request-id']) };
          const [order, shipment] = await Promise.all([
            fetch(\`http://orders-service:3000/orders/\${id}\`, { headers, signal: AbortSignal.timeout(800) }).then(r => r.json()),
            fetch(\`http://shipping-service:3000/shipments?orderId=\${id}\`, { headers, signal: AbortSignal.timeout(800) })
              .then(r => r.json())
              .catch(() => null),                       // optional: degrade gracefully
          ]);
          res.json({ id: order.id, total: order.total, status: order.status, tracking: shipment?.trackingUrl ?? null });
        });
      `, {
        notes: [
          [4, 'الـ calls بالتوازي: الـ latency = أبطأ واحد، مش المجموع.', 'Calls run in parallel: latency = the slowest one, not the sum.'],
          [8, 'الـ shipment مش أساسي — لو وقع نرجع `null` بدل ما نفشل الشاشة كلها.', 'Shipment is non-essential — if it fails return `null` instead of failing the whole screen.'],
          [10, 'بنرجع الحقول اللي الموبايل محتاجها بس (payload أصغر).', 'Return only the fields mobile needs (smaller payload).'],
        ],
      }),
      mistake(
        "تحط business logic في الـ gateway (حساب خصومات، validation للـ orders). الـ gateway يبقى \"monolith مخفي\" وكل الفرق محتاجة تعدل فيه ويبقى bottleneck للـ deploys. خليه للـ cross-cutting concerns والـ aggregation الخفيف بس.",
        "Putting business logic in the gateway (discount calculation, order validation). It becomes a \"hidden monolith\" every team must edit and a deployment bottleneck. Keep it to cross-cutting concerns and light aggregation.",
      ),
    ]),
    sec('versioning', t('الـ API Versioning', 'API versioning'), [
      p(
        "أول قاعدة: **ماتكسرش العملاء**. معظم التغييرات ممكن تبقى **additive** (تضيف field، تضيف endpoint، تضيف optional parameter) من غير version جديد. الـ version الجديد بس لما تعمل **breaking change**: تشيل field، تغير type، تغير معنى status، تخلي parameter إجباري.",
        "Rule one: **do not break clients**. Most changes can be **additive** (add a field, an endpoint, an optional parameter) without a new version. A new version is only for a **breaking change**: removing a field, changing a type, changing what a status means, making a parameter required.",
      ),
      table(
        [t('الأسلوب', 'Strategy'), t('مثال', 'Example'), t('مميزات', 'Pros'), t('عيوب', 'Cons')],
        ['URI path', '`/v2/orders`', t('واضح، سهل في الـ routing والـ caching والـ logs', 'Obvious, easy to route, cache and log'), t('الـ URL بيتغير لنفس الـ resource', 'The URL changes for the same resource')],
        ['Header', '`Accept: application/vnd.shop.v2+json`', t('URLs نضيفة، REST-purist', 'Clean URLs, REST-purist'), t('أصعب في التجربة من البراوزر والـ CDN محتاج `Vary`', 'Harder to try in a browser; CDN needs `Vary`')],
        ['Query param', '`/orders?api-version=2024-05-01`', t('سهل، Azure بيستخدمه', 'Easy; used by Azure'), t('سهل تنساه', 'Easy to forget')],
        [t('Date-based', 'Date-based'), '`Stripe-Version: 2024-06-20`', t('كل account مثبت على version، تغييرات صغيرة كتير', 'Each account pinned to a version; many small changes'), t('محتاج طبقة transformations', 'Requires a transformation layer')],
      ),
      code('http', `
        HTTP/1.1 200 OK
        Deprecation: @1735689600
        Sunset: Wed, 01 Jul 2026 00:00:00 GMT
        Link: <https://api.example.com/v2/orders>; rel="successor-version"
      `, {
        title: t('إعلان الـ deprecation في الـ headers', 'Announcing deprecation in headers'),
        notes: [
          [2, '`Deprecation` (RFC 9745) — الـ endpoint ده deprecated من التاريخ ده.', '`Deprecation` (RFC 9745) — this endpoint is deprecated since that date.'],
          [3, '`Sunset` (RFC 8594) — هيتقفل إمتى بالظبط.', '`Sunset` (RFC 8594) — exactly when it will be shut off.'],
        ],
      }),
      best(
        "قيس مين لسه بيستخدم الـ version القديم (log الـ version + الـ API key) قبل ما تقفله، وابعت إيميلات للعملاء دول بالاسم. Stripe بيحافظ على versions قديمة سنين بطبقة بتحول الـ response للشكل القديم.",
        "Measure who still calls the old version (log version + API key) before shutting it, and email those clients by name. Stripe keeps old versions alive for years with a layer that transforms responses back to the old shape.",
      ),
    ]),
    sec('docs', t('التوثيق بـ OpenAPI كـ Contract', 'Documentation with OpenAPI as a contract'), [
      p(
        "الـ **OpenAPI** (اسمه القديم Swagger) ملف YAML/JSON بيوصف الـ endpoints والـ schemas والـ auth. قيمته مش في صفحة الـ docs الحلوة بس — ده **contract**: بتولد منه SDKs للعملاء، mock servers، validation للـ requests في الـ gateway، وفي الـ CI بتكتشف breaking changes تلقائياً (`oasdiff`).",
        "**OpenAPI** (formerly Swagger) is a YAML/JSON file describing endpoints, schemas and auth. Its value is not just a pretty docs page — it is a **contract**: generate client SDKs, mock servers, gateway request validation, and detect breaking changes automatically in CI (`oasdiff`).",
      ),
      code('yaml', `
        openapi: 3.1.0
        info: { title: Orders API, version: 2.3.0 }
        paths:
          /v2/orders/{id}:
            get:
              parameters:
                - { name: id, in: path, required: true, schema: { type: string } }
              responses:
                '200':
                  content:
                    application/json:
                      schema: { $ref: '#/components/schemas/Order' }
                '404': { description: Not found }
        components:
          schemas:
            Order:
              type: object
              required: [id, status, total]
              properties:
                id: { type: string }
                status: { type: string, enum: [pending, paid, shipped, cancelled] }
                total: { type: integer, description: Amount in minor units (piasters) }
      `, {
        notes: [
          [21, 'الـ `enum` جزء من الـ contract — إضافة قيمة جديدة ممكن تكسر عميل بيعمل `switch` exhaustive.', 'The `enum` is part of the contract — adding a value can break a client with an exhaustive `switch`.'],
          [22, 'الفلوس integer بأصغر وحدة عشان مشاكل الـ floating point.', 'Money as an integer in minor units to avoid floating-point issues.'],
        ],
      }),
      code('bash', `
        npx oasdiff breaking openapi-main.yaml openapi-pr.yaml --fail-on ERR
      `, { output: 'error [response-property-removed] at openapi-pr.yaml\n  in API GET /v2/orders/{id}\n    removed the required property \'total\' from the response with the \'200\' status', notes: [[1, 'خطوة في الـ CI تمنع merge لأي breaking change في نفس الـ version.', 'A CI step that blocks merging any breaking change within the same version.']] }),
      tip(
        "في NestJS تقدر تولد الـ OpenAPI من الـ decorators (`@nestjs/swagger`)، وفي Laravel فيه Scramble. اختار: **code-first** (الـ spec يتولد من الكود) أو **design-first** (تكتب الـ spec الأول وتراجعه مع الفرق). الـ public APIs غالباً design-first.",
        "In NestJS you can generate OpenAPI from decorators (`@nestjs/swagger`); Laravel has Scramble. Choose **code-first** (spec generated from code) or **design-first** (write and review the spec first). Public APIs are usually design-first.",
      ),
    ]),
    sec('tradeoffs', t('إمتى ماتستخدمش Gateway', 'When not to use a gateway'), [
      ul(
        ["monolith واحد بـ client واحد: Nginx + middleware في الـ app كفاية.", "A single monolith with one client: Nginx plus app middleware is enough."],
        ["كل hop زيادة = latency (1–5ms) + نقطة فشل. الـ gateway لازم يبقى stateless ومتكرر ورا LB.", "Every extra hop adds latency (1–5 ms) and a failure point. The gateway must be stateless and replicated behind an LB."],
        ["الـ traffic الداخلي بين الـ services ماينفعش يعدي على الـ gateway الخارجي (hairpinning) — ده شغل الـ service mesh أو الـ direct calls.", "Internal service-to-service traffic should not hairpin through the external gateway — that is the mesh’s job or direct calls."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الفرق الأساسي بين الـ API gateway والـ load balancer؟', 'Main difference between an API gateway and a load balancer?'),
      options: [
        t('الـ gateway أسرع', 'The gateway is faster'),
        t('الـ LB بيوزع على نسخ نفس الـ service، والـ gateway بيوجه لـ services مختلفة ويعمل auth و quotas', 'The LB spreads load over copies of one service; the gateway routes to different services and handles auth and quotas'),
        t('مفيش فرق', 'No difference'),
        t('الـ gateway بيشتغل على L4 بس', 'The gateway works only at L4'),
      ],
      answer: 1,
      explanation: t('ممكن الـ gateway يعمل load balancing كمان، بس دوره الأساسي إنه الباب الموحد بالـ policies.', 'A gateway may also load-balance, but its core role is the unified front door with policies.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي تغيير **مش** breaking؟', 'Which change is **not** breaking?'),
      options: [t('تشيل field من الـ response', 'Remove a response field'), t('تضيف optional field للـ response', 'Add an optional response field'), t('تغير `total` من number لـ string', 'Change `total` from number to string'), t('تخلي query param إجباري', 'Make a query param required')],
      answer: 1,
      explanation: t('الإضافة additive؛ العملاء المفروض يتجاهلوا الحقول اللي مايعرفوهاش (tolerant reader).', 'Additions are additive; clients should ignore unknown fields (tolerant reader).'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه الـ gateway لازم يمسح `x-user-id` الجاي من العميل؟', 'Why must the gateway strip a client-sent `x-user-id`?'),
      options: [t('عشان الأداء', 'Performance'), t('عشان الـ services بتثق فيه، فالعميل يقدر ينتحل شخصية غيره', 'Services trust it, so a client could impersonate another user'), t('عشان CORS', 'CORS'), t('مش لازم', 'It need not')],
      answer: 1,
      explanation: t('أي header بيحمل identity لازم يكون الـ gateway هو مصدره الوحيد.', 'Any identity-bearing header must originate only from the gateway.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صمم gateway layer لتطبيق توصيل أكل', 'Design the gateway layer for a food-delivery app'),
      difficulty: 'intermediate',
      requirements: [
        t('3 clients: تطبيق العميل، تطبيق الـ courier، dashboard المطاعم', 'Three clients: customer app, courier app, restaurant dashboard'),
        t('حدد هل محتاج BFF ولا gateway واحد، وإيه اللي يتعمل في الـ gateway', 'Decide whether you need BFFs or one gateway, and what runs in the gateway'),
        t('اقترح استراتيجية versioning لتطبيقات الموبايل اللي مش كل الناس بتحدّثها', 'Propose a versioning strategy for mobile apps that not everyone updates'),
      ],
      hints: [t('تطبيقات الموبايل القديمة بتفضل شغالة سنين.', 'Old mobile app versions stay in use for years.')],
      solution: {
        lang: 'text',
        code: `Edge: CDN/WAF -> API Gateway (Kong/Envoy), replicated, stateless
Gateway: TLS, JWT verification, per-client rate limits, request-id, CORS, routing
BFFs (owned by each frontend team):
  customer-bff  -> menu + cart + order tracking aggregation
  courier-bff   -> assignments + navigation data, small payloads
  restaurant-bff-> orders board, websocket fan-out
Versioning: URI major version (/v1, /v2) + additive changes only within a version;
  log app-version header; minimum supported version enforced via 426/force-update screen;
  Deprecation + Sunset headers; keep v1 until usage < 1%`,
      },
      explanation: t('الـ clients التلاتة احتياجاتهم مختلفة جداً، فالـ BFF بيمنع الـ gateway إنه يتحول لـ monolith. والموبايل محتاج versions تعيش طويل مع force-update كحل أخير.', 'The three clients have very different needs, so BFFs keep the gateway from becoming a monolith. Mobile needs long-lived versions with force-update as a last resort.'),
    },
  ],
  interview: [
    {
      q: t('الـ API gateway ممكن يبقى single point of failure أو bottleneck. إزاي تتجنب ده؟', 'An API gateway can become a SPOF or bottleneck. How do you avoid that?'),
      a: t("خليه stateless (الـ rate limit counters في Redis مثلاً)، شغّل منه نسخ كتير ورا L4 LB في أكتر من AZ، ماتحطش فيه business logic، اعمل timeouts و circuit breakers للـ upstreams عشان service بطيئة ماتاكلش كل الـ connections، وراقب الـ p99 latency اللي بيضيفها. ولو الـ traffic الداخلي بيعدي عليه، شيله لـ direct calls أو mesh.", "Keep it stateless (rate-limit counters in Redis, for instance), run many replicas behind an L4 LB across AZs, keep business logic out, set timeouts and circuit breakers per upstream so one slow service cannot exhaust connections, and monitor the p99 it adds. If internal traffic goes through it, move that to direct calls or a mesh."),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('محتاج تغير `price` من float لـ object `{ amount, currency }`. هتعمل إيه؟', 'You need to change `price` from a float to `{ amount, currency }`. What do you do?'),
      a: t("ده breaking change. الخيار الأول: additive — أضيف `priceV2` (أو `price_money`) جنب القديم وأعلن deprecation للقديم. لو التغيير جزء من إعادة تصميم أكبر، أعمل `/v2` وأخلي الاتنين يعيشوا مع بعض، الـ v1 يتولد من نفس الـ domain model بـ mapper. أراقب استخدام v1 وأبعت `Deprecation`/`Sunset` وأقفله لما الاستخدام يقرب من صفر.", "It is breaking. First option: additive — add `priceV2` (or `price_money`) next to the old field and deprecate the old one. If it is part of a larger redesign, introduce `/v2` and run both, with v1 produced from the same domain model by a mapper. Monitor v1 usage, send `Deprecation`/`Sunset`, and shut it when usage approaches zero."),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['scalability-load-balancing', 'scalability-rate-limiting', 'scalability-service-communication', 'api-design', 'nestjs'],
  realWorld: [
    t('Netflix عمل Zuul كـ gateway وبعدين اتجه لـ BFFs بتكتبها فرق الـ UI بنفسها.', 'Netflix built Zuul as its gateway and later moved to BFFs written by the UI teams themselves.'),
    t('Stripe بيثبت كل account على API version بتاريخ، وبيحول الـ responses للشكل القديم بطبقة compatibility.', 'Stripe pins each account to a dated API version and transforms responses to old shapes through a compatibility layer.'),
    t('GitHub بيستخدم header `X-GitHub-Api-Version` بتواريخ للـ REST API.', 'GitHub uses a dated `X-GitHub-Api-Version` header for its REST API.'),
  ],
};

export default lesson;
