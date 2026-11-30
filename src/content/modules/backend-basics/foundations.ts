import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ───────────────────────────── 1. What is backend
  {
    id: 'backend-basics-intro',
    title: t('يعني إيه Backend؟ والـ Client-Server', 'What Is the Backend? Client-Server Architecture'),
    summary: t(
      'الـ backend بيعمل إيه بالظبط، الفرق بينه وبين الـ frontend، ورحلة الـ request من الضغطة على الزرار لحد الـ database ورجوعها.',
      'What the backend actually does, how it differs from the frontend, and the journey of a request from a button click to the database and back.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    group: t('الأساسيات', 'Foundations'),
    prerequisites: ['web'],
    objectives: [
      t('تعرف مسؤوليات الـ backend اللي مينفعش تتعمل في الـ frontend', 'Know the backend responsibilities that cannot live in the frontend'),
      t('تفهم الـ client-server model والفرق بين stateless و stateful', 'Understand the client-server model and stateless vs stateful'),
      t('تتتبع الـ request lifecycle من البداية للنهاية', 'Trace the request lifecycle end to end'),
      t('تعرف الأدوات الشائعة: Node/Express و PHP/Laravel و NestJS وقواعد البيانات', 'Know common stacks: Node/Express, PHP/Laravel, NestJS and databases'),
    ],
    sections: [
      sec('what', t('الـ Backend بيعمل إيه؟', 'What does the backend do?'), [
        p(
          "بص، لما تفتح تطبيق توصيل أكل وتطلب كشري، اللي إنت شايفه (المنيو، الزرار، الصور) ده **الـ frontend** — شغال على جهازك. لكن مين اللي بيتأكد إن المطعم فاتح؟ مين بيحسب السعر بعد الخصم؟ مين بيخصم من الكارت ويبعت الأوردر للمطبخ ويحفظه؟ ده **الـ backend**: برنامج شغال على سيرفر إنت مش شايفه، وهو \"المطبخ\" اللي ورا الكاشير.",
          "When you open a food-delivery app and order koshary, what you see (menu, buttons, images) is the **frontend** — running on your device. But who checks the restaurant is open? Who computes the price after the discount? Who charges the card, sends the order to the kitchen and saves it? That is the **backend**: a program running on a server you never see, the \"kitchen\" behind the cashier.",
        ),
        ul(
          ['**Business logic**: القواعد الحقيقية (الخصم، المخزون، حالة الأوردر).', '**Business logic**: the real rules (discounts, stock, order state).'],
          ['**تخزين البيانات**: الكلام مع الـ database بشكل آمن ومتسق.', '**Data persistence**: talking to the database safely and consistently.'],
          ['**Authentication و Authorization**: إنت مين؟ ومسموحلك بإيه؟', '**Authentication and authorization**: who are you, and what may you do?'],
          ['**التكامل مع خدمات تانية**: بوابات الدفع، الإيميل، SMS، الخرائط.', '**Integrations**: payment gateways, email, SMS, maps.'],
          ['**الأسرار**: API keys وكلمات سر الـ DB — مينفعش أبداً تبقى في كود بيوصل للـ browser.', '**Secrets**: API keys and DB passwords — must never ship in code that reaches the browser.'],
        ),
        warn(
          "القاعدة الذهبية: **متثقش في الـ client أبداً**. أي validation في الـ frontend ده للتجربة بس (UX)؛ أي حد يقدر يفتح DevTools أو curl ويبعت أي حاجة. السعر، الصلاحيات، الكميات — كله لازم يتحسب ويتتحقق منه في الـ backend.",
          "The golden rule: **never trust the client**. Frontend validation exists for user experience only; anyone can open DevTools or curl and send anything. Prices, permissions, quantities — all must be computed and verified on the backend.",
        ),
      ]),
      sec('frontend-vs-backend', t('Frontend مقابل Backend', 'Frontend vs backend'), [
        table(
          [t('الجانب', 'Aspect'), 'Frontend', 'Backend'],
          [t('بيشتغل فين', 'Runs where'), t('الـ browser أو الموبايل', 'Browser or mobile device'), t('سيرفر / container / serverless', 'Server / container / serverless')],
          [t('اللغات', 'Languages'), 'HTML, CSS, JavaScript/TypeScript', 'JavaScript/TypeScript (Node), PHP, Python, Go, Java, C#'],
          [t('بيهتم بـ', 'Cares about'), t('العرض والتفاعل والـ accessibility', 'Presentation, interaction, accessibility'), t('البيانات والقواعد والأمان والأداء تحت الضغط', 'Data, rules, security, performance under load')],
          [t('مين يشوف الكود', 'Who sees the code'), t('أي حد (View source)', 'Anyone (view source)'), t('محدش غير الفريق', 'Only your team')],
          [t('الـ state', 'State'), t('مستخدم واحد', 'One user'), t('آلاف المستخدمين في نفس الوقت', 'Thousands of concurrent users')],
          [t('أمثلة frameworks', 'Example frameworks'), t('[[react]]، [[angular]]، [[nextjs]]', '[[react]], [[angular]], [[nextjs]]'), t('[[express]]، [[laravel]]، [[nestjs]]', '[[express]], [[laravel]], [[nestjs]]')],
        ),
        info(
          "الحدود مش دايماً حادة: [[nextjs]] بيشغل React على السيرفر، والـ backend ممكن يرجع HTML جاهز (Laravel Blade). المهم تفكر: الكود ده بيتنفذ **فين**؟ وبيشوفه **مين**؟",
          "The line is not always sharp: [[nextjs]] runs React on the server, and a backend may return ready HTML (Laravel Blade). What matters is asking: **where** does this code run, and **who** can see it?",
        ),
      ]),
      sec('client-server', t('الـ Client-Server model', 'The client-server model'), [
        p(
          "الـ **client** بيطلب، والـ **server** بيرد. السيرفر واحد بيخدم clients كتير (browser، موبايل، سيرفر تاني، CLI). والـ HTTP **stateless**: كل request لازم يحمل كل اللي السيرفر محتاجه عشان يفهمه (مين إنت عن طريق cookie أو token، وعايز إيه). ده اللي بيخلي سهل تشغل 10 نسخ من السيرفر ورا load balancer — أي نسخة تقدر ترد على أي request.",
          "The **client** asks and the **server** answers. One server serves many clients (browsers, mobile apps, other servers, CLIs). HTTP is **stateless**: every request must carry everything the server needs to understand it (who you are via a cookie or token, and what you want). That is what makes it easy to run 10 copies of a server behind a load balancer — any copy can answer any request.",
        ),
        diagram(t(`
          flowchart LR
            W["Browser: React app"] --> LB["Load balancer"]
            M["موبايل app"] --> LB
            P["سيرفر تاني: webhook"] --> LB
            LB --> S1["API instance 1"]
            LB --> S2["API instance 2"]
            S1 --> DB[("Database")]
            S2 --> DB
            S1 --> R[("Redis: sessions, cache")]
            S2 --> R
        `, `
          flowchart LR
            W["Browser: React app"] --> LB["Load balancer"]
            M["Mobile app"] --> LB
            P["Another server: webhook"] --> LB
            LB --> S1["API instance 1"]
            LB --> S2["API instance 2"]
            S1 --> DB[("Database")]
            S2 --> DB
            S1 --> R[("Redis: sessions, cache")]
            S2 --> R
        `), t('clients كتير، instances كتير، والـ state في الـ DB و Redis', 'Many clients, many instances, state lives in the DB and Redis')),
        mistake(
          "تخزين بيانات المستخدم في متغير في الـ memory بتاعة السيرفر (`const carts = {}`). أول ما تشغل instance تانية أو السيرفر يعمل restart، البيانات تضيع أو تتلخبط. الـ state المشترك مكانه الـ DB أو Redis.",
          "Keeping user data in an in-memory variable on the server (`const carts = {}`). The moment you add a second instance or the server restarts, data is lost or inconsistent. Shared state belongs in the DB or Redis.",
        ),
      ]),
      sec('lifecycle', t('رحلة الـ Request', 'The request lifecycle'), [
        p(
          "خلينا نمشي مع request واحد: المستخدم داس \"أكد الطلب\".",
          "Let us follow one request: the user taps \"Confirm order\".",
        ),
        ol(
          ['الـ frontend يبعت `POST /api/orders` بـ JSON و cookie أو token.', 'The frontend sends `POST /api/orders` with JSON and a cookie or token.'],
          ['DNS → TCP → TLS (التفاصيل في موديول [[http]]).', 'DNS → TCP → TLS (details in the [[http]] module).'],
          ['الـ reverse proxy (Nginx) يستقبل ويوزع على instance.', 'The reverse proxy (Nginx) receives it and forwards to an instance.'],
          ['الـ framework يعدي الـ request على **middleware**: logging، CORS، parsing للـ JSON، auth.', 'The framework passes it through **middleware**: logging, CORS, JSON parsing, auth.'],
          ['الـ **router** يطابق `POST /api/orders` بـ controller.', 'The **router** matches `POST /api/orders` to a controller.'],
          ['الـ **controller** يعمل validation للـ input وينادي الـ **service**.', 'The **controller** validates input and calls a **service**.'],
          ['الـ service ينفذ الـ business logic ويكلم الـ **data access layer** اللي بيكلم الـ DB.', 'The service runs business logic and calls the **data access layer**, which talks to the DB.'],
          ['الرد يرجع بنفس السكة: `201 Created` + JSON.', 'The response travels back the same way: `201 Created` + JSON.'],
        ),
        diagram(`
          sequenceDiagram
            participant FE as Frontend
            participant NG as Nginx
            participant MW as Middleware
            participant C as Controller
            participant S as Service
            participant DB as Database
            FE->>NG: POST /api/orders + JSON + cookie
            NG->>MW: forward
            MW->>MW: log, parse JSON, authenticate
            MW->>C: req.user set
            C->>C: validate body
            C->>S: placeOrder(user, items)
            S->>DB: BEGIN, INSERT order, UPDATE stock, COMMIT
            DB-->>S: order id 9812
            S-->>C: order
            C-->>FE: 201 Created + JSON
        `, t('الـ request lifecycle المبسط — التفاصيل في [[backend-basics-layered-architecture]]', 'Simplified request lifecycle — details in [[backend-basics-layered-architecture]]')),
        p(
          "التقسيم ده (middleware → router → controller → service → data access) هو الفكرة الأساسية في الموديول ده كله، وهنشوفه بالكود في Express و Laravel في [[backend-basics-layered-architecture]].",
          "This split (middleware → router → controller → service → data access) is the central idea of this whole module; we will see it in code for both Express and Laravel in [[backend-basics-layered-architecture]].",
        ),
      ]),
      sec('first-server', t('أول سيرفر: Express و Laravel', 'A first server: Express and Laravel'), [
        code('javascript', `
          import express from 'express';

          const app = express();
          app.use(express.json());

          app.get('/api/health', (req, res) => {
            res.json({ status: 'ok', time: new Date().toISOString() });
          });

          app.listen(3000, () => console.log('API on http://localhost:3000'));
        `, {
          title: t('Express (Node.js)', 'Express (Node.js)'),
          notes: [
            [4, 'middleware بيحول الـ JSON body لـ `req.body`.', 'Middleware that parses JSON bodies into `req.body`.'],
            [6, 'ده route: method + path + handler.', 'A route: method + path + handler.'],
            [10, 'الـ Node process نفسه هو الـ HTTP server ومستني على port 3000.', 'The Node process itself is the HTTP server, listening on port 3000.'],
          ],
          output: '$ curl localhost:3000/api/health\n{"status":"ok","time":"2026-11-29T10:00:00.000Z"}',
        }),
        code('php', `
          // routes/api.php  (Laravel 11+: php artisan install:api)
          use Illuminate\\Support\\Facades\\Route;

          Route::get('/health', fn () => [
              'status' => 'ok',
              'time' => now()->toIso8601String(),
          ]);
        `, {
          title: t('Laravel (PHP)', 'Laravel (PHP)'),
          notes: [
            [4, 'الـ routes في `api.php` بيتحطلها prefix `/api` أوتوماتيك.', 'Routes in `api.php` get the `/api` prefix automatically.'],
            [4, 'لو رجعت array، Laravel بيحولها JSON بنفسه.', 'Returning an array makes Laravel convert it to JSON.'],
          ],
        }),
        info(
          "فرق مهم في الـ runtime: الـ Node process **عايش طول الوقت** ومتغيراته بتفضل بين الـ requests (event loop واحد بيخدم الكل). أما PHP-FPM التقليدي فكل request بيبدأ من الصفر وينتهي (shared-nothing)، وده بيخلي memory leaks أقل خطورة بس الـ bootstrap بيتكرر — وده اللي Laravel Octane بيغيره.",
          "An important runtime difference: a Node process **lives continuously** and its variables persist between requests (one event loop serves everyone). Classic PHP-FPM starts every request from scratch and tears it down (shared-nothing), making memory leaks less dangerous but repeating bootstrap work — which Laravel Octane changes.",
        ),
        best(
          "ابدأ بـ framework معروف ([[express]] أو [[laravel]] أو [[nestjs]]) بدل ما تبني HTTP server من الصفر، وخلي من أول يوم health endpoint و structured logging وconfig من الـ environment.",
          "Start with an established framework ([[express]], [[laravel]] or [[nestjs]]) instead of building an HTTP server from scratch, and from day one include a health endpoint, structured logging and environment-based config.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي حاجة لازم تتعمل في الـ backend حتى لو اتعملت في الـ frontend؟', 'What must be done on the backend even if the frontend also does it?'),
        options: [t('الـ animations', 'Animations'), t('الـ validation وحساب السعر', 'Validation and price calculation'), t('اختيار الألوان', 'Choosing colors'), t('الـ routing بين الصفحات', 'Page routing')],
        answer: 1,
        explanation: t('أي حاجة في الـ client ممكن تتلاعب بيها.', 'Anything on the client can be tampered with.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه الـ HTTP كونه stateless بيسهل الـ scaling؟', 'Why does HTTP being stateless make scaling easier?'),
        options: [t('عشان مفيش database', 'Because there is no database'), t('عشان أي instance يقدر يرد على أي request لأن الـ request شايل كل اللي محتاجه', 'Any instance can answer any request because the request carries what it needs'), t('عشان أسرع', 'It is faster'), t('مش بيسهله', 'It does not')],
        answer: 1,
        explanation: t('مفيش اعتماد على memory instance معينة.', 'Nothing depends on a particular instance\'s memory.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الترتيب الصح في الـ lifecycle؟', 'The correct lifecycle order?'),
        options: [
          t('Controller → Middleware → Router → DB', 'Controller → Middleware → Router → DB'),
          t('Middleware → Router → Controller → Service → Data access', 'Middleware → Router → Controller → Service → Data access'),
          t('Router → DB → Controller', 'Router → DB → Controller'),
          t('Service → Controller → Middleware', 'Service → Controller → Middleware'),
        ],
        answer: 1,
        explanation: t('الـ middleware العام الأول، بعدين الـ route matching، بعدين الطبقات.', 'Global middleware first, then route matching, then the layers.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('أول API ليك', 'Your first API'),
        difficulty: 'beginner',
        requirements: [
          t('اعمل Express server فيه `GET /api/health` و `GET /api/menu` بيرجع array من 3 أكلات', 'Create an Express server with `GET /api/health` and `GET /api/menu` returning an array of 3 dishes'),
          t('جربهم بـ curl و من الـ browser', 'Test them with curl and from the browser'),
          t('اعمل نفس الحاجة في Laravel لو متاح', 'Do the same in Laravel if available'),
        ],
        solution: {
          lang: 'javascript',
          code: `import express from 'express';
const app = express();

const menu = [
  { id: 1, name: 'Koshary', price: 45 },
  { id: 2, name: 'Foul sandwich', price: 15 },
  { id: 3, name: 'Hawawshi', price: 60 },
];

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/menu', (req, res) => res.json(menu));

app.listen(3000);`,
        },
        explanation: t('الـ array هنا ثابت (read-only) فمش مشكلة إنه في الـ memory؛ أي بيانات بتتغير مكانها DB.', 'The array is constant (read-only), so keeping it in memory is fine; mutable data belongs in a DB.'),
      },
    ],
    interview: [
      {
        q: t('إيه اللي بيحصل لما تكتب URL وتدوس Enter، من ناحية الـ backend؟', 'What happens on the backend side when you type a URL and press Enter?'),
        a: t(
          'بعد DNS و TCP و TLS، الـ request يوصل لـ load balancer أو reverse proxy يوزعه على instance. الـ framework يعديه على middleware (logging، parsing، auth، rate limit)، الـ router يطابقه بـ handler، الـ controller يعمل validation وينادي service فيه الـ business logic، الـ service يكلم الـ DB أو cache أو خدمات خارجية، والرد يتعمله serialize لـ JSON أو HTML ويرجع بـ status و headers مناسبين، والـ middleware ممكن يعدل الرد (compression، logging للمدة).',
          'After DNS, TCP and TLS, the request reaches a load balancer or reverse proxy that forwards it to an instance. The framework passes it through middleware (logging, parsing, auth, rate limiting), the router matches a handler, the controller validates and calls a service containing business logic, the service talks to the DB, cache or external services, and the result is serialized to JSON or HTML with appropriate status and headers; middleware may also post-process the response (compression, duration logging).',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه منحطش الـ API key بتاع بوابة الدفع في React app؟', 'Why not put the payment gateway API key in the React app?'),
        a: t(
          'لأن أي كود بيوصل للـ browser مكشوف لأي حد (View source أو DevTools). الـ secret key يدي صلاحية كاملة على الحساب. الصح إن الـ backend يمسك الـ secret ويكلم بوابة الدفع، والـ frontend ياخد publishable key أو client token محدود الصلاحية.',
          'Any code shipped to the browser is visible to anyone (view source or DevTools). The secret key grants full account access. The backend holds the secret and talks to the gateway; the frontend gets only a publishable key or a limited client token.',
        ),
        level: 'beginner',
        kind: 'concept',
      },
    ],
    related: ['backend-basics-http-essentials', 'backend-basics-layered-architecture', 'http', 'express', 'laravel'],
    realWorld: [
      t('أي تطبيق موبايل (طلبات، أوبر، بنك) هو frontend بيكلم backend APIs.', 'Every mobile app (delivery, ride-hailing, banking) is a frontend calling backend APIs.'),
      t('الـ webhooks (زي إشعار الدفع من Paymob أو Stripe) هي سيرفر بيكلم سيرفر.', 'Webhooks (e.g. payment notifications from Paymob or Stripe) are server-to-server calls.'),
    ],
  },

  // ───────────────────────────── 2. HTTP essentials for backend developers
  {
    id: 'backend-basics-http-essentials',
    title: t('الـ HTTP والـ REST والـ JSON من ناحية الـ Backend', 'HTTP, REST and JSON from the Backend\'s Perspective'),
    summary: t(
      'إزاي تقرا الـ request (method و params و query و headers و body) وتكتب response صح (status و headers و JSON)، وإزاي تصمم REST endpoints نضيفة.',
      'How to read a request (method, params, query, headers, body) and write a correct response (status, headers, JSON), and how to design clean REST endpoints.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    group: t('الأساسيات', 'Foundations'),
    prerequisites: ['backend-basics-intro'],
    objectives: [
      t('توصل لكل جزء في الـ request في Express و Laravel', 'Access every part of a request in Express and Laravel'),
      t('ترجع status codes و headers صح', 'Return correct status codes and headers'),
      t('تصمم REST resources بأسماء و methods سليمة', 'Design REST resources with sound names and methods'),
      t('تفهم HTTPS وليه إجباري للـ APIs', 'Understand HTTPS and why it is mandatory for APIs'),
    ],
    sections: [
      sec('reading-request', t('قراءة الـ Request', 'Reading the request'), [
        p(
          "الـ request فيه 5 أماكن ممكن البيانات تيجي منها، وكل واحد ليه استخدام: **path params** (`/orders/42` — مين الـ resource)، **query string** (`?status=pending&page=2` — فلترة وترتيب وpagination)، **headers** (metadata: auth واللغة والنوع)، **body** (البيانات نفسها في POST/PUT/PATCH)، و **cookies**. التفاصيل الكاملة للرسالة في [[http-message-anatomy]].",
          "A request has five places data can come from, each with a purpose: **path params** (`/orders/42` — which resource), **query string** (`?status=pending&page=2` — filtering, sorting, pagination), **headers** (metadata: auth, language, type), **body** (the data itself in POST/PUT/PATCH) and **cookies**. Full message details are in [[http-message-anatomy]].",
        ),
        code('javascript', `
          app.use(express.json({ limit: '100kb' }));

          app.patch('/api/restaurants/:restaurantId/orders/:orderId', (req, res) => {
            const { restaurantId, orderId } = req.params;      // strings!
            const notify = req.query.notify === 'true';        // strings too
            const lang = req.get('Accept-Language');
            const { status } = req.body;                       // parsed JSON
            const sid = req.cookies?.sid;                      // needs cookie-parser
            res.json({ restaurantId: Number(restaurantId), orderId: Number(orderId), status, notify, lang });
          });
        `, {
          title: t('Express', 'Express'),
          notes: [
            [1, 'من غير الـ limit أي حد يبعت body بـ 500 MB.', 'Without a limit anyone can send a 500 MB body.'],
            ['4-5', 'الـ params والـ query دايماً strings — لازم تحولها وتتحقق منها.', 'Params and query values are always strings — convert and validate them.'],
          ],
        }),
        code('php', `
          Route::patch('/restaurants/{restaurant}/orders/{order}', function (Request $request, int $restaurant, int $order) {
              return [
                  'restaurant' => $restaurant,
                  'order' => $order,
                  'status' => $request->input('status'),          // body or query
                  'notify' => $request->boolean('notify'),
                  'lang' => $request->header('Accept-Language'),
                  'sid' => $request->cookie('sid'),
              ];
          });
        `, {
          title: t('Laravel', 'Laravel'),
          notes: [
            [1, 'الـ route params بتتحقن في الـ closure بالاسم.', 'Route params are injected into the closure by name.'],
            [6, 'الـ `boolean()` بيفهم "true" و "1" و "on".', '`boolean()` understands "true", "1" and "on".'],
          ],
        }),
      ]),
      sec('writing-response', t('كتابة الـ Response', 'Writing the response'), [
        table(
          [t('الموقف', 'Situation'), 'Status', 'Express', 'Laravel'],
          [t('قراءة ناجحة', 'Successful read'), '200', '`res.json(data)`', '`return $data;`'],
          [t('إنشاء', 'Created'), '201 + Location', '`res.status(201).location(url).json(o)`', '`response()->json($o, 201)`'],
          [t('مسح بدون محتوى', 'Deleted, no content'), '204', '`res.sendStatus(204)`', '`response()->noContent()`'],
          [t('input غلط', 'Invalid input'), '422 / 400', '`res.status(422).json({errors})`', t('`$request->validate()` بيرجعها لوحده', '`$request->validate()` does it automatically')],
          [t('مش لاقي', 'Not found'), '404', '`res.status(404).json(...)`', '`abort(404)` / `findOrFail`'],
          [t('مش مسجل دخول', 'Not authenticated'), '401', t('auth middleware', 'auth middleware'), '`auth:sanctum`'],
          [t('ممنوع', 'Forbidden'), '403', t('policy check', 'policy check'), '`Gate` / `authorize()`'],
          [t('تعارض (مكرر)', 'Conflict (duplicate)'), '409', '`res.status(409)`', '`abort(409)`'],
        ),
        p(
          "خلي **شكل الأخطاء ثابت** في كل الـ API عشان الـ frontend يتعامل معاه مرة واحدة. فيه standard اسمه **Problem Details** (RFC 9457) بـ `Content-Type: application/problem+json`:",
          "Keep a **consistent error shape** across the whole API so the frontend handles it once. There is a standard called **Problem Details** (RFC 9457) with `Content-Type: application/problem+json`:",
        ),
        code('json', `
          {
            "type": "https://api.shop.com/errors/out-of-stock",
            "title": "Item out of stock",
            "status": 409,
            "detail": "Only 2 units of 'koshary-large' are left.",
            "instance": "/api/orders",
            "errors": { "items.0.qty": ["Max available is 2"] }
          }
        `),
        mistake(
          "إنك ترجع `200 OK` ومعاه `{ \"success\": false, \"error\": \"...\" }`. كده الـ caches والـ monitoring والـ HTTP clients (زي axios اللي بيرمي error على 4xx/5xx) كلهم هيفتكروا إن الطلب نجح.",
          "Returning `200 OK` with `{ \"success\": false, \"error\": \"...\" }`. Caches, monitoring and HTTP clients (such as axios, which throws on 4xx/5xx) will all think the request succeeded.",
        ),
      ]),
      sec('rest', t('الـ REST APIs', 'REST APIs'), [
        p(
          "الـ **REST** أسلوب تصميم: الـ API عبارة عن **resources** (أسماء جمع: orders، restaurants) ليها URLs، وبتتعامل معاها بالـ HTTP methods القياسية بدل ما تخترع أفعال في الـ URL. والـ representation غالباً **JSON**.",
          "**REST** is a design style: the API is a set of **resources** (plural nouns: orders, restaurants) with URLs, manipulated with standard HTTP methods instead of verbs invented in the URL. The representation is usually **JSON**.",
        ),
        table(
          ['Method + URL', t('المعنى', 'Meaning'), t('Status ناجح', 'Success status')],
          ['GET /api/orders', t('list (مع pagination وفلترة بالـ query)', 'List (with pagination and query filters)'), '200'],
          ['GET /api/orders/9812', t('أوردر واحد', 'One order'), '200'],
          ['POST /api/orders', t('إنشاء', 'Create'), '201'],
          ['PATCH /api/orders/9812', t('تعديل جزئي', 'Partial update'), '200'],
          ['DELETE /api/orders/9812', t('مسح', 'Delete'), '204'],
          ['GET /api/restaurants/5/orders', t('nested: أوردرات مطعم معين', 'Nested: orders of one restaurant'), '200'],
          ['POST /api/orders/9812/cancellation', t('action مش CRUD → resource فرعي', 'Non-CRUD action → sub-resource'), '201'],
        ),
        code('php', `
          // Laravel generates all 5 REST routes in one line
          Route::apiResource('orders', OrderController::class);
          // php artisan route:list --path=api/orders
        `, {
          output: `
            GET|HEAD   api/orders ............ orders.index   › OrderController@index
            POST       api/orders ............ orders.store   › OrderController@store
            GET|HEAD   api/orders/{order} .... orders.show    › OrderController@show
            PUT|PATCH  api/orders/{order} .... orders.update  › OrderController@update
            DELETE     api/orders/{order} .... orders.destroy › OrderController@destroy
          `,
        }),
        h('الـ JSON', 'JSON'),
        p(
          "الـ JSON فيه 6 أنواع بس: string و number و boolean و null و object و array. مفيش `Date` ولا `undefined` ولا `BigInt`: التواريخ بتتبعت ISO 8601 strings (`\"2026-11-29T10:00:00Z\"`) بالـ UTC، والأرقام الكبيرة (IDs من 64-bit، والفلوس) غالباً strings عشان JavaScript بيخسر الدقة بعد `2^53`. والفلوس الأفضل تتخزن كأصغر وحدة (قروش) integer.",
          "JSON has only six types: string, number, boolean, null, object and array. There is no `Date`, `undefined` or `BigInt`: dates travel as ISO 8601 strings (`\"2026-11-29T10:00:00Z\"`) in UTC, and large numbers (64-bit IDs, money) are often strings because JavaScript loses precision beyond `2^53`. Money is best stored as an integer in the smallest unit (piasters).",
        ),
        tip(
          "التصميم المتقدم للـ APIs (versioning و pagination و idempotency و OpenAPI) في موديول [[api-design]].",
          "Advanced API design (versioning, pagination, idempotency, OpenAPI) is covered in the [[api-design]] module.",
        ),
      ]),
      sec('https', t('HTTPS للـ Backend', 'HTTPS for the backend'), [
        p(
          "الـ HTTPS = HTTP جوه TLS: تشفير (محدش يقرا الـ token على Wi-Fi الكافيه)، integrity (محدش يعدل الرد)، و authentication (إنت بتكلم السيرفر الحقيقي). في الـ backend غالباً الـ TLS بينتهي عند الـ reverse proxy أو الـ load balancer، والـ app بيستقبل HTTP جوه شبكة خاصة — فلازم تظبط `trust proxy` عشان الـ app يعرف إن الطلب الأصلي كان HTTPS ([[http-proxies-debugging]]).",
          "HTTPS = HTTP inside TLS: encryption (no one on café Wi-Fi reads your token), integrity (no one alters the response) and authentication (you are talking to the real server). On the backend, TLS usually terminates at the reverse proxy or load balancer and the app receives HTTP on a private network — so configure `trust proxy` for the app to know the original request was HTTPS ([[http-proxies-debugging]]).",
        ),
        code('http', `
          Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
        `, {
          notes: [[1, 'الـ HSTS: الـ browser ميفتحش الموقع ده على HTTP تاني لمدة سنتين.', 'HSTS: the browser will refuse plain HTTP for this site for two years.']],
        }),
        best(
          "الـ API: HTTPS بس (redirect أو رفض للـ HTTP)، HSTS، limit لحجم الـ body، status codes دقيقة، شكل أخطاء ثابت، و JSON بـ تواريخ ISO UTC.",
          "Your API: HTTPS only (redirect or reject HTTP), HSTS, a body size limit, precise status codes, a consistent error shape, and JSON with ISO UTC dates.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`GET /api/orders?status=pending` — الـ `status` اسمه إيه؟', '`GET /api/orders?status=pending` — what is `status`?'),
        options: [t('path param', 'A path param'), t('query parameter', 'A query parameter'), t('header', 'A header'), t('body', 'The body')],
        answer: 1,
        explanation: t('اللي بعد `?` هو الـ query string.', 'Everything after `?` is the query string.'),
        difficulty: 'beginner',
      },
      {
        q: t('أحسن URL لإلغاء أوردر في REST؟', 'Best REST URL to cancel an order?'),
        options: [t('`GET /api/cancelOrder?id=9812`', '`GET /api/cancelOrder?id=9812`'), t('`POST /api/orders/9812/cancellation`', '`POST /api/orders/9812/cancellation`'), t('`DELETE /api/orders/cancel`', '`DELETE /api/orders/cancel`'), t('`PUT /api/cancel`', '`PUT /api/cancel`')],
        answer: 1,
        explanation: t('الـ action بيتعامل كـ sub-resource، والـ GET مينفعش يغير state.', 'The action becomes a sub-resource, and GET must never change state.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه بنبعت IDs الـ 64-bit كـ strings في JSON أحياناً؟', 'Why are 64-bit IDs sometimes sent as strings in JSON?'),
        options: [t('عشان أصغر', 'They are smaller'), t('عشان JavaScript بيخسر الدقة في الأرقام أكبر من 2^53', 'JavaScript loses precision for numbers above 2^53'), t('JSON مش بيدعم أرقام', 'JSON has no numbers'), t('عشان الـ SEO', 'For SEO')],
        answer: 1,
        explanation: t('الـ Number في JS هو double.', 'JS Number is a double.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('CRUD لـ resource الأكلات', 'CRUD for a dishes resource'),
        difficulty: 'beginner',
        requirements: [
          t('في Express: الـ 5 routes بتوع `/api/dishes` على array في الـ memory', 'In Express: the five `/api/dishes` routes over an in-memory array'),
          t('status codes صح (201 مع Location، 204، 404، 422 لو الاسم فاضي)', 'Correct statuses (201 with Location, 204, 404, 422 when the name is empty)'),
          t('شكل أخطاء ثابت', 'A consistent error shape'),
        ],
        solution: {
          lang: 'javascript',
          code: `import express from 'express';
const app = express();
app.use(express.json());

let dishes = [{ id: 1, name: 'Koshary', price: 45 }];
let nextId = 2;
const problem = (res, status, title, extra = {}) =>
  res.status(status).type('application/problem+json').json({ title, status, ...extra });

app.get('/api/dishes', (req, res) => res.json(dishes));

app.get('/api/dishes/:id', (req, res) => {
  const dish = dishes.find(d => d.id === Number(req.params.id));
  return dish ? res.json(dish) : problem(res, 404, 'Dish not found');
});

app.post('/api/dishes', (req, res) => {
  const { name, price } = req.body ?? {};
  if (!name?.trim() || !(price > 0))
    return problem(res, 422, 'Validation failed', { errors: { name: ['required'], price: ['must be > 0'] } });
  const dish = { id: nextId++, name: name.trim(), price };
  dishes.push(dish);
  res.status(201).location(\`/api/dishes/\${dish.id}\`).json(dish);
});

app.patch('/api/dishes/:id', (req, res) => {
  const dish = dishes.find(d => d.id === Number(req.params.id));
  if (!dish) return problem(res, 404, 'Dish not found');
  Object.assign(dish, req.body.name ? { name: req.body.name } : {}, req.body.price ? { price: req.body.price } : {});
  res.json(dish);
});

app.delete('/api/dishes/:id', (req, res) => {
  const before = dishes.length;
  dishes = dishes.filter(d => d.id !== Number(req.params.id));
  return before === dishes.length ? problem(res, 404, 'Dish not found') : res.sendStatus(204);
});

app.listen(3000);`,
        },
        explanation: t('لاحظ إن الـ PATCH بياخد الحقول المسموحة بس — مش `Object.assign(dish, req.body)` اللي يسمح للعميل يغير الـ id (mass assignment).', 'Note that PATCH copies only allowed fields — not `Object.assign(dish, req.body)`, which would let the client overwrite `id` (mass assignment).'),
      },
    ],
    interview: [
      {
        q: t('إيه اللي بيخلي API "RESTful"؟', 'What makes an API "RESTful"?'),
        a: t(
          'Resources ليها URLs (أسماء مش أفعال)، استخدام الـ HTTP methods بمعانيها (GET safe، PUT/DELETE idempotent)، status codes صح، stateless (كل request مكتفي بنفسه)، representations (غالباً JSON)، و cacheability. عملياً أغلب الـ APIs بتطبق المستوى ده (Richardson level 2) من غير HATEOAS.',
          'Resources with URLs (nouns, not verbs), HTTP methods used with their meanings (GET safe, PUT/DELETE idempotent), correct status codes, statelessness (each request self-contained), representations (usually JSON) and cacheability. In practice most APIs implement this level (Richardson level 2) without HATEOAS.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('422 ولا 400 للـ validation errors؟', '422 or 400 for validation errors?'),
        a: t(
          'الـ 400 لما الرسالة نفسها مش مفهومة (JSON بايظ، نوع غلط). الـ 422 لما الشكل سليم بس القيم مش مقبولة (إيميل غلط). Laravel بيرجع 422 للـ validation. المهم تبقى ثابت وموثق.',
          '400 when the message itself cannot be understood (broken JSON, wrong type). 422 when the syntax is fine but values are unacceptable (invalid email). Laravel returns 422 for validation. Consistency and documentation matter most.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['backend-basics-intro', 'backend-basics-auth', 'http-message-anatomy', 'http-headers-cookies', 'api-design'],
    realWorld: [
      t('Stripe و GitHub APIs أمثلة ممتازة لـ REST نضيف وأخطاء ثابتة الشكل.', 'The Stripe and GitHub APIs are excellent examples of clean REST and consistent errors.'),
      t('الـ `apiResource` في Laravel و routers في Express/NestJS بيطبقوا نفس الـ conventions.', 'Laravel\'s `apiResource` and Express/NestJS routers apply the same conventions.'),
    ],
  },

  // ───────────────────────────── 3. Auth
  {
    id: 'backend-basics-auth',
    title: t('Authentication و Authorization: Sessions و Cookies و JWT', 'Authentication vs Authorization: Sessions, Cookies and JWT'),
    summary: t(
      'الفرق بين "إنت مين؟" و "مسموحلك بإيه؟"، وإزاي الـ server-side sessions والـ JWT بيشتغلوا من جوه، ومميزات وعيوب كل واحد.',
      'The difference between "who are you?" and "what may you do?", how server-side sessions and JWTs work internally, and the trade-offs of each.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('الأساسيات', 'Foundations'),
    prerequisites: ['backend-basics-http-essentials'],
    objectives: [
      t('تفرق بين authentication و authorization وترد بـ 401 أو 403 صح', 'Distinguish authentication from authorization and answer 401 or 403 correctly'),
      t('تخزن الـ passwords صح بـ bcrypt أو argon2', 'Store passwords properly with bcrypt or argon2'),
      t('تفهم الـ session-based auth بالـ cookies من جوه', 'Understand session-based auth with cookies internally'),
      t('تفهم تركيب الـ JWT وإمتى تستخدمه وإمتى لأ', 'Understand JWT structure and when to use it or not'),
    ],
    sections: [
      sec('authn-vs-authz', t('Authentication مقابل Authorization', 'Authentication vs authorization'), [
        p(
          "الـ **Authentication** = إثبات الهوية: \"إنت مين؟\" (إيميل وباسورد، OTP، Google login). الـ **Authorization** = الصلاحيات: \"مسموحلك تعمل إيه؟\" (العميل يشوف أوردراته بس، مدير المطعم يعدل المنيو). زي المطار: الباسبور بيثبت إنت مين (authn)، والبوردينج باس بيحدد إنت تركب أنهي طيارة (authz).",
          "**Authentication** = proving identity: \"who are you?\" (email and password, OTP, Google login). **Authorization** = permissions: \"what may you do?\" (a customer sees only their own orders, a restaurant manager edits the menu). Like an airport: your passport proves who you are (authn), your boarding pass determines which plane you board (authz).",
        ),
        table(
          ['', 'Authentication', 'Authorization'],
          [t('السؤال', 'Question'), t('إنت مين؟', 'Who are you?'), t('مسموحلك؟', 'Are you allowed?')],
          [t('بيحصل إمتى', 'When'), t('الأول', 'First'), t('بعد ما نعرفك', 'After identity is known')],
          [t('لو فشل', 'On failure'), '401 Unauthorized', '403 Forbidden'],
          [t('أمثلة', 'Examples'), t('login، token، session', 'Login, token, session'), t('roles، policies، ownership', 'Roles, policies, ownership')],
        ),
        mistake(
          "أشهر ثغرة في الـ APIs (IDOR / Broken Object Level Authorization): `GET /api/orders/9812` بيتأكد إن المستخدم logged in بس مش بيتأكد إن الأوردر **بتاعه**. أي حد يغير الرقم يشوف أوردرات الناس. دايماً: `WHERE id = ? AND user_id = ?` أو policy.",
          "The most common API vulnerability (IDOR / Broken Object Level Authorization): `GET /api/orders/9812` checks that the user is logged in but not that the order is **theirs**. Anyone changing the number sees other people's orders. Always use `WHERE id = ? AND user_id = ?` or a policy.",
        ),
      ]),
      sec('passwords', t('تخزين الـ Passwords', 'Storing passwords'), [
        p(
          "عمرك ما تخزن الـ password نفسه ولا تعمله encrypt (عشان الـ encryption بيترجع). بتعمله **hash** بخوارزمية **بطيئة عمداً** ومعاها **salt** عشوائي: `bcrypt` أو `argon2id`. البطء ده (مثلاً 100ms) مش ملحوظ في login واحد، بس بيخلي اللي سرق الـ DB محتاج سنين عشان يجرب مليارات الاحتمالات. الـ MD5 و SHA-256 سريعين جداً — غلط هنا.",
          "Never store the password itself or encrypt it (encryption is reversible). **Hash** it with a **deliberately slow** algorithm and a random **salt**: `bcrypt` or `argon2id`. That slowness (say 100 ms) is unnoticeable for one login but forces an attacker who stole the DB to spend years trying billions of guesses. MD5 and SHA-256 are far too fast — wrong here.",
        ),
        code('javascript', `
          import bcrypt from 'bcrypt';

          const hash = await bcrypt.hash('Sup3r$ecret', 12);   // cost factor 12
          console.log(hash);
          console.log(await bcrypt.compare('Sup3r$ecret', hash));
          console.log(await bcrypt.compare('wrong', hash));
        `, {
          notes: [
            [3, 'الـ cost 12 = 2^12 rounds. الـ salt بيتولد ويتحط جوه الـ hash نفسه.', 'Cost 12 = 2^12 rounds. The salt is generated and embedded in the hash itself.'],
            [5, 'الـ `compare` بيطلع الـ salt من الـ hash ويقارن في وقت ثابت.', '`compare` extracts the salt from the hash and compares in constant time.'],
          ],
          output: `
            $2b$12$Q9sJ0sT2yQ8vXc1Lw1M2UuJt0e6vO6hK2v1n0Jr4m4o3dE2W7m8a2
            true
            false
          `,
        }),
        code('php', `
          use Illuminate\\Support\\Facades\\Hash;

          $user->password = Hash::make($request->password);   // bcrypt by default (argon2id configurable)
          Hash::check($request->password, $user->password);   // true / false
          // Laravel 10+: the 'hashed' model cast hashes automatically on assignment
        `),
      ]),
      sec('sessions', t('الـ Session-based auth', 'Session-based auth'), [
        p(
          "الطريقة الكلاسيكية: بعد login صح، السيرفر يعمل **session** (record في Redis أو DB فيه `user_id` وبيانات تانية) ويدي الـ browser **session id** عشوائي في cookie `HttpOnly`. كل request جاي بالـ cookie، فالسيرفر يدور على الـ session ويعرف المستخدم. الـ cookie نفسه مفيهوش أي معلومة — مجرد رقم تذكرة.",
          "The classic approach: after a successful login, the server creates a **session** (a record in Redis or the DB holding `user_id` and other data) and gives the browser a random **session id** in an `HttpOnly` cookie. Each request carries the cookie, so the server looks up the session and knows the user. The cookie itself holds no information — just a ticket number.",
        ),
        diagram(`
          sequenceDiagram
            participant B as Browser
            participant S as Server
            participant R as Redis
            B->>S: POST /login email + password
            S->>S: verify bcrypt hash
            S->>R: SET sess:8f3a = user 42, TTL 2h
            S-->>B: 204 + Set-Cookie sid=8f3a HttpOnly Secure SameSite=Lax
            B->>S: GET /api/orders + Cookie sid=8f3a
            S->>R: GET sess:8f3a
            R-->>S: user 42
            S-->>B: 200 orders of user 42
            B->>S: POST /logout
            S->>R: DEL sess:8f3a
            S-->>B: 204 + clear cookie
        `, t('الـ session: الـ state على السيرفر، والـ cookie مجرد مفتاح', 'Sessions: state lives on the server, the cookie is just a key')),
        ul(
          ['**مميزات**: logout فوري (امسح الـ session)، تقدر تعمل revoke لأي جهاز، الـ cookie صغير، و HttpOnly يحميه من XSS.', '**Pros**: instant logout (delete the session), revoke any device, small cookie, HttpOnly protects it from XSS.'],
          ['**عيوب**: lookup في كل request (Redis سريع جداً فمش مشكلة غالباً)، محتاج store مشترك بين الـ instances، ومحتاج حماية CSRF.', '**Cons**: a lookup per request (Redis is very fast, so rarely an issue), a store shared across instances, and CSRF protection.'],
        ),
        warn(
          "بعد الـ login لازم تعمل **regenerate** للـ session id (Laravel: `$request->session()->regenerate()`، express-session: `req.session.regenerate()`). من غيره ممكن يحصل **session fixation**: المهاجم يزرع session id معروف عنده قبل ما الضحية تعمل login.",
          "After login you must **regenerate** the session id (Laravel: `$request->session()->regenerate()`, express-session: `req.session.regenerate()`). Otherwise **session fixation** is possible: an attacker plants a known session id before the victim logs in.",
        ),
      ]),
      sec('jwt', t('الـ JWT', 'JWT'), [
        p(
          "الـ **JWT** (JSON Web Token) فكرته عكس الـ session: بدل ما السيرفر يخزن الـ state، بيحط البيانات **جوه الـ token نفسه** ويوقّعها. التركيب 3 أجزاء base64url مفصولين بنقط: `header.payload.signature`. الـ payload **مش متشفر** — أي حد يقدر يقراه؛ التوقيع بس بيضمن إن محدش عدله.",
          "A **JWT** (JSON Web Token) inverts the session idea: instead of the server storing state, the data is placed **inside the token** and signed. It has three base64url parts separated by dots: `header.payload.signature`. The payload is **not encrypted** — anyone can read it; the signature only guarantees nobody altered it.",
        ),
        code('javascript', `
          import jwt from 'jsonwebtoken';

          const token = jwt.sign(
            { sub: '42', role: 'customer' },
            process.env.JWT_SECRET,
            { expiresIn: '15m', issuer: 'api.shop.com', audience: 'shop-web' },
          );

          function requireAuth(req, res, next) {
            const [scheme, value] = (req.get('Authorization') ?? '').split(' ');
            if (scheme !== 'Bearer' || !value) return res.status(401).set('WWW-Authenticate', 'Bearer').end();
            try {
              req.user = jwt.verify(value, process.env.JWT_SECRET, {
                algorithms: ['HS256'], issuer: 'api.shop.com', audience: 'shop-web',
              });
              next();
            } catch {
              res.status(401).set('WWW-Authenticate', 'Bearer error="invalid_token"').end();
            }
          }
        `, {
          notes: [
            [4, 'الـ `sub` = subject (الـ user id). متحطش بيانات حساسة — الـ payload مقروء.', '`sub` = subject (user id). Never put sensitive data here — the payload is readable.'],
            [6, 'عمر قصير: مفيش طريقة سهلة تلغي JWT قبل ما يخلص.', 'Short lifetime: there is no easy way to revoke a JWT before it expires.'],
            [13, 'حدد الـ algorithms صراحةً — عشان هجمات `alg: none` وخلط الـ algorithms.', 'Pin algorithms explicitly — guards against `alg: none` and algorithm-confusion attacks.'],
          ],
        }),
        code('text', `
          eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsInJvbGUiOiJjdXN0b21lciIsImV4cCI6MTc2NDQxMjAwMH0.Xb3...
          header  -> {"alg":"HS256","typ":"JWT"}
          payload -> {"sub":"42","role":"customer","exp":1764412000}
          signature = HMAC-SHA256(base64url(header) + "." + base64url(payload), secret)
        `),
        p(
          "النمط الشائع: **access token** قصير (5-15 دقيقة) + **refresh token** طويل (أيام) متخزن في السيرفر (فيه revoke) وبيتبعت في HttpOnly cookie على path محدد. لما الـ access يخلص، العميل يجيب واحد جديد بالـ refresh — ومع **rotation** (كل refresh يتستخدم مرة واحدة) تقدر تكتشف السرقة.",
          "The common pattern: a short-lived **access token** (5–15 min) + a long-lived **refresh token** (days) stored server-side (revocable) and sent in an HttpOnly cookie on a narrow path. When the access token expires, the client obtains a new one with the refresh token — and with **rotation** (each refresh token is single-use) you can detect theft.",
        ),
      ]),
      sec('compare', t('Sessions ولا JWT؟', 'Sessions or JWT?'), [
        table(
          [t('الجانب', 'Aspect'), 'Server session + cookie', 'JWT (stateless)'],
          [t('الـ state', 'State'), t('في Redis/DB', 'In Redis/DB'), t('جوه الـ token', 'Inside the token')],
          [t('Logout / revoke', 'Logout / revoke'), t('فوري', 'Instant'), t('صعب — لحد الـ exp أو denylist', 'Hard — wait for exp or keep a denylist')],
          [t('مناسب لـ', 'Best for'), t('Web app على نفس الـ site', 'Web apps on the same site'), t('Service-to-service، موبايل، أطراف تالتة (OAuth)', 'Service-to-service, mobile, third parties (OAuth)')],
          [t('حجم', 'Size'), t('~40 byte', '~40 bytes'), t('مئات الـ bytes في كل request', 'Hundreds of bytes per request')],
          [t('في Laravel', 'In Laravel'), t('Session guard / Sanctum SPA', 'Session guard / Sanctum SPA'), t('Sanctum API tokens (opaque) أو Passport (OAuth2)', 'Sanctum API tokens (opaque) or Passport (OAuth2)')],
        ),
        info(
          "Laravel Sanctum للـ SPA بيستخدم **session cookies** مش JWT، وللموبايل بيستخدم **opaque tokens** متخزنة hashed في الـ DB (يعني فيها revoke). ده اختيار مقصود: الـ stateless مش دايماً ميزة.",
          "Laravel Sanctum uses **session cookies** for SPAs, not JWTs, and **opaque tokens** stored hashed in the DB for mobile clients (so they are revocable). This is deliberate: statelessness is not always a feature.",
        ),
        best(
          "للـ web app العادي: session في HttpOnly cookie + Redis. الـ JWT لما فعلاً محتاج تتحقق من غير ما تكلم الـ auth server (microservices، OAuth). وفي الحالتين: HTTPS، passwords بـ bcrypt/argon2، rate limit على الـ login، وauthorization على كل resource.",
          "For a typical web app: a session in an HttpOnly cookie + Redis. Use JWTs when you truly need verification without calling the auth server (microservices, OAuth). Either way: HTTPS, bcrypt/argon2 passwords, rate-limited login, and authorization on every resource.",
        ),
        tip(
          "التفاصيل الأمنية الكاملة (OAuth2، CSRF، MFA) في موديول [[security]]، وتفاصيل الـ cookie attributes في [[http-headers-cookies]].",
          "Full security details (OAuth2, CSRF, MFA) are in the [[security]] module, and cookie attributes in [[http-headers-cookies]].",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('المستخدم مسجل دخول وبيحاول يمسح أوردر حد تاني. الرد؟', 'A logged-in user tries to delete someone else\'s order. Response?'),
        options: [t('401', '401'), t('403 (أو 404 عشان متكشفش إن الأوردر موجود)', '403 (or 404 to avoid revealing it exists)'), t('200', '200'), t('500', '500')],
        answer: 1,
        explanation: t('هو authenticated بس مش authorized. بعض الـ APIs بترد 404 عشان متكشفش الوجود.', 'Authenticated but not authorized. Some APIs return 404 to avoid leaking existence.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه SHA-256 مش مناسب للـ passwords؟', 'Why is SHA-256 unsuitable for passwords?'),
        options: [t('عشان مش آمن تشفيرياً', 'It is cryptographically broken'), t('عشان سريع جداً فالـ brute force سهل', 'It is too fast, making brute force cheap'), t('عشان بيترجع', 'It is reversible'), t('عشان طويل', 'It is too long')],
        answer: 1,
        explanation: t('محتاجين hash بطيء عمداً زي bcrypt/argon2.', 'We need a deliberately slow hash such as bcrypt/argon2.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أي حد معاه JWT يقدر:', 'Anyone holding a JWT can:'),
        options: [t('يقرا الـ payload', 'Read the payload'), t('يعدل الـ payload من غير ما التوقيع يبوظ', 'Modify the payload without breaking the signature'), t('يعرف الـ secret', 'Learn the secret'), t('ولا حاجة', 'Nothing')],
        answer: 0,
        explanation: t('الـ payload مجرد base64url؛ التوقيع بيمنع التعديل بس.', 'The payload is just base64url; the signature only prevents tampering.'),
        difficulty: 'beginner',
      },
      {
        q: t('ميزة الـ server sessions الأساسية على الـ JWT؟', 'Main advantage of server sessions over JWTs?'),
        options: [t('مفيش storage', 'No storage'), t('Revoke و logout فوري', 'Instant revocation and logout'), t('أسرع دايماً', 'Always faster'), t('بتشتغل من غير cookies', 'Work without cookies')],
        answer: 1,
        explanation: t('امسح الـ session من Redis وخلاص.', 'Delete the session from Redis and you are done.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Login بـ sessions في Express', 'Session login in Express'),
        difficulty: 'intermediate',
        requirements: [
          t('`POST /register` يخزن user بـ bcrypt hash', '`POST /register` stores a user with a bcrypt hash'),
          t('`POST /login` يتحقق، يعمل regenerate، ويحط `userId` في الـ session', '`POST /login` verifies, regenerates and stores `userId` in the session'),
          t('`GET /me` محمي بـ middleware يرجع 401 لو مفيش session', '`GET /me` protected by middleware returning 401 without a session'),
          t('`POST /logout` يمسح الـ session', '`POST /logout` destroys the session'),
        ],
        hints: [t('استخدم `express-session` و `connect-redis` في production.', 'Use `express-session` with `connect-redis` in production.')],
        solution: {
          lang: 'javascript',
          code: `import express from 'express';
import session from 'express-session';
import bcrypt from 'bcrypt';

const app = express();
app.use(express.json());
app.set('trust proxy', 1);
app.use(session({
  name: 'sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 2 * 60 * 60 * 1000 },
  // store: new RedisStore({ client: redis }),
}));

const users = new Map(); // demo only; use a DB

app.post('/register', async (req, res) => {
  const { email, password } = req.body;
  if (users.has(email)) return res.sendStatus(409);
  users.set(email, { id: users.size + 1, email, hash: await bcrypt.hash(password, 12) });
  res.sendStatus(201);
});

app.post('/login', async (req, res, next) => {
  const user = users.get(req.body.email);
  const ok = user && (await bcrypt.compare(req.body.password, user.hash));
  if (!ok) return res.status(401).json({ title: 'Invalid credentials' });
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = user.id;
    res.sendStatus(204);
  });
});

const requireAuth = (req, res, next) => (req.session.userId ? next() : res.sendStatus(401));

app.get('/me', requireAuth, (req, res) => res.json({ id: req.session.userId }));

app.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('sid');
    res.sendStatus(204);
  });
});

app.listen(3000);`,
        },
        explanation: t('نفس رسالة الخطأ للإيميل الغلط والباسورد الغلط عشان منكشفش مين مسجل (user enumeration).', 'The same error for a wrong email and a wrong password avoids revealing who is registered (user enumeration).'),
      },
    ],
    interview: [
      {
        q: t('Sessions مقابل JWT — تختار إيه ولي؟', 'Sessions vs JWT — which do you choose and why?'),
        a: t(
          'للـ web app first-party: session في HttpOnly cookie مع Redis — revoke فوري، cookie صغير، والـ lookup رخيص. الـ JWT مناسب لما الـ verifier مختلف عن الـ issuer (microservices، OAuth/OIDC، APIs لأطراف تالتة) ومش عايز كل service تكلم الـ auth server. ولو استخدمت JWT: عمر قصير، refresh tokens بـ rotation متخزنة في السيرفر، و algorithms محددة.',
          'For a first-party web app: a session in an HttpOnly cookie backed by Redis — instant revocation, small cookie, cheap lookup. JWTs fit when the verifier differs from the issuer (microservices, OAuth/OIDC, third-party APIs) and you do not want every service calling the auth server. With JWTs: short lifetimes, rotating server-stored refresh tokens, and pinned algorithms.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تعمل logout لـ JWT؟', 'How do you log out a JWT?')],
      },
      {
        q: t('إيه الـ IDOR وإزاي تمنعه؟', 'What is IDOR and how do you prevent it?'),
        a: t(
          'الـ Insecure Direct Object Reference: الـ API بيقبل ID من العميل ويرجع الـ object من غير ما يتأكد إن المستخدم يملكه. المنع: authorization على مستوى الـ object في كل endpoint (policies في Laravel، أو scope الـ query بـ `user_id`)، و tests بتجرب مستخدم يوصل لبيانات مستخدم تاني. الـ UUIDs بتصعب التخمين بس مش بديل عن الـ check.',
          'Insecure Direct Object Reference: the API accepts an ID from the client and returns the object without verifying ownership. Prevention: object-level authorization on every endpoint (Laravel policies, or scoping queries by `user_id`) and tests in which one user tries to access another\'s data. UUIDs make guessing harder but do not replace the check.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['backend-basics-http-essentials', 'backend-basics-middleware', 'http-headers-cookies', 'security', 'laravel'],
    realWorld: [
      t('Laravel Breeze و Jetstream بيبنوا على session auth؛ Sanctum للـ SPA والموبايل.', 'Laravel Breeze and Jetstream build on session auth; Sanctum covers SPAs and mobile.'),
      t('Auth0 و Keycloak و Cognito بيدوا JWTs (OIDC) بتتحقق منها كل service لوحدها.', 'Auth0, Keycloak and Cognito issue JWTs (OIDC) that each service verifies independently.'),
    ],
  },
];
