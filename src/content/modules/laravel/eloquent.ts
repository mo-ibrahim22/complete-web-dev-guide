import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Database والـ Eloquent', 'Database & Eloquent');

const basics: Lesson = {
  id: 'laravel-eloquent-basics',
  title: t("Eloquent ORM: الـ Models والـ CRUD والـ Scopes والـ Casts", "Eloquent ORM: Models, CRUD, Scopes and Casts"),
  summary: t("الـ Active Record بتاع Laravel: تعريف الـ models، الـ CRUD، الـ mass assignment، الـ scopes، الـ accessors/mutators بـ `Attribute`، الـ casts، والـ soft deletes.", "Laravel's Active Record: defining models, CRUD, mass assignment, scopes, accessors/mutators with `Attribute`, casts and soft deletes."),
  difficulty: 'beginner',
  minutes: 24,
  group: G,
  prerequisites: ['laravel-migrations-seeders'],
  objectives: [
    t("تفهم الـ Active Record pattern والـ conventions بتاعة Eloquent", "Understand the Active Record pattern and Eloquent conventions"),
    t("تعمل CRUD كامل وتفرق بين `find`, `first`, `firstOrFail`, `updateOrCreate`", "Perform full CRUD and distinguish `find`, `first`, `firstOrFail`, `updateOrCreate`"),
    t("تحمي من mass assignment بـ `$fillable`", "Protect against mass assignment with `$fillable`"),
    t("تكتب local/global scopes و accessors/mutators و casts", "Write local/global scopes, accessors/mutators and casts"),
    t("تستخدم الـ soft deletes وتعرف تأثيرها على الـ queries", "Use soft deletes and know how they affect queries"),
  ],
  sections: [
    sec('what', t("Eloquent ده إيه؟", "What is Eloquent?"), [
      p("Eloquent هو الـ ORM بتاع Laravel ومبني على **Active Record**: كل class بيمثل جدول، وكل object بيمثل صف، والـ object نفسه بيعرف يحفظ نفسه (`$post->save()`). ده عكس الـ Data Mapper (زي Doctrine أو TypeORM repositories) اللي فيه الـ entity مش عارف حاجة عن الـ DB.",
        "Eloquent is Laravel's ORM, built on **Active Record**: each class maps to a table, each object to a row, and the object saves itself (`$post->save()`). This contrasts with Data Mapper (Doctrine, TypeORM repositories) where entities know nothing about the DB."),
      code('php', `
        <?php
        namespace App\\Models;

        use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;
        use Illuminate\\Database\\Eloquent\\Model;

        class Post extends Model
        {
            use HasFactory;

            // conventions (all optional):
            // protected $table = 'posts';          // snake_case plural of class name
            // protected $primaryKey = 'id';
            // public $incrementing = true;
            // public $timestamps = true;           // created_at / updated_at
            // protected $connection = 'mysql';

            protected $fillable = ['title', 'slug', 'body', 'status', 'category_id', 'published_at'];
        }
      `, { notes: [[18, "`$fillable` = الأعمدة المسموح تتملي بـ `create()`/`fill()`/`update()`.", "`$fillable` = columns allowed via `create()`/`fill()`/`update()`."]] }),
    ]),
    sec('crud', t("الـ CRUD", "CRUD"), [
      code('php', `
        <?php
        // CREATE
        $post = Post::create(['title' => 'Hello', 'slug' => 'hello', 'body' => '...']);
        $post = new Post(['title' => 'Draft']); $post->user_id = $userId; $post->save();

        // READ
        $all   = Post::all();                                   // Collection (careful on big tables)
        $one   = Post::find(5);                                 // Post|null
        $one   = Post::findOrFail(5);                           // 404 in HTTP context
        $first = Post::where('status', 'published')->latest('published_at')->first();
        $slug  = Post::firstWhere('slug', 'hello');
        $count = Post::where('status', 'draft')->count();
        $titles = Post::pluck('title', 'id');                   // [id => title]

        // UPDATE
        $post->title = 'New title';
        $post->isDirty('title');                                // true
        $post->save();                                          // UPDATE only changed columns
        $post->update(['status' => 'published']);
        Post::where('status', 'draft')->where('created_at', '<', now()->subYear())->update(['status' => 'archived']);

        // UPSERT-ish
        $tag = Tag::firstOrCreate(['slug' => 'php'], ['name' => 'PHP']);
        $setting = Setting::updateOrCreate(['key' => 'theme'], ['value' => 'dark']);

        // DELETE
        $post->delete();
        Post::destroy([1, 2, 3]);
        Post::where('status', 'archived')->delete();
      `, {
        notes: [
          [7, "`all()` بيحمل الجدول كله في الـ memory — استخدم pagination أو `chunk`/`lazy` للجداول الكبيرة.", "`all()` loads the entire table into memory — use pagination or `chunk`/`lazy` for big tables."],
          [9, "`findOrFail` بيرمي `ModelNotFoundException` → 404.", "`findOrFail` throws `ModelNotFoundException` → 404."],
          [18, "Eloquent بيتتبع الـ original values فالـ UPDATE بيبعت الأعمدة اللي اتغيرت بس.", "Eloquent tracks original values, so UPDATE sends only changed columns."],
          [20, "الـ mass update ده query واحدة **من غير** ما يحمل models — فمفيش model events بتشتغل.", "This mass update is one query **without** loading models — so no model events fire."],
          [23, "`firstOrCreate(search, extra)` — بيدور بالأولى ويعمل insert بالاتنين.", "`firstOrCreate(search, extra)` — searches with the first array, inserts with both."],
        ],
        output: `
          -- $post->save() after changing title only
          update posts set title = 'New title', updated_at = '2026-11-29 10:00:00' where id = 5
        `,
      }),
    ]),
    sec('mass-assignment', t("الـ Mass Assignment", "Mass assignment"), [
      p("تخيل `User::create($request->all())` والـ form فيه name و email بس. واحد خبيث يضيف بالـ DevTools حقل `is_admin=1`... لو Eloquent قبل أي عمود، المستخدم بقى admin. عشان كده Eloquent بيرفض أي عمود مش في `$fillable`.",
        "Imagine `User::create($request->all())` where the form has only name and email. An attacker adds `is_admin=1` via DevTools... if Eloquent accepted any column, the user becomes admin. That is why Eloquent rejects any column not in `$fillable`."),
      code('php', `
        <?php
        class User extends Model
        {
            protected $fillable = ['name', 'email', 'password'];
            // or the inverse (blacklist) — never use [] in real apps
            // protected $guarded = ['id', 'is_admin'];
        }

        // ❌ dangerous habit
        User::create($request->all());
        // ✅ only validated fields
        User::create($request->validated());
        // ✅ sensitive fields set explicitly
        $user->forceFill(['is_admin' => true])->save();
      `, { notes: [[14, "`forceFill` بيتخطى الحماية — استخدمه بس بقيم انت متحكم فيها.", "`forceFill` bypasses protection — use only with values you control."]] }),
      tip("في `AppServiceProvider::boot()` حط `Model::preventSilentlyDiscardingAttributes(! app()->isProduction());` — في local هياخدك exception لو بعتت عمود مش fillable بدل ما يتجاهله بصمت.",
        "In `AppServiceProvider::boot()` add `Model::preventSilentlyDiscardingAttributes(! app()->isProduction());` — locally you get an exception for non-fillable columns instead of silent discarding."),
    ]),
    sec('scopes', t("الـ Scopes", "Scopes"), [
      p("الـ local scope شرط query بتديله اسم وتعيد استخدامه. الـ global scope بيتطبق أوتوماتيك على كل query للـ model (زي multi-tenancy).",
        "A local scope is a named, reusable query constraint. A global scope applies automatically to every query on the model (e.g. multi-tenancy)."),
      code('php', `
        <?php
        use Illuminate\\Database\\Eloquent\\Attributes\\Scope;
        use Illuminate\\Database\\Eloquent\\Builder;

        class Post extends Model
        {
            #[Scope]
            protected function published(Builder $query): void
            {
                $query->where('status', 'published')->whereNotNull('published_at');
            }

            // classic syntax (all versions)
            public function scopeByAuthor(Builder $query, int $userId): void
            {
                $query->where('user_id', $userId);
            }
        }

        $posts = Post::published()->byAuthor(7)->latest()->paginate();
      `, {
        notes: [
          [7, "الـ `#[Scope]` attribute جديد في Laravel 12 (method محمية من غير prefix).", "The `#[Scope]` attribute is new in Laravel 12 (a protected method without a prefix)."],
          [14, "الشكل الكلاسيكي: `scope` + الاسم، وبتناديه من غير الـ prefix.", "Classic form: `scope` + name, called without the prefix."],
        ],
        output: `select * from posts where status = 'published' and published_at is not null and user_id = 7 order by created_at desc limit 15 offset 0`,
      }),
      code('php', `
        <?php
        // Global scope for multi-tenancy
        use Illuminate\\Database\\Eloquent\\Attributes\\ScopedBy;

        #[ScopedBy([TenantScope::class])]
        class Invoice extends Model {}

        class TenantScope implements \\Illuminate\\Database\\Eloquent\\Scope
        {
            public function apply(Builder $builder, Model $model): void
            {
                $builder->where($model->getTable().'.tenant_id', app('tenant')->id);
            }
        }

        Invoice::withoutGlobalScope(TenantScope::class)->count(); // admin reports
      `),
    ]),
    sec('attributes', t("الـ Accessors والـ Mutators والـ Casts", "Accessors, mutators and casts"), [
      p("الـ accessor بيحوّل القيمة وانت بتقراها، والـ mutator وانت بتكتبها. في Laravel 9+ بيتكتبوا method واحدة بترجع `Attribute`. الـ casts بتحوّل الأنواع أوتوماتيك (JSON → array، string → Carbon، int → enum).",
        "An accessor transforms a value when read, a mutator when written. Since Laravel 9 both live in one method returning `Attribute`. Casts convert types automatically (JSON → array, string → Carbon, int → enum)."),
      code('php', `
        <?php
        use Illuminate\\Database\\Eloquent\\Casts\\Attribute;
        use Illuminate\\Database\\Eloquent\\Casts\\AsCollection;

        enum PostStatus: string { case Draft = 'draft'; case Published = 'published'; case Archived = 'archived'; }

        class Post extends Model
        {
            protected function casts(): array
            {
                return [
                    'published_at' => 'datetime',
                    'status'       => PostStatus::class,
                    'meta'         => AsCollection::class,
                    'is_featured'  => 'boolean',
                    'price'        => 'decimal:2',
                    'secret_notes' => 'encrypted',
                ];
            }

            protected function title(): Attribute
            {
                return Attribute::make(
                    get: fn (string $value) => ucfirst($value),
                    set: fn (string $value) => trim($value),
                );
            }

            protected function readingTime(): Attribute   // virtual (no column)
            {
                return Attribute::get(fn () => max(1, (int) ceil(str_word_count(strip_tags($this->body)) / 200)));
            }

            protected $appends = ['reading_time'];       // include in toArray/JSON
            protected $hidden = ['secret_notes'];
        }

        $post->status === PostStatus::Published;   // enum, not string
        $post->published_at->diffForHumans();      // Carbon: "3 days ago"
        $post->meta->get('seo_title');             // Collection
        $post->reading_time;                       // 4
      `, {
        notes: [
          [9, "`casts()` كـ method أسلوب Laravel 11+؛ الـ `$casts` property لسه شغالة.", "`casts()` as a method is the Laravel 11+ style; the `$casts` property still works."],
          [16, "`encrypted` بيعمل encrypt بالـ APP_KEY قبل الحفظ.", "`encrypted` encrypts with APP_KEY before saving."],
          [24, "الـ mutator بينضف الـ input قبل ما يتحفظ.", "The mutator cleans input before saving."],
          [28, "accessor لعمود مش موجود = computed attribute.", "An accessor for a non-existent column = a computed attribute."],
          [33, "`$appends` عشان الـ computed attribute يظهر في الـ JSON.", "`$appends` so the computed attribute appears in JSON."],
        ],
      }),
      version("Laravel 9+: `Attribute::make`. الأسلوب القديم `getTitleAttribute`/`setTitleAttribute` لسه شغال بس legacy.",
        "Laravel 9+: `Attribute::make`. The old `getTitleAttribute`/`setTitleAttribute` style still works but is legacy."),
    ]),
    sec('soft-deletes', t("الـ Soft Deletes", "Soft deletes"), [
      code('php', `
        <?php
        use Illuminate\\Database\\Eloquent\\SoftDeletes;

        class Post extends Model { use SoftDeletes; }

        $post->delete();                      // UPDATE posts SET deleted_at = now()
        Post::count();                        // excludes trashed automatically
        Post::withTrashed()->find(5);
        Post::onlyTrashed()->get();
        $post->trashed();                     // true
        $post->restore();
        $post->forceDelete();                 // real DELETE
        Post::onlyTrashed()->where('deleted_at', '<', now()->subDays(30))->forceDelete();
      `, {
        notes: [
          [6, "global scope بيضيف `where deleted_at is null` لكل query.", "A global scope adds `where deleted_at is null` to every query."],
          [13, "تنضيف دوري (في scheduled job أو بـ `Prunable` trait).", "Periodic cleanup (in a scheduled job or via the `Prunable` trait)."],
        ],
      }),
      warn("الـ soft delete مش بيشتغل مع الـ unique indexes: لو مسحت user بـ email معين ورجع يسجل بنفس الـ email هياخد duplicate error. الحلول: unique على `(email, deleted_at)` (مع ملاحظة إن NULL مش بيتقارن)، أو generated column، أو تعدل الـ email وقت المسح.",
        "Soft deletes clash with unique indexes: delete a user with an email and re-register with it, and you get a duplicate error. Fixes: unique on `(email, deleted_at)` (noting NULLs are not compared), a generated column, or altering the email on delete."),
      table(
        [t("الموضوع", "Topic"), t("Eloquent (Active Record)", "Eloquent (Active Record)"), t("Query Builder", "Query Builder")],
        [t("بيرجع", "Returns"), t("Models بـ casts و relations", "Models with casts and relations"), t("`stdClass` objects", "`stdClass` objects")],
        [t("Events و observers", "Events & observers"), t("أيوه", "Yes"), t("لأ", "No")],
        [t("السرعة", "Speed"), t("أبطأ شوية (hydration)", "Slightly slower (hydration)"), t("أسرع وأخف", "Faster and lighter")],
        [t("استخدمه في", "Use for"), t("الـ domain logic اليومي", "Everyday domain logic"), t("reports وbulk operations", "Reports and bulk operations")],
      ),
      mistake("تستخدم `Post::all()->where('status', 'published')` — ده بيحمل كل الصفوف وبعدين يفلتر في PHP (Collection). الصح `Post::where(...)->get()` عشان الفلترة تحصل في الـ SQL.",
        "Using `Post::all()->where('status', 'published')` loads every row then filters in PHP (a Collection). Correct: `Post::where(...)->get()` so filtering happens in SQL."),
      best("خلي الـ model فيه: relationships، casts، scopes، accessors بسيطة. الـ business workflows (إنشاء order وخصم مخزون) مكانها service أو action — شوف [[laravel-architecture-patterns]].",
        "Keep models to relationships, casts, scopes and simple accessors. Business workflows (creating an order and deducting stock) belong in a service or action — see [[laravel-architecture-patterns]]."),
    ]),
  ],
  quiz: [
    { q: t("`Post::create($request->all())` والـ request فيه `is_featured` مش في `$fillable`. النتيجة؟", "`Post::create($request->all())` with `is_featured` not in `$fillable`. Result?"),
      options: [t("بيتحفظ", "It is saved"), t("بيتجاهل (أو exception لو preventSilentlyDiscardingAttributes مفعل)", "It is ignored (or an exception if preventSilentlyDiscardingAttributes is on)"), t("SQL error", "SQL error"), t("validation error", "Validation error")],
      answer: 1, explanation: t("ده بالظبط دور الحماية من mass assignment.", "That is exactly what mass-assignment protection does."), difficulty: 'beginner' },
    { q: t("`Post::where('status','draft')->update([...])` — الـ observers بتشتغل؟", "Do observers fire for `Post::where('status','draft')->update([...])`?"),
      options: [t("أيوه لكل صف", "Yes, per row"), t("لأ، دي query واحدة من غير models", "No, it is a single query without models"), t("بس `saved`", "Only `saved`"), t("بس لو فيه SoftDeletes", "Only with SoftDeletes")],
      answer: 1, explanation: t("الـ mass updates/deletes بتروح للـ DB مباشرة.", "Mass updates/deletes go straight to the DB."), difficulty: 'intermediate' },
    { q: t("إزاي تخلي computed attribute يظهر في الـ JSON؟", "How do you include a computed attribute in JSON?"),
      options: [t("`$fillable`", "`$fillable`"), t("`$appends`", "`$appends`"), t("`$casts`", "`$casts`"), t("`$visible` بس", "Only `$visible`")],
      answer: 1, explanation: t("`$appends` بيضيف الـ accessor لـ `toArray()`.", "`$appends` adds the accessor to `toArray()`."), difficulty: 'beginner' },
    { q: t("بعد `use SoftDeletes` و `$post->delete()`، `Post::find($id)` بيرجع؟", "After `use SoftDeletes` and `$post->delete()`, `Post::find($id)` returns?"),
      options: [t("الـ post", "The post"), t("null", "null"), t("exception", "An exception"), t("post بـ deleted=true", "A post with deleted=true")],
      answer: 1, explanation: t("الـ global scope بيستبعده؛ استخدم `withTrashed()`.", "The global scope excludes it; use `withTrashed()`."), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t("Model لمنتج", "A Product model"), difficulty: 'intermediate',
      requirements: [
        t("السعر متخزن بالقروش (`price_cents`) واعمل accessor `price` بيرجع جنيه بـ 2 decimal و mutator بيقبل جنيه", "Price stored in cents (`price_cents`); add a `price` accessor returning pounds with 2 decimals and a mutator accepting pounds"),
        t("scope `inStock` و scope `priceBetween(min, max)`", "Scopes `inStock` and `priceBetween(min, max)`"),
        t("cast لـ `status` كـ enum و soft deletes", "Cast `status` to an enum and use soft deletes"),
      ],
      solution: { lang: 'php', code: `<?php
namespace App\\Models;

use App\\Enums\\ProductStatus;
use Illuminate\\Database\\Eloquent\\Builder;
use Illuminate\\Database\\Eloquent\\Casts\\Attribute;
use Illuminate\\Database\\Eloquent\\Model;
use Illuminate\\Database\\Eloquent\\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;

    protected $fillable = ['name', 'sku', 'price', 'stock', 'status'];

    protected function casts(): array
    {
        return ['status' => ProductStatus::class, 'stock' => 'integer'];
    }

    protected function price(): Attribute
    {
        return Attribute::make(
            get: fn () => round($this->price_cents / 100, 2),
            set: fn (float|string $value) => ['price_cents' => (int) round(((float) $value) * 100)],
        );
    }

    public function scopeInStock(Builder $q): void
    {
        $q->where('stock', '>', 0)->where('status', ProductStatus::Active);
    }

    public function scopePriceBetween(Builder $q, float $min, float $max): void
    {
        $q->whereBetween('price_cents', [(int) ($min * 100), (int) ($max * 100)]);
    }
}

// Product::inStock()->priceBetween(100, 500)->get();` },
      explanation: t("الـ mutator بيرجع array عشان يكتب في عمود اسمه مختلف (`price_cents`). تخزين الفلوس كـ integer بيمنع أخطاء الـ floating point، والـ scope بيقارن على العمود الحقيقي عشان يستفيد من الـ index.", "The mutator returns an array to write to a differently named column (`price_cents`). Storing money as integers avoids floating-point errors, and the scope compares the real column so it can use an index."),
    },
  ],
  interview: [
    { q: t("Active Record ضد Data Mapper؟", "Active Record vs Data Mapper?"),
      a: t("Active Record (Eloquent): الـ object بيمثل صف وفيه persistence (`save`, `delete`) — سريع في الكتابة ومناسب لـ CRUD. Data Mapper (Doctrine): entity نضيف و mapper/repository منفصل بيحفظه — أنسب لـ domain معقد لأن الـ domain مش مربوط بالـ DB، بس فيه boilerplate أكتر.",
        "Active Record (Eloquent): the object is a row and carries persistence (`save`, `delete`) — fast to write and great for CRUD. Data Mapper (Doctrine): a plain entity with a separate mapper/repository persisting it — better for complex domains because the domain is decoupled from the DB, at the cost of more boilerplate."),
      level: 'mid', kind: 'concept' },
    { q: t("إيه الفرق بين `$fillable` و `$guarded` وإيه الأأمن؟", "`$fillable` vs `$guarded` — which is safer?"),
      a: t("`$fillable` whitelist و `$guarded` blacklist. الـ whitelist أأمن لأن أي عمود جديد يتضاف للجدول بيبقى محمي افتراضياً. ومع ذلك الدفاع الحقيقي هو تمرير `$request->validated()` بس.",
        "`$fillable` is a whitelist, `$guarded` a blacklist. The whitelist is safer because any newly added column is protected by default. The real defence is still passing only `$request->validated()`."),
      level: 'junior', kind: 'concept' },
  ],
  related: ['laravel-eloquent-relationships', 'laravel-eloquent-performance', 'laravel-migrations-seeders', 'laravel-security'],
  realWorld: [
    t("enums للـ status بدل strings متفرقة في الكود", "Enums for statuses instead of scattered strings"),
    t("global scope للـ tenant في SaaS", "A tenant global scope in SaaS"),
    t("soft deletes لسلة محذوفات قابلة للاسترجاع", "Soft deletes for a restorable recycle bin"),
  ],
};

