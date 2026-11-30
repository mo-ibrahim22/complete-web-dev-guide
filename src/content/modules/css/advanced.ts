import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const cssAdvancedLessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 10
  {
    id: 'css-variables-functions',
    title: t('الـ CSS Variables والـ Functions وأساسيات الـ Media Queries', 'CSS Variables, Functions and Media Query Basics'),
    summary: t(
      'الـ custom properties وإزاي بتتورث وتتغير وقت التشغيل، والـ functions المهمة calc() و min() و max() و clamp() و var()، ومقدمة سريعة للـ media queries والـ mobile-first.',
      'Custom properties and how they inherit and change at runtime, the essential functions calc(), min(), max(), clamp() and var(), and a quick introduction to media queries and mobile-first.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    group: t('Modern CSS', 'Modern CSS'),
    prerequisites: ['css-units-colors', 'css-cascade-specificity'],
    objectives: [
      t('تعرّف وتستخدم custom properties مع fallback', 'Define and use custom properties with fallbacks'),
      t('تفهم إن الـ variables بتتورث وبتتأثر بالـ cascade', 'Understand that variables inherit and follow the cascade'),
      t('تعمل theming و dark mode بالـ variables', 'Build theming and dark mode with variables'),
      t('تستخدم calc و min و max و clamp في مواقف حقيقية', 'Use calc, min, max and clamp in real situations'),
      t('تكتب media query بأسلوب mobile-first', 'Write a mobile-first media query'),
    ],
    sections: [
      sec('custom-properties', t('الـ Custom Properties (CSS Variables)', 'Custom properties (CSS variables)'), [
        p(
          "الـ **custom property** هي خاصية اسمها بيبدأ بـ `--` وبتخزن أي قيمة، وبتقراها بـ `var()`. الفرق الكبير بينها وبين variables الـ Sass (`$primary`) إن الـ Sass بيتحول لقيم ثابتة وقت الـ build، لكن الـ CSS variables **عايشة في المتصفح وقت التشغيل**: بتتورث، بتتغير بالـ media queries والـ classes، وتقدر تعدلها من JavaScript.",
          'A **custom property** is a property whose name starts with `--`; it stores any value and is read with `var()`. Unlike Sass variables (`$primary`), which compile to fixed values at build time, CSS variables **live in the browser at runtime**: they inherit, change with media queries and classes, and can be modified from JavaScript.',
        ),
        code('css', `
          :root {
            --color-primary: #4f46e5;
            --radius: 12px;
            --space: 16px;
          }
          .button {
            background: var(--color-primary);
            border-radius: var(--radius);
            padding: calc(var(--space) / 2) var(--space);
            color: var(--button-text, white);
          }
          .button.danger { --color-primary: #dc2626; }
        `, {
          notes: [
            [1, '`:root` = عنصر `<html>` بس بـ specificity أعلى. المكان المعتاد للـ global tokens.', '`:root` = the `<html>` element with higher specificity; the usual home for global tokens.'],
            [10, 'التاني جوه `var()` هو الـ fallback لو المتغير مش متعرّف.', 'The second argument of `var()` is the fallback if the variable is undefined.'],
            [12, 'بنغير المتغير على مستوى الـ component، فكل اللي جواه بيتأثر. مفيش داعي نعيد كتابة الـ background.', 'Overriding the variable at component level affects everything inside; no need to rewrite background.'],
          ],
        }),
        diagram(`
          flowchart TB
            R[":root --color-primary: indigo"] --> B["body inherits indigo"]
            B --> C1[".card uses indigo"]
            B --> D[".danger-zone --color-primary: red"]
            D --> C2[".button inside uses red"]
        `, t('الـ variables بتتورث في الـ DOM زي color بالظبط', 'Variables inherit down the DOM just like color')),
        info(
          "الـ variables **case-sensitive** (`--Main` غير `--main`)، وبتتورث بالـ default، وبتتحسب في العنصر اللي بيستخدمها. لو القيمة طلعت invalid للخاصية (زي `--x: red` في `width`)، الخاصية بتبقى **invalid at computed-value time** وترجع للـ inherited أو الـ initial value، مش للسطر اللي قبلها.",
          'Variables are **case-sensitive** (`--Main` ≠ `--main`), inherit by default, and resolve in the element that uses them. If the value is invalid for the property (e.g. `--x: red` in `width`), the declaration becomes **invalid at computed-value time** and falls back to the inherited or initial value — not to the previous declaration.',
        ),
      ]),
      sec('theming', t('Theming و Dark Mode', 'Theming and dark mode'), [
        p(
          "أقوى استخدام للـ variables هو الـ **design tokens**: بتعرّف الألوان والمسافات مرة واحدة بأسامي ليها معنى (`--surface`، `--text`، `--accent`)، والـ components بتستخدم الأسامي دي. تغيير الـ theme = تغيير قيم المتغيرات بس.",
          'The most powerful use of variables is **design tokens**: define colours and spacing once with semantic names (`--surface`, `--text`, `--accent`), and components consume those names. Changing the theme = changing variable values only.',
        ),
        playground({
          title: t('Dark mode بتغيير المتغيرات بس', 'Dark mode by changing variables only'),
          html: `
            <div class="app">
              <div class="card">
                <h3>رصيدك</h3>
                <p>1,250 جنيه</p>
                <button id="toggle">بدّل الـ theme</button>
              </div>
            </div>
          `,
          css: `
            :root {
              --surface: #ffffff; --text: #0f172a; --muted: #64748b; --accent: #4f46e5; --border: #e2e8f0;
            }
            [data-theme="dark"] {
              --surface: #0f172a; --text: #f1f5f9; --muted: #94a3b8; --accent: #a5b4fc; --border: #334155;
            }
            body { margin: 0; font-family: system-ui; direction: rtl; }
            .app { background: var(--surface); color: var(--text); padding: 24px; transition: background .3s, color .3s; }
            .card { border: 1px solid var(--border); border-radius: 12px; padding: 16px; max-width: 260px; }
            .card p { color: var(--muted); font-size: 24px; margin: 4px 0 12px; }
            button { background: var(--accent); color: var(--surface); border: 0; padding: 8px 12px; border-radius: 8px; }
          `,
          js: `
            const root = document.documentElement;
            document.getElementById('toggle').addEventListener('click', function () {
              const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
              root.dataset.theme = next;
              console.log('theme:', next, '| --accent =', getComputedStyle(root).getPropertyValue('--accent').trim());
            });
          `,
        }),
        code('css', `
          :root { color-scheme: light dark; --surface: white; --text: #111; }
          @media (prefers-color-scheme: dark) {
            :root { --surface: #0b1120; --text: #e5e7eb; }
          }
        `, {
          title: t('احترام إعداد النظام', 'Respecting the OS setting'),
          notes: [
            [1, '`color-scheme` بيخلي الـ scrollbars والـ form controls تتلون مع الـ theme.', '`color-scheme` makes scrollbars and form controls follow the theme.'],
            [2, 'الـ media query دي بتقرا إعداد الـ dark mode من الجهاز.', 'This media query reads the device\'s dark-mode setting.'],
          ],
        }),
        code('javascript', `
          const el = document.querySelector('.progress');
          el.style.setProperty('--value', 72);            // write
          getComputedStyle(el).getPropertyValue('--value'); // read → "72"
        `, {
          notes: [[2, 'في الـ CSS: `width: calc(var(--value) * 1%)`. الـ JS بيبعت رقم، والـ CSS هو اللي بيقرر الشكل.', 'In CSS: `width: calc(var(--value) * 1%)`. JS sends a number; CSS decides presentation.']],
        }),
        version(
          "`@property` (مدعوم في كل المتصفحات من 2024) بيخليك تعرّف type للمتغير (`<color>`، `<length>`، `<percentage>`)، فيبقى قابل للـ transition والـ animation، وده كان مستحيل مع المتغيرات العادية.",
          '`@property` (supported in all browsers since 2024) lets you give a variable a type (`<color>`, `<length>`, `<percentage>`), making it transitionable and animatable, which plain variables cannot do.',
        ),
      ]),
      sec('functions', t('calc() و min() و max() و clamp()', 'calc(), min(), max() and clamp()'), [
        p(
          "الـ functions دي بتخليك تخلط وحدات مختلفة وتعمل حسابات **المتصفح بيعيد حسابها** مع كل تغيير في حجم الشاشة. ده اللي مكانش ممكن تعمله في Sass لأن Sass مش عارف عرض الشاشة.",
          'These functions let you mix units and compute values **the browser re-evaluates** on every viewport change — something Sass cannot do because it does not know the screen width.',
        ),
        table(
          [t('الـ function', 'Function'), t('بترجع', 'Returns'), t('مثال حقيقي', 'Real example')],
          ['calc(a + b)', t('ناتج عملية حسابية بوحدات مختلفة', 'Result of arithmetic across units'), 'height: calc(100vh - 64px)'],
          ['min(a, b)', t('الأصغر (يعني حد أقصى)', 'The smaller (acts as a maximum)'), 'width: min(100%, 720px)'],
          ['max(a, b)', t('الأكبر (يعني حد أدنى)', 'The larger (acts as a minimum)'), 'padding: max(16px, 4vw)'],
          ['clamp(min, ideal, max)', t('الـ ideal محصور بين حدين', 'The ideal value bounded by two limits'), 'font-size: clamp(1rem, 2.5vw, 2rem)'],
        ),
        tip(
          "متتلخبطش: `min()` بتعمل **حد أقصى** (`min(100%, 720px)` مستحيل تعدي 720)، و `max()` بتعمل **حد أدنى**. فكر فيها: \"خد الأصغر\" يعني القيمة مش هتعدي أي واحد فيهم.",
          'Do not mix them up: `min()` creates a **maximum** (`min(100%, 720px)` never exceeds 720), and `max()` creates a **minimum**. Think: "take the smaller" means the value never exceeds either.',
        ),
        code('css', `
          .container {
            inline-size: min(100% - 2rem, 1100px);  /* gutters on mobile, max 1100 on desktop */
            margin-inline: auto;
          }
          h1 {
            font-size: clamp(1.75rem, 1rem + 3vw, 3.5rem);
          }
          .sidebar-layout {
            display: grid;
            grid-template-columns: clamp(200px, 25%, 320px) 1fr;
          }
          .header { block-size: 64px; }
          .main   { min-block-size: calc(100dvh - 64px); }
        `, {
          title: t('أشهر استخدامات في مشاريع حقيقية', 'The most common real-project uses'),
          notes: [
            [2, 'container واحد بيشتغل على كل الشاشات من غير media query. جوه `min()` و `clamp()` مش محتاج تكتب `calc`.', 'One container for every screen with no media query. Inside `min()` and `clamp()` you do not need `calc`.'],
            [6, 'Fluid typography: حجم بيكبر مع الشاشة بس محصور. `1rem + 3vw` بيحافظ على الـ zoom عكس `vw` لوحده.', 'Fluid typography: grows with the screen but bounded. `1rem + 3vw` keeps zoom working, unlike `vw` alone.'],
            [13, '`dvh` = dynamic viewport height، بتراعي شريط العنوان في الموبايل.', '`dvh` = dynamic viewport height, accounting for the mobile address bar.'],
          ],
        }),
        warn(
          "في `calc()` لازم مسافة حوالين `+` و `-`: `calc(100% - 20px)` صح، و `calc(100%-20px)` invalid وهتتجاهل بصمت. الـ `*` و `/` مش محتاجين مسافة، وواحد على الأقل من الطرفين في الضرب لازم يبقى رقم من غير وحدة.",
          'In `calc()`, `+` and `-` need surrounding spaces: `calc(100% - 20px)` is valid, `calc(100%-20px)` is invalid and silently ignored. `*` and `/` do not need spaces, and one operand of a multiplication must be unitless.',
        ),
        playground({
          title: t('clamp() مباشر — صغّر وكبّر الـ preview', 'clamp() live — resize the preview'),
          html: `
            <div class="wrap">
              <h1>عنوان بيتأقلم</h1>
              <p>الـ container ده عرضه min(100% - 2rem, 600px)، والعنوان حجمه clamp(1.5rem, 1rem + 4vw, 3rem).</p>
            </div>
          `,
          css: `
            body { margin: 0; font-family: system-ui; direction: rtl; background: #f8fafc; }
            .wrap { inline-size: min(100% - 2rem, 600px); margin-inline: auto; padding-block: 16px; }
            h1 { font-size: clamp(1.5rem, 1rem + 4vw, 3rem); margin: 0 0 8px; color: #1e3a8a; }
          `,
          js: `
            function report() {
              console.log('viewport:', innerWidth + 'px', '→ h1:', getComputedStyle(document.querySelector('h1')).fontSize);
            }
            addEventListener('resize', report); report();
          `,
        }),
        p(
          "فيه functions تانية هتقابلها: `rgb()` و `hsl()` و `oklch()` للألوان (اتشرحت في [[css-units-colors]])، و `color-mix()` لخلط لونين، و `url()`، و `attr()`، و `env()` لقيم زي `safe-area-inset-top` في الموبايلات اللي فيها notch.",
          'Other functions you will meet: `rgb()`, `hsl()` and `oklch()` for colours (covered in [[css-units-colors]]), `color-mix()` to blend two colours, `url()`, `attr()`, and `env()` for values like `safe-area-inset-top` on notched phones.',
        ),
      ]),
      sec('media-queries', t('الـ Media Queries و Mobile-first باختصار', 'Media queries and mobile-first in brief'), [
        p(
          "الـ **media query** بتطبق CSS بشرط: عرض الشاشة، الاتجاه، إعدادات المستخدم (dark mode، reduced motion)، أو نوع الجهاز. أسلوب **mobile-first** معناه إنك تكتب الـ styles الأساسية للموبايل من غير أي شرط، وبعدين تزود بـ `min-width` للشاشات الأكبر. التفاصيل الكاملة (breakpoints، الـ range syntax، الـ container queries) في [[responsive|موديول الـ Responsive Design]].",
          'A **media query** applies CSS conditionally: viewport width, orientation, user preferences (dark mode, reduced motion) or device type. **Mobile-first** means writing base styles for mobile with no condition, then layering `min-width` queries for larger screens. Full details (breakpoints, range syntax, container queries) are in the [[responsive|Responsive Design module]].',
        ),
        code('css', `
          .grid { display: grid; gap: 16px; }                 /* mobile: one column */

          @media (min-width: 768px) {
            .grid { grid-template-columns: repeat(2, 1fr); }  /* tablet */
          }
          @media (width >= 1200px) {
            .grid { grid-template-columns: repeat(4, 1fr); }  /* desktop, range syntax */
          }
          @media (prefers-reduced-motion: reduce) {
            * { animation: none !important; transition: none !important; }
          }
        `, {
          notes: [
            [1, 'الـ base من غير media query = الموبايل.', 'The base with no media query = mobile.'],
            [6, 'الـ range syntax (`width >=`) مدعوم في كل المتصفحات الحديثة من 2023 وأوضح في القراية.', 'Range syntax (`width >=`) is supported in all modern browsers since 2023 and reads more clearly.'],
            [9, 'احترام إعدادات الـ accessibility عند المستخدم.', 'Respect the user\'s accessibility settings.'],
          ],
        }),
        info(
          "متقدرش تستخدم `var()` جوه شرط الـ media query نفسه (`@media (min-width: var(--md))` مش هيشتغل)، لأن الـ media queries مش جزء من الـ DOM فمفيش element تتورث منه القيمة.",
          'You cannot use `var()` in the media query condition itself (`@media (min-width: var(--md))` fails), because media queries are not part of the DOM, so there is no element to inherit the value from.',
        ),
      ]),
      sec('mistakes', t('أخطاء شائعة وأفضل ممارسات', 'Common mistakes and best practices'), [
        mistake(
          "إنك تسمي المتغيرات بالقيمة: `--blue: #2563eb`. لما البراند يتغير للأخضر هتلاقي `--blue: green`. سمّيها بالوظيفة: `--color-accent`.",
          'Naming variables after their value: `--blue: #2563eb`. When the brand becomes green you end up with `--blue: green`. Name by role: `--color-accent`.',
        ),
        mistake(
          "إنك تكتب `--size: 20; width: var(--size)px`. ده مش بيعمل `20px`؛ بيطلع `20 px` كـ tokens منفصلة. الصح `calc(var(--size) * 1px)`.",
          'Writing `--size: 20; width: var(--size)px`. This does not produce `20px`; it yields separate tokens `20 px`. The correct form is `calc(var(--size) * 1px)`.',
        ),
        best(
          "قسّم الـ tokens لطبقتين: **primitive** (`--indigo-600`) و **semantic** (`--color-accent: var(--indigo-600)`). الـ components تستخدم الـ semantic بس، فالـ theming يبقى تغيير في mapping واحد.",
          'Split tokens into two layers: **primitive** (`--indigo-600`) and **semantic** (`--color-accent: var(--indigo-600)`). Components use only semantic tokens, so theming is a single mapping change.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`width: min(100%, 600px)` على شاشة 1000px. العرض؟', '`width: min(100%, 600px)` on a 1000px screen. Width?'),
        options: ['1000px', '600px', '100%', '400px'],
        answer: 1,
        explanation: t('الأصغر بين 1000 و 600 = 600.', 'The smaller of 1000 and 600 = 600.'),
        difficulty: 'beginner',
      },
      {
        q: t('`calc(100%-20px)` إيه اللي هيحصل؟', 'What happens with `calc(100%-20px)`?'),
        options: [t('تشتغل عادي', 'Works normally'), t('invalid وتتجاهل لأن مفيش مسافات حوالين -', 'Invalid and ignored: no spaces around -'), t('تطلع 80%', 'Computes 80%'), t('error في الـ console', 'Console error')],
        answer: 1,
        explanation: t('+ و - محتاجين مسافات.', '+ and - require spaces.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`.danger { --accent: red }` و `.btn { background: var(--accent) }`. زرار `.btn` جوه `.danger` لونه؟', '`.danger { --accent: red }` and `.btn { background: var(--accent) }`. A `.btn` inside `.danger` is?'),
        options: [t('أحمر', 'Red'), t('لون :root', 'The :root colour'), t('شفاف', 'Transparent'), t('مش محدد', 'Undefined')],
        answer: 0,
        explanation: t('المتغيرات بتتورث، وأقرب ancestor معرّفها هو .danger.', 'Variables inherit; the nearest ancestor defining it is .danger.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `font-size: 5vw` لوحدها مشكلة accessibility؟', 'Why is `font-size: 5vw` alone an accessibility problem?'),
        options: [t('مش بتتأثر بالـ zoom وممكن تبقى صغيرة جداً أو كبيرة جداً', 'It ignores zoom and can get too small or too large'), t('مش مدعومة', 'Unsupported'), t('بطيئة', 'Slow'), t('مفيش مشكلة', 'No problem')],
        answer: 0,
        explanation: t('استخدم clamp مع rem.', 'Use clamp with rem.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('نظام spacing و theme بالـ tokens', 'A token-based spacing and theme system'),
        difficulty: 'intermediate',
        requirements: [
          t('عرّف primitive colors و semantic tokens (surface، text، accent).', 'Define primitive colours and semantic tokens (surface, text, accent).'),
          t('spacing scale: --space-1 لحد --space-5 مبني على متغير أساسي واحد.', 'A spacing scale --space-1 to --space-5 derived from one base variable.'),
          t('dark mode حسب النظام، ويتقدر يتعمله override بـ data-theme.', 'Dark mode from the OS, overridable with data-theme.'),
          t('container بعرض أقصى 1100px وهوامش على الموبايل من غير media queries.', 'A container with max 1100px and mobile gutters without media queries.'),
        ],
        solution: {
          lang: 'css',
          code: `:root {
  --indigo-600: #4f46e5; --indigo-300: #a5b4fc;
  --slate-50: #f8fafc;   --slate-900: #0f172a;

  --surface: var(--slate-50);
  --text: var(--slate-900);
  --accent: var(--indigo-600);

  --space: 4px;
  --space-1: var(--space);
  --space-2: calc(var(--space) * 2);
  --space-3: calc(var(--space) * 4);
  --space-4: calc(var(--space) * 6);
  --space-5: calc(var(--space) * 10);
  color-scheme: light dark;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --surface: var(--slate-900); --text: var(--slate-50); --accent: var(--indigo-300);
  }
}
:root[data-theme="dark"] {
  --surface: var(--slate-900); --text: var(--slate-50); --accent: var(--indigo-300);
}
body { background: var(--surface); color: var(--text); }
.container {
  inline-size: min(100% - var(--space-4) * 2, 1100px);
  margin-inline: auto;
}`,
        },
        explanation: t('الـ semantic tokens هي اللي بتتغير بين الـ themes. :not([data-theme="light"]) بيخلي اختيار المستخدم اليدوي يكسب على إعداد النظام. الـ spacing كله من --space فتغيير واحد يعدل الـ scale.', 'Semantic tokens are what change between themes. :not([data-theme="light"]) lets the manual choice beat the OS setting. All spacing derives from --space, so one change rescales everything.'),
      },
    ],
    interview: [
      {
        q: t('إيه الفرق بين CSS variables و Sass variables؟', 'What is the difference between CSS variables and Sass variables?'),
        a: t(
          'الـ Sass variables بتتحل وقت الـ compile وبتختفي، فمش ممكن تتغير حسب الـ DOM أو وقت التشغيل. الـ CSS custom properties عايشة في المتصفح: بتتورث، بتتأثر بالـ cascade والـ media queries، وتتعدل من JS. عشان كده الـ theming والـ dark mode بيتعملوا بـ CSS variables. Sass لسه مفيد للـ loops والـ mixins وقت الـ build.',
          'Sass variables are resolved at compile time and disappear, so they cannot change with the DOM or at runtime. CSS custom properties live in the browser: they inherit, follow the cascade and media queries, and can be updated from JS. That is why theming and dark mode use CSS variables. Sass remains useful for build-time loops and mixins.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل fluid typography؟', 'How do you implement fluid typography?'),
        a: t(
          'بـ `clamp(min, preferred, max)` زي `clamp(1rem, 0.8rem + 1.5vw, 2rem)`. الـ preferred فيه جزء rem عشان الـ zoom يفضل شغال، وجزء vw عشان يكبر مع الشاشة، والـ min/max بيمنعوا الحجم يبقى غير مقروء.',
          'With `clamp(min, preferred, max)`, e.g. `clamp(1rem, 0.8rem + 1.5vw, 2rem)`. The preferred value mixes rem so zoom still works with vw so it scales, and min/max keep it readable.',
        ),
        level: 'junior',
        kind: 'coding',
      },
      {
        q: t('متغير قيمته غلط للخاصية. إيه اللي بيحصل؟', 'A variable holds an invalid value for the property. What happens?'),
        a: t(
          'الـ declaration بتبقى "invalid at computed-value time": المتصفح مش بيرجع للـ declaration اللي قبلها في الـ cascade، لكن بيستخدم الـ inherited value لو الخاصية بتتورث، أو الـ initial value. ده مختلف عن الـ syntax errors العادية اللي بتتجاهل والـ cascade بيكمل.',
          'The declaration becomes "invalid at computed-value time": the browser does not fall back to the previous cascaded declaration; it uses the inherited value if the property inherits, otherwise the initial value. This differs from ordinary syntax errors, which are dropped while the cascade continues.',
        ),
        level: 'advanced',
        kind: 'concept',
      },
    ],
    related: ['css-units-colors', 'css-grid', 'css-architecture', 'responsive', 'tailwind'],
    realWorld: [
      t('Tailwind v4 بيعرّف الـ theme كله كـ CSS variables جوه @theme.', 'Tailwind v4 defines the whole theme as CSS variables inside @theme.'),
      t('الـ design systems زي Material و shadcn/ui بتعتمد على semantic tokens عشان الـ theming.', 'Design systems like Material and shadcn/ui rely on semantic tokens for theming.'),
      t('تطبيقات البنوك بتستخدم clamp للأرقام الكبيرة عشان تبان كويس على أي موبايل.', 'Banking apps use clamp for large figures so they fit any phone.'),
    ],
  },
];
