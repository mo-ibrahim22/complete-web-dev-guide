import { t, p, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'responsive-container-queries',
  title: t('الـ Container Queries', 'Container Queries'),
  summary: t(
    'إزاي تخلي الـ component يتأقلم على حجم الـ container بتاعه مش الشاشة: `container-type`، `@container`، الـ named containers، الـ container query units (`cqi`)، والـ style queries — ومتى تفضّلها على الـ media queries.',
    'How to make a component adapt to its container\'s size rather than the screen: `container-type`, `@container`, named containers, container query units (`cqi`), and style queries — and when to prefer them over media queries.',
  ),
  difficulty: 'intermediate',
  minutes: 18,
  prerequisites: ['responsive-media-queries', 'responsive-layouts'],
  objectives: [
    t('تفهم المشكلة اللي الـ media queries ماتقدرش تحلها', 'Understand the problem media queries cannot solve'),
    t('تعرّف container وتكتب `@container` rules', 'Define a container and write `@container` rules'),
    t('تستخدم الـ `cqi` units لـ typography و spacing جوه الـ component', 'Use `cqi` units for typography and spacing inside a component'),
    t('تختار بين media و container queries', 'Choose between media and container queries'),
  ],
  sections: [
    sec('problem', t('المشكلة: الـ component مش عارف هو فين', 'The problem: a component does not know where it is'), [
      p(
        "بص، عندك `ProductCard`. في الصفحة الرئيسية بيتعرض في grid عريض، وفي الـ sidebar في عمود ضيق 280px. الـ media query بيسأل عن **عرض الشاشة** — والشاشة في الحالتين 1440px! فالـ card في الـ sidebar هتاخد الـ layout الأفقي وتتكسر. الـ component محتاج يسأل: **\"أنا عندي مساحة قد إيه؟\"** مش \"الشاشة قد إيه؟\". ده بالظبط اللي الـ **container queries** بتعمله.",
        'Say you have a `ProductCard`. On the home page it sits in a wide grid; in the sidebar it is in a narrow 280px column. A media query asks about **screen width** — and the screen is 1440px in both cases! So the sidebar card takes the horizontal layout and breaks. The component needs to ask **"how much room do I have?"**, not "how wide is the screen?". That is exactly what **container queries** do.',
      ),
      diagram(`
        flowchart TD
          S["Viewport 1440px"] --> M["main: 1000px"]
          S --> A["aside: 280px"]
          M --> C1["ProductCard: horizontal layout"]
          A --> C2["ProductCard: stacked layout"]
      `, t('نفس الـ component، نفس الشاشة، layout مختلف حسب الـ container.', 'Same component, same screen, different layout depending on the container.')),
      version(
        'الـ size container queries مدعومة في كل الـ browsers الحديثة من 2023 (Chrome 105+، Safari 16+، Firefox 110+). الـ style queries للـ custom properties في Chrome 111+ و Safari 18+.',
        'Size container queries are supported in all modern browsers since 2023 (Chrome 105+, Safari 16+, Firefox 110+). Style queries for custom properties ship in Chrome 111+ and Safari 18+.',
      ),
    ]),
    sec('syntax', t('الـ Syntax', 'The syntax'), [
      p(
        "خطوتين: (1) تعلن إن عنصر معين **container** بـ `container-type`، (2) تكتب `@container` rules للعناصر **جواه**. خلي بالك: العنصر مايقدرش يعمل query على نفسه — الـ query بتسأل عن **أقرب ancestor** container.",
        'Two steps: (1) declare an element a **container** with `container-type`, (2) write `@container` rules for elements **inside** it. Note: an element cannot query itself — the query asks about the **nearest ancestor** container.',
      ),
      code('css', `
        .card-wrapper {
          container-type: inline-size;     /* track the inline (width) dimension */
          container-name: card;            /* optional name */
          /* shorthand: container: card / inline-size; */
        }

        .card { display: grid; gap: 1rem; }

        @container card (width >= 420px) {
          .card { grid-template-columns: 160px 1fr; }
          .card__title { font-size: 1.25rem; }
        }

        @container card (width >= 700px) {
          .card { grid-template-columns: 240px 1fr auto; }
        }
      `, {
        notes: [
          ['2', '`inline-size` هو الاختيار الطبيعي تقريبًا دايمًا. `size` بيتتبع الطول كمان بس بيطلب إن الـ container يبقى له ارتفاع ثابت.', '`inline-size` is almost always the right choice. `size` also tracks height but requires the container to have an explicit height.'],
          ['9', 'نفس الـ range syntax بتاع الـ media queries الحديثة.', 'The same range syntax as modern media queries.'],
        ],
      }),
      table(
        ['`container-type`', t('بيتتبع', 'Tracks'), t('ملاحظات', 'Notes')],
        ['`inline-size`', t('العرض', 'Width'), t('الأشهر؛ الارتفاع لسه بيتحدد من المحتوى', 'Most common; height still comes from content')],
        ['`size`', t('العرض والطول', 'Width and height'), t('لازم height صريح وإلا ينهار لـ 0', 'Needs an explicit height or collapses to 0')],
        ['`normal`', t('ولا حاجة (style queries بس)', 'Nothing (style queries only)'), t('الـ default', 'The default')],
      ),
      warn(
        '`container-type` بيطبق **size containment**: الـ container مايقدرش ياخد عرضه من أولاده. لو حطيته على عنصر `inline-block` أو flex item من غير عرض، ممكن ينكمش لـ 0. حطه على wrapper بياخد عرضه من الـ parent.',
        '`container-type` applies **size containment**: the container cannot size itself from its children. On an `inline-block` or an unsized flex item it may collapse to 0. Put it on a wrapper that gets its width from its parent.',
      ),
    ]),
    sec('units', t('الـ Container query units', 'Container query units'), [
      p(
        "زي `vw` بس نسبة من الـ **container**: `cqi` = 1% من الـ inline size، `cqb` = 1% من الـ block size، و `cqmin`/`cqmax`. ده بيخلي الـ typography fluid **جوه الـ component** بالظبط زي ما شفنا مع `clamp()` في [[responsive-typography]].",
        'Like `vw` but relative to the **container**: `cqi` = 1% of the inline size, `cqb` = 1% of the block size, plus `cqmin`/`cqmax`. This makes typography fluid **within the component**, exactly as we did with `clamp()` in [[responsive-typography]].',
      ),
      code('css', `
        .card__title {
          font-size: clamp(1rem, 0.75rem + 3cqi, 1.75rem);
        }
        .card { padding: clamp(0.75rem, 4cqi, 2rem); }
      `, {
        notes: [['2', 'الـ `rem` في النص بيحافظ على الـ zoom للـ accessibility.', 'The `rem` term preserves zoom for accessibility.']],
      }),
      info(
        'لو مفيش container ancestor، الـ `cq*` units بترجع لـ small viewport units (`svi`/`svb`). يعني مش هتتكسر بس مش هتعمل اللي انت عايزه.',
        'With no container ancestor, `cq*` units fall back to small viewport units (`svi`/`svb`). They will not break, but they will not do what you intended.',
      ),
    ]),
    sec('style-queries', t('Style queries و نمط عملي', 'Style queries and a practical pattern'), [
      p(
        "الـ **style queries** بتسأل عن قيمة **custom property** على الـ container، مش حجمه. مفيدة للـ variants والـ themes: الـ parent يقول `--variant: featured` والأولاد يتأقلموا.",
        '**Style queries** ask about a **custom property** value on the container rather than its size. Useful for variants and themes: the parent sets `--variant: featured` and descendants adapt.',
      ),
      code('css', `
        .slot { --variant: default; }
        .slot.featured { --variant: featured; }

        @container style(--variant: featured) {
          .card { border: 2px solid gold; }
        }
      `),
      code('css', `
        /* Pattern: layout uses media queries, components use container queries */
        .page { display: grid; gap: 2rem; }
        @media (width >= 960px) {
          .page { grid-template-columns: 1fr 300px; }
        }
        .page > main,
        .page > aside { container-type: inline-size; }
        /* ProductCard now adapts automatically in both columns */
      `),
      table(
        ['', t('Media queries', 'Media queries'), t('Container queries', 'Container queries')],
        [t('بتسأل عن', 'Asks about'), t('الـ viewport والجهاز', 'The viewport and device'), t('الـ container ancestor', 'The ancestor container')],
        [t('أحسن لـ', 'Best for'), t('page layout، تفضيلات المستخدم (dark mode، reduced motion)، hover/pointer', 'Page layout, user preferences (dark mode, reduced motion), hover/pointer'), t('components قابلة لإعادة الاستخدام', 'Reusable components')],
        [t('الـ component', 'The component'), t('مرتبط بمكانه في الصفحة', 'Coupled to its page position'), t('مستقل ومحمول', 'Independent and portable')],
      ),
      mistake(
        'تحط `@container` على نفس العنصر اللي عليه `container-type` وتستغرب إنها مش شغالة. الـ query بتأثر على الأولاد بس.',
        'Styling the very element that has `container-type` inside its own `@container` and wondering why it fails. The query only affects descendants.',
      ),
      tip(
        'اعمل الـ container على wrapper بسيط (`.card-wrapper`) بدل الـ component نفسه — كده الـ card تقدر تغيّر الـ layout بتاعها بحرية.',
        'Make a simple wrapper (`.card-wrapper`) the container rather than the component itself — then the card can change its own layout freely.',
      ),
      best(
        'Media queries للـ macro layout، container queries للـ micro layout. ده بيخلي design system components تشتغل في أي مكان من غير props زي `compact={true}`.',
        'Media queries for macro layout, container queries for micro layout. That lets design-system components work anywhere without props like `compact={true}`.',
      ),
    ]),
    sec('playground', t('جرّب بنفسك', 'Try it yourself'), [
      p(
        "اسحب الـ slider عشان تغيّر عرض الـ container (مش الشاشة) وشوف الـ card بتغيّر الـ layout.",
        'Drag the slider to change the container width (not the screen) and watch the card switch layouts.',
      ),
      playground({
        html: `<input id="w" type="range" min="220" max="760" value="320"> <span id="out">320px</span>
<div class="wrap" id="wrap">
  <article class="card">
    <div class="card__img"></div>
    <div><h3 class="card__title">Egyptian Cotton Tee</h3><p>Soft, breathable, made in Mahalla.</p></div>
    <button>Add</button>
  </article>
</div>`,
        css: `.wrap { container: card / inline-size; width: 320px; border: 1px dashed #999; padding: 8px; }
.card { display: grid; gap: 12px; padding: clamp(8px, 4cqi, 24px); background: #f4f4f8; border-radius: 12px; }
.card__img { aspect-ratio: 4 / 3; background: linear-gradient(135deg, #6a8dff, #9be7c4); border-radius: 8px; }
.card__title { margin: 0; font-size: clamp(1rem, 0.8rem + 2.5cqi, 1.6rem); }
@container card (width >= 420px) { .card { grid-template-columns: 140px 1fr; align-items: center; } .card button { grid-column: 2; justify-self: start; } }
@container card (width >= 620px) { .card { grid-template-columns: 200px 1fr auto; } .card button { grid-column: auto; } }`,
        js: `const w = document.getElementById('w'), wrap = document.getElementById('wrap'), out = document.getElementById('out');
w.addEventListener('input', () => { wrap.style.width = w.value + 'px'; out.textContent = w.value + 'px'; });
console.log('Resize the container, not the window.');`,
      }),
    ]),
  ],
  quiz: [
    {
      q: t('Container query بتسأل عن حجم مين؟', 'Whose size does a container query check?'),
      options: [t('الـ viewport', 'The viewport'), t('العنصر نفسه', 'The element itself'), t('أقرب ancestor معلَن كـ container', 'The nearest ancestor declared as a container'), t('الـ `<body>`', 'The `<body>`')],
      answer: 2,
      explanation: t('العنصر مايقدرش يعمل query على نفسه.', 'An element cannot query itself.'),
      difficulty: 'beginner',
    },
    {
      q: t('ليه `container-type: size` ممكن يخلي العنصر ينهار لارتفاع 0؟', 'Why might `container-type: size` collapse an element to zero height?'),
      options: [t('bug في الـ browser', 'A browser bug'), t('الـ size containment بيمنع إن الارتفاع يتحسب من الأولاد', 'Size containment prevents height from being derived from children'), t('محتاج `display: grid`', 'It needs `display: grid`'), t('مش بيحصل', 'It does not happen')],
      answer: 1,
      explanation: t('عشان كده `inline-size` هو الـ default العملي.', 'That is why `inline-size` is the practical default.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`20cqi` في container عرضه 500px يساوي؟', '`20cqi` in a 500px-wide container equals?'),
      options: ['20px', '100px', '50px', t('20% من الـ viewport', '20% of the viewport')],
      answer: 1,
      explanation: t('1cqi = 1% من الـ inline size = 5px.', '1cqi = 1% of the inline size = 5px.'),
      difficulty: 'beginner',
    },
    {
      q: t('`prefers-reduced-motion` تستخدمه في media ولا container query؟', '`prefers-reduced-motion`: media or container query?'),
      options: ['Media query', 'Container query', t('الاتنين', 'Both'), t('ولا واحد', 'Neither')],
      answer: 0,
      explanation: t('ده تفضيل مستخدم/جهاز، مالوش علاقة بالـ container.', 'It is a user/device preference, unrelated to any container.'),
      difficulty: 'intermediate',
    },
  ],
  exercises: [
    {
      title: t('Stat widget بيتأقلم', 'An adaptive stat widget'),
      difficulty: 'intermediate',
      requirements: [
        t('widget فيه icon و رقم و label و sparkline. تحت 240px: الرقم و label بس. من 240px: icon جنب الرقم. من 400px: الـ sparkline يظهر جنبهم.', 'A widget with an icon, number, label and sparkline. Under 240px: number and label only. From 240px: icon beside the number. From 400px: the sparkline appears alongside.'),
        t('حجم الرقم fluid بـ `cqi`.', 'The number size is fluid with `cqi`.'),
      ],
      hints: [t('ابدأ mobile-first: أصغر حالة من غير queries، وضيف بـ `>=`.', 'Go mobile-first: the smallest state without queries, then add with `>=`.')],
      expected: t('نفس الـ widget بيشتغل في dashboard grid بـ 4 أعمدة وفي sidebar.', 'The same widget works in a 4-column dashboard grid and in a sidebar.'),
      solution: { lang: 'css', code: `.stat-wrap { container: stat / inline-size; }

.stat { display: grid; gap: 0.25rem; padding: 1rem; }
.stat__icon, .stat__spark { display: none; }
.stat__value { font-size: clamp(1.5rem, 1rem + 6cqi, 3rem); font-weight: 700; }

@container stat (width >= 240px) {
  .stat { grid-template-columns: auto 1fr; align-items: center; column-gap: 0.75rem; }
  .stat__icon { display: block; grid-row: span 2; width: 40px; }
}

@container stat (width >= 400px) {
  .stat { grid-template-columns: auto 1fr 140px; }
  .stat__spark { display: block; grid-row: span 2; }
}` },
      explanation: t('الـ widget مابقاش يعرف أي حاجة عن الصفحة؛ الـ wrapper هو اللي بيحدد المساحة. ده بيقلل الـ variants في الـ design system.', 'The widget no longer knows anything about the page; the wrapper defines the space. This reduces variants in the design system.'),
    },
  ],
  interview: [
    {
      q: t('إيه الفرق بين media queries و container queries، وامتى تستخدم كل واحدة؟', 'What is the difference between media and container queries, and when do you use each?'),
      a: t('الـ media query بتسأل عن الـ viewport/الجهاز؛ الـ container query بتسأل عن حجم ancestor معين. بستخدم media للـ page layout وتفضيلات المستخدم (`prefers-color-scheme`، `hover`)، و container للـ components اللي بتتحط في أماكن بعروض مختلفة (cards، widgets) عشان تبقى portable.', 'A media query asks about the viewport/device; a container query asks about a specific ancestor\'s size. I use media for page layout and user preferences (`prefers-color-scheme`, `hover`), and container queries for components placed in slots of varying widths (cards, widgets) so they stay portable.'),
      level: 'junior',
      kind: 'concept',
    },
    {
      q: t('حطيت `container-type: inline-size` على flex item والـ layout اتكسر. ليه؟', 'You put `container-type: inline-size` on a flex item and the layout broke. Why?'),
      a: t('الـ inline-size containment بيخلي العرض الـ intrinsic بتاع العنصر صفر (مابيتحسبش من المحتوى). flex item بـ `flex: 0 1 auto` بياخد عرضه من المحتوى، فبينكمش. الحل: أديله عرض/`flex: 1`، أو حط الـ container على wrapper بياخد عرض الـ parent.', 'Inline-size containment makes the element\'s intrinsic width zero (not derived from content). A flex item with `flex: 0 1 auto` sizes from its content, so it shrinks. Fix: give it a width/`flex: 1`, or put the container on a wrapper that takes the parent\'s width.'),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['responsive-media-queries', 'responsive-layouts', 'responsive-typography', 'responsive-testing', 'css', 'tailwind'],
  realWorld: [
    t('الـ design systems الحديثة (زي Shopify Polaris) بتستخدم container queries عشان الـ components تشتغل في أي panel.', 'Modern design systems (like Shopify Polaris) use container queries so components work in any panel.'),
    t('Tailwind فيه `@container` و variants زي `@md:` built-in من v4.', 'Tailwind ships `@container` and variants like `@md:` built in since v4.'),
  ],
};

export default lesson;
