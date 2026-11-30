import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-software-engineering',
    title: t('أسئلة إنترفيو: Software Engineering و SOLID و Testing', 'Interview Questions: Software Engineering, SOLID and Testing'),
    summary: t(
      'SOLID بأمثلة، الـ coupling والـ cohesion، الـ testing pyramid، الـ mocks، الـ refactoring، الـ code review، الـ Git workflows، والـ technical debt.',
      'SOLID with examples, coupling and cohesion, the testing pyramid, mocks, refactoring, code review, Git workflows, and technical debt.',
    ),
    difficulty: 'intermediate',
    minutes: 26,
    group: t('الهندسة', 'Engineering'),
    prerequisites: ['se-principles', 'testing'],
    objectives: [
      t('تشرح كل مبدأ في SOLID بمثال كود مكسور وإصلاحه', 'Explain each SOLID principle with a broken code example and its fix'),
      t('تتكلم عن استراتيجية testing متوازنة وتعرف إمتى الـ mock بيأذي', 'Discuss a balanced testing strategy and know when mocks hurt'),
      t('تجاوب أسئلة الـ process: code review، Git، tech debt، والـ estimation', 'Answer process questions: code review, Git, tech debt, and estimation'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          "الأسئلة دي بتفرق بين حد بيكتب كود \"شغال\" وحد بيكتب كود **يتصان**. الإنترفيور عايز أمثلة من شغلك الحقيقي، مش تعريفات من الكتب. راجع [[se-principles]] و [[testing]] و [[interview-prep-design-patterns]].",
          'These questions separate someone who writes code that "works" from someone who writes **maintainable** code. The interviewer wants examples from your real work, not textbook definitions. Review [[se-principles]], [[testing]] and [[interview-prep-design-patterns]].',
        ),
        table(
          [t('المحور', 'Area'), t('الأسئلة', 'Questions')],
          ['SOLID', t('SRP، OCP، LSP، ISP، DIP بأمثلة', 'SRP, OCP, LSP, ISP, DIP with examples')],
          ['Design', 'Coupling, cohesion, DRY vs WET, composition'],
          ['Testing', 'Pyramid, unit vs integration, mocks, TDD'],
          ['Process', 'Code review, Git flow, CI/CD, tech debt'],
        ),
        tip(
          "حضّر **قصة واحدة** عن refactor عملته (المشكلة، الخطوات، إزاي ضمنت إنك مكسرتش حاجة، والنتيجة بالأرقام). هتنفعك في نص الأسئلة دي.",
          'Prepare **one story** about a refactor you did (the problem, the steps, how you ensured nothing broke, and the result in numbers). It will serve half of these questions.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('اشرح الـ Single Responsibility Principle بمثال.', 'Explain the Single Responsibility Principle with an example.'),
        a: t(
          "الصياغة الأدق: الـ module لازم يكون له **سبب واحد يتغير** — يعني يخدم **actor** واحد. مثال: `InvoiceService` بيحسب الضرايب، وبيعمل PDF، وبيبعت إيميل. فريق المحاسبة يغير قواعد الضرايب، فريق التصميم يغير شكل الـ PDF، فريق الـ ops يغير الـ mail provider — تلات أسباب للتغيير في ملف واحد ⇒ conflicts وbugs. الحل: `TaxCalculator` و `InvoicePdfRenderer` و `InvoiceMailer`، والـ service ينسق. SRP مش معناه \"function بتعمل حاجة واحدة\" — ده مبدأ تاني.",
          'The precise wording: a module should have **one reason to change** — it serves one **actor**. Example: `InvoiceService` calculates taxes, renders a PDF and sends an email. Accounting changes tax rules, design changes the PDF layout, ops changes the mail provider — three reasons to change one file => conflicts and bugs. The fix: `TaxCalculator`, `InvoicePdfRenderer` and `InvoiceMailer`, with the service orchestrating. SRP does not mean "a function does one thing" — that is a different guideline.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تعرف إن class كسر SRP من الـ git history؟', 'How can git history tell you a class violates SRP?')],
        mistakes: [t('تقسيم كل method في class لوحده (over-splitting)', 'Splitting every method into its own class (over-splitting)')],
      },
      {
        q: t('Liskov Substitution: إيه المثال الكلاسيكي وإزاي بيظهر في الكود الحقيقي؟', 'Liskov Substitution: what is the classic example and how does it show up in real code?'),
        a: t(
          "LSP: أي subtype لازم ينفع مكان الـ base type من غير ما يكسر توقعات الـ caller. الكلاسيكي: `Square extends Rectangle` — `setWidth` بيغير الـ height كمان، فكود متوقع `area = w * h` بيبوظ. في الكود الحقيقي: `ReadOnlyRepository extends Repository` و `save()` بترمي `NotSupportedError`؛ أو subclass بيقوي الـ preconditions (بيرفض input الـ base كان بيقبله) أو بيضعف الـ postconditions. العلامة: `if (x instanceof Special)` في الـ caller. الحل: interfaces أصغر (ISP) أو composition بدل inheritance.",
          'LSP: any subtype must be usable wherever the base type is expected without breaking the caller\'s expectations. Classic: `Square extends Rectangle` — `setWidth` also changes height, so code expecting `area = w * h` breaks. In real code: `ReadOnlyRepository extends Repository` where `save()` throws `NotSupportedError`; or a subclass strengthens preconditions (rejects input the base accepted) or weakens postconditions. The tell: `if (x instanceof Special)` in the caller. Fix: smaller interfaces (ISP) or composition over inheritance.',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `// Violates LSP
class FileStore { write(path: string, data: string) { /* ... */ } }
class ReadOnlyStore extends FileStore {
  write() { throw new Error('read only'); } // callers of FileStore break
}

// Fix: segregate capabilities
interface Readable { read(path: string): string; }
interface Writable { write(path: string, data: string): void; }
class LocalStore implements Readable, Writable { /* ... */ }
class ArchiveStore implements Readable { /* ... */ }` },
        followUps: [t('علاقة LSP بالـ covariance والـ contravariance في TypeScript؟', 'How does LSP relate to covariance and contravariance in TypeScript?')],
        mistakes: [t('شرح LSP بتعريف رياضي من غير مثال عملي', 'Explaining LSP with a formal definition and no practical example')],
      },
      {
        q: t('Coupling و Cohesion: إيه المطلوب وليه؟', 'Coupling and cohesion: what do we want and why?'),
        a: t(
          "عايزين **low coupling** (الـ modules مش معتمدة على تفاصيل بعض، فتغيير واحد مايجرّش تغيير في الباقي) و **high cohesion** (الحاجات اللي بتتغير مع بعض قاعدة مع بعض). أنواع coupling سيئة: content coupling (module بيلمس internals تاني)، shared global state، temporal coupling (لازم تنادي `init()` قبل `run()`). القياس العملي: لما تعمل feature، كام ملف في كام module اتغير؟ لو التغيير بيترشح في كل حتة ⇒ coupling عالي. تنظيم الكود **by feature** (orders/، users/) غالبًا بيدي cohesion أعلى من **by layer** (controllers/، services/).",
          'We want **low coupling** (modules do not depend on each other\'s details, so changing one does not ripple) and **high cohesion** (things that change together live together). Bad coupling kinds: content coupling (touching another module\'s internals), shared global state, temporal coupling (must call `init()` before `run()`). Practical measure: when you build a feature, how many files in how many modules change? If changes ripple everywhere => high coupling. Organizing code **by feature** (orders/, users/) usually gives higher cohesion than **by layer** (controllers/, services/).',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('DRY ممكن يزود الـ coupling إزاي؟', 'How can DRY increase coupling?')],
        mistakes: [t('توحيد كودين متشابهين بالصدفة بس بيخدموا أغراض مختلفة', 'Merging two accidentally similar pieces of code that serve different purposes')],
      },
      {
        q: t('اشرح الـ testing pyramid. وإيه رأيك في الـ testing trophy؟', 'Explain the testing pyramid. What do you think of the testing trophy?'),
        a: t(
          "الـ **pyramid**: unit tests كتير (سريعة ورخيصة)، integration أقل، و E2E قليلة (بطيئة وflaky بس بتدي أعلى ثقة). الـ **trophy** (Kent C. Dodds) بيقول إن الـ integration tests بتدي أحسن نسبة ثقة/تكلفة، خصوصًا في الفرونت (render component مع الـ children الحقيقيين بدل mock لكل حاجة)، مع static analysis (TypeScript، ESLint) كأساس. رأيي: الشكل يعتمد على الكود — business logic معقدة (pricing) ⇒ unit tests كتير؛ CRUD API ⇒ integration tests ضد DB حقيقية (Testcontainers) أهم؛ و E2E للـ critical flows بس (login، checkout).",
          'The **pyramid**: many unit tests (fast, cheap), fewer integration tests, and few E2E tests (slow and flaky but highest confidence). The **trophy** (Kent C. Dodds) argues integration tests give the best confidence-to-cost ratio, especially on the frontend (render a component with real children instead of mocking everything), with static analysis (TypeScript, ESLint) as the base. My view: the shape depends on the code — complex business logic (pricing) => many unit tests; a CRUD API => integration tests against a real DB (Testcontainers) matter more; and E2E only for critical flows (login, checkout).',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تتعامل مع flaky test؟', 'How do you deal with a flaky test?')],
        mistakes: [t('استهداف 100% coverage كهدف بحد ذاته', 'Targeting 100% coverage as a goal in itself')],
      },
      {
        q: t('إمتى الـ mocks بتأذي الـ tests؟', 'When do mocks hurt tests?'),
        a: t(
          "لما تعمل mock لحاجات **إنت بتملكها** وبتختبر **الـ implementation مش الـ behavior**: test بيتأكد إن `repo.save` اتنادت بـ arguments معينة — أي refactor بيكسر الـ test حتى لو السلوك صح (brittle tests)، وفي نفس الوقت الـ test ممكن يعدي والكود مكسور لأن الـ mock مش شبه الحقيقي. القاعدة: mock عند **حدود السيستم** (HTTP خارجي، الساعة، random، email) — ويفضل fakes (in-memory repo) على mocks. تحقق من **النتيجة** (الـ state أو الـ output) بدل ما تتحقق من الـ calls، إلا لو الـ call نفسه هو الـ behavior (بعتنا إيميل؟).",
          'When you mock things **you own** and test **implementation instead of behavior**: a test asserting `repo.save` was called with specific arguments breaks on every refactor even when behavior is correct (brittle tests), while it can pass with broken code because the mock is unlike the real thing. Rule: mock at **system boundaries** (external HTTP, the clock, randomness, email) — and prefer fakes (an in-memory repo) over mocks. Assert on **outcomes** (state or output) rather than calls, unless the call itself is the behavior (did we send an email?).',
        ),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'typescript', code: `// Brittle: asserts implementation details
expect(repo.save).toHaveBeenCalledWith(expect.objectContaining({ status: 'paid' }));

// Robust: asserts behavior through a fake
const repo = new InMemoryOrderRepo();
await new PayOrder(repo, fakeGateway).execute('o1');
expect((await repo.findById('o1'))!.status).toBe('paid');` },
        followUps: [t('الفرق بين stub و mock و fake و spy؟', 'Difference between a stub, mock, fake and spy?')],
        mistakes: [t('mock للـ ORM نفسه في كل test', 'Mocking the ORM itself in every test')],
      },
      {
        q: t('TDD: بتستخدمه؟ وإمتى مابيبقاش مناسب؟', 'TDD: do you use it? When is it not a good fit?'),
        a: t(
          "TDD = Red (test فاشل) ← Green (أقل كود يعديه) ← Refactor. ممتاز لـ: business logic واضحة الـ inputs/outputs، إصلاح bugs (اكتب test بيعيد إنتاج الـ bug الأول — ده أهم استخدام عملي)، والـ algorithms. مش مناسب قوي لـ: exploration/prototyping لما مش عارف الشكل النهائي، والـ UI اللي بيتغير بصريًا. إجابة صادقة زي \"بستخدمه دايمًا لإصلاح الـ bugs وللـ domain logic، ومش في الـ spikes\" أقوى بكتير من \"أيوه دايمًا\".",
          'TDD = Red (failing test) -> Green (minimal code to pass) -> Refactor. Great for: business logic with clear inputs/outputs, bug fixes (first write a test that reproduces the bug — the most valuable practical use), and algorithms. Less suited to: exploration/prototyping when you do not know the final shape, and visually evolving UI. An honest answer like "I always use it for bug fixes and domain logic, not for spikes" is far stronger than "yes, always".',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه الفايدة من رؤية الـ test فاشل الأول؟', 'What is the value of seeing the test fail first?')],
        mistakes: [t('كتابة الـ test بعد الكود وتعديله لحد ما يعدي على الكود الحالي', 'Writing the test after the code and tweaking it until it passes on current code')],
      },
      {
        q: t('ورثت legacy code مفيهوش tests ومحتاج تعدل فيه. هتعمل إيه؟', 'You inherited legacy code with no tests and must change it. What do you do?'),
        a: t(
          "1) **Characterization tests**: اكتب tests بتسجل السلوك الحالي زي ما هو (حتى لو غريب) حوالي الجزء اللي هتغيره — snapshot للـ output لـ inputs مختلفة. 2) لاقي **seams**: أماكن تقدر تحقن فيها dependency (extract parameter، extract method) عشان تعزل الـ DB والـ HTTP. 3) غيّر بخطوات صغيرة، كل خطوة commit والـ tests خضرا. 4) **Strangler fig** للأجزاء الكبيرة: كود جديد جنب القديم وحوّل الـ traffic تدريجيًا (feature flag). 5) **Boy scout rule**: سيب الكود أنضف شوية مع كل تعديل، من غير rewrite كامل — الـ rewrites الكاملة بتفشل غالبًا لأنها بتضيع الـ edge cases المتخبية في الكود القديم.",
          '1) **Characterization tests**: write tests that pin current behavior as-is (even if odd) around the area you will change — snapshot outputs for varied inputs. 2) Find **seams**: places to inject a dependency (extract parameter, extract method) to isolate DB and HTTP. 3) Change in small steps, each a commit with green tests. 4) **Strangler fig** for large parts: new code beside the old, shifting traffic gradually (feature flag). 5) **Boy scout rule**: leave the code slightly cleaner with each change, no big-bang rewrite — full rewrites usually fail because they lose the edge cases hidden in old code.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إزاي تقنع المانجر بوقت للـ refactoring؟', 'How do you convince your manager to allocate refactoring time?')],
        mistakes: [t('اقتراح rewrite كامل من أول يوم', 'Proposing a full rewrite on day one')],
      },
      {
        q: t('بتبص على إيه في الـ code review؟', 'What do you look for in a code review?'),
        a: t(
          "بالترتيب: 1) **صح؟** هل بيحل المشكلة، والـ edge cases (null، empty، concurrency، errors). 2) **Design**: هل في المكان الصح، هل بيضيف coupling. 3) **Security**: input validation، authz، secrets، injection. 4) **Tests**: بيختبروا السلوك؟ 5) **Readability**: أسماء، تعقيد. 6) الـ style يسيبه للـ linter/formatter — مش مكانه review. الأسلوب: أسئلة بدل أوامر (\"إيه رأيك لو...؟\")، فرّق بين blocking و nit، وPRs صغيرة (أقل من 400 سطر) عشان الـ review يبقى حقيقي.",
          'In order: 1) **Correct?** Does it solve the problem, edge cases (null, empty, concurrency, errors). 2) **Design**: right place, does it add coupling. 3) **Security**: input validation, authz, secrets, injection. 4) **Tests**: do they test behavior? 5) **Readability**: naming, complexity. 6) Style is for the linter/formatter, not reviewers. Tone: questions over commands ("what do you think about..."), distinguish blocking from nits, and keep PRs small (under ~400 lines) so the review is real.',
        ),
        level: 'junior',
        kind: 'scenario',
        followUps: [t('حد senior رفض الـ PR بتاعك وانت شايف إنك صح. تعمل إيه؟', 'A senior rejected your PR and you believe you are right. What do you do?')],
        mistakes: [t('review مركز على الـ formatting بس', 'Reviews focused only on formatting')],
      },
      {
        q: t('Git: merge vs rebase؟ و trunk-based vs GitFlow؟', 'Git: merge vs rebase? Trunk-based vs GitFlow?'),
        a: t(
          "**Merge** بيحافظ على الـ history زي ما حصل ويعمل merge commit. **Rebase** بيعيد كتابة الـ commits فوق الـ base فيبقى الـ history خطي ونضيف — بس **ماتعملش rebase لـ branch مشترك اتعمله push** (بيغير الـ hashes ويبوظ شغل الناس). عمليًا: rebase الـ feature branch بتاعك على main قبل الـ PR، و squash merge أو merge commit في main حسب سياسة الفريق. **GitFlow** (develop، release، hotfix branches) مناسب لـ releases مجدولة (mobile، on-prem). **Trunk-based** (branches قصيرة جدًا + feature flags + CI قوي) هو الأنسب للـ continuous deployment وبيقلل الـ merge hell.",
          '**Merge** preserves history as it happened with a merge commit. **Rebase** rewrites commits onto the base for a clean linear history — but **never rebase a shared, pushed branch** (it changes hashes and breaks others\' work). In practice: rebase your feature branch onto main before the PR, then squash-merge or merge-commit into main per team policy. **GitFlow** (develop, release, hotfix branches) suits scheduled releases (mobile, on-prem). **Trunk-based** (very short-lived branches + feature flags + strong CI) suits continuous deployment and reduces merge hell.',
        ),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'bash', code: `git switch feature/checkout
git fetch origin
git rebase origin/main          # replay my commits on latest main
# fix conflicts, then:
git rebase --continue
git push --force-with-lease     # safer than --force: fails if remote moved` },
        followUps: [t('إزاي تلاقي الـ commit اللي دخّل bug؟ (`git bisect`)', 'How do you find the commit that introduced a bug? (`git bisect`)')],
        mistakes: [t('`git push --force` على main', '`git push --force` on main')],
      },
      {
        q: t('إزاي تتعامل مع الـ technical debt؟', 'How do you handle technical debt?'),
        a: t(
          "مش كل debt وحش — أحيانًا debt **مقصود** عشان نلحق launch، بشرط نسجله. الخطوات: 1) **اعمله visible**: tickets في الـ backlog بالتأثير (\"كل feature في الـ billing بتاخد 2x وقت\"، \"3 incidents الشهر ده\"). 2) **أولوية بالتأثير**: الـ debt في كود بيتغير كتير أهم من debt في كود محدش بيلمسه (hotspots = churn × complexity). 3) **ادفع تدريجيًا**: 15–20% من كل sprint، أو اربطه بـ features بتلمس نفس المنطقة. 4) **امنع debt جديد**: linting، reviews، ADRs. الكلام مع الـ business لازم يبقى بلغة السرعة والمخاطر، مش \"الكود وحش\".",
          'Not all debt is bad — sometimes it is **deliberate** to hit a launch, provided it is recorded. Steps: 1) **Make it visible**: backlog tickets stating impact ("every billing feature takes 2x", "3 incidents this month"). 2) **Prioritize by impact**: debt in frequently changed code matters more than debt in code nobody touches (hotspots = churn × complexity). 3) **Pay incrementally**: 15–20% of each sprint, or bundle it with features touching the same area. 4) **Prevent new debt**: linting, reviews, ADRs. Talk to the business in terms of speed and risk, not "the code is ugly".',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إيه هو الـ ADR؟', 'What is an ADR?')],
        mistakes: [t('طلب "sprint للـ refactoring" من غير ربطه بأي نتيجة business', 'Asking for a "refactoring sprint" without tying it to any business outcome')],
      },
    ],
    related: ['se-principles', 'testing', 'git', 'interview-prep-design-patterns', 'interview-prep-strategy'],
    realWorld: [
      t('الأسئلة دي بتيجي كتير في الـ "engineering practices" أو الـ "hiring manager" round، والإجابة بقصص حقيقية بأرقام هي اللي بتفرق.', 'These questions often come in the "engineering practices" or hiring-manager round, and answering with real stories and numbers makes the difference.'),
      t('Google بتعتمد trunk-based development على monorepo ضخم؛ وأغلب شركات الـ SaaS بتعمل كده مع feature flags.', 'Google uses trunk-based development on a huge monorepo; most SaaS companies do the same with feature flags.'),
    ],
  },
];
export default lessons;
