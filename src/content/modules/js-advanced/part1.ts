import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────
  // 1. Execution Context & Call Stack
  // ─────────────────────────────────────────────────────────────
  {
    id: 'js-advanced-execution-context',
    title: t('الـ Execution Context والـ Call Stack', 'Execution Context and the Call Stack'),
    summary: t(
      'الـ engine بيجهز إيه قبل ما يشغل سطر واحد من الكود، وإزاي الـ call stack بيرتب الـ functions وهي شغالة.',
      'What the engine prepares before running a single line of your code, and how the call stack orders functions while they run.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['js-basics'],
    objectives: [
      t('تعرف يعني إيه execution context ومكوناته (variable environment، lexical environment، `this`)', 'Define an execution context and its components (variable environment, lexical environment, `this`)'),
      t('تفرق بين الـ creation phase والـ execution phase وتعمل trace لقيمة كل identifier في كل phase', 'Distinguish the creation phase from the execution phase and trace each identifier\'s value in each phase'),
      t('تفرق بين الـ global execution context والـ function execution context', 'Tell the global execution context apart from a function execution context'),
      t('تتتبع الـ call stack (push/pop) لأي كود وتفهم الـ stack overflow بيحصل ليه', 'Trace the call stack (push/pop) for any code and explain why a stack overflow happens'),
      t('تقرا الـ stack trace في الـ DevTools وتستخدمه في الـ debugging', 'Read a stack trace in DevTools and use it for debugging'),
    ],
    sections: [
      sec('what', t('يعني إيه Execution Context؟', 'What is an execution context?'), [
        p(
          "بص، لما بتكتب كود JavaScript، الـ engine (زي V8 في Chrome و Node) مش بيقرا السطر وينفذه على طول وخلاص. قبل ما ينفذ أي كود، بيعمله **بيئة تشغيل** اسمها *execution context*. الـ execution context ده زي \"الأوضة\" اللي الكود بيتنفذ جواها: فيها الـ variables المتعرفة، والـ functions، وقيمة `this`، ومين الـ scope اللي برا (outer).",
          'When you write JavaScript, the engine (such as V8 in Chrome and Node) does not simply read a line and run it. Before any code executes, the engine builds an **environment to run it in**, called an *execution context*. Think of it as the \"room\" in which the code runs: it holds the declared variables, the functions, the value of `this`, and a link to the outer scope.',
        ),
        p(
          "تخيل مطبخ مطعم: قبل ما الشيف يبدأ يطبخ أي أوردر، بيعمل *mise en place* — يجهز الأطباق، يحط المكونات في أماكنها، يكتب أسماء الأطباق على اللوحة. ده بالظبط الـ **creation phase**. بعد كده يبدأ يطبخ فعلاً خطوة بخطوة — ده الـ **execution phase**.",
          'Picture a restaurant kitchen: before the chef cooks any order, they do *mise en place* — prepare the plates, put each ingredient in its place, write the dish names on the board. That is exactly the **creation phase**. Then they actually cook, step by step — that is the **execution phase**.',
        ),
        h('أنواع الـ Execution Context', 'Kinds of execution context'),
        ul(
          ["**Global Execution Context (GEC)**: بيتعمل مرة واحدة بس لما الـ script يبدأ. هو أول حاجة تتحط في الـ call stack وآخر حاجة تطلع.", '**Global Execution Context (GEC)**: created exactly once when the script starts. It is the first thing pushed on the call stack and the last thing popped.'],
          ["**Function Execution Context (FEC)**: بيتعمل جديد **مع كل call** للـ function — لو ناديت نفس الـ function عشر مرات، يبقى فيه عشر contexts مختلفة، كل واحد بالـ variables بتاعته.", '**Function Execution Context (FEC)**: a fresh one is created **on every call** — call the same function ten times and you get ten distinct contexts, each with its own variables.'],
          ["**Eval / Module contexts**: الـ `eval` (متستخدموش) بيعمل context خاص، والـ ES modules ليها module environment خاص بيها (الـ top-level `this` فيها `undefined`).", '**Eval / Module contexts**: `eval` (avoid it) creates its own context, and ES modules get a dedicated module environment (top-level `this` is `undefined` there).'],
        ),
        h('جوه الـ Execution Context فيه إيه؟', 'What is inside an execution context?'),
        table(
          [t('المكوّن', 'Component'), t('بيشيل إيه', 'What it holds'), t('ملاحظة', 'Note')],
          ['Variable Environment', t('الـ `var` declarations والـ function declarations', '`var` declarations and function declarations'), t('scope بتاعه function-level', 'Function-level scope')],
          ['Lexical Environment', t('الـ `let` و `const` و `class` + لينك للـ outer environment', '`let`, `const`, `class` plus a link to the outer environment'), t('بيتغير مع كل block `{}` فيه declarations', 'Changes with every `{}` block that has declarations')],
          [t('`this` binding', '`this` binding'), t('قيمة `this` للـ context ده', 'The value of `this` for this context'), t('بتتحدد بطريقة الـ call — شوف [[js-advanced-this]]', 'Determined by how the function is called — see [[js-advanced-this]]')],
          [t('Outer reference', 'Outer reference'), t('مؤشر للـ environment اللي الكود *اتكتب* جواه', 'Pointer to the environment where the code was *written*'), t('ده أساس الـ scope chain', 'The basis of the scope chain')],
        ),
        info(
          "المصطلحات دي جاية من الـ ECMAScript spec نفسه. الـ spec الحديث بيقول إن كل execution context فيه `LexicalEnvironment` و `VariableEnvironment` (والـ `PrivateEnvironment` للـ `#private` في الـ classes). الكتب القديمة بتتكلم عن \"Variable Object\" و \"Activation Object\" — دي مصطلحات ES3 قديمة، نفس الفكرة بس اتسمت باسم تاني.",
          'These terms come from the ECMAScript specification itself. The modern spec says every execution context has a `LexicalEnvironment` and a `VariableEnvironment` (plus a `PrivateEnvironment` for class `#private` names). Older books talk about a \"Variable Object\" and \"Activation Object\" — that is legacy ES3 terminology for the same idea.',
        ),
      ]),

      sec('two-phases', t('الـ Creation Phase والـ Execution Phase', 'Creation phase vs execution phase'), [
        p(
          "كل execution context — global أو function — بيعدي على مرحلتين. ده أهم حاجة في الدرس كله، لأنها بتفسر الـ hoisting والـ TDZ والـ closures.",
          'Every execution context — global or function — goes through two phases. This is the single most important idea in the lesson, because it explains hoisting, the TDZ and closures.',
        ),
        h('1) Creation phase (مرحلة التجهيز)', '1) Creation phase (setup)'),
        ol(
          ["الـ engine بيعمل scan للكود كله (من غير ما ينفذه) ويدور على الـ declarations.", 'The engine scans the code (without executing it) looking for declarations.'],
          ["كل `var` بيتعمله binding وقيمته المبدئية `undefined`.", 'Every `var` gets a binding initialized to `undefined`.'],
          ["كل **function declaration** بيتعمل لها function object كامل وتتربط بالاسم — عشان كده تقدر تناديها قبل سطرها.", 'Every **function declaration** gets a complete function object bound to its name — which is why you can call it before its line.'],
          ["كل `let` و `const` و `class` بيتعمله binding بس **uninitialized** — أي محاولة وصول ليه قبل سطره = `ReferenceError` (ده الـ TDZ).", 'Every `let`, `const` and `class` gets a binding that is **uninitialized** — any access before its line throws a `ReferenceError` (the TDZ).'],
          ["قيمة `this` بتتحدد، والـ outer reference بيتربط.", 'The value of `this` is determined and the outer reference is linked.'],
          ["في الـ function context بس: الـ parameters بتاخد قيم الـ arguments، وبيتعمل object اسمه `arguments` (مش في الـ arrow functions).", 'In function contexts only: parameters are bound to the passed arguments, and an `arguments` object is created (not for arrow functions).'],
        ),
        h('2) Execution phase (مرحلة التنفيذ)', '2) Execution phase (running)'),
        p(
          "بعد التجهيز، الـ engine بيمشي على الكود سطر سطر: بيعمل assignments، بينادي functions، بيحسب expressions. لما يوصل لسطر `let x = 5` ساعتها بس الـ `x` بيتعمله initialize وبيطلع من الـ TDZ.",
          'After setup, the engine walks through the code line by line: performing assignments, calling functions, evaluating expressions. Only when it reaches a line like `let x = 5` is `x` initialized and released from the TDZ.',
        ),
        code('javascript', `
          var name = 'Ali';
          let age = 25;

          function greet(person) {
            var message = 'Hi ' + person;
            return message;
          }

          const result = greet(name);
          console.log(result, age);
        `, {
          title: t('الكود اللي هنعمله trace', 'The code we will trace'),
          notes: [
            [1, 'في الـ creation phase `name` = `undefined`، وفي الـ execution phase بياخد `\'Ali\'`.', 'Creation phase: `name` is `undefined`; execution phase assigns `\'Ali\'`.'],
            [2, '`age` موجود بس uninitialized (TDZ) لحد ما السطر ده يتنفذ.', '`age` exists but is uninitialized (TDZ) until this line runs.'],
            ['4-7', 'الـ function declaration بتتخزن كاملة في الـ creation phase — السطور دي بتتنط عليها في الـ execution.', 'The function declaration is stored whole during creation — these lines are skipped during execution.'],
            [9, 'هنا بيتعمل Function Execution Context جديد لـ `greet` ويتحط فوق الـ stack.', 'Here a new Function Execution Context for `greet` is created and pushed on the stack.'],
          ],
          output: 'Hi Ali 25',
        }),
        h('Trace: الـ Global Execution Context', 'Trace: the global execution context'),
        table(
          [t('Identifier', 'Identifier'), t('بعد الـ Creation Phase', 'After creation phase'), t('بعد سطر 1', 'After line 1'), t('بعد سطر 2', 'After line 2'), t('بعد سطر 9', 'After line 9')],
          ['name', 'undefined', "'Ali'", "'Ali'", "'Ali'"],
          ['age', t('uninitialized (TDZ)', 'uninitialized (TDZ)'), t('uninitialized (TDZ)', 'uninitialized (TDZ)'), '25', '25'],
          ['greet', 'ƒ greet(person)', 'ƒ greet(person)', 'ƒ greet(person)', 'ƒ greet(person)'],
          ['result', t('uninitialized (TDZ)', 'uninitialized (TDZ)'), t('uninitialized (TDZ)', 'uninitialized (TDZ)'), t('uninitialized (TDZ)', 'uninitialized (TDZ)'), "'Hi Ali'"],
          ['this', 'window', 'window', 'window', 'window'],
        ),
        h('Trace: الـ Function Execution Context بتاع greet', 'Trace: the function execution context of greet'),
        table(
          [t('Identifier', 'Identifier'), t('بعد الـ Creation Phase', 'After creation phase'), t('بعد سطر 5', 'After line 5'), t('عند الـ return', 'At return')],
          ['person', "'Ali'", "'Ali'", "'Ali'"],
          ['message', 'undefined', "'Hi Ali'", "'Hi Ali'"],
          ['arguments', "{ 0: 'Ali', length: 1 }", "{ 0: 'Ali', length: 1 }", "{ 0: 'Ali', length: 1 }"],
          ['this', t('`undefined` في strict / `window` في sloppy', '`undefined` (strict) / `window` (sloppy)'), '—', '—'],
          ['outer', 'Global Environment', 'Global Environment', 'Global Environment'],
        ),
        tip(
          "لاحظ إن `person` بياخد قيمته في الـ **creation** phase مش الـ execution — الـ parameters بتتربط بالـ arguments أثناء التجهيز. عشان كده تقدر تستخدم `person` من أول سطر في الـ function.",
          'Notice that `person` receives its value during the **creation** phase, not execution — parameters are bound to arguments during setup. That is why `person` is usable from the very first line of the function body.',
        ),
        diagram(t(`
          flowchart TD
            A["الـ engine استلم الكود"] --> B["Creation Phase"]
            B --> B1["var: undefined"]
            B --> B2["function declarations: function object كامل"]
            B --> B3["let / const / class: uninitialized - TDZ"]
            B --> B4["تحديد this + ربط الـ outer reference"]
            B1 & B2 & B3 & B4 --> C["Execution Phase"]
            C --> C1["تنفيذ سطر سطر + assignments"]
            C1 --> C2{"فيه function call؟"}
            C2 -- "أيوه" --> D["Function EC جديد يتعمل push على الـ stack"]
            D --> B
            C2 -- "لأ" --> E["الكود خلص: الـ context يتعمل pop"]
        `, `
          flowchart TD
            A["Engine receives the code"] --> B["Creation Phase"]
            B --> B1["var: undefined"]
            B --> B2["function declarations: full function object"]
            B --> B3["let / const / class: uninitialized - TDZ"]
            B --> B4["determine this + link outer reference"]
            B1 & B2 & B3 & B4 --> C["Execution Phase"]
            C --> C1["run line by line + assignments"]
            C1 --> C2{"function call?"}
            C2 -- "yes" --> D["push a new Function EC on the stack"]
            D --> B
            C2 -- "no" --> E["code finished: context is popped"]
        `), t('كل function call بيعيد نفس الدورة: creation ثم execution.', 'Every function call repeats the same cycle: creation, then execution.')),
      ]),

      sec('global-vs-function', t('Global EC مقابل Function EC', 'Global EC vs function EC'), [
        p(
          "الـ Global context ليه حاجات مش موجودة في الـ function context. أهمها الـ **global object**: في المتصفح هو `window` (أو `globalThis`)، وفي Node هو `global`. الـ `var` والـ function declarations اللي في الـ top level بتاع *classic script* بيبقوا properties على الـ global object. أما `let` و `const` و `class` في الـ top level فبيتخزنوا في declarative record منفصل — موجودين globally بس **مش** على `window`.",
          'The global context has things a function context does not. Most importantly, the **global object**: `window` (or `globalThis`) in browsers, `global` in Node. Top-level `var` and function declarations in a *classic script* become properties of the global object. Top-level `let`, `const` and `class`, however, are stored in a separate declarative record — globally visible but **not** on `window`.',
        ),
        code('javascript', `
          var a = 1;
          let b = 2;
          function c() {}

          console.log(window.a);        // 1
          console.log(window.b);        // undefined
          console.log(typeof window.c); // 'function'
          console.log(this === window); // true (classic script)
        `, {
          title: t('في المتصفح، classic <script>', 'In the browser, classic <script>'),
          notes: [
            [5, '`var` في الـ global بيتحول لـ property على `window`.', 'A global `var` becomes a property of `window`.'],
            [6, '`let` global بس مش على `window` — في declarative environment record.', '`let` is global but not on `window` — it lives in a declarative environment record.'],
            [8, 'في الـ `<script type="module">` النتيجة هتبقى `false` لأن `this` بيبقى `undefined`.', 'In a `<script type="module">` this is `false` because `this` is `undefined` there.'],
          ],
          output: `
            1
            undefined
            function
            true
          `,
        }),
        table(
          [t('الجانب', 'Aspect'), 'Global EC', 'Function EC'],
          [t('بيتعمل إمتى', 'When created'), t('مرة واحدة لما الـ script يبدأ', 'Once, when the script starts'), t('مع كل call', 'On every call')],
          [t('`this`', '`this`'), t('`window` في script / `undefined` في module', '`window` in a script / `undefined` in a module'), t('حسب الـ call site (أو lexical في الـ arrow)', 'Depends on the call site (lexical for arrows)')],
          ['arguments', t('مش موجود', 'Not available'), t('موجود (إلا في الـ arrow functions)', 'Available (except in arrow functions)')],
          [t('الـ outer reference', 'Outer reference'), '`null`', t('الـ environment اللي الـ function اتكتبت فيه', 'The environment where the function was defined')],
          [t('بيتشال من الـ stack إمتى', 'Popped when'), t('لما الصفحة تتقفل / الـ process يخلص', 'When the page closes / the process ends'), t('لما الـ function تعمل return أو throw', 'When the function returns or throws')],
        ),
        version(
          "ES2020+: استخدم `globalThis` عشان توصل للـ global object في أي بيئة (browser، Node، Web Worker) بدل ما تكتب `window` أو `global` أو `self`.",
          'ES2020+: use `globalThis` to reach the global object in any environment (browser, Node, Web Worker) instead of `window`, `global` or `self`.',
        ),
      ]),

      sec('call-stack', t('الـ Call Stack: push و pop خطوة بخطوة', 'The call stack: push and pop step by step'), [
        p(
          "الـ engine بيحتاج يعرف هو فين دلوقتي ولما الـ function الحالية تخلص يرجع فين. عشان كده بيستخدم **call stack** — data structure من نوع LIFO (Last In, First Out). زي رصة الأطباق في المطبخ: آخر طبق اتحط فوق هو أول طبق هيتشال. كل function call = push لـ execution context جديد. كل return = pop.",
          'The engine needs to know where it currently is and where to go back when the current function finishes. It uses a **call stack** — a LIFO (Last In, First Out) data structure. Like a stack of plates in a kitchen: the last plate placed on top is the first one taken off. Every function call pushes a new execution context; every return pops it.',
        ),
        code('javascript', `
          function multiply(a, b) {
            return a * b;
          }

          function square(n) {
            return multiply(n, n);
          }

          function printSquare(n) {
            const result = square(n);
            console.log(result);
          }

          printSquare(4);
        `, {
          notes: [
            [15, 'Push لـ `printSquare` فوق الـ Global EC.', 'Push `printSquare` on top of the Global EC.'],
            [11, 'Push لـ `square` — `printSquare` مستني (paused) لحد ما `square` ترجع.', 'Push `square` — `printSquare` is paused until `square` returns.'],
            [7, 'Push لـ `multiply` — ده أعلى نقطة في الـ stack (4 frames).', 'Push `multiply` — the stack peaks here at 4 frames.'],
            [2, '`multiply` بترجع 16 وتتعمل pop، وبعدها `square` ترجع وتتعمل pop.', '`multiply` returns 16 and is popped, then `square` returns and is popped.'],
            [12, '`console.log` نفسها بتتعمل push و pop فوق `printSquare`.', '`console.log` itself is pushed and popped on top of `printSquare`.'],
          ],
          output: '16',
        }),
        table(
          [t('الخطوة', 'Step'), t('العملية', 'Operation'), t('الـ Stack (من تحت لفوق)', 'Stack (bottom → top)')],
          ['1', 'push Global', 'Global'],
          ['2', 'push printSquare(4)', 'Global → printSquare'],
          ['3', 'push square(4)', 'Global → printSquare → square'],
          ['4', 'push multiply(4, 4)', 'Global → printSquare → square → multiply'],
          ['5', t('pop multiply (ترجع 16)', 'pop multiply (returns 16)'), 'Global → printSquare → square'],
          ['6', t('pop square (ترجع 16)', 'pop square (returns 16)'), 'Global → printSquare'],
          ['7', 'push console.log(16)', 'Global → printSquare → console.log'],
          ['8', 'pop console.log', 'Global → printSquare'],
          ['9', 'pop printSquare', 'Global'],
        ),
        diagram(`
          sequenceDiagram
            participant G as Global EC
            participant P as printSquare
            participant S as square
            participant M as multiply
            G->>P: push printSquare 4
            P->>S: push square 4
            S->>M: push multiply 4, 4
            M-->>S: pop, return 16
            S-->>P: pop, return 16
            P->>P: console.log 16
            P-->>G: pop, return undefined
        `, t('كل سهم مصمت = push، وكل سهم متقطع = pop مع قيمة الـ return.', 'Each solid arrow is a push; each dashed arrow is a pop carrying the return value.')),
        p(
          "الـ stack trace اللي بتشوفه في الـ console لما يحصل error هو بالظبط snapshot من الـ call stack في اللحظة دي — من أعلى frame لأسفل frame. اقراه من فوق لتحت: أول سطر هو المكان اللي الـ error حصل فيه، واللي تحته هو مين ناداه.",
          'The stack trace you see in the console when an error is thrown is exactly a snapshot of the call stack at that moment — from the top frame down. Read it top to bottom: the first line is where the error occurred, the lines beneath show who called it.',
        ),
        code('javascript', `
          function c() { throw new Error('boom'); }
          function b() { c(); }
          function a() { b(); }
          a();
        `, {
          title: t('الـ stack trace = صورة من الـ call stack', 'A stack trace is a snapshot of the call stack'),
          output: `
            Uncaught Error: boom
                at c (app.js:1:22)
                at b (app.js:2:16)
                at a (app.js:3:16)
                at app.js:4:1
          `,
        }),
        tip(
          "في Chrome DevTools حط breakpoint جوه أي function وبص على panel الـ **Call Stack** في الـ Sources tab. هتشوف الـ frames بنفس الترتيب، وتقدر تدوس على أي frame تشوف الـ variables بتاعته (Scope panel).",
          'In Chrome DevTools, set a breakpoint inside any function and look at the **Call Stack** panel in the Sources tab. You will see the frames in the same order, and clicking any frame shows its variables in the Scope panel.',
        ),
      ]),

      sec('stack-overflow', t('الـ Stack Overflow', 'Stack overflow'), [
        p(
          "الـ call stack ليه حجم محدود (في V8 عادةً حوالي 10 آلاف frame، بيختلف حسب حجم كل frame والـ environment). لو function فضلت تنادي نفسها من غير **base case** صح، الـ frames بتتراكم لحد ما المساحة تخلص، والـ engine بيرمي `RangeError: Maximum call stack size exceeded` (في Firefox اسمها `InternalError: too much recursion`).",
          'The call stack has a limited size (in V8 typically around ten thousand frames, depending on frame size and environment). If a function keeps calling itself without a correct **base case**, frames pile up until the space runs out and the engine throws `RangeError: Maximum call stack size exceeded` (Firefox reports `InternalError: too much recursion`).',
        ),
        code('javascript', `
          function countDown(n) {
            console.log(n);
            countDown(n - 1); // no base case!
          }
          countDown(3);
        `, {
          notes: [[3, 'مفيش شرط وقوف، فكل call بيعمل push جديد ومفيش pop أبداً.', 'No stopping condition, so every call pushes a new frame and nothing is ever popped.']],
          output: `
            3
            2
            1
            0
            -1
            ...
            Uncaught RangeError: Maximum call stack size exceeded
          `,
        }),
        code('javascript', `
          function countDown(n) {
            if (n < 0) return;   // base case
            console.log(n);
            countDown(n - 1);
          }
          countDown(3);
        `, {
          title: t('التصليح: base case', 'Fix: a base case'),
          output: `
            3
            2
            1
            0
          `,
        }),
        p(
          "مش لازم يبقى recursion مباشر. أشهر stack overflow في الشغل الحقيقي بيجي من **mutual recursion** مستخبية: getter بيقرا نفسه، أو setter بيعمل assign لنفس الـ property، أو `toJSON` بينادي `JSON.stringify` على نفس الـ object.",
          'It does not have to be direct recursion. The most common real-world stack overflows come from hidden **mutual recursion**: a getter that reads itself, a setter that assigns its own property, or a `toJSON` that calls `JSON.stringify` on the same object.',
        ),
        code('javascript', `
          class User {
            set name(value) {
              this.name = value; // calls the setter again!
            }
          }
          new User().name = 'Sara';
        `, {
          title: t('stack overflow مستخبي في setter', 'A hidden stack overflow in a setter'),
          notes: [[3, 'الـ assignment لـ `this.name` بينادي نفس الـ setter تاني — loop لا نهائي. الحل: خزن في field تاني زي `this.#name`.', 'Assigning `this.name` invokes the same setter again — infinite recursion. Fix: store into a different field such as `this.#name`.']],
          output: 'Uncaught RangeError: Maximum call stack size exceeded',
        }),
        h('إزاي تتجنب الـ stack overflow مع بيانات كبيرة', 'Avoiding stack overflow with large inputs'),
        ul(
          ["حوّل الـ recursion لـ loop (iteration) — الـ loop مش بيعمل frames جديدة.", 'Convert recursion to a loop — a loop does not create new frames.'],
          ["استخدم stack صريح (array) بنفسك بدل الـ call stack — مثلاً في traversal لـ tree عميقة.", 'Use an explicit stack (an array) instead of the call stack — e.g. for traversing a deep tree.'],
          ["متعتمدش على Tail Call Optimization: موجودة في الـ spec من ES2015 بس Safari بس اللي عاملها؛ V8 و SpiderMonkey لأ.", 'Do not rely on Tail Call Optimization: it is in the ES2015 spec but only Safari implements it; V8 and SpiderMonkey do not.'],
        ),
        code('javascript', `
          // recursive: may overflow for very deep trees
          function sumTree(node) {
            if (!node) return 0;
            return node.value + node.children.reduce((s, c) => s + sumTree(c), 0);
          }

          // iterative: uses a heap-allocated array instead of the call stack
          function sumTreeIterative(root) {
            let total = 0;
            const stack = [root];
            while (stack.length) {
              const node = stack.pop();
              total += node.value;
              stack.push(...node.children);
            }
            return total;
          }
        `, {
          notes: [
            [4, 'كل مستوى في الـ tree = frame جديد على الـ call stack.', 'Each tree level adds a new frame to the call stack.'],
            ['10-15', 'الـ array عايش في الـ heap، فينفع يكبر لملايين العناصر من غير overflow.', 'The array lives on the heap, so it can grow to millions of items without overflowing.'],
          ],
        }),
        playground({
          title: t('جرب: قيس عمق الـ call stack', 'Try it: measure the call stack depth'),
          js: `
            let depth = 0;
            function dive() {
              depth++;
              dive();
            }
            try {
              dive();
            } catch (e) {
              console.log(e.name + ': ' + e.message);
              console.log('Max depth reached ~', depth);
            }

            // now trace a normal stack
            function a() { console.log('enter a'); b(); console.log('exit a'); }
            function b() { console.log('  enter b'); c(); console.log('  exit b'); }
            function c() {
              console.log('    in c (top of stack)');
              // Error().stack is a snapshot of the current call stack
              console.log(new Error().stack.split('\\n').slice(1, 4).join('\\n'));
            }
            a();
          `,
        }),
      ]),

      sec('relations', t('علاقته بالـ Hoisting والـ Scope والـ Closures والـ Event Loop', 'How it connects to hoisting, scope, closures and the event loop'), [
        p(
          "الدرس ده هو الأساس اللي كل اللي جاي مبني عليه. الـ **hoisting** ([[js-advanced-hoisting]]) مش سحر — هو مجرد نتيجة للـ creation phase. الـ **scope** ([[js-advanced-scope]]) هو الـ outer reference اللي بيتربط في الـ creation phase. والـ **closure** ([[js-advanced-closures]]) هو لما الـ execution context يتعمله pop من الـ stack بس الـ environment بتاعه يفضل عايش في الـ heap عشان function جوه لسه شايلة reference ليه.",
          'This lesson is the foundation for everything that follows. **Hoisting** ([[js-advanced-hoisting]]) is not magic — it is simply a consequence of the creation phase. **Scope** ([[js-advanced-scope]]) is the outer reference linked during the creation phase. A **closure** ([[js-advanced-closures]]) is when an execution context is popped from the stack but its environment stays alive on the heap because an inner function still references it.',
        ),
        p(
          "وكمان: الـ JavaScript فيها call stack **واحد** بس (single-threaded). يعني لو function طولت (loop تقيل)، الـ stack مش هيفضى، والصفحة كلها هتتجمد — لا clicks ولا rendering. الـ callbacks بتاعة `setTimeout` والـ events مش بتتنفذ غير لما الـ stack يفضى خالص؛ ده شغل الـ event loop اللي هتشوفه في [[browser|موديول الـ Browser و Async]].",
          'Also: JavaScript has a **single** call stack (single-threaded). If a function runs long (a heavy loop), the stack never empties and the whole page freezes — no clicks, no rendering. `setTimeout` callbacks and event handlers only run once the stack is completely empty; that is the job of the event loop, covered in the [[browser|Browser & Async module]].',
        ),
        code('javascript', `
          console.log('1');
          setTimeout(() => console.log('3 — runs after the stack empties'), 0);
          for (let i = 0; i < 1e8; i++) {} // blocks the single stack
          console.log('2');
        `, {
          notes: [[2, 'الـ callback مش بيتحط على الـ stack دلوقتي؛ بيستنى في queue لحد ما Global EC يخلص كل الكود الـ synchronous.', 'The callback is not pushed now; it waits in a queue until the global code finishes all synchronous work.']],
          output: `
            1
            2
            3 — runs after the stack empties
          `,
        }),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تفتكر إن الـ function \"بتحتفظ\" بالـ variables بتاعتها بين الـ calls. كل call بيعمل execution context جديد خالص بـ variables جديدة. لو عايز state يفضل، محتاج closure أو variable برا.",
          'Thinking a function \"keeps\" its local variables between calls. Every call creates a brand-new execution context with fresh variables. If you need persistent state you need a closure or an outer variable.',
        ),
        mistake(
          "إنك تقول إن الـ hoisting معناه إن الكود \"بيتنقل لفوق\". مفيش أي كود بيتحرك — الـ engine بس بيعمل الـ bindings في الـ creation phase قبل التنفيذ.",
          'Saying hoisting means code is \"moved to the top\". No code moves — the engine merely creates bindings during the creation phase before execution.',
        ),
        mistake(
          "إنك تكتب recursion على input جاي من المستخدم أو من API (JSON متداخل، tree من الـ database) من غير ما تفكر في العمق. input عميق كفاية = crash.",
          'Writing recursion over user- or API-provided input (nested JSON, a tree from the database) without considering depth. Deep enough input means a crash.',
        ),
        best(
          "خلي الـ functions صغيرة ومسماة بأسماء واضحة: الـ stack trace بيبقى مقروء ويوصلك للمشكلة فوراً. الـ anonymous functions بتظهر كـ `<anonymous>` وبتصعب الـ debugging.",
          'Keep functions small and clearly named: stack traces become readable and point straight to the problem. Anonymous functions appear as `<anonymous>` and make debugging harder.',
        ),
        best(
          "لأي recursion على بيانات حجمها مش معروف، يا إما حط حد أقصى للعمق (depth limit) يا إما اكتبها iterative بـ stack صريح.",
          'For any recursion over data of unknown size, either enforce a depth limit or write it iteratively with an explicit stack.',
        ),
        warn(
          "متعملش شغل CPU تقيل على الـ main thread. الـ call stack واحد، وطول ما هو مشغول الصفحة متجمدة. استخدم Web Worker أو قسّم الشغل لأجزاء صغيرة.",
          'Do not run heavy CPU work on the main thread. There is one call stack, and while it is busy the page is frozen. Use a Web Worker or split the work into small chunks.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('في الـ creation phase، إيه قيمة variable متعرف بـ `var`؟', 'During the creation phase, what value does a `var`-declared variable hold?'),
        options: [t('القيمة اللي في الـ assignment', 'The value from its assignment'), t('`undefined`', '`undefined`'), t('uninitialized (TDZ)', 'Uninitialized (TDZ)'), t('`null`', '`null`')],
        answer: 1,
        explanation: t('الـ `var` بيتعمل له initialize بـ `undefined` في الـ creation phase. الـ assignment الفعلي بيحصل في الـ execution phase.', '`var` is initialized to `undefined` in the creation phase. The actual assignment happens during the execution phase.'),
        difficulty: 'intermediate',
      },
      {
        q: t('لو ناديت نفس الـ function 3 مرات ورا بعض، كام function execution context بيتعمل؟', 'If you call the same function 3 times in a row, how many function execution contexts are created?'),
        options: [t('1 بيتعاد استخدامه', '1, reused'), t('3', '3'), t('0 لأنها متعرفة خلاص', '0, it is already defined'), t('2', '2')],
        answer: 1,
        explanation: t('كل call بيعمل execution context جديد خالص، بيتعمله push ولما يخلص بيتعمله pop.', 'Every call creates a brand-new execution context, which is pushed and then popped when it finishes.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه الترتيب الصح للـ stack عند أعلى نقطة لما تنادي `a()` و `a` بتنادي `b` و `b` بتنادي `c`؟', 'When `a()` calls `b` which calls `c`, what is the stack at its peak (bottom → top)?'),
        options: [t('c → b → a → Global', 'c → b → a → Global'), t('Global → a → b → c', 'Global → a → b → c'), t('Global → c', 'Global → c'), t('a → b → c', 'a → b → c')],
        answer: 1,
        explanation: t('الـ Global EC دايماً في القاع، وكل call بيتحط فوق اللي ناداه. فـ `c` على القمة.', 'The Global EC is always at the bottom and each call is pushed on top of its caller, so `c` is on top.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في `<script type="module">`، `this` في الـ top level بيساوي إيه؟', 'In a `<script type="module">`, what is `this` at the top level?'),
        options: [t('`window`', '`window`'), t('`globalThis`', '`globalThis`'), t('`undefined`', '`undefined`'), t('`{}`', '`{}`')],
        answer: 2,
        explanation: t('الـ modules دايماً strict ولها module environment خاص؛ الـ top-level `this` فيها `undefined`.', 'Modules are always strict and have their own module environment; top-level `this` is `undefined`.'),
        difficulty: 'advanced',
      },
      {
        q: t('إيه السبب المباشر لـ `RangeError: Maximum call stack size exceeded`؟', 'What directly causes `RangeError: Maximum call stack size exceeded`?'),
        options: [t('الـ heap اتملى', 'The heap is full'), t('frames كتير اتعملها push من غير pop لحد ما حجم الـ stack خلص', 'Too many frames were pushed without being popped until the stack size ran out'), t('loop لا نهائي بـ `while(true)`', 'An infinite `while(true)` loop'), t('Promise مرفوض', 'A rejected promise')],
        answer: 1,
        explanation: t('الـ `while(true)` بيجمد الصفحة بس مش بيعمل frames جديدة. الـ stack overflow بيحصل لما الـ calls تتراكم (غالباً recursion من غير base case).', 'A `while(true)` freezes the page but creates no new frames. Stack overflow happens when calls accumulate — usually recursion without a base case.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('اعمل trace للـ stack بالـ logging', 'Trace the stack with logging'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب function اسمها `traced(name, fn)` بترجع function جديدة بتطبع `enter <name>` قبل ما تنادي `fn` و `exit <name>` بعدها.', 'Write `traced(name, fn)` that returns a new function logging `enter <name>` before calling `fn` and `exit <name>` after.'),
          t('خلي الطباعة متزحزحة (indentation) حسب عمق الـ stack الحالي.', 'Indent the output according to the current stack depth.'),
          t('لازم `exit` تتطبع حتى لو `fn` رمت error.', '`exit` must be logged even if `fn` throws.'),
        ],
        hints: [
          t('استخدم counter برا الـ function للعمق، زوده قبل الـ call وقلله بعده.', 'Use an outer depth counter: increment before the call, decrement after.'),
          t('`try...finally` بيضمن تنفيذ الـ exit.', '`try...finally` guarantees the exit log runs.'),
        ],
        expected: t('لـ a → b → c الـ output يبان زي شكل الـ stack وهو بيكبر ويصغر.', 'For a → b → c the output mirrors the stack growing and shrinking.'),
        solution: {
          lang: 'javascript',
          code: `let depth = 0;

function traced(name, fn) {
  return function (...args) {
    console.log('  '.repeat(depth) + 'enter ' + name);
    depth++;
    try {
      return fn.apply(this, args);
    } finally {
      depth--;
      console.log('  '.repeat(depth) + 'exit ' + name);
    }
  };
}

const c = traced('c', () => 42);
const b = traced('b', () => c());
const a = traced('a', () => b());
console.log(a());
// enter a
//   enter b
//     enter c
//     exit c
//   exit b
// exit a
// 42`,
        },
        explanation: t(
          'الـ `depth` هو تمثيل لعدد الـ frames اللي فوق الـ Global. كل call بيزوده (push) وكل خروج بيقلله (pop). الـ `finally` بيتنفذ سواء الـ function رجعت أو رمت error، زي ما الـ engine بيعمل pop في الحالتين.',
          '`depth` models the number of frames above Global. Each call increments it (push) and each exit decrements it (pop). `finally` runs whether the function returns or throws, just as the engine pops the frame in both cases.',
        ),
      },
      {
        title: t('حوّل recursion لـ iteration', 'Convert recursion to iteration'),
        difficulty: 'advanced',
        requirements: [
          t('اكتب `flattenDeep(arr)` بتعمل flatten لأي عمق من غير recursion.', 'Write `flattenDeep(arr)` that flattens arbitrary nesting without recursion.'),
          t('لازم تشتغل على array متداخلة 100,000 مستوى من غير stack overflow.', 'It must handle an array nested 100,000 levels deep without a stack overflow.'),
          t('حافظ على ترتيب العناصر.', 'Preserve element order.'),
        ],
        hints: [t('استخدم array كـ stack، وحط العناصر بالعكس عشان الترتيب يفضل صح.', 'Use an array as a stack, pushing items in reverse so order is preserved.')],
        expected: t('`flattenDeep([1, [2, [3, [4]]]])` ترجع `[1, 2, 3, 4]`.', '`flattenDeep([1, [2, [3, [4]]]])` returns `[1, 2, 3, 4]`.'),
        solution: {
          lang: 'javascript',
          code: `function flattenDeep(arr) {
  const result = [];
  const stack = [...arr].reverse();
  while (stack.length) {
    const item = stack.pop();
    if (Array.isArray(item)) {
      for (let i = item.length - 1; i >= 0; i--) stack.push(item[i]);
    } else {
      result.push(item);
    }
  }
  return result;
}

let deep = [0];
for (let i = 1; i < 100000; i++) deep = [deep, i];
console.log(flattenDeep(deep).length); // 100000
console.log(flattenDeep([1, [2, [3, [4]]]])); // [1, 2, 3, 4]`,
        },
        explanation: t(
          'بدل ما كل مستوى يبقى frame على الـ call stack المحدود، كل مستوى بقى عنصر في array عايشة في الـ heap. الـ heap أكبر بكتير، فالعمق مبقاش مشكلة.',
          'Instead of each level becoming a frame on the limited call stack, each level becomes an element in an array living on the heap. The heap is far larger, so depth stops being a problem.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ execution context والمرحلتين بتوعه.', 'Explain the execution context and its two phases.'),
        a: t(
          'الـ execution context هو البيئة اللي الكود بيتنفذ فيها، وفيه الـ variable environment والـ lexical environment والـ `this` والـ outer reference. في الـ **creation phase** الـ engine بيعمل scan للـ declarations: `var` = `undefined`، الـ function declarations = function object كامل، `let/const/class` = uninitialized (TDZ)، وبيحدد `this` ويربط الـ outer. في الـ **execution phase** بينفذ سطر سطر ويعمل الـ assignments. فيه global context واحد، و function context جديد مع كل call.',
          'An execution context is the environment code runs in, containing the variable environment, lexical environment, `this` binding and outer reference. In the **creation phase** the engine scans declarations: `var` becomes `undefined`, function declarations become full function objects, `let/const/class` are uninitialized (TDZ), `this` is set and the outer link established. In the **execution phase** it runs line by line performing assignments. There is one global context and a new function context per call.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [
          t('الـ `arguments` object بيتعمل إمتى، وليه مش موجود في الـ arrow functions؟', 'When is the `arguments` object created, and why do arrow functions lack it?'),
          t('إيه الفرق بين الـ `var` والـ `let` في الـ global context بالنسبة لـ `window`؟', 'How do global `var` and `let` differ with respect to `window`?'),
        ],
        mistakes: [
          t('إنه يقول إن الكود \"بيتنقل لفوق\" في الـ hoisting.', 'Claiming that code is \"moved to the top\" during hoisting.'),
          t('إنه ينسى إن كل call بيعمل context جديد.', 'Forgetting that each call creates a new context.'),
        ],
      },
      {
        q: t('ليه الـ recursion العميقة بتعمل crash، وإزاي تحلها؟', 'Why does deep recursion crash, and how do you fix it?'),
        a: t(
          'كل call بيعمل push لـ frame على الـ call stack، والـ stack حجمه محدود. لو العمق كبير (أو مفيش base case) الـ engine بيرمي `RangeError`. الحلول: base case صح، تحويل الـ recursion لـ loop، أو استخدام stack صريح (array في الـ heap). الـ TCO مش حل عملي لأن V8 مش عاملها.',
          'Each call pushes a frame onto a call stack of limited size. If the depth is large (or there is no base case) the engine throws a `RangeError`. Fixes: a correct base case, converting recursion to a loop, or managing an explicit stack (an array on the heap). TCO is not a practical fix because V8 does not implement it.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('إمتى الـ recursion أحسن من الـ iteration رغم كده؟', 'When is recursion still preferable to iteration?')],
        mistakes: [t('إنه يخلط بين stack overflow و memory leak في الـ heap.', 'Confusing a stack overflow with a heap memory leak.')],
      },
      {
        q: t('إيه علاقة الـ call stack بإن الصفحة \"بتهنج\"؟', 'How does the call stack relate to a page \"freezing\"?'),
        a: t(
          'JavaScript في المتصفح عندها call stack واحد على الـ main thread، ونفس الـ thread ده مسؤول عن الـ rendering والـ events. طول ما فيه كود synchronous على الـ stack، الـ event loop مش بيقدر يشغل callbacks ولا يعمل render. فـ loop تقيلة = صفحة متجمدة. الحل: Web Workers أو تقسيم الشغل.',
          'Browser JavaScript has a single call stack on the main thread, and that same thread handles rendering and events. While synchronous code occupies the stack, the event loop cannot run callbacks or render. A heavy loop therefore freezes the page. The fix is Web Workers or chunking the work.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('`setTimeout(fn, 0)` بيساعد هنا إزاي؟', 'How can `setTimeout(fn, 0)` help here?')],
      },
    ],
    related: ['js-advanced-scope', 'js-advanced-hoisting', 'js-advanced-closures', 'js-advanced-this', 'browser'],
    realWorld: [
      t('قراءة الـ stack traces في Sentry أو DevTools عشان توصل لسبب الـ crash في production.', 'Reading stack traces in Sentry or DevTools to locate the cause of production crashes.'),
      t('تحويل parsers ومعالجة JSON/trees العميقة لـ iterative عشان تتجنب stack overflow مع input كبير.', 'Rewriting parsers and deep JSON/tree processing iteratively to avoid stack overflows on large input.'),
      t('فهم ليه الـ UI بيتجمد وقت حسابات تقيلة ونقلها لـ Web Worker.', 'Understanding why the UI freezes during heavy computation and moving it to a Web Worker.'),
    ],
  },
  // ─────────────────────────────────────────────────────────────
  // 2. Scope & Lexical Environment
  // ─────────────────────────────────────────────────────────────
  {
    id: 'js-advanced-scope',
    title: t('الـ Scope والـ Lexical Environment', 'Scope and the Lexical Environment'),
    summary: t(
      'مين يقدر يشوف مين: global و function و block scope، والـ lexical environment والـ scope chain اللي الـ engine بيدور فيه على أي variable.',
      'Who can see what: global, function and block scope, plus the lexical environment and scope chain the engine walks to resolve every variable.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['js-advanced-execution-context'],
    objectives: [
      t('تفرق بين global و function و block scope وتعرف كل keyword بيعمل أنهي scope', 'Distinguish global, function and block scope and know which keyword creates which'),
      t('تشرح الـ lexical environment = environment record + outer reference', 'Explain a lexical environment as an environment record plus an outer reference'),
      t('تعمل trace للـ scope chain lookup خطوة بخطوة وتعرف إمتى بيطلع `ReferenceError`', 'Trace a scope chain lookup step by step and know when a `ReferenceError` is thrown'),
      t('تفهم الـ lexical scoping (مكان الكتابة مش مكان الـ call)', 'Understand lexical scoping (where code is written, not where it is called)'),
      t('تتجنب الـ shadowing المربك وتلوث الـ global object', 'Avoid confusing shadowing and global object pollution'),
    ],
    sections: [
      sec('what', t('يعني إيه Scope؟', 'What is scope?'), [
        p(
          "الـ **scope** هو المنطقة في الكود اللي الـ variable يبقى *ظاهر* ومتاح فيها. بص عليها كده: الـ scope بيجاوب على سؤال \"لو كتبت `x` في السطر ده، أنهي `x` قصدي؟\". من غير scopes، كل variable في البرنامج كله هيبقى global، وأي اسمين زي بعض هيضربوا في بعض.",
          '**Scope** is the region of code in which a variable is *visible* and accessible. Think of it as the answer to: \"if I write `x` on this line, which `x` do I mean?\" Without scopes every variable in the program would be global, and any two identical names would collide.',
        ),
        p(
          "تخيل عمارة: كل شقة ليها حاجاتها (function scope)، وكل أوضة جوه الشقة ممكن يبقى ليها دولاب خاص (block scope)، والسلم والمدخل مشتركين بين الكل (global scope). اللي جوه الأوضة يقدر يشوف حاجات الشقة والمدخل، بس اللي في المدخل مايقدرش يدخل يفتح دولاب أوضتك.",
          'Picture an apartment building: each apartment has its own things (function scope), each room inside can have a private closet (block scope), and the stairwell and lobby are shared by everyone (global scope). Someone in a room can see the apartment and the lobby, but someone in the lobby cannot open your closet.',
        ),
        table(
          [t('نوع الـ Scope', 'Scope type'), t('بيتعمل بـ', 'Created by'), t('مين بيتسجل فيه', 'What registers in it')],
          ['Global', t('الـ script نفسه', 'The script itself'), t('أي declaration برا كل functions والـ blocks', 'Any declaration outside all functions and blocks')],
          ['Module', t('كل ES module file', 'Each ES module file'), t('كل الـ top-level declarations في الملف — مش global', 'All top-level declarations in the file — not global')],
          ['Function', t('كل function (كل call)', 'Every function (per call)'), t('الـ parameters، `var`، `let`، `const`، الـ function declarations', 'Parameters, `var`, `let`, `const`, function declarations')],
          ['Block', t('أي `{ }`: if / for / while / block عادي', 'Any `{ }`: if / for / while / bare block'), t('`let` و `const` و `class` بس — مش `var`', 'Only `let`, `const` and `class` — not `var`')],
        ),
        code('javascript', `
          var g = 'global';

          function outer() {
            var f = 'function';
            if (true) {
              var leaky = 'var ignores blocks';
              let b = 'block';
              const c = 'block too';
            }
            console.log(leaky);   // works
            console.log(typeof b); // 'undefined' — b is gone
          }

          outer();
          console.log(typeof f); // 'undefined'
        `, {
          notes: [
            [6, '`var` مالوش دعوة بالـ block — بيتسجل في scope الـ function كلها.', '`var` ignores blocks — it registers in the whole function scope.'],
            ['7-8', '`let` و `const` عايشين جوه الـ `{}` بس.', '`let` and `const` only live inside the `{}`.'],
            [11, '`typeof` على اسم مش موجود بيرجع `\'undefined\'` بدل ما يرمي error.', '`typeof` on an undeclared name returns `\'undefined\'` instead of throwing.'],
            [15, '`f` محبوس في scope الـ `outer`.', '`f` is locked inside the scope of `outer`.'],
          ],
          output: `
            var ignores blocks
            undefined
            undefined
          `,
        }),
      ]),

      sec('lexical-environment', t('الـ Lexical Environment من جوه', 'The lexical environment internally'), [
        p(
          "في [[js-advanced-execution-context]] قلنا إن كل execution context فيه lexical environment. تعالى نفتحه. الـ **lexical environment** عبارة عن حاجتين بس:",
          'In [[js-advanced-execution-context]] we said every execution context has a lexical environment. Let us open it up. A **lexical environment** consists of just two things:',
        ),
        ol(
          ["**Environment Record**: جدول بيربط كل اسم (identifier) بقيمته — زي الـ `{ name: 'Ali', age: 25 }`. ده المكان اللي الـ variables بتتخزن فيه فعلاً.", "**Environment Record**: a table mapping each identifier to its value — like `{ name: 'Ali', age: 25 }`. This is where variables actually live."],
          ["**Outer reference** (في الـ spec اسمه internal slot `OuterEnv`): pointer للـ lexical environment اللي برا. الـ global environment الـ outer بتاعه `null`.", '**Outer reference** (internal slot `OuterEnv` in the spec): a pointer to the enclosing lexical environment. The global environment\'s outer is `null`.'],
        ),
        p(
          "الـ environments دي مربوطة ببعض بالـ outer references وبتعمل سلسلة اسمها **scope chain**. والنقطة الجوهرية: الـ outer reference بيتحدد حسب **مكان كتابة** الـ function في الكود (lexical = متعلق بالنص المكتوب)، مش حسب مين ناداها. لما الـ function بتتعمل، الـ engine بيحفظ جواها internal slot اسمه `Environment` بيشاور على الـ environment اللي اتعملت فيه، ولما تتنادي، الـ environment الجديد بتاعها بياخد الـ outer من الـ slot ده.",
          'These environments are linked by their outer references, forming the **scope chain**. The crucial point: the outer reference is fixed by **where the function is written** in the source (lexical = relating to the source text), not by who calls it. When a function object is created the engine stores an internal slot called `Environment` pointing at the environment it was created in; when the function is called, its new environment takes its outer from that slot.',
        ),
        h('أنواع الـ Environment Records', 'Kinds of environment records'),
        table(
          [t('النوع', 'Kind'), t('بيستخدم فين', 'Used for'), t('ملاحظة', 'Note')],
          ['Declarative', t('الـ blocks و `let/const/class`', 'Blocks and `let/const/class`'), t('بيخزن الـ bindings مباشرة', 'Stores bindings directly')],
          ['Function', t('جسم أي function', 'Every function body'), t('Declarative + `this` و `arguments` و `super`', 'Declarative plus `this`, `arguments`, `super`')],
          ['Object', t('الـ `var` الـ global و `with`', 'Global `var` and `with`'), t('الـ bindings هي properties على object حقيقي (`window`)', 'Bindings are properties on a real object (`window`)')],
          ['Global', t('الـ global scope', 'The global scope'), t('مركب: Object record (`window`) + Declarative record (`let/const`)', 'Composite: Object record (`window`) + Declarative record (`let/const`)')],
          ['Module', t('كل ES module', 'Each ES module'), t('Declarative + import bindings (live bindings)', 'Declarative plus import bindings (live bindings)')],
        ),
        code('javascript', `
          const app = 'Shop';

          function checkout(cart) {
            const tax = 0.14;

            function total() {
              const sum = cart.reduce((s, item) => s + item.price, 0);
              return app + ': ' + sum * (1 + tax);
            }

            return total();
          }

          console.log(checkout([{ price: 100 }, { price: 50 }]));
        `, {
          notes: [
            [1, 'في الـ Global environment record (الجزء الـ declarative).', 'Lives in the Global environment record (declarative part).'],
            [4, 'في الـ environment بتاع `checkout` مع `cart` و `total`.', 'Lives in the `checkout` environment alongside `cart` and `total`.'],
            [7, '`sum` محلي، لكن `cart` مش موجود هنا فالـ lookup بيطلع خطوة لـ `checkout`.', '`sum` is local, but `cart` is not here, so lookup climbs one step to `checkout`.'],
            [8, '`tax` في `checkout` (خطوة واحدة)، و `app` في الـ Global (خطوتين).', '`tax` is found in `checkout` (one hop), `app` in Global (two hops).'],
          ],
          output: 'Shop: 171',
        }),
        diagram(t(`
          flowchart BT
            T["Environment: total<br/>record: sum<br/>outer ↓"] -->|outer| C["Environment: checkout<br/>record: cart, tax, total<br/>outer ↓"]
            C -->|outer| G["Global Environment<br/>record: app, checkout<br/>+ window properties"]
            G -->|outer| N["null"]
            L["lookup: app"] -.->|"1. مش في total"| T
            L -.->|"2. مش في checkout"| C
            L -.->|"3. لقيته في Global"| G
        `, `
          flowchart BT
            T["Environment: total<br/>record: sum<br/>outer ↓"] -->|outer| C["Environment: checkout<br/>record: cart, tax, total<br/>outer ↓"]
            C -->|outer| G["Global Environment<br/>record: app, checkout<br/>+ window properties"]
            G -->|outer| N["null"]
            L["lookup: app"] -.->|"1. not in total"| T
            L -.->|"2. not in checkout"| C
            L -.->|"3. found in Global"| G
        `), t('الـ scope chain: الـ lookup بيبدأ من الـ environment الحالي ويطلع لفوق عبر الـ outer لحد ما يلاقي الاسم أو يوصل لـ null.', 'The scope chain: lookup starts in the current environment and climbs through outer links until it finds the name or reaches null.')),
      ]),

      sec('scope-chain-lookup', t('الـ Scope Chain Lookup خطوة بخطوة', 'Scope chain lookup step by step'), [
        p(
          "لما الـ engine يقابل identifier (اسم variable)، بيعمل عملية اسمها *identifier resolution*:",
          'When the engine meets an identifier, it performs *identifier resolution*:',
        ),
        ol(
          ["يدور في الـ environment record الحالي.", 'Look in the current environment record.'],
          ["لو لقاه → يستخدمه ويوقف فوراً (أقرب واحد يكسب).", 'If found → use it and stop immediately (the nearest one wins).'],
          ["لو ملقاهوش → يروح للـ outer ويكرر.", 'If not found → move to the outer environment and repeat.'],
          ["لو وصل لـ `null` من غير ما يلاقيه: في القراءة → `ReferenceError: x is not defined`. في الـ assignment في strict mode → `ReferenceError` برضو. في الـ assignment في sloppy mode → بيعمل global variable جديد على `window` (ودي كارثة).", 'If it reaches `null` without a match: on read → `ReferenceError: x is not defined`. On assignment in strict mode → also a `ReferenceError`. On assignment in sloppy mode → silently creates a new global property on `window` (a disaster).'],
        ),
        info(
          "الـ lookup بيمشي لفوق بس، عمره ما بينزل. الـ outer function مستحيل تشوف variables الـ inner function. وكمان الـ engines الحديثة (V8) بتحسب مكان كل variable وقت الـ compile، فالـ lookup عملياً سريع جداً — بس النموذج الذهني (الـ chain) هو اللي بيحدد النتيجة.",
          'Lookup only goes up, never down. An outer function can never see an inner function\'s variables. Modern engines (V8) resolve most variable locations at compile time, so lookup is fast in practice — but the mental model (the chain) is what determines the result.',
        ),
        code('javascript', `
          'use strict';
          function register() {
            usrName = 'Mona'; // typo: should be userName
          }
          register();
        `, {
          title: t('الـ strict mode بيمسك الـ typo', 'Strict mode catches the typo'),
          notes: [[3, 'من غير `\'use strict\'` السطر ده كان هيعمل `window.usrName` في صمت. مع الـ strict بيرمي error. الـ ES modules والـ classes strict تلقائياً.', 'Without `\'use strict\'` this line would silently create `window.usrName`. In strict mode it throws. ES modules and classes are strict automatically.']],
          output: 'Uncaught ReferenceError: usrName is not defined',
        }),
        h('Lexical scope مش Dynamic scope', 'Lexical scope, not dynamic scope'),
        p(
          "ده أكتر سؤال بيوقع الناس في الـ interviews. الـ function بتدور في الـ scope اللي **اتكتبت** فيه، مش الـ scope اللي **اتنادت** منه.",
          'This is the question that trips people up most in interviews. A function looks up names in the scope where it was **written**, not the scope it was **called** from.',
        ),
        code('javascript', `
          const label = 'global';

          function printLabel() {
            console.log(label);
          }

          function run() {
            const label = 'local to run';
            printLabel();
          }

          run();
        `, {
          notes: [
            [4, 'الـ outer بتاع `printLabel` هو الـ Global لأنها اتكتبت هناك.', 'The outer of `printLabel` is Global because that is where it was written.'],
            [9, 'مناداتها من جوه `run` مش بتغير الـ outer بتاعها — الـ `label` المحلي هنا مش ظاهر لها.', 'Calling it from inside `run` does not change its outer — the local `label` here is invisible to it.'],
          ],
          output: 'global',
        }),
        tip(
          "الاستثناء الوحيد اللي \"شبه dynamic\" في JavaScript هو `this` — بيتحدد بطريقة الـ call مش بمكان الكتابة (إلا في الـ arrow functions). عشان كده ليه درس لوحده: [[js-advanced-this]].",
          'The one \"dynamic-like\" exception in JavaScript is `this` — it is determined by how a function is called, not where it is written (except in arrow functions). That is why it gets its own lesson: [[js-advanced-this]].',
        ),
      ]),

      sec('block-scope', t('الـ Block Scope بالتفصيل', 'Block scope in detail'), [
        p(
          "قبل ES2015 كان فيه global و function scope بس، والـ `var` كان بيعدي من الـ blocks. `let` و `const` جم بـ block scope حقيقي: كل `{}` فيها lexical declaration بتعمل declarative environment جديد، الـ outer بتاعه هو الـ environment اللي حواليه.",
          'Before ES2015 there was only global and function scope, and `var` leaked out of blocks. `let` and `const` introduced true block scope: every `{}` containing a lexical declaration creates a new declarative environment whose outer is the surrounding environment.',
        ),
        code('javascript', `
          function pricing(isVip) {
            let discount = 0;
            if (isVip) {
              let discount = 0.2;   // a NEW binding in the if-block
              console.log('inside block:', discount);
            }
            console.log('after block:', discount);

            for (let i = 0; i < 2; i++) {
              // each iteration gets its own environment with its own i
            }
            // console.log(i); // ReferenceError: i is not defined
          }
          pricing(true);
        `, {
          notes: [
            [4, 'ده shadowing: binding جديد في environment الـ block بيغطي على الخارجي.', 'This is shadowing: a new binding in the block environment hides the outer one.'],
            [7, 'الـ block environment اتشال، فرجعنا نشوف `discount` بتاع الـ function.', 'The block environment is gone, so we see the function-level `discount` again.'],
            ['9-11', 'الـ `for (let ...)` بيعمل environment جديد لكل iteration — ده سر حل مشكلة الـ closures في الـ loops.', '`for (let ...)` creates a fresh environment per iteration — the key to fixing loop closures.'],
          ],
          output: `
            inside block: 0.2
            after block: 0
          `,
        }),
        version(
          "ES2015+: `let` و `const` و `class` بـ block scope. الـ `var` لسه function-scoped لأسباب توافق — اعتبره legacy في الكود الجديد.",
          'ES2015+: `let`, `const` and `class` are block-scoped. `var` remains function-scoped for backward compatibility — treat it as legacy in new code.',
        ),
        h('الـ Shadowing وحالة الـ illegal shadowing', 'Shadowing and illegal shadowing'),
        p(
          "الـ **shadowing** إنك تعرّف variable في scope داخلي بنفس اسم variable في scope خارجي. مسموح، بس ليه قاعدة: مينفعش `var` جوه block يحاول يعدي فوق `let` بنفس الاسم في نفس الـ function، لأن الـ `var` بيطلع لـ scope الـ function فيتصادم مع الـ `let`.",
          '**Shadowing** means declaring a variable in an inner scope with the same name as one in an outer scope. It is allowed, with one rule: a `var` inside a block cannot share a name with a `let` in the enclosing function scope, because the `var` hoists to the function scope and collides with the `let`.',
        ),
        code('javascript', `
          function ok() {
            var x = 1;
            { let x = 2; }   // fine: let shadows var inside a block
          }

          function broken() {
            let y = 1;
            { var y = 2; }   // SyntaxError: Identifier 'y' has already been declared
          }
        `, {
          notes: [[8, 'الـ `var y` بيتسجل في scope الـ function اللي فيه `let y` بالفعل → SyntaxError قبل ما الكود يشتغل أصلاً.', '`var y` registers in the function scope where `let y` already exists → a SyntaxError before any code runs.']],
          output: "SyntaxError: Identifier 'y' has already been declared",
        }),
      ]),

      sec('global-pollution', t('تلوث الـ Global Object', 'Global object pollution'), [
        p(
          "أي `var` أو function declaration في الـ top level بتاع classic script بيبقى property على `window`. ده معناه إن كل scripts الصفحة (كودك، الـ analytics، الـ chat widget، الـ extensions) بيتشاركوا نفس الـ namespace. اسم زي `config` أو `init` أو `user` ممكن يتكتب فوقه من script تاني في صمت.",
          'Every top-level `var` or function declaration in a classic script becomes a property of `window`. That means every script on the page (your code, analytics, a chat widget, extensions) shares one namespace. A name like `config`, `init` or `user` can be silently overwritten by another script.',
        ),
        code('javascript', `
          // classic <script> in a browser
          var name = 42;
          console.log(typeof name); // 'string' !
          console.log(name);        // '42'

          var status = { ok: true };
          console.log(status);      // '[object Object]'
        `, {
          title: t('مثال حقيقي: `window.name` و `window.status`', 'Real example: `window.name` and `window.status`'),
          notes: [
            [2, '`window.name` property موجودة أصلاً وليها setter بيحول أي قيمة لـ string.', '`window.name` already exists and has a setter that converts any value to a string.'],
            [6, 'نفس الكلام مع `window.status` — الـ object اتحول لـ string واتدمر.', 'Same with `window.status` — the object is coerced to a string and destroyed.'],
          ],
          output: `
            string
            42
            [object Object]
          `,
        }),
        h('الحلول', 'Solutions'),
        table(
          [t('الأسلوب', 'Approach'), t('بيمنع التلوث إزاي', 'How it prevents pollution'), t('الحالة', 'Status')],
          [t('ES Modules (`type="module"`)', 'ES Modules (`type="module"`)'), t('كل ملف ليه module scope، ولا حاجة بتروح `window`', 'Each file has its own module scope; nothing reaches `window`'), t('الأفضل حالياً', 'Recommended')],
          [t('`let` / `const` في الـ top level', '`let` / `const` at top level'), t('مش بيعملوا properties على `window` (بس لسه global مشتركين بين الـ scripts)', 'Not added to `window` (but still globally shared across scripts)'), t('أحسن من `var`', 'Better than `var`')],
          [t('IIFE', 'IIFE'), t('بيلف الكود في function scope', 'Wraps code in a function scope'), t('Legacy — قبل الـ modules', 'Legacy — pre-modules')],
          [t('Bundlers (Vite, webpack)', 'Bundlers (Vite, webpack)'), t('بيلفوا كل module في scope خاص', 'Wrap each module in its own scope'), t('بيحصل تلقائياً', 'Automatic')],
        ),
        code('javascript', `
          // Legacy IIFE pattern (pre-ES modules)
          (function () {
            var config = { api: '/v1' }; // private to this function
            window.MyLib = { getApi: () => config.api }; // one deliberate global
          })();

          console.log(typeof config);    // 'undefined'
          console.log(MyLib.getApi());   // '/v1'
        `, {
          output: `
            undefined
            /v1
          `,
        }),
        playground({
          title: t('جرب الـ scope chain بنفسك', 'Explore the scope chain yourself'),
          js: `
            const level = 'global';

            function outer() {
              const level = 'outer';
              const onlyOuter = 'visible to inner';

              function inner() {
                const level = 'inner';
                console.log('level ->', level);         // nearest wins
                console.log('onlyOuter ->', onlyOuter); // found one hop up
                console.log('globalThis.level ->', globalThis.level); // let is NOT on the global object
              }
              inner();
            }
            outer();

            // lexical, not dynamic:
            function show() { console.log('show sees:', level); }
            function caller() { const level = 'caller'; show(); }
            caller();

            // lookup failure
            try { console.log(missing); }
            catch (e) { console.log(e.name + ': ' + e.message); }
          `,
        }),
      ]),

      sec('compare', t('مقارنة var و let و const من ناحية الـ scope', 'var vs let vs const from a scope perspective'), [
        table(
          [t('الخاصية', 'Property'), 'var', 'let', 'const'],
          [t('الـ Scope', 'Scope'), 'Function', 'Block', 'Block'],
          [t('بيتعمل property على `window` في الـ global', 'Becomes a `window` property at global level'), t('أيوه', 'Yes'), t('لأ', 'No'), t('لأ', 'No')],
          [t('Redeclare في نفس الـ scope', 'Redeclare in same scope'), t('مسموح', 'Allowed'), 'SyntaxError', 'SyntaxError'],
          [t('Reassign', 'Reassign'), t('مسموح', 'Allowed'), t('مسموح', 'Allowed'), 'TypeError'],
          [t('قبل سطر الـ declaration', 'Before declaration line'), 'undefined', t('ReferenceError (TDZ)', 'ReferenceError (TDZ)'), t('ReferenceError (TDZ)', 'ReferenceError (TDZ)')],
          [t('binding جديد لكل loop iteration', 'New binding per loop iteration'), t('لأ', 'No'), t('أيوه', 'Yes'), t('أيوه (في `for...of`)', 'Yes (in `for...of`)')],
        ),
        p(
          "الـ TDZ و \"قبل سطر الـ declaration\" هنفصّلهم في [[js-advanced-hoisting]]، والـ binding الجديد لكل iteration هنشوف أهميته في [[js-advanced-closures]].",
          'The TDZ and \"before the declaration line\" are detailed in [[js-advanced-hoisting]], and the per-iteration binding becomes essential in [[js-advanced-closures]].',
        ),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تنسى `let`/`const` وتكتب `count = 0` جوه function في sloppy mode — بيتعمل global في صمت، وكل call بيلعب في نفس الـ variable.",
          'Forgetting `let`/`const` and writing `count = 0` inside a function in sloppy mode — it silently becomes a global, and every call mutates the same variable.',
        ),
        mistake(
          "إنك تفتكر إن الـ function بتشوف variables الـ function اللي نادتها. الـ scope بيتحدد بمكان الكتابة. لو محتاج قيمة من الـ caller، ابعتها كـ argument.",
          'Assuming a function can see its caller\'s variables. Scope is decided by where code is written. If you need a value from the caller, pass it as an argument.',
        ),
        mistake(
          "إنك تعمل shadowing لأسماء مهمة (زي `name`، `event`، `data`) في scopes متداخلة كتير، فتقرا الكود وتفتكر إنك بتعدل الخارجي وانت بتعدل الداخلي.",
          'Shadowing important names (`name`, `event`, `data`) across many nested scopes, so you read the code thinking you modify the outer variable while you actually modify the inner one.',
        ),
        best(
          "استخدم `const` بشكل افتراضي، و `let` لما تحتاج reassign، وماتستخدمش `var` في كود جديد. وفعّل ESLint rules زي `no-shadow` و `no-undef` و `no-implicit-globals`.",
          'Default to `const`, use `let` when you need to reassign, and avoid `var` in new code. Enable ESLint rules such as `no-shadow`, `no-undef` and `no-implicit-globals`.',
        ),
        best(
          "عرّف الـ variable في أضيق scope ممكن وأقرب مكان لاستخدامه. الـ scope الضيق = أخطاء أقل وكود أسهل في القراية و garbage collection أبكر.",
          'Declare each variable in the narrowest possible scope, as close to its use as possible. Narrow scope means fewer bugs, more readable code and earlier garbage collection.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ lexical environment بيتكون من إيه؟', 'What does a lexical environment consist of?'),
        options: [t('الـ call stack والـ heap', 'The call stack and the heap'), t('Environment record + outer reference', 'An environment record plus an outer reference'), t('`this` والـ prototype', '`this` and the prototype'), t('الـ global object بس', 'Only the global object')],
        answer: 1,
        explanation: t('الـ environment record بيخزن الـ bindings، والـ outer reference بيربطه بالـ environment اللي برا وده اللي بيعمل الـ scope chain.', 'The environment record stores bindings; the outer reference links to the enclosing environment, forming the scope chain.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الكود ده بيطبع إيه؟\n`const x = 1; function f() { console.log(x); } function g() { const x = 2; f(); } g();`', 'What does this print?\n`const x = 1; function f() { console.log(x); } function g() { const x = 2; f(); } g();`'),
        options: [t('1', '1'), t('2', '2'), t('undefined', 'undefined'), t('ReferenceError', 'ReferenceError')],
        answer: 0,
        explanation: t('Lexical scoping: `f` اتكتبت في الـ global، فالـ outer بتاعها الـ global مهما مين ناداها.', 'Lexical scoping: `f` was written at global level, so its outer is Global regardless of who calls it.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`if (true) { var a = 1; let b = 2; }` — بعد الـ block، إيه اللي متاح؟', '`if (true) { var a = 1; let b = 2; }` — after the block, what is accessible?'),
        options: [t('a و b', 'a and b'), t('a بس', 'Only a'), t('b بس', 'Only b'), t('ولا واحد', 'Neither')],
        answer: 1,
        explanation: t('`var` بيتجاهل الـ blocks ويتسجل في الـ function أو الـ global scope، و `let` محبوس في الـ block.', '`var` ignores blocks and registers in the function/global scope, while `let` is confined to the block.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في sloppy mode، `function f() { total = 5; } f();` من غير أي declaration لـ `total` — إيه اللي بيحصل؟', 'In sloppy mode, `function f() { total = 5; } f();` with no declaration of `total` — what happens?'),
        options: [t('ReferenceError', 'ReferenceError'), t('`total` بيبقى local في `f`', '`total` becomes local to `f`'), t('بيتعمل `window.total = 5` في صمت', '`window.total = 5` is silently created'), t('SyntaxError', 'SyntaxError')],
        answer: 2,
        explanation: t('الـ lookup وصل لـ null من غير ما يلاقي `total`؛ في sloppy mode الـ assignment بيعمل global property. في strict mode كان هيرمي ReferenceError.', 'Lookup reached null without finding `total`; in sloppy mode the assignment creates a global property. In strict mode it would throw a ReferenceError.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('ارسم الـ scope chain وتوقع الـ output', 'Draw the scope chain and predict the output'),
        difficulty: 'intermediate',
        requirements: [
          t('توقع كل سطر هيطبع إيه قبل ما تشغل الكود اللي في الحل.', 'Predict what each line prints before running the solution code.'),
          t('لكل `console.log` اكتب كام \"hop\" الـ lookup عمل لحد ما لقى الاسم.', 'For each `console.log`, write how many hops the lookup took to find the name.'),
          t('صلح السطر اللي بيرمي error من غير ما تغير الـ output بتاع الباقي.', 'Fix the line that throws without changing the output of the others.'),
        ],
        hints: [t('ابدأ من الـ environment الحالي وامشي على الـ outer بس — عمرك ما تنزل لـ function داخلية.', 'Start in the current environment and only follow outer links — never descend into an inner function.')],
        expected: t('`A 1` ثم `B 2` ثم `C 3` ثم error لـ `d` قبل التصليح.', '`A 1`, then `B 2`, then `C 3`, then an error for `d` before the fix.'),
        solution: {
          lang: 'javascript',
          code: `const a = 1;

function one() {
  const b = 2;
  function two() {
    const c = 3;
    console.log('A', a); // 2 hops: two -> one -> Global
    console.log('B', b); // 1 hop:  two -> one
    console.log('C', c); // 0 hops: local
    if (true) {
      const d = 4;
    }
    // console.log('D', d); // ReferenceError: d is block-scoped
  }
  two();
  // console.log(c); // ReferenceError: lookup never goes DOWN into two
}
one();

// Fix: move the log inside the block (or declare d in two's scope)
// if (true) { const d = 4; console.log('D', d); }`,
        },
        explanation: t(
          'كل lookup بيبدأ محلي ويطلع عبر الـ outer. `d` اتعرف في block environment اتشال بعد الـ `}`، فمحدش برا الـ block يقدر يوصله.',
          'Every lookup starts locally and climbs via outer links. `d` lives in a block environment that is discarded after the `}`, so nothing outside the block can reach it.',
        ),
      },
      {
        title: t('صلح تلوث الـ globals', 'Fix global pollution'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك script قديم بيعرف `var items = []`، `var add`، `var total` في الـ global.', 'You have a legacy script defining `var items = []`, `var add` and `var total` globally.'),
          t('اعمل refactor بحيث يبقى فيه global واحد بس اسمه `Cart` بيكشف `add` و `total`.', 'Refactor so only one global, `Cart`, exists, exposing `add` and `total`.'),
          t('`items` لازم يبقى مش متاح من برا.', '`items` must not be reachable from outside.'),
        ],
        hints: [t('IIFE بترجع object، أو ES module بيعمل export.', 'An IIFE returning an object, or an ES module export.')],
        expected: t('`typeof items === \'undefined\'` و `Cart.total()` شغالة.', '`typeof items === \'undefined\'` and `Cart.total()` works.'),
        solution: {
          lang: 'javascript',
          code: `var Cart = (function () {
  const items = [];
  function add(name, price) { items.push({ name, price }); }
  function total() { return items.reduce((s, i) => s + i.price, 0); }
  return { add, total };
})();

Cart.add('Koshary', 45);
Cart.add('Tea', 10);
console.log(Cart.total());   // 55
console.log(typeof items);   // 'undefined'

// Modern equivalent: cart.js as an ES module
// const items = [];
// export function add(name, price) { items.push({ name, price }); }
// export function total() { ... }`,
        },
        explanation: t(
          'الـ IIFE بيعمل function scope خاص؛ `items` و `add` و `total` بيتسجلوا فيه مش في `window`. الـ object اللي بيرجع هو بس اللي بيتشاف من برا. ده تمهيد للـ module pattern اللي هنشوفه في [[js-advanced-closures]].',
          'The IIFE creates a private function scope; `items`, `add` and `total` register there instead of on `window`. Only the returned object is visible outside. This previews the module pattern in [[js-advanced-closures]].',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه هو الـ scope chain، والـ lookup بيحصل إزاي؟', 'What is the scope chain and how does lookup work?'),
        a: t(
          'كل lexical environment فيه environment record و outer reference. الـ environments دي مربوطة ببعض وبتكوّن الـ scope chain. الـ lookup بيبدأ في الـ environment الحالي، ولو ملقاش الاسم بيطلع للـ outer، لحد ما يلاقيه (أقرب واحد يكسب) أو يوصل لـ null فيرمي `ReferenceError`. الـ chain بتتحدد بمكان كتابة الكود (lexical scoping).',
          'Each lexical environment has an environment record and an outer reference; linked together they form the scope chain. Lookup starts in the current environment and, if the name is missing, climbs to the outer one until it finds it (nearest wins) or reaches null and throws a `ReferenceError`. The chain is fixed by where code is written (lexical scoping).',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [
          t('إيه الفرق بين lexical و dynamic scoping؟ وهل فيه حاجة dynamic في JS؟', 'What is the difference between lexical and dynamic scoping, and is anything dynamic in JS?'),
          t('ليه `let` في الـ global مش بيبان على `window`؟', 'Why does a global `let` not appear on `window`?'),
        ],
        mistakes: [t('إنه يقول إن الـ lookup بيدور في الـ caller.', 'Saying lookup searches the caller.')],
      },
      {
        q: t('إيه الفرق بين function scope و block scope؟ ادّي مثال لـ bug بسبب `var`.', 'What is the difference between function and block scope? Give a bug caused by `var`.'),
        a: t(
          '`var` بيتسجل في أقرب function (أو global) ومش بيعترف بالـ blocks، أما `let/const` فكل `{}` بتعمل لهم environment جديد. Bug مشهور: `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` بيطبع 3 3 3 لأن فيه `i` واحد مشترك. بـ `let` كل iteration ليه `i` خاص فيطبع 0 1 2.',
          '`var` registers in the nearest function (or global) and ignores blocks, while every `{}` gives `let/const` a fresh environment. Classic bug: `for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))` logs 3 3 3 because there is one shared `i`. With `let` each iteration has its own `i`, logging 0 1 2.',
        ),
        level: 'junior',
        kind: 'coding',
        followUps: [t('إزاي كنت هتحلها قبل ES2015؟', 'How would you fix it before ES2015?')],
      },
      {
        q: t('لقيت قيمة global بتتغير لوحدها في production. هتدور إزاي؟', 'A global value changes unexpectedly in production. How do you investigate?'),
        a: t(
          'أشك في global pollution: script تاني (analytics، widget) بيستخدم نفس الاسم، أو assignment من غير declaration في sloppy mode. أدور على الاسم في كل الـ scripts، أستخدم `Object.defineProperty(window, \'x\', { set() { debugger; } })` عشان أمسك مين بيكتب، وبعدين أنقل الكود لـ ES modules وأفعّل strict mode و ESLint `no-implicit-globals`.',
          'I would suspect global pollution: another script (analytics, a widget) using the same name, or an undeclared assignment in sloppy mode. Search all scripts for the name, use `Object.defineProperty(window, \'x\', { set() { debugger; } })` to catch the writer, then move the code to ES modules and enable strict mode and ESLint `no-implicit-globals`.',
        ),
        level: 'mid',
        kind: 'debugging',
        mistakes: [t('إنه يحل المشكلة بتغيير الاسم بس من غير ما يمنع التلوث من الأساس.', 'Only renaming the variable without preventing pollution at its root.')],
      },
    ],
    related: ['js-advanced-execution-context', 'js-advanced-hoisting', 'js-advanced-closures', 'js-advanced-this', 'js-basics'],
    realWorld: [
      t('الـ ES modules والـ bundlers بيدّوا كل ملف scope خاص فبيمنعوا التصادم بين الـ libraries.', 'ES modules and bundlers give each file its own scope, preventing collisions between libraries.'),
      t('الـ DevTools Scope panel (Local / Closure / Script / Global) هو نفسه الـ scope chain متشاف.', 'The DevTools Scope panel (Local / Closure / Script / Global) is the scope chain made visible.'),
      t('الـ React hooks والـ event handlers بتعتمد على الـ lexical scope عشان توصل للـ props والـ state.', 'React hooks and event handlers rely on lexical scope to access props and state.'),
    ],
  },
];

export default lessons;
