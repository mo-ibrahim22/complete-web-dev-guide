import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * mongodb module: Mongoose fundamentals: schemas, models, documents,
 * validation, timestamps, CRUD, lean, and native driver vs Mongoose.
 */
const lesson: Lesson = {
  id: 'mongodb-mongoose-basics',
  title: t('Mongoose: الـ Schemas والـ Models والـ Validation', 'Mongoose: Schemas, Models and Validation'),
  summary: t(
    'Mongoose هو ODM لـ MongoDB في Node: إزاي تعرّف schema بأنواع و validation، تعمل model، تتعامل مع الـ documents، تستخدم timestamps و lean، تكتب CRUD بـ TypeScript، وإمتى تفضل الـ native driver.',
    'Mongoose is an ODM for MongoDB in Node: how to define a schema with types and validation, create a model, work with documents, use timestamps and lean, write CRUD with TypeScript, and when to prefer the native driver.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('Mongoose', 'Mongoose'),
  prerequisites: ['mongodb-crud', 'mongodb-data-modeling'],
  objectives: [
    t('تفرق بين schema و model و document', 'Distinguish schema, model and document'),
    t('تكتب schema بأنواع و validators و defaults و indexes', 'Write a schema with types, validators, defaults and indexes'),
    t('تعمل CRUD بـ Mongoose وتفهم الفرق بين save و updateOne', 'Do CRUD with Mongoose and understand save versus updateOne'),
    t('تستخدم lean() للقراءات السريعة', 'Use lean() for fast reads'),
    t('تقرر بين Mongoose والـ native driver', 'Decide between Mongoose and the native driver'),
  ],
  sections: [
    sec('what', t('Mongoose بيعمل إيه؟', 'What does Mongoose do?'), [
      p(
        "MongoDB نفسه schema-flexible: أي document بأي شكل يدخل. ده حلو للمرونة بس خطير في app حقيقي: field مكتوب غلط (`emial`)، رقم متخزن كـ string، أو document ناقصه حاجة مهمة. **Mongoose** بيحط طبقة فوق الـ driver: بتعرّف **schema** في الكود، وهو بيعمل casting للأنواع و validation و defaults و hooks قبل ما يكتب.",
        "MongoDB itself is schema-flexible: any document shape is accepted. Great for flexibility, dangerous in a real app: a misspelled field (`emial`), a number stored as a string, or a document missing something essential. **Mongoose** adds a layer on top of the driver: you define a **schema** in code, and it performs type casting, validation, defaults and hooks before writing.",
      ),
      diagram(`
        flowchart LR
          S["Schema: shape + rules"] --> M["Model: mongoose.model - maps to a collection"]
          M --> D["Document: an instance with save, validate"]
          M --> Q["Query: find, updateOne... chainable"]
          D --> DB[("MongoDB via driver")]
          Q --> DB
      `, t('Schema → Model → Documents و Queries', 'Schema → Model → Documents and Queries')),
      table(
        [t('المصطلح', 'Term'), t('المعنى', 'Meaning'), t('مثال', 'Example')],
        ['Schema', t('تعريف الشكل والقواعد', 'Definition of shape and rules'), '`new Schema({ email: String })`'],
        ['Model', t('class مربوطة بـ collection', 'A class bound to a collection'), "`model('User', userSchema)` → `users`"],
        ['Document', t('instance من الـ model فيه methods', 'A model instance with methods'), '`const u = new User({...}); await u.save()`'],
        ['Query', t('عملية lazy بتتنفذ بـ await أو exec', 'A lazy operation executed by await or exec'), "`User.find({ role: 'admin' }).sort('-createdAt')`"],
      ),
    ]),
    sec('schema', t('تعريف Schema', 'Defining a schema'), [
      code('typescript', `
        import { Schema, model, InferSchemaType, Types } from 'mongoose';

        const addressSchema = new Schema(
          { city: { type: String, required: true }, street: String, isDefault: { type: Boolean, default: false } },
          { _id: false },
        );

        const userSchema = new Schema(
          {
            email: {
              type: String,
              required: [true, 'Email is required'],
              lowercase: true,
              trim: true,
              unique: true,
              match: [/^\\S+@\\S+\\.\\S+$/, 'Invalid email'],
            },
            name: { type: String, required: true, minlength: 2, maxlength: 80 },
            passwordHash: { type: String, required: true, select: false },
            role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
            age: { type: Number, min: 13 },
            addresses: {
              type: [addressSchema],
              validate: { validator: (v: unknown[]) => v.length <= 5, message: 'Max 5 addresses' },
            },
            referredBy: { type: Schema.Types.ObjectId, ref: 'User' },
          },
          { timestamps: true },
        );

        userSchema.index({ role: 1, createdAt: -1 });

        export type User = InferSchemaType<typeof userSchema>;
        export const UserModel = model('User', userSchema);
      `, {
        notes: [
          ['3-6', 'sub-schema للعناوين؛ `_id: false` عشان مش محتاجين id لكل عنوان.', 'A sub-schema for addresses; `_id: false` because each address does not need an id.'],
          [14, '`unique: true` مش validator! ده بيعمل unique index. الـ error بيجي من MongoDB (code 11000).', '`unique: true` is not a validator! It creates a unique index. The error comes from MongoDB (code 11000).'],
          [19, '`select: false`: الـ field مش بيرجع في الـ queries إلا لو طلبته صراحة `.select(\'+passwordHash\')`.', '`select: false`: the field is excluded from queries unless explicitly requested with `.select(\'+passwordHash\')`.'],
          [24, 'custom validator بيمنع الـ unbounded array.', 'A custom validator prevents an unbounded array.'],
          [26, '`ref` بيستخدمه `populate` (الدرس الجاي).', '`ref` is used by `populate` (next lesson).'],
          [29, '`timestamps` بيضيف `createdAt` و `updatedAt` ويحدثهم أوتوماتيك.', '`timestamps` adds `createdAt` and `updatedAt` and maintains them automatically.'],
          [34, '`InferSchemaType` بيطلّع TypeScript type من الـ schema من غير ما تكتبه مرتين.', '`InferSchemaType` derives a TypeScript type from the schema without writing it twice.'],
          [35, 'اسم الـ model `User` بيتحول لـ collection اسمها `users` (lowercase + plural).', 'The model name `User` maps to a collection named `users` (lowercased and pluralized).'],
        ],
      }),
      table(
        [t('النوع', 'Type'), t('ملاحظات', 'Notes')],
        ['String', t('`trim`، `lowercase`، `enum`، `match`، `minlength`', '`trim`, `lowercase`, `enum`, `match`, `minlength`')],
        ['Number', t('`min`، `max`. للفلوس استخدم integer بالقروش أو Decimal128', '`min`, `max`. For money use integer cents or Decimal128')],
        ['Date', t('بيتخزن UTC', 'Stored in UTC')],
        ['ObjectId', t('للـ references مع `ref`', 'For references with `ref`')],
        ['[Type] / [subSchema]', t('arrays؛ الـ default بتاعها `[]`', 'Arrays; default to `[]`')],
        ['Map / Mixed', t('مرونة كاملة، بس Mongoose مش بيتابع التغييرات في Mixed (محتاج `markModified`)', 'Full flexibility, but Mongoose does not track changes inside Mixed (needs `markModified`)')],
      ),
    ]),
    sec('crud', t('الـ CRUD بـ Mongoose', 'CRUD with Mongoose'), [
      code('typescript', `
        await mongoose.connect(process.env.MONGODB_URI!);   // once at startup

        // CREATE
        const user = await UserModel.create({ email: 'Mona@Mail.com ', name: 'Mona', passwordHash: hash });
        console.log(user.email);   // "mona@mail.com" (lowercase + trim)

        // READ
        const admins = await UserModel.find({ role: 'admin' })
          .select('name email')
          .sort({ createdAt: -1 })
          .limit(20)
          .lean();
        const one = await UserModel.findById(id);             // null if not found

        // UPDATE: atomic, validators opt-in
        await UserModel.updateOne(
          { _id: id },
          { $set: { name: 'Mona Ali' } },
          { runValidators: true },
        );

        // UPDATE: load, modify, save (runs all validators + middleware)
        const doc = await UserModel.findById(id);
        if (doc) { doc.name = 'Mona Ali'; await doc.save(); }

        // DELETE
        await UserModel.deleteOne({ _id: id });
      `, {
        notes: [
          [4, '`create` = `new Model()` + `save()`: بيعمل casting و validation و hooks.', '`create` = `new Model()` + `save()`: casting, validation and hooks.'],
          [12, '`lean()` بيرجع plain objects مش Mongoose documents: أسرع بكتير وذاكرة أقل.', '`lean()` returns plain objects instead of Mongoose documents: much faster with less memory.'],
          [19, 'الـ update validators مش شغالين افتراضياً على `updateOne`؛ فعّلهم بـ `runValidators`.', 'Update validators are off by default for `updateOne`; enable them with `runValidators`.'],
          ['23-24', 'الـ save بيبعت بس الـ fields اللي اتغيرت، بس فيه read قبلها، فمش atomic زي `$inc`.', 'save sends only changed fields, but there is a read before it, so it is not atomic like `$inc`.'],
        ],
        output: 'mona@mail.com',
      }),
      table(
        [t('الطريقة', 'Approach'), t('Validation', 'Validation'), t('Middleware', 'Middleware'), t('Atomic', 'Atomic'), t('استخدمها لـ', 'Use for')],
        ['`doc.save()`', t('كامل', 'Full'), "`pre('save')`", t('لأ (read ثم write)', 'No (read then write)'), t('logic معقد على document واحد', 'Complex logic on one document')],
        ['`Model.updateOne()`', t('بـ runValidators', 'With runValidators'), "`pre('updateOne')`", t('أيوه', 'Yes'), t('counters، تعديلات بسيطة، bulk', 'Counters, simple changes, bulk')],
        ['`findOneAndUpdate()`', t('بـ runValidators', 'With runValidators'), "`pre('findOneAndUpdate')`", t('أيوه', 'Yes'), t('تعديل ورجوع النتيجة', 'Modify and return')],
      ),
      mistake(
        "`$inc` بتعمله بـ `doc.stock -= 1; await doc.save()`. اتنين requests بيقروا نفس القيمة وواحد بيكتب فوق التاني. للـ counters استخدم `updateOne` بـ `$inc` (شوف [[mongodb-transactions-atomicity]]).",
        "Implementing `$inc` as `doc.stock -= 1; await doc.save()`. Two requests read the same value and one overwrites the other. For counters use `updateOne` with `$inc` (see [[mongodb-transactions-atomicity]]).",
      ),
    ]),
    sec('validation-errors', t('الـ Validation والـ Errors', 'Validation and errors'), [
      code('typescript', `
        try {
          await UserModel.create({ email: 'bad', name: 'M' });
        } catch (err) {
          if (err instanceof mongoose.Error.ValidationError) {
            const fields = Object.fromEntries(
              Object.entries(err.errors).map(([k, e]) => [k, e.message]),
            );
            return res.status(422).json({ errors: fields });
          }
          if ((err as any).code === 11000) {
            return res.status(409).json({ error: 'Email already registered' });
          }
          throw err;
        }
      `, {
        output: `{ "errors": { "email": "Invalid email", "name": "Path \`name\` (\`M\`) is shorter than the minimum allowed length (2).", "passwordHash": "Path \`passwordHash\` is required." } }`,
        notes: [
          [5, '`ValidationError` فيه `errors` object بـ error لكل field.', '`ValidationError` has an `errors` object with one error per field.'],
          [10, 'الـ duplicate بيجي من الـ unique index في MongoDB مش من Mongoose.', 'Duplicates come from the MongoDB unique index, not from Mongoose.'],
        ],
      }),
      warn(
        "الـ unique indexes بتتبني بـ `autoIndex` لما الـ app يبدأ. في production اقفل `autoIndex` وابني الـ indexes في migration أو script، لأن بناءها على collection كبيرة وقت الـ startup ممكن يأثر على الأداء، ولو فيه duplicates موجودة الـ index هيفشل بصمت.",
        "Unique indexes are built by `autoIndex` when the app starts. In production disable `autoIndex` and build indexes in a migration or script, because building them on a large collection at startup can hurt performance, and existing duplicates make the index fail silently.",
      ),
      tip(
        "الـ validation في Mongoose بيحمي الداتابيز، بس للـ API برضه اعمل validation للـ request نفسه (zod، class-validator) عشان الـ errors تبقى واضحة وتمنع NoSQL injection قبل ما توصل لـ Mongoose.",
        "Mongoose validation protects the database, but also validate the request itself (zod, class-validator) at the API boundary so errors are clear and NoSQL injection is blocked before reaching Mongoose.",
      ),
      version(
        "Mongoose 7 شال الـ callbacks تماماً (كله promises/async-await)، و Mongoose 8 بيستخدم MongoDB driver v6. `strictQuery` بقى `false` افتراضياً من v7، يعني الـ fields اللي مش في الـ schema مش بتتشال من الـ filters.",
        "Mongoose 7 removed callbacks entirely (everything is promises/async-await), and Mongoose 8 uses MongoDB driver v6. `strictQuery` defaults to `false` since v7, meaning filter fields not in the schema are not stripped.",
      ),
    ]),
    sec('lean-vs-native', t('الـ lean والـ Native driver', 'lean and the native driver'), [
      p(
        "كل Mongoose document فيه change tracking و getters و methods، وده تمن في الـ CPU والذاكرة. لما بترجع list لـ API (read-only)، استخدم `.lean()`: النتيجة plain objects أسرع لحد 3-5 مرات في القوائم الكبيرة.",
        "Every Mongoose document carries change tracking, getters and methods, which costs CPU and memory. When returning a list from an API (read-only), use `.lean()`: plain objects that can be 3-5 times faster for large lists.",
      ),
      ul(
        ["مع `lean()` مفيش virtuals ولا methods ولا `save()` (إلا بـ plugins).", "With `lean()` there are no virtuals, methods or `save()` (unless via plugins)."],
        ["الـ `_id` بيفضل `ObjectId`؛ حوّله لـ string في الـ response لو محتاج.", "`_id` remains an `ObjectId`; convert it to a string in the response if needed."],
      ),
      table(
        [t('الجانب', 'Aspect'), 'Mongoose', t('Native driver', 'Native driver')],
        [t('الـ Schema والـ validation', 'Schema and validation'), t('مدمج', 'Built in'), t('بإيدك (zod، $jsonSchema)', 'Manual (zod, $jsonSchema)')],
        [t('Middleware و virtuals و populate', 'Middleware, virtuals, populate'), t('موجودين', 'Available'), t('مش موجودين', 'Not available')],
        [t('الأداء', 'Performance'), t('overhead (أقل مع lean)', 'Overhead (less with lean)'), t('أسرع وأخف', 'Faster and lighter')],
        [t('الوصول لـ features جديدة', 'Access to new features'), t('بيتأخر شوية', 'Lags slightly'), t('فوراً', 'Immediate')],
        [t('مناسب لـ', 'Fits'), t('CRUD apps، فرق محتاجة قواعد ثابتة', 'CRUD apps, teams needing consistent rules'), t('high-throughput، analytics، libraries', 'High throughput, analytics, libraries')],
      ),
      best(
        "Mongoose اختيار ممتاز لأغلب الـ APIs. استخدم `lean()` للقراءات، `updateOne` بـ operators للـ counters، `runValidators: true`، و `autoIndex: false` في production. ولو محتاج حاجة مش مدعومة، `Model.collection` بيديك الـ native collection.",
        "Mongoose is an excellent choice for most APIs. Use `lean()` for reads, `updateOne` with operators for counters, `runValidators: true`, and `autoIndex: false` in production. If you need something unsupported, `Model.collection` gives you the native collection.",
      ),
      info(
        "Mongoose مع Express أو NestJS (`@nestjs/mongoose`) متشرح في [[express|موديول Express]] و [[nestjs|موديول NestJS]].",
        "Mongoose with Express or NestJS (`@nestjs/mongoose`) is covered in the [[express|Express module]] and the [[nestjs|NestJS module]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`unique: true` في Mongoose schema بيعمل إيه؟', 'What does `unique: true` in a Mongoose schema do?'),
      options: [t('validator في Mongoose', 'A Mongoose validator'), t('بيعمل unique index في MongoDB', 'Creates a unique index in MongoDB'), t('بيمنع الـ null', 'Prevents null'), t('ولا حاجة', 'Nothing')],
      answer: 1,
      explanation: t('مش validator؛ الـ error بيجي من الداتابيز بـ code 11000.', 'It is not a validator; the error comes from the database with code 11000.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه فايدة `.lean()`؟', 'What is the benefit of `.lean()`?'),
      options: [t('بيعمل validation', 'Runs validation'), t('بيرجع plain objects أسرع وأخف', 'Returns faster, lighter plain objects'), t('بيعمل populate', 'Populates references'), t('بيحفظ التغييرات', 'Saves changes')],
      answer: 1,
      explanation: t('بيتخطى إنشاء Mongoose documents.', 'It skips constructing Mongoose documents.'),
      difficulty: 'beginner',
    },
    {
      q: t('`updateOne({ _id }, { age: -5 })` والـ schema فيها `min: 13`. النتيجة الافتراضية؟', '`updateOne({ _id }, { age: -5 })` with schema `min: 13`. Default result?'),
      options: [t('ValidationError', 'ValidationError'), t('بيتحفظ -5 لأن update validators مقفولة افتراضياً', '-5 is saved because update validators are off by default'), t('بيتحفظ 13', '13 is saved'), t('بيتمسح الـ field', 'The field is removed')],
      answer: 1,
      explanation: t('لازم `runValidators: true`.', '`runValidators: true` is required.'),
      difficulty: 'intermediate',
    },
    {
      q: t('model اسمه `Category` هيتخزن في collection اسمها إيه؟', 'A model named `Category` is stored in which collection?'),
      options: ['Category', 'category', 'categories', 'categorys'],
      answer: 2,
      explanation: t('Mongoose بيعمل lowercase و plural (وتقدر تحدد الاسم بـ option `collection`).', 'Mongoose lowercases and pluralizes (you can override with the `collection` option).'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Product schema', 'Product schema'),
      difficulty: 'intermediate',
      requirements: [
        t('`title` إجباري 3-120 حرف، `slug` unique و lowercase.', '`title` required, 3-120 chars; `slug` unique and lowercase.'),
        t('`price` بالقروش integer >= 0، `currency` من EGP أو USD.', '`price` in integer cents >= 0, `currency` one of EGP or USD.'),
        t('`stock` >= 0 default 0، `tags` array بحد أقصى 10، `categoryId` reference، و timestamps.', '`stock` >= 0 default 0, `tags` array max 10, a `categoryId` reference, and timestamps.'),
        t('index يخدم: منتجات category مترتبة بالأحدث.', 'An index serving: products in a category sorted newest first.'),
      ],
      solution: {
        lang: 'typescript',
        code: `const productSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    price: {
      type: Number, required: true, min: 0,
      validate: { validator: Number.isInteger, message: 'Price must be integer cents' },
    },
    currency: { type: String, enum: ['EGP', 'USD'], default: 'EGP' },
    stock: { type: Number, min: 0, default: 0 },
    tags: { type: [String], validate: [(v: string[]) => v.length <= 10, 'Max 10 tags'] },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  },
  { timestamps: true },
);
productSchema.index({ categoryId: 1, createdAt: -1 });
export const ProductModel = model('Product', productSchema);`,
      },
      explanation: t(
        'السعر integer بالقروش عشان نتجنب مشاكل الـ floating point. الـ validator على tags بيمنع الـ unbounded array. الـ index المركب (categoryId, createdAt) بيخدم صفحة الـ category بالترتيب من غير sort في الذاكرة.',
        'Price is integer cents to avoid floating-point issues. The tags validator prevents unbounded arrays. The compound (categoryId, createdAt) index serves the category page in order without an in-memory sort.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين Mongoose والـ MongoDB native driver؟', 'What is the difference between Mongoose and the native MongoDB driver?'),
      a: t(
        'الـ driver هو الـ API الرسمي الخفيف للتعامل مع MongoDB. Mongoose ODM فوقه بيضيف schemas و casting و validation و middleware و virtuals و populate. Mongoose بيسرّع التطوير ويوحّد القواعد، والـ driver أسرع وأخف ومفيهوش abstraction. ممكن تستخدم الاتنين: `Model.collection` للحالات الخاصة.',
        'The driver is the official lightweight API for MongoDB. Mongoose is an ODM on top adding schemas, casting, validation, middleware, virtuals and populate. Mongoose speeds development and enforces consistent rules; the driver is faster and lighter with no abstraction. You can combine them via `Model.collection` for special cases.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('save() ولا updateOne()؟', 'save() or updateOne()?'),
      a: t(
        '`save()` بيشغل كل الـ validators والـ save middleware ومناسب لـ logic معقد على document محمّل، بس فيه read قبله فمش atomic ضد التعديلات المتزامنة. `updateOne` بـ operators atomic وأسرع ومناسب للـ counters والـ bulk، بس محتاج `runValidators` والـ save hooks مش بتشتغل.',
        '`save()` runs all validators and save middleware and suits complex logic on a loaded document, but the preceding read makes it non-atomic against concurrent changes. `updateOne` with operators is atomic and faster, ideal for counters and bulk updates, but needs `runValidators` and does not trigger save hooks.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('API بيرجع 5000 منتج وبطيء والـ CPU عالي في Node. أول حاجة تبص عليها؟', 'An API returns 5,000 products, is slow, and Node CPU is high. First thing to check?'),
      a: t(
        'غالباً بيبني 5000 Mongoose document كاملين. أستخدم `.lean()` و `.select()` للـ fields المطلوبة بس، وأضيف pagination لأن 5000 عنصر في response واحد كتير أصلاً، وأتأكد بـ explain إن فيه index.',
        'It is probably hydrating 5,000 full Mongoose documents. I use `.lean()` and `.select()` for only the needed fields, add pagination since 5,000 items in one response is too many anyway, and verify an index with explain.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['mongodb-mongoose-advanced', 'mongodb-crud', 'mongodb-data-modeling', 'mongodb-transactions-atomicity', 'express', 'nestjs'],
  realWorld: [
    t('أغلب الـ MERN stack apps بتستخدم Mongoose كطبقة الداتا.', 'Most MERN stack apps use Mongoose as their data layer.'),
    t('NestJS بيدعم Mongoose رسمياً عن طريق @nestjs/mongoose.', 'NestJS officially supports Mongoose via @nestjs/mongoose.'),
    t('فرق كتير بتستخدم lean() في endpoints القوائم و documents كاملة في عمليات الكتابة.', 'Many teams use lean() for list endpoints and full documents for write operations.'),
  ],
};

export default [lesson];
