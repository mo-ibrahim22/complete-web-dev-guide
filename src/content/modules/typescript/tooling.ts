import { t, p, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ─────────────────────── Modules & declaration files ───────────────────────
  {
    id: 'typescript-modules-declarations',
    title: t('الـ Modules والـ Declaration Files (.d.ts)', 'Modules and Declaration Files (.d.ts)'),
    summary: t(
      'إزاي TypeScript بيتعامل مع ES modules والـ type-only imports، يعني إيه `.d.ts` وإزاي بيجي من `@types`، وإزاي تكتب declarations لمكتبة مالهاش types أو تعمل module augmentation.',
      'How TypeScript handles ES modules and type-only imports, what `.d.ts` files are and how they arrive via `@types`, and how to declare an untyped library or augment an existing module.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['typescript-interfaces', 'typescript-generics'],
    objectives: [
      t('تستخدم `import type` و `export type` وتفهم ليه مهمين مع الـ bundlers', 'Use `import type` / `export type` and understand why bundlers need them'),
      t('تفهم الـ `.d.ts` و DefinitelyTyped و حقل `types` في package.json', 'Understand `.d.ts`, DefinitelyTyped and the `types` field in package.json'),
      t('تكتب `declare module` لمكتبة أو لملفات assets', 'Write `declare module` for a library or asset files'),
      t('تعمل global و module augmentation بأمان', 'Perform global and module augmentation safely'),
    ],
    sections: [
      sec('es-modules', t('الـ ES modules في TypeScript', 'ES modules in TypeScript'), [
        p(
          "أي ملف فيه `import` أو `export` على الـ top level بيعتبر **module** وليه scope خاص بيه. الملف اللي مفيهوش ولا واحد بيعتبر **script** والـ declarations بتاعته بتبقى global — وده سبب errors غريبة زي \"Cannot redeclare block-scoped variable\" لما ملفين فيهم نفس الاسم.",
          "Any file with a top-level `import` or `export` is a **module** with its own scope. A file with neither is a **script** whose declarations become global — the cause of odd errors like \"Cannot redeclare block-scoped variable\" when two files share a name.",
        ),
        code('typescript', `
          // models/order.ts
          export interface Order { id: string; total: number }
          export type OrderStatus = 'new' | 'paid';
          export function isPaid(s: OrderStatus) { return s === 'paid'; }

          // services/orders.ts
          import { isPaid, type Order, type OrderStatus } from '../models/order';
          import type { User } from '../models/user';

          export function summary(o: Order, s: OrderStatus, u: User) {
            return u.name + ': ' + o.total + (isPaid(s) ? ' ✓' : '');
          }
        `, {
          notes: [
            [7, 'الـ `type` modifier جوه الـ import بيقول إن `Order` type بس — هيتشال من الـ output.', 'The inline `type` modifier marks `Order` as type-only — erased from output.'],
            [8, '`import type` بيتمسح بالكامل. مفيش أي runtime import للـ user module.', '`import type` is fully erased: no runtime import of the user module.'],
          ],
        }),
        info(
          "ليه ده مهم؟ الـ tools زي esbuild و SWC (اللي Vite بيستخدمهم) بيعملوا transpile لكل ملف **لوحده** من غير ما يعرفوا الـ types. مش هيعرفوا إن `Order` type فممكن يسيبوا import لحاجة مش موجودة في الـ runtime. الـ `verbatimModuleSyntax` بيجبرك تكتب `import type` صريح عشان ده مايحصلش (اتشرح في [[typescript-tsconfig]]).",
          "Why does this matter? Tools like esbuild and SWC (used by Vite) transpile each file **in isolation** without type information. They cannot know `Order` is a type and might keep an import of something that does not exist at runtime. `verbatimModuleSyntax` forces explicit `import type` to prevent this (see [[typescript-tsconfig]]).",
        ),
      ]),
      sec('dts', t('يعني إيه `.d.ts`؟', 'What is a `.d.ts` file?'), [
        p(
          "الـ declaration file فيه **types بس من غير implementation** — زي الـ menu في المطعم: بيقولك فيه إيه وأسعاره بس مش بيطبخ. لما تنزّل مكتبة مكتوبة بـ JavaScript، TypeScript بيدوّر على الـ types بالترتيب ده:",
          "A declaration file contains **types only, no implementation** — like a restaurant menu: it tells you what exists, not how it is cooked. When you install a JavaScript library, TypeScript looks for types in this order:",
        ),
        diagram(t(`
          flowchart TD
            I["import x from 'lib'"] --> A{"package.json فيه types أو exports.types؟"}
            A -- "أيوه" --> OK1["استخدم الـ .d.ts بتاع المكتبة"]
            A -- "لأ" --> B{"فيه index.d.ts جنب الـ main؟"}
            B -- "أيوه" --> OK1
            B -- "لأ" --> C{"@types/lib متركب؟"}
            C -- "أيوه" --> OK2["استخدم DefinitelyTyped"]
            C -- "لأ" --> E["Error 7016: Could not find a declaration file"]
        `, `
          flowchart TD
            I["import x from 'lib'"] --> A{"package.json has types or exports.types?"}
            A -- "yes" --> OK1["use the library's own .d.ts"]
            A -- "no" --> B{"index.d.ts next to main?"}
            B -- "yes" --> OK1
            B -- "no" --> C{"@types/lib installed?"}
            C -- "yes" --> OK2["use DefinitelyTyped"]
            C -- "no" --> E["Error 7016: Could not find a declaration file"]
        `), t('ترتيب البحث عن الـ types لمكتبة.', 'How TypeScript resolves types for a package.')),
        code('bash', `
          npm i lodash
          npm i -D @types/lodash      # community types from DefinitelyTyped

          npm i zod                   # ships its own types, no @types needed
          tsc --declaration           # emit .d.ts for YOUR library
        `),
        code('typescript', `
          // dist/math.d.ts (generated by tsc --declaration)
          export declare function clamp(value: number, min: number, max: number): number;
          export interface Range { min: number; max: number }
        `, { title: t('شكل ملف .d.ts', 'What a .d.ts looks like') }),
        tip(
          "`skipLibCheck: true` بيخلي الـ compiler مايعملش check على الـ `.d.ts` بتاعة الـ node_modules — بيسرّع الـ build جداً وبيتجنب conflicts بين versions مختلفة من `@types`.",
          "`skipLibCheck: true` skips type-checking `.d.ts` files in node_modules — much faster builds and fewer conflicts between `@types` versions.",
        ),
      ]),
      sec('declare-module', t('تكتب declarations بنفسك', 'Writing declarations yourself'), [
        p(
          "لو المكتبة مالهاش types خالص، أو بتعمل import لملفات مش JavaScript (صور، CSS modules، SVG)، اعمل ملف `.d.ts` في المشروع واكتب `declare module`.",
          "If a library has no types at all, or you import non-JavaScript files (images, CSS modules, SVG), create a `.d.ts` file in your project and write `declare module`.",
        ),
        code('typescript', `
          // src/types/vendor.d.ts
          declare module 'legacy-analytics' {
            export interface TrackOptions { userId?: string; props?: Record<string, unknown> }
            export function track(event: string, opts?: TrackOptions): void;
            const analytics: { init(key: string): void };
            export default analytics;
          }

          declare module '*.svg' {
            const url: string;
            export default url;
          }

          declare module '*.module.css' {
            const classes: Readonly<Record<string, string>>;
            export default classes;
          }

          // quickest escape hatch (everything becomes any):
          declare module 'some-untyped-lib';
        `, {
          notes: [
            [2, 'بتوصف الـ API بتاعة المكتبة. لازم الملف ده يبقى داخل في الـ `include` بتاع tsconfig.', 'Describes the library API. The file must be covered by tsconfig `include`.'],
            [9, 'wildcard module: أي import بينتهي بـ `.svg` نوعه string.', 'Wildcard module: any import ending in `.svg` is a string.'],
            [20, 'shorthand: بيسكّت الـ error بس كل حاجة `any`. استخدمه مؤقت بس.', 'Shorthand: silences the error but everything is `any`. Temporary use only.'],
          ],
        }),
        info(
          "Vite بيوفّر `vite/client` types فيها declarations للـ assets و `import.meta.env`. ضيف `/// <reference types=\"vite/client\" />` أو `\"types\": [\"vite/client\"]` في tsconfig.",
          "Vite provides `vite/client` types with asset declarations and `import.meta.env`. Add `/// <reference types=\"vite/client\" />` or `\"types\": [\"vite/client\"]` to tsconfig.",
        ),
      ]),
      sec('augmentation', t('الـ Global و Module augmentation', 'Global and module augmentation'), [
        p(
          "أحياناً محتاج **تضيف** على types موجودة: property على `window`، متغيرات env، أو field في `Request` بتاع Express. ده بيعتمد على الـ declaration merging اللي شفناه في [[typescript-interfaces]].",
          "Sometimes you need to **add** to existing types: a property on `window`, env variables, or a field on Express's `Request`. This relies on the declaration merging covered in [[typescript-interfaces]].",
        ),
        code('typescript', `
          // src/types/global.d.ts
          export {};   // makes this file a module so 'declare global' is allowed

          declare global {
            interface Window {
              dataLayer: unknown[];
            }
          }

          // src/types/env.d.ts (Vite)
          interface ImportMetaEnv {
            readonly VITE_API_URL: string;
            readonly VITE_SENTRY_DSN?: string;
          }

          // src/types/express.d.ts
          import 'express';
          declare module 'express-serve-static-core' {
            interface Request {
              user?: { id: string; role: 'admin' | 'customer' };
            }
          }
        `, {
          notes: [
            [2, 'الـ `export {}` بيحوّل الملف لـ module — `declare global` مسموح بيه بس جوه module.', '`export {}` turns the file into a module; `declare global` is only allowed inside one.'],
            [11, 'merging مع الـ interface اللي Vite معرّفه، فـ `import.meta.env.VITE_API_URL` تبقى typed.', 'Merges with Vite\'s interface so `import.meta.env.VITE_API_URL` is typed.'],
            [18, 'module augmentation: لازم اسم الـ module يطابق المكان اللي الـ interface متعرّف فيه فعلاً.', 'Module augmentation: the module name must match where the interface is actually declared.'],
          ],
        }),
        mistake(
          "الـ augmentation مش بيضيف حاجة في الـ runtime. إنك تعلن `window.dataLayer` مش معناه إنه موجود — لازم كود حقيقي يعمله initialize.",
          "Augmentation adds nothing at runtime. Declaring `window.dataLayer` does not create it — real code must initialize it.",
        ),
        best(
          "خلّي الـ declarations بتاعتك في folder واحد (`src/types`)، وقبل ما تكتب declarations لمكتبة دوّر على `@types/<name>` الأول. ولو كتبتها، فكّر تساهم بيها في DefinitelyTyped.",
          "Keep your declarations in one folder (`src/types`), and before writing declarations for a library look for `@types/<name>` first. If you do write them, consider contributing to DefinitelyTyped.",
        ),
      ]),
      sec('namespaces', t('الـ Namespaces والـ triple-slash (legacy)', 'Namespaces and triple-slash directives (legacy)'), [
        p(
          "هتشوف `namespace Foo { ... }` و `/// <reference path=\"...\" />` في كود قديم أو في `.d.ts` لمكتبات global. ده نظام modules قديم قبل الـ ES modules. في الكود الجديد استخدم ES modules دايماً؛ الـ namespaces لسه مفيدة بس جوه الـ declaration files عشان تجمّع types لمكتبة بتعمل global variable.",
          "You will see `namespace Foo { ... }` and `/// <reference path=\"...\" />` in old code or in `.d.ts` files for global libraries. It is the pre-ES-modules module system. In new code always use ES modules; namespaces remain useful only inside declaration files to group types of a library exposing a global.",
        ),
        table(
          [t('الحاجة', 'Thing'), t('الحالة', 'Status'), t('البديل', 'Alternative')],
          ['`namespace`', t('legacy للكود', 'Legacy in app code'), 'ES modules'],
          ['`/// <reference path>`', t('legacy', 'Legacy'), '`import`'],
          ['`/// <reference types>`', t('لسه مستخدم', 'Still used'), t('أو `types` في tsconfig', 'Or `types` in tsconfig')],
          ['`require()` + `export =`', t('CommonJS', 'CommonJS'), '`import` / `export default`'],
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه اللي بيحصل لـ `import type { X } from \'./x\'` في الـ JavaScript الناتج؟', 'What happens to `import type { X } from \'./x\'` in emitted JavaScript?'),
        options: [t('بيفضل زي ما هو', 'It stays'), t('بيتمسح بالكامل', 'It is erased completely'), t('بيتحول لـ require', 'It becomes a require')],
        answer: 1,
        explanation: t('الـ type-only imports مالهاش وجود في الـ runtime.', 'Type-only imports have no runtime presence.'),
        difficulty: 'beginner',
      },
      {
        q: t('ظهر Error 7016 لمكتبة. أول حاجة تعملها؟', 'You hit error 7016 for a library. First step?'),
        options: [t('تقفل strict', 'Turn off strict'), t('تدور على `@types/<lib>`', 'Look for `@types/<lib>`'), t('تكتب `// @ts-ignore` في كل مكان', 'Add `// @ts-ignore` everywhere')],
        answer: 1,
        explanation: t('غالباً فيه types جاهزة في DefinitelyTyped.', 'There are usually ready-made types on DefinitelyTyped.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `declare global` محتاج `export {}` في الملف؟', 'Why does `declare global` need `export {}` in the file?'),
        options: [t('عشان الملف يبقى module', 'To make the file a module'), t('عشان يتعمل bundle', 'So it gets bundled'), t('مش محتاج', 'It does not')],
        answer: 0,
        explanation: t('الـ global augmentation مسموح بيه جوه module بس.', 'Global augmentation is only allowed inside a module.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Types لمكتبة analytics قديمة', 'Types for a legacy analytics library'),
        difficulty: 'intermediate',
        requirements: [
          t('المكتبة `tiny-tracker` بتصدّر default object فيه `init(key)` و `track(event, props?)`', 'The `tiny-tracker` library default-exports an object with `init(key)` and `track(event, props?)`'),
          t('ضيف كمان `window.tinyTracker` global بنفس الـ type', 'Also add a global `window.tinyTracker` with the same type'),
        ],
        solution: {
          lang: 'typescript',
          code: `// src/types/tiny-tracker.d.ts
declare module 'tiny-tracker' {
  export interface Tracker {
    init(key: string): void;
    track(event: string, props?: Record<string, string | number>): void;
  }
  const tracker: Tracker;
  export default tracker;
}

// src/types/global.d.ts
import type { Tracker } from 'tiny-tracker';
declare global {
  interface Window { tinyTracker?: Tracker }
}`,
        },
        explanation: t('الـ import في الملف التاني بيخليه module تلقائياً فمش محتاج `export {}`. والـ property optional لأن الـ script ممكن مايكونش اتحمّل.', 'The import makes the second file a module automatically, so no `export {}` is needed. The property is optional because the script may not be loaded.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين ملف `.ts` و `.d.ts`؟', 'What is the difference between a `.ts` and a `.d.ts` file?'),
        a: t(
          "الـ `.ts` فيه كود حقيقي بيتحوّل لـ JavaScript. الـ `.d.ts` فيه declarations بس (signatures و types)، مابيطلعش منه أي JavaScript، وبيستخدم لوصف كود موجود في مكان تاني (مكتبة JS أو output مبني).",
          "A `.ts` file has real code compiled to JavaScript. A `.d.ts` has declarations only (signatures and types), emits no JavaScript, and describes code that lives elsewhere (a JS library or built output).",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تضيف `user` على `req` في Express بشكل typed؟', 'How do you add a typed `user` to `req` in Express?'),
        a: t(
          "module augmentation: ملف `.d.ts` فيه `declare module 'express-serve-static-core' { interface Request { user?: AuthUser } }`، والملف لازم يكون module وداخل في الـ include. ده بيعمل merge مع الـ interface الأصلي.",
          "Module augmentation: a `.d.ts` containing `declare module 'express-serve-static-core' { interface Request { user?: AuthUser } }`, inside a module file covered by include. It merges with the original interface.",
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['typescript-tsconfig', 'typescript-interfaces', 'node', 'express'],
    realWorld: [
      t('`vite-env.d.ts` في كل مشروع Vite لتعريف `import.meta.env`.', '`vite-env.d.ts` in every Vite project to type `import.meta.env`.'),
      t('مكتبات الـ npm بتنشر `dist/index.d.ts` مع الكود.', 'npm libraries publish `dist/index.d.ts` alongside the code.'),
      t('Augment الـ `Request` في Express/NestJS بعد الـ auth middleware.', 'Augmenting `Request` in Express/NestJS after auth middleware.'),
    ],
  },

  // ───────────────────────────── tsconfig ─────────────────────────────
  {
    id: 'typescript-tsconfig',
    title: t('الـ tsconfig و Strict Mode', 'tsconfig and Strict Mode'),
    summary: t(
      'شرح عملي لأهم options في `tsconfig.json`: `strict` وأفراده، `target` و `module` و `moduleResolution`، `noEmit` مع Vite، `verbatimModuleSyntax`، الـ paths، والـ project references — مع configs جاهزة.',
      'A practical tour of the key `tsconfig.json` options: `strict` and its members, `target`, `module`, `moduleResolution`, `noEmit` with Vite, `verbatimModuleSyntax`, paths and project references — with ready-made configs.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['typescript-intro', 'typescript-modules-declarations'],
    objectives: [
      t('تعرف كل flag جوه `strict` بيعمل إيه', 'Know what each flag in `strict` does'),
      t('تختار `module` و `moduleResolution` الصح (bundler vs NodeNext)', 'Choose the right `module` and `moduleResolution` (bundler vs NodeNext)'),
      t('تفهم دور الـ tsc لما bundler هو اللي بيعمل build', 'Understand tsc\'s role when a bundler does the build'),
      t('تضيف strictness إضافي زي `noUncheckedIndexedAccess`', 'Add extra strictness such as `noUncheckedIndexedAccess`'),
    ],
    sections: [
      sec('anatomy', t('تشريح tsconfig', 'Anatomy of tsconfig'), [
        p(
          "الـ `tsconfig.json` بيقول للـ compiler: أنهي ملفات يشوفها (`include`/`exclude`)، قد إيه يبقى صارم (`strict`)، وإزاي يطلّع الـ output (`target`, `module`, `outDir`). وفي مشاريع Vite/Next الـ bundler هو اللي بيحوّل الكود، والـ `tsc` شغلته الـ **type checking بس** (`noEmit`).",
          "`tsconfig.json` tells the compiler which files to see (`include`/`exclude`), how strict to be (`strict`), and how to emit (`target`, `module`, `outDir`). In Vite/Next projects the bundler transforms code and `tsc` does **type checking only** (`noEmit`).",
        ),
        code('json', `
          {
            "compilerOptions": {
              "target": "ES2022",
              "lib": ["ES2023", "DOM", "DOM.Iterable"],
              "module": "ESNext",
              "moduleResolution": "bundler",
              "jsx": "react-jsx",
              "strict": true,
              "noUncheckedIndexedAccess": true,
              "noImplicitOverride": true,
              "verbatimModuleSyntax": true,
              "isolatedModules": true,
              "skipLibCheck": true,
              "noEmit": true,
              "baseUrl": ".",
              "paths": { "@/*": ["src/*"] }
            },
            "include": ["src"]
          }
        `, {
          title: t('config نموذجي لمشروع React + Vite', 'A typical React + Vite config'),
          notes: [
            ['3', '`target`: الـ syntax اللي هيطلع. ES2022 بيسيب class fields و top-level await زي ما هم.', '`target`: emitted syntax level. ES2022 keeps class fields and top-level await as-is.'],
            ['4', '`lib`: الـ APIs المتاحة (DOM للمتصفح). مستقل عن الـ target.', '`lib`: available APIs (DOM for browsers). Independent of target.'],
            ['6', '`bundler`: resolution زي Vite/webpack — بيسمح بـ imports من غير extension ويفهم `exports`.', '`bundler`: Vite/webpack-like resolution — extensionless imports and `exports` support.'],
            ['14', '`noEmit`: Vite (esbuild) هو اللي بيعمل transpile؛ tsc بيعمل check بس.', '`noEmit`: Vite (esbuild) transpiles; tsc only checks.'],
            ['16', '`paths`: aliases. لازم الـ bundler يعرفها كمان (مثلاً `resolve.alias` في Vite).', '`paths`: aliases. The bundler must know them too (e.g. Vite `resolve.alias`).'],
          ],
        }),
        diagram(t(`
          flowchart LR
            S["src/*.ts"] --> TSC["tsc --noEmit: type check بس"]
            S --> V["Vite/esbuild: يشيل الـ types ويعمل bundle"]
            TSC --> CI["CI يفشل لو فيه type errors"]
            V --> D["dist/*.js"]
        `, `
          flowchart LR
            S["src/*.ts"] --> TSC["tsc --noEmit: type check only"]
            S --> V["Vite/esbuild: strip types and bundle"]
            TSC --> CI["CI fails on type errors"]
            V --> D["dist/*.js"]
        `), t('في المشاريع الحديثة الـ type checking والـ build عمليتين منفصلتين.', 'In modern projects type checking and building are separate steps.')),
        warn(
          "esbuild و SWC **مش بيعملوا type check**. لو مش بتشغّل `tsc --noEmit` (أو `vue-tsc`/`ng build`) في الـ CI، الـ type errors هتوصل production عادي.",
          "esbuild and SWC **do not type-check**. If you are not running `tsc --noEmit` (or `vue-tsc`/`ng build`) in CI, type errors ship to production.",
        ),
      ]),
      sec('strict', t('الـ strict بيشغّل إيه؟', 'What does strict enable?'), [
        table(
          ['Flag', t('بيمنع إيه', 'What it prevents')],
          ['`noImplicitAny`', t('parameters من غير type بتبقى any بصمت', 'Unannotated parameters silently becoming any')],
          ['`strictNullChecks`', t('استخدام قيمة ممكن تبقى null/undefined', 'Using a possibly null/undefined value')],
          ['`strictFunctionTypes`', t('تمرير callbacks بـ parameter types غلط (contravariance)', 'Passing callbacks with incompatible parameter types (contravariance)')],
          ['`strictBindCallApply`', t('`call`/`apply`/`bind` بـ arguments غلط', '`call`/`apply`/`bind` with wrong arguments')],
          ['`strictPropertyInitialization`', t('class fields مش متعمل لها initialize', 'Class fields left uninitialized')],
          ['`noImplicitThis`', t('`this` نوعه any', '`this` implicitly any')],
          ['`useUnknownInCatchVariables`', t('`catch (e)` بقى `unknown` مش `any`', '`catch (e)` is `unknown`, not `any`')],
          ['`alwaysStrict`', t('بيحط `"use strict"` في الـ output', 'Emits `"use strict"`')],
        ),
        code('typescript', `
          // strictNullChecks
          const user = users.find((u) => u.id === id);
          console.log(user.name);        // Error: 'user' is possibly 'undefined'
          console.log(user?.name);       // OK

          // noUncheckedIndexedAccess (NOT part of strict)
          const prices: Record<string, number> = { tea: 10 };
          const p = prices['coffee'];    // number | undefined
          p.toFixed(2);                  // Error — forces you to handle missing keys
        `, {
          notes: [
            [3, 'من غير strictNullChecks ده كان هيعدي ويضرب `Cannot read properties of undefined` في الـ runtime.', 'Without strictNullChecks this compiles and crashes with `Cannot read properties of undefined`.'],
            [8, 'من غير الـ flag ده الـ type كان هيبقى `number` بس — كدب.', 'Without this flag the type would be just `number` — a lie.'],
          ],
        }),
        best(
          "أي مشروع جديد: `strict: true` من أول يوم + `noUncheckedIndexedAccess` + `noImplicitOverride`. تفعيلهم بعدين على codebase كبير أصعب بكتير.",
          "Every new project: `strict: true` from day one, plus `noUncheckedIndexedAccess` and `noImplicitOverride`. Enabling them later on a large codebase is far harder.",
        ),
        tip(
          "لو بتنقل مشروع JavaScript قديم: ابدأ بـ `allowJs` + `checkJs: false`، وشغّل `strict` على ملفات جديدة الأول، أو فعّل الـ flags واحد واحد (`noImplicitAny` الأول، بعدين `strictNullChecks`).",
          "Migrating an old JavaScript project: start with `allowJs` + `checkJs: false`, apply strictness to new files first, or enable flags one at a time (`noImplicitAny` first, then `strictNullChecks`).",
        ),
      ]),
      sec('modules-resolution', t('الـ module و moduleResolution', 'module and moduleResolution'), [
        table(
          [t('نوع المشروع', 'Project type'), '`module`', '`moduleResolution`', t('ملاحظات', 'Notes')],
          [t('App بـ Vite / Next / Angular', 'App with Vite / Next / Angular'), '`ESNext` / `Preserve`', '`bundler`', t('imports من غير extension', 'Extensionless imports')],
          [t('Node.js ESM / CJS', 'Node.js ESM / CJS'), '`NodeNext`', '`NodeNext`', t('لازم `.js` في الـ relative imports', 'Requires `.js` in relative imports')],
          [t('مكتبة npm', 'npm library'), '`NodeNext`', '`NodeNext`', t('الأكتر توافقاً مع المستهلكين', 'Most compatible for consumers')],
        ),
        code('typescript', `
          // With NodeNext in an ESM package ("type": "module")
          import { db } from './db.js';    // .js even though the file is db.ts
          import { db as bad } from './db'; // Error: Relative import paths need explicit file extensions
        `, {
          notes: [[2, 'بتكتب الاسم اللي هيبقى موجود **بعد** الـ compile. TypeScript بيعرف إنه يقصد `db.ts`.', 'You write the name that exists **after** compilation; TypeScript maps it to `db.ts`.']],
        }),
        version(
          "TypeScript 5.0 ضاف `moduleResolution: \"bundler\"` و `verbatimModuleSyntax`. الـ 5.4 ضاف `module: \"preserve\"`. الـ 5.7+ ضاف `rewriteRelativeImportExtensions` اللي بيسمح تكتب `./db.ts` ويحوّلها لـ `.js`. وفي 5.8 ضاف `--erasableSyntaxOnly` اللي بيمنع features زي `enum` و `namespace` عشان الكود يشتغل مباشرة في Node 23.6+ اللي بيشيل الـ types (type stripping).",
          "TypeScript 5.0 added `moduleResolution: \"bundler\"` and `verbatimModuleSyntax`. 5.4 added `module: \"preserve\"`. 5.7 added `rewriteRelativeImportExtensions` so you can write `./db.ts` and have it rewritten to `.js`. 5.8 added `--erasableSyntaxOnly`, which forbids features like `enum` and `namespace` so code can run directly in Node 23.6+ with type stripping.",
        ),
      ]),
      sec('project-structure', t('الـ extends والـ project references', 'extends and project references'), [
        p(
          "في المشاريع الكبيرة أو الـ monorepos بتعمل `tsconfig.base.json` مشترك وكل package بيعمل `extends`. ومشاريع Vite نفسها بتيجي بـ references: واحد للـ app (DOM) وواحد لـ `vite.config.ts` (Node) — لأن كل واحد محتاج `lib` و `types` مختلفة.",
          "In large projects or monorepos you keep a shared `tsconfig.base.json` and each package `extends` it. Vite projects themselves ship with references: one for the app (DOM) and one for `vite.config.ts` (Node) — each needs different `lib` and `types`.",
        ),
        code('json', `
          // tsconfig.json (root)
          {
            "files": [],
            "references": [
              { "path": "./tsconfig.app.json" },
              { "path": "./tsconfig.node.json" }
            ]
          }

          // tsconfig.node.json
          {
            "extends": "./tsconfig.base.json",
            "compilerOptions": { "types": ["node"], "lib": ["ES2023"] },
            "include": ["vite.config.ts"]
          }
        `, {
          notes: [
            ['3', '`files: []` يعني الـ root نفسه مابيعملش compile لحاجة — بس بيربط المشاريع.', '`files: []` means the root compiles nothing itself — it only links projects.'],
            ['13', 'الـ node config ماعندوش DOM، فلو استخدمت `document` في vite.config هيطلع error.', 'The node config has no DOM, so using `document` in vite.config errors.'],
          ],
        }),
        code('bash', `
          npx tsc -b              # build mode: respects references, incremental
          npx tsc --noEmit -p tsconfig.app.json
          npx tsc --showConfig    # print the final merged config
        `),
        mistake(
          "تعديل `paths` في tsconfig ونسيان الـ bundler: الـ editor هيبقى مبسوط بس الـ build هيفشل بـ \"Cannot find module '@/utils'\". `paths` بتأثر على الـ type checking بس، مش على الـ runtime.",
          "Editing `paths` in tsconfig and forgetting the bundler: the editor is happy but the build fails with \"Cannot find module '@/utils'\". `paths` affects type checking only, not runtime resolution.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي flag مش جزء من `strict`؟', 'Which flag is NOT part of `strict`?'),
        options: [t('`strictNullChecks`', '`strictNullChecks`'), t('`noImplicitAny`', '`noImplicitAny`'), t('`noUncheckedIndexedAccess`', '`noUncheckedIndexedAccess`')],
        answer: 2,
        explanation: t('لازم تفعّله لوحده.', 'You must enable it separately.'),
        difficulty: 'intermediate',
      },
      {
        q: t('مشروع Vite: مين بيعمل type checking؟', 'In a Vite project, who performs type checking?'),
        options: [t('esbuild', 'esbuild'), t('`tsc --noEmit` (أو الـ editor)', '`tsc --noEmit` (or the editor)'), t('المتصفح', 'The browser')],
        answer: 1,
        explanation: t('esbuild بيشيل الـ types بس من غير check.', 'esbuild strips types without checking them.'),
        difficulty: 'beginner',
      },
      {
        q: t('مكتبة Node ESM بـ `moduleResolution: NodeNext` — الـ relative import يتكتب إزاي؟', 'A Node ESM library with `moduleResolution: NodeNext` — how do you write a relative import?'),
        options: [t("`'./utils'`", "`'./utils'`"), t("`'./utils.js'`", "`'./utils.js'`"), t("`'utils'`", "`'utils'`")],
        answer: 1,
        explanation: t('Node ESM محتاج extension كاملة، وبتكتب اسم الملف الناتج.', 'Node ESM requires full extensions, and you write the output file name.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('tsconfig لـ API بـ Node 22', 'A tsconfig for a Node 22 API'),
        difficulty: 'intermediate',
        requirements: [
          t('ESM package (`"type": "module"`) بيطلع لـ `dist`', 'An ESM package (`"type": "module"`) emitting to `dist`'),
          t('strict كامل + `noUncheckedIndexedAccess`', 'Full strict plus `noUncheckedIndexedAccess`'),
          t('source maps و declarations', 'Source maps and declarations'),
        ],
        solution: {
          lang: 'json',
          code: `{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "verbatimModuleSyntax": true,
    "declaration": true,
    "sourceMap": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["src"]
}`,
        },
        explanation: t('`NodeNext` بيقرا `"type"` من package.json ويطلّع ESM، ومفيش DOM في الـ lib لأن ده سيرفر.', '`NodeNext` reads `"type"` from package.json and emits ESM; there is no DOM in lib because this is a server.'),
      },
    ],
    interview: [
      {
        q: t('اشرح `strictNullChecks` وليه مهم.', 'Explain `strictNullChecks` and why it matters.'),
        a: t(
          "من غيره `null` و `undefined` assignable لأي type، فـ `user.name` بيعدي حتى لو `user` ممكن يبقى undefined. معاه بيبقوا types منفصلة ولازم تعمل narrowing. ده بيمسك أشهر bug في JavaScript: \"Cannot read properties of undefined\".",
          "Without it `null` and `undefined` are assignable to every type, so `user.name` compiles even when `user` may be undefined. With it they are separate types that require narrowing, catching JavaScript's most common bug: \"Cannot read properties of undefined\".",
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه نستخدم `verbatimModuleSyntax` و `isolatedModules`؟', 'Why use `verbatimModuleSyntax` and `isolatedModules`?'),
        a: t(
          "عشان الـ transpilers اللي بتشتغل على ملف واحد (esbuild/SWC/Babel) يقدروا يعرفوا إيه اللي يتشال من غير type info. `isolatedModules` بيمنع الحاجات اللي محتاجة معلومات من ملفات تانية (زي re-export لـ type من غير `export type`)، و `verbatimModuleSyntax` بيقول: أي import من غير `type` بيفضل، وأي `import type` بيتشال — قاعدة بسيطة ومتوقعة.",
          "So single-file transpilers (esbuild/SWC/Babel) know what to remove without type information. `isolatedModules` forbids constructs needing cross-file info (like re-exporting a type without `export type`), and `verbatimModuleSyntax` says: imports without `type` stay, `import type` is dropped — a simple, predictable rule.",
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['typescript-intro', 'typescript-modules-declarations', 'node', 'react', 'angular'],
    realWorld: [
      t('`tsc --noEmit` كـ step في الـ CI قبل الـ build.', '`tsc --noEmit` as a CI step before the build.'),
      t('Monorepos بـ Nx أو Turborepo بـ `tsconfig.base.json` و project references.', 'Nx or Turborepo monorepos with `tsconfig.base.json` and project references.'),
      t('ترحيل مشروع JS لـ TS تدريجياً بـ `allowJs` وتفعيل الـ strict flags واحد واحد.', 'Migrating JS to TS incrementally with `allowJs` and enabling strict flags one at a time.'),
    ],
  },
];

export default lessons;
