import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ───────────────────────────── 6. Arrays ─────────────────────────────
  {
    id: 'js-basics-arrays',
    title: t('الـ Arrays وأهم الـ Methods بتاعتها', 'Arrays and Their Essential Methods'),
    summary: t(
      'إزاي تخزن قوايم من الداتا وتتعامل معاها: الـ indexing، الفرق بين الـ mutating والـ non-mutating methods، و map/filter/reduce/sort والـ methods الجديدة في ES2023.',
      'How to store and work with ordered lists of data: indexing, mutating vs non-mutating methods, map/filter/reduce/sort, and the ES2023 copying methods.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    prerequisites: ['js-basics-variables-types', 'js-basics-loops', 'js-basics-functions'],
    objectives: [
      t('تفهم الـ array كـ object مرتب بـ indexes وإزاي `length` بيشتغل', 'Understand an array as an index-ordered object and how `length` behaves'),
      t('تفرق بين الـ methods اللي بتعدل الـ array الأصلي (mutating) واللي بترجع array جديد', 'Distinguish methods that mutate the original array from those that return a new one'),
      t('تستخدم map و filter و reduce و find و some و every صح وتختار المناسب', 'Use map, filter, reduce, find, some and every correctly and pick the right one'),
      t('تعمل sort صح بـ comparator وتتجنب فخ الـ sort الافتراضي', 'Sort correctly with a comparator and avoid the default lexicographic sort trap'),
      t('تستخدم toSorted / toReversed / toSpliced / with و at و Array.from', 'Use toSorted / toReversed / toSpliced / with, at, and Array.from'),
    ],
    sections: [
      sec('what', t('يعني إيه Array؟', 'What is an array?'), [
        p(
          "بص، الـ array ببساطة هو **قايمة مرتبة** من القيم. كل قيمة ليها رقم اسمه `index` بيبدأ من `0`. تخيل طابور البنك: أول واحد في الطابور رقمه 0، اللي وراه 1، وهكذا. في JavaScript الـ array ممكن يشيل أي نوع: أرقام، strings، objects، وحتى arrays تانية، وممكن تخلطهم مع بعض (بس ده عادة مش فكرة كويسة).",
          "An array is an **ordered list** of values. Each value has a numeric position called an `index`, starting at `0`. Think of a bank queue: the first person is at position 0, the next at 1, and so on. A JavaScript array can hold any type: numbers, strings, objects, even other arrays, and you can mix them (though that is usually a bad idea).",
        ),
        p(
          "من جوه، الـ array في JavaScript هو **object** عادي (`typeof [] === 'object'`) الـ keys بتاعته هي الـ indexes كـ strings (`'0'`, `'1'`...) ومعاه property سحرية اسمها `length`. عشان كده بنستخدم `Array.isArray(x)` عشان نعرف هو array ولا لأ. الـ engines زي V8 بتعمل optimization جامد لو الـ array كله نوع واحد ومفيهوش فراغات (holes)، فالـ array \"المتجانس\" أسرع.",
          "Internally a JavaScript array is a regular **object** (`typeof [] === 'object'`) whose keys are the indexes as strings (`'0'`, `'1'`...) plus a special `length` property. That is why we use `Array.isArray(x)` to detect arrays. Engines such as V8 heavily optimize arrays that hold a single element kind and have no holes, so homogeneous, dense arrays are faster.",
        ),
        code('javascript', `
          const orders = ['koshary', 'falafel', 'foul'];
          console.log(orders[0]);          // first element
          console.log(orders.length);      // number of elements
          console.log(orders[orders.length - 1]); // last element (classic way)
          console.log(orders.at(-1));      // last element (modern way)
          console.log(orders[10]);         // out of range -> undefined, no error
          console.log(typeof orders, Array.isArray(orders));
        `, {
          notes: [
            [2, 'الـ index بيبدأ من صفر، فأول عنصر هو `[0]`.', 'Indexes are zero-based, so the first element is `[0]`.'],
            [4, 'آخر index دايمًا `length - 1`، ودي أشهر سبب للـ off-by-one bugs.', 'The last index is always `length - 1`, the classic source of off-by-one bugs.'],
            [5, '`at()` بيقبل أرقام سالبة: `-1` يعني آخر عنصر.', '`at()` accepts negative numbers: `-1` means the last element.'],
            [6, 'الوصول لـ index مش موجود مش بيرمي error، بيرجع `undefined`.', 'Reading a missing index does not throw; it returns `undefined`.'],
          ],
          output: `
            koshary
            3
            foul
            foul
            undefined
            object true
          `,
        }),
        version('الـ `at()` موجودة من ES2022 ومدعومة في كل المتصفحات الحديثة و Node 16.6+.', '`at()` is ES2022 and is supported in all modern browsers and Node 16.6+.'),
        h('الـ length مش read-only', '`length` is writable'),
        code('javascript', `
          const a = [1, 2, 3, 4, 5];
          a.length = 2;
          console.log(a);
          const b = [];
          b[5] = 'x';
          console.log(b.length, b);
        `, {
          notes: [
            [2, 'لو صغرت الـ `length` العناصر الزيادة بتتمسح فعلًا.', 'Shrinking `length` actually deletes the trailing elements.'],
            [5, 'الكتابة في index بعيد بتعمل "holes" (فراغات) وبتكبر الـ `length`.', 'Writing to a far index creates "holes" and grows `length`.'],
          ],
          output: `
            [ 1, 2 ]
            6 [ <5 empty items>, 'x' ]
          `,
        }),
        warn(
          "خلي بالك من الـ holes (sparse arrays): بعض الـ methods زي `forEach` و `map` بتتخطاها، و `for...of` بيرجعها `undefined`. تجنبها خالص.",
          "Beware of holes (sparse arrays): some methods like `forEach` and `map` skip them, while `for...of` yields `undefined`. Avoid creating them.",
        ),
      ]),
      sec('mutating-vs-non-mutating', t('Mutating ولا Non-mutating؟ أهم تقسيمة', 'Mutating vs non-mutating: the key split'), [
        p(
          "أهم سؤال تسأله لأي array method: **هل بتغير الـ array الأصلي ولا بترجع واحد جديد؟** زي ما شفنا في [[js-basics-variables-types]]، الـ arrays بتتنقل by reference، يعني لو function غيرت array جالها، التغيير بيبان عند كل اللي ماسك نفس الـ reference. ده سبب bugs كتير جدًا، وفي [[react]] تحديدًا الـ state لازم يتحدث بشكل immutable وإلا الـ UI مش هيعمل re-render.",
          "The most important question about any array method: **does it change the original array or return a new one?** As we saw in [[js-basics-variables-types]], arrays are passed by reference, so if a function mutates an array it received, everyone holding that reference sees the change. This causes many bugs, and in [[react]] especially, state must be updated immutably or the UI will not re-render.",
        ),
        table(
          [t('النوع', 'Kind'), t('الـ Methods', 'Methods'), t('بترجع إيه', 'Returns')],
          [t('Mutating (بتعدل الأصل)', 'Mutating (changes original)'), '`push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`, `copyWithin`', t('حاجات مختلفة: length جديد، العنصر المشال، أو نفس الـ array', 'Varies: new length, removed element(s), or the same array')],
          [t('Non-mutating (نسخة جديدة)', 'Non-mutating (new array)'), '`slice`, `concat`, `map`, `filter`, `flat`, `flatMap`, `toSorted`, `toReversed`, `toSpliced`, `with`', t('array جديد', 'A new array')],
          [t('Read-only (بتدور/بتحسب)', 'Read-only (search/compute)'), '`indexOf`, `includes`, `find`, `findIndex`, `findLast`, `some`, `every`, `reduce`, `join`, `at`', t('قيمة واحدة (عنصر، index، boolean، أو نتيجة)', 'A single value (element, index, boolean, or result)')],
        ),
        h('الإضافة والحذف من الأطراف', 'Adding and removing at the ends'),
        code('javascript', `
          const queue = ['Ahmed', 'Mona'];
          const newLen = queue.push('Omar');     // add to end
          console.log(newLen, queue);
          const last = queue.pop();               // remove from end
          console.log(last, queue);
          queue.unshift('Sara');                  // add to start
          const first = queue.shift();            // remove from start
          console.log(first, queue);
        `, {
          notes: [
            [2, '`push` بيرجع الـ length الجديد مش الـ array، غلطة شائعة إنك تعمل `arr = arr.push(x)`.', '`push` returns the new length, not the array; `arr = arr.push(x)` is a common mistake.'],
            [6, '`unshift` و `shift` بيحركوا كل العناصر index، فهما O(n) على عكس `push`/`pop` اللي O(1).', '`unshift` and `shift` reindex every element, so they are O(n), unlike `push`/`pop` which are O(1).'],
          ],
          output: `
            3 [ 'Ahmed', 'Mona', 'Omar' ]
            Omar [ 'Ahmed', 'Mona' ]
            Sara [ 'Ahmed', 'Mona' ]
          `,
        }),
        h('slice مقابل splice', 'slice vs splice'),
        p(
          "الاتنين أساميهم شبه بعض بس مختلفين تمامًا: `slice(start, end)` بتاخد **نسخة** من جزء (الـ `end` مش داخل) ومش بتلمس الأصل. `splice(start, deleteCount, ...items)` بتشيل و/أو تحط عناصر **جوه الأصل** وبترجع العناصر اللي اتشالت.",
          "The names are similar but they are completely different: `slice(start, end)` returns a **copy** of a portion (`end` is exclusive) without touching the original. `splice(start, deleteCount, ...items)` removes and/or inserts elements **in place** and returns the removed elements.",
        ),
        code('javascript', `
          const menu = ['tea', 'coffee', 'juice', 'water'];
          const part = menu.slice(1, 3);
          console.log(part, menu);

          const removed = menu.splice(1, 2, 'sahlab');
          console.log(removed, menu);
        `, {
          notes: [
            [2, 'من index 1 لحد قبل 3، والأصل زي ما هو.', 'From index 1 up to (not including) 3; original untouched.'],
            [5, 'شيل عنصرين من index 1 وحط مكانهم `sahlab`. الأصل اتغير.', 'Remove two elements at index 1 and insert `sahlab`. The original changed.'],
          ],
          output: `
            [ 'coffee', 'juice' ] [ 'tea', 'coffee', 'juice', 'water' ]
            [ 'coffee', 'juice' ] [ 'tea', 'sahlab', 'water' ]
          `,
        }),
        h('الـ Copying methods الجديدة', 'The new copying methods'),
        version(
          'ES2023 ضافت `toSorted()` و `toReversed()` و `toSpliced()` و `with(index, value)`. مدعومة في Chrome 110+، Firefox 115+، Safari 16+، Node 20+.',
          'ES2023 added `toSorted()`, `toReversed()`, `toSpliced()` and `with(index, value)`. Supported in Chrome 110+, Firefox 115+, Safari 16+, Node 20+.',
        ),
        code('javascript', `
          const scores = [40, 100, 7];
          const sorted = scores.toSorted((a, b) => a - b);
          const reversed = scores.toReversed();
          const spliced = scores.toSpliced(0, 1);
          const replaced = scores.with(1, 99);
          console.log(scores);
          console.log(sorted, reversed, spliced, replaced);
        `, {
          notes: [
            [2, 'نفس `sort` بس بترجع نسخة جديدة والأصل ما يتغيرش.', 'Same as `sort` but returns a new copy; the original is unchanged.'],
            [5, '`with` بديل immutable لـ `arr[1] = 99`.', '`with` is the immutable equivalent of `arr[1] = 99`.'],
          ],
          output: `
            [ 40, 100, 7 ]
            [ 7, 40, 100 ] [ 7, 100, 40 ] [ 100, 7 ] [ 40, 99, 7 ]
          `,
        }),
        mistake(
          "إنك تعمل `const sorted = arr.sort()` وتفتكر إن `arr` ما اتغيرش. `sort` بيرتب **في نفس المكان** وبيرجع نفس الـ reference، فـ `sorted === arr`. استخدم `toSorted()` أو `[...arr].sort()`.",
          "Writing `const sorted = arr.sort()` and assuming `arr` is unchanged. `sort` sorts **in place** and returns the same reference, so `sorted === arr`. Use `toSorted()` or `[...arr].sort()`.",
        ),
      ]),
      sec('search', t('البحث في الـ Array', 'Searching an array'), [
        p(
          "عندك عيلة كاملة من methods للبحث، والاختيار بيعتمد على إنت عايز إيه: **القيمة نفسها؟ مكانها؟ ولا بس موجودة ولا لأ؟**",
          "There is a whole family of search methods; pick based on what you need: **the value itself, its position, or just whether it exists?**",
        ),
        code('javascript', `
          const users = [
            { id: 1, name: 'Ali', active: false },
            { id: 2, name: 'Nour', active: true },
            { id: 3, name: 'Hany', active: true },
          ];
          console.log([1, 2, NaN].indexOf(NaN), [1, 2, NaN].includes(NaN));
          console.log(users.find(u => u.active).name);
          console.log(users.findIndex(u => u.id === 3));
          console.log(users.findLast(u => u.active).name);
          console.log(users.find(u => u.id === 99));
          console.log(users.some(u => !u.active), users.every(u => u.active));
        `, {
          notes: [
            [6, '`indexOf` بيستخدم strict equality فمش بيلاقي `NaN`، لكن `includes` بيستخدم SameValueZero فبيلاقيه.', '`indexOf` uses strict equality so it cannot find `NaN`; `includes` uses SameValueZero and can.'],
            [7, '`find` بيرجع **أول** عنصر مطابق ويقف فورًا (short-circuit).', '`find` returns the **first** matching element and stops immediately (short-circuit).'],
            [9, '`findLast` (ES2023) بيدور من الآخر.', '`findLast` (ES2023) searches from the end.'],
            [10, 'لو مفيش تطابق: `find` بيرجع `undefined` و `findIndex` بيرجع `-1`.', 'When nothing matches: `find` returns `undefined`, `findIndex` returns `-1`.'],
            [11, '`some` = فيه واحد على الأقل؟ `every` = كلهم؟ الاتنين بيقفوا أول ما الإجابة تتحسم.', '`some` = at least one? `every` = all? Both stop as soon as the answer is known.'],
          ],
          output: `
            -1 true
            Nour
            2
            Hany
            undefined
            true false
          `,
        }),
        table(
          [t('عايز', 'You want'), t('استخدم', 'Use'), t('بيرجع لو مش موجود', 'Returns when absent')],
          [t('هل القيمة البسيطة موجودة؟', 'Is a primitive present?'), '`includes(v)`', '`false`'],
          [t('مكان قيمة بسيطة', 'Position of a primitive'), '`indexOf(v)`', '`-1`'],
          [t('أول object بيحقق شرط', 'First object matching a condition'), '`find(fn)`', '`undefined`'],
          [t('مكان أول عنصر بيحقق شرط', 'Index of first match'), '`findIndex(fn)`', '`-1`'],
          [t('آخر عنصر بيحقق شرط', 'Last match'), '`findLast(fn)` / `findLastIndex(fn)`', '`undefined` / `-1`'],
          [t('فيه واحد على الأقل؟', 'Does any match?'), '`some(fn)`', '`false`'],
          [t('كلهم بيحققوا؟', 'Do all match?'), '`every(fn)`', t('`true` لو الـ array فاضي!', '`true` for an empty array!')],
        ),
        warn(
          "`[].every(fn)` بترجع `true` دايمًا (vacuous truth). لو بتعمل validation زي \"كل الـ items متاحة\" اتأكد الأول إن الـ array مش فاضي.",
          "`[].every(fn)` always returns `true` (vacuous truth). If you validate something like \"all items are in stock\", check the array is non-empty first.",
        ),
      ]),
      sec('transform', t('map و filter و reduce: قلب الشغل', 'map, filter and reduce: the workhorses'), [
        p(
          "التلاتة دول بياخدوا **callback function** (افتكر إن الـ functions first-class من [[js-basics-functions]]) وبيندهوها على كل عنصر بالـ arguments `(element, index, array)`. الفرق في اللي بيرجع:",
          "These three take a **callback function** (recall that functions are first-class from [[js-basics-functions]]) and call it for each element with `(element, index, array)`. They differ in what they produce:",
        ),
        ul(
          ['`map`: بيحول كل عنصر لعنصر جديد. الناتج **نفس الطول** دايمًا.', '`map`: transforms each element into a new one. The result always has **the same length**.'],
          ['`filter`: بيحتفظ بالعناصر اللي الـ callback رجع لها truthy. الناتج **أقصر أو مساوي**.', '`filter`: keeps elements for which the callback returns truthy. The result is **shorter or equal**.'],
          ['`reduce`: بيلم الـ array كله في **قيمة واحدة** (رقم، object، array...) باستخدام accumulator.', '`reduce`: folds the whole array into **a single value** (number, object, array...) using an accumulator.'],
        ),
        diagram(`
          flowchart LR
            A["[1, 2, 3, 4]"] -->|"map: x times 10"| B["[10, 20, 30, 40]"]
            A -->|"filter: keep even"| C["[2, 4]"]
            A -->|"reduce: acc + x, start 0"| D["10"]
        `, t('نفس الـ input، تلات أشكال مختلفة للـ output', 'Same input, three different output shapes')),
        h('إزاي reduce بيشتغل خطوة بخطوة', 'How reduce works step by step'),
        code('javascript', `
          const cart = [
            { item: 'pizza', price: 120, qty: 2 },
            { item: 'cola', price: 20, qty: 3 },
          ];
          const total = cart.reduce((acc, line) => {
            console.log('acc =', acc, '| line =', line.item);
            return acc + line.price * line.qty;
          }, 0);
          console.log('total =', total);
        `, {
          notes: [
            [5, '`acc` هو الـ accumulator، وأول قيمة ليه هي الـ argument التاني (`0`).', '`acc` is the accumulator; its first value is the second argument (`0`).'],
            [7, 'اللي بترجعه من الـ callback بيبقى `acc` في اللفة الجاية. لو نسيت `return` هيبقى `undefined`.', 'Whatever you return becomes `acc` for the next iteration. Forget `return` and it becomes `undefined`.'],
          ],
          output: `
            acc = 0 | line = pizza
            acc = 240 | line = cola
            total = 300
          `,
        }),
        mistake(
          "إنك تنده `reduce` من غير initial value على array ممكن يكون فاضي. `[].reduce((a, b) => a + b)` بترمي `TypeError: Reduce of empty array with no initial value`. حط initial value دايمًا.",
          "Calling `reduce` without an initial value on a possibly-empty array. `[].reduce((a, b) => a + b)` throws `TypeError: Reduce of empty array with no initial value`. Always pass an initial value.",
        ),
        h('Chaining: تركيب الـ methods', 'Chaining methods'),
        p(
          "عشان `map` و `filter` بيرجعوا arrays، تقدر تركبهم ورا بعض زي pipeline. اقرا الـ chain من فوق لتحت كأنها خطوات وصفة.",
          "Because `map` and `filter` return arrays, you can chain them into a pipeline. Read the chain top to bottom like recipe steps.",
        ),
        code('javascript', `
          const orders = [
            { id: 1, customer: 'Ali', total: 250, status: 'delivered' },
            { id: 2, customer: 'Mona', total: 90, status: 'cancelled' },
            { id: 3, customer: 'Ali', total: 400, status: 'delivered' },
            { id: 4, customer: 'Omar', total: 150, status: 'delivered' },
          ];
          const revenueByCustomer = orders
            .filter(o => o.status === 'delivered')
            .reduce((acc, o) => {
              acc[o.customer] = (acc[o.customer] ?? 0) + o.total;
              return acc;
            }, {});
          console.log(revenueByCustomer);

          const topIds = orders
            .filter(o => o.total > 100)
            .toSorted((a, b) => b.total - a.total)
            .map(o => o.id);
          console.log(topIds);
        `, {
          notes: [
            [8, 'الأول نشيل الطلبات الملغية.', 'First drop cancelled orders.'],
            [9, '`reduce` بيبني object (group-by يدوي). الـ `??` شرحه في [[js-basics-modern-syntax]].', '`reduce` builds an object (manual group-by). `??` is covered in [[js-basics-modern-syntax]].'],
            [17, 'ترتيب تنازلي: `b - a`.', 'Descending order: `b - a`.'],
          ],
          output: `
            { Ali: 650, Omar: 150 }
            [ 3, 1, 4 ]
          `,
        }),
        tip(
          "كل خطوة في الـ chain بتعمل array جديد وبتلف على البيانات من الأول. ده تمام لآلاف العناصر، بس لو عندك ملايين في hot path ممكن `reduce` واحد أو `for...of` يبقى أوفر.",
          "Each step in a chain creates a new array and iterates again. That is fine for thousands of items, but for millions in a hot path a single `reduce` or `for...of` may be cheaper.",
        ),
      ]),
      sec('sort', t('الـ sort صح: فخ الترتيب الافتراضي', 'Sorting correctly: the default-sort trap'), [
        p(
          "من غير comparator، `sort` بيحول كل العناصر لـ strings ويرتبها حسب UTF-16 code units. يعني `10` بييجي قبل `9` لأن `'1' < '9'`. الـ comparator بياخد `(a, b)` ولازم يرجع: **رقم سالب** لو `a` قبل `b`، **موجب** لو `a` بعد `b`، **صفر** لو متساويين. من ES2019 الـ sort بقى **stable** رسميًا: العناصر المتساوية بتفضل بترتيبها الأصلي.",
          "Without a comparator, `sort` converts elements to strings and orders them by UTF-16 code units. So `10` comes before `9` because `'1' < '9'`. The comparator takes `(a, b)` and must return: a **negative number** if `a` goes first, **positive** if `b` goes first, **zero** if equal. Since ES2019, sort is guaranteed **stable**: equal elements keep their original order.",
        ),
        code('javascript', `
          console.log([10, 9, 1, 100].toSorted());
          console.log([10, 9, 1, 100].toSorted((a, b) => a - b));

          const products = [
            { name: 'Mango', price: 30 },
            { name: 'apple', price: 15 },
            { name: 'Banana', price: 15 },
          ];
          const byPriceThenName = products.toSorted(
            (a, b) => a.price - b.price || a.name.localeCompare(b.name)
          );
          console.log(byPriceThenName.map(p => p.name));
        `, {
          notes: [
            [1, 'ترتيب string: النتيجة غلط للأرقام.', 'String ordering: wrong for numbers.'],
            [2, '`a - b` تصاعدي، `b - a` تنازلي.', '`a - b` is ascending, `b - a` descending.'],
            [10, 'لو السعر متساوي (`0` falsy) بنرجع لمقارنة الاسم. `localeCompare` بيتعامل مع الـ case واللغات صح.', 'If prices tie (`0` is falsy) fall back to the name. `localeCompare` handles case and locales properly.'],
          ],
          output: `
            [ 1, 10, 100, 9 ]
            [ 1, 9, 10, 100 ]
            [ 'apple', 'Banana', 'Mango' ]
          `,
        }),
        mistake(
          "comparator بيرجع boolean زي `(a, b) => a > b`. الـ `true`/`false` بيتحولوا لـ `1`/`0` وعمر ما هيرجع سالب، فالترتيب بيبقى غلط حسب الـ engine. لازم ترجع رقم.",
          "A comparator returning a boolean like `(a, b) => a > b`. `true`/`false` coerce to `1`/`0`, never negative, so ordering is wrong depending on the engine. Always return a number.",
        ),
      ]),
      sec('more-tools', t('أدوات تانية مهمة: flat و flatMap و Array.from', 'More essential tools: flat, flatMap, Array.from'), [
        code('javascript', `
          const nested = [1, [2, [3, [4]]]];
          console.log(nested.flat());
          console.log(nested.flat(Infinity));

          const sentences = ['hello world', 'good morning'];
          console.log(sentences.flatMap(s => s.split(' ')));

          console.log(Array.from({ length: 5 }, (_, i) => i * 2));
          console.log(Array.from('ahlan'));
          console.log(Array.from(new Set([1, 1, 2, 3, 3])));
          console.log([1, 2, 3].concat([4], 5));
          console.log(['a', 'b', 'c'].join(' - '));
        `, {
          notes: [
            [2, '`flat()` الافتراضي بيفك مستوى واحد بس.', '`flat()` flattens one level by default.'],
            [6, '`flatMap` = `map` بعدها `flat(1)` بس أكفأ. مفيد لما كل عنصر يطلع 0 أو أكتر من عنصر.', '`flatMap` = `map` then `flat(1)`, but more efficient. Useful when each element yields zero or more items.'],
            [8, '`Array.from` بياخد أي iterable أو array-like، والـ argument التاني map function. طريقة نضيفة تعمل range.', '`Array.from` takes any iterable or array-like; the second argument is a map function. A clean way to build a range.'],
            [10, 'إزالة التكرار بالـ `Set`.', 'Deduplicating via `Set`.'],
          ],
          output: `
            [ 1, 2, [ 3, [ 4 ] ] ]
            [ 1, 2, 3, 4 ]
            [ 'hello', 'world', 'good', 'morning' ]
            [ 0, 2, 4, 6, 8 ]
            [ 'a', 'h', 'l', 'a', 'n' ]
            [ 1, 2, 3 ]
            [ 1, 2, 3, 4, 5 ]
            a - b - c
          `,
        }),
        info(
          "`Array.from(document.querySelectorAll('li'))` بيحول الـ NodeList لـ array حقيقي عشان تستخدم عليه `map` و `filter`. هتشوف ده في [[browser-dom]].",
          "`Array.from(document.querySelectorAll('li'))` turns a NodeList into a real array so you can `map` and `filter` it. You will see this in [[browser-dom]].",
        ),
        h('forEach مقابل map مقابل for...of', 'forEach vs map vs for...of'),
        table(
          [t('الأداة', 'Tool'), t('بترجع', 'Returns'), t('تقدر تعمل break؟', 'Can break?'), t('تستخدمها إمتى', 'Use when')],
          ['`map`', t('array جديد', 'New array'), t('لأ', 'No'), t('تحويل البيانات لشكل جديد', 'Transforming data into a new shape')],
          ['`forEach`', '`undefined`', t('لأ (إلا بـ throw)', 'No (only via throw)'), t('side effects بسيطة زي log', 'Simple side effects like logging')],
          ['`for...of`', '—', t('أيوه، و `await` جواها بيشتغل صح', 'Yes, and `await` inside works sequentially'), t('منطق معقد، break، أو async بالترتيب', 'Complex logic, early exit, or sequential async')],
          ['`reduce`', t('أي قيمة', 'Any value'), t('لأ', 'No'), t('تجميع لقيمة واحدة أو group-by', 'Aggregating to one value or grouping')],
        ),
        mistake(
          "استخدام `map` عشان side effects بس من غير ما تستخدم الناتج (`arr.map(x => console.log(x))`). ده بيعمل array مالوش لازمة وبيضلل اللي بيقرا الكود. استخدم `forEach` أو `for...of`.",
          "Using `map` only for side effects without using the result (`arr.map(x => console.log(x))`). It allocates a useless array and misleads readers. Use `forEach` or `for...of`.",
        ),
      ]),
      sec('playground', t('جرب بنفسك', 'Try it yourself'), [
        p(
          "عدل الـ pipeline تحت: جرب تغير شرط الـ `filter`، أو تستبدل `toSorted` بـ `sort` وشوف إيه اللي حصل للـ array الأصلي.",
          "Edit the pipeline below: change the `filter` condition, or swap `toSorted` for `sort` and observe what happens to the original array.",
        ),
        playground({
          title: t('Pipeline لطلبات مطعم', 'Restaurant orders pipeline'),
          html: `<p>Open the console output below.</p>`,
          js: `
            const orders = [
              { id: 1, dish: 'koshary', price: 45, spicy: true },
              { id: 2, dish: 'molokhia', price: 80, spicy: false },
              { id: 3, dish: 'hawawshi', price: 60, spicy: true },
              { id: 4, dish: 'feteer', price: 120, spicy: false },
            ];

            const spicyNames = orders.filter(o => o.spicy).map(o => o.dish);
            console.log('spicy:', spicyNames);

            const total = orders.reduce((sum, o) => sum + o.price, 0);
            console.log('total:', total);

            const cheapestFirst = orders.toSorted((a, b) => a.price - b.price);
            console.log('cheapest:', cheapestFirst[0].dish);
            console.log('original first is still:', orders[0].dish);

            console.log('any over 100?', orders.some(o => o.price > 100));
            console.log('last spicy:', orders.findLast(o => o.spicy).dish);
          `,
        }),
      ]),
      sec('best-practices', t('أفضل الممارسات', 'Best practices'), [
        best(
          "فضّل الـ non-mutating methods (`map`, `filter`, `toSorted`, `with`) خصوصًا مع state مشترك أو props. الـ mutation خليها محلية جوه function انت عاملها الـ array بنفسك.",
          "Prefer non-mutating methods (`map`, `filter`, `toSorted`, `with`), especially with shared state or props. Keep mutation local to arrays your own function created.",
        ),
        best(
          "اختار الـ method اللي بتعبر عن نيتك: `some` بدل `filter(...).length > 0`، و `find` بدل `filter(...)[0]`. أوضح وأسرع لأنها بتقف بدري.",
          "Pick the method that expresses intent: `some` instead of `filter(...).length > 0`, `find` instead of `filter(...)[0]`. Clearer, and faster because they short-circuit.",
        ),
        best(
          "حط initial value لـ `reduce` دايمًا، ولو الـ reduce بقى معقد وصعب يتقري، `for...of` عادي جدًا ومش عيب.",
          "Always pass an initial value to `reduce`, and if a reduce becomes hard to read, a plain `for...of` is perfectly fine.",
        ),
        best(
          "اعمل sort للأرقام بـ comparator دايمًا، وللـ strings اللي فيها لغات أو case مختلف استخدم `localeCompare` أو `Intl.Collator`.",
          "Always sort numbers with a comparator, and for strings with mixed case or locales use `localeCompare` or `Intl.Collator`.",
        ),
        mistake(
          "إنك تعدل الـ array وانت بتلف عليه (مثلًا `splice` جوه `forEach`). العناصر بتتزحلق وبتتخطى بعضها. اعمل `filter` لنسخة جديدة بدل كده.",
          "Mutating an array while iterating it (e.g. `splice` inside `forEach`). Elements shift and get skipped. Use `filter` to produce a new array instead.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه ناتج `[1, 5, 10, 25].sort()`؟', 'What does `[1, 5, 10, 25].sort()` return?'),
        options: [t('`[1, 5, 10, 25]`', '`[1, 5, 10, 25]`'), t('`[1, 10, 25, 5]`', '`[1, 10, 25, 5]`'), t('`[25, 10, 5, 1]`', '`[25, 10, 5, 1]`'), t('TypeError', 'TypeError')],
        answer: 1,
        explanation: t('من غير comparator الأرقام بتتحول لـ strings وبتترتب حرف حرف: `"1" < "10" < "25" < "5"`.', 'Without a comparator numbers are compared as strings character by character: `"1" < "10" < "25" < "5"`.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي method من دول **مش** بتعدل الـ array الأصلي؟', 'Which of these does **not** mutate the original array?'),
        options: [t('`splice`', '`splice`'), t('`reverse`', '`reverse`'), t('`toSpliced`', '`toSpliced`'), t('`unshift`', '`unshift`')],
        answer: 2,
        explanation: t('`toSpliced` (ES2023) هي النسخة الـ immutable من `splice` وبترجع array جديد.', '`toSpliced` (ES2023) is the immutable counterpart of `splice` and returns a new array.'),
        difficulty: 'beginner',
      },
      {
        q: t('`[].every(x => x > 10)` بترجع إيه؟', 'What does `[].every(x => x > 10)` return?'),
        options: [t('`false`', '`false`'), t('`true`', '`true`'), t('`undefined`', '`undefined`'), t('بترمي error', 'It throws')],
        answer: 1,
        explanation: t('`every` على array فاضي بترجع `true` لأن مفيش عنصر خالف الشرط (vacuous truth).', '`every` on an empty array returns `true` because no element violates the condition (vacuous truth).'),
        difficulty: 'intermediate',
      },
      {
        q: t('الكود ده بيطبع إيه؟ `const a = [1,2,3]; const b = a.push(4); console.log(b);`', 'What does this print? `const a = [1,2,3]; const b = a.push(4); console.log(b);`'),
        options: [t('`[1, 2, 3, 4]`', '`[1, 2, 3, 4]`'), t('`4`', '`4`'), t('`undefined`', '`undefined`'), t('`3`', '`3`')],
        answer: 1,
        explanation: t('`push` بترجع الـ length الجديد للـ array مش الـ array نفسه.', '`push` returns the new length of the array, not the array itself.'),
        difficulty: 'beginner',
      },
      {
        q: t('عايز تعرف هل فيه user واحد على الأقل admin. أنسب method؟', 'You need to know whether at least one user is an admin. Best method?'),
        options: [t('`filter(...).length > 0`', '`filter(...).length > 0`'), t('`map`', '`map`'), t('`some`', '`some`'), t('`reduce`', '`reduce`')],
        answer: 2,
        explanation: t('`some` بترجع boolean وبتقف أول ما تلاقي تطابق، فهي أوضح وأسرع.', '`some` returns a boolean and stops at the first match, so it is clearer and faster.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('تقرير المبيعات', 'Sales report'),
        difficulty: 'beginner',
        requirements: [
          t('عندك array من `{ product, category, price, qty }`.', 'You have an array of `{ product, category, price, qty }`.'),
          t('اكتب function `topCategories(sales, n)` بترجع أسماء أعلى `n` categories من حيث الإيراد (`price * qty`) مترتبة تنازلي.', 'Write `topCategories(sales, n)` returning the names of the top `n` categories by revenue (`price * qty`), descending.'),
          t('ما تعدلش الـ array الأصلي.', 'Do not mutate the input array.'),
        ],
        hints: [
          t('استخدم `reduce` تبني object فيه إجمالي كل category.', 'Use `reduce` to build an object of totals per category.'),
          t('`Object.entries` بتحول الـ object لـ array من `[key, value]` تقدر ترتبه.', '`Object.entries` turns the object into `[key, value]` pairs you can sort.'),
        ],
        expected: t("`topCategories(sales, 2)` ترجع مثلًا `['drinks', 'food']`.", "`topCategories(sales, 2)` returns e.g. `['drinks', 'food']`."),
        solution: {
          lang: 'javascript',
          code: `function topCategories(sales, n) {
  const totals = sales.reduce((acc, s) => {
    acc[s.category] = (acc[s.category] ?? 0) + s.price * s.qty;
    return acc;
  }, {});
  return Object.entries(totals)
    .toSorted((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([category]) => category);
}

const sales = [
  { product: 'tea', category: 'drinks', price: 10, qty: 30 },
  { product: 'sandwich', category: 'food', price: 25, qty: 8 },
  { product: 'juice', category: 'drinks', price: 20, qty: 5 },
  { product: 'cake', category: 'dessert', price: 40, qty: 2 },
];
console.log(topCategories(sales, 2)); // ['drinks', 'food']`,
        },
        explanation: t(
          'الـ `reduce` بيعمل group-by في لفة واحدة، بعدين `Object.entries` + `toSorted` بيرتب من غير mutation، و `slice` بياخد أول n، و `map` بيطلع الاسم بس.',
          '`reduce` groups in a single pass, then `Object.entries` + `toSorted` sorts without mutation, `slice` takes the first n, and `map` extracts just the name.',
        ),
      },
      {
        title: t('اعمل map بنفسك', 'Implement map yourself'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب `myMap(arr, fn)` بتشتغل زي `Array.prototype.map` وبتبعت `(element, index, array)` للـ callback.', 'Write `myMap(arr, fn)` that behaves like `Array.prototype.map`, passing `(element, index, array)` to the callback.'),
          t('اكتب بعدها `myFilter(arr, fn)` بنفس الفكرة.', 'Then write `myFilter(arr, fn)` the same way.'),
        ],
        hints: [t('ابدأ بـ array فاضي و `for` loop عادي.', 'Start with an empty array and a plain `for` loop.')],
        expected: t('`myMap([1,2,3], x => x * 2)` ترجع `[2, 4, 6]`.', '`myMap([1,2,3], x => x * 2)` returns `[2, 4, 6]`.'),
        solution: {
          lang: 'javascript',
          code: `function myMap(arr, fn) {
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    out.push(fn(arr[i], i, arr));
  }
  return out;
}

function myFilter(arr, fn) {
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    if (fn(arr[i], i, arr)) out.push(arr[i]);
  }
  return out;
}

console.log(myMap([1, 2, 3], x => x * 2));          // [2, 4, 6]
console.log(myFilter([1, 2, 3, 4], x => x % 2 === 0)); // [2, 4]`,
        },
        explanation: t(
          'ده بيوضح إن `map` و `filter` مش سحر: loop بيبني array جديد ومش بيلمس الأصل. هتتعمق أكتر في [[js-advanced-higher-order-functions]].',
          'This shows `map` and `filter` are not magic: a loop that builds a new array without touching the original. You will go deeper in [[js-advanced-higher-order-functions]].',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `slice` و `splice`؟', 'What is the difference between `slice` and `splice`?'),
        a: t(
          '`slice(start, end)` بترجع نسخة shallow من جزء من الـ array ومش بتعدل الأصل، والـ `end` مش داخل. `splice(start, deleteCount, ...items)` بتعدل الأصل: بتشيل وبتضيف عناصر وبترجع array بالعناصر اللي اتشالت. البديل الـ immutable لـ `splice` هو `toSpliced` من ES2023.',
          '`slice(start, end)` returns a shallow copy of a portion and leaves the original intact; `end` is exclusive. `splice(start, deleteCount, ...items)` mutates the original by removing/inserting elements and returns an array of the removed ones. The immutable counterpart is ES2023 `toSpliced`.',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('إمتى تستخدم `splice` في كود حقيقي؟', 'When would you use `splice` in real code?'), t('إيه الـ complexity بتاعة `splice(0, 1)`؟', 'What is the complexity of `splice(0, 1)`?')],
        mistakes: [t('إنك تقول إن الاتنين بيرجعوا نسخة.', 'Saying both return a copy.'), t('نسيان إن `end` في `slice` exclusive.', 'Forgetting `end` in `slice` is exclusive.')],
      },
      {
        q: t('ليه `[10, 9, 1].sort()` بترجع `[1, 10, 9]`؟ وإزاي تصلحها؟', 'Why does `[10, 9, 1].sort()` return `[1, 10, 9]`? How do you fix it?'),
        a: t(
          'الـ comparator الافتراضي بيحول العناصر لـ strings ويقارن بالـ UTF-16 code units، فـ `"10" < "9"`. الحل `sort((a, b) => a - b)`، ويفضل `toSorted` عشان ما تعدلش الأصل. كمان الـ sort بقى stable رسميًا من ES2019.',
          'The default comparator converts elements to strings and compares UTF-16 code units, so `"10" < "9"`. Fix with `sort((a, b) => a - b)`, ideally `toSorted` to avoid mutation. Sort is also guaranteed stable since ES2019.',
        ),
        level: 'junior',
        kind: 'debugging',
        followUps: [t('إزاي ترتب بأكتر من key؟', 'How do you sort by multiple keys?'), t('يعني إيه stable sort وليه مهم؟', 'What is a stable sort and why does it matter?')],
        mistakes: [t('comparator بيرجع boolean.', 'A comparator that returns a boolean.')],
      },
      {
        q: t('امتى تستخدم `reduce` وامتى تتجنبه؟', 'When should you use `reduce` and when should you avoid it?'),
        a: t(
          'استخدمه لما تحول array لقيمة واحدة: مجموع، object مجمع (group-by)، أو lookup map. تجنبه لما يبقى صعب القراية، أو لما فيه method أوضح (`some`, `find`, `Object.groupBy`)، أو لما الـ accumulator بيتنسخ في كل لفة (`{...acc}`) لأن ده بيبقى O(n²). حط initial value دايمًا.',
          'Use it to fold an array into one value: a sum, a grouped object, or a lookup map. Avoid it when it hurts readability, when a clearer method exists (`some`, `find`, `Object.groupBy`), or when you copy the accumulator each step (`{...acc}`), which becomes O(n^2). Always pass an initial value.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('اكتب group-by بـ reduce.', 'Write a group-by with reduce.')],
        mistakes: [t('نسيان `return acc`.', 'Forgetting `return acc`.')],
      },
    ],
    related: ['js-basics-objects', 'js-basics-destructuring-spread', 'js-advanced-higher-order-functions', 'react'],
    realWorld: [
      t('عرض قايمة منتجات في React بـ `products.map(p => <Card key={p.id} />)`.', 'Rendering product lists in React with `products.map(p => <Card key={p.id} />)`.'),
      t('فلترة وترتيب جدول بيانات في dashboard من غير ما تبوظ الداتا الأصلية (`toSorted`).', 'Filtering and sorting a dashboard data table without corrupting the source data (`toSorted`).'),
      t('حساب إجمالي سلة المشتريات بـ `reduce`.', 'Computing a shopping cart total with `reduce`.'),
      t('تحويل response من API لشكل مناسب للـ UI بـ `map` و `flatMap`.', 'Reshaping an API response for the UI with `map` and `flatMap`.'),
    ],
  },
  // ───────────────────────────── 7. Objects ─────────────────────────────
  {
    id: 'js-basics-objects',
    title: t('الـ Objects', 'Objects'),
    summary: t(
      'إزاي تمثل حاجة ليها خصائص بـ object: الـ literals، الوصول بالـ dot والـ bracket، الـ methods، أدوات `Object.*`، الـ shallow مقابل deep copy، والـ JSON.',
      'How to model things with properties using objects: literals, dot and bracket access, methods, the `Object.*` toolkit, shallow vs deep copies, and JSON.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    prerequisites: ['js-basics-variables-types', 'js-basics-functions'],
    objectives: [
      t('تعمل objects بالـ literal syntax وتستخدم الـ shorthand والـ computed keys', 'Create objects with literal syntax using shorthand and computed keys'),
      t('تعرف إمتى تستخدم dot وإمتى bracket notation', 'Know when to use dot vs bracket notation'),
      t('تلف على الـ properties بـ `Object.keys/values/entries` وترجع تبني object بـ `fromEntries`', 'Iterate properties with `Object.keys/values/entries` and rebuild with `fromEntries`'),
      t('تفهم الفرق بين shallow و deep copy وتستخدم `structuredClone`', 'Understand shallow vs deep copy and use `structuredClone`'),
      t('تحول objects لـ JSON والعكس وتعرف حدود `JSON.stringify`', 'Convert objects to and from JSON and know the limits of `JSON.stringify`'),
    ],
    sections: [
      sec('what', t('يعني إيه Object؟', 'What is an object?'), [
        p(
          "الـ object هو مجموعة **key-value pairs** (properties). لو الـ array زي طابور مرقم، فالـ object زي **بطاقة الرقم القومي**: كل معلومة ليها اسم (الاسم، تاريخ الميلاد، العنوان) مش رقم. الـ keys بتكون strings (أو Symbols)، والـ values أي حاجة: أرقام، strings، arrays، objects تانية، أو functions (ودي اسمها methods).",
          "An object is a collection of **key-value pairs** (properties). If an array is a numbered queue, an object is like an **ID card**: each piece of information has a name (name, birth date, address) rather than a position. Keys are strings (or Symbols); values can be anything: numbers, strings, arrays, other objects, or functions (called methods).",
        ),
        p(
          "تقريبًا كل حاجة في JavaScript مبنية على الـ objects: الـ arrays objects، الـ functions objects، والـ DOM elements objects. وزي ما شفنا في [[js-basics-variables-types]]، المتغير مش بيشيل الـ object نفسه، بيشيل **reference** ليه في الـ heap.",
          "Almost everything in JavaScript builds on objects: arrays are objects, functions are objects, DOM elements are objects. And as we saw in [[js-basics-variables-types]], a variable does not hold the object itself but a **reference** to it in the heap.",
        ),
        code('javascript', `
          const name = 'Mona';
          const field = 'city';
          const user = {
            name,                       // shorthand for name: name
            age: 28,
            'favorite-food': 'koshary', // key with a dash needs quotes
            [field]: 'Alexandria',      // computed key
            [\`is\${'Admin'}\`]: false,     // any expression works
            greet() {                   // method shorthand
              return 'Hi, I am ' + this.name;
            },
          };
          console.log(user);
          console.log(user.greet());
        `, {
          notes: [
            [4, 'الـ shorthand: لو اسم المتغير زي اسم الـ key اكتبه مرة واحدة.', 'Shorthand: when the variable name equals the key, write it once.'],
            [6, 'لو الـ key مش identifier صالح (فيه `-` أو مسافة) لازم quotes.', 'If the key is not a valid identifier (has `-` or spaces) it needs quotes.'],
            [7, 'الـ computed key: القيمة اللي جوه `[]` بتتحسب وبتبقى اسم الـ key.', 'Computed key: the expression inside `[]` is evaluated to become the key.'],
            [9, 'الـ method shorthand، و `this` هنا بيشاور على الـ object اللي اتندهت عليه. التفاصيل في [[js-advanced-this]].', 'Method shorthand; `this` refers to the object the method was called on. Details in [[js-advanced-this]].'],
          ],
          output: `
            {
              name: 'Mona',
              age: 28,
              'favorite-food': 'koshary',
              city: 'Alexandria',
              isAdmin: false,
              greet: [Function: greet]
            }
            Hi, I am Mona
          `,
        }),
      ]),
      sec('access', t('الوصول للـ Properties: dot ولا bracket؟', 'Accessing properties: dot or bracket?'), [
        p(
          "عندك طريقتين: `obj.key` (dot) و `obj['key']` (bracket). الـ dot أنضف وتستخدمها لما تكون عارف اسم الـ key وهو identifier صالح. الـ bracket لازمة لما الـ key **متغير** أو فيه رموز.",
          "You have two forms: `obj.key` (dot) and `obj['key']` (bracket). Dot is cleaner when you know the key and it is a valid identifier. Bracket is required when the key is **dynamic** or contains special characters.",
        ),
        code('javascript', `
          const prices = { tea: 10, coffee: 25, 'hot chocolate': 35 };
          const choice = 'coffee';

          console.log(prices.tea);
          console.log(prices[choice]);
          console.log(prices.choice);
          console.log(prices['hot chocolate']);

          prices.juice = 20;        // add
          prices.tea = 12;          // update
          delete prices.coffee;     // remove
          console.log(prices);

          console.log('tea' in prices, Object.hasOwn(prices, 'coffee'));
          console.log('toString' in prices, Object.hasOwn(prices, 'toString'));
        `, {
          notes: [
            [5, 'الـ bracket بتقرا قيمة المتغير `choice` اللي هي `coffee`.', 'Bracket reads the value of `choice`, which is `coffee`.'],
            [6, 'غلطة شائعة: ده بيدور على key اسمه حرفيًا `choice`، فبيرجع `undefined`.', 'Common bug: this looks for a key literally named `choice`, so it is `undefined`.'],
            [11, '`delete` بيشيل الـ property خالص، مش بس يخليها `undefined`.', '`delete` removes the property entirely, not just sets it to `undefined`.'],
            [14, '`in` بيدور في الـ prototype chain كمان، و `Object.hasOwn` بيبص على الـ object نفسه بس.', '`in` also checks the prototype chain; `Object.hasOwn` checks only the object itself.'],
          ],
          output: `
            10
            25
            undefined
            35
            { tea: 12, 'hot chocolate': 35, juice: 20 }
            true false
            true false
          `,
        }),
        version('`Object.hasOwn` من ES2022 وهي البديل الأأمن لـ `obj.hasOwnProperty(key)`.', '`Object.hasOwn` is ES2022 and is the safer replacement for `obj.hasOwnProperty(key)`.'),
        mistake(
          "إنك تتحقق من وجود key بـ `if (obj.count)`. لو القيمة `0` أو `''` الشرط هيبقى false رغم إن الـ key موجود. استخدم `Object.hasOwn(obj, 'count')` أو `obj.count !== undefined`.",
          "Checking for a key with `if (obj.count)`. If the value is `0` or `''` the check is false even though the key exists. Use `Object.hasOwn(obj, 'count')` or `obj.count !== undefined`.",
        ),
        info(
          "الـ `const` مع object بيمنع إنك **تعيد تعيين** المتغير، لكن مش بيمنع إنك تعدل الـ properties. `const user = {}; user.name = 'Ali'` شغال عادي.",
          "`const` with an object prevents **reassigning** the variable, not mutating its properties. `const user = {}; user.name = 'Ali'` works fine.",
        ),
      ]),
      sec('iterate', t('اللف على الـ Object: keys و values و entries', 'Iterating: keys, values and entries'), [
        p(
          "الـ objects مش iterable، يعني `for...of` مش هيشتغل عليها مباشرة. الحل إنك تحولها لـ array الأول بـ `Object.keys` أو `Object.values` أو `Object.entries`، وبعدين تستخدم كل الـ array methods اللي اتعلمتها في [[js-basics-arrays]]. و `Object.fromEntries` بتعمل العكس.",
          "Plain objects are not iterable, so `for...of` does not work on them directly. Convert them to arrays first with `Object.keys`, `Object.values` or `Object.entries`, then use all the array methods from [[js-basics-arrays]]. `Object.fromEntries` does the reverse.",
        ),
        diagram(`
          flowchart LR
            O["Object { tea: 10, coffee: 25 }"] -->|"Object.entries"| E["[['tea', 10], ['coffee', 25]]"]
            E -->|"map / filter"| E2["[['tea', 11], ['coffee', 27.5]]"]
            E2 -->|"Object.fromEntries"| O2["Object { tea: 11, coffee: 27.5 }"]
        `, t('الـ pattern المشهور: entries ثم array methods ثم fromEntries', 'The classic pattern: entries, then array methods, then fromEntries')),
        code('javascript', `
          const prices = { tea: 10, coffee: 25, juice: 20 };

          console.log(Object.keys(prices));
          console.log(Object.values(prices));
          console.log(Object.entries(prices));

          for (const [item, price] of Object.entries(prices)) {
            console.log(\`\${item}: \${price} EGP\`);
          }

          const withVat = Object.fromEntries(
            Object.entries(prices).map(([k, v]) => [k, v * 1.14])
          );
          console.log(withVat);
        `, {
          notes: [
            [7, 'الـ destructuring `[item, price]` بنشرحه بالتفصيل في [[js-basics-destructuring-spread]].', 'The `[item, price]` destructuring is covered in [[js-basics-destructuring-spread]].'],
            [11, 'حولنا الـ object لـ entries، عدلنا القيم، ورجعناه object تاني من غير ما نلمس الأصل.', 'Convert to entries, transform values, rebuild an object without mutating the original.'],
          ],
          output: `
            [ 'tea', 'coffee', 'juice' ]
            [ 10, 25, 20 ]
            [ [ 'tea', 10 ], [ 'coffee', 25 ], [ 'juice', 20 ] ]
            tea: 10 EGP
            coffee: 25 EGP
            juice: 20 EGP
            {
              tea: 11.399999999999999,
              coffee: 28.499999999999996,
              juice: 22.799999999999997
            }
          `,
        }),
        info(
          "ترتيب الـ keys مضمون: الأول الـ keys اللي شكلها integer بترتيب تصاعدي، بعدين الـ string keys بترتيب الإضافة، بعدين الـ Symbols. عشان كده `{ b: 1, 2: 'x', a: 2, 1: 'y' }` بيتطبع `1, 2, b, a`.",
          "Key order is defined: integer-like keys first in ascending order, then string keys in insertion order, then Symbols. So `{ b: 1, 2: 'x', a: 2, 1: 'y' }` lists `1, 2, b, a`.",
        ),
        warn(
          "`for...in` بيلف على الـ enumerable keys **وكمان الموروثة من الـ prototype**. لو هتستخدمه لازم تفلتر بـ `Object.hasOwn`. في الغالب `Object.keys`/`entries` أأمن.",
          "`for...in` iterates enumerable keys **including inherited ones** from the prototype. If you use it, filter with `Object.hasOwn`. `Object.keys`/`entries` is usually safer.",
        ),
        h('Object.groupBy', 'Object.groupBy'),
        version('`Object.groupBy` من ES2024: Chrome 117+، Firefox 119+، Safari 17.4+، Node 21+.', '`Object.groupBy` is ES2024: Chrome 117+, Firefox 119+, Safari 17.4+, Node 21+.'),
        code('javascript', `
          const orders = [
            { id: 1, status: 'new' },
            { id: 2, status: 'delivered' },
            { id: 3, status: 'new' },
          ];
          const byStatus = Object.groupBy(orders, o => o.status);
          console.log(byStatus.new.map(o => o.id), byStatus.delivered.length);
        `, {
          notes: [[6, 'بديل جاهز للـ group-by اللي كنا بنعمله بـ `reduce`. الناتج object من غير prototype.', 'A built-in replacement for the `reduce` group-by. The result is a null-prototype object.']],
          output: `[ 1, 3 ] 1`,
        }),
      ]),
      sec('copy', t('النسخ: Shallow مقابل Deep', 'Copying: shallow vs deep'), [
        p(
          "لما تعمل `const b = a` انت مش بتنسخ حاجة، انت بتعمل reference تاني لنفس الـ object. عشان تنسخ عندك نوعين: **shallow copy** بتنسخ المستوى الأول بس، والـ objects اللي جوه بتفضل مشتركة. **deep copy** بتنسخ كل حاجة لحد آخر مستوى.",
          "`const b = a` copies nothing; it creates a second reference to the same object. There are two kinds of copies: a **shallow copy** duplicates only the top level, so nested objects remain shared. A **deep copy** duplicates everything down to the last level.",
        ),
        diagram(t(`
          flowchart TB
            subgraph shallow["Shallow copy"]
              A1["original"] --> N1["address object"]
              B1["copy"] --> N1
            end
            subgraph deep["Deep copy"]
              A2["original"] --> N2["address object"]
              B2["copy"] --> N3["address object نسخة جديدة"]
            end
        `, `
          flowchart TB
            subgraph shallow["Shallow copy"]
              A1["original"] --> N1["address object"]
              B1["copy"] --> N1
            end
            subgraph deep["Deep copy"]
              A2["original"] --> N2["address object"]
              B2["copy"] --> N3["new address object"]
            end
        `), t('في الـ shallow copy الـ nested object مشترك', 'In a shallow copy the nested object is shared')),
        code('javascript', `
          const original = { name: 'Ali', address: { city: 'Cairo' }, tags: ['vip'] };

          const ref = original;
          const shallow1 = { ...original };
          const shallow2 = Object.assign({}, original);
          const deep = structuredClone(original);

          shallow1.name = 'Omar';
          shallow1.address.city = 'Giza';
          deep.tags.push('new');

          console.log(ref === original, shallow1 === original);
          console.log(original.name, original.address.city);
          console.log(shallow2.address.city, deep.address.city);
          console.log(original.tags, deep.tags);
        `, {
          notes: [
            [3, 'مفيش نسخ خالص: نفس الـ object.', 'No copy at all: same object.'],
            [4, 'الـ spread بيعمل shallow copy. شرحه في [[js-basics-destructuring-spread]].', 'Spread makes a shallow copy. Covered in [[js-basics-destructuring-spread]].'],
            [6, '`structuredClone` بيعمل deep copy حقيقي، وبيدعم Date و Map و Set والـ circular references.', '`structuredClone` makes a true deep copy and supports Date, Map, Set and circular references.'],
            [9, 'التعديل على `shallow1.address` وصل للأصل لأن الـ `address` مشترك!', 'Changing `shallow1.address` affected the original because `address` is shared!'],
          ],
          output: `
            true false
            Ali Giza
            Giza Cairo
            [ 'vip' ] [ 'vip', 'new' ]
          `,
        }),
        version('`structuredClone` متاح في كل المتصفحات الحديثة (2022+) و Node 17+.', '`structuredClone` is available in all modern browsers (2022+) and Node 17+.'),
        table(
          [t('الطريقة', 'Method'), t('العمق', 'Depth'), t('بيدعم', 'Handles'), t('مش بيدعم', 'Does not handle')],
          ['`{ ...obj }` / `Object.assign`', 'Shallow', t('أي قيمة في المستوى الأول', 'Any top-level value'), t('الـ nested بيفضل مشترك', 'Nested stays shared')],
          ['`JSON.parse(JSON.stringify(obj))`', 'Deep', t('داتا بسيطة (JSON)', 'Plain JSON data'), t('Date بيبقى string، undefined و functions بيتشالوا، Map/Set بيبقوا `{}`، circular بيرمي error', 'Date becomes string, undefined and functions dropped, Map/Set become `{}`, circular throws')],
          ['`structuredClone(obj)`', 'Deep', 'Date, Map, Set, RegExp, ArrayBuffer, circular refs', t('functions، DOM nodes، الـ prototype (class instances بتبقى plain objects)', 'Functions, DOM nodes, prototypes (class instances become plain objects)')],
        ),
      ]),
      sec('freeze-seal', t('freeze و seal: حماية الـ Object', 'freeze and seal: protecting objects'), [
        code('javascript', `
          'use strict';
          const config = Object.freeze({ apiUrl: '/api', retry: { max: 3 } });
          try {
            config.apiUrl = '/v2';
          } catch (e) {
            console.log(e.constructor.name);
          }
          config.retry.max = 10;
          console.log(config.apiUrl, config.retry.max, Object.isFrozen(config));

          const settings = Object.seal({ theme: 'dark' });
          settings.theme = 'light';
          console.log(Reflect.deleteProperty(settings, 'theme'), settings);
        `, {
          notes: [
            [1, 'في الـ strict mode محاولة تعديل object متجمد بترمي `TypeError`؛ من غيره بتفشل بصمت.', 'In strict mode writing to a frozen object throws a `TypeError`; in sloppy mode it fails silently.'],
            [8, '`freeze` **shallow**: الـ nested object لسه قابل للتعديل.', '`freeze` is **shallow**: the nested object is still mutable.'],
            [12, '`seal` بيسمح بتعديل القيم الموجودة بس، مش إضافة أو حذف.', '`seal` allows changing existing values but not adding or deleting.'],
          ],
          output: `
            TypeError
            /api 10 true
            false { theme: 'light' }
          `,
        }),
        table(
          [t('العملية', 'Operation'), 'normal', '`Object.seal`', '`Object.freeze`'],
          [t('تعديل قيمة موجودة', 'Change existing value'), '✓', '✓', '✗'],
          [t('إضافة property', 'Add property'), '✓', '✗', '✗'],
          [t('حذف property', 'Delete property'), '✓', '✗', '✗'],
        ),
      ]),
      sec('json', t('الـ JSON: لغة الكلام مع الـ Server', 'JSON: the language of the wire'), [
        p(
          "الـ JSON هو format نصي مستوحى من الـ object literals، وده اللي بيتبعت بين الـ browser والـ server في أغلب الـ APIs (هتشوفه في [[browser-fetch]] و [[http]]). `JSON.stringify` بيحول قيمة لـ string، و `JSON.parse` بيعمل العكس. الـ JSON أضيق من JavaScript: الـ keys لازم double quotes، ومفيش `undefined` ولا functions ولا comments ولا trailing commas.",
          "JSON is a text format inspired by object literals, and it is what travels between browser and server in most APIs (see [[browser-fetch]] and [[http]]). `JSON.stringify` turns a value into a string; `JSON.parse` does the reverse. JSON is stricter than JavaScript: keys need double quotes, and there is no `undefined`, functions, comments or trailing commas.",
        ),
        code('javascript', `
          const order = {
            id: 7,
            items: ['pizza'],
            note: undefined,
            createdAt: new Date('2025-01-01T10:00:00Z'),
            total() { return 100; },
          };
          const json = JSON.stringify(order);
          console.log(json);
          console.log(JSON.stringify({ a: 1, b: [1, 2] }, null, 2));

          const back = JSON.parse(json);
          console.log(typeof back.createdAt);

          try {
            JSON.parse("{ name: 'Ali' }");
          } catch (e) {
            console.log(e.name);
          }
        `, {
          notes: [
            [4, '`undefined` والـ functions بيتشالوا من الناتج خالص.', '`undefined` values and functions are omitted entirely.'],
            [5, 'الـ Date بيتحول لـ ISO string عن طريق `toJSON()`.', 'The Date becomes an ISO string via its `toJSON()`.'],
            [10, 'الـ argument التالت هو المسافات للـ pretty print.', 'The third argument sets indentation for pretty printing.'],
            [13, 'بعد الـ parse التاريخ بقى string مش Date. لازم تحوله بنفسك.', 'After parsing, the date is a string, not a Date. Convert it yourself.'],
            [16, 'JSON مش بيقبل keys من غير quotes ولا single quotes، فبيرمي `SyntaxError`.', 'JSON rejects unquoted keys and single quotes, so this throws `SyntaxError`.'],
          ],
          output: `
            {"id":7,"items":["pizza"],"createdAt":"2025-01-01T10:00:00.000Z"}
            {
              "a": 1,
              "b": [
                1,
                2
              ]
            }
            string
            SyntaxError
          `,
        }),
        best(
          "لف `JSON.parse` في `try/catch` دايمًا لما الداتا جاية من برا (localStorage، API، user input). أي string بايظ هيوقع التطبيق. شوف [[js-basics-error-handling]].",
          "Always wrap `JSON.parse` in `try/catch` when the data comes from outside (localStorage, an API, user input). Any malformed string will crash your app. See [[js-basics-error-handling]].",
        ),
      ]),
      sec('playground', t('جرب بنفسك', 'Try it yourself'), [
        playground({
          title: t('Shallow مقابل deep copy', 'Shallow vs deep copy'),
          html: `<p>Check the console output below.</p>`,
          js: `
            const restaurant = {
              name: 'Abu Tarek',
              menu: { koshary: 40, rice: 15 },
              open: true,
            };

            const shallow = { ...restaurant };
            const deep = structuredClone(restaurant);

            shallow.menu.koshary = 50;   // try changing deep.menu instead
            console.log('original koshary:', restaurant.menu.koshary);
            console.log('deep koshary:', deep.menu.koshary);

            for (const [dish, price] of Object.entries(restaurant.menu)) {
              console.log(dish, '->', price);
            }

            const json = JSON.stringify(restaurant);
            console.log(json);
            console.log(JSON.parse(json).menu.rice);
          `,
        }),
      ]),
      sec('mistakes-best', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
        mistake(
          "مقارنة objects بـ `===` وتتوقع إنها تقارن المحتوى. `{a: 1} === {a: 1}` بـ `false` لأنهم reference مختلفين. لو محتاج مقارنة محتوى قارن الـ fields اللي تهمك.",
          "Comparing objects with `===` expecting content comparison. `{a: 1} === {a: 1}` is `false` because they are different references. Compare the fields you care about instead.",
        ),
        mistake(
          "استخدام object كـ dictionary لـ keys جاية من الـ user من غير حماية: key زي `__proto__` ممكن يعمل prototype pollution. لـ dictionaries ديناميكية استخدم `Map` أو `Object.create(null)`.",
          "Using a plain object as a dictionary for user-supplied keys without protection: a key like `__proto__` can cause prototype pollution. For dynamic dictionaries use `Map` or `Object.create(null)`.",
        ),
        mistake(
          "الـ deep copy بـ `JSON.parse(JSON.stringify(x))` على داتا فيها Dates أو `undefined`. الـ Date بيرجع string والـ undefined بيختفي. استخدم `structuredClone`.",
          "Deep-copying with `JSON.parse(JSON.stringify(x))` on data containing Dates or `undefined`: Dates come back as strings and undefined disappears. Use `structuredClone`.",
        ),
        best(
          "استخدم dot notation افتراضيًا، والـ bracket بس للـ keys الديناميكية أو اللي فيها رموز.",
          "Default to dot notation; use brackets only for dynamic keys or keys with special characters.",
        ),
        best(
          "متعدلش objects جاتلك كـ arguments. ارجع object جديد بالـ spread (`{ ...user, name }`) عشان الـ caller ما يتفاجئش.",
          "Do not mutate objects received as arguments. Return a new object with spread (`{ ...user, name }`) so the caller is not surprised.",
        ),
        best(
          "استخدم `Object.freeze` للـ constants والـ config اللي مش المفروض تتغير، وخلي في بالك إنه shallow.",
          "Use `Object.freeze` for constants and config that must not change, remembering it is shallow.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`const k = \'age\'; const o = { age: 30 };` إيه قيمة `o.k`؟', '`const k = \'age\'; const o = { age: 30 };` What is `o.k`?'),
        options: [t('`30`', '`30`'), t('`undefined`', '`undefined`'), t('`\'age\'`', '`\'age\'`'), t('ReferenceError', 'ReferenceError')],
        answer: 1,
        explanation: t('الـ dot بتدور على key اسمه حرفيًا `k`. عشان تستخدم قيمة المتغير لازم `o[k]`.', 'Dot notation looks for a key literally named `k`. To use the variable value you need `o[k]`.'),
        difficulty: 'beginner',
      },
      {
        q: t('بعد `const b = { ...a }` وتعديل `b.inner.x = 5`، إيه اللي يحصل لـ `a.inner.x`؟', 'After `const b = { ...a }` and `b.inner.x = 5`, what happens to `a.inner.x`?'),
        options: [t('ما يتغيرش', 'Unchanged'), t('بيبقى `5`', 'Becomes `5`'), t('بيبقى `undefined`', 'Becomes `undefined`'), t('TypeError', 'TypeError')],
        answer: 1,
        explanation: t('الـ spread بيعمل shallow copy، فـ `inner` نفس الـ reference في الاتنين.', 'Spread makes a shallow copy, so `inner` is the same reference in both.'),
        difficulty: 'beginner',
      },
      {
        q: t('`JSON.stringify({ a: undefined, b: 1 })` بترجع إيه؟', 'What does `JSON.stringify({ a: undefined, b: 1 })` return?'),
        options: [t('`{"a":null,"b":1}`', '`{"a":null,"b":1}`'), t('`{"a":undefined,"b":1}`', '`{"a":undefined,"b":1}`'), t('`{"b":1}`', '`{"b":1}`'), t('بترمي error', 'It throws')],
        answer: 2,
        explanation: t('الـ properties اللي قيمتها `undefined` بتتشال خالص من الـ JSON (في الـ arrays بتبقى `null`).', 'Properties with `undefined` values are omitted (inside arrays they become `null`).'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنهي واحدة صح عن `Object.freeze`؟', 'Which statement about `Object.freeze` is true?'),
        options: [t('بيجمد الـ nested objects كمان', 'It freezes nested objects too'), t('بيمنع إعادة تعيين المتغير', 'It prevents reassigning the variable'), t('shallow: الـ nested objects لسه قابلة للتعديل', 'It is shallow: nested objects stay mutable'), t('بيشتغل بس في strict mode', 'It only works in strict mode')],
        answer: 2,
        explanation: t('`freeze` بيأثر على المستوى الأول بس. لو عايز تجميد كامل لازم تعمله recursive.', '`freeze` affects only the top level. Deep freezing requires recursion.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('تحويل أسعار المنيو', 'Transform menu prices'),
        difficulty: 'beginner',
        requirements: [
          t('اكتب `applyDiscount(menu, percent)` بتاخد object `{ dish: price }` وترجع object جديد كل سعر فيه مخصوم منه النسبة ومقرب لأقرب رقم صحيح.', 'Write `applyDiscount(menu, percent)` that takes `{ dish: price }` and returns a new object with each price discounted and rounded to an integer.'),
          t('الأطباق اللي سعرها بعد الخصم أقل من 10 تتشال.', 'Drop dishes whose discounted price is below 10.'),
          t('الـ object الأصلي ما يتغيرش.', 'The original object must not change.'),
        ],
        hints: [t('`Object.entries` ← `map` ← `filter` ← `Object.fromEntries`.', '`Object.entries` -> `map` -> `filter` -> `Object.fromEntries`.')],
        expected: t('`applyDiscount({ koshary: 40, tea: 10 }, 20)` ترجع `{ koshary: 32 }`.', '`applyDiscount({ koshary: 40, tea: 10 }, 20)` returns `{ koshary: 32 }`.'),
        solution: {
          lang: 'javascript',
          code: `function applyDiscount(menu, percent) {
  return Object.fromEntries(
    Object.entries(menu)
      .map(([dish, price]) => [dish, Math.round(price * (1 - percent / 100))])
      .filter(([, price]) => price >= 10)
  );
}

const menu = { koshary: 40, tea: 10, feteer: 120 };
console.log(applyDiscount(menu, 20)); // { koshary: 32, feteer: 96 }
console.log(menu);                    // unchanged`,
        },
        explanation: t(
          'حولنا الـ object لـ entries عشان نستخدم array methods، وبعدين رجعناه object. مفيش mutation في أي خطوة.',
          'We convert to entries to use array methods, then rebuild an object. No step mutates anything.',
        ),
      },
      {
        title: t('deepFreeze', 'deepFreeze'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب `deepFreeze(obj)` بتجمد الـ object وكل الـ objects اللي جواه recursively وترجعه.', 'Write `deepFreeze(obj)` that freezes the object and every nested object recursively, and returns it.'),
        ],
        hints: [t('لف على `Object.values` ولو القيمة object ومش `null` نادي نفس الـ function.', 'Loop over `Object.values`; if a value is a non-null object, recurse.')],
        expected: t('بعد `deepFreeze(cfg)` محاولة `cfg.db.port = 1` ما تغيرش حاجة.', 'After `deepFreeze(cfg)`, `cfg.db.port = 1` changes nothing.'),
        solution: {
          lang: 'javascript',
          code: `function deepFreeze(obj) {
  for (const value of Object.values(obj)) {
    if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }
  return Object.freeze(obj);
}

const cfg = deepFreeze({ db: { host: 'localhost', port: 5432 } });
cfg.db.port = 1;
console.log(cfg.db.port); // 5432`,
        },
        explanation: t(
          'لازم نعدي على كل مستوى لأن `freeze` shallow. شرط `!Object.isFrozen` بيمنع infinite recursion لو فيه circular reference.',
          'We must visit every level because `freeze` is shallow. The `!Object.isFrozen` check prevents infinite recursion on circular references.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين shallow copy و deep copy؟ وإزاي تعمل كل واحد؟', 'What is the difference between a shallow and a deep copy, and how do you make each?'),
        a: t(
          'الـ shallow بتنسخ المستوى الأول بس، فالـ nested objects بتفضل references مشتركة: `{...obj}` أو `Object.assign({}, obj)`. الـ deep بتنسخ كل المستويات: `structuredClone(obj)` هو الطريقة الحديثة وبيدعم Date و Map و Set و circular refs، لكن مش functions ولا class prototypes. `JSON.parse(JSON.stringify())` طريقة قديمة بتبوظ Dates وبتشيل undefined.',
          'A shallow copy duplicates only the top level, so nested objects stay shared: `{...obj}` or `Object.assign({}, obj)`. A deep copy duplicates all levels: `structuredClone(obj)` is the modern way and supports Date, Map, Set and circular references, but not functions or class prototypes. `JSON.parse(JSON.stringify())` is the legacy trick that breaks Dates and drops undefined.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('ليه React محتاجة immutable updates؟', 'Why does React need immutable updates?'), t('إيه اللي يحصل لـ class instance مع `structuredClone`؟', 'What happens to a class instance with `structuredClone`?')],
        mistakes: [t('إنك تفتكر إن الـ spread بيعمل deep copy.', 'Believing spread makes a deep copy.')],
      },
      {
        q: t('`in` مقابل `Object.hasOwn` مقابل `obj.key !== undefined`؟', '`in` vs `Object.hasOwn` vs `obj.key !== undefined`?'),
        a: t(
          '`in` بيرجع true لو الـ key موجود في الـ object أو الـ prototype chain. `Object.hasOwn` بيبص على الـ own properties بس. `obj.key !== undefined` بيفشل لو الـ key موجود بس قيمته `undefined`. للتحقق من own key استخدم `Object.hasOwn`.',
          '`in` is true if the key exists on the object or its prototype chain. `Object.hasOwn` checks own properties only. `obj.key !== undefined` fails when the key exists but holds `undefined`. To test for an own key, use `Object.hasOwn`.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('ليه `Object.hasOwn` أحسن من `obj.hasOwnProperty`؟', 'Why is `Object.hasOwn` better than `obj.hasOwnProperty`?')],
        mistakes: [t('نسيان إن objects معمولة بـ `Object.create(null)` مفيهاش `hasOwnProperty`.', 'Forgetting objects from `Object.create(null)` lack `hasOwnProperty`.')],
      },
      {
        q: t('إيه اللي `JSON.stringify` مش بيقدر يتعامل معاه؟', 'What can `JSON.stringify` not handle?'),
        a: t(
          'الـ functions والـ `undefined` والـ Symbols بتتشال (أو `null` جوه arrays)، الـ `NaN` و `Infinity` بيبقوا `null`، الـ Date بيبقى string، الـ Map و Set بيبقوا `{}`، الـ BigInt بيرمي TypeError، والـ circular references بترمي TypeError. تقدر تتحكم بـ `toJSON` أو replacer function.',
          'Functions, `undefined` and Symbols are dropped (or become `null` inside arrays), `NaN` and `Infinity` become `null`, Dates become strings, Map and Set become `{}`, BigInt throws a TypeError, and circular references throw a TypeError. You can customize via `toJSON` or a replacer function.',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إزاي تعمل serialize لـ Map؟', 'How would you serialize a Map?')],
      },
    ],
    related: ['js-basics-arrays', 'js-basics-destructuring-spread', 'js-advanced-prototypes', 'browser-storage'],
    realWorld: [
      t('تمثيل user أو product أو order جاي من API كـ objects.', 'Representing users, products and orders from an API as objects.'),
      t('تخزين الإعدادات في localStorage بـ `JSON.stringify` واسترجاعها بـ `JSON.parse`.', 'Persisting settings in localStorage with `JSON.stringify` and reading them back with `JSON.parse`.'),
      t('تحديث state في React أو Redux بنسخ immutable.', 'Updating React or Redux state with immutable copies.'),
      t('بناء lookup tables (`{ [id]: item }`) عشان البحث يبقى O(1) بدل `find` على array.', 'Building lookup tables (`{ [id]: item }`) for O(1) access instead of `find` on an array.'),
    ],
  },
  // ─────────────────────── 8. Destructuring, spread & rest ───────────────────────
  {
    id: 'js-basics-destructuring-spread',
    title: t('الـ Destructuring والـ Spread والـ Rest', 'Destructuring, Spread and Rest'),
    summary: t(
      'إزاي تفك قيم من arrays و objects في متغيرات بسطر واحد، وإزاي `...` بتفرد أو بتلم القيم، وإزاي تعمل immutable updates.',
      'How to unpack values from arrays and objects in one line, how `...` spreads or gathers values, and how to perform immutable updates.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['js-basics-arrays', 'js-basics-objects'],
    objectives: [
      t('تعمل destructuring للـ arrays والـ objects مع defaults و renaming و nesting', 'Destructure arrays and objects with defaults, renaming and nesting'),
      t('تستخدم destructuring في parameters الـ functions', 'Use destructuring in function parameters'),
      t('تفرق بين الـ spread (بيفرد) والـ rest (بيلم) رغم إن الاتنين `...`', 'Tell spread (expands) from rest (collects) although both are `...`'),
      t('تعمل immutable updates لـ objects و arrays متداخلة', 'Perform immutable updates on nested objects and arrays'),
    ],
    sections: [
      sec('what-why', t('إيه هو وليه محتاجينه؟', 'What it is and why we need it'), [
        p(
          "الـ destructuring هو syntax بيخليك **تفك** قيم من array أو object وتحطها في متغيرات مرة واحدة. قبل ES2015 كنا بنكتب `const name = user.name; const age = user.age;` سطر لكل property. دلوقتي `const { name, age } = user;`. الفكرة إن الشمال **بيوصف شكل** الداتا اللي على اليمين (pattern matching).",
          "Destructuring is syntax that lets you **unpack** values from an array or object into variables at once. Before ES2015 you wrote `const name = user.name; const age = user.age;`, one line per property. Now it is `const { name, age } = user;`. The left side **describes the shape** of the data on the right (pattern matching).",
        ),
        p(
          "أما الـ `...` فليها وظيفتين حسب مكانها: لو على **يمين** الـ assignment أو في **استدعاء** function بتبقى **spread** (بتفرد العناصر). لو على **شمال** الـ assignment أو في **تعريف** parameters بتبقى **rest** (بتلم الباقي في array أو object).",
          "The `...` operator has two roles depending on position: on the **right** of an assignment or in a function **call**, it is **spread** (expands elements). On the **left** of an assignment or in parameter **definitions**, it is **rest** (collects the remainder into an array or object).",
        ),
        diagram(t(`
          flowchart LR
            A["... syntax"] --> S["Spread: يفرد"]
            A --> R["Rest: يلم"]
            S --> S1["[...arr, 4]"]
            S --> S2["{ ...obj, x: 1 }"]
            S --> S3["fn(...args)"]
            R --> R1["const [first, ...others] = arr"]
            R --> R2["const { id, ...rest } = obj"]
            R --> R3["function f(...args)"]
        `, `
          flowchart LR
            A["... syntax"] --> S["Spread: expands"]
            A --> R["Rest: collects"]
            S --> S1["[...arr, 4]"]
            S --> S2["{ ...obj, x: 1 }"]
            S --> S3["fn(...args)"]
            R --> R1["const [first, ...others] = arr"]
            R --> R2["const { id, ...rest } = obj"]
            R --> R3["function f(...args)"]
        `)),
      ]),
      sec('array-destructuring', t('Array Destructuring', 'Array destructuring'), [
        p(
          "في الـ arrays الـ destructuring **بالترتيب (position)**. أول متغير بياخد index 0، والتاني index 1، وهكذا. تقدر تتخطى عناصر بالفاصلة، وتحط default value بيتستخدم **بس لو القيمة `undefined`**.",
          "Array destructuring is **positional**. The first variable gets index 0, the second index 1, and so on. You can skip elements with commas and set default values, which apply **only when the value is `undefined`**.",
        ),
        code('javascript', `
          const podium = ['Salah', 'Trezeguet', 'Marmoush', 'Zizo'];

          const [gold, silver] = podium;
          const [, , bronze] = podium;
          const [winner, ...others] = podium;
          console.log(gold, silver, bronze);
          console.log(winner, others);

          const [a = 1, b = 2, c = 3] = [10, undefined, null];
          console.log(a, b, c);

          let x = 1, y = 2;
          [x, y] = [y, x];
          console.log(x, y);

          const [lat, lng] = '30.04,31.23'.split(',').map(Number);
          console.log(lat + lng);
        `, {
          notes: [
            [4, 'كل فاصلة فاضية بتتخطى عنصر.', 'Each empty slot skips an element.'],
            [5, 'الـ rest لازم يبقى **آخر** حاجة في الـ pattern.', 'The rest element must be **last** in the pattern.'],
            [9, '`b` أخد الـ default لأن القيمة `undefined`، لكن `c` فضل `null` لأن `null` قيمة حقيقية.', '`b` gets its default because the value is `undefined`, but `c` stays `null` since `null` is a real value.'],
            [13, 'تبديل قيمتين من غير متغير مؤقت.', 'Swapping two values without a temp variable.'],
            [16, 'pattern شائع: split ثم map ثم destructure.', 'A common pattern: split, map, then destructure.'],
          ],
          output: `
            Salah Trezeguet Marmoush
            Salah [ 'Trezeguet', 'Marmoush', 'Zizo' ]
            10 2 null
            2 1
            61.269999999999996
          `,
        }),
        info(
          "الـ array destructuring بيشتغل على **أي iterable** مش بس arrays: strings و Map و Set. `const [first] = 'Cairo'` بيدي `'C'`. ده كمان اللي بيخلي `const [state, setState] = useState(0)` في [[react]] يشتغل.",
          "Array destructuring works on **any iterable**, not only arrays: strings, Map and Set. `const [first] = 'Cairo'` gives `'C'`. It is also what powers `const [state, setState] = useState(0)` in [[react]].",
        ),
        warn(
          "لو بتعمل swap وكل حاجة في سطر من غير semicolons، السطر اللي قبل `[x, y] = [y, x]` ممكن يتقري كـ `prev[x, y]`. حط `;` في آخر السطر اللي قبله.",
          "When swapping without semicolons, the line before `[x, y] = [y, x]` may be parsed as `prev[x, y]`. End the previous line with `;`.",
        ),
      ]),
      sec('object-destructuring', t('Object Destructuring', 'Object destructuring'), [
        p(
          "في الـ objects الـ destructuring **بالاسم** مش بالترتيب. تقدر تغير اسم المتغير بـ `key: newName`، وتحط default بـ `key = value`، وتجمع الاتنين `key: newName = value`، وتدخل جوه objects متداخلة.",
          "Object destructuring is **by name**, not position. Rename with `key: newName`, set defaults with `key = value`, combine both as `key: newName = value`, and reach into nested objects.",
        ),
        code('javascript', `
          const response = {
            status: 200,
            data: {
              user: { id: 7, name: 'Nour', address: { city: 'Mansoura' } },
              roles: ['editor'],
            },
          };

          const { status } = response;
          const { status: httpStatus } = response;
          const { data: { user: { name, address: { city } } } } = response;
          const { data: { roles: [mainRole] } } = response;
          const { timeout: ms = 5000 } = response;
          const { status: _s, ...withoutStatus } = response;

          console.log(status, httpStatus, name, city, mainRole, ms);
          console.log(Object.keys(withoutStatus));
        `, {
          notes: [
            [10, 'renaming: الـ key اسمه `status` والمتغير اسمه `httpStatus`.', 'Renaming: the key is `status`, the variable is `httpStatus`.'],
            [11, 'nested destructuring. خلي بالك: `data` و `user` و `address` نفسهم **مش** متغيرات هنا، هما بس path.', 'Nested destructuring. Note: `data`, `user` and `address` are **not** variables here; they are just the path.'],
            [12, 'ممكن تخلط object و array patterns.', 'Object and array patterns can be mixed.'],
            [13, 'rename + default مع بعض: لو `timeout` مش موجود `ms` بتبقى 5000.', 'Rename plus default: if `timeout` is missing, `ms` is 5000.'],
            [14, 'الـ rest في الـ objects بيلم كل الـ properties الباقية في object جديد. طريقة نضيفة "تشيل" key.', 'Object rest collects remaining properties into a new object, a clean way to "omit" a key.'],
          ],
          output: `
            200 200 Nour Mansoura editor 5000
            [ 'data' ]
          `,
        }),
        mistake(
          "destructuring من `undefined` أو `null`: `const { name } = undefined` بترمي `TypeError: Cannot destructure property 'name' of 'undefined'`. لو القيمة ممكن تبقى مش موجودة حط fallback: `const { name } = user ?? {}`.",
          "Destructuring from `undefined` or `null`: `const { name } = undefined` throws `TypeError: Cannot destructure property 'name' of 'undefined'`. If the value may be missing, add a fallback: `const { name } = user ?? {}`.",
        ),
        mistake(
          "الـ destructuring في assignment من غير `const`/`let` محتاج أقواس: `({ a, b } = obj);`. من غيرها الـ `{` بيتقري كـ block وتاخد SyntaxError.",
          "Destructuring in a plain assignment without `const`/`let` needs parentheses: `({ a, b } = obj);`. Otherwise `{` is parsed as a block and you get a SyntaxError.",
        ),
      ]),
      sec('params', t('Destructuring في الـ Parameters', 'Destructuring in parameters'), [
        p(
          "ده من أكتر الاستخدامات في الكود الحقيقي. بدل ما الـ function تاخد 5 arguments بترتيب لازم تحفظه، بتاخد **options object** وتفكه في الـ signature. الترتيب مبقاش مهم، والـ defaults واضحة، وكود الـ caller بيوصف نفسه.",
          "This is one of the most common real-world uses. Instead of five positional arguments whose order you must memorize, the function takes an **options object** and destructures it in the signature. Order no longer matters, defaults are explicit, and call sites become self-documenting.",
        ),
        code('javascript', `
          // Hard to read: what is true? what is 3?
          // createOrder('pizza', 2, true, 3, 'cash');

          function createOrder({ item, qty = 1, express = false, payment = 'cash' } = {}) {
            return \`\${qty}x \${item} | \${express ? 'express' : 'normal'} | \${payment}\`;
          }

          console.log(createOrder({ item: 'pizza', qty: 2, express: true }));
          console.log(createOrder({ item: 'tea' }));
          console.log(createOrder());

          const users = [{ id: 1, name: 'Ali' }, { id: 2, name: 'Mona' }];
          console.log(users.map(({ name }) => name.toUpperCase()));
        `, {
          notes: [
            [4, 'الـ `= {}` في الآخر مهم: من غيره `createOrder()` هيحاول يعمل destructure لـ `undefined` ويرمي TypeError.', 'The trailing `= {}` matters: without it `createOrder()` destructures `undefined` and throws a TypeError.'],
            [8, 'الـ caller بيكتب أسماء صريحة، فالكود بيوصف نفسه.', 'Call sites use explicit names, so the code documents itself.'],
            [13, 'destructuring جوه callback الـ `map` شائع جدًا، وزي props الـ components في React.', 'Destructuring inside a `map` callback is very common, just like component props in React.'],
          ],
          output: `
            2x pizza | express | cash
            1x tea | normal | cash
            1x undefined | normal | cash
            [ 'ALI', 'MONA' ]
          `,
        }),
        tip(
          "في [[react]] كل component بياخد props كـ object واحد، عشان كده هتشوف دايمًا `function Card({ title, price, onBuy }) { ... }`.",
          "In [[react]] every component receives props as a single object, which is why you constantly see `function Card({ title, price, onBuy }) { ... }`.",
        ),
      ]),
      sec('spread', t('الـ Spread: فرد القيم', 'Spread: expanding values'), [
        code('javascript', `
          const starters = ['salad', 'soup'];
          const mains = ['kofta', 'fish'];
          const menu = [...starters, 'bread', ...mains];
          console.log(menu);

          const copy = [...menu];
          console.log(copy === menu, copy.length);

          const nums = [4, 9, 2];
          console.log(Math.max(...nums));

          const defaults = { theme: 'light', lang: 'ar', fontSize: 14 };
          const userPrefs = { lang: 'en', fontSize: undefined };
          const settings = { ...defaults, ...userPrefs };
          console.log(settings);

          console.log([...'hey'], [...new Set([1, 1, 2])]);
        `, {
          notes: [
            [3, 'دمج arrays وتحط عناصر في النص بسهولة.', 'Merge arrays and insert items in the middle easily.'],
            [6, 'shallow copy للـ array.', 'Shallow copy of the array.'],
            [10, 'spread في استدعاء function: كل عنصر بقى argument مستقل.', 'Spread in a call: each element becomes a separate argument.'],
            [14, 'في الـ objects **الأخير يكسب**. خلي بالك: `fontSize: undefined` كتب فوق الـ 14!', 'In objects **the last one wins**. Watch out: `fontSize: undefined` overwrote 14!'],
          ],
          output: `
            [ 'salad', 'soup', 'bread', 'kofta', 'fish' ]
            false 5
            9
            { theme: 'light', lang: 'en', fontSize: undefined }
            [ 'h', 'e', 'y' ] [ 1, 2 ]
          `,
        }),
        table(
          [t('الحالة', 'Context'), t('الـ `...` هنا', '`...` here is'), t('مثال', 'Example')],
          [t('array literal', 'Array literal'), 'spread', '`[...a, ...b]`'],
          [t('object literal', 'Object literal'), 'spread', '`{ ...a, x: 1 }`'],
          [t('استدعاء function', 'Function call'), 'spread', '`fn(...args)`'],
          [t('تعريف parameters', 'Parameter list'), 'rest', '`function f(a, ...more) {}`'],
          [t('array pattern', 'Array pattern'), 'rest', '`const [h, ...tail] = arr`'],
          [t('object pattern', 'Object pattern'), 'rest', '`const { id, ...others } = obj`'],
        ),
        warn(
          "الـ object spread بينسخ **own enumerable properties** بس، ومش بينسخ الـ prototype. فلو عملت spread لـ class instance أو Date هتاخد plain object وتخسر الـ methods.",
          "Object spread copies only **own enumerable properties** and not the prototype. Spreading a class instance or a Date gives you a plain object without its methods.",
        ),
      ]),
      sec('immutable-updates', t('الـ Immutable Updates: الـ pattern الأهم', 'Immutable updates: the key pattern'), [
        p(
          "بدل ما تعدل الـ object في مكانه، بتعمل object **جديد** فيه التغيير. ده أساس إدارة الـ state في React و Redux و Angular signals، لأن الـ framework بيعرف إن فيه تغيير بمقارنة الـ reference (`prev !== next`). القاعدة: **كل مستوى في الطريق للتغيير لازم يتنسخ**، والباقي يفضل مشترك (structural sharing).",
          "Instead of modifying an object in place, you create a **new** object containing the change. This underpins state management in React, Redux and Angular signals, because the framework detects change by comparing references (`prev !== next`). The rule: **every level along the path to the change must be copied**, everything else stays shared (structural sharing).",
        ),
        code('javascript', `
          const state = {
            user: { name: 'Ali', settings: { theme: 'light', notifications: true } },
            cart: [{ id: 1, qty: 1 }, { id: 2, qty: 3 }],
          };

          const next = {
            ...state,
            user: {
              ...state.user,
              settings: { ...state.user.settings, theme: 'dark' },
            },
          };

          const addItem = { ...state, cart: [...state.cart, { id: 3, qty: 1 }] };
          const removeItem = { ...state, cart: state.cart.filter(i => i.id !== 1) };
          const incQty = {
            ...state,
            cart: state.cart.map(i => (i.id === 2 ? { ...i, qty: i.qty + 1 } : i)),
          };

          console.log(state.user.settings.theme, next.user.settings.theme);
          console.log(next.cart === state.cart);
          console.log(addItem.cart.length, removeItem.cart.length, incQty.cart[1].qty);
          console.log(incQty.cart[0] === state.cart[0]);
        `, {
          notes: [
            ['6-12', 'نسخنا `state` و `user` و `settings` (الطريق للتغيير)، و `cart` فضل نفس الـ reference.', 'We copy `state`, `user` and `settings` (the path to the change); `cart` keeps the same reference.'],
            [14, 'إضافة: spread للـ array القديم + العنصر الجديد. بديل `push`.', 'Add: spread the old array plus the new item. Replaces `push`.'],
            [15, 'حذف: `filter`. بديل `splice`.', 'Remove: `filter`. Replaces `splice`.'],
            [18, 'تعديل عنصر: `map` وترجع نسخة للعنصر المطلوب بس والباقي زي ما هو.', 'Update one item: `map`, returning a copy only for the target and the rest unchanged.'],
            [24, 'العناصر اللي ما اتغيرتش لسه نفس الـ reference (structural sharing).', 'Untouched items keep their references (structural sharing).'],
          ],
          output: `
            light dark
            true
            3 1 4
            true
          `,
        }),
        tip(
          "لو الـ nesting بقى عميق قوي والـ spreads بقت كتير، ده signal إن الـ state محتاج يتعمله flatten (normalize)، أو استخدم library زي Immer اللي بتخليك تكتب mutation شكلًا وهي بتعمل نسخ immutable.",
          "If nesting becomes deep and spreads pile up, that signals the state should be normalized (flattened), or use a library like Immer that lets you write mutation-style code while producing immutable copies.",
        ),
      ]),
      sec('playground', t('جرب بنفسك', 'Try it yourself'), [
        playground({
          title: t('Immutable cart', 'Immutable cart'),
          html: `<p>See the console output below.</p>`,
          js: `
            const cart = [
              { id: 1, name: 'shawerma', qty: 2 },
              { id: 2, name: 'pepsi', qty: 1 },
            ];

            const add = (cart, item) => [...cart, item];
            const remove = (cart, id) => cart.filter(i => i.id !== id);
            const setQty = (cart, id, qty) =>
              cart.map(i => (i.id === id ? { ...i, qty } : i));

            let next = add(cart, { id: 3, name: 'fries', qty: 1 });
            next = setQty(next, 1, 5);
            next = remove(next, 2);

            console.log('original:', JSON.stringify(cart));
            console.log('next:', JSON.stringify(next));

            const [{ name: firstName }, ...rest] = next;
            console.log(firstName, rest.length);
          `,
        }),
      ]),
      sec('best-practices', t('أفضل الممارسات', 'Best practices'), [
        best(
          "استخدم options object مع destructuring لأي function بتاخد أكتر من 2-3 parameters أو فيها booleans. وحط `= {}` كـ default للـ object كله.",
          "Use an options object with destructuring for any function taking more than 2-3 parameters or any booleans, and default the whole object to `= {}`.",
        ),
        best(
          "ما تعملش destructuring عميق قوي في سطر واحد؛ لو الـ pattern بقى أطول من الداتا، فكه على خطوتين عشان القراية.",
          "Avoid very deep destructuring in one line; if the pattern grows longer than the data, split it into steps for readability.",
        ),
        best(
          "في الـ object spread حط الـ defaults الأول والـ overrides بعدها: `{ ...defaults, ...options }`. ولو `undefined` ممكن ييجي، فلتره قبل الدمج.",
          "In object spread put defaults first and overrides after: `{ ...defaults, ...options }`. If `undefined` values may arrive, filter them before merging.",
        ),
        mistake(
          "تفتكر إن `[...arr]` أو `{...obj}` deep copy. هما shallow؛ الـ nested objects لسه مشتركة. للـ deep copy استخدم `structuredClone` من [[js-basics-objects]].",
          "Assuming `[...arr]` or `{...obj}` is a deep copy. They are shallow; nested objects remain shared. For deep copies use `structuredClone` from [[js-basics-objects]].",
        ),
        mistake(
          "spread لـ array ضخم جدًا في استدعاء function زي `Math.max(...hugeArray)` بمئات الآلاف من العناصر ممكن يرمي `RangeError: Maximum call stack size exceeded`. استخدم `reduce` في الحالة دي.",
          "Spreading a huge array into a call like `Math.max(...hugeArray)` with hundreds of thousands of items can throw `RangeError: Maximum call stack size exceeded`. Use `reduce` instead.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`const [a = 5] = [null]; console.log(a)` بيطبع إيه؟', 'What does `const [a = 5] = [null]; console.log(a)` print?'),
        options: [t('`5`', '`5`'), t('`null`', '`null`'), t('`undefined`', '`undefined`'), t('TypeError', 'TypeError')],
        answer: 1,
        explanation: t('الـ default بيتطبق بس لو القيمة `undefined`. `null` قيمة صريحة فبتفضل.', 'Defaults apply only for `undefined`. `null` is an explicit value, so it stays.'),
        difficulty: 'beginner',
      },
      {
        q: t('في `function f(...args) {}` الـ `...` اسمها إيه؟', 'In `function f(...args) {}`, what is `...`?'),
        options: [t('spread', 'Spread'), t('rest', 'Rest'), t('optional chaining', 'Optional chaining'), t('destructuring default', 'Destructuring default')],
        answer: 1,
        explanation: t('في تعريف الـ parameters الـ `...` بتلم كل الـ arguments الباقية في array، فهي rest.', 'In a parameter list `...` gathers remaining arguments into an array, so it is rest.'),
        difficulty: 'beginner',
      },
      {
        q: t('`{ ...{ a: 1, b: 2 }, ...{ b: 3 } }` بيساوي إيه؟', 'What is `{ ...{ a: 1, b: 2 }, ...{ b: 3 } }`?'),
        options: [t('`{ a: 1, b: 2 }`', '`{ a: 1, b: 2 }`'), t('`{ a: 1, b: 3 }`', '`{ a: 1, b: 3 }`'), t('`{ b: 3 }`', '`{ b: 3 }`'), t('SyntaxError', 'SyntaxError')],
        answer: 1,
        explanation: t('في الـ object spread آخر قيمة لنفس الـ key هي اللي بتكسب.', 'In object spread the last value for a key wins.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `function f({ x }) {}; f();` بترمي error؟', 'Why does `function f({ x }) {}; f();` throw?'),
        options: [t('لأن `x` مش معرفة', 'Because `x` is undefined'), t('لأنها بتحاول تعمل destructure لـ `undefined`', 'Because it destructures `undefined`'), t('لأن الـ parameters لازم تبقى arrays', 'Because parameters must be arrays'), t('مش بترمي', 'It does not throw')],
        answer: 1,
        explanation: t('من غير argument الـ parameter بيبقى `undefined` والـ destructuring منه بيرمي TypeError. الحل `f({ x } = {})`.', 'With no argument the parameter is `undefined`, and destructuring it throws a TypeError. Fix: `f({ x } = {})`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('تحديث state متداخل', 'Update nested state'),
        difficulty: 'intermediate',
        requirements: [
          t("اكتب `toggleTodo(state, listId, todoId)` على state شكله `{ lists: [{ id, todos: [{ id, done }] }] }`.", "Write `toggleTodo(state, listId, todoId)` for state shaped `{ lists: [{ id, todos: [{ id, done }] }] }`."),
          t('بترجع state جديد فيه `done` اتعكست للـ todo المطلوب بس.', 'Return a new state with `done` flipped for the target todo only.'),
          t('الـ lists والـ todos اللي ما اتغيرتش لازم تفضل نفس الـ reference.', 'Unchanged lists and todos must keep their references.'),
        ],
        hints: [t('`map` على الـ lists، وجوه الـ list المطلوبة `map` على الـ todos.', '`map` over lists, and inside the target list `map` over todos.')],
        expected: t('`next.lists[1] === state.lists[1]` تبقى `true` لو التعديل في الـ list الأولى.', '`next.lists[1] === state.lists[1]` is `true` when the change is in the first list.'),
        solution: {
          lang: 'javascript',
          code: `function toggleTodo(state, listId, todoId) {
  return {
    ...state,
    lists: state.lists.map(list =>
      list.id !== listId
        ? list
        : {
            ...list,
            todos: list.todos.map(todo =>
              todo.id === todoId ? { ...todo, done: !todo.done } : todo
            ),
          }
    ),
  };
}

const state = {
  lists: [
    { id: 'a', todos: [{ id: 1, done: false }, { id: 2, done: false }] },
    { id: 'b', todos: [{ id: 3, done: true }] },
  ],
};
const next = toggleTodo(state, 'a', 2);
console.log(next.lists[0].todos[1].done);                // true
console.log(state.lists[0].todos[1].done);               // false
console.log(next.lists[1] === state.lists[1]);           // true
console.log(next.lists[0].todos[0] === state.lists[0].todos[0]); // true`,
        },
        explanation: t(
          'بننسخ بس الطريق: state ← lists array ← list المطلوبة ← todos array ← todo المطلوب. كل حاجة تانية بنرجعها زي ما هي فتفضل نفس الـ reference.',
          'We copy only the path: state -> lists array -> target list -> todos array -> target todo. Everything else is returned as-is, keeping its reference.',
        ),
      },
      {
        title: t('omit و pick', 'omit and pick'),
        difficulty: 'beginner',
        requirements: [
          t('اكتب `omit(obj, ...keys)` بترجع نسخة من غير الـ keys دي.', 'Write `omit(obj, ...keys)` returning a copy without those keys.'),
          t('اكتب `pick(obj, ...keys)` بترجع نسخة فيها الـ keys دي بس.', 'Write `pick(obj, ...keys)` returning a copy with only those keys.'),
        ],
        hints: [t('الـ rest parameter بيلم الـ keys في array.', 'The rest parameter collects the keys into an array.')],
        expected: t("`omit({a:1,b:2,c:3}, 'b')` ← `{a:1,c:3}`.", "`omit({a:1,b:2,c:3}, 'b')` -> `{a:1,c:3}`."),
        solution: {
          lang: 'javascript',
          code: `const omit = (obj, ...keys) =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));

const pick = (obj, ...keys) =>
  Object.fromEntries(keys.filter(k => Object.hasOwn(obj, k)).map(k => [k, obj[k]]));

const user = { id: 1, name: 'Ali', password: 'x' };
console.log(omit(user, 'password'));  // { id: 1, name: 'Ali' }
console.log(pick(user, 'id', 'name')); // { id: 1, name: 'Ali' }`,
        },
        explanation: t(
          'الـ rest parameter `...keys` بيخلي الـ caller يبعت أي عدد keys. لو الـ key ثابت ممكن تستخدم `const { password, ...safe } = user` على طول.',
          'The rest parameter `...keys` lets callers pass any number of keys. For a fixed key you can simply use `const { password, ...safe } = user`.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين spread و rest؟', 'What is the difference between spread and rest?'),
        a: t(
          'الاتنين نفس الـ syntax `...` بس عكس بعض. الـ spread بيفرد iterable أو object لعناصر منفصلة: في array literals و object literals واستدعاء functions. الـ rest بيلم عناصر متعددة في array أو object: في parameter lists وفي destructuring patterns، ولازم يبقى آخر عنصر.',
          'Both use `...` but do opposite things. Spread expands an iterable or object into separate elements: in array literals, object literals and function calls. Rest collects multiple elements into an array or object: in parameter lists and destructuring patterns, and it must be last.',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('الـ rest parameters أحسن من `arguments` في إيه؟', 'How are rest parameters better than `arguments`?')],
        mistakes: [t('إنك تقول إن الاتنين بيعملوا copy.', 'Saying both make copies.')],
      },
      {
        q: t('اشرح الـ immutable update لـ nested state وليه React محتاجاه.', 'Explain immutable updates of nested state and why React needs them.'),
        a: t(
          'React بتقرر تعمل re-render بمقارنة الـ references (`Object.is`). لو عدلت object في مكانه الـ reference ما بيتغيرش فـ React مش هتشوف تغيير. الـ immutable update بينسخ كل مستوى على طريق التغيير بالـ spread، و `map`/`filter` للـ arrays، والباقي بيفضل مشترك (structural sharing) وده بيخلي `React.memo` و selectors يشتغلوا كويس.',
          'React decides to re-render by comparing references (`Object.is`). Mutating in place keeps the same reference, so React sees no change. An immutable update copies every level along the change path with spread, and `map`/`filter` for arrays, while everything else stays shared (structural sharing), which also keeps `React.memo` and selectors effective.',
        ),
        level: 'junior',
        kind: 'scenario',
        followUps: [t('إيه هي Immer وبتشتغل إزاي؟', 'What is Immer and how does it work?')],
        mistakes: [t('نسخ المستوى الأول بس وتعديل الـ nested في مكانه.', 'Copying only the top level and mutating nested data in place.')],
      },
      {
        q: t('اكتب swap لعنصرين في array من غير متغير مؤقت.', 'Swap two array elements without a temporary variable.'),
        a: t(
          'بالـ array destructuring: `[arr[i], arr[j]] = [arr[j], arr[i]];`. الجانب اليمين بيتحسب الأول كـ array جديد، وبعدين بيتوزع على الشمال. خلي بالك من الـ semicolon في السطر اللي قبله.',
          'With array destructuring: `[arr[i], arr[j]] = [arr[j], arr[i]];`. The right side is evaluated first into a new array, then assigned to the left. Mind the semicolon on the preceding line.',
        ),
        level: 'beginner',
        kind: 'coding',
        code: { lang: 'javascript', code: `const arr = [1, 2, 3];
[arr[0], arr[2]] = [arr[2], arr[0]];
console.log(arr); // [3, 2, 1]` },
      },
    ],
    related: ['js-basics-objects', 'js-basics-arrays', 'js-basics-functions', 'react'],
    realWorld: [
      t('`const [count, setCount] = useState(0)` و props destructuring في React.', '`const [count, setCount] = useState(0)` and props destructuring in React.'),
      t('reducers في Redux بترجع state جديد بالـ spread.', 'Redux reducers returning new state via spread.'),
      t('دمج default config مع user config: `{ ...defaults, ...options }`.', 'Merging default config with user config: `{ ...defaults, ...options }`.'),
      t('شيل الحقول الحساسة قبل ما تبعت user للـ client: `const { password, ...safeUser } = user`.', 'Stripping sensitive fields before sending a user to the client: `const { password, ...safeUser } = user`.'),
    ],
  },
];
export default lessons;
