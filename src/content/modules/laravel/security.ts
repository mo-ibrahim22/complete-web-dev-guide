import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الأمان', 'Security');

const security: Lesson = {
  id: 'laravel-security',
  title: t("أمان تطبيقات Laravel: من CSRF لحد OWASP Top 10", "Securing Laravel Applications: From CSRF to the OWASP Top 10"),
  summary: t("إزاي Laravel بيحميك من CSRF و XSS و SQL injection و mass assignment، وفين الحماية دي بتقف وانت لازم تكمّل: رفع الملفات، الـ CORS، الـ rate limiting، الـ secrets، و OWASP Top 10.", "How Laravel protects you from CSRF, XSS, SQL injection and mass assignment, where that protection stops and you must take over: uploads, CORS, rate limiting, secrets and the OWASP Top 10."),
  difficulty: 'advanced',
  minutes: 25,
  group: G,
  prerequisites: ['laravel-validation', 'laravel-authentication', 'laravel-authorization'],
  objectives: [
    t("تفهم الحماية اللي Laravel بيديهالك by default وحدودها", "Understand the protection Laravel gives you by default and its limits"),
    t("تمنع CSRF و XSS و SQL injection و mass assignment في الحالات اللي الـ framework مش بيغطيها", "Prevent CSRF, XSS, SQL injection and mass assignment in the cases the framework does not cover"),
    t("تأمّن رفع الملفات والـ CORS والـ rate limiting", "Secure file uploads, CORS and rate limiting"),
    t("تدير الـ secrets صح وتعرف تطابق OWASP Top 10 على مشروع Laravel", "Manage secrets correctly and map the OWASP Top 10 onto a Laravel project"),
  ],
  sections: [
    sec('mindset', t("الـ framework بيحميك… لحد نقطة معينة", "The framework protects you… up to a point"), [
      p("بص، Laravel من أأمن الـ frameworks اللي ممكن تشتغل بيها: Blade بيعمل escape تلقائي، Eloquent بيستخدم prepared statements، فيه CSRF middleware، والـ passwords بتتعمل hash بـ bcrypt/argon2. بس كل حماية من دول ليها **باب خلفي** بيتفتح لما انت تكتبه: `{!! !!}`، `DB::raw`، `$guarded = []`، `withoutMiddleware`. الدرس ده عن الأبواب دي.",
        "Laravel is one of the safest frameworks to work with: Blade escapes output automatically, Eloquent uses prepared statements, there is CSRF middleware, and passwords are hashed with bcrypt/argon2. But every one of those protections has a **back door** that opens when you write it: `{!! !!}`, `DB::raw`, `$guarded = []`, `withoutMiddleware`. This lesson is about those doors."),
      diagram(t(`
        flowchart LR
          R["Request"] --> TLS["HTTPS / HSTS"]
          TLS --> RL["Rate limiter"]
          RL --> CSRF["CSRF / CORS"]
          CSRF --> AUTH["Authentication"]
          AUTH --> AUTHZ["Authorization: Policies"]
          AUTHZ --> VAL["Validation: Form Request"]
          VAL --> DB["Eloquent: bindings"]
          DB --> OUT["Blade escaping / API Resource"]
      `, `
        flowchart LR
          R["Request"] --> TLS["HTTPS / HSTS"]
          TLS --> RL["Rate limiter"]
          RL --> CSRF["CSRF / CORS"]
          CSRF --> AUTH["Authentication"]
          AUTH --> AUTHZ["Authorization: Policies"]
          AUTHZ --> VAL["Validation: Form Request"]
          VAL --> DB["Eloquent: bindings"]
          DB --> OUT["Blade escaping / API Resource"]
      `), t("الـ Defense in depth: كل طبقة بتصطاد اللي فلت من اللي قبلها", "Defense in depth: each layer catches what slipped past the previous one")),
      table(
        [t("التهديد", "Threat"), t("حماية Laravel الافتراضية", "Laravel default"), t("إمتى بتتكسر", "How it breaks")],
        ['CSRF', '`VerifyCsrfToken` / `@csrf`', t("استثناء routes من الـ CSRF أو GET بيغير state", "Excluding routes from CSRF, or a GET that changes state")],
        ['XSS', t("`{{ }}` بيعمل escape", "`{{ }}` escapes"), t("`{!! !!}`، `v-html`، attributes من غير quotes", "`{!! !!}`, `v-html`, unquoted attributes")],
        ['SQL injection', t("bindings في Eloquent/Query Builder", "Bindings in Eloquent/Query Builder"), t("`DB::raw`، `whereRaw` بـ string concatenation، `orderBy` من الـ input", "`DB::raw`, `whereRaw` with concatenation, `orderBy` from input")],
        ['Mass assignment', '`$fillable`', t("`$guarded = []` + `$request->all()`", "`$guarded = []` + `$request->all()`")],
        ['Broken access control', t("Policies/Gates (لازم تستخدمها)", "Policies/Gates (you must use them)"), t("نسيان `authorize` / IDOR", "Forgetting `authorize` / IDOR")],
      ),
    ]),
    sec('csrf', t("CSRF: ليه الـ session cookie لوحدها خطر", "CSRF: why a session cookie alone is dangerous"), [
      p("الـ CSRF بيحصل لما موقع شرير يخلي المتصفح بتاعك يبعت request لموقعك وانت عامل login — المتصفح بيبعت الـ cookie تلقائي. Laravel بيحط token سري في الـ session، وكل POST/PUT/PATCH/DELETE لازم يرجع نفس الـ token (في hidden field أو header `X-CSRF-TOKEN`/`X-XSRF-TOKEN`). الموقع الشرير مش قادر يقرأ الـ token ده بسبب الـ Same-Origin Policy.",
        "CSRF happens when an evil site makes your browser send a request to your site while you are logged in — the browser attaches the cookie automatically. Laravel stores a secret token in the session, and every POST/PUT/PATCH/DELETE must echo that token (as a hidden field or an `X-CSRF-TOKEN`/`X-XSRF-TOKEN` header). The evil site cannot read the token because of the Same-Origin Policy."),
      code('blade', `
        <form method="POST" action="/profile">
            @csrf
            @method('PUT')
            <input name="name" value="{{ old('name', $user->name) }}">
            <button>Save</button>
        </form>
      `, { notes: [
        [2, "بيطلع `<input type=\"hidden\" name=\"_token\" ...>`.", "Renders `<input type=\"hidden\" name=\"_token\" ...>`."],
        [3, "الـ HTML forms مش بتدعم PUT، فبنعمل method spoofing.", "HTML forms do not support PUT, so we spoof the method."],
      ] }),
      code('php', `
        <?php
        // bootstrap/app.php (Laravel 11+)
        ->withMiddleware(function (Middleware $middleware) {
            // Only for third-party webhooks that sign their payload themselves
            $middleware->validateCsrfTokens(except: [
                'webhooks/stripe',
            ]);
        })
      `, { notes: [[5, "الاستثناء مقبول بس لما يكون فيه آلية تحقق تانية (توقيع الـ webhook).", "An exception is acceptable only when another verification mechanism exists (the webhook signature)."]] }),
      version("Laravel 11+: الـ middleware اتنقل من `app/Http/Kernel.php` لـ `bootstrap/app.php`، والاستثناءات بتتعمل بـ `validateCsrfTokens(except: [...])`.",
        "Laravel 11+: middleware moved from `app/Http/Kernel.php` to `bootstrap/app.php`; exclusions use `validateCsrfTokens(except: [...])`."),
      warn("أي GET route بيغير data (`/posts/5/delete`) بيكسر حماية الـ CSRF كلها لأن الـ middleware مش بيفحص GET. أي تغيير = POST/PUT/PATCH/DELETE.",
        "Any GET route that changes data (`/posts/5/delete`) defeats CSRF protection entirely because the middleware does not check GET. Any mutation = POST/PUT/PATCH/DELETE."),
      info("الـ SPA اللي بتستخدم Sanctum cookie auth محمية بنفس الآلية: بتنادي `/sanctum/csrf-cookie` الأول، وبعدها axios بيبعت `X-XSRF-TOKEN` لوحده. الـ API اللي بتستخدم Bearer tokens مش محتاجة CSRF لأن المتصفح مش بيبعت الـ token تلقائي.",
        "An SPA using Sanctum cookie auth is protected by the same mechanism: it calls `/sanctum/csrf-cookie` first, then axios sends `X-XSRF-TOKEN` automatically. An API using Bearer tokens does not need CSRF because the browser never attaches the token automatically."),
    ]),
    sec('xss', t("XSS: الـ escaping وأماكن هروبه", "XSS: escaping and where it escapes you"), [
      p("`{{ $value }}` بيعدّي على `htmlspecialchars` فـ `<script>` بتبقى نص عادي. المشكلة بتيجي من 4 أماكن: `{!! !!}`، الـ JavaScript context، الـ URLs (`javascript:`)، والـ frontend frameworks لما تستخدم `v-html` أو `dangerouslySetInnerHTML`.",
        "`{{ $value }}` passes through `htmlspecialchars`, so `<script>` becomes plain text. Trouble comes from four places: `{!! !!}`, the JavaScript context, URLs (`javascript:`), and frontend frameworks using `v-html` or `dangerouslySetInnerHTML`."),
      code('blade', `
        {{-- 1. Safe: escaped --}}
        <p>{{ $comment->body }}</p>

        {{-- 2. Dangerous: raw HTML from a user --}}
        <div>{!! $comment->body !!}</div>

        {{-- 3. Safe way to pass data to JS --}}
        <script>
            const user = @json($user->only(['id', 'name']));
        </script>

        {{-- 4. URL context: escaping does NOT stop javascript: URLs --}}
        <a href="{{ $profile->website }}">Website</a>
      `, { notes: [
        [5, "لو لازم تعرض HTML من المستخدم (rich text editor)، نضفه الأول بـ HTML sanitizer زي `mews/purifier` أو `symfony/html-sanitizer`.", "If you must render user HTML (a rich text editor), sanitise it first with an HTML sanitiser such as `mews/purifier` or `symfony/html-sanitizer`."],
        [9, "`@json` بيعمل escape لـ `<`، `>`، `&` و quotes عشان ما حدش يقفل الـ `</script>`.", "`@json` escapes `<`, `>`, `&` and quotes so nobody can close `</script>`."],
        [13, "`javascript:alert(1)` مفيهوش أي حرف بيتعمل له escape. لازم validation بـ `url` + التأكد إن الـ scheme `http`/`https`.", "`javascript:alert(1)` contains nothing to escape. Validate with `url` and ensure the scheme is `http`/`https`."],
      ] }),
      code('php', `
        <?php
        $request->validate([
            'website' => ['nullable', 'url:http,https', 'max:255'],
        ]);
      `, { notes: [[3, "قاعدة `url` بتقبل protocols محددة (Laravel 10+).", "The `url` rule accepts specific protocols (Laravel 10+)."]] }),
      best("أضف Content-Security-Policy header كطبقة تانية: حتى لو XSS فلت، الـ CSP بيمنع تنفيذ inline scripts. ابدأ بـ `Content-Security-Policy-Report-Only` عشان ما تكسرش الموقع.",
        "Add a Content-Security-Policy header as a second layer: even if an XSS slips through, CSP blocks inline scripts. Start with `Content-Security-Policy-Report-Only` so you do not break the site."),
    ]),
    sec('sqli-mass', t("SQL injection و Mass assignment", "SQL injection and mass assignment"), [
      p("Eloquent والـ Query Builder بيبعتوا القيم كـ bindings منفصلة عن الـ SQL، فـ `where('email', $input)` آمن تماماً. الخطر في الـ raw methods والـ identifiers (أسماء الأعمدة) لأن الـ bindings مش بتشتغل على الـ identifiers.",
        "Eloquent and the Query Builder send values as bindings separate from the SQL, so `where('email', $input)` is completely safe. The danger is in raw methods and identifiers (column names), because bindings do not apply to identifiers."),
      code('php', `
        <?php
        // VULNERABLE: string concatenation inside raw SQL
        User::whereRaw("email = '" . $request->email . "'")->first();

        // SAFE: bindings
        User::whereRaw('email = ?', [$request->email])->first();

        // VULNERABLE: column name from input (?sort=id;DROP TABLE users)
        Post::orderBy($request->query('sort'))->get();

        // SAFE: allow-list identifiers
        $sort = in_array($request->query('sort'), ['created_at', 'title', 'views'], true)
            ? $request->query('sort')
            : 'created_at';
        Post::orderBy($sort, $request->query('dir') === 'asc' ? 'asc' : 'desc')->get();
      `, { notes: [
        [3, "أي input جوه string الـ SQL = injection.", "Any input inside the SQL string = injection."],
        [9, "Laravel بيعمل wrap للـ identifiers بس ده مش ضمان كامل — الـ allow-list هو الحل الصح.", "Laravel wraps identifiers, but that is not a full guarantee — an allow-list is the correct fix."],
      ] }),
      p("الـ Mass assignment هو إن المستخدم يبعت field انت ما توقعتوش (`is_admin=1`) و `create($request->all())` يحفظه. الحل طبقتين: `$fillable` في الـ model، والأهم إنك تستخدم `$request->validated()` اللي بيرجع الـ fields اللي عليها rules بس.",
        "Mass assignment is a user sending a field you did not expect (`is_admin=1`) and `create($request->all())` saving it. The fix has two layers: `$fillable` on the model and, more importantly, using `$request->validated()`, which returns only fields that have rules."),
      code('php', `
        <?php
        class User extends Authenticatable
        {
            protected $fillable = ['name', 'email', 'password'];
            // NOT: protected $guarded = [];
        }

        // AppServiceProvider::boot()
        Model::preventSilentlyDiscardingAttributes(! app()->isProduction());

        // Controller
        $user->update($request->validated());           // good
        $user->update($request->all());                 // bad
        $user->forceFill(['is_admin' => true])->save(); // explicit, admin-only code path
      `, { notes: [
        [9, "في الـ development بيرمي exception لو حاولت تملا attribute مش fillable بدل ما يتجاهله بصمت.", "In development it throws when you fill a non-fillable attribute instead of silently ignoring it."],
        [14, "`forceFill` بيتخطى `$fillable` — استخدمه بس في كود انت متحكم فيه بالكامل.", "`forceFill` bypasses `$fillable` — use it only in code you fully control."],
      ] }),
      mistake("`$guarded = []` على كل الـ models \"عشان نرتاح\". يوم ما حد يكتب `$request->all()` بدل `validated()` بتبقى عندك privilege escalation.",
        "`$guarded = []` on every model \"for convenience\". The day someone writes `$request->all()` instead of `validated()` you have a privilege escalation."),
    ]),
    sec('access-auth', t("Broken access control وأمان الـ authentication", "Broken access control and authentication security"), [
      p("رقم 1 في OWASP Top 10 هو Broken Access Control، وأشهر شكل ليه IDOR: `GET /api/invoices/1043` بيرجع فاتورة مستخدم تاني لأن الكود عمل `Invoice::find($id)` من غير ما يتأكد مين صاحبها. الـ route model binding لوحده **مش** authorization.",
        "Number one in the OWASP Top 10 is Broken Access Control, most commonly IDOR: `GET /api/invoices/1043` returns another user's invoice because the code did `Invoice::find($id)` without checking ownership. Route model binding alone is **not** authorization."),
      code('php', `
        <?php
        // Option 1: policy
        public function show(Invoice $invoice)
        {
            Gate::authorize('view', $invoice);
            return new InvoiceResource($invoice);
        }

        // Option 2: scope the query to the owner (404 instead of 403, leaks nothing)
        public function show(Request $request, string $id)
        {
            $invoice = $request->user()->invoices()->findOrFail($id);
            return new InvoiceResource($invoice);
        }

        // Option 3: scoped bindings for nested resources
        Route::get('/teams/{team}/projects/{project}', [ProjectController::class, 'show'])
            ->scopeBindings();
      `, { notes: [
        [5, "`Gate::authorize` بيرمي 403 لو الـ policy رجعت false.", "`Gate::authorize` throws a 403 if the policy returns false."],
        [12, "الـ query نفسه بيضمن الملكية.", "The query itself guarantees ownership."],
        [18, "بيتأكد إن الـ project تابع للـ team فعلاً.", "Ensures the project actually belongs to the team."],
      ] }),
      ul(
        ["**Passwords**: `Hash::make` (bcrypt افتراضي، argon2id متاح) و rule `Password::min(12)->uncompromised()` اللي بيشيك على Have I Been Pwned.", "**Passwords**: `Hash::make` (bcrypt by default, argon2id available) and the `Password::min(12)->uncompromised()` rule that checks Have I Been Pwned."],
        ["**Session fixation**: `$request->session()->regenerate()` بعد الـ login، و `invalidate()` + `regenerateToken()` بعد الـ logout.", "**Session fixation**: `$request->session()->regenerate()` after login, and `invalidate()` + `regenerateToken()` after logout."],
        ["**Cookies**: `SESSION_SECURE_COOKIE=true`، `http_only`، و `same_site=lax` في `config/session.php`.", "**Cookies**: `SESSION_SECURE_COOKIE=true`, `http_only` and `same_site=lax` in `config/session.php`."],
        ["**Tokens**: Sanctum tokens بـ abilities محدودة و `expiration`، واعمل revoke عند تغيير الـ password.", "**Tokens**: Sanctum tokens with narrow abilities and an `expiration`; revoke them on password change."],
        ["**Enumeration**: رسالة واحدة لـ \"إيميل غلط\" و \"باسورد غلط\"، ونفس الرد في forgot password.", "**Enumeration**: one message for \"wrong email\" and \"wrong password\", and the same reply on forgot-password."],
      ),
    ]),
    sec('rate-cors', t("Rate limiting و CORS", "Rate limiting and CORS"), [
      p("الـ rate limiting بيحميك من brute force على الـ login ومن الـ scraping والـ abuse. Laravel بيعرّف limiters بالاسم وبيخزن العدادات في الـ cache (Redis في الـ production عشان يبقى مشترك بين السيرفرات).",
        "Rate limiting protects you against login brute force, scraping and abuse. Laravel defines named limiters and stores counters in the cache (Redis in production so they are shared across servers)."),
      code('php', `
        <?php
        // AppServiceProvider::boot()
        RateLimiter::for('login', function (Request $request) {
            $key = Str::lower($request->input('email')) . '|' . $request->ip();
            return [
                Limit::perMinute(5)->by($key),
                Limit::perMinute(30)->by($request->ip()),
            ];
        });

        RateLimiter::for('api', fn (Request $request) =>
            $request->user()
                ? Limit::perMinute(120)->by($request->user()->id)
                : Limit::perMinute(30)->by($request->ip())
        );

        // routes/api.php
        Route::post('/login', LoginController::class)->middleware('throttle:login');
      `, { notes: [
        [4, "المفتاح بالإيميل + الـ IP: بيوقف تخمين باسورد حساب معين من غير ما يقفل الحساب لكل الناس.", "Keyed by email + IP: stops guessing one account's password without locking the account for everyone."],
        [7, "limit تاني بالـ IP لوحده ضد credential stuffing على إيميلات كتير.", "A second IP-only limit against credential stuffing across many emails."],
      ], output: `HTTP/1.1 429 Too Many Requests
Retry-After: 42
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 0` }),
      p("الـ CORS مش حماية للـ API بتاعك — ده إذن للمتصفح إنه يخلي JavaScript من origin تاني يقرأ الرد. الـ curl والـ Postman مش بيهتموا بيه. اتظبط في `config/cors.php` (اعمله publish بـ `php artisan config:publish cors`).",
        "CORS is not protection for your API — it is permission for the browser to let JavaScript from another origin read the response. curl and Postman ignore it. Configure it in `config/cors.php` (publish it with `php artisan config:publish cors`)."),
      code('php', `
        <?php
        // config/cors.php
        return [
            'paths' => ['api/*', 'sanctum/csrf-cookie'],
            'allowed_methods' => ['*'],
            'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:5173')],
            'allowed_headers' => ['*'],
            'supports_credentials' => true,
            'max_age' => 600,
        ];
      `, { notes: [
        [6, "origin محدد مش `*` — خصوصاً مع credentials (المتصفح أصلاً بيرفض `*` مع credentials).", "A specific origin, not `*` — especially with credentials (browsers reject `*` with credentials anyway)."],
        [8, "لازم `true` لو الـ SPA بتستخدم Sanctum cookies.", "Must be `true` if the SPA uses Sanctum cookies."],
      ] }),
      mistake("تعكس أي `Origin` جاي في الـ request كـ `Access-Control-Allow-Origin` مع `supports_credentials` — ده بيخلي أي موقع يقرأ بيانات المستخدم وهو عامل login.",
        "Reflecting any incoming `Origin` as `Access-Control-Allow-Origin` with `supports_credentials` — that lets any site read a logged-in user's data."),
    ]),
    sec('uploads-secrets', t("رفع الملفات بأمان والـ Secrets", "Secure uploads and secrets"), [
      p("رفع الملفات من أخطر الـ features: ملف `shell.php` متسمي `avatar.jpg`، أو SVG فيه JavaScript، أو ملف 2GB يملا الـ disk. القواعد: validate بالـ MIME الحقيقي، اسم عشوائي، خزّن برا الـ public root أو على S3 private، واعرض بـ signed URLs.",
        "File upload is one of the riskiest features: a `shell.php` renamed to `avatar.jpg`, an SVG containing JavaScript, or a 2GB file filling the disk. The rules: validate the real MIME type, use a random name, store outside the public root or on a private S3 bucket, and serve via signed URLs."),
      code('php', `
        <?php
        $request->validate([
            'avatar' => ['required', File::image()->max(2 * 1024)->dimensions(Rule::dimensions()->maxWidth(4000))],
            'invoice' => ['required', File::types(['pdf'])->max(10 * 1024)],
        ]);

        // hashName() = random name + extension guessed from content, never the client name
        $path = $request->file('invoice')->store("invoices/{$user->id}", 's3');

        // Serve privately for 5 minutes
        $url = Storage::disk('s3')->temporaryUrl($path, now()->addMinutes(5));
      `, { notes: [
        [3, "`File::image()` بيرفض SVG افتراضياً (Laravel 11+) لأنه ممكن يبقى فيه script.", "`File::image()` rejects SVG by default (Laravel 11+) because it can contain scripts."],
        [8, "`store` بيستخدم `hashName()` — ما تستخدمش `getClientOriginalName()` كاسم ملف أبداً (path traversal).", "`store` uses `hashName()` — never use `getClientOriginalName()` as the file name (path traversal)."],
      ] }),
      p("الـ secrets: `.env` ما يدخلش git أبداً، `APP_KEY` بيشفر الـ cookies والـ `encrypted` casts فلو اتسرب لازم rotation، و `APP_DEBUG=false` في الـ production لأن صفحة الـ error بتكشف الـ env variables والـ stack traces.",
        "Secrets: `.env` never goes into git, `APP_KEY` encrypts cookies and `encrypted` casts so a leak requires rotation, and `APP_DEBUG=false` in production because the error page exposes env variables and stack traces."),
      code('bash', `
        # Rotate APP_KEY without logging everyone out (Laravel 11+)
        # .env:
        #   APP_KEY=base64:NEW...
        #   APP_PREVIOUS_KEYS=base64:OLD...

        # Encrypt .env for deployment pipelines
        php artisan env:encrypt --env=production
        php artisan env:decrypt --env=production --key="$LARAVEL_ENV_ENCRYPTION_KEY"

        # Dependency vulnerabilities
        composer audit
      `),
      version("Laravel 11+: `APP_PREVIOUS_KEYS` بيسمح بفك تشفير البيانات القديمة بعد تغيير الـ `APP_KEY`.", "Laravel 11+: `APP_PREVIOUS_KEYS` allows decrypting old data after rotating `APP_KEY`."),
    ]),
    sec('owasp', t("OWASP Top 10 على مشروع Laravel", "The OWASP Top 10 on a Laravel project"), [
      table(
        [t("الخطر (2021)", "Risk (2021)"), t("في Laravel", "In Laravel")],
        ['A01 Broken Access Control', t("Policies، scoped queries، `scopeBindings`، tests لـ 403", "Policies, scoped queries, `scopeBindings`, 403 tests")],
        ['A02 Cryptographic Failures', t("HTTPS، `Hash`، `encrypted` cast، ما تخترعش تشفير", "HTTPS, `Hash`, the `encrypted` cast, never roll your own crypto")],
        ['A03 Injection', t("bindings، allow-list للأعمدة، Blade escaping", "Bindings, column allow-lists, Blade escaping")],
        ['A04 Insecure Design', t("rate limits، حدود للـ business logic (كوبون مرة واحدة)", "Rate limits, business-logic limits (one-time coupons)")],
        ['A05 Security Misconfiguration', t("`APP_DEBUG=false`، CORS ضيق، headers أمان", "`APP_DEBUG=false`, tight CORS, security headers")],
        ['A06 Vulnerable Components', '`composer audit`, Dependabot'],
        ['A07 Auth Failures', t("throttle login، `uncompromised()`، regenerate session", "Throttle login, `uncompromised()`, regenerate session")],
        ['A08 Integrity Failures', t("توقيع الـ webhooks، `composer.lock`، signed URLs", "Webhook signatures, `composer.lock`, signed URLs")],
        ['A09 Logging Failures', t("log للـ logins الفاشلة والـ 403 من غير passwords أو tokens", "Log failed logins and 403s without passwords or tokens")],
        ['A10 SSRF', t("allow-list للـ hosts قبل `Http::get($userUrl)`", "Allow-list hosts before `Http::get($userUrl)`")],
      ),
      code('php', `
        <?php
        // app/Http/Middleware/SecurityHeaders.php
        class SecurityHeaders
        {
            public function handle(Request $request, Closure $next): Response
            {
                $response = $next($request);
                $response->headers->set('X-Content-Type-Options', 'nosniff');
                $response->headers->set('X-Frame-Options', 'DENY');
                $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
                $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
                return $response;
            }
        }

        // bootstrap/app.php
        ->withMiddleware(fn (Middleware $m) => $m->append(SecurityHeaders::class))
      `, { notes: [[11, "الـ HSTS بيجبر المتصفح يستخدم HTTPS دايماً — فعّله بس بعد ما تتأكد إن كل الـ subdomains عليها HTTPS.", "HSTS forces the browser to always use HTTPS — enable it only once every subdomain serves HTTPS."]] }),
      ol(
        ["`APP_ENV=production` و `APP_DEBUG=false`.", "`APP_ENV=production` and `APP_DEBUG=false`."],
        ["`composer audit` في الـ CI.", "`composer audit` in CI."],
        ["كل route فيه `{model}` عليه policy أو scoped query + test.", "Every route with `{model}` has a policy or scoped query + a test."],
        ["`grep -rn \"{!!\\|DB::raw\\|whereRaw\\|guarded = \\[\\]\" app resources` في كل review.", "`grep -rn \"{!!\\|DB::raw\\|whereRaw\\|guarded = \\[\\]\" app resources` on every review."],
        ["throttle على login، register، forgot-password، و OTP.", "Throttle on login, register, forgot-password and OTP."],
      ),
      tip("للتفاصيل العامة عن الهجمات دي بعيد عن Laravel، شوف موديول [[security]].", "For the attacks themselves beyond Laravel, see the [[security]] module."),
    ]),
  ],
  quiz: [
    { q: t("ليه API بتستخدم Bearer tokens مش محتاجة CSRF protection؟", "Why does an API using Bearer tokens not need CSRF protection?"),
      options: [t("لأن الـ API أسرع", "Because APIs are faster"), t("لأن المتصفح مش بيبعت الـ Authorization header تلقائي", "Because the browser never attaches the Authorization header automatically"), t("لأن JSON مشفر", "Because JSON is encrypted"), t("لأن الـ CORS بيمنعها", "Because CORS blocks it")],
      answer: 1, explanation: t("الـ CSRF بيستغل الـ credentials اللي المتصفح بيبعتها لوحده (cookies). الـ Bearer token لازم JavaScript يحطه صراحة.", "CSRF exploits credentials the browser sends by itself (cookies). A Bearer token must be attached explicitly by JavaScript."), difficulty: 'intermediate' },
    { q: t("أي سطر فيه SQL injection؟", "Which line has an SQL injection?"),
      options: ["`User::where('email', $email)->first()`", "`User::whereRaw('email = ?', [$email])`", "`Post::orderBy($request->sort)`", "`DB::select('select * from users where id = ?', [$id])`"],
      answer: 2, explanation: t("الـ bindings مش بتحمي أسماء الأعمدة. استخدم allow-list.", "Bindings do not protect column names. Use an allow-list."), difficulty: 'intermediate' },
    { q: t("`<a href=\"{{ $url }}\">` آمن من XSS؟", "Is `<a href=\"{{ $url }}\">` safe from XSS?"),
      options: [t("أيوه، `{{ }}` بيعمل escape", "Yes, `{{ }}` escapes"), t("لأ، `javascript:` URLs ما فيهاش حروف تتعمل escape", "No, `javascript:` URLs contain nothing to escape"), t("أيوه لو الـ CSP مقفول", "Yes if CSP is disabled"), t("لأ، Blade مش بيعمل escape للـ attributes", "No, Blade does not escape attributes")],
      answer: 1, explanation: t("لازم validation للـ scheme.", "You must validate the scheme."), difficulty: 'advanced' },
    { q: t("أحسن حماية من mass assignment؟", "Best protection against mass assignment?"),
      options: ["`$guarded = []`", t("`$request->validated()` + `$fillable`", "`$request->validated()` + `$fillable`"), "`$request->all()`", "`forceFill`"],
      answer: 1, explanation: t("`validated()` بيرجع الـ fields اللي ليها rules بس، و `$fillable` شبكة أمان تانية.", "`validated()` returns only fields with rules, and `$fillable` is a second safety net."), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t("Audit وإصلاح controller فيه ثغرات", "Audit and fix a vulnerable controller"), difficulty: 'advanced',
      requirements: [
        t("الـ controller فيه: `Document::find($id)` من غير ملكية، `orderBy($request->sort)`، `create($request->all())`، وتخزين الملف باسمه الأصلي في `public`", "The controller has: `Document::find($id)` without ownership, `orderBy($request->sort)`, `create($request->all())`, and storing the file under its original name in `public`"),
        t("صلّح الأربع ثغرات واكتب test واحد على الأقل لثغرة الـ IDOR", "Fix all four flaws and write at least one test for the IDOR"),
      ],
      hints: [t("استخدم `$request->user()->documents()`.", "Use `$request->user()->documents()`."), t("`store()` على disk private.", "`store()` on a private disk.")],
      solution: { lang: 'php', code: `<?php
class DocumentController extends Controller
{
    private const SORTABLE = ['created_at', 'title', 'size'];

    public function index(Request $request)
    {
        $sort = in_array($request->query('sort'), self::SORTABLE, true) ? $request->query('sort') : 'created_at';

        return DocumentResource::collection(
            $request->user()->documents()->orderBy($sort, 'desc')->paginate(20)
        );
    }

    public function show(Request $request, string $id)
    {
        $doc = $request->user()->documents()->findOrFail($id);
        return new DocumentResource($doc);
    }

    public function store(StoreDocumentRequest $request)
    {
        $path = $request->file('file')->store("documents/{$request->user()->id}", 'local');

        $doc = $request->user()->documents()->create([
            ...$request->safe()->only(['title']),
            'path' => $path,
            'size' => $request->file('file')->getSize(),
        ]);

        return (new DocumentResource($doc))->response()->setStatusCode(201);
    }
}

// tests/Feature/DocumentTest.php
it('does not leak other users documents', function () {
    $doc = Document::factory()->create();
    Sanctum::actingAs(User::factory()->create());

    $this->getJson("/api/documents/{$doc->id}")->assertNotFound();
});` },
      explanation: t("الـ scoped query بيحل الـ IDOR ويرجع 404 من غير ما يكشف إن الـ document موجود، الـ allow-list بتحل الـ injection في `orderBy`، `safe()->only` بيمنع الـ mass assignment، و `store` على disk `local` بيدي اسم عشوائي برا الـ public root.", "The scoped query fixes the IDOR and returns 404 without revealing the document exists, the allow-list fixes the `orderBy` injection, `safe()->only` prevents mass assignment, and `store` on the `local` disk gives a random name outside the public root."),
    },
  ],
  interview: [
    { q: t("Laravel بيحمي من SQL injection إزاي، وإمتى الحماية دي ما بتنفعش؟", "How does Laravel protect against SQL injection, and when does that protection fail?"),
      a: t("الـ Query Builder و Eloquent بيستخدموا PDO prepared statements: الـ SQL بيتبعت منفصل عن القيم. الحماية بتفشل لما تحط input جوه raw SQL بالـ concatenation (`whereRaw`، `DB::raw`، `selectRaw`)، أو لما تستخدم input كـ identifier (اسم عمود في `orderBy` أو `select`) لأن الـ bindings مش بتشتغل على الـ identifiers. الحل: bindings في الـ raw methods و allow-list للـ identifiers.",
        "The Query Builder and Eloquent use PDO prepared statements: SQL is sent separately from values. Protection fails when you put input inside raw SQL via concatenation (`whereRaw`, `DB::raw`, `selectRaw`), or use input as an identifier (a column in `orderBy` or `select`) since bindings do not apply to identifiers. Fix: bindings in raw methods and allow-lists for identifiers."),
      level: 'mid', kind: 'concept' },
    { q: t("إيه هو IDOR وإزاي تمنعه في Laravel؟", "What is IDOR and how do you prevent it in Laravel?"),
      a: t("Insecure Direct Object Reference: المستخدم يغير الـ id في الـ URL ويوصل لـ resource مش بتاعه. Laravel بيعمل route model binding بس مش بيتأكد من الملكية. الحل: policy + `Gate::authorize`، أو scoped query (`$user->orders()->findOrFail`)، أو `scopeBindings()` للـ nested routes — مع feature test بيتأكد إن مستخدم تاني بياخد 403/404.",
        "Insecure Direct Object Reference: a user changes the id in the URL and reaches a resource that is not theirs. Laravel binds the model but does not check ownership. Fix: a policy + `Gate::authorize`, a scoped query (`$user->orders()->findOrFail`), or `scopeBindings()` for nested routes — with a feature test proving another user gets 403/404."),
      level: 'junior', kind: 'concept', mistakes: [t("الاعتماد على إن الـ ids صعب تتخمن (UUIDs) كحماية وحيدة.", "Relying on hard-to-guess ids (UUIDs) as the only protection.")] },
    { q: t("الـ CORS بيحمي الـ API بتاعتك؟", "Does CORS protect your API?"),
      a: t("لأ. الـ CORS آلية في المتصفح بتسمح (مش بتمنع) لـ JavaScript من origin تاني يقرأ الردود. أي client برا المتصفح بيتجاهلها. حماية الـ API بتيجي من الـ authentication والـ authorization والـ rate limiting. الـ CORS الغلط (reflect أي origin مع credentials) ممكن يفتح ثغرة، بس الـ CORS الصح مش بديل عن الـ auth.",
        "No. CORS is a browser mechanism that relaxes (not enforces) the rule preventing JavaScript from another origin reading responses. Any non-browser client ignores it. API protection comes from authentication, authorization and rate limiting. A bad CORS config (reflecting any origin with credentials) can open a hole, but a correct one is no substitute for auth."),
      level: 'mid', kind: 'concept' },
    { q: t("الـ APP_KEY اتسرب على GitHub. هتعمل إيه؟", "Your APP_KEY leaked on GitHub. What do you do?"),
      a: t("أولاً أعتبره مكشوف حتى لو مسحت الـ commit. أولد key جديد، أحط القديم في `APP_PREVIOUS_KEYS` عشان البيانات المشفرة القديمة تتقري وأعيد تشفيرها، وأعمل deploy. كل الـ sessions والـ signed URLs القديمة هتبقى invalid بعد ما أشيل القديم. وكمان أدور على باقي الـ secrets في نفس الـ `.env` (DB، mail، S3) وأعملهم rotate، وأضيف secret scanning في الـ CI.",
        "First, treat it as compromised even if the commit is removed. Generate a new key, put the old one in `APP_PREVIOUS_KEYS` so old encrypted data can be read and re-encrypted, and deploy. Old sessions and signed URLs become invalid once the old key is removed. Also rotate every other secret in that `.env` (DB, mail, S3) and add secret scanning to CI."),
      level: 'advanced', kind: 'scenario' },
  ],
  related: ['laravel-validation', 'laravel-authorization', 'laravel-sanctum-passport', 'laravel-notifications-mail-storage', 'laravel-deployment', 'security'],
  realWorld: [
    t("throttle على الـ login والـ OTP في تطبيقات الـ fintech", "Throttling login and OTP endpoints in fintech apps"),
    t("فواتير وعقود على S3 private بتتعرض بـ temporary URLs", "Invoices and contracts on private S3 served via temporary URLs"),
    t("Security review checklist قبل أي release", "A security review checklist before every release"),
  ],
};

const lessons: Lesson[] = [security];
export default lessons;
