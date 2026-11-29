import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Intro
  {
    id: 'js-basics-intro',
    title: t('مقدمة في JavaScript والـ Runtime', 'Introduction to JavaScript and Its Runtime'),
    summary: t(
      'JavaScript إيه، الـ engine والـ runtime بيشتغلوا إزاي، وإزاي تشغّل كودك في المتصفح وفي Node بشكل صح.',
      'What JavaScript is, how the engine and runtime work together, and how to run your code correctly in the browser and in Node.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['html'],
    objectives: [
      t('تفرّق بين الـ language نفسها (ECMAScript) والـ engine والـ runtime والـ host APIs', 'Distinguish the language (ECMAScript) from the engine, the runtime, and host APIs'),
      t('تعرف الفرق بين تشغيل JavaScript في المتصفح وفي Node.js', 'Know the difference between running JavaScript in the browser and in Node.js'),
      t('تحمّل الـ scripts صح باستخدام `defer` و `type="module"` وتعرف ليه مكان الـ `<script>` مهم', 'Load scripts correctly with `defer` and `type="module"` and understand why `<script>` placement matters'),
      t('تفهم الـ statements والـ expressions والـ semicolons والـ comments', 'Understand statements, expressions, semicolons and comments'),
      t('تعرف `"use strict"` بيغيّر إيه وإمتى بيبقى شغال تلقائي', 'Know what `"use strict"` changes and when it is enabled automatically'),
    ],
    sections: [
      sec('what', t('يعني إيه JavaScript؟', 'What is JavaScript?'), [
        p(
          "بص، JavaScript هي لغة البرمجة الوحيدة اللي المتصفح بيشغّلها natively. الـ HTML بيوصف المحتوى، الـ CSS بيوصف الشكل، والـ JavaScript هي اللي بتخلي الصفحة *تتصرف*: تستجيب للـ click، تجيب data من السيرفر، تعدّل الـ DOM. ومع Node.js بقت كمان بتشتغل على السيرفر، فبقيت لغة واحدة تقدر تكتب بيها الـ frontend والـ backend.",
          "JavaScript is the only programming language browsers execute natively. HTML describes content, CSS describes presentation, and JavaScript makes the page *behave*: it reacts to clicks, fetches data from servers, and modifies the DOM. With Node.js it also runs on servers, so a single language can power both the frontend and the backend.",
        ),
        p(
          "خلي بالك من حاجة مهمة: اسم اللغة الرسمي في الـ specification هو **ECMAScript** (والـ standard اسمه ECMA-262). كل سنة بيطلع إصدار جديد (ES2015 اللي الناس بتسميه ES6، ES2016، ... ES2024). لما حد يقول \"ES6 features\" يقصد حاجات زي `let`/`const` والـ arrow functions والـ classes والـ modules.",
          "An important detail: the language's official name in the specification is **ECMAScript** (the standard is ECMA-262). A new edition ships every year (ES2015, often called ES6, then ES2016 ... ES2024). When people say \"ES6 features\" they mean things like `let`/`const`, arrow functions, classes and modules.",
        ),
        ul(
          ["**Dynamically typed**: الـ variable مالوش type ثابت، الـ *value* هي اللي ليها type.", "**Dynamically typed**: variables have no fixed type; *values* carry types."],
          ["**Single-threaded**: فيه call stack واحد بينفّذ سطر سطر، والـ async شغال عن طريق الـ event loop (هنشوفه في [[browser]]).", "**Single-threaded**: one call stack executes code line by line; async work is coordinated by the event loop (covered in [[browser]])."],
          ["**Multi-paradigm**: تقدر تكتب procedural أو functional أو object-oriented (بالـ prototypes).", "**Multi-paradigm**: you can write procedural, functional, or object-oriented code (via prototypes)."],
          ["**JIT-compiled**: مش interpreted بس؛ الـ engines الحديثة بتعمل compile للكود الـ hot لـ machine code وقت التشغيل.", "**JIT-compiled**: not merely interpreted; modern engines compile hot code to machine code at runtime."],
        ),
        info(
          "JavaScript ملهاش أي علاقة بـ Java غير الاسم. الاسم كان marketing سنة 1995 لما Netscape عايزة تركب موجة Java.",
          "JavaScript has nothing to do with Java beyond the name. The name was a 1995 marketing decision by Netscape to ride Java's popularity.",
        ),
      ]),

      sec('engine-runtime', t('الـ Engine والـ Runtime والـ Host APIs', 'Engine, runtime and host APIs'), [
        p(
          "ده أهم تفريق في الدرس كله. **الـ engine** (زي V8 في Chrome و Node، SpiderMonkey في Firefox، JavaScriptCore في Safari) هو البرنامج اللي بيفهم اللغة نفسها: بيعمل parse للكود، يبني الـ AST، يحوّله لـ bytecode، ويعمل optimize للأجزاء اللي بتتنفذ كتير. الـ engine مايعرفش حاجة اسمها `document` ولا `setTimeout` ولا `fs`.",
          "This is the most important distinction in the lesson. **The engine** (V8 in Chrome and Node, SpiderMonkey in Firefox, JavaScriptCore in Safari) understands the language itself: it parses code, builds an AST, compiles to bytecode, and optimizes frequently executed paths. The engine knows nothing about `document`, `setTimeout`, or `fs`.",
        ),
        p(
          "**الـ runtime** (أو الـ host environment) هو الـ engine + مجموعة APIs زيادة + event loop. المتصفح بيدّيك `window` و `document` و `fetch` و `localStorage`. Node بيدّيك `process` و `fs` و `http` و `Buffer`. عشان كده نفس الكود اللي فيه `document.querySelector` هيضرب `ReferenceError` في Node.",
          "**The runtime** (or host environment) is the engine plus extra APIs plus an event loop. The browser gives you `window`, `document`, `fetch`, `localStorage`. Node gives you `process`, `fs`, `http`, `Buffer`. That is why code using `document.querySelector` throws a `ReferenceError` in Node.",
        ),
        diagram(t(`
          flowchart TB
            SRC["كود الـ JS بتاعك"] --> P["Parser: tokens ثم AST"]
            P --> I["Ignition: bytecode interpreter"]
            I -->|"كود بيتنفذ كتير hot"| T["TurboFan: optimizing compiler"]
            T --> MC["Machine code سريع"]
            T -.->|"الـ assumptions اتكسرت deopt"| I
            subgraph RT["الـ Runtime: Browser أو Node"]
              API["Host APIs: DOM, fetch, timers, fs"]
              EL["Event loop + queues"]
            end
            I --- API
        `, `
          flowchart TB
            SRC["Your JS source"] --> P["Parser: tokens then AST"]
            P --> I["Ignition: bytecode interpreter"]
            I -->|"hot code"| T["TurboFan: optimizing compiler"]
            T --> MC["Fast machine code"]
            T -.->|"assumptions broken: deopt"| I
            subgraph RT["Runtime: Browser or Node"]
              API["Host APIs: DOM, fetch, timers, fs"]
              EL["Event loop + queues"]
            end
            I --- API
        `), t('الـ pipeline بتاع V8: من الـ source للـ machine code، جوه runtime بيوفّر APIs', 'The V8 pipeline: from source to machine code, inside a runtime that supplies APIs')),
        table(
          [t('الحاجة', 'Thing'), t('جزء من اللغة (ECMAScript)؟', 'Part of the language (ECMAScript)?'), t('بتيجي منين', 'Provided by')],
          ['`Array`, `Map`, `Promise`, `JSON`', t('أيوه', 'Yes'), t('الـ engine في أي مكان', 'The engine, everywhere')],
          ['`document`, `window`, `fetch`, `localStorage`', t('لأ', 'No'), t('المتصفح (Web APIs)', 'Browser (Web APIs)')],
          ['`setTimeout`, `console`', t('لأ', 'No'), t('الاتنين بيوفّروها بس الـ implementation مختلف', 'Both hosts provide them, with different implementations')],
          ['`process`, `fs`, `require`', t('لأ', 'No'), 'Node.js'],
          ['`globalThis`', t('أيوه (ES2020)', 'Yes (ES2020)'), t('بيشاور على `window` في المتصفح و `global` في Node', 'Points to `window` in browsers and `global` in Node')],
        ),
        tip(
          "حتى `console.log` مش جزء من ECMAScript! هو host API. ده مش هيفرق معاك يوميًا، بس بيوضّح إن اللغة صغيرة نسبيًا وأغلب القوة جاية من الـ runtime.",
          "Even `console.log` is not part of ECMAScript; it is a host API. That rarely matters day to day, but it shows the language core is small and most power comes from the runtime.",
        ),
      ]),

      sec('running-code', t('إزاي تشغّل JavaScript', 'How to run JavaScript'), [
        h('1. الـ Console في الـ DevTools', '1. The DevTools console'),
        p(
          "افتح أي صفحة، دوس `F12` (أو `Cmd+Option+J` على Mac) وروح للـ Console. ده REPL: بتكتب expression وبيطبعلك قيمته على طول. ممتاز للتجارب السريعة، بس مش مكان لكود حقيقي.",
          "Open any page, press `F12` (or `Cmd+Option+J` on macOS) and go to the Console. It is a REPL: type an expression and it prints the value immediately. Great for quick experiments, not for real code.",
        ),
        h('2. الـ `<script>` tag في HTML', '2. The `<script>` tag in HTML'),
        code('html', `
          <!doctype html>
          <html>
            <head>
              <!-- Recommended: external file + defer -->
              <script src="app.js" defer></script>
              <!-- Or as an ES module (deferred automatically) -->
              <script type="module" src="main.js"></script>
            </head>
            <body>
              <button id="buy">Order</button>
            </body>
          </html>
        `, {
          notes: [
            [5, '`defer` معناها: نزّل الملف بالتوازي مع الـ parsing، ونفّذه بعد ما الـ HTML كله يتقري وبنفس ترتيب الـ scripts.', '`defer` means: download in parallel with parsing, execute after the whole HTML is parsed, in document order.'],
            [7, '`type="module"` بيبقى deferred تلقائيًا، وكمان strict mode وليه scope خاص بيه.', '`type="module"` is deferred automatically, runs in strict mode, and has its own module scope.'],
          ],
        }),
        p(
          "ليه ده مهم؟ الـ `<script>` العادي (من غير `defer` ولا `async`) بيوقّف الـ HTML parser لحد ما الملف ينزل ويتنفذ. لو حطيته في الـ `<head>` وجواه `document.getElementById('buy')` هيرجع `null` لأن الزرار لسه ما اتعملش. زمان الحل كان نحط الـ scripts آخر الـ `<body>`، دلوقتي الحل الأنضف `defer`.",
          "Why does this matter? A plain `<script>` (no `defer`/`async`) blocks the HTML parser until the file downloads and executes. If it sits in `<head>` and calls `document.getElementById('buy')`, it gets `null` because the button does not exist yet. The old fix was placing scripts at the end of `<body>`; the cleaner modern fix is `defer`.",
        ),
        diagram(t(`
          sequenceDiagram
            participant P as HTML Parser
            participant N as Network
            participant E as JS Engine
            Note over P,E: script عادي
            P->>N: طلب app.js
            Note over P: الـ parsing واقف
            N-->>E: الملف وصل
            E->>P: اتنفذ، كمّل parsing
            Note over P,E: script defer
            P->>N: طلب app.js والـ parsing مكمّل
            P->>E: الـ parsing خلص
            E->>E: تنفيذ قبل DOMContentLoaded
        `, `
          sequenceDiagram
            participant P as HTML Parser
            participant N as Network
            participant E as JS Engine
            Note over P,E: classic script
            P->>N: request app.js
            Note over P: parsing blocked
            N-->>E: file arrives
            E->>P: executed, resume parsing
            Note over P,E: defer script
            P->>N: request app.js while parsing continues
            P->>E: parsing finished
            E->>E: execute before DOMContentLoaded
        `)),
        table(
          ['', t('عادي', 'Classic'), '`async`', '`defer`', '`type="module"`'],
          [t('بيوقّف الـ parsing وهو بينزل؟', 'Blocks parsing while downloading?'), t('أيوه', 'Yes'), t('لأ', 'No'), t('لأ', 'No'), t('لأ', 'No')],
          [t('إمتى بيتنفذ', 'When it executes'), t('فورًا', 'Immediately'), t('أول ما ينزل', 'As soon as downloaded'), t('بعد الـ parsing', 'After parsing'), t('بعد الـ parsing', 'After parsing')],
          [t('بيحافظ على الترتيب؟', 'Keeps order?'), t('أيوه', 'Yes'), t('لأ', 'No'), t('أيوه', 'Yes'), t('أيوه', 'Yes')],
          [t('مناسب لـ', 'Good for'), t('نادرًا', 'Rarely'), t('analytics مستقلة', 'Independent analytics'), t('كود التطبيق', 'App code'), t('كود حديث بالـ imports', 'Modern code with imports')],
        ),
        h('3. Node.js من الـ terminal', '3. Node.js from the terminal'),
        code('bash', `
          node --version        # e.g. v22.x
          node                  # interactive REPL, Ctrl+D to exit
          node app.js           # run a file
          node --watch app.js   # re-run on save (Node 18.11+)
        `, { notes: [[4, '`--watch` بقى stable في Node 22، فمش محتاج `nodemon` في الحالات البسيطة.', '`--watch` became stable in Node 22, so simple cases no longer need `nodemon`.']] }),
        version('`node --watch` اتضاف في Node 18.11 وبقى stable في Node 22.', '`node --watch` was added in Node 18.11 and became stable in Node 22.'),
      ]),

      sec('statements', t('الـ Statements والـ Expressions والـ Comments', 'Statements, expressions and comments'), [
        p(
          "**Expression** هي أي حتة كود بتطلّع قيمة: `2 + 3`، `name`، `getPrice()`. **Statement** هو أمر بيعمل حاجة: `let x = 5;`، `if (...) {}`، `return x;`. القاعدة: أي مكان مستني قيمة (زي argument لـ function أو جوه `${}` في template literal) لازم تحط فيه expression مش statement.",
          "An **expression** is any piece of code that produces a value: `2 + 3`, `name`, `getPrice()`. A **statement** performs an action: `let x = 5;`, `if (...) {}`, `return x;`. Rule of thumb: anywhere a value is expected (a function argument, inside `${}` in a template literal) you need an expression, not a statement.",
        ),
        code('javascript', `
          // single-line comment
          /* multi-line
             comment */

          /**
           * JSDoc comment: editors use it for hints and types.
           * @param {number} price
           * @returns {number}
           */
          function withVat(price) {
            return price * 1.14;           // expression inside a return statement
          }

          const total = withVat(100);      // declaration statement
          console.log(total > 100 ? 'pricey' : 'cheap'); // ternary is an expression
        `, {
          notes: [
            ['5-9', 'الـ JSDoc بيخلّي VS Code يديك autocomplete و type checking حتى من غير TypeScript.', 'JSDoc gives VS Code autocomplete and type checking even without TypeScript.'],
            [11, '`price * 1.14` expression، والـ `return` statement بيستخدمها.', '`price * 1.14` is an expression used by the `return` statement.'],
            [15, 'الـ ternary expression عشان كده ينفع يتحط كـ argument، لكن `if` لأ.', 'The ternary is an expression, so it can be an argument; an `if` cannot.'],
          ],
          output: 'pricey',
        }),
        h('الـ Semicolons والـ ASI', 'Semicolons and ASI'),
        p(
          "JavaScript فيها **Automatic Semicolon Insertion (ASI)**: لو نسيت `;` الـ parser بيحاول يحطها. ده بيشتغل في أغلب الحالات، بس فيه فخاخ مشهورة. أخطرها `return` لوحدها في سطر:",
          "JavaScript has **Automatic Semicolon Insertion (ASI)**: if you omit `;` the parser tries to insert it. It works most of the time, but there are famous traps. The most dangerous is a lone `return` on its own line:",
        ),
        code('javascript', `
          function getUser() {
            return
            {
              name: 'Mona'
            };
          }
          console.log(getUser());

          const a = 1
          const b = a
          ;[1, 2].forEach(n => console.log(n))
        `, {
          notes: [
            [2, 'الـ ASI حط `;` بعد `return` على طول، فالـ function رجّعت `undefined` والـ object بقى dead code.', 'ASI inserts `;` right after `return`, so the function returns `undefined` and the object becomes dead code.'],
            [11, 'لو سطر بيبدأ بـ `[` أو `(` من غير semicolons، حط `;` في أوله وإلا هيتلزق في السطر اللي قبله: `a[1, 2]...`.', 'If a line starts with `[` or `(` in a no-semicolon style, prefix it with `;`, otherwise it joins the previous line: `a[1, 2]...`.'],
          ],
          output: `
            undefined
            1
            2
          `,
        }),
        best(
          "اختار style واحد (بـ semicolons أو من غيرها) وخلّي Prettier يفرضه على الفريق كله. وفي الحالتين، افتح الـ `{` في نفس سطر الـ `return`.",
          "Pick one style (with or without semicolons) and let Prettier enforce it for the whole team. Either way, open the `{` on the same line as `return`.",
        ),
      ]),

      sec('strict-mode', t('الـ Strict Mode', 'Strict mode'), [
        p(
          "`\"use strict\"` (ES5) بيخلّي الـ engine أشد: بيحوّل أخطاء كانت بتعدي بصمت لـ errors حقيقية. لازم يتكتب كأول statement في الملف أو في الـ function. والأهم: **الـ ES modules والـ classes strict تلقائي**، فلو بتستخدم `type=\"module\"` أو bundler حديث انت أصلًا في strict mode.",
          "`\"use strict\"` (ES5) makes the engine stricter: it turns silent failures into real errors. It must be the first statement of a file or function. Crucially, **ES modules and class bodies are strict automatically**, so with `type=\"module\"` or a modern bundler you are already in strict mode.",
        ),
        code('javascript', `
          'use strict';

          function setTotal() {
            totl = 250;   // typo: should be "total"
          }

          try {
            setTotal();
          } catch (err) {
            console.log(err.name + ': ' + err.message);
          }

          function whoAmI() { return this; }
          console.log(whoAmI());
        `, {
          notes: [
            [4, 'من غير strict mode الغلطة دي بتعمل global variable اسمه `totl` بصمت. مع strict بتضرب `ReferenceError`.', 'Without strict mode this typo silently creates a global `totl`. In strict mode it throws a `ReferenceError`.'],
            [14, 'في strict mode الـ `this` في function عادية اتنادت لوحدها بيبقى `undefined` مش `window`. التفاصيل في [[js-advanced-this]].', 'In strict mode `this` inside a plainly called function is `undefined`, not `window`. Details in [[js-advanced-this]].'],
          ],
          output: `
            ReferenceError: totl is not defined
            undefined
          `,
        }),
        table(
          [t('السلوك', 'Behavior'), 'Sloppy mode', 'Strict mode'],
          [t('Assignment لـ variable مش متعرّف', 'Assigning an undeclared variable'), t('بيعمل global', 'Creates a global'), '`ReferenceError`'],
          [t('`this` في function عادية', '`this` in a plain function call'), '`globalThis`', '`undefined`'],
          [t('كتابة على property read-only', 'Writing a read-only property'), t('بيفشل بصمت', 'Fails silently'), '`TypeError`'],
          [t('Parameters بنفس الاسم', 'Duplicate parameter names'), t('مسموح', 'Allowed'), '`SyntaxError`'],
          ['`with` statement', t('مسموح', 'Allowed'), '`SyntaxError`'],
        ),
        mistake(
          "حط `'use strict'` في نص الملف بعد كود تاني = ملوش أي تأثير. لازم يبقى أول statement (الـ comments قبله عادي).",
          "Putting `'use strict'` in the middle of a file after other code has no effect. It must be the first statement (comments before it are fine).",
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        p(
          "الـ playground ده بيشغّل JavaScript في المتصفح. لاحظ إن `document` موجود هنا (لأننا في browser runtime). جرّب تشيل `defer` من دماغك: الكود هنا بيتنفذ بعد الـ HTML فالزرار موجود.",
          "This playground runs JavaScript in the browser. Note that `document` exists here because we are in a browser runtime. The script runs after the HTML, so the button already exists.",
        ),
        playground({
          html: `
            <button id="order">Order koshary</button>
            <p id="status">Waiting...</p>
          `,
          js: `
            'use strict';
            console.log('Runtime has document?', typeof document !== 'undefined');
            console.log('globalThis === window?', globalThis === window);

            let orders = 0;
            const btn = document.getElementById('order');
            btn.addEventListener('click', () => {
              orders++;
              document.getElementById('status').textContent = 'Orders: ' + orders;
              console.log('clicked', orders);
            });
          `,
        }),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تفتكر إن `fetch` أو `document` جزء من JavaScript نفسها، وبعدين تستغرب ليه الكود ضرب في Node أو في Web Worker (الـ worker مفيهوش `document`).",
          "Assuming `fetch` or `document` are part of JavaScript itself, then being surprised when code fails in Node or a Web Worker (workers have no `document`).",
        ),
        mistake(
          "تحط `<script src=\"app.js\">` في الـ `<head>` من غير `defer` وتستخدم الـ DOM جواه، فترجعلك `null` و `Cannot read properties of null`.",
          "Placing `<script src=\"app.js\">` in `<head>` without `defer` while touching the DOM, getting `null` and `Cannot read properties of null`.",
        ),
        mistake(
          "تستخدم `async` لـ scripts بتعتمد على بعض (مثلًا library و كود بيستخدمها). `async` مش بيضمن الترتيب، استخدم `defer`.",
          "Using `async` for scripts that depend on each other (e.g. a library and code that uses it). `async` does not guarantee order; use `defer`.",
        ),
        best(
          "في أي مشروع جديد: `<script type=\"module\">` أو bundler (Vite)، وده بيديك strict mode و scope معزول و `import`/`export` ببلاش.",
          "In any new project use `<script type=\"module\">` or a bundler (Vite); you get strict mode, isolated scope and `import`/`export` for free.",
        ),
        best(
          "خلّي الـ DevTools مفتوحة دايمًا وانت بتطوّر، وفعّل ESLint في الـ editor عشان يمسك الأخطاء قبل ما تشغّل الكود أصلًا.",
          "Keep DevTools open while developing and enable ESLint in your editor so errors are caught before you even run the code.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي واحدة من دول جزء من ECMAScript نفسها مش host API؟', 'Which of these is part of ECMAScript itself rather than a host API?'),
        options: [t('`document.querySelector`', '`document.querySelector`'), t('`setTimeout`', '`setTimeout`'), t('`Promise`', '`Promise`'), t('`fs.readFile`', '`fs.readFile`')],
        answer: 2,
        explanation: t('`Promise` built-in في اللغة وموجود في أي engine. الباقي بيوفّره المتصفح أو Node.', '`Promise` is a language built-in available in every engine. The others are provided by the browser or Node.'),
        difficulty: 'beginner',
      },
      {
        q: t('script في الـ `<head>` عليه `defer` بيتنفذ إمتى؟', 'When does a `<head>` script with `defer` execute?'),
        options: [
          t('أول ما ينزل حتى لو الـ HTML لسه بيتقري', 'As soon as it downloads, even mid-parse'),
          t('بعد ما الـ HTML parsing يخلص، وقبل `DOMContentLoaded`، بالترتيب', 'After HTML parsing finishes, before `DOMContentLoaded`, in order'),
          t('بعد `window.onload`', 'After `window.onload`'),
          t('مش هيتنفذ إلا لو اتنادى', 'Only when explicitly called'),
        ],
        answer: 1,
        explanation: t('الـ `defer` بينزل بالتوازي وبيستنى الـ parsing يخلص، وبيحافظ على ترتيب الـ scripts.', '`defer` downloads in parallel, waits for parsing to finish, and preserves script order.'),
        difficulty: 'beginner',
      },
      {
        q: t('الدالة دي بترجع إيه؟ `function f() { return\\n 42; }`', 'What does this return? `function f() { return\\n 42; }`'),
        options: [t('`42`', '`42`'), t('`undefined`', '`undefined`'), t('`SyntaxError`', '`SyntaxError`'), t('`null`', '`null`')],
        answer: 1,
        explanation: t('الـ ASI بيحط `;` بعد `return` مباشرة لما يكون بعدها line break.', 'ASI inserts a semicolon immediately after `return` when a line break follows it.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في ملف `type="module"`، إيه اللي بيحصل لو كتبت `x = 5` من غير declaration؟', 'In a `type="module"` file, what happens when you write `x = 5` without declaring it?'),
        options: [t('بيعمل global اسمه `x`', 'Creates a global `x`'), t('`ReferenceError`', '`ReferenceError`'), t('بيتجاهلها', 'Silently ignored'), t('`TypeError`', '`TypeError`')],
        answer: 1,
        explanation: t('الـ modules strict تلقائيًا، والـ assignment لـ identifier مش متعرّف في strict mode بيضرب `ReferenceError`.', 'Modules are strict automatically, and assigning to an undeclared identifier in strict mode throws `ReferenceError`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اكتشف الـ runtime', 'Detect the runtime'),
        difficulty: 'beginner',
        requirements: [
          t('اكتب function اسمها `detectRuntime()` ترجّع `"browser"` أو `"node"` أو `"unknown"`.', 'Write `detectRuntime()` returning `"browser"`, `"node"` or `"unknown"`.'),
          t('ماتستخدمش `try/catch`؛ استخدم `typeof` عشان `typeof` على identifier مش موجود مابيضربش error.', 'Do not use `try/catch`; use `typeof`, which does not throw on undeclared identifiers.'),
          t('الكود لازم يشتغل في الاتنين من غير ما يكراش.', 'The code must run in both environments without crashing.'),
        ],
        hints: [
          t('`typeof window` و `typeof document` بيبقوا `"object"` في المتصفح.', '`typeof window` and `typeof document` are `"object"` in browsers.'),
          t('Node فيه `process.versions.node`.', 'Node exposes `process.versions.node`.'),
        ],
        expected: t('في Chrome بيطبع `browser`، وبـ `node file.js` بيطبع `node`.', 'Prints `browser` in Chrome and `node` with `node file.js`.'),
        solution: {
          lang: 'javascript',
          code: `function detectRuntime() {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    return 'browser';
  }
  if (typeof process !== 'undefined' && process.versions != null && process.versions.node != null) {
    return 'node';
  }
  return 'unknown';
}

console.log(detectRuntime());`,
        },
        explanation: t(
          "`typeof` هو الـ operator الوحيد اللي ينفع تستخدمه على identifier مش متعرّف من غير `ReferenceError`، فده بيخلينا نعمل feature detection بأمان. بنشيك على `document` كمان لأن فيه بيئات زي الـ Deno ممكن يكون فيها `window` بس مفيش DOM.",
          "`typeof` is the only operator you can apply to an undeclared identifier without a `ReferenceError`, which makes safe feature detection possible. We also check `document` because some environments (like Deno) define `window` without a DOM.",
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين الـ JavaScript engine والـ JavaScript runtime؟', 'What is the difference between a JavaScript engine and a JavaScript runtime?'),
        a: t(
          "الـ engine (زي V8) بينفّذ اللغة نفسها: parsing، compilation لـ bytecode، JIT optimization، وإدارة الـ memory والـ call stack. الـ runtime هو الـ engine + host APIs + event loop. المتصفح runtime بيضيف DOM و fetch و timers؛ Node runtime بيضيف fs و net و process، ومبني على V8 + libuv. نفس الـ engine ممكن يبقى في runtimes مختلفة.",
          "The engine (e.g. V8) executes the language itself: parsing, bytecode compilation, JIT optimization, memory management and the call stack. The runtime is the engine plus host APIs plus an event loop. The browser runtime adds the DOM, fetch and timers; Node adds fs, net and process and is built on V8 plus libuv. The same engine can live inside different runtimes.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [
          t('ليه `setTimeout` مش جزء من ECMAScript؟', 'Why is `setTimeout` not part of ECMAScript?'),
          t('يعني إيه JIT وإيه هو الـ deoptimization؟', 'What is JIT compilation and what is deoptimization?'),
        ],
        mistakes: [
          t('إنك تقول إن Node \"لغة\" أو \"framework\". هو runtime.', 'Calling Node a \"language\" or a \"framework\". It is a runtime.'),
          t('إنك تقول JavaScript interpreted بس.', 'Claiming JavaScript is purely interpreted.'),
        ],
      },
      {
        q: t('اشرح الفرق بين `async` و `defer` في الـ script tag.', 'Explain the difference between `async` and `defer` on a script tag.'),
        a: t(
          "الاتنين بينزّلوا الملف من غير ما يوقفوا الـ parser. `async` بينفّذ أول ما الملف يوصل، فممكن يقطع الـ parsing ومش بيضمن ترتيب بين الـ scripts. `defer` بيستنى الـ parsing يخلص وبينفّذ بالترتيب قبل `DOMContentLoaded`. `defer` لكود التطبيق، `async` لـ scripts مستقلة زي الـ analytics. والـ module scripts deferred by default.",
          "Both download without blocking the parser. `async` executes as soon as the file arrives, which can interrupt parsing and gives no ordering guarantee. `defer` waits until parsing completes and executes in document order before `DOMContentLoaded`. Use `defer` for application code and `async` for independent scripts like analytics. Module scripts are deferred by default.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('لو script عليه `async` و `defer` الاتنين يحصل إيه؟', 'What if a script has both `async` and `defer`?')],
        mistakes: [t('إنك تقول إن `defer` بيستنى `window.onload` (الصور وغيره).', 'Saying `defer` waits for `window.onload` (images etc.).')],
      },
    ],
    related: ['js-basics-variables-types', 'js-basics-modules', 'js-advanced-execution-context', 'browser-rendering', 'node'],
    realWorld: [
      t('أي bundler زي Vite بيطلّع `<script type="module">` في الـ `index.html` عشان كده بيبقى strict و deferred.', 'Bundlers like Vite emit `<script type="module">` in `index.html`, so your app is strict and deferred by default.'),
      t('الـ libraries اللي بتشتغل على السيرفر والمتصفح (isomorphic) بتعمل runtime detection بـ `typeof window`.', 'Isomorphic libraries that run on both server and browser use `typeof window` checks for runtime detection.'),
      t('الـ Server-Side Rendering في [[nextjs]] بيضرب لو الكود لمس `window` وقت الـ render على السيرفر.', 'Server-side rendering in [[nextjs]] crashes when code touches `window` during a server render.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2. Variables & types
  {
    id: 'js-basics-variables-types',
    title: t('الـ Variables وأنواع البيانات', 'Variables and Data Types'),
    summary: t(
      '`var` و `let` و `const`، الـ 7 primitives والـ object، مشاكل `typeof`، والفرق الجوهري بين النسخ بالقيمة والنسخ بالـ reference.',
      '`var`, `let` and `const`, the 7 primitives plus object, `typeof` quirks, and the crucial difference between copying by value and by reference.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    prerequisites: ['js-basics-intro'],
    objectives: [
      t('تختار بين `const` و `let` صح وتعرف ليه `var` legacy', 'Choose correctly between `const` and `let` and know why `var` is legacy'),
      t('تعدّ الـ 8 data types وتعرف إزاي تكشف كل واحد', 'List the 8 data types and know how to detect each one'),
      t('تفهم غرائب `typeof` خصوصًا `typeof null === "object"`', 'Understand `typeof` quirks, especially `typeof null === "object"`'),
      t('تفرّق بين الـ primitive والـ reference في النسخ والمقارنة والـ mutation', 'Distinguish primitives from references in copying, comparison and mutation'),
      t('تفهم إن `const` بيمنع الـ reassignment مش الـ mutation', 'Understand that `const` prevents reassignment, not mutation'),
    ],
    sections: [
      sec('declarations', t('`var` و `let` و `const`', '`var`, `let` and `const`'), [
        p(
          "الـ variable هو اسم (binding) بيشاور على قيمة. عندك 3 طرق تعرّفه، والفرق بينهم في 3 حاجات: الـ **scope**، والـ **reassignment**، والـ **hoisting**.",
          "A variable is a name (a binding) that points to a value. There are three ways to declare one, and they differ in three things: **scope**, **reassignment**, and **hoisting**.",
        ),
        code('javascript', `
          const shopName = 'Abu Tarek';   // cannot be reassigned
          let ordersToday = 0;            // can be reassigned
          ordersToday = ordersToday + 1;

          if (true) {
            var leaky = 'I escape the block';
            let tight = 'I stay inside';
          }
          console.log(leaky);
          console.log(typeof tight);

          // shopName = 'Other';  // TypeError: Assignment to constant variable.
        `, {
          notes: [
            [1, '`const` لازم يتدّيله قيمة وقت التعريف ومينفعش تعمله reassign.', '`const` must be initialized at declaration and cannot be reassigned.'],
            [6, '`var` function-scoped: الـ block `{}` مابيحبسوش، فبيطلع برّه الـ `if`.', '`var` is function-scoped: a `{}` block does not contain it, so it leaks out of the `if`.'],
            [7, '`let` و `const` block-scoped: موجودين بس جوه الـ `{}`.', '`let` and `const` are block-scoped: they exist only inside the `{}`.'],
            [10, '`typeof` على اسم مش موجود في الـ scope بيرجع `"undefined"` من غير error.', '`typeof` on a name not in scope returns `"undefined"` without throwing.'],
          ],
          output: `
            I escape the block
            undefined
          `,
        }),
        table(
          ['', '`var`', '`let`', '`const`'],
          ['Scope', 'Function', 'Block', 'Block'],
          [t('Reassign', 'Reassign'), t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('Redeclare في نفس الـ scope', 'Redeclare in same scope'), t('أيوه (خطر)', 'Yes (dangerous)'), '`SyntaxError`', '`SyntaxError`'],
          ['Hoisting', t('بيتعمله hoist ويتدّى `undefined`', 'Hoisted, initialized to `undefined`'), t('بيتعمله hoist بس في الـ TDZ', 'Hoisted but in the TDZ'), t('بيتعمله hoist بس في الـ TDZ', 'Hoisted but in the TDZ')],
          [t('بيعمل property على `window` في الـ global', 'Creates `window` property at global level'), t('أيوه', 'Yes'), t('لأ', 'No'), t('لأ', 'No')],
          [t('الاستخدام دلوقتي', 'Use today'), t('legacy بس', 'Legacy only'), t('لما القيمة هتتغير', 'When the value changes'), t('الـ default', 'The default')],
        ),
        p(
          "الـ **TDZ (Temporal Dead Zone)** هي الفترة من أول الـ block لحد سطر الـ declaration؛ أي محاولة توصل لـ `let`/`const` فيها بتضرب `ReferenceError`. ده أحسن من `var` اللي بيرجعلك `undefined` بصمت. هنفصّل ده في [[js-advanced-hoisting]].",
          "The **TDZ (Temporal Dead Zone)** is the span from the start of the block to the declaration line; accessing a `let`/`const` there throws a `ReferenceError`. That beats `var`, which silently gives you `undefined`. We go deeper in [[js-advanced-hoisting]].",
        ),
        code('javascript', `
          console.log(price);   // undefined (var is hoisted + initialized)
          var price = 50;

          try {
            console.log(qty);   // TDZ
            let qty = 2;
          } catch (e) {
            console.log(e.name);
          }
        `, { output: `
          undefined
          ReferenceError
        ` }),
        best(
          "القاعدة: `const` by default، و `let` بس لما تحتاج reassign فعلًا (counter، accumulator). ماتستخدمش `var` في كود جديد. ده بيخلّي اللي بيقرا كودك يعرف فورًا إيه اللي بيتغير.",
          "Rule: `const` by default, `let` only when you truly need reassignment (counters, accumulators). Never use `var` in new code. Readers instantly see what changes.",
        ),
        p(
          "**تسمية المتغيرات**: الاسم لازم يبدأ بحرف أو `_` أو `$`، وcase-sensitive (`total` غير `Total`). العرف: `camelCase` للمتغيرات والـ functions، `PascalCase` للـ classes، و `UPPER_SNAKE_CASE` للثوابت الحقيقية زي `MAX_RETRIES`.",
          "**Naming**: names must start with a letter, `_` or `$`, and are case-sensitive (`total` differs from `Total`). Conventions: `camelCase` for variables and functions, `PascalCase` for classes, and `UPPER_SNAKE_CASE` for true constants like `MAX_RETRIES`.",
        ),
      ]),

      sec('types', t('الـ Data Types: سبعة primitives + object', 'Data types: seven primitives plus object'), [
        p(
          "في JavaScript فيه **8 types** بس. سبعة منهم **primitives** (قيم بسيطة immutable) والتامن **object** (وكل حاجة تانية: arrays، functions، dates، maps... كلها objects).",
          "JavaScript has exactly **8 types**. Seven are **primitives** (simple, immutable values) and the eighth is **object** (everything else: arrays, functions, dates, maps... are all objects).",
        ),
        table(
          ['Type', t('مثال', 'Example'), '`typeof`', t('ملاحظة', 'Note')],
          ['string', "`'koshary'`, `` `Hi ${name}` ``", '"string"', t('UTF-16، immutable', 'UTF-16, immutable')],
          ['number', '`42`, `3.14`, `NaN`, `Infinity`', '"number"', t('64-bit float؛ أمان لحد `2**53 - 1`', '64-bit float; safe up to `2**53 - 1`')],
          ['bigint', '`9007199254740993n`', '"bigint"', t('أعداد صحيحة بأي حجم (ES2020)', 'Arbitrary-size integers (ES2020)')],
          ['boolean', '`true`, `false`', '"boolean"', ''],
          ['undefined', '`undefined`', '"undefined"', t('\"مفيش قيمة اتحطت\"', '\"no value assigned\"')],
          ['null', '`null`', t('\"object\" (bug تاريخي)', '\"object\" (historic bug)'), t('\"مفيش قيمة\" بقصد', 'intentional \"no value\"')],
          ['symbol', "`Symbol('id')`", '"symbol"', t('identifier فريد (ES2015)', 'Unique identifier (ES2015)')],
          ['object', '`{}`, `[]`, `new Date()`, `() => {}`', t('\"object\" أو \"function\"', '\"object\" or \"function\"'), t('reference type', 'Reference type')],
        ),
        code('javascript', `
          console.log(0.1 + 0.2);                 // floating point!
          console.log(0.1 + 0.2 === 0.3);
          console.log(Number.MAX_SAFE_INTEGER);
          console.log(2 ** 53 === 2 ** 53 + 1);   // precision lost
          console.log(2n ** 53n + 1n);            // BigInt is exact
          console.log(typeof NaN, NaN === NaN, Number.isNaN(NaN));
          console.log(1 / 0, -1 / 0);
        `, {
          notes: [
            [1, 'الـ number هو IEEE-754 double، فـ `0.1` مش بيتمثّل بالظبط. للفلوس اشتغل بالقروش كـ integers.', 'Numbers are IEEE-754 doubles, so `0.1` is not exact. For money, work in integer cents/piasters.'],
            [4, 'بعد `2**53` الـ number مابيقدرش يفرّق بين أعداد صحيحة متتالية.', 'Beyond `2**53` numbers cannot distinguish consecutive integers.'],
            [5, 'الـ BigInt بالـ suffix `n`، ومينفعش تخلطه مع number في عملية واحدة من غير تحويل.', 'BigInt uses the `n` suffix and cannot be mixed with number in one operation without conversion.'],
            [6, '`NaN` هو القيمة الوحيدة اللي مش بتساوي نفسها. استخدم `Number.isNaN`.', '`NaN` is the only value not equal to itself. Use `Number.isNaN`.'],
          ],
          output: `
            0.30000000000000004
            false
            9007199254740991
            true
            9007199254740993n
            number false true
            Infinity -Infinity
          `,
        }),
        version('`bigint` و `globalThis` ES2020؛ `symbol` ES2015.', '`bigint` and `globalThis` are ES2020; `symbol` is ES2015.'),
        h('`undefined` مقابل `null`', '`undefined` vs `null`'),
        p(
          "`undefined` معناها \"لسه محدش حط قيمة\": variable متعرّف من غير قيمة، property مش موجودة، parameter ماتبعتش، function مارجعتش حاجة. `null` معناها \"أنا *قاصد* إن مفيش قيمة\"، يعني انت كمبرمج اللي بتحطها. زي طلب في المطعم: `undefined` لسه ماختارتش، `null` قلت للجرسون \"مش عايز حلو\".",
          "`undefined` means \"nothing has been assigned yet\": a declared variable without a value, a missing property, an omitted parameter, a function with no return. `null` means \"I *intentionally* have no value\": something you as the programmer assign. Restaurant analogy: `undefined` is not having chosen yet; `null` is telling the waiter \"no dessert\".",
        ),
      ]),

      sec('typeof', t('`typeof` وغرائبه', '`typeof` and its quirks'), [
        code('javascript', `
          console.log(typeof 'hi');          // string
          console.log(typeof 42);            // number
          console.log(typeof undefined);     // undefined
          console.log(typeof null);          // object  <- bug
          console.log(typeof []);            // object  <- arrays are objects
          console.log(typeof {});            // object
          console.log(typeof function () {});// function <- special case
          console.log(typeof class {});      // function
          console.log(typeof Symbol());      // symbol
          console.log(typeof 10n);           // bigint
        `, {
          notes: [
            [4, 'bug من أول implementation سنة 1995: الـ null كان tag بتاعه صفر زي الـ objects. ماينفعش يتصلّح عشان هيكسر الويب.', 'A bug from the first 1995 implementation: null shared the object type tag (zero). It cannot be fixed without breaking the web.'],
            [5, 'عشان تعرف array استخدم `Array.isArray(x)`.', 'To detect an array use `Array.isArray(x)`.'],
            [7, 'الـ functions objects بس `typeof` بيميّزها عشان تقدر تعرف إن الحاجة callable.', 'Functions are objects, but `typeof` singles them out so you can tell something is callable.'],
          ],
          output: `
            string
            number
            undefined
            object
            object
            object
            function
            function
            symbol
            bigint
          `,
        }),
        p(
          "عشان كده الـ checks الصح للحالات الشائعة:",
          "So the correct checks for common cases are:",
        ),
        table(
          [t('عايز تعرف', 'You want to know'), t('استخدم', 'Use'), t('ماتستخدمش', 'Avoid')],
          [t('null', 'null'), '`x === null`', '`typeof x === "object"`'],
          [t('null أو undefined', 'null or undefined'), '`x == null` / `x ?? fallback`', '`!x` (catches `0` and `""`)'],
          ['array', '`Array.isArray(x)`', '`typeof x`'],
          [t('object عادي مش null', 'Non-null object'), '`typeof x === "object" && x !== null`', '`typeof x === "object"`'],
          ['NaN', '`Number.isNaN(x)`', '`x === NaN`, `isNaN("abc")`'],
          [t('عدد صحيح', 'Integer'), '`Number.isInteger(x)`', '`x % 1 === 0` (true for strings like "4")'],
        ),
        mistake(
          "`if (typeof user === 'object') user.name` هيضرب `TypeError: Cannot read properties of null` لو `user` بـ `null`. دايمًا ضيف `&& user !== null` أو استخدم `user?.name`.",
          "`if (typeof user === 'object') user.name` throws `TypeError: Cannot read properties of null` when `user` is `null`. Always add `&& user !== null` or use `user?.name`.",
        ),
      ]),

      sec('value-vs-reference', t('Primitive مقابل Reference', 'Primitive vs reference'), [
        p(
          "ده أهم مفهوم في الدرس. لما تعمل `b = a`: لو `a` **primitive**، `b` بياخد **نسخة من القيمة** وكل واحد مستقل. لو `a` **object**، `b` بياخد **نسخة من الـ reference** (العنوان)، يعني الاتنين بيشاوروا على **نفس الـ object** في الـ heap. أي mutation من ناحية هتبان من الناحية التانية.",
          "This is the key concept of the lesson. When you write `b = a`: if `a` is a **primitive**, `b` gets **a copy of the value** and the two are independent. If `a` is an **object**, `b` gets **a copy of the reference** (the address), so both point to **the same object** in the heap. A mutation through one is visible through the other.",
        ),
        diagram(t(`
          flowchart LR
            subgraph STACK["الـ Bindings"]
              a["a = 10"]
              b["b = 10 نسخة مستقلة"]
              o1["order1 = ref #A1"]
              o2["order2 = ref #A1"]
            end
            subgraph HEAP["الـ Heap"]
              OBJ["#A1: { dish: 'fool', qty: 3 }"]
            end
            o1 --> OBJ
            o2 --> OBJ
        `, `
          flowchart LR
            subgraph STACK["Bindings"]
              a["a = 10"]
              b["b = 10 independent copy"]
              o1["order1 = ref #A1"]
              o2["order2 = ref #A1"]
            end
            subgraph HEAP["Heap"]
              OBJ["#A1: { dish: 'fool', qty: 3 }"]
            end
            o1 --> OBJ
            o2 --> OBJ
        `), t('الـ primitives بتتنسخ؛ الـ objects بيتنسخ الـ reference بتاعها بس', 'Primitives are copied; objects only have their reference copied')),
        code('javascript', `
          let a = 10;
          let b = a;
          b = 20;
          console.log(a, b);

          const order1 = { dish: 'fool', qty: 1 };
          const order2 = order1;
          order2.qty = 3;
          console.log(order1.qty);

          console.log({ x: 1 } === { x: 1 });
          console.log(order1 === order2);

          const copy = { ...order1 };          // shallow copy
          copy.qty = 99;
          console.log(order1.qty, copy.qty);
        `, {
          notes: [
            [3, 'تغيير `b` ملوش أي أثر على `a`، كل واحد ليه قيمته.', 'Changing `b` has no effect on `a`; each holds its own value.'],
            [8, 'بنعمل mutation للـ object المشترك، فـ `order1` شايف التغيير.', 'We mutate the shared object, so `order1` sees the change.'],
            [11, 'الـ objects بتتقارن بالـ identity (نفس الـ reference؟) مش بالمحتوى.', 'Objects are compared by identity (same reference?), not by content.'],
            [14, 'الـ spread بيعمل object جديد، فالتعديل عليه مش بيأثر على الأصل (في المستوى الأول بس).', 'Spread creates a new object, so changes do not affect the original (top level only).'],
          ],
          output: `
            10 20
            3
            false
            true
            3 99
          `,
        }),
        h('`const` مش معناها immutable', '`const` does not mean immutable'),
        code('javascript', `
          const cart = ['bread'];
          cart.push('falafel');         // OK: mutating the array
          console.log(cart);
          // cart = [];                 // TypeError: reassigning the binding

          const frozen = Object.freeze({ total: 100 });
          frozen.total = 0;             // ignored (TypeError in strict mode)
          console.log(frozen.total);
        `, {
          notes: [
            [2, '`const` بيقفل الـ binding (السهم)، مش الـ object اللي في الآخر.', '`const` locks the binding (the arrow), not the object at the end of it.'],
            [6, '`Object.freeze` هو اللي بيمنع الـ mutation، وده shallow كمان. التفاصيل في [[js-basics-objects]].', '`Object.freeze` is what prevents mutation, and it is shallow. Details in [[js-basics-objects]].'],
          ],
          output: `
            [ 'bread', 'falafel' ]
            100
          `,
        }),
        h('Function arguments', 'Function arguments'),
        p(
          "JavaScript دايمًا **pass by value**، بس لما الـ value تكون reference فالـ function بتقدر تعمل mutate للـ object الأصلي، لكن مش هتقدر تخلّي الـ variable اللي برّه يشاور على object تاني. ده اسمه أحيانًا *call by sharing*.",
          "JavaScript is always **pass by value**, but when the value is a reference the function can mutate the original object, yet it cannot make the outer variable point to a different object. This is sometimes called *call by sharing*.",
        ),
        code('javascript', `
          function addTip(bill) { bill.total += 10; }
          function replace(bill) { bill = { total: 0 }; }

          const bill = { total: 100 };
          addTip(bill);
          replace(bill);
          console.log(bill.total);
        `, {
          notes: [
            [1, 'mutation للـ object المشترك: بيأثر على الأصل.', 'Mutates the shared object: affects the original.'],
            [2, 'reassign للـ parameter المحلي بس: الأصل مايتأثرش.', 'Reassigns only the local parameter: the original is untouched.'],
          ],
          output: '110',
        }),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          js: `
            const values = [42, 'hi', true, null, undefined, 10n, Symbol('id'), {}, [], () => {}];
            for (const v of values) {
              const label = Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
              console.log(String(v), '->', typeof v, '| real:', label);
            }

            // reference sharing
            const menu = { items: ['tea'] };
            const alias = menu;
            const shallow = { ...menu };
            const deep = structuredClone(menu);
            alias.items.push('coffee');
            console.log('menu:', menu.items, 'shallow:', shallow.items, 'deep:', deep.items);
          `,
        }),
        info(
          "لاحظ إن `shallow.items` اتأثر برضه! الـ spread نسخ الـ object الخارجي بس، والـ array جوه لسه reference مشترك. `structuredClone` بيعمل deep copy.",
          "Notice `shallow.items` changed too! Spread copied only the outer object; the inner array is still a shared reference. `structuredClone` makes a deep copy.",
        ),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تفتكر إن `const arr = []` معناها إن الـ array مايتعدلش، فتستغرب لما function تانية تعمل `push` فيه.",
          "Thinking `const arr = []` makes the array unmodifiable, then being surprised when another function `push`es into it.",
        ),
        mistake(
          "تقارن objects أو arrays بـ `===` عشان تشوف المحتوى متساوي (`[1] === [1]` بـ `false`). قارن field by field أو استخدم utility زي `isEqual`.",
          "Comparing objects or arrays with `===` to check equal content (`[1] === [1]` is `false`). Compare field by field or use a utility such as `isEqual`.",
        ),
        mistake(
          "تعمل mutation لـ state جاي من برّه (props في React مثلًا) فيحصل bugs غريبة لأن الـ reference هو هو والـ framework مش واخد باله إن حاجة اتغيرت.",
          "Mutating state passed in from outside (e.g. React props), causing weird bugs because the reference is unchanged and the framework does not notice anything changed.",
        ),
        best(
          "اتعامل مع الـ objects كإنها immutable: بدل ما تعدّل، اعمل نسخة جديدة بالتعديل (`{ ...obj, qty: 3 }`). ده أساس [[react]] و [[js-basics-destructuring-spread]].",
          "Treat objects as immutable: instead of mutating, create a new copy with the change (`{ ...obj, qty: 3 }`). This is the foundation of [[react]] and [[js-basics-destructuring-spread]].",
        ),
        best(
          "للفلوس: خزّنها integers بأصغر وحدة (قروش) أو استخدم `Intl.NumberFormat` للعرض بس، عشان تتجنب أخطاء الـ floating point.",
          "For money: store integers in the smallest unit (cents/piasters) and use `Intl.NumberFormat` only for display, avoiding floating-point errors.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`typeof null` بيرجع إيه؟', 'What does `typeof null` return?'),
        options: [t('`"null"`', '`"null"`'), t('`"object"`', '`"object"`'), t('`"undefined"`', '`"undefined"`'), t('بيضرب error', 'It throws')],
        answer: 1,
        explanation: t('bug تاريخي من 1995 اتساب عشان الـ backward compatibility. استخدم `x === null`.', 'A historic 1995 bug kept for backward compatibility. Use `x === null`.'),
        difficulty: 'beginner',
      },
      {
        q: t('`const a = [1]; a.push(2);` إيه النتيجة؟', '`const a = [1]; a.push(2);` what happens?'),
        options: [t('TypeError', 'TypeError'), t('`a` بقت `[1, 2]`', '`a` becomes `[1, 2]`'), t('`a` لسه `[1]`', '`a` stays `[1]`'), t('SyntaxError', 'SyntaxError')],
        answer: 1,
        explanation: t('`const` بيمنع الـ reassignment بس؛ الـ array نفسه mutable.', '`const` only prevents reassignment; the array itself is mutable.'),
        difficulty: 'beginner',
      },
      {
        q: t('`let x = { n: 1 }; let y = x; y = { n: 2 };` قيمة `x.n` كام؟', '`let x = { n: 1 }; let y = x; y = { n: 2 };` what is `x.n`?'),
        options: [t('1', '1'), t('2', '2'), t('undefined', 'undefined'), t('error', 'error')],
        answer: 0,
        explanation: t('`y` اتعمله reassign لـ object جديد؛ ده مش mutation للـ object القديم.', '`y` was reassigned to a new object; that is not a mutation of the old one.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحد من دول **مش** primitive؟', 'Which of these is **not** a primitive?'),
        options: [t('`Symbol()`', '`Symbol()`'), t('`10n`', '`10n`'), t('`null`', '`null`'), t('`function(){}`', '`function(){}`')],
        answer: 3,
        explanation: t('الـ functions objects (callable objects) حتى لو `typeof` بيقول `"function"`.', 'Functions are (callable) objects, even though `typeof` says `"function"`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه اللي بيطبعه `console.log(v); let v = 1;`؟', 'What does `console.log(v); let v = 1;` print?'),
        options: [t('`undefined`', '`undefined`'), t('`1`', '`1`'), t('`ReferenceError`', '`ReferenceError`'), t('`null`', '`null`')],
        answer: 2,
        explanation: t('الـ `let` في الـ TDZ لحد سطر التعريف.', 'The `let` binding is in the TDZ until its declaration line.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اكتب `getType` دقيقة', 'Write an accurate `getType`'),
        difficulty: 'beginner',
        requirements: [
          t('function `getType(value)` ترجّع string واحد من: `null`, `array`, `function`, `date`, `object`, أو نتيجة `typeof` للـ primitives.', 'A function `getType(value)` returning one of: `null`, `array`, `function`, `date`, `object`, or the `typeof` result for primitives.'),
          t('`getType(null)` لازم يرجّع `"null"` مش `"object"`.', '`getType(null)` must return `"null"`, not `"object"`.'),
          t('`getType(NaN)` يرجّع `"nan"`.', '`getType(NaN)` returns `"nan"`.'),
        ],
        hints: [t('اعمل check على `null` الأول قبل `typeof`.', 'Check for `null` before `typeof`.'), t('`x instanceof Date` أو `Object.prototype.toString.call(x)`.', '`x instanceof Date` or `Object.prototype.toString.call(x)`.')],
        expected: t('`getType([]) -> "array"`، `getType(new Date()) -> "date"`، `getType(5n) -> "bigint"`.', '`getType([]) -> "array"`, `getType(new Date()) -> "date"`, `getType(5n) -> "bigint"`.'),
        solution: {
          lang: 'javascript',
          code: `function getType(value) {
  if (value === null) return 'null';
  if (Number.isNaN(value)) return 'nan';
  if (Array.isArray(value)) return 'array';
  if (value instanceof Date) return 'date';
  return typeof value; // string, number, bigint, boolean, undefined, symbol, function, object
}

console.log(getType(null));        // null
console.log(getType([1, 2]));      // array
console.log(getType(new Date()));  // date
console.log(getType(() => {}));    // function
console.log(getType(NaN));         // nan
console.log(getType({}));          // object`,
        },
        explanation: t(
          "الترتيب مهم: `null` الأول لأن `typeof null` غلط، وبعدين `NaN` لأن `typeof NaN` بـ `\"number\"`. `Number.isNaN` مش بيعمل coercion فـ `Number.isNaN('abc')` بـ `false` (عكس `isNaN` القديمة). `Array.isArray` شغالة حتى مع arrays جاية من iframe تاني، عكس `instanceof Array`.",
          "Order matters: `null` first because `typeof null` is wrong, then `NaN` because `typeof NaN` is `\"number\"`. `Number.isNaN` does not coerce, so `Number.isNaN('abc')` is `false` (unlike legacy `isNaN`). `Array.isArray` works even for arrays from another iframe, unlike `instanceof Array`.",
        ),
      },
      {
        title: t('صلّح bug الـ shared reference', 'Fix the shared-reference bug'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك `const defaults = { size: \"M\", extras: [] }` وfunction `createOrder()` بترجّع `defaults` وبعدين بتعمل `push` في `extras`.', 'You have `const defaults = { size: \"M\", extras: [] }` and `createOrder()` returns `defaults` then code `push`es into `extras`.'),
          t('اكتب `createOrder()` بحيث كل order ليه `extras` مستقلة ومايتأثرش `defaults`.', 'Write `createOrder()` so each order has its own `extras` and `defaults` is never affected.'),
        ],
        hints: [t('الـ spread shallow؛ لازم تنسخ الـ array كمان.', 'Spread is shallow; you must copy the array too.')],
        expected: t('بعد إنشاء أوردرين وإضافة extras، `defaults.extras` لسه `[]`.', 'After creating two orders and adding extras, `defaults.extras` is still `[]`.'),
        solution: {
          lang: 'javascript',
          code: `const defaults = { size: 'M', extras: [] };

function createOrder() {
  return { ...defaults, extras: [...defaults.extras] };
  // or: return structuredClone(defaults);
}

const a = createOrder();
const b = createOrder();
a.extras.push('cheese');
console.log(a.extras, b.extras, defaults.extras); // [ 'cheese' ] [] []`,
        },
        explanation: t(
          "`{ ...defaults }` لوحده كان هيعمل object جديد بس `extras` جواه نفس الـ array، فالـ push هيوصل لكل الأوردرات. لازم ننسخ كل مستوى nested أو نستخدم `structuredClone` للـ deep copy.",
          "`{ ...defaults }` alone creates a new object but `extras` would still be the same array, so a push would leak into every order. You must copy each nested level or use `structuredClone` for a deep copy.",
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين `var` و `let` و `const`.', 'Explain the differences between `var`, `let` and `const`.'),
        a: t(
          "`var` function-scoped، ينفع يتعمله redeclare، بيتعمله hoist ويتدّى `undefined`، وفي الـ global scope بيعمل property على `window`. `let` و `const` block-scoped، في الـ TDZ لحد سطر التعريف، ومينفعش redeclare. `const` كمان مينفعش reassign بس الـ object اللي بيشاور عليه لسه mutable. في الكود الحديث: `const` default و `let` للقيم اللي بتتغير.",
          "`var` is function-scoped, can be redeclared, is hoisted and initialized to `undefined`, and at global scope becomes a `window` property. `let` and `const` are block-scoped, live in the TDZ until their declaration, and cannot be redeclared. `const` also cannot be reassigned, although the object it points to remains mutable. In modern code: `const` by default, `let` for values that change.",
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('إيه هي الـ TDZ وليه هي مفيدة؟', 'What is the TDZ and why is it useful?'), t('إيه مشكلة `var` في الـ loops مع الـ callbacks؟', 'What is the problem with `var` in loops with callbacks?')],
        mistakes: [t('إنك تقول إن `let` و `const` مش بيتعملهم hoist خالص.', 'Saying `let` and `const` are not hoisted at all.'), t('إنك تقول إن `const` بيعمل الـ object immutable.', 'Saying `const` makes objects immutable.')],
      },
      {
        q: t('JavaScript pass by value ولا pass by reference؟', 'Is JavaScript pass by value or pass by reference?'),
        a: t(
          "دايمًا pass by value. بس في حالة الـ objects، الـ value اللي بتتبعت هي الـ reference نفسه. فالـ function تقدر تعمل mutate للـ object (التغيير بيبان برّه) لكن لو عملت reassign للـ parameter مش هيأثر على الـ variable الأصلي. ده اسمه call by sharing.",
          "Always pass by value. For objects, the value passed is the reference itself. So a function can mutate the object (the change is visible outside), but reassigning the parameter does not affect the caller's variable. This is called call by sharing.",
        ),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'javascript', code: `function f(o) { o.x = 1; o = { x: 2 }; }
const obj = {};
f(obj);
console.log(obj.x); // 1` },
        followUps: [t('إزاي تمنع الـ function إنها تعدّل الـ object؟', 'How do you prevent a function from mutating an object?')],
        mistakes: [t('إنك تقول \"الـ objects pass by reference\" من غير ما تفرّق بين mutation و reassignment.', 'Saying \"objects are passed by reference\" without distinguishing mutation from reassignment.')],
      },
      {
        q: t('ليه `0.1 + 0.2 !== 0.3` وإزاي تتعامل معاها؟', 'Why is `0.1 + 0.2 !== 0.3` and how do you deal with it?'),
        a: t(
          "الـ number في JS هو IEEE-754 double precision، و `0.1` مالهاش تمثيل binary دقيق فبيحصل rounding error. الحلول: تقارن بـ tolerance (`Math.abs(a - b) < Number.EPSILON`)، تشتغل بـ integers (قروش)، أو تستخدم library decimal للحسابات المالية. ودي مش مشكلة JavaScript لوحدها، أي لغة بتستخدم doubles.",
          "JS numbers are IEEE-754 double precision, and `0.1` has no exact binary representation, so rounding errors occur. Solutions: compare with a tolerance (`Math.abs(a - b) < Number.EPSILON`), work with integers (cents), or use a decimal library for financial math. This is not unique to JavaScript; any language using doubles behaves this way.",
        ),
        level: 'junior',
        kind: 'concept',
        mistakes: [t('إنك تقول إن ده bug في JavaScript.', 'Calling it a JavaScript bug.')],
      },
    ],
    related: ['js-basics-intro', 'js-basics-operators-conditionals', 'js-basics-objects', 'js-advanced-hoisting', 'js-advanced-memory'],
    realWorld: [
      t('الـ state في [[react]] لازم يتحدّث immutably لأن React بيقارن الـ references بـ `Object.is` عشان يقرر يعمل re-render.', 'State in [[react]] must be updated immutably because React compares references with `Object.is` to decide on re-rendering.'),
      t('الـ IDs الكبيرة (زي tweet IDs) بترجع من الـ APIs كـ strings عشان تتخطى حد `Number.MAX_SAFE_INTEGER`.', 'Large IDs (like tweet IDs) are returned by APIs as strings to avoid exceeding `Number.MAX_SAFE_INTEGER`.'),
      t('الـ e-commerce systems بتخزّن الأسعار integers بالقروش عشان تتجنب الـ floating point.', 'E-commerce systems store prices as integer cents to avoid floating-point errors.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 3. Operators, coercion, conditionals
  {
    id: 'js-basics-operators-conditionals',
    title: t('الـ Operators والـ Type Coercion والـ Conditionals', 'Operators, Type Coercion and Conditionals'),
    summary: t(
      'كل الـ operators المهمة، إزاي JavaScript بتحوّل الأنواع من وراك، `==` مقابل `===`، truthy و falsy، وإزاي تكتب conditions نضيفة بالـ guard clauses.',
      'The essential operators, how JavaScript converts types behind your back, `==` vs `===`, truthy and falsy, and writing clean conditions with guard clauses.',
    ),
    difficulty: 'beginner',
    minutes: 24,
    prerequisites: ['js-basics-variables-types'],
    objectives: [
      t('تستخدم الـ arithmetic والـ assignment والـ comparison والـ logical operators صح', 'Use arithmetic, assignment, comparison and logical operators correctly'),
      t('تتوقع نتيجة الـ implicit coercion خصوصًا مع `+` والـ strings', 'Predict implicit coercion results, especially `+` with strings'),
      t('تعرف الـ 8 falsy values وتفهم إن `&&` و `||` بيرجعوا operand مش boolean', 'Know the 8 falsy values and understand that `&&` and `||` return an operand, not a boolean'),
      t('تختار بين `if/else` و `switch` والـ ternary والـ lookup object', 'Choose between `if/else`, `switch`, the ternary and a lookup object'),
      t('تكتب guard clauses بدل الـ nested ifs', 'Write guard clauses instead of nested ifs'),
    ],
    sections: [
      sec('operators', t('الـ Operators الأساسية', 'Core operators'), [
        code('javascript', `
          // Arithmetic
          console.log(7 + 2, 7 - 2, 7 * 2, 7 / 2, 7 % 2, 2 ** 10);
          console.log(-7 % 3);          // sign follows the dividend

          // Increment: prefix vs postfix
          let n = 5;
          console.log(n++, n);          // returns old value, then increments
          console.log(++n, n);          // increments, then returns new value

          // Compound assignment
          let total = 100;
          total += 20;   // total = total + 20
          total *= 0.9;  // apply 10% discount
          console.log(total);
        `, {
          notes: [
            [3, '`%` هو remainder مش modulo: الإشارة بتمشي مع الـ dividend، فـ `-7 % 3` بـ `-1` مش `2`.', '`%` is remainder, not modulo: the sign follows the dividend, so `-7 % 3` is `-1`, not `2`.'],
            [7, '`n++` بيرجّع القيمة القديمة (5) وبعدين يزوّد.', '`n++` returns the old value (5) and then increments.'],
            [8, '`++n` بيزوّد الأول ويرجّع الجديدة.', '`++n` increments first and returns the new value.'],
          ],
          output: `
            9 5 14 3.5 1 1024
            -1
            5 6
            7 7
            108
          `,
        }),
        h('Comparison operators', 'Comparison operators'),
        p(
          "`>` و `<` و `>=` و `<=` بيقارنوا أرقام، ولو الطرفين strings بيقارنوا lexicographically (حرف حرف بالـ UTF-16 code unit). عشان كده `'10' < '9'` بـ `true` لأن `'1'` أقل من `'9'`. ولو طرف string وطرف number، الـ string بيتحوّل لرقم.",
          "`>`, `<`, `>=`, `<=` compare numbers; when both sides are strings they compare lexicographically (code unit by code unit). That is why `'10' < '9'` is `true`: `'1'` sorts before `'9'`. If one side is a string and the other a number, the string is converted to a number.",
        ),
        code('javascript', `
          console.log('10' < '9');    // string vs string
          console.log('10' < 9);      // string converted to number
          console.log('apple' < 'banana', 'Zebra' < 'apple');
          console.log(null >= 0, null == 0);
        `, {
          notes: [
            [3, 'الحروف الكابيتال code units بتاعتها أقل من الـ lowercase. للترتيب الصح للبشر استخدم `localeCompare`.', 'Uppercase letters have lower code units than lowercase. For human sorting use `localeCompare`.'],
            [4, 'غرابة مشهورة: `>=` بيحوّل `null` لـ `0`، لكن `==` ليه قواعد خاصة لـ `null` فمش بيساوي `0`.', 'Famous oddity: `>=` converts `null` to `0`, but `==` has special rules for `null`, so it does not equal `0`.'],
          ],
          output: `
            true
            false
            true true
            true false
          `,
        }),
        h('Operator precedence', 'Operator precedence'),
        p(
          "الـ precedence بيحدد مين يتنفذ الأول: `**` ثم `* / %` ثم `+ -` ثم الـ comparisons ثم `===` ثم `&&` ثم `||` و `??` ثم `? :` ثم الـ assignment. `**` الوحيد right-associative من الـ arithmetic: `2 ** 3 ** 2` = `2 ** 9` = `512`. لو مش متأكد، حط أقواس؛ القارئ مش لازم يحفظ الجدول.",
          "Precedence decides what runs first: `**`, then `* / %`, then `+ -`, then comparisons, then `===`, then `&&`, then `||` and `??`, then `? :`, then assignment. `**` is the only right-associative arithmetic operator: `2 ** 3 ** 2` equals `2 ** 9`, which is `512`. When in doubt, add parentheses; readers should not need to memorize the table.",
        ),
        warn(
          "مينفعش تخلط `??` مع `||` أو `&&` من غير أقواس: `a || b ?? c` بيضرب `SyntaxError`. لازم تكتب `(a || b) ?? c`.",
          "You cannot mix `??` with `||` or `&&` without parentheses: `a || b ?? c` is a `SyntaxError`. Write `(a || b) ?? c`.",
        ),
      ]),

      sec('coercion', t('الـ Type Coercion', 'Type coercion'), [
        p(
          "الـ **coercion** هو تحويل قيمة من type لـ type تاني. **Explicit** لما انت تطلبه (`Number('42')`)، و **implicit** لما الـ operator يعمله لوحده (`'5' * 2`). JavaScript بتحوّل لـ 3 أنواع بس: **string** أو **number** أو **boolean**.",
          "**Coercion** is converting a value from one type to another. It is **explicit** when you ask for it (`Number('42')`) and **implicit** when an operator does it on its own (`'5' * 2`). JavaScript only ever converts to three types: **string**, **number**, or **boolean**.",
        ),
        h('`+` حالة خاصة', '`+` is special'),
        p(
          "`+` هو الـ operator الوحيد اللي بيشتغل للأرقام والـ strings. القاعدة: لو **أي طرف** string (بعد تحويل الـ objects لـ primitives)، بيبقى concatenation. باقي الـ arithmetic operators (`- * / %`) دايمًا بيحوّلوا لـ number.",
          "`+` is the only operator that works for both numbers and strings. Rule: if **either side** is a string (after converting objects to primitives), it concatenates. All other arithmetic operators (`- * / %`) always convert to number.",
        ),
        code('javascript', `
          console.log('5' + 2);        // concatenation
          console.log('5' - 2);        // numeric
          console.log('5' * '2');
          console.log(1 + 2 + '3');    // left to right!
          console.log('1' + 2 + 3);
          console.log(+'42', +'', +'12px', +true, +null, +undefined);
          console.log([] + []);
          console.log([1, 2] + 3);
        `, {
          notes: [
            [4, 'بيتقيّم من الشمال لليمين: `1 + 2` = `3` (رقم) وبعدين `3 + \'3\'` = `\'33\'`.', 'Evaluated left to right: `1 + 2` gives `3` (number), then `3 + \'3\'` gives `\'33\'`.'],
            [5, 'هنا أول عملية بقت string، فكل اللي بعدها concatenation.', 'Here the first step already yields a string, so everything after concatenates.'],
            [6, 'الـ unary `+` بيحوّل لـ number. `\'\'` بتبقى `0` و `\'12px\'` بتبقى `NaN` و `undefined` بيبقى `NaN`.', 'Unary `+` converts to number. `\'\'` becomes `0`, `\'12px\'` becomes `NaN`, `undefined` becomes `NaN`.'],
            [8, 'الـ array بيتحوّل لـ string `\'1,2\'` فبيحصل concatenation.', 'The array converts to the string `\'1,2\'`, so concatenation happens.'],
          ],
          output: `
            52
            3
            10
            33
            123
            42 0 NaN 1 0 NaN

            1,23
          `,
        }),
        h('Explicit conversion', 'Explicit conversion'),
        table(
          [t('عايز', 'Goal'), t('الطريقة', 'How'), t('ملاحظات', 'Notes')],
          [t('string لرقم (صارم)', 'String to number (strict)'), '`Number(s)`', t('`Number(\"12px\")` بـ `NaN`، `Number(\"\")` بـ `0`', '`Number(\"12px\")` is `NaN`, `Number(\"\")` is `0`')],
          [t('string لرقم (متساهل)', 'String to number (lenient)'), '`parseInt(s, 10)`, `parseFloat(s)`', t('بيقرا لحد أول حرف مش رقم: `parseInt(\"12px\", 10)` بـ `12`', 'Reads until the first non-digit: `parseInt(\"12px\", 10)` is `12`')],
          [t('أي حاجة لـ string', 'Anything to string'), '`String(x)`, `` `${x}` ``', t('`String(null)` بـ `\"null\"`؛ `x.toString()` بيضرب مع null', '`String(null)` is `\"null\"`; `x.toString()` throws on null')],
          [t('أي حاجة لـ boolean', 'Anything to boolean'), '`Boolean(x)`, `!!x`', t('بيتبع جدول الـ falsy', 'Follows the falsy table')],
        ),
        mistake(
          "`parseInt('08')` كويس، لكن `parseInt(0.0000005)` بـ `5` لأن الرقم بيتحوّل لـ string `'5e-7'` الأول. ودايمًا ابعت الـ radix `10`. وماتستخدمش `parseInt` على حاجة مش string.",
          "`parseInt('08')` is fine, but `parseInt(0.0000005)` returns `5` because the number becomes the string `'5e-7'` first. Always pass radix `10`, and never call `parseInt` on non-strings.",
        ),
        h('Truthy و Falsy', 'Truthy and falsy'),
        p(
          "في أي مكان محتاج boolean (`if`، `while`، `!`، `&&`، `||`، `? :`) القيمة بتتحوّل لـ boolean. فيه **8 قيم falsy بس**، وأي حاجة غيرهم truthy:",
          "Anywhere a boolean is needed (`if`, `while`, `!`, `&&`, `||`, `? :`) the value is converted to boolean. There are **only 8 falsy values**; everything else is truthy:",
        ),
        code('javascript', `
          const falsy = [false, 0, -0, 0n, '', null, undefined, NaN];
          console.log(falsy.map(Boolean));

          const surprises = ['0', 'false', ' ', [], {}, () => {}, -1, Infinity];
          console.log(surprises.map(Boolean));
        `, {
          notes: [
            [1, 'احفظهم: false، 0، -0، 0n، string فاضي، null، undefined، NaN. (فيه حالة تاسعة تاريخية `document.all` بس انساها.)', 'Memorize them: false, 0, -0, 0n, empty string, null, undefined, NaN. (A ninth legacy case, `document.all`, can be ignored.)'],
            [4, 'الـ string `\'0\'` والـ array الفاضي والـ object الفاضي كلهم **truthy**.', 'The string `\'0\'`, the empty array and the empty object are all **truthy**.'],
          ],
          output: `
            [ false, false, false, false, false, false, false, false ]
            [ true, true, true, true, true, true, true, true ]
          `,
        }),
        mistake(
          "`if (cart.items)` عشان تشوف الـ cart فاضية ولا لأ. الـ `[]` truthy، فالشرط هيبقى `true` دايمًا. الصح `if (cart.items.length > 0)`.",
          "`if (cart.items)` to check whether a cart is empty. `[]` is truthy, so the condition is always `true`. Use `if (cart.items.length > 0)`.",
        ),
      ]),

      sec('equality', t('`==` مقابل `===`', '`==` vs `===`'), [
        p(
          "`===` (**strict equality**) بيقارن من غير أي تحويل: لو الـ types مختلفة يرجّع `false` على طول. `==` (**loose equality**) بيعمل coercion قبل المقارنة بقواعد معقدة (Abstract Equality Algorithm). الـ `!==` و `!=` نفس الكلام.",
          "`===` (**strict equality**) compares without any conversion: different types return `false` immediately. `==` (**loose equality**) coerces first using complex rules (the IsLooselyEqual algorithm). Same for `!==` and `!=`.",
        ),
        diagram(t(`
          flowchart TD
            A["x == y"] --> B{"نفس الـ type؟"}
            B -->|"أيوه"| C["قارن زي ==="]
            B -->|"لأ"| D{"واحد null والتاني undefined؟"}
            D -->|"أيوه"| T["true"]
            D -->|"لأ"| E{"واحد فيهم null أو undefined؟"}
            E -->|"أيوه"| F["false"]
            E -->|"لأ"| G{"فيه boolean؟"}
            G -->|"أيوه"| H["حوّل الـ boolean لرقم وكرّر"]
            G -->|"لأ"| I{"string مع number؟"}
            I -->|"أيوه"| J["حوّل الـ string لرقم وكرّر"]
            I -->|"لأ"| K{"object مع primitive؟"}
            K -->|"أيوه"| L["حوّل الـ object لـ primitive وكرّر"]
            K -->|"لأ"| F
        `, `
          flowchart TD
            A["x == y"] --> B{"Same type?"}
            B -->|"yes"| C["Compare like ==="]
            B -->|"no"| D{"One null and other undefined?"}
            D -->|"yes"| T["true"]
            D -->|"no"| E{"Either null or undefined?"}
            E -->|"yes"| F["false"]
            E -->|"no"| G{"Any boolean?"}
            G -->|"yes"| H["Convert boolean to number, repeat"]
            G -->|"no"| I{"string with number?"}
            I -->|"yes"| J["Convert string to number, repeat"]
            I -->|"no"| K{"object with primitive?"}
            K -->|"yes"| L["Convert object to primitive, repeat"]
            K -->|"no"| F
        `), t('تبسيط لخوارزمية `==` (الـ BigInt والـ Symbol متشالين للتبسيط)', 'A simplified view of the `==` algorithm (BigInt and Symbol omitted)')),
        code('javascript', `
          console.log(0 == '');          // '' -> 0
          console.log('0' == false);     // false -> 0, '0' -> 0
          console.log('' == false);
          console.log([] == false);      // [] -> '' -> 0
          console.log(null == 0);        // null only equals undefined
          console.log(null == undefined);
          console.log(NaN == NaN);
          console.log('1' === 1, 1 === 1);
          console.log(Object.is(NaN, NaN), Object.is(0, -0), 0 === -0);
        `, {
          notes: [
            [4, 'الـ array بيتحوّل لـ `\'\'` وبعدين لـ `0`، والـ `false` لـ `0`. فـ `[] == false` بـ `true` مع إن `[]` truthy!', 'The array becomes `\'\'` then `0`; `false` becomes `0`. So `[] == false` is `true` even though `[]` is truthy!'],
            [5, '`null` و `undefined` بيساووا بعض بس مع `==` ومش بيساووا أي حاجة تانية.', '`null` and `undefined` equal each other under `==` and nothing else.'],
            [9, '`Object.is` (SameValue) زي `===` بس بيعتبر `NaN` يساوي `NaN` وبيفرّق بين `0` و `-0`. React بيستخدمه.', '`Object.is` (SameValue) is like `===` but treats `NaN` as equal to itself and distinguishes `0` from `-0`. React uses it.'],
          ],
          output: `
            true
            true
            true
            true
            false
            true
            false
            false true
            true false true
          `,
        }),
        best(
          "استخدم `===` و `!==` دايمًا. الاستثناء الوحيد المقبول عند ناس كتير: `x == null` كاختصار لـ `x === null || x === undefined`. فعّل ESLint rule `eqeqeq` مع `{ null: 'ignore' }`.",
          "Always use `===` and `!==`. The one widely accepted exception: `x == null` as shorthand for `x === null || x === undefined`. Enable the ESLint rule `eqeqeq` with `{ null: 'ignore' }`.",
        ),
      ]),

      sec('logical', t('الـ Logical operators والـ Short-circuit', 'Logical operators and short-circuiting'), [
        p(
          "خلي بالك: `&&` و `||` **مش بيرجعوا boolean**، بيرجعوا واحد من الـ operands. `a || b` بيرجّع `a` لو truthy وإلا `b`. `a && b` بيرجّع `a` لو falsy وإلا `b`. وبيعملوا **short-circuit**: لو النتيجة اتعرفت من الطرف الشمال، اليمين مابيتنفذش أصلًا.",
          "Watch out: `&&` and `||` **do not return booleans**; they return one of the operands. `a || b` returns `a` if truthy, otherwise `b`. `a && b` returns `a` if falsy, otherwise `b`. They also **short-circuit**: if the left side decides the result, the right side is never evaluated.",
        ),
        code('javascript', `
          console.log('Ali' || 'Guest');
          console.log('' || 'Guest');
          console.log(0 || 10);           // 0 is falsy -> 10 (maybe a bug!)
          console.log(0 ?? 10);           // ?? only skips null/undefined
          console.log(null && user.name); // short-circuit: user never read

          const user = { isAdmin: true };
          user.isAdmin && console.log('show admin panel');

          let calls = 0;
          const expensive = () => { calls++; return true; };
          false && expensive();
          console.log('calls:', calls);
        `, {
          notes: [
            [3, 'لو الكمية `0` قيمة صحيحة، `||` هيرميها ويحط الـ default. ده bug شائع جدًا.', 'If quantity `0` is a valid value, `||` discards it for the default. A very common bug.'],
            [4, '`??` (nullish coalescing, ES2020) بيرجّع اليمين بس لو الشمال `null` أو `undefined`.', '`??` (nullish coalescing, ES2020) returns the right side only when the left is `null` or `undefined`.'],
            [5, 'الـ `user` لسه في الـ TDZ هنا، بس مفيش error لأن الـ `&&` وقف عند `null` وماقراش `user`.', '`user` is still in the TDZ here, yet no error occurs because `&&` stops at `null` and never reads `user`.'],
            [12, 'الـ function ماتنادتش خالص.', 'The function was never called.'],
          ],
          output: `
            Ali
            Guest
            10
            0
            null
            show admin panel
            calls: 0
          `,
        }),
        version('`??` و `?.` من ES2020؛ `??=` و `||=` و `&&=` من ES2021. تفاصيل أكتر في [[js-basics-modern-syntax]].', '`??` and `?.` are ES2020; `??=`, `||=` and `&&=` are ES2021. More in [[js-basics-modern-syntax]].'),
        table(
          [t('Expression', 'Expression'), t('بيرجّع اليمين لما الشمال...', 'Returns right side when left is...'), t('استخدام نموذجي', 'Typical use')],
          ['`a || b`', t('falsy', 'falsy'), t('default لـ string مش لازم يبقى فاضي', 'Default for a string that must be non-empty')],
          ['`a ?? b`', t('`null` أو `undefined`', '`null` or `undefined`'), t('default لأرقام أو booleans ممكن تبقى `0`/`false`', 'Default for numbers or booleans that may be `0`/`false`')],
          ['`a && b`', t('truthy', 'truthy'), t('نفّذ/اقرا `b` بس لو `a` موجود', 'Evaluate `b` only when `a` exists')],
          ['`!a` / `!!a`', '-', t('النفي / التحويل لـ boolean', 'Negate / convert to boolean')],
        ),
      ]),

      sec('conditionals', t('الـ Conditionals', 'Conditionals'), [
        h('`if / else if / else` والـ ternary', '`if / else if / else` and the ternary'),
        code('javascript', `
          function deliveryFee(total, zone) {
            if (total >= 500) {
              return 0;
            } else if (zone === 'downtown') {
              return 20;
            } else {
              return 35;
            }
          }

          const label = deliveryFee(300, 'nasr-city') === 0 ? 'Free delivery' : 'Paid delivery';
          console.log(deliveryFee(600, 'x'), deliveryFee(100, 'downtown'), label);
        `, {
          notes: [
            [2, 'الشروط بتتقيّم بالترتيب، وأول واحد يبقى truthy بس اللي بيتنفذ.', 'Conditions are evaluated in order; only the first truthy branch runs.'],
            [11, 'الـ ternary expression، مناسب لاختيار قيمة بين اتنين. ماتعملش nesting ليه أكتر من مستوى.', 'The ternary is an expression, ideal for choosing between two values. Avoid nesting it more than one level.'],
          ],
          output: '0 20 Paid delivery',
        }),
        h('`switch`', '`switch`'),
        p(
          "الـ `switch` بيقارن بـ `===` (strict). أول `case` يطابق بيبدأ منه التنفيذ و**بيكمّل للي بعده (fall-through)** لحد ما يقابل `break` أو `return`. ده ساعات مقصود (تجميع cases) وساعات bug.",
          "`switch` compares with `===` (strict). Execution starts at the first matching `case` and **falls through to the next** until it hits `break` or `return`. Sometimes intentional (grouping cases), sometimes a bug.",
        ),
        code('javascript', `
          function orderStatusText(status) {
            switch (status) {
              case 'pending':
              case 'confirmed':
                return 'Preparing your order';
              case 'out_for_delivery':
                return 'On the way';
              case 'delivered':
                return 'Enjoy your meal';
              default:
                return 'Unknown status';
            }
          }

          let level = 1, perks = [];
          switch (level) {
            case 1: perks.push('free drink');
            case 2: perks.push('free fries'); break;
            case 3: perks.push('free dessert');
          }
          console.log(orderStatusText('confirmed'), '|', perks);
        `, {
          notes: [
            ['3-4', 'fall-through مقصود: الحالتين بيرجّعوا نفس النتيجة.', 'Intentional fall-through: both cases share the result.'],
            [17, 'مفيش `break` هنا، فالتنفيذ كمّل لـ `case 2`. ده غالبًا bug.', 'No `break` here, so execution continued into `case 2`. Usually a bug.'],
          ],
          output: "Preparing your order | [ 'free drink', 'free fries' ]",
        }),
        h('Lookup object بدل switch', 'Lookup object instead of switch'),
        code('javascript', `
          const STATUS_TEXT = {
            pending: 'Preparing your order',
            confirmed: 'Preparing your order',
            out_for_delivery: 'On the way',
            delivered: 'Enjoy your meal',
          };
          const text = (s) => STATUS_TEXT[s] ?? 'Unknown status';
          console.log(text('delivered'), '|', text('lost'));
        `, {
          notes: [[7, 'الـ mapping بقى data مش control flow: أسهل في الإضافة والـ testing.', 'The mapping is now data rather than control flow: easier to extend and test.']],
          output: 'Enjoy your meal | Unknown status',
        }),
        h('Guard clauses', 'Guard clauses'),
        p(
          "بدل ما تعمل `if` جوه `if` جوه `if` (الـ arrow anti-pattern)، اطلع بدري من الحالات الغلط وخلّي الـ happy path في الآخر من غير indentation.",
          "Instead of nesting `if` inside `if` inside `if` (the arrow anti-pattern), exit early from invalid cases and keep the happy path at the end with no extra indentation.",
        ),
        code('javascript', `
          // Nested (hard to read)
          function checkoutNested(user, cart) {
            if (user) {
              if (user.verified) {
                if (cart.items.length > 0) {
                  return 'charging ' + cart.total;
                } else { return 'empty cart'; }
              } else { return 'verify email first'; }
            } else { return 'please log in'; }
          }

          // Guard clauses (flat)
          function checkout(user, cart) {
            if (!user) return 'please log in';
            if (!user.verified) return 'verify email first';
            if (cart.items.length === 0) return 'empty cart';
            return 'charging ' + cart.total;
          }

          console.log(checkout({ verified: true }, { items: [1], total: 120 }));
          console.log(checkout(null, {}));
        `, {
          notes: [['14-16', 'كل guard بيتعامل مع حالة واحدة ويخرج، فالقارئ بيشيلها من دماغه.', 'Each guard handles one case and exits, so the reader can forget about it.']],
          output: `
            charging 120
            please log in
          `,
        }),
        table(
          [t('الأداة', 'Tool'), t('استخدمها لما', 'Use when'), t('تجنّبها لما', 'Avoid when')],
          ['`if/else`', t('شروط معقدة أو ranges', 'Complex conditions or ranges'), t('عندك 10 فروع على نفس القيمة', 'You have 10 branches on the same value')],
          [t('Ternary', 'Ternary'), t('اختيار قيمة بين اتنين', 'Choosing between two values'), t('side effects أو nesting', 'Side effects or nesting')],
          ['`switch`', t('قيمة واحدة بحالات كتير ومحتاج fall-through أو logic', 'One value, many cases, needing fall-through or logic'), t('مجرد mapping من قيمة لقيمة', 'A pure value-to-value mapping')],
          [t('Lookup object / Map', 'Lookup object / Map'), t('mapping ثابت من key لـ value أو handler', 'Static mapping from key to value or handler'), t('الشروط مش equality', 'Conditions are not equality')],
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          html: `
            <label>Quantity: <input id="qty" value="0"></label>
            <p id="out"></p>
          `,
          js: `
            const input = document.getElementById('qty');
            const out = document.getElementById('out');

            function render() {
              const raw = input.value;              // always a string!
              const withOr = Number(raw) || 1;
              const withNullish = raw === '' ? null : Number(raw);
              const finalQty = withNullish ?? 1;
              out.textContent = 'raw=' + JSON.stringify(raw) + ' | || -> ' + withOr + ' | ?? -> ' + finalQty;
              console.log(typeof raw, raw + 1, raw * 1 + 1, raw == 0, raw === 0);
            }
            input.addEventListener('input', render);
            render();
          `,
        }),
        tip(
          "اكتب `0` وبعدين امسح كل حاجة: لاحظ إزاي `||` بيحوّل الـ 0 لـ 1، و `raw + 1` بيعمل concatenation لأن قيمة الـ input دايمًا string.",
          "Type `0`, then clear the field: notice `||` turns 0 into 1, and `raw + 1` concatenates because an input's value is always a string.",
        ),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "تجمع قيم جاية من form أو query string بـ `+` فيطلع `'100' + '20'` = `'10020'`. حوّل بـ `Number()` الأول.",
          "Adding form or query-string values with `+`, producing `'100' + '20'` = `'10020'`. Convert with `Number()` first.",
        ),
        mistake(
          "`if (x = 5)` بدل `if (x === 5)`: ده assignment بيرجّع `5` (truthy)، فالشرط دايمًا صح. ESLint (`no-cond-assign`) بيمسكها.",
          "`if (x = 5)` instead of `if (x === 5)`: this is an assignment that returns `5` (truthy), so the condition is always true. ESLint (`no-cond-assign`) catches it.",
        ),
        mistake(
          "`if (value === NaN)` مش هيبقى `true` أبدًا. استخدم `Number.isNaN(value)`.",
          "`if (value === NaN)` is never `true`. Use `Number.isNaN(value)`.",
        ),
        best(
          "خلّي الـ conversions explicit عند حدود البرنامج (input، URL، API response): حوّل مرة واحدة لـ type صح، وجوه الكود اشتغل بـ types واضحة. ده بالظبط اللي [[typescript]] بيساعدك فيه.",
          "Make conversions explicit at program boundaries (input, URL, API responses): convert once to the right type, then work with clear types internally. This is exactly what [[typescript]] helps with.",
        ),
        best(
          "سمّي الشروط المعقدة: `const canCheckout = user && user.verified && cart.items.length > 0;` بدل ما تحطها كلها جوه الـ `if`.",
          "Name complex conditions: `const canCheckout = user && user.verified && cart.items.length > 0;` instead of cramming them into the `if`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`console.log(1 + \'2\' - 1)` بيطبع إيه؟', 'What does `console.log(1 + \'2\' - 1)` print?'),
        options: [t('`2`', '`2`'), t('`11`', '`11`'), t('`\'111\'`', '`\'111\'`'), t('`NaN`', '`NaN`')],
        answer: 1,
        explanation: t('`1 + \'2\'` = `\'12\'` (concatenation)، وبعدين `\'12\' - 1` = `11` لأن `-` دايمًا بيحوّل لرقم.', '`1 + \'2\'` gives `\'12\'` (concatenation), then `\'12\' - 1` gives `11` because `-` always converts to number.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي قيمة من دول **truthy**؟', 'Which of these values is **truthy**?'),
        options: [t('`0n`', '`0n`'), t('`\'\'`', '`\'\'`'), t('`[]`', '`[]`'), t('`NaN`', '`NaN`')],
        answer: 2,
        explanation: t('أي object (حتى array فاضي) truthy. الباقي من الـ 8 falsy values.', 'Every object, even an empty array, is truthy. The others are among the 8 falsy values.'),
        difficulty: 'beginner',
      },
      {
        q: t('`const qty = 0; const n = qty || 1; const m = qty ?? 1;` قيم `n` و `m`؟', '`const qty = 0; const n = qty || 1; const m = qty ?? 1;` values of `n` and `m`?'),
        options: [t('1 و 1', '1 and 1'), t('0 و 0', '0 and 0'), t('1 و 0', '1 and 0'), t('0 و 1', '0 and 1')],
        answer: 2,
        explanation: t('`||` بيعدّي أي falsy، و `??` بيعدّي `null`/`undefined` بس.', '`||` skips any falsy value; `??` skips only `null`/`undefined`.'),
        difficulty: 'beginner',
      },
      {
        q: t('`null == 0` و `null >= 0` قيمهم؟', 'What are `null == 0` and `null >= 0`?'),
        options: [t('true و true', 'true and true'), t('false و true', 'false and true'), t('false و false', 'false and false'), t('true و false', 'true and false')],
        answer: 1,
        explanation: t('`==` ليه قاعدة خاصة: `null` بيساوي `undefined` بس. أما `>=` فبيحوّل `null` لـ `0` فـ `0 >= 0`.', '`==` has a special rule: `null` only equals `undefined`. `>=` converts `null` to `0`, so `0 >= 0`.'),
        difficulty: 'advanced',
      },
      {
        q: t('في `switch (x)`، إزاي بتتم المقارنة مع كل `case`؟', 'In `switch (x)`, how is each `case` compared?'),
        options: [t('`==`', '`==`'), t('`===`', '`===`'), t('`Object.is`', '`Object.is`'), t('truthiness', 'truthiness')],
        answer: 1,
        explanation: t('الـ `switch` بيستخدم strict equality، فـ `switch (\'1\')` مش هيطابق `case 1`.', '`switch` uses strict equality, so `switch (\'1\')` will not match `case 1`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حاسبة سعر الأوردر', 'Order price calculator'),
        difficulty: 'beginner',
        requirements: [
          t('function `calcTotal(priceStr, qtyStr, coupon)`: الـ price والـ qty جايين strings من form.', 'A function `calcTotal(priceStr, qtyStr, coupon)`: price and qty arrive as strings from a form.'),
          t('لو أي واحد مش رقم صحيح أو qty أقل من 1 رجّع `\"invalid\"` (استخدم guard clauses).', 'If either is not a valid number or qty is below 1, return `\"invalid\"` (use guard clauses).'),
          t('الكوبونات: `\"SAVE10\"` خصم 10%، `\"FREESHIP\"` مفيش خصم على السعر. أي كوبون تاني يتجاهل. استخدم lookup object.', 'Coupons: `\"SAVE10\"` gives 10% off, `\"FREESHIP\"` gives no price discount. Ignore any other coupon. Use a lookup object.'),
          t('رجّع الرقم مقرّب لـ 2 decimals كـ number.', 'Return the number rounded to 2 decimals as a number.'),
        ],
        hints: [t('`Number(\'\')` بـ `0` مش `NaN`، فاعمل check على الـ string الفاضي كمان.', '`Number(\'\')` is `0`, not `NaN`, so also check for empty strings.'), t('`Math.round(x * 100) / 100`.', '`Math.round(x * 100) / 100`.')],
        expected: t('`calcTotal(\"49.99\", \"3\", \"SAVE10\")` = `134.97`، `calcTotal(\"abc\", \"1\")` = `\"invalid\"`.', '`calcTotal(\"49.99\", \"3\", \"SAVE10\")` returns `134.97`; `calcTotal(\"abc\", \"1\")` returns `\"invalid\"`.'),
        solution: {
          lang: 'javascript',
          code: `const COUPONS = { SAVE10: 0.10, FREESHIP: 0 };

function calcTotal(priceStr, qtyStr, coupon) {
  if (priceStr.trim() === '' || qtyStr.trim() === '') return 'invalid';
  const price = Number(priceStr);
  const qty = Number(qtyStr);
  if (Number.isNaN(price) || price < 0) return 'invalid';
  if (!Number.isInteger(qty) || qty < 1) return 'invalid';

  const discount = COUPONS[coupon] ?? 0;
  const total = price * qty * (1 - discount);
  return Math.round(total * 100) / 100;
}

console.log(calcTotal('49.99', '3', 'SAVE10')); // 134.97
console.log(calcTotal('20', '2'));              // 40
console.log(calcTotal('abc', '1'));             // invalid
console.log(calcTotal('10', '0'));              // invalid`,
        },
        explanation: t(
          "حوّلنا الـ input explicitly بـ `Number` (أصرم من `parseFloat` اللي كان هيقبل `'12abc'`). الـ guards بتطلع بدري من كل حالة غلط، والكوبونات data في object بدل `switch`. استخدمنا `??` مش `||` عشان لو كوبون قيمته `0` يفضل `0` (هنا النتيجة واحدة بس المبدأ هو الصح).",
          "We convert input explicitly with `Number` (stricter than `parseFloat`, which would accept `'12abc'`). Guards exit early for every invalid case, and coupons are data in an object instead of a `switch`. We use `??` rather than `||` so a coupon worth `0` stays `0` (same result here, but it is the correct principle).",
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `==` و `===`؟ وإمتى ممكن تستخدم `==`؟', 'What is the difference between `==` and `===`, and when might you use `==`?'),
        a: t(
          "`===` بيقارن الـ type والقيمة من غير تحويل. `==` بيعمل type coercion الأول حسب الـ Abstract Equality algorithm: null/undefined بيساووا بعض بس، الـ booleans بتتحوّل لأرقام، الـ strings بتتحوّل لأرقام لو الطرف التاني رقم، والـ objects بتتحوّل لـ primitives. الحالة الوحيدة المقبولة لـ `==` هي `x == null` عشان تمسك null و undefined مع بعض.",
          "`===` compares type and value without conversion. `==` coerces first per the loose-equality algorithm: null and undefined only equal each other, booleans become numbers, strings become numbers when compared to numbers, and objects are converted to primitives. The only commonly accepted use of `==` is `x == null` to match both null and undefined.",
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('`[] == ![]` بيطلع إيه وليه؟', 'What does `[] == ![]` evaluate to and why?'), t('إيه الفرق بين `===` و `Object.is`؟', 'How does `===` differ from `Object.is`?')],
        mistakes: [t('إنك تقول إن `==` بيقارن القيمة بس و `===` بيقارن القيمة والـ type من غير ما تشرح الـ coercion.', 'Saying `==` compares value only and `===` compares value and type, without explaining coercion.')],
      },
      {
        q: t('`[] == ![]` نتيجتها إيه؟ امشي خطوة بخطوة.', 'What is `[] == ![]`? Walk through it step by step.'),
        a: t(
          "`true`. الخطوات: (1) `![]`: الـ array truthy فالنفي `false`. بقت `[] == false`. (2) فيه boolean، يتحوّل لرقم: `[] == 0`. (3) object مع primitive: `[]` يتحوّل لـ primitive عن طريق `toString` فيبقى `''`: `'' == 0`. (4) string مع number: `''` يتحوّل لـ `0`: `0 == 0` يعني `true`.",
          "`true`. Steps: (1) `![]`: an array is truthy, so the negation is `false`, giving `[] == false`. (2) A boolean is present and becomes a number: `[] == 0`. (3) Object versus primitive: `[]` converts via `toString` to `''`: `'' == 0`. (4) String versus number: `''` becomes `0`: `0 == 0`, which is `true`.",
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('ليه ده مثال كويس على خطر `==`؟', 'Why is this a good illustration of the danger of `==`?')],
        mistakes: [t('إنك تقول `false` لأن \"الـ array truthy\".', 'Answering `false` because \"arrays are truthy\".')],
      },
      {
        q: t('`a || b` و `a ?? b` إمتى يدّوا نتايج مختلفة؟ اديني مثال حقيقي.', 'When do `a || b` and `a ?? b` differ? Give a real example.'),
        a: t(
          "لما `a` تكون falsy بس مش nullish: `0`، `''`، `false`، `NaN`. مثال: settings فيها `volume: 0` لو كتبت `settings.volume || 50` هتطلع 50 والمستخدم كان قاصد يكتم الصوت. `settings.volume ?? 50` هترجع 0 صح. نفس الكلام في `showTooltips: false`.",
          "When `a` is falsy but not nullish: `0`, `''`, `false`, `NaN`. Example: settings with `volume: 0`; `settings.volume || 50` yields 50 even though the user muted it, while `settings.volume ?? 50` correctly returns 0. Same for `showTooltips: false`.",
        ),
        level: 'junior',
        kind: 'scenario',
        mistakes: [t('إنك تفتكر إن `??` بيتعامل مع `NaN` أو `\'\'` كـ missing.', 'Thinking `??` treats `NaN` or `\'\'` as missing.')],
      },
    ],
    related: ['js-basics-variables-types', 'js-basics-loops', 'js-basics-modern-syntax', 'typescript'],
    realWorld: [
      t('قيم الـ `<input>` والـ URL params والـ `localStorage` كلها strings، فالـ coercion الصريح ضروري قبل أي حساب.', 'Values from `<input>`, URL params and `localStorage` are all strings, so explicit coercion is required before any arithmetic.'),
      t('الـ conditional rendering في [[react]] بيستخدم `&&` بكثرة، و `{items.length && <List />}` بيطبع `0` على الشاشة لو الـ array فاضي.', 'Conditional rendering in [[react]] relies heavily on `&&`, and `{items.length && <List />}` renders a literal `0` when the array is empty.'),
      t('الـ reducers والـ state machines بتستخدم `switch` أو lookup objects على `action.type`.', 'Reducers and state machines use `switch` or lookup objects on `action.type`.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 4. Loops
  {
    id: 'js-basics-loops',
    title: t('الـ Loops', 'Loops'),
    summary: t(
      '`for` و `while` و `do...while` و `for...of` و `for...in`، والتحكم بـ `break`/`continue`، وإزاي تختار الـ loop الصح وتتجنب off-by-one والـ infinite loops.',
      '`for`, `while`, `do...while`, `for...of` and `for...in`, control with `break`/`continue`, choosing the right loop, and avoiding off-by-one errors and infinite loops.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    prerequisites: ['js-basics-operators-conditionals'],
    objectives: [
      t('تكتب كل أنواع الـ loops وتفهم ترتيب تنفيذ أجزاء الـ `for`', 'Write every loop type and understand the execution order of a `for` loop'),
      t('تفرّق بين `for...of` (values من iterable) و `for...in` (keys من object)', 'Distinguish `for...of` (values of an iterable) from `for...in` (keys of an object)'),
      t('تستخدم `break` و `continue` والـ labels بشكل مدروس', 'Use `break`, `continue` and labels deliberately'),
      t('تتجنب off-by-one والـ infinite loops ومشكلة `var` في الـ loops', 'Avoid off-by-one errors, infinite loops and the `var`-in-loops pitfall'),
      t('تختار بين loop تقليدي و array methods زي `map`/`filter`', 'Choose between a classic loop and array methods like `map`/`filter`'),
    ],
    sections: [
      sec('what-why', t('ليه بنحتاج loops؟', 'Why do we need loops?'), [
        p(
          "الـ loop بيكرّر block من الكود طول ما شرط معيّن متحقق. زي الكاشير في المطعم: طول ما فيه حد في الطابور، ينادي اللي عليه الدور، ياخد الأوردر، ويكمّل. من غير loops كنت هتكتب نفس الكود 100 مرة لـ 100 أوردر.",
          "A loop repeats a block of code while a condition holds. Think of a restaurant cashier: while there is someone in the queue, call the next person, take their order, continue. Without loops you would write the same code 100 times for 100 orders.",
        ),
        table(
          ['Loop', t('بيلف على', 'Iterates over'), t('استخدمه لما', 'Use when')],
          ['`for (init; cond; update)`', t('عدّاد', 'A counter'), t('محتاج الـ index، أو خطوة مختلفة، أو تلف بالعكس', 'You need the index, a custom step, or reverse iteration')],
          ['`for...of`', t('الـ values بتاعة أي iterable', 'Values of any iterable'), t('arrays، strings، Map، Set: الـ default الحديث', 'Arrays, strings, Map, Set: the modern default')],
          ['`for...in`', t('الـ keys (string) بتاعة object، بما فيها الموروثة', 'String keys of an object, including inherited ones'), t('نادرًا؛ فضّل `Object.keys/entries`', 'Rarely; prefer `Object.keys/entries`')],
          ['`while (cond)`', t('شرط', 'A condition'), t('مش عارف عدد المرات مقدمًا', 'The number of iterations is unknown upfront')],
          ['`do...while`', t('شرط بعد التنفيذ', 'A condition checked after the body'), t('لازم يتنفذ مرة واحدة على الأقل', 'The body must run at least once')],
        ),
      ]),

      sec('for', t('الـ `for` الكلاسيكي', 'The classic `for` loop'), [
        code('javascript', `
          const queue = ['Ahmed', 'Sara', 'Omar'];

          for (let i = 0; i < queue.length; i++) {
            console.log(\`#\${i + 1}: \${queue[i]}\`);
          }

          // reverse, step of 2
          for (let i = 10; i > 0; i -= 2) {
            console.log(i);
          }
        `, {
          notes: [
            [3, 'الترتيب: `let i = 0` مرة واحدة، بعدين check على `i < queue.length`، ينفّذ الـ body، وبعدين `i++`، ويرجع للـ check.', 'Order: `let i = 0` runs once, then `i < queue.length` is checked, the body runs, then `i++`, then back to the check.'],
            [4, 'الـ arrays بتبدأ من index `0`، فآخر عنصر index بتاعه `length - 1`. عشان كده `<` مش `<=`.', 'Arrays are zero-indexed, so the last element is at `length - 1`. That is why we use `<`, not `<=`.'],
            [8, 'التلات أجزاء أي expressions؛ ممكن تعد بالعكس أو بخطوة أكبر.', 'The three parts are arbitrary expressions; you can count down or by larger steps.'],
          ],
          output: `
            #1: Ahmed
            #2: Sara
            #3: Omar
            10
            8
            6
            4
            2
          `,
        }),
        diagram(t(`
          flowchart TD
            S["init: let i = 0 مرة واحدة"] --> C{"condition: i < length"}
            C -->|"true"| B["نفّذ الـ body"]
            B --> U["update: i++"]
            U --> C
            C -->|"false"| E["اخرج من الـ loop"]
        `, `
          flowchart TD
            S["init: let i = 0, runs once"] --> C{"condition: i < length"}
            C -->|"true"| B["Run the body"]
            B --> U["update: i++"]
            U --> C
            C -->|"false"| E["Exit the loop"]
        `), t('ترتيب تنفيذ الـ `for` loop', 'Execution order of a `for` loop')),
        h('`let` في الـ loop: binding جديد لكل لفة', '`let` in a loop: a fresh binding per iteration'),
        p(
          "لما تكتب `for (let i ...)` الـ engine بيعمل نسخة جديدة من `i` لكل iteration. ده مهم جدًا لو فيه callback هيتنفذ بعدين (زي `setTimeout`). مع `var` فيه `i` واحد بس مشترك، فكل الـ callbacks هتشوف آخر قيمة. الشرح الكامل في [[js-advanced-closures]].",
          "With `for (let i ...)` the engine creates a fresh copy of `i` for each iteration. This matters when a callback runs later (e.g. `setTimeout`). With `var` there is a single shared `i`, so every callback sees the final value. The full explanation is in [[js-advanced-closures]].",
        ),
        code('javascript', `
          for (var i = 0; i < 3; i++) {
            setTimeout(() => console.log('var:', i), 0);
          }
          for (let j = 0; j < 3; j++) {
            setTimeout(() => console.log('let:', j), 0);
          }
        `, {
          notes: [
            [2, 'لما الـ timeouts تتنفذ الـ loop كان خلص و `i` المشترك بقى `3`.', 'By the time the timeouts run, the loop has finished and the shared `i` is `3`.'],
            [5, 'كل callback ماسك `j` بتاع اللفة بتاعته.', 'Each callback captures its own iteration\'s `j`.'],
          ],
          output: `
            var: 3
            var: 3
            var: 3
            let: 0
            let: 1
            let: 2
          `,
        }),
      ]),

      sec('while', t('`while` و `do...while`', '`while` and `do...while`'), [
        code('javascript', `
          // while: unknown number of iterations
          let balance = 1000;
          let months = 0;
          while (balance > 0) {
            balance -= 275;   // monthly installment
            months++;
          }
          console.log('paid off after', months, 'months, balance', balance);

          // do...while: body runs at least once
          let attempt = 0;
          let ok;
          do {
            attempt++;
            ok = attempt >= 3;   // pretend the 3rd try succeeds
            console.log('attempt', attempt, ok ? 'success' : 'failed');
          } while (!ok);
        `, {
          notes: [
            [4, 'الشرط بيتشيك **قبل** كل لفة؛ لو كان `false` من الأول الـ body مش هيتنفذ خالص.', 'The condition is checked **before** each iteration; if it is `false` initially the body never runs.'],
            [5, 'لازم حاجة جوه الـ body تقرّب الشرط إنه يبقى `false`، وإلا infinite loop.', 'Something in the body must move the condition toward `false`, otherwise it loops forever.'],
            [17, 'الشرط بيتشيك **بعد** الـ body. مناسب لـ retry أو menus أو \"اسأل لحد ما الإجابة تبقى صح\".', 'The condition is checked **after** the body. Suits retries, menus, or \"ask until the answer is valid\".'],
          ],
          output: `
            paid off after 4 months, balance -100
            attempt 1 failed
            attempt 2 failed
            attempt 3 success
          `,
        }),
        warn(
          "الـ infinite loop في المتصفح بيفريز الـ tab كله: الـ JavaScript single-threaded، فطول ما الـ loop شغال مفيش rendering ولا clicks ولا أي حاجة. لو حصل، اقفل الـ tab من الـ Task Manager بتاع المتصفح (`Shift+Esc` في Chrome).",
          "An infinite loop in the browser freezes the whole tab: JavaScript is single-threaded, so while the loop runs there is no rendering, no clicks, nothing. If it happens, kill the tab from the browser's Task Manager (`Shift+Esc` in Chrome).",
        ),
        code('javascript', `
          // Classic infinite-loop bugs (do NOT run):
          // for (let i = 0; i < 10; i--) {}         // wrong direction
          // let k = 0; while (k < 5) { console.log(k); } // forgot k++
          // for (let x = 0; x !== 1; x += 0.1) {}   // float never hits exactly 1

          // Defensive pattern: a hard cap
          const MAX_ITERATIONS = 10_000;
          let steps = 0;
          let value = 27;                // Collatz sequence
          while (value !== 1 && steps < MAX_ITERATIONS) {
            value = value % 2 === 0 ? value / 2 : 3 * value + 1;
            steps++;
          }
          console.log('steps:', steps);
        `, {
          notes: [
            [4, '`0.1` مش دقيقة، فـ `x` هيعدّي `1` من غير ما يساويها بالظبط. استخدم `<` مش `!==` مع الـ floats.', '`0.1` is inexact, so `x` skips past `1` without ever equalling it. Use `<`, not `!==`, with floats.'],
            [10, 'الـ cap بيضمن إن الـ loop هيقف حتى لو المنطق فيه bug أو الـ input غريب.', 'The cap guarantees termination even if the logic is buggy or the input is unexpected.'],
          ],
          output: 'steps: 111',
        }),
      ]),

      sec('for-of-in', t('`for...of` مقابل `for...in`', '`for...of` vs `for...in`'), [
        p(
          "`for...of` (ES2015) بيلف على **values** أي **iterable**: arrays، strings، `Map`، `Set`، `arguments`، NodeLists. `for...in` (قديم) بيلف على **keys** الـ enumerable بتاعة أي **object** كـ strings، **وبيشمل الـ keys الموروثة من الـ prototype chain**. سهل تحفظها: *of* = values، *in* = keys (index).",
          "`for...of` (ES2015) iterates the **values** of any **iterable**: arrays, strings, `Map`, `Set`, `arguments`, NodeLists. `for...in` (legacy) iterates the enumerable **keys** of any **object** as strings, **including keys inherited through the prototype chain**. Mnemonic: *of* = values, *in* = keys (index).",
        ),
        code('javascript', `
          const dishes = ['koshary', 'molokhia', 'fiteer'];

          for (const dish of dishes) console.log('of:', dish);
          for (const key in dishes) console.log('in:', key, typeof key);

          for (const [i, dish] of dishes.entries()) console.log(i, dish);

          for (const ch of 'Hi👋') console.log(ch);

          const prices = new Map([['tea', 10], ['coffee', 25]]);
          for (const [item, price] of prices) console.log(item, price);
        `, {
          notes: [
            [3, '`const` شغال هنا لأن كل لفة binding جديد ومش بنعمل reassign.', '`const` works here because each iteration gets a fresh binding and we never reassign it.'],
            [4, '`for...in` على array بيرجّع الـ indexes كـ **strings** (`\'0\'` مش `0`)، فـ `key + 1` هيبقى `\'01\'`.', '`for...in` on an array yields indexes as **strings** (`\'0\'`, not `0`), so `key + 1` would be `\'01\'`.'],
            [6, '`entries()` بيدّيك `[index, value]` مع الـ destructuring: أنضف طريقة لو محتاج الاتنين.', '`entries()` yields `[index, value]` pairs with destructuring: the cleanest way to get both.'],
            [8, '`for...of` على string بيلف على الـ code points، فالـ emoji بيطلع حرف واحد صح (عكس `str[i]`).', '`for...of` over a string iterates code points, so the emoji comes out as one character (unlike `str[i]`).'],
          ],
          output: `
            of: koshary
            of: molokhia
            of: fiteer
            in: 0 string
            in: 1 string
            in: 2 string
            0 koshary
            1 molokhia
            2 fiteer
            H
            i
            👋
            tea 10
            coffee 25
          `,
        }),
        h('لف على object عادي', 'Iterating a plain object'),
        code('javascript', `
          const order = { dish: 'hawawshi', qty: 2, spicy: true };

          for (const [key, value] of Object.entries(order)) {
            console.log(key, '=', value);
          }

          // for (const x of order) {}  // TypeError: order is not iterable

          const base = { inherited: 'from proto' };
          const child = Object.create(base);
          child.own = 'mine';
          for (const k in child) console.log('for...in sees:', k);
          console.log('Object.keys sees:', Object.keys(child));
        `, {
          notes: [
            [3, '`Object.entries` بيرجّع array من `[key, value]` للـ own enumerable properties بس.', '`Object.entries` returns an array of `[key, value]` for own enumerable properties only.'],
            [7, 'الـ objects العادية مش iterable، فـ `for...of` عليها بيضرب.', 'Plain objects are not iterable, so `for...of` on them throws.'],
            [12, '`for...in` جاب `inherited` من الـ prototype. ده سبب إنه مش مفضل. التفاصيل في [[js-advanced-prototypes]].', '`for...in` picked up `inherited` from the prototype. That is why it is discouraged. Details in [[js-advanced-prototypes]].'],
          ],
          output: `
            dish = hawawshi
            qty = 2
            spicy = true
            for...in sees: own
            for...in sees: inherited
            Object.keys sees: [ 'own' ]
          `,
        }),
        mistake(
          "استخدام `for...in` على array: الـ keys strings، الترتيب مش مضمون نظريًا في كل الحالات، وأي property زيادة اتضافت على الـ array أو `Array.prototype` هتظهر. استخدم `for...of` أو `for` عادي.",
          "Using `for...in` on arrays: keys are strings, and any extra property added to the array or `Array.prototype` will show up. Use `for...of` or a classic `for`.",
        ),
      ]),

      sec('control', t('`break` و `continue` والـ labels', '`break`, `continue` and labels'), [
        code('javascript', `
          const orders = [120, 0, 75, -5, 300, 90];
          let revenue = 0;

          for (const amount of orders) {
            if (amount < 0) {
              console.log('corrupt data, stopping');
              break;            // exit the whole loop
            }
            if (amount === 0) continue;   // skip this one, go to next
            revenue += amount;
          }
          console.log('revenue:', revenue);
        `, {
          notes: [
            [7, '`break` بيخرج من أقرب loop (أو `switch`) خالص.', '`break` exits the nearest loop (or `switch`) entirely.'],
            [9, '`continue` بيسيب باقي اللفة دي ويروح للـ update/condition على طول.', '`continue` skips the rest of this iteration and jumps to the update/condition.'],
          ],
          output: `
            corrupt data, stopping
            revenue: 195
          `,
        }),
        h('Labels للـ nested loops', 'Labels for nested loops'),
        p(
          "`break` لوحده بيخرج من الـ loop الداخلي بس. لو عايز تخرج من الاتنين مرة واحدة تقدر تحط label. ده نادر الاستخدام؛ غالبًا الأنضف إنك تحط الـ loops في function وتعمل `return`.",
          "A bare `break` only exits the inner loop. To exit both at once you can use a label. It is rarely used; usually it is cleaner to move the loops into a function and `return`.",
        ),
        code('javascript', `
          const grid = [
            [1, 2, 3],
            [4, 99, 6],
            [7, 8, 9],
          ];

          search: for (let r = 0; r < grid.length; r++) {
            for (let c = 0; c < grid[r].length; c++) {
              if (grid[r][c] === 99) {
                console.log('found at', r, c);
                break search;
              }
            }
          }

          // Usually cleaner:
          function findCell(grid, target) {
            for (let r = 0; r < grid.length; r++)
              for (let c = 0; c < grid[r].length; c++)
                if (grid[r][c] === target) return [r, c];
            return null;
          }
          console.log(findCell(grid, 8));
        `, {
          notes: [
            [7, '`search:` هو label على الـ outer loop.', '`search:` labels the outer loop.'],
            [11, '`break search` بيخرج من الـ loop اللي عليه الـ label مباشرة.', '`break search` exits the labeled loop directly.'],
            [21, 'الـ `return` بيخرج من كل الـ loops والـ function مع بعض.', '`return` exits all loops and the function together.'],
          ],
          output: `
            found at 1 1
            [ 2, 1 ]
          `,
        }),
        info(
          "`break` و `continue` مش بيشتغلوا جوه `forEach` (هيضرب `SyntaxError` لأن الـ callback function مش loop). لو محتاج تقف بدري استخدم `for...of` أو `some`/`find`.",
          "`break` and `continue` do not work inside `forEach` (a `SyntaxError`, since the callback is a function, not a loop). If you need early exit use `for...of` or `some`/`find`.",
        ),
      ]),

      sec('choosing', t('تختار الـ loop الصح إزاي', 'Choosing the right loop'), [
        ol(
          ["عايز تحوّل array لـ array تاني بنفس الطول؟ `map`. تفلتر؟ `filter`. تجمع لقيمة واحدة؟ `reduce`. (تفاصيل في [[js-basics-arrays]])", "Transforming an array into another of the same length? `map`. Filtering? `filter`. Folding to a single value? `reduce`. (Details in [[js-basics-arrays]])"],
          ["محتاج تلف على values مع إمكانية `break` أو `await`؟ `for...of`.", "Need to iterate values with the option to `break` or `await`? `for...of`."],
          ["محتاج الـ index، أو تلف بالعكس، أو تتخطى بخطوة؟ `for` الكلاسيكي.", "Need the index, reverse order, or a custom step? The classic `for`."],
          ["عدد اللفات مش معروف ومربوط بشرط؟ `while`. ولازم يتنفذ مرة على الأقل؟ `do...while`.", "Unknown iteration count driven by a condition? `while`. Must run at least once? `do...while`."],
          ["object عادي؟ `Object.entries(obj)` مع `for...of`.", "A plain object? `Object.entries(obj)` with `for...of`."],
        ),
        code('javascript', `
          const menu = [
            { name: 'Ful', price: 15, veg: true },
            { name: 'Kofta', price: 90, veg: false },
            { name: 'Taameya', price: 10, veg: true },
          ];

          // Imperative loop
          const vegNames1 = [];
          for (const item of menu) {
            if (item.veg) vegNames1.push(item.name.toUpperCase());
          }

          // Declarative array methods
          const vegNames2 = menu.filter((m) => m.veg).map((m) => m.name.toUpperCase());

          console.log(vegNames1, vegNames2);
        `, {
          notes: [
            ['8-11', 'الـ loop: انت بتقول **إزاي** خطوة بخطوة، ومحتاج تدير الـ array الفاضي بنفسك.', 'The loop: you state **how**, step by step, managing the accumulator yourself.'],
            [14, 'الـ methods: بتقول **إيه** اللي عايزه. أوضح لمعظم التحويلات، بس بتعمل array وسيطة.', 'Methods: you state **what** you want. Clearer for most transformations, though it creates an intermediate array.'],
          ],
          output: "[ 'FUL', 'TAAMEYA' ] [ 'FUL', 'TAAMEYA' ]",
        }),
        h('Off-by-one errors', 'Off-by-one errors'),
        code('javascript', `
          const items = ['a', 'b', 'c'];
          for (let i = 0; i <= items.length; i++) {
            console.log(i, items[i]);
          }
        `, {
          notes: [[2, '`<=` بيلف لفة زيادة ويقرا `items[3]` اللي هو `undefined`. JavaScript مش هيضرب error، وده اللي بيخلّي الـ bug ده صعب يتلاحظ.', '`<=` runs one extra iteration and reads `items[3]`, which is `undefined`. JavaScript does not throw, which is why this bug hides so well.']],
          output: `
            0 a
            1 b
            2 c
            3 undefined
          `,
        }),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          html: `<ul id="list"></ul>`,
          css: `li.done { text-decoration: line-through; color: gray; }`,
          js: `
            const tasks = [
              { title: 'Buy bread', done: true },
              { title: 'Pay electricity bill', done: false },
              { title: 'Call grandma', done: false },
            ];
            const list = document.getElementById('list');

            for (const [i, task] of tasks.entries()) {
              const li = document.createElement('li');
              li.textContent = (i + 1) + '. ' + task.title;
              if (task.done) li.className = 'done';
              list.append(li);
            }

            let remaining = 0;
            for (const task of tasks) {
              if (task.done) continue;
              remaining++;
            }
            console.log('remaining tasks:', remaining);

            // Try: change for...of to for...in and log typeof the key
          `,
        }),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "تعديل الـ array وانت بتلف عليه (`splice` جوه `for` على نفس الـ array) بيخلّيك تتخطى عناصر لأن الـ indexes بتزحف. اعمل array جديد بـ `filter` أو لف بالعكس.",
          "Mutating an array while iterating it (`splice` inside a `for` over the same array) skips elements because indexes shift. Build a new array with `filter` or iterate backwards.",
        ),
        mistake(
          "تحط `await` جوه `forEach` وتفتكر إن الـ iterations هتستنى بعض. `forEach` مابيستناش الـ promises. استخدم `for...of` للتسلسل أو `Promise.all` للتوازي ([[browser-async-await]]).",
          "Putting `await` inside `forEach` and expecting iterations to wait. `forEach` ignores returned promises. Use `for...of` for sequential or `Promise.all` for parallel work ([[browser-async-await]]).",
        ),
        mistake(
          "تحسب `arr.length` أو حاجة غالية جوه شرط الـ loop وهي بتتغير جوه الـ body، أو العكس: تخزّن الـ length وبعدين تضيف/تشيل عناصر.",
          "Computing something expensive or changing inside the loop condition, or the reverse: caching `length` and then adding/removing elements.",
        ),
        best(
          "default بتاعك: `for...of` للـ loops، و `map`/`filter`/`reduce` للتحويلات. `for` الكلاسيكي لما محتاج تحكم كامل في الـ index. `for...in` تقريبًا لأ.",
          "Your default: `for...of` for loops, `map`/`filter`/`reduce` for transformations. The classic `for` when you need full index control. `for...in` almost never.",
        ),
        best(
          "أي `while` بيعتمد على data خارجية (pagination، retries) حط له حد أقصى للّفات عشان ماتعلقش للأبد لو الـ API رجّع حاجة غير متوقعة.",
          "Any `while` driven by external data (pagination, retries) should have a maximum iteration cap so it cannot hang forever if an API returns something unexpected.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`for (const k in [\'a\', \'b\']) console.log(typeof k)` بيطبع إيه؟', 'What does `for (const k in [\'a\', \'b\']) console.log(typeof k)` print?'),
        options: [t('`number` مرتين', '`number` twice'), t('`string` مرتين', '`string` twice'), t('`a` و `b`', '`a` and `b`'), t('TypeError', 'TypeError')],
        answer: 1,
        explanation: t('`for...in` بيرجّع الـ property keys، والـ keys دايمًا strings.', '`for...in` yields property keys, and keys are always strings.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي loop بيضمن إن الـ body يتنفذ مرة واحدة على الأقل؟', 'Which loop guarantees the body runs at least once?'),
        options: [t('`while`', '`while`'), t('`for`', '`for`'), t('`do...while`', '`do...while`'), t('`for...of`', '`for...of`')],
        answer: 2,
        explanation: t('`do...while` بيتشيك الشرط بعد ما ينفّذ الـ body.', '`do...while` checks the condition after executing the body.'),
        difficulty: 'beginner',
      },
      {
        q: t('`for (const x of { a: 1 }) {}` يحصل إيه؟', 'What happens with `for (const x of { a: 1 }) {}`?'),
        options: [t('بيلف مرة بـ `1`', 'Iterates once with `1`'), t('بيلف مرة بـ `\'a\'`', 'Iterates once with `\'a\'`'), t('`TypeError: not iterable`', '`TypeError: not iterable`'), t('مابيعملش حاجة', 'Does nothing')],
        answer: 2,
        explanation: t('الـ plain objects مش iterable. استخدم `Object.entries(obj)`.', 'Plain objects are not iterable. Use `Object.entries(obj)`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` بيطبع `3 3 3`؟', 'Why does `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` print `3 3 3`?'),
        options: [
          t('لأن `setTimeout` بيعمل copy من `i`', 'Because `setTimeout` copies `i`'),
          t('لأن فيه `i` واحد function-scoped مشترك، والـ callbacks بتتنفذ بعد ما الـ loop يخلص', 'Because there is a single function-scoped `i` shared by all callbacks, which run after the loop ends'),
          t('لأن الـ loop بيلف بالعكس', 'Because the loop runs backwards'),
          t('bug في المتصفح', 'A browser bug'),
        ],
        answer: 1,
        explanation: t('مع `let` كل iteration ليها binding خاص فهيطبع `0 1 2`.', 'With `let`, each iteration has its own binding, printing `0 1 2`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('FizzBuzz بتاع المطعم', 'Restaurant FizzBuzz'),
        difficulty: 'beginner',
        requirements: [
          t('لف من 1 لـ 15 بـ `for` كلاسيكي.', 'Loop from 1 to 15 with a classic `for`.'),
          t('لو الرقم يقبل القسمة على 3 اطبع `Ful`، على 5 اطبع `Taameya`، على الاتنين اطبع `FulTaameya`، وإلا اطبع الرقم.', 'If divisible by 3 print `Ful`, by 5 print `Taameya`, by both print `FulTaameya`, otherwise print the number.'),
          t('ماتستخدمش أكتر من `if` واحد للحالة المشتركة (ابني الـ string).', 'Do not write a separate `if` for the combined case (build the string).'),
        ],
        hints: [t('ابدأ بـ `let out = \'\'` وضيف عليه.', 'Start with `let out = \'\'` and append.'), t('`out || i` بيرجّع الرقم لو الـ string فاضي.', '`out || i` returns the number when the string is empty.')],
        expected: t('`1, 2, Ful, 4, Taameya, Ful, ..., 14, FulTaameya`', '`1, 2, Ful, 4, Taameya, Ful, ..., 14, FulTaameya`'),
        solution: {
          lang: 'javascript',
          code: `for (let i = 1; i <= 15; i++) {
  let out = '';
  if (i % 3 === 0) out += 'Ful';
  if (i % 5 === 0) out += 'Taameya';
  console.log(out || i);
}`,
        },
        explanation: t(
          "هنا `<=` صح لأننا بنعد من 1 لـ 15 شاملين (مش بنلف على indexes). بناء الـ string بيخلّي حالة الـ 15 تطلع لوحدها من غير شرط خاص، والـ `||` بيستغل إن الـ string الفاضي falsy.",
          "Here `<=` is correct because we count 1 to 15 inclusive (not array indexes). Building the string makes the 15 case emerge naturally without a special condition, and `||` exploits the empty string being falsy.",
        ),
      },
      {
        title: t('أول أوردر متأخر', 'First delayed order'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك array من الأوردرات `{ id, minutesWaiting }`. لف عليها بـ `for...of`.', 'Given an array of orders `{ id, minutesWaiting }`, iterate with `for...of`.'),
          t('اتخطى (continue) أي أوردر `minutesWaiting` بتاعه مش رقم.', 'Skip (continue) any order whose `minutesWaiting` is not a number.'),
          t('أول ما تلاقي أوردر أكتر من 30 دقيقة اطبع الـ id واقف (break). لو مالقيتش اطبع `all good`.', 'As soon as you find one over 30 minutes, print its id and stop (break). If none, print `all good`.'),
        ],
        hints: [t('استخدم flag variable أو حط الكود في function وارجع.', 'Use a flag variable, or wrap the code in a function and return.')],
        solution: {
          lang: 'javascript',
          code: `const orders = [
  { id: 'A1', minutesWaiting: 12 },
  { id: 'A2', minutesWaiting: 'n/a' },
  { id: 'A3', minutesWaiting: 41 },
  { id: 'A4', minutesWaiting: 55 },
];

let found = null;
for (const order of orders) {
  if (typeof order.minutesWaiting !== 'number') continue;
  if (order.minutesWaiting > 30) {
    found = order.id;
    break;
  }
}
console.log(found ?? 'all good'); // A3`,
        },
        explanation: t(
          "`continue` بيتعامل مع الـ data الوسخة من غير nesting، و `break` بيوقف أول ما نلاقي النتيجة فمش بنلف على باقي الـ array على الفاضي. نفس المنطق ممكن يتكتب بـ `orders.find(...)` لأنه كمان بيقف بدري.",
          "`continue` handles dirty data without nesting, and `break` stops at the first match so we do not scan the rest needlessly. The same logic can be written as `orders.find(...)`, which also stops early.",
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `for...of` و `for...in` و `forEach`؟', 'What is the difference between `for...of`, `for...in` and `forEach`?'),
        a: t(
          "`for...of` بيلف على values أي iterable (بيستخدم `Symbol.iterator`) وبيدعم `break`/`continue`/`await`. `for...in` بيلف على الـ enumerable string keys بتاعة object بما فيها الموروثة، فمش مناسب للـ arrays. `forEach` method على الـ arrays بتاخد callback؛ مفيش `break` ومش بتستنى promises، ومابترجعش قيمة.",
          "`for...of` iterates values of any iterable (via `Symbol.iterator`) and supports `break`/`continue`/`await`. `for...in` iterates enumerable string keys of an object, including inherited ones, so it is unsuitable for arrays. `forEach` is an array method taking a callback; it has no `break`, does not await promises, and returns nothing.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إزاي تخلّي object بتاعك iterable؟', 'How would you make your own object iterable?'), t('إزاي تقف بدري من غير `break` في `forEach`؟', 'How can you exit early without `break` in `forEach`?')],
        mistakes: [t('إنك تقول إن `for...in` بيرجّع values.', 'Saying `for...in` yields values.')],
      },
      {
        q: t('الكود ده بيشيل الأرقام الزوجية بس فيه bug. لقيه.', 'This code removes even numbers but has a bug. Find it.'),
        a: t(
          "لما `splice` يشيل عنصر، كل العناصر اللي بعده بتزحف index لورا، وبعدين `i++` بيتخطى العنصر اللي زحف. فلو فيه رقمين زوجيين ورا بعض التاني هيفضل. الحل: `arr.filter(n => n % 2 !== 0)`، أو لف من الآخر للأول، أو ماتعملش `i++` لما تعمل splice.",
          "When `splice` removes an element, every later element shifts one index left, then `i++` skips the shifted element. So two consecutive even numbers leave the second one behind. Fix: `arr.filter(n => n % 2 !== 0)`, iterate backwards, or skip the `i++` after a splice.",
        ),
        level: 'junior',
        kind: 'debugging',
        code: { lang: 'javascript', code: `const arr = [1, 2, 4, 5, 6];
for (let i = 0; i < arr.length; i++) {
  if (arr[i] % 2 === 0) arr.splice(i, 1);
}
console.log(arr); // [1, 4, 5] -- 4 survived!` },
        mistakes: [t('إنك تقول المشكلة في `arr.length` بس من غير ما تشرح الـ index shifting.', 'Blaming `arr.length` without explaining index shifting.')],
      },
    ],
    related: ['js-basics-operators-conditionals', 'js-basics-arrays', 'js-basics-functions', 'js-advanced-closures', 'js-advanced-higher-order-functions'],
    realWorld: [
      t('الـ pagination: `while (hasNextPage)` بيجيب صفحة ورا صفحة من API لحد ما الصفحات تخلص.', 'Pagination: `while (hasNextPage)` fetches page after page from an API until none remain.'),
      t('الـ retry مع backoff بيتكتب `for` بعدد محاولات محدود.', 'Retry with backoff is written as a bounded `for` over attempts.'),
      t('الـ game loops والـ animations بتستخدم `requestAnimationFrame` بدل `while (true)` عشان ماتفريزش المتصفح ([[browser-rendering]]).', 'Game loops and animations use `requestAnimationFrame` instead of `while (true)` to avoid freezing the browser ([[browser-rendering]]).'),
    ],
  },
];

export default lessons;
