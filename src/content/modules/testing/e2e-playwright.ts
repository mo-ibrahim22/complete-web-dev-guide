import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-e2e-playwright',
  title: t('الـ End-to-End Testing بـ Playwright', 'End-to-End Testing with Playwright'),
  summary: t(
    'الـ E2E tests بـ Playwright: الـ locators والـ auto-waiting والـ web-first assertions، إعادة استخدام الـ login بالـ storageState، الـ Page Object Model، الـ network mocking، الـ fixtures، الـ debugging بالـ trace viewer، وتشغيلها في CI من غير flakiness.',
    'E2E tests with Playwright: locators, auto-waiting and web-first assertions, reusing login via storageState, the Page Object Model, network mocking, fixtures, debugging with the trace viewer, and running in CI without flakiness.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الـ E2E والجودة', 'E2E and Quality'),
  prerequisites: ['testing-intro'],
  objectives: [
    t('تعرف امتى الـ E2E test يستاهل تكلفته', 'Know when an E2E test is worth its cost'),
    t('تكتب tests بـ locators و web-first assertions من غير `waitForTimeout`', 'Write tests with locators and web-first assertions without `waitForTimeout`'),
    t('تعمل login مرة واحدة وتشاركه بـ storageState', 'Log in once and share it via storageState'),
    t('تنظم الـ tests بـ Page Objects و fixtures', 'Organize tests with Page Objects and fixtures'),
    t('تعمل debug لـ test فاشل في CI بالـ trace', 'Debug a failing CI test with a trace'),
  ],
  sections: [
    sec('what', t('الـ E2E: قمة الـ pyramid', 'E2E: the top of the pyramid'), [
      p(
        "الـ E2E test بيفتح browser حقيقي على التطبيق كله (frontend + backend + DB) ويعمل اللي اليوزر بيعمله: يسجل، يضيف للـ cart، يدفع. ده الـ test الوحيد اللي بيقولك \"الـ system كله شغال مع بعض\". بس هو الأبطأ والأغلى في الصيانة، فزي ما شفنا في [[testing-intro]]: عدد قليل يغطي الـ **critical user journeys** — login، checkout، signup — مش كل validation message.",
        "An E2E test opens a real browser against the whole app (frontend + backend + DB) and does what users do: sign up, add to cart, pay. It is the only test that says \"the whole system works together\". It is also the slowest and costliest to maintain, so as in [[testing-intro]]: a small number covering **critical user journeys** — login, checkout, signup — not every validation message.",
      ),
      table(
        ['', 'Playwright', 'Cypress', 'Selenium'],
        [t('Browsers', 'Browsers'), 'Chromium, Firefox, WebKit', t('Chromium و Firefox و WebKit (experimental)', 'Chromium, Firefox, WebKit (experimental)'), t('كلهم عبر WebDriver', 'All via WebDriver')],
        [t('Multi-tab / multi-origin', 'Multi-tab / multi-origin'), '✅', t('محدود', 'Limited'), '✅'],
        [t('Parallelism', 'Parallelism'), t('مجاني built-in', 'Free, built-in'), t('مدفوع في Cloud', 'Paid via Cloud'), t('Grid', 'Grid')],
        [t('Auto-waiting', 'Auto-waiting'), '✅', '✅', t('يدوي', 'Manual')],
        [t('اللغات', 'Languages'), 'TS/JS, Python, Java, .NET', 'JS/TS', t('كتير', 'Many')],
      ),
      code('bash', `
        npm init playwright@latest
        npx playwright test                 # headless, all projects, parallel
        npx playwright test --ui            # interactive UI mode
        npx playwright codegen localhost:5173   # record actions into code
      `),
    ]),
    sec('locators', t('الـ Locators والـ Auto-waiting', 'Locators and auto-waiting'), [
      p(
        "أهم فكرة في Playwright: الـ **locator** مش element، هو *وصفة* للوصول للـ element. كل action (`click`، `fill`) بيستنى أوتوماتيك لحد ما الـ element يبقى موجود وظاهر و enabled ومستقر. والـ **web-first assertions** (`await expect(locator).toBeVisible()`) بتعمل retry لحد ما تنجح أو الـ timeout يخلص. النتيجة: مفيش `sleep` يدوي.",
        "The key Playwright idea: a **locator** is not an element but a *recipe* for finding one. Every action (`click`, `fill`) auto-waits until the element is attached, visible, enabled and stable. **Web-first assertions** (`await expect(locator).toBeVisible()`) retry until they pass or time out. Result: no manual sleeps.",
      ),
      code('typescript', `
        import { test, expect } from '@playwright/test';

        test('guest can search and add a product to the cart', async ({ page }) => {
          await page.goto('/');
          await page.getByRole('searchbox', { name: 'Search products' }).fill('koshary');
          await page.getByRole('searchbox', { name: 'Search products' }).press('Enter');

          const card = page.getByRole('article').filter({ hasText: 'Koshary Mix' });
          await expect(card).toBeVisible();
          await card.getByRole('button', { name: 'Add to cart' }).click();

          await expect(page.getByRole('link', { name: /cart/i })).toHaveText(/1/);
          await page.getByRole('link', { name: /cart/i }).click();
          await expect(page).toHaveURL(/\\/cart$/);
          await expect(page.getByRole('row', { name: /koshary mix/i })).toContainText('45.00');
        });
      `, {
        notes: [
          [5, 'نفس فلسفة Testing Library: role و accessible name أولاً.', 'The same philosophy as Testing Library: role and accessible name first.'],
          [8, '`filter({ hasText })` بيضيق الـ locator لـ card معين من وسط list.', '`filter({ hasText })` narrows the locator to one card within a list.'],
          [12, 'الـ assertion بيعمل retry لحد 5 ثواني (default) لحد ما الـ badge يتحدث.', 'The assertion retries for up to 5 seconds (default) until the badge updates.'],
        ],
      }),
      mistake(
        "`await page.waitForTimeout(3000)` أو `expect(await locator.isVisible()).toBe(true)`. الأولى بتبطأ وبرضه flaky، والتانية بتقرا القيمة مرة واحدة من غير retry. استخدم `await expect(locator).toBeVisible()`.",
        "`await page.waitForTimeout(3000)` or `expect(await locator.isVisible()).toBe(true)`. The first slows tests and is still flaky; the second reads once with no retry. Use `await expect(locator).toBeVisible()`.",
      ),
    ]),
    sec('auth', t('الـ Login مرة واحدة: storageState', 'Log in once: storageState'), [
      p(
        "لو كل test بيعمل login من الـ UI، الـ suite هيبقى بطيء والـ login page بقت single point of failure. الحل: **setup project** بيعمل login مرة، يحفظ الـ cookies والـ localStorage في ملف، وباقي الـ tests بتبدأ logged in.",
        "If every test logs in through the UI, the suite is slow and the login page becomes a single point of failure. The fix: a **setup project** logs in once, saves cookies and localStorage to a file, and every other test starts logged in.",
      ),
      code('typescript', `
        // playwright.config.ts
        export default defineConfig({
          testDir: './e2e',
          fullyParallel: true,
          retries: process.env.CI ? 2 : 0,
          use: { baseURL: 'http://localhost:5173', trace: 'on-first-retry', screenshot: 'only-on-failure' },
          webServer: { command: 'npm run dev:e2e', url: 'http://localhost:5173', reuseExistingServer: !process.env.CI },
          projects: [
            { name: 'setup', testMatch: /auth\\.setup\\.ts/ },
            { name: 'chromium', use: { ...devices['Desktop Chrome'], storageState: 'e2e/.auth/user.json' }, dependencies: ['setup'] },
            { name: 'mobile', use: { ...devices['Pixel 7'], storageState: 'e2e/.auth/user.json' }, dependencies: ['setup'] },
          ],
        });

        // e2e/auth.setup.ts
        import { test as setup, expect } from '@playwright/test';
        setup('authenticate', async ({ request }) => {
          const res = await request.post('/api/test/login', { data: { email: 'e2e@shop.test' } });
          expect(res.ok()).toBeTruthy();
          await request.storageState({ path: 'e2e/.auth/user.json' });
        });
      `, {
        notes: [
          [6, '`trace: on-first-retry` بيسجل trace كامل (DOM snapshots و network و console) لما test يفشل ويتعمله retry.', '`trace: on-first-retry` records a full trace (DOM snapshots, network, console) when a test fails and retries.'],
          [7, 'Playwright بيشغل الـ dev server بنفسه قبل الـ tests.', 'Playwright starts the dev server itself before the tests.'],
          [19, 'login عبر API (endpoint متاح في بيئة الـ test بس) أسرع وأثبت من الـ UI. الـ UI login ليه test واحد مخصوص.', 'Logging in via an API (an endpoint enabled only in the test environment) is faster and sturdier than the UI. The UI login gets one dedicated test.'],
        ],
      }),
      warn(
        "ضيف `e2e/.auth/` للـ `.gitignore`، و endpoint زي `/api/test/login` لازم يتسجل **بس** لما `APP_ENV=testing`. لو اتنشر في production ده backdoor.",
        "Add `e2e/.auth/` to `.gitignore`, and an endpoint like `/api/test/login` must be registered **only** when `APP_ENV=testing`. Shipped to production, it is a backdoor.",
      ),
    ]),
    sec('pom', t('Page Objects و Fixtures و Network Mocking', 'Page Objects, fixtures and network mocking'), [
      code('typescript', `
        // e2e/pages/checkout.page.ts
        export class CheckoutPage {
          constructor(private page: Page) {}
          readonly placeOrder = () => this.page.getByRole('button', { name: 'Place order' });
          async fillAddress(a: { street: string; city: string }) {
            await this.page.getByLabel('Street').fill(a.street);
            await this.page.getByLabel('City').selectOption(a.city);
          }
          async expectConfirmed() {
            await expect(this.page.getByRole('heading', { name: /order confirmed/i })).toBeVisible();
          }
        }

        // e2e/fixtures.ts — inject page objects and seeded data into tests
        export const test = base.extend<{ checkout: CheckoutPage; cartWithItem: void }>({
          checkout: async ({ page }, use) => { await use(new CheckoutPage(page)); },
          cartWithItem: async ({ request }, use) => {
            await request.post('/api/cart/items', { data: { sku: 'TEA-01', qty: 1 } });
            await use();
            await request.delete('/api/cart');
          },
        });

        // e2e/checkout.spec.ts
        test('checkout with cash on delivery', async ({ page, checkout, cartWithItem }) => {
          await page.goto('/checkout');
          await checkout.fillAddress({ street: '12 Tahrir St', city: 'Cairo' });
          await page.getByLabel('Cash on delivery').check();
          await checkout.placeOrder().click();
          await checkout.expectConfirmed();
        });

        test('shows a friendly error when payments are down', async ({ page, checkout, cartWithItem }) => {
          await page.route('**/api/payments', (route) => route.fulfill({ status: 503, json: { title: 'Unavailable' } }));
          await page.goto('/checkout');
          await checkout.fillAddress({ street: '12 Tahrir St', city: 'Cairo' });
          await checkout.placeOrder().click();
          await expect(page.getByRole('alert')).toContainText(/try again/i);
        });
      `, {
        notes: [
          [19, 'الـ fixture بيجهز البيانات عبر API قبل الـ test وينظف بعده — أسرع بكتير من إنك تعمل كده بالـ UI.', 'The fixture seeds data via the API before the test and cleans up after — far faster than via the UI.'],
          [35, '`page.route` بيعترض requests الـ browser. مفيد لحالات صعب تعملها حقيقية (provider واقع).', '`page.route` intercepts browser requests. Useful for states hard to produce for real (a provider outage).'],
        ],
      }),
      tip(
        "Playwright بيعمل **visual comparisons** كمان: `await expect(page).toHaveScreenshot()`. والـ `@axe-core/playwright` بيضيف accessibility scan: `new AxeBuilder({ page }).analyze()`.",
        "Playwright also does **visual comparisons**: `await expect(page).toHaveScreenshot()`. And `@axe-core/playwright` adds accessibility scans: `new AxeBuilder({ page }).analyze()`.",
      ),
    ]),
    sec('ci', t('الـ CI والـ Flakiness والـ Debugging', 'CI, flakiness and debugging'), [
      diagram(`
        flowchart LR
          PR["Pull request"] --> B["build app"]
          B --> S["start API + DB containers, seed"]
          S --> E["playwright test --shard=1/4 ... 4/4"]
          E -- fail --> R["upload HTML report + traces"]
          E -- pass --> M["merge"]
      `),
      code('yaml', `
        e2e:
          runs-on: ubuntu-latest
          strategy: { matrix: { shard: [1, 2, 3, 4] } }
          steps:
            - uses: actions/checkout@v4
            - run: npm ci
            - run: npx playwright install --with-deps chromium
            - run: docker compose -f docker-compose.e2e.yml up -d --wait
            - run: npx playwright test --project=chromium --shard=\${{ matrix.shard }}/4
            - uses: actions/upload-artifact@v4
              if: failure()
              with: { name: report-\${{ matrix.shard }}, path: playwright-report }
      `),
      table(
        [t('سبب الـ flakiness', 'Flakiness cause'), t('العلاج', 'Fix')],
        [t('sleeps ثابتة', 'Fixed sleeps'), t('web-first assertions', 'Web-first assertions')],
        [t('بيانات مشتركة بين tests', 'Data shared between tests'), t('كل test يعمل بياناته (unique emails)', 'Each test creates its own data (unique emails)')],
        [t('animations', 'Animations'), t('`reducedMotion: \'reduce\'` في الـ config', '`reducedMotion: \'reduce\'` in config')],
        [t('third-party scripts (analytics، chat)', 'Third-party scripts (analytics, chat)'), t('اعملهم block بـ `page.route`', 'Block them with `page.route`')],
        [t('الوقت والتاريخ', 'Time and dates'), t('`page.clock.setFixedTime(...)`', '`page.clock.setFixedTime(...)`')],
      ),
      code('bash', `
        npx playwright show-trace test-results/checkout-chromium-retry1/trace.zip
        npx playwright test checkout.spec.ts --debug     # step through with the inspector
      `),
      best(
        "اعتبر أي flaky test bug: ماتعملش retry وتنسى. الـ `retries: 2` في CI بيديك trace، و Playwright بيعلّم الـ test كـ \"flaky\" في الـ report — صلّحه أو امسحه.",
        "Treat every flaky test as a bug: do not retry and forget. `retries: 2` in CI gives you a trace, and Playwright marks the test as \"flaky\" in the report — fix it or delete it.",
      ),
      ul(
        ["E2E لـ 5-20 journey أساسية. أي حاجة تانية (validation، edge cases) مكانها component/integration tests.", "E2E for 5–20 core journeys. Everything else (validation, edge cases) belongs in component/integration tests."],
        ["شغّل smoke subset (`--grep @smoke`) على كل PR، والـ suite كاملة nightly أو قبل الـ release.", "Run a smoke subset (`--grep @smoke`) on every PR and the full suite nightly or before release."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`await expect(locator).toBeVisible()` أحسن من `expect(await locator.isVisible()).toBe(true)` ليه؟', 'Why is `await expect(locator).toBeVisible()` better than `expect(await locator.isVisible()).toBe(true)`?'),
      options: [t('أقصر', 'Shorter'), t('بيعمل retry لحد ما ينجح أو الـ timeout يخلص', 'It retries until it passes or times out'), t('أسرع', 'Faster'), t('بيشتغل في Firefox بس', 'Only works in Firefox')],
      answer: 1,
      explanation: t('التانية بتاخد snapshot واحد في لحظة.', 'The second takes a single snapshot at one instant.'),
      difficulty: 'intermediate',
    },
    {
      q: t('فايدة الـ `storageState`؟', 'The benefit of `storageState`?'),
      options: [t('بيخزن الـ screenshots', 'Stores screenshots'), t('login مرة واحدة وكل الـ tests تبدأ authenticated', 'Log in once; every test starts authenticated'), t('بيخزن الـ DB', 'Stores the DB'), t('بيسرع الـ build', 'Speeds up the build')],
      answer: 1,
      explanation: t('بيحفظ cookies و localStorage في ملف.', 'It saves cookies and localStorage to a file.'),
      difficulty: 'beginner',
    },
    {
      q: t('test بيفشل في CI بس. أول حاجة تعملها؟', 'A test fails only in CI. First step?'),
      options: [t('تزود timeout', 'Increase the timeout'), t('تفتح الـ trace بـ `show-trace` وتشوف الـ DOM والـ network وقت الفشل', 'Open the trace with `show-trace` and inspect DOM and network at failure'), t('تمسح الـ test', 'Delete the test'), t('تضيف sleep', 'Add a sleep')],
      answer: 1,
      explanation: t('الـ trace بيوريك كل خطوة بالـ snapshots.', 'The trace shows every step with snapshots.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('E2E لـ signup كامل', 'A full signup E2E test'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب test يعمل signup بـ email فريد، ويتأكد إنه وصل للـ dashboard وإن اسمه ظاهر.', 'Write a test that signs up with a unique email and asserts it reaches the dashboard with the name shown.'),
        t('test تاني: email مستخدم قبل كده يطلع رسالة خطأ تحت الحقل.', 'A second test: an already-used email shows an error under the field.'),
      ],
      hints: [t('`Date.now()` أو `crypto.randomUUID()` في الـ email.', 'Use `Date.now()` or `crypto.randomUUID()` in the email.')],
      solution: {
        lang: 'typescript',
        code: `import { test, expect } from '@playwright/test';
test.use({ storageState: { cookies: [], origins: [] } });   // start logged out

test('new user can sign up', async ({ page }) => {
  const email = \`user-\${crypto.randomUUID()}@shop.test\`;
  await page.goto('/signup');
  await page.getByLabel('Full name').fill('Mona Adel');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('a-long-secure-passphrase');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\\/dashboard/);
  await expect(page.getByRole('heading', { name: /welcome, mona/i })).toBeVisible();
});

test('duplicate email shows a field error', async ({ page, request }) => {
  const email = \`dup-\${Date.now()}@shop.test\`;
  await request.post('/api/test/users', { data: { email } });
  await page.goto('/signup');
  await page.getByLabel('Full name').fill('Someone');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('a-long-secure-passphrase');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByLabel('Email')).toHaveAccessibleDescription(/already been taken/i);
});`,
      },
      explanation: t('emails فريدة بتخلي الـ tests تشتغل parallel، و `toHaveAccessibleDescription` بيتأكد إن الخطأ مربوط بالحقل بـ `aria-describedby`.', 'Unique emails let tests run in parallel, and `toHaveAccessibleDescription` checks that the error is linked to the field via `aria-describedby`.'),
    },
  ],
  interview: [
    {
      q: t('إزاي تقلل الـ flakiness في E2E tests؟', 'How do you reduce flakiness in E2E tests?'),
      a: t(
        "web-first assertions وauto-waiting بدل sleeps، locators بالـ role مش CSS، كل test بيانات مستقلة (factories عبر API و unique ids)، login بـ storageState، block للـ third-party scripts، التحكم في الوقت، تعطيل الـ animations، بيئة ثابتة (containers بـ seed)، وأي flaky test يتعامل كـ bug بالـ traces.",
        "Web-first assertions and auto-waiting instead of sleeps, role-based locators instead of CSS, independent data per test (API factories and unique ids), login via storageState, blocking third-party scripts, controlling time, disabling animations, a stable environment (seeded containers), and treating every flaky test as a bug using traces.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('ليه مش بنكتب كل الـ tests E2E؟', 'Why not write every test as E2E?'),
      a: t(
        "بطيئة (ثواني لكل test مقابل ميلي ثانية)، بتفشل لأسباب كتير غير الـ bug (network، data، timing)، ولما تفشل صعب تعرف السبب. الـ unit و integration tests بتدي feedback أسرع وأدق. الـ E2E للـ journeys الأساسية اللي لو باظت البيزنس يقف.",
        "They are slow (seconds per test vs milliseconds), fail for many reasons other than the bug (network, data, timing), and failures are hard to diagnose. Unit and integration tests give faster, more precise feedback. E2E is for the core journeys whose breakage stops the business.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['testing-intro', 'testing-react', 'testing-angular', 'testing-node-api', 'testing-coverage', 'nextjs'],
  realWorld: [
    t('VS Code و Microsoft Teams بيستخدموا Playwright للـ E2E (Playwright نفسه من Microsoft).', 'VS Code and Microsoft Teams use Playwright for E2E (Playwright itself is from Microsoft).'),
    t('Vitest Browser Mode و Pest 4 browser testing مبنيين على Playwright تحت.', 'Vitest Browser Mode and Pest 4 browser testing are built on Playwright underneath.'),
  ],
};
export default lesson;
