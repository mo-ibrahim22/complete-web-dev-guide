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
  {
    id: 'git-remotes-pull-requests',
    title: t('الـ Remotes والـ Pull Requests والـ Code Review', 'Remotes, Pull Requests and Code Review'),
    summary: t(
      'إزاي الـ remotes والـ remote-tracking branches شغالين، الفرق بين fetch و pull و push، دورة حياة الـ Pull Request على GitHub، وإزاي تكتب PR كويس وتعمل code review محترم.',
      'How remotes and remote-tracking branches work, fetch vs pull vs push, the GitHub Pull Request lifecycle, and how to write a good PR and give a respectful code review.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['git-branches', 'git-merge-rebase'],
    objectives: [
      t('تفهم `origin/main` وعلاقته بـ `main` المحلي', 'Understand `origin/main` and how it relates to local `main`'),
      t('تستخدم fetch و pull و push بأمان (بما فيه `--force-with-lease`)', 'Use fetch, pull and push safely (including `--force-with-lease`)'),
      t('تفتح PR صغير وواضح وتتعامل مع الـ review feedback', 'Open a small, clear PR and handle review feedback'),
      t('تعمل code review بيركز على الحاجات المهمة', 'Give code reviews that focus on what matters'),
    ],
    sections: [
      sec('remotes', t('الـ Remotes و remote-tracking branches', 'Remotes and remote-tracking branches'), [
        p(
          "الـ remote ببساطة **اسم مختصر لـ URL** لنسخة تانية من الـ repo (غالبًا على GitHub). لما تعمل `clone` بيتعمل remote اسمه `origin`. الـ `origin/main` هو **remote-tracking branch**: صورة محلية لآخر حاجة **شفتها** من `main` على السيرفر وقت آخر `fetch`. مش live! لو زميلك عمل push دلوقتي، `origin/main` عندك مش هيتغير لحد ما تعمل fetch.",
          'A remote is simply a **short name for the URL** of another copy of the repo (usually on GitHub). `clone` creates a remote called `origin`. `origin/main` is a **remote-tracking branch**: a local snapshot of what you last **saw** of `main` on the server at your last `fetch`. It is not live! If a teammate pushes now, your `origin/main` does not move until you fetch.',
        ),
        diagram(`
          flowchart LR
            subgraph Server["GitHub: origin"]
              RM["main"]
            end
            subgraph Local["Your machine"]
              OM["origin/main - remote-tracking"]
              LM["main - local branch"]
              WD["Working directory"]
            end
            RM -- "git fetch" --> OM
            OM -- "git merge / rebase" --> LM
            LM -- "git push" --> RM
            LM --> WD
        `, t('`pull` = `fetch` + `merge` (أو `rebase`).', '`pull` = `fetch` + `merge` (or `rebase`).')),
        code('bash', `
          git remote -v                          # list remotes
          git remote add upstream https://github.com/org/project.git   # for forks
          git fetch --prune                      # update origin/*, delete stale ones
          git status                             # "Your branch is behind 'origin/main' by 3 commits"
          git log --oneline main..origin/main    # what will I get?
          git pull --rebase                      # fetch + rebase my local commits on top
          git push -u origin feature/login       # first push: set upstream
        `, {
          notes: [
            ['3', '`fetch` آمن 100% — مش بيلمس الـ working directory ولا الـ branches بتاعتك.', '`fetch` is 100% safe — it never touches your working directory or branches.'],
            ['6', '`--rebase` بيمنع merge commits مالهاش لازمة زي "Merge branch main of github.com/...".', '`--rebase` avoids pointless merge commits like "Merge branch main of github.com/...".'],
            ['7', '`-u` بيربط الـ branch بالـ remote، فبعد كده `git push` و `git pull` من غير arguments.', '`-u` links the branch to the remote, so later `git push` and `git pull` need no arguments.'],
          ],
        }),
        tip(
          'اعمل `git config --global pull.rebase true` و `git config --global fetch.prune true` مرة واحدة وارتاح.',
          'Set `git config --global pull.rebase true` and `git config --global fetch.prune true` once and forget about it.',
        ),
      ]),
      sec('push-safety', t('Push و force push بأمان', 'Pushing and force-pushing safely'), [
        p(
          "لو الـ remote فيه commits انت ماعندكش، الـ push بيترفض (`rejected — fetch first`). Git بيحميك من إنك تمسح شغل حد. بعد ما تعمل rebase لـ branch اتعمله push قبل كده، لازم force push لأن الـ hashes اتغيرت. **ماتستخدمش `--force`**؛ استخدم `--force-with-lease`: بيرفض لو حد ضاف commits على الـ remote من ساعة ما عملت fetch.",
          'If the remote has commits you lack, the push is rejected (`rejected — fetch first`). Git protects you from erasing someone\'s work. After rebasing a branch you already pushed, you must force push because hashes changed. **Do not use `--force`**; use `--force-with-lease`: it refuses if someone added commits to the remote since your last fetch.',
        ),
        code('bash', `
          git rebase origin/main
          git push --force-with-lease        # safe: fails if the remote moved unexpectedly
        `),
        warn(
          'عمرك ما تعمل force push على `main` أو أي branch مشترك. فعّل **branch protection** على GitHub: ممنوع force push، لازم PR، لازم reviews و CI أخضر.',
          'Never force push to `main` or any shared branch. Enable GitHub **branch protection**: no force pushes, PR required, reviews and green CI required.',
        ),
      ]),
      sec('pull-requests', t('الـ Pull Request', 'The pull request'), [
        p(
          "الـ PR (في GitLab اسمه Merge Request) مش feature في Git — ده feature في GitHub. هو طلب: \"راجعوا الـ branch ده وادمجوه في main\". بيجمع الـ diff، الـ discussion، الـ CI checks، والـ approvals في مكان واحد. الـ PR الكويس **صغير** (< 400 سطر تقريبًا)، **بيعمل حاجة واحدة**، وليه وصف بيشرح **ليه** مش بس **إيه**.",
          'A PR (Merge Request in GitLab) is not a Git feature — it is a GitHub feature. It is a request: "review this branch and merge it into main". It gathers the diff, discussion, CI checks and approvals in one place. A good PR is **small** (roughly < 400 lines), **does one thing**, and has a description explaining **why**, not just **what**.',
        ),
        code('text', `
          ## What
          Add coupon codes to checkout (percent and fixed amount).

          ## Why
          Marketing campaign on Dec 1 needs coupons. Closes #482.

          ## How
          - New CouponService validates code + expiry
          - Discount applied before tax (confirmed with finance)

          ## Testing
          - Unit tests for CouponService (12 cases)
          - Manually tested expired / invalid / stacked coupons

          ## Screenshots
          (before / after of the checkout summary)
        `),
        code('bash', `
          # GitHub CLI
          gh pr create --fill --draft          # draft while still working
          gh pr checks                         # CI status
          gh pr ready                          # mark ready for review
          gh pr checkout 482                   # check out someone's PR locally to test it
          gh pr merge --squash --delete-branch
        `),
        table(
          [t('طريقة الـ merge', 'Merge method'), t('الـ history', 'History'), t('مناسبة لـ', 'Good for')],
          ['Merge commit', t('بيحافظ على كل commits + merge commit', 'Keeps every commit + a merge commit'), t('branches طويلة commits بتاعتها نضيفة', 'Long branches with clean commits')],
          ['Squash and merge', t('commit واحد لكل PR', 'One commit per PR'), t('أغلب الفرق؛ main نضيف', 'Most teams; a clean main')],
          ['Rebase and merge', t('commits خطية من غير merge commit', 'Linear commits, no merge commit'), t('commits atomic ومتراجعة كويس', 'Atomic, well-curated commits')],
        ),
      ]),
      sec('code-review', t('الـ Code Review', 'Code review'), [
        h('للـ reviewer', 'For the reviewer'),
        ul(
          ['ابدأ بالصورة الكبيرة: التصميم صح؟ ده المكان الصح للكود؟ وبعدين التفاصيل.', 'Start with the big picture: is the design right? Is this the right place for the code? Then details.'],
          ['ركز على: correctness، security، edge cases، tests، readability. سيب الـ formatting للـ linter.', 'Focus on correctness, security, edge cases, tests and readability. Leave formatting to the linter.'],
          ['اسأل بدل ما تأمر: "إيه رأيك لو استخدمنا Map هنا؟" أحسن من "غيّر ده".', 'Ask rather than order: "What do you think about a Map here?" beats "Change this".'],
          ['وضّح الأهمية: `nit:` للحاجات الصغيرة الاختيارية، و blocking للي لازم يتغير.', 'Signal severity: `nit:` for small optional points, blocking for must-fix issues.'],
          ['قول الحلو كمان — "حلو التقسيم ده" بيبني ثقة.', 'Point out the good parts too — "nice split here" builds trust.'],
        ),
        h('للـ author', 'For the author'),
        ul(
          ['راجع الـ diff بتاعك بنفسك الأول على GitHub قبل ما تطلب review.', 'Review your own diff on GitHub before requesting review.'],
          ['رد على كل comment: اتعمل، أو اشرح ليه لأ. ماتاخدش الـ feedback بشكل شخصي — ده على الكود مش عليك.', 'Reply to every comment: done, or explain why not. Do not take feedback personally — it is about the code, not you.'],
          ['ضيف commits للـ fixes أثناء الـ review (أسهل للـ reviewer)، واعمل squash في الآخر.', 'Add fix-up commits during review (easier for the reviewer) and squash at the end.'],
        ),
        code('text', `
          nit: \`userList\` -> \`users\` reads a bit better, up to you.

          blocking: this query runs inside the loop (N+1). With 500 orders that is
          500 DB calls. Could we load them with one \`WHERE id IN (...)\`?

          question: what happens if \`coupon.expiresAt\` is null?
        `),
        best(
          'استخدم CODEOWNERS عشان الـ reviewers الصح يتضافوا أوتوماتيك، وPR template عشان الوصف يبقى موحد.',
          'Use CODEOWNERS so the right reviewers are added automatically, and a PR template for consistent descriptions.',
        ),
        mistake(
          'PR فيه 3000 سطر. محدش هيراجعه بجد — هياخد "LGTM" وال bugs هتعدي. قسّمه.',
          'A 3000-line PR. Nobody will truly review it — it will get "LGTM" and bugs will slip through. Split it.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`origin/main` بيتحدث إمتى؟', 'When is `origin/main` updated?'),
        options: [t('live مع كل push من أي حد', 'Live on anyone\'s push'), t('لما تعمل fetch أو pull (أو push)', 'When you fetch or pull (or push)'), t('كل ساعة', 'Every hour'), t('عمره ما بيتحدث', 'Never')],
        answer: 1,
        explanation: t('ده snapshot محلي؛ مفيش اتصال بالسيرفر غير مع الأوامر دي.', 'It is a local snapshot; there is no server contact except through those commands.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `--force-with-lease` أحسن من `--force`؟', 'Why is `--force-with-lease` better than `--force`?'),
        options: [t('أسرع', 'Faster'), t('بيرفض لو الـ remote اتغير من آخر fetch، فمش هتمسح شغل حد', 'It refuses if the remote changed since your last fetch, so you do not erase others\' work'), t('مش محتاج permissions', 'Needs no permissions'), t('بيعمل merge أوتوماتيك', 'Merges automatically')],
        answer: 1,
        explanation: t('بيتأكد إن الـ remote لسه عند القيمة اللي انت متوقعها.', 'It checks that the remote is still at the value you expect.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنسب comment في code review لمشكلة performance حقيقية؟', 'The best review comment for a real performance problem?'),
        options: [
          t('"ده غلط."', '"This is wrong."'),
          t('"blocking: الـ query جوه الـ loop (N+1)… ممكن نجمعها في query واحدة؟"', '"blocking: the query is inside the loop (N+1)… could we batch it into one query?"'),
          t('"nit: ممكن تحسن ده"', '"nit: maybe improve this"'),
          t('تعمل approve وتصلحه بعدين', 'Approve and fix it later yourself'),
        ],
        answer: 1,
        explanation: t('بيحدد الأهمية والسبب ويقترح حل.', 'It states severity and cause and proposes a fix.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Fork و PR لمشروع open source', 'Fork and PR to an open-source project'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل fork و clone، وضيف `upstream` remote.', 'Fork and clone, and add an `upstream` remote.'),
          t('اعمل branch، غيّر حاجة صغيرة، وافتح PR.', 'Create a branch, make a small change, open a PR.'),
          t('بعد ما upstream يتحرك، حدّث الـ branch من غير merge commits.', 'After upstream moves, update your branch without merge commits.'),
        ],
        hints: [t('`git rebase upstream/main` وبعدين `--force-with-lease` على الـ fork بتاعك.', '`git rebase upstream/main`, then `--force-with-lease` to your fork.')],
        expected: t('PR بـ history خطي فوق آخر upstream/main.', 'A PR with linear history on top of the latest upstream/main.'),
        solution: { lang: 'bash', code: `gh repo fork org/project --clone
cd project
git remote -v                       # origin = your fork, upstream = org/project
git switch -c docs/fix-typo
# edit README.md
git commit -am "docs: fix typo in install section"
git push -u origin docs/fix-typo
gh pr create --fill

# later, upstream moved:
git fetch upstream
git rebase upstream/main
git push --force-with-lease` },
        explanation: t('`gh repo fork --clone` بيضيف الـ `upstream` لوحده. الـ origin هو الـ fork بتاعك؛ ماعندكش push على upstream.', '`gh repo fork --clone` adds `upstream` automatically. origin is your fork; you have no push rights to upstream.'),
      },
      {
        title: t('راجع PR', 'Review a PR'),
        difficulty: 'intermediate',
        requirements: [
          t('راجع الكود ده واكتب 3 comments بمستويات أهمية مختلفة: `function getUser(id){ return db.query("SELECT * FROM users WHERE id=" + id) }`', 'Review this code and write 3 comments of different severity: `function getUser(id){ return db.query("SELECT * FROM users WHERE id=" + id) }`'),
        ],
        hints: [t('فكر في security أولًا.', 'Think security first.')],
        expected: t('comment blocking عن SQL injection، واحد عن `SELECT *`، و nit عن الـ formatting/naming.', 'A blocking comment on SQL injection, one on `SELECT *`, and a nit on formatting/naming.'),
        solution: { lang: 'text', code: `blocking: string concatenation into SQL allows SQL injection
(id = "1 OR 1=1"). Please use a parameterized query:
db.query('SELECT ... FROM users WHERE id = $1', [id])

suggestion: \`SELECT *\` also returns password_hash. Can we select only the
columns the caller needs?

nit: missing space before \`{\` — Prettier should fix this; is it running in CI?` },
        explanation: t('ترتيب الأهمية مهم: الـ security blocking، الـ data exposure suggestion، والـ style nit — والـ nit نفسه بيشاور على حل منهجي (CI) بدل التعديل اليدوي.', 'Severity ordering matters: security is blocking, data exposure is a suggestion, style is a nit — and the nit points at a systemic fix (CI) rather than manual edits.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `git fetch` و `git pull`؟', 'What is the difference between `git fetch` and `git pull`?'),
        a: t('`fetch` بينزّل الـ objects ويحدّث الـ remote-tracking branches بس — مابيلمسش شغلك. `pull` = `fetch` + merge (أو rebase) في الـ branch الحالي. أنا بعمل fetch وأبص على `git log main..origin/main` لو عايز أشوف قبل ما أدمج.', '`fetch` downloads objects and updates remote-tracking branches only — it never touches your work. `pull` = `fetch` + merge (or rebase) into the current branch. I fetch and inspect `git log main..origin/main` when I want to look before integrating.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه اللي بتدوّر عليه لما تراجع PR؟', 'What do you look for when reviewing a PR?'),
        a: t('بالترتيب: هل بيحل المشكلة الصح (الـ issue)؟ التصميم والمكان؟ correctness و edge cases (null، empty، concurrency)؟ security (input validation، auth، secrets)؟ tests بتغطي السلوك؟ readability والأسماء؟ performance لو في hot path. الـ formatting للـ tools.', 'In order: does it solve the right problem (the issue)? Design and placement? Correctness and edge cases (null, empty, concurrency)? Security (input validation, auth, secrets)? Do tests cover the behavior? Readability and naming? Performance on hot paths. Formatting is for tools.'),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تتعامل مع author مش موافق على comment بتاعك؟', 'How do you handle an author who disagrees with your comment?')],
      },
    ],
    related: ['git-branches', 'git-merge-rebase', 'git-merge-conflicts', 'git-workflows-collaboration', 'git-conventional-commits'],
    realWorld: [
      t('Google بتطلب review على كل change، ودراساتهم لقت إن الـ reviews الصغيرة بتخلص في أقل من ساعة.', 'Google requires review on every change, and their studies found small reviews complete in under an hour.'),
      t('الـ open source كله ماشي بنظام fork + PR.', 'All of open source runs on fork + PR.'),
    ],
  },
];
export default lessons;
