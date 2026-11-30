import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-express',
    title: t('أسئلة إنترفيو: Express.js', 'Interview Questions: Express.js'),
    summary: t(
      'الـ middleware chain، الـ routing، الـ error handling (و Express 5)، الـ validation، الـ auth، الأمان، هيكلة المشروع، والـ testing.',
      'The middleware chain, routing, error handling (and Express 5), validation, auth, security, project structure, and testing.',
    ),
    difficulty: 'intermediate',
    minutes: 28,
    group: t('الباك إند', 'Backend'),
    prerequisites: ['express', 'interview-prep-node'],
    objectives: [
      t('تشرح الـ middleware pipeline و `next()` بدقة', 'Explain the middleware pipeline and `next()` precisely'),
      t('تبني error handling مركزي صح في Express 4 و 5', 'Build correct centralized error handling in Express 4 and 5'),
      t('تهيكل Express API قابل للـ testing والتوسع', 'Structure a testable, scalable Express API'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'Express صغير جدًا: routing + middleware. عشان كده الأسئلة مش عن الـ API بتاعه قد ما هي عن **إزاي بتبني** فوقه: ترتيب الـ middleware، الـ errors في الـ async code، الهيكلة (routes/controllers/services)، والأمان. راجع [[express]] و [[interview-prep-node]].',
          'Express is tiny: routing + middleware. So the questions are less about its API and more about **how you build** on top of it: middleware order, errors in async code, structure (routes/controllers/services), and security. Review [[express]] and [[interview-prep-node]].',
        ),
        table(
          [t('الموضوع', 'Topic'), t('سؤال نموذجي', 'Typical question')],
          ['Middleware', t('إيه اللي يحصل لو مانادتش `next()`؟', 'What happens if you never call `next()`?')],
          ['Errors', t('ليه الـ error handler بياخد 4 arguments؟', 'Why does the error handler take 4 arguments?')],
          ['Structure', t('فين الـ business logic؟', 'Where does business logic live?')],
          ['Security', 'helmet, CORS, rate limit, injection'],
          ['Testing', 'supertest, app vs server split'],
        ),
        tip(
          'اذكر Express 5 (stable من آخر 2024): الـ rejected promises من الـ handlers بتروح للـ error middleware تلقائيًا، وتغييرات في syntax الـ path (`/*splat` بدل `*`). ده بيبين إنك متابع.',
          'Mention Express 5 (stable since late 2024): rejected promises from handlers reach the error middleware automatically, and path syntax changed (`/*splat` instead of `*`). It shows you keep up.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('إيه هو الـ middleware في Express؟ وإيه اللي يحصل لو مانادتش `next()`؟', 'What is middleware in Express, and what happens if you never call `next()`?'),
        a: t('Middleware = function `(req, res, next)` بتتنفذ بالترتيب اللي اتسجلت بيه. كل واحدة تقدر: تعدل `req`/`res`، تنهي الـ response (`res.json`)، أو تنادي `next()` تعدّي للي بعدها، أو `next(err)` تقفز للـ error handlers. لو لا رديت ولا ناديت `next()` الـ request هيفضل معلق لحد timeout عند الـ client. الـ routes نفسها middleware في آخر السلسلة. `next("route")` بتتخطى باقي الـ handlers في نفس الـ route.', 'Middleware is a `(req, res, next)` function executed in registration order. Each can: modify `req`/`res`, end the response (`res.json`), call `next()` to continue, or `next(err)` to jump to error handlers. If it neither responds nor calls `next()`, the request hangs until the client times out. Routes themselves are middleware at the end of the chain. `next("route")` skips the remaining handlers of the same route.'),
        level: 'beginner',
        kind: 'concept',
        code: { lang: 'javascript', code: `app.use(express.json({ limit: '1mb' }));   // 1. parse body
app.use(requestId);                           // 2. attach req.id
app.use('/api/admin', requireAdmin);          // 3. only for /api/admin/*
app.use('/api', apiRouter);                   // 4. routes
app.use(notFound);                            // 5. nothing matched
app.use(errorHandler);                        // 6. (err, req, res, next)` },
        followUps: [t('الترتيب ده مهم ليه؟ إيه اللي يحصل لو `express.json()` اتسجل بعد الـ router؟', 'Why does order matter? What if `express.json()` is registered after the router?')],
        mistakes: [t('تنادي `next()` بعد ما ترد فيحصل "Cannot set headers after they are sent"', 'Calling `next()` after responding, causing "Cannot set headers after they are sent"')],
      },
      {
        q: t('اشرح الـ error handling في Express. ليه الـ async errors كانت بتضيع في Express 4؟', 'Explain error handling in Express. Why were async errors lost in Express 4?'),
        a: t('الـ error middleware بيتعرف بإن ليه **4** parameters `(err, req, res, next)` وبيتسجل في الآخر. في Express 4، لو async handler عمل throw أو promise اتعملها reject، Express مابيمسكهاش (هو بيلف الـ call في try/catch متزامن بس) فيحصل unhandled rejection والـ request يعلّق. الحل كان wrapper `asyncHandler` أو `express-async-errors`. في Express 5 الـ rejected promise بيتبعت لـ `next(err)` تلقائيًا. التصميم الصح: custom error classes (`AppError` بـ `status` و `code`)، الـ handler يحولها لـ JSON ثابت، ويخبي تفاصيل الـ 500 في الـ production ويعملها log.', 'Error middleware is recognized by having **4** parameters `(err, req, res, next)` and is registered last. In Express 4, if an async handler threw or a promise rejected, Express did not catch it (it only wraps the call in a synchronous try/catch), causing an unhandled rejection and a hanging request. The fix was an `asyncHandler` wrapper or `express-async-errors`. In Express 5 a rejected promise is forwarded to `next(err)` automatically. Good design: custom error classes (`AppError` with `status` and `code`), a handler mapping them to a consistent JSON shape, hiding 500 details in production and logging them.'),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'typescript', code: `export class AppError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

// Express 4 only — Express 5 does this for you
export const asyncHandler = (fn: RequestHandler): RequestHandler =>
  (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const status = err instanceof AppError ? err.status : 500;
  if (status >= 500) req.log?.error(err);
  res.status(status).json({
    error: { code: err.code ?? 'INTERNAL', message: status >= 500 ? 'Internal error' : err.message },
  });
};` },
        mistakes: [
          t('error handler بـ 3 parameters — Express هيعتبره middleware عادي', 'An error handler with 3 parameters — Express treats it as normal middleware'),
          t('إرجاع `err.stack` للـ client في الـ production', 'Returning `err.stack` to the client in production'),
        ],
      },
      {
        q: t('إزاي تهيكل Express API متوسط الحجم؟', 'How do you structure a medium-sized Express API?'),
        a: t('Express مابيفرضش structure فلازم تختار واحد. الأشهر: **feature-based** (`modules/users/{routes,controller,service,repository,schema}`) بدل تقسيم بالنوع. الـ router: الـ paths والـ middleware. الـ controller: يقرا الـ req، ينادي الـ service، يرد — مفيش business logic. الـ service: الـ business rules، مايعرفش حاجة عن `req`/`res` فتقدر تعمله test أو تستخدمه من queue worker. الـ repository: الـ DB access. افصل `app.ts` (بيبني الـ app) عن `server.ts` (بيعمل `listen`) عشان supertest. والـ config من env متعمله validation عند الـ startup.', 'Express imposes no structure, so you must pick one. The most common: **feature-based** (`modules/users/{routes,controller,service,repository,schema}`) instead of grouping by type. Router: paths and middleware. Controller: reads req, calls the service, responds — no business logic. Service: business rules, unaware of `req`/`res`, so it is testable and reusable from a queue worker. Repository: DB access. Split `app.ts` (builds the app) from `server.ts` (calls `listen`) for supertest. And config from env validated at startup.'),
        level: 'mid',
        kind: 'scenario',
        code: { lang: 'typescript', code: `// modules/orders/orders.controller.ts
export const createOrder = async (req: Request, res: Response) => {
  const dto = CreateOrderSchema.parse(req.body);
  const order = await ordersService.create(req.user!.id, dto);
  res.status(201).location(\`/api/orders/\${order.id}\`).json(order);
};

// modules/orders/orders.service.ts — no req/res here
export async function create(userId: string, dto: CreateOrderDto) {
  const items = await productsRepo.findMany(dto.items.map((i) => i.productId));
  if (items.length !== dto.items.length) throw new AppError(422, 'UNKNOWN_PRODUCT', 'Unknown product');
  return ordersRepo.insert({ userId, items: priceItems(items, dto.items) });
}` },
        followUps: [t('إمتى تفكر تنقل لـ NestJS؟', 'When would you consider moving to NestJS?')],
        mistakes: [t('Fat controllers: queries و business rules و formatting كلهم في الـ route handler', 'Fat controllers: queries, business rules and formatting all in the route handler')],
      },
      {
        q: t('إزاي تعمل validation للـ request body؟', 'How do you validate the request body?'),
        a: t('عند الحدود (boundary) بـ schema: zod أو joi أو express-validator. الـ middleware بيعمل parse للـ `body`/`params`/`query`، يرجع 400 (أو 422) بتفاصيل الحقول، ويستبدل `req.body` بالقيمة المتحققة (اللي فيها type coercion والحقول الزيادة متشالة). مع zod بتاخد الـ TypeScript type من نفس الـ schema (`z.infer`). ماتثقش في `req.query` — كل قيمه strings أو arrays.', 'At the boundary with a schema: zod, joi or express-validator. Middleware parses `body`/`params`/`query`, returns 400 (or 422) with field details, and replaces `req.body` with the validated value (coerced types, extra fields stripped). With zod you derive the TypeScript type from the same schema (`z.infer`). Never trust `req.query` — its values are strings or arrays.'),
        level: 'junior',
        kind: 'coding',
        code: { lang: 'typescript', code: `import { z, ZodSchema } from 'zod';

export const validate = (schema: ZodSchema) => (req: Request, res: Response, next: NextFunction) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ error: { code: 'VALIDATION', details: result.error.flatten().fieldErrors } });
  }
  req.body = result.data;
  next();
};

const CreateUser = z.object({ email: z.string().email(), age: z.coerce.number().int().min(13) });
router.post('/users', validate(CreateUser), createUser);` },
        mistakes: [t('validation بس في الـ frontend', 'Validating only in the frontend')],
      },
      {
        q: t('إزاي تأمن Express API؟ عدّ أهم الطبقات.', 'How do you secure an Express API? List the key layers.'),
        a: t('1) `helmet()` للـ security headers. 2) CORS بـ allowlist للـ origins (مش `*` مع credentials). 3) Rate limiting (`express-rate-limit` مع Redis store لو أكتر من instance) خصوصًا على `/login`. 4) حد لحجم الـ body. 5) Validation لكل input، و parameterized queries؛ مع Mongo امنع operator injection (`{ "$gt": "" }`) بالـ validation. 6) `app.disable("x-powered-by")` (helmet بيعملها). 7) Auth: JWT قصير العمر أو sessions في cookie `HttpOnly`/`Secure`/`SameSite`، و CSRF protection لو الـ auth بالـ cookies. 8) `app.set("trust proxy", 1)` ورا load balancer عشان `req.ip` والـ rate limit يشتغلوا صح.', '1) `helmet()` for security headers. 2) CORS with an origin allowlist (not `*` with credentials). 3) Rate limiting (`express-rate-limit` with a Redis store across instances), especially on `/login`. 4) Body size limits. 5) Validate every input and use parameterized queries; with Mongo block operator injection (`{ "$gt": "" }`) via validation. 6) `app.disable("x-powered-by")` (helmet does it). 7) Auth: short-lived JWTs or sessions in `HttpOnly`/`Secure`/`SameSite` cookies, plus CSRF protection for cookie auth. 8) `app.set("trust proxy", 1)` behind a load balancer so `req.ip` and rate limiting work correctly.'),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('ليه الـ rate limiter بالميموري مش كفاية في الـ production؟', 'Why is an in-memory rate limiter not enough in production?')],
        mistakes: [t('`cors({ origin: true, credentials: true })` — بيسمح لأي موقع يعمل requests بـ cookies المستخدم', '`cors({ origin: true, credentials: true })` — lets any site make requests with the user\'s cookies')],
      },
      {
        q: t('اكتب auth middleware بيتحقق من JWT ويحط المستخدم في `req`.', 'Write an auth middleware that verifies a JWT and attaches the user to `req`.'),
        a: t('اقرا الـ `Authorization: Bearer <token>`، اعمل verify بالـ secret مع تحديد الـ algorithm (عشان تمنع `alg: none` أو algorithm confusion)، ولو فشل رجّع 401. حط بيانات بسيطة في `req.user`. الـ authorization (roles/ownership) middleware منفصل بيرجع 403. الـ access token قصير (5–15 دقيقة) والـ refresh token في cookie `HttpOnly` مع rotation.', 'Read `Authorization: Bearer <token>`, verify it with the secret while pinning the algorithm (to prevent `alg: none` or algorithm confusion), and return 401 on failure. Put minimal data in `req.user`. Authorization (roles/ownership) is a separate middleware returning 403. Keep access tokens short-lived (5–15 minutes) and the refresh token in an `HttpOnly` cookie with rotation.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `import jwt from 'jsonwebtoken';

export const requireAuth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Missing token' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!, { algorithms: ['HS256'] }) as { sub: string; role: string };
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const requireRole = (...roles: string[]): RequestHandler => (req, res, next) =>
  roles.includes(req.user!.role) ? next() : res.status(403).json({ error: 'Forbidden' });` },
        mistakes: [t('استخدام `jwt.decode` بدل `jwt.verify` — decode مابيتحققش من التوقيع', 'Using `jwt.decode` instead of `jwt.verify` — decode does not check the signature')],
      },
      {
        q: t('الـ endpoint ده ساعات بيرمي "Cannot set headers after they are sent". ليه؟', 'This endpoint sometimes throws "Cannot set headers after they are sent". Why?'),
        a: t('فيه مسارين بيردوا: الـ `if` بيبعت 404 بس مفيش `return`، فالكود بيكمل ويبعت `res.json` تاني. نفس المشكلة لما تنادي `next()` بعد الرد، أو callback بيتنادى مرتين. الحل: `return res.status(404)...` أو if/else واضح.', 'There are two paths that respond: the `if` sends a 404 but has no `return`, so execution continues and sends `res.json` again. Same issue when calling `next()` after responding, or a callback firing twice. Fix: `return res.status(404)...` or a clear if/else.'),
        level: 'junior',
        kind: 'debugging',
        code: { lang: 'javascript', code: `app.get('/users/:id', async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404).json({ error: 'Not found' });   // bug: missing return
  }
  res.json(user);
});` },
      },
      {
        q: t('هتعمل test لـ Express API إزاي؟', 'How do you test an Express API?'),
        a: t('**Unit** للـ services (من غير HTTP) مع mocking للـ repositories. **Integration/API** بـ `supertest` على الـ `app` مباشرة (من غير `listen`) ضد DB حقيقية للتست (Testcontainers أو DB في Docker) مع تنظيف بين الـ tests أو transaction rollback. اختبر: status codes، شكل الـ response، الـ validation errors، الـ auth (401/403)، والـ edge cases. ماتعملش mock لـ Express نفسه.', '**Unit** tests for services (no HTTP) with mocked repositories. **Integration/API** tests with `supertest` against the `app` directly (no `listen`) and a real test DB (Testcontainers or a Docker DB), cleaning up between tests or rolling back transactions. Test: status codes, response shape, validation errors, auth (401/403), and edge cases. Do not mock Express itself.'),
        level: 'mid',
        kind: 'coding',
        code: { lang: 'typescript', code: `import request from 'supertest';
