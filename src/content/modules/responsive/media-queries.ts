import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const lesson: Lesson = {
  id: 'responsive-media-queries',
  title: t('الـ Media Queries والـ Breakpoints', 'Media Queries and Breakpoints'),
  summary: t(
    'الـ syntax الكامل للـ media queries، الـ range syntax الحديث، إزاي تختار breakpoints حسب المحتوى، والـ user-preference queries زي dark mode و reduced motion و hover/pointer.',
    'The full media query syntax, the modern range syntax, choosing content-driven breakpoints, and user-preference queries such as dark mode, reduced motion and hover/pointer.',
  ),
  difficulty: 'beginner',
  minutes: 18,
  prerequisites: ['responsive-fundamentals'],
  objectives: [
    t('تكتب media queries بـ media types و features و logical operators', 'Write media queries with media types, features and logical operators'),
    t('تستخدم الـ range syntax `(width >= 40rem)` وتعرف ميزته على min/max', 'Use the range syntax `(width >= 40rem)` and know its advantage over min/max'),
    t('تختار breakpoints حسب المحتوى وتنظمها كـ tokens', 'Pick content-driven breakpoints and organise them as tokens'),
    t('تتعامل مع `prefers-color-scheme` و `prefers-reduced-motion` و `hover` و `pointer`', 'Handle `prefers-color-scheme`, `prefers-reduced-motion`, `hover` and `pointer`'),
    t('تقرا media queries من JavaScript بـ `matchMedia`', 'Read media queries from JavaScript with `matchMedia`'),
  ],
  sections: [
    sec('anatomy', t('تشريح الـ media query', 'Anatomy of a media query'), [
      p(
        "الـ media query عبارة عن شرط. لو الشرط صح، الـ CSS اللي جواه بيتطبق. بيتكون من **media type** اختياري (`screen`، `print`، `all`) و **media features** بين أقواس (`(min-width: 40rem)`) ومربوطين بـ `and` أو `,` (يعني or) أو `not`.",
        "A media query is a condition: when true, the CSS inside it applies. It consists of an optional **media type** (`screen`, `print`, `all`) and **media features** in parentheses (`(min-width: 40rem)`), combined with `and`, `,` (meaning or) or `not`.",
      ),
      code('css', `
        @media screen and (min-width: 40rem) and (orientation: landscape) {
          .gallery { grid-template-columns: repeat(3, 1fr); }
        }

        @media (max-width: 30rem), print {
          .ads { display: none; }
        }

        @media not print {
          .print-only { display: none; }
        }
      `, {
        notes: [
          [1, 'الـ 3 شروط لازم يتحققوا مع بعض (`and`).', 'All three conditions must hold (`and`).'],
          [5, 'الفاصلة = or: شاشة صغيرة **أو** طباعة.', 'The comma means or: a small screen **or** print.'],
          [9, '`not` بيعكس الـ query كله، ولازم يكون معاه media type في الـ syntax القديم.', '`not` negates the whole query and, in the classic syntax, requires a media type.'],
        ],
      }),
      p(
        "تقدر كمان تستخدم media queries برا الـ CSS: في `<link media>` (المتصفح بيحمّل الملف بس بأولوية أقل لو مش matching)، وفي `<source media>` جوه `<picture>`، وفي JavaScript بـ `matchMedia`.",
        "Media queries also work outside CSS: in `<link media>` (the browser still downloads non-matching sheets but at low priority), in `<source media>` inside `<picture>`, and in JavaScript via `matchMedia`.",
      ),
      code('html', `
        <link rel="stylesheet" href="print.css" media="print">
        <link rel="stylesheet" href="wide.css" media="(min-width: 64rem)">
      `, {
        notes: [[1, 'الملف ده مش بيعطل الـ rendering لأنه مش matching دلوقتي.', 'This sheet does not block rendering because it does not match now.']],
      }),
    ]),
    sec('range-syntax', t('الـ Range Syntax الحديث', 'The modern range syntax'), [
      version('الـ range syntax (Media Queries Level 4) مدعوم في كل المتصفحات الحديثة من 2023 (Chrome 104، Firefox 63، Safari 16.4).', 'Range syntax (Media Queries Level 4) is supported in all modern browsers since 2023 (Chrome 104, Firefox 63, Safari 16.4).'),
      p(
        "`min-width: 40rem` معناها `width >= 40rem`، و `max-width: 40rem` معناها `width <= 40rem` — **الاتنين inclusive**. ده بيعمل مشكلة: عند 40rem بالظبط الاتنين بيتفعلوا! عشان كده الناس كانت بتكتب `max-width: 39.99rem`. الـ range syntax بيحل ده بـ `<` و `>` الصريحين.",
        "`min-width: 40rem` means `width >= 40rem` and `max-width: 40rem` means `width <= 40rem` — **both inclusive**. At exactly 40rem both fire! That is why people wrote `max-width: 39.99rem`. The range syntax fixes this with explicit `<` and `>`.",
      ),
      code('css', `
        /* Classic */
        @media (min-width: 40rem) and (max-width: 63.99rem) { /* tablet */ }

        /* Range syntax */
        @media (40rem <= width < 64rem) { /* tablet */ }
        @media (width < 40rem)          { /* mobile only */ }
        @media (width >= 64rem)         { /* desktop */ }
      `, {
        notes: [
          [2, 'الـ `.99` hack عشان نتجنب overlap عند 64rem بالظبط — ممكن يفشل مع fractional widths.', 'The `.99` hack avoids overlap at exactly 64rem — and can still fail with fractional widths.'],
          [5, 'أوضح بكتير، ومن غير ثغرات بين الـ ranges.', 'Much clearer, with no gaps between ranges.'],
        ],
      }),
      table(
        [t('Classic', 'Classic'), t('Range', 'Range'), t('المعنى', 'Meaning')],
        ['`(min-width: 40rem)`', '`(width >= 40rem)`', t('40rem أو أكتر', '40rem or more')],
        ['`(max-width: 40rem)`', '`(width <= 40rem)`', t('40rem أو أقل', '40rem or less')],
        [t('مفيش', 'None'), '`(width < 40rem)`', t('أقل من 40rem (exclusive)', 'Strictly below 40rem')],
        ['`(min-aspect-ratio: 16/9)`', '`(aspect-ratio >= 16/9)`', t('شاشة عريضة', 'Widescreen or wider')],
      ),
    ]),
    sec('breakpoints', t('اختيار الـ Breakpoints', 'Choosing breakpoints'), [
      p(
        "الـ breakpoint هو العرض اللي عنده الـ layout بيتغير. الغلط الشائع إنك تختار مقاسات أجهزة (375، 768، 1024). الصح: **content-driven breakpoints** — كبّر الشاشة لحد ما التصميم يبوظ (السطر يطول عن ~75 حرف، الكروت تبقى عريضة بزيادة، المسافات فاضية) وحط breakpoint هناك.",
        "A breakpoint is the width at which the layout changes. The common mistake is to pick device sizes (375, 768, 1024). The right approach is **content-driven breakpoints** — widen the screen until the design breaks (lines exceed ~75 characters, cards get too wide, whitespace looks empty) and add a breakpoint there.",
      ),
      diagram(t(`
        flowchart LR
          A["ابدأ بالموبايل"] --> B["كبّر الشاشة ببطء"]
          B --> C{"الشكل باظ؟"}
          C -- "لأ" --> B
          C -- "أيوه" --> D["حط breakpoint هنا"]
          D --> E{"ينفع Grid auto-fit بدل query؟"}
          E -- "أيوه" --> F["استخدم intrinsic layout"]
          E -- "لأ" --> G["اكتب min-width query"]
          F --> B
          G --> B
      `, `
        flowchart LR
          A["Start at mobile"] --> B["Widen slowly"]
          B --> C{"Layout breaks?"}
          C -- "No" --> B
          C -- "Yes" --> D["Add a breakpoint here"]
          D --> E{"Could Grid auto-fit do it?"}
          E -- "Yes" --> F["Use an intrinsic layout"]
          E -- "No" --> G["Write a min-width query"]
          F --> B
          G --> B
      `)),
      p(
        "في المشاريع الكبيرة بنحتاج مجموعة **ثابتة صغيرة** من الـ breakpoints يتفق عليها الفريق (tokens). الـ CSS custom properties **مش بتشتغل** جوه media query conditions (`@media (min-width: var(--md))` غلط)، فبنستخدم Sass variables أو `@custom-media` مع PostCSS، أو أدوات زي Tailwind.",
        "Larger projects need a **small, fixed** set of agreed breakpoints (tokens). CSS custom properties **do not work** inside media query conditions (`@media (min-width: var(--md))` is invalid), so teams use Sass variables, `@custom-media` via PostCSS, or tools like Tailwind.",
      ),
      code('scss', `
        $bp-sm: 40rem;  // 640px
        $bp-md: 48rem;  // 768px
        $bp-lg: 64rem;  // 1024px

        @mixin up($bp) {
          @media (width >= $bp) { @content; }
        }

        .nav { flex-direction: column;
          @include up($bp-md) { flex-direction: row; }
        }
      `, {
        notes: [
          ['5-7', 'mixin بيوحّد كل الـ queries — تغيير breakpoint في مكان واحد.', 'A mixin centralises every query — change a breakpoint in one place.'],
          [10, 'الـ query بيتكتب جنب الـ selector نفسه (nesting) فالـ component كله في مكان واحد.', 'The query sits next to its selector (nesting) so the whole component lives in one place.'],
        ],
      }),
      table(
        [t('النظام', 'System'), 'sm', 'md', 'lg', 'xl'],
        ['Tailwind v4', '40rem', '48rem', '64rem', '80rem'],
        ['Bootstrap 5', '576px', '768px', '992px', '1200px'],
      ),
      tip('كتير من الـ \"breakpoints\" ممكن تختفي لو استخدمت Grid `auto-fit` + `minmax()` أو Flexbox wrap. شوف [[responsive-layouts]].', 'Many \"breakpoints\" disappear when you use Grid `auto-fit` + `minmax()` or Flexbox wrapping. See [[responsive-layouts]].'),
    ]),
    sec('preferences', t('Queries تفضيلات المستخدم وقدرات الجهاز', 'User preference and capability queries'), [
      p(
        "الـ responsive مش بس عرض. الجهاز والمستخدم بيقولولك حاجات مهمة: هل فيه mouse ولا لمس؟ هل المستخدم عايز dark mode؟ هل عنده حساسية من الحركة (vestibular disorders)؟",
        "Responsiveness is not only about width. The device and the user tell you important things: is there a mouse or touch? Does the user want dark mode? Are they sensitive to motion (vestibular disorders)?",
      ),
      code('css', `
        :root { --bg: #fff; --text: #111; }
        @media (prefers-color-scheme: dark) {
          :root { --bg: #0b1020; --text: #e5e7eb; }
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        }

        @media (hover: hover) and (pointer: fine) {
          .card:hover { transform: translateY(-4px); }
        }

        @media (pointer: coarse) {
          .btn { min-height: 44px; padding-inline: 1.25rem; }
        }
      `, {
        notes: [
          ['2-4', 'بنغير الـ tokens بس، وكل حاجة بتستخدمها بتتحدث.', 'Only the tokens change; everything that uses them updates.'],
          ['6-13', 'الـ reset ده بيوقف الحركة للي طالبين كده من إعدادات الـ OS.', 'This reset disables motion for users who asked for it in OS settings.'],
          [15, 'hover effects بس لو الجهاز الأساسي بيعمل hover فعلاً — على اللمس الـ hover بيعلق بعد الـ tap.', 'Hover effects only when the primary input can really hover — on touch, hover sticks after a tap.'],
          [19, '`coarse` = إصبع. نكبّر أهداف اللمس.', '`coarse` means a finger. Enlarge touch targets.'],
        ],
      }),
      table(
        [t('الـ Feature', 'Feature'), t('القيم', 'Values'), t('الاستخدام', 'Use')],
        ['`prefers-color-scheme`', '`light` / `dark`', t('dark mode تلقائي', 'Automatic dark mode')],
        ['`prefers-reduced-motion`', '`reduce` / `no-preference`', t('إيقاف الـ animations', 'Disable animations')],
        ['`prefers-contrast`', '`more` / `less`', t('borders أوضح', 'Stronger borders')],
        ['`hover`', '`hover` / `none`', t('hover effects', 'Hover effects')],
        ['`pointer`', '`fine` / `coarse` / `none`', t('حجم أهداف اللمس', 'Touch target size')],
        ['`orientation`', '`portrait` / `landscape`', t('layouts خاصة بالاتجاه', 'Orientation-specific layouts')],
        ['`resolution`', '`2dppx`, `>= 2x`', t('صور retina في CSS', 'Retina images in CSS')],
      ),
      warn('`any-hover` و `any-pointer` بيشوفوا **أي** input متاح (لابتوب touch فيه mouse كمان). `hover` و `pointer` بيشوفوا الـ input **الأساسي** بس.', '`any-hover` and `any-pointer` consider **any** available input (a touch laptop that also has a mouse). `hover` and `pointer` look only at the **primary** input.'),
    ]),
    sec('js', t('Media queries في JavaScript', 'Media queries in JavaScript'), [
      p(
        "أحياناً محتاج تعرف الـ breakpoint في JS — مثلاً تحمّل component تقيل على desktop بس. متعملش `resize` listener وتقرا `innerWidth` كل frame؛ استخدم `matchMedia` اللي بيبعت event بس لما النتيجة **تتغير**.",
        "Sometimes JS needs the breakpoint — for example to load a heavy component on desktop only. Do not attach a `resize` listener that reads `innerWidth` on every frame; use `matchMedia`, which fires only when the result **changes**.",
      ),
      code('javascript', `
        const desktop = window.matchMedia('(width >= 64rem)');

        function apply(mq) {
          document.body.dataset.layout = mq.matches ? 'desktop' : 'mobile';
          console.log('layout:', document.body.dataset.layout);
        }

        apply(desktop);
        desktop.addEventListener('change', apply);

        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduce) startHeroAnimation();
      `, {
        notes: [
          [1, 'بيرجع `MediaQueryList` فيه `.matches` و events.', 'Returns a `MediaQueryList` with `.matches` and events.'],
          [9, 'الـ `change` event بيشتغل مرة واحدة لما تعدّي الـ breakpoint، مش مع كل pixel.', 'The `change` event fires once when crossing the breakpoint, not on every pixel.'],
          ['11-12', 'احترم تفضيلات المستخدم في الـ JS animations كمان.', 'Respect user preferences in JS animations too.'],
        ],
        output: 'layout: mobile',
      }),
      mistake('`mq.addListener()` قديم (deprecated) — استخدم `addEventListener(\'change\', ...)`.', '`mq.addListener()` is deprecated — use `addEventListener(\'change\', ...)`.'),
      playground({
        title: t('جرّب: غيّر العرض وشوف الـ console', 'Try it: resize and watch the console'),
        html: `<div class="box">Resize me</div>`,
        css: `
          .box { padding: 2rem; font: 600 1.25rem system-ui; color: white; background: #dc2626; border-radius: .5rem; text-align: center; }
          @media (30rem <= width < 45rem) { .box { background: #d97706; } .box::after { content: ' — medium'; } }
          @media (width >= 45rem) { .box { background: #16a34a; } .box::after { content: ' — wide'; } }
          @media (prefers-color-scheme: dark) { body { background: #111; } }
        `,
        js: `
          const mqs = ['(width < 30rem)', '(30rem <= width < 45rem)', '(width >= 45rem)'].map(q => matchMedia(q));
          const report = () => console.log('matching:', mqs.filter(m => m.matches).map(m => m.media).join(', '));
          mqs.forEach(m => m.addEventListener('change', e => e.matches && report()));
          report();
        `,
      }),
    ]),
    sec('mistakes-best', t('أخطاء شائعة وأفضل الممارسات', 'Common mistakes and best practices'), [
      mistake('تخلط `min-width` و `max-width` في نفس الملف من غير نظام — الـ overrides بتتلخبط والـ specificity بتبقى معركة.', 'Mixing `min-width` and `max-width` in one file without a system — overrides tangle and specificity becomes a fight.'),
      mistake('ترتيب الـ queries غلط في mobile-first: لو `(width >= 40rem)` جاية **بعد** `(width >= 64rem)`، الـ 40rem هتكسب على الشاشات الكبيرة لأن الاتنين نفس الـ specificity والأخير بيكسب.', 'Wrong ordering in mobile-first: if `(width >= 40rem)` comes **after** `(width >= 64rem)`, it wins on large screens because both have equal specificity and the later rule wins.'),
      mistake('تستخدم `(max-width: 768px)` عشان تكتشف \"موبايل\" وتفترض إنه touch — في تابلت بكيبورد وماوس، ولابتوب بشاشة لمس. استخدم `pointer`/`hover` للقدرات.', 'Using `(max-width: 768px)` to detect \"mobile\" and assuming touch — tablets have keyboards and mice, laptops have touchscreens. Use `pointer`/`hover` for capabilities.'),
      best('3–4 breakpoints كفاية في أغلب المشاريع؛ الباقي اعمله بـ intrinsic layouts و `clamp()`.', 'Three or four breakpoints suffice for most projects; handle the rest with intrinsic layouts and `clamp()`.'),
      best('حط الـ query جنب الـ component (nesting) بدل ملف `responsive.css` منفصل في الآخر.', 'Keep queries next to their component (nesting) instead of in a separate `responsive.css` at the end.'),
      best('احترم `prefers-reduced-motion` في كل animation فيها حركة كبيرة أو parallax.', 'Respect `prefers-reduced-motion` for any large movement or parallax animation.'),
      info('CSS nesting الأصلي مدعوم في كل المتصفحات الحديثة (2023+)، فتقدر تكتب `@media` جوه الـ selector من غير Sass.', 'Native CSS nesting is supported in all modern browsers (2023+), so you can write `@media` inside a selector without Sass.'),
    ]),
  ],
  quiz: [
    {
      q: t('عند عرض 40rem بالظبط، `(min-width: 40rem)` و `(max-width: 40rem)` — مين بيتفعل؟', 'At exactly 40rem, which of `(min-width: 40rem)` and `(max-width: 40rem)` match?'),
      options: [t('الأول بس', 'Only the first'), t('التاني بس', 'Only the second'), t('الاتنين', 'Both'), t('ولا واحد', 'Neither')],
      answer: 2,
      explanation: t('الاتنين inclusive. عشان كده الـ range syntax `(width < 40rem)` أدق.', 'Both are inclusive, which is why the range syntax `(width < 40rem)` is more precise.'),
      difficulty: 'intermediate',
    },
    {
      q: t('`@media (min-width: var(--bp-md))` — هيشتغل؟', 'Does `@media (min-width: var(--bp-md))` work?'),
      options: [t('أيوه', 'Yes'), t('لأ، الـ custom properties مش بتتقيم جوه شروط الـ media query', 'No, custom properties are not evaluated in media query conditions'), t('في Chrome بس', 'Only in Chrome'), t('لو `--bp-md` معرّف في `:root`', 'Only if `--bp-md` is defined on `:root`')],
      answer: 1,
      explanation: t('الـ `var()` بيتحل على مستوى العنصر، والـ media query مالهاش عنصر. استخدم Sass أو `@custom-media`.', '`var()` resolves per element, and a media query has no element. Use Sass or `@custom-media`.'),
      difficulty: 'intermediate',
    },
    {
      q: t('إزاي تضيف hover effect يظهر بس على الأجهزة اللي بماوس؟', 'How do you apply a hover effect only on devices with a mouse?'),
      options: ['`@media (max-width: 768px)`', '`@media (hover: hover) and (pointer: fine)`', '`@media screen`', '`@media (orientation: landscape)`'],
      answer: 1,
      explanation: t('الـ interaction media features بتوصف القدرة الفعلية للـ input الأساسي.', 'Interaction media features describe the actual capability of the primary input.'),
      difficulty: 'beginner',
    },
    {
      q: t('أحسن طريقة تتابع بيها breakpoint في JS؟', 'Best way to track a breakpoint in JS?'),
      options: [t('`resize` listener بيقرا `innerWidth`', 'A `resize` listener reading `innerWidth`'), t('`setInterval` كل 100ms', '`setInterval` every 100ms'), t('`matchMedia(...).addEventListener(\'change\')`', '`matchMedia(...).addEventListener(\'change\')`'), t('`screen.width`', '`screen.width`')],
      answer: 2,
      explanation: t('`matchMedia` بيبعت event بس لما الحالة تتغير، ونفس الـ syntax بتاع CSS.', '`matchMedia` fires only when the state changes and uses the same syntax as CSS.'),
      difficulty: 'beginner',
    },
  ],
  exercises: [
    {
      title: t('Navbar بيتكيف مع الشاشة والجهاز', 'A navbar that adapts to screen and device'),
      difficulty: 'intermediate',
      requirements: [
        t('على الشاشات `< 48rem`: الروابط عمودية تحت بعض', 'Below `48rem`: links stacked vertically'),
        t('من `48rem` وفوق: صف أفقي بـ `gap`', 'At `48rem` and above: a horizontal row with `gap`'),
        t('underline animation على الـ hover بس لو الجهاز بيدعم hover، ومن غير حركة لو reduced motion', 'Underline animation on hover only for hover-capable devices, and without motion when reduced motion is requested'),
        t('أهداف لمس 44px على `pointer: coarse`', '44px touch targets on `pointer: coarse`'),
      ],
      hints: [t('استخدم `transform: scaleX()` على `::after` للـ underline', 'Use `transform: scaleX()` on `::after` for the underline')],
      solution: {
        lang: 'css',
        code: `.nav { display: flex; flex-direction: column; gap: .5rem; }
.nav a { position: relative; padding: .5rem 0; }

@media (width >= 48rem) {
  .nav { flex-direction: row; gap: 1.5rem; }
}

@media (pointer: coarse) {
  .nav a { min-height: 44px; display: flex; align-items: center; }
}

@media (hover: hover) {
  .nav a::after {
    content: ''; position: absolute; inset-inline: 0; bottom: 0; height: 2px;
    background: currentColor; transform: scaleX(0); transform-origin: left;
    transition: transform .2s ease;
  }
  .nav a:hover::after { transform: scaleX(1); }
}

@media (prefers-reduced-motion: reduce) {
  .nav a::after { transition: none; }
}`,
      },
      explanation: t('الـ layout بيعتمد على العرض، لكن الـ hover وحجم اللمس بيعتمدوا على قدرات الـ input، والحركة على تفضيل المستخدم — كل واحد ليه query مناسب.', 'Layout depends on width, but hover and touch size depend on input capability, and motion on user preference — each uses the matching query.'),
    },
  ],
  interview: [
    {
      q: t('إزاي بتختار الـ breakpoints في مشروع جديد؟', 'How do you choose breakpoints for a new project?'),
      a: t(
        'من المحتوى مش من الأجهزة: ببدأ mobile-first وأكبّر لحد ما التصميم يبوظ. بعدين بنثبّت 3–4 breakpoints كـ tokens (Sass/`@custom-media`/Tailwind) عشان الفريق كله يستخدم نفس القيم، وبالـ `rem` عشان تحترم حجم الخط. وكتير من الحالات بحلها بـ Grid `auto-fit`/`minmax` أو container queries بدل breakpoint عام.',
        'From the content, not from devices: start mobile-first and widen until the design breaks. Then standardise 3–4 breakpoints as tokens (Sass, `@custom-media`, Tailwind) so the team shares values, expressed in `rem` to respect font size. Many cases are better solved with Grid `auto-fit`/`minmax` or container queries than a global breakpoint.',
      ),
      level: 'junior',
      kind: 'scenario',
      followUps: [t('إمتى تستخدم container query بدل media query؟', 'When would you use a container query instead of a media query?')],
      mistakes: [t('تقول \"320، 768، 1024\" لأنها مقاسات iPhone و iPad', 'Answering \"320, 768, 1024\" because they are iPhone and iPad sizes')],
    },
    {
      q: t('ليه الـ hover effect بيفضل \"لازق\" على الموبايل بعد الـ tap، وإزاي تحله؟', 'Why does a hover effect stay \"stuck\" on mobile after a tap, and how do you fix it?'),
      a: t(
        'المتصفحات على اللمس بتعمل emulate للـ hover: الـ tap بيعمل `:hover` ويفضل لحد ما تدوس في حتة تانية. الحل تلف الـ hover styles في `@media (hover: hover)` فمتتطبقش على الأجهزة اللي الـ input الأساسي فيها مش بيعمل hover.',
        'Touch browsers emulate hover: a tap triggers `:hover`, which persists until you tap elsewhere. Wrap hover styles in `@media (hover: hover)` so they do not apply where the primary input cannot hover.',
      ),
      level: 'mid',
      kind: 'debugging',
    },
  ],
  related: ['responsive-fundamentals', 'responsive-layouts', 'responsive-container-queries', 'css-variables-functions', 'tailwind'],
  realWorld: [
    t('Dark mode في GitHub و YouTube بيتبع `prefers-color-scheme` افتراضياً مع toggle يدوي.', 'Dark mode on GitHub and YouTube follows `prefers-color-scheme` by default, plus a manual toggle.'),
    t('`matchMedia` بيستخدم في الـ dashboards عشان تحمّل charts تقيلة على desktop بس.', '`matchMedia` is used in dashboards to load heavy charts only on desktop.'),
  ],
};

export default lesson;
