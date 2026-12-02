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
  // ─────────────────────────────────────────────── php-functions
  {
    id: 'php-functions',
    title: t('الـ Functions والـ Closures والـ Scope', 'Functions, Closures and Scope'),
    summary: t(
      'تعريف functions بـ types، الـ defaults و named arguments و variadics، الـ anonymous functions والـ closures بـ `use`، الـ arrow functions، الـ first-class callables، وقواعد الـ scope والـ superglobals.',
      'Typed functions, defaults, named arguments and variadics, anonymous functions and closures with `use`, arrow functions, first-class callables, and the rules of scope and superglobals.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group: basics,
    prerequisites: ['php-control-flow'],
    objectives: [
      t('تكتب functions بـ parameter و return types كاملة', 'Write functions with full parameter and return types'),
      t('تستخدم named arguments و variadics و spread', 'Use named arguments, variadics and spread'),
      t('تفرق بين closure بـ `use` و arrow function', 'Distinguish a closure with `use` from an arrow function'),
      t('تفهم الـ function scope و `static` والـ superglobals', 'Understand function scope, `static` and superglobals'),
    ],
    sections: [
      sec('declare', t('تعريف function بـ types', 'Declaring typed functions'), [
        code('php', `
          <?php
          declare(strict_types=1);

          function formatPrice(int $cents, string $currency = 'EGP', ?string $locale = null): string
          {
              $amount = number_format($cents / 100, 2);
              return $locale === 'ar' ? "{$amount} ج.م" : "{$amount} {$currency}";
          }

          function findUser(int|string $idOrEmail): ?array { return null; }
          function logOnly(string $msg): void { error_log($msg); }
          function fail(string $msg): never { throw new RuntimeException($msg); }

          echo formatPrice(1999), PHP_EOL;
          echo formatPrice(1999, locale: 'ar'), PHP_EOL;
          echo formatPrice(currency: 'USD', cents: 500), PHP_EOL;
        `, {
          notes: [
            [4, 'default value، و `?string` يعني string أو null (nullable).', 'A default value, and `?string` means string or null (nullable).'],
            [10, 'union type (8.0) والـ return ممكن يبقى null.', 'A union type (8.0) and a nullable return.'],
            [11, '`void` مابيرجعش قيمة.', '`void` returns nothing.'],
            [12, '`never` (8.1): الـ function يا إما ترمي يا إما `exit` — مابترجعش أبدا.', '`never` (8.1): the function throws or exits — it never returns.'],
            [15, 'named arguments (8.0): نعدّي الـ `currency` ونحدد `locale` بالاسم.', 'Named arguments (8.0): skip `currency` and pass `locale` by name.'],
            [16, 'بالأسماء الترتيب مش مهم.', 'With names, order does not matter.'],
          ],
          output: `
            19.99 EGP
            19.99 ج.م
            5.00 USD
          `,
        }),
        tip(
          "الـ named arguments بتخلي الـ calls اللي فيها booleans مقروءة: `createUser($data, sendWelcome: false)` أوضح بكتير من `createUser($data, false)`. بس خلي بالك: تغيير اسم parameter بقى breaking change للي بينادوا بالاسم.",
          'Named arguments make boolean-heavy calls readable: `createUser($data, sendWelcome: false)` beats `createUser($data, false)`. Note that renaming a parameter is now a breaking change for callers using names.',
        ),
      ]),
      sec('variadics', t('Variadics والـ spread والـ by-reference', 'Variadics, spread and by-reference'), [
        code('php', `
          <?php
          function sum(int ...$numbers): int
          {
              return array_sum($numbers);
          }

          echo sum(1, 2, 3), PHP_EOL;
          $prices = [100, 250, 50];
          echo sum(...$prices), PHP_EOL;

          function addTag(array &$tags, string $tag): void
          {
              $tags[] = $tag;
          }
          $tags = ['php'];
          addTag($tags, 'backend');
          print_r($tags);
        `, {
          notes: [
            [2, '`...$numbers` بيجمع أي عدد arguments في array.', '`...$numbers` collects any number of arguments into an array.'],
            [9, 'الـ spread بيفك الـ array لـ arguments.', 'Spread unpacks the array into arguments.'],
            [11, '`&` بيبعت الـ variable نفسه مش نسخة. استخدمه نادر — الأفضل ترجع قيمة جديدة.', '`&` passes the variable itself, not a copy. Use it sparingly — returning a new value is cleaner.'],
          ],
          output: `
            6
            400
            Array
            (
                [0] => php
                [1] => backend
            )
          `,
        }),
        info(
          "الـ arrays في PHP بتتبعت **by value** (copy-on-write: النسخة بتتعمل بس لو عدلت). الـ objects بتتبعت كـ handle، فتعديل properties جوه الـ function بيظهر بره.",
          'Arrays are passed **by value** (copy-on-write: the copy happens only if you modify it). Objects are passed as handles, so modifying properties inside a function is visible outside.',
        ),
      ]),
      sec('closures', t('الـ Anonymous functions والـ Closures', 'Anonymous functions and closures'), [
        p(
          "الـ anonymous function هي function من غير اسم، بتتخزن في variable أو تتبعت كـ argument (callback). عكس JavaScript، الـ function في PHP **مابتشوفش** الـ variables اللي براها تلقائيا — لازم تحددها بـ `use`. الـ arrow function (`fn`) بتعمل capture أوتوماتيك بس **by value**.",
          'An anonymous function has no name and is stored in a variable or passed as an argument (a callback). Unlike JavaScript, a PHP function does **not** see outer variables automatically — you list them with `use`. Arrow functions (`fn`) capture automatically, but **by value**.',
        ),
        code('php', `
          <?php
          $vat = 0.14;

          $withVat = function (float $price) use ($vat): float {
              return $price * (1 + $vat);
          };

          $withVatArrow = fn(float $price): float => $price * (1 + $vat);

          echo $withVat(100), ' ', $withVatArrow(100), PHP_EOL;

          $count = 0;
          $inc = function () use (&$count) { $count++; };
          $inc(); $inc();
          echo "count = {$count}", PHP_EOL;

          $tryArrow = fn() => $count++;
          $tryArrow();
          echo "still {$count}", PHP_EOL;

          function makeCounter(): Closure
          {
              $n = 0;
              return function () use (&$n): int { return ++$n; };
          }
          $next = makeCounter();
          echo $next(), $next(), $next(), PHP_EOL;
        `, {
          notes: [
            [4, '`use ($vat)` بياخد نسخة من قيمة `$vat` وقت تعريف الـ closure.', '`use ($vat)` copies the value of `$vat` at definition time.'],
            [8, 'الـ arrow function: expression واحد، و capture تلقائي by value.', 'Arrow function: a single expression, automatic by-value capture.'],
            [13, '`use (&$count)` بالـ reference عشان نعدّل الأصلي.', '`use (&$count)` by reference so we modify the original.'],
            [17, 'الـ arrow function بتعدّل نسختها هي، الأصل مابيتغيرش.', 'The arrow function increments its own copy; the original is unchanged.'],
            [24, 'نفس فكرة الـ closure في JavaScript: الـ state عايش جوه الـ closure.', 'Same idea as a JavaScript closure: state lives inside the closure.'],
          ],
          output: `
            114 114
            count = 2
            still 2
            123
          `,
        }),
        code('php', `
          <?php
          // callbacks with array functions
          $names = ['  mona ', 'ALI', 'sara'];
          $clean = array_map(fn(string $n) => ucfirst(strtolower(trim($n))), $names);

          // first-class callable syntax (8.1)
          $upper = strtoupper(...);
          $lengths = array_map(strlen(...), $clean);

          echo implode(', ', $clean), ' | ', $upper('ok'), ' | ', implode(',', $lengths), PHP_EOL;
        `, {
          notes: [
            [7, '`strtoupper(...)` بيعمل `Closure` من أي function أو method — أوضح من الـ string `\'strtoupper\'`.', '`strtoupper(...)` creates a `Closure` from any function or method — clearer than the string `\'strtoupper\'`.'],
          ],
          output: 'Mona, Ali, Sara | OK | 4,3,4',
        }),
        table(
          ['', 'function () use (...)', 'fn() =>'],
          [t('الـ body', 'Body'), t('أي عدد statements', 'Any number of statements'), t('expression واحد', 'One expression')],
          ['Capture', t('صريح بـ `use`، by value أو `&`', 'Explicit via `use`, by value or `&`'), t('تلقائي by value بس', 'Automatic, by value only')],
          [t('تعدّل variable بره', 'Modify outer variable'), t('أيوه بـ `use (&$x)`', 'Yes with `use (&$x)`'), t('لأ', 'No')],
          [t('الإصدار', 'Since'), '5.3', '7.4'],
        ),
      ]),
      sec('scope', t('الـ Scope والـ superglobals', 'Scope and superglobals'), [
        p(
          "الـ function في PHP ليها scope معزول تماما: مابتشوفش الـ global variables إلا لو استخدمت `global` (ماتعملش كده). الـ `static` variable جوه function بيحتفظ بقيمته بين الـ calls في نفس الـ request. أما الـ **superglobals** فمتاحة في كل مكان.",
          'A PHP function has a fully isolated scope: it cannot see global variables unless you use `global` (don\'t). A `static` variable inside a function keeps its value between calls within the same request. **Superglobals** are available everywhere.',
        ),
        code('php', `
          <?php
          $appName = 'Shop';

          function title(): string
          {
              return $appName ?? 'undefined here';
          }

          function nextId(): int
          {
              static $id = 0;
              return ++$id;
          }

          echo title(), PHP_EOL;
          echo nextId(), nextId(), nextId(), PHP_EOL;
        `, {
          notes: [
            [6, '`$appName` مش موجود جوه الـ function — الـ scope معزول.', '`$appName` does not exist inside the function — scope is isolated.'],
            [11, '`static` بيتعمل initialize مرة واحدة ويفضل لحد آخر الـ request.', '`static` initialises once and persists until the request ends.'],
          ],
          output: `
            undefined here
            123
          `,
        }),
        table(
          ['Superglobal', t('فيه إيه', 'Contains')],
          ['`$_GET`', t('الـ query string', 'Query string parameters')],
          ['`$_POST`', t('بيانات form (urlencoded أو multipart)', 'Form data (urlencoded or multipart)')],
          ['`$_FILES`', t('الملفات المرفوعة', 'Uploaded files')],
          ['`$_COOKIE`', t('الـ cookies', 'Cookies')],
          ['`$_SESSION`', t('بيانات الـ session (بعد `session_start`)', 'Session data (after `session_start`)')],
          ['`$_SERVER`', t('الـ method، الـ URI، الـ headers، الـ IP', 'Method, URI, headers, IP')],
          ['`$_ENV`', t('environment variables (حسب `variables_order`)', 'Environment variables (depending on `variables_order`)')],
          ['`$GLOBALS`', t('كل الـ globals — تجنبه', 'All globals — avoid')],
        ),
        mistake(
          "إنك تعتمد على `global $db;` جوه functions. ده hidden dependency بيصعب الـ testing. ابعت الـ dependency كـ parameter (ودي بداية الـ dependency injection في [[php-oop]]).",
          'Relying on `global $db;` inside functions. It is a hidden dependency that hurts testing. Pass the dependency as a parameter (the seed of dependency injection in [[php-oop]]).',
        ),
        best(
          "كل function: types كاملة للـ params والـ return، أقل من ~20 سطر، اسم فعل واضح (`calculateTotal`)، ومفيش side effects مخفية.",
          'Every function: full param and return types, under ~20 lines, a clear verb name (`calculateTotal`), and no hidden side effects.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ arrow function `fn() => $x++` بتعدّل `$x` الخارجي؟', 'Does the arrow function `fn() => $x++` modify the outer `$x`?'),
        options: [t('أيوه', 'Yes'), t('لأ، بتاخد نسخة by value', 'No, it captures by value'), t('error', 'Error'), t('حسب الـ strict_types', 'Depends on strict_types')],
        answer: 1,
        explanation: t('الـ arrow functions بتعمل capture by value بس.', 'Arrow functions capture by value only.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي closure عادي يوصل لـ `$rate` المعرف بره؟', 'How does a regular closure access `$rate` defined outside?'),
        options: ['`global $rate`', '`use ($rate)`', t('تلقائي', 'Automatically'), '`$this->rate`'],
        answer: 1,
        explanation: t('PHP بتطلب capture صريح بـ `use`.', 'PHP requires explicit capture with `use`.'),
        difficulty: 'beginner',
      },
      {
        q: t('return type `never` معناه إيه؟', 'What does the `never` return type mean?'),
        options: [t('بترجع null', 'Returns null'), t('مابترجعش أبدا (throw أو exit)', 'Never returns (throws or exits)'), t('زي void', 'Same as void'), t('بترجع أي حاجة', 'Returns anything')],
        answer: 1,
        explanation: t('`void` بترجع من غير قيمة؛ `never` مابترجعش خالص.', '`void` returns without a value; `never` does not return at all.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`static $n = 0;` جوه function بيفضل لحد إمتى؟', 'How long does `static $n = 0;` inside a function persist?'),
        options: [t('للأبد', 'Forever'), t('لحد آخر الـ request', 'Until the end of the request'), t('call واحد', 'One call'), t('لحد ما السيرفر يقفل', 'Until the server stops')],
        answer: 1,
        explanation: t('shared-nothing: كل حاجة بتتمسح بعد الـ request.', 'Shared-nothing: everything is wiped after the request.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Pipeline للأسعار', 'A price pipeline'),
        difficulty: 'intermediate',
        requirements: [
          t('function `pipe(callable ...$fns): Closure` بترجع closure بتطبق الـ functions بالترتيب', 'A function `pipe(callable ...$fns): Closure` returning a closure that applies the functions in order'),
          t('استخدمها تعمل: خصم 10% ← إضافة VAT 14% ← تقريب لرقمين', 'Use it to: apply a 10% discount → add 14% VAT → round to 2 decimals'),
        ],
        hints: [t('`array_reduce` على الـ `$fns` بقيمة ابتدائية', '`array_reduce` over `$fns` with an initial value')],
        expected: t('`$price(1000)` → `1026`', '`$price(1000)` → `1026`'),
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

function pipe(callable ...$fns): Closure
{
    return fn(mixed $input): mixed => array_reduce(
        $fns,
        fn(mixed $carry, callable $fn): mixed => $fn($carry),
        $input,
    );
}

$price = pipe(
    fn(float $p) => $p * 0.9,
    fn(float $p) => $p * 1.14,
    fn(float $p) => round($p, 2),
);

echo $price(1000.0); // 1026`,
        },
        explanation: t(
          'الـ `pipe` بترجع closure بتفتكر `$fns` (capture تلقائي للـ arrow function). `array_reduce` بيعدّي الناتج من function للي بعدها. PHP 8.5 فيها `|>` بيعمل نفس الفكرة في الـ syntax.',
          '`pipe` returns a closure that remembers `$fns` (automatic arrow-function capture). `array_reduce` passes each result to the next function. PHP 8.5\'s `|>` operator expresses the same idea in syntax.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين closures في PHP و JavaScript؟', 'How do PHP closures differ from JavaScript closures?'),
        a: t(
          'في JS أي function بتشوف الـ lexical scope بتاعها تلقائيا وبالـ reference. في PHP الـ anonymous function لازم تحدد `use ($x)` وبيتاخد by value وقت التعريف، إلا لو `use (&$x)`. الـ arrow functions في PHP بتعمل capture تلقائي بس by value. والـ closures في PHP objects من class `Closure` وتقدر تعمل لها `bind` على object.',
          'In JS every function sees its lexical scope automatically, by reference. In PHP an anonymous function must declare `use ($x)`, captured by value at definition time unless `use (&$x)`. PHP arrow functions capture automatically but by value. PHP closures are objects of class `Closure` and can be bound to an object with `bind`.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه هو `Closure::fromCallable` والـ `strlen(...)`؟', 'What are `Closure::fromCallable` and `strlen(...)`?')],
      },
      {
        q: t('ليه الـ global state وحش في PHP رغم إن كل request بيبدأ من الصفر؟', 'Why is global state bad in PHP even though every request starts fresh?'),
        a: t(
          'جوه الـ request الواحد الـ globals بتعمل hidden coupling: أي function ممكن تغيرها، فالـ testing والـ reasoning بيصعبوا. ومع runtimes زي Octane أو FrankenPHP worker mode الـ app بيفضل في الـ memory، فالـ global/static state بيتسرب بين الـ requests ويسبب bugs أمنية.',
          'Within a request globals create hidden coupling: any function can change them, making testing and reasoning hard. And with Octane or FrankenPHP worker mode the app stays in memory, so global/static state leaks between requests and causes security bugs.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['php-control-flow', 'php-arrays', 'js-advanced'],
    realWorld: [
      t('Laravel collections قايمة على closures: `$users->filter(fn($u) => $u->active)`.', 'Laravel collections are built on closures: `$users->filter(fn($u) => $u->active)`.'),
      t('الـ routes في Slim و Laravel ممكن تبقى closures: `Route::get(\'/\', fn() => view(\'home\'))`.', 'Routes in Slim and Laravel can be closures: `Route::get(\'/\', fn() => view(\'home\'))`.'),
    ],
  },
  // ─────────────────────────────────────────────── php-arrays
  {
    id: 'php-arrays',
    title: t('الـ Arrays والـ Array Functions', 'Arrays and Array Functions'),
    summary: t(
      'الـ array في PHP هو ordered map: list و dictionary في نفس الوقت. هنشوف الأنواع، الـ destructuring، وأهم الـ functions: map و filter و reduce و sort و column و merge — ومتى تستخدم كل واحدة.',
      'A PHP array is an ordered map: list and dictionary at once. We cover the kinds, destructuring, and the key functions — map, filter, reduce, sort, column, merge — and when to use each.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group: basics,
    prerequisites: ['php-functions'],
    objectives: [
      t('تفهم إن الـ array في PHP ordered hash map', 'Understand that a PHP array is an ordered hash map'),
      t('تستخدم الـ indexed والـ associative والـ multidimensional arrays', 'Use indexed, associative and multidimensional arrays'),
      t('تحوّل الداتا بـ `array_map` و `array_filter` و `array_reduce` و `array_column`', 'Transform data with `array_map`, `array_filter`, `array_reduce` and `array_column`'),
      t('تختار الـ sort function الصح وتتجنب مصايد `array_merge` و `in_array`', 'Pick the right sort function and avoid `array_merge` and `in_array` traps'),
    ],
    sections: [
      sec('kinds', t('أنواع الـ arrays', 'Kinds of arrays'), [
        p(
          "مفيش في PHP حاجة اسمها list منفصلة عن map: الـ `array` واحد بس، keys (int أو string) مرتبة حسب الإضافة. لو الـ keys `0..n-1` بالترتيب بنسميه *list*، ولو string keys بنسميه *associative*.",
          'PHP has no separate list and map: there is a single `array` with ordered keys (int or string) in insertion order. When keys are `0..n-1` in order we call it a *list*; with string keys, *associative*.',
        ),
        code('php', `
          <?php
          $cities = ['Cairo', 'Alexandria', 'Giza'];              // list
          $product = ['id' => 7, 'name' => 'Laptop', 'price' => 25000];  // associative
          $orders = [                                               // multidimensional
              ['id' => 1, 'customer' => 'Mona', 'total' => 900, 'status' => 'paid'],
              ['id' => 2, 'customer' => 'Ali',  'total' => 150, 'status' => 'pending'],
              ['id' => 3, 'customer' => 'Sara', 'total' => 2400, 'status' => 'paid'],
          ];

          $cities[] = 'Luxor';                  // append
          $product['stock'] = 12;               // add key
          unset($product['price']);             // remove key

          echo count($cities), ' ', $orders[2]['customer'], PHP_EOL;
          var_dump(array_is_list($cities), array_is_list($product));
          var_dump(isset($product['stock']), array_key_exists('price', $product));
        `, {
          notes: [
            [11, '`[]` بيضيف في الآخر بـ key = أكبر int + 1.', '`[]` appends with key = highest int + 1.'],
            [13, '`unset` بيشيل العنصر بس مابيعيدش ترقيم الـ keys.', '`unset` removes an element but does not reindex keys.'],
            [16, '`array_is_list` (8.1) بيتأكد إن الـ keys `0..n-1`.', '`array_is_list` (8.1) checks keys are `0..n-1`.'],
            [17, '`isset` بيرجع false لو القيمة null؛ `array_key_exists` بيشوف الـ key بس.', '`isset` returns false for null values; `array_key_exists` checks only the key.'],
          ],
          output: `
            4 Sara
            bool(true)
            bool(false)
            bool(true)
            bool(false)
          `,
        }),
      ]),
      sec('destructuring', t('الـ Destructuring والـ spread', 'Destructuring and spread'), [
        code('php', `
          <?php
          [$first, , $third] = ['Cairo', 'Alexandria', 'Giza'];
          ['name' => $name, 'price' => $price] = ['id' => 7, 'name' => 'Laptop', 'price' => 25000];
          [$a, $b] = [1, 2];
          [$a, $b] = [$b, $a];              // swap

          foreach ([['Mona', 900], ['Ali', 150]] as [$customer, $total]) {
              echo "{$customer}: {$total} ";
          }
          echo PHP_EOL, "{$first} {$third} {$name} {$price} {$a}{$b}", PHP_EOL;

          $defaults = ['currency' => 'EGP', 'perPage' => 20];
          $options = [...$defaults, 'perPage' => 50];      // string keys in spread: 8.1+
          print_r($options);
        `, {
          notes: [
            [2, 'تقدر تسيب مكان فاضي عشان تعدّي عنصر.', 'Leave a slot empty to skip an element.'],
            [3, 'destructuring بالـ keys — زي object destructuring في JS.', 'Keyed destructuring — like object destructuring in JS.'],
            [7, 'destructuring جوه `foreach` مباشرة.', 'Destructuring directly inside `foreach`.'],
            [13, 'الـ key المتكرر: الأخير بيكسب.', 'Duplicate key: the last one wins.'],
          ],
          output: `
            Mona: 900 Ali: 150
            Cairo Giza Laptop 25000 21
            Array
            (
                [currency] => EGP
                [perPage] => 50
            )
          `,
        }),
      ]),
      sec('functional', t('map و filter و reduce و column', 'map, filter, reduce and column'), [
        code('php', `
          <?php
          $orders = [
              ['id' => 1, 'customer' => 'Mona', 'total' => 900, 'status' => 'paid'],
              ['id' => 2, 'customer' => 'Ali',  'total' => 150, 'status' => 'pending'],
              ['id' => 3, 'customer' => 'Sara', 'total' => 2400, 'status' => 'paid'],
          ];

          $paid = array_filter($orders, fn(array $o) => $o['status'] === 'paid');
          $revenue = array_reduce($paid, fn(int $sum, array $o) => $sum + $o['total'], 0);
          $labels = array_map(fn(array $o) => "#{$o['id']} {$o['customer']}", $orders);
          $byId = array_column($orders, null, 'id');
          $totals = array_column($orders, 'total', 'customer');
          $big = array_find($orders, fn(array $o) => $o['total'] > 1000);

          echo $revenue, PHP_EOL;
          print_r(array_keys($paid));
          echo implode(' | ', $labels), PHP_EOL;
          echo $byId[3]['customer'], ' ', json_encode($totals), ' ', $big['customer'], PHP_EOL;
        `, {
          notes: [
            [8, '`array_filter` بيحافظ على الـ keys الأصلية — لاحظ الـ output (0 و 2).', '`array_filter` preserves original keys — note the output (0 and 2).'],
            [9, '`array_reduce` بياخد قيمة ابتدائية في الآخر.', '`array_reduce` takes the initial value last.'],
            [10, 'خلي بالك: `array_map` الـ callback الأول، و `array_filter` الـ array الأول.', 'Watch out: `array_map` takes the callback first, `array_filter` the array first.'],
            [11, '`array_column($rows, null, \'id\')` بيعمل index بالـ id — مفيد جدا لنتايج الـ DB.', '`array_column($rows, null, \'id\')` indexes rows by id — very handy for DB results.'],
            [13, '`array_find` جديدة في PHP 8.4 (ومعاها `array_any` و `array_all`).', '`array_find` is new in PHP 8.4 (along with `array_any` and `array_all`).'],
          ],
          output: `
            3300
            Array
            (
                [0] => 0
                [1] => 2
            )
            #1 Mona | #2 Ali | #3 Sara
            Sara {"Mona":900,"Ali":150,"Sara":2400} Sara
          `,
        }),
        tip(
          "لو عايز list نضيفة بعد `array_filter` (مثلا قبل `json_encode` عشان يطلع JSON array مش object) استخدم `array_values(...)`.",
          'For a clean list after `array_filter` (e.g. before `json_encode`, so it becomes a JSON array rather than an object) wrap it in `array_values(...)`.',
        ),
      ]),
      sec('sorting', t('الـ Sorting والـ searching والـ merging', 'Sorting, searching and merging'), [
        table(
          ['Function', t('بيرتب بـ', 'Sorts by'), t('بيحافظ على الـ keys؟', 'Keeps keys?')],
          ['`sort` / `rsort`', t('القيمة', 'Value'), t('لأ', 'No')],
          ['`asort` / `arsort`', t('القيمة', 'Value'), t('أيوه', 'Yes')],
          ['`ksort` / `krsort`', 'Key', t('أيوه', 'Yes')],
          ['`usort`', t('comparator بتاعك', 'Your comparator'), t('لأ', 'No')],
          ['`uasort` / `uksort`', t('comparator بتاعك', 'Your comparator'), t('أيوه', 'Yes')],
        ),
        code('php', `
          <?php
          $orders = [
              ['customer' => 'Mona', 'total' => 900],
              ['customer' => 'Ali',  'total' => 900],
              ['customer' => 'Sara', 'total' => 2400],
          ];
          usort($orders, fn($a, $b) => [$b['total'], $a['customer']] <=> [$a['total'], $b['customer']]);
          echo implode(',', array_column($orders, 'customer')), PHP_EOL;

          var_dump(in_array('1e1', ['10']), in_array('1e1', ['10'], true));

          $a = [0 => 'x', 1 => 'y'];
          $b = [0 => 'z', 5 => 'w'];
          print_r(array_merge($a, $b));
          print_r($a + $b);
        `, {
          notes: [
            [7, 'sort بأكتر من field: total تنازلي، وبعدين الاسم تصاعدي — بمقارنة arrays بالـ spaceship.', 'Multi-field sort: total descending, then name ascending — by comparing arrays with the spaceship.'],
            [7, 'الـ sort functions بتعدّل الـ array نفسه (by reference) وبترجع `true`.', 'Sort functions modify the array in place (by reference) and return `true`.'],
            [10, '`in_array` من غير `true` بيعمل loose comparison — ابعت `true` دايما.', '`in_array` without `true` compares loosely — always pass `true`.'],
            [14, '`array_merge` بيعيد ترقيم الـ int keys ويضيف.', '`array_merge` renumbers int keys and appends.'],
            [15, '`+` بيحتفظ بالـ keys، والأول بيكسب عند التكرار.', '`+` keeps keys; the left side wins on duplicates.'],
          ],
          output: `
            Sara,Ali,Mona
            bool(true)
            bool(false)
            Array
            (
                [0] => x
                [1] => y
                [2] => z
                [3] => w
            )
            Array
            (
                [0] => x
                [1] => y
                [5] => w
            )
          `,
        }),
        h('Functions تانية هتستخدمها كل يوم', 'Other everyday functions'),
        ul(
          ['`array_keys`, `array_values`, `array_flip`, `array_combine($keys, $values)`', '`array_keys`, `array_values`, `array_flip`, `array_combine($keys, $values)`'],
          ['`array_slice` (pagination في الـ memory)، `array_splice`، `array_chunk` (batches)', '`array_slice` (in-memory pagination), `array_splice`, `array_chunk` (batches)'],
          ['`array_unique`، `array_diff`، `array_intersect_key` (whitelist لـ keys)', '`array_unique`, `array_diff`, `array_intersect_key` (whitelisting keys)'],
          ['`array_search($v, $arr, true)` بيرجع الـ key أو `false` — قارن بـ `!== false`', '`array_search($v, $arr, true)` returns the key or `false` — compare with `!== false`'],
          ['`range(1, 10)`، `array_fill`، `compact`/`extract` (تجنب `extract` مع input)', '`range(1, 10)`, `array_fill`, `compact`/`extract` (never `extract` user input)'],
        ),
        mistake(
          "`if (array_search('Cairo', $cities))` — لو `Cairo` عند index 0 الشرط هيبقى false! قارن بـ `!== false`.",
          "`if (array_search('Cairo', $cities))` — if `Cairo` is at index 0 the condition is false! Compare with `!== false`.",
        ),
        best(
          "للـ داتا اللي ليها شكل ثابت (order، user) استخدم classes أو DTOs بدل associative arrays عشان الـ types والـ autocomplete — هنشوفه في [[php-oop]]. الـ arrays مكانها الـ collections والـ lookup maps.",
          'For data with a fixed shape (an order, a user) use classes or DTOs instead of associative arrays, for types and autocomplete — see [[php-oop]]. Arrays shine as collections and lookup maps.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`array_filter([5, 0, 7])` من غير callback بيرجع إيه؟', 'What does `array_filter([5, 0, 7])` without a callback return?'),
        options: ['[5, 7]', '[0 => 5, 2 => 7]', '[5, 0, 7]', '[0]'],
        answer: 1,
        explanation: t('بيشيل القيم الـ falsy ويحافظ على الـ keys.', 'It removes falsy values and keeps keys.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي sort بيرتب associative array بالقيمة ويحافظ على الـ keys؟', 'Which sort orders an associative array by value and keeps keys?'),
        options: ['sort', 'asort', 'ksort', 'usort'],
        answer: 1,
        explanation: t('الـ `a` = associative.', 'The `a` stands for associative.'),
        difficulty: 'beginner',
      },
      {
        q: t('`[\'a\' => 1] + [\'a\' => 2, \'b\' => 3]` بيدي؟', '`[\'a\' => 1] + [\'a\' => 2, \'b\' => 3]` gives?'),
        options: ["['a' => 2, 'b' => 3]", "['a' => 1, 'b' => 3]", "['a' => 1]", 'Error'],
        answer: 1,
        explanation: t('الـ `+` بيحتفظ بقيمة الطرف الشمال عند تكرار الـ key.', '`+` keeps the left value on duplicate keys.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه بنبعت `true` كـ تالت argument لـ `in_array`؟', 'Why pass `true` as the third argument of `in_array`?'),
        options: [t('أسرع', 'Faster'), t('strict comparison بـ `===`', 'Strict comparison with `===`'), t('case-insensitive', 'Case-insensitive'), t('بيرجع الـ key', 'Returns the key')],
        answer: 1,
        explanation: t('من غيره `\'1e1\'` تساوي `\'10\'`.', 'Without it `\'1e1\'` equals `\'10\'`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('تقرير مبيعات', 'A sales report'),
        difficulty: 'intermediate',
        requirements: [
          t('من array orders (customer, city, total, status) احسب إجمالي المبيعات المدفوعة لكل city', 'From an orders array (customer, city, total, status) compute paid revenue per city'),
          t('رتّب المدن تنازلي حسب الإيراد', 'Sort cities by revenue descending'),
          t('رجّع أعلى 3 مدن بس', 'Return only the top 3 cities'),
        ],
        hints: [t('`array_filter` ← `array_reduce` لـ map ← `arsort` ← `array_slice(..., true)`', '`array_filter` → `array_reduce` into a map → `arsort` → `array_slice(..., true)`')],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

function revenueByCity(array $orders, int $top = 3): array
{
    $paid = array_filter($orders, fn(array $o) => $o['status'] === 'paid');

    $byCity = array_reduce($paid, function (array $acc, array $o): array {
        $acc[$o['city']] = ($acc[$o['city']] ?? 0) + $o['total'];
        return $acc;
    }, []);

    arsort($byCity);
    return array_slice($byCity, 0, $top, preserve_keys: true);
}

print_r(revenueByCity([
    ['customer' => 'Mona', 'city' => 'Cairo', 'total' => 900, 'status' => 'paid'],
    ['customer' => 'Ali', 'city' => 'Giza', 'total' => 150, 'status' => 'pending'],
    ['customer' => 'Sara', 'city' => 'Alexandria', 'total' => 2400, 'status' => 'paid'],
    ['customer' => 'Omar', 'city' => 'Cairo', 'total' => 1700, 'status' => 'paid'],
]));
// Cairo => 2600, Alexandria => 2400`,
        },
        explanation: t(
          'الـ reduce بيبني map من city لمجموع، `arsort` بيرتب تنازلي بالقيمة ويحافظ على أسماء المدن، و `array_slice` مع `preserve_keys` (named argument) بياخد أول 3. في production الحساب ده يتعمل بـ `GROUP BY` في SQL.',
          'Reduce builds a city → sum map, `arsort` orders by value descending keeping city names, and `array_slice` with `preserve_keys` (a named argument) takes the top 3. In production you would do this with SQL `GROUP BY`.',
        ),
      },
    ],
    interview: [
      {
        q: t('الـ array في PHP بيتخزن إزاي داخليا؟', 'How is a PHP array stored internally?'),
        a: t(
          'كـ ordered hash table (HashTable في الـ Zend Engine): hash للـ lookup بـ O(1) في المتوسط + ترتيب الإضافة محفوظ. لو الـ array *packed* (keys int متتالية) PHP بتستخدم شكل أوفر في الـ memory من غير hash. وبيتبعت by value مع copy-on-write، فالنسخ بيحصل بس لما تعدل.',
          'As an ordered hash table (Zend Engine HashTable): hashing for average O(1) lookup with insertion order preserved. Packed arrays (sequential int keys) use a more compact layout without hashing. Arrays are passed by value with copy-on-write, so copying happens only on modification.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('`array_merge` مقابل `+` مقابل spread — إمتى تستخدم كل واحد؟', '`array_merge` vs `+` vs spread — when to use each?'),
        a: t(
          '`array_merge`: لتجميع lists (بيعيد ترقيم الـ int keys) أو دمج configs (الأخير بيكسب في الـ string keys). `+`: لما عايز defaults والطرف الشمال يكسب مع الحفاظ على الـ int keys. الـ spread `[...$a, ...$b]` نفس سلوك `array_merge` ومن 8.1 بيدعم string keys، وأسرع في الـ lists.',
          '`array_merge`: concatenating lists (renumbers int keys) or merging configs (last wins on string keys). `+`: applying defaults where the left side wins and int keys are preserved. Spread `[...$a, ...$b]` behaves like `array_merge`, supports string keys since 8.1, and is faster for lists.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['php-functions', 'php-strings-dates', 'php-oop'],
    realWorld: [
      t('نتايج PDO بـ `FETCH_ASSOC` بترجع list من associative arrays — `array_column` بيعمل منها lookup map.', 'PDO results with `FETCH_ASSOC` are lists of associative arrays — `array_column` turns them into lookup maps.'),
      t('ملفات الـ config في Laravel و Symfony كلها arrays بترجع من `return [...]`.', 'Config files in Laravel and Symfony are arrays returned with `return [...]`.'),
    ],
  },
  // ─────────────────────────────────────────────── php-strings-dates
  {
    id: 'php-strings-dates',
    title: t('الـ Strings والـ Date/Time', 'Strings and Date/Time'),
    summary: t(
      'الـ strings في PHP: quotes و heredoc، الـ functions المهمة، ليه `strlen` بتغلط مع العربي و `mb_*` بتصلح، الـ regex، وبعدين التاريخ والوقت صح بـ `DateTimeImmutable` والـ timezones.',
      'PHP strings: quotes and heredoc, the essential functions, why `strlen` miscounts Arabic and `mb_*` fixes it, regex, then dates and times done right with `DateTimeImmutable` and timezones.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    group: basics,
    prerequisites: ['php-arrays'],
    objectives: [
      t('تستخدم الـ quotes والـ heredoc/nowdoc صح', 'Use quotes and heredoc/nowdoc correctly'),
      t('تتعامل مع النصوص العربي (UTF-8) بـ `mb_*`', 'Handle Arabic (UTF-8) text with `mb_*`'),
      t('تستخدم `sprintf` و `str_contains` و `explode` و `preg_*`', 'Use `sprintf`, `str_contains`, `explode` and `preg_*`'),
      t('تحسب وتنسق التواريخ بـ `DateTimeImmutable` و timezones', 'Compute and format dates with `DateTimeImmutable` and timezones'),
    ],
    sections: [
      sec('literals', t('أشكال كتابة الـ string', 'String literals'), [
        code('php', `
          <?php
          $name = 'Mona';
          $order = ['id' => 42, 'total' => 1250.5];

          echo 'Hi $name\\n', PHP_EOL;                  // literal
          echo "Hi $name, order #{$order['id']}\\n";    // interpolated

          $html = <<<HTML
              <p>Dear {$name},</p>
              <p>Your order #{$order['id']} total is {$order['total']} EGP.</p>
              HTML;
          echo $html, PHP_EOL;

          $sql = <<<'SQL'
              SELECT * FROM orders WHERE total > $min
              SQL;
          echo $sql, PHP_EOL;
        `, {
          notes: [
            [5, 'جوه `\'` مفيش interpolation ولا escape sequences غير `\\\'` و `\\\\`.', 'Inside `\'` there is no interpolation and no escapes except `\\\'` and `\\\\`.'],
            [6, 'استخدم `{$...}` دايما للـ array keys والـ properties — أوضح وأأمن.', 'Always use `{$...}` for array keys and properties — clearer and safer.'],
            [8, 'الـ heredoc زي `"` بس لعدة سطور. الـ indentation قبل الـ closing marker بيتشال (7.3+).', 'Heredoc behaves like `"` across lines. Indentation before the closing marker is stripped (7.3+).'],
            [14, 'الـ nowdoc (`\'SQL\'`) زي `\'`: مفيش interpolation — مناسب للـ SQL templates والكود.', 'Nowdoc (`\'SQL\'`) behaves like `\'`: no interpolation — good for SQL templates and code.'],
          ],
          output: `
            Hi $name\\n
            Hi Mona, order #42
            <p>Dear Mona,</p>
            <p>Your order #42 total is 1250.5 EGP.</p>
            SELECT * FROM orders WHERE total > $min
          `,
        }),
      ]),
      sec('functions', t('أهم الـ string functions', 'Essential string functions'), [
        code('php', `
          <?php
          $email = '  Mona.Ali@Example.COM ';
          $clean = strtolower(trim($email));

          var_dump(str_contains($clean, '@'));
          var_dump(str_starts_with($clean, 'mona'), str_ends_with($clean, '.com'));

          [$user, $domain] = explode('@', $clean, 2);
          echo $user, ' | ', $domain, PHP_EOL;
          echo implode(', ', ['php', 'mysql', 'redis']), PHP_EOL;

          echo sprintf('%05d | %-8s| %.2f | %s', 42, 'EGP', 3.14159, 'ok'), PHP_EOL;
          echo str_replace(['{name}', '{code}'], ['Mona', 'X7'], 'Hi {name}, code {code}'), PHP_EOL;
          echo ucwords('order shipped today'), ' | ', str_pad('7', 3, '0', STR_PAD_LEFT), PHP_EOL;
          echo number_format(1234567.891, 2), ' | ', substr('INV-2026-0042', -4), PHP_EOL;
        `, {
          notes: [
            [5, '`str_contains` و `str_starts_with` و `str_ends_with` من PHP 8.0 — بدل `strpos(...) !== false`.', '`str_contains`, `str_starts_with` and `str_ends_with` arrived in 8.0 — replacing `strpos(...) !== false`.'],
            [8, 'الـ limit `2` بيضمن جزئين بس حتى لو فيه `@` تاني.', 'Limit `2` guarantees two parts even if another `@` appears.'],
            [12, '`%05d` رقم بـ 5 خانات بأصفار، `%-8s` محاذاة شمال، `%.2f` رقمين عشريين.', '`%05d` zero-padded 5 digits, `%-8s` left-aligned, `%.2f` two decimals.'],
            [13, '`str_replace` بياخد arrays — templating بسيط.', '`str_replace` accepts arrays — simple templating.'],
          ],
          output: `
            bool(true)
            bool(true)
            bool(true)
            mona.ali | example.com
            php, mysql, redis
            00042 | EGP     | 3.14 | ok
            Hi Mona, code X7
            Order Shipped Today | 007
            1,234,567.89 | 0042
          `,
        }),
      ]),
      sec('multibyte', t('النصوص العربي و UTF-8', 'Arabic text and UTF-8'), [
        p(
          "الـ string في PHP مجرد **bytes**. الحرف العربي في UTF-8 بياخد 2 bytes، فـ `strlen` و `substr` و `strtoupper` بيشتغلوا على bytes ويبوّظوا العربي. الحل: الـ `mb_*` functions (extension `mbstring`) اللي بتفهم الـ characters.",
          'A PHP string is just **bytes**. An Arabic letter takes 2 bytes in UTF-8, so `strlen`, `substr` and `strtoupper` operate on bytes and mangle Arabic. The fix: the `mb_*` functions (the `mbstring` extension), which understand characters.',
        ),
        code('php', `
          <?php
          $word = 'مرحبا';
          echo strlen($word), ' vs ', mb_strlen($word), PHP_EOL;
          echo substr($word, 0, 3), PHP_EOL;          // broken byte sequence
          echo mb_substr($word, 0, 3), PHP_EOL;
          echo mb_strtoupper('élan'), ' | ', mb_str_pad('٧', 3, '٠', STR_PAD_LEFT), PHP_EOL;
          echo ucfirst('élan'), ' | ', mb_ucfirst('élan'), PHP_EOL;
        `, {
          notes: [
            [3, '5 حروف = 10 bytes.', '5 characters = 10 bytes.'],
            [4, '3 bytes بتقطع حرف في النص فيطلع رمز غلط.', '3 bytes cut a character in half, producing garbage.'],
            [6, '`mb_str_pad` جديدة في PHP 8.3.', '`mb_str_pad` is new in PHP 8.3.'],
            [7, '`mb_ucfirst` جديدة في PHP 8.4.', '`mb_ucfirst` is new in PHP 8.4.'],
          ],
          output: `
            10 vs 5
            م�
            مرح
            ÉLAN | ٠٠٧
            élan | Élan
          `,
        }),
        warn(
          "الـ validation بتاعة طول الاسم (\"أقصى 50 حرف\") لازم تبقى بـ `mb_strlen`، وإلا اسم عربي 26 حرف هيترفض. وتأكد إن الـ DB connection بـ `utf8mb4` (هنشوفها في [[php-pdo]]).",
          'Name-length validation ("max 50 characters") must use `mb_strlen`, or a 26-letter Arabic name gets rejected. Also make sure the DB connection uses `utf8mb4` (see [[php-pdo]]).',
        ),
        h('Regular expressions', 'Regular expressions'),
        code('php', `
          <?php
          $phone = '+20 100 123 4567';
          $digits = preg_replace('/\\D+/', '', $phone);
          var_dump(preg_match('/^20(10|11|12|15)\\d{8}$/', $digits));

          preg_match('/^INV-(?<year>\\d{4})-(?<seq>\\d+)$/', 'INV-2026-0042', $m);
          echo $m['year'], ' ', (int) $m['seq'], PHP_EOL;

          $slug = trim(preg_replace('/[^\\p{L}\\p{N}]+/u', '-', mb_strtolower('Gaming Laptop 15" — عرض')), '-');
          echo $slug, PHP_EOL;
        `, {
          notes: [
            [3, '`\\D` أي حاجة مش رقم — بنشيل المسافات والـ `+`.', '`\\D` is any non-digit — strips spaces and `+`.'],
            [4, 'موبايل مصري: 20 + 10/11/12/15 + 8 أرقام. `preg_match` بيرجع 1 أو 0.', 'Egyptian mobile: 20 + 10/11/12/15 + 8 digits. `preg_match` returns 1 or 0.'],
            [6, 'named groups بتطلع في `$m` بالاسم.', 'Named groups appear in `$m` by name.'],
            [9, 'الـ flag `u` ضروري للـ UTF-8، و `\\p{L}` أي حرف في أي لغة.', 'The `u` flag is required for UTF-8; `\\p{L}` is any letter in any script.'],
          ],
          output: `
            int(1)
            2026 42
            gaming-laptop-15-عرض
          `,
        }),
      ]),
      sec('dates', t('التاريخ والوقت', 'Dates and times'), [
        p(
          "عندك طريقتين: الـ functions القديمة (`time()`، `date()`، `strtotime()`) اللي بتشتغل بـ Unix timestamps، والـ classes (`DateTimeImmutable`، `DateInterval`، `DateTimeZone`). استخدم `DateTimeImmutable`: كل عملية بترجع object جديد بدل ما تعدل الأصلي، فمفيش bugs من نوع \"غيرت التاريخ من غير ما أقصد\".",
          'Two APIs exist: the legacy functions (`time()`, `date()`, `strtotime()`) based on Unix timestamps, and the classes (`DateTimeImmutable`, `DateInterval`, `DateTimeZone`). Use `DateTimeImmutable`: every operation returns a new object instead of mutating, eliminating "I changed the date by accident" bugs.',
        ),
        code('php', `
          <?php
          date_default_timezone_set('UTC');

          $cairo = new DateTimeZone('Africa/Cairo');
          $orderedAt = new DateTimeImmutable('2026-11-30 21:30:00', $cairo);
          $deliverBy = $orderedAt->modify('+3 weekdays')->setTime(18, 0);

          echo $orderedAt->format('Y-m-d H:i T'), PHP_EOL;
          echo $deliverBy->format('l, d M Y H:i'), PHP_EOL;
          echo $orderedAt->setTimezone(new DateTimeZone('UTC'))->format(DATE_ATOM), PHP_EOL;

          $diff = $orderedAt->diff($deliverBy);
          echo $diff->days, ' days, ', $diff->h, ' hours', PHP_EOL;

          $trialEnds = $orderedAt->add(new DateInterval('P14D'));
          var_dump($trialEnds > $orderedAt);

          $parsed = DateTimeImmutable::createFromFormat('d/m/Y', '15/01/2027', $cairo);
          echo $parsed ? $parsed->format('Y-m-d') : 'invalid', PHP_EOL;
          echo time(), ' ', date('Y'), PHP_EOL;
        `, {
          notes: [
            [2, 'خلي الـ default UTC (أو في `php.ini`)، وحوّل للـ timezone المحلي عند العرض بس.', 'Keep the default at UTC (or set it in `php.ini`) and convert to local time only for display.'],
            [6, '`modify` بيفهم عبارات زي `+3 weekdays`، `first day of next month`.', '`modify` understands phrases like `+3 weekdays`, `first day of next month`.'],
            [10, '`DATE_ATOM` (ISO 8601) هو الشكل الصح في JSON APIs.', '`DATE_ATOM` (ISO 8601) is the right format for JSON APIs.'],
            [15, 'الـ ISO 8601 duration: `P14D` = 14 يوم، `PT2H` = ساعتين.', 'ISO 8601 durations: `P14D` = 14 days, `PT2H` = 2 hours.'],
            [16, 'الـ DateTime objects بتتقارن بـ `<` و `>` مباشرة.', 'DateTime objects compare directly with `<` and `>`.'],
            [18, '`createFromFormat` للـ input بشكل معروف؛ بيرجع `false` لو فشل.', '`createFromFormat` parses known input formats; returns `false` on failure.'],
          ],
          output: `
            2026-11-30 21:30 EET
            Thursday, 03 Dec 2026 18:00
            2026-11-30T19:30:00+00:00
            2 days, 20 hours
            bool(true)
            2027-01-15
            1796066000 2026
          `,
        }),
        table(
          [t('الحرف في format', 'Format char'), t('المعنى', 'Meaning'), t('مثال', 'Example')],
          ['`Y` / `y`', t('سنة 4 / 2 رقم', '4 / 2-digit year'), '2026 / 26'],
          ['`m` / `n` / `M` / `F`', t('الشهر', 'Month'), '01 / 1 / Jan / January'],
          ['`d` / `j` / `D` / `l`', t('اليوم', 'Day'), '05 / 5 / Thu / Thursday'],
          ['`H` / `h` / `i` / `s` / `A`', t('الوقت', 'Time'), '18 / 06 / 30 / 00 / PM'],
          ['`U` / `T` / `P`', t('timestamp، اسم الـ zone، الـ offset', 'Timestamp, zone abbreviation, offset'), '1796066000 / EET / +02:00'],
        ),
        mistake(
          "إنك تخزن الأوقات بالتوقيت المحلي في الـ DB من غير timezone. مع التوقيت الصيفي (اللي مصر رجعتله) هيبقى عندك ساعة متكررة أو ناقصة. خزّن UTC (`TIMESTAMP` أو `DATETIME` بـ UTC) وحوّل عند العرض.",
          'Storing local times in the DB without a timezone. With daylight saving time (which Egypt reinstated) you get a duplicated or missing hour. Store UTC (`TIMESTAMP`, or `DATETIME` in UTC) and convert for display.',
        ),
        best(
          "استخدم `DateTimeImmutable` في الكود بتاعك، و `Carbon` (`CarbonImmutable`) لو في Laravel. وخلي \"الوقت الحالي\" dependency (clock) عشان الـ tests تقدر تثبته — PSR-20 بيعرّف `ClockInterface` لده.",
          'Use `DateTimeImmutable` in your code, and `Carbon` (`CarbonImmutable`) in Laravel. Make "now" a dependency (a clock) so tests can freeze it — PSR-20 defines `ClockInterface` for this.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`strlen(\'مصر\')` بترجع كام؟', 'What does `strlen()` return for a three-letter Arabic word?'),
        options: ['3', '6', '9', '0'],
        answer: 1,
        explanation: t('كل حرف عربي 2 bytes في UTF-8. `mb_strlen` هترجع 3.', 'Each Arabic letter is 2 bytes in UTF-8. `mb_strlen` returns 3.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحد مفيهوش interpolation؟', 'Which one does NOT interpolate?'),
        options: ['"..."', 'heredoc', 'nowdoc', t('`"..."` و heredoc', '`"..."` and heredoc')],
        answer: 2,
        explanation: t('الـ nowdoc زي الـ single quotes.', 'Nowdoc behaves like single quotes.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `DateTimeImmutable` أحسن من `DateTime`؟', 'Why prefer `DateTimeImmutable` over `DateTime`?'),
        options: [
          t('أسرع', 'Faster'),
          t('`modify` و `add` بيرجعوا object جديد ومابيغيروش الأصلي', '`modify` and `add` return a new object without mutating the original'),
          t('بيدعم timezones', 'It supports timezones'),
          t('بيخزن milliseconds', 'It stores milliseconds'),
        ],
        answer: 1,
        explanation: t('الـ mutation المخفية مصدر bugs مشهور مع `DateTime`.', 'Hidden mutation is a notorious bug source with `DateTime`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ flag `u` في `preg_*` بيعمل إيه؟', 'What does the `u` flag do in `preg_*`?'),
        options: [t('ungreedy', 'Ungreedy'), t('بيعامل الـ pattern والـ subject كـ UTF-8', 'Treats pattern and subject as UTF-8'), t('uppercase', 'Uppercase'), t('unique', 'Unique')],
        answer: 1,
        explanation: t('من غيره `\\p{L}` والحروف العربي مش هتشتغل صح.', 'Without it `\\p{L}` and Arabic letters will not work correctly.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Slug و excerpt', 'Slug and excerpt'),
        difficulty: 'intermediate',
        requirements: [
          t('`slugify(string $title): string` تدعم العربي والإنجليزي وتشيل الرموز', '`slugify(string $title): string` supporting Arabic and English and stripping symbols'),
          t('`excerpt(string $text, int $max): string` تقطع على أقرب كلمة وتضيف `…` من غير ما تكسر حرف عربي', '`excerpt(string $text, int $max): string` cutting at the nearest word boundary with `…`, never breaking an Arabic letter'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

function slugify(string $title): string
{
    $s = mb_strtolower(trim($title));
    $s = preg_replace('/[^\\p{L}\\p{N}]+/u', '-', $s);
    return trim($s, '-');
}

function excerpt(string $text, int $max): string
{
    $text = trim(preg_replace('/\\s+/u', ' ', $text));
    if (mb_strlen($text) <= $max) {
        return $text;
    }
    $cut = mb_substr($text, 0, $max);
    $lastSpace = mb_strrpos($cut, ' ');
    if ($lastSpace !== false) {
        $cut = mb_substr($cut, 0, $lastSpace);
    }
    return rtrim($cut, " ,.،") . '…';
}

echo slugify('أفضل لابتوب 2026 — Review!'), PHP_EOL; // أفضل-لابتوب-2026-review
echo excerpt('ده نص طويل عن أحسن لابتوبات السنة دي للمبرمجين', 20);`,
        },
        explanation: t(
          'كل العمليات بـ `mb_*` والـ regex بـ `u`، فالحروف العربي مابتتقطعش. الـ excerpt بيدور على آخر مسافة جوه الحد عشان مايقطعش كلمة.',
          'All operations use `mb_*` and regexes use `u`, so Arabic letters are never split. The excerpt finds the last space within the limit to avoid cutting a word.',
        ),
      },
    ],
    interview: [
      {
        q: t('إزاي تخزن وتعرض الأوقات في تطبيق ليه مستخدمين في مصر والسعودية ولندن؟', 'How do you store and display times for users in Egypt, Saudi Arabia and London?'),
        a: t(
          'خزّن كل حاجة UTC في الـ DB (وخلي الـ PHP default timezone و الـ DB session UTC). خزّن timezone كل user (`Africa/Cairo`، `Asia/Riyadh`، `Europe/London` — IANA names مش offsets عشان التوقيت الصيفي). عند العرض حوّل بـ `setTimezone`. في الـ API رجّع ISO 8601 بـ offset وسيب الـ frontend يعرض.',
          'Store everything in UTC (with PHP\'s default timezone and the DB session in UTC). Store each user\'s timezone as an IANA name (`Africa/Cairo`, `Asia/Riyadh`, `Europe/London`, not offsets, because of DST). Convert with `setTimezone` for display. In APIs return ISO 8601 with offset and let the frontend render.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('ليه `substr` ممكن يبوّظ نص عربي وإزاي تصلحه؟', 'Why can `substr` corrupt Arabic text, and how do you fix it?'),
        a: t(
          'لأن `substr` بيقطع بالـ bytes، والحرف العربي في UTF-8 2 bytes، فممكن يقطع حرف في النص ويطلع byte sequence مش صالح. استخدم `mb_substr` مع `mbstring.internal_encoding` / default UTF-8، وفي الـ regex استخدم flag `u`.',
          'Because `substr` cuts by bytes and an Arabic letter is 2 bytes in UTF-8, it can split a character and yield an invalid byte sequence. Use `mb_substr` (UTF-8 is the default encoding), and the `u` flag in regexes.',
        ),
        level: 'junior',
        kind: 'debugging',
      },
    ],
    related: ['php-arrays', 'php-errors-exceptions', 'php-pdo'],
    realWorld: [
      t('الـ slugs العربي في URLs المتاجر (`/products/لابتوب-لينوفو`) بتتعمل بـ `\\p{L}` و `u`.', 'Arabic slugs in store URLs (e.g. a product named in Arabic) are built with `\\p{L}` and `u`.'),
      t('أنظمة الحجز والـ delivery بتحسب مواعيد التسليم بـ `+N weekdays` مع timezone المدينة.', 'Booking and delivery systems compute deadlines with `+N weekdays` in the city\'s timezone.'),
    ],
  },
  // ─────────────────────────────────────────────── php-errors-exceptions
  {
    id: 'php-errors-exceptions',
    title: t('include/require والـ Errors والـ Exceptions', 'include/require, Errors and Exceptions'),
    summary: t(
      'إزاي تقسم الكود على ملفات بـ `require_once`، الفرق بين الـ errors (warnings، notices) والـ exceptions، الـ hierarchy بتاعة `Throwable`، custom exceptions، و global handler يرجع JSON نضيف.',
      'Splitting code across files with `require_once`, the difference between errors (warnings, notices) and exceptions, the `Throwable` hierarchy, custom exceptions, and a global handler returning clean JSON.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    group: basics,
    prerequisites: ['php-functions'],
    objectives: [
      t('تختار بين `include` و `require` و `_once`', 'Choose between `include`, `require` and the `_once` variants'),
      t('تفهم الـ error levels وإعدادات `display_errors` و `log_errors`', 'Understand error levels and the `display_errors` / `log_errors` settings'),
      t('تستخدم `try/catch/finally` و multi-catch و custom exceptions', 'Use `try/catch/finally`, multi-catch and custom exceptions'),
      t('تعمل global exception handler لـ API', 'Build a global exception handler for an API'),
    ],
    sections: [
      sec('include', t('include مقابل require', 'include vs require'), [
        table(
          [t('الأمر', 'Statement'), t('لو الملف مش موجود', 'If the file is missing'), t('بيتحمل كام مرة', 'Loaded how many times')],
          ['`include`', t('warning ويكمل', 'Warning, continues'), t('كل مرة', 'Every time')],
          ['`include_once`', t('warning ويكمل', 'Warning, continues'), t('مرة واحدة', 'Once')],
          ['`require`', t('fatal error ويقف', 'Fatal error, stops'), t('كل مرة', 'Every time')],
          ['`require_once`', t('fatal error ويقف', 'Fatal error, stops'), t('مرة واحدة', 'Once')],
        ),
        code('php', `
          <?php
          // config.php
          return [
              'db' => ['host' => '127.0.0.1', 'name' => 'shop'],
              'debug' => false,
          ];
        `),
        code('php', `
          <?php
          // index.php
          declare(strict_types=1);

          require_once __DIR__ . '/src/helpers.php';
          $config = require __DIR__ . '/config.php';

          echo $config['db']['name'], PHP_EOL;
          include __DIR__ . '/partials/banner.php';   // optional view fragment
        `, {
          notes: [
            [5, 'الـ helpers (functions) بـ `require_once` عشان تعريفها مرتين = fatal error.', 'Helpers (functions) via `require_once`, since redeclaring them is fatal.'],
            [6, 'ملف بيعمل `return` قيمة — نفس طريقة ملفات الـ config في Laravel.', 'A file that `return`s a value — exactly how Laravel config files work.'],
            [6, 'استخدم `__DIR__` دايما عشان الـ path مايعتمدش على الـ working directory.', 'Always use `__DIR__` so the path does not depend on the working directory.'],
            [9, '`include` لحاجة اختيارية مش critical.', '`include` for something optional and non-critical.'],
          ],
          output: 'shop',
        }),
        info(
          "في المشاريع الحديثة نادرا ما بتكتب `require` بإيدك للـ classes: Composer autoloader بيحمّل أي class أول ما تستخدمه (PSR-4). هنشوفه في [[php-composer-psr]].",
          'In modern projects you rarely `require` classes by hand: the Composer autoloader loads any class on first use (PSR-4). See [[php-composer-psr]].',
        ),
        warn(
          "عمرك ما تعمل `include $_GET['page'] . '.php'`. ده Local/Remote File Inclusion: الـ attacker يقرا `/etc/passwd` أو ينفذ كود. استخدم whitelist (`match`) للصفحات.",
          "Never `include $_GET['page'] . '.php'`. That is Local/Remote File Inclusion: an attacker reads `/etc/passwd` or executes code. Use a whitelist (`match`) of pages.",
        ),
      ]),
      sec('errors', t('الـ Errors التقليدية', 'Traditional errors'), [
        p(
          "PHP عندها نظامين بسبب التاريخ: **errors** قديمة (E_WARNING، E_NOTICE، E_DEPRECATED) بتطلع رسالة وتكمل، و **exceptions** بتوقف الـ flow لحد ما حد يعملها catch. من PHP 7 أغلب الـ fatal errors بقت `Error` exceptions تقدر تمسكها، ومن PHP 8 حاجات كتير اتحولت من warning لـ `TypeError` أو `ValueError`.",
          'For historical reasons PHP has two systems: legacy **errors** (E_WARNING, E_NOTICE, E_DEPRECATED) that print a message and continue, and **exceptions** that stop the flow until caught. Since PHP 7 most fatal errors are catchable `Error` exceptions, and PHP 8 turned many warnings into `TypeError` or `ValueError`.',
        ),
        code('php', `
          <?php
          echo $undefinedVar;                 // Warning: Undefined variable (PHP 8)
          $arr = [];
          echo $arr['missing'];               // Warning: Undefined array key
          echo intdiv(1, 0);                  // DivisionByZeroError (exception)
        `, {
          output: `
            Warning: Undefined variable $undefinedVar in /app/x.php on line 2
            Warning: Undefined array key "missing" in /app/x.php on line 4
            PHP Fatal error:  Uncaught DivisionByZeroError: Division by zero
          `,
        }),
        code('ini', `
          ; development
          error_reporting = E_ALL
          display_errors = On

          ; production
          error_reporting = E_ALL
          display_errors = Off
          log_errors = On
          error_log = /var/log/php/app-error.log
        `, {
          notes: [
            [7, 'في production عمرك ما تعرض errors للمستخدم: بتكشف paths و queries.', 'Never display errors to users in production: they leak paths and queries.'],
            [8, 'بس لازم تتسجل عشان تعرف إيه اللي بيحصل.', 'But they must be logged so you know what is happening.'],
          ],
        }),
        code('php', `
          <?php
          // turn every warning/notice into an exception
          set_error_handler(function (int $severity, string $message, string $file, int $line): bool {
              if (!(error_reporting() & $severity)) {
                  return false;               // respect @ and error_reporting
              }
              throw new ErrorException($message, 0, $severity, $file, $line);
          });
        `, {
          notes: [[7, 'كده أي warning بقى exception — مفيش حاجة بتعدي بهدوء. Laravel و Symfony بيعملوا ده.', 'Now any warning becomes an exception — nothing slips by silently. Laravel and Symfony do this.']],
        }),
      ]),
      sec('exceptions', t('الـ Exceptions', 'Exceptions'), [
        diagram(`
          classDiagram
            class Throwable {
              <<interface>>
            }
            Throwable <|.. Error
            Throwable <|.. Exception
            Error <|-- TypeError
            Error <|-- ValueError
            Error <|-- ArithmeticError
            ArithmeticError <|-- DivisionByZeroError
            Exception <|-- ErrorException
            Exception <|-- RuntimeException
            Exception <|-- LogicException
            Exception <|-- JsonException
            Exception <|-- PDOException
            RuntimeException <|-- OrderException
            LogicException <|-- InvalidArgumentException
        `, t('شجرة الـ Throwable: `Error` لمشاكل الكود، و `Exception` للحالات المتوقعة', 'The Throwable tree: `Error` for programming bugs, `Exception` for expected conditions')),
        code('php', `
          <?php
          declare(strict_types=1);

          final class InsufficientStockException extends RuntimeException
          {
              public function __construct(
                  public readonly string $sku,
                  public readonly int $requested,
                  public readonly int $available,
              ) {
                  parent::__construct("Only {$available} of {$sku} left, {$requested} requested");
              }
          }

          function reserve(string $sku, int $qty, array &$stock): void
          {
              if ($qty <= 0) {
                  throw new InvalidArgumentException('Quantity must be positive');
              }
              $available = $stock[$sku] ?? 0;
              if ($qty > $available) {
                  throw new InsufficientStockException($sku, $qty, $available);
              }
              $stock[$sku] -= $qty;
          }

          $stock = ['LAP-15' => 2];
          try {
              reserve('LAP-15', 5, $stock);
          } catch (InsufficientStockException $e) {
              echo "Sorry: {$e->getMessage()} (offer {$e->available})", PHP_EOL;
          } catch (InvalidArgumentException | TypeError $e) {
              echo 'Bad input: ', $e->getMessage(), PHP_EOL;
          } finally {
              echo 'Stock now: ', json_encode($stock), PHP_EOL;
          }
        `, {
          notes: [
            [4, 'custom exception بيحمل data مفيدة للي هيعمل catch — مش رسالة بس.', 'A custom exception carries useful data for the catcher — not just a message.'],
            [18, '`InvalidArgumentException` لـ input غلط من الـ caller (LogicException).', '`InvalidArgumentException` for bad input from the caller (a LogicException).'],
            [30, 'رتّب الـ catch من الأخص للأعم.', 'Order catch blocks from most specific to most general.'],
            [32, 'multi-catch بـ `|` (7.1+).', 'Multi-catch with `|` (7.1+).'],
            [34, '`finally` بيتنفذ في كل الحالات — مكان قفل الملفات أو الـ locks.', '`finally` runs in every case — the place to release files or locks.'],
          ],
          output: `
            Sorry: Only 2 of LAP-15 left, 5 requested (offer 2)
            Stock now: {"LAP-15":2}
          `,
        }),
        code('php', `
          <?php
          try {
              $data = json_decode('{bad json', true, flags: JSON_THROW_ON_ERROR);
          } catch (JsonException $e) {
              throw new RuntimeException('Invalid payload', previous: $e);
          }
        `, {
          notes: [
            [3, '`JSON_THROW_ON_ERROR` بيرمي بدل ما يرجع `null` بهدوء.', '`JSON_THROW_ON_ERROR` throws instead of silently returning `null`.'],
            [5, '`previous` بيحافظ على السبب الأصلي (exception chaining) — مهم للـ logs.', '`previous` keeps the original cause (exception chaining) — vital for logs.'],
          ],
        }),
      ]),
      sec('global', t('Global handler لـ API', 'A global handler for an API'), [
        code('php', `
          <?php
          // bootstrap.php
          set_exception_handler(function (Throwable $e): void {
              $status = match (true) {
                  $e instanceof InvalidArgumentException => 400,
                  $e instanceof DomainException => 422,
                  default => 500,
              };

              error_log(sprintf('[%s] %s in %s:%d', $e::class, $e->getMessage(), $e->getFile(), $e->getLine()));

              http_response_code($status);
              header('Content-Type: application/json');
              echo json_encode([
                  'error' => $status === 500 ? 'Internal server error' : $e->getMessage(),
              ]);
          });
        `, {
          notes: [
            [3, 'أي exception مش متمسك بيوصل هنا قبل ما الـ script يموت.', 'Any uncaught exception lands here before the script dies.'],
            [10, 'بنسجل التفاصيل كلها في الـ log...', 'We log every detail...'],
            [15, '...بس بنرجع للـ client رسالة عامة في الـ 500.', '...but return a generic message to the client on 500.'],
          ],
        }),
        mistake(
          "الـ catch الفاضي `catch (Exception $e) {}` — بيبلع المشكلة ومحدش هيعرف ليه الداتا غلط. لو مش هتعمل حاجة مفيدة، سيبها تطلع للـ global handler.",
          'The empty `catch (Exception $e) {}` — it swallows the problem and nobody learns why data is wrong. If you cannot do something useful, let it bubble to the global handler.',
        ),
        mistake(
          "استخدام الـ `@` operator (`@file_get_contents(...)`) لإخفاء warnings. بيخبي الأخطاء وبيبطّأ. اتشيك على القيمة الراجعة أو حوّل الـ errors لـ exceptions.",
          'Using the `@` operator (`@file_get_contents(...)`) to hide warnings. It hides failures and is slow. Check the return value or convert errors to exceptions.',
        ),
        best(
          "Exceptions للحالات الاستثنائية مش للـ flow العادي. اعمل hierarchy صغيرة للـ domain بتاعك (`OrderException` ← `InsufficientStockException`)، ارمي بدري، اعمل catch متأخر (في الـ boundary: controller أو global handler).",
          'Exceptions are for exceptional cases, not normal flow. Build a small domain hierarchy (`OrderException` → `InsufficientStockException`), throw early, catch late (at the boundary: controller or global handler).',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الفرق الأساسي بين `include` و `require`؟', 'The key difference between `include` and `require`?'),
        options: [
          t('`require` أسرع', '`require` is faster'),
          t('لو الملف مش موجود `require` بيوقف بـ fatal error و `include` بيدي warning', 'On a missing file `require` stops with a fatal error, `include` emits a warning'),
          t('`include` بيحمل مرة واحدة', '`include` loads once'),
          t('مفيش فرق', 'No difference'),
        ],
        answer: 1,
        explanation: t('استخدم `require` لأي حاجة الـ app مايقدرش يشتغل من غيرها.', 'Use `require` for anything the app cannot run without.'),
        difficulty: 'beginner',
      },
      {
        q: t('`TypeError` بيورث من مين؟', 'What does `TypeError` extend?'),
        options: ['Exception', 'Error', 'RuntimeException', 'ErrorException'],
        answer: 1,
        explanation: t('`catch (Exception $e)` مش هيمسكه؛ محتاج `Error` أو `Throwable`.', '`catch (Exception $e)` will not catch it; you need `Error` or `Throwable`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`finally` بيتنفذ إمتى؟', 'When does `finally` run?'),
        options: [t('لو مفيش exception بس', 'Only without an exception'), t('لو فيه exception بس', 'Only with an exception'), t('دايما', 'Always'), t('لو فيه return', 'Only with a return')],
        answer: 2,
        explanation: t('حتى لو الـ try عمل `return`.', 'Even if the try block returns.'),
        difficulty: 'beginner',
      },
      {
        q: t('`display_errors` في production المفروض تبقى؟', 'What should `display_errors` be in production?'),
        options: ['On', 'Off', 'stderr', t('مش فارقة', 'Irrelevant')],
        answer: 1,
        explanation: t('Off مع `log_errors = On`.', 'Off, with `log_errors = On`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Safe JSON config loader', 'A safe JSON config loader'),
        difficulty: 'intermediate',
        requirements: [
          t('`loadConfig(string $path): array` بتقرا ملف JSON', '`loadConfig(string $path): array` reads a JSON file'),
          t('ترمي `ConfigException` (custom) لو الملف مش موجود أو الـ JSON غلط أو ناقص key `db`', 'Throws a custom `ConfigException` if the file is missing, the JSON is invalid, or the `db` key is absent'),
          t('تحافظ على الـ exception الأصلي كـ `previous`', 'Keeps the original exception as `previous`'),
        ],
        solution: {
          lang: 'php',
          code: `<?php
declare(strict_types=1);

final class ConfigException extends RuntimeException {}

function loadConfig(string $path): array
{
    if (!is_file($path) || !is_readable($path)) {
        throw new ConfigException("Config file not readable: {$path}");
    }

    try {
        $data = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $e) {
        throw new ConfigException("Invalid JSON in {$path}", previous: $e);
    }

    if (!is_array($data) || !isset($data['db'])) {
        throw new ConfigException("Missing 'db' section in {$path}");
    }
    return $data;
}

try {
    $config = loadConfig(__DIR__ . '/config.json');
} catch (ConfigException $e) {
    error_log($e->getMessage() . ' <- ' . $e->getPrevious()?->getMessage());
    exit(1);
}`,
        },
        explanation: t(
          'بنشيك الحالات المتوقعة قبل ما نقرا، وبنحوّل الـ `JsonException` الخاص بالمكتبة لـ exception بتاع الـ domain بتاعنا مع الحفاظ على السبب. اللي بينادي بيمسك نوع واحد بس.',
          'We check expected conditions before reading and translate the library\'s `JsonException` into our domain exception while keeping the cause. The caller catches a single type.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `Error` و `Exception` في PHP 7+؟', 'What is the difference between `Error` and `Exception` in PHP 7+?'),
        a: t(
          'الاتنين بيطبقوا `Throwable`. `Error` بيمثل مشاكل في الكود نفسه (TypeError، ArgumentCountError، DivisionByZeroError، استدعاء method مش موجودة) — غالبا bug لازم يتصلح. `Exception` للحالات المتوقعة اللي ممكن تتعالج (ملف مش موجود، DB واقعة، input غلط). `catch (Exception)` مابيمسكش `Error`؛ الـ global handler بيمسك `Throwable`.',
          'Both implement `Throwable`. `Error` represents problems in the code itself (TypeError, ArgumentCountError, DivisionByZeroError, calling an undefined method) — usually a bug to fix. `Exception` is for expected, recoverable conditions (missing file, DB down, bad input). `catch (Exception)` does not catch `Error`; a global handler catches `Throwable`.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('API بيرجع أحيانا HTML بتاع PHP warning جوه الـ JSON. إيه السبب وإزاي تمنعه؟', 'An API sometimes returns a PHP warning\'s HTML inside its JSON. Why, and how do you prevent it?'),
        a: t(
          '`display_errors = On` في السيرفر، فأي warning (زي undefined array key) بيتطبع في الـ output قبل الـ JSON. الحل: `display_errors = Off` و `log_errors = On` في production، وتحويل الـ warnings لـ exceptions بـ `set_error_handler` عشان الـ global handler يرجع JSON error سليم، وتصليح الـ warning نفسه.',
          '`display_errors = On` on the server, so any warning (e.g. an undefined array key) is printed into the output before the JSON. Fix: `display_errors = Off` and `log_errors = On` in production, convert warnings to exceptions with `set_error_handler` so the global handler returns proper JSON errors, and fix the warning itself.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['php-functions', 'php-composer-psr', 'php-rest-api'],
    realWorld: [
      t('Laravel بيحول كل الـ errors لـ exceptions ويوديها لـ `Handler` واحد بيرجع JSON أو صفحة حسب الـ request.', 'Laravel converts all errors to exceptions and routes them to a single handler that returns JSON or a page depending on the request.'),
      t('Sentry و Bugsnag بيتوصلوا بـ `set_exception_handler` عشان يجمعوا الـ exceptions مع الـ stack traces.', 'Sentry and Bugsnag hook `set_exception_handler` to collect exceptions with stack traces.'),
    ],
  },
];

export default lessons;
