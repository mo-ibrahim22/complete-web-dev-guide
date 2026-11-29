import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ───────────────────────────────────────────── 1. Intro
  {
    id: 'typescript-intro',
    title: t('مقدمة TypeScript: ليه وإزاي', 'Introduction to TypeScript: Why and How'),
    summary: t(
      'TypeScript هي JavaScript + نظام types بيشتغل وقت الـ compile بس، وبيمسك الـ bugs قبل ما توصل للمستخدم.',
      'TypeScript is JavaScript plus a static type system that runs only at compile time, catching bugs before they reach users.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['js-basics', 'js-advanced'],
    objectives: [
      t('تفهم TypeScript إيه وعلاقتها بـ JavaScript (superset)', 'Understand what TypeScript is and how it relates to JavaScript (a superset)'),
      t('تعرف إزاي الـ compiler بيعمل type checking وبعدين type erasure', 'Know how the compiler type-checks and then erases types'),
      t('تفرق بين الـ type annotation والـ type inference وتعرف إمتى تكتب type بإيدك', 'Distinguish type annotations from type inference and know when to write types by hand'),
      t('تفهم ليه TypeScript بتفرق جامد في الـ apps الكبيرة والفرق الكبيرة', 'Understand why TypeScript matters so much in large apps and large teams'),
      t('تشغل أول ملف TypeScript وتقرأ رسالة error من الـ compiler', 'Run your first TypeScript file and read a compiler error'),
    ],
    sections: [
      sec('what', t('TypeScript يعني إيه؟', 'What is TypeScript?'), [
        p(
          "بص، TypeScript لغة عملتها Microsoft سنة 2012، وهي **superset** من JavaScript: يعني أي كود JavaScript سليم هو أصلاً كود TypeScript سليم، وفوقه بتضيف حاجة واحدة كبيرة: **static types**. إنت بتوصف شكل الداتا (الـ object ده فيه إيه، الـ function دي بتاخد إيه وبترجع إيه)، والـ compiler `tsc` بيراجع الكود كله قبل ما يشتغل ويقولك لو فيه حاجة مش راكبة على بعض.",
          'TypeScript is a language created by Microsoft in 2012. It is a **superset** of JavaScript: every valid JavaScript program is already valid TypeScript, and on top of that it adds one big thing — **static types**. You describe the shape of your data (what an object contains, what a function accepts and returns), and the compiler `tsc` checks the whole program before it runs, telling you where things do not fit together.',
        ),
        p(
          "النقطة اللي لازم تبقى واضحة من الأول: المتصفح و Node.js **مش بيفهموا TypeScript**. الـ types بتتشال خالص (type erasure) والناتج JavaScript عادي. يعني TypeScript أداة وقت التطوير، مش runtime. مفيش أي type checking بيحصل وإنت الـ app شغال.",
          'One point must be clear from day one: browsers and Node.js **do not understand TypeScript types**. Types are removed completely (type erasure) and the output is plain JavaScript. TypeScript is a development-time tool, not a runtime: no type checking happens while the app is running.',
        ),
        code('typescript', `
          function greet(name: string): string {
            return "Hello, " + name.toUpperCase();
          }

          greet("Mona");   // OK
          greet(42);       // compile error
        `, {
          notes: [
            [1, 'الـ `: string` بعد الـ parameter اسمها type annotation، و `: string` بعد الأقواس هي الـ return type.', '`: string` after the parameter is a type annotation; `: string` after the parentheses is the return type.'],
            [6, 'الـ compiler بيرفض الـ call دي قبل ما الكود يشتغل أصلاً.', 'The compiler rejects this call before the code ever runs.'],
          ],
          output: "error TS2345: Argument of type 'number' is not assignable to parameter of type 'string'.",
        }),
        p(
          "ونفس الكود بعد الـ compile بيبقى JavaScript عادي جداً — الـ types اختفت:",
          'And the same code after compilation is ordinary JavaScript — the types are gone:',
        ),
        code('javascript', `
          function greet(name) {
            return "Hello, " + name.toUpperCase();
          }
          greet("Mona");
        `),
      ]),
      sec('why', t('ليه محتاجين TypeScript؟ (خصوصاً في الـ apps الكبيرة)', 'Why do we need TypeScript? (especially in large apps)'),
        [
          p(
            "JavaScript لغة dynamically typed: الـ variable ممكن يبقى string دلوقتي و number بعد شوية، والغلطات زي `undefined is not a function` أو `Cannot read properties of undefined` مش بتظهر غير وإنت شغال — وساعات عند المستخدم في الـ production. في مشروع صغير ده محتمل. لكن تخيل app فيه 300 ألف سطر و 40 developer: حد غير اسم field في الـ API response من `userName` لـ `username`. في JavaScript هتعرف لما حاجة تضرب. في TypeScript الـ compiler هيوريك **كل** مكان بيستخدم الاسم القديم في ثانية.",
            'JavaScript is dynamically typed: a variable can hold a string now and a number later, and errors like `undefined is not a function` or `Cannot read properties of undefined` only appear at runtime — sometimes in production, in front of users. In a small script that is tolerable. Now imagine a 300k-line app with 40 developers: someone renames an API response field from `userName` to `username`. In JavaScript you find out when something breaks. In TypeScript the compiler shows you **every** place that still uses the old name within a second.',
          ),
          h('TypeScript بتساعد الـ apps الكبيرة في إيه بالظبط؟', 'How exactly does TypeScript help large JavaScript apps?'),
          ul(
            ['**Refactoring آمن**: تغيير اسم أو شكل type بيكشف كل الأماكن المتأثرة. ده أهم سبب الشركات بتنقل لـ TypeScript.', '**Safe refactoring**: renaming or reshaping a type reveals every affected call site. This is the number-one reason companies migrate.'],
            ['**Types كـ documentation حية**: الـ function signature بتقولك بالظبط تبعت إيه وهترجع إيه، ومستحيل تبقى outdated زي الـ comments.', '**Types as living documentation**: a function signature tells you exactly what to pass and what you get back, and unlike comments it can never go stale.'],
            ['**Editor intelligence**: الـ autocomplete والـ go-to-definition والـ rename في VS Code كلها شغالة بالـ TypeScript language service — حتى في ملفات JS.', '**Editor intelligence**: autocomplete, go-to-definition and rename in VS Code are powered by the TypeScript language service — even for JS files.'],
            ['**عقود بين الفرق (contracts)**: الـ frontend والـ backend يتفقوا على types مشتركة للـ API، وأي كسر للعقد يبان فوراً.', '**Contracts between teams**: frontend and backend can share API types, so any breaking change surfaces immediately.'],
            ['**Onboarding أسرع**: الـ developer الجديد بيستكشف الـ codebase من خلال الـ types بدل ما يقرأ implementation كامل.', '**Faster onboarding**: new developers explore the codebase through its types instead of reading every implementation.'],
          ),
          info(
            "Angular مكتوب بـ TypeScript ومبيشتغلش من غيرها، و React و Next.js بيدعموها first-class. عشان كده هي المعيار في أي frontend حديث — شوف [[angular]] و [[react]].",
            'Angular is written in TypeScript and requires it, while React and Next.js support it first-class. That is why it is the default in modern frontend work — see [[angular]] and [[react]].',
          ),
        ]),
      sec('how', t('بتشتغل إزاي من جوه؟ الـ compiler pipeline', 'How does it work internally? The compiler pipeline'), [
        p(
          "الـ `tsc` بيعمل حاجتين منفصلتين تماماً: **type checking** (يحلل الكود ويطلع errors) و **emit** (يشيل الـ types ويطلع JavaScript). الحاجتين مستقلين: حتى لو فيه type errors، الـ `tsc` افتراضياً هيطلع JavaScript برضه (إلا لو فعلت `noEmitOnError`). والأدوات الحديثة زي Vite و esbuild بتعمل الـ emit بس (بتشيل الـ types بسرعة جداً) ومبتعملش type checking خالص — عشان كده بنشغل `tsc --noEmit` لوحده في الـ CI.",
          '`tsc` does two completely separate jobs: **type checking** (analyse the code and report errors) and **emit** (strip the types and produce JavaScript). They are independent: even with type errors, `tsc` emits JavaScript by default (unless you enable `noEmitOnError`). Modern tools like Vite and esbuild only do the emit part (stripping types very fast) and never type-check — which is why we run `tsc --noEmit` separately in CI.',
        ),
        diagram(`
          flowchart LR
            A["app.ts source"] --> B["Scanner + Parser"]
            B --> C["AST"]
            C --> D["Binder: symbols and scopes"]
            D --> E["Checker: type checking"]
            E --> F["Diagnostics: TS errors"]
            C --> G["Emitter: strip types"]
            G --> H["app.js + app.d.ts + source maps"]
        `, t('الـ checker والـ emitter شغالين على نفس الـ AST بس مستقلين عن بعض.', 'The checker and the emitter work on the same AST but are independent of each other.')),
        p(
          "الـ type system بتاع TypeScript **structural** مش nominal: يعني لو object عنده نفس الـ shape المطلوب، يبقى مقبول، حتى لو متعملش من نفس الـ class أو الـ interface. ده بيسموه أحياناً duck typing وقت الـ compile — \"لو بيمشي زي البطة وبيقول كاك يبقى بطة\".",
          "TypeScript's type system is **structural**, not nominal: if an object has the required shape it is accepted, even if it was not created from the same class or interface. This is sometimes called compile-time duck typing — \"if it walks like a duck and quacks like a duck, it is a duck\".",
        ),
        code('typescript', `
          interface Point { x: number; y: number }

          class Vector { constructor(public x: number, public y: number) {} }

          function length(p: Point) { return Math.hypot(p.x, p.y); }

          length({ x: 3, y: 4 });      // plain object literal: OK
          length(new Vector(6, 8));    // different class, same shape: OK
        `, {
          notes: [
            [3, 'الـ `public x` في الـ constructor بتعمل property تلقائياً (parameter property).', '`public x` in the constructor declares a property automatically (a parameter property).'],
            [8, '`Vector` مش implements `Point` بس مقبول لأن الـ shape متطابق.', '`Vector` does not implement `Point` but is accepted because the shape matches.'],
          ],
          output: '5\n10',
        }),
      ]),
      sec('annotations-inference', t('الـ Annotations والـ Inference', 'Annotations and inference'), [
        p(
          "مش محتاج تكتب type على كل حاجة. TypeScript عندها **type inference**: بتستنتج الـ type من القيمة. القاعدة العملية: سيب الـ inference يشتغل للـ local variables، واكتب annotations صريحة على **حدود** الكود: parameters الـ functions، الـ return types للـ public APIs، والـ data اللي جاية من برة (API، localStorage، JSON.parse).",
          'You do not need to annotate everything. TypeScript has **type inference**: it derives the type from the value. Practical rule: let inference handle local variables, and write explicit annotations at the **boundaries** of your code: function parameters, return types of public APIs, and data coming from outside (APIs, localStorage, `JSON.parse`).',
        ),
        code('typescript', `
          let count = 0;                 // inferred: number
          const status = "active";       // inferred: "active" (literal type)
          const tags = ["ts", "react"];  // inferred: string[]

          count = "ten";                 // error

          function add(a: number, b: number) {
            return a + b;                // return type inferred: number
          }

          const user = JSON.parse('{"name":"Ali"}');  // any - dangerous!
          const typedUser: { name: string } = JSON.parse('{"name":"Ali"}');
        `, {
          notes: [
            [2, 'الـ `const` مبيتغيرش، فـ TypeScript بتديله الـ literal type نفسه مش `string`.', 'A `const` can never change, so TypeScript gives it the literal type itself rather than `string`.'],
            [5, 'الـ type اتحدد من أول assignment ومينفعش يتغير.', 'The type was fixed by the first assignment and cannot change.'],
            [11, '`JSON.parse` بيرجع `any`، يعني الـ type checking اتقفل على المتغير ده.', '`JSON.parse` returns `any`, which switches off type checking for that variable.'],
            [12, 'الـ annotation هنا وعد منك إن الشكل كده — مش validation وقت الـ runtime.', 'The annotation here is your promise about the shape — not a runtime validation.'],
          ],
          output: "error TS2322: Type 'string' is not assignable to type 'number'.",
        }),
        warn(
          "خلي بالك: الـ types مش validation. لو الـ API رجع داتا شكلها مختلف عن الـ type بتاعك، TypeScript مش هتعرف. للـ data اللي جاية من برة استخدم runtime validation زي Zod أو Valibot واستنتج الـ type منها.",
          'Careful: types are not validation. If an API returns data that differs from your type, TypeScript cannot know. For external data use runtime validation such as Zod or Valibot and derive the type from the schema.',
        ),
      ]),
      sec('first-project', t('أول مشروع TypeScript', 'Your first TypeScript project'), [
        ol(
          ['ثبت الـ compiler في المشروع: `npm i -D typescript`.', 'Install the compiler locally: `npm i -D typescript`.'],
          ['اعمل `tsconfig.json` بـ `npx tsc --init`.', 'Create a `tsconfig.json` with `npx tsc --init`.'],
          ['اكتب `src/index.ts` وشغل `npx tsc` عشان يطلع JavaScript في `dist`.', 'Write `src/index.ts` and run `npx tsc` to emit JavaScript into `dist`.'],
          ['في الشغل الحقيقي غالباً هتستخدم Vite أو Next.js وهما بيتعاملوا مع الـ `.ts` لوحدهم.', 'In real projects you will usually use Vite or Next.js, which handle `.ts` files for you.'],
        ),
        code('bash', `
          npm init -y
          npm i -D typescript
          npx tsc --init
          npx tsc            # type-check + emit
          npx tsc --noEmit   # type-check only (CI)
          node --experimental-strip-types src/index.ts   # or simply: node src/index.ts on Node 23.6+
        `, {
          notes: [
            [5, 'ده اللي بتشغله في الـ CI مع أي bundler.', 'This is what you run in CI alongside any bundler.'],
            [6, 'Node الحديث يقدر يشيل الـ types بنفسه ويشغل الملف من غير build — بس من غير type checking.', 'Modern Node can strip types itself and run the file without a build step — but without type checking.'],
          ],
        }),
        version(
          "Node.js 23.6+ (وNode 22.18+) بيشغل ملفات `.ts` مباشرة عن طريق type stripping. وTypeScript 7 (النسخة المكتوبة بـ Go، اسمها Project Corsa) بتخلي الـ type checking أسرع بحوالي 10 مرات. التفاصيل في [[typescript-tsconfig]].",
          'Node.js 23.6+ (and 22.18+) runs `.ts` files directly via type stripping. TypeScript 7 (the native Go port, Project Corsa) makes type checking roughly 10x faster. Details in [[typescript-tsconfig]].',
        ),
      ]),
      sec('compare', t('TypeScript مقارنة بالبدائل', 'TypeScript compared with alternatives'), [
        table(
          [t('الجانب', 'Aspect'), 'JavaScript', t('JavaScript + JSDoc', 'JavaScript + JSDoc'), 'TypeScript'],
          [t('وقت اكتشاف الغلطات', 'When errors are found'), t('وقت التشغيل', 'Runtime'), t('في الـ editor لو فعلت `// @ts-check`', 'In the editor with `// @ts-check`'), t('وقت الـ compile وفي الـ editor', 'Compile time and in the editor')],
          [t('Build step', 'Build step'), t('مش محتاج', 'None'), t('مش محتاج', 'None'), t('محتاج (أو type stripping)', 'Required (or type stripping)')],
          [t('قوة الـ type system', 'Type-system power'), t('مفيش', 'None'), t('متوسطة ومطولة', 'Medium, verbose'), t('كاملة: generics، conditional types...', 'Full: generics, conditional types...')],
          [t('مناسب لـ', 'Best for'), t('scripts صغيرة', 'Small scripts'), t('libraries عايزة تفضل JS', 'Libraries that want to stay JS'), t('أي app متوسط أو كبير', 'Any medium or large app')],
        ),
        mistake(
          "غلطة شائعة إنك تفتكر إن TypeScript بتخلي الكود أبطأ أو أكبر. الـ types بتتشال بالكامل؛ الـ JavaScript الناتج تقريباً نفس اللي كنت هتكتبه بإيدك.",
          'A common misconception is that TypeScript makes code slower or bigger. Types are erased entirely; the emitted JavaScript is essentially what you would have written by hand.',
        ),
        mistake(
          "إنك تحط `any` في كل حتة عشان الـ errors تسكت. كده إنت دفعت تمن TypeScript ومخدتش الفايدة. استخدم `unknown` واعمل narrowing (هنشوفه في [[typescript-basic-types]]).",
          'Sprinkling `any` everywhere to silence errors. You pay the cost of TypeScript and get none of the benefit. Use `unknown` and narrow it (see [[typescript-basic-types]]).',
        ),
        best(
          "فعل `strict: true` من أول يوم في أي مشروع جديد. تفعيله بعدين على codebase كبير بيطلع آلاف الـ errors مرة واحدة.",
          'Enable `strict: true` from day one in every new project. Turning it on later in a large codebase surfaces thousands of errors at once.',
        ),
        tip(
          "اعمل hover على أي variable في VS Code عشان تشوف الـ type اللي TypeScript استنتجته — دي أسرع طريقة تتعلم بيها الـ inference.",
          'Hover any variable in VS Code to see the type TypeScript inferred — the fastest way to learn how inference works.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي بيحصل للـ types لما TypeScript تتحول لـ JavaScript؟', 'What happens to types when TypeScript compiles to JavaScript?'),
        options: [t('بتتحول لـ runtime checks', 'They become runtime checks'), t('بتتشال خالص (type erasure)', 'They are removed entirely (type erasure)'), t('بتتحفظ في comments', 'They are kept as comments'), t('المتصفح بيقرأها', 'The browser reads them')],
        answer: 1,
        explanation: t('TypeScript بتعمل type erasure: الـ JavaScript الناتج مفيهوش أي معلومات types.', 'TypeScript performs type erasure: the emitted JavaScript contains no type information.'),
        difficulty: 'beginner',
      },
      {
        q: t('الـ type بتاع `const status = "active"` هيبقى إيه؟', 'What is the type of `const status = "active"`?'),
        options: [t('`string`', '`string`'), t('`any`', '`any`'), t('`"active"`', '`"active"`'), t('`String`', '`String`')],
        answer: 2,
        explanation: t('الـ const مبيتغيرش، فبياخد الـ literal type `"active"`.', 'A const cannot be reassigned, so it gets the literal type `"active"`.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه بنشغل `tsc --noEmit` في الـ CI لما بنستخدم Vite؟', 'Why do we run `tsc --noEmit` in CI when using Vite?'),
        options: [t('عشان Vite مبيعملش type checking، بيشيل الـ types بس', 'Because Vite only strips types and never type-checks'), t('عشان Vite مبيعرفش يقرأ `.ts`', 'Because Vite cannot read `.ts` files'), t('عشان الـ build يبقى أصغر', 'To make the bundle smaller'), t('مش محتاجين', 'It is not needed')],
        answer: 0,
        explanation: t('esbuild/Vite بيعملوا transpile بس؛ الـ type checking لازم `tsc` يعمله.', 'esbuild/Vite only transpile; type checking must be done by `tsc`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('الـ type system بتاع TypeScript نوعه إيه؟', "What kind of type system does TypeScript have?"),
        options: [t('Nominal', 'Nominal'), t('Structural', 'Structural'), t('Dynamic', 'Dynamic'), t('مفيش', 'None')],
        answer: 1,
        explanation: t('Structural: التوافق بيتحدد بالـ shape مش بالاسم.', 'Structural: compatibility is decided by shape, not by name.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حوّل function من JavaScript لـ TypeScript', 'Convert a JavaScript function to TypeScript'),
        difficulty: 'beginner',
        requirements: [
          t('اكتب function اسمها `formatPrice` بتاخد `amount` رقم و `currency` اختياري default `"EGP"`.', 'Write `formatPrice` taking a numeric `amount` and an optional `currency` defaulting to `"EGP"`.'),
          t('ترجع string زي `"150.00 EGP"`.', 'Return a string such as `"150.00 EGP"`.'),
          t('اكتب الـ return type صراحة.', 'Write the return type explicitly.'),
        ],
        hints: [t('استخدم `toFixed(2)`.', 'Use `toFixed(2)`.'), t('الـ default value بيخلي الـ parameter اختياري تلقائياً.', 'A default value makes a parameter optional automatically.')],
        expected: t('`formatPrice(150)` ترجع `"150.00 EGP"` و `formatPrice("150")` تطلع compile error.', '`formatPrice(150)` returns `"150.00 EGP"` and `formatPrice("150")` is a compile error.'),
        solution: {
          lang: 'typescript',
          code: `function formatPrice(amount: number, currency: string = "EGP"): string {
  return \`\${amount.toFixed(2)} \${currency}\`;
}

console.log(formatPrice(150));        // "150.00 EGP"
console.log(formatPrice(9.5, "USD")); // "9.50 USD"
// formatPrice("150");                // error TS2345`,
        },
        explanation: t(
          'الـ annotation على `amount` بيمنع تبعت string، والـ default بيخلي `currency` نوعه `string` واختياري، والـ return type الصريح بيحمي الـ API لو حد عدل الـ implementation.',
          'The annotation on `amount` blocks strings, the default makes `currency` an optional `string`, and the explicit return type protects the public API if someone changes the implementation.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين TypeScript و JavaScript؟ وهل TypeScript بتعمل type checking وقت الـ runtime؟', 'What is the difference between TypeScript and JavaScript? Does TypeScript check types at runtime?'),
        a: t(
          'TypeScript superset من JavaScript بتضيف static types. الـ checking بيحصل وقت الـ compile بس، وبعدها الـ types بتتشال (type erasure). عشان كده لأي داتا جاية من برة لازم runtime validation زي Zod.',
          'TypeScript is a superset of JavaScript that adds static types. Checking happens only at compile time; afterwards types are erased. For any external data you still need runtime validation such as Zod.',
        ),
        level: 'beginner',
        kind: 'concept',
        followUps: [t('يعني إيه structural typing؟', 'What does structural typing mean?'), t('إزاي تتأكد إن response الـ API مطابق للـ type؟', 'How do you ensure an API response matches its type?')],
        mistakes: [t('إنك تقول إن TypeScript بتمنع كل الـ runtime errors.', 'Claiming TypeScript prevents all runtime errors.')],
      },
      {
        q: t('إزاي تنقل codebase كبير من JavaScript لـ TypeScript؟', 'How would you migrate a large JavaScript codebase to TypeScript?'),
        a: t(
          'تدريجياً: فعل `allowJs` و `checkJs`، حوّل الملفات من الـ leaves (utilities) للـ core، ابدأ بإعدادات أخف وبعدين فعل `strict` flag ورا flag، واستخدم `@ts-expect-error` مؤقتاً مع tickets. التفاصيل في [[typescript-tsconfig]].',
          'Incrementally: enable `allowJs` and `checkJs`, convert files from the leaves (utilities) towards the core, start with looser settings and turn on `strict` flags one at a time, and use `@ts-expect-error` temporarily with tracking tickets. Details in [[typescript-tsconfig]].',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إيه الفرق بين `@ts-ignore` و `@ts-expect-error`؟', 'What is the difference between `@ts-ignore` and `@ts-expect-error`?')],
        mistakes: [t('Big-bang rewrite بيوقف الـ features لشهور.', 'A big-bang rewrite that freezes feature work for months.')],
      },
    ],
    related: ['typescript-basic-types', 'typescript-tsconfig', 'js-advanced', 'angular', 'react'],
    realWorld: [
      t('Angular و NestJS مكتوبين بالكامل بـ TypeScript.', 'Angular and NestJS are written entirely in TypeScript.'),
      t('VS Code نفسه مكتوب بـ TypeScript وفيه ملايين السطور.', 'VS Code itself is written in TypeScript with millions of lines.'),
      t('Airbnb قالوا إن 38% من الـ bugs اللي حللوها كان ممكن TypeScript تمنعها.', 'Airbnb reported that 38% of the bugs they analysed could have been prevented by TypeScript.'),
    ],
  },

  // ───────────────────────────────────────────── 2. Basic types
  {
    id: 'typescript-basic-types',
    title: t('الـ Types الأساسية: primitives و arrays و tuples و enums', 'Basic Types: Primitives, Arrays, Tuples and Enums'),
    summary: t(
      'كل الـ types الأساسية: primitives، arrays، tuples، enums وبديلها `as const`، والفرق المهم بين any و unknown و never و void.',
      'All the building-block types: primitives, arrays, tuples, enums and the `as const` alternative, plus the crucial differences between any, unknown, never and void.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    prerequisites: ['typescript-intro'],
    objectives: [
      t('تستخدم الـ primitives والـ arrays والـ tuples صح', 'Use primitives, arrays and tuples correctly'),
      t('تفهم الـ enums وليه كتير من الفرق بتفضل `as const` objects', 'Understand enums and why many teams prefer `as const` objects'),
      t('تفرق بين `any` و `unknown` وتعرف إمتى تستخدم كل واحد', 'Distinguish `any` from `unknown` and know when to use each'),
      t('تفهم `never` و `void` ودورهم', 'Understand `never` and `void` and their roles'),
      t('تفهم الـ literal types والـ widening', 'Understand literal types and widening'),
    ],
    sections: [
      sec('primitives', t('الـ Primitives', 'Primitives'), [
        p(
          "الـ primitive types في TypeScript هي نفس اللي في JavaScript: `string`، `number` (مفيش int و float منفصلين)، `boolean`، `bigint`، `symbol`، `null`، `undefined`. دايماً اكتبهم بحروف صغيرة؛ الـ `String` و `Number` بالكابيتال دول wrapper objects ومش المفروض تستخدمهم كـ types.",
          'TypeScript primitive types mirror JavaScript: `string`, `number` (no separate int/float), `boolean`, `bigint`, `symbol`, `null` and `undefined`. Always write them in lowercase; capitalised `String` and `Number` are wrapper objects and should not be used as types.',
        ),
        code('typescript', `
          let title: string = "TypeScript";
          let price: number = 99.5;
          let isPublished: boolean = true;
          let big: bigint = 9007199254740993n;
          let id: symbol = Symbol("id");
          let nothing: null = null;
          let notSet: undefined = undefined;

          let middleName: string | null = null;  // with strictNullChecks
          middleName = "Ahmed";
        `, {
          notes: [
            [4, 'الـ `n` في الآخر بتعمل bigint، أكبر من `Number.MAX_SAFE_INTEGER`.', 'The `n` suffix creates a bigint, larger than `Number.MAX_SAFE_INTEGER`.'],
            [9, 'مع `strict`، الـ `null` مش مسموح غير لو قلته صراحة في الـ type.', 'Under `strict`, `null` is only allowed when stated explicitly in the type.'],
          ],
        }),
      ]),
      sec('arrays-tuples', t('الـ Arrays والـ Tuples', 'Arrays and tuples'), [
        p(
          "الـ array type ليه كتابتين متساويتين: `number[]` أو `Array<number>`. الـ **tuple** بقى array بطول ثابت وكل مكان فيه ليه type معين — زي `useState` في React اللي بترجع `[value, setter]`.",
          'Array types have two equivalent spellings: `number[]` or `Array<number>`. A **tuple** is an array with a fixed length where each position has its own type — like React\'s `useState`, which returns `[value, setter]`.',
        ),
        code('typescript', `
          const scores: number[] = [90, 85];
          const names: Array<string> = ["Ali", "Sara"];
          const matrix: number[][] = [[1, 2], [3, 4]];

          let point: [number, number] = [30.04, 31.23];
          let entry: [key: string, value: number] = ["age", 30];
          let optionalTail: [string, number?] = ["only"];
          let rest: [string, ...number[]] = ["sum", 1, 2, 3];

          const frozen: readonly string[] = ["a", "b"];
          frozen.push("c");
        `, {
          notes: [
            [5, 'tuple بعنصرين؛ لو بعت 3 عناصر هيطلع error.', 'A two-element tuple; passing three elements is an error.'],
            [6, 'Labeled tuple: الأسماء للتوثيق وبتظهر في الـ autocomplete بس.', 'A labeled tuple: the names are documentation and show up in autocomplete only.'],
            [8, 'Rest element: أول عنصر string والباقي numbers بأي عدد.', 'Rest element: first a string, then any number of numbers.'],
            [11, '`readonly` بيشيل الـ methods اللي بتعدل زي `push`.', '`readonly` removes mutating methods like `push`.'],
          ],
          output: "error TS2339: Property 'push' does not exist on type 'readonly string[]'.",
        }),
      ]),
      sec('literal-widening', t('الـ Literal types والـ Widening', 'Literal types and widening'), [
        p(
          "الـ literal type هو type قيمته واحدة بس: `\"GET\"` أو `404` أو `true`. لما تعمل `let method = \"GET\"`، TypeScript بتعمل **widening** للـ type لـ `string` لأن الـ `let` ممكن يتغير. مع `const` بيفضل `\"GET\"`. ولو عايز object أو array يفضل literal بالكامل وreadonly، استخدم `as const`.",
          'A literal type has exactly one value: `"GET"`, `404` or `true`. When you write `let method = "GET"`, TypeScript **widens** the type to `string` because a `let` may change. With `const` it stays `"GET"`. To keep an entire object or array literal and readonly, use `as const`.',
        ),
        code('typescript', `
          let a = "GET";            // string
          const b = "GET";          // "GET"

          const config = { method: "GET", retries: 3 };
          // { method: string; retries: number }

          const frozenConfig = { method: "GET", retries: 3 } as const;
          // { readonly method: "GET"; readonly retries: 3 }

          function request(method: "GET" | "POST") {}
          request(config.method);        // error: string is not "GET" | "POST"
          request(frozenConfig.method);  // OK
        `, {
          notes: [
            [4, 'الـ properties جوه object بتعمل widening حتى لو الـ object نفسه `const`.', 'Properties inside an object widen even when the object itself is `const`.'],
            [7, '`as const` بيوقف الـ widening ويخلي كل حاجة `readonly`.', '`as const` stops widening and makes everything `readonly`.'],
            [11, 'ده سبب شائع لـ errors مع الـ union types.', 'A common source of errors with union types.'],
          ],
          output: "error TS2345: Argument of type 'string' is not assignable to parameter of type '\"GET\" | \"POST\"'.",
        }),
      ]),
      sec('enums', t('الـ Enums وبديلها `as const`', 'Enums and the `as const` alternative'), [
        p(
          "الـ `enum` من الحاجات القليلة في TypeScript اللي **مش بتتشال** وقت الـ compile — بتطلع JavaScript object حقيقي. الـ numeric enums ليها reverse mapping وبتقبل أي number (مشكلة في الـ type safety قبل TS 5.0). الـ string enums أأمن.",
          '`enum` is one of the few TypeScript features that is **not erased** — it emits a real JavaScript object. Numeric enums have reverse mappings and historically accepted any number (a type-safety hole before TS 5.0). String enums are safer.',
        ),
        code('typescript', `
          enum Direction { Up, Down }             // numeric: Up = 0, Down = 1
          enum Status { Active = "ACTIVE", Banned = "BANNED" }

          console.log(Direction.Up, Direction[0]); // reverse mapping
          console.log(Status.Active);

          // Preferred modern alternative:
          const Role = { Admin: "admin", Editor: "editor", Viewer: "viewer" } as const;
          type Role = (typeof Role)[keyof typeof Role];   // "admin" | "editor" | "viewer"

          function can(role: Role) { return role !== "viewer"; }
          can(Role.Admin);   // OK
          can("editor");     // also OK - plain strings work
        `, {
          notes: [
            [4, 'الـ numeric enum بيعمل mapping في الاتجاهين.', 'A numeric enum maps in both directions.'],
            [8, 'object عادي + `as const` = قيم literal و readonly.', 'A plain object + `as const` = readonly literal values.'],
            [9, 'بنستخرج union من القيم؛ نفس الاسم ممكن يبقى value و type في نفس الوقت.', 'We derive a union from the values; the same name can be both a value and a type.'],
            [13, 'ميزة كبيرة: الـ string literal العادي مقبول، عكس الـ string enum.', 'A big plus: plain string literals are accepted, unlike with a string enum.'],
          ],
          output: '0 Up\nACTIVE',
        }),
        table(
          [t('الجانب', 'Aspect'), 'enum', t('`as const` object + union', '`as const` object + union')],
          [t('الـ runtime output', 'Runtime output'), t('object متولد (ومش tree-shakable بسهولة)', 'Generated object (not easily tree-shaken)'), t('object عادي كتبته إنت', 'A plain object you wrote')],
          [t('بيشتغل مع type stripping (`erasableSyntaxOnly`)', 'Works with type stripping (`erasableSyntaxOnly`)'), t('لأ', 'No'), t('أيوه', 'Yes')],
          [t('تقبل string literal مباشر', 'Accepts a raw string literal'), t('لأ (string enum)', 'No (string enum)'), t('أيوه', 'Yes')],
          [t('Reverse mapping', 'Reverse mapping'), t('أيوه للـ numeric', 'Yes for numeric'), t('تعملها بإيدك لو محتاجها', 'Build it yourself if needed')],
        ),
        version(
          "TypeScript 5.8 ضافت `erasableSyntaxOnly` اللي بيمنع الـ enums والـ namespaces والـ parameter properties، عشان الكود يشتغل مع Node type stripping. ده سبب إضافي لتفضيل `as const`.",
          'TypeScript 5.8 added `erasableSyntaxOnly`, which forbids enums, namespaces and parameter properties so code runs under Node type stripping. Another reason to prefer `as const`.',
        ),
      ]),
      sec('special-types', t('any و unknown و never و void', 'any, unknown, never and void'), [
        p(
          "الأربعة دول بيتلخبطوا كتير. فكر فيهم كده: `any` = \"اقفل الـ type checker\"؛ `unknown` = \"معرفش ده إيه، ومش هسمحلك تعمل بيه حاجة غير لما تتأكد\"؛ `void` = \"الـ function دي مبترجعش قيمة مفيدة\"؛ `never` = \"ده مستحيل يحصل\" (function بترمي error دايماً، أو branch مش ممكن توصله).",
          'These four are frequently confused. Think of them like this: `any` = "turn off the type checker"; `unknown` = "I do not know what this is, and you cannot use it until you check"; `void` = "this function returns nothing useful"; `never` = "this cannot happen" (a function that always throws, or an unreachable branch).',
        ),
        code('typescript', `
          let a: any = "hello";
          a.foo.bar();               // compiles, crashes at runtime

          let u: unknown = JSON.parse('"hello"');
          u.toUpperCase();           // error: 'u' is of type 'unknown'
          if (typeof u === "string") {
            u.toUpperCase();         // OK after narrowing
          }

          function log(msg: string): void { console.log(msg); }

          function fail(message: string): never {
            throw new Error(message);
          }
        `, {
          notes: [
            [2, '`any` بيعدي أي حاجة — والـ bug بيظهر عند المستخدم.', '`any` lets anything through — the bug shows up in front of the user.'],
            [5, '`unknown` بيجبرك تتحقق الأول.', '`unknown` forces you to check first.'],
            [6, 'ده narrowing — شرحه بالتفصيل في [[typescript-narrowing]].', 'This is narrowing — explained in depth in [[typescript-narrowing]].'],
            [12, 'الـ `never` هنا معناه إن الـ function عمرها ما بترجع بشكل طبيعي.', 'Here `never` means the function never returns normally.'],
          ],
          output: "error TS18046: 'u' is of type 'unknown'.",
        }),
        diagram(`
          flowchart TB
            U["unknown - top type: every value fits"] --> S["string"]
            U --> N["number"]
            U --> O["object"]
            S --> L1["literal 'a'"]
            N --> L2["literal 1"]
            L1 --> NV["never - bottom type: no value fits"]
            L2 --> NV
            A["any - escapes the hierarchy entirely"]
        `, t('`unknown` فوق كل الـ types، و `never` تحتهم كلهم، و `any` بره النظام خالص.', '`unknown` sits above every type, `never` below every type, and `any` escapes the system entirely.')),
        table(
          ['Type', t('تقدر تحط فيه إيه', 'What can be assigned to it'), t('تقدر تعمل بيه إيه', 'What you can do with it'), t('استخدامه', 'Use it for')],
          ['any', t('أي حاجة', 'Anything'), t('أي حاجة (من غير checks)', 'Anything (no checks)'), t('migration مؤقت بس', 'Temporary migration only')],
          ['unknown', t('أي حاجة', 'Anything'), t('ولا حاجة لحد ما تعمل narrowing', 'Nothing until you narrow'), t('داتا من برة، catch errors', 'External data, caught errors')],
          ['void', t('`undefined`', '`undefined`'), t('مفيش', 'Nothing'), t('return type لـ functions مبترجعش', 'Return type of functions returning nothing')],
          ['never', t('ولا حاجة', 'Nothing'), t('—', '—'), t('exhaustiveness، functions بترمي دايماً', 'Exhaustiveness, always-throwing functions')],
        ),
        mistake(
          "استخدام `any` عشان \"مش عارف الـ type\". الصح `unknown`: نفس المرونة في الاستقبال، بس مع أمان في الاستخدام.",
          'Using `any` because "I do not know the type". The correct choice is `unknown`: equally flexible on input, but safe on use.',
        ),
        best(
          "فعل `useUnknownInCatchVariables` (جزء من `strict`) عشان الـ `catch (e)` يبقى `unknown` وتضطر تتحقق `e instanceof Error`.",
          'Keep `useUnknownInCatchVariables` (part of `strict`) so `catch (e)` is `unknown` and you must check `e instanceof Error`.',
        ),
        mistake(
          "إنك تستخدم `Object` أو `{}` كـ type لـ \"أي object\". الـ `{}` معناه أي قيمة غير null/undefined (حتى string). لـ \"أي object\" استخدم `object` أو `Record<string, unknown>`.",
          'Using `Object` or `{}` to mean "any object". `{}` means any non-nullish value (even a string). For "any object" use `object` or `Record<string, unknown>`.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي واحد بيجبرك تعمل check قبل ما تستخدم القيمة؟', 'Which type forces you to check before using the value?'),
        options: [t('`any`', '`any`'), t('`unknown`', '`unknown`'), t('`void`', '`void`'), t('`object`', '`object`')],
        answer: 1,
        explanation: t('`unknown` بيقبل أي قيمة بس مش بيسمحلك تعمل أي operation عليها قبل الـ narrowing.', '`unknown` accepts any value but allows no operation on it before narrowing.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه الـ type بتاع `let x = [1, "a"]`؟', 'What is the type of `let x = [1, "a"]`?'),
        options: [t('`[number, string]`', '`[number, string]`'), t('`(string | number)[]`', '`(string | number)[]`'), t('`any[]`', '`any[]`'), t('`readonly [1, "a"]`', '`readonly [1, "a"]`')],
        answer: 1,
        explanation: t('الـ array literals بتتستنتج كـ arrays مش tuples. لو عايز tuple اكتبه صراحة أو استخدم `as const`.', 'Array literals are inferred as arrays, not tuples. Annotate explicitly or use `as const` for a tuple.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه فرق كتير بيفضلوا `as const` objects على الـ enums؟', 'Why do many teams prefer `as const` objects over enums?'),
        options: [t('عشان الـ enums deprecated', 'Enums are deprecated'), t('عشان هي JavaScript عادي، بتشتغل مع type stripping، وبتقبل string literals', 'They are plain JavaScript, work with type stripping and accept string literals'), t('عشان أسرع في الـ runtime', 'They are faster at runtime'), t('عشان الـ enums مبتشتغلش في React', 'Enums do not work in React')],
        answer: 1,
        explanation: t('الـ enums مش deprecated، بس الـ `as const` بيتجنب الـ runtime code الخاص وبيتوافق مع `erasableSyntaxOnly`.', 'Enums are not deprecated, but `as const` avoids special runtime code and is compatible with `erasableSyntaxOnly`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('function دايماً بترمي error، الـ return type المناسب ليها؟', 'A function that always throws should return what?'),
        options: [t('`void`', '`void`'), t('`undefined`', '`undefined`'), t('`never`', '`never`'), t('`unknown`', '`unknown`')],
        answer: 2,
        explanation: t('`never` معناه إن الـ function مبترجعش أبداً بشكل طبيعي.', '`never` means the function never returns normally.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Safe JSON parser', 'Safe JSON parser'),
        difficulty: 'intermediate',
        requirements: [
          t('اكتب `parseUser(json: string)` بترجع `{ name: string; age: number } | null`.', 'Write `parseUser(json: string)` returning `{ name: string; age: number } | null`.'),
          t('استخدم `unknown` بدل `any` للناتج بتاع `JSON.parse`.', 'Use `unknown` instead of `any` for the result of `JSON.parse`.'),
          t('اتحقق من الـ shape قبل ما ترجع.', 'Validate the shape before returning.'),
        ],
        hints: [t('`typeof data === "object" && data !== null`', '`typeof data === "object" && data !== null`'), t('استخدم `"name" in data`.', 'Use `"name" in data`.')],
        expected: t('`parseUser(\'{"name":"Ali","age":30}\')` ترجع object، و `parseUser("42")` ترجع `null`.', '`parseUser(\'{"name":"Ali","age":30}\')` returns the object and `parseUser("42")` returns `null`.'),
        solution: {
          lang: 'typescript',
          code: `type User = { name: string; age: number };

function parseUser(json: string): User | null {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return null;
  }
  if (
    typeof data === "object" && data !== null &&
    "name" in data && typeof data.name === "string" &&
    "age" in data && typeof data.age === "number"
  ) {
    return { name: data.name, age: data.age };
  }
  return null;
}`,
        },
        explanation: t(
          'الـ `unknown` بيجبرنا نتحقق من كل field. بعد الـ `in` والـ `typeof` checks، TypeScript بتعرف إن `data.name` string. في المشاريع الكبيرة Zod بيعمل نفس الشغل ده بشكل declarative.',
          '`unknown` forces us to check each field. After the `in` and `typeof` checks TypeScript knows `data.name` is a string. In large projects Zod does the same job declaratively.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `any` و `unknown`؟', 'What is the difference between `any` and `unknown`?'),
        a: t(
          'الاتنين بيقبلوا أي قيمة. `any` بيقفل الـ type checking ويسمح بأي operation ويتسرب لكل حاجة بيلمسها. `unknown` هو الـ type-safe top type: لازم تعمل narrowing (typeof، instanceof، type guard) قبل أي استخدام.',
          'Both accept any value. `any` disables type checking, allows any operation and leaks into everything it touches. `unknown` is the type-safe top type: you must narrow it (typeof, instanceof, a type guard) before using it.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى ممكن يبقى `any` مقبول؟', 'When might `any` be acceptable?'), t('الـ type بتاع `e` في `catch (e)` إيه؟', 'What is the type of `e` in `catch (e)`?')],
        mistakes: [t('تقول إن `unknown` و `any` نفس الحاجة.', 'Saying `unknown` and `any` are the same.')],
      },
      {
        q: t('إمتى تستخدم tuple بدل object؟', 'When would you use a tuple instead of an object?'),
        a: t(
          'لما الـ values قليلة (2-3) وترتيبها واضح ومتوقع إن المستخدم يعمل destructuring بأسماء من عنده، زي `useState`. لو أكتر من كده أو المعنى مش واضح، الـ object بأسماء properties أوضح.',
          'When there are few values (2-3), their order is obvious and callers are expected to destructure with their own names, like `useState`. Beyond that, or when meaning is unclear, an object with named properties is clearer.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه هي labeled tuples؟', 'What are labeled tuples?')],
      },
    ],
    related: ['typescript-unions-aliases', 'typescript-narrowing', 'typescript-type-operators'],
    realWorld: [
      t('الـ `useState` في React بيرجع tuple `[state, setState]`.', "React's `useState` returns a tuple `[state, setState]`."),
      t('أي `catch` block في كود production بيتعامل مع `unknown`.', 'Every `catch` block in production code deals with `unknown`.'),
      t('الـ roles والـ statuses في الـ apps بتتعمل بـ `as const` objects.', 'Roles and statuses in apps are modelled with `as const` objects.'),
    ],
  },

  // ───────────────────────────────────────────── 3. Unions, intersections, aliases
  {
    id: 'typescript-unions-aliases',
    title: t('الـ Union والـ Intersection والـ Type Aliases', 'Unions, Intersections and Type Aliases'),
    summary: t(
      'إزاي تبني types معقدة من types بسيطة: "ده أو ده" بالـ union، و"ده وده" بالـ intersection، وتديهم أسماء بالـ type aliases.',
      'How to compose complex types from simple ones: "this or that" with unions, "this and that" with intersections, and naming them with type aliases.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    prerequisites: ['typescript-basic-types'],
    objectives: [
      t('تكتب union types وتفهم إنك بتقدر تستخدم بس الحاجات المشتركة قبل الـ narrowing', 'Write union types and understand that only shared members are usable before narrowing'),
      t('تستخدم literal unions بدل الـ magic strings', 'Use literal unions instead of magic strings'),
      t('تفهم الـ intersection types وإمتى بتطلع `never`', 'Understand intersection types and when they collapse to `never`'),
      t('تدي أسماء للـ types بالـ `type` alias', 'Name types with `type` aliases'),
    ],
    sections: [
      sec('union', t('الـ Union types: ده أو ده', 'Union types: this or that'), [
        p(
          "الـ union بيتكتب بـ `|` ومعناه إن القيمة ممكن تبقى واحد من كذا type. زي ما تقول للكاشير: \"هدفع كاش أو فيزا\" — هو لازم يبقى جاهز للاتنين. المهم هنا: قبل ما تعرف هو أنهي واحد بالظبط، TypeScript هتسمحلك بس تستخدم الحاجات **المشتركة** بين كل الـ members.",
          'A union is written with `|` and means the value may be one of several types. Like telling a cashier "I will pay cash or card" — they must be ready for both. Key point: until you know which one it is, TypeScript only lets you use members **shared** by every type in the union.',
        ),
        code('typescript', `
          function formatId(id: string | number) {
            console.log(id.toString());     // OK: both have toString
            return id.toUpperCase();        // error
          }

          function formatIdSafe(id: string | number): string {
            if (typeof id === "string") {
              return id.toUpperCase();      // id: string here
            }
            return id.toFixed(0);           // id: number here
          }
        `, {
          notes: [
            [2, '`toString` موجود في string و number، فمسموح.', '`toString` exists on both string and number, so it is allowed.'],
            [3, '`toUpperCase` موجود في string بس.', '`toUpperCase` only exists on string.'],
            [7, 'الـ `typeof` check بيعمل narrowing للـ union.', 'The `typeof` check narrows the union.'],
          ],
          output: "error TS2339: Property 'toUpperCase' does not exist on type 'string | number'.\n  Property 'toUpperCase' does not exist on type 'number'.",
        }),
        h('Literal unions بدل الـ magic strings', 'Literal unions instead of magic strings'),
        p(
          "أقوى استخدام للـ unions هو مع الـ literal types: بدل ما الـ parameter يبقى أي `string`، بتحدد القيم المسموحة بالظبط. الـ editor بيعمل autocomplete، والـ typo بيبقى compile error.",
          'The most powerful use of unions is with literal types: instead of any `string`, you list the exact allowed values. The editor autocompletes them, and a typo becomes a compile error.',
        ),
        code('typescript', `
          type OrderStatus = "pending" | "preparing" | "delivering" | "delivered";
          type HttpCode = 200 | 201 | 400 | 404 | 500;

          function track(status: OrderStatus) { /* ... */ }

          track("preparing");   // OK
          track("prepared");    // error - typo caught
        `, {
          notes: [[1, 'حالات الأوردر في app توصيل أكل — كل حالة literal.', 'Order states in a food-delivery app — each state is a literal.']],
          output: "error TS2345: Argument of type '\"prepared\"' is not assignable to parameter of type 'OrderStatus'.",
        }),
      ]),
      sec('intersection', t('الـ Intersection types: ده وده', 'Intersection types: this and that'), [
        p(
          "الـ intersection بيتكتب بـ `&` ومعناه إن القيمة لازم تحقق **كل** الـ types مع بعض. ده بيستخدم كتير لدمج shapes: entity فيها timestamps، أو props component + props إضافية.",
          'An intersection is written with `&` and means the value must satisfy **all** the types at once. It is commonly used to merge shapes: an entity with timestamps, or component props plus extra props.',
        ),
        code('typescript', `
          type Timestamps = { createdAt: Date; updatedAt: Date };
          type Product = { id: number; name: string; price: number };

          type ProductRecord = Product & Timestamps;

          const p: ProductRecord = {
            id: 1, name: "Koshary", price: 45,
            createdAt: new Date(), updatedAt: new Date(),
          };

          type Impossible = string & number;           // never
          type Conflict = { id: string } & { id: number };
          // Conflict["id"] is never -> object can never be created
        `, {
          notes: [
            [4, 'الناتج type فيه كل الـ properties من الاتنين.', 'The result has every property from both types.'],
            [11, 'مفيش قيمة تبقى string و number في نفس الوقت، فالناتج `never`.', 'No value is both a string and a number, so the result is `never`.'],
            [12, 'لو نفس الـ property بـ types متعارضة، الـ property نفسها بتبقى `never`.', 'Conflicting property types make that property `never`.'],
          ],
        }),
        diagram(t(`
          flowchart LR
            subgraph U["Union A | B"]
              direction TB
              U1["القيمة ممكن تبقى A"]
              U2["أو ممكن تبقى B"]
              U3["تقدر تستخدم المشترك بس"]
            end
            subgraph I["Intersection A & B"]
              direction TB
              I1["القيمة لازم تبقى A"]
              I2["و لازم تبقى B"]
              I3["تقدر تستخدم كل حاجة"]
            end
        `, `
          flowchart LR
            subgraph U["Union A | B"]
              direction TB
              U1["value may be A"]
              U2["or may be B"]
              U3["only shared members usable"]
            end
            subgraph I["Intersection A & B"]
              direction TB
              I1["value must be A"]
              I2["and must be B"]
              I3["all members usable"]
            end
        `), t('الـ union بيوسّع القيم المسموحة ويقلل العمليات؛ الـ intersection العكس.', 'A union widens the allowed values and narrows the allowed operations; an intersection does the opposite.')),
        tip(
          "اسم \"intersection\" بيلخبط: لما بتعمل `A & B` على objects، الناتج فيه properties **أكتر**. ده لأن مجموعة **القيم** اللي بتحقق الاتنين أصغر (تقاطع)، بس كل قيمة فيها properties أكتر.",
          'The name "intersection" confuses people: `A & B` on objects has **more** properties. That is because the set of **values** satisfying both is smaller (an intersection), while each such value carries more properties.',
        ),
      ]),
      sec('aliases', t('الـ Type aliases', 'Type aliases'), [
        p(
          "الـ `type` keyword بيدي اسم لأي type: primitive، union، tuple، function، object، أو حتى types محسوبة (mapped/conditional). الـ alias **مش بيعمل type جديد** — هو بس اسم تاني لنفس الـ type (structural typing زي ما شفنا في [[typescript-intro]]).",
          'The `type` keyword names any type: a primitive, union, tuple, function, object, or computed types (mapped/conditional). An alias **does not create a new type** — it is just another name for the same type (structural typing, as seen in [[typescript-intro]]).',
        ),
        code('typescript', `
          type UserId = string;
          type Coordinates = [lat: number, lng: number];
          type Handler = (event: MouseEvent) => void;
          type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

          const id: UserId = "u_123";
          const plain: string = id;        // OK - UserId IS string

          // Branded type: simulate nominal typing
          type OrderId = string & { readonly __brand: "OrderId" };
          const toOrderId = (s: string) => s as OrderId;

          function cancelOrder(id: OrderId) {}
          cancelOrder("o_1");              // error: plain string is not OrderId
          cancelOrder(toOrderId("o_1"));   // OK
        `, {
          notes: [
            [4, 'generic alias — هنفهمه في [[typescript-generics]] — ونوعه discriminated union.', 'A generic alias — covered in [[typescript-generics]] — shaped as a discriminated union.'],
            [7, 'مفيش فرق بين `UserId` و `string` للـ compiler.', 'For the compiler, `UserId` and `string` are identical.'],
            [10, 'الـ brand trick: property وهمية مش موجودة في الـ runtime بتخلي الـ type مختلف.', 'The brand trick: a phantom property that never exists at runtime makes the type distinct.'],
          ],
          output: "error TS2345: Argument of type 'string' is not assignable to parameter of type 'OrderId'.",
        }),
        info(
          "الـ branded types مفيدة جداً لما يكون عندك IDs كتير من نفس النوع (userId، orderId) وعايز تمنع إنك تبعت واحد مكان التاني بالغلط.",
          'Branded types are very useful when you have many IDs of the same primitive type (userId, orderId) and want to stop passing one where another is expected.',
        ),
      ]),
      sec('real-world', t('مثال واقعي: حالة طلب API', 'Real-world example: API request state'), [
        p(
          "بدل ما تعمل state فيها `isLoading` و `error` و `data` كـ booleans منفصلين (ودي بتسمح بحالات مستحيلة زي loading و error مع بعض)، اعمل union بيوصف الحالات الممكنة بس. الفكرة دي اسمها \"make impossible states impossible\" وهنكملها في [[typescript-narrowing]].",
          'Instead of state with separate `isLoading`, `error` and `data` flags (which allows impossible combinations like loading and error at once), model only the valid states as a union. This idea — "make impossible states impossible" — continues in [[typescript-narrowing]].',
        ),
        code('typescript', `
          // Bad: 2^3 = 8 combinations, most are invalid
          type BadState = { isLoading: boolean; error?: string; data?: string[] };

          // Good: exactly 4 valid states
          type RequestState =
            | { status: "idle" }
            | { status: "loading" }
            | { status: "success"; data: string[] }
            | { status: "error"; error: string };

          function render(s: RequestState) {
            switch (s.status) {
              case "loading": return "Loading...";
              case "success": return s.data.join(", ");
              case "error":   return "Error: " + s.error;
              default:        return "";
            }
          }
        `, {
          notes: [
            [2, 'ممكن يبقى `isLoading: true` ومعاه `error` — حالة ملهاش معنى.', 'Could be `isLoading: true` with an `error` — a meaningless state.'],
            [6, 'الـ `status` اسمه discriminant: property مشتركة بقيمة literal مختلفة.', '`status` is the discriminant: a shared property with a distinct literal value.'],
            [14, 'جوه الـ case ده TypeScript عارفة إن `s.data` موجودة.', 'Inside this case TypeScript knows `s.data` exists.'],
          ],
        }),
      ]),
      sec('mistakes', t('غلطات شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تفتكر إن `string | number` معناه تقدر تستخدم methods الاتنين. العكس: بتستخدم المشترك بس لحد ما تعمل narrowing.",
          'Thinking `string | number` lets you call methods of both. The opposite: only shared members until you narrow.',
        ),
        mistake(
          "استخدام `&` لدمج objects فيها نفس الـ property بـ types مختلفة — الناتج `never` بصمت والـ error بيطلع في مكان بعيد.",
          'Using `&` to merge objects that share a property with different types — the result silently becomes `never` and the error appears somewhere far away.',
        ),
        best(
          "استخدم literal unions لأي مجموعة قيم ثابتة (statuses، roles، sizes) بدل `string`.",
          'Use literal unions for any fixed set of values (statuses, roles, sizes) instead of `string`.',
        ),
        best(
          "سمّي الـ unions المهمة بـ `type` alias عشان تتعاد استخدامها وتظهر رسايل الـ errors مقروءة.",
          'Name important unions with a `type` alias so they are reusable and error messages stay readable.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`type T = { a: string } & { a: number }` — إيه الـ type بتاع `T["a"]`؟', '`type T = { a: string } & { a: number }` — what is `T["a"]`?'),
        options: [t('`string | number`', '`string | number`'), t('`never`', '`never`'), t('`string`', '`string`'), t('compile error فوراً', 'Immediate compile error')],
        answer: 1,
        explanation: t('الـ intersection بتاعة `string & number` مفيهاش أي قيمة، فبتبقى `never`.', '`string & number` has no possible values, so it becomes `never`.'),
        difficulty: 'intermediate',
      },
      {
        q: t('مع `x: string | string[]`، أنهي استخدام مسموح من غير narrowing؟', 'With `x: string | string[]`, which use is allowed without narrowing?'),
        options: [t('`x.toUpperCase()`', '`x.toUpperCase()`'), t('`x.join(",")`', '`x.join(",")`'), t('`x.length`', '`x.length`'), t('`x.map(...)`', '`x.map(...)`')],
        answer: 2,
        explanation: t('`length` موجودة في string وفي array.', '`length` exists on both string and array.'),
        difficulty: 'beginner',
      },
      {
        q: t('هل `type UserId = string` بيعمل type مختلف عن `string`؟', 'Does `type UserId = string` create a type distinct from `string`?'),
        options: [t('أيوه', 'Yes'), t('لأ، هو اسم تاني بس', 'No, it is just another name'), t('بس في strict mode', 'Only in strict mode'), t('بس في الـ runtime', 'Only at runtime')],
        answer: 1,
        explanation: t('الـ aliases مجرد أسماء؛ عشان تعمل type مميز استخدم branded type.', 'Aliases are just names; use a branded type for a distinct type.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('موديل لطرق الدفع', 'Model payment methods'),
        difficulty: 'intermediate',
        requirements: [
          t('اعمل union `Payment` فيه: cash (مفيش بيانات)، card (`last4: string`)، wallet (`provider: "vodafone" | "instapay"`, `phone: string`).', 'Create a `Payment` union: cash (no data), card (`last4: string`), wallet (`provider: "vodafone" | "instapay"`, `phone: string`).'),
          t('استخدم property `method` كـ discriminant.', 'Use a `method` property as the discriminant.'),
          t('اكتب `describe(p: Payment): string`.', 'Write `describe(p: Payment): string`.'),
        ],
        hints: [t('كل member ليه `method` بقيمة literal مختلفة.', 'Each member has a `method` with a distinct literal value.')],
        expected: t('`describe({ method: "card", last4: "4242" })` ترجع `"Card ending 4242"`.', '`describe({ method: "card", last4: "4242" })` returns `"Card ending 4242"`.'),
        solution: {
          lang: 'typescript',
          code: `type Payment =
  | { method: "cash" }
  | { method: "card"; last4: string }
  | { method: "wallet"; provider: "vodafone" | "instapay"; phone: string };

function describe(p: Payment): string {
  switch (p.method) {
    case "cash":
      return "Cash on delivery";
    case "card":
      return \`Card ending \${p.last4}\`;
    case "wallet":
      return \`\${p.provider} wallet (\${p.phone})\`;
  }
}`,
        },
        explanation: t(
          'لأن الـ switch بيغطي كل الحالات، TypeScript عارفة إن الـ function دايماً بترجع string. لو ضفت method جديدة ومعملتلهاش case، هيطلع error إن مش كل الـ paths بترجع قيمة.',
          'Because the switch covers every case, TypeScript knows the function always returns a string. Add a new method without a case and you get an error that not all paths return a value.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الفرق بين union و intersection مع مثال عملي.', 'Explain the difference between a union and an intersection with a practical example.'),
        a: t(
          'Union `A | B` = القيمة واحد من الاتنين، وبتستخدم المشترك بس لحد الـ narrowing (مثلاً `string | number` لـ ID). Intersection `A & B` = القيمة لازم تحقق الاتنين، فبتاخد كل الـ properties (مثلاً `Product & Timestamps`). مع primitives متعارضة الـ intersection بتبقى `never`.',
          'Union `A | B` = the value is one of them, and only shared members are usable until narrowing (e.g. `string | number` for an ID). Intersection `A & B` = the value satisfies both, so it has all properties (e.g. `Product & Timestamps`). With conflicting primitives an intersection is `never`.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('يعني إيه discriminated union؟', 'What is a discriminated union?'), t('إزاي تعمل nominal type في TypeScript؟', 'How do you emulate nominal types in TypeScript?')],
        mistakes: [t('تقول إن `A & B` على objects بيدي الـ properties المشتركة بس.', 'Saying `A & B` on objects yields only the shared properties.')],
      },
      {
        q: t('إزاي تمنع الـ "impossible states" في state بتاعة request؟', 'How do you prevent impossible states in request state?'),
        a: t(
          'بدل booleans منفصلة، استخدم discriminated union بـ `status`؛ كل حالة فيها بس الداتا اللي ليها معنى فيها، فمستحيل يبقى عندك `data` و `error` مع بعض.',
          'Instead of separate booleans, use a discriminated union on `status`; each state carries only the data that makes sense for it, so having both `data` and `error` is impossible.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إزاي تضمن إن الـ switch بيغطي كل الحالات؟', 'How do you guarantee a switch handles every state?')],
      },
    ],
    related: ['typescript-interfaces', 'typescript-narrowing', 'typescript-basic-types'],
    realWorld: [
      t('الـ props بتاعة component زي `variant: "primary" | "secondary"` في أي design system.', 'Component props such as `variant: "primary" | "secondary"` in every design system.'),
      t('الـ Redux actions والـ reducers بتتكتب كـ discriminated unions.', 'Redux actions and reducers are typed as discriminated unions.'),
      t('الـ branded IDs في الـ backends الكبيرة عشان متبعتش userId مكان orderId.', 'Branded IDs in large backends so a userId is never passed as an orderId.'),
    ],
  },

  // ───────────────────────────────────────────── 4. Interfaces
  {
    id: 'typescript-interfaces',
    title: t('الـ Interfaces و type vs interface', 'Interfaces and type vs interface'),
    summary: t(
      'وصف shape الـ objects بالـ interfaces: optional و readonly و index signatures و extends و declaration merging، ومقارنة كاملة مع الـ type aliases.',
      'Describing object shapes with interfaces: optional and readonly members, index signatures, extends and declaration merging, plus a full comparison with type aliases.',
    ),
    difficulty: 'beginner',
    minutes: 17,
    prerequisites: ['typescript-unions-aliases'],
    objectives: [
      t('تكتب interfaces بـ optional و readonly properties', 'Write interfaces with optional and readonly properties'),
      t('تستخدم index signatures صح وتعرف مخاطرها', 'Use index signatures correctly and know their risks'),
      t('تعمل extends وتفهم الـ declaration merging', 'Extend interfaces and understand declaration merging'),
      t('تختار بين `type` و `interface` بناءً على أسباب حقيقية', 'Choose between `type` and `interface` for real reasons'),
      t('تفهم الـ excess property checks', 'Understand excess property checks'),
    ],
    sections: [
      sec('what', t('الـ Interface إيه؟', 'What is an interface?'), [
        p(
          "الـ `interface` طريقة لتسمية shape بتاع object: الـ properties والـ methods والـ types بتاعتهم. هو عقد (contract): أي object عنده الـ shape ده يعدي. وزي أي type، الـ interface بيختفي تماماً بعد الـ compile.",
          'An `interface` names the shape of an object: its properties, methods and their types. It is a contract: any object with this shape passes. Like every type, an interface disappears completely after compilation.',
        ),
        code('typescript', `
          interface User {
            readonly id: number;
            name: string;
            email?: string;
            greet(): string;
          }

          const u: User = {
            id: 1,
            name: "Sara",
            greet() { return "Hi " + this.name; },
          };

          u.name = "Sara A.";   // OK
          u.id = 2;             // error: readonly
          u.email?.toLowerCase();
        `, {
          notes: [
            [2, '`readonly` بيمنع الـ reassignment وقت الـ compile بس، مش freeze في الـ runtime.', '`readonly` blocks reassignment at compile time only; it is not a runtime freeze.'],
            [4, '`?` معناها optional؛ الـ type بيبقى `string | undefined`.', '`?` makes it optional; the type becomes `string | undefined`.'],
            [15, 'الـ compiler بيرفض التعديل.', 'The compiler rejects the assignment.'],
            [16, 'optional chaining لأن `email` ممكن تبقى undefined.', 'Optional chaining because `email` may be undefined.'],
          ],
          output: "error TS2540: Cannot assign to 'id' because it is a read-only property.",
        }),
      ]),
      sec('excess', t('الـ Excess property checks', 'Excess property checks'), [
        p(
          "لما تبعت **object literal** مباشرةً لمكان متوقع type معين، TypeScript بتعمل check إضافي: أي property زيادة مش موجودة في الـ type بتبقى error. ده بيمسك الـ typos زي `emial`. بس لو الـ object جاي من variable، الـ check ده مش بيحصل (structural typing عادي).",
          'When you pass an **object literal** directly where a type is expected, TypeScript performs an extra check: any property not in the type is an error. This catches typos like `emial`. When the object comes from a variable this check is skipped (plain structural typing applies).',
        ),
        code('typescript', `
          interface Options { url: string; timeout?: number }

          function fetchData(o: Options) {}

          fetchData({ url: "/api", timout: 500 });   // error: typo caught

          const opts = { url: "/api", timout: 500 };
          fetchData(opts);                            // no error!
        `, {
          notes: [
            [5, 'object literal فيه property زيادة → error.', 'Object literal with an extra property → error.'],
            [8, 'من variable مفيش excess check، والـ typo عدّى بهدوء.', 'From a variable there is no excess check, and the typo slips through.'],
          ],
          output: "error TS2561: Object literal may only specify known properties, but 'timout' does not exist in type 'Options'. Did you mean to write 'timeout'?",
        }),
        tip(
          "عشان تمسك الحالة التانية، اعمل annotation على الـ variable نفسه: `const opts: Options = {...}` أو استخدم `satisfies Options` (شرحه في [[typescript-type-operators]]).",
          'To catch the second case, annotate the variable itself: `const opts: Options = {...}`, or use `satisfies Options` (see [[typescript-type-operators]]).',
        ),
      ]),
      sec('index-extends', t('Index signatures و extends', 'Index signatures and extends'), [
        p(
          "الـ index signature بتوصف object مفاتيحه مش معروفة مسبقاً (dictionary). والـ `extends` بيخلي interface يورث من واحد أو أكتر.",
          'An index signature describes an object whose keys are not known in advance (a dictionary). `extends` lets an interface inherit from one or more others.',
        ),
        code('typescript', `
          interface PriceList {
            [productName: string]: number;
          }
          const prices: PriceList = { koshary: 45, foul: 15 };
          const p = prices["pizza"];       // number - but actually undefined!

          interface Entity { id: number; createdAt: Date }
          interface Auditable { updatedBy: string }

          interface Order extends Entity, Auditable {
            total: number;
            items: string[];
          }

          class OrderModel implements Order {
            constructor(
              public id: number, public createdAt: Date, public updatedBy: string,
              public total: number, public items: string[],
            ) {}
          }
        `, {
          notes: [
            [2, 'أي key string قيمته number.', 'Any string key maps to a number.'],
            [5, 'خطر: TypeScript بتقول number والقيمة فعلياً undefined. فعل `noUncheckedIndexedAccess` عشان تبقى `number | undefined`.', 'Danger: TypeScript says number but the value is undefined. Enable `noUncheckedIndexedAccess` to get `number | undefined`.'],
            [10, 'interface ممكن يعمل extends لأكتر من interface.', 'An interface can extend several interfaces.'],
            [15, '`implements` بيتأكد إن الـ class مطابق للـ contract.', '`implements` checks that the class satisfies the contract.'],
          ],
        }),
      ]),
      sec('merging', t('الـ Declaration merging', 'Declaration merging'), [
        p(
          "حاجة ينفرد بيها الـ interface: لو عرفت interface بنفس الاسم مرتين في نفس الـ scope، TypeScript بتدمجهم. ده بيبان غريب، بس هو أساس **module augmentation**: إزاي تضيف properties لـ types بتاعة library، زي إضافة `user` لـ `Request` في Express أو properties لـ `Window`. (التفاصيل في [[typescript-modules-declarations]].)",
          'Something only interfaces can do: declare an interface with the same name twice in the same scope and TypeScript merges them. It looks odd, but it is the foundation of **module augmentation**: adding properties to a library\'s types, such as `user` on an Express `Request` or properties on `Window`. (Details in [[typescript-modules-declarations]].)',
        ),
        code('typescript', `
          interface Window {
            analytics: { track(event: string): void };
          }

          window.analytics.track("checkout");   // OK - merged with lib.dom.d.ts

          type Box = { w: number };
          type Box = { h: number };             // error: duplicate identifier
        `, {
          notes: [
            [1, 'ده بيندمج مع الـ `Window` interface الأصلي من `lib.dom.d.ts` (في global script؛ جوه module لازم `declare global`).', 'This merges with the original `Window` interface from `lib.dom.d.ts` (in a global script; inside a module wrap it in `declare global`).'],
            [8, 'الـ type aliases مينفعش تتدمج.', 'Type aliases cannot be merged.'],
          ],
          output: "error TS2300: Duplicate identifier 'Box'.",
        }),
      ]),
      sec('type-vs-interface', t('type ولا interface؟', 'type or interface?'), [
        p(
          "السؤال ده بيتسأل في كل interview. الإجابة الصادقة: للـ object shapes الاتنين تقريباً متساويين، والفرق في التفاصيل دي:",
          'This question comes up in every interview. The honest answer: for object shapes they are nearly equivalent, and the differences are in these details:',
        ),
        table(
          [t('الميزة', 'Feature'), 'interface', 'type'],
          [t('وصف object shape', 'Object shapes'), '✓', '✓'],
          [t('Unions / tuples / primitives', 'Unions / tuples / primitives'), '✗', '✓'],
          [t('Mapped & conditional types', 'Mapped & conditional types'), '✗', '✓'],
          [t('Declaration merging', 'Declaration merging'), '✓', '✗'],
          [t('الوراثة', 'Inheritance'), t('`extends` (بيطلع error واضح عند التعارض)', '`extends` (clear error on conflicts)'), t('`&` (التعارض بيبقى `never` بصمت)', '`&` (conflicts silently become `never`)')],
          [t('`implements` في class', '`implements` in a class'), '✓', t('✓ (لو object type)', '✓ (if an object type)')],
          [t('أداء الـ compiler', 'Compiler performance'), t('أحسن شوية مع hierarchies كبيرة (cached)', 'Slightly better for large hierarchies (cached)'), t('الـ intersections بتتحسب كل مرة', 'Intersections are recomputed')],
        ),
        best(
          "قاعدة عملية شائعة: `interface` للـ object shapes العامة والـ public APIs (خصوصاً لو حد ممكن يعمل augmentation)، و `type` لأي حاجة تانية (unions، functions، mapped types). الأهم إن الفريق يبقى consistent — فعل `@typescript-eslint/consistent-type-definitions`.",
          'A common practical rule: `interface` for object shapes and public APIs (especially when augmentation may be needed), `type` for everything else (unions, functions, mapped types). Most important is team consistency — enforce it with `@typescript-eslint/consistent-type-definitions`.',
        ),
        mistake(
          "إنك تفتكر إن `readonly` بيعمل immutability حقيقية. هو compile-time بس، وكمان shallow: `readonly items: string[]` بيمنع `o.items = []` بس مش بيمنع `o.items.push()`. استخدم `readonly string[]` و `Object.freeze` لو محتاج runtime.",
          'Assuming `readonly` gives real immutability. It is compile-time only and shallow: `readonly items: string[]` blocks `o.items = []` but not `o.items.push()`. Use `readonly string[]` and `Object.freeze` when you need runtime guarantees.',
        ),
        mistake(
          "إنك تستخدم index signature `[key: string]: any` عشان \"تريح دماغك\" — كده الـ object بقى `any` متخفي.",
          'Using an index signature `[key: string]: any` "to keep things simple" — the object has become a disguised `any`.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي حاجة يقدر يعملها `interface` ومينفعش `type`؟', 'What can an `interface` do that a `type` cannot?'),
        options: [t('Union types', 'Union types'), t('Declaration merging', 'Declaration merging'), t('Mapped types', 'Mapped types'), t('وصف functions', 'Describe functions')],
        answer: 1,
        explanation: t('الـ interfaces بنفس الاسم بتندمج؛ الـ type aliases بتطلع duplicate identifier.', 'Interfaces with the same name merge; type aliases raise a duplicate-identifier error.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `fetchData(opts)` عدّى مع property غلط لما `opts` كان variable؟', 'Why did `fetchData(opts)` accept a misspelled property when `opts` was a variable?'),
        options: [t('bug في TypeScript', 'A TypeScript bug'), t('الـ excess property check بيحصل مع object literals بس', 'Excess property checks only apply to object literals'), t('عشان `timeout` optional', 'Because `timeout` is optional'), t('عشان strict مقفول', 'Because strict is off')],
        answer: 1,
        explanation: t('مع variable بيرجع structural typing عادي: طالما الـ properties المطلوبة موجودة يبقى تمام.', 'With a variable plain structural typing applies: as long as required properties exist, it is accepted.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`readonly tags: string[]` بيمنع إيه؟', 'What does `readonly tags: string[]` prevent?'),
        options: [t('`o.tags.push("x")`', '`o.tags.push("x")`'), t('`o.tags = []`', '`o.tags = []`'), t('الاتنين', 'Both'), t('ولا حاجة', 'Neither')],
        answer: 1,
        explanation: t('الـ readonly على الـ property shallow؛ عشان تمنع push محتاج `readonly string[]`.', 'Property-level readonly is shallow; to block push you need `readonly string[]`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('صمم types لـ e-commerce', 'Design e-commerce types'),
        difficulty: 'beginner',
        requirements: [
          t('interface `Entity` فيه `readonly id: string` و `createdAt: Date`.', 'An `Entity` interface with `readonly id: string` and `createdAt: Date`.'),
          t('interface `Product` بيعمل extends لـ `Entity` وفيه `name`، `price`، و `discount?` اختياري.', 'A `Product` interface extending `Entity` with `name`, `price` and an optional `discount?`.'),
          t('function `finalPrice(p: Product): number` تتعامل مع الـ discount لو موجود.', 'A function `finalPrice(p: Product): number` that applies the discount when present.'),
        ],
        hints: [t('استخدم `??` للـ default.', 'Use `??` for the default.')],
        expected: t('منتج سعره 100 وخصم 0.2 → 80.', 'A product priced 100 with discount 0.2 → 80.'),
        solution: {
          lang: 'typescript',
          code: `interface Entity {
  readonly id: string;
  createdAt: Date;
}

interface Product extends Entity {
  name: string;
  price: number;
  discount?: number; // 0..1
}

function finalPrice(p: Product): number {
  return p.price * (1 - (p.discount ?? 0));
}

console.log(finalPrice({ id: "p1", createdAt: new Date(), name: "Mug", price: 100, discount: 0.2 })); // 80`,
        },
        explanation: t(
          '`p.discount` نوعها `number | undefined`، فالـ `?? 0` بيديها default آمن. والـ `readonly id` بيمنع أي كود يغير الـ ID بالغلط.',
          '`p.discount` is `number | undefined`, so `?? 0` provides a safe default. `readonly id` prevents code from changing the ID by accident.',
        ),
      },
    ],
    interview: [
      {
        q: t('type ولا interface؟ إمتى تستخدم كل واحد؟', 'type or interface? When do you use each?'),
        a: t(
          'للـ objects الاتنين شبه بعض. الـ interface بيدعم declaration merging و `extends` بـ errors أوضح وأداء أحسن في hierarchies كبيرة. الـ type لازم للـ unions والـ tuples والـ mapped/conditional types. أنا بستخدم interface للـ public object contracts و type لباقي الحاجات، والأهم الـ consistency.',
          'For objects they are similar. Interfaces support declaration merging and `extends` with clearer errors and better performance on big hierarchies. Types are required for unions, tuples and mapped/conditional types. I use interfaces for public object contracts and types for the rest; consistency matters most.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('يعني إيه declaration merging وإمتى بيفيد؟', 'What is declaration merging and when is it useful?'), t('إيه اللي بيحصل لو `&` بين types فيها نفس الـ property؟', 'What happens with `&` between types sharing a property?')],
        mistakes: [t('تقول إن الـ interface بيفضل موجود في الـ runtime.', 'Saying interfaces exist at runtime.')],
      },
      {
        q: t('إيه المشكلة في `Record<string, User>` لما تعمل `users[id].name`؟', 'What is the problem with `users[id].name` on a `Record<string, User>`?'),
        a: t(
          'الـ type بيقول إن أي key موجود، فـ `users[id]` نوعها `User` حتى لو مش موجودة فعلاً → crash. الحل `noUncheckedIndexedAccess` عشان النوع يبقى `User | undefined`، أو تستخدم `Map` و `.get()`.',
          'The type claims every key exists, so `users[id]` is `User` even when it is missing → crash. The fix is `noUncheckedIndexedAccess` so the type becomes `User | undefined`, or use a `Map` with `.get()`.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('ليه `noUncheckedIndexedAccess` مش جزء من `strict`؟', 'Why is `noUncheckedIndexedAccess` not part of `strict`?')],
      },
    ],
    related: ['typescript-unions-aliases', 'typescript-modules-declarations', 'typescript-utility-types'],
    realWorld: [
      t('الـ DTOs والـ API response types في Angular services و React apps.', 'DTOs and API response types in Angular services and React apps.'),
      t('إضافة `req.user` في Express عن طريق declaration merging.', 'Adding `req.user` in Express via declaration merging.'),
      t('الـ props interfaces لكل component في design system.', 'Props interfaces for every component in a design system.'),
    ],
  },
];
