import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const cssBoxLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 4
  {
    id: 'css-box-model',
    title: t('الـ Box Model والـ Display والـ Overflow', 'The Box Model, Display and Overflow'),
    summary: t(
      'كل عنصر في الصفحة عبارة عن صندوق: content و padding و border و margin. هنفهم box-sizing، والـ margin collapse، وأنواع الـ display، وإزاي نتحكم في الـ overflow.',
      'Every element is a box: content, padding, border and margin. We cover box-sizing, margin collapsing, display types and overflow control.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    prerequisites: ['css-syntax-selectors'],
    objectives: [
      t('ترسم الـ box model وتعرف كل طبقة', 'Draw the box model and name each layer'),
      t('تفهم الفرق بين content-box و border-box', 'Understand content-box vs border-box'),
      t('تتوقع الـ margin collapse', 'Predict margin collapsing'),
      t('تفرق بين block و inline و inline-block', 'Distinguish block, inline and inline-block'),
      t('تتحكم في الـ overflow', 'Control overflow'),
    ],
    sections: [
      sec('layers', t('طبقات الصندوق', 'The layers of the box'), [
        p(
          "تخيل كل عنصر علبة هدية: الـ **content** هو الهدية، الـ **padding** هو الفلين اللي حواليها جوه العلبة، الـ **border** هو جدار العلبة، والـ **margin** هو المسافة بين العلبة دي واللي جنبها على الرف. الـ background بيتمد لحد الـ border، والـ margin دايماً شفاف.",
          'Picture each element as a gift box: the **content** is the gift, **padding** is the foam around it inside the box, the **border** is the box wall, and **margin** is the gap between this box and its neighbours on the shelf. The background extends to the border; margin is always transparent.',
        ),
        diagram(`
          flowchart TB
            subgraph M["margin - transparent, outside"]
              subgraph B["border"]
                subgraph P["padding - background shows here"]
                  C["content: width x height"]
                end
              end
            end
        `, t('الـ Box Model من برّه لجوه', 'The box model, outside to inside')),
        code('css', `
          .card {
            width: 300px;
            padding: 20px;           /* top right bottom left = 20 */
            border: 2px solid #ddd;
            margin: 16px auto;       /* vertical 16, horizontal auto = center */
          }
        `, {
          notes: [
            [3, 'Shorthand: قيمة واحدة = 4 جهات. قيمتين = (فوق/تحت) (يمين/شمال). 4 قيم = مع عقارب الساعة من فوق.', 'Shorthand: one value = all sides; two = vertical horizontal; four = clockwise from top.'],
            [5, '`margin-inline: auto` على block بعرض محدد = توسيط أفقي.', '`auto` horizontal margins on a fixed-width block centre it.'],
          ],
        }),
      ]),
      sec('box-sizing', t('box-sizing: ليه كل الناس بتغيره', 'box-sizing: why everyone changes it'), [
        p(
          "الـ default هو `content-box`: الـ `width` بيتطبق على الـ content بس، والـ padding والـ border بيتضافوا عليه. يعني `.card` اللي فوق عرضها الحقيقي 300 + 40 + 4 = **344px**. مع `border-box` الـ width بيشمل الـ padding والـ border، فالعرض 300px بالظبط.",
          'The default is `content-box`: `width` applies to the content only, and padding and border are added on top. The `.card` above is really 300 + 40 + 4 = **344px** wide. With `border-box`, width includes padding and border, so it is exactly 300px.',
        ),
        playground({
          title: t('content-box vs border-box', 'content-box vs border-box'),
          html: `
            <div class="box a">content-box</div>
            <div class="box b">border-box</div>
          `,
          css: `
            body { font-family: system-ui; }
            .box { width: 200px; padding: 20px; border: 8px solid #2563eb; margin-bottom: 12px; background: #dbeafe; }
            .a { box-sizing: content-box; }
            .b { box-sizing: border-box; }
          `,
          js: `
            document.querySelectorAll('.box').forEach((el) => console.log(el.textContent, '→ rendered width:', el.offsetWidth + 'px'));
          `,
        }),
        code('css', `
          *, *::before, *::after {
            box-sizing: border-box;
          }
        `, {
          notes: [[1, 'أول سطر في أي reset حديث. لاحظ إن الـ pseudo-elements مش بيتختاروا بـ `*` لوحدها.', 'The first line of every modern reset. Note that pseudo-elements are not matched by `*` alone.']],
        }),
      ]),
      sec('margin-collapse', t('الـ Margin Collapse', 'Margin collapsing'), [
        p(
          "الـ vertical margins بين block elements متجاورين **بتندمج**: بدل ما يتجمعوا، بياخدوا الأكبر بس. `h2 { margin-bottom: 24px }` و `p { margin-top: 16px }` = المسافة 24 مش 40. وكمان margin أول ابن ممكن \"يهرب\" برّه الأب لو الأب مفيهوش padding أو border.",
          'Vertical margins between adjacent block elements **collapse**: instead of adding, the larger one wins. `h2 { margin-bottom: 24px }` and `p { margin-top: 16px }` produce 24px, not 40. A first child\'s top margin can also "escape" its parent if the parent has no padding or border.',
        ),
        ul(
          ['بيحصل في الاتجاه الـ vertical بس (في الكتابة الأفقية).', 'Only in the block (vertical) direction.'],
          ['مش بيحصل جوه flex أو grid container.', 'Never inside flex or grid containers.'],
          ['بيتمنع لو الأب فيه padding أو border، أو `display: flow-root`.', 'Prevented by parent padding/border or `display: flow-root`.'],
        ),
        best(
          "عشان تتجنب المفاجآت: حط margins في اتجاه واحد بس (مثلاً `margin-block-end`)، أو استخدم `gap` في flex/grid للمسافات بين العناصر.",
          'To avoid surprises: apply margins in one direction only (e.g. `margin-block-end`), or use `gap` in flex/grid for spacing between items.',
        ),
      ]),
      sec('display', t('الـ Display', 'Display types'), [
        table(
          ['display', t('بيبدأ في سطر جديد؟', 'New line?'), t('width/height بيشتغلوا؟', 'width/height work?'), t('vertical margin/padding', 'Vertical margin/padding'), t('أمثلة default', 'Default examples')],
          ['block', t('أيوه، وبياخد العرض كله', 'Yes, full width'), t('أيوه', 'Yes'), t('أيوه', 'Yes'), 'div, p, h1, section'],
          ['inline', t('لأ', 'No'), t('لأ', 'No'), t('الـ padding بيترسم بس مش بيزق السطور', 'Padding paints but does not push lines'), 'span, a, strong'],
          ['inline-block', t('لأ', 'No'), t('أيوه', 'Yes'), t('أيوه', 'Yes'), 'button, img (replaced)'],
          ['none', t('مش موجود في الـ layout', 'Removed from layout'), '—', '—', 'head, [hidden]'],
          ['flex / grid', t('block من برّه', 'Block outside'), t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('layout لأبنائه', 'Lays out children')],
        ),
        playground({
          title: t('block vs inline vs inline-block', 'block vs inline vs inline-block'),
          html: `
            <p>نص قبل <span class="i">inline</span> نص بعد</p>
            <p>نص قبل <span class="ib">inline-block</span> نص بعد</p>
            <p>نص قبل <span class="b">block</span> نص بعد</p>
          `,
          css: `
            body { font-family: system-ui; line-height: 1.6; }
            span { width: 140px; padding: 12px; background: #fde68a; border: 1px solid #d97706; }
            .i { display: inline; }
            .ib { display: inline-block; }
            .b { display: block; }
          `,
        }),
        info(
          "الـ display ليه شقين: **outer** (العنصر بيتصرف إزاي مع اللي جنبه: block/inline) و **inner** (بيرتب أبناؤه إزاي: flow/flex/grid). عشان كده فيه `inline-flex` و `inline-grid`، والـ syntax الجديد `display: inline flex`.",
          'display has two parts: **outer** (how the box behaves among siblings: block/inline) and **inner** (how it lays out children: flow/flex/grid). Hence `inline-flex`, `inline-grid` and the multi-keyword syntax `display: inline flex`.',
        ),
        table(
          [t('طريقة الإخفاء', 'Hiding method'), t('بياخد مساحة؟', 'Takes space?'), t('الـ screen reader؟', 'Screen reader?'), t('بيتعمله click؟', 'Clickable?')],
          ['display: none', t('لأ', 'No'), t('لأ', 'No'), t('لأ', 'No')],
          ['visibility: hidden', t('أيوه', 'Yes'), t('لأ', 'No'), t('لأ', 'No')],
          ['opacity: 0', t('أيوه', 'Yes'), t('أيوه', 'Yes'), t('أيوه!', 'Yes!')],
          ['.visually-hidden', t('لأ تقريباً', 'Practically no'), t('أيوه', 'Yes'), t('لأ', 'No')],
        ),
      ]),
      sec('overflow', t('الـ Overflow', 'Overflow'), [
        p(
          "لما المحتوى أكبر من الصندوق (ارتفاع ثابت، كلمة طويلة، صورة عريضة)، الـ `overflow` بيحدد اللي يحصل.",
          'When content is larger than its box (fixed height, long word, wide image), `overflow` decides what happens.',
        ),
        table(
          [t('القيمة', 'Value'), t('السلوك', 'Behaviour')],
          ['visible', t('الافتراضي: المحتوى بيطلع برّه', 'Default: content spills out')],
          ['hidden', t('بيتقص (بس لسه يتعمله scroll بالـ JS)', 'Clipped (still scrollable via JS)')],
          ['clip', t('بيتقص نهائي ومش بيعمل scroll container', 'Clipped, and not a scroll container')],
          ['scroll', t('scrollbars دايماً', 'Always shows scrollbars')],
          ['auto', t('scrollbars لما يحتاج بس — الأنسب غالباً', 'Scrollbars only when needed — usually best')],
        ),
        playground({
          title: t('overflow و الكلمات الطويلة', 'Overflow and long words'),
          html: `
            <div class="box">Supercalifragilisticexpialidocious_https://example.com/a/very/long/url/that/never/ends</div>
            <div class="box wrap">Supercalifragilisticexpialidocious_https://example.com/a/very/long/url/that/never/ends</div>
            <div class="box scroll">سطر<br>سطر<br>سطر<br>سطر<br>سطر<br>سطر</div>
          `,
          css: `
            body { font-family: system-ui; }
            .box { width: 180px; border: 2px solid #94a3b8; margin-bottom: 12px; padding: 6px; }
            .wrap { overflow-wrap: anywhere; }
            .scroll { height: 70px; overflow: auto; }
          `,
        }),
        warn(
          "`overflow: hidden` على أب بيعمل scroll container، وده بيبوظ `position: sticky` لأي ابن جواه. استخدم `overflow: clip` لو عايز تقص بس.",
          '`overflow: hidden` on an ancestor creates a scroll container, which breaks `position: sticky` on descendants. Use `overflow: clip` if you only need clipping.',
        ),
      ]),
      sec('logical', t('الـ Logical properties و RTL', 'Logical properties and RTL'), [
        p(
          "بدل `margin-left` و `padding-right`، استخدم `margin-inline-start` و `padding-inline-end`. في LTR الـ start = شمال، وفي RTL (العربي) الـ start = يمين. يعني نفس الـ CSS يشتغل للغتين من غير ما تكتب override.",
          'Instead of `margin-left` and `padding-right`, use `margin-inline-start` and `padding-inline-end`. In LTR, start = left; in RTL (Arabic), start = right. The same CSS works for both directions without overrides.',
        ),
        table(
          [t('Physical', 'Physical'), t('Logical', 'Logical')],
          ['margin-left / right', 'margin-inline-start / end'],
          ['margin-top / bottom', 'margin-block-start / end'],
          ['width / height', 'inline-size / block-size'],
          ['left: 0', 'inset-inline-start: 0'],
          ['text-align: left', 'text-align: start'],
        ),
        best(
          "في أي موقع عربي/إنجليزي استخدم logical properties من الأول. Tailwind عندها `ms-*` و `me-*` و `ps-*` لنفس السبب.",
          'For any Arabic/English site, use logical properties from day one. Tailwind provides `ms-*`, `me-*` and `ps-*` for the same reason.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`width: 200px; padding: 10px; border: 5px` مع content-box. العرض الكلي؟', '`width: 200px; padding: 10px; border: 5px` with content-box. Total width?'),
        options: ['200px', '220px', '230px', '210px'].map((x) => t(x, x)),
        answer: 2,
        explanation: t('200 + 10×2 + 5×2 = 230.', '200 + 10×2 + 5×2 = 230.'),
        difficulty: 'beginner',
      },
      {
        q: t('فقرتين: الأولى margin-bottom 30px والتانية margin-top 20px. المسافة؟', 'Two paragraphs: first margin-bottom 30px, second margin-top 20px. Gap?'),
        options: ['50px', '30px', '20px', '10px'].map((x) => t(x, x)),
        answer: 1,
        explanation: t('Margin collapse: الأكبر بس.', 'Margin collapse: the larger wins.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`width` على `<span>` مش بيشتغل. ليه؟', '`width` on a `<span>` has no effect. Why?'),
        options: [t('bug', 'A bug'), t('الـ span inline، والـ inline boxes بتتجاهل width/height', 'span is inline; inline boxes ignore width/height'), t('محتاج !important', 'Needs !important'), t('لازم px', 'Must use px')],
        answer: 1,
        explanation: t('حوله inline-block أو block.', 'Make it inline-block or block.'),
        difficulty: 'beginner',
      },
      {
        q: t('أنهي طريقة إخفاء العنصر بيفضل يتعمله click؟', 'Which hiding method leaves the element clickable?'),
        options: ['display: none', 'visibility: hidden', 'opacity: 0', '[hidden]'].map((x) => t(x, x)),
        answer: 2,
        explanation: t('opacity بيخليه شفاف بس لسه موجود وتفاعلي.', 'opacity makes it transparent but it is still present and interactive.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('كارت بمقاسات دقيقة', 'A pixel-exact card'),
        difficulty: 'beginner',
        requirements: [
          t('كارت عرضه الكلي 320px بالظبط مع padding 24 و border 1.', 'A card exactly 320px wide overall with 24px padding and a 1px border.'),
          t('متوسط أفقياً، وفيه مسافة 16px تحته.', 'Horizontally centred with 16px below.'),
          t('النصوص الطويلة متطلعش برّه.', 'Long text must not overflow.'),
          t('استخدم logical properties.', 'Use logical properties.'),
        ],
        solution: {
          lang: 'css',
          code: `*, *::before, *::after { box-sizing: border-box; }

.card {
  inline-size: 320px;
  max-inline-size: 100%;
  padding: 24px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  margin-inline: auto;
  margin-block-end: 16px;
  overflow-wrap: anywhere;
}`,
        },
        explanation: t('border-box بيخلي 320 تشمل كل حاجة، و max-inline-size يمنع الكارت يطلع برّه الشاشات الصغيرة، و overflow-wrap يكسر الـ URLs الطويلة.', 'border-box makes 320 include everything; max-inline-size prevents overflow on small screens; overflow-wrap breaks long URLs.'),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ box model و box-sizing.', 'Explain the box model and box-sizing.'),
        a: t(
          'كل عنصر صندوق: content ← padding ← border ← margin. مع `content-box` (الافتراضي) الـ width للـ content بس، فالعرض الحقيقي = width + padding + border. مع `border-box` الـ width بيشمل الـ padding والـ border، وده أسهل في الحساب خصوصاً مع النسب المئوية، فبنطبقه على كل العناصر.',
          'Every element is a box: content → padding → border → margin. With `content-box` (default), width applies to content only, so rendered width = width + padding + border. With `border-box`, width includes padding and border, which is far easier to reason about, especially with percentages, so we apply it globally.',
        ),
        level: 'beginner',
        kind: 'concept',
      },
      {
        q: t('إيه هو margin collapsing وإزاي تمنعه؟', 'What is margin collapsing and how do you prevent it?'),
        a: t(
          'الـ vertical margins المتلاصقة في الـ normal flow بتندمج للأكبر، وده بيحصل بين siblings، وبين الأب وأول/آخر ابن لو مفيش padding/border/content بينهم، وفي العناصر الفاضية. بيتمنع بـ padding أو border على الأب، أو `display: flow-root`، أو بإنك تستخدم flex/grid مع gap.',
          'Adjoining vertical margins in normal flow combine into the larger one — between siblings, between a parent and its first/last child with nothing separating them, and in empty blocks. Prevent it with parent padding/border, `display: flow-root`, or flex/grid with gap.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['css-units-colors', 'css-positioning', 'css-flexbox', 'html-text-content'],
    realWorld: [
      t('كل CSS reset حديث (modern-normalize، Tailwind Preflight) بيبدأ بـ box-sizing: border-box.', 'Every modern reset (modern-normalize, Tailwind Preflight) starts with box-sizing: border-box.'),
      t('المواقع ثنائية اللغة زي المصارف المصرية بتعتمد على logical properties عشان RTL.', 'Bilingual sites such as Egyptian banks rely on logical properties for RTL.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 5
  {
    id: 'css-units-colors',
    title: t('الوحدات والألوان والخلفيات', 'Units, Colours and Backgrounds'),
    summary: t(
      'px و % و em و rem و vh و vw و fr وإمتى تستخدم كل واحدة، وصيغ الألوان (hex, rgb, hsl, oklch)، والـ backgrounds والـ gradients.',
      'px, %, em, rem, vh, vw and fr and when to use each; colour formats (hex, rgb, hsl, oklch); backgrounds and gradients.',
    ),
    difficulty: 'beginner',
    minutes: 18,
    prerequisites: ['css-box-model'],
    objectives: [
      t('تختار الوحدة المناسبة لكل حالة', 'Choose the right unit for each case'),
      t('تفهم الفرق الجوهري بين em و rem', 'Understand the key difference between em and rem'),
      t('تعرف مشكلة 100vh على الموبايل وحلها', 'Know the 100vh mobile problem and its fix'),
      t('تستخدم صيغ الألوان الحديثة', 'Use modern colour formats'),
      t('تعمل backgrounds و gradients', 'Build backgrounds and gradients'),
    ],
    sections: [
      sec('absolute-relative', t('الوحدات المطلقة والنسبية', 'Absolute and relative units'), [
        table(
          [t('الوحدة', 'Unit'), t('نسبة لإيه', 'Relative to'), t('استخدمها لـ', 'Use for')],
          ['px', t('ثابت (CSS pixel)', 'Fixed (CSS pixel)'), t('borders، shadows', 'Borders, shadows')],
          ['%', t('الأب (حسب الـ property)', 'Parent (depends on property)'), t('عروض مرنة', 'Fluid widths')],
          ['em', t('font-size العنصر نفسه', 'The element\'s own font-size'), t('padding بيكبر مع النص (أزرار)', 'Padding that scales with text (buttons)')],
          ['rem', t('font-size الـ root (html)', 'Root (html) font-size'), t('font sizes و spacing عموماً', 'Font sizes and spacing generally')],
          ['vw / vh', t('1% من عرض/ارتفاع الـ viewport', '1% of viewport width/height'), t('أقسام full screen', 'Full-screen sections')],
          ['dvh / svh / lvh', t('viewport الموبايل الديناميكي/الصغير/الكبير', 'Dynamic/small/large mobile viewport'), t('بدل 100vh على الموبايل', 'Replace 100vh on mobile')],
          ['ch', t('عرض حرف "0"', 'Width of "0"'), t('عرض الفقرات (`max-width: 65ch`)', 'Paragraph width (`max-width: 65ch`)')],
          ['fr', t('جزء من المساحة الفاضية في Grid', 'Share of free space in Grid'), t('أعمدة Grid', 'Grid tracks')],
          ['cqi', t('1% من عرض الـ container', '1% of container inline size'), t('container queries', 'Container queries')],
        ),
      ]),
      sec('em-rem', t('em vs rem', 'em vs rem'), [
        p(
          "الـ `em` بيتحسب من الـ font-size بتاع العنصر نفسه (ولما يكون على `font-size` نفسه، من الأب). المشكلة إنه بيتراكم: قائمة جوه قائمة جوه قائمة كل واحدة `font-size: 1.2em` → النص بيكبر 1.2 × 1.2 × 1.2. الـ `rem` دايماً من الـ `html`، فمفيش تراكم.",
          '`em` is computed from the element\'s own font-size (and when used on `font-size` itself, from the parent\'s). The problem is compounding: nested lists each with `font-size: 1.2em` grow 1.2 × 1.2 × 1.2. `rem` always refers to `html`, so it never compounds.',
        ),
        playground({
          title: t('التراكم في em', 'em compounding'),
          html: `
            <div class="em">em 1<div class="em">em 2<div class="em">em 3</div></div></div>
            <div class="rem">rem 1<div class="rem">rem 2<div class="rem">rem 3</div></div></div>
          `,
          css: `
            body { font-family: system-ui; }
            .em { font-size: 1.3em; padding-inline-start: 1em; border-inline-start: 2px solid #f59e0b; }
            .rem { font-size: 1.3rem; padding-inline-start: 1rem; border-inline-start: 2px solid #2563eb; }
          `,
        }),
        best(
          "متحطش `html { font-size: 62.5% }` أو px على الـ html. سيب الافتراضي (16px) عشان لو المستخدم كبّر الخط من إعدادات المتصفح، موقعك كله يكبر معاه — ده سبب استخدام rem أصلاً.",
          'Do not set px on `html` (nor rely on the 62.5% trick without care). Leave the default (16px) so if users increase their browser font size, your whole site scales — the very reason to use rem.',
        ),
        tip(
          "قاعدة عملية: `rem` للـ font-size والمسافات، `em` للـ padding جوه الأزرار والـ badges (عشان يكبر مع نصهم)، `px` للـ borders، `%`/`fr` للعروض.",
          'Rule of thumb: `rem` for font sizes and spacing, `em` for padding inside buttons/badges (so it scales with their text), `px` for borders, `%`/`fr` for widths.',
        ),
      ]),
      sec('viewport', t('مشكلة 100vh على الموبايل', 'The 100vh mobile problem'), [
        p(
          "على الموبايل، الـ address bar بيظهر ويختفي مع الـ scroll. الـ `100vh` بيتحسب على أكبر ارتفاع (والـ bar مخفي)، فالـ hero بيطلع أطول من الشاشة والزرار اللي تحت بيستخبى.",
          'On mobile the address bar shows and hides while scrolling. `100vh` is calculated for the largest height (bar hidden), so a hero section is taller than the visible screen and its bottom button gets hidden.',
        ),
        code('css', `
          .hero {
            min-height: 100vh;   /* fallback */
            min-height: 100svh;  /* small viewport: الـ bar ظاهر */
          }
          .chat-screen { height: 100dvh; } /* بيتغير مع الـ bar */
        `, {
          notes: [
            [2, 'المتصفحات القديمة هتستخدم السطر ده وتتجاهل اللي بعده.', 'Older browsers use this line and ignore the next.'],
            [5, '`dvh` بيتحدث مع ظهور واختفاء الـ bar — ممكن يعمل relayout وانت بتعمل scroll، فاستخدمه بحذر.', '`dvh` updates as the bar moves — it may relayout while scrolling, so use it judiciously.'],
          ],
        }),
        version('الـ `svh` و `lvh` و `dvh` مدعومين في كل المتصفحات الحديثة من 2023.', '`svh`, `lvh` and `dvh` are supported in all modern browsers since 2023.'),
      ]),
      sec('colors', t('الألوان', 'Colours'), [
        code('css', `
          .a { color: #2563eb; }                 /* hex */
          .b { color: #2563eb80; }               /* hex + alpha 50% */
          .c { color: rgb(37 99 235 / 0.5); }    /* modern space syntax */
          .d { color: hsl(221 83% 53%); }        /* hue saturation lightness */
          .e { color: oklch(0.55 0.2 260); }     /* perceptual */
          .f { color: color-mix(in oklch, var(--brand) 70%, white); }
          .g { color: currentColor; }
        `, {
          notes: [
            [4, 'الـ HSL سهل تعدله يدوي: غيّر الـ lightness بس عشان تعمل shades.', 'HSL is easy to tweak by hand: change lightness for shades.'],
            [5, 'الـ OKLCH lightness فيه متساوي للعين — درجتين بنفس الـ L شكلهم بنفس الإضاءة فعلاً، وده مهم للـ design systems.', 'OKLCH lightness is perceptually uniform — two colours with the same L genuinely look equally light, vital for design systems.'],
            [6, '`color-mix()` بيعمل درجات من لون أساسي.', '`color-mix()` derives tints from a base colour.'],
            [7, 'القيمة الحالية لـ `color` — مفيد للـ borders والأيقونات.', 'The current `color` value — handy for borders and icons.'],
          ],
        }),
        version(
          "`oklch()` و `color-mix()` مدعومين في كل المتصفحات الحديثة من 2023، و Tailwind v4 بيعرّف كل ألوانه بـ oklch.",
          '`oklch()` and `color-mix()` are supported in all modern browsers since 2023, and Tailwind v4 defines its entire palette in oklch.',
        ),
        warn(
          "خلي بالك من الـ contrast: النص الرمادي الفاتح على أبيض شيك بس ممكن ميتقريش. 4.5:1 على الأقل — شوف [[html-accessibility]].",
          'Watch contrast: light grey on white looks elegant but may be unreadable. Aim for at least 4.5:1 — see [[html-accessibility]].',
        ),
      ]),
      sec('backgrounds', t('الخلفيات والـ Gradients', 'Backgrounds and gradients'), [
        playground({
          title: t('خلفيات متعددة و gradients', 'Layered backgrounds and gradients'),
          html: `
            <div class="hero"><h1>عروض رمضان</h1></div>
            <div class="row"><div class="linear"></div><div class="radial"></div><div class="conic"></div></div>
          `,
          css: `
            body { font-family: system-ui; margin: 0; }
            .hero {
              min-height: 180px; display: grid; place-items: center; color: white;
              background:
                linear-gradient(to bottom, rgb(0 0 0 / .1), rgb(0 0 0 / .6)),
                url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Ccircle cx='20' cy='20' r='3' fill='%23fbbf24'/%3E%3C/svg%3E"),
                #1e3a8a;
              background-size: auto, 40px 40px, auto;
            }
            .row { display: flex; gap: 8px; padding: 8px; }
            .row div { flex: 1; height: 80px; border-radius: 8px; }
            .linear { background: linear-gradient(135deg, #f97316, #db2777); }
            .radial { background: radial-gradient(circle at 30% 30%, #fde68a, #f59e0b 60%, #92400e); }
            .conic { background: conic-gradient(#22c55e 0 40%, #e5e7eb 0); }
          `,
        }),
        table(
          ['Property', t('بيعمل إيه', 'Does what')],
          ['background-size: cover', t('يملا المساحة ويقص الزيادة', 'Fill, cropping overflow')],
          ['background-size: contain', t('يبان كله حتى لو فيه فراغ', 'Show all, possibly leaving gaps')],
          ['background-position: center', t('يوسّط', 'Centre')],
          ['background-repeat: no-repeat', t('من غير تكرار', 'No tiling')],
          ['background-attachment: fixed', t('parallax بسيط (تقيل على الموبايل)', 'Simple parallax (costly on mobile)')],
        ),
        mistake(
          "تحط صورة مهمة (منتج، صورة شخص) كـ `background-image` — مفيهاش alt، ومش بتظهر في الطباعة، ومحركات البحث مش بتشوفها. الـ background للديكور، والـ `<img>` للمحتوى.",
          'Using a meaningful image (a product, a person) as `background-image` — it has no alt, may not print, and search engines ignore it. Backgrounds are for decoration; `<img>` is for content.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`html` font-size 16px، والأب 20px. قيمة `2rem` في الابن؟', '`html` is 16px and parent is 20px. What is `2rem` in the child?'),
        options: ['40px', '32px', '36px', '20px'].map((x) => t(x, x)),
        answer: 1,
        explanation: t('rem من الـ root دايماً: 2 × 16.', 'rem always uses the root: 2 × 16.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `100vh` مشكلة على الموبايل؟', 'Why is `100vh` problematic on mobile?'),
        options: [t('مش مدعوم', 'Unsupported'), t('بيتحسب والـ address bar مخفي فبيطلع أطول من الشاشة الظاهرة', 'It is computed with the address bar hidden, so it exceeds the visible screen'), t('بطيء', 'Slow'), t('بيتجاهل الـ zoom', 'Ignores zoom')],
        answer: 1,
        explanation: t('الحل svh أو dvh.', 'Use svh or dvh.'),
        difficulty: 'intermediate',
      },
      {
        q: t('أنسب وحدة لعرض فقرة مقروء؟', 'Best unit for a readable paragraph width?'),
        options: ['px', 'vw', 'ch', 'fr'].map((x) => t(x, x)),
        answer: 2,
        explanation: t('`max-width: 65ch` ≈ 65 حرف في السطر.', '`max-width: 65ch` ≈ 65 characters per line.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('زرار بيكبر مع النص', 'A button that scales with its text'),
        difficulty: 'beginner',
        requirements: [
          t('`.btn` حجم الخط 1rem، والـ padding بالـ em.', '`.btn` with 1rem font-size and em-based padding.'),
          t('`.btn--lg` يغير الـ font-size بس، والـ padding يكبر لوحده.', '`.btn--lg` changes only font-size; padding scales automatically.'),
          t('لون الخلفية oklch وحالة hover أغمق بـ color-mix.', 'An oklch background with a darker hover via color-mix.'),
        ],
        solution: {
          lang: 'css',
          code: `.btn {
  --bg: oklch(0.55 0.2 260);
  font-size: 1rem;
  padding: 0.6em 1.2em;
  border-radius: 0.5em;
  border: 0;
  color: white;
  background: var(--bg);
}
.btn:hover {
  background: color-mix(in oklch, var(--bg) 80%, black);
}
.btn--lg {
  font-size: 1.25rem;
}`,
        },
        explanation: t('لأن الـ padding والـ radius بالـ em، تغيير الـ font-size بس بيعمل scale للزرار كله بنسب ثابتة.', 'Because padding and radius are in em, changing only font-size scales the entire button proportionally.'),
      },
    ],
    interview: [
      {
        q: t('إمتى تستخدم em وإمتى rem؟', 'When do you use em vs rem?'),
        a: t(
          'rem للأحجام والمسافات العامة لأنها ثابتة بالنسبة للـ root ومش بتتراكم، وبتحترم إعدادات خط المستخدم. em لما عايز حاجة تتناسب مع خط العنصر نفسه — padding الزرار، المسافة حوالين أيقونة جنب نص.',
          'rem for general sizes and spacing because it is anchored to the root, never compounds and honours user font settings. em when something should scale with the element\'s own text — button padding, icon spacing beside text.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('ليه ممكن تختار oklch بدل hex؟', 'Why might you choose oklch over hex?'),
        a: t(
          'الـ L في oklch متساوي إدراكياً، فلما تعمل palette (50→900) الدرجات بتبان متدرجة صح، وتقدر تحسب contrast بشكل متوقع، وبيدعم ألوان wide-gamut (P3). الـ hex مجرد ترميز لـ sRGB ومش سهل تعدله.',
          'oklch\'s lightness is perceptually uniform, so palettes (50→900) step evenly, contrast becomes predictable, and it reaches wide-gamut (P3) colours. Hex is merely an sRGB encoding and hard to adjust.',
        ),
        level: 'mid',
        kind: 'concept',
      },
    ],
    related: ['css-box-model', 'css-typography-effects', 'responsive-fundamentals', 'css-variables-functions'],
    realWorld: [
      t('أنظمة التصميم (Material, Tailwind) بتعرف الـ spacing بالـ rem عشان الـ accessibility.', 'Design systems (Material, Tailwind) define spacing in rem for accessibility.'),
      t('شاشات الشات على الموبايل (WhatsApp Web) بتستخدم dvh عشان صندوق الكتابة ميستخباش.', 'Mobile chat screens use dvh so the composer is never hidden.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 6
  {
    id: 'css-typography-effects',
    title: t('الـ Typography والـ Borders والـ Shadows', 'Typography, Borders and Shadows'),
    summary: t(
      'إزاي تخلي النص مقروء وجميل: الخطوط والـ web fonts وline-height وطول السطر، وإزاي تستخدم borders و border-radius و box-shadow و text-shadow و outline.',
      'How to make text readable and beautiful — fonts, web fonts, line-height, line length — and how to use borders, border-radius, box-shadow, text-shadow and outline.',
    ),
    difficulty: 'beginner',
    minutes: 17,
    prerequisites: ['css-units-colors'],
    objectives: [
      t('تبني font stack وتحمّل web font صح', 'Build a font stack and load web fonts correctly'),
      t('تظبط line-height وطول السطر للقراية', 'Tune line-height and line length for readability'),
      t('تستخدم text-overflow و line-clamp', 'Use text-overflow and line-clamp'),
      t('تعمل borders و shadows و outlines', 'Create borders, shadows and outlines'),
    ],
    sections: [
      sec('fonts', t('الخطوط', 'Fonts'), [
        code('css', `
          @font-face {
            font-family: "Cairo";
            src: url("/fonts/cairo-var.woff2") format("woff2");
            font-weight: 200 1000;
            font-display: swap;
            unicode-range: U+0600-06FF, U+0750-077F;
          }
          body {
            font-family: "Cairo", system-ui, -apple-system, "Segoe UI", sans-serif;
            font-size: 1rem;
            line-height: 1.6;
          }
        `, {
          notes: [
            [3, 'WOFF2 بس — مدعوم في كل حاجة وأصغر صيغة.', 'WOFF2 only — universally supported and smallest.'],
            [4, 'Variable font: ملف واحد لكل الأوزان من 200 لـ 1000.', 'A variable font: one file for every weight from 200 to 1000.'],
            [5, '`swap` = اعرض النص بخط النظام فوراً وبدّله لما الخط يوصل (بيمنع النص الخفي FOIT).', '`swap` shows text in a fallback immediately and swaps later (prevents invisible text, FOIT).'],
            [6, 'الملف ده بيتحمل بس لو الصفحة فيها حروف عربي.', 'Only downloaded when the page contains Arabic characters.'],
            [9, 'Font stack: لو الأول مش موجود يجرب اللي بعده.', 'Font stack: fall through to the next if unavailable.'],
            [11, 'line-height من غير وحدة = نسبة من font-size كل عنصر (بيتورث صح).', 'Unitless line-height = ratio of each element\'s font-size (inherits correctly).'],
          ],
        }),
        mistake(
          "`line-height: 24px` على الـ body — العناوين الكبيرة هتورث 24px والسطور هتركب على بعض. استخدم رقم من غير وحدة.",
          '`line-height: 24px` on body — large headings inherit 24px and their lines overlap. Use a unitless number.',
        ),
      ]),
      sec('readability', t('القراية', 'Readability'), [
        table(
          ['Property', t('قيمة مقترحة', 'Suggested'), t('ليه', 'Why')],
          ['max-width', '60–75ch', t('السطور الطويلة جداً بتتعب العين', 'Very long lines tire the eye')],
          ['line-height', '1.5–1.7 body, 1.1–1.3 headings', t('العربي محتاج line-height أكبر شوية', 'Arabic needs slightly more')],
          ['font-size', '≥ 1rem body', t('أقل من 16px على الموبايل بيعمل zoom في inputs على iOS', '<16px inputs trigger zoom on iOS')],
          ['text-wrap', 'balance (headings) / pretty (body)', t('تقسيم سطور أحسن', 'Better line breaking')],
          ['letter-spacing', t('متحطوش على العربي', 'Never on Arabic'), t('بيفصل الحروف المتصلة', 'It breaks joined letters')],
        ),
        version(
          "`text-wrap: balance` مدعوم في كل المتصفحات الحديثة (2024)، و `text-wrap: pretty` في Chrome و Safari.",
          '`text-wrap: balance` is supported in all modern browsers (2024); `text-wrap: pretty` in Chrome and Safari.',
        ),
        playground({
          title: t('ellipsis و line-clamp و text-wrap', 'Ellipsis, line-clamp and text-wrap'),
          html: `
            <h2 class="bal">عنوان طويل شوية لمقالة عن إزاي تعمل كشري في البيت زي المحلات</h2>
            <p class="one">سطر واحد بس: لو النص أطول من العرض هيتقص وتظهر تلات نقط في الآخر.</p>
            <p class="clamp">الوصف ده هيتقص بعد سطرين بالظبط. ده مفيد جداً في كروت المنتجات لأن كل كارت لازم يبقى بنفس الارتفاع، والوصف بيختلف في الطول من منتج للتاني بشكل كبير جداً جداً.</p>
          `,
          css: `
            body { font-family: system-ui; width: 260px; }
            .bal { text-wrap: balance; font-size: 1.2rem; }
            .one { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .clamp { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
          `,
        }),
      ]),
      sec('borders', t('الـ Borders والـ Radius والـ Outline', 'Borders, radius and outline'), [
        code('css', `
          .card {
            border: 1px solid #e2e8f0;          /* width style color */
            border-radius: 12px;
            border-start-start-radius: 0;       /* logical corner */
          }
          .avatar { border-radius: 50%; aspect-ratio: 1; }
          .pill { border-radius: 999px; }
          .btn:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }
        `, {
          notes: [
            [4, 'الركن اللي في بداية الـ block والـ inline (فوق يمين في RTL).', 'The block-start/inline-start corner (top-right in RTL).'],
            [6, '50% على عنصر مربع = دايرة.', '50% on a square element = a circle.'],
            [8, 'الـ outline مش بياخد مساحة في الـ layout، فمثالي للـ focus rings.', 'outline takes no layout space — perfect for focus rings.'],
          ],
        }),
        table(
          ['', 'border', 'outline'],
          [t('بياخد مساحة؟', 'Takes space?'), t('أيوه', 'Yes'), t('لأ', 'No')],
          [t('لكل جهة؟', 'Per side?'), t('أيوه', 'Yes'), t('لأ', 'No')],
          ['border-radius', t('أيوه', 'Yes'), t('بيتبع الـ radius في المتصفحات الحديثة', 'Follows radius in modern browsers')],
        ),
      ]),
      sec('shadows', t('الـ Shadows', 'Shadows'), [
        code('css', `
          /* offset-x offset-y blur spread color */
          .card { box-shadow: 0 1px 2px rgb(0 0 0 / .06), 0 4px 12px rgb(0 0 0 / .08); }
          .inset { box-shadow: inset 0 2px 4px rgb(0 0 0 / .1); }
          .ring { box-shadow: 0 0 0 4px #bfdbfe; }
          h1.hero { text-shadow: 0 2px 8px rgb(0 0 0 / .5); }
          .icon { filter: drop-shadow(0 2px 4px rgb(0 0 0 / .3)); }
        `, {
          notes: [
            [2, 'ظلين: واحد قريب حاد وواحد بعيد ناعم — بيدي عمق طبيعي.', 'Two layers: a tight close one and a soft far one — reads as natural depth.'],
            [4, 'spread بس من غير blur = ring بيتبع الـ radius.', 'Spread with no blur = a ring that follows the radius.'],
            [6, '`drop-shadow` بيتبع شكل الـ PNG/SVG الشفاف، مش الصندوق.', '`drop-shadow` follows the alpha shape of a PNG/SVG, not its box.'],
          ],
        }),
        playground({
          title: t('ظلال elevation', 'Elevation shadows'),
          html: `<div class="grid"><div class="e1">1</div><div class="e2">2</div><div class="e3">3</div></div>`,
          css: `
            body { font-family: system-ui; background: #f1f5f9; padding: 24px; }
            .grid { display: flex; gap: 24px; }
            .grid div { width: 90px; height: 90px; background: white; border-radius: 12px; display: grid; place-items: center; transition: box-shadow .2s; }
            .e1 { box-shadow: 0 1px 2px rgb(0 0 0 / .08); }
            .e2 { box-shadow: 0 2px 4px rgb(0 0 0 / .06), 0 8px 16px rgb(0 0 0 / .08); }
            .e3 { box-shadow: 0 4px 8px rgb(0 0 0 / .06), 0 20px 40px rgb(0 0 0 / .15); }
            .grid div:hover { box-shadow: 0 0 0 3px #2563eb; }
          `,
        }),
        best(
          "عرّف 3–5 مستويات shadow كـ CSS variables واستخدمهم بس. الظلال العشوائية بتخلي الـ UI شكله مش متناسق.",
          'Define 3–5 shadow levels as CSS variables and use only those. Arbitrary shadows make a UI feel inconsistent.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أحسن `line-height` للـ body؟', 'Best `line-height` for body?'),
        options: ['24px', '1.6', '150%', '1.6em'].map((x) => t(x, x)),
        answer: 1,
        explanation: t('من غير وحدة بيتورث كنسبة مش كقيمة محسوبة.', 'Unitless inherits as a ratio, not a computed length.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`font-display: swap` بيعمل إيه؟', 'What does `font-display: swap` do?'),
        options: [t('بيأخر الصفحة لحد ما الخط يوصل', 'Delays the page until the font loads'), t('بيعرض النص بخط بديل فوراً وبيبدّل لما الخط يوصل', 'Shows fallback text immediately and swaps when the font arrives'), t('بيلغي الخط', 'Disables the font'), t('بيضغط الخط', 'Compresses the font')],
        answer: 1,
        explanation: t('بيمنع FOIT بس ممكن يعمل FOUT بسيط.', 'Prevents FOIT at the cost of a brief FOUT.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `outline` أنسب من `border` للـ focus؟', 'Why is `outline` better than `border` for focus?'),
        options: [t('ألوانه أكتر', 'More colours'), t('مش بياخد مساحة فمش بيزق العناصر', 'It takes no space, so nothing shifts'), t('أسرع', 'Faster'), t('مفيش فرق', 'No difference')],
        answer: 1,
        explanation: t('الـ border بيغير مقاس الصندوق ويعمل layout shift.', 'A border changes box size and shifts layout.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('كارت مقالة', 'Article card'),
        difficulty: 'beginner',
        requirements: [
          t('عنوان balanced، ووصف مقصوص بعد 3 سطور.', 'A balanced title and a description clamped to 3 lines.'),
          t('radius 16px وظل من طبقتين، والظل يكبر مع hover.', '16px radius and a two-layer shadow that grows on hover.'),
          t('focus-visible ring للينك اللي جوه.', 'A focus-visible ring for the inner link.'),
        ],
        solution: {
          lang: 'css',
          code: `.article-card {
  border-radius: 16px;
  padding: 1.25rem;
  background: white;
  box-shadow: 0 1px 2px rgb(0 0 0 / .06), 0 4px 12px rgb(0 0 0 / .08);
  transition: box-shadow .2s;
}
.article-card:hover {
  box-shadow: 0 2px 4px rgb(0 0 0 / .06), 0 16px 32px rgb(0 0 0 / .14);
}
.article-card h3 { text-wrap: balance; line-height: 1.25; }
.article-card p {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  overflow: hidden;
}
.article-card a:focus-visible {
  outline: 3px solid #f59e0b;
  outline-offset: 3px;
  border-radius: 4px;
}`,
        },
        explanation: t('line-clamp بيوحد ارتفاع الكروت، والـ transition على box-shadow بيدي إحساس elevation.', 'line-clamp equalises card heights; transitioning box-shadow conveys elevation.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تحمّل web fonts من غير ما تأذي الأداء؟', 'How do you load web fonts without hurting performance?'),
        a: t(
          'WOFF2 بس، variable font لو محتاج أوزان كتير، subset أو `unicode-range`، `font-display: swap`، `preload` للخط الأساسي، self-host بدل third-party لو تقدر، و fallback metrics (`size-adjust`) عشان تقلل الـ CLS وقت الـ swap.',
          'WOFF2 only, a variable font for many weights, subsetting or `unicode-range`, `font-display: swap`, `preload` for the primary face, self-hosting where possible, and fallback metric overrides (`size-adjust`) to reduce CLS during the swap.',
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('إيه الفرق بين box-shadow و filter: drop-shadow؟', 'box-shadow vs filter: drop-shadow?'),
        a: t(
          'box-shadow بيرسم على شكل الصندوق (مع الـ radius) وبيدعم inset و spread وكذا طبقة. drop-shadow بيتبع الـ alpha الفعلي للمحتوى (PNG شفاف، SVG، أشكال clip-path) بس مفيهوش spread ولا inset.',
          'box-shadow follows the box shape (respecting radius) and supports inset, spread and multiple layers. drop-shadow follows the actual alpha of the content (transparent PNG, SVG, clip-path shapes) but has no spread or inset.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['css-units-colors', 'responsive-typography', 'css-variables-functions'],
    realWorld: [
      t('مواقع الأخبار العربية بتستخدم unicode-range عشان متحملش الخط العربي في الصفحات الإنجليزي.', 'Arabic news sites use unicode-range so the Arabic font is not downloaded on English pages.'),
      t('كروت المنتجات في المتاجر بتعتمد على line-clamp عشان الـ grid يفضل منظم.', 'E-commerce product cards rely on line-clamp to keep grids tidy.'),
    ],
  },
];
