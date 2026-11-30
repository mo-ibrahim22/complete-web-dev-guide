import { t, p, table, tip, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lessons: Lesson[] = [
  {
    id: 'interview-prep-css',
    title: t('أسئلة إنترفيو: CSS', 'Interview Questions: CSS'),
    summary: t(
      'الـ cascade والـ specificity، الـ box model، الـ Flexbox والـ Grid، الـ positioning والـ stacking context، الـ responsive والأداء.',
      'Cascade and specificity, the box model, Flexbox and Grid, positioning and stacking contexts, responsive design and performance.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('الفرونت إند', 'Frontend'),
    prerequisites: ['css'],
    objectives: [
      t('تحسب الـ specificity وتشرح ترتيب الـ cascade', 'Calculate specificity and explain cascade order'),
      t('تختار بين Flexbox و Grid بأسباب واضحة', 'Choose between Flexbox and Grid with clear reasons'),
      t('تعمل debugging لمشاكل z-index والـ overflow والـ layout', 'Debug z-index, overflow and layout problems'),
    ],
    sections: [
      sec('overview', t('بيسألوا في إيه؟', 'What do they ask?'), [
        p(
          'أسئلة الـ CSS في الإنترفيو غالبًا "ليه ده حصل؟" أكتر من "إزاي أعمل كذا؟". لو فاهم الـ cascade والـ box model والـ formatting contexts هتعرف ترد على أي bug. راجع [[css]] و [[responsive]].',
          'CSS interview questions are usually "why did this happen?" more than "how do I do X?". If you understand the cascade, box model and formatting contexts you can explain any bug. Review [[css]] and [[responsive]].',
        ),
        table(
          [t('الموضوع', 'Topic'), t('المفهوم اللي لازم تفهمه', 'Concept to master')],
          ['Cascade', t('origin ← layers ← specificity ← order', 'origin → layers → specificity → order')],
          ['Box model', '`box-sizing`, margin collapse'],
          ['Layout', 'Flexbox (1D) vs Grid (2D)'],
          ['Positioning', t('containing block و stacking context', 'Containing block and stacking context')],
          ['Responsive', 'mobile-first, `clamp()`, container queries'],
        ),
        tip(
          'لو اتسألت تعمل layout على السبورة، ابدأ بالـ HTML structure الأول وبعدين الـ CSS. ده بيبين إنك بتفكر في الـ semantics.',
          'If asked to build a layout on the whiteboard, start with the HTML structure, then CSS. It shows you think about semantics.',
        ),
      ]),
    ],
    interview: [
      {
        q: t('اشرح الـ box model و `box-sizing: border-box`.', 'Explain the box model and `box-sizing: border-box`.'),
        a: t('كل element عبارة عن content ← padding ← border ← margin. في `content-box` (الـ default) الـ `width` للـ content بس، فـ padding وborder بيزودوا العرض الحقيقي. في `border-box` الـ `width` بيشمل الـ padding والـ border، فالحسابات أسهل. عشان كده أغلب المشاريع بتعمل `*, *::before, *::after { box-sizing: border-box; }`.', 'Every element is content → padding → border → margin. In `content-box` (default) `width` covers only the content, so padding and border add to the real width. In `border-box` `width` includes padding and border, making sizing predictable. That is why most projects set `*, *::before, *::after { box-sizing: border-box; }`.'),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('احسب الـ specificity: `#nav .item a:hover` مقابل `.nav .item .link a`.', 'Calculate specificity: `#nav .item a:hover` vs `.nav .item .link a`.'),
        a: t('الـ specificity بتتحسب (IDs, classes/attributes/pseudo-classes, elements). الأول: (1, 2, 1) — ID واحد، `.item` و `:hover`، و `a`. التاني: (0, 3, 1). الأول بيكسب لأن ID واحد أكبر من أي عدد classes. الـ inline style أعلى منهم، و `!important` بيقلب الترتيب. `:where()` الـ specificity بتاعه صفر، و `:is()`/`:not()` بياخدوا أعلى argument.', 'Specificity is (IDs, classes/attributes/pseudo-classes, elements). First: (1, 2, 1) — one ID, `.item` and `:hover`, and `a`. Second: (0, 3, 1). The first wins because one ID beats any number of classes. Inline styles rank above both, and `!important` flips the order. `:where()` has zero specificity, while `:is()`/`:not()` take their most specific argument.'),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إيه هي `@layer` وبتحل إيه؟', 'What is `@layer` and what does it solve?')],
        mistakes: [t('فاكر إن 11 class بيكسبوا ID واحد', 'Thinking 11 classes beat one ID')],
      },
      {
        q: t('Flexbox ولا Grid؟', 'Flexbox or Grid?'),
        a: t('Flexbox one-dimensional: صف أو عمود، والمحتوى هو اللي بيحدد الأحجام (content-out) — مناسب للـ navbars وصف أزرار والتوسيط. Grid two-dimensional: صفوف وأعمدة مع بعض، والـ layout هو اللي بيحدد (layout-in) — مناسب لهيكل الصفحة والـ card galleries والـ dashboards. بيشتغلوا مع بعض عادي: Grid للصفحة و Flex جوا الكروت.', 'Flexbox is one-dimensional: a row or a column, sizing driven by content (content-out) — good for navbars, button rows and centering. Grid is two-dimensional: rows and columns together, driven by the layout (layout-in) — good for page structure, card galleries and dashboards. They combine well: Grid for the page, Flex inside cards.'),
        level: 'junior',
        kind: 'concept',
        code: { lang: 'css', code: `.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 1rem;
}` },
      },
      {
        q: t('عملت `z-index: 9999` على dropdown ولسه بيظهر تحت الـ header. ليه؟', 'You set `z-index: 9999` on a dropdown and it still appears under the header. Why?'),
        a: t('الـ z-index بيتقارن بس جوا نفس الـ stacking context. غالبًا parent للـ dropdown عامل stacking context جديد (`position` + `z-index`، أو `transform`، `opacity < 1`، `filter`، `isolation: isolate`، `will-change`) وقيمته أقل من الـ header، فالـ dropdown محبوس جواه مهما كبرت الـ 9999. الحل: شيل الـ stacking context من الـ parent، أو ارفع z-index الـ parent نفسه، أو اعرض الـ dropdown في portal على مستوى الـ body (أو استخدم الـ popover API / top layer).', 'z-index only competes within the same stacking context. A dropdown ancestor probably creates a new stacking context (`position` + `z-index`, `transform`, `opacity < 1`, `filter`, `isolation: isolate`, `will-change`) with a lower value than the header, so the dropdown is trapped regardless of 9999. Fix: remove the ancestor\'s stacking context, raise the ancestor\'s z-index, or render the dropdown in a portal at body level (or use the popover API / top layer).'),
        level: 'mid',
        kind: 'debugging',
        mistakes: [t('رفع الـ z-index لأرقام أكبر بدل فهم السبب', 'Escalating z-index numbers instead of finding the cause')],
      },
      {
        q: t('الفرق بين `position: relative`، `absolute`، `fixed`، و `sticky`؟', 'Difference between `position: relative`, `absolute`, `fixed`, and `sticky`?'),
        a: t('`relative`: في مكانه الطبيعي وتقدر تزحزحه، وبيبقى containing block لأي `absolute` جواه. `absolute`: خارج الـ flow، متموضع بالنسبة لأقرب ancestor مش `static`. `fixed`: بالنسبة للـ viewport (إلا لو ancestor عليه `transform`). `sticky`: عادي لحد ما يوصل للـ threshold في الـ scroll container وبعدين يلزق — ومابيشتغلش لو ancestor عليه `overflow: hidden`.', '`relative`: stays in flow and can be offset; it becomes the containing block for `absolute` descendants. `absolute`: removed from flow, positioned against the nearest non-`static` ancestor. `fixed`: relative to the viewport (unless an ancestor has `transform`). `sticky`: normal until it reaches its threshold in the scroll container, then sticks — and fails if an ancestor has `overflow: hidden`.'),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إيه هو margin collapsing؟', 'What is margin collapsing?'),
        a: t('الـ vertical margins بين block elements متجاورين (أو parent وأول child) بيندمجوا ويتاخد الأكبر بدل المجموع. مابيحصلش مع Flex/Grid items، ولا مع horizontal margins، ولا لو الـ parent عليه padding/border أو عامل BFC (`display: flow-root`). عشان كده كتير بيستخدموا `gap` في layout بدل margins.', 'Vertical margins between adjacent blocks (or a parent and its first child) merge and use the larger value instead of the sum. It does not happen for Flex/Grid items, horizontal margins, or when the parent has padding/border or establishes a BFC (`display: flow-root`). That is why many prefer `gap` in layouts over margins.'),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('توسيط div أفقيًا ورأسيًا — اديني أكتر من طريقة.', 'Center a div horizontally and vertically — give several ways.'),
        a: t('Grid: `display: grid; place-items: center;` على الـ parent. Flex: `display: flex; justify-content: center; align-items: center;`. Absolute: `position: absolute; inset: 0; margin: auto;` مع width/height، أو `top: 50%; left: 50%; transform: translate(-50%, -50%)`. أفقي بس لـ block بعرض معين: `margin-inline: auto`.', 'Grid: `display: grid; place-items: center;` on the parent. Flex: `display: flex; justify-content: center; align-items: center;`. Absolute: `position: absolute; inset: 0; margin: auto;` with a width/height, or `top: 50%; left: 50%; transform: translate(-50%, -50%)`. Horizontal only for a sized block: `margin-inline: auto`.'),
        level: 'beginner',
        kind: 'coding',
      },
      {
        q: t('إزاي تعمل typography responsive من غير media queries كتير؟', 'How do you make responsive typography without many media queries?'),
        a: t('`clamp(min, preferred, max)` مع unit نسبية: `font-size: clamp(1rem, 0.9rem + 1vw, 1.5rem)`. استخدم `rem` عشان تحترم إعدادات المستخدم، وخلّي الـ `vw` جزء من المعادلة بس (مش لوحده) عشان الـ zoom يفضل شغال.', '`clamp(min, preferred, max)` with relative units: `font-size: clamp(1rem, 0.9rem + 1vw, 1.5rem)`. Use `rem` to respect user settings, and keep `vw` as only part of the formula (never alone) so zooming still works.'),
        level: 'mid',
        kind: 'coding',
        mistakes: [t('`font-size: 3vw` لوحدها فالـ zoom مابيأثرش', '`font-size: 3vw` alone, breaking zoom')],
      },
      {
        q: t('Media queries مقابل container queries؟', 'Media queries vs container queries?'),
        a: t('الـ media query بتسأل عن الـ viewport؛ الـ container query بتسأل عن حجم الـ container. ده بيخلي الـ component (زي card) يغير شكله حسب المكان اللي اتحط فيه — sidebar ضيق أو main واسع — من غير ما يعرف الصفحة. لازم `container-type: inline-size` على الـ parent.', 'A media query asks about the viewport; a container query asks about the container size. This lets a component (like a card) adapt to where it is placed — narrow sidebar or wide main — without knowing the page. It requires `container-type: inline-size` on the parent.'),
        level: 'mid',
        kind: 'concept',
        code: { lang: 'css', code: `.card-wrap { container-type: inline-size; }
@container (min-width: 420px) {
  .card { display: grid; grid-template-columns: 160px 1fr; }
}` },
      },
      {
        q: t('مشروع كبير والـ CSS بقى بيتعارض ومحدش بيقدر يمسح حاجة. هتنظمه إزاي؟', 'A large project\'s CSS conflicts everywhere and nobody dares delete anything. How do you organize it?'),
        a: t('محتاج scoping وقواعد واضحة: CSS Modules أو utility-first (Tailwind) أو BEM كـ naming convention؛ `@layer` لترتيب reset ← base ← components ← utilities بدل حروب الـ specificity؛ design tokens كـ custom properties؛ وstylelint في الـ CI. التحويل يكون تدريجي: الـ components الجديدة بالنظام الجديد، والقديم يتشال لما الـ component يتلمس، مع visual regression tests.', 'It needs scoping and clear rules: CSS Modules, utility-first (Tailwind) or BEM naming; `@layer` to order reset → base → components → utilities instead of specificity wars; design tokens as custom properties; and stylelint in CI. Migrate incrementally: new components use the new system, old CSS is removed when a component is touched, with visual regression tests.'),
        level: 'advanced',
        kind: 'scenario',
        followUps: [t('مزايا وعيوب CSS-in-JS runtime؟', 'Pros and cons of runtime CSS-in-JS?')],
      },
    ],
    related: ['css', 'responsive', 'tailwind', 'interview-prep-html', 'interview-prep-tailwind'],
    realWorld: [
      t('مشاكل الـ stacking context والـ sticky بتظهر كتير جدًا في الـ dropdowns والـ modals في أي dashboard.', 'Stacking-context and sticky problems show up constantly in dropdowns and modals of any dashboard.'),
    ],
  },
];
export default lessons;
