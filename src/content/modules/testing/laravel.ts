import { t, p, ul, code, table, tip, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-laravel',
  title: t('اختبار Laravel بـ Pest و PHPUnit', 'Testing Laravel with Pest and PHPUnit'),
  summary: t(
    'الـ testing في Laravel: Pest مقابل PHPUnit، feature tests للـ HTTP و JSON APIs، `RefreshDatabase` والـ factories، `actingAs` و Sanctum، الـ fakes (Mail و Queue و Event و Http و Storage)، الـ datasets، و architecture tests.',
    'Testing in Laravel: Pest vs PHPUnit, feature tests for HTTP and JSON APIs, `RefreshDatabase` and factories, `actingAs` and Sanctum, fakes (Mail, Queue, Event, Http, Storage), datasets, and architecture tests.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('اختبار الـ Backend', 'Backend Testing'),
  prerequisites: ['testing-intro', 'testing-test-doubles'],
  objectives: [
    t('تكتب unit و feature tests بـ Pest وتفهم مقابلها في PHPUnit', 'Write unit and feature tests with Pest and understand the PHPUnit equivalent'),
    t('تختبر JSON APIs بـ `postJson` و `assertJson` و `assertJsonValidationErrors`', 'Test JSON APIs with `postJson`, `assertJson` and `assertJsonValidationErrors`'),
    t('تعزل الـ DB بـ `RefreshDatabase` وتبني data بالـ factories', 'Isolate the DB with `RefreshDatabase` and build data with factories'),
    t('تستخدم الـ fakes بدل الـ mocks للـ side effects', 'Use fakes instead of mocks for side effects'),
  ],
  sections: [
    sec('setup', t('Pest ولا PHPUnit؟', 'Pest or PHPUnit?'), [
      p(
        "الـ **Pest** مبني فوق PHPUnit — نفس الـ engine ونفس الـ assertions، بس syntax أبسط شبه Jest/Vitest (`it()`، `expect()`). من Laravel 11 الـ installer بيسألك تختار، وأغلب المشاريع الجديدة بتختار Pest. الـ tests بتتقسم: `tests/Unit` (من غير framework boot) و `tests/Feature` (بـ HTTP و DB).",
        "**Pest** is built on PHPUnit — same engine, same assertions, but a lighter Jest/Vitest-like syntax (`it()`, `expect()`). Since Laravel 11 the installer asks which you want, and most new projects choose Pest. Tests split into `tests/Unit` (no framework boot) and `tests/Feature` (HTTP and DB).",
      ),
      code('php', `
        // Pest
        it('calculates VAT at 14%', function () {
            expect(Money::vat(10000))->toBe(1400);
        });

        // Same test in PHPUnit
        final class MoneyTest extends TestCase
        {
            public function test_calculates_vat_at_14_percent(): void
            {
                $this->assertSame(1400, Money::vat(10000));
            }
        }
      `),
      code('bash', `
        php artisan test --parallel           # or ./vendor/bin/pest --parallel
        php artisan test --filter=OrderTest
        php artisan make:test OrderApiTest --pest
      `),
      code('xml', `
        <!-- phpunit.xml: tests use an isolated DB and sync drivers -->
        <php>
          <env name="APP_ENV" value="testing"/>
          <env name="DB_CONNECTION" value="pgsql"/>
          <env name="DB_DATABASE" value="app_test"/>
          <env name="QUEUE_CONNECTION" value="sync"/>
          <env name="MAIL_MAILER" value="array"/>
          <env name="BCRYPT_ROUNDS" value="4"/>
        </php>
      `, {
        notes: [
          [4, 'الـ default بيكون SQLite in-memory. سريع، بس لو بتستخدم features خاصة بـ Postgres/MySQL اختبر على نفس الـ engine.', 'The default is in-memory SQLite. Fast, but if you use Postgres/MySQL-specific features test on the same engine.'],
          [8, 'bcrypt بـ 4 rounds في الـ tests بس عشان السرعة.', 'bcrypt with 4 rounds in tests only, for speed.'],
        ],
      }),
    ]),
    sec('feature', t('Feature Tests للـ API', 'Feature tests for APIs'), [
      code('php', `
        use App\\Models\\{User, Product, Order};
        use Illuminate\\Foundation\\Testing\\RefreshDatabase;
        use Laravel\\Sanctum\\Sanctum;

        uses(RefreshDatabase::class);

        it('creates an order for the authenticated user', function () {
            $user = User::factory()->create();
            $product = Product::factory()->create(['price_cents' => 4500, 'stock' => 10]);
            Sanctum::actingAs($user, ['orders:write']);

            $response = $this->postJson('/api/orders', [
                'items' => [['product_id' => $product->id, 'qty' => 2]],
            ]);

            $response->assertCreated()
                ->assertHeader('Location')
                ->assertJsonPath('data.total_cents', 9000)
                ->assertJsonStructure(['data' => ['id', 'status', 'total_cents', 'items']]);

            $this->assertDatabaseHas('orders', ['user_id' => $user->id, 'total_cents' => 9000]);
            expect($product->fresh()->stock)->toBe(8);
        });

        it('rejects guests', function () {
            $this->postJson('/api/orders', [])->assertUnauthorized();
        });

        it('validates the payload', function () {
            Sanctum::actingAs(User::factory()->create(), ['orders:write']);
            $this->postJson('/api/orders', ['items' => [['product_id' => 999, 'qty' => 0]]])
                ->assertUnprocessable()
                ->assertJsonValidationErrors(['items.0.product_id', 'items.0.qty']);
        });

        it('hides other users\\' orders', function () {
            $order = Order::factory()->create();
            Sanctum::actingAs(User::factory()->create());
            $this->getJson("/api/orders/{$order->id}")->assertNotFound();
        });
      `, {
        notes: [
          [5, '`RefreshDatabase` بيعمل migrate مرة واحدة ويلف كل test في transaction بترجع في الآخر.', '`RefreshDatabase` migrates once and wraps each test in a transaction that is rolled back.'],
          [10, '`Sanctum::actingAs` بيعمل authenticate بـ abilities محددة من غير token حقيقي. للـ session auth استخدم `$this->actingAs($user)`.', '`Sanctum::actingAs` authenticates with specific abilities without a real token. For session auth use `$this->actingAs($user)`.'],
          [12, '`postJson` بيبعت `Accept: application/json`، فالـ validation errors بترجع 422 JSON مش redirect.', '`postJson` sends `Accept: application/json`, so validation errors return 422 JSON instead of a redirect.'],
          [22, '`fresh()` بيعيد قراية الـ model من الـ DB.', '`fresh()` reloads the model from the DB.'],
        ],
      }),
      code('php', `
        // database/factories/OrderFactory.php — states make intent readable
        public function definition(): array
        {
            return [
                'user_id' => User::factory(),
                'status' => 'pending',
                'total_cents' => fake()->numberBetween(1000, 100000),
            ];
        }
        public function paid(): static
        {
            return $this->state(fn () => ['status' => 'paid', 'paid_at' => now()]);
        }

        // usage
        $orders = Order::factory()->paid()->count(3)->for($user)->has(OrderItem::factory()->count(2), 'items')->create();
      `),
    ]),
    sec('fakes', t('الـ Fakes: اختبار الـ Side Effects', 'Fakes: testing side effects'), [
      p(
        "Laravel بيديك **fakes** جاهزة لكل facade فيه side effects. الفكرة زي ما شفنا في [[testing-test-doubles]]: الـ fake بيسجل اللي حصل بدل ما يعمله، وبعدين تسأله. أنضف بكتير من الـ mocks لأنك بتتأكد من النتيجة مش من تفاصيل الـ calls.",
        "Laravel ships **fakes** for every side-effecting facade. As in [[testing-test-doubles]]: a fake records what happened instead of doing it, and you query it afterwards. Much cleaner than mocks because you assert outcomes, not call details.",
      ),
      code('php', `
        it('confirms a paid order: mail, job, event, receipt', function () {
            Mail::fake();
            Queue::fake();
            Event::fake([OrderPaid::class]);
            Storage::fake('s3');
            Http::fake([
                'api.paymob.example/*' => Http::response(['success' => true, 'id' => 'tx_1'], 200),
                '*' => Http::response(status: 500),
            ]);

            $order = Order::factory()->create(['status' => 'pending']);
            $this->postJson("/api/orders/{$order->id}/pay")->assertOk();

            Mail::assertQueued(OrderConfirmation::class, fn ($m) => $m->hasTo($order->user->email));
            Queue::assertPushed(GenerateInvoicePdf::class, fn ($job) => $job->order->is($order));
            Event::assertDispatched(OrderPaid::class);
            Http::assertSent(fn ($req) => $req->url() === 'https://api.paymob.example/v1/charges' && $req['amount_cents'] === $order->total_cents);
            Http::assertSentCount(1);
        });

        it('handles a payment provider outage', function () {
            Http::fake(['api.paymob.example/*' => Http::failedConnection()]);
            $order = Order::factory()->create();
            $this->postJson("/api/orders/{$order->id}/pay")
                ->assertStatus(502)->assertJsonPath('title', 'Payment provider unavailable');
            expect($order->fresh()->status)->toBe('pending');
        });
      `, {
        notes: [
          [8, 'catch-all بـ 500 عشان أي call لـ URL مش متوقع يفشل بوضوح.', 'A catch-all 500 so any unexpected URL call fails loudly.'],
          [15, '`Queue::fake()` بيمنع الـ job من التنفيذ. عايز تختبر الـ job نفسه؟ اعمله unit test لوحده: `(new GenerateInvoicePdf($order))->handle()`.', '`Queue::fake()` prevents the job from running. To test the job itself, unit test it: `(new GenerateInvoicePdf($order))->handle()`.'],
        ],
      }),
      tip(
        "`Http::preventStrayRequests()` في الـ `Pest.php` أو `TestCase` بيفشل أي test بيعمل HTTP request حقيقي من غير fake — نفس فكرة `onUnhandledRequest: 'error'` في MSW.",
        "`Http::preventStrayRequests()` in `Pest.php` or `TestCase` fails any test making a real HTTP request without a fake — the same idea as MSW's `onUnhandledRequest: 'error'`.",
      ),
    ]),
    sec('pest-power', t('Datasets و Architecture Tests', 'Datasets and architecture tests'), [
      code('php', `
        // Datasets: one test, many cases
        it('rejects invalid emails', function (string $email) {
            $this->postJson('/api/register', ['email' => $email, 'password' => 'long-enough-password'])
                ->assertJsonValidationErrors('email');
        })->with(['plainaddress', '@missing-local.com', 'mona@', 'mona@@example.com']);

        // Authorization matrix
        it('enforces refund permissions', function (string $role, int $status) {
            $user = User::factory()->withRole($role)->create();
            $order = Order::factory()->paid()->create(['organization_id' => $user->organization_id]);
            $this->actingAs($user)->postJson("/api/orders/{$order->id}/refund")->assertStatus($status);
        })->with([
            'admin'   => ['admin', 200],
            'support' => ['support', 403],
            'viewer'  => ['viewer', 403],
        ]);

        // tests/ArchTest.php — enforce architecture rules
        arch('controllers do not use the DB facade directly')
            ->expect('App\\Http\\Controllers')->not->toUse('Illuminate\\Support\\Facades\\DB');
        arch('no debugging leftovers')->expect(['dd', 'dump', 'ray', 'var_dump'])->not->toBeUsed();
        arch()->preset()->security();
      `, {
        notes: [
          [21, 'الـ arch tests بتمنع الـ architecture من إنها تتآكل مع الوقت.', 'Arch tests stop the architecture from eroding over time.'],
          [24, 'الـ `security` preset بيمنع حاجات زي `eval` و `md5` و `exec`.', 'The `security` preset forbids things like `eval`, `md5` and `exec`.'],
        ],
      }),
      version(
        "Pest 3 (مع Laravel 11+) ضاف arch presets، mutation testing (`--mutate`)، و team management helpers. Pest 4 ضاف browser testing مبني على Playwright (`visit('/')->click('Login')`).",
        "Pest 3 (with Laravel 11+) added arch presets, mutation testing (`--mutate`) and team helpers. Pest 4 added Playwright-powered browser testing (`visit('/')->click('Login')`).",
      ),
      table(
        [t('الأداة', 'Tool'), t('بتختبر', 'Tests')],
        [t('`$this->get()` / `postJson()`', '`$this->get()` / `postJson()`'), t('HTTP layer: routes و middleware و controllers و validation', 'HTTP layer: routes, middleware, controllers, validation')],
        [t('`$this->artisan()`', '`$this->artisan()`'), t('commands: `->expectsOutput()->assertExitCode(0)`', 'Commands: `->expectsOutput()->assertExitCode(0)`')],
        [t('`Livewire::test()`', '`Livewire::test()`'), t('Livewire components', 'Livewire components')],
        [t('Pest browser / Dusk', 'Pest browser / Dusk'), t('browser حقيقي (e2e)', 'A real browser (e2e)')],
      ),
    ]),
    sec('practices', t('أخطاء وأفضل ممارسات', 'Mistakes and best practices'), [
      mistake(
        "تعمل `Mockery::mock(OrderRepository::class)` لكل حاجة في feature test. كده الـ test بيعدي حتى لو الـ query مكسورة. في الـ feature tests استخدم DB حقيقية والـ fakes بس للحاجات الخارجية.",
        "`Mockery::mock(OrderRepository::class)` for everything in a feature test. The test passes even when the query is broken. In feature tests use the real DB and fakes only for external things.",
      ),
      warn(
        "`RefreshDatabase` بيستخدم transactions. لو الكود بيستخدم أكتر من DB connection، أو بتختبر حاجة بتعمل commit (زي `DB::afterCommit` callbacks)، ممكن تحتاج `DatabaseTruncation` بدله.",
        "`RefreshDatabase` uses transactions. If the code uses multiple DB connections or you test commit-dependent behavior (such as `DB::afterCommit` callbacks), you may need `DatabaseTruncation` instead.",
      ),
      ul(
        ["استخدم `freezeTime()` أو `travel(3)->days()` لأي logic معتمد على الوقت (expiry، subscriptions).", "Use `freezeTime()` or `travel(3)->days()` for any time-dependent logic (expiry, subscriptions)."],
        ["`$this->withoutExceptionHandling()` مؤقتاً لما test بيفشل بـ 500 غامض — هيوريك الـ exception الحقيقي.", "Temporarily call `$this->withoutExceptionHandling()` when a test fails with a mysterious 500 — it reveals the real exception."],
        ["شغّل `php artisan test --parallel --coverage --min=80` في CI (شوف [[testing-coverage]]).", "Run `php artisan test --parallel --coverage --min=80` in CI (see [[testing-coverage]])."],
      ),
      best(
        "لكل endpoint: happy path + guest (401) + wrong user/role (403/404) + validation (422) + side effects بالـ fakes. والـ datasets بتخلي الـ authorization matrix مقروءة كجدول.",
        "For each endpoint: happy path + guest (401) + wrong user/role (403/404) + validation (422) + side effects via fakes. Datasets make the authorization matrix read like a table.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه `postJson` بدل `post` في API tests؟', 'Why `postJson` instead of `post` in API tests?'),
      options: [
        t('أسرع', 'Faster'),
        t('بيبعت `Accept: application/json` فالـ validation بترجع 422 JSON مش redirect', 'It sends `Accept: application/json`, so validation returns 422 JSON instead of a redirect'),
        t('بيعمل authenticate', 'It authenticates'),
        t('مفيش فرق', 'No difference'),
      ],
      answer: 1,
      explanation: t('من غير Accept header، Laravel بيعمل redirect back مع errors في الـ session.', 'Without the Accept header, Laravel redirects back with errors in the session.'),
      difficulty: 'beginner',
    },
    {
      q: t('`Queue::fake()` بيعمل إيه للـ jobs؟', 'What does `Queue::fake()` do to jobs?'),
      options: [t('بيشغلها sync', 'Runs them synchronously'), t('بيسجلها من غير ما يشغلها عشان تعمل assert', 'Records them without running, for assertions'), t('بيمسحها', 'Deletes them'), t('بيبعتها لـ Redis', 'Sends them to Redis')],
      answer: 1,
      explanation: t('بعدها `Queue::assertPushed`.', 'Then use `Queue::assertPushed`.'),
      difficulty: 'beginner',
    },
    {
      q: t('`RefreshDatabase` بيعزل الـ tests إزاي؟', 'How does `RefreshDatabase` isolate tests?'),
      options: [t('بيعمل migrate:fresh قبل كل test', 'migrate:fresh before every test'), t('migrate مرة واحدة + transaction بترجع لكل test', 'Migrate once + a rolled-back transaction per test'), t('بيمسح الـ DB file', 'Deletes the DB file'), t('مابيعزلش', 'It does not')],
      answer: 1,
      explanation: t('ده اللي بيخليه سريع.', 'That is what makes it fast.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اختبر feature "نسيت كلمة السر"', 'Test the "forgot password" feature'),
      difficulty: 'intermediate',
      requirements: [
        t('`POST /api/forgot-password` بيبعت notification للـ email لو موجود.', '`POST /api/forgot-password` sends a notification if the email exists.'),
        t('بيرجع نفس الـ response (200 ونفس الرسالة) سواء الـ email موجود أو لأ.', 'It returns the same response (200, same message) whether or not the email exists.'),
        t('limited بـ 3 requests في الدقيقة.', 'Rate limited to 3 requests per minute.'),
      ],
      hints: [t('`Notification::fake()` و `Notification::assertSentTo` و `assertNothingSent`.', '`Notification::fake()`, `Notification::assertSentTo` and `assertNothingSent`.')],
      solution: {
        lang: 'php',
        code: `beforeEach(fn () => Notification::fake());

it('sends a reset link to an existing user', function () {
    $user = User::factory()->create();
    $this->postJson('/api/forgot-password', ['email' => $user->email])
        ->assertOk()->assertJsonPath('message', 'If the email exists, a reset link has been sent.');
    Notification::assertSentTo($user, ResetPassword::class);
});

it('responds identically for unknown emails', function () {
    $this->postJson('/api/forgot-password', ['email' => 'ghost@example.com'])
        ->assertOk()->assertJsonPath('message', 'If the email exists, a reset link has been sent.');
    Notification::assertNothingSent();
});

it('is rate limited', function () {
    foreach (range(1, 3) as $_) {
        $this->postJson('/api/forgot-password', ['email' => 'a@b.co'])->assertOk();
    }
    $this->postJson('/api/forgot-password', ['email' => 'a@b.co'])->assertTooManyRequests();
});`,
      },
      explanation: t('التاني بيمنع الـ user enumeration، والتالت بيتأكد من الـ throttle middleware.', 'The second prevents user enumeration; the third verifies the throttle middleware.'),
    },
  ],
  interview: [
    {
      q: t('امتى تستخدم fake وامتى mock في Laravel؟', 'When do you use a fake vs a mock in Laravel?'),
      a: t(
        "الـ fakes (Mail و Queue و Event و Http و Storage و Notification) للـ side effects الخارجية: بتسجل وبتسأل عن النتيجة. الـ Mockery mocks نادراً، لما تختبر class بتعتمد على interface مكلفة أو مش ليها fake، وفي unit tests بس. في feature tests أفضّل DB حقيقية وكود حقيقي لأن الـ mocks بتخبي bugs التكامل.",
        "Fakes (Mail, Queue, Event, Http, Storage, Notification) for external side effects: they record and you assert outcomes. Mockery mocks rarely, when testing a class that depends on an expensive interface without a fake, and only in unit tests. In feature tests I prefer the real DB and real code because mocks hide integration bugs.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['testing-intro', 'testing-test-doubles', 'testing-node-api', 'testing-coverage', 'laravel', 'security-rbac-permissions'],
  realWorld: [
    t('Laravel framework نفسه فيه أكتر من 10,000 test بـ PHPUnit.', 'The Laravel framework itself has over 10,000 PHPUnit tests.'),
    t('Laravel Cloud و Forge بيستخدموا Pest arch tests لفرض قواعد الـ architecture.', 'Teams behind Laravel Cloud and Forge use Pest arch tests to enforce architecture rules.'),
  ],
};
export default lesson;
