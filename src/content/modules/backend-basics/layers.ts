import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const group = t('جوه الـ Backend', 'Inside the Backend');

export const lessons: Lesson[] = [
  {
    id: 'backend-basics-layered-architecture',
    title: t('الطبقات: Routes و Controllers و Services و Data Access', 'Layers: Routes, Controllers, Services and Data Access'),
    summary: t(
      'إزاي الـ backend بيتقسم من جوه: الـ router بيوجه، الـ controller بيترجم HTTP، الـ service فيها الـ business logic، والـ repository بيكلم الـ DB. هنتبع request واحد في كل الطبقات ونشوف ليه التقسيم ده بيوفر عليك وجع دماغ.',
      'How a backend is organised internally: the router dispatches, the controller translates HTTP, the service holds business logic, and the repository talks to the database. We follow one request through every layer and see why this split saves you pain.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group,
    prerequisites: ['backend-basics-intro', 'backend-basics-http-essentials'],
    objectives: [
      t('تعرف مسؤولية كل طبقة وإيه اللي ممنوع يبقى فيها', 'Know each layer\'s responsibility and what must not live in it'),
      t('تتبع request من الـ socket للـ DB ورجوع (الـ layered request lifecycle)', 'Trace a request from the socket to the DB and back (the layered request lifecycle)'),
      t('تعمل refactor لـ handler كبير لطبقات', 'Refactor a fat handler into layers'),
      t('تقارن نفس التقسيم في Express و Laravel', 'Compare the same split in Express and Laravel'),
    ],
    sections: [
      sec('problem', t('المشكلة: handler بـ 200 سطر', 'The problem: a 200-line handler'), [
        p(
          "أول API بنكتبه بيبقى كل حاجة جوه الـ route: نقرا الـ body، نعمل validate، نكلم الـ DB، نحسب الخصم، نبعت إيميل، ونرجع JSON. بيشتغل. بس بعد شهرين: عايز نفس منطق الخصم في cron job؟ هتنسخه. عايز تختبر حساب الخصم؟ لازم تشغل HTTP و DB. غيرت من MongoDB لـ PostgreSQL؟ هتلف على كل الـ routes.",
          "The first API we write puts everything inside the route: read the body, validate, query the DB, compute a discount, send an email, return JSON. It works. Two months later: need the same discount logic in a cron job? You copy it. Want to test the discount calculation? You need HTTP and a DB. Switching from MongoDB to PostgreSQL? You touch every route.",
        ),
        code('javascript', `
          app.post('/orders', async (req, res) => {
            if (!req.body.items?.length) return res.status(400).json({ error: 'items required' });
            const products = await db.query('SELECT * FROM products WHERE id = ANY($1)', [req.body.items.map(i => i.productId)]);
            let total = 0;
            for (const item of req.body.items) {
              const p = products.rows.find(r => r.id === item.productId);
              total += p.price_cents * item.qty;
            }
            if (req.user.isVip) total = Math.round(total * 0.9);
            const order = await db.query('INSERT INTO orders (user_id, total_cents) VALUES ($1, $2) RETURNING *', [req.user.id, total]);
            await mailer.send(req.user.email, 'Order received', '...');
            res.status(201).json(order.rows[0]);
          });
        `, {
          title: t('كل حاجة في مكان واحد', 'Everything in one place'),
          notes: [
            ['2', 'HTTP + validation', 'HTTP + validation'],
            ['3', 'SQL مباشرة في الـ route.', 'Raw SQL inside the route.'],
            ['9', 'قاعدة business (خصم الـ VIP) مدفونة جوه HTTP handler.', 'A business rule (VIP discount) buried inside an HTTP handler.'],
          ],
        }),
      ]),
      sec('layers', t('الطبقات ومسؤولية كل واحدة', 'The layers and their responsibilities'), [
        diagram(`
          flowchart TB
            R["Router: which handler for METHOD + path"] --> M["Middleware: auth, parsing, logging"]
            M --> C["Controller: read req, validate, call service, shape response"]
            C --> S["Service: business rules, transactions, orchestration"]
            S --> D["Repository / Data access: queries, ORM"]
            D --> DB[("Database")]
            S --> X["Other adapters: mailer, payment, queue"]
        `, t('كل طبقة بتكلم اللي تحتها بس.', 'Each layer only talks to the one beneath it.')),
        table(
          [t('الطبقة', 'Layer'), t('مسؤولة عن', 'Responsible for'), t('ممنوع فيها', 'Must not contain')],
          ['Router', t('ربط `POST /orders` بـ function', 'Mapping `POST /orders` to a function'), t('أي logic', 'Any logic')],
          ['Controller', t('قراءة params/body، الـ validation، اختيار status code، شكل الـ JSON', 'Reading params/body, validation, choosing a status code, JSON shape'), t('SQL، قواعد business', 'SQL, business rules')],
          ['Service', t('قواعد الشغل (خصم، مخزون، صلاحيات domain)، transactions، تنسيق كذا repository', 'Business rules (discounts, stock, domain permissions), transactions, coordinating repositories'), t('`req`/`res`، status codes، SQL خام', '`req`/`res`, status codes, raw SQL')],
          ['Repository / DAL', t('الـ queries وتحويل الـ rows لـ objects', 'Queries and mapping rows to objects'), t('قواعد business، HTTP', 'Business rules, HTTP')],
        ),
        tip(
          "اختبار سريع: لو قدرت تنادي الـ service من CLI script أو queue worker من غير ما تعمل fake لـ `req` — التقسيم صح.",
          "Quick test: if you can call the service from a CLI script or a queue worker without faking `req`, your split is right.",
        ),
      ]),
      sec('refactor', t('نفس الـ endpoint بعد التقسيم', 'The same endpoint after the split'), [
        code('typescript', `
          // orders.routes.ts
          export const ordersRouter = Router();
          ordersRouter.post('/', requireAuth, ordersController.create);

          // orders.controller.ts — HTTP in, HTTP out
          export const ordersController = {
            async create(req: Request, res: Response) {
              const dto = CreateOrderSchema.parse(req.body);              // 422 if invalid (error middleware)
              const order = await ordersService.place(req.user!, dto);
              res.status(201).location('/orders/' + order.id).json(toOrderJson(order));
            },
          };

          // orders.service.ts — business rules, no HTTP
          export const ordersService = {
            async place(user: User, dto: CreateOrderDto): Promise<Order> {
              const products = await productsRepo.findByIds(dto.items.map((i) => i.productId));
              if (products.length !== dto.items.length) throw new NotFoundError('Some products do not exist');
              const subtotal = dto.items.reduce((sum, i) => sum + products.find((p) => p.id === i.productId)!.priceCents * i.qty, 0);
              const total = applyDiscount(subtotal, user);
              const order = await ordersRepo.create({ userId: user.id, totalCents: total, items: dto.items });
              await events.emit('order.placed', { orderId: order.id });   // email sent by a listener
              return order;
            },
          };
          export const applyDiscount = (cents: number, user: Pick<User, 'isVip'>) => (user.isVip ? Math.round(cents * 0.9) : cents);

          // orders.repository.ts — the only place that knows SQL
          export const ordersRepo = {
            async create(data: NewOrder): Promise<Order> {
              const { rows } = await db.query('INSERT INTO orders (user_id, total_cents) VALUES ($1, $2) RETURNING *', [data.userId, data.totalCents]);
              return mapOrder(rows[0]);
            },
          };
        `, {
          notes: [
            ['8', 'الـ controller بيتحقق من **شكل** الداتا (types، required).', 'The controller validates the data **shape** (types, required fields).'],
            ['19', 'الـ service بيتحقق من **قواعد الشغل** (المنتج موجود؟) وبيرمي domain error مش status code.', 'The service enforces **business rules** (does the product exist?) and throws a domain error, not a status code.'],
            ['25', '`applyDiscount` pure function — تختبرها في سطر واحد من غير DB.', '`applyDiscount` is a pure function — testable in one line with no DB.'],
            ['30', 'لو غيرت الـ DB، الملف ده بس اللي بيتغير.', 'If you change the DB, only this file changes.'],
          ],
        }),
        p(
          "لاحظ إن الـ service بيرمي `NotFoundError` مش `res.status(404)`. مين بيحولها لـ 404؟ الـ **error-handling middleware** — هنشوفه في [[backend-basics-middleware]] و [[backend-basics-config-errors-logging]].",
          "Notice the service throws `NotFoundError`, not `res.status(404)`. Who turns it into a 404? The **error-handling middleware** — covered in [[backend-basics-middleware]] and [[backend-basics-config-errors-logging]].",
        ),
      ]),
      sec('lifecycle', t('الـ layered request lifecycle كامل', 'The full layered request lifecycle'), [
        diagram(`
          sequenceDiagram
            participant Client
            participant Server as HTTP server
            participant MW as Middleware chain
            participant Ctrl as Controller
            participant Svc as Service
            participant Repo as Repository
            participant DB
            Client->>Server: POST /orders JSON
            Server->>MW: parse body, request id, logger
            MW->>MW: authenticate - sets req.user
            MW->>Ctrl: route matched
            Ctrl->>Ctrl: validate DTO
            Ctrl->>Svc: place(user, dto)
            Svc->>Repo: findByIds
            Repo->>DB: SELECT
            DB-->>Repo: rows
            Svc->>Repo: create order in transaction
            Repo->>DB: INSERT
            Svc-->>Ctrl: Order
            Ctrl-->>MW: 201 JSON
            MW-->>Client: response + log line with duration
        `, t('أي exception في أي طبقة بيطلع لفوق لحد الـ error middleware.', 'Any exception at any layer bubbles up to the error middleware.')),
        ol(
          ["الـ HTTP server (Node `http` أو PHP-FPM) بيستلم الـ bytes ويبني object للـ request.", "The HTTP server (Node `http` or PHP-FPM) receives bytes and builds a request object."],
          ["الـ middleware العامة: body parsing، CORS، request id، logging، authentication.", "Global middleware: body parsing, CORS, request id, logging, authentication."],
          ["الـ router بيلاقي الـ handler المناسب للـ method والـ path.", "The router finds the handler for the method and path."],
          ["الـ controller → service → repository → DB، والرد بيرجع بالعكس.", "Controller → service → repository → DB, and the response flows back."],
          ["لو حصل error في أي نقطة: error middleware يحوله لـ JSON بـ status مناسب ويسجله.", "If anything throws: the error middleware turns it into JSON with a suitable status and logs it."],
        ),
      ]),
      sec('frameworks', t('نفس التقسيم في الـ frameworks', 'The same split across frameworks'), [
        table(
          [t('الطبقة', 'Layer'), 'Express', 'NestJS', 'Laravel'],
          ['Router', '`Router()`', t('decorators `@Get()`', 'Decorators `@Get()`'), '`routes/api.php`'],
          ['Controller', t('functions أو object', 'Functions or an object'), '`@Controller` class', '`app/Http/Controllers`'],
          ['Validation', 'zod', 'ValidationPipe + DTO', 'FormRequest'],
          ['Service', t('module عادي', 'Plain module'), '`@Injectable` provider', t('`app/Services` (convention)', '`app/Services` (convention)')],
          ['Data access', t('Mongoose / Prisma / SQL', 'Mongoose / Prisma / SQL'), t('TypeORM / Prisma repositories', 'TypeORM / Prisma repositories'), t('Eloquent models (Active Record)', 'Eloquent models (Active Record)')],
        ),
        info(
          "Eloquent هو Active Record: الـ model نفسه بيعمل queries. في مشاريع Laravel كتير الـ \"repository\" هو الـ model مباشرة، وده مقبول طالما الـ business logic في services أو actions مش في الـ controllers. التفاصيل في [[backend-arch]].",
          "Eloquent is Active Record: the model itself runs queries. In many Laravel projects the \"repository\" is just the model, which is fine as long as business logic lives in services or actions rather than controllers. Details in [[backend-arch]].",
        ),
        mistake(
          "Service بيستقبل `req` كـ parameter. كده ربطته بـ HTTP ومش هتقدر تستخدمه من queue أو CLI. ابعتله الداتا اللي محتاجها بس.",
          "A service that receives `req` as a parameter. You have tied it to HTTP and cannot reuse it from a queue or CLI. Pass only the data it needs.",
        ),
        mistake(
          "Over-engineering: 5 طبقات و interfaces لـ CRUD app فيه 3 endpoints. ابدأ بـ controller + service، وضيف repository لما الـ queries تكبر أو تحتاج تختبر من غير DB.",
          "Over-engineering: five layers and interfaces for a three-endpoint CRUD app. Start with controller + service and add a repository when queries grow or you need DB-free tests.",
        ),
        best(
          "نظم الملفات **by feature** (`orders/orders.controller.ts`, `orders/orders.service.ts`) مش by type (`controllers/`, `services/`). كل حاجة تخص الـ orders في فولدر واحد.",
          "Organise files **by feature** (`orders/orders.controller.ts`, `orders/orders.service.ts`), not by type (`controllers/`, `services/`). Everything about orders lives in one folder.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('فين المكان الصح لقاعدة \"الـ VIP بياخد خصم 10%\"؟', 'Where does the rule \"VIPs get 10% off\" belong?'),
        options: ['Router', 'Controller', 'Service', 'Repository'],
        answer: 2,
        explanation: t('دي business rule — مكانها الـ service عشان تتستخدم من أي مدخل.', 'It is a business rule — it belongs in the service so any entry point can reuse it.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ service لقى إن المنتج مش موجود. يعمل إيه؟', 'The service finds a product does not exist. What should it do?'),
        options: [t('`res.status(404)`', '`res.status(404)`'), t('يرمي domain error زي `NotFoundError`', 'Throw a domain error such as `NotFoundError`'), t('يرجع `null` للـ router', 'Return `null` to the router'), t('`process.exit(1)`', '`process.exit(1)`')],
        answer: 1,
        explanation: t('الـ service مايعرفش HTTP؛ الـ error middleware بيترجم الـ error لـ 404.', 'The service knows nothing about HTTP; the error middleware translates the error into a 404.'),
        difficulty: 'beginner',
      },
      {
        q: t('أكبر فايدة لفصل الـ repository؟', 'Biggest benefit of a separate repository?'),
        options: [t('أسرع queries', 'Faster queries'), t('الـ SQL/ORM في مكان واحد، فتغيير الـ DB أو عمل fake في الـ tests سهل', 'SQL/ORM in one place, so swapping the DB or faking it in tests is easy'), t('مش محتاج validation', 'No validation needed'), t('بيلغي الـ transactions', 'It removes transactions')],
        answer: 1,
        explanation: t('العزل ده بيخلي الـ service يتختبر بـ in-memory repo.', 'That isolation lets the service be tested with an in-memory repo.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('قسّم handler التسجيل', 'Split the registration handler'),
        difficulty: 'beginner',
        requirements: [
          t('عندك `POST /register` بيعمل validate، يتأكد إن الإيميل مش متكرر، يعمل hash للـ password، يحفظ، ويرجع 201', 'You have `POST /register` that validates, checks the email is unique, hashes the password, saves and returns 201'),
          t('قسمه لـ controller و `usersService.register` و `usersRepo`', 'Split it into a controller, `usersService.register` and `usersRepo`'),
          t('الإيميل المتكرر يرجع 409', 'A duplicate email returns 409'),
        ],
        hints: [t('اعمل `ConflictError` والـ error middleware يحولها لـ 409.', 'Create a `ConflictError` and let the error middleware map it to 409.')],
        solution: {
          lang: 'typescript',
          code: `// controller
export async function register(req: Request, res: Response) {
  const dto = RegisterSchema.parse(req.body);
  const user = await usersService.register(dto);
  res.status(201).json({ id: user.id, email: user.email });
}

// service
export const usersService = {
  async register(dto: RegisterDto) {
    if (await usersRepo.findByEmail(dto.email)) throw new ConflictError('Email already registered');
    const passwordHash = await argon2.hash(dto.password);
    return usersRepo.create({ email: dto.email.toLowerCase(), passwordHash });
  },
};

// repository
export const usersRepo = {
  findByEmail: (email: string) => User.findOne({ email: email.toLowerCase() }).lean(),
  create: (data: { email: string; passwordHash: string }) => User.create(data),
};

// error middleware
if (err instanceof ConflictError) return res.status(409).json({ title: err.message, status: 409 });`,
        },
        explanation: t('الـ controller بيتعامل مع HTTP بس، الـ service فيه القاعدة (إيميل فريد + hashing)، والـ repo بيعرف الـ DB. وكمان لازم unique index في الـ DB عشان الـ race condition.', 'The controller handles HTTP only, the service holds the rule (unique email + hashing), and the repo knows the DB. You still need a unique index in the DB for the race condition.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين الـ controller والـ service.', 'Explain the difference between a controller and a service.'),
        a: t(
          "الـ controller adapter بين HTTP والتطبيق: يقرا الـ request، يعمل validate للشكل، ينادي service، ويحول النتيجة لـ response بـ status code. الـ service فيه الـ business logic ومايعرفش حاجة عن HTTP، فممكن يتنادى من controller أو queue job أو CLI ويتختبر لوحده.",
          "The controller is an adapter between HTTP and the application: it reads the request, validates its shape, calls a service and turns the result into a response with a status code. The service holds business logic and knows nothing about HTTP, so it can be called from a controller, queue job or CLI and tested in isolation.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('فين تحط الـ transaction: الـ controller ولا الـ service ولا الـ repository؟', 'Where does a transaction go: controller, service or repository?'),
        a: t(
          "في الـ service، لأنه هو اللي عارف إيه العمليات اللي لازم تنجح مع بعض (إنشاء order + خصم المخزون). الـ repositories بتقبل transaction/session كـ parameter أو بتستخدم unit of work.",
          "In the service, because it knows which operations must succeed together (create order + decrement stock). Repositories accept a transaction/session parameter or use a unit of work.",
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['backend-basics-intro', 'backend-basics-middleware', 'backend-basics-config-errors-logging', 'backend-arch', 'express', 'laravel'],
    realWorld: [
      t('NestJS بيفرض التقسيم ده بالـ decorators والـ DI من أول يوم.', 'NestJS enforces this split with decorators and DI from day one.'),
      t('في مشاريع Laravel الكبيرة بتلاقي `app/Actions` أو `app/Services` عشان الـ controllers تفضل رفيعة.', 'Large Laravel projects use `app/Actions` or `app/Services` to keep controllers thin.'),
    ],
  },
  {
    id: 'backend-basics-middleware',
    title: t('الـ Middleware: الطابور اللي كل request بيعدي عليه', 'Middleware: the Pipeline Every Request Passes Through'),
    summary: t(
      'يعني إيه middleware، إزاي الـ chain بتشتغل (onion model)، الترتيب ليه مهم، أنواع الـ middleware الشائعة (logging، auth، CORS، rate limit، body parsing)، وإزاي تكتب واحد بنفسك في Express و Laravel.',
      'What middleware is, how the chain works (the onion model), why order matters, the common kinds (logging, auth, CORS, rate limiting, body parsing), and how to write your own in Express and Laravel.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    group,
    prerequisites: ['backend-basics-layered-architecture'],
    objectives: [
      t('تفهم الـ middleware chain و `next()`', 'Understand the middleware chain and `next()`'),
      t('ترتب الـ middleware صح وتعرف ليه الترتيب بيفرق', 'Order middleware correctly and know why order matters'),
      t('تكتب middleware للـ request id و timing و auth', 'Write middleware for request ids, timing and auth'),
      t('تفرق بين global و route-level middleware', 'Distinguish global from route-level middleware'),
    ],
    sections: [
      sec('what', t('يعني إيه middleware؟', 'What is middleware?'), [
        p(
          "تخيل إنك داخل بنك: الأمن على الباب بيفتشك، بعدين موظف الاستقبال بياخد رقمك، بعدين بتروح للكاشير. كل واحد فيهم بيعمل حاجة واحدة ويا يعديك للي بعده، يا يوقفك (\"ممنوع الدخول\"). الـ middleware بالظبط كده: functions بتتنفذ **بالترتيب** على كل request قبل ما يوصل للـ controller، وكل واحدة تقدر تعدل الـ request، أو ترد على طول وتوقف السلسلة، أو تعدي للي بعدها.",
          "Picture entering a bank: security at the door checks you, the receptionist gives you a number, then you reach the teller. Each does one thing and either passes you on or stops you (\"no entry\"). Middleware is exactly that: functions run **in order** on every request before the controller, each able to modify the request, respond immediately and stop the chain, or pass to the next.",
        ),
        diagram(`
          flowchart LR
            In["Request"] --> A["requestId"]
            A --> B["logger start timer"]
            B --> C["json body parser"]
            C --> D{"auth valid?"}
            D -- no --> R401["401 response, chain stops"]
            D -- yes --> E["rate limit"]
            E --> H["Controller"]
            H --> B2["logger logs status + duration"]
            B2 --> Out["Response"]
        `),
        p(
          "ده اسمه **onion model**: كل middleware بيلف حوالين اللي بعده. الكود قبل `next()` بيشتغل والـ request داخل، والكود بعد ما الـ response يخلص بيشتغل وهو خارج — عشان كده الـ logger يقدر يقيس الوقت الكلي.",
          "This is the **onion model**: each middleware wraps the next. Code before `next()` runs on the way in, and code after the response finishes runs on the way out — which is why a logger can measure total time.",
        ),
      ]),
      sec('express', t('Middleware في Express', 'Middleware in Express'), [
        code('typescript', `
          import express from 'express';
          import { randomUUID } from 'node:crypto';

          const app = express();

          // 1) request id — so every log line of one request can be correlated
          app.use((req, res, next) => {
            req.id = req.get('x-request-id') ?? randomUUID();
            res.set('x-request-id', req.id);
            next();
          });

          // 2) timing — runs code on the way in AND on the way out
          app.use((req, res, next) => {
            const start = performance.now();
            res.on('finish', () => {
              console.log(JSON.stringify({ id: req.id, method: req.method, url: req.originalUrl, status: res.statusCode, ms: Math.round(performance.now() - start) }));
            });
            next();
          });

          // 3) built-in body parser with a size limit
          app.use(express.json({ limit: '100kb' }));

          // 4) route-level middleware: only on routes that need it
          const requireAuth: express.RequestHandler = (req, res, next) => {
            const token = req.get('authorization')?.replace(/^Bearer /, '');
            const user = token && verifyToken(token);
            if (!user) return res.status(401).json({ title: 'Unauthorized', status: 401 });
            req.user = user;
            next();
          };
          const requireRole = (role: string): express.RequestHandler => (req, res, next) =>
            req.user?.roles.includes(role) ? next() : res.status(403).json({ title: 'Forbidden', status: 403 });

          app.get('/health', (_req, res) => res.json({ ok: true }));                 // public
          app.delete('/products/:id', requireAuth, requireRole('admin'), deleteProduct);
        `, {
          notes: [
            ['8', 'لو الـ load balancer بعت request id نستخدمه، وإلا نولد واحد.', 'Reuse the load balancer\'s request id if present, otherwise generate one.'],
            ['16', '`finish` event بيتنفذ بعد ما الـ response يتبعت — ده الـ \"way out\".', 'The `finish` event fires after the response is sent — the \"way out\".'],
            ['23', 'حد للحجم: من غيره حد يبعت JSON بـ 500 MB ويوقع السيرفر.', 'A size limit: without it someone can send 500 MB of JSON and crash the server.'],
            ['30', '`return` مع الـ response — لو نسيت `return` هتنادي `next()` كمان ويحصل \"headers already sent\".', '`return` with the response — forget it and `next()` also runs, causing \"headers already sent\".'],
            ['34', 'middleware factory: function بترجع middleware عشان تاخد parameter.', 'A middleware factory: a function returning middleware so it can take a parameter.'],
          ],
          output: `{"id":"9b2c…","method":"DELETE","url":"/products/7","status":204,"ms":12}`,
        }),
        h('ترتيب الـ middleware', 'Middleware order'),
        ol(
          ["Request id / tracing (أول حاجة عشان كل اللي بعده يستخدمه)", "Request id / tracing (first, so everything after can use it)"],
          ["الـ Logging والـ timing", "Logging / timing"],
          ["Security headers (helmet) و CORS", "Security headers (helmet) and CORS"],
          ["Rate limiting (قبل الشغل التقيل)", "Rate limiting (before expensive work)"],
          ["الـ Body parsing", "Body parsing"],
          ["الـ Authentication وبعدها authorization (على مستوى الـ route)", "Authentication → authorization (route-level)"],
          ["الـ Routes والـ controllers", "Routes / controllers"],
          ["404 handler ثم error handler (آخر حاجة)", "404 handler, then the error handler (last)"],
        ),
        mistake(
          "تحط `app.use(cors())` بعد الـ routes. الـ routes هترد الأول والـ CORS headers مش هتتضاف، والـ preflight هيفشل. الـ middleware بيشتغل بترتيب التسجيل.",
          "Registering `app.use(cors())` after the routes. Routes respond first, CORS headers are never added and preflights fail. Middleware runs in registration order.",
        ),
      ]),
      sec('laravel', t('نفس الفكرة في Laravel', 'The same idea in Laravel'), [
        code('php', `
          // app/Http/Middleware/AssignRequestId.php
          class AssignRequestId
          {
              public function handle(Request $request, Closure $next): Response
              {
                  $id = $request->header('X-Request-Id') ?? (string) Str::uuid();
                  Log::withContext(['request_id' => $id]);      // every log line gets it

                  $response = $next($request);                     // way in ... controller ... way out

                  $response->headers->set('X-Request-Id', $id);
                  return $response;
              }
          }

          // bootstrap/app.php (Laravel 11+)
          ->withMiddleware(function (Middleware $middleware) {
              $middleware->prepend(AssignRequestId::class);       // global
              $middleware->alias(['role' => EnsureUserHasRole::class]);
          })

          // routes/api.php — route-level
          Route::delete('/products/{product}', [ProductController::class, 'destroy'])
              ->middleware(['auth:sanctum', 'role:admin', 'throttle:30,1']);
        `, {
          notes: [
            ['9', '`$next($request)` هو نفس `next()` في Express، بس بيرجع الـ response فتقدر تعدل عليه.', '`$next($request)` is Express\'s `next()`, but it returns the response so you can modify it.'],
            ['18', 'في Laravel 11+ التسجيل في `bootstrap/app.php` بدل `Kernel.php`.', 'In Laravel 11+ registration lives in `bootstrap/app.php` instead of `Kernel.php`.'],
            ['24', '`role:admin` بيبعت `admin` كـ parameter للـ middleware.', '`role:admin` passes `admin` as a middleware parameter.'],
          ],
        }),
        table(
          [t('النوع', 'Kind'), 'Express', 'Laravel'],
          ['Global', '`app.use(fn)`', '`$middleware->append()`'],
          [t('مجموعة routes', 'Route group'), '`router.use(fn)`', '`Route::middleware([...])->group()`'],
          [t('route واحد', 'Single route'), '`app.get(path, fn, handler)`', '`->middleware(...)`'],
          [t('بعد الـ response', 'After the response'), '`res.on(\'finish\')`', t('كود بعد `$next()` أو `terminate()`', 'Code after `$next()` or `terminate()`')],
          ['Error handling', t('`(err, req, res, next)` بـ 4 params', '`(err, req, res, next)` with 4 params'), '`->withExceptions()`'],
        ),
      ]),
      sec('when', t('امتى middleware وامتى لأ؟', 'When to use middleware, and when not to'), [
        ul(
          ["**أيوه**: حاجة cross-cutting بتتطبق على routes كتير ومش بتعتمد على business logic: logging، auth، CORS، rate limit، compression، request id، locale.", "**Yes**: cross-cutting concerns applied to many routes and independent of business logic: logging, auth, CORS, rate limiting, compression, request id, locale."],
          ["**لأ**: قواعد خاصة بـ feature واحد (\"الطلب لازم يكون pending عشان يتلغي\") — دي مكانها الـ service.", "**No**: rules specific to one feature (\"an order must be pending to be cancelled\") — those belong in the service."],
          ["**لأ**: DB queries تقيلة على كل request (زي تحميل الـ user كامل بالـ relations) — اعملها lazy أو في الـ route اللي محتاجها.", "**No**: heavy DB queries on every request (like loading the full user with relations) — make them lazy or do them only where needed."],
        ),
        best(
          "خلي كل middleware صغير وبيعمل حاجة واحدة. حطه كـ route-level لو مش محتاجه global — كل global middleware بيتنفذ على كل request حتى `/health`.",
          "Keep each middleware small and single-purpose. Make it route-level if it need not be global — every global middleware runs on every request, even `/health`.",
        ),
        warn(
          "middleware بينسى ينادي `next()` ومابيردش = الـ request يفضل معلق لحد الـ timeout. لو شفت requests بتاخد 30 ثانية بالظبط، دور على ده.",
          "A middleware that neither calls `next()` nor responds = the request hangs until timeout. If you see requests taking exactly 30 seconds, look for this.",
        ),
        info(
          "الـ frameworks الكبيرة بتقسم الفكرة لأنواع أدق: في [[nestjs]] فيه middleware و guards و interceptors و pipes و filters، كل واحد ليه مرحلة. الأساس هو نفس الـ chain.",
          "Bigger frameworks split the idea into finer kinds: [[nestjs]] has middleware, guards, interceptors, pipes and filters, each at its own stage. The foundation is the same chain.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('middleware عايز يقيس وقت الـ request كله. يسجل الوقت فين؟', 'A middleware wants to measure total request time. Where does it record the end?'),
        options: [t('قبل `next()`', 'Before `next()`'), t('في `res.on(\'finish\')`', 'In `res.on(\'finish\')`'), t('في الـ controller', 'In the controller'), t('في الـ DB', 'In the DB')],
        answer: 1,
        explanation: t('`finish` بيحصل بعد ما الـ response اتبعت بالكامل.', '`finish` fires after the response has been fully sent.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه rate limiting قبل الـ body parsing والـ auth؟', 'Why rate-limit before body parsing and auth?'),
        options: [t('مش مهم الترتيب', 'Order does not matter'), t('عشان نرفض الـ abuse قبل ما نصرف CPU على parsing و DB lookups', 'To reject abuse before spending CPU on parsing and DB lookups'), t('عشان CORS', 'Because of CORS'), t('عشان الـ logs', 'For logs')],
        answer: 1,
        explanation: t('كل ما ترفض بدري كل ما توفر موارد.', 'The earlier you reject, the more resources you save.'),
        difficulty: 'intermediate',
      },
      {
        q: t('Express: إزاي يتعرف إن الـ middleware ده error handler؟', 'Express: how is a middleware recognised as an error handler?'),
        options: [t('اسمه `error`', 'Named `error`'), t('بياخد 4 parameters `(err, req, res, next)`', 'It takes four parameters `(err, req, res, next)`'), t('بيتسجل بـ `app.error()`', 'Registered with `app.error()`'), t('بيرجع Promise', 'It returns a Promise')],
        answer: 1,
        explanation: t('Express بيعتمد على `fn.length === 4`.', 'Express relies on `fn.length === 4`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Maintenance mode middleware', 'Maintenance mode middleware'),
        difficulty: 'beginner',
        requirements: [
          t('لو `process.env.MAINTENANCE === \'1\'` رجع 503 مع `Retry-After: 600`', 'If `process.env.MAINTENANCE === \'1\'` return 503 with `Retry-After: 600`'),
          t('استثني `/health` والـ IPs اللي في `ADMIN_IPS`', 'Exempt `/health` and IPs listed in `ADMIN_IPS`'),
          t('حطه في المكان الصح في الترتيب', 'Place it correctly in the order'),
        ],
        hints: [t('`req.ip` محتاج `app.set(\'trust proxy\', 1)` لو ورا load balancer.', '`req.ip` needs `app.set(\'trust proxy\', 1)` behind a load balancer.')],
        solution: {
          lang: 'typescript',
          code: `const adminIps = new Set((process.env.ADMIN_IPS ?? '').split(',').filter(Boolean));

export const maintenance: RequestHandler = (req, res, next) => {
  if (process.env.MAINTENANCE !== '1') return next();
  if (req.path === '/health' || adminIps.has(req.ip ?? '')) return next();
  res.set('Retry-After', '600').status(503).json({ title: 'Service under maintenance', status: 503 });
};

app.set('trust proxy', 1);
app.use(requestId);
app.use(logger);
app.use(maintenance);      // early: before parsing, auth and routes
app.use(express.json());`,
        },
        explanation: t('بدري في السلسلة عشان مايتعملش أي شغل، وبعد الـ logger عشان الـ 503 تتسجل.', 'Early in the chain so no work happens, but after the logger so the 503s are logged.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ middleware pattern والـ onion model.', 'Explain the middleware pattern and the onion model.'),
        a: t(
          "سلسلة functions بتتنفذ بالترتيب على كل request؛ كل واحدة تقدر تعدل الـ request/response، ترد وتوقف السلسلة، أو تنادي `next()`. في الـ onion model كل middleware بيلف حوالين الباقي، فالكود قبل `next()` بيتنفذ داخل والكود بعده (أو على `finish`) بيتنفذ خارج — ده بيسمح بـ timing و logging و response transformation.",
          "A chain of functions run in order on every request; each can modify the request/response, respond and stop the chain, or call `next()`. In the onion model each middleware wraps the rest, so code before `next()` runs inbound and code after it (or on `finish`) runs outbound — enabling timing, logging and response transformation.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('فيه requests بتعلق لحد الـ timeout من غير errors. تدور على إيه؟', 'Some requests hang until timeout with no errors. What do you look for?'),
        a: t(
          "middleware أو handler مابيناديش `next()` ومابيردش في فرع معين (مثلاً `if` من غير `else`)، أو promise مش بتعمل resolve، أو middleware async في Express 4 رمى error من غير `next(err)`. أضيف logging بالـ request id عند كل middleware وأشوف آخر واحد وصله.",
          "A middleware or handler that neither calls `next()` nor responds in some branch (an `if` without `else`), a promise that never resolves, or an async middleware in Express 4 throwing without `next(err)`. I add request-id logging at each middleware and see the last one reached.",
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['backend-basics-layered-architecture', 'backend-basics-config-errors-logging', 'backend-basics-auth', 'express', 'laravel', 'nestjs'],
    realWorld: [
      t('الـ request id اللي بيتولد في middleware هو اللي بيربط logs الـ API بـ logs الـ microservices في أدوات زي Datadog.', 'The request id generated in middleware is what links API logs to microservice logs in tools such as Datadog.'),
      t('Laravel بيستخدم middleware groups (`web` و `api`) عشان يطبق sessions و CSRF على الـ web routes بس.', 'Laravel uses middleware groups (`web` and `api`) to apply sessions and CSRF only to web routes.'),
    ],
  },
  {
    id: 'backend-basics-config-errors-logging',
    title: t('الـ Environment Variables والـ Error Handling والـ Logging', 'Environment Variables, Error Handling and Logging'),
    summary: t(
      'التلات حاجات اللي بتفرق بين API شغال على جهازك و API شغال في الـ production: config من الـ environment مع validation، error handling مركزي بيفرق بين أخطاء متوقعة وbugs، و structured logging تقدر تدور فيه.',
      'The three things that separate an API that works on your laptop from one that runs in production: config from the environment with validation, centralised error handling that separates expected errors from bugs, and structured logs you can search.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    group,
    prerequisites: ['backend-basics-middleware'],
    objectives: [
      t('تقرا الـ config من env vars وتعمل validate ليها وقت الـ startup', 'Read config from env vars and validate it at startup'),
      t('تفرق بين operational errors و programmer errors', 'Distinguish operational errors from programmer errors'),
      t('تبني error middleware مركزي بيرجع Problem Details', 'Build a central error middleware returning Problem Details'),
      t('تكتب structured logs بـ levels و request id من غير ما تسرب secrets', 'Write structured logs with levels and request ids without leaking secrets'),
    ],
    sections: [
      sec('env', t('الـ Environment Variables', 'Environment variables'), [
        p(
          "نفس الكود بيشتغل في 3 أماكن: جهازك، الـ staging، والـ production. اللي بيتغير هو الـ **config**: الـ DB URL، الـ API keys، الـ port، الـ log level. القاعدة (من الـ 12-Factor App): **الـ config في الـ environment مش في الكود**. وعمرك ما تعمل commit لـ secret في Git — حتى لو مسحته بعدين، هيفضل في الـ history.",
          "The same code runs in three places: your laptop, staging and production. What changes is **config**: the DB URL, API keys, port, log level. The rule (from the 12-Factor App): **config lives in the environment, not the code**. Never commit a secret to Git — even if deleted later, it stays in history.",
        ),
        code('bash', `
          # .env  (local only — listed in .gitignore)
          NODE_ENV=development
          PORT=3000
          DATABASE_URL=postgres://app:secret@localhost:5432/shop
          JWT_SECRET=change-me-locally-32-chars-minimum!!
          LOG_LEVEL=debug

          # .env.example  (committed — documents what is required, no real values)
          NODE_ENV=
          PORT=3000
          DATABASE_URL=
          JWT_SECRET=
          LOG_LEVEL=info
        `),
        code('typescript', `
          // src/config.ts — the ONLY file that reads process.env
          import { z } from 'zod';

          const Env = z.object({
            NODE_ENV: z.enum(['development', 'test', 'production']),
            PORT: z.coerce.number().int().default(3000),
            DATABASE_URL: z.string().url(),
            JWT_SECRET: z.string().min(32),
            LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug']).default('info'),
          });

          const parsed = Env.safeParse(process.env);
          if (!parsed.success) {
            console.error('Invalid environment:', parsed.error.flatten().fieldErrors);
            process.exit(1);                                   // fail fast at boot, not at 3 AM
          }
          export const config = Object.freeze(parsed.data);
        `, {
          notes: [
            ['1', 'ملف واحد بس بيقرا `process.env` — باقي الكود بيستخدم `config` typed.', 'Only one file reads `process.env` — the rest of the code uses the typed `config`.'],
            ['7', '`coerce` لأن كل env vars strings.', '`coerce` because every env var is a string.'],
            ['8', 'لو الـ URL غلط هتعرف وقت الـ deploy مش أول ما مستخدم يطلب.', 'A malformed URL is caught at deploy time, not on the first user request.'],
            ['16', 'Fail fast: السيرفر مايقومش أصلاً بـ config ناقص.', 'Fail fast: the server refuses to start with missing config.'],
          ],
        }),
        code('bash', `
          node --env-file=.env dist/server.js        # Node 20.6+: no dotenv package needed
        `),
        info(
          "في Laravel نفس الفكرة: `.env` بيتقرا بـ `env()` **جوه ملفات `config/*.php` بس**، وباقي الكود يستخدم `config('services.stripe.key')`. السبب: `php artisan config:cache` بيخلي `env()` برة الـ config files يرجع `null`.",
          "Laravel follows the same idea: `.env` is read with `env()` **only inside `config/*.php` files**, and the rest of the code uses `config('services.stripe.key')`. Reason: after `php artisan config:cache`, `env()` outside config files returns `null`.",
        ),
        warn(
          "في الـ production الـ secrets مش في ملف `.env` على السيرفر لو تقدر — استخدم secret manager (AWS Secrets Manager، Vault، Doppler) أو secrets الـ platform (Kubernetes Secrets، Render/Fly env).",
          "In production avoid a `.env` file on the server where you can — use a secret manager (AWS Secrets Manager, Vault, Doppler) or platform secrets (Kubernetes Secrets, Render/Fly env).",
        ),
      ]),
      sec('errors', t('الـ Error Handling', 'Error handling'), [
        p(
          "مش كل الأخطاء زي بعض. **Operational errors** متوقعة وجزء من الشغل العادي: المستخدم بعت داتا غلط، المنتج مش موجود، الـ payment gateway رفض. دي بنرد عليها برسالة واضحة و status 4xx (أو 503). **Programmer errors** bugs: `undefined is not a function`، query غلط. دي بنرد عليها بـ 500 عام **من غير تفاصيل**، ونسجلها كاملة، ونصلحها.",
          "Not all errors are equal. **Operational errors** are expected and part of normal operation: bad user input, a missing product, a declined payment. We answer with a clear message and a 4xx (or 503). **Programmer errors** are bugs: `undefined is not a function`, a broken query. We answer with a generic 500 **without details**, log everything, and fix them.",
        ),
        code('typescript', `
          // src/errors.ts
          export class AppError extends Error {
            constructor(public status: number, public title: string, public detail?: string, public extra?: Record<string, unknown>) {
              super(detail ?? title);
            }
          }
          export class NotFoundError extends AppError { constructor(what: string) { super(404, 'Not Found', what + ' was not found'); } }
          export class ConflictError extends AppError { constructor(detail: string) { super(409, 'Conflict', detail); } }
          export class ForbiddenError extends AppError { constructor() { super(403, 'Forbidden'); } }

          // src/middleware/error-handler.ts — registered LAST
          export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
            if (err instanceof ZodError) {
              return res.status(422).type('application/problem+json').json({
                title: 'Validation failed', status: 422, errors: err.flatten().fieldErrors,
              });
            }
            if (err instanceof AppError) {
              req.log.warn({ err: { name: err.name, message: err.message } }, 'operational error');
              return res.status(err.status).type('application/problem+json').json({ title: err.title, status: err.status, detail: err.detail, ...err.extra });
            }
            req.log.error({ err }, 'unhandled error');                       // full stack in logs
            res.status(500).type('application/problem+json').json({
              title: 'Internal Server Error', status: 500, requestId: req.id,  // no stack, no SQL to the client
            });
          };

          // 404 for unknown routes — just before errorHandler
          app.use((req, res) => res.status(404).json({ title: 'Route not found', status: 404 }));
          app.use(errorHandler);

          // last line of defence
          process.on('unhandledRejection', (reason) => { logger.fatal({ reason }, 'unhandledRejection'); process.exit(1); });
        `, {
          notes: [
            ['3', 'error class أساسية فيها الـ status — الـ services بترمي subclasses بأسماء domain.', 'A base error class carrying a status — services throw domain-named subclasses.'],
            ['20', 'الأخطاء المتوقعة `warn` مش `error` — عشان الـ alerts ماتضربش على كل 404.', 'Expected errors are `warn`, not `error` — so alerts do not fire on every 404.'],
            ['25', 'الـ `requestId` بيخلي المستخدم يبعتلك رقم تدور بيه في الـ logs.', 'The `requestId` lets a user send you an id to search the logs with.'],
            ['34', 'بعد unhandled rejection الـ process ممكن يبقى في حالة مش معروفة — اقفل وخلي الـ process manager يعيد التشغيل.', 'After an unhandled rejection the process may be in an unknown state — exit and let the process manager restart it.'],
          ],
        }),
        mistake(
          "`res.status(500).json({ error: err.message, stack: err.stack })` في الـ production. بتسرب أسماء جداول، paths، وأحياناً connection strings للمهاجم.",
          "`res.status(500).json({ error: err.message, stack: err.stack })` in production. You leak table names, file paths and sometimes connection strings to attackers.",
        ),
        mistake(
          "`try { ... } catch (e) {}` فاضي. الـ error اختفى ومحدش هيعرف ليه الطلب مش بيتحفظ. يا تتعامل معاه فعلاً، يا تسيبه يطلع للـ error middleware.",
          "An empty `try { ... } catch (e) {}`. The error vanishes and nobody knows why orders are not saved. Either handle it for real or let it bubble to the error middleware.",
        ),
      ]),
      sec('logging', t('الـ Logging', 'Logging'), [
        p(
          "`console.log('user created')` على جهازك كويس. في الـ production عندك 10 instances و مليون سطر في اليوم — محتاج تدور: \"كل الأخطاء للمستخدم 42 امبارح بين 3 و 4\". عشان كده بنكتب **structured logs**: كل سطر JSON فيه `level` و `time` و `requestId` و حقول ثابتة، وأداة (Loki، ELK، Datadog، CloudWatch) بتعمل indexing.",
          "`console.log('user created')` is fine locally. In production you have ten instances and a million lines a day — you need to search: \"all errors for user 42 yesterday between 3 and 4\". So we write **structured logs**: each line is JSON with `level`, `time`, `requestId` and consistent fields, indexed by a tool (Loki, ELK, Datadog, CloudWatch).",
        ),
        code('typescript', `
          import pino from 'pino';
          import pinoHttp from 'pino-http';

          export const logger = pino({
            level: config.LOG_LEVEL,
            redact: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.token'],
            transport: config.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
          });

          app.use(pinoHttp({ logger, genReqId: (req) => req.headers['x-request-id'] ?? crypto.randomUUID() }));

          // inside a service
          req.log.info({ orderId: order.id, totalCents: order.totalCents }, 'order placed');
        `, {
          notes: [
            ['6', '`redact` بيمسح الـ tokens والـ passwords من الـ logs أوتوماتيك.', '`redact` strips tokens and passwords from logs automatically.'],
            ['7', 'pretty للقراية محلياً، JSON خام في الـ production.', 'Pretty for reading locally, raw JSON in production.'],
            ['13', 'الحقول الأول (object) والرسالة ثابتة — عشان تقدر تعمل filter بـ `orderId`.', 'Fields first (object) with a constant message — so you can filter by `orderId`.'],
          ],
          output: `{"level":30,"time":1764500000000,"reqId":"9b2c...","orderId":"o_81","totalCents":45000,"msg":"order placed"}`,
        }),
        table(
          ['Level', t('امتى', 'When'), t('مثال', 'Example')],
          ['fatal', t('التطبيق هيقع', 'The app is about to die'), t('الـ DB مش متاحة وقت الـ boot', 'DB unreachable at boot')],
          ['error', t('bug أو فشل محتاج تدخل', 'A bug or failure needing attention'), t('500، job فشل بعد كل الـ retries', 'A 500, a job failing after all retries')],
          ['warn', t('حاجة غريبة بس متعامل معاها', 'Something odd but handled'), t('retry نجح، rate limit اتضرب، 4xx', 'A retry succeeded, rate limit hit, 4xx')],
          ['info', t('أحداث business مهمة', 'Significant business events'), t('order placed، user registered، server started', 'Order placed, user registered, server started')],
          ['debug', t('تفاصيل للتطوير', 'Development detail'), t('الـ SQL، الـ payloads (مقفول في الـ production)', 'SQL, payloads (off in production)')],
        ),
        best(
          "Log الـ **أحداث** مش الـ **خطوات**: \"order placed {orderId, total}\" أحسن من 10 سطور \"entering function X\". وكل سطر لازم فيه `requestId` عشان تجمع قصة request واحد.",
          "Log **events**, not **steps**: \"order placed {orderId, total}\" beats ten lines of \"entering function X\". Every line must carry `requestId` so you can assemble one request's story.",
        ),
        warn(
          "عمرك ما تعمل log لـ passwords أو tokens أو أرقام كروت أو بيانات شخصية حساسة كاملة. الـ logs بتتنسخ لأماكن كتير وناس كتير بتقراها — ده كمان مخالفة لقوانين حماية البيانات.",
          "Never log passwords, tokens, card numbers or full sensitive personal data. Logs are copied to many places and read by many people — it also breaches data-protection law.",
        ),
        tip(
          "الـ logs جزء من **observability** مع الـ metrics (عدد الـ requests، latency p95) والـ traces (OpenTelemetry). الـ logs بتقولك *إيه* حصل، الـ metrics *قد إيه*، والـ traces *فين* الوقت راح.",
          "Logs are one part of **observability**, alongside metrics (request count, p95 latency) and traces (OpenTelemetry). Logs tell you *what* happened, metrics *how much*, traces *where* time went.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('مين الملف الوحيد اللي المفروض يقرا `process.env`؟', 'Which file should be the only one reading `process.env`?'),
        options: [t('كل controller', 'Every controller'), t('ملف config واحد بيعمل validate ويصدر object typed', 'One config file that validates and exports a typed object'), t('الـ routes', 'The routes'), t('الـ tests', 'The tests')],
        answer: 1,
        explanation: t('نقطة واحدة = validation واحد و types واحدة و fail fast.', 'One entry point = one validation, one set of types and fail-fast behaviour.'),
        difficulty: 'beginner',
      },
      {
        q: t('`TypeError: cannot read properties of undefined` في الـ production. نرجع للعميل إيه؟', '`TypeError: cannot read properties of undefined` in production. What does the client get?'),
        options: [t('الرسالة والـ stack', 'The message and stack'), t('500 عام مع requestId، والتفاصيل في الـ logs', 'A generic 500 with a requestId; details go to the logs'), t('400', '400'), t('200 فاضي', 'An empty 200')],
        answer: 1,
        explanation: t('ده programmer error؛ التفاصيل للفريق بس.', 'This is a programmer error; details are for the team only.'),
        difficulty: 'beginner',
      },
      {
        q: t('404 لمنتج مش موجود يتسجل بأنهي level؟', 'At which level should a 404 for a missing product be logged?'),
        options: ['fatal', 'error', t('warn أو info', 'warn or info'), t('مايتسجلش خالص أبداً', 'Never logged at all')],
        answer: 2,
        explanation: t('خطأ متوقع؛ لو `error` الـ alerts هتبقى noise.', 'An expected error; logging it as `error` turns alerts into noise.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Config + errors لـ API صغير', 'Config + errors for a small API'),
        difficulty: 'intermediate',
        requirements: [
          t('`config.ts` بيطلب `DATABASE_URL` و `PORT` و `CORS_ORIGINS` (comma-separated → array)', '`config.ts` requiring `DATABASE_URL`, `PORT` and `CORS_ORIGINS` (comma-separated → array)'),
          t('`PaymentDeclinedError` يرجع 402 مع `declineCode`', '`PaymentDeclinedError` returning 402 with `declineCode`'),
          t('الـ error handler يسجل الـ 5xx بـ `error` والـ 4xx بـ `warn`', 'The error handler logs 5xx as `error` and 4xx as `warn`'),
        ],
        hints: [t('`z.string().transform(s => s.split(\',\'))`.', '`z.string().transform(s => s.split(\',\'))`.')],
        solution: {
          lang: 'typescript',
          code: `const Env = z.object({
  DATABASE_URL: z.string().url(),
  PORT: z.coerce.number().default(3000),
  CORS_ORIGINS: z.string().transform((s) => s.split(',').map((o) => o.trim()).filter(Boolean)),
});
export const config = Env.parse(process.env);

export class PaymentDeclinedError extends AppError {
  constructor(declineCode: string) {
    super(402, 'Payment declined', 'Your card was declined', { declineCode });
  }
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const status = err instanceof AppError ? err.status : 500;
  if (status >= 500) req.log.error({ err }, 'request failed');
  else req.log.warn({ status, title: err.title }, 'request rejected');
  const body = err instanceof AppError
    ? { title: err.title, status, detail: err.detail, ...err.extra }
    : { title: 'Internal Server Error', status, requestId: req.id };
  res.status(status).type('application/problem+json').json(body);
};`,
        },
        explanation: t('الـ `extra` بيسمح بحقول إضافية زي `declineCode` من غير ما نكسر شكل Problem Details.', '`extra` allows additional fields such as `declineCode` without breaking the Problem Details shape.'),
      },
    ],
    interview: [
      {
        q: t('إزاي بتتعامل مع الأخطاء في Node/Express API؟', 'How do you handle errors in a Node/Express API?'),
        a: t(
          "Custom error classes للأخطاء المتوقعة فيها status، الـ services بترميها، و error middleware واحد في الآخر بيحولها لـ Problem Details. أي حاجة مش معروفة = 500 عام مع requestId والتفاصيل في الـ logs. Express 5 بيمسك async errors لوحده. وعلى مستوى الـ process: `unhandledRejection` و `uncaughtException` يعملوا log ثم exit والـ orchestrator يعيد التشغيل.",
          "Custom error classes with a status for expected errors, thrown by services, and one error middleware at the end converting them to Problem Details. Anything unknown = a generic 500 with a requestId and details in the logs. Express 5 catches async errors on its own. At process level, `unhandledRejection` and `uncaughtException` log then exit, and the orchestrator restarts.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('مستخدم بيقول \"الطلب فشل\". إزاي تلاقي السبب؟', 'A user says \"my order failed\". How do you find the cause?'),
        a: t(
          "أطلب منه الـ requestId اللي ظاهر في رسالة الخطأ (أو أدور بالـ userId والوقت)، أعمل search في الـ structured logs بالـ id ده فألاقي كل السطور من الـ middleware للـ service، ولو فيه tracing أشوف الـ span اللي فشل في أنهي service.",
          "Ask for the requestId shown in the error message (or search by userId and time), search the structured logs by that id to see every line from middleware to service, and if tracing exists, find which span failed in which service.",
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['backend-basics-middleware', 'backend-basics-layered-architecture', 'api-design-validation-errors', 'express', 'node'],
    realWorld: [
      t('Sentry بيمسك الـ programmer errors مع الـ stack والـ request context ويبعت alert.', 'Sentry captures programmer errors with stack and request context and sends alerts.'),
      t('تسريب AWS keys في GitHub بيتعمله scan من bots في دقايق — عشان كده `.env` في `.gitignore` دايماً.', 'Leaked AWS keys on GitHub are scanned by bots within minutes — which is why `.env` always goes in `.gitignore`.'),
    ],
  },
  {
    id: 'backend-basics-data-access',
    title: t('طبقة الـ Data Access: الـ Backend بيكلم الـ Database إزاي', 'The Data Access Layer: How the Backend Talks to the Database'),
    summary: t(
      'من الـ connection pool للـ query: raw SQL مقابل query builder مقابل ORM، الـ parameterized queries ضد SQL injection، الـ transactions، الـ migrations، ومشكلة N+1 — الأساسيات اللي هتحتاجها في أي framework.',
      'From connection pool to query: raw SQL vs query builder vs ORM, parameterised queries against SQL injection, transactions, migrations, and the N+1 problem — the fundamentals you need in any framework.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group,
    prerequisites: ['backend-basics-layered-architecture'],
    objectives: [
      t('تفهم الـ connection pool وليه مهم', 'Understand the connection pool and why it matters'),
      t('تختار بين raw SQL و query builder و ORM', 'Choose between raw SQL, a query builder and an ORM'),
      t('تكتب queries آمنة من SQL injection وتستخدم transactions', 'Write injection-safe queries and use transactions'),
      t('تعرف الـ migrations ومشكلة N+1', 'Know migrations and the N+1 problem'),
    ],
    sections: [
      sec('pool', t('الـ Connection pool', 'The connection pool'), [
        p(
          "فتح connection جديد للـ DB مكلف: TCP handshake، TLS، authentication — ممكن 20–50ms. لو عملت ده مع كل request هتضيع وقت وهتوصل لحد الـ connections بتاع الـ DB بسرعة (PostgreSQL default = 100). الحل: **pool** — مجموعة connections مفتوحة جاهزة، كل request بيستلف واحد ويرجعه. زي تاكسيات واقفة في الموقف بدل ما تستنى تاكسي يتصنع.",
          "Opening a new DB connection is expensive: TCP handshake, TLS, authentication — perhaps 20–50ms. Do it per request and you waste time and quickly hit the DB's connection limit (PostgreSQL default = 100). The fix is a **pool** — a set of open connections ready to use; each request borrows one and returns it. Like taxis waiting at a rank instead of building a new taxi for each passenger.",
        ),
        code('typescript', `
          import { Pool } from 'pg';
          export const pool = new Pool({
            connectionString: config.DATABASE_URL,
            max: 10,                         // per process — 4 instances x 10 = 40 connections
            idleTimeoutMillis: 30_000,
            connectionTimeoutMillis: 5_000,  // fail fast if the pool is exhausted
          });
          // graceful shutdown
          process.on('SIGTERM', async () => { await server.close(); await pool.end(); });
        `, {
          notes: [
            ['5', 'احسب: عدد الـ instances × `max` لازم يبقى أقل من حد الـ DB.', 'Compute: instances × `max` must stay below the DB limit.'],
            ['9', 'اقفل الـ pool لما السيرفر يقفل عشان الـ connections ماتفضلش معلقة.', 'Close the pool on shutdown so connections are not left dangling.'],
          ],
        }),
        info(
          "في PHP-FPM كل request process منفصل، فالـ pooling بيتعمل بشكل مختلف (persistent connections أو PgBouncer قدام الـ DB). في Serverless نفس المشكلة — بتستخدم RDS Proxy أو PgBouncer.",
          "In PHP-FPM each request is a separate process, so pooling works differently (persistent connections or PgBouncer in front of the DB). Serverless has the same issue — use RDS Proxy or PgBouncer.",
        ),
      ]),
      sec('styles', t('Raw SQL ولا Query Builder ولا ORM؟', 'Raw SQL, query builder or ORM?'), [
        code('typescript', `
          // 1) raw SQL (pg) — parameterised
          const { rows } = await pool.query('SELECT id, name FROM products WHERE category_id = $1 AND price_cents < $2', [catId, max]);

          // 2) query builder (Kysely / Knex) — SQL shape, built in code, type-safe
          const products = await db.selectFrom('products').select(['id', 'name'])
            .where('category_id', '=', catId).where('price_cents', '<', max).execute();

          // 3) ORM (Prisma) — objects and relations
          const products2 = await prisma.product.findMany({
            where: { categoryId: catId, priceCents: { lt: max } },
            select: { id: true, name: true },
          });
        `),
        table(
          ['', 'Raw SQL', 'Query builder', 'ORM'],
          [t('التحكم', 'Control'), t('كامل', 'Full'), t('عالي', 'High'), t('أقل', 'Lower')],
          [t('الإنتاجية في CRUD', 'CRUD productivity'), t('قليلة', 'Low'), t('متوسطة', 'Medium'), t('عالية', 'High')],
          [t('الـ queries المعقدة', 'Complex queries'), t('الأسهل', 'Easiest'), t('كويس', 'Good'), t('ممكن تحتاج raw', 'May need raw')],
          [t('أمثلة', 'Examples'), '`pg`, `mysql2`, PDO', 'Kysely, Knex, Laravel Query Builder', 'Prisma, TypeORM, Mongoose, Eloquent'],
        ),
        p(
          "الاختيار العملي: ORM للـ CRUD العادي (أغلب الشغل)، والـ raw SQL أو query builder للتقارير والـ queries المعقدة. المهم إن ده كله يبقى جوه الـ repositories ([[backend-basics-layered-architecture]]) فالباقي مايفرقش معاه.",
          "The practical choice: an ORM for everyday CRUD (most of the work), and raw SQL or a query builder for reports and complex queries. What matters is that all of it lives inside repositories ([[backend-basics-layered-architecture]]) so the rest of the code does not care.",
        ),
      ]),
      sec('injection', t('SQL injection والـ parameterized queries', 'SQL injection and parameterised queries'), [
        code('typescript', `
          // NEVER: string concatenation
          const email = req.body.email;                  // attacker sends:  ' OR '1'='1
          await pool.query("SELECT * FROM users WHERE email = '" + email + "'");
          // -> SELECT * FROM users WHERE email = '' OR '1'='1'   => returns every user

          // ALWAYS: placeholders — the driver sends SQL and values separately
          await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        `, {
          notes: [
            ['3', 'الـ input بقى جزء من الـ SQL نفسه — المهاجم بيغير معنى الـ query.', 'The input became part of the SQL itself — the attacker changes the query\'s meaning.'],
            ['7', 'الـ DB بتتعامل مع `$1` كقيمة دايماً، عمرها ما تبقى كود.', 'The DB always treats `$1` as a value, never as code.'],
          ],
        }),
        warn(
          "الـ ORMs بتحميك افتراضياً، بس فيها أبواب خلفية: `prisma.$queryRawUnsafe`، `DB::raw()` و `whereRaw()` في Laravel، `sequelize.literal`. لو استخدمتهم بـ string concatenation رجعت للمشكلة. وأسماء الأعمدة في `ORDER BY` مابتتعملش parameterize — استخدم allowlist.",
          "ORMs protect you by default but have back doors: `prisma.$queryRawUnsafe`, Laravel's `DB::raw()` and `whereRaw()`, `sequelize.literal`. Use them with string concatenation and the problem returns. Column names in `ORDER BY` cannot be parameterised — use an allowlist.",
        ),
      ]),
      sec('tx', t('الـ Transactions', 'Transactions'), [
        p(
          "تحويل فلوس: اخصم من A وضيف لـ B. لو السيرفر وقع بين الخطوتين، الفلوس اختفت. الـ **transaction** بتضمن إن العمليات كلها تنجح مع بعض أو تترجع كلها (**atomicity** من ACID).",
          "A money transfer: debit A, credit B. If the server crashes between the steps, money vanishes. A **transaction** guarantees all operations succeed together or are all rolled back (**atomicity** in ACID).",
        ),
        code('typescript', `
          // Prisma interactive transaction
          await prisma.$transaction(async (tx) => {
            const product = await tx.product.update({
              where: { id: productId, stock: { gte: qty } },     // conditional update = no overselling
              data: { stock: { decrement: qty } },
            });
            await tx.order.create({ data: { userId, productId, qty, totalCents: product.priceCents * qty } });
          });
          // if update finds no row (stock too low) it throws -> everything rolls back
        `, {
          notes: [
            ['4', 'الشرط جوه الـ UPDATE نفسه بيمنع race condition لما اتنين يشتروا آخر قطعة في نفس اللحظة.', 'The condition inside the UPDATE prevents a race when two people buy the last item at the same instant.'],
          ],
        }),
        code('php', `
          DB::transaction(function () use ($productId, $qty, $user) {
              $affected = Product::whereKey($productId)->where('stock', '>=', $qty)->decrement('stock', $qty);
              if ($affected === 0) throw new OutOfStockException();
              Order::create(['user_id' => $user->id, 'product_id' => $productId, 'qty' => $qty]);
          });
        `, { title: t('نفس الفكرة في Laravel', 'The same idea in Laravel') }),
        mistake(
          "تنادي API خارجي (payment، email) جوه transaction. الـ transaction هتفضل مفتوحة ثواني ماسكة locks، ولو الـ DB عملت rollback الإيميل اتبعت خلاص. اعمل الـ side effects بعد الـ commit (أو بـ outbox pattern).",
          "Calling an external API (payment, email) inside a transaction. It stays open for seconds holding locks, and if the DB rolls back the email has already been sent. Perform side effects after commit (or via the outbox pattern).",
        ),
      ]),
      sec('migrations-n1', t('الـ Migrations ومشكلة N+1', 'Migrations and the N+1 problem'), [
        p(
          "**Migrations** = تغييرات الـ schema كملفات متسلسلة في Git (`20261130_add_stock_to_products`). كل البيئات بتمشي على نفس الخطوات بنفس الترتيب، ومحدش بيعدل الـ production DB بإيده. الأدوات: `prisma migrate`، `php artisan migrate`، Knex/TypeORM migrations.",
          "**Migrations** = schema changes as sequential files in Git (`20261130_add_stock_to_products`). Every environment applies the same steps in the same order, and nobody edits the production DB by hand. Tools: `prisma migrate`, `php artisan migrate`, Knex/TypeORM migrations.",
        ),
        code('typescript', `
          // N+1: 1 query for orders + 1 query PER order for its user
          const orders = await prisma.order.findMany({ take: 50 });
          for (const o of orders) o.user = await prisma.user.findUnique({ where: { id: o.userId } }); // 50 queries!

          // fix: eager loading -> 2 queries total (or 1 JOIN)
          const ordersWithUsers = await prisma.order.findMany({ take: 50, include: { user: true } });
        `, {
          notes: [
            ['3', '51 query لصفحة واحدة. مع 1000 order = 1001 query.', '51 queries for one page. With 1000 orders = 1001 queries.'],
            ['6', 'في Laravel: `Order::with(\'user\')->paginate()`.', 'In Laravel: `Order::with(\'user\')->paginate()`.'],
          ],
        }),
        best(
          "فعّل query logging في الـ development (Prisma `log: ['query']`، Laravel Debugbar/Telescope) وبص على عدد الـ queries لكل request. لو بيكبر مع عدد العناصر في الصفحة = N+1.",
          "Enable query logging in development (Prisma `log: ['query']`, Laravel Debugbar/Telescope) and watch the query count per request. If it grows with the number of items on the page = N+1.",
        ),
        tip(
          "التعمق في الـ indexes والـ normalization والـ query plans في [[sql]] و [[db-design]] و [[mongodb]].",
          "Deep dives into indexes, normalisation and query plans are in [[sql]], [[db-design]] and [[mongodb]].",
        ),
        ul(
          ["الـ migration اللي اتعملها deploy ماتتعدلش — اعمل migration جديدة.", "Never edit a migration that has been deployed — write a new one."],
          ["التغييرات الخطرة (rename column) بتتعمل على خطوات: add new → backfill → switch code → drop old.", "Risky changes (renaming a column) go in steps: add new → backfill → switch code → drop old."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('4 instances كل واحدة pool بـ `max: 30`، والـ DB حدها 100. المشكلة؟', '4 instances each with a pool `max: 30`, DB limit 100. The problem?'),
        options: [t('مفيش', 'None'), t('ممكن يطلبوا 120 connection ويترفضوا', 'They may request 120 connections and be refused'), t('الـ pool هيبقى بطيء', 'The pool will be slow'), t('الـ TLS هيفشل', 'TLS will fail')],
        answer: 1,
        explanation: t('instances × max لازم أقل من حد الـ DB مع هامش للـ migrations والأدوات.', 'instances × max must stay below the DB limit with headroom for migrations and tools.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحد بيحمي من SQL injection؟', 'Which protects against SQL injection?'),
        options: [t('escape بإيدك بـ replace', 'Manual escaping with replace'), t('Parameterized queries / placeholders', 'Parameterised queries / placeholders'), t('HTTPS', 'HTTPS'), t('JWT', 'JWT')],
        answer: 1,
        explanation: t('القيم بتتبعت منفصلة عن الـ SQL فمستحيل تتنفذ ككود.', 'Values travel separately from the SQL so they can never execute as code.'),
        difficulty: 'beginner',
      },
      {
        q: t('صفحة بتعرض 20 post مع اسم الكاتب وبتعمل 21 query. ده اسمه؟', 'A page showing 20 posts with author names runs 21 queries. This is called?'),
        options: [t('Deadlock', 'Deadlock'), t('N+1', 'N+1'), t('Race condition', 'Race condition'), t('Connection leak', 'Connection leak')],
        answer: 1,
        explanation: t('الحل eager loading (`include` / `with`).', 'The fix is eager loading (`include` / `with`).'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('تحويل رصيد آمن', 'A safe balance transfer'),
        difficulty: 'intermediate',
        requirements: [
          t('function `transfer(fromId, toId, cents)` بـ `pg` و transaction صريحة (BEGIN/COMMIT/ROLLBACK)', 'A `transfer(fromId, toId, cents)` function using `pg` with an explicit transaction (BEGIN/COMMIT/ROLLBACK)'),
          t('ارفض لو الرصيد مش كفاية من غير race condition', 'Reject insufficient balance without a race condition'),
          t('رجع الـ connection للـ pool في كل الحالات', 'Release the connection back to the pool in every case'),
        ],
        hints: [t('`pool.connect()` بيديك client واحد؛ الـ transaction لازم تبقى على نفس الـ client.', '`pool.connect()` gives one client; the transaction must run on that same client.')],
        solution: {
          lang: 'typescript',
          code: `export async function transfer(fromId: string, toId: string, cents: number) {
  if (cents <= 0) throw new AppError(422, 'Amount must be positive');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const debit = await client.query(
      'UPDATE accounts SET balance_cents = balance_cents - $1 WHERE id = $2 AND balance_cents >= $1',
      [cents, fromId],
    );
    if (debit.rowCount === 0) throw new AppError(409, 'Insufficient balance');
    await client.query('UPDATE accounts SET balance_cents = balance_cents + $1 WHERE id = $2', [cents, toId]);
    await client.query('INSERT INTO ledger (from_id, to_id, cents) VALUES ($1, $2, $3)', [fromId, toId, cents]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}`,
        },
        explanation: t('الشرط `balance_cents >= $1` جوه الـ UPDATE بيخلي الفحص والخصم عملية واحدة atomic، و `finally` بيضمن إن الـ connection يرجع حتى لو حصل error.', 'The `balance_cents >= $1` condition inside the UPDATE makes check-and-debit one atomic step, and `finally` guarantees the connection is released even on error.'),
      },
    ],
    interview: [
      {
        q: t('ORM ولا raw SQL؟', 'ORM or raw SQL?'),
        a: t(
          "ORM للإنتاجية في الـ CRUD والـ relations والـ migrations والـ type safety، مع الوعي بتكلفته (N+1، queries مش متوقعة). Raw SQL أو query builder للتقارير والـ queries المعقدة والأداء الحساس. الاتنين جوه repositories، ودايماً parameterized.",
          "An ORM for CRUD productivity, relations, migrations and type safety, while staying aware of its costs (N+1, unexpected queries). Raw SQL or a query builder for reports, complex queries and performance-critical paths. Both live inside repositories and are always parameterised.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تمنع إن منتج يتباع أكتر من المخزون لما اتنين يشتروا في نفس اللحظة؟', 'How do you prevent overselling when two people buy at the same instant?'),
        a: t(
          "Conditional atomic update: `UPDATE products SET stock = stock - 1 WHERE id = ? AND stock >= 1` جوه transaction وأتشيك على عدد الصفوف المتأثرة. بدائل: `SELECT ... FOR UPDATE` (pessimistic lock) أو version column (optimistic locking). الفحص في الكود قبل الـ update لوحده مش كفاية.",
          "A conditional atomic update: `UPDATE products SET stock = stock - 1 WHERE id = ? AND stock >= 1` inside a transaction, checking affected rows. Alternatives: `SELECT ... FOR UPDATE` (pessimistic locking) or a version column (optimistic locking). A check in code before the update is not enough on its own.",
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['backend-basics-layered-architecture', 'backend-basics-config-errors-logging', 'sql', 'db-design', 'mongodb', 'express'],
    realWorld: [
      t('Heroku و Supabase بيحطوا PgBouncer قدام PostgreSQL عشان الـ apps اللي فيها instances كتير.', 'Heroku and Supabase put PgBouncer in front of PostgreSQL for apps with many instances.'),
      t('أغلب حوادث تسريب البيانات الكبيرة في الماضي كانت SQL injection من string concatenation.', 'Many of the largest historical data breaches came from SQL injection via string concatenation.'),
    ],
  },
];
