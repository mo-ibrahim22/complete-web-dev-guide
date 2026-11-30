import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-performance',
  title: t('الأداء في Angular: من القياس للتحسين', 'Angular Performance: From Measuring to Optimizing'),
  summary: t(
    'منهجية عملية: تقيس بـ Angular DevTools و Chrome Performance، وبعدين تحسّن الـ runtime (OnPush، signals، zoneless، `track`، virtual scroll) والـ load (lazy routes، `@defer`، budgets، `NgOptimizedImage`).',
    'A practical method: measure with Angular DevTools and Chrome Performance, then optimize runtime (OnPush, signals, zoneless, `track`, virtual scroll) and load (lazy routes, `@defer`, budgets, `NgOptimizedImage`).',
  ),
  difficulty: 'advanced',
  minutes: 24,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-change-detection', 'angular-control-flow', 'angular-routing'],
  objectives: [
    t('تفرّق بين مشاكل الـ load performance والـ runtime performance', 'Distinguish load-performance problems from runtime-performance problems'),
    t('تستخدم Angular DevTools Profiler عشان تلاقي components بتتشيك كتير', 'Use the Angular DevTools Profiler to find over-checked components'),
    t('تطبق OnPush و signals و zoneless و `track` صح', 'Apply OnPush, signals, zoneless and `track` correctly'),
    t('تقلل الـ initial bundle بـ lazy loading و `@defer` و budgets', 'Shrink the initial bundle with lazy loading, `@defer` and budgets'),
  ],
  sections: [
    sec('two-kinds', t('نوعين مشاكل', 'Two kinds of problems'), [
      p(
        "قبل ما تحسن أي حاجة: **قيس**. مشاكل الأداء في Angular نوعين: **load** (الصفحة بتفتح ببطء: bundle كبير، صور تقيلة، API بطيء) و **runtime** (الصفحة فتحت بس التفاعل تقيل: change detection كتير، lists ضخمة، حسابات في الـ template). كل نوع ليه أدوات وحلول مختلفة، والمقاييس اللي بتهمك موجودة في [[fe-arch]] (LCP, INP, CLS).",
        "Before optimizing anything: **measure**. Angular performance problems come in two kinds: **load** (slow first open: big bundle, heavy images, slow API) and **runtime** (page opened but interactions lag: excessive change detection, huge lists, template computations). Each has different tools and fixes; the metrics that matter are covered in [[fe-arch]] (LCP, INP, CLS).",
      ),
      table(
        [t('العَرَض', 'Symptom'), t('النوع', 'Kind'), t('أداة القياس', 'Measuring tool'), t('حلول أولى', 'First fixes')],
        [t('شاشة بيضا طويلة', 'Long blank screen'), 'Load / LCP', 'Lighthouse, `ng build --stats-json`', t('lazy routes، SSR، صور', 'Lazy routes, SSR, images')],
        [t('الكتابة في input بتهنّج', 'Typing in an input lags'), 'Runtime / INP', 'Angular DevTools Profiler', t('OnPush، signals، debounce', 'OnPush, signals, debounce')],
        [t('scroll في list طويلة بيقطّع', 'Scrolling a long list stutters'), 'Runtime', 'Chrome Performance', t('virtual scroll، `track`', 'Virtual scroll, `track`')],
        [t('المحتوى بينط', 'Content jumps'), 'CLS', 'Lighthouse', t('أبعاد للصور، placeholders', 'Image dimensions, placeholders')],
      ),
    ]),
    sec('measure', t('القياس', 'Measuring'), [
      ol(
        ["Angular DevTools → Profiler → Start recording، اعمل التفاعل البطيء، Stop. هتشوف كل change detection cycle وكام ms أخدها كل component.", "Angular DevTools → Profiler → Start recording, perform the slow interaction, Stop. You see each change detection cycle and how many ms each component took."],
        ["ابحث عن components بتتشيك في كل cycle وهي مالهاش علاقة بالتغيير — دي مرشحة لـ OnPush.", "Look for components checked on every cycle though unrelated to the change — OnPush candidates."],
        ["Chrome DevTools → Performance: دور على long tasks (أكتر من 50ms) وشوف الـ call stack.", "Chrome DevTools → Performance: find long tasks (over 50ms) and inspect the call stack."],
        ["`ng build --stats-json` و افتح الـ stats في esbuild analyzer عشان تشوف إيه اللي مكبّر الـ bundle.", "`ng build --stats-json` and open the stats in the esbuild analyzer to see what bloats the bundle."],
      ),
      code('json', `
        "budgets": [
          { "type": "initial", "maximumWarning": "500kB", "maximumError": "1MB" },
          { "type": "anyComponentStyle", "maximumWarning": "4kB", "maximumError": "8kB" }
        ]
      `, {
        title: t('angular.json — الـ budgets بتمنع الـ regression في الـ CI', 'angular.json — budgets prevent regressions in CI'),
        notes: [[2, 'الـ build يفشل لو الـ initial bundle عدّى 1MB.', 'The build fails if the initial bundle exceeds 1MB.']],
      }),
    ]),
    sec('runtime', t('تحسين الـ runtime', 'Runtime optimizations'), [
      diagram(`
        flowchart TD
          E["Event: click / HTTP / timer"] --> Z{"Zone.js or signal notify"}
          Z --> D["Default CD: check whole tree"]
          Z --> O["OnPush + signals: check only dirty path"]
          D --> S1["slow on big trees"]
          O --> S2["checks few components"]
      `),
      h('OnPush و computed', 'OnPush and computed'),
      code('typescript', `
        @Component({
          selector: 'app-order-row',
          changeDetection: ChangeDetectionStrategy.OnPush,
          template: \`
            <td>{{ order().id }}</td>
            <td>{{ totalFormatted() }}</td>
            <td><app-status-badge [status]="order().status" /></td>
          \`,
        })
        export class OrderRow {
          order = input.required<Order>();
          totalFormatted = computed(() => formatMoney(this.order().total, this.order().currency));
        }
      `, {
        notes: [
          [3, 'OnPush: الـ component بيتشيك بس لو input reference اتغير، event جواه، أو signal بيقراه اتغير.', 'OnPush: checked only when an input reference changes, an internal event fires, or a signal it reads changes.'],
          [12, '`computed` بيتحسب مرة ويتعمل له cache — بدل method في الـ template بتتنفذ كل cycle.', '`computed` is computed once and cached — instead of a template method that runs every cycle.'],
        ],
      }),
      code('html', `
        <!-- bad: re-creates every DOM row when the array is replaced -->
        @for (o of orders(); track $index) { <app-order-row [order]="o" /> }

        <!-- good: DOM rows are reused by identity -->
        @for (o of orders(); track o.id) { <app-order-row [order]="o" /> }

        <!-- 10,000 rows: render only what is visible -->
        <cdk-virtual-scroll-viewport itemSize="48" class="h-[600px]">
          <app-order-row *cdkVirtualFor="let o of orders(); trackBy: byId" [order]="o" />
        </cdk-virtual-scroll-viewport>
      `, {
        notes: [
          [2, '`track $index` مع بيانات بتتغير من الـ API = Angular يعيد بناء كل الصفوف.', '`track $index` with API-refreshed data makes Angular rebuild all rows.'],
          [8, 'الـ CDK virtual scroll بيرندر حوالي 20 صف بدل 10,000.', 'CDK virtual scroll renders ~20 rows instead of 10,000.'],
        ],
      }),
      version(
        "Zoneless change detection: `provideZonelessChangeDetection()` stable من Angular 20.2 وبقى الافتراضي في المشاريع الجديدة من Angular 21. بيشيل Zone.js (حوالي 30KB) وبيخلي الـ CD يحصل بس لما signal أو event أو `markForCheck` يطلبه.",
        "Zoneless change detection: `provideZonelessChangeDetection()` is stable since Angular 20.2 and the default for new projects since Angular 21. It drops Zone.js (~30KB) and runs CD only when a signal, event or `markForCheck` requests it.",
      ),
      ul(
        ["الـ events عالية التكرار (`scroll`، `mousemove`) مع Zone.js بتعمل CD كل مرة. اعمل listen جوه `NgZone.runOutsideAngular` أو استخدم zoneless + signals.", "High-frequency events (`scroll`, `mousemove`) trigger CD each time under Zone.js. Listen inside `NgZone.runOutsideAngular` or go zoneless + signals."],
        ["Search input: `debounceTime(300)` + `switchMap` (شوف [[angular-rxjs-flattening]]) بيقلل طلبات وrenders.", "Search inputs: `debounceTime(300)` + `switchMap` (see [[angular-rxjs-flattening]]) cuts requests and renders."],
        ["الحسابات التقيلة جدًا (parsing CSV كبير) → Web Worker (`ng generate web-worker`).", "Very heavy computations (parsing a large CSV) → a Web Worker (`ng generate web-worker`)."],
      ),
    ]),
    sec('load', t('تحسين الـ load', 'Load optimizations'), [
      code('typescript', `
        export const routes: Routes = [
          { path: '', component: Home },
          { path: 'admin', loadChildren: () => import('./admin/admin.routes').then(m => m.ADMIN_ROUTES) },
          { path: 'reports', loadComponent: () => import('./reports/reports').then(m => m.Reports) },
        ];

        provideRouter(routes, withPreloading(PreloadAllModules));
      `, {
        notes: [
          [3, 'الـ admin كله chunk منفصل ما بيتحملش للزوار.', 'The whole admin area is a separate chunk never loaded for visitors.'],
          [7, 'بعد ما الصفحة الأولى تخلص، الـ chunks التانية بتتحمل في الخلفية.', 'After the first page settles, other chunks load in the background.'],
        ],
      }),
      code('html', `
        @defer (on viewport; prefetch on idle) {
          <app-sales-chart [data]="sales()" />
        } @placeholder (minimum 300ms) {
          <div class="skeleton h-80"></div>
        } @loading (after 150ms) {
          <app-spinner />
        }

        <img ngSrc="/hero.webp" width="1200" height="600" priority alt="Summer sale" />
        <img ngSrc="/products/42.webp" width="400" height="400" alt="Sneakers" />
      `, {
        notes: [
          [1, 'الـ chart ومكتبته بيتحملوا لما يقربوا من الشاشة، مع prefetch وقت الفراغ.', 'The chart and its library load when near the viewport, prefetched during idle time.'],
          [9, '`NgOptimizedImage`: `priority` للـ LCP image (fetchpriority=high + preload)، والأبعاد بتمنع CLS.', '`NgOptimizedImage`: `priority` for the LCP image (fetchpriority=high + preload); dimensions prevent CLS.'],
          [10, 'الصور غير الـ priority بتبقى `loading=lazy` تلقائيًا.', 'Non-priority images get `loading=lazy` automatically.'],
        ],
      }),
      mistake(
        "استيراد مكتبة كاملة عشان function واحدة: `import * as _ from 'lodash'` أو `moment` بكل الـ locales. استخدم `lodash-es` مع named imports أو APIs أصلية (`Intl.DateTimeFormat`).",
        "Importing a whole library for one function: `import * as _ from 'lodash'` or `moment` with every locale. Use `lodash-es` named imports or native APIs (`Intl.DateTimeFormat`).",
      ),
      warn(
        "لو الـ shared service بيعمل import لـ component تقيل، الـ lazy chunk هيتسحب للـ initial bundle. راجع الـ imports بالـ analyzer.",
        "If a shared service imports a heavy component, the lazy chunk gets pulled into the initial bundle. Audit imports with the analyzer.",
      ),
    ]),
    sec('checklist', t('Checklist', 'Checklist'), [
      table(
        [t('الأولوية', 'Priority'), t('الإجراء', 'Action'), t('الأثر', 'Impact')],
        ['1', t('Lazy routes + budgets', 'Lazy routes + budgets'), 'Load'],
        ['2', t('`NgOptimizedImage` + `priority` للـ LCP', '`NgOptimizedImage` + `priority` on LCP image', ), 'LCP, CLS'],
        ['3', t('OnPush في كل component جديد + signals', 'OnPush on every new component + signals'), 'INP'],
        ['4', t('`track` بـ id ثابت', '`track` by stable id'), 'Runtime'],
        ['5', t('`@defer` للـ below-the-fold', '`@defer` for below-the-fold'), 'Load, TBT'],
        ['6', t('SSR/prerender للصفحات العامة ([[angular-ssr]])', 'SSR/prerender for public pages ([[angular-ssr]])'), 'LCP, SEO'],
        ['7', t('Zoneless', 'Zoneless'), t('Runtime + bundle', 'Runtime + bundle')],
      ),
      best(
        "اعمل performance budget في الـ CI و Lighthouse CI على أهم الصفحات. الأداء بيتدهور بالتدريج — commit بعد commit — مش مرة واحدة.",
        "Enforce budgets in CI and run Lighthouse CI on key pages. Performance degrades gradually — commit by commit — not all at once.",
      ),
      tip(
        "متعملش micro-optimization من غير profiler. أغلب المكاسب بتيجي من 2-3 حاجات: bundle، صور، و component واحد بيتعمله render 1000 مرة.",
        "Do not micro-optimize without a profiler. Most wins come from 2-3 things: the bundle, images, and one component rendered 1000 times.",
      ),
      info(
        "الـ `@for` في Angular 17+ أسرع من `*ngFor` بفضل خوارزمية diffing جديدة، والـ `track` إجباري فيه عشان ما تنساهوش.",
        "`@for` in Angular 17+ is faster than `*ngFor` thanks to a new diffing algorithm, and `track` is mandatory so you cannot forget it.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('Component بـ OnPush مش بيتحدث لما الأب عمل `user.name = "x"`. ليه؟', 'An OnPush component does not update when the parent does `user.name = "x"`. Why?'),
      options: [t('الـ input reference ما اتغيرش', 'The input reference did not change'), t('OnPush بيوقف كل الـ updates', 'OnPush stops all updates'), t('محتاج `ngDoCheck`', '`ngDoCheck` is required')],
      answer: 0,
      explanation: t('OnPush بيقارن الـ references. اعمل object جديد أو استخدم signals.', 'OnPush compares references. Create a new object or use signals.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي attribute على `ngSrc` بيحسّن الـ LCP؟', 'Which `ngSrc` attribute improves LCP?'),
      options: ['`priority`', '`lazy`', '`fill`'],
      answer: 0,
      explanation: t('`priority` بيضيف preload و fetchpriority=high.', '`priority` adds preload and fetchpriority=high.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه أول خطوة لما المستخدمين يشتكوا إن الـ dashboard تقيل؟', 'What is the first step when users say the dashboard is slow?'),
      options: [t('تقيس وتحدد load ولا runtime', 'Measure and classify load vs runtime'), t('تحوّل كله لـ OnPush', 'Convert everything to OnPush'), t('تشيل Zone.js', 'Remove Zone.js')],
      answer: 0,
      explanation: t('من غير قياس بتحسن الحاجة الغلط.', 'Without measuring you optimize the wrong thing.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صلّح جدول بطيء', 'Fix a slow table'),
      difficulty: 'advanced',
      requirements: [
        t('عندك جدول 5,000 order بـ `@for (o of orders(); track $index)` و method `getTotal(o)` في الـ template و Default CD', 'A 5,000-order table uses `@for (o of orders(); track $index)`, a `getTotal(o)` template method and Default CD'),
        t('الـ polling كل 10 ثواني بيبدّل الـ array كلها', 'Polling every 10 seconds replaces the whole array'),
        t('اكتب النسخة المحسنة', 'Write the optimized version'),
      ],
      solution: {
        lang: 'typescript',
        code: `@Component({
  selector: 'app-orders-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ScrollingModule, OrderRow],
  template: \`
    <cdk-virtual-scroll-viewport itemSize="44" class="h-[70vh]">
      <app-order-row *cdkVirtualFor="let o of rows(); trackBy: byId" [row]="o" />
    </cdk-virtual-scroll-viewport>
  \`,
})
export class OrdersTable {
  orders = input.required<Order[]>();
  // derive display data once per change, not per CD cycle
  rows = computed(() => this.orders().map(o => ({ ...o, total: o.items.reduce((s, i) => s + i.price * i.qty, 0) })));
  byId = (_: number, o: Order) => o.id;
}`,
      },
      explanation: t(
        'OnPush يقلل الـ checks، `computed` يحسب الـ total مرة لكل تغيير، الـ trackBy بالـ id يخلي الـ polling يعيد استخدام الـ DOM، والـ virtual scroll يرندر الصفوف الظاهرة بس.',
        'OnPush cuts checks, `computed` calculates totals once per change, trackBy id lets polling reuse DOM, and virtual scroll renders only visible rows.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تحسن أداء تطبيق Angular كبير؟', 'How would you improve the performance of a large Angular app?'),
      a: t(
        "أبدأ بالقياس: Lighthouse/Web Vitals للـ load و Angular DevTools Profiler للـ runtime. للـ load: lazy routes، `@defer`، budgets، `NgOptimizedImage`، SSR للصفحات العامة، ومراجعة الـ dependencies. للـ runtime: OnPush + signals، `computed` بدل methods، `track` بـ id، virtual scroll، debounce، وzoneless. وأحط budgets و Lighthouse CI عشان ما يرجعش.",
        "Start by measuring: Lighthouse/Web Vitals for load and the Angular DevTools Profiler for runtime. For load: lazy routes, `@defer`, budgets, `NgOptimizedImage`, SSR for public pages, and auditing dependencies. For runtime: OnPush + signals, `computed` instead of methods, `track` by id, virtual scroll, debouncing and zoneless. Then add budgets and Lighthouse CI to prevent regressions.",
      ),
      level: 'advanced',
      kind: 'scenario',
    },
    {
      q: t('إيه الفايدة من zoneless؟', 'What is the benefit of zoneless?'),
      a: t(
        "Zone.js بيعمل monkey-patch لكل async API ويطلق CD بعد أي حاجة، حتى لو مفيش تغيير. Zoneless بيعتمد على إشعارات صريحة (signals، template events، `markForCheck`، `AsyncPipe`) فـ cycles أقل، bundle أصغر، stack traces أنضف، وتوافق أحسن مع native async/await.",
        "Zone.js monkey-patches every async API and triggers CD after anything, even without changes. Zoneless relies on explicit notifications (signals, template events, `markForCheck`, `AsyncPipe`), giving fewer cycles, a smaller bundle, cleaner stack traces and better native async/await compatibility.",
      ),
      level: 'advanced',
      kind: 'concept',
    },
  ],
  related: ['angular-change-detection', 'angular-ssr', 'angular-dynamic-components', 'angular-architecture', 'fe-arch'],
  realWorld: [
    t('Trading dashboards بتحدّث أسعار كل ثانية — OnPush + signals إجباري.', 'Trading dashboards updating prices every second — OnPush + signals are mandatory.'),
    t('Admin panels فيها جداول آلاف الصفوف بـ virtual scroll.', 'Admin panels with thousand-row tables using virtual scroll.'),
    t('Budgets في الـ CI بتمنع PR يزوّد الـ bundle 200KB بالغلط.', 'CI budgets block a PR that accidentally adds 200KB to the bundle.'),
  ],
};

export default lesson;
