import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const core = t('أساسيات Express', 'Express Core');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── express-intro
  {
    id: 'express-intro',
    title: t('يعني إيه Express؟ أول سيرفر', 'What is Express? Your First Server'),
    summary: t(
      'Express 5 كـ طبقة رفيعة فوق `node:http`: أول app، الـ `req` والـ `res`، وإيه الجديد في Express 5.',
      'Express 5 as a thin layer over `node:http`: a first app, `req` and `res`, and what changed in Express 5.',
    ),
    difficulty: 'beginner',
    minutes: 14,
    group: core,
    prerequisites: ['node-http', 'node-npm'],
    objectives: [
      t('تعرف Express بيحل أنهي مشاكل فوق الـ http module', 'Know which problems Express solves on top of the http module'),
      t('تعمل مشروع Express 5 بـ ES modules وتشغله بـ `--watch`', 'Set up an Express 5 project with ES modules and run it with `--watch`'),
      t('تستخدم أهم methods على `req` و `res`', 'Use the most important `req` and `res` methods'),
      t('تعرف الفروق المهمة بين Express 4 و 5', 'Know the key differences between Express 4 and 5'),
    ],
    sections: [
      sec('what', t('Express ده إيه؟', 'What is Express?'), [
        p(
          "Express هو web framework صغير (minimal و unopinionated) لـ Node. في [[node-http]] كتبنا routing بالـ regex وقرينا الـ body بإيدنا — Express بيديك ده جاهز: router، middleware pipeline، و helpers على الـ `req` و `res`. مش بيفرض عليك structure أو ORM أو template engine؛ أنت اللي بتختار.",
          'Express is a small (minimal, unopinionated) web framework for Node. In [[node-http]] we wrote regex routing and parsed bodies by hand — Express gives you that out of the box: a router, a middleware pipeline, and helpers on `req` and `res`. It does not impose a structure, ORM or template engine; you choose.',
        ),
        table(
          ['', 'Express', 'NestJS', 'Fastify'],
          [t('الفلسفة', 'Philosophy'), t('minimal، أنت بتبني', 'Minimal, you assemble'), t('opinionated، modules و DI', 'Opinionated, modules and DI'), t('سرعة و schemas', 'Speed and schemas')],
          [t('منحنى التعلم', 'Learning curve'), t('سهل', 'Easy'), t('أعلى', 'Steeper'), t('متوسط', 'Moderate')],
          [t('مناسب لـ', 'Good for'), t('APIs صغيرة ومتوسطة، تعلم الأساس', 'Small/medium APIs, learning the basics'), t('فرق كبيرة، enterprise', 'Large teams, enterprise'), t('high-throughput APIs', 'High-throughput APIs')],
        ),
      ]),
      sec('setup', t('أول مشروع', 'First project'), [
        version(
          "Express 5 (stable من أكتوبر 2024، و 5.1 بقى الـ `latest` على npm في 2025) محتاج Node 18+. الدرس ده كله Express 5.",
          'Express 5 (stable since October 2024; 5.1 became `latest` on npm in 2025) requires Node 18+. This whole module uses Express 5.',
        ),
        code('bash', `
          mkdir shop-api && cd shop-api
          npm init -y
          npm pkg set type=module
          npm pkg set scripts.dev="node --watch --env-file=.env src/server.js"
          npm install express
        `),
        code('javascript', `
          // src/server.js
          import express from 'express';

          const app = express();
          app.use(express.json());

          app.get('/', (req, res) => {
            res.send('Shop API is running');
          });

          app.get('/health', (req, res) => {
            res.json({ status: 'ok', uptime: process.uptime() });
          });

          const port = Number(process.env.PORT ?? 3000);
          app.listen(port, (err) => {
            if (err) throw err;
            console.log('listening on http://localhost:' + port);
          });
        `, {
          notes: [
            [4, '`app` نفسها function بتتبعت لـ `http.createServer` جوه `listen`.', '`app` is itself a function passed to `http.createServer` inside `listen`.'],
            [5, 'built-in middleware بيعمل parse لـ JSON body ويحطه في `req.body`.', 'Built-in middleware that parses JSON bodies into `req.body`.'],
            [8, '`res.send` بيحدد الـ Content-Type لوحده (string = text/html).', '`res.send` sets Content-Type automatically (string = text/html).'],
            [16, 'في Express 5 الـ callback بتاع `listen` بياخد error لو الـ port مستخدم مثلا.', 'In Express 5 the `listen` callback receives an error, e.g. port in use.'],
          ],
          output: 'listening on http://localhost:3000',
        }),
        code('bash', `
          curl -s localhost:3000/health
        `, { output: '{"status":"ok","uptime":3.21}' }),
      ]),
      sec('req-res', t('الـ req والـ res', 'req and res'), [
        p(
          "Express مابيعملش objects جديدة؛ بيضيف properties و methods على `IncomingMessage` و `ServerResponse` الأصليين. فلسه تقدر تعمل `req.on('data')` أو `res.write` لو محتاج.",
          'Express does not create new objects; it adds properties and methods to the original `IncomingMessage` and `ServerResponse`. You can still use `req.on(\'data\')` or `res.write` when needed.',
        ),
        table(
          [t('الـ API', 'API'), t('بيعمل إيه', 'What it does')],
          ['`req.params`', t('قيم الـ route params (`/users/:id`)', 'Route param values (`/users/:id`)')],
          ['`req.query`', t('الـ query string كـ object (read-only getter في v5)', 'Query string as an object (read-only getter in v5)')],
          ['`req.body`', t('الـ body بعد الـ parser (`undefined` لو مافيش parser في v5)', 'Body after a parser (`undefined` without a parser in v5)')],
          ['`req.get(name)`', t('header بالاسم (case-insensitive)', 'A header by name (case-insensitive)')],
          ['`res.status(code)`', t('يحدد الـ status ويرجع `res` للـ chaining', 'Sets the status and returns `res` for chaining')],
          ['`res.json(obj)`', t('JSON + Content-Type صح', 'JSON with the correct Content-Type')],
          ['`res.set(name, v)`', t('يحط header', 'Sets a header')],
          ['`res.sendStatus(204)`', t('status من غير body', 'Status with no body')],
          ['`res.redirect(301, url)`', t('redirect', 'Redirect')],
        ),
        code('javascript', `
          app.post('/echo/:kind', (req, res) => {
            res
              .status(201)
              .set('X-Request-Kind', req.params.kind)
              .json({
                params: req.params,
                query: req.query,
                body: req.body,
                agent: req.get('user-agent'),
              });
          });
        `),
        code('bash', `
          curl -s -X POST 'localhost:3000/echo/test?page=2' -H 'Content-Type: application/json' -d '{"a":1}'
        `, { output: '{"params":{"kind":"test"},"query":{"page":"2"},"body":{"a":1},"agent":"curl/8.5.0"}' }),
        mistake(
          "إنك تبعت رد مرتين (مثلا `res.json` جوه if ومن غير `return` وبعدها `res.json` تاني). هتاخد `ERR_HTTP_HEADERS_SENT`. اكتب `return res.json(...)` لما تخرج بدري.",
          'Sending a response twice (e.g. `res.json` inside an if without `return`, then another `res.json`). You get `ERR_HTTP_HEADERS_SENT`. Write `return res.json(...)` for early exits.',
        ),
      ]),
      sec('v5', t('الجديد في Express 5', 'What is new in Express 5'), [
        table(
          [t('التغيير', 'Change'), 'Express 4', 'Express 5'],
          [t('Async errors', 'Async errors'), t('لازم try/catch + `next(err)`', 'Needed try/catch + `next(err)`'), t('الـ rejected promise بيروح للـ error handler لوحده', 'A rejected promise goes to the error handler automatically')],
          [t('Wildcard', 'Wildcard'), '`/files/*`', '`/files/*splat`'],
          [t('Optional param', 'Optional param'), '`/:id?`', '`{/:id}`'],
          ['`req.body`', t('`{}` افتراضي', '`{}` by default'), t('`undefined` لو مافيش parser', '`undefined` without a parser')],
          ['`req.query`', t('قابل للتعديل', 'Writable'), t('getter read-only', 'Read-only getter')],
          [t('Removed', 'Removed'), '`app.del`, `res.sendfile`, `req.param()`', t('اتشالوا', 'Gone')],
          ['`urlencoded`', '`extended: true`', '`extended: false` default'],
        ),
        info(
          "فيه codemod رسمي بيساعد في الـ migration: `npx @expressjs/codemod upgrade`.",
          'There is an official codemod to help migrate: `npx @expressjs/codemod upgrade`.',
        ),
        best(
          "في المشاريع الجديدة ابدأ بـ Express 5 على طول. أغلب الـ tutorials القديمة بتستخدم v4 — خلي بالك من الـ path syntax و try/catch اللي مابقاش لازم.",
          'Start new projects on Express 5. Most older tutorials use v4 — watch for the path syntax and try/catch boilerplate that is no longer required.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في Express 5 لو مافيش `express.json()`، `req.body` هيبقى إيه؟', 'In Express 5 without `express.json()`, what is `req.body`?'),
        options: [t('`{}`', '`{}`'), t('`undefined`', '`undefined`'), t('الـ raw string', 'The raw string'), t('Buffer', 'A Buffer')],
        answer: 1,
        explanation: t('Express 5 مابقاش يحط `{}` افتراضي.', 'Express 5 no longer defaults to `{}`.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه اللي بيرجعه `res.status(404)`؟', 'What does `res.status(404)` return?'),
        options: [t('Promise', 'A Promise'), t('`res` نفسه للـ chaining', '`res` itself, for chaining'), t('undefined', 'undefined'), t('بيبعت الرد', 'It sends the response')],
        answer: 1,
        explanation: t('عشان كده بنكتب `res.status(404).json(...)`.', 'That is why we write `res.status(404).json(...)`.'),
        difficulty: 'beginner',
      },
      {
        q: t('`ERR_HTTP_HEADERS_SENT` سببها إيه غالبا؟', 'What usually causes `ERR_HTTP_HEADERS_SENT`?'),
        options: [t('header غلط', 'A wrong header'), t('محاولة إرسال رد بعد ما رد اتبعت', 'Trying to respond after a response was sent'), t('CORS', 'CORS'), t('JSON غلط', 'Invalid JSON')],
        answer: 1,
        explanation: t('غالبا `return` ناقصة.', 'Usually a missing `return`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('API ساعة بسيط', 'A simple clock API'),
        difficulty: 'beginner',
        requirements: [
          t('`GET /time` يرجع `{ iso, unix }`', '`GET /time` returns `{ iso, unix }`'),
          t('لو فيه `?tz=Africa/Cairo` يرجع كمان `local` بالوقت في المنطقة دي', 'With `?tz=Africa/Cairo` also return `local` time in that zone'),
          t('لو الـ tz غلط يرجع 400', 'An invalid tz returns 400'),
        ],
        solution: {
          lang: 'javascript',
          code: `import express from 'express';
const app = express();

app.get('/time', (req, res) => {
  const now = new Date();
  const body = { iso: now.toISOString(), unix: Math.floor(now.getTime() / 1000) };
  const { tz } = req.query;
  if (tz) {
    try {
      body.local = now.toLocaleString('en-GB', { timeZone: tz });
    } catch {
      return res.status(400).json({ error: 'Invalid time zone' });
    }
  }
  res.json(body);
});

app.listen(3000);`,
        },
        explanation: t('`toLocaleString` بيرمي RangeError لو الـ timeZone مش معروف، فبنحوله لـ 400. لاحظ `return` عشان مانبعتش رد مرتين.', '`toLocaleString` throws RangeError for unknown time zones, which we map to 400. Note the `return` to avoid a double response.'),
      },
    ],
    interview: [
      {
        q: t('Express بيشتغل إزاي تحت؟', 'How does Express work under the hood?'),
        a: t(
          '`express()` بترجع function `(req, res)` بتتمرر لـ `http.createServer`. لما request ييجي، Express بيوسّع `req`/`res` بـ prototype بتاعه، وبعدين بيمشي على stack من الـ layers (middleware و routes) بالترتيب: كل layer لو الـ path والـ method ماتشوا بيتنفذ، وبينادي `next()` عشان يعدي للي بعده.',
          '`express()` returns a `(req, res)` function passed to `http.createServer`. On each request Express extends `req`/`res` with its prototypes, then walks a stack of layers (middleware and routes) in order: each layer whose path and method match runs and calls `next()` to pass control on.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه أهم breaking changes في Express 5؟', 'What are the main breaking changes in Express 5?'),
        a: t(
          'الـ async handlers اللي بترمي أو بترجع rejected promise بتروح للـ error middleware أوتوماتيك؛ path syntax جديد (path-to-regexp 8): wildcards لازم يبقى ليها اسم `*splat` والـ optional بقى `{/:id}`؛ `req.body` بقى `undefined` من غير parser؛ `req.query` read-only؛ اتشالت APIs قديمة زي `app.del` و `req.param()`؛ ومحتاج Node 18+.',
          'Async handlers that throw or reject are forwarded to error middleware automatically; new path syntax (path-to-regexp 8): wildcards must be named `*splat` and optionals use `{/:id}`; `req.body` is `undefined` without a parser; `req.query` is read-only; legacy APIs like `app.del` and `req.param()` were removed; Node 18+ is required.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['express-routing', 'node-http', 'nestjs'],
    realWorld: [
      t('Express لسه من أكتر الـ Node frameworks تحميلا، وكمان هو الـ adapter الافتراضي في NestJS.', 'Express remains one of the most downloaded Node frameworks and is the default adapter in NestJS.'),
      t('شركات كتير بتبدأ بـ Express لـ MVP وتنقل أجزاء لـ NestJS أو Fastify لما الفريق يكبر.', 'Many companies start an MVP on Express and move parts to NestJS or Fastify as the team grows.'),
    ],
  },

  // ─────────────────────────────────────────────── express-routing
  {
    id: 'express-routing',
    title: t('الـ Routing: params و query و Router', 'Routing: Params, Query and Router'),
    summary: t(
      'تعريف routes لكل HTTP method، الـ route params والـ query params، الـ path syntax الجديد في Express 5، وتقسيم الـ routes بـ `express.Router`.',
      'Defining routes for each HTTP method, route and query params, Express 5\'s new path syntax, and splitting routes with `express.Router`.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    group: core,
    prerequisites: ['express-intro'],
    objectives: [
      t('تعرف routes لـ GET/POST/PUT/PATCH/DELETE', 'Define routes for GET/POST/PUT/PATCH/DELETE'),
      t('تفرق بين route params و query params وإمتى تستخدم كل واحد', 'Distinguish route params from query params and when to use each'),
      t('تستخدم الـ path syntax بتاع Express 5 (`*splat` و `{/:opt}`)', 'Use Express 5 path syntax (`*splat` and `{/:opt}`)'),
      t('تقسم الـ routes على ملفات بـ `Router`', 'Split routes across files with `Router`'),
    ],
    sections: [
      sec('methods', t('Route لكل method', 'A route per method'), [
        p(
          "الـ route = method + path + handler. Express بيدوّر على أول route يماتش بالترتيب اللي عرفتهم بيه.",
          'A route = method + path + handler. Express picks the first matching route in definition order.',
        ),
        code('javascript', `
          const products = [{ id: 1, name: 'Keyboard', price: 1200 }];

          app.get('/products', (req, res) => res.json(products));
          app.get('/products/:id', (req, res) => {
            const product = products.find((p) => p.id === Number(req.params.id));
            if (!product) return res.status(404).json({ error: 'Product not found' });
            res.json(product);
          });
          app.post('/products', (req, res) => {
            const product = { id: products.length + 1, ...req.body };
            products.push(product);
            res.status(201).location('/products/' + product.id).json(product);
          });
          app.patch('/products/:id', (req, res) => { /* partial update */ });
          app.delete('/products/:id', (req, res) => res.sendStatus(204));
        `, {
          notes: [
            [5, '`req.params.id` دايما string؛ لازم تحوّل.', '`req.params.id` is always a string; convert it.'],
            [12, '201 + `Location` header هو الرد الصح لإنشاء resource.', '201 + `Location` header is the correct reply for resource creation.'],
            [15, '204 No Content بعد الحذف — مافيش body.', '204 No Content after deletion — no body.'],
          ],
        }),
        table(
          ['Method', t('الاستخدام', 'Use'), t('Idempotent؟', 'Idempotent?'), t('Status شائع', 'Typical status')],
          ['GET', t('قراية', 'Read'), t('أيوه', 'Yes'), '200'],
          ['POST', t('إنشاء', 'Create'), t('لأ', 'No'), '201'],
          ['PUT', t('استبدال كامل', 'Full replace'), t('أيوه', 'Yes'), '200 / 204'],
          ['PATCH', t('تعديل جزئي', 'Partial update'), t('مش شرط', 'Not necessarily'), '200'],
          ['DELETE', t('حذف', 'Delete'), t('أيوه', 'Yes'), '204'],
        ),
      ]),
      sec('params-query', t('Route params مقابل query params', 'Route params vs query params'), [
        p(
          "القاعدة: الـ **route param** بيحدد *أنهي* resource (`/products/42`)، والـ **query param** بيعدّل *إزاي* تعرض collection (`/products?category=laptops&sort=-price&page=2`).",
          'Rule: a **route param** identifies *which* resource (`/products/42`); a **query param** modifies *how* a collection is presented (`/products?category=laptops&sort=-price&page=2`).',
        ),
        code('javascript', `
          app.get('/users/:userId/orders/:orderId', (req, res) => {
            res.json(req.params);
          });

          app.get('/search', (req, res) => {
            const { q = '', page = '1', tags } = req.query;
            res.json({ q, page: Number(page), tags });
          });
        `),
        code('bash', `
          curl -s localhost:3000/users/7/orders/99
          curl -s 'localhost:3000/search?q=mouse&page=3&tags=usb&tags=wireless'
        `, {
          output: `
            {"userId":"7","orderId":"99"}
            {"q":"mouse","page":3,"tags":["usb","wireless"]}
          `,
        }),
        warn(
          "قيم الـ query ممكن تكون string أو array (لو الـ key اتكرر). ماتفترضش النوع — اعمل validation بـ zod زي ما هنشوف في [[express-validation]].",
          'Query values may be a string or an array (when a key repeats). Never assume the type — validate with zod as shown in [[express-validation]].',
        ),
      ]),
      sec('paths', t('الـ path syntax في Express 5', 'Path syntax in Express 5'), [
        version(
          "Express 5 بيستخدم path-to-regexp v8: مفيش regex characters جوه الـ strings (`?` `+` `*` `()` ). الـ wildcard لازم يبقى ليه اسم، والأجزاء الاختيارية بين `{}`.",
          'Express 5 uses path-to-regexp v8: no regex characters inside strings (`?` `+` `*` `()`). Wildcards must be named and optional segments go inside `{}`.',
        ),
        code('javascript', `
          // optional segment: matches /archive and /archive/2025
          app.get('/archive{/:year}', (req, res) => res.json({ year: req.params.year ?? 'all' }));

          // named wildcard: matches /files/a/b/c.txt
          app.get('/files/*filepath', (req, res) => res.json({ parts: req.params.filepath }));

          // catch-all 404 for anything under /api
          app.all('/api/*splat', (req, res) => res.status(404).json({ error: 'Not found' }));
        `, {
          notes: [
            [2, 'في v4 كانت `/archive/:year?`.', 'In v4 this was `/archive/:year?`.'],
            [5, 'الـ wildcard بيرجع array من الأجزاء: `[\'a\',\'b\',\'c.txt\']`.', 'The wildcard yields an array of segments: `[\'a\',\'b\',\'c.txt\']`.'],
          ],
          output: `
            GET /archive        -> {"year":"all"}
            GET /files/a/b/c.txt -> {"parts":["a","b","c.txt"]}
          `,
        }),
        mistake(
          "ترتيب الـ routes غلط: `app.get('/products/:id')` قبل `app.get('/products/featured')`. الـ `featured` هيتعامل كـ id. حط الـ static paths الأول.",
          'Wrong route order: `app.get(\'/products/:id\')` before `app.get(\'/products/featured\')`. `featured` is treated as an id. Put static paths first.',
        ),
      ]),
      sec('router', t('express.Router: تقسيم الـ routes', 'express.Router: splitting routes'), [
        p(
          "`Router` هو mini-app فيه routes و middleware خاصين بيه، وبتركبه على prefix. كده كل resource في ملف لوحده.",
          'A `Router` is a mini-app with its own routes and middleware, mounted at a prefix. Each resource gets its own file.',
        ),
        code('javascript', `
          // src/routes/products.routes.js
          import { Router } from 'express';
          const router = Router();

          router.route('/')
            .get((req, res) => res.json([]))
            .post((req, res) => res.status(201).json(req.body));

          router.route('/:id')
            .get((req, res) => res.json({ id: req.params.id }))
            .delete((req, res) => res.sendStatus(204));

          export default router;
        `, {
          notes: [[5, '`router.route` بيجمع كل الـ methods على نفس الـ path.', '`router.route` groups all methods on the same path.']],
        }),
        code('javascript', `
          // src/app.js
          import express from 'express';
          import productsRouter from './routes/products.routes.js';
          import usersRouter from './routes/users.routes.js';

          const app = express();
          app.use(express.json());
          app.use('/api/v1/products', productsRouter);
          app.use('/api/v1/users', usersRouter);
          export default app;
        `, {
          notes: [[8, 'جوه الـ router الـ path `/` = `/api/v1/products`.', 'Inside the router, `/` means `/api/v1/products`.']],
        }),
        tip(
          "لو router متركب على path فيه params (`/users/:userId/orders`) استخدم `Router({ mergeParams: true })` عشان توصل لـ `req.params.userId` جواه.",
          'When a router is mounted on a path with params (`/users/:userId/orders`), use `Router({ mergeParams: true })` to access `req.params.userId` inside.',
        ),
        diagram(`
          flowchart LR
            A["app"] -->|"/api/v1/products"| P["productsRouter"]
            A -->|"/api/v1/users"| U["usersRouter"]
            P --> P1["GET /"]
            P --> P2["POST /"]
            P --> P3["GET /:id"]
            U --> U1["GET /:userId/orders: mergeParams"]
        `),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي path في Express 5 بيعمل match لـ `/docs` و `/docs/intro`؟', 'Which Express 5 path matches both `/docs` and `/docs/intro`?'),
        options: [t('`/docs/:page?`', '`/docs/:page?`'), t('`/docs{/:page}`', '`/docs{/:page}`'), t('`/docs/*`', '`/docs/*`'), t('`/docs/(:page)`', '`/docs/(:page)`')],
        answer: 1,
        explanation: t('الـ `?` اتشال في v5؛ الـ optional بقى بين `{}`.', '`?` was removed in v5; optionals go inside `{}`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('فلترة products بالـ category المفروض تكون:', 'Filtering products by category should be:'),
        options: [t('`/products/category/laptops` دايما', 'Always `/products/category/laptops`'), t('`/products?category=laptops`', '`/products?category=laptops`'), t('POST /products/filter', 'POST /products/filter'), t('header', 'A header')],
        answer: 1,
        explanation: t('الفلترة بتعدّل عرض الـ collection فمكانها الـ query.', 'Filtering modifies how a collection is shown, so it belongs in the query.'),
        difficulty: 'beginner',
      },
      {
        q: t('`req.params.id` نوعه إيه؟', 'What type is `req.params.id`?'),
        options: [t('number', 'number'), t('string', 'string'), t('حسب القيمة', 'Depends on the value'), t('any', 'any')],
        answer: 1,
        explanation: t('كل الـ params strings.', 'All params are strings.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Nested router للـ reviews', 'A nested reviews router'),
        difficulty: 'intermediate',
        requirements: [
          t('`GET /api/products/:productId/reviews` يرجع reviews المنتج', '`GET /api/products/:productId/reviews` returns that product\'s reviews'),
          t('`POST` على نفس الـ path يضيف review', '`POST` on the same path adds a review'),
          t('الـ router في ملف منفصل ويستخدم `mergeParams`', 'The router lives in its own file and uses `mergeParams`'),
        ],
        solution: {
          lang: 'javascript',
          code: `// routes/reviews.routes.js
import { Router } from 'express';
const router = Router({ mergeParams: true });
const reviews = [];

router.get('/', (req, res) => {
  res.json(reviews.filter((r) => r.productId === req.params.productId));
});

router.post('/', (req, res) => {
  const review = { id: reviews.length + 1, productId: req.params.productId, ...req.body };
  reviews.push(review);
  res.status(201).json(review);
});

export default router;

// app.js
import reviewsRouter from './routes/reviews.routes.js';
app.use('/api/products/:productId/reviews', reviewsRouter);`,
        },
        explanation: t('من غير `mergeParams` الـ `productId` مش هيظهر جوه الـ router لأنه معرف في الـ mount path بتاع الـ parent.', 'Without `mergeParams`, `productId` is invisible inside the router because it is defined in the parent\'s mount path.'),
      },
    ],
    interview: [
      {
        q: t('إمتى تستخدم route param وإمتى query param؟', 'When do you use a route param vs a query param?'),
        a: t(
          'الـ route param للهوية — جزء من عنوان الـ resource (`/orders/123`). الـ query للـ modifiers الاختيارية على collection: filtering و sorting و pagination و search. لو شلت الـ query المفروض الـ endpoint يفضل منطقي.',
          'Route params express identity — part of the resource address (`/orders/123`). Query params are optional modifiers on a collection: filtering, sorting, pagination, search. Removing the query should still leave a meaningful endpoint.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('اتنقلت لـ Express 5 والـ `app.get(\'*\')` بقى بيرمي error. ليه؟', 'After moving to Express 5, `app.get(\'*\')` throws. Why?'),
        a: t(
          'path-to-regexp v8 مابقاش يقبل `*` لوحده؛ الـ wildcard لازم يتسمى: `/*splat`. ولو عايز يماتش الـ root كمان استخدم `/{*splat}`.',
          'path-to-regexp v8 no longer accepts a bare `*`; wildcards must be named: `/*splat`. To also match the root use `/{*splat}`.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['express-middleware', 'express-project-structure', 'api-design'],
    realWorld: [
      t('الـ versioning في الـ URL (`/api/v1`) بيتعمل بـ router متركب على prefix.', 'URL versioning (`/api/v1`) is done by mounting a router at a prefix.'),
      t('الـ nested routers بتعكس علاقات الـ resources: `/stores/:storeId/products`.', 'Nested routers mirror resource relationships: `/stores/:storeId/products`.'),
    ],
  },

  // ─────────────────────────────────────────────── express-middleware
  {
    id: 'express-middleware',
    title: t('الـ Middleware ودورة حياة الـ Request', 'Middleware and the Request Lifecycle'),
    summary: t(
      'الـ middleware هو قلب Express: إزاي `next()` بيشتغل، الترتيب، الـ built-in، الـ third-party، وإزاي تكتب middleware بتاعك.',
      'Middleware is the heart of Express: how `next()` works, ordering, built-in and third-party middleware, and writing your own.',
    ),
    difficulty: 'intermediate',
    minutes: 17,
    group: core,
    prerequisites: ['express-routing'],
    objectives: [
      t('تفهم الـ middleware chain و `next()`', 'Understand the middleware chain and `next()`'),
      t('ترسم دورة حياة الـ request في Express', 'Draw the Express request lifecycle'),
      t('تستخدم الـ built-in middleware (`json`, `urlencoded`, `static`)', 'Use built-in middleware (`json`, `urlencoded`, `static`)'),
      t('تكتب middleware على مستوى app و router و route', 'Write app-, router- and route-level middleware'),
    ],
    sections: [
      sec('what', t('يعني إيه middleware؟', 'What is middleware?'), [
        p(
          "الـ middleware هو function بالشكل `(req, res, next)`. تقدر تعمل فيها حاجة من 3: تعدّل `req`/`res` وتنادي `next()` عشان تعدي للي بعدك، أو تنهي الـ request بإنك تبعت رد، أو تنادي `next(err)` عشان تروح للـ error handler. زي خط تجميع في مصنع: كل محطة بتعمل حاجة وتعدّي.",
          'Middleware is a function shaped `(req, res, next)`. It can do one of three things: modify `req`/`res` and call `next()` to pass on, end the request by sending a response, or call `next(err)` to jump to the error handler. Like an assembly line: each station does its job and passes it on.',
        ),
        diagram(`
          flowchart LR
            R["Request"] --> M1["helmet"]
            M1 --> M2["cors"]
            M2 --> M3["express.json"]
            M3 --> M4["requestLogger"]
            M4 --> RT{"Router: path + method match?"}
            RT -->|"yes"| A["auth middleware"]
            A --> V["validate"]
            V --> C["controller"]
            C --> RES["Response"]
            RT -->|"no"| NF["404 handler"]
            A -.->|"next(err)"| E["Error handler"]
            V -.->|"next(err)"| E
            C -.->|"throw / reject"| E
            E --> RES
        `, t('دورة حياة الـ request في Express 5.', 'The Express 5 request lifecycle.')),
        code('javascript', `
          app.use((req, res, next) => {
            const start = performance.now();
            res.on('finish', () => {
              console.log(req.method, req.originalUrl, res.statusCode, (performance.now() - start).toFixed(1) + 'ms');
            });
            next();
          });
        `, {
          notes: [
            [3, '`finish` بيحصل لما الرد يتبعت بالكامل، فبنقيس الوقت الحقيقي.', '`finish` fires once the response is fully sent, so we measure the real time.'],
            [6, 'لو نسيت `next()` الـ request هيعلق للأبد.', 'Forget `next()` and the request hangs forever.'],
          ],
          output: 'GET /api/v1/products 200 4.2ms',
        }),
      ]),
      sec('order', t('الترتيب بيفرق', 'Order matters'), [
        p(
          "Express بينفذ الـ middleware بالترتيب اللي عملتله `use` بالظبط. الـ body parser لازم قبل الـ routes، والـ 404 handler بعد كل الـ routes، والـ error handler آخر حاجة خالص.",
          'Express runs middleware in exactly the order you registered it. The body parser goes before routes, the 404 handler after all routes, and the error handler last of all.',
        ),
        code('javascript', `
          const app = express();

          app.use(helmet());
          app.use(cors({ origin: config.CLIENT_URL }));
          app.use(express.json({ limit: '100kb' }));
          app.use(requestLogger);

          app.use('/api/v1/products', productsRouter);
          app.use('/api/v1/auth', authRouter);

          app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
          app.use(errorHandler);
        `, {
          notes: [
            [5, 'حط limit عشان محدش يبعت body ضخم.', 'Set a limit so nobody sends a huge body.'],
            [11, 'لو وصلنا هنا يبقى مافيش route عمل match.', 'Reaching here means no route matched.'],
            [12, 'الـ error handler ليه 4 arguments — هنشوفه في [[express-errors]].', 'The error handler has 4 arguments — see [[express-errors]].'],
          ],
        }),
      ]),
      sec('builtin', t('Built-in و third-party', 'Built-in and third-party'), [
        table(
          ['Middleware', t('النوع', 'Type'), t('بيعمل إيه', 'What it does')],
          ['`express.json()`', 'built-in', t('JSON body → `req.body`', 'JSON body → `req.body`')],
          ['`express.urlencoded()`', 'built-in', t('HTML form body', 'HTML form body')],
          ['`express.static(dir)`', 'built-in', t('يخدم ملفات static', 'Serves static files')],
          ['`express.raw()` / `text()`', 'built-in', t('body كـ Buffer/string (مثلا Stripe webhooks)', 'Body as Buffer/string (e.g. Stripe webhooks)')],
          ['`helmet`', 'third-party', t('security headers', 'Security headers')],
          ['`cors`', 'third-party', t('CORS headers والـ preflight', 'CORS headers and preflight')],
          ['`cookie-parser`', 'third-party', '`req.cookies`'],
          ['`pino-http`', 'third-party', t('structured logging', 'Structured logging')],
          ['`express-rate-limit`', 'third-party', t('rate limiting', 'Rate limiting')],
        ),
        code('javascript', `
          app.use('/static', express.static('public', { maxAge: '7d', immutable: true }));

          // Stripe needs the raw body to verify the signature
          app.post('/webhooks/stripe', express.raw({ type: 'application/json' }), stripeWebhook);
        `, {
          notes: [[4, 'middleware على route واحد بس بدل الـ app كلها.', 'Middleware on a single route instead of the whole app.']],
        }),
      ]),
      sec('custom', t('تكتب middleware بتاعك', 'Writing your own'), [
        p(
          "النمط الأشهر هو **middleware factory**: function بتاخد options وترجع middleware. كده تقدر تعمل `requireRole('admin')` أو `validate(schema)`.",
          'The most common pattern is a **middleware factory**: a function that takes options and returns middleware. That enables `requireRole(\'admin\')` or `validate(schema)`.',
        ),
        code('javascript', `
          import { randomUUID } from 'node:crypto';

          export function requestId(header = 'X-Request-Id') {
            return (req, res, next) => {
              req.id = req.get(header) ?? randomUUID();
              res.set(header, req.id);
              next();
            };
          }

          export function requireJson(req, res, next) {
            if (['POST', 'PUT', 'PATCH'].includes(req.method) && !req.is('application/json')) {
              return res.status(415).json({ error: 'Content-Type must be application/json' });
            }
            next();
          }

          app.use(requestId());
          app.use(requireJson);
        `, {
          notes: [
            [5, 'لو الـ gateway بعت ID نكمل بيه (tracing عبر الخدمات)، وإلا نعمل جديد.', 'Reuse an ID from the gateway (cross-service tracing) or create one.'],
            [12, '`req.is` بيشيك الـ Content-Type.', '`req.is` checks the Content-Type.'],
          ],
        }),
        p(
          "وفي Express 5 الـ middleware ممكن يكون async؛ لو رمى error أو الـ promise عمل reject هيروح للـ error handler لوحده:",
          'In Express 5 middleware can be async; if it throws or rejects it is forwarded to the error handler automatically:',
        ),
        code('javascript', `
          export async function loadStore(req, res, next) {
            req.store = await Store.findById(req.params.storeId);
            if (!req.store) return res.status(404).json({ error: 'Store not found' });
            next();
          }

          router.get('/:storeId/products', loadStore, listStoreProducts);
        `),
        mistake(
          "إنك تنادي `next()` وبعدين تكمل كود يبعت رد. `next()` مش `return` — الكود اللي بعده بيتنفذ. اكتب `return next()` لو هتخرج.",
          'Calling `next()` and then continuing to code that sends a response. `next()` is not `return` — code after it still runs. Write `return next()` when exiting.',
        ),
        best(
          "خلي كل middleware يعمل حاجة واحدة. الـ middleware اللي بيعمل auth و validation و logging مع بعض صعب يتعمله test ويتعاد استخدامه.",
          'Keep each middleware single-purpose. One doing auth, validation and logging together is hard to test and reuse.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('middleware ماعملش `next()` ولا بعت رد. إيه اللي هيحصل؟', 'A middleware neither calls `next()` nor responds. What happens?'),
        options: [t('Express يكمل لوحده', 'Express continues automatically'), t('الـ request يعلق لحد timeout', 'The request hangs until a timeout'), t('404', '404'), t('500', '500')],
        answer: 1,
        explanation: t('Express مابيعرفش إنك خلصت.', 'Express cannot know you are done.'),
        difficulty: 'beginner',
      },
      {
        q: t('فين مكان الـ 404 handler؟', 'Where does the 404 handler go?'),
        options: [t('أول حاجة', 'First'), t('بعد كل الـ routes وقبل الـ error handler', 'After all routes, before the error handler'), t('بعد الـ error handler', 'After the error handler'), t('مش مهم', 'Anywhere')],
        answer: 1,
        explanation: t('بيتنفذ بس لو مافيش route عمل match.', 'It runs only if no route matched.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه الفرق بين `next()` و `next(err)`؟', 'Difference between `next()` and `next(err)`?'),
        options: [t('مافيش', 'None'), t('`next(err)` بيتخطى الـ middleware العادي ويروح للـ error handlers', '`next(err)` skips regular middleware and jumps to error handlers'), t('`next(err)` بيوقف السيرفر', '`next(err)` stops the server'), t('`next(err)` بيعمل retry', '`next(err)` retries')],
        answer: 1,
        explanation: t('Express بيدوّر على middleware بـ 4 arguments.', 'Express looks for 4-argument middleware.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Maintenance mode', 'Maintenance mode'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل middleware factory `maintenance({ enabled, allowIps })`', 'A middleware factory `maintenance({ enabled, allowIps })`'),
          t('لو enabled يرجع 503 مع header `Retry-After: 120`', 'When enabled, return 503 with `Retry-After: 120`'),
          t('الـ IPs اللي في `allowIps` و `/health` يعدوا عادي', 'IPs in `allowIps` and `/health` pass through'),
        ],
        solution: {
          lang: 'javascript',
          code: `export function maintenance({ enabled = false, allowIps = [] } = {}) {
  return (req, res, next) => {
    if (!enabled || req.path === '/health' || allowIps.includes(req.ip)) return next();
    res.set('Retry-After', '120').status(503).json({ error: 'Service under maintenance' });
  };
}

app.use(maintenance({ enabled: process.env.MAINTENANCE === 'true', allowIps: ['10.0.0.5'] }));`,
        },
        explanation: t('الـ factory بيخلي الـ config برا الـ middleware. لو ورا proxy لازم `app.set(\'trust proxy\', 1)` عشان `req.ip` يبقى صح.', 'The factory keeps config outside the middleware. Behind a proxy, set `app.set(\'trust proxy\', 1)` so `req.ip` is correct.'),
      },
    ],
    interview: [
      {
        q: t('اشرح دورة حياة الـ request في Express.', 'Explain the Express request lifecycle.'),
        a: t(
          'الـ request بيدخل لـ `app` وبيمشي على stack الـ layers بالترتيب: global middleware (helmet، cors، body parser، logger)، بعدين الـ routers — كل layer بيتنفذ لو الـ path والـ method ماتشوا. جوه الـ route: middleware خاص (auth، validation) وبعدين الـ handler اللي بيبعت الرد. لو مافيش match يوصل للـ 404 handler. أي `next(err)` أو exception أو rejected promise (v5) بيتخطى للـ error middleware بـ 4 args.',
          'The request enters `app` and walks the layer stack in order: global middleware (helmet, cors, body parser, logger), then routers — each layer runs if path and method match. Within the route: route-specific middleware (auth, validation) then the handler that responds. With no match it reaches the 404 handler. Any `next(err)`, exception or rejected promise (v5) skips to 4-argument error middleware.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('الـ `req.body` جاي `undefined` في POST. إيه الأسباب المحتملة؟', '`req.body` is `undefined` on a POST. Possible causes?'),
        a: t(
          '(1) مافيش `express.json()` أو متسجل بعد الـ router. (2) الـ client مابعتش `Content-Type: application/json` فالـ parser تجاهل الـ body. (3) الـ body فاضي. في Express 5 النتيجة `undefined` مش `{}` فالـ destructuring بيرمي.',
          '(1) `express.json()` is missing or registered after the router. (2) The client did not send `Content-Type: application/json`, so the parser skipped it. (3) The body is empty. In Express 5 the result is `undefined`, not `{}`, so destructuring throws.',
        ),
        level: 'junior',
        kind: 'debugging',
      },
    ],
    related: ['express-errors', 'express-security', 'patterns'],
    realWorld: [
      t('الـ middleware pattern ده نفسه في Koa و Next.js middleware و Laravel middleware.', 'The same pattern appears in Koa, Next.js middleware and Laravel middleware.'),
      t('الـ request ID middleware أساسي عشان تربط logs نفس الطلب عبر microservices.', 'Request-ID middleware is essential for correlating logs across microservices.'),
    ],
  },

  // ─────────────────────────────────────────────── express-errors
  {
    id: 'express-errors',
    title: t('الـ Error Handling في Express 5', 'Error Handling in Express 5'),
    summary: t(
      'الـ error-handling middleware، الـ async errors الأوتوماتيك في Express 5، class `AppError`، و responses موحدة وآمنة.',
      'Error-handling middleware, automatic async errors in Express 5, an `AppError` class, and consistent, safe error responses.',
    ),
    difficulty: 'intermediate',
    minutes: 16,
    group: core,
    prerequisites: ['express-middleware', 'node-process-env'],
    objectives: [
      t('تكتب error middleware مركزي بـ 4 arguments', 'Write a central 4-argument error middleware'),
      t('تستفيد من async error forwarding في Express 5', 'Leverage async error forwarding in Express 5'),
      t('تفرق بين أخطاء متوقعة (4xx) وأخطاء داخلية (5xx)', 'Separate expected (4xx) from internal (5xx) errors'),
      t('ترجع شكل error موحد ومن غير تسريب تفاصيل', 'Return a uniform error shape without leaking details'),
    ],
    sections: [
      sec('signature', t('الـ error middleware', 'Error middleware'), [
        p(
          "Express بيعرف الـ error handler من عدد الـ arguments: لازم 4 `(err, req, res, next)` حتى لو مش هتستخدم `next`. لما حاجة تعمل `next(err)` أو ترمي، Express بيتخطى أي middleware عادي ويروح لأول error handler.",
          'Express identifies an error handler by arity: it must have 4 arguments `(err, req, res, next)` even if `next` is unused. When anything calls `next(err)` or throws, Express skips regular middleware and goes to the first error handler.',
        ),
        code('javascript', `
          app.get('/boom', (req, res) => {
            throw new Error('sync failure');
          });

          app.get('/async-boom', async (req, res) => {
            await Promise.reject(new Error('async failure'));
          });

          app.use((err, req, res, next) => {
            console.error(err.message);
            res.status(500).json({ error: 'Something went wrong' });
          });
        `, {
          notes: [
            [2, 'الـ sync throw كان بيتمسك في v4 كمان.', 'Sync throws were caught in v4 too.'],
            [6, 'ده الجديد: في v4 كان بيعمل unhandled rejection ويعلق الـ request.', 'This is new: in v4 it became an unhandled rejection and the request hung.'],
            [9, 'لازم الـ 4 arguments.', 'All 4 arguments are required.'],
          ],
          output: `
            sync failure
            async failure
          `,
        }),
        version(
          "في Express 4 كنت محتاج `try/catch` في كل async handler أو مكتبة `express-async-errors` أو wrapper زي `asyncHandler`. في Express 5 مش محتاج أي حاجة من دول.",
          'In Express 4 you needed `try/catch` in every async handler, the `express-async-errors` package, or an `asyncHandler` wrapper. Express 5 needs none of them.',
        ),
        warn(
          "الـ forwarding الأوتوماتيك بيشتغل للـ promise اللي الـ handler بيرجعه بس. لو عملت callback قديم (`fs.readFile(..., (err) => { throw err })`) أو `setTimeout` جوه handler، الـ throw ده برا الـ promise وهيوقع الـ process. حوّلها لـ promises.",
          'Automatic forwarding only covers the promise the handler returns. A throw inside an old-style callback (`fs.readFile(..., (err) => { throw err })`) or a `setTimeout` is outside that promise and will crash the process. Convert to promises.',
        ),
      ]),
      sec('apperror', t('AppError: أخطاء متوقعة', 'AppError: expected errors'), [
        p(
          "مش كل error زي التاني. \"المنتج مش موجود\" ده متوقع والـ client محتاج يعرفه (404). \"Cannot read property of undefined\" ده bug ومحدش برا لازم يشوف تفاصيله (500). بنعمل class نميّز بيها النوع الأول.",
          'Not all errors are equal. "Product not found" is expected and the client needs to know (404). "Cannot read property of undefined" is a bug whose details nobody outside should see (500). A class lets us mark the first kind.',
        ),
        code('javascript', `
          // src/utils/AppError.js
          export class AppError extends Error {
            constructor(statusCode, message, { code, details } = {}) {
              super(message);
              this.name = 'AppError';
              this.statusCode = statusCode;
              this.code = code;
              this.details = details;
              this.isOperational = true;
            }
            static notFound(what = 'Resource') { return new AppError(404, what + ' not found', { code: 'NOT_FOUND' }); }
            static badRequest(msg, details) { return new AppError(400, msg, { code: 'BAD_REQUEST', details }); }
            static unauthorized(msg = 'Authentication required') { return new AppError(401, msg, { code: 'UNAUTHORIZED' }); }
            static forbidden(msg = 'Not allowed') { return new AppError(403, msg, { code: 'FORBIDDEN' }); }
            static conflict(msg) { return new AppError(409, msg, { code: 'CONFLICT' }); }
          }
        `, {
          notes: [[9, 'علامة إن الـ error متوقع ورسالته آمنة للـ client.', 'Marks the error as expected with a client-safe message.']],
        }),
        code('javascript', `
          // in a service or controller
          const product = await Product.findById(id);
          if (!product) throw AppError.notFound('Product');
        `),
      ]),
      sec('central', t('الـ error handler المركزي', 'The central error handler'), [
        p(
          "مكان واحد بيحول أي error لـ HTTP response. بيترجم أخطاء المكتبات المعروفة (zod، Mongoose، JWT) لـ status codes صح، وبيخبي التفاصيل في production.",
          'One place converts any error into an HTTP response. It maps known library errors (zod, Mongoose, JWT) to correct status codes and hides details in production.',
        ),
        code('javascript', `
          // src/middlewares/errorHandler.js
          import { ZodError } from 'zod';
          import mongoose from 'mongoose';
          import { AppError } from '../utils/AppError.js';
          import { config } from '../config.js';

          function normalize(err) {
            if (err instanceof AppError) return err;
            if (err instanceof ZodError) return AppError.badRequest('Validation failed', err.flatten().fieldErrors);
            if (err instanceof mongoose.Error.CastError) return AppError.badRequest('Invalid ' + err.path);
            if (err?.code === 11000) return AppError.conflict('Duplicate value for ' + Object.keys(err.keyValue).join(', '));
            if (err?.name === 'TokenExpiredError') return AppError.unauthorized('Token expired');
            if (err?.type === 'entity.too.large') return new AppError(413, 'Payload too large');
            if (err?.type === 'entity.parse.failed') return AppError.badRequest('Malformed JSON');
            return null;
          }

          export function errorHandler(err, req, res, next) {
            if (res.headersSent) return next(err);
            const known = normalize(err);
            const status = known?.statusCode ?? 500;

            if (status >= 500) req.log?.error({ err }, 'unhandled error');

            res.status(status).json({
              error: {
                code: known?.code ?? 'INTERNAL_ERROR',
                message: known ? known.message : 'Internal server error',
                ...(known?.details && { details: known.details }),
                ...(config.NODE_ENV === 'development' && !known && { stack: err.stack }),
                requestId: req.id,
              },
            });
          }

          export function notFound(req, res) {
            res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: 'Cannot ' + req.method + ' ' + req.originalUrl } });
          }
        `, {
          notes: [
            [11, '11000 = duplicate key في MongoDB (مثلا email متكرر).', '11000 = MongoDB duplicate key (e.g. a repeated email).'],
            [14, 'أخطاء body-parser ليها `type` مميز.', 'body-parser errors carry a distinctive `type`.'],
            [19, 'لو الرد ابتدى يتبعت (streaming)، سيب Express يقفل الاتصال.', 'If the response already started (streaming), let Express close the connection.'],
            [23, 'بنعمل log للـ 5xx بس؛ الـ 4xx مش مشكلة في السيرفر.', 'Log only 5xx; 4xx are not server problems.'],
            [28, 'الـ stack بيظهر في development بس.', 'The stack appears only in development.'],
          ],
        }),
        code('http', `
          GET /api/v1/products/abc HTTP/1.1

          HTTP/1.1 400 Bad Request
          Content-Type: application/json

          {"error":{"code":"BAD_REQUEST","message":"Invalid _id","requestId":"3f1c..."}}
        `),
        mistake(
          "إنك ترجع `err.message` لأي error للـ client. رسائل الـ DB ممكن تكشف أسماء tables أو queries أو paths على السيرفر.",
          'Returning `err.message` of every error to the client. DB messages can reveal table names, queries or server paths.',
        ),
        best(
          "شكل error واحد في الـ API كله (`{ error: { code, message, details } }`) بيخلي الـ frontend يتعامل معاه بـ interceptor واحد. ممكن كمان تتبع RFC 9457 (Problem Details).",
          'One error shape across the API (`{ error: { code, message, details } }`) lets the frontend handle it with a single interceptor. You can also follow RFC 9457 (Problem Details).',
        ),
      ]),
      sec('flow', t('الصورة الكاملة', 'The full picture'), [
        diagram(`
          sequenceDiagram
            participant C as Client
            participant R as Route handler
            participant S as Service
            participant E as errorHandler
            C->>R: GET /products/42
            R->>S: getById 42
            S-->>R: throws AppError 404
            Note over R: Express 5 catches the rejected promise
            R->>E: next err
            E-->>C: 404 with code NOT_FOUND
        `),
        ol(
          ["الـ services ترمي `AppError` للحالات المتوقعة.", 'Services throw `AppError` for expected cases.'],
          ["الـ controllers مافيهاش try/catch (Express 5 بيعمل forward).", 'Controllers have no try/catch (Express 5 forwards).'],
          ["الـ 404 handler بعد الـ routes.", 'The 404 handler sits after the routes.'],
          ["الـ `errorHandler` آخر `app.use`.", '`errorHandler` is the last `app.use`.'],
          ["`unhandledRejection`/`uncaughtException` على مستوى الـ process للـ bugs اللي هربت — شوف [[node-process-env]].", '`unhandledRejection`/`uncaughtException` at process level for escaped bugs — see [[node-process-env]].'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('Express بيعرف إن الـ middleware ده error handler إزاي؟', 'How does Express recognize an error handler?'),
        options: [t('بالاسم', 'By name'), t('عنده 4 parameters', 'It has 4 parameters'), t('متسجل بـ `app.error`', 'Registered via `app.error`'), t('بيرجع error', 'It returns an error')],
        answer: 1,
        explanation: t('Express بيبص على `fn.length === 4`.', 'Express checks `fn.length === 4`.'),
        difficulty: 'beginner',
      },
      {
        q: t('في Express 5، async handler عمل reject. إيه اللي بيحصل؟', 'In Express 5 an async handler rejects. What happens?'),
        options: [t('unhandled rejection', 'Unhandled rejection'), t('الـ request يعلق', 'The request hangs'), t('بيروح للـ error middleware أوتوماتيك', 'It goes to error middleware automatically'), t('Express بيعمل retry', 'Express retries')],
        answer: 2,
        explanation: t('ده من أهم مميزات v5.', 'This is a headline v5 feature.'),
        difficulty: 'beginner',
      },
      {
        q: t('Duplicate email في Mongo المفروض يترجم لـ:', 'A duplicate email in Mongo should map to:'),
        options: [t('500', '500'), t('400', '400'), t('409 Conflict', '409 Conflict'), t('404', '404')],
        answer: 2,
        explanation: t('الطلب سليم بس بيتعارض مع state موجود.', 'The request is valid but conflicts with existing state.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Error handler لـ JWT و rate limit', 'Handling JWT and rate-limit errors'),
        difficulty: 'intermediate',
        requirements: [
          t('وسّع `normalize` يحول `JsonWebTokenError` لـ 401 برسالة \"Invalid token\"', 'Extend `normalize` to map `JsonWebTokenError` to 401 "Invalid token"'),
          t('أضف `AppError.tooMany()` بـ 429 وكود `RATE_LIMITED`', 'Add `AppError.tooMany()` with 429 and code `RATE_LIMITED`'),
          t('اكتب test يدوي بـ curl يثبت الشكل', 'Write a manual curl check proving the shape'),
        ],
        solution: {
          lang: 'javascript',
          code: `// AppError.js
static tooMany(msg = 'Too many requests') {
  return new AppError(429, msg, { code: 'RATE_LIMITED' });
}

// errorHandler.js -> normalize()
if (err?.name === 'JsonWebTokenError') return AppError.unauthorized('Invalid token');
if (err?.name === 'TokenExpiredError') return AppError.unauthorized('Token expired');

// curl -s localhost:3000/api/v1/me -H 'Authorization: Bearer garbage'
// {"error":{"code":"UNAUTHORIZED","message":"Invalid token","requestId":"..."}}`,
        },
        explanation: t('`TokenExpiredError` بيورث من `JsonWebTokenError`، فلو عايز رسائل مختلفة شيك على الـ `name` مش `instanceof` للـ parent.', '`TokenExpiredError` extends `JsonWebTokenError`, so to differentiate messages check `name` rather than `instanceof` on the parent.'),
      },
    ],
    interview: [
      {
        q: t('إزاي بتنظم الـ error handling في Express API؟', 'How do you structure error handling in an Express API?'),
        a: t(
          'Custom `AppError` فيه statusCode و code للحالات المتوقعة؛ الـ services بترميه؛ الـ controllers من غير try/catch بفضل Express 5؛ 404 handler بعد الـ routes؛ error middleware مركزي بيعمل normalize لأخطاء المكتبات، بيعمل log للـ 5xx مع request ID، وبيرجع شكل موحد من غير تفاصيل داخلية؛ و process-level handlers للـ crashes.',
          'A custom `AppError` with statusCode and code for expected cases; services throw it; controllers have no try/catch thanks to Express 5; a 404 handler after routes; a central error middleware that normalizes library errors, logs 5xx with a request ID and returns a uniform shape without internals; plus process-level handlers for crashes.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه error handler لازم يشيك `res.headersSent`؟', 'Why must an error handler check `res.headersSent`?'),
        a: t(
          'لو الـ error حصل بعد ما الـ headers اتبعتت (مثلا وسط streaming)، مش هتقدر تغير الـ status وأي `res.status().json()` هيرمي error تاني. الصح تعمل `next(err)` فـ Express الـ default handler يقفل الـ connection.',
          'If the error occurs after headers were sent (e.g. mid-stream), you cannot change the status and any `res.status().json()` throws again. The right move is `next(err)` so Express\'s default handler closes the connection.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['express-middleware', 'express-validation', 'node-process-env'],
    realWorld: [
      t('Sentry و Datadog بيتركبوا كـ error middleware عشان يبعتوا الـ 5xx مع الـ context.', 'Sentry and Datadog plug in as error middleware to report 5xx with context.'),
      t('APIs زي Stripe بترجع `code` ثابت مع كل error عشان الـ clients تعمل logic عليه مش على الرسالة.', 'APIs like Stripe return a stable `code` with each error so clients branch on it rather than the message.'),
    ],
  },
];

export default lessons;
