import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ───────────────────────────── Functions ─────────────────────────────
  {
    id: 'typescript-functions',
    title: t('الـ Functions في TypeScript: types و optional و overloads', 'Functions in TypeScript: Types, Optional Parameters and Overloads'),
    summary: t(
      'إزاي تكتب types للـ parameters والـ return، الـ function types، الـ optional والـ default والـ rest، الـ `this`، والـ overloads وإمتى تستخدمها بدل الـ union.',
      'How to type parameters and return values, function types, optional/default/rest parameters, `this`, and overloads — and when to prefer a union instead.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['typescript-unions-aliases', 'typescript-interfaces'],
    objectives: [
      t('تكتب annotations للـ parameters والـ return type وتعرف إمتى تسيب الـ inference يشتغل', 'Annotate parameters and return types and know when to let inference work'),
      t('تعرّف function types بـ `type` و call signatures جوه `interface`', 'Define function types with `type` aliases and call signatures inside interfaces'),
      t('تستخدم optional و default و rest parameters صح', 'Use optional, default and rest parameters correctly'),
      t('تكتب overloads وتفهم الفرق بين الـ overload signatures والـ implementation signature', 'Write overloads and understand overload signatures vs the implementation signature'),
    ],
    sections: [
      sec('basics', t('الـ parameters والـ return type', 'Parameters and return types'), [
        p(
          "بص، في TypeScript الـ parameters **لازم** تاخد type (لو `noImplicitAny` شغال، وهو شغال مع `strict`)، لأن الـ compiler مش بيقدر يخمّن هتبعت إيه. لكن الـ return type غالباً بيتستنتج لوحده من الـ `return`. كتير من الفرق بتكتب الـ return type صريح للـ exported functions بس، عشان الـ contract يبقى واضح ومايتغيرش بالغلط.",
          "In TypeScript, parameters **must** be annotated (when `noImplicitAny` is on, which `strict` enables) because the compiler cannot guess what callers will pass. Return types, however, are usually inferred from the `return` statements. Many teams annotate return types only on exported functions so the public contract is explicit and cannot change by accident.",
        ),
        code('typescript', `
          function addVat(price: number, rate = 0.14): number {
            return price * (1 + rate);
          }

          const formatEgp = (amount: number) =>
            new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' }).format(amount);

          addVat(100);        // 114
          addVat('100');      // Error: Argument of type 'string' is not assignable to parameter of type 'number'.
        `, {
          notes: [
            [1, '`rate = 0.14` default value، فالـ type بتاعه `number` بيتستنتج وبيبقى optional للـ caller.', '`rate = 0.14` is a default value; its type `number` is inferred and the parameter becomes optional for callers.'],
            [5, 'مفيش return type مكتوب: TypeScript استنتج `string`.', 'No return type written: TypeScript infers `string`.'],
            [9, 'الغلطة بتظهر وقت الكتابة مش وقت الـ runtime.', 'The error appears while typing, not at runtime.'],
          ],
          output: '114',
        }),
        h('void و never في الـ return', 'void and never as return types'),
        p(
          "`void` معناها الـ function مش بترجّع حاجة مفيدة. `never` معناها الـ function **مابترجعش أصلاً** — يا بترمي error يا loop لا نهائي. ده مفيد في helpers زي `fail()` اللي بتساعد الـ narrowing.",
          "`void` means the function returns nothing useful. `never` means the function **never returns at all** — it throws or loops forever. That is useful for helpers like `fail()` that help narrowing.",
        ),
        code('typescript', `
          function log(msg: string): void {
            console.log(msg);
          }

          function fail(message: string): never {
            throw new Error(message);
          }

          function getUserId(raw: string | undefined): string {
            if (!raw) fail('missing id');
            return raw; // raw is string here because fail() returns never
          }
        `, {
          notes: [[11, 'لأن `fail` بترجّع `never`، الـ compiler عارف إن الكود اللي بعدها مش هيتنفذ لو `raw` فاضي.', 'Because `fail` returns `never`, the compiler knows execution stops there when `raw` is empty.']],
        }),
      ]),
      sec('function-types', t('الـ Function types والـ callbacks', 'Function types and callbacks'), [
        p(
          "الـ function نفسها value، فليها type. بنكتبه بـ arrow syntax: `(a: number, b: number) => number`. ده بيستخدم كتير في الـ callbacks، الـ event handlers، والـ props في [[react|React]].",
          "A function is a value, so it has a type, written with arrow syntax: `(a: number, b: number) => number`. You use this constantly for callbacks, event handlers and component props in [[react|React]].",
        ),
        code('typescript', `
          type Comparator<T> = (a: T, b: T) => number;

          const byPrice: Comparator<{ price: number }> = (a, b) => a.price - b.price;

          interface Validator {
            (value: string): boolean;      // call signature
            message: string;               // and a property
          }

          const notEmpty: Validator = Object.assign(
            (value: string) => value.trim().length > 0,
            { message: 'Required' },
          );

          function onEach(items: string[], cb: (item: string, index: number) => void) {
            items.forEach(cb);
          }
          onEach(['a', 'b'], (item) => console.log(item)); // fewer params is fine
        `, {
          notes: [
            [3, 'الـ `a` و `b` بياخدوا type من الـ contextual typing من غير ما تكتبه.', '`a` and `b` get their types from contextual typing without annotations.'],
            [6, 'call signature: الـ interface ده بيوصف حاجة بتتنده وكمان ليها property.', 'Call signature: this interface describes something callable that also has a property.'],
            [18, 'تبعت callback بـ parameters أقل من المطلوب عادي — ده مقصود عشان `forEach(x => ...)` يشتغل.', 'Passing a callback with fewer parameters is allowed by design, so `forEach(x => ...)` works.'],
          ],
          output: 'a\nb',
        }),
        info(
          "callback بيرجّع `void` في الـ type معناه \"مش هستخدم القيمة اللي بترجعها\"، مش \"ممنوع ترجّع حاجة\". عشان كده `arr.forEach(x => list.push(x))` بيعدي رغم إن `push` بترجّع `number`.",
          "A callback typed as returning `void` means \"I will ignore the return value\", not \"you must not return anything\". That is why `arr.forEach(x => list.push(x))` compiles even though `push` returns a `number`.",
        ),
      ]),
      sec('optional-rest', t('الـ Optional والـ default والـ rest parameters', 'Optional, default and rest parameters'), [
        table(
          [t('الشكل', 'Form'), t('الـ type جوه الـ function', 'Type inside the function'), t('ملاحظة', 'Note')],
          ['`name?: string`', '`string | undefined`', t('لازم يبقى بعد الـ required parameters', 'Must come after required parameters')],
          ['`name = \'Guest\'`', '`string`', t('الـ default بيشيل الـ undefined', 'The default removes `undefined`')],
          ['`...ids: number[]`', '`number[]`', t('آخر parameter بس', 'Only the last parameter')],
          ['`...args: [string, number]`', t('tuple', 'tuple'), t('بيحدد عدد ونوع دقيق', 'Fixes exact count and types')],
        ),
        code('typescript', `
          function greet(name?: string) {
            return 'Hello ' + (name ?? 'Guest');
          }

          function sum(...nums: number[]): number {
            return nums.reduce((acc, n) => acc + n, 0);
          }

          function createOrder({ id, notes = '' }: { id: number; notes?: string }) {
            return { id, notes };
          }

          console.log(greet(), sum(1, 2, 3), createOrder({ id: 7 }));
        `, {
          notes: [
            [2, 'الـ `??` بيتعامل مع `undefined` و `null` بس، مش مع `\'\'`.', '`??` handles only `undefined` and `null`, not `\'\'`.'],
            [9, 'destructuring مع type للـ object كله ومعاه default.', 'Destructuring with a type for the whole object plus a default.'],
          ],
          output: "Hello Guest 6 { id: 7, notes: '' }",
        }),
        mistake(
          "غلطة مشهورة: تكتب type جوه الـ destructuring كده `({ id: number })` — ده معناه rename للـ `id` لـ variable اسمه `number`! الـ type بيتكتب بعد الـ pattern كله: `({ id }: { id: number })`.",
          "A classic mistake: writing `({ id: number })` inside destructuring — that renames `id` to a variable called `number`! The type goes after the whole pattern: `({ id }: { id: number })`.",
        ),
      ]),
      sec('overloads', t('الـ Overloads', 'Overloads'), [
        p(
          "أحياناً function واحدة بترجّع type مختلف حسب الـ input. الـ union لوحده مش هيربط الـ input بالـ output. الـ overloads بتخليك تكتب أكتر من **signature** ظاهرة للـ caller، وبعدين **implementation واحدة** بتغطيهم كلهم. الـ implementation signature نفسها مش ظاهرة للـ caller.",
          "Sometimes one function returns a different type depending on its input, and a plain union cannot link input to output. Overloads let you declare several **signatures** visible to callers, followed by **one implementation** that covers them all. The implementation signature itself is not callable from outside.",
        ),
        code('typescript', `
          function parse(input: string): number;
          function parse(input: string[]): number[];
          function parse(input: string | string[]): number | number[] {
            return Array.isArray(input) ? input.map(Number) : Number(input);
          }

          const one = parse('42');          // number
          const many = parse(['1', '2']);   // number[]
          // parse(Math.random() > 0.5 ? 'a' : ['b']);  // Error: no overload matches a union
        `, {
          notes: [
            [1, 'overload signature أولى: string ⇒ number.', 'First overload signature: string ⇒ number.'],
            [3, 'الـ implementation signature لازم تكون compatible مع كل الـ overloads، ومش بتظهر للـ caller.', 'The implementation signature must be compatible with all overloads and is hidden from callers.'],
            [9, 'الـ overloads بتتجرب بالترتيب، وولا واحدة بتقبل `string | string[]`.', 'Overloads are tried in order, and none accepts `string | string[]`.'],
          ],
        }),
        diagram(t(`
          flowchart TD
            C["استدعاء parse(x)"] --> O1{"overload 1: string؟"}
            O1 -- "أيوه" --> R1["return number"]
            O1 -- "لأ" --> O2{"overload 2: string[]؟"}
            O2 -- "أيوه" --> R2["return number[]"]
            O2 -- "لأ" --> E["Error: No overload matches"]
        `, `
          flowchart TD
            C["call parse(x)"] --> O1{"overload 1: string?"}
            O1 -- "yes" --> R1["return number"]
            O1 -- "no" --> O2{"overload 2: string[]?"}
            O2 -- "yes" --> R2["return number[]"]
            O2 -- "no" --> E["Error: No overload matches"]
        `), t('الـ compiler بيجرب الـ overloads من فوق لتحت ويختار أول واحدة تطابق.', 'The compiler tries overloads top to bottom and picks the first that matches.')),
        best(
          "فضّل الـ union parameter لو الـ return type مش بيتغير، وفضّل الـ generics لو الـ output مرتبط بالـ input بشكل عام (`<T>(x: T) => T`). استخدم الـ overloads لما يبقى فيه عدد قليل من الحالات المختلفة فعلاً. رتّب الـ overloads من الأكثر تحديداً للأعم.",
          "Prefer a union parameter when the return type does not vary, and generics when the output is generally tied to the input (`<T>(x: T) => T`). Use overloads for a small set of genuinely distinct cases, ordered from most specific to most general.",
        ),
      ]),
      sec('this-and-mistakes', t('الـ `this` parameter وأخطاء شائعة', 'The `this` parameter and common mistakes'), [
        p(
          "تقدر تعلن type الـ `this` كأول parameter وهمي. ده بيتشال وقت الـ compile، بس بيمنع إنك تنده الـ function في context غلط.",
          "You can declare the type of `this` as a fake first parameter. It is erased at compile time but prevents calling the function in the wrong context.",
        ),
        code('typescript', `
          interface Button { label: string }

          function handleClick(this: Button) {
            console.log('clicked', this.label);
          }

          const btn: Button = { label: 'Save' };
          handleClick.call(btn);   // OK
          // handleClick();        // Error: The 'this' context of type 'void' is not assignable
        `, { output: 'clicked Save' }),
        ul(
          ["استخدام `Function` كـ type: بيقبل أي حاجة ومابيعرفش الـ parameters. اكتب signature حقيقية.", "Using `Function` as a type: it accepts anything and knows nothing about parameters. Write a real signature."],
          ["الإفراط في الـ overloads لما union أو generic يكفي — الـ error messages بتبقى صعبة.", "Overusing overloads where a union or generic would do — error messages become hard to read."],
          ["تسيب الـ exported function من غير return type فتتغير الـ API بالغلط لما حد يعدل الـ implementation.", "Leaving exported functions without a return type so the API changes accidentally when someone edits the body."],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الـ type بتاع `name` جوه `function f(name?: string)`؟', 'What is the type of `name` inside `function f(name?: string)`?'),
        options: [t('`string`', '`string`'), t('`string | undefined`', '`string | undefined`'), t('`string | null`', '`string | null`'), t('`any`', '`any`')],
        answer: 1,
        explanation: t('الـ optional parameter بيضيف `undefined` للـ type.', 'An optional parameter adds `undefined` to its type.'),
        difficulty: 'beginner',
      },
      {
        q: t('أي جملة صح عن الـ implementation signature في الـ overloads؟', 'Which statement about the implementation signature in overloads is true?'),
        options: [
          t('الـ caller يقدر يستخدمها مباشرة', 'Callers can use it directly'),
          t('مش ظاهرة للـ caller ولازم تكون compatible مع كل الـ overloads', 'It is hidden from callers and must be compatible with every overload'),
          t('لازم تتكتب الأول', 'It must be written first'),
          t('مش ضرورية', 'It is optional'),
        ],
        answer: 1,
        explanation: t('الـ callers بيشوفوا الـ overload signatures بس.', 'Callers only see the overload signatures.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `[1,2].forEach(n => arr.push(n))` بيعدي رغم إن الـ callback type بيرجّع `void`؟', 'Why does `[1,2].forEach(n => arr.push(n))` compile even though the callback returns `void`?'),
        options: [
          t('لأن `push` بترجّع void', 'Because `push` returns void'),
          t('لأن `void` في الـ callback type معناها القيمة هتتجاهل', 'Because `void` in a callback type means the value is ignored'),
          t('لأن TypeScript بيقفل الـ checks في الـ arrays', 'Because TypeScript disables checks for arrays'),
        ],
        answer: 1,
        explanation: t('الـ void return في function type بيسمح بأي return value لأنه مش هيتستخدم.', 'A void return in a function type allows any return value because it will not be used.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('function `formatDate` بـ overloads', 'A `formatDate` function with overloads'),
        difficulty: 'intermediate',
        requirements: [
          t('لو اتبعتلها `Date` ترجّع `string`', 'Given a `Date`, return a `string`'),
          t('لو اتبعتلها `Date[]` ترجّع `string[]`', 'Given a `Date[]`, return a `string[]`'),
          t('parameter تاني optional اسمه `locale` default بتاعه `\'en-GB\'`', 'A second optional parameter `locale` defaulting to `\'en-GB\'`'),
        ],
        hints: [t('اكتب اتنين overload signatures وبعدين implementation بـ union.', 'Write two overload signatures, then an implementation that takes a union.')],
        expected: t('`formatDate(new Date(0))` ترجع string و `formatDate([d1, d2])` ترجع string[].', '`formatDate(new Date(0))` returns a string and `formatDate([d1, d2])` returns string[].'),
        solution: {
          lang: 'typescript',
          code: `function formatDate(d: Date, locale?: string): string;
function formatDate(d: Date[], locale?: string): string[];
function formatDate(d: Date | Date[], locale = 'en-GB'): string | string[] {
  const fmt = (x: Date) => x.toLocaleDateString(locale);
  return Array.isArray(d) ? d.map(fmt) : fmt(d);
}

const a = formatDate(new Date(0));            // string
const b = formatDate([new Date(), new Date()]); // string[]`,
        },
        explanation: t('الـ overloads بتربط نوع الـ input بنوع الـ output، والـ default value بيتحط في الـ implementation بس.', 'Overloads tie the input type to the output type; the default value lives only in the implementation.'),
      },
    ],
    interview: [
      {
        q: t('إمتى تستخدم overloads وإمتى generics وإمتى union؟', 'When do you use overloads vs generics vs a union?'),
        a: t(
          "الـ union لو الـ output مش بيتأثر بالـ input. الـ generics لو العلاقة عامة (الـ output مبني على type الـ input زي `identity<T>`). الـ overloads لو فيه حالات قليلة ومحددة كل واحدة ليها output مختلف ومش سهل تعبر عنها بـ generic أو conditional type.",
          "Use a union when the output does not depend on the input. Use generics when the relationship is general (output derived from the input type, like `identity<T>`). Use overloads for a few specific cases with distinct outputs that are awkward to express with a generic or conditional type.",
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [t('إيه مشكلة الـ overloads مع argument نوعه union؟', 'What is the problem with overloads when the argument is a union?')],
        mistakes: [t('إنك تفتكر الـ implementation signature بتبقى متاحة للـ caller', 'Believing the implementation signature is callable')],
      },
      {
        q: t('إيه الفرق بين `void` و `never` و `undefined` كـ return types؟', 'What is the difference between `void`, `never` and `undefined` as return types?'),
        a: t(
          "`undefined` يعني لازم ترجّع undefined فعلاً. `void` يعني مفيش قيمة مفيدة ومش هتتستخدم. `never` يعني الـ function مابترجعش خالص (throw أو infinite loop)، وده بيخلي الـ control-flow analysis يعرف إن الكود اللي بعدها unreachable.",
          "`undefined` means you must actually return undefined. `void` means there is no useful value and it will not be used. `never` means the function never returns (throws or loops forever), letting control-flow analysis treat the following code as unreachable.",
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['typescript-generics', 'typescript-narrowing', 'typescript-unions-aliases', 'js-basics'],
    realWorld: [
      t('الـ props بتاعة components في React زي `onChange: (value: string) => void`.', 'React component props such as `onChange: (value: string) => void`.'),
      t('مكتبات زي `document.createElement` بتستخدم overloads عشان ترجّع `HTMLInputElement` لما تبعت `\'input\'`.', 'APIs like `document.createElement` use overloads to return `HTMLInputElement` when you pass `\'input\'`.'),
      t('helpers زي `assertNever` و `fail` اللي بترجّع `never` في الـ reducers.', 'Helpers like `assertNever` and `fail` returning `never` in reducers.'),
    ],
  },

  // ───────────────────────────── Generics ─────────────────────────────
  {
    id: 'typescript-generics',
    title: t('الـ Generics والـ Constraints', 'Generics and Constraints'),
    summary: t(
      'إزاي تكتب كود واحد يشتغل مع types كتير من غير ما تخسر الـ type safety: generic functions و interfaces و classes، الـ constraints بـ `extends`، الـ defaults، والـ inference.',
      'How to write one piece of code that works across many types without losing safety: generic functions, interfaces and classes, `extends` constraints, defaults and inference.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['typescript-functions'],
    objectives: [
      t('تفهم المشكلة اللي الـ generics بتحلها مقارنة بـ `any`', 'Understand the problem generics solve compared with `any`'),
      t('تكتب generic functions و types و classes', 'Write generic functions, types and classes'),
      t('تحط constraints بـ `extends` و `keyof`', 'Add constraints with `extends` and `keyof`'),
      t('تستخدم default type parameters وتفهم الـ inference', 'Use default type parameters and understand inference'),
    ],
    sections: [
      sec('why', t('ليه محتاجين Generics؟', 'Why do we need generics?'), [
        p(
          "تخيل function بترجّع أول عنصر في array. لو كتبت `any` هتشتغل مع كل حاجة بس هتضيّع الـ type: النتيجة بقت `any` وأي غلطة بعدها مش هتتمسك. الـ generic بيقول: \"الـ type ده هيتحدد وقت الاستدعاء، وأنا هربط الـ input بالـ output\". زي الكاشير اللي بيستلم أي طلب ويرجّعلك **نفس** الطلب — مش أي حاجة.",
          "Imagine a function that returns the first element of an array. With `any` it works for everything but loses the type: the result is `any` and later mistakes go unnoticed. A generic says: \"this type is decided at the call site, and I will tie the input to the output.\" Like a cashier who takes any order and hands you back **the same** order — not just anything.",
        ),
        code('typescript', `
          function firstAny(arr: any[]): any {
            return arr[0];
          }
          const a = firstAny([1, 2]);   // any — a.toUpperCase() compiles and crashes

          function first<T>(arr: T[]): T | undefined {
            return arr[0];
          }
          const n = first([1, 2]);        // number | undefined
          const s = first(['x', 'y']);    // string | undefined
          const u = first<{ id: number }>([]); // explicit type argument
        `, {
          notes: [
            [4, 'الـ `any` بيعدي أي حاجة — الـ bug هيظهر في الـ production.', '`any` lets everything through — the bug appears in production.'],
            [6, '`<T>` type parameter: placeholder بيتملي وقت الاستدعاء.', '`<T>` is a type parameter: a placeholder filled at the call site.'],
            [9, 'الـ inference: TypeScript استنتج `T = number` من الـ argument.', 'Inference: TypeScript infers `T = number` from the argument.'],
          ],
        }),
        diagram(`
          flowchart LR
            A["first(['x','y'])"] --> B["infer T from string[]"]
            B --> C["T = string"]
            C --> D["return type: string | undefined"]
        `, t('الـ compiler بيستنتج الـ T من الـ argument ويحطه في الـ return type.', 'The compiler infers T from the argument and substitutes it into the return type.')),
      ]),
      sec('generic-types', t('Generic interfaces و types و classes', 'Generic interfaces, types and classes'), [
        code('typescript', `
          interface ApiResponse<T> {
            data: T;
            status: number;
            error?: string;
          }

          type Paginated<T> = { items: T[]; page: number; total: number };

          interface Product { id: number; name: string; price: number }

          async function getJson<T>(url: string): Promise<T> {
            const res = await fetch(url);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json() as Promise<T>;
          }

          const page = await getJson<Paginated<Product>>('/api/products?page=1');
          page.items[0].price; // number

          class Store<T> {
            private items: T[] = [];
            add(item: T) { this.items.push(item); }
            all(): readonly T[] { return this.items; }
          }
          const cart = new Store<Product>();
        `, {
          notes: [
            [11, 'الـ T هنا مش بيتستنتج من argument، فالـ caller بيحدده بإيده.', 'Here T cannot be inferred from an argument, so the caller supplies it.'],
            [14, 'خلي بالك: `as Promise<T>` ده **وعد** منك مش check حقيقي. الداتا من السيرفر ممكن تبقى غلط — استخدم validation زي Zod لو محتاج أمان runtime.', 'Careful: `as Promise<T>` is **your promise**, not a real check. Server data can be wrong — use validation such as Zod for runtime safety.'],
            [22, 'الـ `readonly T[]` بيمنع الـ caller إنه يعدّل الـ array الداخلي.', '`readonly T[]` prevents callers from mutating the internal array.'],
          ],
        }),
        warn(
          "الـ generics بتتمسح وقت الـ compile (type erasure). مينفعش تعمل `if (x instanceof T)` أو `new T()` — الـ T مش موجود في الـ JavaScript الناتج.",
          "Generics are erased at compile time (type erasure). You cannot write `if (x instanceof T)` or `new T()` — T does not exist in the emitted JavaScript.",
        ),
      ]),
      sec('constraints', t('الـ Constraints بـ extends و keyof', 'Constraints with extends and keyof'), [
        p(
          "أحياناً محتاج تقول \"أي type، بس لازم يكون فيه كذا\". ده الـ constraint: `T extends { length: number }`. وأشهر pattern هو `K extends keyof T` عشان تضمن إن الـ key موجود فعلاً في الـ object (الـ `keyof` متشرح بالتفصيل في [[typescript-type-operators]]).",
          "Sometimes you need \"any type, as long as it has X\". That is a constraint: `T extends { length: number }`. The most famous pattern is `K extends keyof T`, ensuring a key really exists on an object (`keyof` is covered in depth in [[typescript-type-operators]]).",
        ),
        code('typescript', `
          function longest<T extends { length: number }>(a: T, b: T): T {
            return a.length >= b.length ? a : b;
          }
          longest('cairo', 'giza');   // OK: string has length
          longest([1, 2], [3]);       // OK: arrays have length
          // longest(10, 20);         // Error: number has no 'length'

          function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
            return items.map((item) => item[key]);
          }

          const users = [{ id: 1, name: 'Mona' }, { id: 2, name: 'Omar' }];
          const names = pluck(users, 'name');   // string[]
          // pluck(users, 'email');             // Error: '"email"' is not assignable to '"id" | "name"'
        `, {
          notes: [
            [1, 'الـ constraint: أي T لازم يبقى عنده `length: number`.', 'Constraint: any T must have `length: number`.'],
            [8, '`K extends keyof T` بيقصر الـ key على أسماء الـ properties بتاعة T. والـ return `T[K][]` indexed access type.', '`K extends keyof T` limits the key to T\'s property names; the return `T[K][]` is an indexed access type.'],
            [13, 'الـ autocomplete في الـ editor هيقترح `id` و `name` بس.', 'Editor autocomplete suggests only `id` and `name`.'],
          ],
        }),
        h('Default type parameters', 'Default type parameters'),
        code('typescript', `
          interface FetchState<TData = unknown, TError = Error> {
            data?: TData;
            error?: TError;
            loading: boolean;
          }

          const s1: FetchState = { loading: true };                 // TData = unknown
          const s2: FetchState<string[]> = { loading: false, data: ['a'] };
        `),
        version(
          "TypeScript 5.0 ضاف `const` type parameters: `function f<const T>(x: T)` بتخلّي الـ inference يحافظ على الـ literal types كأنك كتبت `as const` (`['a','b']` تبقى `readonly ['a','b']` مش `string[]`).",
          "TypeScript 5.0 added `const` type parameters: `function f<const T>(x: T)` makes inference keep literal types as if you wrote `as const` (`['a','b']` becomes `readonly ['a','b']`, not `string[]`).",
        ),
      ]),
      sec('real-world', t('مثال واقعي: typed event emitter', 'Real-world example: a typed event emitter'), [
        p(
          "الـ pattern ده بيظهر في كل مكان (Node، Angular، مكتبات state). بنربط اسم الـ event بنوع الـ payload بتاعه، فـ `emit('login', 5)` تبقى compile error.",
          "This pattern appears everywhere (Node, Angular, state libraries). We map each event name to its payload type, so `emit('login', 5)` becomes a compile error.",
        ),
        code('typescript', `
          type Events = {
            login: { userId: string };
            logout: undefined;
            cartUpdated: { count: number };
          };

          class Emitter<E extends Record<string, unknown>> {
            private handlers: { [K in keyof E]?: Array<(payload: E[K]) => void> } = {};

            on<K extends keyof E>(event: K, fn: (payload: E[K]) => void) {
              (this.handlers[event] ??= []).push(fn);
              return () => { this.handlers[event] = this.handlers[event]!.filter((h) => h !== fn); };
            }

            emit<K extends keyof E>(event: K, payload: E[K]) {
              this.handlers[event]?.forEach((fn) => fn(payload));
            }
          }

          const bus = new Emitter<Events>();
          const off = bus.on('cartUpdated', ({ count }) => console.log('items:', count));
          bus.emit('cartUpdated', { count: 3 });
          // bus.emit('login', 5);  // Error: number is not assignable to { userId: string }
          off();
        `, {
          notes: [
            [8, 'mapped type (هنشرحه في [[typescript-mapped-conditional]]): لكل event، array من handlers.', 'A mapped type (see typescript-mapped-conditional): for each event, an array of handlers.'],
            [10, 'الـ K بيتستنتج من اسم الـ event، فالـ payload بيتعرف لوحده.', 'K is inferred from the event name, so the payload type follows automatically.'],
            [12, 'بيرجّع function للـ unsubscribe — نفس فكرة الـ cleanup في `useEffect`.', 'Returns an unsubscribe function — the same idea as cleanup in `useEffect`.'],
          ],
          output: 'items: 3',
        }),
        best(
          "سمّي الـ type parameters بأسماء واضحة لما يبقوا أكتر من واحد (`TData`, `TError`, `TKey`). ومتعملش generic لو الـ T بيظهر مرة واحدة بس — `function log<T>(x: T): void` مالهاش لازمة، اكتب `x: unknown`.",
          "Give type parameters descriptive names when there is more than one (`TData`, `TError`, `TKey`). Do not add a generic if T appears only once — `function log<T>(x: T): void` is pointless; write `x: unknown`.",
        ),
        mistake(
          "إنك تستخدم الـ generic عشان تعمل cast مستخبي: `function get<T>(key: string): T { return JSON.parse(localStorage[key]) }`. ده بيكدب على الـ caller. الأصح ترجّع `unknown` وتعمل validation.",
          "Using a generic as a hidden cast: `function get<T>(key: string): T { return JSON.parse(localStorage[key]) }`. It lies to the caller. Return `unknown` and validate instead.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الميزة الأساسية للـ generic مقارنة بـ `any`؟', 'What is the main advantage of a generic over `any`?'),
        options: [t('أسرع في الـ runtime', 'Faster at runtime'), t('بيربط الـ input بالـ output ويحافظ على الـ type', 'It links input to output and preserves the type'), t('بيعمل validation وقت الـ runtime', 'It validates at runtime')],
        answer: 1,
        explanation: t('الـ generics compile-time بس، وبيحافظوا على العلاقة بين الـ types.', 'Generics are compile-time only and preserve relationships between types.'),
        difficulty: 'beginner',
      },
      {
        q: t('`function pluck<T, K extends keyof T>(o: T, k: K)` — إيه دور الـ constraint؟', '`function pluck<T, K extends keyof T>(o: T, k: K)` — what does the constraint do?'),
        options: [t('بيخلي K أي string', 'Makes K any string'), t('بيقصر K على أسماء الـ properties بتاعة T', 'Restricts K to the property names of T'), t('بيخلي T object', 'Forces T to be an object')],
        answer: 1,
        explanation: t('`keyof T` هو union الـ keys، و K لازم يبقى منهم.', '`keyof T` is the union of keys, and K must be one of them.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `new T()` مش شغالة جوه generic function؟', 'Why does `new T()` not work inside a generic function?'),
        options: [t('عشان الـ types بتتمسح وقت الـ compile', 'Because types are erased at compile time'), t('عشان T لازم يبقى interface', 'Because T must be an interface'), t('هي شغالة عادي', 'It works fine')],
        answer: 0,
        explanation: t('مفيش T في الـ JavaScript الناتج. لو محتاج constructor ابعته كـ parameter: `ctor: new () => T`.', 'T does not exist in the emitted JS. Pass a constructor instead: `ctor: new () => T`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('`groupBy` generic', 'A generic `groupBy`'),
        difficulty: 'intermediate',
        requirements: [
          t('تاخد array من T و key من keys بتاعة T', 'Takes an array of T and a key of T'),
          t('ترجّع `Record<string, T[]>` متجمعة حسب قيمة الـ key', 'Returns `Record<string, T[]>` grouped by that key\'s value'),
          t('الـ key غلط يبقى compile error', 'A wrong key must be a compile error'),
        ],
        hints: [t('استخدم `K extends keyof T` و `String(item[key])`.', 'Use `K extends keyof T` and `String(item[key])`.')],
        solution: {
          lang: 'typescript',
          code: `function groupBy<T, K extends keyof T>(items: T[], key: K): Record<string, T[]> {
  const out: Record<string, T[]> = {};
  for (const item of items) {
    const k = String(item[key]);
    (out[k] ??= []).push(item);
  }
  return out;
}

const orders = [
  { id: 1, status: 'paid' },
  { id: 2, status: 'pending' },
  { id: 3, status: 'paid' },
];
console.log(groupBy(orders, 'status'));
// { paid: [{id:1..},{id:3..}], pending: [{id:2..}] }`,
        },
        explanation: t('الـ constraint بيضمن الـ key صح، والـ T بيتحافظ عليه في الـ output.', 'The constraint guarantees a valid key, and T is preserved in the output.'),
      },
    ],
    interview: [
      {
        q: t('اكتب `getProperty(obj, key)` بحيث الـ return type يبقى صح لكل key.', 'Write `getProperty(obj, key)` so the return type is correct for every key.'),
        a: t(
          "`function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] { return obj[key]; }` — الـ K متقيد بالـ keys، والـ return بـ indexed access `T[K]` فـ `getProperty(user, 'age')` ترجّع `number`.",
          "`function getProperty<T, K extends keyof T>(obj: T, key: K): T[K] { return obj[key]; }` — K is constrained to the keys and the return uses indexed access `T[K]`, so `getProperty(user, 'age')` returns `number`.",
        ),
        level: 'mid',
        kind: 'coding',
        followUps: [t('إزاي تعمل نفس الحاجة لـ nested path زي `\'address.city\'`؟', 'How would you support a nested path like `\'address.city\'`?')],
      },
      {
        q: t('يعني إيه type erasure وإيه تأثيره على الـ generics؟', 'What is type erasure and how does it affect generics?'),
        a: t(
          "كل الـ types بتتشال لما الكود يتحول لـ JavaScript. فمينفعش تعمل checks على T وقت الـ runtime. لو محتاج معلومات runtime لازم تبعت value حقيقي (constructor، schema، type guard function).",
          "All types are removed when compiling to JavaScript, so you cannot check T at runtime. If you need runtime information you must pass a real value (a constructor, a schema, a type-guard function).",
        ),
        level: 'mid',
        kind: 'concept',
        mistakes: [t('مقارنة TypeScript بـ C# أو Java اللي فيهم reified generics', 'Assuming TypeScript generics are reified like in C#')],
      },
    ],
    related: ['typescript-type-operators', 'typescript-utility-types', 'typescript-mapped-conditional', 'angular', 'react'],
    realWorld: [
      t('`useState<User | null>(null)` في React و `HttpClient.get<User[]>()` في Angular.', '`useState<User | null>(null)` in React and `HttpClient.get<User[]>()` in Angular.'),
      t('طبقة API typed: `ApiResponse<T>` و `Paginated<T>` مشتركين بين كل الـ endpoints.', 'A typed API layer: `ApiResponse<T>` and `Paginated<T>` shared across endpoints.'),
      t('Repositories generic في الـ backend: `Repository<User>`.', 'Generic repositories on the backend: `Repository<User>`.'),
    ],
  },

  // ───────────────────────────── Narrowing ─────────────────────────────
  {
    id: 'typescript-narrowing',
    title: t('الـ Narrowing والـ Type Guards والـ Discriminated Unions', 'Narrowing, Type Guards and Discriminated Unions'),
    summary: t(
      'إزاي TypeScript بيضيّق الـ union حسب الـ control flow: `typeof` و `instanceof` و `in` والـ equality، الـ custom type guards والـ assertion functions، والـ discriminated unions مع الـ exhaustive checks.',
      'How TypeScript narrows unions through control flow: `typeof`, `instanceof`, `in` and equality checks, custom type guards and assertion functions, and discriminated unions with exhaustive checks.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['typescript-unions-aliases', 'typescript-functions'],
    objectives: [
      t('تفهم الـ control-flow analysis وإزاي الـ type بيتغير من سطر للتاني', 'Understand control-flow analysis and how a type changes line by line'),
      t('تستخدم `typeof` و `instanceof` و `in` و truthiness صح', 'Use `typeof`, `instanceof`, `in` and truthiness correctly'),
      t('تكتب type predicates (`x is T`) و assertion functions', 'Write type predicates (`x is T`) and assertion functions'),
      t('تصمم discriminated unions وتعمل exhaustive check بـ `never`', 'Design discriminated unions with an exhaustive `never` check'),
    ],
    sections: [
      sec('what', t('يعني إيه Narrowing؟', 'What is narrowing?'), [
        p(
          "لما يكون عندك `string | number`، مش هتقدر تنده `.toUpperCase()` غير لما تثبت إنه string. الـ **narrowing** هو إن الـ compiler بيقرا الـ `if` و `return` و `switch` بتوعك ويضيّق الـ type جوه كل branch. ده اسمه **control-flow analysis** — مش لازم تعمل cast، الـ checks العادية بتاعة JavaScript كفاية.",
          "With a `string | number` you cannot call `.toUpperCase()` until you prove it is a string. **Narrowing** is the compiler reading your `if`, `return` and `switch` statements and shrinking the type inside each branch. This is **control-flow analysis** — no casts needed; ordinary JavaScript checks are enough.",
        ),
        code('typescript', `
          function formatId(id: string | number) {
            if (typeof id === 'number') {
              return id.toFixed(0);        // id: number
            }
            return id.toUpperCase();       // id: string
          }

          function printAll(items: string[] | string | null) {
            if (!items) return;            // removes null (and '')
            if (Array.isArray(items)) items.forEach((s) => console.log(s));
            else console.log(items);
          }
        `, {
          notes: [
            [3, 'جوه الـ if الـ type بقى `number`.', 'Inside the if the type is `number`.'],
            [5, 'بعد الـ return، الـ number اتشال فاضل `string`.', 'After the early return, `number` is removed and `string` remains.'],
            [9, 'خلي بالك: الـ truthiness check بيشيل كمان الـ empty string.', 'Careful: the truthiness check also removes the empty string.'],
          ],
        }),
        diagram(`
          flowchart TD
            A["id: string | number"] --> B{"typeof id === 'number'"}
            B -- "true" --> C["id: number"]
            B -- "false" --> D["id: string"]
        `, t('الـ type بيتقسم حسب الـ branch.', 'The type splits per branch.')),
      ]),
      sec('built-in-guards', t('الـ guards المدمجة', 'Built-in guards'), [
        table(
          [t('الـ Guard', 'Guard'), t('بيشتغل مع', 'Works with'), t('مثال', 'Example')],
          ['`typeof`', t('الـ primitives و function', 'Primitives and function'), "`typeof x === 'string'`"],
          ['`instanceof`', t('الـ classes', 'Classes'), '`err instanceof HttpError`'],
          ['`in`', t('أشكال objects مختلفة', 'Different object shapes'), "`'swim' in animal`"],
          [t('Equality', 'Equality'), t('literals و null', 'Literals and null'), "`x === null`, `kind === 'circle'`"],
          ['`Array.isArray`', t('arrays', 'Arrays'), '`Array.isArray(v)`'],
        ),
        code('typescript', `
          class HttpError extends Error {
            constructor(public status: number, message: string) { super(message); }
          }

          function handle(err: unknown) {
            if (err instanceof HttpError) return 'HTTP ' + err.status;
            if (err instanceof Error) return err.message;
            if (typeof err === 'string') return err;
            return 'Unknown error';
          }

          type Fish = { swim(): void };
          type Bird = { fly(): void };
          function move(a: Fish | Bird) {
            if ('swim' in a) a.swim();   // a: Fish
            else a.fly();                // a: Bird
          }
        `, {
          notes: [
            [5, '`catch (e)` في strict mode نوعه `unknown` — لازم تعمل narrowing.', 'In strict mode `catch (e)` is `unknown` — you must narrow it.'],
            [6, 'الترتيب مهم: الـ subclass قبل الـ base class.', 'Order matters: the subclass before the base class.'],
          ],
        }),
        warn(
          "`typeof null === 'object'` — دي غلطة تاريخية في JavaScript. عشان كده `if (typeof x === 'object')` مش بيشيل الـ `null`.",
          "`typeof null === 'object'` — a historical JavaScript quirk. So `if (typeof x === 'object')` does not remove `null`.",
        ),
      ]),
      sec('custom-guards', t('Custom type guards و assertion functions', 'Custom type guards and assertion functions'), [
        p(
          "لما الـ check معقد (مثلاً داتا جاية من API) اعمله في function ترجّع **type predicate** `value is User`. الـ compiler هيصدّقك — فلازم الـ check يبقى صح فعلاً. والـ **assertion function** (`asserts value is User`) بترمي error لو الشرط مش متحقق، فبعدها الـ type بيتضيّق في باقي الـ scope.",
          "When the check is complex (e.g. data from an API), put it in a function returning a **type predicate** `value is User`. The compiler trusts you — so the check must truly be correct. An **assertion function** (`asserts value is User`) throws if the condition fails, narrowing the type for the rest of the scope.",
        ),
        code('typescript', `
          interface User { id: number; email: string }

          function isUser(value: unknown): value is User {
            return (
              typeof value === 'object' && value !== null &&
              typeof (value as User).id === 'number' &&
              typeof (value as User).email === 'string'
            );
          }

          function assertIsDefined<T>(v: T): asserts v is NonNullable<T> {
            if (v === undefined || v === null) throw new Error('Expected value');
          }

          const data: unknown = JSON.parse('{"id":1,"email":"a@b.com"}');
          if (isUser(data)) console.log(data.email);

          const el = document.querySelector('#app');
          assertIsDefined(el);
          el.textContent = 'ready';           // el: Element (no null)

          const mixed = [1, null, 2, undefined];
          const clean = mixed.filter((x) => x != null); // TS 5.5+: number[]
        `, {
          notes: [
            [3, '`value is User` هو الـ predicate. لو رجعت true يبقى value نوعه User.', '`value is User` is the predicate: returning true means value is a User.'],
            [11, '`asserts v is ...` — مفيش return، بس لو عدت من غير throw يبقى الشرط متحقق.', '`asserts v is ...` — no return value; if it does not throw, the condition holds.'],
            [23, 'TypeScript 5.5 بقى يستنتج الـ type predicate لوحده من arrow functions بسيطة زي دي.', 'TypeScript 5.5 infers type predicates automatically from simple arrow functions like this.'],
          ],
          output: 'a@b.com',
        }),
        version(
          "TypeScript 5.5+: **inferred type predicates** — `arr.filter(x => x !== undefined)` بقت ترجّع array من غير `undefined`. قبل كده كنت محتاج تكتب `(x): x is T => ...`.",
          "TypeScript 5.5+: **inferred type predicates** — `arr.filter(x => x !== undefined)` now returns an array without `undefined`. Previously you had to write `(x): x is T => ...` yourself.",
        ),
      ]),
      sec('discriminated', t('الـ Discriminated unions', 'Discriminated unions'), [
        p(
          "أقوى pattern في TypeScript. كل عضو في الـ union فيه property مشتركة بقيمة literal مختلفة (الـ **discriminant**، غالباً `kind` أو `type` أو `status`). لما تعمل check عليها، TypeScript بيعرف بالظبط أنهي شكل معاك. ده نفس شكل الـ actions في Redux والـ state machines.",
          "The most powerful pattern in TypeScript. Each union member has a shared property with a distinct literal value (the **discriminant**, usually `kind`, `type` or `status`). Checking it tells TypeScript exactly which shape you have. It is the same shape as Redux actions and state machines.",
        ),
        code('typescript', `
          type RequestState<T> =
            | { status: 'idle' }
            | { status: 'loading' }
            | { status: 'success'; data: T }
            | { status: 'error'; error: string };

          function render(state: RequestState<string[]>): string {
            switch (state.status) {
              case 'idle':    return 'Press load';
              case 'loading': return 'Loading…';
              case 'success': return state.data.join(', ');
              case 'error':   return 'Failed: ' + state.error;
              default:        return assertNever(state);
            }
          }

          function assertNever(x: never): never {
            throw new Error('Unhandled case: ' + JSON.stringify(x));
          }

          console.log(render({ status: 'success', data: ['tea', 'koshary'] }));
        `, {
          notes: [
            [11, 'جوه `success` بس الـ `data` متاحة — مستحيل تقراها وانت في loading.', 'Only in `success` is `data` available — you cannot read it while loading.'],
            [13, 'الـ exhaustive check: لو ضفت status جديد ونسيته، `state` مش هيبقى `never` فـ compile error.', 'Exhaustive check: add a new status and forget it, and `state` is no longer `never` — compile error.'],
          ],
          output: 'tea, koshary',
        }),
        diagram(`
          stateDiagram-v2
            [*] --> idle
            idle --> loading: fetch()
            loading --> success: 200 OK
            loading --> error: failure
            error --> loading: retry
            success --> loading: refresh
        `, t('الـ discriminated union بيمثّل state machine من غير حالات مستحيلة.', 'A discriminated union models a state machine with no impossible states.')),
        best(
          "بدل `{ loading: boolean; data?: T; error?: string }` اللي بيسمح بحالات مستحيلة (loading و error مع بعض)، استخدم discriminated union. \"Make impossible states impossible\".",
          "Instead of `{ loading: boolean; data?: T; error?: string }`, which allows impossible combinations (loading and error together), use a discriminated union. \"Make impossible states impossible.\"",
        ),
        mistake(
          "الـ narrowing بيضيع جوه الـ callbacks لو الـ variable `let` واتغيّر بعدين، لأن الـ compiler مش عارف الـ callback هيتنده إمتى. خزّن القيمة في `const` قبل الـ callback.",
          "Narrowing is lost inside callbacks when the variable is a reassigned `let`, because the compiler cannot know when the callback runs. Copy the value into a `const` before the callback.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('بعد `if (typeof x === \'object\')` لـ `x: string | object | null` إيه الـ type؟', 'After `if (typeof x === \'object\')` for `x: string | object | null`, what is the type?'),
        options: [t('`object`', '`object`'), t('`object | null`', '`object | null`'), t('`string | object`', '`string | object`')],
        answer: 1,
        explanation: t('`typeof null` بيرجّع `\'object\'` فالـ null بيفضل.', '`typeof null` is `\'object\'`, so null remains.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه فايدة `assertNever(x: never)` في الـ default؟', 'What does `assertNever(x: never)` in the default branch achieve?'),
        options: [t('بيسرّع الـ switch', 'Speeds up the switch'), t('compile error لو فيه case ناقص', 'A compile error when a case is missing'), t('بيمنع الـ runtime errors كلها', 'Prevents all runtime errors')],
        answer: 1,
        explanation: t('لو فيه case مش متغطي، الـ type مش هيبقى `never` فمش هيتبعت.', 'If a case is unhandled, the type is not `never` and cannot be passed.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ type predicate `value is User` — مين المسؤول إنه يكون صح؟', 'Who is responsible for a `value is User` predicate being correct?'),
        options: [t('الـ compiler بيتحقق', 'The compiler verifies it'), t('انت — الـ compiler بيصدّقك', 'You — the compiler trusts you'), t('الـ runtime', 'The runtime')],
        answer: 1,
        explanation: t('الـ predicate وعد منك. لو الـ check غلط، الـ types هتكدب.', 'A predicate is your promise. If the check is wrong, the types lie.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Shapes بـ discriminated union', 'Shapes with a discriminated union'),
        difficulty: 'intermediate',
        requirements: [
          t('عرّف `Shape` = circle (radius) | rect (w, h) | triangle (base, height)', 'Define `Shape` = circle (radius) | rect (w, h) | triangle (base, height)'),
          t('اكتب `area(s: Shape)` بـ switch و exhaustive check', 'Write `area(s: Shape)` with a switch and an exhaustive check'),
        ],
        hints: [t('خلي `kind` هو الـ discriminant.', 'Use `kind` as the discriminant.')],
        solution: {
          lang: 'typescript',
          code: `type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'rect'; w: number; h: number }
  | { kind: 'triangle'; base: number; height: number };

function area(s: Shape): number {
  switch (s.kind) {
    case 'circle': return Math.PI * s.radius ** 2;
    case 'rect': return s.w * s.h;
    case 'triangle': return (s.base * s.height) / 2;
    default: {
      const never: never = s;
      throw new Error('Unknown shape ' + JSON.stringify(never));
    }
  }
}`,
        },
        explanation: t('الـ `kind` بيضيّق الـ type في كل case، والـ `never` بيضمن إن أي shape جديد لازم يتغطى.', '`kind` narrows the type in each case, and `never` forces every new shape to be handled.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين type guard و type assertion (`as`)؟', 'What is the difference between a type guard and a type assertion (`as`)?'),
        a: t(
          "الـ guard check حقيقي وقت الـ runtime والـ compiler بيضيّق الـ type بناءً عليه في الـ branch بس. الـ `as` مجرد أمر للـ compiler \"صدّقني\" من غير أي check، فلو غلط هتاخد crash. الـ guards أأمن، والـ `as` يتستخدم بحذر.",
          "A guard is a real runtime check and the compiler narrows only within the guarded branch. `as` just tells the compiler \"trust me\" with no check; if wrong, you crash later. Guards are safer; use `as` sparingly.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('صمم state لـ data fetching بحيث مايبقاش فيه حالات مستحيلة.', 'Design state for data fetching so impossible states cannot exist.'),
        a: t(
          "discriminated union على `status`: `idle | loading | success(data) | error(error)`. الـ data موجودة في success بس والـ error في error بس. الـ UI بيعمل switch مع exhaustive check، وأي status جديد بيكسر الـ build لحد ما يتغطى.",
          "A discriminated union on `status`: `idle | loading | success(data) | error(error)`. Data exists only in success and error only in error. The UI switches with an exhaustive check, so any new status breaks the build until handled.",
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إزاي تحتفظ بالـ data القديمة وانت بتعمل refresh؟', 'How would you keep stale data while refreshing?')],
      },
    ],
    related: ['typescript-unions-aliases', 'typescript-generics', 'typescript-type-operators', 'react'],
    realWorld: [
      t('Reducers في Redux و `useReducer` — الـ action union بـ `type` discriminant.', 'Redux and `useReducer` reducers — action unions discriminated by `type`.'),
      t('التعامل مع `catch (e: unknown)` في كل API call.', 'Handling `catch (e: unknown)` on every API call.'),
      t('Validation للـ webhooks والـ payloads الجاية من بره بـ type guards أو Zod.', 'Validating webhooks and external payloads with type guards or Zod.'),
    ],
  },

  // ─────────────────────── keyof / typeof / indexed ───────────────────────
  {
    id: 'typescript-type-operators',
    title: t('الـ Type Operators: keyof و typeof و Indexed Access و satisfies', 'Type Operators: keyof, typeof, Indexed Access and satisfies'),
    summary: t(
      'إزاي تشتق types من types تانية ومن values: `keyof`، `typeof` على مستوى الـ types، الـ indexed access `T[K]`، `as const`، و `satisfies` — عشان يبقى عندك مصدر حقيقة واحد.',
      'How to derive types from other types and from values: `keyof`, type-level `typeof`, indexed access `T[K]`, `as const` and `satisfies` — so you keep a single source of truth.',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['typescript-generics'],
    objectives: [
      t('تستخدم `keyof` عشان تجيب union الـ keys', 'Use `keyof` to get a union of keys'),
      t('تفرّق بين `typeof` بتاع JavaScript و `typeof` في مكان الـ type', 'Distinguish JavaScript `typeof` from type-position `typeof`'),
      t('تستخدم indexed access types (`T[\'k\']`, `T[number]`)', 'Use indexed access types (`T[\'k\']`, `T[number]`)'),
      t('تعرف إمتى تستخدم `satisfies` بدل الـ annotation', 'Know when to use `satisfies` instead of an annotation'),
    ],
    sections: [
      sec('keyof', t('الـ keyof', 'keyof'), [
        p(
          "`keyof T` بيديك union من أسماء الـ properties بتاعة T كـ literal types. ده أساس أي API بيقبل \"اسم field\" — sorting، forms، table columns.",
          "`keyof T` gives you a union of T's property names as literal types. It underpins every API that accepts \"a field name\" — sorting, forms, table columns.",
        ),
        code('typescript', `
          interface Product { id: number; name: string; price: number }

          type ProductKey = keyof Product;   // 'id' | 'name' | 'price'

          function sortBy<T>(items: T[], key: keyof T): T[] {
            return [...items].sort((a, b) => (a[key] > b[key] ? 1 : -1));
          }

          type Dict = { [k: string]: boolean };
          type DictKey = keyof Dict;          // string | number
        `, {
          notes: [
            [3, 'union من string literals.', 'A union of string literals.'],
            [10, 'مع string index signature النتيجة `string | number` لأن JavaScript بيحوّل الـ number keys لـ strings.', 'With a string index signature the result is `string | number` because JavaScript converts numeric keys to strings.'],
          ],
        }),
      ]),
      sec('typeof', t('الـ typeof على مستوى الـ types', 'Type-level typeof'), [
        p(
          "في مكان الـ value، `typeof x` بيرجّع string في الـ runtime (`'number'`). في مكان الـ **type**، `typeof x` بيرجّع الـ TypeScript type بتاع الـ variable. ده بيخليك تعرّف الـ value مرة واحدة وتشتق منه الـ type بدل ما تكتبهم مرتين.",
          "In value position, `typeof x` returns a runtime string (`'number'`). In **type** position, `typeof x` yields the TypeScript type of the variable. This lets you define a value once and derive its type instead of writing both.",
        ),
        code('typescript', `
          const defaultConfig = {
            apiUrl: 'https://api.example.com',
            retries: 3,
            features: { darkMode: true },
          };

          type Config = typeof defaultConfig;
          // { apiUrl: string; retries: number; features: { darkMode: boolean } }

          function createUser(name: string) { return { id: crypto.randomUUID(), name }; }
          type User = ReturnType<typeof createUser>;   // { id: string; name: string }

          const ROLES = ['admin', 'editor', 'viewer'] as const;
          type Role = (typeof ROLES)[number];           // 'admin' | 'editor' | 'viewer'
        `, {
          notes: [
            [7, '`typeof` هنا type-level: بياخد الـ type المستنتج من الـ object.', 'Type-level `typeof`: takes the inferred type of the object.'],
            [11, 'مينفعش تكتب `ReturnType<createUser>` — لازم `typeof` لأن `createUser` value مش type.', 'You cannot write `ReturnType<createUser>` — `createUser` is a value, so you need `typeof`.'],
            [14, '`as const` + `[number]` = union من العناصر. البديل المفضّل للـ enums.', '`as const` + `[number]` = a union of the elements. The preferred enum alternative.'],
          ],
        }),
        diagram(t(`
          flowchart LR
            V["const ROLES = [...] as const"] --> T1["typeof ROLES = readonly ['admin','editor','viewer']"]
            T1 --> T2["[number] ⇒ 'admin' | 'editor' | 'viewer'"]
            T2 --> U["type Role يتستخدم في كل حتة"]
        `, `
          flowchart LR
            V["const ROLES = [...] as const"] --> T1["typeof ROLES = readonly ['admin','editor','viewer']"]
            T1 --> T2["[number] ⇒ 'admin' | 'editor' | 'viewer'"]
            T2 --> U["type Role used everywhere"]
        `), t('مصدر حقيقة واحد: الـ array runtime والـ type مشتقين من نفس المكان.', 'Single source of truth: the runtime array and the type come from the same place.')),
      ]),
      sec('indexed-access', t('الـ Indexed access types', 'Indexed access types'), [
        p(
          "`T['key']` بيجيب type الـ property. وتقدر تبعت union: `T['a' | 'b']`، أو `T[keyof T]` لكل القيم، أو `T[number]` لعناصر array.",
          "`T['key']` looks up the type of a property. You can pass a union `T['a' | 'b']`, use `T[keyof T]` for all values, or `T[number]` for array elements.",
        ),
        code('typescript', `
          type ApiOrder = {
            id: string;
            customer: { name: string; address: { city: string } };
            items: { sku: string; qty: number }[];
          };

          type Customer = ApiOrder['customer'];
          type City = ApiOrder['customer']['address']['city'];  // string
          type OrderItem = ApiOrder['items'][number];          // { sku: string; qty: number }
          type Values = ApiOrder[keyof ApiOrder];
        `, {
          notes: [
            [9, '`[number]` بيجيب type العنصر الواحد من الـ array — مفيد جداً مع API responses من code generators.', '`[number]` extracts the element type of an array — very useful with generated API types.'],
          ],
        }),
        tip(
          "لو عندك types متولدة من OpenAPI أو GraphQL، بدل ما تعيد كتابة أجزاء منها، اشتقها بـ indexed access. لما الـ schema يتغير، كل حاجة تتحدّث لوحدها.",
          "If you have types generated from OpenAPI or GraphQL, derive parts with indexed access instead of rewriting them. When the schema changes, everything updates.",
        ),
      ]),
      sec('satisfies', t('الـ satisfies', 'satisfies'), [
        p(
          "الـ annotation `const x: T = ...` بيتأكد من الشكل بس **بيوسّع** الـ type لـ T فتخسر التفاصيل. الـ `as T` بيكدب. الـ `satisfies T` (TypeScript 4.9+) بيتأكد إن القيمة مطابقة لـ T **ومن غير** ما يغيّر الـ type المستنتج — فبتحافظ على الـ literals والـ keys الدقيقة.",
          "An annotation `const x: T = ...` checks the shape but **widens** the type to T, losing detail. `as T` lies. `satisfies T` (TypeScript 4.9+) checks the value against T **without** changing the inferred type — preserving literals and exact keys.",
        ),
        code('typescript', `
          type Route = { path: string; auth?: boolean };

          const routesAnnotated: Record<string, Route> = {
            home: { path: '/' },
            dashboard: { path: '/dashboard', auth: true },
          };
          routesAnnotated.settings;    // no error, type Route — key info lost

          const routes = {
            home: { path: '/' },
            dashboard: { path: '/dashboard', auth: true },
          } satisfies Record<string, Route>;

          routes.dashboard.path;       // OK
          // routes.settings;          // Error: Property 'settings' does not exist
          type RouteName = keyof typeof routes;   // 'home' | 'dashboard'
        `, {
          notes: [
            [7, 'مع الـ annotation، أي key مقبول لأن الـ type بقى `Record<string, Route>`.', 'With the annotation any key is accepted because the type became `Record<string, Route>`.'],
            [12, 'الـ `satisfies` بيعمل check (لو كتبت `pth` هيطلع error) ويسيب الـ type الدقيق.', '`satisfies` checks (a typo like `pth` errors) yet keeps the precise type.'],
          ],
        }),
        table(
          [t('الطريقة', 'Approach'), t('بيعمل check؟', 'Checks?'), t('الـ type الناتج', 'Resulting type')],
          ['`const x: T = v`', t('أيوه', 'Yes'), t('T (أوسع)', 'T (wider)')],
          ['`const x = v as T`', t('لأ تقريباً', 'Barely'), 'T'],
          ['`const x = v satisfies T`', t('أيوه', 'Yes'), t('الـ type الدقيق للـ v', 'The precise type of v')],
          ['`const x = v as const satisfies T`', t('أيوه', 'Yes'), t('readonly literals', 'Readonly literals')],
        ),
        mistake(
          "استخدام `as` عشان تسكّت error: `const user = {} as User` بيعدي وبعدين `user.email.length` بيضرب في الـ runtime. لو محتاج object ناقص، خلي الـ type `Partial<User>`.",
          "Using `as` to silence errors: `const user = {} as User` compiles, then `user.email.length` crashes at runtime. If the object is incomplete, type it as `Partial<User>`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`type R = (typeof ROLES)[number]` و `ROLES = [\'a\',\'b\'] as const` — R إيه؟', 'Given `ROLES = [\'a\',\'b\'] as const`, what is `(typeof ROLES)[number]`?'),
        options: [t('`string`', '`string`'), t("`'a' | 'b'`", "`'a' | 'b'`"), t('`string[]`', '`string[]`')],
        answer: 1,
        explanation: t('الـ `as const` بيحافظ على الـ literals، و `[number]` بيجيب union العناصر.', '`as const` keeps the literals and `[number]` yields the union of elements.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `ReturnType<myFn>` بيطلع error؟', 'Why does `ReturnType<myFn>` error?'),
        options: [t('لازم `ReturnType<typeof myFn>`', 'It must be `ReturnType<typeof myFn>`'), t('ReturnType مش موجودة', 'ReturnType does not exist'), t('لازم الـ function تبقى async', 'The function must be async')],
        answer: 0,
        explanation: t('`myFn` value، والـ generics بتاخد types.', '`myFn` is a value; generic arguments must be types.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه الميزة الأساسية لـ `satisfies`؟', 'What is the key benefit of `satisfies`?'),
        options: [t('بيعمل validation وقت الـ runtime', 'Runtime validation'), t('check من غير ما يوسّع الـ type المستنتج', 'Checks without widening the inferred type'), t('بيحوّل لـ readonly', 'Makes it readonly')],
        answer: 1,
        explanation: t('بتاخد الأمان والـ type الدقيق مع بعض.', 'You get both safety and the precise type.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Config للـ i18n بمصدر حقيقة واحد', 'A single-source-of-truth i18n config'),
        difficulty: 'intermediate',
        requirements: [
          t('`const LOCALES = [\'ar\', \'en\'] as const` واشتق منه `Locale`', 'Declare `const LOCALES = [\'ar\', \'en\'] as const` and derive `Locale`'),
          t('object للترجمات يتعمله check بـ `satisfies Record<Locale, Record<string, string>>`', 'A translations object checked with `satisfies Record<Locale, Record<string, string>>`'),
          t('`TranslationKey` = keys الترجمة الإنجليزي', '`TranslationKey` = keys of the English translations'),
        ],
        solution: {
          lang: 'typescript',
          code: `const LOCALES = ['ar', 'en'] as const;
type Locale = (typeof LOCALES)[number];

const messages = {
  en: { greeting: 'Hello', checkout: 'Checkout' },
  ar: { greeting: 'أهلاً', checkout: 'ادفع' },
} satisfies Record<Locale, Record<string, string>>;

type TranslationKey = keyof typeof messages.en; // 'greeting' | 'checkout'

function tr(locale: Locale, key: TranslationKey): string {
  return messages[locale][key];
}`,
        },
        explanation: t('لو ضفت locale جديد في الـ array ونسيت ترجمته، الـ satisfies هيطلع error. والـ keys متشتقة مش متكتبة مرتين.', 'Add a locale to the array without translations and `satisfies` errors; keys are derived, not duplicated.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين `typeof` في الـ JavaScript وفي الـ TypeScript type position.', 'Explain JavaScript `typeof` vs type-position `typeof`.'),
        a: t(
          "في الـ expression بيتنفذ وقت الـ runtime ويرجّع string زي `'object'`، وبيعمل narrowing. في الـ type position (`type T = typeof x`) بيشتغل وقت الـ compile بس ويرجّع الـ static type الكامل للـ variable، وبيتمسح من الـ output.",
          "In an expression it runs at runtime, returns a string such as `'object'`, and narrows. In type position (`type T = typeof x`) it works only at compile time, yields the full static type of the variable, and is erased from output.",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إمتى تستخدم `satisfies` بدل type annotation؟', 'When would you use `satisfies` instead of a type annotation?'),
        a: t(
          "لما عايز تتأكد إن الـ object مطابق لـ contract بس محتاج تحتفظ بالـ keys أو الـ literals الدقيقة — زي route maps، theme tokens، configs. الـ annotation بيوسّع الـ type وبيضيّع autocomplete للـ keys.",
          "When you want to verify an object against a contract but keep exact keys or literals — route maps, theme tokens, configs. An annotation widens the type and loses key autocomplete.",
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['typescript-utility-types', 'typescript-mapped-conditional', 'typescript-basic-types', 'typescript-generics'],
    realWorld: [
      t('Design tokens و theme objects بـ `as const satisfies Theme`.', 'Design tokens and theme objects with `as const satisfies Theme`.'),
      t('استخراج types من API types متولدة: `Paths[\'/orders\'][\'get\'][\'response\']`.', 'Extracting types from generated API types: `Paths[\'/orders\'][\'get\'][\'response\']`.'),
      t('`keyof` في table components عشان الـ columns تبقى typed.', '`keyof` in table components so columns are typed.'),
    ],
  },
];

export default lessons;
