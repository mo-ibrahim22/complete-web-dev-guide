import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-routing',
  title: t('الـ Routing: lazy loading و guards و resolvers', 'Routing: Lazy Loading, Guards and Resolvers'),
  summary: t(
    'إزاي الـ Angular Router بيحوّل الـ URL لـ components: routes متداخلة، params كـ inputs، lazy loading بـ loadComponent/loadChildren، functional guards و resolvers، والـ preloading.',
    'How the Angular Router turns a URL into components: nested routes, params as inputs, lazy loading with loadComponent/loadChildren, functional guards and resolvers, and preloading.',
  ),
  difficulty: 'intermediate',
  minutes: 24,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-standalone', 'angular-services-di', 'angular-rxjs-flattening'],
  objectives: [
    t('تعرّف routes في `app.routes.ts` وتسجلها بـ `provideRouter`', 'Define routes in `app.routes.ts` and register them with `provideRouter`'),
    t('تقرا الـ params والـ query params كـ signal inputs بـ `withComponentInputBinding`', 'Read params and query params as signal inputs with `withComponentInputBinding`'),
    t('تعمل lazy loading لـ component أو feature كامل', 'Lazy-load a single component or a whole feature'),
    t('تكتب functional guards (`CanActivateFn`, `CanMatchFn`, `CanDeactivateFn`) و resolvers', 'Write functional guards (`CanActivateFn`, `CanMatchFn`, `CanDeactivateFn`) and resolvers'),
    t('تختار استراتيجية preloading مناسبة', 'Choose a suitable preloading strategy'),
  ],
  sections: [
    sec('what', t('الـ Router بيعمل إيه بالظبط؟', 'What exactly does the router do?'), [
      p(
        "بص، في الـ SPA الصفحة مش بتتحمّل من السيرفر تاني لما تدوس على link. الـ Router بيسمع على تغيير الـ URL (History API)، يطابقه مع **شجرة routes** انت معرّفها، ويقرر أنهي component يترسم جوه أنهي `<router-outlet>`. يعني الـ URL بقى هو الـ state الأساسي للتطبيق: تقدر تعمل له bookmark، تشاركه، وزرار back يشتغل طبيعي.",
        "In an SPA the page is not reloaded from the server when you click a link. The Router listens to URL changes (History API), matches them against a **tree of routes** you define, and decides which component renders inside which `<router-outlet>`. The URL becomes the primary application state: bookmarkable, shareable, and the back button just works.",
      ),
      diagram(
        t(
          `
          flowchart TD
            U["المستخدم يدوس link أو يكتب URL"] --> M["Matching: يدور على route مطابق"]
            M --> CM{"canMatch guards"}
            CM -->|"false"| M
            CM -->|"true"| L["Lazy load لو loadComponent/loadChildren"]
            L --> CA{"canActivate / canActivateChild"}
            CA -->|"false أو UrlTree"| R["Redirect أو إلغاء"]
            CA -->|"true"| RS["Resolvers تجيب البيانات"]
            RS --> A["Activate: يرسم الـ component في router-outlet"]
          `,
          `
          flowchart TD
            U["User clicks a link or types a URL"] --> M["Matching: find a matching route"]
            M --> CM{"canMatch guards"}
            CM -->|"false"| M
            CM -->|"true"| L["Lazy load if loadComponent/loadChildren"]
            L --> CA{"canActivate / canActivateChild"}
            CA -->|"false or UrlTree"| R["Redirect or cancel"]
            CA -->|"true"| RS["Resolvers fetch data"]
            RS --> A["Activate: render component in router-outlet"]
          `,
        ),
        t('مراحل الـ navigation بالترتيب', 'Navigation phases in order'),
      ),
      info(
        "خلي بالك من الترتيب: `canMatch` بيشتغل **قبل** تحميل الكود، فلو رجّع false الـ chunk مش هيتنزّل أصلًا وهيكمل يدور على route تاني. أما `canActivate` بيشتغل **بعد** ما الـ route اتطابق.",
        "Note the order: `canMatch` runs **before** code is loaded, so if it returns false the chunk is never downloaded and matching continues with the next route. `canActivate` runs **after** the route has matched.",
      ),
    ]),
    sec('setup', t('تعريف الـ routes والـ setup', 'Defining routes and setup'), [
      p(
        "في التطبيقات الـ standalone بتعرّف array من `Routes` وتسجله بـ `provideRouter` في `app.config.ts`. الـ features الإضافية بتتفعل بـ `with...` functions — ده tree-shakable، يعني اللي مش بتستخدمه مش بيدخل الـ bundle.",
        "In standalone apps you define a `Routes` array and register it with `provideRouter` in `app.config.ts`. Extra features are enabled with `with...` functions — this is tree-shakable, so what you do not use stays out of the bundle.",
      ),
      code('typescript', `
        // app.routes.ts
        import { Routes } from '@angular/router';
        import { HomePage } from './home/home.page';

        export const routes: Routes = [
          { path: '', component: HomePage, title: 'Home' },
          { path: 'products', loadComponent: () => import('./products/product-list.page').then((m) => m.ProductListPage) },
          { path: 'products/:id', loadComponent: () => import('./products/product-detail.page') }, // default export
          { path: 'admin', loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES) },
          { path: 'old-shop', redirectTo: 'products', pathMatch: 'full' },
          { path: '**', loadComponent: () => import('./not-found.page') },
        ];

        // app.config.ts
        export const appConfig: ApplicationConfig = {
          providers: [
            provideRouter(
              routes,
              withComponentInputBinding(),            // params -> inputs
              withPreloading(PreloadAllModules),      // download lazy chunks after first render
              withViewTransitions(),                  // View Transitions API between pages
              withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
            ),
          ],
        };
      `, {
        notes: [
          [5, '`title` بيغير عنوان التاب أوتوماتيك (ممكن تعمل TitleStrategy خاص).', '`title` sets the tab title automatically (you can write a custom TitleStrategy).'],
          [6, '`loadComponent` بيعمل chunk منفصل للـ component ده بس.', '`loadComponent` creates a separate chunk for just this component.'],
          [7, 'لو الملف بيعمل `export default` مش محتاج `.then`.', 'If the file uses `export default` you can skip `.then`.'],
          [8, '`loadChildren` بيحمّل routes feature كاملة (مع providers بتاعتها).', '`loadChildren` lazy-loads a whole feature route config (with its providers).'],
          [9, '`pathMatch: full` مهم مع redirect لـ path فاضي أو عشان ما يطابقش prefix.', '`pathMatch: full` matters for redirects so prefixes do not match.'],
          [10, 'الـ wildcard لازم يكون **آخر** route لأن الـ matching بالترتيب.', 'The wildcard must be **last** because matching is first-match-wins in order.'],
        ],
      }),
      code('html', `
        <!-- app.html -->
        <nav>
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Home</a>
          <a routerLink="/products" routerLinkActive="active">Products</a>
          <a [routerLink]="['/products', product.id]" [queryParams]="{ tab: 'reviews' }">Reviews</a>
        </nav>
        <router-outlet />
      `, {
        notes: [
          [3, '`exact: true` عشان "/" ما تبقاش active في كل الصفحات.', '`exact: true` so "/" is not active on every page.'],
          [5, 'الـ array syntax بيبني الـ URL بأمان: `/products/42?tab=reviews`.', 'The array syntax builds the URL safely: `/products/42?tab=reviews`.'],
        ],
      }),
      mistake(
        "تستخدم `<a href=\"/products\">` بدل `routerLink`. الـ href العادي بيعمل full page reload ويضيّع كل الـ state ويحمّل التطبيق من الأول.",
        "Using `<a href=\"/products\">` instead of `routerLink`. A plain href triggers a full page reload, losing all state and bootstrapping the app again.",
      ),
    ]),
    sec('params', t('الـ Params كـ inputs ونسخة الـ Observable', 'Params as inputs and the Observable version'), [
      p(
        "مع `withComponentInputBinding()` الـ Router بيدخّل الـ path params والـ query params والـ route `data` والـ resolved data كـ **inputs** للـ component بنفس الاسم. ده أنضف بكتير من `ActivatedRoute` وبيشتغل مع signals مباشرة.",
        "With `withComponentInputBinding()` the Router binds path params, query params, route `data` and resolved data to component **inputs** of the same name. This is much cleaner than `ActivatedRoute` and works directly with signals.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-product-detail',
          template: \`
            @if (product.value(); as p) {
              <h1>{{ p.name }}</h1>
              <app-tabs [active]="tab() ?? 'overview'" />
            } @else if (product.isLoading()) { <app-spinner /> }
          \`,
        })
        export default class ProductDetailPage {
          readonly id = input.required<string>();       // from /products/:id
          readonly tab = input<string>();               // from ?tab=reviews

          private readonly api = inject(ProductsApi);
          readonly product = rxResource({
            params: () => this.id(),
            stream: ({ params: id }) => this.api.getById(id),
          });
        }
      `, {
        notes: [
          [11, 'الاسم لازم يطابق اسم الـ param في الـ path.', 'The name must match the param name in the path.'],
          [15, 'لما الـ id يتغير (من /products/1 لـ /products/2) نفس الـ component instance بيتعاد استخدامه والـ resource بيعيد الطلب.', 'When id changes (/products/1 to /products/2) the same component instance is reused and the resource refetches.'],
        ],
      }),
      warn(
        "الـ Router بيعيد استخدام نفس الـ component instance لو اتنقلت لنفس الـ route بـ param مختلف. لو قريت `snapshot.paramMap` مرة في `ngOnInit` هتفضل شايف الـ id القديم. استخدم input signal أو `paramMap` Observable.",
        "The Router reuses the same component instance when you navigate to the same route with a different param. If you read `snapshot.paramMap` once in `ngOnInit` you will keep seeing the old id. Use an input signal or the `paramMap` Observable.",
      ),
      code('typescript', `
        // The classic way (still valid, useful in services or older code)
        private readonly route = inject(ActivatedRoute);
        readonly product$ = this.route.paramMap.pipe(
          map((pm) => pm.get('id')!),
          switchMap((id) => this.api.getById(id)),   // cancels the previous request
        );

        // Programmatic navigation
        private readonly router = inject(Router);
        openReviews(id: string) {
          this.router.navigate(['/products', id], { queryParams: { tab: 'reviews' }, queryParamsHandling: 'merge' });
        }
      `),
    ]),
    sec('nested', t('Routes متداخلة و layouts', 'Nested routes and layouts'), [
      p(
        "الـ `children` بتخليك تعمل layout ثابت (sidebar + header) وجواه `<router-outlet>` تاني بيتغير. ده نفس فكرة الـ layouts في Next.js بس بالكود.",
        "`children` let you build a stable layout (sidebar + header) with a nested `<router-outlet>` that changes. Same idea as Next.js layouts, but in code.",
      ),
      code('typescript', `
        // admin/admin.routes.ts
        export const ADMIN_ROUTES: Routes = [
          {
            path: '',
            component: AdminLayout,                       // has its own <router-outlet />
            canActivate: [authGuard],
            canActivateChild: [roleGuard('admin')],
            providers: [AdminStore, provideHttpClient(withInterceptors([auditInterceptor]))],
            children: [
              { path: '', redirectTo: 'users', pathMatch: 'full' },
              { path: 'users', loadComponent: () => import('./users/users.page') },
              { path: 'users/:id', loadComponent: () => import('./users/user-edit.page'), canDeactivate: [unsavedChangesGuard] },
              { path: 'reports', loadComponent: () => import('./reports/reports.page'), data: { feature: 'reports' } },
            ],
          },
        ];
      `, {
        notes: [
          [8, '`providers` على الـ route بيعمل **environment injector** خاص بالـ feature — الـ `AdminStore` بيتعمل مرة لما الـ feature يتحمّل.', '`providers` on a route create a feature-level **environment injector** — `AdminStore` is created once when the feature loads.'],
          [6, '`canActivateChild` بيشتغل مع كل navigation بين الـ children.', '`canActivateChild` runs on every navigation between children.'],
        ],
      }),
      tip(
        "تقدر تعمل named outlet (`<router-outlet name=\"panel\" />`) لـ side panels أو modals ليها URL، بس استخدمها بحذر لأن الـ URLs بتبقى معقدة: `/inbox(panel:compose)`.",
        "You can add named outlets (`<router-outlet name=\"panel\" />`) for side panels or URL-addressable modals, but use them sparingly because URLs get complex: `/inbox(panel:compose)`.",
      ),
    ]),
    sec('guards', t('Functional guards', 'Functional guards'), [
      version(
        "من Angular 15 الـ guards بقت functions عادية، والـ class-based guards (`implements CanActivate`) بقت deprecated من Angular 15.2. استخدم `inject()` جوه الـ function.",
        "Since Angular 15 guards are plain functions; class-based guards (`implements CanActivate`) were deprecated in 15.2. Use `inject()` inside the function.",
      ),
      code('typescript', `
        // auth.guard.ts
        export const authGuard: CanActivateFn = (route, state) => {
          const auth = inject(AuthService);
          const router = inject(Router);
          return auth.isLoggedIn()
            ? true
            : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
        };

        // Guard factory: parameterised guard
        export const roleGuard = (role: Role): CanActivateChildFn => () =>
          inject(AuthService).user()?.roles.includes(role) ?? false;

        // canMatch: pick between two implementations of the same path
        export const isBetaUser: CanMatchFn = () => inject(FeatureFlags).enabled('new-dashboard');

        export const routes: Routes = [
          { path: 'dashboard', canMatch: [isBetaUser], loadComponent: () => import('./dashboard-v2.page') },
          { path: 'dashboard', loadComponent: () => import('./dashboard.page') },
        ];

        // canDeactivate: protect unsaved forms
        export interface HasUnsavedChanges { hasUnsavedChanges(): boolean }
        export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) =>
          !component.hasUnsavedChanges() || confirm('You have unsaved changes. Leave anyway?');
      `, {
        notes: [
          [7, 'رجّع `UrlTree` بدل `router.navigate()` + false — كده الـ Router بيلغي الـ navigation الحالية ويبدأ redirect نضيف.', 'Return a `UrlTree` instead of `router.navigate()` + false — the Router cancels the current navigation and performs a clean redirect.'],
          [11, 'Guard factory: function بترجّع guard، عشان تمرر parameters.', 'Guard factory: a function returning a guard so you can pass parameters.'],
          [18, 'لو `isBetaUser` رجّع false، الـ Router بيجرب الـ route اللي بعده بنفس الـ path.', 'If `isBetaUser` returns false, the Router tries the next route with the same path.'],
        ],
      }),
      table(
        ['Guard', t('بيشتغل امتى', 'Runs when'), t('استخدام شائع', 'Typical use')],
        ['canMatch', t('أثناء الـ matching، قبل تحميل الـ chunk', 'During matching, before the chunk loads'), t('Feature flags، إخفاء route كامل عن غير المصرح لهم', 'Feature flags, hiding an entire route from unauthorized users')],
        ['canActivate', t('بعد الـ match، قبل الـ activation', 'After matching, before activation'), t('لازم يكون logged in', 'Must be logged in')],
        ['canActivateChild', t('قبل كل child route', 'Before each child route'), t('صلاحيات على قسم كامل', 'Permissions for a whole section')],
        ['canDeactivate', t('لما تحاول تسيب الـ route', 'When leaving the route'), t('تغييرات مش محفوظة', 'Unsaved changes')],
        ['resolve', t('بعد الـ guards، قبل الرسم', 'After guards, before rendering'), t('بيانات لازم تكون جاهزة', 'Data that must be ready')],
      ),
      warn(
        "الـ guards في الـ frontend **مش security**. أي حد يقدر يفتح DevTools ويتخطاها. هي UX بس — الحماية الحقيقية لازم تكون في الـ API على السيرفر.",
        "Frontend guards are **not security**. Anyone can open DevTools and bypass them. They are UX only — real protection must live in the server API.",
      ),
    ]),
    sec('resolvers', t('Resolvers وامتى تتجنبها', 'Resolvers and when to avoid them'), [
      p(
        "الـ resolver بيجيب بيانات **قبل** ما الـ component يترسم. الميزة: الـ component بيستلم البيانات جاهزة. العيب: المستخدم بيفضل واقف على الصفحة القديمة لحد ما الطلب يخلص، فلازم تعرض loading bar عام.",
        "A resolver fetches data **before** the component renders. Upside: the component receives ready data. Downside: the user stays on the old page until the request finishes, so you need a global loading bar.",
      ),
      code('typescript', `
        export const productResolver: ResolveFn<Product> = (route) => {
          const router = inject(Router);
          return inject(ProductsApi).getById(route.paramMap.get('id')!).pipe(
            catchError(() => of(new RedirectCommand(router.parseUrl('/not-found')))),
          );
        };

        { path: 'products/:id', component: ProductDetailPage, resolve: { product: productResolver } }

        // In the component (with withComponentInputBinding):
        readonly product = input.required<Product>();
      `, {
        notes: [
          [4, '`RedirectCommand` (Angular 18+) بيخلي الـ resolver أو الـ guard يعمل redirect نضيف لو البيانات مش موجودة.', '`RedirectCommand` (Angular 18+) lets a resolver or guard redirect cleanly if the data is missing.'],
          [11, 'اسم الـ input = الـ key في `resolve`.', 'The input name equals the key in `resolve`.'],
        ],
      }),
      table(
        ['', 'Resolver', t('Fetch جوه الـ component', 'Fetch inside the component')],
        [t('أول رسم', 'First paint'), t('متأخر لحد ما البيانات توصل', 'Delayed until data arrives'), t('فوري مع skeleton', 'Immediate with a skeleton')],
        [t('Error handling', 'Error handling'), t('Redirect قبل الدخول', 'Redirect before entering'), t('Error state جوه الصفحة', 'Error state inside the page')],
        [t('مناسب لـ', 'Good for'), t('بيانات صغيرة وأساسية، 404 مبكر', 'Small essential data, early 404'), t('أغلب الصفحات، بيانات تقيلة', 'Most pages, heavy data')],
      ),
      best(
        "في Angular الحديث الاتجاه إنك تجيب البيانات جوه الـ component بـ `resource`/`httpResource` وتعرض skeleton، وتستخدم resolvers بس للبيانات الصغيرة اللي من غيرها الصفحة مالهاش معنى.",
        "In modern Angular the trend is fetching inside the component with `resource`/`httpResource` and showing a skeleton, keeping resolvers for small data without which the page is meaningless.",
      ),
    ]),
    sec('lazy', t('Lazy loading والـ preloading', 'Lazy loading and preloading'), [
      p(
        "كل `loadComponent`/`loadChildren` بيبقى **chunk** منفصل بيتحمّل لما المستخدم يروح الـ route ده بس. ده بيقلل الـ initial bundle جدًا. بعد كده الـ preloading strategy بتقرر: نحمّل باقي الـ chunks في الخلفية امتى؟",
        "Every `loadComponent`/`loadChildren` becomes a separate **chunk** downloaded only when the user visits that route. This shrinks the initial bundle dramatically. The preloading strategy then decides when to fetch the remaining chunks in the background.",
      ),
      table(
        [t('الاستراتيجية', 'Strategy'), t('السلوك', 'Behavior'), t('امتى', 'When')],
        ['NoPreloading (default)', t('مفيش تحميل مسبق', 'Nothing preloaded'), t('تطبيقات ضخمة جدًا أو موبايل ضعيف', 'Huge apps or weak mobile networks')],
        ['PreloadAllModules', t('يحمّل كل الـ lazy routes بعد أول رسم', 'Loads all lazy routes after first render'), t('تطبيقات متوسطة الحجم', 'Medium-sized apps')],
        [t('Custom strategy', 'Custom strategy'), t('يقرأ `data.preload` مثلًا', 'Reads e.g. `data.preload`'), t('تحكم دقيق في الأولويات', 'Fine-grained priorities')],
        ['ngx-quicklink', t('يحمّل الـ routes اللي الـ links بتاعتها ظاهرة', 'Preloads routes whose links are visible'), t('مواقع محتوى', 'Content sites')],
      ),
      code('typescript', `
        @Injectable({ providedIn: 'root' })
        export class SelectivePreloading implements PreloadingStrategy {
          preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
            return route.data?.['preload'] ? timer(2000).pipe(switchMap(load)) : EMPTY;
          }
        }
        // provideRouter(routes, withPreloading(SelectivePreloading))
        // { path: 'checkout', loadChildren: ..., data: { preload: true } }
      `),
      info(
        "فيه طريقة تانية للـ lazy loading على مستوى أجزاء الصفحة نفسها: `@defer` — شوف [[angular-control-flow]]. الـ route-level للصفحات، و `@defer` للـ widgets التقيلة جوه الصفحة.",
        "There is another lazy-loading mechanism at the page-fragment level: `@defer` — see [[angular-control-flow]]. Route-level for pages, `@defer` for heavy widgets inside a page.",
      ),
    ]),
    sec('pitfalls', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
      mistake(
        "تحط route `'**'` في النص أو `path: ''` من غير `pathMatch: 'full'` مع redirect — النتيجة infinite redirect أو صفحات مش بتتطابق أبدًا.",
        "Placing the `'**'` route in the middle, or `path: ''` with a redirect but no `pathMatch: 'full'` — resulting in infinite redirects or routes that never match.",
      ),
      mistake(
        "تعمل `import { AdminPage } from './admin/admin.page'` في ملف routes و`loadComponent` لنفس الملف — الـ static import بيسحب الـ component للـ main bundle والـ lazy loading بيبطل.",
        "Statically importing `AdminPage` in a routes file while also using `loadComponent` for the same file — the static import pulls it into the main bundle and defeats lazy loading.",
      ),
      ul(
        ["**route لكل feature** في ملف `feature.routes.ts` وتعمله `loadChildren`.", "**One routes file per feature** (`feature.routes.ts`) loaded with `loadChildren`."],
        ["**الـ URL هو مصدر الحقيقة** للفلاتر والـ pagination والـ tab المفتوح — عشان الـ refresh والمشاركة.", "**The URL is the source of truth** for filters, pagination and open tab — for refresh and sharing."],
        ["**guards صغيرة ومركّبة** بدل guard واحد عملاق.", "**Small composable guards** instead of one giant guard."],
        ["**`UrlTree`/`RedirectCommand`** بدل `router.navigate` جوه guard.", "**`UrlTree`/`RedirectCommand`** instead of `router.navigate` inside a guard."],
      ),
      ol(
        ["اعمل الـ shell (layout + nav) eager.", "Make the shell (layout + nav) eager."],
        ["كل صفحة/feature تانية lazy.", "Make every other page/feature lazy."],
        ["فعّل `withComponentInputBinding` من أول يوم.", "Enable `withComponentInputBinding` from day one."],
        ["راجع الـ bundle بـ `ng build --stats-json` وأداة زي esbuild analyzer.", "Inspect the bundle with `ng build --stats-json` and a tool such as the esbuild analyzer."],
      ),
    ]),
  ],
  quiz: [
    {
      q: t('أنهي guard بيمنع تحميل الـ chunk بتاع route lazy لو رجّع false؟', 'Which guard prevents downloading a lazy route chunk when it returns false?'),
      options: ['canActivate', 'canMatch', 'canDeactivate', 'resolve'],
      answer: 1,
      explanation: t('`canMatch` بيشتغل أثناء الـ matching قبل الـ lazy load.', '`canMatch` runs during matching, before the lazy load.'),
      difficulty: 'intermediate',
    },
    {
      q: t('اتنقلت من `/products/1` لـ `/products/2` والصفحة لسه بتعرض المنتج 1. السبب الأرجح؟', 'You navigate from `/products/1` to `/products/2` and the page still shows product 1. Most likely cause?'),
      options: [
        t('الـ Router عمل full reload', 'The Router did a full reload'),
        t('الكود بيقرا `snapshot` مرة واحدة والـ component instance اتعاد استخدامه', 'The code reads the `snapshot` once and the component instance was reused'),
        t('لازم `pathMatch: full`', '`pathMatch: full` is required'),
      ],
      answer: 1,
      explanation: t('استخدم input signal أو `paramMap` Observable.', 'Use an input signal or the `paramMap` Observable.'),
      difficulty: 'intermediate',
    },
    {
      q: t('الطريقة الصح لـ redirect من جوه `CanActivateFn`؟', 'The right way to redirect from inside a `CanActivateFn`?'),
      options: [t('`router.navigate()` ثم `return false`', '`router.navigate()` then `return false`'), t('`return router.createUrlTree([...])`', '`return router.createUrlTree([...])`'), t('`window.location.href = ...`', '`window.location.href = ...`')],
      answer: 1,
      explanation: t('الـ UrlTree بيخلي الـ Router يلغي ويعيد التوجيه في navigation واحدة نضيفة.', 'A UrlTree lets the Router cancel and redirect in a single clean navigation.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`providers` على route فيه `loadChildren` بيعمل إيه؟', 'What do `providers` on a route with `loadChildren` do?'),
      options: [t('بيضيفهم للـ root injector', 'Adds them to the root injector'), t('بيعمل environment injector خاص بالـ feature', 'Creates a feature-level environment injector'), t('مش مسموح', 'Not allowed')],
      answer: 1,
      explanation: t('الـ services دي بتبقى singletons جوه الـ feature بس.', 'Those services are singletons scoped to the feature.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('قسم Admin محمي و lazy', 'A protected, lazy Admin section'),
      difficulty: 'intermediate',
      requirements: [
        t('`/admin` يتحمّل lazy بـ `loadChildren`', '`/admin` is lazy-loaded with `loadChildren`'),
        t('غير المسجلين يتحولوا لـ `/login?returnUrl=...`', 'Anonymous users are redirected to `/login?returnUrl=...`'),
        t('غير الـ admins ما يحمّلوش الكود أصلًا', 'Non-admins never download the code'),
        t('صفحة تعديل user تحذّر لو فيه تغييرات مش محفوظة', 'The user edit page warns about unsaved changes'),
      ],
      hints: [t('استخدم `canMatch` للـ role و `canActivate` للـ login.', 'Use `canMatch` for the role and `canActivate` for login.')],
      solution: {
        lang: 'typescript',
        code: `export const authGuard: CanActivateFn = (_r, state) => {
  const auth = inject(AuthService);
  return auth.isLoggedIn() || inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const adminMatch: CanMatchFn = () => inject(AuthService).user()?.roles.includes('admin') ?? false;

export const routes: Routes = [
  {
    path: 'admin',
    canMatch: [adminMatch],
    canActivate: [authGuard],
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  { path: 'login', loadComponent: () => import('./auth/login.page') },
  { path: '**', loadComponent: () => import('./not-found.page') },
];

// admin.routes.ts
export const ADMIN_ROUTES: Routes = [
  { path: '', component: AdminLayout, children: [
    { path: 'users/:id', loadComponent: () => import('./user-edit.page'), canDeactivate: [unsavedChangesGuard] },
  ] },
];`,
      },
      explanation: t(
        'الـ `canMatch` بيمنع حتى تنزيل الكود لغير الـ admin (وهيقعوا على الـ `**`). الـ `canActivate` بيرجّع UrlTree للـ login. الـ `canDeactivate` بيسأل الـ component لو فيه تغييرات.',
        '`canMatch` prevents even downloading the code for non-admins (they fall through to `**`). `canActivate` returns a UrlTree to login. `canDeactivate` asks the component whether there are changes.',
      ),
    },
  ],
  interview: [
    {
      q: t('الفرق بين `canActivate` و `canMatch`؟', 'What is the difference between `canActivate` and `canMatch`?'),
      a: t(
        "`canMatch` بيشتغل أثناء مرحلة الـ matching: لو رجّع false الـ route بيتعامل كأنه مش موجود، الـ Router بيكمل يدور على route تاني، والـ lazy chunk مش بيتحمّل. ده مفيد للـ feature flags أو لتقديم implementation مختلف لنفس الـ path. `canActivate` بيشتغل بعد ما الـ route اتطابق واتحمّل؛ لو رجّع false الـ navigation بتتلغي، ولو رجّع UrlTree بيحصل redirect.",
        "`canMatch` runs during matching: if it returns false the route is treated as non-existent, the Router keeps looking for another route, and the lazy chunk is not downloaded. It is useful for feature flags or serving a different implementation for the same path. `canActivate` runs after the route has matched and loaded; false cancels the navigation and a UrlTree redirects.",
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('هل الـ guards دي كفاية لحماية بيانات admin؟', 'Are these guards enough to protect admin data?')],
      mistakes: [t('تقول إن الـ guards بتأمّن البيانات — الأمان لازم في السيرفر.', 'Claiming guards secure data — security must be server-side.')],
    },
    {
      q: t('امتى تستخدم resolver وامتى تجيب البيانات في الـ component؟', 'When would you use a resolver versus fetching in the component?'),
      a: t(
        "الـ resolver بيأخر الـ navigation لحد ما البيانات تيجي، فبيدي صفحة كاملة من أول رسم وبيسمح بـ redirect مبكر (مثلًا 404). بس بيخلي التطبيق يحس إنه بطيء لو الطلب تقيل. الـ fetch جوه الـ component (resource/httpResource) بيرسم فورًا مع skeleton وبيتعامل مع الـ error جوه الصفحة. عمليًا: resolver للبيانات الصغيرة الحرجة، component fetch للباقي.",
        "A resolver delays navigation until data arrives, giving a complete page on first paint and allowing early redirects (e.g. 404). But it makes the app feel slow when the request is heavy. Fetching in the component (resource/httpResource) renders immediately with a skeleton and handles errors in-page. In practice: resolvers for small critical data, component fetching for the rest.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
    {
      q: t('إزاي تقلل الـ initial bundle في تطبيق Angular كبير؟', 'How would you reduce the initial bundle of a large Angular app?'),
      a: t(
        "اخلي كل feature lazy بـ `loadChildren`/`loadComponent`، وأتأكد إن مفيش static imports بتسحب الـ lazy code للـ main bundle، وأستخدم `@defer` للأجزاء التقيلة جوه الصفحة، وأختار preloading strategy مناسبة، وأراجع الـ bundle بـ `--stats-json` وأحط budgets في `angular.json`.",
        "Make every feature lazy with `loadChildren`/`loadComponent`, ensure no static imports pull lazy code into the main bundle, use `@defer` for heavy in-page parts, choose a suitable preloading strategy, inspect the bundle with `--stats-json`, and set budgets in `angular.json`.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['angular-standalone', 'angular-http', 'angular-control-flow', 'angular-performance', 'angular-architecture'],
  realWorld: [
    t('لوحة تحكم SaaS: كل قسم (billing، users، reports) feature lazy بـ guards للصلاحيات.', 'A SaaS dashboard: each section (billing, users, reports) is a lazy feature with permission guards.'),
    t('متجر: الفلاتر والصفحة في الـ query params عشان اللينك يتشارك.', 'A shop: filters and page number live in query params so links are shareable.'),
    t('Feature flag بـ `canMatch` لإطلاق صفحة جديدة لنسبة من المستخدمين.', 'A `canMatch` feature flag to roll out a new page to a percentage of users.'),
  ],
};

export default lesson;
