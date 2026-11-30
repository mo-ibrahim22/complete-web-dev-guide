import { t, p, h, ul, code, diagram, table, tip, info, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-intro',
  title: t('ليه بنكتب Tests؟ وأنواعها والـ Testing Pyramid', 'Why We Test: Test Types and the Testing Pyramid'),
  summary: t(
    'الـ tests هي شبكة الأمان اللي بتخليك تعدّل في الكود من غير خوف. هنفهم الفرق بين unit و integration و component و e2e، وإزاي نوزّعهم بالـ Testing Pyramid.',
    'Tests are the safety net that lets you change code without fear. Learn the difference between unit, integration, component and e2e tests, and how to balance them with the Testing Pyramid.',
  ),
  difficulty: 'beginner',
  minutes: 16,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['js-basics'],
  objectives: [
    t('تشرح المشاكل اللي الـ automated tests بتحلها وتكلفتها', 'Explain which problems automated tests solve and what they cost'),
    t('تفرّق بين unit و integration و component و e2e tests بأمثلة', 'Distinguish unit, integration, component and e2e tests with examples'),
    t('ترسم الـ Testing Pyramid وتعرف بدائلها (Testing Trophy)', 'Draw the Testing Pyramid and know its alternatives (the Testing Trophy)'),
    t('تكتب test بالشكل الصح: Arrange / Act / Assert', 'Write a well-shaped test: Arrange / Act / Assert'),
    t('تختار الأداة المناسبة لكل stack (Vitest، TestBed، Pest، Playwright...)', 'Pick the right tool per stack (Vitest, TestBed, Pest, Playwright...)'),
  ],
  sections: [
    sec('why', t('ليه نكتب tests أصلاً؟', 'Why write tests at all?'), [
      p(
        'تخيل إنك شغال على تطبيق delivery وطلبوا منك تعدّل حساب الخصم. بتعدّل سطر واحد، وبتجرب يدوي طلب واحد، وكله تمام. بعد يومين الـ support بيقولك إن الطلبات اللي فيها كوبون + توصيل مجاني بقت بتتحسب بالسالب. المشكلة مش إنك مبرمج وحش — المشكلة إن مفيش حاجة بتراجع كل الحالات القديمة أوتوماتيك كل مرة تعدّل.',
        'Imagine you work on a delivery app and you are asked to change how discounts are calculated. You change one line, try one order by hand, and everything looks fine. Two days later support reports that orders with a coupon plus free delivery now produce negative totals. The problem is not that you are a bad developer — it is that nothing re-checks every old case automatically each time you change something.',
      ),
      p(
        'الـ automated test هو كود بيشغّل كود تاني ويتأكد إن النتيجة هي المتوقعة. قيمته الحقيقية مش إنه "بيلاقي bugs" النهارده، قيمته إنه بيمنع الـ **regressions** بكرة: أي حاجة كانت شغالة وبقت مش شغالة بعد تعديل.',
        'An automated test is code that runs other code and checks that the result is what you expect. Its real value is not "finding bugs" today, but preventing **regressions** tomorrow: things that used to work and break after a change.',
      ),
      ul(
        ['**ثقة في الـ refactoring**: تقدر تنضّف الكود وأنت عارف إن الـ behavior ما اتغيرش.', '**Refactoring confidence**: you can clean up code knowing behavior has not changed.'],
        ['**Documentation حية**: الـ test بيقول الكود المفروض يعمل إيه بأمثلة بتتشغل فعلاً.', '**Living documentation**: tests describe what the code should do with examples that actually run.'],
        ['**Feedback سريع**: تعرف إنك كسرت حاجة في ثواني بدل ما تعرف من العميل.', '**Fast feedback**: you learn you broke something in seconds, not from a customer.'],
        ['**تصميم أحسن**: الكود اللي صعب تختبره غالباً coupled زيادة عن اللزوم.', '**Better design**: code that is hard to test is usually too tightly coupled.'],
        ['**CI/CD**: مفيش deploy أوتوماتيك آمن من غير tests بتمنع الـ merge لو فشلت.', '**CI/CD**: there is no safe automatic deployment without tests that block a merge when they fail.'],
      ),
      info(
        'الـ tests ليها تكلفة: وقت كتابة، وقت تشغيل، وصيانة لما الكود يتغير. الهدف مش "أكبر عدد tests" — الهدف أكبر ثقة بأقل تكلفة. ده اللي هنتعلم نوازنه طول الـ module.',
        'Tests have a cost: time to write, time to run, and maintenance when code changes. The goal is not "the most tests" — it is the most confidence for the least cost. Balancing that is what this module is about.',
      ),
    ]),
    sec('types', t('أنواع الـ tests', 'Types of tests'), [
      p(
        'التقسيم الأساسي بيبقى على حسب **حجم الجزء اللي بتختبره** (scope) وهل بتستخدم dependencies حقيقية ولا بدائل.',
        'The main classification is by **how much of the system a test exercises** (its scope) and whether it uses real dependencies or replacements.',
      ),
      h('Unit test', 'Unit test'),
      p(
        'بيختبر وحدة صغيرة لوحدها — function أو class — من غير database ولا network. سريع جداً (milliseconds)، وبيقولك بالظبط فين المشكلة.',
        'Tests a small unit in isolation — a function or a class — with no database or network. Very fast (milliseconds), and it pinpoints exactly where a failure is.',
      ),
      code('typescript', `
        // cart.ts
        export function cartTotal(items: { price: number; qty: number }[], discountPct = 0) {
          const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
          return Math.max(0, Math.round(subtotal * (1 - discountPct / 100)));
        }

        // cart.test.ts
        import { describe, it, expect } from 'vitest';
        import { cartTotal } from './cart';

        describe('cartTotal', () => {
          it('sums price * qty and applies the discount', () => {
            expect(cartTotal([{ price: 100, qty: 2 }, { price: 50, qty: 1 }], 10)).toBe(225);
          });
          it('never returns a negative total', () => {
            expect(cartTotal([{ price: 100, qty: 1 }], 150)).toBe(0);
          });
        });
      `, {
        notes: [
          [4, 'الـ `Math.max(0, ...)` ده بالظبط الـ rule اللي كان هيمنع bug الـ total بالسالب.', 'This `Math.max(0, ...)` is exactly the rule that would have prevented the negative-total bug.'],
          [14, 'كل `it` بيختبر behavior واحد واسمه بيوصفه بلغة البيزنس.', 'Each `it` checks one behavior, and its name describes it in business language.'],
        ],
        output: `
          ✓ cartTotal > sums price * qty and applies the discount
          ✓ cartTotal > never returns a negative total
          Test Files  1 passed (1)
          Tests       2 passed (2)
        `,
      }),
      h('Integration test', 'Integration test'),
      p(
        'بيختبر إن أكتر من جزء بيشتغلوا مع بعض صح: route + controller + service + database حقيقية (غالباً test database)، أو repository مع Postgres فعلي. أبطأ شوية بس بيمسك bugs الـ unit tests مش هتشوفها (SQL غلط، mapping غلط، config ناقص).',
        'Tests that several parts work together correctly: route + controller + service + a real (usually test) database, or a repository against an actual Postgres. Somewhat slower, but it catches bugs unit tests cannot see (wrong SQL, wrong mapping, missing config).',
      ),
      h('Component test', 'Component test'),
      p(
        'في الـ frontend: بتعمل render لـ component واحد (أو شجرة صغيرة) في DOM وهمي (jsdom) أو browser حقيقي، وتتعامل معاه زي اليوزر: تكتب، تدوس، وتتأكد من اللي ظهر. ده اللي بتعمله React Testing Library و Angular TestBed.',
        'On the frontend: you render a single component (or a small tree) in a simulated DOM (jsdom) or a real browser and interact with it like a user: type, click, and assert on what appears. This is what React Testing Library and Angular TestBed do.',
      ),
      h('End-to-end (e2e) test', 'End-to-end (e2e) test'),
      p(
        'بيشغّل التطبيق كله زي ما هو في الحقيقة — frontend + backend + database — ويتحكم في browser حقيقي (Playwright). بيدّيك أعلى ثقة إن الـ flow شغال (login → إضافة للسلة → checkout)، بس هو الأبطأ والأكتر عرضة للـ flakiness.',
        'Runs the whole application as it really is — frontend + backend + database — and drives a real browser (Playwright). It gives the highest confidence that a flow works (login → add to cart → checkout), but it is the slowest and the most prone to flakiness.',
      ),
      table(
        [t('النوع', 'Type'), t('بيختبر إيه', 'What it covers'), t('السرعة', 'Speed'), t('الثقة', 'Confidence'), t('أدوات', 'Tools')],
        ['Unit', t('function / class لوحدها', 'one function / class in isolation'), t('ms', 'ms'), t('في المنطق بس', 'logic only'), 'Vitest, Jest, node:test, Pest, PHPUnit'],
        ['Integration', t('أجزاء مع بعض + DB/HTTP', 'parts together + DB/HTTP'), t('100ms – ثواني', '100ms – seconds'), t('عالية في الـ wiring', 'high for wiring'), 'supertest, Laravel feature tests, Testcontainers'],
        ['Component', t('UI component + DOM', 'UI component + DOM'), t('10–200ms', '10–200ms'), t('عالية للـ UI', 'high for UI'), 'Testing Library, TestBed, Vitest browser mode'],
        ['E2E', t('التطبيق كله في browser', 'whole app in a browser'), t('ثواني لكل test', 'seconds per test'), t('الأعلى', 'highest'), 'Playwright, Cypress'],
      ),
    ]),
    sec('pyramid', t('الـ Testing Pyramid', 'The Testing Pyramid'), [
      p(
        'الـ Testing Pyramid (من Mike Cohn) بتقول: اكتب **كتير** unit tests لأنها رخيصة وسريعة، و**أقل** integration tests، و**شوية** e2e tests للـ flows المهمة بس. كل ما تطلع لفوق: الـ test أبطأ وأغلى في الصيانة بس بيدّي ثقة أكبر لكل test.',
        'The Testing Pyramid (from Mike Cohn) says: write **many** unit tests because they are cheap and fast, **fewer** integration tests, and **a few** e2e tests for critical flows only. The higher you go, the slower and more expensive to maintain each test is — but each one gives more confidence.',
      ),
      diagram(t(`
        flowchart TB
          E2E["E2E — قليل جداً<br/>Playwright: login، checkout"]
          INT["Integration — عدد متوسط<br/>API + DB، supertest، Laravel feature tests"]
          UNIT["Unit — كتير<br/>functions، services، pipes، validators"]
          E2E --> INT --> UNIT
          style E2E fill:#fca5a5,color:#111
          style INT fill:#fcd34d,color:#111
          style UNIT fill:#86efac,color:#111
      `, `
        flowchart TB
          E2E["E2E — very few<br/>Playwright: login, checkout"]
          INT["Integration — a moderate number<br/>API + DB, supertest, Laravel feature tests"]
          UNIT["Unit — many<br/>functions, services, pipes, validators"]
          E2E --> INT --> UNIT
          style E2E fill:#fca5a5,color:#111
          style INT fill:#fcd34d,color:#111
          style UNIT fill:#86efac,color:#111
      `), t('كل ما تطلع لفوق: أبطأ، أغلى، وثقة أكبر لكل test. كل ما تنزل: أسرع، أرخص، وأدق في تحديد مكان الـ bug.', 'Going up: slower, costlier, more confidence per test. Going down: faster, cheaper, more precise at locating a bug.')),
      h('الـ Testing Trophy وشكل "الآيس كريم" الغلط', 'The Testing Trophy and the "ice-cream cone" anti-pattern'),
      p(
        'Kent C. Dodds اقترح الـ **Testing Trophy** للـ frontend: static analysis (TypeScript + ESLint) في القاعدة، وأكبر جزء integration/component tests، لأن الـ component tests الحديثة رخيصة وبتختبر اللي اليوزر بيشوفه فعلاً. الاتنين متفقين على حاجة واحدة: **e2e قليل**. الشكل الغلط هو "الآيس كريم": e2e ويدوي كتير جداً وunit قليل — suite بطيئة وبتقع من غير سبب واضح.',
        'Kent C. Dodds proposed the **Testing Trophy** for frontend: static analysis (TypeScript + ESLint) as the base, with integration/component tests as the largest layer, because modern component tests are cheap and test what users actually see. Both models agree on one thing: **few e2e tests**. The anti-pattern is the "ice-cream cone": lots of manual and e2e tests and few unit tests — a slow suite that fails for unclear reasons.',
      ),
      tip(
        'ماتتخانقش على الشكل. السؤال العملي: "لو الـ test ده فشل، هيقولي إيه؟ ولو عدّى، أنا واثق في إيه؟" اختار أرخص مستوى بيجاوب السؤال ده.',
        'Do not argue about shapes. The practical question is: "If this test fails, what does it tell me? If it passes, what am I confident about?" Choose the cheapest level that answers that.',
      ),
    ]),
    sec('anatomy', t('شكل الـ test الكويس: AAA و FIRST', 'Anatomy of a good test: AAA and FIRST'), [
      p(
        'أي test كويس بيتقسم لـ 3 أجزاء واضحة — **Arrange / Act / Assert** (أو Given / When / Then):',
        'Every good test splits into three clear parts — **Arrange / Act / Assert** (or Given / When / Then):',
      ),
      code('typescript', `
        import { it, expect } from 'vitest';
        import { applyCoupon } from './coupons';

        it('rejects an expired coupon', () => {
          // Arrange — prepare inputs and state
          const coupon = { code: 'RAMADAN', pct: 20, expiresAt: new Date('2025-03-01') };
          const now = new Date('2025-04-01');

          // Act — do exactly one thing
          const result = applyCoupon(500, coupon, now);

          // Assert — check the observable outcome
          expect(result).toEqual({ ok: false, reason: 'expired', total: 500 });
        });
      `, {
        notes: [
          [7, 'بنبعت `now` كـ parameter بدل `new Date()` جوه الـ function — كده الـ test deterministic ومش هيقع بكرة.', 'We pass `now` as a parameter instead of calling `new Date()` inside — the test stays deterministic and will not break tomorrow.'],
          [10, 'Act واحد بس. لو محتاج أكتر من action غالباً ده test تاني.', 'Only one act. If you need more than one action, it is usually another test.'],
        ],
      }),
      p('وخصائص الـ test الكويس بتتلخص في **FIRST**:', 'The properties of a good test are summed up as **FIRST**:'),
      ul(
        ['**Fast**: لو الـ suite بتاخد 10 دقايق محدش هيشغّلها قبل كل commit.', '**Fast**: if the suite takes 10 minutes, nobody runs it before each commit.'],
        ['**Isolated / Independent**: كل test مستقل؛ ترتيب التشغيل ما يفرقش، ومفيش test بيعتمد على data سابه test تاني.', '**Isolated / Independent**: every test stands alone; run order does not matter and no test depends on data left by another.'],
        ['**Repeatable**: نفس النتيجة كل مرة — مفيش اعتماد على الوقت الحالي، random، أو network خارجي.', '**Repeatable**: same result every time — no dependence on the current time, randomness or external network.'],
        ['**Self-validating**: الـ test بيقول pass أو fail لوحده، مش بيطبع حاجة وأنت تبص عليها.', '**Self-validating**: the test reports pass or fail itself; it does not print something for you to eyeball.'],
        ['**Timely**: بيتكتب مع الكود (أو قبله في TDD)، مش بعد 6 شهور.', '**Timely**: written with the code (or before it, in TDD), not six months later.'],
      ),
    ]),
    sec('what-to-test', t('نختبر إيه؟ الـ behavior مش الـ implementation', 'What to test: behavior, not implementation'), [
      p(
        'أهم قاعدة: اختبر **اللي الكود بيعمله** (الـ output، الـ side effects اللي ليها معنى، اللي اليوزر بيشوفه) مش **إزاي بيعمله** (private methods، اسم state variable، عدد مرات render). الـ test اللي مربوط بالـ implementation بيقع مع كل refactor حتى لو الـ behavior سليم — وده بيخلي الفريق يكره الـ tests.',
        'The most important rule: test **what the code does** (outputs, meaningful side effects, what the user sees), not **how it does it** (private methods, the name of a state variable, render counts). Tests coupled to implementation fail on every refactor even when behavior is correct — which makes teams hate tests.',
      ),
      code('typescript', `
        // Brittle: coupled to internals
        expect(service['cache'].size).toBe(1);
        expect(component.state.isOpen).toBe(true);

        // Robust: asserts observable behavior
        expect(await service.getUser(1)).toEqual({ id: 1, name: 'Mona' });
        expect(fetchMock).toHaveBeenCalledTimes(1);           // second call served from cache
        expect(screen.getByRole('dialog')).toBeVisible();
      `, {
        notes: [
          [2, 'الوصول لـ private field بيكسر الـ test لو غيرت الـ cache من Map لـ LRU.', 'Reaching into a private field breaks the test if you swap the Map for an LRU cache.'],
          [7, 'بدل ما نبص على الـ cache، بنثبت أثره: الـ HTTP call حصلت مرة واحدة بس.', 'Instead of inspecting the cache, we prove its effect: only one HTTP call happened.'],
        ],
      }),
      ul(
        ['**اختبر بشدة**: business rules (أسعار، صلاحيات، حالات الطلب)، edge cases (فاضي، صفر، سالب، null)، والـ bugs اللي حصلت قبل كده (regression test لكل bug).', '**Test heavily**: business rules (prices, permissions, order states), edge cases (empty, zero, negative, null), and every bug you fixed before (a regression test per bug).'],
        ['**اختبر بخفة**: الـ glue code البسيط، والـ getters/setters التافهة.', '**Test lightly**: simple glue code and trivial getters/setters.'],
        ['**ماتختبرش**: الـ framework نفسه (إن Angular بيعمل render أو إن Laravel بيعمل route) والـ libraries الخارجية.', '**Do not test**: the framework itself (that Angular renders or Laravel routes) or third-party libraries.'],
      ),
    ]),
    sec('tooling', t('خريطة الأدوات لكل stack', 'Tooling map per stack'), [
      p(
        'في الـ module ده هنشتغل على الأدوات الحديثة لكل stack في الكورس. الجدول ده الخريطة؛ وكل lesson بعد كده بتدخل في واحد بالتفصيل.',
        'In this module we use the modern tools for each stack in the course. This table is the map; each following lesson goes deep into one of them.',
      ),
      table(
        [t('الـ Stack', 'Stack'), 'Unit / Integration', 'Component / UI', 'E2E', t('الدرس', 'Lesson')],
        ['TypeScript / JS', 'Vitest', '—', '—', '[[testing-unit-vitest]]'],
        ['React 19', 'Vitest', 'React Testing Library + user-event', 'Playwright', '[[testing-react]]'],
        ['Angular 20+', t('Vitest (الافتراضي في 21+) أو Jasmine', 'Vitest (default in 21+) or Jasmine'), 'TestBed + Component Harnesses', 'Playwright', '[[testing-angular]]'],
        ['Node / Express / NestJS', 'node:test أو Vitest', '—', 'supertest (API)', '[[testing-node-api]]'],
        ['Laravel', 'Pest / PHPUnit', '—', t('Feature tests + Dusk/Playwright', 'Feature tests + Dusk/Playwright'), '[[testing-laravel]]'],
        [t('أي web app', 'Any web app'), '—', '—', 'Playwright', '[[testing-e2e-playwright]]'],
      ),
    ]),
    sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        'إنك تكتب tests بس عشان رقم الـ coverage يطلع. test من غير `expect` حقيقي بيرفع الـ coverage ومش بيحمي أي حاجة.',
        'Writing tests only to push the coverage number up. A test without a meaningful `expect` raises coverage and protects nothing.',
      ),
      mistake(
        'tests بتعتمد على بعض (test بيعمل user والتاني بيستخدمه). أول ما تشغلهم بترتيب مختلف أو parallel بيقعوا.',
        'Tests that depend on each other (one creates a user, the next uses it). They fail as soon as they run in a different order or in parallel.',
      ),
      mistake(
        'إنك تحط كل الثقة في e2e: suite بتاخد 40 دقيقة وبتقع 1 من كل 10 مرات من غير سبب، فالفريق بيبدأ يعمل "re-run" لحد ما تعدي ويتجاهل الفشل الحقيقي.',
        'Putting all confidence in e2e: a 40-minute suite that fails 1 in 10 runs for no reason, so the team starts re-running until it passes and ignores real failures.',
      ),
      best(
        "اسم الـ test جملة بتوصف behavior: `it('rejects an expired coupon')` مش `it('test1')`. لما يقع في الـ CI، الاسم لوحده يقولك إيه اللي اتكسر.",
        "Name tests as sentences describing behavior: `it('rejects an expired coupon')`, not `it('test1')`. When it fails in CI, the name alone tells you what broke.",
      ),
      best(
        'كل bug بيتصلح لازم ييجي معاه test بيفشل قبل الإصلاح وبيعدي بعده. كده الـ bug ده مش هيرجع تاني أبداً.',
        'Every bug fix should come with a test that fails before the fix and passes after it. That bug can never come back.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي نوع test الأنسب لاختبار function بتحسب الضريبة على فاتورة؟', 'Which test type best fits a function that computes tax on an invoice?'),
      options: ['Unit', 'Integration', 'E2E', t('Manual testing', 'Manual testing')],
      answer: 0,
      explanation: t('منطق حسابي pure من غير dependencies — unit test سريع ودقيق هو الأنسب.', 'Pure calculation logic with no dependencies — a fast, precise unit test fits best.'),
      difficulty: 'beginner',
    },
    {
      q: t('الـ Testing Pyramid بتقول إن...', 'The Testing Pyramid says that...'),
      options: [
        t('كل الأنواع لازم تبقى بنفس العدد', 'all types should have the same count'),
        t('اكتب unit tests كتير، integration أقل، e2e قليل', 'write many unit tests, fewer integration tests, and few e2e tests'),
        t('الـ e2e أهم نوع لأنه بيدي أعلى ثقة', 'e2e is the most important type because it gives the highest confidence'),
        t('الـ unit tests مش مهمة لو عندك e2e', 'unit tests are unnecessary if you have e2e'),
      ],
      answer: 1,
      explanation: t('الـ tests اللي تحت أرخص وأسرع، فبنكتر منها؛ والـ e2e غالية وبطيئة فبنستخدمها للـ flows الحرجة بس.', 'Lower-level tests are cheaper and faster, so we write more of them; e2e tests are slow and expensive, so we keep them for critical flows.'),
      difficulty: 'beginner',
    },
    {
      q: t('test بيعدّي الصبح ويقع بالليل من غير ما الكود يتغير. أنهي مبدأ من FIRST مكسور غالباً؟', 'A test passes in the morning and fails at night with no code change. Which FIRST principle is most likely broken?'),
      options: ['Fast', 'Repeatable', 'Self-validating', 'Timely'],
      answer: 1,
      explanation: t('غالباً بيعتمد على `new Date()` أو timezone. الحل إنك تمرر الوقت أو تستخدم fake timers.', 'It most likely depends on `new Date()` or the timezone. The fix is to inject the time or use fake timers.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي assertion أقل عرضة إنها تقع مع refactor سليم؟', 'Which assertion is least likely to break during a correct refactor?'),
      options: [
        "expect(component['items'].length).toBe(3)",
        "expect(screen.getAllByRole('listitem')).toHaveLength(3)",
        "expect(renderCount).toBe(2)",
        "expect(service['cache'].has(1)).toBe(true)",
      ],
      answer: 1,
      explanation: t('بتختبر اللي اليوزر بيشوفه (3 عناصر في الليستة) مش تفاصيل داخلية.', 'It checks what the user sees (three list items), not internal details.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('صنّف الـ tests دي', 'Classify these tests'),
      difficulty: 'beginner',
      requirements: [
        t('لكل حالة من دول قول نوع الـ test الأنسب وليه: (أ) function بتعمل format لرقم موبايل مصري، (ب) `POST /orders` بيحفظ order في Postgres، (ج) اليوزر يعمل signup ويوصله email ويفعّل الحساب، (د) component فيه form بيعرض error لو الـ email غلط.', 'For each case, name the most suitable test type and why: (a) a function that formats an Egyptian mobile number, (b) `POST /orders` saves an order in Postgres, (c) a user signs up, receives an email and activates the account, (d) a component with a form that shows an error for an invalid email.'),
        t('اكتب unit test بأسلوب AAA للـ function في (أ).', 'Write an AAA-style unit test for the function in (a).'),
      ],
      hints: [t('فكّر: إيه أصغر scope يدّيك ثقة كافية؟', 'Ask: what is the smallest scope that gives enough confidence?')],
      solution: {
        lang: 'typescript',
        code: `// (a) unit  (b) integration (API + real test DB)
// (c) e2e for the happy path (email via a fake inbox / mail catcher)
// (d) component test (Testing Library / TestBed)

import { it, expect } from 'vitest';
import { formatEgMobile } from './phone';

it('formats a local 11-digit number to +20 format', () => {
  // Arrange
  const raw = '010 1234 5678';
  // Act
  const formatted = formatEgMobile(raw);
  // Assert
  expect(formatted).toBe('+201012345678');
});`,
      },
      explanation: t(
        'كل حالة اخترنا ليها أصغر مستوى بيغطي الخطر الحقيقي: الـ formatting منطق pure، الحفظ في DB محتاج SQL حقيقي، والـ signup flow بيعدي على أنظمة كتير فـ e2e واحد للـ happy path كفاية.',
        'For each case we chose the smallest level that covers the real risk: formatting is pure logic, saving to a DB needs real SQL, and the signup flow crosses several systems so one happy-path e2e test is enough.',
      ),
    },
  ],
  interview: [
    {
      q: t('اشرح الـ Testing Pyramid. وهل لسه صالحة؟', 'Explain the Testing Pyramid. Is it still valid?'),
      a: t(
        'هي guideline لتوزيع الـ tests: unit كتير لأنها سريعة ورخيصة ومحددة، integration أقل، e2e قليل للـ flows الحرجة. لسه صالحة كفكرة "الـ tests الغالية تبقى قليلة"، بس في الـ frontend الـ Testing Trophy بتدي وزن أكبر للـ integration/component tests لأن أدوات زي Testing Library خلتها رخيصة. المهم إنك تتجنب الـ ice-cream cone.',
        'It is a guideline for distributing tests: many unit tests because they are fast, cheap and precise; fewer integration tests; few e2e tests for critical flows. It is still valid as "keep expensive tests few", but on the frontend the Testing Trophy gives more weight to integration/component tests because tools like Testing Library made them cheap. The key is to avoid the ice-cream cone.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إيه اللي بيخلي test "flaky"؟', 'What makes a test "flaky"?')],
    },
    {
      q: t('إيه الفرق بين unit و integration test؟ وفين الحد بينهم؟', 'What is the difference between unit and integration tests? Where is the boundary?'),
      a: t(
        'الـ unit بيختبر وحدة لوحدها مع استبدال الـ dependencies البطيئة أو الخارجية بـ test doubles؛ الـ integration بيختبر أكتر من وحدة أو وحدة مع infrastructure حقيقية (DB، HTTP، filesystem). الحد مش مقدس — المهم إن الـ test سريع وموثوق وبيقولك معلومة مفيدة لما يقع.',
        'A unit test checks one unit in isolation, replacing slow or external dependencies with test doubles; an integration test checks several units together or a unit with real infrastructure (DB, HTTP, filesystem). The boundary is not sacred — what matters is that the test is fast, reliable and tells you something useful when it fails.',
      ),
      level: 'junior',
      kind: 'concept',
      mistakes: [t('إنك تقول إن أي test فيه أكتر من class يبقى integration.', 'Claiming any test touching more than one class is an integration test.')],
    },
    {
      q: t('الفريق عنده 600 e2e test وبياخدوا ساعة وبيقعوا عشوائي. هتعمل إيه؟', 'The team has 600 e2e tests that take an hour and fail randomly. What would you do?'),
      a: t(
        'أقيس الأول: أنهي tests flaky وأنهي بطيئة. أحتفظ بـ e2e للـ critical journeys بس (login، checkout، payment)، وأنزّل باقي الحالات (validation، edge cases، permissions) لـ API integration tests أو component tests. أصلح الـ flakiness (waits ثابتة، data مشتركة، اعتماد على ترتيب) وأشغّل الباقي parallel/sharded في الـ CI.',
        'Measure first: which tests are flaky and which are slow. Keep e2e for critical journeys only (login, checkout, payment) and push the remaining cases (validation, edge cases, permissions) down to API integration or component tests. Fix flakiness causes (fixed waits, shared data, order dependence) and run the rest in parallel/sharded in CI.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['testing-unit-vitest', 'testing-tdd', 'testing-e2e-playwright', 'se-principles', 'infra'],
  realWorld: [
    t('الـ Pull Request ما بيتعملهوش merge إلا لو الـ CI (GitHub Actions) شغّل الـ tests وعدّت.', 'A pull request cannot merge unless CI (GitHub Actions) runs the tests and they pass.'),
    t('فرق الـ fintech بتكتب tests مكثفة لحسابات الفلوس والعمولات لأن أي regression فيها خسارة مباشرة.', 'Fintech teams test money and fee calculations heavily because any regression there is a direct loss.'),
    t('شركات e-commerce بتشغل e2e smoke test على checkout بعد كل deploy للـ production.', 'E-commerce companies run an e2e smoke test of checkout after every production deploy.'),
  ],
};
export default lesson;
