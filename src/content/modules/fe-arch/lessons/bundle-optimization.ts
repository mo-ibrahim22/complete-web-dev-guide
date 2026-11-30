import { t, p, ul, ol, code, diagram, table, tip, info, warn, mistake, best, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'fe-arch-bundle-optimization',
  title: t('تحسين الـ Bundle: code splitting و lazy loading و tree shaking', 'Bundle Optimization: Code Splitting, Lazy Loading and Tree Shaking'),
  summary: t(
    'إزاي تقلل الـ JavaScript اللي المستخدم بينزله: تحليل الـ bundle، تقسيمه حسب الـ routes والـ components، الـ tree shaking وشروطه، اختيار dependencies أخف، والـ budgets.',
    'How to reduce the JavaScript users download: analyzing the bundle, splitting by route and component, tree shaking and its preconditions, choosing lighter dependencies, and budgets.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('الأداء', 'Performance'),
  prerequisites: ['fe-arch-folder-structure'],
  objectives: [
    t('تفهم ليه حجم الـ JS بيأثر أكتر من حجم الصور', 'Understand why JS size costs more than image size'),
    t('تحلل الـ bundle وتلاقي أكبر المشاكل', 'Analyze the bundle and find the biggest offenders'),
    t('تطبق route و component splitting بـ dynamic `import()`', 'Apply route and component splitting with dynamic `import()`'),
    t('تكتب كود قابل للـ tree shaking', 'Write tree-shakeable code'),
  ],
  sections: [
    sec('why', t('ليه الـ JS غالي؟', 'Why is JS expensive?'), [
      p(
        "100KB صورة و 100KB JavaScript مش زي بعض. الصورة بتتعمل decode وخلاص. الـ JS لازم يتنزل، يتعمل له **parse** و **compile** و **execute** على الـ main thread — وعلى موبايل متوسط ده ممكن ياخد أضعاف الوقت. وطول ما الـ main thread مشغول، المستخدم بيضغط ومفيش رد (INP وحش). شوف [[fe-arch-web-vitals]].",
        "100KB of image and 100KB of JavaScript are not equal. An image is just decoded. JS must be downloaded, **parsed**, **compiled** and **executed** on the main thread — on a mid-range phone that takes many times longer. While the main thread is busy, taps get no response (bad INP). See [[fe-arch-web-vitals]].",
      ),
      diagram(`
        flowchart LR
          D["Download"] --> P["Parse"] --> C["Compile"] --> E["Execute"] --> I["Interactive"]
      `),
    ]),
    sec('analyze', t('حلل الأول', 'Analyze first'), [
      code('bash', `
        # Vite
        npx vite-bundle-visualizer
        # webpack / Next.js
        ANALYZE=true next build        # with @next/bundle-analyzer
        # Angular
        ng build --stats-json && npx esbuild-visualizer --metadata dist/app/stats.json
        # check a package cost before installing
        npx bundle-phobia-cli date-fns
      `),
      ol(
        ["دوّر على أكبر 5 مربعات في الـ treemap.", "Find the 5 largest boxes in the treemap."],
        ["اسأل: ده محتاجه في أول صفحة؟ لو لأ → lazy.", "Ask: is it needed on the first page? If not → lazy."],
        ["اسأل: فيه بديل أصغر أو native API؟", "Ask: is there a smaller alternative or a native API?"],
        ["اسأل: هل بتتحمل مرتين (نسختين من نفس المكتبة)؟", "Ask: is it loaded twice (two versions of the same lib)?"],
      ),
    ]),
    sec('splitting', t('Code splitting', 'Code splitting'), [
      p(
        "الـ dynamic `import()` بيقول للـ bundler: \"اعمل الملف ده chunk منفصل وحمّله لما أطلبه\". أعلى مكسب بييجي من التقسيم حسب الـ **routes** (كل صفحة chunk)، وبعدين حسب **components** تقيلة مش ظاهرة فورًا (charts، editors، modals).",
        "Dynamic `import()` tells the bundler: \"make this a separate chunk and load it on demand\". The biggest win is splitting by **route** (one chunk per page), then by heavy **components** not visible immediately (charts, editors, modals).",
      ),
      code('tsx', `
        import { lazy, Suspense, useState } from 'react';

        const AdminPage = lazy(() => import('./pages/AdminPage'));
        const RichEditor = lazy(() => import('./components/RichEditor'));

        export function PostForm() {
          const [editing, setEditing] = useState(false);
          return editing ? (
            <Suspense fallback={<p>Loading editor…</p>}>
              <RichEditor />
            </Suspense>
          ) : (
            <button onClick={() => setEditing(true)} onMouseEnter={() => import('./components/RichEditor')}>
              Write a post
            </button>
          );
        }
      `, {
        notes: [
          [4, 'الـ editor (ممكن 300KB) مش بيتحمل غير لما المستخدم يحتاجه.', 'The editor (maybe 300KB) loads only when needed.'],
          [13, 'Prefetch على الـ hover: لما يضغط فعلًا الـ chunk غالبًا بيكون نزل.', 'Prefetch on hover: by the time they click, the chunk is usually loaded.'],
        ],
      }),
      table(
        ['Framework', 'Route splitting', 'Component splitting'],
        ['React', '`lazy()` + React Router `lazy`', '`lazy()` + `<Suspense>`'],
        ['Next.js', t('تلقائي لكل page', 'Automatic per page'), '`next/dynamic`'],
        ['Angular', '`loadComponent` / `loadChildren`', '`@defer`'],
      ),
      mistake(
        "تقسيم مبالغ فيه: 200 chunk صغير كل واحد 2KB = طلبات كتير و waterfalls. قسّم على حدود منطقية (صفحة، feature، component تقيل).",
        "Over-splitting: 200 chunks of 2KB each means many requests and waterfalls. Split on meaningful boundaries (page, feature, heavy component).",
      ),
    ]),
    sec('tree-shaking', t('الـ Tree shaking', 'Tree shaking'), [
      p(
        "الـ tree shaking هو إن الـ bundler يشيل الكود اللي محدش عمله import. بيشتغل بس مع **ES modules** (`import`/`export` static) لأن الـ bundler يقدر يحللهم وقت الـ build. شروطه: المكتبة تكون ESM، تعلن `\"sideEffects\": false`، وإنت تعمل named imports.",
        "Tree shaking means the bundler drops code nobody imports. It works only with **ES modules** (static `import`/`export`) because the bundler can analyze them at build time. Preconditions: the library ships ESM, declares `\"sideEffects\": false`, and you use named imports.",
      ),
      code('typescript', `
        // bad: pulls the whole library (CommonJS, ~70KB)
        import _ from 'lodash';
        _.debounce(fn, 300);

        // good: ESM, only debounce is bundled
        import { debounce } from 'lodash-es';

        // even better: native APIs
        const fmt = new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' });   // instead of moment
        const id = crypto.randomUUID();                                            // instead of uuid
        const copy = structuredClone(obj);                                         // instead of cloneDeep
      `, {
        notes: [
          [2, 'الـ default import من CommonJS ما ينفعش يتعمله tree shaking.', 'A default import from CommonJS cannot be tree-shaken.'],
          [9, '`Intl` موجود في كل المتصفحات وحجمه صفر في الـ bundle.', '`Intl` is built into every browser and costs zero bundle bytes.'],
        ],
      }),
      code('json', `
        {
          "name": "@shop/ui",
          "type": "module",
          "exports": { ".": "./dist/index.js" },
          "sideEffects": ["*.css"]
        }
      `, {
        title: t('package.json لمكتبتك الداخلية', 'package.json for your internal library'),
        notes: [[5, 'كل الملفات ما عدا الـ CSS ممكن تتشال لو مش مستخدمة.', 'Every file except CSS can be dropped if unused.']],
      }),
      warn(
        "الـ barrel files (`index.ts` بيعمل re-export لكل حاجة) ممكن تبوّظ الـ tree shaking لو فيه module فيه side effect، وبتبطّأ الـ dev server. استخدمها بحذر للـ public API بس.",
        "Barrel files (`index.ts` re-exporting everything) can defeat tree shaking if any module has side effects, and slow the dev server. Use them sparingly, only for public APIs.",
      ),
    ]),
    sec('more', t('حاجات تانية بتفرق', 'Other things that matter'), [
      ul(
        ["**Compression**: Brotli على السيرفر/CDN بيقلل الـ JS حوالي 20% أكتر من gzip.", "**Compression**: Brotli on the server/CDN shrinks JS ~20% more than gzip."],
        ["**Modern targets**: متعملش transpile لـ ES5 لو مش محتاج تدعم متصفحات قديمة — polyfills بتزود الحجم.", "**Modern targets**: do not transpile to ES5 unless needed — polyfills add weight."],
        ["**Long-term caching**: أسماء ملفات فيها hash (`app.3f9a.js`) + `Cache-Control: immutable`.", "**Long-term caching**: hashed filenames (`app.3f9a.js`) + `Cache-Control: immutable`."],
        ["**Third-party scripts** (analytics، chat widgets) غالبًا أكبر من كودك — حمّلها `defer` أو بعد التفاعل.", "**Third-party scripts** (analytics, chat widgets) often outweigh your code — load them `defer` or after interaction."],
      ),
      code('json', `
        // size-limit config, runs in CI
        [{ "path": "dist/assets/index-*.js", "limit": "170 kB" }]
      `, {
        notes: [[2, 'الـ PR يفشل لو الـ main bundle عدّى الحد — بيمنع الزيادة التدريجية.', 'The PR fails when the main bundle exceeds the limit — preventing gradual bloat.']],
      }),
      best(
        "خلي هدفك initial JS أقل من ~170KB compressed للصفحات المهمة على الموبايل، وراقبه في كل PR.",
        "Aim for under ~170KB compressed initial JS on key mobile pages, and watch it on every PR.",
      ),
      tip(
        "React Server Components و Angular `@defer` و islands architecture كلها أفكار لتقليل الـ JS اللي بيوصل للمتصفح من الأساس. شوف [[react]] و [[nextjs]].",
        "React Server Components, Angular `@defer` and islands architecture all aim to ship less JS to the browser at all. See [[react]] and [[nextjs]].",
      ),
      info(
        "`<link rel=\"modulepreload\">` بيخلي المتصفح يبدأ ينزل chunks مهمة بدري من غير ما يستنى الـ JS اللي بيطلبها.",
        "`<link rel=\"modulepreload\">` lets the browser start fetching important chunks early without waiting for the JS that requests them.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ليه الـ tree shaking ما بيشتغلش مع CommonJS كويس؟', 'Why does tree shaking not work well with CommonJS?'),
      options: [t('`require` ديناميكي ومش بيتحلل وقت الـ build', '`require` is dynamic and not statically analyzable'), t('CommonJS أبطأ', 'CommonJS is slower'), t('مش مدعوم في Node', 'Unsupported in Node')],
      answer: 0,
      explanation: t('الـ ESM static فالـ bundler يعرف إيه المستخدم.', 'ESM is static so the bundler knows what is used.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أعلى مكسب في الـ code splitting عادةً بييجي من؟', 'The biggest code-splitting win usually comes from?'),
      options: [t('التقسيم حسب الـ route', 'Splitting by route'), t('تقسيم كل component', 'Splitting every component'), t('تقسيم الـ CSS', 'Splitting CSS')],
      answer: 0,
      explanation: t('كل صفحة بتنزل الكود بتاعها بس.', 'Each page downloads only its own code.'),
      difficulty: 'beginner',
    },
    {
      q: t('`"sideEffects": false` في package.json معناه؟', 'What does `"sideEffects": false` in package.json mean?'),
      options: [t('أي ملف مش مستخدم ممكن يتشال بأمان', 'Any unused file can be safely dropped'), t('المكتبة مفيهاش functions', 'The library has no functions'), t('بيمنع الـ minification', 'Disables minification')],
      answer: 0,
      explanation: t('import الملف لوحده مش بيعمل حاجة.', 'Importing a file alone does nothing observable.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('قلّل bundle صفحة Dashboard', 'Shrink a dashboard page bundle'),
      difficulty: 'intermediate',
      requirements: [
        t('الصفحة بتعمل import لـ `moment`، `lodash`، و chart library 250KB ظاهرة تحت الـ fold', 'The page imports `moment`, `lodash`, and a 250KB chart library shown below the fold'),
        t('اكتب النسخة المحسنة', 'Write the optimized version'),
      ],
      solution: {
        lang: 'tsx',
        code: `import { lazy, Suspense } from 'react';
import { debounce } from 'lodash-es';                      // was: import _ from 'lodash'
const SalesChart = lazy(() => import('./SalesChart'));      // chart lib moves to its own chunk

const dateFmt = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }); // was: moment

export function Dashboard({ orders }: { orders: Order[] }) {
  return (
    <>
      <OrdersTable orders={orders} format={d => dateFmt.format(new Date(d))} />
      <LazyOnView fallback={<div style={{ height: 320 }} />}>
        <Suspense fallback={<div style={{ height: 320 }} />}>
          <SalesChart orders={orders} />
        </Suspense>
      </LazyOnView>
    </>
  );
}`,
      },
      explanation: t(
        'شلنا moment بـ Intl (صفر bytes)، lodash بـ named import من lodash-es، والـ chart بقى chunk بيتحمل لما يقرب من الشاشة. الـ placeholder بارتفاع ثابت بيمنع CLS.',
        'moment replaced by Intl (zero bytes), lodash by a named lodash-es import, and the chart became a chunk loaded near the viewport. A fixed-height placeholder prevents CLS.',
      ),
    },
  ],
  interview: [
    {
      q: t('الـ bundle بتاع التطبيق 2MB. هتعمل إيه؟', 'The app bundle is 2MB. What do you do?'),
      a: t(
        "أحلل بـ visualizer وأحدد أكبر المكتبات. أعمل route splitting، و lazy للـ components التقيلة (charts، editors)، أستبدل مكتبات تقيلة بـ native APIs أو بدائل ESM، أتأكد مفيش نسخ مكررة، أراجع الـ third-party scripts، وأحط size budget في الـ CI.",
        "Analyze with a visualizer to find the largest libraries. Apply route splitting and lazy-load heavy components (charts, editors), replace heavy libs with native APIs or ESM alternatives, check for duplicate versions, review third-party scripts, and add a size budget in CI.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إيه شروط الـ tree shaking؟', 'What are the preconditions for tree shaking?'),
      a: t(
        "ES modules static، مكتبة معلنة `sideEffects` صح، named imports، و production build بـ minifier بيشيل الـ dead code.",
        "Static ES modules, a library declaring `sideEffects` correctly, named imports, and a production build whose minifier removes dead code.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['fe-arch-rendering-optimization', 'fe-arch-web-vitals', 'fe-arch-folder-structure', 'react', 'angular'],
  realWorld: [
    t('استبدال moment بـ date-fns أو Intl بيوفر 200KB+ في مشاريع كتير.', 'Replacing moment with date-fns or Intl saves 200KB+ in many projects.'),
    t('size-limit في CI لمكتبات open source زي Preact و Nano ID.', 'size-limit in CI for open-source libraries like Preact and Nano ID.'),
  ],
};

export default lesson;
