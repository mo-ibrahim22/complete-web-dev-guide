import { t, p, h, ul, code, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-unit-vitest',
  title: t('الـ Unit Testing بـ Vitest', 'Unit Testing with Vitest'),
  summary: t(
    'هنظبط Vitest من الصفر ونتعلم `describe`/`it`/`expect`، الفرق بين `toBe` و `toEqual`، الـ parameterized tests، الـ async tests، والـ hooks.',
    'Set up Vitest from scratch and learn `describe`/`it`/`expect`, the difference between `toBe` and `toEqual`, parameterized tests, async tests and hooks.',
  ),
  difficulty: 'beginner',
  minutes: 20,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['testing-intro', 'typescript'],
  objectives: [
    t('تثبّت Vitest وتظبط الـ config والـ scripts', 'Install Vitest and configure it with scripts'),
    t('تستخدم الـ matchers الصح وتفرّق بين `toBe` و `toEqual` و `toStrictEqual`', 'Use the right matchers and distinguish `toBe`, `toEqual` and `toStrictEqual`'),
    t('تكتب parameterized tests بـ `it.each`', 'Write parameterized tests with `it.each`'),
    t('تختبر async code والـ errors صح من غير false positives', 'Test async code and errors correctly without false positives'),
    t('تستخدم `beforeEach`/`afterEach` من غير ما تعمل shared state خطير', 'Use `beforeEach`/`afterEach` without creating dangerous shared state'),
  ],
  sections: [
    sec('what', t('Vitest إيه وليه هو؟', 'What is Vitest and why use it?'), [
      p(
        'Vitest هو test runner حديث مبني على Vite. بيفهم TypeScript و ESM من غير أي config إضافي، سريع جداً في الـ watch mode لأنه بيعيد تشغيل الـ tests المتأثرة بالتعديل بس، والـ API بتاعه متوافق تقريباً مع Jest (`describe`, `it`, `expect`, `vi` بدل `jest`).',
        'Vitest is a modern test runner built on Vite. It understands TypeScript and ESM with no extra configuration, is very fast in watch mode because it re-runs only the tests affected by a change, and its API is almost compatible with Jest (`describe`, `it`, `expect`, and `vi` instead of `jest`).',
      ),
      table(
        [t('الجانب', 'Aspect'), 'Vitest', 'Jest', 'node:test'],
        [t('TypeScript / ESM', 'TypeScript / ESM'), t('جاهز built-in', 'built in'), t('محتاج ts-jest أو babel، والـ ESM لسه experimental', 'needs ts-jest or babel; ESM still experimental'), t('Node 22.6+ بيشيل الـ types (type stripping)', 'Node 22.6+ strips types (type stripping)')],
        [t('السرعة في watch', 'Watch-mode speed'), t('سريع جداً (Vite module graph)', 'very fast (Vite module graph)'), t('كويس', 'good'), t('بسيط', 'basic')],
        [t('Mocking', 'Mocking'), '`vi.fn`, `vi.mock`, `vi.spyOn`', '`jest.fn`, `jest.mock`', '`mock.fn`, `mock.method`'],
        [t('Browser / DOM', 'Browser / DOM'), t('jsdom/happy-dom أو browser mode حقيقي', 'jsdom/happy-dom or real browser mode'), 'jsdom', t('لأ', 'no')],
        [t('إمتى تستخدمه', 'When to use'), t('أي مشروع Vite/TS جديد، React، Angular 21+', 'any new Vite/TS project, React, Angular 21+'), t('مشاريع قديمة قائمة عليه', 'existing legacy projects'), t('libraries صغيرة من غير dependencies', 'small libraries with zero dependencies')],
      ),
    ]),
    sec('setup', t('التثبيت والـ config', 'Installation and configuration'), [
      code('bash', `
        npm install -D vitest
        # optional: coverage + UI
        npm install -D @vitest/coverage-v8 @vitest/ui
      `),
      code('typescript', `
        // vitest.config.ts
        import { defineConfig } from 'vitest/config';

        export default defineConfig({
          test: {
            include: ['src/**/*.{test,spec}.ts'],
            environment: 'node',      // 'jsdom' or 'happy-dom' for DOM tests
            globals: false,           // import describe/it/expect explicitly
            restoreMocks: true,       // reset vi.spyOn / vi.fn state after every test
            clearMocks: true,
          },
        });
      `, {
        title: t('vitest.config.ts', 'vitest.config.ts'),
        notes: [
          [2, 'بنستورد `defineConfig` من `vitest/config` عشان نخلي الـ `test` key typed.', 'Import `defineConfig` from `vitest/config` so the `test` key is typed.'],
          [7, '`environment` بيحدد البيئة: `node` للـ backend/logic، `jsdom` لما تحتاج `document`.', '`environment` selects the runtime: `node` for backend/logic, `jsdom` when you need `document`.'],
          [9, '`restoreMocks` بيمنع إن mock من test يسرّب لـ test تاني — من أهم الإعدادات.', '`restoreMocks` stops a mock from one test leaking into another — one of the most important settings.'],
        ],
      }),
      code('json', `
        {
          "scripts": {
            "test": "vitest",
            "test:run": "vitest run",
            "test:ui": "vitest --ui",
            "coverage": "vitest run --coverage"
          }
        }
      `, {
        notes: [
          [3, '`vitest` لوحده بيشتغل watch mode في الـ terminal ويعيد التشغيل مع كل save.', 'Plain `vitest` runs in watch mode in a terminal and re-runs on every save.'],
          [4, '`vitest run` بيشغل مرة واحدة ويخرج — ده اللي بتستخدمه في الـ CI.', '`vitest run` runs once and exits — this is what you use in CI.'],
        ],
      }),
      tip(
        'في الـ watch mode اضغط `f` تشغّل الـ failed tests بس، و `p` تفلتر بالـ filename، و `t` تفلتر باسم الـ test. ده بيوفّر وقت كتير وأنت بتصلّح test واحد.',
        'In watch mode press `f` to rerun only failed tests, `p` to filter by filename and `t` to filter by test name. This saves a lot of time when you are fixing one test.',
      ),
    ]),
    sec('structure', t('describe و it و expect', 'describe, it and expect'), [
      p(
        '`describe` بيجمّع tests مرتبطة (غالباً لـ function أو class واحدة)، و `it` (أو `test` — نفس الحاجة) هو الـ test نفسه، و `expect(value)` بيرجّع object فيه الـ matchers اللي بتعمل الـ assertion.',
        '`describe` groups related tests (usually for one function or class), `it` (or `test` — they are identical) is a single test, and `expect(value)` returns an object with matchers that perform the assertion.',
      ),
      code('typescript', `
        // src/shipping.ts
        export type Governorate = 'Cairo' | 'Giza' | 'Alexandria' | 'Aswan';

        export function shippingFee(gov: Governorate, weightKg: number): number {
          if (weightKg <= 0) throw new RangeError('weight must be positive');
          const base = gov === 'Cairo' || gov === 'Giza' ? 50 : 75;
          const extraKg = Math.max(0, Math.ceil(weightKg) - 3);
          return base + extraKg * 10;
        }
      `),
      code('typescript', `
        // src/shipping.test.ts
        import { describe, it, expect } from 'vitest';
        import { shippingFee } from './shipping';

        describe('shippingFee', () => {
          describe('inside Greater Cairo', () => {
            it('charges the base fee up to 3 kg', () => {
              expect(shippingFee('Cairo', 2.5)).toBe(50);
            });

            it('adds 10 per extra started kilogram', () => {
              expect(shippingFee('Giza', 4.2)).toBe(70); // ceil(4.2)=5 -> 2 extra kg
            });
          });

          it('uses the higher base outside Cairo and Giza', () => {
            expect(shippingFee('Aswan', 1)).toBe(75);
          });

          it('rejects non-positive weights', () => {
            expect(() => shippingFee('Cairo', 0)).toThrow(RangeError);
            expect(() => shippingFee('Cairo', -1)).toThrow('weight must be positive');
          });
        });
      `, {
        notes: [
          [6, 'ممكن تعمل `describe` متداخلة عشان التقرير يطلع منظم.', 'Nested `describe` blocks keep the report organized.'],
          [21, 'لازم تلف الـ call في arrow function. لو كتبت `expect(shippingFee(\'Cairo\', 0))` الـ error هيتعمل throw قبل ما `expect` يمسكه.', 'You must wrap the call in an arrow function. With `expect(shippingFee(\'Cairo\', 0))` the error is thrown before `expect` can catch it.'],
        ],
        output: `
          ✓ src/shipping.test.ts (4 tests) 3ms
            ✓ shippingFee > inside Greater Cairo > charges the base fee up to 3 kg
            ✓ shippingFee > inside Greater Cairo > adds 10 per extra started kilogram
            ✓ shippingFee > uses the higher base outside Cairo and Giza
            ✓ shippingFee > rejects non-positive weights
        `,
      }),
    ]),
    sec('matchers', t('الـ Matchers المهمة', 'Essential matchers'), [
      p(
        'أشهر لخبطة: `toBe` بيقارن بـ `Object.is` (نفس الـ reference للـ objects)، و `toEqual` بيقارن القيم deep. و `toStrictEqual` زي `toEqual` بس بيفرّق بين `undefined` property والـ property الغايبة، وبيتأكد من الـ class.',
        'The most common confusion: `toBe` compares with `Object.is` (same reference for objects), while `toEqual` compares values deeply. `toStrictEqual` is like `toEqual` but distinguishes an `undefined` property from a missing one and checks the class.',
      ),
      code('typescript', `
        import { it, expect } from 'vitest';

        it('shows how equality matchers differ', () => {
          const a = { id: 1, tags: ['new'] };
          const b = { id: 1, tags: ['new'] };

          expect(a).toEqual(b);                       // pass: same shape and values
          expect(a).not.toBe(b);                      // different references
          expect({ id: 1, note: undefined }).toEqual({ id: 1 });          // pass
          expect({ id: 1, note: undefined }).not.toStrictEqual({ id: 1 }); // strict differs

          expect(0.1 + 0.2).toBeCloseTo(0.3);         // floating point safe
          expect({ id: 7, name: 'Ali', role: 'admin' }).toMatchObject({ role: 'admin' });
          expect(['cairo', 'giza']).toContain('giza');
          expect([{ id: 1 }, { id: 2 }]).toContainEqual({ id: 2 });
          expect('ORD-2025-0042').toMatch(/^ORD-\\d{4}-\\d{4}$/);
          expect(null).toBeNull();
          expect(undefined).toBeUndefined();
          expect({ total: 120, createdAt: new Date() }).toEqual({
            total: 120,
            createdAt: expect.any(Date),            // asymmetric matcher
          });
        });
      `, {
        notes: [
          [12, 'ماتستخدمش `toBe(0.3)` مع الـ floats أبداً — `0.1 + 0.2` بتساوي `0.30000000000000004`.', 'Never use `toBe(0.3)` with floats — `0.1 + 0.2` equals `0.30000000000000004`.'],
          [13, '`toMatchObject` بيتأكد من subset بس — مفيد لما الـ object فيه fields مش فارقة معاك.', '`toMatchObject` checks a subset only — useful when the object has fields you do not care about.'],
          [21, 'الـ asymmetric matchers زي `expect.any(Date)` و `expect.stringContaining()` بتحل مشكلة القيم المتغيرة زي الـ timestamps والـ ids.', 'Asymmetric matchers such as `expect.any(Date)` and `expect.stringContaining()` handle changing values like timestamps and ids.'],
        ],
      }),
      table(
        [t('عايز تتأكد من', 'You want to check'), 'Matcher'],
        [t('primitive أو نفس الـ reference', 'a primitive or the same reference'), '`toBe`'],
        [t('شكل وقيم object/array', 'shape and values of an object/array'), '`toEqual` / `toStrictEqual`'],
        [t('جزء من object', 'part of an object'), '`toMatchObject`'],
        [t('عنصر في array', 'an item in an array'), '`toContain` (primitive) / `toContainEqual` (object)'],
        [t('رقم عشري', 'a floating-point number'), '`toBeCloseTo`'],
        [t('error', 'an error'), '`toThrow(Class | message | regex)`'],
        [t('Promise', 'a promise'), '`await expect(p).resolves...` / `.rejects...`'],
        [t('عدد العناصر', 'length'), '`toHaveLength`'],
      ),
    ]),
    sec('each', t('Parameterized tests بـ it.each', 'Parameterized tests with it.each'), [
      p(
        'لما عندك نفس الـ logic بـ inputs كتير، ماتكررش الـ test. `it.each` بياخد جدول حالات ويعمل test لكل صف، وكل واحد بيظهر في التقرير باسمه.',
        'When the same logic needs many inputs, do not copy the test. `it.each` takes a table of cases and creates one test per row, each with its own name in the report.',
      ),
      code('typescript', `
        import { it, expect } from 'vitest';
        import { shippingFee, type Governorate } from './shipping';

        it.each<[Governorate, number, number]>([
          ['Cairo', 1, 50],
          ['Cairo', 3, 50],
          ['Cairo', 3.1, 60],
          ['Alexandria', 5, 95],
        ])('shippingFee(%s, %d kg) = %d', (gov, kg, expected) => {
          expect(shippingFee(gov, kg)).toBe(expected);
        });

        // Object form reads better with many fields
        it.each([
          { input: '01012345678', valid: true },
          { input: '0101234567', valid: false },
          { input: '02012345678', valid: false },
        ])('isEgMobile($input) -> $valid', ({ input, valid }) => {
          expect(/^01[0125]\\d{8}$/.test(input)).toBe(valid);
        });
      `, {
        notes: [
          [9, '`%s` و `%d` بيتبدلوا بقيم الصف في اسم الـ test.', '`%s` and `%d` are replaced with the row values in the test name.'],
          [20, 'في الـ object form بتستخدم `$input` بدل `%s`.', 'In object form you use `$input` instead of `%s`.'],
        ],
        output: `
          ✓ shippingFee(Cairo, 1 kg) = 50
          ✓ shippingFee(Cairo, 3 kg) = 50
          ✓ shippingFee(Cairo, 3.1 kg) = 60
          ✓ shippingFee(Alexandria, 5 kg) = 95
          ✓ isEgMobile(01012345678) -> true
          ✓ isEgMobile(0101234567) -> false
          ✓ isEgMobile(02012345678) -> false
        `,
      }),
    ]),
    sec('async', t('اختبار الـ async code', 'Testing async code'), [
      p(
        'لو الـ function بترجع Promise، الـ test لازم يكون `async` ويعمل `await` — وإلا الـ test هيخلص قبل ما الـ Promise يخلص ويعدّي حتى لو النتيجة غلط (false positive).',
        'If a function returns a promise, the test must be `async` and `await` it — otherwise the test finishes before the promise settles and passes even when the result is wrong (a false positive).',
      ),
      code('typescript', `
        import { it, expect } from 'vitest';
        import { findOrder } from './orders';

        it('resolves an existing order', async () => {
          const order = await findOrder('ORD-1');
          expect(order.status).toBe('delivered');
        });

        it('rejects an unknown order', async () => {
          await expect(findOrder('NOPE')).rejects.toThrow('Order not found');
        });

        // BUG: missing await -> this test always passes
        it('looks fine but checks nothing', () => {
          expect(findOrder('NOPE')).rejects.toThrow('Order not found');
        });
      `, {
        notes: [
          [10, 'مع `.rejects` / `.resolves` لازم `await` قبل `expect`.', 'With `.rejects` / `.resolves` you must `await` the `expect`.'],
          [15, 'من غير `await` الـ assertion بيترفض بعد ما الـ test يخلص. Vitest بيطلع warning بس الـ test بيعدّي.', 'Without `await`, the assertion rejects after the test finished. Vitest warns, but the test passes.'],
        ],
      }),
      tip(
        'فعّل الـ ESLint rule `@typescript-eslint/no-floating-promises` (أو `vitest/valid-expect` من `@vitest/eslint-plugin`) عشان يمسك الـ `expect(...).rejects` اللي من غير `await`.',
        'Enable the ESLint rule `@typescript-eslint/no-floating-promises` (or `vitest/valid-expect` from `@vitest/eslint-plugin`) to catch `expect(...).rejects` without `await`.',
      ),
      h('expect.assertions لما الـ assertion جوه callback', 'expect.assertions when assertions live in callbacks'),
      code('typescript', `
        it('calls onError with the failure', async () => {
          expect.assertions(1);
          await processPayment({ amount: -5 }, {
            onError: (err) => expect(err.code).toBe('INVALID_AMOUNT'),
          });
        });
      `, {
        notes: [[2, 'لو الـ callback ما اتنادىش خالص، الـ test هيقع بدل ما يعدّي على الفاضي.', 'If the callback is never called, the test fails instead of silently passing.']],
      }),
    ]),
    sec('hooks', t('الـ Hooks والـ shared state', 'Hooks and shared state'), [
      p(
        '`beforeEach` بيشتغل قبل كل test في الـ `describe`، و `afterEach` بعده. `beforeAll`/`afterAll` مرة واحدة للـ block كله (مناسبين لحاجة غالية زي تشغيل database container).',
        '`beforeEach` runs before every test in the `describe`, `afterEach` after it. `beforeAll`/`afterAll` run once for the whole block (suitable for something expensive like starting a database container).',
      ),
      code('typescript', `
        import { describe, it, expect, beforeEach } from 'vitest';
        import { Cart } from './cart';

        describe('Cart', () => {
          let cart: Cart;

          beforeEach(() => {
            cart = new Cart();               // fresh instance for each test
          });

          it('starts empty', () => {
            expect(cart.count()).toBe(0);
          });

          it('merges quantities of the same product', () => {
            cart.add({ sku: 'KOSHARY', price: 45 }, 1);
            cart.add({ sku: 'KOSHARY', price: 45 }, 2);
            expect(cart.lines()).toEqual([{ sku: 'KOSHARY', price: 45, qty: 3 }]);
          });
        });
      `, {
        notes: [[8, 'object جديد لكل test = isolation. لو عملته مرة واحدة برا، الـ test التاني هيلاقي حاجات من الأول.', 'A new object per test = isolation. Creating it once outside would let the second test see items from the first.']],
      }),
      warn(
        'ماتستخدمش `beforeAll` لإنشاء state بيتعدّل جوه الـ tests. أي test يعدّل فيه بيأثر على اللي بعده، والـ suite هتبقى order-dependent.',
        'Do not use `beforeAll` to create state that tests mutate. Any mutating test affects the ones after it and the suite becomes order-dependent.',
      ),
      h('only و skip و todo', 'only, skip and todo'),
      ul(
        ['`it.only` / `describe.only`: يشغّل ده بس — مفيد محلياً، بس **ماتعملوش commit** (فيه ESLint rule `no-focused-tests`، و `vitest run --allowOnly=false` بيفشّل الـ CI).', '`it.only` / `describe.only`: run only this — handy locally, but **never commit it** (use the ESLint rule `no-focused-tests`; `vitest run --allowOnly=false` fails CI).'],
        ['`it.skip`: يتخطى test مؤقتاً — وحط سبب وتاريخ.', '`it.skip`: temporarily skip a test — leave a reason and a date.'],
        ['`it.todo(\'handles refunds\')`: placeholder بيظهر في التقرير كتذكير.', '`it.todo(\'handles refunds\')`: a placeholder shown in the report as a reminder.'],
      ),
      version(
        'Vitest 3+: `--project` لتشغيل workspace project معيّن، وفي Vitest 4 الـ browser mode بقى stable (تشغيل الـ tests في Chromium حقيقي عن طريق Playwright provider).',
        'Vitest 3+: `--project` selects a workspace project; in Vitest 4 browser mode became stable (running tests in a real Chromium through the Playwright provider).',
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        'إنك تستخدم `toBe` لمقارنة objects أو arrays فيقع وتفتكر الكود غلط، أو تستخدم `toEqual` في حالة لازم فيها تتأكد إنه نفس الـ reference (مثلاً memoization).',
        'Using `toBe` to compare objects or arrays and thinking the code is wrong when it fails — or using `toEqual` when you actually need the same reference (e.g. memoization).',
      ),
      mistake(
        'test فيه 10 `expect` لـ 10 behaviors مختلفة. أول واحد يقع بيخبي الباقيين وماتعرفش إيه اللي اتكسر فعلاً.',
        'One test with ten `expect`s for ten different behaviors. The first failure hides the rest and you cannot tell what actually broke.',
      ),
      info(
        'أكتر من `expect` في test واحد مش غلط لو كلهم بيوصفوا نفس الـ behavior (مثلاً status والـ body لنفس الـ response).',
        'Several `expect`s in one test are fine if they all describe the same behavior (e.g. status and body of the same response).',
      ),
      best(
        'حط الـ test جنب الملف (`shipping.ts` و `shipping.test.ts`). كده لما تفتح الـ feature تلاقي الـ tests بتاعتها، ولما تمسح الملف تمسح الـ test معاه.',
        'Co-locate tests with the file (`shipping.ts` and `shipping.test.ts`). When you open a feature you find its tests, and deleting the file deletes its test.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`expect([1, 2]).toBe([1, 2])` هيعمل إيه؟', 'What does `expect([1, 2]).toBe([1, 2])` do?'),
      options: [t('يعدّي', 'passes'), t('يقع — references مختلفة', 'fails — different references'), t('syntax error', 'syntax error'), t('يعدّي بـ warning', 'passes with a warning')],
      answer: 1,
      explanation: t('`toBe` بيستخدم `Object.is`؛ اتنين arrays literal دايماً objects مختلفة. استخدم `toEqual`.', '`toBe` uses `Object.is`; two array literals are always different objects. Use `toEqual`.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه الطريقة الصح لاختبار إن function بتعمل throw؟', 'What is the correct way to test that a function throws?'),
      options: [
        'expect(fn(-1)).toThrow()',
        'expect(() => fn(-1)).toThrow()',
        'expect(fn).toThrow(-1)',
        'expect(await fn(-1)).toThrow()',
      ],
      answer: 1,
      explanation: t('لازم `expect` ياخد function يناديها هو عشان يمسك الـ exception.', '`expect` needs a function it can call itself in order to catch the exception.'),
      difficulty: 'beginner',
    },
    {
      q: t('test بيعمل `expect(promise).rejects.toThrow()` من غير `await`. النتيجة؟', 'A test does `expect(promise).rejects.toThrow()` without `await`. What happens?'),
      options: [
        t('بيقع دايماً', 'it always fails'),
        t('ممكن يعدّي حتى لو الـ promise ما اترفضش', 'it can pass even if the promise never rejects'),
        t('Vitest بيعمل await أوتوماتيك', 'Vitest awaits it automatically'),
        t('TypeScript error', 'a TypeScript error'),
      ],
      answer: 1,
      explanation: t('الـ test بيخلص قبل ما الـ assertion تتقيّم، فالنتيجة false positive.', 'The test finishes before the assertion settles — a false positive.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي إعداد بيرجّع كل الـ spies لحالتها الأصلية بعد كل test؟', 'Which setting restores all spies to their original implementation after each test?'),
      options: ['globals: true', 'restoreMocks: true', "environment: 'node'", 'isolate: false'],
      answer: 1,
      explanation: t('`restoreMocks` بيعمل `mockRestore()` لكل الـ spies قبل كل test.', '`restoreMocks` calls `mockRestore()` on all spies before each test.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Tests لـ function حساب الضريبة', 'Tests for a VAT calculator'),
      difficulty: 'beginner',
      requirements: [
        t('عندك `vat(amount, rate = 14)` بترجع المبلغ بعد الضريبة مقرب لقرشين، وبتعمل throw `RangeError` لو المبلغ سالب.', 'You have `vat(amount, rate = 14)` returning the amount including VAT rounded to 2 decimals, throwing `RangeError` for negative amounts.'),
        t('اكتب tests بـ `it.each` لـ 4 حالات على الأقل، و test للـ error.', 'Write `it.each` tests for at least 4 cases plus one test for the error.'),
        t('استخدم `toBeCloseTo` في مكانه.', 'Use `toBeCloseTo` where it belongs.'),
      ],
      hints: [t('`Math.round(x * 100) / 100` للتقريب.', 'Use `Math.round(x * 100) / 100` for rounding.')],
      solution: {
        lang: 'typescript',
        code: `// vat.ts
export function vat(amount: number, rate = 14): number {
  if (amount < 0) throw new RangeError('amount must be >= 0');
  return Math.round(amount * (1 + rate / 100) * 100) / 100;
}

// vat.test.ts
import { describe, it, expect } from 'vitest';
import { vat } from './vat';

describe('vat', () => {
  it.each([
    { amount: 100, rate: 14, expected: 114 },
    { amount: 0, rate: 14, expected: 0 },
    { amount: 99.99, rate: 14, expected: 113.99 },
    { amount: 200, rate: 0, expected: 200 },
  ])('vat($amount, $rate) = $expected', ({ amount, rate, expected }) => {
    expect(vat(amount, rate)).toBeCloseTo(expected, 2);
  });

  it('uses 14% by default', () => {
    expect(vat(50)).toBe(57);
  });

  it('rejects negative amounts', () => {
    expect(() => vat(-1)).toThrow(RangeError);
  });
});`,
      },
      explanation: t(
        'الجدول بيغطي الحالة العادية، الصفر، كسور بتحتاج تقريب، و rate صفر. `toBeCloseTo(x, 2)` بيقارن لحد رقمين عشريين فيحمينا من أخطاء الـ floating point.',
        'The table covers the normal case, zero, fractions that need rounding, and a zero rate. `toBeCloseTo(x, 2)` compares to two decimals, protecting against floating-point error.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين `toBe` و `toEqual` و `toStrictEqual`؟', 'What is the difference between `toBe`, `toEqual` and `toStrictEqual`?'),
      a: t(
        '`toBe` بيستخدم `Object.is` — مناسب للـ primitives أو لما عايز نفس الـ reference. `toEqual` بيعمل deep comparison ويتجاهل الـ properties اللي قيمتها `undefined`. `toStrictEqual` deep برضه بس بيعتبر `{a: undefined}` مختلف عن `{}`، وبيتأكد من الـ prototype/class والـ sparse arrays.',
        '`toBe` uses `Object.is` — right for primitives or when you need the same reference. `toEqual` compares deeply and ignores properties whose value is `undefined`. `toStrictEqual` is also deep but treats `{a: undefined}` as different from `{}` and checks prototype/class and sparse arrays.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('ليه ممكن تختار Vitest بدل Jest في مشروع جديد؟', 'Why might you choose Vitest over Jest for a new project?'),
      a: t(
        'Native ESM و TypeScript من غير transform config، بيعيد استخدام الـ Vite config (aliases، plugins)، watch mode أسرع، API شبه متطابق مع Jest فالـ migration سهلة، وفيه browser mode. Jest لسه منطقي في مشاريع قديمة مبنية عليه أو React Native.',
        'Native ESM and TypeScript without transform config, it reuses the Vite config (aliases, plugins), faster watch mode, an API nearly identical to Jest so migration is easy, and it has a browser mode. Jest still makes sense in existing projects built on it or for React Native.',
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('الـ test ده بيعدّي دايماً حتى لما الكود غلط. ليه؟', 'This test always passes even when the code is wrong. Why?'),
      a: t(
        'لأن مفيش `await` قبل `expect(...).resolves`، فالـ test function بترجع قبل ما الـ assertion يتقيّم. الحل: `async` + `await expect(...)`، أو `return expect(...)`.',
        'Because there is no `await` before `expect(...).resolves`, so the test function returns before the assertion is evaluated. Fix: `async` + `await expect(...)`, or `return expect(...)`.',
      ),
      level: 'junior',
      kind: 'debugging',
      code: { lang: 'typescript', code: `it('loads the user', () => {\n  expect(api.getUser(1)).resolves.toEqual({ id: 1 });\n});` },
    },
  ],
  related: ['testing-intro', 'testing-test-doubles', 'testing-tdd', 'testing-coverage', 'typescript'],
  realWorld: [
    t('مكتبات زي Vue و Vite و Nuxt بتستخدم Vitest للـ test suites بتاعتها.', 'Projects like Vue, Vite and Nuxt use Vitest for their own test suites.'),
    t('Angular CLI من v21 بيستخدم Vitest كـ default test runner للمشاريع الجديدة.', 'Angular CLI v21+ uses Vitest as the default test runner for new projects.'),
    t('أي shared utils package في monorepo (formatters، validators، money helpers) بيتغطى بـ unit tests سريعة بتشتغل في كل PR.', 'Any shared utils package in a monorepo (formatters, validators, money helpers) is covered by fast unit tests running on every PR.'),
  ],
};
export default lesson;
