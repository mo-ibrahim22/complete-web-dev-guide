import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, sec } from '../../../helpers';
import type { Lesson } from '../../../types';

const lesson: Lesson = {
  id: 'angular-control-flow',
  title: t('الـ Control Flow الجديد و Deferrable Views: @if و @for و @switch و @defer', 'Built-in Control Flow and Deferrable Views: @if, @for, @switch, @defer'),
  summary: t(
    'الـ template syntax الحديث بدل `*ngIf`/`*ngFor`: الـ `track` في `@for` وليه إجباري، `@empty`، `@let`، وإزاي `@defer` بيقسم الصفحة لـ chunks بتتحمل lazy.',
    'Modern template syntax replacing `*ngIf`/`*ngFor`: why `track` is mandatory in `@for`, `@empty`, `@let`, and how `@defer` splits a page into lazily loaded chunks.',
  ),
  difficulty: 'intermediate',
  minutes: 20,
  group: t('Angular الحديث', 'Modern Angular'),
  prerequisites: ['angular-directives-pipes', 'angular-signals'],
  objectives: [
    t('تستخدم `@if`/`@else if`/`@else` مع `as` لتخزين النتيجة', 'Use `@if`/`@else if`/`@else` with `as` to capture the result'),
    t('تكتب `@for` بـ `track` صح وتفهم تأثيره على الـ DOM', 'Write `@for` with a correct `track` and understand its DOM impact'),
    t('تستخدم `@switch` و `@let`', 'Use `@switch` and `@let`'),
    t('تقسم الصفحة بـ `@defer` وتختار الـ trigger المناسب', 'Split a page with `@defer` and choose the right trigger'),
  ],
  sections: [
    sec('why', t('ليه control flow جديد؟', 'Why a new control flow?'), [
      p(
        "الـ `*ngIf` و `*ngFor` كانوا **directives** عادية لازم تعملها import (من `CommonModule`)، والـ `*` كان syntactic sugar لـ `<ng-template>`. المشاكل: الـ `else` كان محتاج `ng-template` منفصل، الـ `trackBy` كان اختياري فالناس بتنساه، والـ type narrowing ضعيف، والأداء أقل. في Angular 17 الـ control flow بقى **جزء من لغة الـ template** نفسها والـ compiler بيفهمه مباشرة.",
        "`*ngIf` and `*ngFor` were ordinary **directives** you had to import (from `CommonModule`), and `*` was sugar for `<ng-template>`. Problems: `else` needed a separate `ng-template`, `trackBy` was optional so people forgot it, type narrowing was weak, and performance was lower. In Angular 17 control flow became **part of the template language** itself, understood directly by the compiler.",
      ),
      table(
        [t('Legacy', 'Legacy'), t('الحديث', 'Modern')],
        ['*ngIf="x; else other"', '@if (x) { } @else { }'],
        ['*ngFor="let i of items; trackBy: fn"', '@for (i of items; track i.id) { } @empty { }'],
        ['[ngSwitch] / *ngSwitchCase', '@switch (x) { @case (1) { } @default { } }'],
        [t('مفيش', 'None'), '@let total = price * qty;'],
        [t('مفيش', 'None'), '@defer (on viewport) { }'],
      ),
      version(
        "Angular 17: `@if/@for/@switch/@defer` (stable 18). `@let` stable في 19. Angular 20 عمل deprecate لـ `*ngIf`/`*ngFor`/`*ngSwitch` (هيتشالوا في v22). migration: `ng g @angular/core:control-flow`.",
        "Angular 17: `@if/@for/@switch/@defer` (stable in 18). `@let` stable in 19. Angular 20 deprecated `*ngIf`/`*ngFor`/`*ngSwitch` (removal planned for v22). Migration: `ng g @angular/core:control-flow`.",
      ),
    ]),
    sec('if-switch', t('@if و @switch و @let', '@if, @switch and @let'), [
      code('html', `
        @if (user(); as u) {
          <p>Welcome, {{ u.name }}</p>
        } @else if (loading()) {
          <app-spinner />
        } @else {
          <a routerLink="/login">Sign in</a>
        }

        @switch (order().status) {
          @case ('pending')   { <span class="badge warn">Pending</span> }
          @case ('shipped')   { <span class="badge info">On the way</span> }
          @case ('delivered') { <span class="badge ok">Delivered</span> }
          @default            { <span class="badge">Unknown</span> }
        }

        @let subtotal = cart.subtotal();
        @let shipping = subtotal > 1000 ? 0 : 50;
        <p>Total: {{ subtotal + shipping | currency: 'EGP' }}</p>
      `, {
        notes: [
          [1, '`as u` بيخزن نتيجة الـ expression — وبيعمل type narrowing (u مش null جوه).', '`as u` captures the expression result — with type narrowing (u is non-null inside).'],
          [9, '`@switch` بيستخدم `===`. مفيش fall-through.', '`@switch` uses `===`. There is no fall-through.'],
          [16, '`@let` متغير محلي read-only في الـ template — بيتحسب مرة لكل change detection.', '`@let` is a read-only template-local variable — evaluated once per change detection.'],
        ],
      }),
      tip(
        "`@let` مفيد جدًا مع `async` pipe: `@let user = user$ | async;` بدل ما تعمل subscribe مرتين.",
        "`@let` shines with the `async` pipe: `@let user = user$ | async;` instead of subscribing twice.",
      ),
    ]),
    sec('for', t('@for و track', '@for and track'), [
      code('html', `
        <ul>
          @for (product of products(); track product.id; let i = $index, last = $last) {
            <li [class.last]="last">{{ i + 1 }}. {{ product.name }}</li>
          } @empty {
            <li>No products match your filters.</li>
          }
        </ul>
      `, {
        notes: [
          [2, '`track` إجباري. بيقول لـ Angular إزاي يعرف إن العنصر ده هو نفسه بعد ما الـ array تتغير.', '`track` is mandatory. It tells Angular how to recognize the same item after the array changes.'],
          [5, '`@empty` بيظهر لو الـ array فاضية — مفيش داعي لـ `@if` إضافي.', '`@empty` renders when the array is empty — no extra `@if` needed.'],
        ],
      }),
      p(
        "ليه `track` مهم؟ لما الداتا ترجع من الـ API، كل object بيبقى reference جديد حتى لو نفس المنتج. من غير track مناسب، Angular هيشيل كل الـ `<li>` ويرسمهم من الأول — بيضيع الـ focus والـ scroll position والـ animations، وأبطأ بكتير مع قوائم كبيرة. بـ `track product.id`، Angular بيعمل diff ذكي: يحرك ويضيف ويشيل اللي اتغير بس.",
        "Why does `track` matter? When data comes back from the API, every object is a new reference even for the same product. Without a proper track Angular would destroy every `<li>` and recreate them — losing focus, scroll position and animations, and far slower on large lists. With `track product.id` Angular diffs smartly: it moves, inserts and removes only what changed.",
      ),
      diagram(
        t(
          `
          flowchart LR
            A["الـ array الجديدة من الـ API"] --> B{"track بـ إيه؟"}
            B -->|"track product.id"| C["Angular يطابق بالـ id - يحرك ويعدل بس"]
            B -->|"track product - object"| D["كل object جديد - يمسح ويعيد بناء كل الـ DOM"]
            B -->|"track $index"| E["يعيد استخدام الـ DOM بالترتيب - مشاكل مع الحذف والترتيب"]
          `,
          `
          flowchart LR
            A["New array from the API"] --> B{"track by what?"}
            B -->|"track product.id"| C["Match by id - move and patch only"]
            B -->|"track product - object"| D["All objects new - destroy and rebuild every node"]
            B -->|"track $index"| E["Reuse DOM by position - bugs on delete and reorder"]
          `,
        ),
      ),
      table(
        [t('المتغير', 'Variable'), t('المعنى', 'Meaning')],
        ['$index', t('ترتيب العنصر', 'Item index')],
        ['$count', t('عدد العناصر', 'Total count')],
        ['$first / $last', t('أول/آخر عنصر', 'First/last item')],
        ['$even / $odd', t('زوجي/فردي — للـ striped rows', 'Even/odd — for striped rows')],
      ),
      mistake(
        "`track $index` في قائمة بتتحذف منها عناصر أو بتترتب: لو فيه `<input>` في كل row والمستخدم كتب في row 3 ثم حذف row 1، النص هيفضل في المكان الغلط. استخدم id ثابت.",
        "`track $index` on a list where items are deleted or reordered: if each row has an `<input>` and the user types in row 3 then deletes row 1, the text stays in the wrong row. Use a stable id.",
      ),
    ]),
    sec('defer', t('@defer: Lazy loading لأجزاء من الصفحة', '@defer: lazy loading parts of a page'), [
      p(
        "صفحة منتج فيها reviews و chart و \"منتجات مشابهة\" — حاجات تقيلة والمستخدم ممكن مايوصلهاش. `@defer` بيخلي الـ compiler يحط الـ components اللي جوه البلوك في **chunk JS منفصل**، ويحمله بس لما الـ trigger يحصل. الـ initial bundle بيصغر والـ LCP بيتحسن.",
        "A product page has reviews, a chart and \"similar products\" — heavy parts the user may never reach. `@defer` makes the compiler put the components inside the block into a **separate JS chunk** and load it only when a trigger fires. The initial bundle shrinks and LCP improves.",
      ),
      code('html', `
        <app-product-hero [product]="product()" />

        @defer (on viewport; prefetch on idle) {
          <app-reviews [productId]="product().id" />
        } @placeholder (minimum 300ms) {
          <div class="skeleton h-40"></div>
        } @loading (after 150ms; minimum 400ms) {
          <app-spinner />
        } @error {
          <p>Could not load reviews.</p>
        }

        @defer (on interaction(showChart)) {
          <app-price-history-chart [productId]="product().id" />
        } @placeholder {
          <button #showChart>Show price history</button>
        }

        @defer (when isAdmin()) {
          <app-admin-toolbar />
        }
      `, {
        notes: [
          [3, 'يتحمل لما الـ placeholder يدخل الـ viewport، وبيعمل prefetch للـ JS لما الـ browser يبقى idle.', 'Loads when the placeholder enters the viewport, prefetching the JS when the browser is idle.'],
          [5, '`@placeholder` بيظهر قبل الـ trigger. `minimum` يمنع الـ flicker.', '`@placeholder` shows before the trigger. `minimum` prevents flicker.'],
          [7, '`@loading` أثناء التحميل. `after` = متظهرش لو التحميل أسرع من 150ms.', '`@loading` shows while loading. `after` = do not show if loading takes under 150ms.'],
          [14, 'يتحمل لما المستخدم يضغط على الزرار ده.', 'Loads when the user interacts with that button.'],
          [20, '`when` بياخد boolean expression — بيتحمل مرة واحدة لما يبقى true.', '`when` takes a boolean expression — loads once when it becomes true.'],
        ],
      }),
      table(
        ['Trigger', t('امتى بيحصل', 'Fires when'), t('مثال', 'Example')],
        ['on idle (default)', t('الـ browser فاضي (`requestIdleCallback`)', 'Browser is idle (`requestIdleCallback`)'), t('widgets مش critical', 'Non-critical widgets')],
        ['on viewport', t('الـ placeholder ظهر على الشاشة', 'Placeholder scrolls into view'), t('reviews، footer تقيل', 'Reviews, a heavy footer')],
        ['on interaction', t('click أو keydown', 'Click or keydown'), t('chart، editor', 'Charts, editors')],
        ['on hover', t('mouseover/focusin', 'mouseover/focusin'), t('tooltips غنية', 'Rich tooltips')],
        ['on immediate', t('فورًا بعد الـ render', 'Immediately after render'), t('تقسيم الـ bundle بس', 'Just bundle splitting')],
        ['on timer(2s)', t('بعد مدة', 'After a delay'), t('chat widget', 'A chat widget')],
        ['when expr', t('شرط بقى true', 'A condition becomes true'), t('features حسب الصلاحيات', 'Permission-based features')],
      ),
      warn(
        "عشان الـ `@defer` يعمل chunk فعلًا، الـ components جواه لازم تكون **standalone** ومتستخدمش برا البلوك في نفس الملف. لو استخدمت نفس الـ component برا الـ `@defer`، هيتحمل eagerly عادي.",
        "For `@defer` to actually create a chunk, the components inside must be **standalone** and not referenced outside the block in the same file. If used elsewhere eagerly, they are loaded eagerly.",
      ),
      info(
        "مع SSR: الـ `@defer` بيرندر الـ `@placeholder` على السيرفر. ومع **incremental hydration** (`hydrate on viewport`) ممكن تعمل render كامل على السيرفر وتأجل الـ hydration بس. ده في [[angular-ssr]].",
        "With SSR, `@defer` renders the `@placeholder` on the server. With **incremental hydration** (`hydrate on viewport`) you can fully server-render the content and defer only its hydration. See [[angular-ssr]].",
      ),
      mistake(
        "إنك تعمل `@defer` على حاجة فوق الـ fold (الـ hero image مثلًا) — ده بيأخر الـ LCP بدل ما يحسنه ويعمل layout shift. defer للحاجات اللي تحت أو اللي بتحتاج تفاعل.",
        "Deferring above-the-fold content (like the hero image) — it delays LCP instead of improving it and causes layout shift. Defer content below the fold or behind interaction.",
      ),
    ]),
    sec('practices', t('أفضل ممارسات', 'Best practices'), [
      best(
        "اعمل `track` بـ id ثابت من الداتا. لو مفيش (قائمة strings ثابتة)، `track $index` أو `track item` مقبول.",
        "Track by a stable id from the data. If there is none (a static list of strings), `track $index` or `track item` is acceptable.",
      ),
      best(
        "خلي الـ `@placeholder` بنفس مقاس المحتوى النهائي (skeleton) عشان تتجنب CLS.",
        "Size the `@placeholder` like the final content (a skeleton) to avoid CLS.",
      ),
      best(
        "شغل الـ migration على الكود القديم: `ng g @angular/core:control-flow` — بيحول `*ngIf`/`*ngFor`/`ngSwitch` أوتوماتيك.",
        "Run the migration on legacy code: `ng g @angular/core:control-flow` — it converts `*ngIf`/`*ngFor`/`ngSwitch` automatically.",
      ),
    ]),
  ],
  quiz: [
    {
      q: t('إيه أفضل `track` لقائمة طلبات من API؟', 'What is the best `track` for a list of orders from an API?'),
      options: [t('`track $index`', '`track $index`'), t('`track order.id`', '`track order.id`'), t('`track order`', '`track order`')],
      answer: 1,
      explanation: t('id ثابت بيخلي Angular يطابق العناصر حتى لو الـ objects جديدة.', 'A stable id lets Angular match items even when the objects are new.'),
      difficulty: 'beginner',
    },
    {
      q: t('`@defer` من غير trigger بيستخدم إيه؟', 'Which trigger does `@defer` use by default?'),
      options: [t('`on viewport`', '`on viewport`'), t('`on idle`', '`on idle`'), t('`on immediate`', '`on immediate`')],
      answer: 1,
      explanation: t('الـ default هو `on idle`.', 'The default is `on idle`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('component جوه `@defer` ومستخدم كمان برا البلوك في نفس الـ template. هل هيبقى lazy؟', 'A component inside `@defer` is also used outside the block in the same template. Is it lazy?'),
      options: [t('أيوه', 'Yes'), t('لأ، هيتحمل eager', 'No, it is loaded eagerly')],
      answer: 1,
      explanation: t('الـ compiler لازم يقدر يشيله من الـ main chunk.', 'The compiler must be able to remove it from the main chunk.'),
      difficulty: 'advanced',
    },
    {
      q: t('إيه فايدة `@empty`؟', 'What is `@empty` for?'),
      options: [t('بيظهر لما الـ array فاضية', 'Renders when the array is empty'), t('بيفضي الـ array', 'Clears the array'), t('بيظهر أثناء التحميل', 'Renders while loading')],
      answer: 0,
      explanation: t('بديل `@if (items.length === 0)`.', 'It replaces `@if (items.length === 0)`.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('صفحة منتج متقسمة بـ @defer', 'A product page split with @defer'),
      difficulty: 'intermediate',
      requirements: [
        t('الـ hero يتحمل فورًا', 'The hero loads immediately'),
        t('الـ reviews تتحمل on viewport مع skeleton وprefetch on idle', 'Reviews load on viewport with a skeleton and prefetch on idle'),
        t('الـ size chart يتحمل لما المستخدم يضغط زرار', 'The size chart loads when the user clicks a button'),
        t('قائمة الـ variants بـ `@for` و `track` و `@empty`', 'A variants list with `@for`, `track` and `@empty`'),
      ],
      solution: {
        lang: 'html',
        code: `<app-product-hero [product]="product()" />

<ul class="variants">
  @for (v of product().variants; track v.sku) {
    <li [class.out]="v.stock === 0">{{ v.color }} / {{ v.size }}</li>
  } @empty {
    <li>One size only</li>
  }
</ul>

@defer (on viewport; prefetch on idle) {
  <app-reviews [productId]="product().id" />
} @placeholder (minimum 300ms) {
  <div class="skeleton" style="height: 320px"></div>
} @error {
  <p>Reviews are unavailable right now.</p>
}

@defer (on interaction(sizeBtn)) {
  <app-size-chart [category]="product().category" />
} @placeholder {
  <button #sizeBtn type="button">Size guide</button>
}`,
      },
      explanation: t('الـ reviews والـ size chart بقوا chunks منفصلة، والـ placeholder بنفس الارتفاع يمنع الـ layout shift.', 'Reviews and the size chart are now separate chunks, and the fixed-height placeholder prevents layout shift.'),
    },
  ],
  interview: [
    {
      q: t('ليه `track` بقى إجباري في `@for`؟', 'Why is `track` mandatory in `@for`?'),
      a: t(
        "لأن أكبر مشكلة أداء في `*ngFor` كانت إن الناس بتنسى `trackBy`، فمع كل refresh من الـ API الـ DOM كله بيتمسح ويتبني من جديد. الإجبار بيخليك تفكر في identity العناصر. والـ algorithm الجديد بتاع الـ diffing أسرع كمان.",
        "Because the biggest `*ngFor` performance problem was forgotten `trackBy`, so every API refresh destroyed and rebuilt the whole DOM. Making it mandatory forces you to think about item identity. The new diffing algorithm is also faster.",
      ),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('`@defer` vs lazy route — امتى تستخدم كل واحد؟', '`@defer` vs a lazy route — when do you use each?'),
      a: t(
        "lazy route لما الكود ده صفحة كاملة بـ URL منفصل. `@defer` لما الجزء التقيل جوه صفحة موجودة (widget، chart، تاب، section تحت الـ fold). الاتنين بيعملوا code splitting، بس `@defer` بيدي triggers (viewport، interaction، idle) و placeholder/loading/error states built-in.",
        "Use a lazy route when the code is a whole page with its own URL. Use `@defer` for heavy parts inside an existing page (a widget, chart, tab, below-the-fold section). Both code-split, but `@defer` adds triggers (viewport, interaction, idle) and built-in placeholder/loading/error states.",
      ),
      level: 'mid',
      kind: 'scenario',
    },
  ],
  related: ['angular-directives-pipes', 'angular-performance', 'angular-ssr', 'angular-change-detection'],
  realWorld: [
    t('صفحة منتج في متجر: reviews و \"منتجات مشابهة\" بـ `@defer (on viewport)`.', 'Store product pages: reviews and \"similar products\" via `@defer (on viewport)`.'),
    t('Rich text editor أو map بيتحملوا بس لما المستخدم يضغط \"Edit\" أو \"Show map\".', 'A rich text editor or map loaded only when the user clicks \"Edit\" or \"Show map\".'),
    t('Dashboard tables كبيرة بـ `@for` و `track` بالـ id عشان الـ polling مايعيدش بناء الـ DOM.', 'Large dashboard tables using `@for` with `track` by id so polling does not rebuild the DOM.'),
  ],
};

export default lesson;
