import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('تطوير الـ APIs', 'API Development');

const resources: Lesson = {
  id: 'laravel-api-resources',
  title: t("REST APIs والـ API Resources والـ Pagination", "REST APIs, API Resources and Pagination"),
  summary: t("بناء REST API نضيف: apiResource controllers، الـ JSON responses والـ status codes، الـ API Resources والـ Collections، والـ pagination بأنواعها.", "Building a clean REST API: apiResource controllers, JSON responses and status codes, API Resources and Collections, and the different pagination styles."),
  difficulty: 'intermediate',
  minutes: 22,
  group: G,
  prerequisites: ['laravel-controllers-middleware', 'laravel-eloquent-relationships', 'api-design'],
  objectives: [
    t("تصمم endpoints بـ REST conventions والـ status codes الصح", "Design endpoints with REST conventions and correct status codes"),
    t("تستخدم API Resources عشان تفصل شكل الـ JSON عن الـ database", "Use API Resources to decouple JSON shape from the database"),
    t("تستخدم `whenLoaded`, `when`, `mergeWhen` لـ conditional fields", "Use `whenLoaded`, `when`, `mergeWhen` for conditional fields"),
    t("تختار بين `paginate`, `simplePaginate`, `cursorPaginate`", "Choose between `paginate`, `simplePaginate`, `cursorPaginate`"),
  ],
  sections: [
    sec('rest', t("REST في Laravel", "REST in Laravel"), [
      p("الـ API بيتكلم JSON مع clients تانية (موبايل، SPA، services). REST معناه إن الـ URL بيمثل **resource** (اسم جمع) والـ HTTP verb بيمثل العملية. التفاصيل النظرية في [[api-design]]؛ هنا هنطبقها في Laravel.",
        "An API speaks JSON with other clients (mobile, SPAs, services). REST means the URL identifies a **resource** (a plural noun) and the HTTP verb is the operation. Theory lives in [[api-design]]; here we apply it in Laravel."),
      code('php', `
        <?php
        // routes/api.php  (prefix /api automatically)
        use App\\Http\\Controllers\\Api\\V1\\{PostController, PostCommentController};

        Route::prefix('v1')->name('api.v1.')->group(function () {
            Route::apiResource('posts', PostController::class)->only(['index', 'show']);

            Route::middleware('auth:sanctum')->group(function () {
                Route::apiResource('posts', PostController::class)->except(['index', 'show']);
                Route::apiResource('posts.comments', PostCommentController::class)->shallow();
            });
        });
      `),
      table(
        [t("العملية", "Operation"), 'Request', t("الـ Status الناجح", "Success status")],
        [t("قائمة", "List"), 'GET /api/v1/posts', '200 OK'],
        [t("عرض واحد", "Show one"), 'GET /api/v1/posts/5', t("200 (404 لو مش موجود)", "200 (404 if missing)")],
        [t("إنشاء", "Create"), 'POST /api/v1/posts', t("201 Created + Location header", "201 Created + Location header")],
        [t("تعديل", "Update"), 'PATCH /api/v1/posts/5', '200 OK'],
        [t("حذف", "Delete"), 'DELETE /api/v1/posts/5', '204 No Content'],
        [t("validation فشل", "Validation failed"), '—', '422 Unprocessable Content'],
        [t("مش logged in / ممنوع", "Unauthenticated / forbidden"), '—', '401 / 403'],
        [t("rate limit", "Rate limited"), '—', '429 Too Many Requests'],
      ),
    ]),
    sec('responses', t("الـ JSON Responses", "JSON responses"), [
      code('php', `
        <?php
        return response()->json(['message' => 'Created', 'data' => $post], 201);
        return response()->json($post, 201, ['Location' => route('api.v1.posts.show', $post)]);
        return response()->noContent();                     // 204
        return $post;                                       // model → JSON 200 (201 if just created)
        abort(409, 'Slug already taken.');                  // JSON error when Accept: application/json
        abort_if($post->isLocked(), 423, 'Post is locked.');
      `, {
        notes: [
          [5, "لو الـ model لسه معمول في نفس الـ request (`wasRecentlyCreated`)، Laravel بيرجع 201 لوحده.", "If the model was created in this request (`wasRecentlyCreated`), Laravel returns 201 automatically."],
          [6, "الـ exceptions بتترندر JSON لو الـ client باعت `Accept: application/json`.", "Exceptions render as JSON when the client sends `Accept: application/json`."],
        ],
      }),
      warn("لو رجّعت الـ model مباشرة، أي عمود جديد تضيفه للجدول (زي `internal_notes`) هيطلع للـ clients. وكمان أي rename لعمود هيكسر الموبايل. عشان كده بنستخدم API Resources.",
        "Returning the model directly exposes any new column you add (like `internal_notes`) to clients, and any column rename breaks mobile apps. That is why we use API Resources."),
    ]),
    sec('api-resources', t("الـ API Resources", "API Resources"), [
      p("الـ Resource هو طبقة transformation بين الـ model والـ JSON: انت بتحدد بالظبط الـ fields وأسماءها وشكلها. ده الـ **contract** بتاعك مع الـ client.",
        "A Resource is a transformation layer between the model and JSON: you decide exactly which fields, names and shapes appear. It is your **contract** with the client."),
      code('bash', `
        php artisan make:resource PostResource
        php artisan make:resource PostCollection      # optional custom collection
      `),
      code('php', `
        <?php
        namespace App\\Http\\Resources;

        use Illuminate\\Http\\Request;
        use Illuminate\\Http\\Resources\\Json\\JsonResource;

        class PostResource extends JsonResource
        {
            public function toArray(Request $request): array
            {
                return [
                    'id'           => $this->id,
                    'title'        => $this->title,
                    'slug'         => $this->slug,
                    'excerpt'      => str($this->body)->limit(160)->toString(),
                    'status'       => $this->status->value,
                    'published_at' => $this->published_at?->toIso8601String(),
                    'author'       => new UserResource($this->whenLoaded('author')),
                    'tags'         => TagResource::collection($this->whenLoaded('tags')),
                    'comments_count' => $this->whenCounted('comments'),
                    'body'         => $this->when($request->routeIs('api.v1.posts.show'), $this->body),
                    $this->mergeWhen($request->user()?->can('update', $this->resource), [
                        'edit_url' => route('api.v1.posts.update', $this->id),
                        'views'    => $this->views,
                    ]),
                    'links' => ['self' => route('api.v1.posts.show', $this->slug)],
                ];
            }
        }
      `, {
        notes: [
          [12, "`$this->id` بيتحول للـ model (`$this->resource->id`) عن طريق `__get`.", "`$this->id` proxies to the model (`$this->resource->id`) via `__get`."],
          [16, "enum → قيمته، و التاريخ ISO 8601 — صيغة ثابتة لكل الـ clients.", "Enum → its value, dates as ISO 8601 — a stable format for every client."],
          [18, "`whenLoaded` = العلاقة تظهر بس لو اتعملها eager load — مستحيل تعمل N+1 بالغلط من جوه الـ resource.", "`whenLoaded` = the relation appears only if eager loaded — the resource can never trigger N+1 by accident."],
          [21, "`when` = الحقل يظهر بشرط (هنا الـ body في صفحة التفاصيل بس).", "`when` = conditional field (here body only on the detail route)."],
          [22, "`mergeWhen` = مجموعة حقول بشرط واحد (للي عنده صلاحية).", "`mergeWhen` = a group of fields under one condition (for authorised users)."],
        ],
      }),
      code('php', `
        <?php
        class PostController extends Controller
        {
            public function index(Request $request)
            {
                $posts = Post::published()
                    ->with(['author', 'tags'])
                    ->withCount('comments')
                    ->latest('published_at')
                    ->paginate($request->integer('per_page', 15))
                    ->withQueryString();

                return PostResource::collection($posts);
            }

            public function show(Post $post)
            {
                return new PostResource($post->load(['author', 'tags']));
            }

            public function store(StorePostRequest $request)
            {
                $post = $request->user()->posts()->create($request->validated());

                return (new PostResource($post))
                    ->response()
                    ->setStatusCode(201)
                    ->header('Location', route('api.v1.posts.show', $post));
            }

            public function destroy(Post $post)
            {
                $this->authorize('delete', $post);
                $post->delete();
                return response()->noContent();
            }
        }
      `),
      code('json', `
        {
          "data": [
            {
              "id": 41,
              "title": "Eloquent tips",
              "slug": "eloquent-tips",
              "excerpt": "Five tricks that...",
              "status": "published",
              "published_at": "2026-11-20T09:00:00+00:00",
              "author": { "id": 3, "name": "Mona" },
              "tags": [{ "id": 1, "name": "Laravel" }],
              "comments_count": 12,
              "links": { "self": "https://api.example.com/api/v1/posts/eloquent-tips" }
            }
          ],
          "links": { "first": "...?page=1", "last": "...?page=4", "prev": null, "next": "...?page=2" },
          "meta": { "current_page": 1, "from": 1, "last_page": 4, "per_page": 15, "to": 15, "total": 52, "path": "..." }
        }
      `, { title: t("شكل الـ response لـ collection مع paginator", "Response shape for a paginated collection") }),
      tip("الـ `data` wrapper بيتحط افتراضياً. لو عايز تشيله: `JsonResource::withoutWrapping()` في `AppServiceProvider` — بس خليه لو هتحتاج `meta` و `links`.",
        "The `data` wrapper is added by default. Remove it with `JsonResource::withoutWrapping()` in `AppServiceProvider` — but keep it if you need `meta` and `links`."),
      code('php', `
        <?php
        // custom collection with extra meta
        class PostCollection extends ResourceCollection
        {
            public $collects = PostResource::class;

            public function with(Request $request): array
            {
                return ['meta' => ['api_version' => 'v1', 'generated_at' => now()->toIso8601String()]];
            }
        }
      `),
    ]),
    sec('pagination', t("الـ Pagination", "Pagination"), [
      table(
        [t("الطريقة", "Method"), 'SQL', t("بيرجع total؟", "Returns total?"), t("مناسب لـ", "Good for")],
        ['paginate()', 'count(*) + limit/offset', t("أيوه", "Yes"), t("جداول admin فيها أرقام صفحات", "Admin tables with page numbers")],
        ['simplePaginate()', t("limit n+1 / offset، من غير count", "limit n+1 / offset, no count"), t("لأ (next/prev بس)", "No (next/prev only)"), t("قوائم كبيرة", "Large lists")],
        ['cursorPaginate()', 'where id < ? order by id limit n+1', t("لأ", "No"), t("infinite scroll و feeds ضخمة", "Infinite scroll and huge feeds")],
      ),
      code('php', `
        <?php
        $page = Post::latest('id')->cursorPaginate(20);
        // next_cursor = eyJpZCI6MTAwLCJfcG9pbnRzVG9OZXh0SXRlbXMiOnRydWV9
      `, {
        output: `
          -- offset pagination, page 5000 (slow: scans 100k rows)
          select * from posts order by id desc limit 20 offset 99980;
          -- cursor pagination (fast: index seek)
          select * from posts where id < 100 order by id desc limit 21;
        `,
      }),
      info("الـ offset pagination بيبطأ كل ما الصفحة تبعد لأن الـ DB لازم تعدي على كل الصفوف اللي قبلها. وكمان لو اتضاف صف جديد وانت بتقلب، هتشوف عنصر مكرر. الـ cursor بيحل الاتنين، بس مش بيدعم \"روح لصفحة 37\".",
        "Offset pagination slows down as pages get deeper because the DB walks all preceding rows, and new inserts while paging cause duplicates. Cursor pagination fixes both but cannot \"jump to page 37\"."),
      mistake("تسمح للـ client يبعت `per_page=100000`. دايماً حط حد أقصى: `min($request->integer('per_page', 15), 100)`.",
        "Allowing clients to send `per_page=100000`. Always cap it: `min($request->integer('per_page', 15), 100)`."),
      best("ثبّت شكل الـ JSON (envelope موحد للـ data والـ errors)، استخدم Resources لكل response، و ISO 8601 للتواريخ، وما ترجعش الـ internal ids لو مش لازم (استخدم UUID/ULID أو slug).",
        "Fix the JSON shape (a consistent envelope for data and errors), use Resources for every response, ISO 8601 for dates, and avoid exposing internal ids when unnecessary (use UUID/ULID or slugs)."),
    ]),
  ],
  quiz: [
    { q: t("إيه الـ status الصح بعد DELETE ناجح من غير body؟", "Correct status after a successful DELETE with no body?"),
      options: [t("200", "200"), t("201", "201"), t("204", "204"), t("410", "410")],
      answer: 2, explanation: t("204 No Content = نجح ومفيش body.", "204 No Content = success with no body."), difficulty: 'beginner' },
    { q: t("ليه `whenLoaded('author')` بدل `$this->author`؟", "Why `whenLoaded('author')` instead of `$this->author`?"),
      options: [t("أقصر", "Shorter"), t("عشان ما يحصلش lazy loading (N+1) والحقل يظهر بس لو اتحمل", "To avoid lazy loading (N+1); the field appears only if loaded"), t("إجباري", "Required"), t("للـ caching", "For caching")],
      answer: 1, explanation: t("`$this->author` جوه collection هيعمل query لكل عنصر.", "`$this->author` inside a collection would query per item."), difficulty: 'intermediate' },
    { q: t("feed فيه 50 مليون صف و infinite scroll. أنهي pagination؟", "A 50M-row feed with infinite scroll. Which pagination?"),
      options: [t("paginate", "paginate"), t("simplePaginate", "simplePaginate"), t("cursorPaginate", "cursorPaginate"), t("get()", "get()")],
      answer: 2, explanation: t("الـ cursor بيستخدم index seek ومش بيبطأ مع العمق.", "Cursor uses an index seek and does not slow with depth."), difficulty: 'intermediate' },
  ],
  exercises: [
    {
      title: t("Resource لـ Order", "An Order resource"), difficulty: 'intermediate',
      requirements: [
        t("`OrderResource` فيه id و status و total منسق (`{amount, currency, formatted}`) و items لو اتحملت", "`OrderResource` with id, status, a formatted total (`{amount, currency, formatted}`) and items when loaded"),
        t("حقل `refund_url` يظهر بس لو الـ order مدفوع والمستخدم يقدر يعمل refund", "A `refund_url` field only when the order is paid and the user can refund"),
        t("endpoint `GET /api/v1/orders` بـ cursor pagination للمستخدم الحالي", "Endpoint `GET /api/v1/orders` with cursor pagination for the current user"),
      ],
      solution: { lang: 'php', code: `<?php
class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'total' => [
                'amount' => $this->total_cents,
                'currency' => 'EGP',
                'formatted' => number_format($this->total_cents / 100, 2).' EGP',
            ],
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'refund_url' => $this->when(
                $this->status === OrderStatus::Paid && $request->user()->can('refund', $this->resource),
                fn () => route('api.v1.orders.refund', $this->id),
            ),
            'created_at' => $this->created_at->toIso8601String(),
        ];
    }
}

// OrderController@index
public function index(Request $request)
{
    $orders = $request->user()->orders()
        ->with('items.product:id,name')
        ->latest('id')
        ->cursorPaginate(min($request->integer('per_page', 20), 50));

    return OrderResource::collection($orders);
}` },
      explanation: t("الفلوس بتترجع كـ integer + currency + نص منسق عشان الـ client ما يعملش حسابات float. الـ closure في `when` بيتنفذ بس لو الشرط true.", "Money is returned as an integer + currency + formatted string so clients avoid float maths. The closure in `when` runs only if the condition is true."),
    },
  ],
  interview: [
    { q: t("ليه تستخدم API Resources بدل ما ترجع الـ model؟", "Why use API Resources instead of returning the model?"),
      a: t("عشان تفصل الـ public contract عن الـ schema: تتحكم في الحقول والأسماء والـ formats، تمنع تسريب أعمدة حساسة، تضيف حقول محسوبة و links، تعمل conditional fields حسب الصلاحية، و `whenLoaded` بيمنع N+1. لو غيرت الـ DB، الـ API يفضل ثابت.",
        "To decouple the public contract from the schema: control fields, names and formats, prevent leaking sensitive columns, add computed fields and links, include fields conditionally by permission, and avoid N+1 via `whenLoaded`. DB changes leave the API stable."),
      level: 'junior', kind: 'concept' },
    { q: t("offset pagination بطيئة في الصفحات المتأخرة. ليه وإيه الحل؟", "Offset pagination is slow on late pages. Why, and what is the fix?"),
      a: t("`OFFSET 100000` بيخلي الـ DB تقرا وترمي 100k صف. الحل: keyset/cursor pagination (`where id < last_id order by id desc limit n`) اللي بتعمل index seek. لو لازم أرقام صفحات، حدّد أقصى صفحة أو استخدم deferred join.",
        "`OFFSET 100000` makes the DB read and discard 100k rows. Fix: keyset/cursor pagination (`where id < last_id order by id desc limit n`) which uses an index seek. If page numbers are required, cap the max page or use a deferred join."),
      level: 'mid', kind: 'concept' },
  ],
  related: ['laravel-validation', 'laravel-api-design', 'laravel-sanctum-passport', 'api-design', 'http'],
  realWorld: [
    t("API لتطبيق موبايل بيتشارك نفس الـ backend مع لوحة admin", "A mobile-app API sharing a backend with an admin panel"),
    t("feeds بـ infinite scroll بـ cursor pagination", "Infinite-scroll feeds with cursor pagination"),
  ],
};

