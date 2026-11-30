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

const sanctumPassport: Lesson = {
  id: 'laravel-sanctum-passport',
  title: t("الـ API Authentication: Sanctum و Passport", "API Authentication: Sanctum vs Passport"),
  summary: t("تأمين الـ APIs: Sanctum للـ SPA cookies والـ personal tokens بالـ abilities، Passport لـ OAuth2 كامل، وإمتى تختار كل واحد.", "Securing APIs: Sanctum for SPA cookies and personal tokens with abilities, Passport for full OAuth2, and when to choose each."),
  difficulty: 'intermediate',
  minutes: 24,
  group: G,
  prerequisites: ['laravel-authentication', 'laravel-api-resources'],
  objectives: [
    t("تعمل SPA authentication بـ Sanctum cookies مع CSRF و CORS صح", "Set up Sanctum SPA cookie authentication with correct CSRF and CORS"),
    t("تصدر وتلغي API tokens للموبايل بـ abilities و expiration", "Issue and revoke mobile API tokens with abilities and expiration"),
    t("تفهم الـ OAuth2 grants اللي Passport بيقدمها (authorization code + PKCE، client credentials)", "Understand the OAuth2 grants Passport provides (authorization code + PKCE, client credentials)"),
    t("تختار بين Sanctum و Passport بناءً على مين الـ clients", "Choose between Sanctum and Passport based on who the clients are"),
  ],
  sections: [
    sec('problem', t("المشكلة: الـ API مالوش browser session", "The problem: an API has no browser session"), [
      p("زي ما شفنا في [[laravel-authentication]]، الـ web guard بيعتمد على session cookie. بس تطبيق موبايل أو service تانية مش browser. محتاجين طريقة الـ client يثبت بيها شخصيته في كل request. Laravel بيديك أداتين رسميتين: **Sanctum** (خفيف، للـ clients بتوعك) و **Passport** (OAuth2 server كامل، لما clients تانية محتاجة تدخل باسم المستخدمين).",
        "As we saw in [[laravel-authentication]], the web guard relies on a session cookie. A mobile app or another service is not a browser, so the client needs a way to prove its identity on every request. Laravel offers two official tools: **Sanctum** (lightweight, for your own clients) and **Passport** (a full OAuth2 server, for when other parties' clients act on behalf of your users)."),
      p("تشبيه: Sanctum زي كارت العضوية في النادي — إنت اللي بتطلعه لأعضائك. Passport زي نظام \"تسجيل الدخول بحساب فوري\" — تطبيقات تانية بتطلب إذن المستخدم إنها تتصرف باسمه بصلاحيات محددة.",
        "Analogy: Sanctum is a club membership card — you issue it to your own members. Passport is a \"Sign in with X\" system — third-party apps ask the user's permission to act on their behalf with limited scopes."),
    ]),
    sec('sanctum-spa', t("Sanctum: SPA cookie authentication", "Sanctum: SPA cookie authentication"), [
      p("لو الـ SPA بتاعتك (React/Angular/Vue) على نفس الـ top-level domain بتاع الـ API، ما تستخدمش tokens خالص. Sanctum بيخلي الـ API يستخدم الـ session العادية بـ cookie `HttpOnly` — مفيش token في JavaScript يتسرق بـ XSS.",
        "If your SPA (React/Angular/Vue) shares a top-level domain with the API, do not use tokens at all. Sanctum lets the API use the normal session with an `HttpOnly` cookie — no token in JavaScript for XSS to steal."),
      code('bash', `
        php artisan install:api        # installs Sanctum, creates routes/api.php + personal_access_tokens migration
      `),
      code('php', `
        <?php
        // bootstrap/app.php
        ->withMiddleware(function (Middleware $middleware) {
            $middleware->statefulApi();   // treat requests from stateful domains as session requests
        })

        // .env
        // SANCTUM_STATEFUL_DOMAINS=app.example.com,localhost:5173
        // SESSION_DOMAIN=.example.com
        // FRONTEND_URL=https://app.example.com

        // config/cors.php
        'paths' => ['api/*', 'sanctum/csrf-cookie', 'login', 'logout'],
        'allowed_origins' => [env('FRONTEND_URL')],
        'supports_credentials' => true,

        // routes/api.php
        Route::middleware('auth:sanctum')->get('/user', fn (Request $r) => $r->user());
      `, {
        notes: [
          [4, "`statefulApi()` بيضيف الـ session والـ CSRF middleware للـ requests الجاية من الـ domains المسجلة بس.", "`statefulApi()` adds session and CSRF middleware only for requests coming from registered stateful domains."],
          [9, "`SESSION_DOMAIN` بنقطة في الأول عشان الـ cookie تتشارك بين `app.` و `api.`.", "A leading dot in `SESSION_DOMAIN` shares the cookie between `app.` and `api.`."],
          [15, "`supports_credentials` لازم true عشان الـ browser يبعت الـ cookies cross-origin.", "`supports_credentials` must be true so the browser sends cookies cross-origin."],
          [18, "الـ `auth:sanctum` guard بيجرب الـ session الأول، ولو مفيش بيدور على Bearer token.", "The `auth:sanctum` guard tries the session first, then falls back to a Bearer token."],
        ],
      }),
      code('typescript', `
        // SPA side (axios)
        import axios from 'axios';
        const api = axios.create({ baseURL: 'https://api.example.com', withCredentials: true, withXSRFToken: true });

        await api.get('/sanctum/csrf-cookie');                 // sets XSRF-TOKEN cookie
        await api.post('/login', { email, password });          // session cookie set (HttpOnly)
        const { data: user } = await api.get('/api/user');      // authenticated via cookie
      `, {
        notes: [
          [3, "`withCredentials` بيبعت الـ cookies، و `withXSRFToken` بيقرا `XSRF-TOKEN` ويبعته في header `X-XSRF-TOKEN`.", "`withCredentials` sends cookies; `withXSRFToken` reads `XSRF-TOKEN` and sends it as the `X-XSRF-TOKEN` header."],
          [5, "لازم أول request يجيب الـ CSRF cookie قبل أي POST.", "The first call must fetch the CSRF cookie before any POST."],
        ],
      }),
      diagram(`
        sequenceDiagram
          participant S as SPA app.example.com
          participant A as API api.example.com
          S->>A: GET /sanctum/csrf-cookie
          A-->>S: Set-Cookie XSRF-TOKEN
          S->>A: POST /login + X-XSRF-TOKEN
          A-->>S: Set-Cookie laravel_session HttpOnly
          S->>A: GET /api/orders with cookies
          A->>A: auth:sanctum resolves session user
          A-->>S: 200 JSON
      `, t("Sanctum SPA flow", "Sanctum SPA flow")),
      warn("أشهر مشكلة: 419 CSRF token mismatch أو 401 رغم الـ login. السبب تقريباً دايماً: الـ domain مش في `SANCTUM_STATEFUL_DOMAINS` (لازم بالـ port في الـ local)، أو `SESSION_DOMAIN` غلط، أو `supports_credentials` مش true.",
        "The classic issue: 419 CSRF token mismatch, or 401 despite logging in. The cause is almost always: the domain is missing from `SANCTUM_STATEFUL_DOMAINS` (include the port locally), a wrong `SESSION_DOMAIN`, or `supports_credentials` not set to true."),
    ]),
    sec('sanctum-tokens', t("Sanctum: API tokens للموبايل", "Sanctum: API tokens for mobile"), [
      p("للموبايل أو الـ CLI tools، Sanctum بيعمل **opaque tokens**: string عشوائي بيتخزن hashed (SHA-256) في جدول `personal_access_tokens`. كل token ممكن يبقى له **abilities** (زي scopes بسيطة) وتاريخ انتهاء.",
        "For mobile or CLI tools, Sanctum issues **opaque tokens**: random strings stored hashed (SHA-256) in `personal_access_tokens`. Each token can carry **abilities** (simple scopes) and an expiry."),
      code('php', `
        <?php
        use Laravel\\Sanctum\\HasApiTokens;

        class User extends Authenticatable
        {
            use HasApiTokens, HasFactory, Notifiable;
        }

        // POST /api/v1/tokens  (mobile login)
        public function store(Request $request)
        {
            $data = $request->validate([
                'email' => 'required|email',
                'password' => 'required',
                'device_name' => 'required|string|max:100',
            ]);

            $user = User::where('email', $data['email'])->first();
            if (! $user || ! Hash::check($data['password'], $user->password)) {
                throw ValidationException::withMessages(['email' => __('auth.failed')]);
            }

            $token = $user->createToken(
                $data['device_name'],
                ['orders:read', 'orders:create'],
                now()->addDays(30),
            );

            return response()->json(['token' => $token->plainTextToken, 'expires_at' => $token->accessToken->expires_at], 201);
        }

        // DELETE /api/v1/tokens/current  (logout this device)
        public function destroy(Request $request)
        {
            $request->user()->currentAccessToken()->delete();
            return response()->noContent();
        }
      `, {
        notes: [
          [24, "`createToken(name, abilities, expiresAt)` — الاسم بيظهر للـ user في صفحة \"الأجهزة\".", "`createToken(name, abilities, expiresAt)` — the name shows up on the user's \"devices\" page."],
          [30, "`plainTextToken` بيظهر **مرة واحدة بس** بالشكل `id|random`؛ في الـ DB بيتخزن hash بس.", "`plainTextToken` is shown **only once**, formatted `id|random`; only the hash is stored."],
          [36, "`currentAccessToken()->delete()` بيعمل logout للجهاز ده بس.", "`currentAccessToken()->delete()` logs out this device only."],
        ],
        output: `
          HTTP/1.1 201 Created
          {"token":"7|q8Zt3...","expires_at":"2026-12-30T10:00:00.000000Z"}
        `,
      }),
      code('php', `
        <?php
        // checking abilities
        if ($request->user()->tokenCan('orders:create')) { /* ... */ }

        // bootstrap/app.php — register ability middleware aliases
        $middleware->alias([
            'abilities' => \\Laravel\\Sanctum\\Http\\Middleware\\CheckAbilities::class,
            'ability'   => \\Laravel\\Sanctum\\Http\\Middleware\\CheckForAnyAbility::class,
        ]);

        Route::middleware(['auth:sanctum', 'abilities:orders:read,orders:create'])->post('/orders', /* all */);
        Route::middleware(['auth:sanctum', 'ability:reports:read,admin'])->get('/reports', /* any */);

        // housekeeping (routes/console.php)
        Schedule::command('sanctum:prune-expired --hours=24')->daily();
      `, {
        notes: [
          [3, "لو الـ request جاي بـ session (SPA)، `tokenCan` بيرجع true دايماً — عشان كده abilities مش بديل للـ Policies.", "For session (SPA) requests `tokenCan` always returns true — so abilities are no substitute for Policies."],
          [11, "`abilities` = لازم كلهم، `ability` = أي واحد منهم.", "`abilities` = all required, `ability` = any one is enough."],
        ],
      }),
      mistake("الاعتماد على الـ token abilities بس للـ authorization. الـ ability بتقول \"الـ token ده مسموح له يعمل orders\" مش \"الـ user ده يملك الـ order رقم 5\". لازم Policy كمان.",
        "Relying on token abilities alone for authorization. An ability says \"this token may touch orders\", not \"this user owns order 5\". You still need a Policy."),
    ]),
    sec('passport', t("Passport: OAuth2 server كامل", "Passport: a full OAuth2 server"), [
      p("Passport بيحول تطبيقك لـ **OAuth2 authorization server** (مبني على league/oauth2-server). محتاجه لما **third-party apps** عايزة تدخل على بيانات المستخدمين بإذنهم، أو عندك منظومة services بتعمل SSO.",
        "Passport turns your app into an **OAuth2 authorization server** (built on league/oauth2-server). You need it when **third-party apps** must access users' data with their consent, or when you run an ecosystem of services needing SSO."),
      code('bash', `
        php artisan install:passport            # migrations, encryption keys, config
        php artisan passport:client             # create an authorization-code client (redirect URI)
        php artisan passport:client --client    # create a client-credentials (machine-to-machine) client
      `),
      code('php', `
        <?php
        // config/auth.php
        'guards' => [
            'api' => ['driver' => 'passport', 'provider' => 'users'],
        ],

        // User model
        use Laravel\\Passport\\HasApiTokens;            // Passport's trait, not Sanctum's
        use Laravel\\Passport\\Contracts\\OAuthenticatable;
        class User extends Authenticatable implements OAuthenticatable { use HasApiTokens; }

        // AppServiceProvider::boot()
        Passport::tokensCan([
            'orders:read' => 'Read your orders',
            'profile:write' => 'Update your profile',
        ]);
        Passport::tokensExpireIn(now()->addMinutes(30));
        Passport::refreshTokensExpireIn(now()->addDays(30));

        // routes/api.php
        Route::middleware('auth:api')->get('/me', fn (Request $r) => $r->user());
      `, {
        notes: [
          [8, "Passport الحديث بيطلب الـ `OAuthenticatable` contract على الـ User model.", "Recent Passport versions require the `OAuthenticatable` contract on the User model."],
          [13, "الـ scopes بتظهر للـ user في شاشة الموافقة (consent screen).", "Scopes are shown to the user on the consent screen."],
          [17, "access tokens قصيرة + refresh tokens أطول — الـ refresh بيتعمله rotation.", "Short access tokens + longer refresh tokens — refresh tokens are rotated."],
        ],
      }),
      diagram(`
        sequenceDiagram
          participant U as User browser
          participant C as Third-party app
          participant P as Your Laravel app with Passport
          C->>U: redirect to /oauth/authorize?client_id&scope&code_challenge
          U->>P: login + approve scopes
          P-->>U: redirect to callback?code=abc
          U->>C: code=abc
          C->>P: POST /oauth/token code + code_verifier
          P-->>C: access_token JWT + refresh_token
          C->>P: GET /api/orders Bearer access_token
      `, t("Authorization Code + PKCE عن طريق Passport", "Authorization Code + PKCE via Passport")),
      table(
        ['Grant', t("لمين", "For whom"), t("ملاحظات", "Notes")],
        ['Authorization Code + PKCE', t("Third-party web/mobile/SPA apps", "Third-party web/mobile/SPA apps"), t("الموصى بيه للـ user-facing clients", "Recommended for user-facing clients")],
        ['Client Credentials', t("Service-to-service من غير user", "Service-to-service without a user"), t("الـ token بيمثل الـ client نفسه", "The token represents the client itself")],
        ['Device Authorization', t("Smart TVs و CLI tools", "Smart TVs and CLI tools"), t("الـ user يوافق من جهاز تاني", "The user approves from another device")],
        ['Password grant', t("Legacy", "Legacy"), t("مقفول افتراضياً؛ ما تستخدموش في مشروع جديد", "Disabled by default; do not use in new projects")],
        ['Implicit grant', t("Legacy", "Legacy"), t("Deprecated في OAuth 2.1 — استخدم PKCE", "Deprecated in OAuth 2.1 — use PKCE")],
      ),
      version("Passport 13 (Laravel 12): الـ password و implicit grants مقفولين افتراضياً، وفيه دعم للـ device authorization grant. القرار الموصى بيه للـ first-party apps هو Sanctum.",
        "Passport 13 (Laravel 12): password and implicit grants are disabled by default and the device authorization grant is supported. For first-party apps the recommended choice is Sanctum."),
    ]),
    sec('comparison', t("Sanctum ولا Passport؟", "Sanctum vs Passport"), [
      table(
        [t("المعيار", "Criterion"), 'Sanctum', 'Passport'],
        [t("الهدف", "Purpose"), t("Auth للـ clients بتوعك (SPA, mobile)", "Auth for your own clients (SPA, mobile)"), t("OAuth2 server لـ third parties", "OAuth2 server for third parties")],
        [t("نوع الـ token", "Token type"), t("Opaque string، hash في الـ DB", "Opaque string, hashed in the DB"), t("JWT access token موقّع + refresh token", "Signed JWT access token + refresh token")],
        [t("SPA cookie auth", "SPA cookie auth"), t("أيوه (الميزة الأساسية)", "Yes (a headline feature)"), t("مش هدفه", "Not its purpose")],
        [t("Scopes", "Scopes"), t("Abilities بسيطة", "Simple abilities"), t("OAuth scopes + consent screen", "OAuth scopes + consent screen")],
        [t("Refresh tokens", "Refresh tokens"), t("مفيش (tokens طويلة أو تعمل re-login)", "None (long-lived tokens or re-login)"), t("أيوه مع rotation", "Yes, with rotation")],
        [t("Client credentials (M2M)", "Client credentials (M2M)"), t("مش مدعوم رسمياً", "Not officially supported"), t("مدعوم", "Supported")],
        [t("التعقيد", "Complexity"), t("قليل جداً", "Very low"), t("أعلى: keys، clients، grants", "Higher: keys, clients, grants")],
        [t("الأداء", "Performance"), t("DB lookup لكل request (cache ممكن)", "DB lookup per request (cacheable)"), t("التحقق من التوقيع + lookup للـ revocation", "Signature check + revocation lookup")],
        [t("اختاره لما", "Choose when"), t("الـ frontend والموبايل بتوعك إنت", "You own the frontend and mobile apps"), t("شركاء/developers خارجيين أو SSO", "External partners/developers or SSO")],
      ),
      best("ابدأ بـ Sanctum في 90% من المشاريع. انقل لـ Passport لما يظهر احتياج حقيقي: \"عايزين partners يعملوا apps بتستخدم حسابات عملائنا\". ما تضيفش تعقيد OAuth2 من غير سبب.",
        "Start with Sanctum in 90% of projects. Move to Passport when a real need appears: \"partners want to build apps using our customers' accounts\". Do not take on OAuth2 complexity without cause."),
      tip("لو محتاج social login (Google/GitHub) ده **Socialite** — إنت هنا *client* لـ OAuth provider تاني، مش server. ممكن تجمع Socialite + Sanctum بسهولة.",
        "If you need social login (Google/GitHub) that is **Socialite** — you are the OAuth *client* of another provider, not a server. Socialite + Sanctum combine easily."),
    ]),
  ],
  quiz: [
    { q: t("SPA على `app.shop.com` والـ API على `api.shop.com`. أأمن اختيار؟", "SPA on `app.shop.com`, API on `api.shop.com`. Safest choice?"),
      options: [t("Sanctum token في localStorage", "Sanctum token in localStorage"), t("Sanctum SPA cookie auth", "Sanctum SPA cookie auth"), t("Passport password grant", "Passport password grant"), t("Basic auth", "Basic auth")],
      answer: 1, explanation: t("نفس الـ site، فالـ HttpOnly cookie + CSRF أأمن من token يقدر الـ JS يقراه.", "Same site, so an HttpOnly cookie + CSRF is safer than a token readable by JS."), difficulty: 'intermediate' },
    { q: t("Sanctum بيخزن الـ token إزاي في الـ DB؟", "How does Sanctum store tokens in the DB?"),
      options: [t("Plain text", "Plain text"), t("SHA-256 hash", "SHA-256 hash"), t("Encrypted reversible", "Reversibly encrypted"), t("JWT", "JWT")],
      answer: 1, explanation: t("الـ plain text بيظهر مرة واحدة للـ client؛ الـ DB فيها hash بس.", "Plain text is shown once to the client; the DB stores only the hash."), difficulty: 'beginner' },
    { q: t("Service داخلية محتاجة تكلم الـ API من غير user. الـ grant المناسب في Passport؟", "An internal service must call the API without a user. Which Passport grant?"),
      options: ['Authorization Code', 'Client Credentials', 'Implicit', 'Password'],
      answer: 1, explanation: t("Client Credentials معمول للـ machine-to-machine.", "Client Credentials is built for machine-to-machine."), difficulty: 'intermediate' },
    { q: t("`tokenCan('x')` بيرجع إيه لـ request جاي بـ Sanctum session cookie؟", "What does `tokenCan('x')` return for a Sanctum session-cookie request?"),
      options: ['false', 'true', 'null', t("Exception", "An exception")],
      answer: 1, explanation: t("الـ session requests بتاخد `TransientToken` اللي كل abilities بتاعته true.", "Session requests get a `TransientToken` whose abilities are all true."), difficulty: 'advanced' },
  ],
  exercises: [
    {
      title: t("إدارة أجهزة المستخدم", "User device management"), difficulty: 'intermediate',
      requirements: [
        t("`GET /api/v1/devices` يرجع tokens المستخدم (الاسم، آخر استخدام، الجهاز الحالي)", "`GET /api/v1/devices` lists the user's tokens (name, last used, current device)"),
        t("`DELETE /api/v1/devices/{id}` يلغي token معين للمستخدم ده بس", "`DELETE /api/v1/devices/{id}` revokes a specific token belonging to this user only"),
        t("`DELETE /api/v1/devices` يلغي كل الأجهزة ما عدا الحالي", "`DELETE /api/v1/devices` revokes all devices except the current one"),
      ],
      solution: { lang: 'php', code: `<?php
class DeviceController
{
    public function index(Request $request)
    {
        $currentId = $request->user()->currentAccessToken()->id;

        return $request->user()->tokens()->latest('last_used_at')->get()
            ->map(fn ($t) => [
                'id' => $t->id,
                'name' => $t->name,
                'last_used_at' => $t->last_used_at,
                'current' => $t->id === $currentId,
            ]);
    }

    public function destroy(Request $request, int $id)
    {
        $request->user()->tokens()->whereKey($id)->firstOrFail()->delete();
        return response()->noContent();
    }

    public function destroyOthers(Request $request)
    {
        $request->user()->tokens()
            ->whereKeyNot($request->user()->currentAccessToken()->id)
            ->delete();
        return response()->noContent();
    }
}` },
      explanation: t("الـ query دايماً بتبدأ من `$request->user()->tokens()` فمستحيل user يلغي token حد تاني (IDOR). `firstOrFail` بيرجع 404 لو الـ token مش بتاعه.", "Queries always start from `$request->user()->tokens()`, making it impossible to revoke another user's token (IDOR). `firstOrFail` returns 404 for foreign tokens."),
    },
  ],
  interview: [
    { q: t("إمتى تختار Passport بدل Sanctum؟", "When would you choose Passport over Sanctum?"),
      a: t("لما تحتاج OAuth2 حقيقي: third-party developers بيبنوا apps على حسابات المستخدمين (consent + scopes)، SSO بين منتجات، أو client credentials لـ M2M بـ standard. لو الـ clients كلها بتاعتك، Sanctum أبسط وكفاية.",
        "When you need real OAuth2: third-party developers building on users' accounts (consent + scopes), SSO across products, or standards-based client credentials for M2M. If every client is yours, Sanctum is simpler and sufficient."),
      level: 'mid', kind: 'concept' },
    { q: t("الـ SPA بترجع 419 بعد الـ login على production بس. هتعمل debug إزاي؟", "The SPA gets 419 after login only in production. How do you debug?"),
      a: t("أشيك: هل `/sanctum/csrf-cookie` اتنادى وبيرجع `XSRF-TOKEN`؟ الـ `SESSION_DOMAIN` (`.example.com`)، الـ `SANCTUM_STATEFUL_DOMAINS` فيها الـ domain بالظبط، `SESSION_SECURE_COOKIE=true` مع HTTPS، الـ CORS `supports_credentials`، والـ axios `withCredentials`. وأشوف الـ cookies في DevTools هل اتعملها block بسبب SameSite.",
        "Check: is `/sanctum/csrf-cookie` called and returning `XSRF-TOKEN`? `SESSION_DOMAIN` (`.example.com`), the exact domain in `SANCTUM_STATEFUL_DOMAINS`, `SESSION_SECURE_COOKIE=true` with HTTPS, CORS `supports_credentials`, and axios `withCredentials`. Then inspect the cookies in DevTools for SameSite blocking."),
      level: 'advanced', kind: 'debugging' },
    { q: t("Sanctum مفيهوش refresh tokens. إزاي تتعامل مع ده في موبايل app؟", "Sanctum has no refresh tokens. How do you handle that in a mobile app?"),
      a: t("token لكل جهاز بـ expiration معقول (مثلاً 30-90 يوم) + rotation: endpoint بيصدر token جديد ويمسح القديم وهو لسه صالح. تخزينه في Keychain/Keystore، وصفحة أجهزة للـ revoke. لو محتاج access tokens قصيرة جداً مع refresh، ده سبب منطقي لـ Passport.",
        "One token per device with a reasonable expiry (e.g. 30–90 days) plus rotation: an endpoint issues a new token and deletes the old one while it is still valid. Store it in the Keychain/Keystore and offer a devices page for revocation. If you truly need very short access tokens with refresh, that is a sound reason for Passport."),
      level: 'advanced', kind: 'scenario' },
  ],
  related: ['laravel-authentication', 'laravel-authorization', 'laravel-api-design', 'laravel-project-auth-api', 'security'],
  realWorld: [
    t("تطبيق موبايل بـ token لكل جهاز وصفحة \"الأجهزة المتصلة\"", "A mobile app with one token per device and a \"connected devices\" page"),
    t("Dashboard بـ Angular على subdomain بيستخدم Sanctum cookies", "An Angular dashboard on a subdomain using Sanctum cookies"),
    t("منصة بتسمح لـ partners يبنوا integrations بـ OAuth2 عن طريق Passport", "A platform letting partners build OAuth2 integrations via Passport"),
  ],
};

const lessons: Lesson[] = [authentication, sanctumPassport];
export default lessons;
