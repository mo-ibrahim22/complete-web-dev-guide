import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'react-testing',
  title: t('اختبار تطبيقات React: Vitest و Testing Library و MSW', 'Testing React Apps: Vitest, Testing Library and MSW'),
  summary: t(
    'تكتب tests بتختبر السلوك زي ما المستخدم شايفه: إعداد Vitest و React Testing Library، ترتيب الـ queries (`getByRole` الأول)، `user-event`، الـ async UI بـ `findBy`، mocking الـ API بـ MSW، واختبار الـ hooks والـ components اللي محتاجة providers.',
    'Write tests that verify behavior as users see it: setting up Vitest and React Testing Library, query priority (`getByRole` first), `user-event`, async UI with `findBy`, mocking the API with MSW, and testing hooks and components that need providers.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['react-forms', 'react-data-fetching'],
  objectives: [
    t('تفهم فلسفة Testing Library: اختبر السلوك مش الـ implementation', 'Understand the Testing Library philosophy: test behavior, not implementation'),
    t('تختار الـ query الصح وتستخدم `user-event` للتفاعل', 'Choose the right query and use `user-event` for interactions'),
    t('تختبر UI async و API calls بـ MSW', 'Test async UI and API calls with MSW'),
    t('تعمل custom `render` بالـ providers وتختبر custom hooks بـ `renderHook`', 'Build a custom `render` with providers and test custom hooks with `renderHook`'),
  ],
  sections: [
    sec('philosophy', t('بتختبر إيه بالظبط؟', 'What exactly are you testing?'), [
      p(
        "بص، أهم جملة في الدرس: **كل ما الـ tests بتاعتك تشبه طريقة استخدام البرنامج، كل ما تديك ثقة أكتر.** المستخدم مش عارف إن عندك `useState` اسمه `isOpen` — هو شايف زرار مكتوب عليه \"أضف للسلة\" ولما بيدوس عليه الرقم بيزيد. لو الـ test بيكشف الـ state الداخلي، هيقع لما تعمل refactor حتى لو السلوك مظبوط (false negative)، وممكن ينجح والـ UI بايظ (false positive).",
        "The key sentence of this lesson: **the more your tests resemble the way your software is used, the more confidence they give you.** Users do not know you have a `useState` called `isOpen` — they see a button labeled \"Add to cart\" and a number that increases when they click it. Tests that inspect internal state break on refactors even when behavior is correct (false negatives), and can pass while the UI is broken (false positives).",
      ),
      diagram(`
        flowchart BT
          U["Unit: pure functions, hooks - many, fast"] --> C["Component / integration: RTL + MSW - most value"]
          C --> E["E2E: Playwright - few, critical flows"]
      `, t('الـ Testing Trophy: أغلب القيمة في الـ integration tests', 'The Testing Trophy: most value is in integration tests')),
      table(
        [t('الأداة', 'Tool'), t('الدور', 'Role')],
        ['Vitest', t('الـ test runner (متوافق مع Jest API، سريع مع Vite)', 'The test runner (Jest-compatible API, fast with Vite)')],
        ['@testing-library/react', t('`render` و `screen` و queries', '`render`, `screen` and queries')],
        ['@testing-library/user-event', t('محاكاة تفاعل حقيقي (كتابة، click، tab)', 'Realistic interaction simulation (typing, click, tab)')],
        ['@testing-library/jest-dom', t('matchers زي `toBeInTheDocument` و `toBeDisabled`', 'Matchers like `toBeInTheDocument` and `toBeDisabled`')],
        ['MSW', t('mock للـ network على مستوى الـ request', 'Network mocking at the request level')],
        ['Playwright', t('E2E في متصفح حقيقي (شوف [[testing]])', 'E2E in a real browser (see [[testing]])')],
      ),
    ]),
    sec('setup', t('الإعداد وأول test', 'Setup and the first test'), [
      code('typescript', `
        // vitest.config.ts
        import { defineConfig } from 'vitest/config';
        import react from '@vitejs/plugin-react';

        export default defineConfig({
          plugins: [react()],
          test: {
            environment: 'jsdom',
            globals: true,
            setupFiles: ['./src/test/setup.ts'],
          },
        });

        // src/test/setup.ts
        import '@testing-library/jest-dom/vitest';
      `, {
        notes: [[8, '`jsdom` بيعمل DOM وهمي في Node عشان الـ components تعمل render.', '`jsdom` provides a fake DOM in Node so components can render.']],
      }),
      code('tsx', `
        // Counter.test.tsx
        import { render, screen } from '@testing-library/react';
        import userEvent from '@testing-library/user-event';
        import { QuantityPicker } from './QuantityPicker';

        test('increments and decrements quantity, never below 1', async () => {
          const user = userEvent.setup();
          render(<QuantityPicker initial={1} />);

          const decrease = screen.getByRole('button', { name: /decrease/i });
          const increase = screen.getByRole('button', { name: /increase/i });

          expect(decrease).toBeDisabled();
          await user.click(increase);
          await user.click(increase);
          expect(screen.getByText('3')).toBeInTheDocument();
          expect(decrease).toBeEnabled();
        });
      `, {
        notes: [
          [7, '`userEvent.setup()` قبل الـ render. كل التفاعلات `await`.', '`userEvent.setup()` before render. Every interaction is `await`ed.'],
          [10, 'بندور بالـ role والـ accessible name — نفس طريقة screen reader. لو الزرار icon بس، لازم `aria-label`.', 'We query by role and accessible name — like a screen reader. An icon-only button needs an `aria-label`.'],
          [13, 'بنختبر النتيجة الظاهرة، مش `state.qty`.', 'We assert on the visible outcome, not `state.qty`.'],
        ],
        output: `
          ✓ src/components/Counter.test.tsx (1 test) 38ms
            ✓ increments and decrements quantity, never below 1
        `,
      }),
      table(
        [t('الأولوية', 'Priority'), 'Query', t('إمتى', 'When')],
        ['1', '`getByRole`', t('تقريبا دايما — buttons، links، headings، textboxes', 'Almost always — buttons, links, headings, textboxes')],
        ['2', '`getByLabelText`', t('form fields', 'Form fields')],
        ['3', '`getByPlaceholderText`, `getByText`', t('محتوى مش interactive', 'Non-interactive content')],
        ['4', '`getByDisplayValue`, `getByAltText`, `getByTitle`', t('حالات خاصة', 'Special cases')],
        [t('آخر حل', 'Last resort'), '`getByTestId`', t('لما مفيش طريقة semantic', 'When no semantic option exists')],
      ),
      tip(
        "`getBy` بيرمي لو مالقاش، `queryBy` بيرجع `null` (لاختبار إن حاجة **مش** موجودة)، `findBy` بيرجع promise وبيستنى (لحاجة هتظهر async).",
        "`getBy` throws if not found, `queryBy` returns `null` (to assert something is **absent**), and `findBy` returns a promise and waits (for something appearing asynchronously).",
      ),
    ]),
    sec('async-msw', t('الـ Async UI و mocking الـ API بـ MSW', 'Async UI and API mocking with MSW'), [
      p(
        "بدل ما تعمل mock لـ `fetch` أو لـ module الـ API (وبكده الـ test مش بيختبر الـ request الحقيقي)، MSW بيعترض الـ requests على مستوى الشبكة ويرد بداتا وهمية. الـ component بيشتغل زي production بالظبط، ونفس الـ handlers ممكن تستخدمها في الـ browser أثناء الـ development.",
        "Instead of mocking `fetch` or the API module (so the test no longer exercises the real request), MSW intercepts requests at the network level and replies with fake data. The component behaves exactly as in production, and the same handlers can be reused in the browser during development.",
      ),
      code('typescript', `
        // src/test/server.ts
        import { setupServer } from 'msw/node';
        import { http, HttpResponse } from 'msw';

        export const handlers = [
          http.get('/api/restaurants/:id', ({ params }) =>
            HttpResponse.json({ id: params.id, name: 'Koshary El Tahrir', rating: 4.7 }),
          ),
        ];
        export const server = setupServer(...handlers);

        // src/test/setup.ts
        import '@testing-library/jest-dom/vitest';
        import { server } from './server';
        beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
        afterEach(() => server.resetHandlers());
        afterAll(() => server.close());
      `, {
        notes: [
          [6, 'MSW v2: `http.get` و `HttpResponse.json` (v1 كان `rest.get` و `res(ctx.json())`).', 'MSW v2: `http.get` and `HttpResponse.json` (v1 used `rest.get` and `res(ctx.json())`).'],
          [14, '`onUnhandledRequest: \'error\'` بيفشّل الـ test لو فيه request مالوش handler — مايعديش بالغلط.', '`onUnhandledRequest: \'error\'` fails the test on any unhandled request — nothing slips through.'],
          [15, 'بنرجع الـ handlers الأصلية بعد كل test عشان الـ overrides ماتسربش.', 'Restore original handlers after each test so overrides do not leak.'],
        ],
      }),
      code('tsx', `
        // src/test/utils.tsx
        import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
        import { render, type RenderOptions } from '@testing-library/react';
        import type { ReactElement, ReactNode } from 'react';

        export function renderWithProviders(ui: ReactElement, options?: RenderOptions) {
          const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
          const Wrapper = ({ children }: { children: ReactNode }) => (
            <QueryClientProvider client={client}>{children}</QueryClientProvider>
          );
          return render(ui, { wrapper: Wrapper, ...options });
        }

        // Restaurant.test.tsx
        import { screen } from '@testing-library/react';
        import { http, HttpResponse } from 'msw';
        import { server } from '@/test/server';
        import { renderWithProviders } from '@/test/utils';

        test('shows the restaurant name after loading', async () => {
          renderWithProviders(<Restaurant id="12" />);
          expect(screen.getByText(/loading/i)).toBeInTheDocument();
          expect(await screen.findByRole('heading', { name: 'Koshary El Tahrir' })).toBeInTheDocument();
        });

        test('shows an error when the API fails', async () => {
          server.use(http.get('/api/restaurants/:id', () => new HttpResponse(null, { status: 500 })));
          renderWithProviders(<Restaurant id="12" />);
          expect(await screen.findByRole('alert')).toHaveTextContent(/failed/i);
        });
      `, {
        notes: [
          [7, 'QueryClient جديد لكل test (مفيش cache مشترك بين الـ tests)، و `retry: false` عشان الـ error test مايستناش 3 retries.', 'A fresh QueryClient per test (no cache shared between tests), and `retry: false` so the error test does not wait for 3 retries.'],
          [23, '`findByRole` بيستنى لحد 1 ثانية افتراضيا لحد ما العنصر يظهر.', '`findByRole` waits up to 1 second by default for the element.'],
          [27, '`server.use` بيعمل override للـ handler في الـ test ده بس.', '`server.use` overrides the handler for this test only.'],
        ],
      }),
      mistake(
        "`await waitFor(() => expect(...))` مع حاجة مستنياها تظهر — `findBy` أبسط. ومتحطش side effects (زي `user.click`) جوه `waitFor` لأنه بيتنادى كذا مرة.",
        "Using `await waitFor(() => expect(...))` for something you expect to appear — `findBy` is simpler. And never put side effects (like `user.click`) inside `waitFor`, because it is invoked repeatedly.",
      ),
    ]),
    sec('forms-hooks', t('اختبار الفورمز والـ hooks', 'Testing forms and hooks'), [
      code('tsx', `
        test('submits the review and shows a thank-you message', async () => {
          const user = userEvent.setup();
          let received: unknown;
          server.use(
            http.post('/api/restaurants/12/reviews', async ({ request }) => {
              received = await request.json();
              return HttpResponse.json({ id: 'r1' }, { status: 201 });
            }),
          );

          renderWithProviders(<ReviewForm restaurantId="12" />);
          await user.click(screen.getByRole('radio', { name: '5 stars' }));
          await user.type(screen.getByLabelText(/comment/i), 'Best koshary in Cairo');
          await user.click(screen.getByRole('button', { name: /submit/i }));

          expect(await screen.findByText(/thank you/i)).toBeInTheDocument();
          expect(received).toEqual({ rating: 5, comment: 'Best koshary in Cairo' });
        });
      `, {
        notes: [
          [6, 'بنمسك الـ body اللي اتبعت فعلا عشان نتأكد إن الـ API contract صح.', 'We capture the body actually sent to verify the API contract.'],
          [12, '`user.type` بيكتب حرف حرف مع كل الـ events (keydown، input، keyup) زي المستخدم.', '`user.type` types character by character with all events (keydown, input, keyup) like a user.'],
        ],
      }),
      code('tsx', `
        import { renderHook, act } from '@testing-library/react';
        import { useDebouncedValue } from './useDebouncedValue';

        test('updates the value only after the delay', () => {
          vi.useFakeTimers();
          const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
            initialProps: { value: 'ko' },
          });

          rerender({ value: 'koshary' });
          expect(result.current).toBe('ko');

          act(() => vi.advanceTimersByTime(300));
          expect(result.current).toBe('koshary');
          vi.useRealTimers();
        });
      `, {
        notes: [
          [5, 'Fake timers عشان مانستناش 300ms حقيقية.', 'Fake timers so we do not wait 300 real milliseconds.'],
          [13, '`act` بيضمن إن React يطبق كل الـ state updates قبل الـ assertion.', '`act` ensures React flushes all state updates before the assertion.'],
        ],
      }),
      warn(
        "اختبر الـ custom hook لوحده بـ `renderHook` لو هو logic معقد ومستخدم في أماكن كتير. غير كده، اختبره من خلال الـ component اللي بيستخدمه — ده اللي المستخدم شايفه.",
        "Test a custom hook alone with `renderHook` if it holds complex logic used in many places. Otherwise test it through the component using it — that is what users see.",
      ),
    ]),
    sec('practices', t('أخطاء شائعة وممارسات كويسة', 'Common mistakes and good practices'), [
      mistake(
        "Snapshot tests لكل component (`expect(container).toMatchSnapshot()`). أي تغيير CSS class بيكسرها، والناس بتعمل `-u` من غير ما تبص. استخدمها بحذر لحاجات صغيرة وثابتة بس.",
        "Snapshot tests for every component (`expect(container).toMatchSnapshot()`). Any CSS class change breaks them, and people run `-u` without looking. Use them sparingly for small, stable output only.",
      ),
      mistake(
        "`fireEvent.change(input, { target: { value: 'x' } })` بدل `user.type`. الـ `fireEvent` بيبعت event واحد بس؛ مابيعملش focus ولا keydown ولا بيحترم `disabled` و `maxLength`.",
        "`fireEvent.change(input, { target: { value: 'x' } })` instead of `user.type`. `fireEvent` dispatches a single event; it does not focus, fire keydown or respect `disabled` and `maxLength`.",
      ),
      best(
        "اختبر من منظور المستخدم: \"لما أكتب email غلط وأدوس تسجيل، يظهر error ومايتبعتش request\". اسم الـ test يوصف السلوك. وأي bug يتصلح، اكتب test بيعيد إنتاجه الأول.",
        "Test from the user's perspective: \"when I type an invalid email and click sign up, an error appears and no request is sent\". Test names describe behavior. For every bug fixed, first write a test that reproduces it.",
      ),
      info(
        "ميزة جانبية: لو مش قادر تلاقي العنصر بـ `getByRole` و accessible name، غالبا الـ UI عنده مشكلة accessibility. الـ tests بتجبرك تكتب HTML semantic.",
        "A side benefit: if you cannot find an element with `getByRole` and an accessible name, the UI probably has an accessibility problem. Tests push you to write semantic HTML.",
      ),
      version(
        "Create React App و Enzyme مبقوش مدعومين. الـ standard الحالي: Vite + Vitest + Testing Library، و Playwright للـ E2E (أو Vitest Browser Mode للـ component tests في متصفح حقيقي).",
        "Create React App and Enzyme are no longer maintained. The current standard: Vite + Vitest + Testing Library, with Playwright for E2E (or Vitest Browser Mode for component tests in a real browser).",
      ),
      ul(
        ["Server Components الـ async لسه مالهاش دعم كامل في RTL — اختبرها بـ E2E، واختبر الـ Client Components والـ logic لوحدهم.", "Async Server Components are not fully supported by RTL yet — cover them with E2E, and test Client Components and logic separately."],
        ["اعمل `renderWithProviders` واحد فيه الـ Router والـ QueryClient والـ Theme عشان كل test يبدأ نضيف.", "Create a single `renderWithProviders` with Router, QueryClient and Theme so every test starts clean."],
        ["شغل الـ tests في الـ CI على كل PR.", "Run tests in CI on every PR."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنسب query لزرار \"Add to cart\"؟', 'Best query for an "Add to cart" button?'),
      options: ['`getByTestId(\'add-btn\')`', '`getByRole(\'button\', { name: /add to cart/i })`', '`container.querySelector(\'.btn\')`', '`getByClassName`'],
      answer: 1,
      explanation: t('الـ role + accessible name هو اللي المستخدم والـ screen reader شايفينه.', 'Role + accessible name is what users and screen readers perceive.'),
      difficulty: 'beginner',
    },
    {
      q: t('عايز تتأكد إن رسالة error **مش** ظاهرة. تستخدم؟', 'You want to assert an error message is **not** shown. Use?'),
      options: ['`getByText`', '`queryByText` + `not.toBeInTheDocument()`', '`findByText`', '`getAllByText`'],
      answer: 1,
      explanation: t('`getBy` هيرمي error لو العنصر مش موجود.', '`getBy` would throw when the element is absent.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه MSW أحسن من `vi.mock(\'./api\')`؟', 'Why is MSW better than `vi.mock(\'./api\')`?'),
      options: [t('أسرع', 'Faster'), t('بيختبر الكود الحقيقي لحد الـ network request (URL، headers، body)', 'It exercises the real code up to the network request (URL, headers, body)'), t('مش محتاج setup', 'No setup needed'), t('بيشتغل من غير jsdom', 'Works without jsdom')],
      answer: 1,
      explanation: t('الـ module mock بيستبدل الكود اللي عايز تختبره أصلا.', 'A module mock replaces the very code you want to test.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنعمل `retry: false` في الـ QueryClient بتاع الـ tests؟', 'Why set `retry: false` on the test QueryClient?'),
      options: [t('عشان الـ cache', 'For caching'), t('عشان error tests ماتستناش retries وتعمل timeout', 'So error tests do not wait for retries and time out'), t('مطلوب في Vitest', 'Required by Vitest'), t('عشان MSW', 'For MSW')],
      answer: 1,
      explanation: t('الـ default 3 retries بـ exponential backoff.', 'The default is 3 retries with exponential backoff.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Tests لفورم تسجيل الدخول', 'Tests for a login form'),
      difficulty: 'intermediate',
      requirements: [
        t('Test: email غلط → رسالة error ومفيش request اتبعت', 'Test: invalid email → error message and no request sent'),
        t('Test: بيانات صح → الزرار بيتقفل أثناء الإرسال وبعدين يظهر \"Welcome\"', 'Test: valid data → the button disables while sending, then "Welcome" appears'),
        t('Test: السيرفر رجع 401 → رسالة \"Invalid credentials\"', 'Test: the server returns 401 → an "Invalid credentials" message'),
      ],
      hints: [t('عد الـ requests بـ متغير جوه الـ MSW handler.', 'Count requests with a variable inside the MSW handler.')],
      expected: t('3 tests بيعدوا من غير أي `getByTestId` ومن غير ما تلمس الـ state الداخلي.', '3 passing tests without any `getByTestId` and without touching internal state.'),
      solution: {
        lang: 'tsx',
        code: `import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, delay } from 'msw';
import { server } from '@/test/server';
import { renderWithProviders } from '@/test/utils';
import { LoginForm } from './LoginForm';

async function fill(user: ReturnType<typeof userEvent.setup>, email: string, password: string) {
  await user.type(screen.getByLabelText(/email/i), email);
  await user.type(screen.getByLabelText(/password/i), password);
  await user.click(screen.getByRole('button', { name: /sign in/i }));
}

test('rejects an invalid email without calling the API', async () => {
  let calls = 0;
  server.use(http.post('/api/login', () => { calls++; return HttpResponse.json({}); }));
  const user = userEvent.setup();
  renderWithProviders(<LoginForm />);
  await fill(user, 'not-an-email', 'secret123');
  expect(await screen.findByRole('alert')).toHaveTextContent(/valid email/i);
  expect(calls).toBe(0);
});

test('disables the button while sending, then welcomes the user', async () => {
  server.use(http.post('/api/login', async () => {
    await delay(50);
    return HttpResponse.json({ name: 'Mona' });
  }));
  const user = userEvent.setup();
  renderWithProviders(<LoginForm />);
  await fill(user, 'mona@example.com', 'secret123');
  expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled();
  expect(await screen.findByText(/welcome, mona/i)).toBeInTheDocument();
});

test('shows invalid credentials on 401', async () => {
  server.use(http.post('/api/login', () => HttpResponse.json({ error: 'bad' }, { status: 401 })));
  const user = userEvent.setup();
  renderWithProviders(<LoginForm />);
  await fill(user, 'mona@example.com', 'wrongpass');
  expect(await screen.findByRole('alert')).toHaveTextContent(/invalid credentials/i);
});`,
      },
      explanation: t(
        'الـ helper `fill` بيشيل التكرار. كل test بيعمل override للـ handler اللي محتاجه بس. الـ `delay` من MSW بيدينا وقت نتأكد من حالة الـ pending. كل الـ assertions على حاجات ظاهرة (role، text) — لو غيرت الـ implementation لـ `useActionState` مثلا، الـ tests هتفضل شغالة.',
        'The `fill` helper removes repetition. Each test overrides only the handler it needs. MSW\'s `delay` gives time to assert the pending state. All assertions target visible things (role, text) — if you switch the implementation to `useActionState`, for example, the tests keep passing.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين اختبار الـ implementation واختبار السلوك؟ اديني مثال.', 'What is the difference between testing implementation and testing behavior? Give an example.'),
      a: t(
        'اختبار الـ implementation بيبص على تفاصيل داخلية: إن `setOpen(true)` اتنادت، أو اسم الـ state، أو إن child component معين اتعمله render. اختبار السلوك بيعمل اللي المستخدم بيعمله ويبص على اللي بيشوفه: يدوس \"Menu\" فيظهر `role=\"menu\"`. الأول بيقع مع أي refactor وممكن ينجح والـ UI بايظ؛ التاني بيفضل ثابت طول ما السلوك صح.',
        'Implementation tests inspect internals: that `setOpen(true)` was called, the state name, or that a specific child rendered. Behavior tests do what users do and check what they see: click "Menu" and a `role="menu"` appears. The former break on any refactor and can pass with a broken UI; the latter stay stable as long as behavior is correct.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('إزاي بتختبر component بيعمل fetch؟', 'How do you test a component that fetches data?'),
      a: t(
        'بـ MSW: handlers بترد بداتا وهمية على مستوى الشبكة، و `onUnhandledRequest: \'error\'`. أعمل render جوه wrapper فيه QueryClient جديد بـ `retry: false`. أتأكد من حالة الـ loading، وبعدين `findBy` للداتا. للـ error path أعمل `server.use` بـ 500 وأتأكد من رسالة الخطأ. للـ mutations أمسك الـ request body في الـ handler وأتأكد منه.',
        'With MSW: handlers return fake data at the network level, with `onUnhandledRequest: \'error\'`. Render inside a wrapper with a fresh QueryClient using `retry: false`. Assert the loading state, then `findBy` for the data. For the error path, `server.use` a 500 and assert the error message. For mutations, capture the request body in the handler and assert it.',
      ),
      level: 'mid',
      kind: 'coding',
    },
  ],
  related: ['react-forms', 'react-data-fetching', 'react-custom-hooks', 'testing', 'fe-arch'],
  realWorld: [
    t('الفرق بتشارك نفس الـ MSW handlers بين الـ tests والـ Storybook والـ local development.', 'Teams share the same MSW handlers across tests, Storybook and local development.'),
    t('الـ CI بيمنع الـ merge لو tests الـ checkout أو الـ login فشلت.', 'CI blocks merges when checkout or login tests fail.'),
  ],
};

export default lesson;