const relationships: Lesson = {
  id: 'laravel-eloquent-relationships',
  title: t("الـ Eloquent Relationships", "Eloquent Relationships"),
  summary: t("كل أنواع العلاقات: one-to-one، one-to-many، many-to-many بـ pivot، has-one-through، has-many-through، والـ polymorphic — مع الـ SQL اللي بيتولد.", "Every relationship type: one-to-one, one-to-many, many-to-many with pivots, has-one-through, has-many-through and polymorphic — with the generated SQL."),
  difficulty: 'intermediate',
  minutes: 25,
  group: G,
  prerequisites: ['laravel-eloquent-basics'],
  objectives: [
    t("تعرّف كل نوع علاقة وتعرف الـ foreign keys المتوقعة", "Define every relationship type and know the expected foreign keys"),
    t("تشتغل مع pivot tables (attach/sync/toggle) و pivot columns", "Work with pivot tables (attach/sync/toggle) and pivot columns"),
    t("تستخدم الـ through relationships والـ polymorphic relationships", "Use through relationships and polymorphic relationships"),
    t("تعمل queries على وجود relation (`whereHas`, `withCount`)", "Query relationship existence (`whereHas`, `withCount`)"),
  ],
  sections: [
    sec('overview', t("الصورة الكبيرة", "The big picture"), [
      diagram(`
        erDiagram
          USER ||--|| PROFILE : "hasOne"
          USER ||--o{ POST : "hasMany"
          POST }o--o{ TAG : "belongsToMany via post_tag"
          COUNTRY ||--o{ USER : "hasMany"
          COUNTRY ||--o{ POST : "hasManyThrough users"
          POST ||--o{ COMMENT : "morphMany commentable"
          VIDEO ||--o{ COMMENT : "morphMany commentable"
      `, t("العلاقات اللي هنبنيها في الدرس", "The relationships built in this lesson")),
      p("العلاقة في Eloquent هي method بترجع relation object. لو ناديتها كـ method (`$user->posts()`) بتاخد query builder تكمل عليه. لو ناديتها كـ property (`$user->posts`) بتنفذ الـ query وترجع النتيجة وتعملها cache على الـ model.",
        "A relationship in Eloquent is a method returning a relation object. Calling it as a method (`$user->posts()`) gives a query builder you can extend. Accessing it as a property (`$user->posts`) runs the query, returns the result and caches it on the model."),
    ]),
    sec('one', t("One-to-One و One-to-Many", "One-to-one and one-to-many"), [
      code('php', `
        <?php
        class User extends Model
        {
            public function profile(): HasOne        { return $this->hasOne(Profile::class); }      // profiles.user_id
            public function posts(): HasMany         { return $this->hasMany(Post::class); }        // posts.user_id
            public function latestPost(): HasOne     { return $this->hasOne(Post::class)->latestOfMany(); }
        }

        class Post extends Model
        {
            public function author(): BelongsTo
            {
                return $this->belongsTo(User::class, 'user_id');   // custom name → specify FK
            }
        }

        $user->profile->bio;
        $user->posts()->where('status', 'published')->count();   // query builder
        $user->posts;                                            // Collection, cached
        $post->author->name;
        $user->posts()->create(['title' => 'Hi', 'slug' => 'hi', 'body' => '...']); // sets user_id
        $post->author()->associate($otherUser)->save();
      `, {
        notes: [
          [4, "`hasOne`/`hasMany` = الـ foreign key في الجدول **التاني**.", "`hasOne`/`hasMany` = the foreign key lives on the **other** table."],
          [6, "`latestOfMany` = أحدث صف واحد من علاقة many (مفيد للـ dashboards).", "`latestOfMany` = the single newest row of a many relation (great for dashboards)."],
          [13, "`belongsTo` = الـ FK في الجدول ده. لما اسم الـ method مش `user` لازم تحدد الـ FK.", "`belongsTo` = the FK is on this table. When the method is not named `user`, specify the FK."],
          [20, "`create` من خلال العلاقة بيحط `user_id` لوحده.", "`create` through the relation sets `user_id` automatically."],
        ],
        output: `
          $user->posts()->where('status','published')->count();
          select count(*) as aggregate from posts where posts.user_id = 1 and posts.user_id is not null and status = 'published'
        `,
      }),
      tip("قاعدة سهلة: اللي معاه الـ foreign key هو اللي `belongsTo`. الـ Post معاه `user_id` فهو `belongsTo(User)`، والـ User `hasMany(Post)`.",
        "Easy rule: whoever holds the foreign key `belongsTo`. A Post has `user_id`, so it `belongsTo(User)`, and User `hasMany(Post)`."),
    ]),
    sec('many', t("Many-to-Many والـ Pivot", "Many-to-many and pivots"), [
      code('php', `
        <?php
        // migration: post_tag (alphabetical, singular)
        Schema::create('post_tag', function (Blueprint $table) {
            $table->foreignId('post_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tag_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('weight')->default(1);
            $table->timestamps();
            $table->primary(['post_id', 'tag_id']);
        });

        class Post extends Model
        {
            public function tags(): BelongsToMany
            {
                return $this->belongsToMany(Tag::class)->withPivot('weight')->withTimestamps();
            }
        }

        $post->tags()->attach([1, 2 => ['weight' => 5]]);
        $post->tags()->detach(3);
        $post->tags()->sync([1, 2, 4]);                 // exactly these, removes others
        $post->tags()->syncWithoutDetaching([7]);
        $post->tags()->toggle([1, 9]);
        foreach ($post->tags as $tag) {
            echo $tag->name.' ('.$tag->pivot->weight.')';
        }
      `, {
        notes: [
          [2, "اسم الـ pivot الافتراضي = الاسمين بالمفرد مترتبين أبجدياً.", "Default pivot name = both singular names in alphabetical order."],
          [8, "primary key مركب بيمنع التكرار.", "A composite primary key prevents duplicates."],
          [14, "`withPivot` لازم عشان تقرا الأعمدة الإضافية.", "`withPivot` is required to read extra pivot columns."],
          [20, "`sync` مثالي لـ checkboxes في form: بيعمل attach للناقص و detach للزيادة.", "`sync` is ideal for form checkboxes: it attaches missing and detaches extra ids."],
        ],
        output: `
          sync([1,2,4]) when current = [1,2,3]:
          delete from post_tag where post_id = 10 and tag_id in (3)
          insert into post_tag (post_id, tag_id, created_at, updated_at) values (10, 4, ...)
        `,
      }),
      info("لو الـ pivot بقى فيه logic (مثلاً enrollment فيه grade و status)، اعمله model مستقل بـ `->using(Enrollment::class)` أو حوله لـ entity كامل بـ hasMany من الناحيتين.",
        "When the pivot gains logic (e.g. an enrollment with grade and status), give it its own model with `->using(Enrollment::class)` or promote it to a full entity with hasMany on both sides."),
    ]),
    sec('through', t("Has-One-Through و Has-Many-Through", "Has-one-through and has-many-through"), [
      p("لما توصل لجدول عن طريق جدول وسيط. مثال: Country → Users → Posts. عايز كل البوستات اللي كتبها ناس من مصر من غير ما تلف بنفسك.",
        "When you reach a table via an intermediate one. Example: Country → Users → Posts. You want every post written by people from Egypt without looping manually."),
      code('php', `
        <?php
        class Country extends Model
        {
            public function posts(): HasManyThrough
            {
                return $this->hasManyThrough(Post::class, User::class);
                // posts.user_id → users.id, users.country_id → countries.id
            }
        }

        class Mechanic extends Model
        {
            public function carOwner(): HasOneThrough
            {
                return $this->hasOneThrough(Owner::class, Car::class); // mechanic → car → owner
            }
        }

        // Laravel 10+ fluent alternative
        public function posts(): HasManyThrough
        {
            return $this->through('users')->has('posts');
        }
      `, {
        output: `
          $egypt->posts()->latest()->take(5)->get();
          select posts.*, users.country_id as laravel_through_key from posts
          inner join users on users.id = posts.user_id
          where users.country_id = 20 order by posts.created_at desc limit 5
        `,
      }),
    ]),
    sec('polymorphic', t("الـ Polymorphic Relationships", "Polymorphic relationships"), [
      p("لما نوع واحد (Comment، Image، Like) ممكن يتبع لأكتر من model. بدل `post_id` و `video_id` و `photo_id`، بنعمل عمودين: `commentable_id` و `commentable_type`.",
        "When one type (Comment, Image, Like) can belong to several models. Instead of `post_id`, `video_id`, `photo_id`, use two columns: `commentable_id` and `commentable_type`."),
      code('php', `
        <?php
        Schema::create('comments', function (Blueprint $table) {
            $table->id();
            $table->morphs('commentable');        // commentable_id + commentable_type + index
            $table->foreignId('user_id')->constrained();
            $table->text('body');
            $table->timestamps();
        });

        class Comment extends Model
        {
            public function commentable(): MorphTo { return $this->morphTo(); }
        }
        class Post extends Model
        {
            public function comments(): MorphMany { return $this->morphMany(Comment::class, 'commentable'); }
            public function image(): MorphOne     { return $this->morphOne(Image::class, 'imageable'); }
            public function tags(): MorphToMany   { return $this->morphToMany(Tag::class, 'taggable'); }
        }
        class Video extends Model
        {
            public function comments(): MorphMany { return $this->morphMany(Comment::class, 'commentable'); }
        }

        // AppServiceProvider::boot() — store short aliases instead of class names
        Relation::enforceMorphMap([
            'post'  => Post::class,
            'video' => Video::class,
        ]);

        $comment->commentable;   // Post or Video instance
      `, {
        notes: [
          [4, "`morphs` بيعمل العمودين + composite index.", "`morphs` creates both columns plus a composite index."],
          [28, "من غير morph map الـ DB بتخزن `App\\Models\\Post` — لو عملت rename للـ class البيانات القديمة تبوظ.", "Without a morph map the DB stores `App\\Models\\Post` — renaming the class breaks old rows."],
        ],
      }),
      warn("الـ polymorphic relations ما ينفعش يبقى ليها foreign key constraint حقيقي في الـ DB، فالـ integrity مسؤوليتك (امسح التعليقات لما البوست يتمسح عن طريق event أو observer).",
        "Polymorphic relations cannot have real DB foreign-key constraints, so integrity is your job (delete comments when a post is deleted via an event or observer)."),
    ]),
    sec('querying', t("Queries على العلاقات", "Querying relationships"), [
      code('php', `
        <?php
        Post::has('comments', '>=', 5)->get();                          // at least 5 comments
        Post::whereHas('tags', fn ($q) => $q->where('slug', 'laravel'))->get();
        Post::whereRelation('author', 'is_verified', true)->get();     // shorthand
        Post::doesntHave('comments')->get();
        User::withCount(['posts', 'posts as published_posts_count' => fn ($q) => $q->published()])->get();
        User::withSum('orders', 'total_cents')->withMax('orders', 'created_at')->get();
        Post::whereMorphRelation('comments', [Post::class], 'body', 'like', '%bug%');
      `, {
        notes: [
          [5, "`withCount` بيضيف subquery و attribute `posts_count` — من غير ما يحمل البوستات.", "`withCount` adds a subquery and a `posts_count` attribute — without loading the posts."],
        ],
        output: `
          select users.*, (select count(*) from posts where users.id = posts.user_id) as posts_count,
                 (select count(*) from posts where users.id = posts.user_id and status = 'published' ...) as published_posts_count
          from users
        `,
      }),
      table(
        [t("العلاقة", "Relation"), t("الـ FK فين", "Where the FK lives"), t("مثال", "Example")],
        ['hasOne / belongsTo', t("في الـ child", "On the child"), 'User → Profile'],
        ['hasMany / belongsTo', t("في الـ child", "On the child"), 'User → Posts'],
        ['belongsToMany', t("في الـ pivot", "In the pivot"), 'Post ↔ Tags'],
        ['hasManyThrough', t("في الوسيط والنهائي", "On intermediate and final"), 'Country → Users → Posts'],
        ['morphMany / morphTo', t("`*_id` + `*_type`", "`*_id` + `*_type`"), 'Post/Video → Comments'],
        ['morphToMany', t("pivot فيه `*_type`", "Pivot with `*_type`"), 'Post/Video ↔ Tags'],
      ),
      mistake("تنادي `$user->posts` جوه loop على users كتير — كل واحدة query جديدة. ده الـ N+1 الشهير، وحله في الدرس الجاي [[laravel-eloquent-performance]].",
        "Accessing `$user->posts` inside a loop over many users — each access is a new query. That is the famous N+1, solved in the next lesson [[laravel-eloquent-performance]]."),
      best("دايماً حدد return type للعلاقة (`: HasMany`) — بيساعد الـ IDE والـ static analysis، و Laravel بيستخدمه في الـ `model:show`.",
        "Always declare the relation return type (`: HasMany`) — it helps the IDE and static analysis, and Laravel uses it in `model:show`."),
    ]),
  ],
  quiz: [
    { q: t("الـ `posts` table فيه `user_id`. الـ Post model يعرّف إيه؟", "The `posts` table has `user_id`. What does the Post model define?"),
      options: [t("`hasOne(User)`", "`hasOne(User)`"), t("`belongsTo(User)`", "`belongsTo(User)`"), t("`hasMany(User)`", "`hasMany(User)`"), t("`morphTo()`", "`morphTo()`")],
      answer: 1, explanation: t("اللي معاه الـ FK هو اللي belongsTo.", "Whoever holds the FK belongsTo."), difficulty: 'beginner' },
    { q: t("`$post->tags()->sync([1,2])` والـ post عنده [2,3]. النتيجة؟", "`$post->tags()->sync([1,2])` when the post has [2,3]. Result?"),
      options: [t("[1,2,3]", "[1,2,3]"), t("[1,2]", "[1,2]"), t("[2]", "[2]"), t("[1,2,2,3]", "[1,2,2,3]")],
      answer: 1, explanation: t("`sync` بيخلي الـ set مطابق بالظبط: attach 1، detach 3.", "`sync` makes the set match exactly: attach 1, detach 3."), difficulty: 'intermediate' },
    { q: t("ليه نستخدم `Relation::enforceMorphMap`؟", "Why use `Relation::enforceMorphMap`?"),
      options: [t("أسرع", "Faster"), t("عشان الـ DB ما تخزنش أسماء الـ classes", "So the DB does not store class names"), t("بيعمل FK", "It creates FKs"), t("إجباري", "Mandatory")],
      answer: 1, explanation: t("بيفصل الـ data عن أسماء الـ classes فالـ refactoring ما يبوظش البيانات.", "It decouples data from class names so refactors do not break data."), difficulty: 'intermediate' },
    { q: t("`$user->posts()` و `$user->posts` الفرق؟", "Difference between `$user->posts()` and `$user->posts`?"),
      options: [t("مفيش", "None"), t("الأولى builder والتانية نتيجة متنفذة ومتخزنة", "The first is a builder, the second the executed, cached result"), t("الأولى أبطأ", "The first is slower"), t("التانية deprecated", "The second is deprecated")],
      answer: 1, explanation: t("الـ dynamic property بتنفذ مرة وتحفظ النتيجة في `relations`.", "The dynamic property runs once and stores the result in `relations`."), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t("علاقات منصة كورسات", "Relationships for a course platform"), difficulty: 'intermediate',
      requirements: [
        t("Instructor hasMany Course، و Course belongsToMany Student عن طريق `enrollments` فيه `progress` و `completed_at`", "Instructor hasMany Course; Course belongsToMany Student via `enrollments` with `progress` and `completed_at`"),
        t("Instructor يجيب كل الـ lessons بتاعة كورساته (has-many-through)", "Instructor gets all lessons of their courses (has-many-through)"),
        t("Reviews polymorphic على Course و Instructor", "Polymorphic Reviews on Course and Instructor"),
        t("query: الكورسات اللي فيها أكتر من 10 طلاب خلصوا، مع عدد الطلاب", "Query: courses with more than 10 completed students, with student counts"),
      ],
      solution: { lang: 'php', code: `<?php
class Instructor extends Model
{
    public function courses(): HasMany { return $this->hasMany(Course::class); }
    public function lessons(): HasManyThrough { return $this->hasManyThrough(Lesson::class, Course::class); }
    public function reviews(): MorphMany { return $this->morphMany(Review::class, 'reviewable'); }
}

class Course extends Model
{
    public function instructor(): BelongsTo { return $this->belongsTo(Instructor::class); }
    public function lessons(): HasMany { return $this->hasMany(Lesson::class); }
    public function students(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'enrollments')
            ->withPivot(['progress', 'completed_at'])
            ->withTimestamps();
    }
    public function reviews(): MorphMany { return $this->morphMany(Review::class, 'reviewable'); }
}

class Review extends Model
{
    public function reviewable(): MorphTo { return $this->morphTo(); }
}

$popular = Course::withCount([
        'students',
        'students as graduates_count' => fn ($q) => $q->whereNotNull('enrollments.completed_at'),
    ])
    ->having('graduates_count', '>', 10)
    ->orderByDesc('graduates_count')
    ->get();` },
      explanation: t("الـ pivot بقى اسمه `enrollments` فلازم نحدده. الـ `withCount` بـ alias بيسمح بعدّين مختلفين، و `having` بيفلتر على الـ alias.", "The pivot is named `enrollments`, so we pass it explicitly. `withCount` with an alias allows two different counts, and `having` filters on the alias."),
    },
  ],
  interview: [
    { q: t("إمتى تستخدم polymorphic relation وإمتى تتجنبها؟", "When do you use a polymorphic relation and when do you avoid it?"),
      a: t("استخدمها لميزات عامة بتتلزق في أكتر من model (comments، likes، attachments، activity log). تجنبها لما تحتاج foreign key integrity قوية أو queries تقيلة على الـ parent (الـ JOIN صعب لأن الجدول متغير)، وساعتها جداول منفصلة أو FK nullable لكل نوع أفضل.",
        "Use it for generic features attached to many models (comments, likes, attachments, activity logs). Avoid it when you need strong FK integrity or heavy queries joining the parent (the target table varies), where separate tables or nullable per-type FKs are better."),
      level: 'mid', kind: 'concept' },
    { q: t("`whereHas` بطيئة على جدول كبير. ليه وإيه البدائل؟", "`whereHas` is slow on a large table. Why, and what are the alternatives?"),
      a: t("بتتحول لـ `where exists (select ...)` correlated subquery، وفي MySQL ممكن تبقى بطيئة لو مفيش index على الـ FK أو لو الـ outer table كبير. البدائل: index مناسب، أو `whereIn('id', subquery)`، أو join صريح مع `distinct`، أو `whereRelation` مع index. والأهم تقيس بـ `EXPLAIN`.",
        "It compiles to a correlated `where exists (select ...)` subquery; on MySQL it can be slow without an index on the FK or with a large outer table. Alternatives: a proper index, `whereIn('id', subquery)`, an explicit join with `distinct`, or `whereRelation` with indexes. Above all, measure with `EXPLAIN`."),
      level: 'advanced', kind: 'debugging' },
  ],
  related: ['laravel-eloquent-basics', 'laravel-eloquent-performance', 'db-design', 'sql'],
  realWorld: [
    t("Tags و categories على المقالات والمنتجات", "Tags and categories on articles and products"),
    t("نظام comments و likes موحد على كل أنواع المحتوى (polymorphic)", "A unified comments/likes system across content types (polymorphic)"),
    t("roles ↔ users many-to-many في أنظمة الصلاحيات", "Roles ↔ users many-to-many in permission systems"),
  ],
};

