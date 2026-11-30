import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مشاريع عملية', 'Projects');

const lesson: Lesson = {
  id: 'laravel-project-blog-api',
  title: t('مشروع 3: Blog Management API (مقالات، tags، تعليقات، نشر مجدول)', 'Project 3: A Blog Management API (posts, tags, comments, scheduled publishing)'),
  summary: t(
    'API لإدارة مدونة فيها كُتّاب ومحررين: مقالات بـ draft/scheduled/published، tags many-to-many، تعليقات بـ moderation، slugs، soft deletes، فلترة وبحث، caching، ومنع الـ N+1 — مع policies و Pest.',
    'An API to manage a blog with authors and editors: draft/scheduled/published posts, many-to-many tags, moderated comments, slugs, soft deletes, filtering and search, caching and N+1 prevention — with policies and Pest.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: G,
  prerequisites: ['laravel-project-auth-api', 'laravel-eloquent-relationships', 'laravel-api-resources'],
  objectives: [
    t('تصمم علاقات one-to-many و many-to-many و polymorphic لمدونة', 'Design one-to-many, many-to-many and polymorphic relationships for a blog'),
    t('تبني listing API بفلترة وsorting وpagination من غير N+1', 'Build a listing API with filtering, sorting and pagination without N+1'),
    t('تطبق صلاحيات مختلفة للكاتب والمحرر بالـ policies', 'Apply different author/editor permissions with policies'),
    t('تنشر المقالات المجدولة بالـ scheduler وتعمل cache invalidation صح', 'Publish scheduled posts with the scheduler and invalidate caches correctly'),
  ],
  sections: [
    sec('requirements', t('الـ Requirements', 'Requirements'), [
      p(
        "موقع أخبار تقنية فيه 3 أدوار: **reader** يقرأ ويعلق، **author** يكتب مقالاته هو بس، **editor** يراجع وينشر أي مقال ويوافق على التعليقات. المقال بيمر بـ `draft` → `scheduled` (نشر في وقت معين) → `published`.",
        'A tech news site with three roles: **reader** reads and comments, **author** writes only their own posts, **editor** reviews and publishes any post and approves comments. A post moves through `draft` → `scheduled` (publish at a set time) → `published`.',
      ),
      table(
        [t('Endpoint', 'Endpoint'), t('الوصف', 'Description'), t('صلاحية', 'Permission')],
        ['`GET /posts?filter[tag]=laravel&sort=-published_at&q=queue`', t('المقالات المنشورة بس', 'Published posts only'), t('أي حد', 'Public')],
        ['`GET /posts/{slug}`', t('مقال + tags + الكاتب', 'Post + tags + author'), t('أي حد', 'Public')],
        ['`POST /posts`', t('draft جديد', 'New draft'), 'author+'],
        ['`PATCH /posts/{post}`', t('تعديل', 'Update'), t('صاحبه أو editor', 'Owner or editor')],
        ['`POST /posts/{post}/publish`', t('نشر فوري أو مجدول', 'Publish now or schedule'), 'editor'],
        ['`DELETE /posts/{post}`', t('soft delete', 'Soft delete'), t('صاحبه (draft) أو editor', 'Owner (draft) or editor')],
        ['`POST /posts/{post}/comments`', t('تعليق (pending)', 'Comment (pending)'), t('مستخدم متفعل', 'Verified user')],
        ['`PATCH /comments/{comment}/approve`', t('موافقة', 'Approve'), 'editor'],
      ),
    ]),
    sec('db-design', t('تصميم الـ Database', 'Database design'), [
      diagram(`
        erDiagram
          USERS ||--o{ POSTS : writes
          CATEGORIES ||--o{ POSTS : groups
          POSTS }o--o{ TAGS : "tagged via post_tag"
          POSTS ||--o{ COMMENTS : receives
          USERS ||--o{ COMMENTS : writes
          COMMENTS ||--o{ COMMENTS : "replies (parent_id)"
          POSTS {
            bigint id PK
            bigint user_id FK
            bigint category_id FK
            string title
            string slug UK
            text excerpt
            longtext body
            string status
            timestamp published_at
            int reading_minutes
            timestamp deleted_at
          }
          TAGS {
            bigint id PK
            string name
            string slug UK
          }
          COMMENTS {
            bigint id PK
            bigint post_id FK
            bigint user_id FK
            bigint parent_id FK
            text body
            timestamp approved_at
          }
      `),
      code('php', `
        <?php
        Schema::create('posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title');
            $table->string('slug')->unique();
            $table->text('excerpt')->nullable();
            $table->longText('body');
            $table->string('status', 20)->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->unsignedSmallInteger('reading_minutes')->default(1);
            $table->softDeletes();
            $table->timestamps();

            $table->index(['status', 'published_at']);
            $table->fullText(['title', 'body']);
        });

        Schema::create('post_tag', function (Blueprint $table) {
            $table->foreignId('post_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tag_id')->constrained()->cascadeOnDelete();
            $table->primary(['post_id', 'tag_id']);
        });
      `, {
        notes: [
          [5, 'لو الـ category اتمسحت، المقال يفضل بس من غير category.', 'If a category is deleted, the post remains without one.'],
          [13, 'soft delete: المقال بيستخبى بس ممكن يرجع (المحررين بيغلطوا).', 'Soft delete: the post hides but can be restored (editors make mistakes).'],
          [16, 'الـ index ده بيخدم أهم query: المنشور مرتب بالتاريخ.', 'This index serves the main query: published posts ordered by date.'],
          [17, 'full-text index للبحث في MySQL/PostgreSQL من غير Elasticsearch.', 'A full-text index for search in MySQL/PostgreSQL without Elasticsearch.'],
          [23, 'primary key مركب = مفيش tag متكرر على نفس المقال.', 'A composite primary key prevents duplicate tags on one post.'],
        ],
      }),
      tip(
        "الـ `published_at` لوحده كفاية تقريبا: المقال منشور لو `status = published` و `published_at <= now()`. ده بيخلي الـ scheduled posts تظهر في معادها حتى لو الـ scheduler اتأخر دقيقة.",
        'The `published_at` column almost suffices: a post is live when `status = published` and `published_at <= now()`. That makes scheduled posts appear on time even if the scheduler is a minute late.',
      ),
    ]),
    sec('models', t('الـ Models والعلاقات والـ Scopes', 'Models, relationships and scopes'), [
      code('php', `
        <?php
        namespace App\\Models;

        use App\\Enums\\PostStatus;
        use Illuminate\\Database\\Eloquent\\Attributes\\Scope;
        use Illuminate\\Database\\Eloquent\\Builder;
        use Illuminate\\Database\\Eloquent\\Model;
        use Illuminate\\Database\\Eloquent\\SoftDeletes;
        use Illuminate\\Database\\Eloquent\\Relations\\{BelongsTo, BelongsToMany, HasMany};

        class Post extends Model
        {
            use HasFactory, SoftDeletes;

            protected $fillable = ['title', 'excerpt', 'body', 'category_id'];

            protected function casts(): array
            {
                return ['status' => PostStatus::class, 'published_at' => 'datetime'];
            }

            public function author(): BelongsTo { return $this->belongsTo(User::class, 'user_id'); }
            public function category(): BelongsTo { return $this->belongsTo(Category::class); }
            public function tags(): BelongsToMany { return $this->belongsToMany(Tag::class); }

            public function comments(): HasMany
            {
                return $this->hasMany(Comment::class)->whereNotNull('approved_at');
            }

            #[Scope]
            protected function published(Builder $query): void
            {
                $query->where('status', PostStatus::Published)->where('published_at', '<=', now());
            }

            public function getRouteKeyName(): string
            {
                return 'slug';
            }
        }
      `, {
        notes: [
          [15, '`status` و `published_at` مش fillable: النشر عملية ليها صلاحية خاصة.', '`status` and `published_at` are not fillable: publishing is a separately authorized action.'],
          [28, 'علاقة متفلترة: `comments` بترجع الموافق عليها بس.', 'A constrained relationship: `comments` returns approved ones only.'],
          [31, '`#[Scope]` attribute (Laravel 12) بديل `scopePublished`.', 'The `#[Scope]` attribute (Laravel 12) replaces `scopePublished`.'],
          [37, 'route model binding بالـ slug: `/posts/laravel-12-whats-new`.', 'Route model binding by slug: `/posts/laravel-12-whats-new`.'],
        ],
      }),
      version(
        "Laravel 12: تقدر تكتب local scopes بـ `#[Scope]` attribute على protected method. الطريقة القديمة `scopePublished` لسه شغالة.",
        'Laravel 12: local scopes can be declared with the `#[Scope]` attribute on a protected method. The older `scopePublished` style still works.',
      ),
      code('php', `
        <?php
        namespace App\\Observers;

        class PostObserver
        {
            public function saving(Post $post): void
            {
                if ($post->isDirty('title') && $post->status !== PostStatus::Published) {
                    $post->slug = $this->uniqueSlug($post);
                }

                $words = str_word_count(strip_tags($post->body));
                $post->reading_minutes = max(1, (int) ceil($words / 200));
            }

            public function saved(Post $post): void
            {
                Cache::tags(['posts'])->flush();
            }

            private function uniqueSlug(Post $post): string
            {
                $base = Str::slug($post->title);
                $slug = $base;
                $i = 2;
                while (Post::withTrashed()->where('slug', $slug)->whereKeyNot($post->id)->exists()) {
                    $slug = "{$base}-{$i}";
                    $i++;
                }

                return $slug;
            }
        }

        // On the model:  #[ObservedBy(PostObserver::class)]
      `, {
        notes: [
          [8, 'مانغيرش الـ slug بعد النشر: هيكسر اللينكات و SEO.', 'Never change the slug after publishing: it breaks links and SEO.'],
          [13, 'وقت القراءة بيتحسب مرة عند الحفظ مش مع كل request.', 'Reading time is computed once on save, not per request.'],
          [18, 'cache tags محتاجة Redis أو Memcached.', 'Cache tags require Redis or Memcached.'],
          [26, '`withTrashed` عشان الـ slug unique على مستوى الـ DB حتى مع المقالات الممسوحة.', '`withTrashed` because the slug is unique at the DB level, including deleted posts.'],
        ],
      }),
    ]),
    sec('controllers', t('الـ Controllers والـ Listing API', 'Controllers and the listing API'), [
      code('php', `
        <?php
        class PostController extends Controller
        {
            public function index(PostIndexRequest $request)
            {
                $filters = $request->validated();
                $page = $request->integer('page', 1);
                $key = 'posts:'.md5(serialize($filters))."|{$page}";

                $posts = Cache::tags(['posts'])->remember($key, now()->addMinutes(10), fn () =>
                    Post::query()
                        ->published()
                        ->with(['author:id,name', 'category:id,name,slug', 'tags:id,name,slug'])
                        ->withCount('comments')
                        ->when($filters['filter']['tag'] ?? null, fn ($q, $tag) =>
                            $q->whereHas('tags', fn ($t) => $t->where('slug', $tag)))
                        ->when($filters['filter']['category'] ?? null, fn ($q, $c) =>
                            $q->whereRelation('category', 'slug', $c))
                        ->when($filters['q'] ?? null, fn ($q, $term) =>
                            $q->whereFullText(['title', 'body'], $term))
                        ->orderBy(ltrim($filters['sort'] ?? '-published_at', '-'),
                            str_starts_with($filters['sort'] ?? '-', '-') ? 'desc' : 'asc')
                        ->paginate(15)
                );

                return PostResource::collection($posts);
            }

            public function show(Post $post)
            {
                Gate::authorize('view', $post);

                return new PostResource($post->load(['author', 'tags', 'comments.author']));
            }

            public function store(StorePostRequest $request)
            {
                $post = $request->user()->posts()->create($request->safe()->except('tags'));
                $post->tags()->sync($request->validated('tags', []));

                return (new PostResource($post->load('tags')))->response()->setStatusCode(201);
            }
        }
      `, {
        notes: [
          [10, 'cache لكل مجموعة فلاتر وصفحة؛ الـ observer بيعمل flush للـ tag عند أي تعديل.', 'Cached per filter set and page; the observer flushes the tag on any change.'],
          [13, 'eager loading بأعمدة محددة: 4 queries ثابتة مهما كان عدد المقالات.', 'Eager loading with selected columns: four fixed queries regardless of post count.'],
          [14, '`withCount` بيعمل subquery بدل ما نحمل كل التعليقات.', '`withCount` adds a subquery instead of loading every comment.'],
          [20, '`whereFullText` بيستخدم الـ full-text index.', '`whereFullText` uses the full-text index.'],
          [21, 'الـ `sort` متحقق منه في الـ Form Request بـ `Rule::in` — مستحيل يبقى عمود عشوائي.', '`sort` is validated in the Form Request with `Rule::in` — it can never be an arbitrary column.'],
          [39, '`sync` بيضيف ويشيل الـ tags عشان القائمة تبقى زي المبعوت بالظبط.', '`sync` adds and removes tags so the list matches exactly what was sent.'],
        ],
      }),
      code('php', `
        <?php
        class PostIndexRequest extends FormRequest
        {
            public function rules(): array
            {
                return [
                    'filter.tag' => ['sometimes', 'string', 'exists:tags,slug'],
                    'filter.category' => ['sometimes', 'string'],
                    'q' => ['sometimes', 'string', 'min:3', 'max:100'],
                    'sort' => ['sometimes', Rule::in(['published_at', '-published_at', 'title', '-title'])],
                    'page' => ['sometimes', 'integer', 'min:1', 'max:500'],
                ];
            }
        }

        class StorePostRequest extends FormRequest
        {
            public function authorize(): bool
            {
                return $this->user()->can('create', Post::class);
            }

            public function rules(): array
            {
                return [
                    'title' => ['required', 'string', 'min:10', 'max:160'],
                    'excerpt' => ['nullable', 'string', 'max:300'],
                    'body' => ['required', 'string', 'min:100'],
                    'category_id' => ['nullable', 'exists:categories,id'],
                    'tags' => ['array', 'max:5'],
                    'tags.*' => ['integer', 'distinct', 'exists:tags,id'],
                ];
            }
        }
      `, {
        notes: [
          [10, 'whitelist للـ sort يمنع SQL injection في `orderBy` (الـ column names مش parameterized).', 'A sort whitelist prevents SQL injection in `orderBy` (column names are not parameterized).'],
          [20, 'الـ authorization في الـ Form Request نفسه قبل الـ validation.', 'Authorization lives in the Form Request itself, before validation.'],
          [31, '`distinct` بيمنع نفس الـ tag مرتين في الـ array.', '`distinct` blocks the same tag twice in the array.'],
        ],
      }),
      code('php', `
        <?php
        class PostResource extends JsonResource
        {
            public function toArray(Request $request): array
            {
                return [
                    'id' => $this->id,
                    'title' => $this->title,
                    'slug' => $this->slug,
                    'excerpt' => $this->excerpt,
                    'body' => $this->when($request->routeIs('posts.show'), $this->body),
                    'status' => $this->status,
                    'published_at' => $this->published_at?->toIso8601String(),
                    'reading_minutes' => $this->reading_minutes,
                    'author' => new UserSummaryResource($this->whenLoaded('author')),
                    'tags' => TagResource::collection($this->whenLoaded('tags')),
                    'comments_count' => $this->whenCounted('comments'),
                    'can' => [
                        'update' => $request->user()?->can('update', $this->resource) ?? false,
                    ],
                ];
            }
        }
      `, {
        notes: [
          [11, 'الـ body الكامل في صفحة المقال بس؛ الـ listing أخف.', 'Full body only on the post page; the listing stays lighter.'],
          [15, '`whenLoaded` بيمنع lazy loading مخفي جوه الـ resource.', '`whenLoaded` prevents hidden lazy loading inside the resource.'],
          [18, 'الـ frontend يعرف يظهر زرار "تعديل" ولا لأ من غير ما يكرر الـ logic.', 'The frontend knows whether to show an "Edit" button without duplicating logic.'],
        ],
      }),
    ]),
    sec('authorization', t('الـ Policies والنشر المجدول', 'Policies and scheduled publishing'), [
      code('php', `
        <?php
        class PostPolicy
        {
            public function before(User $user): ?bool
            {
                return $user->role === Role::Editor ? true : null;
            }

            public function view(?User $user, Post $post): bool
            {
                return $post->status === PostStatus::Published && $post->published_at <= now()
                    || $user?->id === $post->user_id;
            }

            public function create(User $user): bool
            {
                return $user->role === Role::Author;
            }

            public function update(User $user, Post $post): bool
            {
                return $user->id === $post->user_id && $post->status !== PostStatus::Published;
            }

            public function delete(User $user, Post $post): bool
            {
                return $this->update($user, $post);
            }

            public function publish(User $user, Post $post): bool
            {
                return false; // editors only, handled by before()
            }
        }
      `, {
        notes: [
          [4, '`before` بيرجع true للـ editor (يقدر كل حاجة) و null للباقي عشان يكمل للـ method.', '`before` returns true for editors (can do anything) and null for others to continue to the method.'],
          [9, '`?User` = الـ guest يقدر يدخل الـ policy (المقالات العامة).', '`?User` lets guests reach the policy (public posts).'],
          [22, 'الكاتب مايعدلش مقال اتنشر من غير محرر.', 'An author cannot edit a published post without an editor.'],
        ],
      }),
      code('php', `
        <?php
        // PostController::publish
        public function publish(PublishPostRequest $request, Post $post)
        {
            Gate::authorize('publish', $post);

            $at = $request->date('publish_at') ?? now();
            $post->forceFill([
                'status' => $at->isFuture() ? PostStatus::Scheduled : PostStatus::Published,
                'published_at' => $at,
            ])->save();

            return new PostResource($post);
        }

        // routes/console.php
        Schedule::call(function () {
            Post::where('status', PostStatus::Scheduled)
                ->where('published_at', '<=', now())
                ->each(function (Post $post) {
                    $post->forceFill(['status' => PostStatus::Published])->save();
                    PostPublished::dispatch($post);
                });
        })->everyMinute()->name('publish-scheduled-posts')->withoutOverlapping()->onOneServer();
      `, {
        notes: [
          [8, '`forceFill` لأن الـ status مش fillable — وده مقصود.', '`forceFill` because status is not fillable — intentionally.'],
          [20, '`each` بيمشي على chunks، مش بيحمل كل حاجة في الـ memory.', '`each` walks in chunks rather than loading everything into memory.'],
          [22, 'event للـ listeners: newsletter، sitemap، social media.', 'An event for listeners: newsletter, sitemap, social media.'],
          [24, '`withoutOverlapping` لازم `name` لما بتستخدم `Schedule::call`.', '`withoutOverlapping` requires `name` when using `Schedule::call`.'],
        ],
      }),
    ]),
    sec('security-perf', t('الأمان والأداء', 'Security and performance'), [
      ul(
        ['**XSS في الـ body**: الـ body بيتخزن Markdown، والـ frontend بيعمل render بـ sanitizer. لو لازم HTML، نظفه على السيرفر بـ HTML Purifier قبل الحفظ.', '**XSS in the body**: store Markdown and let the frontend render it through a sanitizer. If HTML is required, clean it server-side with HTML Purifier before saving.'],
        ['**Spam في التعليقات**: `throttle:comments` (مثلا 5 في الدقيقة لكل مستخدم) + `verified` middleware + `approved_at` null لحد موافقة المحرر.', '**Comment spam**: `throttle:comments` (e.g. 5 per minute per user) + `verified` middleware + `approved_at` null until an editor approves.'],
        ['**Drafts تتسرب**: الـ `published` scope في الـ listing + `view` policy في `show`.', '**Leaking drafts**: the `published` scope on the listing + the `view` policy on `show`.'],
        ['**N+1**: `Model::preventLazyLoading(! app()->isProduction())` في `AppServiceProvider` بيرمي exception في الـ dev لو نسيت `with`.', '**N+1**: `Model::preventLazyLoading(! app()->isProduction())` in `AppServiceProvider` throws in development if you forget `with`.'],
      ),
      warn(
        "`Cache::tags` مش مدعوم في `file` أو `database` cache. لو الـ production على driver من دول، الـ observer هيرمي exception. استخدم Redis أو اعمل invalidation بـ version key.",
        '`Cache::tags` is not supported by the `file` or `database` stores. If production uses one of them the observer throws. Use Redis or invalidate with a version key.',
      ),
      mistake(
        "`orderBy($request->sort)` مباشرة. أسماء الأعمدة مش بتعدي من الـ bindings، فده باب SQL injection. لازم whitelist.",
        '`orderBy($request->sort)` directly. Column names do not go through bindings, so this is an SQL injection door. Whitelist it.',
      ),
    ]),
    sec('testing', t('الـ Testing', 'Testing'), [
      code('php', `
        <?php
        it('lists only published posts with eager-loaded relations', function () {
            Post::factory()->published()->count(3)->create();
            Post::factory()->draft()->create();
            Post::factory()->scheduledFor(now()->addDay())->create();

            DB::enableQueryLog();
            $this->getJson('/api/v1/posts')->assertOk()->assertJsonCount(3, 'data');

            expect(count(DB::getQueryLog()))->toBeLessThanOrEqual(6);
        });

        it('lets an author edit their draft but not someone else\\'s', function () {
            $author = User::factory()->author()->create();
            $mine = Post::factory()->draft()->for($author, 'author')->create();
            $theirs = Post::factory()->draft()->create();

            $this->actingAs($author)->patchJson("/api/v1/posts/{$mine->slug}", ['title' => 'A brand new title here'])->assertOk();
            $this->actingAs($author)->patchJson("/api/v1/posts/{$theirs->slug}", ['title' => 'Hacked title here!'])->assertForbidden();
        });

        it('publishes scheduled posts when their time comes', function () {
            Event::fake([PostPublished::class]);
            $post = Post::factory()->scheduledFor(now()->addHour())->create();

            $this->travel(61)->minutes();
            $this->artisan('schedule:run');

            expect($post->fresh()->status)->toBe(PostStatus::Published);
            Event::assertDispatched(PostPublished::class);
        });

        it('rejects an unknown sort column', function () {
            $this->getJson('/api/v1/posts?sort=password')->assertUnprocessable();
        });
      `, {
        notes: [
          [3, 'factory states (`published`, `draft`, `scheduledFor`) بتخلي الـ tests مقروءة.', 'Factory states (`published`, `draft`, `scheduledFor`) keep tests readable.'],
          [10, 'test بيمسك الـ N+1: عدد الـ queries ثابت.', 'A test that catches N+1: the query count stays fixed.'],
          [26, '`travel` بيحرك الوقت، و `schedule:run` بيشغل اللي جه معاده.', '`travel` moves time, and `schedule:run` runs what is due.'],
        ],
      }),
    ]),
    sec('deployment', t('الـ Deployment', 'Deployment'), [
      ol(
        ['`CACHE_STORE=redis` (عشان الـ cache tags) و `QUEUE_CONNECTION=redis`.', '`CACHE_STORE=redis` (for cache tags) and `QUEUE_CONNECTION=redis`.'],
        ['cron للـ scheduler عشان النشر المجدول — من غيره المقالات مش هتتنشر.', 'A scheduler cron for scheduled publishing — without it posts never go live.'],
        ['الـ full-text index محتاج MySQL 5.6+ InnoDB أو PostgreSQL؛ SQLite في الـ tests مش بيدعم `whereFullText`، فخلي tests البحث على MySQL في الـ CI.', 'The full-text index needs MySQL 5.6+ InnoDB or PostgreSQL; SQLite in tests does not support `whereFullText`, so run search tests on MySQL in CI.'],
        ['CDN قدام `GET /posts/{slug}` بـ `Cache-Control: public, max-age=60` للقراء الـ guests.', 'A CDN in front of `GET /posts/{slug}` with `Cache-Control: public, max-age=60` for guest readers.'],
      ),
      best(
        "الـ blog قراءته أضعاف كتابته بمراحل: استثمر في الـ caching والـ eager loading والـ indexes، وخلي الكتابة بسيطة وواضحة الصلاحيات.",
        'A blog is read far more than it is written: invest in caching, eager loading and indexes, and keep writes simple with clear permissions.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه أنسب علاقة بين `Post` و `Tag`؟', 'Which relationship fits `Post` and `Tag`?'),
      options: ['hasMany', 'belongsToMany', 'hasOneThrough'],
      answer: 1,
      explanation: t('المقال ليه tags كتير والـ tag ليه مقالات كتير → pivot table `post_tag`.', 'A post has many tags and a tag has many posts → a `post_tag` pivot.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه بنمنع تغيير الـ slug بعد النشر؟', 'Why stop the slug changing after publishing?'),
      options: [t('أداء', 'Performance'), t('عشان اللينكات القديمة و SEO مايتكسروش', 'So old links and SEO do not break'), t('Laravel بيمنعه', 'Laravel forbids it')],
      answer: 1,
      explanation: t('أي لينك اتشارك هيدي 404. لو لازم تغيره، خزن الـ slug القديم واعمل redirect 301.', 'Any shared link would 404. If you must change it, store the old slug and redirect with 301.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`before()` في الـ policy رجعت `null`. إيه اللي بيحصل؟', 'A policy `before()` returns `null`. What happens?'),
      options: [t('رفض', 'Denied'), t('سماح', 'Allowed'), t('الـ check بيكمل للـ method المخصوصة', 'The check continues to the specific method')],
      answer: 2,
      explanation: t('`true`/`false` بيقرروا فورا، `null` معناها "ماليش رأي".', '`true`/`false` decide immediately; `null` means "no opinion".'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Redirect للـ slugs القديمة', 'Redirects for old slugs'),
      difficulty: 'intermediate',
      requirements: [
        t('اسمح للـ editor يغير الـ slug لمقال منشور', 'Allow editors to change a published post\'s slug'),
        t('خزن الـ slug القديم في جدول `post_slug_redirects`', 'Store the old slug in a `post_slug_redirects` table'),
        t('`GET /posts/{old-slug}` يرجع 301 للـ slug الجديد', '`GET /posts/{old-slug}` returns a 301 to the new slug'),
      ],
      hints: [t('استخدم `Route::bind` أو `missing()` على الـ route.', 'Use `Route::bind` or `missing()` on the route.')],
      solution: {
        lang: 'php',
        code: `<?php
// PostObserver::updating
public function updating(Post $post): void
{
    if ($post->isDirty('slug') && $post->getOriginal('status') === PostStatus::Published) {
        DB::table('post_slug_redirects')->insert([
            'old_slug' => $post->getOriginal('slug'),
            'post_id' => $post->id,
        ]);
    }
}

// routes/api.php
Route::get('posts/{post}', [PostController::class, 'show'])
    ->name('posts.show')
    ->missing(function (Request $request) {
        $postId = DB::table('post_slug_redirects')
            ->where('old_slug', $request->route('post'))->value('post_id');
        abort_unless($postId, 404);

        return redirect()->route('posts.show', Post::findOrFail($postId), 301);
    });`,
      },
      explanation: t('`missing()` بيتنادى لما الـ route model binding مايلاقيش الـ model، فبندور في جدول الـ redirects.', '`missing()` runs when route model binding finds nothing, so we look up the redirects table.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تكتشف وتمنع الـ N+1 في API زي ده؟', 'How do you detect and prevent N+1 in an API like this?'),
      a: t(
        "`Model::preventLazyLoading()` في الـ dev، `with()` بأعمدة محددة و `withCount()` في الـ query، `whenLoaded()` في الـ resources، و test بيعد الـ queries. في production أراقب بـ Telescope/Pulse أو Debugbar locally.",
        '`Model::preventLazyLoading()` in development, `with()` with selected columns and `withCount()` in the query, `whenLoaded()` in resources, and a test that counts queries. In production, monitor with Telescope/Pulse, or Debugbar locally.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تعمل cache invalidation للـ listing لما مقال يتعدل؟', 'How do you invalidate the listing cache when a post changes?'),
      a: t(
        "cache tags (`Cache::tags(['posts'])`) مع flush في `saved`/`deleted` observer. لو الـ driver مش بيدعم tags، أخزن version number في الـ cache وأحطه في كل key وأزوده مع أي تعديل، فالـ keys القديمة تموت لوحدها بالـ TTL.",
        "Cache tags (`Cache::tags(['posts'])`) flushed in `saved`/`deleted` observers. If the driver lacks tags, store a version number in the cache, include it in every key and bump it on change so old keys expire via TTL.",
      ),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['laravel-eloquent-relationships', 'laravel-eloquent-performance', 'laravel-authorization', 'laravel-api-resources', 'laravel-events-observers', 'laravel-project-file-uploads'],
  realWorld: [
    t('منصات زي Medium و dev.to بتعمل snapshot للـ slug وبتعمل redirect لو العنوان اتغير.', 'Platforms like Medium and dev.to keep slug history and redirect when a title changes.'),
    t('مواقع الأخبار بتجدول المقالات لتتنشر الساعة 8 الصبح بالظبط — نفس فكرة `published_at` + scheduler.', 'News sites schedule articles to go live at exactly 8 AM — the same `published_at` + scheduler idea.'),
  ],
};

const lessons: Lesson[] = [lesson];
export default lessons;
