import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مشاريع عملية', 'Projects');

const lesson: Lesson = {
  id: 'laravel-project-auth-api',
  title: t('مشروع 1: Authentication REST API بـ Sanctum', 'Project 1: An Authentication REST API with Sanctum'),
  summary: t(
    'هنبني API كامل للـ auth: register و login و logout و refresh للـ tokens و email verification و password reset و إدارة الأجهزة — بـ Laravel 12 و Sanctum و Form Requests و Pest، مع شرح كل قرار.',
    'We build a complete auth API: register, login, logout, token rotation, email verification, password reset and device management — with Laravel 12, Sanctum, Form Requests and Pest, explaining every decision.',
  ),
  difficulty: 'intermediate',
  minutes: 25,
  group: G,
  prerequisites: ['laravel-sanctum-passport', 'laravel-validation', 'laravel-api-resources'],
  objectives: [
    t('تحول requirements الـ auth لـ endpoints و DB schema واضحين', 'Turn auth requirements into clear endpoints and a DB schema'),
    t('تفصل الـ logic في `AuthService` بعيد عن الـ controllers', 'Separate logic into an `AuthService` away from controllers'),
    t('تأمن الـ login بـ rate limiting و token expiry و abilities', 'Secure login with rate limiting, token expiry and abilities'),
    t('تكتب Pest feature tests لكل الـ flows وتعمل deploy صح', 'Write Pest feature tests for every flow and deploy correctly'),
  ],
  sections: [
    sec('requirements', t('الـ Requirements والـ Endpoints', 'Requirements and endpoints'), [
      p(
        "بص، العميل عنده mobile app و SPA ومحتاج backend واحد للـ auth. قبل ما نكتب سطر كود، بنكتب الـ requirements ونحولها لـ endpoints. ده بيوفر عليك إعادة كتابة كتير بعدين.",
        'The client has a mobile app and an SPA and needs one auth backend. Before writing a line of code we list the requirements and turn them into endpoints. This saves a lot of rewriting later.',
      ),
      ul(
        ['المستخدم يعمل register بـ name و email و password، وبيوصله email تفعيل.', 'A user registers with name, email and password and receives a verification email.'],
        ['Login بيرجع token صالح لمدة محددة، ومربوط باسم الجهاز.', 'Login returns a token valid for a limited time, tied to a device name.'],
        ['المستخدم يشوف أجهزته ويقدر يعمل logout من جهاز معين أو من كله.', 'Users can list their devices and log out of one device or all of them.'],
        ['Forgot / reset password بالـ email.', 'Forgot / reset password via email.'],
        ['حماية من الـ brute force: 5 محاولات في الدقيقة لكل email + IP.', 'Brute-force protection: 5 attempts per minute per email + IP.'],
      ),
      table(
        [t('Method', 'Method'), 'Endpoint', t('الوصف', 'Description'), 'Auth'],
        ['POST', '/api/v1/auth/register', t('حساب جديد + token', 'New account + token'), t('لا', 'No')],
        ['POST', '/api/v1/auth/login', t('token جديد للجهاز', 'New token for the device'), t('لا', 'No')],
        ['POST', '/api/v1/auth/logout', t('يمسح الـ token الحالي', 'Revokes the current token'), 'Sanctum'],
        ['GET', '/api/v1/auth/me', t('بيانات المستخدم', 'Current user'), 'Sanctum'],
        ['GET', '/api/v1/auth/devices', t('الأجهزة (tokens)', 'Devices (tokens)'), 'Sanctum'],
        ['DELETE', '/api/v1/auth/devices/{id}', t('logout من جهاز', 'Log out a device'), 'Sanctum'],
        ['POST', '/api/v1/auth/forgot-password', t('يبعت لينك reset', 'Sends a reset link'), t('لا', 'No')],
        ['POST', '/api/v1/auth/reset-password', t('يغير الـ password', 'Changes the password'), t('لا', 'No')],
        ['GET', '/api/v1/auth/verify-email/{id}/{hash}', t('signed URL للتفعيل', 'Signed verification URL'), 'Signed'],
      ),
      tip(
        "ليه tokens مش sessions؟ عشان عندنا mobile app، والـ mobile مابيتعاملش مع cookies بسهولة. لو العميل SPA بس على نفس الـ domain، Sanctum بالـ cookie (stateful) أأمن لأن الـ token مش متخزن في JavaScript. شوف [[laravel-sanctum-passport]].",
        'Why tokens instead of sessions? Because of the mobile app, which does not handle cookies easily. If the only client were an SPA on the same domain, Sanctum cookie (stateful) auth would be safer because no token lives in JavaScript. See [[laravel-sanctum-passport]].',
      ),
    ]),
    sec('db-design', t('تصميم الـ Database', 'Database design'), [
      p(
        "معظم الجداول جاية جاهزة مع Laravel: `users` و `password_reset_tokens` و `personal_access_tokens` (من `php artisan install:api`). إحنا بس بنفهمها ونضيف اللي ناقص.",
        'Most tables ship with Laravel: `users`, `password_reset_tokens` and `personal_access_tokens` (from `php artisan install:api`). We just understand them and add what is missing.',
      ),
      diagram(`
        erDiagram
          USERS ||--o{ PERSONAL_ACCESS_TOKENS : "owns (morph)"
          USERS ||--o| PASSWORD_RESET_TOKENS : "may have"
          USERS {
            bigint id PK
            string name
            string email UK
            timestamp email_verified_at
            string password
            timestamp last_login_at
          }
          PERSONAL_ACCESS_TOKENS {
            bigint id PK
            string tokenable_type
            bigint tokenable_id
            string name
            string token UK "sha256 hash"
            text abilities
            timestamp last_used_at
            timestamp expires_at
          }
          PASSWORD_RESET_TOKENS {
            string email PK
            string token "hashed"
            timestamp created_at
          }
      `, t('الـ tokens polymorphic عشان أي model ممكن يبقى له tokens.', 'Tokens are polymorphic so any model can own tokens.')),
      code('bash', `
        laravel new auth-api --pest --database=mysql
        cd auth-api
        php artisan install:api
        php artisan make:migration add_last_login_at_to_users_table
      `, {
        notes: [
          [1, '`--pest` بيجهز Pest بدل PHPUnit من الأول.', '`--pest` sets up Pest instead of PHPUnit from the start.'],
          [3, 'بيسطب Sanctum ويعمل `routes/api.php` والـ migration بتاعة الـ tokens.', 'Installs Sanctum and creates `routes/api.php` and the tokens migration.'],
        ],
      }),
      code('php', `
        <?php
        use Illuminate\\Database\\Migrations\\Migration;
        use Illuminate\\Database\\Schema\\Blueprint;
        use Illuminate\\Support\\Facades\\Schema;

        return new class extends Migration {
            public function up(): void
            {
                Schema::table('users', function (Blueprint $table) {
                    $table->timestamp('last_login_at')->nullable()->after('password');
                });
            }

            public function down(): void
            {
                Schema::table('users', fn (Blueprint $table) => $table->dropColumn('last_login_at'));
            }
        };
      `, {
        notes: [
          [10, 'nullable عشان المستخدمين الموجودين مايكسروش الـ migration.', 'Nullable so existing users do not break the migration.'],
        ],
      }),
      p(
        "خلي بالك: Sanctum مش بيخزن الـ token نفسه، بيخزن الـ SHA-256 hash بتاعه. اللي بيرجع للعميل شكله `5|abc...` — الرقم ده الـ id والباقي الـ secret. لو الـ DB اتسربت، الـ tokens مش هتنفع.",
        'Note: Sanctum does not store the token itself, only its SHA-256 hash. The client receives something like `5|abc...` — the number is the id and the rest is the secret. If the DB leaks, the tokens are useless.',
      ),
    ]),
    sec('models', t('الـ Model والعلاقات', 'Model and relationships'), [
      code('php', `
        <?php
        namespace App\\Models;

        use Illuminate\\Contracts\\Auth\\MustVerifyEmail;
        use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;
        use Illuminate\\Foundation\\Auth\\User as Authenticatable;
        use Illuminate\\Notifications\\Notifiable;
        use Laravel\\Sanctum\\HasApiTokens;

        class User extends Authenticatable implements MustVerifyEmail
        {
            use HasApiTokens, HasFactory, Notifiable;

            protected $fillable = ['name', 'email', 'password'];

            protected $hidden = ['password', 'remember_token'];

            protected function casts(): array
            {
                return [
                    'email_verified_at' => 'datetime',
                    'last_login_at' => 'datetime',
                    'password' => 'hashed',
                ];
            }
        }
      `, {
        notes: [
          [10, '`MustVerifyEmail` بيخلي الـ `Registered` event يبعت email تفعيل تلقائي.', '`MustVerifyEmail` makes the `Registered` event send a verification email automatically.'],
          [12, '`HasApiTokens` بيضيف `tokens()` (morphMany) و `createToken()`.', '`HasApiTokens` adds `tokens()` (morphMany) and `createToken()`.'],
          [14, '`last_login_at` مش fillable: بنحدده إحنا بس، مش من الـ request.', '`last_login_at` is not fillable: only we set it, never the request.'],
          [23, 'الـ `hashed` cast بيعمل hash تلقائي لأي password بيتحط.', 'The `hashed` cast hashes any password assigned automatically.'],
        ],
      }),
      version(
        "Laravel 11+: الـ casts بقت method اسمها `casts()` بدل الـ property `$casts`، والـ `hashed` cast موجود من Laravel 10.",
        'Laravel 11+: casts are declared in a `casts()` method instead of the `$casts` property; the `hashed` cast exists since Laravel 10.',
      ),
    ]),
    sec('validation', t('الـ Validation بـ Form Requests', 'Validation with Form Requests'), [
      code('php', `
        <?php
        namespace App\\Http\\Requests\\Auth;

        use Illuminate\\Foundation\\Http\\FormRequest;
        use Illuminate\\Validation\\Rules\\Password;

        class RegisterRequest extends FormRequest
        {
            public function authorize(): bool
            {
                return true;
            }

            public function rules(): array
            {
                return [
                    'name' => ['required', 'string', 'max:100'],
                    'email' => ['required', 'string', 'lowercase', 'email:rfc', 'max:255', 'unique:users,email'],
                    'password' => ['required', 'confirmed', Password::defaults()],
                    'device_name' => ['required', 'string', 'max:100'],
                ];
            }
        }
      `, {
        notes: [
          [18, '`lowercase` بيمنع حسابين لنفس الـ email بحروف مختلفة.', '`lowercase` prevents two accounts for the same email with different casing.'],
          [19, '`Password::defaults()` بيقرأ policy واحدة متعرفة في `AppServiceProvider`.', '`Password::defaults()` reads one policy defined in `AppServiceProvider`.'],
          [20, 'اسم الجهاز بيتخزن كاسم للـ token عشان شاشة الأجهزة.', 'The device name becomes the token name for the devices screen.'],
        ],
      }),
      code('php', `
        <?php
        // app/Providers/AppServiceProvider.php
        public function boot(): void
        {
            Password::defaults(fn () => app()->isProduction()
                ? Password::min(10)->letters()->mixedCase()->numbers()->uncompromised()
                : Password::min(8));

            RateLimiter::for('login', function (Request $request) {
                $key = Str::lower($request->input('email')).'|'.$request->ip();

                return Limit::perMinute(5)->by($key);
            });
        }
      `, {
        notes: [
          [6, '`uncompromised()` بيتأكد إن الـ password مش في تسريبات Have I Been Pwned (k-anonymity).', '`uncompromised()` checks the password is not in Have I Been Pwned leaks (k-anonymity).'],
          [10, 'المفتاح email + IP: المهاجم مايقدرش يجرب على email واحد من IP واحد بسرعة.', 'Keying on email + IP stops fast guessing against one email from one IP.'],
        ],
      }),
      p(
        "الـ `LoginRequest` نفس الفكرة: `email` و `password` و `device_name` بس `required` من غير `unique`. الـ Form Request بيرجع 422 بـ JSON تلقائي لو العميل باعت `Accept: application/json`. تفاصيل أكتر في [[laravel-validation]].",
        'The `LoginRequest` follows the same idea: `email`, `password` and `device_name`, required without `unique`. A Form Request returns a 422 JSON response automatically when the client sends `Accept: application/json`. More in [[laravel-validation]].',
      ),
    ]),
    sec('service-controller', t('الـ Service والـ Controller', 'Service and controller'), [
      p(
        "القاعدة: الـ controller رفيع — ياخد الـ request المتحقق منه، يكلم service، ويرجع resource. الـ service هي اللي فيها الـ business logic، وده بيخليها قابلة للـ reuse (من Artisan command أو job) وسهلة في الـ testing.",
        'The rule: the controller stays thin — it takes the validated request, calls a service and returns a resource. The service holds the business logic, making it reusable (from an Artisan command or a job) and easy to test.',
      ),
      code('php', `
        <?php
        namespace App\\Services;

        use App\\Models\\User;
        use Illuminate\\Auth\\Events\\Registered;
        use Illuminate\\Support\\Facades\\DB;
        use Illuminate\\Support\\Facades\\Hash;
        use Illuminate\\Validation\\ValidationException;

        class AuthService
        {
            public function register(array $data): array
            {
                $user = DB::transaction(fn () => User::create([
                    'name' => $data['name'],
                    'email' => $data['email'],
                    'password' => $data['password'],
                ]));

                event(new Registered($user));

                return [$user, $this->issueToken($user, $data['device_name'])];
            }

            public function login(string $email, string $password, string $device): array
            {
                $user = User::where('email', $email)->first();

                if (! $user || ! Hash::check($password, $user->password)) {
                    throw ValidationException::withMessages([
                        'email' => __('auth.failed'),
                    ]);
                }

                $user->forceFill(['last_login_at' => now()])->save();

                return [$user, $this->issueToken($user, $device)];
            }

            private function issueToken(User $user, string $device): string
            {
                $abilities = $user->hasVerifiedEmail() ? ['*'] : ['profile:read'];

                return $user->createToken($device, $abilities, now()->addDays(30))->plainTextToken;
            }
        }
      `, {
        notes: [
          [17, 'الـ password بيتعمله hash بالـ cast، مش محتاجين `Hash::make` هنا.', 'The password is hashed by the cast; no `Hash::make` needed here.'],
          [20, '`Registered` بيشغل listener جاهز بيبعت email التفعيل.', '`Registered` triggers a built-in listener that sends the verification email.'],
          [30, 'نفس الرسالة لو الـ email غلط أو الـ password غلط: مانكشفش مين عنده حساب.', 'Same message for a wrong email or wrong password: we never reveal who has an account.'],
          [42, 'مستخدم لسه مافعلش الـ email ياخد token بصلاحيات محدودة.', 'A user who has not verified gets a token with limited abilities.'],
          [44, 'تالت parameter = `expires_at` للـ token ده بالذات.', 'The third parameter sets `expires_at` for this specific token.'],
        ],
      }),
      code('php', `
        <?php
        namespace App\\Http\\Controllers\\Api\\V1;

        use App\\Http\\Controllers\\Controller;
        use App\\Http\\Requests\\Auth\\LoginRequest;
        use App\\Http\\Requests\\Auth\\RegisterRequest;
        use App\\Http\\Resources\\UserResource;
        use App\\Services\\AuthService;
        use Illuminate\\Http\\JsonResponse;
        use Illuminate\\Http\\Request;

        class AuthController extends Controller
        {
            public function __construct(private AuthService $auth) {}

            public function register(RegisterRequest $request): JsonResponse
            {
                [$user, $token] = $this->auth->register($request->validated());

                return response()->json([
                    'user' => new UserResource($user),
                    'token' => $token,
                ], 201);
            }

            public function login(LoginRequest $request): JsonResponse
            {
                [$user, $token] = $this->auth->login(
                    $request->string('email')->lower(),
                    $request->string('password'),
                    $request->string('device_name'),
                );

                return response()->json(['user' => new UserResource($user), 'token' => $token]);
            }

            public function me(Request $request): UserResource
            {
                return new UserResource($request->user());
            }

            public function logout(Request $request): JsonResponse
            {
                $request->user()->currentAccessToken()->delete();

                return response()->json(status: 204);
            }
        }
      `, {
        notes: [
          [14, 'الـ container بيحقن الـ `AuthService` تلقائي (constructor injection).', 'The container injects `AuthService` automatically (constructor injection).'],
          [18, '`validated()` بس — عمرك ما تبعت `$request->all()` لـ `create`.', 'Only `validated()` — never pass `$request->all()` to `create`.'],
          [44, 'بيمسح الـ token اللي اتعمل بيه الـ request ده بس، مش باقي الأجهزة.', 'Deletes only the token used for this request, not other devices.'],
        ],
      }),
      code('php', `
        <?php
        // routes/api.php
        use App\\Http\\Controllers\\Api\\V1\\AuthController;
        use App\\Http\\Controllers\\Api\\V1\\DeviceController;
        use App\\Http\\Controllers\\Api\\V1\\PasswordResetController;
        use App\\Http\\Controllers\\Api\\V1\\VerifyEmailController;

        Route::prefix('v1/auth')->group(function () {
            Route::post('register', [AuthController::class, 'register'])->middleware('throttle:10,1');
            Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
            Route::post('forgot-password', [PasswordResetController::class, 'send'])->middleware('throttle:5,1');
            Route::post('reset-password', [PasswordResetController::class, 'reset']);
            Route::get('verify-email/{id}/{hash}', VerifyEmailController::class)
                ->middleware('signed')->name('verification.verify');

            Route::middleware('auth:sanctum')->group(function () {
                Route::get('me', [AuthController::class, 'me']);
                Route::post('logout', [AuthController::class, 'logout']);
                Route::get('devices', [DeviceController::class, 'index']);
                Route::delete('devices/{tokenId}', [DeviceController::class, 'destroy']);
            });
        });
      `, {
        notes: [
          [10, '`throttle:login` بيستخدم الـ limiter اللي عرفناه بالاسم.', '`throttle:login` uses the named limiter we defined.'],
          [14, '`signed` بيرفض أي URL اتعدل أو انتهت صلاحيته.', '`signed` rejects any tampered or expired URL.'],
          [14, 'الاسم `verification.verify` هو اللي الـ notification الجاهزة بتبني بيه اللينك.', 'The name `verification.verify` is what the built-in notification uses to build the link.'],
        ],
      }),
      code('php', `
        <?php
        // DeviceController::destroy
        public function destroy(Request $request, int $tokenId): JsonResponse
        {
            $deleted = $request->user()->tokens()->whereKey($tokenId)->delete();

            abort_if($deleted === 0, 404);

            return response()->json(status: 204);
        }

        // PasswordResetController::reset
        public function reset(ResetPasswordRequest $request): JsonResponse
        {
            $status = Password::reset($request->validated(), function (User $user, string $password) {
                $user->forceFill(['password' => $password])->save();
                $user->tokens()->delete();
            });

            return $status === Password::PASSWORD_RESET
                ? response()->json(['message' => __($status)])
                : response()->json(['message' => __($status)], 422);
        }
      `, {
        notes: [
          [5, 'الـ query من خلال `tokens()` بتاعة المستخدم: مستحيل يمسح token بتاع حد تاني (IDOR).', 'Querying through the user\'s `tokens()` makes deleting someone else\'s token impossible (IDOR).'],
          [17, 'بعد تغيير الـ password بنمسح كل الـ tokens: لو حد سرق token قديم يتقفل.', 'After a password change we revoke every token: a stolen old token is cut off.'],
        ],
      }),
    ]),
    sec('security', t('الأمان', 'Security'), [
      table(
        [t('الخطر', 'Threat'), t('الحماية في المشروع', 'Mitigation in this project')],
        ['Brute force', t('`throttle:login` بالـ email + IP', '`throttle:login` keyed by email + IP')],
        ['User enumeration', t('رسالة واحدة للـ login الغلط، و forgot-password بيرجع نفس الرد دايما', 'One message for failed logins; forgot-password always returns the same reply')],
        [t('Token مسروق', 'Stolen token'), t('expiry 30 يوم، revoke لكل جهاز، revoke الكل بعد reset', '30-day expiry, per-device revoke, revoke all after reset')],
        [t('DB leak', 'DB leak'), t('bcrypt/argon للـ passwords و SHA-256 للـ tokens', 'bcrypt/argon for passwords and SHA-256 for tokens')],
        ['Mass assignment', t('`$fillable` + `validated()`', '`$fillable` + `validated()`')],
        [t('Email مش متفعل', 'Unverified email'), t('abilities محدودة + middleware `verified` على الـ routes الحساسة', 'Limited abilities + `verified` middleware on sensitive routes')],
      ),
      code('php', `
        <?php
        // config/sanctum.php
        'expiration' => 60 * 24 * 30, // minutes, a global upper bound

        // routes/console.php
        Schedule::command('sanctum:prune-expired --hours=24')->daily();
      `, {
        notes: [
          [3, 'حد أقصى عام؛ الـ `expires_at` لكل token بيقدر يبقى أقل.', 'A global ceiling; each token\'s `expires_at` can be shorter.'],
          [6, 'بيمسح الـ tokens المنتهية عشان الجدول مايكبرش للأبد.', 'Deletes expired tokens so the table does not grow forever.'],
        ],
      }),
      warn(
        "ماتخزنش الـ token في `localStorage` في الـ SPA لو تقدر تتجنب ده — أي XSS يسرقه. للـ SPA على نفس الـ domain استخدم Sanctum stateful cookies، وسيب الـ tokens للـ mobile.",
        'Avoid storing the token in `localStorage` in an SPA when you can — any XSS steals it. For an SPA on the same domain use Sanctum stateful cookies and keep tokens for mobile.',
      ),
      mistake(
        "إنك ترجع `'Email not found'` و `'Wrong password'` كرسالتين مختلفتين. ده بيدي المهاجم list بالـ emails المسجلة.",
        "Returning `'Email not found'` and `'Wrong password'` as different messages. That hands an attacker a list of registered emails.",
      ),
    ]),
    sec('testing', t('الـ Testing بـ Pest', 'Testing with Pest'), [
      code('php', `
        <?php
        use App\\Models\\User;
        use Illuminate\\Auth\\Notifications\\VerifyEmail;
        use Illuminate\\Support\\Facades\\Notification;
        use Laravel\\Sanctum\\Sanctum;

        it('registers a user and sends verification email', function () {
            Notification::fake();

            $this->postJson('/api/v1/auth/register', [
                'name' => 'Mona',
                'email' => 'mona@example.com',
                'password' => 'secret-Pass-123',
                'password_confirmation' => 'secret-Pass-123',
                'device_name' => 'iPhone',
            ])->assertCreated()->assertJsonStructure(['user' => ['id', 'email'], 'token']);

            $user = User::firstWhere('email', 'mona@example.com');
            Notification::assertSentTo($user, VerifyEmail::class);
        });

        it('rejects wrong credentials with a generic message', function () {
            User::factory()->create(['email' => 'a@b.com']);

            $this->postJson('/api/v1/auth/login', [
                'email' => 'a@b.com', 'password' => 'nope', 'device_name' => 'web',
            ])->assertUnprocessable()->assertJsonValidationErrors('email');
        });

        it('throttles after five failed attempts', function () {
            $payload = ['email' => 'x@y.com', 'password' => 'bad', 'device_name' => 'web'];

            foreach (range(1, 5) as $i) {
                $this->postJson('/api/v1/auth/login', $payload);
            }

            $this->postJson('/api/v1/auth/login', $payload)->assertTooManyRequests();
        });

        it('logs out only the current device', function () {
            $user = User::factory()->create();
            $user->createToken('laptop');
            $phone = $user->createToken('phone')->plainTextToken;

            $this->withToken($phone)->postJson('/api/v1/auth/logout')->assertNoContent();

            expect($user->tokens()->pluck('name')->all())->toBe(['laptop']);
        });

        it('cannot delete another user\\'s device', function () {
            $other = User::factory()->create();
            $token = $other->createToken('tablet')->accessToken;

            Sanctum::actingAs(User::factory()->create());

            $this->deleteJson("/api/v1/auth/devices/{$token->id}")->assertNotFound();
        });
      `, {
        notes: [
          [8, '`Notification::fake()` بيمنع إرسال حقيقي ويسجل اللي اتبعت.', '`Notification::fake()` prevents real sending and records what was sent.'],
          [27, '`assertJsonValidationErrors` بيتأكد من شكل الـ 422.', '`assertJsonValidationErrors` asserts the 422 shape.'],
          [37, 'المحاولة السادسة = 429.', 'The sixth attempt returns 429.'],
          [45, '`withToken` بيبعت `Authorization: Bearer` حقيقي، عشان نختبر الـ token نفسه.', '`withToken` sends a real `Authorization: Bearer` header so we test the token itself.'],
          [54, '`Sanctum::actingAs` أسرع لما مش محتاج تختبر الـ token نفسه.', '`Sanctum::actingAs` is faster when the token itself is not under test.'],
        ],
        output: `PASS  Tests\\Feature\\AuthTest
✓ it registers a user and sends verification email
✓ it rejects wrong credentials with a generic message
✓ it throttles after five failed attempts
✓ it logs out only the current device
✓ it cannot delete another user's device

Tests: 5 passed`,
      }),
      tip(
        "الـ `tests/Pest.php` في Laravel 12 فيه `pest()->extend(Tests\\TestCase::class)->use(RefreshDatabase::class)->in('Feature')` — فكل feature test بيبدأ بـ DB نضيفة. تفاصيل في [[laravel-testing]].",
        "In Laravel 12, `tests/Pest.php` contains `pest()->extend(Tests\\TestCase::class)->use(RefreshDatabase::class)->in('Feature')` — so every feature test starts with a clean DB. More in [[laravel-testing]].",
      ),
    ]),
    sec('deployment', t('الـ Deployment', 'Deployment'), [
      ol(
        ['`APP_DEBUG=false` و `APP_URL` و `FRONTEND_URL` صح (لينكات الـ reset بتروح للـ frontend).', '`APP_DEBUG=false`, plus correct `APP_URL` and `FRONTEND_URL` (reset links go to the frontend).'],
        ['`QUEUE_CONNECTION=redis` وخلي الـ `VerifyEmail` و reset notifications `ShouldQueue` عشان الـ register مايستناش الـ SMTP.', '`QUEUE_CONNECTION=redis`, and make verification and reset notifications `ShouldQueue` so register never waits on SMTP.'],
        ['`CACHE_STORE=redis` لأن الـ rate limiter بيعتمد على الـ cache — لازم يبقى مشترك بين السيرفرات.', '`CACHE_STORE=redis` because the rate limiter relies on the cache — it must be shared across servers.'],
        ['`php artisan migrate --force && php artisan optimize` في الـ deploy script.', '`php artisan migrate --force && php artisan optimize` in the deploy script.'],
        ['الـ scheduler شغال عشان `sanctum:prune-expired`.', 'The scheduler runs so `sanctum:prune-expired` fires.'],
      ),
      code('php', `
        <?php
        // AppServiceProvider::boot — reset links point to the SPA, not the API
        ResetPassword::createUrlUsing(fn (User $user, string $token) =>
            config('app.frontend_url')."/reset-password?token={$token}&email=".urlencode($user->email));
      `, {
        notes: [
          [3, 'الـ API مالوش صفحة reset؛ الـ frontend بياخد الـ token ويبعته لـ `/reset-password`.', 'The API has no reset page; the frontend takes the token and posts it to `/reset-password`.'],
        ],
      }),
      mistake(
        "الـ rate limiter على `CACHE_STORE=file` ورا load balancer: كل server بيعد لوحده، فالمهاجم بياخد 5 محاولات × عدد السيرفرات.",
        'A rate limiter on `CACHE_STORE=file` behind a load balancer: each server counts separately, so the attacker gets 5 attempts × the number of servers.',
      ),
      best(
        "اعتبر الـ auth API أول حاجة تتعمل لها tests كاملة وأول حاجة تتراقب: نبه على ارتفاع الـ 401/429 فجأة لأنه غالبا هجوم أو bug في العميل. خطوات الـ deploy الكاملة في [[laravel-deployment]].",
        'Treat the auth API as the first thing fully tested and monitored: alert on sudden spikes of 401/429 since they usually mean an attack or a client bug. The full deployment steps are in [[laravel-deployment]].',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه بنحط الـ email + IP في مفتاح الـ rate limiter؟', 'Why key the login rate limiter on email + IP?'),
      options: [
        t('عشان أسرع', 'Because it is faster'),
        t('عشان نحد التخمين على حساب معين من غير ما نقفل كل المستخدمين ورا نفس الـ IP', 'To limit guessing on one account without blocking everyone behind the same IP'),
        t('Laravel بيطلب كده', 'Laravel requires it'),
      ],
      answer: 1,
      explanation: t('مفتاح بالـ IP بس بيقفل شركة كاملة ورا NAT، ومفتاح بالـ email بس بيسمح لأي حد يقفل حساب حد تاني.', 'An IP-only key blocks a whole office behind NAT; an email-only key lets anyone lock out someone else.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Sanctum بيخزن إيه في عمود `token`؟', 'What does Sanctum store in the `token` column?'),
      options: [t('الـ token نفسه', 'The raw token'), t('SHA-256 hash للـ token', 'A SHA-256 hash of the token'), t('JWT', 'A JWT')],
      answer: 1,
      explanation: t('الـ plain text بيرجع مرة واحدة بس للعميل؛ الـ DB فيها الـ hash.', 'The plain text is returned once to the client; the DB holds the hash.'),
      difficulty: 'beginner',
    },
    {
      q: t('بعد `Password::reset` ناجح، ليه نمسح كل الـ tokens؟', 'After a successful `Password::reset`, why delete all tokens?'),
      options: [t('توفير مساحة', 'To save space'), t('لو كان في token مسروق، تغيير الـ password لازم يقفله', 'If a token was stolen, changing the password must cut it off'), t('مش ضروري', 'It is unnecessary')],
      answer: 1,
      explanation: t('المستخدم غالبا بيغير الـ password لأنه شاكك إن حسابه اتخترق.', 'Users often reset because they suspect a compromise.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إزاي `DeviceController::destroy` بيمنع IDOR؟', 'How does `DeviceController::destroy` prevent IDOR?'),
      options: [t('بـ policy', 'With a policy'), t('الـ query بتمر من `$request->user()->tokens()`', 'The query goes through `$request->user()->tokens()`'), t('بـ CSRF', 'With CSRF')],
      answer: 1,
      explanation: t('الـ scoping بالعلاقة بيضمن إن الـ id لازم يكون تبع المستخدم الحالي.', 'Scoping through the relationship guarantees the id belongs to the current user.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Endpoint لتغيير الـ password', 'A change-password endpoint'),
      difficulty: 'intermediate',
      requirements: [
        t('`PUT /api/v1/auth/password` بياخد `current_password` و `password` و `password_confirmation`', '`PUT /api/v1/auth/password` takes `current_password`, `password` and `password_confirmation`'),
        t('يتحقق من الـ password الحالي بقاعدة جاهزة', 'Validate the current password with a built-in rule'),
        t('يمسح كل الـ tokens ما عدا الحالي', 'Revoke every token except the current one'),
        t('Pest test يثبت إن الأجهزة التانية اتقفلت', 'A Pest test proving other devices were revoked'),
      ],
      hints: [t('فيه rule اسمها `current_password:sanctum`.', 'There is a rule called `current_password:sanctum`.')],
      expected: t('204 والـ token الحالي لسه شغال والباقي اتمسح.', '204, the current token still works and the rest are gone.'),
      solution: {
        lang: 'php',
        code: `<?php
// UpdatePasswordRequest::rules()
return [
    'current_password' => ['required', 'current_password:sanctum'],
    'password' => ['required', 'confirmed', Password::defaults(), 'different:current_password'],
];

// AuthController
public function updatePassword(UpdatePasswordRequest $request): JsonResponse
{
    $user = $request->user();
    $user->update(['password' => $request->validated('password')]);
    $user->tokens()->whereKeyNot($user->currentAccessToken()->id)->delete();

    return response()->json(status: 204);
}

// Test
it('revokes other devices after password change', function () {
    $user = User::factory()->create(['password' => 'Old-pass-123']);
    $user->createToken('laptop');
    $phone = $user->createToken('phone')->plainTextToken;

    $this->withToken($phone)->putJson('/api/v1/auth/password', [
        'current_password' => 'Old-pass-123',
        'password' => 'New-pass-456!',
        'password_confirmation' => 'New-pass-456!',
    ])->assertNoContent();

    expect($user->tokens()->count())->toBe(1);
});`,
      },
      explanation: t('`whereKeyNot` بيستثني الـ token الحالي، والـ `hashed` cast بيعمل hash للـ password الجديد.', '`whereKeyNot` excludes the current token, and the `hashed` cast hashes the new password.'),
    },
  ],
  interview: [
    {
      q: t('Sanctum tokens ولا JWT لـ API بتاع mobile app؟', 'Sanctum tokens or JWT for a mobile app API?'),
      a: t(
        "Sanctum tokens opaque ومتخزنة في الـ DB، فالـ revoke فوري (امسح الـ row). الـ JWT stateless ومش محتاج DB lookup، بس الـ revoke صعب من غير blacklist. لـ app واحد ببـ backend واحد، Sanctum أبسط وأأمن. الـ JWT/OAuth (Passport) لما عندك أكتر من service أو third-party clients.",
        'Sanctum tokens are opaque and stored in the DB, so revocation is instant (delete the row). JWTs are stateless and need no DB lookup, but revocation is hard without a blacklist. For one app with one backend, Sanctum is simpler and safer. JWT/OAuth (Passport) fits multiple services or third-party clients.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('إزاي تمنع user enumeration في الـ auth API؟', 'How do you prevent user enumeration in an auth API?'),
      a: t(
        "رسالة واحدة للـ login الغلط، الـ forgot-password بيرجع نفس الـ 200 سواء الـ email موجود أو لأ، و rate limiting على الـ register و forgot. وممكن كمان تخلي وقت الرد متقارب (Hash::check حتى لو المستخدم مش موجود) ضد timing attacks.",
        'One message for failed logins, forgot-password returns the same 200 whether or not the email exists, and rate limits on register and forgot. You can also equalise response time (run a hash check even when the user does not exist) against timing attacks.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('ليه الـ logic في `AuthService` مش في الـ controller؟', 'Why put the logic in `AuthService` rather than the controller?'),
      a: t(
        "عشان نفس الـ register ممكن يتنادى من admin panel أو import command، وعشان أقدر أختبره من غير HTTP. الـ controller بيبقى مسؤول عن HTTP بس: request → service → response.",
        'Because the same register flow may be called from an admin panel or an import command, and so it can be tested without HTTP. The controller is only responsible for HTTP: request → service → response.',
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['laravel-sanctum-passport', 'laravel-authentication', 'laravel-validation', 'laravel-testing', 'laravel-security', 'laravel-project-roles-permissions'],
  realWorld: [
    t('تطبيقات التوصيل والبنوك بتعرض شاشة "الأجهزة المتصلة" اللي بتعمل revoke لكل جهاز — هي نفس `personal_access_tokens`.', 'Delivery and banking apps show a "connected devices" screen that revokes per device — the same idea as `personal_access_tokens`.'),
    t('Laravel Breeze API و Jetstream بيستخدموا نفس الـ flows دي (verification، reset) جوه الـ starter kits.', 'Laravel Breeze API and Jetstream use these same flows (verification, reset) inside the starter kits.'),
  ],
};

const lessons: Lesson[] = [lesson];
export default lessons;