const performance: Lesson = {
  id: 'laravel-eloquent-performance',
  title: t("الـ Eager Loading ومشكلة N+1 والـ Query Builder والـ Transactions", "Eager Loading, the N+1 Problem, Query Builder and Transactions"),
  summary: t("إزاي تكتشف وتحل مشكلة N+1 (مع الـ SQL الفعلي)، تستخدم الـ Query Builder، تشتغل على بيانات كبيرة بـ chunk/lazy، وتحمي العمليات بالـ transactions.", "How to detect and fix N+1 (with the actual SQL), use the Query Builder, process large data with chunk/lazy, and protect operations with transactions."),
  difficulty: 'intermediate',
  minutes: 24,
  group: G,
  prerequisites: ['laravel-eloquent-relationships'],
  objectives: [
    t("تشوف الـ N+1 في الـ SQL وتحله بـ `with`, `load`, `withCount`", "See N+1 in the SQL and fix it with `with`, `load`, `withCount`"),
    t("تمنع الـ lazy loading في development بـ `preventLazyLoading`", "Block lazy loading in development with `preventLazyLoading`"),
    t("تستخدم الـ Query Builder للـ joins والـ aggregates والـ raw expressions بأمان", "Use the Query Builder for joins, aggregates and safe raw expressions"),
    t("تعالج ملايين الصفوف بـ `chunkById` و `lazyById`", "Process millions of rows with `chunkById` and `lazyById`"),
    t("تستخدم `DB::transaction` و locking صح", "Use `DB::transaction` and locking correctly"),
  ],
  sections: [
    sec('n-plus-one', t("مشكلة N+1 بالـ SQL", "The N+1 problem, in SQL"), [
      p("بص على الكود ده — شكله بريء جداً:",
        "Look at this code — it looks perfectly innocent:"),
      code('php', `
        <?php
        $posts = Post::latest()->take(5)->get();

        foreach ($posts as $post) {
            echo $post->title.' by '.$post->author->name.' ('.$post->comments->count().' comments)';
        }
      `),
      code('sql', `
        select * from posts order by created_at desc limit 5;
        select * from users where users.id = 3 limit 1;
        select * from comments where comments.post_id = 41 and comments.post_id is not null;
        select * from users where users.id = 7 limit 1;
        select * from comments where comments.post_id = 40 and comments.post_id is not null;
        select * from users where users.id = 3 limit 1;
        select * from comments where comments.post_id = 39 and comments.post_id is not null;
        select * from users where users.id = 9 limit 1;
        select * from comments where comments.post_id = 38 and comments.post_id is not null;
        select * from users where users.id = 2 limit 1;
        select * from comments where comments.post_id = 37 and comments.post_id is not null;
        -- 11 queries for 5 posts. For 50 posts: 101 queries.
      `, { title: t("الـ SQL الفعلي: 1 + 2N queries", "Actual SQL: 1 + 2N queries") }),
      p("ده الـ **N+1**: query واحدة للقائمة + N queries لكل علاقة. على 5 صفوف مش هتحس، على 100 صف في صفحة مع latency 2ms للـ DB يبقى 400ms ضايعين. كمان بنحمّل كل التعليقات بس عشان نعدها!",
        "That is **N+1**: one query for the list plus N queries per relation. With 5 rows you will not notice; with 100 rows and 2ms DB latency, 400ms are wasted. And we load every comment just to count them!"),
      code('php', `
        <?php
        $posts = Post::latest()
            ->with('author:id,name')          // eager load, only needed columns
            ->withCount('comments')           // count in SQL, do not load
            ->take(5)
            ->get();

        foreach ($posts as $post) {
            echo $post->title.' by '.$post->author->name.' ('.$post->comments_count.' comments)';
        }
      `, {
        notes: [
          [3, "`author:id,name` — لازم تضمن الـ primary key (`id`) وإلا العلاقة مش هتتربط.", "`author:id,name` — you must include the primary key (`id`) or the relation cannot be matched."],
          [4, "`withCount` بيدي `comments_count` من غير ما يحمّل التعليقات.", "`withCount` provides `comments_count` without loading comments."],
        ],
      }),
      code('sql', `
        select posts.*, (select count(*) from comments where posts.id = comments.post_id) as comments_count
          from posts order by created_at desc limit 5;
        select id, name from users where users.id in (2, 3, 7, 9);
        -- 2 queries, no matter how many posts.
      `, { title: t("بعد الحل: 2 queries ثابتين", "After the fix: a constant 2 queries") }),
      diagram(t(`
        flowchart LR
          subgraph L["Lazy: 1 + N"]
            A1["posts"] --> B1["user 3"]
            A1 --> B2["user 7"]
            A1 --> B3["user 9 ..."]
          end
          subgraph E["Eager: 2"]
            A2["posts"] --> B4["users where id in 2,3,7,9"]
          end
      `, `
        flowchart LR
          subgraph L["Lazy: 1 + N"]
            A1["posts"] --> B1["user 3"]
            A1 --> B2["user 7"]
            A1 --> B3["user 9 ..."]
          end
          subgraph E["Eager: 2"]
            A2["posts"] --> B4["users where id in 2,3,7,9"]
          end
      `)),
    ]),
    sec('eager-variants', t("أشكال الـ Eager Loading", "Eager loading variants"), [
      code('php', `
        <?php
        Post::with(['author', 'tags', 'comments.user'])->get();          // nested
        Post::with(['comments' => fn ($q) => $q->latest()->limit(3)])->get(); // constrained (per-parent limit in L11+)
        $post->load('tags');                                                // lazy eager: after the fact
        $posts->loadMissing('author');                                      // only if not loaded
        $posts->loadCount('likes');
        Comment::with(['commentable' => function (MorphTo $morph) {
            $morph->morphWith([Post::class => ['author'], Video::class => ['channel']]);
        }])->get();

        class Post extends Model
        {
            protected $with = ['author'];   // ALWAYS eager load (use sparingly)
        }
      `, {
        notes: [
          [3, "من Laravel 11 الـ `limit` جوه eager load بيتطبق لكل parent (window functions) مش على الإجمالي.", "Since Laravel 11, `limit` inside an eager load applies per parent (window functions), not globally."],
          [4, "`load` مفيد لما تقرر تحتاج العلاقة بعد ما جبت الـ models (مثلاً بعد authorization).", "`load` helps when you decide you need a relation after fetching models (e.g. after authorization)."],
        ],
      }),
      h("امنع الـ lazy loading في development", "Block lazy loading in development"),
      code('php', `
        <?php
        // AppServiceProvider::boot()
        use Illuminate\\Database\\Eloquent\\Model;

        Model::shouldBeStrict(! $this->app->isProduction());
        // = preventLazyLoading + preventSilentlyDiscardingAttributes + preventAccessingMissingAttributes

        // in production: log instead of throwing
        Model::handleLazyLoadingViolationUsing(function (Model $model, string $relation) {
            logger()->warning('Lazy loading', ['model' => $model::class, 'relation' => $relation]);
        });
      `, {
        notes: [[5, "في local أي `$post->author` من غير eager load هيرمي `LazyLoadingViolationException` فتكتشف المشكلة فوراً.", "Locally, any `$post->author` without eager loading throws `LazyLoadingViolationException`, so you catch it immediately."]],
        output: `Illuminate\\Database\\LazyLoadingViolationException: Attempted to lazy load [author] on model [App\\Models\\Post] but lazy loading is disabled.`,
      }),
      version("Laravel 12.x (12.8+) ضاف `Model::automaticallyEagerLoadRelationships()` و `$posts->withRelationshipAutoloading()` اللي بيعمل eager load أوتوماتيك لما يكتشف lazy access على collection. مفيد، بس الأوضح إنك تكتب `with()` صريح.",
        "Laravel 12.x (12.8+) added `Model::automaticallyEagerLoadRelationships()` and `$posts->withRelationshipAutoloading()`, which eager-load automatically when lazy access on a collection is detected. Useful, but explicit `with()` stays clearer."),
      tip("عشان تشوف الـ queries: Laravel Debugbar أو Telescope في local، أو `DB::listen(fn ($q) => logger($q->sql, $q->bindings))`، أو `->toRawSql()` على أي builder.",
        "To see queries: Laravel Debugbar or Telescope locally, `DB::listen(fn ($q) => logger($q->sql, $q->bindings))`, or `->toRawSql()` on any builder."),
    ]),
    sec('query-builder', t("الـ Query Builder", "The Query Builder"), [
      p("الـ Query Builder (`DB::table`) هو الطبقة اللي Eloquent مبني عليها. بيرجع `stdClass` من غير models، فأسرع للـ reports والـ aggregates. وكل القيم بتتبعت كـ **bindings** (prepared statements) فمحمي من SQL injection.",
        "The Query Builder (`DB::table`) is the layer Eloquent sits on. It returns `stdClass` without models, so it is faster for reports and aggregates. Every value is sent as a **binding** (prepared statement), protecting against SQL injection."),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\DB;

        $report = DB::table('orders')
            ->join('users', 'users.id', '=', 'orders.user_id')
            ->where('orders.status', 'paid')
            ->whereBetween('orders.created_at', [now()->startOfMonth(), now()])
            ->groupBy('users.id', 'users.name')
            ->select('users.id', 'users.name')
            ->selectRaw('count(*) as orders_count, sum(orders.total_cents) / 100 as revenue')
            ->havingRaw('sum(orders.total_cents) > ?', [100000])
            ->orderByDesc('revenue')
            ->limit(10)
            ->get();

        // subquery select with Eloquent
        $users = User::addSelect(['last_order_at' => Order::select('created_at')
            ->whereColumn('user_id', 'users.id')->latest()->limit(1)])->get();

        // conditional clauses
        $products = Product::query()
            ->when($request->search, fn ($q, $s) => $q->where('name', 'like', "%{$s}%"))
            ->when($request->boolean('in_stock'), fn ($q) => $q->where('stock', '>', 0))
            ->paginate(20);
      `, {
        notes: [
          [11, "`havingRaw` بـ `?` binding — أبداً ما تحط variable جوه الـ string.", "`havingRaw` with a `?` binding — never interpolate variables into the string."],
          [17, "subquery في الـ select بدل ما تحمّل كل الـ orders.", "A subquery in the select instead of loading all orders."],
          [22, "`when` بيضيف الشرط بس لو القيمة truthy — مثالي للـ filters.", "`when` adds the clause only if the value is truthy — perfect for filters."],
        ],
      }),
      warn("`DB::raw(\"... $input ...\")` أو `whereRaw(\"name = '$name'\")` = SQL injection. الـ raw methods كلها بتقبل array bindings كـ argument تاني — استخدمه دايماً.",
        "`DB::raw(\"... $input ...\")` or `whereRaw(\"name = '$name'\")` = SQL injection. All raw methods accept a bindings array as the second argument — always use it."),
    ]),
    sec('large-data', t("البيانات الكبيرة: chunk و lazy و cursor", "Large data: chunk, lazy and cursor"), [
      table(
        [t("الطريقة", "Method"), t("الـ memory", "Memory"), t("الـ queries", "Queries"), t("ملاحظة", "Note")],
        ['get()', t("كل الصفوف", "All rows"), '1', t("ممنوع على ملايين الصفوف", "Forbidden on millions of rows")],
        ['chunk(1000)', t("1000 في المرة", "1000 at a time"), 'N/1000', t("بيستخدم offset — مشكلة لو بتعدل الصفوف", "Uses offset — breaks if you modify rows")],
        ['chunkById(1000)', t("1000 في المرة", "1000 at a time"), 'N/1000', t("`where id > last` — آمن مع التعديل وأسرع", "`where id > last` — safe while updating and faster")],
        ['lazyById()', t("1000 في المرة", "1000 at a time"), 'N/1000', t("LazyCollection — كود أنضف", "LazyCollection — cleaner code")],
        ['cursor()', t("صف واحد (لكن الـ driver ممكن يعمل buffer)", "One row (driver may buffer)"), '1', t("ما ينفعش مع eager loading", "Cannot eager load")],
      ),
      code('php', `
        <?php
        User::where('newsletter', true)->chunkById(500, function ($users) {
            foreach ($users as $user) {
                SendNewsletter::dispatch($user);
            }
        });

        Order::where('status', 'pending')->where('created_at', '<', now()->subDay())
            ->lazyById(1000)
            ->each(fn (Order $order) => $order->update(['status' => 'expired']));
      `, { notes: [[1, "لو استخدمت `chunk` وجوه الـ callback بتغير عمود في الـ where، هتفوّت نص الصفوف بسبب الـ offset.", "If you used `chunk` and changed a column used in the where clause inside the callback, you would skip half the rows due to offset."]] }),
    ]),
    sec('transactions', t("الـ Transactions والـ Locking", "Transactions and locking"), [
      p("الـ transaction بتضمن إن مجموعة عمليات يا تنجح كلها يا تتلغي كلها. مثال: طلب شراء = إنشاء order + خصم المخزون + تسجيل payment. لو الخصم فشل لازم الـ order تتلغي.",
        "A transaction guarantees a group of operations either all succeed or all roll back. Example: a purchase = create order + deduct stock + record payment. If deduction fails, the order must be undone."),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\DB;

        $order = DB::transaction(function () use ($cart, $user) {
            $order = $user->orders()->create(['total_cents' => $cart->totalCents()]);

            foreach ($cart->items as $item) {
                $product = Product::whereKey($item->product_id)->lockForUpdate()->firstOrFail();

                if ($product->stock < $item->qty) {
                    throw new OutOfStockException($product);   // → ROLLBACK
                }

                $product->decrement('stock', $item->qty);
                $order->items()->create([...$item->only('product_id', 'qty'), 'price_cents' => $product->price_cents]);
            }

            return $order;
        }, attempts: 3);

        // dispatch side effects only after commit
        OrderPlaced::dispatch($order);   // or ShouldDispatchAfterCommit / ->afterCommit()
      `, {
        notes: [
          [4, "أي exception جوه الـ closure = rollback وإعادة رمي الـ exception.", "Any exception inside the closure = rollback and rethrow."],
          [8, "`lockForUpdate` = `SELECT ... FOR UPDATE`: أي transaction تانية عايزة نفس الصف بتستنى. ده بيمنع إن اتنين يشتروا آخر قطعة.", "`lockForUpdate` = `SELECT ... FOR UPDATE`: other transactions wanting the row wait. This prevents two buyers taking the last item."],
          [14, "`decrement` = `update stock = stock - ?` atomic في SQL.", "`decrement` = an atomic `update stock = stock - ?` in SQL."],
          [19, "`attempts: 3` بيعيد المحاولة لو حصل deadlock.", "`attempts: 3` retries on deadlock."],
        ],
        output: `
          BEGIN;
          insert into orders (user_id, total_cents, ...) values (5, 45000, ...);
          select * from products where id = 12 limit 1 for update;
          update products set stock = stock - 2 where id = 12;
          insert into order_items ...;
          COMMIT;
        `,
      }),
      mistake("تبعت email أو تعمل dispatch لـ job جوه الـ transaction: لو حصل rollback، الـ email اتبعت لـ order مش موجود، أو الـ job اشتغل قبل الـ commit وما لقاش البيانات. استخدم `afterCommit`.",
        "Sending email or dispatching a job inside a transaction: on rollback the email went out for a non-existent order, or the job ran before commit and found no data. Use `afterCommit`."),
      best("خلي الـ transactions قصيرة: ما تعملش HTTP calls لـ payment gateway جوه transaction ماسكة locks — هتقفل صفوف لثواني وتعمل timeouts.",
        "Keep transactions short: do not make HTTP calls to a payment gateway inside a transaction holding locks — you will lock rows for seconds and cause timeouts."),
    ]),
    sec('optimization', t("Checklist لتحسين الـ queries", "Query optimization checklist"), [
      ul(
        ["افتح Debugbar/Telescope وعد الـ queries لكل صفحة. أكتر من ~15 غالباً فيه N+1.", "Open Debugbar/Telescope and count queries per page. More than ~15 usually means N+1."],
        ["`select` الأعمدة اللي محتاجها بس، خصوصاً لو فيه `text`/`json` كبير.", "`select` only needed columns, especially with large `text`/`json` columns."],
        ["`withCount`/`withSum`/`withExists` بدل تحميل العلاقة عشان تعدها.", "`withCount`/`withSum`/`withExists` instead of loading a relation to count it."],
        ["`exists()` بدل `count() > 0`، و `paginate`/`cursorPaginate` بدل `get()`.", "`exists()` instead of `count() > 0`, and `paginate`/`cursorPaginate` instead of `get()`."],
        ["شغّل `EXPLAIN` على الـ queries البطيئة وأضف indexes مناسبة (شوف [[laravel-migrations-seeders]]).", "Run `EXPLAIN` on slow queries and add suitable indexes (see [[laravel-migrations-seeders]])."],
        ["اعمل cache للنتائج التقيلة اللي مش بتتغير كتير (شوف [[laravel-cache-redis-broadcasting]]).", "Cache heavy, rarely changing results (see [[laravel-cache-redis-broadcasting]])."],
        ["`whereLike`/`like '%x%'` مش بيستخدم index — للبحث استخدم full-text أو Scout.", "`like '%x%'` cannot use an index — for search use full-text or Scout."],
      ),
      code('php', `
        <?php
        // ❌ loads all rows to check existence
        if ($user->orders()->count() > 0) {}
        // ✅
        if ($user->orders()->exists()) {}

        // ❌ N updates
        foreach ($ids as $id) { Product::find($id)->update(['featured' => true]); }
        // ✅ 1 query
        Product::whereIn('id', $ids)->update(['featured' => true]);

        // ✅ bulk upsert (one query)
        Product::upsert($rows, uniqueBy: ['sku'], update: ['price_cents', 'stock']);
      `),
    ]),
  ],
  quiz: [
    { q: t("50 post وكل واحد بنعرض اسم الكاتب من غير eager loading. كام query؟", "50 posts, each showing the author name without eager loading. How many queries?"),
      options: [t("1", "1"), t("2", "2"), t("51", "51"), t("100", "100")],
      answer: 2, explanation: t("1 للبوستات + 50 للكتّاب (ممكن أقل لو نفس الكاتب اتكرر؟ لأ، Eloquent مش بيعمل dedupe في الـ lazy loading).", "1 for posts + 50 for authors (Eloquent does not dedupe lazy loads)."), difficulty: 'beginner' },
    { q: t("`Post::with('author:name')` بيرجع author = null. ليه؟", "`Post::with('author:name')` returns author = null. Why?"),
      options: [t("bug في Laravel", "A Laravel bug"), t("لازم تضمن `id` عشان الربط", "You must include `id` for matching"), t("لازم `withCount`", "You need `withCount`"), t("الـ cache", "Caching")],
      answer: 1, explanation: t("Eloquent بيربط النتايج بالـ key؛ من غير `id` مش قادر يطابق.", "Eloquent matches results by key; without `id` it cannot."), difficulty: 'intermediate' },
    { q: t("محتاج تعدل `status` في مليون صف وانت بتفلتر بيه. تستخدم إيه؟", "You must update `status` on a million rows while filtering by it. What do you use?"),
      options: [t("`get()`", "`get()`"), t("`chunk()`", "`chunk()`"), t("`chunkById()`", "`chunkById()`"), t("`all()`", "`all()`")],
      answer: 2, explanation: t("`chunk` بالـ offset هيفوت صفوف لأن النتيجة بتتغير؛ `chunkById` بيمشي على الـ id.", "Offset-based `chunk` skips rows as the result set shifts; `chunkById` walks by id."), difficulty: 'advanced' },
    { q: t("`lockForUpdate()` بيعمل إيه؟", "What does `lockForUpdate()` do?"),
      options: [t("بيقفل الجدول كله", "Locks the whole table"), t("`SELECT ... FOR UPDATE` على الصفوف دي لحد نهاية الـ transaction", "`SELECT ... FOR UPDATE` on those rows until the transaction ends"), t("بيعمل cache", "Caches"), t("بيمنع القراءة خالص", "Blocks all reads")],
      answer: 1, explanation: t("الـ transactions التانية اللي عايزة تقفل أو تعدل نفس الصفوف بتستنى؛ القراءة العادية (MVCC) لسه شغالة.", "Other transactions wanting to lock or modify the rows wait; plain MVCC reads still work."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("صلّح صفحة بطيئة", "Fix a slow page"), difficulty: 'intermediate',
      requirements: [
        t("صفحة بتعرض 20 order مع اسم العميل وعدد الـ items وأسماء المنتجات، وبتعمل 81 query", "A page shows 20 orders with customer name, item count and product names, running 81 queries"),
        t("نزّلها لـ 4 queries أو أقل", "Bring it down to 4 queries or fewer"),
        t("فعّل strict mode في local عشان المشكلة ما ترجعش", "Enable strict mode locally so it never regresses"),
      ],
      solution: { lang: 'php', code: `<?php
// Before (81 queries): 1 + 20 customers + 20 counts + 20 items + 20 products
// $orders = Order::latest()->take(20)->get();

// After (4 queries)
$orders = Order::query()
    ->select(['id', 'user_id', 'total_cents', 'created_at'])
    ->with([
        'customer:id,name',
        'items:id,order_id,product_id,qty',
        'items.product:id,name',
    ])
    ->withCount('items')
    ->latest()
    ->take(20)
    ->get();

// Blade: {{ $order->customer->name }} — {{ $order->items_count }} items
// @foreach ($order->items as $item) {{ $item->product->name }} @endforeach

// AppServiceProvider::boot()
Model::shouldBeStrict(! app()->isProduction());` },
      explanation: t("الـ queries: orders (+ subquery للعدد)، customers، items، products. لازم نختار الـ foreign keys (`user_id`, `order_id`, `product_id`) والـ ids عشان الربط يشتغل.", "Queries: orders (with a count subquery), customers, items, products. Foreign keys (`user_id`, `order_id`, `product_id`) and ids must be selected for matching to work."),
    },
  ],
  interview: [
    { q: t("اشرح مشكلة N+1 وإزاي تكتشفها وتحلها في Laravel.", "Explain the N+1 problem and how to detect and fix it in Laravel."),
      a: t("لما تجيب N records بـ query وبعدين توصل لعلاقة لكل واحد فيتعمل query لكل record = N+1. الاكتشاف: Debugbar/Telescope، `DB::listen`، أو `Model::preventLazyLoading()` اللي بيرمي exception. الحل: `with()` (WHERE IN واحدة لكل علاقة)، `load()` بعد الجلب، `withCount`/`withSum` للـ aggregates، وتحديد الأعمدة.",
        "Fetching N records in one query then accessing a relation on each triggers a query per record = N+1. Detect: Debugbar/Telescope, `DB::listen`, or `Model::preventLazyLoading()` which throws. Fix: `with()` (one WHERE IN per relation), `load()` after fetching, `withCount`/`withSum` for aggregates, and selecting columns."),
      level: 'junior', kind: 'concept',
      followUps: [t("eager loading ممكن يضر إمتى؟", "When can eager loading hurt?")],
      mistakes: [t("تحل بـ `$with` على كل الموديلات فتحمل حاجات مش محتاجها", "Fixing it with `$with` on every model, loading unneeded data")] },
    { q: t("اتنين بيشتروا آخر قطعة في نفس اللحظة. إزاي تمنع overselling؟", "Two people buy the last item at the same moment. How do you prevent overselling?"),
      a: t("جوه transaction: `lockForUpdate` على صف المنتج ثم check ثم decrement — التاني هيستنى ويلاقي stock = 0. أو atomic conditional update: `Product::whereKey($id)->where('stock', '>=', $qty)->decrement('stock', $qty)` وتشوف عدد الصفوف المتأثرة (0 = خلص). أو Cache lock لو العملية برا الـ DB.",
        "Inside a transaction: `lockForUpdate` the product row, check, then decrement — the second buyer waits and sees stock = 0. Or an atomic conditional update: `Product::whereKey($id)->where('stock', '>=', $qty)->decrement('stock', $qty)` and check affected rows (0 = sold out). Or a Cache lock when the work spans beyond the DB."),
      level: 'mid', kind: 'scenario' },
  ],
  related: ['laravel-eloquent-relationships', 'laravel-performance', 'laravel-cache-redis-broadcasting', 'db-design', 'sql'],
  realWorld: [
    t("صفحة admin نزلت من 300 query لـ 6 بـ eager loading و withCount", "An admin page dropped from 300 queries to 6 with eager loading and withCount"),
    t("Checkout بيستخدم transaction + lockForUpdate لمنع overselling", "Checkout using a transaction + lockForUpdate to prevent overselling"),
    t("migration بيانات لملايين الصفوف بـ `chunkById` جوه queued job", "Data migrations over millions of rows with `chunkById` inside a queued job"),
  ],
};

const lessons: Lesson[] = [basics, relationships, performance];
export default lessons;
