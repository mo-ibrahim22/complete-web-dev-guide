import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'testing-coverage',
  title: t('الـ Code Coverage والـ Mutation Testing واستراتيجية الـ Testing', 'Code Coverage, Mutation Testing and Testing Strategy'),
  summary: t(
    'أنواع الـ coverage (line، branch، function)، إزاي تظبطها في Vitest و Pest، هي بتثبت إيه ومبتثبتش إيه، الـ mutation testing، الـ thresholds في الـ CI، وإزاي تختار استراتيجية (pyramid ولا trophy).',
    'Coverage metrics (line, branch, function), configuring them in Vitest and Pest, what coverage does and does not prove, mutation testing, CI thresholds, and choosing a strategy (pyramid vs trophy).',
  ),
  difficulty: 'intermediate',
  minutes: 22,
  group: t('الأساسيات', 'Foundations'),
  prerequisites: ['testing-unit-vitest', 'testing-tdd'],
  objectives: [
    t('تفرّق بين statement و line و branch و function coverage وتقرا تقرير coverage', 'Distinguish statement, line, branch and function coverage and read a coverage report'),
    t('تظبط coverage في Vitest (v8 / Istanbul) وفي Pest مع thresholds', 'Configure coverage in Vitest (v8 / Istanbul) and in Pest with thresholds'),
    t('تشرح ليه 100% coverage مش معناها إن الكود مفيهوش bugs', 'Explain why 100% coverage does not mean bug-free code'),
    t('تستخدم الـ mutation testing (Stryker، Pest --mutate) عشان تقيس جودة الـ assertions', 'Use mutation testing (Stryker, Pest --mutate) to measure assertion quality'),
    t('تحط coverage gates في الـ CI وتختار testing strategy مناسبة للمشروع', 'Set coverage gates in CI and choose a testing strategy that fits the project'),
  ],
  sections: [
    // ─────────────── 1
    sec('what', t('يعني إيه Code Coverage؟', 'What is code coverage?'), [
      p(
        "بص، الـ **code coverage** بيجاوب على سؤال واحد بس: «لما شغلت الـ tests، أنهي أجزاء من الكود **اتنفذت**؟». الأداة بتراقب الكود وهو شغال وتعلّم على كل سطر وكل branch اتعدى عليه. أي حاجة مش متعلّم عليها = كود محدش اختبره خالص.",
        "**Code coverage** answers exactly one question: \"when the tests ran, which parts of the code **executed**?\" The tool watches the code run and marks every line and branch that was hit. Anything unmarked is code no test touched at all.",
      ),
      table(
        [t('المقياس', 'Metric'), t('بيعد إيه', 'What it counts'), t('ملاحظة', 'Note')],
        ['Statements', t('كل statement اتنفذ ولا لأ', 'whether each statement executed'), t('سطر واحد ممكن يبقى فيه كذا statement', 'one line may contain several statements')],
        ['Lines', t('كل سطر فيه كود اتنفذ ولا لأ', 'whether each executable line ran'), t('الأشهر بس الأقل دقة', 'the most quoted but least precise')],
        ['Functions', t('كل function اتنادت مرة على الأقل', 'whether each function was called at least once'), t('بيكشف helpers ميتة', 'reveals dead helpers')],
        ['Branches', t('كل اتجاه في `if`/`?:`/`&&`/`??`/`switch` اتجرب', 'whether every direction of `if`/`?:`/`&&`/`??`/`switch` was taken'), t('الأهم — الـ bugs بتستخبى في الـ else', 'the most valuable — bugs hide in the else')],
      ),
      p(
        "مثال صغير يوضح ليه الـ branch coverage أهم من الـ line coverage:",
        "A small example showing why branch coverage matters more than line coverage:",
      ),
      code('typescript', `
        // shipping.ts
        export function shippingFee(total: number, isPremium: boolean): number {
          const base = total > 500 ? 0 : 30;
          return isPremium && base > 0 ? base / 2 : base;
        }

        // shipping.test.ts
        import { expect, test } from 'vitest';
        import { shippingFee } from './shipping';

        test('small order pays 30', () => {
          expect(shippingFee(100, false)).toBe(30);
        });
      `, {
        notes: [
          [3, 'سطر واحد بس فيه branch مخفي: `total > 500` الـ true عمره ما اتجرب.', 'A single line hiding a branch: `total > 500` true was never exercised.'],
          [4, 'وهنا `isPremium && ...` الـ true و `base / 2` عمرهم ما اتنفذوا.', 'And `isPremium && ...` true and `base / 2` never executed.'],
          [11, 'test واحد بيلمس **كل السطور** — line coverage = 100%.', 'One test touches **every line** — line coverage = 100%.'],
        ],
        output: `
          File         | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
          -------------|---------|----------|---------|---------|------------------
          shipping.ts  |     100 |       50 |     100 |     100 | 3-4
        `,
      }),
      p(
        "شايف؟ الـ lines 100% بس الـ branches 50%. لو فيه bug في حساب الـ premium (مثلاً `base * 2` بدل `/ 2`) محدش هيعرف. عشان كده لما حد يقولك «إحنا عندنا 90% coverage» اسأله على طول: **branch coverage كام؟**",
        "See? Lines are 100% but branches are 50%. If the premium calculation had a bug (say `base * 2` instead of `/ 2`), nobody would notice. So when someone says \"we have 90% coverage\", ask immediately: **what is the branch coverage?**",
      ),
    ]),

    // ─────────────── 2
    sec('vitest', t('الـ Coverage في Vitest: v8 ولا Istanbul', 'Coverage in Vitest: v8 or Istanbul'), [
      p(
        "فيه طريقتين لقياس الـ coverage في JavaScript، والفرق بينهم في **إزاي** بيعدّوا:",
        "There are two ways to measure coverage in JavaScript, differing in **how** they count:",
      ),
      table(
        ['', 'v8', 'Istanbul'],
        [t('الفكرة', 'Mechanism'), t('محرك V8 نفسه بيعد الـ blocks اللي اتنفذت (native)', 'the V8 engine itself counts executed blocks (native)'), t('بيعمل **instrumentation**: بيعيد كتابة الكود ويحط counters `cov.s[3]++` قبل كل statement', 'it **instruments** code: rewrites it with counters like `cov.s[3]++` before each statement')],
        [t('السرعة', 'Speed'), t('أسرع، مفيش transform إضافي', 'faster, no extra transform'), t('أبطأ والـ bundle أكبر وقت الـ test', 'slower, larger code during tests')],
        [t('بيشتغل فين', 'Where it runs'), t('V8 بس (Node، Chromium)', 'V8 only (Node, Chromium)'), t('أي runtime (Firefox، Bun، Workers)', 'any runtime (Firefox, Bun, Workers)')],
        [t('الدقة', 'Accuracy'), t('زمان كانت أقل، دلوقتي بقت قريبة جداً بفضل الـ AST remapping', 'historically lower, now on par thanks to AST-aware remapping'), t('دقيقة جداً ومرجع تاريخي', 'very accurate, the historical reference')],
        ['Package', '`@vitest/coverage-v8`', '`@vitest/coverage-istanbul`'],
      ),
      code('bash', `
        npm i -D @vitest/coverage-v8
        npx vitest run --coverage
      `),
      code('typescript', `
        // vitest.config.ts
        import { defineConfig } from 'vitest/config';

        export default defineConfig({
          test: {
            coverage: {
              provider: 'v8',
              reporter: ['text', 'html', 'lcov', 'json-summary'],
              include: ['src/**/*.{ts,tsx}'],
              exclude: ['src/**/*.d.ts', 'src/**/*.stories.tsx', 'src/main.ts', 'src/generated/**'],
              thresholds: {
                lines: 80,
                functions: 80,
                statements: 80,
                branches: 75,
                'src/domain/**': { branches: 95, lines: 95 },
              },
            },
          },
        });
      `, {
        notes: [
          [8, '`text` للـ terminal، `html` تفتحه في المتصفح (`coverage/index.html`)، `lcov` لـ Codecov/SonarQube، `json-summary` للـ badges.', '`text` for the terminal, `html` to browse (`coverage/index.html`), `lcov` for Codecov/SonarQube, `json-summary` for badges.'],
          [9, 'مهم جداً: من غير `include` الملفات اللي **محدش عمللها import** مش هتظهر في التقرير خالص، فالـ coverage هيبان أعلى من الحقيقة.', 'Crucial: without `include`, files that **no test imports** never appear in the report, so coverage looks higher than it is.'],
          [12, 'لو أي رقم نزل عن الحد، `vitest run --coverage` بيطلع بـ exit code غير صفر والـ CI يفشل.', 'If any metric drops below its threshold, `vitest run --coverage` exits non-zero and CI fails.'],
          [16, 'thresholds بـ glob: الـ business logic المهم ليه حد أعلى من باقي الكود.', 'Glob thresholds: critical business logic gets a stricter bar than the rest.'],
        ],
        output: `
          ERROR: Coverage for branches (71.4%) does not meet global threshold (75%)
          ERROR: Coverage for branches (88.2%) does not meet "src/domain/**" threshold (95%)
        `,
      }),
      version(
        "Vitest 4: الـ v8 provider بقى بيستخدم AST-aware remapping بشكل default فدقته بقت زي Istanbul، واتشالت options قديمة زي `coverage.all` — بقيت تحدد الملفات بـ `coverage.include`. لو بتقرا tutorial قديم فيه `all: true` فده Vitest 3 أو أقدم.",
        "Vitest 4: the v8 provider uses AST-aware remapping by default, making it as accurate as Istanbul, and legacy options such as `coverage.all` were removed — you select files with `coverage.include`. If a tutorial uses `all: true`, it targets Vitest 3 or older.",
      ),
      p(
        "أحياناً فيه كود مينفعش أو مش مستاهل يتختبر (defensive branch مستحيل يحصل، كود خاص بالـ dev). تقدر تستثنيه بـ comment، بس **استخدمه بحساب** واكتب السبب:",
        "Sometimes code cannot or should not be tested (an impossible defensive branch, dev-only code). You can exclude it with a comment, but **use it sparingly** and state the reason:",
      ),
      code('typescript', `
        export function assertNever(x: never): never {
          /* v8 ignore next -- @preserve: unreachable by type system */
          throw new Error('Unexpected value: ' + String(x));
        }

        /* istanbul ignore if -- dev-only logging */
        if (import.meta.env.DEV) {
          console.debug('state', state);
        }
      `, {
        notes: [[2, '`@preserve` بيمنع الـ bundler (esbuild) إنه يشيل الـ comment قبل ما أداة الـ coverage تشوفه.', '`@preserve` stops the bundler (esbuild) from stripping the comment before the coverage tool sees it.']],
      }),
      info(
        "في Jest نفس الأفكار: `jest --coverage`، و `coverageProvider: 'v8' | 'babel'`، و `coverageThreshold: { global: { branches: 75 } }`. والـ Angular CLI بيدعم `ng test --code-coverage`. شوف [[testing-unit-vitest]] و [[testing-angular]].",
        "Jest has the same ideas: `jest --coverage`, `coverageProvider: 'v8' | 'babel'`, and `coverageThreshold: { global: { branches: 75 } }`. The Angular CLI supports `ng test --code-coverage`. See [[testing-unit-vitest]] and [[testing-angular]].",
      ),
    ]),

    // ─────────────── 3
    sec('pest', t('الـ Coverage في Pest و PHPUnit', 'Coverage in Pest and PHPUnit'), [
      p(
        "PHP معندوش coverage built-in زي V8 — محتاج **driver** يتسطب كـ extension: **PCOV** (سريع جداً، line coverage بس) أو **Xdebug** (أبطأ، بس بيدعم branch/path coverage). في الـ CI غالباً PCOV.",
        "PHP has no built-in coverage like V8 — it needs a **driver** extension: **PCOV** (very fast, line coverage only) or **Xdebug** (slower, but supports branch/path coverage). CI usually uses PCOV.",
      ),
      code('bash', `
        # with Xdebug
        XDEBUG_MODE=coverage ./vendor/bin/pest --coverage --min=80

        # Laravel wrapper
        php artisan test --coverage --min=80

        # HTML report
        ./vendor/bin/pest --coverage-html=coverage
      `, {
        notes: [
          [2, '`XDEBUG_MODE=coverage` لازم يتحدد، وإلا Pest هيقولك "No code coverage driver available".', '`XDEBUG_MODE=coverage` must be set, otherwise Pest reports "No code coverage driver available".'],
          [5, '`--min=80` بيفشّل الأمر لو الـ total coverage أقل من 80%.', '`--min=80` fails the command if total coverage is below 80%.'],
        ],
        output: `
          Http/Controllers/OrderController ........................ 92.3 %
          Models/Order ............................................ 100.0 %
          Services/PricingService ........ 18..22, 41 ............. 71.4 %
          ──────────────────────────────────────────────────────────────────
                                                             Total: 84.6 %
        `,
      }),
      code('xml', `
        <!-- phpunit.xml: which files count toward coverage -->
        <source>
          <include>
            <directory>app</directory>
          </include>
          <exclude>
            <directory>app/Console</directory>
            <file>app/Providers/TelescopeServiceProvider.php</file>
          </exclude>
        </source>
      `, {
        notes: [[2, 'الـ `<source>` (PHPUnit 10+) بيحدد مين يدخل الحسبة — زي `include` في Vitest، ومن غيره الملفات اللي محدش لمسها بتختفي.', '`<source>` (PHPUnit 10+) defines what counts — like Vitest `include`; without it, untouched files vanish from the report.']],
      }),
      p(
        "Pest كمان عنده **type coverage** (plugin `pestphp/pest-plugin-type-coverage`): بيقيس نسبة الـ parameters والـ return types اللي ليها types. ده مش test coverage، بس مفيد في مشاريع PHP قديمة. للتفاصيل عن testing Laravel شوف [[testing-laravel]].",
        "Pest also offers **type coverage** (plugin `pestphp/pest-plugin-type-coverage`): the share of parameters and return values that are typed. It is not test coverage, but helps in legacy PHP code. For Laravel testing details see [[testing-laravel]].",
      ),
    ]),

    // ─────────────── 4
    sec('limits', t('الـ Coverage بتثبت إيه ومبتثبتش إيه', 'What coverage does and does not prove'), [
      p(
        "دي أهم نقطة في الدرس: الـ coverage بتقيس إن الكود **اتنفذ**، مش إنه **اتحقق منه**. شوف الـ test ده:",
        "This is the key point of the lesson: coverage measures that code **executed**, not that it was **verified**. Look at this test:",
      ),
      code('typescript', `
        test('shippingFee works', () => {
          shippingFee(100, false);
          shippingFee(600, false);
          shippingFee(100, true);
        });
      `, {
        notes: [[1, 'مفيش ولا `expect` واحدة! ومع ذلك الـ branch coverage = 100%. الـ function ممكن ترجع أي رقم والـ test هينجح.', 'Not a single `expect`! Yet branch coverage is 100%. The function could return anything and the test would pass.']],
        output: 'shipping.ts  |  100 |  100 |  100 |  100 |',
      }),
      table(
        [t('الـ coverage العالية **مش** بتثبت', 'High coverage does **not** prove'), t('الـ coverage الواطية **بتثبت**', 'Low coverage **does** prove')],
        [t('إن الـ assertions صح أو موجودة أصلاً', 'that assertions are correct or even present'), t('إن فيه كود محدش شغّله في أي test', 'that some code was never run by any test')],
        [t('إن الـ edge cases (0، سالب، null، unicode) اتجربت', 'that edge cases (0, negatives, null, unicode) were tried'), t('إن الـ refactor في الأجزاء دي خطر', 'that refactoring those areas is risky')],
        [t('إن الكود بيعمل المطلوب (ممكن الـ requirement نفسه غلط)', 'that the code meets the requirement (the requirement may be wrong)'), t('مكان تبدأ منه تكتب tests', 'where to start writing tests')],
        [t('إن الأجزاء بتشتغل مع بعض (integration)', 'that the pieces work together (integration)'), t('إن فيه منطقة محتاجة اهتمام قبل أي release', 'that an area needs attention before any release')],
        [t('إن الكود **الناقص** موجود (الـ coverage مبتشوفش كود مش مكتوب)', 'that **missing** code exists (coverage cannot see unwritten code)'), t('إن الـ critical paths مكشوفة لو الأرقام الواطية في الـ domain', 'that critical paths are exposed when the low numbers sit in the domain')],
      ),
      warn(
        "**Goodhart's law**: «لما المقياس يبقى هدف، بيبطل يبقى مقياس كويس». لو الإدارة طلبت 90% بأي تمن، الناس هتكتب tests من غير assertions، أو tests لـ getters و DTOs، وهتعمل ignore للحاجات الصعبة. الرقم يطلع والجودة تنزل.",
        "**Goodhart's law**: \"when a measure becomes a target, it ceases to be a good measure.\" If management demands 90% at any cost, people write assertion-free tests, test getters and DTOs, and ignore the hard parts. The number rises while quality falls.",
      ),
      best(
        "استخدم الـ coverage report كـ **خريطة** مش كـ **درجة**: افتح الـ HTML report، دوّر على السطور الحمرا في الـ business logic المهم (تسعير، صلاحيات، payments)، واسأل «لو الـ branch ده باظ، هيحصل إيه؟». لو الإجابة «مصيبة» اكتب له test. لو «ولا حاجة» سيبه.",
        "Use the coverage report as a **map**, not a **grade**: open the HTML report, look for red lines in critical business logic (pricing, permissions, payments), and ask \"if this branch broke, what would happen?\" If the answer is \"disaster\", write a test. If \"nothing\", leave it.",
      ),
    ]),

    // ─────────────── 5
    sec('mutation', t('الـ Mutation Testing: مين بيختبر الـ tests؟', 'Mutation testing: who tests the tests?'), [
      p(
        "الـ mutation testing بيحل بالظبط المشكلة اللي فاتت. الأداة بتعمل نسخ صغيرة متغيرة من الكود بتاعك اسمها **mutants** — تقلب `>` لـ `>=`، `&&` لـ `||`، `+` لـ `-`، ترجع `0` بدل القيمة، تمسح call — وتشغّل الـ tests على كل mutant:",
        "Mutation testing solves exactly that problem. The tool creates small altered copies of your code called **mutants** — flipping `>` to `>=`, `&&` to `||`, `+` to `-`, returning `0` instead of a value, deleting a call — and runs the tests against each one:",
      ),
      diagram(t(`
        flowchart LR
          A["الكود الأصلي"] --> B["mutant: > بقت >="]
          B --> C["شغّل الـ tests"]
          C -->|"test فشل"| D["Killed ✓ الـ tests كويسة"]
          C -->|"كله نجح"| E["Survived ✗ فيه ثغرة في الـ assertions"]
      `, `
        flowchart LR
          A["original code"] --> B["mutant: > becomes >="]
          B --> C["run the tests"]
          C -->|"a test fails"| D["Killed ✓ tests are good"]
          C -->|"all pass"| E["Survived ✗ assertion gap"]
      `), t('دورة حياة الـ mutant', 'Lifecycle of a mutant')),
      p(
        "**Mutation score** = killed ÷ total. ده مقياس أصدق بكتير لجودة الـ tests من الـ coverage، لأن الـ test اللي مفيهوش `expect` مش هيقتل ولا mutant.",
        "**Mutation score** = killed ÷ total. It is a far more honest measure of test quality than coverage, because a test with no `expect` kills no mutants at all.",
      ),
      h('Stryker مع Vitest', 'Stryker with Vitest'),
      code('bash', `
        npm i -D @stryker-mutator/core @stryker-mutator/vitest-runner
        npx stryker run
      `),
      code('json', `
        {
          "testRunner": "vitest",
          "mutate": ["src/domain/**/*.ts", "!src/**/*.test.ts"],
          "reporters": ["clear-text", "html", "progress"],
          "thresholds": { "high": 80, "low": 60, "break": 50 },
          "incremental": true
        }
      `, {
        title: t('stryker.config.json', 'stryker.config.json'),
        notes: [
          [3, 'متعملش mutate للمشروع كله — ابدأ بالـ domain المهم. الـ mutation testing تقيل: كل mutant = تشغيل tests.', 'Do not mutate the whole project — start with critical domain code. Mutation testing is expensive: each mutant means a test run.'],
          [5, '`break: 50` = لو الـ score أقل من 50% الأمر يفشل (يتحط في الـ CI).', '`break: 50` = the run fails below a 50% score (usable as a CI gate).'],
          [6, '`incremental` بيعيد تشغيل الـ mutants اللي اتغير كودها أو الـ tests بتاعتها بس.', '`incremental` re-runs only mutants whose code or tests changed.'],
        ],
        output: `
          #4. [Survived] EqualityOperator
          src/domain/shipping.ts:3:16
          -     const base = total > 500 ? 0 : 30;
          +     const base = total >= 500 ? 0 : 30;

          Mutation score: 66.67% (killed 8, survived 4)
        `,
      }),
      p(
        "الـ mutant اللي فوق «عاش» يعني مفيش test بيجرب `total = 500` بالظبط — الـ boundary. الحل test واحد: `expect(shippingFee(500, false)).toBe(30)`. ده بالظبط نوع الـ bug (off-by-one) اللي الـ coverage مستحيل تكشفه.",
        "The surviving mutant above means no test checks `total = 500` exactly — the boundary. One test fixes it: `expect(shippingFee(500, false)).toBe(30)`. That is exactly the off-by-one bug class coverage can never reveal.",
      ),
      h('Mutation testing في Pest', 'Mutation testing in Pest'),
      code('php', `
        <?php
        // tests/Unit/PricingServiceTest.php
        use App\\Services\\PricingService;

        covers(PricingService::class);

        it('gives free shipping above 500', function () {
            expect((new PricingService)->shipping(600))->toBe(0);
        });

        it('charges 30 at exactly 500', function () {
            expect((new PricingService)->shipping(500))->toBe(30);
        });

        // ./vendor/bin/pest --mutate --min=80 --parallel
      `, {
        notes: [
          [5, '`covers()` بيقول لـ Pest يعمل mutate للـ class ده بس ويشغّل الـ tests دي عليه.', '`covers()` tells Pest to mutate only this class and run these tests against it.'],
          [15, 'الـ mutation testing built-in في Pest 3+، والـ PHPUnit عنده Infection كأداة منفصلة.', 'Mutation testing is built into Pest 3+; PHPUnit users use Infection as a separate tool.'],
        ],
      }),
      tip(
        "متطاردش 100% mutation score. فيه **equivalent mutants**: تغيير مبيغيرش السلوك فعلاً (مثلاً `i < len` لـ `i != len` في loop عادي) ومستحيل تقتلهم. 70–85% على الـ domain المهم رقم ممتاز.",
        "Do not chase a 100% mutation score. **Equivalent mutants** exist: changes that do not actually alter behaviour (e.g. `i < len` to `i != len` in a plain loop) and can never be killed. 70–85% on critical domain code is excellent.",
      ),
    ]),

    // ─────────────── 6
    sec('ci', t('الـ Coverage في الـ CI', 'Coverage in CI'), [
      p(
        "الهدف من الـ gate في الـ CI مش إنك توصل لرقم سحري، الهدف إن الـ coverage **متنزلش** مع الوقت، وإن الكود **الجديد** يتكتب له tests.",
        "The point of a CI gate is not reaching a magic number; it is making sure coverage **does not decline** over time and that **new** code arrives with tests.",
      ),
      code('yaml', `
        # .github/workflows/test.yml
        name: test
        on: [pull_request]
        jobs:
          unit:
            runs-on: ubuntu-latest
            steps:
              - uses: actions/checkout@v4
              - uses: actions/setup-node@v4
                with: { node-version: 22, cache: npm }
              - run: npm ci
              - run: npx vitest run --coverage
              - uses: codecov/codecov-action@v5
                with:
                  files: ./coverage/lcov.info
                  token: \${{ secrets.CODECOV_TOKEN }}
        `, {
        notes: [
          [12, 'الـ thresholds اللي في `vitest.config.ts` هي الـ gate الأساسي: لو نزلت الـ job تفشل.', 'The thresholds in `vitest.config.ts` are the primary gate: if coverage drops, the job fails.'],
          [13, 'Codecov (أو SonarQube/Coveralls) بيعلّق على الـ PR بالـ coverage diff وبيلوّن السطور الجديدة اللي مش متغطية.', 'Codecov (or SonarQube/Coveralls) comments on the PR with the coverage diff and highlights uncovered new lines.'],
        ],
      }),
      code('yaml', `
        # codecov.yml
        coverage:
          status:
            project:
              default:
                target: auto      # compare with the base branch
                threshold: 1%     # allow tiny noise
            patch:
              default:
                target: 80%       # new/changed lines in this PR
        `, {
        notes: [
          [6, '`auto` = ممنوع الـ total coverage ينزل عن الـ main branch (ratchet).', '`auto` = total coverage must not drop below the main branch (a ratchet).'],
          [10, '**patch coverage** هو أهم رقم في مشروع قديم: مش هتقدر توصل الكود القديم لـ 80% النهارده، بس تقدر تطلب إن كل سطر جديد يبقى متغطي.', '**Patch coverage** is the most useful number in a legacy codebase: you cannot lift old code to 80% today, but you can require every new line to be covered.'],
        ],
      }),
      ol(
        ["ابدأ بالرقم **الحالي** كـ threshold (مثلاً 62%) مش برقم مثالي هيكسر الـ CI النهارده.", "Start with the **current** number as the threshold (e.g. 62%), not an ideal number that breaks CI today."],
        ["علّيه تدريجياً (Vitest عنده `thresholds.autoUpdate: true` بيرفع الأرقام في الـ config لوحده لما الـ coverage تتحسن).", "Raise it gradually (Vitest has `thresholds.autoUpdate: true`, which bumps the config numbers automatically as coverage improves)."],
        ["اطلب patch coverage عالي (80%+) على الكود الجديد.", "Require high patch coverage (80%+) on new code."],
        ["شغّل mutation testing على الـ domain المهم بشكل nightly أو incremental، مش في كل PR.", "Run mutation testing on critical domain code nightly or incrementally, not on every PR."],
      ),
      mistake(
        "إنك تحط 100% كـ threshold لمشروع كله. النتيجة: tests تافهة للـ DTOs والـ config، و ignore comments في كل حتة، والناس تكره الـ testing. الأرقام المعقولة في أغلب الفرق: 70–85% lines و 65–80% branches، وأعلى للـ domain.",
        "Setting 100% as a project-wide threshold. Result: trivial tests for DTOs and config, ignore comments everywhere, and a team that hates testing. Reasonable numbers for most teams: 70–85% lines and 65–80% branches, higher for the domain.",
      ),
    ]),

    // ─────────────── 7
    sec('strategy', t('الـ Testing Strategy: Pyramid ولا Trophy؟', 'Testing strategy: pyramid or trophy?'), [
      p(
        "شفنا الـ **Testing Pyramid** في [[testing-intro]]: unit tests كتير تحت، integration أقل، و e2e قليلة فوق. الفكرة إن الـ tests اللي تحت أسرع وأرخص وأثبت. بس فيه نماذج تانية ظهرت مع تغير الأدوات:",
        "We met the **Testing Pyramid** in [[testing-intro]]: many unit tests at the bottom, fewer integration tests, and few e2e tests on top. Lower tests are faster, cheaper and more stable. Other models emerged as tooling changed:",
      ),
      diagram(`
        flowchart TB
          subgraph Pyramid["Testing Pyramid - Mike Cohn"]
            direction TB
            P1["E2E: few"] --- P2["Integration: some"] --- P3["Unit: many"]
          end
          subgraph Trophy["Testing Trophy - Kent C. Dodds"]
            direction TB
            T1["E2E: few"] --- T2["Integration: MOST"] --- T3["Unit: some"] --- T4["Static: TypeScript, ESLint"]
          end
      `, t('الـ Pyramid بيركز على الـ unit، والـ Trophy بيركز على الـ integration وبيضيف static analysis كقاعدة.', 'The pyramid emphasises unit tests; the trophy emphasises integration and adds static analysis as the base.')),
      table(
        [t('النموذج', 'Model'), t('الفكرة', 'Idea'), t('مناسب لـ', 'Fits')],
        ['Pyramid', t('أغلب الـ tests unit سريعة ومعزولة', 'most tests are fast, isolated unit tests'), t('backend فيه business logic تقيل، libraries، algorithms', 'logic-heavy backends, libraries, algorithms')],
        ['Trophy', t('«اكتب tests، مش كتير، أغلبها integration». الـ static types بتمسك جزء كبير من الـ bugs', '"Write tests. Not too many. Mostly integration." Static types catch a large class of bugs'), t('frontend apps (React/Angular) — Testing Library بيختبر الـ component مع الـ children بتوعه', 'frontend apps (React/Angular) — Testing Library tests a component with its children')],
        ['Honeycomb', t('أغلبها integration tests للـ service مع DB حقيقية، وشوية unit للـ logic المعقد', 'mostly service-level integration tests against a real DB, some unit tests for complex logic'), t('microservices وـ APIs بسيطة الـ logic (CRUD)', 'microservices and CRUD-style APIs')],
      ),
      p(
        "مفيش شكل «صح». السؤال الحقيقي: **أنهي test بيديني أكبر ثقة بأقل تكلفة؟** الـ Trophy ظهر لأن أدوات زي Testing Library و Testcontainers و supertest خلّت الـ integration tests سريعة ورخيصة، فالـ tradeoff اتغير.",
        "There is no \"correct\" shape. The real question: **which test gives the most confidence for the least cost?** The trophy emerged because tools like Testing Library, Testcontainers and supertest made integration tests fast and cheap, shifting the tradeoff.",
      ),
      h('استراتيجية عملية لمشروع full-stack', 'A practical strategy for a full-stack project'),
      table(
        [t('الطبقة', 'Layer'), t('هنختبر إيه', 'What to test'), t('الأداة', 'Tool'), t('الكمية', 'Volume')],
        ['Static', t('types، lint، الـ a11y rules', 'types, lint, a11y rules'), 'TypeScript, ESLint, PHPStan', t('كل الكود', 'all code')],
        ['Unit', t('pricing، validation، state machines، utils', 'pricing, validation, state machines, utils'), 'Vitest, Pest', t('كتير للـ logic المعقد', 'many, for complex logic')],
        ['Integration', t('API endpoint + DB حقيقية، component + children + mocked HTTP', 'API endpoint + real DB, component + children + mocked HTTP'), 'supertest, Laravel HTTP tests, Testing Library + MSW', t('الأغلبية في الـ apps', 'the bulk in apps')],
        ['E2E', t('الـ critical user journeys: login، checkout، الدفع', 'critical user journeys: login, checkout, payment'), 'Playwright', t('5–20 سيناريو', '5–20 scenarios')],
        [t('Mutation / Coverage', 'Mutation / Coverage'), t('قياس جودة الـ suite نفسها', 'measuring the suite itself'), 'Stryker, Pest --mutate, Vitest coverage', t('على الـ domain', 'on the domain')],
      ),
      best(
        "قاعدة ذهبية: كل bug يوصل production لازم يتحول لـ test في **أقل طبقة** تقدر تمسكه. لو الـ bug في حساب ← unit test. لو في الـ wiring بين الـ controller والـ DB ← integration. لو في الـ flow بين الصفحات ← e2e. شوف [[testing-node-api]] و [[testing-e2e-playwright]].",
        "Golden rule: every bug that reaches production becomes a test at the **lowest layer** that can catch it. A calculation bug → unit test. A controller-to-DB wiring bug → integration. A cross-page flow bug → e2e. See [[testing-node-api]] and [[testing-e2e-playwright]].",
      ),
      mistake(
        "الـ **Ice-cream cone** (الهرم المقلوب): مئات من الـ e2e tests البطيئة والـ flaky وشوية unit tests. الـ CI بياخد ساعة، والفريق بيعمل retry لحد ما ينجح، وبيبطل يثق في الـ tests.",
        "The **ice-cream cone** (inverted pyramid): hundreds of slow, flaky e2e tests and a handful of unit tests. CI takes an hour, the team retries until green, and nobody trusts the suite any more.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Function فيها `if` من غير `else`، والـ test بيدخل الـ if بس. الـ line coverage 100%. الـ branch coverage كام؟', 'A function has an `if` without `else`, and the test only enters the if. Line coverage is 100%. What is branch coverage?'),
      options: ['100%', '50%', '0%', t('مينفعش يتحسب من غير else', 'cannot be computed without an else')],
      answer: 1,
      explanation: t('الـ `if` ليه اتجاهين: true و false (حتى لو مفيش else مكتوب). الـ test جرب واحد بس، فالـ branch = 1/2 = 50%.', 'An `if` has two directions, true and false (even with no written else). The test took only one, so branches = 1/2 = 50%.'),
      difficulty: 'beginner',
    },
    {
      q: t('Test suite عنده 100% coverage ومع ذلك فيه bug. أنهي تفسير **مش** ممكن؟', 'A suite has 100% coverage yet contains a bug. Which explanation is **not** possible?'),
      options: [t('الـ tests مفيهاش assertions كفاية', 'the tests lack sufficient assertions'), t('فيه boundary case زي 500 بالظبط ماتجربش', 'a boundary case such as exactly 500 was not tried'), t('فيه سطر في الملف ده عمره ما اتنفذ', 'a line in that file never executed'), t('الـ requirement نفسه اتفهم غلط', 'the requirement itself was misunderstood')],
      answer: 2,
      explanation: t('100% coverage معناها بالتعريف إن كل سطر اتنفذ. الباقي كله ممكن، وده بالظبط ليه الـ coverage مش ضمان للجودة.', '100% coverage means by definition every line executed. All the others are possible, which is exactly why coverage does not guarantee quality.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الـ mutant "survived" معناها إيه؟', 'What does a "survived" mutant mean?'),
      options: [t('الأداة فشلت تعمل الـ mutant', 'the tool failed to create it'), t('الكود اتغير والـ tests كلها لسه ناجحة', 'the code was changed and all tests still passed'), t('الـ test عمل timeout', 'a test timed out'), t('الـ mutant ده كود ميت', 'the mutant is dead code')],
      answer: 1,
      explanation: t('الـ mutant عاش = غيرنا سلوك الكود ومحدش لاحظ. يعني فيه assertion ناقصة أو edge case ماتجربش (أو أحياناً equivalent mutant).', 'A surviving mutant means behaviour changed and no test noticed: a missing assertion or untested edge case (or occasionally an equivalent mutant).'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه لازم تحدد `coverage.include` في Vitest؟', 'Why should you set `coverage.include` in Vitest?'),
      options: [t('عشان الـ tests تشتغل أسرع', 'to make tests run faster'), t('عشان الملفات اللي محدش عمللها import تظهر بـ 0% بدل ما تختفي', 'so files no test imports show as 0% instead of disappearing'), t('عشان تشغّل Istanbul بدل v8', 'to switch from v8 to Istanbul'), t('ملوش لازمة', 'it is unnecessary')],
      answer: 1,
      explanation: t('من غير include، التقرير بيشمل بس الملفات اللي اتحملت وقت الـ tests. ملف كامل من غير tests مش هيظهر والنسبة هتطلع مضخمة.', 'Without include, the report only lists files loaded during tests. An entire untested file is invisible and the percentage is inflated.'),
      difficulty: 'intermediate',
    },
    {
      q: t('في مشروع legacy الـ coverage بتاعه 35%، أنهي gate أنسب في الـ CI؟', 'In a legacy project at 35% coverage, which CI gate fits best?'),
      options: [t('global threshold 90% من النهارده', 'a 90% global threshold starting today'), t('مفيش gate خالص', 'no gate at all'), t('patch coverage 80% على الكود الجديد + منع الـ total إنه ينزل', '80% patch coverage on new code + no decline in total'), t('mutation score 100%', 'a 100% mutation score')],
      answer: 2,
      explanation: t('الـ patch coverage بيضمن إن الكود الجديد متختبر، والـ ratchet بيمنع التراجع. والـ total هيطلع لوحده مع الوقت من غير ما تكسر الـ CI النهارده.', 'Patch coverage keeps new code tested and the ratchet prevents regression. The total rises naturally over time without breaking CI today.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('من 100% lines لـ 100% branches', 'From 100% lines to 100% branches'),
      difficulty: 'beginner',
      requirements: [
        t('خد `shippingFee` من الدرس واكتب tests توصلها لـ 100% branch coverage', 'Take `shippingFee` from the lesson and write tests that reach 100% branch coverage'),
        t('ضيف test للـ boundary `total = 500` عشان تقتل الـ mutant `>=`', 'Add a boundary test at `total = 500` to kill the `>=` mutant'),
        t('ظبط `vitest.config.ts` بـ threshold للـ branches 100% على `src/domain/**`', 'Configure `vitest.config.ts` with a 100% branch threshold on `src/domain/**`'),
      ],
      hints: [
        t('عندك branchين: `total > 500` و `isPremium && base > 0` — جرب كل اتجاه.', 'There are two branch points: `total > 500` and `isPremium && base > 0` — try each direction.'),
        t('premium مع طلب كبير بيجرب الحالة اللي `base > 0` فيها false.', 'A premium customer with a large order covers the case where `base > 0` is false.'),
      ],
      expected: t('4–5 tests والتقرير يقول 100 في كل العواميد، و Stryker مفيش mutants عايشة على الملف.', '4–5 tests, the report shows 100 in every column, and Stryker reports no surviving mutants for the file.'),
      solution: {
        lang: 'typescript',
        code: `// src/domain/shipping.test.ts
import { describe, expect, test } from 'vitest';
import { shippingFee } from './shipping';

describe('shippingFee', () => {
  test.each([
    { total: 100, premium: false, fee: 30, why: 'small order, regular' },
    { total: 500, premium: false, fee: 30, why: 'boundary: 500 is NOT free' },
    { total: 501, premium: false, fee: 0, why: 'just above the boundary' },
    { total: 100, premium: true, fee: 15, why: 'premium halves the fee' },
    { total: 600, premium: true, fee: 0, why: 'premium + free shipping stays 0' },
  ])('$why → $fee', ({ total, premium, fee }) => {
    expect(shippingFee(total, premium)).toBe(fee);
  });
});

// vitest.config.ts (excerpt)
// coverage: {
//   provider: 'v8',
//   include: ['src/**/*.ts'],
//   thresholds: { 'src/domain/**': { branches: 100, lines: 100 } },
// }`,
      },
      explanation: t(
        '`test.each` بيخلي كل حالة سطر في جدول، فسهل تشوف الـ branches اتغطت إزاي. حالة 500 و 501 بتقتل mutants الـ `>=` و `>`، وحالة premium مع 600 بتجرب الـ `base > 0` false. بعدها جرب تغير `/ 2` لـ `* 2` — test واحد على الأقل لازم يفشل.',
        '`test.each` turns each case into a table row, making branch coverage easy to see. The 500 and 501 cases kill the `>=` and `>` mutants, and premium with 600 exercises `base > 0` being false. Then change `/ 2` to `* 2` — at least one test must fail.',
      ),
    },
    {
      title: t('صمّم coverage policy لفريق', 'Design a coverage policy for a team'),
      difficulty: 'advanced',
      requirements: [
        t('مشروع Laravel API + React frontend، الـ coverage الحالي 48% backend و 30% frontend', 'A Laravel API + React frontend at 48% backend and 30% frontend coverage'),
        t('اكتب config للـ Pest command في الـ CI ولـ Vitest thresholds', 'Write the CI Pest command and the Vitest thresholds'),
        t('حدد patch coverage، وإيه اللي يتعمله exclude، وإمتى يشتغل الـ mutation testing', 'Define patch coverage, exclusions, and when mutation testing runs'),
      ],
      hints: [t('ابدأ من الأرقام الحالية، مش من المثالية.', 'Start from current numbers, not ideals.')],
      solution: {
        lang: 'yaml',
        code: `# .github/workflows/ci.yml (excerpt)
jobs:
  api:
    steps:
      - uses: shivammathur/setup-php@v2
        with: { php-version: '8.4', coverage: pcov }
      - run: composer install --no-interaction
      - run: ./vendor/bin/pest --parallel --coverage --min=48   # raise by ~5 each quarter
  web:
    steps:
      - run: npm ci
      - run: npx vitest run --coverage   # thresholds live in vitest.config.ts (lines 30, autoUpdate: true)
  mutation-nightly:
    if: github.event_name == 'schedule'
    steps:
      - run: ./vendor/bin/pest --mutate --min=70 --parallel --everything --covered-only
      - run: npx stryker run   # mutate: src/domain/**, break: 60

# codecov.yml
# coverage.status.project.default.target: auto   (no decline vs main)
# coverage.status.patch.default.target: 80%       (new lines must be tested)
# ignore: ["database/migrations", "app/Console", "src/**/*.stories.tsx", "src/generated/**"]`,
      },
      explanation: t(
        'الـ global gates بتبدأ من الأرقام الحالية عشان محدش يتعاقب على كود قديم، والـ patch 80% بيرفع الجودة من الكود الجديد. الـ excludes للحاجات اللي مفيهاش logic (migrations، stories، generated). والـ mutation testing nightly عشان تقيل ومينفعش يعطل كل PR.',
        'Global gates start from today\'s numbers so nobody is punished for old code, while 80% patch coverage raises quality through new code. Exclusions cover logic-free files (migrations, stories, generated code). Mutation testing runs nightly because it is too slow to block every PR.',
      ),
    },
  ],
  interview: [
    {
      q: t('هل 100% code coverage هدف كويس؟', 'Is 100% code coverage a good goal?'),
      a: t(
        'غالباً لأ كهدف عام. الـ coverage بتقيس إن الكود اتنفذ، مش إنه اتحقق منه — test من غير assertions بيدي 100%. ولما يبقى الرقم هدف (Goodhart) الناس بتكتب tests تافهة وبتعمل ignore. الأحسن: branch coverage معقولة (70–85%)، أعلى على الـ domain المهم، patch coverage على الكود الجديد، و mutation testing لقياس جودة الـ assertions. استثناء: libraries صغيرة حرجة (crypto، parsers) ممكن 100% branches يبقى منطقي.',
        'Usually not as a project-wide goal. Coverage measures execution, not verification — an assertion-free test yields 100%. Once the number becomes a target (Goodhart), people write trivial tests and add ignores. Better: reasonable branch coverage (70–85%), higher on critical domain code, patch coverage on new code, and mutation testing to measure assertion quality. Exception: small critical libraries (crypto, parsers) where 100% branches can be sensible.',
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إزاي تعرف إن الـ tests بتاعتك فعلاً بتمسك bugs؟', 'How do you know your tests actually catch bugs?')],
      mistakes: [t('إنك تقول "أيوه، كل ما الرقم يعلى أحسن" من غير ما تذكر الـ assertions', 'Saying "yes, higher is always better" without mentioning assertions')],
    },
    {
      q: t('اشرح الـ mutation testing وليه مبنشغلوش على كل PR.', 'Explain mutation testing and why we do not run it on every PR.'),
      a: t(
        'الأداة بتعمل تعديلات صغيرة في الكود (mutants) زي قلب `>` لـ `>=` أو مسح call، وتشغل الـ tests على كل واحد. لو test فشل الـ mutant اتقتل (كويس)، لو عاش يبقى فيه سلوك متغير محدش لاحظه. الـ mutation score أصدق من الـ coverage. بس التكلفة عالية: N mutants × وقت الـ tests. عشان كده بنشغله على الـ domain بس، incremental أو nightly، وبنستخدم coverage analysis عشان كل mutant يشغل الـ tests اللي بتغطيه بس.',
        'The tool makes small code changes (mutants), such as flipping `>` to `>=` or deleting a call, and runs the tests against each. If a test fails the mutant is killed (good); if it survives, behaviour changed unnoticed. Mutation score is more honest than coverage. But cost is high: N mutants × test time. So we run it on domain code only, incrementally or nightly, using per-test coverage so each mutant runs only the tests that cover it.',
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('Testing pyramid ولا testing trophy؟ هتختار إيه لـ React app بتكلم REST API؟', 'Testing pyramid or trophy? Which would you choose for a React app talking to a REST API?'),
      a: t(
        'للـ React app أميل للـ trophy: TypeScript و ESLint كقاعدة، أغلب الـ tests integration بـ Testing Library + MSW (component مع children بتوعه و HTTP متعمله mock على مستوى الشبكة)، unit tests للـ hooks والـ utils المعقدة، و Playwright لـ 5–10 journeys حرجة. السبب إن أغلب bugs الـ frontend في الـ integration بين components والـ state والـ API، مش في function لوحدها. للـ API نفسه ممكن أميل لـ honeycomb: integration tests على endpoint + DB حقيقية.',
        'For a React app I lean towards the trophy: TypeScript and ESLint as the base, most tests integration-level with Testing Library + MSW (a component with its real children, HTTP mocked at the network layer), unit tests for complex hooks and utils, and Playwright for 5–10 critical journeys. Most frontend bugs live in the integration of components, state and API, not in isolated functions. For the API itself I might lean towards a honeycomb: integration tests on endpoints with a real DB.',
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('الـ coverage نزلت من 82% لـ 79% في PR بيمسح feature قديمة كاملة متختبرة كويس. الـ CI فشل. تعمل إيه؟', 'Coverage dropped from 82% to 79% in a PR that deletes an old, well-tested feature. CI failed. What do you do?'),
      a: t(
        'ده false positive كلاسيكي للـ global thresholds: مسحت كود متغطي فالنسبة نزلت رغم إن مفيش كود غير متختبر اتضاف. الحل الصح: أبص على الـ patch coverage (المفروض N/A أو 100%)، وأوضح في الـ PR، وأنزّل الـ threshold للرقم الجديد بشكل واعي. على المدى الطويل: أعتمد أكتر على patch coverage و `target: auto` مع threshold صغير للـ noise بدل رقم ثابت. اللي **مش** هعمله: أكتب tests تافهة عشان أرجع الرقم.',
        'A classic false positive of global thresholds: deleting covered code lowered the ratio even though no untested code was added. The right move: check patch coverage (should be N/A or 100%), explain it in the PR, and consciously lower the threshold to the new figure. Long term: rely more on patch coverage and `target: auto` with a small noise threshold instead of a fixed number. What I would **not** do: write trivial tests to restore the number.',
      ),
      level: 'advanced',
      kind: 'debugging',
    },
  ],
  related: ['testing-intro', 'testing-unit-vitest', 'testing-tdd', 'testing-laravel', 'testing-node-api', 'testing-e2e-playwright', 'infra', 'se-principles'],
  realWorld: [
    t('Google بتستخدم mutation testing على نطاق واسع، وبتعرض الـ mutants العايشة كـ comments في الـ code review بدل رقم عام.', 'Google uses mutation testing at scale and surfaces surviving mutants as code-review comments rather than a global number.'),
    t('SQLite عنده 100% branch coverage (MC/DC) لأنه شغال في الطيارات والموبايلات — مثال نادر إن 100% يبقى مبرر.', 'SQLite maintains 100% branch (MC/DC) coverage because it runs in aircraft and phones — a rare case where 100% is justified.'),
    t('أغلب المشاريع الـ open source بتستخدم Codecov عشان تعلّق على كل PR بالـ patch coverage.', 'Most open-source projects use Codecov to comment patch coverage on every PR.'),
    t('Laravel و Pest بيستخدموا `--coverage --min` في الـ CI عشان يمنعوا التراجع.', 'Laravel and Pest projects use `--coverage --min` in CI to prevent regressions.'),
  ],
};
export default lesson;
