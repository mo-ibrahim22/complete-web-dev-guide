import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-testing',
  title: t('الـ Testing في Angular: services و components و HTTP و E2E', 'Testing Angular: Services, Components, HTTP and E2E'),
  summary: t(
    'إزاي تختبر Angular صح: `TestBed`، اختبار services و signals، components من منظور المستخدم (Testing Library / harnesses)، `HttpTestingController`، الـ async (fake timers)، و E2E بـ Playwright.',
    'How to test Angular properly: `TestBed`, testing services and signals, components from the user\'s perspective (Testing Library / harnesses), `HttpTestingController`, async (fake timers), and E2E with Playwright.',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-services-di', 'angular-http', 'angular-signals'],
  objectives: [
    t('تفهم الـ testing pyramid وتختار نوع الاختبار المناسب', 'Understand the testing pyramid and choose the right test type'),
    t('تختبر service فيه signals و HTTP', 'Test a service with signals and HTTP'),
    t('تختبر component بالتفاعل مع الـ DOM مش بالـ internals', 'Test a component through DOM interaction, not internals'),
    t('تكتب E2E test لـ flow حرج', 'Write an E2E test for a critical flow'),
  ],
  sections: [
    sec('pyramid', t('الأدوات والـ pyramid', 'Tools and the pyramid'), [
      p(
        "الهدف من الاختبارات إنك تغيّر الكود وإنت مطمّن. Angular CLI بيولّد ملف `*.spec.ts` لكل حاجة. الفكرة العامة للـ pyramid اتشرحت في [[testing]]؛ هنا هنركز على أدوات Angular.",
        "Tests exist so you can change code with confidence. The Angular CLI generates a `*.spec.ts` per artifact. The general pyramid idea is covered in [[testing]]; here we focus on Angular tooling.",
      ),
      version(
        "Karma deprecated. Angular 20 فيه experimental builder لـ Vitest (`@angular/build:unit-test`) وبقى الافتراضي في المشاريع الجديدة من Angular 21. Jest برضه شائع. الـ APIs بتاعة `TestBed` واحدة في كل الـ runners.",
        "Karma is deprecated. Angular 20 ships an experimental Vitest builder (`@angular/build:unit-test`), which became the default for new projects in Angular 21. Jest is also common. The `TestBed` APIs are identical across runners.",
      ),
      table(
        [t('المستوى', 'Level'), t('بيختبر', 'Tests'), t('الأداة', 'Tool'), t('الكمية', 'Amount')],
        ['Unit', t('pipes، functions، services', 'Pipes, functions, services'), 'Vitest/Jest + TestBed', t('كتير', 'Many')],
        ['Component / integration', t('component مع الـ template والـ children', 'Component with template and children'), 'TestBed + Testing Library / harnesses', t('كتير', 'Many')],
        ['E2E', t('flows كاملة في متصفح حقيقي', 'Full flows in a real browser'), 'Playwright / Cypress', t('قليل، للحاجات الحرجة', 'Few, for critical flows')],
      ),
    ]),
    sec('services', t('اختبار service', 'Testing a service'), [
      code('typescript', `
        describe('CartStore', () => {
          let store: CartStore;
          let http: HttpTestingController;

          beforeEach(() => {
            TestBed.configureTestingModule({
              providers: [provideHttpClient(), provideHttpClientTesting()],
            });
            store = TestBed.inject(CartStore);
            http = TestBed.inject(HttpTestingController);
          });

          afterEach(() => http.verify());

          it('adds items and computes totals', () => {
            store.add({ id: 'a', name: 'Mug', price: 100 });
            store.add({ id: 'a', name: 'Mug', price: 100 });
            expect(store.count()).toBe(2);
            expect(store.total()).toBe(200);
          });

          it('posts the order and clears the cart on checkout', async () => {
            store.add({ id: 'a', name: 'Mug', price: 100 });
            const done = store.checkout();

            const req = http.expectOne('/api/orders');
            expect(req.request.method).toBe('POST');
            expect(req.request.body.items).toHaveLength(1);
            req.flush({ id: 'o1' });

            await done;
            expect(store.items()).toEqual([]);
            expect(store.saving()).toBe(false);
          });
        });
      `, {
        notes: [
          [7, '`provideHttpClientTesting` بعد `provideHttpClient` — بيستبدل الـ backend بواحد وهمي.', '`provideHttpClientTesting` after `provideHttpClient` — replaces the backend with a fake.'],
          [13, '`verify()` بيفشّل الاختبار لو فيه طلب ما اتعملوش handle.', '`verify()` fails the test if any request was left unhandled.'],
          [18, 'الـ signals و `computed` بتتقري مباشرة في الاختبار — مفيش subscribe.', 'Signals and `computed` are read directly in tests — no subscribing.'],
          [28, '`flush` بيرد على الطلب بالـ body اللي تحدده.', '`flush` responds to the request with the given body.'],
        ],
      }),
      tip(
        "لاختبار `effect` استخدم `TestBed.tick()` (Angular 20+) عشان تشغّل الـ effects المعلقة — قبل كده كان `TestBed.flushEffects()`.",
        "To test an `effect` call `TestBed.tick()` (Angular 20+) to run pending effects — previously `TestBed.flushEffects()`.",
      ),
    ]),
    sec('components', t('اختبار component من منظور المستخدم', 'Testing a component from the user\'s perspective'), [
      p(
        "أهم قاعدة: اختبر **السلوك** مش الـ implementation. بدل ما تنادي `component.onSubmit()` وتشيك على property private، اكتب في الـ input واضغط الزرار وشوف إيه اللي ظهر. كده لو عملت refactor من غير ما تغيّر السلوك، الاختبار يفضل أخضر.",
        "The key rule: test **behavior**, not implementation. Instead of calling `component.onSubmit()` and checking a private property, type into the input, click the button and assert what appears. That way a behavior-preserving refactor keeps tests green.",
      ),
      code('typescript', `
        import { render, screen } from '@testing-library/angular';
        import userEvent from '@testing-library/user-event';

        it('shows validation then submits the login form', async () => {
          const login = vi.fn().mockResolvedValue(undefined);
          await render(LoginForm, { providers: [{ provide: AuthService, useValue: { login } }] });
          const user = userEvent.setup();

          await user.click(screen.getByRole('button', { name: /sign in/i }));
          expect(screen.getByText(/email is required/i)).toBeInTheDocument();

          await user.type(screen.getByLabelText(/email/i), 'mona@example.com');
          await user.type(screen.getByLabelText(/password/i), 'secret123');
          await user.click(screen.getByRole('button', { name: /sign in/i }));

          expect(login).toHaveBeenCalledWith({ email: 'mona@example.com', password: 'secret123' });
        });
      `, {
        notes: [
          [6, 'بنعمل mock للـ dependency بـ `useValue` — مش محتاجين backend.', 'We mock the dependency with `useValue` — no backend needed.'],
          [9, 'بنلاقي العناصر بالـ role والـ label زي ما المستخدم (وقارئ الشاشة) بيشوفها — ده كمان بيختبر الـ a11y.', 'We query by role and label as users (and screen readers) see them — this also checks a11y.'],
        ],
      }),
      code('typescript', `
        // plain TestBed + signal inputs
        it('renders the price badge', async () => {
          const fixture = TestBed.createComponent(PriceBadge);
          fixture.componentRef.setInput('amount', 1250);
          fixture.componentRef.setInput('currency', 'EGP');
          await fixture.whenStable();
          expect(fixture.nativeElement.textContent).toContain('1,250');
        });

        // Angular Material via component harnesses
        it('selects a country', async () => {
          const fixture = TestBed.createComponent(AddressForm);
          const loader = TestbedHarnessEnvironment.loader(fixture);
          const select = await loader.getHarness(MatSelectHarness.with({ selector: '[formControlName=country]' }));
          await select.open();
          await select.clickOptions({ text: 'Egypt' });
          expect(fixture.componentInstance.form.value.country).toBe('EG');
        });
      `, {
        notes: [
          [4, '`setInput` هو الطريقة الصح مع signal inputs (مش `component.amount = ...`).', '`setInput` is the right way with signal inputs (not `component.amount = ...`).'],
          [6, '`whenStable()` بيستنى الـ change detection والـ async — مناسب مع zoneless.', '`whenStable()` awaits change detection and async work — zoneless-friendly.'],
          [13, 'الـ harness بيخبّي تفاصيل الـ DOM بتاعة Material؛ لو اتغيرت في إصدار جديد الاختبار مش هيتكسر.', 'The harness hides Material DOM details; if they change in a new release the test survives.'],
        ],
      }),
    ]),
    sec('async', t('الـ async والـ timers', 'Async and timers'), [
      code('typescript', `
        it('debounces the search box', () => {
          vi.useFakeTimers();
          const api = { search: vi.fn().mockReturnValue(of([])) };
          TestBed.configureTestingModule({ providers: [{ provide: SearchApi, useValue: api }] });
          const fixture = TestBed.createComponent(SearchBox);
          const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

          for (const ch of ['a', 'an', 'ang']) {
            input.value = ch;
            input.dispatchEvent(new Event('input'));
            vi.advanceTimersByTime(100);
          }
          expect(api.search).not.toHaveBeenCalled();

          vi.advanceTimersByTime(300);
          expect(api.search).toHaveBeenCalledTimes(1);
          expect(api.search).toHaveBeenCalledWith('ang');
          vi.useRealTimers();
        });
      `, {
        notes: [
          [2, 'fake timers بتخلي اختبار `debounceTime(300)` فوري ومضمون.', 'Fake timers make testing `debounceTime(300)` instant and deterministic.'],
          [16, 'التأكد إن طلب واحد بس اتبعت بآخر قيمة — ده بالظبط الـ behavior المطلوب.', 'Asserting exactly one request with the last value — the exact desired behavior.'],
        ],
      }),
      info(
        "مع Zone.js لسه تقدر تستخدم `fakeAsync` + `tick()`. في التطبيقات zoneless، الـ fake timers بتاعة الـ runner (Vitest/Jest) + `await fixture.whenStable()` هما الطريق.",
        "With Zone.js you can still use `fakeAsync` + `tick()`. In zoneless apps, the runner's fake timers (Vitest/Jest) plus `await fixture.whenStable()` are the way.",
      ),
    ]),
    sec('e2e', t('E2E بـ Playwright', 'E2E with Playwright'), [
      diagram(`
        flowchart LR
          PR["Pull request"] --> U["Unit + component tests (fast)"]
          U --> B["ng build"]
          B --> E["Playwright E2E on preview env"]
          E --> M["Merge"]
      `),
      code('typescript', `
        import { test, expect } from '@playwright/test';

        test('guest can buy a product', async ({ page }) => {
          await page.route('**/api/payments', r => r.fulfill({ json: { status: 'paid' } }));
          await page.goto('/products/42');
          await page.getByRole('button', { name: 'Add to cart' }).click();
          await page.getByRole('link', { name: /cart \\(1\\)/i }).click();
          await page.getByRole('button', { name: 'Checkout' }).click();
          await page.getByLabel('Email').fill('guest@example.com');
          await page.getByRole('button', { name: 'Pay' }).click();
          await expect(page.getByText('Order confirmed')).toBeVisible();
        });
      `, {
        notes: [
          [4, 'بنعمل mock لـ payment provider الخارجي بس، وباقي الـ backend حقيقي.', 'We mock only the external payment provider; the rest of the backend is real.'],
          [11, '`expect` في Playwright بيعمل auto-wait — مفيش `sleep`.', 'Playwright `expect` auto-waits — no `sleep`.'],
        ],
      }),
    ]),
    sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "اختبار `should create` بس اللي الـ CLI بيولّده وتعتبر إن الـ coverage كويس. ده بيختبر إن الـ DI متظبط وخلاص.",
        "Keeping only the CLI-generated `should create` test and calling coverage good. It only proves DI is wired.",
      ),
      mistake(
        "عمل mock لكل حاجة لحد ما الاختبار يختبر الـ mocks. اعمل mock للحدود (HTTP، storage، الوقت) وسيب الـ children الحقيقيين.",
        "Mocking everything until the test only tests mocks. Mock boundaries (HTTP, storage, time) and keep real children.",
      ),
      warn(
        "الـ E2E الهشة (flaky) أسوأ من مفيش: الفريق بيتعلم يتجاهل اللون الأحمر. استخدم selectors بالـ role/label أو `data-testid`، ومتعتمدش على CSS classes أو timeouts ثابتة.",
        "Flaky E2E tests are worse than none: the team learns to ignore red. Use role/label selectors or `data-testid`, never CSS classes or fixed timeouts.",
      ),
      ul(
        ["اسم الاختبار يوصف السلوك: `shows an error when the API fails`.", "Name tests by behavior: `shows an error when the API fails`."],
        ["Arrange / Act / Assert واضحين في كل test.", "Clear Arrange / Act / Assert in every test."],
        ["اختبر الـ error و loading states مش الـ happy path بس.", "Test error and loading states, not only the happy path."],
      ),
      best(
        "اختبر الـ guards والـ interceptors كـ functions: `TestBed.runInInjectionContext(() => authGuard(route, state))`.",
        "Test guards and interceptors as functions: `TestBed.runInInjectionContext(() => authGuard(route, state))`.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه اللي بيعمله `http.verify()`؟', 'What does `http.verify()` do?'),
      options: [t('يفشّل لو فيه طلبات ما اتعملهاش handle', 'Fails if any requests were not handled'), t('يبعت الطلبات للسيرفر', 'Sends requests to the server'), t('يمسح الـ cache', 'Clears the cache')],
      answer: 0,
      explanation: t('بيضمن إن مفيش طلبات زيادة أو منسية.', 'It ensures no unexpected or forgotten requests.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إزاي تدي قيمة لـ signal input في الاختبار؟', 'How do you set a signal input in a test?'),
      options: ['`fixture.componentRef.setInput()`', '`component.price = 5`', '`component.price.set(5)`'],
      answer: 0,
      explanation: t('الـ `input()` read-only، و `setInput` بيمر بنفس مسار Angular.', '`input()` is read-only; `setInput` goes through Angular\'s own path.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه نفضّل `getByRole` على `querySelector(\'.btn-primary\')`؟', 'Why prefer `getByRole` over `querySelector(\'.btn-primary\')`?'),
      options: [t('أقرب للمستخدم ومش بيتكسر مع تغيير الـ CSS', 'Closer to the user and survives CSS changes'), t('أسرع', 'Faster'), t('إجباري في Angular', 'Required by Angular')],
      answer: 0,
      explanation: t('بيختبر السلوك والـ accessibility مع بعض.', 'It tests behavior and accessibility together.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('اختبر functional guard', 'Test a functional guard'),
      difficulty: 'intermediate',
      requirements: [
        t('`authGuard` بيرجع `true` لو المستخدم logged in، وإلا `UrlTree` لـ `/login?returnUrl=...`', '`authGuard` returns `true` when logged in, otherwise a `UrlTree` to `/login?returnUrl=...`'),
        t('اكتب اختبارين للحالتين', 'Write two tests for both cases'),
      ],
      solution: {
        lang: 'typescript',
        code: `describe('authGuard', () => {
  const run = (loggedIn: boolean, url = '/orders') => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthStore, useValue: { isLoggedIn: signal(loggedIn) } }],
    });
    return TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));
  };

  it('allows logged-in users', () => {
    expect(run(true)).toBe(true);
  });

  it('redirects guests to login with returnUrl', () => {
    const result = run(false) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/login?returnUrl=%2Forders');
  });
});`,
      },
      explanation: t(
        '`runInInjectionContext` بيسمح للـ guard يستخدم `inject()`. بنعمل mock للـ AuthStore بـ signal، ونقارن الـ UrlTree بعد serialize.',
        '`runInInjectionContext` lets the guard call `inject()`. We mock AuthStore with a signal and compare the serialized UrlTree.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي بتختبر component بيعمل HTTP call؟', 'How do you test a component that makes an HTTP call?'),
      a: t(
        "يا إما بعمل mock للـ service اللي بيعمل الـ call (أبسط وأسرع)، يا إما بستخدم `provideHttpClientTesting` و `HttpTestingController.expectOne` + `flush` عشان أختبر الـ integration. بختبر الـ loading و success و error من الـ DOM، وأعمل `verify()` في الآخر.",
        "Either mock the service that makes the call (simpler and faster) or use `provideHttpClientTesting` with `HttpTestingController.expectOne` + `flush` to test the integration. I assert loading, success and error states through the DOM, and call `verify()` at the end.",
      ),
      level: 'mid',
      kind: 'coding',
    },
    {
      q: t('Unit ولا E2E؟ إزاي توزّع الاختبارات؟', 'Unit or E2E? How do you distribute tests?'),
      a: t(
        "أغلب الاختبارات unit و component لأنها سريعة ومحددة. E2E قليلة للـ flows اللي لو وقعت الشركة بتخسر فلوس: login، checkout، الدفع. الـ E2E تقيلة وأبطأ وأكتر عرضة للـ flakiness.",
        "Most tests are unit and component tests because they are fast and precise. A few E2E tests cover flows whose failure costs money: login, checkout, payment. E2E is heavier, slower and more prone to flakiness.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['angular-http-interceptors', 'angular-reactive-forms', 'angular-state-management', 'testing'],
  realWorld: [
    t('PR checks بتشغّل unit + component tests في أقل من دقيقتين.', 'PR checks run unit + component tests in under two minutes.'),
    t('Playwright E2E على preview environment قبل كل deploy.', 'Playwright E2E on a preview environment before every deploy.'),
    t('Harnesses بتخلي ترقية Angular Material ما تكسرش الاختبارات.', 'Harnesses keep Angular Material upgrades from breaking tests.'),
  ],
};

export default lesson;
