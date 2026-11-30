import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'api-design-rest-fundamentals',
  title: t('أساسيات REST: Resources و Methods و Status Codes', 'REST Fundamentals: Resources, Methods and Status Codes'),
  summary: t(
    'إزاي تصمم REST API نضيف: تسمية الـ resources، اختيار الـ HTTP method الصح، شكل الـ request/response، والـ status code المناسب لكل حالة — مع دورة حياة الـ request كاملة.',
    'How to design a clean REST API: naming resources, choosing the right HTTP method, shaping requests and responses, and returning the correct status code for each case — with the full request lifecycle.',
  ),
  difficulty: 'beginner',
  minutes: 20,
  group: t('تصميم الـ API', 'API Design'),
  prerequisites: ['http', 'backend-basics'],
  objectives: [
    t('تفهم الـ REST constraints وليه الـ resource هو مركز التصميم', 'Understand the REST constraints and why the resource is the centre of the design'),
    t('تسمي الـ endpoints بأسماء جمع ومتداخلة بشكل منطقي', 'Name endpoints with plural, sensibly nested nouns'),
    t('تختار بين GET/POST/PUT/PATCH/DELETE وتفهم safe و idempotent', 'Choose between GET/POST/PUT/PATCH/DELETE and understand safe vs idempotent'),
    t('ترجع الـ status code الصح لكل سيناريو (201, 204, 400, 401, 403, 404, 409, 422, 429)', 'Return the correct status code for each scenario (201, 204, 400, 401, 403, 404, 409, 422, 429)'),
    t('ترسم وتشرح دورة حياة REST request من المتصفح لحد الـ database ورجوع', 'Draw and explain the REST request lifecycle from the browser to the database and back'),
  ],
  sections: [
    sec('what', t('يعني إيه REST؟', 'What is REST?'), [
      p(
        "بص، REST (Representational State Transfer) مش library ولا protocol — ده **أسلوب معماري** وصفه Roy Fielding سنة 2000. الفكرة: السيرفر عنده **resources** (مستخدمين، طلبات، منتجات)، وكل resource ليه **URL**، والعميل بيتعامل معاه عن طريق الـ HTTP methods الموحدة. اللي بيتنقل على السلك مش الـ resource نفسه، ده **representation** ليه (غالباً JSON).",
        "REST (Representational State Transfer) is not a library or a protocol — it is an **architectural style** described by Roy Fielding in 2000. The idea: the server exposes **resources** (users, orders, products), each resource has a **URL**, and the client manipulates it through the uniform HTTP methods. What travels on the wire is not the resource itself but a **representation** of it (usually JSON).",
      ),
      p(
        "تخيل منيو مطعم: كل طبق ليه رقم ثابت (الـ URL)، وانت بتقول للجرسون \"هات\" أو \"زوّد\" أو \"الغي\" (الـ methods). الجرسون مش محتاج يفتكرك من الطلب اللي فات — كل طلب لوحده فيه كل المعلومات (stateless).",
        "Think of a restaurant menu: every dish has a fixed number (the URL), and you tell the waiter \"bring\", \"add\" or \"cancel\" (the methods). The waiter does not need to remember your previous order — each request carries all the information it needs (stateless).",
      ),
      h('الـ REST constraints', 'The REST constraints'),
      table(
        [t('الـ Constraint', 'Constraint'), t('معناه عملياً', 'What it means in practice')],
        ['Client–Server', t('الـ UI منفصل عن الـ data/logic، وكل واحد يتطور لوحده', 'UI is separated from data/logic so each evolves independently')],
        ['Stateless', t('كل request فيه كل اللي محتاجه (token، params)؛ السيرفر مش بيحفظ session في الذاكرة', 'Each request carries everything it needs (token, params); the server keeps no in-memory session')],
        ['Cacheable', t('الـ responses بتعلن هي قابلة للـ cache ولا لأ (`Cache-Control`, `ETag`)', 'Responses declare whether they are cacheable (`Cache-Control`, `ETag`)')],
        ['Uniform interface', t('نفس الـ methods ونفس الـ status codes لكل الـ resources', 'Same methods and status codes for every resource')],
        ['Layered system', t('ممكن يبقى في CDN أو gateway أو load balancer في النص من غير ما العميل يعرف', 'A CDN, gateway or load balancer can sit in between without the client knowing')],
        ['Code on demand (optional)', t('السيرفر ممكن يبعت كود ينفذه العميل — نادراً ما بيتستخدم في APIs', 'The server may send executable code — rarely used for APIs')],
      ),
      info(
        "أغلب الـ APIs اللي بنسميها REST هي فعلياً \"RESTful-ish\": بتلتزم بالـ resources والـ methods والـ status codes، ومش بتطبق HATEOAS (الـ links اللي بتقول للعميل يعمل إيه بعد كده). ده مقبول تماماً في الشغل.",
        "Most APIs we call REST are really \"RESTful-ish\": they respect resources, methods and status codes but skip HATEOAS (links telling the client what it can do next). That is perfectly acceptable in industry.",
      ),
    ]),
    sec('resources', t('تسمية الـ Resources والـ URLs', 'Naming resources and URLs'), [
      p(
        "القاعدة الذهبية: الـ URL **اسم** (noun) والـ method هو **الفعل** (verb). يبقى `POST /orders` مش `POST /createOrder`. استخدم الجمع، و kebab-case، ومتعملش nesting أعمق من مستوى واحد.",
        "The golden rule: the URL is a **noun** and the method is the **verb**. So `POST /orders`, not `POST /createOrder`. Use plurals, kebab-case, and avoid nesting more than one level deep.",
      ),
      table(
        [t('العملية', 'Operation'), t('سيء', 'Bad'), t('كويس', 'Good')],
        [t('قائمة الطلبات', 'List orders'), '`GET /getOrders`', '`GET /orders`'],
        [t('طلب واحد', 'One order'), '`GET /order?id=42`', '`GET /orders/42`'],
        [t('إنشاء طلب', 'Create order'), '`POST /orders/create`', '`POST /orders`'],
        [t('عناصر طلب', 'Items of an order'), '`GET /orderItems?order=42`', '`GET /orders/42/items`'],
        [t('طلبات مستخدم', "A user's orders"), '`GET /users/7/orders/42/items/3/notes`', '`GET /orders?userId=7`'],
        [t('إلغاء طلب (action)', 'Cancel order (action)'), '`GET /cancelOrder/42`', '`POST /orders/42/cancellation`'],
      ),
      tip(
        "لما يكون عندك action مش CRUD (إلغاء، دفع، إعادة إرسال)، حوله لـ resource: `POST /orders/42/cancellation` أو `POST /payments`. لو مستحيل، `POST /orders/42:cancel` (أسلوب Google) مقبول — المهم تبقى ثابت في كل الـ API.",
        "When you have a non-CRUD action (cancel, pay, resend), model it as a resource: `POST /orders/42/cancellation` or `POST /payments`. If that feels forced, `POST /orders/42:cancel` (Google's style) is acceptable — what matters is consistency across the whole API.",
      ),
    ]),
    sec('methods', t('الـ HTTP Methods: safe و idempotent', 'HTTP methods: safe and idempotent'), [
      p(
        "**Safe** يعني الـ method مش بيغير حاجة على السيرفر (قراءة بس). **Idempotent** يعني لو بعت نفس الـ request مرة أو عشر مرات، الحالة النهائية على السيرفر واحدة. ده مهم جداً عشان الـ retries: الـ browser والـ proxies والـ client libraries بيعيدوا الـ idempotent requests بأمان لو النت فصل.",
        "**Safe** means the method does not change server state (read-only). **Idempotent** means sending the same request once or ten times leaves the server in the same final state. This matters for retries: browsers, proxies and client libraries can safely retry idempotent requests after a network failure.",
      ),
      table(
        ['Method', t('الاستخدام', 'Use'), 'Safe', 'Idempotent', t('Body؟', 'Body?'), t('رد النجاح المعتاد', 'Typical success')],
        ['GET', t('قراءة resource أو collection', 'Read a resource or collection'), '✓', '✓', t('لأ', 'No'), '200'],
        ['POST', t('إنشاء أو تنفيذ action', 'Create or run an action'), '✗', '✗', t('أيوه', 'Yes'), '201 + Location / 202'],
        ['PUT', t('استبدال كامل (أو إنشاء بـ id معروف)', 'Full replace (or create at known id)'), '✗', '✓', t('أيوه', 'Yes'), '200 / 204'],
        ['PATCH', t('تعديل جزئي', 'Partial update'), '✗', t('مش مضمون', 'Not guaranteed'), t('أيوه', 'Yes'), '200 / 204'],
        ['DELETE', t('حذف', 'Delete'), '✗', '✓', t('عادة لأ', 'Usually no'), '204'],
        ['HEAD / OPTIONS', t('headers بس / الـ CORS preflight', 'Headers only / CORS preflight'), '✓', '✓', t('لأ', 'No'), '200 / 204'],
      ),
      code('http', `
        PUT /users/7/settings HTTP/1.1
        Content-Type: application/json

        { "theme": "dark", "language": "ar", "emailDigest": false }

        PATCH /users/7/settings HTTP/1.1
        Content-Type: application/merge-patch+json

        { "theme": "light" }
      `, {
        title: t('PUT بيستبدل كل حاجة، PATCH بيغير الحقول المبعوتة بس', 'PUT replaces everything, PATCH changes only the fields sent'),
        notes: [
          ['1-4', 'الـ PUT لازم يبعت الـ representation كامل؛ أي حقل ناقص المفروض يرجع للـ default.', 'PUT must send the full representation; any missing field should reset to its default.'],
          ['7', '`application/merge-patch+json` (RFC 7396) بيقول إن الـ body ده merge patch: حقل = قيمة جديدة، `null` = امسحه.', '`application/merge-patch+json` (RFC 7396) declares a merge patch: field = new value, `null` = remove it.'],
        ],
      }),
      warn(
        "الـ POST مش idempotent: لو العميل عمل retry بعد timeout ممكن يتعمل طلبين. الحل المعروف هو `Idempotency-Key` header — اتشرح بالتفصيل في [[scalability]].",
        "POST is not idempotent: a client retry after a timeout can create two orders. The standard fix is an `Idempotency-Key` header — covered in depth in [[scalability]].",
      ),
    ]),
    sec('status-codes', t('الـ Status Codes الصح لكل حالة', 'The right status code for each case'), [
      p(
        "الـ status code هو أول حاجة الـ client بيبص عليها قبل ما يقرا الـ body. لو رجعت `200` ومعاه `{ \"error\": true }` انت كده كسرت كل الـ tooling: الـ interceptors، الـ monitoring، الـ caching، والـ retries.",
        "The status code is the first thing a client reads, before the body. Returning `200` with `{ \"error\": true }` breaks all tooling: interceptors, monitoring, caching and retries.",
      ),
      table(
        ['Code', t('المعنى', 'Meaning'), t('امتى تستخدمه', 'When to use it')],
        ['200 OK', t('نجاح وفيه body', 'Success with a body'), t('GET، أو PATCH بيرجع الـ resource المتعدل', 'GET, or PATCH returning the updated resource')],
        ['201 Created', t('اتعمل resource جديد', 'A resource was created'), t('POST ناجح + `Location: /orders/42`', 'Successful POST + `Location: /orders/42`')],
        ['202 Accepted', t('اتقبل وهيتنفذ بعدين', 'Accepted, processed later'), t('export كبير أو job في queue', 'Large export or queued job')],
        ['204 No Content', t('نجاح من غير body', 'Success without a body'), t('DELETE أو PUT مش محتاج يرجع حاجة', 'DELETE or PUT with nothing to return')],
        ['304 Not Modified', t('الـ cache لسه صالح', 'Cached copy still valid'), t('رد على `If-None-Match` بنفس الـ ETag', 'Reply to `If-None-Match` with the same ETag')],
        ['400 Bad Request', t('الـ request نفسه مش مفهوم', 'Request is malformed'), t('JSON مكسور، query param نوعه غلط', 'Broken JSON, wrong query param type')],
        ['401 Unauthorized', t('مش متعرف عليك (authentication)', 'Not authenticated'), t('مفيش token أو انتهى', 'Missing or expired token')],
        ['403 Forbidden', t('متعرف عليك بس مش مسموحلك', 'Authenticated but not allowed'), t('user عادي بيحاول يمسح منتج', 'A regular user deleting a product')],
        ['404 Not Found', t('الـ resource مش موجود', 'Resource does not exist'), t('أو مخبيه عن حد مالوش صلاحية', 'Or hiding it from someone without access')],
        ['409 Conflict', t('تعارض مع الحالة الحالية', 'Conflicts with current state'), t('email مستخدم قبل كده، version قديمة', 'Email already taken, stale version')],
        ['412 Precondition Failed', t('الـ `If-Match` مش مطابق', '`If-Match` did not match'), t('optimistic locking بالـ ETag', 'Optimistic locking with ETag')],
        ['415 Unsupported Media Type', t('الـ Content-Type مش مدعوم', 'Unsupported Content-Type'), t('بعت XML لـ endpoint بيقبل JSON بس', 'Sent XML to a JSON-only endpoint')],
        ['422 Unprocessable Content', t('الشكل سليم بس الداتا مش valid', 'Well-formed but semantically invalid'), t('validation errors (Laravel بيستخدمه افتراضياً)', 'Validation errors (Laravel default)')],
        ['429 Too Many Requests', t('عديت الـ rate limit', 'Rate limit exceeded'), t('مع `Retry-After`', 'With `Retry-After`')],
        ['500 / 502 / 503 / 504', t('مشكلة عند السيرفر أو اللي وراه', 'Server or upstream failure'), t('bug، upstream واقع، صيانة، timeout', 'Bug, upstream down, maintenance, timeout')],
      ),
      mistake(
        "الخلط بين 401 و 403: الـ 401 معناها \"مين انت؟\" والعميل المفروض يعمل login أو refresh. الـ 403 معناها \"عارفك، بس لأ\" — الـ refresh مش هيحل حاجة. لو الـ interceptor بتاعك بيعمل refresh على 403 هتدخل في loop.",
        "Confusing 401 and 403: 401 means \"who are you?\" and the client should log in or refresh. 403 means \"I know you, but no\" — refreshing will not help. An interceptor that refreshes on 403 will loop forever.",
      ),
    ]),
    sec('request-response', t('شكل الـ Request والـ Response', 'Request and response shape'), [
      p(
        "خلي شكل الـ JSON ثابت في الـ API كلها: نفس الـ casing (غالباً `camelCase` لو العملاء JavaScript)، التواريخ ISO 8601 بالـ UTC، الفلوس integers بأصغر وحدة (قروش/cents) عشان الـ floating point، والـ ids strings لو ممكن تكبر عن `Number.MAX_SAFE_INTEGER`.",
        "Keep the JSON shape consistent across the whole API: one casing (usually `camelCase` for JavaScript clients), ISO 8601 dates in UTC, money as integers in the smallest unit (cents) to avoid floating point issues, and ids as strings if they can exceed `Number.MAX_SAFE_INTEGER`.",
      ),
      code('http', `
        POST /api/v1/orders HTTP/1.1
        Host: shop.example.com
        Authorization: Bearer eyJhbGciOi...
        Content-Type: application/json
        Accept: application/json
        Idempotency-Key: 5f0c1e9a-1d2b-4c43-9a43-0d6b7f1c2e11

        {
          "items": [{ "productId": "p_981", "quantity": 2 }],
          "shippingAddressId": "addr_12"
        }

        HTTP/1.1 201 Created
        Location: /api/v1/orders/ord_7781
        Content-Type: application/json
        ETag: "v1"

        {
          "id": "ord_7781",
          "status": "pending",
          "totalCents": 45000,
          "currency": "EGP",
          "createdAt": "2026-11-30T10:15:00Z",
          "items": [{ "productId": "p_981", "quantity": 2, "unitPriceCents": 22500 }]
        }
      `, {
        notes: [
          ['3', 'الـ token في header، مش في الـ URL (الـ URLs بتتسجل في الـ logs).', 'The token goes in a header, never in the URL (URLs end up in logs).'],
          ['6', 'بيخلي الـ POST آمن للـ retry.', 'Makes the POST safe to retry.'],
          ['14-15', '`201` مع `Location` بيقول للعميل فين الـ resource الجديد.', '`201` with `Location` tells the client where the new resource lives.'],
          ['22', 'الفلوس integer + currency منفصلة.', 'Money is an integer plus a separate currency.'],
        ],
      }),
      h('Envelope ولا لأ؟', 'Envelope or not?'),
      p(
        "فيه مدرستين: ترجع الـ resource مباشرة، أو تلفه في `{ \"data\": ... }`. الـ envelope مفيد للـ collections عشان تحط جنبه `meta` (pagination) و `links`. اختار واحد وامشي عليه. Laravel API Resources بيعمل `data` تلقائياً.",
        "Two schools: return the resource directly, or wrap it in `{ \"data\": ... }`. An envelope is useful for collections because you can add `meta` (pagination) and `links` beside it. Pick one and stick to it. Laravel API Resources wrap in `data` by default.",
      ),
    ]),
    sec('lifecycle', t('دورة حياة الـ REST Request', 'The REST request lifecycle'), [
      p(
        "خلينا نمشي ورا request واحد من أول ما المستخدم يدوس \"اطلب\" لحد ما يشوف الطلب اتعمل. كل مرحلة هنا ليها درس لوحدها في الموديول ده.",
        "Let us follow one request from the moment the user clicks \"Order\" until they see the confirmation. Every stage here has its own lesson in this module.",
      ),
      diagram(t(`
        sequenceDiagram
          participant U as "المستخدم"
          participant FE as "Frontend + interceptor"
          participant GW as "CDN / Gateway"
          participant API as "API Server"
          participant DB as "Database"
          U->>FE: "يدوس اطلب"
          FE->>FE: "loading = true + يحط token"
          FE->>GW: "POST /api/v1/orders"
          GW->>GW: "TLS + rate limit + CORS"
          GW->>API: "يوصل الـ request"
          API->>API: "middleware: auth ثم validation"
          API->>DB: "INSERT جوه transaction"
          DB-->>API: "ord_7781"
          API-->>GW: "201 Created + JSON"
          GW-->>FE: "201"
          FE->>FE: "loading = false + تحديث الـ cache"
          FE-->>U: "رسالة نجاح"
      `, `
        sequenceDiagram
          participant U as "User"
          participant FE as "Frontend + interceptor"
          participant GW as "CDN / Gateway"
          participant API as "API Server"
          participant DB as "Database"
          U->>FE: "Clicks Order"
          FE->>FE: "loading = true, attach token"
          FE->>GW: "POST /api/v1/orders"
          GW->>GW: "TLS, rate limit, CORS"
          GW->>API: "Forward request"
          API->>API: "middleware: auth then validation"
          API->>DB: "INSERT inside transaction"
          DB-->>API: "ord_7781"
          API-->>GW: "201 Created + JSON"
          GW-->>FE: "201"
          FE->>FE: "loading = false, update cache"
          FE-->>U: "Success message"
      `), t('دورة حياة REST request كاملة من الـ UI للـ database ورجوع.', 'A complete REST request lifecycle from the UI to the database and back.')),
      ol(
        ["**الـ Frontend**: بيعمل serialize للـ body، الـ interceptor بيحط الـ token والـ headers، والـ UI بيدخل loading state.", "**Frontend**: serialises the body, the interceptor attaches the token and headers, and the UI enters a loading state."],
        ["**الشبكة/الـ Gateway**: DNS ثم TLS ثم CORS preflight لو cross-origin، ثم rate limiting.", "**Network/Gateway**: DNS, then TLS, then a CORS preflight if cross-origin, then rate limiting."],
        ["**الـ API**: routing ثم middleware (auth، logging) ثم validation ثم الـ controller/service ثم الـ database.", "**API**: routing, then middleware (auth, logging), then validation, then the controller/service, then the database."],
        ["**الرد**: status code + headers (`Location`, `ETag`, `Cache-Control`) + body.", "**Response**: status code + headers (`Location`, `ETag`, `Cache-Control`) + body."],
        ["**الـ Frontend تاني**: يقفل الـ loading، يعرض النتيجة أو الخطأ، ويحدث أو يعمل invalidate للـ cache.", "**Frontend again**: ends loading, renders the result or the error, and updates or invalidates its cache."],
      ),
    ]),
    sec('express-example', t('مثال كامل: Orders API في Express', 'Full example: an Orders API in Express'), [
      code('typescript', `
        import express from 'express';
        const app = express();
        app.use(express.json());

        type Order = { id: string; status: 'pending' | 'paid' | 'cancelled'; totalCents: number };
        const orders = new Map<string, Order>();

        app.get('/api/v1/orders', (_req, res) => {
          res.json({ data: [...orders.values()] });
        });

        app.get('/api/v1/orders/:id', (req, res) => {
          const order = orders.get(req.params.id);
          if (!order) return res.status(404).json({ title: 'Order not found' });
          res.json(order);
        });

        app.post('/api/v1/orders', (req, res) => {
          const totalCents = Number(req.body?.totalCents);
          if (!Number.isInteger(totalCents) || totalCents <= 0) {
            return res.status(422).json({ title: 'Validation failed', errors: { totalCents: ['must be a positive integer'] } });
          }
          const order: Order = { id: 'ord_' + (orders.size + 1), status: 'pending', totalCents };
          orders.set(order.id, order);
          res.status(201).location('/api/v1/orders/' + order.id).json(order);
        });

        app.post('/api/v1/orders/:id/cancellation', (req, res) => {
          const order = orders.get(req.params.id);
          if (!order) return res.status(404).end();
          if (order.status === 'paid') return res.status(409).json({ title: 'Paid orders cannot be cancelled' });
          order.status = 'cancelled';
          res.json(order);
        });

        app.delete('/api/v1/orders/:id', (req, res) => {
          orders.delete(req.params.id);
          res.status(204).end();
        });

        app.listen(3000);
      `, {
        notes: [
          ['8-10', 'الـ collection ملفوفة في `data` عشان نقدر نضيف `meta` للـ pagination بعدين.', 'The collection is wrapped in `data` so `meta` can be added for pagination later.'],
          ['20-22', 'الداتا شكلها JSON سليم بس قيمتها غلط → 422.', 'Well-formed JSON with an invalid value → 422.'],
          ['25', '201 + `Location` header.', '201 + `Location` header.'],
          ['31', 'تعارض مع حالة الـ resource → 409.', 'Conflict with the resource state → 409.'],
          ['36-39', 'الـ DELETE idempotent: حتى لو مش موجود بنرجع 204 (بعض الفرق بترجع 404 — الاتنين مقبولين لو ثابتين).', 'DELETE is idempotent: we return 204 even if absent (some teams return 404 — both are fine if consistent).'],
        ],
        output: `
          $ curl -i -X POST localhost:3000/api/v1/orders -H 'Content-Type: application/json' -d '{"totalCents":45000}'
          HTTP/1.1 201 Created
          Location: /api/v1/orders/ord_1
          {"id":"ord_1","status":"pending","totalCents":45000}
        `,
      }),
      info(
        "الـ error bodies هنا مبسطة عمداً. في [[api-design-validation-errors]] هنوحدهم على RFC 9457 Problem Details.",
        "The error bodies here are deliberately simple. In [[api-design-validation-errors]] we standardise them on RFC 9457 Problem Details.",
      ),
    ]),
    sec('mistakes', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
      mistake(
        "استخدام GET لعمليات بتغير حاجة (`GET /orders/42/delete`). الـ crawlers والـ prefetch في المتصفح ممكن يمسحوا داتا حقيقية.",
        "Using GET for state-changing operations (`GET /orders/42/delete`). Crawlers and browser prefetch can then delete real data.",
      ),
      mistake(
        "ترجيع الـ database model كما هو (فيه `password_hash` و `internal_notes`). دايماً اعمل mapping لـ DTO/Resource صريح.",
        "Returning the raw database model (including `password_hash` and `internal_notes`). Always map to an explicit DTO/Resource.",
      ),
      best(
        "اعمل style guide صغير للـ API (casing، شكل الأخطاء، الـ pagination، التواريخ) واكتبه في OpenAPI — ده العقد بين الفرق.",
        "Write a short API style guide (casing, error shape, pagination, dates) and encode it in OpenAPI — it is the contract between teams.",
      ),
      best(
        "رجّع الـ resource المتعدل في رد الـ POST/PATCH عشان الـ frontend يحدث الـ cache من غير request تاني.",
        "Return the updated resource from POST/PATCH so the frontend can update its cache without a second request.",
      ),
      ul(
        ["استخدم `Location` مع 201، و `Retry-After` مع 429 و 503.", "Use `Location` with 201, and `Retry-After` with 429 and 503."],
        ["متحطش verbs في الـ URLs، ومتحطش امتداد زي `.json`.", "No verbs in URLs, and no extensions like `.json`."],
        ["الـ ids اللي بتظهر للعميل خليها opaque (`ord_7781` أو UUID) مش auto-increment لو مش عايز حد يعد طلباتك.", "Make public ids opaque (`ord_7781` or UUID) rather than auto-increment if you do not want others counting your orders."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي endpoint أنسب لإلغاء طلب؟', 'Which endpoint is most appropriate for cancelling an order?'),
      options: ['GET /orders/42/cancel', 'POST /cancelOrder?id=42', 'POST /orders/42/cancellation', 'PUT /orders/cancel/42'],
      answer: 2,
      explanation: t('بنحول الـ action لـ resource فرعي وبنستخدم POST لأنه بيغير الحالة. GET ممنوع لعمليات بتغير داتا.', 'We model the action as a sub-resource and use POST because it changes state. GET must never change data.'),
      difficulty: 'beginner',
    },
    {
      q: t('مستخدم معاه token صالح بيحاول يمسح منتج وهو مش admin. الـ status الصح؟', 'A user with a valid token tries to delete a product but is not an admin. Correct status?'),
      options: ['401', '403', '404', '422'],
      answer: 1,
      explanation: t('هو متعرف عليه (authenticated) بس مش مسموحله (authorization) → 403.', 'They are authenticated but not authorised → 403.'),
      difficulty: 'beginner',
    },
    {
      q: t('أنهي method idempotent بس مش safe؟', 'Which method is idempotent but not safe?'),
      options: ['GET', 'POST', 'PUT', 'HEAD'],
      answer: 2,
      explanation: t('PUT بيغير الحالة (مش safe) لكن تكراره بيوصل لنفس النتيجة (idempotent).', 'PUT changes state (not safe) but repeating it yields the same result (idempotent).'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ body JSON سليم بس `email` مش بصيغة email. أنسب رد؟', 'The JSON body is well-formed but `email` is not a valid email. Best response?'),
      options: ['200 with error flag', '400', '422', '500'],
      answer: 2,
      explanation: t('422 للداتا اللي شكلها سليم ومعناها غلط. 400 أنسب للـ JSON المكسور. (بعض الفرق بتستخدم 400 للاتنين — المهم الثبات.)', '422 is for well-formed but semantically invalid data. 400 fits broken JSON. (Some teams use 400 for both — consistency matters.)'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صمم REST API لنظام حجز عيادة', 'Design a REST API for a clinic booking system'),
      difficulty: 'beginner',
      requirements: [
        t('الـ Resources هي: doctors و slots و appointments', 'Resources: doctors, slots, appointments'),
        t('اعرض المواعيد المتاحة لدكتور، احجز موعد، الغي موعد، اعرض مواعيدي', 'List a doctor\'s available slots, book, cancel, list my appointments'),
        t('حدد الـ method والـ URL والـ status code للنجاح ولحالة الموعد محجوز بالفعل', 'Specify method, URL and status for success and for an already-booked slot'),
      ],
      hints: [t('الإلغاء action — حوله لـ resource أو استخدم PATCH للـ status.', 'Cancellation is an action — model it as a resource or PATCH the status.')],
      expected: t('جدول endpoints متسق بأسماء جمع ومن غير verbs.', 'A consistent endpoint table with plural nouns and no verbs.'),
      solution: {
        lang: 'text',
        code: `GET    /doctors/{id}/slots?date=2026-12-01&available=true   200
POST   /appointments  { slotId }                               201 + Location
                                                               409 if slot already booked
GET    /appointments?patientId=me                              200
GET    /appointments/{id}                                      200 / 404
POST   /appointments/{id}/cancellation                         200 / 409 if already in the past
DELETE /appointments/{id}   (admin hard delete)                204 / 403 for patients`,
      },
      explanation: t(
        "الـ slots متداخلة تحت الـ doctor لأنها ملكه فعلاً، لكن الـ appointments resource مستقل عشان نقدر نفلتر بالمريض أو الدكتور. الحجز المتكرر 409 لأنه تعارض مع حالة الـ slot، مش خطأ في الـ input.",
        "Slots are nested under the doctor because they truly belong to it, but appointments is a top-level resource so it can be filtered by patient or doctor. Double booking is 409 because it conflicts with the slot's state, not with input validity.",
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين PUT و PATCH؟ وإمتى PATCH مش idempotent؟', 'What is the difference between PUT and PATCH? When is PATCH not idempotent?'),
      a: t(
        "PUT بيستبدل الـ representation كامل وهو idempotent. PATCH بيبعت تغييرات جزئية. لو الـ patch بيقول \"خلي الـ theme = dark\" (merge patch) فهو عملياً idempotent، لكن لو بيقول \"زود الـ quantity بواحد\" أو JSON Patch بـ `add` على array، كل تكرار بيغير النتيجة — فمش idempotent.",
        "PUT replaces the entire representation and is idempotent. PATCH sends partial changes. A merge patch like \"set theme = dark\" is effectively idempotent, but a patch saying \"increment quantity by one\" or a JSON Patch `add` to an array changes the result on every repeat — so it is not idempotent.",
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إزاي تحمي PATCH من الـ lost updates؟', 'How do you protect a PATCH from lost updates?')],
      mistakes: [t('القول إن PATCH عمره ما بيكون idempotent أو دايماً idempotent.', 'Claiming PATCH is never or always idempotent.')],
    },
    {
      q: t('ليه رجوع 200 مع `{ success: false }` فكرة وحشة؟', 'Why is returning 200 with `{ success: false }` a bad idea?'),
      a: t(
        "عشان كل الـ infrastructure بتعتمد على الـ status: الـ HTTP clients (Axios/HttpClient) مش هيرموا error، الـ interceptors مش هتشتغل، الـ monitoring هيحسب الطلب ناجح، الـ CDN ممكن يعمله cache، والـ retries مش هتعرف تفرق بين خطأ مؤقت ودائم.",
        "Because the whole infrastructure relies on the status: HTTP clients (Axios/HttpClient) will not throw, interceptors will not fire, monitoring counts it as success, a CDN may cache it, and retry logic cannot distinguish transient from permanent errors.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('اشرح يعني إيه stateless في REST وإزاي ده بيساعد في الـ scaling.', 'Explain statelessness in REST and how it helps scaling.'),
      a: t(
        "كل request فيه كل المعلومات المطلوبة (token، params)، والسيرفر مش بيحتفظ بحالة العميل في الذاكرة بين الطلبات. ده معناه إن أي instance ورا الـ load balancer تقدر ترد على أي request، فتقدر تزود instances أفقياً من غير sticky sessions. الحالة نفسها بتتحفظ في DB أو Redis مشترك.",
        "Each request carries all required information (token, params) and the server keeps no client state in memory between requests. Any instance behind the load balancer can serve any request, so you scale horizontally without sticky sessions. Persistent state lives in a shared DB or Redis.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('هل الـ session cookies بتكسر الـ statelessness؟', 'Do session cookies break statelessness?')],
    },
  ],
  related: ['api-design-rest-graphql-grpc', 'api-design-validation-errors', 'http', 'express', 'laravel'],
  realWorld: [
    t('Stripe و GitHub APIs أمثلة ممتازة لـ REST متسق: ids opaque، أخطاء موحدة، و idempotency keys.', 'The Stripe and GitHub APIs are excellent examples of consistent REST: opaque ids, uniform errors and idempotency keys.'),
    t('أي تطبيق e-commerce فيه نفس النمط: products و carts و orders و payments كـ resources.', 'Every e-commerce app follows the same pattern: products, carts, orders and payments as resources.'),
  ],
};

export default lesson;
