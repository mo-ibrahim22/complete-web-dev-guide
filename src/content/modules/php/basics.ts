import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const basics = t('الأساسيات', 'Basics');

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── php-intro
  {
    id: 'php-intro',
    title: t('يعني إيه PHP؟ وإزاي بتشتغل', 'What is PHP and How Does It Work?'),
    summary: t(
      'PHP لغة server-side بتشتغل بموديل shared-nothing: كل request بيبدأ من الصفر. هنشوف تاريخها، الـ request lifecycle مع PHP-FPM، والفرق بينها وبين JavaScript و Node.',
      'PHP is a server-side language with a shared-nothing model: every request starts from scratch. We cover its history, the request lifecycle with PHP-FPM, and how it differs from JavaScript and Node.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    group: basics,
    prerequisites: ['web', 'backend-basics'],
    objectives: [
      t('تعرف PHP بتستخدم في إيه ومين بيستخدمها النهارده', 'Know what PHP is used for and who uses it today'),
      t('تفهم الـ request lifecycle: Nginx → PHP-FPM → OPcache → response', 'Understand the request lifecycle: Nginx → PHP-FPM → OPcache → response'),
      t('تفرق بين client-side و server-side وبين PHP و Node', 'Distinguish client-side from server-side, and PHP from Node'),
      t('تشغل أول script من الـ CLI ومن الـ built-in server', 'Run your first script from the CLI and the built-in server'),
    ],
    sections: [
      sec('what', t('PHP دي إيه؟', 'What is PHP?'), [
        p(
          "بص، PHP (اختصار recursive لـ *PHP: Hypertext Preprocessor*) لغة scripting اتعملت مخصوص للـ web. الكود بيتنفذ على السيرفر، والـ browser مابيشوفش غير الناتج (HTML أو JSON). يعني لما حد يفتح صفحة، السيرفر بيشغل الـ PHP script، يكلم الـ database، ويرجع HTML جاهز.",
          'PHP (a recursive acronym for *PHP: Hypertext Preprocessor*) is a scripting language designed specifically for the web. Code executes on the server and the browser only ever sees the output (HTML or JSON). When someone opens a page, the server runs the PHP script, talks to the database and returns ready-made HTML.',
        ),
        p(
          "PHP بتشغل حوالي ثلاثة أرباع المواقع اللي لغة السيرفر بتاعتها معروفة: WordPress، Wikipedia، Facebook زمان (ومنها طلعت Hack)، Slack في البداية، وكمية ضخمة من الأنظمة في الشركات المصرية والعربية مبنية بـ Laravel. يعني مش لغة \"قديمة ومات\" زي ما بيتقال — PHP 8 لغة حديثة بـ types و JIT و enums.",
          'PHP powers roughly three quarters of websites whose server language is known: WordPress, Wikipedia, early Facebook (which later produced Hack), early Slack, and a huge number of business systems built with Laravel. It is not a "dead old language" — PHP 8 is modern, with types, a JIT and enums.',
        ),
        h('تاريخ مختصر والإصدارات', 'A short history and the versions'),
        table(
          [t('الإصدار', 'Version'), t('السنة', 'Year'), t('أهم حاجة', 'Highlights')],
          ['PHP/FI → PHP 3', '1995–1998', t('Rasmus Lerdorf بدأها كـ CGI scripts لصفحته الشخصية', 'Rasmus Lerdorf started it as CGI scripts for his homepage')],
          ['PHP 5', '2004', t('OOP حقيقي، PDO، exceptions', 'Real OOP, PDO, exceptions')],
          ['PHP 7.0–7.4', '2015–2019', t('أسرع ×2 (engine جديد)، scalar types، `??`، arrow functions، typed properties', '2× faster (new engine), scalar types, `??`, arrow functions, typed properties')],
          ['PHP 8.0', '2020', t('JIT، named arguments، `match`، union types، nullsafe `?->`، constructor promotion', 'JIT, named arguments, `match`, union types, nullsafe `?->`, constructor promotion')],
          ['PHP 8.1', '2021', t('enums، readonly properties، fibers، `never`', 'Enums, readonly properties, fibers, `never`')],
          ['PHP 8.2', '2022', t('readonly classes، DNF types، deprecation للـ dynamic properties', 'Readonly classes, DNF types, dynamic properties deprecated')],
          ['PHP 8.3', '2023', t('typed class constants، `json_validate()`، `#[\\Override]`', 'Typed class constants, `json_validate()`, `#[\\Override]`')],
          ['PHP 8.4', '2024', t('property hooks، asymmetric visibility، `array_find()`، `new` من غير أقواس في chaining', 'Property hooks, asymmetric visibility, `array_find()`, `new` without parentheses when chaining')],
        ),
        version(
          "الكورس ده مستهدف PHP 8.3/8.4. أي feature أحدث من 8.0 هنعلّم عليها. PHP 8.5 (نوفمبر 2025) ضافت الـ pipe operator `|>` — مفيد بس لسه مش منتشر في الـ hosting.",
          'This course targets PHP 8.3/8.4, and features newer than 8.0 are marked. PHP 8.5 (November 2025) added the pipe operator `|>` — useful, but not yet widespread on hosting.',
        ),
      ]),
      sec('lifecycle', t('إزاي PHP بتشتغل: الـ request lifecycle', 'How PHP works: the request lifecycle'), [
        p(
          "أهم فكرة لازم تفهمها: PHP **shared-nothing**. كل request بيبدأ بـ memory فاضية، الـ script بيتنفذ من أوله لآخره، وبعد ما الرد يتبعت كل الـ variables والـ objects بتتمسح. مافيش حاجة بتفضل عايشة بين request والتاني إلا لو حطيتها بره (database، Redis، session files).",
          'The key idea: PHP is **shared-nothing**. Every request starts with empty memory, the script runs top to bottom, and after the response is sent every variable and object is destroyed. Nothing survives between requests unless you store it outside (database, Redis, session files).',
        ),
        diagram(`
          sequenceDiagram
            participant B as Browser
            participant N as Nginx
            participant F as PHP-FPM master
            participant W as FPM worker
            participant O as OPcache
            participant D as MySQL
            B->>N: GET /products.php
            N->>F: FastCGI request via unix socket
            F->>W: hand to an idle worker process
            W->>O: compiled opcodes for products.php?
            O-->>W: cached opcodes - or compile and store
            W->>D: SELECT ... via PDO
            D-->>W: rows
            W-->>N: HTML or JSON + headers
            N-->>B: HTTP 200 response
            Note over W: request ends - all memory freed, worker waits for the next request
        `, t('الـ PHP request lifecycle مع Nginx و PHP-FPM', 'The PHP request lifecycle with Nginx and PHP-FPM')),
        ol(
          ["الـ web server (Nginx أو Apache) بيستقبل الـ request. لو ملف static (صورة، CSS) بيرجعه على طول.", 'The web server (Nginx or Apache) receives the request. Static files (images, CSS) are served directly.'],
          ["لو `.php`، Nginx بيبعته لـ **PHP-FPM** (FastCGI Process Manager) عن طريق بروتوكول FastCGI.", 'For `.php`, Nginx forwards it to **PHP-FPM** (FastCGI Process Manager) over the FastCGI protocol.'],
          ["الـ FPM master عنده pool من الـ worker processes؛ worker فاضي بياخد الـ request.", 'The FPM master keeps a pool of worker processes; an idle worker takes the request.'],
          ["الـ Zend Engine بيحول الكود لـ **opcodes**. الـ **OPcache** بيخزنها في shared memory فالـ compile بيحصل مرة واحدة بس.", 'The Zend Engine compiles the code to **opcodes**. **OPcache** stores them in shared memory so compilation happens only once.'],
          ["الـ opcodes بتتنفذ (وممكن الـ JIT يحول الأجزاء الـ hot لـ machine code)، الـ script بيكلم الـ DB ويطبع output.", 'The opcodes execute (the JIT may turn hot paths into machine code); the script talks to the DB and prints output.'],
          ["الـ output بيرجع لـ Nginx ومنه للـ browser، والـ worker بيمسح الـ memory ويستنى request جديد.", 'Output returns to Nginx and then to the browser; the worker clears its memory and waits for the next request.'],
        ),
        info(
          "الموديل ده بيخلي PHP سهلة جدا وآمنة من memory leaks (كل request بينضف نفسه)، بس معناه إنك بتعمل bootstrap للـ framework كل request. عشان كده فيه حلول زي Laravel Octane و FrankenPHP بتخلي الـ app عايش في الـ memory زي Node.",
          'This model makes PHP very simple and resilient to memory leaks (each request cleans up after itself), but it means the framework is bootstrapped on every request. That is why tools like Laravel Octane and FrankenPHP keep the app resident in memory, like Node.',
        ),
      ]),
      sec('compare', t('Client vs Server، و PHP vs JavaScript vs Node', 'Client vs server, and PHP vs JavaScript vs Node'), [
        p(
          "الـ JavaScript في الـ browser **client-side**: بتشتغل على جهاز المستخدم وتقدر تتحكم في الـ DOM بس ماتقدرش توصل للـ database بتاعتك. الـ PHP **server-side**: بتشتغل على السيرفر بتاعك، عندها الـ secrets والـ DB، والمستخدم مابيشوفش الكود أبدا. Node.js برضه server-side بس بموديل مختلف تماما.",
          'Browser JavaScript is **client-side**: it runs on the user\'s machine and can drive the DOM but cannot reach your database. PHP is **server-side**: it runs on your server, holds the secrets and the DB, and users never see the code. Node.js is also server-side, but with a completely different model.',
        ),
        table(
          ['', 'PHP (FPM)', 'Node.js', t('JS في الـ browser', 'Browser JS')],
          [t('بيشتغل فين', 'Runs on'), t('السيرفر', 'Server'), t('السيرفر', 'Server'), t('جهاز المستخدم', 'User device')],
          [t('موديل التنفيذ', 'Execution model'), t('process لكل request، shared-nothing', 'Process per request, shared-nothing'), t('process واحد طويل العمر + event loop', 'One long-lived process + event loop'), t('event loop في الـ tab', 'Event loop in the tab')],
          ['I/O', t('blocking (الـ worker بيستنى الـ DB)', 'Blocking (the worker waits for the DB)'), t('non-blocking async', 'Non-blocking async'), t('non-blocking async', 'Non-blocking async')],
          [t('الـ concurrency', 'Concurrency'), t('عدد الـ FPM workers', 'Number of FPM workers'), t('آلاف connections في process واحد', 'Thousands of connections in one process'), '—'],
          [t('State بين الـ requests', 'State between requests'), t('مفيش (لازم DB/Redis)', 'None (needs DB/Redis)'), t('ممكن في الـ memory (وده خطر)', 'Possible in memory (risky)'), '—'],
          [t('مناسب لـ', 'Great for'), t('CRUD، CMS، e-commerce، APIs', 'CRUD, CMS, e-commerce, APIs'), t('real-time، WebSockets، streaming', 'Real-time, WebSockets, streaming'), t('UI تفاعلي', 'Interactive UI')],
        ),
        tip(
          "مقارنة Node بالتفصيل في [[node]]. القاعدة العملية: الاتنين ممتازين للـ APIs؛ PHP بتكسب في سرعة البناء والـ hosting الرخيص، و Node بتكسب في الـ real-time والـ connections الكتير المفتوحة.",
          'See [[node]] for Node in depth. Practical rule: both are excellent for APIs; PHP wins on build speed and cheap hosting, Node wins on real-time and many long-lived connections.',
        ),
      ]),
      sec('setup', t('التسطيب وأول script', 'Setup and your first script'), [
        code('bash', `
          # macOS
          brew install php
          # Ubuntu / Debian
          sudo apt install php8.3-cli php8.3-fpm php8.3-mysql php8.3-mbstring php8.3-curl
          # Windows: Laravel Herd or XAMPP, or use Docker everywhere:
          docker run --rm -it -v "$PWD":/app -w /app php:8.4-cli php -v

          php -v          # version
          php -m          # loaded extensions (pdo_mysql, mbstring, curl...)
          php --ini       # which php.ini is loaded
        `, {
          notes: [
            [4, 'الـ extensions بتتسطب لوحدها: `pdo_mysql` للـ DB و `mbstring` للنصوص العربي.', 'Extensions install separately: `pdo_mysql` for the DB and `mbstring` for multibyte (e.g. Arabic) text.'],
            [6, 'Docker بيديك نفس النسخة على كل الأجهزة.', 'Docker gives the same version on every machine.'],
          ],
        }),
        code('php', `
          <?php
          // hello.php
          declare(strict_types=1);

          $name = $_GET['name'] ?? 'World';
          $time = date('H:i');

          echo "Hello, " . htmlspecialchars($name) . "! Server time is {$time}\\n";
        `, {
          notes: [
            [1, 'أي كود PHP لازم يبدأ بـ `<?php`. في الملفات اللي كلها PHP ماتقفلش بـ `?>` عشان تتجنب whitespace زيادة في الـ output.', 'PHP code starts with `<?php`. In pure-PHP files omit the closing `?>` to avoid stray whitespace in the output.'],
            [3, 'بيخلي الـ scalar types strict في الملف ده — هنشرحه في الدرس الجاي.', 'Makes scalar types strict in this file — explained in the next lesson.'],
            [5, '`$_GET` superglobal فيها الـ query string، و `??` بيدي default.', '`$_GET` is a superglobal holding the query string; `??` provides a default.'],
            [8, '`htmlspecialchars` بيمنع XSS لما تطبع input المستخدم في HTML.', '`htmlspecialchars` prevents XSS when printing user input into HTML.'],
          ],
        }),
        code('bash', `
          php hello.php                       # CLI: $_GET is empty
          php -S localhost:8000               # built-in dev server (never for production)
          curl "http://localhost:8000/hello.php?name=Mona"
        `, {
          output: `
            Hello, World! Server time is 14:05
            Hello, Mona! Server time is 14:05
          `,
        }),
        warn(
          "الـ built-in server (`php -S`) single-threaded ومعمول للتطوير بس. في production استخدم Nginx + PHP-FPM (هنشرحه في [[php-runtime-performance]]).",
          'The built-in server (`php -S`) is single-threaded and for development only. In production use Nginx + PHP-FPM (covered in [[php-runtime-performance]]).',
        ),
      ]),
      sec('embedding', t('PHP جوه HTML', 'PHP inside HTML'), [
        p(
          "PHP اتولدت كـ template language، فتقدر تخلط HTML و PHP في نفس الملف. ده مفيد للـ views الصغيرة، بس في المشاريع الحقيقية بنفصل الـ logic عن الـ template (Laravel بيستخدم Blade لده).",
          'PHP was born as a template language, so you can mix HTML and PHP in one file. That is handy for small views, but real projects separate logic from templates (Laravel uses Blade for this).',
        ),
        code('php', `
          <?php $products = [['name' => 'Laptop', 'price' => 25000], ['name' => 'Mouse', 'price' => 350]]; ?>
          <ul>
            <?php foreach ($products as $p): ?>
              <li><?= htmlspecialchars($p['name']) ?> — <?= number_format($p['price']) ?> EGP</li>
            <?php endforeach; ?>
          </ul>
        `, {
          notes: [
            [3, 'الـ alternative syntax (`foreach: ... endforeach`) أوضح جوه HTML.', 'The alternative syntax (`foreach: ... endforeach`) reads better inside HTML.'],
            [4, '`<?=` اختصار لـ `<?php echo`.', '`<?=` is shorthand for `<?php echo`.'],
          ],
          output: `
            <ul>
              <li>Laptop — 25,000 EGP</li>
              <li>Mouse — 350 EGP</li>
            </ul>
          `,
        }),
        mistake(
          "إنك تفتكر إن الـ PHP بتشتغل في الـ browser أو إن `echo` بيطبع في الـ console. الـ browser بيستلم الناتج النهائي بس — لو عملت View Source مش هتلاقي أي كود PHP.",
          'Thinking PHP runs in the browser, or that `echo` prints to a console. The browser only receives the final output — View Source shows no PHP code at all.',
        ),
        best(
          "فعّل `declare(strict_types=1)` في كل ملف، استخدم أحدث إصدار مدعوم (8.3+)، وماتطبعش input مستخدم من غير escaping.",
          'Enable `declare(strict_types=1)` in every file, use the newest supported release (8.3+), and never print user input without escaping.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('يعني إيه PHP \"shared-nothing\"؟', 'What does it mean that PHP is "shared-nothing"?'),
        options: [
          t('مابتشاركش الكود مع حد', 'It does not share code with anyone'),
          t('كل request بيبدأ بـ memory فاضية ومافيش state بيفضل بين الـ requests', 'Every request starts with empty memory and no state survives between requests'),
          t('مابتستخدمش database', 'It does not use a database'),
          t('بتشتغل على thread واحد', 'It runs on a single thread'),
        ],
        answer: 1,
        explanation: t('أي state لازم يتخزن بره (DB، Redis، session).', 'Any state must live outside (DB, Redis, session).'),
        difficulty: 'beginner',
      },
      {
        q: t('مين بيستقبل الـ FastCGI request من Nginx؟', 'Who receives the FastCGI request from Nginx?'),
        options: ['OPcache', 'PHP-FPM', 'Composer', 'MySQL'],
        answer: 1,
        explanation: t('PHP-FPM بيدير pool من الـ workers اللي بتنفذ الـ scripts.', 'PHP-FPM manages a pool of workers that execute scripts.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ OPcache بيعمل إيه؟', 'What does OPcache do?'),
        options: [
          t('بيخزن نتايج الـ queries', 'Caches query results'),
          t('بيخزن الـ opcodes المترجمة في shared memory عشان مانترجمش كل request', 'Stores compiled opcodes in shared memory so scripts are not recompiled each request'),
          t('بيخزن الـ HTML', 'Caches HTML'),
          t('بيضغط الـ response', 'Compresses responses'),
        ],
        answer: 1,
        explanation: t('من غيره كل request بيعمل parse و compile للملفات من الأول.', 'Without it every request parses and compiles files again.'),
        difficulty: 'intermediate',
      },
      {
        q: t('لو عملت View Source على صفحة PHP هتشوف إيه؟', 'What do you see with View Source on a PHP page?'),
        options: [t('كود الـ PHP', 'The PHP code'), t('الـ HTML الناتج بس', 'Only the generated HTML'), t('الـ opcodes', 'The opcodes'), t('مفيش حاجة', 'Nothing')],
        answer: 1,
        explanation: t('الكود بيتنفذ على السيرفر، والـ browser بيستلم الناتج.', 'Code runs on the server; the browser gets the output.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('صفحة ترحيب ديناميكية', 'A dynamic greeting page'),
        difficulty: 'beginner',
        requirements: [
          t('script بياخد `name` و `lang` (ar أو en) من الـ query string', 'A script reading `name` and `lang` (ar or en) from the query string'),
          t('يطبع تحية باللغة المطلوبة مع الساعة الحالية', 'Prints a greeting in the requested language with the current time'),
          t('يعمل escape للـ name ويستخدم default لو مش موجود', 'Escapes the name and uses a default if missing'),
        ],
        hints: [t('استخدم `??` و `htmlspecialchars` و `match`', 'Use `??`, `htmlspecialchars` and `match`')],
        expected: t('`?name=Ali&lang=ar` → أهلا يا Ali، الساعة 14:05', '`?name=Ali&lang=en` → Hello Ali, it is 14:05'),
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

$name = htmlspecialchars($_GET['name'] ?? 'Guest');
$lang = $_GET['lang'] ?? 'en';
$time = date('H:i');

echo match ($lang) {
    'ar' => "أهلا يا {$name}، الساعة {$time}",
    default => "Hello {$name}, it is {$time}",
};`,
        },
        explanation: t(
          'الـ `match` بيرجع قيمة حسب الـ lang، و `default` بيغطي أي قيمة تانية. الـ escaping بيحصل مرة واحدة أول ما ناخد الـ input.',
          '`match` returns a value based on lang and `default` covers anything else. Escaping happens once when reading the input.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح إيه اللي بيحصل من ساعة ما الـ browser يطلب صفحة PHP لحد ما الرد يرجع.', 'Explain what happens from the moment a browser requests a PHP page until the response returns.'),
        a: t(
          'Nginx بيستقبل الـ request، ولو `.php` بيبعته بـ FastCGI لـ PHP-FPM. الـ master بيدي الـ request لـ worker فاضي. الـ worker بيجيب الـ opcodes من OPcache (أو يعمل compile ويخزنها)، ينفذها، يكلم الـ DB لو محتاج، ويرجع output + headers لـ Nginx اللي بيبعته للـ browser. في الآخر الـ worker بيمسح كل الـ memory بتاعة الـ request.',
          'Nginx receives the request and, for `.php`, forwards it via FastCGI to PHP-FPM. The master hands it to an idle worker. The worker fetches opcodes from OPcache (or compiles and caches them), executes them, queries the DB if needed, and returns output + headers to Nginx, which sends them to the browser. The worker then frees all request memory.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه اللي يحصل لو كل الـ workers مشغولين؟', 'What happens when all workers are busy?')],
        mistakes: [t('إنك تنسى OPcache أو تقول إن PHP بتفضل في الـ memory بين الـ requests', 'Forgetting OPcache or claiming PHP stays resident between requests')],
      },
      {
        q: t('إمتى تختار PHP وإمتى Node.js لـ backend جديد؟', 'When would you choose PHP vs Node.js for a new backend?'),
        a: t(
          'PHP (خصوصا Laravel) ممتازة لـ CRUD و e-commerce و admin panels و CMS: ecosystem ناضج، hosting رخيص، و shared-nothing بيقلل bugs الـ state. Node أحسن لما عندك connections كتير مفتوحة (WebSockets، streaming، chat) أو فريق full-stack JS عايز يشارك types مع الـ frontend. الاتنين يقدروا يعملوا APIs كويسة؛ القرار غالبا بيتحدد بخبرة الفريق.',
          'PHP (especially Laravel) excels at CRUD, e-commerce, admin panels and CMSs: a mature ecosystem, cheap hosting, and shared-nothing reduces state bugs. Node is better with many long-lived connections (WebSockets, streaming, chat) or a full-stack JS team sharing types with the frontend. Both build good APIs; the decision is usually driven by team expertise.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('ليه بنشيل الـ `?>` في آخر الملفات اللي كلها PHP؟', 'Why omit the closing `?>` in pure-PHP files?'),
        a: t(
          'أي whitespace أو newline بعد `?>` بيتطبع كـ output، وده ممكن يبوظ `header()` (\"headers already sent\") أو JSON responses. شيل الـ tag وخلاص — PSR-12 بيطلب كده.',
          'Any whitespace or newline after `?>` is sent as output, which can break `header()` ("headers already sent") or JSON responses. Just omit the tag — PSR-12 requires it.',
        ),
        level: 'junior',
        kind: 'debugging',
      },
    ],
    related: ['php-syntax-types', 'php-runtime-performance', 'node', 'laravel'],
    realWorld: [
      t('WordPress (أكتر من 40% من المواقع) مكتوب PHP.', 'WordPress (over 40% of websites) is written in PHP.'),
      t('Wikipedia بتشغل MediaWiki على PHP 8 مع OPcache.', 'Wikipedia runs MediaWiki on PHP 8 with OPcache.'),
      t('شركات كتير في مصر والخليج بتبني ERPs و e-commerce بـ Laravel على Nginx + PHP-FPM.', 'Many companies in Egypt and the Gulf build ERPs and e-commerce on Laravel with Nginx + PHP-FPM.'),
    ],
  },
  // ─────────────────────────────────────────────── php-syntax-types
  {
    id: 'php-syntax-types',
    title: t('الـ Syntax والـ Variables والـ Types والـ Operators', 'Syntax, Variables, Types and Operators'),
    summary: t(
      'المتغيرات بـ `$`، الـ constants، الـ 10 types في PHP، الـ type juggling والـ casting، `strict_types`، والـ operators المهمة زي `===` و `??` و `<=>`.',
      'Variables with `$`, constants, PHP\'s types, type juggling and casting, `strict_types`, and key operators such as `===`, `??` and `<=>`.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    group: basics,
    prerequisites: ['php-intro'],
    objectives: [
      t('تكتب variables و constants صح', 'Write variables and constants correctly'),
      t('تعرف الـ scalar والـ compound والـ special types', 'Know the scalar, compound and special types'),
      t('تفهم الـ type juggling وتتحكم فيه بالـ casting و `strict_types`', 'Understand type juggling and control it with casting and `strict_types`'),
      t('تستخدم `===` و `??` و `?->` و `<=>` في مكانها', 'Use `===`, `??`, `?->` and `<=>` appropriately'),
    ],
    sections: [
      sec('syntax', t('قواعد الـ syntax', 'Syntax rules'), [
        ul(
          ["كل statement بيخلص بـ `;`.", 'Every statement ends with `;`.'],
          ["الـ variables بتبدأ بـ `$` وهي case-sensitive (`$name` غير `$Name`)، بس أسماء الـ functions والـ classes لأ.", 'Variables start with `$` and are case-sensitive (`$name` differs from `$Name`); function and class names are not.'],
          ["الـ comments: `//` و `#` لسطر واحد، و `/* */` لأكتر، و `/** */` للـ PHPDoc.", 'Comments: `//` and `#` for one line, `/* */` for blocks, `/** */` for PHPDoc.'],
          ["الـ strings بـ `'...'` حرفية، وبـ `\"...\"` بتعمل interpolation للـ variables.", "Strings in `'...'` are literal; in `\"...\"` variables are interpolated."],
        ),
        code('php', `
          <?php
          declare(strict_types=1);

          $productName = 'Laptop';          // string
          $price = 24999.99;                // float
          $qty = 3;                         // int
          $inStock = true;                  // bool

          $total = $price * $qty;
          echo "Total for {$qty} x {$productName}: {$total}\\n";
          echo 'Single quotes: {$total}' . "\\n";
          var_dump($total);
        `, {
          notes: [
            [10, 'جوه `"` الـ `{$var}` بيتبدل بالقيمة.', 'Inside `"`, `{$var}` is replaced by its value.'],
            [11, 'جوه `\'` مفيش interpolation، والـ `.` هو الـ concatenation operator.', 'No interpolation inside `\'`; `.` is the concatenation operator.'],
            [12, '`var_dump` بيطبع النوع والقيمة — أهم أداة debugging.', '`var_dump` prints type and value — the go-to debugging tool.'],
          ],
          output: `
            Total for 3 x Laptop: 74999.97
            Single quotes: {$total}
            float(74999.97)
          `,
        }),
      ]),
      sec('constants', t('الـ Constants', 'Constants'), [
        p(
          "الـ constant قيمة مابتتغيرش، ومن غير `$`. فيه طريقتين: `const` (وقت الـ compile، ينفع جوه classes و namespaces) و `define()` (وقت الـ runtime، ينفع جوه if). استخدم `const` في الغالب.",
          'A constant is a value that never changes and has no `$`. Two ways: `const` (compile time, works in classes and namespaces) and `define()` (runtime, works inside an if). Prefer `const`.',
        ),
        code('php', `
          <?php
          const VAT_RATE = 0.14;
          define('APP_ENV', getenv('APP_ENV') ?: 'local');

          final class Shipping
          {
              public const float FREE_ABOVE = 1000.0;   // typed class constant (8.3)
          }

          echo VAT_RATE, ' ', APP_ENV, ' ', Shipping::FREE_ABOVE, "\\n";
          echo PHP_VERSION, ' ', PHP_INT_MAX, ' ', PHP_EOL;
        `, {
          notes: [
            [3, '`define` ينفع بقيمة محسوبة وقت التشغيل.', '`define` accepts a value computed at runtime.'],
            [7, 'الـ typed class constants جت في PHP 8.3.', 'Typed class constants arrived in PHP 8.3.'],
            [11, 'constants جاهزة: `PHP_VERSION`، `PHP_INT_MAX`، `PHP_EOL`.', 'Built-in constants: `PHP_VERSION`, `PHP_INT_MAX`, `PHP_EOL`.'],
          ],
          output: `
            0.14 local 1000
            8.4.1 9223372036854775807
          `,
        }),
      ]),
      sec('types', t('الـ Types', 'Types'), [
        table(
          [t('الفئة', 'Category'), 'Types', t('مثال', 'Example')],
          ['Scalar', '`int`, `float`, `string`, `bool`', '`42`, `3.14`, `\'hi\'`, `true`'],
          ['Compound', '`array`, `object`, `callable`, `iterable`', '`[1, 2]`, `new User()`, `fn() => 1`'],
          ['Special', '`null`, `resource`', '`null`, `fopen(...)`'],
          [t('في الـ declarations بس', 'Declarations only'), '`mixed`, `void`, `never`, `?int`, `int|string`, `self`, `static`', t('return types و params', 'Return types and params')],
        ),
        code('php', `
          <?php
          $values = [42, 3.14, 'php', true, null, [1, 2], new stdClass()];
          foreach ($values as $v) {
              echo str_pad(get_debug_type($v), 10), json_encode($v), PHP_EOL;
          }

          var_dump(is_int(42), is_numeric('42'), is_numeric('42abc'));
          var_dump(PHP_INT_MAX + 1);       // overflow becomes float
          var_dump(0.1 + 0.2 == 0.3);      // floating point!
        `, {
          notes: [
            [4, '`get_debug_type` (8.0) بيرجع اسم النوع بشكل واضح (`int` مش `integer`).', '`get_debug_type` (8.0) returns a clean type name (`int`, not `integer`).'],
            [8, 'الـ int لما يعدي الحد بيتحول float وتخسر دقة.', 'An int beyond the limit silently becomes a float and loses precision.'],
            [9, 'زي JavaScript بالظبط — ماتقارنش floats بـ `==`؛ للفلوس استخدم integers (قروش) أو `bcmath`.', 'Exactly like JavaScript — never compare floats with `==`; for money use integers (minor units) or `bcmath`.'],
          ],
          output: `
            int       42
            float     3.14
            string    "php"
            bool      true
            null      null
            array     [1,2]
            stdClass  {}
            bool(true)
            bool(true)
            bool(false)
            float(9.2233720368547758E+18)
            bool(false)
          `,
        }),
      ]),
      sec('juggling', t('الـ Type juggling والـ casting و strict_types', 'Type juggling, casting and strict_types'), [
        p(
          "PHP لغة dynamically typed، وبتحوّل الأنواع لوحدها حسب السياق (*type juggling*): `'5' + 3` بيدي `8`. ده مريح بس مصدر bugs. عندك أداتين للتحكم: الـ **casting** الصريح، و `declare(strict_types=1)` اللي بيمنع التحويل التلقائي لما تنادي functions ليها types.",
          'PHP is dynamically typed and converts types by context (*type juggling*): `\'5\' + 3` gives `8`. Convenient, but a source of bugs. Two tools give you control: explicit **casting**, and `declare(strict_types=1)`, which forbids automatic coercion when calling typed functions.',
        ),
        code('php', `
          <?php
          var_dump('5' + 3);            // int(8)
          var_dump('5' . 3);            // string(2) "53"
          var_dump((int) '12abc');      // int(12)
          var_dump((int) 'abc');        // int(0)
          var_dump((bool) '0');         // bool(false)  <- surprise
          var_dump((bool) '0.0');       // bool(true)
          var_dump((string) 3.0);       // string(1) "3"
          var_dump(intval('0x1A', 16)); // int(26)
          var_dump(filter_var('42', FILTER_VALIDATE_INT));   // int(42)
          var_dump(filter_var('4x2', FILTER_VALIDATE_INT));  // bool(false)
        `, {
          notes: [
            [6, "القيم الـ falsy: `false`، `0`، `0.0`، `''`، `'0'`، `[]`، `null`. خلي بالك من `'0'`.", "Falsy values: `false`, `0`, `0.0`, `''`, `'0'`, `[]`, `null`. Watch out for `'0'`."],
            [10, '`filter_var` أأمن من الـ cast للـ input: بيرجع `false` بدل ما يخمن.', '`filter_var` is safer than casting for input: it returns `false` instead of guessing.'],
          ],
        }),
        code('php', `
          <?php
          declare(strict_types=1);

          function addVat(float $amount): float
          {
              return $amount * 1.14;
          }

          echo addVat(100), PHP_EOL;     // int -> float widening is allowed
          echo addVat('100'), PHP_EOL;   // TypeError in strict mode
        `, {
          notes: [
            [2, 'لازم يكون أول statement في الملف، وبيأثر على الـ calls اللي في الملف ده بس.', 'Must be the first statement; it affects calls made from this file only.'],
            [9, 'الاستثناء الوحيد: `int` ينفع يتبعت لـ `float`.', 'The only exception: `int` may be passed where `float` is expected.'],
          ],
          output: `
            114
            PHP Fatal error:  Uncaught TypeError: addVat(): Argument #1 ($amount) must be of type float, string given
          `,
        }),
        warn(
          "من غير `strict_types` الـ `addVat('100')` كانت هتشتغل بهدوء، و `addVat('abc')` كانت هترمي TypeError. خلي الـ strict mode default في كل ملف عشان الأخطاء تظهر بدري.",
          'Without `strict_types`, `addVat(\'100\')` would silently work while `addVat(\'abc\')` throws. Make strict mode the default in every file so errors surface early.',
        ),
      ]),
      sec('operators', t('الـ Operators', 'Operators'), [
        table(
          [t('النوع', 'Kind'), 'Operators', t('ملاحظة', 'Note')],
          [t('حسابية', 'Arithmetic'), '`+ - * / % **`', t('`intdiv(7, 2)` للقسمة الصحيحة', '`intdiv(7, 2)` for integer division')],
          [t('مقارنة', 'Comparison'), '`== === != !== < > <= >= <=>`', t('`<=>` بيرجع -1 أو 0 أو 1', '`<=>` returns -1, 0 or 1')],
          [t('منطقية', 'Logical'), '`&& || ! and or xor`', t('`and`/`or` precedence أقل من `=` — تجنبهم', '`and`/`or` bind weaker than `=` — avoid them')],
          ['Null', '`?? ??= ?->`', t('default، تعيين لو null، nullsafe', 'Default, assign-if-null, nullsafe')],
          ['String', '`. .=`', t('concatenation', 'Concatenation')],
          [t('تعيين', 'Assignment'), '`= += -= *= /= %=`', ''],
        ),
        code('php', `
          <?php
          var_dump(0 == 'a');        // PHP 8: false (PHP 7 said true!)
          var_dump('1' == '01');     // true  - numeric strings compared as numbers
          var_dump('1' === '01');    // false
          var_dump(null == false);   // true
          var_dump(null === false);  // false

          $config = ['timeout' => 0];
          $timeout = $config['timeout'] ?? 30;   // 0 - only null/missing falls back
          $retries = $config['retries'] ?? 3;    // 3
          $config['cache'] ??= 'redis';

          $city = $user?->getAddress()?->city ?? 'Unknown';

          $sorted = [5, 1, 3];
          usort($sorted, fn($a, $b) => $b <=> $a);
          echo implode(',', $sorted), PHP_EOL;
          echo 2 ** 10, ' ', 7 % 3, ' ', intdiv(7, 2), PHP_EOL;
        `, {
          notes: [
            [2, 'PHP 8 غيّرت مقارنة الأرقام بالـ strings: لو الـ string مش رقم، المقارنة بتبقى string.', 'PHP 8 changed number-to-string comparison: non-numeric strings are compared as strings.'],
            [9, '`??` بيبص على `null` أو مش موجود بس — عكس `?:` اللي بيعامل `0` كـ false.', '`??` only checks null/missing — unlike `?:`, which treats `0` as false.'],
            [13, '`?->` (8.0) بيوقف السلسلة ويرجع null لو أي حلقة null.', '`?->` (8.0) short-circuits to null if any link is null.'],
            [16, 'الـ spaceship مثالي للـ sort comparators.', 'The spaceship operator is ideal for sort comparators.'],
          ],
          output: `
            bool(false)
            bool(true)
            bool(false)
            bool(true)
            bool(false)
            5,3,1
            1024 1 3
          `,
        }),
        mistake(
          "استخدام `==` للمقارنة مع input المستخدم أو الـ tokens. `'1e3' == '1000'` بـ true! استخدم `===` دايما، ولمقارنة الـ secrets استخدم `hash_equals()` عشان timing attacks.",
          "Using `==` to compare user input or tokens. `'1e3' == '1000'` is true! Always use `===`, and compare secrets with `hash_equals()` to avoid timing attacks.",
        ),
        best(
          "`strict_types=1` + `===` + type declarations في كل مكان + أداة static analysis زي PHPStan أو Psalm = أغلب bugs الـ types بتتمسك قبل الـ runtime.",
          '`strict_types=1` + `===` + type declarations everywhere + a static analyser like PHPStan or Psalm = most type bugs are caught before runtime.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه ناتج `var_dump((bool) \'0\');`؟', 'What does `var_dump((bool) \'0\');` print?'),
        options: ['bool(true)', 'bool(false)', 'int(0)', 'TypeError'],
        answer: 1,
        explanation: t("الـ string `'0'` من القيم الـ falsy في PHP.", "The string `'0'` is falsy in PHP."),
        difficulty: 'beginner',
      },
      {
        q: t('`$x = 0; $y = $x ?? 10;` قيمة `$y`؟', '`$x = 0; $y = $x ?? 10;` What is `$y`?'),
        options: ['0', '10', 'null', 'false'],
        answer: 0,
        explanation: t('`??` بيرجع للـ default لو null أو مش موجود بس.', '`??` falls back only for null or undefined.'),
        difficulty: 'beginner',
      },
      {
        q: t('`declare(strict_types=1)` بيأثر على إيه؟', 'What does `declare(strict_types=1)` affect?'),
        options: [
          t('كل المشروع', 'The whole project'),
          t('الـ function calls اللي بتتعمل من الملف ده', 'Function calls made from this file'),
          t('الـ functions المعرفة في الملف بس', 'Only functions defined in this file'),
          t('الـ database', 'The database'),
        ],
        answer: 1,
        explanation: t('الـ strictness بتتحدد من الملف اللي فيه الـ call.', 'Strictness is determined by the calling file.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`usort($a, fn($x, $y) => $x <=> $y)` بيرتب إزاي؟', 'How does `usort($a, fn($x, $y) => $x <=> $y)` sort?'),
        options: [t('تصاعدي', 'Ascending'), t('تنازلي', 'Descending'), t('عشوائي', 'Random'), t('مابيرتبش', 'Does not sort')],
        answer: 0,
        explanation: t('`$x <=> $y` تصاعدي؛ اعكسهم للتنازلي.', '`$x <=> $y` is ascending; swap them for descending.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('حاسبة فاتورة آمنة', 'A safe invoice calculator'),
        difficulty: 'beginner',
        requirements: [
          t('function `invoiceTotal(int $priceCents, int $qty, float $vat = 0.14): int` بترجع الإجمالي بالقروش', 'A function `invoiceTotal(int $priceCents, int $qty, float $vat = 0.14): int` returning the total in cents'),
          t('استخدم strict_types وقرّب لأقرب قرش', 'Use strict_types and round to the nearest cent'),
          t('اقرا الـ qty من `$_GET` بـ `filter_var` وارفض أي قيمة مش رقم موجب', 'Read qty from `$_GET` with `filter_var` and reject anything that is not a positive integer'),
        ],
        hints: [t('`FILTER_VALIDATE_INT` بياخد `options => [min_range => 1]`', '`FILTER_VALIDATE_INT` accepts `options => [min_range => 1]`')],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

function invoiceTotal(int $priceCents, int $qty, float $vat = 0.14): int
{
    return (int) round($priceCents * $qty * (1 + $vat));
}

$qty = filter_var($_GET['qty'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
if ($qty === false || $qty === null) {
    http_response_code(400);
    exit('qty must be a positive integer');
}

$cents = invoiceTotal(2_499_999, $qty);
echo number_format($cents / 100, 2), ' EGP';`,
        },
        explanation: t(
          'الفلوس بتتحسب integers بالقروش عشان نتجنب أخطاء الـ float، والتقريب بيحصل مرة واحدة في الآخر. `2_499_999` الـ underscores بتسهل القراءة (7.4+).',
          'Money is computed as integer cents to avoid float errors, rounding once at the end. The underscores in `2_499_999` aid readability (7.4+).',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `==` و `===` في PHP، وإيه اللي اتغير في PHP 8؟', 'What is the difference between `==` and `===` in PHP, and what changed in PHP 8?'),
        a: t(
          '`==` بيقارن بعد type juggling، و `===` بيقارن النوع والقيمة. في PHP 8 مقارنة رقم بـ string مش رقمي بقت بتحول الرقم لـ string بدل العكس، فـ `0 == \'a\'` بقت false بعد ما كانت true. لسه فيه مفاجآت زي `\'1e3\' == \'1000\'`، فاستخدم `===`.',
          '`==` compares after type juggling; `===` compares type and value. PHP 8 changed number vs non-numeric-string comparison to cast the number to a string instead, so `0 == \'a\'` became false (it was true). Surprises remain, like `\'1e3\' == \'1000\'`, so use `===`.',
        ),
        level: 'junior',
        kind: 'concept',
        mistakes: [t('إنك تقول إن `==` بيقارن القيمة بس من غير ما تذكر الـ juggling', 'Saying `==` "compares only the value" without mentioning juggling')],
      },
      {
        q: t('ليه `0.1 + 0.2 == 0.3` بـ false، وإزاي تتعامل مع الفلوس؟', 'Why is `0.1 + 0.2 == 0.3` false, and how should you handle money?'),
        a: t(
          'الـ float بيتخزن binary (IEEE 754) فـ 0.1 مالهاش تمثيل دقيق. للفلوس خزّن integers بأصغر وحدة (قروش) أو استخدم `bcmath` / `brick/money`. ولو لازم تقارن floats قارن الفرق بـ epsilon.',
          'Floats are binary (IEEE 754) so 0.1 has no exact representation. For money store integers in minor units (cents) or use `bcmath` / `brick/money`. If you must compare floats, compare the difference against an epsilon.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه الفرق بين `??` و `?:`؟', 'What is the difference between `??` and `?:`?'),
        a: t(
          '`$a ?? $b` بيرجع `$a` لو موجود ومش null، ومابيطلعش warning لو الـ key مش موجود. `$a ?: $b` بيرجع `$a` لو truthy، فـ `0` و `\'\'` و `\'0\'` بيروحوا للـ default، وبيطلع warning لو الـ variable مش معرف.',
          '`$a ?? $b` returns `$a` if it is set and not null, with no warning for a missing key. `$a ?: $b` returns `$a` if truthy, so `0`, `\'\'` and `\'0\'` fall back, and it warns on undefined variables.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['php-intro', 'php-control-flow', 'typescript'],
    realWorld: [
      t('أغلب ثغرات \"magic hash\" القديمة كانت بسبب `==` مع hashes بتبدأ بـ `0e`.', 'Most old "magic hash" vulnerabilities came from `==` on hashes starting with `0e`.'),
      t('Laravel و Symfony بيستخدموا `strict_types` و PHPStan level عالي في الـ core.', 'Laravel and Symfony use `strict_types` and high PHPStan levels in their core.'),
    ],
  },
  // ─────────────────────────────────────────────── php-control-flow
  {
    id: 'php-control-flow',
    title: t('الشروط والـ match والـ Loops', 'Conditions, match and Loops'),
    summary: t(
      'إزاي تاخد قرارات بـ `if` و `switch` و `match` (8.0)، وتكرر بـ `for` و `while` و `foreach` — ومصيدة الـ reference في `foreach`.',
      'Making decisions with `if`, `switch` and `match` (8.0), and repeating with `for`, `while` and `foreach` — plus the `foreach` reference trap.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    group: basics,
    prerequisites: ['php-syntax-types'],
    objectives: [
      t('تكتب `if/elseif/else` و early returns نضيفة', 'Write clean `if/elseif/else` and early returns'),
      t('تفضّل `match` على `switch` وتعرف الفرق', 'Prefer `match` over `switch` and know the differences'),
      t('تختار الـ loop المناسب وتستخدم `break`/`continue`', 'Pick the right loop and use `break`/`continue`'),
      t('تتجنب bug الـ `foreach` by reference', 'Avoid the `foreach` by-reference bug'),
    ],
    sections: [
      sec('if', t('if و elseif و else', 'if, elseif and else'), [
        code('php', `
          <?php
          declare(strict_types=1);

          function shippingFee(float $subtotal, string $city): float
          {
              if ($subtotal >= 1000) {
                  return 0.0;                 // early return: free shipping
              }
              if ($city === 'Cairo' || $city === 'Giza') {
                  return 50.0;
              } elseif ($city === 'Alexandria') {
                  return 65.0;
              } else {
                  return 90.0;
              }
          }

          echo shippingFee(1200, 'Aswan'), ' ', shippingFee(300, 'Giza'), ' ', shippingFee(300, 'Aswan'), PHP_EOL;
        `, {
          notes: [
            [6, 'الـ early return بيقلل الـ nesting ويخلي الحالة الخاصة واضحة.', 'An early return reduces nesting and makes the special case obvious.'],
            [11, '`elseif` كلمة واحدة (و `else if` برضه شغالة).', '`elseif` is one word (`else if` also works).'],
          ],
          output: '0 50 90',
        }),
        warn(
          "PHP 8 بتمنع الـ nested ternary من غير أقواس (`$a ? $b : $c ? $d : $e` = compile error). الـ ternary مكانه الحالات البسيطة بس.",
          'PHP 8 forbids unparenthesised nested ternaries (`$a ? $b : $c ? $d : $e` is a compile error). Keep the ternary for simple cases.',
        ),
      ]),
      sec('match', t('switch مقابل match', 'switch vs match'), [
        p(
          "الـ `match` (PHP 8.0) هو `switch` المتطور: **expression** بيرجع قيمة، بيقارن بـ `===`، مفيهوش fall-through (مش محتاج `break`)، ولو مفيش case مطابق بيرمي `UnhandledMatchError` بدل ما يعدي بهدوء.",
          '`match` (PHP 8.0) is the evolved `switch`: an **expression** that returns a value, compares with `===`, has no fall-through (no `break` needed), and throws `UnhandledMatchError` when nothing matches instead of silently continuing.',
        ),
        code('php', `
          <?php
          $status = '1';

          // switch: loose comparison + fall-through
          switch ($status) {
              case 1:
                  $label = 'Paid';      // matches: '1' == 1
                  break;
              case 2:
              case 3:
                  $label = 'Shipped';
                  break;
              default:
                  $label = 'Unknown';
          }
          echo $label, PHP_EOL;

          // match: strict, returns a value
          $label = match ($status) {
              1 => 'Paid',
              2, 3 => 'Shipped',
              default => 'Unknown',
          };
          echo $label, PHP_EOL;

          // match(true) for ranges
          $grade = 77;
          echo match (true) {
              $grade >= 85 => 'Excellent',
              $grade >= 65 => 'Good',
              $grade >= 50 => 'Pass',
              default => 'Fail',
          }, PHP_EOL;
        `, {
          notes: [
            [6, '`switch` بيستخدم `==`، فالـ string `\'1\'` اتطابقت مع `1`.', '`switch` uses `==`, so the string `\'1\'` matched `1`.'],
            [9, 'case فاضي بيعمل fall-through للي بعده — مقصود هنا، بس نسيان `break` bug مشهور.', 'An empty case falls through — intentional here, but a forgotten `break` is a classic bug.'],
            [21, '`match` بـ `===`: `\'1\' !== 1` فراح للـ default.', '`match` uses `===`: `\'1\' !== 1`, so default is chosen.'],
            [28, '`match (true)` pattern شائع بدل سلسلة if/elseif.', '`match (true)` is a common replacement for if/elseif chains.'],
          ],
          output: `
            Paid
            Unknown
            Good
          `,
        }),
        table(
          ['', 'switch', 'match'],
          [t('النوع', 'Kind'), 'statement', t('expression (بيرجع قيمة)', 'Expression (returns a value)')],
          [t('المقارنة', 'Comparison'), '`==`', '`===`'],
          ['fall-through', t('أيوه، محتاج `break`', 'Yes, needs `break`'), t('لأ', 'No')],
          [t('مفيش تطابق', 'No match'), t('مفيش حاجة بتحصل', 'Nothing happens'), '`UnhandledMatchError`'],
          [t('أكتر من statement في الـ case', 'Multiple statements per case'), t('أيوه', 'Yes'), t('لأ (expression واحد)', 'No (single expression)')],
        ),
      ]),
      sec('loops', t('الـ Loops', 'Loops'), [
        code('php', `
          <?php
          // for: known number of iterations
          for ($i = 1; $i <= 3; $i++) {
              echo "Page {$i} ";
          }
          echo PHP_EOL;

          // while: condition checked first
          $stock = 3;
          while ($stock > 0) {
              echo "Sold one, left: " . --$stock . ' ';
          }
          echo PHP_EOL;

          // do-while: runs at least once
          do {
              $code = random_int(1000, 9999);
          } while ($code % 2 !== 0);   // retry until even
          echo "OTP: {$code}", PHP_EOL;

          // foreach: the workhorse for arrays
          $cart = ['Laptop' => 25000, 'Mouse' => 350, 'Bag' => 900];
          foreach ($cart as $item => $price) {
              if ($price < 500) continue;     // skip cheap items
              echo "{$item}: {$price}" . PHP_EOL;
          }
        `, {
          notes: [
            [10, 'خلي بالك يكون فيه حاجة بتغير الشرط، وإلا infinite loop.', 'Make sure something changes the condition, or you get an infinite loop.'],
            [16, '`do-while` مفيد لـ retry logic.', '`do-while` suits retry logic.'],
            [23, '`foreach` بيديك الـ key والـ value.', '`foreach` gives you key and value.'],
            [24, '`continue` بيعدي للـ iteration الجاي، و `break` بيخرج خالص. `break 2` بيخرج من loopين.', '`continue` skips to the next iteration; `break` exits. `break 2` exits two nested loops.'],
          ],
          output: `
            Page 1 Page 2 Page 3
            Sold one, left: 2 Sold one, left: 1 Sold one, left: 0
            OTP: 4826
            Laptop: 25000
            Bag: 900
          `,
        }),
      ]),
      sec('reference-trap', t('مصيدة foreach by reference', 'The foreach by-reference trap'), [
        p(
          "تقدر تعدّل عناصر array جوه `foreach` بـ `&$value`. بس الـ variable بيفضل reference على **آخر عنصر** بعد الـ loop، وأي loop تاني بنفس الاسم هيبوّظ الداتا.",
          'You can modify array elements inside `foreach` with `&$value`. But the variable stays a reference to the **last element** after the loop, and any later loop reusing the name corrupts the data.',
        ),
        code('php', `
          <?php
          $prices = [100, 200, 300];
          foreach ($prices as &$p) {
              $p *= 1.14;
          }
          // forgot unset($p)!
          foreach ($prices as $p) {}
          print_r($prices);
        `, {
          notes: [
            [3, '`&$p` بيخلي `$p` alias للعنصر نفسه.', '`&$p` makes `$p` an alias of the element itself.'],
            [7, 'كل iteration بتكتب في `$prices[2]` لأن `$p` لسه reference عليه.', 'Each iteration writes into `$prices[2]` because `$p` still references it.'],
          ],
          output: `
            Array
            (
                [0] => 114
                [1] => 228
                [2] => 228
            )
          `,
        }),
        best(
          "تجنب الـ references خالص: استخدم `array_map` (`$prices = array_map(fn($p) => $p * 1.14, $prices);`) أو `foreach ($prices as $i => $p) { $prices[$i] = ...; }`. ولو لازم تستخدم `&`، اعمل `unset($p)` بعد الـ loop على طول.",
          'Avoid references entirely: use `array_map` (`$prices = array_map(fn($p) => $p * 1.14, $prices);`) or `foreach ($prices as $i => $p) { $prices[$i] = ...; }`. If you must use `&`, `unset($p)` right after the loop.',
        ),
        mistake(
          "إنك تعدّل الـ array جوه `foreach` عادي (من غير `&`) وتتوقع التغيير يفضل. `foreach` بيشتغل على نسخة من القيم (copy-on-write).",
          'Modifying the value in a plain `foreach` (without `&`) and expecting the change to persist. `foreach` iterates over value copies (copy-on-write).',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`match` بيقارن بإيه؟', 'What comparison does `match` use?'),
        options: ['`==`', '`===`', '`<=>`', t('حسب النوع', 'Depends on the type')],
        answer: 1,
        explanation: t('strict identity، عكس `switch`.', 'Strict identity, unlike `switch`.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه اللي يحصل لو `match` مالقاش case ومفيش default؟', 'What happens when `match` finds no case and there is no default?'),
        options: [t('يرجع null', 'Returns null'), t('يرمي `UnhandledMatchError`', 'Throws `UnhandledMatchError`'), t('ولا حاجة', 'Nothing'), t('warning بس', 'Only a warning')],
        answer: 1,
        explanation: t('ده بيخلي الحالات المنسية تظهر فورا.', 'Forgotten cases surface immediately.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي loop بيتنفذ مرة على الأقل حتى لو الشرط false؟', 'Which loop runs at least once even if the condition is false?'),
        options: ['for', 'while', 'do-while', 'foreach'],
        answer: 2,
        explanation: t('الشرط بيتشيك بعد الـ body.', 'The condition is checked after the body.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه لازم `unset($v)` بعد `foreach ($arr as &$v)`؟', 'Why `unset($v)` after `foreach ($arr as &$v)`?'),
        options: [t('توفير memory', 'Save memory'), t('`$v` بيفضل reference على آخر عنصر', '`$v` remains a reference to the last element'), t('PHP بتطلب كده', 'PHP requires it'), t('للـ performance', 'Performance')],
        answer: 1,
        explanation: t('أي كتابة بعدين في `$v` هتغير آخر عنصر.', 'Any later write to `$v` changes the last element.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حالة الطلب و FizzBuzz', 'Order status and FizzBuzz'),
        difficulty: 'beginner',
        requirements: [
          t('function `statusLabel(string $s): string` بـ `match` لـ pending/paid/shipped/delivered/cancelled ويرمي exception لأي حاجة تانية', 'A function `statusLabel(string $s): string` using `match` for pending/paid/shipped/delivered/cancelled that throws on anything else'),
          t('اطبع FizzBuzz من 1 لـ 15 بـ `match(true)`', 'Print FizzBuzz from 1 to 15 using `match(true)`'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

function statusLabel(string $s): string
{
    return match ($s) {
        'pending' => 'Awaiting payment',
        'paid' => 'Preparing your order',
        'shipped' => 'On the way',
        'delivered' => 'Delivered',
        'cancelled' => 'Cancelled',
    };
}

for ($i = 1; $i <= 15; $i++) {
    echo match (true) {
        $i % 15 === 0 => 'FizzBuzz',
        $i % 3 === 0 => 'Fizz',
        $i % 5 === 0 => 'Buzz',
        default => (string) $i,
    }, ' ';
}`,
        },
        explanation: t(
          'من غير `default` الـ `match` بيرمي `UnhandledMatchError` لوحده للـ status الغلط. في الـ FizzBuzz الترتيب مهم: شرط الـ 15 الأول.',
          'Without `default`, `match` throws `UnhandledMatchError` for unknown statuses on its own. In FizzBuzz order matters: the 15 check comes first.',
        ),
      },
    ],
    interview: [
      {
        q: t('قارن `switch` بـ `match`. إمتى لسه تستخدم `switch`؟', 'Compare `switch` and `match`. When would you still use `switch`?'),
        a: t(
          '`match` expression بـ `===` ومن غير fall-through وبيرمي لو مفيش تطابق. `switch` statement بـ `==` ومحتاج `break`. `switch` لسه مفيد لما كل case محتاج كذا statement أو side effects؛ وحتى ساعتها ممكن تخلي `match` ينادي functions.',
          '`match` is an expression using `===`, without fall-through, throwing on no match. `switch` is a statement using `==` and needs `break`. `switch` is still handy when each case needs several statements or side effects; even then `match` can call functions.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('الكود ده بيطبع إيه وليه؟ `foreach ($a as &$v) {} foreach ($a as $v) {}` لـ `[1,2,3]`', 'What does this print and why? `foreach ($a as &$v) {} foreach ($a as $v) {}` for `[1,2,3]`'),
        a: t(
          'الـ array بتبقى `[1, 2, 2]`. بعد الـ loop الأول `$v` reference على `$a[2]`. الـ loop التاني بيكتب كل قيمة في `$a[2]`، وآخر iteration بتكتب قيمة `$a[2]` نفسه اللي بقى 2.',
          'The array becomes `[1, 2, 2]`. After the first loop `$v` references `$a[2]`. The second loop writes each value into `$a[2]`, and the last iteration writes `$a[2]` into itself, which is now 2.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['php-syntax-types', 'php-functions', 'php-arrays'],
    realWorld: [
      t('الـ `match` بيستخدم كتير لتحويل status codes و enums لـ labels في الـ APIs.', '`match` is widely used to map status codes and enums to labels in APIs.'),
      t('الـ `do-while` مع `random_int` شائع لتوليد codes فريدة مع retry.', '`do-while` with `random_int` is common for generating unique codes with retries.'),
    ],
  },
];

export default lessons;
