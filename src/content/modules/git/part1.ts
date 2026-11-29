import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ───────────────────────────────────────────── 1. git-intro
  {
    id: 'git-intro',
    title: t('الـ Version Control و Git و GitHub', 'Version Control, Git and GitHub'),
    summary: t(
      'يعني إيه version control، ليه Git بقى الـ standard، الفرق بين Git و GitHub، وإيه اللي جوه فولدر .git.',
      'What version control is, why Git became the standard, how Git differs from GitHub, and what lives inside the .git folder.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    group: t('أساسيات Git', 'Git Fundamentals'),
    prerequisites: ['web'],
    objectives: [
      t('تفهم المشكلة اللي الـ version control بيحلها', 'Understand the problem version control solves'),
      t('تفرق بين الـ centralized والـ distributed version control', 'Distinguish centralized from distributed version control'),
      t('تفرق بين Git (الأداة) و GitHub (الـ hosting platform)', 'Tell Git (the tool) apart from GitHub (the hosting platform)'),
      t('تعمل config لـ Git وتبدأ repository بـ init أو clone', 'Configure Git and start a repository with init or clone'),
      t('تفهم الـ object model: blob و tree و commit والـ SHA', 'Understand the object model: blobs, trees, commits and SHAs'),
    ],
    sections: [
      sec('what', t('يعني إيه Version Control؟', 'What is version control?'), [
        p(
          "بص، أي حد اشتغل على مشروع من غير version control عدّى بالمرحلة دي: `final.zip`، `final-2.zip`، `final-REALLY-final.zip`. الـ **version control system (VCS)** هو برنامج بيسجل كل تغيير بيحصل في ملفات المشروع: مين غيّر، غيّر إيه، إمتى، وليه. وبيخليك ترجع لأي نسخة قديمة، وتقارن بين نسختين، وتشتغل أنت وزمايلك على نفس الكود في نفس الوقت من غير ما حد يمسح شغل التاني.",
          "Anyone who has worked without version control has been through `final.zip`, `final-2.zip`, `final-REALLY-final.zip`. A **version control system (VCS)** records every change to a project's files: who changed what, when, and why. It lets you go back to any previous state, compare two versions, and lets several people work on the same code at the same time without overwriting each other.",
        ),
        ul(
          ["**History**: كل تغيير متسجل كـ snapshot ليه رسالة وصاحب وتاريخ.", "**History**: every change is recorded as a snapshot with a message, an author and a timestamp."],
          ["**Undo آمن**: تقدر ترجع ملف أو المشروع كله لأي نقطة.", "**Safe undo**: you can restore a file or the whole project to any point."],
          ["**Parallel work**: كل واحد يشتغل على branch لوحده وبعدين نجمّع.", "**Parallel work**: everyone works on their own branch, then changes are combined."],
          ["**Accountability**: تعرف السطر ده اتكتب ليه ومين كتبه (`git blame`).", "**Accountability**: you can see why and by whom a line was written (`git blame`)."],
        ),
      ]),
      sec('centralized-vs-distributed', t('Centralized ولا Distributed؟', 'Centralized vs distributed'), [
        p(
          "الأنظمة القديمة زي SVN كانت **centralized**: في server واحد عليه الـ history كله، وأنت عندك بس آخر نسخة من الملفات. لو الـ server وقع، محدش يقدر يعمل commit. Git بقى **distributed**: كل `clone` هو نسخة كاملة من الـ repository بالـ history كله. يعني تقدر تعمل commit وتشوف الـ log وتعمل branches وأنت في الطيارة من غير نت، وبعدين تعمل `push` لما ترجع أونلاين.",
          "Older systems such as SVN were **centralized**: one server holds the full history and you only have the latest copy of the files. If the server is down, nobody can commit. Git is **distributed**: every `clone` is a complete copy of the repository including the entire history. You can commit, read the log and create branches on a plane with no internet, then `push` when you are back online.",
        ),
        diagram(t(`
          flowchart LR
            subgraph C["Centralized - SVN"]
              S1[("Server: كل الـ history")] --- D1["Dev 1: ملفات بس"]
              S1 --- D2["Dev 2: ملفات بس"]
            end
            subgraph D["Distributed - Git"]
              R[("GitHub: نسخة كاملة")] --- L1[("Dev 1: نسخة كاملة")]
              R --- L2[("Dev 2: نسخة كاملة")]
            end
        `, `
          flowchart LR
            subgraph C["Centralized - SVN"]
              S1[("Server: full history")] --- D1["Dev 1: files only"]
              S1 --- D2["Dev 2: files only"]
            end
            subgraph D["Distributed - Git"]
              R[("GitHub: full copy")] --- L1[("Dev 1: full copy")]
              R --- L2[("Dev 2: full copy")]
            end
        `), t('في Git كل developer معاه الـ history كامل', 'In Git every developer holds the complete history')),
        table(
          [t('الخاصية', 'Property'), 'Centralized (SVN)', 'Distributed (Git)'],
          [t('مكان الـ history', 'Where history lives'), t('على الـ server بس', 'Only on the server'), t('في كل clone', 'In every clone')],
          [t('الشغل offline', 'Working offline'), t('مش ممكن تعمل commit', 'Cannot commit'), t('كل حاجة local ما عدا push/fetch', 'Everything is local except push/fetch')],
          [t('السرعة', 'Speed'), t('أغلب العمليات بتروح للـ network', 'Most operations hit the network'), t('log و diff و branch فوريين', 'log, diff and branch are instant')],
          [t('الـ branches', 'Branches'), t('تقيلة (نسخ فولدرات)', 'Heavy (directory copies)'), t('خفيفة جداً (pointer بـ 41 byte)', 'Extremely cheap (a 41-byte pointer)')],
        ),
      ]),
      sec('git-vs-github', t('Git مش هو GitHub', 'Git is not GitHub'), [
        p(
          "دي أكتر لخبطة عند المبتدئين. **Git** هو الأداة نفسها — برنامج command-line عمله Linus Torvalds سنة 2005 عشان يدير كود الـ Linux kernel، وبيشتغل على جهازك من غير أي حساب. **GitHub** هو موقع (شركة تبع Microsoft) بيستضيف Git repositories على الإنترنت، وبيضيف فوقها حاجات مش جزء من Git: Pull Requests، Issues، Actions (CI/CD)، code review، وصلاحيات الفريق. زي ما الإيميل protocol و Gmail خدمة بتستخدمه، Git هو الـ protocol و GitHub واحد من الخدمات (زيه GitLab و Bitbucket).",
          "This is the most common beginner confusion. **Git** is the tool itself — a command-line program Linus Torvalds wrote in 2005 to manage the Linux kernel source, and it runs on your machine without any account. **GitHub** is a website (owned by Microsoft) that hosts Git repositories online and adds features that are not part of Git: Pull Requests, Issues, Actions (CI/CD), code review and team permissions. Just as email is a protocol and Gmail is a service built on it, Git is the tool and GitHub is one hosting service among others (GitLab, Bitbucket).",
        ),
        table(
          ['', 'Git', 'GitHub'],
          [t('النوع', 'Type'), t('برنامج على جهازك', 'Software on your machine'), t('موقع / خدمة cloud', 'Website / cloud service')],
          [t('محتاج نت؟', 'Needs internet?'), t('لأ', 'No'), t('أيوه', 'Yes')],
          [t('بيعمل إيه', 'What it does'), t('commits، branches، merge، history', 'Commits, branches, merges, history'), t('hosting، Pull Requests، Issues، Actions، reviews', 'Hosting, Pull Requests, Issues, Actions, reviews')],
          [t('البدائل', 'Alternatives'), 'Mercurial, SVN', 'GitLab, Bitbucket, Azure DevOps'],
        ),
      ]),
      sec('setup', t('أول setup: config و init و clone', 'First setup: config, init and clone'), [
        p(
          "قبل أول commit لازم تقول لـ Git إنت مين، لأن كل commit بيتسجل فيه اسم وإيميل صاحبه. الإعدادات دي بتتحفظ في `~/.gitconfig` لو استخدمت `--global`، أو في `.git/config` للـ repository ده بس.",
          "Before your first commit you must tell Git who you are, because every commit records an author name and email. These settings are saved in `~/.gitconfig` with `--global`, or in `.git/config` for a single repository.",
        ),
        code('bash', `
          git config --global user.name "Mohamed Ibrahim"
          git config --global user.email "mohamed@example.com"
          git config --global init.defaultBranch main
          git config --global core.editor "code --wait"
          git config --list --show-origin | grep user
        `, {
          notes: [
            [1, 'الاسم اللي هيظهر على كل commit هتعمله.', 'The name stamped on every commit you create.'],
            [2, 'استخدم نفس الإيميل اللي على GitHub عشان الـ commits تتربط بحسابك.', 'Use the same email as your GitHub account so commits link to your profile.'],
            [3, 'أي `git init` جديد هيبدأ بـ branch اسمه `main` بدل `master`.', 'Every new `git init` starts on a branch named `main` instead of `master`.'],
            [4, 'الـ editor اللي هيفتح لرسايل الـ commit الطويلة والـ interactive rebase.', 'The editor opened for long commit messages and interactive rebase.'],
          ],
          output: `
            file:/home/mohamed/.gitconfig    user.name=Mohamed Ibrahim
            file:/home/mohamed/.gitconfig    user.email=mohamed@example.com
          `,
        }),
        version('`init.defaultBranch` موجود من Git 2.28 (2020). في النسخ الأقدم الـ default كان `master`.', '`init.defaultBranch` exists since Git 2.28 (2020). Older versions always defaulted to `master`.'),
        h('طريقتين تبدأ بيهم repository', 'Two ways to get a repository'),
        code('bash', `
          # 1) مشروع جديد على جهازك
          mkdir shop-app && cd shop-app
          git init
          # 2) مشروع موجود على GitHub
          git clone https://github.com/acme/shop-app.git
          cd shop-app && git remote -v
        `, {
          notes: [
            [3, '`git init` بيعمل فولدر `.git` مخفي — ده هو الـ repository فعلياً.', '`git init` creates the hidden `.git` folder — that folder *is* the repository.'],
            [5, '`clone` بينزّل الـ history كله، ويعمل remote اسمه `origin`، ويعمل checkout للـ default branch.', '`clone` downloads the full history, creates a remote named `origin`, and checks out the default branch.'],
          ],
          output: `
            Initialized empty Git repository in /home/mohamed/shop-app/.git/
            Cloning into 'shop-app'...
            origin  https://github.com/acme/shop-app.git (fetch)
            origin  https://github.com/acme/shop-app.git (push)
          `,
        }),
        warn('أوعى تعمل `git init` جوه فولدر الـ home بتاعك أو جوه repository تاني — هيبدأ يتابع كل ملفاتك.', 'Never run `git init` in your home directory or inside another repository — Git will start tracking everything under it.'),
      ]),
      sec('internals', t('من جوه: الـ .git والـ object model', 'Internals: .git and the object model'), [
        p(
          "Git في الحقيقة **content-addressable database**: كل حاجة بتتخزن كـ object، والـ object اسمه هو الـ hash (SHA-1، 40 حرف hex) بتاع محتواه. لو المحتوى اتغير حرف واحد، الـ hash بيتغير خالص. فيه 3 أنواع أساسية:",
          "Git is really a **content-addressable database**: everything is stored as an object whose name is the hash (SHA-1, 40 hex characters) of its content. Change one byte of content and the hash changes completely. There are three core object types:",
        ),
        ul(
          ["**blob**: محتوى ملف واحد بس (من غير اسمه). ملفين بنفس المحتوى = blob واحد.", "**blob**: the content of a single file (without its name). Two files with identical content share one blob."],
          ["**tree**: زي الفولدر — list بأسماء الملفات والـ permissions والـ hash بتاع كل blob أو sub-tree.", "**tree**: like a directory — a list of names, permissions and the hash of each blob or sub-tree."],
          ["**commit**: بيشاور على tree واحد (الـ snapshot الكامل للمشروع) + الـ parent commit(s) + author + message.", "**commit**: points to one tree (the full project snapshot) plus parent commit(s), author and message."],
        ),
        diagram(`
          flowchart TD
            C2["commit b7e1 - Add cart"] -->|parent| C1["commit 3fa9 - Initial commit"]
            C2 --> T2["tree - root"]
            C1 --> T1["tree - root"]
            T2 --> B1["blob - index.html"]
            T2 --> T3["tree - src"]
            T3 --> B2["blob - cart.js v2"]
            T1 --> B1
            T1 --> T4["tree - src"]
            T4 --> B3["blob - cart.js v1"]
        `, t('الـ commit التاني بيعيد استخدام blob الـ index.html لأنه متغيرش', 'The second commit reuses the index.html blob because it did not change')),
        p(
          "لاحظ حاجة مهمة: Git بيخزن **snapshots** مش **diffs**. كل commit بيشاور على الشجرة الكاملة، بس الملفات اللي متغيرتش بيعاد استخدام نفس الـ blob بتاعها، فالمساحة مش بتتضاعف. والـ `diff` اللي بتشوفه بيتحسب وقت ما تطلبه.",
          "Note an important detail: Git stores **snapshots**, not **diffs**. Each commit points to a complete tree, but unchanged files reuse the same blob, so storage does not double. The `diff` you see is computed on demand.",
        ),
        code('bash', `
          echo "hello" > a.txt
          git add a.txt && git commit -m "Add a.txt"
          git cat-file -t HEAD
          git cat-file -p HEAD
          git cat-file -p HEAD^{tree}
        `, {
          notes: [
            [3, '`-t` بيقولك نوع الـ object: commit.', '`-t` prints the object type: commit.'],
            [4, '`-p` بيطبع محتوى الـ commit: الـ tree والـ author والرسالة.', '`-p` pretty-prints the commit: its tree, author and message.'],
            [5, 'بنطبع الـ tree اللي الـ commit بيشاور عليه — فيه blob واحد.', 'Prints the tree the commit points to — it contains one blob.'],
          ],
          output: `
            commit
            tree 2e81171448eb9f2ee3821e3d447aa6b2fe3ddba1
            author Mohamed Ibrahim <mohamed@example.com> 1764400000 +0200
            committer Mohamed Ibrahim <mohamed@example.com> 1764400000 +0200

            Add a.txt
            100644 blob ce013625030ba8dba906f756967f9e9ca394464a	a.txt
          `,
        }),
        info('الـ hash بتاع blob فيه `hello\\n` هو دايماً `ce01362...` على أي جهاز في العالم — لأنه محسوب من المحتوى بس.', 'The blob hash for `hello\\n` is always `ce01362...` on every machine in the world — it is derived purely from content.'),
        version('Git بيدعم SHA-256 repositories من 2.29 (experimental)، بس GitHub والأغلبية لسه على SHA-1.', 'Git supports SHA-256 repositories since 2.29 (experimental), but GitHub and most tooling still use SHA-1.'),
      ]),
      sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake('تمسح فولدر `.git` عشان \"تبدأ من جديد\" — كده مسحت الـ history كله ومفيش رجوع لو مكنتش عامل push.', 'Deleting the `.git` folder to \"start fresh\" — that erases the entire history with no way back unless it was pushed.'),
        mistake('تفتكر إن GitHub هو اللي بيعمل الـ commits. الـ commit بيحصل local على جهازك، و GitHub مش بيعرف عنه حاجة لحد ما تعمل `push`.', 'Believing GitHub makes your commits. Commits are created locally; GitHub knows nothing about them until you `push`.'),
        mistake('تعمل commit بإيميل مختلف عن حسابك فالـ contributions متظهرش على البروفايل.', 'Committing with an email different from your account so contributions do not show on your profile.'),
        best('اعمل `git config --global` مرة واحدة على كل جهاز جديد، واستخدم `init.defaultBranch main`.', 'Run `git config --global` once on every new machine and set `init.defaultBranch main`.'),
        best('استخدم SSH keys أو credential manager بدل ما تكتب password كل مرة — GitHub أصلاً مش بيقبل passwords للـ Git operations من 2021.', 'Use SSH keys or a credential manager instead of typing a password — GitHub has not accepted account passwords for Git operations since 2021.'),
      ]),
    ],
    quiz: [
      {
        q: t('إيه أدق وصف للعلاقة بين Git و GitHub؟', 'What best describes the relationship between Git and GitHub?'),
        options: [
          t('GitHub هو النسخة الأونلاين من Git ومش بيشتغل غير بيه', 'GitHub is the online version of Git and Git only works through it'),
          t('Git أداة version control، و GitHub خدمة بتستضيف Git repositories وتضيف features زي الـ PRs', 'Git is a version control tool; GitHub is a service that hosts Git repositories and adds features like PRs'),
          t('هما نفس الحاجة باسمين', 'They are the same thing under two names'),
          t('Git بتاع Microsoft و GitHub مفتوح المصدر', 'Git is owned by Microsoft and GitHub is open source'),
        ],
        answer: 1,
        explanation: t('Git بيشتغل لوحده تماماً من غير نت. GitHub (زي GitLab و Bitbucket) مجرد مكان تعمل له push وبيضيف أدوات تعاون.', 'Git works fully on its own offline. GitHub (like GitLab and Bitbucket) is a place to push to that adds collaboration tools.'),
        difficulty: 'beginner',
      },
      {
        q: t('Git بيخزن إيه في كل commit؟', 'What does Git store for each commit?'),
        options: [
          t('الـ diff بين الـ commit والـ commit اللي قبله بس', 'Only the diff from the previous commit'),
          t('pointer لـ tree بيمثل snapshot كامل للمشروع + parent + metadata', 'A pointer to a tree representing a full project snapshot, plus parent(s) and metadata'),
          t('نسخة zip من المشروع', 'A zip copy of the project'),
          t('أسماء الملفات اللي اتغيرت بس', 'Only the names of changed files'),
        ],
        answer: 1,
        explanation: t('الـ commit بيشاور على tree كامل. الملفات اللي متغيرتش بيتعاد استخدام نفس الـ blob بتاعها فمفيش تكرار.', 'A commit points to a complete tree. Unchanged files reuse their existing blobs, so nothing is duplicated.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ملفين في فولدرات مختلفة بنفس المحتوى بالظبط — Git هيخزنهم إزاي؟', 'Two files in different folders have identical content. How does Git store them?'),
        options: [
          t('blob واحد، والـ trees الاتنين بيشاوروا عليه', 'One blob, referenced by both trees'),
          t('اتنين blobs منفصلين', 'Two separate blobs'),
          t('بيرفض يعمل commit', 'It refuses to commit'),
          t('بيخزن واحد ويتجاهل التاني', 'It stores one and ignores the other'),
        ],
        answer: 0,
        explanation: t('اسم الـ blob هو hash محتواه، فنفس المحتوى = نفس الـ hash = object واحد. الاسم والمكان متخزنين في الـ tree.', 'A blob is named by the hash of its content, so identical content means one object. Names and paths live in trees.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي يحصل لو عملت commit وأنت offline؟', 'What happens if you commit while offline?'),
        options: [
          t('الـ commit بيفشل', 'The commit fails'),
          t('الـ commit بيتسجل local عادي، وبيتبعت لما تعمل push', 'The commit is recorded locally and sent when you push'),
          t('Git بيستنى النت يرجع', 'Git waits for the connection'),
          t('الـ commit بيتحفظ في GitHub بعدين أوتوماتيك', 'GitHub saves it automatically later'),
        ],
        answer: 1,
        explanation: t('Git distributed: الـ repository الكامل على جهازك. بس `push` و `fetch` و `pull` هم اللي محتاجين network.', 'Git is distributed: the full repository is on your machine. Only `push`, `fetch` and `pull` need the network.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('استكشف الـ object database بنفسك', 'Explore the object database yourself'),
        difficulty: 'beginner',
        requirements: [
          t('اعمل repository جديد فيه ملفين بنفس المحتوى في فولدرات مختلفة', 'Create a new repository with two files of identical content in different folders'),
          t('اعمل commit واحد، وبعدين اطبع الـ tree بتاعه', 'Make one commit, then print its tree'),
          t('أثبت إن الملفين بيشاوروا على نفس الـ blob', 'Prove both files point to the same blob'),
        ],
        hints: [
          t('`git cat-file -p HEAD^{tree}` بيطبع الـ root tree', '`git cat-file -p HEAD^{tree}` prints the root tree'),
          t('`git ls-tree -r HEAD` بيطبع كل الملفات recursively مع الـ hash بتاعها', '`git ls-tree -r HEAD` lists every file recursively with its hash'),
        ],
        expected: t('هتلاقي نفس الـ SHA جنب الملفين.', 'You will see the same SHA next to both files.'),
        solution: {
          lang: 'bash',
          code: `mkdir objects-demo && cd objects-demo
git init
mkdir docs src
echo "same content" > docs/a.txt
echo "same content" > src/b.txt
git add . && git commit -m "Add two identical files"
git ls-tree -r HEAD
# 100644 blob 01e6138...  docs/a.txt
# 100644 blob 01e6138...  src/b.txt   <- same hash
git count-objects -v   # only one blob was written for both`,
        },
        explanation: t('الـ blob بيتسمى بالـ hash بتاع المحتوى بس، فالملفين بيشاوروا على object واحد، والفرق في الاسم والمسار متسجل في الـ trees.', 'Blobs are named by content hash only, so both paths reference one object; the different names and paths are recorded in the trees.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين Git و GitHub؟', 'What is the difference between Git and GitHub?'),
        a: t(
          'Git هو distributed version control system بيشتغل local ومش محتاج server. GitHub منصة hosting للـ Git repositories بتضيف Pull Requests و code review و Issues و Actions وصلاحيات. ممكن تستخدم Git من غير GitHub خالص (GitLab، Bitbucket، أو server بتاعك).',
          'Git is a distributed version control system that runs locally and needs no server. GitHub is a hosting platform for Git repositories that adds Pull Requests, code review, Issues, Actions and permissions. You can use Git without GitHub entirely (GitLab, Bitbucket or a self-hosted server).',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('يعني إيه distributed بالظبط؟', 'What exactly does distributed mean?')],
        mistakes: [t('تقول إن GitHub هو اللي بيعمل الـ version control', 'Saying GitHub is what performs version control')],
      },
      {
        q: t('Git بيخزن الـ history إزاي من جوه؟', 'How does Git store history internally?'),
        a: t(
          'كـ content-addressable object store في `.git/objects`. فيه blobs (محتوى ملفات)، trees (فولدرات)، commits (tree + parents + metadata)، و annotated tags. كل object اسمه SHA لمحتواه. الـ branches مجرد ملفات صغيرة فيها SHA لـ commit. Git بيخزن snapshots مش diffs، وبيضغط الـ objects في packfiles بـ delta compression عشان المساحة.',
          'As a content-addressable object store in `.git/objects`: blobs (file content), trees (directories), commits (tree + parents + metadata) and annotated tags. Each object is named by the SHA of its content. Branches are tiny files holding a commit SHA. Git stores snapshots rather than diffs, and packs objects into packfiles with delta compression to save space.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('ليه تغيير commit قديم بيغير كل الـ hashes اللي بعده؟', 'Why does changing an old commit change every hash after it?')],
        mistakes: [t('تقول إن Git بيخزن diffs بس', 'Claiming Git stores only diffs')],
      },
    ],
    related: ['git-basics-commits', 'git-branches', 'git-remotes-pull-requests'],
    realWorld: [
      t('كل شركة software تقريباً بتستخدم Git، والـ CI/CD بيتشغل على كل push.', 'Virtually every software company uses Git, and CI/CD pipelines run on every push.'),
      t('الـ open source كله تقريباً على GitHub أو GitLab، والمساهمة فيه بتبدأ بـ fork و clone.', 'Almost all open source lives on GitHub or GitLab, and contributing starts with a fork and a clone.'),
    ],
  },

  // ───────────────────────────────────────────── 2. git-basics-commits
  {
    id: 'git-basics-commits',
    title: t('الـ Working Directory والـ Staging Area والـ Commits', 'Working Directory, Staging Area and Commits'),
    summary: t(
      'الـ three areas في Git، إزاي تختار التغييرات اللي هتدخل الـ commit، وإزاي تقرا الـ history وتصلح آخر commit.',
      'Git\'s three areas, how to choose exactly which changes go into a commit, and how to read history and fix the last commit.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    group: t('أساسيات Git', 'Git Fundamentals'),
    prerequisites: ['git-intro'],
    objectives: [
      t('تفهم الـ working directory والـ staging area (index) والـ repository', 'Understand the working directory, the staging area (index) and the repository'),
      t('تقرا `git status` و `git diff` وتفهم كل سطر', 'Read `git status` and `git diff` line by line'),
      t('تعمل commits صغيرة ومركزة بـ `git add -p`', 'Create small, focused commits with `git add -p`'),
      t('تتصفح الـ history بـ `git log` و `git show`', 'Browse history with `git log` and `git show`'),
      t('تلغي تغييرات بـ `git restore` وتصلح آخر commit بـ `--amend`', 'Discard changes with `git restore` and fix the last commit with `--amend`'),
    ],
    sections: [
      sec('three-areas', t('الـ Three Areas', 'The three areas'), [
        p(
          "تخيل إنك بتجهز طلبية في مطعم. المطبخ هو الـ **working directory** — بتطبخ وبتغير براحتك. الـ **staging area** (اسمها الرسمي *index*) هي الصينية: بتحط عليها الأطباق اللي جاهزة تطلع بس. والـ **repository** هو دفتر الطلبات اللي اتسلمت فعلاً — كل طلبية (commit) اتسجلت ومش هتتغير. يعني ممكن تكون عدّلت 5 ملفات بس تحط 2 بس على الصينية وتعملهم commit، والـ 3 التانيين يفضلوا في المطبخ لـ commit تاني.",
          "Picture preparing an order in a restaurant. The kitchen is the **working directory** — you cook and change things freely. The **staging area** (officially the *index*) is the tray: you place only the dishes that are ready to go out. The **repository** is the ledger of delivered orders — every commit is recorded and immutable. You may have edited five files but put only two on the tray and commit them, leaving the other three in the kitchen for a later commit.",
        ),
        diagram(t(`
          flowchart LR
            WD["Working Directory - الملفات اللي بتعدلها"] -->|"git add"| SA["Staging Area - index"]
            SA -->|"git commit"| R[("Repository - .git")]
            R -->|"git switch / git restore"| WD
            SA -->|"git restore --staged"| WD
        `, `
          flowchart LR
            WD["Working Directory - files you edit"] -->|"git add"| SA["Staging Area - index"]
            SA -->|"git commit"| R[("Repository - .git")]
            R -->|"git switch / git restore"| WD
            SA -->|"git restore --staged"| WD
        `)),
        p(
          "من جوه: لما تعمل `git add`، Git بيعمل blob للمحتوى الحالي للملف فوراً ويكتب في ملف `.git/index` إن المسار ده دلوقتي بيشاور على الـ blob ده. فلو عدّلت الملف تاني بعد الـ `add`، التعديل الجديد **مش** هيدخل الـ commit لحد ما تعمل `add` تاني. والـ `commit` بيحوّل الـ index لـ tree objects ويعمل commit object بيشاور عليه ويحرّك الـ branch.",
          "Internally: `git add` immediately writes a blob for the file's current content and records in `.git/index` that the path now points to that blob. So if you edit the file again after `add`, the new edit is **not** in the next commit until you `add` again. `commit` turns the index into tree objects, writes a commit object pointing to the root tree, and moves the branch forward.",
        ),
        table(
          [t('حالة الملف', 'File state'), t('معناها', 'Meaning'), t('تنقله إزاي', 'How to move it')],
          ['Untracked', t('ملف جديد Git عمره ما شافه', 'New file Git has never seen'), '`git add <file>`'],
          ['Modified', t('اتغير عن آخر commit ولسه مش في الـ index', 'Changed since last commit, not yet staged'), '`git add <file>`'],
          ['Staged', t('في الـ index وجاهز للـ commit', 'In the index, ready to commit'), '`git commit`'],
          ['Committed / Unmodified', t('زي آخر commit بالظبط', 'Identical to the last commit'), t('عدّله فيبقى Modified', 'Edit it to make it Modified')],
        ),
      ]),
      sec('status-diff', t('اقرا status و diff صح', 'Reading status and diff'), [
        p(
          "`git status` هو أكتر أمر هتكتبه في حياتك. اتعود تكتبه قبل وبعد كل `add` و `commit`. الـ output بتاعه بيقولك على الـ branch والملفات في كل area:",
          "`git status` is the command you will type most. Get used to running it before and after every `add` and `commit`. It tells you the current branch and which files are in which area:",
        ),
        code('bash', `
          echo "<p>hi</p>" >> index.html
          echo "body{}" > style.css
          git status
        `, {
          notes: [
            [1, 'عدّلنا ملف tracked — هيبقى modified.', 'We edit a tracked file — it becomes modified.'],
            [2, 'ملف جديد خالص — هيبقى untracked.', 'A brand-new file — it is untracked.'],
          ],
          output: `
            On branch main
            Changes not staged for commit:
              (use "git add <file>..." to update what will be committed)
              (use "git restore <file>..." to discard changes in working directory)
            	modified:   index.html

            Untracked files:
              (use "git add <file>..." to include in what will be committed)
            	style.css

            no changes added to commit (use "git add" and/or "git commit -a")
          `,
        }),
        p(
          "الشكل المختصر `git status -s` بيدي عمودين: العمود الأول = حالة الـ index، والتاني = حالة الـ working directory. `M ` (M في الأول) يعني staged، ` M` يعني modified ومش staged، `MM` يعني staged وبعدين اتعدل تاني، و `??` يعني untracked.",
          "The short form `git status -s` shows two columns: the first is the index state, the second the working-directory state. `M ` (M first) means staged, ` M` means modified but unstaged, `MM` means staged and then modified again, and `??` means untracked.",
        ),
        code('bash', `
          git add index.html
          git status -s
          git diff            # working dir vs index
          git diff --staged   # index vs last commit
        `, {
          notes: [
            [3, 'من غير flags: بيوريك اللي اتغير ولسه **مش** staged — هنا فاضي لأننا عملنا add.', 'With no flags: shows changes **not yet** staged — empty here because we added.'],
            [4, '`--staged` (أو `--cached`): اللي هيدخل الـ commit الجاي فعلاً.', '`--staged` (alias `--cached`): exactly what the next commit will contain.'],
          ],
          output: `
            M  index.html
            ?? style.css
            diff --git a/index.html b/index.html
            index 10849c0..07919f2 100644
            --- a/index.html
            +++ b/index.html
            @@ -1 +1,2 @@
             <h1>Shop</h1>
            +<p>hi</p>
          `,
        }),
        tip('`@@ -1 +1,2 @@` معناها: في النسخة القديمة بدأنا من سطر 1 وكان سطر واحد، وفي الجديدة من سطر 1 وبقوا سطرين.', '`@@ -1 +1,2 @@` means: the old version starts at line 1 with 1 line, the new version starts at line 1 with 2 lines.'),
      ]),
      sec('committing', t('إزاي تعمل commit كويس', 'Making good commits'), [
        p(
          "الـ commit المثالي **atomic**: بيعمل حاجة واحدة منطقية، والمشروع بيشتغل بعده. ليه؟ لأن لو حصل bug بعدين، تقدر تعمل `revert` للـ commit ده بس، أو `git bisect` يلاقيه بسرعة. لو commit واحد فيه \"fix login + new navbar + rename variables\" مش هتعرف ترجّع جزء من غير التاني.",
          "An ideal commit is **atomic**: it does one logical thing and the project works after it. Why? If a bug shows up later you can `revert` just that commit, or `git bisect` will find it quickly. A commit containing \"fix login + new navbar + rename variables\" cannot be partially undone.",
        ),
        code('bash', `
          git add -p src/cart.js
          # Stage this hunk [y,n,q,a,d,s,e,?]? y
          git commit -m "Fix cart total when quantity is zero"
          git commit   # opens editor for subject + body
          git commit -am "Update copy on checkout page"
        `, {
          notes: [
            [1, '`-p` (patch) بيعرض كل hunk لوحده وتختار y/n — تقدر تقسّم تعديلات ملف واحد على أكتر من commit.', '`-p` (patch) walks you through each hunk with y/n — split edits in one file across several commits.'],
            [4, 'من غير `-m` بيفتح الـ editor: سطر أول عنوان، سطر فاضي، وبعدين body يشرح *ليه*.', 'Without `-m` the editor opens: first line subject, blank line, then a body explaining *why*.'],
            [5, '`-a` بيعمل stage لكل الملفات الـ tracked المعدلة — بس مش الـ untracked. استخدمه بحذر.', '`-a` stages all modified tracked files — never untracked ones. Use it carefully.'],
          ],
        }),
        p(
          "رسالة الـ commit: سطر عنوان أقل من ~50 حرف بصيغة الأمر (\"Fix\" مش \"Fixed\")، وبعدين سطر فاضي، وبعدين شرح السبب. الـ diff بيقول *إيه* اللي اتغير، الرسالة لازم تقول *ليه*. هنتكلم عن صيغة موحدة في [[git-conventional-commits]].",
          "Commit message: a subject under ~50 characters in the imperative (\"Fix\" not \"Fixed\"), a blank line, then the reasoning. The diff says *what* changed; the message must say *why*. We cover a standard format in [[git-conventional-commits]].",
        ),
      ]),
      sec('history', t('تصفح الـ History', 'Browsing history'), [
        code('bash', `
          git log --oneline --graph --decorate -n 5
          git log --author="Mohamed" --since="2 weeks ago"
          git log -p -- src/cart.js
          git log -S "calculateTotal"
          git show a1b2c3d
        `, {
          notes: [
            [1, 'أشهر شكل: سطر لكل commit مع رسم الـ branches وأسماء الـ refs.', 'The most useful view: one line per commit with branch graph and ref names.'],
            [3, '`-p` بيوري الـ diff بتاع كل commit، و `--` بيقصر على ملف معين.', '`-p` shows each commit\'s diff; `--` restricts to a path.'],
            [4, '`-S` (pickaxe): الـ commits اللي زوّدت أو شالت النص ده — ممتاز تدور إمتى function اتمسحت.', '`-S` (pickaxe): commits that added or removed this string — great for finding when a function vanished.'],
            [5, '`show` بيعرض الـ metadata والـ diff بتاع commit واحد.', '`show` prints one commit\'s metadata and diff.'],
          ],
          output: `
            * 9c4e2f1 (HEAD -> main, origin/main) Fix cart total when quantity is zero
            * 51d0a7b Add checkout page
            * 3fa9e10 Add homepage
          `,
        }),
        p(
          "الـ references المهمة: `HEAD` = الـ commit اللي أنت واقف عليه، `HEAD~1` = الـ parent بتاعه، `HEAD~3` = تلت خطوات لورا. و `HEAD^2` = الـ parent التاني لـ merge commit.",
          "Useful references: `HEAD` is the commit you are on, `HEAD~1` its parent, `HEAD~3` three steps back, and `HEAD^2` the second parent of a merge commit.",
        ),
      ]),
      sec('undo', t('الرجوع في التغييرات', 'Undoing changes'), [
        version('`git restore` و `git switch` اتضافوا في Git 2.23 (2019) عشان يقسموا شغل `git checkout` اللي كان بيعمل حاجات كتير.', '`git restore` and `git switch` were added in Git 2.23 (2019) to split up the overloaded `git checkout`.'),
        code('bash', `
          git restore index.html
          git restore --staged style.css
          git restore --source=HEAD~2 src/cart.js
          git commit --amend -m "Fix cart total when quantity is zero"
          git commit --amend --no-edit
        `, {
          notes: [
            [1, 'يرجّع الملف في الـ working directory لنسخة الـ index — **التعديلات اللي مش committed بتضيع نهائياً**.', 'Restores the working copy from the index — **uncommitted edits are lost for good**.'],
            [2, 'يشيل الملف من الـ staging area بس، والتعديلات تفضل في الملف.', 'Unstages the file; your edits stay in the working copy.'],
            [3, 'يجيب نسخة الملف من commit قديم.', 'Brings back the file as it was in an older commit.'],
            [4, '`--amend` بيستبدل آخر commit بواحد جديد (SHA جديد) فيه الـ index الحالي والرسالة الجديدة.', '`--amend` replaces the last commit with a new one (new SHA) using the current index and message.'],
            [5, 'نسيت ملف؟ اعمله `add` وبعدين `--amend --no-edit` يضيفه لنفس الـ commit.', 'Forgot a file? `add` it and `--amend --no-edit` folds it into the same commit.'],
          ],
        }),
        table(
          [t('عايز', 'I want to'), t('الأمر', 'Command'), t('خطر؟', 'Dangerous?')],
          [t('ألغي تعديلات ملف مش staged', 'Discard unstaged edits to a file'), '`git restore <file>`', t('أيوه — مفيش رجوع', 'Yes — irreversible')],
          [t('أشيل ملف من الـ staging', 'Unstage a file'), '`git restore --staged <file>`', t('لأ', 'No')],
          [t('أعدّل رسالة أو محتوى آخر commit', 'Edit the last commit\'s message or content'), '`git commit --amend`', t('بس لو اتعمله push', 'Only if already pushed')],
          [t('أرجّع commit قديم بـ commit عكسي', 'Undo an old commit with an inverse commit'), '`git revert <sha>`', t('لأ — آمن للـ shared branches', 'No — safe on shared branches')],
        ),
        tip('الـ `reset` بأنواعه و `revert` و `reflog` بنشرحهم بالتفصيل في [[git-gitignore-useful-commands]].', 'The `reset` modes, `revert` and `reflog` are covered in depth in [[git-gitignore-useful-commands]].'),
      ]),
      sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake('`git add .` وبعدين commit من غير ما تبص على `git diff --staged` — كده بتعمل commit لـ `console.log` وملفات `.env` بالغلط.', 'Running `git add .` and committing without checking `git diff --staged` — that is how `console.log`s and `.env` files sneak in.'),
        mistake('`--amend` على commit اتعمله push لـ branch مشترك — الـ SHA بيتغير والزمايل هيلاقوا history مختلف.', 'Using `--amend` on a commit already pushed to a shared branch — the SHA changes and teammates get diverged history.'),
        mistake('commit واحد ضخم آخر اليوم بعنوان \"updates\" — مستحيل حد يعمله review أو revert.', 'One huge end-of-day commit titled \"updates\" — impossible to review or revert.'),
        best('اعمل commit كل ما توصل لنقطة شغالة منطقية، حتى لو صغيرة. تقدر تجمعهم بعدين بـ interactive rebase قبل الـ PR.', 'Commit whenever you reach a small working, logical point. You can squash them later with interactive rebase before the PR.'),
        best('اقرا الـ staged diff قبل كل commit: `git diff --staged`.', 'Read the staged diff before every commit: `git diff --staged`.'),
      ]),
    ],
    quiz: [
      {
        q: t('عدّلت `app.js` وعملت `git add app.js` وبعدين عدّلته تاني وعملت `git commit`. إيه اللي دخل الـ commit؟', 'You edit `app.js`, run `git add app.js`, edit it again, then `git commit`. What is committed?'),
        options: [
          t('التعديلين', 'Both edits'),
          t('التعديل الأول بس — التاني لسه في الـ working directory', 'Only the first edit — the second is still in the working directory'),
          t('التعديل التاني بس', 'Only the second edit'),
          t('مفيش حاجة — Git هيطلع error', 'Nothing — Git errors out'),
        ],
        answer: 1,
        explanation: t('`git add` بياخد snapshot للمحتوى وقتها في الـ index. أي تعديل بعده محتاج `add` جديد. `git status -s` هيوريك `MM`.', '`git add` snapshots the content into the index at that moment. Later edits need another `add`. `git status -s` would show `MM`.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي أمر بيوريك بالظبط اللي هيدخل الـ commit الجاي؟', 'Which command shows exactly what the next commit will contain?'),
        options: [t('`git diff`', '`git diff`'), t('`git diff --staged`', '`git diff --staged`'), t('`git log -p`', '`git log -p`'), t('`git status -s`', '`git status -s`')],
        answer: 1,
        explanation: t('`--staged` بيقارن الـ index بـ HEAD. `git diff` العادي بيقارن الـ working directory بالـ index.', '`--staged` compares the index with HEAD. Plain `git diff` compares the working directory with the index.'),
        difficulty: 'beginner',
      },
      {
        q: t('`git commit -am \"msg\"` — إيه اللي مش هيدخل؟', '`git commit -am \"msg\"` — what will NOT be included?'),
        options: [t('الملفات الـ modified', 'Modified files'), t('الملفات المحذوفة الـ tracked', 'Deleted tracked files'), t('الملفات الـ untracked الجديدة', 'New untracked files'), t('الملفات الـ staged', 'Staged files')],
        answer: 2,
        explanation: t('`-a` بيعمل stage للملفات اللي Git بيتابعها بس. الملفات الجديدة لازم `git add` صريح.', '`-a` only stages files Git already tracks. New files need an explicit `git add`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي بيحصل للـ SHA بعد `git commit --amend`؟', 'What happens to the SHA after `git commit --amend`?'),
        options: [t('بيفضل زي ما هو', 'It stays the same'), t('commit جديد بـ SHA جديد بيحل محل القديم', 'A new commit with a new SHA replaces the old one'), t('بيتضاف commit تاني بعده', 'A second commit is added after it'), t('الـ SHA بيتمسح', 'The SHA is deleted')],
        answer: 1,
        explanation: t('الـ commits immutable. الـ amend بيعمل commit جديد والـ branch بيشاور عليه، والقديم بيفضل في الـ reflog لفترة.', 'Commits are immutable. Amend creates a new commit, the branch points to it, and the old one lingers in the reflog for a while.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('قسّم تعديلات ملف واحد على commitين', 'Split one file\'s edits into two commits'),
        difficulty: 'intermediate',
        requirements: [
          t('عدّل ملف في مكانين: bug fix فوق، و feature جديدة تحت', 'Edit one file in two places: a bug fix at the top and a new feature at the bottom'),
          t('اعمل commit للـ fix لوحده، وبعدين commit للـ feature', 'Commit the fix alone, then commit the feature'),
          t('اتأكد بـ `git log -p` إن كل commit فيه تعديل واحد', 'Verify with `git log -p` that each commit contains one change'),
        ],
        hints: [t('`git add -p` واختار `y` للـ hunk الأول و `n` للتاني', 'Use `git add -p`, answering `y` for the first hunk and `n` for the second'), t('لو الـ hunks لازقين في بعض استخدم `s` عشان تقسّمهم', 'If hunks are merged together, press `s` to split them')],
        expected: t('commitين، كل واحد فيه hunk واحد بس.', 'Two commits, each containing a single hunk.'),
        solution: {
          lang: 'bash',
          code: `# after editing cart.js in two distant places
git add -p cart.js        # answer y for the fix hunk, n for the feature hunk
git diff --staged         # confirm only the fix is staged
git commit -m "Fix rounding of cart total"
git add cart.js           # stage the remaining feature hunk
git commit -m "Add free-shipping banner logic"
git log -p -2 --oneline`,
        },
        explanation: t('الـ index بيخليك تبني الـ commit سطر بسطر. ده بيخلي الـ history قابل للمراجعة والـ revert لكل تغيير لوحده.', 'The index lets you build a commit hunk by hunk, keeping history reviewable and each change individually revertible.'),
      },
    ],
    interview: [
      {
        q: t('ليه Git عنده staging area؟ مش كان أسهل commit على طول؟', 'Why does Git have a staging area? Wouldn\'t committing directly be simpler?'),
        a: t(
          'الـ staging area بتفصل \"إيه اللي اتغير\" عن \"إيه اللي عايز أسجله دلوقتي\". بتخليك تعمل commits atomic من working directory فيه تعديلات كتير، تختار hunks بـ `add -p`، وتراجع بـ `diff --staged` قبل التسجيل. كمان أثناء الـ merge الـ index بيشيل حالة الـ conflicts (stages 1/2/3).',
          'The staging area decouples \"what changed\" from \"what I want to record now\". It enables atomic commits from a messy working directory, hunk selection with `add -p`, and review with `diff --staged`. During merges the index also holds conflict stages (1/2/3).',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه الفرق بين `git diff` و `git diff --staged`؟', 'What is the difference between `git diff` and `git diff --staged`?')],
        mistakes: [t('تقول إنها مجرد خطوة زيادة ملهاش لازمة', 'Calling it a pointless extra step')],
      },
      {
        q: t('عملت commit ونسيت ملف. هتعمل إيه؟ وإيه اللي يتغير لو كنت عامل push؟', 'You committed but forgot a file. What do you do, and what changes if you already pushed?'),
        a: t(
          'لو لسه local: `git add file` و `git commit --amend --no-edit`. لو اتعمله push لـ branch بتاعك لوحدك: amend و `git push --force-with-lease`. لو branch مشترك زي `main`: متعدلش الـ history، اعمل commit جديد بالملف.',
          'If local only: `git add file` then `git commit --amend --no-edit`. If pushed to your own feature branch: amend and `git push --force-with-lease`. If on a shared branch like `main`: do not rewrite history — make a new commit with the file.',
        ),
        level: 'junior',
        kind: 'scenario',
        followUps: [t('ليه `--force-with-lease` أأمن من `--force`؟', 'Why is `--force-with-lease` safer than `--force`?')],
        mistakes: [t('تعمل `push --force` على `main`', 'Force-pushing to `main`')],
      },
    ],
    related: ['git-intro', 'git-branches', 'git-gitignore-useful-commands', 'git-conventional-commits'],
    realWorld: [
      t('في الـ code review، PR فيه commits صغيرة واضحة بيتراجع أسرع بكتير.', 'In code review, a PR made of small, clear commits is reviewed much faster.'),
      t('أدوات زي lint-staged بتشغل الـ linters على الملفات الـ staged بس قبل كل commit.', 'Tools like lint-staged run linters only on staged files before each commit.'),
    ],
  },

  // ───────────────────────────────────────────── 3. git-branches
  {
    id: 'git-branches',
    title: t('الـ Branches والـ HEAD', 'Branches and HEAD'),
    summary: t(
      'الـ branch في Git مجرد pointer خفيف على commit — هنفهم ده إزاي بيخلي الشغل المتوازي سهل، و HEAD بيشاور على إيه، ويعني إيه detached HEAD.',
      'A Git branch is just a lightweight pointer to a commit — learn how that makes parallel work cheap, what HEAD points to, and what a detached HEAD is.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    group: t('الـ Branching', 'Branching'),
    prerequisites: ['git-basics-commits'],
    objectives: [
      t('تفهم إن الـ branch ملف فيه SHA بيتحرك مع كل commit', 'Understand that a branch is a file holding a SHA that moves with each commit'),
      t('تفهم HEAD وعلاقته بالـ branch الحالي', 'Understand HEAD and its relationship to the current branch'),
      t('تعمل وتنقل وتمسح وتسمي branches بـ `git switch` و `git branch`', 'Create, switch, delete and rename branches with `git switch` and `git branch`'),
      t('تتعامل مع detached HEAD من غير ما تضيع commits', 'Handle a detached HEAD without losing commits'),
    ],
    sections: [
      sec('what', t('يعني إيه branch؟', 'What is a branch?'), [
        p(
          "في أنظمة قديمة الـ branch كان نسخة كاملة من الفولدر. في Git الـ branch هو **ملف نصي صغير** في `.git/refs/heads/` جواه SHA بتاع commit واحد — 40 حرف + newline = 41 byte. عشان كده عمل branch في Git بياخد millisecond مهما كان حجم المشروع. وكل ما تعمل commit وأنت على branch، Git بيحدّث الملف ده بالـ SHA الجديد — يعني الـ branch **بيمشي لقدام** مع الشغل.",
          "In older systems a branch was a full copy of the directory. In Git a branch is a **tiny text file** in `.git/refs/heads/` containing one commit SHA — 40 characters plus a newline, 41 bytes. That is why creating a branch takes a millisecond regardless of project size. Each time you commit on a branch, Git rewrites that file with the new SHA — the branch **moves forward** with your work.",
        ),
        p(
          "و **HEAD** هو \"أنت واقف فين\". في الحالة العادية HEAD بيشاور على **branch** (مش على commit مباشرة) — ملف `.git/HEAD` جواه `ref: refs/heads/main`. فلما تعمل commit، Git بيعمل الـ commit الجديد بـ parent = الـ commit الحالي، وبعدين يحرّك الـ branch اللي HEAD بيشاور عليه.",
          "**HEAD** means \"where you are now\". Normally HEAD points to a **branch** (not directly to a commit) — `.git/HEAD` contains `ref: refs/heads/main`. When you commit, Git creates the new commit with the current commit as parent, then moves the branch HEAD points to.",
        ),
        code('bash', `
          git switch -c feature/cart
          cat .git/HEAD
          cat .git/refs/heads/main
          git branch -v
        `, {
          notes: [
            [1, '`-c` بيعمل branch جديد من الـ commit الحالي وينقلك عليه.', '`-c` creates a new branch at the current commit and switches to it.'],
            [2, 'HEAD دلوقتي بيشاور على الـ branch الجديد.', 'HEAD now points to the new branch.'],
            [3, 'الـ branch مجرد SHA. الاتنين بيشاوروا على نفس الـ commit لحد دلوقتي.', 'A branch is just a SHA. Both branches point to the same commit so far.'],
            [4, 'النجمة جنب الـ branch الحالي.', 'The asterisk marks the current branch.'],
          ],
          output: `
            Switched to a new branch 'feature/cart'
            ref: refs/heads/feature/cart
            14cef330e7f7709e9f6fa883fdb2e06f770fe0af
            * feature/cart 14cef33 Add homepage
              main         14cef33 Add homepage
          `,
        }),
      ]),
      sec('how-it-moves', t('الـ branches بتتحرك إزاي — خطوة بخطوة', 'How branches move — step by step'), [
        p(
          "خلينا نتتبع سيناريو حقيقي: أنت على `main` عندك commitين، عملت `feature/cart` وعملت عليه commitين، وفي نفس الوقت زميلك عمل commit fix على `main`. دلوقتي الـ history **اتفرّع** (diverged).",
          "Let us trace a real scenario: you are on `main` with two commits, you create `feature/cart` and commit twice there, while a teammate commits a fix on `main`. The history has now **diverged**.",
        ),
        diagram(`
          gitGraph
            commit id: "A"
            commit id: "B"
            branch feature/cart
            checkout feature/cart
            commit id: "C"
            commit id: "D"
            checkout main
            commit id: "E-hotfix"
        `, t('`main` بيشاور على E و `feature/cart` بيشاور على D، والاتنين ليهم نفس الـ ancestor B', '`main` points to E and `feature/cart` to D; both share ancestor B')),
        ol(
          ["`git switch -c feature/cart` وأنت على B: ملف جديد `refs/heads/feature/cart` = B، و HEAD → feature/cart.", "`git switch -c feature/cart` while on B: new file `refs/heads/feature/cart` = B, and HEAD → feature/cart."],
          ["`git commit` → commit C بـ parent B، و `feature/cart` = C. الـ `main` لسه B.", "`git commit` → commit C with parent B; `feature/cart` = C. `main` is still B."],
          ["commit تاني → D بـ parent C، و `feature/cart` = D.", "Another commit → D with parent C; `feature/cart` = D."],
          ["`git switch main`: HEAD → main، والـ working directory بيتحدث لـ snapshot الـ B.", "`git switch main`: HEAD → main, and the working directory is updated to snapshot B."],
          ["commit E على main → `main` = E. دلوقتي الاتنين اتفرعوا من B.", "Commit E on main → `main` = E. The two branches have diverged from B."],
        ),
        info('لما تعمل `switch`، Git بيغير الملفات في الـ working directory عشان تطابق الـ branch التاني. لو عندك تعديلات مش committed هتتعارض، Git بيرفض الـ switch عشان ميضيعهاش — اعمل commit أو `git stash` الأول.', 'When you `switch`, Git rewrites working-directory files to match the target branch. If uncommitted edits would conflict, Git refuses the switch to avoid losing them — commit or `git stash` first.'),
      ]),
      sec('commands', t('أوامر الـ branches', 'Branch commands'), [
        code('bash', `
          git branch                       # list local branches
          git branch -a                    # include remote-tracking branches
          git switch main                  # move to an existing branch
          git switch -c fix/login-redirect # create + switch
          git switch -                     # go back to the previous branch
          git branch -m fix/login-redirect fix/auth-redirect
          git branch -d feature/cart       # delete (only if merged)
          git branch -D spike/old-idea     # force delete
          git branch --merged main         # branches already merged into main
        `, {
          notes: [
            [2, '`-a` بيعرض كمان `remotes/origin/*` — نسخ local من آخر حالة شفتها للـ branches على الـ server.', '`-a` also shows `remotes/origin/*` — local copies of the last known state of server branches.'],
            [5, '`-` زي `cd -`: يرجعك للـ branch اللي كنت عليه قبل كده.', '`-` works like `cd -`: back to the branch you were on before.'],
            [7, '`-d` بيرفض يمسح branch فيه commits مش merged — حماية ليك.', '`-d` refuses to delete a branch with unmerged commits — a safety net.'],
            [8, '`-D` بيمسح غصب عنه. الـ commits مش بتتمسح فوراً، تقدر تلاقيها في `git reflog`.', '`-D` forces deletion. The commits are not destroyed immediately; `git reflog` can still find them.'],
            [9, 'مفيد تنضّف بيه الـ branches القديمة.', 'Handy for cleaning up stale branches.'],
          ],
        }),
        table(
          [t('الغرض', 'Purpose'), t('الطريقة القديمة', 'Old way'), t('الطريقة الحديثة (2.23+)', 'Modern way (2.23+)')],
          [t('تروح لـ branch', 'Switch branch'), '`git checkout main`', '`git switch main`'],
          [t('تعمل branch وتروحله', 'Create and switch'), '`git checkout -b feat`', '`git switch -c feat`'],
          [t('ترجّع ملف', 'Restore a file'), '`git checkout -- file`', '`git restore file`'],
          [t('تروح لـ commit معين', 'Go to a specific commit'), '`git checkout a1b2c3`', '`git switch --detach a1b2c3`'],
        ),
        tip('`git checkout` لسه شغال وهتشوفه في كل حتة، بس `switch` و `restore` أوضح وأأمن لأن كل واحد بيعمل حاجة واحدة.', '`git checkout` still works and appears everywhere, but `switch` and `restore` are clearer and safer because each does one job.'),
      ]),
      sec('detached-head', t('الـ Detached HEAD', 'Detached HEAD'), [
        p(
          "لو عملت switch لـ commit معين أو tag بدل branch، HEAD بيشاور على **commit مباشرة** مش على branch — ده اسمه *detached HEAD*. تقدر تتفرج وتجرب وحتى تعمل commits، بس الـ commits دي محدش بيشاور عليها غير HEAD. أول ما تعمل switch لـ branch تاني، مفيش ref بيمسكها، وبعد فترة الـ garbage collector هيمسحها.",
          "If you switch to a specific commit or tag instead of a branch, HEAD points **directly to a commit** — this is a *detached HEAD*. You can look around, experiment and even commit, but nothing but HEAD references those commits. As soon as you switch away, no ref holds them, and eventually garbage collection removes them.",
        ),
        code('bash', `
          git switch --detach v1.2.0
          # ... experiment, then commit ...
          git commit -am "Try faster image loading"
          git switch -c experiment/fast-images
        `, {
          notes: [
            [1, 'بتقف على الـ tag عشان تجرب نسخة قديمة — HEAD detached.', 'Check out a tag to inspect an old release — HEAD is detached.'],
            [4, 'عجبك الشغل؟ اعمل branch من مكانك الحالي فالـ commits تتحفظ.', 'Like the result? Create a branch right here so the commits are kept.'],
          ],
          output: `
            HEAD is now at 3fa9e10 Release 1.2.0
            [detached HEAD 7d2c1aa] Try faster image loading
             1 file changed, 4 insertions(+), 2 deletions(-)
            Switched to a new branch 'experiment/fast-images'
          `,
        }),
        diagram(t(`
          flowchart LR
            subgraph N["الحالة العادية"]
              H1["HEAD"] --> B1["main"] --> C1["commit E"]
            end
            subgraph D["Detached HEAD"]
              H2["HEAD"] --> C2["commit 3fa9 مباشرة"]
            end
        `, `
          flowchart LR
            subgraph N["Normal state"]
              H1["HEAD"] --> B1["main"] --> C1["commit E"]
            end
            subgraph D["Detached HEAD"]
              H2["HEAD"] --> C2["commit 3fa9 directly"]
            end
        `)),
        warn('لو خرجت من detached HEAD ونسيت تعمل branch، الـ commits لسه موجودة في `git reflog` لمدة ~90 يوم (default). دور على الـ SHA واعمل `git branch rescue <sha>`.', 'If you left a detached HEAD without creating a branch, the commits are still in `git reflog` for about 90 days by default. Find the SHA and run `git branch rescue <sha>`.'),
      ]),
      sec('naming-practices', t('تسمية الـ branches وأفضل الممارسات', 'Naming and best practices'), [
        p(
          "أغلب الفرق بتستخدم prefix يوضح نوع الشغل: `feature/`، `fix/`، `chore/`، `hotfix/`، وأحياناً رقم الـ ticket: `feature/SHOP-142-cart-coupons`. ده بيخلي `git branch` مقروء، وبيخلي أدوات زي Jira تربط الـ branch بالـ ticket أوتوماتيك.",
          "Most teams use a prefix that states the kind of work: `feature/`, `fix/`, `chore/`, `hotfix/`, often with a ticket number: `feature/SHOP-142-cart-coupons`. It keeps `git branch` readable and lets tools like Jira link the branch to the ticket automatically.",
        ),
        mistake('تشتغل على `main` على طول وبعدين تكتشف إنك محتاج PR — الحل: `git switch -c feature/x` (الـ commits بتتنقل معاك) وبعدين رجّع `main` لـ `origin/main`.', 'Working directly on `main` then realizing you need a PR — fix: `git switch -c feature/x` (commits come with you), then reset `main` back to `origin/main`.'),
        mistake('branches بتعيش أسابيع من غير ما تاخد آخر تعديلات `main` — الـ merge في الآخر بيبقى كابوس conflicts.', 'Branches living for weeks without pulling in `main` — the final merge becomes a conflict nightmare.'),
        best('branch لكل مهمة، قصير العمر (أيام مش أسابيع)، وامسحه بعد الـ merge.', 'One branch per task, short-lived (days, not weeks), deleted after merging.'),
        best('اسماء lowercase بـ `-` و `/`، من غير مسافات أو حروف خاصة.', 'Use lowercase names with `-` and `/`, no spaces or special characters.'),
      ]),
    ],
    quiz: [
      {
        q: t('الـ branch في Git فعلياً إيه؟', 'What is a Git branch physically?'),
        options: [t('نسخة من كل ملفات المشروع', 'A copy of every project file'), t('ملف صغير فيه SHA لـ commit', 'A small file containing a commit SHA'), t('فولدر جوه `.git/branches`', 'A folder inside `.git/branches`'), t('commit خاص', 'A special commit')],
        answer: 1,
        explanation: t('الـ branch = ref بيشاور على commit. عشان كده إنشاؤه وحذفه شبه مجانيين.', 'A branch is a ref pointing to a commit, which is why creating and deleting branches is nearly free.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنت على `main` وعملت commit. إيه اللي بيتحرك؟', 'You are on `main` and commit. What moves?'),
        options: [t('HEAD بس', 'Only HEAD'), t('`main` (و HEAD بيفضل بيشاور على `main`)', '`main` (and HEAD keeps pointing at `main`)'), t('كل الـ branches', 'All branches'), t('ولا حاجة', 'Nothing')],
        answer: 1,
        explanation: t('HEAD بيشاور على `main`، فـ Git بيحرك `main` للـ commit الجديد. HEAD نفسه لسه فيه `ref: refs/heads/main`.', 'HEAD points to `main`, so Git advances `main` to the new commit. HEAD itself still contains `ref: refs/heads/main`.'),
        difficulty: 'beginner',
      },
      {
        q: t('عملت commits في detached HEAD وبعدين `git switch main`. إيه اللي حصل للـ commits؟', 'You made commits on a detached HEAD, then ran `git switch main`. What happened to those commits?'),
        options: [t('اتمسحت فوراً', 'Deleted immediately'), t('اتعملها merge في main', 'Merged into main'), t('موجودة بس مفيش ref بيشاور عليها — تقدر ترجعها من الـ reflog', 'They exist but no ref points to them — recoverable via reflog'), t('اتنقلت لـ branch اسمه detached', 'Moved to a branch named detached')],
        answer: 2,
        explanation: t('الـ commits بتفضل في الـ object database لحد ما الـ GC يشيلها (بعد انتهاء صلاحية الـ reflog). `git reflog` + `git branch name sha` بيرجعوها.', 'They stay in the object database until GC removes them after the reflog expires. `git reflog` plus `git branch name sha` recovers them.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('أنقذ commits من على main', 'Rescue commits made on main by mistake'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل commitين على `main` كأنك نسيت تعمل branch', 'Make two commits on `main` as if you forgot to branch'),
          t('انقلهم لـ branch اسمه `feature/search`', 'Move them to a branch named `feature/search`'),
          t('رجّع `main` للـ commit اللي كان عليه قبلهم', 'Return `main` to the commit it was on before them'),
        ],
        hints: [t('الـ branch الجديد بيبدأ من مكانك الحالي فبياخد الـ commits', 'A new branch starts where you are, so it already contains the commits'), t('`git branch -f main HEAD~2` بيحرك `main` من غير ما تكون عليه', '`git branch -f main HEAD~2` moves `main` without being on it')],
        expected: t('`feature/search` فيه الـ commitين و `main` رجع زي ما كان.', '`feature/search` contains both commits and `main` is back where it was.'),
        solution: {
          lang: 'bash',
          code: `# on main, two accidental commits made
git switch -c feature/search      # new branch points at the latest commit
git branch -f main HEAD~2         # move main back two commits
git log --oneline --graph --all
# If main was already pushed, use origin/main instead:
# git branch -f main origin/main`,
        },
        explanation: t('لأن الـ branches pointers، \"نقل commits\" هنا معناه إننا بنعمل pointer جديد على آخر commit ونرجّع الـ pointer القديم لورا. ولا commit اتنسخ أو اتغير.', 'Because branches are pointers, \"moving commits\" here means adding a new pointer at the tip and moving the old pointer back. No commit is copied or rewritten.'),
      },
    ],
    interview: [
      {
        q: t('اشرح HEAD والفرق بين HEAD و branch.', 'Explain HEAD and how it differs from a branch.'),
        a: t(
          'الـ branch ref بيشاور على commit وبيتحرك مع كل commit جديد عليه. HEAD هو symbolic ref بيقول أنت واقف فين — عادةً بيشاور على branch (`ref: refs/heads/main`). لو بيشاور على commit مباشرة ده detached HEAD، والـ commits الجديدة مش هتتربط بأي branch.',
          'A branch is a ref to a commit that advances with each commit made on it. HEAD is a symbolic ref saying where you are — usually pointing to a branch (`ref: refs/heads/main`). If it points straight at a commit, that is a detached HEAD and new commits belong to no branch.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى بتلاقي نفسك في detached HEAD بدون قصد؟', 'When do you end up in a detached HEAD unintentionally?')],
        mistakes: [t('تقول إن HEAD هو آخر commit في الـ repository', 'Saying HEAD is the newest commit in the repository')],
      },
      {
        q: t('ليه الـ branches في Git رخيصة مقارنة بـ SVN؟', 'Why are Git branches cheap compared with SVN?'),
        a: t(
          'في Git الـ branch ملف 41 byte فيه SHA، فالإنشاء والحذف O(1). في SVN الـ branch كان copy لـ directory على الـ server. ده اللي خلّى ثقافة \"branch لكل feature\" و Pull Requests ممكنة.',
          'In Git a branch is a 41-byte file holding a SHA, so creating or deleting one is O(1). In SVN a branch was a server-side directory copy. Cheap branches are what made the \"branch per feature\" and Pull Request culture practical.',
        ),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('تفتكر إن الـ branch بينسخ الملفات', 'Assuming a branch copies files')],
      },
    ],
    related: ['git-basics-commits', 'git-merge-rebase', 'git-workflows-collaboration'],
    realWorld: [
      t('كل feature أو bug fix في الشركات بيبدأ بـ branch بيتربط بـ ticket وبيخلص بـ Pull Request.', 'Every feature or bug fix in companies starts as a branch linked to a ticket and ends as a Pull Request.'),
      t('أدوات الـ preview deployments (Vercel، Netlify) بتعمل URL منفصل لكل branch.', 'Preview-deployment tools (Vercel, Netlify) create a separate URL for every branch.'),
    ],
  },

  // ───────────────────────────────────────────── 4. git-merge-rebase
  {
    id: 'git-merge-rebase',
    title: t('الـ Merge والـ Rebase', 'Merge and Rebase'),
    summary: t(
      'طريقتين تجمع بيهم شغل branchين: merge بيحافظ على الـ history زي ما حصل، و rebase بيعيد كتابته في خط مستقيم — إمتى تستخدم كل واحد وليه.',
      'Two ways to integrate work from two branches: merge preserves history as it happened, rebase rewrites it into a straight line — when to use each and why.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('الـ Branching', 'Branching'),
    prerequisites: ['git-branches'],
    objectives: [
      t('تفرق بين fast-forward merge و three-way merge', 'Distinguish a fast-forward merge from a three-way merge'),
      t('تفهم الـ merge base وإزاي Git بيحسب النتيجة', 'Understand the merge base and how Git computes the result'),
      t('تفهم إن الـ rebase بيعيد عمل الـ commits بـ SHAs جديدة', 'Understand that rebase replays commits with new SHAs'),
      t('تستخدم interactive rebase عشان تنضف الـ commits قبل الـ PR', 'Use interactive rebase to clean up commits before a PR'),
      t('تطبق الـ golden rule: متعملش rebase لـ history مشترك', 'Apply the golden rule: never rebase shared history'),
    ],
    sections: [
      sec('fast-forward', t('الـ Fast-forward Merge', 'Fast-forward merge'), [
        p(
          "لو `main` متحركش من ساعة ما عملت `feature/cart`، يبقى `main` هو ancestor مباشر لـ `feature/cart`. ساعتها Git مش محتاج يعمل أي commit جديد: بيـ\"زق\" pointer الـ `main` لقدام لحد آخر commit في الـ feature. ده اسمه **fast-forward** — مفيش merge commit، والـ history خط مستقيم.",
          "If `main` has not moved since you created `feature/cart`, then `main` is a direct ancestor of `feature/cart`. Git does not need a new commit: it simply slides the `main` pointer forward to the feature tip. This is a **fast-forward** — no merge commit, and history stays linear.",
        ),
        code('bash', `
          git switch main
          git merge feature/cart
        `, {
          output: `
            Updating fbb32a0..0b9d67a
            Fast-forward
             c | 1 +
             1 file changed, 1 insertion(+)
             create mode 100644 c
          `,
        }),
        diagram(`
          gitGraph
            commit id: "A"
            branch feature/cart
            checkout feature/cart
            commit id: "C1"
            commit id: "C2"
            checkout main
            merge feature/cart type: HIGHLIGHT
        `, t('في الـ fast-forward الحقيقي `main` بيتنقل لـ C2 ومفيش commit جديد؛ Mermaid بيرسمه هنا كـ merge عشان يوضح النقلة', 'In a real fast-forward `main` simply moves to C2 with no new commit; Mermaid draws a merge marker here only to illustrate the move')),
        p(
          "بعض الفرق بتفضّل `git merge --no-ff` عشان يتعمل merge commit دايماً حتى لو fast-forward ممكن — كده تقدر تشوف في الـ history إن الـ commits دي كانت feature واحدة، وتعمل revert للـ feature كلها بـ revert لـ merge commit واحد.",
          "Some teams prefer `git merge --no-ff` to always create a merge commit even when a fast-forward is possible — the history then shows that those commits formed one feature, and you can revert the whole feature by reverting one merge commit.",
        ),
      ]),
      sec('three-way', t('الـ Three-way Merge من جوه', 'Three-way merge internals'), [
        p(
          "لو الـ branchين اتفرعوا (كل واحد عنده commits التاني معندوش)، fast-forward مستحيل. Git بيعمل **three-way merge** باستخدام 3 snapshots: الـ **merge base** (آخر ancestor مشترك)، وطرف `main` (ours)، وطرف `feature` (theirs).",
          "If the branches diverged (each has commits the other lacks), a fast-forward is impossible. Git performs a **three-way merge** using three snapshots: the **merge base** (the latest common ancestor), the `main` tip (ours) and the `feature` tip (theirs).",
        ),
        ol(
          ["Git بيلاقي الـ merge base: `git merge-base main feature/cart`.", "Git finds the merge base: `git merge-base main feature/cart`."],
          ["لكل ملف (ولكل hunk): لو اتغير في طرف واحد بس من الـ base، ياخد التغيير ده.", "For each file (and each hunk): if only one side changed it relative to the base, take that side."],
          ["لو الطرفين غيروا نفس الحتة بشكل مختلف → **conflict** ولازم إنسان يقرر ([[git-merge-conflicts]]).", "If both sides changed the same region differently → **conflict**, and a human must decide ([[git-merge-conflicts]])."],
          ["لو كله تمام، بيعمل **merge commit** ليه **اتنين parents**: tip الـ main و tip الـ feature.", "If all is clean, it creates a **merge commit** with **two parents**: the main tip and the feature tip."],
        ),
        diagram(`
          gitGraph
            commit id: "A"
            branch feature/cart
            checkout feature/cart
            commit id: "Add cart"
            checkout main
            commit id: "Fix header"
            merge feature/cart id: "Merge"
        `, t('الـ merge commit ليه parentين: Fix header و Add cart', 'The merge commit has two parents: Fix header and Add cart')),
        code('bash', `
          git switch main
          git merge feature/cart
          git log --oneline --graph
        `, {
          notes: [[2, 'الـ strategy الافتراضية من Git 2.34 اسمها `ort` (بدل `recursive`) وهي أسرع بكتير.', 'The default strategy since Git 2.34 is `ort` (replacing `recursive`) and it is much faster.']],
          output: `
            Merge made by the 'ort' strategy.
             c | 1 +
             1 file changed, 1 insertion(+)
             create mode 100644 c
            *   23e22c1 Merge branch 'feature/cart'
            |\\
            | * 0b9d67a Add cart
            * | 37feff2 Fix header
            |/
            * fbb32a0 A
          `,
        }),
        info('الـ squash merge (`git merge --squash` أو زرار \"Squash and merge\" في GitHub) بياخد كل تغييرات الـ branch ويحطها في commit **واحد عادي** (parent واحد) على main. الـ history نضيف، بس الـ commits الصغيرة بتاعة الـ feature بتختفي من main.', 'A squash merge (`git merge --squash` or GitHub\'s \"Squash and merge\") takes all branch changes and lands them as **one ordinary commit** (single parent) on main. History is tidy, but the feature\'s individual commits vanish from main.'),
      ]),
      sec('rebase', t('الـ Rebase: إعادة تشغيل الـ commits', 'Rebase: replaying commits'), [
        p(
          "الـ rebase بيجاوب على سؤال مختلف: \"لو كنت بدأت الـ branch بتاعي من آخر `main` النهارده، كان شكله هيبقى إيه؟\". `git rebase main` وأنت على `feature/cart` بيعمل الآتي خطوة بخطوة:",
          "Rebase answers a different question: \"what would my branch look like if I had started it from today's `main`?\". Running `git rebase main` on `feature/cart` does the following, step by step:",
        ),
        ol(
          ["يلاقي الـ merge base بين `feature/cart` و `main`.", "Finds the merge base between `feature/cart` and `main`."],
          ["يحفظ الـ commits اللي في الـ feature بعد الـ base (كـ patches) في مكان مؤقت.", "Saves the feature commits after the base (as patches) to a temporary area."],
          ["يحرك الـ branch لـ tip الـ `main`.", "Moves the branch to the tip of `main`."],
          ["يطبّق الـ patches واحد واحد، وكل واحد بيعمل **commit جديد بـ SHA جديد** (لأن الـ parent اتغير).", "Re-applies the patches one by one, each producing a **new commit with a new SHA** (because the parent changed)."],
          ["الـ commits القديمة بتفضل يتيمة (موجودة في الـ reflog بس).", "The old commits become orphaned (reachable only via the reflog)."],
        ),
        code('bash', `
          git switch feature/cart
          git rebase main
          git log --oneline --graph
        `, {
          notes: [[2, 'لاحظ إن `Add cart` بقى SHA جديد `c01d588` بدل `0b9d67a` — commit مختلف بنفس التغيير.', 'Notice `Add cart` now has a new SHA `c01d588` instead of `0b9d67a` — a different commit carrying the same change.']],
          output: `
            Successfully rebased and updated refs/heads/feature/cart.
            * c01d588 Add cart
            * 37feff2 Fix header
            * fbb32a0 A
          `,
        }),
        diagram(t(`
          flowchart LR
            subgraph B["قبل الـ rebase"]
              A1["A"] --> F1["Fix header - main"]
              A1 --> X1["Add cart 0b9d - feature"]
            end
            subgraph AF["بعد الـ rebase"]
              A2["A"] --> F2["Fix header - main"] --> X2["Add cart c01d - feature"]
            end
        `, `
          flowchart LR
            subgraph B["Before rebase"]
              A1["A"] --> F1["Fix header - main"]
              A1 --> X1["Add cart 0b9d - feature"]
            end
            subgraph AF["After rebase"]
              A2["A"] --> F2["Fix header - main"] --> X2["Add cart c01d - feature"]
            end
        `), t('الـ rebase بيعيد بناء commits الـ feature فوق آخر main', 'Rebase rebuilds the feature commits on top of the latest main')),
        p(
          "بعد الـ rebase، لو عملت `git switch main && git merge feature/cart` هيبقى fast-forward، والـ history خط مستقيم من غير merge commits.",
          "After the rebase, `git switch main && git merge feature/cart` is a fast-forward, and history is a straight line with no merge commits.",
        ),
      ]),
      sec('interactive', t('الـ Interactive Rebase', 'Interactive rebase'), [
        p(
          "`git rebase -i` هو أقوى أداة لتنضيف الـ commits بتاعتك **قبل** ما تفتح PR: تدمج commits \"wip\" و \"fix typo\" في الـ commit الأصلي، تغير رسايل، تعيد ترتيب، أو تمسح commit.",
          "`git rebase -i` is the most powerful tool for cleaning up your commits **before** opening a PR: fold \"wip\" and \"fix typo\" commits into the real one, reword messages, reorder, or drop commits.",
        ),
        code('bash', `
          git rebase -i HEAD~4
        `, { notes: [[1, 'بيفتح editor فيه آخر 4 commits، الأقدم فوق.', 'Opens an editor listing the last 4 commits, oldest first.']] }),
        code('text', `
          pick 1a2b3c4 Add coupon model
          fixup 5d6e7f8 wip
          reword 9a8b7c6 add coupon api
          drop 3c4d5e6 console.log debugging
        `, {
          title: t('الـ todo list اللي بتعدلها', 'The todo list you edit'),
          notes: [
            [1, '`pick`: خلي الـ commit زي ما هو.', '`pick`: keep the commit as is.'],
            [2, '`fixup`: ادمجه في اللي فوقه وارمي رسالته (`squash` بيخليك تجمع الرسايل).', '`fixup`: fold into the commit above and discard its message (`squash` lets you combine messages).'],
            [3, '`reword`: هيوقف ويفتحلك editor تغير الرسالة.', '`reword`: stops and opens the editor to change the message.'],
            [4, '`drop`: امسح الـ commit ده خالص.', '`drop`: remove this commit entirely.'],
          ],
        }),
        tip('اعمل commits بـ `git commit --fixup <sha>` وبعدين `git rebase -i --autosquash main` — Git بيرتب الـ fixups تحت الـ commits بتاعتها أوتوماتيك.', 'Create commits with `git commit --fixup <sha>`, then `git rebase -i --autosquash main` — Git automatically places each fixup under its target.'),
      ]),
      sec('comparison', t('Merge ولا Rebase؟ والقاعدة الذهبية', 'Merge or rebase? The golden rule'), [
        table(
          ['', 'Merge', 'Rebase'],
          [t('الـ history', 'History'), t('حقيقي — بيوري الـ branches زي ما حصلت', 'Truthful — shows branches as they happened'), t('خطي ونضيف، بس متعاد كتابته', 'Linear and tidy, but rewritten')],
          [t('الـ SHAs الموجودة', 'Existing SHAs'), t('مبتتغيرش', 'Unchanged'), t('بتتغير لكل commit اتعاد', 'Change for every replayed commit')],
          [t('الـ conflicts', 'Conflicts'), t('مرة واحدة في الـ merge commit', 'Resolved once in the merge commit'), t('ممكن تتكرر لكل commit بيتعاد', 'May recur for each replayed commit')],
          [t('آمن على branch مشترك؟', 'Safe on shared branches?'), t('أيوه', 'Yes'), t('لأ — بيكسر الـ history عند الباقيين', 'No — breaks everyone else\'s history')],
          [t('أحسن استخدام', 'Best use'), t('دمج feature في main، دمج release branches', 'Integrating features into main, release branches'), t('تحديث feature branch بتاعك من main، تنضيف قبل الـ PR', 'Updating your own feature branch from main, cleanup before a PR')],
        ),
        warn('**القاعدة الذهبية**: متعملش rebase لـ commits حد تاني ممكن يكون بنى عليها (يعني اتعملها push لـ branch مشترك). الـ rebase بيعمل commits جديدة، فاللي عنده القديمة هيلاقي history متفرع ومكرر.', '**The golden rule**: never rebase commits that others may have built on (i.e. pushed to a shared branch). Rebase creates new commits, so anyone holding the old ones ends up with diverged, duplicated history.'),
        p(
          "الأسلوب الشائع في الفرق: اعمل rebase للـ feature branch بتاعك على `main` براحتك (هو بتاعك لوحدك)، وبعد كده `git push --force-with-lease`. وبعدين الـ PR بيتعمله merge (أو squash) في `main` — و `main` نفسه عمره ما بيتعمله rebase.",
          "A common team approach: rebase your own feature branch onto `main` freely (it is yours alone), then `git push --force-with-lease`. The PR is then merged (or squashed) into `main` — and `main` itself is never rebased.",
        ),
        mistake('`git rebase` وأنت على `main` على branch تاني — كده بتعيد كتابة الـ main المشترك.', 'Running `git rebase` while on `main` onto another branch — that rewrites shared main.'),
        mistake('بعد rebase لـ branch متعمله push، تعمل `git pull` بدل `push --force-with-lease` — هتلاقي كل commit متكرر مرتين.', 'After rebasing a pushed branch, running `git pull` instead of `push --force-with-lease` — every commit appears twice.'),
        best('لو الـ rebase باظ: `git rebase --abort` يرجعك زي ما كنت. ولو خلص وندمت: `git reflog` + `git reset --hard <sha-before>`.', 'If a rebase goes wrong: `git rebase --abort` restores the original state. If it finished and you regret it: `git reflog` + `git reset --hard <sha-before>`.'),
        best('فعّل `git config --global pull.rebase true` عشان `git pull` على الـ feature branches يعمل rebase بدل merge commits ملهاش لازمة.', 'Set `git config --global pull.rebase true` so `git pull` on feature branches rebases instead of creating pointless merge commits.'),
      ]),
    ],
    quiz: [
      {
        q: t('إمتى Git بيعمل fast-forward؟', 'When does Git perform a fast-forward?'),
        options: [t('لما الـ branch الحالي ancestor مباشر للـ branch اللي بتعمله merge', 'When the current branch is a direct ancestor of the branch being merged'), t('لما مفيش conflicts', 'When there are no conflicts'), t('دايماً', 'Always'), t('لما تستخدم `--no-ff`', 'When using `--no-ff`')],
        answer: 0,
        explanation: t('لو main معندوش commits جديدة من وقت التفرع، Git بيحرك الـ pointer بس. عدم وجود conflicts وحده مش كفاية — لو الاتنين اتحركوا لازم merge commit.', 'If main has no new commits since the fork, Git just moves the pointer. Having no conflicts is not enough — if both moved, a merge commit is required.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه الـ SHAs بتتغير بعد الـ rebase حتى لو التغيير نفسه متغيرش؟', 'Why do SHAs change after a rebase even if the change itself is identical?'),
        options: [t('عشان Git بيضيف timestamp عشوائي', 'Git adds a random timestamp'), t('عشان الـ parent اتغير، والـ parent جزء من محتوى الـ commit اللي بيتعمله hash', 'Because the parent changed, and the parent is part of the hashed commit content'), t('عشان الـ rebase بيضغط الملفات', 'Rebase compresses files'), t('مش بتتغير', 'They do not change')],
        answer: 1,
        explanation: t('الـ commit object فيه tree + parent + author + committer + message. تغير الـ parent (وكمان الـ tree الناتج) = hash مختلف.', 'A commit object contains tree, parent, author, committer and message. A different parent (and resulting tree) means a different hash.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه عدد الـ parents لـ merge commit عادي؟', 'How many parents does a normal merge commit have?'),
        options: [t('0', '0'), t('1', '1'), t('2', '2'), t('حسب عدد الـ commits', 'Depends on the number of commits')],
        answer: 2,
        explanation: t('اتنين: tip الـ branch الحالي (`HEAD^1`) و tip الـ branch اللي اتعمله merge (`HEAD^2`). الـ octopus merge ممكن يبقى أكتر بس نادر.', 'Two: the current branch tip (`HEAD^1`) and the merged branch tip (`HEAD^2`). An octopus merge can have more, but it is rare.'),
        difficulty: 'beginner',
      },
      {
        q: t('زميلك عمل pull لـ `feature/x` وبنى عليه، وأنت عملت rebase و force push. إيه اللي هيحصل عنده؟', 'A teammate pulled `feature/x` and built on it; you rebased and force-pushed. What happens to them?'),
        options: [t('مفيش مشكلة', 'Nothing'), t('الـ history عنده هيتفرع عن الـ remote وهيلاقي commits متكررة لو عمل merge', 'Their history diverges from the remote and they get duplicate commits if they merge'), t('Git هيمنع الـ push', 'Git will block the push'), t('الـ commits بتاعته هتتمسح', 'Their commits are deleted')],
        answer: 1,
        explanation: t('ده بالظبط سبب الـ golden rule. هيحتاج `git rebase --onto` أو `pull --rebase` بحذر عشان يصلح.', 'That is exactly why the golden rule exists. They will need a careful `git rebase --onto` or `pull --rebase` to recover.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('جرب الـ merge والـ rebase على نفس السيناريو', 'Try merge and rebase on the same scenario'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل repo فيه commit `A` على main، وبعدين branch `feature` فيه commitين، و commit جديد على main', 'Create a repo with commit `A` on main, a `feature` branch with two commits, and a new commit on main'),
          t('اعمل branch backup واعمل merge، وشوف الـ graph', 'Make a backup branch, merge, and inspect the graph'),
          t('رجّع main، واعمل rebase للـ feature على main، وبعدين merge (fast-forward)', 'Reset main, rebase feature onto main, then merge (fast-forward)'),
          t('قارن الـ SHAs والـ graph في الحالتين', 'Compare SHAs and the graph in both cases'),
        ],
        hints: [t('`git branch backup-main` قبل التجربة الأولى', '`git branch backup-main` before the first attempt'), t('`git reset --hard backup-main` يرجّع main', '`git reset --hard backup-main` restores main')],
        expected: t('الـ merge بيدي graph متفرع بـ merge commit، والـ rebase بيدي خط مستقيم و SHAs جديدة لـ commits الـ feature.', 'Merge yields a forked graph with a merge commit; rebase yields a straight line with new SHAs for the feature commits.'),
        solution: {
          lang: 'bash',
          code: `git init demo && cd demo
echo a > a && git add . && git commit -m "A"
git switch -c feature
echo 1 > f1 && git add . && git commit -m "F1"
echo 2 > f2 && git add . && git commit -m "F2"
git switch main
echo m > m && git add . && git commit -m "M"
git branch backup-main

# 1) merge
git merge --no-edit feature
git log --oneline --graph --all

# 2) rebase
git reset --hard backup-main
git switch feature
git log --oneline -2          # note the SHAs
git rebase main
git log --oneline -2          # new SHAs
git switch main
git merge feature             # Fast-forward
git log --oneline --graph`,
        },
        explanation: t('نفس التغييرات بالظبط وصلت main في الحالتين؛ الفرق في شكل الـ history وإن الـ rebase عمل commits جديدة.', 'The exact same changes reach main in both cases; the difference is the shape of history and that rebase produced new commits.'),
      },
    ],
    interview: [
      {
        q: t('إمتى تستخدم merge وإمتى rebase؟', 'When do you use merge and when rebase?'),
        a: t(
          'Rebase لتحديث الـ feature branch الخاص بيا من main أو تنضيف commits قبل الـ PR، لأنه بيدي history خطي. Merge لدمج الشغل في branches مشتركة زي main لأنه مبيعدلش history حد بنى عليه، والـ merge commit بيوثق إمتى الـ feature دخلت. القاعدة: متعملش rebase لـ commits اتعملها push لـ branch مشترك.',
          'Rebase to update my own feature branch from main or tidy commits before a PR, because it yields linear history. Merge to integrate work into shared branches like main, because it never rewrites history others depend on and the merge commit documents when a feature landed. Rule: never rebase commits already pushed to a shared branch.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه رأيك في squash merge؟ إيه اللي بتخسره؟', 'What do you think of squash merge? What do you lose?'), t('إزاي `git pull --rebase` بيشتغل؟', 'How does `git pull --rebase` work?')],
        mistakes: [t('تقول إن rebase \"أحسن\" دايماً من غير ما تذكر الـ golden rule', 'Claiming rebase is always better without mentioning the golden rule')],
      },
      {
        q: t('اشرح الـ three-way merge.', 'Explain the three-way merge.'),
        a: t(
          'Git بيقارن 3 snapshots: الـ merge base (أقرب ancestor مشترك)، و ours، و theirs. لكل hunk: لو طرف واحد بس غيّره عن الـ base ياخد تغييره؛ لو الاتنين غيروه بنفس الشكل ياخده؛ لو بشكلين مختلفين يبقى conflict. الـ base هو اللي بيخلي Git يعرف مين اللي غيّر، مش بس إن فيه اختلاف.',
          'Git compares three snapshots: the merge base (nearest common ancestor), ours and theirs. Per hunk: if only one side changed it from the base, take that change; if both changed it identically, take it; if differently, it is a conflict. The base is what lets Git know *who* changed something, not merely that the two tips differ.',
        ),
        level: 'advanced',
        kind: 'concept',
        mistakes: [t('تفتكر إن Git بيقارن الـ tipين بس', 'Thinking Git compares only the two tips')],
      },
    ],
    related: ['git-branches', 'git-merge-conflicts', 'git-remotes-pull-requests', 'git-workflows-collaboration'],
    realWorld: [
      t('GitHub بيديك 3 اختيارات للـ PR: Create a merge commit، Squash and merge، Rebase and merge — وكل فريق بيختار سياسة.', 'GitHub offers three PR merge options: Create a merge commit, Squash and merge, and Rebase and merge — each team picks a policy.'),
      t('مشاريع زي الـ Linux kernel بتستخدم merges بكثافة، ومشاريع تانية كتير بتفرض linear history عن طريق branch protection.', 'Projects like the Linux kernel merge heavily, while many others enforce linear history via branch protection.'),
    ],
  },
];

export default lessons;
