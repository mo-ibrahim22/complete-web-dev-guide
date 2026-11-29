import { t, p, h, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────────────────────── 5. this
  {
    id: 'js-advanced-this',
    title: t('الـ this في JavaScript', 'The this Keyword'),
    summary: t(
      'إزاي JavaScript بتحدد قيمة `this` وقت الـ call: الخمس قواعد، ترتيب الأولوية بينهم، الـ arrow functions، و call/apply/bind.',
      'How JavaScript decides the value of `this` at call time: the five binding rules, their precedence, arrow functions, and call/apply/bind.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['js-advanced-execution-context', 'js-advanced-closures'],
    objectives: [
      t('تفهم إن `this` بيتحدد من الـ call-site مش من مكان تعريف الـ function', 'Understand that `this` is decided by the call-site, not by where the function is defined'),
      t('تطبق الخمس قواعد (default, implicit, explicit, new, lexical) وتعرف ترتيب أولويتهم', 'Apply the five rules (default, implicit, explicit, new, lexical) and know their precedence'),
      t('تفرق بين `call` و `apply` و `bind` وتختار الصح', 'Distinguish `call`, `apply` and `bind` and pick the right one'),
      t('تصلح مشكلة الـ lost `this` في الـ callbacks والـ event handlers', 'Fix the lost-`this` problem in callbacks and event handlers'),
      t('تعرف إمتى تستخدم arrow function وإمتى لأ', 'Know when to use an arrow function and when not to'),
    ],
    sections: [
      sec('what', t('يعني إيه this أصلًا؟', 'What is this, really?'), [
        p(
          "بص، `this` مش variable بتعرّفه، ده **binding** بيتعمل أوتوماتيك جوه كل execution context. زي ما شفنا في [[js-advanced-execution-context]]، كل مرة function بتتنادي بيتعمل لها execution context جديد، وواحدة من الحاجات اللي بتتحدد في الـ creation phase هي قيمة `this`. النقطة المهمة جدًا: قيمة `this` **مش** بتتحدد لما تكتب الـ function، بتتحدد **لما تناديها** — يعني الـ call-site هو اللي بيقرر.",
          "`this` is not a variable you declare; it is a **binding** created automatically inside every execution context. As we saw in [[js-advanced-execution-context]], every function call creates a new execution context, and one of the things decided during its creation phase is the value of `this`. The crucial point: the value of `this` is **not** decided when you write the function, it is decided **when you call it** — the call-site is what matters.",
        ),
        p(
          "فكّر فيها زي كلمة \"أنا\": لو أحمد قال \"أنا جعان\" يبقى \"أنا\" = أحمد، ولو منى قالت نفس الجملة يبقى \"أنا\" = منى. الجملة واحدة، بس المعنى بيتغير حسب مين اللي بيقولها. نفس الـ function ممكن يبقى الـ `this` بتاعها حاجة مختلفة كل مرة حسب مين اللي ناداها.",
          "Think of it like the word \"I\": when Ahmed says \"I am hungry\", \"I\" means Ahmed; when Mona says the same sentence, \"I\" means Mona. The sentence is the same, but its meaning depends on who says it. The same function can have a different `this` on every call depending on how it was called.",
        ),
        code('javascript', `
          function whoAmI() {
            return this.name;
          }

          const ahmed = { name: 'Ahmed', whoAmI };
          const mona  = { name: 'Mona',  whoAmI };

          console.log(ahmed.whoAmI());
          console.log(mona.whoAmI());
          console.log(ahmed.whoAmI === mona.whoAmI);
        `, {
          notes: [
            [1, 'function واحدة بس، مفيهاش أي إشارة لـ object معين.', 'A single function with no reference to any specific object.'],
            ['5-6', 'نفس الـ function reference اتحطت في اتنين objects.', 'The very same function reference is stored on two objects.'],
            ['8-9', 'الـ call-site مختلف، فـ `this` مختلف.', 'Different call-sites, therefore a different `this`.'],
            [10, 'بنثبت إنها نفس الـ function بالظبط — يعني `this` مش جزء من الـ function نفسها.', 'Proves it is the exact same function — `this` is not stored inside the function.'],
          ],
          output: `
            Ahmed
            Mona
            true
          `,
        }),
        info(
          "الاستثناء الوحيد هو الـ arrow functions: مالهاش `this` خاص بيها خالص، وبتاخده من الـ scope اللي اتكتبت فيه (lexical). هنفصّل ده تحت.",
          "The one exception is arrow functions: they have no `this` of their own at all and take it from the scope they were written in (lexically). We will cover this below.",
        ),
      ]),

      sec('five-rules', t('الخمس قواعد خطوة بخطوة', 'The five rules, step by step'), [
        p(
          "عشان تعرف قيمة `this` في أي سطر، بص على **إزاي الـ function اتنادت بالظبط**، وطبّق القواعد دي:",
          "To find the value of `this` on any line, look at **exactly how the function was called** and apply these rules:",
        ),
        h('١. Default binding — نداء عادي', '1. Default binding — a plain call'),
        p(
          "لو ناديت الـ function لوحدها كده `fn()` من غير أي object قبلها: في الـ strict mode قيمة `this` بتبقى `undefined`. في الـ sloppy mode (من غير strict) بتبقى الـ global object (`window` في المتصفح، `globalThis` عمومًا). خلي بالك إن الـ ES modules والـ classes دايمًا strict أوتوماتيك.",
          "If you call the function bare, `fn()`, with no object in front of it: in strict mode `this` is `undefined`. In sloppy (non-strict) mode it is the global object (`window` in browsers, `globalThis` in general). Remember that ES modules and class bodies are always strict automatically.",
        ),
        code('javascript', `
          function sloppy() { return this === globalThis; }
          function strict() { 'use strict'; return this; }

          console.log(sloppy());
          console.log(strict());
        `, {
          notes: [
            [1, 'من غير strict: الـ engine بيحط الـ global object مكان `this`.', 'Without strict mode the engine substitutes the global object for `this`.'],
            [2, 'مع strict: مفيش substitution، فـ `this` بيفضل `undefined`.', 'In strict mode there is no substitution, so `this` stays `undefined`.'],
          ],
          output: `
            true
            undefined
          `,
        }),
        h('٢. Implicit binding — نداء كـ method', '2. Implicit binding — a method call'),
        p(
          "لو ناديتها كده `obj.fn()` يبقى `this = obj`. القاعدة: **الـ object اللي قبل آخر نقطة** وقت النداء. في `a.b.c()` الـ `this` هو `a.b` مش `a`.",
          "If you call it as `obj.fn()`, then `this = obj`. The rule: **the object right before the last dot** at the moment of the call. In `a.b.c()`, `this` is `a.b`, not `a`.",
        ),
        code('javascript', `
          const shop = {
            name: 'Koshary Abou Tarek',
            branch: {
              name: 'Downtown',
              describe() { return this.name; },
            },
          };

          console.log(shop.branch.describe());
        `, {
          notes: [[9, 'آخر نقطة قبل `describe` هي بعد `branch`، فـ `this = shop.branch`.', 'The last dot before `describe` follows `branch`, so `this = shop.branch`.']],
          output: 'Downtown',
        }),
        h('٣. Explicit binding — call / apply / bind', '3. Explicit binding — call / apply / bind'),
        p(
          "هنا إنت بتقول للـ engine صراحةً \"استخدم الـ object ده كـ `this`\". `fn.call(obj, a, b)` و `fn.apply(obj, [a, b])` بينادوا الـ function فورًا. `fn.bind(obj)` بيرجع function جديدة (bound function) الـ `this` بتاعها متثبت للأبد.",
          "Here you explicitly tell the engine \"use this object as `this`\". `fn.call(obj, a, b)` and `fn.apply(obj, [a, b])` invoke the function immediately. `fn.bind(obj)` returns a new function (a bound function) whose `this` is fixed permanently.",
        ),
        code('javascript', `
          function order(item, qty) {
            return this.name + ' ordered ' + qty + 'x ' + item;
          }
          const customer = { name: 'Sara' };

          console.log(order.call(customer, 'falafel', 3));
          console.log(order.apply(customer, ['foul', 2]));

          const saraOrders = order.bind(customer);
          console.log(saraOrders('tea', 1));
        `, {
          notes: [
            [6, '`call`: الـ arguments بتتبعت واحدة واحدة.', '`call`: arguments are passed one by one.'],
            [7, '`apply`: الـ arguments بتتبعت في array.', '`apply`: arguments are passed as an array.'],
            [9, '`bind` مش بينادي — بيرجع function جديدة.', '`bind` does not call — it returns a new function.'],
          ],
          output: `
            Sara ordered 3x falafel
            Sara ordered 2x foul
            Sara ordered 1x tea
          `,
        }),
        h('٤. new binding — نداء كـ constructor', '4. new binding — a constructor call'),
        p(
          "لما تكتب `new Fn()` الـ engine بيعمل object جديد فاضي، يربطه بـ `Fn.prototype`، ويحطه كـ `this` جوه الـ function، وفي الآخر يرجعه (لو الـ function مرجعتش object تاني). هنشرح الخطوات الأربعة دي بالتفصيل في [[js-advanced-prototypes]].",
          "When you write `new Fn()`, the engine creates a fresh empty object, links it to `Fn.prototype`, binds it as `this` inside the function, and finally returns it (unless the function explicitly returns another object). We break these four steps down in [[js-advanced-prototypes]].",
        ),
        code('javascript', `
          function Order(item) {
            this.item = item;
            this.createdAt = 'now';
          }
          const o = new Order('shawarma');
          console.log(o);
        `, {
          notes: [[2, '`this` هنا هو الـ object الجديد اللي `new` عمله.', '`this` here is the brand-new object created by `new`.']],
          output: "Order { item: 'shawarma', createdAt: 'now' }",
        }),
        h('٥. Lexical this — الـ arrow functions', '5. Lexical this — arrow functions'),
        p(
          "الـ arrow function مالهاش `this` خاص بيها. لما تستخدم `this` جواها، الـ engine بيدور عليه في الـ scope اللي برّاها بالظبط زي ما بيدور على أي variable عادي — يعني زي الـ closure بالظبط ([[js-advanced-closures]]). وعشان كده `call`/`apply`/`bind` مش بيأثروا عليها، ومينفعش تتنادى بـ `new`.",
          "An arrow function has no `this` of its own. When you use `this` inside it, the engine resolves it from the enclosing scope exactly like any other variable — just like a closure ([[js-advanced-closures]]). That is why `call`/`apply`/`bind` cannot change it, and why it cannot be called with `new`.",
        ),
        code('javascript', `
          const timer = {
            seconds: 0,
            start() {
              const tick = () => {
                this.seconds++;
                return this.seconds;
              };
              return [tick(), tick(), tick.call({ seconds: 100 })];
            },
          };
          console.log(timer.start());
        `, {
          notes: [
            [3, '`start` اتنادت كـ `timer.start()` فـ `this = timer` هنا.', '`start` is called as `timer.start()`, so `this = timer` here.'],
            [4, 'الـ arrow بتمسك `this` بتاع `start` (lexical).', 'The arrow captures `this` from `start` lexically.'],
            [8, 'حتى `call` مع object تاني اتجاهل — الـ arrow مالهاش `this` تتغير.', 'Even `call` with another object is ignored — the arrow has no `this` to rebind.'],
          ],
          output: '[ 1, 2, 3 ]',
        }),
      ]),

      sec('precedence', t('ترتيب الأولوية لما القواعد تتعارض', 'Precedence when rules collide'), [
        p(
          "ساعات أكتر من قاعدة بتنطبق على نفس الـ call. الترتيب من الأقوى للأضعف: **arrow (lexical)** فوق الكل لأنها أصلًا مش بتقبل `this`، بعدين **`new`**، بعدين **explicit (`bind`/`call`/`apply`)**، بعدين **implicit (`obj.fn()`)**، وفي الآخر **default**.",
          "Sometimes more than one rule applies to the same call. From strongest to weakest: **arrow (lexical)** beats everything because it never accepts a `this` at all, then **`new`**, then **explicit (`bind`/`call`/`apply`)**, then **implicit (`obj.fn()`)**, and finally **default**.",
        ),
        diagram(t(`
          flowchart TD
            A["الـ function اتنادت"] --> B{"arrow function؟"}
            B -- "أيوه" --> L["this من الـ scope اللي برّه - lexical"]
            B -- "لأ" --> C{"اتنادت بـ new؟"}
            C -- "أيوه" --> N["this = الـ object الجديد"]
            C -- "لأ" --> D{"call أو apply أو bound function؟"}
            D -- "أيوه" --> E["this = الـ object اللي اتبعت"]
            D -- "لأ" --> F{"obj.fn - فيه object قبل النقطة؟"}
            F -- "أيوه" --> I["this = obj"]
            F -- "لأ" --> G{"strict mode؟"}
            G -- "أيوه" --> U["this = undefined"]
            G -- "لأ" --> W["this = globalThis"]
        `, `
          flowchart TD
            A["Function is called"] --> B{"Arrow function?"}
            B -- "yes" --> L["this from enclosing scope - lexical"]
            B -- "no" --> C{"Called with new?"}
            C -- "yes" --> N["this = the new object"]
            C -- "no" --> D{"call, apply or bound function?"}
            D -- "yes" --> E["this = the given object"]
            D -- "no" --> F{"obj.fn - object before the dot?"}
            F -- "yes" --> I["this = obj"]
            F -- "no" --> G{"Strict mode?"}
            G -- "yes" --> U["this = undefined"]
            G -- "no" --> W["this = globalThis"]
        `), t('شجرة القرار اللي الـ engine بيمشي عليها عشان يحدد this', 'The decision tree the engine effectively follows to resolve this')),
        code('javascript', `
          function setName(name) { this.name = name; return this; }

          const a = { setName };
          const b = {};

          a.setName.call(b, 'explicit');
          console.log(a.name, b.name);

          const bound = setName.bind(a);
          const created = new bound('fromNew');
          console.log(created === a, created.name, a.name);
        `, {
          notes: [
            [6, 'explicit فوق implicit: رغم إن النداء `a.setName` إلا إن `call` كسب فـ `this = b`.', 'Explicit beats implicit: although it looks like `a.setName`, `call` wins so `this = b`.'],
            [10, '`new` فوق `bind`: الـ bound `this` اتجاهل واتعمل object جديد.', '`new` beats `bind`: the bound `this` is ignored and a new object is created.'],
            [11, '`a` متأثرش خالص — `a.name` لسه `undefined`.', '`a` was never touched — `a.name` is still `undefined`.'],
          ],
          output: `
            undefined explicit
            false fromNew undefined
          `,
        }),
        tip(
          "لما تقابل `this` في كود، اسأل نفسك بالترتيب: arrow؟ ← `new`؟ ← `call/apply/bind`؟ ← فيه object قبل النقطة؟ ← strict؟ أول إجابة \"أيوه\" هي الحل.",
          "When you meet `this` in code, ask in order: arrow? → `new`? → `call/apply/bind`? → object before the dot? → strict? The first \"yes\" is the answer.",
        ),
      ]),

      sec('lost-this', t('مشكلة الـ this اللي بيضيع', 'The lost this problem'), [
        p(
          "أشهر bug في الموضوع ده: إنك تاخد method من object وتديها لحد تاني يناديها (callback). ساعتها الـ call-site اتغير — اللي بينادي مش بيكتب `obj.method()`، بيكتب `callback()` بس، فنرجع للـ default binding.",
          "The most common bug here: you take a method off an object and hand it to someone else to call (a callback). The call-site has changed — the caller does not write `obj.method()`, it just writes `callback()`, so we fall back to default binding.",
        ),
        code('javascript', `
          'use strict';
          const cashier = {
            name: 'Cashier #3',
            serve(customer) {
              return this.name + ' serves ' + customer;
            },
          };

          const customers = ['Ali', 'Nour'];
          try {
            customers.map(cashier.serve);
          } catch (e) {
            console.log(e.constructor.name + ': ' + e.message);
          }

          console.log(customers.map(cashier.serve.bind(cashier)));
          console.log(customers.map((c) => cashier.serve(c)));
          console.log(customers.map(cashier.serve, cashier));
        `, {
          notes: [
            [11, 'إحنا بعتنا الـ function reference بس — الـ object ضاع. `map` بينادي `fn(item)` فـ `this = undefined`.', 'We passed only the function reference — the object is lost. `map` calls `fn(item)`, so `this = undefined`.'],
            [16, 'حل ١: `bind` بيثبت `this`.', 'Fix 1: `bind` locks `this`.'],
            [17, 'حل ٢: arrow wrapper بينادي `cashier.serve(c)` فالـ implicit binding رجع.', 'Fix 2: an arrow wrapper calls `cashier.serve(c)`, restoring implicit binding.'],
            [18, 'حل ٣: كتير من الـ array methods بتقبل `thisArg` كـ argument تاني.', 'Fix 3: many array methods accept a `thisArg` second argument.'],
          ],
          output: `
            TypeError: Cannot read properties of undefined (reading 'name')
            [ 'Cashier #3 serves Ali', 'Cashier #3 serves Nour' ]
            [ 'Cashier #3 serves Ali', 'Cashier #3 serves Nour' ]
            [ 'Cashier #3 serves Ali', 'Cashier #3 serves Nour' ]
          `,
        }),
        h('في الـ DOM events والـ classes', 'In DOM events and classes'),
        p(
          "في `addEventListener` لو الـ handler regular function، المتصفح بيناديها بـ `this = event.currentTarget` (العنصر اللي عليه الـ listener). لو arrow هيبقى `this` بتاع الـ scope اللي برّه. وفي الـ classes، الـ methods مش متربطة أوتوماتيك — لو بعت `this.handleClick` كـ callback هتضيع. الحل الشائع: class field بـ arrow function.",
          "In `addEventListener`, if the handler is a regular function, the browser calls it with `this = event.currentTarget` (the element the listener is attached to). An arrow handler keeps the outer `this`. In classes, methods are not auto-bound — passing `this.handleClick` as a callback loses `this`. The common fix is a class field holding an arrow function.",
        ),
        code('javascript', `
          class Counter {
            count = 0;

            incrementMethod() { this.count++; }

            incrementField = () => { this.count++; };
          }

          const c = new Counter();
          const m = c.incrementMethod;
          const f = c.incrementField;

          try { m(); } catch (e) { console.log('method lost this'); }
          f(); f();
          console.log(c.count);
          console.log('on prototype:', 'incrementMethod' in Counter.prototype, 'incrementField' in Counter.prototype);
        `, {
          notes: [
            [4, 'method عادية: بتتحط مرة واحدة على `Counter.prototype` ومشتركة.', 'A regular method: defined once on `Counter.prototype` and shared.'],
            [6, 'class field: بيتعمل لكل instance arrow جديدة بتمسك `this` بتاع الـ constructor.', 'A class field: each instance gets its own arrow that captures the constructor `this`.'],
            [13, 'الـ class body strict، فـ `this = undefined` و `this.count++` بيرمي TypeError.', 'Class bodies are strict, so `this = undefined` and `this.count++` throws a TypeError.'],
            [16, 'التمن: الـ arrow field مش على الـ prototype — نسخة لكل object (memory أكتر).', 'The cost: the arrow field is not on the prototype — one copy per object (more memory).'],
          ],
          output: `
            method lost this
            2
            on prototype: true false
          `,
        }),
        warn(
          "في المتصفح الـ callback بتاع `setTimeout` لو regular function بيتنادى بـ `this = window` حتى في strict mode (ده سلوك الـ HTML spec). في Node بيبقى الـ `Timeout` object. في الحالتين مش الـ object بتاعك — استخدم arrow أو `bind`.",
          "In browsers a regular-function `setTimeout` callback is invoked with `this = window`, even in strict mode (this comes from the HTML spec). In Node it is the `Timeout` object. Either way it is not your object — use an arrow or `bind`.",
        ),
      ]),

      sec('call-apply-bind', t('call vs apply vs bind بالتفصيل', 'call vs apply vs bind in depth'), [
        table(
          [t('الخاصية', 'Aspect'), 'call', 'apply', 'bind'],
          [t('بينادي الـ function فورًا؟', 'Invokes immediately?'), t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('لأ — بيرجع function جديدة', 'No — returns a new function')],
          [t('شكل الـ arguments', 'Argument form'), 'fn.call(obj, a, b)', 'fn.apply(obj, [a, b])', 'fn.bind(obj, a)(b)'],
          [t('بيرجع إيه', 'Returns'), t('نتيجة الـ function', 'The function result'), t('نتيجة الـ function', 'The function result'), t('bound function', 'A bound function')],
          [t('partial application', 'Partial application'), t('لأ', 'No'), t('لأ', 'No'), t('أيوه — الـ args الزيادة بتتثبت', 'Yes — extra args are pre-filled')],
          [t('ينفع يتغير بعدين؟', 'Can it be overridden later?'), t('لكل call لوحده', 'Per call only'), t('لكل call لوحده', 'Per call only'), t('لأ (إلا بـ `new`)', 'No (except by `new`)')],
          [t('استخدام شائع', 'Typical use'), t('borrowing methods', 'Method borrowing'), t('args جاية في array', 'Args already in an array'), t('callbacks و event handlers', 'Callbacks and event handlers')],
        ),
        code('javascript', `
          const fee = function (rate, amount) {
            return this.currency + ' ' + (amount * rate).toFixed(2);
          };
          const egp = { currency: 'EGP' };

          const vat = fee.bind(egp, 0.14);
          console.log(vat(1000));

          const rebound = vat.bind({ currency: 'USD' });
          console.log(rebound(1000));

          const arrayLike = { 0: 'a', 1: 'b', length: 2 };
          console.log(Array.prototype.map.call(arrayLike, (x) => x.toUpperCase()));

          console.log(Math.max.apply(null, [3, 9, 4]), Math.max(...[3, 9, 4]));
        `, {
          notes: [
            [6, '`bind` ثبّت `this = egp` و `rate = 0.14` (partial application).', '`bind` fixes `this = egp` and `rate = 0.14` (partial application).'],
            [9, 'bind تاني على bound function مش بيغير `this` — الأولاني بيكسب دايمًا.', 'Binding a bound function again does not change `this` — the first bind always wins.'],
            [13, 'method borrowing: بنستلف `map` من Array ونشغلها على array-like object.', 'Method borrowing: we borrow `map` from Array and run it on an array-like object.'],
            [15, 'في الكود الحديث spread `...` بيغنيك عن `apply` في الحالة دي.', 'In modern code, spread `...` replaces `apply` for this case.'],
          ],
          output: `
            EGP 140.00
            EGP 140.00
            [ 'A', 'B' ]
            9 9
          `,
        }),
        info(
          "لو بعت `null` أو `undefined` كـ `thisArg` في sloppy mode، الـ engine بيبدلهم بالـ global object، ولو بعت primitive زي `5` بيتعمل له boxing لـ `Number` object. في strict mode القيمة بتوصل زي ما هي بالظبط.",
          "If you pass `null` or `undefined` as `thisArg` in sloppy mode, the engine replaces them with the global object, and a primitive like `5` is boxed into a `Number` object. In strict mode the value arrives exactly as passed.",
        ),
      ]),

      sec('arrow-vs-regular', t('Regular vs Arrow functions', 'Regular vs arrow functions'), [
        table(
          [t('الخاصية', 'Feature'), 'function', '() => {}'],
          ['this', t('ديناميكي حسب الـ call-site', 'Dynamic, set by the call-site'), t('lexical من الـ scope اللي برّه', 'Lexical, from the enclosing scope')],
          [t('call/apply/bind تغير this', 'call/apply/bind change this'), t('أيوه', 'Yes'), t('لأ — بيتجاهلوا الـ thisArg', 'No — thisArg is ignored')],
          ['new', t('ينفع (لو مش method shorthand)', 'Allowed (unless method shorthand)'), t('TypeError: is not a constructor', 'TypeError: is not a constructor')],
          ['arguments', t('عندها `arguments` خاص', 'Has its own `arguments`'), t('مفيش — استخدم rest `...args`', 'None — use rest `...args`')],
          ['prototype', t('عندها `prototype` property', 'Has a `prototype` property'), t('مفيش', 'None')],
          [t('أحسن استخدام', 'Best for'), t('methods، constructors، event handlers محتاجة currentTarget', 'Methods, constructors, handlers needing currentTarget'), t('callbacks جوه methods، array pipelines', 'Callbacks inside methods, array pipelines')],
        ),
        code('javascript', `
          const restaurant = {
            name: 'Felfela',
            bad: () => this?.name,
            good() { return this.name; },
            menu: ['foul', 'taameya'],
            list() {
              return this.menu.map((dish) => this.name + ': ' + dish);
            },
          };
          console.log(restaurant.bad());
          console.log(restaurant.good());
          console.log(restaurant.list());
        `, {
          notes: [
            [3, 'arrow كـ method: الـ object literal مش scope، فـ `this` جاي من برّه (module/global) مش `restaurant`.', 'Arrow as a method: an object literal is not a scope, so `this` comes from outside (module/global), not `restaurant`.'],
            [4, 'method shorthand عادية: implicit binding شغال.', 'Regular method shorthand: implicit binding works.'],
            [7, 'الـ arrow جوه method هو الاستخدام المثالي: بيورث `this = restaurant`.', 'An arrow inside a method is the ideal use: it inherits `this = restaurant`.'],
          ],
          output: `
            undefined
            Felfela
            [ 'Felfela: foul', 'Felfela: taameya' ]
          `,
        }),
        mistake(
          "غلطة كلاسيكية: تعريف methods في object literal بـ arrow functions عشان \"أقصر\". الـ arrow مش بتاخد `this` من الـ object — الـ object literal مش بيعمل scope. استخدم method shorthand `name() {}`.",
          "Classic mistake: defining object-literal methods as arrow functions because they look shorter. The arrow does not take `this` from the object — an object literal does not create a scope. Use method shorthand `name() {}`.",
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        p(
          "غيّر الكود وشوف الـ output. جرّب تشيل `'use strict'` وشوف `this` في الـ default binding بيتغير إزاي، وجرّب تحوّل `greet` لـ arrow.",
          "Change the code and watch the output. Try removing `'use strict'` and see how `this` changes under default binding, then try turning `greet` into an arrow.",
        ),
        playground({
          title: t('ملعب الـ this', 'this playground'),
          html: `<button id="btn">Click me</button>`,
          js: `
            'use strict';
            const user = {
              name: 'Hoda',
              greet() { return 'Hi, ' + (this ? this.name : this); },
            };

            console.log('implicit:', user.greet());
            const loose = user.greet;
            console.log('default :', loose());
            console.log('explicit:', loose.call({ name: 'Karim' }));
            const bound = loose.bind(user);
            console.log('bound   :', bound.call({ name: 'ignored' }));

            document.getElementById('btn').addEventListener('click', function () {
              console.log('regular handler this is', this.tagName);
            });
            document.getElementById('btn').addEventListener('click', () => {
              console.log('arrow handler this is', this);
            });
          `,
        }),
      ]),

      sec('best-practices', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "تفتكر إن `this` بيشاور على الـ function نفسها أو على الـ scope بتاعها. لأ — `this` مالوش علاقة بالـ lexical scope (إلا في الـ arrow)، ومش بيشاور على الـ function.",
          "Thinking `this` refers to the function itself or to its scope. It does not — `this` has nothing to do with lexical scope (except in arrows), and it never refers to the function.",
        ),
        mistake(
          "تعمل `bind` جوه `render` أو جوه loop كل مرة: كل `bind` بيعمل function جديدة، وده بيكسر الـ equality checks (زي `removeEventListener` أو memoization في React).",
          "Calling `bind` inside `render` or a loop every time: each `bind` creates a new function, which breaks identity checks (such as `removeEventListener` or memoization in React).",
        ),
        mistake(
          "تحاول تعمل `removeEventListener('click', this.onClick.bind(this))` — دي reference جديدة مختلفة عن اللي اتضافت، فمش هيتشال حاجة. احفظ الـ bound function في variable.",
          "Trying `removeEventListener('click', this.onClick.bind(this))` — that is a new reference different from the one added, so nothing is removed. Store the bound function in a variable.",
        ),
        best(
          "شغّل الكود في strict mode (أو ES modules) دايمًا: ساعتها الـ lost `this` بيرمي TypeError واضح بدل ما يكتب بصمت على `window`.",
          "Always run in strict mode (or ES modules): a lost `this` then throws a clear TypeError instead of silently writing to `window`.",
        ),
        best(
          "القاعدة العملية: methods بـ shorthand عادي، وأي callback جوه method بـ arrow. ولو هتبعت method كـ callback لبرّه، ثبّتها مرة واحدة (bind في الـ constructor أو arrow class field).",
          "Rule of thumb: methods as regular shorthand, any callback inside a method as an arrow. If you must pass a method out as a callback, bind it once (in the constructor or via an arrow class field).",
        ),
      ]),
    ],
    quiz: [
      {
        q: t("إيه قيمة `this` جوه `fn` في `obj.a.fn()`؟", "What is `this` inside `fn` for the call `obj.a.fn()`?"),
        options: [t('`obj`', '`obj`'), t('`obj.a`', '`obj.a`'), t('`fn`', '`fn`'), t('`globalThis`', '`globalThis`')],
        answer: 1,
        explanation: t('الـ implicit binding بياخد الـ object اللي قبل آخر نقطة، وهو `obj.a`.', 'Implicit binding uses the object right before the last dot, which is `obj.a`.'),
        difficulty: 'beginner',
      },
      {
        q: t("`const g = f.bind(a); new g();` — إيه `this` جوه `f`؟", "`const g = f.bind(a); new g();` — what is `this` inside `f`?"),
        options: [t('`a`', '`a`'), t('object جديد', 'A new object'), t('`undefined`', '`undefined`'), t('TypeError', 'TypeError')],
        answer: 1,
        explanation: t('`new` أعلى أولوية من `bind`، فبيتعمل object جديد ويتحط كـ `this` والـ bound `a` بيتجاهل.', '`new` has higher precedence than `bind`, so a fresh object becomes `this` and the bound `a` is ignored.'),
        difficulty: 'advanced',
      },
      {
        q: t("إيه نتيجة `(() => this).call({ x: 1 })` في أعلى ES module؟", "What does `(() => this).call({ x: 1 })` return at the top level of an ES module?"),
        options: [t('`{ x: 1 }`', '`{ x: 1 }`'), t('`undefined`', '`undefined`'), t('`window`', '`window`'), t('TypeError', 'TypeError')],
        answer: 1,
        explanation: t('الـ arrow بتتجاهل الـ thisArg وبتاخد `this` من برّه. في أعلى الـ module قيمة `this` هي `undefined`.', 'The arrow ignores thisArg and inherits `this` from outside. At module top level `this` is `undefined`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الفرق الأساسي بين `call` و `apply`؟', 'What is the core difference between `call` and `apply`?'),
        options: [
          t('`apply` مش بينادي الـ function', '`apply` does not invoke the function'),
          t('`apply` بياخد الـ arguments في array', '`apply` takes arguments as an array'),
          t('`call` بيرجع function جديدة', '`call` returns a new function'),
          t('مفيش فرق', 'There is no difference'),
        ],
        answer: 1,
        explanation: t('الاتنين بينادوا فورًا بنفس `this`؛ الفرق بس في شكل تمرير الـ arguments.', 'Both invoke immediately with the given `this`; they differ only in how arguments are passed.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('اعمل bind بنفسك', 'Implement your own bind'),
        difficulty: 'advanced',
        requirements: [
          t('اكتب `myBind(fn, thisArg, ...preset)` يرجع function', 'Write `myBind(fn, thisArg, ...preset)` that returns a function'),
          t('الـ function الراجعة تنادي `fn` بـ `this = thisArg` وتدمج الـ preset args مع الجديدة', 'The returned function calls `fn` with `this = thisArg`, merging preset args with new ones'),
          t('بونص: لو اتنادت بـ `new` تتجاهل `thisArg` زي الـ native bind', 'Bonus: when called with `new`, ignore `thisArg` like native bind'),
        ],
        hints: [
          t('استخدم `fn.apply` أو `fn.call(thisArg, ...args)`', 'Use `fn.apply` or `fn.call(thisArg, ...args)`'),
          t('`new.target` بيبقى defined لو الـ function اتنادت بـ `new`', '`new.target` is defined when the function was called with `new`'),
        ],
        expected: t('`myBind(order, {name:\'Sara\'}, \'tea\')(2)` ترجع نفس نتيجة الـ native bind.', '`myBind(order, {name:\'Sara\'}, \'tea\')(2)` returns the same result as native bind.'),
        solution: {
          lang: 'javascript',
          code: `function myBind(fn, thisArg, ...preset) {
  function bound(...args) {
    if (new.target) {
      return new fn(...preset, ...args);
    }
    return fn.apply(thisArg, [...preset, ...args]);
  }
  bound.prototype = fn.prototype;
  return bound;
}

function order(item, qty) { return this.name + ': ' + qty + 'x ' + item; }
const sara = { name: 'Sara' };
console.log(myBind(order, sara, 'tea')(2));   // Sara: 2x tea

function Point(x, y) { this.x = x; this.y = y; }
const P = myBind(Point, { ignored: true }, 1);
const pt = new P(2);
console.log(pt.x, pt.y, pt instanceof Point); // 1 2 true`,
        },
        explanation: t(
          "الـ bound function بتمسك `fn` و `thisArg` و `preset` في closure. في النداء العادي بنستخدم `apply` عشان نحدد `this` صراحةً. لو `new.target` موجود يبقى حد عمل `new`، فبنعمل `new fn` عشان نحترم قاعدة إن `new` أقوى من `bind`.",
          "The bound function closes over `fn`, `thisArg` and `preset`. On a normal call we use `apply` to set `this` explicitly. If `new.target` is set, someone used `new`, so we call `new fn` to honour the rule that `new` outranks `bind`.",
        ),
      },
      {
        title: t('صلّح الـ timer', 'Fix the timer'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك `const clock = { ticks: 0, start() { setInterval(function () { this.ticks++; }, 1000); } }` — `ticks` مش بتزيد', 'Given `const clock = { ticks: 0, start() { setInterval(function () { this.ticks++; }, 1000); } }` — `ticks` never increases'),
          t('اشرح ليه، وصلّحها بطريقتين', 'Explain why, and fix it in two different ways'),
        ],
        hints: [t('مين اللي بينادي الـ callback؟', 'Who calls the callback?')],
        expected: t('`clock.ticks` تزيد 1 كل ثانية.', '`clock.ticks` increases by 1 every second.'),
        solution: {
          lang: 'javascript',
          code: `const clock = {
  ticks: 0,
  startArrow() {
    return setInterval(() => { this.ticks++; }, 1000);
  },
  startBind() {
    return setInterval(function () { this.ticks++; }.bind(this), 1000);
  },
};
const id = clock.startArrow();
setTimeout(() => { clearInterval(id); console.log(clock.ticks); }, 3500); // 3`,
        },
        explanation: t(
          "الـ timer هو اللي بينادي الـ callback كـ plain function، فـ `this` بيبقى `window` في المتصفح (أو الـ Timeout object في Node) — مش `clock`. الـ arrow بتورث `this` من `start` اللي هو `clock`، والـ `bind(this)` بيثبته صراحةً.",
          "The timer invokes the callback as a plain function, so `this` is `window` in browsers (or the Timeout object in Node) — not `clock`. The arrow inherits `this` from `start`, which is `clock`, while `bind(this)` pins it explicitly.",
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح إزاي JavaScript بتحدد قيمة `this`.', 'Explain how JavaScript determines the value of `this`.'),
        a: t(
          "`this` بيتحدد وقت النداء من الـ call-site، مش وقت التعريف. فيه أربع قواعد للـ regular functions بالأولوية: `new` (object جديد) ← explicit بـ `call/apply/bind` ← implicit `obj.fn()` ← default (`undefined` في strict أو `globalThis` في sloppy). الـ arrow functions مالهاش `this` وبتاخده lexically من الـ scope اللي برّه، وده أقوى من أي قاعدة.",
          "`this` is resolved at call time from the call-site, not at definition time. Regular functions follow four rules by precedence: `new` (a fresh object) → explicit via `call/apply/bind` → implicit `obj.fn()` → default (`undefined` in strict mode or `globalThis` in sloppy mode). Arrow functions have no `this` and take it lexically from the enclosing scope, which overrides every rule.",
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [
          t('إيه اللي بيحصل لو عملت `bind` مرتين؟', 'What happens if you call `bind` twice?'),
          t('إيه قيمة `this` في event listener؟', 'What is `this` inside an event listener?'),
        ],
        mistakes: [
          t('إنك تقول إن `this` بيتحدد من مكان كتابة الـ function', 'Saying `this` is determined by where the function is written'),
          t('إنك تنسى الفرق بين strict و sloppy في الـ default binding', 'Forgetting the strict vs sloppy difference in default binding'),
        ],
      },
      {
        q: t('توقع الـ output واشرح.', 'Predict the output and explain.'),
        a: t(
          "السطر الأول بيطبع `obj` لأن النداء implicit. السطر التاني `undefined` (في strict) لأن `f` اتنادت كـ plain call فالـ default binding اشتغل. التالت بيطبع `obj` لأن الـ arrow جوه `outer` بتورث `this` بتاع `outer` اللي اتنادت كـ `obj.outer()`.",
          "Line one prints `obj` because the call is implicit. Line two prints `undefined` (in strict mode) because `f` is called bare, so default binding applies. Line three prints `obj` because the arrow inside `outer` inherits `outer`'s `this`, and `outer` was called as `obj.outer()`.",
        ),
        level: 'mid',
        kind: 'debugging',
        code: {
          lang: 'javascript',
          code: `'use strict';
const obj = {
  name: 'obj',
  who() { return this && this.name; },
  outer() { const inner = () => this.name; return inner(); },
};
console.log(obj.who());
const f = obj.who;
console.log(f());
console.log(obj.outer());`,
        },
        followUps: [t('لو `outer` نفسها كانت arrow، إيه اللي هيتغير؟', 'If `outer` itself were an arrow, what would change?')],
        mistakes: [t('إنك تفتكر إن `f` لسه مرتبطة بـ `obj`', 'Assuming `f` is still attached to `obj`')],
      },
      {
        q: t('ليه React class components كانت بتحتاج `this.handleClick = this.handleClick.bind(this)`؟', 'Why did React class components need `this.handleClick = this.handleClick.bind(this)`?'),
        a: t(
          "لأن React بتاخد الـ handler reference وتناديه بعدين كـ plain function، فالـ implicit binding بيضيع، والـ class body strict فـ `this` بيبقى `undefined`. الـ `bind` في الـ constructor بيعمل bound function مرة واحدة لكل instance. البديل الحديث: arrow class field، أو function components مع hooks اللي مفيهاش `this` خالص.",
          "Because React stores the handler reference and later calls it as a plain function, so implicit binding is lost, and class bodies are strict so `this` becomes `undefined`. Binding in the constructor creates one bound function per instance. Modern alternatives: an arrow class field, or function components with hooks, which have no `this` at all.",
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إيه عيب الـ arrow class field من ناحية الـ memory والـ inheritance؟', 'What is the downside of arrow class fields regarding memory and inheritance?')],
        mistakes: [t('إنك تعمل bind جوه `render` كل مرة', 'Binding inside `render` on every call')],
      },
    ],
    related: ['js-advanced-execution-context', 'js-advanced-closures', 'js-advanced-prototypes', 'js-advanced-classes', 'browser-events', 'react'],
    realWorld: [
      t('الـ event handlers في الـ DOM اللي بتستخدم `this` كـ العنصر الحالي، أو arrows عشان توصل للـ component.', 'DOM event handlers that use `this` as the current element, or arrows to reach the component instance.'),
      t('React class components القديمة و Angular components اللي بتبعت methods كـ callbacks لـ RxJS أو timers.', 'Legacy React class components and Angular components passing methods as callbacks to RxJS or timers.'),
      t('Method borrowing زي `Array.prototype.slice.call(arguments)` في الكود القديم والـ libraries.', 'Method borrowing such as `Array.prototype.slice.call(arguments)` in older code and libraries.'),
      t('الـ `bind` بيستخدم لعمل partial application في الـ utilities والـ middleware.', '`bind` is used for partial application in utilities and middleware.'),
    ],
  },

  // ─────────────────────────────────────────────── 6. higher-order functions
  {
    id: 'js-advanced-higher-order-functions',
    title: t('الـ Higher-Order Functions', 'Higher-Order Functions'),
    summary: t(
      'functions بتاخد أو بترجع functions: هنكتب map و filter و reduce بإيدينا، ونفهم الـ composition والـ currying والـ partial application.',
      'Functions that take or return functions: we implement map, filter and reduce ourselves, then cover composition, currying and partial application.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    prerequisites: ['js-basics-functions', 'js-basics-arrays', 'js-advanced-closures'],
    objectives: [
      t('تعرّف الـ higher-order function وتربطها بفكرة الـ first-class functions', 'Define a higher-order function and connect it to first-class functions'),
      t('تكتب `map` و `filter` و `reduce` و `some` بنفسك وتفهم كل تفصيلة في الـ spec', 'Implement `map`, `filter`, `reduce` and `some` yourself and understand each spec detail'),
      t('تتتبع `reduce` خطوة بخطوة وتعرف سلوك الـ initial value', 'Trace `reduce` step by step and know how the initial value behaves'),
      t('تبني `pipe` و `compose` و `curry` وتفرق بين الـ currying والـ partial application', 'Build `pipe`, `compose` and `curry`, and distinguish currying from partial application'),
    ],
    sections: [
      sec('what', t('يعني إيه Higher-Order Function؟', 'What is a higher-order function?'), [
        p(
          "في JavaScript الـ functions هي **first-class values** — زي ما شفنا في [[js-basics-functions]]: تقدر تحطها في variable، تبعتها كـ argument، وترجعها من function تانية. الـ **higher-order function (HOF)** هي أي function بتعمل واحدة من الاتنين: **بتاخد function كـ argument** (زي `map` و `addEventListener` و `setTimeout`)، أو **بترجع function** (زي `bind` أو function factory).",
          "In JavaScript functions are **first-class values** — as we saw in [[js-basics-functions]]: you can store them in variables, pass them as arguments and return them from other functions. A **higher-order function (HOF)** is any function that does at least one of two things: **takes a function as an argument** (like `map`, `addEventListener`, `setTimeout`) or **returns a function** (like `bind` or a function factory).",
        ),
        p(
          "الـ function اللي بتتبعت اسمها **callback**. فكّر في الكاشير في مطعم: الكاشير (الـ HOF) عارف إزاي يلف على الطلبات واحد واحد، بس إنت اللي بتقوله \"اعمل إيه\" بكل طلب (الـ callback). الـ HOF مسؤولة عن الـ **إزاي** (الـ loop، الـ index، تجميع النتيجة)، والـ callback مسؤولة عن الـ **إيه**.",
          "The function passed in is called a **callback**. Think of a cashier in a restaurant: the cashier (the HOF) knows how to walk through the orders one by one, but you tell them **what** to do with each order (the callback). The HOF owns the **how** (looping, indexing, collecting results); the callback owns the **what**.",
        ),
        code('javascript', `
          // takes a function
          function repeat(n, action) {
            for (let i = 0; i < n; i++) action(i);
          }
          repeat(3, (i) => console.log('order #' + i));

          // returns a function
          function multiplier(factor) {
            return (x) => x * factor;
          }
          const double = multiplier(2);
          console.log(double(21));
        `, {
          notes: [
            [2, '`repeat` HOF لأنها بتاخد `action` (function) كـ argument.', '`repeat` is a HOF because it takes `action`, a function, as an argument.'],
            [8, '`multiplier` HOF لأنها بترجع function.', '`multiplier` is a HOF because it returns a function.'],
            [9, 'الـ function الراجعة closure بتفتكر `factor`.', 'The returned function is a closure that remembers `factor`.'],
          ],
          output: `
            order #0
            order #1
            order #2
            42
          `,
        }),
      ]),

      sec('why', t('ليه محتاجينها؟', 'Why do we need them?'), [
        p(
          "من غير HOFs كل مرة عايز تحول array هتكتب نفس الـ loop: تعمل array فاضي، تلف بـ index، تعمل push. الـ loop ده \"boilerplate\" بيتكرر، وكل نسخة منه فرصة لـ bug (off-by-one، نسيان push، تعديل الـ array الأصلي). الـ HOFs بتعمل **abstraction** للنمط المتكرر ده، فالكود بقى بيقول **إنت عايز إيه** (declarative) مش **إزاي تعمله** خطوة بخطوة (imperative).",
          "Without HOFs, every array transformation repeats the same loop: create an empty array, iterate by index, push. That loop is repetitive boilerplate, and each copy is a chance for a bug (off-by-one, forgetting to push, mutating the original). HOFs **abstract** that recurring pattern so the code says **what you want** (declarative) rather than **how to do it** step by step (imperative).",
        ),
        code('javascript', `
          const orders = [
            { item: 'koshary', price: 45, paid: true },
            { item: 'feteer',  price: 120, paid: false },
            { item: 'molokhia', price: 90, paid: true },
          ];

          // imperative
          let total1 = 0;
          for (let i = 0; i < orders.length; i++) {
            if (orders[i].paid) total1 += orders[i].price;
          }

          // declarative
          const total2 = orders
            .filter((o) => o.paid)
            .map((o) => o.price)
            .reduce((sum, price) => sum + price, 0);

          console.log(total1, total2);
        `, {
          notes: [
            ['8-11', 'إنت ماسك الـ index والـ state والشرط في مكان واحد.', 'You manage the index, the state and the condition all in one place.'],
            ['14-17', 'كل خطوة بتعمل حاجة واحدة وليها اسم واضح: اختار، حوّل، اجمع.', 'Each step does one named thing: select, transform, combine.'],
          ],
          output: '135 135',
        }),
        diagram(`
          flowchart LR
            A["orders: 3 items"] -->|"filter paid"| B["2 items"]
            B -->|"map price"| C["45, 90"]
            C -->|"reduce sum"| D["135"]
        `, t('كل HOF بترجع قيمة جديدة بتدخل في اللي بعدها', 'Each HOF returns a new value that feeds the next one')),
      ]),

      sec('implement', t('نكتب map و filter و reduce بإيدينا', 'Implementing map, filter and reduce ourselves'), [
        p(
          "أحسن طريقة تفهم بيها الحاجات دي إنك تكتبها. هنكتبها كـ functions عادية (مش على `Array.prototype` — ده monkey-patching ومش ممارسة كويسة في الـ production)، ونحاول نقرب من الـ spec بالظبط.",
          "The best way to understand these is to write them. We will write them as plain functions (not on `Array.prototype` — that is monkey-patching and bad practice in production) and stay close to the actual spec.",
        ),
        h('map', 'map'),
        code('javascript', `
          function myMap(arr, callback, thisArg) {
            if (typeof callback !== 'function') {
              throw new TypeError(callback + ' is not a function');
            }
            const result = new Array(arr.length);
            for (let i = 0; i < arr.length; i++) {
              if (i in arr) {
                result[i] = callback.call(thisArg, arr[i], i, arr);
              }
            }
            return result;
          }

          console.log(myMap([120, 45, 300], (p) => p + 10));
          console.log(myMap([, 1], (x) => x * 2));
        `, {
          notes: [
            ['2-4', 'الـ native `map` بيرمي TypeError قبل ما يبدأ لو الـ callback مش function.', 'Native `map` throws a TypeError before starting if the callback is not a function.'],
            [5, 'الـ result بنفس الطول بالظبط — `map` دايمًا بيرجع array بنفس الطول.', 'The result has exactly the same length — `map` always returns an array of equal length.'],
            [7, '`i in arr` بيعدّي الـ holes في الـ sparse arrays زي الـ native.', '`i in arr` skips holes in sparse arrays, like the native one.'],
            [8, 'الـ callback بياخد 3 arguments: القيمة، الـ index، والـ array كله، و `this = thisArg`.', 'The callback receives three arguments: value, index and the whole array, with `this = thisArg`.'],
          ],
          output: `
            [ 130, 55, 310 ]
            [ <1 empty item>, 2 ]
          `,
        }),
        h('filter', 'filter'),
        code('javascript', `
          function myFilter(arr, predicate, thisArg) {
            const result = [];
            for (let i = 0; i < arr.length; i++) {
              if (i in arr && predicate.call(thisArg, arr[i], i, arr)) {
                result.push(arr[i]);
              }
            }
            return result;
          }

          console.log(myFilter([120, 45, 300, 80], (p) => p >= 100));
          console.log(myFilter([0, 'a', '', null, 7], Boolean));
        `, {
          notes: [
            [2, 'عكس `map`: الـ result بيبدأ فاضي وطوله بيعتمد على عدد العناصر اللي عدّت.', 'Unlike `map`, the result starts empty; its length depends on how many items pass.'],
            [4, 'الـ predicate بيرجع أي قيمة وبتتحول لـ boolean (truthy/falsy).', 'The predicate may return anything; it is coerced to a boolean (truthy/falsy).'],
            [12, '`Boolean` نفسها function فينفع تتبعت كـ callback لتنضيف الـ falsy values.', '`Boolean` is itself a function, so it can be passed as a callback to drop falsy values.'],
          ],
          output: `
            [ 120, 300 ]
            [ 'a', 7 ]
          `,
        }),
        h('reduce', 'reduce'),
        p(
          "`reduce` هي الأقوى: بتختصر الـ array كله لقيمة واحدة (رقم، object، array، أي حاجة). التفصيلة المهمة: لو **مبعتش initial value**، أول عنصر بيبقى هو الـ accumulator والـ loop بيبدأ من index 1. ولو الـ array فاضي ومفيش initial value يبقى TypeError.",
          "`reduce` is the most powerful: it folds the whole array into a single value (a number, an object, an array, anything). The key detail: if you **omit the initial value**, the first element becomes the accumulator and iteration starts at index 1. If the array is empty and there is no initial value, it throws a TypeError.",
        ),
        code('javascript', `
          function myReduce(arr, reducer, ...rest) {
            let i = 0;
            let acc;
            if (rest.length > 0) {
              acc = rest[0];
            } else {
              while (i < arr.length && !(i in arr)) i++;
              if (i >= arr.length) {
                throw new TypeError('Reduce of empty array with no initial value');
              }
              acc = arr[i++];
            }
            for (; i < arr.length; i++) {
              if (i in arr) acc = reducer(acc, arr[i], i, arr);
            }
            return acc;
          }

          console.log(myReduce([5, 10, 20], (acc, x) => acc + x, 0));
          console.log(myReduce([5, 10, 20], (acc, x) => acc + x));
          try { myReduce([], (a, b) => a + b); } catch (e) { console.log(e.message); }
        `, {
          notes: [
            [1, 'بنستخدم rest عشان نفرق بين "مبعتش initial" و "بعت `undefined` صراحةً" زي الـ spec.', 'We use rest to tell "no initial value" apart from "explicitly passed `undefined`", like the spec.'],
            ['7-11', 'من غير initial: نلاقي أول عنصر موجود ونخليه الـ accumulator.', 'Without an initial value: find the first present element and make it the accumulator.'],
            [14, 'الـ reducer بياخد (acc, value, index, array) ولازم يرجع الـ acc الجديد.', 'The reducer receives (acc, value, index, array) and must return the new acc.'],
          ],
          output: `
            35
            35
            Reduce of empty array with no initial value
          `,
        }),
        table(
          [t('الخطوة', 'Step'), 'acc', 'x', t('الناتج', 'Returned')],
          ['1', '0', '5', '5'],
          ['2', '5', '10', '15'],
          ['3', '15', '20', '35'],
        ),
        info(
          "الجدول ده trace لـ `[5, 10, 20].reduce((acc, x) => acc + x, 0)`. كل صف: الـ reducer بياخد الـ acc القديم والعنصر الحالي ويرجع acc جديد يدخل الصف اللي بعده.",
          "The table traces `[5, 10, 20].reduce((acc, x) => acc + x, 0)`. Each row: the reducer takes the previous acc and the current element and returns a new acc that feeds the next row.",
        ),
        h('find و some و every — الـ short-circuit', 'find, some and every — short-circuiting'),
        p(
          "دول بيوقفوا أول ما يعرفوا الإجابة: `some` يوقف عند أول `true`، `every` يوقف عند أول `false`، و `find` يرجع أول عنصر يطابق. ده فرق performance حقيقي مع arrays كبيرة.",
          "These stop as soon as the answer is known: `some` stops at the first `true`, `every` at the first `false`, and `find` returns the first matching element. That is a real performance difference on large arrays.",
        ),
        code('javascript', `
          function mySome(arr, pred) {
            for (let i = 0; i < arr.length; i++) {
              if (i in arr && pred(arr[i], i, arr)) return true;
            }
            return false;
          }

          let calls = 0;
          const stock = [3, 0, 8, 1, 9];
          const anyOut = mySome(stock, (n) => { calls++; return n === 0; });
          console.log(anyOut, 'after', calls, 'calls');
          console.log([].some(() => true), [].every(() => false));
        `, {
          notes: [
            [3, '`return true` بيخرج من الـ function كلها فورًا — ده الـ short-circuit.', '`return true` exits the whole function immediately — that is the short-circuit.'],
            [11, 'اتنادت مرتين بس من 5 عناصر.', 'Called only twice out of five elements.'],
            [12, 'على array فاضي: `some` بترجع `false` و `every` بترجع `true` (vacuous truth).', 'On an empty array, `some` returns `false` and `every` returns `true` (vacuous truth).'],
          ],
          output: `
            true after 2 calls
            false true
          `,
        }),
      ]),

      sec('comparison', t('مقارنة الـ array HOFs', 'Comparing the array HOFs'), [
        table(
          [t('Method', 'Method'), t('بترجع', 'Returns'), t('short-circuit', 'Short-circuits'), t('استخدمها لما', 'Use it when')],
          ['map', t('array جديد بنفس الطول', 'New array, same length'), t('لأ', 'No'), t('تحوّل كل عنصر', 'Transforming every element')],
          ['filter', t('array جديد أقصر أو مساوي', 'New array, same or shorter'), t('لأ', 'No'), t('تختار subset', 'Selecting a subset')],
          ['reduce', t('أي قيمة واحدة', 'Any single value'), t('لأ', 'No'), t('تجمّع/تبني object أو رقم', 'Aggregating into a number or object')],
          ['find / findIndex', t('أول عنصر / index أو undefined / -1', 'First element / index, or undefined / -1'), t('أيوه', 'Yes'), t('تدور على عنصر واحد', 'Looking for one element')],
          ['some / every', 'boolean', t('أيوه', 'Yes'), t('سؤال نعم/لأ على الـ array', 'Yes/no question about the array')],
          ['forEach', 'undefined', t('لأ (مينفعش break)', 'No (cannot break)'), t('side effects بس', 'Side effects only')],
        ),
        tip(
          "لو محتاج تعمل `break` من loop، `forEach` مش الأداة الصح. استخدم `for...of` أو `some`/`find`.",
          "If you need to `break` out of a loop, `forEach` is the wrong tool. Use `for...of` or `some`/`find`.",
        ),
      ]),

      sec('composition', t('الـ Composition: pipe و compose', 'Composition: pipe and compose'), [
        p(
          "الـ composition معناها تبني function كبيرة من functions صغيرة، كل واحدة بتاخد output اللي قبلها. `pipe` بتمشي من الشمال لليمين (أسهل في القراية)، و `compose` من اليمين للشمال (زي الرياضيات `f(g(x))`). والاتنين بيتكتبوا بـ `reduce` في سطر واحد!",
          "Composition means building a larger function out of small ones, each consuming the previous one's output. `pipe` runs left to right (easier to read); `compose` runs right to left (like math, `f(g(x))`). Both are one-liners built on `reduce`!",
        ),
        code('javascript', `
          const pipe = (...fns) => (input) => fns.reduce((acc, fn) => fn(acc), input);
          const compose = (...fns) => (input) => fns.reduceRight((acc, fn) => fn(acc), input);

          const trim = (s) => s.trim();
          const lower = (s) => s.toLowerCase();
          const slugify = (s) => s.replace(/\\s+/g, '-');

          const toSlug = pipe(trim, lower, slugify);
          console.log(toSlug('  Koshary Abou Tarek '));
          console.log(compose(slugify, lower, trim)('  Om Ali  '));
        `, {
          notes: [
            [1, '`pipe` HOF مزدوجة: بتاخد functions وبترجع function. الـ `reduce` بيعدّي القيمة على كل fn بالترتيب.', '`pipe` is doubly higher-order: it takes functions and returns a function. `reduce` threads the value through each fn in order.'],
            [2, '`reduceRight` بيمشي من آخر الـ array — فـ `compose(f, g)(x) === f(g(x))`.', '`reduceRight` walks from the end — so `compose(f, g)(x) === f(g(x))`.'],
            [8, 'كل function صغيرة، pure، وسهلة تتعمل لها test لوحدها.', 'Each function is small, pure and easy to test in isolation.'],
          ],
          output: `
            koshary-abou-tarek
            om-ali
          `,
        }),
      ]),

      sec('currying', t('الـ Currying والـ Partial Application', 'Currying and partial application'), [
        p(
          "**Currying**: إنك تحوّل function بتاخد n arguments لسلسلة functions كل واحدة بتاخد argument واحد: `f(a, b, c)` تبقى `f(a)(b)(c)`. **Partial application**: إنك تثبت جزء من الـ arguments دلوقتي وترجع function مستنية الباقي مرة واحدة: `g = f.bind(null, a)` ثم `g(b, c)`. الاتنين مبنيين على الـ closures.",
          "**Currying** transforms a function of n arguments into a chain of unary functions: `f(a, b, c)` becomes `f(a)(b)(c)`. **Partial application** fixes some arguments now and returns a function awaiting the rest in one go: `g = f.bind(null, a)`, then `g(b, c)`. Both rely on closures.",
        ),
        code('javascript', `
          function curry(fn) {
            return function curried(...args) {
              if (args.length >= fn.length) {
                return fn.apply(this, args);
              }
              return (...more) => curried.apply(this, [...args, ...more]);
            };
          }

          const total = (vatPercent, discount, amount) =>
            amount + (amount * vatPercent) / 100 - discount;

          const cTotal = curry(total);
          console.log(cTotal(14)(20)(200));
          console.log(cTotal(14, 20)(200));

          const egyptVat = cTotal(14);
          const noDiscount = egyptVat(0);
          console.log([100, 200].map(noDiscount));

          const partial = (fn, ...preset) => (...later) => fn(...preset, ...later);
          console.log(partial(total, 14, 20)(200));
        `, {
          notes: [
            [3, '`fn.length` هو عدد الـ parameters المتعرفة (من غير defaults و rest).', '`fn.length` is the number of declared parameters (excluding defaults and rest).'],
            [6, 'لو الـ args لسه ناقصة: نرجع function بتجمع الجديد مع القديم (closure).', 'If arguments are still missing, return a function that accumulates new ones with the old (a closure).'],
            [15, 'الـ curry المرن بيقبل أكتر من argument في كل خطوة.', 'A flexible curry accepts several arguments per step.'],
            ['17-19', 'القوة الحقيقية: specialized functions جاهزة تتبعت لـ `map`.', 'The real payoff: specialised functions ready to pass to `map`.'],
            [21, 'partial application: تثبيت دفعة واحدة، والباقي دفعة واحدة.', 'Partial application: fix some arguments at once, supply the rest at once.'],
          ],
          output: `
            208
            208
            [ 114, 228 ]
            208
          `,
        }),
        table(
          [t('الجانب', 'Aspect'), 'Currying', 'Partial application'],
          [t('الشكل', 'Shape'), 'f(a)(b)(c)', 'f.bind(null, a)(b, c)'],
          [t('عدد الخطوات', 'Number of steps'), t('خطوة لكل argument (أو مرن)', 'One step per argument (or flexible)'), t('خطوتين: preset ثم الباقي', 'Two steps: preset then the rest')],
          [t('أداة جاهزة', 'Built-in tool'), t('مفيش — بتكتبها أو من library', 'None — write it or use a library'), '`Function.prototype.bind`'],
          [t('استخدام شائع', 'Typical use'), t('point-free style، configurable helpers', 'Point-free style, configurable helpers'), t('تثبيت config أو dependency', 'Pinning config or a dependency')],
        ),
        warn(
          "`fn.length` مش بيعدّ الـ parameters اللي ليها default value أو اللي بعدها، ولا الـ rest. يعني `curry((a, b = 2) => ...)` هيعتبر إن الـ function محتاجة argument واحد بس.",
          "`fn.length` does not count parameters with a default value (or any after them), nor rest parameters. So `curry((a, b = 2) => ...)` treats the function as needing just one argument.",
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          title: t('pipeline للطلبات', 'Orders pipeline'),
          html: `<ul id="out"></ul>`,
          css: `body { font-family: system-ui; } li { padding: 2px 0; }`,
          js: `
            const orders = [
              { id: 1, item: 'koshary', price: 45, area: 'Dokki' },
              { id: 2, item: 'feteer', price: 120, area: 'Maadi' },
              { id: 3, item: 'hawawshi', price: 70, area: 'Dokki' },
              { id: 4, item: 'molokhia', price: 90, area: 'Maadi' },
            ];

            const byArea = orders.reduce((groups, o) => {
              (groups[o.area] ||= []).push(o);
              return groups;
            }, {});
            console.log('grouped:', JSON.stringify(byArea));

            const pipe = (...fns) => (x) => fns.reduce((acc, fn) => fn(acc), x);
            const expensive = (list) => list.filter((o) => o.price >= 70);
            const names = (list) => list.map((o) => o.item.toUpperCase());

            const report = pipe(expensive, names);
            const result = report(orders);
            console.log('report:', result);

            document.getElementById('out').innerHTML =
              result.map((n) => '<li>' + n + '</li>').join('');

            // try: ['1', '2', '3'].map(parseInt) and explain the output
          `,
        }),
      ]),

      sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "`['1', '2', '3'].map(parseInt)` بيرجع `[1, NaN, NaN]`! لأن `map` بيبعت `(value, index)` و `parseInt` بياخد `(string, radix)`، فبيحصل `parseInt('2', 1)` و `parseInt('3', 2)` وده radix غلط. الحل: `map((s) => parseInt(s, 10))` أو `map(Number)`.",
          "`['1', '2', '3'].map(parseInt)` returns `[1, NaN, NaN]`! `map` passes `(value, index)` and `parseInt` takes `(string, radix)`, so you get `parseInt('2', 1)` and `parseInt('3', 2)` — invalid radixes. Fix: `map((s) => parseInt(s, 10))` or `map(Number)`.",
        ),
        mistake(
          "نسيان الـ `return` في arrow بـ curly braces: `map((x) => { x * 2 })` بيرجع array كله `undefined`. يا إما تشيل الـ braces يا إما تكتب `return`.",
          "Forgetting `return` in a braced arrow: `map((x) => { x * 2 })` yields an array of `undefined`. Either drop the braces or write `return`.",
        ),
        mistake(
          "استخدام `forEach` مع `async` callback ومستني إنه يستنى: `forEach` بيتجاهل الـ Promise اللي راجعة. استخدم `for...of` مع `await` أو `Promise.all(arr.map(...))` — شوف [[browser-async-await]].",
          "Using `forEach` with an `async` callback and expecting it to wait: `forEach` ignores the returned Promise. Use `for...of` with `await`, or `Promise.all(arr.map(...))` — see [[browser-async-await]].",
        ),
        mistake(
          "`reduce` من غير initial value على array ممكن يبقى فاضي — هيرمي TypeError في production مع أول قايمة فاضية. ابعت initial value دايمًا.",
          "Calling `reduce` without an initial value on an array that might be empty — it throws a TypeError in production on the first empty list. Always pass an initial value.",
        ),
        best(
          "خلي الـ callbacks pure: متعدلش الـ array الأصلي ولا state برّه جوه `map`/`filter`. ده بيخلي الكود predictable وسهل الـ testing، وده أساس الـ immutable updates في [[react|React]].",
          "Keep callbacks pure: do not mutate the source array or outside state inside `map`/`filter`. This keeps code predictable and testable, and it is the basis of immutable updates in [[react|React]].",
        ),
        best(
          "اختار الأداة حسب النية: `map` للتحويل، `filter` للاختيار، `find` لعنصر واحد، `some`/`every` لسؤال boolean، `reduce` للتجميع. لو الـ `reduce` بقى معقد، غالبًا `for...of` هيبقى أوضح.",
          "Pick the tool by intent: `map` to transform, `filter` to select, `find` for one item, `some`/`every` for a boolean question, `reduce` to aggregate. If a `reduce` becomes convoluted, a `for...of` loop is often clearer.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه نتيجة `[[1], [2]].reduce((acc, x) => acc.concat(x))`؟', 'What does `[[1], [2]].reduce((acc, x) => acc.concat(x))` return?'),
        options: [t('`[1, 2]`', '`[1, 2]`'), t('`[[1], [2]]`', '`[[1], [2]]`'), t('TypeError', 'TypeError'), t('`[1, [2]]`', '`[1, [2]]`')],
        answer: 0,
        explanation: t('مفيش initial، فـ `acc = [1]` والـ loop بيبدأ من `[2]`، و `[1].concat([2])` = `[1, 2]`.', 'No initial value, so `acc = [1]` and iteration starts with `[2]`; `[1].concat([2])` is `[1, 2]`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أي method من دول بتعمل short-circuit؟', 'Which of these methods short-circuits?'),
        options: [t('`map`', '`map`'), t('`forEach`', '`forEach`'), t('`every`', '`every`'), t('`reduce`', '`reduce`')],
        answer: 2,
        explanation: t('`every` بتوقف عند أول عنصر يرجع falsy.', '`every` stops at the first element that returns falsy.'),
        difficulty: 'beginner',
      },
      {
        q: t('`compose(f, g, h)(x)` بتساوي إيه؟', 'What is `compose(f, g, h)(x)` equivalent to?'),
        options: [t('`h(g(f(x)))`', '`h(g(f(x)))`'), t('`f(g(h(x)))`', '`f(g(h(x)))`'), t('`f(x) + g(x) + h(x)`', '`f(x) + g(x) + h(x)`'), t('`[f(x), g(x), h(x)]`', '`[f(x), g(x), h(x)]`')],
        answer: 1,
        explanation: t('`compose` بتنفذ من اليمين للشمال، فـ `h` الأول.', '`compose` runs right to left, so `h` runs first.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `curry((a, b = 1) => a + b)` ممكن يتصرف غلط؟', 'Why might `curry((a, b = 1) => a + b)` misbehave?'),
        options: [
          t('لأن arrow functions مينفعش تتعمل curry', 'Arrow functions cannot be curried'),
          t('لأن `fn.length` هنا = 1', 'Because `fn.length` here is 1'),
          t('لأن الـ default params ممنوعة', 'Default parameters are forbidden'),
          t('مفيش مشكلة', 'There is no problem'),
        ],
        answer: 1,
        explanation: t('الـ parameters اللي ليها default مش بتتحسب في `length`، فالـ curry هينادي الـ function بعد argument واحد.', 'Parameters with defaults are not counted in `length`, so curry invokes the function after one argument.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('اكتب groupBy بـ reduce', 'Write groupBy with reduce'),
        difficulty: 'intermediate',
        requirements: [
          t('`groupBy(arr, keyFn)` ترجع object الـ keys بتاعته ناتج `keyFn` والـ values arrays من العناصر', '`groupBy(arr, keyFn)` returns an object whose keys come from `keyFn` and whose values are arrays of items'),
          t('متعدلش الـ array الأصلي', 'Do not mutate the input array'),
          t('استخدم `reduce` بـ initial value', 'Use `reduce` with an initial value'),
        ],
        hints: [t('`(acc[key] ||= []).push(item)`', '`(acc[key] ||= []).push(item)`')],
        expected: t("`groupBy([1,2,3,4], n => n % 2 ? 'odd' : 'even')` → `{ odd: [1,3], even: [2,4] }`", "`groupBy([1,2,3,4], n => n % 2 ? 'odd' : 'even')` → `{ odd: [1,3], even: [2,4] }`"),
        solution: {
          lang: 'javascript',
          code: `function groupBy(arr, keyFn) {
  return arr.reduce((acc, item, i) => {
    const key = keyFn(item, i);
    (acc[key] ||= []).push(item);
    return acc;
  }, {});
}

console.log(groupBy([1, 2, 3, 4], (n) => (n % 2 ? 'odd' : 'even')));
// { odd: [ 1, 3 ], even: [ 2, 4 ] }

// ES2024 built-in equivalent (returns a null-prototype object):
// Object.groupBy([1, 2, 3, 4], (n) => (n % 2 ? 'odd' : 'even'));`,
        },
        explanation: t(
          "الـ accumulator هنا object بيتبني تدريجيًا. `||=` بيعمل array جديد للـ key لو مش موجود. الـ initial value `{}` مهم عشان الـ array الفاضي يرجع `{}` بدل TypeError. في ES2024 فيه `Object.groupBy` built-in بيعمل نفس الحكاية.",
          "The accumulator is an object built up incrementally. `||=` creates a new array for the key when missing. The `{}` initial value matters so an empty array yields `{}` instead of a TypeError. ES2024 ships `Object.groupBy`, which does the same thing natively.",
        ),
      },
      {
        title: t('اعمل pipe بيدعم async', 'Build an async-aware pipe'),
        difficulty: 'advanced',
        requirements: [
          t('`pipeAsync(...fns)` ترجع function بترجع Promise', '`pipeAsync(...fns)` returns a function that returns a Promise'),
          t('أي fn ممكن تكون sync أو async', 'Any fn may be sync or async'),
          t('النتيجة تعدّي بالترتيب زي `pipe` العادية', 'The value flows through in order, like a normal `pipe`'),
        ],
        hints: [t('خلي الـ initial value للـ reduce تبقى `Promise.resolve(input)`', 'Make the reduce initial value `Promise.resolve(input)`')],
        expected: t('`await pipeAsync(x => x + 1, async x => x * 2)(3)` = 8', '`await pipeAsync(x => x + 1, async x => x * 2)(3)` = 8'),
        solution: {
          lang: 'javascript',
          code: `const pipeAsync = (...fns) => (input) =>
  fns.reduce((promise, fn) => promise.then(fn), Promise.resolve(input));

const fetchUser = async (id) => ({ id, name: 'Mostafa' });
const greet = (user) => 'Welcome ' + user.name;

pipeAsync((x) => x + 1, async (x) => x * 2)(3).then(console.log); // 8
pipeAsync(fetchUser, greet)(7).then(console.log);                 // Welcome Mostafa`,
        },
        explanation: t(
          "الـ accumulator بقى Promise. كل خطوة بتعمل `.then(fn)`، و `then` بيتعامل مع الـ sync والـ async بنفس الطريقة: لو fn رجعت Promise بيستناها، لو رجعت قيمة عادية بيلفها. نفس فكرة `pipe` بالظبط بس فوق الـ Promises.",
          "The accumulator is now a Promise. Each step chains `.then(fn)`, and `then` handles sync and async uniformly: if fn returns a Promise it waits, otherwise it wraps the value. It is exactly `pipe`, lifted over Promises.",
        ),
      },
    ],
    interview: [
      {
        q: t('اكتب polyfill لـ `Array.prototype.map`.', 'Write a polyfill for `Array.prototype.map`.'),
        a: t(
          "الـ polyfill لازم: يتأكد إن الـ callback function وإلا TypeError، يعمل array بنفس الطول، يلف بـ index ويعدّي الـ holes (`i in arr`)، ينادي الـ callback بـ `(value, index, array)` مع `thisArg`، ويستخدم `function` مش arrow عشان `this` يبقى الـ array. وخلي بالك: لو هتضيفه على الـ prototype فعلًا اعمله بـ `Object.defineProperty` بـ `enumerable: false` وبس لو مش موجود.",
          "The polyfill must: throw a TypeError when the callback is not a function, create an array of the same length, iterate by index skipping holes (`i in arr`), invoke the callback with `(value, index, array)` and `thisArg`, and use a `function` (not an arrow) so `this` is the array. If you really attach it to the prototype, use `Object.defineProperty` with `enumerable: false`, and only when it is missing.",
        ),
        level: 'mid',
        kind: 'coding',
        code: {
          lang: 'javascript',
          code: `if (!Array.prototype.myMap) {
  Object.defineProperty(Array.prototype, 'myMap', {
    value: function (callback, thisArg) {
      if (typeof callback !== 'function') throw new TypeError('callback must be a function');
      const out = new Array(this.length);
      for (let i = 0; i < this.length; i++) {
        if (i in this) out[i] = callback.call(thisArg, this[i], i, this);
      }
      return out;
    },
    enumerable: false,
    writable: true,
    configurable: true,
  });
}`,
        },
        followUps: [
          t('ليه مينفعش تستخدم arrow function للـ method هنا؟', 'Why can you not use an arrow function for the method here?'),
          t('إيه اللي هيحصل لو الـ callback عمل push للـ array وهو بيلف؟', 'What happens if the callback pushes to the array while iterating?'),
        ],
        mistakes: [
          t('استخدام `push` بدل الكتابة على index فيضيع الـ holes', 'Using `push` instead of index assignment, losing holes'),
          t('نسيان الـ index والـ array كـ arguments للـ callback', 'Forgetting to pass index and array to the callback'),
        ],
      },
      {
        q: t('إيه الفرق بين الـ currying والـ partial application؟', 'What is the difference between currying and partial application?'),
        a: t(
          "الـ currying بيحوّل function بـ n arguments لسلسلة من n functions كل واحدة بتاخد argument واحد، وبينادي الأصلية لما تكتمل. الـ partial application بيثبت بعض الـ arguments مرة واحدة ويرجع function بتاخد الباقي كلهم. `bind` مثال على partial application. الاتنين معتمدين على الـ closures.",
          "Currying turns an n-ary function into a chain of n unary functions, invoking the original once all are supplied. Partial application fixes some arguments once and returns a function that takes all the rest. `bind` is an example of partial application. Both rely on closures.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('اكتب `curry` generic.', 'Write a generic `curry`.')],
        mistakes: [t('إنك تقول إنهم نفس الحاجة', 'Saying they are the same thing')],
      },
      {
        q: t('ليه `[\'1\',\'2\',\'3\'].map(parseInt)` بترجع `[1, NaN, NaN]`؟', 'Why does `[\'1\',\'2\',\'3\'].map(parseInt)` return `[1, NaN, NaN]`?'),
        a: t(
          "`map` بيبعت 3 arguments `(value, index, array)` و `parseInt` بياخد `(string, radix)`. فالنداءات بتبقى `parseInt('1', 0)` (radix 0 يعني default 10 → 1)، `parseInt('2', 1)` (radix 1 مش valid → NaN)، `parseInt('3', 2)` (الرقم 3 مش موجود في binary → NaN).",
          "`map` passes three arguments `(value, index, array)` while `parseInt` takes `(string, radix)`. The calls become `parseInt('1', 0)` (radix 0 means default 10 → 1), `parseInt('2', 1)` (radix 1 is invalid → NaN) and `parseInt('3', 2)` (digit 3 does not exist in binary → NaN).",
        ),
        level: 'junior',
        kind: 'debugging',
        followUps: [t('اقترح حلين.', 'Suggest two fixes.')],
        mistakes: [t('إنك تقول إن `parseInt` فيها bug', 'Claiming `parseInt` is buggy')],
      },
    ],
    related: ['js-advanced-closures', 'js-advanced-this', 'js-basics-arrays', 'js-basics-functions', 'browser-debounce-throttle', 'react'],
    realWorld: [
      t('تحويل الـ API responses لـ shape الـ UI محتاجه بـ `map`/`filter`/`reduce`.', 'Shaping API responses into what the UI needs with `map`/`filter`/`reduce`.'),
      t('الـ middleware في Express (function بترجع function) والـ HOCs في React.', 'Express middleware factories (functions returning functions) and React higher-order components.'),
      t('الـ RxJS operators في Angular مبنية على `pipe` والـ composition.', 'RxJS operators in Angular are built on `pipe` and composition.'),
      t('`debounce` و `throttle` و `memoize` كلهم HOFs بتلف function تانية.', '`debounce`, `throttle` and `memoize` are all HOFs that wrap another function.'),
    ],
  },

  // ─────────────────────────────────────────────────────────── 7. prototypes
  {
    id: 'js-advanced-prototypes',
    title: t('الـ Prototypes والـ Prototype Chain', 'Prototypes and the Prototype Chain'),
    summary: t(
      'إزاي الـ objects في JavaScript بتورث من بعض عن طريق `[\u200B[Prototype]]`، الـ lookup بيمشي إزاي خطوة بخطوة، و `new` بيعمل إيه بالظبط.',
      'How JavaScript objects inherit from each other through `[\u200B[Prototype]]`, how property lookup walks the chain step by step, and exactly what `new` does.',
    ),
    difficulty: 'advanced',
    minutes: 24,
    prerequisites: ['js-basics-objects', 'js-advanced-this'],
    objectives: [
      t('تفهم الـ internal slot `[\u200B[Prototype]]` وإن الوراثة في JS هي delegation بين objects', 'Understand the internal `[\u200B[Prototype]]` slot and that JS inheritance is delegation between objects'),
      t('تفرق بين `__proto__` و `Fn.prototype` و `Object.getPrototypeOf`', 'Distinguish `__proto__`, `Fn.prototype` and `Object.getPrototypeOf`'),
      t('تتتبع الـ property lookup على الـ chain لحد `null`', 'Trace a property lookup along the chain down to `null`'),
      t('تشرح الأربع خطوات بتوع `new` وتكتبهم بنفسك', 'Explain the four steps of `new` and implement them yourself'),
      t('تستخدم `Object.create` و `Object.hasOwn` صح وتفهم الـ shadowing', 'Use `Object.create` and `Object.hasOwn` correctly and understand shadowing'),
    ],
    sections: [
      sec('what', t('يعني إيه Prototype؟', 'What is a prototype?'), [
        p(
          "كل object في JavaScript جواه **internal slot** اسمه `[\u200B[Prototype]]`، وده بيشاور يا إما على object تاني يا إما على `null`. لما تطلب property مش موجودة في الـ object نفسه، الـ engine مش بيستسلم — بيروح يسأل الـ object اللي في `[\u200B[Prototype]]`، ولو مش عنده يسأل الـ prototype بتاعه، وهكذا لحد ما يلاقيها أو يوصل لـ `null`. السلسلة دي اسمها **prototype chain**.",
          "Every JavaScript object has an **internal slot** called `[\u200B[Prototype]]` that points either to another object or to `null`. When you read a property the object does not have, the engine does not give up — it asks the object in `[\u200B[Prototype]]`, and if that one lacks it too, its prototype, and so on until the property is found or `null` is reached. That sequence is the **prototype chain**.",
        ),
        p(
          "تخيل إنك في مطعم وسألت الجرسون عن مكونات طبق. لو مش عارف، بيسأل المشرف، ولو المشرف مش عارف بيسأل صاحب المطعم، ولو هو كمان مش عارف يبقى الإجابة \"مش موجود\" (`undefined`). الجرسون مانسخش كل معلومات المطعم في دماغه — هو بس **بيفوّض** (delegates) السؤال. ده بالظبط الفرق بين وراثة JavaScript ووراثة لغات زي Java: مفيش نسخ، فيه **links حية** بين objects.",
          "Imagine asking a waiter about a dish's ingredients. If they do not know, they ask the supervisor; if the supervisor does not know, they ask the owner; if nobody knows, the answer is \"not available\" (`undefined`). The waiter did not copy all the restaurant's knowledge — they **delegate** the question. That is the key difference between JavaScript inheritance and class-based languages like Java: nothing is copied, there are **live links** between objects.",
        ),
        code('javascript', `
          const arr = [1, 2, 3];
          console.log(Object.hasOwn(arr, 'map'));
          console.log(Object.getPrototypeOf(arr) === Array.prototype);
          console.log(Object.getPrototypeOf(Array.prototype) === Object.prototype);
          console.log(Object.getPrototypeOf(Object.prototype));
        `, {
          notes: [
            [2, '`map` مش موجودة على الـ array نفسه — جاية من الـ prototype.', '`map` is not an own property of the array — it comes from the prototype.'],
            [3, 'الـ `[\u200B[Prototype]]` بتاع أي array literal هو `Array.prototype`.', 'Every array literal has `Array.prototype` as its `[\u200B[Prototype]]`.'],
            [5, 'آخر الـ chain دايمًا `null`.', 'The chain always ends at `null`.'],
          ],
          output: `
            false
            true
            true
            null
          `,
        }),
      ]),

      sec('proto-vs-prototype', t('__proto__ vs prototype — أكتر حاجة بتلخبط', '__proto__ vs prototype — the classic confusion'), [
        p(
          "فيه 3 حاجات أسماؤها شبه بعض ومعناها مختلف تمامًا. `[\u200B[Prototype]]` هو الـ slot الداخلي الحقيقي اللي موجود على **كل object**. `Fn.prototype` هو **property عادية** موجودة على الـ functions (مش arrow) — هي الـ object اللي هيبقى `[\u200B[Prototype]]` للـ instances اللي هتتعمل بـ `new Fn()`. و `obj.__proto__` ده getter/setter قديم (legacy) على `Object.prototype` بيقرأ/يكتب الـ `[\u200B[Prototype]]`.",
          "Three similarly named things mean completely different things. `[\u200B[Prototype]]` is the real internal slot that exists on **every object**. `Fn.prototype` is an **ordinary property** on (non-arrow) functions — it is the object that will become the `[\u200B[Prototype]]` of instances created with `new Fn()`. `obj.__proto__` is a legacy getter/setter on `Object.prototype` that reads/writes `[\u200B[Prototype]]`.",
        ),
        table(
          [t('الاسم', 'Name'), t('موجود على', 'Lives on'), t('معناه', 'Meaning'), t('استخدمه؟', 'Use it?')],
          ['[\u200B[Prototype]]', t('كل object', 'Every object'), t('الـ link الداخلي للـ parent', 'Internal link to the parent'), t('مش بتوصله مباشرةً', 'Not directly accessible')],
          ['Fn.prototype', t('الـ functions والـ classes', 'Functions and classes'), t('الـ object اللي هيبقى parent للـ instances', 'The object that becomes the parent of instances'), t('أيوه — لتعريف shared methods', 'Yes — for shared methods')],
          ['obj.__proto__', t('accessor على Object.prototype', 'Accessor on Object.prototype'), t('بيقرأ/يكتب [\u200B[Prototype]]', 'Reads/writes [\u200B[Prototype]]'), t('لأ — legacy', 'No — legacy')],
          ['Object.getPrototypeOf(obj)', t('built-in', 'Built-in'), t('بيقرأ [\u200B[Prototype]]', 'Reads [\u200B[Prototype]]'), t('أيوه — الطريقة الصح', 'Yes — the correct way')],
        ),
        code('javascript', `
          function Waiter(name) { this.name = name; }
          const hassan = new Waiter('Hassan');

          console.log(Object.getPrototypeOf(hassan) === Waiter.prototype);
          console.log(hassan.__proto__ === Waiter.prototype);
          console.log(Object.hasOwn(hassan, 'prototype'));
          console.log(Waiter.prototype.constructor === Waiter);
          console.log(Object.getPrototypeOf(Waiter) === Function.prototype);
        `, {
          notes: [
            [4, 'الـ instance مربوط بـ `Waiter.prototype` — مش بـ `Waiter` نفسها.', 'The instance is linked to `Waiter.prototype` — not to `Waiter` itself.'],
            [6, 'الـ instances مالهاش property اسمها `prototype` — دي للـ functions بس.', 'Instances have no `prototype` property — only functions do.'],
            [7, 'كل `Fn.prototype` بييجي فيه `constructor` بيشاور على الـ function.', 'Every `Fn.prototype` comes with a `constructor` pointing back to the function.'],
            [8, 'الـ function نفسها object، والـ `[\u200B[Prototype]]` بتاعها `Function.prototype`.', 'The function itself is an object whose `[\u200B[Prototype]]` is `Function.prototype`.'],
          ],
          output: `
            true
            true
            false
            true
            true
          `,
        }),
      ]),

      sec('lookup', t('الـ Lookup خطوة بخطوة', 'Property lookup step by step'), [
        p(
          "لما تكتب `hassan.serve`، الـ engine بيعمل الآتي بالظبط (`[\u200B[Get]]` internal method):",
          "When you write `hassan.serve`, the engine does exactly this (the `[\u200B[Get]]` internal method):",
        ),
        ol(
          ["يدور على `serve` كـ **own property** في `hassan`. لقاها؟ يرجعها ويقف.", "Look for `serve` as an **own property** of `hassan`. Found? Return it and stop."],
          ["ملقاهاش؟ ياخد `[\u200B[Prototype]]` بتاع `hassan` (هو `Waiter.prototype`) ويدور فيه.", "Not found? Take `hassan`'s `[\u200B[Prototype]]` (which is `Waiter.prototype`) and search there."],
          ["ملقاهاش؟ يطلع لـ `Object.prototype` (فيه `toString` و `hasOwnProperty`...).", "Still not found? Move up to `Object.prototype` (home of `toString`, `hasOwnProperty`...)."],
          ["وصل لـ `null`؟ يرجع `undefined` — **من غير error**.", "Reached `null`? Return `undefined` — **without an error**."],
          ["لو اللي لقاه function واتنادت كـ `hassan.serve()`، الـ `this` جواها = `hassan` (implicit binding) مش الـ prototype اللي لقاها فيه.", "If the found value is a function called as `hassan.serve()`, `this` inside it is `hassan` (implicit binding), not the prototype where it was found."],
        ),
        diagram(`
          flowchart LR
            A["hassan<br/>own: name"] -->|"proto link"| B["Waiter.prototype<br/>serve, constructor"]
            B -->|"proto link"| C["Object.prototype<br/>toString, hasOwnProperty"]
            C -->|"proto link"| D["null"]
        `, t('الـ chain بتاع instance اتعمل بـ new Waiter', 'The chain of an instance created by new Waiter')),
        code('javascript', `
          function Waiter(name) {
            this.name = name;
          }
          Waiter.prototype.serve = function (dish) {
            return this.name + ' serves ' + dish;
          };

          const hassan = new Waiter('Hassan');

          console.log(hassan.name);
          console.log(hassan.serve('koshary'));
          console.log(hassan.toString());
          console.log(hassan.fly);
        `, {
          notes: [
            [2, '`name` بتتحط كـ own property على كل instance.', '`name` is placed as an own property on each instance.'],
            [4, '`serve` بتتحط مرة واحدة على الـ prototype ومشتركة بين كل الـ instances.', '`serve` is defined once on the prototype and shared by all instances.'],
            [10, 'خطوة 1: لقاها own property.', 'Step 1: found as an own property.'],
            [11, 'خطوة 2: لقاها على `Waiter.prototype` و `this = hassan`.', 'Step 2: found on `Waiter.prototype`, with `this = hassan`.'],
            [12, 'خطوة 3: لقاها على `Object.prototype`.', 'Step 3: found on `Object.prototype`.'],
            [13, 'خطوة 4: وصل لـ `null` فرجع `undefined`.', 'Step 4: reached `null`, returns `undefined`.'],
          ],
          output: `
            Hassan
            Hassan serves koshary
            [object Object]
            undefined
          `,
        }),
        h('الكتابة مش بتطلع على الـ chain — Shadowing', 'Writes do not climb the chain — shadowing'),
        p(
          "القراءة بتمشي على الـ chain، لكن **الكتابة** (`obj.x = 1`) بتعمل own property على الـ object نفسه وبتسيب الـ prototype زي ما هو. الـ own property الجديدة بتغطي (shadow) اللي في الـ prototype.",
          "Reads walk the chain, but a **write** (`obj.x = 1`) creates an own property on the object itself and leaves the prototype untouched. The new own property shadows the one on the prototype.",
        ),
        code('javascript', `
          const base = { greeting: 'Ahlan', greet() { return this.greeting; } };
          const child = Object.create(base);

          console.log(child.greet());
          child.greeting = 'Marhaba';
          console.log(child.greet(), base.greet());
          console.log(Object.hasOwn(child, 'greeting'), Object.hasOwn(child, 'greet'));
          delete child.greeting;
          console.log(child.greet());
        `, {
          notes: [
            [2, '`Object.create(base)` بيعمل object فاضي الـ `[\u200B[Prototype]]` بتاعه `base`.', '`Object.create(base)` makes an empty object whose `[\u200B[Prototype]]` is `base`.'],
            [5, 'كتابة: بتعمل own property على `child` بس.', 'A write: creates an own property on `child` only.'],
            [6, '`base` متأثرش — الـ shadowing محلي.', '`base` is unaffected — shadowing is local.'],
            [8, 'لما نمسح الـ own property، الـ inherited value بيبان تاني.', 'Deleting the own property reveals the inherited value again.'],
          ],
          output: `
            Ahlan
            Marhaba Ahlan
            true false
            Ahlan
          `,
        }),
        info(
          "فيه استثناءين للكتابة: لو الـ property في الـ prototype ليها **setter**، الـ setter بيتنادى بدل ما تتعمل own property. ولو هي **non-writable**، الكتابة بتفشل (بصمت في sloppy، و TypeError في strict).",
          "Two exceptions to writes: if the prototype property has a **setter**, the setter is called instead of creating an own property. If it is **non-writable**, the write fails (silently in sloppy mode, with a TypeError in strict mode).",
        ),
      ]),

      sec('new-steps', t('الأربع خطوات بتوع new', 'The four steps of new'), [
        p(
          "زي ما قلنا في [[js-advanced-this]]، `new` واحدة من قواعد الـ `this`. بس هي بتعمل أكتر من كده. لما تكتب `new Waiter('Hassan')`:",
          "As mentioned in [[js-advanced-this]], `new` is one of the `this` rules. But it does more than that. When you write `new Waiter('Hassan')`:",
        ),
        ol(
          ["**إنشاء**: يعمل object جديد فاضي `{}`.", "**Create**: make a brand-new empty object `{}`."],
          ["**ربط**: يحط الـ `[\u200B[Prototype]]` بتاعه = `Waiter.prototype`.", "**Link**: set its `[\u200B[Prototype]]` to `Waiter.prototype`."],
          ["**تنفيذ**: ينادي `Waiter` بـ `this` = الـ object الجديد والـ arguments.", "**Execute**: call `Waiter` with `this` set to the new object and the given arguments."],
          ["**إرجاع**: لو الـ function رجعت object (أو function) صراحةً يرجعه، غير كده يرجع الـ object الجديد.", "**Return**: if the function explicitly returns an object (or function), return that; otherwise return the new object."],
        ),
        diagram(t(`
          sequenceDiagram
            participant C as "الكود بتاعك"
            participant E as "الـ Engine"
            participant F as "Waiter"
            C->>E: "new Waiter('Hassan')"
            E->>E: "1. obj = {}"
            E->>E: "2. ربط obj بـ Waiter.prototype"
            E->>F: "3. نداء بـ this = obj"
            F-->>E: "رجع undefined"
            E-->>C: "4. رجّع obj"
        `, `
          sequenceDiagram
            participant C as "Your code"
            participant E as "Engine"
            participant F as "Waiter"
            C->>E: "new Waiter('Hassan')"
            E->>E: "1. obj = {}"
            E->>E: "2. link obj to Waiter.prototype"
            E->>F: "3. call with this = obj"
            F-->>E: "returns undefined"
            E-->>C: "4. return obj"
        `)),
        code('javascript', `
          function myNew(Ctor, ...args) {
            const obj = Object.create(Ctor.prototype);
            const result = Ctor.apply(obj, args);
            const isObject =
              result !== null && (typeof result === 'object' || typeof result === 'function');
            return isObject ? result : obj;
          }

          function Waiter(name) { this.name = name; }
          Waiter.prototype.serve = function (d) { return this.name + ' serves ' + d; };

          const w = myNew(Waiter, 'Hassan');
          console.log(w.serve('foul'), w instanceof Waiter);

          function Weird() { this.a = 1; return { b: 2 }; }
          console.log(new Weird(), myNew(Weird));
          function Prim() { this.a = 1; return 42; }
          console.log(new Prim().a);
        `, {
          notes: [
            [2, 'خطوة 1 و 2 مع بعض: object جديد مربوط بالـ prototype.', 'Steps 1 and 2 together: a new object linked to the prototype.'],
            [3, 'خطوة 3: نداء الـ constructor بـ `this = obj` (explicit binding).', 'Step 3: call the constructor with `this = obj` (explicit binding).'],
            ['4-6', 'خطوة 4: الـ object الراجع صراحةً بيكسب، الـ primitive بيتجاهل.', 'Step 4: an explicitly returned object wins; a primitive is ignored.'],
            [15, 'الاتنين رجعوا `{ b: 2 }` — والـ `this.a` ضاع.', 'Both return `{ b: 2 }` — and `this.a` is discarded.'],
            [17, 'الـ `42` اتجاهل فرجع الـ object العادي.', '`42` is ignored, so the normal object is returned.'],
          ],
          output: `
            Hassan serves foul true
            { b: 2 } { b: 2 }
            1
          `,
        }),
        mistake(
          "نسيان `new` مع constructor function: `const w = Waiter('x')` في sloppy mode بيكتب `name` على `window` ويرجع `undefined`. الـ classes بتحميك من ده (بترمي TypeError لو اتنادت من غير `new`) — وده سبب من أسباب إنها الطريقة الحديثة، شوف [[js-advanced-classes]].",
          "Forgetting `new` with a constructor function: `const w = Waiter('x')` in sloppy mode writes `name` onto `window` and returns `undefined`. Classes protect you (they throw a TypeError when called without `new`) — one reason they are the modern approach; see [[js-advanced-classes]].",
        ),
      ]),

      sec('object-create', t('Object.create والـ own vs inherited', 'Object.create and own vs inherited'), [
        p(
          "`Object.create(proto)` بيعمل object جديد الـ `[\u200B[Prototype]]` بتاعه `proto` مباشرةً — من غير constructor خالص. ده أنضف طريقة لـ \"object يورث من object\". و `Object.create(null)` بيعمل object **مالوش prototype خالص** — مفيش `toString` ولا `hasOwnProperty` — مفيد كـ dictionary آمن.",
          "`Object.create(proto)` creates a new object whose `[\u200B[Prototype]]` is `proto` directly — no constructor involved. It is the cleanest way to have \"an object inherit from an object\". `Object.create(null)` creates an object with **no prototype at all** — no `toString`, no `hasOwnProperty` — useful as a safe dictionary.",
        ),
        code('javascript', `
          const parent = { inherited: true };
          const kid = Object.create(parent);
          kid.own = 1;

          for (const key in kid) console.log('for...in:', key);
          console.log(Object.keys(kid));
          console.log('inherited' in kid, Object.hasOwn(kid, 'inherited'));

          const dict = Object.create(null);
          dict.toString = 'just data';
          console.log(Object.getPrototypeOf(dict), 'hasOwnProperty' in dict);
        `, {
          notes: [
            [5, '`for...in` بيلف على الـ own **والـ inherited** enumerable properties.', '`for...in` iterates own **and inherited** enumerable properties.'],
            [6, '`Object.keys` بيرجع الـ own بس.', '`Object.keys` returns own properties only.'],
            [7, '`in` بيدور في الـ chain كله، `Object.hasOwn` بيبص على الـ object نفسه بس.', '`in` checks the whole chain; `Object.hasOwn` checks only the object itself.'],
            ['9-11', 'object من غير prototype: مفيش collision مع methods زي `toString`.', 'A prototype-less object: no collisions with methods like `toString`.'],
          ],
          output: `
            for...in: own
            for...in: inherited
            [ 'own' ]
            true false
            null false
          `,
        }),
        version(
          "`Object.hasOwn(obj, key)` اتضافت في ES2022 وهي البديل الآمن لـ `obj.hasOwnProperty(key)`، لأنها شغالة حتى على `Object.create(null)` وحتى لو حد عمل override لـ `hasOwnProperty`.",
          "`Object.hasOwn(obj, key)` was added in ES2022 and is the safe replacement for `obj.hasOwnProperty(key)`: it works on `Object.create(null)` objects and even when `hasOwnProperty` has been overridden.",
        ),
        table(
          [t('أسلوب', 'Approach'), t('مكان الـ methods', 'Where methods live'), t('memory لـ 1000 instance', 'Memory for 1000 instances'), t('ملاحظة', 'Note')],
          [t('methods جوه الـ constructor (`this.serve = function...`)', 'Methods inside the constructor (`this.serve = function...`)'), t('own على كل instance', 'Own, on every instance'), t('1000 نسخة من كل method', '1000 copies of every method'), t('بتقدر تعمل closures private', 'Allows closure-private state')],
          [t('methods على `Fn.prototype`', 'Methods on `Fn.prototype`'), t('على الـ prototype مرة واحدة', 'Once, on the prototype'), t('نسخة واحدة مشتركة', 'One shared copy'), t('الطريقة القياسية (والـ classes بتعمل كده)', 'The standard approach (what classes do)')],
          ['Object.create(proto)', t('على الـ proto object', 'On the proto object'), t('نسخة واحدة مشتركة', 'One shared copy'), t('من غير constructor', 'No constructor needed')],
        ),
      ]),

      sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
        playground({
          title: t('امشي على الـ chain', 'Walk the chain'),
          js: `
            function chainOf(obj) {
              const names = [];
              let cur = obj;
              while (cur !== null) {
                const ctor = Object.hasOwn(cur, 'constructor') ? cur.constructor.name + '.prototype' : '(instance)';
                names.push(ctor + ' {' + Object.getOwnPropertyNames(cur).slice(0, 4).join(', ') + '}');
                cur = Object.getPrototypeOf(cur);
              }
              names.push('null');
              return names.join('\\n  -> ');
            }

            function Waiter(name) { this.name = name; }
            Waiter.prototype.serve = function () {};

            console.log(chainOf(new Waiter('Hassan')));
            console.log(chainOf([1, 2]));
            console.log(chainOf(function f() {}));
            console.log(chainOf(Object.create(null)));

            // try: add Object.prototype.hacked = 1 and log ({}).hacked — then never do it in real code!
          `,
        }),
      ]),

      sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "تحط mutable value (array أو object) على الـ prototype: `Cart.prototype.items = []`. كل الـ instances هتشارك **نفس الـ array**، و `cartA.items.push(x)` هيبان في `cartB`. الـ state يتحط في الـ constructor (own)، والـ methods بس على الـ prototype.",
          "Putting a mutable value (array or object) on the prototype: `Cart.prototype.items = []`. Every instance shares **the same array**, so `cartA.items.push(x)` shows up in `cartB`. State goes in the constructor (own properties); only methods go on the prototype.",
        ),
        mistake(
          "تعدّل الـ built-in prototypes (`Array.prototype.last = ...`): ده بيكسر libraries تانية، وبيتعارض مع methods مستقبلية في اللغة (ده اللي حصل مع `Array.prototype.flatten` واتسمت `flat` بسببه — قصة \"SmooshGate\").",
          "Modifying built-in prototypes (`Array.prototype.last = ...`): it breaks other libraries and collides with future language methods (that is what happened with `Array.prototype.flatten`, renamed `flat` because of it — the \"SmooshGate\" story).",
        ),
        mistake(
          "استخدام `__proto__` أو `Object.setPrototypeOf` على objects موجودة في hot code: تغيير الـ prototype بعد الإنشاء بيبوّظ الـ optimizations (hidden classes / inline caches) في V8. حدد الـ prototype وقت الإنشاء بـ `Object.create` أو `class`.",
          "Using `__proto__` or `Object.setPrototypeOf` on existing objects in hot code: changing a prototype after creation de-optimises V8's hidden classes and inline caches. Set the prototype at creation time with `Object.create` or `class`.",
        ),
        best(
          "استخدم `Object.getPrototypeOf` و `Object.hasOwn` بدل `__proto__` و `hasOwnProperty`. ولما تحتاج dictionary ديناميكي استخدم `Map` أو `Object.create(null)` عشان تتجنب الـ prototype pollution.",
          "Use `Object.getPrototypeOf` and `Object.hasOwn` instead of `__proto__` and `hasOwnProperty`. For dynamic dictionaries use `Map` or `Object.create(null)` to avoid prototype pollution.",
        ),
        best(
          "في الكود الجديد اكتب `class` — هي نفس الـ prototypes تحت الغطا بس أوضح وأأمن. افهم الـ prototypes عشان تـ debug وتقرا كود قديم وتجاوب في الإنترفيو.",
          "In new code write `class` — it is the same prototypes under the hood, but clearer and safer. Understand prototypes to debug, read legacy code and answer interview questions.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`function F() {}; const o = new F();` — أنهي صح؟', '`function F() {}; const o = new F();` — which is true?'),
        options: [
          t('`Object.getPrototypeOf(o) === F`', '`Object.getPrototypeOf(o) === F`'),
          t('`Object.getPrototypeOf(o) === F.prototype`', '`Object.getPrototypeOf(o) === F.prototype`'),
          t('`o.prototype === F.prototype`', '`o.prototype === F.prototype`'),
          t('`Object.getPrototypeOf(F) === F.prototype`', '`Object.getPrototypeOf(F) === F.prototype`'),
        ],
        answer: 1,
        explanation: t('`new` بيربط الـ instance بـ `F.prototype`. الـ instance نفسه مالوش `prototype`، و `F` نفسها مربوطة بـ `Function.prototype`.', '`new` links the instance to `F.prototype`. The instance has no `prototype` property, and `F` itself is linked to `Function.prototype`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('لو `child = Object.create(parent)` وعملت `child.x = 5` و `parent.x` كانت 1، `parent.x` بقت كام؟', 'If `child = Object.create(parent)`, `parent.x` is 1 and you run `child.x = 5`, what is `parent.x` now?'),
        options: [t('5', '5'), t('1', '1'), t('undefined', 'undefined'), t('TypeError', 'TypeError')],
        answer: 1,
        explanation: t('الكتابة بتعمل own property على `child` (shadowing) ومش بتلمس `parent`.', 'The write creates an own property on `child` (shadowing) and does not touch `parent`.'),
        difficulty: 'beginner',
      },
      {
        q: t('`new` بيرجع إيه لو الـ constructor عمل `return 7`؟', 'What does `new` return if the constructor does `return 7`?'),
        options: [t('7', '7'), t('الـ object الجديد', 'The new object'), t('undefined', 'undefined'), t('TypeError', 'TypeError')],
        answer: 1,
        explanation: t('الـ primitive return values بتتجاهل مع `new`؛ بس الـ objects اللي بترجع صراحةً هي اللي بتكسب.', 'Primitive return values are ignored with `new`; only explicitly returned objects win.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحدة بتلف على الـ inherited enumerable properties؟', 'Which one iterates inherited enumerable properties?'),
        options: [t('`Object.keys`', '`Object.keys`'), t('`for...in`', '`for...in`'), t('`Object.entries`', '`Object.entries`'), t('`Object.getOwnPropertyNames`', '`Object.getOwnPropertyNames`')],
        answer: 1,
        explanation: t('`for...in` بس هو اللي بيطلع على الـ chain؛ الباقي own بس.', 'Only `for...in` walks up the chain; the others are own-only.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('اكتب instanceof بنفسك', 'Implement instanceof yourself'),
        difficulty: 'intermediate',
        requirements: [
          t('`myInstanceOf(obj, Ctor)` ترجع `true` لو `Ctor.prototype` موجود في أي مكان في الـ chain بتاع `obj`', '`myInstanceOf(obj, Ctor)` returns `true` if `Ctor.prototype` appears anywhere in `obj`\'s chain'),
          t('ترجع `false` للـ primitives و `null`', 'Return `false` for primitives and `null`'),
          t('استخدم `Object.getPrototypeOf` بس', 'Use only `Object.getPrototypeOf`'),
        ],
        hints: [t('loop لحد `null`', 'Loop until `null`')],
        expected: t('`myInstanceOf([], Object)` → true، `myInstanceOf(5, Number)` → false', '`myInstanceOf([], Object)` → true, `myInstanceOf(5, Number)` → false'),
        solution: {
          lang: 'javascript',
          code: `function myInstanceOf(obj, Ctor) {
  if (obj === null || (typeof obj !== 'object' && typeof obj !== 'function')) return false;
  let proto = Object.getPrototypeOf(obj);
  while (proto !== null) {
    if (proto === Ctor.prototype) return true;
    proto = Object.getPrototypeOf(proto);
  }
  return false;
}

console.log(myInstanceOf([], Array), myInstanceOf([], Object)); // true true
console.log(myInstanceOf(5, Number));                           // false
console.log(myInstanceOf(Object.create(null), Object));         // false`,
        },
        explanation: t(
          "`instanceof` مش بيسأل \"مين عمل الـ object ده\"، بيسأل \"هل `Ctor.prototype` موجود في الـ chain؟\". عشان كده لو غيرت `Ctor.prototype` بعد ما تعمل instances، `instanceof` هيرجع `false` للقديمة. (الـ native كمان بيحترم `Symbol.hasInstance`.)",
          "`instanceof` does not ask \"who created this object\"; it asks \"is `Ctor.prototype` in the chain?\". That is why reassigning `Ctor.prototype` after creating instances makes `instanceof` return `false` for the old ones. (The native operator also honours `Symbol.hasInstance`.)",
        ),
      },
      {
        title: t('وراثة من غير class', 'Inheritance without class'),
        difficulty: 'advanced',
        requirements: [
          t('اعمل constructor `Employee(name)` بـ method `intro()` على الـ prototype', 'Create a constructor `Employee(name)` with an `intro()` method on its prototype'),
          t('اعمل `Chef(name, dish)` يورث من `Employee` ويضيف `cook()`', 'Create `Chef(name, dish)` inheriting from `Employee` and adding `cook()`'),
          t('`chef instanceof Employee` لازم يبقى `true` و `chef.constructor === Chef`', '`chef instanceof Employee` must be `true` and `chef.constructor === Chef`'),
        ],
        hints: [
          t('`Employee.call(this, name)` جوه `Chef`', 'Call `Employee.call(this, name)` inside `Chef`'),
          t('`Chef.prototype = Object.create(Employee.prototype)` وبعدين صلّح الـ `constructor`', 'Set `Chef.prototype = Object.create(Employee.prototype)` then fix `constructor`'),
        ],
        solution: {
          lang: 'javascript',
          code: `function Employee(name) {
  this.name = name;
}
Employee.prototype.intro = function () {
  return 'I am ' + this.name;
};

function Chef(name, dish) {
  Employee.call(this, name);           // "super(name)"
  this.dish = dish;
}
Chef.prototype = Object.create(Employee.prototype);
Object.defineProperty(Chef.prototype, 'constructor', {
  value: Chef, enumerable: false, writable: true, configurable: true,
});
Chef.prototype.cook = function () {
  return this.intro() + ' and I cook ' + this.dish;
};

const chef = new Chef('Sherbini', 'molokhia');
console.log(chef.cook());                                // I am Sherbini and I cook molokhia
console.log(chef instanceof Employee, chef.constructor === Chef); // true true`,
        },
        explanation: t(
          "فيه سلسلتين لازم تتربطوا: الـ state (بـ `Employee.call(this, ...)` عشان `name` يبقى own على الـ chef) والـ behavior (بـ `Object.create` عشان `Chef.prototype` يورث من `Employee.prototype`). استبدال `Chef.prototype` بيمسح الـ `constructor` فبنرجعه non-enumerable. ده بالظبط اللي `class Chef extends Employee` بيعمله لك.",
          "Two links must be wired: state (via `Employee.call(this, ...)` so `name` is an own property of the chef) and behaviour (via `Object.create` so `Chef.prototype` inherits from `Employee.prototype`). Replacing `Chef.prototype` loses `constructor`, so we restore it as non-enumerable. This is exactly what `class Chef extends Employee` does for you.",
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ prototype chain وإزاي الـ property lookup بيشتغل.', 'Explain the prototype chain and how property lookup works.'),
        a: t(
          "كل object عنده `[\u200B[Prototype]]` بيشاور على object تاني أو `null`. لما تقرأ property، الـ engine يدور في الـ own properties، ولو ملقاش يطلع للـ prototype، وهكذا لحد `null` فيرجع `undefined`. الكتابة بتعمل own property (shadowing) إلا لو فيه setter أو الـ property non-writable. الـ methods بتتنادى بـ `this` = الـ object الأصلي مش الـ prototype. الـ engines زي V8 بتعمل cache للـ lookups دي بالـ inline caches، فتغيير الـ prototypes وقت التشغيل بيضر الـ performance.",
          "Every object has a `[\u200B[Prototype]]` pointing to another object or `null`. On a property read the engine checks own properties, then moves to the prototype, and so on until `null`, where it returns `undefined`. Writes create own properties (shadowing) unless there is a setter or the property is non-writable. Methods are called with `this` set to the original receiver, not the prototype. Engines like V8 cache these lookups with inline caches, so mutating prototypes at runtime hurts performance.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [
          t('إيه الفرق بين `__proto__` و `prototype`؟', 'What is the difference between `__proto__` and `prototype`?'),
          t('إزاي تعمل object من غير prototype وليه؟', 'How do you create an object with no prototype, and why?'),
        ],
        mistakes: [
          t('إنك تقول إن الـ properties بتتنسخ من الـ parent للـ child', 'Saying properties are copied from parent to child'),
          t('الخلط بين `F.prototype` والـ `[\u200B[Prototype]]` بتاع `F`', 'Confusing `F.prototype` with `F`\'s own `[\u200B[Prototype]]`'),
        ],
      },
      {
        q: t('`new` بيعمل إيه بالظبط؟ اكتبه.', 'What exactly does `new` do? Implement it.'),
        a: t(
          "أربع خطوات: يعمل object فاضي، يربط `[\u200B[Prototype]]` بتاعه بـ `Ctor.prototype`، ينادي `Ctor` بـ `this` = الـ object ده، ويرجع الـ object إلا لو الـ constructor رجع object/function صراحةً. التنفيذ: `Object.create(Ctor.prototype)` ثم `Ctor.apply(obj, args)` ثم check على نوع النتيجة.",
          "Four steps: create an empty object, link its `[\u200B[Prototype]]` to `Ctor.prototype`, call `Ctor` with `this` bound to it, and return it unless the constructor explicitly returns an object/function. Implementation: `Object.create(Ctor.prototype)`, then `Ctor.apply(obj, args)`, then check the result type.",
        ),
        level: 'mid',
        kind: 'coding',
        followUps: [t('إيه اللي بيحصل لو عملت `new` على arrow function؟', 'What happens if you call `new` on an arrow function?')],
        mistakes: [t('نسيان حالة إن الـ constructor يرجع object', 'Forgetting the case where the constructor returns an object')],
      },
      {
        q: t('يعني إيه prototype pollution وإزاي تتحمى منها؟', 'What is prototype pollution and how do you defend against it?'),
        a: t(
          "هجوم بيستغل كود بيعمل deep merge أو set بـ keys جاية من الـ user، فـ key زي `__proto__` أو `constructor.prototype` بيخلي الكتابة توصل لـ `Object.prototype`، وساعتها **كل** objects التطبيق بتورث القيمة الملوثة (مثلًا `isAdmin: true`). الحماية: ارفض الـ keys دي في الـ merge، استخدم `Map` أو `Object.create(null)` للـ dictionaries، استخدم `Object.hasOwn` في الـ checks، وممكن `Object.freeze(Object.prototype)`.",
          "An attack that abuses code doing deep merges or path-based sets with user-controlled keys: a key like `__proto__` or `constructor.prototype` makes the write land on `Object.prototype`, so **every** object in the app inherits the polluted value (e.g. `isAdmin: true`). Defences: reject those keys in merges, use `Map` or `Object.create(null)` for dictionaries, check with `Object.hasOwn`, and optionally `Object.freeze(Object.prototype)`.",
        ),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('ليه `JSON.parse` لوحده مش بيلوث، لكن الـ merge بعده بيلوث؟', 'Why does `JSON.parse` alone not pollute, while a merge afterwards does?')],
        mistakes: [t('إنك تفتكر إن المشكلة في الـ frontend بس — دي خطيرة جدًا في Node', 'Assuming it is a frontend-only issue — it is very dangerous in Node')],
      },
    ],
    related: ['js-advanced-this', 'js-advanced-classes', 'js-basics-objects', 'js-advanced-memory', 'security'],
    realWorld: [
      t('كل الـ built-ins (Array، Map، Promise، HTMLElement) شغالين بالـ prototypes — `document.body` بيورث من `HTMLBodyElement.prototype` لحد `EventTarget.prototype`.', 'All built-ins (Array, Map, Promise, HTMLElement) run on prototypes — `document.body` inherits from `HTMLBodyElement.prototype` up to `EventTarget.prototype`.'),
      t('الـ polyfills بتضيف methods ناقصة على الـ prototypes بتاعة الـ built-ins في المتصفحات القديمة.', 'Polyfills add missing methods to built-in prototypes in older browsers.'),
      t('ثغرات prototype pollution في libraries مشهورة للـ merge، وده موضوع security حقيقي في Node APIs.', 'Prototype-pollution vulnerabilities in popular merge libraries are a real security concern for Node APIs.'),
      t('الـ debugging في DevTools: الـ `[\u200B[Prototype]]` اللي بتشوفه لما تفتح أي object.', 'Debugging in DevTools: the `[\u200B[Prototype]]` entry you see when expanding any object.'),
    ],
  },
];
export default lessons;
