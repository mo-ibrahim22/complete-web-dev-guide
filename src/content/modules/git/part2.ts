import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'git-merge-conflicts',
    title: t('حل الـ Merge Conflicts', 'Resolving Merge Conflicts'),
    summary: t(
      'الـ conflict بيحصل إمتى وليه، إزاي تقرا الـ conflict markers (بما فيها `diff3`/`zdiff3`)، وخطوات حل آمنة في merge و rebase، وأدوات زي `rerere` و `--ours/--theirs`.',
      'When and why conflicts happen, how to read conflict markers (including `diff3`/`zdiff3`), safe resolution steps during merge and rebase, and tools like `rerere` and `--ours/--theirs`.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['git-merge-rebase'],
    objectives: [
      t('تفهم إمتى Git مايقدرش يدمج أوتوماتيك', 'Understand when Git cannot merge automatically'),
      t('تقرا الـ conflict markers وتعرف أنهي جزء جه منين', 'Read conflict markers and know where each part came from'),
      t('تحل conflicts أثناء merge و rebase وتكمل أو تلغي بأمان', 'Resolve conflicts during merge and rebase, and continue or abort safely'),
      t('تقلل الـ conflicts من الأساس', 'Reduce conflicts in the first place'),
    ],
    sections: [
      sec('why', t('الـ conflict بيحصل ليه؟', 'Why do conflicts happen?'), [
        p(
          "زي ما شفنا في [[git-merge-rebase]]، الـ three-way merge بيقارن الـ **base** (الـ common ancestor) بالفرعين. لو فرع واحد بس غيّر منطقة، Git بياخد التغيير ده. لو **الاتنين** غيروا **نفس السطور** بشكل مختلف، Git مش هيخمن مين صح — بيوقف ويسألك. ده الـ conflict. يعني الـ conflict مش error، ده Git بيقولك \"القرار ده بتاعك\".",
          'As seen in [[git-merge-rebase]], a three-way merge compares the **base** (common ancestor) with both branches. If only one side changed a region, Git takes that change. If **both** changed **the same lines** differently, Git will not guess who is right — it stops and asks. That is a conflict. A conflict is not an error; it is Git saying "this decision is yours".',
        ),
        table(
          [t('الحالة', 'Situation'), t('النتيجة', 'Result')],
          [t('فرع غيّر سطر 10، التاني سطر 50', 'One side edits line 10, the other line 50'), t('merge أوتوماتيك', 'Automatic merge')],
          [t('الاتنين غيروا سطر 10 بنفس الشكل', 'Both edit line 10 identically'), t('merge أوتوماتيك', 'Automatic merge')],
          [t('الاتنين غيروا سطر 10 بشكل مختلف', 'Both edit line 10 differently'), t('content conflict', 'Content conflict')],
          [t('فرع مسح الملف والتاني عدّله', 'One side deletes the file, the other modifies it'), t('modify/delete conflict', 'Modify/delete conflict')],
          [t('الاتنين عملوا rename لنفس الملف لأسماء مختلفة', 'Both rename the same file differently'), t('rename/rename conflict', 'Rename/rename conflict')],
        ),
        warn(
          'Git بيدمج **نصوص** مش **معاني**. ممكن الـ merge يعدي من غير conflict والكود يتكسر (واحد غيّر اسم function والتاني ضاف call للاسم القديم). عشان كده الـ CI بيشغّل الـ tests بعد الـ merge.',
          'Git merges **text**, not **meaning**. A merge can succeed without conflicts and still break the code (one side renames a function, the other adds a call to the old name). That is why CI runs tests after merging.',
        ),
      ]),
      sec('markers', t('قراءة الـ conflict markers', 'Reading conflict markers'), [
        code('bash', `
          $ git merge feature/discount
          Auto-merging src/cart.js
          CONFLICT (content): Merge conflict in src/cart.js
          Automatic merge failed; fix conflicts and then commit the result.

          $ git status
          On branch main
          You have unmerged paths.
            (fix conflicts and run "git commit")
            (use "git merge --abort" to abort the merge)
          Unmerged paths:
                  both modified:   src/cart.js
        `),
        code('javascript', `
          function total(items) {
          <<<<<<< HEAD
            return items.reduce((s, i) => s + i.price * i.qty, 0);
          ||||||| base
            return items.reduce((s, i) => s + i.price, 0);
          =======
            return items.reduce((s, i) => s + i.price, 0) * (1 - discount);
          >>>>>>> feature/discount
          }
        `, {
          notes: [
            ['2-3', '**HEAD** = الفرع اللي انت واقف عليه (ours).', '**HEAD** = the branch you are on (ours).'],
            ['4-5', 'الـ **base** = الأصل قبل ما الاتنين يغيروا — بيظهر بس مع `diff3`/`zdiff3`.', 'The **base** = the original before both changes — shown only with `diff3`/`zdiff3`.'],
            ['6-7', 'الفرع اللي بتدمجه (theirs).', 'The branch being merged (theirs).'],
          ],
        }),
        p(
          "بص على الـ base: الأصل كان `s + i.price`. الـ main ضاف `* i.qty`، والـ feature ضاف الـ discount. الحل الصح **مش** إنك تختار واحد — لازم تجمع النيتين: `items.reduce((s, i) => s + i.price * i.qty, 0) * (1 - discount)`. من غير الـ base كان صعب تعرف مين غيّر إيه.",
          'Look at the base: the original was `s + i.price`. main added `* i.qty`, the feature added the discount. The right resolution is **not** to pick one — combine both intents: `items.reduce((s, i) => s + i.price * i.qty, 0) * (1 - discount)`. Without the base it would be hard to tell who changed what.',
        ),
        code('bash', `
          git config --global merge.conflictStyle zdiff3   # show the base section
          git config --global rerere.enabled true          # remember resolutions
        `),
        version(
          '`zdiff3` متاح من Git 2.35+. زي `diff3` بس بيشيل السطور المشتركة من الـ markers فبيبقى أنضف.',
          '`zdiff3` is available since Git 2.35+. Like `diff3` but it trims common lines out of the markers, so it is cleaner.',
        ),
      ]),
      sec('resolve', t('خطوات الحل', 'Resolution steps'), [
        diagram(`
          flowchart TD
            A["merge / rebase stops: CONFLICT"] --> B["git status: list unmerged files"]
            B --> C["Edit file: combine intents, delete markers"]
            C --> D["Run tests / build"]
            D --> E["git add file"]
            E --> F{"merge or rebase?"}
            F -->|merge| G["git commit"]
            F -->|rebase| H["git rebase --continue"]
            B --> X["Too messy? git merge --abort / git rebase --abort"]
        `),
        code('bash', `
          # Take one whole side for a file (e.g. a generated lockfile)
          git checkout --theirs package-lock.json     # or --ours
          npm install                                  # regenerate properly
          git add package-lock.json

          # Find leftover markers before committing
          git diff --check
          grep -rn '^<<<<<<<\\|^>>>>>>>' src/

          # Visual tool (VS Code, IntelliJ, meld...)
          git mergetool
        `, {
          notes: [
            ['2', 'خلي بالك: في **rebase** المعنى بيتعكس — `--ours` هو الـ branch اللي بتعمل عليه rebase (upstream)، و `--theirs` هو الـ commit بتاعك اللي بيتعاد.', 'Careful: during a **rebase** the meaning flips — `--ours` is the upstream you rebase onto, and `--theirs` is your commit being replayed.'],
            ['3', 'للـ lockfiles: ماتحلّش يدوي — خد نسخة وأعد التوليد.', 'For lockfiles: do not hand-resolve — take one version and regenerate.'],
          ],
        }),
        info(
          'في الـ rebase ممكن تقابل conflicts أكتر من مرة (مرة لكل commit بيتعاد). `rerere` (reuse recorded resolution) بيفتكر حلك ويطبقه أوتوماتيك لو نفس الـ conflict رجع.',
          'During a rebase you may hit conflicts several times (once per replayed commit). `rerere` (reuse recorded resolution) remembers your fix and reapplies it automatically when the same conflict returns.',
        ),
        mistake(
          'تعمل `git add .` و commit وفيه `<<<<<<<` لسه في الكود. Git مش بيمنعك! استخدم `git diff --check` أو pre-commit hook.',
          'Running `git add .` and committing with `<<<<<<<` still in the code. Git does not stop you! Use `git diff --check` or a pre-commit hook.',
        ),
        mistake(
          'تحل الـ conflict باختيار "Accept Current" لكل حاجة عشان تخلص. كده انت مسحت شغل زميلك بصمت.',
          'Resolving by clicking "Accept Current" on everything to get it over with. You just silently deleted your teammate\'s work.',
        ),
      ]),
      sec('prevent', t('تقليل الـ conflicts', 'Preventing conflicts'), [
        ul(
          ['branches قصيرة العمر: ادمج كل يوم أو اتنين بدل أسبوعين.', 'Short-lived branches: merge every day or two instead of every two weeks.'],
          ['اعمل `git pull --rebase` أو `git rebase origin/main` كتير عشان تقابل الـ conflicts وهي صغيرة.', 'Run `git pull --rebase` or `git rebase origin/main` often so you meet conflicts while they are small.'],
          ['Formatter موحد (Prettier) — اختلافات المسافات بتعمل conflicts وهمية.', 'A shared formatter (Prettier) — whitespace differences cause fake conflicts.'],
          ['ماتعملش refactor كبير (rename، move) في نفس الـ PR مع feature؛ اعمله PR لوحده واتفق مع الفريق.', 'Do not combine a large refactor (rename, move) with a feature; ship it as its own PR coordinated with the team.'],
          ['ملفات زي routes/index أو constants المشتركة: رتّب السطور أبجديًا أو قسّمها لملفات.', 'Shared files like route indexes or constants: sort entries alphabetically or split into files.'],
        ),
        best(
          'لو الـ conflict في منطقة مش فاهمها، كلّم صاحب التغيير التاني (`git log -p --merge` بيوريك الـ commits اللي عاملة الـ conflict). 5 دقايق كلام أرخص من bug في production.',
          'If the conflict is in code you do not understand, talk to the other author (`git log -p --merge` shows the conflicting commits). Five minutes of talking is cheaper than a production bug.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إمتى Git بيعمل content conflict؟', 'When does Git raise a content conflict?'),
        options: [
          t('لما فرعين يعدلوا نفس الملف', 'When two branches edit the same file'),
          t('لما فرعين يعدلوا نفس السطور بشكل مختلف عن الـ base', 'When two branches change the same lines differently from the base'),
          t('لما الـ tests تفشل', 'When tests fail'),
          t('في أي rebase', 'On any rebase'),
        ],
        answer: 1,
        explanation: t('تعديل نفس الملف في أماكن مختلفة بيتدمج عادي.', 'Edits to the same file in different places merge cleanly.'),
        difficulty: 'beginner',
      },
      {
        q: t('أثناء `git rebase main`، `git checkout --ours file` بياخد نسخة مين؟', 'During `git rebase main`, whose version does `git checkout --ours file` take?'),
        options: [t('الـ commit بتاعي', 'My commit'), t('نسخة main (اللي بنعمل rebase عليه)', 'main\'s version (the rebase target)'), t('الـ base', 'The base'), t('ولا واحد', 'Neither')],
        answer: 1,
        explanation: t('الـ rebase بيبدأ من main ويعيد commits بتاعتك فوقه، فـ "ours" = main.', 'Rebase starts from main and replays your commits on top, so "ours" = main.'),
        difficulty: 'advanced',
      },
      {
        q: t('إيه فايدة `merge.conflictStyle zdiff3`؟', 'What does `merge.conflictStyle zdiff3` add?'),
        options: [t('بيحل الـ conflicts أوتوماتيك', 'Auto-resolves conflicts'), t('بيعرض الـ base الأصلي بين الجانبين', 'Shows the original base between the two sides'), t('بيلغي الـ merge', 'Aborts the merge'), t('بيعمل rerere', 'Enables rerere')],
        answer: 1,
        explanation: t('معرفة الأصل بتوضح كل جانب غيّر إيه بالظبط.', 'Knowing the original reveals exactly what each side changed.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اعمل conflict وحلّه', 'Create and resolve a conflict'),
        difficulty: 'beginner',
        requirements: [
          t('في repo جديد، اعمل `greet.txt` فيه `Hello` و commit على main.', 'In a new repo, create `greet.txt` containing `Hello` and commit on main.'),
          t('في branch `ar` غيّره لـ `Ahlan`، وفي main غيّره لـ `Hi`.', 'On branch `ar` change it to `Ahlan`; on main change it to `Hi`.'),
          t('ادمج `ar` في main وخلّي النتيجة `Hi / Ahlan`.', 'Merge `ar` into main and make the result `Hi / Ahlan`.'),
        ],
        hints: [t('فعّل `zdiff3` الأول عشان تشوف الـ base.', 'Enable `zdiff3` first to see the base.')],
        expected: t('`git log --graph --oneline` بيوري merge commit، والملف مافيهوش markers.', '`git log --graph --oneline` shows a merge commit and the file has no markers.'),
        solution: { lang: 'bash', code: `git init demo && cd demo
git config merge.conflictStyle zdiff3
echo Hello > greet.txt && git add . && git commit -m "feat: add greeting"
git switch -c ar
echo Ahlan > greet.txt && git commit -am "feat: arabic greeting"
git switch main
echo Hi > greet.txt && git commit -am "feat: shorter greeting"
git merge ar                 # CONFLICT
echo "Hi / Ahlan" > greet.txt
git diff --check             # no leftover markers
git add greet.txt && git commit --no-edit
git log --graph --oneline` },
        explanation: t('`git commit --no-edit` بيستخدم رسالة الـ merge الافتراضية. لاحظ إن الحل جمع النيتين بدل ما يختار واحدة.', '`git commit --no-edit` uses the default merge message. Note the resolution combined both intents rather than choosing one.'),
      },
      {
        title: t('Conflict في نص rebase', 'A conflict mid-rebase'),
        difficulty: 'intermediate',
        requirements: [
          t('branch فيه 3 commits، التاني منهم بيعمل conflict مع main. اعمل rebase وحل الـ conflict.', 'A branch with 3 commits, the second conflicting with main. Rebase and resolve.'),
          t('اشرح الفرق بين `--continue` و `--skip` و `--abort`.', 'Explain `--continue` vs `--skip` vs `--abort`.'),
        ],
        hints: [t('`git status` أثناء الـ rebase بيقولك انت في أنهي commit.', '`git status` during a rebase tells you which commit you are on.')],
        expected: t('history خطّي فوق main والـ 3 commits موجودين.', 'Linear history on top of main with all 3 commits present.'),
        solution: { lang: 'bash', code: `git switch feature
git rebase main
# CONFLICT in commit 2/3
git status                       # "interactive rebase in progress; onto abc123"
# edit the file, remove markers
git add src/file.js
git rebase --continue            # applies commit 2, then commit 3

# --continue : resolved, keep going
# --skip     : drop THIS commit entirely (its changes are lost)
# --abort    : return to exactly where you were before the rebase
git log --oneline --graph main..feature` },
        explanation: t('`--skip` خطير: بيرمي الـ commit كله. استخدمه بس لو الـ commit بقى فاضي أو اتعمل في main خلاص.', '`--skip` is dangerous: it discards the whole commit. Use it only if the commit became empty or already landed in main.'),
      },
    ],
    interview: [
      {
        q: t('الـ merge عدّى من غير conflicts والـ build اتكسر. إزاي ده حصل؟', 'A merge succeeded with no conflicts and the build broke. How?'),
        a: t('Git بيدمج نصوص: فرع غيّر signature لـ function، والتاني ضاف استدعاء جديد بالـ signature القديمة في ملف تاني. مفيش سطور متداخلة فمفيش conflict، بس الكود مش متوافق. الحل: CI بيشغّل build و tests على نتيجة الـ merge (merge queues في GitHub بتضمن ده).', 'Git merges text: one branch changed a function signature, the other added a call with the old signature in another file. No overlapping lines, so no conflict, yet the code is incompatible. Fix: CI builds and tests the merge result (GitHub merge queues guarantee this).'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('إزاي بتتعامل مع conflict في `package-lock.json`؟', 'How do you handle a conflict in `package-lock.json`?'),
        a: t('ماحلّوش بإيدي. آخد نسخة main (`git checkout --theirs` أو `--ours` حسب الموقف)، أحل conflict الـ `package.json` يدوي لو فيه، وبعدين `npm install` يعيد توليد الـ lockfile، وأعمل commit.', 'Never by hand. Take main\'s version (`git checkout --theirs` or `--ours` as appropriate), resolve any `package.json` conflict manually, then run `npm install` to regenerate the lockfile, and commit.'),
        level: 'junior',
        kind: 'scenario',
      },
    ],
    related: ['git-merge-rebase', 'git-branches', 'git-remotes-pull-requests', 'git-workflows-collaboration'],
    realWorld: [
      t('الفرق اللي بتدمج كل يوم (trunk-based) نادرًا بتقابل conflicts كبيرة؛ الـ branches اللي عاشت شهر بتاخد يوم كامل تتحل.', 'Teams merging daily (trunk-based) rarely meet big conflicts; month-old branches can take a full day to reconcile.'),
      t('VS Code و JetBrains فيهم 3-way merge editor بيعرض الـ base والجانبين والنتيجة.', 'VS Code and JetBrains ship a 3-way merge editor showing base, both sides and the result.'),
    ],
  },
];
export default lessons;
