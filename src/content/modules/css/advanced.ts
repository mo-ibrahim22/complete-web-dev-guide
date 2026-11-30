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

  // ───────────────────────────────────────────────────────────── 11
  {
    id: 'css-transitions-animations',
    title: t('الـ Transforms والـ Transitions والـ Animations', 'Transforms, Transitions and Animations'),
    summary: t(
      'إزاي تحرك وتكبر وتلف العناصر بالـ transform، وتعمل انتقالات ناعمة بالـ transition، وحركات كاملة بالـ @keyframes — وإزاي تخليها سريعة (60fps) ومحترمة للـ accessibility.',
      'How to move, scale and rotate elements with transform, create smooth state changes with transition, and full motion with @keyframes — while keeping it fast (60fps) and accessible.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    group: t('Modern CSS', 'Modern CSS'),
    prerequisites: ['css-positioning', 'css-variables-functions'],
    objectives: [
      t('تستخدم translate و scale و rotate و transform-origin', 'Use translate, scale, rotate and transform-origin'),
      t('تكتب transitions بـ duration و timing function و delay', 'Write transitions with duration, timing function and delay'),
      t('تبني animations بالـ @keyframes وتتحكم فيها', 'Build and control @keyframes animations'),
      t('تفهم ليه transform و opacity أسرع من width و top', 'Understand why transform and opacity are faster than width and top'),
      t('تحترم prefers-reduced-motion', 'Respect prefers-reduced-motion'),
    ],
    sections: [
      sec('transforms', t('الـ Transforms', 'Transforms'), [
        p(
          "الـ `transform` بيغير شكل العنصر **بصرياً بس** من غير ما يأثر على الـ layout: العنصر بيفضل حاجز مكانه الأصلي، وجيرانه مش بيتحركوا. ده بالظبط اللي بيخليه مثالي للـ animations.",
          '`transform` changes how an element looks **visually only**, without affecting layout: the element keeps its original space and its neighbours do not move. That is exactly what makes it ideal for animation.',
        ),
        table(
          [t('الـ function', 'Function'), t('بتعمل إيه', 'What it does'), t('مثال', 'Example')],
          ['translate(x, y)', t('تحريك', 'Move'), 'translate(-50%, 10px)'],
          ['scale(n)', t('تكبير/تصغير', 'Scale up/down'), 'scale(1.05)'],
          ['rotate(deg)', t('لف', 'Rotate'), 'rotate(45deg)'],
          ['skew(x, y)', t('ميل', 'Skew'), 'skewX(-10deg)'],
          ['translate3d / rotateY / perspective', t('3D', '3D'), 'rotateY(180deg)'],
        ),
        code('css', `
          .card:hover {
            transform: translateY(-4px) scale(1.02);
          }
          .icon { transform-origin: center bottom; }
          .modern {
            translate: 0 -4px;    /* individual transform properties */
            scale: 1.02;
            rotate: 3deg;
          }
        `, {
          notes: [
            [2, 'الترتيب مهم: الـ functions بتتطبق من اليمين للشمال. `rotate` بعد `translate` غير `translate` بعد `rotate`.', 'Order matters: functions apply right to left. `rotate` then `translate` differs from `translate` then `rotate`.'],
            [4, '`transform-origin` نقطة الارتكاز. الـ default هو النص.', '`transform-origin` is the pivot point; the default is the centre.'],
            [6, 'الـ individual properties (مدعومة في كل المتصفحات من 2022) بتسمحلك تغير واحدة من غير ما تمسح التانيين.', 'Individual properties (supported everywhere since 2022) let you change one without overwriting the others.'],
          ],
        }),
        mistake(
          "`.btn:hover { transform: scale(1.1) }` على عنصر عليه أصلاً `transform: translateX(-50%)` للتوسيط → الـ hover بيمسح الـ translate والعنصر بيقفز. الحل: استخدم `scale: 1.1` كخاصية منفصلة، أو اكتب الاتنين مع بعض.",
          '`.btn:hover { transform: scale(1.1) }` on an element already using `transform: translateX(-50%)` to centre it → the hover wipes the translate and the element jumps. Fix: use the separate `scale: 1.1` property or write both together.',
        ),
      ]),
      sec('transitions', t('الـ Transitions', 'Transitions'), [
        p(
          "الـ **transition** بيقول للمتصفح: \"لما قيمة الخاصية دي تتغير (بـ hover، أو class، أو JS)، متنقلهاش فجأة، اعمل انتقال تدريجي\". محتاج حالتين (من و لـ)، ومش بيشتغل لوحده؛ لازم حاجة تغير القيمة.",
          'A **transition** tells the browser: "when this property\'s value changes (via hover, a class or JS), do not jump — animate gradually". It needs two states (from and to) and never runs by itself; something must change the value.',
        ),
        code('css', `
          .button {
            background: #4f46e5;
            transition: background-color 200ms ease, transform 150ms ease-out;
          }
          .button:hover  { background: #4338ca; }
          .button:active { transform: scale(0.97); }
        `, {
          notes: [
            [3, 'الـ syntax: property duration timing-function delay. ممكن أكتر من واحدة بفصلة.', 'Syntax: property duration timing-function delay. Separate multiple with commas.'],
          ],
        }),
        table(
          ['timing-function', t('الإحساس', 'Feel'), t('استخدمها لـ', 'Use for')],
          ['ease (default)', t('بداية سريعة ونهاية هادية', 'Quick start, gentle end'), t('أغلب الحاجات', 'Most things')],
          ['ease-out', t('بيبدأ سريع ويهدى', 'Starts fast, decelerates'), t('عناصر داخلة الشاشة', 'Elements entering')],
          ['ease-in', t('بيبدأ بطيء ويسرع', 'Starts slow, accelerates'), t('عناصر خارجة', 'Elements leaving')],
          ['linear', t('سرعة ثابتة', 'Constant speed'), t('spinners، progress', 'Spinners, progress')],
          ['cubic-bezier(...)', t('منحنى مخصص', 'Custom curve'), t('حركة فيها "نطة" bounce', 'Springy overshoot')],
          ['steps(n)', t('قفزات', 'Discrete jumps'), t('sprite animations، typing', 'Sprite animations, typing')],
        ),
        playground({
          title: t('جرب الـ timing functions', 'Try the timing functions'),
          html: `
            <div class="track"><div class="ball" style="transition-timing-function: linear">linear</div></div>
            <div class="track"><div class="ball" style="transition-timing-function: ease">ease</div></div>
            <div class="track"><div class="ball" style="transition-timing-function: ease-in">ease-in</div></div>
            <div class="track"><div class="ball" style="transition-timing-function: ease-out">ease-out</div></div>
            <div class="track"><div class="ball" style="transition-timing-function: cubic-bezier(.34,1.56,.64,1)">bounce</div></div>
            <button id="go">تحرك</button>
          `,
          css: `
            body { font-family: system-ui; }
            .track { background: #f1f5f9; margin-bottom: 6px; border-radius: 999px; }
            .ball { width: 90px; padding: 6px; text-align: center; font-size: 12px; background: #0ea5e9; color: #fff; border-radius: 999px; transition-property: transform; transition-duration: 1s; }
            .moved .ball { transform: translateX(220px); }
          `,
          js: `
            document.getElementById('go').addEventListener('click', function () {
              document.body.classList.toggle('moved');
              console.log('moved:', document.body.classList.contains('moved'));
            });
          `,
        }),
        h('حاجات مش بتعمل transition', 'Things that do not transition'),
        ul(
          ['`display: none` ↔ `block` (تقليدياً). الحل الحديث: `transition-behavior: allow-discrete` مع `@starting-style`.', '`display: none` ↔ `block` (traditionally). The modern fix: `transition-behavior: allow-discrete` with `@starting-style`.'],
          ['`height: 0` ↔ `height: auto`. البديل: `grid-template-rows: 0fr` ↔ `1fr`، أو `interpolate-size: allow-keywords` في Chrome الحديث.', '`height: 0` ↔ `height: auto`. Workaround: `grid-template-rows: 0fr` ↔ `1fr`, or `interpolate-size: allow-keywords` in recent Chrome.'],
          ['`background-image` بين gradients (إلا مع `@property`).', '`background-image` between gradients (unless using `@property`).'],
        ),
        code('css', `
          .accordion-body {
            display: grid;
            grid-template-rows: 0fr;
            transition: grid-template-rows 300ms ease;
          }
          .accordion.open .accordion-body { grid-template-rows: 1fr; }
          .accordion-body > .inner { overflow: hidden; }
        `, {
          title: t('Accordion بيفتح لـ height: auto', 'An accordion that opens to height: auto'),
          notes: [[2, 'الـ fr قابلة للـ transition، فبنحرك الصف من 0fr لـ 1fr بدل ما نحرك height.', 'fr values are animatable, so we animate the row from 0fr to 1fr instead of height.']],
        }),
      ]),
      sec('keyframes', t('الـ Animations بالـ @keyframes', 'Animations with @keyframes'), [
        p(
          "الـ transition محتاج trigger وحالتين بس. الـ **animation** بتشتغل لوحدها، وممكن يبقى ليها مراحل كتير (`0%`، `50%`، `100%`)، وتتكرر، وتتعكس. بتعرّف الحركة بـ `@keyframes` وتطبقها بخاصية `animation`.",
          'A transition needs a trigger and only two states. An **animation** runs on its own, can have many stages (`0%`, `50%`, `100%`), repeat and alternate. You define motion with `@keyframes` and apply it with the `animation` property.',
        ),
        code('css', `
          @keyframes pulse {
            0%, 100% { transform: scale(1);    opacity: 1; }
            50%      { transform: scale(1.15); opacity: 0.7; }
          }
          .live-dot {
            animation: pulse 1.5s ease-in-out infinite;
          }
          .toast {
            animation: slide-in 300ms ease-out both;
          }
          @keyframes slide-in {
            from { translate: 0 100%; opacity: 0; }
          }
        `, {
          notes: [
            [7, 'الـ shorthand: name duration timing iteration-count. في كمان direction و fill-mode و delay و play-state.', 'Shorthand: name duration timing iteration-count. There are also direction, fill-mode, delay and play-state.'],
            [10, '`both` = fill-mode: العنصر ياخد أول frame قبل البداية ويفضل على آخر frame بعد النهاية.', '`both` fill-mode: the element takes the first frame before starting and keeps the last frame after ending.'],
            [13, 'لو مفيش `to`، المتصفح بيستخدم القيمة الحالية للعنصر كنهاية.', 'With no `to`, the browser uses the element\'s current value as the end.'],
          ],
        }),
        table(
          [t('الخاصية', 'Property'), t('القيم', 'Values')],
          ['animation-iteration-count', '1 | 3 | infinite'],
          ['animation-direction', 'normal | reverse | alternate | alternate-reverse'],
          ['animation-fill-mode', 'none | forwards | backwards | both'],
          ['animation-play-state', 'running | paused'],
          ['animation-delay', t('ممكن تبقى سالبة عشان تبدأ من النص', 'Can be negative to start mid-way')],
        ),
        playground({
          title: t('Loading spinner و skeleton', 'Loading spinner and skeleton'),
          html: `
            <div class="spinner" role="status" aria-label="جاري التحميل"></div>
            <div class="skeleton"><div class="line w80"></div><div class="line w60"></div><div class="line w90"></div></div>
            <button id="pause">إيقاف / تشغيل</button>
          `,
          css: `
            body { font-family: system-ui; display: grid; gap: 16px; justify-items: start; }
            .spinner { width: 36px; height: 36px; border: 4px solid #e2e8f0; border-top-color: #4f46e5; border-radius: 50%; animation: spin 0.8s linear infinite; }
            @keyframes spin { to { rotate: 360deg; } }
            .skeleton { width: 260px; display: grid; gap: 8px; }
            .line { height: 12px; border-radius: 6px; background: linear-gradient(90deg, #e2e8f0 25%, #f8fafc 50%, #e2e8f0 75%); background-size: 200% 100%; animation: shimmer 1.2s linear infinite; }
            .w80 { width: 80%; } .w60 { width: 60%; } .w90 { width: 90%; }
            @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
            .paused * { animation-play-state: paused; }
            @media (prefers-reduced-motion: reduce) { .spinner, .line { animation-duration: 3s; } }
          `,
          js: `
            document.getElementById('pause').addEventListener('click', function () {
              document.body.classList.toggle('paused');
              console.log('paused:', document.body.classList.contains('paused'));
            });
          `,
        }),
        table(
          ['', 'transition', 'animation'],
          [t('بيبدأ إزاي', 'Trigger'), t('تغيير قيمة (hover، class)', 'A value change (hover, class)'), t('أوتوماتيك أول ما يتطبق', 'Automatic once applied')],
          [t('عدد الحالات', 'States'), t('اتنين', 'Two'), t('أي عدد keyframes', 'Any number of keyframes')],
          [t('تكرار', 'Looping'), t('لأ', 'No'), t('أيوه (infinite)', 'Yes (infinite)')],
          [t('استخدام', 'Use'), t('تفاعلات UI', 'UI interactions'), t('loaders، attention، entrance', 'Loaders, attention, entrances')],
        ),
      ]),
      sec('performance', t('الأداء: ليه transform و opacity؟', 'Performance: why transform and opacity?'), [
        p(
          "افتكر الـ rendering pipeline من [[web-browser-rendering]]: **Style → Layout → Paint → Composite**. لو حركت `width` أو `top` أو `margin`، المتصفح لازم يعيد **الـ layout** لكل الصفحة كل frame، وبعدين paint، وده تقيل جداً. لو حركت `transform` أو `opacity`، المتصفح بيعمل **composite بس** على الـ GPU من غير ما يلمس الـ layout ولا الـ paint. عشان توصل لـ 60fps، عندك تقريباً 16ms لكل frame.",
          'Recall the rendering pipeline from [[web-browser-rendering]]: **Style → Layout → Paint → Composite**. Animating `width`, `top` or `margin` forces the browser to redo **layout** for the page on every frame, then paint — very expensive. Animating `transform` or `opacity` needs **composite only**, on the GPU, without touching layout or paint. To hit 60fps you have roughly 16ms per frame.',
        ),
        diagram(`
          flowchart LR
            S["Style"] --> L["Layout"] --> P["Paint"] --> C["Composite"]
            W["width, top, margin"] -.->|"triggers"| L
            BG["color, background, box-shadow"] -.->|"triggers"| P
            T["transform, opacity"] -.->|"only"| C
        `, t('كل ما الخاصية تبدأ من مرحلة متأخرة، كل ما الحركة تبقى أرخص', 'The later the stage a property starts at, the cheaper the animation')),
        code('css', `
          /* BAD: layout every frame */
          .drawer       { left: -300px; transition: left 300ms; }
          .drawer.open  { left: 0; }

          /* GOOD: composite only */
          .drawer       { translate: -100% 0; transition: translate 300ms ease-out; }
          .drawer.open  { translate: 0 0; }
        `),
        tip(
          "`will-change: transform` بيقول للمتصفح يجهز layer للعنصر مقدماً. استخدمه بحساب على عناصر هتتحرك فعلاً، مش على كل حاجة؛ كل layer بتاكل memory، وكمان بيعمل stacking context جديد (افتكر [[css-positioning]]).",
          '`will-change: transform` tells the browser to prepare a layer in advance. Use it sparingly on elements that will actually animate — each layer costs memory, and it creates a new stacking context (recall [[css-positioning]]).',
        ),
      ]),
      sec('accessibility', t('الـ Accessibility والحركة', 'Accessibility and motion'), [
        p(
          "ناس كتير عندهم vestibular disorders والحركة الكبيرة (parallax، zoom، sliding) بتعملهم دوخة حقيقية. أنظمة التشغيل فيها إعداد \"Reduce motion\"، والـ CSS بيقراه بـ `prefers-reduced-motion`.",
          'Many people have vestibular disorders, and large motion (parallax, zooms, sliding) causes real dizziness. Operating systems offer a "Reduce motion" setting, which CSS reads via `prefers-reduced-motion`.',
        ),
        code('css', `
          @media (prefers-reduced-motion: no-preference) {
            .hero-title { animation: slide-in 600ms ease-out both; }
          }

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
            [1, 'الأسلوب الأفضل: الحركة الكبيرة تتضاف بس لو المستخدم مش طالب تقليل.', 'The best approach: add big motion only when the user has no preference.'],
            [7, 'بنستخدم 0.01ms مش `none` عشان أي JS بيستنى `animationend` يفضل شغال.', 'We use 0.01ms instead of `none` so any JS waiting for `animationend` still fires.'],
          ],
        }),
        best(
          "Micro-interactions بين 150 و 300ms، والحركات الأكبر لحد 500ms. أي حاجة أطول بتحسس المستخدم إن الموقع بطيء. ومتعملش animation لحاجة بتتكرر كل شوية (زي فتح menu) أطول من 200ms.",
          'Micro-interactions between 150 and 300ms; larger motion up to 500ms. Anything longer makes the site feel slow. Never animate frequently repeated actions (like opening a menu) for more than 200ms.',
        ),
        warn(
          "WCAG 2.2.2: أي حركة تلقائية بتطول أكتر من 5 ثواني (carousel، marquee) لازم يبقى ليها زرار إيقاف.",
          'WCAG 2.2.2: any automatic motion lasting more than 5 seconds (carousel, marquee) must have a pause control.',
        ),
      ]),
    ],
    quiz: [
      {
        q: t('أنهي خاصية الأرخص في الـ animation؟', 'Which property is cheapest to animate?'),
        options: ['width', 'margin-left', 'transform', 'box-shadow'],
        answer: 2,
        explanation: t('transform بتعمل composite بس من غير layout أو paint.', 'transform only triggers compositing, with no layout or paint.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه الفرق الأساسي بين transition و animation؟', 'What is the key difference between transition and animation?'),
        options: [t('الـ transition محتاج تغيير قيمة يشغله، والـ animation بتشتغل لوحدها بـ keyframes', 'A transition needs a value change to trigger; an animation runs on its own with keyframes'), t('مفيش فرق', 'No difference'), t('الـ animation أبطأ دايماً', 'Animations are always slower'), t('الـ transition بيتكرر', 'Transitions loop')],
        answer: 0,
        explanation: t('الـ animation كمان بتدعم أكتر من حالتين والتكرار.', 'Animations also support multiple states and looping.'),
        difficulty: 'beginner',
      },
      {
        q: t('`animation-fill-mode: forwards` بيعمل إيه؟', 'What does `animation-fill-mode: forwards` do?'),
        options: [t('يخلي العنصر على آخر keyframe بعد ما الحركة تخلص', 'Keeps the last keyframe applied after the animation ends'), t('يشغل الحركة لقدام بس', 'Plays forward only'), t('يسرع الحركة', 'Speeds it up'), t('يكررها', 'Repeats it')],
        answer: 0,
        explanation: t('من غيره العنصر بيرجع لحالته الأصلية.', 'Without it the element snaps back to its original state.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `transition: height` من 0 لـ auto مش بيشتغل؟', 'Why does `transition: height` from 0 to auto not work?'),
        options: [t('auto مش قيمة رقمية تتعمل لها interpolation', 'auto is not a numeric value to interpolate'), t('height مش مدعومة', 'height is unsupported'), t('لازم ms', 'Needs ms'), t('لازم will-change', 'Needs will-change')],
        answer: 0,
        explanation: t('استخدم grid-template-rows 0fr → 1fr أو interpolate-size.', 'Use grid-template-rows 0fr → 1fr or interpolate-size.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('زرار "أضف للسلة" بتفاعل كامل', 'An "Add to cart" button with full feedback'),
        difficulty: 'intermediate',
        requirements: [
          t('hover: يطلع لفوق 2px وظله يكبر.', 'Hover: lifts 2px and its shadow grows.'),
          t('active: يصغر لـ 0.97.', 'Active: scales to 0.97.'),
          t('class `.added`: أيقونة صح تظهر بـ animation pop مرة واحدة.', 'Class `.added`: a check icon appears with a one-time pop animation.'),
          t('كل ده يتلغي مع prefers-reduced-motion.', 'All motion is removed under prefers-reduced-motion.'),
          t('متحركش غير transform و opacity (والظل في transition بس).', 'Animate only transform and opacity (shadow via transition only).'),
        ],
        solution: {
          lang: 'css',
          code: `.cart-btn {
  transition: translate 150ms ease-out, scale 100ms ease-out, box-shadow 150ms ease-out;
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
}
.cart-btn:hover  { translate: 0 -2px; box-shadow: 0 6px 16px rgb(0 0 0 / 0.18); }
.cart-btn:active { scale: 0.97; }

.cart-btn .check { opacity: 0; display: inline-block; }
.cart-btn.added .check { animation: pop 300ms cubic-bezier(.34, 1.56, .64, 1) forwards; }

@keyframes pop {
  0%   { opacity: 0; transform: scale(0.4); }
  100% { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .cart-btn, .cart-btn .check { transition: none; animation: none; }
  .cart-btn.added .check { opacity: 1; }
  .cart-btn:hover { translate: none; }
}`,
        },
        explanation: t('استخدمنا translate و scale المنفصلين عشان hover و active ميمسحوش بعض. forwards بيخلي الأيقونة ظاهرة بعد الـ pop. ومع reduced motion الأيقونة بتظهر فوراً من غير حركة.', 'Separate translate and scale stop hover and active from overwriting each other. forwards keeps the icon visible after the pop. Under reduced motion the icon simply appears.'),
      },
    ],
    interview: [
      {
        q: t('ليه بننصح بـ animate لـ transform و opacity بس؟', 'Why do we recommend animating only transform and opacity?'),
        a: t(
          'لأنهم بيتنفذوا في مرحلة الـ composite على الـ GPU من غير ما المتصفح يعيد الـ layout أو الـ paint. خصائص زي width و top بتعمل layout لكل frame، وده بيسبب jank وبيقع تحت 60fps خصوصاً على موبايلات ضعيفة.',
          'They run in the composite stage on the GPU without re-running layout or paint. Properties like width and top trigger layout on every frame, causing jank and dropping below 60fps, especially on weak phones.',
        ),
        level: 'junior',
        kind: 'concept',
      },
      {
        q: t('إزاي تعمل animation لعنصر بيظهر من display: none؟', 'How do you animate an element appearing from display: none?'),
        a: t(
          'تقليدياً: نستخدم opacity/visibility بدل display، أو نشيل الـ display في JS وبعد frame نضيف class. الحديث: `@starting-style` بيحدد القيم اللي العنصر يبدأ منها أول ما يتعرض، و `transition-behavior: allow-discrete` بيسمح لـ display يتأخر لحد ما الـ transition يخلص.',
          'Traditionally: use opacity/visibility instead of display, or remove display in JS and add a class one frame later. Modern: `@starting-style` defines the starting values when an element first renders, and `transition-behavior: allow-discrete` lets display flip after the transition finishes.',
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إيه هو prefers-reduced-motion وإزاي تتعامل معاه؟', 'What is prefers-reduced-motion and how do you handle it?'),
        a: t(
          'media feature بتقرا إعداد "تقليل الحركة" من نظام التشغيل. أفضل أسلوب إن الحركات الكبيرة تتضاف جوه `(prefers-reduced-motion: no-preference)`، ونسيب feedback بسيط زي تغيير اللون. وفي JS نقدر نقراه بـ `matchMedia`.',
          'A media feature that reads the OS "reduce motion" setting. Best practice: add large motion only inside `(prefers-reduced-motion: no-preference)`, keeping simple feedback like colour changes. In JS, read it via `matchMedia`.',
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['css-positioning', 'css-variables-functions', 'web-browser-rendering', 'html-accessibility', 'fe-arch'],
    realWorld: [
      t('الـ skeleton loaders في Facebook و LinkedIn = shimmer animation على background-position.', 'Skeleton loaders on Facebook and LinkedIn = a shimmer animation on background-position.'),
      t('الـ side drawers في تطبيقات الموبايل بتتحرك بـ translate عشان تفضل 60fps.', 'Side drawers in mobile web apps move with translate to stay at 60fps.'),
      t('مكتبات زي Framer Motion و Angular Animations بتبني فوق نفس المبادئ دي.', 'Libraries such as Framer Motion and Angular Animations build on the same principles.'),
    ],
  },
];
