import { t, p, ul, ol, code, table, tip, info, warn, mistake, best, version, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  // ─────────────────────────────────────────────── node-modules
  {
    id: 'node-modules',
    title: t('الـ Modules: CommonJS و ES Modules', 'Modules: CommonJS vs ES Modules'),
    summary: t(
      'نظامين للـ modules في Node: `require` القديم و `import` الحديث — بيشتغلوا إزاي، بيختلفوا في إيه، وتخلطهم إزاي من غير مشاكل.',
      'Node\'s two module systems: legacy `require` and modern `import` — how each works, how they differ and how to mix them safely.',
    ),
    difficulty: 'intermediate',
    minutes: 17,
    prerequisites: ['node-intro', 'js-basics'],
    objectives: [
      t('تفهم إزاي CommonJS بيلف كل ملف في function wrapper', 'Understand how CommonJS wraps each file in a function'),
      t('تعرف الفروق الجوهرية بين CJS و ESM (sync vs async، live bindings، top-level await)', 'Know the core CJS vs ESM differences (sync vs async, live bindings, top-level await)'),
      t('تحدد نوع الملف بـ `"type"` والامتدادات `.mjs`/`.cjs`', 'Choose the module type with `"type"` and the `.mjs`/`.cjs` extensions'),
      t('تستخدم `import.meta.dirname` بدل `__dirname` وتعمل interop صح', 'Use `import.meta.dirname` instead of `__dirname` and interop correctly'),
    ],
    sections: [
      sec('why', t('ليه modules أصلاً؟', 'Why modules at all?'), [
        p(
          'من غير modules كل ملف كان بيحط variables في الـ global scope، وأي اسمين شبه بعض يضربوا في بعض. الـ module بيدّي كل ملف **scope خاص** بيه، وانت بتحدد بالظبط إيه اللي يطلع برّه (export) وإيه اللي تستورده (import). Node بدأ بـ **CommonJS** سنة 2009 قبل ما JavaScript نفسها يبقى فيها modules، وبعدين ES2015 جابت **ES Modules** كـ standard رسمي.',
          'Without modules every file dumped variables into the global scope and any two identical names collided. A module gives each file its **own scope**, and you decide exactly what leaves it (export) and what you bring in (import). Node started with **CommonJS** in 2009, before JavaScript had modules; ES2015 then introduced **ES Modules** as the official standard.',
        ),
      ]),
      sec('cjs', t('CommonJS من جوه', 'CommonJS under the hood'), [
        p(
          'لما تعمل `require(\'./math\')`، Node بيقرا الملف ويلفه في function زي دي، وبعدين ينفذها **sync** ويرجعلك `module.exports`:',
          'When you call `require(\'./math\')`, Node reads the file, wraps it in a function like this, executes it **synchronously** and returns `module.exports`:',
        ),
        code('javascript', `
          (function (exports, require, module, __filename, __dirname) {
            // ---- contents of math.js ----
            const add = (a, b) => a + b;
            module.exports = { add };
          });
        `, {
          title: t('الـ module wrapper', 'The module wrapper'),
          notes: [
            [1, 'عشان كده `__dirname` و `require` "موجودين" — هما parameters مش globals.', 'That is why `__dirname` and `require` "exist" — they are parameters, not globals.'],
            [4, '`exports` مجرد reference لـ `module.exports`؛ لو عملت `exports = {...}` بتكسر الـ reference ومفيش حاجة تطلع.', '`exports` is just a reference to `module.exports`; assigning `exports = {...}` breaks the link and nothing is exported.'],
          ],
        }),
        code('javascript', `
          // counter.cjs
          let count = 0;
          module.exports = { count, increment: () => ++count };

          // main.cjs
          const c = require('./counter.cjs');
          c.increment();
          console.log(c.count);
          console.log(require('./counter.cjs') === c);
        `, {
          notes: [
            [3, 'الـ `count` اتنسخ **بالقيمة** وقت الـ export (0).', '`count` is copied **by value** at export time (0).'],
            [9, 'الـ require التاني بيرجع نفس الـ object من الـ `require.cache` — الملف بيتنفذ مرة واحدة بس.', 'The second require returns the same object from `require.cache` — the file runs only once.'],
          ],
          output: `
            0
            true
          `,
        }),
      ]),
      sec('esm', t('ES Modules', 'ES Modules'), [
        p(
          'الـ ESM بيشتغل على 3 مراحل: **parse** (يقرا كل الـ imports/exports static من غير ما ينفذ)، **link** (يربط الأسماء ببعض)، **evaluate** (ينفذ). عشان كده الـ imports لازم تبقى في أول الملف وبـ strings ثابتة، وده اللي بيخلي الـ bundlers تقدر تعمل tree-shaking.',
          'ESM works in three phases: **parse** (read all imports/exports statically without executing), **link** (connect the names), **evaluate** (execute). That is why imports must be top-level with static strings, and why bundlers can tree-shake.',
        ),
        code('javascript', `
          // counter.js  ("type": "module")
          export let count = 0;
          export const increment = () => ++count;

          // main.js
          import { count, increment } from './counter.js';
          increment();
          console.log(count);

          const config = await import('./config.js');   // dynamic import
          const data = await fetch('https://example.com/data.json').then((r) => r.json()); // top-level await
        `, {
          notes: [
            [6, 'لازم تكتب الامتداد `.js` في الـ relative imports في Node — مفيش auto-resolution زي CJS.', 'You must write the `.js` extension in relative imports in Node — no auto-resolution like CJS.'],
            [8, '**live binding**: الـ `count` بيشاور على نفس الـ variable، فبيطبع 1 مش 0.', '**Live binding**: `count` points at the same variable, so it prints 1, not 0.'],
            [10, '`import()` بيرجع Promise وشغال في CJS و ESM.', '`import()` returns a Promise and works in both CJS and ESM.'],
            [11, 'الـ top-level await موجود في ESM بس.', 'Top-level await exists only in ESM.'],
          ],
          output: '1',
        }),
        table(
          [t('الجانب', 'Aspect'), 'CommonJS', 'ES Modules'],
          [t('الـ syntax', 'Syntax'), '`require` / `module.exports`', '`import` / `export`'],
          [t('التحميل', 'Loading'), t('sync، runtime', 'Synchronous, at runtime'), t('async، static analysis', 'Asynchronous, statically analyzed')],
          [t('الـ exports', 'Exports'), t('نسخة من القيمة (object)', 'A value copy (an object)'), t('live bindings', 'Live bindings')],
          ['top-level await', t('لأ', 'No'), t('أيوه', 'Yes')],
          ['`__dirname`', t('موجود', 'Available'), '`import.meta.dirname`'],
          [t('الامتداد', 'Extension'), t('اختياري', 'Optional'), t('إجباري في الـ relative paths', 'Required for relative paths')],
          [t('الـ strict mode', 'Strict mode'), t('اختياري', 'Opt-in'), t('دايماً', 'Always')],
          ['`this` top-level', '`module.exports`', '`undefined`'],
          ['tree-shaking', t('صعب', 'Hard'), t('سهل', 'Easy')],
        ),
      ]),
      sec('which-type', t('Node بيحدد نوع الملف إزاي؟', 'How Node decides a file\'s type'), [
        ol(
          ['`.mjs` → ESM دايماً. `.cjs` → CommonJS دايماً.', '`.mjs` → always ESM. `.cjs` → always CommonJS.'],
          ['`.js` → يبص على أقرب `package.json` فوقه: `"type": "module"` → ESM، غير كده → CommonJS.', '`.js` → looks at the nearest `package.json` above it: `"type": "module"` → ESM, otherwise CommonJS.'],
          ['لو مفيش `"type"` والملف فيه syntax ESM، Node 22.7+ بيعمل **syntax detection** ويشغله ESM — بس ماتعتمدش على ده، حدد `"type"` صراحة.', 'With no `"type"` and ESM syntax in the file, Node 22.7+ performs **syntax detection** and runs it as ESM — but do not rely on it; set `"type"` explicitly.'],
        ),
        code('javascript', `
          // ESM: replacements for CJS-only globals
          import { createRequire } from 'node:module';
          import { join } from 'node:path';

          console.log(import.meta.dirname);   // /home/app/src
          console.log(import.meta.filename);  // /home/app/src/index.js
          const dataPath = join(import.meta.dirname, 'data', 'users.json');

          const require = createRequire(import.meta.url);
          const legacyPkg = require('some-cjs-only-package');
          const pkg = require('../package.json');
        `, {
          notes: [
            [5, '`import.meta.dirname` و `filename` موجودين من Node 20.11 / 21.2.', '`import.meta.dirname` and `filename` exist since Node 20.11 / 21.2.'],
            [9, '`createRequire` بيديك `require` حقيقي جوه ESM — مفيد للـ JSON أو packages قديمة.', '`createRequire` gives you a real `require` inside ESM — handy for JSON or old packages.'],
          ],
        }),
      ]),
      sec('interop', t('الخلط بين الاتنين (Interop)', 'Mixing the two (interop)'), [
        ul(
          ['**ESM يستورد CJS**: شغال. الـ `module.exports` بيبقى الـ default export، و Node بيحاول يستنتج named exports بـ static analysis.', '**ESM importing CJS**: works. `module.exports` becomes the default export, and Node tries to detect named exports via static analysis.'],
          ['**CJS يستورد ESM**: زمان كان لازم `await import()`. من Node 22.12 (و 20.19) `require(esm)` شغال من غير flag، **طالما** الـ ESM module مافيهوش top-level await.', '**CJS requiring ESM**: historically needed `await import()`. Since Node 22.12 (and 20.19) `require(esm)` works unflagged, **as long as** the ESM module has no top-level await.'],
        ),
        version(
          'Node 22.12+: `require()` لـ ES module بقى stable. ده حل مشكلة "ERR_REQUIRE_ESM" اللي كانت بتضايق مكتبات كتير.',
          'Node 22.12+: `require()` of an ES module is stable. This ends the "ERR_REQUIRE_ESM" pain many libraries suffered.',
        ),
        code('json', `
          {
            "name": "my-lib",
            "type": "module",
            "exports": {
              ".": {
                "import": "./dist/index.js",
                "require": "./dist/index.cjs"
              },
              "./utils": "./dist/utils.js"
            }
          }
        `, {
          title: t('Dual package بالـ `exports` field', 'A dual package via the `exports` field'),
          notes: [
            [5, 'الـ `exports` بيحدد الـ entry points المسموحة؛ أي path تاني جوه الـ package بيبقى مقفول.', '`exports` defines the allowed entry points; any other internal path is blocked.'],
            ['6-7', 'conditional exports: ملف مختلف حسب طريقة الاستيراد.', 'Conditional exports: a different file per import style.'],
          ],
        }),
        mistake(
          'إنك تكتب `exports = { add }` في CJS. ده بيغير الـ local variable بس، و `module.exports` يفضل `{}`. استخدم `module.exports = { add }` أو `exports.add = add`.',
          'Writing `exports = { add }` in CJS. It only reassigns the local variable; `module.exports` stays `{}`. Use `module.exports = { add }` or `exports.add = add`.',
        ),
        mistake(
          'الـ circular imports: لو `a.js` بيستورد `b.js` و `b.js` بيستورد `a.js`، في CJS هتاخد object ناقص، وفي ESM هتاخد `ReferenceError` (TDZ) لو استخدمت القيمة قبل ما تتعرف. الحل: فك الاعتماد بملف ثالث.',
          'Circular imports: if `a.js` imports `b.js` and vice versa, CJS gives you a partially filled object and ESM throws a `ReferenceError` (TDZ) if a value is used before initialization. Fix it by extracting a third module.',
        ),
        best(
          'للمشاريع الجديدة: `"type": "module"`، الـ prefix `node:` للـ built-ins، و named exports بدل default (أوضح وأسهل في الـ refactoring والـ auto-import).',
          'For new projects: `"type": "module"`, the `node:` prefix for built-ins, and named exports over default (clearer, easier to refactor and auto-import).',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ملف `app.js` في project الـ package.json بتاعه مافيهوش `"type"`. هيتعامل إزاي؟', '`app.js` lives in a project whose package.json has no `"type"`. How is it treated?'),
        options: [t('ESM', 'ESM'), t('CommonJS (مع syntax detection لو فيه import/export)', 'CommonJS (with syntax detection if it contains import/export)'), t('Error', 'Error'), t('TypeScript', 'TypeScript')],
        answer: 1,
        explanation: t('الـ default هو CJS، و Node الحديث بيعمل detection لو لقى ESM syntax.', 'The default is CJS; modern Node detects ESM syntax if present.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه الفرق في الـ output بين CJS و ESM لو عملت export لـ `let count` وزودته بعدين؟', 'What differs between CJS and ESM when you export `let count` and increment it later?'),
        options: [t('مفيش فرق', 'No difference'), t('ESM بيشوف القيمة الجديدة (live binding)، CJS بيشوف نسخة قديمة', 'ESM sees the new value (live binding); CJS sees the stale copy'), t('CJS بيشوف الجديدة', 'CJS sees the new value'), t('الاتنين Error', 'Both throw')],
        answer: 1,
        explanation: t('ESM exports هي bindings للـ variable نفسه.', 'ESM exports are bindings to the variable itself.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إزاي تجيب مسار الفولدر الحالي في ESM؟', 'How do you get the current directory in ESM?'),
        options: [t('`__dirname`', '`__dirname`'), t('`process.cwd()`', '`process.cwd()`'), t('`import.meta.dirname`', '`import.meta.dirname`'), t('`require.main`', '`require.main`')],
        answer: 2,
        explanation: t('`process.cwd()` هو المكان اللي شغلت منه node مش مكان الملف.', '`process.cwd()` is where you launched node, not the file\'s location.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('حوّل module من CJS لـ ESM', 'Convert a module from CJS to ESM'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك `config.cjs` بيستخدم `__dirname` و `require(\'./defaults.json\')` و `module.exports`', 'You have `config.cjs` using `__dirname`, `require(\'./defaults.json\')` and `module.exports`'),
          t('حوّله لـ `config.js` ESM بنفس السلوك، مع named export `loadConfig`', 'Convert it to an ESM `config.js` with the same behavior and a named export `loadConfig`'),
        ],
        hints: [t('استورد JSON بـ `with { type: \'json\' }` أو `createRequire`', 'Import JSON with `with { type: \'json\' }` or `createRequire`')],
        expected: t('`loadConfig()` بيرجع الـ defaults مدموجة مع ملف `config.local.json` لو موجود.', '`loadConfig()` returns defaults merged with `config.local.json` when present.'),
        solution: {
          lang: 'javascript',
          code: `import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import defaults from './defaults.json' with { type: 'json' };

export async function loadConfig() {
  const localPath = join(import.meta.dirname, 'config.local.json');
  try {
    const local = JSON.parse(await readFile(localPath, 'utf8'));
    return { ...defaults, ...local };
  } catch (err) {
    if (err.code === 'ENOENT') return { ...defaults };
    throw err;
  }
}`,
        },
        explanation: t('الـ import attributes (`with { type: \'json\' }`) هي الطريقة الـ standard لاستيراد JSON في ESM، و `import.meta.dirname` بيحل محل `__dirname`.', 'Import attributes (`with { type: \'json\' }`) are the standard way to import JSON in ESM, and `import.meta.dirname` replaces `__dirname`.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين CommonJS و ES Modules؟', 'What is the difference between CommonJS and ES Modules?'),
        a: t(
          'CJS: `require` sync وقت الـ runtime، الـ exports قيمة منسوخة، الملف ملفوف في function فيها `__dirname`. ESM: static `import`/`export` بيتحللوا قبل التنفيذ، التحميل async، live bindings، strict mode دايماً، top-level await، و tree-shaking أسهل. Node بيحدد النوع بالامتداد و `"type"`.',
          'CJS: synchronous runtime `require`, exports are copied values, files wrapped in a function providing `__dirname`. ESM: static `import`/`export` analyzed before execution, async loading, live bindings, always strict, top-level await, easier tree-shaking. Node picks the type from the extension and `"type"`.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('تقدر تعمل `require` لـ ESM module؟', 'Can you `require` an ESM module?'), t('إيه الـ `exports` field في package.json؟', 'What is the `exports` field in package.json?')],
        mistakes: [t('إنك تقول إن ESM مش مدعوم في Node', 'Claiming ESM is unsupported in Node')],
      },
      {
        q: t('ليه الـ module بيتنفذ مرة واحدة حتى لو اتعمله import من 10 أماكن؟', 'Why does a module execute only once even if imported from 10 places?'),
        a: t(
          'الـ module loader بيعمل cache بالـ resolved path (في CJS `require.cache`، وفي ESM الـ module map). أول import بينفذه، والباقي بياخدوا نفس الـ instance. ده بيخلي الـ module نفسه singleton طبيعي — زي connection pool لـ database.',
          'The loader caches by resolved path (CJS `require.cache`, ESM module map). The first import executes it; the rest receive the same instance. This makes a module a natural singleton — e.g. a database connection pool.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['node-npm', 'js-basics', 'typescript'],
    realWorld: [
      t('مكتبات كبيرة زي `chalk` و `node-fetch` بقت ESM-only، فمشاريع CJS كانت لازم تستخدم `import()` لحد ما `require(esm)` نزل.', 'Major libraries like `chalk` and `node-fetch` went ESM-only, so CJS projects had to use `import()` until `require(esm)` landed.'),
      t('الـ `exports` field بيستخدمه كل package حديث عشان يخفي الـ internals ويدعم CJS و ESM مع بعض.', 'Every modern package uses the `exports` field to hide internals and support both CJS and ESM.'),
    ],
  },

  // ─────────────────────────────────────────────── node-npm
  {
    id: 'node-npm',
    title: t('npm و package.json', 'npm and package.json'),
    summary: t(
      'إدارة الـ dependencies صح: package.json، الـ semver، الـ lockfile، الـ scripts، npx، و `node --test`.',
      'Managing dependencies properly: package.json, semver, the lockfile, scripts, npx and `node --test`.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    prerequisites: ['node-modules'],
    objectives: [
      t('تفهم كل field مهم في package.json', 'Understand every important package.json field'),
      t('تفرق بين dependencies و devDependencies و peerDependencies', 'Distinguish dependencies, devDependencies and peerDependencies'),
      t('تقرا الـ semver ranges وتفهم دور الـ lockfile و `npm ci`', 'Read semver ranges and understand the lockfile and `npm ci`'),
      t('تكتب npm scripts وتشغل tests بـ `node --test`', 'Write npm scripts and run tests with `node --test`'),
    ],
    sections: [
      sec('package-json', t('الـ package.json', 'package.json'), [
        p(
          'الـ package.json هو "بطاقة الهوية" بتاعة المشروع: اسمه، نوع الـ modules، الـ dependencies، والأوامر. اعمله بـ `npm init -y`.',
          'package.json is the project\'s "ID card": its name, module type, dependencies and commands. Create it with `npm init -y`.',
        ),
        code('json', `
          {
            "name": "tasks-api",
            "version": "1.0.0",
            "type": "module",
            "main": "src/server.js",
            "engines": { "node": ">=22" },
            "scripts": {
              "dev": "node --watch --env-file=.env src/server.js",
              "start": "node src/server.js",
              "test": "node --test",
              "lint": "eslint ."
            },
            "dependencies": {
              "express": "^5.1.0"
            },
            "devDependencies": {
              "eslint": "^9.39.0"
            }
          }
        `, {
          notes: [
            [4, 'بيخلي كل `.js` يتعامل كـ ES module.', 'Makes every `.js` an ES module.'],
            [6, '`engines` بيوثق الإصدار المطلوب؛ مع `engine-strict=true` في `.npmrc` بيمنع التسطيب على إصدار غلط.', '`engines` documents the required version; with `engine-strict=true` in `.npmrc` it blocks installs on the wrong version.'],
            [8, 'Node نفسه بيعمل watch ويقرا الـ `.env` — مفيش `nodemon` ولا `dotenv`.', 'Node itself watches and loads `.env` — no `nodemon` or `dotenv`.'],
            [10, '`node --test` بيدور على ملفات `*.test.js` وغيرها تلقائياً.', '`node --test` auto-discovers `*.test.js` and similar files.'],
          ],
        }),
      ]),
      sec('deps', t('أنواع الـ Dependencies', 'Dependency types'), [
        table(
          [t('النوع', 'Type'), t('بيتسطب امتى', 'Installed when'), t('أمثلة', 'Examples')],
          ['dependencies', t('دايماً، حتى في الـ production', 'Always, including production'), 'express, mongoose, zod'],
          ['devDependencies', t('في التطوير بس (`npm ci --omit=dev` بيشيلها)', 'Development only (`npm ci --omit=dev` skips them)'), 'eslint, vitest, typescript, @types/*'],
          ['peerDependencies', t('الـ host project هو اللي بيوفرها', 'The host project provides them'), t('plugin لـ React بيطلب `react`', 'A React plugin requires `react`')],
          ['optionalDependencies', t('لو التسطيب فشل مش مشكلة', 'Install failure is tolerated'), t('native addons اختيارية', 'Optional native addons')],
        ),
        code('bash', `
          npm install express          # adds to dependencies
          npm install -D vitest        # adds to devDependencies
          npm uninstall express
          npm outdated                 # what has newer versions
          npm ls express               # why/where is it installed
          npm audit                    # known vulnerabilities
        `),
      ]),
      sec('semver', t('الـ Semver والـ Lockfile', 'Semver and the lockfile'), [
        p(
          'الـ version `MAJOR.MINOR.PATCH`: الـ MAJOR = breaking changes، الـ MINOR = features متوافقة، الـ PATCH = bug fixes. الـ range في package.json بيحدد إيه المسموح:',
          'A version is `MAJOR.MINOR.PATCH`: MAJOR = breaking changes, MINOR = compatible features, PATCH = bug fixes. The range in package.json defines what is allowed:',
        ),
        table(
          ['Range', t('يقبل', 'Accepts'), t('ملاحظة', 'Note')],
          ['`^5.1.0`', '`>=5.1.0 <6.0.0`', t('الـ default في npm', 'npm default')],
          ['`~5.1.0`', '`>=5.1.0 <5.2.0`', t('patches بس', 'Patches only')],
          ['`5.1.0`', t('بالظبط', 'Exactly'), t('pinning', 'Pinning')],
          ['`^0.3.2`', '`>=0.3.2 <0.4.0`', t('تحت 1.0 الـ minor بيتعامل كـ breaking', 'Below 1.0 minor counts as breaking')],
        ),
        p(
          'الـ range لوحده معناه إن تسطيبين في يومين مختلفين ممكن يجيبوا versions مختلفة. عشان كده فيه `package-lock.json`: بيسجل الـ version **الفعلية** والـ integrity hash لكل package في الشجرة كلها (حتى الـ transitive). اعمله commit دايماً.',
          'A range alone means two installs on different days may get different versions. That is why `package-lock.json` exists: it records the **exact** version and integrity hash of every package in the full tree (including transitive ones). Always commit it.',
        ),
        table(
          [t('الأمر', 'Command'), t('بيعمل إيه', 'Does what'), t('امتى', 'When')],
          ['`npm install`', t('بيحل الـ ranges وممكن يحدّث الـ lockfile', 'Resolves ranges and may update the lockfile'), t('على جهازك وانت بتضيف/تحدّث', 'Locally when adding/updating')],
          ['`npm ci`', t('بيمسح `node_modules` ويسطب الـ lockfile بالظبط؛ بيفشل لو مش متطابق مع package.json', 'Deletes `node_modules` and installs the lockfile exactly; fails if it disagrees with package.json'), t('CI و Docker و production', 'CI, Docker and production')],
        ),
        warn(
          'الـ supply-chain attacks حقيقية (packages اتسرقت حسابات أصحابها واتحط فيها malware في 2025). قلل الـ dependencies، استخدم `npm ci`، راجع `npm audit`، وفعّل الـ 2FA على حساب npm بتاعك.',
          'Supply-chain attacks are real (maintainer accounts were hijacked and packages shipped malware in 2025). Minimize dependencies, use `npm ci`, review `npm audit`, and enable 2FA on your npm account.',
        ),
      ]),
      sec('scripts', t('الـ Scripts و npx', 'Scripts and npx'), [
        p(
          'أي script بيتشغل بـ `npm run <name>` (و `start`/`test` من غير `run`). npm بيضيف `node_modules/.bin` للـ PATH، فتقدر تكتب `eslint` من غير المسار الكامل. فيه كمان hooks: `pretest` بيتشغل قبل `test` تلقائياً.',
          'Any script runs with `npm run <name>` (`start`/`test` work without `run`). npm prepends `node_modules/.bin` to PATH, so you can write `eslint` without the full path. There are also hooks: `pretest` runs automatically before `test`.',
        ),
        code('bash', `
          npm run dev
          npm test -- --test-name-pattern="login"   # args after -- go to the script
          npx create-vite@latest my-app              # run a package binary without installing globally
          node --run dev                             # Node 22+: runs package.json scripts directly, faster
        `, {
          notes: [
            [4, '`node --run` أسرع من `npm run` لأنه مابيحملش npm، بس مابيدعمش الـ pre/post hooks.', '`node --run` starts faster than `npm run` since it skips loading npm, but it does not support pre/post hooks.'],
          ],
        }),
      ]),
      sec('node-test', t('اختبارات من غير مكتبات: node:test', 'Testing without libraries: node:test'), [
        p(
          'Node فيه test runner مدمج (stable من Node 20). مش محتاج Jest لمشروع backend بسيط. هنستخدمه في [[express-api-testing]].',
          'Node has a built-in test runner (stable since Node 20). You do not need Jest for a simple backend project. We will use it in [[express-api-testing]].',
        ),
        code('javascript', `
          // src/slugify.test.js
          import { test, describe } from 'node:test';
          import assert from 'node:assert/strict';
          import { slugify } from './slugify.js';

          describe('slugify', () => {
            test('lowercases and joins words with dashes', () => {
              assert.equal(slugify('Hello World'), 'hello-world');
            });

            test('strips symbols', () => {
              assert.equal(slugify('Node.js & Express!'), 'nodejs-express');
            });
          });
        `, {
          notes: [
            [3, '`assert/strict` بيستخدم `===` و deepStrictEqual — دايماً استخدمه.', '`assert/strict` uses `===` and deepStrictEqual — always prefer it.'],
          ],
          output: `
            ▶ slugify
              ✔ lowercases and joins words with dashes (0.6ms)
              ✔ strips symbols (0.2ms)
            ▶ slugify (1.9ms)
            ℹ tests 2
            ℹ pass 2
            ℹ fail 0
          `,
        }),
        tip(
          '`node --test --watch` و `node --test --experimental-test-coverage` بيدّوك watch mode و coverage من غير أي package.',
          '`node --test --watch` and `node --test --experimental-test-coverage` give you watch mode and coverage without any package.',
        ),
        mistake(
          'إنك تحط `node_modules` في git، أو تمسح `package-lock.json` "عشان المشاكل تتحل". الـ lockfile هو اللي بيضمن إن الـ production بيشغل نفس الكود اللي اختبرته.',
          'Committing `node_modules` or deleting `package-lock.json` "to fix problems". The lockfile is what guarantees production runs the code you tested.',
        ),
        best(
          'في الـ Dockerfile: انسخ `package*.json` الأول، اعمل `npm ci --omit=dev`، وبعدين انسخ باقي الكود — كده الـ Docker layer cache بيوفر وقت كبير.',
          'In a Dockerfile: copy `package*.json` first, run `npm ci --omit=dev`, then copy the rest — the Docker layer cache saves a lot of time.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('الـ range `^2.3.1` يقبل أنهي version؟', 'Which version does `^2.3.1` accept?'),
        options: [t('3.0.0', '3.0.0'), t('2.9.0', '2.9.0'), t('2.3.0', '2.3.0'), t('1.9.9', '1.9.9')],
        answer: 1,
        explanation: t('الـ caret بيسمح بأي minor/patch أعلى طالما الـ major ثابت.', 'Caret allows any higher minor/patch while the major stays fixed.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه الأمر المناسب في الـ CI؟', 'Which command belongs in CI?'),
        options: [t('`npm install`', '`npm install`'), t('`npm ci`', '`npm ci`'), t('`npm update`', '`npm update`'), t('`npx install`', '`npx install`')],
        answer: 1,
        explanation: t('`npm ci` بيسطب الـ lockfile بالظبط وبيفشل لو فيه اختلاف.', '`npm ci` installs exactly the lockfile and fails on mismatch.'),
        difficulty: 'beginner',
      },
      {
        q: t('فين تحط `typescript` و `@types/node` في backend بيتعمله build؟', 'Where do `typescript` and `@types/node` go in a backend that is built?'),
        options: [t('dependencies', 'dependencies'), t('devDependencies', 'devDependencies'), t('peerDependencies', 'peerDependencies'), t('optionalDependencies', 'optionalDependencies')],
        answer: 1,
        explanation: t('محتاجهم وقت الـ build بس، مش وقت الـ runtime.', 'Needed only at build time, not runtime.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('جهّز مشروع Node حديث', 'Set up a modern Node project'),
        difficulty: 'beginner',
        requirements: [
          t('`package.json` بـ `"type": "module"` و `engines` لـ Node 22+', '`package.json` with `"type": "module"` and `engines` for Node 22+'),
          t('scripts: `dev` (watch + env-file)، `start`، `test`', 'Scripts: `dev` (watch + env-file), `start`, `test`'),
          t('function `sum(numbers)` في `src/math.js` مع 3 tests بـ `node:test`', 'A `sum(numbers)` function in `src/math.js` with 3 `node:test` tests'),
        ],
        expected: t('`npm test` يعدي 3 tests.', '`npm test` passes 3 tests.'),
        solution: {
          lang: 'javascript',
          code: `// src/math.js
export const sum = (numbers = []) => numbers.reduce((total, n) => total + n, 0);

// src/math.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sum } from './math.js';

test('sums numbers', () => assert.equal(sum([1, 2, 3]), 6));
test('empty array is 0', () => assert.equal(sum([]), 0));
test('handles negatives', () => assert.equal(sum([5, -7]), -2));

// package.json scripts:
// "dev": "node --watch --env-file=.env src/server.js",
// "start": "node src/server.js",
// "test": "node --test"`,
        },
        explanation: t('ده الـ baseline لأي مشروع backend: ESM، أدوات Node المدمجة، واختبارات من أول يوم.', 'This is the baseline for any backend project: ESM, Node\'s built-in tools and tests from day one.'),
      },
    ],
    interview: [
      {
        q: t('إيه فايدة package-lock.json، وتعمل commit له ولا لأ؟', 'What is package-lock.json for, and do you commit it?'),
        a: t(
          'بيسجل شجرة الـ dependencies كاملة بالـ versions الفعلية والـ integrity hashes، فكل التسطيبات (dev، CI، prod) تبقى متطابقة و reproducible. أيوه commit دايماً للـ applications، و `npm ci` بيعتمد عليه.',
          'It records the full dependency tree with exact versions and integrity hashes, so every install (dev, CI, prod) is identical and reproducible. Yes, always commit it for applications; `npm ci` relies on it.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('الفرق بين `npm install` و `npm ci`؟', 'Difference between `npm install` and `npm ci`?')],
      },
      {
        q: t('إمتى تستخدم peerDependencies؟', 'When do you use peerDependencies?'),
        a: t(
          'لما تكتب plugin أو library بتشتغل جوه framework لازم يبقى نسخة واحدة منه (React، Express middleware معتمد على version معينة). بدل ما تسطب نسخة خاصة بيك، بتطلب من الـ host project يوفرها — ده بيمنع نسختين من React في نفس الـ bundle مثلاً.',
          'When writing a plugin or library that runs inside a framework of which there must be one copy (React, version-sensitive Express middleware). Instead of bundling your own copy, you require the host project to provide it — preventing, for example, two copies of React in one bundle.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['node-modules', 'node-process-env', 'testing'],
    realWorld: [
      t('الـ CI pipelines بتعمل `npm ci` + cache لـ `~/.npm` عشان التسطيب ياخد ثواني.', 'CI pipelines run `npm ci` with a cached `~/.npm` so installs take seconds.'),
      t('أدوات زي Renovate و Dependabot بتفتح PRs أوتوماتيك لتحديث الـ dependencies حسب الـ semver.', 'Tools like Renovate and Dependabot automatically open PRs to update dependencies based on semver.'),
    ],
  },

  // ─────────────────────────────────────────────── node-fs-path
  {
    id: 'node-fs-path',
    title: t('الـ File System و path', 'The File System and path'),
    summary: t(
      'قراية وكتابة الملفات بالـ promises API، التعامل مع المسارات صح على كل الأنظمة، ومعالجة أخطاء زي ENOENT.',
      'Reading and writing files with the promises API, handling paths correctly across platforms, and errors like ENOENT.',
    ),
    difficulty: 'beginner',
    minutes: 15,
    prerequisites: ['node-modules'],
    objectives: [
      t('تفرق بين أشكال fs الثلاثة: promises و callback و sync', 'Distinguish fs\'s three styles: promises, callback and sync'),
      t('تبني مسارات بـ `path.join`/`resolve` من غير مشاكل Windows/Linux', 'Build paths with `path.join`/`resolve` without Windows/Linux issues'),
      t('تعالج أخطاء الـ fs بالـ error codes', 'Handle fs errors via error codes'),
      t('تتجنب path traversal لما الـ path جاي من user', 'Avoid path traversal when a path comes from a user'),
    ],
    sections: [
      sec('three-apis', t('ثلاث طرق لنفس الحاجة', 'Three APIs for the same thing'), [
        table(
          [t('الشكل', 'Style'), t('Import', 'Import'), t('بيعطّل الـ loop؟', 'Blocks the loop?'), t('استخدمه في', 'Use it for')],
          ['Promises', '`node:fs/promises`', t('لأ', 'No'), t('أي كود application (الـ default)', 'Any application code (the default)')],
          ['Callback', '`node:fs`', t('لأ', 'No'), t('كود قديم؛ أسرع شوية في hot paths', 'Legacy code; marginally faster on hot paths')],
          ['Sync', '`node:fs` (`*Sync`)', t('أيوه', 'Yes'), t('startup، CLI scripts، config loading', 'Startup, CLI scripts, config loading')],
        ),
        code('javascript', `
          import { readFile, writeFile, mkdir, readdir, stat, rm } from 'node:fs/promises';
          import { join } from 'node:path';

          const dir = join(import.meta.dirname, 'data');
          await mkdir(dir, { recursive: true });

          const file = join(dir, 'notes.json');
          await writeFile(file, JSON.stringify([{ id: 1, text: 'buy milk' }], null, 2));

          const notes = JSON.parse(await readFile(file, 'utf8'));
          console.log(notes.length, (await stat(file)).size, 'bytes');

          const entries = await readdir(dir, { withFileTypes: true });
          console.log(entries.map((e) => (e.isDirectory() ? e.name + '/' : e.name)));

          await rm(dir, { recursive: true, force: true });
        `, {
          notes: [
            [5, '`recursive: true` بيعمل الفولدرات الناقصة ومابيرميش error لو موجود.', '`recursive: true` creates missing parents and does not throw if it exists.'],
            [10, 'من غير `\'utf8\'` هيرجع Buffer مش string.', 'Without `\'utf8\'` you get a Buffer, not a string.'],
            [13, '`withFileTypes` بيوفر نداء `stat` لكل ملف.', '`withFileTypes` saves a `stat` call per file.'],
            [16, '`force: true` = زي `rm -rf`، مابيرميش لو مش موجود.', '`force: true` = like `rm -rf`, no error if missing.'],
          ],
          output: `
            1 52 bytes
            [ 'notes.json' ]
          `,
        }),
      ]),
      sec('path', t('الـ path module', 'The path module'), [
        p(
          'Windows بيستخدم `\\\\` و Linux/macOS بيستخدموا `/`. لو عملت concatenation بإيدك (`dir + \'/\' + name`) هتكسر على نظام من الاتنين، أو هتعمل `//` أو مسارات غلط. الـ `path` بيحل ده.',
          'Windows uses `\\\\` while Linux/macOS use `/`. Concatenating by hand (`dir + \'/\' + name`) breaks on one of them or produces `//` and wrong paths. `path` solves that.',
        ),
        code('javascript', `
          import path from 'node:path';

          path.join('/app', 'uploads', '../logs', 'a.log');   // '/app/logs/a.log'
          path.resolve('src', 'index.js');                    // '/home/me/project/src/index.js' (absolute, from cwd)
          path.basename('/a/b/photo.final.png');              // 'photo.final.png'
          path.extname('/a/b/photo.final.png');               // '.png'
          path.parse('/a/b/photo.png');
          // { root: '/', dir: '/a/b', base: 'photo.png', ext: '.png', name: 'photo' }
          path.relative('/app/src', '/app/tests/a.test.js');  // '../tests/a.test.js'
        `, {
          notes: [
            [3, '`join` بيلزق ويعمل normalize (بيحل `..`).', '`join` concatenates and normalizes (resolves `..`).'],
            [4, '`resolve` بيرجع دايماً مسار absolute — بيبدأ من الـ cwd لو مفيش absolute segment.', '`resolve` always returns an absolute path — starting from cwd if no absolute segment is given.'],
          ],
        }),
      ]),
      sec('errors', t('أخطاء الـ fs', 'fs errors'), [
        p(
          'أخطاء الـ fs بتيجي بـ `code` ثابت من الـ OS. اعتمد على الـ `code` مش الـ message.',
          'fs errors come with a stable OS `code`. Rely on `code`, not on the message.',
        ),
        table(
          ['Code', t('المعنى', 'Meaning')],
          ['ENOENT', t('الملف/الفولدر مش موجود', 'File/directory does not exist')],
          ['EEXIST', t('موجود بالفعل (مع `flag: \'wx\'`)', 'Already exists (with `flag: \'wx\'`)')],
          ['EACCES / EPERM', t('مفيش صلاحية', 'Permission denied')],
          ['EISDIR', t('توقعت ملف ولقيت فولدر', 'Expected a file, got a directory')],
          ['EMFILE', t('فتحت ملفات كتير (file descriptors خلصت)', 'Too many open files (file descriptors exhausted)')],
        ),
        code('javascript', `
          import { readFile, writeFile } from 'node:fs/promises';

          async function readJsonOr(file, fallback) {
            try {
              return JSON.parse(await readFile(file, 'utf8'));
            } catch (err) {
              if (err.code === 'ENOENT') return fallback;
              throw err; // permission errors / invalid JSON must not be hidden
            }
          }

          // atomic-ish create: fail if the file already exists
          await writeFile('lock.pid', String(process.pid), { flag: 'wx' });
        `, {
          notes: [
            [7, 'بنبلع ENOENT بس — أي error تاني بيتعمله rethrow.', 'Only ENOENT is swallowed — any other error is rethrown.'],
            [13, '`wx` = اكتب بس لو مش موجود (exclusive) — يمنع race condition بين `exists` ثم `write`.', '`wx` = write only if absent (exclusive) — avoids the race between `exists` then `write`.'],
          ],
        }),
        mistake(
          'إنك تعمل `if (existsSync(f)) readFile(f)`. ده race condition (TOCTOU): الملف ممكن يتمسح بين السطرين. جرّب العملية مباشرة وعالج ENOENT.',
          'Doing `if (existsSync(f)) readFile(f)`. That is a race condition (TOCTOU): the file can vanish between the lines. Attempt the operation directly and handle ENOENT.',
        ),
      ]),
      sec('traversal', t('الأمان: Path Traversal', 'Security: path traversal'), [
        p(
          'لو بتعمل endpoint زي `GET /files/:name` وبتعمل `join(\'uploads\', name)`، الـ attacker يبعت `name = ../../etc/passwd` ويقرا أي ملف على السيرفر. لازم تتأكد إن المسار النهائي لسه جوه الفولدر المسموح.',
          'If you build `GET /files/:name` and call `join(\'uploads\', name)`, an attacker sends `name = ../../etc/passwd` and reads any file on the server. You must verify the final path stays inside the allowed folder.',
        ),
        code('javascript', `
          import path from 'node:path';

          const UPLOADS = path.resolve(import.meta.dirname, 'uploads');

          export function safeResolve(userPath) {
            const target = path.resolve(UPLOADS, userPath);
            if (!target.startsWith(UPLOADS + path.sep)) {
              throw new Error('Path traversal attempt');
            }
            return target;
          }

          console.log(safeResolve('avatar.png'));
          console.log(safeResolve('../../etc/passwd'));
        `, {
          notes: [
            [6, '`resolve` بيحل كل الـ `..` فيطلع المسار الحقيقي.', '`resolve` collapses every `..`, producing the real path.'],
            [7, 'بنضيف `path.sep` عشان `uploads-evil` مايعديش الـ check.', 'Adding `path.sep` stops `uploads-evil` from passing the check.'],
          ],
          output: `
            /app/uploads/avatar.png
            Error: Path traversal attempt
          `,
        }),
        tip(
          'لملفات كبيرة ماتستخدمش `readFile` — هيحمل الملف كله في الـ memory. استخدم streams (`createReadStream`) زي ما هنشوف في [[node-buffers-streams]].',
          'For large files do not use `readFile` — it loads the whole file into memory. Use streams (`createReadStream`), covered in [[node-buffers-streams]].',
        ),
        info(
          'فيه كمان `fs.watch` لمراقبة التغييرات، و `fs.glob` (Node 22+) للبحث بالـ patterns زي `**/*.test.js`.',
          'There is also `fs.watch` for change notifications, and `fs.glob` (Node 22+) for pattern matching like `**/*.test.js`.',
        ),
        best(
          'استخدم `fs/promises` في كل كود الـ server، `path.join`/`resolve` لكل المسارات، `import.meta.dirname` بدل `process.cwd()` للملفات الملحقة بالكود، ووقِف أي path جاي من user بـ safeResolve.',
          'Use `fs/promises` in all server code, `path.join`/`resolve` for every path, `import.meta.dirname` instead of `process.cwd()` for files shipped with the code, and guard any user-supplied path with a safeResolve check.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`path.join(\'/a\', \'b\', \'../c\')` بيرجع إيه؟', 'What does `path.join(\'/a\', \'b\', \'../c\')` return?'),
        options: [t('`/a/b/../c`', '`/a/b/../c`'), t('`/a/c`', '`/a/c`'), t('`/c`', '`/c`'), t('`a/c`', '`a/c`')],
        answer: 1,
        explanation: t('الـ join بيعمل normalize فالـ `..` بتلغي `b`.', 'join normalizes, so `..` cancels `b`.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `readFileSync` جوه route handler فكرة وحشة؟', 'Why is `readFileSync` inside a route handler a bad idea?'),
        options: [t('عشان بيرجع Buffer', 'It returns a Buffer'), t('عشان بيعطّل الـ event loop لكل الـ users', 'It blocks the event loop for every user'), t('عشان deprecated', 'It is deprecated'), t('مش وحشة', 'It is fine')],
        answer: 1,
        explanation: t('الـ sync APIs بتشتغل على الـ main thread.', 'Sync APIs run on the main thread.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي error code معناه الملف مش موجود؟', 'Which error code means the file does not exist?'),
        options: [t('EACCES', 'EACCES'), t('ENOENT', 'ENOENT'), t('EEXIST', 'EEXIST'), t('EMFILE', 'EMFILE')],
        answer: 1,
        explanation: t('ENOENT = Error NO ENTry.', 'ENOENT = Error NO ENTry.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('JSON store بسيط', 'A simple JSON store'),
        difficulty: 'intermediate',
        requirements: [
          t('class `JsonStore(file)` فيها `all()` و `add(item)` و `remove(id)`', 'A `JsonStore(file)` class with `all()`, `add(item)` and `remove(id)`'),
          t('لو الملف مش موجود يعتبره array فاضي', 'Treat a missing file as an empty array'),
          t('الكتابة تكون atomic: اكتب في ملف مؤقت وبعدين `rename`', 'Make writes atomic: write a temp file then `rename`'),
        ],
        hints: [t('`rename` على نفس الـ filesystem عملية atomic', '`rename` on the same filesystem is atomic')],
        expected: t('لو الـ process وقع وسط الكتابة، الملف القديم يفضل سليم.', 'If the process crashes mid-write the old file stays intact.'),
        solution: {
          lang: 'javascript',
          code: `import { readFile, writeFile, rename } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

export class JsonStore {
  constructor(file) { this.file = file; }

  async all() {
    try {
      return JSON.parse(await readFile(this.file, 'utf8'));
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
  }

  async #save(items) {
    const tmp = this.file + '.' + process.pid + '.tmp';
    await writeFile(tmp, JSON.stringify(items, null, 2));
    await rename(tmp, this.file);
  }

  async add(item) {
    const items = await this.all();
    const saved = { id: randomUUID(), ...item };
    items.push(saved);
    await this.#save(items);
    return saved;
  }

  async remove(id) {
    const items = await this.all();
    const next = items.filter((i) => i.id !== id);
    await this.#save(next);
    return next.length !== items.length;
  }
}`,
        },
        explanation: t('الكتابة في ملف مؤقت ثم `rename` بتمنع الملف يبقى نص مكتوب لو حصل crash. لاحظ إن ده مش آمن لو فيه أكتر من process بيكتب في نفس الوقت — ده دور الـ database.', 'Writing a temp file then `rename` prevents a half-written file on crash. Note it is not safe with multiple concurrent writer processes — that is a database\'s job.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تحمي endpoint بيرجع ملفات من path traversal؟', 'How do you protect a file-serving endpoint from path traversal?'),
        a: t(
          'اعمل `path.resolve(baseDir, userInput)` وتأكد إن النتيجة بتبدأ بـ `baseDir + path.sep`. الأفضل كمان: ماتستخدمش اسم الملف من الـ user خالص — خزّن الملفات بـ IDs (UUID) واعمل lookup في الـ database.',
          'Compute `path.resolve(baseDir, userInput)` and verify the result starts with `baseDir + path.sep`. Even better: never use the user\'s filename — store files under IDs (UUIDs) and look them up in the database.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('ليه `path.normalize` لوحده مش كفاية؟', 'Why is `path.normalize` alone not enough?')],
        mistakes: [t('إنك تشيل `../` بـ replace — بيتعدى بـ `....//`', 'Stripping `../` with replace — bypassed with `....//`')],
      },
      {
        q: t('`fs.readFile` بيستخدم الـ thread pool؟', 'Does `fs.readFile` use the thread pool?'),
        a: t(
          'أيوه. libuv بينفذ عمليات الملفات على الـ thread pool لأن أغلب أنظمة التشغيل مالهاش async file I/O موثوق للـ regular files. ده معناه إن عمليات fs كتير متوازية ممكن تزحم الـ pool مع crypto و dns.lookup.',
          'Yes. libuv runs file operations on the thread pool because most OSes lack reliable async I/O for regular files. So many parallel fs operations can saturate the pool alongside crypto and dns.lookup.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['node-buffers-streams', 'node-architecture', 'security'],
    realWorld: [
      t('أدوات الـ build زي Vite بتستخدم `fs.watch` و streams عشان تعمل HMR.', 'Build tools like Vite use `fs.watch` and streams for HMR.'),
      t('ثغرات path traversal ظهرت في packages معروفة لـ static file serving؛ عشان كده `express.static` بيعمل checks قوية جواه.', 'Path traversal vulnerabilities have hit well-known static file serving packages; that is why `express.static` performs strict checks internally.'),
    ],
  },
];

export default lessons;
