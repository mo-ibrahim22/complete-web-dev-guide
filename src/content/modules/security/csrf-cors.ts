import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'security-csrf-cors',
  title: t('الـ CSRF والـ CORS: إيه الفرق وإزاي تظبطهم', 'CSRF and CORS: the Difference and How to Configure Them'),
  summary: t(
    'الـ Same-Origin Policy، هجمة الـ CSRF وليه الـ cookies بتتبعت لوحدها، الحماية بـ SameSite و CSRF tokens و Fetch Metadata، والـ CORS: preflight و credentials والأخطاء اللي بتفتح الـ API للعالم.',
    'The Same-Origin Policy, the CSRF attack and why cookies are sent automatically, defending with SameSite, CSRF tokens and Fetch Metadata, and CORS: preflight, credentials and the misconfigurations that open your API to the world.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('ثغرات الويب', 'Web Vulnerabilities'),
  prerequisites: ['security-sessions-cookies'],
  objectives: [
    t('تشرح الـ Same-Origin Policy وإيه اللي بتمنعه وإيه اللي مابتمنعوش', 'Explain what the Same-Origin Policy blocks and what it does not'),
    t('تشرح الـ CSRF وتحمي منه بـ SameSite و tokens و Origin checks', 'Explain CSRF and defend with SameSite, tokens and Origin checks'),
    t('تفهم الـ CORS preflight والـ credentials', 'Understand CORS preflight and credentials'),
    t('تظبط CORS في Express و Laravel من غير ما تفتح ثغرة', 'Configure CORS in Express and Laravel without opening holes'),
  ],
  sections: [
    sec('sop', t('الـ Same-Origin Policy الأول', 'The Same-Origin Policy first'), [
      p(
        "الـ **origin** = scheme + host + port. `https://app.example.com` و `https://api.example.com` origins مختلفة. الـ SOP بتمنع JavaScript في origin إنه **يقرا** responses من origin تاني. لكن خلي بالك: الـ SOP مابتمنعش **الإرسال**. أي صفحة تقدر تعمل `<form method=POST action=\"https://bank.com/transfer\">` وتبعتها — والـ browser هيبعت الـ cookies بتاعة bank.com معاها. ده أساس الـ CSRF.",
        "An **origin** = scheme + host + port. `https://app.example.com` and `https://api.example.com` are different origins. The SOP stops JavaScript in one origin from **reading** responses from another. But note: the SOP does not stop **sending**. Any page can submit `<form method=POST action=\"https://bank.com/transfer\">` — and the browser attaches bank.com's cookies. That is the basis of CSRF.",
      ),
      table(
        ['', 'CSRF', 'CORS'],
        [t('هو إيه', 'What it is'), t('**هجمة**', 'An **attack**'), t('**آلية** في الـ browser بتخفف الـ SOP بشكل مُتحكم فيه', 'A browser **mechanism** that relaxes the SOP in a controlled way')],
        [t('مين بيعمله', 'Who does it'), t('موقع خبيث بيستغل cookies اليوزر', 'A malicious site abusing the user\'s cookies'), t('السيرفر بتاعك بيعلن مين مسموحله يقرا', 'Your server declares who may read responses')],
        [t('العلاقة', 'Relationship'), t('CORS مش حماية من CSRF', 'CORS is not CSRF protection'), t('CORS غلط ممكن يعمل ثغرة أسوأ من CSRF', 'A bad CORS config can create something worse than CSRF')],
      ),
    ]),
    sec('csrf', t('هجمة الـ CSRF', 'The CSRF attack'), [
      diagram(`
        sequenceDiagram
          participant V as Victim Browser
          participant B as bank.example
          participant E as evil.example
          V->>B: login, receives session cookie
          V->>E: visits evil page later
          E->>V: hidden auto-submitting form to bank.example/transfer
          V->>B: POST /transfer to=attacker amount=5000 + session cookie auto-attached
          B->>B: valid session, executes transfer
      `),
      code('html', `
        <!-- evil.example/cats.html -->
        <form id="f" method="POST" action="https://bank.example/transfer">
          <input type="hidden" name="to" value="attacker">
          <input type="hidden" name="amount" value="5000">
        </form>
        <script>document.getElementById('f').submit()</script>
      `),
      p(
        "المهاجم مش بيشوف الـ response ومش بيعرف الـ cookie، بس مش محتاج: العملية حصلت. أي **state-changing** request بيعتمد على cookies (أو Basic auth أو client certs) معرض. الـ APIs اللي بتستخدم `Authorization: Bearer` header من JavaScript مش معرضة للـ CSRF الكلاسيكي، لأن الـ browser مابيحطش الـ header ده لوحده.",
        "The attacker neither sees the response nor learns the cookie, but does not need to: the action happened. Any **state-changing** request authenticated by cookies (or Basic auth or client certs) is exposed. APIs using an `Authorization: Bearer` header set by JavaScript are not vulnerable to classic CSRF, because the browser never adds that header on its own.",
      ),
    ]),
    sec('csrf-defence', t('الحماية من الـ CSRF', 'Defending against CSRF'), [
      ol(
        ["**GET مايغيرش حاجة أبداً.** `GET /logout` أو `GET /delete?id=5` ممكن يتعمل trigger بـ `<img src>`.", "**GET never changes state.** `GET /logout` or `GET /delete?id=5` can be triggered by `<img src>`."],
        ["**`SameSite=Lax` (أو Strict) على الـ session cookie.** الـ browser مش هيبعت الـ cookie مع POST جاي من site تاني. الـ Chrome بيعتبر Lax default، بس حدده صريح.", "**`SameSite=Lax` (or Strict) on the session cookie.** The browser will not send it with a cross-site POST. Chrome defaults to Lax, but set it explicitly."],
        ["**CSRF token (synchronizer أو double-submit)** للـ forms، خصوصاً لو عندك subdomains (الـ SameSite بيتعامل مع `a.example.com` و `b.example.com` كـ same-site).", "**A CSRF token (synchronizer or double-submit)** for forms, especially with subdomains (SameSite treats `a.example.com` and `b.example.com` as same-site)."],
        ["**Fetch Metadata / Origin check**: ارفض الـ unsafe methods لو `Sec-Fetch-Site: cross-site` أو `Origin` مش في الـ allow-list.", "**Fetch Metadata / Origin check**: reject unsafe methods when `Sec-Fetch-Site: cross-site` or `Origin` is not allow-listed."],
      ),
      code('typescript', `
        // Express: Fetch-Metadata based protection (no token plumbing needed)
        const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
        const TRUSTED = new Set(['https://app.example.com']);

        app.use((req, res, next) => {
          if (SAFE.has(req.method)) return next();
          const site = req.get('Sec-Fetch-Site');                 // same-origin | same-site | cross-site | none
          if (site === 'same-origin' || site === 'none') return next();
          const origin = req.get('Origin');
          if (origin && TRUSTED.has(origin)) return next();
          return res.status(403).json({ title: 'Cross-site request blocked' });
        });
      `, {
        notes: [
          [7, '`none` = اليوزر كتب الـ URL أو bookmark.', '`none` = the user typed the URL or used a bookmark.'],
          [9, 'fallback للـ browsers القديمة اللي مابتبعتش Sec-Fetch-*: نعتمد على الـ Origin.', 'Fallback for older browsers without Sec-Fetch-*: rely on Origin.'],
        ],
      }),
      code('php', `
        // Laravel: the web middleware group includes CSRF verification automatically
        // Blade form:
        <form method="POST" action="/profile">
            @csrf                       {{-- hidden _token field --}}
            @method('PUT')
        </form>

        // SPA with Sanctum: first GET /sanctum/csrf-cookie, then Axios/Angular send X-XSRF-TOKEN automatically
        // bootstrap/app.php (Laravel 11+) — exclude webhooks that use signatures instead
        ->withMiddleware(function (Middleware $m) {
            $m->validateCsrfTokens(except: ['stripe/webhook']);
        })
      `),
      tip(
        "Angular `HttpClient` بيقرا cookie اسمها `XSRF-TOKEN` ويبعتها في header `X-XSRF-TOKEN` أوتوماتيك للـ requests الـ same-origin — ده الـ double-submit pattern، و Laravel Sanctum بيستخدم نفس الأسماء.",
        "Angular `HttpClient` reads a cookie named `XSRF-TOKEN` and sends it as an `X-XSRF-TOKEN` header automatically for same-origin requests — the double-submit pattern, using the same names as Laravel Sanctum.",
      ),
    ]),
    sec('cors', t('الـ CORS بيشتغل إزاي', 'How CORS works'), [
      p(
        "لو الـ frontend على `app.example.com` بيعمل `fetch` لـ `api.example.com`، الـ browser هيبعت الـ request لكن **مش هيسيب الـ JS يقرا الـ response** غير لو السيرفر رد بـ `Access-Control-Allow-Origin: https://app.example.com`. ولو الـ request مش \"simple\" (method زي PUT/DELETE، أو `Content-Type: application/json`، أو header زي `Authorization`)، الـ browser بيبعت الأول **preflight** `OPTIONS` يسأل.",
        "If the frontend on `app.example.com` `fetch`es `api.example.com`, the browser sends the request but **does not let JS read the response** unless the server replies with `Access-Control-Allow-Origin: https://app.example.com`. If the request is not \"simple\" (methods like PUT/DELETE, `Content-Type: application/json`, or headers like `Authorization`), the browser first sends a **preflight** `OPTIONS`.",
      ),
      diagram(`
        sequenceDiagram
          participant B as Browser on app.example.com
          participant A as api.example.com
          B->>A: OPTIONS /orders  Origin, Access-Control-Request-Method PUT, Access-Control-Request-Headers authorization, content-type
          A->>B: 204  Allow-Origin app.example.com, Allow-Methods GET POST PUT, Allow-Headers authorization content-type, Max-Age 600
          B->>A: PUT /orders/7 with JSON body
          A->>B: 200  Access-Control-Allow-Origin app.example.com
          B->>B: JS may read the response
      `),
      code('typescript', `
        import cors from 'cors';
        const ALLOWED = ['https://app.example.com', 'https://admin.example.com'];

        app.use(cors({
          origin(origin, cb) {
            if (!origin || ALLOWED.includes(origin)) return cb(null, origin ?? true);
            cb(null, false);                                  // no CORS headers → browser blocks reading
          },
          credentials: true,                                  // allow cookies
          methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
          allowedHeaders: ['Content-Type', 'Authorization', 'X-XSRF-TOKEN'],
          maxAge: 600,                                        // cache preflight 10 minutes
        }));
      `, {
        notes: [
          [6, 'exact match من allow-list. ماتستخدمش `endsWith(\'example.com\')` — `evilexample.com` هيعدي.', 'Exact match from an allow-list. Never `endsWith(\'example.com\')` — `evilexample.com` would pass.'],
          [8, 'مع `credentials`، الـ browser بيرفض `Allow-Origin: *`؛ لازم origin محدد + `Vary: Origin` (الـ library بتضيفه).', 'With credentials, browsers reject `Allow-Origin: *`; a specific origin plus `Vary: Origin` is required (the library adds it).'],
        ],
      }),
      code('php', `
        // Laravel: config/cors.php (publish with: php artisan config:publish cors)
        return [
            'paths' => ['api/*', 'sanctum/csrf-cookie'],
            'allowed_methods' => ['*'],
            'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:4200')],
            'allowed_headers' => ['*'],
            'supports_credentials' => true,
            'max_age' => 600,
        ];
      `),
    ]),
    sec('cors-mistakes', t('أخطاء الـ CORS الخطيرة', 'Dangerous CORS mistakes'), [
      mistake(
        "Reflect أي Origin: `res.set('Access-Control-Allow-Origin', req.headers.origin)` مع `Allow-Credentials: true`. كده أي موقع في الدنيا يقدر يقرا بيانات اليوزر المسجل دخول — أسوأ من CSRF لأنه بيقرا كمان.",
        "Reflecting any Origin: `res.set('Access-Control-Allow-Origin', req.headers.origin)` with `Allow-Credentials: true`. Now any website can read the logged-in user's data — worse than CSRF because it reads too.",
      ),
      mistake(
        "السماح بـ `Origin: null` في الـ allow-list. الـ sandboxed iframes والـ `file://` بيبعتوا `null`، والمهاجم يقدر يعمله بسهولة.",
        "Allow-listing `Origin: null`. Sandboxed iframes and `file://` send `null`, and attackers can produce it easily.",
      ),
      warn(
        "الـ CORS بيحمي **الـ browsers** بس. `curl` و Postman و السيرفرات مابيهتموش بيه. هو مش authentication ولا authorization، ومش بيمنع الـ request من إنه يوصل للسيرفر ويتنفذ.",
        "CORS protects **browsers** only. `curl`, Postman and servers ignore it. It is neither authentication nor authorization, and it does not stop a request from reaching and executing on the server.",
      ),
      ul(
        ["إيرور \"CORS\" في الـ console وانت شغال local؟ الحل الأنضف غالباً **dev proxy** (Vite `server.proxy` أو Angular `proxy.conf.json`) فيبقى الكل same-origin.", "A \"CORS\" error in the console during local dev? The cleanest fix is often a **dev proxy** (Vite `server.proxy` or Angular `proxy.conf.json`) so everything is same-origin."],
        ["لو الـ 500 error بيرجع من غير CORS headers، الـ browser هيقول CORS error وهو في الحقيقة crash. بص على الـ Network tab والـ server logs.", "If a 500 response lacks CORS headers, the browser reports a CORS error when it is really a crash. Check the Network tab and server logs."],
      ),
      best(
        "أبسط وأأمن architecture: الـ frontend والـ API على نفس الـ origin (reverse proxy: `/` للـ SPA و `/api` للـ backend). كده مفيش CORS خالص، والـ cookies `SameSite=Strict` تشتغل.",
        "The simplest and safest architecture: frontend and API on the same origin (a reverse proxy serving `/` for the SPA and `/api` for the backend). No CORS at all, and `SameSite=Strict` cookies just work.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الـ CORS بيحمي من الـ CSRF؟', 'Does CORS protect against CSRF?'),
      options: [
        t('أيوه دايماً', 'Yes, always'),
        t('لأ، الـ CORS بيتحكم في قراية الـ responses، والـ form POST بيتبعت عادي', 'No, CORS governs reading responses; a form POST is still sent'),
        t('أيوه لو `credentials: true`', 'Yes with `credentials: true`'),
        t('أيوه في Chrome بس', 'Only in Chrome'),
      ],
      answer: 1,
      explanation: t('الـ simple requests بتتبعت من غير preflight وبتتنفذ على السيرفر.', 'Simple requests are sent without preflight and execute on the server.'),
      difficulty: 'intermediate',
    },
    {
      q: t('امتى الـ browser بيبعت preflight؟', 'When does the browser send a preflight?'),
      options: [
        t('مع كل request', 'With every request'),
        t('مع requests مش simple: PUT/DELETE، JSON content-type، أو custom headers', 'With non-simple requests: PUT/DELETE, JSON content type, or custom headers'),
        t('مع GET بس', 'Only with GET'),
        t('لما الـ cookie تخلص', 'When the cookie expires'),
      ],
      answer: 1,
      explanation: t('الـ preflight بيسأل السيرفر قبل ما يبعت request ممكن يكون له side effects مش متوقعة.', 'The preflight asks permission before sending a request that may have unexpected side effects.'),
      difficulty: 'intermediate',
    },
    {
      q: t('API بتستخدم `Authorization: Bearer` من localStorage... معرضة لـ CSRF كلاسيكي؟', 'An API using `Authorization: Bearer` from localStorage... vulnerable to classic CSRF?'),
      options: [t('أيوه', 'Yes'), t('لأ، الـ browser مابيضيفش الـ header ده لوحده — لكن الـ XSS بقى أخطر', 'No, the browser never adds that header itself — but XSS becomes more dangerous'), t('أيوه لو GET', 'Yes for GET'), t('بيعتمد على CORS', 'Depends on CORS')],
      answer: 1,
      explanation: t('trade-off: الـ cookies معرضة لـ CSRF، والـ localStorage معرض لسرقة بالـ XSS.', 'Trade-off: cookies face CSRF; localStorage tokens face theft via XSS.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('صلّح CORS config خطير', 'Fix a dangerous CORS config'),
      difficulty: 'intermediate',
      requirements: [
        t('الكود الحالي: `app.use(cors({ origin: true, credentials: true }))`.', 'Current code: `app.use(cors({ origin: true, credentials: true }))`.'),
        t('اسمح لـ `https://app.example.com` في production و `http://localhost:5173` في dev بس.', 'Allow only `https://app.example.com` in production and `http://localhost:5173` in dev.'),
        t('ضيف حماية CSRF للـ cookie-based endpoints.', 'Add CSRF protection for cookie-based endpoints.'),
      ],
      hints: [t('`origin: true` بيعمل reflect لأي origin.', '`origin: true` reflects any origin.')],
      solution: {
        lang: 'typescript',
        code: `const ALLOWED = process.env.NODE_ENV === 'production'
  ? ['https://app.example.com']
  : ['http://localhost:5173'];

app.use(cors({
  origin: (o, cb) => cb(null, !o || ALLOWED.includes(o) ? o ?? true : false),
  credentials: true,
}));

app.use(session({ /* ... */ cookie: { httpOnly: true, secure: true, sameSite: 'lax' } }));

app.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const site = req.get('Sec-Fetch-Site');
  const origin = req.get('Origin');
  if (site === 'same-origin' || (origin && ALLOWED.includes(origin))) return next();
  res.status(403).end();
});`,
      },
      explanation: t('allow-list صريحة + SameSite + فحص الـ Origin على الـ unsafe methods.', 'An explicit allow-list + SameSite + Origin check on unsafe methods.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين CSRF و CORS.', 'Explain the difference between CSRF and CORS.'),
      a: t(
        "الـ CSRF هجمة: موقع تاني بيخلي الـ browser يبعت request للـ API بتاعك والـ cookies بتتبعت أوتوماتيك، فالعملية تتنفذ باسم اليوزر. الـ CORS آلية بتخلي السيرفر يسمح لـ origins معينة إنها **تقرا** الـ responses. الـ CORS مش بيمنع الـ CSRF لأن الـ simple requests بتتنفذ قبل أي check. الحماية من CSRF: SameSite cookies، CSRF tokens، Origin/Sec-Fetch-Site checks.",
        "CSRF is an attack: another site makes the browser send a request to your API with cookies attached automatically, so the action runs as the user. CORS is a mechanism letting the server permit specific origins to **read** responses. CORS does not prevent CSRF because simple requests execute before any check. CSRF defences: SameSite cookies, CSRF tokens, Origin/Sec-Fetch-Site checks.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الـ frontend بيقول CORS error على endpoint واحد بس. هتعمل debug إزاي؟', 'The frontend shows a CORS error on one endpoint only. How do you debug it?'),
      a: t(
        "أفتح Network tab: هل الـ preflight OPTIONS رجع 2xx بالـ headers الصح؟ ساعات الـ route مالوش OPTIONS handler أو auth middleware بيرفض الـ OPTIONS بـ 401. هل الـ request الأصلي رجع 500 من غير CORS headers (error handler بيتنفذ قبل الـ cors middleware)؟ هل في header جديد مش في `allowedHeaders`؟ هل `credentials` مع `*`؟ وأتأكد من الـ server logs.",
        "Open the Network tab: did the OPTIONS preflight return 2xx with the right headers? Sometimes the route lacks an OPTIONS handler or auth middleware rejects OPTIONS with 401. Did the actual request return a 500 without CORS headers (an error handler running before the cors middleware)? Is a new header missing from `allowedHeaders`? Is `credentials` combined with `*`? Then check server logs.",
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['security-sessions-cookies', 'security-xss', 'security-oauth2-pkce', 'security-owasp-top10', 'http', 'express', 'laravel'],
  realWorld: [
    t('ثغرة CSRF في Netflix (2006) كانت بتسمح تغيير عنوان الشحن وإضافة أفلام لـ queue اليوزر.', 'A 2006 Netflix CSRF flaw allowed changing shipping addresses and adding movies to a user\'s queue.'),
    t('Bug bounty programs بتدفع كتير على CORS misconfigurations بتعمل reflect للـ Origin مع credentials.', 'Bug bounty programs pay well for CORS misconfigurations reflecting Origin with credentials.'),
  ],
};
export default lesson;
