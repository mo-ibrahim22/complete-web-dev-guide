import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-standalone',
  title: t('الـ Standalone Components والـ APIs الحديثة', 'Standalone Components and Modern APIs'),
  summary: t(
    'ليه Angular ساب الـ NgModules، وإزاي تبني تطبيق كامل بـ `bootstrapApplication` و `app.config.ts` و `provide*()` functions، وإزاي تعمل migration.',
    'Why Angular moved away from NgModules, how to build a whole app with `bootstrapApplication`, `app.config.ts` and `provide*()` functions, and how to migrate.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  group: t('Angular الحديث', 'Modern Angular'),
  prerequisites: ['angular-services-di', 'angular-component-communication'],
  objectives: [
    t('تفهم المشكلة اللي الـ NgModules كانت بتعملها والـ standalone حلها', 'Understand the problems NgModules caused and how standalone solves them'),
    t('تعمل bootstrap لتطبيق بـ `bootstrapApplication` و `ApplicationConfig`', 'Bootstrap an app with `bootstrapApplication` and `ApplicationConfig`'),
    t('تستخدم `provideRouter` و `provideHttpClient` وباقي الـ provider functions', 'Use `provideRouter`, `provideHttpClient` and other provider functions'),
    t('تعمل lazy load لـ standalone component أو مجموعة routes', 'Lazy load a standalone component or a group of routes'),
    t('تعمل migration من NgModule لـ standalone', 'Migrate from NgModules to standalone'),
  ],
  sections: [
    sec('why', t('كان فيه إيه قبل كده؟ مشكلة الـ NgModules', 'What came before: the NgModule problem'), [
      p(
        "قبل Angular 14، كل component لازم يتعمله `declare` في `@NgModule`، والـ module ده بيعمل `imports` للـ modules التانية. يعني عشان تستخدم `<app-button>` في صفحة، لازم تعرف الـ button ده declared في أنهي module، والـ module ده exported ولا لأ، ومستورد في الـ module بتاع الصفحة ولا لأ. طبقة indirection كاملة بتلخبط المبتدئين وبتصعب الـ tree-shaking والـ lazy loading.",
        "Before Angular 14 every component had to be `declare`d in an `@NgModule`, and that module `imports`ed other modules. To use `<app-button>` on a page you had to know which module declared it, whether that module exported it, and whether the page's module imported it. A whole indirection layer that confused beginners and hindered tree-shaking and lazy loading.",
      ),
      code('typescript', `
        // LEGACY (pre-standalone) — shown for recognition only
        @NgModule({
          declarations: [ProductList, ProductCard],
          imports: [CommonModule, SharedModule, RouterModule.forChild(routes)],
          exports: [ProductCard],
          providers: [ProductsApi],
        })
        export class ProductsModule {}
      `, { title: t('Legacy: NgModule', 'Legacy: NgModule') }),
      p(
        "الـ **standalone component** بيعلن الـ dependencies بتاعته بنفسه في `imports` جوه `@Component`. الـ component بقى هو وحدة إعادة الاستخدام، مش الـ module. ومن **Angular 19** الـ `standalone: true` بقى الـ default فمش محتاج تكتبه.",
        "A **standalone component** declares its own dependencies in `@Component.imports`. The component — not the module — is now the unit of reuse. Since **Angular 19**, `standalone: true` is the default, so you no longer write it.",
      ),
      code('typescript', `
        import { Component } from '@angular/core';
        import { CurrencyPipe } from '@angular/common';
        import { RouterLink } from '@angular/router';
        import { ProductCard } from './product-card';

        @Component({
          selector: 'app-product-list',
          imports: [ProductCard, CurrencyPipe, RouterLink],
          templateUrl: './product-list.html',
        })
        export class ProductList {}
      `, {
        notes: [
          [8, 'الـ template بيقدر يستخدم بس الحاجات اللي هنا — واضح جدًا ومحلي.', 'The template can only use what is listed here — explicit and local.'],
        ],
      }),
      version(
        "Angular 14: standalone (developer preview). 15: stable. 17: الـ CLI بيعمل مشاريع standalone by default. 19: `standalone: true` default. 20: الـ style guide الجديد شال الـ suffixes (`product-list.ts` و class `ProductList` بدل `ProductListComponent`).",
        "Angular 14: standalone (developer preview). 15: stable. 17: CLI generates standalone projects by default. 19: `standalone: true` is the default. 20: the new style guide drops suffixes (`product-list.ts` and class `ProductList` instead of `ProductListComponent`).",
      ),
    ]),
    sec('bootstrap', t('Bootstrap تطبيق standalone', 'Bootstrapping a standalone app'), [
      code('typescript', `
        // main.ts
        import { bootstrapApplication } from '@angular/platform-browser';
        import { App } from './app/app';
        import { appConfig } from './app/app.config';

        bootstrapApplication(App, appConfig).catch((err) => console.error(err));
      `),
      code('typescript', `
        // app.config.ts
        import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
        import { provideRouter, withComponentInputBinding } from '@angular/router';
        import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
        import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
        import { routes } from './app.routes';
        import { authInterceptor } from './core/auth.interceptor';

        export const appConfig: ApplicationConfig = {
          providers: [
            provideBrowserGlobalErrorListeners(),
            provideZonelessChangeDetection(),
            provideRouter(routes, withComponentInputBinding()),
            provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
            provideClientHydration(withEventReplay()),
          ],
        };
      `, {
        notes: [
          [10, 'Angular 20: بيسجل listeners للـ errors اللي مش متمسكة في الـ browser.', 'Angular 20: registers listeners for uncaught browser errors.'],
          [11, 'Zoneless (stable في v20.2) — مشروح في [[angular-change-detection]].', 'Zoneless (stable in v20.2) — covered in [[angular-change-detection]].'],
          [12, 'بدل `RouterModule.forRoot`. الـ `with*` features بتتضاف كـ arguments وبتتعمل tree-shake لو مش مستخدمة.', 'Replaces `RouterModule.forRoot`. `with*` features are passed as arguments and tree-shaken when unused.'],
          [13, 'بدل `HttpClientModule` (deprecated).', 'Replaces `HttpClientModule` (deprecated).'],
        ],
      }),
      diagram(
        t(
          `
          flowchart LR
            M["main.ts"] -->|"bootstrapApplication"| A["App component"]
            M --> C["appConfig.providers"]
            C --> R["Root EnvironmentInjector"]
            R --> A
            A -->|"imports"| X["Child components و pipes"]
          `,
          `
          flowchart LR
            M["main.ts"] -->|"bootstrapApplication"| A["App component"]
            M --> C["appConfig.providers"]
            C --> R["Root EnvironmentInjector"]
            R --> A
            A -->|"imports"| X["Child components and pipes"]
          `,
        ),
      ),
      table(
        [t('Legacy module', 'Legacy module'), t('البديل الـ standalone', 'Standalone replacement')],
        ['RouterModule.forRoot(routes)', 'provideRouter(routes)'],
        ['HttpClientModule', 'provideHttpClient()'],
        ['BrowserAnimationsModule', t('`provideAnimationsAsync()` أو CSS animations / `animate.enter` في v20.2+', '`provideAnimationsAsync()` or CSS animations / `animate.enter` in v20.2+')],
        ['StoreModule.forRoot()', 'provideStore()'],
        ['CommonModule', t('import الـ pipe/directive المحدد، أو built-in control flow', 'Import the specific pipe/directive, or built-in control flow')],
      ),
    ]),
    sec('lazy', t('Lazy loading من غير modules', 'Lazy loading without modules'), [
      code('typescript', `
        // app.routes.ts
        import { Routes } from '@angular/router';

        export const routes: Routes = [
          { path: '', loadComponent: () => import('./home/home').then((m) => m.Home) },
          {
            path: 'admin',
            loadChildren: () => import('./admin/admin.routes'),
            providers: [AdminApi],
          },
        ];

        // admin/admin.routes.ts
        export default [
          { path: '', loadComponent: () => import('./dashboard/dashboard') },
          { path: 'users', loadComponent: () => import('./users/users') },
        ] satisfies Routes;
      `, {
        notes: [
          [5, '`loadComponent` = chunk منفصل للـ component ده بس.', '`loadComponent` = a separate chunk for that one component.'],
          [8, '`loadChildren` بيرجع array routes — مفيش module.', '`loadChildren` returns a routes array — no module.'],
          [9, 'route-level providers: environment injector جديد للـ admin بس.', 'Route-level providers: a new environment injector just for admin.'],
          [14, 'لو الملف بيعمل `export default` تقدر تشيل الـ `.then(...)`.', 'With a `default` export you can omit `.then(...)`.'],
        ],
      }),
      tip(
        "ممكن كمان تعمل lazy load لجزء من الصفحة (مش route) بـ `@defer` — شوف [[angular-control-flow]].",
        "You can also lazy load part of a page (not a route) with `@defer` — see [[angular-control-flow]].",
      ),
    ]),
    sec('custom-providers', t('اكتب provide function بتاعتك', 'Writing your own provide function'), [
      p(
        "الـ libraries الحديثة بتعرض `provideX()` بدل `XModule.forRoot()`. تقدر تعمل ده لكود الفريق بتاعك عشان تجمع الـ config في function واحدة typed.",
        "Modern libraries expose `provideX()` instead of `XModule.forRoot()`. You can do the same for your team's code to bundle configuration into one typed function.",
      ),
      code('typescript', `
        import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders, provideAppInitializer, inject } from '@angular/core';

        export interface AnalyticsConfig { siteId: string; debug?: boolean; }
        export const ANALYTICS_CONFIG = new InjectionToken<AnalyticsConfig>('ANALYTICS_CONFIG');

        export function provideAnalytics(config: AnalyticsConfig): EnvironmentProviders {
          return makeEnvironmentProviders([
            { provide: ANALYTICS_CONFIG, useValue: config },
            provideAppInitializer(() => inject(AnalyticsService).init()),
          ]);
        }

        // app.config.ts
        // providers: [provideAnalytics({ siteId: 'shop-eg' })]
      `, {
        notes: [
          [6, '`makeEnvironmentProviders` بيمنع حد يحطها بالغلط في `providers` بتاع component.', '`makeEnvironmentProviders` prevents accidental use in a component\'s `providers`.'],
          [9, '`provideAppInitializer` (v19+) بيشغل كود قبل ما التطبيق يبدأ (بدل `APP_INITIALIZER`).', '`provideAppInitializer` (v19+) runs code before the app starts (replaces `APP_INITIALIZER`).'],
        ],
      }),
    ]),
    sec('migration', t('الـ Migration وتعايش الاتنين', 'Migration and coexistence'), [
      ul(
        ["`ng generate @angular/core:standalone` — schematic بيعمل migration على 3 مراحل: يحول الـ components، يشيل الـ modules اللي ملهاش لازمة، ويحول الـ bootstrap.", "`ng generate @angular/core:standalone` — a schematic that migrates in 3 passes: convert components, remove unnecessary modules, switch the bootstrap."],
        ["standalone component يقدر يعمل `imports` لـ NgModule قديم (زي library لسه module-based).", "A standalone component can `imports` a legacy NgModule (e.g. a library that is still module-based)."],
        ["NgModule يقدر يعمل `imports` لـ standalone component.", "An NgModule can `imports` a standalone component."],
        ["`importProvidersFrom(SomeModule.forRoot())` بيطلع الـ providers من module قديم لـ `app.config.ts`.", "`importProvidersFrom(SomeModule.forRoot())` extracts providers from a legacy module into `app.config.ts`."],
      ),
      mistake(
        "إنك تعمل `SharedModule` جديد فيه 40 component وتعمله import في كل حتة — كده رجعت نفس مشكلة الـ modules وكبرت الـ bundles. import بالظبط اللي محتاجه.",
        "Creating a new `SharedModule` with 40 components and importing it everywhere — that recreates the module problem and inflates bundles. Import exactly what you need.",
      ),
      mistake(
        "تنسى تضيف الـ pipe أو الـ directive لـ `imports` وتلاقي `NG8004: No pipe found with name 'currency'` أو الـ element مش معروف. الـ compiler بيقولك بالظبط ناقص إيه.",
        "Forgetting to add a pipe or directive to `imports` and getting `NG8004: No pipe found with name 'currency'` or an unknown element error. The compiler tells you exactly what is missing.",
      ),
      best(
        "كل كود جديد: standalone + `app.config.ts` + `provide*` functions + lazy routes بـ `loadComponent`/`loadChildren`. الـ NgModules بتظهر بس في codebases قديمة أو libraries.",
        "All new code: standalone + `app.config.ts` + `provide*` functions + lazy routes via `loadComponent`/`loadChildren`. NgModules appear only in legacy codebases or libraries.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('في Angular 20، محتاج تكتب `standalone: true`؟', 'In Angular 20, do you need to write `standalone: true`?'),
      options: [t('أيوه دايمًا', 'Yes, always'), t('لأ، ده الـ default من v19', 'No, it has been the default since v19')],
      answer: 1,
      explanation: t('بتكتب `standalone: false` بس لو عايز component يتعمله declare في NgModule.', 'You only write `standalone: false` for a component declared in an NgModule.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه بديل `HttpClientModule`؟', 'What replaces `HttpClientModule`?'),
      options: [t('`provideHttpClient()`', '`provideHttpClient()`'), t('`importHttp()`', '`importHttp()`'), t('`HttpModule.forRoot()`', '`HttpModule.forRoot()`')],
      answer: 0,
      explanation: t('الـ provider functions بتتحط في `app.config.ts`.', 'Provider functions go into `app.config.ts`.'),
      difficulty: 'beginner',
    },
    {
      q: t('`providers` على route بيعمل إيه؟', 'What do `providers` on a route do?'),
      options: [
        t('بيعمل environment injector للـ route وأولاده', 'Creates an environment injector for that route and its children'),
        t('بيسجلها في الـ root', 'Registers them in root'),
        t('بيسجلها في الـ component', 'Registers them on the component'),
      ],
      answer: 0,
      explanation: t('ده بديل الـ lazy module providers.', 'This replaces lazy-module providers.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('حوّل feature module لـ standalone', 'Convert a feature module to standalone'),
      difficulty: 'intermediate',
      requirements: [
        t('عندك `OrdersModule` فيه `OrdersList` و `OrderDetails` و `RouterModule.forChild` و provider `OrdersApi`', 'You have `OrdersModule` with `OrdersList`, `OrderDetails`, `RouterModule.forChild` and an `OrdersApi` provider'),
        t('حوله لـ `orders.routes.ts` و components standalone', 'Convert it to `orders.routes.ts` and standalone components'),
        t('خلي الـ `OrdersApi` scoped للـ orders feature بس', 'Keep `OrdersApi` scoped to the orders feature only'),
      ],
      solution: {
        lang: 'typescript',
        code: `// orders/orders.routes.ts
import { Routes } from '@angular/router';
import { OrdersApi } from './orders-api';

export default [
  {
    path: '',
    providers: [OrdersApi],
    children: [
      { path: '', loadComponent: () => import('./orders-list').then((m) => m.OrdersList) },
      { path: ':id', loadComponent: () => import('./order-details').then((m) => m.OrderDetails) },
    ],
  },
] satisfies Routes;

// app.routes.ts
export const routes: Routes = [
  { path: 'orders', loadChildren: () => import('./orders/orders.routes') },
];

// orders-list.ts
@Component({
  selector: 'app-orders-list',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './orders-list.html',
})
export class OrdersList {
  private readonly api = inject(OrdersApi);
}`,
      },
      explanation: t(
        'الـ `providers` على الـ parent route بيعمل injector خاص بالـ feature زي ما الـ lazy module كان بيعمل، وكل component بيعمل import للي محتاجه بس.',
        'The parent route\'s `providers` creates a feature-scoped injector just as the lazy module did, and each component imports only what it needs.',
      ),
    },
  ],
  interview: [
    {
      q: t('ليه Angular اتجه للـ standalone components؟', 'Why did Angular move to standalone components?'),
      a: t(
        "الـ NgModules كانت طبقة indirection: الـ component dependencies مش واضحة من الملف نفسه، والـ learning curve عالي، والـ shared modules الكبيرة بتكبر الـ bundles. الـ standalone بيخلي كل component يعلن dependencies بنفسه، فالـ compiler والـ bundler يعرفوا بالظبط إيه المستخدم (tree-shaking أحسن)، والـ lazy loading بقى على مستوى component، والـ providers بقت functions قابلة للـ tree-shake.",
        "NgModules were an indirection layer: a component's dependencies were not visible in its own file, the learning curve was steep, and big shared modules inflated bundles. Standalone lets each component declare its dependencies, so the compiler and bundler know precisely what is used (better tree-shaking), lazy loading works per component, and providers became tree-shakable functions.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('عندك تطبيق كبير NgModule-based. هتعمل migration إزاي من غير ما توقف الشغل؟', 'You have a large NgModule-based app. How do you migrate without halting feature work?'),
      a: t(
        "تدريجيًا: الاتنين بيتعايشوا. ابدأ بـ `ng g @angular/core:standalone` على folder واحد (leaf components الأول)، الكود الجديد كله standalone، حول الـ feature modules لـ route files بـ `loadChildren`، استخدم `importProvidersFrom` للـ libraries القديمة، وفي الآخر حول الـ bootstrap لـ `bootstrapApplication`. كل خطوة بتتعمل في PR منفصل وبتتعمل لها test.",
        "Incrementally — they coexist. Run `ng g @angular/core:standalone` on one folder at a time (leaf components first), write all new code standalone, convert feature modules into route files with `loadChildren`, use `importProvidersFrom` for legacy libraries, and finally switch the bootstrap to `bootstrapApplication`. Each step is its own tested PR.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['angular-intro', 'angular-routing', 'angular-services-di', 'angular-architecture'],
  realWorld: [
    t('كل مشروع Angular جديد من v17 بيتعمل standalone.', 'Every new Angular project since v17 is generated standalone.'),
    t('Admin area بتتحمل lazy بـ `loadChildren` ومعاها providers خاصة بيها.', 'An admin area lazy-loaded via `loadChildren` with its own providers.'),
    t('Libraries زي NgRx و Angular Material بتعرض `provideStore()` و `provideNativeDateAdapter()`.', 'Libraries like NgRx and Angular Material expose `provideStore()` and `provideNativeDateAdapter()`.'),
  ],
};

export default lesson;
