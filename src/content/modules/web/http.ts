import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const httpLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 3
  {
    id: 'web-http-request-response',
    title: t('HTTP: الـ Request والـ Response والـ Methods والـ Status Codes', 'HTTP: Requests, Responses, Methods and Status Codes'),
    summary: t(
      'تشريح رسالة HTTP، الـ methods ومعناها (safe و idempotent)، وعائلات الـ status codes وإمتى تستخدم كل كود.',
      'The anatomy of an HTTP message, what each method means (safe and idempotent), and the status code families with when to use each.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['web-internet-and-www'],
    objectives: [
      t('تقرا وتكتب HTTP request و response كاملين بالشكل الخام', 'Read and write a full raw HTTP request and response'),
      t('تختار الـ method الصح وتفهم safe و idempotent', 'Choose the right method and understand safe vs idempotent'),
      t('تحفظ أهم الـ status codes وتفرق بين 401 و 403، و 301 و 302', 'Know the key status codes and tell 401 from 403, and 301 from 302'),
      t('تجرب requests بـ curl و DevTools', 'Experiment with requests using curl and DevTools'),
    ],
    sections: [
      sec('what', t('يعني إيه HTTP؟', 'What is HTTP?'), [
        p(
          "الـ **HTTP** (HyperText Transfer Protocol) هو لغة الكلام بين المتصفح والسيرفر. هو بروتوكول **text-based** (في HTTP/1.1)، **stateless** (كل request مستقل ومش فاكر اللي قبله)، وماشي بنظام request ← response. فكر فيه زي ورقة طلب في مطعم: فيها نوع الطلب، شوية تفاصيل، وممكن ملاحظات.",
          '**HTTP** (HyperText Transfer Protocol) is the language browsers and servers speak. It is **text-based** (in HTTP/1.1), **stateless** (each request stands alone and remembers nothing about previous ones), and strictly request → response. Think of it as an order slip in a restaurant: the type of order, some details, and optional notes.',
        ),
        diagram(t(`
          flowchart LR
            subgraph REQ["Request"]
              RL["Request line: METHOD path version"]
              RH["Headers: key: value"]
              RB["Body اختياري"]
            end
            subgraph RES["Response"]
              SL["Status line: version code reason"]
              SH["Headers"]
              SB["Body: HTML/JSON/صورة"]
            end
            REQ -->|"عبر TCP/TLS"| RES
        `, `
          flowchart LR
            subgraph REQ["Request"]
              RL["Request line: METHOD path version"]
              RH["Headers: key: value"]
              RB["Optional body"]
            end
            subgraph RES["Response"]
              SL["Status line: version code reason"]
              SH["Headers"]
              SB["Body: HTML/JSON/image"]
            end
            REQ -->|"over TCP/TLS"| RES
        `)),
        code('http', `
          POST /api/orders HTTP/1.1
          Host: shop.example.com
          Content-Type: application/json
          Authorization: Bearer eyJhbGciOi...
          Content-Length: 41

          {"productId": 7, "quantity": 2}
        `, {
          title: t('Request كامل', 'A full request'),
          notes: [
            [1, 'الـ method والـ path والإصدار.', 'Method, path and version.'],
            [3, 'بيقول للسيرفر إن الـ body ده JSON.', 'Tells the server the body is JSON.'],
            [4, 'بيانات الـ authentication (token).', 'Authentication credentials (a token).'],
            [6, 'السطر الفاضي ده إجباري: بيفصل الـ headers عن الـ body.', 'This blank line is mandatory: it separates headers from body.'],
          ],
        }),
        code('http', `
          HTTP/1.1 201 Created
          Content-Type: application/json
          Location: /api/orders/981

          {"id": 981, "status": "pending", "total": 460}
        `, {
          title: t('الـ Response', 'The response'),
          notes: [
            [1, '201 معناها إن resource جديد اتعمل.', '201 means a new resource was created.'],
            [3, '`Location` بيقول الـ URL بتاع الـ resource الجديد.', '`Location` points to the newly created resource.'],
          ],
        }),
        version(
          "HTTP/2 (2015) و HTTP/3 (2022) مبيبعتوش text بالشكل ده على الشبكة — بيستخدموا binary frames، و multiplexing (requests كتير على connection واحد)، و HTTP/3 شغال على QUIC فوق UDP. لكن المعنى (methods, headers, status) هو هو، وDevTools بيعرضهولك بنفس الشكل.",
          'HTTP/2 (2015) and HTTP/3 (2022) do not send this text form on the wire — they use binary frames and multiplexing (many requests over one connection), and HTTP/3 runs on QUIC over UDP. The semantics (methods, headers, status) are unchanged, and DevTools shows them the same way.',
        ),
      ]),
      sec('methods', t('الـ HTTP Methods', 'HTTP methods'), [
        p(
          "الـ method بتقول للسيرفر *نيتك* إيه. فيه خاصيتين مهمين جداً: **Safe** يعني الـ request مش بيغير حاجة على السيرفر (قراءة بس). **Idempotent** يعني لو بعته مرة أو عشر مرات النتيجة النهائية على السيرفر واحدة — ودي مهمة عشان المتصفح والـ proxies يقدروا يعيدوا الـ request لو الشبكة فصلت.",
          'The method states your *intent*. Two properties matter a lot: **Safe** means the request does not change server state (read-only). **Idempotent** means sending it once or ten times leaves the server in the same final state — which matters because browsers and proxies may retry such requests after network failures.',
        ),
        table(
          ['Method', t('الاستخدام', 'Use'), 'Safe', 'Idempotent', t('ليه body؟', 'Body?')],
          ['GET', t('قراءة resource', 'Read a resource'), '✔', '✔', t('لأ', 'No')],
          ['POST', t('إنشاء / أكشن', 'Create / trigger an action'), '✘', '✘', t('أيوه', 'Yes')],
          ['PUT', t('استبدال resource كامل', 'Replace a resource entirely'), '✘', '✔', t('أيوه', 'Yes')],
          ['PATCH', t('تعديل جزئي', 'Partial update'), '✘', t('مش مضمون', 'Not guaranteed'), t('أيوه', 'Yes')],
          ['DELETE', t('حذف', 'Delete'), '✘', '✔', t('عادة لأ', 'Usually no')],
          ['HEAD', t('زي GET من غير body', 'GET without the body'), '✔', '✔', t('لأ', 'No')],
          ['OPTIONS', t('إيه المسموح؟ (CORS preflight)', 'What is allowed? (CORS preflight)'), '✔', '✔', t('لأ', 'No')],
        ),
        code('bash', `
          curl -i https://api.example.com/products/7
          curl -i -X POST https://api.example.com/products \\
               -H "Content-Type: application/json" \\
               -d '{"name":"Koshary Box","price":65}'
          curl -I https://example.com
        `, {
          notes: [
            [1, '`-i` بيوريك الـ headers بتاعة الـ response كمان.', '`-i` also prints the response headers.'],
            ['2-4', 'POST مع JSON body. الـ `\\` بتكمل الأمر في السطر اللي بعده.', 'A POST with a JSON body. The trailing `\\` continues the command.'],
            [5, '`-I` بيعمل HEAD request: headers بس.', '`-I` sends a HEAD request: headers only.'],
          ],
        }),
        mistake(
          "تعمل حذف أو تعديل بـ GET، زي `GET /delete-user?id=5`. الـ crawlers والـ prefetch في المتصفح بيعملوا GET لوحدهم — ممكن تلاقي الداتا بتتمسح من غير ما حد يدوس حاجة!",
          'Deleting or changing data via GET, like `GET /delete-user?id=5`. Crawlers and browser prefetching issue GETs on their own — data may get wiped without anyone clicking anything!',
        ),
      ]),
      sec('status-codes', t('الـ Status Codes', 'Status codes'), [
        p(
          "الـ status code رقم من 3 خانات، أول رقم بيحدد العيلة. القاعدة السهلة: **2xx** تمام، **3xx** روح حتة تانية، **4xx** إنت (الـ client) غلطت، **5xx** إحنا (السيرفر) غلطنا.",
          'A status code is a three-digit number whose first digit names the family. Easy rule: **2xx** fine, **3xx** go elsewhere, **4xx** you (the client) made a mistake, **5xx** we (the server) made a mistake.',
        ),
        table(
          ['Code', t('المعنى', 'Meaning'), t('إمتى', 'When')],
          ['200 OK', t('نجح', 'Success'), t('GET رجع data', 'A GET returned data')],
          ['201 Created', t('اتعمل resource جديد', 'Resource created'), t('بعد POST ناجح', 'After a successful POST')],
          ['204 No Content', t('نجح ومفيش body', 'Success, no body'), t('بعد DELETE', 'After a DELETE')],
          ['301 Moved Permanently', t('اتنقل للأبد', 'Moved permanently'), t('غيرت الدومين؛ المتصفح ومحركات البحث بيخزنوه', 'Domain change; cached by browsers and search engines')],
          ['302 / 307', t('تحويل مؤقت', 'Temporary redirect'), t('بعد login. الـ 307 بيحافظ على الـ method', 'After login. 307 preserves the method')],
          ['304 Not Modified', t('النسخة اللي عندك لسه سليمة', 'Your cached copy is still valid'), t('مع ETag / If-None-Match', 'With ETag / If-None-Match')],
          ['400 Bad Request', t('الطلب نفسه بايظ', 'Malformed request'), t('JSON غلط', 'Invalid JSON')],
          ['401 Unauthorized', t('مش عارفين إنت مين', 'Not authenticated'), t('مفيش token أو منتهي', 'Missing or expired token')],
          ['403 Forbidden', t('عارفينك بس ممنوع', 'Authenticated but not allowed'), t('user عادي بيحاول يدخل admin', 'A normal user hitting an admin route')],
          ['404 Not Found', t('مش موجود', 'Not found'), t('ID مش موجود', 'Unknown ID')],
          ['409 Conflict', t('تعارض مع الحالة الحالية', 'Conflicts with current state'), t('إيميل متسجل قبل كده', 'Email already registered')],
          ['422 Unprocessable Content', t('الشكل سليم بس الداتا مش valid', 'Well-formed but semantically invalid'), t('validation errors (Laravel بيستخدمه)', 'Validation errors (Laravel uses it)')],
          ['429 Too Many Requests', t('rate limit', 'Rate limited'), t('مع `Retry-After`', 'With `Retry-After`')],
          ['500 Internal Server Error', t('exception في السيرفر', 'Unhandled server exception'), t('bug', 'A bug')],
          ['502 / 503 / 504', t('مشكلة gateway / الخدمة واقعة / timeout', 'Bad gateway / unavailable / timeout'), t('Nginx مش لاقي الـ app', 'Nginx cannot reach the app')],
        ),
        tip(
          "طريقة تفتكر بيها 401 vs 403: الـ 401 = \"إنت مين؟\" (authentication)، الـ 403 = \"عارفك، بس لأ\" (authorization).",
          'Remember 401 vs 403: 401 = "who are you?" (authentication); 403 = "I know who you are, and no" (authorization).',
        ),
        mistake(
          "ترجع `200 OK` مع `{ \"error\": \"not found\" }`. كده الـ caches والـ monitoring والـ `fetch` كلهم هيفتكروا إن كل حاجة تمام. خلي الـ status code يقول الحقيقة.",
          'Returning `200 OK` with `{ "error": "not found" }`. Caches, monitoring and `fetch` will all believe everything succeeded. Make the status code tell the truth.',
        ),
      ]),
      sec('fetch-status', t('الـ status codes في كود الـ frontend', 'Status codes in frontend code'), [
        p(
          "خلي بالك من نقطة بتوقع ناس كتير: `fetch` **مش** بيعمل reject لما السيرفر يرجع 404 أو 500 — بيعمل reject بس لو الشبكة نفسها فشلت. لازم تتشيك على `res.ok` (اللي بتبقى `true` لو الكود بين 200 و299).",
          'A classic trap: `fetch` does **not** reject on a 404 or 500 — it only rejects when the network itself fails. You must check `res.ok` (true for status 200–299).',
        ),
        code('javascript', `
          async function getProduct(id) {
            const res = await fetch('/api/products/' + id);
            if (!res.ok) {
              throw new Error('HTTP ' + res.status + ' ' + res.statusText);
            }
            return res.json();
          }

          getProduct(999).catch(err => console.log(err.message));
        `, {
          notes: [
            [2, 'لو المنتج مش موجود، الـ promise هتعمل resolve عادي بـ status 404.', 'If the product is missing, the promise still resolves with status 404.'],
            [3, 'لازم نتشيك بنفسنا.', 'We must check it ourselves.'],
          ],
          output: 'HTTP 404 Not Found',
        }),
        best(
          "صمم الـ API بحيث الـ method والـ status code يوصفوا اللي حصل، والـ body يدي تفاصيل. هتتعمق في ده في [[http]] و [[api-design]].",
          'Design APIs so the method and status code describe what happened and the body adds detail. You will go deeper in [[http]] and [[api-design]].',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي method idempotent ومش safe؟', 'Which method is idempotent but not safe?'),
        options: [t('GET', 'GET'), t('POST', 'POST'), t('PUT', 'PUT'), t('HEAD', 'HEAD')],
        answer: 2,
        explanation: t('PUT بيغير الحالة (مش safe) بس تكراره بنفس الـ body بيدي نفس النتيجة (idempotent).', 'PUT changes state (not safe) but repeating it with the same body yields the same result (idempotent).'),
        difficulty: 'intermediate',
      },
      {
        q: t('مستخدم عامل login بيحاول يفتح صفحة admin وهو مش admin. الكود المناسب؟', 'A logged-in non-admin requests an admin page. Proper status?'),
        options: [t('401', '401'), t('403', '403'), t('404', '404'), t('500', '500')],
        answer: 1,
        explanation: t('هو authenticated بس مش authorized → 403. (بعض الأنظمة بترجع 404 عشان تخبي وجود الـ resource.)', 'Authenticated but not authorized → 403. (Some systems return 404 to hide the resource\'s existence.)'),
        difficulty: 'beginner',
      },
      {
        q: t('`fetch` بيعمل reject إمتى؟', 'When does `fetch` reject?'),
        options: [t('أي status غير 200', 'Any non-200 status'), t('على 4xx و 5xx', 'On 4xx and 5xx'), t('لما الشبكة تفشل أو الـ request يتلغي', 'On network failure or abort'), t('مبيعملش reject أبداً', 'Never')],
        answer: 2,
        explanation: t('الـ HTTP errors بترجع response عادي؛ لازم تتشيك على `res.ok`.', 'HTTP errors yield a normal response; check `res.ok`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي بيفصل الـ headers عن الـ body في HTTP/1.1؟', 'What separates headers from the body in HTTP/1.1?'),
        options: [t('سطر فاضي', 'A blank line'), t('علامة ;', 'A semicolon'), t('header اسمه Body', 'A header named Body'), t('ولا حاجة', 'Nothing')],
        answer: 0,
        explanation: t('سطر فاضي (CRLF CRLF) بيعلن نهاية الـ headers.', 'An empty line (CRLF CRLF) marks the end of the headers.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('اختار الـ method والـ status', 'Pick the method and status'),
        difficulty: 'beginner',
        requirements: [
          t('لكل عملية من دول اكتب method + path + status code للنجاح وكود لحالة فشل منطقية: عرض منتجات، إضافة منتج، تعديل سعر منتج، حذف منتج، تسجيل إيميل موجود قبل كده.', 'For each operation, write method + path + success status and a sensible failure status: list products, add a product, change a product price, delete a product, register an already-used email.'),
        ],
        hints: [t('التعديل الجزئي غير الاستبدال الكامل.', 'A partial update differs from a full replacement.')],
        expected: t('5 أسطر بالشكل `METHOD /path → success / failure`.', 'Five lines in the form `METHOD /path → success / failure`.'),
        solution: {
          lang: 'text',
          code: `GET    /api/products            → 200 OK          / 500 (server bug)
POST   /api/products            → 201 Created     / 422 (validation failed)
PATCH  /api/products/7          → 200 OK          / 404 (no product 7)
DELETE /api/products/7          → 204 No Content  / 403 (not an admin)
POST   /api/users               → 201 Created     / 409 Conflict (email exists)`,
        },
        explanation: t(
          'PATCH لأننا بنغير حقل واحد. الـ 409 للتعارض مع حالة موجودة، و 422 لما الداتا نفسها مش valid.',
          'PATCH because we change one field. 409 signals a conflict with existing state; 422 signals invalid data.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين PUT و PATCH؟ وإيه معنى idempotent؟', 'PUT vs PATCH? What does idempotent mean?'),
        a: t(
          'الـ PUT بيبعت التمثيل الكامل للـ resource ويستبدله، فتكراره بيدي نفس الحالة (idempotent). الـ PATCH بيبعت تغييرات جزئية؛ ممكن يبقى idempotent (`{price: 50}`) أو لأ (`{op: "increment"}`). الـ idempotent يعني تأثير N requests زي تأثير request واحد.',
          'PUT sends the full representation and replaces the resource, so repeats yield the same state (idempotent). PATCH sends a partial change; it may be idempotent (`{price: 50}`) or not (`{op: "increment"}`). Idempotent means N identical requests have the same effect as one.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تخلي POST آمن لإعادة المحاولة في عمليات الدفع؟', 'How would you make a payment POST safe to retry?')],
        mistakes: [t('إنك تقول إن idempotent يعني الـ response نفسه بيتكرر.', 'Saying idempotent means identical responses.')],
      },
      {
        q: t('الفرق بين 301 و 302 و 307 و 308؟', 'Differences between 301, 302, 307 and 308?'),
        a: t(
          '301 و 308 دائمين (المتصفح ومحركات البحث بيحدثوا الرابط ويخزنوه)، 302 و 307 مؤقتين. الـ 307 و 308 بيلزموا الـ client يحافظ على نفس الـ method والـ body، أما 301/302 تاريخياً المتصفحات بتحول POST لـ GET.',
          '301 and 308 are permanent (browsers and search engines update and cache them); 302 and 307 are temporary. 307 and 308 require the client to keep the same method and body, whereas with 301/302 browsers historically switch POST to GET.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['web-http-headers-cookies', 'http', 'api-design'],
    realWorld: [
      t('كل REST API بتعتمد على الـ methods والـ status codes دي عشان الـ clients يفهموا النتيجة.', 'Every REST API relies on these methods and status codes so clients can interpret results.'),
      t('الـ monitoring tools بتعد الـ 5xx عشان تعمل alerts.', 'Monitoring tools count 5xx responses to trigger alerts.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 4
  {
    id: 'web-http-headers-cookies',
    title: t('الـ Headers والـ Body والـ Cookies و HTTPS', 'Headers, Request Bodies, Cookies and HTTPS'),
    summary: t(
      'أهم الـ HTTP headers، أشكال الـ request body، إزاي الـ cookies بتحل مشكلة الـ statelessness، وإيه اللي HTTPS بيضيفه فعلاً.',
      'The most important HTTP headers, request body formats, how cookies solve statelessness, and what HTTPS actually adds.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['web-http-request-response'],
    objectives: [
      t('تعرف أهم request و response headers ودور كل واحد', 'Know the key request/response headers and their roles'),
      t('تفرق بين JSON و form-urlencoded و multipart', 'Distinguish JSON, form-urlencoded and multipart bodies'),
      t('تشرح الـ cookies وخصائصها الأمنية (HttpOnly, Secure, SameSite)', 'Explain cookies and their security attributes (HttpOnly, Secure, SameSite)'),
      t('تفهم HTTPS و TLS handshake على مستوى عالي', 'Understand HTTPS and the TLS handshake at a high level'),
    ],
    sections: [
      sec('headers', t('الـ Headers: الـ metadata بتاعة الرسالة', 'Headers: message metadata'), [
        p(
          "الـ headers هي سطور `Name: value` بتوصف الرسالة: نوع المحتوى، حجمه، اللغة، الـ caching، الـ authentication... أسماؤها case-insensitive. فكر فيها زي البيانات اللي على ظهر الطرد: مين المرسل، الوزن، \"قابل للكسر\".",
          'Headers are `Name: value` lines describing the message: content type, size, language, caching, authentication… Names are case-insensitive. Think of them as the label on a parcel: sender, weight, "fragile".',
        ),
        table(
          ['Header', t('الاتجاه', 'Direction'), t('وظيفته', 'Purpose')],
          ['Host', 'Request', t('أنهي موقع على السيرفر', 'Which site on the server')],
          ['User-Agent', 'Request', t('نوع المتصفح/الـ client', 'Client/browser identity')],
          ['Accept / Accept-Language', 'Request', t('content negotiation: عايز JSON؟ عربي؟', 'Content negotiation: JSON? Arabic?')],
          ['Authorization', 'Request', t('Bearer token أو Basic', 'Bearer token or Basic credentials')],
          ['Cookie', 'Request', t('الـ cookies المخزنة للدومين', 'Stored cookies for the domain')],
          ['Content-Type', t('الاتنين', 'Both'), t('نوع الـ body', 'Body media type')],
          ['Content-Length', t('الاتنين', 'Both'), t('حجم الـ body بالـ bytes', 'Body size in bytes')],
          ['Set-Cookie', 'Response', t('السيرفر بيطلب يخزن cookie', 'Server asks to store a cookie')],
          ['Cache-Control', 'Response', t('مين يخزن وقد إيه', 'Who may cache and for how long')],
          ['ETag', 'Response', t('بصمة للنسخة عشان 304', 'Version fingerprint for 304s')],
          ['Location', 'Response', t('مع redirects و 201', 'With redirects and 201')],
          ['Access-Control-Allow-Origin', 'Response', 'CORS'],
          ['Strict-Transport-Security', 'Response', t('إجبار HTTPS (HSTS)', 'Force HTTPS (HSTS)')],
        ),
        code('http', `
          HTTP/1.1 200 OK
          Content-Type: text/css; charset=utf-8
          Cache-Control: public, max-age=31536000, immutable
          ETag: "a1b2c3"
          Content-Encoding: br
        `, {
          notes: [
            [3, 'ملف CSS اسمه فيه hash (مثلاً `app.3f9a.css`) ينفع يتخزن سنة كاملة.', 'A hashed CSS file (e.g. `app.3f9a.css`) can be cached for a full year.'],
            [5, 'الـ body مضغوط بـ Brotli، والمتصفح هيفكه لوحده.', 'The body is Brotli-compressed; the browser decompresses it.'],
          ],
        }),
      ]),
      sec('body', t('الـ Request Body', 'The request body'), [
        p(
          "الـ GET عادة ملهوش body؛ الداتا بتتبعت في الـ query string. الـ POST/PUT/PATCH بيبعتوا body، والـ `Content-Type` هو اللي بيقول للسيرفر يقراه إزاي:",
          'GET usually has no body; data travels in the query string. POST/PUT/PATCH carry a body, and `Content-Type` tells the server how to parse it:',
        ),
        table(
          ['Content-Type', t('الشكل', 'Shape'), t('مين بيستخدمه', 'Typical use')],
          ['application/json', '{"name":"Mona","age":25}', t('APIs و fetch', 'APIs and fetch')],
          ['application/x-www-form-urlencoded', 'name=Mona&age=25', t('الـ HTML form الافتراضي', 'Default HTML form')],
          ['multipart/form-data', t('أجزاء مفصولة بـ boundary', 'Parts separated by a boundary'), t('رفع ملفات', 'File uploads')],
          ['text/plain', t('نص', 'Text'), t('نادر', 'Rare')],
        ),
        code('javascript', `
          // JSON body
          await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Mona', city: 'Alexandria' }),
          });

          // File upload: let the browser set the multipart boundary
          const fd = new FormData();
          fd.append('avatar', fileInput.files[0]);
          await fetch('/api/avatar', { method: 'POST', body: fd });
        `, {
          notes: [
            [4, 'لازم تقول إنه JSON وإلا السيرفر ممكن ميعرفش يقراه.', 'Declare JSON or the server may not parse it.'],
            [5, '`JSON.stringify` لأن الـ body لازم يبقى string.', '`JSON.stringify` because the body must be a string.'],
            [11, 'متحطش `Content-Type` بإيدك هنا — المتصفح بيضيف `multipart/form-data; boundary=...` صح.', 'Do not set `Content-Type` manually here — the browser adds `multipart/form-data; boundary=...` correctly.'],
          ],
        }),
        warn(
          "الـ query string بتظهر في الـ logs والـ history والـ Referer. متبعتش فيها passwords أو tokens أو بيانات شخصية.",
          'Query strings end up in logs, history and the Referer header. Never put passwords, tokens or personal data in them.',
        ),
      ]),
      sec('cookies', t('الـ Cookies: إزاي السيرفر يفتكرك', 'Cookies: how a server remembers you'), [
        p(
          "بما إن HTTP stateless، إزاي الموقع بيفتكر إنك عامل login؟ الحل: **cookies**. السيرفر بيبعت `Set-Cookie`، والمتصفح بيخزنها ويبعتها تلقائياً في header اسمه `Cookie` مع كل request لنفس الدومين. زي الكارت اللي بياخدوه منك في الجراج وبترجعه وإنت خارج.",
          'Since HTTP is stateless, how does a site remember you are logged in? **Cookies**. The server sends `Set-Cookie`; the browser stores it and automatically attaches it in a `Cookie` header on every request to that domain. Like the ticket a parking garage hands you and you return on the way out.',
        ),
        diagram(`
          sequenceDiagram
            participant B as Browser
            participant S as Server
            B->>S: POST /login (email, password)
            S-->>B: 200 OK + Set-Cookie sid=abc123, HttpOnly, Secure, SameSite=Lax
            Note over B: stores sid=abc123
            B->>S: GET /orders + Cookie: sid=abc123
            S-->>B: 200 OK (your orders)
        `),
        code('http', `
          Set-Cookie: sid=abc123; Path=/; Max-Age=86400; HttpOnly; Secure; SameSite=Lax
        `, {
          notes: [[1, 'كل attribute ليه وظيفة أمنية — شوف الجدول تحت.', 'Each attribute serves a security purpose — see the table below.']],
        }),
        table(
          ['Attribute', t('بيعمل إيه', 'What it does')],
          ['HttpOnly', t('JavaScript مش هيقدر يقراها (`document.cookie`) → حماية من سرقة الـ session بـ XSS', 'JavaScript cannot read it (`document.cookie`) → protects sessions from XSS theft')],
          ['Secure', t('تتبعت على HTTPS بس', 'Sent over HTTPS only')],
          ['SameSite=Lax/Strict/None', t('بتتحكم هل تتبعت مع requests جاية من مواقع تانية → حماية من CSRF', 'Controls sending on cross-site requests → CSRF protection')],
          ['Max-Age / Expires', t('مدة الصلاحية؛ من غيرهم تبقى session cookie وتتمسح لما المتصفح يتقفل', 'Lifetime; without them it is a session cookie deleted when the browser closes')],
          ['Domain / Path', t('نطاق الـ cookie', 'Scope of the cookie')],
        ),
        mistake(
          "تخزن الـ JWT في `localStorage` وتقول خلاص. أي XSS يقدر يقراه. الـ HttpOnly cookie أأمن ضد السرقة، بس محتاج حماية CSRF (SameSite أو token).",
          'Storing a JWT in `localStorage` and calling it done. Any XSS can read it. An HttpOnly cookie is safer against theft but needs CSRF protection (SameSite or a token).',
        ),
        info(
          "الـ cookies اتعملت للـ state على السيرفر، أما `localStorage` و`sessionStorage` تخزين في المتصفح بس ومبيتبعتوش مع الـ requests. هتشوف المقارنة كاملة في [[browser]].",
          'Cookies exist for server-side state; `localStorage` and `sessionStorage` are browser-only storage and are not sent with requests. See the full comparison in [[browser]].',
        ),
      ]),
      sec('https', t('HTTP vs HTTPS', 'HTTP vs HTTPS'), [
        p(
          "الـ HTTP العادي بيتبعت **plain text**: أي حد في النص (واي فاي الكافيه، الـ ISP) يقدر يقرا أو يعدل الرسالة. **HTTPS** = HTTP فوق **TLS**، واللي بيدي تلات حاجات:",
          'Plain HTTP travels as **plain text**: anyone in between (café Wi-Fi, the ISP) can read or modify it. **HTTPS** = HTTP over **TLS**, which provides three guarantees:',
        ),
        ul(
          ['**Encryption (السرية)**: محدش يقدر يقرا المحتوى.', '**Encryption (confidentiality)**: nobody can read the content.'],
          ['**Integrity (السلامة)**: محدش يقدر يعدل في السكة من غير ما يتكشف.', '**Integrity**: tampering in transit is detected.'],
          ['**Authentication (الهوية)**: الـ certificate بيثبت إنك بتكلم `bank.com` الحقيقي مش واحد بيقلده.', '**Authentication**: the certificate proves you are talking to the real `bank.com`, not an impostor.'],
        ),
        diagram(t(`
          sequenceDiagram
            participant C as المتصفح
            participant S as السيرفر
            C->>S: ClientHello: إصدارات TLS + ciphers + key share
            S-->>C: ServerHello + Certificate + key share
            Note over C: يتأكد من الـ certificate عن طريق CA موثوقة
            Note over C,S: الطرفين بيحسبوا نفس الـ session key
            C->>S: Finished - مشفر
            C->>S: GET / - مشفر بالكامل
        `, `
          sequenceDiagram
            participant C as Browser
            participant S as Server
            C->>S: ClientHello: TLS versions + ciphers + key share
            S-->>C: ServerHello + Certificate + key share
            Note over C: verifies certificate against trusted CAs
            Note over C,S: both derive the same session key
            C->>S: Finished - encrypted
            C->>S: GET / - fully encrypted
        `), t('TLS 1.3 handshake بياخد round trip واحد بس', 'A TLS 1.3 handshake takes a single round trip')),
        table(
          ['', 'HTTP', 'HTTPS'],
          ['Port', '80', '443'],
          [t('تشفير', 'Encryption'), t('لأ', 'No'), 'TLS'],
          [t('Certificate', 'Certificate'), t('مش محتاج', 'Not needed'), t('محتاج (Let\'s Encrypt ببلاش)', 'Required (free via Let\'s Encrypt)')],
          [t('Features حديثة', 'Modern features'), t('ممنوعة (Service Workers, geolocation, HTTP/2 في المتصفحات)', 'Blocked (Service Workers, geolocation, HTTP/2 in browsers)'), t('متاحة', 'Available')],
          ['SEO', t('علامة \"Not secure\"', '"Not secure" warning'), t('ranking signal إيجابي', 'Positive ranking signal')],
        ),
        best(
          "كل موقع لازم يبقى HTTPS، حتى لو static. حول كل HTTP لـ HTTPS بـ 301، وضيف `Strict-Transport-Security` عشان المتصفح ميحاولش HTTP تاني خالص.",
          'Every site should use HTTPS, even static ones. Redirect all HTTP to HTTPS with a 301, and add `Strict-Transport-Security` so the browser never tries HTTP again.',
        ),
        tip(
          "الـ HTTPS بيشفر الـ path والـ headers والـ body، لكن الـ IP واسم الدومين (عن طريق SNI) لسه ممكن يبان للشبكة.",
          'HTTPS encrypts the path, headers and body, but the IP and domain name (via SNI) may still be visible to the network.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي attribute بيمنع JavaScript من قراية الـ cookie؟', 'Which attribute prevents JavaScript from reading a cookie?'),
        options: [t('Secure', 'Secure'), t('HttpOnly', 'HttpOnly'), t('SameSite', 'SameSite'), t('Path', 'Path')],
        answer: 1,
        explanation: t('HttpOnly بيخفيها عن `document.cookie`.', 'HttpOnly hides it from `document.cookie`.'),
        difficulty: 'beginner',
      },
      {
        q: t('بترفع ملف بـ FormData. تعمل إيه مع Content-Type؟', 'Uploading a file with FormData — what about Content-Type?'),
        options: [t('تحطه `application/json`', 'Set it to `application/json`'), t('تحطه `multipart/form-data` بإيدك', 'Set `multipart/form-data` manually'), t('متحطوش؛ المتصفح بيضيفه مع الـ boundary', 'Leave it unset; the browser adds it with the boundary'), t('تحطه `text/plain`', 'Set it to `text/plain`')],
        answer: 2,
        explanation: t('لو حطيته بإيدك هتنسى الـ boundary والسيرفر مش هيقدر يقسم الأجزاء.', 'Setting it manually omits the boundary, so the server cannot split the parts.'),
        difficulty: 'intermediate',
      },
      {
        q: t('HTTPS بيضمن إيه؟', 'What does HTTPS guarantee?'),
        options: [t('إن الموقع مفيهوش bugs', 'The site has no bugs'), t('السرية والسلامة والتحقق من هوية السيرفر', 'Confidentiality, integrity and server authentication'), t('إن الموقع أسرع دايماً', 'The site is always faster'), t('إن الـ cookies متتسرقش أبداً', 'Cookies can never be stolen')],
        answer: 1,
        explanation: t('TLS بيحمي البيانات في الطريق؛ مش بيحمي من XSS أو bugs في الكود.', 'TLS protects data in transit; it does not protect against XSS or code bugs.'),
        difficulty: 'beginner',
      },
      {
        q: t('`Cache-Control: max-age=31536000, immutable` مناسب لـ؟', '`Cache-Control: max-age=31536000, immutable` suits what?'),
        options: [t('صفحة HTML الرئيسية', 'The main HTML page'), t('ملف static اسمه فيه hash', 'A static file with a hashed name'), t('API بتاعة رصيد البنك', 'A bank balance API'), t('صفحة login', 'A login page')],
        answer: 1,
        explanation: t('لو المحتوى اتغير الاسم هيتغير، فينفع نخزنه للأبد.', 'If content changes, the filename changes, so caching forever is safe.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اقرا الـ Set-Cookie وقيم أمانها', 'Audit Set-Cookie headers'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك الـ header ده: `Set-Cookie: session=xyz; Path=/`. حدد 3 مشاكل أمنية.', 'Given `Set-Cookie: session=xyz; Path=/`, identify three security problems.'),
          t('اكتب نسخة محسنة مع شرح كل attribute.', 'Write an improved version explaining each attribute.'),
        ],
        hints: [t('فكر في XSS و CSRF والشبكة.', 'Think about XSS, CSRF and the network.')],
        expected: t('header واحد فيه HttpOnly و Secure و SameSite ومدة صلاحية.', 'A single header with HttpOnly, Secure, SameSite and a lifetime.'),
        solution: {
          lang: 'http',
          code: `# Problems: readable by JS (XSS), sent over plain HTTP, sent on cross-site requests (CSRF)
Set-Cookie: __Host-session=xyz; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=7200`,
        },
        explanation: t(
          'HttpOnly ضد XSS، و Secure عشان HTTPS بس، و SameSite=Lax ضد CSRF، و Max-Age يحدد عمر الـ session. البادئة `__Host-` بتجبر المتصفح يرفض الـ cookie لو مش Secure أو فيها Domain.',
          'HttpOnly against XSS, Secure for HTTPS-only, SameSite=Lax against CSRF, and Max-Age bounds the session. The `__Host-` prefix makes the browser reject the cookie unless it is Secure and has no Domain.',
        ),
      },
    ],
    interview: [
      {
        q: t('إزاي الموقع بيفتكرك رغم إن HTTP stateless؟', 'How does a site remember you if HTTP is stateless?'),
        a: t(
          'عن طريق state بيتبعت مع كل request: إما session ID في cookie والسيرفر عنده الداتا في memory/Redis/DB، أو token (زي JWT) في cookie أو `Authorization` header وفيه الداتا موقعة. في الحالتين الـ request نفسه بيحمل اللي محتاجينه.',
          'By sending state with each request: either a session ID in a cookie with server-side data in memory/Redis/DB, or a token (e.g. a JWT) in a cookie or `Authorization` header carrying signed claims. Either way, each request carries what is needed.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('مميزات وعيوب الـ sessions مقابل JWT؟', 'Pros and cons of sessions vs JWTs?')],
      },
      {
        q: t('اشرح الـ TLS handshake باختصار.', 'Briefly explain the TLS handshake.'),
        a: t(
          'الـ client يبعت ClientHello فيه الـ ciphers المدعومة و key share. السيرفر يرد بـ ServerHello والـ certificate و key share. الـ client يتحقق من الـ certificate chain لحد CA موثوقة، وبعدين الطرفين يحسبوا shared secret بـ (EC)DHE ويشتقوا منه symmetric keys للتشفير. في TLS 1.3 ده بياخد 1-RTT.',
          'The client sends a ClientHello with supported ciphers and a key share. The server replies with ServerHello, its certificate and its key share. The client verifies the certificate chain up to a trusted CA, then both sides compute a shared secret via (EC)DHE and derive symmetric keys. TLS 1.3 completes this in one round trip.',
        ),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('إنك تقول إن البيانات كلها بتتشفر بالـ public key بتاع السيرفر.', 'Claiming all data is encrypted with the server\'s public key.')],
      },
    ],
    related: ['web-http-request-response', 'web-url-to-page', 'security', 'http', 'browser'],
    realWorld: [
      t('الـ session cookies في Laravel و Express بتستخدم HttpOnly و SameSite افتراضياً.', 'Session cookies in Laravel and Express default to HttpOnly and SameSite.'),
      t('الـ CDNs بتعتمد على `Cache-Control` و `ETag` عشان تخزن الملفات قريب من المستخدم.', 'CDNs rely on `Cache-Control` and `ETag` to cache files close to users.'),
    ],
  },
];