const validation: Lesson = {
  id: 'laravel-validation',
  title: t("الـ Validation والـ Form Requests والـ Error Handling", "Validation, Form Requests and Error Handling"),
  summary: t("التحقق من الـ input بالـ rules، نقلها لـ Form Requests، custom rules، ورد موحد للأخطاء والـ exceptions في `bootstrap/app.php`.", "Validating input with rules, moving them into Form Requests, custom rules, and consistent error/exception responses in `bootstrap/app.php`."),
  difficulty: 'intermediate',
  minutes: 22,
  group: G,
  prerequisites: ['laravel-controllers-middleware'],
  objectives: [
    t("تكتب validation rules لكل أنواع الـ input بما فيها arrays و files", "Write validation rules for all input types, including arrays and files"),
    t("تنقل الـ validation والـ authorization لـ Form Request", "Move validation and authorization into a Form Request"),
    t("تكتب custom Rule class و conditional rules", "Write a custom Rule class and conditional rules"),
    t("تتحكم في شكل الـ errors والـ exceptions للـ API", "Control the shape of API errors and exceptions"),
  ],
  sections: [
    sec('basics', t("الـ Validation الأساسي", "Basic validation"), [
      p("القاعدة الذهبية: **أي input من برا مش موثوق**. Laravel بيدّيك أكتر من 90 rule جاهزة. لو الـ validation فشل: في web بيعمل redirect back مع الـ errors والـ old input، وفي API (أو `Accept: application/json`) بيرجع 422 بـ JSON.",
        "Golden rule: **all external input is untrusted**. Laravel ships 90+ rules. On failure: web requests redirect back with errors and old input; API requests (or `Accept: application/json`) get a 422 JSON response."),
      code('php', `
        <?php
        public function store(Request $request)
        {
            $data = $request->validate([
                'title'        => ['required', 'string', 'min:5', 'max:200'],
                'slug'         => ['required', 'alpha_dash', Rule::unique('posts', 'slug')],
                'body'         => ['required', 'string'],
                'category_id'  => ['nullable', 'integer', Rule::exists('categories', 'id')->where('active', true)],
                'status'       => ['required', Rule::enum(PostStatus::class)],
                'published_at' => ['nullable', 'date', 'after_or_equal:today'],
                'tags'         => ['array', 'max:5'],
                'tags.*'       => ['integer', 'distinct', 'exists:tags,id'],
                'cover'        => ['nullable', 'image', 'mimes:jpg,png,webp', 'max:2048', 'dimensions:min_width=800'],
                'email'        => ['sometimes', 'email:rfc,dns'],
                'password'     => ['required', 'confirmed', Password::min(10)->letters()->numbers()->uncompromised()],
            ]);

            $post = $request->user()->posts()->create($data);
        }
      `, {
        notes: [
          [4, "`validate` بترجع الـ fields اللي اتعملها validate **بس** — مش كل الـ input.", "`validate` returns **only** the validated fields — not all input."],
          [8, "`Rule::exists` بشرط إضافي: الـ category لازم تكون active.", "`Rule::exists` with an extra condition: the category must be active."],
          [12, "`tags.*` بتطبق على كل عنصر في الـ array.", "`tags.*` applies to every array element."],
          [13, "`max:2048` للملفات بالـ kilobytes.", "`max:2048` for files is in kilobytes."],
          [14, "`sometimes` = validate بس لو الحقل موجود (مفيد في PATCH).", "`sometimes` = validate only when present (useful for PATCH)."],
          [15, "`uncompromised` بيشيك على قاعدة Have I Been Pwned بـ k-anonymity.", "`uncompromised` checks Have I Been Pwned using k-anonymity."],
        ],
      }),
      code('json', `
        HTTP/1.1 422 Unprocessable Content
        {
          "message": "The title field must be at least 5 characters. (and 1 more error)",
          "errors": {
            "title": ["The title field must be at least 5 characters."],
            "tags.2": ["The selected tags.2 is invalid."]
          }
        }
      `, { title: t("رد الـ API لما الـ validation يفشل", "API response when validation fails") }),
      table(
        [t("الـ rule", "Rule"), t("المعنى", "Meaning")],
        ['required / nullable / sometimes / present', t("وجود الحقل وهل ينفع يبقى null", "Field presence and whether null is allowed")],
        ['required_if / required_with / prohibited_unless', t("شروط بين الحقول", "Cross-field conditions")],
        ['bail', t("وقف عند أول rule تفشل للحقل ده", "Stop at the first failing rule for this field")],
        ['exclude_if:type,personal', t("شيل الحقل من النتيجة بشرط", "Drop the field from the result conditionally")],
        ['Rule::unique(...)->ignore($id)', t("unique مع استثناء الصف الحالي (في التعديل)", "Unique, ignoring the current row (on update)")],
      ),
    ]),
    sec('form-requests', t("الـ Form Requests", "Form Requests"), [
      p("لما الـ rules تكبر، الـ controller بيتزحم. الـ Form Request class بيجمع: الـ authorization، الـ rules، الرسايل، وتجهيز الـ input. والـ controller بياخده type-hint فبيتنفذ **قبل** ما الـ method تبدأ.",
        "As rules grow, controllers get cluttered. A Form Request class bundles authorization, rules, messages and input preparation. The controller type-hints it so it runs **before** the method body."),
      code('bash', `php artisan make:request UpdatePostRequest`),
      code('php', `
        <?php
        namespace App\\Http\\Requests;

        use Illuminate\\Foundation\\Http\\FormRequest;
        use Illuminate\\Support\\Str;
        use Illuminate\\Validation\\Rule;

        class UpdatePostRequest extends FormRequest
        {
            public function authorize(): bool
            {
                return $this->user()->can('update', $this->route('post'));
            }

            protected function prepareForValidation(): void
            {
                $this->merge(['slug' => Str::slug($this->slug ?? $this->title ?? '')]);
            }

            public function rules(): array
            {
                return [
                    'title' => ['sometimes', 'string', 'max:200'],
                    'slug'  => ['sometimes', Rule::unique('posts')->ignore($this->route('post'))],
                    'body'  => ['sometimes', 'string'],
                    'status' => ['sometimes', Rule::enum(PostStatus::class)],
                ];
            }

            public function messages(): array
            {
                return ['slug.unique' => __('This URL is already used by another post.')];
            }

            public function after(): array
            {
                return [function ($validator) {
                    if ($this->status === 'published' && blank($this->route('post')->body) && blank($this->body)) {
                        $validator->errors()->add('body', 'Cannot publish an empty post.');
                    }
                }];
            }
        }

        // controller
        public function update(UpdatePostRequest $request, Post $post)
        {
            $post->update($request->validated());
            return new PostResource($post);
        }
      `, {
        notes: [
          [10, "`authorize` بيرجع false → 403 أوتوماتيك قبل الـ validation.", "`authorize` returning false → automatic 403 before validation."],
          [15, "`prepareForValidation` بينضف/يجهز الـ input قبل الـ rules.", "`prepareForValidation` normalises input before rules run."],
          [24, "`ignore` عشان الـ post الحالي ما يتعدش duplicate لنفسه.", "`ignore` so the current post is not a duplicate of itself."],
          [34, "`after` للـ checks اللي محتاجة أكتر من حقل أو الـ DB.", "`after` for checks needing several fields or the DB."],
        ],
      }),
      diagram(`
        sequenceDiagram
          participant C as Client
          participant R as Router
          participant F as FormRequest
          participant Ctl as Controller
          C->>R: PATCH /api/v1/posts/5
          R->>F: resolve from container
          F->>F: authorize
          alt not allowed
            F-->>C: 403
          end
          F->>F: prepareForValidation, rules, after
          alt invalid
            F-->>C: 422 errors
          end
          F->>Ctl: update request, post
          Ctl-->>C: 200 PostResource
      `, t("الـ Form Request بيشتغل قبل الـ controller", "The Form Request runs before the controller")),
    ]),
    sec('custom', t("Custom Rules", "Custom rules"), [
      code('php', `
        <?php
        // php artisan make:rule EgyptianPhone
        namespace App\\Rules;

        use Closure;
        use Illuminate\\Contracts\\Validation\\ValidationRule;

        class EgyptianPhone implements ValidationRule
        {
            public function validate(string $attribute, mixed $value, Closure $fail): void
            {
                if (! preg_match('/^01[0125][0-9]{8}$/', (string) $value)) {
                    $fail('The :attribute must be a valid Egyptian mobile number.');
                }
            }
        }

        // usage
        'phone' => ['required', new EgyptianPhone],
      `, { notes: [[12, "رقم موبايل مصري: 010/011/012/015 + 8 أرقام.", "Egyptian mobile: 010/011/012/015 + 8 digits."]] }),
      tip("للـ validation برا الـ HTTP (مثلاً في command أو import CSV) استخدم `Validator::make($data, $rules)` و `$validator->fails()` أو `->validate()`.",
        "For validation outside HTTP (a command or CSV import), use `Validator::make($data, $rules)` with `$validator->fails()` or `->validate()`."),
    ]),
    sec('errors', t("الـ Exception Handling", "Exception handling"), [
      version("في **Laravel 11+** `app/Exceptions/Handler.php` اتشال. كل الـ configuration في `withExceptions()` جوه `bootstrap/app.php`.",
        "In **Laravel 11+** `app/Exceptions/Handler.php` is gone. Configuration lives in `withExceptions()` inside `bootstrap/app.php`."),
      code('php', `
        <?php
        // bootstrap/app.php
        ->withExceptions(function (Exceptions $exceptions) {
            // always JSON for /api/*
            $exceptions->shouldRenderJsonWhen(fn (Request $r) => $r->is('api/*') || $r->expectsJson());

            // domain exception → clean API error
            $exceptions->render(function (OutOfStockException $e, Request $request) {
                return response()->json([
                    'message' => $e->getMessage(),
                    'code'    => 'OUT_OF_STOCK',
                    'product_id' => $e->productId,
                ], 409);
            });

            // hide model names in 404s
            $exceptions->render(function (NotFoundHttpException $e, Request $request) {
                if ($request->is('api/*')) {
                    return response()->json(['message' => 'Resource not found.', 'code' => 'NOT_FOUND'], 404);
                }
            });

            $exceptions->report(function (PaymentGatewayException $e) {
                // send to Sentry / Slack with context
            })->stop();

            $exceptions->dontReport([OutOfStockException::class]);
            $exceptions->throttle(fn (Throwable $e) => Limit::perMinute(100));
        })
      `, {
        notes: [
          [5, "أي route تحت `api/` بيرجع JSON حتى لو الـ client نسي الـ Accept header.", "Any `api/` route returns JSON even if the client forgot the Accept header."],
          [8, "الـ type-hint بيحدد الـ exception اللي الـ closure بيتعامل معاها.", "The type-hint selects which exception the closure handles."],
          [17, "`ModelNotFoundException` بيتحول لـ `NotFoundHttpException` قبل الرندر.", "`ModelNotFoundException` is converted to `NotFoundHttpException` before rendering."],
          [28, "`throttle` بيمنع الـ logs تغرق لو exception اتكررت آلاف المرات.", "`throttle` keeps logs from flooding when an exception repeats thousands of times."],
        ],
      }),
      code('php', `
        <?php
        // a self-rendering exception
        class OutOfStockException extends \\RuntimeException
        {
            public function __construct(public readonly int $productId)
            {
                parent::__construct("Product #$productId is out of stock.");
            }
        }
      `),
      table(
        ['Exception', 'Status', t("بيحصل لما", "Raised when")],
        ['ValidationException', '422', t("الـ validation فشل", "Validation fails")],
        ['AuthenticationException', '401', t("مش logged in", "Not authenticated")],
        ['AuthorizationException', '403', t("policy/gate رفض", "A policy/gate denies")],
        ['ModelNotFoundException', '404', t("`findOrFail` أو route binding", "`findOrFail` or route binding")],
        ['ThrottleRequestsException', '429', t("rate limit", "Rate limit hit")],
        ['HttpException (abort)', t("أي كود", "Any code"), "`abort(409)`"],
      ),
      warn("في production خلي `APP_DEBUG=false`. لو true، أي exception بتطلع stack trace فيها مسارات و queries وأحياناً secrets من الـ env.",
        "In production keep `APP_DEBUG=false`. When true, any exception exposes a stack trace with paths, queries and sometimes env secrets."),
      mistake("تستخدم `$request->all()` بعد الـ validation. استخدم `$request->validated()` أو `$request->safe()->only([...])` عشان ما يدخلش حقل ما اتعملوش validate.",
        "Using `$request->all()` after validation. Use `$request->validated()` or `$request->safe()->only([...])` so no unvalidated field slips through."),
      best("Form Request لكل action بيكتب (Store/Update)، رسايل مترجمة في `lang/ar/validation.php`، وشكل error موحد فيه `message` و `code` ثابت الـ client يقدر يعمل عليه logic.",
        "One Form Request per writing action (Store/Update), translated messages in `lang/ar/validation.php`, and a uniform error shape with `message` and a stable `code` that clients can branch on."),
    ]),
  ],
  quiz: [
    { q: t("`authorize()` في Form Request رجعت false. الـ status؟", "A Form Request's `authorize()` returns false. Status?"),
      options: [t("401", "401"), t("403", "403"), t("422", "422"), t("500", "500")],
      answer: 1, explanation: t("AuthorizationException → 403، وبيحصل قبل الـ rules.", "AuthorizationException → 403, before the rules run."), difficulty: 'beginner' },
    { q: t("في PATCH عايز تعمل validate للـ title بس لو اتبعت. أنهي rule؟", "On PATCH, validate title only if sent. Which rule?"),
      options: [t("nullable", "nullable"), t("sometimes", "sometimes"), t("present", "present"), t("bail", "bail")],
      answer: 1, explanation: t("`sometimes` بيتخطى كل الـ rules لو الحقل مش موجود.", "`sometimes` skips all rules when the field is absent."), difficulty: 'intermediate' },
    { q: t("فين بتسجل custom exception rendering في Laravel 12؟", "Where do you register custom exception rendering in Laravel 12?"),
      options: [t("app/Exceptions/Handler.php", "app/Exceptions/Handler.php"), t("`withExceptions()` في bootstrap/app.php", "`withExceptions()` in bootstrap/app.php"), t("config/app.php", "config/app.php"), t("middleware", "middleware")],
      answer: 1, explanation: t("الـ Handler اتشال في الـ slim skeleton.", "The Handler was removed in the slim skeleton."), difficulty: 'intermediate' },
    { q: t("`Rule::unique('users','email')->ignore($user->id)` بتستخدمها فين؟", "Where do you use `Rule::unique('users','email')->ignore($user->id)`?"),
      options: [t("في التسجيل", "On registration"), t("في تعديل البروفايل", "On profile update"), t("في الـ login", "On login"), t("في الحذف", "On delete")],
      answer: 1, explanation: t("عشان المستخدم يقدر يحفظ نفس الـ email بتاعه من غير ما يتقال duplicate.", "So users can save their own email without a duplicate error."), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t("Form Request لطلب شحن", "A shipping-order Form Request"), difficulty: 'intermediate',
      requirements: [
        t("`items` array من 1 لـ 20 عنصر، كل عنصر فيه `product_id` موجود و `qty` من 1 لـ 10", "`items` array with 1–20 entries, each with an existing `product_id` and `qty` 1–10"),
        t("`delivery_type` يا `pickup` يا `delivery`؛ لو delivery يبقى `address` و `phone` (مصري) مطلوبين", "`delivery_type` is `pickup` or `delivery`; when delivery, `address` and an Egyptian `phone` are required"),
        t("في `after` اتأكد إن مفيش منتج مكرر في الـ items", "In `after`, ensure no product is duplicated across items"),
      ],
      solution: { lang: 'php', code: `<?php
class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1', 'max:20'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.qty' => ['required', 'integer', 'between:1,10'],
            'delivery_type' => ['required', Rule::in(['pickup', 'delivery'])],
            'address' => ['required_if:delivery_type,delivery', 'nullable', 'string', 'max:500'],
            'phone' => ['required_if:delivery_type,delivery', 'nullable', new EgyptianPhone],
        ];
    }

    public function after(): array
    {
        return [function ($validator) {
            $ids = collect($this->input('items', []))->pluck('product_id');
            if ($ids->count() !== $ids->unique()->count()) {
                $validator->errors()->add('items', 'Each product may appear only once.');
            }
        }];
    }
}` },
      explanation: t("`required_if` للشرط بين الحقول، و `items.*.x` للـ nested arrays. ممكن كمان تستخدم `distinct` على `items.*.product_id` بدل الـ after hook.", "`required_if` handles cross-field conditions and `items.*.x` nested arrays. You could also use `distinct` on `items.*.product_id` instead of the after hook."),
    },
  ],
  interview: [
    { q: t("إيه مميزات Form Requests؟", "What are the benefits of Form Requests?"),
      a: t("بتفصل الـ validation والـ authorization عن الـ controller، بتتنفذ قبل الـ action، reusable وسهلة في الـ testing، فيها hooks (`prepareForValidation`, `after`, `passedValidation`)، و `validated()`/`safe()` بيضمنوا إن البيانات المتحققة بس اللي بتوصل للـ model.",
        "They separate validation and authorization from the controller, run before the action, are reusable and testable, offer hooks (`prepareForValidation`, `after`, `passedValidation`), and `validated()`/`safe()` ensure only checked data reaches the model."),
      level: 'junior', kind: 'concept' },
    { q: t("إزاي توحد شكل الأخطاء في API كبير؟", "How do you standardise error shapes in a large API?"),
      a: t("في `withExceptions`: `shouldRenderJsonWhen` لكل `api/*`، render لكل domain exception بـ `code` ثابت، override للـ 404/401/403/429 عشان ما يطلعش أسماء models، وممكن تعتمد RFC 9457 (problem+json). ومعاها logging بـ context و `APP_DEBUG=false`.",
        "In `withExceptions`: `shouldRenderJsonWhen` for all `api/*`, a renderer per domain exception with a stable `code`, overrides for 404/401/403/429 to avoid leaking model names, optionally RFC 9457 (problem+json), plus contextual logging and `APP_DEBUG=false`."),
      level: 'mid', kind: 'system-design' },
  ],
  related: ['laravel-api-resources', 'laravel-api-design', 'laravel-security', 'laravel-controllers-middleware'],
  realWorld: [
    t("checkout forms فيها nested items و conditional address", "Checkout forms with nested items and conditional addresses"),
    t("error codes ثابتة بيستخدمها تطبيق الموبايل يعرض رسالة مترجمة", "Stable error codes that a mobile app maps to translated messages"),
  ],
};

