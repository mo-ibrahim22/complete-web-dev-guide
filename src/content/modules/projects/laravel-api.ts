import { t, p, ul, ol, code, diagram, table, tip, info, mistake, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'projects-laravel-api',
    title: t('مشروع 5: Laravel REST API احترافي', 'Project 5: Production-Grade Laravel REST API'),
    summary: t(
      'API لنظام حجز مواعيد عيادات بـ Laravel: Eloquent و MySQL و Sanctum و Form Requests و Policies و API Resources و Pest tests.',
      'A clinic appointment-booking API in Laravel: Eloquent, MySQL, Sanctum, Form Requests, Policies, API Resources and Pest tests.',
    ),
    difficulty: 'advanced',
    minutes: 25,
    group: t('مشاريع Backend', 'Backend Projects'),
    prerequisites: ['laravel', 'sql', 'api-design'],
    objectives: [
      t('تصمم REST API متسق بـ versioning و pagination و error format موحد', 'Design a consistent REST API with versioning, pagination and a unified error format'),
      t('تستخدم Eloquent relationships و eager loading من غير N+1', 'Use Eloquent relationships and eager loading without N+1'),
      t('تفصل الـ validation (Form Requests) عن الـ authorization (Policies) عن الـ business logic (Actions)', 'Separate validation (Form Requests), authorization (Policies) and business logic (Actions)'),
      t('تكتب feature tests تغطي الـ auth والـ authorization والـ edge cases', 'Write feature tests covering auth, authorization and edge cases'),
    ],
    sections: [
      sec('requirements', t('المتطلبات', 'Requirements'), [
        p(
          'الـ domain: عيادات فيها دكاترة، كل دكتور ليه مواعيد متاحة (slots)، والمريض يحجز slot. الـ API ده هيستخدمه mobile app و SPA، فلازم يكون stateless ومتسق.',
          'The domain: clinics with doctors, each doctor has available slots, and patients book a slot. A mobile app and a SPA consume the API, so it must be stateless and consistent.',
        ),
        ul(
          ['Auth: register / login / logout بـ Sanctum tokens، والـ SPA بـ cookie-based Sanctum', 'Auth: register / login / logout with Sanctum tokens; the SPA uses cookie-based Sanctum'],
          ['أدوار: patient، doctor، admin', 'Roles: patient, doctor, admin'],
          ['بحث الدكاترة: `GET /api/v1/doctors?specialty=&city=` مع pagination', '`GET /api/v1/doctors?specialty=&city=` with pagination'],
          ['المواعيد المتاحة لدكتور: `GET /api/v1/doctors/{id}/slots?date=`', '`GET /api/v1/doctors/{id}/slots?date=`'],
          ['`POST /api/v1/appointments` — حجز، و `DELETE` للإلغاء قبل الموعد بـ 24 ساعة', '`POST /api/v1/appointments` to book, `DELETE` to cancel up to 24 hours before'],
          ['الدكتور يشوف مواعيده بس، والمريض يشوف حجوزاته بس', 'Doctors see only their appointments, patients only theirs'],
        ),
        table(
          [t('غير وظيفي', 'Non-functional'), t('الهدف', 'Target')],
          [t('صحة', 'Correctness'), t('slot واحد ما يتحجزش مرتين', 'A slot can never be double-booked')],
          [t('الاتساق', 'Consistency'), t('كل الـ responses بنفس الشكل والـ errors بنفس الـ format', 'Every response has the same shape; errors share one format')],
          [t('الأمان', 'Security'), t('rate limiting، tokens بصلاحيات (abilities)', 'Rate limiting, scoped token abilities')],
          [t('الجودة', 'Quality'), t('coverage للـ features الأساسية بـ Pest', 'Pest coverage for core features')],
        ),
      ]),
      sec('architecture', t('الـ Architecture وهيكل الملفات', 'Architecture and folder structure'), [
        diagram(`
          flowchart LR
            REQ["HTTP request"] --> MW["Middleware: auth:sanctum, throttle"]
            MW --> FR["Form Request - validate"]
            FR --> C["Controller - thin"]
            C --> POL["Policy - authorize"]
            C --> ACT["Action - business logic"]
            ACT --> M["Eloquent Models"]
            M --> DB[("MySQL")]
            C --> RES["API Resource - shape JSON"]
        `),
        code('text', `
          app/
          ├── Actions/Appointments/BookAppointment.php
          ├── Actions/Appointments/CancelAppointment.php
          ├── Http/
          │   ├── Controllers/Api/V1/ (AuthController, DoctorController, AppointmentController)
          │   ├── Requests/ (StoreAppointmentRequest.php, ...)
          │   └── Resources/ (DoctorResource.php, AppointmentResource.php)
          ├── Models/ (User, Doctor, Slot, Appointment, Clinic)
          ├── Policies/AppointmentPolicy.php
          └── Enums/ (Role.php, AppointmentStatus.php)
          routes/api.php
          database/migrations, factories, seeders
          tests/Feature/Appointments/BookAppointmentTest.php
        `, {
          notes: [[2, 'الـ Actions بتخلي الـ controller رفيع، وتقدر تستخدم نفس الـ logic من command أو job.', 'Actions keep controllers thin, and the same logic can be reused from a command or job.']],
        }),
        version('Laravel 11+: الـ `routes/api.php` مش موجود افتراضيًا، بتضيفه بـ `php artisan install:api` اللي بيسطّب Sanctum كمان.', 'Laravel 11+: `routes/api.php` is not present by default; add it with `php artisan install:api`, which also installs Sanctum.'),
      ]),
      sec('db-design', t('الـ Database و Eloquent', 'Database and Eloquent'), [
        code('php', `
          // database/migrations/..._create_slots_and_appointments.php
          Schema::create('slots', function (Blueprint $table) {
              $table->id();
              $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
              $table->dateTime('starts_at');
              $table->dateTime('ends_at');
              $table->unique(['doctor_id', 'starts_at']);
              $table->index(['doctor_id', 'starts_at']);
          });

          Schema::create('appointments', function (Blueprint $table) {
              $table->id();
              $table->foreignId('slot_id')->unique()->constrained();
              $table->foreignId('patient_id')->constrained('users');
              $table->string('status')->default('booked'); // AppointmentStatus enum
              $table->text('notes')->nullable();
              $table->timestamps();
          });
        `, {
          notes: [
            [7, 'دكتور واحد ما يبقاش عنده slotين في نفس الوقت.', 'One doctor cannot have two slots at the same time.'],
            [13, 'الـ `unique()` على `slot_id` هو الضمان الحقيقي ضد الحجز المزدوج، على مستوى الـ DB.', '`unique()` on `slot_id` is the real guarantee against double booking, at the database level.'],
          ],
        }),
        code('php', `
          // app/Models/Doctor.php
          class Doctor extends Model
          {
              protected $fillable = ['user_id', 'clinic_id', 'specialty', 'bio'];

              public function user(): BelongsTo { return $this->belongsTo(User::class); }
              public function clinic(): BelongsTo { return $this->belongsTo(Clinic::class); }
              public function slots(): HasMany { return $this->hasMany(Slot::class); }

              public function scopeFilter(Builder $q, array $f): Builder
              {
                  return $q
                      ->when($f['specialty'] ?? null, fn ($q, $s) => $q->where('specialty', $s))
                      ->when($f['city'] ?? null, fn ($q, $c) => $q->whereRelation('clinic', 'city', $c));
              }
          }

          // app/Models/Slot.php
          public function scopeAvailable(Builder $q): Builder
          {
              return $q->where('starts_at', '>', now())->whereDoesntHave('appointment');
          }
        `, {
          notes: [
            [10, 'Local scope بيخلي الفلترة قابلة لإعادة الاستخدام ومقروءة.', 'A local scope makes filtering reusable and readable.'],
            [13, 'الـ `when` بيضيف الشرط بس لو القيمة موجودة.', '`when` only adds the condition if the value is present.'],
          ],
        }),
        p(
          'في `AppServiceProvider::boot()` فعّل `Model::preventLazyLoading(! app()->isProduction())`. أي N+1 هيضرب exception في التطوير قبل ما يوصل production.',
          'In `AppServiceProvider::boot()` enable `Model::preventLazyLoading(! app()->isProduction())`. Any N+1 will throw in development before it reaches production.',
        ),
      ]),
      sec('endpoints', t('الـ Endpoints: Validation و Policies و Resources', 'Endpoints: validation, policies and resources'), [
        code('php', `
          // routes/api.php
          Route::prefix('v1')->group(function () {
              Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
              Route::get('doctors', [DoctorController::class, 'index']);
              Route::get('doctors/{doctor}/slots', [DoctorController::class, 'slots']);

              Route::middleware('auth:sanctum')->group(function () {
                  Route::apiResource('appointments', AppointmentController::class)->only(['index', 'store', 'show', 'destroy']);
              });
          });

          // app/Http/Requests/StoreAppointmentRequest.php
          class StoreAppointmentRequest extends FormRequest
          {
              public function authorize(): bool { return $this->user()->role === Role::Patient; }
              public function rules(): array
              {
                  return [
                      'slot_id' => ['required', 'integer', Rule::exists('slots', 'id')->where(fn ($q) => $q->where('starts_at', '>', now()))],
                      'notes'   => ['nullable', 'string', 'max:1000'],
                  ];
              }
          }
        `, {
          notes: [
            [3, 'Rate limit على الـ login: 5 محاولات في الدقيقة ضد الـ brute force.', 'Login rate limit: 5 attempts per minute against brute force.'],
            [17, 'الـ validation بيتأكد إن الـ slot موجود ولسه في المستقبل.', 'Validation ensures the slot exists and is still in the future.'],
          ],
        }),
        code('php', `
          // app/Actions/Appointments/BookAppointment.php
          class BookAppointment
          {
              public function handle(User $patient, int $slotId, ?string $notes): Appointment
              {
                  try {
                      return DB::transaction(function () use ($patient, $slotId, $notes) {
                          $slot = Slot::lockForUpdate()->findOrFail($slotId);
                          return Appointment::create([
                              'slot_id' => $slot->id,
                              'patient_id' => $patient->id,
                              'notes' => $notes,
                          ]);
                      });
                  } catch (UniqueConstraintViolationException) {
                      throw ValidationException::withMessages(['slot_id' => 'This slot was just booked.']);
                  }
              }
          }

          // app/Http/Controllers/Api/V1/AppointmentController.php
          public function store(StoreAppointmentRequest $request, BookAppointment $book): AppointmentResource
          {
              $appointment = $book->handle($request->user(), $request->integer('slot_id'), $request->input('notes'));
              return AppointmentResource::make($appointment->load('slot.doctor.user'));
          }

          public function destroy(Appointment $appointment, CancelAppointment $cancel): Response
          {
              Gate::authorize('cancel', $appointment);
              $cancel->handle($appointment);
              return response()->noContent();
          }
        `, {
          notes: [
            [15, 'لو اتنين حجزوا نفس الـ slot، الـ unique constraint بيرفض التاني ونحوله لـ 422 مفهوم.', 'If two patients book the same slot, the unique constraint rejects the second, mapped to a clear 422.'],
            [22, 'الـ controller بيستقبل الـ Action بالـ DI، ودوره بس ينسّق.', 'The controller receives the Action via DI and only orchestrates.'],
            [29, 'الـ authorization في Policy مش في الـ controller.', 'Authorization lives in a Policy, not the controller.'],
          ],
        }),
        code('php', `
          // app/Policies/AppointmentPolicy.php
          class AppointmentPolicy
          {
              public function view(User $user, Appointment $a): bool
              {
                  return $user->id === $a->patient_id || $user->id === $a->slot->doctor->user_id || $user->isAdmin();
              }
              public function cancel(User $user, Appointment $a): Response
              {
                  if ($user->id !== $a->patient_id) return Response::denyAsNotFound();
                  return $a->slot->starts_at->isAfter(now()->addDay())
                      ? Response::allow()
                      : Response::deny('Appointments can only be cancelled 24h in advance.');
              }
          }

          // app/Http/Resources/AppointmentResource.php
          public function toArray(Request $request): array
          {
              return [
                  'id' => $this->id,
                  'status' => $this->status,
                  'starts_at' => $this->slot->starts_at->toIso8601String(),
                  'doctor' => DoctorResource::make($this->whenLoaded('slot', fn () => $this->slot->doctor)),
                  'notes' => $this->when($request->user()?->id === $this->patient_id, $this->notes),
              ];
          }
        `, {
          notes: [
            [11, 'الـ `denyAsNotFound` بيرجع 404 عشان ما نكشفش وجود حجز حد تاني.', '`denyAsNotFound` returns 404 so we do not reveal someone else\'s appointment.'],
            [25, 'الـ notes تظهر للمريض بس، بالـ conditional attribute.', 'Notes are only shown to the patient via a conditional attribute.'],
          ],
        }),
        info(
          'الـ API Resource هو الـ contract بتاعك مع الـ clients. لو غيرت اسم column في الـ DB، الـ JSON يفضل ثابت. ما ترجعش الـ model مباشرة أبدًا.',
          'The API Resource is your contract with clients. Rename a DB column and the JSON stays stable. Never return the model directly.',
        ),
      ]),
      sec('testing', t('الاختبار بـ Pest', 'Testing with Pest'), [
        code('php', `
          // tests/Feature/Appointments/BookAppointmentTest.php
          use function Pest\\Laravel\\{actingAs, postJson};

          it('books an available slot', function () {
              $patient = User::factory()->patient()->create();
              $slot = Slot::factory()->future()->create();

              actingAs($patient)
                  ->postJson('/api/v1/appointments', ['slot_id' => $slot->id])
                  ->assertCreated()
                  ->assertJsonPath('data.starts_at', $slot->starts_at->toIso8601String());

              expect($slot->fresh()->appointment)->not->toBeNull();
          });

          it('rejects double booking', function () {
              $slot = Slot::factory()->future()->create();
              Appointment::factory()->for($slot)->create();

              actingAs(User::factory()->patient()->create())
                  ->postJson('/api/v1/appointments', ['slot_id' => $slot->id])
                  ->assertUnprocessable()
                  ->assertJsonValidationErrors('slot_id');
          });

          it('hides other patients appointments', function () {
              $appointment = Appointment::factory()->create();
              actingAs(User::factory()->patient()->create())
                  ->deleteJson("/api/v1/appointments/{$appointment->id}")
                  ->assertNotFound();
          });
        `, {
          notes: [
            [6, 'الـ factory states (`patient()`، `future()`) بتخلي الـ tests مقروءة.', 'Factory states (`patient()`, `future()`) keep tests readable.'],
            [17, 'الـ edge case الأهم في نظام حجوزات.', 'The most important edge case in a booking system.'],
          ],
        }),
        tip(
          'شغّل الـ tests على MySQL حقيقي في CI (service container) مش SQLite بس، لأن سلوك الـ locks والـ constraints بيختلف.',
          'Run tests against real MySQL in CI (a service container), not only SQLite, because lock and constraint behavior differs.',
        ),
      ]),
      sec('deploy-decisions', t('الـ Deployment والقرارات', 'Deployment and decisions'), [
        ol(
          ['سطّب الـ dependencies من غير dev: `composer install --no-dev --optimize-autoloader`', '`composer install --no-dev --optimize-autoloader`'],
          ['اعمل cache للـ config والـ routes والـ events: `php artisan config:cache && php artisan route:cache && php artisan event:cache`', '`php artisan config:cache && php artisan route:cache && php artisan event:cache`'],
          ['`php artisan migrate --force` كخطوة منفصلة قبل تبديل الـ traffic', '`php artisan migrate --force` as a separate step before switching traffic'],
          ['Queue workers بـ Supervisor أو Horizon للإيميلات والتذكيرات', 'Queue workers under Supervisor or Horizon for emails and reminders'],
          ['Scheduler (`schedule:run` كل دقيقة) لتذكير المرضى قبل الموعد', 'Scheduler (`schedule:run` every minute) to remind patients before appointments'],
        ),
        table(
          [t('القرار', 'Decision'), t('ليه', 'Why')],
          ['Sanctum', t('أبسط من Passport لما مش محتاج OAuth لطرف تالت', 'Simpler than Passport when no third-party OAuth is needed')],
          ['Actions', t('logic قابل لإعادة الاستخدام والاختبار بعيد عن HTTP', 'Reusable, testable logic away from HTTP')],
          [t('Unique constraint + transaction', 'Unique constraint + transaction'), t('الضمان في الـ DB مش في الكود بس', 'The guarantee lives in the DB, not just code')],
          [t('`/v1` في الـ URL', '`/v1` in the URL'), t('نقدر نطلع v2 من غير ما نكسر الـ mobile apps القديمة', 'Ship v2 without breaking old mobile apps')],
        ),
        mistake(
          'غلطة: `$request->all()` في `create()` مع `$guarded = []`. ده mass assignment: المريض ممكن يبعت `status=confirmed` أو `patient_id` لحد تاني. استخدم `$request->validated()` و `$fillable`.',
          'Mistake: `$request->all()` in `create()` with `$guarded = []`. That is mass assignment: a patient could send `status=confirmed` or someone else\'s `patient_id`. Use `$request->validated()` and `$fillable`.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه دور الـ Form Request مقابل الـ Policy؟', 'What is the role of a Form Request versus a Policy?'),
        options: [t('نفس الحاجة', 'They are the same'), t('الـ Form Request للـ validation والـ Policy للـ authorization على resource معين', 'Form Request validates input; Policy authorizes access to a specific resource'), t('الـ Policy للـ validation', 'Policy validates input'), t('الاتنين للـ routing', 'Both handle routing')],
        answer: 1,
        explanation: t('فصل المسؤوليات بيخلي كل واحد سهل يتقري ويتختبر.', 'Separating responsibilities keeps each easy to read and test.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي بيمنع الحجز المزدوج فعليًا؟', 'What actually prevents double booking?'),
        options: [t('validation rule `exists`', 'The `exists` validation rule'), t('الـ unique index على `appointments.slot_id`', 'The unique index on `appointments.slot_id`'), t('الـ frontend', 'The frontend'), t('الـ cache', 'The cache')],
        answer: 1,
        explanation: t('الـ validation بيحصل قبل الـ insert، فممكن اتنين يعدوه في نفس الوقت. الـ constraint هو الضمان.', 'Validation runs before insert, so two requests can both pass it. The constraint is the guarantee.'),
        difficulty: 'advanced',
      },
      {
        q: t('`Model::preventLazyLoading()` بيعمل إيه؟', 'What does `Model::preventLazyLoading()` do?'),
        options: [t('بيمنع الـ caching', 'Disables caching'), t('بيرمي exception لما relationship تتحمل lazy (بيكشف N+1)', 'Throws when a relationship is lazy-loaded, exposing N+1'), t('بيسرّع الـ migrations', 'Speeds up migrations'), t('بيقفل الـ DB', 'Locks the DB')],
        answer: 1,
        explanation: t('بيخليك تكتشف N+1 في التطوير وتصلحها بـ `with()`.', 'It surfaces N+1 in development so you fix it with `with()`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('تذكير قبل الموعد بـ 24 ساعة', 'Reminder 24 hours before an appointment'),
        difficulty: 'intermediate',
        requirements: [
          t('job يتبعت فيه notification لكل حجز بعد 24-25 ساعة من دلوقتي', 'A job notifying every appointment starting in 24–25 hours'),
          t('ما يتبعتش التذكير مرتين', 'Never send a reminder twice'),
          t('يتشغل من الـ scheduler كل ساعة', 'Runs hourly from the scheduler'),
        ],
        hints: [t('column `reminded_at` و `chunkById`', 'A `reminded_at` column and `chunkById`')],
        solution: {
          lang: 'php',
          code: `// routes/console.php (Laravel 11+)
Schedule::job(new SendAppointmentReminders)->hourly()->withoutOverlapping();

class SendAppointmentReminders implements ShouldQueue
{
    public function handle(): void
    {
        Appointment::query()
            ->whereNull('reminded_at')
            ->whereHas('slot', fn ($q) => $q->whereBetween('starts_at', [now()->addDay(), now()->addHours(25)]))
            ->with('patient', 'slot.doctor.user')
            ->chunkById(200, function ($appointments) {
                foreach ($appointments as $a) {
                    $a->patient->notify(new AppointmentReminder($a));
                    $a->forceFill(['reminded_at' => now()])->save();
                }
            });
    }
}`,
        },
        explanation: t('الـ `reminded_at` بيخلي الـ job idempotent، و`chunkById` بيمنع تحميل كل الحجوزات في الذاكرة، و`withoutOverlapping` بيمنع تشغيلين مع بعض.', '`reminded_at` makes the job idempotent, `chunkById` avoids loading everything into memory, and `withoutOverlapping` prevents concurrent runs.'),
      },
    ],
    interview: [
      {
        q: t('Sanctum ولا Passport؟', 'Sanctum or Passport?'),
        a: t('Sanctum لـ first-party SPA (cookie sessions) و mobile apps (personal access tokens بـ abilities). Passport لما محتاج OAuth2 server كامل عشان تطبيقات طرف تالت تعمل authorization على بيانات مستخدمينك.', 'Sanctum for first-party SPAs (cookie sessions) and mobile apps (personal access tokens with abilities). Passport when you need a full OAuth2 server so third-party apps can be authorized against your users\' data.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('Endpoint الدكاترة بطيء. إزاي تحقق؟', 'The doctors endpoint is slow. How do you investigate?'),
        a: t('أشوف الـ queries بـ Telescope أو Debugbar أو `DB::listen`. غالبًا N+1 على `clinic` و `user` فأحل بـ `with()`. بعدين `EXPLAIN` للـ query وأضيف index على `(specialty)` و `clinics(city)`. لو البيانات بتتغير قليل أعمل cache بـ tags وأعمله invalidate لما دكتور يتعدل.', 'Inspect queries with Telescope, Debugbar or `DB::listen`. Usually an N+1 on `clinic` and `user`, fixed with `with()`. Then `EXPLAIN` the query and index `(specialty)` and `clinics(city)`. If data rarely changes, cache it and invalidate when a doctor is updated.'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['projects-ecommerce', 'projects-realtime', 'laravel', 'php-oop', 'sql', 'api-design', 'testing'],
    realWorld: [
      t('Vezeeta وأي منصة حجز مواعيد بتواجه نفس مشكلة الحجز المزدوج ونفس فصل الأدوار.', 'Vezeeta and every booking platform face the same double-booking problem and role separation.'),
      t('نمط Form Request + Policy + Resource + Action هو الشكل المعتاد لـ Laravel APIs في الشركات.', 'The Form Request + Policy + Resource + Action pattern is the standard shape of company Laravel APIs.'),
    ],
  },
];
export default lessons;
