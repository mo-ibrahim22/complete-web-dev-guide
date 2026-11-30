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
];
