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
];

export default lessons;
