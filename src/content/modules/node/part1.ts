import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── node-intro
  {
    id: 'node-intro',
    title: t('يعني إيه Node.js؟', 'What is Node.js?'),
    summary: t(
      'Node.js هو runtime بيشغل JavaScript برّه المتصفح باستخدام V8 و libuv — هنفهم هو إيه، اتعمل ليه، وتشغله إزاي.',
      'Node.js is a runtime that executes JavaScript outside the browser using V8 and libuv — what it is, why it exists and how to run it.',
    ),
    difficulty: 'beginner',
    minutes: 14,
    prerequisites: ['js-basics', 'browser'],
    objectives: [
      t('تفرّق بين JavaScript اللغة و Node.js الـ runtime', 'Distinguish JavaScript the language from Node.js the runtime'),
      t('تعرف الفرق بين بيئة المتصفح وبيئة Node (APIs، globals، الأمان)', 'Know the differences between the browser and Node environments (APIs, globals, security)'),
      t('تسطّب Node بإصدار LTS وتدير الإصدارات بـ nvm أو fnm', 'Install an LTS Node and manage versions with nvm or fnm'),
      t('تشغّل scripts وتستخدم الـ REPL و `--watch`', 'Run scripts and use the REPL and `--watch`'),
    ],
    sections: [
      sec('what', t('Node.js هو إيه بالظبط؟', 'What exactly is Node.js?'), [
        p(
          'بص، JavaScript نفسها مجرد لغة — spec اسمها ECMAScript بتقول إيه هو `Array` و `Promise` و `class`. اللغة لوحدها ماتعرفش تقرا ملف ولا تفتح socket. اللي بيدّيها القدرات دي هو الـ **runtime**. المتصفح runtime بيدّيك `document` و `fetch` و `localStorage`. و **Node.js** runtime تاني بيدّيك `fs` و `http` و `process` و `child_process` — يعني يقدر يكلم الـ OS مباشرة.',
          'JavaScript itself is just a language — a spec called ECMAScript that defines `Array`, `Promise`, `class`. The language alone cannot read a file or open a socket. A **runtime** provides those capabilities. The browser is a runtime that gives you `document`, `fetch`, `localStorage`. **Node.js** is another runtime that gives you `fs`, `http`, `process`, `child_process` — direct access to the operating system.',
        ),
        p(
          'Node اتعمل سنة 2009 على إيد Ryan Dahl. الفكرة كانت: سيرفرات زمان (زي Apache بالـ thread-per-request) بتضيّع memory كتير وهي مستنية الـ I/O. هو أخد V8 (المحرك بتاع Chrome) وحطه مع مكتبة I/O غير متزامنة (اللي بقت libuv)، فطلع سيرفر بـ thread واحد يقدر يخدم آلاف الـ connections في نفس الوقت من غير ما يقف.',
          'Node was created in 2009 by Ryan Dahl. The idea: classic servers (like Apache with thread-per-request) waste lots of memory while waiting on I/O. He combined V8 (Chrome\'s engine) with an asynchronous I/O library (which became libuv), producing a single-threaded server that can serve thousands of concurrent connections without blocking.',
        ),
        diagram(t(`
          flowchart LR
            JS["كود JavaScript بتاعك"] --> V8["V8: بيحوّل JS لـ machine code"]
            JS --> API["Node APIs: fs, http, crypto"]
            API --> UV["libuv: event loop و async I/O"]
            UV --> OS["نظام التشغيل: files, sockets, timers"]
        `, `
          flowchart LR
            JS["Your JavaScript code"] --> V8["V8: compiles JS to machine code"]
            JS --> API["Node APIs: fs, http, crypto"]
            API --> UV["libuv: event loop and async I/O"]
            UV --> OS["Operating system: files, sockets, timers"]
        `), t('Node = V8 + مكتبات C++ و libuv + APIs مكتوبة بـ JavaScript', 'Node = V8 + C++ bindings and libuv + JavaScript APIs')),
      ]),
      sec('browser-vs-node', t('المتصفح vs Node', 'Browser vs Node'), [
        p(
          'نفس اللغة، بس الـ environment مختلف خالص. في المتصفح الكود بتاعك جاي من موقع مش موثوق فيه، فهو محبوس في sandbox. في Node الكود بتاعك بيشتغل بصلاحيات الـ user اللي مشغّله — يقدر يمسح ملفات ويفتح ports. عشان كده الأمان في Node مسؤوليتك انت (شوف [[node-performance-security]]).',
          'Same language, completely different environment. In the browser your code comes from an untrusted site, so it is sandboxed. In Node your code runs with the permissions of the user who launched it — it can delete files and open ports. That is why security in Node is your responsibility (see [[node-performance-security]]).',
        ),
        table(
          [t('الجانب', 'Aspect'), t('المتصفح', 'Browser'), 'Node.js'],
          [t('الـ global object', 'Global object'), '`window` / `globalThis`', '`globalThis` (`global` legacy alias)'],
          [t('الـ DOM', 'DOM'), t('موجود', 'Available'), t('مش موجود', 'Not available')],
          [t('الملفات والـ network', 'Files & network'), t('`fetch` بس، ومحكوم بـ CORS', 'Only `fetch`, governed by CORS'), t('`fs`، `net`، `http`، `fetch` من غير CORS', '`fs`, `net`, `http`, `fetch` with no CORS')],
          [t('الـ modules', 'Modules'), 'ES modules', t('ES modules و CommonJS', 'ES modules and CommonJS')],
          [t('مين بيتحكم في الإصدار', 'Who controls the version'), t('المستخدم (أي متصفح)', 'The user (any browser)'), t('انت (السيرفر بتاعك)', 'You (your server)')],
          [t('الـ event loop', 'Event loop'), t('بتاع المتصفح (HTML spec)', 'Browser\'s (HTML spec)'), t('libuv بـ phases', 'libuv with phases')],
        ),
        p(
          'حاجات كتير بقت مشتركة: `fetch`، `URL`، `AbortController`، `structuredClone`، `TextEncoder`، `crypto.randomUUID()`، `setTimeout` — Node بقى بيطبق Web APIs كتير عشان الكود يبقى portable.',
          'A lot is now shared: `fetch`, `URL`, `AbortController`, `structuredClone`, `TextEncoder`, `crypto.randomUUID()`, `setTimeout` — Node implements many Web APIs so code stays portable.',
        ),
      ]),
      sec('install', t('التسطيب وإدارة الإصدارات', 'Installation and version management'), [
        p(
          'Node بيطلع release كل 6 شهور. الإصدارات **الزوجية** (20، 22، 24) بتبقى **LTS** — بتاخد دعم حوالي 30 شهر. الفردية (23، 25) "Current" قصيرة العمر، للتجربة بس. في الـ production استخدم LTS دايماً.',
          'Node ships a major release every 6 months. **Even** versions (20, 22, 24) become **LTS** — supported for about 30 months. Odd versions (23, 25) are short-lived "Current" releases for experimentation. In production always use LTS.',
        ),
        code('bash', `
          # fnm (Fast Node Manager) — or nvm, same idea
          fnm install --lts        # install the latest LTS
          fnm use 24               # switch this shell to Node 24
          echo "24" > .nvmrc       # pin the version per project
          node -v
          npm -v
        `, {
          notes: [
            [1, 'بلاش تسطّب Node من الـ package manager بتاع الـ OS؛ غالباً قديم ومحتاج sudo.', 'Avoid the OS package manager build; it is often outdated and needs sudo.'],
            [4, 'الـ `.nvmrc` بيخلي كل الفريق والـ CI على نفس الإصدار.', '`.nvmrc` keeps the whole team and CI on the same version.'],
          ],
          output: `
            v24.11.1
            11.6.2
          `,
        }),
        version('Node 22 / 24 LTS', 'Node 22 / 24 LTS'),
        info(
          'في سنة 2026 الـ Active LTS هو Node 24، و Node 22 في Maintenance LTS. Node 20 وصل End-of-Life في أبريل 2026 — لو مشروعك عليه، ابدأ ترقية.',
          'In 2026 the Active LTS is Node 24, with Node 22 in Maintenance LTS. Node 20 reached end-of-life in April 2026 — if your project still uses it, plan an upgrade.',
        ),
      ]),
      sec('running', t('تشغيل الكود: REPL و scripts و --watch', 'Running code: REPL, scripts and --watch'), [
        code('javascript', `
          // hello.js
          const os = require('node:os');

          console.log('Hello from', process.platform, process.version);
          console.log('CPUs:', os.availableParallelism());
          console.log('Args:', process.argv.slice(2));
        `, {
          title: t('أول script', 'First script'),
          notes: [
            [2, 'الـ prefix `node:` بيقول صراحة إن ده built-in module ومش package من npm اسمها `os`.', 'The `node:` prefix states explicitly that this is a built-in module, not an npm package named `os`.'],
            [5, '`availableParallelism()` أدق من `cpus().length` لأنه بيحترم حدود الـ container.', '`availableParallelism()` is more accurate than `cpus().length` because it respects container limits.'],
            [6, '`process.argv[0]` هو مسار node و `[1]` مسار الـ script، فالـ arguments بتاعتك من index 2.', '`process.argv[0]` is the node path and `[1]` the script path, so your arguments start at index 2.'],
          ],
        }),
        code('bash', `
          node hello.js alpha beta
          node --watch hello.js      # restart automatically on file change
          node -e "console.log(2 ** 10)"
          node                       # interactive REPL (.exit to quit)
        `, {
          output: `
            Hello from linux v24.11.1
            CPUs: 8
            Args: [ 'alpha', 'beta' ]
          `,
        }),
        version(
          '`node --watch` بقى stable من Node 22 — مش محتاج `nodemon` في أغلب الحالات. ومن Node 22.18 / 23.6 تقدر تشغل ملفات `.ts` مباشرة (type stripping) طالما بتستخدم TypeScript syntax "erasable" بس.',
          '`node --watch` is stable since Node 22 — you rarely need `nodemon`. Since Node 22.18 / 23.6 you can run `.ts` files directly (type stripping) as long as you only use "erasable" TypeScript syntax.',
        ),
        tip(
          'في الـ REPL جرّب `_` (آخر نتيجة)، `.help`، و `.editor` لكتابة كود متعدد السطور. مفيد جداً تجرب API بسرعة.',
          'In the REPL try `_` (last result), `.help`, and `.editor` for multi-line code. Great for quickly trying an API.',
        ),
      ]),
      sec('when', t('Node مناسب لإيه ومش مناسب لإيه؟', 'What is Node good and bad at?'), [
        ul(
          ['**ممتاز**: APIs و backends كلها I/O (database، HTTP calls، files)، real-time (WebSockets، chat)، BFF/gateways، أدوات CLI، build tools (Vite، ESLint نفسهم Node).', '**Excellent**: I/O-heavy APIs and backends (database, HTTP calls, files), real-time (WebSockets, chat), BFF/gateways, CLI tools, build tooling (Vite and ESLint run on Node).'],
          ['**ميزة الـ full-stack**: نفس اللغة والـ types (مع [[typescript]]) في الـ frontend والـ backend، و npm فيه ملايين الـ packages.', '**Full-stack advantage**: same language and types (with [[typescript]]) on frontend and backend, and npm has millions of packages.'],
          ['**ضعيف**: شغل CPU تقيل متواصل (video encoding، ML training، حسابات ضخمة) على الـ main thread — هيوقف كل الـ requests. الحل [[node-concurrency|worker threads]] أو service بلغة تانية.', '**Weak**: sustained heavy CPU work (video encoding, ML training, huge computations) on the main thread — it stalls every request. The fix is [[node-concurrency|worker threads]] or a service in another language.'],
        ),
        mistake(
          'غلطة شائعة: "Node single-threaded يبقى مايقدرش يعمل حاجتين في نفس الوقت". الصح: الكود بتاعك بيتنفذ على thread واحد، بس الـ I/O بيحصل في الخلفية بالتوازي (OS async APIs + thread pool). هنفهم ده بالتفصيل في [[node-architecture]].',
          'Common mistake: "Node is single-threaded so it cannot do two things at once." Correct: your JavaScript runs on one thread, but I/O happens in the background in parallel (OS async APIs + thread pool). We dig into this in [[node-architecture]].',
        ),
        best(
          'ابدأ أي مشروع جديد بـ LTS حديث، `"type": "module"` في الـ package.json، والـ prefix `node:` في كل الـ imports الـ built-in.',
          'Start any new project on a recent LTS, with `"type": "module"` in package.json and the `node:` prefix on every built-in import.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('مين اللي بيدّي JavaScript القدرة إنها تقرا ملف في Node؟', 'What gives JavaScript the ability to read a file in Node?'),
        options: [t('الـ ECMAScript spec', 'The ECMAScript spec'), t('الـ runtime (Node APIs + libuv)', 'The runtime (Node APIs + libuv)'), t('V8 لوحده', 'V8 alone'), t('npm', 'npm')],
        answer: 1,
        explanation: t('V8 بينفذ اللغة بس؛ الوصول للـ file system جاي من الـ bindings و libuv اللي Node بيوفرهم.', 'V8 only executes the language; file-system access comes from the bindings and libuv that Node provides.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي إصدار مناسب للـ production في 2026؟', 'Which version suits production in 2026?'),
        options: [t('Node 23', 'Node 23'), t('Node 25', 'Node 25'), t('Node 24 LTS', 'Node 24 LTS'), t('Node 18', 'Node 18')],
        answer: 2,
        explanation: t('الإصدارات الزوجية بتبقى LTS؛ 24 هو الـ Active LTS و 18 خلص دعمه.', 'Even versions become LTS; 24 is the Active LTS and 18 is end-of-life.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه الـ global object الموصى بيه في Node وفي المتصفح؟', 'Which global object works in both Node and the browser?'),
        options: [t('`window`', '`window`'), t('`global`', '`global`'), t('`globalThis`', '`globalThis`'), t('`self`', '`self`')],
        answer: 2,
        explanation: t('`globalThis` اتوحد في ES2020 وشغال في كل الـ runtimes.', '`globalThis` was standardized in ES2020 and works in every runtime.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه شغل CPU تقيل على الـ main thread مشكلة في Node؟', 'Why is heavy CPU work on the main thread a problem in Node?'),
        options: [t('عشان V8 بطيء', 'Because V8 is slow'), t('عشان بيوقف الـ event loop فكل الـ requests التانية تستنى', 'Because it blocks the event loop so every other request waits'), t('عشان Node مالوش thread pool', 'Because Node has no thread pool'), t('مش مشكلة', 'It is not a problem')],
        answer: 1,
        explanation: t('كل الـ callbacks بتتنفذ على نفس الـ thread؛ لو مشغول بحساب طويل مفيش حاجة تانية تتنفذ.', 'All callbacks run on the same thread; if it is busy with a long computation nothing else can run.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Script معلومات النظام', 'System info script'),
        difficulty: 'beginner',
        requirements: [
          t('اعمل `info.js` يطبع إصدار Node، الـ platform، عدد الـ CPUs، والـ memory الكلية بالـ GB', 'Create `info.js` that prints the Node version, platform, CPU count and total memory in GB'),
          t('لو اتبعت argument `--json` يطبع النتيجة كـ JSON', 'If the `--json` argument is passed, print the result as JSON'),
          t('شغّله بـ `node --watch`', 'Run it with `node --watch`'),
        ],
        hints: [t('استخدم `os.totalmem()` وقسّم على `1024 ** 3`', 'Use `os.totalmem()` and divide by `1024 ** 3`'), t('`process.argv.includes(\'--json\')`', '`process.argv.includes(\'--json\')`')],
        expected: t('سطور مقروءة، أو object JSON لو فيه `--json`.', 'Readable lines, or a JSON object when `--json` is given.'),
        solution: {
          lang: 'javascript',
          code: `import os from 'node:os';

const info = {
  node: process.version,
  platform: process.platform,
  cpus: os.availableParallelism(),
  memoryGB: +(os.totalmem() / 1024 ** 3).toFixed(1),
};

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(info, null, 2));
} else {
  for (const [key, value] of Object.entries(info)) console.log(key.padEnd(10), value);
}`,
        },
        explanation: t('بنجمع البيانات في object واحد ونقرر طريقة العرض حسب الـ argv — نفس نمط أدوات CLI الحقيقية.', 'We collect the data in one object and choose the output format from argv — the same pattern real CLI tools use.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين JavaScript و Node.js؟', 'What is the difference between JavaScript and Node.js?'),
        a: t(
          'JavaScript لغة معرّفة بالـ ECMAScript spec. Node.js runtime بيستخدم V8 عشان ينفذ اللغة، ويضيف APIs للـ OS (fs، net، process) مبنية على libuv للـ async I/O. نفس اللغة، بيئة وقدرات مختلفة عن المتصفح.',
          'JavaScript is a language defined by the ECMAScript spec. Node.js is a runtime that uses V8 to execute the language and adds OS APIs (fs, net, process) built on libuv for async I/O. Same language, different environment and capabilities than the browser.',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('ليه Node مالوش DOM؟', 'Why does Node have no DOM?'), t('اذكر Web APIs موجودة في الاتنين', 'Name Web APIs available in both')],
        mistakes: [t('إنك تقول إن Node لغة أو framework', 'Calling Node a language or a framework')],
      },
      {
        q: t('Node مناسب لأنهي نوع شغل، وامتى تختار حاجة تانية؟', 'What workloads suit Node, and when would you choose something else?'),
        a: t(
          'مناسب للشغل اللي معظمه I/O ومتزامن بكثرة: APIs، real-time، gateways. لو الشغل CPU-bound تقيل ومستمر، إما تستخدم worker threads أو تفصله في service بلغة زي Go/Rust. المعيار: هل الـ request بيقضي وقته مستني I/O ولا بيحسب؟',
          'It suits highly concurrent, I/O-dominated work: APIs, real-time, gateways. For sustained CPU-bound work, either use worker threads or split it into a service in a language like Go/Rust. The criterion: does a request spend its time waiting on I/O or computing?',
        ),
        level: 'junior',
        kind: 'scenario',
        followUps: [t('إزاي تكتشف إن الـ event loop متعطل؟', 'How do you detect a blocked event loop?')],
      },
    ],
    related: ['node-architecture', 'node-event-loop', 'browser', 'backend-basics'],
    realWorld: [
      t('Netflix و PayPal و LinkedIn استخدموا Node في طبقة الـ API/BFF بسبب الـ concurrency العالي وسرعة التطوير.', 'Netflix, PayPal and LinkedIn used Node for their API/BFF layer for its high concurrency and development speed.'),
      t('كل أدوات الـ frontend (Vite، webpack، ESLint، Prettier، Angular CLI) شغالة على Node.', 'All frontend tooling (Vite, webpack, ESLint, Prettier, Angular CLI) runs on Node.'),
    ],
  },

  // ─────────────────────────────────────────────── node-architecture
  {
    id: 'node-architecture',
    title: t('معمارية Node: V8 و libuv و الـ Thread Pool', 'Node Architecture: V8, libuv and the Thread Pool'),
    summary: t(
      'إزاي thread واحد بيخدم آلاف الـ connections: V8 بينفذ، libuv بيدير الـ I/O، والـ thread pool بيشيل الشغل التقيل.',
      'How one thread serves thousands of connections: V8 executes, libuv manages I/O and the thread pool takes the blocking work.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['node-intro'],
    objectives: [
      t('ترسم معمارية Node وتشرح دور كل طبقة', 'Draw Node\'s architecture and explain each layer'),
      t('تفهم يعني إيه non-blocking I/O وليه Node "single-threaded" بس مش بالظبط', 'Understand non-blocking I/O and why Node is "single-threaded" but not exactly'),
      t('تعرف أنهي عمليات بتروح الـ thread pool وأنهي بتستخدم الـ OS مباشرة', 'Know which operations use the thread pool and which use the OS directly'),
      t('تعرف تضبط `UV_THREADPOOL_SIZE` وامتى', 'Know when and how to tune `UV_THREADPOOL_SIZE`'),
    ],
    sections: [
      sec('layers', t('الطبقات', 'The layers'), [
        p(
          'تخيل مطعم فيه **كاشير واحد** شاطر جداً (ده الـ main thread اللي بيشغل الـ JavaScript). الكاشير مابيطبخش؛ بياخد الأوردر ويديه للمطبخ ويكمل مع الزبون اللي بعده. لما الأكل يجهز، المطبخ ينادي، والكاشير يسلم الأوردر. المطبخ هنا هو libuv والـ OS. ده بالظبط سر Node.',
          'Picture a restaurant with **one very fast cashier** (the main thread running JavaScript). The cashier does not cook; they take the order, pass it to the kitchen, and move on to the next customer. When food is ready the kitchen calls out and the cashier hands it over. The kitchen is libuv and the OS. That is Node\'s secret.',
        ),
        diagram(`
          flowchart TB
            subgraph APP["Your application"]
              JS["JavaScript code"]
            end
            subgraph NODE["Node.js"]
              LIB["Node standard library in JS: fs, http, net, crypto"]
              BIND["C++ bindings"]
              V8["V8 engine: heap, call stack, JIT"]
              UV["libuv"]
            end
            subgraph UVI["libuv internals"]
              LOOP["Event loop"]
              POOL["Thread pool: 4 threads by default"]
              EPOLL["OS async I/O: epoll, kqueue, IOCP"]
            end
            JS --> LIB --> BIND
            JS --> V8
            BIND --> UV
            UV --> LOOP
            LOOP --> POOL
            LOOP --> EPOLL
            POOL -- "fs, dns.lookup, crypto, zlib" --> OSF["Disk and CPU work"]
            EPOLL -- "TCP, UDP, pipes" --> NET["Network sockets"]
        `, t('معمارية Node.js: V8 + bindings + libuv (event loop + thread pool + OS async APIs)', 'Node.js architecture: V8 + bindings + libuv (event loop + thread pool + OS async APIs)')),
        table(
          [t('الطبقة', 'Layer'), t('مكتوبة بـ', 'Written in'), t('مسؤوليتها', 'Responsibility')],
          ['V8', 'C++', t('parse و JIT compile للـ JS، الـ heap والـ garbage collection، الـ call stack', 'Parsing and JIT-compiling JS, the heap and garbage collection, the call stack')],
          ['libuv', 'C', t('الـ event loop، الـ thread pool، توحيد async I/O على Linux/macOS/Windows', 'The event loop, the thread pool, unified async I/O across Linux/macOS/Windows')],
          [t('الـ bindings', 'Bindings'), 'C++', t('بتربط functions الـ JS بـ C/C++ (مثلاً `fs.readFile` → `uv_fs_read`)', 'Bridge JS functions to C/C++ (e.g. `fs.readFile` → `uv_fs_read`)')],
          [t('مكتبات تانية', 'Other deps'), 'C/C++', t('llhttp (HTTP parser)، OpenSSL، zlib، c-ares، simdjson', 'llhttp (HTTP parser), OpenSSL, zlib, c-ares, simdjson')],
          [t('الـ standard library', 'Standard library'), 'JavaScript', t('الـ APIs اللي بتستخدمها: `fs`، `http`، `stream`، `events`', 'The APIs you use: `fs`, `http`, `stream`, `events`')],
        ),
      ]),
      sec('non-blocking', t('يعني إيه non-blocking I/O؟', 'What is non-blocking I/O?'), [
        p(
          'في الموديل الـ **blocking**، لما الـ thread يطلب يقرا من الـ database، بيقف ومايعملش أي حاجة لحد ما الرد يرجع. عشان تخدم 1000 user في نفس الوقت محتاج 1000 thread، وكل thread بياخد stack (حوالي 1–8 MB) + context switching.',
          'In the **blocking** model, when a thread asks the database for data it stops doing anything until the reply returns. To serve 1000 users concurrently you need 1000 threads, each with its own stack (around 1–8 MB) plus context-switching overhead.',
        ),
        p(
          'في الـ **non-blocking**، الـ thread بيقول للـ OS "ابعتلي لما الـ socket ده يبقى فيه data" ويكمل. الـ OS بيتابع آلاف الـ sockets بـ system call واحد (`epoll_wait` على Linux). لما حاجة تجهز، libuv بيحط الـ callback بتاعها في الـ queue والـ event loop بينفذه.',
          'In **non-blocking** I/O, the thread tells the OS "notify me when this socket has data" and moves on. The OS monitors thousands of sockets with a single system call (`epoll_wait` on Linux). When something is ready, libuv queues its callback and the event loop runs it.',
        ),
        code('javascript', `
          import { readFileSync } from 'node:fs';
          import { readFile } from 'node:fs/promises';

          console.log('1. start');

          const a = readFileSync('big.txt');            // blocks the ONLY JS thread
          console.log('2. sync read done', a.length);

          readFile('big.txt').then((b) => {
            console.log('4. async read done', b.length); // runs later
          });

          console.log('3. I keep working while the disk reads');
        `, {
          notes: [
            [6, '`readFileSync` بيوقف الـ main thread لحد ما الملف يتقري — مقبول في startup scripts، كارثة جوه request handler.', '`readFileSync` halts the main thread until the file is read — fine in startup scripts, disastrous inside a request handler.'],
            [9, 'الـ `readFile` بيبعت الشغل لـ thread في الـ pool ويرجع Promise فوراً.', '`readFile` hands the work to a pool thread and returns a Promise immediately.'],
            [13, 'السطر ده بيتنفذ قبل ما القراية الـ async تخلص.', 'This line runs before the async read completes.'],
          ],
          output: `
            1. start
            2. sync read done 10485760
            3. I keep working while the disk reads
            4. async read done 10485760
          `,
        }),
      ]),
      sec('thread-pool', t('الـ Thread Pool: مين بيروح فين؟', 'The thread pool: what goes where?'), [
        p(
          'خلي بالك من التفصيلة دي اللي ناس كتير بتغلط فيها: **مش كل** الـ async في Node بيستخدم الـ thread pool. الـ network I/O بيستخدم الـ OS async APIs مباشرة (مفيش threads خالص). الـ thread pool موجود للحاجات اللي الـ OS مالهاش async API كويس ليها، أو اللي CPU-heavy.',
          'Here is a detail many people get wrong: **not all** async work in Node uses the thread pool. Network I/O uses OS async APIs directly (no threads at all). The thread pool exists for operations without a good OS async API, or that are CPU-heavy.',
        ),
        table(
          [t('العملية', 'Operation'), t('بتتنفذ فين', 'Where it runs')],
          [t('TCP/HTTP sockets، pipes، UDP', 'TCP/HTTP sockets, pipes, UDP'), t('OS async (epoll/kqueue/IOCP) — مفيش thread pool', 'OS async (epoll/kqueue/IOCP) — no thread pool')],
          [t('أغلب `fs.*` (read, write, stat)', 'Most `fs.*` (read, write, stat)'), 'Thread pool'],
          ['`dns.lookup()`', t('Thread pool (بيستخدم `getaddrinfo`)', 'Thread pool (uses `getaddrinfo`)')],
          ['`dns.resolve*()`', t('c-ares على الـ network — مش الـ pool', 'c-ares over the network — not the pool')],
          [t('`crypto.pbkdf2`، `scrypt`، `randomBytes` (async)', '`crypto.pbkdf2`, `scrypt`, `randomBytes` (async)'), 'Thread pool'],
          [t('`zlib` async (gzip)', '`zlib` async (gzip)'), 'Thread pool'],
          [t('timers (`setTimeout`)', 'Timers (`setTimeout`)'), t('الـ event loop نفسه (min-heap)', 'The event loop itself (a min-heap)')],
          [t('كود JS بتاعك (loops، JSON.parse)', 'Your JS code (loops, JSON.parse)'), t('الـ main thread — دايماً', 'The main thread — always')],
        ),
        code('javascript', `
          import { pbkdf2 } from 'node:crypto';

          const start = Date.now();
          for (let i = 1; i <= 6; i++) {
            pbkdf2('secret', 'salt', 300_000, 64, 'sha512', () => {
              console.log(\`hash \${i}: \${Date.now() - start} ms\`);
            });
          }
        `, {
          title: t('تجربة: الـ pool فيه 4 threads بس', 'Experiment: the pool has only 4 threads'),
          notes: [
            [5, 'كل نداء بيروح thread في الـ pool. أول 4 يشتغلوا بالتوازي، و 5 و 6 يستنوا thread يفضى.', 'Each call goes to a pool thread. The first 4 run in parallel; 5 and 6 wait for a free thread.'],
          ],
          output: `
            hash 1: 312 ms
            hash 3: 315 ms
            hash 2: 318 ms
            hash 4: 320 ms
            hash 5: 628 ms
            hash 6: 631 ms
          `,
        }),
        p(
          'لاحظ إن 5 و 6 خدوا ضعف الوقت. لو شغلت نفس الكود بـ `UV_THREADPOOL_SIZE=6 node hash.js` الستة هيخلصوا مع بعض تقريباً (لو عندك cores كفاية). الحد الأقصى 1024.',
          'Notice 5 and 6 took twice as long. Running the same code with `UV_THREADPOOL_SIZE=6 node hash.js` makes all six finish together (given enough cores). The maximum is 1024.',
        ),
        warn(
          'الـ pool مشترك بين كل حاجة: لو عندك hashing كتير بـ bcrypt + قراية ملفات + `dns.lookup` (كل `http.get` لـ hostname بيعمله!)، ممكن الـ requests تستنى في طابور مخفي. ده سبب latency غامضة كتير في الـ production.',
          'The pool is shared by everything: lots of bcrypt hashing + file reads + `dns.lookup` (which every `http.get` to a hostname performs!) can make requests wait in a hidden queue. This causes a lot of mysterious production latency.',
        ),
      ]),
      sec('single-thread', t('"Single-threaded" بالظبط يعني إيه؟', 'What does "single-threaded" really mean?'), [
        ul(
          ['**الـ JavaScript بتاعك** بيتنفذ على thread واحد (الـ main thread) — مفيش race conditions على الـ variables بين callbacks، ومفيش locks.', '**Your JavaScript** runs on one thread (the main thread) — no data races on variables between callbacks, no locks.'],
          ['**الـ process** نفسه فيه threads كتير: الـ thread pool، threads بتاعة V8 للـ GC والـ JIT compilation، و threads للـ inspector.', '**The process** has many threads: the thread pool, V8 threads for GC and JIT compilation, and inspector threads.'],
          ['تقدر تعمل JS threads إضافية بـ [[node-concurrency|worker_threads]]، كل واحد ليه V8 isolate و event loop خاص بيه.', 'You can create extra JS threads with [[node-concurrency|worker_threads]], each with its own V8 isolate and event loop.'],
        ),
        code('bash', `
          node -e "setTimeout(()=>{}, 60000)" &
          ps -o nlwp= -p $!      # number of OS threads in the process
        `, {
          output: '7',
        }),
        info(
          'ده مرتبط باللي اتعلمناه في [[browser]]: المتصفح برضه بيشغل JS على main thread واحد وعنده event loop. الفرق إن Node بيستخدم libuv بـ phases محددة — هنشوفها في [[node-event-loop]].',
          'This connects to what we learned in [[browser]]: the browser also runs JS on one main thread with an event loop. The difference is Node uses libuv with well-defined phases — covered in [[node-event-loop]].',
        ),
      ]),
      sec('compare', t('مقارنة مع موديل thread-per-request', 'Comparison with thread-per-request'), [
        table(
          [t('الجانب', 'Aspect'), t('Node (event loop)', 'Node (event loop)'), t('Thread-per-request (Java servlet قديم، Apache prefork)', 'Thread-per-request (classic Java servlets, Apache prefork)'), t('PHP-FPM', 'PHP-FPM')],
          [t('الـ concurrency', 'Concurrency'), t('آلاف الـ connections على thread واحد', 'Thousands of connections on one thread'), t('connection لكل thread', 'One thread per connection'), t('request لكل worker process', 'One request per worker process')],
          [t('memory لكل connection', 'Memory per connection'), t('صغيرة (KBs)', 'Small (KBs)'), t('كبيرة (stack لكل thread)', 'Large (stack per thread)'), t('كبيرة (process كامل)', 'Large (a whole process)')],
          [t('الـ CPU work', 'CPU work'), t('بيعطّل الكل', 'Blocks everyone'), t('بيعطل الـ thread بتاعه بس', 'Blocks only its thread'), t('بيعطل الـ worker بتاعه بس', 'Blocks only its worker')],
          [t('الـ state', 'State'), t('مشتركة في الـ memory بين الـ requests', 'Shared in memory across requests'), t('مشتركة (محتاج locks)', 'Shared (needs locks)'), t('share-nothing', 'Share-nothing')],
        ),
        p(
          'هنرجع للمقارنة دي في [[php]] لما نشوف ليه PHP بتبدأ كل request من الصفر.',
          'We revisit this comparison in [[php]] when we see why PHP starts every request from scratch.',
        ),
        mistake(
          'إنك تحط `bcrypt.hashSync` أو `JSON.parse` لـ payload حجمه 50MB جوه route — الـ sync API بيشتغل على الـ main thread ويوقف السيرفر كله.',
          'Putting `bcrypt.hashSync` or `JSON.parse` of a 50 MB payload inside a route — sync APIs run on the main thread and freeze the whole server.',
        ),
        best(
          'استخدم الـ async APIs دايماً في مسار الـ request، خلي الـ payloads صغيرة (body size limits)، وراقب الـ event loop lag (`perf_hooks.monitorEventLoopDelay`).',
          'Always use async APIs on the request path, keep payloads small (body size limits), and monitor event-loop lag (`perf_hooks.monitorEventLoopDelay`).',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي عملية من دول **مش** بتستخدم الـ libuv thread pool؟', 'Which of these does **not** use the libuv thread pool?'),
        options: [t('`fs.readFile`', '`fs.readFile`'), t('`crypto.pbkdf2`', '`crypto.pbkdf2`'), t('قراية من TCP socket', 'Reading from a TCP socket'), t('`dns.lookup`', '`dns.lookup`')],
        answer: 2,
        explanation: t('الـ network sockets بتستخدم epoll/kqueue/IOCP مباشرة.', 'Network sockets use epoll/kqueue/IOCP directly.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الحجم الافتراضي للـ thread pool كام؟', 'What is the default thread pool size?'),
        options: [t('1', '1'), t('4', '4'), t('عدد الـ CPU cores', 'The number of CPU cores'), t('128', '128')],
        answer: 1,
        explanation: t('4 افتراضياً، وبيتغير بـ `UV_THREADPOOL_SIZE` لحد 1024.', '4 by default, changeable via `UV_THREADPOOL_SIZE` up to 1024.'),
        difficulty: 'beginner',
      },
      {
        q: t('مين المسؤول عن الـ garbage collection؟', 'Who is responsible for garbage collection?'),
        options: [t('libuv', 'libuv'), t('V8', 'V8'), t('الـ OS', 'The OS'), t('npm', 'npm')],
        answer: 1,
        explanation: t('V8 بيدير الـ heap والـ GC (Orinoco/generational GC).', 'V8 manages the heap and GC (Orinoco generational GC).'),
        difficulty: 'beginner',
      },
      {
        q: t('API بيعمل 100 request لـ `http.get(\'https://api.x.com\')` في نفس اللحظة وبيبان بطء غريب. سبب محتمل؟', 'An API fires 100 concurrent `http.get(\'https://api.x.com\')` calls and shows odd slowness. A likely cause?'),
        options: [t('الـ sockets بتستخدم الـ thread pool', 'Sockets use the thread pool'), t('`dns.lookup` لكل request بيزحم الـ thread pool', 'Each request\'s `dns.lookup` saturates the thread pool'), t('V8 مابيدعمش HTTPS', 'V8 does not support HTTPS'), t('الـ event loop phases', 'Event loop phases')],
        answer: 1,
        explanation: t('حل الـ hostname بـ `getaddrinfo` بيروح الـ pool؛ استخدم keep-alive agent أو DNS caching.', 'Hostname resolution via `getaddrinfo` goes to the pool; use a keep-alive agent or DNS caching.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('قِس تأثير حجم الـ thread pool', 'Measure the thread pool size effect'),
        difficulty: 'intermediate',
        requirements: [
          t('شغّل 8 نداءات `crypto.scrypt` بالتوازي واطبع وقت كل واحد', 'Run 8 parallel `crypto.scrypt` calls and print each one\'s time'),
          t('شغّل الـ script مرة بالـ default ومرة بـ `UV_THREADPOOL_SIZE=8`', 'Run the script once with the default and once with `UV_THREADPOOL_SIZE=8`'),
          t('فسّر النتيجة', 'Explain the result'),
        ],
        hints: [t('`scrypt(password, salt, 64, cb)`', '`scrypt(password, salt, 64, cb)`'), t('الـ env var لازم يتحدد قبل ما الـ pool يتعمل (قبل أول استخدام)', 'The env var must be set before the pool is created (before first use)')],
        expected: t('بالـ default: موجتين (4 ثم 4). بـ 8: موجة واحدة لو عندك ≥ 8 cores.', 'Default: two waves (4 then 4). With 8: a single wave if you have ≥ 8 cores.'),
        solution: {
          lang: 'javascript',
          code: `import { scrypt } from 'node:crypto';

const start = performance.now();
const jobs = Array.from({ length: 8 }, (_, i) =>
  new Promise((resolve) =>
    scrypt('password', 'salt' + i, 64, { N: 2 ** 15, maxmem: 64 * 1024 * 1024 }, () => {
      console.log('job', i, Math.round(performance.now() - start), 'ms');
      resolve();
    }),
  ),
);
await Promise.all(jobs);
// UV_THREADPOOL_SIZE=8 node scrypt.js`,
        },
        explanation: t('كل `scrypt` بياخد thread من الـ pool؛ عدد الـ threads بيحدد كام واحد يشتغل في نفس الوقت.', 'Each `scrypt` occupies one pool thread; the thread count caps how many run simultaneously.'),
      },
    ],
    interview: [
      {
        q: t('لو Node single-threaded، إزاي بيخدم 10,000 connection في نفس الوقت؟', 'If Node is single-threaded, how does it serve 10,000 concurrent connections?'),
        a: t(
          'الـ JS بيتنفذ على thread واحد، بس الـ network I/O non-blocking: libuv بيسجل الـ sockets عند الـ OS (epoll/kqueue) وبيستنى events. الـ thread مابيستناش أي connection؛ بينفذ callbacks قصيرة لما الـ data توصل. الشغل اللي مالوش async OS API (fs، dns.lookup، crypto) بيروح thread pool. طول ما كل callback قصير، thread واحد يكفي.',
          'JS runs on one thread, but network I/O is non-blocking: libuv registers sockets with the OS (epoll/kqueue) and waits for events. The thread never waits on any single connection; it runs short callbacks when data arrives. Work without an async OS API (fs, dns.lookup, crypto) goes to a thread pool. As long as each callback is short, one thread suffices.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه اللي يحصل لو callback واحد خد 2 ثانية؟', 'What happens if one callback takes 2 seconds?'), t('إمتى تزود `UV_THREADPOOL_SIZE`؟', 'When would you increase `UV_THREADPOOL_SIZE`?')],
        mistakes: [t('إنك تقول إن كل الـ I/O بيروح الـ thread pool', 'Claiming all I/O goes through the thread pool'), t('إنك تقول إن Node فيه thread واحد بس في الـ process', 'Claiming the Node process has only one thread')],
      },
      {
        q: t('إيه دور V8 وإيه دور libuv؟', 'What does V8 do and what does libuv do?'),
        a: t(
          'V8 بيعمل parse و compile للـ JS (Ignition interpreter + TurboFan/Maglev JIT)، وبيدير الـ heap والـ GC والـ call stack. libuv مكتبة C بتوفر الـ event loop، الـ thread pool، والـ async I/O cross-platform. V8 مايعرفش حاجة عن files أو sockets؛ Node بيوصلهم ببعض بالـ bindings.',
          'V8 parses and compiles JS (Ignition interpreter + TurboFan/Maglev JIT) and manages the heap, GC and call stack. libuv is a C library providing the event loop, thread pool and cross-platform async I/O. V8 knows nothing about files or sockets; Node connects them via bindings.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['node-event-loop', 'node-concurrency', 'node-performance-security', 'php'],
    realWorld: [
      t('سيرفرات chat و notifications بتمسك عشرات الآلاف من WebSocket connections على instance واحد لأن الـ connection الخاملة تقريباً مابتكلفش حاجة.', 'Chat and notification servers hold tens of thousands of WebSocket connections per instance because idle connections cost almost nothing.'),
      t('خدمات بتعمل password hashing كتير بتزود `UV_THREADPOOL_SIZE` عشان الـ login مايعطلش قراية الملفات.', 'Services doing heavy password hashing raise `UV_THREADPOOL_SIZE` so logins do not starve file reads.'),
    ],
  },

  // ─────────────────────────────────────────────── node-event-loop
  {
    id: 'node-event-loop',
    title: t('الـ Event Loop في Node بالتفصيل', 'The Node.js Event Loop in Depth'),
    summary: t(
      'الـ phases الست بتاعة libuv، الـ microtasks، `process.nextTick`، و `setImmediate` vs `setTimeout` — مع توقع الـ output.',
      'libuv\'s phases, microtasks, `process.nextTick`, and `setImmediate` vs `setTimeout` — with output predictions.',
    ),
    difficulty: 'advanced',
    minutes: 22,
    prerequisites: ['node-architecture', 'browser'],
    objectives: [
      t('تعدد الـ phases بالترتيب وتعرف كل واحدة بتشغل إيه', 'List the phases in order and what each one runs'),
      t('تفهم أولوية `process.nextTick` والـ Promise microtasks', 'Understand the priority of `process.nextTick` and Promise microtasks'),
      t('تتوقع output أي كود فيه timers و immediates و promises', 'Predict the output of code mixing timers, immediates and promises'),
      t('تتجنب الـ starvation و تكسّر الشغل الطويل', 'Avoid starvation and split long work'),
    ],
    sections: [
      sec('phases', t('الـ Phases', 'The phases'), [
        p(
          'الـ event loop مش queue واحدة. هو loop بيلف على **phases**، وكل phase ليها queue خاصة بيها. في كل لفة (tick)، libuv بيدخل كل phase، يشغل الـ callbacks الجاهزة فيها، ويطلع للي بعدها.',
          'The event loop is not one queue. It is a loop cycling through **phases**, each with its own queue. On every iteration, libuv enters each phase, runs its ready callbacks, then moves on.',
        ),
        diagram(`
          flowchart TB
            T["timers: setTimeout and setInterval callbacks whose time has come"] --> PC["pending callbacks: deferred system errors like ECONNREFUSED"]
            PC --> IP["idle, prepare: internal"]
            IP --> PO["poll: wait for and run I/O callbacks"]
            PO --> CH["check: setImmediate callbacks"]
            CH --> CL["close callbacks: socket.on close"]
            CL --> T
            MQ["After EVERY callback: drain process.nextTick queue, then Promise microtasks"]
            MQ -.-> T
            MQ -.-> PO
            MQ -.-> CH
        `, t('الـ phases بتاعة الـ event loop في libuv والـ microtask queues', 'libuv event loop phases and the microtask queues')),
        table(
          [t('الـ Phase', 'Phase'), t('بتشغل إيه', 'Runs what'), t('ملاحظة', 'Note')],
          ['timers', '`setTimeout`, `setInterval`', t('الـ delay حد أدنى مش ضمان؛ أقل قيمة 1ms', 'The delay is a minimum, not a guarantee; minimum is 1 ms')],
          ['pending callbacks', t('callbacks I/O متأجلة من اللفة اللي فاتت', 'I/O callbacks deferred from the previous iteration'), t('زي بعض أخطاء TCP', 'E.g. some TCP errors')],
          ['poll', t('callbacks الـ I/O (data وصلت، ملف اتقرا)', 'I/O callbacks (data arrived, file read)'), t('هنا الـ loop ممكن **يستنى** لو مفيش حاجة تانية', 'The loop may **block waiting** here when nothing else is pending')],
          ['check', '`setImmediate`', t('بتيجي دايماً بعد الـ poll مباشرة', 'Always directly after poll')],
          ['close callbacks', t('`\'close\'` events', '`\'close\'` events'), t('زي `socket.destroy()`', 'E.g. `socket.destroy()`')],
        ),
        p(
          'الـ process بيخلص لما الـ loop مايبقاش فيه أي حاجة "ref\'d": مفيش timers، مفيش sockets مفتوحة، مفيش requests في الـ pool. عشان كده سيرفر HTTP بيفضل شغال (الـ listening socket عامل ref)، و `timer.unref()` بيخلي timer مايمنعش الخروج.',
          'The process exits when the loop has nothing "ref\'d" left: no timers, no open sockets, no pool requests. That is why an HTTP server keeps running (the listening socket holds a ref), and `timer.unref()` lets a timer not keep the process alive.',
        ),
      ]),
      sec('microtasks', t('الـ Microtasks و process.nextTick', 'Microtasks and process.nextTick'), [
        p(
          'فيه طابورين **برّه** الـ phases، وبيتفضوا بعد **كل callback** (من Node 11+، زي المتصفح بالظبط):',
          'Two queues live **outside** the phases and are drained after **every single callback** (since Node 11, matching browsers):',
        ),
        ol(
          ['**طابور `process.nextTick`** — أعلى أولوية في Node كله.', '**The `process.nextTick` queue** — the highest priority in all of Node.'],
          ['**طابور الـ Promise microtasks** — `.then` و `await` و `queueMicrotask`.', '**The Promise microtask queue** — `.then`, `await`, `queueMicrotask`.'],
        ),
        p(
          'يعني: callback يخلص → Node يفضّي كل الـ nextTicks → V8 يفضّي كل الـ promises → لو اتسجلت nextTicks جديدة أثناء كده، Node يرجع يفضّيها (ويكرر) → بعدين ينقل للـ callback اللي بعده.',
          'So: a callback finishes → Node drains all nextTicks → V8 drains all promise microtasks → if new nextTicks were scheduled meanwhile, Node drains them again (and repeats) → then it moves to the next callback.',
        ),
        code('javascript', `
          console.log('A: sync');

          setTimeout(() => console.log('F: timeout'), 0);
          setImmediate(() => console.log('G: immediate'));

          Promise.resolve().then(() => console.log('D: promise'));
          queueMicrotask(() => console.log('E: microtask'));
          process.nextTick(() => console.log('C: nextTick'));

          console.log('B: sync');
        `, {
          title: t('توقع الـ output — من الـ main module', 'Predict the output — from the main module'),
          notes: [
            [1, 'الكود الـ sync بيخلص الأول دايماً.', 'Synchronous code always finishes first.'],
            [8, 'الـ nextTick بيتنفذ قبل الـ promises رغم إنه اتسجل بعدهم.', 'nextTick runs before promises even though it was registered after them.'],
            ['3-4', 'من الـ main module، ترتيب timeout vs immediate **مش مضمون** — بيعتمد على الـ process خد قد إيه عشان يبدأ الـ loop.', 'From the main module, timeout vs immediate order is **not guaranteed** — it depends on how long the process took to start the loop.'],
          ],
          output: `
            A: sync
            B: sync
            C: nextTick
            D: promise
            E: microtask
            F: timeout      (or G first — non-deterministic here)
            G: immediate
          `,
        }),
        code('javascript', `
          import { readFile } from 'node:fs';

          readFile(import.meta.filename, () => {
            setTimeout(() => console.log('timeout'), 0);
            setImmediate(() => console.log('immediate'));
            process.nextTick(() => console.log('nextTick'));
          });
        `, {
          title: t('جوه I/O callback الترتيب مضمون', 'Inside an I/O callback the order is guaranteed'),
          notes: [
            [3, 'الـ callback ده بيتنفذ في الـ **poll** phase.', 'This callback runs in the **poll** phase.'],
            [5, 'بعد poll على طول ييجي check، فالـ immediate يسبق الـ timeout دايماً.', 'check comes right after poll, so the immediate always beats the timeout.'],
          ],
          output: `
            nextTick
            immediate
            timeout
          `,
        }),
      ]),
      sec('async-await', t('async/await والـ event loop', 'async/await and the event loop'), [
        p(
          'كل `await` بيقسم الـ function: اللي قبله sync، واللي بعده بيتحط كـ microtask لما الـ promise يتحل. يعني `await` مابيوقفش الـ thread، بيرجّع التحكم للـ loop.',
          'Every `await` splits the function: what precedes it is synchronous, and the continuation is queued as a microtask when the promise settles. `await` does not block the thread; it yields control back to the loop.',
        ),
        code('javascript', `
          async function job(name) {
            console.log(name, 'start');
            await null;
            console.log(name, 'after first await');
            await new Promise((r) => setTimeout(r, 0));
            console.log(name, 'after timer');
          }

          job('X');
          job('Y');
          console.log('main done');
        `, {
          notes: [
            [3, '`await null` بيأجل الباقي لـ microtask — حتى لو القيمة مش promise.', '`await null` defers the rest to a microtask — even for a non-promise value.'],
            [5, 'هنا الاستمرار بيستنى الـ timers phase.', 'Here the continuation waits for the timers phase.'],
          ],
          output: `
            X start
            Y start
            main done
            X after first await
            Y after first await
            X after timer
            Y after timer
          `,
        }),
      ]),
      sec('starvation', t('الـ Starvation وتكسير الشغل الطويل', 'Starvation and splitting long work'), [
        p(
          'بما إن الـ nextTick queue بتتفضى بالكامل قبل ما الـ loop يتحرك، لو callback بيعمل `process.nextTick` لنفسه بشكل recursive، الـ loop عمره ما هيوصل للـ poll phase — يعني مفيش I/O ومفيش requests جديدة. نفس الكلام مع promises recursive.',
          'Since the nextTick queue is fully drained before the loop advances, a callback that recursively schedules `process.nextTick` for itself prevents the loop from ever reaching the poll phase — no I/O, no new requests. Same for recursive promises.',
        ),
        code('javascript', `
          // ❌ starves the loop: the timer below NEVER fires
          function spin() { process.nextTick(spin); }
          // spin();

          // ✅ process a big array in chunks, yielding between them
          import { setImmediate as yieldToLoop } from 'node:timers/promises';

          async function sumInChunks(items, chunk = 10_000) {
            let total = 0;
            for (let i = 0; i < items.length; i += chunk) {
              for (let j = i; j < Math.min(i + chunk, items.length); j++) total += items[j];
              await yieldToLoop(); // let I/O callbacks and other requests run
            }
            return total;
          }

          setTimeout(() => console.log('timer still fires'), 0);
          console.log(await sumInChunks(Array.from({ length: 1e6 }, (_, i) => i)));
        `, {
          notes: [
            [7, 'الـ `node:timers/promises` بيدّيك نسخ promise من `setTimeout` و `setImmediate`.', '`node:timers/promises` gives promise versions of `setTimeout` and `setImmediate`.'],
            [13, '`setImmediate` بيرجّع للـ loop كامل (poll + check)، بعكس microtask اللي مابيسيبش الـ loop يتحرك.', '`setImmediate` yields a full loop turn (poll + check), unlike a microtask, which does not let the loop advance.'],
          ],
          output: `
            timer still fires
            499999500000
          `,
        }),
        tip(
          'تكسير الشغل حل مؤقت؛ لو الحساب تقيل فعلاً انقله لـ [[node-concurrency|worker thread]].',
          'Chunking is a stopgap; if the computation is truly heavy move it to a [[node-concurrency|worker thread]].',
        ),
      ]),
      sec('browser-diff', t('مقارنة بالمتصفح', 'Comparison with the browser'), [
        table(
          [t('الجانب', 'Aspect'), t('المتصفح', 'Browser'), 'Node.js'],
          [t('التنفيذ', 'Implementation'), t('الـ HTML spec (كل متصفح بيطبقه)', 'HTML spec (each browser implements it)'), 'libuv'],
          [t('الـ macrotask queues', 'Macrotask queues'), t('task queues + rendering steps', 'Task queues + rendering steps'), t('6 phases', '6 phases')],
          ['`process.nextTick`', t('مش موجود', 'Not available'), t('أعلى من الـ promises', 'Higher priority than promises')],
          ['`setImmediate`', t('مش standard', 'Non-standard'), t('الـ check phase', 'The check phase')],
          [t('الـ rendering', 'Rendering'), t('requestAnimationFrame و paint بين الـ tasks', 'requestAnimationFrame and paint between tasks'), t('مفيش', 'None')],
        ),
        mistake(
          'استخدام `process.nextTick` كبديل عام لـ `setImmediate`. الاسم مضلل: `nextTick` بيتنفذ **فوراً** بعد العملية الحالية، و `setImmediate` بيتنفذ في **اللفة الجاية**. للـ deferral العادي استخدم `queueMicrotask` أو `setImmediate`.',
          'Using `process.nextTick` as a general substitute for `setImmediate`. The names are misleading: `nextTick` fires **immediately** after the current operation, while `setImmediate` fires on the **next loop iteration**. For ordinary deferral use `queueMicrotask` or `setImmediate`.',
        ),
        best(
          'استخدم `process.nextTick` بس لما تكون عامل API لازم يطلع event بعد ما الـ caller يلحق يسجل listener (زي ما الـ EventEmitter-based APIs بتعمل)، وإلا خليك في الـ promises.',
          'Use `process.nextTick` only when building an API that must emit an event after the caller had a chance to attach listeners (as EventEmitter-based APIs do); otherwise stick to promises.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه ترتيب الـ output؟ `setTimeout(()=>log(1)); Promise.resolve().then(()=>log(2)); process.nextTick(()=>log(3)); log(4);`', 'What is the output order? `setTimeout(()=>log(1)); Promise.resolve().then(()=>log(2)); process.nextTick(()=>log(3)); log(4);`'),
        options: [t('4 3 2 1', '4 3 2 1'), t('4 2 3 1', '4 2 3 1'), t('1 2 3 4', '1 2 3 4'), t('3 4 2 1', '3 4 2 1')],
        answer: 0,
        explanation: t('sync أولاً، بعدين nextTick، بعدين promise، وأخيراً الـ timers phase.', 'Sync first, then nextTick, then the promise, finally the timers phase.'),
        difficulty: 'intermediate',
      },
      {
        q: t('جوه `fs.readFile` callback، مين يتنفذ الأول: `setTimeout(fn,0)` ولا `setImmediate(fn)`؟', 'Inside an `fs.readFile` callback, which runs first: `setTimeout(fn,0)` or `setImmediate(fn)`?'),
        options: [t('setTimeout', 'setTimeout'), t('setImmediate', 'setImmediate'), t('عشوائي', 'Random'), t('مع بعض', 'Together')],
        answer: 1,
        explanation: t('إحنا في الـ poll phase، والـ check phase اللي بعدها على طول.', 'We are in the poll phase and the check phase comes right after.'),
        difficulty: 'advanced',
      },
      {
        q: t('في أنهي phase الـ loop ممكن يقعد يستنى (block) لو مفيش شغل؟', 'In which phase can the loop block waiting when nothing is pending?'),
        options: [t('timers', 'timers'), t('check', 'check'), t('poll', 'poll'), t('close', 'close')],
        answer: 2,
        explanation: t('الـ poll بيستنى I/O events لحد أقرب timer.', 'Poll waits for I/O events until the nearest timer is due.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه recursive `process.nextTick` خطر؟', 'Why is recursive `process.nextTick` dangerous?'),
        options: [t('بيعمل stack overflow', 'It causes a stack overflow'), t('بيمنع الـ loop يوصل للـ I/O (starvation)', 'It prevents the loop from reaching I/O (starvation)'), t('بيتجاهله Node', 'Node ignores it'), t('مش خطر', 'It is not dangerous')],
        answer: 1,
        explanation: t('الطابور بيتفضى بالكامل قبل ما الـ loop يكمل، فلو بيتملي باستمرار الـ loop مابيتحركش.', 'The queue is drained completely before the loop continues; if it keeps refilling, the loop never moves.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('توقع الـ output', 'Predict the output'),
        difficulty: 'advanced',
        requirements: [
          t('اكتب توقعك للـ output قبل ما تشغل الكود اللي في الحل', 'Write your predicted output before running the code in the solution'),
          t('فسّر كل سطر بالـ phase أو الـ queue اللي جه منها', 'Explain each line by the phase or queue it came from'),
        ],
        hints: [t('الـ `await` بيحوّل الباقي لـ microtask', '`await` turns the rest into a microtask'), t('V8 بيفضّي الـ microtasks كلها قبل ما Node يرجع لطابور الـ nextTick', 'V8 drains all microtasks before Node returns to the nextTick queue')],
        expected: t('A B C D E F G', 'A B C D E F G'),
        solution: {
          lang: 'javascript',
          code: `import { readFile } from 'node:fs';

console.log('A');
(async () => {
  await null;
  console.log('C');
  process.nextTick(() => console.log('E'));
})();
process.nextTick(() => console.log('B'));
Promise.resolve().then(() => console.log('D'));
readFile(import.meta.filename, () => {
  setTimeout(() => console.log('G'));
  setImmediate(() => console.log('F'));
});
// Output: A B C D E F G`,
        },
        explanation: t(
          'الـ sync الأول: A. بعدين طابور الـ nextTick: B. بعدين V8 بيفضّي طابور الـ microtasks كله مرة واحدة: C (استمرار الـ async) و D. الـ nextTick اللي اتسجل جوه microtask (E) بيستنى لحد ما الـ microtasks تخلص، وبعدين Node يرجع يفضّي الـ nextTicks. بعد الـ I/O في الـ poll phase: الـ immediate (F) قبل الـ timeout (G) لأن check بعد poll على طول.',
          'Sync first: A. Then the nextTick queue: B. Then V8 drains the entire microtask queue in one go: C (the async continuation) and D. The nextTick scheduled inside a microtask (E) waits until microtasks finish, then Node drains nextTicks again. After I/O in the poll phase: the immediate (F) beats the timeout (G) because check follows poll directly.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ event loop phases في Node.', 'Explain the Node event loop phases.'),
        a: t(
          'libuv بيلف على: timers (setTimeout/setInterval المستحقة) → pending callbacks → idle/prepare → poll (I/O callbacks، وبيستنى هنا لو مفيش حاجة) → check (setImmediate) → close callbacks. بعد كل callback، Node بيفضّي طابور `process.nextTick` وبعدين الـ Promise microtasks.',
          'libuv cycles through: timers (due setTimeout/setInterval) → pending callbacks → idle/prepare → poll (I/O callbacks; blocks here when idle) → check (setImmediate) → close callbacks. After every callback Node drains the `process.nextTick` queue and then Promise microtasks.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('الفرق بين `setImmediate` و `setTimeout(fn, 0)`؟', 'Difference between `setImmediate` and `setTimeout(fn, 0)`?'), t('إزاي الـ loop يعرف إنه يخلص؟', 'How does the loop know to exit?')],
        mistakes: [t('إنك تقول إن promises بتتنفذ في phase معينة', 'Saying promises run in a specific phase'), t('إنك تقول إن `setTimeout(fn,0)` بيتنفذ فوراً', 'Saying `setTimeout(fn,0)` runs immediately')],
      },
      {
        q: t('endpoint بيرجع responses بطيئة لكل الـ users لما user واحد يطلب report كبير. إيه السبب وإيه الحلول؟', 'An endpoint makes every user slow when one user requests a large report. Cause and fixes?'),
        a: t(
          'الـ report غالباً بيتحسب sync (loops أو JSON كبير) على الـ main thread فبيوقف الـ loop. الحلول: worker thread أو job queue (BullMQ) للحساب، streaming للنتيجة بدل بناءها كلها في الـ memory، تكسير الشغل بـ `setImmediate`، ومراقبة الـ event loop delay.',
          'The report is probably computed synchronously (loops or huge JSON) on the main thread, blocking the loop. Fixes: a worker thread or a job queue (BullMQ) for the computation, streaming the result instead of building it in memory, chunking with `setImmediate`, and monitoring event-loop delay.',
        ),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('إزاي تقيس الـ event loop lag؟', 'How do you measure event-loop lag?')],
      },
    ],
    related: ['node-architecture', 'browser', 'node-concurrency', 'node-performance-security'],
    realWorld: [
      t('مكتبات زي `pino` بتستخدم `setImmediate`/worker عشان الـ logging مايعطّلش الـ requests.', 'Libraries like `pino` use `setImmediate`/workers so logging does not block requests.'),
      t('مراقبة `eventLoopUtilization` و event loop delay من أهم metrics سيرفرات Node في الـ production (Datadog/Prometheus).', 'Monitoring `eventLoopUtilization` and event-loop delay is among the most important production metrics for Node servers (Datadog/Prometheus).'),
    ],
  },
];

export default lessons;
