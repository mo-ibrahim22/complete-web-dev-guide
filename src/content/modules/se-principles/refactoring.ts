import { t, p, h, ul, ol, code, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'se-principles-refactoring',
  title: t('الـ Refactoring والـ Technical Debt', 'Refactoring and Technical Debt'),
  summary: t(
    'إزاي تحسّن تصميم كود شغال خطوة بخطوة من غير ما تغير سلوكه، وإزاي تدير الـ technical debt كقرار business مش كإحساس.',
    'How to improve the design of working code in small, behavior-preserving steps, and how to manage technical debt as a business decision rather than a feeling.',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('جودة الكود على المدى الطويل', 'Long-term Code Quality'),
  prerequisites: ['se-principles-clean-code', 'se-principles-solid'],
  objectives: [
    t('تعرّف الـ refactoring صح وتفرّقه عن الـ rewrite', 'Define refactoring correctly and distinguish it from a rewrite'),
    t('تتعرف على أشهر الـ code smells', 'Recognize the most common code smells'),
    t('تطبق refactorings آمنة (Extract Function، Replace Conditional with Polymorphism، Introduce Parameter Object)', 'Apply safe refactorings (Extract Function, Replace Conditional with Polymorphism, Introduce Parameter Object)'),
    t('تستخدم characterization tests قبل ما تلمس legacy code', 'Use characterization tests before touching legacy code'),
    t('تصنف الـ technical debt وتقنع الإدارة تخصصله وقت', 'Classify technical debt and convince management to fund it'),
  ],
  sections: [
    sec('what', t('يعني إيه Refactoring؟', 'What is refactoring?'), [
      p(
        'تعريف Martin Fowler: "تغيير في البنية الداخلية للكود يخليه أسهل في الفهم وأرخص في التعديل **من غير ما يغير سلوكه الخارجي**". الكلمة المهمة هي "من غير ما يغير السلوك". لو أضفت feature وإنت بتعمل refactor، ده مش refactoring — ده تغيير. وعشان تتأكد إن السلوك ما اتغيرش، لازم يكون عندك tests.',
        'Martin Fowler\'s definition: "a change made to the internal structure of software to make it easier to understand and cheaper to modify **without changing its observable behavior**." The key phrase is "without changing behavior". If you add a feature while refactoring, it is not refactoring — it is a change. And to know behavior did not change, you need tests.',
      ),
      table(
        [t('', ''), 'Refactoring', 'Rewrite'],
        [t('الحجم', 'Size'), t('خطوات صغيرة (دقايق)', 'Tiny steps (minutes)'), t('أسابيع أو شهور', 'Weeks or months')],
        [t('الكود شغال طول الوقت؟', 'Code always working?'), t('أيوه، بعد كل خطوة', 'Yes, after every step'), t('لأ لحد ما يخلص', 'No, until it is finished')],
        [t('المخاطرة', 'Risk'), t('قليلة ومتحكم فيها', 'Low and controlled'), t('عالية (second-system effect)', 'High (second-system effect)')],
        [t('بيتعمل إمتى', 'When'), t('كل يوم، جزء من الشغل', 'Daily, as part of the work'), t('نادراً ولأسباب قوية', 'Rarely, for strong reasons')],
      ),
      tip(
        'قاعدة Kent Beck: "اعمل التغيير سهل (ده ممكن يبقى صعب)، وبعدين اعمل التغيير السهل". يعني قبل الـ feature، refactor عشان الـ feature تبقى سطرين.',
        'Kent Beck\'s rule: "make the change easy (warning: this may be hard), then make the easy change." Before the feature, refactor so the feature becomes two lines.',
      ),
    ]),
    sec('smells', t('الـ Code Smells: علامات إن فيه مشكلة', 'Code smells: symptoms of a problem'), [
      p(
        'الـ smell مش bug؛ ده عرَض بيقولك إن التصميم ممكن يبقى أحسن. أشهرهم:',
        'A smell is not a bug; it is a symptom suggesting the design could be better. The most common ones:',
      ),
      table(
        ['Smell', t('شكله', 'What it looks like'), t('الـ refactoring المناسب', 'Typical refactoring')],
        ['Long Function', t('function 80 سطر بـ comments بتقسمها', 'An 80-line function with comments separating parts'), 'Extract Function'],
        ['Long Parameter List', t('`createUser(a, b, c, d, e, f)`', '`createUser(a, b, c, d, e, f)`'), 'Introduce Parameter Object'],
        ['Duplicated Knowledge', t('نفس الـ business rule في كذا مكان', 'Same business rule in several places'), 'Extract Function / Move Function'],
        ['Feature Envy', t('method بتستخدم data object تاني أكتر من بتاعها', 'A method uses another object\'s data more than its own'), 'Move Function'],
        ['Primitive Obsession', t('`string` للإيميل، `number` للفلوس', '`string` for email, `number` for money'), 'Replace Primitive with Value Object'],
        ['Repeated Switch', t('`switch (type)` في كذا مكان', '`switch (type)` in many places'), 'Replace Conditional with Polymorphism'],
        ['Shotgun Surgery', t('تغيير واحد بيلمس 10 ملفات', 'One change touches ten files'), 'Move Function / Combine into Module'],
        ['Divergent Change', t('class بتتغير لأسباب كتير مختلفة', 'A class changes for many unrelated reasons'), 'Split Class (SRP)'],
      ),
    ]),
    sec('techniques', t('Refactorings عملية خطوة بخطوة', 'Practical refactorings step by step'), [
      h('١. استخراج function + تجميع الـ parameters في object (Extract Function + Introduce Parameter Object)', '1. Extract Function + Introduce Parameter Object'),
      code('typescript', `
        // Before
        function checkout(userId: string, items: Item[], coupon: string | null,
                          street: string, city: string, zip: string) {
          // validate
          if (!items.length) throw new Error('Empty cart');
          // price
          let total = 0;
          for (const i of items) total += i.price * i.qty;
          if (coupon === 'RAMADAN10') total *= 0.9;
          // shipping
          const shipping = city === 'Cairo' ? 30 : 60;
          return { total: total + shipping, address: \`\${street}, \${city} \${zip}\` };
        }

        // After
        interface Address { street: string; city: string; zip: string }

        function checkout(userId: string, items: Item[], coupon: string | null, address: Address) {
          assertNotEmpty(items);
          const subtotal = applyCoupon(sumItems(items), coupon);
          return { total: subtotal + shippingFee(address.city), address: formatAddress(address) };
        }

        const sumItems = (items: Item[]) => items.reduce((s, i) => s + i.price * i.qty, 0);
        const applyCoupon = (amount: number, coupon: string | null) => (coupon === 'RAMADAN10' ? amount * 0.9 : amount);
        const shippingFee = (city: string) => (city === 'Cairo' ? 30 : 60);
      `, {
        notes: [
          ['4-11', 'الـ comments (validate, price, shipping) هي نفسها أسماء الـ functions اللي هتستخرجها.', 'The comments (validate, price, shipping) are literally the names of the functions to extract.'],
          [16, 'التلات parameters اللي بيتحركوا مع بعض دايماً بقوا object واحد له اسم.', 'Three parameters that always travel together become one named object.'],
          [19, 'الـ function الرئيسية بقت تتقري زي ملخص.', 'The main function now reads like a summary.'],
        ],
      }),
      h('٢. استبدال الـ conditional بالـ polymorphism في PHP', '2. Replace Conditional with Polymorphism (PHP)'),
      code('php', `
        <?php
        // Before: the same match on $type appears in pricing, labels and emails
        function shippingCost(string $type, float $kg): float {
            return match ($type) {
                'standard' => 30 + $kg * 5,
                'express'  => 60 + $kg * 8,
                'pickup'   => 0,
            };
        }

        // After: each variant owns its behavior
        enum ShippingMethod: string
        {
            case Standard = 'standard';
            case Express = 'express';
            case Pickup = 'pickup';

            public function cost(float $kg): float
            {
                return match ($this) {
                    self::Standard => 30 + $kg * 5,
                    self::Express  => 60 + $kg * 8,
                    self::Pickup   => 0,
                };
            }

            public function label(): string
            {
                return match ($this) {
                    self::Standard => 'Standard (3-5 days)',
                    self::Express  => 'Express (next day)',
                    self::Pickup   => 'Pick up from branch',
                };
            }
        }

        $cost = ShippingMethod::from($request->input('shipping'))->cost(2.5);
      `, {
        notes: [
          [12, 'الـ backed enum (PHP 8.1+) بيجمّع كل السلوك الخاص بكل نوع في مكان واحد.', 'A backed enum (PHP 8.1+) gathers each variant\'s behavior in one place.'],
          [20, 'الـ `match` على `$this` exhaustive جوه الـ enum — لو أضفت case ونسيت، PHP هيرمي `UnhandledMatchError`.', 'The `match` on `$this` lives inside the enum — add a case and forget it, and PHP throws `UnhandledMatchError`.'],
          [37, '`from()` بيرمي `ValueError` لو القيمة مش صالحة — validation مجانية.', '`from()` throws `ValueError` for invalid input — free validation.'],
        ],
      }),
      h('٣. استبدال الـ primitive بـ Value Object', '3. Replace Primitive with Value Object'),
      code('typescript', `
        export class Money {
          private constructor(readonly piasters: number, readonly currency: 'EGP' | 'USD') {
            if (!Number.isInteger(piasters)) throw new Error('Money must be integer piasters');
          }
          static egp(pounds: number) { return new Money(Math.round(pounds * 100), 'EGP'); }
          add(other: Money): Money {
            if (other.currency !== this.currency) throw new Error('Currency mismatch');
            return new Money(this.piasters + other.piasters, this.currency);
          }
          format() { return \`\${(this.piasters / 100).toFixed(2)} \${this.currency}\`; }
        }
        console.log(Money.egp(10.1).add(Money.egp(0.2)).format());
      `, {
        notes: [
          [3, 'الـ invariant بيتطبق مرة واحدة في الـ constructor بدل ما يتكرر في كل مكان.', 'The invariant is enforced once in the constructor instead of everywhere.'],
          [5, 'بنخزن قروش integers عشان نتفادى مشاكل floating point (0.1 + 0.2).', 'Store integer piasters to avoid floating-point issues (0.1 + 0.2).'],
        ],
        output: '10.30 EGP',
      }),
    ]),
    sec('legacy', t('Refactoring في legacy code من غير tests', 'Refactoring legacy code without tests'), [
      p(
        'Michael Feathers عرّف الـ legacy code بإنه "كود مالوش tests". قبل ما تغيّر أي حاجة، اكتب **characterization tests**: tests بتسجل السلوك الحالي زي ما هو (حتى لو فيه bugs)، عشان أي تغيير غير مقصود يبان فوراً.',
        'Michael Feathers defined legacy code as "code without tests". Before changing anything, write **characterization tests**: tests that record current behavior exactly as it is (bugs included), so any unintended change shows up immediately.',
      ),
      ol(
        ['حدد الـ change point: الحتة اللي محتاج تعدلها.', 'Identify the change point: the spot you need to modify.'],
        ['لاقي الـ seam: مكان تقدر تحقن فيه fake (parameter، constructor، method تتعمل override).', 'Find a seam: a place to inject a fake (a parameter, constructor or overridable method).'],
        ['اكتب characterization tests على الـ inputs المهمة واحفظ الـ outputs (snapshot).', 'Write characterization tests over important inputs and capture outputs (snapshots).'],
        ['Refactor بخطوات صغيرة وشغّل الـ tests بعد كل خطوة.', 'Refactor in small steps, running tests after each.'],
        ['ضيف الـ feature أو صلح الـ bug، وحدّث الـ test اللي كان بيثبت الـ bug القديم.', 'Add the feature or fix the bug, updating the test that pinned the old bug.'],
      ),
      code('typescript', `
        // Characterization test with Vitest: pin today's behavior before refactoring
        import { describe, it, expect } from 'vitest';
        import { legacyPriceQuote } from './legacy-pricing';

        describe('legacyPriceQuote (characterization)', () => {
          const cases = [
            { items: 1, city: 'Cairo', member: false },
            { items: 12, city: 'Aswan', member: true },
            { items: 0, city: 'Giza', member: false },
          ];
          it.each(cases)('quote for %o is unchanged', (c) => {
            expect(legacyPriceQuote(c.items, c.city, c.member)).toMatchSnapshot();
          });
        });
      `, {
        notes: [
          [12, 'أول run بيسجل الـ output؛ أي run بعد كده بيقارن. إحنا مش بنحكم إنه صح، بنثبته.', 'The first run records output; later runs compare. We are not judging correctness, we are pinning it.'],
        ],
      }),
      p(
        'للأنظمة الكبيرة استخدم **Strangler Fig pattern**: تبني الجزء الجديد جنب القديم وتحوّل الـ traffic route ورا route لحد ما القديم يموت لوحده — بدل الـ big-bang rewrite. التفاصيل المعمارية في [[backend-arch]].',
        'For large systems use the **Strangler Fig pattern**: build the new part beside the old one and move traffic route by route until the old one dies naturally — instead of a big-bang rewrite. Architectural details are in [[backend-arch]].',
      ),
    ]),
    sec('debt', t('الـ Technical Debt: الدين اللي بفوايد', 'Technical debt: a loan with interest'), [
      p(
        'Ward Cunningham شبّه الكود السريع بالسلف: بتاخد سرعة النهاردة، وبتدفع **فايدة** كل مرة تشتغل في الكود ده (وقت زيادة، bugs). الدين مش وحش في حد ذاته — startup بتطلق MVP قبل منافس ممكن يبقى قرار صح — الوحش إنه يبقى **مش مقصود ومش متسجل**.',
        'Ward Cunningham compared quick-and-dirty code to borrowing money: you gain speed today and pay **interest** every time you work in that code (extra time, bugs). Debt is not bad in itself — a startup shipping an MVP before a competitor may be making the right call — the danger is debt that is **unintentional and untracked**.',
      ),
      table(
        [t('', ''), t('متهور (Reckless)', 'Reckless'), t('حكيم (Prudent)', 'Prudent')],
        [t('مقصود (Deliberate)', 'Deliberate'), t('"مفيش وقت للتصميم"', '"We have no time for design"'), t('"نطلق دلوقتي ونتحمل النتيجة، ونصلح بعدين"', '"Ship now and deal with the consequences later"')],
        [t('مش مقصود (Inadvertent)', 'Inadvertent'), t('"يعني إيه layering؟"', '"What is layering?"'), t('"دلوقتي بس عرفنا كان المفروض نعمله إزاي"', '"Now we know how we should have done it"')],
      ),
      h('إزاي تدير الدين', 'How to manage debt'),
      ul(
        ['سجّله: ticket في الـ backlog بـ label `tech-debt` فيه التكلفة الحالية ("كل feature في الـ checkout بتاخد يومين زيادة").', 'Record it: a backlog ticket labeled `tech-debt` stating current cost ("every checkout feature takes two extra days").'],
        ['قيس الفايدة: وقت الـ PRs في المنطقة دي، عدد الـ bugs، الـ change failure rate.', 'Measure the interest: PR lead time in that area, bug count, change failure rate.'],
        ['ادفع باستمرار: 15–20% من كل sprint، أو "Boy Scout Rule": سيب الكود أنضف من ما لقيته.', 'Pay continuously: 15–20% of each sprint, or the Boy Scout Rule: leave the code cleaner than you found it.'],
        ['ركز على الـ hotspots: الملفات اللي بتتغير كتير **و** معقدة (`git log --format= --name-only | sort | uniq -c | sort -rn`).', 'Focus on hotspots: files that change often **and** are complex (`git log --format= --name-only | sort | uniq -c | sort -rn`).'],
      ),
      warn(
        'ما تقولش للـ PM "محتاجين sprint refactoring". قول "الـ checkout بياخد 40% من وقت الـ bugs؛ أسبوعين شغل هيقللوا وقت أي feature فيه للنص". اتكلم بلغة التكلفة والمخاطرة.',
        'Do not tell the PM "we need a refactoring sprint". Say "checkout accounts for 40% of bug time; two weeks of work will halve the time of any feature there". Speak in cost and risk.',
      ),
    ]),
    sec('workflow', t('Workflow آمن للـ refactoring', 'A safe refactoring workflow'), [
      ol(
        ['تأكد إن الـ tests خضرا قبل ما تبدأ.', 'Ensure tests are green before you start.'],
        ['اعمل commit منفصل للـ refactoring ومنفصل للـ behavior change — الـ reviewer يقدر يراجع كل واحد لوحده.', 'Commit refactoring separately from behavior changes — reviewers can check each independently.'],
        ['استخدم الـ automated refactorings في الـ IDE (Rename Symbol، Extract Method) بدل التعديل اليدوي.', 'Use IDE automated refactorings (Rename Symbol, Extract Method) rather than manual edits.'],
        ['خطوات صغيرة: لو الـ tests وقعت، `git checkout .` وارجع خطوة.', 'Small steps: if tests fail, `git checkout .` and go back one step.'],
        ['للتغييرات الكبيرة استخدم feature flags أو parallel change (expand → migrate → contract).', 'For large changes use feature flags or parallel change (expand → migrate → contract).'],
      ),
      mistake(
        'PR فيه 3000 سطر "refactor + feature + format". محدش هيقدر يراجعه بجد، وأي bug مش هتعرف جه منين.',
        'A 3,000-line PR mixing "refactor + feature + formatting". Nobody can review it properly, and any bug cannot be traced.',
      ),
      best(
        'لو مش متأكد إن الـ refactoring هيفيد، اعمل time-box (ساعتين) على branch. لو ما وصلتش لحاجة أحسن، ارميه — اتعلمت حاجة عن الكود من غير ما تخاطر.',
        'If unsure a refactoring will pay off, time-box it (two hours) on a branch. If it does not lead somewhere better, throw it away — you learned about the code at no risk.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه اللي يخلي تغيير معين "refactoring"؟', 'What makes a change a "refactoring"?'),
      options: [t('إنه بيحسّن الـ performance', 'It improves performance'), t('إنه بيغير البنية من غير ما يغير السلوك الخارجي', 'It changes structure without changing external behavior'), t('إنه بيضيف tests', 'It adds tests'), t('إنه بيعيد كتابة الـ module كله', 'It rewrites the whole module')],
      answer: 1,
      explanation: t('ده تعريف Fowler بالظبط؛ أي تغيير في السلوك مش refactoring.', 'That is Fowler\'s definition; any behavior change is not refactoring.'),
      difficulty: 'beginner',
    },
    {
      q: t('function بتاخد `street, city, zip` في 6 أماكن. أنسب refactoring؟', 'A function takes `street, city, zip` in six places. The best refactoring?'),
      options: [t('Extract Function', 'Extract Function'), t('Introduce Parameter Object', 'Introduce Parameter Object'), t('Inline Variable', 'Inline Variable'), t('Rename Method', 'Rename Method')],
      answer: 1,
      explanation: t('data clump بيتحرك مع بعض = object له اسم (Address).', 'A data clump that travels together becomes a named object (Address).'),
      difficulty: 'beginner',
    },
    {
      q: t('الهدف من characterization test؟', 'What is the goal of a characterization test?'),
      options: [t('إثبات إن الكود صح', 'Prove the code is correct'), t('تثبيت السلوك الحالي قبل التعديل', 'Pin current behavior before modifying'), t('قياس الـ performance', 'Measure performance'), t('استبدال الـ e2e tests', 'Replace e2e tests')],
      answer: 1,
      explanation: t('بيوصف اللي الكود **بيعمله** مش اللي **المفروض** يعمله.', 'It describes what the code **does**, not what it **should** do.'),
      difficulty: 'intermediate',
    },
    {
      q: t('فريق قرر يطلق بدون cache layer عشان معاد عرض لمستثمرين ويضيفه بعدين. ده نوع دين إيه؟', 'A team ships without a cache layer to meet an investor demo and plans to add it later. Which kind of debt?'),
      options: [t('مقصود وحكيم', 'Deliberate and prudent'), t('مش مقصود ومتهور', 'Inadvertent and reckless'), t('مش دين', 'Not debt'), t('مقصود ومتهور', 'Deliberate and reckless')],
      answer: 0,
      explanation: t('قرار واعي بتكلفة معروفة وخطة سداد.', 'A conscious decision with known cost and a repayment plan.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Refactor لـ function فيها repeated switch', 'Refactor a function with a repeated switch'),
      difficulty: 'intermediate',
      requirements: [
        t('عندك `describe(user)` و `discount(user)` وكل واحدة فيها `switch (user.tier)` على bronze/silver/gold', 'You have `describe(user)` and `discount(user)`, each with a `switch (user.tier)` over bronze/silver/gold'),
        t('اكتب characterization test الأول', 'Write a characterization test first'),
        t('حوّل الـ tiers لـ object map أو classes بحيث إضافة platinum تبقى في مكان واحد', 'Turn tiers into an object map or classes so adding platinum happens in one place'),
      ],
      hints: [t('`Record<Tier, { label: string; discount: number }>` كفاية في TypeScript.', 'A `Record<Tier, { label: string; discount: number }>` is enough in TypeScript.')],
      solution: {
        lang: 'typescript',
        code: `type Tier = 'bronze' | 'silver' | 'gold';

const TIERS: Record<Tier, { label: string; discount: number }> = {
  bronze: { label: 'Bronze member', discount: 0 },
  silver: { label: 'Silver member', discount: 0.05 },
  gold:   { label: 'Gold member',   discount: 0.1 },
};

export const describe = (u: { tier: Tier }) => TIERS[u.tier].label;
export const discount = (u: { tier: Tier }) => TIERS[u.tier].discount;

// Characterization test written BEFORE the change:
// it.each(['bronze','silver','gold'] as const)('%s', (tier) => {
//   expect({ d: describe({ tier }), x: discount({ tier }) }).toMatchSnapshot();
// });`,
      },
      explanation: t(
        'الـ `Record<Tier, ...>` بيجبر الـ compiler يطلب entry لأي tier جديد، فمستحيل تنسى مكان. الـ snapshot بيثبت إن السلوك ما اتغيرش.',
        '`Record<Tier, ...>` forces the compiler to require an entry for any new tier, so you cannot forget a place. The snapshot proves behavior is unchanged.',
      ),
    },
  ],
  interview: [
    {
      q: t('إمتى تختار rewrite بدل refactoring؟', 'When would you choose a rewrite over refactoring?'),
      a: t(
        'نادراً: لما الـ platform نفسها ميتة (framework مش مدعوم، لغة مفيش ناس تعرفها)، أو لما الـ domain اتغير جذرياً. وحتى ساعتها أفضّل Strangler Fig: الجديد جنب القديم وتحويل تدريجي، عشان القيمة توصل بدري والمخاطرة تتوزع.',
        'Rarely: when the platform itself is dead (unsupported framework, a language nobody knows), or the domain changed radically. Even then I prefer Strangler Fig: new beside old with gradual migration, delivering value early and spreading risk.',
      ),
      level: 'mid',
      kind: 'scenario',
      followUps: [t('إزاي تقنع الإدارة؟', 'How do you convince management?')],
      mistakes: [t('"الكود وحش، نعيده من الأول" من غير قياس تكلفة.', '"The code is ugly, let us start over" without measuring cost.')],
    },
    {
      q: t('إزاي تقيس الـ technical debt؟', 'How do you measure technical debt?'),
      a: t(
        'مفيش رقم واحد. بقيس الأعراض: lead time للـ changes في الـ module، الـ change failure rate، عدد الـ bugs per area، الـ churn × complexity (hotspots)، ووقت الـ onboarding. أدوات زي SonarQube بتدي تقدير بس الأهم ربطه بتأثير business.',
        'There is no single number. I measure symptoms: lead time for changes in the module, change failure rate, bugs per area, churn × complexity (hotspots) and onboarding time. Tools like SonarQube give estimates, but tying it to business impact matters most.',
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['se-principles-clean-code', 'se-principles-solid', 'se-principles-code-reviews', 'testing', 'git'],
  realWorld: [
    t('GitHub و Shopify عملوا migrations ضخمة بالـ Strangler Fig بدل rewrite.', 'GitHub and Shopify ran huge migrations with Strangler Fig rather than rewrites.'),
    t('Rector (PHP) و jscodeshift (JS) بيعملوا refactoring أوتوماتيك على آلاف الملفات.', 'Rector (PHP) and jscodeshift (JS) automate refactorings across thousands of files.'),
    t('فرق كتير بتخصص 20% من الـ sprint للـ tech debt وبتتابعه في Jira بـ label.', 'Many teams reserve 20% of each sprint for tech debt and track it in Jira with a label.'),
  ],
};
export default lesson;
