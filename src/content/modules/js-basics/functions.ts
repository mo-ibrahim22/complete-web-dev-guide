import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── functions
  {
    id: 'js-basics-functions',
    title: t('الـ Functions', 'Functions'),
    summary: t(
      'إزاي تكتب functions: declaration و expression و arrow، الـ parameters والـ return، الـ default و rest، وإزاي الـ functions بتتعامل كـ values.',
      'How to write functions: declarations, expressions and arrows, parameters and return values, defaults and rest, and treating functions as values.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    prerequisites: ['js-basics-loops'],
    objectives: [
      t('تفهم ليه الـ functions موجودة: reuse و abstraction و تقسيم المشكلة', 'Understand why functions exist: reuse, abstraction and decomposition'),
      t('تفرق بين function declaration و function expression و arrow function', 'Distinguish function declarations, function expressions and arrow functions'),
      t('تستخدم الـ parameters والـ default values والـ rest parameters صح', 'Use parameters, default values and rest parameters correctly'),
      t('تفهم الـ return وإن أي function من غير return بترجع `undefined`', 'Understand `return` and that a function without one returns `undefined`'),
      t('تتعامل مع الـ functions كـ first-class values: تخزنها وتبعتها وترجعها', 'Treat functions as first-class values: store, pass and return them'),
      t('تفرق بين الـ pure function والـ side effects', 'Tell pure functions apart from functions with side effects'),
    ],
    sections: [
      sec('what-why', t('يعني إيه Function وليه محتاجينها؟', 'What is a function and why do we need it?'), [
        p(
          "بص، الـ function هي حتة كود ليها اسم، بتاخد input (الـ **parameters**)، بتعمل شغل، وممكن ترجع output (الـ **return value**). فكر فيها زي وصفة الكشري: بتكتبها مرة واحدة، وكل ما حد يطلب كشري بتنفذ نفس الوصفة بمقادير مختلفة (صغير، وسط، كبير) من غير ما تعيد كتابتها.",
          "A function is a named block of code that takes input (**parameters**), does some work, and may produce output (a **return value**). Think of it like a recipe: you write it once, and every time someone orders the dish you follow the same recipe with different quantities, without rewriting it.",
        ),
        ul(
          ["**Reuse (DRY)**: بدل ما تكرر نفس الـ 10 سطور في 5 أماكن، تكتبهم مرة وتنادي الـ function. لو فيه bug، بتصلحه في مكان واحد.", "**Reuse (DRY)**: instead of repeating the same 10 lines in 5 places, write them once and call the function. A bug is fixed in one place."],
          ["**Abstraction**: اللي بينادي `calculateTotal(cart)` مش محتاج يعرف التفاصيل، محتاج يعرف هي بتعمل إيه بس.", "**Abstraction**: the caller of `calculateTotal(cart)` does not need the details, only what it does."],
          ["**Decomposition**: بتقسم مشكلة كبيرة لمشاكل صغيرة، كل واحدة ليها function باسم واضح، فالكود بيتقري زي القصة.", "**Decomposition**: you split a big problem into small ones, each with a clearly named function, so the code reads like a story."],
          ["**Testability**: function صغيرة بـ input و output واضحين سهل تعملها test.", "**Testability**: a small function with clear input and output is easy to test."],
        ),
        code('javascript', `
          function calculateTotal(prices, taxRate) {
            let sum = 0;
            for (const price of prices) sum += price;
            return sum * (1 + taxRate);
          }

          const total = calculateTotal([50, 30, 20], 0.14);
          console.log(total);
        `, {
          notes: [
            [1, '`prices` و `taxRate` هما الـ **parameters**: أسماء محلية جوه الـ function.', '`prices` and `taxRate` are **parameters**: local names inside the function.'],
            [4, '`return` بيوقف الـ function فورًا ويرجّع القيمة للي ناداها.', '`return` stops the function immediately and hands the value back to the caller.'],
            [7, '`[50, 30, 20]` و `0.14` هما الـ **arguments**: القيم الفعلية اللي اتبعتت.', '`[50, 30, 20]` and `0.14` are the **arguments**: the actual values passed in.'],
          ],
          output: '114',
        }),
        info(
          "**Parameter** هو الاسم في تعريف الـ function، و**argument** هو القيمة اللي بتتبعت وقت النداء. ناس كتير بتستخدمهم كأنهم واحد، بس في الـ interview الفرق ده بيبان.",
          "A **parameter** is the name in the function definition; an **argument** is the value passed at call time. Many people use them interchangeably, but interviews notice the difference.",
        ),
      ]),

      sec('three-forms', t('تلات طرق تعرّف بيهم function', 'Three ways to define a function'), [
        p(
          "عندك 3 أشكال أساسية. شكلهم قريب، بس بينهم فروق حقيقية في الـ **hoisting** وفي الـ `this` وفي إمكانية استخدامهم مع `new`.",
          "There are three main forms. They look similar, but they differ in **hoisting**, in how `this` works, and in whether they can be used with `new`.",
        ),
        code('javascript', `
          // 1) Function declaration
          function greet(name) {
            return 'Hello, ' + name;
          }

          // 2) Function expression (anonymous or named)
          const greet2 = function (name) {
            return 'Hello, ' + name;
          };

          // 3) Arrow function (ES2015)
          const greet3 = (name) => 'Hello, ' + name;

          console.log(greet('Mona'), greet2('Ali'), greet3('Sara'));
        `, {
          notes: [
            [2, 'Declaration: بتبدأ بكلمة `function` في أول الـ statement وليها اسم إجباري.', 'Declaration: starts with the `function` keyword at statement position and must have a name.'],
            [7, 'Expression: الـ function هنا value بيتحط في variable. الاسم اختياري.', 'Expression: the function is a value assigned to a variable. The name is optional.'],
            [12, 'Arrow: لو الـ body expression واحد ينفع من غير `{}` ومن غير `return` (implicit return).', 'Arrow: with a single expression body you can drop `{}` and `return` (implicit return).'],
          ],
          output: 'Hello, Mona Hello, Ali Hello, Sara',
        }),
        h('الفرق الأول: الـ Hoisting', 'Difference #1: hoisting'),
        p(
          "الـ function declaration بتتعمل **hoisting كاملة**: الـ engine بيجهزها في الـ creation phase قبل ما أي سطر يتنفذ، فتقدر تناديها قبل ما تكتبها. أما الـ expression والـ arrow فهما values في variable، فبيتبعوا قواعد الـ variable نفسه (`const`/`let` في الـ TDZ لحد سطر التعريف). التفاصيل الكاملة في [[js-advanced-hoisting]].",
          "A function declaration is **fully hoisted**: the engine sets it up during the creation phase before any line runs, so you can call it before it appears in the source. Expressions and arrows are values stored in a variable, so they follow the variable's rules (`const`/`let` sit in the TDZ until their line). Full details in [[js-advanced-hoisting]].",
        ),
        code('javascript', `
          console.log(add(2, 3));      // works

          function add(a, b) { return a + b; }

          console.log(multiply(2, 3)); // ReferenceError

          const multiply = (a, b) => a * b;
        `, {
          notes: [
            [1, 'شغال لأن `add` declaration، اتجهزت كاملة قبل التنفيذ.', 'Works because `add` is a declaration, fully created before execution.'],
            [5, '`multiply` لسه في الـ TDZ، فالوصول ليها بيرمي ReferenceError.', '`multiply` is still in the TDZ, so accessing it throws a ReferenceError.'],
          ],
          output: `
            5
            ReferenceError: Cannot access 'multiply' before initialization
          `,
        }),
        h('الفرق التاني: الـ arrow مالهاش `this` ولا `arguments`', 'Difference #2: arrows have no own `this` or `arguments`'),
        p(
          "الـ arrow function مش بتعمل `this` خاص بيها؛ بتاخده من الـ scope اللي اتكتبت فيه (lexical `this`). ومالهاش `arguments` ومينفعش تتنادي بـ `new`. عشان كده هي ممتازة كـ callbacks، ووحشة كـ methods في object لو محتاج `this`. الموضوع ده بالتفصيل في [[js-advanced-this]].",
          "An arrow function does not create its own `this`; it takes it from the surrounding scope (lexical `this`). It also has no `arguments` object and cannot be called with `new`. That makes arrows great as callbacks and poor as object methods that need `this`. Covered in depth in [[js-advanced-this]].",
        ),
        code('javascript', `
          const order = {
            item: 'koshari',
            describeRegular() { return 'Order: ' + this.item; },
            describeArrow: () => 'Order: ' + this?.item,
          };
          console.log(order.describeRegular());
          console.log(order.describeArrow());
        `, {
          notes: [
            [3, 'Method shorthand: `this` = الـ object اللي قبل النقطة وقت النداء.', 'Method shorthand: `this` is the object before the dot at call time.'],
            [4, 'الـ arrow بتاخد `this` من بره الـ object (الـ module scope)، فهو `undefined` هنا.', 'The arrow takes `this` from outside the object (module scope), which is `undefined` here.'],
          ],
          output: `
            Order: koshari
            Order: undefined
          `,
        }),
        table(
          [t('الخاصية', 'Feature'), 'Declaration', 'Expression', 'Arrow'],
          [t('Hoisting', 'Hoisting'), t('كاملة', 'Fully hoisted'), t('حسب الـ variable', 'Follows the variable'), t('حسب الـ variable', 'Follows the variable')],
          [t('`this` خاص بيها', 'Own `this`'), t('أيوه (dynamic)', 'Yes (dynamic)'), t('أيوه (dynamic)', 'Yes (dynamic)'), t('لأ (lexical)', 'No (lexical)')],
          ['`arguments`', t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('ينفع مع `new`', 'Usable with `new`'), t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('أحسن استخدام', 'Best for'), t('Functions أساسية على مستوى الـ module', 'Top-level module functions'), t('Function محتاج تحطها في variable بشرط', 'Conditionally assigned functions'), t('Callbacks وكود قصير', 'Callbacks and short code')],
        ),
      ]),

      sec('parameters', t('الـ Parameters: default و rest والقيم الناقصة', 'Parameters: defaults, rest and missing values'), [
        p(
          "JavaScript متسامحة جدًا مع عدد الـ arguments: لو بعت أقل من المطلوب، الناقص بيبقى `undefined`. لو بعت أكتر، الزيادة بتتجاهل (إلا لو استخدمت rest). مفيش error في الحالتين، وده مصدر bugs كتير.",
          "JavaScript is very forgiving about argument counts: pass fewer than expected and the missing ones are `undefined`; pass more and the extras are ignored (unless you use rest). Neither case throws, which is a common source of bugs.",
        ),
        code('javascript', `
          function orderDrink(drink, size = 'medium', sugar = 2) {
            return drink + ' / ' + size + ' / sugar: ' + sugar;
          }

          console.log(orderDrink('tea'));
          console.log(orderDrink('coffee', 'large'));
          console.log(orderDrink('juice', undefined, 0));
          console.log(orderDrink('tea', null));
        `, {
          notes: [
            [1, 'الـ default value بتتحسب **وقت النداء** ولو الـ argument قيمته `undefined` بس.', 'A default is evaluated **at call time**, and only when the argument is `undefined`.'],
            [7, 'بعتنا `undefined` صراحةً فالـ default اشتغل، و `0` اتاخد زي ما هو.', 'We passed `undefined` explicitly so the default kicked in, and `0` was kept as is.'],
            [8, '`null` مش `undefined`، فالـ default **مش** بيشتغل.', '`null` is not `undefined`, so the default does **not** apply.'],
          ],
          output: `
            tea / medium / sugar: 2
            coffee / large / sugar: 2
            juice / medium / sugar: 0
            tea / null / sugar: 2
          `,
        }),
        h('الـ Rest parameters', 'Rest parameters'),
        p(
          "لما مش عارف هيتبعتلك كام argument، استخدم `...rest` في آخر الـ parameters. بيجمعلك الباقي في **array حقيقية** (عكس `arguments` القديم اللي كان array-like بس). الـ spread عكسه: بيفرد array لـ arguments منفصلة، وهتشوفهم الاتنين بالتفصيل في [[js-basics-destructuring-spread]].",
          "When you do not know how many arguments will arrive, put `...rest` as the last parameter. It collects the remainder into a **real array** (unlike the legacy `arguments`, which is only array-like). Spread is the opposite: it expands an array into separate arguments. Both are covered in [[js-basics-destructuring-spread]].",
        ),
        code('javascript', `
          function sum(label, ...numbers) {
            const total = numbers.reduce((acc, n) => acc + n, 0);
            return label + ': ' + total;
          }

          console.log(sum('Cart', 10, 20, 30));
          console.log(sum('Empty'));

          const prices = [5, 15];
          console.log(sum('Spread', ...prices));
        `, {
          notes: [
            [1, 'الـ rest لازم يبقى **آخر** parameter، وواحد بس.', 'Rest must be the **last** parameter, and there can be only one.'],
            [7, 'مفيش أرقام؟ `numbers` بتبقى `[]` مش `undefined`.', 'No numbers? `numbers` is `[]`, not `undefined`.'],
            [10, 'الـ spread بيحوّل الـ array لـ arguments منفصلة.', 'Spread turns the array into separate arguments.'],
          ],
          output: `
            Cart: 60
            Empty: 0
            Spread: 20
          `,
        }),
        h('Options object بدل parameters كتير', 'An options object instead of many parameters'),
        p(
          "لو الـ function محتاجة أكتر من 3 parameters، النداء بيبقى صعب القراية: `createUser('Ali', true, false, 3)`. يعني إيه `true`؟ الحل الشائع إنك تبعت **object** وتعمله destructuring مع defaults، فالترتيب مبقاش مهم والنداء بيوصف نفسه.",
          "When a function needs more than about 3 parameters, calls become unreadable: `createUser('Ali', true, false, 3)`. What does `true` mean? The common fix is to accept an **object** and destructure it with defaults, so order no longer matters and the call documents itself.",
        ),
        code('javascript', `
          function createUser({ name, isAdmin = false, notify = true, retries = 3 } = {}) {
            return { name, isAdmin, notify, retries };
          }

          console.log(createUser({ name: 'Ali', retries: 5 }));
        `, {
          notes: [
            [1, '`= {}` في الآخر عشان لو نادينا `createUser()` من غير أي حاجة ما يرميش error.', 'The trailing `= {}` prevents a TypeError when calling `createUser()` with nothing.'],
          ],
          output: "{ name: 'Ali', isAdmin: false, notify: true, retries: 5 }",
        }),
        h('Pass by sharing: الـ objects بتتبعت كـ reference', 'Pass by sharing: objects are passed by reference value'),
        p(
          "JavaScript دايمًا بتبعت **نسخة من القيمة**. لو القيمة primitive، التعديل جوه الـ function مش بيأثر بره. لو object/array، النسخة دي هي **reference لنفس الـ object**، فلو عدلت properties جواه، التعديل هيبان بره. ده بالظبط اللي شفناه في primitive vs reference في [[js-basics-variables-types]].",
          "JavaScript always passes **a copy of the value**. For primitives, changing the parameter inside does not affect the outside. For objects/arrays, the copy is a **reference to the same object**, so mutating its properties is visible outside. This is exactly the primitive-vs-reference rule from [[js-basics-variables-types]].",
        ),
        code('javascript', `
          function addItem(cart, item) {
            cart.push(item);       // mutates the caller's array
            cart = ['replaced'];   // only rebinds the local name
          }

          const myCart = ['bread'];
          addItem(myCart, 'milk');
          console.log(myCart);
        `, {
          notes: [
            [2, 'الـ `push` بيعدل الـ array الأصلية لأن `cart` بيشاور عليها.', '`push` mutates the original array because `cart` points to it.'],
            [3, 'إعادة الـ assignment بتغير الـ local variable بس، مش بتلمس `myCart`.', 'Reassignment only changes the local variable; `myCart` is untouched.'],
          ],
          output: "['bread', 'milk']",
        }),
      ]),

      sec('return', t('الـ return بالتفصيل', 'Return values in detail'), [
        ul(
          ["أي function من غير `return` (أو `return;` فاضية) بترجع `undefined`.", "Any function without `return` (or with a bare `return;`) returns `undefined`."],
          ["`return` بيوقف الـ function فورًا؛ أي كود بعده في نفس الـ path مش هيتنفذ.", "`return` exits immediately; any code after it on the same path never runs."],
          ["عايز ترجع أكتر من قيمة؟ رجّع object أو array واعمله destructuring.", "Need multiple values? Return an object or array and destructure it."],
          ["الـ **early return** (guard clause) بيقلل الـ nesting ويخلي الكود أوضح.", "The **early return** (guard clause) reduces nesting and clarifies the code."],
        ),
        code('javascript', `
          function getDiscount(user) {
            if (!user) return 0;
            if (!user.isMember) return 0;
            if (user.orders > 10) return 0.2;
            return 0.1;
          }

          function minMax(nums) {
            return { min: Math.min(...nums), max: Math.max(...nums) };
          }

          const { min, max } = minMax([4, 9, 1]);
          console.log(getDiscount({ isMember: true, orders: 12 }), min, max);
        `, {
          notes: [
            [2, 'Guard clauses: بنخرج بدري من الحالات الشاذة بدل `if` جوه `if`.', 'Guard clauses: exit early on edge cases instead of nesting `if`s.'],
            [9, 'بنرجع object فيه قيمتين.', 'Returning an object carrying two values.'],
          ],
          output: '0.2 1 9',
        }),
        warn(
          "فخ الـ ASI: لو كتبت `return` وبعدها سطر جديد، JavaScript بتحط `;` أوتوماتيك بعد `return` فالـ function بترجع `undefined`. خلي أول القيمة (زي `{` أو `(`) على نفس سطر `return`.",
          "ASI trap: if you write `return` followed by a newline, JavaScript inserts `;` right after `return` and the function returns `undefined`. Keep the start of the value (like `{` or `(`) on the same line as `return`.",
        ),
        code('javascript', `
          function broken() {
            return
              { ok: true };
          }
          console.log(broken());
        `, { output: 'undefined' }),
      ]),

      sec('first-class', t('الـ Functions كـ Values (First-class)', 'Functions as values (first-class)'), [
        p(
          "في JavaScript الـ function **value زي أي value**: تقدر تحطها في variable، تبعتها لـ function تانية (callback)، ترجعها من function، أو تحطها في array أو object. ده اللي بنسميه **first-class functions**، وهو الأساس اللي مبني عليه `map` و `filter` والـ event listeners والـ Promises.",
          "In JavaScript a function is **a value like any other**: you can store it in a variable, pass it to another function (a callback), return it from a function, or put it in an array or object. This is called **first-class functions**, and it is the foundation of `map`, `filter`, event listeners and Promises.",
        ),
        code('javascript', `
          const double = (n) => n * 2;
          const square = (n) => n * n;

          function applyTo(nums, fn) {
            const result = [];
            for (const n of nums) result.push(fn(n));
            return result;
          }

          console.log(applyTo([1, 2, 3], double));
          console.log(applyTo([1, 2, 3], square));

          function makeMultiplier(factor) {
            return (n) => n * factor;
          }
          const triple = makeMultiplier(3);
          console.log(triple(5));
        `, {
          notes: [
            [4, '`fn` parameter عادي، بس قيمته function.', '`fn` is an ordinary parameter whose value happens to be a function.'],
            [10, 'بنبعت `double` نفسها **من غير أقواس**. لو كتبنا `double()` كنا هنبعت نتيجتها.', 'We pass `double` itself **without parentheses**. Writing `double()` would pass its result.'],
            [14, 'Function بترجع function: الـ arrow الراجعة فاكرة `factor` (ده closure).', 'A function returning a function: the returned arrow remembers `factor` (a closure).'],
          ],
          output: `
            [2, 4, 6]
            [1, 4, 9]
            15
          `,
        }),
        diagram(t(`
          flowchart LR
            A["applyTo(nums, fn)"] --> B{"لكل n في nums"}
            B --> C["fn(n) = callback"]
            C --> D["push في result"]
            D --> B
            B -->|"خلصت"| E["return result"]
        `, `
          flowchart LR
            A["applyTo(nums, fn)"] --> B{"for each n in nums"}
            B --> C["call fn(n) = callback"]
            C --> D["push into result"]
            D --> B
            B -->|"done"| E["return result"]
        `), t('الـ callback بيتنادي مرة لكل عنصر — نفس فكرة `map`.', 'The callback is called once per element — the same idea as `map`.')),
        p(
          "الـ function اللي بتاخد أو بترجع function اسمها **higher-order function**، وليها درس كامل في [[js-advanced-higher-order-functions]]. وفكرة إن `triple` فاكرة `factor` هي الـ closure اللي شرحها في [[js-advanced-closures]].",
          "A function that takes or returns a function is a **higher-order function**, covered fully in [[js-advanced-higher-order-functions]]. The fact that `triple` remembers `factor` is a closure, explained in [[js-advanced-closures]].",
        ),
      ]),

      sec('pure', t('Pure functions والـ Side effects', 'Pure functions and side effects'), [
        p(
          "الـ **pure function** بترجع نفس الـ output لنفس الـ input دايمًا، ومش بتغير أي حاجة بره نفسها. الـ **side effect** هو أي تأثير خارجي: تعديل object جاي من بره، كتابة في `localStorage`، `console.log`، request للشبكة، تعديل الـ DOM. الـ side effects مش وحشة (من غيرها البرنامج مش هيعمل حاجة)، بس الأحسن تعزلها في أماكن واضحة وتخلي الـ logic نفسه pure.",
          "A **pure function** always returns the same output for the same input and changes nothing outside itself. A **side effect** is any external impact: mutating an outside object, writing to `localStorage`, `console.log`, a network request, changing the DOM. Side effects are not bad (a program without them does nothing), but it is best to isolate them and keep the core logic pure.",
        ),
        code('javascript', `
          // Impure: depends on and mutates outside state
          let total = 0;
          function addToTotal(price) {
            total += price;
            return total;
          }

          // Pure: same input -> same output, no mutation
          function addPrice(currentTotal, price) {
            return currentTotal + price;
          }

          console.log(addToTotal(10), addToTotal(10));
          console.log(addPrice(0, 10), addPrice(0, 10));
        `, {
          notes: [
            [4, 'بتعدل `total` اللي بره، فنفس النداء بيرجع نتايج مختلفة.', 'Mutates the outer `total`, so identical calls return different results.'],
            [10, 'معتمدة على الـ parameters بس، فسهل تعملها test وتفهمها.', 'Depends only on its parameters, making it easy to test and reason about.'],
          ],
          output: `
            10 20
            10 10
          `,
        }),
        tip(
          "Frameworks زي React مبنية على الفكرة دي: الـ component المفروض يتصرف كـ pure function من الـ props للـ UI، والـ side effects بتتحط في `useEffect`. شوف [[react]].",
          "Frameworks like React are built on this idea: a component should behave like a pure function from props to UI, with side effects isolated in `useEffect`. See [[react]].",
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          title: t('Functions: defaults و rest و callbacks', 'Functions: defaults, rest and callbacks'),
          js: `
            function makeOrder(item, qty = 1, ...extras) {
              return { item, qty, extras };
            }
            console.log(makeOrder('falafel'));
            console.log(makeOrder('ful', 3, 'tahini', 'salad'));

            const applyDiscount = (price, rule) => rule(price);
            const tenOff = (p) => p - 10;
            const halfPrice = (p) => p / 2;
            console.log(applyDiscount(100, tenOff), applyDiscount(100, halfPrice));

            // Try: call a const arrow before its definition and read the error
          `,
        }),
      ]),

      sec('mistakes-best', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تبعت `handler()` بدل `handler` كـ callback: `button.addEventListener('click', save())` بينفذ `save` فورًا ويبعت نتيجتها (غالبًا `undefined`).",
          "Passing `handler()` instead of `handler` as a callback: `button.addEventListener('click', save())` runs `save` immediately and passes its result (usually `undefined`).",
        ),
        mistake(
          "إنك تنسى `return` في arrow ليها `{}`: `nums.map(n => { n * 2 })` بترجع array كلها `undefined`.",
          "Forgetting `return` in an arrow with braces: `nums.map(n => { n * 2 })` produces an array of `undefined`.",
        ),
        mistake(
          "إنك تستخدم arrow كـ method في object أو class وتتوقع `this` يشاور على الـ object.",
          "Using an arrow as an object method and expecting `this` to refer to the object.",
        ),
        best(
          "سمّي الـ function بفعل يوصف هي بتعمل إيه: `calculateTotal`، `isValidEmail`، `fetchOrders`. الـ functions اللي بترجع boolean تبدأ بـ `is`/`has`/`can`.",
          "Name functions with a verb describing what they do: `calculateTotal`, `isValidEmail`, `fetchOrders`. Boolean-returning functions start with `is`/`has`/`can`.",
        ),
        best(
          "خلي الـ function تعمل حاجة واحدة وتكون قصيرة. لو محتاج تكتب \"and\" في وصفها، قسمها.",
          "Keep each function short and focused on one thing. If its description needs \"and\", split it.",
        ),
        best(
          "استخدم declarations للـ functions الأساسية في الـ module، و arrows للـ callbacks. وماتعدلش الـ objects اللي جاية كـ arguments إلا لو ده الهدف الصريح.",
          "Use declarations for a module's main functions and arrows for callbacks. Do not mutate objects received as arguments unless that is the explicit purpose.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي هيتطبع؟ `const f = (a, b = a * 2) => a + b; console.log(f(3));`', 'What is printed? `const f = (a, b = a * 2) => a + b; console.log(f(3));`'),
        options: [t('NaN', 'NaN'), t('9', '9'), t('3', '3'), t('ReferenceError', 'ReferenceError')],
        answer: 1,
        explanation: t('الـ default ممكن يستخدم parameters قبله: `b = 6`، فالنتيجة `3 + 6 = 9`.', 'A default can reference earlier parameters: `b = 6`, so the result is `3 + 6 = 9`.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي واحدة ينفع تتنادي قبل سطر تعريفها؟', 'Which one can be called before the line where it is defined?'),
        options: [
          t('`function a() {}`', '`function a() {}`'),
          t('`const a = function () {}`', '`const a = function () {}`'),
          t('`const a = () => {}`', '`const a = () => {}`'),
          t('`let a = function () {}`', '`let a = function () {}`'),
        ],
        answer: 0,
        explanation: t('الـ declarations بس اللي بتتعمل hoisting كاملة. الباقي values في `const`/`let` في الـ TDZ.', 'Only declarations are fully hoisted. The others are values in `const`/`let`, which sit in the TDZ.'),
        difficulty: 'beginner',
      },
      {
        q: t('`function f(x) { x.n = 2; x = { n: 3 }; } const o = { n: 1 }; f(o);` قيمة `o.n` بعدها؟', '`function f(x) { x.n = 2; x = { n: 3 }; } const o = { n: 1 }; f(o);` What is `o.n` afterwards?'),
        options: [t('1', '1'), t('2', '2'), t('3', '3'), t('undefined', 'undefined')],
        answer: 1,
        explanation: t('`x.n = 2` عدّل الـ object المشترك. إعادة الـ assignment لـ `x` غيرت الـ local name بس.', '`x.n = 2` mutated the shared object. Reassigning `x` only changed the local name.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`[1, 2].map(n => { n * 2 })` بترجع إيه؟', 'What does `[1, 2].map(n => { n * 2 })` return?'),
        options: [t('[2, 4]', '[2, 4]'), t('[undefined, undefined]', '[undefined, undefined]'), t('SyntaxError', 'SyntaxError'), t('[1, 2]', '[1, 2]')],
        answer: 1,
        explanation: t('الأقواس `{}` بتعمل block body، ومن غير `return` الـ arrow بترجع `undefined`.', 'Braces create a block body; without `return` the arrow returns `undefined`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('اعمل `formatPrice` مرنة', 'Build a flexible `formatPrice`'),
        difficulty: 'beginner',
        requirements: [
          t('اكتب `formatPrice(amount, { currency = \'EGP\', decimals = 2 } = {})` ترجع string زي `"150.00 EGP"`.', 'Write `formatPrice(amount, { currency = \'EGP\', decimals = 2 } = {})` returning a string like `"150.00 EGP"`.'),
          t('لو `amount` مش number أو `NaN`، ارجع `"invalid"` (guard clause).', 'If `amount` is not a number or is `NaN`, return `"invalid"` (guard clause).'),
          t('اكتب `sumPrices(...amounts)` ترجع المجموع، واستخدمها مع `formatPrice`.', 'Write `sumPrices(...amounts)` returning the total, and combine it with `formatPrice`.'),
        ],
        hints: [
          t('`Number.isNaN` و `typeof amount !== \'number\'`.', 'Use `Number.isNaN` and `typeof amount !== \'number\'`.'),
          t('`amount.toFixed(decimals)` بيرجع string بعدد decimals ثابت.', '`amount.toFixed(decimals)` returns a string with fixed decimals.'),
        ],
        expected: t('`formatPrice(sumPrices(100, 50))` → `"150.00 EGP"`، و `formatPrice(9.5, { currency: \'USD\', decimals: 1 })` → `"9.5 USD"`.', '`formatPrice(sumPrices(100, 50))` → `"150.00 EGP"`, and `formatPrice(9.5, { currency: \'USD\', decimals: 1 })` → `"9.5 USD"`.'),
        solution: {
          lang: 'javascript',
          code: `
function formatPrice(amount, { currency = 'EGP', decimals = 2 } = {}) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return 'invalid';
  return amount.toFixed(decimals) + ' ' + currency;
}

function sumPrices(...amounts) {
  return amounts.reduce((acc, n) => acc + n, 0);
}

console.log(formatPrice(sumPrices(100, 50)));                    // "150.00 EGP"
console.log(formatPrice(9.5, { currency: 'USD', decimals: 1 })); // "9.5 USD"
console.log(formatPrice('abc'));                                  // "invalid"
`,
        },
        explanation: t(
          'الـ options object مع destructuring و defaults بيخلي النداء واضح ومرن، و `= {}` بيحمي من النداء من غير options. الـ guard clause بيطلع بدري من الـ input الغلط، و rest بيخلي `sumPrices` تقبل أي عدد.',
          'The options object with destructuring and defaults keeps calls clear and flexible, and `= {}` protects calls without options. The guard clause exits early on bad input, and rest lets `sumPrices` accept any count.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين function declaration و function expression؟', 'What is the difference between a function declaration and a function expression?'),
        a: t(
          'الـ declaration statement مستقل بيبدأ بـ `function` وليه اسم، وبيتعمل **hoisting كامل** فينفع يتنادي قبل تعريفه. الـ expression هي function بتتعمل كـ value جوه expression (غالبًا assignment)، فبتتبع hoisting الـ variable: مع `const`/`let` بتبقى في الـ TDZ، ومع `var` بتبقى `undefined` فالنداء بيرمي TypeError. الـ named function expression اسمها بيبقى متاح جواها بس (مفيد للـ recursion والـ stack traces).',
          'A declaration is a standalone statement starting with `function` with a required name, and it is **fully hoisted**, so it can be called before its definition. An expression creates the function as a value inside an expression (usually an assignment), so it follows the variable\'s hoisting: with `const`/`let` it is in the TDZ, with `var` it is `undefined` and calling it throws a TypeError. A named function expression\'s name is only visible inside itself (useful for recursion and stack traces).',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى تفضّل arrow function؟', 'When would you prefer an arrow function?')],
        mistakes: [t('إنك تقول إن الـ expressions مش بتتعمل hoisting خالص — الـ variable نفسه بيتعمل hoisting.', 'Saying expressions are not hoisted at all — the variable itself is hoisted.')],
      },
      {
        q: t('هل JavaScript بتبعت الـ arguments by value ولا by reference؟', 'Does JavaScript pass arguments by value or by reference?'),
        a: t(
          'دايمًا **by value**، بس لما القيمة object فالقيمة نفسها reference (اسمها call by sharing). فتعديل properties الـ object جوه الـ function بيبان بره، لكن إعادة assignment للـ parameter مش بتأثر على الـ variable الأصلي. ده بيفرق عن الـ pass-by-reference الحقيقي في C++ اللي فيه assignment بيغير الأصل.',
          'Always **by value**, but when the value is an object, that value is a reference (called call by sharing). So mutating the object\'s properties inside the function is visible outside, but reassigning the parameter does not affect the original variable. This differs from true pass-by-reference in C++, where assignment changes the original.',
        ),
        level: 'junior',
        kind: 'concept',
        mistakes: [t('إنك تقول \"objects by reference\" من غير ما توضح إن الـ reassignment مش بيأثر.', 'Saying \"objects are by reference\" without explaining that reassignment does not propagate.')],
      },
      {
        q: t('اكتب function `once(fn)` ترجع function بتنفذ `fn` أول مرة بس وبعد كده ترجع نفس النتيجة.', 'Write `once(fn)` that returns a function which runs `fn` only the first time and returns the cached result afterwards.'),
        a: t(
          'بنرجع function جديدة فاكرة (closure) flag ونتيجة. أول نداء بينفذ `fn` بنفس الـ arguments ويخزن النتيجة، والنداءات اللي بعدها بترجع المخزن. مفيد لـ init لمرة واحدة زي تحميل SDK.',
          'Return a new function that remembers (via closure) a flag and a result. The first call runs `fn` with the given arguments and caches the result; later calls return the cache. Useful for one-time init such as loading an SDK.',
        ),
        level: 'mid',
        kind: 'coding',
        code: {
          lang: 'javascript',
          code: `
function once(fn) {
  let called = false;
  let result;
  return function (...args) {
    if (!called) {
      called = true;
      result = fn.apply(this, args);
    }
    return result;
  };
}

const init = once(() => { console.log('init!'); return 42; });
console.log(init(), init()); // init! then 42 42
`,
        },
        followUps: [t('ليه استخدمنا `function` عادية و `apply(this, ...)`؟', 'Why use a regular `function` and `apply(this, ...)`?')],
      },
    ],
    related: ['js-basics-loops', 'js-basics-arrays', 'js-basics-destructuring-spread', 'js-advanced-hoisting', 'js-advanced-closures', 'js-advanced-this', 'js-advanced-higher-order-functions'],
    realWorld: [
      t('كل event listener في الـ browser (`addEventListener(\'click\', handler)`) هو function بتتبعت كـ value.', 'Every browser event listener (`addEventListener(\'click\', handler)`) is a function passed as a value.'),
      t('الـ utility modules في أي project (formatters, validators) عبارة عن pure functions صغيرة سهل تتعملها tests.', 'Utility modules in any project (formatters, validators) are small pure functions that are easy to test.'),
      t('React components نفسها functions بتاخد props وترجع UI.', 'React components themselves are functions that take props and return UI.'),
      t('الـ route handlers في Express والـ controllers في NestJS functions بتاخد request وترجع response.', 'Express route handlers and NestJS controllers are functions that take a request and produce a response.'),
    ],
  },
];

export default lessons;
