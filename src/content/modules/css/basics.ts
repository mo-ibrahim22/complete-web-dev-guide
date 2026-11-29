import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const cssBasicsLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1
  {
    id: 'css-syntax-selectors',
    title: t('الـ CSS Syntax والـ Selectors والـ Combinators', 'CSS Syntax, Selectors and Combinators'),
    summary: t(
      'يعني إيه CSS، إزاي تربطه بالصفحة، شكل الـ rule، وكل أنواع الـ selectors: type و class و id و attribute، والـ combinators اللي بتربط بينهم.',
      'What CSS is, how to attach it to a page, the anatomy of a rule, and every selector kind — type, class, id, attribute — plus the combinators that connect them.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['html-document-structure'],
    objectives: [
      t('تكتب CSS rule وتعرف أجزاءها', 'Write a CSS rule and name its parts'),
      t('تعرف التلات طرق لإضافة CSS وأنهي الأحسن', 'Know the three ways to add CSS and which is best'),
      t('تستخدم class و id و attribute selectors', 'Use class, id and attribute selectors'),
      t('تستخدم الـ combinators الأربعة', 'Use the four combinators'),
      t('تقرا الـ selector من اليمين للشمال زي المتصفح', 'Read selectors right-to-left like the browser does'),
    ],
    sections: [
      sec('what', t('يعني إيه CSS؟', 'What is CSS?'), [
        p(
          "بص، الـ HTML بيقول **إيه** المحتوى، والـ CSS (Cascading Style Sheets) بيقول **شكله إيه**: ألوان، خطوط، مسافات، layout، حركة. الفصل ده مهم: نفس الـ HTML ممكن يبقاله أكتر من شكل (dark mode، طباعة، موبايل) من غير ما تلمسه.",
          'HTML says **what** the content is; CSS (Cascading Style Sheets) says **how it looks**: colours, fonts, spacing, layout, motion. This separation matters: the same HTML can have several presentations (dark mode, print, mobile) without touching it.',
        ),
        code('css', `
          /* selector    { property: value; } */
          h1 {
            color: #1e293b;
            font-size: 2rem;
          }
        `, {
          notes: [
            [2, 'الـ selector بيختار العناصر، والـ `{}` اسمها declaration block.', 'The selector picks elements; `{}` is the declaration block.'],
            [3, 'declaration = property + value، وبتخلص بـ `;`.', 'A declaration = property + value, ending with `;`.'],
          ],
        }),
        h('3 طرق تضيف بيها CSS', 'Three ways to add CSS'),
        code('html', `
          <!-- 1. External (الأحسن) -->
          <link rel="stylesheet" href="/styles.css">

          <!-- 2. Internal -->
          <style> p { line-height: 1.6; } </style>

          <!-- 3. Inline (تجنبه) -->
          <p style="color: red">...</p>
        `, {
          notes: [
            [2, 'ملف منفصل: بيتعمله cache، وبيتشارك بين كل الصفحات.', 'A separate file: cached and shared across pages.'],
            [8, 'الـ inline أعلى specificity، وصعب يتعمله override، ومينفعش فيه media queries أو :hover.', 'Inline has top specificity, is hard to override and cannot use media queries or :hover.'],
          ],
        }),
      ]),
      sec('basic-selectors', t('الـ Selectors الأساسية', 'Basic selectors'), [
        table(
          ['Selector', t('مثال', 'Example'), t('بيختار', 'Selects')],
          [t('Universal', 'Universal'), '*', t('كل العناصر', 'Every element')],
          [t('Type', 'Type'), 'p', t('كل الـ p', 'All p elements')],
          ['Class', '.card', t('أي عنصر عليه class="card"', 'Any element with class="card"')],
          ['ID', '#cart', t('العنصر اللي id بتاعه cart', 'The element with id="cart"')],
          [t('Grouping', 'Grouping'), 'h1, h2', t('الاتنين', 'Both')],
          [t('Compound', 'Compound'), 'button.primary', t('button عليه class primary', 'A button that has class primary')],
        ),
        best(
          "استخدم **classes** للـ styling في 95% من الحالات. الـ ID specificity بتاعه عالي جداً وبيعمل مشاكل override، خليه للـ anchors والـ labels والـ JS.",
          'Use **classes** for styling in ~95% of cases. IDs have very high specificity and cause override wars — keep them for anchors, labels and JS.',
        ),
      ]),
      sec('attribute', t('الـ Attribute Selectors', 'Attribute selectors'), [
        table(
          ['Selector', t('المعنى', 'Meaning')],
          ['[disabled]', t('الـ attribute موجود', 'Attribute present')],
          ['[type="email"]', t('القيمة بالظبط', 'Exact value')],
          ['[href^="https"]', t('بتبدأ بـ', 'Starts with')],
          ['[href$=".pdf"]', t('بتنتهي بـ', 'Ends with')],
          ['[class*="btn"]', t('فيها', 'Contains')],
          ['[lang|="ar"]', t('ar أو ar-...', 'ar or ar-…')],
          ['[data-x="a" i]', t('من غير حساسية لحالة الحروف', 'Case-insensitive')],
        ),
        playground({
          title: t('Attribute selectors على اللينكات', 'Attribute selectors on links'),
          html: `
            <ul>
              <li><a href="https://example.com">موقع خارجي</a></li>
              <li><a href="/menu.pdf">المنيو PDF</a></li>
              <li><a href="mailto:hi@example.com">ابعتلنا</a></li>
              <li><a href="/about">عن المطعم</a></li>
            </ul>
          `,
          css: `
            body { font-family: system-ui; }
            a[href^="https"]::after { content: " ↗"; }
            a[href$=".pdf"] { color: crimson; font-weight: bold; }
            a[href^="mailto:"]::before { content: "✉ "; }
          `,
        }),
      ]),
      sec('combinators', t('الـ Combinators', 'Combinators'), [
        table(
          ['Combinator', t('مثال', 'Example'), t('المعنى', 'Meaning')],
          [t('Descendant (مسافة)', 'Descendant (space)'), 'nav a', t('أي a جوه nav بأي عمق', 'Any a inside nav at any depth')],
          [t('Child', 'Child'), 'ul > li', t('الأبناء المباشرين بس', 'Direct children only')],
          [t('Next sibling', 'Next sibling'), 'h2 + p', t('أول p بعد h2 مباشرة', 'The p immediately after an h2')],
          [t('Subsequent siblings', 'Subsequent siblings'), 'h2 ~ p', t('كل الـ p اللي بعد h2 في نفس الأب', 'All p after an h2 with the same parent')],
        ),
        playground({
          title: t('جرب الـ combinators', 'Try combinators'),
          html: `
            <article>
              <h2>العنوان</h2>
              <p>فقرة 1 (بعد h2 مباشرة)</p>
              <p>فقرة 2</p>
              <div><p>فقرة جوه div</p></div>
            </article>
          `,
          css: `
            body { font-family: system-ui; }
            article p { border-inline-start: 4px solid #cbd5e1; padding-inline-start: 8px; }
            article > p { background: #f1f5f9; }
            h2 + p { color: #2563eb; font-weight: bold; }
            h2 ~ p { font-style: italic; }
          `,
        }),
        h('المتصفح بيقرا الـ selector من اليمين', 'Browsers match selectors right-to-left'),
        p(
          "في `.sidebar ul li a`، المتصفح بيبدأ بكل `a` في الصفحة وبعدين يطلع لفوق يتأكد. عشان كده selectors طويلة جداً أبطأ شوية وأصعب في الصيانة. خليها قصيرة: `.sidebar-link`.",
          'For `.sidebar ul li a`, the browser starts from every `a` on the page and walks up checking ancestors. Very long selectors are slightly slower and harder to maintain. Keep them short: `.sidebar-link`.',
        ),
        diagram(t(`
          flowchart RL
            A["a - ابدأ هنا: الـ key selector"] --> B["هل الأب li؟"]
            B --> C["هل فيه ul فوقه؟"]
            C --> D["هل فيه .sidebar فوقه؟"]
            D --> E["match"]
        `, `
          flowchart RL
            A["a - start here: key selector"] --> B["parent is li?"]
            B --> C["ul ancestor?"]
            C --> D[".sidebar ancestor?"]
            D --> E["match"]
        `)),
        mistake(
          "Over-qualifying زي `div.card` أو `ul#nav li.item a` — بتربط الـ CSS بهيكل الـ HTML، وأول ما حد يغير `div` لـ `article` كل حاجة تبوظ.",
          'Over-qualifying like `div.card` or `ul#nav li.item a` couples CSS to HTML structure; change a `div` to an `article` and it breaks.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`ul > li` بيختار إيه؟', 'What does `ul > li` select?'),
        options: [t('كل li جوه ul بأي عمق', 'Every li in a ul at any depth'), t('الـ li الأبناء المباشرين لـ ul', 'li elements that are direct children of ul'), t('أول li', 'The first li'), t('الـ li اللي بعد ul', 'li after ul')],
        answer: 1,
        explanation: t('الـ `>` = child مباشر.', '`>` means direct child.'),
        difficulty: 'beginner',
      },
      {
        q: t('selector لكل اللينكات لملفات PDF؟', 'Selector for all links to PDF files?'),
        options: ['a[href*=pdf]', 'a[href$=".pdf"]', 'a.pdf', 'a[href^=".pdf"]'].map((x) => t(x, x)),
        answer: 1,
        explanation: t('`$=` = بينتهي بـ.', '`$=` means ends with.'),
        difficulty: 'beginner',
      },
      {
        q: t('`h2 + p` و `h2 ~ p` الفرق؟', 'Difference between `h2 + p` and `h2 ~ p`?'),
        options: [t('مفيش', 'None'), t('+ أول sibling مباشر بس، ~ كل اللي بعده', '+ only the immediately next sibling; ~ all following siblings'), t('~ بيختار اللي قبله', '~ selects preceding ones'), t('+ بيختار الأبناء', '+ selects children')],
        answer: 1,
        explanation: t('الاتنين siblings بس بمدى مختلف.', 'Both target siblings with different reach.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ستايل لقائمة تنقل', 'Style a navigation list'),
        difficulty: 'beginner',
        requirements: [
          t('`nav > ul` بدون bullets ولا padding.', '`nav > ul` without bullets or padding.'),
          t('اللينكات الخارجية (https) عليها سهم بعدها.', 'External (https) links get an arrow after them.'),
          t('أول عنصر li لونه مختلف باستخدام class بس (من غير :first-child).', 'The first li has a different colour using a class only (no :first-child).'),
        ],
        solution: {
          lang: 'css',
          code: `nav > ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  gap: 1rem;
}
nav a[href^="https"]::after {
  content: " \\2197";
}
.nav-item--home {
  color: #b91c1c;
}`,
        },
        explanation: t('child combinator عشان الـ ul المتداخلة متتأثرش، و attribute selector للـ https، و class للتمييز.', 'The child combinator avoids nested lists, an attribute selector catches https, and a class marks the special item.'),
      },
    ],
    interview: [
      {
        q: t('ليه بنفضل classes على IDs في الـ CSS؟', 'Why prefer classes over IDs in CSS?'),
        a: t(
          'الـ ID specificity بتاعه (1,0,0) بيغلب أي عدد من الـ classes، فبيجبرك تستخدم `!important` أو IDs تانية عشان تعمل override. والـ ID مينفعش يتكرر، فالستايل مش reusable. الـ classes مرنة وقابلة لإعادة الاستخدام.',
          'An ID\'s specificity (1,0,0) beats any number of classes, forcing `!important` or more IDs to override it. IDs are unique, so the style is not reusable. Classes are flexible and composable.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي المتصفح بيعمل matching للـ selectors؟', 'How do browsers match selectors?'),
        a: t(
          'من اليمين للشمال: بيبدأ بالـ key selector (أقصى يمين) ويفلتر، وبعدين يطلع في الـ ancestors. ده أسرع لأن أغلب العناصر بتتشال من أول خطوة. المتصفحات الحديثة كمان بتستخدم bloom filters وcaching فالفرق صغير، بس selectors قصيرة أوضح.',
          'Right to left: start from the key (rightmost) selector to filter candidates, then walk up ancestors. Most elements are rejected immediately. Modern engines also use bloom filters and caching, so the cost is small, but short selectors are clearer.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['css-cascade-specificity', 'css-pseudo-classes-elements', 'html-document-structure'],
    realWorld: [
      t('الـ design systems بتعتمد على classes بس عشان specificity تفضل منخفضة وثابتة.', 'Design systems rely on classes only to keep specificity low and flat.'),
      t('`[aria-expanded="true"]` و `[data-state="open"]` بيستخدموا لستايل الحالات في Radix و Headless UI.', '`[aria-expanded="true"]` and `[data-state="open"]` style component states in Radix and Headless UI.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2
  {
    id: 'css-cascade-specificity',
    title: t('الـ Cascade والـ Specificity والـ Inheritance', 'The Cascade, Specificity and Inheritance'),
    summary: t(
      'لما أكتر من rule تتخانق على نفس الـ property، مين يكسب؟ هنشرح ترتيب الـ cascade الكامل، حساب الـ specificity، الـ inheritance، `!important`، و `@layer`.',
      'When several rules fight over the same property, who wins? We cover the full cascade order, specificity calculation, inheritance, `!important` and `@layer`.',
    ),
    difficulty: 'intermediate',
    minutes: 20,
    prerequisites: ['css-syntax-selectors'],
    objectives: [
      t('تحسب الـ specificity لأي selector', 'Calculate the specificity of any selector'),
      t('تعرف ترتيب الـ cascade كامل', 'Know the full cascade order'),
      t('تعرف أنهي properties بتتورث', 'Know which properties inherit'),
      t('تستخدم inherit/initial/unset/revert', 'Use inherit/initial/unset/revert'),
      t('تنظم CSS بـ `@layer`', 'Organise CSS with `@layer`'),
    ],
    sections: [
      sec('cascade-order', t('ترتيب الـ Cascade', 'The cascade order'), [
        p(
          "الـ \"Cascading\" في اسم CSS معناه إن فيه خوارزمية بتقرر مين يكسب. المتصفح بيقارن الـ declarations المتنافسة بالترتيب ده، وأول خطوة فيها فايز بتحسم:",
          'The "Cascading" in CSS refers to the algorithm that decides the winner. The browser compares competing declarations in this order; the first step that produces a winner decides:',
        ),
        diagram(t(`
          flowchart TB
            A["1. Origin و importance: user-agent / user / author و !important"] --> B["2. Context: shadow DOM"]
            B --> C["3. Style attribute - inline"]
            C --> D["4. Cascade layers @layer"]
            D --> E["5. Specificity"]
            E --> F["6. Order of appearance - الأخير يكسب"]
        `, `
          flowchart TB
            A["1. Origin and importance: user-agent / user / author and !important"] --> B["2. Context: shadow DOM"]
            B --> C["3. Style attribute - inline"]
            C --> D["4. Cascade layers @layer"]
            D --> E["5. Specificity"]
            E --> F["6. Order of appearance - last wins"]
        `), t('خطوات الـ cascade', 'Cascade steps')),
        info(
          "معظم المشاكل اليومية بتتحل في آخر خطوتين: الـ specificity، ولو متساويين، اللي مكتوب آخر يكسب.",
          'Most day-to-day conflicts resolve in the last two steps: specificity, and if equal, the later declaration wins.',
        ),
      ]),
      sec('specificity', t('حساب الـ Specificity', 'Calculating specificity'), [
        p(
          "الـ specificity عبارة عن 3 أرقام (A, B, C) بتتقارن من الشمال: A = عدد الـ IDs، B = classes و attributes و pseudo-classes، C = elements و pseudo-elements. الـ `*` والـ combinators = صفر.",
          'Specificity is three numbers (A, B, C) compared left to right: A = IDs, B = classes, attributes and pseudo-classes, C = elements and pseudo-elements. `*` and combinators count zero.',
        ),
        table(
          ['Selector', 'A', 'B', 'C', t('الكتابة', 'Written')],
          ['p', '0', '0', '1', '(0,0,1)'],
          ['.card', '0', '1', '0', '(0,1,0)'],
          ['.card p', '0', '1', '1', '(0,1,1)'],
          ['nav a:hover', '0', '1', '2', '(0,1,2)'],
          ['#cart .item', '1', '1', '0', '(1,1,0)'],
          ['input[type="email"]:focus', '0', '2', '1', '(0,2,1)'],
          [':is(#a, .b) p', '1', '0', '1', t('(1,0,1) — بياخد أعلى واحد', '(1,0,1) — takes the highest argument')],
          [':where(#a, .b) p', '0', '0', '1', t('(0,0,1) — :where دايماً صفر', '(0,0,1) — :where is always zero')],
        ),
        warn(
          "مفيش \"carry\": 11 class عمرهم ما يغلبوا ID واحد. (0,11,0) < (1,0,0).",
          'There is no carry-over: 11 classes never beat one ID. (0,11,0) < (1,0,0).',
        ),
        playground({
          title: t('مين يكسب؟ غيّر الترتيب وشوف', 'Who wins? Reorder and see'),
          html: `<p id="msg" class="note warning">لوني إيه؟</p>`,
          css: `
            p { color: gray; }                 /* (0,0,1) */
            .note.warning { color: orange; }   /* (0,2,0) */
            .note { color: green; }            /* (0,1,0) */
            p.note { color: purple; }          /* (0,1,1) */
            /* #msg { color: crimson; } */      /* (1,0,0) — شيل الـ comment */
          `,
          js: `console.log('computed color:', getComputedStyle(document.getElementById('msg')).color);`,
        }),
        h('!important', '!important'),
        p(
          "`!important` بيطلّع الـ declaration لمستوى أعلى في الـ origin step قبل ما الـ specificity يتحسب. بيكسب تقريباً كل حاجة، ومفيش طريقة تغلبه غير `!important` تاني أعلى specificity — وده بيبدأ حرب.",
          '`!important` lifts a declaration into a higher origin tier before specificity is even considered. It beats nearly everything, and only another `!important` with higher specificity can override it — which starts a war.',
        ),
        best(
          "استخدم `!important` بس في utility classes مقصودة (زي `.hidden`) أو لعمل override لـ CSS طرف تالت مش في إيدك.",
          'Reserve `!important` for deliberate utilities (e.g. `.hidden`) or for overriding third-party CSS you cannot change.',
        ),
      ]),
      sec('inheritance', t('الـ Inheritance', 'Inheritance'), [
        p(
          "بعض الـ properties بتتورث من الأب للابن تلقائياً — غالباً الخاصة بالنص: `color`, `font-*`, `line-height`, `text-align`, `visibility`, `cursor`, `direction`. والـ properties الخاصة بالـ box مش بتتورث: `margin`, `padding`, `border`, `background`, `width`, `display`.",
          'Some properties inherit from parent to child automatically — mostly text-related: `color`, `font-*`, `line-height`, `text-align`, `visibility`, `cursor`, `direction`. Box-related ones do not: `margin`, `padding`, `border`, `background`, `width`, `display`.',
        ),
        table(
          [t('الكلمة', 'Keyword'), t('بتعمل إيه', 'Effect')],
          ['inherit', t('خد قيمة الأب', 'Take the parent\'s value')],
          ['initial', t('القيمة الأولية في الـ spec (مثلاً display: inline)', 'The spec\'s initial value (e.g. display: inline)')],
          ['unset', t('inherit لو بتتورث، وإلا initial', 'inherit if inherited, else initial')],
          ['revert', t('ارجع لستايل المتصفح الافتراضي', 'Roll back to the browser default')],
          ['revert-layer', t('ارجع للـ layer اللي قبلها', 'Roll back to the previous layer')],
        ),
        mistake(
          "الـ inheritance أضعف حاجة: أي rule بتستهدف العنصر نفسه — حتى `*` — بتكسب على القيمة الموروثة. عشان كده `* { color: black }` بيكسر الـ inheritance للون.",
          'Inherited values are the weakest: any rule targeting the element itself — even `*` — beats them. That is why `* { color: black }` breaks colour inheritance.',
        ),
        tip(
          "الـ form controls (`button`, `input`) مش بتورث الـ font من الصفحة افتراضياً. حط `button, input, select, textarea { font: inherit; }` في الـ reset.",
          'Form controls (`button`, `input`) do not inherit the page font by default. Add `button, input, select, textarea { font: inherit; }` to your reset.',
        ),
      ]),
      sec('layers', t('Cascade Layers (@layer)', 'Cascade layers (@layer)'), [
        p(
          "الـ `@layer` بيحل مشكلة الـ specificity wars من جذورها: بتعرف ترتيب layers، والـ layer اللي بعد بتكسب **بغض النظر عن الـ specificity**. يعني selector بسيط في `components` يغلب selector معقد في `base`.",
          '`@layer` tackles specificity wars at the root: you declare a layer order, and a later layer wins **regardless of specificity**. A simple selector in `components` beats a complex one in `base`.',
        ),
        code('css', `
          @layer reset, base, components, utilities;

          @layer base {
            main article p.intro { color: gray; }   /* (0,1,3) */
          }
          @layer components {
            .intro { color: navy; }                 /* يكسب! */
          }
          @import url("vendor.css") layer(vendor);
        `, {
          notes: [
            [1, 'سطر واحد بيحدد الترتيب — الأخير أقوى.', 'One line sets the order — last is strongest.'],
            [7, 'يكسب رغم إن الـ specificity أقل، لأن الـ layer أعلى.', 'Wins despite lower specificity because its layer is later.'],
            [9, 'تقدر تحط مكتبة كاملة في layer عشان تعمل override بسهولة.', 'You can put a whole library into a layer for easy overrides.'],
          ],
        }),
        version(
          "`@layer` مدعوم في كل المتصفحات الحديثة من 2022. Tailwind v4 نفسه مبني على `@layer theme, base, components, utilities`.",
          '`@layer` is supported in all modern browsers since 2022. Tailwind v4 itself is built on `@layer theme, base, components, utilities`.',
        ),
        warn(
          "الـ styles اللي **برّه** أي layer أقوى من كل الـ layers. ومع `!important` الترتيب بيتعكس (أول layer تبقى الأقوى).",
          'Unlayered styles beat all layered styles. With `!important` the order inverts (the first layer becomes strongest).',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي أعلى specificity؟', 'Which has the highest specificity?'),
        options: ['.a.b.c.d', '#nav', 'body div ul li a', ':where(#x) .y'].map((x) => t(x, x)),
        answer: 1,
        explanation: t('(1,0,0) يغلب (0,4,0).', '(1,0,0) beats (0,4,0).'),
        difficulty: 'intermediate',
      },
      {
        q: t('selectors بنفس الـ specificity في نفس الـ layer، مين يكسب؟', 'Equal specificity in the same layer — who wins?'),
        options: [t('الأول', 'The first'), t('الأخير في الترتيب', 'The later one'), t('عشوائي', 'Random'), t('الاتنين', 'Both')],
        answer: 1,
        explanation: t('Order of appearance.', 'Order of appearance.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي property مش بتتورث؟', 'Which property does not inherit?'),
        options: ['color', 'font-family', 'padding', 'line-height'].map((x) => t(x, x)),
        answer: 2,
        explanation: t('الـ box properties مش بتتورث.', 'Box properties do not inherit.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `.intro` في layer متأخرة تغلب `main p.intro` في layer أقدم؟', 'Why does `.intro` in a later layer beat `main p.intro` in an earlier layer?'),
        options: [t('غلط، الـ specificity بتكسب', 'It does not; specificity wins'), t('الـ layers بتتقارن قبل الـ specificity', 'Layers are compared before specificity'), t('عشان class', 'Because of the class'), t('حسب المتصفح', 'Browser-dependent')],
        answer: 1,
        explanation: t('خطوة الـ layers قبل خطوة الـ specificity في الـ cascade.', 'The layer step precedes the specificity step.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('صلّح حرب specificity', 'Fix a specificity war'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك `#sidebar .widget a { color: blue }` و `.link-danger { color: red !important }`.', 'You have `#sidebar .widget a { color: blue }` and `.link-danger { color: red !important }`.'),
          t('أعد الكتابة بـ @layer من غير IDs ولا !important بحيث `.link-danger` تكسب.', 'Rewrite with @layer, no IDs and no !important, so `.link-danger` wins.'),
        ],
        solution: {
          lang: 'css',
          code: `@layer base, components, utilities;

@layer components {
  .sidebar-widget a { color: blue; }
}
@layer utilities {
  .link-danger { color: red; }
}`,
        },
        explanation: t('الـ utilities layer أعلى، فـ `.link-danger` تكسب رغم الـ specificity المساوية/الأقل، ومفيش حاجة للـ !important.', 'The utilities layer is later, so `.link-danger` wins regardless of specificity, removing the need for !important.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ specificity وإزاي بتتحسب.', 'Explain specificity and how it is calculated.'),
        a: t(
          'tuple من 3 أجزاء (IDs, classes/attributes/pseudo-classes, elements/pseudo-elements) بتتقارن من الشمال. الـ inline styles أعلى منها، و `!important` بيشتغل في مستوى الـ origin. `:is()` و `:not()` و `:has()` بياخدوا specificity أعلى argument، و `:where()` صفر.',
          'A three-part tuple (IDs; classes/attributes/pseudo-classes; elements/pseudo-elements) compared left to right. Inline styles sit above it and `!important` operates at the origin level. `:is()`, `:not()` and `:has()` take their most specific argument; `:where()` is zero.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى تستخدم :where؟', 'When would you use :where?')],
      },
      {
        q: t('ستايل مش بيطبق. إزاي تعمل debug؟', 'A style is not applying. How do you debug it?'),
        a: t(
          'DevTools → Elements → Styles: لو الـ declaration متشطب عليه يبقى فيه rule أقوى (شوف مين). لو مش ظاهر خالص يبقى الـ selector مش بيعمل match أو الملف مش محمل. لو متشطب بعلامة تحذير يبقى قيمة invalid. وتاب Computed بيوريك القيمة النهائية ومصدرها.',
          'DevTools → Elements → Styles: a struck-through declaration means a stronger rule won (find which). If it is absent, the selector does not match or the file did not load. A warning icon means an invalid value. The Computed tab shows the final value and its source.',
        ),
        level: 'junior',
        kind: 'debugging',
      },
    ],
    related: ['css-syntax-selectors', 'css-pseudo-classes-elements', 'css-architecture', 'tailwind'],
    realWorld: [
      t('Tailwind v4 بيستخدم @layer عشان الـ utilities دايماً تكسب على الـ components.', 'Tailwind v4 uses @layer so utilities always beat components.'),
      t('لما تدمج مكتبة UI قديمة، تحطها في layer منفصلة عشان تعمل override من غير !important.', 'When integrating a legacy UI library, put it in its own layer to override it without !important.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 3
  {
    id: 'css-pseudo-classes-elements',
    title: t('الـ Pseudo-classes والـ Pseudo-elements', 'Pseudo-classes and Pseudo-elements'),
    summary: t(
      'الـ pseudo-classes بتختار عناصر حسب حالتها (hover, focus, nth-child, has)، والـ pseudo-elements بتستهدف جزء من العنصر أو تولد محتوى (::before, ::after, ::placeholder).',
      'Pseudo-classes select elements by state (hover, focus, nth-child, has); pseudo-elements target part of an element or generate content (::before, ::after, ::placeholder).',
    ),
    difficulty: 'intermediate',
    minutes: 18,
    prerequisites: ['css-cascade-specificity'],
    objectives: [
      t('تفرق بين pseudo-class و pseudo-element', 'Distinguish pseudo-classes from pseudo-elements'),
      t('تستخدم حالات التفاعل وحالات الـ forms', 'Use interaction and form-state pseudo-classes'),
      t('تفهم nth-child بالمعادلات', 'Understand nth-child formulas'),
      t('تستخدم :is و :where و :not و :has', 'Use :is, :where, :not and :has'),
      t('تولد محتوى بـ ::before و ::after', 'Generate content with ::before and ::after'),
    ],
    sections: [
      sec('difference', t('الفرق', 'The difference'), [
        table(
          ['', 'Pseudo-class', 'Pseudo-element'],
          [t('الكتابة', 'Syntax'), ':hover', '::before'],
          [t('بيختار', 'Selects'), t('عنصر موجود في حالة معينة', 'An existing element in a state'), t('جزء من عنصر أو box جديد', 'Part of an element or a new box')],
          [t('Specificity', 'Specificity'), t('زي class (0,1,0)', 'Like a class (0,1,0)'), t('زي element (0,0,1)', 'Like an element (0,0,1)')],
        ),
      ]),
      sec('state', t('حالات التفاعل والـ forms', 'Interaction and form states'), [
        table(
          ['Pseudo-class', t('إمتى', 'When')],
          [':hover', t('الماوس فوقه', 'Pointer is over it')],
          [':active', t('وقت الضغط', 'While being pressed')],
          [':focus', t('عليه focus', 'Has focus')],
          [':focus-visible', t('focus والمتصفح شايف إنه لازم يبان (كيبورد)', 'Focused and the browser deems a ring appropriate (keyboard)')],
          [':focus-within', t('هو أو أي ابن عليه focus', 'It or any descendant has focus')],
          [':disabled / :checked', t('حالة الـ input', 'Input state')],
          [':user-invalid', t('invalid بعد تفاعل المستخدم', 'Invalid after user interaction')],
          [':placeholder-shown', t('الحقل فاضي والـ placeholder ظاهر', 'Field empty, placeholder visible')],
        ),
        tip(
          "رتّب حالات اللينك LVHA: `:link`, `:visited`, `:hover`, `:active` — لأن specificity بتاعهم واحدة والأخير يكسب.",
          'Order link states LVHA — `:link`, `:visited`, `:hover`, `:active` — because they share specificity and the last wins.',
        ),
        playground({
          title: t('focus-within و checked من غير JavaScript', 'focus-within and checked with zero JavaScript'),
          html: `
            <form class="search"><input placeholder="دور على أكلة..."><button>بحث</button></form>
            <label class="switch"><input type="checkbox"> <span>Dark mode</span></label>
          `,
          css: `
            body { font-family: system-ui; }
            .search { border: 2px solid #cbd5e1; padding: 6px; border-radius: 10px; display: inline-flex; gap: 6px; }
            .search:focus-within { border-color: #2563eb; box-shadow: 0 0 0 4px #bfdbfe; }
            .search input { border: 0; outline: 0; }
            .switch { display: block; margin-top: 16px; }
            .switch input:checked + span { background: #111; color: #fff; padding: 2px 8px; border-radius: 6px; }
          `,
        }),
      ]),
      sec('structural', t('الـ Structural pseudo-classes', 'Structural pseudo-classes'), [
        p(
          "`:nth-child(An+B)` بيعد العناصر من 1. الـ n بتبدأ من 0 وتزيد. `2n` = الزوجي، `2n+1` = الفردي، `-n+3` = أول 3، `n+4` = من الرابع وطالع.",
          '`:nth-child(An+B)` counts siblings from 1, with n running 0, 1, 2… `2n` = even, `2n+1` = odd, `-n+3` = first three, `n+4` = fourth onwards.',
        ),
        playground({
          title: t('جرب المعادلات', 'Experiment with formulas'),
          html: `<ol class="list"><li>1</li><li>2</li><li>3</li><li>4</li><li>5</li><li>6</li><li>7</li><li>8</li></ol>`,
          css: `
            .list { display: flex; gap: 6px; list-style: none; padding: 0; font-family: system-ui; }
            .list li { width: 36px; height: 36px; display: grid; place-items: center; background: #e2e8f0; border-radius: 6px; }
            .list li:nth-child(2n) { background: #bfdbfe; }
            .list li:nth-child(-n+3) { outline: 2px solid #f59e0b; }
            .list li:last-child { background: #fecaca; }
          `,
        }),
        table(
          ['Selector', t('المعنى', 'Meaning')],
          [':first-child / :last-child', t('أول / آخر ابن', 'First / last child')],
          [':only-child', t('الابن الوحيد', 'The only child')],
          [':nth-of-type(2)', t('تاني عنصر من نفس النوع', 'Second of its type')],
          [':empty', t('مفيهوش أي حاجة ولا حتى مسافة', 'No children, not even whitespace')],
          [':nth-child(2 of .done)', t('تاني عنصر عليه .done (حديث)', 'Second element matching .done (modern)')],
        ),
      ]),
      sec('logical', t(':is و :where و :not و :has', ':is, :where, :not and :has'), [
        code('css', `
          /* :is — اختصار للتجميع */
          :is(article, section, aside) h2 { margin-top: 0; }

          /* :where — زي :is بس specificity صفر: مثالي للـ resets */
          :where(ul, ol)[role="list"] { list-style: none; padding: 0; }

          /* :not */
          .menu li:not(:last-child) { border-bottom: 1px solid #eee; }

          /* :has — الـ "parent selector" */
          .card:has(img) { padding-top: 0; }
          form:has(:user-invalid) button[type="submit"] { opacity: .5; }
          body:has(dialog[open]) { overflow: hidden; }
        `, {
          notes: [
            [5, ':where specificity صفر فأي حاجة تقدر تعمله override.', ':where has zero specificity, so anything can override it.'],
            [8, 'بديل نظيف عن إنك تحط border وتشيله من الأخير.', 'Cleaner than adding a border and removing it from the last item.'],
            [11, 'كارت فيه صورة → شيل الـ padding من فوق.', 'Card containing an image → remove top padding.'],
            [13, 'امنع scroll الصفحة لما فيه dialog مفتوح — من غير JS.', 'Lock page scroll while a dialog is open — no JS.'],
          ],
        }),
        version(
          "`:has()` مدعوم في كل المتصفحات الحديثة من ديسمبر 2023 (Firefox 121). قبلها كان مستحيل تختار الأب حسب الابن من غير JS.",
          '`:has()` is supported in all modern browsers since December 2023 (Firefox 121). Before that, styling a parent based on its children required JS.',
        ),
        playground({
          title: t(':has في كارت منتج', ':has on a product card'),
          html: `
            <label class="opt"><input type="checkbox"> إضافة جبنة (+10 ج)</label>
            <label class="opt"><input type="checkbox"> إضافة صوص (+5 ج)</label>
          `,
          css: `
            body { font-family: system-ui; }
            .opt { display: block; padding: 10px; margin: 6px 0; border: 2px solid #e2e8f0; border-radius: 8px; cursor: pointer; }
            .opt:has(input:checked) { border-color: #16a34a; background: #f0fdf4; }
          `,
        }),
      ]),
      sec('pseudo-elements', t('الـ Pseudo-elements', 'Pseudo-elements'), [
        p(
          "`::before` و `::after` بيعملوا box جديد كأول/آخر ابن جوه العنصر. **لازم** `content` حتى لو فاضي (`content: \"\"`)، وإلا مش هيظهروا. ومش بيشتغلوا على الـ void elements زي `img` و `input`.",
          '`::before` and `::after` create a new box as the first/last child inside the element. They **require** `content`, even if empty (`content: ""`), or they will not render. They do not work on void elements such as `img` and `input`.',
        ),
        playground({
          title: t('Badge و tooltip بـ pseudo-elements', 'Badge and tooltip with pseudo-elements'),
          html: `
            <button class="cart" data-count="3">السلة</button>
            <p><span class="tip" data-tip="بيتحسب على الطلب كله">رسوم التوصيل</span></p>
            <p class="first">الـ ::first-letter بيكبر أول حرف في الفقرة دي.</p>
          `,
          css: `
            body { font-family: system-ui; padding: 24px; }
            .cart { position: relative; padding: 8px 16px; }
            .cart::after {
              content: attr(data-count);
              position: absolute; top: -8px; inset-inline-end: -8px;
              background: crimson; color: #fff; border-radius: 999px;
              min-width: 20px; height: 20px; font-size: 12px; display: grid; place-items: center;
            }
            .tip { position: relative; border-bottom: 1px dashed; cursor: help; }
            .tip:hover::after {
              content: attr(data-tip); position: absolute; bottom: 120%; inset-inline-start: 0;
              background: #111; color: #fff; padding: 4px 8px; border-radius: 4px; white-space: nowrap;
            }
            .first::first-letter { font-size: 2em; color: #2563eb; }
            ::selection { background: #fde68a; }
          `,
        }),
        table(
          ['Pseudo-element', t('بيستهدف', 'Targets')],
          ['::before / ::after', t('محتوى مولد', 'Generated content')],
          ['::placeholder', t('نص الـ placeholder', 'Placeholder text')],
          ['::selection', t('النص المتحدد', 'Selected text')],
          ['::marker', t('bullet أو رقم الـ li', 'List bullet/number')],
          ['::first-line / ::first-letter', t('أول سطر / حرف', 'First line / letter')],
          ['::backdrop', t('الخلفية ورا dialog أو fullscreen', 'Backdrop behind dialog/fullscreen')],
        ),
        mistake(
          "تحط محتوى مهم في `content` — زي سعر أو نص زرار. الـ generated content مش بيتعمله select، وقراية الـ screen readers ليه مش ثابتة. خليه للديكور.",
          'Putting meaningful content in `content` — a price or button label. Generated content cannot be selected and screen reader support is inconsistent. Keep it decorative.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`::after` مش ظاهر خالص. أغلب سبب؟', '`::after` does not appear at all. Most likely cause?'),
        options: [t('ناقص `content`', 'Missing `content`'), t('ناقص z-index', 'Missing z-index'), t('محتاج JS', 'Needs JS'), t('لازم display: block', 'Needs display: block')],
        answer: 0,
        explanation: t('من غير content مفيش box.', 'Without content there is no box.'),
        difficulty: 'beginner',
      },
      {
        q: t('`li:nth-child(-n+3)` بيختار؟', '`li:nth-child(-n+3)` selects?'),
        options: [t('آخر 3', 'Last three'), t('أول 3', 'First three'), t('كل تالت واحد', 'Every third'), t('التالت بس', 'Only the third')],
        answer: 1,
        explanation: t('n=0→3، n=1→2، n=2→1.', 'n=0→3, n=1→2, n=2→1.'),
        difficulty: 'intermediate',
      },
      {
        q: t('specificity بتاع `:where(.a, #b)`؟', 'Specificity of `:where(.a, #b)`?'),
        options: ['(1,0,0)', '(0,1,0)', '(0,0,0)', '(1,1,0)'].map((x) => t(x, x)),
        answer: 2,
        explanation: t(':where دايماً صفر.', ':where is always zero.'),
        difficulty: 'advanced',
      },
      {
        q: t('عايز تلون الـ form كلها لما أي input جواها عليه focus.', 'Highlight a whole form when any input inside has focus.'),
        options: ['form:focus', 'form:focus-within', 'form:hover', 'form:active'].map((x) => t(x, x)),
        answer: 1,
        explanation: t('focus-within بيطبق لو أي ابن عليه focus.', 'focus-within matches if any descendant is focused.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Custom checkbox كارت', 'Selectable card checkbox'),
        difficulty: 'intermediate',
        requirements: [
          t('كروت باقات فيها radio مخفي بصرياً.', 'Plan cards containing a visually hidden radio.'),
          t('الكارت المختار ليه border أخضر بـ :has.', 'The selected card gets a green border via :has.'),
          t('focus ring للكيبورد بـ :focus-visible على الكارت.', 'A keyboard focus ring via :focus-visible on the card.'),
        ],
        solution: {
          lang: 'css',
          code: `.plan {
  display: block;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  padding: 1rem;
  cursor: pointer;
}
.plan input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}
.plan:has(input:checked) {
  border-color: #16a34a;
  background: #f0fdf4;
}
.plan:has(input:focus-visible) {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}`,
        },
        explanation: t('الـ input لسه موجود وبيشتغل بالكيبورد (مش display:none)، والـ :has بينقل حالته للكارت الأب.', 'The input still exists and works with the keyboard (not display:none); :has lifts its state to the parent card.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين `:is()` و `:where()`؟', 'Difference between `:is()` and `:where()`?'),
        a: t(
          'الاتنين بيعملوا match لأي selector في القايمة وبيسامحوا الـ selectors الغلط (forgiving). الفرق في الـ specificity: `:is` بياخد أعلى argument، و `:where` دايماً صفر — فـ `:where` مثالي للـ resets والمكتبات اللي عايزة تبقى سهلة الـ override.',
          'Both match any selector in their list and are forgiving of invalid ones. The difference is specificity: `:is` takes its most specific argument; `:where` is always zero — ideal for resets and libraries that should be easy to override.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إزاي تستخدم `:has()` وإيه تأثيره على الأداء؟', 'How do you use `:has()` and what about performance?'),
        a: t(
          'بيختار عنصر حسب أبناؤه أو siblings اللي بعده (`h2:has(+ p)`). المتصفحات عاملاله optimizations كويسة، بس تجنب `:has` على `body` أو `*` مع selectors عامة جداً في صفحات DOM ضخم لأن أي تغيير ممكن يخلي المتصفح يعيد الـ matching.',
          'It selects an element based on its descendants or following siblings (`h2:has(+ p)`). Engines optimise it well, but avoid very broad `:has` on `body` or `*` in huge DOMs, since any mutation can trigger re-matching.',
        ),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['css-cascade-specificity', 'html-form-validation', 'html-accessibility'],
    realWorld: [
      t('الـ notification badges على أيقونة السلة غالباً `::after` بـ `attr(data-count)`.', 'Cart notification badges are often `::after` with `attr(data-count)`.'),
      t('`:has` بيلغي سطور JS كتير كانت بتضيف classes للأب.', '`:has` removes lots of JS that used to toggle parent classes.'),
    ],
  },
];
