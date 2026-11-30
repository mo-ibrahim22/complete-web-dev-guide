import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('الـ Authentication والـ Authorization', 'Auth & Authorization');

const authentication: Lesson = {
  id: 'laravel-authentication',
  title: t("الـ Authentication في Laravel: guards، sessions، starter kits", "Authentication in Laravel: guards, sessions and starter kits"),
  summary: t("إزاي Laravel بيعرف إنت مين: الـ guards والـ providers، الـ session login، الـ hashing، الـ email verification، الـ password reset، والـ starter kits في Laravel 12.", "How Laravel knows who you are: guards and providers, session login, hashing, email verification, password reset and the Laravel 12 starter kits."),
  difficulty: 'intermediate',
  minutes: 22,
  group: G,
  prerequisites: ['laravel-controllers-middleware', 'laravel-validation', 'security'],
  objectives: [
    t("تفرق بين الـ authentication والـ authorization وبين session auth و token auth", "Distinguish authentication from authorization, and session auth from token auth"),
    t("تفهم الـ guards والـ user providers في `config/auth.php`", "Understand guards and user providers in `config/auth.php`"),
    t("تكتب login/logout يدوي آمن بـ `Auth::attempt` و session regeneration", "Write a secure manual login/logout with `Auth::attempt` and session regeneration"),
    t("تستخدم الـ hashing والـ email verification والـ password reset المدمجين", "Use the built-in hashing, email verification and password reset"),
    t("تختار starter kit مناسب أو Fortify كـ headless backend", "Pick a suitable starter kit or Fortify as a headless backend"),
  ],
  sections: [
    sec('authn-vs-authz', t("Authentication ولا Authorization؟", "Authentication vs authorization"), [
      p("بص، الاتنين بيتلخبطوا كتير. الـ **Authentication** سؤالها \"إنت مين؟\" — زي الأمن على باب الشركة بيشوف الكارنيه. الـ **Authorization** سؤالها \"مسموحلك تعمل إيه؟\" — الكارنيه بيدخلك المبنى بس مش بيفتحلك مكتب المدير. Laravel بيفصلهم: الـ `Auth` facade والـ guards للأولى، والـ Gates والـ Policies للتانية (هنشوفها في [[laravel-authorization]]).",
        "These two get mixed up constantly. **Authentication** asks \"who are you?\" — the security guard checking your badge at the door. **Authorization** asks \"what are you allowed to do?\" — the badge gets you into the building but not into the CEO's office. Laravel separates them: the `Auth` facade and guards for the first, Gates and Policies for the second (see [[laravel-authorization]])."),
      table(
        ['', 'Authentication', 'Authorization'],
        [t("السؤال", "Question"), t("إنت مين؟", "Who are you?"), t("تقدر تعمل كده؟", "May you do this?")],
        [t("الأداة في Laravel", "Laravel tool"), '`Auth`, guards, Sanctum, Passport', 'Gates, Policies, spatie/laravel-permission'],
        [t("لو فشلت", "On failure"), '401 Unauthorized', '403 Forbidden (or 404 to hide existence)'],
        [t("الـ middleware", "Middleware"), '`auth`, `auth:sanctum`, `guest`', '`can:update,post`, `role:admin`'],
      ),
      h("Session auth ولا Token auth؟", "Session auth vs token auth"),
      p("في الـ **session auth** السيرفر بيحفظ الـ state (الـ user id في الـ session store) والـ browser بيبعت cookie فيها الـ session id. في الـ **token auth** الـ client بيبعت `Authorization: Bearer <token>` في كل request والسيرفر بيدور على الـ token. الـ session مناسبة للـ web apps والـ SPAs اللي على نفس الـ domain، والـ token مناسب للموبايل والـ third-party clients.",
        "With **session auth** the server stores state (the user id in the session store) and the browser sends a cookie carrying the session id. With **token auth** the client sends `Authorization: Bearer <token>` on every request and the server looks the token up. Sessions suit web apps and same-domain SPAs; tokens suit mobile and third-party clients."),
      table(
        ['', 'Session (cookie)', 'Token (Bearer)'],
        [t("مكان الـ state", "Where state lives"), t("السيرفر (session store)", "Server (session store)"), t("جدول tokens أو JWT موقّع", "Tokens table or a signed JWT")],
        [t("الحماية من CSRF", "CSRF protection"), t("لازم (الـ browser بيبعت الـ cookie لوحده)", "Required (the browser sends cookies automatically)"), t("مش محتاج لو مش في cookie", "Not needed if not stored in a cookie")],
        [t("مخاطر XSS", "XSS risk"), t("الـ cookie `HttpOnly` محمية", "`HttpOnly` cookie is protected"), t("لو في `localStorage` ممكن تتسرق", "Stealable if kept in `localStorage`")],
        [t("مناسب لـ", "Best for"), t("Blade apps، SPA على نفس الـ domain", "Blade apps, same-domain SPAs"), t("Mobile apps، APIs عامة، service-to-service", "Mobile apps, public APIs, service-to-service")],
      ),
    ]),
    sec('guards-providers', t("الـ Guards والـ Providers", "Guards and providers"), [
      p("الـ **guard** بيحدد *إزاي* تعرف الـ user في كل request (session ولا token). الـ **provider** بيحدد *منين* تجيب الـ user (Eloquent model ولا query builder). ده كله في `config/auth.php`.",
        "A **guard** defines *how* users are identified on each request (session or token). A **provider** defines *where* users are loaded from (an Eloquent model or the query builder). Both live in `config/auth.php`."),
      code('php', `
        <?php
        // config/auth.php (trimmed)
        return [
            'defaults' => [
                'guard' => env('AUTH_GUARD', 'web'),
                'passwords' => env('AUTH_PASSWORD_BROKER', 'users'),
            ],
            'guards' => [
                'web'   => ['driver' => 'session', 'provider' => 'users'],
                'admin' => ['driver' => 'session', 'provider' => 'admins'],
            ],
            'providers' => [
                'users'  => ['driver' => 'eloquent', 'model' => App\\Models\\User::class],
                'admins' => ['driver' => 'eloquent', 'model' => App\\Models\\Admin::class],
            ],
            'passwords' => [
                'users' => [
                    'provider' => 'users',
                    'table' => 'password_reset_tokens',
                    'expire' => 60,     // minutes
                    'throttle' => 60,   // seconds between requests
                ],
            ],
            'password_timeout' => 10800, // password.confirm validity (seconds)
        ];
      `, {
        notes: [
          [9, "الـ guard الافتراضي `web` بيستخدم الـ session driver.", "The default `web` guard uses the session driver."],
          [10, "guard تاني للـ admins بجدول منفصل — نادر، الأغلب جدول users واحد + roles.", "A second guard for admins with its own table — uncommon; usually one users table plus roles."],
          [21, "الـ reset tokens بتنتهي بعد ساعة، ومش مسموح تطلب أكتر من مرة كل دقيقة.", "Reset tokens expire after an hour and can be requested at most once a minute."],
        ],
      }),
      code('php', `
        <?php
        Auth::check();                 // bool: is someone logged in (default guard)?
        Auth::user();                  // ?User
        Auth::id();                    // ?int
        $request->user();              // same as Auth::user() — preferred in controllers
        Auth::guard('admin')->user();  // a specific guard

        // Route protection
        Route::middleware('auth')->group(fn () => Route::get('/dashboard', DashboardController::class));
        Route::middleware('auth:admin')->prefix('admin')->group(/* ... */);
        Route::middleware('guest')->get('/login', [LoginController::class, 'create'])->name('login');
      `, {
        notes: [
          [5, "استخدم `$request->user()` جوه الـ controllers — أوضح وأسهل في الـ testing من الـ facade.", "Use `$request->user()` inside controllers — clearer and easier to test than the facade."],
          [11, "الـ `guest` middleware بيرجّع الـ user المسجل بعيد عن صفحة الـ login.", "The `guest` middleware redirects already-authenticated users away from the login page."],
        ],
      }),
      version("Laravel 11+: الـ middleware بقى بيتظبط في `bootstrap/app.php` بدل `app/Http/Kernel.php`. مثلاً `$middleware->redirectGuestsTo('/login')` و `$middleware->redirectUsersTo('/dashboard')`.",
        "Laravel 11+: middleware is configured in `bootstrap/app.php` instead of `app/Http/Kernel.php`, e.g. `$middleware->redirectGuestsTo('/login')` and `$middleware->redirectUsersTo('/dashboard')`."),
    ]),
    sec('manual-login', t("Login و Logout يدوي (آمن)", "Manual login and logout (securely)"), [
      p("حتى لو هتستخدم starter kit، لازم تفهم اللي بيحصل جوه. ده login controller كامل فيه كل الحاجات اللي بتتنسى: rate limiting، session regeneration، و remember me.",
        "Even if you use a starter kit you must understand what happens inside. Here is a complete login controller with everything people forget: rate limiting, session regeneration and remember-me."),
      code('php', `
        <?php
        namespace App\\Http\\Controllers\\Auth;

        use Illuminate\\Http\\Request;
        use Illuminate\\Support\\Facades\\{Auth, RateLimiter};
        use Illuminate\\Support\\Str;
        use Illuminate\\Validation\\ValidationException;

        class SessionController
        {
            public function store(Request $request)
            {
                $credentials = $request->validate([
                    'email' => ['required', 'email'],
                    'password' => ['required', 'string'],
                ]);

                $key = Str::lower($request->input('email')).'|'.$request->ip();
                if (RateLimiter::tooManyAttempts($key, 5)) {
                    throw ValidationException::withMessages([
                        'email' => __('auth.throttle', ['seconds' => RateLimiter::availableIn($key)]),
                    ]);
                }

                if (! Auth::attempt([...$credentials, 'is_active' => true], $request->boolean('remember'))) {
                    RateLimiter::hit($key, 60);
                    throw ValidationException::withMessages(['email' => __('auth.failed')]);
                }

                RateLimiter::clear($key);
                $request->session()->regenerate();

                return redirect()->intended(route('dashboard'));
            }

            public function destroy(Request $request)
            {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect('/');
            }
        }
      `, {
        notes: [
          [18, "الـ key = email + IP: بيمنع brute force على حساب واحد من غير ما يقفل كل الناس اللي ورا نفس الـ NAT.", "Key = email + IP: stops brute force on one account without locking out everyone behind the same NAT."],
          [25, "`attempt` بيدور بالـ email و `is_active`، ويقارن الـ password بالـ hash. التاني `remember` بيعمل remember-me cookie.", "`attempt` looks up by email and `is_active`, then checks the password against the hash. The second argument sets a remember-me cookie."],
          [27, "رسالة واحدة عامة (`auth.failed`) سواء الـ email غلط أو الـ password — عشان ما تكشفش مين عنده حساب.", "One generic message (`auth.failed`) whether email or password is wrong — so you do not reveal who has an account."],
          [31, "**مهم جداً:** `regenerate()` بيغير الـ session id بعد الـ login ضد *session fixation*.", "**Critical:** `regenerate()` changes the session id after login to prevent *session fixation*."],
          [33, "`intended` بيرجع الـ user للصفحة اللي كان رايحلها قبل ما الـ `auth` middleware يحوله للـ login.", "`intended` sends the user back to the page they wanted before the `auth` middleware redirected them."],
          [40, "`invalidate` بيمسح الـ session كلها و `regenerateToken` بيغير الـ CSRF token.", "`invalidate` wipes the session and `regenerateToken` rotates the CSRF token."],
        ],
      }),
      diagram(`
        sequenceDiagram
          participant B as Browser
          participant L as Laravel
          participant S as Session store
          participant D as Database
          B->>L: POST /login email, password, _token
          L->>L: VerifyCsrfToken + throttle check
          L->>D: SELECT user WHERE email = ?
          L->>L: Hash::check password vs hash
          L->>S: regenerate id, store login_web_xxx = user id
          L-->>B: 302 + Set-Cookie laravel_session HttpOnly
          B->>L: GET /dashboard with cookie
          L->>S: load session, resolve user id
          L-->>B: 200 dashboard
      `, t("رحلة الـ session login", "The session login journey")),
      mistake("تنسى `$request->session()->regenerate()` بعد الـ login. المهاجم ممكن يزرع session id معروف عند الضحية، ولما الضحية يعمل login الـ session دي بتبقى authenticated والمهاجم معاه نفس الـ id.",
        "Forgetting `$request->session()->regenerate()` after login. An attacker can plant a known session id on the victim; once the victim logs in, that session is authenticated and the attacker holds the same id."),
    ]),
    sec('hashing', t("الـ Password hashing", "Password hashing"), [
      p("عمرك ما تخزن password كـ plain text ولا بـ `md5`/`sha1`. Laravel بيستخدم **bcrypt** افتراضياً (أو **argon2id**)، ودول algorithms *بطيئة عن قصد* وفيها salt لكل password، فالـ brute force بيبقى مكلف جداً.",
        "Never store a password in plain text or with `md5`/`sha1`. Laravel uses **bcrypt** by default (or **argon2id**) — deliberately *slow* algorithms with a per-password salt, making brute force very expensive."),
      code('php', `
        <?php
        use Illuminate\\Support\\Facades\\Hash;

        $hash = Hash::make('secret-123');           // $2y$12$K9x...  (60 chars, salt embedded)
        Hash::check('secret-123', $hash);           // true
        Hash::needsRehash($hash);                   // true if cost/algorithm changed in config

        // app/Models/User.php — the 'hashed' cast hashes on assignment
        protected function casts(): array
        {
            return [
                'email_verified_at' => 'datetime',
                'password' => 'hashed',
            ];
        }

        $user->update(['password' => $request->password]); // stored hashed automatically
      `, {
        notes: [
          [4, "كل مرة `make` بيطلع hash مختلف لنفس الـ password لأن الـ salt عشوائي.", "Each `make` call yields a different hash for the same password because the salt is random."],
          [6, "لو زودت الـ `BCRYPT_ROUNDS` في `.env`، Laravel بيعمل rehash أوتوماتيك عند الـ login الناجح.", "If you raise `BCRYPT_ROUNDS` in `.env`, Laravel rehashes automatically on the next successful login."],
          [13, "الـ `hashed` cast بيعمل hash للقيمة لو مش متعملها hash قبل كده.", "The `hashed` cast hashes the value unless it is already hashed."],
        ],
      }),
      code('php', `
        <?php
        use Illuminate\\Validation\\Rules\\Password;

        // AppServiceProvider::boot()
        Password::defaults(fn () => app()->isProduction()
            ? Password::min(10)->mixedCase()->numbers()->uncompromised()
            : Password::min(8));

        // in a Form Request
        'password' => ['required', 'confirmed', Password::defaults()],
      `, {
        notes: [[6, "`uncompromised()` بيشيك على Have I Been Pwned بـ k-anonymity (مش بيبعت الـ password نفسه).", "`uncompromised()` checks Have I Been Pwned using k-anonymity (the password itself is never sent)."]],
      }),
    ]),
    sec('verification-reset', t("الـ Email verification والـ Password reset", "Email verification and password reset"), [
      p("Laravel فيه الـ plumbing جاهز للاتنين. للـ verification: الـ User model يعمل implement لـ `MustVerifyEmail`، والـ routes المحتاجة verification تاخد middleware `verified`. اللينك اللي بيتبعت هو **signed URL** — فيه hash و expiry، فمحدش يقدر يزوره.",
        "Laravel ships the plumbing for both. For verification: the User model implements `MustVerifyEmail`, and routes that require it get the `verified` middleware. The emailed link is a **signed URL** with a hash and expiry, so nobody can forge it."),
      code('php', `
        <?php
        use Illuminate\\Contracts\\Auth\\MustVerifyEmail;
        use Illuminate\\Foundation\\Auth\\EmailVerificationRequest;

        class User extends Authenticatable implements MustVerifyEmail { /* ... */ }

        // routes/web.php
        Route::get('/email/verify/{id}/{hash}', function (EmailVerificationRequest $request) {
            $request->fulfill();                        // marks verified + fires Verified event
            return redirect('/dashboard');
        })->middleware(['auth', 'signed', 'throttle:6,1'])->name('verification.verify');

        Route::post('/email/verification-notification', function (Request $request) {
            $request->user()->sendEmailVerificationNotification();
            return back()->with('status', 'verification-link-sent');
        })->middleware(['auth', 'throttle:6,1'])->name('verification.send');

        Route::middleware(['auth', 'verified'])->get('/billing', BillingController::class);
      `, {
        notes: [
          [8, "`EmailVerificationRequest` بيتأكد إن الـ id والـ hash بتوع الـ user الحالي.", "`EmailVerificationRequest` verifies the id and hash belong to the current user."],
          [11, "`signed` middleware بيرفض أي URL اتغير أو انتهت صلاحيته (403).", "The `signed` middleware rejects any tampered or expired URL (403)."],
        ],
      }),
      code('php', `
        <?php
        use Illuminate\\Auth\\Events\\PasswordReset;
        use Illuminate\\Support\\Facades\\Password;

        // 1) request a link
        $status = Password::sendResetLink($request->only('email'));
        return back()->with('status', __($status)); // same message whether the email exists or not

        // 2) reset
        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) {
                $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
                event(new PasswordReset($user));
            }
        );
        return $status === Password::PasswordReset
            ? redirect()->route('login')->with('status', __($status))
            : back()->withErrors(['email' => [__($status)]]);
      `, {
        notes: [
          [6, "الـ token بيتخزن hashed في `password_reset_tokens` وبيتبعت plain في الإيميل.", "The token is stored hashed in `password_reset_tokens` and sent in plain form by email."],
          [13, "تغيير `remember_token` بيبطل أي remember-me cookies قديمة.", "Rotating `remember_token` invalidates old remember-me cookies."],
        ],
      }),
      tip("بعد تغيير الـ password (مش reset)، استخدم `Auth::logoutOtherDevices($currentPassword)` عشان تقفل الـ sessions التانية لو الحساب كان متسرق. محتاج الـ `AuthenticateSession` middleware على الـ routes.",
        "After a password change (not reset), call `Auth::logoutOtherDevices($currentPassword)` to kill other sessions in case the account was compromised. It requires the `AuthenticateSession` middleware on those routes."),
    ]),
    sec('starter-kits', t("الـ Starter kits و Fortify", "Starter kits and Fortify"), [
      p("ما تكتبش كل ده من الصفر في كل مشروع. Laravel 12 جه بـ starter kits جديدة: **React** و **Vue** (بـ Inertia) و **Livewire**، كلهم فيهم login، register، password reset، email verification، و profile settings، والكود بيتنسخ في مشروعك فتقدر تعدله.",
        "Do not write all of this from scratch on every project. Laravel 12 introduced new starter kits: **React** and **Vue** (via Inertia) and **Livewire**, each with login, registration, password reset, email verification and profile settings — the code is copied into your project so you own and can change it."),
      code('bash', `
        laravel new shop          # the installer asks: none / React / Vue / Livewire
        # optional: choose WorkOS AuthKit for social login, passkeys and SSO

        # headless backend only (you build the UI yourself, e.g. a separate SPA):
        composer require laravel/fortify
        php artisan fortify:install
      `),
      table(
        [t("الخيار", "Option"), t("بيديك إيه", "What you get"), t("إمتى", "When")],
        ['React / Vue starter kit', t("Inertia + shadcn UI + auth screens", "Inertia + shadcn-style UI + auth screens"), t("Full-stack app بـ SPA feel", "Full-stack app with an SPA feel")],
        ['Livewire starter kit', t("Blade + Livewire + Flux UI", "Blade + Livewire + Flux UI"), t("فريق PHP مش عايز JS framework", "PHP team avoiding a JS framework")],
        ['Fortify', t("Backend routes بس (login, 2FA, reset)", "Backend routes only (login, 2FA, reset)"), t("الـ frontend منفصل أو مخصص", "Separate or custom frontend")],
        ['Sanctum', t("Tokens / SPA cookie auth", "Tokens / SPA cookie auth"), t("APIs للموبايل والـ SPAs", "APIs for mobile and SPAs")],
        ['Breeze / Jetstream', t("Legacy", "Legacy"), t("مشاريع قديمة بس — مش بتاخد updates في Laravel 12", "Older projects only — no longer updated for Laravel 12")],
      ),
      version("Laravel 12: الـ Breeze و Jetstream مش هياخدوا updates جديدة؛ الـ starter kits الجديدة هي الطريق الموصى بيه.",
        "Laravel 12: Breeze and Jetstream no longer receive updates; the new starter kits are the recommended path."),
      best("للـ APIs: ما تعملش auth بنفسك بـ JWT packages قديمة. استخدم Sanctum للـ first-party clients و Passport لو محتاج OAuth2 حقيقي — التفاصيل في [[laravel-sanctum-passport]].",
        "For APIs, do not roll your own auth with old JWT packages. Use Sanctum for first-party clients and Passport when you need real OAuth2 — details in [[laravel-sanctum-passport]]."),
    ]),
  ],
  quiz: [
    { q: t("إيه فايدة `$request->session()->regenerate()` بعد الـ login؟", "What does `$request->session()->regenerate()` after login protect against?"),
      options: [t("XSS", "XSS"), t("Session fixation", "Session fixation"), t("SQL injection", "SQL injection"), t("CSRF", "CSRF")],
      answer: 1, explanation: t("بيغير الـ session id فأي id قديم المهاجم يعرفه بيبقى ملوش لازمة.", "It changes the session id so any old id known to an attacker becomes useless."), difficulty: 'intermediate' },
    { q: t("الـ user مسجل دخول بس مش مسموح له يمسح بوست غيره. الـ status code المناسب؟", "A logged-in user tries to delete someone else's post. Proper status code?"),
      options: ['401', '403', '419', '422'],
      answer: 1, explanation: t("الـ 401 لما مش معروف إنت مين، الـ 403 لما معروف بس مش مسموح.", "401 means unknown identity; 403 means known but not allowed."), difficulty: 'beginner' },
    { q: t("ليه رسالة الـ login الفاشل لازم تكون واحدة للـ email الغلط والـ password الغلط؟", "Why should the failed-login message be identical for wrong email and wrong password?"),
      options: [t("أسهل في الترجمة", "Easier to translate"), t("عشان ما تكشفش الـ emails المسجلة (user enumeration)", "To avoid revealing registered emails (user enumeration)"), t("Laravel بيطلب كده", "Laravel requires it"), t("للأداء", "Performance")],
      answer: 1, explanation: t("رسائل مختلفة بتخلي المهاجم يعرف مين عنده حساب ويركز عليه.", "Different messages let attackers learn who has an account and target them."), difficulty: 'intermediate' },
    { q: t("الـ `hashed` cast بيعمل إيه؟", "What does the `hashed` cast do?"),
      options: [t("بيشفر الـ password ويقدر يفكه", "Encrypts the password reversibly"), t("بيعمل hash للقيمة عند الـ assignment لو مش hashed", "Hashes the value on assignment unless already hashed"), t("بيخفي الحقل من الـ JSON", "Hides the field from JSON"), t("بيعمل validation", "Validates it")],
      answer: 1, explanation: t("الـ hashing one-way؛ الـ cast بيوفر عليك `Hash::make` يدوي.", "Hashing is one-way; the cast saves you calling `Hash::make` manually."), difficulty: 'beginner' },
  ],
  exercises: [
    {
      title: t("Login بـ username أو email", "Login with username or email"), difficulty: 'intermediate',
      requirements: [
        t("حقل واحد اسمه `login` يقبل email أو username", "A single `login` field accepting email or username"),
        t("rate limit 5 محاولات في الدقيقة لكل login+IP", "Rate limit of 5 attempts per minute per login+IP"),
        t("الـ users الموقوفين (`banned_at` مش null) ما يدخلوش", "Banned users (`banned_at` not null) cannot log in"),
      ],
      hints: [t("`Auth::attempt` بيقبل closure في الـ credentials array عشان conditions إضافية.", "`Auth::attempt` accepts a closure inside the credentials array for extra conditions.")],
      solution: { lang: 'php', code: `<?php
public function store(Request $request)
{
    $data = $request->validate(['login' => 'required|string', 'password' => 'required|string']);
    $field = filter_var($data['login'], FILTER_VALIDATE_EMAIL) ? 'email' : 'username';
    $key = 'login:'.Str::lower($data['login']).'|'.$request->ip();

    if (RateLimiter::tooManyAttempts($key, 5)) {
        throw ValidationException::withMessages(['login' => __('auth.throttle', ['seconds' => RateLimiter::availableIn($key)])]);
    }

    $ok = Auth::attempt([
        $field => $data['login'],
        'password' => $data['password'],
        fn (Builder $q) => $q->whereNull('banned_at'),
    ], $request->boolean('remember'));

    if (! $ok) {
        RateLimiter::hit($key, 60);
        throw ValidationException::withMessages(['login' => __('auth.failed')]);
    }

    RateLimiter::clear($key);
    $request->session()->regenerate();
    return redirect()->intended('/dashboard');
}` },
      explanation: t("بنحدد العمود حسب شكل الـ input، والـ closure بيضيف `whereNull('banned_at')` للـ query اللي بيدور على الـ user، فالموقوف يتعامل كأنه credentials غلط.", "We choose the column from the input shape, and the closure adds `whereNull('banned_at')` to the user lookup, so a banned user is treated like wrong credentials."),
    },
  ],
  interview: [
    { q: t("اشرح الفرق بين الـ guard والـ provider في Laravel.", "Explain guards vs providers in Laravel."),
      a: t("الـ guard بيحدد إزاي تتعرف على الـ user في كل request (session، token، sanctum). الـ provider بيحدد إزاي تجيب الـ user من الـ storage (eloquent model أو database table). guard واحد بيستخدم provider واحد، وممكن أكتر من guard يشاركوا نفس الـ provider.",
        "A guard defines how a user is identified per request (session, token, sanctum). A provider defines how the user is retrieved from storage (eloquent model or database table). Each guard uses one provider, and multiple guards can share one."),
      level: 'junior', kind: 'concept' },
    { q: t("Session auth ولا token auth لـ SPA بـ React على `app.example.com` والـ API على `api.example.com`؟", "Session or token auth for a React SPA on `app.example.com` with the API on `api.example.com`?"),
      a: t("Sanctum SPA (cookie) auth: الاتنين subdomains لنفس الـ domain، فالـ cookie `HttpOnly` أأمن من token في `localStorage` ضد XSS، ومعاها CSRF protection. الـ tokens أنسب للموبايل أو domains مختلفة تماماً.",
        "Sanctum SPA (cookie) authentication: both are subdomains of the same site, so an `HttpOnly` cookie is safer against XSS than a token in `localStorage`, with CSRF protection on top. Tokens fit mobile apps or entirely different domains better."),
      level: 'mid', kind: 'scenario',
      followUps: [t("إيه اللي لازم يتظبط في `SANCTUM_STATEFUL_DOMAINS` والـ CORS؟", "What must be configured in `SANCTUM_STATEFUL_DOMAINS` and CORS?")] },
    { q: t("ليه bcrypt بطيء عن قصد؟", "Why is bcrypt deliberately slow?"),
      a: t("عشان لو الـ database اتسربت، المهاجم يحتاج وقت كبير لكل تخمين. الـ cost factor بيتزود مع الوقت مع سرعة الأجهزة، و `Hash::needsRehash` بيخليك ترفع الـ cost من غير ما تجبر الناس يغيروا الـ password.",
        "So that if the database leaks, each guess costs the attacker significant time. The cost factor can rise as hardware speeds up, and `Hash::needsRehash` lets you raise it without forcing password resets."),
      level: 'junior', kind: 'concept', mistakes: [t("الخلط بين hashing و encryption.", "Confusing hashing with encryption.")] },
  ],
  related: ['laravel-sanctum-passport', 'laravel-authorization', 'laravel-security', 'security'],
  realWorld: [
    t("لوحة تحكم Blade بـ session login و remember me", "A Blade admin panel with session login and remember-me"),
    t("SaaS بيطلب email verification قبل الـ billing", "A SaaS requiring email verification before billing"),
    t("قفل كل الأجهزة التانية بعد تغيير الـ password", "Logging out all other devices after a password change"),
  ],
};

const lessons: Lesson[] = [authentication];
export default lessons;
