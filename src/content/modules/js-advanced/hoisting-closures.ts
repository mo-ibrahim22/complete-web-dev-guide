import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── hoisting & TDZ
  {
    id: 'js-advanced-hoisting',
    title: t('الـ Hoisting والـ Temporal Dead Zone', 'Hoisting and the Temporal Dead Zone'),
    summary: t(
      'إيه اللي بيحصل فعلًا لما الـ engine بيعمل hoisting: الفرق بين var و let/const و functions و classes، والـ TDZ خطوة بخطوة.',
      'What really happens when the engine hoists: how var, let/const, functions and classes differ, and the TDZ step by step.',
    ),
    difficulty: 'intermediate',
    minutes: 16,
    prerequisites: ['js-advanced-execution-context', 'js-advanced-scope'],
    objectives: [
      t('تفهم إن الـ hoisting نتيجة للـ creation phase مش \"نقل للكود لفوق\"', 'Understand hoisting as a consequence of the creation phase, not \"moving code up\"'),
      t('تتوقع سلوك `var` و `let` و `const` و function declarations و classes قبل سطر التعريف', 'Predict how `var`, `let`, `const`, function declarations and classes behave before their line'),
      t('تشرح الـ Temporal Dead Zone وليه موجودة', 'Explain the Temporal Dead Zone and why it exists'),
      t('تحل أسئلة output prediction بتاعة الـ hoisting في الـ interviews', 'Solve hoisting output-prediction interview questions'),
    ],
    sections: [
      sec('what', t('يعني إيه Hoisting بجد؟', 'What hoisting really is'), [
        p(
          "الشرح الشائع إن \"الـ declarations بتتنقل لأول الـ scope\". ده تشبيه بس، مفيش كود بيتنقل. اللي بيحصل فعلًا زي ما شفنا في [[js-advanced-execution-context]]: قبل ما أي scope يبدأ تنفيذ، الـ engine بيعمل **creation phase** بيمسح فيها الكود ويسجّل كل الـ declarations في الـ environment record. الفرق بين الأنواع هو **بيتسجلوا بقيمة إيه**.",
          "The popular explanation is that \"declarations are moved to the top of the scope\". That is only a metaphor; no code moves. What actually happens, as seen in [[js-advanced-execution-context]], is that before a scope starts executing, the engine runs a **creation phase** that scans the code and registers every declaration in the environment record. The kinds differ in **what value they are registered with**.",
        ),
        table(
          [t('الـ Declaration', 'Declaration'), t('بيتسجل في الـ creation phase بـ', 'Registered in creation phase as'), t('الوصول قبل السطر', 'Access before its line'), 'Scope'],
          ['`var x`', '`undefined`', '`undefined`', 'Function'],
          ['`let x` / `const x`', t('uninitialized (TDZ)', 'uninitialized (TDZ)'), 'ReferenceError', 'Block'],
          ['`function f() {}`', t('الـ function كاملة', 'The full function object'), t('شغال', 'Works'), t('Function (block في strict)', 'Function (block in strict)')],
          ['`class C {}`', t('uninitialized (TDZ)', 'uninitialized (TDZ)'), 'ReferenceError', 'Block'],
          ['`import`', t('binding جاهز (live)', 'Ready (live) binding'), t('شغال', 'Works'), 'Module'],
        ),
        diagram(t(`
          flowchart LR
            subgraph CP["Creation phase"]
              A["var count → undefined"]
              B["let total → uninitialized"]
              C["function greet → function كاملة"]
            end
            subgraph EP["Execution phase"]
              D["سطر سطر: assignments وتنفيذ"]
            end
            CP --> EP
        `, `
          flowchart LR
            subgraph CP["Creation phase"]
              A["var count → undefined"]
              B["let total → uninitialized"]
              C["function greet → full function"]
            end
            subgraph EP["Execution phase"]
              D["line by line: assignments and execution"]
            end
            CP --> EP
        `), t('كل الـ declarations بتتسجل قبل التنفيذ، بس بحالات مختلفة.', 'All declarations are registered before execution, but in different states.')),
      ]),

      sec('var', t('الـ `var`: موجود بس `undefined`', '`var`: present but `undefined`'), [
        code('javascript', `
          console.log(price);
          var price = 50;
          console.log(price);

          function checkout() {
            console.log(discount);
            if (false) {
              var discount = 10;
            }
            console.log(discount);
          }
          checkout();
        `, {
          notes: [
            [1, '`price` اتسجل بـ `undefined` في الـ creation phase، فمفيش error.', '`price` was registered as `undefined` in the creation phase, so no error.'],
            [8, 'الـ `var` بيتعمل hoisting للـ function كلها حتى لو جوه `if` عمره ما اتنفذ.', '`var` is hoisted to the whole function even inside an `if` that never runs.'],
          ],
          output: `
            undefined
            50
            undefined
            undefined
          `,
        }),
        p(
          "الـ engine شاف الكود ده كأنه مكتوب كده: `var price; console.log(price); price = 50;`. الـ **declaration** اتسجل، لكن الـ **assignment** فضل مكانه. ده سبب bugs كتير قبل ES2015: variable بيتقري قبل ما يتعمله assignment ومفيش أي تحذير.",
          "The engine treats the code as if written `var price; console.log(price); price = 50;`. The **declaration** is registered, but the **assignment** stays where it is. That caused many pre-ES2015 bugs: a variable read before assignment with no warning at all.",
        ),
      ]),

      sec('tdz', t('الـ TDZ: الـ let و const و class', 'The TDZ: let, const and class'), [
        p(
          "الـ `let` و `const` **بيتعملهم hoisting برضه** (ده سؤال interview مشهور). الـ binding بيتعمل في الـ creation phase، بس بيفضل **uninitialized**. المسافة من أول الـ scope لحد سطر التعريف اسمها **Temporal Dead Zone**: أي قراءة أو كتابة للـ variable فيها بترمي `ReferenceError`.",
          "`let` and `const` **are hoisted too** (a well-known interview question). The binding is created in the creation phase but remains **uninitialized**. The span from the start of the scope to the declaration line is the **Temporal Dead Zone**: any read or write there throws a `ReferenceError`.",
        ),
        code('javascript', `
          const label = 'outer';

          function show() {
            console.log(label);
            const label = 'inner';
          }

          try { show(); } catch (e) { console.log(e.name + ': ' + e.message); }
        `, {
          notes: [
            [4, 'لو الـ `const` مكنش بيتعمله hoisting كان طبع `outer`. لكن `label` الداخلي موجود من أول الـ function في الـ TDZ وبيعمل shadow للبراني.', 'If `const` were not hoisted this would print `outer`. But the inner `label` exists from the start of the function in its TDZ, shadowing the outer one.'],
          ],
          output: "ReferenceError: Cannot access 'label' before initialization",
        }),
        p(
          "ليه \"Temporal\"؟ لأن الـ TDZ بتعتمد على **وقت التنفيذ** مش مكان الكود. function مكتوبة فوق ممكن تستخدم `let` مكتوب تحت عادي، طالما **ناديتها** بعد ما السطر اتنفذ.",
          "Why \"temporal\"? Because the TDZ depends on **execution time**, not source position. A function written above may use a `let` declared below, as long as it is **called** after that line has run.",
        ),
        code('javascript', `
          function printTotal() {
            console.log('total =', total);
          }

          let total = 100;
          printTotal();
        `, {
          notes: [[6, 'وقت النداء `total` اتعمله initialize خلاص، فمفيش TDZ.', 'By call time `total` is initialised, so there is no TDZ.']],
          output: 'total = 100',
        }),
        ul(
          ["حتى `typeof` مش آمن في الـ TDZ: `typeof x; let x;` بيرمي ReferenceError (عكس variable مش موجود خالص اللي `typeof` بيرجعله `'undefined'`).", "Even `typeof` is unsafe in the TDZ: `typeof x; let x;` throws a ReferenceError (unlike a fully undeclared variable, for which `typeof` returns `'undefined'`)."],
          ["الـ default parameters ليها TDZ برضه: `function f(a = b, b = 1)` بيرمي لأن `b` لسه uninitialized.", "Default parameters have a TDZ too: `function f(a = b, b = 1)` throws because `b` is still uninitialized."],
          ["`let x = x + 1;` بيرمي لأن الـ `x` على اليمين بيتقري وهو لسه في الـ TDZ.", "`let x = x + 1;` throws because the right-hand `x` is read while still in the TDZ."],
        ),
        tip(
          "الـ TDZ اتعملت قصد: عشان تمسك الـ bugs اللي `var` كان بيخبيها بـ `undefined`، وعشان `const` يفضل له معنى (مينفعش تشوفه بقيمتين: `undefined` وبعدين قيمته الحقيقية).",
          "The TDZ is deliberate: it catches the bugs `var` hid behind `undefined`, and it keeps `const` meaningful (you can never observe it with two values: `undefined` and then its real value).",
        ),
      ]),

      sec('functions', t('الـ Functions والـ Classes', 'Functions and classes'), [
        p(
          "الـ function declaration بتتسجل **بالـ function object كامل**، عشان كده تقدر تناديها قبل سطرها. ده مفيد لتنظيم الكود: الـ logic الأساسي فوق والـ helpers تحت. لكن الـ function expressions والـ arrows بتتبع الـ variable اللي شايلها.",
          "A function declaration is registered **with the complete function object**, which is why you can call it before its line. That helps organise code: main logic on top, helpers below. Function expressions and arrows, however, follow the variable that holds them.",
        ),
        code('javascript', `
          console.log(typeof a, typeof b);
          try { c(); } catch (e) { console.log(e.name); }

          function a() {}
          var b = function () {};
          var c = () => {};
        `, {
          notes: [
            [1, '`a` function جاهزة، و `b` لسه `undefined` (var).', '`a` is a ready function; `b` is still `undefined` (var).'],
            [2, 'نداء `undefined` كأنه function بيرمي **TypeError** مش ReferenceError.', 'Calling `undefined` as a function throws a **TypeError**, not a ReferenceError.'],
          ],
          output: `
            function undefined
            TypeError
          `,
        }),
        h('لما الأسماء تتعارض', 'When names collide'),
        code('javascript', `
          console.log(typeof item);
          var item = 'tea';
          function item() {}
          console.log(typeof item);
        `, {
          notes: [
            [1, 'في الـ creation phase الـ function declaration بتكسب على `var` بنفس الاسم.', 'In the creation phase a function declaration wins over a `var` with the same name.'],
            [2, 'في الـ execution phase الـ assignment بيحصل فـ `item` بقت string.', 'In the execution phase the assignment runs, so `item` becomes a string.'],
          ],
          output: `
            function
            string
          `,
        }),
        p(
          "الـ `class` declarations زي `let`: موجودة في الـ TDZ لحد سطرها. فمينفعش تعمل `new User()` قبل `class User {}`، حتى لو الـ class في نفس الملف.",
          "`class` declarations behave like `let`: they sit in the TDZ until their line. You cannot call `new User()` before `class User {}`, even in the same file.",
        ),
        warn(
          "Function declarations جوه blocks (`if { function f() {} }`) سلوكها مختلف بين الـ strict و sloppy mode وبين الـ browsers القديمة. لو محتاج function بشرط، استخدم `const f = ...` جوه الـ block.",
          "Function declarations inside blocks (`if { function f() {} }`) behave differently between strict and sloppy mode and across old browsers. If you need a conditional function, use `const f = ...` inside the block.",
        ),
      ]),

      sec('predict', t('تمرين Output Prediction خطوة بخطوة', 'Output prediction, step by step'), [
        code('javascript', `
          var x = 1;
          function run() {
            console.log(x);
            if (true) {
              var x = 2;
              let y = 3;
            }
            console.log(x);
            console.log(typeof y);
          }
          run();
        `, {
          notes: [
            [5, '`var x` بيتعمله hoisting لأول `run` (مش الـ block) وبيعمل shadow لـ `x` البراني.', '`var x` is hoisted to the top of `run` (not the block), shadowing the outer `x`.'],
            [6, '`y` block-scoped: مش موجود بره الـ `if`.', '`y` is block-scoped: it does not exist outside the `if`.'],
          ],
          output: `
            undefined
            2
            undefined
          `,
        }),
        ol(
          ["**Creation phase لـ `run`**: الـ engine بيلاقي `var x` جوه الـ `if` فيسجل `x = undefined` في environment الـ function. `y` تبع الـ block فمش بيتسجل هنا.", "**Creation phase of `run`**: the engine finds `var x` inside the `if` and registers `x = undefined` on the function's environment. `y` belongs to the block, so it is not registered here."],
          ["**سطر 3**: lookup لـ `x` بيلاقيه في الـ function scope بقيمة `undefined` ويقف؛ مش بيوصل للـ `x = 1` البراني.", "**Line 3**: the lookup for `x` finds it in the function scope as `undefined` and stops; it never reaches the outer `x = 1`."],
          ["**دخول الـ block**: environment جديد فيه `y` في الـ TDZ، بعدين `x = 2` و `y = 3`.", "**Entering the block**: a new environment holds `y` in its TDZ, then `x = 2` and `y = 3` run."],
          ["**سطر 8**: `x` بقى 2.", "**Line 8**: `x` is now 2."],
          ["**سطر 9**: `y` مش موجود في أي scope هنا، و `typeof` لـ identifier مش معرّف بيرجع `'undefined'` من غير error.", "**Line 9**: `y` exists in no reachable scope, and `typeof` on an undeclared identifier returns `'undefined'` without throwing."],
        ),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake("تقول في الـ interview إن `let` و `const` مش بيتعملهم hoisting. الصح: بيتعملهم hoisting بس بيفضلوا uninitialized في الـ TDZ.", "Saying in an interview that `let` and `const` are not hoisted. Correct: they are hoisted but remain uninitialized in the TDZ."),
        mistake("تخلط بين TypeError (نداء `var` لسه `undefined`) و ReferenceError (TDZ أو variable مش موجود).", "Confusing TypeError (calling a `var` that is still `undefined`) with ReferenceError (TDZ or undeclared)."),
        best("استخدم `const` افتراضيًا، `let` لو هتعمل reassign، وماتستخدمش `var` في كود جديد.", "Default to `const`, use `let` when reassigning, and never use `var` in new code."),
        best("عرّف الـ variables قبل استخدامها حتى لو الـ hoisting يسمح بغير كده؛ الـ ESLint rule `no-use-before-define` بتساعد.", "Declare variables before using them even when hoisting would allow otherwise; the ESLint rule `no-use-before-define` helps."),
      ]),
    ],
    quiz: [
      {
        q: t('`console.log(a); let a = 1;` بيطبع إيه؟', 'What does `console.log(a); let a = 1;` print?'),
        options: [t('undefined', 'undefined'), t('1', '1'), t('ReferenceError', 'ReferenceError'), t('TypeError', 'TypeError')],
        answer: 2,
        explanation: t('`a` في الـ TDZ لحد سطر التعريف.', '`a` is in the TDZ until its declaration line.'),
        difficulty: 'beginner',
      },
      {
        q: t('`foo(); var foo = function () { console.log(1); };` بيرمي إيه؟', 'What does `foo(); var foo = function () { console.log(1); };` throw?'),
        options: [t('ReferenceError', 'ReferenceError'), t('TypeError: foo is not a function', 'TypeError: foo is not a function'), t('بيطبع 1', 'Prints 1'), t('SyntaxError', 'SyntaxError')],
        answer: 1,
        explanation: t('`foo` موجود بـ `undefined` (var)، ونداء `undefined` بيرمي TypeError.', '`foo` exists as `undefined` (var), and calling `undefined` throws a TypeError.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`typeof undeclaredVar` vs `typeof x; let x;` — إيه النتيجة؟', '`typeof undeclaredVar` vs `typeof x; let x;` — what happens?'),
        options: [t('الاتنين `\'undefined\'`', 'Both return `\'undefined\'`'), t('الأول `\'undefined\'` والتاني ReferenceError', 'The first returns `\'undefined\'`, the second throws ReferenceError'), t('الاتنين ReferenceError', 'Both throw ReferenceError'), t('الأول ReferenceError والتاني `\'undefined\'`', 'The first throws, the second returns `\'undefined\'`')],
        answer: 1,
        explanation: t('`typeof` آمن مع الـ identifiers اللي مش معرفة خالص، لكن مش مع الـ TDZ.', '`typeof` is safe for fully undeclared identifiers, but not inside a TDZ.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('توقّع وصلّح', 'Predict and fix'),
        difficulty: 'intermediate',
        requirements: [
          t('توقع الـ output للكود في الـ solution قبل ما تشغله واكتب السبب لكل سطر.', 'Predict the output of the code in the solution before running it, with a reason per line.'),
          t('عدّل الكود بحيث يستخدم `let`/`const` بس، ويطبع `outer` ثم `inner` من غير errors.', 'Rewrite it using only `let`/`const` so it prints `outer` then `inner` without errors.'),
        ],
        hints: [t('الـ shadowing بيحصل من أول الـ scope، مش من سطر التعريف.', 'Shadowing starts at the beginning of the scope, not at the declaration line.')],
        solution: {
          lang: 'javascript',
          code: `
// Original
var name = 'outer';
function show() {
  console.log(name); // undefined (inner var hoisted, shadows outer)
  var name = 'inner';
  console.log(name); // inner
}
show();

// Fixed: read the outer value before declaring a differently named local
const name2 = 'outer';
function show2() {
  console.log(name2);     // outer
  const innerName = 'inner';
  console.log(innerName); // inner
}
show2();
`,
        },
        explanation: t(
          'الـ `var name` الداخلي بيتسجل بـ `undefined` من أول `show` فيخبي البراني. لو حولناه لـ `const` بنفس الاسم هيبقى ReferenceError (TDZ). الحل الصح إننا مانعملش shadow أصلًا ونسمي الـ local باسم مختلف.',
          'The inner `var name` is registered as `undefined` from the start of `show`, hiding the outer one. Converting it to `const` with the same name would throw (TDZ). The real fix is not shadowing at all and naming the local differently.',
        ),
      },
    ],
    interview: [
      {
        q: t('هل `let` و `const` بيتعملهم hoisting؟', 'Are `let` and `const` hoisted?'),
        a: t(
          'أيوه. الـ binding بيتعمل في الـ creation phase بتاعة الـ scope، بس من غير initialization. أي وصول ليه قبل سطر التعريف (وقت التنفيذ) بيرمي ReferenceError، والفترة دي اسمها TDZ. الدليل: `const x = 1; { console.log(x); const x = 2; }` بيرمي بدل ما يطبع 1، لأن `x` الداخلي موجود من أول الـ block ومخبي البراني.',
          'Yes. The binding is created during the scope\'s creation phase, but without initialization. Accessing it before its declaration executes throws a ReferenceError; that window is the TDZ. Proof: `const x = 1; { console.log(x); const x = 2; }` throws instead of printing 1, because the inner `x` exists from the start of the block and shadows the outer one.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه الـ TDZ اسمها temporal؟', 'Why is it called temporal?')],
      },
      {
        q: t('اشرح الـ output: `var a = 1; function f() { a = 10; return; function a() {} } f(); console.log(a);`', 'Explain the output: `var a = 1; function f() { a = 10; return; function a() {} } f(); console.log(a);`'),
        a: t(
          'بيطبع `1`. جوه `f` الـ function declaration `a` بتتعمل hoisting وبتعمل local binding اسمه `a` في scope الـ `f` (حتى لو بعد `return`، الـ creation phase مش بتهتم بالـ control flow). فـ `a = 10` بيعدل الـ local، والـ global فاضل 1.',
          'It prints `1`. Inside `f`, the declaration `function a() {}` is hoisted and creates a local binding `a` in `f`\'s scope (even after `return`; the creation phase ignores control flow). So `a = 10` modifies the local, and the global stays 1.',
        ),
        level: 'mid',
        kind: 'debugging',
      },
    ],
    related: ['js-advanced-execution-context', 'js-advanced-scope', 'js-advanced-closures', 'js-basics-variables-types', 'js-basics-functions'],
    realWorld: [
      t('الـ ESLint rules (`no-var`, `prefer-const`, `no-use-before-define`) موجودة عشان تمنع bugs الـ hoisting.', 'ESLint rules (`no-var`, `prefer-const`, `no-use-before-define`) exist to prevent hoisting bugs.'),
      t('كود legacy بـ `var` بيقابلك في maintenance وفهم الـ hoisting ضروري عشان تعمله refactor آمن.', 'Legacy `var` code shows up in maintenance, and understanding hoisting is essential to refactor it safely.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── closures
  {
    id: 'js-advanced-closures',
    title: t('الـ Closures', 'Closures'),
    summary: t(
      'إزاي الـ function بتفتكر الـ scope اللي اتعملت فيه حتى بعد ما يخلص، وإزاي ده بيدينا private state و factories و memoization، ومشاكله زي الـ stale closures.',
      'How a function remembers the scope it was created in even after that scope finishes, how this enables private state, factories and memoization, and pitfalls like stale closures.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['js-advanced-scope', 'js-advanced-hoisting'],
    objectives: [
      t('تعرّف الـ closure بدقة وتربطه بالـ lexical environment', 'Define a closure precisely and tie it to the lexical environment'),
      t('تتبع خطوة بخطوة إزاي الـ environment بيفضل عايش بعد ما الـ function ترجع', 'Trace step by step how the environment survives after the function returns'),
      t('تستخدم الـ closures للـ private state والـ factories والـ memoization', 'Use closures for private state, factories and memoization'),
      t('تحل مشكلة `var` في الـ loops وتفهم ليه `let` بتحلها', 'Solve the `var`-in-loop problem and understand why `let` fixes it'),
      t('تتعرف على الـ stale closures والـ memory leaks', 'Recognize stale closures and memory leaks'),
    ],
    sections: [
      sec('what', t('يعني إيه Closure؟', 'What is a closure?'), [
        p(
          "بص، الـ **Closure** ببساطة بتحصل لما function تقدر تفتكر وتوصل للـ variables اللي كانت موجودة في الـ scope بتاعها حتى بعد ما الـ outer function تخلص execution. في JavaScript **كل function بتعمل closure** وقت ما بتتعمل، لأنها بتشيل reference للـ lexical environment اللي اتكتبت فيه (اللي شرحناه في [[js-advanced-scope]]).",
          "A **closure** is formed when a function keeps access to the variables of the scope it was created in, even after the outer function has finished executing. In JavaScript **every function forms a closure** when it is created, because it holds a reference to the lexical environment it was written in (covered in [[js-advanced-scope]]).",
        ),
        code('javascript', `
          function makeCounter() {
            let count = 0;
            return function increment() {
              count++;
              return count;
            };
          }

          const next = makeCounter();
          console.log(next());
          console.log(next());

          const other = makeCounter();
          console.log(other(), next());
        `, {
          notes: [
            [2, '`count` عايش في الـ lexical environment بتاع نداء `makeCounter` ده.', '`count` lives in the lexical environment of this `makeCounter` call.'],
            [3, 'الـ function الراجعة بتشيل reference للـ environment ده (الـ `[\u200B[Environment]]` slot).', 'The returned function holds a reference to that environment (its `[\u200B[Environment]]` slot).'],
            [9, '`makeCounter` خلصت وخرجت من الـ call stack، لكن الـ environment لسه عايش لأن `next` بتشاور عليه.', '`makeCounter` has finished and left the call stack, but its environment survives because `next` references it.'],
            [13, 'كل نداء لـ `makeCounter` بيعمل environment **جديد**، فـ `other` ليها `count` مستقل.', 'Each `makeCounter` call creates a **new** environment, so `other` has its own `count`.'],
          ],
          output: `
            1
            2
            1 3
          `,
        }),
      ]),

      sec('internals', t('من جوه: خطوة بخطوة', 'Internals, step by step'), [
        ol(
          ["نداء `makeCounter()` بيعمل execution context جديد و **Lexical Environment** جديد فيه `count = 0`.", "Calling `makeCounter()` creates a new execution context and a new **Lexical Environment** holding `count = 0`."],
          ["لما الـ engine بيعمل function object لـ `increment`، بيحط فيه slot داخلي اسمه `[\u200B[Environment]]` بيشاور على الـ environment الحالي.", "When the engine creates the `increment` function object, it stores an internal `[\u200B[Environment]]` slot pointing to the current environment."],
          ["`makeCounter` بترجع؛ الـ execution context بيتشال من الـ call stack. لكن الـ environment **مش** بيتمسح لأن فيه reference ليه من `increment`.", "`makeCounter` returns; its execution context is popped from the call stack. But the environment is **not** discarded because `increment` still references it."],
          ["لما نادينا `next()`، الـ engine بيعمل environment جديد للنداء، والـ outer بتاعه = `[\u200B[Environment]]` بتاع الـ function. فالـ lookup لـ `count` بيلاقيه هناك.", "Calling `next()` creates a fresh environment for the call whose outer reference is the function's `[\u200B[Environment]]`, so the lookup for `count` finds it there."],
          ["الـ Garbage Collector بيمسح الـ environment بس لما مفيش أي function بتشاور عليه (زي لما `next = null`). شوف [[js-advanced-memory]].", "The garbage collector frees the environment only when no function references it any more (e.g. after `next = null`). See [[js-advanced-memory]]."],
        ),
        diagram(`
          flowchart LR
            subgraph Stack["Call stack after makeCounter returned"]
              G["Global EC"]
            end
            subgraph Heap["Heap"]
              N["next: function increment"] -->|"[[Environment]]"| E1["Env #1: count = 2"]
              O["other: function increment"] -->|"[[Environment]]"| E2["Env #2: count = 1"]
              E1 -->|"outer"| GE["Global Env"]
              E2 -->|"outer"| GE
            end
            G --> N
            G --> O
        `, t('كل function بتشاور على environment مستقل في الـ heap، مش على الـ stack.', 'Each function points to its own environment on the heap, not on the stack.')),
        info(
          "الـ closure بيشيل **reference للـ variable نفسه** مش نسخة من قيمته. لو القيمة اتغيرت بعد ما الـ function اتعملت، الـ function هتشوف القيمة الجديدة.",
          "A closure holds a **reference to the variable itself**, not a copy of its value. If the value changes after the function is created, the function sees the new value.",
        ),
        code('javascript', `
          let greeting = 'Hello';
          const greet = (name) => \`\${greeting}, \${name}\`;
          greeting = 'Ahlan';
          console.log(greet('Omar'));
        `, { output: 'Ahlan, Omar' }),
      ]),

      sec('loop-problem', t('مشكلة var في الـ Loop الكلاسيكية', 'The classic var-in-loop problem'), [
        p(
          "أشهر سؤال closures في الـ interviews. الـ callbacks بتتنفذ بعد ما الـ loop يخلص، فكلها بتبص على نفس الـ `i`.",
          "The most famous closure interview question. The callbacks run after the loop finishes, so they all look at the same `i`.",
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
            [1, '`var i` واحد بس على مستوى الـ function. الـ 3 callbacks بيشاوروا على نفس الـ binding، وقيمته وقت التنفيذ 3.', 'There is a single function-level `var i`. All 3 callbacks reference that same binding, which is 3 when they run.'],
            [5, 'مع `let`، الـ spec بيعمل **binding جديد لكل iteration** وبينسخ القيمة فيه، فكل callback ليه `j` مختلف.', 'With `let`, the spec creates a **fresh binding per iteration** and copies the value into it, so each callback gets its own `j`.'],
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
        code('javascript', `
          // Pre-ES2015 fix: an IIFE creates a new scope per iteration
          for (var i = 0; i < 3; i++) {
            (function (captured) {
              setTimeout(() => console.log(captured), 0);
            })(i);
          }
        `, {
          notes: [[3, 'كل نداء للـ IIFE بيعمل environment جديد فيه `captured` بقيمة `i` الحالية.', 'Each IIFE call creates a new environment with `captured` holding the current `i`.']],
          output: `
            0
            1
            2
          `,
        }),
      ]),

      sec('use-cases', t('استخدامات عملية', 'Practical use cases'), [
        h('1. Private state (Module pattern)', '1. Private state (module pattern)'),
        code('javascript', `
          function createWallet(initial) {
            let balance = initial;
            const history = [];

            return {
              deposit(amount) {
                balance += amount;
                history.push({ type: 'deposit', amount });
              },
              withdraw(amount) {
                if (amount > balance) throw new Error('Insufficient funds');
                balance -= amount;
                history.push({ type: 'withdraw', amount });
              },
              getBalance: () => balance,
            };
          }

          const wallet = createWallet(100);
          wallet.deposit(50);
          wallet.withdraw(30);
          console.log(wallet.getBalance(), wallet.balance);
        `, {
          notes: [
            [2, '`balance` مش property على الـ object؛ مفيش طريقة توصله غير من الـ methods.', '`balance` is not a property of the object; the methods are the only way to reach it.'],
            [22, '`wallet.balance` بيرجع `undefined` لأن الحالة مخبية في الـ closure.', '`wallet.balance` is `undefined` because the state is hidden in the closure.'],
          ],
          output: '120 undefined',
        }),
        h('2. Function factories', '2. Function factories'),
        code('javascript', `
          const makeFormatter = (currency, locale) => {
            const fmt = new Intl.NumberFormat(locale, { style: 'currency', currency });
            return (amount) => fmt.format(amount);
          };

          const egp = makeFormatter('EGP', 'en-EG');
          const usd = makeFormatter('USD', 'en-US');
          console.log(egp(1500), usd(1500));
        `, {
          notes: [[2, 'الـ formatter المكلف بيتعمل مرة واحدة ويتشال في الـ closure، مش في كل نداء.', 'The costly formatter is created once and kept in the closure, not on every call.']],
          output: 'EGP 1,500.00 $1,500.00',
        }),
        h('3. Memoization', '3. Memoization'),
        code('javascript', `
          function memoize(fn) {
            const cache = new Map();
            return (n) => {
              if (cache.has(n)) return cache.get(n);
              const result = fn(n);
              cache.set(n, result);
              return result;
            };
          }

          const slowSquare = (n) => { console.log('computing', n); return n * n; };
          const fastSquare = memoize(slowSquare);
          console.log(fastSquare(9), fastSquare(9));
        `, {
          notes: [[2, 'الـ `cache` بيفضل عايش بين النداءات جوه الـ closure.', 'The `cache` persists between calls inside the closure.']],
          output: `
            computing 9
            81 81
          `,
        }),
        p(
          "وكمان الـ `debounce` و `throttle` (في [[browser-debounce-throttle]]) و `once` كلهم closures بتشيل timer أو flag. والـ React hooks زي `useState` مبنية على نفس الفكرة.",
          "Likewise `debounce` and `throttle` (in [[browser-debounce-throttle]]) and `once` are closures holding a timer or flag. React hooks such as `useState` rely on the same idea.",
        ),
      ]),

      sec('stale', t('الـ Stale Closures', 'Stale closures'), [
        p(
          "الـ **stale closure** بيحصل لما function تفضل ماسكة environment **قديم** والقيمة اللي محتاجها اتعملت في environment أحدث. أشهر مكان: React، لما `setInterval` جوه `useEffect` يشوف قيمة الـ state بتاعة أول render بس.",
          "A **stale closure** happens when a function keeps an **old** environment while the value it needs lives in a newer one. The most famous case is React: a `setInterval` inside `useEffect` that only ever sees the state from the first render.",
        ),
        code('javascript', `
          function createCounterUI() {
            let renderCount = 0;
            function render() {
              renderCount++;
              const snapshot = renderCount;
              return () => console.log('clicked during render', snapshot, 'latest', renderCount);
            }
            return render;
          }

          const render = createCounterUI();
          const handlerFromFirstRender = render();
          render();
          render();
          handlerFromFirstRender();
        `, {
          notes: [
            [5, '`snapshot` const جديد في كل render، فكل handler ماسك نسخته.', '`snapshot` is a fresh const per render, so each handler holds its own copy.'],
            [15, 'الـ handler القديم لسه شايف `snapshot = 1`، بس `renderCount` مشترك فبيشوف 3.', 'The old handler still sees `snapshot = 1`, but `renderCount` is shared so it sees 3.'],
          ],
          output: 'clicked during render 1 latest 3',
        }),
        tip(
          "في React الحل إنك تستخدم functional update (`setCount(c => c + 1)`) أو `useRef` للقيمة الأحدث، أو تحط الـ dependency الصح في الـ dependency array.",
          "In React, fix it with a functional update (`setCount(c => c + 1)`), a `useRef` for the latest value, or the correct dependency in the dependency array.",
        ),
      ]),

      sec('memory', t('الـ Closures والـ Memory', 'Closures and memory'), [
        p(
          "الـ closure بيخلي الـ environment عايش طول ما الـ function عايشة. لو الـ function دي event listener أو timer ماتشالش، وجوه الـ environment array ضخمة أو DOM node اتشال من الصفحة، الذاكرة دي مش هترجع أبدًا. ده **memory leak**.",
          "A closure keeps its environment alive as long as the function lives. If that function is an event listener or timer that is never removed, and the environment holds a huge array or a detached DOM node, that memory is never reclaimed. That is a **memory leak**.",
        ),
        code('javascript', `
          function attachReport(button) {
            const hugeData = new Array(1_000_000).fill('row');
            const onClick = () => console.log(hugeData.length);
            button.addEventListener('click', onClick);
            return () => button.removeEventListener('click', onClick);
          }

          const cleanup = attachReport(document.querySelector('#report'));
          // later, when the view is destroyed:
          cleanup();
        `, {
          notes: [
            [3, '`onClick` ماسك `hugeData` في الـ closure.', '`onClick` captures `hugeData` in its closure.'],
            [5, 'بنرجع cleanup function: إزالة الـ listener بتسيب الـ GC يمسح الـ array.', 'We return a cleanup function: removing the listener lets the GC reclaim the array.'],
          ],
        }),
        info(
          "الـ engines الحديثة (V8) بتحتفظ بس بالـ variables اللي الـ inner functions بتستخدمها فعلًا، مش الـ scope كله. بس لو function واحدة في نفس الـ scope استخدمت variable، كل الـ closures من نفس الـ scope بتشاركه.",
          "Modern engines (V8) keep only the variables that inner functions actually reference, not the whole scope. However, if any one function in that scope uses a variable, all closures created in that scope share it.",
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          title: t('Closures: counter و rate limiter', 'Closures: counter and rate limiter'),
          js: `
            function rateLimit(fn, maxCalls) {
              let calls = 0;
              return (...args) => {
                if (calls >= maxCalls) return console.log('blocked');
                calls++;
                return fn(...args);
              };
            }
            const sendOtp = rateLimit((phone) => console.log('OTP sent to', phone), 2);
            sendOtp('010...'); sendOtp('010...'); sendOtp('010...');

            for (var i = 0; i < 3; i++) setTimeout(() => console.log('var i =', i));
            // Change var to let and run again
          `,
        }),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake("تفتكر إن الـ closure بياخد نسخة من القيمة وقت إنشاء الـ function؛ هو بيشيل reference للـ variable.", "Thinking a closure copies the value at creation time; it references the variable."),
        mistake("تعمل functions جوه loops ضخمة أو في كل render من غير داعي، فبتعمل closures كتير بتضغط على الـ memory والـ GC.", "Creating functions inside huge loops or every render needlessly, producing many closures that pressure memory and the GC."),
        mistake("تنسى تشيل listeners و intervals، فالـ closures بتمسك data و DOM nodes للأبد.", "Forgetting to remove listeners and intervals, so closures retain data and DOM nodes forever."),
        best("استخدم الـ closures لإخفاء الـ state الداخلي وعمل APIs صغيرة نضيفة. للـ objects الكتير من نفس النوع، الـ classes بـ `#private` fields ممكن تبقى أوفر في الـ memory لأن الـ methods مشتركة على الـ prototype.", "Use closures to hide internal state and expose small clean APIs. For many objects of the same shape, classes with `#private` fields may use less memory because methods are shared on the prototype."),
        best("أي function بتسجل listener أو timer ترجع cleanup function.", "Any function that registers a listener or timer should return a cleanup function."),
      ]),
    ],
    quiz: [
      {
        q: t('`function f() { let x = 1; return () => ++x; } const a = f(), b = f(); a(); a(); console.log(b());` بيطبع إيه؟', '`function f() { let x = 1; return () => ++x; } const a = f(), b = f(); a(); a(); console.log(b());` prints?'),
        options: [t('4', '4'), t('2', '2'), t('3', '3'), t('1', '1')],
        answer: 1,
        explanation: t('كل نداء لـ `f` بيعمل `x` مستقل؛ `b` ماتندهتش قبل كده فـ `++x` = 2.', 'Each `f` call creates its own `x`; `b` was never called before, so `++x` is 2.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `let` بتحل مشكلة الـ loop مع `setTimeout`؟', 'Why does `let` fix the loop problem with `setTimeout`?'),
        options: [
          t('عشان `let` أسرع', 'Because `let` is faster'),
          t('عشان بيتعمل binding جديد لكل iteration', 'Because a fresh binding is created per iteration'),
          t('عشان `setTimeout` بيعامل `let` بشكل خاص', 'Because `setTimeout` treats `let` specially'),
          t('عشان `let` مش بيتعمله hoisting', 'Because `let` is not hoisted'),
        ],
        answer: 1,
        explanation: t('الـ spec بيعمل environment جديد لكل iteration في `for (let ...)` وبينسخ القيمة، فكل callback ماسك binding مختلف.', 'The spec creates a new environment per iteration of `for (let ...)` and copies the value, so each callback captures a different binding.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ environment بتاع function خلصت بيتمسح إمتى؟', 'When is a finished function\'s environment freed?'),
        options: [t('أول ما ترجع', 'As soon as it returns'), t('لما مفيش أي closure بيشاور عليه', 'When no closure references it any more'), t('أبدًا', 'Never'), t('بعد ثانية', 'After one second')],
        answer: 1,
        explanation: t('الـ GC بيمسح أي حاجة مش reachable. طول ما فيه function عايشة ماسكة الـ environment، هو reachable.', 'The GC frees anything unreachable. As long as a live function references the environment, it is reachable.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('اعمل `createStore` بـ subscribe', 'Build `createStore` with subscribe'),
        difficulty: 'intermediate',
        requirements: [
          t('`createStore(initialState)` ترجع `{ getState, setState, subscribe }`.', '`createStore(initialState)` returns `{ getState, setState, subscribe }`.'),
          t('`setState(partial)` تدمج الـ partial في الـ state (immutably) وتنادي كل الـ listeners.', '`setState(partial)` merges the partial into state (immutably) and notifies all listeners.'),
          t('`subscribe(fn)` ترجع function لإلغاء الاشتراك.', '`subscribe(fn)` returns an unsubscribe function.'),
          t('الـ state مايبقاش متاح غير من `getState`.', 'State must only be reachable via `getState`.'),
        ],
        hints: [t('خزّن الـ listeners في `Set` جوه الـ closure.', 'Keep listeners in a `Set` inside the closure.')],
        expected: t('بعد unsubscribe، الـ listener مايتناداش تاني.', 'After unsubscribing, the listener is no longer called.'),
        solution: {
          lang: 'javascript',
          code: `
function createStore(initialState) {
  let state = initialState;
  const listeners = new Set();

  return {
    getState: () => state,
    setState(partial) {
      state = { ...state, ...partial };
      listeners.forEach((fn) => fn(state));
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

const store = createStore({ cart: 0 });
const unsubscribe = store.subscribe((s) => console.log('cart =', s.cart));
store.setState({ cart: 1 }); // cart = 1
unsubscribe();
store.setState({ cart: 2 }); // (nothing)
console.log(store.getState()); // { cart: 2 }
`,
        },
        explanation: t(
          '`state` و `listeners` عايشين في الـ closure بتاع `createStore` ومحدش يقدر يوصلهم مباشرة. الـ unsubscribe نفسه closure ماسك `fn`. ده نفس الـ pattern اللي Redux و Zustand مبنيين عليه.',
          '`state` and `listeners` live in the closure of `createStore` and cannot be reached directly. The unsubscribe function is itself a closure capturing `fn`. This is the same pattern Redux and Zustand are built on.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ closure كأنك بتشرحه لـ junior، وبعدين بدقة.', 'Explain closures as you would to a junior, then precisely.'),
        a: t(
          'ببساطة: function بتفتكر المكان اللي اتولدت فيه وتقدر توصل لمتغيراته حتى بعد ما المكان ده خلص. بدقة: كل function object ليه `[\u200B[Environment]]` بيشاور على الـ lexical environment اللي اتعمل فيه. لما الـ function تتنادي، الـ environment الجديد بتاعها الـ outer بتاعه هو الـ `[\u200B[Environment]]` ده، فالـ scope chain بيوصل للمتغيرات الخارجية. ولأن فيه reference، الـ GC مش بيمسح الـ environment.',
          'Simply: a function remembers where it was born and can reach that place\'s variables even after it has finished. Precisely: every function object has an `[\u200B[Environment]]` pointing to the lexical environment it was created in. When called, the new environment\'s outer reference is that `[\u200B[Environment]]`, so the scope chain reaches outer variables. Because of that reference, the GC does not free the environment.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('اديني 3 استخدامات حقيقية.', 'Give me three real uses.'), t('إيه هو الـ stale closure؟', 'What is a stale closure?')],
        mistakes: [t('إنك تقول إن الـ closure بيحصل بس لما function ترجع function.', 'Saying closures only happen when a function returns a function.')],
      },
      {
        q: t('اكتب `counter()` بحيث `counter()()()` يرجع 3.', 'Write `counter()` so that `counter()()()` returns 3.'),
        a: t(
          'كل نداء يرجع function جديدة ماسكة العدد الجديد. محتاج طريقة ترجع الرقم: إما `valueOf`/`toString` أو تعدي argument فاضي. أبسط حل إن الـ function يبقى ليها property `.value`.',
          'Each call returns a new function capturing the incremented count. You need a way to read the number out: `valueOf`/`toString`, or a `.value` property. The simplest is a `.value` property on each returned function.',
        ),
        level: 'mid',
        kind: 'coding',
        code: {
          lang: 'javascript',
          code: `
function counter(n = 1) {
  const next = () => counter(n + 1);
  next.value = n;
  next.valueOf = () => n;
  return next;
}
console.log(counter()()().value); // 3
console.log(+counter()()());      // 3
`,
        },
      },
    ],
    related: ['js-advanced-scope', 'js-advanced-hoisting', 'js-advanced-higher-order-functions', 'js-advanced-memory', 'browser-debounce-throttle', 'react'],
    realWorld: [
      t('Hooks في React (`useState`, `useCallback`) بتعتمد على closures، ومشاكل الـ stale state جاية منها.', 'React hooks (`useState`, `useCallback`) rely on closures, and stale-state bugs come from them.'),
      t('Middleware في Express: `const auth = (role) => (req, res, next) => ...` factory بـ closure.', 'Express middleware factories: `const auth = (role) => (req, res, next) => ...` use closures.'),
      t('State management صغير زي Zustand مبني على `createStore` بـ closure.', 'Small state managers like Zustand are built on a closure-based `createStore`.'),
    ],
  },
];

export default lessons;
