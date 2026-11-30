import { t, p, ul, code, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-react',
  title: t('اختبار React بـ Vitest و Testing Library', 'Testing React with Vitest and Testing Library'),
  summary: t(
    'الـ component testing في React: setup بـ jsdom، فلسفة Testing Library، الـ queries بالترتيب الصح، `user-event`، الـ async UI بـ `findBy`، اختبار الـ hooks والـ context، الـ API calls بـ MSW مع TanStack Query، و Vitest Browser Mode.',
    'Component testing in React: jsdom setup, the Testing Library philosophy, queries in the right priority, `user-event`, async UI with `findBy`, testing hooks and context, API calls with MSW and TanStack Query, and Vitest Browser Mode.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('اختبار الـ Frontend', 'Frontend Testing'),
  prerequisites: ['testing-unit-vitest', 'testing-test-doubles'],
  objectives: [
    t('تجهز Vitest + jsdom + Testing Library لمشروع React', 'Set up Vitest + jsdom + Testing Library for a React project'),
    t('تختار الـ query الصح (`getByRole` أولاً) وتفرق بين get/query/find', 'Pick the right query (`getByRole` first) and distinguish get/query/find'),
    t('تحاكي تفاعل اليوزر بـ `user-event`', 'Simulate user interaction with `user-event`'),
    t('تختبر components بتجيب data من API بـ MSW', 'Test components that fetch data using MSW'),
    t('تختبر custom hooks و providers', 'Test custom hooks and providers'),
  ],
  sections: [
    sec('philosophy', t('الفلسفة: اختبر زي اليوزر', 'The philosophy: test like a user'), [
      p(
        "الجملة المشهورة لـ Kent C. Dodds: \"كل ما الـ tests شبه الطريقة اللي الـ software بيتستخدم بيها، كل ما ادتك ثقة أكتر\". اليوزر مابيعرفش إن في `useState` اسمه `isOpen` ولا class اسمها `.btn-primary`. هو بيشوف **زرار مكتوب عليه \"حفظ\"** وبيدوس عليه. فالـ Testing Library بتخليك تدور على العناصر بالـ role والـ label والـ text، وبتمنعك تقريباً من إنك توصل للـ state أو الـ instance.",
        "Kent C. Dodds' famous line: \"The more your tests resemble the way your software is used, the more confidence they can give you.\" Users do not know there is a `useState` named `isOpen` or a class `.btn-primary`. They see **a button labelled \"Save\"** and click it. So Testing Library has you find elements by role, label and text, and deliberately makes reaching into state or instances hard.",
      ),
      code('bash', `
        npm i -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom msw
      `),
      code('typescript', `
        // vite.config.ts
        /// <reference types="vitest/config" />
        export default defineConfig({
          plugins: [react()],
          test: { environment: 'jsdom', globals: true, setupFiles: ['./src/test/setup.ts'], css: false },
        });

        // src/test/setup.ts
        import '@testing-library/jest-dom/vitest';
        import { cleanup } from '@testing-library/react';
        afterEach(() => cleanup());
      `, {
        notes: [
          [4, 'الـ `jsdom` بيوفر DOM في Node. `happy-dom` بديل أسرع بس أقل اكتمالاً.', '`jsdom` provides a DOM in Node. `happy-dom` is a faster but less complete alternative.'],
          [9, 'بيضيف matchers زي `toBeInTheDocument` و `toBeDisabled` و `toHaveValue`.', 'Adds matchers such as `toBeInTheDocument`, `toBeDisabled` and `toHaveValue`.'],
        ],
      }),
    ]),
    sec('queries', t('الـ Queries: إيه تستخدم وامتى', 'Queries: what to use and when'), [
      table(
        [t('الأولوية', 'Priority'), 'Query', t('امتى', 'When')],
        ['1', '`getByRole(\'button\', { name: /save/i })`', t('تقريباً دايماً — وبيختبر الـ accessibility في نفس الوقت', 'Almost always — and it tests accessibility at the same time')],
        ['2', '`getByLabelText(\'Email\')`', t('form fields', 'Form fields')],
        ['3', '`getByPlaceholderText`', t('لو مفيش label (وده نفسه مشكلة a11y)', 'When there is no label (itself an a11y issue)')],
        ['4', '`getByText`', t('محتوى غير تفاعلي', 'Non-interactive content')],
        [t('أخير', 'Last'), '`getByTestId`', t('لما مفيش أي طريقة تانية', 'When nothing else works')],
      ),
      table(
        [t('النوع', 'Variant'), t('مش لاقي', 'Not found'), t('أكتر من واحد', 'Multiple'), t('Async؟', 'Async?'), t('استخدمه لـ', 'Use for')],
        ['getBy', t('يرمي error', 'Throws'), t('يرمي', 'Throws'), t('لأ', 'No'), t('عنصر لازم يكون موجود', 'An element that must exist')],
        ['queryBy', t('يرجع `null`', 'Returns `null`'), t('يرمي', 'Throws'), t('لأ', 'No'), t('تتأكد إن حاجة **مش** موجودة', 'Asserting something is **absent**')],
        ['findBy', t('يرفض بعد timeout (1s)', 'Rejects after timeout (1s)'), t('يرفض', 'Rejects'), t('أيوه', 'Yes'), t('عنصر هيظهر بعد async', 'An element that appears asynchronously')],
      ),
      code('tsx', `
        import { render, screen } from '@testing-library/react';
        import userEvent from '@testing-library/user-event';
        import { LoginForm } from './LoginForm';

        it('disables submit until the form is valid, then submits', async () => {
          const user = userEvent.setup();
          const onSubmit = vi.fn();
          render(<LoginForm onSubmit={onSubmit} />);

          const submit = screen.getByRole('button', { name: /sign in/i });
          expect(submit).toBeDisabled();

          await user.type(screen.getByLabelText(/email/i), 'mona@example.com');
          await user.type(screen.getByLabelText(/password/i), 'correct horse battery');
          expect(submit).toBeEnabled();

          await user.click(submit);
          expect(onSubmit).toHaveBeenCalledWith({ email: 'mona@example.com', password: 'correct horse battery' });
        });

        it('shows an error for an invalid email on blur', async () => {
          const user = userEvent.setup();
          render(<LoginForm onSubmit={vi.fn()} />);
          await user.type(screen.getByLabelText(/email/i), 'not-an-email');
          await user.tab();
          expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i);
          expect(screen.queryByText(/welcome/i)).not.toBeInTheDocument();
        });
      `, {
        notes: [
          [6, '`userEvent.setup()` قبل الـ render. بيحاكي keydown/keypress/input/keyup والـ focus زي browser حقيقي، عكس `fireEvent` اللي بيبعت event واحد.', 'Call `userEvent.setup()` before render. It simulates keydown/keypress/input/keyup and focus like a real browser, unlike `fireEvent` which dispatches a single event.'],
          [10, '`name` هو الـ accessible name: النص أو `aria-label`.', '`name` is the accessible name: text content or `aria-label`.'],
          [26, '`role="alert"` بيخلي الـ screen readers تقرا الخطأ — والـ test بيتأكد منه.', '`role="alert"` makes screen readers announce the error — and the test enforces it.'],
        ],
      }),
      tip(
        "مش عارف تكتب الـ query؟ اعمل `screen.logTestingPlaygroundURL()` أو `screen.debug()` في الـ test وهيطبعلك الـ DOM أو link بيقترح أحسن query.",
        "Unsure which query to write? Call `screen.logTestingPlaygroundURL()` or `screen.debug()` in the test to print the DOM or a link that suggests the best query.",
      ),
    ]),
    sec('async-api', t('Components بتكلم API', 'Components that call APIs'), [
      p(
        "ماتعملش mock لـ `fetch` بإيدك ولا لـ `useQuery`. استخدم **MSW** (زي [[testing-node-api]]) فالـ component والـ data layer (TanStack Query، axios) بيشتغلوا بجد، وانت بتتحكم في الـ response بس.",
        "Do not hand-mock `fetch` or `useQuery`. Use **MSW** (as in [[testing-node-api]]) so the component and data layer (TanStack Query, axios) run for real, and you control only the response.",
      ),
      code('tsx', `
        // src/test/server.ts
        export const server = setupServer(
          http.get('/api/products', () => HttpResponse.json([{ id: 1, name: 'Koshary Mix', price: 45 }])),
        );
        beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
        afterEach(() => server.resetHandlers());
        afterAll(() => server.close());

        // src/test/render.tsx — wrap with every provider the app needs
        export function renderWithProviders(ui: React.ReactElement) {
          const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
          return render(<QueryClientProvider client={client}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);
        }

        // ProductList.test.tsx
        it('shows loading, then products', async () => {
          renderWithProviders(<ProductList />);
          expect(screen.getByRole('status')).toHaveTextContent(/loading/i);
          expect(await screen.findByRole('listitem', { name: /koshary mix/i })).toBeInTheDocument();
          expect(screen.queryByRole('status')).not.toBeInTheDocument();
        });

        it('shows an error with a retry button', async () => {
          server.use(http.get('/api/products', () => HttpResponse.json({ title: 'Boom' }, { status: 500 })));
          const user = userEvent.setup();
          renderWithProviders(<ProductList />);
          expect(await screen.findByRole('alert')).toHaveTextContent(/could not load/i);

          server.resetHandlers();
          await user.click(screen.getByRole('button', { name: /retry/i }));
          expect(await screen.findByText(/koshary mix/i)).toBeInTheDocument();
        });
      `, {
        notes: [
          [11, 'QueryClient جديد لكل test عشان الـ cache مايتسربش بين الـ tests، و `retry: false` عشان الـ error test مايستناش 3 retries.', 'A fresh QueryClient per test so cache does not leak between tests, and `retry: false` so the error test does not wait for 3 retries.'],
          [19, '`findBy` = `waitFor` + `getBy`. مفيش `sleep` يدوي أبداً.', '`findBy` = `waitFor` + `getBy`. Never a manual `sleep`.'],
        ],
      }),
      warn(
        "الـ warning \"An update to X inside a test was not wrapped in act(...)\" معناه إن في state update حصل بعد ما الـ test خلص أو من غير ما تستناه. الحل غالباً `await findBy...` أو `await waitFor(...)` للحاجة اللي بتتغير، مش إنك تلف كل حاجة بـ `act`.",
        "The warning \"An update to X inside a test was not wrapped in act(...)\" means a state update happened after the test finished or without being awaited. The fix is usually `await findBy...` or `await waitFor(...)` for whatever changes, not wrapping everything in `act`.",
      ),
    ]),
    sec('hooks', t('اختبار الـ Hooks والـ Context', 'Testing hooks and context'), [
      code('tsx', `
        import { renderHook, act } from '@testing-library/react';

        function useCart() {
          const [items, setItems] = useState<{ sku: string; qty: number }[]>([]);
          const add = (sku: string) => setItems((xs) => {
            const hit = xs.find((x) => x.sku === sku);
            return hit ? xs.map((x) => (x.sku === sku ? { ...x, qty: x.qty + 1 } : x)) : [...xs, { sku, qty: 1 }];
          });
          return { items, add, count: items.reduce((n, x) => n + x.qty, 0) };
        }

        it('merges quantities for the same sku', () => {
          const { result } = renderHook(() => useCart());
          act(() => { result.current.add('TEA'); result.current.add('TEA'); result.current.add('SUGAR'); });
          expect(result.current.count).toBe(3);
          expect(result.current.items).toEqual([{ sku: 'TEA', qty: 2 }, { sku: 'SUGAR', qty: 1 }]);
        });

        // hook that needs a provider
        renderHook(() => useAuth(), { wrapper: ({ children }) => <AuthProvider user={fakeUser}>{children}</AuthProvider> });
      `, {
        notes: [[14, '`act` هنا لازم لأننا بننادي الـ state setters مباشرة بره أي event من Testing Library.', '`act` is required here because we call state setters directly, outside any Testing Library event.']],
      }),
      tip(
        "لو الـ hook بيستخدم في component واحد بس، اختبر الـ component بدل الـ hook. `renderHook` مفيد للـ hooks المشتركة (library داخلية).",
        "If a hook is used by a single component, test the component instead. `renderHook` shines for shared hooks (an internal library).",
      ),
    ]),
    sec('practices', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "اختبار الـ implementation: `expect(wrapper.state('isOpen')).toBe(true)` أو `container.querySelector('.modal')`. أي refactor (من class لـ hooks، من CSS modules لـ Tailwind) هيكسر الـ tests من غير ما الـ behavior يتغير.",
        "Testing implementation: `expect(wrapper.state('isOpen')).toBe(true)` or `container.querySelector('.modal')`. Any refactor (class to hooks, CSS modules to Tailwind) breaks tests without a behavior change.",
      ),
      mistake(
        "Snapshot لكل component: `expect(container).toMatchSnapshot()`. الـ snapshots الكبيرة بتتعمل لها update بـ `-u` من غير ما حد يقراها. استخدمها لحاجات صغيرة ومستقرة بس.",
        "Snapshotting every component: `expect(container).toMatchSnapshot()`. Large snapshots get updated with `-u` without anyone reading them. Reserve them for small, stable output.",
      ),
      ul(
        ["**Vitest Browser Mode** (`@vitest/browser` مع Playwright provider) بيشغل نفس الـ tests في Chromium حقيقي — مفيد لـ layout و focus و APIs مش موجودة في jsdom (`IntersectionObserver`، canvas).", "**Vitest Browser Mode** (`@vitest/browser` with the Playwright provider) runs the same tests in real Chromium — useful for layout, focus and APIs missing from jsdom (`IntersectionObserver`, canvas)."],
        ["الـ Server Components في Next.js async ومابتتعملهاش render في Testing Library بسهولة — اختبر الـ logic بتاعها كـ functions، والـ flow الكامل بـ [[testing-e2e-playwright]].", "Next.js Server Components are async and do not render easily in Testing Library — test their logic as functions and the full flow with [[testing-e2e-playwright]]."],
      ),
      best(
        "قاعدة عملية: لكل component مهم اختبر (1) الـ render الأساسي، (2) التفاعل الأساسي، (3) الـ loading والـ error والـ empty states. والـ queries بالـ role بتخليك تكتشف مشاكل الـ accessibility ببلاش.",
        "A practical rule: for each important component test (1) the basic render, (2) the main interaction, (3) loading, error and empty states. Role-based queries surface accessibility problems for free.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('عايز تتأكد إن رسالة خطأ **مش** ظاهرة. تستخدم إيه؟', 'You want to assert an error message is **not** shown. Which query?'),
      options: ['getByText', 'queryByText', 'findByText', 'getAllByText'],
      answer: 1,
      explanation: t('`queryBy` بيرجع null بدل ما يرمي error.', '`queryBy` returns null instead of throwing.'),
      difficulty: 'beginner',
    },
    {
      q: t('أحسن query لزرار "Delete"؟', 'The best query for a "Delete" button?'),
      options: ["getByTestId('delete-btn')", "container.querySelector('.btn-danger')", "getByRole('button', { name: /delete/i })", "getByText('Delete')"],
      answer: 2,
      explanation: t('الـ role query أقرب لليوزر وبيتحقق من الـ a11y.', 'The role query is closest to the user and checks a11y.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `retry: false` في QueryClient بتاع الـ tests؟', 'Why `retry: false` in the test QueryClient?'),
      options: [
        t('عشان الـ error tests ماتستناش retries وتعمل timeout', 'So error tests do not wait through retries and time out'),
        t('عشان الـ cache', 'For caching'),
        t('TanStack بيطلبها', 'TanStack requires it'),
        t('عشان MSW', 'For MSW'),
      ],
      answer: 0,
      explanation: t('الـ default 3 retries بـ exponential backoff.', 'The default is 3 retries with exponential backoff.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('اختبر Search box بـ debounce', 'Test a debounced search box'),
      difficulty: 'advanced',
      requirements: [
        t('Component فيه input، بيكلم `/api/search?q=` بعد 300ms من آخر كتابة ويعرض النتايج.', 'A component with an input that calls `/api/search?q=` 300 ms after the last keystroke and lists the results.'),
        t('اختبر إن request واحد بس اتبعت لما اليوزر كتب "tea" بسرعة.', 'Assert only one request is sent when the user types "tea" quickly.'),
      ],
      hints: [
        t('`vi.useFakeTimers({ shouldAdvanceTime: true })` و `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })`.', '`vi.useFakeTimers({ shouldAdvanceTime: true })` with `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })`.'),
        t('عد الـ requests جوه الـ MSW handler.', 'Count requests inside the MSW handler.'),
      ],
      solution: {
        lang: 'tsx',
        code: `it('debounces the search request', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const seen: string[] = [];
  server.use(http.get('/api/search', ({ request }) => {
    seen.push(new URL(request.url).searchParams.get('q')!);
    return HttpResponse.json([{ id: 1, name: 'Green tea' }]);
  }));
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  renderWithProviders(<Search />);

  await user.type(screen.getByRole('searchbox'), 'tea');
  expect(seen).toEqual([]);
  await vi.advanceTimersByTimeAsync(300);

  expect(await screen.findByRole('option', { name: /green tea/i })).toBeInTheDocument();
  expect(seen).toEqual(['tea']);
  vi.useRealTimers();
});`,
      },
      explanation: t('الـ fake timers بتخلي الـ test سريع وحتمي، والـ MSW handler بيتأكد من الـ network behavior الحقيقي.', 'Fake timers make the test fast and deterministic, and the MSW handler verifies the real network behavior.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين Enzyme-style testing و Testing Library؟', 'How does Enzyme-style testing differ from Testing Library?'),
      a: t(
        "Enzyme كان بيسمحلك توصل للـ state والـ props والـ instance وتعمل shallow render — يعني بتختبر الـ implementation. Testing Library بتعمل full render في DOM وبتديك queries زي اليوزر (role، label، text)، فالـ tests بتفضل شغالة بعد الـ refactors وبتكتشف مشاكل a11y. Enzyme مابقاش بيدعم React 18+.",
        "Enzyme let you reach state, props and instances and do shallow rendering — testing implementation. Testing Library does a full DOM render and offers user-like queries (role, label, text), so tests survive refactors and catch a11y problems. Enzyme does not support React 18+.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('test بيعدي لوحده وبيفشل لما يتشغل مع الباقيين. ليه؟', 'A test passes alone but fails with the others. Why?'),
      a: t(
        "State مشترك بيتسرب: QueryClient أو store (Zustand/Redux) global مش بيتعمل reset، MSW handler من `server.use` مش بيتعمل reset، fake timers ماترجعتش real، mocks من `vi.mock` أو `vi.spyOn` ماتعملهاش restore، أو `localStorage` فيه بيانات. الحل: كل test يعمل setup نضيف، و `afterEach` بيعمل reset/restore.",
        "Leaking shared state: a global QueryClient or store (Zustand/Redux) not reset, an MSW handler from `server.use` not reset, fake timers not restored, `vi.mock`/`vi.spyOn` not restored, or leftover `localStorage`. Fix: every test sets up fresh state and `afterEach` resets/restores.",
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['testing-unit-vitest', 'testing-test-doubles', 'testing-node-api', 'testing-e2e-playwright', 'react', 'api-design-react-tanstack-query'],
  realWorld: [
    t('Testing Library بقت الـ default في create-vite templates وفي Next.js examples.', 'Testing Library is the default in Vite templates and Next.js examples.'),
    t('فرق كبيرة بتستخدم نفس MSW handlers في الـ tests والـ Storybook والـ local dev من غير backend.', 'Large teams share MSW handlers across tests, Storybook and backend-free local development.'),
  ],
};
export default lesson;