const apiDesign: Lesson = {
  id: 'laravel-api-design',
  title: t("Filtering و Sorting و Versioning و Rate Limiting و Documentation", "Filtering, Sorting, Versioning, Rate Limiting and Documentation"),
  summary: t("إزاي تبني API احترافي: filters و sorting آمنين بـ whitelist، استراتيجيات الـ versioning، الـ rate limiting بـ `RateLimiter`، والـ documentation الأوتوماتيك.", "Building a professional API: safe whitelisted filters and sorting, versioning strategies, rate limiting with `RateLimiter`, and automatic documentation."),
  difficulty: 'advanced',
  minutes: 20,
  group: G,
  prerequisites: ['laravel-api-resources', 'laravel-validation'],
  objectives: [
    t("تبني filtering و sorting من الـ query string من غير ما تفتح ثغرات", "Build query-string filtering and sorting without opening holes"),
    t("تختار استراتيجية versioning وتنظم الكود حواليها", "Choose a versioning strategy and organise code around it"),
    t("تعرّف rate limiters مختلفة حسب المستخدم والـ endpoint", "Define different rate limiters per user and endpoint"),
    t("توثّق الـ API بـ OpenAPI أوتوماتيك", "Document the API automatically with OpenAPI"),
  ],
  sections: [
    sec('filtering', t("الـ Filtering والـ Sorting", "Filtering and sorting"), [
      p("الـ client عايز `GET /api/v1/products?filter[category]=phones&filter[price_max]=20000&sort=-price&include=brand`. الخطر: لو مرّرت أسماء الأعمدة من الـ URL مباشرة لـ `orderBy` ممكن حد يرتب بعمود حساس أو يكسر الـ query. الحل: **whitelist**.",
        "The client wants `GET /api/v1/products?filter[category]=phones&filter[price_max]=20000&sort=-price&include=brand`. The danger: passing column names from the URL straight into `orderBy` lets someone sort by sensitive columns or break the query. The fix: a **whitelist**."),
      code('php', `
        <?php
        class ProductIndexRequest extends FormRequest
        {
            public function rules(): array
            {
                return [
                    'filter.category'  => ['sometimes', 'string', 'exists:categories,slug'],
                    'filter.price_min' => ['sometimes', 'integer', 'min:0'],
                    'filter.price_max' => ['sometimes', 'integer', 'gte:filter.price_min'],
                    'filter.q'         => ['sometimes', 'string', 'max:100'],
                    'sort'             => ['sometimes', Rule::in(['price', '-price', 'created_at', '-created_at', 'name'])],
                    'include'          => ['sometimes', 'string'],
                    'per_page'         => ['sometimes', 'integer', 'between:1,100'],
                ];
            }
        }

        class ProductController extends Controller
        {
            private const INCLUDES = ['brand', 'images'];

            public function index(ProductIndexRequest $request)
            {
                $f = $request->validated('filter', []);
                [$column, $dir] = $this->parseSort($request->validated('sort', '-created_at'));
                $includes = array_intersect(explode(',', (string) $request->validated('include')), self::INCLUDES);

                $products = Product::query()
                    ->when($f['category'] ?? null, fn ($q, $slug) => $q->whereRelation('category', 'slug', $slug))
                    ->when($f['price_min'] ?? null, fn ($q, $v) => $q->where('price_cents', '>=', $v * 100))
                    ->when($f['price_max'] ?? null, fn ($q, $v) => $q->where('price_cents', '<=', $v * 100))
                    ->when($f['q'] ?? null, fn ($q, $s) => $q->whereFullText(['name', 'description'], $s))
                    ->with($includes)
                    ->orderBy($column === 'price' ? 'price_cents' : $column, $dir)
                    ->paginate($request->integer('per_page', 20))
                    ->withQueryString();

                return ProductResource::collection($products);
            }

            private function parseSort(string $sort): array
            {
                return str_starts_with($sort, '-') ? [substr($sort, 1), 'desc'] : [$sort, 'asc'];
            }
        }
      `, {
        notes: [
          [11, "الـ sort مقصور على قيم معروفة — الـ `-` معناها desc (JSON:API convention).", "Sort is restricted to known values — `-` means desc (the JSON:API convention)."],
          [25, "`array_intersect` بيمنع `include=password_resets` أو أي relation مش مسموحة.", "`array_intersect` blocks `include=password_resets` or any disallowed relation."],
          [31, "full-text search بيستخدم الـ fullText index بدل `like '%x%'`.", "Full-text search uses the fullText index instead of `like '%x%'`."],
          [35, "`withQueryString` بيحافظ على الـ filters في روابط الصفحات.", "`withQueryString` keeps filters in pagination links."],
        ],
      }),
      tip("لو الـ API كبير، الباكدج `spatie/laravel-query-builder` بيعمل نفس الفكرة بـ `allowedFilters`, `allowedSorts`, `allowedIncludes` جاهزة.",
        "For a large API, `spatie/laravel-query-builder` provides the same idea with ready-made `allowedFilters`, `allowedSorts`, `allowedIncludes`."),
    ]),
    sec('versioning', t("الـ Versioning", "Versioning"), [
      table(
        [t("الاستراتيجية", "Strategy"), t("مثال", "Example"), t("مميزات", "Pros"), t("عيوب", "Cons")],
        [t("في الـ URL", "URL path"), '/api/v1/posts', t("واضحة وسهلة في الـ cache والـ logs", "Obvious, cache- and log-friendly"), t("الـ URL بيتغير", "URLs change")],
        [t("في header", "Header"), 'Accept: application/vnd.app.v2+json', t("URLs ثابتة", "Stable URLs"), t("أصعب في الـ debugging والـ browser", "Harder to debug and use in a browser")],
        [t("query param", "Query param"), '?version=2', t("سهل", "Easy"), t("بيتلخبط مع الـ caching", "Messes with caching")],
      ),
      code('php', `
        <?php
        // routes/api.php — URL versioning, separate controllers and resources per version
        Route::prefix('v1')->name('v1.')->group(base_path('routes/api_v1.php'));
        Route::prefix('v2')->name('v2.')->group(base_path('routes/api_v2.php'));

        // app/Http/Controllers/Api/V1/PostController.php
        // app/Http/Controllers/Api/V2/PostController.php   (extends V1 and overrides what changed)
        // app/Http/Resources/V2/PostResource.php            (new JSON shape)

        // Deprecation headers on v1
        Route::prefix('v1')->middleware(function ($request, $next) {
            return $next($request)
                ->header('Deprecation', 'true')
                ->header('Sunset', 'Sat, 31 Oct 2027 23:59:59 GMT')
                ->header('Link', '<https://api.example.com/api/v2>; rel="successor-version"');
        });
      `, { notes: [[10, "الـ `Sunset` header (RFC 8594) بيقول للـ clients إمتى الـ version هتقفل.", "The `Sunset` header (RFC 8594) tells clients when the version shuts down."]] }),
      best("ما تعملش version جديد لكل تغيير. الإضافات (حقل جديد، endpoint جديد) backward compatible. الـ version الجديد بس للـ breaking changes: حذف حقل، تغيير نوعه، تغيير معنى.",
        "Do not create a new version for every change. Additions (a new field or endpoint) are backward compatible. A new version is only for breaking changes: removing a field, changing its type or meaning."),
    ]),
    sec('rate-limiting', t("الـ Rate Limiting", "Rate limiting"), [
      p("الـ rate limiting بيحمي الـ API من الإساءة (brute force، scraping) ومن إن client واحد يقع السيستم. Laravel بيستخدم الـ cache (يفضل Redis) يعد الـ requests لكل key في نافذة زمنية.",
        "Rate limiting protects the API from abuse (brute force, scraping) and from one client taking the system down. Laravel uses the cache (Redis preferred) to count requests per key within a time window."),
      code('php', `
        <?php
        // AppServiceProvider::boot()
        use Illuminate\\Cache\\RateLimiting\\Limit;
        use Illuminate\\Support\\Facades\\RateLimiter;

        RateLimiter::for('api', function (Request $request) {
            return $request->user()
                ? Limit::perMinute($request->user()->isPremium() ? 600 : 120)->by($request->user()->id)
                : Limit::perMinute(30)->by($request->ip());
        });

        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(5)->by(strtolower($request->input('email')).'|'.$request->ip()),
            Limit::perHour(100)->by($request->ip()),
        ]);

        RateLimiter::for('exports', fn (Request $request) =>
            Limit::perDay(10)->by($request->user()->id)->response(fn () => response()->json(['message' => 'Daily export limit reached.', 'code' => 'EXPORT_LIMIT'], 429))
        );

        // routes
        Route::middleware(['auth:sanctum', 'throttle:api'])->group(/* ... */);
        Route::post('/login', LoginController::class)->middleware('throttle:login');
        Route::post('/exports', ExportController::class)->middleware('throttle:exports');
      `, {
        notes: [
          [8, "limit مختلف حسب الخطة، والـ key هو الـ user id.", "A different limit per plan, keyed by user id."],
          [13, "limits متعددة: 5/دقيقة لكل email+ip ضد brute force، و100/ساعة لكل IP.", "Multiple limits: 5/min per email+ip against brute force, 100/hour per IP."],
        ],
        output: `
          HTTP/1.1 429 Too Many Requests
          X-RateLimit-Limit: 120
          X-RateLimit-Remaining: 0
          Retry-After: 37
        `,
      }),
      warn("لو عندك أكتر من server، لازم الـ cache driver يكون مشترك (Redis/Memcached/database). الـ `file` أو `array` driver هيخلي كل server يعد لوحده فالـ limit يتضرب في عدد السيرفرات.",
        "With multiple servers the cache driver must be shared (Redis/Memcached/database). The `file` or `array` driver makes each server count independently, multiplying the limit by the server count."),
    ]),
    sec('docs', t("الـ Documentation", "Documentation"), [
      p("API من غير documentation زي محل من غير يافطة. الأفضل إن الـ docs تتولد من الكود عشان ما تبقاش قديمة. أشهر الأدوات: **Scramble** (بيقرا الـ Form Requests والـ Resources ويطلع OpenAPI من غير annotations) و **Scribe**.",
        "An API without docs is a shop without a sign. Prefer docs generated from code so they never go stale. Popular tools: **Scramble** (reads Form Requests and Resources to produce OpenAPI without annotations) and **Scribe**."),
      code('bash', `
        composer require dedoc/scramble
        # visit /docs/api  → Stoplight Elements UI
        # /docs/api.json   → OpenAPI 3.1 spec for Postman / client generators
      `),
      code('php', `
        <?php
        /**
         * List products.
         *
         * Supports filtering by category and price, sorting and includes.
         * @response AnonymousResourceCollection<LengthAwarePaginator<ProductResource>>
         */
        public function index(ProductIndexRequest $request) { /* ... */ }
      `, { notes: [[3, "الـ PHPDoc بيظهر كوصف للـ endpoint في الـ docs.", "The PHPDoc becomes the endpoint description in the docs."]] }),
      ul(
        ["وثّق: الـ auth، شكل الأخطاء وكل `code`، الـ rate limits، الـ pagination، والـ versioning policy.", "Document: auth, error shape and every `code`, rate limits, pagination and versioning policy."],
        ["اعمل الـ spec جزء من الـ CI: لو حصل breaking change في الـ OpenAPI diff الـ build يفشل.", "Make the spec part of CI: fail the build on a breaking change in the OpenAPI diff."],
        ["ولّد SDK للـ frontend (TypeScript) من الـ spec بدل ما تكتب types بإيدك.", "Generate a frontend SDK (TypeScript) from the spec instead of handwriting types."],
      ),
      mistake("ترتب بـ `orderBy($request->sort)` مباشرة. ده بيسمح بترتيب بأعمدة خاصة (تقدر تعرف ترتيب الـ password hashes!) وبيفتح باب للأخطاء. دايماً whitelist.",
        "Sorting with `orderBy($request->sort)` directly. It allows ordering by private columns (leaking the ordering of password hashes!) and invites errors. Always whitelist."),
    ]),
  ],
  quiz: [
    { q: t("ليه نعمل whitelist لقيم `sort`؟", "Why whitelist `sort` values?"),
      options: [t("للسرعة", "Speed"), t("عشان ما يترتبش بأعمدة حساسة أو غير موجودة", "To prevent sorting by sensitive or non-existent columns"), t("Laravel بيطلب كده", "Laravel requires it"), t("للـ caching", "Caching")],
      answer: 1, explanation: t("الترتيب بعمود حساس بيسرب معلومات، وعمود غلط بيعمل 500.", "Sorting by a sensitive column leaks information and a bad column causes a 500."), difficulty: 'intermediate' },
    { q: t("إمتى تعمل v2؟", "When do you create v2?"),
      options: [t("لما تضيف حقل", "When adding a field"), t("لما تضيف endpoint", "When adding an endpoint"), t("لما تشيل أو تغير نوع حقل", "When removing a field or changing its type"), t("كل release", "Every release")],
      answer: 2, explanation: t("الـ breaking changes بس هي اللي محتاجة version جديد.", "Only breaking changes need a new version."), difficulty: 'intermediate' },
    { q: t("3 servers و الـ cache driver `file` و limit 60/دقيقة. الـ limit الفعلي؟", "3 servers, `file` cache driver and a 60/min limit. Effective limit?"),
      options: [t("60", "60"), t("لحد 180", "Up to 180"), t("20", "20"), t("مفيش limit", "No limit")],
      answer: 1, explanation: t("كل server بيعد لوحده.", "Each server counts independently."), difficulty: 'advanced' },
  ],
  exercises: [
    {
      title: t("Rate limiter لـ OTP", "An OTP rate limiter"), difficulty: 'intermediate',
      requirements: [
        t("endpoint `POST /api/v1/otp` يبعت كود SMS", "Endpoint `POST /api/v1/otp` sending an SMS code"),
        t("3 مرات كل 10 دقايق لكل رقم، و 20 في الساعة لكل IP", "3 per 10 minutes per phone number and 20 per hour per IP"),
        t("الرد 429 فيه `retry_after` بالثواني", "The 429 response includes `retry_after` in seconds"),
      ],
      solution: { lang: 'php', code: `<?php
RateLimiter::for('otp', function (Request $request) {
    $phone = preg_replace('/\\D/', '', (string) $request->input('phone'));

    return [
        Limit::perMinutes(10, 3)->by('otp:phone:'.$phone)
            ->response(fn (Request $r, array $headers) => response()->json([
                'message' => 'Too many codes requested for this number.',
                'code' => 'OTP_THROTTLED',
                'retry_after' => (int) $headers['Retry-After'],
            ], 429, $headers)),
        Limit::perHour(20)->by('otp:ip:'.$request->ip()),
    ];
});

Route::post('/otp', SendOtpController::class)->middleware('throttle:otp');` },
      explanation: t("الـ key بالرقم بيمنع إغراق رقم واحد بالـ SMS (وتكلفة عليك)، والـ key بالـ IP بيمنع حد يجرب أرقام كتير. الـ `$headers` فيها `Retry-After` جاهز.", "The phone key stops SMS bombing one number (and your costs); the IP key stops one attacker cycling through numbers. `$headers` already contains `Retry-After`."),
    },
  ],
  interview: [
    { q: t("صمّم filtering لـ API منتجات فيه 2 مليون منتج.", "Design filtering for a 2-million-product API."),
      a: t("Form Request بـ whitelist للـ filters والـ sort والـ includes، `when()` لكل filter، composite indexes على الأعمدة الشائعة (category_id, price_cents)، full-text أو Scout/Meilisearch للبحث النصي، cursor pagination، cap للـ per_page، eager loading للـ includes المسموحة، و cache قصير لنتائج الـ filters الشائعة.",
        "A Form Request whitelisting filters, sorts and includes; `when()` per filter; composite indexes on common columns (category_id, price_cents); full-text or Scout/Meilisearch for text search; cursor pagination; a per_page cap; eager loading for allowed includes; and short-lived caching for popular filter combos."),
      level: 'advanced', kind: 'system-design' },
    { q: t("URL versioning ولا header versioning؟", "URL or header versioning?"),
      a: t("URL أبسط وأوضح (logs، caching، browser) وده اختيار معظم الـ public APIs. الـ header أنضف نظرياً (الـ resource ليه URL واحد) بس أصعب في الـ debugging. المهم: policy واضحة للـ deprecation و Sunset headers.",
        "URL versioning is simpler and more visible (logs, caching, browser) and is what most public APIs choose. Header versioning is purer (one URL per resource) but harder to debug. What matters is a clear deprecation policy with Sunset headers."),
      level: 'mid', kind: 'concept' },
  ],
  related: ['laravel-api-resources', 'laravel-validation', 'laravel-sanctum-passport', 'laravel-security', 'api-design'],
  realWorld: [
    t("كتالوج منتجات فيه filters و sort و includes لتطبيق موبايل", "A product catalogue with filters, sorting and includes for a mobile app"),
    t("plans مدفوعة بـ rate limits مختلفة", "Paid plans with different rate limits"),
    t("OpenAPI spec بيولد TypeScript client للـ frontend", "An OpenAPI spec generating a TypeScript client for the frontend"),
  ],
};

const lessons: Lesson[] = [resources, validation, apiDesign];
export default lessons;
