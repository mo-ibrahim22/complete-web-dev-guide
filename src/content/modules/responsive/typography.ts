import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'responsive-typography',
  title: t('الـ Responsive Typography و `clamp()`', 'Responsive Typography and `clamp()`'),
  summary: t(
    'إزاي تخلي الخطوط والمسافات تكبر وتصغر بسلاسة مع الشاشة بـ `clamp()`، تحسب الـ preferred value صح، تبني type scale fluid، وتتجنب كسر الـ zoom والـ accessibility.',
    'Make font sizes and spacing scale smoothly with the viewport using `clamp()`, compute the preferred value correctly, build a fluid type scale, and avoid breaking zoom and accessibility.',
  ),
  difficulty: 'intermediate',
  minutes: 17,
  prerequisites: ['responsive-media-queries', 'css-typography-effects'],
  objectives: [
    t('تفهم ليه breakpoint-based font sizes بتعمل قفزات', 'Understand why breakpoint-based font sizes jump'),
    t('تكتب `clamp(min, preferred, max)` وتحسب الـ slope والـ intercept', 'Write `clamp(min, preferred, max)` and compute its slope and intercept'),
    t('تبني fluid type scale و fluid spacing بـ custom properties', 'Build a fluid type scale and fluid spacing with custom properties'),
    t('تتحكم في طول السطر والـ line-height على الشاشات المختلفة', 'Control line length and line-height across screens'),
    t('تتأكد إن الـ fluid type مبيكسرش الـ zoom (WCAG 1.4.4)', 'Ensure fluid type does not break zoom (WCAG 1.4.4)'),
  ],
  sections: [
    sec('problem', t('المشكلة: الخط بيقفز', 'The problem: type that jumps'), [
      p(
        "الطريقة التقليدية: `h1 { font-size: 2rem }` وبعدين `@media (width >= 48rem) { h1 { font-size: 3rem } }`. على 767px الخط 32px وعلى 768px فجأة 48px — قفزة 50% في pixel واحد. وكمان لازم تكتب query لكل عنوان ولكل breakpoint.",
        "The traditional way: `h1 { font-size: 2rem }` then `@media (width >= 48rem) { h1 { font-size: 3rem } }`. At 767px the heading is 32px and at 768px it suddenly becomes 48px — a 50% jump in one pixel. You also need a query per heading per breakpoint.",
      ),
      p(
        "الحل الساذج `font-size: 5vw` بيعمل scaling مستمر، بس بيعمل مشكلتين: على موبايل 320px الخط 16px (صغير على عنوان) وعلى شاشة 2560px بقى 128px! والأخطر: الـ `vw` **مش بيكبر مع الـ zoom** — المستخدم يعمل Ctrl + وولا حاجة تتغير، وده فشل في WCAG.",
        "The naive fix `font-size: 5vw` scales continuously but causes two problems: on a 320px phone the heading is 16px (too small) and on a 2560px screen it is 128px! Worse, `vw` **does not grow with zoom** — the user presses Ctrl + and nothing changes, failing WCAG.",
      ),
      diagram(t(`
        xychart-beta
          title "حجم الخط مقابل عرض الشاشة"
          x-axis "عرض الشاشة px" [320, 480, 640, 768, 960, 1280]
          y-axis "font-size px" 0 --> 70
          line [32, 32, 32, 48, 48, 48]
          line [24, 30, 36, 40.8, 48, 48]
      `, `
        xychart-beta
          title "Font size vs viewport width"
          x-axis "viewport px" [320, 480, 640, 768, 960, 1280]
          y-axis "font-size px" 0 --> 70
          line [32, 32, 32, 48, 48, 48]
          line [24, 30, 36, 40.8, 48, 48]
      `), t('الخط الأول: breakpoint بيقفز عند 768. التاني: `clamp()` بيكبر بسلاسة من 24 لـ 48.', 'First line: a breakpoint jumping at 768. Second: `clamp()` growing smoothly from 24 to 48.')),
    ]),
    sec('clamp', t('`clamp()` — الحل', '`clamp()` — the solution'), [
      p(
        "`clamp(MIN, PREFERRED, MAX)` بيرجع الـ PREFERRED طالما بين الحدين، وإلا بيرجع الحد. ده بالظبط `max(MIN, min(PREFERRED, MAX))`. الـ PREFERRED بيبقى عادة مزيج من `rem` و `vw`: الـ `vw` بيدي الـ scaling، والـ `rem` بيخليه يحترم الـ zoom وإعداد الخط.",
        "`clamp(MIN, PREFERRED, MAX)` returns PREFERRED while it lies between the bounds, otherwise the nearest bound. It equals `max(MIN, min(PREFERRED, MAX))`. PREFERRED is usually a mix of `rem` and `vw`: `vw` provides the scaling and `rem` keeps it responsive to zoom and font settings.",
      ),
      code('css', `
        h1 {
          font-size: clamp(1.5rem, 0.75rem + 3.75vw, 3rem);
        }
      `, {
        notes: [[2, 'أقل حاجة 24px، أكتر حاجة 48px، وفي النص بيكبر خطي مع الشاشة. والـ `0.75rem` بيخلي الـ zoom يأثر.', 'Minimum 24px, maximum 48px, linear growth in between. The `0.75rem` term keeps zoom effective.']],
      }),
      h('إزاي تحسب الـ preferred value', 'Computing the preferred value'),
      p(
        "عايز الخط يبقى 24px (1.5rem) عند viewport 320px، ويوصل 48px (3rem) عند 960px. ده خط مستقيم: `size = intercept + slope × viewport`.",
        "You want 24px (1.5rem) at a 320px viewport and 48px (3rem) at 960px. That is a straight line: `size = intercept + slope × viewport`.",
      ),
      code('text', `
        slope     = (maxSize - minSize) / (maxVw - minVw)
                  = (48 - 24) / (960 - 320) = 24 / 640 = 0.0375
        slope in vw = 0.0375 * 100 = 3.75vw

        intercept = minSize - slope * minVw
                  = 24 - 0.0375 * 320 = 24 - 12 = 12px = 0.75rem

        result: clamp(1.5rem, 0.75rem + 3.75vw, 3rem)
      `, {
        notes: [
          [1, 'الـ slope = قد إيه الخط بيكبر لكل pixel في عرض الشاشة.', 'The slope is how much the font grows per pixel of viewport width.'],
          [5, 'الـ intercept = الحجم النظري عند viewport = 0، وبنحوّله لـ rem (÷16).', 'The intercept is the theoretical size at a zero-width viewport, converted to rem (÷16).'],
        ],
      }),
      code('javascript', `
        function fluid(minPx, maxPx, minVw = 320, maxVw = 1280, base = 16) {
          const slope = (maxPx - minPx) / (maxVw - minVw);
          const intercept = minPx - slope * minVw;
          const r = (n) => +n.toFixed(4);
          return \`clamp(\${r(minPx / base)}rem, \${r(intercept / base)}rem + \${r(slope * 100)}vw, \${r(maxPx / base)}rem)\`;
        }
        console.log(fluid(24, 48, 320, 960));
        console.log(fluid(16, 18));
      `, {
        output: 'clamp(1.5rem, 0.75rem + 3.75vw, 3rem)\nclamp(1rem, 0.9583rem + 0.2083vw, 1.125rem)',
      }),
      tip('أدوات زي Utopia (utopia.fyi) بتولّد type scale و spacing scale كاملين بالطريقة دي.', 'Tools such as Utopia (utopia.fyi) generate complete type and spacing scales this way.'),
      version('`clamp()` و `min()` و `max()` مدعومين في كل المتصفحات من 2020.', '`clamp()`, `min()` and `max()` have been supported in all browsers since 2020.'),
    ]),
    sec('scale', t('Fluid type scale و fluid spacing', 'Fluid type scale and fluid spacing'), [
      p(
        "بدل ما تحسب `clamp` لكل عنصر، بنعمل **scale** واحد كـ custom properties في `:root`، وكل الـ components تستخدمه. الـ type scale بيعتمد على ratio (مثلاً 1.2 على الموبايل و 1.25 على desktop) فالعناوين بتكبر أسرع من النص العادي.",
        "Instead of computing `clamp` per element, define one **scale** as custom properties on `:root` and have every component use it. A type scale is based on a ratio (e.g. 1.2 on mobile and 1.25 on desktop), so headings grow faster than body text.",
      ),
      code('css', `
        :root {
          --step--1: clamp(0.8333rem, 0.8111rem + 0.1111vw, 0.9rem);
          --step-0:  clamp(1rem, 0.9583rem + 0.2083vw, 1.125rem);
          --step-1:  clamp(1.2rem, 1.1312rem + 0.3438vw, 1.4063rem);
          --step-2:  clamp(1.44rem, 1.3341rem + 0.5297vw, 1.7578rem);
          --step-3:  clamp(1.728rem, 1.5716rem + 0.7821vw, 2.1973rem);
          --step-4:  clamp(2.0736rem, 1.8493rem + 1.1216vw, 2.7466rem);

          --space-s: clamp(0.75rem, 0.6667rem + 0.4167vw, 1rem);
          --space-m: clamp(1.5rem, 1.3333rem + 0.8333vw, 2rem);
          --space-l: clamp(2rem, 1.6667rem + 1.6667vw, 3rem);
        }

        body  { font-size: var(--step-0); line-height: 1.6; }
        h1    { font-size: var(--step-4); line-height: 1.1; }
        h2    { font-size: var(--step-3); line-height: 1.2; }
        small { font-size: var(--step--1); }
        section { padding-block: var(--space-l); }
      `, {
        notes: [
          ['2-7', 'كل step = اللي قبله × ratio: عند 320px الـ base 16px و ratio 1.2، وعند 1280px الـ base 18px و ratio 1.25.', 'Each step equals the previous times the ratio: base 16px with ratio 1.2 at 320px, base 18px with ratio 1.25 at 1280px.'],
          ['9-11', 'المسافات كمان fluid — الـ section على الموبايل مبيبقاش فيه padding ضخم.', 'Spacing is fluid too — mobile sections do not get huge padding.'],
          [15, 'العناوين الكبيرة محتاجة line-height أقل من النص.', 'Large headings need a tighter line-height than body text.'],
        ],
      }),
      table(
        [t('العنصر', 'Element'), t('عند 320px', 'At 320px'), t('عند 1280px', 'At 1280px')],
        ['`--step-0` (body)', '16px', '18px'],
        ['`--step-2` (h3)', '23px', '28px'],
        ['`--step-4` (h1)', '33px', '44px'],
      ),
    ]),
    sec('readability', t('طول السطر والقراءة', 'Line length and readability'), [
      p(
        "النص المريح للقراءة بيبقى **45–75 حرف في السطر**. على شاشة واسعة، paragraph بعرض كامل ممكن يوصل 200 حرف — العين بتتوه وهي راجعة لأول السطر الجاي. الوحدة `ch` (عرض الرقم 0) مثالية هنا.",
        "Comfortable reading needs **45–75 characters per line**. On a wide screen a full-width paragraph can reach 200 characters — the eye gets lost returning to the next line. The `ch` unit (width of the 0 glyph) is ideal here.",
      ),
      code('css', `
        .prose { max-width: 65ch; margin-inline: auto; }
        .prose p { text-wrap: pretty; }
        .prose h1, .prose h2 { text-wrap: balance; }
        .prose :is(code, a) { overflow-wrap: anywhere; }
      `, {
        notes: [
          [2, '`text-wrap: pretty` بيمنع كلمة واحدة لوحدها في آخر سطر (orphan).', '`text-wrap: pretty` avoids a single orphaned word on the last line.'],
          [3, '`balance` بيوزّع العنوان على سطرين متساويين تقريباً بدل سطر طويل وكلمة لوحدها.', '`balance` splits a heading into roughly equal lines instead of a long line plus one word.'],
          [4, 'الـ URLs والكود الطويل بيكسروا الـ layout على الموبايل لو مفيش wrapping.', 'Long URLs and code break mobile layouts without wrapping.'],
        ],
      }),
      version('`text-wrap: balance` مدعوم في كل المتصفحات الحديثة (2024)، و `pretty` في Chromium و Safari 26 — وهو progressive enhancement فمش مشكلة لو مش مدعوم.', '`text-wrap: balance` is supported in all modern browsers (2024) and `pretty` in Chromium and Safari 26 — it is progressive enhancement, so unsupported browsers are fine.'),
      info('العربي محتاج line-height أكبر شوية (1.7–1.9) عشان التشكيل والحروف النازلة، وخطوط زي Cairo و IBM Plex Sans Arabic بتظهر أصغر بصرياً من اللاتيني بنفس الـ font-size.', 'Arabic needs a slightly larger line-height (1.7–1.9) for diacritics and descenders, and fonts like Cairo or IBM Plex Sans Arabic look visually smaller than Latin at the same font-size.'),
      playground({
        title: t('جرّب: غيّر العرض وشوف الخط بيتغير بسلاسة', 'Try it: resize and watch the type scale smoothly'),
        html: `
          <article class="prose">
            <h1>Fluid typography with clamp()</h1>
            <p>This paragraph uses a fluid body size and a 65ch max width, so lines stay readable on any screen. Resize the preview and watch the heading grow smoothly instead of jumping at a breakpoint.</p>
          </article>
        `,
        css: `
          :root {
            --step-0: clamp(1rem, 0.9rem + 0.5vw, 1.25rem);
            --step-4: clamp(1.75rem, 1rem + 3.75vw, 3.5rem);
          }
          body { font-family: system-ui, sans-serif; margin: 0; padding: 1rem; }
          .prose { max-width: 65ch; margin-inline: auto; font-size: var(--step-0); line-height: 1.6; }
          h1 { font-size: var(--step-4); line-height: 1.1; text-wrap: balance; }
        `,
        js: `
          const h1 = document.querySelector('h1');
          const show = () => console.log(innerWidth + 'px viewport -> h1 ' + getComputedStyle(h1).fontSize);
          addEventListener('resize', show); show();
        `,
      }),
    ]),
    sec('a11y', t('الـ Zoom والـ Accessibility', 'Zoom and accessibility'), [
      p(
        "WCAG 1.4.4 بيطلب إن النص يتكبّر لـ 200% من غير ما يضيع محتوى. مع `clamp()` فيه فخ: لو الـ MAX صغير والـ `vw` كبير، الـ zoom بيصغّر الـ viewport (بالـ CSS px) فالـ `vw` بيقل، والـ `rem` بس هو اللي بيكبر. لو الـ preferred معظمه `vw` ممكن الخط ميكبرش 200%.",
        "WCAG 1.4.4 requires text to scale to 200% without loss of content. `clamp()` has a trap: zooming shrinks the viewport in CSS px so the `vw` part decreases, and only the `rem` part grows. If the preferred value is mostly `vw`, text may not reach 200%.",
      ),
      ul(
        ["**متستخدمش `vw` لوحده** — دايماً `rem + vw`.", "**Never use `vw` alone** — always `rem + vw`."],
        ["خلّي نسبة MAX/MIN ≤ 2.5 تقريباً — عشان الـ zoom يقدر يوصل لـ 200%.", "Keep the MAX/MIN ratio at roughly 2.5 or below so zoom can still reach 200%."],
        ["متستخدمش `px` للـ font-size — الـ `px` بيتجاهل إعداد حجم الخط بتاع المستخدم في المتصفح.", "Avoid `px` font sizes — `px` ignores the user's browser font-size setting."],
        ["اختبر بـ Ctrl + لحد 200% وبإعداد الخط \"Very large\" في المتصفح.", "Test with Ctrl + up to 200% and with the browser's \"Very large\" font setting."],
      ),
      mistake('`html { font-size: 62.5% }` عشان 1rem = 10px — شغال، بس بيكسر أي third-party CSS بيفترض 16px، وناس كتير بتنسى تكبّر الـ body تاني. الأحسن تفكر بالـ rem على أساس 16.', '`html { font-size: 62.5% }` so 1rem = 10px — it works, but breaks third-party CSS that assumes 16px, and people forget to reset body size. Better to think in rem on a 16px base.'),
      mistake('تستخدم `clamp()` في الـ `line-height` بوحدات ثابتة — خلي الـ line-height unitless (`1.5`) عشان يتناسب مع الـ font-size الفعلي.', 'Using `clamp()` with fixed units for `line-height` — keep line-height unitless (`1.5`) so it tracks the actual font size.'),
      best('عرّف الـ scale مرة واحدة كـ tokens، واستخدم `var(--step-n)` في كل حتة.', 'Define the scale once as tokens and use `var(--step-n)` everywhere.'),
      best('خلي body text بين 16 و 20px — أصغر من 16px على الموبايل بيخلي iOS يعمل zoom تلقائي في الـ inputs.', 'Keep body text between 16 and 20px — inputs below 16px make iOS auto-zoom on focus.'),
      warn('الـ `vw` بيشمل عرض الـ scrollbar على desktop، فـ `100vw` ممكن يعمل scroll أفقي. في الـ typography الفرق صغير، بس في العروض استخدم `100%`.', '`vw` includes the scrollbar width on desktop, so `100vw` can cause horizontal scroll. For typography the difference is tiny, but for widths prefer `100%`.'),
    ]),
  ],
  quiz: [
    {
      q: t('`clamp(1rem, 2.5vw, 2rem)` على viewport عرضه 1600px بيرجع كام؟ (1rem = 16px)', 'What does `clamp(1rem, 2.5vw, 2rem)` resolve to on a 1600px viewport? (1rem = 16px)'),
      options: ['16px', '32px', '40px', '25px'],
      answer: 1,
      explanation: t('2.5vw = 40px، وده أكبر من الـ MAX (32px)، فبيرجع 32px.', '2.5vw is 40px, which exceeds the 32px maximum, so the result is 32px.'),
      difficulty: 'intermediate',
    },
    {
      q: t('ليه بنحط `rem` في الـ preferred value مع الـ `vw`؟', 'Why include a `rem` term alongside `vw` in the preferred value?'),
      options: [t('عشان الـ syntax يتطلب كده', 'The syntax requires it'), t('عشان الخط يكبر مع الـ zoom وإعداد المستخدم', 'So text scales with zoom and user settings'), t('عشان يشتغل على Safari', 'For Safari support'), t('عشان الأداء', 'For performance')],
      answer: 1,
      explanation: t('الـ `vw` بس مش بيتأثر بالـ zoom، فالـ `rem` هو اللي بيضمن إن الخط يكبر.', '`vw` alone ignores zoom; the `rem` term ensures text grows.'),
      difficulty: 'intermediate',
    },
    {
      q: t('أنسب `max-width` لـ paragraph عشان القراءة؟', 'Best `max-width` for a readable paragraph?'),
      options: ['`100vw`', '`65ch`', '`1200px`', '`50%`'],
      answer: 1,
      explanation: t('`65ch` ≈ 65 حرف في السطر، في نطاق 45–75 المريح.', '`65ch` is about 65 characters per line, inside the comfortable 45–75 range.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('احسب clamp لعنوان hero', 'Compute a clamp for a hero heading'),
      difficulty: 'intermediate',
      requirements: [
        t('العنوان 28px عند 360px و 64px عند 1440px', 'The heading is 28px at 360px and 64px at 1440px'),
        t('اكتب الـ `clamp()` بالـ rem (base 16)', 'Write the `clamp()` in rem (base 16)'),
        t('اتأكد إن الـ zoom لـ 200% يأثر', 'Make sure 200% zoom still has an effect'),
      ],
      hints: [t('slope = (64-28)/(1440-360)', 'slope = (64-28)/(1440-360)')],
      expected: t('`clamp(1.75rem, 1rem + 3.3333vw, 4rem)`', '`clamp(1.75rem, 1rem + 3.3333vw, 4rem)`'),
      solution: {
        lang: 'css',
        code: `/* slope = 36 / 1080 = 0.033333 -> 3.3333vw
   intercept = 28 - 0.033333 * 360 = 28 - 12 = 16px = 1rem */
.hero h1 {
  font-size: clamp(1.75rem, 1rem + 3.3333vw, 4rem);
  line-height: 1.05;
  text-wrap: balance;
}`,
      },
      explanation: t('الـ intercept طلع 1rem، فالـ preferred فيها جزء rem حقيقي بيكبر مع الـ zoom. نسبة MAX/MIN ≈ 2.3 فالـ 200% zoom ممكن يتحقق.', 'The intercept is 1rem, so the preferred value contains a real rem term that grows with zoom. MAX/MIN is about 2.3, so 200% zoom is achievable.'),
    },
  ],
  interview: [
    {
      q: t('اشرح fluid typography وإزاي بتعملها من غير ما تكسر الـ accessibility.', 'Explain fluid typography and how to implement it without breaking accessibility.'),
      a: t(
        'Fluid typography يعني الـ font-size بيتغير خطياً مع الـ viewport بين حد أدنى وأقصى بـ `clamp(min, rem + vw, max)`. الـ min والـ max بالـ rem، والـ preferred لازم يكون فيه `rem` مش `vw` بس عشان الـ zoom يشتغل (WCAG 1.4.4). بعرّفه كـ type scale tokens في `:root`.',
        'Fluid typography means font-size changes linearly with the viewport between a minimum and maximum using `clamp(min, rem + vw, max)`. Min and max are in rem, and the preferred value must include `rem`, not only `vw`, so zoom works (WCAG 1.4.4). I define it as type-scale tokens on `:root`.',
      ),
      level: 'mid',
      kind: 'concept',
      followUps: [t('إزاي تحسب الـ slope؟', 'How do you compute the slope?'), t('ليه `font-size: 4vw` لوحده مشكلة؟', 'Why is `font-size: 4vw` alone a problem?')],
      mistakes: [t('تنسى الـ zoom وتستخدم `vw` لوحده', 'Forgetting zoom and using `vw` alone')],
    },
  ],
  related: ['responsive-fundamentals', 'css-typography-effects', 'css-variables-functions', 'responsive-layouts'],
  realWorld: [
    t('مواقع الأخبار والمدونات (Medium مثلاً) بتحدد عرض المقال بـ ~65–75ch وبتكبر الخط على الشاشات الكبيرة.', 'News sites and blogs (Medium, for example) cap article width at ~65–75ch and enlarge text on big screens.'),
    t('الـ design tokens في Figma بتتصدّر كـ fluid scale (`--step-*`) وبتتستخدم مباشرة في CSS.', 'Design tokens in Figma are exported as a fluid scale (`--step-*`) and used directly in CSS.'),
  ],
};

export default lesson;
