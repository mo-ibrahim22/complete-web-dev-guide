import { t, p, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-dynamic-components',
  title: t('Dynamic Components و Content Projection و View Encapsulation', 'Dynamic Components, Content Projection and View Encapsulation'),
  summary: t(
    'إزاي تعرض component مش معروف وقت الكتابة (`NgComponentOutlet`، `ViewContainerRef.createComponent`)، تعمل layout مرن بـ `ng-content` و `ngTemplateOutlet`، وتتحكم في عزل الـ CSS.',
    'How to render components unknown at authoring time (`NgComponentOutlet`, `ViewContainerRef.createComponent`), build flexible layouts with `ng-content` and `ngTemplateOutlet`, and control CSS isolation.',
  ),
  difficulty: 'advanced',
  minutes: 22,
  group: t('متقدم', 'Advanced'),
  prerequisites: ['angular-component-communication', 'angular-custom-directives-pipes', 'angular-control-flow'],
  objectives: [
    t('تعمل render لـ component ديناميكي وتمرر له inputs وتسمع outputs', 'Render a dynamic component, pass inputs and listen to outputs'),
    t('تستخدم `@defer` أو `import()` عشان الـ component الديناميكي يبقى lazy', 'Use `@defer` or `import()` to make dynamic components lazy'),
    t('تصمم components مرنة بـ multi-slot `ng-content` و `ngTemplateOutlet`', 'Design flexible components with multi-slot `ng-content` and `ngTemplateOutlet`'),
    t('تفهم `Emulated` و `ShadowDom` و `None` في الـ ViewEncapsulation', 'Understand `Emulated`, `ShadowDom` and `None` view encapsulation'),
  ],
  sections: [
    sec('problem', t('المشكلة: الـ component مش معروف وقت الكتابة', 'The problem: the component is unknown at authoring time'), [
      p(
        "تخيل dashboard فيه widgets بيختارها المستخدم من الإعدادات (chart، table، KPI)، أو CMS بيرجع JSON فيه نوع كل block، أو modal service بيفتح أي component. مش هتكتب `@switch` فيه 40 case. محتاج تقول لـ Angular: \"اعرض الـ class ده هنا\" في الـ runtime.",
        "Imagine a dashboard of user-chosen widgets (chart, table, KPI), a CMS returning JSON describing each block type, or a modal service that opens any component. You will not write a 40-case `@switch`. You need to tell Angular at runtime: \"render this class here\".",
      ),
      table(
        [t('الطريقة', 'Approach'), t('مناسبة لـ', 'Good for'), t('ملاحظات', 'Notes')],
        ['`@switch` / `@if`', t('عدد صغير ومعروف', 'Small, known set'), t('أبسط وtype-safe', 'Simplest and type-safe')],
        ['`NgComponentOutlet`', t('declarative في الـ template', 'Declarative in template'), t('inputs بـ object', 'Inputs via an object')],
        ['`ViewContainerRef.createComponent`', t('تحكم كامل من الكود (modals، toasts)', 'Full programmatic control (modals, toasts)'), t('`setInput`، outputs، destroy', '`setInput`, outputs, destroy')],
        ['`createComponent()` + `ApplicationRef`', t('component برّه أي view (body portal)', 'Component outside any view (body portal)'), t('لازم `attachView` و `detachView`', 'Needs `attachView`/`detachView`')],
      ),
    ]),
    sec('outlet', t('`NgComponentOutlet` في الـ template', '`NgComponentOutlet` in the template'), [
      code('typescript', `
        import { NgComponentOutlet } from '@angular/common';

        const WIDGETS: Record<string, () => Promise<Type<unknown>>> = {
          chart: () => import('./widgets/chart.widget').then(m => m.ChartWidget),
          kpi:   () => import('./widgets/kpi.widget').then(m => m.KpiWidget),
          table: () => import('./widgets/table.widget').then(m => m.TableWidget),
        };

        @Component({
          selector: 'app-dashboard',
          imports: [NgComponentOutlet],
          template: \`
            @for (w of resolved(); track w.id) {
              <section class="card">
                <ng-container *ngComponentOutlet="w.cmp; inputs: w.inputs" />
              </section>
            }
          \`,
        })
        export class Dashboard {
          config = input.required<{ id: string; type: string; inputs: Record<string, unknown> }[]>();
          resolved = signal<{ id: string; cmp: Type<unknown>; inputs: Record<string, unknown> }[]>([]);

          constructor() {
            effect(async () => {
              const cfg = this.config();
              const items = await Promise.all(cfg.map(async c => ({ ...c, cmp: await WIDGETS[c.type]() })));
              this.resolved.set(items);
            });
          }
        }
      `, {
        notes: [
          [4, '`import()` بيخلي كل widget في chunk منفصل — مش هيتحمل غير لو ظهر.', '`import()` puts each widget in its own chunk — loaded only when shown.'],
          [15, '`inputs` بيتطابق مع الـ `input()` في الـ widget، ولما الـ object يتغير القيم بتتحدث.', '`inputs` maps to the widget\'s `input()`s and updates when the object changes.'],
        ],
      }),
      version(
        "`inputs` في `NgComponentOutlet` موجود من Angular 16.2. قبلها كان لازم custom injector. و `ComponentFactoryResolver` deprecated — مش محتاجه خالص.",
        "`inputs` on `NgComponentOutlet` exists since Angular 16.2. Before that you needed a custom injector. `ComponentFactoryResolver` is deprecated — you never need it.",
      ),
    ]),
    sec('vcr', t('`ViewContainerRef.createComponent`: modal service', '`ViewContainerRef.createComponent`: a modal service'), [
      code('typescript', `
        @Component({
          selector: 'app-root',
          template: \`<router-outlet /><ng-container #modalHost />\`,
        })
        export class App {
          private host = viewChild.required('modalHost', { read: ViewContainerRef });
          private modals = inject(ModalService);
          constructor() { afterNextRender(() => this.modals.register(this.host())); }
        }

        @Injectable({ providedIn: 'root' })
        export class ModalService {
          private vcr?: ViewContainerRef;
          register(vcr: ViewContainerRef) { this.vcr = vcr; }

          open<T extends { closed: OutputEmitterRef<R> }, R>(cmp: Type<T>, inputs: Record<string, unknown> = {}): Promise<R> {
            const ref = this.vcr!.createComponent(cmp);
            for (const [k, v] of Object.entries(inputs)) ref.setInput(k, v);
            return new Promise<R>(resolve => {
              const sub = ref.instance.closed.subscribe(result => {
                sub.unsubscribe();
                ref.destroy();
                resolve(result);
              });
            });
          }
        }

        // const ok = await modals.open(ConfirmDialog, { message: 'Delete invoice?' });
      `, {
        notes: [
          [6, '`read: ViewContainerRef` بيقول لـ `viewChild` يرجع الـ container مش الـ ElementRef.', '`read: ViewContainerRef` tells `viewChild` to return the container instead of the ElementRef.'],
          [18, '`setInput` بيشتغل مع signal inputs وبيعلّم الـ component إنه محتاج check (حتى مع OnPush).', '`setInput` works with signal inputs and marks the component for check (even with OnPush).'],
          [22, 'لازم `destroy()` — وإلا الـ component وكل subscriptions بتاعته هتفضل عايشة.', '`destroy()` is mandatory — otherwise the component and its subscriptions live on.'],
        ],
      }),
      diagram(`
        sequenceDiagram
          participant P as Page
          participant S as ModalService
          participant V as ViewContainerRef
          participant D as ConfirmDialog
          P->>S: open(ConfirmDialog, inputs)
          S->>V: createComponent()
          V-->>S: ComponentRef
          S->>D: setInput(message)
          D-->>S: closed.emit(true)
          S->>V: ref.destroy()
          S-->>P: Promise resolves true
      `),
      tip(
        "في المشاريع الحقيقية غالبًا هتستخدم `Dialog` من Angular CDK (`@angular/cdk/dialog`) — بيعمل نفس الفكرة ومعاه focus trap و a11y و overlay positioning جاهزين.",
        "In real projects you will usually use the CDK `Dialog` (`@angular/cdk/dialog`) — same idea plus focus trapping, a11y and overlay positioning out of the box.",
      ),
    ]),
    sec('projection', t('Content Projection: `ng-content` بكذا slot', 'Content projection: multi-slot `ng-content`'), [
      p(
        "الـ content projection زي الـ `children` في React: الأب بيحط محتوى جوه tag الـ component، والـ component بيقرر يحطه فين. بالـ `select` تقدر تعمل كذا slot.",
        "Content projection is like `children` in React: the parent places content inside the component tag and the component decides where it goes. With `select` you get multiple slots.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-card',
          template: \`
            <header><ng-content select="[card-title]" /></header>
            <div class="body"><ng-content /></div>
            <footer><ng-content select="app-card-actions">
              <button (click)="dismiss.emit()">Close</button>
            </ng-content></footer>
          \`,
        })
        export class Card { dismiss = output(); }

        // <app-card>
        //   <h2 card-title>Invoice #42</h2>
        //   <p>Total: 1,250 EGP</p>
        //   <app-card-actions><button>Pay</button></app-card-actions>
        // </app-card>
      `, {
        notes: [
          [4, '`select` بياخد CSS selector: attribute أو tag أو class.', '`select` takes a CSS selector: attribute, tag or class.'],
          [5, 'الـ `ng-content` من غير select بياخد أي حاجة مش متطابقة.', 'An `ng-content` without select catches everything unmatched.'],
          [7, 'Fallback content جوه `ng-content` بيظهر لو مفيش حاجة اتعملها project.', 'Fallback content inside `ng-content` shows when nothing is projected.'],
        ],
      }),
      version("الـ fallback content جوه `ng-content` موجود من Angular 18.", "Fallback content inside `ng-content` is available since Angular 18."),
      warn(
        "`ng-content` **مش** بيعمل render مشروط. المحتوى بيتعمل له instantiate دايمًا (حتى لو جوه `@if` في الـ child) لأن الأب هو اللي بيملكه. لو محتاج lazy أو تكرار، استخدم `ng-template` + `ngTemplateOutlet`.",
        "`ng-content` does **not** render lazily. Projected content is always instantiated (even inside a child `@if`) because the parent owns it. For lazy or repeated rendering use `ng-template` + `ngTemplateOutlet`.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-list',
          imports: [NgTemplateOutlet],
          template: \`
            @for (item of items(); track $index) {
              <ng-container *ngTemplateOutlet="row() ?? defaultRow; context: { $implicit: item, index: $index }" />
            } @empty { <p>No items</p> }
            <ng-template #defaultRow let-item>{{ item | json }}</ng-template>
          \`,
        })
        export class List<T> {
          items = input.required<T[]>();
          row = contentChild<TemplateRef<{ $implicit: T; index: number }>>(TemplateRef);
        }

        // <app-list [items]="users()">
        //   <ng-template let-u let-i="index">{{ i + 1 }}. {{ u.name }}</ng-template>
        // </app-list>
      `, {
        notes: [
          [6, 'الـ `context` بيبعت بيانات للـ template؛ `$implicit` هو اللي بيتربط بـ `let-x` من غير اسم.', '`context` passes data to the template; `$implicit` binds to an unnamed `let-x`.'],
          [13, '`contentChild` (signal query) بيجيب الـ template اللي الأب حطه.', '`contentChild` (signal query) grabs the template the parent supplied.'],
        ],
      }),
    ]),
    sec('encapsulation', t('View Encapsulation', 'View encapsulation'), [
      p(
        "افتراضيًا Angular بيعمل **Emulated** encapsulation: بيضيف attributes زي `_ngcontent-abc` لكل element وبيعدّل الـ CSS selectors عشان الـ styles ما تطلعش برّه الـ component.",
        "By default Angular uses **Emulated** encapsulation: it adds attributes like `_ngcontent-abc` to each element and rewrites CSS selectors so styles do not leak out of the component.",
      ),
      table(
        ['Mode', t('بيعمل إيه', 'What it does'), t('إمتى', 'When')],
        ['`Emulated` (default)', t('scoped عن طريق attributes', 'Scoped via attributes'), t('تقريبًا دايمًا', 'Almost always')],
        ['`ShadowDom`', t('Shadow DOM حقيقي، عزل كامل', 'Real Shadow DOM, full isolation'), t('Web components / Angular Elements', 'Web components / Angular Elements')],
        ['`None`', t('الـ CSS global', 'CSS is global'), t('theme files أو override لمكتبة خارجية — بحذر', 'Theme files or third-party overrides — carefully')],
      ),
      code('scss', `
        :host { display: block; padding: 1rem; }
        :host(.compact) { padding: .25rem; }
        :host-context([dir='rtl']) .icon { transform: scaleX(-1); }
        /* styling projected/child content: prefer CSS custom properties */
        :host { --card-accent: var(--brand-500); }
      `, {
        notes: [
          [1, '`:host` بيستهدف الـ element بتاع الـ component نفسه. الـ components افتراضيًا `display: inline`.', '`:host` targets the component element itself; components default to `display: inline`.'],
          [3, '`:host-context` بيبص على الأجداد — مفيد للـ RTL أو الـ themes.', '`:host-context` checks ancestors — handy for RTL or themes.'],
          [5, 'CSS variables بتعدّي حدود الـ encapsulation بشكل نظيف.', 'CSS variables cross encapsulation boundaries cleanly.'],
        ],
      }),
      mistake(
        "استخدام `::ng-deep` عشان تعدّل child component. هو deprecated (من غير بديل رسمي لحد دلوقتي) وبيخلي الـ CSS يتسرب. الأحسن: CSS custom properties أو inputs للـ variants.",
        "Using `::ng-deep` to restyle a child component. It is deprecated (still without an official replacement) and leaks styles. Prefer CSS custom properties or variant inputs.",
      ),
    ]),
    sec('best', t('أفضل ممارسات', 'Best practices'), [
      ul(
        ["ابدأ بـ `@switch` لو الأنواع قليلة — الـ dynamic components بتضيع الـ template type-checking.", "Start with `@switch` when types are few — dynamic components lose template type-checking."],
        ["دايمًا `destroy()` اللي عملته بـ `createComponent`، أو اربطه بـ `DestroyRef` بتاع الـ host.", "Always `destroy()` what you created with `createComponent`, or tie it to the host's `DestroyRef`."],
        ["اعمل registry فيه `import()` لكل نوع عشان الـ bundle الأساسي يفضل صغير.", "Keep a registry of `import()` loaders per type so the main bundle stays small."],
        ["للـ layouts المرنة: `ng-content` للمحتوى الثابت، `ngTemplateOutlet` للمحتوى اللي بيتكرر أو محتاج context.", "For flexible layouts: `ng-content` for static content, `ngTemplateOutlet` for repeated content or content needing context."],
      ),
      best(
        "لو بتبني component library، خلي الـ API بتاعه slots + CSS variables + inputs للـ variants، بدل ما المستخدمين يعدّلوا الـ internals بـ `::ng-deep`.",
        "When building a component library, expose slots + CSS variables + variant inputs so consumers never need `::ng-deep` into internals.",
      ),
      info(
        "`@defer` (شوف [[angular-control-flow]]) بيحل جزء كبير من حالات الـ lazy component من غير أي كود ديناميكي لو الـ component معروف.",
        "`@defer` (see [[angular-control-flow]]) covers many lazy-component cases with no dynamic code when the component type is known.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه الطريقة الصح لتمرير input لـ component اتعمل بـ `createComponent`؟', 'What is the right way to pass an input to a component created with `createComponent`?'),
      options: ['`ref.setInput(\'name\', value)`', '`ref.instance.name = value`', '`ComponentFactoryResolver`'],
      answer: 0,
      explanation: t('`setInput` بيشتغل مع signal inputs وبيعلم الـ OnPush component للـ check.', '`setInput` works with signal inputs and marks OnPush components for check.'),
      difficulty: 'intermediate',
    },
    {
      q: t('حطيت `<app-heavy>` كـ projected content جوه child بيعرضه جوه `@if (false)`. هل `app-heavy` اتعمله instantiate؟', 'You project `<app-heavy>` into a child that shows it inside `@if (false)`. Is `app-heavy` instantiated?'),
      options: [t('أيوه، الأب بيملكه', 'Yes, the parent owns it'), t('لأ', 'No'), t('بس في الـ SSR', 'Only in SSR')],
      answer: 0,
      explanation: t('الـ projected content بيتعمل في view الأب. للـ lazy استخدم `ng-template`.', 'Projected content is created in the parent view. Use `ng-template` for laziness.'),
      difficulty: 'advanced',
    },
    {
      q: t('أي encapsulation بيستخدم Shadow DOM حقيقي؟', 'Which encapsulation uses real Shadow DOM?'),
      options: ['`Emulated`', '`ShadowDom`', '`None`'],
      answer: 1,
      explanation: t('`ShadowDom` بيستخدم الـ native Shadow DOM API.', '`ShadowDom` uses the native Shadow DOM API.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Toast service ديناميكي', 'A dynamic toast service'),
      difficulty: 'advanced',
      requirements: [
        t('`ToastService.show(message, type)` يعمل `ToastComponent` في container ثابت', '`ToastService.show(message, type)` creates a `ToastComponent` in a fixed container'),
        t('الـ toast يختفي لوحده بعد 3 ثواني ويتعمله destroy', 'The toast auto-dismisses after 3 seconds and is destroyed'),
        t('أقصى 3 toasts ظاهرين؛ الأقدم يتشال', 'At most 3 toasts visible; the oldest is removed'),
      ],
      hints: [t('احفظ الـ `ComponentRef`s في array', 'Keep the `ComponentRef`s in an array')],
      solution: {
        lang: 'typescript',
        code: `@Injectable({ providedIn: 'root' })
export class ToastService {
  private vcr?: ViewContainerRef;
  private refs: ComponentRef<ToastComponent>[] = [];
  register(vcr: ViewContainerRef) { this.vcr = vcr; }

  show(message: string, type: 'success' | 'error' = 'success') {
    if (!this.vcr) return;
    if (this.refs.length >= 3) this.remove(this.refs[0]);
    const ref = this.vcr.createComponent(ToastComponent);
    ref.setInput('message', message);
    ref.setInput('type', type);
    this.refs.push(ref);
    const timer = setTimeout(() => this.remove(ref), 3000);
    ref.onDestroy(() => clearTimeout(timer));
  }

  private remove(ref: ComponentRef<ToastComponent>) {
    this.refs = this.refs.filter(r => r !== ref);
    ref.destroy();
  }
}`,
      },
      explanation: t(
        'الـ `onDestroy` بيمسح الـ timer لو الـ toast اتشال بدري، والـ array بتطبق الحد الأقصى. `setInput` يضمن تحديث الـ view.',
        '`onDestroy` clears the timer if the toast is removed early, and the array enforces the cap. `setInput` guarantees the view updates.',
      ),
    },
  ],
  interview: [
    {
      q: t('إزاي تعمل render لـ component ديناميكي في Angular الحديث؟', 'How do you render a dynamic component in modern Angular?'),
      a: t(
        "declaratively بـ `*ngComponentOutlet` مع `inputs`، أو programmatically بـ `ViewContainerRef.createComponent(Type)` + `setInput` + الاشتراك في الـ outputs + `destroy`. الـ class بيتجاب lazy بـ `import()`. ومش محتاج `entryComponents` ولا `ComponentFactoryResolver` من Ivy.",
        "Declaratively with `*ngComponentOutlet` and `inputs`, or programmatically with `ViewContainerRef.createComponent(Type)` + `setInput` + subscribing to outputs + `destroy`. The class is lazy-loaded via `import()`. Since Ivy you need neither `entryComponents` nor `ComponentFactoryResolver`.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('`ng-content` ولا `ngTemplateOutlet`؟', '`ng-content` or `ngTemplateOutlet`?'),
      a: t(
        "`ng-content` لمحتوى ثابت بيتعرض مرة واحدة، والأب بيملكه وبيتعمل دايمًا. `ngTemplateOutlet` لما المحتوى محتاج يتكرر (rows)، ياخد context من الـ child، أو يبقى lazy.",
        "`ng-content` for static content rendered once; the parent owns it and always instantiates it. `ngTemplateOutlet` when content repeats (rows), needs context from the child, or must be lazy.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['angular-custom-directives-pipes', 'angular-control-flow', 'angular-performance', 'angular-component-communication'],
  realWorld: [
    t('Dashboards قابلة للتخصيص بتحمّل widgets حسب إعدادات المستخدم.', 'Customizable dashboards loading widgets from user settings.'),
    t('CMS headless بيرجع blocks وكل block بيتعمله map لـ component.', 'Headless CMS pages mapping each returned block to a component.'),
    t('Modal و toast services في أي تطبيق enterprise.', 'Modal and toast services in every enterprise app.'),
  ],
};

export default lesson;
