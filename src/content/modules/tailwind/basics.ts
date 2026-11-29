import { t, p, h, ul, ol, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

const CDN = '<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>';

export const lessons: Lesson[] = [
  // ───────────────────────────────────────────────────────────── 1. Intro
  {
    id: 'tailwind-intro',
    title: t('يعني إيه Tailwind و Utility-First؟', 'What Is Tailwind and Utility-First CSS?'),
    summary: t(
      'فلسفة الـ utility-first: بدل ما تخترع أسماء classes وتكتب CSS منفصل، بتركّب الشكل من classes صغيرة كل واحدة بتعمل property واحدة — وليه الطريقة دي بتكبر كويس في المشاريع الكبيرة.',
      'The utility-first philosophy: instead of inventing class names and writing separate CSS, you compose the design from small single-purpose classes — and why this approach scales well in large projects.',
    ),
    difficulty: 'beginner',
    minutes: 16,
    prerequisites: ['css', 'responsive'],
    objectives: [
      t('تفهم يعني إيه utility class وإزاي بتتحول لـ CSS حقيقي', 'Understand what a utility class is and how it maps to real CSS'),
      t('تشرح ليه الـ utility-first بيكبر: مفيش naming، مفيش dead CSS، co-location، و design constraints', 'Explain why utility-first scales: no naming, no dead CSS, co-location and design constraints'),
      t('تعرف إزاي الـ engine بتاع Tailwind بيعمل scan للملفات ويطلّع بس الـ CSS المستخدم', 'Know how the Tailwind engine scans files and generates only the CSS that is used'),
      t('تقيّم الانتقادات بتاعة Tailwind وتعرف إمتى متستخدموش', 'Evaluate the criticisms of Tailwind and know when not to use it'),
    ],
    sections: [
      sec('what', t('يعني إيه utility-first؟', 'What does utility-first mean?'), [
        p(
          "بص، في الـ CSS التقليدي إنت بتبص على الـ UI وتقول \"ده card\"، فتعمل class اسمها `.card` وتروح ملف CSS تكتب فيه الـ padding والـ border والـ shadow. في Tailwind بتعكس الموضوع: فيه مئات الـ classes الجاهزة، كل واحدة بتعمل حاجة واحدة بس — `p-6` يعني padding، `rounded-xl` يعني border-radius، `shadow-md` يعني box-shadow — وإنت بتركّبهم على الـ HTML مباشرة. الـ class دي اسمها **utility class**.",
          "In traditional CSS you look at the UI, say \"this is a card\", create a `.card` class and go to a CSS file to write its padding, border and shadow. Tailwind flips this: it ships hundreds of ready-made classes, each doing exactly one thing — `p-6` is padding, `rounded-xl` is border-radius, `shadow-md` is box-shadow — and you compose them directly in the HTML. Such a class is called a **utility class**.",
        ),
        code('html', `
          <!-- CSS تقليدي: اسم معنوي + CSS في ملف تاني -->
          <div class="profile-card">
            <img class="profile-card__avatar" src="/sara.jpg" alt="">
            <h3 class="profile-card__name">Sara Ali</h3>
          </div>

          <style>
            .profile-card { display: flex; align-items: center; gap: 1rem; padding: 1.5rem;
                            border-radius: 0.75rem; background: white; box-shadow: 0 4px 6px rgb(0 0 0 / 0.1); }
            .profile-card__avatar { width: 3rem; height: 3rem; border-radius: 9999px; }
            .profile-card__name { font-size: 1.125rem; font-weight: 600; }
          </style>
        `, {
          title: t('الطريقة التقليدية (BEM)', 'The traditional way (BEM)'),
          notes: [
            [2, 'لازم تخترع اسم `profile-card` وكمان أسماء للعناصر جواه.', 'You must invent `profile-card` plus names for every inner element.'],
            ['8-12', 'الـ CSS عايش في مكان تاني — عشان تعرف شكل الـ card لازم تفتح ملفين.', 'The CSS lives elsewhere — to understand the card you must open two files.'],
          ],
        }),
        code('html', `
          <div class="flex items-center gap-4 p-6 rounded-xl bg-white shadow-md">
            <img class="size-12 rounded-full" src="/sara.jpg" alt="">
            <h3 class="text-lg font-semibold">Sara Ali</h3>
          </div>
        `, {
          title: t('نفس الـ card بـ Tailwind', 'The same card with Tailwind'),
          notes: [
            [1, '`flex items-center gap-4` = `display:flex; align-items:center; gap:1rem`. و `p-6` = padding 1.5rem.', '`flex items-center gap-4` = `display:flex; align-items:center; gap:1rem`. `p-6` = 1.5rem of padding.'],
            [2, '`size-12` بيدّي width و height مع بعض (3rem)، و `rounded-full` بيخليها دايرة.', '`size-12` sets both width and height (3rem); `rounded-full` makes it a circle.'],
            [3, '`text-lg` بيظبط الـ font-size والـ line-height مع بعض.', '`text-lg` sets font-size and a matching line-height together.'],
          ],
        }),
        p(
          "خلي بالك: Tailwind **مش** framework بـ components جاهزة زي Bootstrap. مفيش `.btn` ولا `.navbar`. هو مجرد أداة بتولّد CSS من الـ classes اللي إنت بتكتبها — وكل class هي CSS property إنت أصلاً اتعلمتها في [[css]].",
          "Note: Tailwind is **not** a component framework like Bootstrap. There is no `.btn` or `.navbar`. It is a tool that generates CSS from the classes you write — and every class is a CSS property you already learned in [[css]].",
        ),
        playground({
          title: t('جرّب: غيّر الـ classes وشوف النتيجة', 'Try it: change the classes and watch the result'),
          html: `
            ${CDN}
            <div class="min-h-screen grid place-items-center bg-slate-100 p-8">
              <div class="flex items-center gap-4 p-6 rounded-xl bg-white shadow-md">
                <div class="size-12 rounded-full bg-linear-to-br from-sky-400 to-indigo-600"></div>
                <div>
                  <h3 class="text-lg font-semibold text-slate-900">Sara Ali</h3>
                  <p class="text-sm text-slate-500">Frontend Engineer</p>
                </div>
              </div>
            </div>
          `,
        }),
      ]),
      sec('why-it-scales', t('ليه الطريقة دي بتكبر كويس؟', 'Why does it scale?'), [
        p(
          "الكلام ده شكله غريب أول مرة — \"ده inline styles!\" — بس فيه أسباب هندسية حقيقية خلت Tailwind أشهر طريقة لكتابة CSS في المشاريع الجديدة:",
          "This looks odd at first — \"it's just inline styles!\" — but there are real engineering reasons that made Tailwind the most popular way to write CSS in new projects:",
        ),
        ul(
          ["**مفيش naming:** مش هتقعد نص ساعة تفكر الـ wrapper ده اسمه `card-inner-wrapper` ولا `card-body`. التسمية من أصعب حاجات البرمجة، وهنا اتشالت من الـ styling.", "**No naming:** you no longer spend half an hour deciding whether a wrapper is `card-inner-wrapper` or `card-body`. Naming is one of the hardest problems in programming, and it is removed from styling."],
          ["**مفيش dead CSS:** في المشاريع الكبيرة محدش بيجرؤ يمسح class قديمة لأنه مش عارف مين بيستخدمها، فالـ CSS بيكبر للأبد. في Tailwind الـ CSS بيتولّد من الكود، فلو مسحت الـ HTML الـ CSS بيختفي لوحده. وحجم الـ CSS بيوصل لسقف (plateau) لأن `p-4` بتتكتب مرة واحدة مهما استخدمتها.", "**No dead CSS:** in large projects nobody dares delete an old class because nobody knows who uses it, so the stylesheet grows forever. With Tailwind the CSS is generated from the markup: delete the HTML and its CSS disappears. The CSS size also plateaus, because `p-4` is emitted once no matter how often you use it."],
          ["**Co-location:** الشكل والـ markup في نفس المكان. لما تعدّل component إنت عارف إنك مش هتكسر صفحة تانية، لأن الـ classes دي مش shared ولا ليها side effects زي الـ cascade.", "**Co-location:** styling and markup live together. When you edit a component you know you will not break another page, because utilities have no shared side effects through the cascade."],
          ["**Design constraints:** بدل `padding: 13px` و `padding: 14px` في كل حتة، إنت بتختار من scale ثابت (`p-3`, `p-4`) ومن palette ألوان محددة. ده بيعمل consistency في الـ UI من غير ما حد يراجع كل pixel.", "**Design constraints:** instead of `padding: 13px` here and `14px` there, you pick from a fixed scale (`p-3`, `p-4`) and a defined color palette. That produces a consistent UI without someone reviewing every pixel."],
          ["**مش inline styles:** الـ inline style مينفعش يعمل hover ولا media query ولا dark mode، ومش مربوط بـ design tokens. Tailwind بيعمل `hover:bg-sky-600` و `md:flex` و `dark:text-white` عادي.", "**Not inline styles:** an inline style cannot express hover, media queries or dark mode and is not bound to design tokens. Tailwind does `hover:bg-sky-600`, `md:flex` and `dark:text-white` naturally."],
        ),
        diagram(`
          flowchart LR
            subgraph Traditional["Traditional CSS over time"]
              A["New feature"] --> B["Write new classes"]
              B --> C["Old classes never deleted"]
              C --> D["CSS grows linearly"]
            end
            subgraph Utility["Utility-first over time"]
              E["New feature"] --> F["Reuse existing utilities"]
              F --> G["Only new utilities are added"]
              G --> H["CSS size plateaus"]
            end
        `, t('حجم الـ CSS مع الوقت: تقليدي مقابل utility-first', 'CSS size over time: traditional vs utility-first')),
        table(
          [t('الطريقة', 'Approach'), 'Hover / media', t('Design tokens', 'Design tokens'), t('Dead CSS', 'Dead CSS'), t('محتاج naming؟', 'Needs naming?')],
          [t('Inline styles', 'Inline styles'), t('لأ', 'No'), t('لأ', 'No'), t('مفيش', 'None'), t('لأ', 'No')],
          [t('BEM / CSS تقليدي', 'BEM / traditional CSS'), t('أيوه', 'Yes'), t('يدوي', 'Manual'), t('بيتراكم', 'Accumulates'), t('أيوه، كتير', 'Yes, a lot')],
          [t('CSS Modules', 'CSS Modules'), t('أيوه', 'Yes'), t('يدوي', 'Manual'), t('أقل (scoped)', 'Less (scoped)'), t('أيوه', 'Yes')],
          [t('CSS-in-JS (runtime)', 'CSS-in-JS (runtime)'), t('أيوه', 'Yes'), t('عن طريق theme object', 'Via theme object'), t('قليل', 'Low'), t('أحياناً', 'Sometimes')],
          ['Tailwind', t('أيوه (variants)', 'Yes (variants)'), t('built-in (`@theme`)', 'Built-in (`@theme`)'), t('مستحيل تقريباً', 'Practically none'), t('لأ', 'No')],
        ),
      ]),
      sec('how-it-works', t('إزاي Tailwind بيشتغل من جوه؟', 'How does Tailwind work internally?'), [
        p(
          "Tailwind مش ملف CSS ضخم فيه كل الـ classes. هو **compiler**: بيقرا ملفات المشروع كـ plain text، يدوّر على أي token شكله class (اسمه *candidate*)، يقارنه بالـ utilities والـ theme اللي يعرفها، ويطلّع CSS للـ classes اللي اتلقت بس. عشان كده الـ CSS النهائي في production غالباً أقل من 10–15KB بعد الـ compression.",
          "Tailwind is not a giant stylesheet containing every class. It is a **compiler**: it reads your project files as plain text, finds every token that looks like a class (a *candidate*), matches it against the utilities and theme it knows, and emits CSS only for classes that were found. That is why production CSS is typically under 10–15KB compressed.",
        ),
        diagram(`
          flowchart LR
            S["Source files: html, tsx, vue, php"] --> SC["Oxide scanner - Rust"]
            SC --> C["Candidates: flex, p-4, md:grid-cols-3"]
            C --> M["Match against utilities, variants and theme"]
            M --> G["Generate CSS rules"]
            G --> L["Lightning CSS: nesting, prefixes, minify"]
            L --> O["Final CSS file"]
        `, t('مراحل الـ build في Tailwind v4', 'Build pipeline in Tailwind v4')),
        code('css', `
          /* input */
          @import "tailwindcss";

          /* جزء من الـ output لو استخدمت p-4 و md:flex بس */
          :root, :host {
            --spacing: 0.25rem;
          }
          .p-4 {
            padding: calc(var(--spacing) * 4);
          }
          @media (width >= 48rem) {
            .md\\:flex {
              display: flex;
            }
          }
        `, {
          title: t('الـ CSS اللي بيطلع فعلاً', 'The CSS that is actually generated'),
          notes: [
            [2, 'سطر واحد بيجيب الـ preflight (reset) والـ theme والـ utilities.', 'One line brings in preflight (the reset), the theme and the utilities.'],
            ['5-7', 'الـ theme بيبقى CSS variables حقيقية تقدر تستخدمها في أي حتة.', 'The theme becomes real CSS variables you can use anywhere.'],
            [9, '`p-4` = 4 × 0.25rem = 1rem. الـ scale كله مبني على متغير واحد `--spacing`.', '`p-4` = 4 × 0.25rem = 1rem. The whole scale is derived from one `--spacing` variable.'],
            ['11-15', 'الـ `md:` variant اتحول لـ media query، والـ `:` اتعمله escape في الـ selector.', 'The `md:` variant became a media query and the `:` was escaped in the selector.'],
          ],
        }),
        version(
          "Tailwind v4 (يناير 2025) اتكتب من الأول: الـ engine اسمه **Oxide** وأجزاء منه مكتوبة بـ Rust، والـ full build بقى أسرع لحد 5 مرات والـ incremental builds أسرع بأكتر من 100 مرة (بتتقاس بالـ microseconds). وبيستخدم **Lightning CSS** جوّاه للـ vendor prefixes والـ nesting، فمش محتاج autoprefixer ولا postcss-import.",
          "Tailwind v4 (January 2025) was rewritten from scratch: the **Oxide** engine has Rust parts, full builds are up to 5x faster and incremental builds over 100x faster (measured in microseconds). It uses **Lightning CSS** internally for vendor prefixes and nesting, so you no longer need autoprefixer or postcss-import.",
        ),
        warn(
          "عشان الـ scanner بيقرا الملفات كـ text، الـ class لازم تكون مكتوبة **كاملة** في الكود. `bg-${color}-500` مش هيشتغل لأن الـ scanner عمره ما شاف `bg-red-500`. هنحل المشكلة دي في [[tailwind-components-frameworks]].",
          "Because the scanner reads files as text, a class must appear **complete** in the source. `bg-${color}-500` will not work because the scanner never sees `bg-red-500`. We solve this in [[tailwind-components-frameworks]].",
        ),
      ]),
      sec('relation-to-css', t('علاقته بالـ CSS اللي اتعلمته', 'How it relates to the CSS you know'), [
        p(
          "Tailwind مش لغة جديدة؛ هو اختصارات لـ CSS. لو مش فاهم الـ box model أو الـ flexbox أو الـ specificity، Tailwind مش هيحلّك المشكلة — هيخبيها بس. الجدول ده بيوضح الـ mapping:",
          "Tailwind is not a new language; it is shorthand for CSS. If you do not understand the box model, flexbox or specificity, Tailwind will not solve that — it will just hide it. This table shows the mapping:",
        ),
        table(
          ['Tailwind', 'CSS', t('موضوع في موديول CSS', 'Topic in the CSS module')],
          ['`mt-4`', '`margin-top: 1rem`', t('الـ box model', 'Box model')],
          ['`flex justify-between`', '`display:flex; justify-content:space-between`', 'Flexbox'],
          ['`grid grid-cols-3`', '`display:grid; grid-template-columns:repeat(3,minmax(0,1fr))`', 'Grid'],
          ['`absolute inset-0`', '`position:absolute; inset:0`', t('الـ positioning', 'Positioning')],
          ['`text-sky-600`', '`color: var(--color-sky-600)`', t('الألوان', 'Colors')],
          ['`md:hidden`', '`@media (width >= 48rem) { display:none }`', t('[[responsive]]', '[[responsive]]')],
          ['`hover:underline`', '`&:hover { text-decoration-line: underline }`', t('الـ pseudo-classes', 'Pseudo-classes')],
        ),
        tip(
          "نزّل extension **Tailwind CSS IntelliSense** في VS Code: لما تعمل hover على أي class بيوريك الـ CSS اللي بتطلعه بالظبط. ده أسرع طريقة تتعلم بيها.",
          "Install the **Tailwind CSS IntelliSense** extension in VS Code: hovering over any class shows the exact CSS it produces. It is the fastest way to learn.",
        ),
      ]),
      sec('critiques', t('الانتقادات وإمتى متستخدموش', 'Criticisms and when to avoid it'), [
        p(
          "Tailwind عليه انتقادات حقيقية لازم تبقى فاهمها عشان تدافع عن قرارك في الـ interview أو في الفريق:",
          "Tailwind has real criticisms you should understand so you can defend your decision in an interview or within your team:",
        ),
        table(
          [t('الانتقاد', 'Criticism'), t('الرد / الحل', 'Response / mitigation')],
          [t('الـ HTML بقى طويل ووحش', 'The HTML becomes long and ugly'), t('بتستخرج components (React/Angular) فالـ classes بتتكتب مرة واحدة. والـ Prettier plugin بيرتّبها.', 'You extract components (React/Angular) so classes are written once, and the Prettier plugin sorts them.')],
          [t('تكرار نفس الـ classes', 'Repeating the same classes'), t('loops و components — مش `@apply` في كل حتة.', 'Loops and components — not `@apply` everywhere.')],
          [t('بيكسر separation of concerns', 'It breaks separation of concerns'), t('في عالم الـ components الـ concern هو الـ component نفسه، مش نوع الملف.', 'In a component world the concern is the component, not the file type.')],
          [t('Learning curve لأسماء الـ classes', 'Learning curve for class names'), t('الأسماء قريبة جداً من الـ CSS، والـ IntelliSense بيكمّلها.', 'Names are close to CSS and IntelliSense autocompletes them.')],
          [t('صعب تعمل style لـ HTML مش بتاعك (CMS / Markdown)', 'Hard to style HTML you do not control (CMS / Markdown)'), t('استخدم `@tailwindcss/typography` (class `prose`).', 'Use `@tailwindcss/typography` (the `prose` class).')],
        ),
        h('إمتى بلاش Tailwind؟', 'When to avoid Tailwind'),
        ul(
          ["مشروع قديم كبير بـ CSS/Sass منظم — نقله كله مكلف ومش هيفيد كتير.", "A large legacy project with organized CSS/Sass — migrating everything is costly with little benefit."],
          ["صفحة static صغيرة جداً — `<style>` بسيط كفاية.", "A tiny static page — a simple `<style>` block is enough."],
          ["فريق مش بيستخدم components ولا template partials — هتلاقي نفس الـ 20 class متكررين في 50 ملف.", "A team without components or template partials — you will end up with the same 20 classes duplicated across 50 files."],
          ["لو الفريق مش فاهم CSS أصلاً — Tailwind هيخبّي الفجوة دي مش هيسدها.", "If the team does not understand CSS — Tailwind hides that gap rather than filling it."],
        ),
        mistake(
          "إنك تتعلم Tailwind قبل CSS. هتحفظ `flex items-center` من غير ما تفهم ليه العنصر مش بيتوسّط لما الـ parent مالوش height. ارجع لـ [[css]] الأول.",
          "Learning Tailwind before CSS. You will memorize `flex items-center` without understanding why an element is not centered when its parent has no height. Go back to [[css]] first.",
        ),
        mistake(
          "إنك تحاول تحوّل كل مكان فيه classes متكررة لـ `@apply` عشان \"الـ HTML يبقى نضيف\". كده رجعت للـ CSS التقليدي بكل مشاكله (naming و dead CSS) ومعاه build step زيادة.",
          "Trying to turn every repeated class list into `@apply` so \"the HTML stays clean\". You are back to traditional CSS with all its problems (naming, dead CSS) plus an extra build step.",
        ),
        best(
          "اعتبر الـ component (React/Angular/Blade partial) هو وحدة إعادة الاستخدام، مش الـ CSS class. اكتب الـ utilities جوه الـ component مرة واحدة واستخدم الـ component في كل حتة.",
          "Treat the component (React/Angular/Blade partial) as the unit of reuse, not the CSS class. Write the utilities once inside the component and reuse the component everywhere.",
        ),
        best(
          "ركّب `prettier-plugin-tailwindcss` من أول يوم: بيرتّب الـ classes بترتيب ثابت فالـ diffs في الـ code review بتبقى أنضف.",
          "Install `prettier-plugin-tailwindcss` from day one: it sorts classes into a canonical order so code-review diffs stay clean.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('ليه حجم الـ CSS في Tailwind بيوصل لسقف مع كبر المشروع؟', 'Why does Tailwind CSS size plateau as a project grows?'),
        options: [
          t('لأن Tailwind بيعمل compression أقوى من أي أداة تانية', 'Because Tailwind compresses better than any other tool'),
          t('لأن كل utility بتتولّد مرة واحدة مهما اتكررت، والـ features الجديدة غالباً بتعيد استخدام utilities موجودة', 'Because each utility is generated once however often it is used, and new features mostly reuse existing utilities'),
          t('لأنه بيمسح الـ CSS القديم كل شهر', 'Because it deletes old CSS every month'),
          t('لأنه بيستخدم inline styles', 'Because it uses inline styles'),
        ],
        answer: 1,
        explanation: t('`p-4` بتتكتب rule واحدة سواء استخدمتها مرة أو ألف مرة، فالـ CSS بيكبر بس لما تستخدم utility جديدة خالص.', '`p-4` is one rule whether used once or a thousand times, so CSS only grows when a brand-new utility appears.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه الحاجة اللي الـ inline styles متقدرش تعملها و Tailwind يقدر؟', 'What can Tailwind do that inline styles cannot?'),
        options: [
          t('تغيير اللون', 'Change the color'),
          t('تحديد الـ padding', 'Set padding'),
          t('`hover:` و media queries و dark mode', '`hover:`, media queries and dark mode'),
          t('تحديد الـ font-size', 'Set font-size'),
        ],
        answer: 2,
        explanation: t('الـ `style` attribute مينفعش يحتوي pseudo-classes ولا at-rules، لكن Tailwind بيولّد CSS rules حقيقية فيها selectors و media queries.', 'The `style` attribute cannot contain pseudo-classes or at-rules, whereas Tailwind generates real CSS rules with selectors and media queries.'),
        difficulty: 'beginner',
      },
      {
        q: t('ليه `bg-${color}-500` مش بيشتغل؟', 'Why does `bg-${color}-500` not work?'),
        options: [
          t('الـ scanner بيقرا الكود كـ text ومش بينفّذ JavaScript، فعمره ما بيشوف الـ class الكاملة', 'The scanner reads source as text and never runs JavaScript, so it never sees the full class name'),
          t('لأن Tailwind مش بيدعم template literals في React', 'Because Tailwind does not support template literals in React'),
          t('لأن اللون لازم يتكتب بالـ hex', 'Because the color must be written as hex'),
          t('بيشتغل عادي', 'It works fine'),
        ],
        answer: 0,
        explanation: t('Tailwind بيدوّر على tokens كاملة زي `bg-red-500` في الملفات. الـ string المتركبة في الـ runtime مش موجودة في الملف، فمفيش CSS بيتولد ليها.', 'Tailwind looks for complete tokens like `bg-red-500` in files. A string assembled at runtime is not in the file, so no CSS is generated for it.'),
        difficulty: 'intermediate',
      },
      {
        q: t('`p-4` في Tailwind v4 بتتحول لإيه؟', 'What does `p-4` compile to in Tailwind v4?'),
        options: [
          t('`padding: 4px`', '`padding: 4px`'),
          t('`padding: 4rem`', '`padding: 4rem`'),
          t('`padding: 16%`', '`padding: 16%`'),
          t('`padding: calc(var(--spacing) * 4)` يعني 1rem', '`padding: calc(var(--spacing) * 4)`, i.e. 1rem'),
        ],
        answer: 3,
        explanation: t('الـ `--spacing` الافتراضي 0.25rem، فـ 4 × 0.25 = 1rem (16px).', 'The default `--spacing` is 0.25rem, so 4 × 0.25 = 1rem (16px).'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('حوّل component من CSS تقليدي لـ Tailwind', 'Convert a component from traditional CSS to Tailwind'),
        difficulty: 'beginner',
        requirements: [
          t('عندك alert: `display:flex; gap:0.75rem; padding:1rem; border-radius:0.5rem; background:#fef2f2; color:#991b1b; border:1px solid #fecaca`.', 'You have an alert: `display:flex; gap:0.75rem; padding:1rem; border-radius:0.5rem; background:#fef2f2; color:#991b1b; border:1px solid #fecaca`.'),
          t('اكتبه بـ utilities بس من غير أي CSS.', 'Rewrite it using utilities only, with no custom CSS.'),
          t('ضيف title بـ font-semibold ورسالة بحجم text-sm.', 'Add a semibold title and a text-sm message.'),
        ],
        hints: [
          t('الألوان دي قريبة من `red-50` و `red-800` و `red-200` في الـ palette.', 'These colors are close to `red-50`, `red-800` and `red-200` in the palette.'),
          t('`gap-3` = 0.75rem و `rounded-lg` = 0.5rem.', '`gap-3` = 0.75rem and `rounded-lg` = 0.5rem.'),
        ],
        expected: t('Alert أحمر فاتح بـ border وأيقونة ونص، من غير أي `<style>`.', 'A light-red bordered alert with an icon and text and no `<style>` block.'),
        solution: {
          lang: 'html',
          code: `<div role="alert" class="flex gap-3 p-4 rounded-lg bg-red-50 text-red-800 border border-red-200">
  <span aria-hidden="true">⚠</span>
  <div>
    <p class="font-semibold">Payment failed</p>
    <p class="text-sm">Your card was declined. Try another card.</p>
  </div>
</div>`,
        },
        explanation: t(
          'كل property في الـ CSS الأصلي ليها utility مقابلة. لاحظ إننا مخترعناش ولا اسم، وإن `role="alert"` مهم للـ screen readers — Tailwind مش بيلغي الـ semantics.',
          'Every original CSS property has a matching utility. Notice that we invented no names, and that `role="alert"` matters for screen readers — Tailwind does not replace semantics.',
        ),
      },
    ],
    interview: [
      {
        q: t('Tailwind مجرد inline styles بأسماء أقصر. إيه رأيك؟', 'Tailwind is just inline styles with shorter names. Do you agree?'),
        a: t(
          'لأ. الـ inline styles مالهاش states (`hover`, `focus`)، ولا media/container queries، ولا dark mode، ومش مربوطة بـ design system — أي قيمة مسموحة. Tailwind بيولّد CSS rules حقيقية بـ specificity منخفضة وثابتة، مربوطة بـ theme (`--spacing`, `--color-*`)، وبيدعم variants. كمان الـ CSS بيتعمل cache كملف واحد صغير بدل ما يتكرر في كل element. التشابه الوحيد هو الـ co-location، وده ميزة مقصودة.',
          'No. Inline styles have no states (`hover`, `focus`), no media/container queries, no dark mode and are not tied to a design system — any value goes. Tailwind generates real CSS rules with low, uniform specificity, bound to a theme (`--spacing`, `--color-*`), with full variant support. The CSS is also cached as one small file instead of being repeated on every element. The only similarity is co-location, which is intentional.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [
          t('إمتى ممكن inline style يبقى الاختيار الصح حتى في مشروع Tailwind؟', 'When might an inline style still be the right choice in a Tailwind project?'),
          t('إزاي Tailwind بيضمن إن الـ CSS في production صغير؟', 'How does Tailwind keep production CSS small?'),
        ],
        mistakes: [
          t('إنك تقول إن Tailwind بيشيل الحاجة لفهم CSS.', 'Claiming Tailwind removes the need to understand CSS.'),
        ],
      },
      {
        q: t('فريقك عنده ملف CSS حجمه 400KB ومحدش بيمسح منه حاجة. إزاي Tailwind ممكن يحل ده، وإيه المخاطر في النقل؟', 'Your team has a 400KB CSS file nobody dares to prune. How could Tailwind help, and what are the migration risks?'),
        a: t(
          'Tailwind بيحل مشكلة الـ dead CSS لأن الـ CSS بيتولّد من الـ markup: لو الـ component اتمسح الـ CSS بتاعه بيختفي. المخاطر: الـ preflight (reset) ممكن يغيّر شكل الصفحات القديمة، وتعارض الـ specificity بين الـ CSS القديم والـ utilities، والوقت. الحل العملي: تبني الـ features الجديدة بـ Tailwind، وتعمل migration تدريجي لكل component لوحده، وتستخدم `prefix` (زي `tw:`) أو cascade layers عشان تمنع التعارض لحد ما القديم يخلص.',
          'Tailwind fixes dead CSS because CSS is generated from markup: delete a component and its CSS disappears. Risks: preflight (the reset) can alter legacy pages, specificity conflicts between old CSS and utilities, and time. The pragmatic plan: build new features with Tailwind, migrate component by component, and use a `prefix` (such as `tw:`) or cascade layers to avoid clashes until the legacy CSS is gone.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إزاي تقيس الـ CSS غير المستخدم في المشروع القديم؟', 'How would you measure unused CSS in the legacy project?')],
        mistakes: [t('إنك تقترح rewrite كامل مرة واحدة.', 'Proposing a full big-bang rewrite.')],
      },
    ],
    related: ['css', 'responsive', 'tailwind-setup', 'tailwind-core-utilities', 'fe-arch'],
    realWorld: [
      t('الـ landing pages والـ dashboards في الـ startups: سرعة بناء UI متسق من غير design system كامل.', 'Startup landing pages and dashboards: building a consistent UI quickly without a full design system.'),
      t('مكتبات زي shadcn/ui و Headless UI و Catalyst مبنية على Tailwind، فالـ components بتتنسخ في مشروعك وتتعدل بالـ classes.', 'Libraries such as shadcn/ui, Headless UI and Catalyst are built on Tailwind, so components are copied into your project and adjusted via classes.'),
      t('الـ design systems الكبيرة بتستخدم `@theme` كمصدر واحد للـ tokens (ألوان، spacing، fonts).', 'Large design systems use `@theme` as the single source of tokens (colors, spacing, fonts).'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 2. Setup
  {
    id: 'tailwind-setup',
    title: t('تثبيت Tailwind v4 والفرق عن v3', 'Installing Tailwind v4 and Differences from v3'),
    summary: t(
      'إزاي تركّب Tailwind v4 بالـ Vite plugin أو PostCSS أو الـ CLI، إزاي الـ automatic content detection و `@source` بيشتغلوا، وإيه اللي اتغير عن v3 وإزاي تعمل upgrade.',
      'How to install Tailwind v4 with the Vite plugin, PostCSS or the CLI, how automatic content detection and `@source` work, what changed from v3 and how to upgrade.',
    ),
    difficulty: 'beginner',
    minutes: 20,
    prerequisites: ['tailwind-intro', 'js-basics'],
    objectives: [
      t('تركّب Tailwind v4 في مشروع Vite بـ `@tailwindcss/vite` و `@import "tailwindcss"`', 'Install Tailwind v4 in a Vite project with `@tailwindcss/vite` and `@import "tailwindcss"`'),
      t('تستخدم `@tailwindcss/postcss` أو `@tailwindcss/cli` لما Vite مش متاح', 'Use `@tailwindcss/postcss` or `@tailwindcss/cli` when Vite is not available'),
      t('تفهم الـ automatic content detection وتتحكم فيه بـ `@source`', 'Understand automatic content detection and control it with `@source`'),
      t('تقرا مشروع v3 (tailwind.config.js و `@tailwind` directives) وتعمل upgrade لـ v4', 'Read a v3 project (tailwind.config.js and `@tailwind` directives) and upgrade it to v4'),
      t('تعرف الـ utilities اللي اتغيّر اسمها أو سلوكها في v4', 'Know which utilities were renamed or changed behavior in v4'),
    ],
    sections: [
      sec('install-options', t('طرق التثبيت المتاحة', 'Installation options'), [
        p(
          "Tailwind v4 بيتوزّع كذا package حسب الـ build tool بتاعك. الـ core واحد (`tailwindcss`) والفرق بس في الـ integration:",
          "Tailwind v4 ships several packages depending on your build tool. The core (`tailwindcss`) is the same; only the integration differs:",
        ),
        table(
          [t('الطريقة', 'Method'), 'Package', t('تستخدمها إمتى', 'Use it when')],
          [t('Vite plugin', 'Vite plugin'), '`@tailwindcss/vite`', t('React/Vue/Svelte بـ Vite، Laravel بـ Vite، Astro — أسرع اختيار', 'React/Vue/Svelte with Vite, Laravel with Vite, Astro — the fastest option')],
          [t('PostCSS plugin', 'PostCSS plugin'), '`@tailwindcss/postcss`', t('Next.js، Angular، webpack، أي حاجة فيها PostCSS', 'Next.js, Angular, webpack, anything that runs PostCSS')],
          ['CLI', '`@tailwindcss/cli`', t('مشروع من غير bundler: PHP عادي، static HTML', 'Projects without a bundler: plain PHP, static HTML')],
          [t('Browser build (CDN)', 'Browser build (CDN)'), '`@tailwindcss/browser`', t('prototypes و playgrounds بس — مش production', 'Prototypes and playgrounds only — never production')],
        ),
        diagram(`
          flowchart TD
            Q{"Which build tool?"} -->|Vite| V["@tailwindcss/vite"]
            Q -->|"Next.js / Angular / webpack"| P["@tailwindcss/postcss"]
            Q -->|"No bundler"| C["@tailwindcss/cli"]
            Q -->|"Quick prototype"| B["@tailwindcss/browser via CDN"]
            V --> CSS["app.css: @import tailwindcss"]
            P --> CSS
            C --> CSS
        `, t('اختار الـ integration المناسب', 'Pick the right integration')),
      ]),
      sec('vite', t('التثبيت مع Vite (الطريقة الموصى بيها)', 'Installing with Vite (recommended)'), [
        code('bash', `
          npm create vite@latest my-app -- --template react-ts
          cd my-app
          npm i tailwindcss @tailwindcss/vite
        `, {
          notes: [[3, 'اتنين packages بس: الـ core والـ Vite plugin. مفيش postcss ولا autoprefixer.', 'Only two packages: the core and the Vite plugin. No postcss or autoprefixer.']],
        }),
        code('typescript', `
          // vite.config.ts
          import { defineConfig } from 'vite';
          import react from '@vitejs/plugin-react';
          import tailwindcss from '@tailwindcss/vite';

          export default defineConfig({
            plugins: [react(), tailwindcss()],
          });
        `, {
          notes: [
            [4, 'الـ plugin بيستخدم الـ module graph بتاع Vite نفسه، فبيعرف الملفات المتغيرة بسرعة.', 'The plugin uses Vite\'s own module graph, so it learns about changed files instantly.'],
            [7, 'ترتيب الـ plugins مش فارق هنا.', 'Plugin order does not matter here.'],
          ],
        }),
        code('css', `
          /* src/index.css */
          @import "tailwindcss";
        `, {
          notes: [[2, 'ده كل اللي محتاجه. بيجيب الـ theme والـ preflight والـ utilities في cascade layers: `theme`, `base`, `components`, `utilities`.', 'That is all you need. It loads the theme, preflight and utilities into the cascade layers `theme`, `base`, `components` and `utilities`.']],
        }),
        code('tsx', `
          // src/main.tsx
          import './index.css';

          // src/App.tsx
          export default function App() {
            return (
              <h1 className="text-3xl font-bold text-sky-600 underline">
                Hello Tailwind v4
              </h1>
            );
          }
        `, {
          notes: [
            [2, 'لازم تعمل import للـ CSS في الـ entry عشان Vite يحطه في الصفحة.', 'Import the CSS in the entry point so Vite injects it into the page.'],
            [7, 'في React الـ attribute اسمه `className` مش `class`.', 'In React the attribute is `className`, not `class`.'],
          ],
          output: 'A large, bold, underlined sky-blue heading.',
        }),
        version(
          "Tailwind v4.0 محتاج متصفحات حديثة: Safari 16.4+ و Chrome 111+ و Firefox 128+، لأنه بيعتمد على `@property` و `color-mix()` و cascade layers. لو لازم تدعم متصفحات أقدم، فضل على v3.4.",
          "Tailwind v4.0 targets modern browsers: Safari 16.4+, Chrome 111+ and Firefox 128+, because it relies on `@property`, `color-mix()` and cascade layers. If you must support older browsers, stay on v3.4.",
        ),
      ]),
      sec('content-detection', t('الـ automatic content detection و `@source`', 'Automatic content detection and `@source`'), [
        p(
          "في v3 كنت لازم تكتب `content: ['./src/**/*.{html,tsx}']` وإلا مفيش CSS بيطلع. في v4 الموضوع automatic: Tailwind بيبدأ من الـ working directory ويعمل scan لكل الملفات **ماعدا** اللي في `.gitignore`، والـ binary files (صور، فيديو، zip)، وملفات الـ CSS، والـ lock files. يعني `node_modules` و `dist` متجاهلين أوتوماتيك.",
          "In v3 you had to write `content: ['./src/**/*.{html,tsx}']` or no CSS was generated. In v4 it is automatic: Tailwind starts from the working directory and scans every file **except** those in `.gitignore`, binary files (images, video, zip), CSS files and lock files. So `node_modules` and `dist` are ignored automatically.",
        ),
        code('css', `
          @import "tailwindcss";

          /* ضيف مكتبة UI في node_modules بتستخدم Tailwind classes */
          @source "../node_modules/@acme/ui/dist";

          /* استبعد مجلد قديم */
          @source not "./legacy";

          /* safelist: ولّد الـ classes دي حتى لو مش موجودة في الكود (v4.1+) */
          @source inline("bg-red-500 bg-green-500 bg-amber-500");
        `, {
          notes: [
            [4, 'الـ paths نسبية لملف الـ CSS نفسه. مفيدة للـ packages في `node_modules` اللي متجاهلة بالـ default.', 'Paths are relative to the CSS file itself. Useful for packages in `node_modules`, which are ignored by default.'],
            [7, '`@source not` بتمنع الـ scan لمجلد معين — بتسرّع الـ build وبتمنع classes مش مقصودة.', '`@source not` excludes a directory from scanning — speeds up the build and avoids accidental classes.'],
            [10, 'بديل الـ `safelist` القديم: مفيد للـ classes اللي جاية من الـ database أو CMS.', 'Replacement for the old `safelist`: useful for classes that come from a database or CMS.'],
          ],
        }),
        code('css', `
          /* في monorepo: خلي نقطة البداية مجلد معيّن */
          @import "tailwindcss" source("../src");

          /* أو اقفل الـ detection خالص وحدد كل حاجة بإيدك */
          @import "tailwindcss" source(none);
          @source "../admin";
          @source "../shared";
        `, {
          notes: [
            [2, '`source()` بيغيّر الـ base path بتاع الـ scan.', '`source()` changes the base path for scanning.'],
            [5, '`source(none)` بيقفل الـ automatic detection — مفيد لو عندك أكتر من CSS entry لأكتر من app.', '`source(none)` disables automatic detection — handy when several CSS entries serve different apps.'],
          ],
        }),
        warn(
          "الـ scanner مش بيفهم JavaScript. `text-${size}` أو `'bg-' + color` مش هيتولدوا. اكتب الـ class كاملة في الكود (مثلاً في object map).",
          "The scanner does not understand JavaScript. `text-${size}` or `'bg-' + color` will not be generated. Write complete class names in source (for example in an object map).",
        ),
      ]),
      sec('postcss-cli', t('PostCSS والـ CLI', 'PostCSS and the CLI'), [
        code('bash', `
          npm i tailwindcss @tailwindcss/postcss postcss
        `),
        code('javascript', `
          // postcss.config.mjs
          export default {
            plugins: {
              '@tailwindcss/postcss': {},
            },
          };
        `, {
          notes: [[4, 'في v4 الـ plugin بقى package منفصل؛ `tailwindcss` نفسه مبقاش PostCSS plugin. ومفيش داعي لـ `autoprefixer`.', 'In v4 the plugin is a separate package; `tailwindcss` itself is no longer a PostCSS plugin. `autoprefixer` is not needed.']],
        }),
        code('bash', `
          npm i tailwindcss @tailwindcss/cli
          npx @tailwindcss/cli -i ./src/input.css -o ./public/app.css --watch

          # build للـ production
          npx @tailwindcss/cli -i ./src/input.css -o ./public/app.css --minify
        `, {
          notes: [
            [2, '`--watch` بيعيد الـ build لما أي ملف يتغير — مناسب لـ PHP أو HTML عادي.', '`--watch` rebuilds when any file changes — suitable for plain PHP or HTML.'],
            [5, '`--minify` بيصغّر الملف للـ production.', '`--minify` shrinks the file for production.'],
          ],
        }),
        tip(
          "في الـ playgrounds اللي في الكورس ده بنستخدم `@tailwindcss/browser@4` من CDN — بيعمل compile في المتصفح نفسه. ممتاز للتجربة، بس تقيل وبطيء للـ production.",
          "The playgrounds in this course use `@tailwindcss/browser@4` from a CDN — it compiles in the browser itself. Great for experimenting, but heavy and slow for production.",
        ),
        playground({
          title: t('CDN + `@theme` جوه `text/tailwindcss`', 'CDN + `@theme` inside `text/tailwindcss`'),
          html: `
            ${CDN}
            <style type="text/tailwindcss">
              @theme {
                --color-brand-500: oklch(0.62 0.19 260);
                --font-display: "Georgia", serif;
              }
            </style>
            <main class="p-10 space-y-4">
              <h1 class="font-display text-4xl text-brand-500">Custom theme works</h1>
              <button class="rounded-lg bg-brand-500 px-4 py-2 text-white hover:opacity-90">Brand button</button>
            </main>
          `,
        }),
      ]),
      sec('v3-legacy', t('شكل مشروع v3 (legacy)', 'What a v3 project looks like (legacy)'), [
        p(
          "هتقابل مشاريع v3 كتير في الشغل، فلازم تقراها. v3 كان معتمد على JavaScript config و PostCSS:",
          "You will meet many v3 projects at work, so you must be able to read them. v3 relied on a JavaScript config and PostCSS:",
        ),
        code('bash', `
          # v3 (legacy)
          npm i -D tailwindcss@3 postcss autoprefixer
          npx tailwindcss init -p
        `, {
          notes: [[3, '`init -p` كان بيعمل `tailwind.config.js` و `postcss.config.js`.', '`init -p` created `tailwind.config.js` and `postcss.config.js`.']],
        }),
        code('javascript', `
          // tailwind.config.js (v3)
          /** @type {import('tailwindcss').Config} */
          module.exports = {
            content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
            darkMode: 'class',
            theme: {
              extend: {
                colors: { brand: '#4f46e5' },
              },
            },
            plugins: [require('@tailwindcss/forms')],
          };
        `, {
          notes: [
            [4, 'الـ `content` array كان إجباري — لو نسيت path، الـ classes بتاعته مش بتطلع.', 'The `content` array was mandatory — forget a path and its classes are never generated.'],
            [5, 'الـ dark mode بالـ class كان option في الـ config.', 'Class-based dark mode was a config option.'],
            ['7-9', '`extend` بيضيف على الـ theme الافتراضي بدل ما يستبدله.', '`extend` adds to the default theme instead of replacing it.'],
          ],
        }),
        code('css', `
          /* v3 entry CSS */
          @tailwind base;
          @tailwind components;
          @tailwind utilities;
        `, {
          notes: [[2, 'التلات directives دول اتشالوا في v4 واتبدّلوا بـ `@import "tailwindcss";`.', 'These three directives were removed in v4 and replaced by `@import "tailwindcss";`.']],
        }),
        table(
          [t('الموضوع', 'Topic'), 'v3', 'v4'],
          [t('الـ entry', 'Entry'), '`@tailwind base/components/utilities`', '`@import "tailwindcss"`'],
          [t('الـ config', 'Config'), '`tailwind.config.js`', t('CSS-first بـ `@theme` (و `@config` للقديم)', 'CSS-first `@theme` (plus `@config` for legacy)')],
          [t('الـ content', 'Content'), t('`content` array إجباري', 'Mandatory `content` array'), t('automatic + `@source`', 'Automatic + `@source`')],
          ['PostCSS', t('`tailwindcss` + `autoprefixer`', '`tailwindcss` + `autoprefixer`'), t('`@tailwindcss/postcss` بس، أو Vite plugin', 'Just `@tailwindcss/postcss`, or the Vite plugin')],
          [t('الـ theme values', 'Theme values'), t('JS بس (`theme()`)', 'JS only (`theme()`)'), t('CSS variables حقيقية', 'Real CSS variables')],
          [t('الألوان', 'Colors'), 'RGB/hex', 'oklch'],
          [t('الـ plugins', 'Plugins'), "`plugins: [require(...)]`", '`@plugin "..."`'],
          [t('الـ prefix', 'Prefix'), '`tw-flex`', '`tw:flex`'],
          [t('الـ important', 'Important'), '`!font-bold`', t('`font-bold!` (القديم لسه شغال)', '`font-bold!` (old form still accepted)')],
        ),
      ]),
      sec('upgrade', t('الـ upgrade من v3 لـ v4', 'Upgrading from v3 to v4'), [
        code('bash', `
          # على branch جديد ونضيف
          git switch -c tailwind-v4
          npx @tailwindcss/upgrade
          git diff --stat
        `, {
          notes: [
            [3, 'الأداة الرسمية: بتحدّث الـ dependencies، وبتحوّل الـ config لـ `@theme` لما تقدر، وبتعمل rename للـ classes في الـ templates. محتاجة Node.js 20+.', 'The official tool: updates dependencies, migrates the config to `@theme` where possible and renames classes in your templates. Requires Node.js 20+.'],
            [4, 'راجع الـ diff كله وجرّب الصفحات بصرياً — الأداة مش بتغطي كل حالة.', 'Review the whole diff and check pages visually — the tool does not cover every case.'],
          ],
        }),
        h('الـ utilities اللي اتغير اسمها', 'Renamed utilities'),
        p(
          "أخطر حاجة إن الـ scale اتزحزح: الاسم القديم لسه موجود بس بيدّي قيمة مختلفة، فالـ UI هيتغير بهدوء من غير أي error.",
          "The dangerous part is that the scale shifted: the old name still exists but yields a different value, so the UI changes silently with no error.",
        ),
        table(
          ['v3', 'v4', t('ملاحظة', 'Note')],
          ['`shadow-sm`', '`shadow-xs`', t('الـ scale اتزحزح درجة', 'The scale shifted by one step')],
          ['`shadow`', '`shadow-sm`', t('نفس الشكل القديم', 'Same look as before')],
          ['`rounded-sm`', '`rounded-xs`', t('نفس الفكرة', 'Same idea')],
          ['`rounded`', '`rounded-sm`', t('`rounded` لوحدها بقت اسم مختلف القيمة', 'Bare `rounded` now maps to a different value')],
          ['`blur-sm` / `blur`', '`blur-xs` / `blur-sm`', t('نفس الزحزحة', 'Same shift')],
          ['`outline-none`', '`outline-hidden`', t('`outline-none` بقت فعلاً `outline-style: none`', '`outline-none` now really sets `outline-style: none`')],
          ['`ring`', '`ring-3`', t('الـ ring الافتراضي بقى 1px بدل 3px', 'The default ring is now 1px instead of 3px')],
          ['`bg-opacity-50`', '`bg-black/50`', t('الـ `*-opacity-*` اتشالت لصالح الـ opacity modifier', '`*-opacity-*` removed in favor of the opacity modifier')],
          ['`flex-shrink-0` / `flex-grow`', '`shrink-0` / `grow`', t('الأسماء القديمة اتشالت', 'Old aliases removed')],
          ['`bg-gradient-to-r`', '`bg-linear-to-r`', t('عشان يبقى فيه `bg-radial` و `bg-conic`', 'To make room for `bg-radial` and `bg-conic`')],
        ),
        h('تغييرات في السلوك', 'Behavior changes'),
        ul(
          ["**لون الـ border الافتراضي** بقى `currentColor` بدل `gray-200`. `border` لوحدها هتطلع بلون النص — اكتب `border-gray-200` صراحة.", "**Default border color** is now `currentColor` instead of `gray-200`. A bare `border` takes the text color — write `border-gray-200` explicitly."],
          ["**الـ ring**: `ring` بقى 1px و `currentColor` بدل 3px أزرق (`blue-500`).", "**Ring**: `ring` is now 1px and `currentColor` instead of 3px `blue-500`."],
          ["**`hover:`** بقى يشتغل بس جوه `@media (hover: hover)`، فمش هيعلّق على الموبايل بعد الـ tap.", "**`hover:`** now applies only inside `@media (hover: hover)`, so it no longer sticks on mobile after a tap."],
          ["**ترتيب الـ variants** بقى من الشمال لليمين زي الـ CSS: `*:first:pt-0` بدل `first:*:pt-0` في v3.", "**Variant stacking order** is now left-to-right like CSS: `*:first:pt-0` instead of v3's `first:*:pt-0`."],
          ["**الـ buttons** بقت `cursor: default` (زي المتصفح) بدل `pointer`.", "**Buttons** now use `cursor: default` (the browser default) instead of `pointer`."],
          ["**الـ placeholder** بقى لون النص بـ 50% opacity بدل `gray-400`.", "**Placeholders** now use the current text color at 50% opacity instead of `gray-400`."],
          ["**CSS variables في arbitrary values**: `bg-[--brand]` بقت `bg-(--brand)`.", "**CSS variables in arbitrary values**: `bg-[--brand]` became `bg-(--brand)`."],
        ),
        code('css', `
          @import "tailwindcss";

          /* رجّع سلوك v3 للـ border والـ buttons لحد ما تراجع الـ UI */
          @layer base {
            *, ::after, ::before, ::backdrop, ::file-selector-button {
              border-color: var(--color-gray-200, currentColor);
            }
            button:not(:disabled), [role="button"]:not(:disabled) {
              cursor: pointer;
            }
          }
        `, {
          title: t('compatibility layer مؤقت', 'Temporary compatibility layer'),
          notes: [
            [4, 'بنحطها في `@layer base` عشان أي utility (`border-red-500`) تكسبها.', 'Placed in `@layer base` so any utility (`border-red-500`) still wins.'],
            ['5-7', 'نفس الـ snippet اللي في الـ upgrade guide الرسمي.', 'The same snippet the official upgrade guide recommends.'],
          ],
        }),
        mistake(
          "إنك تعمل upgrade وتشوف إن مفيش build errors وتعمل merge. أغلب تغييرات v4 بصرية (shadow و rounded و ring و border) ومش بتطلع errors. لازم visual review أو screenshot tests.",
          "Upgrading, seeing no build errors and merging. Most v4 changes are visual (shadow, rounded, ring, border) and produce no errors. You need a visual review or screenshot tests.",
        ),
        mistake(
          "إنك تركّب `tailwindcss` كـ PostCSS plugin في v4 (`plugins: { tailwindcss: {} }`). هيطلع error إن الـ PostCSS plugin اتنقل لـ `@tailwindcss/postcss`.",
          "Registering `tailwindcss` as a PostCSS plugin in v4 (`plugins: { tailwindcss: {} }`). It errors because the PostCSS plugin moved to `@tailwindcss/postcss`.",
        ),
        best(
          "في مشروع Vite استخدم `@tailwindcss/vite` مش PostCSS — أسرع وأبسط. وفي أي مشروع: ملف CSS entry واحد فيه `@import \"tailwindcss\"` والـ `@theme` بتاعك.",
          "In a Vite project use `@tailwindcss/vite`, not PostCSS — it is faster and simpler. In any project keep one CSS entry containing `@import \"tailwindcss\"` and your `@theme`.",
        ),
        best(
          "ركّب VS Code extension **Tailwind CSS IntelliSense** و `prettier-plugin-tailwindcss` — الاتنين بيدعموا v4 وبيقروا الـ `@theme` بتاعك.",
          "Install the **Tailwind CSS IntelliSense** VS Code extension and `prettier-plugin-tailwindcss` — both support v4 and read your `@theme`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه السطر اللي بيحل محل `@tailwind base; @tailwind components; @tailwind utilities;` في v4؟', 'Which line replaces `@tailwind base; @tailwind components; @tailwind utilities;` in v4?'),
        options: [
          t('`@use "tailwindcss";`', '`@use "tailwindcss";`'),
          t('`@tailwind all;`', '`@tailwind all;`'),
          t('`@import "tailwindcss";`', '`@import "tailwindcss";`'),
          t('مش محتاج أي سطر', 'No line is needed'),
        ],
        answer: 2,
        explanation: t('v4 بيستخدم `@import` عادي من CSS، والـ import ده بيجيب الـ theme والـ preflight والـ utilities.', 'v4 uses a standard CSS `@import`, which brings in the theme, preflight and utilities.'),
        difficulty: 'beginner',
      },
      {
        q: t('عندك design system package في `node_modules/@acme/ui` بيستخدم Tailwind classes ومش بتطلع. الحل؟', 'Your design-system package in `node_modules/@acme/ui` uses Tailwind classes that are not generated. The fix?'),
        options: [
          t('`@source "../node_modules/@acme/ui";` في ملف الـ CSS', '`@source "../node_modules/@acme/ui";` in the CSS file'),
          t('تمسح `.gitignore`', 'Delete `.gitignore`'),
          t('تضيف `content` array في `package.json`', 'Add a `content` array to `package.json`'),
          t('تنسخ الـ package لـ `src`', 'Copy the package into `src`'),
        ],
        answer: 0,
        explanation: t('`node_modules` متجاهلة لأنها في `.gitignore`؛ `@source` بيضيف path صراحةً للـ scan.', '`node_modules` is ignored because it is gitignored; `@source` explicitly adds a path to the scan.'),
        difficulty: 'intermediate',
      },
      {
        q: t('بعد الـ upgrade لـ v4 الـ cards بقى ظلها أكبر من الأول. ليه؟', 'After upgrading to v4 your cards have bigger shadows than before. Why?'),
        options: [
          t('bug في Lightning CSS', 'A Lightning CSS bug'),
          t('الـ shadow scale اتزحزح: `shadow-sm` القديم بقى `shadow-xs`، فـ `shadow-sm` دلوقتي أكبر', 'The shadow scale shifted: old `shadow-sm` is now `shadow-xs`, so `shadow-sm` is now larger'),
          t('الـ oklch colors بتخلي الظل أغمق', 'oklch colors make shadows darker'),
          t('الـ preflight اتغير', 'Preflight changed'),
        ],
        answer: 1,
        explanation: t('الأداة `npx @tailwindcss/upgrade` بتعمل الـ rename ده أوتوماتيك، بس لو عملت upgrade يدوي لازم تعمله بنفسك.', 'The `npx @tailwindcss/upgrade` tool performs this rename automatically; a manual upgrade must do it by hand.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في v4 كتبت `<div class="border p-4">` والـ border طلع أسود. ليه؟', 'In v4 you wrote `<div class="border p-4">` and the border is black. Why?'),
        options: [
          t('لون الـ border الافتراضي بقى `currentColor`', 'The default border color is now `currentColor`'),
          t('`border` محتاجة `border-solid`', '`border` requires `border-solid`'),
          t('الـ preflight اتقفل', 'Preflight is disabled'),
          t('ده bug', 'It is a bug'),
        ],
        answer: 0,
        explanation: t('v3 كان بيحط `gray-200` افتراضي؛ v4 بيستخدم `currentColor` زي المتصفح. حدد اللون صراحةً: `border-gray-200`.', 'v3 defaulted to `gray-200`; v4 uses `currentColor` like browsers do. Set the color explicitly: `border-gray-200`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('حوّل إعدادات v3 لـ v4 يدوياً', 'Manually convert a v3 setup to v4'),
        difficulty: 'intermediate',
        requirements: [
          t('عندك `tailwind.config.js` فيه `content`، و `colors.brand = "#4f46e5"`، و `fontFamily.display = ["Inter", "sans-serif"]`.', 'You have a `tailwind.config.js` with `content`, `colors.brand = "#4f46e5"` and `fontFamily.display = ["Inter", "sans-serif"]`.'),
          t('وعندك `app.css` فيه التلات `@tailwind` directives.', 'And an `app.css` with the three `@tailwind` directives.'),
          t('اكتب `app.css` بتاع v4 من غير JS config، ومع استبعاد مجلد `src/legacy` من الـ scan.', 'Write the v4 `app.css` with no JS config, excluding `src/legacy` from scanning.'),
        ],
        hints: [
          t('الألوان تحت namespace `--color-*` والـ fonts تحت `--font-*`.', 'Colors live under the `--color-*` namespace and fonts under `--font-*`.'),
          t('الـ content array مش محتاجه — بس الـ exclusion محتاج `@source not`.', 'You do not need the content array — but the exclusion needs `@source not`.'),
        ],
        expected: t('`bg-brand` و `font-display` يشتغلوا، والملفات في `legacy` متتعملهاش scan.', '`bg-brand` and `font-display` work, and files in `legacy` are not scanned.'),
        solution: {
          lang: 'css',
          code: `/* src/app.css */
@import "tailwindcss";

@source not "./legacy";

@theme {
  --color-brand: #4f46e5;
  --font-display: "Inter", sans-serif;
}`,
        },
        explanation: t(
          'الـ `@theme` بيعرّف design tokens بتولّد utilities (`bg-brand`, `text-brand`, `font-display`) وفي نفس الوقت CSS variables (`var(--color-brand)`). الـ `content` اتشال لأن الـ detection automatic، و `@source not` بيستبعد المجلد.',
          '`@theme` defines design tokens that generate utilities (`bg-brand`, `text-brand`, `font-display`) and CSS variables (`var(--color-brand)`) at the same time. `content` is gone because detection is automatic, and `@source not` excludes the folder.',
        ),
      },
    ],
    interview: [
      {
        q: t('إيه أهم الاختلافات المعمارية بين Tailwind v3 و v4؟', 'What are the key architectural differences between Tailwind v3 and v4?'),
        a: t(
          'v4 بقى **CSS-first**: الـ config بقى `@theme` جوه CSS بدل `tailwind.config.js`، والـ theme values بقت CSS variables حقيقية متاحة في الـ runtime. الـ engine (Oxide) أجزاء منه بـ Rust وبيستخدم Lightning CSS للـ prefixes والـ nesting فمحتاجش autoprefixer. الـ content detection بقى automatic بيحترم `.gitignore` مع `@source` للاستثناءات. فيه first-party Vite plugin. الألوان بقت oklch، والـ container queries built-in، وفيه `@utility` و `@custom-variant` بدل JS plugins في أغلب الحالات. وفي المقابل محتاج متصفحات حديثة (Safari 16.4+).',
          'v4 is **CSS-first**: configuration moved from `tailwind.config.js` into `@theme` inside CSS, and theme values are real CSS variables available at runtime. The Oxide engine has Rust parts and uses Lightning CSS for prefixes and nesting, so autoprefixer is unnecessary. Content detection is automatic, respects `.gitignore`, and `@source` handles exceptions. There is a first-party Vite plugin. Colors are oklch, container queries are built in, and `@utility` / `@custom-variant` replace JS plugins in most cases. The trade-off is that it requires modern browsers (Safari 16.4+).',
        ),
        level: 'mid',
        kind: 'concept',
        followUps: [
          t('إمتى تفضل على v3؟', 'When would you stay on v3?'),
          t('إزاي تستخدم `tailwind.config.js` قديم مع v4؟', 'How can you keep using an old `tailwind.config.js` with v4?'),
        ],
        mistakes: [t('إنك تقول إن v4 لسه محتاج `content` array.', 'Saying v4 still requires a `content` array.')],
      },
      {
        q: t('بعد deploy، class `lg:grid-cols-4` شغالة على جهازك ومش شغالة في production. إيه الأسباب المحتملة؟', 'After deploy, `lg:grid-cols-4` works locally but not in production. What could be wrong?'),
        a: t(
          'أشهر سبب إن الـ class متولّدة dynamically (مثلاً `lg:grid-cols-${n}`) وكانت شغالة locally بالصدفة لأن class مشابهة موجودة في ملف تاني بيتعمله scan في dev بس. سبب تاني: الملف اللي فيه الـ class في مجلد في `.gitignore` أو خارج الـ base path في الـ CI (monorepo) — الحل `@source` أو `source("../")`. تالت: الـ CSS القديم متخزن في CDN cache من غير content hash. أبدأ بفتح الـ CSS الناتج والبحث عن `.lg\\:grid-cols-4`.',
          'The most common cause is a dynamically built class (e.g. `lg:grid-cols-${n}`) that worked locally by accident because a similar class existed in a file scanned only in dev. Another: the file containing the class sits in a gitignored folder or outside the base path in CI (monorepo) — fix with `@source` or `source("../")`. A third: stale CSS cached on a CDN without a content hash. Start by opening the built CSS and searching for `.lg\\:grid-cols-4`.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('إزاي تمنع المشكلة دي في الـ code review؟', 'How would you prevent this in code review?')],
        mistakes: [t('إنك تلوم الـ minifier من غير ما تتأكد إن الـ class اتولدت أصلاً.', 'Blaming the minifier before checking whether the class was generated at all.')],
      },
    ],
    related: ['tailwind-intro', 'tailwind-customization', 'tailwind-components-frameworks', 'react', 'angular'],
    realWorld: [
      t('مشاريع React/Vue الجديدة بتستخدم `@tailwindcss/vite` كـ default، و Laravel 11+ بيجي معاه Vite.', 'New React/Vue projects default to `@tailwindcss/vite`, and Laravel 11+ ships with Vite.'),
      t('Next.js و Angular بيستخدموا `@tailwindcss/postcss` لأن الـ build بتاعهم فيه PostCSS.', 'Next.js and Angular use `@tailwindcss/postcss` because their builds already run PostCSS.'),
      t('الشركات اللي عندها مشاريع v3 بتعمل upgrade تدريجي بـ `npx @tailwindcss/upgrade` مع visual regression tests.', 'Companies with v3 codebases upgrade incrementally using `npx @tailwindcss/upgrade` plus visual regression tests.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 3. Core utilities
  {
    id: 'tailwind-core-utilities',
    title: t('الـ Utilities الأساسية: Spacing و Sizing و Typography و Colors', 'Core Utilities: Spacing, Sizing, Typography and Colors'),
    summary: t(
      'الـ utilities اللي هتستخدمها في كل سطر: الـ spacing scale الديناميكي، الـ sizing، الـ typography، ألوان oklch والـ opacity modifier، الـ borders والـ shadows والـ positioning — مع product card حقيقي.',
      'The utilities you will use on every line: the dynamic spacing scale, sizing, typography, oklch colors and the opacity modifier, borders, shadows and positioning — with a real product card.',
    ),
    difficulty: 'beginner',
    minutes: 22,
    prerequisites: ['tailwind-setup', 'css'],
    objectives: [
      t('تفهم الـ spacing scale المبني على `--spacing` وإزاي أي رقم بقى صالح في v4', 'Understand the `--spacing`-based scale and why any integer is valid in v4'),
      t('تستخدم الـ sizing utilities: `w-*`, `h-*`, `size-*`, `min-*`, `max-*`, والـ fractions', 'Use sizing utilities: `w-*`, `h-*`, `size-*`, `min-*`, `max-*` and fractions'),
      t('تظبط الـ typography: الحجم والـ line-height في class واحدة، الـ truncate والـ line-clamp', 'Control typography: size and line-height in one class, truncate and line-clamp'),
      t('تستخدم palette الألوان oklch والـ opacity modifier `bg-black/50`', 'Use the oklch palette and the opacity modifier `bg-black/50`'),
      t('تبني UI حقيقي بالـ borders والـ shadows والـ positioning', 'Build real UI with borders, shadows and positioning'),
    ],
    sections: [
      sec('spacing', t('الـ Spacing: padding و margin و gap', 'Spacing: padding, margin and gap'), [
        p(
          "كل الـ spacing في Tailwind مبني على متغير واحد: `--spacing: 0.25rem` (يعني 4px). الرقم في الـ class بيتضرب فيه: `p-4` = 1rem، `mt-8` = 2rem، `gap-2.5` = 0.625rem. الاتجاهات بتتكتب بحرف: `t` top، `r` right، `b` bottom، `l` left، `x` أفقي، `y` رأسي. وفيه logical properties: `ps-4` (padding-inline-start) و `me-2` (margin-inline-end) — ودول مهمين جداً لينا عشان بيتقلبوا أوتوماتيك في الـ RTL العربي.",
          "All spacing in Tailwind derives from one variable: `--spacing: 0.25rem` (4px). The number in the class multiplies it: `p-4` = 1rem, `mt-8` = 2rem, `gap-2.5` = 0.625rem. Directions use a letter: `t` top, `r` right, `b` bottom, `l` left, `x` horizontal, `y` vertical. There are logical properties too: `ps-4` (padding-inline-start) and `me-2` (margin-inline-end) — essential for Arabic RTL layouts because they flip automatically.",
        ),
        code('html', `
          <div class="p-6">           <!-- padding: 1.5rem على كل الجهات -->
          <div class="px-4 py-2">     <!-- أفقي 1rem، رأسي 0.5rem -->
          <div class="mt-8 mb-4">     <!-- margin-top 2rem، margin-bottom 1rem -->
          <div class="mx-auto">       <!-- توسيط block له width -->
          <div class="-mt-4">         <!-- margin سالب: -1rem -->
          <div class="ps-4 me-2">     <!-- logical: بيتقلب في dir="rtl" -->
          <div class="p-13">          <!-- v4: أي رقم صحيح = 3.25rem -->
          <div class="flex gap-x-6 gap-y-2">
          <ul class="space-y-3">      <!-- margin بين العناصر الأبناء -->
        `, {
          notes: [
            [5, 'الـ `-` في الأول بيعمل قيمة سالبة.', 'A leading `-` produces a negative value.'],
            [6, '`ps` = padding-inline-start: في LTR يبقى شمال، وفي RTL يبقى يمين.', '`ps` = padding-inline-start: left in LTR, right in RTL.'],
            [7, 'في v3 كان لازم الرقم يبقى في الـ scale (13 مكانش موجود). في v4 أي رقم شغال لأنه `calc(var(--spacing) * 13)`.', 'In v3 the number had to exist in the scale (13 did not). In v4 any integer works because it is `calc(var(--spacing) * 13)`.'],
            [9, 'الأفضل غالباً `flex flex-col gap-3` بدل `space-y-3` — الـ gap مش بيتأثر بالعناصر المخفية.', 'Often prefer `flex flex-col gap-3` over `space-y-3` — gap is not affected by hidden children.'],
          ],
        }),
        version(
          "Tailwind v4: الـ spacing scale بقى **dynamic**. أي utility رقمية (`p-*`, `m-*`, `w-*`, `h-*`, `gap-*`, `inset-*`, `size-*`...) بتقبل أي مضاعف لـ 0.25 من غير config. غيّر `--spacing` في `@theme` والـ scale كله يتغير.",
          "Tailwind v4: the spacing scale is **dynamic**. Every numeric utility (`p-*`, `m-*`, `w-*`, `h-*`, `gap-*`, `inset-*`, `size-*`...) accepts any multiple of 0.25 without configuration. Change `--spacing` in `@theme` and the entire scale follows.",
        ),
      ]),
      sec('sizing', t('الـ Sizing: width و height و size', 'Sizing: width, height and size'), [
        table(
          ['Class', 'CSS', t('الاستخدام', 'Use')],
          ['`w-64`', '`width: 16rem`', t('عرض ثابت من الـ scale', 'Fixed width from the scale')],
          ['`w-1/2`, `w-2/3`', '`width: 50%`, `66.666%`', t('fractions نسبة من الـ parent', 'Fractions of the parent')],
          ['`w-full`', '`width: 100%`', t('ياخد عرض الـ parent', 'Fills the parent')],
          ['`w-screen`', '`width: 100vw`', t('عرض الشاشة (خلي بالك من الـ scrollbar)', 'Viewport width (watch the scrollbar)')],
          ['`h-dvh`', '`height: 100dvh`', t('ارتفاع الشاشة الحقيقي على الموبايل', 'True viewport height on mobile')],
          ['`size-10`', '`width:2.5rem; height:2.5rem`', t('مربع: أيقونات و avatars', 'Squares: icons and avatars')],
          ['`min-h-screen`', '`min-height: 100vh`', t('layout ياخد الشاشة على الأقل', 'Layout at least as tall as the screen')],
          ['`max-w-prose`', '`max-width: 65ch`', t('عرض مريح للقراية', 'Comfortable reading width')],
          ['`max-w-7xl`', '`max-width: 80rem`', t('حاوية الصفحة', 'Page container')],
          ['`w-fit`', '`width: fit-content`', t('على قد المحتوى', 'Shrink to content')],
        ),
        tip(
          "استخدم `h-dvh` أو `min-h-dvh` بدل `h-screen` في الموبايل: `100vh` على Safari iOS بيحسب الشاشة من غير شريط العنوان، فالمحتوى بيتقص تحت.",
          "Use `h-dvh` or `min-h-dvh` instead of `h-screen` on mobile: `100vh` on iOS Safari ignores the address bar, so content gets cut off at the bottom.",
        ),
      ]),
      sec('typography', t('الـ Typography', 'Typography'), [
        code('html', `
          <h1 class="text-4xl font-bold tracking-tight text-balance">
            Ship faster with utilities
          </h1>
          <p class="text-lg/8 text-gray-600 max-w-prose">
            The quick brown fox jumps over the lazy dog.
          </p>
          <p class="truncate w-48">A very long product name that will be cut</p>
          <p class="line-clamp-3">Long description ...</p>
          <span class="font-mono text-sm uppercase tracking-widest">SKU-2291</span>
          <p class="text-start">نص بيتظبط حسب اتجاه الصفحة</p>
        `, {
          notes: [
            [1, '`text-4xl` بيحط font-size و line-height مناسب مع بعض. `text-balance` بيوزّع الكلام على السطور بالتساوي في العناوين.', '`text-4xl` sets font-size and a matching line-height. `text-balance` evens out line lengths in headings.'],
            [4, '`text-lg/8`: الـ `/8` بيحدد الـ line-height (= `calc(var(--spacing) * 8)` يعني 2rem) في نفس الـ class.', '`text-lg/8`: the `/8` sets line-height (`calc(var(--spacing) * 8)`, i.e. 2rem) in the same class.'],
            [7, '`truncate` = `overflow:hidden; text-overflow:ellipsis; white-space:nowrap` — محتاج width.', '`truncate` = `overflow:hidden; text-overflow:ellipsis; white-space:nowrap` — needs a width.'],
            [8, '`line-clamp-3` بيقص بعد 3 سطور ويحط `…`.', '`line-clamp-3` clips after three lines with an ellipsis.'],
            [10, '`text-start` بدل `text-left` عشان يشتغل في RTL و LTR.', '`text-start` instead of `text-left` so it works in both RTL and LTR.'],
          ],
        }),
        table(
          [t('المجموعة', 'Group'), t('أمثلة', 'Examples'), 'CSS property'],
          [t('الحجم', 'Size'), '`text-xs` … `text-9xl`', '`font-size` + `line-height`'],
          [t('الوزن', 'Weight'), '`font-light`, `font-medium`, `font-bold`', '`font-weight`'],
          [t('العائلة', 'Family'), '`font-sans`, `font-serif`, `font-mono`', '`font-family`'],
          [t('المسافات', 'Spacing'), '`leading-7`, `tracking-wide`', '`line-height`, `letter-spacing`'],
          [t('الزخرفة', 'Decoration'), '`underline`, `decoration-2`, `underline-offset-4`', '`text-decoration-*`'],
          [t('الالتفاف', 'Wrapping'), '`text-balance`, `text-pretty`, `break-words`', '`text-wrap`, `overflow-wrap`'],
        ),
      ]),
      sec('colors', t('الألوان: oklch والـ opacity modifier', 'Colors: oklch and the opacity modifier'), [
        p(
          "الـ palette فيها 22 لون (slate, gray, zinc, red, orange, amber, ... , rose) وكل لون فيه درجات من 50 لـ 950. أي لون بيشتغل مع أي utility بتاخد لون: `bg-*`, `text-*`, `border-*`, `ring-*`, `fill-*`, `stroke-*`, `decoration-*`, `shadow-*`, `accent-*`, `caret-*`, `outline-*`.",
          "The palette has 22 colors (slate, gray, zinc, red, orange, amber, ..., rose), each with shades 50 to 950. Every color works with every color utility: `bg-*`, `text-*`, `border-*`, `ring-*`, `fill-*`, `stroke-*`, `decoration-*`, `shadow-*`, `accent-*`, `caret-*`, `outline-*`.",
        ),
        version(
          "في v4 الألوان اتعرّفت بـ **oklch** بدل RGB، زي `--color-sky-500: oklch(68.5% 0.169 237.323)`. الـ oklch perceptually uniform (درجة 500 في كل الألوان بتبان بنفس الإضاءة تقريباً) وبيغطي P3 gamut، فالألوان أزهى على الشاشات الحديثة.",
          "In v4 colors are defined in **oklch** instead of RGB, e.g. `--color-sky-500: oklch(68.5% 0.169 237.323)`. oklch is perceptually uniform (shade 500 looks similarly bright across hues) and covers the P3 gamut, so colors are more vivid on modern displays.",
        ),
        code('html', `
          <div class="bg-black/50">              <!-- خلفية سودا 50% opacity -->
          <div class="bg-sky-500/25">            <!-- 25% -->
          <div class="text-white/80">            <!-- نص أبيض 80% -->
          <div class="bg-indigo-600/[.37]">      <!-- قيمة arbitrary -->
          <div class="border-current">           <!-- currentColor -->
          <div class="bg-transparent text-inherit">
          <svg class="fill-current text-emerald-600"></svg>
        `, {
          notes: [
            [1, 'الـ `/50` هو الـ opacity modifier. بيتعمل بـ `color-mix(in oklab, ... 50%, transparent)` فالمحتوى نفسه مش بيبقى شفاف — بس الخلفية.', 'The `/50` is the opacity modifier. It compiles to `color-mix(in oklab, ... 50%, transparent)`, so only the background is translucent, not the content.'],
            [4, 'أي قيمة بين `[]` لو الرقم مش في الـ scale.', 'Any value in `[]` when the number is not in the scale.'],
            [7, '`fill-current` بيخلي الـ SVG ياخد لون النص — كده تغيّر لون الأيقونة بـ `text-*`.', '`fill-current` makes the SVG use the text color — so you recolor icons with `text-*`.'],
          ],
        }),
        mistake(
          "إنك تستخدم `opacity-50` عشان تخلي الخلفية شفافة. `opacity` بتأثر على العنصر كله بما فيه النص والأولاد. الصح `bg-black/50`.",
          "Using `opacity-50` to make a background translucent. `opacity` affects the whole element including text and children. Use `bg-black/50` instead.",
        ),
        warn(
          "الـ contrast مسؤوليتك: `text-gray-400` على `bg-white` نسبته حوالي 2.5:1 — أقل من 4.5:1 المطلوبة في WCAG AA للنص العادي. للنص الثانوي على أبيض ابدأ من `text-gray-600` تقريباً، واتأكد بأداة contrast checker.",
          "Contrast is your responsibility: `text-gray-400` on `bg-white` is about 2.5:1 — below the 4.5:1 WCAG AA minimum for body text. For secondary text on white start around `text-gray-600` and verify with a contrast checker.",
        ),
      ]),
      sec('borders-shadows', t('الـ Borders والـ Radius والـ Shadows والـ Rings', 'Borders, radius, shadows and rings'), [
        code('html', `
          <div class="border border-gray-200 rounded-lg">
          <div class="border-t-2 border-dashed border-sky-500">
          <div class="rounded-full">                   <!-- دايرة / pill -->
          <div class="rounded-s-xl">                   <!-- logical: start corners -->
          <ul class="divide-y divide-gray-100">        <!-- border بين الأبناء -->
          <div class="shadow-sm hover:shadow-lg">
          <div class="shadow-lg shadow-indigo-500/30"> <!-- ظل ملوّن -->
          <div class="inset-shadow-sm">                <!-- ظل داخلي v4 -->
          <button class="ring-2 ring-sky-500 ring-offset-2">
          <div class="outline-2 outline-offset-2 outline-sky-500">
        `, {
          notes: [
            [1, 'في v4 لازم تكتب لون الـ border صراحةً — الافتراضي `currentColor`.', 'In v4 set the border color explicitly — the default is `currentColor`.'],
            [5, '`divide-y` بيحط border بين العناصر من غير ما تكتب `border-b` على كل واحد وتشيله من الأخير.', '`divide-y` draws borders between children without adding `border-b` to each and removing it from the last.'],
            [7, 'لون الظل بيقبل opacity modifier — ظلال ملونة خفيفة بتدي عمق حلو للـ buttons.', 'Shadow color accepts an opacity modifier — soft colored shadows add depth to buttons.'],
            [9, 'الـ ring معمول بـ `box-shadow` فمش بياخد مساحة في الـ layout.', 'A ring is a `box-shadow`, so it takes no layout space.'],
          ],
        }),
      ]),
      sec('positioning', t('الـ Positioning والـ z-index', 'Positioning and z-index'), [
        code('html', `
          <div class="relative">
            <img src="/shoe.jpg" alt="Running shoe" class="w-full rounded-xl">
            <span class="absolute top-3 start-3 rounded-full bg-rose-600 px-2 py-0.5 text-xs text-white">
              -20%
            </span>
            <div class="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100"></div>
          </div>

          <header class="sticky top-0 z-40 bg-white/80 backdrop-blur">...</header>
          <div class="fixed inset-x-0 bottom-0 z-50">Cookie bar</div>
        `, {
          notes: [
            [1, '`relative` بيعمل containing block للأبناء الـ `absolute`.', '`relative` creates the containing block for `absolute` children.'],
            [3, '`start-3` = `inset-inline-start` — بيروح يمين في العربي.', '`start-3` = `inset-inline-start` — it goes right in Arabic.'],
            [6, '`inset-0` = top/right/bottom/left = 0 — overlay يغطي الأب كله.', '`inset-0` = top/right/bottom/left 0 — an overlay covering the whole parent.'],
            [9, '`sticky top-0` بيلزق في أول الشاشة. `backdrop-blur` مع خلفية شبه شفافة = شكل الـ glass.', '`sticky top-0` sticks to the top. `backdrop-blur` plus a translucent background gives the glass look.'],
          ],
        }),
        info(
          "الـ z-index scale الافتراضي: `z-0`, `z-10` … `z-50`، وفي v4 أي رقم شغال (`z-60`). اتفق مع فريقك على طبقات ثابتة (header = 40، modal = 50، toast = 60) عشان الـ \"z-index wars\".",
          "The default z-index scale is `z-0`, `z-10` … `z-50`, and in v4 any integer works (`z-60`). Agree on fixed layers with your team (header = 40, modal = 50, toast = 60) to avoid \"z-index wars\".",
        ),
      ]),
      sec('product-card', t('مثال حقيقي: Product card', 'Real example: product card'), [
        ol(
          ["`relative` على الحاوية عشان الـ badge.", "`relative` on the container for the badge."],
          ["`aspect-square` + `object-cover` عشان الصور بمقاسات مختلفة تبان متساوية.", "`aspect-square` + `object-cover` so images of different sizes align."],
          ["`line-clamp-2` للاسم عشان الـ cards تفضل بنفس الارتفاع.", "`line-clamp-2` on the name so cards keep the same height."],
          ["`mt-auto` جوه `flex flex-col` عشان الزرار ينزل لتحت دايماً.", "`mt-auto` inside `flex flex-col` pins the button to the bottom."],
        ),
        playground({
          title: t('Product card', 'Product card'),
          html: `
            ${CDN}
            <div class="min-h-screen bg-gray-100 p-8 grid place-items-center">
              <article class="relative flex w-72 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-xl">
                <span class="absolute start-3 top-3 z-10 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-semibold text-white">-20%</span>
                <div class="aspect-square bg-linear-to-br from-amber-200 to-orange-400"></div>
                <div class="flex flex-1 flex-col gap-2 p-4">
                  <p class="text-xs font-medium uppercase tracking-wider text-gray-500">Running</p>
                  <h3 class="line-clamp-2 font-semibold text-gray-900">Cloudrunner Pro 3 - Lightweight road running shoe with foam sole</h3>
                  <div class="flex items-baseline gap-2">
                    <span class="text-xl font-bold text-gray-900">EGP 2,400</span>
                    <span class="text-sm text-gray-500 line-through">EGP 3,000</span>
                  </div>
                  <button class="mt-auto rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900">
                    Add to cart
                  </button>
                </div>
              </article>
            </div>
          `,
        }),
        best(
          "رتّب الـ classes بمنطق ثابت (layout ← box ← typography ← colors ← states) أو سيب `prettier-plugin-tailwindcss` يرتبها. الـ card بـ 20 class سهل تقراه لو الترتيب ثابت.",
          "Order classes consistently (layout → box → typography → colors → states) or let `prettier-plugin-tailwindcss` do it. A card with 20 classes is easy to read when the order is predictable.",
        ),
        best(
          "استخدم الـ logical utilities (`ps-*`, `me-*`, `start-*`, `text-start`, `rounded-s-*`) من الأول لو فيه أي احتمال إن الموقع يبقى عربي/إنجليزي.",
          "Use logical utilities (`ps-*`, `me-*`, `start-*`, `text-start`, `rounded-s-*`) from day one if the site may ever be bilingual Arabic/English.",
        ),
        mistake(
          "إنك تكتب `w-[347px]` و `mt-[13px]` في كل حتة عشان تطابق الـ design pixel-perfect. كده بتكسر الـ design constraints؛ قرّب للـ scale (`w-88`, `mt-3`) أو كلّم الديزاينر.",
          "Writing `w-[347px]` and `mt-[13px]` everywhere to match a design pixel-perfectly. That breaks the design constraints; round to the scale (`w-88`, `mt-3`) or talk to the designer.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`gap-2.5` بتساوي كام؟', 'What does `gap-2.5` equal?'),
        options: [t('2.5px', '2.5px'), t('0.625rem (10px)', '0.625rem (10px)'), t('2.5rem', '2.5rem'), t('مش موجودة', 'It does not exist')],
        answer: 1,
        explanation: t('2.5 × 0.25rem = 0.625rem.', '2.5 × 0.25rem = 0.625rem.'),
        difficulty: 'beginner',
      },
      {
        q: t('عايز خلفية سودا نص شفافة على صورة والنص اللي فوقها يفضل واضح 100%. تستخدم إيه؟', 'You want a half-transparent black overlay on an image while the text on it stays fully opaque. Which do you use?'),
        options: [t('`bg-black opacity-50`', '`bg-black opacity-50`'), t('`bg-black/50`', '`bg-black/50`'), t('`bg-opacity-50`', '`bg-opacity-50`'), t('`text-black/50`', '`text-black/50`')],
        answer: 1,
        explanation: t('الـ opacity modifier بيأثر على لون الخلفية بس. `opacity-50` بيأثر على العنصر كله، و `bg-opacity-*` اتشالت في v4.', 'The opacity modifier affects only the background color. `opacity-50` affects the whole element, and `bg-opacity-*` was removed in v4.'),
        difficulty: 'beginner',
      },
      {
        q: t('موقع عربي وإنجليزي: عايز padding جهة بداية النص. أنسب class؟', 'A bilingual Arabic/English site needs padding on the start side of the text. Best class?'),
        options: [t('`pl-4`', '`pl-4`'), t('`pr-4`', '`pr-4`'), t('`px-4`', '`px-4`'), t('`ps-4`', '`ps-4`')],
        answer: 3,
        explanation: t('`ps-4` = `padding-inline-start` فبيتقلب أوتوماتيك مع `dir="rtl"`.', '`ps-4` = `padding-inline-start`, which flips automatically with `dir="rtl"`.'),
        difficulty: 'beginner',
      },
      {
        q: t('إيه الفرق بين `h-screen` و `h-dvh`؟', 'What is the difference between `h-screen` and `h-dvh`?'),
        options: [
          t('مفيش فرق', 'No difference'),
          t('`h-dvh` بيستخدم الـ dynamic viewport height اللي بيحسب شريط العنوان على الموبايل', '`h-dvh` uses the dynamic viewport height, which accounts for the mobile address bar'),
          t('`h-dvh` للـ desktop بس', '`h-dvh` is desktop-only'),
          t('`h-screen` بيستخدم `%`', '`h-screen` uses `%`'),
        ],
        answer: 1,
        explanation: t('`100vh` على الموبايل ثابت على أكبر ارتفاع؛ `100dvh` بيتغير لما شريط المتصفح يظهر أو يختفي.', 'On mobile `100vh` is fixed to the largest height; `100dvh` updates as browser chrome appears or disappears.'),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('ابني user list item', 'Build a user list item'),
        difficulty: 'beginner',
        requirements: [
          t('avatar دايري 40px، جنبه الاسم (semibold) والإيميل (رمادي، text-sm، بيتقص لو طويل).', 'A 40px circular avatar next to the name (semibold) and email (gray, text-sm, truncated if long).'),
          t('badge على الطرف التاني \"Admin\" بخلفية indigo فاتحة.', 'A badge on the far side reading \"Admin\" with a light indigo background.'),
          t('القائمة فيها divider بين العناصر، والتصميم يشتغل RTL.', 'The list has dividers between items, and the design works in RTL.'),
        ],
        hints: [
          t('`size-10`، و `min-w-0` على الـ div اللي فيه النص عشان `truncate` يشتغل جوه flex.', '`size-10`, and `min-w-0` on the text wrapper so `truncate` works inside flex.'),
          t('`ms-auto` يزق الـ badge للآخر في الاتجاهين.', '`ms-auto` pushes the badge to the end in both directions.'),
        ],
        expected: t('قائمة نضيفة، الإيميلات الطويلة بتتقص بـ `…`، والـ badge على الطرف.', 'A clean list where long emails end with an ellipsis and the badge sits at the end.'),
        solution: {
          lang: 'html',
          code: `<ul class="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
  <li class="flex items-center gap-3 p-4">
    <img class="size-10 shrink-0 rounded-full object-cover" src="/u1.jpg" alt="">
    <div class="min-w-0">
      <p class="font-semibold text-gray-900">Mona Hassan</p>
      <p class="truncate text-sm text-gray-600">mona.hassan.very.long.address@example.com</p>
    </div>
    <span class="ms-auto shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">Admin</span>
  </li>
</ul>`,
        },
        explanation: t(
          'الـ flex items عندهم `min-width: auto` افتراضياً فمش بيصغروا أقل من المحتوى — عشان كده `min-w-0` ضروري لـ `truncate`. و `shrink-0` بيمنع الصورة والـ badge إنهم يتضغطوا، و `ms-auto` logical فبيشتغل في RTL.',
          'Flex items default to `min-width: auto`, so they never shrink below their content — that is why `min-w-0` is required for `truncate`. `shrink-0` keeps the avatar and badge from being squeezed, and `ms-auto` is logical so it works in RTL.',
        ),
      },
    ],
    interview: [
      {
        q: t('ليه `truncate` مش شغال جوه flex item؟', 'Why does `truncate` not work inside a flex item?'),
        a: t(
          'لأن الـ flex item عنده `min-width: auto`، يعني مش هيصغر أقل من عرض المحتوى، فالنص مش بيـ overflow أصلاً — الـ item نفسه بيكبر. الحل `min-w-0` على الـ flex item (أو `overflow-hidden`). نفس المشكلة بتحصل في الـ grid مع `minmax(auto, ...)`، وعشان كده Tailwind بيعمل `grid-cols-3` = `repeat(3, minmax(0, 1fr))`.',
          'Because a flex item has `min-width: auto`, so it never shrinks below its content width; the text never overflows — the item grows instead. Add `min-w-0` to the flex item (or `overflow-hidden`). The same issue occurs in grid with `minmax(auto, ...)`, which is why Tailwind defines `grid-cols-3` as `repeat(3, minmax(0, 1fr))`.',
        ),
        level: 'mid',
        kind: 'debugging',
        followUps: [t('إمتى `overflow-hidden` يبقى حل أسوأ من `min-w-0`؟', 'When is `overflow-hidden` a worse fix than `min-w-0`?')],
        mistakes: [t('إنك تحط `w-[200px]` ثابت كحل.', 'Hard-coding `w-[200px]` as the fix.')],
      },
      {
        q: t('إزاي الـ opacity modifier `bg-sky-500/50` بيشتغل من جوه في v4؟', 'How does the opacity modifier `bg-sky-500/50` work internally in v4?'),
        a: t(
          'بيتحول لـ `background-color: color-mix(in oklab, var(--color-sky-500) 50%, transparent)`. ده بيسمح بالـ modifier حتى مع ألوان معرّفة كـ CSS variables أو أي صيغة لون، على عكس v3 اللي كان بيحتاج اللون يبقى RGB channels عشان يعمل `rgb(r g b / 0.5)`. والنتيجة إن الشفافية على الخلفية بس، مش على المحتوى.',
          'It compiles to `background-color: color-mix(in oklab, var(--color-sky-500) 50%, transparent)`. That lets the modifier work with colors defined as CSS variables or any color format, unlike v3, which needed RGB channels to build `rgb(r g b / 0.5)`. The translucency applies only to the background, not the content.',
        ),
        level: 'advanced',
        kind: 'concept',
        followUps: [t('إيه المتصفحات اللي بتدعم `color-mix()`؟', 'Which browsers support `color-mix()`?')],
        mistakes: [t('إنك تخلط بينه وبين `opacity`.', 'Confusing it with `opacity`.')],
      },
    ],
    related: ['tailwind-layout-responsive', 'tailwind-customization', 'css'],
    realWorld: [
      t('e-commerce: product cards و badges الخصم و الـ overlays على الصور.', 'E-commerce: product cards, discount badges and image overlays.'),
      t('مواقع عربي/إنجليزي بتعتمد على الـ logical utilities عشان نفس الـ markup يشتغل في الاتجاهين.', 'Bilingual Arabic/English sites rely on logical utilities so the same markup works in both directions.'),
      t('الـ sticky headers بـ `backdrop-blur` في أغلب المواقع الحديثة.', 'Sticky headers with `backdrop-blur` on most modern sites.'),
    ],
  },

  // ───────────────────────────────────────────────────────────── 4. Layout & responsive
  {
    id: 'tailwind-layout-responsive',
    title: t('الـ Layout والـ Responsive: Flex و Grid و Breakpoints و Container Queries', 'Layout and Responsive Design: Flex, Grid, Breakpoints and Container Queries'),
    summary: t(
      'إزاي تبني layouts بـ flex و grid، وتخليها responsive بالـ mobile-first breakpoints والـ `max-*` ranges والـ container queries — مع navbar بـ mobile menu و dashboard layout.',
      'How to build layouts with flex and grid and make them responsive with mobile-first breakpoints, `max-*` ranges and container queries — with a navbar with a mobile menu and a dashboard layout.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    prerequisites: ['tailwind-core-utilities', 'responsive'],
    objectives: [
      t('تبني layouts بالـ flex والـ grid utilities وتعرف تختار بينهم', 'Build layouts with flex and grid utilities and choose between them'),
      t('تفهم الـ mobile-first: ليه `md:` معناها \"من md وطالع\"', 'Understand mobile-first: why `md:` means \"from md upwards\"'),
      t('تستخدم `max-*` والـ ranges زي `md:max-lg:` والـ arbitrary breakpoints', 'Use `max-*`, ranges such as `md:max-lg:` and arbitrary breakpoints'),
      t('تستخدم الـ container queries (`@container`, `@md:`) لـ components بتتأقلم مع مكانها', 'Use container queries (`@container`, `@md:`) for components that adapt to their slot'),
      t('تبني navbar responsive و dashboard layout حقيقيين', 'Build a real responsive navbar and dashboard layout'),
    ],
    sections: [
      sec('flex', t('الـ Flexbox utilities', 'Flexbox utilities'), [
        p(
          "كل الـ flex utilities هي ترجمة مباشرة للي اتعلمته في [[css]]. الـ flex مناسب للـ layouts ذات البُعد الواحد: صف buttons، navbar، عنصر جنب عنصر.",
          "Every flex utility is a direct translation of what you learned in [[css]]. Flex suits one-dimensional layouts: a row of buttons, a navbar, an item next to another.",
        ),
        code('html', `
          <div class="flex items-center justify-between gap-4">
            <a class="font-bold">Logo</a>
            <nav class="flex gap-6">...</nav>
          </div>

          <div class="flex flex-col gap-3 sm:flex-row">
            <input class="flex-1 min-w-0 rounded-lg border px-3 py-2">
            <button class="shrink-0 rounded-lg bg-sky-600 px-4 py-2 text-white">Subscribe</button>
          </div>

          <div class="flex flex-wrap gap-2">
            <span class="rounded-full bg-gray-100 px-3 py-1 text-sm">React</span>
          </div>
        `, {
          notes: [
            [1, '`justify-between` بيزق اللوجو والـ nav للأطراف، `items-center` بيوسطهم رأسياً.', '`justify-between` pushes logo and nav to the edges; `items-center` centers them vertically.'],
            [6, 'عمود على الموبايل، صف من `sm` وطالع — ده الـ mobile-first.', 'A column on mobile, a row from `sm` upwards — that is mobile-first.'],
            [7, '`flex-1` = `flex: 1 1 0%` ياخد المساحة الفاضية، و `min-w-0` يسمحله يصغر.', '`flex-1` = `flex: 1 1 0%` takes free space; `min-w-0` lets it shrink.'],
            [11, '`flex-wrap` للـ tags عشان تنزل سطر جديد.', '`flex-wrap` lets tags wrap to a new line.'],
          ],
        }),
      ]),
      sec('grid', t('الـ Grid utilities', 'Grid utilities'), [
        p(
          "الـ grid للـ layouts ذات البعدين: صفوف وأعمدة مع بعض. `grid-cols-3` = `repeat(3, minmax(0, 1fr))` — الـ `minmax(0, ...)` بيمنع المحتوى الطويل إنه يكسر الأعمدة.",
          "Grid is for two-dimensional layouts: rows and columns together. `grid-cols-3` = `repeat(3, minmax(0, 1fr))` — the `minmax(0, ...)` stops long content from breaking columns.",
        ),
        code('html', `
          <div class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <article>...</article>
          </div>

          <div class="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4">
            <article>...</article>
          </div>

          <div class="grid grid-cols-12 gap-4">
            <main class="col-span-12 lg:col-span-8">...</main>
            <aside class="col-span-12 lg:col-span-4">...</aside>
          </div>

          <div class="grid grid-cols-subgrid col-span-3">...</div>
          <div class="grid h-dvh place-items-center">Centered</div>
        `, {
          notes: [
            [1, 'أشهر pattern: 1 عمود موبايل، 2 تابلت، 4 desktop.', 'The most common pattern: 1 column on mobile, 2 on tablet, 4 on desktop.'],
            [5, 'arbitrary value: الأعمدة بتتظبط لوحدها من غير breakpoints خالص.', 'Arbitrary value: columns adjust on their own without any breakpoints.'],
            ['9-12', 'grid من 12 عمود زي Bootstrap، بس بالـ CSS Grid الحقيقي.', 'A 12-column grid like Bootstrap, but using real CSS Grid.'],
            [14, '`subgrid` بيخلي الأبناء يتراصّوا على أعمدة الجد — مفيد للـ cards اللي أجزاءها لازم تتساوى.', '`subgrid` aligns children to the grandparent tracks — useful for cards whose parts must line up.'],
            [15, '`place-items-center` أسهل طريقة توسّط بيها حاجة.', '`place-items-center` is the simplest way to center something.'],
          ],
        }),
        table(
          ['', 'Flex', 'Grid'],
          [t('الأبعاد', 'Dimensions'), t('بُعد واحد (صف أو عمود)', 'One (row or column)'), t('بُعدين', 'Two')],
          [t('الحجم بيتحدد من', 'Size driven by'), t('المحتوى (content-out)', 'Content (content-out)'), t('الـ layout (layout-in)', 'Layout (layout-in)')],
          [t('أمثلة', 'Examples'), t('navbar، buttons، tags', 'Navbar, buttons, tags'), t('cards grid، dashboard، page layout', 'Card grids, dashboards, page layouts')],
          [t('utilities مهمة', 'Key utilities'), '`flex-1`, `justify-*`, `items-*`, `flex-wrap`', '`grid-cols-*`, `col-span-*`, `place-items-*`, `subgrid`'],
        ),
      ]),
      sec('breakpoints', t('الـ Breakpoints والـ mobile-first', 'Breakpoints and mobile-first'), [
        p(
          "أهم قاعدة: الـ class من غير prefix بتشتغل على **كل** الشاشات، والـ prefix زي `md:` معناه \"من md **وطالع**\" (`min-width`). يعني بتكتب تصميم الموبايل الأول، وبعدين تضيف تعديلات للشاشات الأكبر. ده نفس الـ mobile-first اللي في [[responsive]].",
          "The key rule: an unprefixed class applies to **all** screens, and a prefix such as `md:` means \"from md **and up**\" (`min-width`). You write the mobile design first, then layer on changes for larger screens. This is the same mobile-first approach as in [[responsive]].",
        ),
        table(
          ['Prefix', t('أقل عرض', 'Min width'), 'CSS'],
          ['`sm`', '40rem (640px)', '`@media (width >= 40rem)`'],
          ['`md`', '48rem (768px)', '`@media (width >= 48rem)`'],
          ['`lg`', '64rem (1024px)', '`@media (width >= 64rem)`'],
          ['`xl`', '80rem (1280px)', '`@media (width >= 80rem)`'],
          ['`2xl`', '96rem (1536px)', '`@media (width >= 96rem)`'],
        ),
        diagram(`
          flowchart LR
            A["0px: text-center"] --> B["640px: sm:text-left"]
            B --> C["1024px: lg:text-lg"]
            C --> D["Each prefix adds on top of the smaller ones"]
        `, t('الـ mobile-first: كل breakpoint بيضيف فوق اللي قبله', 'Mobile-first: each breakpoint layers on top of the previous ones')),
        code('html', `
          <!-- غلط: sm: مش معناها "موبايل" -->
          <div class="sm:text-center">...</div>

          <!-- صح: centered على الموبايل، شمال من sm وطالع -->
          <div class="text-center sm:text-left">...</div>

          <!-- max-*: أقل من md بس -->
          <nav class="max-md:hidden">Desktop nav</nav>

          <!-- range: من md لحد قبل xl -->
          <div class="md:max-xl:grid-cols-2">...</div>

          <!-- arbitrary breakpoints -->
          <div class="min-[900px]:flex max-[480px]:text-sm">...</div>
        `, {
          notes: [
            [2, '`sm:text-center` بتشتغل من 640px وطالع — يعني الموبايل الصغير مش هيتوسط!', '`sm:text-center` applies from 640px upward — small phones will not be centered!'],
            [5, 'الـ default للموبايل، والـ prefix للأكبر.', 'Default for mobile, prefix for larger screens.'],
            [8, '`max-md` = `@media (width < 48rem)`.', '`max-md` = `@media (width < 48rem)`.'],
            [11, 'استاك اتنين variants عشان تعمل range.', 'Stack two variants to build a range.'],
            [14, 'قيم مخصوصة لمرة واحدة — لو بتتكرر، ضيفها في `@theme` كـ `--breakpoint-*`.', 'One-off values — if they repeat, add them to `@theme` as `--breakpoint-*`.'],
          ],
        }),
        code('css', `
          @import "tailwindcss";

          @theme {
            --breakpoint-xs: 30rem;
            --breakpoint-3xl: 120rem;
            --breakpoint-2xl: initial; /* شيل breakpoint */
          }
        `, {
          notes: [
            ['4-5', 'بيولّد `xs:` و `3xl:` تلقائياً.', 'Generates `xs:` and `3xl:` automatically.'],
            [6, '`initial` بيشيل الـ breakpoint من الـ theme.', '`initial` removes the breakpoint from the theme.'],
          ],
        }),
        info(
          "استخدم `rem` في الـ breakpoints مش `px`: لو المستخدم كبّر الـ font في المتصفح، الـ layout بيتنقل للتصميم المناسب بدل ما النص يتزنق.",
          "Use `rem` for breakpoints, not `px`: if the user enlarges the browser font, the layout switches to a fitting design instead of cramming text.",
        ),
      ]),
      sec('container-queries', t('الـ Container Queries', 'Container queries'), [
        p(
          "الـ breakpoints بتبص على عرض **الشاشة**. بس الـ card نفسها ممكن تتحط في sidebar ضيق أو main واسع في نفس الشاشة. الـ container queries بتخلي الـ component يبص على عرض **الحاوية** بتاعته — فبقى reusable بجد.",
          "Breakpoints look at the **viewport** width. But the same card might sit in a narrow sidebar or a wide main area on the same screen. Container queries let a component react to its **container** width — making it truly reusable.",
        ),
        version(
          "Container queries بقت built-in في Tailwind v4 (في v3 كانت محتاجة plugin `@tailwindcss/container-queries`). بتعلّم الأب بـ `@container` وتستخدم `@sm:`, `@md:`, `@lg:` ... على الأبناء، و `@max-md:` للعكس.",
          "Container queries are built into Tailwind v4 (v3 needed the `@tailwindcss/container-queries` plugin). Mark the parent with `@container` and use `@sm:`, `@md:`, `@lg:` ... on children, and `@max-md:` for the inverse.",
        ),
        code('html', `
          <div class="@container">
            <article class="flex flex-col gap-4 @md:flex-row">
              <img class="aspect-video w-full rounded-lg object-cover @md:w-48" src="/post.jpg" alt="">
              <div>
                <h3 class="font-semibold @lg:text-xl">Post title</h3>
                <p class="hidden text-sm text-gray-600 @md:block">Excerpt...</p>
              </div>
            </article>
          </div>

          <!-- named containers -->
          <div class="@container/main">
            <div class="@container/card">
              <p class="@lg/main:text-lg @sm/card:font-bold">...</p>
            </div>
          </div>
        `, {
          notes: [
            [1, '`@container` = `container-type: inline-size`.', '`@container` = `container-type: inline-size`.'],
            [2, '`@md:` = الحاوية عرضها 28rem أو أكتر — مش الشاشة. (container sizes: `@xs` 20rem، `@sm` 24rem، `@md` 28rem، `@lg` 32rem ...)', '`@md:` = the container is at least 28rem wide — not the viewport. (Container sizes: `@xs` 20rem, `@sm` 24rem, `@md` 28rem, `@lg` 32rem ...)'],
            ['12-14', 'لما يبقى فيه containers متداخلة، سمّيهم عشان تحدد بتسأل أنهي واحد.', 'With nested containers, name them to choose which one you query.'],
          ],
        }),
        playground({
          title: t('غيّر عرض الحاوية بالـ slider', 'Resize the container with the slider'),
          html: `
            ${CDN}
            <div class="p-6 space-y-4 bg-gray-50 min-h-screen">
              <input id="w" type="range" min="200" max="700" value="300" class="w-full">
              <div id="box" class="@container rounded-xl border border-dashed border-gray-400 p-3" style="width:300px">
                <article class="flex flex-col gap-3 rounded-lg bg-white p-3 shadow-sm @md:flex-row @md:items-center">
                  <div class="aspect-video w-full shrink-0 rounded-md bg-sky-300 @md:w-40"></div>
                  <div>
                    <h3 class="font-semibold @lg:text-xl">Container query card</h3>
                    <p class="text-sm text-gray-600">Stacks when narrow, row when the container is 28rem or wider.</p>
                  </div>
                </article>
              </div>
            </div>
            <script>
              var w = document.getElementById('w');
              w.addEventListener('input', function () {
                document.getElementById('box').style.width = w.value + 'px';
              });
            </script>
          `,
        }),
      ]),
      sec('navbar', t('مثال حقيقي: Navbar responsive بـ mobile menu', 'Real example: responsive navbar with a mobile menu'), [
        p(
          "الـ pattern: على الموبايل زرار hamburger بيفتح قائمة، وعلى `md` وطالع الروابط بتظهر في صف والزرار يختفي. خلي بالك من الـ accessibility: الزرار لازم يكون `<button>` عليه `aria-expanded` و `aria-controls` ونص للـ screen readers بـ `sr-only`.",
          "The pattern: on mobile a hamburger button toggles a menu; from `md` up the links show in a row and the button disappears. Mind accessibility: the toggle must be a `<button>` with `aria-expanded`, `aria-controls` and screen-reader text via `sr-only`.",
        ),
        playground({
          title: t('Navbar + mobile menu', 'Navbar + mobile menu'),
          html: `
            ${CDN}
            <header class="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur">
              <nav class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
                <a href="#" class="text-lg font-bold text-indigo-600">Shopy</a>
                <ul class="hidden items-center gap-6 text-sm font-medium text-gray-700 md:flex">
                  <li><a href="#" class="hover:text-indigo-600">Products</a></li>
                  <li><a href="#" class="hover:text-indigo-600">Pricing</a></li>
                  <li><a href="#" class="hover:text-indigo-600">About</a></li>
                  <li><a href="#" class="rounded-lg bg-indigo-600 px-3 py-2 text-white hover:bg-indigo-500">Sign in</a></li>
                </ul>
                <button id="toggle" type="button" aria-expanded="false" aria-controls="mobile-menu"
                  class="rounded-md p-2 text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-600 md:hidden">
                  <span class="sr-only">Open main menu</span>
                  <svg class="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
                </button>
              </nav>
              <ul id="mobile-menu" class="hidden space-y-1 border-t border-gray-200 px-4 py-3 md:hidden">
                <li><a href="#" class="block rounded-md px-3 py-2 hover:bg-gray-100">Products</a></li>
                <li><a href="#" class="block rounded-md px-3 py-2 hover:bg-gray-100">Pricing</a></li>
                <li><a href="#" class="block rounded-md px-3 py-2 hover:bg-gray-100">About</a></li>
              </ul>
            </header>
            <main class="mx-auto max-w-6xl p-4 text-gray-600">Resize the preview below 768px to see the hamburger.</main>
            <script>
              var btn = document.getElementById('toggle');
              var menu = document.getElementById('mobile-menu');
              btn.addEventListener('click', function () {
                var open = btn.getAttribute('aria-expanded') === 'true';
                btn.setAttribute('aria-expanded', String(!open));
                menu.classList.toggle('hidden', open);
              });
            </script>
          `,
        }),
        mistake(
          "إنك تعمل الـ hamburger كـ `<div onclick>`. مش بيتعمله focus بالكيبورد ولا الـ screen reader بيعرف إنه زرار. استخدم `<button type=\"button\">` دايماً.",
          "Building the hamburger as a `<div onclick>`. It is not keyboard-focusable and screen readers do not announce it as a button. Always use `<button type=\"button\">`.",
        ),
      ]),
      sec('dashboard', t('مثال حقيقي: Dashboard layout', 'Real example: dashboard layout'), [
        code('html', `
          <div class="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
            <aside class="hidden border-e border-gray-200 bg-gray-50 p-4 lg:block">
              <nav class="flex flex-col gap-1">...</nav>
            </aside>
            <div class="flex min-w-0 flex-col">
              <header class="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-white px-6">...</header>
              <main class="flex-1 space-y-6 p-6">
                <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div class="rounded-xl border bg-white p-5">KPI</div>
                </section>
                <section class="grid gap-6 xl:grid-cols-3">
                  <div class="rounded-xl border bg-white p-5 xl:col-span-2">Chart</div>
                  <div class="rounded-xl border bg-white p-5">Activity</div>
                </section>
              </main>
            </div>
          </div>
        `, {
          notes: [
            [1, '`grid-cols-[16rem_1fr]`: الـ `_` بيتحول لمسافة جوه الـ arbitrary value. sidebar ثابت والباقي مرن.', '`grid-cols-[16rem_1fr]`: `_` becomes a space inside arbitrary values. Fixed sidebar, fluid rest.'],
            [2, '`border-e` logical border: بيروح شمال في RTL.', '`border-e` is a logical border: it flips to the left in RTL.'],
            [5, '`min-w-0` عشان الجداول والـ charts العريضة متكسرش الـ grid.', '`min-w-0` so wide tables and charts do not blow out the grid.'],
            [8, 'KPIs: 1 ← 2 ← 4 أعمدة.', 'KPIs: 1 → 2 → 4 columns.'],
            [12, 'الـ chart ياخد عمودين من 3 على الشاشات الكبيرة.', 'The chart spans two of three columns on large screens.'],
          ],
        }),
        best(
          "صمّم الموبايل الأول فعلاً (افتح الـ DevTools على 375px) وبعدين كبّر. لو لقيت نفسك بتكتب `max-sm:` كتير فإنت غالباً بتصمم desktop-first.",
          "Actually design mobile first (open DevTools at 375px) and then scale up. If you keep writing `max-sm:` you are probably designing desktop-first.",
        ),
        best(
          "للـ components اللي بتتحط في أماكن مختلفة (cards، widgets) استخدم container queries؛ وللـ page layout نفسه استخدم breakpoints.",
          "Use container queries for components placed in different slots (cards, widgets) and breakpoints for the page layout itself.",
        ),
        mistake(
          "إنك تستخدم `container` class وتتوقع إنها تتوسط وتاخد padding زي v3 options. في v4 الـ `container` بتحط `width: 100%` و `max-width` لكل breakpoint بس؛ ضيف `mx-auto px-4` أو عدّلها بـ `@utility container { ... }`.",
          "Using the `container` class and expecting it to center itself with padding like the v3 options. In v4 `container` only sets `width: 100%` plus a `max-width` per breakpoint; add `mx-auto px-4` or customize it via `@utility container { ... }`.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`<div class="hidden md:block">` بيظهر إمتى؟', 'When is `<div class="hidden md:block">` visible?'),
        options: [t('على الموبايل بس', 'On mobile only'), t('من 768px وطالع', 'From 768px upward'), t('أقل من 768px', 'Below 768px'), t('مش بيظهر أبداً', 'Never')],
        answer: 1,
        explanation: t('`hidden` default لكل الشاشات، و `md:block` بيظهره من 48rem (768px) وطالع.', '`hidden` is the default for all screens, and `md:block` shows it from 48rem (768px) up.'),
        difficulty: 'beginner',
      },
      {
        q: t('عايز style يشتغل بين md و lg بس. تكتب إيه؟', 'You want a style only between md and lg. What do you write?'),
        options: [t('`md:lg:flex`', '`md:lg:flex`'), t('`md-lg:flex`', '`md-lg:flex`'), t('`md:max-lg:flex`', '`md:max-lg:flex`'), t('`between-md-lg:flex`', '`between-md-lg:flex`')],
        answer: 2,
        explanation: t('`md:` = `>= 48rem` و `max-lg:` = `< 64rem`، ومع بعض بيعملوا range.', '`md:` = `>= 48rem` and `max-lg:` = `< 64rem`; together they form a range.'),
        difficulty: 'intermediate',
      },
      {
        q: t('نفس الـ card بتتحط في sidebar ضيق وفي main واسع في نفس الصفحة. أنسب أداة؟', 'The same card appears in a narrow sidebar and a wide main area on one page. Best tool?'),
        options: [t('breakpoints زي `lg:`', 'Breakpoints such as `lg:`'), t('container queries: `@container` و `@md:`', 'Container queries: `@container` and `@md:`'), t('JavaScript resize observer', 'A JavaScript resize observer'), t('نسختين من الـ card', 'Two copies of the card')],
        answer: 1,
        explanation: t('الـ breakpoints بتقيس الشاشة وهي واحدة في الحالتين؛ الـ container query بتقيس مساحة الـ card نفسها.', 'Breakpoints measure the viewport, which is the same in both cases; a container query measures the card\'s own space.'),
        difficulty: 'intermediate',
      },
      {
        q: t('ليه `grid-cols-3` بتستخدم `minmax(0, 1fr)` مش `1fr` بس؟', 'Why does `grid-cols-3` use `minmax(0, 1fr)` rather than plain `1fr`?'),
        options: [
          t('عشان المحتوى الطويل (كلمة طويلة أو جدول) ميكبّرش العمود ويكسر الـ layout', 'So long content (a long word or table) cannot widen the column and break the layout'),
          t('عشان الأداء', 'For performance'),
          t('عشان دعم Safari', 'For Safari support'),
          t('مفيش سبب', 'No reason'),
        ],
        answer: 0,
        explanation: t('`1fr` معناها `minmax(auto, 1fr)`، والـ `auto` بتمنع العمود إنه يصغر أقل من المحتوى.', '`1fr` means `minmax(auto, 1fr)`, and `auto` prevents the track from shrinking below its content.'),
        difficulty: 'advanced',
      },
    ],
    exercises: [
      {
        title: t('Blog layout responsive', 'Responsive blog layout'),
        difficulty: 'intermediate',
        requirements: [
          t('موبايل: عمود واحد، الـ sidebar تحت المقال.', 'Mobile: one column with the sidebar below the article.'),
          t('من `lg`: المقال 2/3 والـ sidebar 1/3، والـ sidebar `sticky` تحت الـ header (64px).', 'From `lg`: article 2/3 and sidebar 1/3, with the sidebar `sticky` below a 64px header.'),
          t('قائمة الـ related posts جوه الـ sidebar تستخدم container query: صورة فوق النص لو ضيق، جنبه لو الحاوية `@sm` أو أكبر.', 'The related-posts list in the sidebar uses a container query: image above text when narrow, beside it from `@sm`.'),
        ],
        hints: [
          t('`lg:grid lg:grid-cols-3` و `lg:col-span-2`.', '`lg:grid lg:grid-cols-3` and `lg:col-span-2`.'),
          t('`sticky` محتاج `self-start` جوه grid وإلا العنصر بيتمط بطول الصف.', '`sticky` needs `self-start` in a grid, otherwise the item stretches to the row height.'),
        ],
        expected: t('Layout بيتحول لعمودين على الشاشات الكبيرة، والـ sidebar بتلزق وهي بتسكرول.', 'The layout becomes two columns on large screens, and the sidebar sticks while scrolling.'),
        solution: {
          lang: 'html',
          code: `<div class="mx-auto max-w-6xl gap-8 px-4 lg:grid lg:grid-cols-3">
  <article class="prose lg:col-span-2">...</article>

  <aside class="mt-10 lg:sticky lg:top-20 lg:mt-0 lg:self-start @container">
    <h2 class="mb-4 font-semibold">Related</h2>
    <ul class="space-y-4">
      <li class="flex flex-col gap-2 @sm:flex-row @sm:items-center">
        <img class="aspect-video w-full rounded-md object-cover @sm:w-28" src="/p1.jpg" alt="">
        <a href="#" class="font-medium hover:underline">Container queries in practice</a>
      </li>
    </ul>
  </aside>
</div>`,
        },
        explanation: t(
          'الـ grid بيتفعّل من `lg` بس، فالموبايل block عادي. `self-start` بيخلي الـ aside على قد محتواه فالـ `sticky` يلاقي مساحة يتحرك فيها، و `top-20` (5rem) بيسيب مكان للـ header. والـ `@container` على الـ aside بيخلي قائمة الـ related تقرر شكلها حسب عرض الـ sidebar مش الشاشة.',
          'The grid is enabled only from `lg`, so mobile is a normal block flow. `self-start` keeps the aside as tall as its content so `sticky` has room to move, and `top-20` (5rem) leaves space for the header. `@container` on the aside lets the related list decide its layout from the sidebar width, not the viewport.',
        ),
      },
    ],
    interview: [
      {
        q: t('اشرح الـ mobile-first في Tailwind، وإيه الغلطة الأشهر فيه؟', 'Explain mobile-first in Tailwind and the most common mistake with it.'),
        a: t(
          'الـ utilities من غير prefix بتطبق على كل الأحجام، والـ responsive prefixes بتولّد `min-width` media queries فبتطبق من الـ breakpoint وطالع. فبتكتب الموبايل كـ default وتضيف overrides. الغلطة الأشهر إن الناس تفتكر `sm:` معناها \"على الموبايل\" فتكتب `sm:hidden` عشان تخفي حاجة على الموبايل، والنتيجة إنها بتختفي على كل حاجة من 640px وطالع وبتظهر على الموبايل. لو محتاج \"أقل من\" استخدم `max-sm:`.',
          'Unprefixed utilities apply at all sizes, and responsive prefixes generate `min-width` media queries, so they apply from that breakpoint up. You write mobile as the default and add overrides. The classic mistake is believing `sm:` means \"on mobile\" and writing `sm:hidden` to hide something on phones — it actually hides it from 640px up and shows it on phones. For \"below\" use `max-sm:`.',
        ),
        level: 'junior',
        kind: 'concept',
        followUps: [t('إمتى تستخدم container queries بدل breakpoints؟', 'When would you use container queries instead of breakpoints?')],
        mistakes: [t('إنك تقول إن `sm:` بتستهدف الموبايل.', 'Saying `sm:` targets mobile.')],
      },
      {
        q: t('صمّم component \"stat card\" هيتحط في dashboard grid بأعمدة مختلفة وفي sidebar. إزاي تخليه responsive؟', 'Design a \"stat card\" component that is used in dashboard grids of varying columns and in a sidebar. How do you make it responsive?'),
        a: t(
          'هستخدم container queries: الـ wrapper بتاع الـ card عليه `@container`، وجوه الـ card `flex-col @xs:flex-row` و `text-2xl @sm:text-3xl`. كده الـ card مش محتاجة تعرف هي فين. الـ page layout نفسه (عدد الأعمدة) يفضل بـ breakpoints. ده بيفصل مسؤولية الـ layout عن مسؤولية الـ component، وبيخلي الـ component قابل لإعادة الاستخدام في أي مكان.',
          'I would use container queries: the card wrapper gets `@container`, and inside `flex-col @xs:flex-row` and `text-2xl @sm:text-3xl`. The card does not need to know where it lives. The page layout (column count) stays on breakpoints. This separates layout responsibility from component responsibility and makes the component reusable anywhere.',
        ),
        level: 'mid',
        kind: 'scenario',
        followUps: [t('إيه تكلفة `container-type: inline-size` على الـ layout؟', 'What layout cost does `container-type: inline-size` have?')],
        mistakes: [t('إنك تمرر prop زي `size="small"` لكل مكان.', 'Passing a `size="small"` prop for every placement.')],
      },
    ],
    related: ['tailwind-core-utilities', 'tailwind-states-dark-mode', 'responsive', 'css'],
    realWorld: [
      t('Admin dashboards: sidebar ثابت + header sticky + grid للـ KPIs.', 'Admin dashboards: fixed sidebar, sticky header and a KPI grid.'),
      t('Design systems بتبني cards و widgets بـ container queries عشان تتحط في أي slot.', 'Design systems build cards and widgets with container queries so they fit any slot.'),
      t('أي موقع تجاري: navbar بيتحول لـ hamburger menu على الموبايل.', 'Every commercial site: a navbar that collapses into a hamburger menu on mobile.'),
    ],
  },
];
