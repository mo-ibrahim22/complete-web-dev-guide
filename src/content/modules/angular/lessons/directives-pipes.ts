import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-directives-pipes',
  title: t('الـ Directives والـ Pipes المدمجة', 'Built-in Directives and Pipes'),
  summary: t(
    'الـ directives بتضيف سلوك للـ DOM والـ pipes بتحول القيم وقت العرض: structural vs attribute، class/style bindings، pure vs impure، والـ async pipe.',
    'Directives add behaviour to the DOM and pipes transform values for display: structural vs attribute, class/style bindings, pure vs impure, and the async pipe.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  group: t('الأساسيات', 'Fundamentals'),
  prerequisites: ['angular-components-templates'],
  objectives: [
    t('تفرق بين الـ components والـ attribute directives والـ structural directives', 'Distinguish components, attribute directives and structural directives'),
    t('تعرف ليه `*ngIf`/`*ngFor` بقوا legacy وإيه بديلهم', 'Know why `*ngIf`/`*ngFor` are legacy and what replaces them'),
    t('تستخدم class و style bindings بدل `ngClass`/`ngStyle` لما ينفع', 'Prefer class and style bindings over `ngClass`/`ngStyle` where possible'),
    t('تستخدم الـ pipes المدمجة وتفهم pure vs impure', 'Use built-in pipes and understand pure vs impure'),
    t('تستخدم الـ `async` pipe صح', 'Use the `async` pipe correctly'),
  ],
  sections: [
    sec('what', t('يعني إيه directive؟', 'What is a directive?'), [
      p(
        "بص، الـ directive هو class بتدي سلوك إضافي لعنصر في الـ DOM. الـ component نفسه directive بس ليه template. عندنا تلات أنواع: **components** (directive + template)، **attribute directives** (بتغير شكل أو سلوك عنصر موجود — زي `ngClass` أو `routerLink`)، و **structural directives** (بتضيف أو تشيل عناصر من الـ DOM — زي `*ngIf` القديم أو directive بتعملها إنت بـ `ng-template`).",
        "A directive is a class that adds behaviour to a DOM element. A component is itself a directive with a template. There are three kinds: **components** (directive + template), **attribute directives** (change the look or behaviour of an existing element — e.g. `ngClass`, `routerLink`), and **structural directives** (add or remove elements from the DOM — e.g. the legacy `*ngIf`, or your own based on `ng-template`).",
      ),
      diagram(
        t(
          `
          flowchart TB
            D["Directive"] --> C["Component: له template"]
            D --> A["Attribute directive: بيغير عنصر موجود"]
            D --> S["Structural directive: بيضيف/يشيل DOM"]
            A --> A1["ngClass, ngStyle, routerLink, ngModel"]
            S --> S1["*ngIf, *ngFor - legacy"]
            S --> S2["custom *appHasRole"]
            CF["Control flow blocks: @if @for @switch"] -. "البديل المدمج" .-> S1
          `,
          `
          flowchart TB
            D["Directive"] --> C["Component: has a template"]
            D --> A["Attribute directive: modifies an existing element"]
            D --> S["Structural directive: adds/removes DOM"]
            A --> A1["ngClass, ngStyle, routerLink, ngModel"]
            S --> S1["*ngIf, *ngFor - legacy"]
            S --> S2["custom *appHasRole"]
            CF["Control flow blocks: @if @for @switch"] -. "built-in replacement" .-> S1
          `,
        ),
        t('أنواع الـ directives', 'Kinds of directives'),
      ),
    ]),
    sec('structural', t('Structural directives والـ control flow', 'Structural directives and control flow'), [
      p(
        "النجمة في `*ngIf` مجرد sugar: Angular بيلف العنصر في `<ng-template>` والـ directive بتقرر تعمل render له أو لأ عن طريق `ViewContainerRef`. من v17 بقى عندنا **built-in control flow** (`@if`, `@for`, `@switch`) — جزء من الـ template syntax نفسه، مش محتاج import، أسرع، وبيدي type narrowing أحسن.",
        "The asterisk in `*ngIf` is sugar: Angular wraps the element in an `<ng-template>` and the directive decides whether to render it via `ViewContainerRef`. Since v17 we have **built-in control flow** (`@if`, `@for`, `@switch`) — part of the template syntax itself, no import needed, faster, with better type narrowing.",
      ),
      code('html', `
        <!-- Legacy (still works, needs NgIf/NgFor imports) -->
        <p *ngIf="user; else guest">Hi {{ user.name }}</p>
        <ng-template #guest><p>Please log in</p></ng-template>
        <li *ngFor="let p of products; trackBy: trackById">{{ p.name }}</li>

        <!-- Modern (v17+) -->
        @if (user(); as u) {
          <p>Hi {{ u.name }}</p>
        } @else {
          <p>Please log in</p>
        }
        @for (p of products(); track p.id) {
          <li>{{ p.name }}</li>
        } @empty {
          <li>No products yet</li>
        }
      `, {
        notes: [
          [2, '`*ngIf` = `<ng-template [ngIf]>` من تحت.', '`*ngIf` is sugar for `<ng-template [ngIf]>`.'],
          [4, 'لو نسيت `trackBy` كل الـ list بتتعمل من جديد لما الـ array تتغير.', 'Forgetting `trackBy` recreates every row when the array changes.'],
          [7, '`as u` بيعمل alias، والـ type بيبقى non-null جوه البلوك.', '`as u` creates an alias, narrowed to non-null inside the block.'],
          [12, '`track` إجباري في `@for` — Angular بيجبرك على الأداء الصح.', '`track` is mandatory in `@for` — Angular forces good performance.'],
          [14, '`@empty` بديل `*ngIf=\"!list.length\"`.', '`@empty` replaces a separate `*ngIf=\"!list.length\"`.'],
        ],
      }),
      version(
        "`@if/@for/@switch` اتقدموا في v17 وبقوا stable في v18. الـ `NgIf/NgFor/NgSwitch` لسه موجودين بس الفريق بيعتبرهم legacy وفيه migration أوتوماتيك: `ng g @angular/core:control-flow`. التفاصيل في [[angular-control-flow]].",
        "`@if/@for/@switch` arrived in v17 and became stable in v18. `NgIf/NgFor/NgSwitch` still exist but are considered legacy, with an automatic migration: `ng g @angular/core:control-flow`. Details in [[angular-control-flow]].",
      ),
    ]),
    sec('attribute', t('Attribute directives و class/style bindings', 'Attribute directives and class/style bindings'), [
      p(
        "أشهر attribute directives المدمجة: `NgClass` و `NgStyle` و `NgModel`. بس النهارده الـ native bindings بقت أقوى: `[class]` بيقبل string أو array أو object، و `[style]` بيقبل object. ودول مش محتاجين import وأسرع.",
        "The best-known built-in attribute directives are `NgClass`, `NgStyle` and `NgModel`. Today, though, native bindings are more capable: `[class]` accepts a string, array or object, and `[style]` accepts an object. No import needed, and they are faster.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-order-row',
          template: \`
            <tr [class]="{ paid: order().paid, overdue: isOverdue(), selected: selected() }"
                [class.highlight]="order().total > 10000"
                [style]="{ 'font-weight': selected() ? 600 : 400 }"
                [style.border-left-color]="statusColor()">
              <td>#{{ order().id }}</td>
              <td>{{ order().total }}</td>
            </tr>
          \`,
        })
        export class OrderRow {
          readonly order = input.required<Order>();
          readonly selected = input(false);
          protected readonly isOverdue = computed(
            () => !this.order().paid && Date.now() > this.order().dueAt,
          );
          protected readonly statusColor = computed(() => (this.order().paid ? 'green' : 'crimson'));
        }
      `, {
        notes: [
          [4, 'object binding: كل key class بيتضاف لو قيمته truthy. بديل `[ngClass]`.', 'Object binding: each key is added as a class when truthy. Replaces `[ngClass]`.'],
          [5, 'single class binding — الأوضح لما تكون class واحدة.', 'Single-class binding — clearest for one class.'],
          [6, 'style object بديل `[ngStyle]`.', 'A style object replaces `[ngStyle]`.'],
          [14, 'signal input — هنشرحه في [[angular-signal-components]].', 'Signal input — covered in [[angular-signal-components]].'],
          [16, 'الحسبة في `computed` مش method، عشان تبقى cached.', 'The logic is a `computed`, not a method, so it is cached.'],
        ],
      }),
      table(
        [t('عايز', 'You want'), t('الأفضل', 'Prefer'), t('Legacy', 'Legacy')],
        [t('class واحدة شرطية', 'One conditional class'), '`[class.active]="x"`', '`[ngClass]="{active: x}"`'],
        [t('كذا class', 'Several classes'), '`[class]="{a: x, b: y}"`', '`[ngClass]`'],
        [t('style واحد', 'One style'), '`[style.width.%]="w"`', '`[ngStyle]`'],
        [t('كذا style', 'Several styles'), '`[style]="styles()"`', '`[ngStyle]`'],
      ),
      info(
        "هتعمل attribute directives بتاعتك (زي tooltip أو permission) في [[angular-custom-directives-pipes]].",
        "You will build your own attribute directives (tooltip, permissions) in [[angular-custom-directives-pipes]].",
      ),
    ]),
    sec('pipes', t('الـ Pipes المدمجة', 'Built-in pipes'), [
      p(
        "الـ pipe هو function بتحول قيمة للعرض: `{{ value | pipeName: arg1 : arg2 }}`. الـ pipe مش بيغير الداتا الأصلية — بيغير شكل عرضها بس. وتقدر تعمل chain: `{{ date | date: 'short' | uppercase }}`.",
        "A pipe is a function that transforms a value for display: `{{ value | pipeName: arg1 : arg2 }}`. It does not mutate the original data — only how it is shown. Pipes can be chained: `{{ date | date: 'short' | uppercase }}`.",
      ),
      code('typescript', `
        import { Component, signal } from '@angular/core';
        import { CurrencyPipe, DatePipe, DecimalPipe, PercentPipe, JsonPipe, SlicePipe, TitleCasePipe } from '@angular/common';

        @Component({
          selector: 'app-order-summary',
          imports: [CurrencyPipe, DatePipe, DecimalPipe, PercentPipe, JsonPipe, SlicePipe, TitleCasePipe],
          template: \`
            <p>{{ customer() | titlecase }}</p>
            <p>{{ total() | currency: 'EGP' : 'symbol' : '1.2-2' }}</p>
            <p>{{ createdAt() | date: 'dd MMM yyyy, HH:mm' }}</p>
            <p>{{ weightKg() | number: '1.1-1' }} kg</p>
            <p>{{ discount() | percent }}</p>
            <p>{{ notes() | slice: 0 : 20 }}…</p>
            <pre>{{ debug() | json }}</pre>
          \`,
        })
        export class OrderSummary {
          customer = signal('mona ahmed');
          total = signal(12999.5);
          createdAt = signal(new Date(2025, 5, 1, 14, 30));
          weightKg = signal(2.456);
          discount = signal(0.15);
          notes = signal('Please call before delivery, building 7');
          debug = signal({ id: 42, items: 3 });
        }
      `, {
        notes: [
          [8, '`titlecase` بيكبّر أول حرف في كل كلمة.', '`titlecase` capitalises each word.'],
          [9, 'currency code و display و digitsInfo (min integer.min fraction-max fraction).', 'Currency code, display mode and digitsInfo (minInt.minFrac-maxFrac).'],
          [10, 'format مخصص للتاريخ؛ بيستخدم الـ `LOCALE_ID`.', 'A custom date format; respects `LOCALE_ID`.'],
          [14, '`json` مفيد للـ debugging بس، متسيبهوش في production.', '`json` is for debugging only; do not ship it.'],
        ],
        output: `
          Mona Ahmed
          EGP12,999.50
          01 Jun 2025, 14:30
          2.5 kg
          15%
          Please call before d…
          { "id": 42, "items": 3 }
        `,
      }),
      h('Pure vs impure', 'Pure vs impure'),
      p(
        "الـ pipe افتراضيًا **pure**: Angular بيعيد تنفيذه بس لما الـ input يتغير **بالـ reference** (أو primitive اتغير). ده بيخليه سريع جدًا — زي cache مجاني. الـ **impure** pipe (`pure: false`) بيتنفذ في كل change detection. `async` و `json` و `slice` على arrays أمثلة على impure pipes مدمجة.",
        "Pipes are **pure** by default: Angular re-runs them only when the input changes **by reference** (or a primitive value changes). That makes them very cheap — free memoisation. An **impure** pipe (`pure: false`) runs on every change-detection pass. `async` and `json` are built-in impure pipes.",
      ),
      warn(
        "لو عندك pure pipe بيفلتر array وعملت `this.items.push(x)` — الـ pipe **مش هيتنفذ تاني** لأن الـ reference هي هي. الحل: immutable updates (`[...items, x]`)، مش إنك تخلي الـ pipe impure.",
        "If a pure pipe filters an array and you call `this.items.push(x)`, the pipe **will not re-run** because the reference is unchanged. The fix is immutable updates (`[...items, x]`), not making the pipe impure.",
      ),
    ]),
    sec('async-pipe', t('الـ async pipe', 'The async pipe'), [
      p(
        "الـ `async` pipe بيعمل subscribe لـ Observable (أو Promise)، بيرجع آخر قيمة، بيعمل `markForCheck` لما تيجي قيمة جديدة (فشغال مع OnPush)، وبيعمل **unsubscribe أوتوماتيك** لما الـ component يتشال. ده كان الأسلوب الأساسي قبل الـ signals، ولسه مفيد لما عندك Observable من مكتبة.",
        "The `async` pipe subscribes to an Observable (or Promise), returns the latest value, calls `markForCheck` on each emission (so it works with OnPush) and **unsubscribes automatically** when the component is destroyed. It was the primary pattern before signals and is still useful when a library hands you an Observable.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-product-list',
          imports: [AsyncPipe, CurrencyPipe],
          template: \`
            @if (products$ | async; as products) {
              @for (p of products; track p.id) {
                <p>{{ p.name }} — {{ p.price | currency: 'EGP' }}</p>
              }
            } @else {
              <p>Loading…</p>
            }
          \`,
        })
        export class ProductList {
          private readonly http = inject(HttpClient);
          protected readonly products$ = this.http.get<Product[]>('/api/products');
        }
      `, {
        notes: [
          [5, 'subscribe واحد بس بفضل `as` — من غير ما تكرر `| async` كذا مرة (كل مرة = HTTP request جديد).', 'A single subscription thanks to `as` — repeating `| async` would fire a new HTTP request each time.'],
          [15, 'Observable cold: الـ request مش هيتبعت غير لما الـ async pipe يعمل subscribe.', 'A cold Observable: the request is only sent once the async pipe subscribes.'],
        ],
      }),
      tip(
        "في الكود الجديد غالبًا هتحول الـ Observable لـ signal بـ `toSignal()` وتقرا `products()` — شوف [[angular-rxjs-subscriptions]].",
        "In new code you will usually convert the Observable with `toSignal()` and read `products()` — see [[angular-rxjs-subscriptions]].",
      ),
    ]),
    sec('practices', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "تحط اتنين structural directives على نفس العنصر: `<li *ngFor=... *ngIf=...>` — ده error. الحل كان `<ng-container>`، ومع `@for`/`@if` المشكلة دي مش موجودة أصلًا.",
        "Putting two structural directives on one element: `<li *ngFor=... *ngIf=...>` is an error. The old fix was `<ng-container>`; with `@for`/`@if` the problem does not exist.",
      ),
      mistake(
        "تكتب `{{ products$ | async }}` في 3 أماكن في نفس الـ template — كده 3 subscriptions و3 HTTP requests.",
        "Writing `{{ products$ | async }}` in three places in one template — three subscriptions and three HTTP requests.",
      ),
      mistake(
        "تنسى تعمل import للـ pipe في `imports` وتشوف error زي `No pipe found with name 'currency'`.",
        "Forgetting to add the pipe to `imports` and hitting `No pipe found with name 'currency'`.",
      ),
      best(
        "استخدم control flow blocks بدل `*ngIf/*ngFor`، native class/style bindings بدل `ngClass/ngStyle`، وpure pipes أو `computed` للتحويلات. خلي الـ pipes للـ formatting والـ `computed` للـ derived state.",
        "Use control-flow blocks instead of `*ngIf/*ngFor`, native class/style bindings instead of `ngClass/ngStyle`, and pure pipes or `computed` for transformations. Pipes for formatting; `computed` for derived state.",
      ),
      best(
        "ظبط الـ `LOCALE_ID` والـ `DEFAULT_CURRENCY_CODE` في `app.config.ts` بدل ما تكتب `'EGP'` في كل pipe.",
        "Configure `LOCALE_ID` and `DEFAULT_CURRENCY_CODE` in `app.config.ts` instead of repeating `'EGP'` in every pipe.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه اللي بتعمله النجمة في `*ngIf`؟', 'What does the asterisk in `*ngIf` do?'),
      options: [
        t('بتلف العنصر في `<ng-template>` والـ directive تتحكم في عرضه', 'Wraps the element in an `<ng-template>` whose rendering the directive controls'),
        t('بتخلي الـ directive optional', 'Makes the directive optional'),
        t('بتعمل pointer للعنصر', 'Creates a pointer to the element'),
      ],
      answer: 0,
      explanation: t('ده microsyntax بيتحول لـ `<ng-template [ngIf]>`.', 'It is microsyntax that desugars to `<ng-template [ngIf]>`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('Pure pipe بيفلتر `items`، وعملت `items.push(x)`. إيه اللي هيحصل؟', 'A pure pipe filters `items` and you call `items.push(x)`. What happens?'),
      options: [t('الـ pipe هيتنفذ تاني', 'The pipe re-runs'), t('الـ pipe مش هيتنفذ لأن الـ reference متغيرتش', 'The pipe does not re-run because the reference is unchanged'), t('error', 'An error')],
      answer: 1,
      explanation: t('pure pipes بتقارن بالـ reference.', 'Pure pipes compare inputs by reference.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إيه ميزة الـ async pipe الأساسية؟', 'What is the main benefit of the async pipe?'),
      options: [t('بيخلي الـ HTTP أسرع', 'Makes HTTP faster'), t('بيعمل subscribe و unsubscribe أوتوماتيك وبيشتغل مع OnPush', 'Subscribes/unsubscribes automatically and works with OnPush'), t('بيحول sync لـ async', 'Turns sync code into async')],
      answer: 1,
      explanation: t('بيمنع memory leaks وبيعمل markForCheck.', 'Prevents leaks and calls markForCheck.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('جدول طلبات منسق', 'A formatted orders table'),
      difficulty: 'beginner',
      requirements: [
        t('signal فيه array orders (id, customer, total, createdAt, status)', 'A signal holding orders (id, customer, total, createdAt, status)'),
        t('اعرضهم بـ `@for` مع `track` و `@empty`', 'Render with `@for`, `track` and `@empty`'),
        t('نسق الـ total بالـ currency والتاريخ بـ `date: \'mediumDate\'`', 'Format total with currency and dates with `date: \'mediumDate\'`'),
        t('class `cancelled` لو status = cancelled', 'Class `cancelled` when status is cancelled'),
      ],
      hints: [t('استخدم `[class.cancelled]` و import `CurrencyPipe, DatePipe`.', 'Use `[class.cancelled]` and import `CurrencyPipe, DatePipe`.')],
      expected: t('جدول منسق، والصفوف الملغية بخط مشطوب.', 'A formatted table with cancelled rows struck through.'),
      solution: {
        lang: 'typescript',
        code: `import { Component, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';

interface Order { id: number; customer: string; total: number; createdAt: Date; status: 'paid' | 'pending' | 'cancelled'; }

@Component({
  selector: 'app-orders-table',
  imports: [CurrencyPipe, DatePipe],
  template: \`
    <table>
      @for (o of orders(); track o.id) {
        <tr [class.cancelled]="o.status === 'cancelled'">
          <td>#{{ o.id }}</td>
          <td>{{ o.customer }}</td>
          <td>{{ o.total | currency: 'EGP' }}</td>
          <td>{{ o.createdAt | date: 'mediumDate' }}</td>
        </tr>
      } @empty {
        <tr><td colspan="4">No orders</td></tr>
      }
    </table>
  \`,
  styles: \`.cancelled { text-decoration: line-through; color: #999; }\`,
})
export class OrdersTable {
  protected readonly orders = signal<Order[]>([
    { id: 1, customer: 'Ali', total: 850, createdAt: new Date('2025-06-01'), status: 'paid' },
    { id: 2, customer: 'Sara', total: 2300, createdAt: new Date('2025-06-03'), status: 'cancelled' },
  ]);
}`,
      },
      explanation: t('`track o.id` بيخلي Angular يعيد استخدام الصفوف لو الـ array اتعملها refresh من الـ API.', '`track o.id` lets Angular reuse rows when the array is refreshed from the API.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين structural و attribute directive؟ وإزاي `@if` مختلف عن `*ngIf`؟', 'What is the difference between structural and attribute directives? How is `@if` different from `*ngIf`?'),
      a: t(
        "الـ attribute directive بتغير عنصر موجود (class, style, behaviour)؛ الـ structural بتتحكم في وجود العنصر نفسه عن طريق `TemplateRef` و `ViewContainerRef`. `@if` جزء من الـ template language مش directive: مش محتاج import، الـ compiler بيعمله optimize، بيدعم `@else if`، وبيعمل type narrowing أحسن.",
        "An attribute directive modifies an existing element (classes, styles, behaviour); a structural directive controls whether elements exist, using `TemplateRef` and `ViewContainerRef`. `@if` is part of the template language, not a directive: no import, compiler-optimised, supports `@else if`, and narrows types better.",
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إزاي تكتب structural directive بتاعتك؟', 'How would you write your own structural directive?')],
    },
    {
      q: t('امتى تعمل pipe impure؟', 'When would you make a pipe impure?'),
      a: t(
        "نادرًا جدًا — لما الـ output بيعتمد على state برا الـ input (زي `async` اللي بيعتمد على emissions). impure pipe بيتنفذ في كل CD cycle فلازم يكون رخيص جدًا. في أغلب الحالات الحل immutable data مع pure pipe، أو `computed`.",
        "Very rarely — when the output depends on state outside the input (like `async`, which depends on emissions). An impure pipe runs on every CD pass so it must be extremely cheap. Usually the right fix is immutable data with a pure pipe, or a `computed`.",
      ),
      level: 'mid',
      kind: 'concept',
      mistakes: [t('تخلي pipe فلترة impure عشان تحل مشكلة `push`.', 'Making a filter pipe impure to "fix" a `push` problem.')],
    },
  ],
  related: ['angular-components-templates', 'angular-control-flow', 'angular-custom-directives-pipes', 'angular-rxjs-subscriptions'],
  realWorld: [
    t('جداول الطلبات والفواتير بتعتمد على `currency` و `date` pipes مع `LOCALE_ID` عربي أو إنجليزي.', 'Orders and invoice tables rely on `currency` and `date` pipes with an Arabic or English `LOCALE_ID`.'),
    t('Status badges بتستخدم `[class]` object bindings حسب حالة الطلب.', 'Status badges use `[class]` object bindings driven by order status.'),
    t('مشاريع قديمة كتير فيها `*ngIf/*ngFor` وبتتنقل بالـ control-flow migration.', 'Many legacy codebases still use `*ngIf/*ngFor` and migrate with the control-flow schematic.'),
  ],
};

export default lesson;
