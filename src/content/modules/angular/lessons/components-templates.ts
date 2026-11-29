import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-components-templates',
  title: t('الـ Components والـ Templates والـ Data Binding', 'Components, Templates and Data Binding'),
  summary: t(
    'إزاي تبني component، والـ template بيتكلم مع الـ class إزاي: interpolation و property binding و event binding و two-way binding.',
    'How to build a component and how its template talks to its class: interpolation, property binding, event binding and two-way binding.',
  ),
  difficulty: 'beginner',
  minutes: 20,
  group: t('الأساسيات', 'Fundamentals'),
  prerequisites: ['angular-intro'],
  objectives: [
    t('تكتب component كامل بالـ metadata بتاعه (selector, imports, template, styles)', 'Write a complete component with its metadata (selector, imports, template, styles)'),
    t('تستخدم الأربع أنواع binding وتعرف اتجاه الداتا في كل واحد', 'Use all four binding types and know the data direction of each'),
    t('تفرق بين الـ HTML attribute والـ DOM property', 'Distinguish HTML attributes from DOM properties'),
    t('تستخدم template reference variables و `$event`', 'Use template reference variables and `$event`'),
    t('تعرف إيه المسموح وإيه الممنوع في template expressions', 'Know what is allowed and forbidden in template expressions'),
  ],
  sections: [
    sec('what', t('الـ Component: الوحدة الأساسية', 'The component: the basic building block'), [
      p(
        "بص، الـ component هو class عادية عليها decorator اسمه `@Component`. الـ decorator ده بيقول لـ Angular: \"الـ class دي مسؤولة عن حتة UI، الـ selector بتاعها كذا، والـ template بتاعها كذا\". لما Angular يلاقي `<app-product-card>` في أي template، بيعمل instance جديد من الـ class ويعمل render للـ template بتاعها مكانه.",
        "A component is a plain class decorated with `@Component`. The decorator tells Angular: \"this class owns a piece of UI, its selector is X, its template is Y\". Whenever Angular meets `<app-product-card>` in a template, it creates a new instance of the class and renders its template there.",
      ),
      code('typescript', `
        import { Component, signal, computed } from '@angular/core';
        import { CurrencyPipe } from '@angular/common';

        @Component({
          selector: 'app-product-card',
          imports: [CurrencyPipe],
          template: \`
            <article class="card">
              <h3>{{ name() }}</h3>
              <p>{{ price() | currency: 'EGP' }}</p>
              <p>Total: {{ total() | currency: 'EGP' }}</p>
              <button (click)="add()">Add one</button>
            </article>
          \`,
          styles: \`
            .card { border: 1px solid #ddd; padding: 1rem; border-radius: 8px; }
          \`,
        })
        export class ProductCard {
          protected readonly name = signal('Wireless Mouse');
          protected readonly price = signal(450);
          protected readonly qty = signal(1);
          protected readonly total = computed(() => this.price() * this.qty());

          add() {
            this.qty.update((q) => q + 1);
          }
        }
      `, {
        notes: [
          [5, 'الـ selector: اسم الـ tag اللي هتستخدمه. الـ convention إنه يبدأ بـ prefix زي `app-`.', 'Selector: the tag name you will use. Convention: start with a prefix such as `app-`.'],
          [6, 'أي pipe أو component أو directive بتستخدمه في الـ template لازم يتحط هنا.', 'Any pipe, component or directive used in the template must be listed here.'],
          [9, 'Interpolation: بيقرا الـ signal ويحوله لـ text.', 'Interpolation: reads the signal and renders it as text.'],
          [12, 'Event binding: لما يحصل click نادي `add()`.', 'Event binding: call `add()` on click.'],
          [15, 'الـ styles هنا scoped للـ component ده بس (Emulated encapsulation).', 'These styles are scoped to this component only (Emulated encapsulation).'],
          [23, '`computed` بيتحسب تاني لوحده لما `price` أو `qty` يتغيروا.', '`computed` recalculates automatically when `price` or `qty` changes.'],
          [26, '`update` بيغير الـ signal بناءً على قيمته القديمة، والـ UI بيتحدث.', '`update` changes the signal based on its previous value and the UI refreshes.'],
        ],
        output: `
          Wireless Mouse
          EGP450.00
          Total: EGP450.00
          [Add one]   → after one click: Total: EGP900.00
        `,
      }),
      table(
        [t('خاصية الـ metadata', 'Metadata field'), t('بتعمل إيه', 'What it does')],
        ['selector', t('الـ CSS selector اللي بيطابق الـ component (غالبًا tag)', 'CSS selector that matches the component (usually a tag)')],
        ['imports', t('الـ dependencies بتاعة الـ template', 'The template\'s dependencies')],
        ['template / templateUrl', t('الـ HTML inline أو في ملف منفصل', 'Inline HTML or an external file')],
        ['styles / styleUrl', t('الـ CSS، scoped افتراضيًا', 'CSS, scoped by default')],
        ['changeDetection', t('`OnPush` للأداء (هنشرحه في [[angular-change-detection]])', '`OnPush` for performance (see [[angular-change-detection]])')],
        ['host', t('bindings على الـ host element نفسه', 'Bindings on the host element itself')],
      ),
      tip(
        "استخدم `protected` للحاجات اللي الـ template بس بيقراها: كده بتبان إنها مش public API للـ component. Angular بيسمح للـ template يقرا `protected` members من v15.",
        "Use `protected` for members only the template reads: it signals they are not part of the component\'s public API. Templates can read `protected` members since v15.",
      ),
    ]),
    sec('binding-overview', t('الأربع أنواع binding', 'The four kinds of binding'), [
      p(
        "الـ data binding هو الكوبري بين الـ class والـ DOM. الفكرة إنك متلمسش الـ DOM بإيدك (`document.querySelector`) — بتوصف العلاقة، و Angular يحافظ عليها.",
        "Data binding is the bridge between the class and the DOM. You never touch the DOM by hand (`document.querySelector`) — you declare the relationship and Angular maintains it.",
      ),
      diagram(
        t(
          `
          flowchart LR
            C["Component class"] -- "{{ value }} interpolation" --> D["DOM"]
            C -- "[property]=expr" --> D
            D -- "(event)=handler" --> C
            C <-- "[(ngModel)] / [(value)] two-way" --> D
          `,
          `
          flowchart LR
            C["Component class"] -- "{{ value }} interpolation" --> D["DOM"]
            C -- "[property]=expr" --> D
            D -- "(event)=handler" --> C
            C <-- "[(ngModel)] / [(value)] two-way" --> D
          `,
        ),
        t('اتجاه الداتا في كل نوع binding', 'Data direction for each binding type'),
      ),
      table(
        [t('النوع', 'Type'), t('الـ syntax', 'Syntax'), t('الاتجاه', 'Direction'), t('مثال', 'Example')],
        ['Interpolation', '`{{ expr }}`', 'class → DOM', '`<h1>{{ title() }}</h1>`'],
        ['Property binding', '`[prop]="expr"`', 'class → DOM', '`<img [src]="url()">`'],
        ['Event binding', '`(event)="stmt"`', 'DOM → class', '`<button (click)="save()">`'],
        ['Two-way binding', '`[(prop)]="sig"`', t('الاتنين', 'both'), '`<input [(ngModel)]="query">`'],
      ),
    ]),
    sec('interpolation-property', t('Interpolation و Property binding', 'Interpolation and property binding'), [
      p(
        "الـ interpolation `{{ }}` بيحسب expression ويحطه كـ **text**. الـ property binding `[x]` بيحط القيمة في **DOM property** (مش HTML attribute). الفرق ده مهم: الـ attribute هو اللي مكتوب في الـ HTML وقت الـ load، والـ property هي القيمة الحية على الـ JavaScript object. مثلًا `input.value` بيتغير لما المستخدم يكتب، لكن `getAttribute('value')` بيفضل زي ما هو.",
        "Interpolation `{{ }}` evaluates an expression and inserts it as **text**. Property binding `[x]` sets a **DOM property** (not an HTML attribute). The difference matters: the attribute is what the HTML said at load time; the property is the live value on the JavaScript object. For example `input.value` changes as the user types, while `getAttribute('value')` stays the same.",
      ),
      code('html', `
        <img [src]="product().imageUrl" [alt]="product().name" />
        <button [disabled]="isSaving()">Save</button>
        <td [attr.colspan]="span()">Merged</td>
        <button [attr.aria-label]="'Delete ' + product().name">🗑</button>
        <div [class.out-of-stock]="product().stock === 0">...</div>
        <div [style.width.px]="progress()">...</div>
        <p>{{ product().stock > 0 ? 'In stock' : 'Sold out' }}</p>
      `, {
        notes: [
          [1, 'property binding على `src` و `alt`.', 'Property binding on `src` and `alt`.'],
          [2, '`disabled` property boolean: `true` بيعطل الزرار.', 'The boolean `disabled` property disables the button when true.'],
          [3, '`colspan` ملهوش DOM property بنفس الاسم، فلازم `attr.` (attribute binding).', '`colspan` has no matching DOM property, so use `attr.` (attribute binding).'],
          [4, 'ARIA attributes دايمًا بـ `attr.`.', 'ARIA attributes always need `attr.`.'],
          [5, 'class binding: بيضيف/يشيل class واحدة حسب الشرط.', 'Class binding: toggles a single class based on the condition.'],
          [6, 'style binding بالوحدة: `width: 120px`.', 'Style binding with a unit: `width: 120px`.'],
          [7, 'ternary مسموح جوه الـ interpolation.', 'Ternaries are allowed inside interpolation.'],
        ],
      }),
      warn(
        "Angular بيعمل **sanitization** أوتوماتيك: لو عملت `[innerHTML]=\"userBio\"` وفيه `<script>` أو `onerror`، Angular بيشيلهم. ده بيحميك من XSS. متستخدمش `bypassSecurityTrustHtml` غير مع محتوى إنت متأكد منه 100%.",
        "Angular **sanitizes** automatically: if you bind `[innerHTML]=\"userBio\"` and it contains `<script>` or `onerror`, Angular strips them. This protects you from XSS. Only use `bypassSecurityTrustHtml` for content you fully trust.",
      ),
      h('ممنوعات الـ template expressions', 'What template expressions cannot do'),
      ul(
        ["مفيش assignment (`=`, `+=`) ولا `new` ولا `++` جوه الـ binding expressions.", "No assignments (`=`, `+=`), `new` or `++` inside binding expressions."],
        ["مفيش access لـ globals زي `window` أو `console` — بس الـ members بتوع الـ component.", "No access to globals such as `window` or `console` — only component members."],
        ["الـ expression لازم تكون **سريعة ومن غير side effects** لأنها بتتنفذ في كل change detection.", "Expressions must be **fast and side-effect free** because they run on every change-detection pass."],
      ),
      version(
        "من v19.2 تقدر تكتب template literals في الـ template: `{{ \`Hi \${name()}\` }}`، ومن v20 الـ operators `**` و `in` و `void` مسموحين.",
        "Since v19.2 you can use template literals in templates: `{{ \`Hi \${name()}\` }}`, and since v20 the `**`, `in` and `void` operators are allowed.",
      ),
    ]),
    sec('events', t('Event binding و `$event` و template variables', 'Event binding, `$event` and template variables'), [
      p(
        "الـ event binding `(event)` بيسمع لأي DOM event (أو custom output من component). `$event` هو الـ event object نفسه. وتقدر تعمل **template reference variable** بـ `#name` عشان توصل لعنصر في الـ template من غير ما تروح للـ class.",
        "Event binding `(event)` listens to any DOM event (or a custom output of a child component). `$event` is the event object itself. A **template reference variable** `#name` lets you reference an element inside the template without going through the class.",
      ),
      code('typescript', `
        @Component({
          selector: 'app-search-box',
          template: \`
            <input #box
                   placeholder="Search products"
                   (input)="onInput($event)"
                   (keydown.enter)="search(box.value)"
                   (keydown.escape)="box.value = ''; clear()" />
            <button (click)="search(box.value)">Go</button>
            <p>Typed: {{ typed() }}</p>
          \`,
        })
        export class SearchBox {
          protected readonly typed = signal('');

          onInput(event: Event) {
            const value = (event.target as HTMLInputElement).value;
            this.typed.set(value);
          }
          search(term: string) { console.log('searching for', term.trim()); }
          clear() { this.typed.set(''); }
        }
      `, {
        notes: [
          [4, '`#box` بيدي reference للـ `<input>` نفسه جوه الـ template.', '`#box` gives the template a reference to the `<input>` element.'],
          [6, '`$event` هنا `InputEvent`؛ بنبعته للـ handler.', '`$event` is an `InputEvent` here, passed to the handler.'],
          [7, 'key event filtering: بيشتغل بس لما يدوس Enter.', 'Key event filtering: fires only on Enter.'],
          [8, 'event statements (مش expressions) مسموح فيها assignment وأكتر من statement بـ `;`.', 'Event statements (unlike expressions) may assign and chain statements with `;`.'],
          [17, 'لازم cast لأن `event.target` نوعه `EventTarget | null`.', 'A cast is needed because `event.target` is typed `EventTarget | null`.'],
        ],
        output: `
          (typing "lap") → Typed: lap
          (pressing Enter) → console: searching for lap
        `,
      }),
      tip(
        "بدل ما تعمل cast في الـ class، ممكن تبعت القيمة مباشرة: `(input)=\"typed.set(box.value)\"`. أبسط وtype-safe.",
        "Instead of casting in the class you can pass the value directly: `(input)=\"typed.set(box.value)\"`. Simpler and type-safe.",
      ),
    ]),
    sec('two-way', t('Two-way binding: الـ banana in a box', 'Two-way binding: the banana in a box'), [
      p(
        "الـ `[( )]` (اللي بيسموه banana in a box) هو مجرد اختصار: `[(value)]=\"x\"` = `[value]=\"x\"` + `(valueChange)=\"x = $event\"`. مع الـ `<input>` العادي بنستخدم `ngModel` من `FormsModule`. ومع components بتاعتك، الطريقة الحديثة هي `model()` (هنشرحها في [[angular-signal-components]]).",
        "`[( )]` (\"banana in a box\") is syntactic sugar: `[(value)]=\"x\"` equals `[value]=\"x\"` + `(valueChange)=\"x = $event\"`. For a plain `<input>` we use `ngModel` from `FormsModule`. For your own components, the modern way is `model()` (see [[angular-signal-components]]).",
      ),
      code('typescript', `
        import { Component, signal, model } from '@angular/core';
        import { FormsModule } from '@angular/forms';

        @Component({
          selector: 'app-qty-stepper',
          template: \`
            <button (click)="qty.set(qty() - 1)" [disabled]="qty() <= 1">-</button>
            <span>{{ qty() }}</span>
            <button (click)="qty.set(qty() + 1)">+</button>
          \`,
        })
        export class QtyStepper {
          readonly qty = model(1);
        }

        @Component({
          selector: 'app-cart-line',
          imports: [FormsModule, QtyStepper],
          template: \`
            <input [(ngModel)]="note" placeholder="Gift note" />
            <app-qty-stepper [(qty)]="quantity" />
            <p>{{ quantity() }} item(s) — note: {{ note() }}</p>
          \`,
        })
        export class CartLine {
          protected readonly note = signal('');
          protected readonly quantity = signal(2);
        }
      `, {
        notes: [
          [13, '`model()` بيعمل input + output اسمه `qtyChange` في نفس الوقت.', '`model()` creates an input plus a `qtyChange` output at once.'],
          [20, '`ngModel` بيقبل signal مباشرة في two-way binding (v17.2+).', '`ngModel` accepts a writable signal directly in two-way binding (v17.2+).'],
          [21, 'الـ child لما يغير `qty` الـ parent signal بيتحدث أوتوماتيك.', 'When the child changes `qty`, the parent signal updates automatically.'],
        ],
        output: `
          [Gift note: "for mom"] [-] 2 [+]
          2 item(s) — note: for mom
          (click +) → 3 item(s) — note: for mom
        `,
      }),
      mistake(
        "إنك تكتب `([ngModel])` بدل `[(ngModel)]`. الترتيب: القوسين المربعين **برا** والعاديين **جوه** — بانانة جوه علبة.",
        "Writing `([ngModel])` instead of `[(ngModel)]`. Square brackets go **outside**, parentheses **inside** — a banana in a box.",
      ),
    ]),
    sec('internals', t('بيحصل إيه جوه: الـ compiled template', 'Under the hood: the compiled template'), [
      p(
        "الـ compiler بيحول الـ template لـ function فيها مرحلتين: **creation mode** (بيعمل الـ DOM elements ويربط الـ listeners مرة واحدة) و **update mode** (في كل change detection بيقارن قيمة كل binding بالقيمة القديمة، ولو اتغيرت بس بيلمس الـ DOM). عشان كده Angular مش بيستخدم Virtual DOM: هو عارف من وقت الـ build بالظبط أنهي nodes ممكن تتغير.",
        "The compiler turns the template into a function with two phases: **creation mode** (create DOM elements and attach listeners once) and **update mode** (on every change-detection pass, compare each binding with its previous value and touch the DOM only if it changed). That is why Angular has no Virtual DOM: it knows at build time exactly which nodes can change.",
      ),
      code('javascript', `
        // simplified output of the Angular compiler for <h3>{{ name() }}</h3>
        function ProductCard_Template(rf, ctx) {
          if (rf & 1) {            // creation
            ɵɵelementStart(0, 'h3');
            ɵɵtext(1);
            ɵɵelementEnd();
          }
          if (rf & 2) {            // update
            ɵɵadvance(1);
            ɵɵtextInterpolate(ctx.name());
          }
        }
      `, {
        notes: [
          [3, 'creation: بيتنفذ مرة واحدة لما الـ component يتعمل.', 'Creation: runs once when the component is created.'],
          [8, 'update: بيتنفذ في كل change detection.', 'Update: runs on every change-detection pass.'],
          [10, 'بيقارن بالقيمة القديمة ويحدث الـ text node لو اختلفت بس.', 'Compares to the previous value and updates the text node only if different.'],
        ],
      }),
      info(
        "ده معناه إن كل `{{ heavyCalc() }}` بيتنفذ كل مرة. لو الحسبة تقيلة استخدم `computed()` (بيعمل cache) أو pure pipe. هنتعمق في ده في [[angular-change-detection]].",
        "This means every `{{ heavyCalc() }}` runs each pass. For expensive work use `computed()` (memoized) or a pure pipe. More in [[angular-change-detection]].",
      ),
    ]),
    sec('practices', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
      mistake(
        "تنادي method بتعمل sort أو filter على array كبيرة جوه الـ template: `@for (p of sortedProducts(); ...)` لو `sortedProducts` method عادية هتتنفذ مع كل click في الصفحة. خليها `computed`.",
        "Calling a method that sorts/filters a large array from the template: if `sortedProducts` is a plain method it runs on every click on the page. Make it a `computed`.",
      ),
      mistake(
        "إنك تعمل `[src]=\"'assets/' + img\"` وتنسى إن `src=\"{{ x }}\"` و `[src]=\"x\"` الاتنين شغالين بس الأخير أوضح ويقبل non-string values.",
        "Mixing `src=\"{{ x }}\"` and `[src]=\"x\"` arbitrarily. Both work, but property binding is clearer and accepts non-string values.",
      ),
      best(
        "خلي الـ component صغير ومسؤول عن حاجة واحدة، الـ template فيه عرض بس، والـ logic في الـ class أو service. لو الـ template عدى ~80 سطر غالبًا محتاج تقسمه.",
        "Keep components small with a single responsibility: the template displays, the class (or a service) holds logic. If a template exceeds ~80 lines, it probably needs splitting.",
      ),
      best(
        "استخدم `templateUrl` لما الـ template يكبر عن 10-15 سطر، والـ inline للحاجات الصغيرة. خلي الـ state signals و `readonly`.",
        "Use `templateUrl` once the template exceeds 10–15 lines and inline templates for tiny ones. Keep state in `readonly` signals.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('`[(qty)]="count"` بيتحول لإيه؟', 'What does `[(qty)]="count"` desugar to?'),
      options: [
        t('`[qty]="count" (qtyChange)="count = $event"`', '`[qty]="count" (qtyChange)="count = $event"`'),
        t('`[qty]="count" (change)="count = $event"`', '`[qty]="count" (change)="count = $event"`'),
        t('`(qty)="count"`', '`(qty)="count"`'),
      ],
      answer: 0,
      explanation: t('الـ output لازم اسمه يبقى اسم الـ input + `Change`.', 'The output must be named after the input plus `Change`.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `<td [colspan]="2">` بيدي error بينما `[attr.colspan]` شغال؟', 'Why does `<td [colspan]="2">` fail while `[attr.colspan]` works?'),
      options: [
        t('عشان `colspan` attribute وملهوش DOM property بنفس الاسم (الـ property اسمها `colSpan`)', 'Because `colspan` is an attribute with no same-named DOM property (the property is `colSpan`)'),
        t('عشان الـ tables مش مدعومة', 'Because tables are not supported'),
        t('عشان لازم string', 'Because it must be a string'),
      ],
      answer: 0,
      explanation: t('property binding بيدور على DOM property؛ `attr.` بيعمل `setAttribute`.', 'Property binding targets DOM properties; `attr.` calls `setAttribute`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنهي واحدة مسموحة في event binding بس مش في property binding؟', 'Which is allowed in an event binding but not in a property binding?'),
      options: [t('Ternary operator', 'Ternary operator'), t('Assignment زي `x = 1`', 'An assignment like `x = 1`'), t('استدعاء signal', 'Reading a signal')],
      answer: 1,
      explanation: t('event bindings بتقبل statements، لكن property bindings expressions من غير side effects.', 'Event bindings accept statements; property bindings take side-effect-free expressions.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه Angular مش محتاج Virtual DOM؟', 'Why does Angular not need a Virtual DOM?'),
      options: [
        t('عشان الـ compiler بيعرف وقت الـ build أنهي bindings ممكن تتغير وبيقارنها مباشرة', 'Because the compiler knows at build time which bindings can change and compares them directly'),
        t('عشان بيعمل re-render للصفحة كلها', 'Because it re-renders the whole page'),
        t('عشان بيستخدم jQuery', 'Because it uses jQuery'),
      ],
      answer: 0,
      explanation: t('الـ update mode بيقارن قيم الـ bindings بس، مش شجرة كاملة.', 'Update mode compares binding values only, not a whole tree.'),
      difficulty: 'advanced',
    },
  ],
  exercises: [
    {
      title: t('Product card تفاعلي', 'Interactive product card'),
      difficulty: 'beginner',
      requirements: [
        t('signal فيه product (name, price, stock, imageUrl)', 'A signal holding a product (name, price, stock, imageUrl)'),
        t('اعرض الصورة بـ property binding والسعر بالـ currency pipe', 'Show the image via property binding and the price via the currency pipe'),
        t('class `sold-out` لما stock = 0، وزرار "Buy" disabled ساعتها', 'Add class `sold-out` when stock is 0 and disable the "Buy" button'),
        t('زرار "Buy" بيقلل الـ stock بواحد', '"Buy" decrements stock by one'),
      ],
      hints: [t('استخدم `[class.sold-out]` و `[disabled]` و `update`.', 'Use `[class.sold-out]`, `[disabled]` and `update`.')],
      expected: t('بعد 3 clicks على منتج stock بتاعه 3 الزرار يتعطل والكارت يبقى رمادي.', 'After 3 clicks on a product with stock 3, the button disables and the card greys out.'),
      solution: {
        lang: 'typescript',
        code: `import { Component, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-product-card',
  imports: [CurrencyPipe],
  template: \`
    <article class="card" [class.sold-out]="product().stock === 0">
      <img [src]="product().imageUrl" [alt]="product().name" width="160" />
      <h3>{{ product().name }}</h3>
      <p>{{ product().price | currency: 'EGP' }} · {{ product().stock }} left</p>
      <button (click)="buy()" [disabled]="product().stock === 0">Buy</button>
    </article>
  \`,
  styles: \`.sold-out { opacity: .5; filter: grayscale(1); }\`,
})
export class ProductCard {
  protected readonly product = signal({
    name: 'Mechanical Keyboard', price: 2300, stock: 3, imageUrl: '/kb.webp',
  });

  buy() {
    this.product.update((p) => ({ ...p, stock: p.stock - 1 }));
  }
}`,
      },
      explanation: t(
        'لازم نعمل object جديد في `update` (immutable) عشان الـ signal يعرف إن القيمة اتغيرت — المقارنة بالـ reference (`Object.is`).',
        'We create a new object in `update` (immutably) so the signal registers a change — equality is by reference (`Object.is`).',
      ),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين HTML attribute و DOM property، وده بيأثر إزاي على Angular bindings؟', 'What is the difference between an HTML attribute and a DOM property, and how does it affect Angular bindings?'),
      a: t(
        "الـ attribute بيتعرف في الـ HTML وبيستخدم في تهيئة الـ element؛ الـ property هي القيمة الحالية على الـ DOM object. Angular property binding `[x]` بيكتب في الـ property. لو مفيش property بنفس الاسم (زي `colspan` أو ARIA) لازم `[attr.x]`. مثال: `[value]` على input بيغير القيمة الظاهرة، و `[attr.value]` بيغير الـ default بس.",
        "Attributes are declared in HTML and initialise the element; properties are the current values on the DOM object. Angular property binding `[x]` writes the property. When no same-named property exists (e.g. `colspan`, ARIA) you need `[attr.x]`. Example: `[value]` on an input changes the displayed value, while `[attr.value]` only changes the default.",
      ),
      level: 'junior',
      kind: 'concept',
      followUps: [t('إمتى تستخدم `[class.x]` بدل `[ngClass]`؟', 'When do you use `[class.x]` instead of `[ngClass]`?')],
    },
    {
      q: t('Template فيه `{{ getTotal() }}` والأداء وحش. ليه وإزاي تصلحه؟', 'A template uses `{{ getTotal() }}` and performance is poor. Why, and how do you fix it?'),
      a: t(
        "الـ method بتتنفذ في كل change detection pass — مع Zone.js ده ممكن يبقى مع كل mousemove أو timer. الحل: حوّل الحسبة لـ `computed()` (memoized وبيتحسب بس لما dependencies تتغير)، أو pure pipe، وفعّل `OnPush`.",
        "The method runs on every change-detection pass — with Zone.js that can be every mousemove or timer tick. Fix: turn it into a `computed()` (memoized, recalculated only when dependencies change) or a pure pipe, and enable `OnPush`.",
      ),
      level: 'mid',
      kind: 'debugging',
      mistakes: [t('إنك تقول الحل `ngDoCheck`.', 'Suggesting `ngDoCheck` as the fix.')],
    },
    {
      q: t('اشرح الـ two-way binding داخليًا.', 'Explain two-way binding internally.'),
      a: t(
        "هو sugar: property binding لـ input اسمه `x` + event binding لـ output اسمه `xChange` بيعمل assign لـ `$event`. مع `model()` الاتنين بيتعملوا من declaration واحد، ولو الـ parent باعت signal بيتعمله `set` مباشرة.",
        "It is sugar: a property binding to an input `x` plus an event binding on an output `xChange` that assigns `$event`. With `model()` both come from one declaration, and if the parent passes a signal it is `set` directly.",
      ),
      level: 'junior',
      kind: 'concept',
    },
  ],
  related: ['angular-directives-pipes', 'angular-component-communication', 'angular-signals', 'angular-signal-components', 'html'],
  realWorld: [
    t('كروت المنتجات في أي e-commerce: صورة بـ `[src]`، سعر بـ pipe، زرار بـ `(click)`.', 'Product cards in any e-commerce site: `[src]` for images, pipes for prices, `(click)` for actions.'),
    t('Search boxes بتستخدم template variables و key filters زي `(keydown.enter)`.', 'Search boxes use template variables and key filters such as `(keydown.enter)`.'),
    t('Quantity steppers و toggles بيتعملوا components قابلة لإعادة الاستخدام بـ `model()`.', 'Quantity steppers and toggles become reusable components via `model()`.'),
  ],
};

export default lesson;
