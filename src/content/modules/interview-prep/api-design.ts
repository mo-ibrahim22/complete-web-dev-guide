import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-api-design',
    title: t('أسئلة إنترفيو: تصميم الـ APIs', 'Interview Questions: API Design'),
    summary: t(
      'REST و الـ resources، الـ status codes، الـ idempotency، الـ pagination، الـ versioning، الـ errors، الـ auth، الـ rate limiting، و GraphQL/gRPC.',
      'REST and resources, status codes, idempotency, pagination, versioning, errors, auth, rate limiting, and GraphQL/gRPC.',
    ),
    difficulty: 'intermediate',
    minutes: 28,
    group: t('الـ APIs ومعمارية الـ Backend', 'APIs and Backend Architecture'),
    prerequisites: ['api-design', 'http'],
    objectives: [
      t('تصمم endpoints بـ resources و methods و status codes صح وتبرر اختياراتك', 'Design endpoints with correct resources, methods and status codes and justify your choices'),
      t('تشرح الـ idempotency والـ pagination والـ versioning بعمق مع الـ trade-offs', 'Explain idempotency, pagination and versioning in depth with their trade-offs'),
      t('تقارن REST و GraphQL و gRPC وتختار حسب السيناريو', 'Compare REST, GraphQL and gRPC and choose per scenario'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'أسئلة الـ API design مش عن framework معين، دي عن **الـ contract** اللي بينك وبين الـ clients. الإنترفيور عايز يشوف إنك بتفكر في: الـ consistency، الـ evolvability (إزاي الـ API يكبر من غير ما يكسر الـ clients)، الـ correctness تحت الـ retries والـ failures، والأمان. راجع [[api-design]] و [[http]] و [[interview-prep-web-fundamentals]].',
          'API design questions are not about a specific framework; they are about **the contract** between you and your clients. The interviewer wants to see that you think about consistency, evolvability (growing the API without breaking clients), correctness under retries and failures, and security. Review [[api-design]], [[http]] and [[interview-prep-web-fundamentals]].',
        ),
        table(
          [t('الموضوع', 'Topic'), t('سؤال نموذجي', 'Typical question')],
          ['REST', t('صمم endpoints لـ orders و items', 'Design endpoints for orders and items')],
          ['HTTP semantics', t('PUT vs PATCH، و 401 vs 403', 'PUT vs PATCH, and 401 vs 403')],
          ['Idempotency', t('إزاي تمنع الدفع مرتين لو الـ client عمل retry؟', 'How do you prevent double charging when the client retries?')],
          ['Pagination', 'offset vs cursor'],
          ['Evolution', t('versioning و breaking changes', 'Versioning and breaking changes')],
          ['Paradigms', 'REST vs GraphQL vs gRPC'],
        ),
        tip(
          'في أي سؤال "صمم API"، ابدأ بالـ resources والعلاقات، بعدين الـ operations، بعدين الـ edge cases (errors، pagination، auth، idempotency). ده بيوريهم إن عندك framework في التفكير مش بس حافظ.',
          'In any "design an API" question, start with resources and relationships, then operations, then edge cases (errors, pagination, auth, idempotency). It shows a thinking framework, not memorization.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('صمم REST endpoints لنظام orders فيه items و payments.', 'Design REST endpoints for an orders system with items and payments.'),
        a: t('ابدأ بالـ resources كأسماء جمع (nouns)، والـ methods هي الأفعال. `GET /orders?status=paid&cursor=...` للـ list، `POST /orders` ينشئ ويرجع **201** مع `Location`، `GET /orders/{id}`، `PATCH /orders/{id}` لتعديل جزئي. الـ items sub-resource لأنها مالهاش معنى من غير order: `POST /orders/{id}/items`. الأفعال اللي مش CRUD (زي الإلغاء) يا إما state change (`PATCH` بـ `status: cancelled`) يا إما sub-resource بيمثل الفعل (`POST /orders/{id}/cancellation`) — ده أوضح لما يكون فيه side effects (refund، إيميل). الـ payments resource منفصلة لأن ليها lifecycle خاص بيها: `POST /orders/{id}/payments` مع `Idempotency-Key`. ماتعملش nesting أعمق من مستوى واحد؛ `GET /items/{id}` مباشرة لو الـ id unique.', 'Start with resources as plural nouns; methods are the verbs. `GET /orders?status=paid&cursor=...` for listing, `POST /orders` creates and returns **201** with `Location`, `GET /orders/{id}`, `PATCH /orders/{id}` for partial updates. Items are a sub-resource because they are meaningless without an order: `POST /orders/{id}/items`. Non-CRUD actions (like cancelling) are either a state change (`PATCH` with `status: cancelled`) or a sub-resource representing the action (`POST /orders/{id}/cancellation`) — clearer when there are side effects (refund, email). Payments are a separate resource with their own lifecycle: `POST /orders/{id}/payments` with an `Idempotency-Key`. Avoid nesting deeper than one level; use `GET /items/{id}` directly if the id is globally unique.'),
        level: 'junior',
        kind: 'system-design',
        code: { lang: 'http', code: `POST /api/v1/orders HTTP/1.1
Content-Type: application/json
Idempotency-Key: 8f1c2e9a-5b7d-4f0e-a1c3-9d2b6e4f7a10

{ "items": [{ "productId": "p_42", "quantity": 2 }] }

HTTP/1.1 201 Created
Location: /api/v1/orders/ord_9x81
Content-Type: application/json

{ "id": "ord_9x81", "status": "pending", "total": { "amount": 2400, "currency": "EGP" } }` },
        followUps: [
          t('ليه الفلوس `amount` integer بالقروش مش float؟', 'Why is money an integer `amount` in minor units, not a float?'),
          t('إمتى تستخدم `/orders/{id}/cancel` كـ action endpoint وتقبل إنه مش REST نقي؟', 'When would you accept a `/orders/{id}/cancel` action endpoint even though it is not pure REST?'),
        ],
        mistakes: [
          t('أفعال في الـ URL: `/getOrders` و `/createOrder`', 'Verbs in URLs: `/getOrders` and `/createOrder`'),
          t('إرجاع 200 لكل حاجة وحط `success: false` في الـ body', 'Returning 200 for everything with `success: false` in the body'),
        ],
      },
      {
        q: t('إيه الفرق بين PUT و PATCH و POST؟ وإيه يعني safe و idempotent؟', 'What is the difference between PUT, PATCH and POST? What do safe and idempotent mean?'),
        a: t('**Safe** = مابيغيرش state على السيرفر (`GET`, `HEAD`, `OPTIONS`). **Idempotent** = تنفيذه مرة أو عشر مرات بيسيب السيرفر في **نفس الحالة** (`GET`, `PUT`, `DELETE`). `PUT` بيستبدل الـ resource **كلها** بالـ representation اللي بعتها — لو نسيت حقل بيتمسح؛ وعشان كده idempotent. `PATCH` تعديل جزئي؛ مش idempotent بالضرورة (`{"op":"increment"}` مثلًا)، بس JSON Merge Patch على حقول ثابتة عمليًا idempotent. `POST` مش idempotent: كل call ممكن ينشئ resource جديدة. خلي بالك: الـ idempotency عن الـ state مش الـ response — `DELETE` تاني ممكن يرجع 404 وده عادي.', '**Safe** = does not change server state (`GET`, `HEAD`, `OPTIONS`). **Idempotent** = executing it once or ten times leaves the server in **the same state** (`GET`, `PUT`, `DELETE`). `PUT` replaces the **entire** resource with the representation you send — omit a field and it is cleared; that is why it is idempotent. `PATCH` is a partial update; not necessarily idempotent (e.g. `{"op":"increment"}`), though JSON Merge Patch on fixed fields is effectively idempotent. `POST` is not idempotent: every call may create a new resource. Note: idempotency is about state, not the response — a second `DELETE` may return 404 and that is fine.'),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('ليه الـ idempotency مهمة للـ retries في الـ proxies والـ clients؟', 'Why does idempotency matter for retries in proxies and clients?')],
        mistakes: [t('استخدام PUT لتعديل حقل واحد وبعت باقي الحقول ناقصة فتتمسح', 'Using PUT to change one field while omitting others, which get wiped')],
      },
      {
        q: t('الـ client بعت `POST /payments` والـ connection اتقطع قبل الـ response. عمل retry. إزاي تضمن إن العميل مايتخصمش مرتين؟', 'The client sent `POST /payments` and the connection dropped before the response. It retries. How do you ensure the customer is not charged twice?'),
        a: t('**Idempotency keys** (زي Stripe): الـ client بيولّد UUID لكل عملية منطقية ويبعته في `Idempotency-Key` ويعيد نفس الـ key في الـ retry. السيرفر: 1) يحاول يعمل insert للـ key في جدول بـ unique constraint مع hash للـ request body وحالة `processing`. 2) لو الـ insert نجح ينفذ العملية ويخزن الـ status والـ response مع الـ key. 3) لو الـ key موجود وخلص: يرجع الـ response المتخزن زي ما هو. لو لسه `processing`: يرجع 409 (أو ينتظر). لو نفس الـ key بـ body مختلف: 422. الـ unique constraint هو اللي بيحل الـ race بين two concurrent retries، مش `SELECT` ثم `INSERT`. الـ keys ليها TTL (مثلا 24 ساعة). ولو بتنادي payment provider خارجي ابعتله نفس الـ key كمان.', '**Idempotency keys** (as Stripe does): the client generates a UUID per logical operation, sends it in `Idempotency-Key`, and reuses it on retry. Server: 1) Try to insert the key into a table with a unique constraint, plus a hash of the request body and a `processing` state. 2) If the insert succeeds, perform the operation and store the status and response with the key. 3) If the key exists and is complete, return the stored response verbatim. If still `processing`, return 409 (or wait). Same key with a different body: 422. The unique constraint is what resolves the race between two concurrent retries — not `SELECT` then `INSERT`. Keys have a TTL (e.g. 24 hours). If you call an external payment provider, pass the key through too.'),
        level: 'mid',
        kind: 'scenario',
        code: { lang: 'sql', code: `CREATE TABLE idempotency_keys (
  key          text PRIMARY KEY,
  user_id      bigint NOT NULL,
  request_hash text NOT NULL,
  status       text NOT NULL DEFAULT 'processing',  -- processing | done
  response     jsonb,
  http_status  int,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- Atomic claim: only one concurrent request wins
INSERT INTO idempotency_keys (key, user_id, request_hash)
VALUES ($1, $2, $3)
ON CONFLICT (key) DO NOTHING
RETURNING key;   -- no row returned => someone already owns this key` },
        followUps: [
          t('لو السيرفر وقع بعد ما خصم من الـ provider وقبل ما يخزن الـ response؟', 'What if the server crashes after charging the provider but before storing the response?'),
          t('ليه الـ key لازم يكون scoped للـ user؟', 'Why must the key be scoped to the user?'),
        ],
        mistakes: [
          t('الـ check بـ `SELECT` قبل الـ `INSERT` من غير lock أو unique constraint — race condition', 'Checking with `SELECT` before `INSERT` without a lock or unique constraint — a race condition'),
          t('السيرفر هو اللي يولّد الـ key — كده الـ retry هيجيب key جديد', 'Having the server generate the key — then the retry gets a new key'),
        ],
      },
      {
        q: t('offset pagination vs cursor pagination — إمتى تستخدم كل واحدة؟', 'Offset pagination vs cursor pagination — when do you use each?'),
        a: t('**Offset** (`?page=3&limit=20` → `LIMIT 20 OFFSET 40`): بسيطة وبتسمح بالقفز لصفحة معينة. مشاكلها: الـ DB لازم تعدّي على كل الصفوف اللي قبل الـ offset فبتبطأ مع الصفحات البعيدة، ولو حد ضاف/مسح صف أثناء التصفح هتشوف تكرار أو تفوت عناصر. **Cursor/keyset** (`?after=<opaque>`): بتفتكر آخر قيمة في الـ sort key وتعمل `WHERE (created_at, id) < ($1, $2)` مع index، فالأداء ثابت ومفيش تكرار. عيوبها: مفيش "روح لصفحة 50" والـ sort لازم يكون على أعمدة unique مجتمعة (عشان كده بنضيف `id` كـ tie-breaker). الـ cursor نفسه opaque (base64) عشان تقدر تغير الـ implementation. الـ feeds والـ infinite scroll والـ APIs العامة: cursor. الـ admin tables الصغيرة: offset كويس.', '**Offset** (`?page=3&limit=20` → `LIMIT 20 OFFSET 40`): simple and allows jumping to a page. Problems: the DB must walk all rows before the offset, so deep pages slow down; and inserts/deletes during browsing cause duplicates or skipped items. **Cursor/keyset** (`?after=<opaque>`): remembers the last sort-key value and queries `WHERE (created_at, id) < ($1, $2)` with an index, giving constant performance and no duplicates. Downsides: no "jump to page 50", and the sort must be on a unique combination (hence `id` as a tie-breaker). The cursor is opaque (base64) so you can change the implementation. Feeds, infinite scroll and public APIs: cursor. Small admin tables: offset is fine.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'sql', code: `-- Index: CREATE INDEX ON posts (created_at DESC, id DESC);
SELECT id, title, created_at
FROM posts
WHERE (created_at, id) < ($1, $2)      -- values decoded from the cursor
ORDER BY created_at DESC, id DESC
LIMIT 21;                               -- fetch limit + 1 to know if hasNextPage` },
        followUps: [t('إزاي ترجع `total` count من غير ما تقتل الـ DB في جدول فيه 100 مليون صف؟', 'How do you return a `total` count without killing the DB on a 100M-row table?')],
        mistakes: [t('cursor على `created_at` لوحده — صفين بنفس الـ timestamp هيضيع واحد منهم', 'A cursor on `created_at` alone — two rows with the same timestamp means one gets skipped')],
      },
      {
        q: t('إزاي تعمل versioning للـ API؟ وإيه اللي يعتبر breaking change؟', 'How do you version an API, and what counts as a breaking change?'),
        a: t('**Breaking**: حذف أو إعادة تسمية حقل أو endpoint، تغيير type حقل، حقل optional بقى required في الـ request، تغيير معنى قيمة، تغيير الـ status codes أو شكل الـ errors، تشديد الـ validation. **Non-breaking**: إضافة حقل optional في الـ request، إضافة حقل في الـ response، endpoint جديد — بشرط إن الـ clients تتجاهل الحقول اللي ماتعرفهاش (tolerant reader). **الطرق**: URL (`/v1/`) — الأوضح والأسهل في الـ caching والـ routing والأكتر انتشارًا؛ header (`Accept: application/vnd.app.v2+json` أو `API-Version`) — URL أنضف بس أصعب في الـ debugging؛ date-based زي Stripe (كل account مثبت على version). الأهم من الطريقة: حاول **ماتعملش** breaking changes أصلا (expand/contract: ضيف الجديد، هاجر الـ clients، بعدين اشيل القديم)، واعلن الـ deprecation بـ `Deprecation` و `Sunset` headers ومدة واضحة.', '**Breaking**: removing or renaming a field or endpoint, changing a field type, making an optional request field required, changing a value\'s meaning, changing status codes or the error shape, tightening validation. **Non-breaking**: adding an optional request field, adding a response field, a new endpoint — provided clients ignore unknown fields (tolerant reader). **Approaches**: URL (`/v1/`) — clearest, easiest for caching and routing, most common; header (`Accept: application/vnd.app.v2+json` or `API-Version`) — cleaner URLs but harder to debug; date-based like Stripe (each account pinned to a version). More important than the mechanism: avoid breaking changes in the first place (expand/contract: add the new, migrate clients, then remove the old), and announce deprecation with `Deprecation` and `Sunset` headers and a clear timeline.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تعرف مين من الـ clients لسه بيستخدم الـ v1 قبل ما تقفله؟', 'How do you find which clients still use v1 before shutting it down?')],
        mistakes: [t('version جديد لكل تغيير صغير — بتنتهي بصيانة 5 versions', 'A new version for every small change — you end up maintaining 5 versions')],
      },
      {
        q: t('صمم شكل الـ error response. وإيه الفرق بين 400 و 401 و 403 و 404 و 409 و 422 و 429؟', 'Design the error response shape. What is the difference between 400, 401, 403, 404, 409, 422 and 429?'),
        a: t('شكل **ثابت** لكل الـ errors، ويفضل RFC 9457 (Problem Details، `application/problem+json`): `type`، `title`، `status`، `detail`، `instance`، مع extensions زي `code` ثابت machine-readable (الـ client يعمل switch عليه مش على الرسالة) و `errors` للحقول و `traceId` للـ support. **400**: request مش مفهوم (JSON بايظ، type غلط). **401**: مش authenticated (مفيش token أو منتهي) — الاسم مضلل. **403**: authenticated بس مش مسموحله. **404**: مش موجود — أو مش عايز تكشف إنه موجود لمستخدم مالوش صلاحية. **409**: conflict مع الـ state الحالية (email متسجل، optimistic lock version قديمة). **422**: الـ syntax سليم بس الـ semantics غلط (validation). **429**: rate limited مع `Retry-After`. الـ 5xx: غلطتنا، ماتسربش stack trace.', 'A **consistent** shape for all errors, preferably RFC 9457 (Problem Details, `application/problem+json`): `type`, `title`, `status`, `detail`, `instance`, plus extensions like a stable machine-readable `code` (clients switch on it, not on the message), `errors` for fields, and a `traceId` for support. **400**: malformed request (broken JSON, wrong type). **401**: not authenticated (missing or expired token) — the name is misleading. **403**: authenticated but not permitted. **404**: not found — or you do not want to reveal existence to an unauthorized user. **409**: conflict with current state (email taken, stale optimistic-lock version). **422**: syntactically valid but semantically wrong (validation). **429**: rate limited, with `Retry-After`. 5xx: our fault; never leak stack traces.'),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'json', code: `{
  "type": "https://api.example.com/problems/validation",
  "title": "Validation failed",
  "status": 422,
  "code": "VALIDATION_FAILED",
  "detail": "2 fields are invalid",
  "errors": [
    { "field": "email", "code": "INVALID_FORMAT", "message": "Must be a valid email" },
    { "field": "quantity", "code": "MIN", "message": "Must be at least 1" }
  ],
  "traceId": "4bf92f3577b34da6"
}` },
        mistakes: [t('رسايل errors مختلفة الشكل من كل endpoint', 'Differently shaped error messages from each endpoint')],
      },
      {
        q: t('إزاي تعمل rate limiting لـ API عام؟ وإيه الـ algorithms المتاحة؟', 'How do you rate-limit a public API, and which algorithms are available?'),
        a: t('**Fixed window**: counter لكل دقيقة — بسيط بس بيسمح بـ burst ضعف الحد عند حدود الـ window. **Sliding window log/counter**: أدق؛ الـ counter بيوزن الـ window اللي فاتت. **Token bucket**: bucket بيتملى بمعدل ثابت والـ request بياخد token — بيسمح بـ bursts محكومة، وده الأشهر (AWS، Stripe). **Leaky bucket**: بيطلع الـ requests بمعدل ثابت (smoothing). في الـ distributed setup الـ state في Redis مع عملية atomic (Lua script أو `INCR` + `EXPIRE`). الـ key: API key أو user id، و IP للـ anonymous. الرد: 429 مع `Retry-After` و headers زي `RateLimit-Limit`/`RateLimit-Remaining`. ممكن tiers مختلفة لكل plan وحدود أشد للـ endpoints الحساسة (login).', '**Fixed window**: a counter per minute — simple but allows a burst of double the limit at window boundaries. **Sliding window log/counter**: more accurate; the counter weights the previous window. **Token bucket**: a bucket refills at a fixed rate and each request takes a token — allows controlled bursts; the most common (AWS, Stripe). **Leaky bucket**: drains requests at a constant rate (smoothing). In a distributed setup the state lives in Redis with an atomic operation (Lua script or `INCR` + `EXPIRE`). The key: API key or user id, IP for anonymous users. Response: 429 with `Retry-After` and headers like `RateLimit-Limit`/`RateLimit-Remaining`. Use per-plan tiers and stricter limits on sensitive endpoints (login).'),
        level: 'mid',
        kind: 'system-design',
        code: { lang: 'javascript', code: `// Fixed-window limiter in Redis (atomic via MULTI)
async function allow(redis, key, limit, windowSec) {
  const bucket = \`rl:\${key}:\${Math.floor(Date.now() / 1000 / windowSec)}\`;
  const [[, count]] = await redis.multi().incr(bucket).expire(bucket, windowSec).exec();
  return { allowed: count <= limit, remaining: Math.max(0, limit - count) };
}` },
        followUps: [t('الـ rate limiter نفسه بقى bottleneck أو Redis وقع — fail open ولا fail closed؟', 'The limiter itself becomes a bottleneck or Redis goes down — fail open or fail closed?')],
      },
      {
        q: t('REST vs GraphQL vs gRPC — إمتى تختار إيه؟', 'REST vs GraphQL vs gRPC — when do you choose each?'),
        a: t('**REST**: resource-oriented فوق HTTP، بيستفيد من الـ HTTP caching والـ status codes، سهل لأي client، الأنسب للـ public APIs. عيبه: over/under-fetching و round trips كتير للشاشات المعقدة. **GraphQL**: endpoint واحد والـ client بيحدد الحقول بالظبط؛ ممتاز لـ frontends كتير بأشكال داتا مختلفة (web + mobile) وللـ aggregation من services متعددة. التحديات: الـ HTTP caching أصعب (POST)، N+1 في الـ resolvers (حلها DataLoader)، query cost/depth limiting عشان الـ DoS، والـ authorization على مستوى الحقل. **gRPC**: Protobuf binary فوق HTTP/2، contract صارم بـ code generation، streaming في الاتجاهين، latency قليلة — ممتاز للـ service-to-service الداخلي. عيبه: مش مدعوم مباشرة في المتصفح (محتاج gRPC-Web) وصعب تقراه بالعين.', '**REST**: resource-oriented over HTTP, leverages HTTP caching and status codes, easy for any client, best for public APIs. Downside: over/under-fetching and many round trips for complex screens. **GraphQL**: a single endpoint where clients specify exactly the fields; great for many frontends with different data shapes (web + mobile) and for aggregating multiple services. Challenges: HTTP caching is harder (POST), N+1 in resolvers (solved by DataLoader), query cost/depth limiting against DoS, and field-level authorization. **gRPC**: binary Protobuf over HTTP/2, a strict contract with code generation, bidirectional streaming, low latency — great for internal service-to-service calls. Downside: not directly supported in browsers (needs gRPC-Web) and not human-readable.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('اشرح مشكلة N+1 في GraphQL وإزاي DataLoader بيحلها.', 'Explain the N+1 problem in GraphQL and how DataLoader solves it.')],
        mistakes: [t('اختيار GraphQL لـ CRUD API بسيط ليه client واحد — تعقيد مالوش لازمة', 'Choosing GraphQL for a simple CRUD API with one client — needless complexity')],
      },
      {
        q: t('Authentication للـ API: sessions vs JWT vs API keys vs OAuth 2.0 — اشرح الفروق.', 'API authentication: sessions vs JWT vs API keys vs OAuth 2.0 — explain the differences.'),
        a: t('**Sessions**: السيرفر بيخزن الـ state (Redis) والـ client معاه cookie فيها session id — سهل تعمل revoke، ومناسب للـ web apps على نفس الـ domain (مع `HttpOnly`/`Secure`/`SameSite` و CSRF protection). **JWT**: token موقّع self-contained — السيرفر يتحقق من غير DB lookup فيتوسع بسهولة؛ بس الـ revocation صعب، فالـ access token قصير (دقايق) ومعاه refresh token بيتعمله rotation. **API keys**: للـ server-to-server والـ developers؛ تتخزن hashed، ليها scopes، وتتعمل rotation. **OAuth 2.0**: مش authentication — ده **delegated authorization**: تطبيق تالت ياخد access محدود (scopes) لـ resources المستخدم من غير ما ياخد الباسورد. للـ SPAs والموبايل: Authorization Code + PKCE. الـ authentication فوقه هي **OpenID Connect** (الـ ID token).', '**Sessions**: the server stores state (Redis) and the client holds a cookie with a session id — easy to revoke, suited to same-domain web apps (with `HttpOnly`/`Secure`/`SameSite` and CSRF protection). **JWT**: a signed self-contained token — the server verifies it without a DB lookup, so it scales easily; but revocation is hard, so access tokens are short-lived (minutes) with a rotated refresh token. **API keys**: for server-to-server and developers; stored hashed, scoped, rotated. **OAuth 2.0**: not authentication — it is **delegated authorization**: a third-party app gets limited access (scopes) to a user\'s resources without their password. For SPAs and mobile: Authorization Code + PKCE. Authentication on top of it is **OpenID Connect** (the ID token).'),
        level: 'mid',
        kind: 'concept',
        followUps: [
          t('تخزن الـ JWT في `localStorage` ولا في cookie؟ ليه؟', 'Do you store the JWT in `localStorage` or a cookie? Why?'),
          t('إزاي تعمل logout فوري مع JWT؟', 'How do you implement instant logout with JWTs?'),
        ],
        mistakes: [t('حط بيانات حساسة في الـ JWT payload — هو encoded مش encrypted', 'Putting sensitive data in the JWT payload — it is encoded, not encrypted')],
      },
      {
        q: t('endpoint بيعمل عملية طويلة (export أو video processing بياخد دقايق). تصممه إزاي؟', 'An endpoint performs a long operation (an export or video processing taking minutes). How do you design it?'),
        a: t('ماتمسكش الـ HTTP connection دقايق (timeouts في الـ load balancer والـ clients). استخدم **async request-reply**: `POST /exports` يحط job في queue ويرجع فورًا **202 Accepted** مع `Location: /exports/{id}`. الـ client يعمل polling على `GET /exports/{id}` اللي بيرجع `status: pending | running | done | failed` و progress، و `Retry-After` لاقتراح معدل الـ polling. لما يخلص: رابط تحميل (signed URL من object storage). بدائل للـ polling: **webhook** callback للـ server clients، أو SSE/WebSocket للـ UI. خلي الـ job idempotent عشان الـ retries، واعمل TTL للنتائج.', 'Do not hold the HTTP connection for minutes (load balancer and client timeouts). Use **async request-reply**: `POST /exports` enqueues a job and immediately returns **202 Accepted** with `Location: /exports/{id}`. The client polls `GET /exports/{id}`, which returns `status: pending | running | done | failed` and progress, plus `Retry-After` to suggest a polling rate. When done: a download link (a signed URL from object storage). Alternatives to polling: a **webhook** callback for server clients, or SSE/WebSocket for UIs. Make the job idempotent for retries, and give results a TTL.'),
        level: 'mid',
        kind: 'system-design',
        code: { lang: 'http', code: `POST /api/v1/exports           -> 202 Accepted
Location: /api/v1/exports/exp_77

GET /api/v1/exports/exp_77     -> 200 { "status": "running", "progress": 0.4 }
Retry-After: 5

GET /api/v1/exports/exp_77     -> 200 { "status": "done", "downloadUrl": "https://files.../exp_77.csv?sig=..." }` },
        followUps: [t('إزاي تأمن الـ webhooks اللي بتبعتها (الـ receiver يتأكد إنها منك)؟', 'How do you secure outgoing webhooks so the receiver knows they came from you?')],
      },
      {
        q: t('ليه الـ IDs المتسلسلة (`/users/1`, `/users/2`) ممكن تبقى مشكلة في API عام؟', 'Why can sequential IDs (`/users/1`, `/users/2`) be a problem in a public API?'),
        a: t('1) **Enumeration**: أي حد يقدر يلف على كل الـ IDs، ولو فيه ثغرة **IDOR** (Insecure Direct Object Reference — مفيش ownership check) يقرا داتا غيره. 2) بتكشف business info (عدد الطلبات في اليوم). 3) صعبة في الـ distributed systems والـ merges. الحل: IDs غير قابلة للتخمين للـ public (UUIDv7 أو ULID — مرتبين زمنيًا فمش بيبوظوا الـ B-tree index زي UUIDv4، أو prefixed IDs زي `ord_9x81`). بس افتكر: الـ IDs العشوائية **مش** بديل عن الـ authorization — لازم دايمًا `WHERE id = $1 AND owner_id = $2`.', '1) **Enumeration**: anyone can iterate all IDs, and with an **IDOR** bug (Insecure Direct Object Reference — no ownership check) read other users\' data. 2) They leak business info (orders per day). 3) They are awkward in distributed systems and merges. The fix: unguessable public IDs (UUIDv7 or ULID — time-ordered so they do not fragment the B-tree index like UUIDv4, or prefixed IDs like `ord_9x81`). But remember: random IDs are **not** a substitute for authorization — always `WHERE id = $1 AND owner_id = $2`.'),
        level: 'junior',
        kind: 'scenario',
        mistakes: [t('الاعتماد على صعوبة تخمين الـ UUID كـ security', 'Relying on UUID unguessability as security')],
      },
    ],
    related: ['api-design', 'http', 'security', 'interview-prep-web-fundamentals', 'interview-prep-express', 'interview-prep-backend-architecture'],
    realWorld: [
      t('أغلب الـ incidents في الـ APIs العامة: double charges من retries من غير idempotency، IDOR من غير ownership check، و breaking changes مكسرة mobile apps قديمة مش بتتحدث.', 'Most public API incidents: double charges from retries without idempotency, IDOR from missing ownership checks, and breaking changes that crash old mobile app versions that never update.'),
      t('Stripe و GitHub هما المرجع العملي: idempotency keys، cursor pagination، date-based versioning، و errors بـ codes ثابتة.', 'Stripe and GitHub are the practical references: idempotency keys, cursor pagination, date-based versioning, and errors with stable codes.'),
    ],
  },
];
export default lessons;
