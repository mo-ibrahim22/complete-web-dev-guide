import { t, p, ul, ol, code, diagram, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const G = t('مشاريع عملية', 'Projects');

const lesson: Lesson = {
  id: 'laravel-project-roles-permissions',
  title: t('مشروع 4: نظام Roles و Permissions بـ spatie/laravel-permission', 'Project 4: A Roles & Permissions System with spatie/laravel-permission'),
  summary: t(
    'نظام RBAC كامل لـ admin panel: permissions متعرفة في enum، roles بتتدار من الـ API، middleware و policies، super-admin، منع الـ privilege escalation، audit log، و caching — مع Pest tests والـ deploy.',
    'A complete RBAC system for an admin panel: permissions defined in an enum, roles managed through the API, middleware and policies, a super-admin, privilege-escalation prevention, an audit log and caching — with Pest tests and deployment.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: G,
  prerequisites: ['laravel-authorization', 'laravel-project-auth-api'],
  objectives: [
    t('تفرق بين role و permission وتصمم الـ RBAC على الـ permissions', 'Distinguish roles from permissions and design RBAC around permissions'),
    t('تستخدم spatie/laravel-permission مع Gates و Policies و middleware', 'Use spatie/laravel-permission with gates, policies and middleware'),
    t('تمنع الـ privilege escalation وتسجل كل تغيير في الصلاحيات', 'Prevent privilege escalation and log every permission change'),
    t('تختبر الصلاحيات وتعمل deploy للـ seeders بأمان', 'Test permissions and deploy seeders safely'),
  ],
  sections: [
    sec('requirements', t('الـ Requirements', 'Requirements'), [
      p(
        "شركة عندها admin panel: **super-admin** يعمل أي حاجة، **manager** يدير المنتجات والطلبات، **support** يشوف الطلبات ويرد على التذاكر بس، **finance** يشوف التقارير ويعمل refund. والأهم: الـ super-admin عايز يعمل role جديد (مثلا \"content-editor\") **من غير ما يستنى developer**.",
        'A company has an admin panel: a **super-admin** can do anything, a **manager** handles products and orders, **support** can only view orders and answer tickets, **finance** views reports and issues refunds. Crucially, the super-admin wants to create new roles (e.g. "content-editor") **without waiting for a developer**.',
      ),
      p(
        "ده بيحدد التصميم: **الكود بيتشيك على permissions، مش roles**. الـ role مجرد مجموعة permissions بتتغير من الـ UI. لو كتبت `if ($user->hasRole('manager'))` في الكود، أي role جديد هيحتاج deploy.",
        'This dictates the design: **code checks permissions, never roles**. A role is just a bundle of permissions editable from the UI. If you write `if ($user->hasRole(\'manager\'))` in code, every new role needs a deploy.',
      ),
      table(
        [t('Role', 'Role'), t('Permissions', 'Permissions')],
        ['super-admin', t('كل حاجة (عبر `Gate::before`)', 'Everything (via `Gate::before`)')],
        ['manager', '`products.*`, `orders.view`, `orders.update`'],
        ['support', '`orders.view`, `tickets.*`'],
        ['finance', '`orders.view`, `orders.refund`, `reports.view`'],
      ),
    ]),
    sec('db-design', t('تصميم الـ Database', 'Database design'), [
      code('bash', `
        composer require spatie/laravel-permission
        php artisan vendor:publish --provider="Spatie\\Permission\\PermissionServiceProvider"
        php artisan migrate
      `),
      diagram(`
        erDiagram
          USERS ||--o{ MODEL_HAS_ROLES : "assigned"
          ROLES ||--o{ MODEL_HAS_ROLES : "given to"
          ROLES ||--o{ ROLE_HAS_PERMISSIONS : bundles
          PERMISSIONS ||--o{ ROLE_HAS_PERMISSIONS : "part of"
          USERS ||--o{ MODEL_HAS_PERMISSIONS : "direct grant"
          PERMISSIONS ||--o{ MODEL_HAS_PERMISSIONS : "granted"
          USERS ||--o{ PERMISSION_AUDITS : "actor"
          ROLES {
            bigint id PK
            string name
            string guard_name
          }
          PERMISSIONS {
            bigint id PK
            string name
            string guard_name
          }
          MODEL_HAS_ROLES {
            bigint role_id FK
            string model_type
            bigint model_id
          }
          PERMISSION_AUDITS {
            bigint id PK
            bigint actor_id FK
            bigint subject_id
            string action
            json before
            json after
            timestamp created_at
          }
      `, t('جداول spatie polymorphic (`model_type`/`model_id`) + جدول audit بتاعنا.', 'Spatie tables are polymorphic (`model_type`/`model_id`) plus our own audit table.')),
      p(
        "الـ `guard_name` مهم: الـ API بتاعنا بيستخدم `sanctum`، فلازم الـ roles والـ permissions تبقى على نفس الـ guard اللي المستخدم بيعمل بيه authenticate، وإلا `can()` هترجع false من غير أي error واضح.",
        'The `guard_name` matters: our API uses `sanctum`, so roles and permissions must live on the same guard the user authenticates with, otherwise `can()` silently returns false.',
      ),
      tip(
        "لو عندك multi-tenant (كل شركة ليها roles)، فعّل `'teams' => true` في `config/permission.php` قبل أول migrate، واستخدم `setPermissionsTeamId($companyId)` في middleware.",
        "For multi-tenancy (each company has its own roles), enable `'teams' => true` in `config/permission.php` before the first migrate, and call `setPermissionsTeamId($companyId)` in middleware.",
      ),
    ]),
    sec('models', t('الـ Permissions كـ Enum والـ Seeder', 'Permissions as an enum and the seeder'), [
      code('php', `
        <?php
        namespace App\\Enums;

        enum Permission: string
        {
            case ProductsView = 'products.view';
            case ProductsCreate = 'products.create';
            case ProductsUpdate = 'products.update';
            case ProductsDelete = 'products.delete';
            case OrdersView = 'orders.view';
            case OrdersUpdate = 'orders.update';
            case OrdersRefund = 'orders.refund';
            case ReportsView = 'reports.view';
            case RolesManage = 'roles.manage';

            public static function values(): array
            {
                return array_column(self::cases(), 'value');
            }
        }
      `, {
        notes: [
          [4, 'الـ permissions في الكود (enum) والـ roles في الـ DB: الكود بيعرف الأفعال، والـ admin بيجمعها في roles.', 'Permissions live in code (enum) and roles in the DB: code defines the actions, admins bundle them into roles.'],
        ],
      }),
      code('php', `
        <?php
        namespace Database\\Seeders;

        use App\\Enums\\Permission as P;
        use Spatie\\Permission\\Models\\Permission;
        use Spatie\\Permission\\Models\\Role;
        use Spatie\\Permission\\PermissionRegistrar;

        class PermissionSeeder extends Seeder
        {
            public function run(): void
            {
                app(PermissionRegistrar::class)->forgetCachedPermissions();

                foreach (P::values() as $name) {
                    Permission::findOrCreate($name, 'sanctum');
                }

                Permission::where('guard_name', 'sanctum')
                    ->whereNotIn('name', P::values())->delete();

                Role::findOrCreate('super-admin', 'sanctum');

                Role::findOrCreate('manager', 'sanctum')->syncPermissions([
                    P::ProductsView->value, P::ProductsCreate->value, P::ProductsUpdate->value,
                    P::ProductsDelete->value, P::OrdersView->value, P::OrdersUpdate->value,
                ]);

                Role::findOrCreate('support', 'sanctum')->syncPermissions([P::OrdersView->value]);
                Role::findOrCreate('finance', 'sanctum')
                    ->syncPermissions([P::OrdersView->value, P::OrdersRefund->value, P::ReportsView->value]);
            }
        }
      `, {
        notes: [
          [13, 'spatie بتعمل cache للـ permissions؛ لازم نمسحه قبل وبعد أي تغيير.', 'Spatie caches permissions; clear the cache around any change.'],
          [16, '`findOrCreate` = الـ seeder idempotent، ينفع يتشغل في كل deploy.', '`findOrCreate` makes the seeder idempotent, safe to run on every deploy.'],
          [19, 'permission اتشالت من الـ enum؟ تتمسح من الـ DB كمان.', 'A permission removed from the enum is also removed from the DB.'],
          [22, 'الـ super-admin من غير permissions: الصلاحية جاية من `Gate::before`.', 'The super-admin has no permissions: access comes from `Gate::before`.'],
        ],
      }),
      warn(
        "الـ seeder ده بيعمل `syncPermissions` للـ roles الأساسية في كل deploy. لو الـ admin عدل permissions الـ manager من الـ UI، الـ deploy هيرجعها. قرر: الـ roles الأساسية \"system roles\" مقفولة من الـ UI، والـ roles الجديدة بس هي اللي تتعدل.",
        'This seeder calls `syncPermissions` for the base roles on every deploy. If an admin edited the manager\'s permissions in the UI, the deploy reverts them. Decide: base roles are "system roles" locked in the UI, and only custom roles are editable.',
      ),
      code('php', `
        <?php
        use Spatie\\Permission\\Traits\\HasRoles;

        class User extends Authenticatable
        {
            use HasApiTokens, HasRoles, Notifiable;

            protected string $guard_name = 'sanctum';
        }

        // AppServiceProvider::boot
        Gate::before(fn (User $user) => $user->hasRole('super-admin') ? true : null);
      `, {
        notes: [
          [6, '`HasRoles` بيضيف `assignRole` و `hasPermissionTo` و يربط `can()` بالـ permissions.', '`HasRoles` adds `assignRole`, `hasPermissionTo` and wires `can()` to permissions.'],
          [8, 'بيحدد الـ guard الافتراضي للـ checks على الـ model ده.', 'Sets the default guard for checks on this model.'],
          [12, 'المكان الوحيد اللي فيه `hasRole` في الكود. `null` = كمل للـ checks العادية.', 'The only place `hasRole` appears in code. `null` means continue with normal checks.'],
        ],
      }),
    ]),
    sec('authorization', t('الـ Middleware والـ Policies', 'Middleware and policies'), [
      code('php', `
        <?php
        // bootstrap/app.php (Laravel 11+)
        ->withMiddleware(function (Middleware $middleware) {
            $middleware->alias([
                'role' => \\Spatie\\Permission\\Middleware\\RoleMiddleware::class,
                'permission' => \\Spatie\\Permission\\Middleware\\PermissionMiddleware::class,
            ]);
        })

        // routes/api.php
        Route::prefix('v1/admin')->middleware('auth:sanctum')->group(function () {
            Route::get('reports/sales', SalesReportController::class)->middleware('permission:reports.view');
            Route::apiResource('products', AdminProductController::class);
            Route::post('orders/{order}/refund', RefundController::class)->middleware('can:refund,order');
            Route::apiResource('roles', RoleController::class)->middleware('permission:roles.manage');
            Route::put('users/{user}/roles', [UserRoleController::class, 'update'])->middleware('permission:roles.manage');
        });
      `, {
        notes: [
          [4, 'في Laravel 11+ لازم تسجل الـ aliases بنفسك في `bootstrap/app.php`.', 'In Laravel 11+ you register the aliases yourself in `bootstrap/app.php`.'],
          [12, 'middleware بالـ permission لما مفيش model معين.', 'Permission middleware when no specific model is involved.'],
          [13, '`apiResource` بيعتمد على `ProductPolicy` من جوه الـ controller.', '`apiResource` relies on `ProductPolicy` inside the controller.'],
          [14, '`can:refund,order` بيشغل `OrderPolicy::refund` على الـ order اللي اتعمله binding.', '`can:refund,order` runs `OrderPolicy::refund` on the bound order.'],
        ],
      }),
      code('php', `
        <?php
        class OrderPolicy
        {
            public function view(User $user, Order $order): bool
            {
                return $user->can(Permission::OrdersView) || $order->user_id === $user->id;
            }

            public function refund(User $user, Order $order): bool
            {
                return $user->can(Permission::OrdersRefund)
                    && $order->status === OrderStatus::Paid
                    && $order->paid_at->gt(now()->subDays(30));
            }
        }
      `, {
        notes: [
          [6, 'permission عامة للموظفين، أو ملكية للزبون نفسه — الاتنين في مكان واحد.', 'A general permission for staff, or ownership for the customer — both in one place.'],
          [11, 'spatie v6 بيقبل الـ backed enums مباشرة في `can()`.', 'Spatie v6 accepts backed enums directly in `can()`.'],
          [13, 'الـ policy بتجمع الـ permission مع business rules: refund خلال 30 يوم بس.', 'The policy combines the permission with business rules: refunds within 30 days only.'],
        ],
      }),
      table(
        [t('أداة', 'Tool'), t('امتى', 'When')],
        [t('`permission:` middleware', '`permission:` middleware'), t('صلاحية على route كامل من غير model', 'Whole-route permission with no model')],
        ['Policy', t('صلاحية مرتبطة بـ model معين أو ownership أو حالة', 'Permission tied to a specific model, ownership or state')],
        ['`Gate::before`', t('super-admin بس', 'Super-admin only')],
        [t('`hasRole` في الكود', '`hasRole` in code'), t('تقريبا أبدا', 'Almost never')],
      ),
      version(
        "spatie/laravel-permission v6 بيدعم Laravel 10–12 والـ enums في `can()` و `givePermissionTo()`. الـ middleware classes اتنقلت لـ `Spatie\\Permission\\Middleware` (من غير s).",
        'spatie/laravel-permission v6 supports Laravel 10–12 and enums in `can()` and `givePermissionTo()`. The middleware classes live in `Spatie\\Permission\\Middleware` (singular).',
      ),
    ]),
    sec('service', t('إدارة الـ Roles ومنع الـ Privilege Escalation', 'Managing roles and preventing privilege escalation'), [
      p(
        "أخطر bug في أي RBAC: مستخدم عنده `roles.manage` بيدي نفسه أو غيره صلاحيات هو مش عنده. أو أسوأ: يدي نفسه `super-admin`. الـ service دي بتمنع الحالات دي وبتسجل كل تغيير.",
        'The most dangerous bug in any RBAC: a user with `roles.manage` granting themselves or others permissions they do not hold — or worse, `super-admin`. This service blocks those cases and logs every change.',
      ),
      code('php', `
        <?php
        namespace App\\Services;

        class RoleAssignmentService
        {
            public function syncUserRoles(User $actor, User $target, array $roleNames): void
            {
                $roles = Role::whereIn('name', $roleNames)->where('guard_name', 'sanctum')->get();

                if (! $actor->hasRole('super-admin')) {
                    if ($roles->contains('name', 'super-admin') || $target->hasRole('super-admin')) {
                        throw new AuthorizationException('Only super-admins manage super-admins.');
                    }

                    $granted = $roles->flatMap->permissions->pluck('name')->unique();
                    $missing = $granted->diff($actor->getAllPermissions()->pluck('name'));
                    if ($missing->isNotEmpty()) {
                        throw new AuthorizationException('Cannot grant permissions you do not hold: '.$missing->join(', '));
                    }
                }

                if ($actor->is($target) && ! $roles->contains('name', 'super-admin') && $target->hasRole('super-admin')) {
                    throw new AuthorizationException('You cannot remove your own super-admin role.');
                }

                DB::transaction(function () use ($actor, $target, $roles) {
                    $before = $target->getRoleNames()->all();
                    $target->syncRoles($roles);

                    PermissionAudit::create([
                        'actor_id' => $actor->id,
                        'action' => 'user.roles.sync',
                        'subject_id' => $target->id,
                        'before' => $before,
                        'after' => $roles->pluck('name')->all(),
                    ]);
                });

                UserRolesChanged::dispatch($target, $actor);
            }
        }
      `, {
        notes: [
          [10, 'الـ super-admin بس يقدر يدي أو ياخد super-admin.', 'Only a super-admin can grant or revoke super-admin.'],
          [15, 'كل الـ permissions اللي هتتدي من خلال الـ roles دي...', 'All permissions the selected roles would grant...'],
          [16, '...لازم تكون عند الـ actor نفسه. ده بيمنع الـ escalation.', '...must be held by the actor. This blocks escalation.'],
          [22, 'مايقدرش يشيل نفسه من super-admin (ممكن يبقى مفيش admin خالص).', 'Cannot drop their own super-admin (there could be no admin left).'],
          [30, 'audit log: مين غير إيه لمين وإمتى — مطلوب في أي audit أمني.', 'Audit log: who changed what for whom and when — required by any security audit.'],
          [39, 'الصلاحيات بتتقري live مع كل request فمش محتاجين نغير الـ tokens؛ الـ event بيبلغ المستخدم وفريق الأمان.', 'Permissions are read live on every request, so tokens need no rotation; the event notifies the user and the security team.'],
        ],
      }),
      code('php', `
        <?php
        class SyncUserRolesRequest extends FormRequest
        {
            public function rules(): array
            {
                return [
                    'roles' => ['present', 'array'],
                    'roles.*' => ['string', 'distinct', Rule::exists('roles', 'name')->where('guard_name', 'sanctum')],
                ];
            }
        }

        class UserRoleController extends Controller
        {
            public function update(SyncUserRolesRequest $request, User $user, RoleAssignmentService $service)
            {
                $service->syncUserRoles($request->user(), $user, $request->validated('roles'));

                return new UserResource($user->load('roles'));
            }
        }
      `, {
        notes: [
          [7, '`present` يسمح بـ array فاضية (شيل كل الـ roles) بس لازم الـ key يتبعت.', '`present` allows an empty array (remove all roles) but requires the key.'],
          [8, 'الـ `exists` متقيدة بالـ guard عشان مايتختارش role من guard تاني.', '`exists` is scoped to the guard so a role from another guard cannot be picked.'],
        ],
      }),
      mistake(
        "إنك تعتمد على الـ frontend يخبي زرار \"Delete\". الـ UI للراحة بس؛ الـ check الحقيقي لازم يكون في الـ middleware أو الـ policy على السيرفر.",
        'Relying on the frontend hiding the "Delete" button. The UI is for convenience only; the real check must be server-side in middleware or a policy.',
      ),
    ]),
    sec('performance', t('الأداء والـ Cache', 'Performance and caching'), [
      ul(
        ['spatie بتحمل كل الـ permissions مرة وتعملها cache (24 ساعة افتراضيا) في الـ cache store بتاعك. استخدم Redis عشان كل السيرفرات تشوف نفس الـ cache.', 'Spatie loads all permissions once and caches them (24 hours by default) in your cache store. Use Redis so every server shares the cache.'],
        ['الـ package بتعمل cache reset تلقائي لما تستخدم methods زي `givePermissionTo` و `syncPermissions`. لو عدلت الجداول بـ query مباشرة، اعمل `php artisan permission:cache-reset`.', 'The package resets its cache automatically when you use methods like `givePermissionTo` and `syncPermissions`. If you change tables with raw queries, run `php artisan permission:cache-reset`.'],
        ['في الـ lists، اعمل eager load: `User::with(\'roles\')` بدل `hasRole` جوه loop.', 'In lists, eager load: `User::with(\'roles\')` instead of `hasRole` inside a loop.'],
        ['ابعت الـ permissions للـ frontend مرة واحدة في `/me`: `$user->getAllPermissions()->pluck(\'name\')` عشان يبني الـ UI.', 'Send permissions to the frontend once in `/me`: `$user->getAllPermissions()->pluck(\'name\')` to build the UI.'],
      ),
    ]),
    sec('testing', t('الـ Testing', 'Testing'), [
      code('php', `
        <?php
        use Database\\Seeders\\PermissionSeeder;

        beforeEach(fn () => $this->seed(PermissionSeeder::class));

        function userWithRole(string $role): User
        {
            return tap(User::factory()->create(), fn ($u) => $u->assignRole($role));
        }

        it('lets finance view reports but not support', function () {
            Sanctum::actingAs(userWithRole('finance'));
            $this->getJson('/api/v1/admin/reports/sales')->assertOk();

            Sanctum::actingAs(userWithRole('support'));
            $this->getJson('/api/v1/admin/reports/sales')->assertForbidden();
        });

        it('grants everything to super-admin through Gate::before', function () {
            Sanctum::actingAs(userWithRole('super-admin'));
            $this->getJson('/api/v1/admin/reports/sales')->assertOk();
        });

        it('prevents a manager-of-roles from granting permissions they lack', function () {
            $actor = userWithRole('support');
            $actor->givePermissionTo(Permission::RolesManage->value);
            $target = User::factory()->create();

            Sanctum::actingAs($actor);
            $this->putJson("/api/v1/admin/users/{$target->id}/roles", ['roles' => ['finance']])
                ->assertForbidden();

            expect($target->fresh()->hasRole('finance'))->toBeFalse();
        });

        it('writes an audit record for role changes', function () {
            $admin = userWithRole('super-admin');
            $target = User::factory()->create();

            Sanctum::actingAs($admin);
            $this->putJson("/api/v1/admin/users/{$target->id}/roles", ['roles' => ['support']])->assertOk();

            $this->assertDatabaseHas('permission_audits', ['actor_id' => $admin->id, 'subject_id' => $target->id]);
        });

        it('only refunds paid orders within 30 days', function (int $daysAgo, int $status) {
            Sanctum::actingAs(userWithRole('finance'));
            $order = Order::factory()->paid()->create(['paid_at' => now()->subDays($daysAgo)]);

            $this->postJson("/api/v1/admin/orders/{$order->id}/refund")->assertStatus($status);
        })->with([
            'recent' => [5, 200],
            'too old' => [45, 403],
        ]);
      `, {
        notes: [
          [4, 'كل test بيبدأ بنفس الـ roles اللي في production، من نفس الـ seeder.', 'Every test starts with the same roles as production, from the same seeder.'],
          [26, 'support + `roles.manage` بس مش عنده permissions الـ finance، فمايقدرش يديها.', 'Support + `roles.manage` lacks finance permissions, so cannot grant them.'],
          [31, 'لازم `AuthorizationException` تتحول لـ 403 (Laravel بيعمل كده تلقائي).', '`AuthorizationException` must become a 403 (Laravel does this automatically).'],
          [52, 'Pest datasets: نفس الـ test بحالتين.', 'Pest datasets: one test, two cases.'],
        ],
      }),
    ]),
    sec('deployment', t('الـ Deployment', 'Deployment'), [
      ol(
        ['شغل `php artisan db:seed --class=PermissionSeeder --force` في كل deploy بعد الـ migrations — آمن لأنه idempotent.', 'Run `php artisan db:seed --class=PermissionSeeder --force` on every deploy after migrations — safe because it is idempotent.'],
        ['بعده `php artisan permission:cache-reset` عشان الـ cache المشترك في Redis يتحدث.', 'Then `php artisan permission:cache-reset` so the shared Redis cache refreshes.'],
        ['أول super-admin يتعمل بـ Artisan command على السيرفر (`app:make-super-admin {email}`)، مش من الـ API.', 'Create the first super-admin with an Artisan command on the server (`app:make-super-admin {email}`), not via the API.'],
        ['صدّر الـ `permission_audits` للـ log system ومتمسحهاش.', 'Ship `permission_audits` to the logging system and never delete them.'],
      ),
      best(
        "الكود يسأل \"هل يقدر يعمل الفعل ده؟\" (permission + policy)، مش \"هو مين؟\" (role). الـ roles بيانات، والـ permissions عقد بين الكود والـ admins.",
        'Code asks "can they perform this action?" (permission + policy), not "who are they?" (role). Roles are data; permissions are the contract between code and admins.',
      ),
      mistake(
        "تعمل roles على guard `web` والمستخدم بيعمل authenticate بـ `sanctum` — كل الـ checks هترجع false أو `GuardDoesNotMatch` exception.",
        'Creating roles on the `web` guard while users authenticate with `sanctum` — every check returns false or throws `GuardDoesNotMatch`.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه الكود بيتشيك على permissions مش roles؟', 'Why does code check permissions instead of roles?'),
      options: [t('أسرع', 'Faster'), t('عشان الـ admin يعمل roles جديدة من غير تغيير الكود', 'So admins can create roles without code changes'), t('spatie بتجبرك', 'Spatie forces it')],
      answer: 1,
      explanation: t('الـ role مجموعة permissions متغيرة؛ الـ permission هي الفعل الثابت اللي الكود بيعرفه.', 'A role is a changeable bundle; a permission is the stable action the code knows about.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`Gate::before` رجعت `null` لمستخدم مش super-admin. النتيجة؟', '`Gate::before` returns `null` for a non-super-admin. Result?'),
      options: [t('رفض فوري', 'Immediate denial'), t('الـ check بيكمل للـ permissions والـ policies', 'The check continues to permissions and policies'), t('سماح', 'Allowed')],
      answer: 1,
      explanation: t('لو رجعت `false` كنت هتقفل كل حاجة على كل الناس.', 'Returning `false` would deny everything to everyone.'),
      difficulty: 'intermediate',
    },
    {
      q: t('مستخدم عنده `roles.manage` بس. إيه اللي يمنعه يدي نفسه role `finance`؟', 'A user holds only `roles.manage`. What stops them giving themselves `finance`?'),
      options: [t('الـ middleware', 'The middleware'), t('check في الـ service إن كل permission هيديها لازم تكون عنده', 'A service check that every granted permission is held by the actor'), t('مفيش حاجة', 'Nothing')],
      answer: 1,
      explanation: t('ده بالظبط الـ privilege escalation، والـ `permission:roles.manage` لوحده مش كفاية.', 'That is exactly privilege escalation; `permission:roles.manage` alone is not enough.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Permissions مؤقتة', 'Temporary permissions'),
      difficulty: 'advanced',
      requirements: [
        t('الـ admin يقدر يدي permission لمستخدم لمدة محددة (مثلا refund لمدة 24 ساعة)', 'Admins can grant a permission to a user for a limited time (e.g. refund for 24 hours)'),
        t('بعد الوقت ده تتشال تلقائي ويتسجل في الـ audit', 'It is revoked automatically afterwards and audited'),
      ],
      hints: [t('جدول `temporary_grants` + scheduled command كل دقيقة.', 'A `temporary_grants` table + a per-minute scheduled command.')],
      solution: {
        lang: 'php',
        code: `<?php
// migration: temporary_grants(id, user_id, permission, expires_at, granted_by)

// GrantService
public function grantTemporarily(User $actor, User $user, Permission $perm, CarbonInterface $until): void
{
    abort_unless($actor->can($perm), 403);
    $user->givePermissionTo($perm->value);
    TemporaryGrant::create([
        'user_id' => $user->id, 'permission' => $perm->value,
        'expires_at' => $until, 'granted_by' => $actor->id,
    ]);
}

// routes/console.php
Schedule::call(function () {
    TemporaryGrant::where('expires_at', '<=', now())->with('user')->each(function ($grant) {
        $grant->user->revokePermissionTo($grant->permission);
        PermissionAudit::create([
            'actor_id' => null, 'action' => 'permission.expired',
            'subject_id' => $grant->user_id, 'before' => [$grant->permission], 'after' => [],
        ]);
        $grant->delete();
    });
})->everyMinute()->name('expire-grants')->onOneServer();`,
      },
      explanation: t('الـ direct permission بتتدي عبر `model_has_permissions`، والـ scheduler بيشيلها؛ `revokePermissionTo` بيعمل cache reset تلقائي.', 'The direct permission goes through `model_has_permissions` and the scheduler removes it; `revokePermissionTo` resets the cache automatically.'),
    },
  ],
  interview: [
    {
      q: t('إمتى تستخدم middleware وإمتى policy في Laravel authorization؟', 'When do you use middleware vs a policy for Laravel authorization?'),
      a: t(
        "الـ middleware (`permission:reports.view`) لما القرار مش محتاج model — الـ route كله لنوع معين من المستخدمين. الـ policy لما القرار محتاج الـ model نفسه: ownership، حالة الطلب، تاريخه. وممكن الاتنين مع بعض: middleware كـ coarse check و policy كـ fine-grained.",
        'Middleware (`permission:reports.view`) when the decision needs no model — the whole route is for a class of users. A policy when the decision needs the model itself: ownership, order state, dates. They combine well: middleware as a coarse check, the policy as fine-grained.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('صمم RBAC لـ SaaS فيه شركات كتير وكل شركة ليها roles.', 'Design RBAC for a SaaS where each company has its own roles.'),
      a: t(
        "spatie teams mode: `team_id` على الـ roles والـ pivots، middleware بيعمل `setPermissionsTeamId()` من الـ tenant الحالي، الـ permissions نفسها global (معرفة في الكود)، والـ roles لكل tenant. الـ super-admin بتاع المنصة منفصل عن admin الشركة. والـ audit log فيه `team_id`.",
        'Spatie teams mode: `team_id` on roles and pivots, middleware calling `setPermissionsTeamId()` from the current tenant, permissions global (defined in code) and roles per tenant. The platform super-admin is separate from a company admin, and the audit log includes `team_id`.',
      ),
      level: 'advanced',
      kind: 'system-design',
    },
  ],
  related: ['laravel-authorization', 'laravel-project-auth-api', 'laravel-security', 'laravel-testing', 'laravel-project-ecommerce'],
  realWorld: [
    t('لوحات تحكم زي Filament و Nova بتستخدم spatie/laravel-permission مع policies بنفس الطريقة.', 'Admin panels like Filament and Nova use spatie/laravel-permission with policies in exactly this way.'),
    t('GitHub و AWS IAM بيمنعوا إنك تدي صلاحية أعلى من صلاحيتك — نفس فكرة منع الـ escalation.', 'GitHub and AWS IAM prevent granting more than you hold — the same anti-escalation idea.'),
  ],
};

const lessons: Lesson[] = [lesson];
export default lessons;
