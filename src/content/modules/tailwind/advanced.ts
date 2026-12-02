import { t, p, h, ul, code, diagram, table, tip, info, warn, mistake, best, version, playground, sec } from '../../helpers';
import type { Lesson } from '../../types';

export const lessons: Lesson[] = [
  // ───────────────────────── States, variants & dark mode ─────────────────────────
  {
    id: 'tailwind-states-dark-mode',
    title: t('الـ States والـ Variants والـ Dark Mode', 'States, Variants and Dark Mode'),
    summary: t(
      'إزاي تعمل hover و focus و active و disabled، تستايل حسب الأب أو الأخ بـ `group` و `peer`، تستايل الـ forms بـ `invalid:` و `has-*`، وتعمل dark mode بالـ media query أو بـ class toggle في v4.',
      'How to style hover, focus, active and disabled; style based on a parent or sibling with `group` and `peer`; style forms with `invalid:` and `has-*`; and implement dark mode via media query or a class toggle in v4.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['tailwind-core-utilities', 'tailwind-layout-responsive'],
    objectives: [
      t('تستخدم الـ pseudo-class variants وتفهم إزاي بتتحوّل لـ CSS', 'Use pseudo-class variants and understand the CSS they generate'),
      t('تستايل عناصر حسب state الأب (`group`) أو الأخ (`peer`) أو المحتوى (`has-*`)', 'Style elements based on parent (`group`), sibling (`peer`) or contents (`has-*`) state'),
      t('تبني form accessible بـ `focus-visible` و `invalid` و `disabled`', 'Build an accessible form with `focus-visible`, `invalid` and `disabled`'),
      t('تعمل dark mode تلقائي أو manual toggle بـ `@custom-variant` في v4', 'Implement automatic or manual dark mode with `@custom-variant` in v4'),
    ],
    sections: [
      sec('variants', t('الـ Variants: الـ prefix اللي بيغيّر إمتى الـ class يشتغل', 'Variants: prefixes that change when a class applies'), [
        p(
          "أي utility تقدر تحط قبلها **variant** زي `hover:` أو `focus:` أو `md:` أو `dark:`. الـ variant مش بيغيّر الـ property — بيغيّر **إمتى** تتطبق. وتقدر ترصّهم: `md:hover:bg-sky-700` يعني \"على الشاشات المتوسطة وفوق، ولما الماوس يقف عليه\".",
          "Any utility can be prefixed with a **variant** like `hover:`, `focus:`, `md:` or `dark:`. A variant does not change the property — it changes **when** it applies. You can stack them: `md:hover:bg-sky-700` means \"on medium screens and up, while hovered\".",
        ),
        code('html', `
          <button class="rounded-lg bg-sky-600 px-4 py-2 font-medium text-white
                         hover:bg-sky-700 active:scale-95
                         focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600
                         disabled:cursor-not-allowed disabled:opacity-50
                         transition">
            Place order
          </button>
        `, {
          notes: [
            [2, '`active:scale-95` بيدي إحساس الضغط.', '`active:scale-95` gives a pressed feel.'],
            [3, '`focus-visible` بيظهر للكيبورد بس مش لما تدوس بالماوس — أحسن من `focus` للـ buttons.', '`focus-visible` shows only for keyboard focus, not mouse clicks — better than `focus` for buttons.'],
            [4, 'الـ disabled styles بتتطبق لما الـ attribute `disabled` موجود.', 'Disabled styles apply when the `disabled` attribute is present.'],
          ],
        }),
        code('css', `
          /* roughly what Tailwind v4 generates */
          @media (hover: hover) {
            .hover\\:bg-sky-700:hover { background-color: var(--color-sky-700); }
          }
          .focus-visible\\:outline-2:focus-visible { outline-style: var(--tw-outline-style); outline-width: 2px; }
          .disabled\\:opacity-50:disabled { opacity: 50%; }
        `, { title: t('الـ CSS الناتج تقريباً', 'Approximate generated CSS') }),
        table(
          [t('الـ Variant', 'Variant'), t('الـ CSS', 'CSS'), t('الاستخدام', 'Use')],
          ['`hover:`', '`:hover` (inside `@media (hover:hover)` in v4)', t('روابط و buttons', 'Links and buttons')],
          ['`focus-visible:`', '`:focus-visible`', t('focus ring للكيبورد', 'Keyboard focus rings')],
          ['`focus-within:`', '`:focus-within`', t('container لما أي input جواه عليه focus', 'Container when any child input is focused')],
          ['`disabled:` / `enabled:`', '`:disabled` / `:enabled`', t('form controls', 'Form controls')],
          ['`first:` `last:` `odd:` `even:`', '`:first-child`…', t('lists و tables', 'Lists and tables')],
          ['`aria-expanded:`', '`[aria-expanded="true"]`', t('dropdowns و accordions', 'Dropdowns and accordions')],
          ['`data-[state=open]:`', '`[data-state="open"]`', t('Radix / headless UI', 'Radix / headless UI')],
          ['`motion-reduce:`', '`@media (prefers-reduced-motion: reduce)`', t('accessibility', 'Accessibility')],
        ),
      ]),
      sec('group-peer', t('الـ group والـ peer والـ has', 'group, peer and has'), [
        p(
          "CSS العادي مايقدرش يستايل عنصر حسب hover على الأب بسهولة من غير selector مخصوص. Tailwind بيحلها: حط `group` على الأب، واستخدم `group-hover:` على أي ابن. و `peer` نفس الفكرة بس للأخ اللي **قبله** في الـ DOM. و `has-[...]` بيستايل الأب حسب اللي جواه (CSS `:has()`).",
          "Plain CSS cannot easily style a child based on a parent's hover without a custom selector. Tailwind solves it: put `group` on the parent and use `group-hover:` on any descendant. `peer` is the same idea for a sibling that comes **before** it in the DOM. `has-[...]` styles a parent based on its contents (CSS `:has()`).",
        ),
        code('html', `
          <a href="/orders/42" class="group flex items-center justify-between rounded-xl border p-4 hover:border-sky-500">
            <span class="font-medium group-hover:text-sky-700">Order #42</span>
            <svg class="size-4 text-gray-400 transition group-hover:translate-x-1 group-hover:text-sky-600">…</svg>
          </a>

          <label class="flex items-center gap-2 rounded-lg border p-3 has-checked:border-sky-500 has-checked:bg-sky-50">
            <input type="radio" name="plan" class="accent-sky-600" />
            Pro plan
          </label>

          <div class="group/card">
            <div class="group/item">
              <span class="group-hover/card:underline">named groups avoid ambiguity</span>
            </div>
          </div>
        `, {
          notes: [
            [1, '`group` مجرد marker — مابيعملش أي style لوحده.', '`group` is just a marker — it adds no style by itself.'],
            [3, 'السهم بيتحرك لما الماوس يقف على الـ card كلها مش على السهم بس.', 'The arrow moves when hovering the whole card, not only the arrow.'],
            [6, '`has-checked:` بيستايل الـ label لما الـ radio اللي جواه يبقى checked — من غير JavaScript.', '`has-checked:` styles the label when its inner radio is checked — no JavaScript.'],
            [11, 'named groups (`group/card`) لما يبقى فيه groups متداخلة.', 'Named groups (`group/card`) for nested groups.'],
          ],
        }),
        playground({
          title: t('جرب peer و group', 'Try peer and group'),
          html: `
            <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
            <form class="mx-auto max-w-sm space-y-4 p-6 font-sans">
              <div>
                <label for="email" class="mb-1 block text-sm font-medium">Email</label>
                <input id="email" type="email" required placeholder="you@example.com"
                  class="peer w-full rounded-lg border border-gray-300 px-3 py-2 outline-none
                         focus:border-sky-500 focus:ring-2 focus:ring-sky-200
                         user-invalid:border-red-500 user-invalid:ring-red-100" />
                <p class="mt-1 hidden text-sm text-red-600 peer-user-invalid:block">Please enter a valid email.</p>
              </div>
              <a href="#" class="group flex items-center justify-between rounded-xl border p-4 hover:border-sky-500">
                <span class="group-hover:text-sky-700">Hover this card</span>
                <span class="transition group-hover:translate-x-1">→</span>
              </a>
            </form>
          `,
        }),
        info(
          "الـ playground بيستخدم `@tailwindcss/browser` من CDN للتجربة بس — مايتستخدمش في production لأنه بيولّد الـ CSS في المتصفح وقت التشغيل.",
          "The playground uses `@tailwindcss/browser` from a CDN for experimentation only — never in production, as it generates CSS in the browser at runtime.",
        ),
        version(
          "v4: `user-valid:` و `user-invalid:` (بيظهروا بعد ما اليوزر يتفاعل مع الـ field مش من أول الصفحة)، `not-*` variant (`not-first:`)، `in-*` (زي group من غير ما تحط class على الأب)، و `inert:`. والـ `has-*` موجود من v3.4.",
          "v4: `user-valid:` and `user-invalid:` (applied after the user interacts, not on page load), the `not-*` variant (`not-first:`), `in-*` (group-like without a class on the parent) and `inert:`. `has-*` exists since v3.4.",
        ),
        mistake(
          "الـ `peer` لازم ييجي **قبل** العنصر اللي بيستايله في الـ DOM، لأن CSS sibling selectors (`~`) بتشتغل لقدام بس. لو حطيت رسالة الـ error فوق الـ input مش هتشتغل.",
          "`peer` must come **before** the element it styles in the DOM, because CSS sibling selectors (`~`) only look forward. Putting the error message above the input will not work.",
        ),
      ]),
      sec('dark-mode', t('الـ Dark mode', 'Dark mode'), [
        p(
          "الـ `dark:` variant بشكل افتراضي بيستخدم `prefers-color-scheme: dark` — يعني بيتبع إعدادات نظام التشغيل تلقائي. لو عايز زرار toggle في الموقع، لازم تغيّر الـ variant يعتمد على class أو attribute.",
          "By default the `dark:` variant uses `prefers-color-scheme: dark` — it follows the OS setting automatically. If you want an in-site toggle, redefine the variant to depend on a class or attribute.",
        ),
        code('html', `
          <div class="rounded-2xl bg-white p-6 text-gray-900 shadow dark:bg-gray-900 dark:text-gray-100 dark:shadow-none dark:ring-1 dark:ring-white/10">
            <h2 class="text-lg font-semibold">Wallet balance</h2>
            <p class="text-gray-500 dark:text-gray-400">EGP 1,250.00</p>
          </div>
        `),
        code('css', `
          @import "tailwindcss";

          /* v4: dark mode by class instead of media query */
          @custom-variant dark (&:where(.dark, .dark *));

          /* or by data attribute: <html data-theme="dark"> */
          /* @custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *)); */
        `, {
          notes: [
            [4, 'في v4 ده بيتعمل في الـ CSS. الـ `:where` بيخلي الـ specificity صفر.', 'In v4 this lives in CSS. `:where` keeps specificity at zero.'],
          ],
        }),
        code('javascript', `
          // run in <head> before paint to avoid a flash of the wrong theme
          const stored = localStorage.getItem('theme');           // 'light' | 'dark' | null
          const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
          document.documentElement.classList.toggle('dark', stored === 'dark' || (!stored && prefersDark));

          export function setTheme(theme) {
            if (theme === 'system') localStorage.removeItem('theme');
            else localStorage.setItem('theme', theme);
            document.documentElement.classList.toggle('dark',
              theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches));
          }
        `, {
          notes: [
            [1, 'لازم يتنفذ قبل الـ render وإلا هتشوف وميض أبيض (FOUC) لثانية.', 'Must run before rendering or you get a white flash (FOUC).'],
            [6, 'تلات اختيارات: light و dark و system — ده اللي اليوزرز متوقعينه.', 'Three options: light, dark and system — what users expect.'],
          ],
        }),
        table(
          [t('الجانب', 'Aspect'), 'Tailwind v4', 'Tailwind v3'],
          [t('الافتراضي', 'Default'), '`prefers-color-scheme`', '`darkMode: \'media\'`'],
          [t('Class toggle', 'Class toggle'), '`@custom-variant dark (&:where(.dark, .dark *));`', "`darkMode: 'class'` / `'selector'` in tailwind.config.js"],
          [t('المكان', 'Where'), t('ملف الـ CSS', 'CSS file'), 'tailwind.config.js'],
        ),
        best(
          "بدل ما تكتب `dark:` على كل عنصر، عرّف **semantic tokens** (`--color-surface`, `--color-fg`) وغيّر قيمهم في الـ dark mode مرة واحدة (هنشوف ده في [[tailwind-customization]]). كده `bg-surface` بيشتغل في الاتنين.",
          "Instead of writing `dark:` on every element, define **semantic tokens** (`--color-surface`, `--color-fg`) and change their values once for dark mode (see [[tailwind-customization]]). Then `bg-surface` works in both.",
        ),
        mistake(
          "إنك تعمل dark mode بعكس الألوان بس (`bg-black text-white`). الـ dark UI المريح بيستخدم رمادي غامق مش أسود صافي، و shadows أقل (بتتشال وبتتبدل بـ rings خفيفة)، وألوان أقل تشبّع.",
          "Doing dark mode by just inverting colors (`bg-black text-white`). Comfortable dark UIs use dark grays rather than pure black, fewer shadows (replaced by subtle rings) and less saturated colors.",
        ),
      ]),
      sec('real-form', t('مثال حقيقي: Login form كامل', 'Real example: a complete login form'), [
        code('html', `
          <form class="mx-auto w-full max-w-sm space-y-5 rounded-2xl bg-white p-8 shadow-lg dark:bg-gray-900 dark:ring-1 dark:ring-white/10">
            <h1 class="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Sign in</h1>

            <div class="space-y-1">
              <label for="email" class="text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
              <input id="email" type="email" required autocomplete="email"
                class="peer block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900
                       placeholder:text-gray-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 focus:outline-none
                       user-invalid:border-red-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
              <p class="hidden text-sm text-red-600 peer-user-invalid:block">Enter a valid email address.</p>
            </div>

            <label class="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <input type="checkbox" class="size-4 rounded accent-sky-600" /> Remember me
            </label>

            <button type="submit"
              class="w-full rounded-lg bg-sky-600 py-2.5 font-semibold text-white hover:bg-sky-700
                     focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600
                     disabled:opacity-50 aria-busy:cursor-wait">
              Sign in
            </button>
          </form>
        `, {
          notes: [
            [8, '`focus:outline-none` مقبول هنا لأننا بنعوّضه بـ ring واضح. ماتشيلش الـ outline من غير بديل.', '`focus:outline-none` is acceptable here because a clear ring replaces it. Never remove the outline without a substitute.'],
            [11, 'رسالة الـ error بتظهر بـ CSS بس، وده بيكمّل الـ native validation.', 'The error message appears with CSS only, complementing native validation.'],
            [20, '`aria-busy:` بيستايل الزرار لما تحط `aria-busy=\"true\"` وقت الـ submit.', '`aria-busy:` styles the button when you set `aria-busy=\"true\"` during submission.'],
          ],
        }),
        tip(
          "الـ `@tailwindcss/forms` plugin بيعمل reset لشكل الـ inputs عشان تبقى سهلة الاستايل. في v4 بتضيفه بـ `@plugin \"@tailwindcss/forms\";` في الـ CSS.",
          "The `@tailwindcss/forms` plugin resets input styles to make them easy to style. In v4 add it with `@plugin \"@tailwindcss/forms\";` in your CSS.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('إيه الفرق بين `focus:` و `focus-visible:`؟', 'What is the difference between `focus:` and `focus-visible:`?'),
        options: [
          t('مفيش فرق', 'None'),
          t('`focus-visible` بيظهر لما المتصفح يشوف إن الـ focus محتاج يبان (غالباً كيبورد)', '`focus-visible` applies when the browser decides focus should be visible (usually keyboard)'),
          t('`focus-visible` للـ inputs بس', '`focus-visible` is only for inputs'),
        ],
        answer: 1,
        explanation: t('ده بيخلّي الـ ring يظهر للكيبورد من غير ما يضايق اليوزر اللي بيدوس بالماوس.', 'It shows rings for keyboard users without bothering mouse users.'),
        difficulty: 'beginner',
      },
      {
        q: t('رسالة error بـ `peer-invalid:block` مش بتظهر. السبب الأرجح؟', 'An error message with `peer-invalid:block` never shows. Most likely cause?'),
        options: [t('الرسالة قبل الـ input في الـ DOM', 'The message is before the input in the DOM'), t('ناقص `group`', 'Missing `group`'), t('dark mode شغال', 'Dark mode is on')],
        answer: 0,
        explanation: t('الـ peer لازم يبقى أخ سابق.', 'The peer must be a preceding sibling.'),
        difficulty: 'intermediate',
      },
      {
        q: t('في Tailwind v4 إزاي تخلي `dark:` يعتمد على class `.dark`؟', 'In Tailwind v4, how do you make `dark:` depend on a `.dark` class?'),
        options: [
          t("`darkMode: 'class'` في tailwind.config.js", "`darkMode: 'class'` in tailwind.config.js"),
          t('`@custom-variant dark (&:where(.dark, .dark *));` في الـ CSS', '`@custom-variant dark (&:where(.dark, .dark *));` in CSS'),
          t('مش ممكن', 'Not possible'),
        ],
        answer: 1,
        explanation: t("`darkMode: 'class'` ده أسلوب v3. في v4 الـ config في الـ CSS.", "`darkMode: 'class'` in tailwind.config.js is the v3 approach; in v4 configuration lives in CSS."),
        difficulty: 'intermediate',
      },
    ],
    exercises: [
      {
        title: t('Pricing toggle من غير JavaScript', 'A pricing toggle without JavaScript'),
        difficulty: 'intermediate',
        requirements: [
          t('تلات labels فيها radio inputs (Basic / Pro / Team)', 'Three labels containing radio inputs (Basic / Pro / Team)'),
          t('الـ label المختار يبقى ليه border و background مختلفين', 'The selected label gets a distinct border and background'),
          t('يدعم dark mode و focus واضح للكيبورد', 'Supports dark mode and visible keyboard focus'),
        ],
        hints: [t('`has-checked:` على الـ label و `has-focus-visible:` للـ ring.', 'Use `has-checked:` on the label and `has-focus-visible:` for the ring.')],
        solution: {
          lang: 'html',
          code: `<fieldset class="grid gap-3 sm:grid-cols-3">
  <legend class="sr-only">Plan</legend>
  <label class="cursor-pointer rounded-xl border border-gray-200 p-4
                has-checked:border-sky-600 has-checked:bg-sky-50
                has-focus-visible:ring-2 has-focus-visible:ring-sky-500
                dark:border-gray-700 dark:has-checked:bg-sky-950">
    <input type="radio" name="plan" value="basic" class="sr-only" checked />
    <span class="block font-semibold">Basic</span>
    <span class="text-sm text-gray-500">EGP 0 / month</span>
  </label>
  <!-- repeat for Pro and Team -->
</fieldset>`,
        },
        explanation: t('الـ input مخفي بـ `sr-only` (لسه accessible)، والـ label بيتستايل من حالته عن طريق `:has()`.', 'The input is visually hidden with `sr-only` (still accessible) and the label is styled from its state via `:has()`.'),
      },
    ],
    interview: [
      {
        q: t('إزاي تعمل dark mode بـ toggle في Tailwind من غير flash؟', 'How do you implement a dark mode toggle in Tailwind without a flash?'),
        a: t(
          "غيّر الـ variant (`@custom-variant` في v4 أو `darkMode: 'class'` في v3)، وحط script صغير inline في الـ `<head>` يقرا الـ localStorage و `prefers-color-scheme` ويحط class `dark` على `<html>` قبل أول paint. والأفضل تستخدم semantic CSS variables عشان التغيير يبقى في مكان واحد.",
          "Redefine the variant (`@custom-variant` in v4 or `darkMode: 'class'` in v3), and add a small inline script in `<head>` that reads localStorage and `prefers-color-scheme` and sets the `dark` class on `<html>` before first paint. Prefer semantic CSS variables so the switch lives in one place.",
        ),
        level: 'mid',
        kind: 'scenario',
      },
      {
        q: t('اشرح `group` و `peer`.', 'Explain `group` and `peer`.'),
        a: t(
          "`group` على الأب و `group-hover:` على الأبناء بيتحوّل لـ `.group:hover .child`. `peer` على أخ سابق و `peer-checked:` على اللي بعده بيتحوّل لـ `.peer:checked ~ .x`. بيخلوك تعبر عن تفاعلات بين عناصر من غير JS.",
          "`group` on a parent with `group-hover:` on descendants compiles to `.group:hover .child`. `peer` on a preceding sibling with `peer-checked:` on a later one compiles to `.peer:checked ~ .x`. They express cross-element interactions without JS.",
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['tailwind-customization', 'tailwind-components-frameworks', 'tailwind-core-utilities', 'css'],
    realWorld: [
      t('Cards في e-commerce بيظهر عليها زرار \"أضف للسلة\" مع `group-hover`.', 'E-commerce cards revealing an \"Add to cart\" button with `group-hover`.'),
      t('Dashboards فيها theme switcher (light/dark/system).', 'Dashboards with a theme switcher (light/dark/system).'),
      t('Forms فيها validation بصري من غير JS بـ `user-invalid` و `peer`.', 'Forms with JS-free visual validation using `user-invalid` and `peer`.'),
    ],
  },

  // ───────────────────────── Customization ─────────────────────────
  {
    id: 'tailwind-customization',
    title: t('التخصيص: @theme و Arbitrary Values و Custom Utilities', 'Customization: @theme, Arbitrary Values and Custom Utilities'),
    summary: t(
      'إزاي تعمل design system بتاعك في Tailwind v4: الـ theme variables في `@theme` ونظام الـ namespaces، الـ semantic tokens للـ dark mode، الـ arbitrary values والـ properties، `@utility` و `@custom-variant` و `@plugin` — مع المقابل في v3.',
      'How to build your own design system in Tailwind v4: theme variables in `@theme` and its namespaces, semantic tokens for dark mode, arbitrary values and properties, `@utility`, `@custom-variant` and `@plugin` — with v3 equivalents.',
    ),
    difficulty: 'intermediate',
    minutes: 22,
    prerequisites: ['tailwind-setup', 'tailwind-states-dark-mode'],
    objectives: [
      t('تضيف وتغيّر design tokens بـ `@theme` وتفهم الـ namespaces', 'Add and override design tokens with `@theme` and understand namespaces'),
      t('تعمل semantic color tokens بتتغير في الـ dark mode', 'Create semantic color tokens that switch in dark mode'),
      t('تستخدم arbitrary values و arbitrary properties بحكمة', 'Use arbitrary values and arbitrary properties wisely'),
      t('تكتب custom utilities و variants و plugins في v4، وتعرف المقابل في v3', 'Write custom utilities, variants and plugins in v4 and know the v3 equivalents'),
    ],
    sections: [
      sec('theme', t('الـ @theme: الـ tokens بقت CSS variables', '@theme: tokens are now CSS variables'), [
        p(
          "في v4 مفيش `tailwind.config.js` بشكل افتراضي. الـ design tokens بتتعرّف جوه `@theme` في ملف الـ CSS. كل variable بيبدأ بـ **namespace** معروف بيولّد utilities: `--color-*` بيعمل `bg-*` و `text-*` و `border-*`...، `--font-*` بيعمل `font-*`، `--breakpoint-*` بيعمل variants زي `3xl:`. وفي نفس الوقت بيتحوّل لـ CSS variable حقيقي في `:root` تقدر تستخدمه في أي مكان.",
          "In v4 there is no `tailwind.config.js` by default. Design tokens are defined in `@theme` inside your CSS. Each variable starting with a known **namespace** generates utilities: `--color-*` creates `bg-*`, `text-*`, `border-*`…, `--font-*` creates `font-*`, `--breakpoint-*` creates variants like `3xl:`. Each also becomes a real CSS variable on `:root` you can use anywhere.",
        ),
        code('css', `
          @import "tailwindcss";

          @theme {
            --color-brand-50:  oklch(0.97 0.02 250);
            --color-brand-500: oklch(0.62 0.19 250);
            --color-brand-700: oklch(0.48 0.17 250);

            --font-display: "Cairo", "Inter", sans-serif;
            --breakpoint-3xl: 120rem;
            --radius-card: 1.25rem;
            --shadow-soft: 0 8px 30px -12px oklch(0 0 0 / 0.25);
            --animate-wiggle: wiggle 0.3s ease-in-out;

            @keyframes wiggle {
              0%, 100% { rotate: -3deg; }
              50% { rotate: 3deg; }
            }
          }
        `, {
          notes: [
            [4, '`--color-brand-500` بيولّد `bg-brand-500` و `text-brand-500` و `ring-brand-500`...', '`--color-brand-500` generates `bg-brand-500`, `text-brand-500`, `ring-brand-500`…'],
            [8, '`font-display` utility جديد.', 'A new `font-display` utility.'],
            [9, 'variant جديد: `3xl:grid-cols-6`.', 'A new variant: `3xl:grid-cols-6`.'],
            [10, '`rounded-card` — الـ namespace بتاع الـ border radius هو `--radius-*`.', '`rounded-card` — the border-radius namespace is `--radius-*`.'],
            [14, 'الـ keyframes جوه `@theme` بتطلع بس لو الـ animation اتستخدم.', 'Keyframes inside `@theme` are emitted only if the animation is used.'],
          ],
        }),
        table(
          ['Namespace', t('بيولّد', 'Generates'), t('مثال', 'Example')],
          ['`--color-*`', t('كل utilities الألوان', 'All color utilities'), '`bg-brand-500`'],
          ['`--font-*`', '`font-*` (family)', '`font-display`'],
          ['`--text-*`', t('أحجام الخط', 'Font sizes'), '`text-hero`'],
          ['`--spacing`', t('الـ scale كله (قيمة واحدة × رقم)', 'The whole scale (one value × n)'), '`p-4` = `calc(var(--spacing) * 4)`'],
          ['`--breakpoint-*`', t('responsive variants', 'Responsive variants'), '`3xl:`'],
          ['`--radius-*`', '`rounded-*`', '`rounded-card`'],
          ['`--shadow-*`', '`shadow-*`', '`shadow-soft`'],
          ['`--animate-*`', '`animate-*`', '`animate-wiggle`'],
        ),
        code('css', `
          @theme {
            --color-*: initial;          /* wipe ALL default colors */
            --color-white: #fff;
            --color-ink: oklch(0.2 0.02 260);
            --color-brand: oklch(0.62 0.19 250);
          }
        `, {
          notes: [[2, '`initial` بيمسح الـ namespace كله — مفيد لو عايز palette محدودة ومحدش يستخدم `bg-pink-500` بالغلط.', '`initial` clears the whole namespace — useful for a restricted palette so nobody uses `bg-pink-500` by accident.']],
        }),
      ]),
      sec('semantic-tokens', t('الـ Semantic tokens والـ dark mode', 'Semantic tokens and dark mode'), [
        p(
          "الأسماء زي `gray-900` بتوصف **اللون**، مش **وظيفته**. في design system حقيقي بتعرّف tokens زي `surface` و `fg` و `muted` و `primary`، وبتغيّر قيمتهم في الـ dark mode من مكان واحد. الـ `@theme inline` بيخلّي الـ utility تشاور على الـ variable بتاعك مباشرة.",
          "Names like `gray-900` describe the **color**, not its **role**. In a real design system you define tokens such as `surface`, `fg`, `muted` and `primary`, and change their values for dark mode in one place. `@theme inline` makes the utility reference your variable directly.",
        ),
        code('css', `
          @import "tailwindcss";
          @custom-variant dark (&:where(.dark, .dark *));

          :root {
            --surface: oklch(1 0 0);
            --fg: oklch(0.21 0.02 260);
            --muted: oklch(0.55 0.02 260);
            --primary: oklch(0.62 0.19 250);
          }
          .dark {
            --surface: oklch(0.2 0.02 260);
            --fg: oklch(0.96 0.01 260);
            --muted: oklch(0.7 0.02 260);
            --primary: oklch(0.72 0.16 250);
          }

          @theme inline {
            --color-surface: var(--surface);
            --color-fg: var(--fg);
            --color-muted: var(--muted);
            --color-primary: var(--primary);
          }
        `, {
          notes: [
            [10, 'في الـ dark mode بتغيّر القيم بس — مفيش `dark:` في الـ HTML.', 'For dark mode you change values only — no `dark:` in the HTML.'],
            [17, '`inline` بيخلّي `bg-surface` يبقى `background-color: var(--surface)` مباشرة، فالـ override بتاع `.dark` بيشتغل صح.', '`inline` makes `bg-surface` emit `background-color: var(--surface)` directly, so the `.dark` override resolves correctly.'],
          ],
        }),
        code('html', `
          <article class="rounded-card bg-surface p-6 text-fg shadow-soft">
            <h3 class="font-display text-xl">Koshary Express</h3>
            <p class="text-muted">Delivery in 25 min</p>
            <button class="mt-4 rounded-lg bg-primary px-4 py-2 text-white">Order</button>
          </article>
        `),
        info(
          "ده بالظبط الأسلوب اللي shadcn/ui بيستخدمه: CSS variables لكل token و `@theme inline` يربطها بـ utilities.",
          "This is exactly the approach shadcn/ui uses: CSS variables per token and `@theme inline` mapping them to utilities.",
        ),
      ]),
      sec('arbitrary', t('الـ Arbitrary values والـ properties', 'Arbitrary values and properties'), [
        p(
          "لما تحتاج قيمة مش موجودة في الـ scale (pixel-perfect من التصميم مثلاً)، استخدم الأقواس المربعة. وتقدر حتى تكتب أي CSS property مش ليها utility.",
          "When you need a value outside the scale (a pixel-perfect design value, for instance), use square brackets. You can even write any CSS property that has no utility.",
        ),
        code('html', `
          <div class="top-[117px] w-[calc(100%-2rem)] bg-[#1da1f2] grid-cols-[200px_1fr_auto]"></div>

          <div class="bg-(--brand-color) text-(length:--hero-size)"></div>

          <div class="[mask-type:luminance] hover:[mask-type:alpha]"></div>

          <ul class="[&>li]:py-2 [&>li:not(:last-child)]:border-b"></ul>

          <div class="[@supports(display:grid)]:grid"></div>
        `, {
          notes: [
            [1, 'المسافات في الـ arbitrary value بتتكتب `_`. `calc` لازم يبقى من غير spaces حوالين `-`؟ لأ — Tailwind بيضيفها لوحده.', 'Spaces inside arbitrary values are written as `_`. Tailwind adds the required spaces around operators in `calc` automatically.'],
            [3, 'v4: `bg-(--x)` اختصار لـ `bg-[var(--x)]`. الـ `length:` type hint عشان `text-` ممكن يبقى لون أو حجم.', 'v4: `bg-(--x)` is shorthand for `bg-[var(--x)]`. The `length:` type hint disambiguates since `text-` can be color or size.'],
            [5, 'arbitrary property: أي CSS property حتى لو مالهاش utility.', 'Arbitrary property: any CSS property, even without a utility.'],
            [7, 'arbitrary variant: selector مخصوص. استخدمه بحذر.', 'Arbitrary variant: a custom selector. Use sparingly.'],
          ],
        }),
        warn(
          "Tailwind بيقرا الـ classes كـ **نص** من ملفاتك — مابينفذش الكود. فـ `bg-[${color}]` أو `\\`text-${size}\\`` مش هيشتغلوا لأن الـ class الكامل مش مكتوب في أي حتة. استخدم map من classes كاملة أو CSS variable: `style={{ '--c': color }}` مع `bg-(--c)`.",
          "Tailwind scans your files as **plain text** — it does not execute code. So dynamically built classes like `bg-[${color}]` will not work because the full class name never appears. Use a map of complete class names, or a CSS variable: `style={{ '--c': color }}` with `bg-(--c)`.",
        ),
        mistake(
          "الإفراط في الـ arbitrary values (`mt-[13px]`, `text-[#334]`) بيبوّظ الـ design system — الـ spacing والألوان بتبقى عشوائية. لو استخدمت نفس القيمة مرتين، حطها في `@theme`.",
          "Overusing arbitrary values (`mt-[13px]`, `text-[#334]`) erodes the design system — spacing and colors become random. If you use a value twice, put it in `@theme`.",
        ),
      ]),
      sec('custom-utilities', t('Custom utilities و variants و plugins', 'Custom utilities, variants and plugins'), [
        code('css', `
          @import "tailwindcss";
          @plugin "@tailwindcss/typography";
          @source "../node_modules/@acme/ui";

          @utility content-auto {
            content-visibility: auto;
          }

          @utility scrollbar-hidden {
            scrollbar-width: none;
            &::-webkit-scrollbar { display: none; }
          }

          @utility tab-* {
            tab-size: --value(integer);
          }

          @custom-variant pointer-coarse (@media (pointer: coarse));
          @custom-variant theme-midnight (&:where([data-theme=midnight] *));
        `, {
          notes: [
            [2, '`@plugin` بيحمّل plugin JS (زي `prose` من typography).', '`@plugin` loads a JS plugin (such as `prose` from typography).'],
            [3, '`@source` بيضيف مكان يتعمله scan — مثلاً مكتبة UI في node_modules.', '`@source` adds a path to scan — e.g. a UI library in node_modules.'],
            [5, '`@utility` بيعمل utility حقيقي بيشتغل مع كل الـ variants (`hover:content-auto`, `md:...`).', '`@utility` creates a real utility that works with every variant (`hover:content-auto`, `md:…`).'],
            [14, 'functional utility: `tab-4` و `tab-8` — الـ `--value()` بيقرا الرقم.', 'Functional utility: `tab-4`, `tab-8` — `--value()` parses the number.'],
            [18, 'variant جديد: `pointer-coarse:p-4` يكبّر الأهداف على الموبايل.', 'A new variant: `pointer-coarse:p-4` enlarges touch targets.'],
          ],
        }),
        table(
          [t('المهمة', 'Task'), 'v4 (CSS-first)', 'v3 (tailwind.config.js)'],
          [t('ألوان وخطوط', 'Colors and fonts'), '`@theme { --color-x: … }`', '`theme.extend.colors`'],
          [t('custom utility', 'Custom utility'), '`@utility name { … }`', '`@layer utilities { .name {…} }` or plugin'],
          [t('custom variant', 'Custom variant'), '`@custom-variant`', '`addVariant` in a plugin'],
          [t('plugin', 'Plugin'), '`@plugin "pkg";`', '`plugins: [require(\'pkg\')]`'],
          [t('مسارات الـ scan', 'Scan paths'), t('تلقائي + `@source`', 'Automatic + `@source`'), '`content: [...]`'],
          [t('config JS قديم', 'Legacy JS config'), '`@config "./tailwind.config.js";`', t('الافتراضي', 'Default')],
        ),
        version(
          "v4 لسه بيدعم `tailwind.config.js` عن طريق `@config` عشان الـ migration، بس الطريقة الموصى بيها CSS-first. وخلي بالك إن `corePlugins` و `safelist` و `separator` مش مدعومين في v4 — بدل الـ safelist استخدم `@source inline(\"…\")` (v4.1+).",
          "v4 still supports `tailwind.config.js` via `@config` for migration, but CSS-first is recommended. Note that `corePlugins`, `safelist` and `separator` are not supported in v4 — instead of safelist use `@source inline(\"…\")` (v4.1+).",
        ),
        best(
          "رتّب ملف الـ CSS كده: `@import` → `@plugin`/`@source` → `@custom-variant` → `@theme` → `@utility` → `@layer base` (لو محتاج). خلي الـ theme هو المصدر الوحيد للـ tokens عشان الفريق كله يشتغل بنفس اللغة.",
          "Order your CSS file: `@import` → `@plugin`/`@source` → `@custom-variant` → `@theme` → `@utility` → `@layer base` (if needed). Keep the theme as the single source of tokens so the whole team speaks the same language.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`--color-brand-500` جوه `@theme` بيعمل إيه؟', 'What does `--color-brand-500` inside `@theme` do?'),
        options: [
          t('CSS variable بس', 'Only a CSS variable'),
          t('utilities زي `bg-brand-500` + CSS variable على `:root`', 'Utilities like `bg-brand-500` plus a CSS variable on `:root`'),
          t('بيغيّر لون الـ links', 'Changes link color'),
        ],
        answer: 1,
        explanation: t('الـ namespace `--color-*` بيولّد كل utilities الألوان.', 'The `--color-*` namespace generates all color utilities.'),
        difficulty: 'beginner',
      },
      {
        q: t("ليه `className={\\`bg-${color}-500\\`}` مش بيشتغل؟", 'Why does a dynamically built `bg-${color}-500` class not work?'),
        options: [
          t('عشان Tailwind بيعمل scan للنص وماشافش الـ class الكامل', 'Because Tailwind scans text and never sees the full class'),
          t('عشان React بيمنعه', 'Because React forbids it'),
          t('عشان v4 مابيدعمش الألوان', 'Because v4 does not support colors'),
        ],
        answer: 0,
        explanation: t('اكتب الـ classes كاملة في map أو استخدم CSS variable.', 'Write full classes in a map or use a CSS variable.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه المقابل في v4 لـ `theme.extend.colors` في v3؟', 'What is the v4 equivalent of v3\'s `theme.extend.colors`?'),
        options: [t('`@theme { --color-*: … }`', '`@theme { --color-*: … }`'), t('`@apply`', '`@apply`'), t('`@layer components`', '`@layer components`')],
        answer: 0,
        explanation: t('الـ tokens بقت CSS variables جوه `@theme`.', 'Tokens are CSS variables inside `@theme`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Theme لـ brand مع dark mode', 'A brand theme with dark mode'),
        difficulty: 'intermediate',
        requirements: [
          t('tokens: `surface` و `fg` و `primary` و `primary-fg` بقيم light و dark', 'Tokens `surface`, `fg`, `primary` and `primary-fg` with light and dark values'),
          t('خط `font-brand` و radius `rounded-btn`', 'A `font-brand` font and a `rounded-btn` radius'),
          t('utility اسمه `focus-ring` بيعمل outline موحّد', 'A `focus-ring` utility for a consistent outline'),
        ],
        solution: {
          lang: 'css',
          code: `@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

:root { --surface: oklch(0.99 0 0); --fg: oklch(0.22 0.02 260);
        --primary: oklch(0.55 0.2 145); --primary-fg: oklch(0.99 0 0); }
.dark { --surface: oklch(0.18 0.01 260); --fg: oklch(0.95 0.01 260);
        --primary: oklch(0.7 0.17 145); --primary-fg: oklch(0.15 0.02 145); }

@theme inline {
  --color-surface: var(--surface);
  --color-fg: var(--fg);
  --color-primary: var(--primary);
  --color-primary-fg: var(--primary-fg);
}

@theme {
  --font-brand: "Cairo", system-ui, sans-serif;
  --radius-btn: 0.75rem;
}

@utility focus-ring {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

/* usage: <button class="rounded-btn bg-primary text-primary-fg font-brand focus-visible:focus-ring"> */`,
        },
        explanation: t('القيم بتتغير من `.dark` بس، والـ utilities ثابتة. والـ `@utility` بيشتغل مع `focus-visible:` تلقائي.', 'Values change only under `.dark` while utilities stay the same; `@utility` works with `focus-visible:` automatically.'),
      },
    ],
    interview: [
      {
        q: t('إيه أكبر تغيير في الـ configuration بين Tailwind v3 و v4؟', 'What is the biggest configuration change between Tailwind v3 and v4?'),
        a: t(
          "v4 بقى CSS-first: الـ tokens بتتعرّف في `@theme` كـ CSS variables بدل `tailwind.config.js`، الـ content detection تلقائي بدل `content: []`، الـ plugins بـ `@plugin`، والـ custom utilities بـ `@utility`. وكل الـ tokens بقت متاحة كـ CSS variables في الـ runtime.",
          "v4 is CSS-first: tokens are defined in `@theme` as CSS variables instead of `tailwind.config.js`, content detection is automatic instead of `content: []`, plugins use `@plugin` and custom utilities use `@utility`. All tokens are also available as runtime CSS variables.",
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('إمتى تستخدم arbitrary value وإمتى تضيف token؟', 'When do you use an arbitrary value vs adding a token?'),
        a: t(
          "arbitrary value لحالة واحدة فعلاً (offset لـ illustration مثلاً). لو القيمة اتكررت أو ليها معنى في التصميم (لون brand، radius الكروت) تبقى token في `@theme` عشان الاتساق وسهولة التغيير.",
          "An arbitrary value for a genuine one-off (an illustration offset, say). If the value repeats or carries design meaning (brand color, card radius), make it a token in `@theme` for consistency and easy change.",
        ),
        level: 'junior',
        kind: 'concept',
      },
    ],
    related: ['tailwind-setup', 'tailwind-states-dark-mode', 'tailwind-components-frameworks', 'css'],
    realWorld: [
      t('Design systems في الشركات: tokens في ملف CSS مشترك بين كل الـ apps.', 'Company design systems: tokens in a shared CSS file across apps.'),
      t('White-label apps: نفس الكود، والـ brand بيتغير بتغيير الـ CSS variables بس.', 'White-label apps: same code, brand changed by swapping CSS variables.'),
      t('shadcn/ui و الـ themes بتاعته مبنية على `@theme inline`.', 'shadcn/ui and its themes are built on `@theme inline`.'),
    ],
  },

  // ───────────────────────── Components & frameworks ─────────────────────────
  {
    id: 'tailwind-components-frameworks',
    title: t('Components قابلة لإعادة الاستخدام و Tailwind مع React و Angular', 'Reusable Components and Tailwind with React and Angular'),
    summary: t(
      'إزاي تتعامل مع التكرار: components بدل `@apply`، الـ conditional classes بـ `clsx` و `tailwind-merge` و `cva`، Tailwind مع React و Angular عملياً، ومقارنة مع Bootstrap و CSS العادي.',
      'How to handle repetition: components over `@apply`, conditional classes with `clsx`, `tailwind-merge` and `cva`, Tailwind with React and Angular in practice, and a comparison with Bootstrap and plain CSS.',
    ),
    difficulty: 'intermediate',
    minutes: 24,
    prerequisites: ['tailwind-customization'],
    objectives: [
      t('تختار بين component و `@apply` و loops لتقليل التكرار', 'Choose between components, `@apply` and loops to reduce duplication'),
      t('تبني Button component بـ variants باستخدام `cva` و `twMerge`', 'Build a Button with variants using `cva` and `twMerge`'),
      t('تركّب وتستخدم Tailwind في مشروع Angular', 'Set up and use Tailwind in an Angular project'),
      t('تقارن Tailwind بـ Bootstrap و CSS العادي وتختار حسب المشروع', 'Compare Tailwind with Bootstrap and plain CSS and choose per project'),
    ],
    sections: [
      sec('reuse', t('التكرار: component مش @apply', 'Duplication: components, not @apply'), [
        p(
          "أول اعتراض على Tailwind: \"الـ classes بتتكرر\". بس لو بتستخدم React أو Angular، الحل الطبيعي إنك تعمل **component** — الـ markup والـ classes بيتكتبوا مرة واحدة. الـ `@apply` بيرجّعك لكتابة CSS classes بأسماء ومشاكلها (dead CSS، تسمية، specificity)، فخليه لحالات محدودة: styles لـ HTML مش في إيدك (markdown، CMS) أو third-party widgets.",
          "The first objection to Tailwind: \"classes repeat.\" But if you use React or Angular, the natural fix is a **component** — markup and classes written once. `@apply` brings back named CSS classes and their problems (dead CSS, naming, specificity), so keep it for limited cases: HTML you do not control (markdown, CMS) or third-party widgets.",
        ),
        table(
          [t('الأسلوب', 'Approach'), t('مناسب لـ', 'Good for'), t('ملاحظات', 'Notes')],
          [t('Loop في الـ template', 'Loop in the template'), t('عناصر متكررة في نفس المكان', 'Repeated elements in one place'), t('أسهل حل', 'Simplest fix')],
          [t('Component', 'Component'), t('UI بيتكرر في أكتر من صفحة', 'UI reused across pages'), t('الحل الأساسي', 'The default answer')],
          ['`@apply`', t('HTML مش في إيدك', 'HTML you do not control'), t('بحذر', 'Use sparingly')],
          ['`@utility`', t('property واحدة ناقصة', 'A missing single-purpose utility'), t('بيشتغل مع الـ variants', 'Works with variants')],
        ),
        code('css', `
          @import "tailwindcss";

          @layer components {
            .prose-cms a { @apply font-medium text-sky-700 underline-offset-2 hover:underline; }
            .prose-cms h2 { @apply mt-8 text-2xl font-bold; }
          }
        `, {
          notes: [[4, '`@apply` مناسب هنا: الـ HTML جاي من CMS ومانقدرش نحط classes عليه.', '`@apply` fits here: the HTML comes from a CMS so we cannot add classes to it.']],
        }),
        warn(
          "في v4، لو بتستخدم `@apply` جوه `<style>` في component (Vue/Svelte/Angular styleUrl) أو CSS module، لازم تضيف `@reference \"../app.css\";` في أوله عشان يعرف الـ theme بتاعك من غير ما يكرر الـ CSS كله.",
          "In v4, when using `@apply` inside a component `<style>` block (Vue/Svelte/Angular styleUrl) or a CSS module, add `@reference \"../app.css\";` at the top so it knows your theme without duplicating all the CSS.",
        ),
      ]),
      sec('conditional-classes', t('الـ Conditional classes: clsx و tailwind-merge و cva', 'Conditional classes: clsx, tailwind-merge and cva'), [
        p(
          "مشكلتين حقيقيتين: (1) تركيب classes بشروط بالـ template strings بيبقى مكركب. (2) لو الـ component فيه `px-4` والـ parent بعت `px-6`، الاتنين بيبقوا في الـ class، واللي بيكسب هو اللي **متأخر في الـ CSS** مش اللي متأخر في الـ class attribute — يعني نتيجة مش متوقعة. `clsx` بيحل الأولى، و `tailwind-merge` بيحل التانية بإنه يشيل الـ class المتعارض.",
          "Two real problems: (1) composing classes conditionally with template strings gets messy; (2) if a component has `px-4` and the parent passes `px-6`, both end up in the class, and the winner is whichever comes **later in the CSS**, not later in the attribute — unpredictable. `clsx` solves the first; `tailwind-merge` solves the second by removing the conflicting class.",
        ),
        code('typescript', `
          // lib/cn.ts — the famous helper (used by shadcn/ui)
          import { clsx, type ClassValue } from 'clsx';
          import { twMerge } from 'tailwind-merge';

          export function cn(...inputs: ClassValue[]) {
            return twMerge(clsx(inputs));
          }

          cn('px-4 py-2', isActive && 'bg-sky-600', { 'opacity-50': disabled }, 'px-6');
          // → 'py-2 bg-sky-600 opacity-50 px-6'   (px-4 removed)
        `, {
          notes: [
            [6, '`clsx` بيشيل الـ falsy ويجمّع، و `twMerge` بيحل التعارضات (آخر واحد يكسب).', '`clsx` drops falsy values and joins; `twMerge` resolves conflicts (last wins).'],
            [9, 'بيقبل strings و booleans و objects و arrays.', 'Accepts strings, booleans, objects and arrays.'],
          ],
          output: "'py-2 bg-sky-600 opacity-50 px-6'",
        }),
        h('Variants بـ cva', 'Variants with cva'),
        code('tsx', `
          import { cva, type VariantProps } from 'class-variance-authority';
          import { cn } from '@/lib/cn';
          import type { ComponentProps } from 'react';

          const button = cva(
            'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50',
            {
              variants: {
                intent: {
                  primary: 'bg-sky-600 text-white hover:bg-sky-700 focus-visible:outline-sky-600',
                  secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-100',
                  danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600',
                },
                size: { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4', lg: 'h-12 px-6 text-lg' },
              },
              defaultVariants: { intent: 'primary', size: 'md' },
            },
          );

          type ButtonProps = ComponentProps<'button'> & VariantProps<typeof button>;

          export function Button({ intent, size, className, ...props }: ButtonProps) {
            return <button className={cn(button({ intent, size }), className)} {...props} />;
          }

          // <Button intent="danger" size="sm" className="w-full">Delete</Button>
        `, {
          notes: [
            [5, 'الـ base classes اللي في كل الـ variants.', 'Base classes shared by every variant.'],
            [20, '`VariantProps` بيستخرج `intent?: \'primary\' | \'secondary\' | \'danger\'` تلقائي — typed بالكامل.', '`VariantProps` extracts `intent?: \'primary\' | \'secondary\' | \'danger\'` automatically — fully typed.'],
            [23, '`cn` بيخلّي الـ `className` اللي جاي من بره يكسب على الـ defaults.', '`cn` lets an external `className` override the defaults.'],
          ],
        }),
        tip(
          "ثبّت Prettier plugin `prettier-plugin-tailwindcss` عشان يرتّب الـ classes بترتيب ثابت، وفعّل Tailwind IntelliSense في VS Code. ولو بتستخدم `cn` أو `cva`، ضيفهم لـ `classFunctions` في الإعدادات عشان الـ autocomplete يشتغل جواهم.",
          "Install `prettier-plugin-tailwindcss` for consistent class ordering and enable Tailwind IntelliSense in VS Code. If you use `cn` or `cva`, add them to the `classFunctions` setting so autocomplete works inside them.",
        ),
      ]),
      sec('react', t('Tailwind مع React', 'Tailwind with React'), [
        p(
          "في [[react|React]] بتستخدم `className` بدل `class`، والـ setup هو نفس Vite plugin اللي شفناه في [[tailwind-setup]]. أهم قاعدة: الـ classes لازم تبقى **strings كاملة** في الكود عشان الـ scanner يلاقيها.",
          "In [[react|React]] you use `className` instead of `class`, and the setup is the same Vite plugin from [[tailwind-setup]]. The key rule: classes must appear as **complete strings** in the code so the scanner finds them.",
        ),
        code('tsx', `
          type Status = 'pending' | 'paid' | 'cancelled';

          const statusStyles: Record<Status, string> = {
            pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
            paid: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
            cancelled: 'bg-gray-100 text-gray-600 line-through',
          };

          export function StatusBadge({ status }: { status: Status }) {
            return (
              <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium', statusStyles[status])}>
                {status}
              </span>
            );
          }

          // ❌ never: className={\`bg-\${color}-100\`}
        `, {
          notes: [
            [3, 'map من classes كاملة — Tailwind هيلاقيها كلها، و TypeScript بيضمن إن كل status ليه style.', 'A map of complete classes — Tailwind finds them all, and TypeScript ensures each status has a style.'],
            [17, 'الـ class ده مش هيتولد لأنه مش مكتوب كامل في أي مكان.', 'This class is never generated because it never appears in full.'],
          ],
        }),
      ]),
      sec('angular', t('Tailwind مع Angular', 'Tailwind with Angular'), [
        p(
          "في [[angular|Angular]] (v17+ بالـ application builder القائم على esbuild)، Tailwind v4 بيشتغل عن طريق PostCSS. الـ CLI بيقرا ملف `.postcssrc.json` تلقائي.",
          "In [[angular|Angular]] (v17+ with the esbuild-based application builder), Tailwind v4 works via PostCSS. The CLI picks up a `.postcssrc.json` file automatically.",
        ),
        code('bash', `
          npm install tailwindcss @tailwindcss/postcss postcss
        `),
        code('json', `
          // .postcssrc.json
          { "plugins": { "@tailwindcss/postcss": {} } }
        `),
        code('css', `
          /* src/styles.css */
          @import "tailwindcss";
        `),
        code('typescript', `
          import { Component, input, computed } from '@angular/core';

          @Component({
            selector: 'app-alert',
            template: \`
              <div role="alert" class="flex gap-3 rounded-lg border p-4" [class]="toneClasses()">
                <ng-content />
              </div>
            \`,
          })
          export class AlertComponent {
            tone = input<'info' | 'error'>('info');
            toneClasses = computed(() =>
              this.tone() === 'error'
                ? 'border-red-300 bg-red-50 text-red-800'
                : 'border-sky-300 bg-sky-50 text-sky-800',
            );
          }

          // template usage: <app-alert tone="error">Payment failed</app-alert>
          // or per-class binding: [class.opacity-50]="disabled()"
        `, {
          notes: [
            [6, 'الـ `[class]` binding بيضيف على الـ static classes ومابيمسحهاش (من Angular 9 وطالع).', 'The `[class]` binding merges with static classes rather than replacing them (Angular 9+).'],
            [12, 'signal input (Angular 17.1+) و `computed` بيرجّع string كامل — الـ scanner هيلاقيه في ملف الـ .ts.', 'A signal input (Angular 17.1+) and `computed` returning complete strings — the scanner finds them in the .ts file.'],
            [22, '`[class.opacity-50]` لـ class واحد بشرط. مع classes فيها `/` أو `:` الأسهل تستخدم `[class]` أو `[ngClass]`.', '`[class.opacity-50]` toggles one class. For classes containing `/` or `:` prefer `[class]` or `[ngClass]`.'],
          ],
        }),
        info(
          "الـ component styles في Angular معزولة بالـ view encapsulation، لكن الـ utilities بتيجي من `styles.css` الـ global فبتشتغل في كل الـ templates. لو استخدمت `@apply` في `styleUrl` بتاع component، افتكر `@reference`.",
          "Angular component styles are encapsulated, but utilities come from the global `styles.css`, so they work in every template. If you use `@apply` in a component's `styleUrl`, remember `@reference`.",
        ),
      ]),
      sec('comparison', t('Tailwind مقابل Bootstrap مقابل CSS العادي', 'Tailwind vs Bootstrap vs plain CSS'), [
        table(
          [t('المعيار', 'Criterion'), 'Tailwind', 'Bootstrap', t('CSS عادي / Modules', 'Plain CSS / Modules')],
          [t('الفلسفة', 'Philosophy'), 'Utility-first', t('Components جاهزة', 'Ready-made components'), t('انت بتكتب كل حاجة', 'You write everything')],
          [t('شكل افتراضي', 'Default look'), t('مفيش — انت بتصمم', 'None — you design'), t('شكل Bootstrap معروف', 'Recognizable Bootstrap look'), t('مفيش', 'None')],
          [t('حجم الـ CSS', 'CSS size'), t('صغير (اللي اتستخدم بس)', 'Small (only what is used)'), t('كبير لو مستوردتهوش selective', 'Large unless imported selectively'), t('بيكبر مع الوقت', 'Grows over time')],
          [t('JS', 'JS'), t('مفيش', 'None'), t('فيه (modals, dropdowns)', 'Included (modals, dropdowns)'), t('مفيش', 'None')],
          [t('التخصيص', 'Customization'), t('سهل جداً (@theme)', 'Very easy (@theme)'), t('Sass variables — أصعب للتصميم المختلف', 'Sass variables — harder for unique designs'), t('كامل', 'Total')],
          [t('منحنى التعلم', 'Learning curve'), t('حفظ الأسماء', 'Memorizing names'), t('سهل للبداية', 'Easy to start'), t('محتاج خبرة architecture', 'Needs architecture skill')],
          [t('مناسب لـ', 'Best for'), t('design مخصص و design systems', 'Custom designs and design systems'), t('admin panels سريعة و prototypes', 'Quick admin panels and prototypes'), t('مواقع صغيرة أو animations معقدة', 'Small sites or complex animations')],
        ),
        diagram(t(`
          flowchart TD
            Q{"عندك design مخصص؟"} -- "لأ، محتاج حاجة جاهزة بسرعة" --> B["Bootstrap أو component library"]
            Q -- "أيوه" --> F{"بتستخدم framework بـ components؟"}
            F -- "أيوه" --> T["Tailwind + component library headless"]
            F -- "لأ، موقع صغير" --> C["CSS عادي أو Tailwind"]
        `, `
          flowchart TD
            Q{"Custom design?"} -- "no, need something ready fast" --> B["Bootstrap or a component library"]
            Q -- "yes" --> F{"Component-based framework?"}
            F -- "yes" --> T["Tailwind + headless component library"]
            F -- "no, small site" --> C["Plain CSS or Tailwind"]
        `), t('شجرة قرار مبسطة.', 'A simplified decision tree.')),
        best(
          "الـ combo الشائع في 2025–2026: Tailwind للـ styling + مكتبة headless (Radix، React Aria، Angular CDK، أو shadcn/ui) للـ behavior والـ accessibility. كده بتاخد design مخصص من غير ما تعيد كتابة focus trapping و keyboard navigation.",
          "The common combo in 2025–2026: Tailwind for styling + a headless library (Radix, React Aria, Angular CDK or shadcn/ui) for behavior and accessibility. You get a custom design without re-implementing focus trapping and keyboard navigation.",
        ),
        mistake(
          "إنك تعمل `@apply` لكل component عشان \"الـ HTML يبقى نضيف\". كده رجعت لـ CSS عادي بخطوة build زيادة، وخسرت ميزة إنك تشوف الـ styles في الـ markup.",
          "Using `@apply` for every component so \"the HTML stays clean\". You are back to plain CSS with an extra build step, and you lose seeing styles in the markup.",
        ),
      ]),
    ],
    quiz: [
      {
        q: t('`twMerge(\'px-4 py-2\', \'px-6\')` بيرجّع إيه؟', 'What does `twMerge(\'px-4 py-2\', \'px-6\')` return?'),
        options: [t("`'px-4 py-2 px-6'`", "`'px-4 py-2 px-6'`"), t("`'py-2 px-6'`", "`'py-2 px-6'`"), t("`'px-6'`", "`'px-6'`")],
        answer: 1,
        explanation: t('بيشيل الـ class المتعارض الأقدم.', 'It removes the earlier conflicting class.'),
        difficulty: 'intermediate',
      },
      {
        q: t('إيه الحل الموصى بيه لتكرار نفس الـ classes على buttons في تطبيق React؟', 'What is the recommended fix for repeated button classes in a React app?'),
        options: [t('`@apply` في class `.btn`', '`@apply` in a `.btn` class'), t('Button component', 'A Button component'), t('inline styles', 'Inline styles')],
        answer: 1,
        explanation: t('الـ component هو وحدة إعادة الاستخدام الطبيعية.', 'The component is the natural unit of reuse.'),
        difficulty: 'beginner',
      },
      {
        q: t('في Angular مع Tailwind v4، إيه الملف اللي بيفعّل الـ plugin؟', 'In Angular with Tailwind v4, which file enables the plugin?'),
        options: [t('`.postcssrc.json`', '`.postcssrc.json`'), t('`angular.json` بس', 'Only `angular.json`'), t('`tailwind.config.js` إجباري', 'A mandatory `tailwind.config.js`')],
        answer: 0,
        explanation: t('الـ builder بيقرا الـ PostCSS config ويستخدم `@tailwindcss/postcss`.', 'The builder reads the PostCSS config and uses `@tailwindcss/postcss`.'),
        difficulty: 'beginner',
      },
    ],
    exercises: [
      {
        title: t('Input component بـ variants', 'An Input component with variants'),
        difficulty: 'intermediate',
        requirements: [
          t('`cva` بـ `size` (sm/md) و `state` (default/error)', '`cva` with `size` (sm/md) and `state` (default/error)'),
          t('يقبل كل props بتاعة `<input>` و `className` بيعمل override', 'Accepts all `<input>` props and a `className` that overrides'),
          t('يدعم dark mode و `aria-invalid`', 'Supports dark mode and `aria-invalid`'),
        ],
        solution: {
          lang: 'tsx',
          code: `import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

const input = cva(
  'block w-full rounded-lg border bg-white text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 dark:bg-gray-900 dark:text-white',
  {
    variants: {
      size: { sm: 'h-8 px-2 text-sm', md: 'h-10 px-3' },
      state: {
        default: 'border-gray-300 focus:border-sky-500 focus:ring-sky-500/30 dark:border-gray-700',
        error: 'border-red-500 focus:ring-red-500/30',
      },
    },
    defaultVariants: { size: 'md', state: 'default' },
  },
);

type InputProps = Omit<ComponentProps<'input'>, 'size'> & VariantProps<typeof input>;

export function Input({ size, state, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={state === 'error' || undefined}
      className={cn(input({ size, state }), className)}
      {...props}
    />
  );
}`,
        },
        explanation: t('الـ `Omit<..., \'size\'>` ضروري لأن `<input>` عنده attribute اسمه `size` نوعه number بيتعارض مع الـ variant.', '`Omit<..., \'size\'>` is required because `<input>` has a numeric `size` attribute that conflicts with the variant.'),
      },
    ],
    interview: [
      {
        q: t('إيه رأيك في `@apply`؟', 'What is your view on `@apply`?'),
        a: t(
          "أداة مفيدة لحالات محدودة (HTML من CMS، تعديل third-party)، بس مش طريقة أساسية لإعادة الاستخدام. الإفراط فيه بيرجّع مشاكل الـ CSS التقليدي: تسمية، dead code، وفصل الـ styles عن الـ markup. في framework بـ components، الـ component هو الـ abstraction الصح.",
          "Useful for limited cases (CMS HTML, overriding third-party), but not the main reuse mechanism. Overusing it brings back traditional CSS problems: naming, dead code and styles separated from markup. In a component framework, the component is the right abstraction.",
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('ليه محتاجين `tailwind-merge`؟', 'Why do we need `tailwind-merge`?'),
        a: t(
          "لأن ترتيب الـ classes في الـ attribute مالوش تأثير — اللي بيكسب هو ترتيبهم في الـ CSS الناتج. فلو component فيه `p-4` وانت بعت `p-2`، النتيجة مش مضمونة. `twMerge` بيفهم الـ groups بتاعة Tailwind ويشيل المتعارض فيكسب آخر واحد.",
          "Because class order in the attribute has no effect — the winner is their order in the generated CSS. If a component has `p-4` and you pass `p-2`, the outcome is not guaranteed. `twMerge` understands Tailwind's groups and removes the conflicting one so the last wins.",
        ),
        level: 'mid',
        kind: 'concept',
      },
      {
        q: t('مشروع admin panel داخلي محتاج يخلص في أسبوعين. Tailwind ولا Bootstrap؟', 'An internal admin panel must ship in two weeks. Tailwind or Bootstrap?'),
        a: t(
          "مفيش إجابة واحدة: لو الفريق متعود على Tailwind فـ Tailwind + shadcn/ui أو component library جاهزة سريع جداً وقابل للتخصيص. لو مفيش design ومحتاج components جاهزة بـ JS والفريق يعرف Bootstrap، Bootstrap معقول. المهم تبرر بالـ trade-offs: السرعة، التخصيص المستقبلي، حجم الـ bundle، خبرة الفريق.",
          "There is no single answer: if the team knows Tailwind, Tailwind + shadcn/ui or a ready component library is very fast and customizable. With no design and a team fluent in Bootstrap, needing JS-backed components, Bootstrap is reasonable. Justify with trade-offs: speed, future customization, bundle size and team experience.",
        ),
        level: 'mid',
        kind: 'scenario',
      },
    ],
    related: ['tailwind-customization', 'tailwind-states-dark-mode', 'react', 'angular', 'fe-arch'],
    realWorld: [
      t('shadcn/ui: components بتتنسخ في مشروعك مبنية على Tailwind و Radix و `cn`.', 'shadcn/ui: components copied into your project, built on Tailwind, Radix and `cn`.'),
      t('Design systems داخلية بـ `cva` لكل component (Button، Badge، Input).', 'Internal design systems using `cva` for each component (Button, Badge, Input).'),
      t('تطبيقات Angular enterprise بتستخدم Tailwind مع Angular CDK للـ overlays والـ a11y.', 'Enterprise Angular apps using Tailwind with Angular CDK for overlays and a11y.'),
    ],
  },
];

export default lessons;
