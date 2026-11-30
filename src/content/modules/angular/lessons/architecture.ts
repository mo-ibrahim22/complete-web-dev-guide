import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-architecture',
  title: t('معمارية تطبيقات Angular الكبيرة: features و libraries و Nx', 'Architecting Large Angular Apps: Features, Libraries and Nx'),
  summary: t(
    'تنظيم تطبيق Angular كبير: feature-based structure، أنواع الـ libraries (feature/ui/data-access/util)، حدود الاعتماد، الـ Nx monorepo، مشاركة الكود بين تطبيقات، وقائمة أفضل الممارسات.',
    'Organizing a large Angular app: feature-based structure, library types (feature/ui/data-access/util), dependency boundaries, the Nx monorepo, sharing code across apps, and a best-practice checklist.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-standalone', 'angular-routing', 'angular-state-management'],
  objectives: [
    t('تنظم التطبيق حسب الـ features مش حسب نوع الملف', 'Organize the app by feature rather than by file type'),
    t('تفرّق بين smart (container) و presentational components', 'Distinguish smart (container) and presentational components'),
    t('تقسم الكود لـ libraries بأنواع واضحة وتفرض حدود بينها', 'Split code into typed libraries and enforce boundaries between them'),
    t('تعرف إمتى Nx monorepo يستاهل', 'Know when an Nx monorepo is worth it'),
  ],
  sections: [
    sec('by-feature', t('حسب الـ feature مش حسب النوع', 'By feature, not by type'), [
      p(
        "في مشروع صغير ممكن تعمل folders `components/` و `services/` و `models/`. لما المشروع يكبر، تعديل feature واحدة (الطلبات مثلًا) بيخليك تلف في 5 folders. التنظيم حسب الـ feature بيخلي كل حاجة تخص \"الطلبات\" في مكان واحد، وكل feature بتبقى lazy route مستقلة. المبادئ العامة في [[fe-arch]].",
        "A small project can live with `components/`, `services/` and `models/` folders. As it grows, changing one feature (orders, say) sends you through 5 folders. Organizing by feature keeps everything about \"orders\" in one place, and each feature becomes an independent lazy route. General principles live in [[fe-arch]].",
      ),
      code('text', `
        src/app/
        ├── core/                    # app-wide singletons: auth, interceptors, error handler, layout shell
        │   ├── auth/
        │   ├── http/                # interceptors
        │   └── layout/
        ├── shared/
        │   ├── ui/                  # dumb reusable components: button, modal, data-table
        │   ├── pipes/
        │   └── utils/
        ├── features/
        │   ├── orders/
        │   │   ├── data-access/     # OrdersApi, OrdersStore
        │   │   ├── ui/              # OrderRow, OrderStatusBadge (presentational)
        │   │   ├── pages/           # OrdersListPage, OrderDetailsPage (smart)
        │   │   └── orders.routes.ts
        │   └── products/
        ├── app.config.ts
        └── app.routes.ts
      `),
      code('typescript', `
        // app.routes.ts
        export const routes: Routes = [
          { path: '', loadComponent: () => import('./features/home/home.page').then(m => m.HomePage) },
          {
            path: 'orders',
            canMatch: [authGuard],
            providers: [OrdersStore],
            loadChildren: () => import('./features/orders/orders.routes').then(m => m.ORDERS_ROUTES),
          },
        ];
      `, {
        notes: [
          [7, 'الـ store متعمله provide على مستوى الـ route: بيعيش طول ما المستخدم جوه الـ feature بس.', 'The store is provided at route level: it lives only while the user is inside the feature.'],
          [8, 'كل feature = chunk منفصل.', 'Each feature = a separate chunk.'],
        ],
      }),
    ]),
    sec('smart-dumb', t('Smart و Presentational components', 'Smart and presentational components'), [
      table(
        ['', t('Smart / container (page)', 'Smart / container (page)'), 'Presentational (UI)'],
        [t('بيعرف الـ services؟', 'Knows services?'), t('أيوه: store، router، API', 'Yes: store, router, API'), t('لأ', 'No')],
        [t('البيانات', 'Data'), t('بيجيبها', 'Fetches it'), t('بياخدها `input()`', 'Receives via `input()`')],
        [t('الأحداث', 'Events'), t('بيعالجها', 'Handles them'), t('بيعمل `output()`', 'Emits via `output()`')],
        [t('إعادة الاستخدام', 'Reuse'), t('قليل', 'Low'), t('عالي', 'High')],
        [t('الاختبار', 'Testing'), t('integration', 'Integration'), t('سهل جدًا بـ inputs', 'Trivial with inputs')],
      ),
      code('typescript', `
        @Component({
          selector: 'app-orders-page',
          imports: [OrdersTable, OrdersFilter],
          template: \`
            <app-orders-filter [value]="store.filter()" (changed)="store.setFilter($event)" />
            <app-orders-table [orders]="store.visible()" [loading]="store.loading()" (open)="openOrder($event)" />
          \`,
        })
        export class OrdersPage {
          protected store = inject(OrdersStore);
          private router = inject(Router);
          openOrder(id: string) { this.router.navigate(['/orders', id]); }
        }
      `, {
        notes: [[5, 'الـ page بتوصل الـ store بالـ UI components. الـ table نفسه مايعرفش حاجة عن الـ store.', 'The page wires the store to UI components. The table itself knows nothing about the store.']],
      }),
    ]),
    sec('libraries', t('أنواع الـ libraries والحدود', 'Library types and boundaries'), [
      p(
        "لما الكود يكبر أو يتشارك بين أكتر من app (customer app و admin app)، بنقسمه لـ libraries. الطريقة المشهورة (من Nx) 4 أنواع، وكل نوع مسموحله يعتمد على أنواع معينة بس:",
        "When code grows or is shared between apps (customer app and admin app), we split it into libraries. The popular approach (from Nx) has 4 types, each allowed to depend only on certain others:",
      ),
      diagram(`
        flowchart TD
          APP["app: shell + routes"] --> F["feature libs: pages, smart components"]
          F --> UI["ui libs: presentational"]
          F --> DA["data-access libs: API, stores"]
          UI --> U["util libs: pure functions, models"]
          DA --> U
          F --> U
      `),
      table(
        [t('النوع', 'Type'), t('فيه إيه', 'Contains'), t('يقدر يعتمد على', 'May depend on')],
        ['feature', t('pages و routes', 'Pages and routes'), 'ui, data-access, util'],
        ['ui', t('components عرض بس', 'Display-only components'), 'ui, util'],
        ['data-access', t('services، stores، API clients', 'Services, stores, API clients'), 'data-access, util'],
        ['util', t('functions و types', 'Functions and types'), 'util'],
      ),
      code('json', `
        // eslint.config / .eslintrc — @nx/enforce-module-boundaries
        "depConstraints": [
          { "sourceTag": "type:feature",     "onlyDependOnLibsWithTags": ["type:ui", "type:data-access", "type:util"] },
          { "sourceTag": "type:ui",          "onlyDependOnLibsWithTags": ["type:ui", "type:util"] },
          { "sourceTag": "type:data-access", "onlyDependOnLibsWithTags": ["type:data-access", "type:util"] },
          { "sourceTag": "scope:orders",     "onlyDependOnLibsWithTags": ["scope:orders", "scope:shared"] }
        ]
      `, {
        notes: [
          [3, 'الـ lint يفشل لو ui component عمل import لـ store — الحدود بتتفرض أوتوماتيك.', 'Lint fails if a ui component imports a store — boundaries are enforced automatically.'],
          [6, 'الـ scope بيمنع feature الطلبات تعتمد على internals بتاعة feature تانية.', 'Scope tags stop the orders feature from depending on another feature\'s internals.'],
        ],
      }),
      warn(
        "كل library ليها public API واحد (`index.ts`). الـ import من مسار داخلي (`@shop/orders/data-access/src/lib/internal`) ممنوع — ده اللي بيخلي الـ refactor ممكن.",
        "Each library exposes one public API (`index.ts`). Importing internal paths (`@shop/orders/data-access/src/lib/internal`) is forbidden — that is what keeps refactoring possible.",
      ),
    ]),
    sec('nx', t('Nx monorepo: إمتى يستاهل؟', 'Nx monorepo: when is it worth it?'), [
      code('bash', `
        npx create-nx-workspace@latest shop --preset=angular-monorepo
        nx g @nx/angular:library --directory=libs/orders/data-access --tags=type:data-access,scope:orders
        nx affected -t lint test build      # only projects touched by this PR
        nx graph                            # visualize the dependency graph
      `, {
        notes: [
          [3, '`affected` بيحسب من الـ git diff أنهي projects اتأثرت ويشغّل عليها بس — CI أسرع بكتير.', '`affected` computes from the git diff which projects changed and runs only those — much faster CI.'],
          [4, 'الـ graph بيوضح أي dependency غلط أو circular.', 'The graph reveals wrong or circular dependencies.'],
        ],
      }),
      table(
        ['', t('Angular CLI عادي', 'Plain Angular CLI'), 'Nx monorepo'],
        [t('عدد التطبيقات', 'Number of apps'), t('1', '1'), t('كذا app + libs', 'Several apps + libs')],
        [t('CI', 'CI'), t('يبني كله', 'Builds everything'), t('`affected` + remote cache', '`affected` + remote cache')],
        [t('الحدود', 'Boundaries'), t('بالاتفاق', 'By convention'), t('lint rule', 'Enforced lint rule')],
        [t('التعقيد', 'Complexity'), t('قليل', 'Low'), t('متوسط', 'Medium')],
      ),
      info(
        "مش لازم Nx عشان تطبق نفس الأفكار. تقدر تعمل libraries في workspace Angular عادي (`ng g library`) أو بس folders بنفس القواعد مع `eslint-plugin-boundaries`.",
        "You do not need Nx to apply these ideas. You can create libraries in a plain Angular workspace (`ng g library`) or just folders with the same rules via `eslint-plugin-boundaries`.",
      ),
      tip(
        "لو بتنشر library على npm لفرق تانية، استخدم `ng-packagr` (`ng build my-lib`) وخلي الـ components standalone والـ API ثابت مع semver.",
        "When publishing a library to npm for other teams, use `ng-packagr` (`ng build my-lib`), keep components standalone and the API stable with semver.",
      ),
    ]),
    sec('checklist', t('أفضل الممارسات في Angular الحديث', 'Modern Angular best practices'), [
      version(
        "الـ style guide الجديد (Angular 20) بيبسّط أسماء الملفات: `user-profile.ts` بدل `user-profile.component.ts`، وبيفضل `inject()` و `host` و `protected` للـ members اللي الـ template بس بيستخدمها.",
        "The updated style guide (Angular 20) simplifies file names: `user-profile.ts` instead of `user-profile.component.ts`, and prefers `inject()`, `host`, and `protected` for template-only members.",
      ),
      ul(
        ["Standalone في كل حاجة، ومفيش NgModules جديدة.", "Standalone everywhere; no new NgModules."],
        ["Signals للـ state، و RxJS للـ events والـ async streams المعقدة، و `toSignal` بينهم.", "Signals for state, RxJS for events and complex async streams, `toSignal` between them."],
        ["OnPush افتراضي لكل component (أو zoneless).", "OnPush by default for every component (or zoneless)."],
        ["Control flow الجديد (`@if`، `@for`، `@defer`).", "The built-in control flow (`@if`, `@for`, `@defer`)."],
        ["Functional guards و interceptors و resolvers.", "Functional guards, interceptors and resolvers."],
        ["Typed reactive forms، و strict mode في TypeScript و templates.", "Typed reactive forms, and strict mode for TypeScript and templates."],
        ["Lazy loading لكل feature، و `@defer` للمحتوى التقيل.", "Lazy loading per feature, `@defer` for heavy content."],
        ["API layer واحد (services) — الـ components ما تعملش `HttpClient` مباشرة.", "A single API layer (services) — components never call `HttpClient` directly."],
      ),
      mistake(
        "`SharedModule` أو `shared/` عملاق فيه كل حاجة. كل feature بتعمل import ليه فبيبقى كل الـ chunks معتمدة على كل حاجة. اعمل shared صغير ومتقسم.",
        "A giant `SharedModule` or `shared/` with everything. Every feature imports it, so every chunk depends on everything. Keep shared small and split.",
      ),
      best(
        "قبل ما تضيف أي abstraction (library، store، base class) اسأل: فيه 2-3 أماكن فعلًا محتاجينها؟ المعمارية الجيدة بتكبر مع المشروع — مش بتتعمل كلها يوم 1.",
        "Before adding any abstraction (a library, store, base class) ask: do 2-3 places actually need it? Good architecture grows with the project — it is not built entirely on day one.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('ui library عايزة تعمل import لـ `OrdersStore`. ده مسموح؟', 'A ui library wants to import `OrdersStore`. Is it allowed?'),
      options: [t('لأ، ui تعتمد على ui و util بس', 'No, ui depends only on ui and util'), t('أيوه', 'Yes'), t('بس لو standalone', 'Only if standalone')],
      answer: 0,
      explanation: t('الـ presentational components ما تعرفش مصدر البيانات.', 'Presentational components do not know the data source.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`nx affected` بيعمل إيه؟', 'What does `nx affected` do?'),
      options: [t('يشغل الـ tasks على الـ projects اللي اتأثرت بالتغيير بس', 'Runs tasks only on projects impacted by the change'), t('يحدّث الـ dependencies', 'Updates dependencies'), t('يعمل deploy', 'Deploys')],
      answer: 0,
      explanation: t('بيستخدم الـ dependency graph والـ git diff.', 'It uses the dependency graph and the git diff.'),
      difficulty: 'intermediate',
    },
    {
      q: t('فين تعمل provide لـ store خاص بـ feature واحدة؟', 'Where do you provide a store specific to one feature?'),
      options: [t('في `providers` بتاع الـ route', 'In the route\'s `providers`'), "`providedIn: 'root'`", t('في `main.ts`', 'In `main.ts`')],
      answer: 0,
      explanation: t('بيتعمل lazy مع الـ feature ويتعزل عنها.', 'It is lazy-loaded with the feature and scoped to it.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('صمم structure لتطبيق عيادة', 'Design the structure of a clinic app'),
      difficulty: 'advanced',
      requirements: [
        t('تطبيقين: بوابة المرضى و لوحة الأطباء، بيتشاركوا الـ auth و الـ design system', 'Two apps: patient portal and doctor dashboard, sharing auth and the design system'),
        t('features: appointments، prescriptions، billing', 'Features: appointments, prescriptions, billing'),
        t('اكتب شجرة الـ libs والـ tags', 'Write the libs tree and tags'),
      ],
      solution: {
        lang: 'text',
        code: `apps/
  patient-portal/          (shell, routes)
  doctor-dashboard/
libs/
  shared/
    ui/                    tags: scope:shared,type:ui        (design system)
    util/                  tags: scope:shared,type:util      (date, money helpers, models)
    auth/data-access/      tags: scope:shared,type:data-access
  appointments/
    data-access/           tags: scope:appointments,type:data-access
    ui/                    tags: scope:appointments,type:ui  (slot picker, appointment card)
    feature-book/          tags: scope:appointments,type:feature   (patient)
    feature-schedule/      tags: scope:appointments,type:feature   (doctor)
  prescriptions/
    data-access/ ui/ feature-view/ feature-write/
  billing/
    data-access/ feature-invoices/`,
      },
      explanation: t(
        'الـ data-access والـ ui بتاعة كل domain مشتركة بين التطبيقين، والـ features منفصلة حسب نوع المستخدم. الـ tags بتفرض إن appointments ما تعتمدش على internals بتاعة billing.',
        'Each domain\'s data-access and ui are shared by both apps while features split by user type. Tags enforce that appointments cannot depend on billing internals.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تنظم تطبيق Angular فيه 50 شاشة و 4 فرق؟', 'How would you organize an Angular app with 50 screens and 4 teams?'),
      a: t(
        "Feature-based: كل domain ليه folder/libs (feature، ui، data-access، util) بـ public API واحد، وكل feature lazy route. Nx أو lint rules لفرض الحدود بالـ tags، و CODEOWNERS لكل scope. Design system مشترك في `shared/ui`. State قريب من الـ feature (route-level providers). و `nx affected` في الـ CI عشان كل فريق ما يستناش build الكل.",
        "Feature-based: each domain gets folders/libs (feature, ui, data-access, util) with one public API, and every feature is a lazy route. Nx or lint rules enforce boundaries via tags, with CODEOWNERS per scope. A shared design system in `shared/ui`. State stays near its feature (route-level providers). `nx affected` in CI so teams do not wait for full builds.",
      ),
      level: 'advanced',
      kind: 'system-design',
      followUps: [t('إمتى تفكر في micro frontends؟', 'When would you consider micro frontends?')],
    },
    {
      q: t('إيه الفرق بين smart و presentational components وليه مهم؟', 'What is the difference between smart and presentational components, and why does it matter?'),
      a: t(
        "الـ smart بيعرف الـ services ويجيب البيانات ويعالج الأحداث؛ الـ presentational بياخد inputs ويطلع outputs بس. الفصل ده بيخلي الـ UI قابل لإعادة الاستخدام وسهل الاختبار، وبيحصر الـ side effects في أماكن قليلة.",
        "Smart components know services, fetch data and handle events; presentational ones only take inputs and emit outputs. The split makes UI reusable and easy to test, and confines side effects to few places.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['angular-state-management', 'angular-performance', 'angular-testing', 'angular-standalone', 'fe-arch'],
  realWorld: [
    t('شركات زي البنوك عندها customer app و back-office app بيتشاركوا libs في Nx monorepo.', 'Banks with customer and back-office apps sharing libs in an Nx monorepo.'),
    t('Design system داخلي منشور كـ npm package لكل فرق الشركة.', 'An internal design system published as an npm package for every team.'),
    t('CI بـ `nx affected` بيقلل وقت الـ pipeline من 40 دقيقة لـ 8.', 'CI using `nx affected` cutting pipeline time from 40 to 8 minutes.'),
  ],
};

export default lesson;
