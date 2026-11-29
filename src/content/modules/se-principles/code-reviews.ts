import { t, p, h, ul, ol, code, diagram, table, tip, warn, mistake, best, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'se-principles-code-reviews',
  title: t('الـ Code Reviews والـ Maintainability', 'Code Reviews and Maintainability'),
  summary: t(
    'إزاي تكتب PR سهل يتراجع، وإزاي تراجع كود غيرك بشكل مفيد ومحترم، وإيه اللي فعلاً بيخلي الكود maintainable على مدى سنين.',
    'How to write a PR that is easy to review, how to review others\' code usefully and respectfully, and what actually keeps code maintainable over years.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('جودة الكود على المدى الطويل', 'Long-term Code Quality'),
  prerequisites: ['se-principles-clean-code', 'git'],
  objectives: [
    t('تعرف أهداف الـ code review الحقيقية (مش بس صيد bugs)', 'Know the real goals of code review (not just catching bugs)'),
    t('تجهز PR صغير ومركز بوصف واضح', 'Prepare a small, focused PR with a clear description'),
    t('تكتب review comments مصنفة (blocking / nit / question)', 'Write classified review comments (blocking / nit / question)'),
    t('تأتمت كل اللي ممكن يتأتمت (lint، format، tests، types) في الـ CI', 'Automate everything automatable (lint, format, tests, types) in CI'),
    t('تقيّم الـ maintainability والـ readability بمعايير ملموسة', 'Assess maintainability and readability with concrete criteria'),
  ],
  sections: [
    sec('why', t('ليه بنعمل Code Review؟', 'Why do code reviews?'), [
      p(
        'دراسات زي بتاعة Microsoft و Google لقت إن أكبر فايدة من الـ review مش صيد الـ bugs (ده بيحصل بس أقل من المتوقع)، الفايدة الأكبر: **نشر المعرفة** (أكتر من شخص يفهم كل جزء)، **الحفاظ على consistency** في التصميم، و**التعليم** في الاتجاهين. لو حد واحد بس فاهم الـ payment module وسافر، الفريق في مشكلة — ده اسمه bus factor = 1.',
        'Studies at Microsoft and Google found the biggest benefit of review is not bug catching (that happens, but less than expected). The bigger wins are **knowledge sharing** (more than one person understands each part), **design consistency**, and **teaching** in both directions. If only one person understands the payment module and they leave, the team is stuck — a bus factor of 1.',
      ),
      diagram(t(`
        flowchart LR
          A["Branch + commits"] --> B["فتح PR + وصف"]
          B --> C["CI: lint, types, tests"]
          C -->|"فشل"| A
          C -->|"نجح"| D["Review من زميل"]
          D -->|"طلب تعديلات"| A
          D -->|"Approve"| E["Merge + deploy"]
      `, `
        flowchart LR
          A["Branch + commits"] --> B["Open PR + description"]
          B --> C["CI: lint, types, tests"]
          C -->|"fail"| A
          C -->|"pass"| D["Peer review"]
          D -->|"request changes"| A
          D -->|"approve"| E["Merge + deploy"]
      `), t('دورة حياة الـ Pull Request: الـ CI بيفلتر قبل ما وقت الإنسان يتصرف.', 'Pull request lifecycle: CI filters before human time is spent.')),
    ]),
    sec('author', t('إزاي تكتب PR سهل يتراجع (دورك كـ author)', 'Writing a reviewable PR (your job as author)'), [
      ul(
        ['**صغير**: أقل من ~400 سطر متغير. الأبحاث بتقول إن جودة الـ review بتقع جامد بعد كده.', '**Small**: under ~400 changed lines. Research shows review quality drops sharply beyond that.'],
        ['**غرض واحد**: refactor في PR و feature في PR تاني.', '**One purpose**: refactor in one PR, feature in another.'],
        ['**راجع نفسك الأول**: اقرا الـ diff بنفسك على GitHub قبل ما تطلب review — هتلاقي `console.log` منسي.', '**Self-review first**: read your own diff on GitHub before requesting review — you will find a forgotten `console.log`.'],
        ['**وصف واضح**: إيه وليه، وإزاي تختبره، وصور للـ UI.', '**Clear description**: what and why, how to test it, screenshots for UI.'],
      ),
      code('text', `
        ## What
        Add cursor-based pagination to GET /api/orders.

        ## Why
        Offset pagination timed out for merchants with >200k orders (INC-412).

        ## How
        - New \`cursor\` query param (base64 of created_at + id)
        - Composite index (merchant_id, created_at, id) — migration included
        - \`page\` still accepted for 1 release, logs a deprecation warning

        ## How to test
        1. php artisan migrate && php artisan db:seed --class=BigMerchantSeeder
        2. GET /api/orders?limit=50 then follow \`next_cursor\`

        ## Risk
        Migration builds an index on a 3M-row table: uses ALGORITHM=INPLACE, ~40s on staging.
      `, {
        title: t('قالب وصف PR', 'PR description template'),
        notes: [
          [5, 'الـ "ليه" أهم من الـ "إيه" — الـ diff بيقول إيه، بس مش بيقول ليه.', 'The "why" matters more than the "what" — the diff shows what, never why.'],
          [16, 'قسم المخاطرة بيساعد الـ reviewer يركز في المكان الصح.', 'A risk section helps the reviewer focus on the right place.'],
        ],
      }),
    ]),
    sec('reviewer', t('إزاي تراجع (دورك كـ reviewer)', 'How to review (your job as reviewer)'), [
      h('بتدور على إيه، بالترتيب', 'What to look for, in order'),
      ol(
        ['**الصحة**: هل بيحل المشكلة؟ edge cases؟ null؟ concurrency؟', '**Correctness**: does it solve the problem? Edge cases? Nulls? Concurrency?'],
        ['**الأمان**: input validation، authorization، secrets، SQL injection — شوف [[security]].', '**Security**: input validation, authorization, secrets, SQL injection — see [[security]].'],
        ['**التصميم**: الكود في المكان الصح؟ بيكسر boundaries؟', '**Design**: is the code in the right place? Does it break boundaries?'],
        ['**الـ tests**: بتختبر السلوك ولا التفاصيل؟ فيه test للـ bug اللي اتصلح؟', '**Tests**: do they test behavior or implementation? Is there a test for the fixed bug?'],
        ['**الـ readability**: الأسماء، الحجم، الـ comments.', '**Readability**: names, size, comments.'],
        ['**الـ style**: آخر حاجة — والمفروض الـ linter يكون عملها.', '**Style**: last — and the linter should already have handled it.'],
      ),
      h('صنّف الـ comments بتاعتك', 'Label your comments'),
      table(
        [t('الـ prefix', 'Prefix'), t('المعنى', 'Meaning'), t('مثال', 'Example')],
        ['blocking:', t('لازم يتصلح قبل الـ merge', 'Must be fixed before merge'), t('"blocking: الـ endpoint ده مفيهوش authorization check — أي user يقدر يشوف orders غيره."', '"blocking: this endpoint has no authorization check — any user can read other users\' orders."')],
        ['suggestion:', t('فكرة أحسن، القرار للـ author', 'A better idea; author decides'), t('"suggestion: ممكن `Map` بدل الـ `find` جوه loop؟"', '"suggestion: could a `Map` replace the `find` inside the loop?"')],
        ['question:', t('مش فاهم، مش اعتراض', 'I do not understand; not an objection'), t('"question: ليه الـ timeout 30 ثانية هنا؟"', '"question: why a 30-second timeout here?"')],
        ['nit:', t('تفصيلة صغيرة مش مهمة', 'Tiny, optional detail'), t('"nit: `usr` → `user`"', '"nit: `usr` → `user`"')],
        ['praise:', t('حاجة عجبتك — قولها!', 'Something you liked — say it!'), t('"praise: الـ test ده بيوضح الـ bug جميل."', '"praise: this test captures the bug beautifully."')],
      ),
      tip(
        'علّق على الكود مش على الشخص، واسأل بدل ما تأمر: "إيه رأيك لو استخرجنا ده في function؟" أحسن من "استخرج ده". واقترح كود لما تقدر — GitHub suggestions بتخلي الـ author يعمل apply بضغطة.',
        'Comment on the code, not the person, and ask rather than command: "What do you think about extracting this into a function?" beats "Extract this." Propose code when you can — GitHub suggestions let the author apply with one click.',
      ),
      code('diff', `
        - const user = await db.user.findUnique({ where: { id: req.params.id } });
        + const user = await db.user.findUnique({
        +   where: { id: req.params.id, tenantId: req.auth.tenantId },
        + });
      `, {
        title: t('blocking: الـ query ما كانتش بتعمل scope بالـ tenant (IDOR)', 'blocking: the query was not scoped to the tenant (IDOR)'),
        notes: [[3, 'إضافة `tenantId` بتمنع user من tenant يشوف data tenant تاني بتغيير الـ id في الـ URL.', 'Adding `tenantId` prevents a user from one tenant reading another tenant\'s data by changing the id in the URL.']],
      }),
    ]),
    sec('automate', t('أتمت كل اللي ممكن يتأتمت', 'Automate everything automatable'), [
      p(
        'وقت الإنسان غالي. أي حاجة ممكن الآلة تحكم فيها (format، lint، types، tests، coverage، secret scanning، dependency audit) المفروض تبقى في الـ CI، عشان الـ review يركز على التصميم والمنطق.',
        'Human time is expensive. Anything a machine can judge (format, lint, types, tests, coverage, secret scanning, dependency audit) belongs in CI, so review focuses on design and logic.',
      ),
      code('yaml', `
        # .github/workflows/pr.yml
        name: PR checks
        on: pull_request
        jobs:
          checks:
            runs-on: ubuntu-latest
            steps:
              - uses: actions/checkout@v4
              - uses: actions/setup-node@v4
                with: { node-version: 22, cache: npm }
              - run: npm ci
              - run: npx prettier --check .
              - run: npx eslint . --max-warnings=0
              - run: npx tsc --noEmit
              - run: npx vitest run --coverage
              - run: npm audit --audit-level=high
      `, {
        notes: [
          [13, '`--max-warnings=0` بيمنع تراكم الـ warnings اللي محدش بيقراها.', '`--max-warnings=0` prevents an ever-growing pile of ignored warnings.'],
          [16, 'لـ Laravel: `./vendor/bin/pint --test` و `./vendor/bin/phpstan` و `php artisan test`.', 'For Laravel: `./vendor/bin/pint --test`, `./vendor/bin/phpstan` and `php artisan test`.'],
        ],
      }),
      p(
        'كمان استخدم `CODEOWNERS` عشان الـ PRs اللي بتلمس `payments/` تروح أوتوماتيك لفريق الـ payments، و branch protection يمنع الـ merge من غير approval و CI أخضر.',
        'Also use `CODEOWNERS` so PRs touching `payments/` are automatically assigned to the payments team, and branch protection to block merges without approval and green CI.',
      ),
    ]),
    sec('maintainability', t('الـ Maintainability والـ Readability بمعايير ملموسة', 'Maintainability and readability, concretely'), [
      p(
        'الكود بيتقري أكتر بكتير من ما بيتكتب. الـ maintainability هي: قد إيه سهل حد **جديد** يفهم ويعدّل ويختبر الكود ده من غير ما يكسر حاجة. معايير تقدر تسأل عنها في الـ review:',
        'Code is read far more often than it is written. Maintainability is how easily someone **new** can understand, modify and test this code without breaking things. Criteria you can ask about in review:',
      ),
      table(
        [t('المعيار', 'Criterion'), t('سؤال الـ review', 'Review question'), t('أداة تقيسه', 'Tool that measures it')],
        [t('الـ Complexity', 'Complexity'), t('فيه nesting أكتر من 3 مستويات؟', 'More than three levels of nesting?'), 'ESLint `complexity`, PHPMD'],
        [t('الـ Size', 'Size'), t('function أكبر من شاشة؟', 'A function longer than one screen?'), 'ESLint `max-lines-per-function`'],
        [t('الـ Coupling', 'Coupling'), t('الـ module بيستورد من layers مش المفروض يعرفها؟', 'Does the module import layers it should not know?'), 'dependency-cruiser, Deptrac, Nx boundaries'],
        [t('الـ Testability', 'Testability'), t('أقدر أختبره من غير DB/network؟', 'Can I test it without DB/network?'), t('الـ coverage + سرعة الـ tests', 'Coverage + test speed')],
        [t('الـ Types', 'Types'), t('فيه `any` أو `mixed` من غير سبب؟', 'Any unjustified `any` or `mixed`?'), 'tsc strict, PHPStan level 8+'],
      ),
      warn(
        'الـ metrics أداة مش هدف. لو فرضت coverage 100% الناس هتكتب tests ملهاش قيمة عشان الرقم (Goodhart\'s law).',
        'Metrics are tools, not targets. Mandate 100% coverage and people will write worthless tests to hit the number (Goodhart\'s law).',
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        'الـ "LGTM" السريع على PR كبير من غير ما تشغله أو تفهمه. ده rubber-stamping وبيدي إحساس أمان كاذب.',
        'A quick "LGTM" on a big PR without running or understanding it. That is rubber-stamping and gives false confidence.',
      ),
      mistake(
        'الـ review يقعد 3 أيام. الـ author بيبدأ حاجة تانية والـ context بيضيع. خلي هدف الفريق رد خلال يوم عمل واحد.',
        'Reviews sitting for three days. The author moves on and context is lost. Aim for a first response within one working day.',
      ),
      mistake(
        'خناقات style (tabs vs spaces، مكان الـ brace) في الـ comments. الـ formatter يحسمها ونخلص.',
        'Style arguments (tabs vs spaces, brace placement) in comments. Let the formatter decide and move on.',
      ),
      best(
        'لو الـ discussion عدّى 3 ردود ورا بعض، كلم الشخص (call قصير) وبعدين اكتب الخلاصة في الـ PR للتوثيق.',
        'If a thread passes three back-and-forth replies, talk (a short call) and then write the conclusion in the PR for the record.',
      ),
      best(
        'الـ juniors لازم يراجعوا كمان — مش بس يتراجعلهم. ده أسرع طريقة يتعلموا بيها الـ codebase.',
        'Juniors should review too, not only be reviewed. It is the fastest way to learn the codebase.',
      ),
    ]),
  ],
  quiz: [
    {
      q: t('حسب الدراسات، أكبر فايدة للـ code review؟', 'According to studies, the biggest benefit of code review is…'),
      options: [t('صيد كل الـ bugs', 'Catching all bugs'), t('نشر المعرفة والـ consistency', 'Knowledge sharing and consistency'), t('تحسين الـ performance', 'Improving performance'), t('تقييم الموظفين', 'Evaluating employees')],
      answer: 1,
      explanation: t('صيد الـ bugs بيحصل بس الفايدة الأكبر نشر المعرفة وتقليل الـ bus factor.', 'Bugs are caught, but the larger benefit is knowledge sharing and reducing bus factor.'),
      difficulty: 'beginner',
    },
    {
      q: t('PR فيه 2500 سطر (refactor + feature). أحسن تصرف كـ reviewer؟', 'A 2,500-line PR (refactor + feature). Best reviewer action?'),
      options: [t('Approve عشان الوقت', 'Approve to save time'), t('تطلب يتقسم لـ PRs أصغر', 'Ask for it to be split into smaller PRs'), t('تراجع الـ style بس', 'Review only style'), t('تتجاهله', 'Ignore it')],
      answer: 1,
      explanation: t('مستحيل تراجعه بجد؛ التقسيم بيخلي كل جزء قابل للفهم والـ revert.', 'It cannot be reviewed meaningfully; splitting makes each part understandable and revertible.'),
      difficulty: 'beginner',
    },
    {
      q: t('فين المكان الصح لقرار "single quotes ولا double quotes"؟', 'Where should "single or double quotes" be decided?'),
      options: [t('في كل PR', 'In each PR'), t('في config الـ formatter و CI', 'In formatter config and CI'), t('حسب مزاج الـ reviewer', 'By reviewer preference'), t('في الـ README', 'In the README')],
      answer: 1,
      explanation: t('الأتمتة بتشيل الجدال تماماً.', 'Automation removes the debate entirely.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('راجع الـ PR ده', 'Review this PR'),
      difficulty: 'intermediate',
      requirements: [
        t('اقرا الكود اللي في الحل واكتب 4 comments مصنفة (blocking/suggestion/question/nit)', 'Read the code below and write four labeled comments (blocking/suggestion/question/nit)'),
        t('لازم يكون فيه على الأقل مشكلة أمنية واحدة', 'At least one must be a security issue'),
      ],
      hints: [t('بص على الـ SQL والـ authorization والـ error handling.', 'Look at the SQL, authorization and error handling.')],
      solution: {
        lang: 'typescript',
        code: `// PR under review
app.get('/api/invoices/:id', async (req, res) => {
  const rows = await db.query(\`SELECT * FROM invoices WHERE id = \${req.params.id}\`);
  const inv = rows[0];
  res.json(inv);
});

// Review comments:
// blocking: SQL is built with string interpolation -> SQL injection.
//   Use a parameterized query: db.query('SELECT ... WHERE id = $1', [req.params.id]).
// blocking: no ownership check — any logged-in user can read any invoice (IDOR).
//   Add AND customer_id = $2 with req.user.id.
// suggestion: return 404 when inv is undefined instead of 200 with null.
// question: do we need SELECT * here? The invoice row includes internal_notes.
// nit: 'inv' -> 'invoice'.`,
      },
      explanation: t(
        'المشكلتين الـ blocking أمنيتين وبيتحطوا الأول. الباقي تحسينات بيقررها الـ author. لاحظ إن كل comment فيه "ليه" واقتراح.',
        'The two blocking items are security issues and come first. The rest are improvements the author decides on. Note each comment explains why and proposes a fix.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تتعامل مع reviewer بيرفض الـ PR بتاعك على حاجة شايفها صح؟', 'How do you handle a reviewer rejecting your PR over something you believe is right?'),
      a: t(
        'أفهم الأول: أسأل عن السبب، ممكن يكون عنده context مش عندي. لو لسه مختلفين، نرجع لمعيار موضوعي (style guide، benchmark، مبدأ متفق عليه). لو مفيش، call قصير، ولو مفيش اتفاق tech lead يحسم. والقرار يتكتب في الـ PR.',
        'First understand: ask why; they may have context I lack. If we still disagree, fall back to an objective standard (style guide, benchmark, agreed principle). Failing that, a short call, then the tech lead decides. The outcome is written in the PR.',
      ),
      level: 'junior',
      kind: 'scenario',
    },
    {
      q: t('إيه اللي بتبص عليه أول حاجة في أي PR بتراجعه؟', 'What do you look at first in any PR you review?'),
      a: t(
        'الوصف والـ tests: أفهم الهدف، وأشوف الـ tests بتوصف السلوك المطلوب. بعدين الصحة والأمان (authorization، validation، queries)، بعدين التصميم. الـ style آخر حاجة لأن الـ CI بيعملها.',
        'The description and the tests: understand the goal and see whether tests describe the desired behavior. Then correctness and security (authorization, validation, queries), then design. Style last, because CI handles it.',
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['se-principles-clean-code', 'se-principles-refactoring', 'se-principles-sdlc-agile', 'git', 'testing', 'security'],
  realWorld: [
    t('Google بتطلب "readability approval" من شخص معتمد في كل لغة قبل الـ merge.', 'Google requires a "readability approval" from a certified reviewer per language before merge.'),
    t('GitHub `CODEOWNERS` + branch protection في أغلب الشركات.', 'GitHub `CODEOWNERS` plus branch protection at most companies.'),
    t('أدوات زي Danger.js بتعلّق أوتوماتيك لو الـ PR كبير أو ناقصه tests.', 'Tools like Danger.js auto-comment when a PR is large or missing tests.'),
  ],
};
export default lesson;
