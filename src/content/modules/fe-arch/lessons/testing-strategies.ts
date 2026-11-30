import { t, p, ul, code, diagram, table, tip, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'fe-arch-testing-strategies',
  title: t('استراتيجيات اختبار الـ Frontend', 'Frontend Testing Strategies'),
  summary: t(
    'تصميم استراتيجية اختبار للفرونت: الـ testing trophy، اختبار السلوك مش الـ implementation، mocking على حدود الشبكة بـ MSW، visual و a11y tests، E2E للـ flows الحرجة، وإزاي تحطهم في الـ CI.',
    'Designing a frontend test strategy: the testing trophy, testing behavior not implementation, mocking at the network boundary with MSW, visual and a11y tests, E2E for critical flows, and wiring them into CI.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الجودة والأمان', 'Quality and Security'),
  prerequisites: ['fe-arch-component-architecture', 'fe-arch-api-layer'],
  objectives: [
    t('تفهم الـ testing trophy وتوزيع الاختبارات في الفرونت', 'Understand the testing trophy and how to distribute frontend tests'),
    t('تكتب integration test بـ Testing Library و MSW', 'Write an integration test with Testing Library and MSW'),
    t('تعرف دور static analysis و visual و a11y و E2E', 'Know the role of static analysis, visual, a11y and E2E tests'),
    t('تصمم pipeline اختبار سريع وموثوق', 'Design a fast, reliable test pipeline'),
  ],
  sections: [
    sec('trophy', t('الـ Testing Trophy', 'The testing trophy'), [
      p(
        "الـ pyramid التقليدي (unit كتير جدًا، E2E قليل) اتعمل للـ backend. في الفرونت، أغلب الـ bugs بتحصل في **التكامل**: الـ component مع الـ hooks مع الـ API layer مع الـ router. عشان كده Kent C. Dodds اقترح الـ **trophy**: أساس static، وأكبر جزء integration tests. المبادئ العامة في [[testing]].",
        "The classic pyramid (very many unit tests, few E2E) was designed for backends. On the frontend most bugs live in **integration**: a component with its hooks, API layer and router. Hence Kent C. Dodds's **trophy**: a static base, with integration tests as the largest part. General principles are in [[testing]].",
      ),
      diagram(`
        flowchart BT
          S["Static: TypeScript + ESLint"] --> U["Unit: pure logic, hooks, utils"]
          U --> I["Integration: components + API mocks - biggest layer"]
          I --> E["E2E: few critical flows"]
      `),
      table(
        [t('النوع', 'Type'), t('الأداة', 'Tool'), t('بيمسك', 'Catches'), t('السرعة', 'Speed')],
        ['Static', 'TypeScript, ESLint', t('typos، أنواع غلط، a11y lint', 'Typos, wrong types, a11y lint'), t('فوري', 'Instant')],
        ['Unit', 'Vitest/Jest', t('منطق: حسابات، formatters، reducers', 'Logic: calculations, formatters, reducers'), t('ms', 'ms')],
        ['Integration', 'Testing Library + MSW', t('سلوك feature كاملة', 'Whole-feature behavior'), t('ثواني', 'Seconds')],
        ['Visual', 'Chromatic / Playwright screenshots', t('CSS regressions', 'CSS regressions'), t('دقايق', 'Minutes')],
        ['E2E', 'Playwright', t('الـ flow كله مع backend', 'Full flow with backend'), t('دقايق', 'Minutes')],
      ),
    ]),
    sec('behavior', t('اختبر السلوك، مش الـ implementation', 'Test behavior, not implementation'), [
      p(
        "\"كل ما الاختبار يشبه طريقة استخدام البرنامج، كل ما يديك ثقة أكتر.\" يعني: متختبرش إن `useState` اتنادى أو الـ state اسمه إيه. اختبر: المستخدم كتب، ضغط، شاف إيه. كده تقدر تعمل refactor (مثلًا من useState لـ Zustand) والاختبارات تفضل خضرا.",
        "\"The more your tests resemble the way your software is used, the more confidence they give you.\" So: do not test that `useState` was called or what the state is named. Test what the user typed, clicked and saw. Then you can refactor (say, useState to Zustand) and tests stay green.",
      ),
      code('tsx', `
        // MSW: mock at the network boundary — your real fetch/API layer still runs
        import { http, HttpResponse } from 'msw';
        import { setupServer } from 'msw/node';

        const server = setupServer(
          http.get('/api/products', ({ request }) => {
            const q = new URL(request.url).searchParams.get('q');
            return HttpResponse.json(q === 'shoe' ? [{ id: '1', name: 'Running Shoe', price: 1250 }] : []);
          }),
        );
        beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
        afterEach(() => server.resetHandlers());
        afterAll(() => server.close());

        test('searches products and shows results', async () => {
          const user = userEvent.setup();
          renderWithProviders(<ProductSearch />);

          await user.type(screen.getByRole('searchbox', { name: /search products/i }), 'shoe');

          expect(await screen.findByText('Running Shoe')).toBeInTheDocument();
          expect(screen.getByText('1,250 EGP')).toBeInTheDocument();
        });

        test('shows an error state when the API fails', async () => {
          server.use(http.get('/api/products', () => HttpResponse.json({ message: 'boom' }, { status: 500 })));
          renderWithProviders(<ProductSearch />);
          await userEvent.type(screen.getByRole('searchbox'), 'x');
          expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i);
        });
      `, {
        notes: [
          [6, 'الـ handler بيرد زي الـ API الحقيقي؛ الـ hooks و TanStack Query والـ API client كلهم بيشتغلوا فعلًا.', 'The handler responds like the real API; hooks, TanStack Query and the API client all run for real.'],
          [11, '`onUnhandledRequest: error` بيمسك أي طلب نسيت تعمله mock.', '`onUnhandledRequest: error` catches any request you forgot to mock.'],
          [17, '`renderWithProviders` بيلف بالـ QueryClient والـ Router والـ theme — helper واحد للمشروع.', '`renderWithProviders` wraps QueryClient, Router and theme — one project-wide helper.'],
          [21, '`findBy` بيستنى العنصر يظهر (async).', '`findBy` waits for the element to appear (async).'],
          [26, 'override لـ handler في اختبار واحد عشان نختبر الـ error path.', 'Override a handler in one test to exercise the error path.'],
        ],
      }),
      tip(
        "نفس الـ MSW handlers ممكن تشتغل في المتصفح وقت الـ development وفي Storybook — مصدر واحد للـ mocks.",
        "The same MSW handlers can run in the browser during development and in Storybook — one source of mocks.",
      ),
    ]),
    sec('queries', t('أولوية الـ queries', 'Query priority'), [
      ul(
        ["`getByRole` (مع `name`) — الأفضل، وبيختبر الـ a11y ضمنيًا.", "`getByRole` (with `name`) — best, and implicitly checks a11y."],
        ["`getByLabelText` للفورم، `getByPlaceholderText` لو مفيش label (وده نفسه مشكلة).", "`getByLabelText` for forms, `getByPlaceholderText` if no label (itself a smell)."],
        ["`getByText` للمحتوى غير التفاعلي.", "`getByText` for non-interactive content."],
        ["`getByTestId` آخر اختيار — لما مفيش طريقة semantic.", "`getByTestId` as a last resort — when no semantic option exists."],
      ),
      mistake(
        "Snapshot tests كبيرة (`toMatchSnapshot()` لـ component كامل). أي تغيير بيكسرها، والناس بتعمل `-u` من غير ما تبص. استخدم assertions محددة أو visual tests.",
        "Large snapshot tests (`toMatchSnapshot()` of a whole component). Any change breaks them and people run `-u` without looking. Use targeted assertions or visual tests.",
      ),
    ]),
    sec('other', t('Visual و a11y و E2E', 'Visual, a11y and E2E'), [
      code('typescript', `
        // Playwright: one critical flow + visual + a11y
        test('checkout happy path', async ({ page }) => {
          await page.goto('/products/1');
          await page.getByRole('button', { name: 'Add to cart' }).click();
          await page.getByRole('link', { name: /cart/i }).click();
          await expect(page).toHaveScreenshot('cart.png', { maxDiffPixelRatio: 0.01 });
          const a11y = await new AxeBuilder({ page }).analyze();
          expect(a11y.violations).toEqual([]);
          await page.getByRole('button', { name: 'Checkout' }).click();
          await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
        });
      `, {
        notes: [
          [6, 'visual regression: بيقارن بـ screenshot متخزن.', 'Visual regression: compares against a stored screenshot.'],
          [7, 'axe بيفحص الصفحة الحقيقية.', 'axe scans the real page.'],
        ],
      }),
      warn(
        "الـ E2E الـ flaky بتدمر الثقة. أسبابها: `waitForTimeout`، بيانات مشتركة بين الاختبارات، اعتماد على ترتيب، أو خدمات خارجية. كل test يجهز بياناته، واستخدم auto-waiting assertions، واعمل mock للخدمات الخارجية بس.",
        "Flaky E2E destroys trust. Causes: `waitForTimeout`, shared data between tests, order dependence, or external services. Each test seeds its own data; use auto-waiting assertions; mock only external services.",
      ),
    ]),
    sec('ci', t('الـ pipeline', 'The pipeline'), [
      table(
        [t('المرحلة', 'Stage'), t('بيشتغل إمتى', 'Runs when'), t('الهدف', 'Target time')],
        [t('pre-commit: lint-staged + type check', 'Pre-commit: lint-staged + type check'), t('كل commit', 'Every commit'), '< 10s'],
        [t('PR: unit + integration (affected)', 'PR: unit + integration (affected)'), t('كل PR', 'Every PR'), '< 5 min'],
        [t('PR: visual + a11y', 'PR: visual + a11y'), t('كل PR', 'Every PR'), '< 10 min'],
        [t('E2E على preview environment', 'E2E on preview environment'), t('قبل الـ merge أو الـ deploy', 'Before merge or deploy'), '< 15 min'],
        [t('Synthetic monitoring في production', 'Synthetic monitoring in production'), t('كل 5 دقايق', 'Every 5 minutes'), '—'],
      ),
      best(
        "Coverage رقم مضلل لوحده. 70% coverage بتختبر الـ flows المهمة أحسن من 95% بتختبر getters. ركز على: الـ critical paths، الـ edge cases (empty، error، loading)، والـ bugs اللي حصلت قبل كده (regression test لكل bug).",
        "Coverage alone is misleading. 70% covering critical flows beats 95% covering getters. Focus on critical paths, edge cases (empty, error, loading), and past bugs (a regression test per bug).",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أكبر طبقة في الـ testing trophy؟', 'The largest layer in the testing trophy?'),
      options: ['Integration', 'Unit', 'E2E'],
      answer: 0,
      explanation: t('أعلى ثقة مقابل التكلفة في الفرونت.', 'Best confidence-to-cost ratio on the frontend.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه MSW أحسن من `vi.mock(\'./api\')`؟', 'Why is MSW better than `vi.mock(\'./api\')`?'),
      options: [t('بيخلي الـ API layer الحقيقي يشتغل', 'It lets the real API layer run'), t('أسرع', 'Faster'), t('مش محتاج Node', 'Does not need Node')],
      answer: 0,
      explanation: t('الـ mock على حدود الشبكة بيختبر كود أكتر.', 'Mocking at the network boundary exercises more real code.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي query أفضل في Testing Library؟', 'Which Testing Library query is preferred?'),
      options: ['`getByRole`', '`getByTestId`', '`container.querySelector`'],
      answer: 0,
      explanation: t('بيقلد المستخدم والـ assistive tech.', 'It mimics users and assistive tech.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('خطة اختبار لـ feature', 'A test plan for a feature'),
      difficulty: 'intermediate',
      requirements: [
        t('Feature: "إضافة عنوان توصيل" (فورم + validation + POST + تحديث القايمة)', 'Feature: "Add delivery address" (form + validation + POST + list update)'),
        t('اكتب أنهي اختبارات على أنهي مستوى', 'List which tests at which level'),
      ],
      solution: {
        lang: 'text',
        code: `Static:      zod schema types shared with the form; eslint-plugin-jsx-a11y.
Unit:        address schema (required fields, Egyptian phone regex), formatAddress().
Integration (Testing Library + MSW):
  - submit empty form -> field errors announced (role=alert / aria-invalid)
  - valid submit -> POST body correct -> new address appears in list
  - API 422 -> server field error shown under the right input
  - API 500 -> toast error, form keeps values
  - submit button disabled while pending (no double POST)
Visual:      form default + error state stories in Storybook.
E2E:         part of the checkout flow only (add address -> pay), not standalone.`,
      },
      explanation: t(
        'أغلب الثقة بتيجي من الـ integration tests اللي بتغطي الـ happy path والـ errors. الـ E2E مش محتاج يكرر ده — بيغطي التكامل الحقيقي في flow الدفع.',
        'Most confidence comes from integration tests covering the happy path and errors. E2E need not repeat them — it covers real integration within the checkout flow.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تصمم استراتيجية اختبار لتطبيق React جديد؟', 'How would you design a test strategy for a new React app?'),
      a: t(
        "Static (TS strict + ESLint) كأساس. Unit للمنطق النقي. أغلب الاختبارات integration بـ Testing Library + MSW على مستوى features. Storybook مع visual و a11y tests للـ design system. عدد قليل من Playwright E2E للـ flows الحرجة. كله في CI مع affected runs وإن الـ flaky tests تتصلح فورًا.",
        "Static (strict TS + ESLint) as the base. Unit tests for pure logic. Most tests are feature-level integration tests with Testing Library + MSW. Storybook with visual and a11y tests for the design system. A few Playwright E2E for critical flows. All in CI with affected runs, fixing flaky tests immediately.",
      ),
      level: 'mid',
      kind: 'system-design',
    },
    {
      q: t('إيه عيب اختبار الـ implementation details؟', 'What is wrong with testing implementation details?'),
      a: t(
        "بيعمل false negatives (الاختبار يقع مع refactor سليم) و false positives (الاختبار ينجح والـ UI بايظ). فبيبطّأ التطوير من غير ما يدي ثقة.",
        "It yields false negatives (tests break on a correct refactor) and false positives (tests pass while the UI is broken). It slows development without giving confidence.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['fe-arch-api-layer', 'fe-arch-design-systems', 'fe-arch-accessibility-seo', 'testing', 'react'],
  realWorld: [
    t('MSW بقى standard في فرق React و Angular و Vue.', 'MSW has become standard in React, Angular and Vue teams.'),
    t('Chromatic بيمسك تغييرات CSS غير مقصودة في design systems كبيرة.', 'Chromatic catches unintended CSS changes in large design systems.'),
  ],
};

export default lesson;
