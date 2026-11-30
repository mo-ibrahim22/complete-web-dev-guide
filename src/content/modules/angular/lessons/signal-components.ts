import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-signal-components',
  title: t('Signal Inputs و model() و output() و Signal Queries', 'Signal Inputs, model(), output() and Signal Queries'),
  summary: t(
    'الـ component API الحديث بالكامل: `input()` بالـ transform والـ alias، `model()` للـ two-way binding، `output()`، و`viewChild()`/`contentChild()` كـ signals.',
    'The complete modern component API: `input()` with transforms and aliases, `model()` for two-way binding, `output()`, and `viewChild()`/`contentChild()` as signals.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('Angular الحديث', 'Modern Angular'),
  prerequisites: ['angular-signals', 'angular-component-communication'],
  objectives: [
    t('تستخدم `input()` و `input.required()` مع `transform` و `alias`', 'Use `input()` and `input.required()` with `transform` and `alias`'),
    t('تشتق state من inputs بـ `computed` بدل `ngOnChanges`', 'Derive state from inputs with `computed` instead of `ngOnChanges`'),
    t('تبني custom form control بسيط بـ `model()`', 'Build a simple custom control with `model()`'),
    t('تستخدم `output()` و `outputFromObservable()`', 'Use `output()` and `outputFromObservable()`'),
    t('تستخدم signal queries وتعرف ميزتها على الـ decorators', 'Use signal queries and know their advantages over decorators'),
  ],
  sections: [
    sec('inputs', t('input(): الـ inputs كـ signals', 'input(): inputs as signals'), [
      p(
        "الـ `input()` بيرجع `InputSignal` read-only. الأب بيعمل bind عادي بـ `[price]=\"...\"`، والـ component بيقرا `price()`. الميزة الكبيرة: تقدر تعمل `computed` و `effect` عليه مباشرة، فمش محتاج `ngOnChanges` خالص، وبيشتغل طبيعي مع OnPush و zoneless.",
        "`input()` returns a read-only `InputSignal`. The parent binds as usual with `[price]=\"...\"` and the component reads `price()`. The big win: you can build `computed` and `effect` on it directly, so `ngOnChanges` is no longer needed, and it works naturally with OnPush and zoneless.",
      ),
      code('typescript', `
        import { Component, computed, input, numberAttribute, booleanAttribute } from '@angular/core';

        @Component({
          selector: 'app-price',
          template: \`
            <span [class.sale]="onSale()">{{ final() | currency: currency() }}</span>
            @if (onSale()) { <s>{{ amount() | currency: currency() }}</s> }
          \`,
          imports: [CurrencyPipe],
        })
        export class Price {
          readonly amount = input.required<number>();
          readonly discount = input(0, { transform: numberAttribute });
          readonly currency = input('EGP');
          readonly compact = input(false, { transform: booleanAttribute });
          readonly label = input<string | undefined>(undefined, { alias: 'aria-label' });

          protected readonly final = computed(() => this.amount() * (1 - this.discount() / 100));
          protected readonly onSale = computed(() => this.discount() > 0);
        }
      `, {
        notes: [
          [12, 'required: الأب لازم يدي قيمة وإلا compile error (`NG8008`).', 'Required: the parent must provide a value or compilation fails (`NG8008`).'],
          [13, '`numberAttribute` بيحول `discount=\"15\"` (string) لـ 15.', '`numberAttribute` converts `discount=\"15\"` (a string) to 15.'],
          [16, '`alias` = اسم مختلف من برا. استخدمه بحرص.', '`alias` = a different public name. Use sparingly.'],
          [18, 'بديل `ngOnChanges`: بيتحسب تاني لما `amount` أو `discount` يتغيروا بس.', 'Replaces `ngOnChanges`: recomputes only when `amount` or `discount` change.'],
        ],
      }),
      code('html', `<app-price [amount]="product.price" discount="15" compact />`),
      table(
        ['', '@Input()', 'input()'],
        [t('القراءة', 'Reading'), 'this.price', 'this.price()'],
        [t('مشتق', 'Derived'), t('`ngOnChanges` أو setter', '`ngOnChanges` or a setter'), 'computed()'],
        [t('required', 'Required'), '{ required: true } + !', 'input.required<T>()'],
        [t('الكتابة من الابن', 'Child writes'), t('ممكن (غلط)', 'Possible (bad)'), t('ممنوع — read-only', 'Impossible — read-only')],
        ['OnPush / zoneless', t('شغال', 'Works'), t('مثالي — fine-grained', 'Ideal — fine-grained')],
      ),
      mistake(
        "تحاول تعمل `this.amount.set(10)` — مش هينفع، الـ input read-only. لو محتاج قيمة محلية بتبدأ من input وتتعدل، استخدم `linkedSignal(() => this.amount())`.",
        "Trying `this.amount.set(10)` — not possible, inputs are read-only. If you need a local value seeded from an input and editable, use `linkedSignal(() => this.amount())`.",
      ),
      warn(
        "الـ required input مش متاح في الـ constructor أو field initializers — لو قريته هناك هيرمي `NG0950`. اقراه جوه `computed`/`effect`/template أو بعد `ngOnInit`.",
        "A required input is not available in the constructor or field initializers — reading it there throws `NG0950`. Read it inside `computed`/`effect`/the template or after `ngOnInit`.",
      ),
    ]),
    sec('model', t('model(): two-way binding بالـ signals', 'model(): two-way binding with signals'), [
      p(
        "الـ `model()` هو input **writable**. الـ component يقدر يعمل `set`، وده بيعمل emit لـ output اسمه `<name>Change` أوتوماتيك. فالأب يقدر يستخدم الـ banana-in-a-box `[(value)]` ويربطه بـ signal أو property.",
        "`model()` is a **writable** input. The component can `set` it, which automatically emits an output named `<name>Change`. The parent can then use banana-in-a-box `[(value)]` bound to a signal or plain property.",
      ),
      code('typescript', `
        import { Component, model, input } from '@angular/core';

        @Component({
          selector: 'app-qty-stepper',
          template: \`
            <button (click)="dec()" [disabled]="value() <= min()">−</button>
            <span>{{ value() }}</span>
            <button (click)="inc()" [disabled]="value() >= max()">+</button>
          \`,
        })
        export class QtyStepper {
          readonly value = model(1);
          readonly min = input(1);
          readonly max = input(10);

          inc() { this.value.update((v) => Math.min(v + 1, this.max())); }
          dec() { this.value.update((v) => Math.max(v - 1, this.min())); }
        }
      `, {
        notes: [
          [12, '`ModelSignal<number>` — بيتقري ويتكتب.', '`ModelSignal<number>` — readable and writable.'],
          [16, 'الـ update بيحدث القيمة محليًا ويبعت `valueChange` للأب.', 'The update changes the value locally and emits `valueChange` to the parent.'],
        ],
      }),
      code('typescript', `
        @Component({
          imports: [QtyStepper],
          template: \`
            <app-qty-stepper [(value)]="qty" [max]="stock()" />
            <p>Total: {{ qty() * price }}</p>
          \`,
        })
        export class CartLine {
          protected readonly qty = signal(1);
          protected readonly stock = signal(5);
          protected readonly price = 250;
        }
      `, {
        notes: [[4, 'لما تمرر signal لـ `[( )]`، Angular بيعمل `set` عليه مباشرة.', 'When you pass a signal to `[( )]`, Angular calls `set` on it directly.']],
      }),
      diagram(
        t(
          `
          sequenceDiagram
            participant P as "الأب: qty signal"
            participant C as "QtyStepper: value model"
            P->>C: "[value] = 1"
            Note over C: "المستخدم ضغط +"
            C->>C: "value.update -> 2"
            C->>P: "(valueChange) 2"
            P->>P: "qty.set(2)"
          `,
          `
          sequenceDiagram
            participant P as "Parent: qty signal"
            participant C as "QtyStepper: value model"
            P->>C: "[value] = 1"
            Note over C: "User clicks +"
            C->>C: "value.update -> 2"
            C->>P: "(valueChange) 2"
            P->>P: "qty.set(2)"
          `,
        ),
      ),
      tip(
        "لو محتاج component يشتغل مع Angular Forms (`formControlName`، validators) لازم `ControlValueAccessor`. `model()` أبسط ومناسب للـ components اللي بتتربط بـ signals. وفي Angular 21 الـ Signal Forms بتعتمد على `model()` مباشرة.",
        "To integrate with Angular Forms (`formControlName`, validators) you still need `ControlValueAccessor`. `model()` is simpler and suits components bound to signals. Angular 21's Signal Forms build directly on `model()`.",
      ),
    ]),
    sec('outputs', t('output() و outputFromObservable', 'output() and outputFromObservable'), [
      code('typescript', `
        import { Component, output } from '@angular/core';
        import { outputFromObservable, outputToObservable } from '@angular/core/rxjs-interop';
        import { Subject, debounceTime, map } from 'rxjs';

        @Component({
          selector: 'app-search-box',
          template: \`<input (input)="typed$.next($any($event.target).value)" placeholder="Search..." />\`,
        })
        export class SearchBox {
          protected readonly typed$ = new Subject<string>();
          readonly search = outputFromObservable(this.typed$.pipe(debounceTime(300), map((s) => s.trim())));
          readonly cleared = output<void>();
        }

        // consuming an output programmatically (e.g., from a dynamically created component)
        // const ref = viewContainer.createComponent(SearchBox);
        // ref.instance.cleared.subscribe(() => ...);
        // outputToObservable(ref.instance.search).pipe(...)
      `, {
        notes: [
          [11, 'Observable بقى output — الـ subscription بيتقفل مع destroy.', 'An Observable becomes an output — its subscription closes on destroy.'],
          [12, '`output<void>()` لـ event من غير payload: `cleared.emit()`.', '`output<void>()` for a payload-less event: `cleared.emit()`.'],
        ],
      }),
      info(
        "الـ `output()` مش signal — هو `OutputEmitterRef`. الاسم بس متسق مع `input()`. وممكن تعمل `subscribe` عليه برمجيًا والـ subscription بيتقفل أوتوماتيك لما الـ component يتعمله destroy.",
        "`output()` is not a signal — it is an `OutputEmitterRef`; the name is just consistent with `input()`. You can `subscribe` to it programmatically, and the subscription closes automatically when the component is destroyed.",
      ),
    ]),
    sec('queries', t('Signal queries: viewChild و contentChildren', 'Signal queries: viewChild and contentChildren'), [
      code('typescript', `
        import { Component, ElementRef, afterNextRender, contentChildren, viewChild, computed, signal } from '@angular/core';

        @Component({ selector: 'app-tab', template: \`@if (active()) { <ng-content /> }\` })
        export class Tab {
          readonly label = input.required<string>();
          readonly active = signal(false);
        }

        @Component({
          selector: 'app-tabs',
          template: \`
            <nav>
              @for (tab of tabs(); track tab; let i = $index) {
                <button (click)="select(i)" [class.active]="tab.active()">{{ tab.label() }}</button>
              }
            </nav>
            <ng-content />
            <input #search [hidden]="tabs().length < 5" />
          \`,
        })
        export class Tabs {
          readonly tabs = contentChildren(Tab);
          private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');
          readonly count = computed(() => this.tabs().length);

          constructor() {
            afterNextRender(() => this.select(0));
          }
          select(i: number) { this.tabs().forEach((t, idx) => t.active.set(idx === i)); }
        }
      `, {
        notes: [
          [23, '`contentChildren` بيرجع `Signal<readonly Tab[]>` — بيتحدث لو tab اتضاف أو اتشال بـ `@if`.', '`contentChildren` returns `Signal<readonly Tab[]>` — it updates when a tab is added or removed via `@if`.'],
          [24, 'الـ `viewChild` الـ optional بيرجع `Signal<T | undefined>`.', 'An optional `viewChild` is `Signal<T | undefined>`.'],
          [25, 'تقدر تعمل computed على الـ query مباشرة.', 'You can build computeds directly on queries.'],
          [28, 'بعد أول render الـ query جاهز.', 'After the first render the query is ready.'],
        ],
      }),
      table(
        [t('Decorator', 'Decorator'), t('Signal', 'Signal'), t('النوع', 'Type')],
        ['@ViewChild', 'viewChild() / viewChild.required()', 'Signal<T | undefined> / Signal<T>'],
        ['@ViewChildren', 'viewChildren()', 'Signal<readonly T[]>'],
        ['@ContentChild', 'contentChild()', 'Signal<T | undefined>'],
        ['@ContentChildren', 'contentChildren()', 'Signal<readonly T[]>'],
      ),
      ul(
        ["مفيش `static: true/false` — الـ signal بيتحدث لوحده.", "No `static: true/false` — the signal updates itself."],
        ["مفيش `QueryList.changes` Observable — اعمل `computed` أو `effect`.", "No `QueryList.changes` Observable — use `computed` or `effect`."],
        ["`read` option لسه موجود: `viewChild('x', { read: ViewContainerRef })`.", "The `read` option remains: `viewChild('x', { read: ViewContainerRef })`."],
      ),
    ]),
    sec('migration', t('Migration وأفضل ممارسات', 'Migration and best practices'), [
      version(
        "signal inputs و queries و `model()` و `output()` كلهم stable في Angular 19/20. الـ CLI فيه migrations: `ng g @angular/core:signal-input-migration`، `ng g @angular/core:signal-queries-migration`، `ng g @angular/core:output-migration`.",
        "Signal inputs, queries, `model()` and `output()` are all stable in Angular 19/20. The CLI ships migrations: `ng g @angular/core:signal-input-migration`, `ng g @angular/core:signal-queries-migration`, `ng g @angular/core:output-migration`.",
      ),
      best(
        "استخدم `input.required` لأي حاجة الـ component مايشتغلش من غيرها — الـ compiler هيمسك الغلطة بدل ما تلاقي `undefined` في الـ production.",
        "Use `input.required` for anything the component cannot work without — the compiler catches the omission instead of you finding `undefined` in production.",
      ),
      best(
        "استخدم `model()` للـ UI controls البسيطة (toggle، stepper، rating)، و `input()` + `output()` لما الأب لازم يقرر يقبل التغيير ولا لأ (validation، confirmation).",
        "Use `model()` for simple UI controls (toggle, stepper, rating), and `input()` + `output()` when the parent must decide whether to accept a change (validation, confirmation).",
      ),
      mistake(
        "إنك تعمل `effect` يعمل copy من input لـ signal محلي. استخدم `linkedSignal` أو `computed` مباشرة.",
        "Writing an `effect` that copies an input into a local signal. Use `linkedSignal` or `computed` directly.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`readonly value = model(0)` — الأب يربطه إزاي في two-way؟', '`readonly value = model(0)` — how does the parent bind it two-way?'),
      options: [t('`[(value)]=\"x\"`', '`[(value)]=\"x\"`'), t('`[value]=\"x\"` بس', 'Only `[value]=\"x\"`'), t('`(value)=\"x\"`', '`(value)=\"x\"`')],
      answer: 0,
      explanation: t('`model` بيعمل input + output اسمه `valueChange`.', '`model` creates an input plus a `valueChange` output.'),
      difficulty: 'beginner',
    },
    {
      q: t('إيه بديل `ngOnChanges` لحساب قيمة من input signal؟', 'What replaces `ngOnChanges` for deriving a value from a signal input?'),
      options: [t('`computed()`', '`computed()`'), t('`ngDoCheck`', '`ngDoCheck`'), t('`setTimeout`', '`setTimeout`')],
      answer: 0,
      explanation: t('reactive و memoized.', 'Reactive and memoized.'),
      difficulty: 'beginner',
    },
    {
      q: t('`contentChildren(Tab)` بيرجع إيه؟', 'What does `contentChildren(Tab)` return?'),
      options: [t('`QueryList<Tab>`', '`QueryList<Tab>`'), t('`Signal<readonly Tab[]>`', '`Signal<readonly Tab[]>`'), t('`Observable<Tab[]>`', '`Observable<Tab[]>`')],
      answer: 1,
      explanation: t('الـ signal queries بترجع signals.', 'Signal queries return signals.'),
      difficulty: 'intermediate',
    },
    {
      q: t('قريت `input.required` في field initializer. إيه اللي يحصل؟', 'You read an `input.required` in a field initializer. What happens?'),
      options: [t('بيرجع undefined', 'Returns undefined'), t('بيرمي error NG0950', 'Throws error NG0950'), t('شغال عادي', 'Works fine')],
      answer: 1,
      explanation: t('القيمة لسه ماتحطتش. اقراه في computed.', 'The value is not set yet. Read it in a computed.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Toggle switch بـ model()', 'A toggle switch with model()'),
      difficulty: 'beginner',
      requirements: [
        t('`checked = model(false)` و `disabled` input بـ `booleanAttribute`', '`checked = model(false)` and a `disabled` input with `booleanAttribute`'),
        t('الضغط بيقلب القيمة لو مش disabled', 'Clicking flips the value unless disabled'),
        t('`role=\"switch\"` و `aria-checked` للـ accessibility', '`role=\"switch\"` and `aria-checked` for accessibility'),
      ],
      solution: {
        lang: 'typescript',
        code: `import { Component, booleanAttribute, input, model } from '@angular/core';

@Component({
  selector: 'app-toggle',
  template: \`
    <button type="button" role="switch"
      [attr.aria-checked]="checked()"
      [disabled]="disabled()"
      (click)="checked.set(!checked())">
      <span class="knob" [class.on]="checked()"></span>
    </button>
  \`,
})
export class Toggle {
  readonly checked = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
}

// usage: <app-toggle [(checked)]="notificationsOn" />`,
      },
      explanation: t('`model` بيخلي الـ component يعدل القيمة ويبلغ الأب في خطوة واحدة.', '`model` lets the component change the value and notify the parent in a single step.'),
    },
  ],
  interview: [
    {
      q: t('ليه signal inputs أحسن من `@Input()`؟', 'Why are signal inputs better than `@Input()`?'),
      a: t(
        "read-only (الابن ميقدرش يعدلها بالغلط)، reactive (تعمل computed/effect مباشرة بدل `ngOnChanges`)، type-safe أكتر مع `input.required` (مفيش `!`)، وبتدي Angular معلومات دقيقة عن إيه اتغير فتشتغل مع OnPush و zoneless بكفاءة.",
        "They are read-only (the child cannot mutate them by mistake), reactive (build computed/effect directly instead of `ngOnChanges`), more type-safe with `input.required` (no `!`), and give Angular precise change information so they work efficiently with OnPush and zoneless.",
      ),
      level: 'mid',
      kind: 'concept',
    },
    {
      q: t('امتى تستخدم `model()` وامتى `ControlValueAccessor`؟', 'When do you use `model()` versus `ControlValueAccessor`?'),
      a: t(
        "`model()` لما الـ component بيتربط بـ signal أو property عادي بـ `[( )]`. `ControlValueAccessor` لما لازم يشتغل جوه Reactive أو Template-driven forms (`formControlName`، `ngModel`) مع validators والـ touched/dirty state.",
        "`model()` when the component binds to a signal or plain property via `[( )]`. `ControlValueAccessor` when it must work inside Reactive or Template-driven forms (`formControlName`, `ngModel`) with validators and touched/dirty state.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['angular-signals', 'angular-component-communication', 'angular-reactive-forms', 'angular-change-detection'],
  realWorld: [
    t('Design system components (Button، Toggle، Stepper) بـ `input()` و `model()`.', 'Design-system components (Button, Toggle, Stepper) built with `input()` and `model()`.'),
    t('Tabs و Accordion بيقروا الـ children بـ `contentChildren`.', 'Tabs and Accordion reading children via `contentChildren`.'),
    t('Search box بيعمل debounce ويبعت output من Observable.', 'A search box debouncing and emitting an output from an Observable.'),
  ],
};

export default lesson;
