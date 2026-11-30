import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

/*
 * mongodb module: Mongoose middleware, virtuals, instance methods,
 * statics, query helpers, populate and plugins.
 */
const lesson: Lesson = {
  id: 'mongodb-mongoose-advanced',
  title: t('Mongoose متقدم: Middleware و Virtuals و Methods و Populate', 'Advanced Mongoose: Middleware, Virtuals, Methods and Populate'),
  summary: t(
    'إزاي تحط logic جوه الـ model بشكل منظم: pre/post middleware (document و query)، الـ virtuals، الـ instance methods والـ statics بـ TypeScript، الـ populate وإزاي تتجنب إنه يبقى N+1 مخفي، والـ plugins.',
    'How to put logic into the model cleanly: pre/post middleware (document and query), virtuals, instance methods and statics with TypeScript, populate and how to keep it from becoming hidden N+1, and plugins.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('Mongoose', 'Mongoose'),
  prerequisites: ['mongodb-mongoose-basics'],
  objectives: [
    t('تكتب pre/post hooks وتعرف أنهي عمليات بتشغلها', 'Write pre/post hooks and know which operations trigger them'),
    t('تستخدم virtuals للقيم المحسوبة والـ reverse populate', 'Use virtuals for computed values and reverse populate'),
    t('تعرّف methods و statics بـ types صح', 'Define methods and statics with correct types'),
    t('تستخدم populate بكفاءة وتعرف حدوده', 'Use populate efficiently and know its limits'),
    t('تعمل plugin قابل لإعادة الاستخدام', 'Build a reusable plugin'),
  ],
  sections: [
    sec('middleware', t('الـ Middleware (Hooks)', 'Middleware (hooks)'), [
      p(
        "الـ middleware functions بتشتغل قبل (`pre`) أو بعد (`post`) عمليات معينة. فيه نوعين مهم تفرق بينهم: **document middleware** (`this` = الـ document، زي `save` و `validate`) و **query middleware** (`this` = الـ query، زي `find` و `updateOne` و `findOneAndUpdate`).",
        "Middleware functions run before (`pre`) or after (`post`) specific operations. Two kinds matter: **document middleware** (`this` = the document, for `save` and `validate`) and **query middleware** (`this` = the query, for `find`, `updateOne`, `findOneAndUpdate`).",
      ),
      code('typescript', `
        import argon2 from 'argon2';

        // document middleware: hash password only when it changed
        userSchema.pre('save', async function () {
          if (!this.isModified('password')) return;
          this.passwordHash = await argon2.hash(this.password);
          this.password = undefined;
        });

        // query middleware: hide soft-deleted docs from every find
        userSchema.pre(/^find/, function () {
          if (this.getOptions().withDeleted) return;
          this.where({ deletedAt: null });
        });

        // post hook: translate duplicate key errors
        userSchema.post('save', function (err: any, _doc: unknown, next: (e?: Error) => void) {
          if (err?.code === 11000) next(new Error('Email already registered'));
          else next(err);
        });
      `, {
        notes: [
          [4, 'استخدم `function` عادية مش arrow function عشان `this` يبقى الـ document.', 'Use a regular `function`, not an arrow function, so `this` is the document.'],
          [5, '`isModified` بيمنع إعادة الـ hash كل مرة الـ user يتحفظ.', '`isModified` prevents rehashing every time the user is saved.'],
          [11, 'regex `/^find/` بيمسك `find` و `findOne` و `findOneAndUpdate`... كلهم.', 'The regex `/^find/` matches `find`, `findOne`, `findOneAndUpdate` and so on.'],
          [17, 'post error handler: 3 parameters والأول هو الـ error.', 'A post error handler: three parameters with the error first.'],
        ],
      }),
      table(
        [t('العملية', 'Operation'), t('بتشغل', 'Triggers'), t('مش بتشغل', 'Does not trigger')],
        ['`doc.save()` / `Model.create()`', "`pre('validate')`, `pre('save')`", t('query hooks', 'Query hooks')],
        ['`Model.updateOne()`', "`pre('updateOne')` (query)", "`pre('save')`"],
        ['`Model.findOneAndUpdate()`', "`pre('findOneAndUpdate')`", "`pre('save')`"],
        ['`Model.insertMany()`', "`pre('insertMany')`", t('save hooks (افتراضياً)', 'Save hooks (by default)')],
        ['`Model.bulkWrite()`', "`pre('bulkWrite')` (8.x)", t('save و update hooks', 'Save and update hooks')],
      ),
      mistake(
        "تحط الـ password hashing في `pre('save')` بس، وبعدين حد يعمل `findOneAndUpdate({ password })` في endpoint تاني. الـ password يتحفظ plain text. يا إما تمنع تعديل الـ password غير بـ `save()`، يا إما تضيف hook للـ update كمان.",
        "Putting password hashing only in `pre('save')`, then someone uses `findOneAndUpdate({ password })` in another endpoint. The password is stored in plain text. Either allow password changes only through `save()`, or add an update hook as well.",
      ),
      warn(
        "الـ middleware مخفي: اللي بيقرا `User.find()` مش هيعرف إن فيه فلتر soft-delete. وثّقه، ومتحطش فيه side effects تقيلة (إيميلات، HTTP) لأنه بيتنفذ في كل مكان ومش بيتعاد بشكل متوقع لو فشل.",
        "Middleware is hidden: someone reading `User.find()` will not know a soft-delete filter applies. Document it, and keep heavy side effects (emails, HTTP) out because it runs everywhere and is not retried predictably on failure.",
      ),
    ]),
    sec('virtuals', t('الـ Virtuals', 'Virtuals'), [
      p(
        "الـ virtual هو property محسوبة مش متخزنة في الداتابيز. مثال: `fullName` من `firstName` و `lastName`، أو `isInStock` من `stock`.",
        "A virtual is a computed property not stored in the database. Examples: `fullName` from `firstName` and `lastName`, or `isInStock` from `stock`.",
      ),
      code('typescript', `
        productSchema.virtual('isInStock').get(function () {
          return this.stock > 0;
        });

        productSchema.virtual('priceFormatted').get(function () {
          return \`\${(this.price / 100).toFixed(2)} \${this.currency}\`;
        });

        // include virtuals when converting to JSON (API responses)
        productSchema.set('toJSON', { virtuals: true, versionKey: false });

        const p = await ProductModel.findOne({ slug: 'wireless-mouse' });
        console.log(p?.isInStock, p?.priceFormatted);
      `, {
        output: 'true 450.00 EGP',
        notes: [
          [10, 'من غير الإعداد ده الـ virtuals مش بتظهر في `res.json()`.', 'Without this setting virtuals do not appear in `res.json()`.'],
        ],
      }),
      warn(
        "مينفعش تعمل query أو sort على virtual لأنه مش موجود في الداتابيز. ومع `lean()` الـ virtuals مش بتتحسب (إلا بـ plugin `mongoose-lean-virtuals`).",
        "You cannot query or sort by a virtual because it does not exist in the database. With `lean()` virtuals are not computed (unless you use the `mongoose-lean-virtuals` plugin).",
      ),
    ]),
    sec('methods-statics', t('الـ Methods والـ Statics', 'Methods and statics'), [
      p(
        "**Instance method** بيشتغل على document معين (`user.comparePassword()`). **Static** بيشتغل على الـ model كله (`User.findByEmail()`). ده بيخلي الـ logic المتعلق بالداتا في مكان واحد بدل ما يتكرر في الـ controllers.",
        "An **instance method** operates on a specific document (`user.comparePassword()`). A **static** operates on the whole model (`User.findByEmail()`). This keeps data-related logic in one place instead of repeating it across controllers.",
      ),
      code('typescript', `
        import { Schema, model, Model, HydratedDocument } from 'mongoose';

        interface IUser { email: string; name: string; passwordHash: string; deletedAt?: Date | null }
        interface IUserMethods { comparePassword(plain: string): Promise<boolean> }
        interface UserModelType extends Model<IUser, {}, IUserMethods> {
          findByEmail(email: string): Promise<HydratedDocument<IUser, IUserMethods> | null>;
        }

        const userSchema = new Schema<IUser, UserModelType, IUserMethods>({
          email: { type: String, required: true, unique: true, lowercase: true },
          name: { type: String, required: true },
          passwordHash: { type: String, required: true, select: false },
          deletedAt: { type: Date, default: null },
        });

        userSchema.method('comparePassword', function (plain: string) {
          return argon2.verify(this.passwordHash, plain);
        });

        userSchema.static('findByEmail', function (email: string) {
          return this.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
        });

        export const User = model<IUser, UserModelType>('User', userSchema);

        // usage in a login service
        const user = await User.findByEmail(input.email);
        if (!user || !(await user.comparePassword(input.password))) throw new Unauthorized();
      `, {
        notes: [
          ['3-7', 'تلات interfaces: شكل الداتا، الـ methods، والـ model بالـ statics. ده النمط الموصى بيه في TypeScript.', 'Three interfaces: data shape, methods, and the model with statics. This is the recommended TypeScript pattern.'],
          [21, 'الـ static بيضمن إن الـ email دايماً normalized وإن الـ hash بيرجع لما محتاجينه بس.', 'The static ensures the email is always normalized and the hash is returned only when needed.'],
        ],
      }),
      tip(
        "Query helpers (`schema.query.byTenant = function (id) { return this.where({ tenantId: id }) }`) بتخليك تكتب `Order.find().byTenant(t).sort(...)` بشكل chainable.",
        "Query helpers (`schema.query.byTenant = function (id) { return this.where({ tenantId: id }) }`) let you write chainable calls like `Order.find().byTenant(t).sort(...)`.",
      ),
    ]),
    sec('populate', t('الـ Populate', 'Populate'), [
      p(
        "`populate` بيستبدل الـ ObjectId بالـ document نفسه من collection تانية. **مش JOIN**: Mongoose بيعمل query إضافية لكل path (`find({ _id: { $in: [...] } })`) ويركب النتايج في الذاكرة.",
        "`populate` replaces an ObjectId with the referenced document from another collection. It is **not a JOIN**: Mongoose runs an extra query per path (`find({ _id: { $in: [...] } })`) and stitches results together in memory.",
      ),
      code('typescript', `
        const orders = await Order.find({ userId })
          .sort({ createdAt: -1 })
          .limit(20)
          .populate({ path: 'userId', select: 'name email' })
          .populate({ path: 'items.productId', select: 'title slug images', options: { lean: true } })
          .lean();
      `, {
        notes: [
          [4, 'query واحدة للـ users بكل الـ ids مرة واحدة (مش query لكل order).', 'One query for users with all ids at once (not one query per order).'],
          [5, 'populate لـ path جوه array. دايماً حدد `select` عشان متجيبش documents كاملة.', 'Populating a path inside an array. Always set `select` to avoid fetching whole documents.'],
        ],
      }),
      h('Virtual populate (العلاقة العكسية)', 'Virtual populate (reverse relationship)'),
      code('typescript', `
        // product -> reviews, without storing review ids on the product
        productSchema.virtual('reviews', {
          ref: 'Review',
          localField: '_id',
          foreignField: 'productId',
          options: { sort: { createdAt: -1 }, limit: 5 },
        });
        productSchema.virtual('reviewCount', {
          ref: 'Review', localField: '_id', foreignField: 'productId', count: true,
        });

        const p = await ProductModel.findOne({ slug }).populate('reviews').populate('reviewCount');
      `, {
        notes: [
          [3, 'مش محتاج array من الـ review ids جوه الـ product (اللي كانت هتبقى unbounded).', 'No need for an array of review ids inside the product (which would be unbounded).'],
          [6, '`limit` في virtual populate بيتطبق per-document من Mongoose 6+. اتأكد من السلوك على نسختك.', '`limit` in virtual populate applies per document since Mongoose 6. Verify the behavior on your version.'],
        ],
      }),
      table(
        [t('الطريقة', 'Approach'), t('عدد الـ queries', 'Queries'), t('مناسبة لـ', 'Fits')],
        ['populate', t('1 + واحدة لكل path', '1 + one per path'), t('صفحات بسيطة، علاقات قليلة', 'Simple pages, few relations')],
        ['$lookup (aggregation)', t('1 على السيرفر', '1 on the server'), t('filtering/sorting على الـ joined data، reports', 'Filtering/sorting on joined data, reports')],
        [t('Embedding / extended reference', 'Embedding / extended reference'), '1', t('الداتا بتتقرا مع بعض دايماً', 'Data always read together')],
      ),
      mistake(
        "populate متداخل 3 مستويات (`order → items.product → category → parent`) على list فيها 100 عنصر. ده queries كتير و documents ضخمة. لو محتاج ده دايماً، غالباً التصميم محتاج extended reference أو `$lookup`.",
        "Nested populate three levels deep (`order → items.product → category → parent`) on a 100-item list. That means many queries and huge documents. If you always need it, the design probably needs an extended reference or `$lookup`.",
      ),
      mistake(
        "مينفعش تعمل filter على field في الـ document اللي اتعمله populate (`find({ 'userId.country': 'EG' })`)؛ الـ populate بيحصل بعد الـ query. استخدم `$lookup` + `$match` أو خزّن الـ field (denormalize).",
        "You cannot filter on a field of a populated document (`find({ 'userId.country': 'EG' })`); population happens after the query. Use `$lookup` + `$match` or store the field (denormalize).",
      ),
    ]),
    sec('plugins', t('الـ Plugins', 'Plugins'), [
      p(
        "الـ plugin function بتاخد schema وتضيف عليه fields و hooks و methods. مفيد للحاجات المتكررة: soft delete، audit (createdBy/updatedBy)، tenant scoping، pagination.",
        "A plugin is a function that takes a schema and adds fields, hooks and methods to it. Useful for cross-cutting concerns: soft delete, auditing (createdBy/updatedBy), tenant scoping, pagination.",
      ),
      code('typescript', `
        export function softDelete(schema: Schema) {
          schema.add({ deletedAt: { type: Date, default: null, index: true } });

          schema.pre(/^find/, function () {
            if (!this.getOptions().withDeleted) this.where({ deletedAt: null });
          });
          schema.pre('countDocuments', function () { this.where({ deletedAt: null }); });

          schema.method('softDelete', function () {
            this.deletedAt = new Date();
            return this.save();
          });
        }

        productSchema.plugin(softDelete);
        // or globally, before models are created: mongoose.plugin(softDelete)
      `),
      best(
        "خلي الـ models \"thick\" بالقواعد اللي تخص الداتا (validation، normalization، hashing، scoping) و \"thin\" في الـ business workflows (دفع، إيميلات، orchestration)؛ دي مكانها الـ service layer.",
        "Keep models \"thick\" with data rules (validation, normalization, hashing, scoping) and \"thin\" on business workflows (payments, emails, orchestration); those belong in the service layer.",
      ),
      version(
        "Mongoose 8 بيدعم `bulkWrite` و `insertMany` middleware، وبيستخدم `HydratedDocument` كـ type للـ documents. في الـ legacy code ممكن تلاقي `extends Document` في الـ interfaces؛ الطريقة دي مش موصى بيها دلوقتي.",
        "Mongoose 8 supports `bulkWrite` and `insertMany` middleware and uses `HydratedDocument` as the document type. Legacy code may have interfaces that `extends Document`; that approach is no longer recommended.",
      ),
      info(
        "تصميم الـ e-commerce الكامل اللي بيجمع كل ده في [[mongodb-ecommerce-design]].",
        "The complete e-commerce design combining all of this is in [[mongodb-ecommerce-design]].",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`pre(\'save\')` هيشتغل مع أنهي عملية؟', 'Which operation triggers `pre(\'save\')`?'),
      options: ['`Model.updateOne()`', '`doc.save()`', '`Model.findOneAndUpdate()`', '`Model.bulkWrite()`'],
      answer: 1,
      explanation: t('الـ save hooks بتشتغل مع save و create بس.', 'Save hooks run only for save and create.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه مستخدمين `function` مش arrow في الـ hooks؟', 'Why use `function` rather than arrow functions in hooks?'),
      options: [t('أسرع', 'Faster'), t('عشان `this` يشاور على الـ document أو الـ query', 'So `this` refers to the document or query'), t('عشان async', 'For async'), t('ستايل بس', 'Style only')],
      answer: 1,
      explanation: t('الـ arrow functions مالهاش `this` خاص بيها.', 'Arrow functions have no own `this`.'),
      difficulty: 'beginner',
    },
    {
      q: t('populate بيشتغل إزاي؟', 'How does populate work?'),
      options: [t('JOIN في MongoDB', 'A MongoDB JOIN'), t('query إضافية بـ $in لكل path وتركيب في الذاكرة', 'An extra $in query per path, stitched in memory'), t('$lookup دايماً', 'Always $lookup'), t('بينسخ الداتا في الـ document', 'Copies data into the document')],
      answer: 1,
      explanation: t('عشان كده مينفعش تفلتر على الـ populated fields في نفس الـ query.', 'That is why you cannot filter on populated fields in the same query.'),
      difficulty: 'intermediate',
    },
    {
      q: t('عايز تجيب reviews المنتج من غير ما تخزن ids في المنتج. تستخدم إيه؟', 'You want a product\'s reviews without storing ids on the product. Use?'),
      options: [t('array من الـ ids', 'An array of ids'), t('virtual populate بـ localField و foreignField', 'Virtual populate with localField and foreignField'), 'Mixed type', t('static', 'A static')],
      answer: 1,
      explanation: t('بيعمل العلاقة العكسية من غير unbounded array.', 'It provides the reverse relationship without an unbounded array.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Plugin للـ multi-tenancy', 'A multi-tenancy plugin'),
      difficulty: 'advanced',
      requirements: [
        t('يضيف `tenantId` (ObjectId، required، indexed).', 'Adds `tenantId` (ObjectId, required, indexed).'),
        t('أي find أو count أو update أو delete لازم يكون فيه tenantId وإلا يرمي error.', 'Any find, count, update or delete must include tenantId or throw.'),
        t('static `forTenant(id)` يرجع query مفلترة.', 'A static `forTenant(id)` returns a filtered query.'),
      ],
      solution: {
        lang: 'typescript',
        code: `export function tenantScoped(schema: Schema) {
  schema.add({ tenantId: { type: Schema.Types.ObjectId, required: true, index: true } });

  const guarded = [
    'find', 'findOne', 'countDocuments', 'updateOne', 'updateMany',
    'findOneAndUpdate', 'deleteOne', 'deleteMany', 'findOneAndDelete',
  ] as const;

  for (const op of guarded) {
    schema.pre(op, function () {
      const filter = this.getFilter();
      if (!filter.tenantId && !this.getOptions().crossTenant) {
        throw new Error(\`[tenantScoped] \${op} without tenantId\`);
      }
    });
  }

  schema.static('forTenant', function (tenantId: Types.ObjectId) {
    return this.find({ tenantId });
  });
}`,
      },
      explanation: t(
        'الـ hook بيفحص الـ filter قبل كل query، فأي developer ينسى الـ tenantId هياخد error في الـ development بدل تسريب داتا في production. الـ `crossTenant` option للحالات الإدارية المقصودة بس. ده defense in depth مع الـ service layer.',
        'The hook inspects the filter before every query, so a developer who forgets tenantId gets an error in development instead of a data leak in production. The `crossTenant` option is reserved for deliberate admin cases. This is defense in depth alongside the service layer.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين document middleware و query middleware في Mongoose؟', 'Difference between document and query middleware in Mongoose?'),
      a: t(
        'Document middleware (save، validate) فيه `this` = الـ document وبيشتغل مع save/create. Query middleware (find، updateOne، findOneAndUpdate، deleteOne) فيه `this` = الـ Query object وبيشتغل مع الـ model methods. عشان كده logic زي hashing في pre save مش هيشتغل مع updateOne، ولازم تتعامل مع الاتنين.',
        'Document middleware (save, validate) has `this` = the document and runs on save/create. Query middleware (find, updateOne, findOneAndUpdate, deleteOne) has `this` = the Query object and runs on model methods. So logic like hashing in pre save does not run for updateOne, and you must handle both.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('populate ولا $lookup؟', 'populate or $lookup?'),
      a: t(
        'populate أبسط ومناسب لما محتاج تعرض داتا مرتبطة بعد الـ query (عدد queries صغير بـ $in). $lookup بيتنفذ على السيرفر في aggregation ومناسب لما محتاج تفلتر أو ترتب أو تجمع على الداتا المرتبطة. ولو الاتنين بيتقروا مع بعض دايماً، يمكن الأحسن embedding أو extended reference.',
        'populate is simpler and suits displaying related data after a query (a few $in queries). $lookup runs server-side in aggregation and suits filtering, sorting or grouping on related data. If both are always read together, embedding or an extended reference may be better.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تكتب Mongoose model بـ TypeScript بشكل صحيح؟', 'How do you write a Mongoose model correctly in TypeScript?'),
      a: t(
        'إما `InferSchemaType` من الـ schema للحالات البسيطة، أو interfaces منفصلة: واحد للداتا، واحد للـ methods، وواحد للـ Model بالـ statics، وأمررهم لـ `Schema<IUser, UserModel, IUserMethods>` و `model<IUser, UserModel>`. وبستخدم `HydratedDocument` للـ document type بدل `extends Document`.',
        'Either `InferSchemaType` from the schema for simple cases, or separate interfaces: one for data, one for methods and one for the Model with statics, passed to `Schema<IUser, UserModel, IUserMethods>` and `model<IUser, UserModel>`. I use `HydratedDocument` for document types instead of `extends Document`.',
      ),
      level: 'advanced',
      kind: 'coding',
    },
  ],
  related: ['mongodb-mongoose-basics', 'mongodb-aggregation', 'mongodb-ecommerce-design', 'express', 'nestjs'],
  realWorld: [
    t('Plugins زي mongoose-paginate-v2 و mongoose-delete منتشرة في مشاريع Node.', 'Plugins such as mongoose-paginate-v2 and mongoose-delete are widespread in Node projects.'),
    t('Password hashing في pre save من أشهر استخدامات الـ middleware.', 'Password hashing in pre save is one of the most common middleware uses.'),
    t('أنظمة SaaS بتستخدم query middleware لفرض الـ tenant scoping.', 'SaaS systems use query middleware to enforce tenant scoping.'),
  ],
};

export default [lesson];
