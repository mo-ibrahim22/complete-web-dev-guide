import { t, p, h, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ───────────────────────────── 7. CORS
  {
    id: 'http-cors',
    title: t('الـ CORS والـ Preflight', 'CORS and Preflight'),
    summary: t(
      'ليه الـ browser بيمنع الـ JavaScript يقرا responses من origin تاني، وإزاي الـ CORS headers والـ preflight بيفتحوا الباب بشكل متحكم فيه.',
      'Why the browser stops JavaScript from reading cross-origin responses, and how CORS headers and preflight requests open that door in a controlled way.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: t('الـ HTTP في الـ Browser', 'HTTP in the Browser'),
    prerequisites: ['http-headers-cookies'],
    objectives: [
      t('تفهم الـ Same-Origin Policy وإن الـ CORS بيرخّي فيها مش بيشددها', 'Understand the Same-Origin Policy and that CORS relaxes it rather than tightening it'),
      t('تفرق بين simple request و preflighted request', 'Distinguish simple requests from preflighted requests'),
      t('تظبط CORS صح في Express و Laravel ومع الـ credentials', 'Configure CORS correctly in Express and Laravel, including credentials'),
      t('تشخص أخطاء CORS من الـ console والـ Network tab', 'Diagnose CORS errors from the console and Network tab'),
    ],
    sections: [
      sec('sop', t('الـ Same-Origin Policy الأول', 'The Same-Origin Policy first'), [
        p(
          "تخيل إنك فاتح `bank.com` في tab، وفتحت `evil.com` في tab تاني. لو مفيش قواعد، الـ JavaScript في `evil.com` يقدر يعمل `fetch('https://bank.com/api/balance')` — والـ browser هيبعت الـ cookies بتاعتك — ويقرا الرصيد ويبعته لنفسه. الـ **Same-Origin Policy** بتمنع ده: الـ script يقدر **يبعت** requests لأي حتة، لكن **مايقدرش يقرا** الـ response من origin تاني إلا لو السيرفر ده سمح صراحةً.",
          "Imagine `bank.com` open in one tab and `evil.com` in another. Without rules, JavaScript on `evil.com` could `fetch('https://bank.com/api/balance')` — the browser would attach your cookies — read the balance and exfiltrate it. The **Same-Origin Policy** prevents this: scripts may **send** requests anywhere, but **cannot read** a response from another origin unless that server explicitly allows it.",
        ),
        p(
          "الـ **CORS** (Cross-Origin Resource Sharing) هو الطريقة اللي السيرفر بيقول بيها: \"أنا موافق إن origin معين يقرا الـ responses بتاعتي\". يعني الـ CORS **مش حماية للسيرفر** — هو استثناء متحكم فيه من حماية الـ browser للمستخدم. والأهم: الـ CORS بيتنفذ في **الـ browser بس**. curl و Postman والسيرفرات التانية مش بيهتموا بيه.",
          "**CORS** (Cross-Origin Resource Sharing) is how a server says: \"I agree to let this origin read my responses\". So CORS is **not server protection** — it is a controlled exception to a browser protection for users. And crucially, CORS is enforced **only by browsers**. curl, Postman and other servers ignore it.",
        ),
        table(
          [t('من', 'From'), t('لـ', 'To'), t('Same origin؟', 'Same origin?'), t('السبب', 'Reason')],
          ['https://shop.com', 'https://shop.com/api', '✓', t('نفس scheme و host و port', 'Same scheme, host and port')],
          ['https://shop.com', 'http://shop.com', '✗', t('scheme مختلف', 'Different scheme')],
          ['https://shop.com', 'https://api.shop.com', '✗', t('host مختلف', 'Different host')],
          ['http://localhost:5173', 'http://localhost:3000', '✗', t('port مختلف — ده سبب أشهر خطأ CORS في الـ dev', 'Different port — the most common dev CORS error')],
        ),
      ]),
      sec('simple-vs-preflight', t('Simple requests مقابل Preflight', 'Simple requests vs preflight'), [
        p(
          "الـ browser بيقسم الـ cross-origin requests لنوعين. الـ **simple request** هو اللي كان ممكن يتعمل قبل الـ CORS أصلاً بـ HTML form: method `GET` أو `HEAD` أو `POST`، و headers عادية بس، و `Content-Type` واحد من `text/plain` أو `application/x-www-form-urlencoded` أو `multipart/form-data`. ده بيتبعت على طول، والـ browser يبص على `Access-Control-Allow-Origin` في الـ response ويقرر يديه للـ JS ولا لأ.",
          "The browser splits cross-origin requests into two kinds. A **simple request** is one that HTML forms could already send before CORS existed: method `GET`, `HEAD` or `POST`, only basic headers, and a `Content-Type` of `text/plain`, `application/x-www-form-urlencoded` or `multipart/form-data`. It is sent immediately, and the browser checks `Access-Control-Allow-Origin` on the response before handing it to JS.",
        ),
        p(
          "أي حاجة تانية — `PUT`/`PATCH`/`DELETE`، أو `Content-Type: application/json`، أو header زي `Authorization` — بتحتاج **preflight**: الـ browser يبعت الأول `OPTIONS` request يسأل \"ينفع؟\"، ولو السيرفر وافق، يبعت الـ request الحقيقي. ليه؟ عشان السيرفرات القديمة اللي مكانتش متوقعة requests زي دي من browsers متتفاجئش بـ DELETE من موقع غريب.",
          "Anything else — `PUT`/`PATCH`/`DELETE`, `Content-Type: application/json`, or a header like `Authorization` — needs a **preflight**: the browser first sends an `OPTIONS` request asking \"may I?\", and only if the server agrees does it send the real request. Why? So legacy servers that never expected such requests from browsers are not surprised by a DELETE from a foreign site.",
        ),
        diagram(`
          sequenceDiagram
            participant JS as JS on app.shop.com
            participant B as Browser
            participant API as api.shop.com
            JS->>B: fetch PATCH /orders/7 with JSON + Authorization
            Note over B: Not simple: PATCH, JSON, Authorization
            B->>API: OPTIONS /orders/7 + Origin + Access-Control-Request-Method: PATCH + Access-Control-Request-Headers: authorization, content-type
            API-->>B: 204 + Access-Control-Allow-Origin: https://app.shop.com + Allow-Methods: GET, PATCH + Allow-Headers: authorization, content-type + Max-Age: 600
            Note over B: Preflight OK, cached 600s
            B->>API: PATCH /orders/7 + Origin + headers + body
            API-->>B: 200 + Access-Control-Allow-Origin: https://app.shop.com
            B-->>JS: Response is readable
        `, t('تسلسل الـ preflight لطلب PATCH بـ JSON', 'Preflight sequence for a JSON PATCH request')),
        info(
          "خلي بالك: في الـ simple request الـ request **بيوصل للسيرفر وبيتنفذ** حتى لو الـ CORS رفض — الـ browser بس بيمنع الـ JS يقرا الرد. عشان كده الـ CORS مش بديل عن حماية الـ CSRF.",
          "Note: for a simple request, the request **reaches the server and executes** even if CORS fails — the browser only hides the response from JS. That is why CORS is no substitute for CSRF protection.",
        ),
      ]),
      sec('headers', t('الـ CORS headers', 'CORS headers'), [
        table(
          ['Header', t('مين بيبعته', 'Sent by'), t('معناه', 'Meaning')],
          ['Origin', 'Browser', t('الـ origin اللي الـ request جاي منه', 'The requesting origin')],
          ['Access-Control-Request-Method', t('Browser (preflight)', 'Browser (preflight)'), t('الـ method اللي ناوي يستخدمها', 'The method it intends to use')],
          ['Access-Control-Request-Headers', t('Browser (preflight)', 'Browser (preflight)'), t('الـ headers الغير عادية اللي ناوي يبعتها', 'Non-basic headers it intends to send')],
          ['Access-Control-Allow-Origin', 'Server', t('origin واحد بالظبط أو `*`', 'One exact origin or `*`')],
          ['Access-Control-Allow-Methods', t('Server (preflight)', 'Server (preflight)'), t('الـ methods المسموحة', 'Allowed methods')],
          ['Access-Control-Allow-Headers', t('Server (preflight)', 'Server (preflight)'), t('الـ headers المسموحة', 'Allowed request headers')],
          ['Access-Control-Allow-Credentials', 'Server', t('`true` = مسموح بالـ cookies', '`true` = cookies are allowed')],
          ['Access-Control-Expose-Headers', 'Server', t('headers إضافية الـ JS يقدر يقراها (زي `X-Total-Count`)', 'Extra response headers JS may read (e.g. `X-Total-Count`)')],
          ['Access-Control-Max-Age', t('Server (preflight)', 'Server (preflight)'), t('الـ browser يخزن نتيجة الـ preflight كام ثانية', 'Seconds to cache the preflight result')],
        ),
        h('الـ Credentials', 'Credentials'),
        p(
          "الـ `fetch` افتراضياً **مش بيبعت cookies** cross-origin. لازم `credentials: 'include'` في الـ client، **و** السيرفر يرد بـ `Access-Control-Allow-Credentials: true`، **و** الـ `Allow-Origin` يبقى origin محدد مش `*` (الـ browser بيرفض `*` مع credentials). ولو بترد بـ origin مختلف حسب الـ request، ضيف `Vary: Origin` عشان الـ caches متخلطش.",
          "By default `fetch` **does not send cookies** cross-origin. You need `credentials: 'include'` on the client, **and** `Access-Control-Allow-Credentials: true` from the server, **and** an explicit origin in `Allow-Origin` rather than `*` (browsers reject `*` with credentials). If you echo different origins per request, add `Vary: Origin` so caches do not mix responses.",
        ),
        code('javascript', `
          const res = await fetch('https://api.shop.com/cart', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId: 42, qty: 1 }),
          });
        `, {
          notes: [
            [3, 'من غير ده الـ cookies مش هتتبعت للـ API.', 'Without this, cookies are not sent to the API.'],
            [4, 'الـ JSON بيخلي الـ request مش simple → preflight.', 'JSON makes the request non-simple → preflight.'],
          ],
        }),
      ]),
      sec('server-config', t('الإعداد في Express و Laravel', 'Server setup in Express and Laravel'), [
        code('javascript', `
          import express from 'express';
          import cors from 'cors';

          const app = express();
          const allowed = new Set(['https://app.shop.com', 'http://localhost:5173']);

          app.use(cors({
            origin: (origin, cb) => cb(null, !origin || allowed.has(origin)),
            credentials: true,
            methods: ['GET', 'POST', 'PATCH', 'DELETE'],
            allowedHeaders: ['Content-Type', 'Authorization'],
            exposedHeaders: ['X-Total-Count'],
            maxAge: 600,
          }));
        `, {
          title: t('Express + cors package', 'Express + cors package'),
          notes: [
            [5, 'allowlist صريح بدل ما ترجع أي origin.', 'An explicit allowlist instead of reflecting any origin.'],
            [8, 'الـ `!origin` بيسمح بالـ requests اللي مالهاش Origin (curl، same-origin GET).', '`!origin` allows requests with no Origin header (curl, same-origin GET).'],
            [13, 'الـ `maxAge` بيقلل عدد الـ preflights.', '`maxAge` reduces the number of preflights.'],
          ],
        }),
        code('php', `
          // config/cors.php (Laravel 11+: publish with php artisan config:publish cors)
          return [
              'paths' => ['api/*', 'sanctum/csrf-cookie'],
              'allowed_methods' => ['GET', 'POST', 'PATCH', 'DELETE'],
              'allowed_origins' => ['https://app.shop.com', 'http://localhost:5173'],
              'allowed_headers' => ['Content-Type', 'Authorization', 'X-XSRF-TOKEN'],
              'exposed_headers' => ['X-Total-Count'],
              'max_age' => 600,
              'supports_credentials' => true,
          ];
        `, {
          title: t('Laravel: config/cors.php', 'Laravel: config/cors.php'),
          notes: [[3, 'الـ `HandleCors` middleware مدمج في Laravel وبيقرا الـ config ده.', 'Laravel\'s built-in `HandleCors` middleware reads this config.']],
        }),
        tip(
          "في الـ development، بدل ما تفتح CORS، خلي الـ dev server يعمل proxy: في Vite `server.proxy: { '/api': 'http://localhost:3000' }`. كده الـ browser شايف same-origin ومفيش CORS خالص — وده نفس الشكل اللي هيبقى في production ورا reverse proxy.",
          "In development, instead of opening CORS, let the dev server proxy: in Vite, `server.proxy: { '/api': 'http://localhost:3000' }`. The browser sees same-origin and CORS disappears — mirroring production behind a reverse proxy.",
        ),
      ]),
      sec('debugging', t('تشخيص أخطاء CORS', 'Debugging CORS errors'), [
        ol(
          ['اقرا رسالة الـ console كاملة — بتقول بالظبط أنهي header ناقص.', 'Read the full console message — it names the exact missing header.'],
          ['في Network tab فلتر على `OPTIONS` وشوف الـ preflight: رجع 2xx؟ فيه `Access-Control-Allow-*`؟', 'In the Network tab, filter for `OPTIONS` and inspect the preflight: 2xx? `Access-Control-Allow-*` present?'],
          ['لو الـ preflight رجع 401/404: الـ auth middleware أو الـ router بيرفض الـ OPTIONS قبل ما الـ CORS middleware يرد. الـ CORS لازم يبقى **أول** middleware.', 'If the preflight returns 401/404: an auth middleware or router rejects OPTIONS before CORS can answer. CORS must be the **first** middleware.'],
          ['لو الـ request الحقيقي رجع 500 من غير CORS headers، الـ browser هيقولك CORS error مع إن المشكلة crash. اتأكد إن الـ error handler بيحط الـ headers برضه.', 'If the real request returns a 500 without CORS headers, the browser reports a CORS error even though the cause is a crash. Make sure error responses also carry the headers.'],
        ),
        code('bash', `
          curl -i -X OPTIONS https://api.shop.com/orders/7 \\
            -H "Origin: https://app.shop.com" \\
            -H "Access-Control-Request-Method: PATCH" \\
            -H "Access-Control-Request-Headers: authorization, content-type"
        `, {
          notes: [[1, 'بتحاكي الـ preflight بالظبط عشان تشوف رد السيرفر.', 'Simulates the preflight exactly to see the server\'s answer.']],
          output: `
            HTTP/2 204
            access-control-allow-origin: https://app.shop.com
            access-control-allow-methods: GET,POST,PATCH,DELETE
            access-control-allow-headers: Content-Type,Authorization
            access-control-allow-credentials: true
            access-control-max-age: 600
            vary: Origin
          `,
        }),
        mistake(
          "إنك ترجع `Access-Control-Allow-Origin` بقيمة الـ `Origin` header أياً كان (reflect) ومعاه `Allow-Credentials: true`. ده معناه إن **أي موقع** يقدر يقرا بيانات المستخدم المسجل. استخدم allowlist.",
          "Reflecting whatever `Origin` arrives into `Access-Control-Allow-Origin` together with `Allow-Credentials: true`. That lets **any website** read the logged-in user's data. Use an allowlist.",
        ),
        mistake(
          "استخدام `mode: 'no-cors'` في fetch عشان \"يحل\" المشكلة. ده بيرجعلك opaque response فاضي ماتقدرش تقرا منه حاجة.",
          "Using `mode: 'no-cors'` in fetch to \"fix\" the error. It yields an empty opaque response you cannot read.",
        ),
        best(
          "أحسن CORS هو مفيش CORS: خلي الـ frontend والـ API على نفس الـ origin ورا reverse proxy (`/api`). لو لازم cross-origin: allowlist صريحة، `Vary: Origin`، `Max-Age` معقول، والـ CORS middleware قبل أي auth.",
          "The best CORS is no CORS: serve the frontend and API from one origin behind a reverse proxy (`/api`). If you must go cross-origin: an explicit allowlist, `Vary: Origin`, a sensible `Max-Age`, and the CORS middleware before any auth.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('مين اللي بيطبق الـ CORS؟', 'Who enforces CORS?'),
        options: [t('السيرفر', 'The server'), t('الـ browser', 'The browser'), t('الـ firewall', 'The firewall'), t('الـ DNS', 'DNS')],
        answer: 1,
        explanation: t('السيرفر بيعلن السياسة بالـ headers، والـ browser هو اللي بيمنع الـ JS يقرا الرد.', 'The server declares the policy via headers; the browser blocks JS from reading the response.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي request ده هيعمل preflight؟', 'Which of these triggers a preflight?'),
        options: [t('GET من غير headers إضافية', 'A GET with no extra headers'), t('POST بـ form-urlencoded', 'A form-urlencoded POST'), t('POST بـ `Content-Type: application/json`', 'A POST with `Content-Type: application/json`'), t('HEAD', 'HEAD')],
        answer: 2,
        explanation: t('الـ JSON مش من الـ content types الـ simple.', 'JSON is not one of the simple content types.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `Allow-Origin: *` مع credentials مش شغال؟', 'Why does `Allow-Origin: *` fail with credentials?'),
        options: [t('الـ browsers بترفضه عمداً عشان الأمان؛ لازم origin محدد', 'Browsers reject it deliberately for safety; an explicit origin is required'), t('عشان HTTP/2', 'Because of HTTP/2'), t('هو شغال عادي', 'It works fine'), t('عشان الـ cookies لازم تبقى Secure', 'Cookies must be Secure')],
        answer: 0,
        explanation: t('كان هيبقى معناه إن أي موقع يقرا بيانات المستخدم.', 'It would let any site read the user\'s data.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ preflight بيرجع 401. السبب الأرجح؟', 'The preflight returns 401. Most likely cause?'),
        options: [t('الـ token غلط', 'The token is wrong'), t('الـ auth middleware بيشتغل قبل CORS والـ OPTIONS مش معاه Authorization أصلاً', 'Auth middleware runs before CORS, and OPTIONS never carries Authorization'), t('الـ DNS', 'DNS'), t('الـ Max-Age صغير', 'Max-Age is too small')],
        answer: 1,
        explanation: t('الـ browser مش بيبعت credentials في الـ preflight؛ لازم الـ CORS يرد عليه قبل الـ auth.', 'Browsers do not send credentials on preflight; CORS must answer it before auth runs.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('API بـ CORS مظبوط', 'An API with correct CORS'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل Express API على port 3000 وصفحة على port 5173 بتعمل fetch بـ PATCH و JSON و cookies', 'Build an Express API on port 3000 and a page on port 5173 that fetches with PATCH, JSON and cookies'),
          t('من غير مكتبة `cors`: اكتب middleware بنفسك يرد على الـ preflight ويحط الـ headers', 'Without the `cors` package: write your own middleware that answers preflights and sets headers'),
          t('استخدم allowlist و `Vary: Origin` و `Max-Age`', 'Allowlist + `Vary: Origin` + `Max-Age`'),
        ],
        hints: [t('لو `req.method === "OPTIONS"` رد بـ 204 وخلص.', 'If `req.method === "OPTIONS"`, answer 204 and stop.')],
        solution: {
          lang: 'javascript',
          code: `const ALLOWED = new Set(['http://localhost:5173']);

function cors(req, res, next) {
  const origin = req.headers.origin;
  res.vary('Origin');
  if (origin && ALLOWED.has(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Access-Control-Allow-Credentials', 'true');
  }
  if (req.method === 'OPTIONS') {
    res.set('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE');
    res.set('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.set('Access-Control-Max-Age', '600');
    return res.sendStatus(204);
  }
  next();
}

app.use(cors);            // before auth and routes
app.use(express.json());`,
        },
        explanation: t('الـ middleware بيرد على الـ preflight بدري، وبيحط الـ headers على كل response حتى الأخطاء لأنه أول واحد.', 'The middleware answers preflights early and sets headers on every response, errors included, because it runs first.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ CORS preflight.', 'Explain the CORS preflight.'),
        a: t(
          'لما الـ request مش simple (method غير GET/HEAD/POST، أو JSON، أو headers زي Authorization)، الـ browser بيبعت `OPTIONS` فيه `Origin` و `Access-Control-Request-Method` و `Access-Control-Request-Headers`. السيرفر يرد بـ `Access-Control-Allow-Origin/Methods/Headers` (واختياري `Max-Age` عشان يتخزن). لو مطابق، الـ browser يبعت الـ request الحقيقي. الهدف حماية السيرفرات القديمة من requests ماكانتش ممكنة قبل CORS.',
          'When a request is not simple (method other than GET/HEAD/POST, JSON body, or headers like Authorization), the browser sends an `OPTIONS` request with `Origin`, `Access-Control-Request-Method` and `Access-Control-Request-Headers`. The server answers with `Access-Control-Allow-Origin/Methods/Headers` (optionally `Max-Age` for caching). If it matches, the browser sends the real request. The goal is to protect legacy servers from requests that were impossible before CORS.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تقلل عدد الـ preflights؟', 'How do you reduce the number of preflights?')],
      },
      {
        q: t('الـ API شغال من Postman بس من الـ browser بيقول CORS error. ليه؟', 'The API works in Postman but the browser shows a CORS error. Why?'),
        a: t(
          'لأن Postman مش browser ومش بيطبق الـ Same-Origin Policy. الـ browser محتاج الـ response (والـ preflight) يحتوي على `Access-Control-Allow-Origin` مطابق. أراجع الـ preflight في Network، ترتيب الـ middleware، والـ error responses.',
          'Because Postman is not a browser and does not enforce the Same-Origin Policy. The browser needs the response (and preflight) to include a matching `Access-Control-Allow-Origin`. I would inspect the preflight in the Network tab, middleware order, and error responses.',
        ),
        level: 'beginner',
        kind: 'debugging',
      },
    ],
    related: ['http-headers-cookies', 'http-proxies-debugging', 'security', 'express', 'laravel'],
    realWorld: [
      t('SPA على `app.example.com` و API على `api.example.com` — أشهر حالة محتاجة CORS بـ credentials.', 'A SPA on `app.example.com` with an API on `api.example.com` — the most common case needing credentialed CORS.'),
      t('الـ public APIs (زي خرائط أو weather) بترد `Allow-Origin: *` من غير credentials.', 'Public APIs (maps, weather) answer `Allow-Origin: *` without credentials.'),
      t('الـ fonts من CDN محتاجة CORS عشان الـ `@font-face` cross-origin.', 'Fonts from a CDN need CORS because `@font-face` loads are cross-origin.'),
    ],
  },

  // ───────────────────────────── 8. HTTP caching
  {
    id: 'http-caching',
    title: t('الـ HTTP Caching: Cache-Control و ETag و 304', 'HTTP Caching: Cache-Control, ETag and 304'),
    summary: t(
      'إزاي الـ browser والـ CDN بيقرروا يخزنوا إيه وقد إيه، وإزاي الـ validation بـ ETag بيوفر bandwidth من غير ما يرجع بيانات قديمة.',
      'How browsers and CDNs decide what to store and for how long, and how ETag validation saves bandwidth without serving stale data.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('الـ HTTP في الـ Browser', 'HTTP in the Browser'),
    prerequisites: ['http-headers-cookies'],
    objectives: [
      t('تفهم الفرق بين freshness و validation', 'Understand freshness vs validation'),
      t('تستخدم directives الـ Cache-Control صح (max-age و no-cache و no-store و private و s-maxage و immutable)', 'Use Cache-Control directives correctly (max-age, no-cache, no-store, private, s-maxage, immutable)'),
      t('تطبق ETag و If-None-Match و 304 في Express و Laravel', 'Implement ETag, If-None-Match and 304 in Express and Laravel'),
      t('تصمم استراتيجية caching لـ HTML و assets و API', 'Design a caching strategy for HTML, assets and APIs'),
    ],
    sections: [
      sec('where', t('فين الـ caches؟', 'Where are the caches?'), [
        p(
          "الـ response ممكن يتخزن في أكتر من مكان في السكة: **الـ browser cache** (private — للمستخدم ده بس)، و **الـ CDN / reverse proxy** (shared — بيخدم كل المستخدمين). القرار كله بيتاخد من headers الـ response، مش من الكود بتاع الـ frontend.",
          "A response can be stored at several points along the way: the **browser cache** (private — this user only) and the **CDN / reverse proxy** (shared — serves all users). The decision is driven entirely by response headers, not frontend code.",
        ),
        diagram(t(`
          flowchart LR
            B["Browser cache: private"] -->|miss| C["CDN / Reverse proxy: shared"]
            C -->|miss| O["Origin server: Express أو Laravel"]
            O -->|"Cache-Control + ETag"| C
            C --> B
        `, `
          flowchart LR
            B["Browser cache: private"] -->|miss| C["CDN / Reverse proxy: shared"]
            C -->|miss| O["Origin server: Express or Laravel"]
            O -->|"Cache-Control + ETag"| C
            C --> B
        `)),
      ]),
      sec('freshness', t('الـ Freshness: Cache-Control', 'Freshness: Cache-Control'), [
        p(
          "الـ response \"fresh\" طول ما عمره أقل من `max-age`. وهو fresh الـ cache بيرجعه **من غير ما يكلم السيرفر خالص** — ده أسرع request ممكن (0 ms network). بعد ما يبقى stale، الـ cache لازم يعمل **revalidation**.",
          "A response is \"fresh\" while its age is below `max-age`. While fresh, the cache serves it **without contacting the server at all** — the fastest request possible (0 ms network). Once stale, the cache must **revalidate**.",
        ),
        table(
          ['Directive', t('المعنى', 'Meaning')],
          ['max-age=N', t('fresh لمدة N ثانية', 'Fresh for N seconds')],
          ['s-maxage=N', t('زي max-age بس للـ shared caches (CDN) بس', 'Like max-age but only for shared caches (CDN)')],
          ['no-cache', t('**خزّن عادي** بس لازم تعمل revalidate قبل كل استخدام (الاسم مضلل!)', '**May store**, but must revalidate before every use (misleading name!)')],
          ['no-store', t('متخزنش خالص — للبيانات الحساسة', 'Do not store at all — for sensitive data')],
          ['private', t('الـ browser بس يخزن، مش الـ CDN', 'Only the browser may store it, not the CDN')],
          ['public', t('أي cache يخزنه حتى لو فيه Authorization', 'Any cache may store it, even with Authorization')],
          ['immutable', t('مش هيتغير أبداً — متعملش revalidate حتى مع reload', 'Will never change — skip revalidation even on reload')],
          ['must-revalidate', t('بعد ما يبقى stale ممنوع تستخدمه من غير revalidation', 'Once stale, must not be used without revalidation')],
          ['stale-while-revalidate=N', t('رجّع القديم فوراً وجدده في الخلفية لمدة N ثانية', 'Serve stale immediately and refresh in the background for N seconds')],
        ),
        mistake(
          "إنك تفتكر `no-cache` معناه \"متخزنش\". المعنى الحقيقي \"اسأل السيرفر الأول\". لو عايز ممنوع تخزين لبيانات حساسة (صفحة حساب بنكي) استخدم `no-store`.",
          "Believing `no-cache` means \"do not cache\". It really means \"check with the server first\". For sensitive data that must never be stored (a bank account page), use `no-store`.",
        ),
      ]),
      sec('validation', t('الـ Validation: ETag و 304', 'Validation: ETag and 304'), [
        p(
          "لما الـ cached response يبقى stale (أو `no-cache`)، الـ cache مش لازم ينزل الـ body تاني. بيسأل السيرفر سؤال صغير: \"النسخة اللي معايا لسه هي هي؟\". السيرفر بيدي كل نسخة **ETag** (بصمة، غالباً hash للمحتوى). الـ browser يبعته تاني في `If-None-Match`، ولو مطابق السيرفر يرد **`304 Not Modified`** من غير body — يعني بدل 200 KB بيرجع شوية bytes.",
          "When a cached response is stale (or `no-cache`), the cache need not download the body again. It asks a small question: \"is my copy still current?\". The server labels each version with an **ETag** (a fingerprint, usually a content hash). The browser sends it back in `If-None-Match`; if it matches, the server replies **`304 Not Modified`** with no body — a few bytes instead of 200 KB.",
        ),
        diagram(`
          sequenceDiagram
            participant B as Browser
            participant S as Server
            B->>S: GET /api/menu
            S-->>B: 200 OK, ETag "v42", Cache-Control: no-cache, body 200 KB
            Note over B: Stored with ETag v42
            B->>S: GET /api/menu, If-None-Match "v42"
            alt menu unchanged
              S-->>B: 304 Not Modified, no body
              Note over B: Reuse stored body
            else menu changed
              S-->>B: 200 OK, ETag "v43", new body
            end
        `, t('الـ conditional request بـ ETag', 'Conditional request with ETag')),
        p(
          "فيه validator أقدم: `Last-Modified` مع `If-Modified-Since` (دقته ثانية واحدة). والـ ETag ممكن يبقى **weak** (`W/\"v42\"`) يعني \"مكافئ في المعنى\" — مثلاً نفس المحتوى بضغط مختلف.",
          "An older validator exists: `Last-Modified` with `If-Modified-Since` (one-second precision). ETags may also be **weak** (`W/\"v42\"`), meaning \"semantically equivalent\" — e.g. the same content with different compression.",
        ),
        code('javascript', `
          import crypto from 'node:crypto';

          app.get('/api/menu', async (req, res) => {
            const menu = await menuService.get();
            const body = JSON.stringify(menu);
            const etag = '"' + crypto.createHash('sha1').update(body).digest('base64url') + '"';

            res.set({ ETag: etag, 'Cache-Control': 'no-cache' });
            if (req.headers['if-none-match'] === etag) return res.status(304).end();
            res.type('json').send(body);
          });
        `, {
          title: t('ETag يدوي في Express', 'Manual ETag in Express'),
          notes: [
            [6, 'الـ ETag لازم يكون بين `"` حسب الـ spec.', 'ETags must be wrapped in `"` per the spec.'],
            [9, 'لو مطابق: 304 من غير body.', 'On match: 304 with no body.'],
          ],
        }),
        info(
          "Express بيعمل weak ETag أوتوماتيك لأي `res.send()` وبيرد 304 لوحده (`app.set('etag', ...)`)، بس السيرفر لسه بيحسب الـ response كله. الـ ETag اليدوي من `updated_at` أو version number بيوفر الـ DB query كمان.",
          "Express automatically adds a weak ETag to every `res.send()` and answers 304 itself (`app.set('etag', ...)`), but the server still builds the full response. A manual ETag from `updated_at` or a version number can skip the DB work too.",
        ),
        code('php', `
          // Laravel: the SetCacheHeaders middleware alias is 'cache.headers'
          Route::middleware('cache.headers:public;max_age=60;etag')->group(function () {
              Route::get('/api/menu', [MenuController::class, 'index']);
          });
        `, {
          notes: [[2, 'الـ `etag` بيحسب md5 للـ body ويرد 304 لو `If-None-Match` مطابق.', '`etag` hashes the body (md5) and answers 304 when `If-None-Match` matches.']],
        }),
      ]),
      sec('strategy', t('استراتيجية عملية', 'A practical strategy'), [
        table(
          [t('النوع', 'Resource'), 'Cache-Control', t('ليه', 'Why')],
          [t('JS/CSS بـ hash في الاسم (`app.3f9a1c.js`)', 'Hashed JS/CSS (`app.3f9a1c.js`)'), '`public, max-age=31536000, immutable`', t('أي تغيير = اسم جديد، فالقديم مش هيتغير أبداً', 'Any change yields a new name, so the old one never changes')],
          [t('صفحات HTML', 'HTML pages'), '`no-cache` + ETag', t('لازم المستخدم ياخد آخر نسخة بتشاور على الـ hashed assets الجديدة', 'Users must get the latest HTML pointing at new hashed assets')],
          [t('API عامة (المنيو)', 'Public API (menu)'), '`public, max-age=60, s-maxage=300, stale-while-revalidate=600`', t('سريعة ومقبول تتأخر دقيقة', 'Fast, and a minute of staleness is acceptable')],
          [t('API خاصة بالمستخدم', 'User-specific API'), '`private, no-cache` + ETag', t('ممنوع CDN يخزنها ويديها لحد تاني', 'A CDN must never store it and serve it to someone else')],
          [t('بيانات حساسة', 'Sensitive data'), '`no-store`', t('متتخزنش على الديسك خالص', 'Never written to disk')],
        ),
        p(
          "الـ **`Vary`** header بيقول للـ cache إن الـ response بيختلف حسب header معين في الـ request، فيخزن نسخة لكل قيمة: `Vary: Accept-Encoding` (gzip مقابل br)، `Vary: Origin` (CORS)، `Vary: Accept-Language`. خلي بالك: `Vary: Cookie` أو `User-Agent` بيقسم الـ cache لنسخ كتير جداً وبيقتل الـ hit rate.",
          "The **`Vary`** header tells caches that the response differs by a given request header, so they store one copy per value: `Vary: Accept-Encoding` (gzip vs br), `Vary: Origin` (CORS), `Vary: Accept-Language`. Beware: `Vary: Cookie` or `User-Agent` fragments the cache into countless variants and kills the hit rate.",
        ),
        warn(
          "أخطر غلطة: API بترجع بيانات مستخدم بـ `public` أو من غير `private`، والـ CDN يخزنها ويديها لمستخدم تاني. ده حصل فعلاً في شركات كبيرة. البيانات الشخصية دايماً `private` أو `no-store`.",
          "The most dangerous mistake: an API returning user data marked `public` (or without `private`), and the CDN caching it and serving it to another user. This has happened at large companies. Personal data is always `private` or `no-store`.",
        ),
        tip(
          "في DevTools → Network، عمود Size هيقولك `(memory cache)` أو `(disk cache)` لما الـ response جاي من الـ cache، و الـ Status هيبقى `304` لما اتعمل revalidation. وخلي بالك إن **Disable cache** في DevTools بيبطل كل ده.",
          "In DevTools → Network, the Size column shows `(memory cache)` or `(disk cache)` for cached responses, and Status shows `304` on revalidation. Remember that **Disable cache** in DevTools turns all of this off.",
        ),
        best(
          "Assets بـ hash + `immutable` لسنة، HTML بـ `no-cache`، بيانات المستخدم `private`، والحساس `no-store`. وأي cache في الـ CDN لازم يبقى عندك طريقة purge.",
          "Hashed assets with `immutable` for a year, HTML with `no-cache`, user data `private`, sensitive data `no-store`. And for anything cached at the CDN, have a purge mechanism.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`Cache-Control: no-cache` معناه:', '`Cache-Control: no-cache` means:'),
        options: [t('ممنوع التخزين', 'Must not be stored'), t('ممكن يتخزن بس لازم revalidate قبل كل استخدام', 'May be stored but must be revalidated before each use'), t('يتخزن ساعة', 'Cache for an hour'), t('للـ CDN بس', 'CDN only')],
        answer: 1,
        explanation: t('الـ `no-store` هو اللي بيمنع التخزين.', '`no-store` is the one that forbids storage.'),
        difficulty: 'intermediate',
      },
      {
        q: t('السيرفر بيرد 304. يعني إيه؟', 'The server answers 304. What does that mean?'),
        options: [t('الـ resource اتنقل', 'The resource moved'), t('النسخة المتخزنة عند العميل لسه صالحة؛ مفيش body', 'The client\'s stored copy is still valid; no body'), t('خطأ في الـ cache', 'A cache error'), t('ممنوع', 'Forbidden')],
        answer: 1,
        explanation: t('الـ 304 رد على conditional request مطابق.', '304 answers a matching conditional request.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنسب header لـ `app.3f9a1c.js`؟', 'Best header for `app.3f9a1c.js`?'),
        options: [t('`no-store`', '`no-store`'), t('`no-cache`', '`no-cache`'), t('`public, max-age=31536000, immutable`', '`public, max-age=31536000, immutable`'), t('`private, max-age=60`', '`private, max-age=60`')],
        answer: 2,
        explanation: t('الاسم فيه hash فالمحتوى مش هيتغير أبداً.', 'The hashed name guarantees the content never changes.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`s-maxage` بيأثر على مين؟', 'Who does `s-maxage` affect?'),
        options: [t('الـ browser بس', 'Only the browser'), t('الـ shared caches زي الـ CDN', 'Shared caches such as CDNs'), t('السيرفر', 'The origin server'), t('الـ service worker', 'Service workers')],
        answer: 1,
        explanation: t('الـ s = shared.', 's = shared.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ETag مبني على updated_at', 'An ETag based on updated_at'),
        difficulty: 'intermediate',
        requirements: [
          t('endpoint `GET /api/products/:id` يحسب الـ ETag من `id` و `updated_at` **قبل** ما يجيب باقي البيانات التقيلة', 'An endpoint `GET /api/products/:id` computing the ETag from `id` and `updated_at` **before** loading the heavy data'),
          t('يرد 304 لو مطابق، وإلا 200 بالبيانات و `Cache-Control: private, no-cache`', 'Return 304 on match, otherwise 200 with data and `Cache-Control: private, no-cache`'),
          t('اختبره بـ curl مرتين', 'Test it with curl twice'),
        ],
        solution: {
          lang: 'javascript',
          code: `app.get('/api/products/:id', async (req, res) => {
  const meta = await db.query('SELECT id, updated_at FROM products WHERE id = $1', [req.params.id]);
  if (!meta.rows[0]) return res.sendStatus(404);

  const { id, updated_at } = meta.rows[0];
  const etag = \`"p\${id}-\${new Date(updated_at).getTime()}"\`;
  res.set({ ETag: etag, 'Cache-Control': 'private, no-cache' });

  if (req.get('If-None-Match') === etag) return res.sendStatus(304);

  const product = await productService.loadFull(id); // joins, images, reviews...
  res.json(product);
});

// curl -i localhost:3000/api/products/1
// curl -i -H 'If-None-Match: "p1-1732870000000"' localhost:3000/api/products/1  -> 304`,
        },
        explanation: t('الـ query الخفيفة بتحدد الـ version؛ لو العميل عنده نفس النسخة بنوفر الـ query التقيلة والـ bandwidth.', 'A light query determines the version; if the client is current we skip the heavy query and the bandwidth.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `no-cache` و `no-store` و `max-age=0`؟', 'What is the difference between `no-cache`, `no-store` and `max-age=0`?'),
        a: t(
          'الـ `no-store`: متخزنش خالص. الـ `no-cache`: خزّن بس اعمل revalidation قبل كل استخدام (ETag/304). الـ `max-age=0`: الـ response stale على طول، فعملياً قريب من `no-cache`، لكن من غير `must-revalidate` بعض الـ caches ممكن ترجع النسخة القديمة لو السيرفر مش متاح.',
          '`no-store`: never store. `no-cache`: store but revalidate before every use (ETag/304). `max-age=0`: immediately stale, so practically close to `no-cache`, but without `must-revalidate` some caches may serve the stale copy when the origin is unreachable.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('بعد deploy، مستخدمين شايفين الموقع بايظ (JS قديم مع HTML جديد). تحل إزاي؟', 'After a deploy, users see a broken site (old JS with new HTML). How do you fix it?'),
        a: t(
          'المشكلة إن HTML أو JS متخزن بـ `max-age` طويل من غير content hash. الحل: كل الـ assets بـ hash في الاسم و `immutable`، والـ HTML `no-cache` عشان ياخد دايماً آخر نسخة بتشاور على الـ hashes الجديدة. وأسيب الـ assets القديمة موجودة فترة عشان الصفحات المفتوحة. ولو فيه service worker أتأكد من استراتيجية التحديث بتاعته.',
          'HTML or JS is cached with a long `max-age` and no content hash. The fix: every asset gets a hashed filename with `immutable`, and HTML is `no-cache` so it always fetches the latest version pointing to the new hashes. Keep old assets deployed for a while for already-open pages. If there is a service worker, check its update strategy.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['http-headers-cookies', 'http-content-negotiation', 'http-proxies-debugging', 'caching-messaging', 'nextjs-caching-revalidation'],
    realWorld: [
      t('Vite و webpack بيعملوا hashed filenames عشان تقدر تستخدم `immutable`.', 'Vite and webpack emit hashed filenames precisely so you can use `immutable`.'),
      t('Cloudflare و Fastly بيحترموا `s-maxage` و `stale-while-revalidate` وبيدوك purge API.', 'Cloudflare and Fastly honor `s-maxage` and `stale-while-revalidate` and offer purge APIs.'),
      t('GitHub API بيرجع ETag، والـ conditional requests اللي بترجع 304 مش بتتحسب من الـ rate limit.', 'The GitHub API returns ETags, and conditional requests answered with 304 do not count against the rate limit.'),
    ],
  },

  // ───────────────────────────── 9. Content negotiation & compression
  {
    id: 'http-content-negotiation',
    title: t('الـ Content Negotiation والـ Compression', 'Content Negotiation and Compression'),
    summary: t(
      'إزاي العميل والسيرفر بيتفقوا على الـ format واللغة والضغط بـ Accept headers و q-values، وإمتى تستخدم gzip أو Brotli أو zstd.',
      'How client and server agree on format, language and compression via Accept headers and q-values, and when to use gzip, Brotli or zstd.',
    ),
    difficulty: 'intermediate',
    minutes: 15,
    group: t('الـ HTTP في الـ Browser', 'HTTP in the Browser'),
    prerequisites: ['http-headers-cookies'],
    objectives: [
      t('تقرا Accept و Accept-Language و Accept-Encoding و q-values', 'Read Accept, Accept-Language, Accept-Encoding and q-values'),
      t('تطبق content negotiation في Express و Laravel وترد 406 لما مفيش match', 'Implement content negotiation in Express and Laravel and answer 406 when nothing matches'),
      t('تفهم الفرق بين Content-Encoding و Transfer-Encoding', 'Understand Content-Encoding vs Transfer-Encoding'),
      t('تختار الضغط المناسب وتحطه في المكان الصح', 'Choose the right compression and apply it in the right place'),
    ],
    sections: [
      sec('negotiation', t('يعني إيه Content Negotiation؟', 'What is content negotiation?'), [
        p(
          "نفس الـ URL ممكن يكون ليه أكتر من **representation**: `/api/report` ممكن يرجع JSON أو CSV، `/` ممكن يرجع عربي أو إنجليزي، والصورة ممكن AVIF أو WebP أو JPEG. العميل بيقول تفضيلاته في headers الـ `Accept-*`، والسيرفر يختار ويقول اختار إيه في `Content-*`، وبيضيف `Vary` عشان الـ caches تعرف.",
          "One URL can have several **representations**: `/api/report` may return JSON or CSV, `/` may return Arabic or English, an image may be AVIF, WebP or JPEG. The client states preferences in `Accept-*` headers, the server picks one and reports it in `Content-*`, adding `Vary` so caches know.",
        ),
        table(
          [t('العميل بيبعت', 'Client sends'), t('السيرفر بيرد', 'Server replies'), t('مثال', 'Example')],
          ['Accept', 'Content-Type', '`Accept: application/json, text/csv;q=0.5`'],
          ['Accept-Language', 'Content-Language', '`Accept-Language: ar-EG, ar;q=0.9, en;q=0.7`'],
          ['Accept-Encoding', 'Content-Encoding', '`Accept-Encoding: gzip, deflate, br, zstd`'],
        ),
        p(
          "الـ **q-value** (من 0 لـ 1، الافتراضي 1) بيرتب التفضيل. `ar-EG, ar;q=0.9, en;q=0.7` يعني: عامية مصري أحسن حاجة، أي عربي بعدها، وإنجليزي آخر حاجة. و `q=0` معناه \"لأ خالص\".",
          "The **q-value** (0 to 1, default 1) ranks preferences. `ar-EG, ar;q=0.9, en;q=0.7` means: Egyptian Arabic first, any Arabic next, English last. `q=0` means \"never\".",
        ),
      ]),
      sec('in-code', t('في الكود', 'In code'), [
        code('javascript', `
          app.get('/api/orders/report', async (req, res) => {
            const rows = await reportService.monthly();
            res.vary('Accept');
            res.format({
              'application/json': () => res.json(rows),
              'text/csv': () => {
                res.attachment('orders.csv');
                res.send(['id,total', ...rows.map(r => \`\${r.id},\${r.total}\`)].join('\\n'));
              },
              default: () => res.status(406).json({ error: 'Not Acceptable' }),
            });
          });
        `, {
          title: t('Express: res.format', 'Express: res.format'),
          notes: [
            [4, 'الـ `res.format` بيقرا `Accept` ويختار أحسن match حسب الـ q-values.', '`res.format` reads `Accept` and picks the best match by q-value.'],
            [10, 'مفيش match → `406 Not Acceptable`.', 'No match → `406 Not Acceptable`.'],
          ],
        }),
        code('php', `
          public function report(Request $request)
          {
              $rows = $this->reports->monthly();

              if ($request->wantsJson()) {
                  return response()->json($rows);
              }
              if ($request->accepts(['text/csv'])) {
                  return response()->streamDownload(fn () => $this->writeCsv($rows), 'orders.csv');
              }
              abort(406);
          }
        `, {
          title: t('Laravel', 'Laravel'),
          notes: [[5, 'الـ `wantsJson()` بيبص على `Accept`. وده سبب إن الـ validation errors بترجع JSON لو بعت `Accept: application/json`.', '`wantsJson()` inspects `Accept`. This is why validation errors come back as JSON when you send `Accept: application/json`.']],
        }),
        tip(
          "في Laravel ابعت دايماً `Accept: application/json` من الـ SPA. من غيره، أي validation error هيعمل redirect 302 لصفحة HTML بدل 422 JSON.",
          "In Laravel, always send `Accept: application/json` from your SPA. Without it, a validation failure triggers a 302 redirect to an HTML page instead of a 422 JSON response.",
        ),
        mistake(
          "إنك تحدد لغة الموقع من `Accept-Language` بس من غير ما تدي المستخدم اختيار. ناس كتير عندها browser إنجليزي وعايزة عربي. استخدمه كـ default أولي، والاختيار يتخزن في cookie أو في الـ URL (`/ar/...`) — والـ URL أحسن للـ SEO.",
          "Choosing the site language from `Accept-Language` alone without a user override. Many people run an English browser but want Arabic. Use it as the initial default, then persist the choice in a cookie or the URL (`/ar/...`) — the URL is better for SEO.",
        ),
      ]),
      sec('compression', t('الـ Compression', 'Compression'), [
        p(
          "النصوص (HTML و CSS و JS و JSON) بتتضغط كويس جداً — 70-90% أقل. الـ browser بيبعت `Accept-Encoding`، والسيرفر يضغط ويقول `Content-Encoding: br`. ده **end-to-end** وجزء من الـ representation. أما `Transfer-Encoding` (زي chunked) فده hop-by-hop وخاص بطريقة النقل بس.",
          "Text (HTML, CSS, JS, JSON) compresses very well — 70–90% smaller. The browser sends `Accept-Encoding`, the server compresses and declares `Content-Encoding: br`. This is **end-to-end** and part of the representation. `Transfer-Encoding` (e.g. chunked), by contrast, is hop-by-hop and only about transport.",
        ),
        table(
          [t('الخوارزمية', 'Algorithm'), t('الضغط', 'Ratio'), t('السرعة', 'Speed'), t('الاستخدام', 'Use')],
          ['gzip', t('كويس', 'Good'), t('سريع', 'Fast'), t('مدعوم في كل حتة؛ fallback', 'Universal; fallback')],
          ['br (Brotli)', t('أحسن بـ 15-25% من gzip للنصوص', '15–25% better than gzip for text'), t('بطيء في level 11', 'Slow at level 11'), t('static assets متضغطة مسبقاً بـ level 11، و dynamic بـ level 4-5', 'Pre-compressed static assets at level 11; dynamic at 4–5')],
          ['zstd', t('قريب من Brotli', 'Close to Brotli'), t('سريع جداً', 'Very fast'), t('مدعوم في Chrome و Firefox الحديثين؛ ممتاز للـ dynamic', 'Supported in modern Chrome and Firefox; great for dynamic content')],
        ),
        code('nginx', `
          gzip on;
          gzip_types text/css application/javascript application/json image/svg+xml;
          gzip_min_length 1024;
          brotli on;              # ngx_brotli module
          brotli_static on;       # serve pre-built .br files
          brotli_types text/css application/javascript application/json image/svg+xml;
        `, {
          notes: [
            [3, 'ملفات أصغر من 1 KB الضغط مش بيفيد فيها.', 'Files under 1 KB gain little from compression.'],
            [6, 'بيدور على `app.js.br` جاهز بدل ما يضغط مع كل request.', 'Looks for a prebuilt `app.js.br` instead of compressing per request.'],
          ],
        }),
        warn(
          "متضغطش الصور (JPEG و PNG و WebP) والفيديو والـ zip — هي مضغوطة أصلاً، والضغط تاني بيضيع CPU وممكن يكبر الحجم. وخلي بالك إن ضغط responses فيها secrets مع input من المستخدم على HTTPS ممكن يعمل ثغرة BREACH.",
          "Do not compress images (JPEG, PNG, WebP), video or zip files — they are already compressed; recompressing wastes CPU and may grow them. Also note that compressing responses mixing secrets with user input over HTTPS can enable the BREACH attack.",
        ),
        best(
          "خلي الضغط على الـ reverse proxy أو الـ CDN مش في الـ Node process (الـ Node single-threaded والضغط CPU-heavy). اضغط الـ static assets وقت الـ build بـ Brotli 11، وحط `Vary: Accept-Encoding` (الـ Nginx بيعمله بـ `gzip_vary on`).",
          "Compress at the reverse proxy or CDN rather than in the Node process (Node is single-threaded and compression is CPU-heavy). Pre-compress static assets at build time with Brotli 11, and send `Vary: Accept-Encoding` (Nginx does it with `gzip_vary on`).",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`Accept: text/html, application/json;q=0.9, */*;q=0.1` — العميل عايز إيه أكتر؟', '`Accept: text/html, application/json;q=0.9, */*;q=0.1` — what does the client prefer most?'),
        options: [t('JSON', 'JSON'), t('HTML', 'HTML'), t('أي حاجة', 'Anything'), t('مفيش تفضيل', 'No preference')],
        answer: 1,
        explanation: t('الـ HTML من غير q يعني q=1 — الأعلى.', 'HTML has no q, so q=1 — the highest.'),
        difficulty: 'beginner',
      },
      {
        q: t('السيرفر مش قادر يرجع أي format من اللي العميل طلبها:', 'The server cannot produce any requested format:'),
        options: [t('400', '400'), t('404', '404'), t('406', '406'), t('415', '415')],
        answer: 2,
        explanation: t('الـ 406 Not Acceptable. أما 415 فمعناه إن الـ body اللي العميل **باعته** نوعه مش مدعوم.', '406 Not Acceptable. 415 means the body the client **sent** has an unsupported type.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحد بيوصف ضغط الـ representation نفسه؟', 'Which header describes compression of the representation itself?'),
        options: [t('Transfer-Encoding', 'Transfer-Encoding'), t('Content-Encoding', 'Content-Encoding'), t('Accept-Encoding', 'Accept-Encoding'), t('Content-Type', 'Content-Type')],
        answer: 1,
        explanation: t('الـ Accept-Encoding هو طلب العميل؛ الـ Content-Encoding هو اللي السيرفر عمله فعلاً.', 'Accept-Encoding is the client\'s request; Content-Encoding is what the server actually applied.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('قيس تأثير الضغط', 'Measure the impact of compression'),
        difficulty: 'beginner',
        requirements: [
          t('نزّل نفس ملف JS من CDN مرة من غير `Accept-Encoding` ومرة بـ gzip ومرة بـ br', 'Download the same JS file from a CDN with no `Accept-Encoding`, with gzip, and with br'),
          t('قارن `size_download` واحسب النسبة', 'Compare `size_download` and compute the ratio'),
        ],
        solution: {
          lang: 'bash',
          code: `URL=https://cdn.jsdelivr.net/npm/react-dom@19/umd/react-dom.production.min.js
for enc in identity gzip br; do
  curl -s -o /dev/null -H "Accept-Encoding: $enc" -w "$enc: %{size_download} bytes\\n" "$URL"
done`,
        },
        explanation: t('غالباً هتلاقي br أصغر من gzip بحوالي 15-20%، والاتنين أصغر بكتير من الأصلي.', 'Typically br is ~15–20% smaller than gzip, and both are far smaller than the original.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين Content-Encoding و Transfer-Encoding؟', 'What is the difference between Content-Encoding and Transfer-Encoding?'),
        a: t(
          'الـ Content-Encoding (gzip و br) جزء من الـ representation و end-to-end؛ الـ cache بيخزنه مضغوط والـ ETag بيختلف. الـ Transfer-Encoding (chunked) hop-by-hop وخاص بطريقة النقل على connection معين في HTTP/1.1 بس، وأي proxy ممكن يغيره. في HTTP/2 مفيش Transfer-Encoding أصلاً.',
          'Content-Encoding (gzip, br) is part of the representation and end-to-end; caches store it compressed and the ETag differs. Transfer-Encoding (chunked) is hop-by-hop, describing how bytes move over one HTTP/1.1 connection, and any proxy may change it. HTTP/2 has no Transfer-Encoding at all.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('API في Laravel بيرجع HTML redirect بدل JSON errors للـ React app. ليه؟', 'A Laravel API returns HTML redirects instead of JSON errors to a React app. Why?'),
        a: t(
          'الـ React app مش باعت `Accept: application/json`، فـ Laravel بيعامل الـ request كـ browser form ويعمل redirect back مع الـ errors في الـ session. الحل إن الـ HTTP client (axios/fetch wrapper) يبعت الـ header ده دايماً.',
          'The React app is not sending `Accept: application/json`, so Laravel treats it as a browser form submission and redirects back with errors in the session. Fix: have the HTTP client (axios/fetch wrapper) always send that header.',
        ),
        level: 'junior',
        kind: 'debugging',
      },
    ],
    related: ['http-caching', 'http-message-anatomy', 'http-proxies-debugging', 'fe-arch'],
    realWorld: [
      t('الـ image CDNs زي Cloudinary بترجع AVIF أو WebP حسب `Accept` وبتحط `Vary: Accept`.', 'Image CDNs like Cloudinary return AVIF or WebP based on `Accept` and send `Vary: Accept`.'),
      t('الـ GitHub API بيستخدم `Accept: application/vnd.github+json` للـ versioning والـ formats.', 'The GitHub API uses `Accept: application/vnd.github+json` for versioning and formats.'),
    ],
  },
];
