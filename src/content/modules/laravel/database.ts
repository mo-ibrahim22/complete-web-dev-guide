import { t, p, h, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Database والـ Eloquent', 'Database & Eloquent');

const migrations: Lesson = {
  id: 'laravel-migrations-seeders',
  title: t("الـ Database Config والـ Migrations والـ Seeders والـ Factories", "Database Config, Migrations, Seeders and Factories"),
  summary: t("إزاي توصل Laravel بالـ database، وتدير الـ schema كـ code بالـ migrations والـ indexes، وتملا data تجريبية بالـ factories والـ seeders.", "Connecting Laravel to a database, managing schema as code with migrations and indexes, and filling test data with factories and seeders."),
  difficulty: 'beginner',
  minutes: 22,
  group: G,
  prerequisites: ['laravel-installation-structure', 'sql'],
  objectives: [
    t("تظبط الـ connection في `.env` و `config/database.php`", "Configure the connection in `.env` and `config/database.php`"),
    t("تكتب migrations بـ columns و foreign keys و indexes صح", "Write migrations with correct columns, foreign keys and indexes"),
    t("تفهم `migrate`, `rollback`, `fresh` وإمتى كل واحد آمن", "Understand `migrate`, `rollback`, `fresh` and when each is safe"),
    t("تكتب factories بـ states و seeders بيعملوا data واقعية", "Write factories with states and seeders producing realistic data"),
  ],
  sections: [
    sec('config', t("الـ Configuration", "Configuration"), [
      p("Laravel بيدعم MySQL/MariaDB و PostgreSQL و SQLite و SQL Server. الـ credentials في `.env`، و `config/database.php` بيقراها بـ `env()`. من Laravel 11 الـ default بقى **SQLite** عشان تبدأ من غير ما تسطّب حاجة.",
        "Laravel supports MySQL/MariaDB, PostgreSQL, SQLite and SQL Server. Credentials live in `.env`, read by `config/database.php` via `env()`. Since Laravel 11 the default is **SQLite**, so you can start without installing anything."),
      code('ini', `
        DB_CONNECTION=mysql
        DB_HOST=127.0.0.1
        DB_PORT=3306
        DB_DATABASE=shop
        DB_USERNAME=shop_user
        DB_PASSWORD=secret
        # or a single URL (handy on PaaS)
        # DB_URL=mysql://shop_user:secret@127.0.0.1:3306/shop
      `),
      code('php', `
        <?php
        // config/database.php (excerpt) — read/write split
        'mysql' => [
            'driver' => 'mysql',
            'read'  => ['host' => [env('DB_READ_HOST', '127.0.0.1')]],
            'write' => ['host' => [env('DB_HOST', '127.0.0.1')]],
            'sticky' => true,
            'database' => env('DB_DATABASE', 'laravel'),
            'charset' => 'utf8mb4',
            'collation' => 'utf8mb4_unicode_ci',
            'strict' => true,
        ],
      `, {
        notes: [
          [7, "`sticky` = بعد write في نفس الـ request، الـ reads بتروح للـ primary عشان تشوف اللي لسه كاتبه.", "`sticky` = after a write in the same request, reads go to the primary so you see what you just wrote."],
          [9, "`utf8mb4` ضروري للعربي والـ emoji.", "`utf8mb4` is essential for Arabic text and emoji."],
          [11, "`strict` بيمنع MySQL إنه يقطع data بصمت.", "`strict` stops MySQL from silently truncating data."],
        ],
      }),
    ]),
    sec('migrations', t("الـ Migrations: الـ schema كـ code", "Migrations: schema as code"), [
      p("بص، الـ migration زي commit للـ database: ملف PHP فيه `up()` (التعديل) و `down()` (التراجع). بيتعمله commit في Git، فكل developer وكل server بيوصل لنفس الـ schema بأمر واحد. Laravel بيسجل اللي اتنفذ في جدول `migrations` عشان ما ينفذش حاجة مرتين.",
        "A migration is like a commit for the database: a PHP file with `up()` (the change) and `down()` (the rollback). It is committed to Git so every developer and server reaches the same schema with one command. Laravel records executed migrations in a `migrations` table so nothing runs twice."),
      code('bash', `
        php artisan make:migration create_posts_table
        php artisan make:model Post -mfs          # model + migration + factory + seeder
        php artisan migrate                       # run pending
        php artisan migrate:status
        php artisan migrate:rollback --step=1
        php artisan migrate:fresh --seed          # DROP ALL tables, re-run, seed (local only!)
        php artisan migrate --pretend             # print SQL without running
      `),
      code('php', `
        <?php
        use Illuminate\\Database\\Migrations\\Migration;
        use Illuminate\\Database\\Schema\\Blueprint;
        use Illuminate\\Support\\Facades\\Schema;

        return new class extends Migration
        {
            public function up(): void
            {
                Schema::create('posts', function (Blueprint $table) {
                    $table->id();
                    $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                    $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
                    $table->string('title');
                    $table->string('slug')->unique();
                    $table->text('body');
                    $table->enum('status', ['draft', 'published', 'archived'])->default('draft');
                    $table->unsignedInteger('views')->default(0);
                    $table->json('meta')->nullable();
                    $table->timestamp('published_at')->nullable();
                    $table->timestamps();
                    $table->softDeletes();

                    $table->index(['status', 'published_at']);
                });
            }

            public function down(): void
            {
                Schema::dropIfExists('posts');
            }
        };
      `, {
        notes: [
          [6, "anonymous class — مفيش تعارض أسماء بين migrations.", "An anonymous class — no class-name collisions between migrations."],
          [11, "`id()` معناها `BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY`.", "`id()` = `BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY`."],
          [12, "`constrained()` بيستنتج الجدول `users` من اسم العمود ويعمل foreign key + index.", "`constrained()` infers the `users` table from the column name and creates a foreign key plus index."],
          [15, "`unique()` بيعمل unique index — حماية على مستوى الـ DB مش بس validation.", "`unique()` creates a unique index — DB-level protection, not just validation."],
          [21, "`created_at` و `updated_at` اللي Eloquent بيملاهم لوحده.", "`created_at` and `updated_at`, filled by Eloquent automatically."],
          [22, "`deleted_at` للـ soft deletes.", "`deleted_at` for soft deletes."],
          [24, "composite index للـ query الشائعة: `where status = ? order by published_at`.", "A composite index for the common query: `where status = ? order by published_at`."],
        ],
        output: `
          php artisan migrate --pretend
          create table posts (id bigint unsigned not null auto_increment primary key, user_id bigint unsigned not null, ...)
          alter table posts add constraint posts_user_id_foreign foreign key (user_id) references users (id) on delete cascade
          alter table posts add unique posts_slug_unique(slug)
          alter table posts add index posts_status_published_at_index(status, published_at)
        `,
      }),
      h("تعديل جدول موجود", "Altering an existing table"),
      code('php', `
        <?php
        // php artisan make:migration add_reading_time_to_posts_table
        public function up(): void
        {
            Schema::table('posts', function (Blueprint $table) {
                $table->unsignedSmallInteger('reading_time')->nullable()->after('body');
                $table->string('title', 200)->change();
                $table->renameColumn('views', 'view_count');
                $table->dropIndex(['status', 'published_at']);
            });
        }

        public function down(): void
        {
            Schema::table('posts', function (Blueprint $table) {
                $table->dropColumn('reading_time');
                $table->string('title', 255)->change();
                $table->renameColumn('view_count', 'views');
                $table->index(['status', 'published_at']);
            });
        }
      `, { notes: [[7, "`change()` لازم تكرر كل الـ modifiers (nullable, default) وإلا هتتشال.", "`change()` must repeat every modifier (nullable, default) or they are dropped."]] }),
      warn("**أبداً** ما تعدلش migration اتعمله deploy على production. اعمل migration جديدة. الـ migration القديمة اتنفذت هناك ومش هتتنفذ تاني، فتعديلها بيخلي الـ schema بتاعك مختلف عن production.",
        "**Never** edit a migration that has been deployed to production. Create a new one. The old one already ran there and will not run again, so editing it makes your schema diverge from production."),
      mistake("`migrate:fresh` بيمسح كل الجداول. ما تشغلوش على production أبداً — Laravel بيسألك تأكيد في production بس `--force` بيتخطى السؤال.",
        "`migrate:fresh` drops every table. Never run it in production — Laravel prompts for confirmation there, but `--force` skips the prompt."),
    ]),
    sec('indexes', t("الـ Indexes في الـ Migrations", "Indexes in migrations"), [
      p("الـ index زي فهرس الكتاب: بدل ما الـ DB تقرا كل الصفوف (full table scan)، بتروح للمكان مباشرة. القاعدة: اعمل index على الأعمدة اللي في `WHERE` و `JOIN` و `ORDER BY` الشائعة. التفاصيل الكاملة في [[db-design]].",
        "An index is like a book's index: instead of reading every row (a full table scan), the DB jumps straight to the location. Rule: index columns used in common `WHERE`, `JOIN` and `ORDER BY`. Full details in [[db-design]]."),
      table(
        [t("الـ method", "Method"), t("بيعمل", "Creates"), t("مثال", "Example")],
        ['`->index()`', t("index عادي", "Plain index"), "`$table->index('email')`"],
        ['`->unique()`', t("unique index", "Unique index"), "`$table->unique(['user_id', 'post_id'])`"],
        ['`->fullText()`', t("full-text (MySQL/PG)", "Full-text (MySQL/PG)"), "`$table->fullText(['title', 'body'])`"],
        ['`->foreignId()->constrained()`', t("FK + index", "FK + index"), "`$table->foreignId('user_id')->constrained()`"],
        ['`->primary()`', t("composite primary key", "Composite primary key"), "`$table->primary(['post_id', 'tag_id'])`"],
      ),
      tip("ترتيب الأعمدة في الـ composite index مهم: `index(['status', 'published_at'])` بيخدم `where status = ?` و `where status = ? order by published_at`، لكن مش `where published_at > ?` لوحده (leftmost prefix rule).",
        "Column order in a composite index matters: `index(['status', 'published_at'])` serves `where status = ?` and `where status = ? order by published_at`, but not `where published_at > ?` alone (the leftmost-prefix rule)."),
    ]),
    sec('factories', t("الـ Factories", "Factories"), [
      p("الـ factory بيعرّف إزاي تعمل model بـ data وهمية واقعية باستخدام Faker. بتستخدمه في الـ tests (أهم استخدام) وفي الـ seeders.",
        "A factory defines how to build a model with realistic fake data using Faker. It is used in tests (its main use) and in seeders."),
      code('php', `
        <?php
        namespace Database\\Factories;

        use App\\Models\\User;
        use Illuminate\\Database\\Eloquent\\Factories\\Factory;
        use Illuminate\\Support\\Str;

        class PostFactory extends Factory
        {
            public function definition(): array
            {
                $title = fake()->sentence(6);

                return [
                    'user_id'      => User::factory(),
                    'title'        => $title,
                    'slug'         => Str::slug($title).'-'.Str::random(5),
                    'body'         => fake()->paragraphs(5, true),
                    'status'       => 'draft',
                    'published_at' => null,
                ];
            }

            public function published(): static
            {
                return $this->state(fn () => [
                    'status' => 'published',
                    'published_at' => fake()->dateTimeBetween('-1 year'),
                ]);
            }
        }
      `, {
        notes: [
          [15, "`User::factory()` كقيمة = هيعمل user جديد لكل post لو ما بعتش user.", "`User::factory()` as a value creates a new user per post unless you pass one."],
          [24, "state = تعديل على الـ definition بتسميه وتعيد استخدامه.", "A state is a named, reusable tweak to the definition."],
        ],
      }),
      code('php', `
        <?php
        $post  = Post::factory()->make();                         // not saved
        $post  = Post::factory()->create();                       // saved + user created
        $posts = Post::factory()->count(10)->published()->create();
        $user  = User::factory()
                    ->has(Post::factory()->count(3)->published())  // hasPosts(3)
                    ->create();
        Post::factory()->count(5)->for($user)->create();          // belongs to existing user
        Post::factory()->count(4)->sequence(
            ['status' => 'draft'],
            ['status' => 'published'],
        )->create();                                              // alternates
      `),
    ]),
    sec('seeders', t("الـ Seeders", "Seeders"), [
      code('php', `
        <?php
        namespace Database\\Seeders;

        use App\\Models\\{Category, Post, User};
        use Illuminate\\Database\\Seeder;

        class DatabaseSeeder extends Seeder
        {
            public function run(): void
            {
                $this->call([RoleSeeder::class, CategorySeeder::class]);   // reference data first

                $admin = User::factory()->create([
                    'name' => 'Admin',
                    'email' => 'admin@example.com',
                ]);

                $categories = Category::all();

                User::factory(20)->create()->each(function (User $user) use ($categories) {
                    Post::factory(rand(1, 5))
                        ->published()
                        ->for($user)
                        ->state(fn () => ['category_id' => $categories->random()->id])
                        ->create();
                });
            }
        }
      `, {
        notes: [
          [11, "الـ reference data (roles, categories, countries) الأول لأن الباقي معتمد عليها.", "Reference data (roles, categories, countries) first because everything else depends on it."],
          [23, "`state` بـ closure عشان كل post ياخد category عشوائية مختلفة.", "`state` with a closure so each post gets a different random category."],
        ],
      }),
      code('bash', `
        php artisan db:seed
        php artisan db:seed --class=CategorySeeder
        php artisan migrate:fresh --seed
      `),
      diagram(`
        flowchart LR
          M["Migrations: schema"] --> R["Reference seeders: roles, countries"]
          R --> F["Factories: fake users, posts"]
          F --> T["Tests use RefreshDatabase + factories"]
          R --> P["Production: only reference seeders"]
      `, t("مين بيشتغل فين", "What runs where")),
      best("افصل بين *reference data* (لازمة في production، اكتبها idempotent بـ `updateOrCreate`) و *demo data* (factories، local بس). وما تعتمدش على الـ seeders في الـ tests — كل test يعمل الـ data بتاعته بالـ factories.",
        "Separate *reference data* (needed in production, written idempotently with `updateOrCreate`) from *demo data* (factories, local only). Do not rely on seeders in tests — each test creates its own data with factories."),
      version("من Laravel 8 (ولسه موجود في 12) تقدر تعمل `php artisan schema:dump --prune` عشان تجمع الـ migrations القديمة في ملف SQL واحد وتسرّع `migrate` في الـ tests والـ CI.",
        "Since Laravel 8 (and still in 12), `php artisan schema:dump --prune` squashes old migrations into a single SQL file, speeding up `migrate` in tests and CI."),
    ]),
  ],
  quiz: [
    { q: t("`foreignId('user_id')->constrained()` بيعمل إيه؟", "What does `foreignId('user_id')->constrained()` do?"),
      options: [t("عمود بس", "Just a column"), t("عمود + foreign key على users.id", "A column plus a foreign key on users.id"), t("relationship في الـ model", "A model relationship"), t("unique index", "A unique index")],
      answer: 1, explanation: t("بيستنتج اسم الجدول من اسم العمود (user_id → users).", "It infers the table name from the column (user_id → users)."), difficulty: 'beginner' },
    { q: t("migration اتعمله deploy وفيه غلطة. تعمل إيه؟", "A deployed migration has a mistake. What do you do?"),
      options: [t("تعدلها وتعمل deploy", "Edit it and redeploy"), t("migration جديدة بتصلح", "Write a new migration that fixes it"), t("`migrate:fresh` على production", "`migrate:fresh` on production"), t("تعدل الـ DB يدوي", "Fix the DB by hand")],
      answer: 1, explanation: t("الـ migration القديمة مسجلة إنها اتنفذت فمش هتتنفذ تاني.", "The old migration is recorded as run, so it will never run again."), difficulty: 'beginner' },
    { q: t("index على `(status, published_at)`. أنهي query مش هتستفيد؟", "Index on `(status, published_at)`. Which query cannot use it?"),
      options: [t("`where status = 'x'`", "`where status = 'x'`"), t("`where status = 'x' order by published_at`", "`where status = 'x' order by published_at`"), t("`where published_at > now()`", "`where published_at > now()`"), t("`where status = 'x' and published_at > now()`", "`where status = 'x' and published_at > now()`")],
      answer: 2, explanation: t("الـ leftmost prefix rule: لازم تبدأ بأول عمود.", "Leftmost-prefix rule: the query must start with the first column."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("schema لنظام حجز عيادة", "Schema for a clinic booking system"), difficulty: 'intermediate',
      requirements: [
        t("جداول doctors و patients و appointments", "Tables doctors, patients, appointments"),
        t("الدكتور ما ينفعش يبقى عنده موعدين في نفس الوقت (DB constraint)", "A doctor cannot have two appointments at the same time (DB constraint)"),
        t("factory للـ appointment بـ state اسمه `cancelled`", "An appointment factory with a `cancelled` state"),
      ],
      hints: [t("unique composite على `doctor_id` و `starts_at`", "A composite unique on `doctor_id` and `starts_at`")],
      solution: { lang: 'php', code: `<?php
Schema::create('appointments', function (Blueprint $table) {
    $table->id();
    $table->foreignId('doctor_id')->constrained()->restrictOnDelete();
    $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
    $table->dateTime('starts_at');
    $table->unsignedSmallInteger('duration_minutes')->default(30);
    $table->string('status', 20)->default('booked');
    $table->text('notes')->nullable();
    $table->timestamps();

    $table->unique(['doctor_id', 'starts_at']);
    $table->index(['patient_id', 'starts_at']);
});

class AppointmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'doctor_id' => Doctor::factory(),
            'patient_id' => Patient::factory(),
            'starts_at' => fake()->dateTimeBetween('now', '+1 month')->setTime(rand(9, 16), 0),
            'status' => 'booked',
        ];
    }

    public function cancelled(): static
    {
        return $this->state(['status' => 'cancelled']);
    }
}` },
      explanation: t("الـ unique constraint بيحمي من الـ race condition حتى لو اتنين حجزوا في نفس اللحظة — الـ validation لوحدها مش كفاية. `restrictOnDelete` بيمنع مسح دكتور عنده مواعيد.", "The unique constraint guards against race conditions even when two people book simultaneously — validation alone is not enough. `restrictOnDelete` prevents deleting a doctor who has appointments."),
    },
  ],
  interview: [
    { q: t("ليه الـ unique validation لوحدها مش كفاية؟", "Why is unique validation alone not enough?"),
      a: t("لأنها check-then-act: requestين في نفس الوقت ممكن الاتنين يعدوا الـ `unique:users,email` قبل ما أي واحد يعمل insert. الـ unique index في الـ DB هو الضمان الحقيقي، والـ validation للرسالة الحلوة للمستخدم. وتمسك `UniqueConstraintViolationException` لو حصلت.",
        "It is check-then-act: two concurrent requests can both pass `unique:users,email` before either inserts. The DB unique index is the real guarantee; validation gives a friendly message. Catch `UniqueConstraintViolationException` if it happens."),
      level: 'mid', kind: 'concept' },
    { q: t("إزاي تضيف عمود NOT NULL لجدول فيه 50 مليون صف من غير downtime؟", "How do you add a NOT NULL column to a 50M-row table without downtime?"),
      a: t("على مراحل: (1) migration تضيف العمود nullable، (2) الكود الجديد يكتب فيه، (3) backfill في batches بـ queued job أو `chunkById`، (4) migration تخليه NOT NULL. وفي MySQL اتأكد إن الـ ALTER بيستخدم `ALGORITHM=INSTANT/INPLACE` أو استخدم أداة زي gh-ost/pt-online-schema-change.",
        "In phases: (1) add the column as nullable, (2) deploy code that writes it, (3) backfill in batches via a queued job or `chunkById`, (4) a migration making it NOT NULL. On MySQL ensure the ALTER uses `ALGORITHM=INSTANT/INPLACE` or use a tool like gh-ost/pt-online-schema-change."),
      level: 'advanced', kind: 'scenario' },
  ],
  related: ['laravel-eloquent-basics', 'laravel-eloquent-performance', 'laravel-testing', 'sql', 'db-design'],
  realWorld: [
    t("كل pull request فيه تعديل DB بيجي معاه migration بتتراجع", "Every PR changing the DB ships with a reversible migration"),
    t("CI بيعمل `migrate` على DB نضيفة ويشغّل الـ tests بالـ factories", "CI runs `migrate` on a clean DB and runs tests with factories"),
    t("seeder للأدوار والصلاحيات بيتشغل في كل deploy (idempotent)", "A roles/permissions seeder runs on every deploy (idempotent)"),
  ],
};

const lessons: Lesson[] = [migrations];
export default lessons;
