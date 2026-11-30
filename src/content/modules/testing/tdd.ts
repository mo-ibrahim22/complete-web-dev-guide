import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-tdd',
  title: t('الـ TDD: Test-Driven Development', 'Test-Driven Development (TDD)'),
  summary: t(
    'دورة Red → Green → Refactor خطوة بخطوة على مثال حقيقي، والفرق بين مدرسة Chicago و London، وإمتى الـ TDD بيفيدك وإمتى بيبقى عبء.',
    'The Red → Green → Refactor cycle step by step on a real example, the Chicago vs London schools, and when TDD helps versus when it becomes a burden.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['testing-unit-vitest', 'testing-test-doubles'],
  objectives: [
    t('تطبّق دورة Red → Green → Refactor بخطوات صغيرة', 'Apply the Red → Green → Refactor cycle in small steps'),
    t('تستخدم triangulation و "fake it till you make it" عشان توصل للـ implementation', 'Use triangulation and "fake it till you make it" to drive the implementation'),
    t('تفرّق بين Inside-out (Chicago) و Outside-in (London) TDD', 'Distinguish inside-out (Chicago) and outside-in (London) TDD'),
    t('تعرف إزاي TDD بيأثر على الـ design (dependency injection، functions صغيرة)', 'Understand how TDD shapes design (dependency injection, small functions)'),
    t('تحكم إمتى TDD مناسب وإمتى لأ', 'Judge when TDD fits and when it does not'),
  ],
  sections: [
    sec('what', t('يعني إيه TDD؟', 'What is TDD?'), [
      p(
        "بص، في الطريقة العادية بتكتب الكود الأول وبعدين (لو افتكرت) تكتب tests. الـ **TDD** بيقلب الترتيب: بتكتب test **فاشل** الأول بيوصف سلوك صغير انت عايزه، وبعدين تكتب أقل كود يخلّيه ينجح، وبعدين تنضّف. الفكرة اتنشرت على إيد Kent Beck في كتاب *Test-Driven Development: By Example* (2002).",
        "Normally you write code first and then (if you remember) write tests. **TDD** flips the order: you first write a **failing** test describing a small behavior you want, then write the minimum code to make it pass, then clean up. Kent Beck popularised it in *Test-Driven Development: By Example* (2002).",
      ),
      p(
        "خلي بالك: TDD مش أسلوب **testing** في الأساس، ده أسلوب **design**. الـ test هو أول «عميل» للـ API بتاعك، فبيجبرك تفكر في الـ interface قبل الـ implementation. والـ tests اللي بتطلع منه هي «فايدة جانبية» كبيرة.",
        "Note: TDD is primarily a **design** technique, not a testing technique. The test is the first \"client\" of your API, forcing you to think about the interface before the implementation. The resulting test suite is a large side benefit.",
      ),
      diagram(t(`
        flowchart LR
          R["🔴 Red<br/>اكتب test صغير فاشل"] --> G["🟢 Green<br/>أقل كود يخليه ينجح"]
          G --> F["🔵 Refactor<br/>نضّف الكود والـ test<br/>والكل لسه أخضر"]
          F --> R
      `, `
        flowchart LR
          R["🔴 Red<br/>write a small failing test"] --> G["🟢 Green<br/>minimum code to pass"]
          G --> F["🔵 Refactor<br/>clean code and tests<br/>while staying green"]
          F --> R
      `), t('دورة الـ TDD — كل لفة بتاخد من دقيقة لخمس دقايق', 'The TDD cycle — each loop takes one to five minutes')),
    ]),
    sec('rules', t('القواعد التلاتة والـ cycle بالتفصيل', 'The three laws and the cycle in detail'), [
      p(
        "Robert C. Martin (Uncle Bob) لخّص الـ TDD في تلات قواعد صارمة:",
        "Robert C. Martin (Uncle Bob) summarised TDD as three strict laws:",
      ),
      ol(
        ["متكتبش أي production code إلا عشان تخلّي test فاشل ينجح.", "Do not write production code except to make a failing test pass."],
        ["متكتبش من الـ test أكتر من اللي يكفي إنه يفشل (والـ compile error يعتبر فشل).", "Do not write more of a test than is sufficient to fail (a compile error counts as failing)."],
        ["متكتبش production code أكتر من اللي يكفي إن الـ test الفاشل ينجح.", "Do not write more production code than is sufficient to pass the one failing test."],
      ),
      table(
        [t('المرحلة', 'Phase'), t('هدفك', 'Your goal'), t('ممنوع', 'Not allowed')],
        [t('🔴 Red', '🔴 Red'), t('test واحد بيفشل **للسبب الصح** (assertion مش typo)', 'one test failing **for the right reason** (an assertion, not a typo)'), t('تكتب implementation', 'writing implementation')],
        [t('🟢 Green', '🟢 Green'), t('ترجّع اللون الأخضر بأسرع طريقة، حتى لو "غش"', 'get back to green as fast as possible, even by "cheating"'), t('تعمل refactor أو تضيف features', 'refactoring or adding features')],
        [t('🔵 Refactor', '🔵 Refactor'), t('تشيل التكرار، تحسّن الأسماء، تفصل functions', 'remove duplication, improve names, extract functions'), t('تغيّر السلوك أو تضيف test جديد', 'changing behavior or adding a new test')],
      ),
      tip(
        "شوف الـ test بيفشل بعينك دايماً. لو كتبت test ونجح من أول مرة، يا إما السلوك موجود أصلاً، يا إما الـ test نفسه غلط (مثلاً نسيت `await` أو بتقارن الحاجة بنفسها).",
        "Always watch the test fail. If a new test passes immediately, either the behavior already exists or the test itself is broken (e.g. a missing `await`, or comparing a value to itself).",
      ),
    ]),
    sec('walkthrough', t('مثال كامل خطوة بخطوة: حساب مصاريف الشحن', 'Full walkthrough: a shipping fee calculator'), [
      p(
        "عندنا متجر أونلاين والـ business قال: الشحن جوه القاهرة 50 جنيه، المحافظات التانية 80، ولو الأوردر 1000 جنيه أو أكتر الشحن ببلاش. هنبنيها بالـ TDD.",
        "We run an online store and the business rules are: shipping inside Cairo costs 50 EGP, other governorates 80, and orders of 1000 EGP or more ship free. Let us build it with TDD.",
      ),
      h('لفة 1 — 🔴 أول test', 'Loop 1 — 🔴 the first test'),
      code('typescript', `
        // shipping.test.ts
        import { describe, it, expect } from 'vitest';
        import { shippingFee } from './shipping';

        describe('shippingFee', () => {
          it('charges 50 EGP inside Cairo', () => {
            expect(shippingFee({ city: 'cairo', subtotal: 200 })).toBe(50);
          });
        });
      `, {
        notes: [
          [3, 'الـ import ده هيفشل لأن الملف مش موجود — ده أول Red مقبول.', 'This import fails because the file does not exist yet — an acceptable first Red.'],
          [7, 'إحنا بنصمّم الـ API هنا: object فيه `city` و `subtotal`.', 'We are designing the API here: an object with `city` and `subtotal`.'],
        ],
        output: `FAIL  shipping.test.ts
Error: Failed to resolve import "./shipping"`,
      }),
      h('🟢 أقل كود ممكن ("Fake it")', '🟢 Minimum code ("Fake it")'),
      code('typescript', `
        // shipping.ts
        export function shippingFee(_order: { city: string; subtotal: number }): number {
          return 50;
        }
      `, {
        notes: [[3, 'أيوه، hard-coded. ده مقصود: الـ test التالي هو اللي هيجبرنا نعمم.', 'Yes, hard-coded. This is intentional: the next test will force us to generalise.']],
        output: '✓ shippingFee > charges 50 EGP inside Cairo',
      }),
      h('لفة 2 — Triangulation', 'Loop 2 — Triangulation'),
      p(
        "الـ **triangulation** معناها إنك تضيف مثال تاني بيكسر الـ implementation المزيفة فيجبرك تكتب المنطق الحقيقي.",
        "**Triangulation** means adding a second example that breaks the fake implementation, forcing you to write the real logic.",
      ),
      code('typescript', `
        it('charges 80 EGP outside Cairo', () => {
          expect(shippingFee({ city: 'alexandria', subtotal: 200 })).toBe(80);
        });

        // shipping.ts — Green
        export function shippingFee(order: { city: string; subtotal: number }): number {
          return order.city === 'cairo' ? 50 : 80;
        }
      `, { output: `✓ charges 50 EGP inside Cairo
✓ charges 80 EGP outside Cairo` }),
      h('لفة 3 — الحدود (boundary)', 'Loop 3 — the boundary'),
      code('typescript', `
        it.each([
          { subtotal: 999, expected: 50 },
          { subtotal: 1000, expected: 0 },
          { subtotal: 2500, expected: 0 },
        ])('subtotal $subtotal in Cairo -> $expected', ({ subtotal, expected }) => {
          expect(shippingFee({ city: 'cairo', subtotal })).toBe(expected);
        });
      `, {
        notes: [[2, '999 و 1000 بالظبط — الـ off-by-one بيستخبى هنا (`>` ولا `>=`).', '999 and exactly 1000 — off-by-one bugs hide here (`>` vs `>=`).']],
        output: `✗ subtotal 1000 in Cairo -> 0
  expected 50 to be 0`,
      }),
      h('🟢 ثم 🔵 Refactor', '🟢 then 🔵 Refactor'),
      code('typescript', `
        // shipping.ts — after refactor
        const FREE_SHIPPING_THRESHOLD = 1000;
        const RATES: Record<string, number> = { cairo: 50 };
        const DEFAULT_RATE = 80;

        export interface Order { city: string; subtotal: number }

        export function shippingFee({ city, subtotal }: Order): number {
          if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
          return RATES[city.toLowerCase()] ?? DEFAULT_RATE;
        }
      `, {
        notes: [
          [2, 'الـ magic numbers بقت constants بأسماء — refactor من غير تغيير سلوك.', 'Magic numbers became named constants — a refactor with no behavior change.'],
          [10, 'الـ lookup table بيخلي إضافة الجيزة مثلاً سطر واحد. `toLowerCase` ده سلوك جديد؟ لو أيوه، كان لازم test الأول!', 'The lookup table makes adding Giza a one-liner. Is `toLowerCase` new behavior? If so, it needed a test first!'],
        ],
        output: `✓ 5 tests passed`,
      }),
      warn(
        "السطر بتاع `toLowerCase` مثال على غلطة شائعة: دسّيت سلوك جديد وانت في مرحلة الـ refactor. الصح: ترجع Red بـ test زي `city: 'Cairo'` وبعدين تضيفه.",
        "The `toLowerCase` line illustrates a common slip: sneaking new behavior in during refactor. The correct move: go back to Red with a test like `city: 'Cairo'`, then add it.",
      ),
    ]),
    sec('strategies', t('استراتيجيات الوصول للـ Green', 'Strategies for getting to green'), [
      table(
        [t('الاستراتيجية', 'Strategy'), t('إمتى', 'When'), t('الفكرة', 'Idea')],
        ['Fake it', t('مش متأكد من الحل', 'unsure of the solution'), t('رجّع constant وسيب الـ tests الجاية تعمم', 'return a constant and let later tests generalise')],
        ['Triangulate', t('الحل مش واضح ومحتاج أمثلة', 'the abstraction is unclear'), t('ضيف مثال تاني مختلف يجبرك تعمم', 'add a second differing example to force generalisation')],
        ['Obvious implementation', t('الحل بسيط وواضح', 'the solution is simple and obvious'), t('اكتبه على طول — ولو فشل ارجع لخطوات أصغر', 'type it directly — if it fails, drop back to smaller steps')],
      ),
      p(
        "Kent Beck بيسميها «gears»: لما تكون واثق بتمشي بخطوات كبيرة (obvious implementation)، ولما تتلخبط بتنزّل الـ gear لخطوات صغيرة جداً. المهارة الحقيقية هي إنك تعرف تغيّر حجم الخطوة.",
        "Kent Beck calls these \"gears\": when confident you take large steps (obvious implementation); when confused you shift down to tiny steps. The real skill is adjusting step size.",
      ),
      info(
        "قايمة الـ tests (test list): قبل ما تبدأ اكتب في كومنت أو ورقة كل الحالات اللي جت في بالك (القاهرة، محافظة تانية، 1000 بالظبط، city فاضية...). بتشيل منها واحدة واحدة، وأي فكرة جديدة بتضيفها للقايمة بدل ما تتشتت.",
        "Keep a test list: before starting, jot down every case you can think of (Cairo, other governorate, exactly 1000, empty city...). Take them one at a time; new ideas go on the list instead of derailing you.",
      ),
    ]),
    sec('schools', t('مدرستين: Chicago (Inside-out) و London (Outside-in)', 'Two schools: Chicago (inside-out) and London (outside-in)'), [
      p(
        "**Chicago / Classicist**: بتبدأ من الـ domain logic الصغير جوه (زي `shippingFee`) وتطلع لبره. بتستخدم objects حقيقية وتقلل الـ mocks، وبتعمل assertions على الـ state/output. **London / Mockist** (كتاب *Growing Object-Oriented Software, Guided by Tests*): بتبدأ من بره — من acceptance test للـ feature كلها — وتنزل لجوه، وبتعمل mock للـ collaborators اللي لسه ما اتكتبوش عشان تكتشف الـ interfaces بتاعتهم.",
        "**Chicago / Classicist**: start from small inner domain logic (like `shippingFee`) and work outward. Use real objects, minimise mocks, assert on state/output. **London / Mockist** (from *Growing Object-Oriented Software, Guided by Tests*): start from the outside — an acceptance test for the whole feature — and work inward, mocking collaborators that do not exist yet to discover their interfaces.",
      ),
      diagram(t(`
        flowchart TB
          subgraph L["London: Outside-in"]
            A1["Acceptance test فاشل<br/>POST /orders"] --> A2["Controller test<br/>mock للـ OrderService"]
            A2 --> A3["OrderService test<br/>mock للـ Repository و Shipping"]
            A3 --> A4["shippingFee unit test"]
          end
          subgraph C["Chicago: Inside-out"]
            B1["shippingFee"] --> B2["OrderService بـ objects حقيقية"]
            B2 --> B3["Controller"]
            B3 --> B4["Integration test"]
          end
      `, `
        flowchart TB
          subgraph L["London: outside-in"]
            A1["Failing acceptance test<br/>POST /orders"] --> A2["Controller test<br/>mocks OrderService"]
            A2 --> A3["OrderService test<br/>mocks Repository and Shipping"]
            A3 --> A4["shippingFee unit test"]
          end
          subgraph C["Chicago: inside-out"]
            B1["shippingFee"] --> B2["OrderService with real objects"]
            B2 --> B3["Controller"]
            B3 --> B4["Integration test"]
          end
      `)),
      table(
        [t('', ''), 'Chicago', 'London'],
        [t('نقطة البداية', 'Starting point'), t('الـ domain من جوه', 'inner domain'), t('الـ feature من بره', 'outer feature')],
        [t('الـ doubles', 'Doubles'), t('قليلة، fakes غالباً', 'few, mostly fakes'), t('mocks كتير للـ collaborators', 'many mocks for collaborators')],
        [t('الـ verification', 'Verification'), 'state', 'behavior / interactions'],
        [t('الميزة', 'Strength'), t('tests مقاومة للـ refactor', 'tests resilient to refactoring'), t('بتكتشف الـ interfaces بدري، ما بتبنيش حاجة مش محتاجها', 'discovers interfaces early, avoids building unused code')],
        [t('العيب', 'Weakness'), t('ممكن تبني domain مش متوافق مع الـ UI/API', 'may build a domain that does not fit the UI/API'), t('tests مربوطة بالـ implementation', 'tests coupled to implementation')],
      ),
      best(
        "في الواقع أغلب الفرق بتخلط الاتنين: acceptance test واحد من بره (Outside-in) كـ «north star»، وجوه بتشتغل Chicago style بـ fakes للـ boundaries بس (DB، HTTP، الوقت). ده اسمه أحياناً Double-loop TDD.",
        "In practice most teams blend them: one outside-in acceptance test as a \"north star\", and Chicago style inside with fakes only at boundaries (DB, HTTP, time). This is sometimes called double-loop TDD.",
      ),
    ]),
    sec('design', t('إزاي TDD بيحسّن الـ design', 'How TDD improves design'), [
      p(
        "لو لقيت الـ test صعب يتكتب، ده feedback عن الـ design مش عن الـ testing. أمثلة:",
        "If a test is hard to write, that is feedback about the design, not about testing. Examples:",
      ),
      ul(
        ["محتاج تعمل mock لـ 6 حاجات؟ الـ class بتعمل حاجات كتير — اكسرها (Single Responsibility).", "Need to mock six things? The class does too much — split it (Single Responsibility)."],
        ["مش عارف تتحكم في الوقت؟ ادخّل `clock` كـ dependency بدل `new Date()` جوه الكود.", "Cannot control time? Inject a `clock` dependency instead of calling `new Date()` inside."],
        ["الـ function بتقرا من `process.env` جوه؟ ابعت الـ config كـ parameter.", "Function reads `process.env` internally? Pass config as a parameter."],
      ),
      code('typescript', `
        // ❌ hard to test: hidden dependency on the clock
        export function isHappyHour(): boolean {
          const hour = new Date().getHours();
          return hour >= 17 && hour < 19;
        }

        // ✅ TDD pushes you here: the dependency is explicit
        export function isHappyHour(now: Date = new Date()): boolean {
          const hour = now.getHours();
          return hour >= 17 && hour < 19;
        }

        // test
        expect(isHappyHour(new Date('2026-01-01T17:30:00'))).toBe(true);
        expect(isHappyHour(new Date('2026-01-01T19:00:00'))).toBe(false);
      `, {
        notes: [[9, 'default parameter: الكود الحقيقي مش بيتغير، والـ test بيبعت وقت ثابت.', 'Default parameter: production callers are unchanged, the test passes a fixed time.']],
        output: `✓ true
✓ false`,
      }),
      p(
        "شوف [[testing-test-doubles]] للتفاصيل عن الـ dependency injection والـ fakes، و [[se-principles]] للـ SOLID.",
        "See [[testing-test-doubles]] for details on dependency injection and fakes, and [[se-principles]] for SOLID.",
      ),
    ]),
    sec('when', t('إمتى تستخدم TDD وإمتى لأ', 'When to use TDD and when not to'), [
      table(
        [t('مناسب جداً', 'Great fit'), t('مش مناسب / مكلف', 'Poor fit / costly')],
        [t('business logic واضح القواعد (تسعير، ضرايب، صلاحيات)', 'rule-heavy business logic (pricing, tax, permissions)'), t('prototype أو spike بتستكشف فيه فكرة هترميها', 'a throwaway prototype or exploratory spike')],
        [t('bug fix: اكتب test بيعيد إنتاج الـ bug الأول', 'bug fixes: write a test reproducing the bug first'), t('UI بصري بيتغير كل يوم (ألوان، layout)', 'visual UI that changes daily (colours, layout)')],
        [t('parsers، validators، state machines', 'parsers, validators, state machines'), t('glue code رفيع بيوصل libraries ببعض', 'thin glue code wiring libraries together')],
        [t('refactor لكود legacy (characterization tests)', 'refactoring legacy code (characterization tests)'), t('لما مش فاهم المشكلة أصلاً — اعمل spike الأول', 'when you do not yet understand the problem — spike first')],
      ),
      tip(
        "حتى لو مش بتعمل TDD طول الوقت، اعمله دايماً في الـ bug fixes: test أحمر بيثبت الـ bug ← fix ← أخضر. كده الـ bug مش هيرجع تاني (regression test).",
        "Even if you do not practise TDD all the time, always do it for bug fixes: a red test proving the bug → fix → green. That bug can never silently return (regression test).",
      ),
      info(
        "**BDD** (Behavior-Driven Development) هو امتداد للـ TDD بيركز على لغة الـ business: Given / When / Then. أدوات زي Cucumber بتخلي الـ PO يكتب scenarios، بس حتى من غيرها ممكن تسمّي الـ tests بنفس الأسلوب.",
        "**BDD** (Behavior-Driven Development) extends TDD with business language: Given / When / Then. Tools like Cucumber let product owners write scenarios, but you can name tests that way even without them.",
      ),
    ]),
    sec('mistakes', t('أخطاء شائعة', 'Common mistakes'), [
      mistake(
        "خطوات كبيرة: تكتب 5 tests مرة واحدة وبعدين ساعة implementation. كده ضيّعت الـ feedback السريع اللي هو أصلاً فايدة الـ TDD.",
        "Big steps: writing five tests at once followed by an hour of implementation. That throws away the fast feedback that is the point of TDD.",
      ),
      mistake(
        "تنسى الـ Refactor. Red → Green → Red → Green... بيطلّع كود شغال بس مكرر ومش مقروء. الـ refactor مش optional.",
        "Skipping Refactor. Red → Green → Red → Green... yields working but duplicated, unreadable code. Refactor is not optional.",
      ),
      mistake(
        "تختبر الـ private methods أو الـ implementation details عشان «تمشي بالـ TDD». اختبر من الـ public API، والـ privates بتطلع من الـ refactor.",
        "Testing private methods or implementation details \"to follow TDD\". Test through the public API; private helpers emerge from refactoring.",
      ),
      best(
        "خلي الـ suite سريعة (ثواني) وشغّلها في watch mode (`vitest` من غير `run`). لو كل لفة بتستنى 30 ثانية مش هتكمل TDD.",
        "Keep the suite fast (seconds) and run it in watch mode (`vitest` without `run`). If each loop waits 30 seconds you will abandon TDD.",
      ),
      best(
        "اعمل commit بعد كل Green أو Refactor ناجح. لو اتلخبطت ترجع لآخر حالة خضرا بسهولة.",
        "Commit after each successful Green or Refactor. If you get lost you can return to the last green state easily.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه ترتيب دورة الـ TDD؟', 'What is the order of the TDD cycle?'),
      options: ['Green → Red → Refactor', 'Red → Green → Refactor', 'Refactor → Red → Green', 'Red → Refactor → Green'],
      answer: 1,
      explanation: t('بتكتب test فاشل (Red)، تخليه ينجح بأقل كود (Green)، وبعدين تنضّف (Refactor).', 'Write a failing test (Red), make it pass with minimal code (Green), then clean up (Refactor).'),
      difficulty: 'beginner',
    },
    {
      q: t('كتبت test جديد ونجح من أول مرة من غير ما تغيّر كود. تعمل إيه؟', 'You write a new test and it passes immediately without code changes. What should you do?'),
      options: [
        t('تكمل عادي', 'Carry on'),
        t('تتأكد إن الـ test ممكن يفشل فعلاً (تكسر الكود مؤقتاً) أو إن السلوك موجود أصلاً', 'Verify the test can actually fail (break the code temporarily) or that the behavior already exists'),
        t('تمسح الـ test', 'Delete the test'),
        t('تعمل refactor على طول', 'Refactor immediately'),
      ],
      answer: 1,
      explanation: t('test عمره ما فشل ممكن يكون مش بيختبر حاجة (assertion غلط، `await` ناقص).', 'A test that has never failed may test nothing (wrong assertion, missing `await`).'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ triangulation معناها:', 'Triangulation means:'),
      options: [
        t('تكتب 3 tests لكل function', 'Writing three tests per function'),
        t('تضيف مثال تاني مختلف يجبر الـ implementation المزيفة إنها تتعمم', 'Adding a second differing example that forces a fake implementation to generalise'),
        t('تختبر على 3 browsers', 'Testing on three browsers'),
        t('تعمل mock لـ 3 dependencies', 'Mocking three dependencies'),
      ],
      answer: 1,
      explanation: t('مثال واحد ممكن يتحل بـ constant؛ التاني بيجبرك تكتب المنطق الحقيقي.', 'One example can be satisfied by a constant; a second forces the real logic.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي مدرسة بتبدأ من acceptance test وتعمل mock للـ collaborators اللي لسه مش موجودين؟', 'Which school starts from an acceptance test and mocks collaborators that do not exist yet?'),
      options: ['Chicago / Classicist', 'London / Mockist', 'Detroit', 'BDD'],
      answer: 1,
      explanation: t('London (Outside-in) بتكتشف الـ interfaces من خلال الـ mocks. (Detroit اسم تاني لـ Chicago.)', 'London (outside-in) discovers interfaces through mocks. (Detroit is another name for Chicago.)'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Password strength بالـ TDD', 'Password strength with TDD'),
      difficulty: 'intermediate',
      requirements: [
        t('اكتب `passwordErrors(pw: string): string[]` بالـ TDD، test واحد في كل مرة.', 'Write `passwordErrors(pw: string): string[]` with TDD, one test at a time.'),
        t('القواعد: 8 حروف على الأقل (`too-short`)، فيه رقم (`no-digit`)، فيه حرف capital (`no-uppercase`).', 'Rules: at least 8 chars (`too-short`), contains a digit (`no-digit`), contains an uppercase letter (`no-uppercase`).'),
        t('password سليم بيرجع array فاضي.', 'A valid password returns an empty array.'),
      ],
      hints: [
        t('ابدأ بالحالة السليمة: `passwordErrors("Abcdefg1")` → `[]`. الـ fake: `return []`.', 'Start with the valid case: `passwordErrors("Abcdefg1")` → `[]`. The fake: `return []`.'),
        t('كل قاعدة = لفة Red/Green منفصلة.', 'Each rule = a separate Red/Green loop.'),
      ],
      expected: t('4+ tests خضرا، والـ implementation فيها list من القواعد بعد الـ refactor.', '4+ green tests, and after refactoring the implementation is a list of rules.'),
      solution: {
        lang: 'typescript',
        code: `// password.test.ts
import { describe, it, expect } from 'vitest';
import { passwordErrors } from './password';

describe('passwordErrors', () => {
  it('accepts a valid password', () => {
    expect(passwordErrors('Abcdefg1')).toEqual([]);
  });
  it('rejects short passwords', () => {
    expect(passwordErrors('Ab1')).toContain('too-short');
  });
  it('requires a digit', () => {
    expect(passwordErrors('Abcdefgh')).toEqual(['no-digit']);
  });
  it('requires an uppercase letter', () => {
    expect(passwordErrors('abcdefg1')).toEqual(['no-uppercase']);
  });
  it('reports every failing rule', () => {
    expect(passwordErrors('abc')).toEqual(['too-short', 'no-digit', 'no-uppercase']);
  });
});

// password.ts (after refactor)
const rules: Array<[string, (pw: string) => boolean]> = [
  ['too-short', (pw) => pw.length >= 8],
  ['no-digit', (pw) => /\\d/.test(pw)],
  ['no-uppercase', (pw) => /[A-Z]/.test(pw)],
];

export function passwordErrors(pw: string): string[] {
  return rules.filter(([, ok]) => !ok(pw)).map(([code]) => code);
}`,
      },
      explanation: t(
        'كل قاعدة دخلت بـ test أحمر. بعد التالتة لاحظنا تكرار `if (...) errors.push(...)` فعملنا refactor لـ array من القواعد — إضافة قاعدة جديدة بقت سطر.',
        'Each rule arrived via a red test. After the third we noticed repeated `if (...) errors.push(...)` and refactored into a rules array — a new rule is now one line.',
      ),
    },
    {
      title: t('Bug fix بالـ TDD', 'A TDD bug fix'),
      difficulty: 'beginner',
      requirements: [
        t('عميل اشتكى إن أوردر بـ 1000 جنيه بالظبط اتحسب عليه شحن. الكود فيه `subtotal > 1000`.', 'A customer complains that an order of exactly 1000 EGP was charged shipping. The code has `subtotal > 1000`.'),
        t('اكتب الـ test اللي بيعيد الـ bug، شوفه أحمر، وبعدين صلّح.', 'Write the test that reproduces the bug, see it red, then fix.'),
      ],
      solution: {
        lang: 'typescript',
        code: `it('ships free at exactly the threshold (regression #482)', () => {
  expect(shippingFee({ city: 'giza', subtotal: 1000 })).toBe(0);
});
// RED: expected 80 to be 0

// fix in shipping.ts
if (subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
// GREEN`,
      },
      explanation: t(
        'رقم الـ ticket في اسم الـ test بيوضح ليه الـ test موجود. الـ test ده هيمنع أي حد يرجّع `>` تاني.',
        'The ticket number in the test name explains why the test exists. It will stop anyone from reverting to `>`.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح TDD وقولّي إيه فايدته الحقيقية.', 'Explain TDD and its real benefit.'),
      a: t(
        'دورة Red/Green/Refactor بخطوات صغيرة. الفايدة الأهم مش الـ coverage، دي الـ design: الـ test أول مستخدم للـ API فبيكشف الـ coupling والـ dependencies المخفية بدري. وكمان feedback loop سريع جداً وثقة في الـ refactor، وكل الكود اللي اتكتب مطلوب فعلاً.',
        'A Red/Green/Refactor cycle in small steps. The main benefit is not coverage but design: the test is the first consumer of the API, exposing coupling and hidden dependencies early. It also gives a very fast feedback loop, refactoring confidence, and ensures all written code is actually needed.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('TDD بيبطّأ الفريق؟', 'Does TDD slow the team down?')],
    },
    {
      q: t('إيه الفرق بين London و Chicago TDD؟ وانت بتفضّل إيه؟', 'What is the difference between London and Chicago TDD, and which do you prefer?'),
      a: t(
        'Chicago بيبدأ من جوه بـ objects حقيقية و state verification، فالـ tests بتقاوم الـ refactor. London بيبدأ من بره بـ acceptance test و mocks للـ collaborators، فبيكتشف الـ interfaces بس الـ tests بتتربط بالـ implementation. إجابة ناضجة: double-loop — acceptance test من بره، و Chicago جوه، و mocks عند الـ boundaries بس.',
        'Chicago starts inside with real objects and state verification, so tests survive refactoring. London starts outside with an acceptance test and mocked collaborators, discovering interfaces but coupling tests to implementation. A mature answer: double-loop — an outside acceptance test, Chicago style inside, mocks only at boundaries.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('عندك legacy code مفيهوش ولا test ومحتاج تعدّل فيه. تعمل إيه؟', 'You must change legacy code with zero tests. What do you do?'),
      a: t(
        'أكتب characterization tests الأول: tests بتسجّل السلوك الحالي زي ما هو (حتى لو غلط) عشان أعرف لو كسرت حاجة. بعدين أدوّر على seam (مكان أقدر أحقن فيه dependency) وأعمل refactor صغير، وبعدين أكمّل التعديل بالـ TDD. ده من كتاب Michael Feathers *Working Effectively with Legacy Code*.',
        'First write characterization tests that pin current behavior as-is (even if wrong) so I know if I break something. Then find a seam (a place to inject a dependency), make a small refactor, and continue the change with TDD. This comes from Michael Feathers\' *Working Effectively with Legacy Code*.',
      ),
      level: 'advanced',
      kind: 'scenario',
    },
  ],
  related: ['testing-unit-vitest', 'testing-test-doubles', 'testing-coverage', 'se-principles', 'patterns'],
  realWorld: [
    t('شركات الـ fintech بتكتب قواعد الحسابات (فوايد، عمولات) بالـ TDD لأن غلطة قرش واحد بتتكرر ملايين المرات.', 'Fintech companies write calculation rules (interest, fees) with TDD because a one-cent error repeats millions of times.'),
    t('أغلب الفرق بتطلب «failing test first» في أي PR بيصلّح bug.', 'Many teams require a "failing test first" in every bug-fix PR.'),
    t('الـ Katas (FizzBuzz، Bowling Game، Roman Numerals) طريقة مشهورة للتدريب على الـ TDD.', 'Katas (FizzBuzz, Bowling Game, Roman Numerals) are a popular way to practise TDD.'),
  ],
};
export default lesson;
