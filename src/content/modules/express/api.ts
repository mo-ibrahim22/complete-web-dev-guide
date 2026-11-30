import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const build = t('بناء REST API خطوة بخطوة', 'Building a REST API Step by Step');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── express-project-structure
  {
    id: 'express-project-structure',
    title: t('خطوة 1: الـ Project Structure و MVC (routes → controllers → services)', 'Step 1: Project Structure and MVC (routes → controllers → services)'),
    summary: t(
      'نبدأ نبني Shop API حقيقي: تقسيم الطبقات، مسؤولية كل طبقة، و `app.js` منفصل عن `server.js` عشان الـ testing.',
      'We start building a real Shop API: layering, each layer\'s responsibility, and an `app.js` separate from `server.js` for testability.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: build,
    prerequisites: ['express-errors'],
    objectives: [
      t('تنظم مشروع Express بطبقات واضحة', 'Organize an Express project into clear layers'),
      t('تعرف مسؤولية الـ route والـ controller والـ service والـ model', 'Know the responsibilities of route, controller, service and model'),
      t('تفصل `app` عن `listen` عشان الـ tests', 'Separate `app` from `listen` for tests'),
      t('تطبق MVC في API من غير views', 'Apply MVC to an API without views'),
    ],
    sections: [
      sec('plan', t('هنبني إيه؟', 'What we are building'), [
        p(
          "في الدروس الجاية هنبني **Shop API** كامل خطوة بخطوة: products (CRUD + pagination + filtering + sorting + صور)، users (register/login بـ JWT)، وصلاحيات (admin بس يضيف منتجات). كل درس بيضيف طبقة على اللي قبله، وفي الآخر هنكتب tests بـ supertest.",
          'Over the next lessons we build a complete **Shop API** step by step: products (CRUD + pagination + filtering + sorting + images), users (register/login with JWT), and permissions (only admins create products). Each lesson adds a layer, and we finish with supertest tests.',
        ),
        table(
          [t('الخطوة', 'Step'), t('الدرس', 'Lesson'), t('بنضيف', 'Adds')],
          ['1', '[[express-project-structure]]', t('الـ structure والطبقات', 'Structure and layers')],
          ['2', '[[express-mongoose]]', t('MongoDB و Mongoose models', 'MongoDB and Mongoose models')],
          ['3', '[[express-validation]]', t('validation بـ zod', 'Validation with zod')],
          ['4', '[[express-auth]]', t('auth بـ JWT و roles', 'JWT auth and roles')],
          ['5', '[[express-pagination]]', t('pagination و filtering و sorting', 'Pagination, filtering and sorting')],
          ['6', '[[express-file-uploads]]', t('رفع صور المنتجات', 'Product image uploads')],
          ['7', '[[express-security]]', t('helmet و CORS و rate limiting و logging', 'helmet, CORS, rate limiting and logging')],
          ['8', '[[express-api-testing]]', t('tests بـ supertest', 'supertest tests')],
        ),
      ]),
      sec('layers', t('الطبقات ومسؤولية كل واحدة', 'Layers and their responsibilities'), [
        p(
          "الفكرة إن كل طبقة ليها سبب واحد عشان تتغير. الـ controller بيفهم HTTP بس، والـ service بيفهم business بس، والـ model بيفهم الـ database بس. لو بكرة عايز تعمل نفس الـ logic من CLI أو queue worker، تنادي الـ service مباشرة.",
          'The idea is that each layer has one reason to change. The controller only understands HTTP, the service only business rules, the model only the database. If tomorrow you need the same logic from a CLI or queue worker, you call the service directly.',
        ),
        diagram(`
          flowchart LR
            C["Client"] --> R["Route: path + middleware"]
            R --> CT["Controller: req/res, status codes"]
            CT --> S["Service: business rules"]
            S --> M["Model: Mongoose schema"]
            M --> DB[("MongoDB")]
        `),
        table(
          [t('الطبقة', 'Layer'), t('بتعمل', 'Does'), t('ماتعملش', 'Must not')],
          ['Route', t('path + method + middleware chain', 'Path + method + middleware chain'), t('أي logic', 'Any logic')],
          ['Controller', t('تقرا req، تنادي service، تختار status', 'Read req, call a service, pick status'), t('queries أو business rules', 'Queries or business rules')],
          ['Service', t('القواعد: السعر، المخزون، الصلاحيات على الداتا', 'Rules: pricing, stock, data-level permissions'), t('تلمس `req`/`res`', 'Touch `req`/`res`')],
          ['Model', t('schema، indexes، hooks', 'Schema, indexes, hooks'), t('HTTP', 'HTTP')],
        ),
        info(
          "ده MVC بس الـ View هنا هو الـ JSON response. الـ Service layer إضافة عملية بتمنع الـ \"fat controllers\".",
          'This is MVC where the View is the JSON response. The service layer is a practical addition that prevents "fat controllers".',
        ),
      ]),
      sec('tree', t('شكل الفولدرات', 'Folder layout'), [
        code('text', `
          shop-api/
          ├── src/
          │   ├── config.js              # env validation (zod)
          │   ├── app.js                 # builds the express app (no listen)
          │   ├── server.js              # connects DB, listens, graceful shutdown
          │   ├── routes/
          │   │   ├── index.js           # mounts all routers under /api/v1
          │   │   ├── products.routes.js
          │   │   └── auth.routes.js
          │   ├── controllers/
          │   │   ├── products.controller.js
          │   │   └── auth.controller.js
          │   ├── services/
          │   │   ├── products.service.js
          │   │   └── auth.service.js
          │   ├── models/
          │   │   ├── product.model.js
          │   │   └── user.model.js
          │   ├── schemas/               # zod schemas
          │   ├── middlewares/           # auth, validate, errorHandler, upload
          │   └── utils/                 # AppError, logger
          ├── tests/
          ├── .env.example
          └── package.json
        `),
        tip(
          "لو المشروع كبر، اتنقل لتقسيم بالـ feature (`src/modules/products/{routes,controller,service,model}.js`). بيقلل التنقل بين الفولدرات — وده نفس اللي NestJS بيفرضه.",
          'As the project grows, switch to feature-based folders (`src/modules/products/{routes,controller,service,model}.js`). It reduces jumping between folders — which is exactly what NestJS enforces.',
        ),
      ]),
      sec('code', t('الكود: app و server', 'Code: app and server'), [
        code('javascript', `
          // src/app.js
          import express from 'express';
          import routes from './routes/index.js';
          import { errorHandler, notFound } from './middlewares/errorHandler.js';

          export function createApp() {
            const app = express();
            app.disable('x-powered-by');
            app.use(express.json({ limit: '100kb' }));
            app.get('/health', (req, res) => res.json({ status: 'ok' }));
            app.use('/api/v1', routes);
            app.use(notFound);
            app.use(errorHandler);
            return app;
          }
        `, {
          notes: [
            [6, 'factory بترجع app من غير `listen` — الـ tests هتستخدمها مباشرة.', 'A factory returning an app without `listen` — tests use it directly.'],
            [8, 'مانعلنش إننا Express.', 'Do not advertise that we run Express.'],
          ],
        }),
        code('javascript', `
          // src/server.js
          import mongoose from 'mongoose';
          import { createApp } from './app.js';
          import { config } from './config.js';

          await mongoose.connect(config.DATABASE_URL);
          const server = createApp().listen(config.PORT, () => console.log('API on :' + config.PORT));

          for (const sig of ['SIGTERM', 'SIGINT']) {
            process.once(sig, () => server.close(() => mongoose.disconnect()));
          }
        `),
        code('javascript', `
          // src/routes/index.js
          import { Router } from 'express';
          import products from './products.routes.js';
          import auth from './auth.routes.js';

          const router = Router();
          router.use('/products', products);
          router.use('/auth', auth);
          export default router;

          // src/routes/products.routes.js
          import { Router } from 'express';
          import * as ctrl from '../controllers/products.controller.js';

          const router = Router();
          router.route('/').get(ctrl.list).post(ctrl.create);
          router.route('/:id').get(ctrl.getOne).patch(ctrl.update).delete(ctrl.remove);
          export default router;
        `),
        code('javascript', `
          // src/controllers/products.controller.js
          import * as productsService from '../services/products.service.js';

          export async function list(req, res) {
            res.json(await productsService.list());
          }
          export async function getOne(req, res) {
            res.json(await productsService.getById(req.params.id));
          }
          export async function create(req, res) {
            const product = await productsService.create(req.body);
            res.status(201).location(req.baseUrl + '/' + product.id).json(product);
          }
          export async function update(req, res) {
            res.json(await productsService.update(req.params.id, req.body));
          }
          export async function remove(req, res) {
            await productsService.remove(req.params.id);
            res.sendStatus(204);
          }
        `, {
          notes: [[4, 'controller رفيع: مافيش try/catch (Express 5) ومافيش queries.', 'A thin controller: no try/catch (Express 5) and no queries.']],
        }),
        code('javascript', `
          // src/services/products.service.js  (in-memory for now; Mongoose in step 2)
          import { AppError } from '../utils/AppError.js';
          const products = new Map();
          let seq = 0;

          export async function list() { return [...products.values()]; }
          export async function getById(id) {
            const p = products.get(Number(id));
            if (!p) throw AppError.notFound('Product');
            return p;
          }
          export async function create(data) {
            const p = { id: ++seq, ...data, createdAt: new Date() };
            products.set(p.id, p);
            return p;
          }
          export async function update(id, data) {
            const p = await getById(id);
            Object.assign(p, data);
            return p;
          }
          export async function remove(id) {
            await getById(id);
            products.delete(Number(id));
          }
        `, {
          notes: [[1, 'الـ controller مش هيتغير لما نبدل الـ storage بـ MongoDB — ده الهدف من الطبقات.', 'The controller will not change when we swap storage for MongoDB — the point of layering.']],
        }),
        mistake(
          "إنك تحط `app.listen` في نفس الملف اللي بتعمل فيه export للـ app. كل test هيفتح port ويعلق الـ test runner.",
          'Calling `app.listen` in the same module that exports the app. Every test opens a port and hangs the test runner.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('فين مكان قاعدة \"مايتعملش order لو المخزون صفر\"؟', 'Where does the rule "no order if stock is zero" belong?'),
        options: [t('Route', 'Route'), t('Controller', 'Controller'), t('Service', 'Service'), t('errorHandler', 'errorHandler')],
        answer: 2,
        explanation: t('دي business rule.', 'It is a business rule.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه نفصل `app.js` عن `server.js`؟', 'Why separate `app.js` from `server.js`?'),
        options: [t('performance', 'Performance'), t('عشان الـ tests تستخدم الـ app من غير ما تفتح port أو DB حقيقية', 'So tests can use the app without opening a port or real DB'), t('Express بيطلب كده', 'Express requires it'), t('للـ CORS', 'For CORS')],
        answer: 1,
        explanation: t('supertest بياخد الـ app مباشرة.', 'supertest takes the app directly.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ controller المفروض يعمل إيه؟', 'What should a controller do?'),
        options: [t('queries على الـ DB', 'DB queries'), t('يترجم HTTP لنداء service ويرجع status مناسب', 'Translate HTTP into a service call and pick the status'), t('يتحقق من كلمة السر', 'Verify passwords'), t('يعمل hash', 'Hash things')],
        answer: 1,
        explanation: t('الـ controller هو الـ adapter بين HTTP والـ business.', 'The controller adapts HTTP to the business layer.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Categories resource', 'A categories resource'),
        difficulty: 'intermediate',
        requirements: [
          t('أضف `categories` بنفس الطبقات (routes/controller/service in-memory)', 'Add `categories` with the same layers (routes/controller/service, in-memory)'),
          t('الـ service يرمي 409 لو اسم الـ category متكرر', 'The service throws 409 for a duplicate category name'),
          t('اركبه على `/api/v1/categories`', 'Mount it at `/api/v1/categories`'),
        ],
        solution: {
          lang: 'javascript',
          code: `// services/categories.service.js
import { AppError } from '../utils/AppError.js';
const items = [];
export async function list() { return items; }
export async function create({ name }) {
  if (items.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
    throw AppError.conflict('Category already exists');
  }
  const c = { id: items.length + 1, name };
  items.push(c);
  return c;
}

// controllers/categories.controller.js
import * as svc from '../services/categories.service.js';
export const list = async (req, res) => res.json(await svc.list());
export const create = async (req, res) => res.status(201).json(await svc.create(req.body));

// routes/categories.routes.js
import { Router } from 'express';
import * as ctrl from '../controllers/categories.controller.js';
const router = Router();
router.route('/').get(ctrl.list).post(ctrl.create);
export default router;

// routes/index.js
router.use('/categories', categories);`,
        },
        explanation: t('الـ 409 جاي من الـ service كـ AppError، والـ errorHandler المركزي هو اللي بيحوله لـ response.', 'The 409 originates in the service as an AppError, and the central errorHandler turns it into a response.'),
      },
    ],
    interview: [
      {
        q: t('إيه مشكلة الـ fat controllers؟', 'What is wrong with fat controllers?'),
        a: t(
          'لما الـ controller فيه queries و business rules و HTTP مع بعض: صعب تعمله unit test (لازم تعمل mock لـ req/res والـ DB)، مش هتقدر تعيد استخدام الـ logic من مكان تاني (CLI، queue)، وأي تغيير في الـ DB بيلمس الـ HTTP layer. الحل service layer.',
          'When a controller mixes queries, business rules and HTTP: it is hard to unit test (mock req/res and the DB), the logic cannot be reused elsewhere (CLI, queue), and any DB change touches the HTTP layer. The fix is a service layer.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('Layer-based ولا feature-based folders؟', 'Layer-based or feature-based folders?'),
        a: t(
          'Layer-based (controllers/، services/) سهل في المشاريع الصغيرة. لما يبقى فيه 15+ resource، الـ feature-based (modules/products/...) أحسن: كل حاجة تخص feature في مكان واحد، ownership أوضح للفرق، وسهل تفصل module لـ microservice بعدين.',
          'Layer-based (controllers/, services/) is fine for small projects. Past ~15 resources, feature-based (modules/products/...) wins: everything for a feature lives together, team ownership is clearer, and extracting a module into a microservice later is easier.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['express-mongoose', 'backend-arch', 'se-principles'],
    realWorld: [
      t('أغلب الـ Express boilerplates المعروفة بتستخدم نفس التقسيم routes/controllers/services/models.', 'Most popular Express boilerplates use the same routes/controllers/services/models split.'),
      t('NestJS بيحوّل نفس الفكرة لـ convention إجباري: Module + Controller + Provider.', 'NestJS turns the same idea into an enforced convention: Module + Controller + Provider.'),
    ],
  },

  // ─────────────────────────────────────────────── express-mongoose
  {
    id: 'express-mongoose',
    title: t('خطوة 2: Express مع MongoDB و Mongoose', 'Step 2: Express with MongoDB and Mongoose'),
    summary: t(
      'نوصّل الـ API بـ MongoDB: الاتصال، الـ schemas والـ models، الـ CRUD في الـ service، الـ relationships بـ `populate`، و `toJSON`.',
      'Connect the API to MongoDB: the connection, schemas and models, CRUD in the service, relationships with `populate`, and `toJSON`.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    group: build,
    prerequisites: ['express-project-structure', 'mongodb'],
    objectives: [
      t('تتصل بـ MongoDB صح وتتعامل مع أحداث الـ connection', 'Connect to MongoDB properly and handle connection events'),
      t('تكتب schema فيها validation و indexes و timestamps', 'Write a schema with validation, indexes and timestamps'),
      t('تنقل الـ service من memory لـ Mongoose', 'Move the service from memory to Mongoose'),
      t('تعمل relationships بـ `ref` و `populate`', 'Model relationships with `ref` and `populate`'),
    ],
    sections: [
      sec('connect', t('الاتصال', 'Connecting'), [
        code('bash', `
          npm install mongoose
          # local MongoDB in Docker
          docker run -d --name mongo -p 27017:27017 mongo:8
        `),
        code('javascript', `
          // src/db.js
          import mongoose from 'mongoose';

          export async function connectDb(url) {
            mongoose.set('strictQuery', true);
            mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
            mongoose.connection.on('reconnected', () => console.info('MongoDB reconnected'));
            await mongoose.connect(url, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000 });
            console.log('MongoDB connected:', mongoose.connection.name);
          }
        `, {
          notes: [
            [5, 'الـ filters بالـ fields المش موجودة في الـ schema بتتشال (حماية من queries غريبة).', 'Filters on fields not in the schema are dropped (protection against odd queries).'],
            [8, 'connection pool واحد للتطبيق كله؛ ماتعملش connect في كل request.', 'One connection pool for the whole app; never connect per request.'],
          ],
          output: 'MongoDB connected: shop',
        }),
        mistake(
          "إنك تبدأ `app.listen` قبل ما الـ DB تتصل. أول requests هتستنى (buffering) أو تفشل. اعمل `await connectDb()` الأول.",
          'Starting `app.listen` before the DB connects. Early requests buffer or fail. `await connectDb()` first.',
        ),
      ]),
      sec('models', t('الـ Schemas والـ Models', 'Schemas and models'), [
        code('javascript', `
          // src/models/product.model.js
          import mongoose from 'mongoose';

          const productSchema = new mongoose.Schema(
            {
              name: { type: String, required: true, trim: true, maxlength: 120 },
              slug: { type: String, required: true, unique: true, lowercase: true },
              description: { type: String, default: '' },
              price: { type: Number, required: true, min: 0 },
              stock: { type: Number, default: 0, min: 0 },
              category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
              images: [{ type: String }],
              createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
              isActive: { type: Boolean, default: true },
            },
            {
              timestamps: true,
              toJSON: {
                virtuals: true,
                versionKey: false,
                transform(doc, ret) { ret.id = ret._id; delete ret._id; return ret; },
              },
            },
          );

          productSchema.index({ category: 1, price: 1 });
          productSchema.index({ name: 'text', description: 'text' });
          productSchema.virtual('inStock').get(function () { return this.stock > 0; });

          export const Product = mongoose.model('Product', productSchema);
        `, {
          notes: [
            [10, 'الـ price بالقروش/الجنيه كـ Number؛ في أنظمة مالية حقيقية خزّن integer (أصغر وحدة) عشان مشاكل الـ floating point.', 'Price as a Number; in real financial systems store an integer (minor units) to avoid floating-point issues.'],
            [12, '`ref` بيقول لـ Mongoose يعمل populate من أنهي model.', '`ref` tells Mongoose which model to populate from.'],
            [18, 'بيضيف `createdAt` و `updatedAt` أوتوماتيك.', 'Adds `createdAt` and `updatedAt` automatically.'],
            [21, 'بنحوّل `_id` لـ `id` ونشيل `__v` في الـ JSON responses.', 'Convert `_id` to `id` and drop `__v` in JSON responses.'],
            [26, 'compound index للـ query الشائع: منتجات category مرتبة بالسعر.', 'A compound index for the common query: a category\'s products sorted by price.'],
          ],
        }),
        info(
          "الـ schema validation في Mongoose خط دفاع أخير. الـ validation الأساسية للـ input هتبقى بـ zod عند الـ request في [[express-validation]] عشان ترجع رسائل واضحة بدري.",
          'Mongoose schema validation is a last line of defense. Primary input validation happens with zod at the request edge in [[express-validation]] for early, clear messages.',
        ),
      ]),
      sec('service', t('الـ Service بـ Mongoose', 'The service with Mongoose'), [
        code('javascript', `
          // src/services/products.service.js
          import { Product } from '../models/product.model.js';
          import { AppError } from '../utils/AppError.js';

          const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

          export async function getById(id) {
            const product = await Product.findById(id).populate('category', 'name slug').lean({ virtuals: true });
            if (!product) throw AppError.notFound('Product');
            return product;
          }

          export async function create(data, userId) {
            return Product.create({ ...data, slug: slugify(data.name), createdBy: userId });
          }

          export async function update(id, data) {
            if (data.name) data.slug = slugify(data.name);
            const product = await Product.findByIdAndUpdate(id, data, { new: true, runValidators: true });
            if (!product) throw AppError.notFound('Product');
            return product;
          }

          export async function remove(id) {
            const product = await Product.findByIdAndDelete(id);
            if (!product) throw AppError.notFound('Product');
          }

          export async function decrementStock(id, qty) {
            const updated = await Product.findOneAndUpdate(
              { _id: id, stock: { $gte: qty } },
              { $inc: { stock: -qty } },
              { new: true },
            );
            if (!updated) throw AppError.conflict('Not enough stock');
            return updated;
          }
        `, {
          notes: [
            [8, '`populate` بيجيب الـ category بـ fields محددة بس، و `lean` بيرجع plain object أسرع.', '`populate` fetches the category with selected fields; `lean` returns a faster plain object.'],
            [19, '`runValidators` مهم: الـ update مابيشغّلش validators الـ schema افتراضيا.', '`runValidators` matters: updates skip schema validators by default.'],
            [30, 'شرط `stock >= qty` و `$inc` في عملية واحدة atomic — مافيش race condition بين اتنين بيشتروا آخر قطعة.', 'The `stock >= qty` condition and `$inc` in one atomic operation — no race between two buyers of the last item.'],
          ],
        }),
        p(
          "لاحظ إن الـ controller ماتغيرش خالص. ده بالظبط الفايدة من [[express-project-structure]]. والـ `CastError` لو الـ id مش ObjectId صالح بيتحول لـ 400 في الـ errorHandler.",
          'Notice the controller did not change at all — exactly the payoff of [[express-project-structure]]. A `CastError` for an invalid ObjectId becomes a 400 in the errorHandler.',
        ),
        mistake(
          "إنك تعمل `const p = await Product.findById(id); p.stock -= 1; await p.save();` في checkout. اتنين في نفس اللحظة هيقروا نفس الـ stock ويبيعوا قطعة مش موجودة. استخدم update atomic.",
          'Doing `const p = await Product.findById(id); p.stock -= 1; await p.save();` at checkout. Two concurrent buyers read the same stock and oversell. Use an atomic update.',
        ),
      ]),
      sec('relations', t('العلاقات', 'Relationships'), [
        table(
          [t('الأسلوب', 'Approach'), t('مثال', 'Example'), t('إمتى', 'When')],
          [t('Embedding', 'Embedding'), t('عناوين جوه الـ user', 'Addresses inside the user'), t('بيانات صغيرة بتتقري مع الـ parent دايما', 'Small data always read with the parent')],
          [t('Referencing + populate', 'Referencing + populate'), t('product.category', 'product.category'), t('بيانات مشتركة أو كبيرة أو بتتغير لوحدها', 'Shared, large or independently changing data')],
          [t('Snapshot', 'Snapshot'), t('سعر المنتج جوه الـ order', 'Product price inside the order'), t('لازم القيمة وقت الحدث مش الحالية', 'You need the value at event time, not current')],
        ),
        code('javascript', `
          // order items store a snapshot: price must not change if the product price changes later
          const orderSchema = new mongoose.Schema({
            user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
            items: [{
              product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
              name: String,
              unitPrice: Number,
              qty: { type: Number, min: 1 },
            }],
            total: Number,
            status: { type: String, enum: ['pending', 'paid', 'shipped', 'cancelled'], default: 'pending' },
          }, { timestamps: true });
        `),
        tip(
          "لو `populate` بقى في كل مكان ومتداخل 3 مستويات، ده غالبا علامة إنك محتاج relational DB أو إعادة تصميم. التفاصيل في [[mongodb]] و [[db-design]].",
          'If `populate` is everywhere and nested three levels deep, you likely need a relational DB or a redesign. Details in [[mongodb]] and [[db-design]].',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`findByIdAndUpdate` بيشغّل الـ schema validators افتراضيا؟', 'Does `findByIdAndUpdate` run schema validators by default?'),
        options: [t('أيوه', 'Yes'), t('لأ، لازم `runValidators: true`', 'No, you need `runValidators: true`'), t('بس للـ required', 'Only for required'), t('بس في production', 'Only in production')],
        answer: 1,
        explanation: t('الـ update queries بتتخطى الـ validators إلا لو طلبتها.', 'Update queries skip validators unless requested.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`.lean()` بيعمل إيه؟', 'What does `.lean()` do?'),
        options: [t('بيقلل الـ fields', 'Selects fewer fields'), t('بيرجع plain JS objects بدل Mongoose documents', 'Returns plain JS objects instead of Mongoose documents'), t('بيعمل cache', 'Caches results'), t('بيمسح الـ document', 'Deletes the document')],
        answer: 1,
        explanation: t('أسرع وأخف بس مافيهوش `save` أو getters.', 'Faster and lighter, but without `save` or getters.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تمنع بيع أكتر من المخزون مع concurrent requests؟', 'How do you prevent overselling under concurrent requests?'),
        options: [t('read ثم save', 'Read then save'), t('update atomic بشرط `stock >= qty` و `$inc`', 'An atomic update with `stock >= qty` and `$inc`'), t('setTimeout', 'setTimeout'), t('cache', 'A cache')],
        answer: 1,
        explanation: t('الـ DB بتضمن إن الشرط والتعديل يحصلوا مع بعض.', 'The DB guarantees the condition and change apply together.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('User model', 'A User model'),
        difficulty: 'intermediate',
        requirements: [
          t('fields: name، email (unique, lowercase)، password (مش بيترجع افتراضيا)، role (`customer`|`admin`)', 'Fields: name, email (unique, lowercase), password (not selected by default), role (`customer`|`admin`)'),
          t('الـ `toJSON` مايرجعش الـ password أبدا', '`toJSON` never returns the password'),
        ],
        hints: [t('`select: false` على الـ field', '`select: false` on the field')],
        solution: {
          lang: 'javascript',
          code: `import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
}, {
  timestamps: true,
  toJSON: {
    versionKey: false,
    transform(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.password;
      return ret;
    },
  },
});

export const User = mongoose.model('User', userSchema);`,
        },
        explanation: t('`select: false` بيمنعها من الـ queries العادية (هتحتاج `.select(\'+password\')` في الـ login)، والـ transform طبقة حماية تانية لو اتعملها select.', '`select: false` excludes it from normal queries (login will need `.select(\'+password\')`), and the transform is a second safeguard if it was selected.'),
      },
    ],
    interview: [
      {
        q: t('populate بيشتغل إزاي وإيه تكلفته؟', 'How does populate work and what does it cost?'),
        a: t(
          'Mongoose بيعمل الـ query الأصلي، يجمع الـ ObjectIds من الـ ref field، ويعمل query تاني بـ `$in` على الـ collection التانية ويركّب النتايج. يعني مش join على الـ server — round trip إضافي لكل populate. مع lists كبيرة أو nested populate بيبقى بطيء؛ البدائل: `$lookup` في aggregation، denormalization، أو اختيار fields محددة.',
          'Mongoose runs the main query, collects ObjectIds from the ref field, issues a second `$in` query on the other collection and stitches results. So it is not a server-side join — an extra round trip per populate. With large lists or nested populates it gets slow; alternatives are `$lookup` aggregation, denormalization, or selecting fewer fields.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه بنخزن سعر المنتج جوه الـ order بدل reference بس؟', 'Why store the product price inside the order instead of only a reference?'),
        a: t(
          'الـ order سجل تاريخي: لو السعر اتغير بكرة، الفاتورة لازم تفضل بالسعر وقت الشراء. الـ snapshot ده denormalization مقصود.',
          'An order is a historical record: if the price changes tomorrow, the invoice must keep the purchase-time price. That snapshot is intentional denormalization.',
        ),
        level: 'junior',
        kind: 'scenario',
      },
    ],
    related: ['mongodb', 'express-validation', 'express-pagination'],
    realWorld: [
      t('متاجر e-commerce كتير على MERN بتستخدم نفس الـ models دي: Product و Category و Order بـ snapshots.', 'Many MERN e-commerce stores use these same models: Product, Category and Order with snapshots.'),
      t('MongoDB Atlas بيديك connection string بتحطه في `DATABASE_URL` من غير ما تغير كود.', 'MongoDB Atlas gives a connection string you drop into `DATABASE_URL` without code changes.'),
    ],
  },

  // ─────────────────────────────────────────────── express-validation
  {
    id: 'express-validation',
    title: t('خطوة 3: الـ Validation بـ zod', 'Step 3: Validation with zod'),
    summary: t(
      'ماتثقش في أي input: schemas بـ zod للـ body والـ params والـ query، middleware `validate` عام، ورسائل أخطاء واضحة.',
      'Never trust input: zod schemas for body, params and query, a generic `validate` middleware, and clear error messages.',
    ),
    difficulty: 'intermediate',
    minutes: 16,
    group: build,
    prerequisites: ['express-mongoose'],
    objectives: [
      t('تكتب zod schemas للـ create والـ update', 'Write zod schemas for create and update'),
      t('تعمل middleware `validate` يغطي body و params و query', 'Build a `validate` middleware covering body, params and query'),
      t('تستخدم `coerce` للـ query strings و `strict`/strip للـ keys الزيادة', 'Use `coerce` for query strings and strict/strip for extra keys'),
      t('تستنتج TypeScript types من الـ schema', 'Infer TypeScript types from the schema'),
    ],
    sections: [
      sec('why', t('ليه validation عند الـ edge؟', 'Why validate at the edge?'), [
        p(
          "الـ client ممكن يبعت أي حاجة: `price: \"free\"`، `role: \"admin\"`، أو `{ \"$gt\": \"\" }` في field متوقع يبقى string (NoSQL injection). الـ validation عند دخول الـ request بيضمن إن الـ service بيستقبل بيانات بالشكل المتوقع بالظبط، وبيرجع 400 بتفاصيل بدل 500 غامض.",
          'A client can send anything: `price: "free"`, `role: "admin"`, or `{ "$gt": "" }` in a field expected to be a string (NoSQL injection). Validating as the request enters guarantees the service receives exactly the expected shape and returns a detailed 400 instead of an opaque 500.',
        ),
        version(
          "الأمثلة بـ zod 4 (stable من 2025). أغلب الـ API زي zod 3؛ الفرق إن فيه top-level helpers زي `z.email()` و `z.url()`.",
          'Examples use zod 4 (stable since 2025). Most of the API matches zod 3; it adds top-level helpers like `z.email()` and `z.url()`.',
        ),
      ]),
      sec('schemas', t('الـ Schemas', 'Schemas'), [
        code('javascript', `
          // src/schemas/product.schema.js
          import { z } from 'zod';

          const objectId = z.string().regex(/^[a-f\\d]{24}$/i, 'Invalid id');

          export const createProductSchema = z.object({
            name: z.string().trim().min(2).max(120),
            description: z.string().max(2000).optional(),
            price: z.number().nonnegative().multipleOf(0.01),
            stock: z.number().int().min(0).default(0),
            category: objectId,
          });

          export const updateProductSchema = createProductSchema.partial();

          export const idParamSchema = z.object({ id: objectId });

          export const listQuerySchema = z.object({
            page: z.coerce.number().int().min(1).default(1),
            limit: z.coerce.number().int().min(1).max(100).default(20),
            sort: z.string().regex(/^-?(price|createdAt|name)(,-?(price|createdAt|name))*$/).optional(),
            category: objectId.optional(),
            minPrice: z.coerce.number().min(0).optional(),
            maxPrice: z.coerce.number().min(0).optional(),
            q: z.string().trim().max(100).optional(),
          }).refine((v) => v.minPrice === undefined || v.maxPrice === undefined || v.minPrice <= v.maxPrice, {
            message: 'minPrice must be <= maxPrice',
            path: ['minPrice'],
          });
        `, {
          notes: [
            [4, 'لازم ObjectId صالح — كده `{\"$gt\":\"\"}` يترفض لأنه مش string.', 'Must be a valid ObjectId — `{\"$gt\":\"\"}` is rejected because it is not a string.'],
            [14, '`partial` بتخلي كل الـ fields اختيارية للـ PATCH.', '`partial` makes every field optional for PATCH.'],
            [19, '`coerce` لأن الـ query دايما strings.', '`coerce` because query values are always strings.'],
            [21, 'whitelist للـ sort fields — ماتسمحش بالـ sort على أي field.', 'Whitelist sort fields — never allow sorting on arbitrary fields.'],
            [26, '`refine` للقواعد اللي بتربط أكتر من field.', '`refine` for rules spanning multiple fields.'],
          ],
        }),
        tip(
          "`z.object` افتراضيا بيشيل (strip) أي keys مش معرفة. ده بيحميك من mass assignment: لو حد بعت `role: 'admin'` في body التسجيل هيتشال. لو عايز ترفضها بـ error استخدم `z.strictObject`.",
          '`z.object` strips unknown keys by default. That protects against mass assignment: a `role: \'admin\'` in a registration body is dropped. Use `z.strictObject` to reject them with an error instead.',
        ),
      ]),
      sec('middleware', t('الـ validate middleware', 'The validate middleware'), [
        code('javascript', `
          // src/middlewares/validate.js
          export const validate = ({ body, params, query }) => (req, res, next) => {
            if (params) req.params = params.parse(req.params);
            if (body) req.body = body.parse(req.body ?? {});
            if (query) req.validatedQuery = query.parse(req.query);
            next();
          };
        `, {
          notes: [
            [3, '`parse` بيرمي `ZodError` لو فشل، والـ errorHandler بيحوله لـ 400.', '`parse` throws `ZodError` on failure; the errorHandler turns it into 400.'],
            [4, 'بنستبدل الـ body بالنسخة المنضفة (trimmed، defaults، من غير keys زيادة).', 'Replace the body with the cleaned version (trimmed, defaults, no extra keys).'],
            [5, 'في Express 5 `req.query` getter read-only، فبنحط النتيجة في property جديدة.', 'In Express 5 `req.query` is a read-only getter, so we store the result in a new property.'],
          ],
        }),
        code('javascript', `
          // src/routes/products.routes.js
          import { validate } from '../middlewares/validate.js';
          import { createProductSchema, updateProductSchema, idParamSchema, listQuerySchema } from '../schemas/product.schema.js';

          router.get('/', validate({ query: listQuerySchema }), ctrl.list);
          router.post('/', validate({ body: createProductSchema }), ctrl.create);
          router.get('/:id', validate({ params: idParamSchema }), ctrl.getOne);
          router.patch('/:id', validate({ params: idParamSchema, body: updateProductSchema }), ctrl.update);
          router.delete('/:id', validate({ params: idParamSchema }), ctrl.remove);
        `),
        code('http', `
          POST /api/v1/products
          Content-Type: application/json

          {"name":"K","price":-5,"category":"123","role":"admin"}

          HTTP/1.1 400 Bad Request
          {"error":{"code":"BAD_REQUEST","message":"Validation failed","details":{
            "name":["Too small: expected string to have >=2 characters"],
            "price":["Too small: expected number to be >=0"],
            "category":["Invalid id"]}}}
        `, {
          notes: [[4, '`role` اتشال بهدوء لأنه مش في الـ schema.', '`role` was silently stripped because it is not in the schema.']],
        }),
        mistake(
          "إنك تعمل validation في الـ controller بـ if's متفرقة. هتنسى field، والرسائل هتبقى مش متناسقة، والـ types مش هتبقى مضمونة.",
          'Validating inside controllers with scattered ifs. You will miss fields, messages will be inconsistent, and types will not be guaranteed.',
        ),
      ]),
      sec('types', t('Types من الـ schema', 'Types from the schema'), [
        p(
          "لو شغال TypeScript، الـ schema هي مصدر الحقيقة الوحيد: الـ type بيتولد منها فمايحصلش اختلاف بين الـ validation والـ types.",
          'With TypeScript, the schema is the single source of truth: the type is derived from it, so validation and types never drift.',
        ),
        code('typescript', `
          import { z } from 'zod';
          import { createProductSchema, listQuerySchema } from './product.schema.js';

          export type CreateProductInput = z.infer<typeof createProductSchema>;
          export type ListQuery = z.output<typeof listQuerySchema>;

          export async function create(data: CreateProductInput, userId: string) {
            // data.price is number, data.stock is number (default applied)
          }
        `),
        table(
          [t('المكتبة', 'Library'), t('الأسلوب', 'Style'), t('ملاحظة', 'Note')],
          ['zod', t('schema-first + TS inference', 'Schema-first + TS inference'), t('الأشهر حاليا؛ بيتشارك مع الـ frontend', 'Most popular today; shareable with the frontend')],
          ['joi', t('schema-first', 'Schema-first'), t('قديم وثابت، من غير TS inference كويس', 'Mature, weaker TS inference')],
          ['express-validator', t('middleware chains', 'Middleware chains'), t('مربوط بـ Express', 'Tied to Express')],
          ['class-validator', t('decorators', 'Decorators'), t('الافتراضي في [[nestjs]]', 'Default in [[nestjs]]')],
        ),
        best(
          "حط الـ schemas في package مشترك (monorepo) والـ frontend يستخدم نفسها في الـ forms. Validation واحدة في الاتنين.",
          'Place schemas in a shared package (monorepo) and reuse them in frontend forms. One validation for both sides.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه `z.coerce.number()` للـ query؟', 'Why `z.coerce.number()` for query params?'),
        options: [t('أسرع', 'It is faster'), t('لأن قيم الـ query strings دايما', 'Query values are always strings'), t('للأمان', 'Security'), t('Express بيطلبه', 'Express requires it')],
        answer: 1,
        explanation: t('`?page=2` بيوصل `\"2\"`.', '`?page=2` arrives as `\"2\"`.'),
        difficulty: 'beginner',
      },
      {
        q: t('`z.object` بيعمل إيه في الـ keys المش معرفة افتراضيا؟', 'What does `z.object` do with unknown keys by default?'),
        options: [t('بيرمي error', 'Throws'), t('بيشيلها (strip)', 'Strips them'), t('بيسيبها', 'Keeps them'), t('بيحولها null', 'Sets them to null')],
        answer: 1,
        explanation: t('ده بيحمي من mass assignment.', 'This protects against mass assignment.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في Express 5 ليه مانعملش `req.query = schema.parse(req.query)`؟', 'In Express 5 why not `req.query = schema.parse(req.query)`?'),
        options: [t('zod مايدعمش', 'zod does not support it'), t('`req.query` getter read-only', '`req.query` is a read-only getter'), t('بطيء', 'It is slow'), t('ينفع عادي', 'It works fine')],
        answer: 1,
        explanation: t('التعيين مش هيأثر؛ خزّن في property تانية.', 'Assignment has no effect; store it elsewhere.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Register schema', 'A register schema'),
        difficulty: 'intermediate',
        requirements: [
          t('name 2-50، email صالح (lowercase)، password 8+ فيها رقم وحرف', 'name 2-50, valid email (lowercased), password 8+ with a digit and a letter'),
          t('`confirmPassword` لازم يساوي password', '`confirmPassword` must equal password'),
          t('الناتج مايحتويش confirmPassword', 'Output excludes confirmPassword'),
        ],
        solution: {
          lang: 'javascript',
          code: `import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(50),
  email: z.email().transform((e) => e.toLowerCase()),
  password: z.string().min(8).regex(/[A-Za-z]/, 'Needs a letter').regex(/\\d/, 'Needs a digit'),
  confirmPassword: z.string(),
})
  .refine((v) => v.password === v.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })
  .transform(({ confirmPassword, ...rest }) => rest);`,
        },
        explanation: t('الـ `refine` بيقارن fieldين والـ `path` بيحدد فين الرسالة تظهر. الـ `transform` الأخير بيشيل الـ field اللي ملوش لازمة بعد الـ validation.', '`refine` compares two fields and `path` decides where the message appears. The final `transform` drops the field once validated.'),
      },
    ],
    interview: [
      {
        q: t('إيه هو mass assignment وإزاي بتمنعه؟', 'What is mass assignment and how do you prevent it?'),
        a: t(
          'لما تمرر `req.body` كله لـ `Model.create`، أي field في الـ model (زي `role` أو `isVerified`) ممكن الـ user يحدده. المنع: whitelist بـ schema (zod بيعمل strip)، أو تختار الـ fields صراحة، وماتمررش الـ body الخام للـ DB أبدا.',
          'Passing all of `req.body` into `Model.create` lets users set any model field (like `role` or `isVerified`). Prevent it with a whitelist schema (zod strips), or explicit field picking, and never pass a raw body to the DB.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('Validation في zod مقابل Mongoose schema — محتاج الاتنين؟', 'zod vs Mongoose schema validation — do you need both?'),
        a: t(
          'أيوه بأدوار مختلفة: zod عند الـ edge لشكل الـ request (types، coerce، رسائل للـ client، query/params). Mongoose كـ invariant على الداتا (required، enum، unique index) يحميها من أي مسار تاني بيكتب (scripts، workers).',
          'Yes, in different roles: zod at the edge for request shape (types, coercion, client messages, query/params). Mongoose as data invariants (required, enum, unique index) protecting data from any other write path (scripts, workers).',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['express-errors', 'express-auth', 'typescript'],
    realWorld: [
      t('tRPC و Next.js server actions بيستخدموا zod لنفس الغرض عند الـ boundary.', 'tRPC and Next.js server actions use zod for the same boundary validation.'),
      t('ثغرات NoSQL injection في login forms كانت بتتعمل بـ `{ \"$ne\": null }` في الـ password field.', 'NoSQL injection in login forms used `{ \"$ne\": null }` in the password field.'),
    ],
  },

  // ─────────────────────────────────────────────── express-auth
  {
    id: 'express-auth',
    title: t('خطوة 4: Authentication و Authorization بـ JWT', 'Step 4: Authentication and Authorization with JWT'),
    summary: t(
      'تسجيل ودخول بـ password hashing (argon2/bcrypt)، access token قصير + refresh token في HttpOnly cookie، middleware `requireAuth` و `requireRole`.',
      'Register and login with password hashing (argon2/bcrypt), a short access token + refresh token in an HttpOnly cookie, and `requireAuth` / `requireRole` middleware.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    group: build,
    prerequisites: ['express-validation'],
    objectives: [
      t('تفرق بين authentication و authorization', 'Distinguish authentication from authorization'),
      t('تعمل hash لكلمات السر بـ argon2 أو bcrypt صح', 'Hash passwords correctly with argon2 or bcrypt'),
      t('تصدر وتتحقق من JWT وتفهم محتواه وحدوده', 'Issue and verify JWTs and understand their contents and limits'),
      t('تطبق refresh tokens في cookies آمنة و role-based access', 'Implement refresh tokens in secure cookies and role-based access'),
    ],
    sections: [
      sec('concepts', t('Authentication مقابل Authorization', 'Authentication vs authorization'), [
        table(
          ['', 'Authentication', 'Authorization'],
          [t('السؤال', 'Question'), t('إنت مين؟', 'Who are you?'), t('مسموحلك تعمل إيه؟', 'What may you do?')],
          [t('الفشل', 'Failure'), '401 Unauthorized', '403 Forbidden'],
          [t('عندنا', 'Here'), '`requireAuth`', '`requireRole(\'admin\')`, ownership checks'],
        ),
        p(
          "JWT (JSON Web Token) هو string من 3 أجزاء `header.payload.signature` بـ base64url. الـ payload **مش متشفر** — أي حد يقدر يقراه — بس الـ signature بتضمن إن محدش عدّله. فماتحطش فيه أسرار.",
          'A JWT (JSON Web Token) is a three-part string `header.payload.signature` in base64url. The payload is **not encrypted** — anyone can read it — but the signature guarantees nobody tampered with it. Never put secrets in it.',
        ),
        diagram(`
          sequenceDiagram
            participant C as Client
            participant A as API
            participant DB as MongoDB
            C->>A: POST /auth/login email + password
            A->>DB: find user + password hash
            A->>A: argon2.verify
            A-->>C: 200 accessToken 15m + Set-Cookie refreshToken HttpOnly 7d
            C->>A: GET /products with Authorization Bearer accessToken
            A->>A: jwt.verify, no DB hit
            A-->>C: 200
            Note over C,A: access token expired
            C->>A: POST /auth/refresh with cookie
            A->>DB: check refresh token not revoked
            A-->>C: new accessToken + rotated cookie
        `),
      ]),
      sec('hashing', t('Password hashing', 'Password hashing'), [
        p(
          "ماتخزنش كلمة السر أبدا، ولا تعملها hash بـ SHA-256 (سريع جدا — GPU بيجرب مليارات في الثانية). استخدم خوارزمية بطيئة عن قصد وفيها salt: **argon2id** (الأحدث والموصى بيه من OWASP) أو **bcrypt** (cost 12+).",
          'Never store passwords, and never hash them with SHA-256 (far too fast — GPUs try billions per second). Use a deliberately slow, salted algorithm: **argon2id** (newest, OWASP-recommended) or **bcrypt** (cost 12+).',
        ),
        code('javascript', `
          import argon2 from 'argon2';

          const hash = await argon2.hash('S3cret!pass', { type: argon2.argon2id });
          console.log(hash.slice(0, 30) + '...');
          console.log(await argon2.verify(hash, 'S3cret!pass'));
          console.log(await argon2.verify(hash, 'wrong'));

          // bcrypt alternative
          import bcrypt from 'bcrypt';
          const h2 = await bcrypt.hash('S3cret!pass', 12);
          console.log(await bcrypt.compare('S3cret!pass', h2));
        `, {
          notes: [
            [3, 'الـ salt والـ parameters بيتخزنوا جوه الـ hash string نفسه.', 'The salt and parameters are stored inside the hash string itself.'],
            [10, '12 = 2^12 iterations؛ زودها مع تطور الـ hardware.', '12 = 2^12 iterations; raise it as hardware improves.'],
          ],
          output: `
            $argon2id$v=19$m=65536,t=3,p=4...
            true
            false
            true
          `,
        }),
        warn(
          "bcrypt بيقطع كلمة السر عند 72 byte. لو بتسمح بـ passphrases طويلة جدا، argon2 أحسن.",
          'bcrypt truncates passwords at 72 bytes. If you allow very long passphrases, prefer argon2.',
        ),
      ]),
      sec('service', t('الـ Auth service', 'The auth service'), [
        code('bash', `
          npm install argon2 jsonwebtoken cookie-parser
        `),
        code('javascript', `
          // src/services/auth.service.js
          import argon2 from 'argon2';
          import jwt from 'jsonwebtoken';
          import { randomUUID } from 'node:crypto';
          import { User } from '../models/user.model.js';
          import { RefreshToken } from '../models/refreshToken.model.js';
          import { AppError } from '../utils/AppError.js';
          import { config } from '../config.js';

          const signAccess = (user) =>
            jwt.sign({ sub: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: '15m', algorithm: 'HS256' });

          async function issueRefresh(userId) {
            const jti = randomUUID();
            await RefreshToken.create({ jti, user: userId, expiresAt: new Date(Date.now() + 7 * 864e5) });
            return jwt.sign({ sub: String(userId), jti }, config.JWT_REFRESH_SECRET, { expiresIn: '7d' });
          }

          export async function register({ name, email, password }) {
            const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
            const user = await User.create({ name, email, password: passwordHash });
            return { user, accessToken: signAccess(user), refreshToken: await issueRefresh(user.id) };
          }

          export async function login({ email, password }) {
            const user = await User.findOne({ email }).select('+password');
            const ok = user && (await argon2.verify(user.password, password));
            if (!ok) throw AppError.unauthorized('Invalid email or password');
            return { user, accessToken: signAccess(user), refreshToken: await issueRefresh(user.id) };
          }

          export async function refresh(token) {
            const payload = jwt.verify(token, config.JWT_REFRESH_SECRET);
            const stored = await RefreshToken.findOneAndDelete({ jti: payload.jti });
            if (!stored) {
              await RefreshToken.deleteMany({ user: payload.sub });
              throw AppError.unauthorized('Refresh token reused');
            }
            const user = await User.findById(payload.sub);
            if (!user) throw AppError.unauthorized();
            return { accessToken: signAccess(user), refreshToken: await issueRefresh(user.id) };
          }

          export async function logout(token) {
            try {
              const { jti } = jwt.verify(token, config.JWT_REFRESH_SECRET);
              await RefreshToken.deleteOne({ jti });
            } catch { /* already invalid */ }
          }
        `, {
          notes: [
            [11, '`sub` = user id، و `role` عشان الـ authorization من غير DB. مفيش email ولا أسرار.', '`sub` = user id, plus `role` for authorization without a DB hit. No email, no secrets.'],
            [14, 'كل refresh token ليه `jti` متخزن في الـ DB عشان نقدر نلغيه.', 'Each refresh token has a `jti` stored in the DB so it can be revoked.'],
            [27, 'نفس الرسالة سواء الـ email غلط أو الـ password — مانكشفش مين مسجل.', 'Same message whether email or password is wrong — do not reveal who is registered.'],
            [33, '**Rotation**: كل refresh بيمسح القديم ويصدر جديد.', '**Rotation**: each refresh deletes the old token and issues a new one.'],
            [35, 'لو token قديم اتستخدم تاني يبقى غالبا اتسرق — نلغي كل sessions الـ user.', 'Reuse of an old token suggests theft — revoke all of the user\'s sessions.'],
          ],
        }),
      ]),
      sec('controller-cookies', t('الـ Controller والـ cookies', 'Controller and cookies'), [
        code('javascript', `
          // src/controllers/auth.controller.js
          import * as auth from '../services/auth.service.js';
          import { config } from '../config.js';

          const refreshCookie = {
            httpOnly: true,
            secure: config.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/api/v1/auth',
            maxAge: 7 * 24 * 60 * 60 * 1000,
          };

          export async function register(req, res) {
            const { user, accessToken, refreshToken } = await auth.register(req.body);
            res.cookie('refreshToken', refreshToken, refreshCookie).status(201).json({ user, accessToken });
          }
          export async function login(req, res) {
            const { user, accessToken, refreshToken } = await auth.login(req.body);
            res.cookie('refreshToken', refreshToken, refreshCookie).json({ user, accessToken });
          }
          export async function refresh(req, res) {
            const { accessToken, refreshToken } = await auth.refresh(req.cookies.refreshToken ?? '');
            res.cookie('refreshToken', refreshToken, refreshCookie).json({ accessToken });
          }
          export async function logout(req, res) {
            await auth.logout(req.cookies.refreshToken ?? '');
            res.clearCookie('refreshToken', { ...refreshCookie, maxAge: undefined }).sendStatus(204);
          }
          export async function me(req, res) {
            res.json(req.user);
          }
        `, {
          notes: [
            [6, '`httpOnly` = JavaScript في المتصفح مايقدرش يقراه؛ XSS مايسرقهوش.', '`httpOnly` = browser JavaScript cannot read it; XSS cannot steal it.'],
            [8, '`strict` بيمنع الـ cookie تتبعت مع requests من مواقع تانية (CSRF).', '`strict` stops the cookie being sent on cross-site requests (CSRF).'],
            [9, 'الـ cookie بتتبعت لـ auth routes بس، مش مع كل request.', 'The cookie is sent only to auth routes, not every request.'],
          ],
        }),
        table(
          [t('مكان التخزين', 'Storage'), 'XSS', 'CSRF', t('ملاحظة', 'Note')],
          ['localStorage', t('معرض', 'Exposed'), t('آمن', 'Safe'), t('سهل بس أي XSS يسرق الـ token', 'Easy, but any XSS steals the token')],
          [t('HttpOnly cookie', 'HttpOnly cookie'), t('آمن من السرقة', 'Safe from theft'), t('محتاج SameSite/CSRF token', 'Needs SameSite/CSRF token'), t('الأفضل للـ refresh token', 'Best for the refresh token')],
          [t('Memory (JS variable)', 'Memory (JS variable)'), t('أقل تعرض', 'Less exposed'), t('آمن', 'Safe'), t('بيضيع مع الـ refresh؛ مناسب للـ access token', 'Lost on reload; good for the access token')],
        ),
      ]),
      sec('middleware', t('requireAuth و requireRole', 'requireAuth and requireRole'), [
        code('javascript', `
          // src/middlewares/auth.js
          import jwt from 'jsonwebtoken';
          import { AppError } from '../utils/AppError.js';
          import { config } from '../config.js';

          export function requireAuth(req, res, next) {
            const header = req.get('authorization') ?? '';
            const [scheme, token] = header.split(' ');
            if (scheme !== 'Bearer' || !token) throw AppError.unauthorized();
            const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
            req.user = { id: payload.sub, role: payload.role };
            next();
          }

          export const requireRole = (...roles) => (req, res, next) => {
            if (!req.user) throw AppError.unauthorized();
            if (!roles.includes(req.user.role)) throw AppError.forbidden();
            next();
          };
        `, {
          notes: [
            [10, 'حدد `algorithms` دايما — بيمنع هجمات `alg: none` أو تبديل الخوارزمية.', 'Always pin `algorithms` — prevents `alg: none` or algorithm-swap attacks.'],
            [10, 'لو expired أو signature غلط بيرمي، والـ errorHandler بيرجع 401.', 'Throws on expiry or bad signature; the errorHandler returns 401.'],
          ],
        }),
        code('javascript', `
          // routes
          router.post('/auth/register', validate({ body: registerSchema }), auth.register);
          router.post('/auth/login', validate({ body: loginSchema }), auth.login);
          router.post('/auth/refresh', auth.refresh);
          router.post('/auth/logout', auth.logout);
          router.get('/auth/me', requireAuth, auth.me);

          // products: public reads, admin writes
          router.get('/', validate({ query: listQuerySchema }), ctrl.list);
          router.post('/', requireAuth, requireRole('admin'), validate({ body: createProductSchema }), ctrl.create);
          router.patch('/:id', requireAuth, requireRole('admin'), validate({ params: idParamSchema, body: updateProductSchema }), ctrl.update);
        `),
        p(
          "الـ role مش كفاية دايما. \"الـ user يعدّل الـ order بتاعه بس\" ده **ownership check** ومكانه الـ service: `if (!order.user.equals(userId)) throw AppError.forbidden()`. ولو مش عايز تكشف إن الـ resource موجود رجّع 404 بدل 403.",
          'Roles are not always enough. "A user may edit only their own order" is an **ownership check** and belongs in the service: `if (!order.user.equals(userId)) throw AppError.forbidden()`. To avoid revealing existence, return 404 instead of 403.',
        ),
        mistake(
          "access token صلاحيته أيام أو شهور. JWT مايتلغيش قبل ما ينتهي؛ لو اتسرق، الحرامي معاه وصول طول المدة دي. خليه 5-15 دقيقة واعتمد على الـ refresh.",
          'Access tokens valid for days or months. A JWT cannot be revoked before expiry; if stolen, the thief has access for that whole period. Keep it at 5-15 minutes and rely on refresh.',
        ),
        best(
          "secrets طويلة وعشوائية (32+ byte) ومختلفة للـ access والـ refresh. في أنظمة متعددة الخدمات استخدم RS256/EdDSA (private key للتوقيع، public key للتحقق).",
          'Long random secrets (32+ bytes), different for access and refresh. In multi-service systems use RS256/EdDSA (private key signs, public key verifies).',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('محتوى الـ JWT payload:', 'The JWT payload is:'),
        options: [t('متشفر', 'Encrypted'), t('مقروء لأي حد بس محمي من التعديل بالـ signature', 'Readable by anyone but tamper-proof via the signature'), t('سري تماما', 'Fully secret'), t('مخزن في السيرفر', 'Stored on the server')],
        answer: 1,
        explanation: t('base64url مش encryption.', 'base64url is not encryption.'),
        difficulty: 'intermediate',
      },
      {
        q: t('user مسجل حاول يمسح منتج وهو مش admin. الـ status؟', 'A logged-in non-admin tries to delete a product. Status?'),
        options: [t('401', '401'), t('403', '403'), t('404', '404'), t('400', '400')],
        answer: 1,
        explanation: t('معروف مين هو بس مش مسموحله.', 'We know who they are; they are not allowed.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه SHA-256 مش مناسب لكلمات السر؟', 'Why is SHA-256 unsuitable for passwords?'),
        options: [t('بطيء', 'Too slow'), t('سريع جدا فالـ brute force سهل', 'Too fast, making brute force easy'), t('مش آمن cryptographically', 'Not cryptographically secure'), t('بيطلع طويل', 'Output too long')],
        answer: 1,
        explanation: t('الـ password hashing لازم يكون بطيء ومكلف عن قصد.', 'Password hashing must be deliberately slow and costly.'),
        difficulty: 'intermediate',
      },
      {
        q: t('refresh token قديم اتستخدم بعد الـ rotation. الصح؟', 'An old refresh token is used after rotation. Correct response?'),
        options: [t('تقبله', 'Accept it'), t('ترفضه وتلغي كل sessions الـ user', 'Reject and revoke all the user\'s sessions'), t('تتجاهل', 'Ignore it'), t('تديله access token بس', 'Issue only an access token')],
        answer: 1,
        explanation: t('reuse detection = علامة سرقة.', 'Reuse detection signals theft.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Ownership check للـ orders', 'Ownership check for orders'),
        difficulty: 'advanced',
        requirements: [
          t('`GET /orders/:id`: الـ customer يشوف orders بتاعته بس، والـ admin يشوف الكل', '`GET /orders/:id`: customers see only their own orders, admins see all'),
          t('لو مش بتاعته رجّع 404 (ماتكشفش وجوده)', 'If not theirs, return 404 (do not reveal existence)'),
        ],
        solution: {
          lang: 'javascript',
          code: `// services/orders.service.js
export async function getForUser(orderId, user) {
  const filter = { _id: orderId };
  if (user.role !== 'admin') filter.user = user.id;
  const order = await Order.findOne(filter).lean();
  if (!order) throw AppError.notFound('Order');
  return order;
}

// controllers/orders.controller.js
export const getOne = async (req, res) => res.json(await ordersService.getForUser(req.params.id, req.user));

// routes
router.get('/:id', requireAuth, validate({ params: idParamSchema }), ctrl.getOne);`,
        },
        explanation: t('حطينا شرط الملكية جوه الـ query نفسه بدل ما نجيب الـ order ونقارن بعدين — أبسط ومستحيل تنسى الـ check.', 'The ownership condition lives inside the query itself rather than fetching then comparing — simpler and impossible to forget.'),
      },
    ],
    interview: [
      {
        q: t('JWT ولا sessions؟', 'JWT or sessions?'),
        a: t(
          'Sessions (ID في cookie + state في Redis): سهل تلغيها فورا، بس محتاج shared store. JWT stateless: مافيش DB hit لكل request وسهل بين خدمات، بس صعب تلغيه قبل الـ expiry. الحل الشائع: access JWT قصير + refresh token stateful قابل للإلغاء. لـ web app بـ backend واحد الـ sessions غالبا أبسط وأأمن.',
          'Sessions (ID in a cookie + state in Redis): instant revocation but need a shared store. Stateless JWTs: no DB hit per request and easy across services, but hard to revoke before expiry. The common hybrid: a short access JWT + a stateful, revocable refresh token. For a web app with a single backend, sessions are often simpler and safer.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تعمل logout من كل الأجهزة؟', 'How do you log out of all devices?')],
      },
      {
        q: t('إيه الثغرات الشائعة في تطبيق JWT؟', 'Common JWT implementation vulnerabilities?'),
        a: t(
          'عدم تحديد `algorithms` (هجوم `alg: none` أو استخدام الـ public key كـ HMAC secret)، secret ضعيف، tokens صلاحيتها طويلة، بيانات حساسة في الـ payload، تخزين في localStorage مع XSS، وعدم وجود rotation/revocation للـ refresh tokens.',
          'Not pinning `algorithms` (`alg: none` or using the public key as an HMAC secret), weak secrets, long-lived tokens, sensitive payload data, localStorage storage combined with XSS, and no rotation/revocation for refresh tokens.',
        ),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['express-security', 'security', 'http'],
    realWorld: [
      t('Auth0 و Clerk و Supabase Auth بيطبقوا نفس نمط access + refresh rotation.', 'Auth0, Clerk and Supabase Auth implement the same access + refresh-rotation pattern.'),
      t('OWASP Password Storage Cheat Sheet بيوصي بـ argon2id كأول اختيار.', 'The OWASP Password Storage Cheat Sheet recommends argon2id first.'),
    ],
  },

  // ─────────────────────────────────────────────── express-pagination
  {
    id: 'express-pagination',
    title: t('خطوة 5: Pagination و Filtering و Sorting', 'Step 5: Pagination, Filtering and Sorting'),
    summary: t(
      'نخلي `GET /products` جاهز للـ production: offset و cursor pagination، filters آمنة، sorting بـ whitelist، search، و metadata في الرد.',
      'Make `GET /products` production-ready: offset and cursor pagination, safe filters, whitelisted sorting, search, and response metadata.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: build,
    prerequisites: ['express-validation'],
    objectives: [
      t('تطبق offset pagination مع total و pages', 'Implement offset pagination with total and pages'),
      t('تفهم إمتى cursor pagination أحسن وتطبقه', 'Know when cursor pagination is better and implement it'),
      t('تبني Mongo filter من query متعمله validation من غير injection', 'Build a Mongo filter from a validated query without injection'),
      t('تربط الـ indexes بالـ queries الشائعة', 'Align indexes with common queries'),
    ],
    sections: [
      sec('why', t('ليه pagination؟', 'Why paginate?'), [
        p(
          "`Product.find()` من غير limit على 200 ألف منتج = MBs من JSON، ذاكرة عالية في السيرفر، ووقت تحميل طويل في الموبايل. لازم كل list endpoint يكون فيه حد أقصى إجباري.",
          '`Product.find()` without a limit on 200k products means MBs of JSON, high server memory and slow mobile loads. Every list endpoint needs a mandatory maximum.',
        ),
        table(
          ['', 'Offset (`?page=3&limit=20`)', 'Cursor (`?after=abc&limit=20`)'],
          [t('القفز لصفحة', 'Jump to page'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('الأداء مع صفحات بعيدة', 'Deep-page performance'), t('بيبطأ (`skip` بيعدي على كل اللي قبله)', 'Degrades (`skip` walks all prior docs)'), t('ثابت (بيستخدم index)', 'Constant (uses an index)')],
          [t('ثبات مع إضافات جديدة', 'Stable under inserts'), t('عناصر بتتكرر أو تتنط', 'Items duplicate or skip'), t('ثابت', 'Stable')],
          [t('مناسب لـ', 'Good for'), t('admin tables، نتائج بحث بأرقام صفحات', 'Admin tables, numbered search results'), t('infinite scroll، feeds، APIs كبيرة', 'Infinite scroll, feeds, large APIs')],
        ),
      ]),
      sec('offset', t('Offset pagination + filters + sort', 'Offset pagination + filters + sort'), [
        code('javascript', `
          // src/services/products.service.js
          export async function list(q) {
            const filter = { isActive: true };
            if (q.category) filter.category = q.category;
            if (q.minPrice !== undefined || q.maxPrice !== undefined) {
              filter.price = {};
              if (q.minPrice !== undefined) filter.price.$gte = q.minPrice;
              if (q.maxPrice !== undefined) filter.price.$lte = q.maxPrice;
            }
            if (q.q) filter.$text = { $search: q.q };

            const sort = q.sort ? q.sort.split(',').join(' ') : '-createdAt';
            const skip = (q.page - 1) * q.limit;

            const [items, total] = await Promise.all([
              Product.find(filter).sort(sort + ' _id').skip(skip).limit(q.limit)
                .select('name slug price stock images category')
                .populate('category', 'name')
                .lean(),
              Product.countDocuments(filter),
            ]);

            return {
              data: items,
              meta: { page: q.page, limit: q.limit, total, pages: Math.ceil(total / q.limit) },
            };
          }
        `, {
          notes: [
            [3, 'بنبني الـ filter بإيدنا من قيم typed — مش بنمرر `req.query` للـ DB.', 'We build the filter from typed values — never passing `req.query` to the DB.'],
            [12, '`-price,name` → `-price name`؛ الـ fields اتعملها whitelist في الـ zod schema.', '`-price,name` → `-price name`; fields were whitelisted in the zod schema.'],
            [16, 'بنضيف `_id` كـ tiebreaker عشان الترتيب يبقى ثابت لو قيم متساوية.', 'Add `_id` as a tiebreaker so ordering is stable for equal values.'],
            [21, 'الـ query والـ count بالتوازي.', 'Query and count in parallel.'],
          ],
        }),
        code('javascript', `
          // controller
          export async function list(req, res) {
            const result = await productsService.list(req.validatedQuery);
            res.json(result);
          }
        `),
        code('http', `
          GET /api/v1/products?category=665f...&minPrice=500&maxPrice=3000&sort=-price&page=2&limit=2

          HTTP/1.1 200 OK
          {
            "data": [
              { "id": "6660...", "name": "Mechanical Keyboard", "price": 2800, "stock": 12, "category": { "name": "Peripherals" } },
              { "id": "6661...", "name": "Gaming Mouse", "price": 1500, "stock": 0, "category": { "name": "Peripherals" } }
            ],
            "meta": { "page": 2, "limit": 2, "total": 9, "pages": 5 }
          }
        `),
        mistake(
          "`Product.find(req.query)`. الـ attacker يبعت `?price[$gt]=0` أو `?isActive[$ne]=true` ويشوف منتجات مخفية. دايما ابني الـ filter من قيم اتعملها validation.",
          '`Product.find(req.query)`. An attacker sends `?price[$gt]=0` or `?isActive[$ne]=true` and sees hidden products. Always build the filter from validated values.',
        ),
        warn(
          "`countDocuments` على collection ضخمة بـ filter معقد ممكن يبقى مكلف. لو الرقم الدقيق مش مهم، رجّع `hasNext` بس (هات `limit + 1` عنصر).",
          '`countDocuments` on a huge collection with a complex filter can be expensive. If the exact number is not needed, return only `hasNext` (fetch `limit + 1` items).',
        ),
      ]),
      sec('cursor', t('Cursor pagination', 'Cursor pagination'), [
        p(
          "بدل \"اعدي 10000 عنصر\"، بنقول \"هات اللي بعد آخر عنصر شفته\". الـ cursor بيبقى قيمة الـ sort field + `_id` متشفرة base64 عشان الـ client يعاملها كـ opaque string.",
          'Instead of "skip 10,000 items" we say "give me what comes after the last item I saw". The cursor encodes the sort field + `_id` in base64 so the client treats it as an opaque string.',
        ),
        code('javascript', `
          const encode = (doc) => Buffer.from(JSON.stringify([doc.createdAt, doc._id])).toString('base64url');
          const decode = (c) => JSON.parse(Buffer.from(c, 'base64url').toString());

          export async function feed({ after, limit = 20 }) {
            const filter = { isActive: true };
            if (after) {
              const [createdAt, id] = decode(after);
              filter.$or = [
                { createdAt: { $lt: new Date(createdAt) } },
                { createdAt: new Date(createdAt), _id: { $lt: id } },
              ];
            }
            const docs = await Product.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1).lean();
            const hasNext = docs.length > limit;
            const data = hasNext ? docs.slice(0, limit) : docs;
            return { data, meta: { nextCursor: hasNext ? encode(data.at(-1)) : null } };
          }
        `, {
          notes: [
            [8, 'الشرط ده \"أقدم من آخر عنصر، أو نفس الوقت و id أصغر\".', 'The condition reads "older than the last item, or same time with a smaller id".'],
            [12, 'محتاج index `{ createdAt: -1, _id: -1 }`.', 'Requires an index `{ createdAt: -1, _id: -1 }`.'],
            [13, '`limit + 1` عشان نعرف فيه صفحة كمان من غير count.', '`limit + 1` reveals whether another page exists without a count.'],
          ],
        }),
      ]),
      sec('indexes', t('الـ Indexes', 'Indexes'), [
        p(
          "كل combination شائع من filter + sort محتاج index يغطيه، وإلا MongoDB هيعمل collection scan وبعدين sort في الـ memory (وده ليه حد 100MB). القاعدة التقريبية (ESR): Equality fields الأول، بعدين Sort، بعدين Range.",
          'Each common filter + sort combination needs an index covering it, or MongoDB does a collection scan plus an in-memory sort (capped at 100MB). Rule of thumb (ESR): Equality fields first, then Sort, then Range.',
        ),
        code('javascript', `
          // filter: category (equality) + price range, sort: -createdAt
          productSchema.index({ category: 1, createdAt: -1, price: 1 });

          // check the plan
          const plan = await Product.find({ category: id, price: { $gte: 500 } })
            .sort('-createdAt').explain('executionStats');
          console.log(plan.queryPlanner.winningPlan.stage, plan.executionStats.totalDocsExamined);
        `, { output: 'FETCH 20' }),
        best(
          "حط `limit` max في الـ schema (مثلا 100)، رجّع metadata موحدة، وخلي الـ default sort ثابت ومغطّى بـ index.",
          'Cap `limit` in the schema (e.g. 100), return uniform metadata, and keep a stable default sort covered by an index.',
        ),
        info(
          "تفاصيل تصميم الـ pagination على مستوى الـ API (Link headers، شكل الـ envelope) في [[api-design]].",
          'API-level pagination design (Link headers, envelope shape) is covered in [[api-design]].',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه `skip(100000)` بطيء؟', 'Why is `skip(100000)` slow?'),
        options: [t('عشان الـ network', 'Network'), t('الـ DB بتعدي فعليا على الـ 100000 document', 'The DB actually walks over 100,000 documents'), t('عشان JSON', 'JSON'), t('مش بطيء', 'It is not slow')],
        answer: 1,
        explanation: t('skip مش بيقفز؛ بيعد.', 'skip does not jump; it counts.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه خطر `Product.find(req.query)`؟', 'What is dangerous about `Product.find(req.query)`?'),
        options: [t('بطيء', 'Slow'), t('NoSQL operator injection زي `$ne`', 'NoSQL operator injection like `$ne`'), t('مش هيرجع حاجة', 'Returns nothing'), t('مافيش خطر', 'No danger')],
        answer: 1,
        explanation: t('الـ query parser ممكن يحوّل `a[$ne]=1` لـ object.', 'The query parser can turn `a[$ne]=1` into an object.'),
        difficulty: 'intermediate',
      },
      {
        q: t('infinite scroll لـ feed بيتحدث كل ثانية. تختار؟', 'Infinite scroll on a feed updated every second. Choose:'),
        options: [t('Offset', 'Offset'), t('Cursor', 'Cursor'), t('مفيش pagination', 'No pagination'), t('Random', 'Random')],
        answer: 1,
        explanation: t('الـ cursor ثابت مع الإضافات الجديدة.', 'Cursors are stable under inserts.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Field selection', 'Field selection'),
        difficulty: 'intermediate',
        requirements: [
          t('دعم `?fields=name,price` لاختيار الـ fields المرجعة', 'Support `?fields=name,price` to choose returned fields'),
          t('الـ whitelist: name, price, stock, images, slug', 'Whitelist: name, price, stock, images, slug'),
          t('أي field تاني يرجع 400', 'Any other field returns 400'),
        ],
        solution: {
          lang: 'javascript',
          code: `// schema
const allowed = ['name', 'price', 'stock', 'images', 'slug'];
fields: z.string()
  .transform((s) => s.split(',').map((f) => f.trim()).filter(Boolean))
  .refine((arr) => arr.every((f) => allowed.includes(f)), { message: 'Unknown field' })
  .optional(),

// service
const projection = q.fields ? q.fields.join(' ') : 'name slug price stock images category';
Product.find(filter).select(projection) /* ... */;`,
        },
        explanation: t('الـ whitelist بيمنع حد يطلب fields داخلية (زي cost أو supplier). الـ `transform` بيحول الـ string لـ array قبل الـ refine.', 'The whitelist prevents requesting internal fields (like cost or supplier). `transform` turns the string into an array before `refine`.'),
      },
    ],
    interview: [
      {
        q: t('صمم pagination لـ API فيه 50 مليون record.', 'Design pagination for an API with 50 million records.'),
        a: t(
          'Cursor-based على sort ثابت بـ tiebreaker (`createdAt, _id`) مع compound index مطابق. مافيش total count دقيق (أو تقريبي من stats)، `limit + 1` عشان `hasNext`، و cursor opaque (base64). لو محتاج jump لصفحات، حدد أقصى عمق أو استخدم search engine (Elasticsearch).',
          'Cursor-based on a stable sort with a tiebreaker (`createdAt, _id`) and a matching compound index. No exact total (or an estimate from stats), `limit + 1` for `hasNext`, and an opaque base64 cursor. If page jumping is needed, cap the depth or use a search engine (Elasticsearch).',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
      {
        q: t('ليه sort ثابت مهم في الـ pagination؟', 'Why does a stable sort matter for pagination?'),
        a: t(
          'لو بترتب بـ field فيه قيم متساوية (price) من غير tiebreaker، الـ DB ممكن ترجع ترتيب مختلف بين الصفحات، فعناصر تتكرر أو تختفي. إضافة `_id` بتخلي الترتيب deterministic.',
          'Sorting on a field with ties (price) without a tiebreaker lets the DB return different orders across pages, so items repeat or vanish. Adding `_id` makes the order deterministic.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['express-validation', 'api-design', 'mongodb'],
    realWorld: [
      t('GitHub و Stripe و Slack APIs بيستخدموا cursor pagination (`starting_after`، `cursor`).', 'GitHub, Stripe and Slack APIs use cursor pagination (`starting_after`, `cursor`).'),
      t('لوحات الـ admin بتفضل offset عشان أرقام الصفحات والـ total.', 'Admin dashboards prefer offset for page numbers and totals.'),
    ],
  },
];

export default lessons;
