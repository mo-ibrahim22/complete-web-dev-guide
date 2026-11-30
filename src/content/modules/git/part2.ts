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
  {
    id: 'git-workflows-collaboration',
    title: t('الـ Git Workflows والشغل في فريق', 'Git Workflows and Team Collaboration'),
    summary: t(
      'مقارنة GitHub Flow و trunk-based development و Git Flow، الـ feature flags، الـ branch protection والـ CI، الـ releases والـ tags، وقواعد الشغل اليومي في فريق.',
      'Comparing GitHub Flow, trunk-based development and Git Flow, feature flags, branch protection and CI, releases and tags, and day-to-day team rules.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['git-remotes-pull-requests', 'git-merge-conflicts'],
    objectives: [
      t('تشرح GitHub Flow و trunk-based و Git Flow وتختار المناسب', 'Explain GitHub Flow, trunk-based and Git Flow and pick the right one'),
      t('تفهم دور الـ feature flags في الدمج بدري', 'Understand how feature flags enable early merging'),
      t('تعمل releases بـ tags و semantic versioning', 'Cut releases with tags and semantic versioning'),
      t('تظبط branch protection و CI يحموا main', 'Configure branch protection and CI to guard main'),
    ],
    sections: [
      sec('github-flow', t('GitHub Flow', 'GitHub Flow'), [
        p(
          "أبسط workflow وأكتر واحد منتشر: `main` دايمًا **deployable**. أي شغل = branch قصير من main ⇒ commits ⇒ PR ⇒ review + CI ⇒ merge ⇒ deploy. مفيش branches تانية طويلة العمر. مناسب جدًا للـ web apps اللي بتعمل deploy كتير.",
          'The simplest and most common workflow: `main` is always **deployable**. Any work = a short branch from main => commits => PR => review + CI => merge => deploy. No other long-lived branches. Ideal for web apps that deploy frequently.',
        ),
        diagram(`
          gitGraph
            commit id: "init"
            branch feature/login
            commit id: "form"
            commit id: "validation"
            checkout main
            merge feature/login id: "PR #12"
            branch fix/typo
            commit id: "typo"
            checkout main
            merge fix/typo id: "PR #13"
            commit id: "deploy"
        `),
      ]),
      sec('trunk-based', t('Trunk-based development', 'Trunk-based development'), [
        p(
          "نسخة أكثر تطرفًا: الكل بيدمج في `main` (الـ trunk) **مرة في اليوم على الأقل**، بـ branches عمرها ساعات. طب لو الـ feature محتاجة أسبوعين؟ بتدمج الكود **مقفول** ورا **feature flag**. الكود موجود في production بس مش ظاهر للمستخدمين لحد ما تفتح الـ flag. ده بيقضي على الـ merge hell وبيسمح بـ continuous deployment.",
          'A more extreme form: everyone merges into `main` (the trunk) **at least daily**, with branches living hours. What if a feature takes two weeks? You merge the code **switched off** behind a **feature flag**. It ships to production but stays invisible to users until the flag is turned on. This eliminates merge hell and enables continuous deployment.',
        ),
        code('javascript', `
          // Feature flag: code is merged, but dark
          if (flags.isEnabled('new-checkout', { userId: user.id })) {
            renderNewCheckout();
          } else {
            renderLegacyCheckout();
          }
        `, {
          notes: [['2', 'ممكن تفتحه لـ 5% من المستخدمين الأول (gradual rollout) وتقفله فورًا لو فيه مشكلة من غير deploy.', 'You can enable it for 5% of users first (gradual rollout) and turn it off instantly without a deploy.']],
        }),
        warn(
          'الـ feature flags دين تقني: لازم تمسح الـ flag والكود القديم بعد ما الـ feature تستقر، غير كده الكود هيتملي `if`s ميتة.',
          'Feature flags are technical debt: remove the flag and old code once the feature is stable, or the codebase fills with dead `if`s.',
        ),
      ]),
      sec('git-flow', t('Git Flow ومقارنة', 'Git Flow and comparison'), [
        p(
          "الـ **Git Flow** (2010) فيه `main` للـ releases و `develop` للتطوير، و branches `feature/*` و `release/*` و `hotfix/*`. مناسب لمنتجات ليها **versions متعددة مدعومة** في نفس الوقت (desktop apps، mobile، libraries) وإصدارات مجدولة. للـ web apps الحديثة غالبًا تقيل زيادة — حتى كاتبه الأصلي قال كده.",
          '**Git Flow** (2010) has `main` for releases and `develop` for development, plus `feature/*`, `release/*` and `hotfix/*` branches. It suits products with **several supported versions** at once (desktop apps, mobile, libraries) and scheduled releases. For modern web apps it is usually too heavy — even its original author says so.',
        ),
        table(
          ['', 'GitHub Flow', 'Trunk-based', 'Git Flow'],
          [t('branches طويلة', 'Long-lived branches'), 'main', 'main', 'main + develop'],
          [t('عمر الـ feature branch', 'Feature branch life'), t('أيام', 'Days'), t('ساعات', 'Hours'), t('أسابيع', 'Weeks')],
          [t('الـ release', 'Release'), t('كل merge', 'Every merge'), t('مستمر + flags', 'Continuous + flags'), t('release branches مجدولة', 'Scheduled release branches')],
          [t('الـ conflicts', 'Conflicts'), t('قليلة', 'Few'), t('نادرة', 'Rare'), t('كتير', 'Frequent')],
          [t('مناسب لـ', 'Best for'), t('أغلب الـ web teams', 'Most web teams'), t('فرق ناضجة بـ CI قوي', 'Mature teams with strong CI'), t('mobile/desktop/libraries', 'Mobile/desktop/libraries')],
        ),
      ]),
      sec('releases', t('Releases و tags و protection', 'Releases, tags and protection'), [
        p(
          "الـ **tag** اسم ثابت لـ commit (مابيتحركش زي الـ branch). بنستخدمه للـ releases مع **Semantic Versioning**: `MAJOR.MINOR.PATCH` — MAJOR لـ breaking changes، MINOR لـ features متوافقة، PATCH لـ bug fixes. الـ annotated tags (`-a`) فيها صاحبها وتاريخ ورسالة — استخدمها للـ releases.",
          'A **tag** is a fixed name for a commit (it does not move like a branch). We use tags for releases with **Semantic Versioning**: `MAJOR.MINOR.PATCH` — MAJOR for breaking changes, MINOR for compatible features, PATCH for bug fixes. Annotated tags (`-a`) carry an author, date and message — use them for releases.',
        ),
        code('bash', `
          git tag -a v2.3.0 -m "Coupons + faster checkout"
          git push origin v2.3.0                 # tags are NOT pushed by default
          gh release create v2.3.0 --generate-notes

          # Hotfix an old release (Git Flow / multi-version style)
          git switch -c hotfix/2.3.1 v2.3.0
          git cherry-pick 9f3e2a1                # the fix commit from main
          git tag -a v2.3.1 -m "Fix coupon rounding"
        `, {
          notes: [
            ['2', 'نسيان push الـ tag مشكلة شائعة؛ `git push --follow-tags` بيبعت الـ annotated tags مع الـ commits.', 'Forgetting to push the tag is common; `git push --follow-tags` sends annotated tags along with commits.'],
            ['7', '`cherry-pick` بينسخ commit واحد لـ branch تاني (بـ hash جديد).', '`cherry-pick` copies one commit onto another branch (with a new hash).'],
          ],
        }),
        h('Branch protection', 'Branch protection'),
        ul(
          ['لازم PR + approval أو اتنين.', 'Require a pull request + 1–2 approvals.'],
          ['Require status checks (lint، tests، build) تكون خضرا.', 'Require status checks (lint, tests, build) to pass.'],
          ['Block force pushes و deletions على main.', 'Block force pushes and deletions on main.'],
          ['Merge queue: GitHub بيختبر نتيجة الـ merge مع اللي قبله قبل ما يدمج فعلًا.', 'Merge queue: GitHub tests the merge result together with queued PRs before actually merging.'],
        ),
      ]),
      sec('team-rules', t('قواعد الشغل اليومي', 'Daily team rules'), [
        ul(
          ['اسحب main كل صباح واعمل rebase للـ branch بتاعك.', 'Pull main every morning and rebase your branch.'],
          ['branch لكل مهمة، باسم واضح: `feat/123-coupons`، `fix/456-null-cart`.', 'One branch per task, clearly named: `feat/123-coupons`, `fix/456-null-cart`.'],
          ['اربط الـ PR بالـ issue (`Closes #123`) عشان يتقفل أوتوماتيك.', 'Link the PR to the issue (`Closes #123`) so it closes automatically.'],
          ['ماتعملش push لـ secrets أبدًا. لو حصل: اعتبره مسرّب، غيّره فورًا — مسحه من الـ history مش كفاية.', 'Never push secrets. If it happens: treat it as leaked and rotate it immediately — scrubbing history is not enough.'],
          ['رسايل commits موحدة — شوف [[git-conventional-commits]].', 'Consistent commit messages — see [[git-conventional-commits]].'],
        ),
        best(
          'اختار أبسط workflow يشتغل لفريقك. ابدأ بـ GitHub Flow، وروح لـ trunk-based لما الـ CI والـ tests يبقوا موثوقين.',
          'Choose the simplest workflow that works for your team. Start with GitHub Flow and move to trunk-based once CI and tests are trustworthy.',
        ),
        mistake(
          'branch `develop` بيتدمج في main مرة في الشهر بـ 200 commit — كل release بيبقى مغامرة. الـ batches الصغيرة أأمن.',
          'A `develop` branch merged into main monthly with 200 commits — every release is an adventure. Small batches are safer.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في trunk-based، إزاي تدمج feature مش خلصانة؟', 'In trunk-based development, how do you merge an unfinished feature?'),
        options: [t('ماتدمجهاش لحد ما تخلص', 'Do not merge until done'), t('ورا feature flag مقفول', 'Behind a disabled feature flag'), t('في develop', 'Into develop'), t('بـ force push', 'With a force push')],
        answer: 1,
        explanation: t('الكود بيتدمج بدري ويفضل مخفي، فمفيش branch طويل.', 'Code merges early and stays hidden, so there is no long-lived branch.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ version بيتغير من 2.3.1 لإيه لو ضفت feature متوافقة؟', 'What does 2.3.1 become after adding a backward-compatible feature?'),
        options: ['2.3.2', '2.4.0', '3.0.0', '2.4.1'],
        answer: 1,
        explanation: t('MINOR بيزيد والـ PATCH بيرجع صفر.', 'MINOR increments and PATCH resets to zero.'),
        difficulty: 'beginner',
      },
      {
        q: t('Git Flow مناسب أكتر لـ؟', 'Git Flow fits best for?'),
        options: [t('SaaS بيعمل deploy 20 مرة في اليوم', 'A SaaS deploying 20 times a day'), t('mobile app ليها كذا version مدعومة', 'A mobile app with several supported versions'), t('مشروع شخصي', 'A personal project'), t('static site', 'A static site')],
        answer: 1,
        explanation: t('الـ release و hotfix branches بتخدم الـ versions المتوازية.', 'Release and hotfix branches serve parallel versions.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ظبط repo لفريق', 'Set up a repo for a team'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب CI workflow بيشغّل lint و tests على كل PR.', 'Write a CI workflow running lint and tests on every PR.'),
          t('اعمل CODEOWNERS يخلي فريق الـ frontend يراجع `src/ui/`.', 'Add CODEOWNERS so the frontend team reviews `src/ui/`.'),
          t('اذكر إعدادات branch protection اللي هتفعلها.', 'List the branch protection settings you would enable.'),
        ],
        hints: [t('الـ workflows في `.github/workflows/*.yml`.', 'Workflows live in `.github/workflows/*.yml`.')],
        expected: t('PR مايتدمجش غير بعد CI أخضر و approval من الـ owner.', 'A PR cannot merge without green CI and an owner approval.'),
        solution: { lang: 'yaml', code: `# .github/workflows/ci.yml
name: CI
on:
  pull_request:
  push:
    branches: [main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm test

# .github/CODEOWNERS
# /src/ui/  @org/frontend-team

# Branch protection on main:
# - Require PR, 1 approval, review from Code Owners
# - Require status check "CI / test"
# - Block force pushes and deletions; optionally enable merge queue` },
        explanation: t('الـ CI + CODEOWNERS + protection مع بعض بيخلّوا القواعد مفروضة بالأدوات مش بالذاكرة.', 'CI + CODEOWNERS + protection together enforce the rules through tooling, not memory.'),
      },
    ],
    interview: [
      {
        q: t('فريقك بيعاني من merge conflicts كبيرة كل sprint. تقترح إيه؟', 'Your team suffers big merge conflicts every sprint. What do you propose?'),
        a: t('أقصّر عمر الـ branches (دمج يومي)، PRs أصغر، rebase منتظم على main، feature flags للشغل الطويل، formatter موحد، وفصل الـ refactors الكبيرة في PRs لوحدها. لو بيستخدموا Git Flow، أقترح GitHub Flow.', 'Shorten branch life (daily merges), smaller PRs, regular rebases onto main, feature flags for long work, a shared formatter, and separate PRs for big refactors. If they use Git Flow, suggest GitHub Flow.'),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('حد عمل push لـ API key على GitHub public. تعمل إيه؟', 'Someone pushed an API key to a public GitHub repo. What do you do?'),
        a: t('أولًا أعمل **revoke/rotate** للـ key فورًا — bots بتعمل scan للـ GitHub في ثواني. بعدين أشيله من الكود وأحطه في env/secret manager، وأنضّف الـ history بـ `git filter-repo` لو لازم، وأفعّل secret scanning و push protection.', 'First **revoke/rotate** the key immediately — bots scan GitHub within seconds. Then move it out of code into env/secret manager, clean history with `git filter-repo` if needed, and enable secret scanning and push protection.'),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['git-remotes-pull-requests', 'git-merge-conflicts', 'git-conventional-commits', 'git-branches'],
    realWorld: [
      t('Google و Meta بيشتغلوا trunk-based على monorepos ضخمة مع feature flags.', 'Google and Meta work trunk-based on huge monorepos with feature flags.'),
      t('الـ open source libraries غالبًا بتستخدم tags + changelogs متولدة من الـ commits.', 'Open-source libraries typically use tags + changelogs generated from commits.'),
    ],
  },
  {
    id: 'git-conventional-commits',
    title: t('الـ Conventional Commits ورسايل الـ commit', 'Conventional Commits and Commit Messages'),
    summary: t(
      'إزاي تكتب رسالة commit مفيدة، صيغة Conventional Commits (type، scope، breaking changes)، وإزاي بتربطها بـ semantic versioning و changelogs أوتوماتيك وبتفرضها بـ commitlint و git hooks.',
      'How to write a useful commit message, the Conventional Commits format (type, scope, breaking changes), and how it ties into semantic versioning and automatic changelogs, enforced with commitlint and git hooks.',
    ),
    difficulty: 'beginner',
    minutes: 14,
    prerequisites: ['git-basics-commits'],
    objectives: [
      t('تكتب subject و body بيشرحوا "ليه" مش بس "إيه"', 'Write a subject and body that explain "why", not just "what"'),
      t('تستخدم types الـ Conventional Commits صح', 'Use Conventional Commits types correctly'),
      t('تعلّم breaking changes وتفهم أثرها على الـ version', 'Mark breaking changes and understand their effect on the version'),
      t('تفرض الصيغة بـ commitlint و husky', 'Enforce the format with commitlint and husky'),
    ],
    sections: [
      sec('good-message', t('رسالة commit كويسة', 'A good commit message'), [
        p(
          "بعد 6 شهور، حد (غالبًا إنت) هيعمل `git blame` على سطر غريب ويلاقي `fix stuff`. مفيدة؟ لأ خالص. الرسالة الكويسة: **subject** قصير (≤ 72 حرف) بصيغة الأمر (\"add\" مش \"added\")، سطر فاضي، وبعدين **body** بيشرح **ليه** التغيير ده وأي context مش واضح من الـ diff. الـ diff بيقول إيه اتغير؛ الرسالة بتقول ليه.",
          'Six months later someone (probably you) runs `git blame` on a strange line and finds `fix stuff`. Useful? Not at all. A good message: a short **subject** (≤ 72 chars) in the imperative ("add", not "added"), a blank line, then a **body** explaining **why** the change was made and any context not obvious from the diff. The diff says what changed; the message says why.',
        ),
        code('text', `
          fix(cart): round discounts to 2 decimals before tax

          Percentage coupons produced totals like 99.99000001 because the
          discount was applied to the float price. Finance requires rounding
          per line item before tax (see #512).

          Closes #512
        `, {
          notes: [
            ['1', 'type(scope): subject — بصيغة الأمر ومن غير نقطة في الآخر.', 'type(scope): subject — imperative, no trailing period.'],
            ['3-5', 'الـ body بيشرح السبب والـ context.', 'The body explains the reason and context.'],
            ['7', 'الـ footer: روابط issues و breaking changes.', 'Footer: issue links and breaking changes.'],
          ],
        }),
      ]),
      sec('format', t('صيغة Conventional Commits', 'The Conventional Commits format'), [
        p(
          "الـ Conventional Commits مواصفة خفيفة: `<type>[optional scope][!]: <description>`. الفايدة الكبيرة إن الـ history بقى **machine-readable**: أدوات تقدر تحدد الـ version الجاي وتولّد changelog أوتوماتيك.",
          'Conventional Commits is a lightweight spec: `<type>[optional scope][!]: <description>`. The big win is a **machine-readable** history: tools can determine the next version and generate a changelog automatically.',
        ),
        table(
          ['Type', t('امتى', 'When'), t('أثره على الـ version', 'Version effect')],
          ['feat', t('feature جديدة للمستخدم', 'A new user-facing feature'), 'MINOR'],
          ['fix', t('bug fix', 'A bug fix'), 'PATCH'],
          ['docs', t('documentation بس', 'Documentation only'), t('لا شيء', 'None')],
          ['refactor', t('تغيير كود من غير تغيير سلوك', 'Code change without behavior change'), t('لا شيء', 'None')],
          ['perf', t('تحسين أداء', 'Performance improvement'), 'PATCH'],
          ['test', t('tests بس', 'Tests only'), t('لا شيء', 'None')],
          ['build / ci', t('build system، dependencies، pipelines', 'Build system, dependencies, pipelines'), t('لا شيء', 'None')],
          ['chore', t('صيانة مالهاش علاقة بالـ src', 'Maintenance not touching src'), t('لا شيء', 'None')],
          [t('أي type + `!` أو `BREAKING CHANGE:`', 'Any type + `!` or `BREAKING CHANGE:`'), t('تغيير مش متوافق', 'Incompatible change'), 'MAJOR'],
        ),
        code('text', `
          feat(auth): add Google sign-in
          fix: handle empty cart in checkout summary
          docs(readme): document env variables
          refactor(api)!: rename /users/:id/orders to /orders?user=:id

          BREAKING CHANGE: the old orders endpoint is removed; clients must
          migrate to /orders?user=:id.
        `),
        tip(
          'لو مش عارف تحط الـ commit تحت type واحد، غالبًا هو بيعمل حاجتين — قسّمه (`git add -p`).',
          'If a commit does not fit one type, it probably does two things — split it (`git add -p`).',
        ),
      ]),
      sec('automation', t('الأتمتة: commitlint و changelogs', 'Automation: commitlint and changelogs'), [
        diagram(`
          flowchart LR
            A["git commit -m ..."] --> B["husky commit-msg hook"]
            B --> C{"commitlint valid?"}
            C -->|no| D["commit rejected"]
            C -->|yes| E["commit saved"]
            E --> F["merge to main"]
            F --> G["release tool reads commits"]
            G --> H["next version + CHANGELOG + tag"]
        `),
        code('bash', `
          npm i -D @commitlint/cli @commitlint/config-conventional husky
          echo "export default { extends: ['@commitlint/config-conventional'] };" > commitlint.config.js
          npx husky init
          echo 'npx --no -- commitlint --edit "$1"' > .husky/commit-msg

          git commit -m "updated stuff"
          # ✖ subject may not be empty / type may not be empty
        `, {
          notes: [
            ['4', 'الـ hook بيستلم مسار ملف الرسالة في `$1`.', 'The hook receives the message file path as `$1`.'],
          ],
        }),
        info(
          'أدوات زي **semantic-release** و **release-please** و **changesets** بتقرا الـ commits من آخر tag، تحدد MAJOR/MINOR/PATCH، تكتب الـ CHANGELOG، وتعمل tag و release على GitHub.',
          'Tools like **semantic-release**, **release-please** and **changesets** read commits since the last tag, decide MAJOR/MINOR/PATCH, write the CHANGELOG, and create the tag and GitHub release.',
        ),
        warn(
          'الـ client-side hooks ممكن تتعدّى بـ `--no-verify`. لو الصيغة مهمة، شغّل commitlint في الـ CI على الـ PR كمان (أو على عنوان الـ PR لو بتعمل squash merge).',
          'Client-side hooks can be bypassed with `--no-verify`. If the format matters, run commitlint in CI on the PR too (or on the PR title if you squash-merge).',
        ),
        mistake(
          'كتابة `feat:` لكل حاجة عشان "شكلها أحسن". ده بيبوظ الـ versioning: كل bug fix بقى minor release.',
          'Using `feat:` for everything because it "looks better". It breaks versioning: every bug fix becomes a minor release.',
        ),
        best(
          'مع squash merge، عنوان الـ PR هو اللي بيبقى رسالة الـ commit على main — فاكتب عنوان الـ PR نفسه بصيغة conventional.',
          'With squash merge, the PR title becomes the commit message on main — so write the PR title itself in conventional format.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي رسالة صح حسب Conventional Commits؟', 'Which message follows Conventional Commits?'),
        options: ['Fixed the login bug.', 'fix(auth): prevent double submit on login', 'FIX - login', 'auth: fixed'],
        answer: 1,
        explanation: t('type(scope): description بصيغة الأمر.', 'type(scope): description in the imperative.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ version 1.4.2 وآخر commits: `fix`, `feat`, `docs`. الـ version الجاي؟', 'Version 1.4.2, recent commits: `fix`, `feat`, `docs`. Next version?'),
        options: ['1.4.3', '1.5.0', '2.0.0', '1.4.2'],
        answer: 1,
        explanation: t('أعلى تأثير هو `feat` ⇒ MINOR.', 'The highest impact is `feat` => MINOR.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تعلّم breaking change؟', 'How do you mark a breaking change?'),
        options: [t('`!` بعد الـ type/scope أو footer `BREAKING CHANGE:`', '`!` after type/scope or a `BREAKING CHANGE:` footer'), t('تكتب BREAKING في الـ subject بـ capital', 'Write BREAKING in caps in the subject'), t('type اسمه `major`', 'A `major` type'), t('مالهاش طريقة', 'There is no way')],
        answer: 0,
        explanation: t('الاتنين مدعومين في المواصفة.', 'Both are supported by the spec.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('أعد كتابة رسايل سيئة', 'Rewrite bad messages'),
        difficulty: 'beginner',
        requirements: [t('أعد كتابة: `wip`، `fixed bug`، `changes`، `update deps and fix navbar and add dark mode`.', 'Rewrite: `wip`, `fixed bug`, `changes`, `update deps and fix navbar and add dark mode`.')],
        hints: [t('الأخيرة لازم تتقسم لـ 3 commits.', 'The last one must be split into 3 commits.')],
        expected: t('كل commit بـ type مناسب وسبب واضح.', 'Each commit with a fitting type and clear reason.'),
        solution: { lang: 'text', code: `wip             -> (squash it into the real commit before pushing)
fixed bug       -> fix(search): ignore leading spaces in query
changes         -> refactor(cart): extract price calculation into helper

update deps and fix navbar and add dark mode ->
  build(deps): bump vite from 5.4 to 6.0
  fix(navbar): close mobile menu after navigation
  feat(theme): add dark mode toggle` },
        explanation: t('commit = تغيير منطقي واحد. ده بيسهّل الـ revert والـ review والـ bisect.', 'One commit = one logical change. That makes revert, review and bisect easy.'),
      },
    ],
    interview: [
      {
        q: t('ليه الفرق بتلتزم بـ Conventional Commits؟', 'Why do teams adopt Conventional Commits?'),
        a: t('History مقروء وموحد، changelog و semantic version أوتوماتيك، سهولة البحث (`git log --grep "^feat"`)، ووضوح الـ breaking changes للـ consumers. التكلفة بسيطة: hook و CI check.', 'A readable, consistent history; automatic changelogs and semantic versions; easy searching (`git log --grep "^feat"`); and clear breaking changes for consumers. The cost is small: a hook and a CI check.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه الفرق بين `refactor` و `fix` و `perf`؟', 'What distinguishes `refactor`, `fix` and `perf`?'),
        a: t('`fix` بيغير سلوك غلط لسلوك صح. `refactor` مابيغيرش السلوك خالص، بس الـ structure. `perf` بيحسن الأداء من غير ما يغير الـ output. لو الـ refactor كشف bug وصلحته، دول commitين.', '`fix` changes wrong behavior to correct behavior. `refactor` changes structure without changing behavior at all. `perf` improves performance without changing output. If a refactor reveals a bug you fix, that is two commits.'),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['git-basics-commits', 'git-remotes-pull-requests', 'git-workflows-collaboration'],
    realWorld: [
      t('Angular هو اللي نشر الفكرة أصلًا (Angular commit convention)، وبعدين بقت مواصفة عامة.', 'Angular popularized the idea (the Angular commit convention) before it became a general spec.'),
      t('مشاريع زي Vite و Electron بتولّد الـ changelogs بتاعتها من الـ commits.', 'Projects like Vite and Electron generate their changelogs from commits.'),
    ],
  },
  {
    id: 'git-gitignore-useful-commands',
    title: t('الـ .gitignore وأوامر مفيدة', '.gitignore and Useful Commands'),
    summary: t(
      'إزاي الـ .gitignore شغال (patterns، negation، ملفات اتعملها track قبل كده)، وصندوق أدوات يومي: stash، reflog، bisect، blame، cherry-pick، restore، worktree و aliases.',
      'How .gitignore works (patterns, negation, already-tracked files), plus a daily toolbox: stash, reflog, bisect, blame, cherry-pick, restore, worktree and aliases.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['git-basics-commits', 'git-branches'],
    objectives: [
      t('تكتب .gitignore صح وتعرف تشيل ملف اتعمله track بالغلط', 'Write a correct .gitignore and untrack a file added by mistake'),
      t('تستخدم stash عشان تبدّل context بسرعة', 'Use stash to switch context quickly'),
      t('ترجّع commits "ضايعة" بالـ reflog', 'Recover "lost" commits with the reflog'),
      t('تلاقي الـ commit اللي دخّل bug بـ bisect', 'Find the commit that introduced a bug with bisect'),
    ],
    sections: [
      sec('gitignore', t('الـ .gitignore', '.gitignore'), [
        p(
          "الـ `.gitignore` بيقول لـ Git يتجاهل ملفات **untracked** معينة: dependencies (`node_modules`)، build output، ملفات الـ env والـ secrets، ملفات الـ OS والـ editor. خلي بالك: **مابيأثرش على ملفات Git بيعملها track خلاص**. لو عملت commit لـ `.env` وبعدين ضفته للـ .gitignore، هيفضل متتبَّع.",
          '`.gitignore` tells Git to ignore certain **untracked** files: dependencies (`node_modules`), build output, env and secret files, OS and editor files. Careful: **it has no effect on files Git already tracks**. If you committed `.env` and then add it to .gitignore, it stays tracked.',
        ),
        code('bash', `
          # .gitignore
          node_modules/          # trailing slash: directories only
          dist/
          *.log                  # any .log file at any depth
          .env
          .env.*
          !.env.example          # negation: DO track the example
          /coverage              # leading slash: only at repo root
          **/tmp/                # tmp dirs at any depth
          .DS_Store
          .idea/
        `, {
          notes: [
            ['7', 'الـ `!` بيرجّع ملف اتجاهل بـ pattern قبله. بس مابيقدرش يرجّع ملف جوه folder متجاهل كله.', '`!` re-includes a file ignored by an earlier pattern. It cannot re-include a file inside a fully ignored directory.'],
            ['8', 'من غير `/` في الأول، `coverage` هيتطابق في أي مستوى.', 'Without the leading `/`, `coverage` would match at any depth.'],
          ],
        }),
        code('bash', `
          # Stop tracking a file but keep it on disk
          git rm --cached .env
          echo ".env" >> .gitignore
          git commit -m "chore: stop tracking .env"

          # Why is this file ignored?
          git check-ignore -v dist/app.js
          # .gitignore:2:dist/    dist/app.js

          # Personal ignores (not shared with the team)
          git config --global core.excludesFile ~/.gitignore_global
        `),
        warn(
          '`git rm --cached` بيشيل الملف من الـ commits **الجاية** بس. لو كان فيه secret، هو لسه في الـ history — غيّر الـ secret فورًا.',
          '`git rm --cached` removes the file from **future** commits only. If it held a secret, it is still in history — rotate the secret now.',
        ),
        tip(
          'ابدأ من templates جاهزة (github/gitignore) وحط الحاجات الخاصة بجهازك (`.DS_Store`، `.idea`) في الـ global ignore بدل ما تلوّث ملف المشروع.',
          'Start from ready templates (github/gitignore) and put machine-specific entries (`.DS_Store`, `.idea`) in your global ignore instead of polluting the project file.',
        ),
      ]),
      sec('stash', t('Stash: حط الشغل على جنب', 'Stash: set work aside'), [
        p(
          "انت في نص feature وجالك bug عاجل. مش عايز تعمل commit لشغل نص-نص. الـ `stash` بياخد تعديلاتك ويحطها في stack ويرجّع الـ working directory نضيف.",
          'You are mid-feature and an urgent bug arrives. You do not want to commit half-done work. `stash` takes your changes, pushes them onto a stack, and leaves the working directory clean.',
        ),
        code('bash', `
          git stash push -u -m "coupon form WIP"   # -u: include untracked files
          git switch main && git switch -c fix/urgent
          # ... fix, commit, push ...
          git switch feature/coupons
          git stash list
          # stash@{0}: On feature/coupons: coupon form WIP
          git stash pop                           # apply + drop (keeps it if conflict)
        `, {
          notes: [['1', 'من غير `-u` الملفات الجديدة (untracked) مش بتتعمل stash.', 'Without `-u`, new (untracked) files are not stashed.']],
        }),
        tip(
          'البديل الحديث للـ stash لما تشتغل على حاجتين مع بعض: `git worktree add ../hotfix main` — folder تاني بـ branch تاني من نفس الـ repo.',
          'A modern alternative when juggling two tasks: `git worktree add ../hotfix main` — a second folder with another branch from the same repo.',
        ),
      ]),
      sec('rescue', t('أدوات الإنقاذ والتحقيق', 'Rescue and investigation tools'), [
        h('reflog: شبكة الأمان', 'reflog: the safety net'),
        p(
          "عملت `reset --hard` غلط؟ مسحت branch؟ الـ commits غالبًا **لسه موجودة**. الـ reflog بيسجل كل مكان HEAD راحله محليًا (افتراضيًا 90 يوم). لاقي الـ hash ورجّعه.",
          'Ran a wrong `reset --hard`? Deleted a branch? The commits are most likely **still there**. The reflog records every place HEAD has been locally (90 days by default). Find the hash and bring it back.',
        ),
        code('bash', `
          git reset --hard HEAD~3          # oops
          git reflog
          # a1b2c3d HEAD@{0}: reset: moving to HEAD~3
          # 9f8e7d6 HEAD@{1}: commit: feat: coupon validation
          git reset --hard 9f8e7d6         # back to before the mistake
          git branch rescued 9f8e7d6       # or keep it on a new branch
        `),
        h('bisect: binary search على الـ history', 'bisect: binary search over history'),
        code('bash', `
          git bisect start
          git bisect bad                   # current commit is broken
          git bisect good v2.2.0           # this release worked
          # Git checks out the middle commit; test it, then:
          git bisect good    # or: git bisect bad
          # ... ~log2(N) steps later:
          # 4e5f6a7 is the first bad commit
          git bisect reset

          # Fully automatic with a test script (exit 0 = good)
          git bisect run npm test -- cart.spec.ts
        `, {
          notes: [['12', '1000 commit = حوالي 10 خطوات بس.', '1000 commits = only about 10 steps.']],
        }),
        h('أوامر يومية تانية', 'Other daily commands'),
        table(
          [t('الأمر', 'Command'), t('بيعمل إيه', 'What it does')],
          ['`git restore file`', t('يلغي تعديلات الـ working directory', 'Discard working-directory changes')],
          ['`git restore --staged file`', t('يشيل من الـ staging من غير ما يلمس التعديل', 'Unstage without touching the change')],
          ['`git commit --amend`', t('يعدّل آخر commit (قبل الـ push بس)', 'Edit the last commit (before pushing only)')],
          ['`git revert <sha>`', t('commit جديد بيعكس commit قديم — آمن على main', 'A new commit undoing an old one — safe on main')],
          ['`git cherry-pick <sha>`', t('ينسخ commit لـ branch تاني', 'Copy one commit onto another branch')],
          ['`git blame -w -C file`', t('مين غيّر كل سطر (متجاهل المسافات والنقل)', 'Who changed each line (ignoring whitespace and moves)')],
          ['`git log -S "fnName"`', t('الـ commits اللي ضافت/شالت النص ده', 'Commits that added/removed this text')],
          ['`git log --oneline --graph --all`', t('شكل الـ history', 'Visual history')],
          ['`git switch -`', t('يرجع للـ branch اللي قبله', 'Back to the previous branch')],
          ['`git clean -fdn`', t('يعرض الملفات untracked اللي هتتمسح (`-n` dry run)', 'Preview untracked files to delete (`-n` dry run)')],
        ),
        code('bash', `
          # Aliases save keystrokes
          git config --global alias.st "status -sb"
          git config --global alias.lg "log --oneline --graph --decorate --all"
          git config --global alias.undo "reset --soft HEAD~1"
        `),
        mistake(
          '`git clean -fd` من غير `-n` الأول. ده بيمسح ملفات untracked نهائيًا — مش في reflog ولا stash.',
          '`git clean -fd` without `-n` first. It deletes untracked files permanently — they are not in the reflog or stash.',
        ),
        best(
          'على branch مشترك استخدم `revert`؛ على branch محلي لسه ما اتعملوش push استخدم `reset` أو interactive rebase براحتك.',
          'On a shared branch use `revert`; on a local unpushed branch feel free to use `reset` or interactive rebase.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ضفت `config.json` للـ .gitignore بس لسه بيظهر في `git status` كـ modified. ليه؟', 'You added `config.json` to .gitignore but it still shows as modified. Why?'),
        options: [t('الـ pattern غلط', 'The pattern is wrong'), t('الملف متتبَّع خلاص؛ لازم `git rm --cached`', 'The file is already tracked; you need `git rm --cached`'), t('محتاج restart', 'Needs a restart'), t('الـ .gitignore لازم commit الأول', '.gitignore must be committed first')],
        answer: 1,
        explanation: t('الـ ignore بيأثر على الـ untracked بس.', 'Ignore rules affect untracked files only.'),
        difficulty: 'beginner',
      },
      {
        q: t('عملت `reset --hard` ومسحت 3 commits مش متعمل لهم push. ترجعهم إزاي؟', 'You ran `reset --hard` and lost 3 unpushed commits. How do you recover them?'),
        options: [t('مستحيل', 'Impossible'), t('`git reflog` ثم `git reset --hard <sha>`', '`git reflog` then `git reset --hard <sha>`'), t('`git stash pop`', '`git stash pop`'), t('`git revert`', '`git revert`')],
        answer: 1,
        explanation: t('الـ commits لسه في الـ object database والـ reflog بيوريك الـ hash.', 'The commits remain in the object database and the reflog shows the hash.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`git bisect` على 1024 commit محتاج تقريبًا كام خطوة؟', 'How many steps does `git bisect` need for about 1024 commits?'),
        options: ['1024', '512', '10', '32'],
        answer: 2,
        explanation: t('log2(1024) = 10.', 'log2(1024) = 10.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('نظّف repo فيه `.env` و `node_modules`', 'Clean a repo that tracked `.env` and `node_modules`'),
        difficulty: 'beginner',
        requirements: [
          t('وقّف تتبع `.env` و `node_modules/` من غير ما تمسحهم من الجهاز.', 'Stop tracking `.env` and `node_modules/` without deleting them locally.'),
          t('ضيف `.env.example` متتبَّع.', 'Add a tracked `.env.example`.'),
        ],
        hints: [t('`git rm -r --cached` للـ folder.', '`git rm -r --cached` for the folder.')],
        expected: t('`git status` نضيف و `git check-ignore -v .env` بيوري القاعدة.', '`git status` is clean and `git check-ignore -v .env` shows the rule.'),
        solution: { lang: 'bash', code: `printf "node_modules/\\n.env\\n.env.*\\n!.env.example\\n" >> .gitignore
git rm -r --cached node_modules .env
cp .env .env.example     # then blank out the secret values by hand
git add .gitignore .env.example
git commit -m "chore: stop tracking node_modules and .env"
git check-ignore -v .env
# Then rotate every secret that was in .env — it is still in history.` },
        explanation: t('ترتيب القواعد مهم: `!.env.example` بعد `.env.*` عشان يرجّعه.', 'Rule order matters: `!.env.example` must come after `.env.*` to re-include it.'),
      },
      {
        title: t('لاقي الـ commit اللي كسر الـ tests', 'Find the commit that broke the tests'),
        difficulty: 'intermediate',
        requirements: [t('الـ tests كانت شغالة في `v1.0` ودلوقتي فاشلة بعد 200 commit. استخدم bisect أوتوماتيك.', 'Tests passed at `v1.0` and fail now, 200 commits later. Use automated bisect.')],
        hints: [t('`git bisect run` بيعتبر exit code 0 = good و 1–127 (ماعدا 125) = bad.', '`git bisect run` treats exit 0 = good and 1–127 (except 125) = bad.')],
        expected: t('Git يطبع "X is the first bad commit" بعد حوالي 8 خطوات.', 'Git prints "X is the first bad commit" after about 8 steps.'),
        solution: { lang: 'bash', code: `git bisect start HEAD v1.0
git bisect run npm test
# ...
# 4e5f6a7 is the first bad commit
git show 4e5f6a7
git bisect reset` },
        explanation: t('`git bisect start <bad> <good>` اختصار للخطوات. exit code 125 معناه "skip" للـ commits اللي مابتعملش build.', '`git bisect start <bad> <good>` is a shortcut. Exit code 125 means "skip" for commits that do not build.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `reset` و `revert` و `restore`؟', 'What is the difference between `reset`, `revert` and `restore`?'),
        a: t('`restore` بيشتغل على الملفات (working directory أو staging). `reset` بيحرك الـ branch لـ commit تاني (بيعيد كتابة الـ history — محلي بس). `revert` بيعمل commit جديد عكس commit قديم — آمن على branches مشتركة.', '`restore` works on files (working directory or staging). `reset` moves the branch to another commit (rewrites history — local only). `revert` creates a new commit inverting an old one — safe on shared branches.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('bug ظهر في production ومش عارف إمتى دخل. تعمل إيه بـ Git؟', 'A production bug appeared and you do not know when it was introduced. What do you do with Git?'),
        a: t('أكتب test أو script بيكشف الـ bug، وبعدين `git bisect run` بين آخر release سليم والـ HEAD. لما ألاقي الـ commit، `git show` و `git log -S` يوضحوا السبب، وأصلّح بـ commit جديد (أو `revert` لو لازم سرعة).', 'Write a test or script that detects the bug, then `git bisect run` between the last good release and HEAD. Once found, `git show` and `git log -S` explain the cause; fix with a new commit (or `revert` if speed matters).'),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['git-basics-commits', 'git-branches', 'git-merge-rebase', 'git-workflows-collaboration'],
    realWorld: [
      t('GitHub secret scanning بيلاقي آلاف الـ keys المتسربة يوميًا من ملفات `.env` اتعمل لها commit.', 'GitHub secret scanning finds thousands of leaked keys daily from committed `.env` files.'),
      t('`git bisect` هو الطريقة الرسمية اللي Linux kernel developers بيلاقوا بيها الـ regressions.', '`git bisect` is how Linux kernel developers routinely track down regressions.'),
    ],
  },
];
export default lessons;