import { buildApp } from '../src/app';

describe('POST /api/users', () => {
  const app = buildApp();
  it('rejects invalid email', async () => {
    const res = await request(app).post('/api/users').send({ email: 'nope', age: 20 });
    expect(res.status).toBe(400);
    expect(res.body.error.details.email).toBeDefined();
  });
  it('creates a user', async () => {
    const res = await request(app).post('/api/users').send({ email: 'a@b.co', age: 20 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: 'a@b.co' });
  });
});` },
      },
      {
        q: t('API بيرجع list كبيرة وبطيء. هتحسنه إزاي؟', 'An endpoint returns a large list and is slow. How do you improve it?'),
        a: t('1) Pagination: offset/limit للبسيط، cursor-based (`?after=<id>`) للداتا الكبيرة أو اللي بتتغير لأن الـ OFFSET الكبير بطيء وبيعمل تكرار/نقص. 2) رجّع الحقول المطلوبة بس (projection) وتجنب N+1 queries. 3) Indexes على أعمدة الفلترة والترتيب. 4) `compression` (أو على مستوى الـ proxy). 5) HTTP caching (`ETag`، `Cache-Control`) أو Redis للـ responses الثابتة نسبيًا. 6) للـ exports الضخمة: stream أو background job يرجع رابط.', '1) Pagination: offset/limit for simple cases, cursor-based (`?after=<id>`) for large or changing data, because large OFFSETs are slow and cause duplicates/gaps. 2) Return only needed fields (projection) and avoid N+1 queries. 3) Indexes on filter and sort columns. 4) `compression` (or at the proxy). 5) HTTP caching (`ETag`, `Cache-Control`) or Redis for relatively static responses. 6) For huge exports: stream or run a background job that returns a link.'),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('اكتب query الـ cursor pagination في SQL.', 'Write the cursor pagination query in SQL.')],
      },
      {
        q: t('Express vs NestJS vs Fastify — إمتى تختار إيه؟', 'Express vs NestJS vs Fastify — when do you choose each?'),
        a: t('**Express**: أبسط، أكبر ecosystem، مرونة كاملة — ممتاز للـ services الصغيرة والـ prototypes، بس الـ structure مسؤوليتك والفرق الكبيرة بتختلف. **Fastify**: أسرع (JSON schema serialization، routing أكفأ)، plugin system بـ encapsulation، validation مدمج — لما الـ throughput مهم. **NestJS**: framework opinionated فوق Express أو Fastify: modules و DI و decorators و guards/pipes/interceptors — مناسب للفرق الكبيرة والتطبيقات طويلة العمر، على حساب learning curve و boilerplate.', '**Express**: simplest, largest ecosystem, full flexibility — great for small services and prototypes, but structure is on you and large teams diverge. **Fastify**: faster (JSON schema serialization, more efficient routing), an encapsulated plugin system, built-in validation — when throughput matters. **NestJS**: an opinionated framework on top of Express or Fastify: modules, DI, decorators, guards/pipes/interceptors — suited to large teams and long-lived apps, at the cost of a learning curve and boilerplate.'),
        level: 'advanced',
        kind: 'concept',
        followUps: [t('إيه اللي بيخلي Fastify أسرع في الـ serialization؟', 'What makes Fastify faster at serialization?')],
      },
    ],
    related: ['express', 'node', 'interview-prep-node', 'interview-prep-nestjs', 'interview-prep-api-design'],
    realWorld: [
      t('أغلب مشاكل Express في الـ production: async errors مش ممسوكة بتعلّق الـ requests، CORS مفتوح، وغياب rate limit على الـ login.', 'Most Express production issues: uncaught async errors hanging requests, wide-open CORS, and no rate limit on login.'),
    ],
  },
];
export default lessons;
