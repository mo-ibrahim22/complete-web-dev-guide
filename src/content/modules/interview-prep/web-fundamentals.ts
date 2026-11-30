import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-web-fundamentals',
    title: t('أسئلة إنترفيو: أساسيات الويب', 'Interview Questions: Web Fundamentals'),
    summary: t(
      'بنك أسئلة عن الـ DNS، HTTP، الـ cookies، الـ CORS، الـ caching، والـ browser rendering — من الـ junior للـ advanced.',
      'A question bank on DNS, HTTP, cookies, CORS, caching and browser rendering — from junior to advanced.',
    ),
    difficulty: 'intermediate',
    minutes: 25,
    group: t('الفرونت إند', 'Frontend'),
    prerequisites: ['web', 'http'],
    objectives: [
      t('تشرح رحلة الـ request من الـ URL للـ pixels بثقة', 'Confidently explain the journey from URL to pixels'),
      t('تفرق بين أنواع الـ caching والـ cookies والـ CORS في سيناريوهات حقيقية', 'Distinguish caching, cookies and CORS in real scenarios'),
      t('تعمل debugging لمشاكل الشبكة الشائعة', 'Debug common networking problems'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'أسئلة أساسيات الويب بتظهر في كل إنترفيو تقريبًا، فرونت أو باك. السؤال الكلاسيكي "إيه اللي بيحصل لما تكتب URL؟" بيتستخدم كـ مقياس: كل ما تدخل في طبقات أعمق (DNS، TCP، TLS، HTTP، rendering) بيعرفوا مستواك. راجع [[web]] و [[http]] قبل ما تبدأ.',
          'Web fundamentals show up in almost every interview, frontend or backend. The classic "what happens when you type a URL?" works as a gauge: the deeper the layers you cover (DNS, TCP, TLS, HTTP, rendering), the more seniority you show. Review [[web]] and [[http]] first.',
        ),
        table(
          [t('الموضوع', 'Topic'), t('المستوى', 'Level'), t('الكلمات المفتاحية', 'Keywords')],
          ['DNS / TCP / TLS', 'junior → mid', 'resolver, TTL, handshake, SNI, certificates'],
          ['HTTP', 'junior → mid', 'methods, status codes, idempotency, HTTP/2, HTTP/3'],
          [t('الـ Cookies والـ Storage', 'Cookies & storage'), 'junior → mid', 'HttpOnly, Secure, SameSite, localStorage'],
          ['CORS', 'mid', 'preflight, Origin, credentials'],
          ['Caching', 'mid → advanced', 'Cache-Control, ETag, CDN, stale-while-revalidate'],
          ['Rendering', 'mid → advanced', 'critical rendering path, reflow, repaint, compositing'],
        ),
        tip(
          'جاوب بطبقات وسيب الـ interviewer يوجهك: "عايزني أدخل في الـ TLS handshake ولا أكمل للـ rendering؟"',
          'Answer in layers and let the interviewer steer: "Shall I go deeper into the TLS handshake or continue to rendering?"',
        ),
      ]),
    ],
    interview: [
      {
        q: t('إيه الفرق بين الـ Internet والـ World Wide Web؟', 'What is the difference between the Internet and the World Wide Web?'),
        a: t('الـ Internet هو الشبكة الفيزيائية والبروتوكولات (IP، TCP، UDP) اللي بتوصل الأجهزة ببعض. الـ Web خدمة واحدة فوقها: documents وresources مربوطة بـ URLs وبتتنقل بـ HTTP. الإيميل (SMTP) والـ SSH بيستخدموا الـ Internet من غير الـ Web.', 'The Internet is the physical network plus protocols (IP, TCP, UDP) connecting devices. The Web is one service on top of it: documents and resources linked by URLs and transferred over HTTP. Email (SMTP) and SSH use the Internet without the Web.'),
        level: 'beginner',
        kind: 'concept',
        mistakes: [t('استخدامهم كمترادفين', 'Using them as synonyms')],
      },
      {
        q: t('إيه اللي بيحصل من ساعة ما تكتب `https://shop.com` في المتصفح لحد ما الصفحة تظهر؟', 'What happens from typing `https://shop.com` into the browser until the page appears?'),
        a: t('1) الـ browser يعمل parse للـ URL ويشيك الـ HSTS والـ cache. 2) DNS: browser cache ← OS ← resolver ← root ← TLD ← authoritative، يرجع IP. 3) TCP handshake (SYN, SYN-ACK, ACK) — أو QUIC لو HTTP/3. 4) TLS handshake: تبادل keys، التحقق من الـ certificate، SNI. 5) يبعت `GET /` بالـ headers والـ cookies. 6) السيرفر (غالبًا وراه CDN/load balancer) يرد بـ HTML. 7) الـ browser يبني DOM و CSSOM، يحمّل الـ CSS/JS (blocking أو `defer`)، يعمل render tree ← layout ← paint ← composite. 8) الـ JS يشتغل ويعمل fetch لباقي الداتا.', 'Browser parses the URL and checks HSTS and caches. DNS: browser cache → OS → resolver → root → TLD → authoritative, returning an IP. TCP handshake (SYN, SYN-ACK, ACK) — or QUIC for HTTP/3. TLS handshake: key exchange, certificate validation, SNI. It sends `GET /` with headers and cookies. The server (often behind a CDN/load balancer) returns HTML. The browser builds the DOM and CSSOM, loads CSS/JS (blocking or `defer`), builds the render tree → layout → paint → composite. JavaScript runs and fetches remaining data.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه اللي بيتغير مع HTTP/3؟', 'What changes with HTTP/3?'), t('إزاي تسرّع الخطوات دي؟ (preconnect، CDN، caching)', 'How would you speed these steps up? (preconnect, CDN, caching)')],
        mistakes: [t('نسيان الـ TLS أو الـ DNS caching', 'Forgetting TLS or DNS caching'), t('القفز للـ rendering من غير ذكر الشبكة', 'Jumping to rendering without the network part')],
      },
      {
        q: t('إمتى تستخدم PUT وإمتى PATCH؟ وإيه معنى idempotent؟', 'When do you use PUT vs PATCH? What does idempotent mean?'),
        a: t('الـ idempotent يعني تكرار نفس الـ request مرة أو عشرة يسيب السيرفر في نفس الحالة. GET و PUT و DELETE idempotent؛ POST لأ. PUT بيستبدل الـ resource كله بالـ body، فتكراره آمن. PATCH بيعمل تعديل جزئي؛ ممكن يكون idempotent (`{"name":"Ali"}`) أو لأ (`{"op":"increment"}`). ده مهم للـ retries: الـ client يقدر يعيد الـ idempotent بأمان.', 'Idempotent means repeating the same request once or ten times leaves the server in the same state. GET, PUT and DELETE are idempotent; POST is not. PUT replaces the whole resource with the body, so repeating it is safe. PATCH applies a partial change; it may be idempotent (`{"name":"Ali"}`) or not (`{"op":"increment"}`). This matters for retries: clients can safely retry idempotent requests.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تخلي POST آمن للـ retry؟ (Idempotency-Key)', 'How do you make POST safe to retry? (Idempotency-Key)')],
        mistakes: [t('الخلط بين idempotent و safe — DELETE idempotent بس مش safe', 'Confusing idempotent with safe — DELETE is idempotent but not safe')],
      },
      {
        q: t('اشرح 401 مقابل 403، و 400 مقابل 422، و 502 مقابل 504.', 'Explain 401 vs 403, 400 vs 422, and 502 vs 504.'),
        a: t('401 Unauthorized: مش عارفين انت مين (مفيش token أو منتهي). 403 Forbidden: عارفينك بس مش مسموحلك. 400: الـ request نفسه بايظ (JSON غلط). 422: الـ syntax سليم بس الداتا مش valid (إيميل غلط) — Laravel بيستخدمها للـ validation. 502 Bad Gateway: الـ proxy وصل للـ upstream ورجعله رد بايظ أو الاتصال اتقفل. 504 Gateway Timeout: الـ upstream مردش في الوقت.', '401 Unauthorized: we do not know who you are (no or expired token). 403 Forbidden: we know you but you are not allowed. 400: the request itself is malformed (bad JSON). 422: syntax is fine but data is invalid (bad email) — Laravel uses it for validation. 502 Bad Gateway: the proxy reached the upstream but got an invalid response or the connection dropped. 504 Gateway Timeout: the upstream did not answer in time.'),
        level: 'junior',
        kind: 'concept',
        mistakes: [t('رجوع 200 مع `{ error: ... }` في الـ body', 'Returning 200 with `{ error: ... }` in the body')],
      },
      {
        q: t('إيه الـ attributes المهمة في الـ cookie للأمان؟', 'Which cookie attributes matter for security?'),
        a: t('`HttpOnly`: الـ JS مايقدرش يقراها، فبتحمي من سرقة الـ session بـ XSS. `Secure`: تتبعت على HTTPS بس. `SameSite=Lax/Strict`: متتبعتش مع requests جاية من sites تانية، فبتقلل الـ CSRF (`None` لازم معاها `Secure`). `Domain`/`Path` بيحددوا النطاق، و `Max-Age`/`Expires` المدة. للـ session cookie: `HttpOnly; Secure; SameSite=Lax` كبداية.', '`HttpOnly`: JavaScript cannot read it, protecting the session from XSS theft. `Secure`: sent only over HTTPS. `SameSite=Lax/Strict`: not sent on cross-site requests, reducing CSRF (`None` requires `Secure`). `Domain`/`Path` scope it, `Max-Age`/`Expires` set lifetime. For session cookies start with `HttpOnly; Secure; SameSite=Lax`.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'http', code: 'Set-Cookie: sid=abc123; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600' },
        followUps: [t('تخزن الـ JWT في localStorage ولا cookie؟ ليه؟', 'Store a JWT in localStorage or a cookie? Why?')],
        mistakes: [t('الاعتقاد إن HttpOnly بيمنع الـ CSRF', 'Believing HttpOnly prevents CSRF')],
      },
      {
        q: t('الـ frontend على `app.com` بيعمل fetch لـ `api.com` وبيطلع CORS error في الـ console، بس الـ request بيظهر في logs السيرفر. فسّر ده وصلّحه.', 'The frontend on `app.com` fetches `api.com` and gets a CORS error in the console, yet the request appears in the server logs. Explain and fix.'),
        a: t('الـ CORS حماية في الـ browser مش في السيرفر. السيرفر استقبل الـ request ورد، بس الرد مفيهوش `Access-Control-Allow-Origin: https://app.com`، فالـ browser منع الـ JS يقرا الرد. لو الـ request فيه `Content-Type: application/json` أو header custom، الـ browser بيبعت preflight `OPTIONS` الأول، ولازم السيرفر يرد عليه بـ `Allow-Methods` و `Allow-Headers`. لو بتبعت cookies: `credentials: "include"` في الـ client و `Allow-Credentials: true` في السيرفر ومينفعش `*` في الـ origin. الحل في السيرفر (أو proxy على نفس الـ origin)، مش في الـ frontend.', 'CORS is enforced by the browser, not the server. The server received and answered, but the response lacked `Access-Control-Allow-Origin: https://app.com`, so the browser blocked JavaScript from reading it. With `Content-Type: application/json` or custom headers, the browser first sends a preflight `OPTIONS`, which must return `Allow-Methods` and `Allow-Headers`. With cookies: `credentials: "include"` on the client, `Allow-Credentials: true` on the server, and the origin cannot be `*`. The fix belongs on the server (or a same-origin proxy), not the frontend.'),
        level: 'mid',
        kind: 'debugging',
        code: { lang: 'http', code: `OPTIONS /orders HTTP/1.1
Origin: https://app.com
Access-Control-Request-Method: POST
Access-Control-Request-Headers: content-type, authorization

HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://app.com
Access-Control-Allow-Methods: GET, POST
Access-Control-Allow-Headers: content-type, authorization
Access-Control-Max-Age: 600` },
        followUps: [t('ليه Postman مابيطلعش CORS error؟', 'Why does Postman never show a CORS error?')],
        mistakes: [t('`mode: "no-cors"` — ده بيرجع opaque response مش بيحل حاجة', '`mode: "no-cors"` — it returns an opaque response and fixes nothing')],
      },
      {
        q: t('اشرح `Cache-Control: no-cache` مقابل `no-store`، وإزاي الـ ETag بيشتغل.', 'Explain `Cache-Control: no-cache` vs `no-store`, and how ETag works.'),
        a: t('`no-store`: ممنوع تتخزن خالص (للداتا الحساسة). `no-cache`: مسموح تتخزن بس لازم revalidation قبل كل استخدام. الـ ETag: السيرفر بيرجع hash للـ resource؛ المرة الجاية الـ browser يبعت `If-None-Match: "hash"`، لو متغيرش السيرفر يرد `304 Not Modified` من غير body، فبنوفر bandwidth. للـ static assets اللي اسمها فيه hash: `public, max-age=31536000, immutable`. للـ HTML: `no-cache` عشان دايمًا يجيب أحدث نسخة.', '`no-store`: never store (sensitive data). `no-cache`: may store but must revalidate before each use. ETag: the server returns a resource hash; next time the browser sends `If-None-Match: "hash"`; if unchanged the server replies `304 Not Modified` with no body, saving bandwidth. For hashed static assets use `public, max-age=31536000, immutable`. For HTML use `no-cache` so users always get the latest version.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه هو `stale-while-revalidate`؟', 'What is `stale-while-revalidate`?'), t('إزاي تعمل cache busting؟', 'How do you do cache busting?')],
        mistakes: [t('فاكر إن `no-cache` معناها متخزنش', 'Thinking `no-cache` means "do not store"')],
      },
      {
        q: t('إيه الفرق بين reflow و repaint، وإزاي تعمل animation سلس؟', 'What is the difference between reflow and repaint, and how do you animate smoothly?'),
        a: t('الـ reflow (layout) إعادة حساب الأماكن والأحجام — غالي وممكن يأثر على الشجرة كلها. الـ repaint إعادة رسم الألوان من غير تغيير الـ geometry. `transform` و `opacity` بيتعملوا في الـ compositor على الـ GPU من غير layout ولا paint، فهما الأنسب للـ animation. اتجنب الـ layout thrashing: متخلطش قراءة (`offsetHeight`) وكتابة (`style.width`) جوا loop؛ اقرا الكل الأول وبعدين اكتب، أو استخدم `requestAnimationFrame`.', 'Reflow (layout) recalculates positions and sizes — expensive and may cascade through the tree. Repaint redraws pixels without geometry changes. `transform` and `opacity` run on the compositor/GPU without layout or paint, so they suit animation best. Avoid layout thrashing: do not interleave reads (`offsetHeight`) and writes (`style.width`) in a loop; batch reads then writes, or use `requestAnimationFrame`.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'javascript', code: `// Bad: forces layout on every iteration
items.forEach(el => { el.style.width = box.offsetWidth + 'px'; });
// Good: read once, then write
const w = box.offsetWidth;
items.forEach(el => { el.style.width = w + 'px'; });` },
        mistakes: [t('عمل animation لـ `top/left` بدل `transform`', 'Animating `top/left` instead of `transform`')],
      },
      {
        q: t('`<script>` vs `async` vs `defer` — إمتى تستخدم كل واحد؟', '`<script>` vs `async` vs `defer` — when to use each?'),
        a: t('العادي بيوقف الـ HTML parsing لحد ما يتحمل ويتنفذ. `async` بيتحمل بالتوازي ويتنفذ أول ما يخلص (ترتيب مش مضمون) — مناسب للـ analytics المستقلة. `defer` بيتحمل بالتوازي ويتنفذ بالترتيب بعد ما الـ parsing يخلص وقبل `DOMContentLoaded` — مناسب لكود الأبلكيشن. الـ `type="module"` بيبقى defer تلقائيًا.', 'A plain script blocks HTML parsing until downloaded and executed. `async` downloads in parallel and runs as soon as ready (order not guaranteed) — good for independent analytics. `defer` downloads in parallel and runs in order after parsing, before `DOMContentLoaded` — good for app code. `type="module"` is deferred by default.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('المستخدمين في الخليج بيشتكوا إن الموقع بطيء بس في مصر سريع. هتحقق وتحل إزاي؟', 'Users in the Gulf say the site is slow while it is fast in Egypt. How do you investigate and fix it?'),
        a: t('أبدأ بالقياس: RUM data (Core Web Vitals حسب البلد)، و WebPageTest من location هناك. أبص على الـ TTFB مقابل وقت التحميل: لو الـ TTFB عالي المشكلة latency للسيرفر (round trips × المسافة). الحلول: CDN بـ edge قريب للـ static assets وحتى caching للـ HTML/API اللي ينفع، تقليل الـ round trips (HTTP/2 أو 3، `preconnect`، TLS 1.3)، ضغط Brotli، ولو الـ API نفسه بطيء: read replica أو region تاني. وبعدين أقيس تاني عشان أتأكد.', 'Start by measuring: RUM data (Core Web Vitals by country) and WebPageTest from a Gulf location. Compare TTFB to total load: high TTFB means server latency (round trips × distance). Fixes: a CDN with nearby edges for static assets and cacheable HTML/API, fewer round trips (HTTP/2 or 3, `preconnect`, TLS 1.3), Brotli compression, and if the API is slow: a read replica or another region. Then measure again to confirm.'),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إيه المشاكل لما تعمل cache للـ API على الـ CDN؟', 'What problems arise when caching API responses on a CDN?')],
        mistakes: [t('تبدأ تحل قبل ما تقيس', 'Fixing before measuring')],
      },
      {
        q: t('HTTP/1.1 مقابل HTTP/2 مقابل HTTP/3 — إيه المشكلة اللي كل واحد حلها؟', 'HTTP/1.1 vs HTTP/2 vs HTTP/3 — what problem did each solve?'),
        a: t('HTTP/1.1: text، request واحد في المرة على كل connection، فالـ browsers بتفتح ~6 connections (head-of-line blocking على مستوى HTTP). HTTP/2: binary framing و multiplexing على connection واحد و header compression (HPACK)، بس لسه فيه HOL blocking على مستوى TCP لو packet ضاع. HTTP/3: على QUIC فوق UDP، كل stream مستقل فضياع packet مايوقفش الباقي، والـ handshake أسرع (TLS 1.3 مدمج، 0-RTT)، و connection migration لما الموبايل يغير الشبكة.', 'HTTP/1.1: text, one request at a time per connection, so browsers open ~6 connections (HTTP-level head-of-line blocking). HTTP/2: binary framing, multiplexing over one connection, header compression (HPACK), but TCP-level HOL blocking remains on packet loss. HTTP/3: QUIC over UDP, independent streams so one lost packet does not stall others, faster handshakes (built-in TLS 1.3, 0-RTT), and connection migration when a phone changes networks.'),
        level: 'advanced',
        kind: 'concept',
        mistakes: [t('القول إن domain sharding لسه best practice مع HTTP/2', 'Claiming domain sharding is still a best practice with HTTP/2')],
      },
    ],
    related: ['web', 'http', 'interview-prep-html', 'interview-prep-api-design'],
    realWorld: [
      t('سؤال "إيه اللي بيحصل لما تكتب URL" بيتسأل في أغلب إنترفيوهات الـ junior والـ mid.', 'The "what happens when you type a URL" question appears in most junior and mid interviews.'),
    ],
  },
];
export default lessons;
