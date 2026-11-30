import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const cssArchitectureLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 12
  {
    id: 'css-architecture',
    title: t('تنظيم الـ CSS: BEM و CSS Modules والـ Accessibility', 'CSS Architecture: BEM, CSS Modules and Accessibility'),
    summary: t(
      'إزاي تكتب CSS يكبر مع المشروع من غير specificity wars: BEM، الـ CSS Modules، الـ utility مقابل component CSS، الـ @layer، تنظيم الملفات، وقواعد الـ accessibility (focus، contrast، reduced motion).',
      'How to write CSS that scales without specificity wars: BEM, CSS Modules, utility vs component CSS, @layer, file organization, and accessibility rules (focus, contrast, reduced motion).',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    group: t('Modern CSS', 'Modern CSS'),
    prerequisites: ['css-cascade-specificity', 'css-variables-functions'],
    objectives: [
      t('تفهم ليه الـ CSS بيبوظ في المشاريع الكبيرة (global scope، specificity، dead code)', 'Understand why CSS decays in large projects (global scope, specificity, dead code)'),
      t('تسمّي الـ classes بـ BEM صح ومن غير nesting عميق', 'Name classes correctly with BEM, without deep nesting'),
      t('تعرف الـ CSS Modules بتشتغل إزاي من جوه وإمتى تستخدمها', 'Know how CSS Modules work internally and when to use them'),
      t('تقارن بين utility-first و component CSS وتنظم الـ cascade بـ @layer', 'Compare utility-first and component CSS and organize the cascade with @layer'),
      t('تطبق قواعد الـ accessibility: :focus-visible، الـ contrast، و prefers-reduced-motion', 'Apply accessibility rules: :focus-visible, contrast, and prefers-reduced-motion'),
    ],
    sections: [
      // ─────────────── 1
      sec('why', t('ليه الـ CSS محتاج architecture أصلاً؟', 'Why does CSS need an architecture at all?'), [
        p(
          "بص، الـ CSS في مشروع صغير سهل جداً. المشكلة بتبدأ لما المشروع يكبر وفيه 5 developers و 200 component. كل الـ selectors عايشة في **global namespace** واحد: أي `.title` بتكتبها ممكن تضرب `.title` تانية في صفحة تانية خالص. ومع الوقت بيحصل التلات حاجات دول:",
          "CSS in a small project is easy. Trouble starts when the project grows to 5 developers and 200 components. Every selector lives in one **global namespace**: any `.title` you write may hit another `.title` on a completely different page. Over time three things happen:",
        ),
        ol(
          ["**Specificity wars**: حد عايز يغير لون زرار، الـ selector بتاعه مش كفاية، فيكتب `.page .sidebar .btn`، اللي بعده يكتب `#app .btn`، وفي الآخر `!important` في كل حتة.", "**Specificity wars**: someone needs to change a button colour, their selector loses, so they write `.page .sidebar .btn`; the next person writes `#app .btn`; eventually `!important` is everywhere."],
          ["**Fear of deleting**: محدش عارف الـ class دي مستخدمة فين، فمحدش بيمسحها. الـ CSS بيكبر للأبد (append-only CSS).", "**Fear of deleting**: nobody knows where a class is used, so nobody deletes it. The stylesheet only ever grows (append-only CSS)."],
          ["**Coupling بالـ HTML structure**: `.sidebar ul li a` بيتكسر أول ما حد يحط `div` في النص أو ينقل الـ link لمكان تاني.", "**Coupling to HTML structure**: `.sidebar ul li a` breaks as soon as someone adds a `div` in between or moves the link elsewhere."],
        ),
        diagram(t(`
          flowchart LR
            A["selector عام زي .title"] --> B["بيضرب حاجة في صفحة تانية"]
            B --> C["override بـ selector أقوى"]
            C --> D["specificity أعلى وأعلى"]
            D --> E["!important"]
            E --> F["محدش بيجرؤ يمسح حاجة"]
            F --> A
        `, `
          flowchart LR
            A["generic selector like .title"] --> B["leaks into another page"]
            B --> C["override with a stronger selector"]
            C --> D["ever-rising specificity"]
            D --> E["!important"]
            E --> F["nobody dares delete anything"]
            F --> A
        `), t('حلقة الـ specificity war', 'The specificity-war loop')),
        p(
          "كل الحلول اللي هنشوفها في الدرس ده بتحل نفس المشكلة بطرق مختلفة: إما **convention** في التسمية (BEM)، إما **tooling** بيعمل scope تلقائي (CSS Modules، Angular view encapsulation)، إما **utility classes** فمفيش CSS جديد بيتكتب أصلاً (Tailwind)، وإما **features في اللغة نفسها** (`@layer` و `@scope`). وزي ما شفنا في [[css-cascade-specificity]]، الهدف دايماً إن الـ specificity تفضل **واطية ومتساوية**.",
          "Every solution in this lesson attacks the same problem differently: a naming **convention** (BEM), **tooling** that scopes automatically (CSS Modules, Angular view encapsulation), **utility classes** so you rarely write new CSS (Tailwind), or **language features** (`@layer` and `@scope`). As we saw in [[css-cascade-specificity]], the goal is always to keep specificity **low and flat**.",
        ),
      ]),

      // ─────────────── 2
      sec('bem', t('BEM: Block، Element، Modifier', 'BEM: Block, Element, Modifier'), [
        p(
          "الـ **BEM** (اتعمل في Yandex) هو convention للتسمية بيقسم الـ UI لـ تلات حاجات:",
          "**BEM** (created at Yandex) is a naming convention that splits UI into three things:",
        ),
        table(
          [t('الجزء', 'Part'), t('المعنى', 'Meaning'), t('الشكل', 'Syntax'), t('مثال', 'Example')],
          ['Block', t('component مستقل له معنى لوحده', 'a standalone component that makes sense on its own'), '`.block`', '`.card`'],
          ['Element', t('جزء من الـ block ملوش معنى بره منه', 'a part of the block with no meaning outside it'), '`.block__element`', '`.card__title`'],
          ['Modifier', t('نسخة أو حالة مختلفة من block أو element', 'a variant or state of a block or element'), '`.block--modifier`', '`.card--featured`, `.card__btn--disabled`'],
        ),
        code('html', `
          <article class="card card--featured">
            <img class="card__image" src="koshary.jpg" alt="طبق كشري">
            <div class="card__body">
              <h3 class="card__title">كشري التحرير</h3>
              <p class="card__price">45 جنيه</p>
              <button class="card__btn card__btn--primary">اطلب</button>
            </div>
          </article>
        `, {
          notes: [
            [1, 'الـ modifier دايماً بيتحط **جنب** الـ class الأساسية، مش بداله.', 'A modifier is always added **next to** the base class, never instead of it.'],
            [4, '`card__title` مش `card__body__title` — الـ elements مسطحة حتى لو الـ HTML متداخل.', '`card__title`, not `card__body__title` — elements are flat even when the HTML is nested.'],
          ],
        }),
        code('css', `
          .card { border-radius: 12px; background: var(--surface); }
          .card--featured { outline: 2px solid var(--accent); }

          .card__image { inline-size: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
          .card__title { margin: 0; font-size: 1.125rem; }
          .card__btn { padding: 0.5rem 1rem; }
          .card__btn--primary { background: var(--accent); color: white; }
        `, {
          notes: [[1, 'كل selector = class واحدة → specificity (0,1,0) للكل. مفيش حد بيكسب حد بالـ specificity، الترتيب بس هو اللي بيحكم.', 'Every selector is a single class → specificity (0,1,0) everywhere. Nobody wins by specificity; only source order decides.']],
        }),
        p(
          "مع Sass الـ `&` بيخلي الكتابة أقصر، بس الـ output لسه class واحدة مسطحة:",
          "With Sass, `&` shortens the source, but the output is still a single flat class:",
        ),
        code('scss', `
          .card {
            border-radius: 12px;

            &__title { font-size: 1.125rem; }    // → .card__title
            &--featured { outline: 2px solid; }  // → .card--featured

            // ⚠ only nest a real modifier relationship:
            &--featured &__title { color: var(--accent); } // → .card--featured .card__title
          }
        `, {
          notes: [[8, 'ده الاستثناء الوحيد المقبول للـ nesting: element بيتغير لما الـ block عليه modifier.', 'The one acceptable nesting: an element changes when its block has a modifier.']],
        }),
        mistake(
          "غلطة شائعة: `.card__body__title__icon`. ده بيعكس شكل الـ HTML بالظبط ويتكسر مع أي تغيير. لو الـ element كبر وبقى له elements جواه، يبقى غالباً **block جديد** (`.price-tag` جوه `.card`). ده اسمه **mix**: `<div class=\"card__footer price-tag\">`.",
          "Common mistake: `.card__body__title__icon`. It mirrors the HTML exactly and breaks on any change. If an element grows its own elements, it is probably a **new block** (`.price-tag` inside `.card`). That is called a **mix**: `<div class=\"card__footer price-tag\">`.",
        ),
        tip(
          "للـ states اللي بتتغير بـ JavaScript، فرق كتير بتستخدم classes زي `is-open` و `is-loading`، أو أحسن: الـ ARIA attributes نفسها `[aria-expanded=\"true\"]`. كده الـ style والـ accessibility مربوطين ببعض ومش ممكن يختلفوا.",
          "For JavaScript-driven state many teams use `is-open` / `is-loading` classes, or better, the ARIA attributes themselves: `[aria-expanded=\"true\"]`. Styling and accessibility are then tied together and cannot drift apart.",
        ),
      ]),

      // ─────────────── 3
      sec('css-modules', t('الـ CSS Modules والـ scoping التلقائي', 'CSS Modules and automatic scoping'), [
        p(
          "الـ BEM بيعتمد على إن الكل يلتزم بالـ convention. الـ **CSS Modules** بيخلي الـ tooling (Vite، webpack، Next.js) يعمل ده لوحده: أي ملف اسمه `*.module.css` الـ class names اللي فيه بتتحول لأسماء **unique** وقت الـ build، وبتستوردها في الـ JS كـ object.",
          "BEM relies on everyone following the convention. **CSS Modules** lets the tooling (Vite, webpack, Next.js) do it for you: in any `*.module.css` file, class names are rewritten to **unique** names at build time, and you import them into JS as an object.",
        ),
        code('css', `
          /* Button.module.css */
          .button { padding: 0.5rem 1rem; border-radius: 8px; }
          .primary { background: #2563eb; color: white; }
          .danger { composes: button; background: #dc2626; color: white; }
        `, {
          notes: [[4, '`composes` بيضيف class `button` تلقائياً لما تستخدم `danger` — زي inheritance للـ classes.', '`composes` automatically adds the `button` class whenever `danger` is used — class-level inheritance.']],
        }),
        code('tsx', `
          import styles from './Button.module.css';

          export function Button({ variant = 'primary', children }: { variant?: 'primary' | 'danger'; children: React.ReactNode }) {
            const cls = variant === 'danger' ? styles.danger : \`\${styles.button} \${styles.primary}\`;
            return <button className={cls}>{children}</button>;
          }
        `, {
          notes: [
            [1, '`styles` ده object: `{ button: \"_button_x7f2a_1\", primary: \"_primary_x7f2a_5\", ... }`.', '`styles` is an object: `{ button: \"_button_x7f2a_1\", primary: \"_primary_x7f2a_5\", ... }`.'],
            [4, 'لو كتبت `styles.primry` غلط هيطلع `undefined` — مع TypeScript plugin تقدر تمسك ده وقت الكتابة.', 'A typo like `styles.primry` yields `undefined` — a TypeScript plugin can catch it while typing.'],
          ],
          output: '<button class="_button_x7f2a_1 _primary_x7f2a_5">…</button>',
        }),
        diagram(`
          flowchart LR
            A["Button.module.css: .button"] --> B["bundler: Vite / webpack"]
            B --> C["generated CSS: ._button_x7f2a_1"]
            B --> D["JS export: styles.button"]
            D --> E["className in JSX"]
            C --> F["browser matches unique class"]
            E --> F
        `, t('الـ CSS Modules بيحول الأسماء وقت الـ build', 'CSS Modules rewrites names at build time')),
        ul(
          ["`:global(.dark) .button {}` بيسيبك تشاور على class عامة من جوه الـ module.", "`:global(.dark) .button {}` lets you target a global class from inside a module."],
          ["الـ element selectors (`h1`، `a`) **مش** بتتعملها scope — الـ scoping للـ classes والـ ids والـ keyframes بس.", "Element selectors (`h1`, `a`) are **not** scoped — scoping applies only to classes, ids and keyframes."],
          ["في Angular مش محتاج CSS Modules: الـ **View Encapsulation** (الـ default `Emulated`) بيعمل نفس الفكرة بـ attributes زي `[_ngcontent-abc]`. شوف [[angular]].", "In Angular you do not need CSS Modules: **View Encapsulation** (default `Emulated`) does the same with attributes like `[_ngcontent-abc]`. See [[angular]]."],
        ),
        h('الـ scoping من جوه الـ CSS نفسه: @layer و @scope', 'Scoping in CSS itself: @layer and @scope'),
        p(
          "الـ `@layer` بيحل مشكلة الترتيب: انت بتعلن ترتيب الـ layers مرة واحدة، والـ layer اللي بعد **بيكسب دايماً** بغض النظر عن الـ specificity. يعني `.btn` في layer `components` بتكسب `#sidebar a` في layer `base`.",
          "`@layer` solves ordering: you declare layer order once, and a later layer **always wins**, regardless of specificity. So `.btn` in the `components` layer beats `#sidebar a` in the `base` layer.",
        ),
        code('css', `
          @layer reset, base, components, utilities;

          @layer base {
            a { color: var(--link); }
            #sidebar a { color: gray; }          /* high specificity... */
          }
          @layer components {
            .btn { color: white; }               /* ...still loses to this */
          }
          @layer utilities {
            .text-center { text-align: center; }
          }

          /* unlayered styles beat ALL layers */
          @import url('vendor.css') layer(vendor);
        `, {
          notes: [
            [1, 'السطر ده بيحدد الأولوية: reset أضعف حاجة و utilities أقوى حاجة.', 'This line sets priority: reset is weakest, utilities strongest.'],
            [14, 'تقدر تحط CSS مكتبة خارجية في layer عشان تقدر تـ override عليها بسهولة.', 'You can put third-party CSS in a layer so it is trivially overridable.'],
          ],
        }),
        version(
          "`@layer` مدعوم في كل المتصفحات الحديثة من 2022. `@scope` (اللي بيحدد بداية ونهاية للـ selector زي `@scope (.card) to (.card__content)`) مدعوم في Chromium 118+ و Safari 17.4+ ونزل في Firefox متأخر — راجع caniuse قبل ما تعتمد عليه في production.",
          "`@layer` is supported in all modern browsers since 2022. `@scope` (which bounds a selector with a start and end, e.g. `@scope (.card) to (.card__content)`) is supported in Chromium 118+ and Safari 17.4+ and arrived later in Firefox — check caniuse before relying on it in production.",
        ),
        warn(
          "خلي بالك من حاجة مش متوقعة: الـ styles اللي **مش** جوه أي layer بتكسب كل الـ layers. لو حطيت الـ components في layer ونسيت reset قديم بره، الـ reset هيكسب.",
          "Watch out for a surprising rule: styles **not** in any layer beat every layer. If you layer your components but leave an old reset unlayered, the reset wins.",
        ),
      ]),

      // ─────────────── 4
      sec('utility-vs-component', t('Utility CSS مقابل Component CSS وتنظيم الملفات', 'Utility vs component CSS and file organization'), [
        p(
          "فيه مدرستين كبار. الـ **component CSS** (BEM، CSS Modules): كل component له class بمعنى (`.card`) والـ styles كلها في الـ CSS. الـ **utility-first** (Tailwind، شوف [[tailwind]]): classes صغيرة كل واحدة بتعمل حاجة واحدة (`p-4`، `flex`، `text-center`) وبتركبهم في الـ HTML.",
          "There are two big schools. **Component CSS** (BEM, CSS Modules): each component has a semantic class (`.card`) and all styles live in CSS. **Utility-first** (Tailwind, see [[tailwind]]): tiny single-purpose classes (`p-4`, `flex`, `text-center`) composed in the HTML.",
        ),
        code('html', `
          <!-- component CSS -->
          <button class="btn btn--primary">احجز</button>

          <!-- utility-first -->
          <button class="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 focus-visible:outline-2">احجز</button>
        `),
        table(
          [t('المعيار', 'Criterion'), 'Component CSS (BEM / Modules)', 'Utility-first (Tailwind)'],
          [t('حجم الـ CSS', 'CSS size'), t('بيكبر مع كل component جديد', 'grows with every new component'), t('بيثبت تقريباً — نفس الـ utilities بتتكرر', 'plateaus — the same utilities are reused')],
          [t('قراءة الـ HTML', 'HTML readability'), t('نضيف ومعبّر', 'clean and semantic'), t('طويل ومزدحم', 'long and noisy')],
          [t('إعادة الاستخدام', 'Reuse'), t('بالـ class', 'via the class'), t('بالـ component في React/Angular', 'via the framework component')],
          [t('الـ design consistency', 'Design consistency'), t('محتاج discipline و variables', 'needs discipline and variables'), t('مفروضة من الـ scale (spacing، colors)', 'enforced by the scale (spacing, colours)')],
          [t('مسح الكود الميت', 'Deleting dead code'), t('صعب في CSS عادي، سهل مع Modules', 'hard in global CSS, easy with Modules'), t('تلقائي — امسح الـ HTML تمسح الـ style', 'automatic — delete the markup, the style goes')],
          [t('مناسب لـ', 'Good for'), t('design systems، محتوى CMS، theming معقد', 'design systems, CMS content, complex theming'), t('apps فيها components كتير وفريق سريع', 'component-heavy apps and fast-moving teams')],
        ),
        info(
          "في الواقع أغلب المشاريع **hybrid**: utilities للـ layout والـ spacing، وcomponent classes للحاجات المعقدة (rich text من CMS، charts، third-party widgets). والـ `@layer utilities` في الآخر بيضمن إن الـ utility تكسب دايماً.",
          "In practice most projects are **hybrid**: utilities for layout and spacing, component classes for complex pieces (CMS rich text, charts, third-party widgets). Putting `@layer utilities` last guarantees utilities always win.",
        ),
        h('تنظيم الملفات (ITCSS-style)', 'File organization (ITCSS-style)'),
        p(
          "فكرة **ITCSS** (Inverted Triangle) إنك ترتب الـ CSS من **الأعم والأضعف** للـ **الأخص والأقوى** — وده بالظبط اللي `@layer` بيعمله رسمياً:",
          "The **ITCSS** (Inverted Triangle) idea: order CSS from **most generic and weakest** to **most specific and strongest** — exactly what `@layer` now formalizes:",
        ),
        code('text', `
          styles/
          ├── settings/   tokens.css      → :root { --color-*, --space-*, --radius-* }
          ├── base/       reset.css       → box-sizing, margin reset
          │               typography.css  → body, h1–h6, a
          ├── layout/     container.css   → .container, .stack, .cluster
          ├── components/ card.css        → .card, .card__*
          │               button.css      → .btn, .btn--*
          ├── utilities/  utilities.css   → .visually-hidden, .text-center
          └── main.css    → @layer order + @import each file into its layer
        `),
        code('css', `
          /* main.css */
          @layer settings, base, layout, components, utilities;

          @import url('settings/tokens.css') layer(settings);
          @import url('base/reset.css') layer(base);
          @import url('components/card.css') layer(components);
          @import url('utilities/utilities.css') layer(utilities);
        `),
        best(
          "في الـ apps اللي مبنية بـ components (React/Angular)، الأفضل تحط الـ CSS **جنب** الـ component (`Card.tsx` + `Card.module.css`) — **colocation**. لو مسحت الـ component بتمسح الـ CSS بتاعه معاه، وده بيقضي على الـ append-only CSS. ملفات الـ global تبقى للـ tokens والـ reset بس.",
          "In component-based apps (React/Angular), keep CSS **next to** the component (`Card.tsx` + `Card.module.css`) — **colocation**. Deleting the component deletes its CSS, killing append-only CSS. Keep global files for tokens and reset only.",
        ),
      ]),

      // ─────────────── 5
      sec('accessibility', t('الـ CSS والـ Accessibility', 'CSS and accessibility'), [
        p(
          "الـ CSS ممكن يخلي موقع HTML سليم 100% **مش accessible** في سطر واحد. أهم 4 حاجات تخلي بالك منها:",
          "CSS can make a perfectly semantic HTML page **inaccessible** in a single line. The four things to watch most closely:",
        ),
        h('1) الـ focus لازم يبان', '1) Focus must be visible'),
        code('css', `
          /* ❌ the most harmful line in CSS */
          *:focus { outline: none; }

          /* ✅ visible ring for keyboard users, none for mouse clicks */
          :focus-visible {
            outline: 3px solid var(--focus-ring, #2563eb);
            outline-offset: 2px;
          }
          .btn:focus:not(:focus-visible) { outline: none; }
        `, {
          notes: [
            [2, 'اللي بيستخدم keyboard (أو screen reader، أو إيده مكسورة) مش هيعرف هو واقف فين في الصفحة.', 'Keyboard users (screen reader users, someone with a broken arm) can no longer tell where they are on the page.'],
            [5, '`:focus-visible` المتصفح بيفعّله بس لما الـ focus يجي من الـ keyboard أو لما الـ element محتاج كتابة (input).', 'The browser applies `:focus-visible` only when focus comes from the keyboard or for text-entry elements (inputs).'],
            [7, '`outline` أحسن من `box-shadow` لأنه بيفضل ظاهر في Windows High Contrast (forced-colors).', '`outline` beats `box-shadow` because it survives Windows High Contrast (forced colours).'],
          ],
        }),
        h('2) الـ contrast', '2) Contrast'),
        table(
          [t('النوع', 'Type'), t('أقل نسبة (WCAG AA)', 'Minimum ratio (WCAG AA)')],
          [t('نص عادي', 'Normal text'), '4.5 : 1'],
          [t('نص كبير (24px، أو 18.66px bold)', 'Large text (24px, or 18.66px bold)'), '3 : 1'],
          [t('مكونات الـ UI والـ focus ring والأيقونات المهمة', 'UI components, focus rings, meaningful icons'), '3 : 1'],
        ),
        p(
          "الرمادي الفاتح `#999` على أبيض نسبته حوالي 2.8:1 — **فاشل** للنص العادي. افحص بـ DevTools (Chrome بيعرض الـ ratio في الـ color picker) أو Lighthouse. ومتعتمدش على **اللون لوحده** عشان توصّل معلومة: حقل غلط لازم يبقى له أيقونة أو رسالة مش بس border أحمر.",
          "Light grey `#999` on white is about 2.8:1 — a **fail** for body text. Check with DevTools (Chrome shows the ratio in the colour picker) or Lighthouse. And never rely on **colour alone**: an invalid field needs an icon or message, not just a red border.",
        ),
        h('3) الحركة: prefers-reduced-motion', '3) Motion: prefers-reduced-motion'),
        code('css', `
          /* motion only for people who did not ask to reduce it */
          @media (prefers-reduced-motion: no-preference) {
            .drawer { transition: transform 300ms ease-out; }
            .hero { animation: parallax 8s linear infinite; }
          }

          /* safety net for everything else */
          @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after {
              animation-duration: 0.01ms !important;
              animation-iteration-count: 1 !important;
              transition-duration: 0.01ms !important;
              scroll-behavior: auto !important;
            }
          }
        `, {
          notes: [
            [2, 'أسلوب "motion as enhancement": الحركة بتتضاف بس لو المستخدم ماطلبش يقللها.', 'The "motion as enhancement" approach: motion is added only if the user has not asked to reduce it.'],
            [10, '0.01ms مش 0 عشان أي JS مستني `animationend` أو `transitionend` يفضل يشتغل.', '0.01ms rather than 0 so any JS waiting for `animationend` / `transitionend` still fires.'],
          ],
        }),
        p(
          "ده **واحد من الاستخدامات القليلة المقبولة لـ `!important`** — هو user preference لازم يكسب أي style. الحركات الكبيرة (parallax، zoom) ممكن تعمل دوخة فعلية لناس عندهم vestibular disorders. اتكلمنا عن ده في [[css-transitions-animations]].",
          "This is **one of the few legitimate uses of `!important`** — a user preference that must beat any style. Large motion (parallax, zoom) can cause real nausea for people with vestibular disorders. We covered this in [[css-transitions-animations]].",
        ),
        h('4) متخبيش المحتوى غلط', '4) Do not hide content the wrong way'),
        code('css', `
          /* visible to screen readers, invisible on screen */
          .visually-hidden {
            position: absolute !important;
            inline-size: 1px; block-size: 1px;
            padding: 0; margin: -1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
            border: 0;
          }
        `, {
          notes: [[1, 'للـ labels والنصوص اللي الـ screen reader محتاجها، زي "فتح القائمة" جنب أيقونة ☰. `display: none` و `visibility: hidden` بيخبوا العنصر عن الـ screen reader كمان.', 'For labels and text screen readers need, such as "Open menu" next to a ☰ icon. `display: none` and `visibility: hidden` also hide the element from screen readers.']],
        }),
        ul(
          ["**Target size**: WCAG 2.2 (AA) بيطلب 24×24px على الأقل للـ targets؛ 44×44px أحسن على الموبايل.", "**Target size**: WCAG 2.2 (AA) requires at least 24×24px targets; 44×44px is better on mobile."],
          ["**Zoom**: استخدم `rem` للـ font-size عشان يحترم إعداد المستخدم، ومتعملش `user-scalable=no`.", "**Zoom**: use `rem` for font sizes so user settings are respected, and never set `user-scalable=no`."],
          ["**forced-colors**: في Windows High Contrast الـ backgrounds والـ shadows بتتشال — استخدم `border` أو `outline` شفاف (`outline: 2px solid transparent`) يظهر هناك.", "**forced-colors**: Windows High Contrast removes backgrounds and shadows — use a `border` or transparent `outline` (`outline: 2px solid transparent`) that shows up there."],
          ["**الترتيب البصري = ترتيب الـ DOM**: `order` في flex و `grid-area` بيغيروا الشكل بس، الـ Tab بيمشي على الـ DOM. شوف [[html]].", "**Visual order = DOM order**: flex `order` and `grid-area` change only appearance; Tab follows the DOM. See [[html]]."],
        ),
      ]),

      // ─────────────── 6
      sec('playground', t('جرّب: component بـ BEM و accessible', 'Try it: an accessible BEM component'), [
        p(
          "الـ playground ده فيه card بـ BEM، modifier بيتفعل من JS عن طريق `aria-pressed` (مش class منفصلة)، `:focus-visible` (دوس Tab عشان تشوفه)، وحركة بتتلغي لو الـ OS عليه reduce motion.",
          "This playground has a BEM card, a modifier toggled from JS through `aria-pressed` (not a separate class), `:focus-visible` (press Tab to see it), and motion that disappears under OS reduce-motion.",
        ),
        playground({
          title: t('Card بـ BEM + focus-visible + reduced motion', 'BEM card + focus-visible + reduced motion'),
          html: `
            <div class="menu">
              <article class="dish dish--featured">
                <h3 class="dish__title">كشري التحرير</h3>
                <p class="dish__price">45 جنيه</p>
                <button class="dish__fav" aria-pressed="false">
                  <span aria-hidden="true">♡</span>
                  <span class="visually-hidden">ضيف للمفضلة</span>
                </button>
              </article>
              <article class="dish">
                <h3 class="dish__title">فول بالزيت الحار</h3>
                <p class="dish__price">20 جنيه</p>
                <button class="dish__fav" aria-pressed="false">
                  <span aria-hidden="true">♡</span>
                  <span class="visually-hidden">ضيف للمفضلة</span>
                </button>
              </article>
            </div>
          `,
          css: `
            @layer base, components, utilities;

            @layer base {
              :root { --accent: #b45309; --text: #1f2937; --muted: #4b5563; --focus: #1d4ed8; }
              body { margin: 0; padding: 16px; font-family: system-ui; direction: rtl; color: var(--text); background: #fafaf9; }
              :focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
            }

            @layer components {
              .menu { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
              .dish { position: relative; padding: 16px; border-radius: 12px; background: white; border: 1px solid #e5e7eb; }
              .dish--featured { border: 2px solid var(--accent); }
              .dish__title { margin: 0 0 4px; font-size: 1.1rem; }
              .dish__price { margin: 0; color: var(--muted); }
              .dish__fav {
                position: absolute; inset-block-start: 8px; inset-inline-end: 8px;
                min-inline-size: 44px; min-block-size: 44px;
                border: 1px solid #d1d5db; border-radius: 50%; background: white;
                font-size: 1.25rem; cursor: pointer;
              }
              .dish__fav[aria-pressed="true"] { background: var(--accent); color: white; border-color: var(--accent); }

              @media (prefers-reduced-motion: no-preference) {
                .dish__fav { transition: transform 150ms ease-out, background-color 150ms; }
                .dish__fav:active { transform: scale(0.9); }
              }
            }

            @layer utilities {
              .visually-hidden {
                position: absolute; inline-size: 1px; block-size: 1px; margin: -1px;
                overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0;
              }
            }
          `,
          js: `
            document.querySelectorAll('.dish__fav').forEach(function (btn) {
              btn.addEventListener('click', function () {
                var on = btn.getAttribute('aria-pressed') === 'true';
                btn.setAttribute('aria-pressed', String(!on));
                btn.querySelector('[aria-hidden]').textContent = on ? '♡' : '♥';
                var title = btn.closest('.dish').querySelector('.dish__title').textContent;
                console.log(title + ' → favourite: ' + !on);
              });
            });
          `,
        }),
        tip(
          "جرب تمسح سطر `:focus-visible` وتدوس Tab — هتلاحظ إنك مش عارف انت فين. وجرب تشيل `@layer` وتحط `.dish .dish__fav { background: red }` في الآخر عشان تشوف الـ specificity بتكسب إزاي من غير layers.",
          "Try deleting the `:focus-visible` line and pressing Tab — you lose track of where you are. Then remove the `@layer` blocks and add `.dish .dish__fav { background: red }` at the end to see specificity winning without layers.",
        ),
      ]),

      // ─────────────── 7
      sec('best-practices', t('Best practices والأخطاء الشائعة', 'Best practices and common mistakes'), [
        ol(
          ["**Specificity واطية ومسطحة**: class واحدة في الغالب. مفيش IDs في الـ CSS. مفيش nesting أعمق من مستوى واحد.", "**Low, flat specificity**: usually a single class. No IDs in CSS. No nesting deeper than one level."],
          ["**Design tokens في variables**: كل الألوان والمسافات والـ radii من `:root` — مفيش `#3b82f6` متكرر في 40 ملف. شوف [[css-variables-functions]].", "**Design tokens as variables**: all colours, spacing and radii come from `:root` — no `#3b82f6` repeated across 40 files. See [[css-variables-functions]]."],
          ["**متربطش الـ style بالـ HTML structure**: `.nav__link` أحسن من `nav ul li a`.", "**Do not couple styles to HTML structure**: `.nav__link` beats `nav ul li a`."],
          ["**افصل الـ JS hooks عن الـ styling**: استخدم `data-*` أو `js-` prefix للـ selectors بتاعة JS عشان حد يغير الـ class من غير ما يكسر الـ behavior.", "**Separate JS hooks from styling**: use `data-*` or a `js-` prefix for JS selectors so restyling never breaks behaviour."],
          ["**Logical properties**: `margin-inline-start` بدل `margin-left` — بتشتغل تلقائي مع RTL والعربي.", "**Logical properties**: `margin-inline-start` instead of `margin-left` — works automatically with RTL and Arabic."],
          ["**Lint**: Stylelint مع `stylelint-config-standard` وقاعدة `selector-max-specificity` و `selector-class-pattern` للـ BEM.", "**Lint**: Stylelint with `stylelint-config-standard` plus `selector-max-specificity` and `selector-class-pattern` rules for BEM."],
          ["**Mobile-first**: الـ base styles للموبايل والـ `min-width` media queries بتضيف. شوف [[responsive]].", "**Mobile-first**: base styles target mobile and `min-width` media queries add on top. See [[responsive]]."],
        ),
        code('json', `
          {
            "extends": ["stylelint-config-standard"],
            "rules": {
              "selector-max-id": 0,
              "selector-max-specificity": "0,2,0",
              "declaration-no-important": true,
              "selector-class-pattern": "^[a-z][a-z0-9-]*(__[a-z0-9-]+)?(--[a-z0-9-]+)?$"
            }
          }
        `, {
          title: t('.stylelintrc.json — بيفرض BEM و specificity واطية', '.stylelintrc.json — enforcing BEM and low specificity'),
          notes: [[7, 'regex بيقبل `block`، `block__element`، `block--modifier`، و `block__element--modifier`.', 'The regex accepts `block`, `block__element`, `block--modifier` and `block__element--modifier`.']],
        }),
        mistake(
          "استخدام `!important` عشان تكسب خناقة specificity. ده بيأجل المشكلة بس: اللي بعدك هيحتاج `!important` أقوى. الحل الصح: خفّض الـ selector التاني، أو استخدم `@layer`. الاستثناءات المقبولة: utilities و reduced-motion.",
          "Using `!important` to win a specificity fight. It only postpones the problem: the next person needs a stronger `!important`. The real fix: lower the other selector, or use `@layer`. Acceptable exceptions: utilities and reduced-motion.",
        ),
        mistake(
          "تسمية الـ classes بالشكل مش بالمعنى: `.red-text` أو `.left-box`. بكرة الـ design يتغير والـ class `.red-text` تبقى زرقا. سمّي بالدور: `.alert__message`، `.sidebar`.",
          "Naming classes by appearance instead of purpose: `.red-text` or `.left-box`. Tomorrow the design changes and `.red-text` is blue. Name by role: `.alert__message`, `.sidebar`.",
        ),
        mistake(
          "`outline: none` على الأزرار والـ links عشان \"الشكل يبقى أحلى\" من غير بديل. ده بيفشّل WCAG 2.4.7 (Focus Visible) مباشرة.",
          "`outline: none` on buttons and links \"to look cleaner\" with no replacement. That directly fails WCAG 2.4.7 (Focus Visible).",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي اسم BEM صح لعنوان جوه body جوه card؟', 'Which is the correct BEM name for a title inside a body inside a card?'),
        options: ['.card__body__title', '.card__title', '.card-body-title', '.card .body .title'],
        answer: 1,
        explanation: t('الـ elements في BEM مسطحة: بتتنسب للـ block بس مهما كان الـ HTML متداخل. `card__body__title` بيعكس الـ DOM وبيتكسر مع أي تغيير.', 'BEM elements are flat: they belong to the block only, however deeply the HTML nests. `card__body__title` mirrors the DOM and breaks on any change.'),
        difficulty: 'beginner',
      },
      {
        q: t('في `@layer base, components;` — مين بيكسب: `#nav a` في base ولا `.link` في components؟', 'With `@layer base, components;` — which wins: `#nav a` in base or `.link` in components?'),
        options: [t('`#nav a` لأن الـ specificity بتاعته أعلى', '`#nav a` because its specificity is higher'), t('`.link` لأن layer الـ components جاي بعد', '`.link` because the components layer comes later'), t('اللي مكتوب آخر في الملف', 'whichever is written last in the file'), t('الاتنين بيتطبقوا مع بعض', 'both apply together')],
        answer: 1,
        explanation: t('ترتيب الـ layers بيتحسب قبل الـ specificity في الـ cascade. الـ specificity بتفرق بس جوه نفس الـ layer.', 'Layer order is resolved before specificity in the cascade. Specificity only matters within the same layer.'),
        difficulty: 'intermediate',
      },
      {
        q: t('CSS Modules بيعمل scope لأنهي selectors؟', 'Which selectors does CSS Modules scope?'),
        options: [t('كل الـ selectors بما فيها `h1` و `p`', 'all selectors including `h1` and `p`'), t('الـ classes والـ ids والـ keyframes', 'classes, ids and keyframes'), t('الـ ids بس', 'ids only'), t('ولا حاجة، ده runtime CSS-in-JS', 'none — it is runtime CSS-in-JS')],
        answer: 1,
        explanation: t('الـ CSS Modules بيعيد تسمية الـ classes والـ ids والـ animation names وقت الـ build. الـ element selectors بتفضل global، فـ `h1 {}` في module هتأثر على كل الصفحة.', 'CSS Modules renames classes, ids and animation names at build time. Element selectors stay global, so `h1 {}` inside a module affects the whole page.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه أقل contrast ratio لنص عادي حسب WCAG AA؟', 'What is the minimum contrast ratio for normal text under WCAG AA?'),
        options: ['3:1', '4.5:1', '7:1', '2:1'],
        answer: 1,
        explanation: t('4.5:1 للنص العادي، 3:1 للنص الكبير ومكونات الـ UI، و 7:1 هو مستوى AAA.', '4.5:1 for normal text, 3:1 for large text and UI components; 7:1 is the AAA level.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `:focus-visible` أحسن من `:focus` لرسم الـ focus ring؟', 'Why is `:focus-visible` better than `:focus` for drawing a focus ring?'),
        options: [t('أسرع في الأداء', 'it is faster'), t('بيظهر لمستخدمي الـ keyboard من غير ما يضايق اللي بيدوس بالماوس', 'it shows for keyboard users without bothering mouse clickers'), t('بيشتغل على الـ divs بس', 'it only works on divs'), t('بيخفي الـ outline للـ screen readers', 'it hides the outline from screen readers')],
        answer: 1,
        explanation: t('المتصفح بيستخدم heuristics: focus من keyboard أو على input → visible. ضغطة ماوس على زرار → مش visible. فبتدي الـ ring لمن يحتاجه بس، وده بيشيل حجة `outline: none`.', 'The browser uses heuristics: keyboard focus or text inputs → visible; a mouse click on a button → not. The ring appears only for those who need it, removing the excuse for `outline: none`.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('حوّل CSS متداخل لـ BEM', 'Refactor nested CSS into BEM'),
        difficulty: 'intermediate',
        requirements: [
          t('حوّل `.header nav ul li a` و `.header nav ul li a.active` و `.header .logo img` لـ BEM', 'Convert `.header nav ul li a`, `.header nav ul li a.active` and `.header .logo img` into BEM'),
          t('كل selector لازم يبقى class واحدة (أو block + modifier بس)', 'Every selector must be a single class (or block + modifier only)'),
          t('الـ link النشط يستخدم `aria-current="page"` بدل class', 'The active link uses `aria-current="page"` instead of a class'),
          t('ضيف focus-visible واضح للـ links', 'Add a clear focus-visible style for links'),
        ],
        hints: [
          t('فكر: هل الـ nav block لوحده ولا element جوه header؟', 'Think: is the nav its own block or an element of header?'),
          t('الـ attribute selector `[aria-current="page"]` specificity بتاعه زي class.', 'The attribute selector `[aria-current="page"]` has class-level specificity.'),
        ],
        expected: t('CSS كل selectors فيه specificity بين (0,1,0) و (0,2,0)، ومفيش element selectors.', 'CSS where every selector is between (0,1,0) and (0,2,0), with no element selectors.'),
        solution: {
          lang: 'css',
          code: `/* HTML:
<header class="site-header">
  <a class="site-header__logo" href="/"><img class="site-header__logo-img" src="logo.svg" alt="الرئيسية"></a>
  <nav class="main-nav" aria-label="Main">
    <ul class="main-nav__list">
      <li><a class="main-nav__link" href="/menu" aria-current="page">المنيو</a></li>
      <li><a class="main-nav__link" href="/offers">العروض</a></li>
    </ul>
  </nav>
</header> */

.site-header { display: flex; align-items: center; justify-content: space-between; padding-inline: 1rem; }
.site-header__logo-img { block-size: 40px; }

.main-nav__list { display: flex; gap: 1rem; margin: 0; padding: 0; list-style: none; }
.main-nav__link { color: var(--text); text-decoration: none; padding: 0.5rem; }
.main-nav__link:hover { text-decoration: underline; }
.main-nav__link[aria-current="page"] { font-weight: 700; border-block-end: 2px solid var(--accent); }
.main-nav__link:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }`,
        },
        explanation: t(
          'الـ nav بقى block مستقل (`main-nav`) لأنه ممكن يتنقل للـ footer أو drawer على الموبايل. الـ `aria-current` بيخدم الـ screen reader والـ style في نفس الوقت، فمستحيل يبقى الـ link "نشط" شكلاً بس مش للـ assistive tech.',
          'The nav became its own block (`main-nav`) because it could move to the footer or a mobile drawer. `aria-current` serves the screen reader and the styling at once, so a link can never look active while being inactive for assistive tech.',
        ),
      },
      {
        title: t('نظّم stylesheet بـ @layer', 'Organize a stylesheet with @layer'),
        difficulty: 'advanced',
        requirements: [
          t('اعمل 5 layers: reset, tokens, base, components, utilities', 'Create five layers: reset, tokens, base, components, utilities'),
          t('حط CSS مكتبة خارجية (`datepicker.css`) في layer تحت الـ components عشان تقدر تـ override عليها', 'Put third-party CSS (`datepicker.css`) in a layer below components so you can override it'),
          t('ضيف reduced-motion safety net في المكان الصح', 'Add a reduced-motion safety net in the right place'),
        ],
        hints: [t('افتكر إن الـ unlayered styles بتكسب كل الـ layers.', 'Remember that unlayered styles beat every layer.')],
        solution: {
          lang: 'css',
          code: `@layer reset, tokens, vendor, base, components, utilities;

@import url('datepicker.css') layer(vendor);

@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
  body { margin: 0; }
}

@layer tokens {
  :root { --space-2: 0.5rem; --space-4: 1rem; --accent: #2563eb; --focus: #1d4ed8; }
}

@layer base {
  body { font: 1rem/1.6 system-ui, sans-serif; }
  :focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
}

@layer components {
  /* beats anything in vendor even with lower specificity */
  .datepicker__day--selected { background: var(--accent); }
}

@layer utilities {
  .visually-hidden { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
}

/* unlayered on purpose: a user preference must win over every layer */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}`,
        },
        explanation: t(
          'الـ vendor جه قبل base و components، فأي class عندنا بتكسبه من غير ما نعلي الـ specificity. والـ reduced-motion سايبينه unlayered عن قصد عشان يبقى أقوى حاجة في الملف.',
          'vendor sits before base and components, so any of our classes overrides it without raising specificity. The reduced-motion block is deliberately unlayered so it is the strongest rule in the file.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين BEM و CSS Modules؟ وإمتى تختار كل واحد؟', 'What is the difference between BEM and CSS Modules, and when would you choose each?'),
        a: t(
          'الاتنين بيحلوا مشكلة الـ global namespace. BEM **convention** بشرية: الأسماء unique لأننا متفقين على `block__element--modifier` — مفيش tooling، وبتشتغل في أي مكان (WordPress، HTML عادي، CMS). CSS Modules **tooling**: الـ bundler بيعمل hash للأسماء، فالـ collision مستحيلة والـ dead code بيتمسح مع الـ component. اختار Modules في React/Next مع bundler، و BEM لما الـ CSS بيتشارك بره الـ JS أو بيستهلكه backend templates. وممكن تجمعهم: BEM-ish naming جوه module.',
          'Both solve the global namespace problem. BEM is a human **convention**: names are unique because we agree on `block__element--modifier` — no tooling, works anywhere (WordPress, plain HTML, CMS). CSS Modules is **tooling**: the bundler hashes names, so collisions are impossible and dead CSS disappears with the component. Choose Modules in React/Next with a bundler; choose BEM when CSS is shared outside JS or consumed by server templates. You can combine them: BEM-ish naming inside a module.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('Angular بيعمل إيه بدل CSS Modules؟', 'What does Angular do instead of CSS Modules?')],
      },
      {
        q: t('فريقك عنده 30 `!important` ومحدش عارف يغير لون زرار. هتعمل إيه؟', 'Your team has 30 `!important`s and nobody can change a button colour. What do you do?'),
        a: t(
          '1) أحط الـ legacy CSS كله في `@layer legacy` — فجأة أي CSS جديد unlayered أو في layer بعده بيكسبه من غير `!important` (بس خلي بالك: `!important` جوه layer بيعكس الترتيب، فلازم أشيلها تدريجياً). 2) أعرّف tokens في variables. 3) أي component جديد يتكتب بـ BEM/Modules. 4) Stylelint بـ `declaration-no-important` و `selector-max-specificity` يمنع رجوع المشكلة. 5) أنقل الـ components واحد واحد وأمسح القديم — strangler pattern.',
          '1) Wrap all legacy CSS in `@layer legacy` — suddenly any new unlayered or later-layer CSS beats it without `!important` (caveat: `!important` inside a layer reverses layer order, so those must be removed gradually). 2) Define tokens as variables. 3) Write every new component with BEM/Modules. 4) Add Stylelint `declaration-no-important` and `selector-max-specificity` to stop regressions. 5) Migrate components one by one and delete the old CSS — the strangler pattern.',
        ),
        level: 'mid',
        kind: 'scenario',
        mistakes: [t('إنك تقترح rewrite كامل مرة واحدة', 'Proposing a full one-shot rewrite')],
      },
      {
        q: t('المصمم عايز يشيل الـ focus outline عشان "شكله وحش". هترد تقول إيه؟', 'A designer wants to remove the focus outline because "it looks ugly". What do you say?'),
        a: t(
          'مقدرش أشيله من غير بديل — ده WCAG 2.4.7 والـ keyboard users هيتوهوا. الحل: `:focus-visible` فالـ ring بيظهر بس مع الـ keyboard ومش مع الماوس، وأصممه بلون الـ brand و `outline-offset` عشان يبقى شكله حلو، وأتأكد إن الـ contrast بتاعه 3:1 على الأقل. ونستخدم outline مش box-shadow عشان forced-colors mode.',
          'I cannot remove it without a replacement — that fails WCAG 2.4.7 and keyboard users get lost. The fix: `:focus-visible`, so the ring shows for keyboard but not mouse, styled with the brand colour and `outline-offset` so it looks good, with at least 3:1 contrast. Use outline, not box-shadow, so it survives forced-colours mode.',
        ),
        level: 'junior',
        kind: 'scenario',
      },
      {
        q: t('Utility-first ولا component CSS لـ design system هيتستخدم في React و Angular؟', 'Utility-first or component CSS for a design system used by both React and Angular?'),
        a: t(
          'الأساس يبقى **design tokens** في CSS variables (framework-agnostic). فوقيها component CSS بأسماء ثابتة (BEM) أو Web Components عشان الاتنين يستهلكوها بنفس الـ markup. الـ utilities مفيدة جوه كل app للـ layout، بس لو الـ design system نفسه utilities بس هتضطر كل framework يعيد تجميع نفس الـ classes في components، والـ consistency هتضيع. فالإجابة غالباً hybrid: tokens + component classes للـ system، و utilities للـ app.',
          'The foundation is **design tokens** in CSS variables (framework-agnostic). On top, component CSS with stable names (BEM) or Web Components so both frameworks consume the same markup. Utilities are useful inside each app for layout, but if the design system is only utilities, each framework must recompose the same class lists into components and consistency drifts. So the answer is usually hybrid: tokens + component classes for the system, utilities for the apps.',
        ),
        level: 'advanced',
        kind: 'system-design',
      },
    ],
    related: ['css-cascade-specificity', 'css-variables-functions', 'css-transitions-animations', 'tailwind', 'responsive', 'html', 'fe-arch', 'react', 'angular'],
    realWorld: [
      t('GOV.UK Design System بيستخدم BEM بـ prefix (`govuk-button--secondary`) وبيعتبر الـ focus state جزء أساسي من كل component.', 'The GOV.UK Design System uses prefixed BEM (`govuk-button--secondary`) and treats the focus state as a core part of every component.'),
      t('Next.js و Vite بيدعموا CSS Modules من غير أي config — أي ملف `.module.css` بيشتغل على طول.', 'Next.js and Vite support CSS Modules with zero config — any `.module.css` file just works.'),
      t('Tailwind v4 بيحط الـ utilities جوه `@layer utilities` حقيقي، فالـ component CSS بتاعك بيتعامل معاه بنفس قواعد الـ cascade.', 'Tailwind v4 emits utilities inside a real `@layer utilities`, so your component CSS interacts with it through normal cascade rules.'),
      t('قضايا accessibility في المحاكم الأمريكية (ADA) و European Accessibility Act (من 2025) خلّت الـ contrast والـ focus متطلبات قانونية مش رفاهية.', 'US ADA lawsuits and the European Accessibility Act (in force since 2025) have made contrast and focus legal requirements, not niceties.'),
    ],
  },
];
