import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-component-communication',
  title: t('التواصل بين الـ Components: Inputs و Outputs و ViewChild و ContentChild', 'Component Communication: Inputs, Outputs, ViewChild and ContentChild'),
  summary: t(
    'كل الطرق اللي الـ components بتكلم بيها بعض: من الأب للابن، من الابن للأب، عن طريق الـ template ref، الـ queries، الـ content projection، والـ shared service.',
    'Every way components talk to each other: parent to child, child to parent, template refs, queries, content projection and a shared service.',
  ),
  difficulty: 'beginner',
  minutes: 22,
  group: t('الأساسيات', 'Fundamentals'),
  prerequisites: ['angular-components-templates', 'angular-lifecycle-hooks'],
  objectives: [
    t('تبعت داتا من الأب للابن بـ inputs (الـ decorator والـ signal)', 'Send data parent → child with inputs (decorator and signal forms)'),
    t('تبعت events من الابن للأب بـ outputs', 'Send events child → parent with outputs'),
    t('تستخدم `@ViewChild` و `@ContentChild` وتعرف الفرق بين view و content', 'Use `@ViewChild` and `@ContentChild` and know the difference between view and content'),
    t('تعمل content projection بـ `<ng-content>` و `select`', 'Do content projection with `<ng-content>` and `select`'),
    t('تختار الطريقة الصح حسب العلاقة بين الـ components', 'Choose the right technique based on how components are related'),
  ],
  sections: [
    sec('map', t('خريطة طرق التواصل', 'The communication map'), [
      p(
        "الـ UI في Angular شجرة components. الداتا بتنزل لتحت عن طريق **inputs**، والأحداث بتطلع لفوق عن طريق **outputs**. ده اسمه **unidirectional data flow** وهو اللي بيخلي التطبيق predictable: لو قيمة غلط، بتعرف هي جاية منين. لما الـ components مش أب وابن مباشرة (أخوات أو بعيد عن بعض)، بنستخدم **shared service**.",
        "An Angular UI is a tree of components. Data flows down via **inputs** and events bubble up via **outputs**. This **unidirectional data flow** keeps the app predictable: when a value is wrong you know where it came from. When components are not a direct parent/child (siblings or distant), use a **shared service**.",
      ),
      diagram(
        t(
          `
          flowchart TD
            P["ProductsPage - الأب"] -->|"input: product"| C["ProductCard - الابن"]
            C -->|"output: addToCart"| P
            P -.->|"viewChild: يقرا الابن مباشرة"| C
            S[("CartService - مشترك")] --- P
            S --- H["Header - بعيد"]
          `,
          `
          flowchart TD
            P["ProductsPage - parent"] -->|"input: product"| C["ProductCard - child"]
            C -->|"output: addToCart"| P
            P -.->|"viewChild: reads the child directly"| C
            S[("CartService - shared")] --- P
            S --- H["Header - distant"]
          `,
        ),
      ),
      table(
        [t('العلاقة', 'Relationship'), t('الطريقة', 'Technique')],
        [t('أب → ابن', 'Parent → child'), 'input() / @Input'],
        [t('ابن → أب', 'Child → parent'), 'output() / @Output + EventEmitter'],
        [t('two-way بين أب وابن', 'Two-way parent ↔ child'), 'model() / [(x)]'],
        [t('الأب عايز ينادي method في الابن', 'Parent calls a child method'), 'viewChild() / @ViewChild / #ref'],
        [t('component بيستقبل HTML من برا', 'Component receives external HTML'), 'ng-content + contentChild()'],
        [t('أخوات أو بعيد', 'Siblings or distant'), t('Shared service بـ signals', 'Shared service with signals')],
      ),
    ]),
    sec('inputs', t('Inputs: من الأب للابن', 'Inputs: parent to child'), [
      code('typescript', `
        // product-card.ts
        import { Component, Input, booleanAttribute, input } from '@angular/core';

        export interface Product { id: number; name: string; price: number; }

        @Component({
          selector: 'app-product-card',
          template: \`
            <h3>{{ product().name }}</h3>
            <p>{{ product().price | currency: 'EGP' }}</p>
            @if (featured()) { <span class="badge">Featured</span> }
          \`,
          imports: [CurrencyPipe],
        })
        export class ProductCard {
          readonly product = input.required<Product>();
          readonly featured = input(false, { transform: booleanAttribute });

          // classic decorator style (still supported):
          // @Input({ required: true }) product!: Product;
        }
      `, {
        notes: [
          [16, '`input.required` = لو الأب نسيه، compile error. وبتقراه كـ function: `product()`.', '`input.required` = compile error if the parent omits it. Read it as a function: `product()`.'],
          [17, '`booleanAttribute` بيخليك تكتب `<app-product-card featured>` من غير `[featured]="true"`.', '`booleanAttribute` lets you write `<app-product-card featured>` instead of `[featured]="true"`.'],
        ],
      }),
      code('html', `
        <!-- products-page.html -->
        @for (p of products(); track p.id) {
          <app-product-card [product]="p" [featured]="p.price > 5000" />
        }
        <app-product-card [product]="hero" featured />
      `),
      version(
        "الـ signal inputs (`input()`) stable من Angular 17.2/19. هي الأسلوب المفضل للكود الجديد. التفاصيل الكاملة (alias، transform، `model()`) في [[angular-signal-components]].",
        "Signal inputs (`input()`) are stable since Angular 17.2/19 and are the preferred style for new code. Full details (alias, transform, `model()`) in [[angular-signal-components]].",
      ),
      mistake(
        "إن الابن يعدل الـ object اللي جاله من input: `this.product().price = 0`. ده بيعدل الـ object بتاع الأب من وراه ويكسر الـ unidirectional flow. لو عايز تغير، ابعت output والأب هو اللي يغير.",
        "A child mutating an input object: `this.product().price = 0`. That silently mutates the parent's object and breaks unidirectional flow. To change it, emit an output and let the parent update.",
      ),
    ]),
    sec('outputs', t('Outputs: من الابن للأب', 'Outputs: child to parent'), [
      code('typescript', `
        import { Component, input, output } from '@angular/core';

        @Component({
          selector: 'app-product-card',
          template: \`
            <h3>{{ product().name }}</h3>
            <button (click)="add()">Add to cart</button>
            <button (click)="remove.emit(product().id)">Remove</button>
          \`,
        })
        export class ProductCard {
          readonly product = input.required<Product>();
          readonly addToCart = output<{ id: number; qty: number }>();
          readonly remove = output<number>();

          add() { this.addToCart.emit({ id: this.product().id, qty: 1 }); }
        }

        // classic style:
        // @Output() addToCart = new EventEmitter<{ id: number; qty: number }>();
      `, {
        notes: [
          [13, '`output<T>()` (Angular 17.3+) أبسط من `EventEmitter` ومش Observable.', '`output<T>()` (Angular 17.3+) is simpler than `EventEmitter` and is not an Observable.'],
          [16, '`emit` بيبعت الـ payload للأب كـ `$event`.', '`emit` sends the payload to the parent as `$event`.'],
        ],
      }),
      code('html', `
        <app-product-card
          [product]="p"
          (addToCart)="cart.add($event.id, $event.qty)"
          (remove)="onRemove($event)" />
      `, {
        notes: [[3, '`$event` هنا هو الـ object اللي اتبعت في `emit`.', '`$event` here is the object passed to `emit`.']],
      }),
      info(
        "الـ outputs في Angular **مش بتعمل bubble** زي DOM events. الـ event بيوصل للأب المباشر بس. لو الجد محتاجه، يا إما الأب يعيد الـ emit، يا إما تستخدم service.",
        "Angular outputs **do not bubble** like DOM events. The event reaches only the direct parent. If a grandparent needs it, the parent must re-emit or you use a service.",
      ),
    ]),
    sec('viewchild', t('ViewChild: الأب يمسك الابن', 'ViewChild: the parent grabs the child'), [
      p(
        "أحيانًا الأب محتاج ينادي method في الابن: `player.play()`، `form.reset()`، `input.focus()`. هنا بتستخدم template reference variable أو `@ViewChild`/`viewChild()`.",
        "Sometimes the parent must call a child method: `player.play()`, `form.reset()`, `input.focus()`. Use a template reference variable or `@ViewChild`/`viewChild()`.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-checkout',
          imports: [AddressForm],
          template: \`
            <input #promo placeholder="Promo code" />
            <app-address-form #addr />
            <button (click)="addr.reset()">Reset (template ref)</button>
            <button (click)="submit()">Pay</button>
          \`,
        })
        export class Checkout {
          // signal queries (modern)
          private readonly promo = viewChild.required<ElementRef<HTMLInputElement>>('promo');
          private readonly address = viewChild.required(AddressForm);

          // classic equivalent:
          // @ViewChild(AddressForm) address!: AddressForm;

          submit() {
            if (!this.address().valid()) { this.promo().nativeElement.focus(); return; }
          }
        }
      `, {
        notes: [
          [7, 'أبسط طريقة: الـ `#addr` بيشاور على instance الـ component جوه الـ template نفسه.', 'Simplest: `#addr` refers to the component instance within the template itself.'],
          [13, 'query بالـ string = template ref name.', 'Query by string = the template ref name.'],
          [14, 'query بالـ class = أول instance من الـ component ده في الـ view.', 'Query by class = the first instance of that component in the view.'],
        ],
      }),
      warn(
        "الـ `@ViewChild` بيبقى `undefined` في الـ constructor و`ngOnInit` (إلا لو `static: true`). الـ `viewChild()` signal بيحل ده: هو reactive وبيتحدث لما العنصر يظهر أو يختفي جوه `@if`.",
        "`@ViewChild` is `undefined` in the constructor and `ngOnInit` (unless `static: true`). The `viewChild()` signal solves this: it is reactive and updates when the element appears or disappears inside `@if`.",
      ),
      tip(
        "`viewChildren(ProductCard)` بيرجعلك signal فيه كل الـ instances (بدل `@ViewChildren` + `QueryList`).",
        "`viewChildren(ProductCard)` returns a signal with all instances (instead of `@ViewChildren` + `QueryList`).",
      ),
    ]),
    sec('projection', t('Content projection و ContentChild', 'Content projection and ContentChild'), [
      p(
        "الـ **view** = اللي الـ component كتبه في الـ template بتاعه. الـ **content** = الـ HTML اللي الأب حطه **بين tags** الـ component. الـ `<ng-content>` هو المكان اللي الـ content ده بيتعرض فيه — زي `children` في React أو الـ `slot` في Web Components.",
        "The **view** is what a component writes in its own template. The **content** is the HTML the parent places **between the component's tags**. `<ng-content>` is where that content renders — like `children` in React or `slot` in Web Components.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-card',
          template: \`
            <header class="card-header"><ng-content select="[card-title]" /></header>
            <section class="card-body"><ng-content /></section>
            <footer><ng-content select="app-card-actions" /></footer>
          \`,
        })
        export class Card {
          // reads something the PARENT projected into this card
          readonly actions = contentChild(CardActions);
          readonly hasActions = computed(() => !!this.actions());
        }
      `, {
        notes: [
          [4, '`select` بياخد CSS selector: attribute، class، أو tag.', '`select` takes a CSS selector: attribute, class, or tag.'],
          [5, 'الـ `ng-content` من غير select بياخد أي حاجة مش متطابقة مع الباقيين.', 'The `ng-content` without select takes everything not matched by the others.'],
          [12, '`contentChild` = query على الـ content مش الـ view.', '`contentChild` queries content, not view.'],
        ],
      }),
      code('html', `
        <app-card>
          <h2 card-title>Order #1042</h2>
          <p>3 items — total 1,250 EGP</p>
          <app-card-actions><button>Track</button></app-card-actions>
        </app-card>
      `),
      table(
        ['', 'ViewChild', 'ContentChild'],
        [t('بيدور في', 'Searches in'), t('الـ template بتاع الـ component نفسه', 'The component\'s own template'), t('الـ HTML اللي الأب حطه جوه الـ tags', 'HTML the parent placed between the tags')],
        [t('جاهز في', 'Ready in'), 'ngAfterViewInit', 'ngAfterContentInit'],
        [t('مثال', 'Example'), t('canvas في الـ template', 'A canvas in the template'), t('tabs جوه `<app-tabs>`', 'Tabs inside `<app-tabs>`')],
      ),
      info(
        "الـ content projection المتقدم (`ng-template`، `ngTemplateOutlet`، conditional projection) في [[angular-dynamic-components]].",
        "Advanced projection (`ng-template`, `ngTemplateOutlet`, conditional projection) is in [[angular-dynamic-components]].",
      ),
    ]),
    sec('service', t('Shared service: للـ components البعيدة', 'Shared service: for distant components'), [
      p(
        "الـ Header والـ ProductCard مالهمش علاقة أب وابن، بس الاتنين محتاجين الـ cart. بدل ما تعدي الداتا 5 levels (prop drilling)، اعمل service بـ `providedIn: 'root'` فيها signal. أي component يعمل `inject` ويقرا أو يكتب.",
        "The Header and ProductCard are not parent/child but both need the cart. Instead of passing data through 5 levels (prop drilling), create a `providedIn: 'root'` service holding a signal. Any component injects it to read or write.",
      ),
      code('typescript', `
        @Injectable({ providedIn: 'root' })
        export class NotificationsStore {
          private readonly _items = signal<string[]>([]);
          readonly items = this._items.asReadonly();
          readonly unread = computed(() => this._items().length);
          push(msg: string) { this._items.update((l) => [msg, ...l]); }
          clear() { this._items.set([]); }
        }

        // anywhere:
        export class Header { protected readonly notifications = inject(NotificationsStore); }
        export class OrderForm {
          private readonly notifications = inject(NotificationsStore);
          saved() { this.notifications.push('Order saved'); }
        }
      `, {
        notes: [[4, 'read-only للبرا — التعديل بس عن طريق methods واضحة.', 'Read-only externally — changes only via explicit methods.']],
      }),
      best(
        "ابدأ بـ inputs/outputs؛ لو لقيت نفسك بتعدي نفس الـ input أكتر من 2-3 levels من غير ما الـ components اللي في النص تستخدمه، انقله لـ service. وراجع [[angular-state-management]] للحالات الأكبر.",
        "Start with inputs/outputs; if you pass the same input through more than 2–3 levels without the middle components using it, move it to a service. See [[angular-state-management]] for larger cases.",
      ),
      mistake(
        "إنك تستخدم `viewChild` عشان تقرا state من الابن باستمرار بدل output. ده بيعمل coupling قوي — الأب بقى عارف تفاصيل الابن الداخلية.",
        "Using `viewChild` to continuously read child state instead of an output. It creates tight coupling — the parent now knows the child's internals.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('الابن عايز يقول للأب إن المستخدم ضغط \"حذف\". تستخدم إيه؟', 'A child wants to tell its parent the user clicked \"delete\". What do you use?'),
      options: [t('input', 'An input'), t('output', 'An output'), t('contentChild', 'contentChild')],
      answer: 1,
      explanation: t('الـ events بتطلع لفوق بالـ outputs.', 'Events flow up through outputs.'),
      difficulty: 'beginner',
    },
    {
      q: t('`<app-tabs><app-tab /></app-tabs>` — الـ `app-tabs` يوصل للـ tabs بإيه؟', '`<app-tabs><app-tab /></app-tabs>` — how does `app-tabs` reach the tabs?'),
      options: [t('`viewChildren(Tab)`', '`viewChildren(Tab)`'), t('`contentChildren(Tab)`', '`contentChildren(Tab)`'), t('`input()`', '`input()`')],
      answer: 1,
      explanation: t('الـ tabs جاية من الأب بين الـ tags، يعني content.', 'The tabs are provided by the parent between the tags — they are content.'),
      difficulty: 'intermediate',
    },
    {
      q: t('هل الـ Angular output بيعمل bubble للجد؟', 'Does an Angular output bubble to the grandparent?'),
      options: [t('أيوه زي DOM events', 'Yes, like DOM events'), t('لأ، للأب المباشر بس', 'No, only to the direct parent')],
      answer: 1,
      explanation: t('component outputs مش DOM events.', 'Component outputs are not DOM events.'),
      difficulty: 'beginner',
    },
    {
      q: t('`<ng-content select=\"[card-title]\">` هيعرض إيه؟', 'What does `<ng-content select=\"[card-title]\">` render?'),
      options: [
        t('العناصر اللي عليها attribute اسمه `card-title`', 'Elements carrying a `card-title` attribute'),
        t('component اسمه card-title', 'A component named card-title'),
        t('كل الـ content', 'All the content'),
      ],
      answer: 0,
      explanation: t('الـ select عبارة عن CSS selector و `[x]` = attribute selector.', 'select is a CSS selector, and `[x]` is an attribute selector.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Rating stars component', 'A rating stars component'),
      difficulty: 'beginner',
      requirements: [
        t('input `value` (0-5) و input `max` default 5', 'An input `value` (0–5) and input `max` defaulting to 5'),
        t('output `rate` بيبعت رقم النجمة اللي اتضغطت', 'An output `rate` emitting the clicked star number'),
        t('الأب يعرض التقييم ويحدثه', 'The parent displays and updates the rating'),
      ],
      hints: [t('استخدم `computed` عشان تعمل array النجوم.', 'Use `computed` to build the stars array.')],
      expected: t('لما تضغط النجمة الرابعة الأب يستقبل 4 ويعيد الرسم.', 'Clicking the fourth star sends 4 to the parent, which re-renders.'),
      solution: {
        lang: 'typescript',
        code: `import { Component, computed, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-rating',
  template: \`
    @for (s of stars(); track s) {
      <button type="button" (click)="rate.emit(s)" [class.on]="s <= value()">★</button>
    }
  \`,
})
export class Rating {
  readonly value = input(0);
  readonly max = input(5);
  readonly rate = output<number>();
  protected readonly stars = computed(() => Array.from({ length: this.max() }, (_, i) => i + 1));
}

@Component({
  selector: 'app-review',
  imports: [Rating],
  template: \`<app-rating [value]="score()" (rate)="score.set($event)" /> {{ score() }}/5\`,
})
export class Review {
  protected readonly score = signal(3);
}`,
      },
      explanation: t('الابن ما بيعدلش الـ value بنفسه — بيبعت event والأب هو مصدر الحقيقة. ده ممكن يتبسط بـ `model()` لاحقًا.', 'The child never changes value itself — it emits and the parent is the source of truth. Later you can simplify this with `model()`.'),
    },
  ],
  interview: [
    {
      q: t('اشرح الفرق بين ViewChild و ContentChild.', 'Explain the difference between ViewChild and ContentChild.'),
      a: t(
        "`ViewChild` بيدور في الـ template بتاع الـ component نفسه، و `ContentChild` بيدور في الـ content اللي الأب عمله projection بين tags الـ component (عن طريق `ng-content`). الأول جاهز في `ngAfterViewInit` والتاني في `ngAfterContentInit`. مع signal queries (`viewChild()`/`contentChild()`) الاتنين بقوا signals reactive.",
        "`ViewChild` searches the component's own template; `ContentChild` searches content the parent projected between the component's tags (via `ng-content`). The first is ready in `ngAfterViewInit`, the second in `ngAfterContentInit`. With signal queries (`viewChild()`/`contentChild()`) both are reactive signals.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('اتنين components أخوات محتاجين يشاركوا state. هتعمل إيه؟', 'Two sibling components must share state. What do you do?'),
      a: t(
        "اختيارين: (1) ارفع الـ state للأب المشترك (lifting state up) وعديه inputs واستقبل outputs — مناسب لو الأب قريب والـ state بسيط. (2) لو بعيد أو الـ state بيستخدم في أماكن كتير، اعمل service فيها signal (`providedIn: 'root'` أو متقدمة على component مشترك لو عايز scope محدود).",
        "Two options: (1) lift the state to the common parent and pass it down via inputs/outputs — good when the parent is close and the state is simple. (2) If they are far apart or the state is used widely, create a service holding a signal (`providedIn: 'root'`, or provided on a shared ancestor for a narrower scope).",
      ),
      level: 'junior',
      kind: 'scenario',
    },
    {
      q: t('`@Output() x = new EventEmitter()` vs `output()` — إيه الفرق؟', '`@Output() x = new EventEmitter()` vs `output()` — what is the difference?'),
      a: t(
        "`EventEmitter` بيعمل extend لـ RxJS `Subject`، فناس كانت بتعمله subscribe من برا أو تستخدم operators عليه — ده مش الغرض. `output()` (17.3+) API أبسط بـ `emit` و `subscribe` بس، ومتسق مع `input()`/`model()`، وتقدر تحول Observable لـ output بـ `outputFromObservable`.",
        "`EventEmitter` extends RxJS `Subject`, so people subscribed to it externally or piped operators — not its intent. `output()` (17.3+) is a minimal API with just `emit` and `subscribe`, consistent with `input()`/`model()`, and an Observable can become an output via `outputFromObservable`.",
      ),
      level: 'mid',
      kind: 'concept',
    },
  ],
  related: ['angular-signal-components', 'angular-dynamic-components', 'angular-services-di', 'angular-state-management', 'react'],
  realWorld: [
    t('Data table بيبعت `(sortChange)` و `(pageChange)` للصفحة اللي بتجيب الداتا.', 'A data table emitting `(sortChange)` and `(pageChange)` to the page that fetches data.'),
    t('Modal/Card/Layout components بتستقبل header و body و actions بـ multi-slot projection.', 'Modal/Card/Layout components receiving header, body and actions via multi-slot projection.'),
    t('Header بيعرض عدد الـ notifications من service مشتركة مع صفحة الطلبات.', 'A header showing a notification count from a service shared with the orders page.'),
  ],
};

export default lesson;
