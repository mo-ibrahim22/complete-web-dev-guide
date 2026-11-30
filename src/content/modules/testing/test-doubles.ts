import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-test-doubles',
  title: t('الـ Mocking والـ Stubbing والـ Test Doubles', 'Mocking, Stubbing and Test Doubles'),
  summary: t(
    'إزاي تعزل الكود عن الـ database والـ APIs والوقت: الفرق بين dummy و stub و spy و mock و fake، واستخدام `vi.fn` و `vi.spyOn` و `vi.mock` والـ fake timers صح من غير over-mocking.',
    'How to isolate code from databases, APIs and time: the difference between dummies, stubs, spies, mocks and fakes, and using `vi.fn`, `vi.spyOn`, `vi.mock` and fake timers correctly without over-mocking.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['testing-unit-vitest'],
  objectives: [
    t('تفرّق بين أنواع الـ test doubles الخمسة وتعرف إمتى كل واحد', 'Distinguish the five kinds of test doubles and when to use each'),
    t('تستخدم `vi.fn` و `vi.spyOn` وتعمل assertions على الـ calls', 'Use `vi.fn` and `vi.spyOn` and assert on calls'),
    t('تعمل mock لـ module كامل بـ `vi.mock` وتفهم الـ hoisting بتاعه', 'Mock a whole module with `vi.mock` and understand its hoisting'),
    t('تتحكم في الوقت بـ fake timers و `setSystemTime`', 'Control time with fake timers and `setSystemTime`'),
    t('تتجنب الـ over-mocking وتفضّل الـ dependency injection', 'Avoid over-mocking and prefer dependency injection'),
  ],
  sections: [
    sec('why', t('ليه محتاجين test doubles؟', 'Why do we need test doubles?'), [
      p(
        'خد مثلاً `OrderService.checkout()`: بيقرا السلة من الـ DB، بيكلم بوابة الدفع (Paymob مثلاً)، وبيبعت SMS للعميل. لو شغلت الكلام ده بجد في unit test: الـ test هيبقى بطيء، محتاج network، هيدفع فلوس حقيقية، وهيبعت SMS لحد. وكمان مش هتقدر تجرب حالة "بوابة الدفع رجعت timeout" بسهولة.',
        'Take `OrderService.checkout()`: it reads the cart from the DB, calls a payment gateway (Paymob, say) and sends an SMS to the customer. Running that for real in a unit test would be slow, need network, charge real money and text someone. You also could not easily try the "payment gateway timed out" case.',
      ),
      p(
        'الـ **test double** (الاسم جاي من "stunt double" في الأفلام) هو object بيقف مكان الـ dependency الحقيقية في الـ test. بيخليك تتحكم في اللي بترجعه، وتراقب الكود بتاعك نادى إيه.',
        'A **test double** (named after a stunt double in films) is an object that stands in for a real dependency during a test. It lets you control what the dependency returns and observe what your code called.',
      ),
      diagram(t(`
        flowchart LR
          T["الـ Test"] --> S["OrderService<br/>الكود اللي بنختبره"]
          S --> R["CartRepository<br/>Stub: بيرجع سلة جاهزة"]
          S --> P["PaymentGateway<br/>Mock: نتأكد إنه اتنادى صح"]
          S --> N["SmsSender<br/>Spy / Fake"]
          S -. "بدل" .-> DB[("Postgres الحقيقي")]
          S -. "بدل" .-> API["Paymob API"]
      `, `
        flowchart LR
          T["Test"] --> S["OrderService<br/>system under test"]
          S --> R["CartRepository<br/>Stub: returns a canned cart"]
          S --> P["PaymentGateway<br/>Mock: verify it was called correctly"]
          S --> N["SmsSender<br/>Spy / Fake"]
          S -. "instead of" .-> DB[("real Postgres")]
          S -. "instead of" .-> API["Paymob API"]
      `)),
    ]),
    sec('taxonomy', t('الأنواع الخمسة (Meszaros)', 'The five kinds (Meszaros)'), [
      p(
        'في الكلام اليومي الناس بتقول "mock" على أي حاجة، بس التفرقة دي بتساعدك تختار صح وتفهم الـ interviews:',
        'In everyday talk people call everything a "mock", but this distinction helps you choose correctly and handle interviews:',
      ),
      table(
        [t('النوع', 'Kind'), t('بيعمل إيه', 'What it does'), t('مثال', 'Example')],
        ['Dummy', t('بيتبعت عشان الـ signature بس، مش بيتستخدم', 'passed only to satisfy a signature, never used'), t('`logger` فاضي لـ constructor', 'an empty `logger` for a constructor')],
        ['Stub', t('بيرجّع إجابات جاهزة — بتتحكم في الـ input غير المباشر', 'returns canned answers — controls indirect input'), t('`repo.findCart` بيرجع سلة فيها صنفين', '`repo.findCart` returns a two-item cart')],
        ['Spy', t('بيسجّل الـ calls (وممكن يشغّل الأصلي) عشان تتأكد بعدين', 'records calls (optionally running the real thing) for later assertions'), '`vi.spyOn(console, \'error\')`'],
        ['Mock', t('عنده توقعات عن الـ calls — الـ test بيفشل لو ما اتنادىش صح', 'has expectations about calls — the test fails if not called correctly'), t('`gateway.charge` لازم يتنادى بـ 450 جنيه', '`gateway.charge` must be called with 450 EGP')],
        ['Fake', t('implementation حقيقي بس مبسّط', 'a real but simplified implementation'), t('`InMemoryUserRepository` بـ `Map`، SQLite in-memory', '`InMemoryUserRepository` backed by a `Map`, in-memory SQLite')],
      ),
      info(
        'في Vitest، `vi.fn()` واحدة ممكن تلعب دور stub (لو حددت return value) و spy/mock (لو عملت assertions على الـ calls). الفرق في **إنت بتستخدمها إزاي** في الـ test.',
        'In Vitest a single `vi.fn()` can act as a stub (when you set a return value) and as a spy/mock (when you assert on its calls). The difference is **how you use it** in the test.',
      ),
    ]),
    sec('vi-fn', t('vi.fn: stubs و mocks', 'vi.fn: stubs and mocks'), [
      code('typescript', `
        // order-service.ts
        export interface CartRepository { findCart(userId: string): Promise<{ sku: string; price: number; qty: number }[]>; }
        export interface PaymentGateway { charge(userId: string, amountPiasters: number): Promise<{ id: string }>; }
        export interface Notifier { send(userId: string, msg: string): Promise<void>; }

        export class OrderService {
          constructor(
            private carts: CartRepository,
            private payments: PaymentGateway,
            private notifier: Notifier,
          ) {}

          async checkout(userId: string) {
            const items = await this.carts.findCart(userId);
            if (items.length === 0) throw new Error('Cart is empty');
            const total = items.reduce((s, i) => s + i.price * i.qty, 0);
            const payment = await this.payments.charge(userId, total);
            await this.notifier.send(userId, 'Order paid: ' + payment.id);
            return { paymentId: payment.id, total };
          }
        }
      `, {
        notes: [[7, 'الـ dependencies داخلة من الـ constructor (Dependency Injection) — ده اللي بيخلي الـ test سهل.', 'Dependencies come in through the constructor (dependency injection) — that is what makes testing easy.']],
      }),
      code('typescript', `
        import { describe, it, expect, vi, beforeEach } from 'vitest';
        import { OrderService, type CartRepository, type PaymentGateway, type Notifier } from './order-service';

        describe('OrderService.checkout', () => {
          let carts: CartRepository;
          let payments: PaymentGateway;
          let notifier: Notifier;
          let service: OrderService;

          beforeEach(() => {
            carts = { findCart: vi.fn().mockResolvedValue([{ sku: 'FTR', price: 15000, qty: 3 }]) };
            payments = { charge: vi.fn().mockResolvedValue({ id: 'pay_1' }) };
            notifier = { send: vi.fn().mockResolvedValue(undefined) };
            service = new OrderService(carts, payments, notifier);
          });

          it('charges the cart total and notifies the user', async () => {
            const result = await service.checkout('u1');

            expect(result).toEqual({ paymentId: 'pay_1', total: 45000 });
            expect(payments.charge).toHaveBeenCalledOnce();
            expect(payments.charge).toHaveBeenCalledWith('u1', 45000);
            expect(notifier.send).toHaveBeenCalledWith('u1', expect.stringContaining('pay_1'));
          });

          it('does not charge an empty cart', async () => {
            vi.mocked(carts.findCart).mockResolvedValueOnce([]);

            await expect(service.checkout('u1')).rejects.toThrow('Cart is empty');
            expect(payments.charge).not.toHaveBeenCalled();
          });

          it('does not notify when the payment fails', async () => {
            vi.mocked(payments.charge).mockRejectedValueOnce(new Error('gateway timeout'));

            await expect(service.checkout('u1')).rejects.toThrow('gateway timeout');
            expect(notifier.send).not.toHaveBeenCalled();
          });
        });
      `, {
        notes: [
          [11, '`mockResolvedValue` = stub: بيرجع Promise محلول بالقيمة دي.', '`mockResolvedValue` = stub: returns a promise resolved with that value.'],
          [22, '`toHaveBeenCalledWith` = mock-style verification: الكود بعت المبلغ الصح بالقروش.', '`toHaveBeenCalledWith` = mock-style verification: the code sent the right amount in piasters.'],
          [27, '`vi.mocked` helper للـ TypeScript بس — بيدّيك types الـ mock من غير cast.', '`vi.mocked` is a TypeScript helper only — it gives you mock types without a cast.'],
          [27, '`...Once` بيغيّر الرد للـ call الجاية بس — مثالي لسيناريو استثنائي في test واحد.', '`...Once` changes the response for the next call only — ideal for an exceptional scenario in one test.'],
          [34, 'بنختبر الـ failure path: بوابة الدفع وقعت → مفيش SMS بيتبعت.', 'We test the failure path: the gateway fails → no SMS is sent.'],
        ],
      }),
      table(
        ['API', t('الاستخدام', 'Use')],
        ['`mockReturnValue(v)` / `mockReturnValueOnce(v)`', t('رد sync ثابت / للـ call الجاية بس', 'fixed sync return / for the next call only')],
        ['`mockResolvedValue(v)` / `mockRejectedValue(e)`', t('رد async ناجح / فاشل', 'successful / failed async return')],
        ['`mockImplementation(fn)`', t('logic مخصص (مثلاً رد حسب الـ argument)', 'custom logic (e.g. respond based on the argument)')],
        ['`mock.calls` / `mock.results`', t('كل الـ arguments والنتائج المسجلة', 'all recorded arguments and results')],
        ['`mockClear()` / `mockReset()` / `mockRestore()`', t('يمسح السجل / يمسح السجل والـ implementation / يرجّع الأصلي (للـ spies)', 'clear history / clear history and implementation / restore original (spies)')],
      ),
    ]),
    sec('spy-on', t('vi.spyOn: تراقب method موجودة', 'vi.spyOn: observe an existing method'), [
      p(
        '`vi.spyOn(obj, \'method\')` بيلف method موجودة. افتراضياً بيشغّل الأصلي ويسجّل الـ calls، وتقدر تغيّر الـ implementation. مفيد لحاجات زي `console`, `Math.random`, أو method على object حقيقي.',
        '`vi.spyOn(obj, \'method\')` wraps an existing method. By default it calls through to the original and records calls, and you can override the implementation. Useful for `console`, `Math.random`, or a method on a real object.',
      ),
      code('typescript', `
        import { it, expect, vi } from 'vitest';
        import { pickWinner } from './raffle';

        it('picks the participant at the random index', () => {
          vi.spyOn(Math, 'random').mockReturnValue(0.5);
          expect(pickWinner(['Ahmed', 'Sara', 'Omar', 'Mona'])).toBe('Omar');
        });

        it('logs an error for an empty list', () => {
          const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
          expect(pickWinner([])).toBeNull();
          expect(errorSpy).toHaveBeenCalledWith('No participants');
        });
      `, {
        notes: [
          [5, '`Math.floor(0.5 * 4) = 2` → العنصر التالت. كده الـ random بقى deterministic.', '`Math.floor(0.5 * 4) = 2` → the third item. Randomness is now deterministic.'],
          [10, '`mockImplementation(() => {})` بيسكت الـ console عشان الـ output يفضل نضيف، ولسه بنسجل الـ call.', '`mockImplementation(() => {})` silences the console to keep output clean while still recording the call.'],
        ],
      }),
      tip(
        'مع `restoreMocks: true` في الـ config، كل `spyOn` بيرجع لأصله أوتوماتيك بعد كل test. من غيرها لازم تعمل `vi.restoreAllMocks()` في `afterEach` وإلا `Math.random` هيفضل مزيّف في ملفات تانية.',
        'With `restoreMocks: true` in config, every `spyOn` is restored automatically after each test. Without it, call `vi.restoreAllMocks()` in `afterEach` or `Math.random` stays faked for later tests.',
      ),
    ]),
    sec('vi-mock', t('vi.mock: تعمل mock لـ module كامل', 'vi.mock: mocking a whole module'), [
      p(
        'لما الكود بيعمل `import` لـ dependency مباشرة (مش injected)، تقدر تستبدل الـ module كله بـ `vi.mock`. Vitest بيعمل **hoisting** للـ call دي لأول الملف، فبتتنفذ قبل الـ imports.',
        'When code imports a dependency directly (rather than having it injected), you can replace the whole module with `vi.mock`. Vitest **hoists** this call to the top of the file so it runs before the imports.',
      ),
      code('typescript', `
        // weather.ts
        import { httpGet } from './http';
        export async function describeWeather(city: string) {
          const data = await httpGet<{ tempC: number }>('/weather?city=' + encodeURIComponent(city));
          return data.tempC >= 35 ? 'hot' : data.tempC <= 12 ? 'cold' : 'nice';
        }

        // weather.test.ts
        import { it, expect, vi } from 'vitest';
        import { describeWeather } from './weather';
        import { httpGet } from './http';

        vi.mock('./http', () => ({
          httpGet: vi.fn(),
        }));

        it('says hot for Aswan in summer', async () => {
          vi.mocked(httpGet).mockResolvedValue({ tempC: 44 });
          await expect(describeWeather('Aswan')).resolves.toBe('hot');
          expect(httpGet).toHaveBeenCalledWith('/weather?city=Aswan');
        });
      `, {
        notes: [
          [13, 'رغم إنه مكتوب بعد الـ imports، Vitest بينقله لفوق. الـ `./http` اللي `weather.ts` بيستورده هو النسخة المزيّفة.', 'Although written after the imports, Vitest moves it to the top. The `./http` that `weather.ts` imports is the fake.'],
          [14, 'الـ factory بيرجع شكل الـ module الجديد. أي export مش موجود فيه هيبقى `undefined`.', 'The factory returns the replacement module shape. Any export missing here becomes `undefined`.'],
        ],
      }),
      code('typescript', `
        // Partial mock: keep the real exports, replace one
        vi.mock('./date-utils', async (importOriginal) => {
          const actual = await importOriginal<typeof import('./date-utils')>();
          return { ...actual, isHoliday: vi.fn(() => false) };
        });

        // Variables used inside the factory must be created with vi.hoisted
        const { sendMail } = vi.hoisted(() => ({ sendMail: vi.fn() }));
        vi.mock('./mailer', () => ({ sendMail }));
      `, {
        notes: [
          [3, '`importOriginal` بيجيب الـ module الحقيقي عشان تعمل override لجزء بس.', '`importOriginal` loads the real module so you override only part of it.'],
          [8, 'لأن `vi.mock` بيتنقل لفوق، أي variable عادي تستخدمه جوه الـ factory هيبقى لسه مش متعرّف. `vi.hoisted` بيحل ده.', 'Because `vi.mock` is hoisted, a normal variable used in the factory is not initialised yet. `vi.hoisted` fixes that.'],
        ],
      }),
      warn(
        '`vi.mock` قوي بس بيخبّي الـ coupling: الكود بيستورد dependency بشكل ثابت والـ test بيضطر "يخترق" نظام الـ modules. لو بتعمل `vi.mock` لـ 5 modules في test واحد، ده signal إن الكود محتاج dependency injection.',
        '`vi.mock` is powerful but hides coupling: the code imports a dependency statically and the test must "hack" the module system. If one test mocks five modules, it is a signal the code needs dependency injection.',
      ),
    ]),
    sec('time', t('التحكم في الوقت: fake timers', 'Controlling time: fake timers'), [
      p(
        'كود فيه `setTimeout` أو debounce أو retry بعد 30 ثانية أو "الكوبون بينتهي بعد 24 ساعة" — مش منطقي تستنى الوقت ده فعلاً. الـ fake timers بتستبدل الساعة بساعة إنت اللي بتحركها.',
        'Code with `setTimeout`, debounce, a retry after 30 seconds or "the coupon expires after 24 hours" — you cannot wait that long in tests. Fake timers replace the clock with one you advance yourself.',
      ),
      code('typescript', `
        import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
        import { debounce } from './debounce';
        import { isOtpExpired } from './otp';

        describe('time-based code', () => {
          beforeEach(() => vi.useFakeTimers());
          afterEach(() => vi.useRealTimers());

          it('debounce fires once after the quiet period', () => {
            const search = vi.fn();
            const debounced = debounce(search, 300);

            debounced('k'); debounced('ko'); debounced('kos');
            vi.advanceTimersByTime(299);
            expect(search).not.toHaveBeenCalled();

            vi.advanceTimersByTime(1);
            expect(search).toHaveBeenCalledOnce();
            expect(search).toHaveBeenCalledWith('kos');
          });

          it('an OTP expires after 5 minutes', () => {
            vi.setSystemTime(new Date('2025-06-01T10:00:00Z'));
            const issuedAt = Date.now();

            vi.setSystemTime(new Date('2025-06-01T10:05:01Z'));
            expect(isOtpExpired(issuedAt)).toBe(true);
          });
        });
      `, {
        notes: [
          [6, '`useFakeTimers` بيزيّف `setTimeout`, `setInterval`, `Date` وغيرهم.', '`useFakeTimers` fakes `setTimeout`, `setInterval`, `Date` and more.'],
          [7, 'لازم ترجع للـ real timers، وإلا tests تانية هتعلق.', 'Always restore real timers or other tests may hang.'],
          [14, 'بنحرك الساعة 299ms — لسه ما عدّاش الـ 300.', 'We advance the clock 299ms — still under 300.'],
          [23, '`setSystemTime` بيثبّت `Date.now()` و `new Date()` على وقت معيّن.', '`setSystemTime` pins `Date.now()` and `new Date()` to a specific moment.'],
        ],
      }),
      tip(
        'للكود الـ async اللي فيه timers استخدم `await vi.advanceTimersByTimeAsync(ms)` أو `await vi.runAllTimersAsync()` عشان الـ promises اللي بين الـ timers تتحل.',
        'For async code with timers, use `await vi.advanceTimersByTimeAsync(ms)` or `await vi.runAllTimersAsync()` so promises between timers get resolved.',
      ),
    ]),
    sec('fakes-vs-mocks', t('Fakes ولا Mocks؟ وخطر الـ over-mocking', 'Fakes or mocks? The danger of over-mocking'), [
      p(
        'فيه مدرستين: الـ **classicist** (Detroit) بيستخدم objects حقيقية أو fakes قد ما يقدر ويعمل mock بس للحاجات اللي برة النظام (network, email, payment). والـ **mockist** (London) بيعمل mock لكل collaborator. الاتجاه الحديث بيميل للأولى: mock عند الـ **boundaries** بس.',
        'There are two schools: the **classicist** (Detroit) uses real objects or fakes as much as possible and mocks only things outside the system (network, email, payment). The **mockist** (London) mocks every collaborator. The modern trend leans to the first: mock only at the **boundaries**.',
      ),
      code('typescript', `
        // A fake: real behavior, in memory — reusable across many tests
        export class InMemoryUserRepository implements UserRepository {
          private users = new Map<string, User>();
          async save(u: User) { this.users.set(u.id, structuredClone(u)); }
          async findByEmail(email: string) {
            return [...this.users.values()].find((u) => u.email === email) ?? null;
          }
        }

        it('refuses duplicate emails', async () => {
          const repo = new InMemoryUserRepository();
          const signup = new SignupService(repo, { send: vi.fn() });

          await signup.register('mona@example.com', 'secret123');
          await expect(signup.register('mona@example.com', 'x')).rejects.toThrow('Email taken');
        });
      `, {
        notes: [
          [2, 'الـ fake بيتكتب مرة واحدة وبيتستخدم في عشرات الـ tests — ومش بيتكسر لو الـ service غيّر ترتيب الـ calls.', 'The fake is written once and reused in dozens of tests — and does not break if the service reorders its calls.'],
          [12, 'الـ email sender بس اللي عملناله mock لأنه boundary خارجي.', 'Only the email sender is mocked, because it is an external boundary.'],
        ],
      }),
      ul(
        ['**Mock بارتياح**: HTTP APIs خارجية، payment، email/SMS، الوقت، الـ randomness، الـ filesystem أحياناً.', '**Mock freely**: external HTTP APIs, payments, email/SMS, time, randomness, sometimes the filesystem.'],
        ['**فضّل fake أو حقيقي**: الـ repositories (fake in-memory أو test DB حقيقية في integration)، الـ value objects، الـ pure functions بتاعتك.', '**Prefer a fake or the real thing**: repositories (in-memory fake, or a real test DB in integration), value objects, your own pure functions.'],
        ['**ماتعملش mock**: الحاجة اللي بتختبرها نفسها، والـ types اللي مش بتملكها بشكل مباشر (wrap الـ SDK في adapter وmock الـ adapter).', '**Do not mock**: the thing under test itself, or types you do not own directly (wrap the SDK in an adapter and mock the adapter).'],
      ),
      mistake(
        'Test بيعمل mock لكل حاجة ويتأكد إن كل method اتنادت بالترتيب. ده بيختبر الـ implementation حرفياً — أي refactor يكسره، ولو الـ logic الحقيقي غلط هيعدّي لأن الـ mocks بترجع اللي إنت كتبته.',
        'A test that mocks everything and asserts each method was called in order. It literally tests the implementation — any refactor breaks it, and if the real logic is wrong it still passes because the mocks return what you wrote.',
      ),
      best(
        'استخدم `toHaveBeenCalledWith` على الـ side effects اللي ليها معنى بيزنس (اتدفع كام؟ اتبعت لمين؟)، مش على كل call داخلي.',
        'Use `toHaveBeenCalledWith` for side effects with business meaning (how much was charged? who was notified?), not for every internal call.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('object بيرجّع قيمة جاهزة عشان يتحكم في الـ input للكود اللي بنختبره، ومش بنعمل عليه assertions. ده اسمه؟', 'An object that returns canned values to control the input of the code under test, with no assertions on it, is a...'),
      options: ['Dummy', 'Stub', 'Mock', 'Fake'],
      answer: 1,
      explanation: t('الـ stub بيتحكم في الـ indirect input. لو عملت عليه assertions على الـ calls يبقى mock/spy.', 'A stub controls indirect input. Asserting on its calls would make it a mock/spy.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنستخدم `vi.hoisted` مع `vi.mock`؟', 'Why use `vi.hoisted` with `vi.mock`?'),
      options: [
        t('عشان الـ mock يشتغل في كل الملفات', 'so the mock applies to every file'),
        t('عشان variables الـ factory تبقى متعرّفة قبل ما `vi.mock` المرفوع يتنفذ', 'so factory variables exist before the hoisted `vi.mock` runs'),
        t('عشان يسرّع الـ test', 'to speed up the test'),
        t('عشان يعمل restore أوتوماتيك', 'to restore automatically'),
      ],
      answer: 1,
      explanation: t('`vi.mock` بيتنقل لأول الملف، فأي `const` عادي لسه مش موجود وقتها.', '`vi.mock` is hoisted to the top, so ordinary `const`s do not exist yet at that point.'),
      difficulty: 'advanced',
    },
    {
      q: t('عندك debounce بـ 500ms. إزاي تختبره من غير ما الـ test ياخد نص ثانية؟', 'You have a 500ms debounce. How do you test it without the test taking half a second?'),
      options: [
        t('`await new Promise(r => setTimeout(r, 500))`', '`await new Promise(r => setTimeout(r, 500))`'),
        t('`vi.useFakeTimers()` ثم `vi.advanceTimersByTime(500)`', '`vi.useFakeTimers()` then `vi.advanceTimersByTime(500)`'),
        t('تعمل mock لـ `debounce` نفسها', 'mock `debounce` itself'),
        t('تشيل الـ debounce في الـ tests', 'remove the debounce in tests'),
      ],
      answer: 1,
      explanation: t('الـ fake timers بتحرك الساعة فوراً وبشكل deterministic.', 'Fake timers advance the clock instantly and deterministically.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه أكبر عيب في الـ over-mocking؟', 'What is the biggest drawback of over-mocking?'),
      options: [
        t('الـ tests بتبقى أبطأ', 'tests become slower'),
        t('الـ tests بتتربط بالـ implementation وممكن تعدّي والـ integration الحقيقي بايظ', 'tests couple to implementation and can pass while real integration is broken'),
        t('Vitest مش بيدعمه', 'Vitest does not support it'),
        t('بيقلل الـ coverage', 'it lowers coverage'),
      ],
      answer: 1,
      explanation: t('الـ mocks بترجع اللي إنت قلته، فبتختبر افتراضاتك مش السلوك الحقيقي.', 'Mocks return what you told them, so you test your assumptions rather than real behavior.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Test لـ retry مع fake timers', 'Test a retry helper with fake timers'),
      difficulty: 'advanced',
      requirements: [
        t('اكتب `retry(fn, attempts, delayMs)` بتنادي `fn` (async)، ولو فشلت تستنى `delayMs` وتعيد لحد `attempts` مرات، وبعدها ترمي آخر error.', 'Write `retry(fn, attempts, delayMs)` that calls async `fn`, waits `delayMs` after a failure, retries up to `attempts` times, then rethrows the last error.'),
        t('اكتب test إن الـ function نجحت في المحاولة التالتة، و test إنها فشلت بعد 3 محاولات.', 'Write a test where the function succeeds on the third attempt, and one where it fails after 3 attempts.'),
        t('استخدم `vi.fn` مع `mockRejectedValueOnce` والـ fake timers.', 'Use `vi.fn` with `mockRejectedValueOnce` and fake timers.'),
      ],
      hints: [
        t('استخدم `vi.runAllTimersAsync()` عشان الـ awaits بين الـ timers تتحل.', 'Use `vi.runAllTimersAsync()` so awaits between timers resolve.'),
        t('في حالة الفشل، اربط الـ `expect(...).rejects` بالـ promise قبل ما تحرك الساعة عشان تتجنب unhandled rejection.', 'In the failure case, attach `expect(...).rejects` before advancing the clock to avoid an unhandled rejection.'),
      ],
      solution: {
        lang: 'typescript',
        code: `// retry.ts
export async function retry<T>(fn: () => Promise<T>, attempts: number, delayMs: number): Promise<T> {
  let lastError: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      lastError = e;
      if (i < attempts) await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastError;
}

// retry.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { retry } from './retry';

describe('retry', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('succeeds on the third attempt', async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('503'))
      .mockRejectedValueOnce(new Error('503'))
      .mockResolvedValue('ok');

    const promise = retry(fn, 3, 1000);
    await vi.runAllTimersAsync();

    await expect(promise).resolves.toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('rethrows after exhausting attempts', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('down'));

    const assertion = expect(retry(fn, 3, 1000)).rejects.toThrow('down');
    await vi.runAllTimersAsync();
    await assertion;
    expect(fn).toHaveBeenCalledTimes(3);
  });
});`,
      },
      explanation: t(
        'الـ `mockRejectedValueOnce` المتسلسلة بتحدد رد كل محاولة. `runAllTimersAsync` بيشغّل الـ timers ويحل الـ promises اللي بينهم فالـ test بياخد milliseconds بدل ثانيتين. في حالة الفشل ربطنا الـ assertion الأول عشان الـ rejection يبقى handled.',
        'Chained `mockRejectedValueOnce` calls script each attempt. `runAllTimersAsync` runs timers and resolves promises between them, so the test takes milliseconds instead of two seconds. In the failure case we attach the assertion first so the rejection is handled.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين mock و stub؟', 'What is the difference between a mock and a stub?'),
      a: t(
        'الـ stub بيرجّع ردود جاهزة عشان يتحكم في الـ input اللي الكود بياخده من dependency — والـ assertions بتبقى على الـ output بتاع الكود. الـ mock بيبقى عليه توقعات: الـ test بيتأكد إن الكود نادى الـ dependency بالشكل الصح (behavior verification). Martin Fowler بيلخصها: stubs لـ state verification و mocks لـ behavior verification.',
        'A stub returns canned answers to control the input the code receives from a dependency — assertions are made on the code\'s output. A mock carries expectations: the test verifies the code called the dependency correctly (behavior verification). Martin Fowler summarises it as stubs for state verification and mocks for behavior verification.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('إمتى تفضّل fake على mock؟', 'When would you prefer a fake over a mock?'),
      a: t(
        'لما الـ dependency ليها behavior غني بيتستخدم في tests كتير — زي repository. الـ fake in-memory بيتكتب مرة، بيدّي سلوك واقعي (البحث، التكرار، التعديل)، والـ tests مش بتتكسر مع تغيير ترتيب الـ calls. الـ mock أحسن للـ side effects البسيطة عند الـ boundary زي "اتبعت email".',
        'When the dependency has rich behavior used across many tests — like a repository. An in-memory fake is written once, behaves realistically (lookup, duplicates, updates), and tests do not break when call order changes. Mocks are better for simple side effects at a boundary like "an email was sent".',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي تضمن إن الـ fake بيتصرف زي الحقيقي؟', 'How do you ensure the fake behaves like the real one?')],
    },
    {
      q: t('الـ unit tests كلها خضرا بس الـ production وقعت لأن الـ payment API غيّرت شكل الـ response. إيه اللي فاتك؟', 'All unit tests are green but production broke because the payment API changed its response shape. What did you miss?'),
      a: t(
        'الـ mocks بتعكس افتراضنا عن الـ API، مش الـ API الحقيقي. محتاج طبقة تانية: contract tests (زي Pact) أو integration tests ضد الـ sandbox بتاع الـ provider بشكل دوري، و validation للـ response (zod) في الـ adapter عشان الفشل يبقى واضح.',
        'Mocks reflect our assumption about the API, not the real API. You need another layer: contract tests (e.g. Pact) or periodic integration tests against the provider\'s sandbox, plus response validation (zod) in the adapter so failures are explicit.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['testing-unit-vitest', 'testing-tdd', 'testing-node-api', 'patterns', 'se-principles'],
  realWorld: [
    t('في NestJS بتعمل `overrideProvider(PaymentsService).useValue({ charge: vi.fn() })` جوه الـ testing module.', 'In NestJS you call `overrideProvider(PaymentsService).useValue({ charge: vi.fn() })` in the testing module.'),
    t('Laravel بيوفّر fakes جاهزة: `Mail::fake()`, `Queue::fake()`, `Http::fake()`.', 'Laravel ships ready fakes: `Mail::fake()`, `Queue::fake()`, `Http::fake()`.'),
    t('MSW بيعمل mock للـ network نفسها في الـ frontend بدل mock لـ `fetch` — أقرب للواقع.', 'MSW mocks the network itself on the frontend instead of mocking `fetch` — closer to reality.'),
  ],
};
export default lesson;
