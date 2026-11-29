import { t, p, h, ul, ol, code, diagram, table, tip, info, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-intro',
  title: t('مقدمة في Angular: التاريخ والمعمارية والـ CLI', 'Introduction to Angular: History, Architecture and the CLI'),
  summary: t(
    'Angular إيه، جه منين، فرقه عن AngularJS، المعمارية بتاعته، والـ CLI وشكل المشروع في Angular 20.',
    'What Angular is, where it came from, how it differs from AngularJS, its architecture, and the CLI and project layout in Angular 20.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  group: t('الأساسيات', 'Fundamentals'),
  prerequisites: ['typescript', 'js-advanced'],
  objectives: [
    t('تعرف Angular إيه وليه بيتسمى framework مش library', 'Explain what Angular is and why it is a framework rather than a library'),
    t('تفرق بين AngularJS (1.x) و Angular (2+) وتعرف تاريخ الإصدارات المهمة', 'Distinguish AngularJS (1.x) from Angular (2+) and know the key release milestones'),
    t('ترسم المعمارية: components و templates و services و DI و router', 'Sketch the architecture: components, templates, services, DI and the router'),
    t('تستخدم الـ Angular CLI عشان تعمل مشروع وتولد ملفات وتبني للـ production', 'Use the Angular CLI to create a project, generate files and build for production'),
    t('تفهم كل ملف في مشروع Angular 20 جديد بيعمل إيه', 'Understand what every file in a fresh Angular 20 project does'),
  ],
  sections: [
    sec('what', t('يعني إيه Angular؟', 'What is Angular?'), [
      p(
        "بص، Angular هو **framework** كامل لبناء web applications بالـ TypeScript، معمول ومدعوم من Google. الفرق بينه وبين library زي React إن Angular بيجيلك \"البطارية جوه العلبة\": routing، forms، HttpClient، Dependency Injection، testing، i18n، SSR — كلهم رسميين ومن نفس الفريق ونفس رقم الإصدار. يعني مش هتقعد تختار 10 مكتبات وتربطهم ببعض.",
        "Angular is a complete **framework** for building web applications in TypeScript, built and maintained by Google. Unlike a library such as React, Angular ships \"batteries included\": routing, forms, HttpClient, Dependency Injection, testing utilities, i18n and SSR are all official, maintained by the same team and released under the same version number. You do not assemble a stack from ten third-party packages.",
      ),
      p(
        "الفكرة الأساسية: الـ UI بتاعك عبارة عن **شجرة components**. كل component عبارة عن TypeScript class + template (HTML) + styles. الـ logic اللي مش UI (زي الكلام مع الـ API أو الـ state المشترك) بيتحط في **services** وبيوصل للـ components عن طريق **Dependency Injection**.",
        "The core idea: your UI is a **tree of components**. Each component is a TypeScript class + a template (HTML) + styles. Non-UI logic (talking to APIs, shared state) lives in **services**, which reach components through **Dependency Injection**.",
      ),
      table(
        [t('الخاصية', 'Trait'), t('Angular', 'Angular'), t('React', 'React')],
        [t('النوع', 'Kind'), t('Framework كامل', 'Full framework'), t('UI library', 'UI library')],
        [t('اللغة', 'Language'), 'TypeScript (required)', t('JS أو TS', 'JS or TS')],
        [t('الـ Templates', 'Templates'), t('HTML + syntax خاص (`@if`, bindings)', 'HTML + special syntax (`@if`, bindings)'), 'JSX'],
        [t('الـ Reactivity', 'Reactivity'), t('Signals (+ RxJS)', 'Signals (+ RxJS)'), t('State + re-render', 'State + re-render')],
        ['DI', t('مدمج وأساسي', 'Built in and central'), t('مفيش (Context بس)', 'None (Context only)')],
        [t('Routing / Forms / HTTP', 'Routing / Forms / HTTP'), t('رسمي', 'Official packages'), t('مكتبات خارجية', 'Third-party')],
      ),
      info(
        "عشان كده Angular منتشر جدًا في الـ enterprise والبنوك والشركات الكبيرة: فريق فيه 40 developer محتاج conventions ثابتة، و Angular بيفرض الـ conventions دي.",
        "That is why Angular is popular in enterprises, banks and large companies: a team of 40 developers needs fixed conventions, and Angular enforces them.",
      ),
    ]),
    sec('history', t('التاريخ: من AngularJS لـ Angular 20', 'History: from AngularJS to Angular 20'), [
      p(
        "سنة 2010 Google طلعت **AngularJS** (1.x): مكتوب بالـ JavaScript، بيعتمد على `$scope` و **dirty checking** عن طريق الـ digest cycle — يعني كل شوية يلف على كل الـ watchers يشوف حاجة اتغيرت ولا لأ. ده كان بطيء مع الصفحات الكبيرة. سنة 2016 الفريق عمل **rewrite كامل** وسماه Angular (2+): TypeScript، components بدل controllers، ونظام change detection جديد. الاتنين مختلفين تمامًا — مفيش upgrade مباشر، وAngularJS وصل End-of-Life في يناير 2022.",
        "In 2010 Google released **AngularJS** (1.x): JavaScript-based, built on `$scope` and **dirty checking** through the digest cycle — repeatedly walking every watcher to see whether something changed. That got slow on large pages. In 2016 the team did a **complete rewrite** called Angular (2+): TypeScript, components instead of controllers, and a new change-detection system. They are entirely different frameworks — there is no direct upgrade, and AngularJS reached End-of-Life in January 2022.",
      ),
      table(
        [t('الإصدار', 'Version'), t('أهم حاجة', 'Headline change')],
        ['v2 (2016)', t('الـ rewrite: TypeScript و components و RxJS', 'The rewrite: TypeScript, components, RxJS')],
        ['v9 (2020)', t('محرك Ivy: bundles أصغر و compile أسرع', 'Ivy engine: smaller bundles, faster compilation')],
        ['v14 (2022)', t('`inject()` و typed forms و standalone (preview)', '`inject()`, typed forms, standalone (preview)')],
        ['v16 (2023)', t('Signals (preview) و hydration و `DestroyRef`', 'Signals (preview), hydration, `DestroyRef`')],
        ['v17 (2023)', t('`@if/@for/@defer` و esbuild/Vite builder و angular.dev', '`@if/@for/@defer`, esbuild/Vite builder, angular.dev')],
        ['v19 (2024)', t('standalone بقى الـ default و `linkedSignal` و incremental hydration (preview)', 'standalone by default, `linkedSignal`, incremental hydration (preview)')],
        ['v20 (2025)', t('effect/linkedSignal/toSignal بقوا stable، zoneless stable في v20.2، `afterEveryRender`', 'effect/linkedSignal/toSignal stable, zoneless stable in v20.2, `afterEveryRender`')],
      ),
      version(
        "Angular بيطلع major version كل 6 شهور تقريبًا (مايو ونوفمبر)، وكل major ليه 18 شهر support. الكورس ده بيستهدف Angular 20، ومعظم الكلام صالح لـ v21.",
        "Angular ships a major version roughly every 6 months (May and November), each with 18 months of support. This course targets Angular 20; nearly everything applies to v21 as well.",
      ),
      mistake(
        "إنك تدور على حل في Stack Overflow وتلاقي `$scope` أو `ng-controller` وتفتكره Angular. ده AngularJS — framework تاني خالص ومات.",
        "Searching Stack Overflow, finding `$scope` or `ng-controller`, and assuming it is Angular. That is AngularJS — a different, dead framework.",
      ),
    ]),
    sec('architecture', t('المعمارية: الأجزاء بتتكلم مع بعض إزاي', 'Architecture: how the pieces talk to each other'), [
      p(
        "تخيل مطعم: الـ **components** هما الجرسونات اللي بيتعاملوا مع الزبون (الـ UI)، الـ **services** هما المطبخ (الـ logic والداتا)، والـ **injector** هو المدير اللي بيوزع: \"إنت يا جرسون هتشتغل مع المطبخ ده\". الـ **router** هو اللي بيقرر الزبون يقعد في أنهي صالة (أنهي component يظهر حسب الـ URL).",
        "Think of a restaurant: **components** are the waiters dealing with the customer (the UI), **services** are the kitchen (logic and data), and the **injector** is the manager who assigns \"you, waiter, work with this kitchen\". The **router** decides which hall the customer sits in (which component shows for a given URL).",
      ),
      diagram(
        t(
          `
          flowchart TB
            Boot["main.ts: bootstrapApplication"] --> Config["app.config.ts: providers"]
            Boot --> Root["AppComponent - الـ root"]
            Config --> EnvInj["Environment Injector: services عامة"]
            Root --> Router["router-outlet"]
            Router --> Page["ProductsPage component"]
            Page --> Child["ProductCard component"]
            Page -- "inject()" --> Svc["ProductsService"]
            Svc -- "inject()" --> Http["HttpClient"]
            Http --> API["REST API"]
            EnvInj -.-> Svc
            Page --> Tpl["Template + bindings"]
            Tpl --> DOM["DOM"]
          `,
          `
          flowchart TB
            Boot["main.ts: bootstrapApplication"] --> Config["app.config.ts: providers"]
            Boot --> Root["AppComponent - root"]
            Config --> EnvInj["Environment Injector: app-wide services"]
            Root --> Router["router-outlet"]
            Router --> Page["ProductsPage component"]
            Page --> Child["ProductCard component"]
            Page -- "inject()" --> Svc["ProductsService"]
            Svc -- "inject()" --> Http["HttpClient"]
            Http --> API["REST API"]
            EnvInj -.-> Svc
            Page --> Tpl["Template + bindings"]
            Tpl --> DOM["DOM"]
          `,
        ),
        t('المعمارية الأساسية لتطبيق Angular حديث', 'Core architecture of a modern Angular app'),
      ),
      ul(
        ["**Components**: الـ UI. كل component = class + template + styles + selector (زي `<app-product-card>`).", "**Components**: the UI. Each component = class + template + styles + a selector (like `<app-product-card>`)."],
        ["**Templates**: HTML فيه bindings (`{{ }}`, `[prop]`, `(event)`) و control flow (`@if`, `@for`).", "**Templates**: HTML with bindings (`{{ }}`, `[prop]`, `(event)`) and control flow (`@if`, `@for`)."],
        ["**Directives و Pipes**: بيزودوا سلوك على الـ DOM أو بيحولوا القيم في العرض.", "**Directives & Pipes**: add behaviour to DOM elements or transform values for display."],
        ["**Services + DI**: logic قابل لإعادة الاستخدام، بيتعمله inject في أي component.", "**Services + DI**: reusable logic injected wherever needed."],
        ["**Router**: بيربط URLs بـ components وبيعمل lazy loading.", "**Router**: maps URLs to components and handles lazy loading."],
        ["**Change detection**: بيحدث الـ DOM لما الـ state يتغير — حديثًا بالـ Signals.", "**Change detection**: updates the DOM when state changes — nowadays driven by Signals."],
      ),
      p(
        "خلي بالك: Angular **compiler** بيحول الـ templates لـ JavaScript instructions وقت الـ build (AOT — Ahead-of-Time). يعني مفيش HTML parsing في المتصفح، والـ errors في الـ template بتظهر وقت الـ build مش وقت التشغيل.",
        "Note: the Angular **compiler** turns templates into JavaScript instructions at build time (AOT — Ahead-of-Time). There is no template parsing in the browser, and template errors surface at build time, not at runtime.",
      ),
    ]),
    sec('cli', t('الـ Angular CLI', 'The Angular CLI'), [
      p(
        "الـ CLI (`ng`) هو أداتك الأساسية: بيعمل المشروع، بيولد الملفات بالـ conventions الصح، بيشغل dev server، بيبني، وبيعمل migrations لما تعمل update.",
        "The CLI (`ng`) is your main tool: it scaffolds projects, generates files with the right conventions, runs the dev server, builds, and runs migrations when you update.",
      ),
      code('bash', `
        npm install -g @angular/cli
        ng new shop --style=scss --ssr=false
        cd shop
        ng serve --open
        ng generate component features/products/product-card
        ng g service core/auth
        ng build
        ng update @angular/core @angular/cli
      `, {
        notes: [
          [1, 'بتسطب الـ CLI global مرة واحدة.', 'Install the CLI globally once.'],
          [2, 'مشروع جديد. `--ssr` بيسألك لو عايز Server-Side Rendering.', 'Create a new project. `--ssr` controls Server-Side Rendering.'],
          [4, 'dev server على `localhost:4200` بالـ Vite + HMR.', 'Dev server on `localhost:4200` powered by Vite with HMR.'],
          [5, 'بيولد component (ts + html + scss + spec) في الفولدر ده.', 'Generates a component (ts + html + scss + spec) in that folder.'],
          [6, '`g` اختصار `generate`. بيولد service فيها `providedIn: root`.', '`g` is short for `generate`. Creates a service with `providedIn: root`.'],
          [7, 'production build في `dist/` (minified، tree-shaken، hashed).', 'Production build into `dist/` (minified, tree-shaken, hashed).'],
          [8, 'بيحدث Angular ويشغل schematics تعدل الكود أوتوماتيك.', 'Updates Angular and runs schematics that migrate your code automatically.'],
        ],
        output: `
          ✔ Building...
          Initial chunk files | Names    | Raw size
          main-HX2K.js        | main     | 182.4 kB
          styles-5INU.css     | styles   |   1.2 kB
          Application bundle generation complete. [2.103 seconds]
          ➜  Local:   http://localhost:4200/
        `,
      }),
      version(
        "من v17 الـ build بقى بالـ **application builder** (esbuild + Vite dev server) بدل webpack — الـ build بقى أسرع مرات كتير. ومن v20 الـ CLI بيولد `product-card.ts` و class اسمها `ProductCard` من غير suffix `.component` (style guide جديد)، والمشاريع القديمة بتفضل بالأسماء القديمة.",
        "Since v17 builds use the **application builder** (esbuild + Vite dev server) instead of webpack — several times faster. Since v20 the CLI generates `product-card.ts` with a class named `ProductCard`, without the `.component` suffix (new style guide); existing projects keep their old names.",
      ),
      tip(
        "استخدم `ng g ... --dry-run` عشان تشوف الملفات اللي هتتعمل من غير ما تتكتب فعلًا.",
        "Use `ng g ... --dry-run` to preview the generated files without writing them.",
      ),
    ]),
    sec('structure', t('شكل المشروع ملف ملف', 'Project structure, file by file'), [
      code('text', `
        shop/
        ├── angular.json          # إعدادات الـ build/serve/test لكل project
        ├── package.json
        ├── tsconfig.json         # strict mode متفعل افتراضيًا
        ├── public/               # static assets (favicon, images)
        └── src/
            ├── index.html        # فيه <app-root></app-root>
            ├── main.ts           # نقطة البداية: bootstrapApplication
            ├── styles.scss       # global styles
            └── app/
                ├── app.ts        # الـ root component
                ├── app.html
                ├── app.scss
                ├── app.config.ts # الـ providers العامة
                └── app.routes.ts # الـ routes
      `, { title: t('مشروع Angular 20 جديد', 'A fresh Angular 20 project') }),
      code('typescript', `
        // src/main.ts
        import { bootstrapApplication } from '@angular/platform-browser';
        import { appConfig } from './app/app.config';
        import { App } from './app/app';

        bootstrapApplication(App, appConfig).catch((err) => console.error(err));
      `, {
        notes: [
          [2, 'الـ function اللي بتشغل التطبيق في المتصفح من غير NgModule.', 'Bootstraps the app in the browser without any NgModule.'],
          [6, 'بتعمل render لـ `App` مكان `<app-root>` وبتسجل الـ providers اللي في `appConfig`.', 'Renders `App` in place of `<app-root>` and registers the providers from `appConfig`.'],
        ],
      }),
      code('typescript', `
        // src/app/app.config.ts
        import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
        import { provideRouter, withComponentInputBinding } from '@angular/router';
        import { provideHttpClient, withFetch } from '@angular/common/http';
        import { routes } from './app.routes';

        export const appConfig: ApplicationConfig = {
          providers: [
            provideBrowserGlobalErrorListeners(),
            provideRouter(routes, withComponentInputBinding()),
            provideHttpClient(withFetch()),
          ],
        };
      `, {
        notes: [
          [8, 'كل الـ services العامة بتتسجل هنا — ده بديل الـ `AppModule` القديم.', 'All app-wide providers are registered here — the replacement for the old `AppModule`.'],
          [9, 'v20: بيمسك الـ errors اللي مش متمسوكة في المتصفح ويبعتها للـ `ErrorHandler`.', 'v20: forwards uncaught browser errors to Angular\'s `ErrorHandler`.'],
          [10, 'بيفعل الـ router ويخلي route params توصل كـ inputs.', 'Enables the router and binds route params to component inputs.'],
          [11, 'بيفعل `HttpClient` باستخدام `fetch` (مهم للـ SSR).', 'Enables `HttpClient` using `fetch` (important for SSR).'],
        ],
      }),
      code('typescript', `
        // src/app/app.ts
        import { Component, signal } from '@angular/core';
        import { RouterOutlet } from '@angular/router';

        @Component({
          selector: 'app-root',
          imports: [RouterOutlet],
          templateUrl: './app.html',
          styleUrl: './app.scss',
        })
        export class App {
          protected readonly title = signal('shop');
        }
      `, {
        notes: [
          [6, '`imports` بيقول الـ template ده بيستخدم أنهي components/directives. مفيش `standalone: true` لأنه الـ default من v19.', '`imports` declares which components/directives the template uses. No `standalone: true` — it is the default since v19.'],
          [8, '`styleUrl` (مفرد) متاح من v17.', '`styleUrl` (singular) is available since v17.'],
          [12, 'الـ state بقى signal، والـ template بيقراه كده: `{{ title() }}`.', 'State is a signal; the template reads it as `{{ title() }}`.'],
        ],
      }),
      info(
        "المشاريع القديمة (قبل v17) هتلاقي فيها `app.module.ts` و `@NgModule` و `app.component.ts`. ده الـ legacy style — هنشرحه في [[angular-standalone]] وإزاي تعمل migrate.",
        "Older projects (before v17) contain `app.module.ts`, `@NgModule` and `app.component.ts`. That is the legacy style — covered in [[angular-standalone]] along with how to migrate.",
      ),
    ]),
    sec('when', t('امتى تختار Angular وامتى لأ', 'When to choose Angular — and when not to'), [
      table(
        [t('الموقف', 'Situation'), t('Angular مناسب؟', 'Angular a good fit?'), t('ليه', 'Why')],
        [t('Admin dashboard / ERP / banking portal', 'Admin dashboard / ERP / banking portal'), t('أيوه جدًا', 'Strong yes'), t('forms كتير، roles، فريق كبير، conventions ثابتة', 'Heavy forms, roles, large teams, fixed conventions')],
        [t('منتج SaaS كبير لسنين', 'Large long-lived SaaS'), t('أيوه', 'Yes'), t('upgrades منتظمة بـ migrations أوتوماتيك', 'Predictable upgrades with automated migrations')],
        [t('Landing page أو blog بسيط', 'Simple landing page or blog'), t('غالبًا لأ', 'Usually no'), t('static site generator أو Astro أخف', 'A static site generator or Astro is lighter')],
        [t('Widget صغير جوه موقع موجود', 'Small widget embedded in an existing site'), t('ممكن (Angular Elements) بس تقيل', 'Possible (Angular Elements) but heavy'), t('library أصغر أنسب', 'A smaller library fits better')],
        [t('فريق كله React', 'Team fluent only in React'), t('لأ غالبًا', 'Probably not'), t('تكلفة التعلم (DI, RxJS) عالية', 'Learning curve (DI, RxJS) is significant')],
      ),
      best(
        "ابدأ أي مشروع جديد بـ: standalone components، signals للـ state، `@if/@for` في الـ templates، `inject()`، functional guards/interceptors، و `OnPush`. ده Angular الحديث — وأي tutorial بيبدأ بـ NgModule يبقى قديم.",
        "Start any new project with: standalone components, signals for state, `@if/@for` in templates, `inject()`, functional guards/interceptors, and `OnPush`. That is modern Angular — any tutorial that starts with NgModule is outdated.",
      ),
      mistake(
        "إنك تعدل في `angular.json` يدوي بكثرة أو تضيف webpack config مخصص. الـ CLI بيدير الـ build؛ كل ما تخرج عنه كل ما الـ `ng update` يبقى أصعب.",
        "Hand-editing `angular.json` heavily or adding a custom webpack config. The CLI owns the build; the further you drift, the harder `ng update` becomes.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه أكبر فرق تقني بين AngularJS و Angular؟', 'What is the biggest technical difference between AngularJS and Angular?'),
      options: [
        t('Angular هو مجرد إصدار أحدث بنفس الـ API', 'Angular is just a newer version with the same API'),
        t('Angular rewrite كامل بالـ TypeScript و components بدل `$scope` والـ digest cycle', 'Angular is a full TypeScript rewrite with components instead of `$scope` and the digest cycle'),
        t('AngularJS بيدعم TypeScript و Angular لأ', 'AngularJS supports TypeScript and Angular does not'),
      ],
      answer: 1,
      explanation: t('Angular 2+ اتكتب من الصفر؛ مفيش compatibility مباشر مع AngularJS.', 'Angular 2+ was written from scratch; it is not directly compatible with AngularJS.'),
      difficulty: 'beginner',
    },
    {
      q: t('فين بتتسجل الـ providers العامة في تطبيق standalone؟', 'Where are app-wide providers registered in a standalone app?'),
      options: [t('`app.module.ts`', '`app.module.ts`'), t('`app.config.ts` اللي بيتبعت لـ `bootstrapApplication`', '`app.config.ts`, passed to `bootstrapApplication`'), t('`index.html`', '`index.html`')],
      answer: 1,
      explanation: t('`ApplicationConfig.providers` هو بديل الـ root NgModule.', '`ApplicationConfig.providers` replaces the root NgModule.'),
      difficulty: 'beginner',
    },
    {
      q: t('يعني إيه AOT compilation؟', 'What does AOT compilation mean?'),
      options: [
        t('الـ templates بتتحول لـ JS وقت الـ build، فالـ errors بتظهر بدري والـ bundle أصغر', 'Templates are compiled to JS at build time, so errors surface early and bundles are smaller'),
        t('الكود بيتعمله compile في المتصفح أول ما الصفحة تفتح', 'Code is compiled in the browser when the page opens'),
        t('Ahead-of-Time يعني الـ API بيترد قبل الطلب', 'It means the API responds before the request'),
      ],
      answer: 0,
      explanation: t('AOT هو الـ default من v9؛ المتصفح مش بيعمل parse للـ templates.', 'AOT has been the default since v9; the browser never parses templates.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه الـ component الـ root في v20 مش مكتوب فيه `standalone: true`؟', 'Why does the v20 root component not declare `standalone: true`?'),
      options: [t('عشان مش standalone', 'Because it is not standalone'), t('عشان standalone بقى الـ default من v19', 'Because standalone is the default since v19'), t('عشان الـ CLI نسيها', 'Because the CLI forgot it')],
      answer: 1,
      explanation: t('من v19 أي component/directive/pipe standalone إلا لو كتبت `standalone: false`.', 'Since v19 every component/directive/pipe is standalone unless you write `standalone: false`.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('ابدأ مشروع shop وأضف أول صفحة', 'Bootstrap a shop project and add a first page'),
      difficulty: 'beginner',
      requirements: [
        t('اعمل مشروع جديد اسمه `shop` بالـ SCSS', 'Create a new project called `shop` with SCSS'),
        t('ولد component اسمه `home` في `features/home`', 'Generate a `home` component under `features/home`'),
        t('اعرضه جوه الـ `App` template وفيه title signal', 'Render it inside the `App` template with a title signal'),
      ],
      hints: [
        t('`ng g c features/home` وبعدين ضيفه في `imports` بتاع `App`.', 'Run `ng g c features/home`, then add it to `App`\'s `imports`.'),
      ],
      expected: t('الصفحة بتعرض "Welcome to shop" من الـ Home component.', 'The page shows "Welcome to shop" from the Home component.'),
      solution: {
        lang: 'typescript',
        code: `// features/home/home.ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-home',
  template: \`<h1>Welcome to {{ shopName() }}</h1>\`,
})
export class Home {
  protected readonly shopName = signal('shop');
}

// app.ts
import { Component } from '@angular/core';
import { Home } from './features/home/home';

@Component({
  selector: 'app-root',
  imports: [Home],
  template: \`<app-home />\`,
})
export class App {}`,
      },
      explanation: t(
        'أي component بيستخدم component تاني لازم يحطه في `imports`. الـ self-closing tag `<app-home />` مدعوم من v15.1.',
        'Any component that uses another component must list it in `imports`. Self-closing tags like `<app-home />` are supported since v15.1.',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين Angular و AngularJS، وليه الفريق عمل rewrite؟', 'What is the difference between Angular and AngularJS, and why did the team rewrite it?'),
      a: t(
        "AngularJS كان JavaScript بـ `$scope` و two-way binding بـ digest cycle بيلف على كل الـ watchers — الأداء كان بيقع مع الصفحات الكبيرة والـ mobile، والـ architecture مكنش component-based بشكل واضح. Angular 2+ rewrite بالـ TypeScript، component tree، unidirectional data flow، AOT compiler، و DI أقوى. النتيجة: أداء أحسن، tooling أحسن، و type safety.",
        "AngularJS was JavaScript with `$scope` and two-way binding via a digest cycle that walked every watcher — performance degraded on big pages and on mobile, and the architecture was not clearly component-based. Angular 2+ is a TypeScript rewrite with a component tree, unidirectional data flow, an AOT compiler and a stronger DI system. The result: better performance, tooling and type safety.",
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إزاي تعمل migrate تطبيق AngularJS كبير؟', 'How would you migrate a large AngularJS app?')],
      mistakes: [t('إنك تقول Angular 2 مجرد update لـ AngularJS.', 'Saying Angular 2 is merely an update of AngularJS.')],
    },
    {
      q: t('اشرح إيه اللي بيحصل من أول ما المتصفح يحمل `index.html` لحد ما الـ App component يظهر.', 'Walk through what happens from the browser loading `index.html` until the App component appears.'),
      a: t(
        "المتصفح بيحمل `index.html` وفيه `<app-root>` فاضي و scripts. `main.ts` بيشتغل ويستدعي `bootstrapApplication(App, appConfig)`. Angular بيعمل environment injector من الـ providers، بيلاقي الـ element اللي الـ selector بتاعه `app-root`، بيعمل instance من `App`، بيشغل الـ compiled template instructions عشان يبني الـ DOM، وبعدين change detection يملا الـ bindings. لو فيه router، بيقرا الـ URL ويعمل render للـ route المناسب جوه `router-outlet`.",
        "The browser loads `index.html` containing an empty `<app-root>` plus scripts. `main.ts` runs `bootstrapApplication(App, appConfig)`. Angular creates the environment injector from the providers, finds the element matching the `app-root` selector, instantiates `App`, executes the compiled template instructions to build DOM, then runs change detection to fill bindings. If the router is configured, it reads the URL and renders the matching route inside `router-outlet`.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إيه اللي بيختلف لو التطبيق SSR مع hydration؟', 'What changes when the app uses SSR with hydration?')],
    },
    {
      q: t('امتى تختار Angular بدل React لمشروع جديد؟', 'When would you pick Angular over React for a new project?'),
      a: t(
        "لما الفريق كبير ومحتاج conventions موحدة، التطبيق فيه forms معقدة و roles كتير (enterprise)، ومحتاج upgrades مضمونة لسنين. Angular بيدي routing و forms و HTTP و DI و testing رسميين. React أنسب لو محتاج مرونة، ecosystem أكبر لمكتبات UI، أو هتستخدم Next.js للـ content sites.",
        "When the team is large and needs uniform conventions, the app has complex forms and many roles (enterprise), and you need predictable upgrades for years. Angular provides official routing, forms, HTTP, DI and testing. React fits better when you want flexibility, a bigger UI-library ecosystem, or Next.js for content sites.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['angular-components-templates', 'angular-standalone', 'typescript', 'react'],
  realWorld: [
    t('Google نفسها بتستخدم Angular في Google Cloud Console و Google Ads وFirebase Console.', 'Google itself uses Angular for Google Cloud Console, Google Ads and the Firebase Console.'),
    t('بنوك وشركات تأمين كتير في مصر والخليج بتبني الـ internal portals بتاعتها بـ Angular.', 'Many banks and insurers build their internal portals with Angular.'),
    t('`ng update` بيخلي فرق كبيرة تنقل مئات الـ components لإصدار جديد بأوامر قليلة.', '`ng update` lets large teams move hundreds of components to a new version with a few commands.'),
  ],
};

export default lesson;
